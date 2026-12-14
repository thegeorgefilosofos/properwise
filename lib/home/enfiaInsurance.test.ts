// npx tsx lib/home/enfiaInsurance.test.ts
//
// Η υπενθύμιση της έκπτωσης ΕΝΦΙΑ για ασφαλισμένη κατοικία. Ελέγχεται ότι:
// το ποσό βγαίνει από τη μηχανή του ΕΝΦΙΑ (lib/billing/enfia.ts, μόνο ανάγνωση),
// η κάρτα φαίνεται από την 1η Ιανουαρίου ως την ανάρτηση του ΕΝΦΙΑ του
// ημερολογίου, χάνεται με το «Έγινε» για τη χρονιά και δεν εφευρίσκει προθεσμία.
import { enfiaInsuranceReminder } from './enfiaInsurance';
import { ENFIA_DEFAULTS, enfiaForYear } from '@/lib/facts/enfia';
import { estimateENFIAFromFacts, enfiaReductionPct } from '@/lib/billing/enfia';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';
import { cents } from '@/lib/core/money';

let pass = 0, fail = 0;
function eq(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++; else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`); }
}

const FORM = { ...ENFIA_DEFAULTS, enfiaSqm: '42', enfiaZone: '1501_2500', enfiaOwnership: '100' };
const issue2027 = greekPropertyTaxObligations(2027, 'owner').find(o => o.kind === 'enfia-issue')!.date;

{
  const r = enfiaInsuranceReminder({ today: '2027-01-20', propType: 'apartment', settings: FORM, facts: {}, doneYears: [] });
  const without = enfiaForYear(FORM, 2027).detailed!.annual;
  const withIns = enfiaForYear({ ...FORM, enfiaReductions: ['insurance'] }, 2027).detailed!.annual;
  eq('Ιανουάριος, με στοιχεία ΕΝΦΙΑ: εμφανίζεται για το φετινό έτος', r?.year, 2027);
  eq('η εξοικονόμηση είναι η διαφορά της ίδιας μηχανής', r?.saving, cents(without - withIns));
  eq('η εξοικονόμηση δεν είναι μηδέν', (r?.saving ?? 0) > 0, true);
  eq('το ποσοστό από τον πίνακα εκπτώσεων', r?.pct, enfiaReductionPct('insurance', 0, 2027));
  eq('η κάρτα δείχνει ως την ανάρτηση του ΕΝΦΙΑ', r?.showUntil, issue2027);
  eq('καμία προθεσμία αίτησης που δεν ζει στον κώδικα', r?.deadline, null);
}
{
  const r = enfiaInsuranceReminder({ today: '2027-01-20', propType: 'apartment', settings: { ...FORM, enfiaReductions: ['insurance'] }, facts: {}, doneYears: [] });
  const without = enfiaForYear(FORM, 2027).detailed!.annual;
  const withIns = enfiaForYear({ ...FORM, enfiaReductions: ['insurance'] }, 2027).detailed!.annual;
  eq('την πήρε πέρσι: ξαναζητιέται, ίδιο ποσό', r?.saving, cents(without - withIns));
}
{
  const facts = { value: 150_000, sqm: 70, yearBuilt: 2000, propType: 'apartment' };
  const r = enfiaInsuranceReminder({ today: '2027-02-01', propType: 'apartment', settings: ENFIA_DEFAULTS, facts, doneYears: [] });
  const est = estimateENFIAFromFacts({ value: 150_000, sqm: 70, yearBuilt: 2000, taxYear: 2027, propType: 'apartment' })!.annual;
  eq('μόνο από τα στοιχεία του ακινήτου: εκτίμηση επί ποσοστό', r?.saving, cents(est * enfiaReductionPct('insurance', 150_000, 2027) / 100));
}
{
  const r = enfiaInsuranceReminder({ today: '2027-02-01', propType: 'apartment', settings: ENFIA_DEFAULTS, facts: {}, doneYears: [] });
  eq('χωρίς στοιχεία: κάρτα χωρίς ποσό', [r != null, r?.saving], [true, null]);
}
eq('Δεκέμβριος: δεν είναι η ώρα', enfiaInsuranceReminder({ today: '2026-12-07', propType: 'apartment', settings: FORM, facts: {}, doneYears: [] }), null);
eq('μετά την ανάρτηση: όχι', enfiaInsuranceReminder({ today: issue2027, propType: 'apartment', settings: FORM, facts: {}, doneYears: [] }), null);
eq('«Έγινε» για τη χρονιά: όχι', enfiaInsuranceReminder({ today: '2027-01-20', propType: 'apartment', settings: FORM, facts: {}, doneYears: [2027] }), null);
eq('το «Έγινε» της περσινής χρονιάς δεν κρύβει τη φετινή',
  enfiaInsuranceReminder({ today: '2027-01-20', propType: 'apartment', settings: FORM, facts: {}, doneYears: [2026] })?.year, 2027);
eq('οικόπεδο: όχι', enfiaInsuranceReminder({ today: '2027-01-20', propType: 'land', settings: FORM, facts: {}, doneYears: [] }), null);
eq('αποθήκη: όχι', enfiaInsuranceReminder({ today: '2027-01-20', propType: 'warehouse', settings: FORM, facts: {}, doneYears: [] }), null);

console.log(`home/enfiaInsurance.test.ts: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
