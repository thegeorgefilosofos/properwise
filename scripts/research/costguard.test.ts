// npx tsx scripts/research/costguard.test.ts
//
// Ο ΦΡΑΓΜΟΣ ΜΕΣΑ ΣΤΗΝ ΕΚΤΕΛΕΣΗ (run 46390028650: μία κλήση επαλήθευσης 1,1991$,
// σύνολο 1,4729$ με ανώτατο 0,60$). Χωρίς δίκτυο: ψεύτικο API και ψεύτικο fetch.
import * as agentMod from './agent';
import * as cfg from './config';
import { runResearch, type Repo } from './run';
import { rejectedIn, issueBody, type Accepted } from './issue';
import { itemsFor } from './context';
import { jsPdfText } from './runnerFetch';
import { QUESTIONS } from './questions';
import type { Client } from './agent';
import type { Finding, Verdict } from './schema';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean) { if (cond) { pass++; } else { fail++; console.error(`✗ ${name}`); } }

const A = agentMod as unknown as Record<string, unknown>;
const C = cfg as unknown as Record<string, unknown>;
type Worst = (p: { model: string; max_tokens: number; tools?: unknown[]; system?: unknown; cache_control?: unknown }, promptChars: number) => number;
const worstOf = A.worstOf as Worst | undefined;
const CAP = cfg.RUN_HARD_CAP_USD;

const usage = (o: Partial<{ input_tokens: number; output_tokens: number; cache_creation_input_tokens: number; cache_read_input_tokens: number; s: number }> = {}) => ({
  input_tokens: o.input_tokens ?? 1000, output_tokens: o.output_tokens ?? 100,
  cache_creation_input_tokens: o.cache_creation_input_tokens ?? 0, cache_read_input_tokens: o.cache_read_input_tokens ?? 0,
  server_tool_use: { web_search_requests: o.s ?? 0, web_fetch_requests: 0 },
});
const FEK = 'https://api.et.gr/apiFEK/1/2026/188/pdf';
const QUOTE = 'Η αναστολή του φόρου υπεραξίας παρατείνεται έως 31.12.2027 με τον ν. 5355/2026';
const finding: Finding = { subject: 'validity/capital-gains-suspension', claim: 'Παράταση με τον ν. 5355/2026.', currentValue: '31.12.2026', currentText: '', newValue: '31.12.2027', effectiveDate: '', officialUrl: FEK, secondUrl: '', confidence: 0.8, termsImpact: false };
const verdict = (over: Partial<Verdict>): Verdict => ({ index: 0, verdict: 'confirmed', officialUrl: FEK, quote: QUOTE, newValue: '31.12.2027', effectiveDate: '', confidence: 0.9, termsImpact: false, reason: 'ΦΕΚ', ...over });
const scanWith = (u: ReturnType<typeof usage>, findings: Finding[] = [finding]) => () => ({ model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage: u, content: [{ type: 'web_search_tool_result', tool_use_id: 's', content: [] }, { type: 'tool_use', id: 't1', name: 'report_findings', input: { findings, note: '' } }] });
type Seen = { model: string; max_tokens: number; tools?: { name: string; type?: string; max_uses?: number; max_content_tokens?: number }[]; messages: { content: unknown }[] };
const fake = (script: (() => unknown)[]) => {
  const seen: Seen[] = [];
  const client = { beta: { messages: { async create(p: never) { seen.push(p); const s = script[seen.length - 1]; if (!s) throw new Error('απρόσμενη κλήση στο API'); return s(); } } } } as unknown as Client;
  return { client, seen };
};
const repo = () => {
  const comments: string[] = [];
  const created: { title: string; body: string; labels: string[] }[] = [];
  const r: Repo = { async openIssues() { return []; }, async comments() { return []; }, async createIssue(title, body, labels) { created.push({ title, body, labels }); return 1; }, async comment(_n, b) { comments.push(b); }, async ledger() { return 7; } };
  return { r, comments, created };
};
const total = (comments: string[]) => comments.reduce((s, c) => s + Number(/"usd":([0-9.]+)/.exec(c)?.[1] ?? 0), 0);
const base = { topic: 'tariffs' as const, now: new Date('2026-11-30T05:17:00Z'), runUrl: 'r', dryRun: false };
const run = runResearch as unknown as (d: unknown) => Promise<unknown>;

async function main() {
  ok('υπάρχει worstOf (χειρότερο κόστος κλήσης πριν γίνει)', typeof worstOf === 'function');
  ok('το σκληρό ανώτατο μένει 0,60$', CAP === 0.6);
  ok('ανάκτηση επαλήθευσης έως 4.000 tokens', cfg.VERIFY_FETCH_TOKENS <= 4000);
  ok('υπάρχει το χειρότερο ανά αναζήτηση', typeof C.SEARCH_TOKENS_WORST === 'number' && (C.SEARCH_TOKENS_WORST as number) >= 60000);

  // Κάθε σάρωση, κανονική και ανάκτησης, χωράει ΟΛΟΚΛΗΡΗ στο ανώτατο, στο χειρότερο.
  if (worstOf) {
    for (const t of Object.values(cfg.TOPICS)) {
      for (const catchup of [false, true]) {
        const b = t.catchup;
        const s = catchup ? b.maxSearches : t.maxSearches;
        const f = catchup ? b.maxFetches : t.maxFetches;
        const ctx = (agentMod.SCAN_SYSTEM.length + 400) + itemsFor(t).reduce((n, i) => n + i.label.length + i.current.length + 40, 0);
        const p = { model: cfg.SCAN_MODEL, max_tokens: (A.SCAN_MAX_TOKENS as number) ?? 16000, cache_control: { type: 'ephemeral' }, tools: [{ name: 'web_search', type: 'web_search_20260209', max_uses: s }, { name: 'web_fetch', type: 'web_fetch_20260209', max_uses: f, max_content_tokens: cfg.SCAN_FETCH_TOKENS }] };
        const w = worstOf(p, ctx);
        ok(`${t.id}${catchup ? ' ανάκτηση' : ''}: χειρότερη σάρωση ${w.toFixed(3)}$ ≤ ${CAP}$`, w <= CAP);
      }
    }
    const fat = worstOf({ model: 'claude-opus-5-5', max_tokens: 16000, cache_control: { type: 'ephemeral' }, tools: [{ name: 'web_search', type: 'web_search_20260209', max_uses: 3 }, { name: 'web_fetch', type: 'web_fetch_20260209', max_uses: 3, max_content_tokens: 6000 }] }, 4000);
    ok(`η κλήση του run 46390028650 (Opus, 3+3) έχει χειρότερο πάνω από το ανώτατο (${fat.toFixed(2)}$)`, fat > CAP);
  }

  // Κλήση με τεράστια χρήση: η εκτέλεση σταματά, καμία επόμενη κλήση.
  {
    const logs: string[] = [];
    const { client, seen } = fake([scanWith(usage({ cache_creation_input_tokens: 2_000_000, cache_read_input_tokens: 3_000_000 }))]);
    const g = repo();
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s) });
    ok('τεράστια χρήση: καμία επόμενη κλήση', seen.length === 1);
    ok('τεράστια χρήση: το αρχείο καταγραφής το λέει', logs.some((l) => l.includes('πάνω από την εκτίμηση')));
    ok('τεράστια χρήση: το κόστος γράφεται κανονικά', total(g.comments) > 1);
  }
  // Μετά από ακριβή σάρωση, η επαλήθευση δεν ξεκινά αν το χειρότερο της δεν χωράει.
  {
    const logs: string[] = [];
    // ~0,55$: 200k εγγραφές μνήμης σε Sonnet (0,50$) + έξοδος.
    const { client, seen } = fake([scanWith(usage({ cache_creation_input_tokens: 200_000, output_tokens: 4000 }))]);
    const g = repo();
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s) });
    ok('γεμάτο όριο: καμία επαλήθευση', seen.length === 1);
    ok('γεμάτο όριο: το σύνολο κάτω από το ανώτατο', total(g.comments) <= CAP);
  }
  // Ο δρομέας ΠΡΩΤΑ (από το #verify-runner): το ΦΕΚ κατεβαίνει, μία κρίση Opus χωρίς εργαλεία.
  {
    const logs: string[] = [];
    const docVerify = () => ({ model: 'claude-opus-5-5', stop_reason: 'tool_use', usage: usage(), content: [{ type: 'tool_use', id: 't3', name: 'report_verdicts', input: { verdicts: [verdict({})] } }] });
    const { client, seen } = fake([scanWith(usage(), [{ ...finding, subject: 'sources/etmear', newValue: '0,019 €/kWh' }]), docVerify]);
    const g = repo();
    const text = `ΦΕΚ Α 188. ${QUOTE}. 0,019 €/kWh`;
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s), http: async (u: string) => (u === FEK ? new Response(text, { status: 200, headers: { 'content-type': 'text/plain' } }) : new Response('', { status: 404 })), pdfToText: jsPdfText });
    ok('δρομέας πρώτα: ανάκτηση api.et.gr', logs.some((l) => l.includes('ανάκτηση από τον δρομέα: api.et.gr')));
    ok('κρίση πάνω στο έγγραφο: Opus', seen[1]?.model === 'claude-opus-5-5');
    ok('κρίση πάνω στο έγγραφο: max_tokens έως 3.000', !!seen[1] && seen[1].max_tokens <= 3000);
    ok('ζήτημα μετά την κρίση πάνω στο έγγραφο', g.created.length === 1);
    ok('καμία απόρριψη', rejectedIn(g.comments).size === 0);
  }
  // Ο δρομέας αποτυγχάνει· με επίσημη διεύθυνση, η επαλήθευση ιστού είναι μόνο ανάκτηση
  // (χωρίς αναζήτηση), φθηνή: Sonnet, φραγμένη.
  {
    const logs: string[] = [];
    const failedVerify = () => ({ model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage: usage(), content: [
      { type: 'server_tool_use', id: 'f1', name: 'web_fetch', input: { url: FEK } },
      { type: 'web_fetch_tool_result', tool_use_id: 'f1', content: { type: 'web_fetch_tool_result_error', error_code: 'url_not_accessible' } },
      { type: 'tool_use', id: 't2', name: 'report_verdicts', input: { verdicts: [verdict({ verdict: 'uncertain' })] } },
    ] });
    const { client, seen } = fake([scanWith(usage(), [{ ...finding, subject: 'sources/etmear', newValue: '0,019 €/kWh' }]), failedVerify]);
    const g = repo();
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s), http: async () => new Response('', { status: 403 }), pdfToText: jsPdfText });
    const web = seen[1];
    ok('επαλήθευση ιστού: Sonnet', web?.model === 'claude-sonnet-5-5');
    ok('επαλήθευση ιστού: max_tokens έως 4.000', !!web && web.max_tokens <= 4000);
    const fetchTool = web?.tools?.find((t) => t.name === 'web_fetch');
    ok('επαλήθευση ιστού: ανάκτηση έως 2, έως 4.000 tokens', !!fetchTool && (fetchTool.max_uses ?? 99) <= 2 && (fetchTool.max_content_tokens ?? 1e9) <= 4000);
    ok('επαλήθευση ιστού με επίσημη διεύθυνση: χωρίς αναζήτηση', !web?.tools?.some((t) => t.name === 'web_search'));
    ok('ο δρομέας δεν ξαναδοκιμάζει ό,τι ήδη δοκίμασε', seen.length === 2);
    ok('αβέβαιο, θα ξαναδοκιμαστεί', logs.some((l) => l.includes('αβέβαιο') && l.includes('θα ξαναδοκιμαστεί')));
    ok('καμία απόρριψη (αποτυχία δρομέα)', rejectedIn(g.comments).size === 0);
  }

  // Ακριβώς η περίπτωση του run 46390028650: άνοιξε ΑΛΛΗ επίσημη σελίδα, το ΦΕΚ
  // απέτυχε, ο ελεγκτής «αβέβαιο» («διφορούμενη πηγή»). Ο δρομέας πρέπει να δοκιμάσει.
  {
    const logs: string[] = [];
    const ambiguous = () => ({ model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage: usage(), content: [
      { type: 'web_fetch_tool_result', tool_use_id: 'f0', content: { type: 'web_fetch_result', url: 'https://www.aade.gr/', retrieved_at: null, content: { type: 'document', title: null, citations: null, source: { type: 'text', media_type: 'text/plain', data: 'ΑΑΔΕ' } } } },
      { type: 'server_tool_use', id: 'f1', name: 'web_fetch', input: { url: FEK } },
      { type: 'web_fetch_tool_result', tool_use_id: 'f1', content: { type: 'web_fetch_tool_result_error', error_code: 'url_not_accessible' } },
      { type: 'tool_use', id: 't2', name: 'report_verdicts', input: { verdicts: [verdict({ verdict: 'uncertain', officialUrl: 'https://www.aade.gr/' })] } },
    ] });
    const docVerify = () => ({ model: 'claude-opus-5-5', stop_reason: 'tool_use', usage: usage(), content: [{ type: 'tool_use', id: 't3', name: 'report_verdicts', input: { verdicts: [verdict({})] } }] });
    // Η σάρωση έδωσε άλλη επίσημη σελίδα (404 στον δρομέα)· η επαλήθευση ιστού άνοιξε
    // την αρχική της ΑΑΔΕ, το ΦΕΚ απέτυχε: ο δρομέας δοκιμάζει το ΦΕΚ.
    const { client, seen } = fake([scanWith(usage(), [{ ...finding, subject: 'sources/etmear', newValue: '0,019 €/kWh', officialUrl: 'https://www.aade.gr/x' }]), ambiguous, docVerify]);
    const g = repo();
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s), http: async (u: string) => (u === FEK ? new Response(`ΦΕΚ. ${QUOTE}. 0,019 €/kWh`, { status: 200, headers: { 'content-type': 'text/plain' } }) : new Response('', { status: 404 })), pdfToText: jsPdfText });
    ok('διφορούμενη πηγή + αποτυχία api.et.gr: ανάκτηση από τον δρομέα', logs.some((l) => l.includes('ανάκτηση από τον δρομέα: api.et.gr')));
    ok('διφορούμενη πηγή: δεύτερη κρίση πάνω στο ΦΕΚ', seen.length === 3);
  }

  // ── Το ζήτημα ενός ΕΡΩΤΗΜΑΤΟΣ: απόφαση ανθρώπου, θέση στον κώδικα που επηρεάζει ──
  {
    const q = QUESTIONS[0];
    const item = itemsFor(cfg.TOPICS.daily).find((i) => i.id === `questions/${q.id}`)!;
    ok('το ερώτημα δείχνει στην κλίμακα ενοικίων του greekTax.ts', /^lib\/billing\/greekTax\.ts:\d+$/.test(item.where));
    const f: Finding = { subject: item.id, claim: q.question, currentValue: '', currentText: '', newValue: 'απάντηση', effectiveDate: '', officialUrl: q.officialUrl, secondUrl: '', confidence: 1, termsImpact: false };
    const acc: Accepted = { finding: f, verdict: verdict({ officialUrl: q.officialUrl, newValue: 'ΚΑΙ στα ενοίκια' }), item, location: item.where, exact: false };
    const body = issueBody(acc, 'daily', 'r');
    ok('ερώτημα: «απόφαση ανθρώπου»', body.includes('απόφαση ανθρώπου'));
    ok('ερώτημα: όχι «σύγκρινε με την τιμή που γράφουμε»', !body.includes('σύγκρινε με την τιμή που γράφουμε'));
    ok('ερώτημα: όχι «Σήμερα γράφουμε»', !body.includes('Σήμερα γράφουμε'));
    ok('ερώτημα: το ΠΟΥ στο greekTax.ts, όχι στο questions.ts', /## ΠΟΥ\n`lib\/billing\/greekTax\.ts:\d+`/.test(body) && !/## ΠΟΥ\n`scripts\/research\/questions\.ts/.test(body));
    ok('ερώτημα: τα πέντε πεδία', ['## ΤΙ ΕΙΝΑΙ ΛΑΘΟΣ', '## ΠΟΥ', '## ΑΝΑΠΑΡΑΓΩΓΗ', '## ΤΕΛΕΙΩΣΕ ΟΤΑΝ', '## ΠΗΓΗ'].every((h) => body.includes(h)));
  }
}

main().then(
  () => {
    console.log(`\nresearch-costguard: ${pass} passed, ${fail} failed`);
    if (fail) process.exit(1);
  },
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
