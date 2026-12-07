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
// πεζά. Τα ελληνικά ονόματα δεν επαληθεύτηκαν σε πραγματικό αρχείο (βλ. PR):
// ό,τι δεν αναγνωρίζεται δίνει «άγνωστη μορφή», ποτέ μαντεμένα ποσά.
//
// ΠΟΣΑ. Ακαθάριστο = «Gross earnings» (ό,τι κέρδισε ο οικοδεσπότης πριν από την
// προμήθεια, με την καθαριότητα). Καθαρό = «Amount». Προμήθεια = η διαφορά
// τους όταν υπάρχουν και τα δύο, αλλιώς η στήλη «Service fee». Οι φόροι που
// κράτησε η πλατφόρμα («Occupancy taxes») μένουν ΧΩΡΙΣΤΑ: δεν είναι έσοδο.
// Οι γραμμές της ίδιας κράτησης (κράτηση, επιστροφή, προσαρμογή)
// συμψηφίζονται σε μία διαμονή.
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
  /** Γραμμές κράτησης που δεν έγιναν διαμονή (ακυρωμένη, χωρίς ημερομηνία ή ποσό). */
  skipped: number;
  error?: 'empty' | 'unknown-format' | 'no-stays';
}

// ── ΤΑ ΟΝΟΜΑΤΑ ΤΩΝ ΣΤΗΛΩΝ ────────────────────────────────────────────────
type Field =
  | 'type' | 'code' | 'start' | 'end' | 'nights' | 'listing' | 'amount' | 'paidOut'
  | 'fee' | 'gross' | 'taxes' | 'status' | 'commission' | 'paymentFee' | 'net';

const AIRBNB: Partial<Record<Field, string[]>> = {
  type: ['type', 'τυπος'],
  code: ['confirmation code', 'κωδικος επιβεβαιωσης'],
  start: ['start date', 'ημερομηνια εναρξης', 'ημερομηνια αφιξης'],
  end: ['end date', 'ημερομηνια ληξης', 'ημερομηνια αναχωρησης'],
  nights: ['nights', 'νυχτες', 'διανυκτερευσεις'],
  listing: ['listing', 'καταχωριση', 'καταχωρηση'],
  amount: ['amount', 'ποσο'],
  paidOut: ['paid out', 'καταβληθηκε', 'πληρωμη'],
  fee: ['service fee', 'host fee', 'χρεωση υπηρεσιας', 'προμηθεια υπηρεσιας'],
  gross: ['gross earnings', 'μικτα κερδη', 'ακαθαριστα κερδη'],
  taxes: ['occupancy taxes', 'φοροι διαμονης', 'φοροι πληροτητας'],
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
};

/** Πεζά, χωρίς τόνους και διπλά κενά: «Ημερομηνία έναρξης» = «ημερομηνια εναρξης». */
export const normHeader = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// ── ΔΙΑΒΑΣΜΑ CSV (RFC 4180, με αυτόματο διαχωριστικό) ───────────────────────
function sniffSeparator(firstLine: string): string {
  const count = (c: string) => firstLine.split(c).length - 1;
  return [';', '\t', ','].reduce((best, c) => (count(c) > count(best) ? c : best), ',');
}

export function splitCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const sep = sniffSeparator(src.split(/\r?\n/, 1)[0] ?? '');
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
/** «1,020.00», «1.275,00», «-20.00», «(12,00)», «€ 45» → αριθμός· κενό → 0. */
export function parseMoney(raw: string | undefined): number {
  let s = String(raw ?? '').replace(/[€\s ]|EUR/gi, '');
  if (!s) return 0;
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
  const lastComma = s.lastIndexOf(','), lastDot = s.lastIndexOf('.');
  if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  return neg ? -n : n;
}

type DateOrder = 'dmy' | 'mdy';

/** ΗΗ/ΜΜ ή ΜΜ/ΗΗ: όποια θέση ξεπερνά το 12 κρίνει για όλο το αρχείο. */
function dateOrderOf(values: string[], fallback: DateOrder): DateOrder {
  for (const v of values) {
    const m = /^(\d{1,2})[/.-](\d{1,2})[/.-]\d{2,4}$/.exec(v.trim());
    if (!m) continue;
    if (Number(m[1]) > 12) return 'dmy';
    if (Number(m[2]) > 12) return 'mdy';
  }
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

const PAYOUT_TYPES = new Set(['payout', 'πληρωμη', 'καταβολη']);
const CANCELLED = /cancel|no.?show|ακυρ/i;

export function parsePlatformCsv(text: string): PlatformCsvResult {
  const rows = splitCsv(text ?? '');
  if (!rows.length) return { format: null, variant: null, stays: [], skipped: 0, error: 'empty' };
  const headers = rows[0].map(normHeader);
  const body = rows.slice(1);
  const greek = headers.some(h => /[α-ω]/.test(h));

  const air = indexOf(headers, AIRBNB);
  const bk = indexOf(headers, BOOKING);
  const isAirbnb = air.code != null && air.start != null && (air.amount != null || air.gross != null);
  const isBooking = !isAirbnb && bk.code != null && bk.start != null && bk.end != null && (bk.amount != null || bk.net != null);
  if (!isAirbnb && !isBooking) return { format: null, variant: null, stays: [], skipped: 0, error: 'unknown-format' };

  const col = isAirbnb ? air : bk;
  const get = (r: string[], f: Field) => (col[f] == null ? '' : (r[col[f]!] ?? '').trim());
  const order = dateOrderOf(body.flatMap(r => [get(r, 'start'), get(r, 'end')]), greek ? 'dmy' : 'mdy');

  type Acc = PlatformStay & { feeCol: number; amountCol: number; hasAmount: boolean; hasGross: boolean };
  const byCode = new Map<string, Acc>();
  let skipped = 0, sawPayout = false;

  for (const r of body) {
    const type = normHeader(get(r, 'type'));
    if (PAYOUT_TYPES.has(type)) { sawPayout = true; continue; }
    const code = get(r, 'code');
    if (!code) { if (get(r, 'paidOut')) sawPayout = true; continue; }

    const start = sheetDate(get(r, 'start'), order);
    const endRaw = sheetDate(get(r, 'end'), order);
    const nightsCol = Math.round(parseMoney(get(r, 'nights')));
    const end = endRaw ?? (start && nightsCol > 0 ? addDays(start, nightsCol) : null);
    const prev = byCode.get(code);
    if (!start || !end || end <= start) { if (!prev) skipped++; continue; }

    let gross = 0, fee = 0, net = 0, hasAmount = false, hasGross = false;
    const taxes = Math.abs(parseMoney(get(r, 'taxes')));
    if (isAirbnb) {
      hasAmount = get(r, 'amount') !== '';
      hasGross = get(r, 'gross') !== '';
      net = parseMoney(get(r, 'amount'));
      fee = Math.abs(parseMoney(get(r, 'fee')));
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

    if (prev) {
      prev.gross += gross; prev.amountCol += net; prev.feeCol += fee; prev.taxesWithheld += taxes;
      prev.hasAmount ||= hasAmount; prev.hasGross ||= hasGross;
    } else {
      byCode.set(code, {
        channel: isAirbnb ? 'airbnb' : 'booking', code, listing: get(r, 'listing'),
        checkIn: start, checkOut: end, nights: daysBetween(start, end),
        gross, fee: 0, taxesWithheld: taxes, net: 0, feeCol: fee, amountCol: net, hasAmount, hasGross,
      });
    }
  }

  const stays: PlatformStay[] = [];
  for (const a of byCode.values()) {
    const gross = r2(a.gross);
    // Η προμήθεια είναι ό,τι κράτησε η πλατφόρμα: ακαθάριστο μείον καθαρό,
    // όταν το φύλλο δίνει και τα δύο. Αλλιώς η στήλη της.
    const net = a.hasAmount ? r2(a.amountCol) : r2(gross - a.feeCol);
    const fee = a.hasAmount && a.hasGross ? r2(gross - net) : r2(a.feeCol);
    if (!(gross > 0)) { skipped++; continue; }
    stays.push({
      channel: a.channel, code: a.code, listing: a.listing, checkIn: a.checkIn, checkOut: a.checkOut,
      nights: a.nights, gross, fee, taxesWithheld: r2(a.taxesWithheld), net,
    });
  }
  stays.sort((x, y) => x.checkIn.localeCompare(y.checkIn) || x.code.localeCompare(y.code));

  const variant = isBooking || sawPayout || air.paidOut != null ? 'payouts' : 'transactions';
  const res: PlatformCsvResult = { format: isAirbnb ? 'airbnb' : 'booking', variant, stays, skipped };
  if (!stays.length) res.error = 'no-stays';
  return res;
}

export interface StaysSummary { count: number; nights: number; gross: number; fee: number; taxesWithheld: number; net: number }

export function summarizeStays(stays: readonly PlatformStay[]): StaysSummary {
  const s = { count: stays.length, nights: 0, gross: 0, fee: 0, taxesWithheld: 0, net: 0 };
  for (const x of stays) { s.nights += x.nights; s.gross += x.gross; s.fee += x.fee; s.taxesWithheld += x.taxesWithheld; s.net += x.net; }
  return { ...s, gross: r2(s.gross), fee: r2(s.fee), taxesWithheld: r2(s.taxesWithheld), net: r2(s.net) };
}
