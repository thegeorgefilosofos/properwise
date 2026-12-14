// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΟΤΑΣΗ ΤΗΣ ΝΟΑΣ: ΥΠΟΓΕΓΡΑΜΜΕΝΗ ΑΠΟ ΤΟΝ ΔΙΑΚΟΜΙΣΤΗ, ΧΩΡΙΣ ΝΕΟ ΠΙΝΑΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Το μοντέλο δεν γράφει τίποτα. Οταν θέλει να κάνει κάτι, καλεί το
// `propose_action` και ο διακομιστής γυρίζει στον πελάτη ΠΡΟΤΑΣΗ: κάρτα με
// «Επιβεβαίωση» και «Ακύρωση». Μόνο το πάτημα του ανθρώπου τη στέλνει στο
// /api/noa/confirm, που την ξαναελέγχει και την εκτελεί.
//
// ΓΙΑΤΙ ΥΠΟΓΡΑΦΗ. Η πρόταση ταξιδεύει μέσα από τον περιηγητή. Χωρίς υπογραφή,
// ο καθένας θα έστελνε στο /api/noa/confirm ό,τι ενέργεια ήθελε, με ό,τι ποσό
// ήθελε. Η υπογραφή HMAC κλειδώνει τρία πράγματα: τον ΧΡΗΣΤΗ (άλλου πρόταση
// απορρίπτεται), τη ΛΗΞΗ (μια ξεχασμένη κάρτα δεν εκτελείται μετά από μέρες)
// και το ΠΕΡΙΕΧΟΜΕΝΟ (ένα αλλαγμένο ποσό σπάει την υπογραφή).
//
// ΤΟ ΚΛΕΙΔΙ. Παράγεται από το ήδη υπάρχον μυστικό του διακομιστή
// κλειδί υπηρεσίας (`SERVICE_KEY_ENV`, lib/supabase/service.ts) με HMAC και σταθερή
// ετικέτα, οπότε το ίδιο το μυστικό δεν χρησιμοποιείται ποτέ ωμό και η
// υπογραφή δεν μπορεί να ξαναχρησιμοποιηθεί αλλού. Αν αλλάξει το μυστικό, οι
// ανοιχτές κάρτες απλώς λήγουν. Κανένα μυστικό στον κώδικα.
// ═══════════════════════════════════════════════════════════════════════════
import { createHmac, timingSafeEqual, createHash, randomBytes } from 'node:crypto';
import { SERVICE_KEY_ENV } from '@/lib/supabase/service';

/** Οι ενέργειες που μπορεί να προτείνει η Νόα. Τίποτα άλλο δεν εκτελείται. */
export const NOA_ACTIONS = [
  'add_reminder', 'mark_tax_done', 'mark_stays_declared', 'mark_rent_paid', 'add_expense', 'draft_rent_adjustment',
] as const;
export type NoaActionKind = (typeof NOA_ACTIONS)[number];

/** Ό,τι χρειάζεται μια ενέργεια. Ποια πεδία είναι υποχρεωτικά το λέει το `validateAction`. */
export interface NoaActionPayload {
  action: NoaActionKind;
  property_id: string | null;
  record_id: string | null;
  title: string | null;
  date: string | null;
  amount: number | null;
  percent: number | null;
  /**
   * Μοναδικό αναγνωριστικό της πρότασης (τυχαίο, από τον διακομιστή). Από αυτό
   * βγαίνει το id της γραμμής που θα γραφτεί (`rowIdFor`): δεύτερη επιβεβαίωση
   * της ίδιας κάρτας πέφτει πάνω στο ίδιο κλειδί και δεν γράφει δεύτερη γραμμή.
   */
  jti?: string;
  /**
   * Για τα mark_*: αποτύπωμα των πεδίων της εγγραφής όπως τα είδε ο χρήστης στην
   * κάρτα (`recordFieldsHash`). Αν η εγγραφή αλλάξει ως το πάτημα, η επιβεβαίωση
   * αρνείται.
   */
  fields_hash?: string | null;
}

/** Νέο τυχαίο αναγνωριστικό πρότασης. */
export const newJti = (): string => randomBytes(16).toString('hex');

/** Το αποτύπωμα των πεδίων μιας εγγραφής, όπως φαίνονται στην κάρτα. */
export const recordFieldsHash = (fields: readonly { label: string; value: string }[]): string =>
  createHash('sha256').update(canonical(fields)).digest('hex');

/**
 * Το id της γραμμής μιας πρότασης: UUID παραγμένο με HMAC από το jti, με το
 * κλειδί του διακομιστή. Ίδιο jti, ίδιο id, χωρίς πίνακα και χωρίς μετανάστευση.
 * Μορφή έκδοσης 4/παραλλαγής RFC 4122, ώστε να το δέχεται κάθε στήλη `uuid`.
 */
export function rowIdFor(jti: string, table: string): string | null {
  const k = key();
  if (!k) return null;
  const b = createHmac('sha256', k).update(`row:${table}:${jti}`).digest().subarray(0, 16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Πόσο ζει μια κάρτα: αρκετό για να τη διαβάσει, λίγο για να ξεχαστεί. */
export const PROPOSAL_TTL_MS = 15 * 60 * 1000;
/** Η αναίρεση μένει διαθέσιμη λίγο, όσο το μήνυμα «Αναίρεση» είναι μπροστά του. */
export const UNDO_TTL_MS = 10 * 60 * 1000;

const LABEL = 'properwise-noa-proposal-v1';

function key(): Buffer | null {
  const secret = process.env[SERVICE_KEY_ENV];
  if (!secret) return null;
  return createHmac('sha256', secret).update(LABEL).digest();
}

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64url');
const unb64 = (s: string) => Buffer.from(s, 'base64url').toString('utf8');

/** Σταθερή σειρά κλειδιών: ίδιο περιεχόμενο, ίδιο αποτύπωμα. */
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v as Record<string, unknown>).sort()
      .map(k => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(',')}}`;
  }
  return JSON.stringify(v ?? null);
}

export const payloadHash = (p: unknown): string => createHash('sha256').update(canonical(p)).digest('hex');

interface Envelope<T> { kind: 'proposal' | 'undo'; uid: string; exp: number; hash: string; body: T }

/** Υπογράφει. `null` όταν λείπει το μυστικό: τότε δεν προτείνεται τίποτα. */
export function sign<T>(kind: Envelope<T>['kind'], uid: string, body: T, now = Date.now()): string | null {
  const k = key();
  if (!k) return null;
  const env: Envelope<T> = { kind, uid, exp: now + (kind === 'proposal' ? PROPOSAL_TTL_MS : UNDO_TTL_MS), hash: payloadHash(body), body };
  const data = b64(JSON.stringify(env));
  const mac = createHmac('sha256', k).update(data).digest('base64url');
  return `${data}.${mac}`;
}

export type VerifyFailure = 'malformed' | 'signature' | 'expired' | 'user' | 'kind' | 'hash' | 'no-secret';

/** Ελέγχει υπογραφή, είδος, χρήστη, λήξη και αποτύπωμα. Ολα ή τίποτα. */
export function verify<T>(token: unknown, kind: Envelope<T>['kind'], uid: string, now = Date.now()):
  { ok: true; body: T } | { ok: false; why: VerifyFailure } {
  const k = key();
  if (!k) return { ok: false, why: 'no-secret' };
  if (typeof token !== 'string' || token.length > 8000) return { ok: false, why: 'malformed' };
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return { ok: false, why: 'malformed' };
  const data = token.slice(0, dot), mac = token.slice(dot + 1);
  const want = createHmac('sha256', k).update(data).digest();
  let got: Buffer;
  try { got = Buffer.from(mac, 'base64url'); } catch { return { ok: false, why: 'malformed' }; }
  if (got.length !== want.length || !timingSafeEqual(got, want)) return { ok: false, why: 'signature' };
  let env: Envelope<T>;
  try { env = JSON.parse(unb64(data)); } catch { return { ok: false, why: 'malformed' }; }
  if (env.kind !== kind) return { ok: false, why: 'kind' };
  if (env.uid !== uid) return { ok: false, why: 'user' };
  if (!(typeof env.exp === 'number' && env.exp > now)) return { ok: false, why: 'expired' };
  if (env.hash !== payloadHash(env.body)) return { ok: false, why: 'hash' };
  return { ok: true, body: env.body };
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const UUIDISH = /^[0-9a-f-]{8,64}$/i;

/**
 * Τα πεδία που θέλει κάθε ενέργεια. Τρέχει δύο φορές: όταν το μοντέλο προτείνει
 * (πριν υπογραφεί) και όταν ο χρήστης επιβεβαιώνει (πριν εκτελεστεί).
 * Επιστρέφει το μήνυμα του σφάλματος για το μοντέλο, ή `null`.
 */
export function validateAction(p: NoaActionPayload): string | null {
  if (!NOA_ACTIONS.includes(p.action)) return 'unknown action';
  if (p.jti != null && !/^[0-9a-f]{32}$/.test(p.jti)) return 'bad jti';
  const needProp = p.action !== 'mark_tax_done' && p.action !== 'mark_stays_declared' && p.action !== 'mark_rent_paid';
  if (needProp && !(p.property_id && UUIDISH.test(p.property_id))) return 'property_id required';
  const needRecord = p.action === 'mark_tax_done' || p.action === 'mark_stays_declared' || p.action === 'mark_rent_paid';
  if (needRecord && !(p.record_id && UUIDISH.test(p.record_id))) return 'record_id required (use find_records)';
  if (p.date != null && !ISO.test(p.date)) return 'date must be YYYY-MM-DD';
  if (p.action === 'add_reminder' && !(p.title && p.title.trim() && p.date)) return 'title and date required';
  if (p.action === 'add_expense') {
    if (!(p.title && p.title.trim())) return 'title required';
    if (!(typeof p.amount === 'number' && Number.isFinite(p.amount) && p.amount > 0 && p.amount < 1e7)) return 'amount must be positive';
  }
  if (p.action === 'draft_rent_adjustment') {
    if (!(typeof p.percent === 'number' && Number.isFinite(p.percent) && p.percent > -50 && p.percent <= 50)) return 'percent required';
  }
  if (p.title && p.title.length > 200) return 'title too long';
  return null;
}
