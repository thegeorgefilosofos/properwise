// npx tsx lib/facts/prices.test.ts
//
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΤΙΜΗ ΚΑΙ ΚΑΘΕ ΟΡΙΟ: ΠΟΤΕ, ΑΠΟ ΠΟΥ, ΜΕ ΤΙΣ ΙΔΙΕΣ ΛΕΞΕΙΣ
// ─────────────────────────────────────────────────────────────────────────
// Η ισότητα με το data/price-sources.json φυλάσσεται στο lib/energy/label.test.ts.
// Εδώ: η γραμμή που γράφουν οι οθόνες, ο πάροχος χωρίς ημερομηνία, τα
// φορολογικά όρια από το μητρώο ισχύος και η κλίμακα σε μία πρόταση.
// ═══════════════════════════════════════════════════════════════════════════
import { PRICE_FACTS, TELECOM_FACTS, telecomAsOf, asOfLine, asOfDate } from './prices';
import { TAX_LIMIT_GROUPS, taxLimitAsOf, taxLimitPending, sourceName, bracketsSentence } from './taxLimits';
import { regulated } from '@/lib/legal/validity';
import { RENTAL_TAX_BRACKETS_2026, RENTAL_TAX_BRACKETS_2025 } from '@/lib/billing/greekTax';
import { feWhole, fpRate } from '@/lib/core/format';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra?: unknown) => {
  if (cond) pass++;
  else { fail++; console.error(`✗ ${name}`, extra ?? ''); }
};

// ── Η γραμμή ────────────────────────────────────────────────────────────────
const power = asOfLine(PRICE_FACTS.electricity);
ok('ρεύμα: ημερομηνία και πηγή', power === `Τελευταία ενημέρωση ${asOfDate(PRICE_FACTS.electricity.checkedAt)} · Πηγή: ${PRICE_FACTS.electricity.source}`, power);
ok('ημερομηνία ηη/μμ/εεεε', asOfDate('2026-10-05') === '05/10/2026' && asOfDate('όχι') === '');
for (const [k, f] of Object.entries({ ...PRICE_FACTS, ...TELECOM_FACTS })) {
  ok(`${k}: έγκυρη ημερομηνία ελέγχου`, !!f.checkedAt && /^\d{4}-\d{2}-\d{2}$/.test(f.checkedAt) && !Number.isNaN(Date.parse(f.checkedAt)));
  ok(`${k}: πηγή με όνομα`, f.source.trim().length > 3);
}

// ── Ο πάροχος που δεν ελέγχθηκε με ημερομηνία ───────────────────────────────
// Ο ΠΑΡΟΧΟΣ ΤΟΥ ΠΑΡΑΔΕΙΓΜΑΤΟΣ ΠΡΕΠΕΙ ΝΑ ΜΗΝ ΕΧΕΙ ΗΜΕΡΟΜΗΝΙΑ, ΑΛΛΙΩΣ Ο ΕΛΕΓΧΟΣ
// ΚΟΚΚΙΝΙΖΕΙ ΓΙΑ ΛΑΘΟΣ ΛΟΓΟ. Η Telekom και η Inalan έχουν ημερομηνία από τις
// 12/10/2026· η HOL δεν έχει ακόμη. Όταν πάρει, το παράδειγμα πηγαίνει σε
// όποιον πάροχο του επιλογέα μένει χωρίς εγγραφή.
ok('το παράδειγμα δεν έχει εγγραφή', !('hol' in TELECOM_FACTS));
const unchecked = telecomAsOf('hol', 'HOL');
ok('χωρίς ημερομηνία: δεν δανείζεται άλλου', unchecked.checkedAt === null);
ok('χωρίς ημερομηνία: το λέει', /Χωρίς ημερομηνία ελέγχου/.test(asOfLine(unchecked)) && !/Τελευταία ενημέρωση/.test(asOfLine(unchecked)));
ok('με ημερομηνία: η δική του', telecomAsOf('nova').checkedAt === TELECOM_FACTS.nova.checkedAt);

// ── Η ασφάλεια: η γραμμή δεν δηλώνει έλεγχο όλου του καταλόγου ────────────
// ΤΟ «ΙΟΥΛΙΟΣ 2026» ΣΤΕΚΟΤΑΝ ΠΑΝΩ ΑΠΟ ΣΑΡΑΝΤΑ ΠΟΣΑ ΧΩΡΙΣ ΠΗΓΗ, με πηγή «ο
// κατάλογος της εφαρμογής» (12/10/2026). Η γραμμή μιλά πλέον μόνο για όσα
// προγράμματα έχουν δική τους πηγή· το ότι η ημερομηνία είναι της παλαιότερης
// από αυτές το φυλάει το app/dashboard/components/insurance/catalog.test.ts.
const ins = asOfLine(PRICE_FACTS.insurance);
ok('ασφάλεια: η πηγή δεν είναι ο δικός μας κατάλογος', !/κατάλογος/.test(PRICE_FACTS.insurance.source), ins);
ok('ασφάλεια: η γραμμή λέει ότι αφορά μόνο όσα γράφουν δική τους πηγή', /μόνο για όσα προγράμματα γράφουν δίπλα τους πηγή/.test(ins), ins);

// ── Τα φορολογικά όρια από το μητρώο ισχύος ────────────────────────────────
for (const g of Object.keys(TAX_LIMIT_GROUPS) as (keyof typeof TAX_LIMIT_GROUPS)[]) {
  const a = taxLimitAsOf(g);
  // Μία εγγραφή χωρίς ημερομηνία ανθρώπινου ελέγχου: όλη η ομάδα χωρίς ημερομηνία.
  const dates = TAX_LIMIT_GROUPS[g].map(id => regulated(id).checkedAt);
  const oldest = dates.includes(null) ? null : [...dates].sort()[0];
  ok(`${g}: ο παλαιότερος έλεγχος της ομάδας`, a.checkedAt === oldest, { got: a.checkedAt, oldest });
  ok(`${g}: πηγή από το μητρώο`, a.url === regulated(TAX_LIMIT_GROUPS[g][0]).source);
  // Η ημερομηνία είναι ανθρώπινος έλεγχος του κανόνα και το λέει· η πηγή είναι
  // ο νόμος ή η ΑΑΔΕ, όχι το δικό μας μητρώο.
  const line = asOfLine(a);
  ok(`${g}: «Κανόνες ελεγμένοι», όχι «Τελευταία ενημέρωση»`, !a.checkedAt || (/^Κανόνες ελεγμένοι \d{2}\/\d{2}\/\d{4} · Πηγή: /.test(line) && !/Τελευταία ενημέρωση/.test(line)), line);
  ok(`${g}: η πηγή δεν είναι το μητρώο`, !/μητρώο/.test(line), line);
  // Κάθε εκκρεμότητα του μητρώου για την ομάδα φτάνει στην οθόνη, μία φορά.
  const want = new Set(TAX_LIMIT_GROUPS[g].map(id => regulated(id).pending?.title).filter(Boolean));
  ok(`${g}: όλες οι εκκρεμότητες, χωρίς διπλά`, taxLimitPending(g).length === want.size && taxLimitPending(g).every(p => want.has(p.title)));
}
ok('πηγή: ΦΕΚ από τη διεύθυνση του Εθνικού Τυπογραφείου', sourceName('https://api.et.gr/apiFEK/1/2025/198/pdf') === 'ΦΕΚ\u00a0Α΄\u00a0198/2025', sourceName('https://api.et.gr/apiFEK/1/2025/198/pdf'));
ok('πηγή: ΑΑΔΕ', sourceName('https://www.aade.gr/polites/enfia') === 'ΑΑΔΕ');
ok('πηγή: άγνωστη διεύθυνση δεν γίνεται «ΑΑΔΕ» με σιγουριά', sourceName('https://example.com/aade.gr/x') === 'ΑΑΔΕ ή ΦΕΚ');

// ── Η κλίμακα σε μία πρόταση, από τα κλιμάκια ──────────────────────────────
const b = RENTAL_TAX_BRACKETS_2026;
const want2026 = `${fpRate(b[0].rate * 100)} έως ${feWhole(b[0].to)}, ${fpRate(b[1].rate * 100)} έως ${feWhole(b[1].to)}, `
  + `${fpRate(b[2].rate * 100)} έως ${feWhole(b[2].to)} και ${fpRate(b[3].rate * 100)} πάνω από αυτά`;
ok('2026: όλα τα κλιμάκια, με «και» χωρίς κόμμα', bracketsSentence(b) === want2026, bracketsSentence(b));
ok('2025: τρία κλιμάκια', bracketsSentence(RENTAL_TAX_BRACKETS_2025).split(' έως ').length === RENTAL_TAX_BRACKETS_2025.length);
ok('ποτέ «Infinity»', !/Infinity/.test(bracketsSentence(b)));

console.log(fail ? `✗ prices: ${fail} απέτυχαν, ${pass} πέρασαν` : `✓ prices: ${pass} έλεγχοι πέρασαν`);
if (fail) process.exit(1);
