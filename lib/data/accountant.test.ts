// npx tsx lib/data/accountant.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΤΗΛΗ «ΤΙ ΛΕΙΠΕΙ» ΔΙΑΒΑΖΕΤΑΙ ΑΠΟ ΑΝΘΡΩΠΟ ΠΟΥ ΒΙΑΖΕΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// Ο λογιστής ανοίγει τη λίστα με ογδόντα πελάτες τον Μάρτιο. Δεν διαβάζει
// παραγράφους: κοιτά μια στήλη και αποφασίζει ποιον θα πάρει τηλέφωνο. Άρα
// κάθε φράση πρέπει να στέκεται μόνη της, να είναι στον σωστό αριθμό και η
// σειρά να βάζει μπροστά αυτό που όντως εμποδίζει.
// ═══════════════════════════════════════════════════════════════════════════
import { gapsOf, readinessOf, aadeStateOf, aadeStateLabel, gapKeyOf, joinRequests, askItemWithYear, askParts, answerFor, type ClientCounts, type ClientPack } from './accountant';
import { askForClient } from '@/lib/accountant/askClient';

let pass = 0, fail = 0;
const fails: string[] = [];
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; fails.push(n); } };
const eq = (n: string, got: unknown, want: unknown) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++; else { fail++; fails.push(`${n} — got ${g}, want ${w}`); }
};

const base: ClientCounts = {
  ownerId: 'o1', name: 'Δοκιμή', afm: '123456789', linkedAt: '2026-01-01',
  lastActivity: '2026-03-12T10:00:00Z', requests: [],
  properties: 2, expenses: 18, uncategorised: 0, noSupplierAfm: 0,
  rentsUnpaid: 0, stays: 8, staysNoFee: 0, openRequests: 0,
};

// ── Ο πλήρης φάκελος δεν παράγει θόρυβο ────────────────────────────────────
eq('τίποτα δεν λείπει', gapsOf(base).length, 0);
eq('και το λέει με μία λέξη', readinessOf(gapsOf(base)).label, 'Έτοιμος');

// ── Χωρίς ακίνητο, τα υπόλοιπα δεν λέγονται καν ────────────────────────────
// Ένας πελάτης που μόλις γράφτηκε θα έβγαζε πέντε γραμμές «λείπει», όλες
// συνέπειες του ίδιου πράγματος. Ο λογιστής θα διάβαζε πέντε φορές ότι ο
// λογαριασμός είναι άδειος.
{
  const empty = { ...base, properties: 0, expenses: 0, afm: null };
  eq('ένα ακίνητο λείπει, μία γραμμή', gapsOf(empty).length, 1);
  eq('και είναι η σωστή', gapsOf(empty)[0].key, 'no_properties');
  eq('μπλοκάρει', readinessOf(gapsOf(empty)).label, 'Με εκκρεμότητες');
}

// ── Οι αριθμοί συμφωνούν με τη γλώσσα ──────────────────────────────────────
{
  const one = gapsOf({ ...base, uncategorised: 1 }).find(g => g.key === 'uncategorised')!;
  const many = gapsOf({ ...base, uncategorised: 4 }).find(g => g.key === 'uncategorised')!;
  eq('ενικός', one.item, '1 δαπάνη χωρίς κατηγορία');
  eq('πληθυντικός', many.item, '4 δαπάνες χωρίς κατηγορία');

  const s1 = gapsOf({ ...base, staysNoFee: 1 }).find(g => g.key === 'stays_no_fee')!;
  const s2 = gapsOf({ ...base, staysNoFee: 3 }).find(g => g.key === 'stays_no_fee')!;
  eq('μία κράτηση', s1.item, '1 κράτηση πλατφόρμας χωρίς προμήθεια');
  eq('τρεις κρατήσεις', s2.item, '3 κρατήσεις πλατφόρμας χωρίς προμήθεια');

  const r1 = gapsOf({ ...base, rentsUnpaid: 1 }).find(g => g.key === 'rents_unpaid')!;
  eq('ένα μίσθωμα', r1.item, '1 ανείσπρακτο μίσθωμα');
}

// ── Ό,τι εμποδίζει, μπροστά ────────────────────────────────────────────────
{
  const messy = gapsOf({ ...base, uncategorised: 3, noSupplierAfm: 5, rentsUnpaid: 2, afm: null });
  const firstNonBlocking = messy.findIndex(g => !g.blocking);
  const lastBlocking = messy.map(g => g.blocking).lastIndexOf(true);
  ok('κανένα μπλοκαριστικό μετά από μη μπλοκαριστικό', lastBlocking < firstNonBlocking);
  eq('η κατάσταση το λέει', readinessOf(messy).label, 'Με εκκρεμότητες');
  eq('και μετρά πόσα', readinessOf(messy).blocking, 1);
}

// ── «Σχεδόν έτοιμος» υπάρχει και δεν είναι το ίδιο με «έτοιμος» ───────────
{
  const soft = gapsOf({ ...base, rentsUnpaid: 1 });
  eq('μόνο μαλακές εκκρεμότητες', readinessOf(soft).label, 'Σχεδόν έτοιμος');
  eq('χωρίς μπλοκαριστικά', readinessOf(soft).blocking, 0);
}

// ── Κάθε φράση στέκεται μόνη της ───────────────────────────────────────────
// Καμία δεν ξεκινά με μικρό γράμμα σαν συνέχεια άλλης πρότασης και καμία δεν
// τελειώνει με τελεία: μπαίνει σε κελί στήλης, όχι σε παράγραφο.
{
  const all = gapsOf({ ...base, properties: 1, expenses: 0, uncategorised: 2, noSupplierAfm: 2, rentsUnpaid: 2, staysNoFee: 2, afm: null });
  const bad = all.filter(g => /\.$/.test(g.item) || g.item.trim() !== g.item);
  eq('καμία φράση με τελεία ή κενά στις άκρες', bad.map(g => g.key).join(', '), '');
  const dup = new Set(all.map(g => g.key));
  eq('κάθε κλειδί μία φορά', dup.size, all.length);
}

// ── Το προσυμπληρωμένο Ε2 και ο φάκελος ────────────────────────────────────
// Ο λογιστής βλέπει ΠΛΗΘΗ: πόσες διαφορές, αν ανέβηκε, αν στάλθηκε φάκελος.
// Ενα παλιό «συμφωνεί» μετά από νέο ανέβασμα δεν επιτρέπεται να μείνει.
{
  const pack = (o: Partial<ClientPack> = {}): ClientPack => ({
    ownerAfm: '094014201', differences: 0, checkedAt: '2026-03-10T10:00:00Z', missingCount: 0, missingTop: [],
    filePath: 'o1/accountant-pack/2025/094014201.zip', sizeBytes: 2048, sharedAt: '2026-03-10T10:00:00Z', ...o,
  });
  eq('δεν ανέβηκε', aadeStateOf({ aadeRows: 0, aadeChangedAt: null, packs: [] }).kind, 'not_uploaded');
  eq('χωρίς απάντηση της νέας βάσης: τίποτα δεν λέγεται', gapsOf(base).length, 0);
  eq('ανέβηκε, χωρίς σύγκριση: εκκρεμεί', aadeStateOf({ aadeRows: 3, aadeChangedAt: '2026-03-11T10:00:00Z', packs: [] }).kind, 'pending');
  eq('συμφωνεί', aadeStateOf({ aadeRows: 3, aadeChangedAt: '2026-03-09T10:00:00Z', packs: [pack()] }).kind, 'matches');
  eq('νέο ανέβασμα μετά τη σύγκριση: εκκρεμεί, όχι «συμφωνεί»',
    aadeStateOf({ aadeRows: 3, aadeChangedAt: '2026-03-12T10:00:00Z', packs: [pack()] }).kind, 'pending');
  const two = aadeStateOf({ aadeRows: 5, aadeChangedAt: '2026-03-09T10:00:00Z', packs: [pack({ differences: 2 }), pack({ ownerAfm: '123456783', differences: 1 })] });
  eq('διαφορές από δύο ΑΦΜ αθροίζονται', two, { kind: 'differences', count: 3 });
  eq('η φράση λέει το πλήθος', aadeStateLabel(two), '3 διαφορές με το προσυμπληρωμένο Ε2');
  // Η ΠΡΟΗΓΟΥΜΕΝΗ ΣΥΓΚΡΙΣΗ ΔΕΝ ΧΑΝΕΤΑΙ ΟΣΟ ΠΕΡΙΜΕΝΕΙ Ο ΠΕΛΑΤΗΣ.
  const stale = aadeStateOf({ aadeRows: 3, aadeChangedAt: '2026-03-12T10:00:00Z', packs: [pack({ differences: 2 })] });
  eq('εκκρεμεί, με την τελευταία γνωστή', stale.kind === 'pending' ? stale.last?.count : null, 2);
  eq('η φράση λέει και τι ίσχυε', /έβρισκε 2 διαφορές\./.test(aadeStateLabel(stale)) && /12\/03\/2026/.test(aadeStateLabel(stale)), true);
  eq('χωρίς προηγούμενη σύγκριση, χωρίς «έβρισκε»', /έβρισκε/.test(aadeStateLabel(aadeStateOf({ aadeRows: 3, aadeChangedAt: '2026-03-11T10:00:00Z', packs: [] }))), false);
  const g = gapsOf({ ...base, e2: { aadeRows: 5, aadeChangedAt: '2026-03-09T10:00:00Z', packs: [pack({ differences: 2, filePath: null })] } });
  ok('οι διαφορές μπλοκάρουν', g.some(x => x.key === 'aade_diff' && x.blocking));
  ok('φάκελος που δεν στάλθηκε: λέγεται', g.some(x => x.key === 'pack' && !x.blocking));
  const none = gapsOf({ ...base, e2: { aadeRows: 0, aadeChangedAt: null, packs: [] } });
  ok('το προσυμπληρωμένο που λείπει λέγεται', none.some(x => x.key === 'aade_e2'));
  eq('έτοιμος πελάτης: σύγκριση που συμφωνεί και φάκελος', gapsOf({ ...base, e2: { aadeRows: 2, aadeChangedAt: '2026-03-09T10:00:00Z', packs: [pack()] } }).length, 0);
}

// ── Ενα γεγονός, μία γραμμή: αιτήματα και εκκρεμότητες από την ίδια πηγή ───
{
  // Κάθε φράση που βγάζει το gapsOf αναγνωρίζεται ως το κλειδί της.
  const all = gapsOf({ ...base, afm: null, expenses: 3, uncategorised: 1, noSupplierAfm: 26, staysNoFee: 2, rentsUnpaid: 1,
    e2: { aadeRows: 0, aadeChangedAt: null, packs: [] } });
  for (const g of all) eq(`κλειδί από φράση: ${g.key}`, gapKeyOf(g.item), g.key);
  eq('ενικός και πληθυντικός, ίδιο κλειδί', gapKeyOf('1 δαπάνη χωρίς ΑΦΜ προμηθευτή'), 'no_supplier_afm');
  eq('διαφορές με την ΑΑΔΕ', gapKeyOf('Μία διαφορά με το προσυμπληρωμένο Ε2'), 'aade_diff');
  eq('ελεύθερο κείμενο: κανένα κλειδί', gapKeyOf('Στείλε μου το συμβόλαιο'), null);

  const gaps = gapsOf({ ...base, noSupplierAfm: 26, e2: { aadeRows: 0, aadeChangedAt: null, packs: [] } });
  const reqs = [
    { id: 'q1', item: '25 δαπάνες χωρίς ΑΦΜ προμηθευτή', note: null, createdAt: '2026-11-02T09:00:00Z' },
    { id: 'q2', item: 'Δεν έχει στείλει τον φάκελο για τον λογιστή', note: 'πριν τις 20/11', createdAt: '2026-11-05T09:00:00Z' },
    { id: 'q3', item: '24 δαπάνες χωρίς ΑΦΜ προμηθευτή', note: null, createdAt: '2026-10-01T09:00:00Z' },
    { id: 'q4', item: 'Δεν έχει συμπληρώσει ΑΦΜ', note: null, createdAt: '2026-10-03T09:00:00Z' },
    { id: 'q5', item: 'Στείλε μου το συμβόλαιο', note: null, createdAt: '2026-10-04T09:00:00Z' },
  ];
  const { rows, other } = joinRequests(gaps, reqs);
  const row = (k: string) => rows.find(r => r.gap.key === k);
  // Το σφάλμα της παραγωγής: «26 …» έλεγε «Ζήτησέ το» και το αίτημα «25 …» ζούσε σε δεύτερη λίστα.
  eq('ο αριθμός άλλαξε: το αίτημα μένει στη γραμμή του', row('no_supplier_afm')?.requests.map(r => r.id), ['q1', 'q3']);
  eq('ο φάκελος: ζητήθηκε, με τη σημείωση', row('pack')?.requests[0]?.note, 'πριν τις 20/11');
  eq('ό,τι δεν ζητήθηκε μένει χωρίς αίτημα', row('aade_e2')?.requests.length, 0);
  eq('στα «άλλα» μόνο όσα δεν έχουν σημερινή γραμμή', other.map(r => r.id), ['q4', 'q5']);
  // Κανένα αίτημα δεν χάνεται και κανένα δεν μετρά δύο φορές.
  const placed = [...rows.flatMap(r => r.requests.map(q => q.id)), ...other.map(r => r.id)].sort();
  eq('κάθε αίτημα ακριβώς μία φορά', placed, ['q1', 'q2', 'q3', 'q4', 'q5']);
  eq('χωρίς αιτήματα: όλες οι γραμμές άδειες', joinRequests(gaps, []).rows.every(r => r.requests.length === 0), true);
}

// ── Η ΧΡΗΣΗ ΜΕΣΑ ΣΤΟ ΑΙΤΗΜΑ ΚΑΙ Η ΑΠΑΝΤΗΣΗ ΤΟΥ ΠΕΛΑΤΗ (30/12/2026) ───────────
{
  const item = askItemWithYear('25 δαπάνες χωρίς ΑΦΜ προμηθευτή', 2025);
  eq('το έτος διαβάζεται πίσω', askParts(item), { text: '25 δαπάνες χωρίς ΑΦΜ προμηθευτή', year: 2025 });
  eq('το κλειδί μένει ίδιο με το έτος', gapKeyOf(item), 'no_supplier_afm');
  eq('παλιό αίτημα: χωρίς έτος', askParts('Δεν έχει συμπληρώσει ΑΦΜ').year, null);
  const gap = [{ key: 'owner_afm', item: 'Δεν έχει συμπληρώσει ΑΦΜ', blocking: false }];
  const rq = [{ id: 'a', item: askItemWithYear(gap[0].item, 2025), note: null, createdAt: '2026-12-01' }];
  eq('ίδια χρήση: στη γραμμή του', joinRequests(gap, rq, 2025).rows[0].requests.length, 1);
  eq('άλλη χρήση: στα άλλα, όχι χαμένο', [joinRequests(gap, rq, 2026).rows[0].requests.length, joinRequests(gap, rq, 2026).other.length], [0, 1]);
  const ans = [
    { item: gap[0].item, status: 'dismissed' as const, at: '2026-11-01' },
    { item: askItemWithYear(gap[0].item, 2026), status: 'done' as const, at: '2026-12-05' },
  ];
  eq('η νεότερη απάντηση', answerFor('owner_afm', ans, 2026)?.at, '2026-12-05');
  eq('απάντηση άλλης χρήσης δεν μετρά', answerFor('owner_afm', ans, 2025)?.at, '2026-11-01');
  eq('χωρίς απάντηση', answerFor('pack', ans, 2026), null);

  const at = '2026-12-10T09:00:00Z';
  eq('δεύτερο πρόσωπο, με το έτος', askForClient({ item: askItemWithYear(gap[0].item, 2025), createdAt: at }), 'Συμπλήρωσε το ΑΦΜ σου για τη χρήση 2025');
  eq('παλιό αίτημα: η χρήση της μέρας του', askForClient({ item: '3 δαπάνες χωρίς κατηγορία', createdAt: at }), 'Βάλε κατηγορία σε 3 δαπάνες του 2026');
  eq('ένα', askForClient({ item: '1 ανείσπρακτο μίσθωμα', createdAt: at }), 'Σημείωσε αν εισπράχθηκε 1 μίσθωμα του 2026');
  eq('ελεύθερο κείμενο: όπως γράφτηκε', askForClient({ item: 'Το συμβόλαιο αγοράς', createdAt: at }), 'Το συμβόλαιο αγοράς');
  // Κάθε εκκρεμότητα έχει φράση για τον πελάτη: καμία σε τρίτο πρόσωπο.
  for (const g of [...gapsOf({ ...base, properties: 0 }), ...gapsOf({ ...base, expenses: 0, uncategorised: 2, noSupplierAfm: 1, staysNoFee: 1, rentsUnpaid: 2, afm: null, e2: { aadeRows: 0, aadeChangedAt: null, packs: [] } })]) {
    const say = askForClient({ item: g.item, createdAt: at });
    eq(`«${g.key}» αλλάζει πρόσωπο`, say !== g.item && !/^(Δεν έχει|Καμία)/.test(say), true);
  }
}

console.log(`\naccountant: ${fail === 0 ? `✓ ${pass} έλεγχοι` : `✗ ${fail} απέτυχαν από ${pass + fail}`}`);
if (fail) { console.log(fails.map(f => '  ✗ ' + f).join('\n')); process.exit(1); }
