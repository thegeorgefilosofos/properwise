// npx tsx lib/market/ecbResume.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΕΡΑΣΜΑ ΣΥΝΕΧΙΖΕΙ ΑΠΟ ΕΚΕΙ ΠΟΥ ΕΜΕΙΝΕ ΤΟ ΠΡΟΗΓΟΥΜΕΝΟ
// ─────────────────────────────────────────────────────────────────────────
// ΠΑΡΑΓΩΓΗ, 25/12/2026 (net._http_response, market_feed_health()). 08:00 UTC:
// 0 από 10, έξι σειρές έληξαν στα 10″ και στα 25″, τέσσερις δεν ξεκίνησαν γιατί
// τελείωσαν τα 100″. 14:32 UTC: 8 από 10. 14:36 UTC: 10 από 10. Η πηγή είναι
// κατά διαστήματα αργή. Το παλιό πέρασμα ξαναζητούσε και τις δέκα σειρές κάθε
// φορά, με την ίδια σειρά: ό,τι απαντούσε η πηγή πριν αργήσει ήταν πάντα οι
// ίδιες πρώτες· οι τελευταίες δεν έρχονταν ποτέ.
//
// Η πηγή εδώ είναι ψεύτικη (το data-api.ecb.europa.eu δεν ανοίγει από το
// περιβάλλον ανάπτυξης): απαντά σε λίγες κλήσεις και κρεμά τις υπόλοιπες.
// ═══════════════════════════════════════════════════════════════════════════
import { fetchLatest, nextProvenance, pendingSeries, athensDay, seriesPage, ECB_SERIES,
  type Provenance, type MarketKey } from '@/lib/market/ecb';

let pass = 0; const fail: string[] = [];
const eq = (what: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) { pass++; return; }
  fail.push(`${what}\n    περίμενα: ${JSON.stringify(want)}\n    πήρα:     ${JSON.stringify(got)}`);
};

const ok = (value: number, period: string) => ({
  ok: true, status: 200, json: async () => ({
    dataSets: [{ series: { s: { observations: { '0': [value] } } } }],
    structure: { dimensions: { observation: [{ values: [{ id: period }] }] } },
  }),
});
const hang = (init?: { signal?: AbortSignal }) => new Promise<never>((_resolve, reject) => {
  init?.signal?.addEventListener('abort', () => reject(new Error('Signal timed out.')));
});
const fast = { timeoutsMs: [20, 40], budgetMs: 200 };
const N = ECB_SERIES.length;
/** Πόσες σειρές του καταλόγου έχουν έρθει την ημέρα του `now`. */
const freshToday = (p: Provenance, now: string) => N - pendingSeries(p, now).length;
/** Μια ταυτότητα με όλες τις σειρές κατεβασμένες τη στιγμή `at`. */
const allAt = (at: string): Provenance => Object.fromEntries(ECB_SERIES.map(s => [s.key, {
  value: 2.15, asOf: '2026-11-01', source: s.source, basis: s.candidates[0].basis, url: seriesPage(s.candidates[0]), fetchedAt: at,
}])) as Provenance;

async function main() {
  // ── Η ΗΜΕΡΑ ΕΙΝΑΙ ΤΗΣ ΑΘΗΝΑΣ ─────────────────────────────────────────────
  eq('22:30 UTC είναι ήδη η επόμενη μέρα στην Αθήνα (χειμώνας)', athensDay('2026-12-24T22:30:00Z'), '2026-12-25');
  eq('21:30 UTC το καλοκαίρι είναι ήδη η επόμενη μέρα',          athensDay('2026-07-01T21:30:00Z'), '2026-07-02');
  eq('στιγμή που δεν στέκει δίνει κενό',                          athensDay('χθες'), '');

  // ── ΤΙ ΛΕΙΠΕΙ ΚΑΙ ΜΕ ΠΟΙΑ ΣΕΙΡΑ ───────────────────────────────────────────
  const NOW = '2026-12-25T08:30:00Z';
  eq('χωρίς ταυτότητα λείπουν όλες, με τη σειρά του καταλόγου',
    pendingSeries({}, NOW).map(s => s.key), ECB_SERIES.map(s => s.key));
  eq('όλες σημερινές: δεν λείπει καμία', pendingSeries(allAt('2026-12-25T08:00:00Z'), NOW), []);
  eq('όλες χθεσινές: λείπουν όλες',      pendingSeries(allAt('2026-12-24T08:00:00Z'), NOW).length, N);
  const mixed = allAt('2026-12-25T08:00:00Z');
  mixed.euribor_12m = { ...mixed.euribor_12m!, fetchedAt: '2026-12-23T08:00:00Z' };
  mixed.ecb_dfl = { ...mixed.ecb_dfl!, fetchedAt: '2026-12-19T08:00:00Z' };
  delete mixed.bog_housing_fixed;
  eq('η παλαιότερη πρώτη· ό,τι δεν ήρθε ποτέ πριν από όλες',
    pendingSeries(mixed, NOW).map(s => s.key), ['bog_housing_fixed', 'ecb_dfl', 'euribor_12m']);
  const wrong = allAt('2026-12-25T08:00:00Z');
  wrong.bog_housing_new = { ...wrong.bog_housing_new!, url: 'https://data.ecb.europa.eu/data/datasets/MIR/MIR.M.GR.B.A2C.F.R.A.2250.EUR.N' };
  eq('ταυτότητα άλλης σειράς μετρά ως «δεν ήρθε»', pendingSeries(wrong, NOW).map(s => s.key), ['bog_housing_new']);

  // ── ΟΛΑ ΦΡΕΣΚΑ: ΚΑΜΙΑ ΚΛΗΣΗ ───────────────────────────────────────────────
  let calls = 0;
  const counting = async () => { calls++; return ok(2.15, '2026-11'); };
  const today = allAt('2026-12-25T08:00:00Z');
  const r0 = await fetchLatest(NOW, counting as never, { ...fast, previous: today });
  eq('όλα σημερινά: μηδέν κλήσεις στην πηγή', calls, 0);
  eq('όλα σημερινά: τίποτα νέο',              r0.fresh, {});
  eq('όλα σημερινά: κανένα πρόβλημα',         r0.problems, []);
  eq('όλα σημερινά: κρατήθηκαν και τα δέκα',  r0.kept.length, N);
  eq('και η ταυτότητα μένει αυτούσια',        nextProvenance(today, r0.fresh), today);

  // ── ΜΟΝΟ Ο,ΤΙ ΛΕΙΠΕΙ ΖΗΤΙΕΤΑΙ, ΤΑ ΥΠΟΛΟΙΠΑ ΜΕΝΟΥΝ ΑΘΙΚΤΑ ─────────────────
  const asked: string[] = [];
  const spy = async (url: string) => { asked.push(url); return ok(3.33, '2026-12'); };
  const r1 = await fetchLatest(NOW, spy as never, { ...fast, concurrency: 1, previous: mixed });
  eq('τρεις κλήσεις για τις τρεις που λείπουν', asked.length, 3);
  eq('με την παλαιότερη πρώτη', asked.map(u => /A2C\.K|DFR|EURIBOR1YD_/.exec(u)?.[0]), ['A2C.K', 'DFR', 'EURIBOR1YD_']);
  const merged = nextProvenance(mixed, r1.fresh);
  eq('ό,τι ήρθε σήμερα κρατά την τιμή του',     merged.euribor_3m, mixed.euribor_3m);
  eq('ό,τι έλειπε πήρε τη νέα',                 merged.ecb_dfl?.value, 3.33);
  eq('χωρίς `previous` το πέρασμα ζητά τα πάντα, όπως πριν', (await fetchLatest(NOW, counting as never, fast)).kept, []);
  eq('δηλαδή δέκα κλήσεις', calls, N);

  // ── ΑΡΓΗ ΠΗΓΗ: ΤΑ ΠΕΡΑΣΜΑΤΑ ΣΥΓΚΛΙΝΟΥΝ ───────────────────────────────────
  // Σε κάθε πέρασμα η πηγή απαντά στις πρώτες τέσσερις κλήσεις και κρεμά τις
  // υπόλοιπες ώσπου να λήξουν. Το παλιό πέρασμα έπαιρνε κάθε φορά τις ίδιες
  // τέσσερις πρώτες του καταλόγου και έμενε στο 4 από 10 όσες φορές κι αν έτρεχε.
  let served = 0;
  const fewPerPass = (_url: string, init?: { signal?: AbortSignal }) =>
    ++served <= 4 ? Promise.resolve(ok(2.15, '2026-11')) : hang(init);
  let stored: Provenance = allAt('2026-12-24T08:00:00Z');
  const seen: number[] = [];
  for (const at of ['2026-12-25T08:00:00Z', '2026-12-25T08:30:00Z', '2026-12-25T14:30:00Z']) {
    served = 0;
    const r = await fetchLatest(at, fewPerPass as never, { ...fast, previous: stored });
    stored = nextProvenance(stored, r.fresh);
    seen.push(freshToday(stored, at));
  }
  eq('08:00, 08:30, 14:30: 4, μετά 8, μετά 10 από 10', seen, [4, 8, 10]);
  eq('καμία τιμή δεν χάθηκε στη διαδρομή', (Object.keys(stored) as MarketKey[]).length, N);

  // Πηγή αργή για τις πρώτες έξι κλήσεις της ημέρας, γρήγορη μετά.
  let total = 0;
  const slowFirst = (_url: string, init?: { signal?: AbortSignal }) =>
    ++total <= 6 ? hang(init) : Promise.resolve(ok(2.15, '2026-11'));
  stored = allAt('2026-12-24T08:00:00Z');
  const passes: number[] = []; const callsPerPass: number[] = [];
  for (const at of ['2026-12-25T08:00:00Z', '2026-12-25T08:30:00Z', '2026-12-25T14:30:00Z']) {
    const before = total;
    const r = await fetchLatest(at, slowFirst as never, { ...fast, previous: stored });
    stored = nextProvenance(stored, r.fresh);
    passes.push(freshToday(stored, at)); callsPerPass.push(total - before);
  }
  eq('αργή στην αρχή: 10 από 10 στο δεύτερο πέρασμα', passes.slice(1), [N, N]);
  eq('το πρώτο πέρασμα έφερε ό,τι πρόλαβε, όχι όλα', passes[0] > 0 && passes[0] < N, true);
  eq('το δεύτερο ζήτησε μόνο όσα έλειπαν', callsPerPass[1], N - passes[0]);
  eq('και το τρίτο, με όλα φρέσκα, δεν έκανε καμία κλήση', callsPerPass[2], 0);

  if (fail.length) { console.error(`\n✗ ecb συνέχεια: ${fail.length} αποτυχίες\n`); for (const f of fail) console.error('  ' + f); process.exit(1); }
  console.log(`✓ ecb συνέχεια: ${pass} έλεγχοι πέρασαν`);
  finished = true;
}

// Ιδια φύλαξη με το ecbPass.test.ts: πέρασμα που κρέμεται δεν «περνά» σιωπηλά.
let finished = false;
process.on('exit', code => {
  if (!finished && code === 0) { console.error('✗ ecb συνέχεια: η δοκιμή δεν τελείωσε (κρεμάστηκε)'); process.exitCode = 1; }
});
main()
