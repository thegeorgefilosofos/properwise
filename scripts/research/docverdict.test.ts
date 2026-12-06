// npx tsx scripts/research/docverdict.test.ts
//
// Η κρίση πάνω στο ΦΕΚ που κατέβασε ο δρομέας δεν έτρεξε ποτέ (run 46429194047:
// api.et.gr HTTP 200, 824.879 bytes και τρεις φορές «ο αριθμός του νόμου και η
// νέα τιμή δεν βρέθηκαν στο έγγραφο»). Μέσα στο ΦΕΚ ο νόμος γράφεται «ΝΟΜΟΣ ΥΠ’
// ΑΡΙΘΜ. 5355», όχι «5355/2026» και το σχετικό άρθρο είναι πολύ μακριά.
import * as runnerMod from './runnerFetch';
import { runResearch, type Repo } from './run';
import { jsPdfText } from './runnerFetch';
import type { Client } from './agent';
import type { Finding, Verdict } from './schema';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean) { if (cond) { pass++; } else { fail++; console.error(`✗ ${name}`); } }

const R = runnerMod as unknown as Record<string, unknown>;
type Anchored = { excerpt: string; hits: string[] } | null;
const anchorExcerpt = R.anchorExcerpt as ((text: string, f: { claim: string; newValue: string; currentValue?: string; fek?: string }, label?: string) => Anchored) | undefined;

const FEK = 'https://api.et.gr/apiFEK/1/2026/188/pdf';
const ARTICLE = 'Άρθρο 41\nΠαράταση αναστολής φόρου υπεραξίας\nΗ αναστολή της επιβολής του φόρου υπεραξίας από μεταβίβαση ακινήτων παρατείνεται έως τις 31.12.2027.';
const filler = (n: number, seed: string) => Array.from({ length: n }, (_, i) => `Άρθρο ${i + 1}\nΤροποποίηση διατάξεων για ${seed} ${i}. Οι λοιπές διατάξεις ισχύουν όπως ήδη.`).join('\n');
// ~800.000 χαρακτήρες: κεφαλίδα με τον αριθμό του νόμου, σχετικό άρθρο στη μέση και
// δεύτερο σχετικό άρθρο (ΦΠΑ νεόδμητων) αλλού.
const BIG = [
  'ΕΦΗΜΕΡΙΔΑ ΤΗΣ ΚΥΒΕΡΝΗΣΕΩΣ ΤΗΣ ΕΛΛΗΝΙΚΗΣ ΔΗΜΟΚΡΑΤΙΑΣ\nΤΕΥΧΟΣ ΠΡΩΤΟ Αρ. Φύλλου 188 13 Νοεμβρίου 2026\nΝΟΜΟΣ ΥΠ’ ΑΡΙΘΜ. 5355\nΜέτρα της 90ής ΔΕΘ.',
  filler(3000, 'τις συντάξεις'),
  ARTICLE,
  filler(3000, 'την ενέργεια'),
  'Άρθρο 77\nΑναστολή ΦΠΑ στα νεόδμητα\nΗ αναστολή του ΦΠΑ στις πωλήσεις νεόδμητων ακινήτων παρατείνεται έως τις 31.12.2027.',
  filler(1500, 'τα τέλη'),
].join('\n');

const capital: Finding = { subject: 'validity/capital-gains-suspension', claim: 'Παράταση της αναστολής του φόρου υπεραξίας με τον ν. 5355/2026.', currentValue: '31.12.2026', currentText: '', newValue: '31/12/2027', effectiveDate: '', officialUrl: '', secondUrl: '', confidence: 0.8, termsImpact: false, fek: 'ΦΕΚ Α΄ 188/2026' };
const vat: Finding = { ...capital, subject: 'validity/new-build-vat-suspension', claim: 'Παράταση της αναστολής ΦΠΑ στα νεόδμητα με τον ν. 5355/2026.' };

async function main() {
  ok('υπάρχει anchorExcerpt', typeof anchorExcerpt === 'function');
  ok(`το κείμενο της δοκιμής είναι μεγάλο (${BIG.length})`, BIG.length > 400_000);
  if (!anchorExcerpt) return;

  // ── Αγκύρωση σε μακρύ νόμο ──
  const a = anchorExcerpt(BIG, capital, 'Αναστολή φόρου υπεραξίας 15% στη μεταβίβαση ακινήτων');
  ok('υπεραξία: βρίσκει το άρθρο, όχι μόνο την κεφαλίδα', !!a && a.excerpt.includes('Η αναστολή της επιβολής του φόρου υπεραξίας'));
  ok('υπεραξία: το απόσπασμα έως 12.000 χαρακτήρες', !!a && a.excerpt.length <= 12_000);
  ok('υπεραξία: το απόσπασμα είναι αυτούσιο κομμάτι του κειμένου (για τον έλεγχο του αποσπάσματος)', !!a && a.excerpt.split('\n[…]\n').every((p) => BIG.includes(p)));
  ok('υπεραξία: λέει γύρω από ποιους όρους', !!a && a.hits.length > 0);
  const b = anchorExcerpt(BIG, vat, 'Αναστολή ΦΠΑ 24% στα νεόδμητα (οπότε επιβάλλεται ΦΜΑ 3,09%)');
  ok('ΦΠΑ νεόδμητων: βρίσκει το δικό του άρθρο', !!b && b.excerpt.includes('Η αναστολή του ΦΠΑ στις πωλήσεις νεόδμητων'));
  ok('ημερομηνία σε άλλη μορφή (31/12/2027 ↔ 31.12.2027) και χωρίς τόνους', !!anchorExcerpt('… έως τις 31.12.2027 …', { claim: 'x', newValue: '31/12/2027' }));
  ok('τίποτα σχετικό: null', anchorExcerpt(filler(200, 'τα τέλη'), { claim: 'Επίδομα θέρμανσης κατοικιών', newValue: '15/03/2031' }, 'Επίδομα θέρμανσης') === null);

  // ── Ολη η εκτέλεση: ένα κατέβασμα για δύο ευρήματα, κρίση πάνω στο έγγραφο ──
  const usage = { input_tokens: 1000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 0, web_fetch_requests: 0 } };
  const v = (quote: string): Verdict => ({ index: 0, verdict: 'confirmed', officialUrl: FEK, quote, newValue: '31.12.2027', effectiveDate: '2026-11-13', confidence: 0.9, termsImpact: false, reason: 'ΦΕΚ' });
  const scan = () => ({ model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage, content: [{ type: 'web_search_tool_result', tool_use_id: 's', content: [] }, { type: 'tool_use', id: 't1', name: 'report_findings', input: { findings: [capital, vat], note: '' } }] });
  const doc = (quote: string) => () => ({ model: 'claude-opus-5-5', stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 't2', name: 'report_verdicts', input: { verdicts: [v(quote)] } }] });
  const seen: { model: string; messages: { content: unknown }[] }[] = [];
  const script = [scan, doc('Η αναστολή της επιβολής του φόρου υπεραξίας από μεταβίβαση ακινήτων παρατείνεται έως τις 31.12.2027'), doc('Η αναστολή του ΦΠΑ στις πωλήσεις νεόδμητων ακινήτων παρατείνεται έως τις 31.12.2027')];
  const client = { beta: { messages: { async create(p: never) { seen.push(p); const s = script[seen.length - 1]; if (!s) throw new Error('απρόσμενη κλήση στο API'); return s(); } } } } as unknown as Client;
  const created: string[] = [];
  const repo: Repo = { async openIssues() { return []; }, async comments() { return []; }, async createIssue(t) { created.push(t); return created.length; }, async comment() {}, async ledger() { return 7; } };
  let downloads = 0;
  const logs: string[] = [];
  const run = runResearch as unknown as (d: unknown) => Promise<unknown>;
  await run({
    topic: 'daily', now: new Date('2026-11-30T05:17:00Z'), runUrl: 'r', dryRun: false, client, repo, log: (s: string) => logs.push(s),
    http: async (u: string) => { if (u === FEK) { downloads++; return new Response(BIG, { status: 200, headers: { 'content-type': 'text/plain' } }); } return new Response('', { status: 404 }); },
    pdfToText: jsPdfText,
  });
  ok('ένα κατέβασμα του ίδιου ΦΕΚ για δύο ευρήματα', downloads === 1);
  ok('η κρίση πάνω στο έγγραφο έτρεξε και για τα δύο', seen.length === 3 && seen.slice(1).every((s) => s.model === 'claude-opus-5-5'));
  ok('η κρίση πήρε το σωστό άρθρο', JSON.stringify(seen[1]?.messages[0].content ?? '').includes('Η αναστολή της επιβολής του φόρου υπεραξίας'));
  ok('δύο ζητήματα', created.length === 2);
  ok('καταγραφή: «απόσπασμα: N χαρακτήρες γύρω από …»', logs.some((l) => /απόσπασμα: \d+ χαρακτήρες γύρω από/.test(l)));
  ok('καταγραφή: το δεύτερο εύρημα παίρνει το ίδιο κείμενο από τη μνήμη της εκτέλεσης', logs.some((l) => l.includes('ήδη κατεβασμένο')));
  ok('κανένα «δεν βρέθηκαν στο έγγραφο»', !logs.some((l) => l.includes('δεν βρέθηκαν στο έγγραφο')));
  if (fail) console.error(logs.join('\n'));
}

main().then(
  () => {
    console.log(`\nresearch-docverdict: ${pass} passed, ${fail} failed`);
    if (fail) process.exit(1);
  },
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
