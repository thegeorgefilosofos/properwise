// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΦΥΛΛΟ ΤΗΣ ΠΛΑΤΦΟΡΜΑΣ ΓΙΝΕΤΑΙ ΔΙΑΜΟΝΕΣ, ΧΩΡΙΣ ΟΝΟΜΑΤΑ ΕΠΙΣΚΕΠΤΩΝ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ. Το iCal φέρνει μόνο ημερομηνίες. Τα ποσά (ακαθάριστο, προμήθεια,
// καθαρό) τα δίνει μόνο το CSV που κατεβάζει ο ιδιοκτήτης από το Airbnb
// (Κέρδη, «Ολοκληρωμένες πληρωμές» ή «Ιστορικό συναλλαγών») ή από το Booking.com
// (Πληρωμές). Docs: docs/product/epektasi-2027.md §1.
//
// ΤΡΕΧΕΙ ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ. Το αρχείο δεν ανεβαίνει πουθενά: διαβάζεται εδώ και
// στη βάση φτάνουν μόνο ημερομηνίες, νύχτες, ποσά, ο κωδικός κράτησης και η
// καταχώρηση. Η στήλη του επισκέπτη δεν διαβάζεται καν (καμία αντιστοίχιση
// δεν τη ζητά), οπότε δεν μπορεί να διαρρεύσει.
//
// ΟΙ ΚΕΦΑΛΙΔΕΣ ΑΛΛΑΖΟΥΝ. Το Airbnb αφήνει τον ιδιοκτήτη να διαλέξει στήλες και
// τις μεταφράζει στη γλώσσα του λογαριασμού. Γι' αυτό κάθε πεδίο έχει λίστα
// ονομάτων (αγγλικά και ελληνικά) και η αναγνώριση γίνεται χωρίς τόνους και
// πεζά. Τα ελληνικά ονόματα των Κερδών δεν επαληθεύτηκαν σε πραγματικό αρχείο (βλ. PR):
// ό,τι δεν αναγνωρίζεται δίνει «άγνωστη μορφή», ποτέ μαντεμένα ποσά.
//
// ΠΟΣΑ. Ακαθάριστο = «Gross earnings» (ό,τι κέρδισε ο οικοδεσπότης πριν από την
// προμήθεια, με την καθαριότητα). Καθαρό = «Amount». Προμήθεια = η διαφορά
// τους όταν υπάρχουν και τα δύο, αλλιώς η στήλη «Service fee». Οι φόροι που
// κράτησε η πλατφόρμα («Occupancy taxes») μένουν ΧΩΡΙΣΤΑ: δεν είναι έσοδο.
// Οι γραμμές της ίδιας κράτησης (κράτηση, επιστροφή, προσαρμογή, μηνιαίες
// γραμμές μακριάς διαμονής) συμψηφίζονται σε μία διαμονή ΜΕ ΤΟΝ ΚΩΔΙΚΟ ΤΗΣ,
// όποια σειρά κι αν έχουν: το Airbnb γράφει τα νεότερα πρώτα και η προσαρμογή
// συχνά δεν έχει ημερομηνίες. Η διαμονή πάει από την πρώτη άφιξη ως την
// τελευταία αναχώρηση των γραμμών της.
// Δύο είδη γραμμών ΔΕΝ είναι έσοδο: «Pass Through Tot» (ο φόρος διαμονής που
// περνά από το Airbnb· πάει στους φόρους της πλατφόρμας) και «Co-Host payout»
// (αρνητική· μετριέται μόνο και δείχνεται στη σύνοψη). Η δεύτερη επιλογή θέλει
// επιβεβαίωση από λογιστή.
// ΣΕΙΡΑ ΗΜΕΡΟΜΗΝΙΩΝ. Τα Κέρδη κρατούν ΜΜ/ΗΗ και με ελληνικές κεφαλίδες. Η σειρά
// κρίνεται ανά αρχείο από τα δεδομένα (βλ. dateOrderOf), όχι από τη γλώσσα.
//
// ΔΕΝ ΠΕΡΝΟΥΝ, ΜΕ ΤΟΝ ΛΟΓΟ ΤΟΥΣ. Το αρχείο «Κρατήσεις» (στήλη Earnings, χωρίς
// προμήθεια): το ακαθάριστο θα ήταν μαντεμένο. Ποσά σε άλλο νόμισμα από EUR.
//
// ΤΟ EXCEL. Όποιος ανοίξει το αρχείο στο Excel και το σώσει, το παίρνει πίσω σε
// Windows-1253 και συχνά με πρώτη γραμμή «sep=;». Το `decodeCsv` και το
// `splitCsv` τα δέχονται.
// ═══════════════════════════════════════════════════════════════════════════
import { roundHalfUp } from '@/lib/core/money';
import { parseDate } from '@/lib/core/greek';

export type PlatformChannel = 'airbnb' | 'booking';

export interface PlatformStay {
  channel: PlatformChannel;
  /** Κωδικός κράτησης της πλατφόρμας. Δεν είναι προσωπικό στοιχείο. */
  code: string;
  /** Το όνομα της καταχώρησης όπως το γράφει η πλατφόρμα. */
  listing: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  gross: number;
  fee: number;
  taxesWithheld: number;
  net: number;
}

export interface PlatformCsvResult {
  format: PlatformChannel | null;
  variant: 'payouts' | 'transactions' | null;
  stays: PlatformStay[];
  /** Κρατήσεις που δεν έγιναν διαμονή (ακυρωμένη, χωρίς ημερομηνία ή ποσό). */
  skipped: number;
  /** Γραμμές «Co-Host payout»: δεν μπαίνουν στο εισόδημα (ούτε μειώνουν το ακαθάριστο). */
  coHostPayouts: number;
  error?: 'empty' | 'unknown-format' | 'no-stays' | 'reservations' | 'currency';
}

// ── ΤΑ ΟΝΟΜΑΤΑ ΤΩΝ ΣΤΗΛΩΝ ────────────────────────────────────────────────
type Field =
  | 'type' | 'code' | 'start' | 'end' | 'nights' | 'listing' | 'amount' | 'paidOut'
  | 'fee' | 'gross' | 'taxes' | 'date' | 'status' | 'commission' | 'paymentFee' | 'net' | 'currency' | 'earnings';

const AIRBNB: Partial<Record<Field, string[]>> = {
  type: ['type', 'τυπος'],
  // Η ημερομηνία της γραμμής: μόνο για να κριθεί η σειρά ΗΗ/ΜΜ του αρχείου.
  date: ['date', 'ημερομηνια', 'datum'],
  code: ['confirmation code', 'κωδικος επιβεβαιωσης', 'bevestigingscode'],
  start: ['start date', 'ημερομηνια εναρξης', 'ημερομηνια αφιξης', 'begindatum'],
  end: ['end date', 'ημερομηνια ληξης', 'ημερομηνια αναχωρησης', 'einddatum'],
  nights: ['nights', 'νυχτες', 'διανυκτερευσεις', 'nachten'],
  listing: ['listing', 'καταχωριση', 'καταχωρηση', 'αγγελια', 'advertentie'],
  amount: ['amount', 'ποσο', 'bedrag'],
  paidOut: ['paid out', 'καταβληθηκε', 'πληρωθηκε', 'πληρωμη', 'uitbetaald'],
  fee: ['service fee', 'host service fee', 'host fee', 'χρεωση υπηρεσιας', 'προμηθεια υπηρεσιας', 'servicekosten'],
  gross: ['gross earnings', 'μικτα κερδη', 'ακαθαριστα κερδη', 'bruto-inkomsten'],
  // Ό,τι κρατά και αποδίδει η ίδια η πλατφόρμα. Τα ξένα ονόματα είναι από δημόσια αρχεία (FR, ES, NL).
  taxes: [
    'occupancy taxes', 'airbnb remitted tax', 'φοροι διαμονης', 'φοροι πληροτητας',
    'taxes de sejour', 'taxes reversees par airbnb', 'impuesto liquidado por airbnb',
    'door airbnb doorbelaste en afgedragen heffingen',
  ],
  currency: ['currency', 'νομισμα', 'valuta'],
  // Μόνο στο αρχείο «Κρατήσεις»: για να το αναγνωρίσουμε και να πούμε γιατί δεν περνά.
  earnings: ['earnings', 'κερδη', 'εσοδα'],
};

const BOOKING: Partial<Record<Field, string[]>> = {
  type: ['type', 'τυπος'],
  code: ['reference number', 'booking number', 'αριθμος κρατησης'],
  start: ['check-in', 'check in', 'αφιξη'],
  end: ['check-out', 'check out', 'αναχωρηση'],
  listing: ['property name', 'ονομα καταλυματος'],
  amount: ['amount', 'ποσο'],
  status: ['reservation status', 'κατασταση κρατησης'],
  commission: ['commission', 'προμηθεια'],
  paymentFee: ['payments service fee', 'χρεωση υπηρεσιας πληρωμων'],
  net: ['net', 'καθαρο ποσο', 'καθαρο'],
  currency: ['currency', 'νομισμα'],
};

/** Πεζά, χωρίς τόνους και διπλά κενά: «Ημερομηνία έναρξης» = «ημερομηνια εναρξης». */
export const normHeader = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// ── ΑΠΟ ΤΑ BYTES ΣΤΟ ΚΕΙΜΕΝΟ ─────────────────────────────────────────────
/** UTF-8 (με ή χωρίς BOM), UTF-16 με BOM, αλλιώς Windows-1253 (Excel σε ελληνικά Windows). */
export function decodeCsv(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('windows-1253').decode(bytes); }
}

// ── ΔΙΑΒΑΣΜΑ CSV (RFC 4180, με αυτόματο διαχωριστικό) ───────────────────────
function sniffSeparator(firstLine: string): string {
  const count = (c: string) => firstLine.split(c).length - 1;
  return [';', '\t', ','].reduce((best, c) => (count(c) > count(best) ? c : best), ',');
}

export function splitCsv(text: string): string[][] {
  let src = text.replace(/^﻿/, '');
  // «sep=;» του Excel: λέει το διαχωριστικό και δεν είναι γραμμή δεδομένων.
  const hint = /^sep=(.)\r?\n/i.exec(src);
  if (hint) src = src.slice(hint[0].length);
  const sep = hint ? hint[1] : sniffSeparator(src.split(/\r?\n/, 1)[0] ?? '');
  const out: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some(c => c.trim() !== '')) out.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some(c => c.trim() !== '')) out.push(row);
  return out;
}

// ── ΑΡΙΘΜΟΙ ΚΑΙ ΗΜΕΡΟΜΗΝΙΕΣ ────────────────────────────────────────────────
/**
 * «1,020.00», «1.275,00», «1,020», «1.275», «-20.00», «−20,00», «(12,00)», «€ 45» → αριθμός· κενό → 0.
 * Το τελευταίο διαχωριστικό είναι δεκαδικό, εκτός αν ακολουθούν ακριβώς τρία
 * ψηφία και δεν υπάρχει άλλο είδος διαχωριστικού: τότε είναι χιλιάδων (ποσό σε
 * ευρώ δεν έχει τρία δεκαδικά). Ό,τι δεν είναι καθαρό ποσό δίνει 0, όχι μισό.
 */
export function parseMoney(raw: string | undefined): number {
  let s = String(raw ?? '').replace(/[−‒–—]/g, '-').replace(/[€\s+]|EUR/gi, '');
  if (!s) return 0;
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
  if (!/^\d[\d.,]*$/.test(s)) return 0;
  const last = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
  let int = s, frac = '', group: string | null = null;
  if (last >= 0) {
    const sep = s[last], other = sep === ',' ? '.' : ',';
    const repeated = s.split(sep).length > 2;
    const thousands = !s.includes(other) && (repeated || s.length - last - 1 === 3);
    if (thousands) group = sep;
    else { int = s.slice(0, last); frac = s.slice(last + 1); group = other; }
  }
  if (group && int.includes(group) && !new RegExp(`^\\d{1,3}(\\${group}\\d{3})+$`).test(int)) return 0;
  if (/[.,]/.test(group ? int.split(group).join('') : int)) return 0;
  const n = Number(`${group ? int.split(group).join('') : int}${frac ? `.${frac}` : ''}`);
  if (!Number.isFinite(n)) return 0;
  return neg ? -n : n;
}

type DateOrder = 'dmy' | 'mdy';

/**
 * ΗΗ/ΜΜ ή ΜΜ/ΗΗ, ανά αρχείο, από τα δεδομένα (ΟΧΙ από τη γλώσσα των κεφαλίδων:
 * τα μεταφρασμένα Κέρδη του Airbnb κρατούν ΜΜ/ΗΗ). Σειρά κρίσης:
 *  1. ημέρα πάνω από 12 σε οποιαδήποτε ημερομηνία του αρχείου·
 *  2. η σειρά για την οποία (αναχώρηση − άφιξη) = Νύχτες, στις γραμμές που τα έχουν και τα δύο·
 *  3. η προεπιλογή του είδους αρχείου.
 */
function dateOrderOf(
  values: string[], stays: { start: string; end: string; nights: number }[], fallback: DateOrder,
): DateOrder {
  for (const v of values) {
    const m = /^(\d{1,2})[/.-](\d{1,2})[/.-]\d{2,4}$/.exec(v.trim());
    if (!m) continue;
    if (Number(m[1]) > 12) return 'dmy';
    if (Number(m[2]) > 12) return 'mdy';
  }
  const score = { mdy: 0, dmy: 0 };
  for (const r of stays) {
    if (!(r.nights > 0)) continue;
    for (const o of ['mdy', 'dmy'] as const) {
      const a = sheetDate(r.start, o), b = sheetDate(r.end, o);
      if (a && b && daysBetween(a, b) === r.nights) score[o]++;
    }
  }
  if (score.mdy !== score.dmy) return score.mdy > score.dmy ? 'mdy' : 'dmy';
  return fallback;
}

/** Η ημερομηνία του φύλλου σε ISO. ΜΜ/ΗΗ γυρίζει σε ΗΗ/ΜΜ και περνά από τον ένα έλεγχο του έργου. */
function sheetDate(raw: string | undefined, order: DateOrder): string | null {
  const v = String(raw ?? '').trim();
  const iso = /^(\d{4}-\d{1,2}-\d{1,2})/.exec(v);
  if (iso) return parseDate(iso[1]);
  const m = /^(\d{1,2})([/.-])(\d{1,2})\2(\d{2,4})$/.exec(v);
  if (m && order === 'mdy') return parseDate(`${m[3]}/${m[1]}/${m[4]}`);
  return parseDate(v);
}

const DAY = 86_400_000;
const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
const r2 = (n: number) => roundHalfUp(n, 2);

// ── Η ΑΝΑΓΝΩΡΙΣΗ ─────────────────────────────────────────────────────────
function indexOf(headers: string[], names: Partial<Record<Field, string[]>>): Partial<Record<Field, number>> {
  const out: Partial<Record<Field, number>> = {};
  for (const [field, list] of Object.entries(names) as [Field, string[]][]) {
    const i = headers.findIndex(h => list.includes(h));
    if (i >= 0) out[field] = i;
  }
  return out;
}

const PAYOUT_TYPES = new Set(['payout', 'πληρωμη', 'καταβολη', 'εκταμιευση']);
// Ο φόρος διαμονής που περνά από το Airbnb: ίδιος κωδικός με την κράτηση, δεν είναι έσοδο.
const PASS_THROUGH_TYPES = new Set(['pass through tot', 'doorloop totaal']);
// Πληρωμή συνδιαχειριστή: αρνητική, με τον κωδικό της κράτησης. Δεν μειώνει το δηλωτέο ακαθάριστο.
const CO_HOST_TYPE = /^co-?host payout$/;
const CANCELLED = /cancel|no.?show|ακυρ/i;

const fail = (error: NonNullable<PlatformCsvResult['error']>, format: PlatformChannel | null = null): PlatformCsvResult =>
  ({ format, variant: null, stays: [], skipped: 0, coHostPayouts: 0, error });

export function parsePlatformCsv(text: string): PlatformCsvResult {
  const rows = splitCsv(text ?? '');
  if (!rows.length) return fail('empty');
  const headers = rows[0].map(normHeader);
  const body = rows.slice(1);
  const greek = headers.some(h => /[α-ω]/.test(h));

  const air = indexOf(headers, AIRBNB);
  const bk = indexOf(headers, BOOKING);
  const isAirbnb = air.code != null && air.start != null && (air.amount != null || air.gross != null);
  const isBooking = !isAirbnb && bk.code != null && bk.start != null && bk.end != null && (bk.amount != null || bk.net != null);
  // «Κρατήσεις» του Airbnb: ημερομηνίες και «Earnings», χωρίς προμήθεια.
  if (!isAirbnb && !isBooking && air.code != null && air.start != null && air.earnings != null) return fail('reservations', 'airbnb');
  if (!isAirbnb && !isBooking) return fail('unknown-format');

  const col = isAirbnb ? air : bk;
  const get = (r: string[], f: Field) => (col[f] == null ? '' : (r[col[f]!] ?? '').trim());
  // Booking.com: όπως πριν. Airbnb: από τα δεδομένα, ποτέ από τη γλώσσα.
  const fallback = isAirbnb ? defaultDateOrder('earnings') : greek ? 'dmy' : 'mdy';
  const order = dateOrderOf(
    body.flatMap(r => [get(r, 'start'), get(r, 'end'), get(r, 'date')]),
    body.map(r => ({ start: get(r, 'start'), end: get(r, 'end'), nights: Math.round(parseMoney(get(r, 'nights'))) })),
    fallback,
  );

  // ── Πρώτο πέρασμα: οι γραμμές κάθε κωδικού, όποια σειρά κι αν έχουν ──────
  type Acc = {
    listing: string; checkIn: string | null; checkOut: string | null;
    gross: number; feeCol: number; amountCol: number; taxes: number; hasAmount: boolean; hasGross: boolean;
  };
  const byCode = new Map<string, Acc>();
  const passTaxes = new Map<string, number>();
  let skipped = 0, sawPayout = false, coHostPayouts = 0;

  for (const r of body) {
    const type = normHeader(get(r, 'type'));
    if (PAYOUT_TYPES.has(type)) { sawPayout = true; continue; }
    if (isAirbnb && CO_HOST_TYPE.test(type)) { coHostPayouts++; continue; }
    const code = get(r, 'code');
    if (!code) { if (get(r, 'paidOut')) sawPayout = true; continue; }
    const currency = get(r, 'currency').toUpperCase();
    if (currency && currency !== 'EUR' && currency !== '€') return fail('currency', isAirbnb ? 'airbnb' : 'booking');

    if (isAirbnb && PASS_THROUGH_TYPES.has(type)) {
      const t = Math.abs(parseMoney(get(r, 'amount'))) || Math.abs(parseMoney(get(r, 'gross')));
      passTaxes.set(code, (passTaxes.get(code) ?? 0) + t);
      continue;
    }

    let gross = 0, fee = 0, net = 0, hasAmount = false, hasGross = false;
    const taxes = Math.abs(parseMoney(get(r, 'taxes')));
    if (isAirbnb) {
      hasAmount = get(r, 'amount') !== '';
      hasGross = get(r, 'gross') !== '';
      net = parseMoney(get(r, 'amount'));
      fee = Math.abs(parseMoney(get(r, 'fee')));
      // Στη γραμμή επιστροφής η προμήθεια έρχεται αρνητική: επιστρέφεται κι αυτή.
      if (parseMoney(get(r, 'fee')) < 0 && net < 0) fee = -fee;
      gross = hasGross ? parseMoney(get(r, 'gross')) : net + fee;
    } else {
      if (CANCELLED.test(get(r, 'status')) && parseMoney(get(r, 'amount')) === 0) { skipped++; continue; }
      gross = parseMoney(get(r, 'amount'));
      const kept = Math.abs(parseMoney(get(r, 'commission'))) + Math.abs(parseMoney(get(r, 'paymentFee')));
      hasAmount = get(r, 'net') !== '';
      net = hasAmount ? parseMoney(get(r, 'net')) : gross - kept;
      fee = kept;
      hasGross = true;
    }

    // Η διαμονή της γραμμής: άφιξη και αναχώρηση (ή νύχτες).
    const start = sheetDate(get(r, 'start'), order);
    const endRaw = sheetDate(get(r, 'end'), order);
    const nightsCol = Math.round(parseMoney(get(r, 'nights')));
    const end = endRaw ?? (start && nightsCol > 0 ? addDays(start, nightsCol) : null);
    const dated = !!(start && end && end > start);

    const a = byCode.get(code) ?? {
      listing: '', checkIn: null, checkOut: null, gross: 0, feeCol: 0, amountCol: 0, taxes: 0, hasAmount: false, hasGross: false,
    };
    if (!a.listing) a.listing = get(r, 'listing');
    if (dated) {
      if (!a.checkIn || start! < a.checkIn) a.checkIn = start;
      if (!a.checkOut || end! > a.checkOut) a.checkOut = end;
    }
    a.gross += gross; a.amountCol += net; a.feeCol += fee; a.taxes += taxes;
    a.hasAmount ||= hasAmount; a.hasGross ||= hasGross;
    byCode.set(code, a);
  }

  // ── Δεύτερο πέρασμα: μία διαμονή ανά κωδικό ───────────────────────────
  const channel: PlatformChannel = isAirbnb ? 'airbnb' : 'booking';
  const stays: PlatformStay[] = [];
  for (const [code, a] of byCode) {
    if (!a.checkIn || !a.checkOut) { skipped++; continue; }
    a.taxes += passTaxes.get(code) ?? 0;
    const gross = r2(a.gross);
    // Η προμήθεια είναι ό,τι κράτησε η πλατφόρμα: ακαθάριστο μείον καθαρό,
    // όταν το φύλλο δίνει και τα δύο. Αλλιώς η στήλη της.
    const net = a.hasAmount ? r2(a.amountCol) : r2(gross - a.feeCol);
    const fee = a.hasAmount && a.hasGross ? r2(gross - net) : r2(a.feeCol);
    if (!(gross > 0)) { skipped++; continue; }
    stays.push({
      channel, code, listing: a.listing, checkIn: a.checkIn, checkOut: a.checkOut,
      nights: daysBetween(a.checkIn, a.checkOut), gross, fee, taxesWithheld: r2(a.taxes), net,
    });
  }
  stays.sort((x, y) => x.checkIn.localeCompare(y.checkIn) || x.code.localeCompare(y.code));

  const variant = isBooking || sawPayout || air.paidOut != null ? 'payouts' : 'transactions';
  const res: PlatformCsvResult = { format: channel, variant, stays, skipped, coHostPayouts };
  if (!stays.length) res.error = 'no-stays';
  return res;
}

export interface StaysSummary { count: number; nights: number; gross: number; fee: number; taxesWithheld: number; net: number }

export function summarizeStays(stays: readonly PlatformStay[]): StaysSummary {
  const s = { count: stays.length, nights: 0, gross: 0, fee: 0, taxesWithheld: 0, net: 0 };
  for (const x of stays) { s.nights += x.nights; s.gross += x.gross; s.fee += x.fee; s.taxesWithheld += x.taxesWithheld; s.net += x.net; }
  return { ...s, gross: r2(s.gross), fee: r2(s.fee), taxesWithheld: r2(s.taxesWithheld), net: r2(s.net) };
}

export type CsvLayout = 'earnings' | 'transactions' | 'reservations';
/** Η σειρά που ισχύει όταν το αρχείο δεν τη δείχνει: ΜΜ/ΗΗ στα Κέρδη και στις Συναλλαγές, ΗΗ/ΜΜ στις Κρατήσεις. */
export const defaultDateOrder = (layout: CsvLayout): DateOrder => (layout === 'reservations' ? 'dmy' : 'mdy');
