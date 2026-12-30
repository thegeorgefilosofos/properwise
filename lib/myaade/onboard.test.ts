// npx tsx lib/myaade/onboard.test.ts
//
// Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ ΑΠΟ ΤΟ Ε9: κάθε ακίνητο παίρνει την κατάσταση που διάλεξε ο
// χρήστης («Τι κάνει το καθένα;»), όχι σιωπηλά «Κενό». Πριν από αυτό, το
// `newPropertyRow` δεν έγραφε καμία από τις δύο στήλες της κατάστασης και το
// `readStatus` διάβαζε το κενό ως «Κενό».
//
// ΜΟΝΟ ΣΥΝΘΕΤΙΚΑ ΣΤΟΙΧΕΙΑ: ΑΤΑΚ 999…, «ΠΑΡΑΔΕΙΓΜΑΤΟΣ», Τ.Κ. 10000.
import { newPropertyRow, commitImport, type CommitRow } from './commit';
import { buildDrafts } from './review';
import { parseMyaadeLines } from './parse';
import { ONBOARD_CHOICES, onboardRows, missingPicks, keepPicks, pickAndFill, manualDraft } from './onboard';
import { readStatus } from '@/lib/property/status';
import { fakeE9Lines } from '@/scripts/perf-bench/e9Fixture';
import { makeFakeDb } from '@/scripts/e2e-money/fakeDb';
import type { SupabaseClient } from '@supabase/supabase-js';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean, detail?: unknown) {
  if (cond) pass++; else { fail++; console.error(`✗ ${name}${detail === undefined ? '' : `\n   ${JSON.stringify(detail)}`}`); }
}

const base: CommitRow = { existingId: null, name: 'Διαμέρισμα', address: null, atak: null, sqm: 70, ownershipPct: 100, floor: null };

// ── Η γραμμή του νέου ακινήτου γράφει την κατάσταση στις δύο στήλες ──
const short = newPropertyRow('u', { ...base, status: 'rent_short' });
ok('Airbnb: status_detail «seasonal», rental_mode «short_term»', short.status_detail === 'seasonal' && short.rental_mode === 'short_term', short);
const long = newPropertyRow('u', { ...base, status: 'rent_long' });
ok('Το νοικιάζω: status_detail «rented», rental_mode «long_term»', long.status_detail === 'rented' && long.rental_mode === 'long_term', long);
const own = newPropertyRow('u', { ...base, status: 'own_use' });
ok('Μένω εγώ: status_detail «own_use», rental_mode null', own.status_detail === 'own_use' && own.rental_mode === null && 'rental_mode' in own, own);
ok('χωρίς επιλογή: καμία στήλη κατάστασης (η προεπιλογή της βάσης)', !('status_detail' in newPropertyRow('u', base)) && !('rental_mode' in newPropertyRow('u', base)));

// ── Οι τέσσερις επιλογές, με τη σειρά της οθόνης ──
ok('τέσσερις επιλογές: νοικιάζω, Airbnb, άδειο, μένω εγώ', ONBOARD_CHOICES.join() === 'rent_long,rent_short,vacant,own_use', ONBOARD_CHOICES);

// ── Από το Ε9 στις γραμμές της καταχώρησης ──
const parsed = parseMyaadeLines(fakeE9Lines([
  { n: 1, sqm: '70,00', tk: '10000' },
  { n: 2, sqm: '55,00', tk: '10000' },
]));
const drafts = parsed.status === 'ok' ? buildDrafts(parsed.doc, [], Infinity) : [];
ok('το συνθετικό Ε9 διαβάζεται: δύο ακίνητα', drafts.length === 2, parsed);
const picks = { [drafts[0]?.key]: 'rent_short', [drafts[1]?.key]: 'own_use' } as const;
ok('χωρίς απάντηση: λείπουν και τα δύο', missingPicks(drafts, {}).length === 2);
ok('με μία απάντηση: λείπει το δεύτερο', missingPicks(drafts, { [drafts[0]?.key]: 'vacant' }).join() === String(drafts[1]?.key));
ok('με όλες τις απαντήσεις: δεν λείπει τίποτα', missingPicks(drafts, picks).length === 0);

// ── Η ΠΡΩΤΗ ΑΠΑΝΤΗΣΗ ΣΥΜΠΛΗΡΩΝΕΙ ΤΑ ΥΠΟΛΟΙΠΑ (10/12/2026) ─────────────────────
// Ενα πάτημα για όλα όταν όλα κάνουν το ίδιο. Τα συμπληρωμένα φαίνονται
// επιλεγμένα και αλλάζουν με ένα πάτημα· όσα απάντησε ο χρήστης δεν πειράζονται.
const k0 = drafts[0]?.key, k1 = drafts[1]?.key;
const one = pickAndFill(drafts, {}, k0, 'rent_long');
ok('πρώτη απάντηση: γεμίζει και το δεύτερο', one.picks[k0] === 'rent_long' && one.picks[k1] === 'rent_long' && one.filled.join() === String(k1));
const changed = pickAndFill(drafts, one.picks, k1, 'own_use');
ok('αλλαγή στο δεύτερο: δεν πειράζει το πρώτο', changed.picks[k0] === 'rent_long' && changed.picks[k1] === 'own_use' && changed.filled.length === 0);
const again = pickAndFill(drafts, changed.picks, k0, 'vacant');
ok('αλλαγή στο πρώτο αργότερα: δεν ξαναγεμίζει τα απαντημένα', again.picks[k1] === 'own_use');
ok('με την πρώτη απάντηση δεν λείπει τίποτα', missingPicks(drafts, one.picks).length === 0);

// ── ΧΩΡΙΣ Ε9: ΜΙΑ ΔΙΕΥΘΥΝΣΗ ────────────────────────────────────────────────
const md = manualDraft('  Οδός   Παραδείγματος 12 ');
const mrow = onboardRows([md], { [md.key]: 'own_use' })[0];
ok('διεύθυνση: νέο ακίνητο με όνομα τη διεύθυνση', mrow.existingId === null && mrow.name === 'Οδός Παραδείγματος 12' && mrow.address === 'Οδός Παραδείγματος 12', mrow);
ok('διεύθυνση: τίποτα επινοημένο', mrow.sqm === null && mrow.floor === null && mrow.atak === null && !mrow.enfia, mrow);
ok('διεύθυνση: με την κατάσταση που διάλεξε', readStatus(newPropertyRow('u1', mrow) as Parameters<typeof readStatus>[0]) === 'own_use');
const rows = onboardRows(drafts, picks);
ok('κάθε γραμμή φέρει τη δική της κατάσταση', rows[0]?.status === 'rent_short' && rows[1]?.status === 'own_use', rows);
ok('όσα δεν χωρούν στο πακέτο δεν περνούν', onboardRows(buildDrafts(parsed.status === 'ok' ? parsed.doc : (null as never), [], 1), picks).length === 1);

// ── Η καταχώρηση: ό,τι διάλεξε γράφεται, ποτέ «Κενό» σιωπηλά ──
async function commitCheck() {
  let n = 0;
  const fake = makeFakeDb(c => {
    if (c.table === 'myaade_imports' && c.op === 'insert') return { data: { id: 'b1' }, error: null };
    if (c.table === 'user_properties' && c.op === 'insert') return { data: { id: `new${n++}` }, error: null };
    return undefined;
  });
  const out = await commitImport(fake.db as unknown as SupabaseClient, {
    userId: 'u1', kind: 'e9', year: 2026, total: null, foundCount: rows.length, rows, known: [], docDate: '2026-11-09',
  });
  const ins = fake.calls.filter(c => c.table === 'user_properties' && c.op === 'insert').map(c => c.payload as Record<string, string | null>);
  ok('καταχώρηση: δύο νέα ακίνητα', out.ok && out.created.length === 2, out);
  ok('καταχώρηση: το πρώτο διαβάζεται «Βραχυχρόνια», όχι «Κενό»', readStatus(ins[0]) === 'rent_short', ins[0]);
  ok('καταχώρηση: το δεύτερο διαβάζεται «Ιδιοχρησία», όχι «Κενό»', readStatus(ins[1]) === 'own_use', ins[1]);
}

ok('πίσω και μπροστά: η απάντηση της διεύθυνσης μένει', keepPicks('address', { 1: 'rent_long' })[1] === 'rent_long' && Object.keys(keepPicks('e9', { 1: 'rent_long' })).length === 0);

commitCheck().then(() => {
  console.log(fail === 0 ? `✓ πρώτη είσοδος από το Ε9: ${pass} έλεγχοι πέρασαν` : `✗ πρώτη είσοδος από το Ε9: ${fail} απέτυχαν από ${pass + fail}`);
  process.exit(fail ? 1 : 0);
});
