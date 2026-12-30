// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΕΙΝΑΙ ΚΑΘΕ ΣΤΗΛΗ: ΑΠΟ ΤΗΝ ΕΠΙΚΕΦΑΛΙΔΑ ΚΑΙ ΑΠΟ ΤΟ ΠΕΡΙΕΧΟΜΕΝΟ
// ─────────────────────────────────────────────────────────────────────────
// Κάθε ιδιοκτήτης γράφει τον πίνακά του αλλιώς. Πρώτα κρίνει η επικεφαλίδα, με τις λέξεις
// που χρησιμοποιεί ο κόσμος. Όπου δεν αρκεί, κρίνουν τα κελιά: ΑΦΜ με σωστό ψηφίο ελέγχου,
// ΑΤΑΚ, email, τηλέφωνο, ημερομηνία. Ό,τι μένει αβέβαιο δεν μαντεύεται: `sure: false` και η
// οθόνη ρωτά μία ερώτηση με δύο ή τρεις απαντήσεις.
// ═══════════════════════════════════════════════════════════════════════════
import { key, isBlank, money, date, afm, atak, phone, email, postcode } from './values';

export const FIELDS = [
  'name', 'address', 'number', 'area', 'region', 'postcode', 'floor', 'sqm', 'atak', 'use',
  'tenant', 'surname', 'firstname', 'afm', 'phone', 'email',
  'rent', 'deposit', 'start', 'end', 'dueDay',
] as const;
export type Field = (typeof FIELDS)[number];

export interface Column {
  index: number;
  /** Η επικεφαλίδα όπως γράφτηκε ή κενό. */
  title: string;
  /** Το πρώτο γεμάτο κελί, για να θυμηθεί ο χρήστης ποια στήλη είναι. */
  sample: string;
  /** `null` = η στήλη δεν διαβάζεται. */
  field: Field | null;
  sure: boolean;
  /** Οι απαντήσεις όταν `sure` είναι `false`. */
  options: readonly Field[];
}

export interface Sheet {
  /** Η γραμμή της επικεφαλίδας ή -1. */
  header: number;
  columns: Column[];
  /** Οι γραμμές κάτω από την επικεφαλίδα, με τον αριθμό γραμμής του φύλλου (από 1). */
  body: { line: number; cells: string[] }[];
}

// Η ΣΕΙΡΑ ΜΕΤΡΑ: το «ΑΦΜ ενοικιαστή» κρίνεται πριν από το «ενοικιαστής» και το «Ημερομηνία
// έναρξης» πριν από την «Ημερομηνία». Κλειδιά χωρίς τόνους, κεφαλαία (values.ts: key).
const HEADERS: readonly [RegExp, Field | null, (readonly Field[])?][] = [
  [/ΣΥΝΙΔΙΟΚΤ|ΙΔΙΟΚΤΗΤ|ΕΚΜΙΣΘΩΤ|OWNER|LANDLORD/, null],
  [/ΣΥΝΟΛ(?!ΙΚΟ ΕΝΟΙΚ)|ΥΠΟΛΟΙΠ|ΟΦΕΙΛ|ΕΞΟΔ|ΚΟΙΝΟΧΡ|ΕΝΦΙΑ|ΣΧΟΛΙ|ΠΑΡΑΤΗΡ|ΣΗΜΕΙΩΣ|NOTES|TOTAL|BALANCE|IBAN|^Α Α$|^ΑΑ$|^NO$|^ID$/, null],
  [/ΑΤΑΚ|ΑΡΙΘΜΟΣ ΤΑΥΤΟΤΗΤΑΣ ΑΚΙΝ/, 'atak'],
  [/ΑΦΜ|Α Φ Μ|VAT|TAX (ID|NUMBER)|^AFM/, 'afm'],
  [/MAIL|ΗΛΕΚΤΡΟΝΙΚ|ΗΛ ΤΑΧ/, 'email'],
  [/ΤΗΛ|(?<!Α)ΚΙΝΗΤ|PHONE|MOBILE|ΕΠΙΚΟΙΝΩΝ/, 'phone'],
  [/ΕΓΓΥΗΣ|ΕΓΓΥΟΔ|DEPOSIT/, 'deposit'],
  [/(ΗΜΕΡΑ|ΜΕΡΑ|DAY).*(ΠΛΗΡΩΜ|ΚΑΤΑΒΟΛ|ΕΙΣΠΡΑΞ|PAY|RENT|DUE)|(ΠΛΗΡΩΜ|ΚΑΤΑΒΟΛ|DUE|PAY).*(ΗΜΕΡΑ|DAY)|ΠΛΗΡΩΤΕΟ ΚΑΘΕ/, 'dueDay'],
  [/ΕΝΑΡΞ|ΑΡΧΗ|^ΑΠΟ$|START|FROM|ΕΙΣΟΔΟΣ|ΜΙΣΘΩΣΗ ΑΠΟ/, 'start'],
  [/ΛΗΞ|ΤΕΛΟΣ|^ΕΩΣ$|^ΜΕΧΡΙ$|^END|UNTIL|EXPIR|LEASE END|^TO$|ΜΙΣΘΩΣΗ ΕΩΣ/, 'end'],
  [/^(ΜΗΝΑΣ|ΕΤΟΣ|ΧΡΟΝΙΑ|MONTH|YEAR|ΠΛΗΡΩΘΗΚΕ|PAID|ΗΜ(ΕΡΟΜΗΝΙΑ|ΝΙΑ)? (ΠΛΗΡΩΜΗΣ|ΚΑΤΑΒΟΛΗΣ|ΕΙΣΠΡΑΞΗΣ))$/, null],
  [/ΕΝΟΙΚΙΟ|ΕΝΟΙΚΙΑ(?![ΣΖ])|ΜΙΣΘΩΜΑ|ΜΙΣΘΩΜΑΤΑ|RENT( |$)|MONTHLY/, 'rent'],
  [/ΤΕΤΡΑΓ|ΕΜΒΑΔ|^Τ Μ$|^ΤΜ$|SQM|^M2$|SIZE|SQ M/, 'sqm'],
  [/^Τ Κ$|^ΤΚ$|ΤΑΧ(ΥΔΡΟΜΙΚΟΣ|ΥΔΡ)? ΚΩΔ|POSTAL|POSTCODE|ZIP/, 'postcode'],
  [/ΟΡΟΦ|FLOOR/, 'floor'],
  [/^(ΑΡΙΘΜΟΣ|ΑΡΙΘ|ΑΡΙΘΜ|ΑΡ|NUMBER|STREET NUMBER|(ΑΡΙΘΜΟΣ|ΑΡΙΘ|ΑΡ) ΟΔΟΥ)$/, 'number'],
  [/ΔΙΕΥΘ|^ΟΔΟΣ|ΟΝΟΜΑ(ΣΙΑ)? ΟΔΟΥ|ADDRESS|STREET/, 'address'],
  [/ΝΟΜΟΣ|ΠΕΡΙΦΕΡΕΙ|PREFECTURE|REGION|COUNTY/, 'region'],
  [/ΠΕΡΙΟΧ|ΠΟΛΗ|ΔΗΜΟΣ|CITY|AREA|TOWN/, 'area'],
  [/ΧΡΗΣΗ|ΤΥΠΟΣ|ΕΙΔΟΣ|ΚΑΤΗΓΟΡ|TYPE|^USE$/, 'use'],
  [/(?<!ΟΝΟΜΑΤ)ΕΠΩΝΥΜΟ$|^SURNAME|LAST NAME/, 'surname'],
  [/ΕΝΟΙΚΙΑΣΤ|ΜΙΣΘΩΤ|ΕΝΟΙΚΟΣ|TENANT|LESSEE|ΟΝΟΜΑΤΕΠΩΝ|FULL NAME/, 'tenant'],
  [/ΑΚΙΝΗΤ|ΔΙΑΜΕΡ|ΚΑΤΟΙΚΙΑ|ΣΠΙΤΙ|PROPERT|APARTMENT|UNIT|^FLAT|ΟΝΟΜΑΣΙΑ|ΠΡΟΣΩΝΥΜ|NICKNAME|^LABEL$|^ΜΟΝΑΔΑ$/, 'name'],
  [/^(ΜΙΚΡΟ )?ΟΝΟΜΑ$|^FIRST NAME|^NAME$|^ΤΙΤΛΟΣ$|^ΠΕΡΙΓΡΑΦΗ$/, 'firstname', ['name', 'tenant']],
  [/ΠΟΣΟ|ΑΞΙΑ|ΤΙΜΗ|ΕΥΡΩ|AMOUNT|PRICE|ΕΣΟΔ/, 'rent', ['rent', 'deposit']],
  [/ΗΜΕΡΟΜΗΝ|ΗΜ ΝΙΑ|ΗΜΝΙΑ|DATE/, 'start', ['start', 'end']],
];

const headerOf = (cell: string): (typeof HEADERS)[number] | null => {
  const k = key(cell);
  if (!k || k.length > 48 || /^\d+$/.test(k)) return null;
  return HEADERS.find(([re]) => re.test(k)) ?? null;
};

const full = (cells: readonly string[]) => cells.filter(c => !isBlank(c));

/**
 * Η επικεφαλίδα: από τις πρώτες 15 γραμμές εκείνη με τις περισσότερες γνωστές λέξεις. Μία
 * λέξη αρκεί μόνο όταν η γραμμή έχει ένα ή δύο κελιά: ο τίτλος «Τα ακίνητά μου» σε φαρδύ
 * πίνακα δεν είναι επικεφαλίδα.
 */
function findHeader(table: readonly (readonly string[])[]): number {
  const width = Math.max(0, ...table.slice(0, 15).map(r => full(r).length));
  let best = -1, score = 0;
  table.slice(0, 15).forEach((r, i) => {
    // Κελί με ΑΦΜ, ποσό ή ημερομηνία είναι στοιχείο, όχι τίτλος στήλης.
    if (r.some(c => afm(c) || email(c) || date(c) || /^\s*[\d.,]+\s*€?\s*$/.test(c))) return;
    const n = r.filter(c => headerOf(c)).length;
    if (n > score && (n >= 2 || width <= 2) && full(r).length * 2 >= width) { best = i; score = n; }
  });
  return best;
}

const share = (cells: readonly string[], ok: (c: string) => boolean): number => (cells.length ? cells.filter(ok).length / cells.length : 0);
const USE_WORDS = /ΜΕΖΟΝΕΤ|ΟΙΚΟΠΕΔ|ΣΤΑΘΜΕΥΣ|ΚΑΤΟΙΚ|ΔΙΑΜΕΡ|ΚΑΤΑΣΤΗΜ|ΓΡΑΦΕΙ|ΑΠΟΘΗΚ|ΕΠΑΓΓΕΛΜ|ΜΟΝΟΚΑΤ|ΓΚΑΡΣ|ΣΤΟΥΝΤΙΟ|ΠΑΡΚΙΝΓΚ|RESIDEN|COMMERC|SHOP|OFFICE/;
/** «Κυψέλης 42», «Κυψέλης 42/3»: γράμματα και μετά αριθμός. */
const ADDRESS = /^[\p{L}][\p{L}\s.'’-]{2,}\s\d{1,4}/u;

/** Τι δείχνουν τα κελιά όταν η επικεφαλίδα δεν είπε τίποτα. */
function byContent(cells: readonly string[]): { field: Field | null; options?: readonly Field[] } {
  const c = cells.slice(0, 200);
  if (!c.length) return { field: null };
  if (share(c, x => !!email(x)) > 0.6) return { field: 'email' };
  // Το τηλέφωνο πρώτα: ένας ΑΤΑΚ που έχασε το αρχικό μηδενικό έχει κι αυτός δέκα ψηφία.
  if (share(c, x => !!phone(x)) > 0.6) return { field: 'phone' };
  if (share(c, x => !!atak(x)) > 0.6) return { field: 'atak' };
  if (share(c, x => !!afm(x)) > 0.6) return { field: 'afm' };
  if (share(c, x => /[/.\-\p{L}]/u.test(x) && !!date(x)) > 0.6) return { field: 'start', options: ['start', 'end'] };
  if (share(c, x => !!postcode(x)) > 0.8) return { field: 'postcode' };
  if (share(c, x => /τ\.?\s?μ|m2|m²/iu.test(x)) > 0.6) return { field: 'sqm' };
  if (share(c, x => USE_WORDS.test(key(x)) && !/\d/.test(x)) > 0.6) return { field: 'use' };
  if (share(c, x => { const n = money(x); return n !== null && n >= 50 && !/\p{L}{3,}/u.test(x.replace(/ευρώ|ευρω|euro|eur/giu, '')); }) > 0.6) return { field: 'rent', options: ['rent', 'deposit', 'sqm'] };
  if (share(c, x => ADDRESS.test(x)) > 0.5) return { field: 'address' };
  if (share(c, x => /^\p{L}[\p{L}\s.'’-]+$/u.test(x) && x.trim().split(/\s+/).length >= 2) > 0.6) return { field: 'tenant', options: ['tenant', 'name', 'area'] };
  return { field: null };
}

/** Διαβάζει τον πίνακα: πού αρχίζει, τι είναι κάθε στήλη και τι θέλει ερώτηση. */
export function readSheet(table: readonly (readonly string[])[]): Sheet {
  const header = findHeader(table);
  const body = table.map((cells, i) => ({ line: i + 1, cells: [...cells] })).slice(header + 1).filter(r => full(r.cells).length > 0);
  const width = table[0]?.length ?? 0;
  const columns: Column[] = [];
  const guessed = new Set<Column>();
  for (let c = 0; c < width; c++) {
    const title = header >= 0 ? table[header][c].trim() : '';
    const cells = full(body.map(r => r.cells[c]));
    const base = { index: c, title, sample: cells[0] ?? '' };
    if (!cells.length) { columns.push({ ...base, field: null, sure: true, options: [] }); continue; }
    const h = title ? headerOf(title) : null;
    if (h) columns.push({ ...base, field: h[1], sure: !h[2], options: h[2] ?? [] });
    else {
      const g = byContent(cells);
      const col: Column = { ...base, field: g.field, sure: !g.options, options: g.options ?? [] };
      columns.push(col); guessed.add(col);
    }
  }
  // Ο ΤΙΤΛΟΣ ΝΙΚΑ ΤΗ ΜΑΝΤΕΨΙΑ, ΟΠΟΙΑ ΣΤΗΛΗ ΚΙ ΑΝ ΕΙΝΑΙ ΠΡΩΤΗ. Στήλη με άγνωστο τίτλο και κελιά που
  // έμοιαζαν με διεύθυνση έπαιρνε τη θέση της «Οδός» δίπλα της: όλα τα ακίνητα έμπαιναν με λάθος
  // διεύθυνση χωρίς καμία ένδειξη (εικονικοί πελάτες, 30/12/2026).
  const titled = new Set(columns.filter(c => c.sure && !guessed.has(c)).map(c => c.field));
  for (const c of guessed) if (c.sure && c.field && titled.has(c.field)) c.field = null;
  settle(columns, body);
  return { header, columns, body };
}

/** Λύνει ό,τι λύνεται από τις υπόλοιπες στήλες, ώστε να ρωτηθούν μόνο οι πραγματικές απορίες. */
function settle(columns: Column[], body: Sheet['body']): void {
  const has = (f: Field) => columns.some(c => c.field === f && c.sure);
  const fix = (c: Column, f: Field | null) => { c.field = f; c.sure = true; c.options = []; };
  const cellsOf = (c: Column) => full(body.map(r => r.cells[c.index]));

  // «Αριθμός» χωρίς στήλη οδού είναι αύξων αριθμός, όχι διεύθυνση.
  if (!has('address')) for (const c of columns) if (c.field === 'number') fix(c, null);

  for (const c of columns) {
    if (c.sure || !c.field) continue;
    // «Όνομα» δίπλα στο «Επώνυμο» είναι το μικρό όνομα. Αλλιώς κρίνουν τα κελιά.
    if (c.field === 'firstname') {
      if (has('surname')) { fix(c, 'firstname'); continue; }
      const cells = cellsOf(c);
      if (share(cells, x => /\d/.test(x) || USE_WORDS.test(key(x))) > 0.5) fix(c, has('name') ? 'tenant' : 'name');
      else if (has('tenant')) fix(c, 'name');
      else if (has('name') || has('address')) fix(c, 'tenant');
      else c.field = 'tenant';
      continue;
    }
    const left = c.options.filter(o => !has(o));
    if (left.length === 1) { fix(c, left[0]); continue; }
    if (!left.length) { fix(c, null); continue; }
    c.options = left; if (!left.includes(c.field)) c.field = left[0];
  }

  // Δύο στήλες ημερομηνίας χωρίς όνομα: η μικρότερη είναι η έναρξη.
  const dates = columns.filter(c => !c.sure && c.field === 'start');
  if (dates.length === 2) {
    const pairs = body.map(r => [date(r.cells[dates[0].index]), date(r.cells[dates[1].index])]).filter(p => p[0] && p[1]) as [string, string][];
    if (pairs.length && pairs.every(([a, b]) => a < b)) { fix(dates[0], 'start'); fix(dates[1], 'end'); }
    else if (pairs.length && pairs.every(([a, b]) => a > b)) { fix(dates[0], 'end'); fix(dates[1], 'start'); }
  }
  // Ένα μόνο ποσό χωρίς όνομα, σε φύλλο με ενοικιαστή: πάλι ρωτάμε, γιατί ο λάθος αριθμός
  // γίνεται φόρος. Μένει `sure: false`.

  // ΔΥΟ ΣΤΗΛΕΣ ΓΙΑ ΤΟ ΙΔΙΟ: κρατιέται η πρώτη, η δεύτερη δεν διαβάζεται σιωπηλά λάθος. Το
  // «ΑΦΜ» που βρέθηκε δύο φορές είναι του εκμισθωτή και του μισθωτή: ο τίτλος το έχει ήδη πει.
  const seen = new Set<Field>();
  for (const c of columns) {
    if (!c.field || !c.sure) continue;
    if (seen.has(c.field)) fix(c, null); else seen.add(c.field);
  }
}

/** Οι στήλες που θέλουν απάντηση, με τη σειρά του φύλλου. */
export const openQuestions = (s: Sheet): Column[] => s.columns.filter(c => !c.sure && c.field !== null);

/** Ο χρήστης απάντησε. `null` = «Τίποτα από αυτά». Οι υπόλοιπες απορίες ξαναλύνονται. */
export function answer(s: Sheet, index: number, field: Field | null): Sheet {
  const columns = s.columns.map(c => (c.index === index ? { ...c, field, sure: true, options: [] } : field && c.sure && c.field === field ? { ...c, field: null } : { ...c }));
  settle(columns, s.body);
  return { ...s, columns };
}
