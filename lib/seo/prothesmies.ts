// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΠΡΟΘΕΣΜΙΕΣ ΤΟΥ ΙΔΙΟΚΤΗΤΗ, ΜΗΝΑ ΜΗΝΑ — /prothesmies και /prothesmies/yyyy-mm
// ─────────────────────────────────────────────────────────────────────────
// ΜΙΑ ΠΗΓΗ. Κάθε γραμμή των σελίδων βγαίνει από το φορολογικό ημερολόγιο της
// εφαρμογής (lib/tax/greekTaxCalendar.ts), το ίδιο που γράφει τις προθεσμίες
// στο Ημερολόγιο και στέλνει τις υπενθυμίσεις. Δεν υπάρχει εδώ ούτε μία
// ημερομηνία ή υποχρέωση γραμμένη στο χέρι· ό,τι δεν έχει το ημερολόγιο δεν
// το λέει ούτε η σελίδα.
//
// ΔΥΟ ΚΟΙΝΑ. Οι υποχρεώσεις κάθε ιδιοκτήτη (προφίλ `owner`: ΕΝΦΙΑ, Ε9,
// δήλωση εισοδήματος) και όσες αφορούν μόνο τη βραχυχρόνια μίσθωση
// (`short_term`). Η ίδια υποχρέωση δεν γράφεται δύο φορές· όσες είναι μόνο της
// βραχυχρόνιας το λένε.
// ═══════════════════════════════════════════════════════════════════════════
import {
  greekPropertyTaxObligations, CONFIDENCE_LABEL, type TaxObligation,
} from '@/lib/tax/greekTaxCalendar';
import { MONTHS_NOM, monthYearGen } from '@/lib/core/months';

/**
 * Η ημερομηνία του χάρτη για τις σελίδες των προθεσμιών: η τελευταία αλλαγή
 * του ΚΩΔΙΚΑ τους. Οι ημερομηνίες των προθεσμιών αλλάζουν μόνο με το
 * φορολογικό ημερολόγιο, δηλαδή με νέα έκδοση· τότε αλλάζει και αυτή.
 * 30/12/2026: κανόνες δόσεων ΕΝΦΙΑ (#892) και το ημερολόγιο χωρίς εγγραφή (#918).
 */
export const PROTHESMIES_UPDATED = '2026-12-30';

/** Η ρίζα των σελίδων. */
export const PROTHESMIES_PATH = '/prothesmies';

/** Μια προθεσμία του μήνα, με το κοινό της. */
export interface MonthDeadline {
  obligation: TaxObligation;
  /** `true` όταν αφορά μόνο όποιον έχει ακίνητο σε βραχυχρόνια μίσθωση. */
  shortTermOnly: boolean;
  /**
   * Σε ποιον απευθύνεται: κάθε ιδιοκτήτη (`all`), όσους νοικιάζουν με
   * οποιαδήποτε μίσθωση (`rent`), μόνο τη βραχυχρόνια (`short`) ή μόνο τη
   * μακροχρόνια (`long`). Από τα προφίλ του ημερολογίου, όπως είναι.
   */
  audience: 'all' | 'rent' | 'short' | 'long';
  /** «Ημερομηνία του νόμου» ή «Περυσινή ημερομηνία». */
  confidenceLabel: string;
}

/** «2026-10» → { year: 2026, month: 10 }, ή `null` για ό,τι δεν είναι μήνας. */
export function parseMonthKey(key: string): { year: number; month: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(String(key ?? '').trim());
  if (!m) return null;
  const year = Number(m[1]), month = Number(m[2]);
  if (month < 1 || month > 12 || year < 2000 || year > 2100) return null;
  return { year, month };
}

/** { 2026, 10 } → «2026-10». */
export const monthKey = (year: number, month: number): string => `${year}-${String(month).padStart(2, '0')}`;

/** Ο μήνας της ημερομηνίας «YYYY-MM-DD» ως κλειδί. */
export const monthKeyOf = (isoDay: string): string => String(isoDay).slice(0, 7);

/** Ο επόμενος ή ο προηγούμενος μήνας. */
export function shiftMonth(key: string, by: number): string {
  const p = parseMonthKey(key);
  if (!p) return key;
  const i = p.year * 12 + (p.month - 1) + by;
  return monthKey(Math.floor(i / 12), (i % 12) + 1);
}

/** «Οκτώβριο 2026»: η αιτιατική, για «τον …». Οι ελληνικοί μήνες τη σχηματίζουν χωρίς το τελικό -ς. */
export function monthLabelAcc(key: string): string {
  const p = parseMonthKey(key);
  return p ? `${MONTHS_NOM[p.month - 1].replace(/ς$/, '')} ${p.year}` : key;
}

/** «Οκτώβριος 2026». */
export function monthLabel(key: string): string {
  const p = parseMonthKey(key);
  return p ? `${MONTHS_NOM[p.month - 1]} ${p.year}` : key;
}

/** Η λεζάντα του πίνακα του μήνα, σε γενική: «Προθεσμίες Δεκεμβρίου 2026». */
export function deadlinesCaption(key: string): string {
  return `Προθεσμίες ${monthYearGen(key)}`;
}

/**
 * Οι προθεσμίες του μήνα, με σειρά ημερομηνίας. Οι υποχρεώσεις ενός μήνα
 * μπορεί να ανήκουν στο εκκαθαριστικό του προηγούμενου έτους (οι δόσεις ΕΝΦΙΑ
 * του Ιανουαρίου και του Φεβρουαρίου), γι' αυτό ρωτιούνται τρία έτη.
 */
export function deadlinesOfMonth(key: string): MonthDeadline[] {
  const p = parseMonthKey(key);
  if (!p) return [];
  const years = [p.year - 1, p.year, p.year + 1];
  // ΚΑΙ ΤΟ ΠΡΟΦΙΛ ΤΗΣ ΜΑΚΡΟΧΡΟΝΙΑΣ (έλεγχος υπολογιστών, 10/12/2026). Ρωτιόνταν
  // μόνο `owner` και `short_term`, οπότε οι δόσεις φόρου εισοδήματος, που δεν
  // είναι του σκέτου ιδιοκτήτη, έβγαιναν «Μόνο για βραχυχρόνια μίσθωση».
  const owner = years.flatMap(y => greekPropertyTaxObligations(y, 'owner'));
  const long = years.flatMap(y => greekPropertyTaxObligations(y, 'long_term'));
  const str = years.flatMap(y => greekPropertyTaxObligations(y, 'short_term'));
  const ownerIds = new Set(owner.map(o => o.id));
  const longIds = new Set(long.map(o => o.id));
  const strIds = new Set(str.map(o => o.id));
  const seen = new Set<string>();
  const out: MonthDeadline[] = [];
  for (const o of [...owner, ...long, ...str]) {
    if (monthKeyOf(o.date) !== key || seen.has(o.id)) continue;
    seen.add(o.id);
    const audience: MonthDeadline['audience'] = ownerIds.has(o.id) ? 'all'
      : longIds.has(o.id) && strIds.has(o.id) ? 'rent'
      : strIds.has(o.id) ? 'short' : 'long';
    out.push({ obligation: o, shortTermOnly: audience === 'short', audience, confidenceLabel: CONFIDENCE_LABEL[o.confidence] });
  }
  return out.sort((a, b) => a.obligation.date.localeCompare(b.obligation.date) || a.obligation.id.localeCompare(b.obligation.id));
}

/** Πόσοι μήνες μπροστά, μαζί με τον τρέχοντα: ο χάρτης και το όριο της σελίδας. */
const UPCOMING = 12;

/**
 * Οι μήνες που ανοίγουν ως σελίδα: από τον τρέχοντα και δώδεκα μπροστά, όσοι
 * έχουν τουλάχιστον μία προθεσμία. Αυτούς δηλώνει ο χάρτης του ιστότοπου και
 * αυτούς χτίζει το `generateStaticParams`.
 */
export function upcomingMonths(today: string, count = UPCOMING): string[] {
  const start = monthKeyOf(today);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const k = shiftMonth(start, i);
    if (deadlinesOfMonth(k).length) out.push(k);
  }
  return out;
}

/** Πόσοι μήνες πίσω από τον τρέχοντα: όσοι και μπροστά. */
const PAST = 12;

/**
 * ΟΙ ΜΗΝΕΣ ΠΟΥ ΕΧΟΥΝ ΣΕΛΙΔΑ: ΕΝΑ ΠΑΡΑΘΥΡΟ 24 ΜΗΝΩΝ (έλεγχος SEO 22/12/2026).
 * Ως τότε άνοιγε κάθε μήνας με προθεσμία από 2000-01 ως 2100-12 και οι
 * σύνδεσμοι «Προηγούμενος» και «Επόμενος» τους έδεναν αλυσίδα: μια ανίχνευση
 * από την αρχική βρήκε 1.212 μήνες, με τους σημερινούς κανόνες προβεβλημένους σε
 * χρονιές που κανείς δεν έλεγξε. Το #857 έκλεισε το μπροστά· εδώ κλείνει και το
 * πίσω.
 *
 * Ανοίγουν οι δώδεκα μήνες πριν από τον τρέχοντα, ο τρέχων και οι έντεκα μετά.
 * Πίσω δώδεκα, γιατί ο ιδιοκτήτης κοιτά τις περσινές προθεσμίες (εκπρόθεσμη
 * δήλωση, δόση που ξέχασε). Πιο πίσω η σελίδα θα πρόβαλλε τους σημερινούς
 * κανόνες σε χρονιές που κανείς δεν έλεγξε. Εξω από το παράθυρο, 404, όπως ο μήνας χωρίς προθεσμία. Το ίδιο
 * όριο διαβάζουν η σελίδα, οι σύνδεσμοι «Προηγούμενος» και «Επόμενος», ο
 * σύνδεσμος του βοηθού AI και, μέσω του `upcomingMonths`, ο χάρτης και ο
 * κατάλογος.
 */
export function firstMonthPage(today: string, count = PAST): string {
  return shiftMonth(monthKeyOf(today), -count);
}

/** Ο τελευταίος μήνας με σελίδα: ο ενδέκατος μετά τον τρέχοντα, όσο φτάνει ο χάρτης. */
export function lastUpcomingMonth(today: string, count = UPCOMING): string {
  return shiftMonth(monthKeyOf(today), count - 1);
}

/** Ο μήνας ανοίγει ως σελίδα: είναι μήνας, μέσα στο παράθυρο και έχει προθεσμία. */
export function hasMonthPage(key: string, today: string): boolean {
  return !!parseMonthKey(key) && key >= firstMonthPage(today) && key <= lastUpcomingMonth(today)
    && deadlinesOfMonth(key).length > 0;
}

/**
 * Ο μήνας μπαίνει στο ευρετήριο όταν τον δηλώνει ο χάρτης: ΜΙΑ λίστα, το
 * `upcomingMonths`, για χάρτη, κατάλογο και `robots`. Ο περασμένος μήνας του
 * παραθύρου ανοίγει για όποιον τον ψάχνει, αλλά μένει εκτός ευρετηρίου: οι
 * προθεσμίες του έληξαν και στην αναζήτηση θα έπαιρνε τη θέση του τρέχοντος.
 */
export function isIndexedMonth(key: string, today: string): boolean {
  return upcomingMonths(today).includes(key);
}

/** Η διαδρομή της σελίδας ενός μήνα. */
export const monthPath = (key: string): string => `${PROTHESMIES_PATH}/${key}`;

/**
 * Οι ίδιες σελίδες στα αγγλικά (app/en/tax-deadlines). Ίδιο παράθυρο, ίδιες
 * προθεσμίες: αλλάζει μόνο η διαδρομή. Την αντιστοιχία των δύο γλωσσών την κάνει
 * το lib/i18n/paths.ts με τον ίδιο κανόνα· το app/en/tax-deadlines/months.test.ts
 * κρατά τα δύο ίδια.
 */
export const DEADLINES_EN_PATH = '/en/tax-deadlines';
export const monthPathEn = (key: string): string => `${DEADLINES_EN_PATH}/${key}`;
