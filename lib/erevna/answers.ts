// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΕΡΩΤΗΣΕΙΣ ΤΗΣ ΕΡΕΥΝΑΣ ΙΔΙΟΚΤΗΤΩΝ ΚΑΙ Ο ΕΛΕΓΧΟΣ ΤΩΝ ΑΠΑΝΤΗΣΕΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Μία πηγή για τρία μέρη: η σελίδα διαβάζει από εδώ τις επιλογές, η διαδρομή
// /api/erevna ελέγχει με το `checkSurveyAnswers` και οι περιορισμοί της στήλης
// στη μετανάστευση γράφουν τα ίδια αναγνωριστικά (το answers.test.ts διαβάζει
// το SQL και τα συγκρίνει). Χωρίς `node:` εισαγωγές: το φορτώνει και ο πελάτης.
//
// ΤΙ ΚΡΑΤΑΜΕ: μόνο τις απαντήσεις. Το email, αν το γράψει, φτάνει μόνο στην
// αποστολή του συνδέσμου και δεν αποθηκεύεται (lib/erevna/submit.ts). Κανένα
// όνομα, καμία διεύθυνση IP, κανένα αναγνωριστικό συσκευής.
// ═══════════════════════════════════════════════════════════════════════════

export type Option<Id extends string = string> = { id: Id; label: string };

export const PROPERTY_COUNTS = [
  { id: '1', label: '1' },
  { id: '2-3', label: '2 έως 3' },
  { id: '4-10', label: '4 έως 10' },
  { id: '10+', label: 'Πάνω από 10' },
] as const satisfies readonly Option[];

export const USES = [
  { id: 'long', label: 'Μακροχρόνια μίσθωση' },
  { id: 'short', label: 'Βραχυχρόνια μίσθωση (Airbnb, Booking)' },
  { id: 'own', label: 'Τα χρησιμοποιώ εγώ ή η οικογένειά μου' },
  { id: 'empty', label: 'Μένουν κλειστά' },
] as const satisfies readonly Option[];

export const TIME_SINKS = [
  { id: 'enfia', label: 'ΕΝΦΙΑ και φόροι' },
  { id: 'e2', label: 'Ε2 και δηλώσεις' },
  { id: 'rent', label: 'Ενοίκια και καθυστερήσεις' },
  { id: 'mydata', label: 'Παραστατικά και myDATA' },
  { id: 'accountant', label: 'Επικοινωνία με τον λογιστή' },
  { id: 'bills', label: 'Έξοδα και λογαριασμοί' },
] as const satisfies readonly Option[];

/** Πόσες δυσκολίες διαλέγει το πολύ. */
export const MAX_TIME_SINKS = 2;
/** Το μήκος του ελεύθερου κειμένου. */
export const WISH_MAX = 600;
/** Το μήκος του email (RFC 5321). */
export const EMAIL_MAX = 254;
/** Πλήθος, χρήσεις, δυσκολίες, λογιστής, ελεύθερο κείμενο, email. */
export const QUESTION_COUNT = 6;

export type PropertyCount = (typeof PROPERTY_COUNTS)[number]['id'];
export type Use = (typeof USES)[number]['id'];
export type TimeSink = (typeof TIME_SINKS)[number]['id'];

export interface SurveyAnswers {
  properties: PropertyCount;
  uses: Use[];
  timeSinks: TimeSink[];
  accountant: boolean;
  wish: string | null;
  email: string | null;
}

export type Checked = { ok: true; value: SurveyAnswers } | { ok: false; error: string };

const ids = (list: readonly Option[]) => new Set(list.map(o => o.id));
const PROPERTY_IDS = ids(PROPERTY_COUNTS), USE_IDS = ids(USES), SINK_IDS = ids(TIME_SINKS);

/** Λίστα επιλογών χωρίς διπλά, μόνο από τις γνωστές· αλλιώς `null`. */
function pick(raw: unknown, known: Set<string>): string[] | null {
  if (!Array.isArray(raw)) return null;
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v !== 'string' || !known.has(v)) return null;
    if (!out.includes(v)) out.push(v);
  }
  return out;
}

/** Κείμενο χωρίς χαρακτήρες ελέγχου και κενά στις άκρες· κενό γίνεται `null`. */
function text(raw: unknown): string | null | undefined {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') return undefined;
  // Χαρακτήρες ελέγχου έξω, εκτός από αλλαγή γραμμής και στηλοθέτη.
  const t = Array.from(raw).filter(c => { const n = c.charCodeAt(0); return n === 9 || n === 10 || n === 13 || (n >= 32 && n !== 127); }).join('').trim();
  return t ? t : null;
}

// Αρκετά αυστηρό για να πιάσει το τυπογραφικό, όχι για να κρίνει τον πάροχο.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Ελέγχει και καθαρίζει τις απαντήσεις όπως έρχονται από τη φόρμα. */
export function checkSurveyAnswers(raw: unknown): Checked {
  const o = (raw && typeof raw === 'object' ? raw : null) as Record<string, unknown> | null;
  if (!o) return { ok: false, error: 'Οι απαντήσεις δεν έφτασαν.' };
  if (typeof o.properties !== 'string' || !PROPERTY_IDS.has(o.properties)) return { ok: false, error: 'Διάλεξε πόσα ακίνητα έχεις.' };
  const uses = pick(o.uses, USE_IDS);
  if (!uses || uses.length === 0) return { ok: false, error: 'Διάλεξε τουλάχιστον μία χρήση.' };
  const sinks = pick(o.timeSinks, SINK_IDS);
  if (!sinks || sinks.length === 0 || sinks.length > MAX_TIME_SINKS) return { ok: false, error: `Διάλεξε μία ή ${MAX_TIME_SINKS} δυσκολίες.` };
  if (typeof o.accountant !== 'boolean') return { ok: false, error: 'Πες μας αν έχεις λογιστή.' };
  const wish = text(o.wish);
  if (wish === undefined || (wish && wish.length > WISH_MAX)) return { ok: false, error: `Το κείμενο χωρά έως ${WISH_MAX} χαρακτήρες.` };
  const mail = text(o.email);
  const email = mail ? mail.toLowerCase() : mail;
  if (email === undefined || (email && (email.length > EMAIL_MAX || !EMAIL.test(email)))) return { ok: false, error: 'Το email δεν μοιάζει σωστό.' };
  return {
    ok: true,
    value: { properties: o.properties as PropertyCount, uses: uses as Use[], timeSinks: sinks as TimeSink[], accountant: o.accountant, wish, email },
  };
}
