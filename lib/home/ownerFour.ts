// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΤΕΣΣΕΡΑ ΤΗΣ ΑΡΧΙΚΗΣ: ΕΝΦΙΑ, ΦΟΡΟΣ ΕΝΟΙΚΙΩΝ, ΕΝΟΙΚΙΑ, ΛΟΓΙΣΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης ενός σπιτιού ανοίγει την εφαρμογή για να μάθει τι χρωστά, τι
// μπήκε και αν ο λογιστής τα έχει. Η αρχική του απλού χώρου (lib/nav/workspace.ts)
// το λέει σε τέσσερα κελιά, πριν από οτιδήποτε άλλο.
//
// ΚΑΝΕΝΑΣ ΝΕΟΣ ΥΠΟΛΟΓΙΣΜΟΣ. Τα ποσά έρχονται έτοιμα από τις μηχανές που
// τροφοδοτούν και την υπόλοιπη Επισκόπηση: ο ΕΝΦΙΑ από το `enfiaYear`
// (lib/facts/enfia.ts), ο φόρος από το `propertyRentTax` (lib/facts/rentTax.ts),
// τα ενοίκια από το `rentIncome` (lib/facts/income). Εδώ μόνο διαλέγεται η
// επόμενη δόση και γράφεται τι σημαίνει κάθε αριθμός. Ετσι το κελί και το
// υπόλοιπο της οθόνης δεν μπορούν να διαφωνήσουν.
//
// Τα ποσά γράφονται μόνο με τον μορφοποιητή που δίνει ο καλών (`fe`) και οι
// ημερομηνίες με το `grDate`: κανένα ψηφίο δεν γράφεται με το χέρι.
// ═══════════════════════════════════════════════════════════════════════════

import { ownerShareOfAmount } from '../expenses/sharing'
import { fpRate } from '../core/format'
import { STR_BUSINESS_FROM, STR_BUSINESS_LABELS } from '../facts/strBusiness'

export interface OwnerFourInput {
  year: number;
  /** YYYY-MM-DD, η μέρα της Αθήνας. */
  today: string;
  /** Το ακίνητο νοικιάζεται (μακροχρόνια ή βραχυχρόνια). */
  let: boolean;
  shortTerm: boolean;
  enfia: {
    annual: number; instalments: readonly { no: number; date: string; amount: number }[];
    /** Από πού είναι το ποσό (`enfiaYear().inUse.source`): η εκτίμηση λέγεται εκτίμηση. */
    source?: 'declared' | 'lastYear' | 'estimate' | 'none';
    /** Το έτος του ποσού, όταν δεν είναι το φετινό: τρέχουν ακόμη οι δόσεις του περσινού. */
    year?: number;
    /** Το φετινό εκκαθαριστικό δεν έχει βγει: το ποσό είναι το τελευταίο που γράφτηκε. */
    unissued?: boolean;
  };
  /** Ο φόρος ενοικίων του έτους για αυτό το ακίνητο, όπως τον βγάζει η μηχανή. */
  rentTax: number;
  /** Ο φόρος του μεριδίου του χρήστη, μόνο σε συνιδιοκτησία: το `rentTax` είναι όλου του ακινήτου. */
  ownTax?: number | null;
  /** Βραχυχρόνια που είναι επιχειρηματικό εισόδημα: ο φόρος δεν υπολογίζεται και το λέει (lib/facts/strBusiness.ts). */
  strBusiness?: boolean;
  /** Όσα μπήκαν ως σήμερα. */
  received: number;
  /** Όσα περιμένουμε για όλο το έτος (μίσθωμα × 12). Μηδέν όταν δεν ξέρουμε. */
  expected: number;
  /**
   * Πόσους μήνες του έτους πιάνει η μίσθωση (`leaseMonthsIn`). Χωρίς αυτό, 12.
   * Μίσθωση από τον Ιούλιο δεν «χρωστά» τον Ιανουάριο: το «από» μετρά τους μήνες της.
   */
  leaseMonths?: number;
  /** Μία ανάγνωση με ποσά απέτυχε: φόρος και ενοίκια δεν γράφονται ως ποσά. */
  unread?: boolean;
}

/**
 * Οι μήνες του `year` που πιάνει μια μίσθωση από `start` ως `end` (ISO, το τέλος
 * προαιρετικό). Ο μήνας της έναρξης και ο μήνας της λήξης μετρούν ολόκληροι,
 * όπως οι δόσεις του μισθωτηρίου. Χωρίς ή με χαλασμένη έναρξη, όλη η χρονιά.
 */
export function leaseMonthsIn(year: number, start: string | null | undefined, end: string | null | undefined): number {
  const ym = (d: string | null | undefined): number | null => {
    const m = typeof d === 'string' ? /^(\d{4})-(\d{2})/.exec(d) : null;
    return m ? Number(m[1]) * 12 + Number(m[2]) - 1 : null;
  };
  const from = Math.max(ym(start) ?? year * 12, year * 12);
  const to = Math.min(ym(end) ?? year * 12 + 11, year * 12 + 11);
  return Math.max(0, to - from + 1);
}

export interface OwnerFour {
  enfia: { amount: number | null; missing: boolean; paidOff: boolean; next: { no: number; date: string; amount: number } | null; single: boolean; source: 'declared' | 'lastYear' | 'estimate' | 'none'; year: number; unissued: boolean };
  tax: { amount: number; own: number | null; let: boolean; unread: boolean; strBusiness: boolean };
  rent: { kind: 'rent' | 'stays' | 'none'; amount: number | null; expected: number | null; share: number | null; unread: boolean };
}

/**
 * ΠΟΙΟ ΕΤΟΣ ΕΝΦΙΑ ΠΛΗΡΩΝΕΤΑΙ ΣΗΜΕΡΑ. Οι δόσεις κάθε εκκαθαριστικού φτάνουν ως τον
 * Φεβρουάριο του επόμενου έτους. Τον Ιανουάριο το κελί έδειχνε ήδη τον νέο ΕΝΦΙΑ, με
 * πρώτη δόση τον Μάρτιο, ενώ οι δύο δόσεις που χρωστά ο ιδιοκτήτης δεν φαίνονταν
 * πουθενά (βρέθηκε 02/01/2027). Οσο μένει δόση του περσινού, δείχνουμε εκείνον.
 */
export const payingEnfia = <E extends { annual: number; instalments: readonly { date: string }[] }>(prev: E, now: E, today: string): E =>
  prev.annual > 0 && prev.instalments.some(x => x.date >= today) ? prev : now;

const money = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);

export function ownerFour(i: OwnerFourInput): OwnerFour {
  const annual = money(i.enfia.annual);
  const plan = [...i.enfia.instalments].sort((a, b) => a.date.localeCompare(b.date));
  const next = annual > 0 ? plan.find(x => x.date >= i.today) ?? null : null;
  const received = money(i.received);
  const months = i.leaseMonths == null ? 12 : Math.max(0, Math.min(12, i.leaseMonths));
  const expected = Math.round(money(i.expected) * months / 12 * 100) / 100;
  const earning = i.let || received > 0;
  const unread = !!i.unread;
  return {
    enfia: {
      amount: annual > 0 ? annual : null,
      missing: annual <= 0,
      paidOff: annual > 0 && plan.length > 0 && next === null,
      next: next ? { no: next.no, date: next.date, amount: next.amount } : null,
      single: plan.length === 1,
      source: i.enfia.source ?? 'declared',
      year: i.enfia.year ?? i.year,
      unissued: !!i.enfia.unissued,
    },
    tax: { amount: money(i.rentTax), own: i.ownTax != null && money(i.ownTax) > 0 ? i.ownTax : null, let: earning, unread, strBusiness: !!i.strBusiness },
    rent: earning
      ? { kind: i.shortTerm ? 'stays' : 'rent', amount: received, expected: expected > 0 ? expected : null,
          share: expected > 0 && !unread ? Math.min(1, received / expected) : null, unread }
      : { kind: 'none', amount: null, expected: null, share: null, unread },
  };
}

/**
 * Φαίνονται τα κελιά του φόρου ενοικίων και των ενοικίων; Ναι αν νοικιάζεται, αν μπήκε
 * ενοίκιο φέτος (έφυγε ο ενοικιαστής) ή αν κάτι δεν διαβάστηκε: τότε το λέει το κελί.
 */
export const rentCells = (m: OwnerFour): boolean => m.tax.let || m.tax.amount > 0 || m.tax.unread || m.rent.unread;

export interface FourCell { title: string; value: string; note: string }
export interface FourText { enfia: FourCell; tax: FourCell; rent: FourCell }

/** Σε συνιδιοκτησία, πίσω από τον φόρο όλου του ακινήτου· κενό με 100%. */
export const ownTaxNote = (own: number | null, fe: (n: number) => string, en = false): string =>
  own == null ? '' : en ? ` · whole property, your share ${fe(own)}` : ` · όλου του ακινήτου, δικός σου ${fe(own)}`;

/** Μία γραμμή κάτω από την κορυφή σε συνιδιοκτησία: τα ποσά της είναι όλου του ακινήτου. */
export const ownShareLine = (pct: number, income: number, tax: number | null, fe: (n: number) => string, en = false): string => {
  const p = en ? fpRate(pct).replace(',', '.') : fpRate(pct);
  const own = (n: number) => fe(ownerShareOfAmount(n, pct));
  return en ? `Your ${p}: income ${own(income)}${tax == null ? '' : `, tax ${own(tax)}`}` : `Δικό σου ${p}: έσοδα ${own(income)}${tax == null ? '' : `, φόρος ${own(tax)}`}`;
};

/** Οι λέξεις των κελιών. Ο μορφοποιητής ποσών και ημερομηνιών έρχεται από τον καλώντα. */
export function ownerFourText(
  m: OwnerFour,
  f: { year: number; fe: (n: number) => string; date: (iso: string) => string },
  lang: 'el' | 'en' = 'el',
): FourText {
  const en = lang === 'en';
  const y = f.year;
  const e = m.enfia;
  const enfiaNote = e.missing
    ? (en ? 'Enter the amount from your tax notice' : 'Γράψε το ποσό του εκκαθαριστικού')
    : e.next
      ? e.single
        ? (en ? `One payment by ${f.date(e.next.date)}` : `Εφάπαξ ως ${f.date(e.next.date)}`)
        : (en ? `Installment ${e.next.no}, ${f.date(e.next.date)} · ${f.fe(e.next.amount)}`
              : `${e.next.no}η δόση ${f.date(e.next.date)} · ${f.fe(e.next.amount)}`)
      : (en ? 'All installments for the year are past' : 'Όλες οι δόσεις του έτους πέρασαν');
  const from = e.missing ? '' : e.source === 'estimate' ? (en ? 'Estimate · ' : 'Εκτίμηση · ')
    : e.source === 'lastYear' ? (en ? 'Last year’s amount · ' : 'Περσινό ποσό · ')
    : e.unissued ? (en ? 'With your latest amount · ' : 'Με το τελευταίο ποσό · ') : '';
  const r = m.rent;
  const rentTitle = r.kind === 'stays'
    ? (en ? 'Stay income received' : 'Έσοδα διαμονών που μπήκαν')
    : (en ? 'Rent received' : 'Ενοίκια που μπήκαν');
  const rentNote = r.kind === 'none'
    ? (en ? 'The property is not let' : 'Το ακίνητο δεν νοικιάζεται')
    : r.expected != null
      ? (en ? `of ${f.fe(r.expected)} for ${y}` : `από ${f.fe(r.expected)} του ${y}`)
      : (en ? `So far in ${y}` : `Ως σήμερα, ${y}`);
  const own = ownTaxNote(m.tax.own, f.fe, en);
  const unreadValue = en ? 'Not read' : 'Δεν διαβάστηκε';
  const unreadNote = en ? 'Try again from the card below' : 'Δοκίμασε ξανά από την κάρτα από κάτω';
  return {
    enfia: { title: `${en ? 'ENFIA' : 'ΕΝΦΙΑ'} ${e.year}`, value: e.amount == null ? (en ? 'No amount yet' : 'Χωρίς ποσό') : f.fe(e.amount), note: from + enfiaNote },
    tax: m.tax.strBusiness && !m.tax.unread ? {
      title: en ? `Income tax ${y}` : STR_BUSINESS_LABELS.tax(y),
      value: en ? 'No amount' : 'Χωρίς ποσό',
      note: en ? `From ${STR_BUSINESS_FROM} short-term rentals up, business tax applies` : STR_BUSINESS_LABELS.short,
    } : {
      title: en ? `Rental income tax ${y}` : `Φόρος ενοικίων ${y}`,
      value: m.tax.unread ? unreadValue : f.fe(m.tax.amount),
      note: m.tax.unread ? unreadNote : m.tax.let
        ? (en ? `Estimate for the ${y + 1} tax return` : `Εκτίμηση για τη δήλωση του ${y + 1}`) + own
        : (en ? 'No rent, no rental income tax' : 'Χωρίς ενοίκιο δεν υπάρχει φόρος ενοικίων'),
    },
    rent: r.unread
      ? { title: rentTitle, value: unreadValue, note: unreadNote }
      : { title: rentTitle, value: f.fe(r.amount ?? 0), note: rentNote },
  };
}
