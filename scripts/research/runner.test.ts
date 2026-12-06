// npx tsx scripts/research/runner.test.ts
//
// Η ανάκτηση επίσημου εγγράφου από τον ίδιο τον δρομέα (run 46379719377: ο
// διακομιστής ανάκτησης δεν φτάνει στο api.et.gr). Χωρίς δίκτυο: ψεύτικο fetch,
// PDF που φτιάχνεται εδώ με το pdf-lib, ψεύτικο API.
import { readFileSync } from 'node:fs';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import * as runnerMod from './runnerFetch';
import { runResearch, type Repo } from './run';
import { officialDomains } from './context';
import { rejectedIn } from './issue';
import type { Client } from './agent';
import type { Finding, Verdict } from './schema';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean) { if (cond) { pass++; } else { fail++; console.error(`✗ ${name}`); } }

const R = runnerMod as unknown as Record<string, unknown>;
type RunnerResult = { ok: boolean; host: string; bytes: number; text?: string | null; url?: string; why?: string };
type Http = (url: string, init: { redirect: 'manual'; signal: AbortSignal }) => Promise<Response>;
type Deps = { fetch: Http; pdfToText: (b: Uint8Array) => Promise<string | null> };
const runnerFetch = R.runnerFetch as ((url: string, official: readonly string[], deps: Deps) => Promise<RunnerResult>) | undefined;
const excerptAround = R.excerptAround as ((text: string, terms: string[]) => string | null) | undefined;
const jsPdfText = R.jsPdfText as ((b: Uint8Array) => Promise<string | null>) | undefined;
const OFF = officialDomains();
const FEK = 'https://api.et.gr/apiFEK/1/2026/188/pdf';
const QUOTE = 'The suspension of capital gains tax is extended until 31.12.2027 by law 5355/2026';

async function fixturePdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText('GOVERNMENT GAZETTE A 188 13.11.2026', { x: 40, y: 800, size: 10, font });
  page.drawText(`Article 12. ${QUOTE}.`, { x: 40, y: 780, size: 8, font });
  return doc.save();
}

const calls: string[] = [];
const httpOf = (routes: Record<string, () => Response>): Http => async (url) => {
  calls.push(url);
  const r = routes[url];
  if (!r) throw new Error('δίκτυο: απρόσμενη διεύθυνση');
  return r();
};

async function main() {
  ok('υπάρχει runnerFetch', typeof runnerFetch === 'function');
  ok('υπάρχει excerptAround', typeof excerptAround === 'function');
  if (!runnerFetch || !excerptAround || !jsPdfText) return;
  const deps = (routes: Record<string, () => Response>): Deps => ({ fetch: httpOf(routes), pdfToText: jsPdfText });
  const pdf = new Uint8Array(await fixturePdf());

  // ── Φραγμοί ──────────────────────────────────────────────────────────────
  calls.length = 0;
  ok('μη επίσημος τομέας: όχι', !(await runnerFetch('https://www.eforologia.gr/x.pdf', OFF, deps({}))).ok && calls.length === 0);
  ok('τομέας που μοιάζει: όχι', !(await runnerFetch('https://api.et.gr.evil.com/x', OFF, deps({}))).ok && calls.length === 0);
  ok('http χωρίς s: όχι', !(await runnerFetch('http://api.et.gr/x', OFF, deps({}))).ok && calls.length === 0);
  const redir = await runnerFetch(FEK, OFF, deps({ [FEK]: () => new Response(null, { status: 302, headers: { location: 'https://evil.example/x.pdf' } }) }));
  ok('ανακατεύθυνση εκτός λίστας: σταματά', !redir.ok && !calls.includes('https://evil.example/x.pdf'));
  const big = await runnerFetch(FEK, OFF, deps({ [FEK]: () => new Response('x', { status: 200, headers: { 'content-length': String(11 * 1024 * 1024), 'content-type': 'application/pdf' } }) }));
  ok('πάνω από 10 MB (δηλωμένο): όχι', !big.ok);
  const huge = new Uint8Array(10 * 1024 * 1024 + 10);
  const big2 = await runnerFetch(FEK, OFF, deps({ [FEK]: () => new Response(huge, { status: 200, headers: { 'content-type': 'application/pdf' } }) }));
  ok('πάνω από 10 MB (χωρίς δήλωση): όχι', !big2.ok);
  const timeout = await runnerFetch(FEK, OFF, { fetch: async () => { throw new DOMException('timeout', 'TimeoutError'); }, pdfToText: jsPdfText });
  ok('λήξη χρόνου: όχι, χωρίς εξαίρεση', !timeout.ok);
  const forbidden = await runnerFetch(FEK, OFF, deps({ [FEK]: () => new Response('no', { status: 403 }) }));
  ok('403: όχι', !forbidden.ok && forbidden.host === 'api.et.gr');

  // ── Κείμενο ──────────────────────────────────────────────────────────────
  const got = await runnerFetch(FEK, OFF, deps({ [FEK]: () => new Response(pdf, { status: 200, headers: { 'content-type': 'application/pdf' } }) }));
  ok('PDF: κείμενο', got.ok && !!got.text && got.text.includes('5355/2026'));
  ok('PDF: bytes και τομέας', got.bytes === pdf.length && got.host === 'api.et.gr');
  const okRedirect = await runnerFetch(FEK, OFF, deps({
    [FEK]: () => new Response(null, { status: 301, headers: { location: 'https://www.et.gr/fek/188.pdf' } }),
    'https://www.et.gr/fek/188.pdf': () => new Response(pdf, { status: 200, headers: { 'content-type': 'application/pdf' } }),
  }));
  ok('ανακατεύθυνση σε επίσημο τομέα: ακολουθείται', okRedirect.ok && okRedirect.url === 'https://www.et.gr/fek/188.pdf');
  const html = await runnerFetch('https://www.hellenicparliament.gr/nomos', OFF, deps({ 'https://www.hellenicparliament.gr/nomos': () => new Response(`<html><script>x()</script><p>Άρθρο 12.&nbsp;${QUOTE}</p></html>`, { status: 200, headers: { 'content-type': 'text/html' } }) }));
  ok('HTML: κείμενο χωρίς ετικέτες και σενάρια', html.ok && !!html.text && html.text.includes(QUOTE) && !html.text.includes('<p>') && !html.text.includes('x()'));

  // ── Απόσπασμα ────────────────────────────────────────────────────────────
  const long = `${'α'.repeat(50000)} ${QUOTE} ${'β'.repeat(50000)}`;
  const ex = excerptAround(long, ['5355/2026']);
  ok('απόσπασμα: βρίσκει τον νόμο', !!ex && ex.includes(QUOTE));
  ok('απόσπασμα: φραγμένο μήκος', !!ex && ex.length <= 12000);
  ok('απόσπασμα: τίποτα όταν δεν υπάρχει όρος', excerptAround(long, ['9999/2099']) === null);

  // ── Ολη η εκτέλεση ───────────────────────────────────────────────────────
  const usage = (i: number, o: number) => ({ input_tokens: i, output_tokens: o, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 0, web_fetch_requests: 0 } });
  const finding: Finding = { subject: 'validity/capital-gains-suspension', claim: 'Παράταση αναστολής υπεραξίας με τον ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026).', currentValue: '31.12.2026', currentText: '', newValue: '31.12.2027', effectiveDate: '', officialUrl: '', secondUrl: 'https://www.eforologia.gr/n-5355', confidence: 0.8, termsImpact: false };
  const verdict = (over: Partial<Verdict>): Verdict => ({ index: 0, verdict: 'confirmed', officialUrl: FEK, quote: QUOTE, newValue: '31.12.2027', effectiveDate: '2026-11-13', confidence: 0.9, termsImpact: false, reason: 'ΦΕΚ', ...over });
  const scan = () => ({ model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage: usage(1000, 100), content: [{ type: 'web_search_tool_result', tool_use_id: 's', content: [] }, { type: 'tool_use', id: 't1', name: 'report_findings', input: { findings: [finding], note: '' } }] });
  const failedVerify = (v: Verdict) => () => ({ model: 'claude-opus-5-5', stop_reason: 'tool_use', usage: usage(1000, 100), content: [
    { type: 'server_tool_use', id: 'f1', name: 'web_fetch', input: { url: FEK } },
    { type: 'web_fetch_tool_result', tool_use_id: 'f1', content: { type: 'web_fetch_tool_result_error', error_code: 'url_not_accessible' } },
    { type: 'tool_use', id: 't2', name: 'report_verdicts', input: { verdicts: [v] } },
  ] });
  const docVerify = (v: Verdict) => () => ({ model: 'claude-opus-5-5', stop_reason: 'tool_use', usage: usage(1000, 100), content: [{ type: 'tool_use', id: 't3', name: 'report_verdicts', input: { verdicts: [v] } }] });
  const fake = (script: (() => unknown)[]) => {
    const seen: { tools?: { name: string }[]; messages: { content: unknown }[] }[] = [];
    const client = { beta: { messages: { async create(p: never) { seen.push(p); const s = script[seen.length - 1]; if (!s) throw new Error('απρόσμενη κλήση στο API'); return s(); } } } } as unknown as Client;
    return { client, seen };
  };
  const repo = () => {
    const comments: string[] = [];
    const created: { labels: string[] }[] = [];
    const r: Repo = { async openIssues() { return []; }, async comments() { return []; }, async createIssue(_t, _b, labels) { created.push({ labels }); return 900; }, async comment(_n, b) { comments.push(b); }, async ledger() { return 7; } };
    return { r, comments, created };
  };
  const base = { topic: 'daily' as const, now: new Date('2026-11-30T05:17:00Z'), runUrl: 'r', dryRun: false };

  // Ο διακομιστής δεν φτάνει στο api.et.gr· ο δρομέας το κατεβάζει και η δεύτερη κρίση το διαβάζει.
  {
    const logs: string[] = [];
    // Από το #verify-runner: ο δρομέας ΠΡΩΤΑ, από το ΦΕΚ του ευρήματος· καμία επαλήθευση ιστού.
    const { client, seen } = fake([scan, docVerify(verdict({}))]);
    const g = repo();
    const run = runResearch as unknown as (d: unknown) => Promise<unknown>;
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s), http: httpOf({ [FEK]: () => new Response(pdf, { status: 200, headers: { 'content-type': 'application/pdf' } }) }), pdfToText: jsPdfText });
    ok('δρομέας: δεύτερη κλήση, με το έγγραφο', seen.length === 2);
    const third = seen[1];
    ok('δρομέας: η δεύτερη κρίση χωρίς εργαλεία ιστού', !!third && !(third.tools ?? []).some((t) => t.name === 'web_fetch' || t.name === 'web_search'));
    ok('δρομέας: το απόσπασμα ως έγγραφο', !!third && JSON.stringify(third.messages[0].content).includes('"type":"document"') && JSON.stringify(third.messages[0].content).includes('5355/2026'));
    ok('δρομέας: ζήτημα', g.created.length === 1);
    ok('δρομέας: καμία απόρριψη', rejectedIn(g.comments).size === 0);
    ok('δρομέας: καταγραφή τομέα, bytes, κειμένου', logs.some((l) => l.includes('api.et.gr') && l.includes(`${pdf.length}`) && /κείμενο: ναι/.test(l)));
    ok('δρομέας: κανένα περιεχόμενο στο αρχείο καταγραφής', !logs.some((l) => l.includes('suspension of capital gains')));
  }
  // Ούτε ο δρομέας δεν το κατεβάζει: αβέβαιο, όχι απόρριψη.
  {
    const logs: string[] = [];
    const { client, seen } = fake([scan, failedVerify(verdict({ verdict: 'rejected' }))]);
    const g = repo();
    const run = runResearch as unknown as (d: unknown) => Promise<unknown>;
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s), http: httpOf({ [FEK]: () => new Response('no', { status: 403 }) }), pdfToText: jsPdfText });
    // Ο δρομέας αποτυγχάνει· η επαλήθευση ιστού (αναζήτηση) δεν χωράει στα 0,60$.
    ok('αποτυχία δρομέα: καμία άλλη κλήση', seen.length === 1);
    ok('αποτυχία δρομέα: καμία απόρριψη στον λογαριασμό', rejectedIn(g.comments).size === 0);
    ok('αποτυχία δρομέα: αβέβαιο, θα ξαναδοκιμαστεί', logs.some((l) => l.includes('αβέβαιο') && l.includes('θα ξαναδοκιμαστεί')));
    ok('αποτυχία δρομέα: ποτέ «απορρίφθηκε»', !logs.some((l) => l.includes('απορρίφθηκε')));
  }
  // Ανοίχτηκε ΑΛΛΗ επίσημη σελίδα, όχι αυτή που ονόμασε ο ελεγκτής: αβέβαιο, όχι «απορρίφθηκε».
  {
    const logs: string[] = [];
    const other = () => ({ model: 'claude-opus-5-5', stop_reason: 'tool_use', usage: usage(1000, 100), content: [
      { type: 'web_fetch_tool_result', tool_use_id: 'f0', content: { type: 'web_fetch_result', url: 'https://www.aade.gr/', retrieved_at: null, content: { type: 'document', title: null, citations: null, source: { type: 'text', media_type: 'text/plain', data: 'ΑΑΔΕ' } } } },
      { type: 'server_tool_use', id: 'f1', name: 'web_fetch', input: { url: FEK } },
      { type: 'web_fetch_tool_result', tool_use_id: 'f1', content: { type: 'web_fetch_tool_result_error', error_code: 'url_not_accessible' } },
      { type: 'tool_use', id: 't2', name: 'report_verdicts', input: { verdicts: [verdict({})] } },
    ] });
    const { client } = fake([scan, other]);
    const g = repo();
    await runResearch({ ...base, client, repo: g.r, log: (s: string) => logs.push(s) } as never);
    ok('άλλη σελίδα: αβέβαιο', logs.some((l) => l.includes('αβέβαιο')));
    ok('άλλη σελίδα: ποτέ «απορρίφθηκε»', !logs.some((l) => l.includes('απορρίφθηκε')));
    ok('άλλη σελίδα: καμία απόρριψη', rejectedIn(g.comments).size === 0);
  }

  // ── Η ροή ────────────────────────────────────────────────────────────────
  const wf = readFileSync('.github/workflows/research.yml', 'utf8');
  ok('ροή: εγκαθιστά poppler-utils (pdftotext)', /apt-get install[^\n]*poppler-utils/.test(wf));
  ok('cli: δίνει fetch και pdftotext στη ροή', /http:\s*fetch/.test(readFileSync('scripts/research/cli.ts', 'utf8')));
}

main().then(
  () => {
    console.log(`\nresearch-runner: ${pass} passed, ${fail} failed`);
    if (fail) process.exit(1);
  },
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
