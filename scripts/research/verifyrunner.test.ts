// npx tsx scripts/research/verifyrunner.test.ts
//
// Επαλήθευση πρώτα από τον δρομέα, χωρίς εργαλεία ιστού (run 46400083216: μία
// επαλήθευση Sonnet με 1 αναζήτηση και 2 ανακτήσεις κόστισε 0,5041$, 186.691
// εγγραφές μνήμης). Χωρίς δίκτυο: ψεύτικο fetch και ψεύτικο API.
import * as agentMod from './agent';
import * as resolveMod from './resolve';
import * as cfg from './config';
import { costOf } from './cost';
import { runResearch, type Repo } from './run';
import { rejectedIn } from './issue';
import { jsPdfText } from './runnerFetch';
import { officialDomains } from './context';
import type { Client } from './agent';
import type { Finding, Verdict } from './schema';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean) { if (cond) { pass++; } else { fail++; console.error(`✗ ${name}`); } }

const R = resolveMod as unknown as Record<string, unknown>;
const fekRefs = R.fekRefs as ((t: string) => { issue: string; number: number; year: number }[]) | undefined;
const fekUrl = R.fekUrl as ((r: { issue: string; number: number; year: number }) => string | null) | undefined;
const resolveTargets = R.resolveTargets as ((f: Finding, official: readonly string[]) => string[]) | undefined;
const OFF = officialDomains();

// Η μετρημένη χρήση της κλήσης του run 46400083216.
const MEASURED = { input_tokens: 10, output_tokens: 2237, cache_creation_input_tokens: 186_691, cache_read_input_tokens: 49_429, server_tool_use: { web_search_requests: 1, web_fetch_requests: 2 } };
const usage = (o: Partial<typeof MEASURED> = {}) => ({ input_tokens: 1000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 0, web_fetch_requests: 0 }, ...o });
const FEK = 'https://api.et.gr/apiFEK/1/2026/188/pdf';
const QUOTE = 'Η αναστολή του φόρου υπεραξίας παρατείνεται έως 31.12.2027';
const finding = (over: Partial<Finding> = {}): Finding => ({ subject: 'sources/etmear', claim: 'Παράταση με τον ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026).', currentValue: '31.12.2026', currentText: '', newValue: '31.12.2027', effectiveDate: '', officialUrl: '', secondUrl: 'https://www.eforologia.gr/n-5355', confidence: 0.8, termsImpact: false, ...over });
const verdict = (over: Partial<Verdict> = {}): Verdict => ({ index: 0, verdict: 'confirmed', officialUrl: FEK, quote: QUOTE, newValue: '31.12.2027', effectiveDate: '2026-11-13', confidence: 0.9, termsImpact: false, reason: 'ΦΕΚ', ...over });
const scanWith = (u: ReturnType<typeof usage>, findings: Finding[]) => () => ({ model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage: u, content: [{ type: 'web_search_tool_result', tool_use_id: 's', content: [] }, { type: 'tool_use', id: 't1', name: 'report_findings', input: { findings, note: '' } }] });
type Seen = { model: string; tools?: { name: string }[]; messages: { content: unknown }[] };
const fake = (script: (() => unknown)[]) => {
  const seen: Seen[] = [];
  const client = { beta: { messages: { async create(p: never) { seen.push(p); const s = script[seen.length - 1]; if (!s) throw new Error('απρόσμενη κλήση στο API'); return s(); } } } } as unknown as Client;
  return { client, seen };
};
const repo = () => {
  const comments: string[] = [];
  const created: { body: string; labels: string[] }[] = [];
  const r: Repo = { async openIssues() { return []; }, async comments() { return []; }, async createIssue(_t, body, labels) { created.push({ body, labels }); return 1; }, async comment(_n, b) { comments.push(b); }, async ledger() { return 7; } };
  return { r, comments, created };
};
const total = (comments: string[]) => comments.reduce((s, c) => s + Number(/"usd":([0-9.]+)/.exec(c)?.[1] ?? 0), 0);
const base = { topic: 'tariffs' as const, now: new Date('2026-11-30T05:17:00Z'), runUrl: 'r', dryRun: false };
const run = runResearch as unknown as (d: unknown) => Promise<unknown>;
const textResp = (t: string) => new Response(t, { status: 200, headers: { 'content-type': 'text/plain' } });

async function main() {
  ok('υπάρχουν fekRefs/fekUrl/resolveTargets', !!fekRefs && !!fekUrl && !!resolveTargets);
  if (!fekRefs || !fekUrl || !resolveTargets) return;

  // ── Αναγνώριση ΦΕΚ και διεύθυνση ─────────────────────────────────────────
  const r1 = fekRefs('ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026)');
  ok('ΦΕΚ Α΄ 188/13.11.2026', r1.length === 1 && r1[0].issue === 'Α' && r1[0].number === 188 && r1[0].year === 2026);
  const r2 = fekRefs('ΦΕΚ Α 198/2025 και ΦΕΚ Β\' 5933/05.11.2025');
  ok('ΦΕΚ Α 198/2025 και Β 5933/05.11.2025', r2.length === 2 && r2[0].number === 198 && r2[0].year === 2025 && r2[1].issue === 'Β' && r2[1].number === 5933);
  ok('ο αριθμός νόμου μόνος του δεν είναι ΦΕΚ', fekRefs('ν. 5355/2026').length === 0);
  ok('η διεύθυνση του τεύχους Α (μοτίβο του μητρώου ισχύος)', fekUrl({ issue: 'Α', number: 198, year: 2025 }) === 'https://api.et.gr/apiFEK/1/2025/198/pdf');
  ok('τεύχος χωρίς τεκμηριωμένο μοτίβο: καμία εικασία', fekUrl({ issue: 'Β', number: 5933, year: 2025 }) === null);
  const targets = resolveTargets(finding(), OFF);
  ok('στόχοι: πρώτα το ΦΕΚ', targets[0] === FEK);
  ok('στόχοι: ποτέ μη επίσημη', !targets.some((u) => new URL(u).hostname.endsWith('eforologia.gr')));
  ok('στόχοι: η επίσημη διεύθυνση της σάρωσης μετά', resolveTargets(finding({ officialUrl: 'https://www.aade.gr/egkyklios-1' }), OFF)[1] === 'https://www.aade.gr/egkyklios-1');

  // ── Ο φραγμός είναι τίμιος: η μετρημένη κλήση ΔΕΝ ξεπερνά το χειρότερο της ──
  const worstOf = agentMod.worstOf;
  const webVerify = { model: cfg.VERIFY_WEB_MODEL, max_tokens: agentMod.VERIFY_MAX_TOKENS, cache_control: {}, tools: [{ name: 'web_search', max_uses: 1, allowed_domains: ['aade.gr'] }, { name: 'web_fetch', max_uses: 2, max_content_tokens: cfg.VERIFY_FETCH_TOKENS, allowed_domains: ['aade.gr'] }] };
  const measuredUsd = costOf(MEASURED, 'claude-sonnet-5-5');
  ok(`η μετρημένη κλήση κοστίζει ${measuredUsd.toFixed(4)}$`, Math.abs(measuredUsd - 0.5041) < 0.001);
  ok(`το χειρότερο της επαλήθευσης ιστού (${worstOf(webVerify, 6000).toFixed(3)}$) ≥ το μετρημένο`, worstOf(webVerify, 6000) >= measuredUsd);
  ok('υπάρχει μετρημένο χειρότερο για αναζήτηση σε επίσημους τομείς ≥ 190.000', ((cfg as unknown as Record<string, number>).OFFICIAL_SEARCH_TOKENS_WORST ?? 0) >= 190_000);

  // ── Ο δρομέας πρώτα: ΦΕΚ από το api.et.gr, μία κρίση χωρίς εργαλεία ────────
  {
    const logs: string[] = [];
    const docVerify = () => ({ model: 'claude-opus-5-5', stop_reason: 'tool_use', usage: usage(), content: [{ type: 'tool_use', id: 't3', name: 'report_verdicts', input: { verdicts: [verdict()] } }] });
    const { client, seen } = fake([scanWith(usage(), [finding()]), docVerify]);
    const g = repo();
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s), http: async (u: string) => (u === FEK ? textResp(`ΦΕΚ Α 188/2026. Άρθρο 12. ${QUOTE} για μεταβιβάσεις. 31.12.2027`) : new Response('', { status: 404 })), pdfToText: jsPdfText });
    ok('δρομέας πρώτα: δύο κλήσεις μόνο (σάρωση + κρίση)', seen.length === 2);
    ok('δρομέας πρώτα: η κρίση χωρίς εργαλεία ιστού', !!seen[1] && !(seen[1].tools ?? []).some((t) => t.name === 'web_search' || t.name === 'web_fetch'));
    ok('δρομέας πρώτα: καταγραφή api.et.gr', logs.some((l) => l.includes('ανάκτηση από τον δρομέα: api.et.gr')));
    ok('δρομέας πρώτα: ζήτημα', g.created.length === 1);
  }
  // ── Ο δρομέας αποτυγχάνει· η επαλήθευση ιστού δεν χωράει: αβέβαιο, χωρίς κλήση ──
  {
    const logs: string[] = [];
    const { client, seen } = fake([scanWith(usage({ cache_creation_input_tokens: 29_207, cache_read_input_tokens: 39_108, output_tokens: 2300, server_tool_use: { web_search_requests: 1, web_fetch_requests: 1 } }), [finding()])]);
    const g = repo();
    await run({ ...base, client, repo: g.r, log: (s: string) => logs.push(s), http: async () => new Response('', { status: 403 }), pdfToText: jsPdfText });
    ok('τελευταία λύση που δεν χωράει: καμία κλήση επαλήθευσης ιστού', seen.length === 1);
    ok('τελευταία λύση: αβέβαιο, θα ξαναδοκιμαστεί', logs.some((l) => l.includes('αβέβαιο') && l.includes('θα ξαναδοκιμαστεί')));
    ok('τελευταία λύση: καμία απόρριψη', rejectedIn(g.comments).size === 0);
    ok('τελευταία λύση: σύνολο κάτω από 0,60$', total(g.comments) <= cfg.RUN_HARD_CAP_USD);
  }
  // ── Αν η επαλήθευση ιστού χωρούσε και κόστιζε όσο μετρήθηκε, το σύνολο μένει ≤ 0,60$ ──
  {
    const webVerifyCall = () => ({ model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage: MEASURED, content: [{ type: 'tool_use', id: 't2', name: 'report_verdicts', input: { verdicts: [verdict({ verdict: 'uncertain' })] } }] });
    const { client, seen } = fake([scanWith(usage({ input_tokens: 10, output_tokens: 10 }), [finding({ claim: 'Παράταση της αναστολής.' })]), webVerifyCall]);
    const g = repo();
    await run({ ...base, client, repo: g.r, log: () => {}, http: async () => new Response('', { status: 403 }), pdfToText: jsPdfText });
    ok('με τη μετρημένη χρήση: το σύνολο δεν ξεπερνά ΠΟΤΕ το ανώτατο', total(g.comments) <= cfg.RUN_HARD_CAP_USD);
    ok('με τη μετρημένη χρήση: ή δεν έγινε η κλήση ή χώρεσε', seen.length === 1 || total(g.comments) <= cfg.RUN_HARD_CAP_USD);
  }
}

main().then(
  () => {
    console.log(`\nresearch-verifyrunner: ${pass} passed, ${fail} failed`);
    if (fail) process.exit(1);
  },
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
