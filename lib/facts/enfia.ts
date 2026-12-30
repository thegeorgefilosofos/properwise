// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΝΦΙΑ ΤΟΥ ΕΤΟΥΣ: ΜΙΑ ΠΗΓΗ, ΜΑΖΙ ΜΕ ΤΙΣ ΔΟΣΕΙΣ ΚΑΙ ΤΙΣ ΗΜΕΡΟΜΗΝΙΕΣ ΤΟΥΣ
// ─────────────────────────────────────────────────────────────────────────
// Η `enfiaForYear` ζούσε στο app/dashboard/components/useEnfia.ts, αρχείο
// πελάτη· την καλούσε μόνο η Λογιστική. Η Επισκόπηση έγραφε δίπλα στα
// στοιχεία του ακινήτου «Εκτιμώμενος ΕΝΦΙΑ» το ωμό `user_properties.enfia`,
// δηλαδή άλλο ποσό από την Κατάσταση για το ίδιο έτος και με λάθος όνομα: το
// ποσό εκείνο είναι του εκκαθαριστικού, όχι εκτίμηση. Ο Προϋπολογισμός και οι
// Λογαριασμοί είχαν δική τους σειρά πηγών (lib/billing/propertyFacts.ts
// `resolveEnfia`, ανάποδα από εδώ).
//
// Εδώ ο κανόνας: δηλωμένο φετινό (φόρμα ή καρτέλα) > περσινό > εκτίμηση, με
// την πηγή του· και οι δόσεις (έως δώδεκα, καμία κάτω από 10€) με ημερομηνία από το φορολογικό ημερολόγιο
// (lib/tools/enfiaSchedule.ts). Τα ποσά τα υπολογίζει το lib/billing/enfia.ts.
// ═══════════════════════════════════════════════════════════════════════════
import {
  estimateENFIAFromFacts, atticaMainlandFromPostcode, enfiaInUse, enfiaLastYearAnnual,
  type ENFIAResult, type EnfiaInUse,
} from '@/lib/billing/enfia';
import { resolveEnfia } from '@/lib/billing/propertyFacts';
import { enfiaInstalments, grDateLong, type EnfiaInstalment } from '@/lib/tools/enfiaSchedule';
import { enfiaDueDates } from './deadlines';
import { ENFIA_LABELS } from './labels';
import { enfiaFromSettings, effectiveEnfiaAge } from './enfiaForm';

// Το «Δεν γνωρίζω» ΔΕΝ είναι απουσία επιλογής: είναι η ουδέτερη επιλογή, με
// συντελεστή 1,00. Ο χρήστης πρέπει να μπορεί να τη διαλέξει ρητά και να
// είναι αυτή που βρίσκει μπροστά του.
export const ENFIA_UNKNOWN = '';

export const ENFIA_DEFAULTS = {
  // Φετινό, αν το έχει ήδη στα χέρια του.
  enfiaAnnual: '', enfiaMonthly: '',
  // Το σύνολο του εκκαθαριστικού (όλα τα ακίνητα του ΑΦΜ) και το έτος του: από
  // αυτό βγαίνει πόσες δόσεις μπαίνουν στις υπενθυμίσεις (lib/calendar/enfiaTotals.ts).
  enfiaStatementTotal: '', enfiaStatementYear: '',
  // Περσινό: το ένα από τα δύο αρκεί.
  enfiaLastAnnual: '', enfiaLastInstalment: '', enfiaLastCount: ENFIA_UNKNOWN,
  // Εκτίμηση, μόνο όταν δεν υπάρχει κανένα από τα δύο.
  enfiaSqm: '', enfiaZone: ENFIA_UNKNOWN, enfiaFloor: ENFIA_UNKNOWN, enfiaAge: ENFIA_UNKNOWN,
  enfiaOwnership: '100', enfiaTotalVal: '', enfiaPropVal: '',
  enfiaReductions: [] as string[],
};

export type EnfiaSettings = typeof ENFIA_DEFAULTS;

/** Τα στοιχεία του ακινήτου που ξέρει ήδη η εφαρμογή. */
export interface EnfiaFacts {
  /** Το «ΕΝΦΙΑ που πληρώνεις» της καρτέλας του ακινήτου, ήδη στο μερίδιο. */
  stored?: number | null;
  /** Η εμπορική αξία· μόνο όταν λείπει η αντικειμενική. */
  value?: number | null;
  /**
   * Η αντικειμενική αξία ΟΛΟΚΛΗΡΟΥ του ακινήτου, όχι του μεριδίου· το μερίδιο
   * το δίνει το `ownershipPct`. Από αυτήν βγαίνει ο ΕΝΦΙΑ (η πηγή του νόμου
   * είναι στο lib/billing/enfia.ts), γι' αυτό προηγείται της εμπορικής.
   */
  objValue?: number | string | null;
  sqm?: number | null;
  yearBuilt?: number | string | null;
  floor?: string | number | null;
  propType?: string | null;
  ownershipPct?: number | null;
  /** Ο ΤΚ του ακινήτου· κρίνει αν ισχύει η μείωση του μικρού οικισμού (Αττική). */
  postalCode?: string | null;
  /**
   * Έτος → πλήθος δόσεων του ΕΚΚΑΘΑΡΙΣΤΙΚΟΥ του φορολογούμενου, όταν υπάρχει
   * γνωστό σύνολο (lib/calendar/enfiaTotals.ts). Το ποσό του ακινήτου μοιράζεται
   * στις ίδιες δόσεις με το Ημερολόγιο, όχι σε δικές του.
   */
  instalmentCounts?: Readonly<Record<number, number>>;
}

export interface EnfiaNow {
  /** Το ποσό σε χρήση και από πού ήρθε. */
  inUse: EnfiaInUse;
  /** Το φετινό δηλωμένο προέρχεται από τον πίνακα ή από την καρτέλα του ακινήτου. */
  declaredFrom: 'form' | 'property' | null;
  /** Το περσινό, όπως το έγραψε ο ιδιοκτήτης (0 όταν λείπει). */
  lastYear: number;
  /** Η ανάλυση της φόρμας του πίνακα, όταν έχει συμπληρωθεί. */
  detailed: ENFIAResult | null;
  /** Η εκτίμηση που θα χρησιμοποιούνταν (0 όταν δεν βγαίνει καμία). */
  estimate: number;
  /** Από πού βγαίνει η εκτίμηση. */
  estimateFrom: 'form' | 'facts' | null;
  /**
   * Με ποια αξία βγήκε η εκτίμηση από τα στοιχεία της καρτέλας· `null` όταν δεν
   * βγήκε από αυτά (φόρμα ή καμία εκτίμηση).
   */
  estimateBasis: 'objective' | 'market' | null;
  /** Ηπειρωτική Αττική από τον ΤΚ· `null` όταν δεν ξέρουμε. */
  atticaMainland: boolean | null;
  /**
   * Το κλειδί παλαιότητας που μπαίνει στη μηχανή: το αποθηκευμένο, εκτός από τα
   * δύο των παλιών κτιρίων, που βγαίνουν από το έτος κατασκευής της καρτέλας
   * (`effectiveEnfiaAge`). Αυτό δείχνει και ο επιλογέας του πίνακα.
   */
  ageKey: string;
}

/**
 * Ο ΕΝΦΙΑ ενός ακινήτου για ένα έτος. Καθαρή συνάρτηση: ό,τι γράφει η φόρμα του
 * πίνακα και ό,τι ξέρει η καρτέλα του ακινήτου, μία απάντηση.
 */
export function enfiaForYear(s: EnfiaSettings, year: number, facts: EnfiaFacts = {}): EnfiaNow {
  const lastYear = enfiaLastYearAnnual({
    annual: s.enfiaLastAnnual, instalment: s.enfiaLastInstalment, instalments: s.enfiaLastCount,
  });
  const atticaMainland = atticaMainlandFromPostcode(facts.postalCode);
  const detailed = enfiaFromSettings(s, year, atticaMainland, facts.yearBuilt);
  // Η ΑΝΤΙΚΕΙΜΕΝΙΚΗ ΠΡΙΝ ΑΠΟ ΤΗΝ ΕΜΠΟΡΙΚΗ. Η μηχανή βγάζει την τιμή ζώνης από την
  // αξία (`enfiaZonePriceFromObjective`) και τα όρια (μείωση, Ενότητα Γ) τα κρίνει ο νόμος στην
  // αντικειμενική. Η εκτίμηση έπαιρνε την εμπορική και αγνοούσε την αντικειμενική
  // που έγραψε ο χρήστης· σε διαμέρισμα 90 τ.μ. με 180.000€ εμπορική και
  // 96.000€ αντικειμενική έβγαζε άλλο κλιμάκιο μείωσης. Και όποιος είχε μόνο
  // αντικειμενική (το κύριο πεδίο του οδηγού) δεν έπαιρνε εκτίμηση καθόλου.
  // Μηδέν, αρνητικό ή μη αριθμός → εμπορική.
  const obj = Number(facts.objValue) > 0 ? Number(facts.objValue) : 0;
  const mkt = Number(facts.value) > 0 ? Number(facts.value) : 0;
  const fromFacts = detailed ? null : estimateENFIAFromFacts({
    value: obj || mkt, sqm: facts.sqm, yearBuilt: facts.yearBuilt, floor: facts.floor,
    taxYear: year, propType: facts.propType, ownershipPct: facts.ownershipPct, objective: obj > 0,
  });
  const estimate = detailed?.annual ?? fromFacts?.annual ?? 0;

  // ΤΟ ΦΕΤΙΝΟ ΤΟΥ ΠΙΝΑΚΑ ΠΡΙΝ ΑΠΟ ΤΟ ΠΟΣΟ ΤΗΣ ΚΑΡΤΕΛΑΣ. Και τα δύο είναι ποσά
  // που έγραψε ο ιδιοκτήτης· αυτό του πίνακα ζητά ρητά το ΦΕΤΙΝΟ εκκαθαριστικό,
  // ενώ της καρτέλας μπορεί να γράφτηκε πριν από χρόνια. Και μόνο έτσι μια
  // διόρθωση στον πίνακα φαίνεται αμέσως στην Κατάσταση.
  const formDeclared = enfiaInUse(s.enfiaAnnual, s.enfiaMonthly, 0).annual;
  const stored = resolveEnfia({ propertyEnfia: facts.stored }).annual;
  const declared = formDeclared || stored;
  const inUse = enfiaInUse(declared, '', estimate, lastYear);

  return {
    inUse,
    declaredFrom: formDeclared > 0 ? 'form' : stored > 0 ? 'property' : null,
    lastYear,
    detailed,
    estimate,
    estimateFrom: detailed ? 'form' : fromFacts ? 'facts' : null,
    estimateBasis: fromFacts ? (obj ? 'objective' : 'market') : null,
    atticaMainland,
    ageKey: effectiveEnfiaAge(s.enfiaAge, facts.yearBuilt, year),
  };
}


export interface EnfiaYear extends EnfiaNow {
  year: number;
  /** Το ετήσιο σε χρήση. */
  annual: number;
  /** Η ετικέτα που λέει από πού βγήκε. */
  label: string;
  /**
   * Οι δόσεις του έτους, με ημερομηνία· κενό χωρίς ποσό. Έως δώδεκα και καμία
   * κάτω από `ENFIA_MIN_INSTALMENT` (lib/tools/enfiaSchedule.ts): για μικρό ποσό
   * λιγότερες, πάντα από την 1η δόση του ημερολογίου (20.10.2026).
   */
  instalments: EnfiaInstalment[];
  /**
   * `true` όταν όλες οι ημερομηνίες είναι του νόμου, για εκκαθαριστικό
   * που έχει εκδοθεί. Αλλιώς οι ενδιάμεσες είναι προβολή του περσινού μοτίβου.
   */
  datesConfirmed: boolean;
}

/** Ο ΕΝΦΙΑ του έτους με την ετικέτα και τις δόσεις του. Η μία απάντηση για κάθε οθόνη. */
export function enfiaYear(s: EnfiaSettings, year: number, facts: EnfiaFacts = {}): EnfiaYear {
  const now = enfiaForYear(s, year, facts);
  const annual = now.inUse.annual;
  const src = now.inUse.source;
  // Η εκτίμηση από την εμπορική το λέει στην ετικέτα: είναι η πιο χοντρή.
  const label = src === 'estimate' && now.estimateFrom === 'facts' && now.estimateBasis === 'market'
    ? ENFIA_LABELS.estimateMarket : ENFIA_LABELS[src];
  // ΟΙ ΗΜΕΡΟΜΗΝΙΕΣ ΕΙΝΑΙ ΤΟΥ ΦΟΡΟΛΟΓΙΚΟΥ ΗΜΕΡΟΛΟΓΙΟΥ, τα ποσά του προγράμματος
  // δόσεων. Το πρόγραμμα έβγαζε πάντα Μάρτιο ως Φεβρουάριο· το ημερολόγιο ξέρει
  // τον μήνα έκδοσης κάθε εκκαθαριστικού. Όπου το ημερολόγιο δεν έχει ημερομηνία
  // (έτος χωρίς απόφαση), μένει η προβολή και το `datesConfirmed` το λέει.
  const due = enfiaDueDates(year);
  const byNo = new Map(due.map(d => [d.no, d]));
  const instalments = enfiaInstalments(annual, year, facts.instalmentCounts?.[year]).map(i => {
    const d = byNo.get(i.no);
    return d ? { ...i, date: d.date, label: grDateLong(d.date) } : i;
  });
  const datesConfirmed = instalments.length > 0
    && instalments.every(i => byNo.get(i.no)?.confidence === 'statutory');
  return { ...now, year, annual, label, instalments, datesConfirmed };
}

/** Οι δόσεις που έληξαν ως `today` και οι υπόλοιπες, με τα αθροίσματά τους σε
 *  λεπτά. Για τη Νόα: χωρίς αυτό άθροιζε μόνη της και άφηνε «περίπου ....». */
export function enfiaSplit(instalments: readonly { date: string; amount: number }[], today: string): {
  past: number; pastSum: number; left: number; leftSum: number;
} {
  const cents = (xs: readonly { amount: number }[]) => xs.reduce((a, i) => a + Math.round(i.amount * 100), 0) / 100;
  const past = instalments.filter(i => i.date < today);
  const left = instalments.filter(i => i.date >= today);
  return { past: past.length, pastSum: cents(past), left: left.length, leftSum: cents(left) };
}
