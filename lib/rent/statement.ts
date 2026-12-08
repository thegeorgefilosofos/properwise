// ═══════════════════════════════════════════════════════════════════════════
// ΑΝΤΙΓΡΑΦΟ ΚΙΝΗΣΗΣ ΛΟΓΑΡΙΑΣΜΟΥ → ΓΡΑΜΜΕΣ ΜΕ ΗΜΕΡΟΜΗΝΙΑ, ΠΟΣΟ, ΚΕΙΜΕΝΟ, ΠΛΗΡΩΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Καθαρή λογική, χωρίς I/O: παίρνει το κείμενο του CSV (ή του Excel, που το
// `readSheetAsCsv` κάνει CSV μέσα στη συσκευή) και βγάζει κινήσεις. Τίποτα από
// το αρχείο δεν φεύγει από τη συσκευή του ιδιοκτήτη για να διαβαστεί.
//
// ΤΙ ΔΙΑΦΕΡΕΙ ΑΠΟ ΤΟ lib/accounting/bankImport.ts. Εκείνο διαβάζει ημερομηνία,
// περιγραφή και ποσό για τα βιβλία. Εδώ χρειάζονται δύο ακόμη: ο ΠΛΗΡΩΤΗΣ
// (για να ξεχωρίσουν δύο ενοίκια του ίδιου ποσού) και ΟΛΕΣ οι στήλες κειμένου
// (η αναφορά RF μπορεί να είναι στην «Αιτιολογία» και όχι στην «Περιγραφή»).
// Και τρία σχήματα που εκείνο δεν ξέρει: τίτλοι πάνω από την κεφαλίδα, ποσό
// χωρίς πρόσημο με στήλη «Χ/Π» και αντιστοίχιση στηλών από τον χρήστη όταν τα
// ονόματα δεν αναγνωρίζονται. Η ανάγνωση ποσού και ημερομηνίας είναι η ίδια
// (lib/core/greek.ts), όπως και ο αναλυτής CSV (lib/core/csv.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { parseAmount, parseDate } from '../core/greek';
import { csvDelimiter, csvLines, csvSplitLine } from '../core/csv';

export interface StatementLine {
  /** ISO, ή κενό αν δεν διαβάστηκε. */
  date: string;
  /** Θετικό: πίστωση (μπήκαν χρήματα). Αρνητικό: χρέωση. */
  amount: number;
  /** Ολες οι στήλες κειμένου μαζί: περιγραφή, αιτιολογία, σχόλια. */
  text: string;
  /** Εντολέας ή αντισυμβαλλόμενος, όπως τον γράφει η τράπεζα. */
  payer: string;
  raw: string;
  /** Αποτύπωμα της κίνησης: ίδιο σε κάθε αντίγραφο που την έχει· δύο ίδιες κινήσεις του ίδιου αρχείου έχουν διαφορετικό. */
  key: string;
  /** Η θέση της γραμμής στο αρχείο (μετρώντας από 1), για να τη βρει ο χρήστης. */
  row: number;
}

/** Ποια στήλη παίζει ποιον ρόλο. −1: καμία. */
export interface Mapping {
  date: number;
  text: number[];
  amount: number;
  credit: number;
  debit: number;
  sign: number;
  payer: number;
}

export interface StatementRead {
  headers: string[];
  mapping: Mapping;
  /** Οι στήλες δεν αναγνωρίστηκαν: ζήτα από τον χρήστη να τις διαλέξει. */
  needsMapping: boolean;
  lines: StatementLine[];
  /** Γραμμές με περιεχόμενο αλλά χωρίς ποσό που διαβάζεται. */
  unreadable: number;
}

const KEYS = {
  date: ['ημερομηνία', 'ημ/νία', 'ημερ', 'date', 'booking date', 'transaction date'],
  valueDate: ['αξία', 'αξιας', 'value'],
  text: ['περιγραφή', 'αιτιολογία', 'λεπτομέρειες', 'σχόλια', 'πληροφορίες', 'κίνηση', 'συναλλαγή', 'description', 'details', 'reference', 'remittance', 'narrative', 'memo'],
  amount: ['ποσό', 'amount'],
  debit: ['χρέωση', 'χρεώσεις', 'ανάληψη', 'debit', 'withdrawal'],
  credit: ['πίστωση', 'πιστώσεις', 'κατάθεση', 'credit', 'deposit'],
  sign: ['χ/π', 'π/χ', 'd/c', 'c/d', 'πρόσημο', 'sign'],
  payer: ['εντολέας', 'εντολέα', 'πληρωτής', 'αντισυμβαλλόμενος', 'αντισυμβαλλόμενου', 'επωνυμία', 'ονοματεπώνυμο', 'counterparty', 'payer', 'ordering party', 'name'],
  balance: ['υπόλοιπο', 'balance'],
};

/** Πεζά, χωρίς τόνους, σίγμα αντί για τελικό. */
const norm = (s: string): string =>
  String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ').replace(/\s+/g, ' ').trim();

/** 3 ακριβώς, 2 ολόκληρη λέξη ή φράση, 1 μέρος λέξης, 0 τίποτα. */
function score(header: string, keys: string[]): number {
  const h = norm(header);
  if (!h) return 0;
  const words = ` ${h.split(/[^\p{L}\p{N}/]+/u).filter(Boolean).join(' ')} `;
  let best = 0;
  for (const raw of keys) {
    const k = norm(raw);
    if (h === k) return 3;
    if (words.includes(` ${k} `)) best = Math.max(best, 2);
    else if (h.includes(k)) best = Math.max(best, 1);
  }
  return best;
}

const NONE: Mapping = { date: -1, text: [], amount: -1, credit: -1, debit: -1, sign: -1, payer: -1 };

/** Η καλύτερη στήλη για έναν ρόλο ανάμεσα σε όσες δεν έχουν πάρει άλλο. */
function best(headers: string[], keys: string[], taken: Set<number>, skip: (i: number) => boolean = () => false): number {
  let at = -1, top = 0;
  headers.forEach((h, i) => {
    if (taken.has(i) || skip(i)) return;
    const sc = score(h, keys);
    if (sc > top) { at = i; top = sc; }
  });
  if (at >= 0) taken.add(at);
  return at;
}

/** Μαντεύει τους ρόλους από τα ονόματα των στηλών. */
export function guessMapping(headers: string[]): Mapping {
  const taken = new Set<number>();
  const is = (i: number, keys: string[]) => score(headers[i], keys) > 0;
  // Υπόλοιπο και αύξων αριθμός δεν γίνονται ποτέ τίποτα άλλο.
  headers.forEach((h, i) => { if (is(i, KEYS.balance) || /^(α\/α|a\/a|#|no\.?)$/.test(norm(h))) taken.add(i); });
  // Η ημερομηνία συναλλαγής πριν από την ημερομηνία αξίας.
  let date = best(headers, KEYS.date, taken, i => is(i, KEYS.valueDate));
  if (date < 0) date = best(headers, KEYS.date, taken);
  // Οι υπόλοιπες ημερομηνίες (αξίας) δεν είναι ούτε κείμενο ούτε ποσό.
  headers.forEach((_, i) => { if (is(i, KEYS.date)) taken.add(i); });
  const sign = best(headers, KEYS.sign, taken);
  const payer = best(headers, KEYS.payer, taken);
  const debit = best(headers, KEYS.debit, taken, i => is(i, KEYS.text) && !is(i, KEYS.amount) && score(headers[i], KEYS.text) >= score(headers[i], KEYS.debit));
  const credit = best(headers, KEYS.credit, taken, i => is(i, KEYS.text) && !is(i, KEYS.amount) && score(headers[i], KEYS.text) >= score(headers[i], KEYS.credit));
  const amount = best(headers, KEYS.amount, taken);
  const text: number[] = [];
  headers.forEach((_, i) => { if (!taken.has(i) && is(i, KEYS.text)) text.push(i); });
  return { date, text, amount, credit, debit, sign, payer };
}

/** Αρκούν για να διαβαστεί το αρχείο: ημερομηνία και τρόπος να βγει ποσό. */
export const mappingReady = (m: Mapping): boolean =>
  m.date >= 0 && (m.amount >= 0 || m.credit >= 0 || m.debit >= 0);

/** FNV-1a 32 bit: δίπλα σε ημερομηνία και ποσό, φτάνει για αποτύπωμα κίνησης. */
const hash = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
};

const cell = (cells: string[], i: number): string => (i >= 0 ? String(cells[i] ?? '').trim() : '');

function amountOf(cells: string[], m: Mapping): number | null {
  if (m.amount >= 0) {
    const a = parseAmount(cell(cells, m.amount));
    if (a == null) return null;
    if (m.sign >= 0) {
      const s = norm(cell(cells, m.sign));
      if (/^(χ|d|-|χρεωσ|debit)/.test(s)) return -Math.abs(a);
      if (/^(π|c|\+|πιστωσ|credit)/.test(s)) return Math.abs(a);
    }
    return a;
  }
  const c = m.credit >= 0 ? parseAmount(cell(cells, m.credit)) : null;
  const d = m.debit >= 0 ? parseAmount(cell(cells, m.debit)) : null;
  if (c != null && c !== 0) return Math.abs(c);
  if (d != null && d !== 0) return -Math.abs(d);
  return null;
}

/**
 * Διαβάζει το αντίγραφο. Χωρίς `mapping` μαντεύει από τα ονόματα των στηλών·
 * όταν δεν τα καταφέρνει, το `needsMapping` λέει στην οθόνη να ρωτήσει.
 */
export function readStatement(text: string, mapping?: Mapping): StatementRead {
  const lines = csvLines(text);
  if (!lines.length) return { headers: [], mapping: NONE, needsMapping: true, lines: [], unreadable: 0 };
  // Το διαχωριστικό μετριέται στη γραμμή της κεφαλίδας, όχι στην πρώτη: ένας
  // τίτλος «Κινήσεις Λογαριασμού» δεν έχει κανένα «;».
  let head = 0, delim = csvDelimiter(lines[0]);
  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    const d = csvDelimiter(lines[i]);
    if (mappingReady(guessMapping(csvSplitLine(lines[i], d)))) { head = i; delim = d; break; }
  }
  const headers = csvSplitLine(lines[head], delim);
  const m = mapping ?? guessMapping(headers);
  if (!mappingReady(m)) return { headers, mapping: m, needsMapping: true, lines: [], unreadable: 0 };

  const out: StatementLine[] = [];
  const seen = new Map<string, number>();
  let unreadable = 0;
  for (let r = head + 1; r < lines.length; r++) {
    const cells = csvSplitLine(lines[r], delim);
    if (!cells.some(c => c.trim())) continue;
    const amount = amountOf(cells, m);
    if (amount == null) { unreadable++; continue; }
    const date = parseDate(cell(cells, m.date).split(/[ T]/)[0]) ?? '';
    const txt = m.text.map(i => cell(cells, i)).filter(Boolean).join(' · ');
    const payer = cell(cells, m.payer);
    // Το αποτύπωμα βγαίνει από το ΠΕΡΙΕΧΟΜΕΝΟ της κίνησης (ημερομηνία, ποσό,
    // κείμενο, πληρωτής), όχι από τη γραμμή όπως γράφτηκε: η ίδια κίνηση σε CSV
    // και σε Excel, ή σε δύο αντίγραφα με διαφορετικό υπόλοιπο, είναι μία. Ετσι
    // το δεύτερο ανέβασμα την αναγνωρίζει και δεν την ξαναπροτείνει.
    const flat = `${date}|${amount.toFixed(2)}|${norm(txt).replace(/[^\p{L}\p{N}]+/gu, '')}|${norm(payer).replace(/[^\p{L}\p{N}]+/gu, '')}`;
    const nth = (seen.get(flat) ?? 0) + 1;
    seen.set(flat, nth);
    out.push({ date, amount, text: txt, payer, raw: lines[r], key: `st2|${date}|${amount.toFixed(2)}|${hash(flat)}|${nth}`, row: r + 1 });
  }
  return { headers, mapping: m, needsMapping: false, lines: out, unreadable };
}
