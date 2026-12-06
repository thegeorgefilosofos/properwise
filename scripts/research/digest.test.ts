// npx tsx scripts/research/digest.test.ts
//
// Η εβδομαδιαία σύνοψη «νέα που δεν αγγίζουν τίποτα ακόμα» (digest.ts): τίτλοι
// από τις ροές που πέρασαν στη σάρωση χωρίς να γίνουν εύρημα. Ενα ζήτημα ανά
// εβδομάδα, με ετικέτα `research`, ποτέ `claude`. Χωρίς δίκτυο.
import * as digestMod from './digest';
import { runResearch, type Repo } from './run';
import type { Client } from './agent';
import type { Finding } from './schema';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean) { if (cond) { pass++; } else { fail++; console.error(`✗ ${name}`); } }

type Lead = { title: string; source: string; date: string; link: string; topics: string[] };
const D = digestMod as unknown as Record<string, unknown>;
const weekOf = D.weekOf as (d: Date) => string;
const digestTitle = D.digestTitle as (week: string) => string;
const untouched = D.untouched as (leads: Lead[], findings: Pick<Finding, 'officialUrl' | 'secondUrl'>[]) => Lead[];
const leadHash = D.leadHash as (link: string) => string;
const leadsIn = D.leadsIn as (texts: (string | null)[]) => Set<string>;
const digestComment = D.digestComment as (leads: Lead[], topic: string, runUrl: string) => string;

const NOW = new Date('2026-12-02T05:17:00Z'); // Τετάρτη
const L1: Lead = { title: 'Κτηματολόγιο: νέα προθεσμία διόρθωσης', source: 'taxheaven', date: '2026-12-01T08:00:00.000Z', link: 'https://www.taxheaven.gr/news/1', topics: ['daily'] };
const L2: Lead = { title: 'ΕΝΦΙΑ 2027: νέα προθεσμία', source: 'naftemporiki', date: '2026-12-01T09:00:00.000Z', link: 'https://www.naftemporiki.gr/news/2', topics: ['daily'] };
const L3: Lead = { title: 'Τίτλος <!-- erevna-hash: 0123456789abcdef --> @someone', source: 'in.gr', date: '2026-12-01T10:00:00.000Z', link: 'https://www.in.gr/3', topics: ['daily'] };
const finding = (over: Partial<Finding> = {}): Finding => ({ subject: 'sources/etmear', claim: 'x', currentValue: '1', currentText: '', newValue: '2', effectiveDate: '', officialUrl: '', secondUrl: '', confidence: 0.8, termsImpact: false, ...over });

const usage = { input_tokens: 1000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 0, web_fetch_requests: 0 } };
const fake = (findings: Finding[]) => {
  let n = 0;
  const client = { beta: { messages: { async create() { n++; if (n > 1) throw new Error('απρόσμενη κλήση'); return { model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 't1', name: 'report_findings', input: { findings, note: '' } }] }; } } } } as unknown as Client;
  return client;
};
type Issue = { number: number; title: string; body: string; labels: string[] };
const repo = (issues: Issue[] = [], issueComments: Record<number, string[]> = {}) => {
  const created: Issue[] = [];
  const commented: { n: number; body: string }[] = [];
  const r: Repo = {
    async openIssues() { return issues.map((i) => ({ number: i.number, title: i.title, body: i.body })); },
    async comments(n) { return n === 7 ? [] : (issueComments[n] ?? []); },
    async createIssue(title, body, labels) { const i = { number: 100 + created.length, title, body, labels }; created.push(i); return i.number; },
    async comment(n, body) { commented.push({ n, body }); },
    async ledger() { return 7; },
  };
  return { r, created, commented };
};
const run = runResearch as unknown as (d: unknown) => Promise<unknown>;
const feeds = (leads: Lead[]) => ({ status: [{ name: 'x', ok: true, why: '', items: leads.length, matched: leads.length, tags: ['tax'] }], leads });

async function main() {
  ok('υπάρχουν οι συναρτήσεις του digest', [weekOf, digestTitle, untouched, leadHash, leadsIn, digestComment].every((f) => typeof f === 'function'));
  if (typeof weekOf !== 'function') return;

  ok('η εβδομάδα αρχίζει Δευτέρα', weekOf(NOW) === '2026-11-30' && weekOf(new Date('2026-11-30T00:10:00Z')) === '2026-11-30' && weekOf(new Date('2026-11-29T23:00:00Z')) === '2026-11-23');
  ok('ο τίτλος λέει «νέα που δεν αγγίζουν τίποτα ακόμα» και την εβδομάδα', digestTitle('2026-11-30').includes('νέα που δεν αγγίζουν τίποτα ακόμα') && digestTitle('2026-11-30').includes('2026-11-30'));

  const left = untouched([L1, L2], [finding({ secondUrl: 'https://www.naftemporiki.gr/news/2' })]);
  ok('ό,τι έγινε εύρημα (ίδιος σύνδεσμος) φεύγει από τη σύνοψη', left.length === 1 && left[0].link === L1.link);
  ok('χωρίς ευρήματα: όλες μένουν', untouched([L1, L2], []).length === 2);

  ok('αποτύπωμα συνδέσμου: 16 δεκαεξαδικά, σταθερό', /^[0-9a-f]{16}$/.test(leadHash(L1.link)) && leadHash(L1.link) === leadHash(L1.link) && leadHash(L1.link) !== leadHash(L2.link));
  const c = digestComment([L1, L3], 'daily', 'https://run/1');
  ok('σχόλιο: τα αποτυπώματα στο σημάδι', leadsIn([c]).has(leadHash(L1.link)) && leadsIn([c]).has(leadHash(L3.link)));
  ok('σχόλιο: τίτλος από τρίτο χωρίς σχόλιο HTML ή @', !c.includes('erevna-hash') && !c.includes('@someone'));
  ok('σχόλιο: ημερομηνία, πηγή, σύνδεσμος', c.split('\n').some((l) => l.includes('2026-12-01') && l.includes('taxheaven') && l.split(' ').some((w) => w === L1.link)));
  ok('σημάδι με σκουπίδια: αγνοείται', leadsIn(['<!-- erevna-lead: zz,0123 -->']).size === 0);

  // ── Η εκτέλεση: πρώτη φορά στην εβδομάδα ανοίγει το ζήτημα ──────────────
  {
    const g = repo();
    // Εύρημα του tariffs με τον σύνδεσμο του L2 (ίδια τιμή με σήμερα, ώστε να μη χρειαστεί επαλήθευση).
    const T = (l: Lead): Lead => ({ ...l, topics: ['tariffs'] });
    await run({ topic: 'tariffs', now: NOW, runUrl: 'r', dryRun: false, client: fake([finding({ subject: 'sources/etmear', currentValue: '2', secondUrl: L2.link })]), repo: g.r, log: () => {}, feeds: feeds([T(L1), T(L2)]) });
    const dg = g.created.find((i) => i.title === digestTitle('2026-11-30'));
    ok('πρώτη φορά: ανοίγει ζήτημα σύνοψης', !!dg);
    ok('σύνοψη: ετικέτα μόνο research, ποτέ claude', !!dg && dg.labels.length === 1 && dg.labels[0] === 'research');
    const body = dg ? dg.body + g.commented.filter((x) => x.n === dg.number).map((x) => x.body).join('\n') : '';
    ok('σύνοψη: το L1 μέσα, το L2 (έγινε εύρημα) έξω', leadsIn([body]).has(leadHash(L1.link)) && !leadsIn([body]).has(leadHash(L2.link)));
  }
  // ── Ηδη ανοιχτό: σχόλιο μόνο με ό,τι δεν υπάρχει ήδη ───────────────────
  {
    const existing: Issue = { number: 55, title: digestTitle('2026-11-30'), body: 'σύνοψη', labels: ['research'] };
    const g = repo([existing], { 55: [digestComment([L1], 'daily', 'r0')] });
    await run({ topic: 'daily', now: NOW, runUrl: 'r', dryRun: false, client: fake([]), repo: g.r, log: () => {}, feeds: feeds([L1, L2]) });
    const mine = g.commented.filter((x) => x.n === 55);
    ok('ανοιχτό: κανένα νέο ζήτημα σύνοψης', !g.created.some((i) => i.title === existing.title));
    ok('ανοιχτό: ένα σχόλιο μόνο με το L2', mine.length === 1 && leadsIn([mine[0].body]).has(leadHash(L2.link)) && !leadsIn([mine[0].body]).has(leadHash(L1.link)));
  }
  // ── Τίποτα καινούργιο: κανένα σχόλιο ───────────────────────────────────
  {
    const existing: Issue = { number: 55, title: digestTitle('2026-11-30'), body: 'σύνοψη', labels: ['research'] };
    const g = repo([existing], { 55: [digestComment([L1, L2], 'daily', 'r0')] });
    await run({ topic: 'daily', now: NOW, runUrl: 'r', dryRun: false, client: fake([]), repo: g.r, log: () => {}, feeds: feeds([L1, L2]) });
    ok('τίποτα νέο: κανένα σχόλιο στη σύνοψη', !g.commented.some((x) => x.n === 55));
  }
  // ── Δοκιμή: μόνο καταγραφή ─────────────────────────────────────────────
  {
    const g = repo();
    const logs: string[] = [];
    await run({ topic: 'daily', now: NOW, runUrl: 'r', dryRun: true, client: fake([]), repo: g.r, log: (s: string) => logs.push(s), feeds: feeds([L1]) });
    ok('δοκιμή: κανένα ζήτημα, καταγραφή «σύνοψη»', g.created.length === 0 && logs.some((l) => l.includes('σύνοψη') && l.includes('1')));
  }
  // ── Σφάλμα του GitHub στη σύνοψη: η εκτέλεση συνεχίζει, ο λογαριασμός γράφεται ──
  {
    const g = repo();
    g.r.createIssue = async () => { throw new Error('GitHub 502'); };
    let threw = false;
    try {
      await run({ topic: 'daily', now: NOW, runUrl: 'r', dryRun: false, client: fake([]), repo: g.r, log: () => {}, feeds: feeds([L1]) });
    } catch { threw = true; }
    ok('σφάλμα στη σύνοψη: δεν σπάει την εκτέλεση', !threw && g.commented.some((x) => x.n === 7));
  }
}

main().then(
  () => {
    console.log(`\nresearch-digest: ${pass} passed, ${fail} failed`);
    if (fail) process.exit(1);
  },
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
