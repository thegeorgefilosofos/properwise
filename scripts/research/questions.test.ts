// npx tsx scripts/research/questions.test.ts
//
// Ανοιχτά νομικά ερωτήματα που απαντά η καθημερινή εκτέλεση από επίσημο κείμενο,
// με αυτολεξεί αποσπάσματα. Χωρίς δίκτυο: ψεύτικο fetch και ψεύτικο API.
import * as ctx from './context';
import * as qMod from './questions';
import { TOPICS } from './config';
import { runResearch, type Repo } from './run';
import { rejectedIn } from './issue';
import { jsPdfText } from './runnerFetch';
import type { Client } from './agent';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean) { if (cond) { pass++; } else { fail++; console.error(`✗ ${name}`); } }

type Question = { id: string; question: string; officialUrl: string; files: string[]; terms: string[] };
const QUESTIONS = (qMod as unknown as { QUESTIONS?: readonly Question[] }).QUESTIONS ?? [];
const r1 = QUESTIONS.find((q) => q.id === 'r1');
const QUOTE = 'Η κλίμακα του δεύτερου εδαφίου εφαρμόζεται και στο εισόδημα από ακίνητη περιουσία του άρθρου 40';

async function main() {
  ok('υπάρχει το ερώτημα R1', !!r1);
  if (!r1) return;
  const u = new URL(r1.officialUrl);
  ok('R1: η επίσημη πηγή είναι https στο aade.gr', u.protocol === 'https:' && (u.hostname === 'aade.gr' || u.hostname === 'www.aade.gr'));
  ok('R1: ρωτά για το άρθρο 15 και το άρθρο 40', /15/.test(r1.question) && /40/.test(r1.question));
  ok('R1: η θέση είναι η προστατευμένη lib/billing/greekTax.ts (μόνο για την ετικέτα)', r1.files.some((f) => f === 'lib/billing/greekTax.ts'));
  ok('R1: όροι αναζήτησης μέσα στο ΦΕΚ', r1.terms.length > 0);
  const daily = ctx.itemsFor(TOPICS.daily);
  ok('το ερώτημα μπαίνει στο πλαίσιο του daily', daily.some((i) => i.id === 'questions/r1'));
  ok('όχι στο weekly', !ctx.itemsFor(TOPICS.weekly).some((i) => i.id === 'questions/r1'));

  // ── Η καθημερινή εκτέλεση απαντά από το ΦΕΚ που κατεβάζει ο δρομέας ──
  const usage = { input_tokens: 1000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 0, web_fetch_requests: 0 } };
  const scanEmpty = () => ({ model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage, content: [{ type: 'web_search_tool_result', tool_use_id: 's', content: [] }, { type: 'tool_use', id: 't1', name: 'report_findings', input: { findings: [], note: '' } }] });
  const answer = (verdict: string) => () => ({ model: 'claude-opus-5-5', stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 't2', name: 'report_verdicts', input: { verdicts: [{ index: 0, verdict, officialUrl: r1.officialUrl, quote: QUOTE, newValue: 'ΚΑΙ στο εισόδημα από ακίνητη περιουσία (άρθρο 40)', effectiveDate: '', confidence: 0.9, termsImpact: false, reason: 'Ρητή διάταξη.' }] } }] });
  const fake = (script: (() => unknown)[]) => {
    const seen: { tools?: { name: string }[]; messages: { content: unknown }[] }[] = [];
    const client = { beta: { messages: { async create(p: never) { seen.push(p); const s = script[seen.length - 1]; if (!s) throw new Error('απρόσμενη κλήση στο API'); return s(); } } } } as unknown as Client;
    return { client, seen };
  };
  const repo = (openBodies: string[] = []) => {
    const comments: string[] = [];
    const created: { title: string; body: string; labels: string[] }[] = [];
    const r: Repo = { async openIssues() { return openBodies.map((b, i) => ({ number: 10 + i, title: 't', body: b })); }, async comments() { return []; }, async createIssue(title, body, labels) { created.push({ title, body, labels }); return 950; }, async comment(_n, b) { comments.push(b); }, async ledger() { return 7; } };
    return { r, comments, created };
  };
  const text = `ΦΕΚ Α 198/2025. Άρθρο 15 ... νέοι ηλικίας έως 25 ετών ... ${QUOTE}. Λοιπές διατάξεις.`;
  const http = (status: number) => async (url: string) => (url === r1.officialUrl ? new Response(status === 200 ? text : 'forbidden', { status, headers: { 'content-type': 'text/plain' } }) : new Response('x', { status: 404 }));
  const base = { topic: 'daily' as const, now: new Date('2026-11-30T05:17:00Z'), runUrl: 'r', dryRun: false };
  const run = runResearch as unknown as (d: unknown) => Promise<unknown>;

  {
    const logs: string[] = [];
    const { client, seen } = fake([scanEmpty, answer('confirmed')]);
    const g = repo();
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s), http: http(200), pdfToText: jsPdfText });
    ok('απάντηση: δύο κλήσεις μόνο (σάρωση + κρίση πάνω στο έγγραφο)', seen.length === 2);
    ok('απάντηση: η κρίση χωρίς εργαλεία ιστού', !!seen[1] && !(seen[1].tools ?? []).some((t) => t.name === 'web_fetch' || t.name === 'web_search'));
    ok('απάντηση: ένα ζήτημα', g.created.length === 1);
    const c = g.created[0];
    ok('απάντηση: ετικέτες research και protected', !!c && c.labels.includes('research') && c.labels.includes('protected') && !c.labels.includes('claude'));
    ok('απάντηση: το αυτολεξεί απόσπασμα στο σώμα', !!c && c.body.includes(QUOTE));
    ok('απάντηση: σημάδι του ερωτήματος στο σώμα', !!c && c.body.includes('<!-- erevna-question: r1 -->'));
    ok('απάντηση: τα πέντε πεδία', !!c && ['## ΤΙ ΕΙΝΑΙ ΛΑΘΟΣ', '## ΠΟΥ', '## ΑΝΑΠΑΡΑΓΩΓΗ', '## ΤΕΛΕΙΩΣΕ ΟΤΑΝ', '## ΠΗΓΗ'].every((h) => c.body.includes(h)));
    ok('απάντηση: καμία απόρριψη στον λογαριασμό', rejectedIn(g.comments).size === 0);
  }
  // Ηδη απαντημένο (ανοιχτό ζήτημα): καμία νέα κρίση.
  {
    const { client, seen } = fake([scanEmpty]);
    await run({ ...base, client, repo: repo(['κείμενο\n<!-- erevna-question: r1 -->']).r, log: () => {}, http: http(200), pdfToText: jsPdfText });
    ok('ανοιχτό ζήτημα: μόνο η σάρωση', seen.length === 1);
  }
  // Ο δρομέας δεν το κατεβάζει: αβέβαιο, όχι ζήτημα, όχι απόρριψη.
  {
    const logs: string[] = [];
    const { client, seen } = fake([scanEmpty]);
    const g = repo();
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s), http: http(403), pdfToText: jsPdfText });
    ok('403: καμία κρίση', seen.length === 1);
    ok('403: κανένα ζήτημα', g.created.length === 0);
    ok('403: αβέβαιο, θα ξαναδοκιμαστεί', logs.some((l) => l.includes('r1') && l.includes('αβέβαιο') && l.includes('θα ξαναδοκιμαστεί')));
    ok('403: καμία απόρριψη', rejectedIn(g.comments).size === 0);
  }
  // Ο ελεγκτής γράφει «rejected» για ερώτημα: δεν είναι απόρριψη, δεν γράφεται αποτύπωμα.
  {
    const { client } = fake([scanEmpty, answer('rejected')]);
    const g = repo();
    await run({ ...base, client, repo: g.r, log: () => {}, http: http(200), pdfToText: jsPdfText });
    ok('rejected σε ερώτημα: κανένα αποτύπωμα', rejectedIn(g.comments).size === 0);
    ok('rejected σε ερώτημα: κανένα ζήτημα', g.created.length === 0);
  }
}

main().then(
  () => {
    console.log(`\nresearch-questions: ${pass} passed, ${fail} failed`);
    if (fail) process.exit(1);
  },
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
