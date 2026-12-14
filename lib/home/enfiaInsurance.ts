// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΚΠΤΩΣΗ ΕΝΦΙΑ ΓΙΑ ΑΣΦΑΛΙΣΜΕΝΗ ΚΑΤΟΙΚΙΑ: ΠΟΤΕ ΘΥΜΙΖΟΥΜΕ ΚΑΙ ΠΟΣΟ ΑΞΙΖΕΙ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ. 428.147 δικαιούχοι έναντι 6.171.359 φορολογουμένων με ΕΝΦΙΑ (Δελτίο
// Τύπου ΑΑΔΕ 15/03/2026) και η αίτηση ξαναγίνεται κάθε χρόνο στο myPROPERTY
// (docs/product/epektasi-2027.md §4). Μια κάρτα την κατάλληλη εποχή αξίζει.
//
// ΤΟ ΠΟΣΟ ΒΓΑΙΝΕΙ ΑΠΟ ΤΗ ΜΗΧΑΝΗ ΤΟΥ ΕΝΦΙΑ, ΧΩΡΙΣ ΝΕΟ ΠΟΣΟΣΤΟ.
//   · Με τα στοιχεία του εκκαθαριστικού (φόρμα ΕΝΦΙΑ): ο ΕΝΦΙΑ χωρίς και με
//     την έκπτωση `insurance`, από το ίδιο `enfiaForYear`. Η διαφορά.
//   · Μόνο με τα στοιχεία του ακινήτου: η εκτίμηση του `estimateENFIAFromFacts`
//     (που δεν περιέχει την έκπτωση) επί το `enfiaReductionPct('insurance')`.
//     Ο συνδυασμός με την αυτόματη μείωση είναι πολλαπλασιαστικός στη μηχανή
//     (1−w)(1−m), οπότε αυτό είναι ακριβώς το ίδιο νούμερο.
//   · Χωρίς τίποτα από τα δύο: κάρτα χωρίς ποσό.
// Το δηλωμένο ποσό του εκκαθαριστικού ΔΕΝ χρησιμοποιείται: δεν ξέρουμε αν
// περιέχει ήδη την έκπτωση.
//
// ΠΟΤΕ. Από την 1η Ιανουαρίου ως την ανάρτηση του ΕΝΦΙΑ του έτους
// (υποχρέωση `enfia-issue` του lib/tax/greekTaxCalendar.ts): μετά την ανάρτηση
// η έκπτωση έχει ήδη κριθεί. Η ΠΡΟΘΕΣΜΙΑ ΤΗΣ ΑΙΤΗΣΗΣ ΔΕΝ ΖΕΙ ΣΤΟΝ ΚΩΔΙΚΑ: η
// ΑΑΔΕ την ορίζει κάθε χρόνο με απόφαση και το ημερολόγιο δεν έχει τέτοια
// υποχρέωση. Γι' αυτό `deadline` είναι `null` ώσπου να μπει, με πηγή, στο
// greekTaxCalendar· η κάρτα τότε τη δείχνει χωρίς άλλη αλλαγή.
// ═══════════════════════════════════════════════════════════════════════════
import { enfiaReductionPct, enfiaReductionInForce, enfiaTypeBlock, enfiaIsAuxiliary } from '@/lib/billing/enfia';
import { enfiaForYear, type EnfiaSettings, type EnfiaFacts } from '@/lib/facts/enfia';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';
import { MYAADE } from '@/lib/tax/aade';
import { cents } from '@/lib/core/money';

/** Το κλειδί της έκπτωσης στον πίνακα ENFIA_REDUCTIONS. */
export const ENFIA_INSURANCE_KEY = 'insurance';

/** Η αίτηση γίνεται στο myPROPERTY, μέσα από το myAADE (Α.1005/2026). */
export const ENFIA_INSURANCE_URL = MYAADE;

const NOT_A_HOME = new Set(['office', 'shop']);

export interface EnfiaInsuranceInput {
  today: string;
  propType?: string | null;
  settings: EnfiaSettings;
  facts: EnfiaFacts;
  /** Τα έτη όπου ο ιδιοκτήτης πάτησε «Έγινε». */
  doneYears: readonly number[];
}

export interface EnfiaInsuranceReminder {
  year: number;
  /** Πόσο λιγότερος ΕΝΦΙΑ, σε ευρώ· `null` όταν δεν έχουμε στοιχεία. */
  saving: number | null;
  /** Το ποσοστό της έκπτωσης για αυτό το ακίνητο· `null` όταν δεν ξέρουμε αξία. */
  pct: number | null;
  /** Ως πότε δείχνεται η κάρτα (ανάρτηση ΕΝΦΙΑ του ημερολογίου). */
  showUntil: string;
  /** Η προθεσμία αίτησης. Δεν υπάρχει ακόμη στο ημερολόγιο: πάντα `null`. */
  deadline: string | null;
  url: string;
}

const num = (v: unknown): number => {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function enfiaInsuranceReminder(i: EnfiaInsuranceInput): EnfiaInsuranceReminder | null {
  const year = Number(i.today.slice(0, 4));
  if (!Number.isFinite(year) || i.doneYears.includes(year)) return null;
  const t = String(i.propType ?? '').toLowerCase();
  if (enfiaTypeBlock(t) || enfiaIsAuxiliary(t) || NOT_A_HOME.has(t)) return null;

  const issue = greekPropertyTaxObligations(year, 'owner').find(o => o.kind === 'enfia-issue')?.date;
  if (!issue || i.today < `${year}-01-01` || i.today >= issue) return null;
  if (!enfiaReductionInForce(ENFIA_INSURANCE_KEY, year)) return null;

  const others = (i.settings.enfiaReductions ?? []).filter(r => r !== ENFIA_INSURANCE_KEY);
  const without = enfiaForYear({ ...i.settings, enfiaReductions: others }, year, i.facts);
  const homeValue = num(i.settings.enfiaPropVal) || num(i.settings.enfiaTotalVal) || num(i.facts.objValue) || num(i.facts.value);

  let saving: number | null = null;
  if (without.detailed) {
    const withIns = enfiaForYear({ ...i.settings, enfiaReductions: [...others, ENFIA_INSURANCE_KEY] }, year, i.facts);
    saving = cents(without.detailed.annual - (withIns.detailed?.annual ?? without.detailed.annual));
  } else if (without.estimateFrom === 'facts' && without.estimate > 0) {
    saving = cents(without.estimate * enfiaReductionPct(ENFIA_INSURANCE_KEY, homeValue, year) / 100);
  }
  if (saving != null && !(saving > 0)) saving = null;

  return {
    year,
    saving,
    pct: homeValue > 0 || saving != null ? enfiaReductionPct(ENFIA_INSURANCE_KEY, homeValue, year) : null,
    showUntil: issue,
    deadline: null,
    url: ENFIA_INSURANCE_URL,
  };
}
