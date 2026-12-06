// npx tsx scripts/research/fekresolve.test.ts
//
// Από τον αριθμό νόμου στο ΦΕΚ (run 46419203626: «ν. 5355/2026 … 13.11.2026»
// χωρίς «ΦΕΚ Α΄ 188», ο δρομέας δεν δοκίμασε καθόλου το api.et.gr).
import * as resolveMod from './resolve';
import { FINDINGS_TOOL, validateFindings, type Finding, type Verdict } from './schema';
import { runResearch, type Repo } from './run';
import { officialDomains } from './context';
import { jsPdfText } from './runnerFetch';
import type { Client } from './agent';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean) { if (cond) { pass++; } else { fail++; console.error(`✗ ${name}`); } }

type Resolved = { url: string; label: string; from: string };
const resolveFek = (resolveMod as unknown as { resolveFek?: (f: Finding) => Resolved[] }).resolveFek;
const OFF = officialDomains();
const FEK188 = 'https://api.et.gr/apiFEK/1/2026/188/pdf';
const finding = (over: Partial<Finding> = {}): Finding => ({ subject: 'sources/etmear', claim: 'Παράταση με τον ν. 5355/2026, που δημοσιεύτηκε 13.11.2026.', currentValue: '31.12.2026', currentText: '', newValue: '31.12.2027', effectiveDate: '', officialUrl: '', secondUrl: 'https://www.eforologia.gr/n-5355', confidence: 0.8, termsImpact: false, ...over });

async function main() {
  // ── Το πεδίο fek στο σχήμα της σάρωσης ──
  const props = FINDINGS_TOOL.input_schema.properties.findings.items as { properties: Record<string, unknown>; required: string[] };
  ok('το σχήμα έχει πεδίο fek', 'fek' in props.properties && props.required.includes('fek'));
  ok('fek κενό: δεκτό', validateFindings({ findings: [{ ...finding(), fek: '' }], note: '' }, new Set(['sources/etmear'])).ok.length === 1);
  ok('fek «ΦΕΚ Α΄ 188/2026»: δεκτό', validateFindings({ findings: [{ ...finding(), fek: 'ΦΕΚ Α΄ 188/2026' }], note: '' }, new Set(['sources/etmear'])).ok.length === 1);
  ok('fek πολύ μεγάλο: απορρίπτεται', validateFindings({ findings: [{ ...finding(), fek: 'x'.repeat(200) }], note: '' }, new Set(['sources/etmear'])).rejected.length === 1);

  // ── Από τον νόμο στο ΦΕΚ ──
  ok('υπάρχει resolveFek', typeof resolveFek === 'function');
  if (!resolveFek) return;
  const byLaw = resolveFek(finding());
  ok('ν. 5355/2026 → ΦΕΚ Α΄ 188/2026 από τον χάρτη νόμων', byLaw[0]?.url === FEK188 && byLaw[0].label === 'Α΄ 188/2026' && /χάρτη νόμων/.test(byLaw[0].from));
  const byField = resolveFek(finding({ claim: 'Παράταση.', fek: 'ΦΕΚ Α΄ 188/2026' } as Partial<Finding>));
  ok('πεδίο fek → ΦΕΚ Α΄ 188/2026', byField[0]?.url === FEK188 && /πεδίο fek/.test(byField[0].from));
  ok('ν. 5246/2025 → Α΄ 198/2025 (όπως το μητρώο ισχύος)', resolveFek(finding({ claim: 'ν. 5246/2025' }))[0]?.url === 'https://api.et.gr/apiFEK/1/2025/198/pdf');
  ok('άγνωστος νόμος: καμία εικασία', resolveFek(finding({ claim: 'ν. 9999/2026' })).length === 0);
  ok('ΦΕΚ στο κείμενο: από το κείμενο του ευρήματος', /κείμενο/.test(resolveFek(finding({ claim: 'ΦΕΚ Α΄ 188/13.11.2026' }))[0]?.from ?? ''));
  ok('ίδιο ΦΕΚ από δύο δρόμους: μία φορά', resolveFek(finding({ claim: 'ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026)' })).length === 1);
  ok('οι στόχοι του δρομέα ξεκινούν από αυτό', resolveMod.resolveTargets(finding(), OFF)[0] === FEK188);

  // ── Καταγραφή: ΦΕΚ, πηγή του, HTTP status και bytes του api.et.gr ──
  const usage = { input_tokens: 1000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 0, web_fetch_requests: 0 } };
  const verdict: Verdict = { index: 0, verdict: 'confirmed', officialUrl: FEK188, quote: 'Η αναστολή παρατείνεται έως 31.12.2027 με τον ν. 5355/2026', newValue: '31.12.2027', effectiveDate: '', confidence: 0.9, termsImpact: false, reason: 'ΦΕΚ' };
  const scan = () => ({ model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage, content: [{ type: 'web_search_tool_result', tool_use_id: 's', content: [] }, { type: 'tool_use', id: 't1', name: 'report_findings', input: { findings: [finding()], note: '' } }] });
  const doc = () => ({ model: 'claude-opus-5-5', stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 't2', name: 'report_verdicts', input: { verdicts: [verdict] } }] });
  const repo = (): Repo => ({ async openIssues() { return []; }, async comments() { return []; }, async createIssue() { return 1; }, async comment() {}, async ledger() { return 7; } });
  const mk = (script: (() => unknown)[]) => {
    let i = 0;
    return { beta: { messages: { async create() { const s = script[i++]; if (!s) throw new Error('απρόσμενη κλήση στο API'); return s(); } } } } as unknown as Client;
  };
  const base = { topic: 'tariffs' as const, now: new Date('2026-11-30T05:17:00Z'), runUrl: 'r', dryRun: false };
  const run = runResearch as unknown as (d: unknown) => Promise<unknown>;
  {
    const logs: string[] = [];
    await run({ ...base, client: mk([scan, doc]), repo: repo(), log: (s: string) => logs.push(s), http: async (u: string) => (u === FEK188 ? new Response(`ΦΕΚ Α 188/2026. ${verdict.quote}. 31.12.2027`, { status: 200, headers: { 'content-type': 'text/plain' } }) : new Response('', { status: 404 })), pdfToText: jsPdfText });
    ok('καταγραφή: «ΦΕΚ: Α΄ 188/2026 από …»', logs.some((l) => l.includes('ΦΕΚ: Α΄ 188/2026 από')));
    ok('καταγραφή: HTTP 200 και bytes του api.et.gr', logs.some((l) => l.includes('api.et.gr') && l.includes('HTTP 200') && /\d+ bytes/.test(l)));
  }
  {
    const logs: string[] = [];
    await run({ ...base, client: mk([scan]), repo: repo(), log: (s: string) => logs.push(s), http: async () => new Response('no', { status: 403 }), pdfToText: jsPdfText });
    ok('καταγραφή αποτυχίας: HTTP 403 του api.et.gr', logs.some((l) => l.includes('api.et.gr') && l.includes('HTTP 403')));
  }
}

main().then(
  () => {
    console.log(`\nresearch-fekresolve: ${pass} passed, ${fail} failed`);
    if (fail) process.exit(1);
  },
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
