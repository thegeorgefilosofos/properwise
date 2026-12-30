// ═══════════════════════════════════════════════════════════════════════════
// «Ο ΕΝΟΙΚΙΑΣΤΗΣ ΔΗΛΩΣΕ ΟΤΙ ΠΛΗΡΩΣΕ»: ΣΤΟ ΤΗΛΕΦΩΝΟ ΤΟΥ ΙΔΙΟΚΤΗΤΗ, ΑΜΕΣΩΣ
// ─────────────────────────────────────────────────────────────────────────
// Ως τις 29/12/2026 η δήλωση γραφόταν στη βάση και ο ιδιοκτήτης τη μάθαινε μόνο
// αν άνοιγε τον φάκελο του ενοικιαστή. Τώρα, μόλις η βάση δεχτεί τη δήλωση, η
// σελίδα της πύλης χτυπά τη διαδρομή της και εδώ φεύγει ΜΙΑ ειδοποίηση, μόνο
// στις συσκευές όπου ο ιδιοκτήτης άναψε τις ειδοποιήσεις. Κανένα email.
//
// Η ΣΕΛΙΔΑ ΔΕΝ ΠΙΣΤΕΥΕΤΑΙ. Ο ενοικιαστής δεν έχει λογαριασμό, οπότε κρίνει η
// βάση: ο σύνδεσμος ζωντανός, η δόση του ίδιου ακινήτου και ενοικιαστή,
// απλήρωτη και δηλωμένη τα τελευταία δέκα λεπτά. Τη δήλωση την έγραψε ήδη η
// `declare_rent_payment`, που ζήτησε τον κωδικό της πύλης. Ο μήνας και το ποσό
// βγαίνουν από τη βάση, ποτέ από το αίτημα.
//
// ΜΙΑ ΦΟΡΑ ΑΝΑ ΔΟΣΗ ΤΗΝ ΗΜΕΡΑ (`allow_public_submit`): όποιος κρατά τον σύνδεσμο
// δεν μπορεί να κάνει το τηλέφωνο του ιδιοκτήτη να χτυπά ξανά και ξανά.
//
// ΔΕΝ ΓΡΑΦΕΤΑΙ `last_sent_at`: εκείνο κόβει την πρωινή ειδοποίηση της ημέρας
// (lib/push/message.ts, alreadySentToday), που είναι άλλο θέμα.
// ═══════════════════════════════════════════════════════════════════════════

import type { SupabaseClient } from '@supabase/supabase-js';
import { fe } from '@/lib/core/format';
import { MONTHS_GEN } from '@/lib/core/months';
import { MONTHS_EN } from '@/lib/i18n/en/dates';
import * as portal from '@/lib/data/portal';
import * as rent from '@/lib/data/rent';
import { devicesOf, drop, type SendRow } from '@/lib/data/pushSubscriptions';
import type { Locale } from '@/lib/i18n/locale';
import { PUSH_URL, type PushMessage } from './message';
import type { SendOutcome } from './send';

const TOKEN_SHAPE = /^[A-Za-z0-9_-]{16,128}$/;
const UUID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Πόσο πρόσφατη πρέπει να είναι η δήλωση για να αξίζει ειδοποίηση. */
export const DECLARED_FRESH_MS = 10 * 60_000;

export interface DeclaredAsk { token: string; payment: string }

export const isDeclaredAsk = (body: unknown): boolean =>
  !!body && typeof body === 'object' && (body as { op?: unknown }).op === 'declared';

export function readDeclaredAsk(body: unknown): DeclaredAsk | { error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const token = typeof b.token === 'string' ? b.token : '';
  const payment = typeof b.payment === 'string' ? b.payment.toLowerCase() : '';
  if (!TOKEN_SHAPE.test(token) || !UUID_SHAPE.test(payment)) return { error: 'bad request' };
  return { token, payment };
}

/** Τα λόγια της κλειδωμένης οθόνης: τι έγινε, ποιο ενοίκιο και πόσο. */
export function declaredMessage(r: { month: number; amount: number }, lang: Locale): PushMessage {
  if (lang === 'en') return {
    title: 'Your tenant reported a payment', body: `${MONTHS_EN[r.month - 1] ?? ''} rent, ${fe(r.amount)}. Confirm it once it reaches your account.`.trim(), url: PUSH_URL, lang,
  };
  const g = MONTHS_GEN[r.month - 1];
  return { title: 'Ο ενοικιαστής δήλωσε πληρωμή', body: `Ενοίκιο${g ? ` ${g}` : ''}, ${fe(r.amount)}. Επιβεβαίωσέ το μόλις το δεις στον λογαριασμό σου.`, url: PUSH_URL };
}

export interface DeclaredDeps {
  now: number;
  langOf: (userId: string) => Promise<Locale>;
  send: (sub: SendRow, msg: PushMessage) => Promise<SendOutcome>;
}

/**
 * Ο ιδιοκτήτης της δόσης, μόνο αν ο σύνδεσμος ζει και η δήλωση είναι φρέσκια. Από
 * αυτό κρίνεται αν θα ρωτηθεί η τράπεζά του: χωρίς αληθινή δήλωση, ποτέ.
 */
export async function ownerOfDeclared(db: SupabaseClient, ask: DeclaredAsk, now = Date.now()): Promise<string | null> {
  const f = await freshDeclared(db, ask, now);
  return 'userId' in f ? f.userId : null;
}

type Fresh = { userId: string; month: number; amount: number } | { error?: string };
async function freshDeclared(db: SupabaseClient, ask: DeclaredAsk, now: number): Promise<Fresh> {
  const link = await portal.byToken(db, ask.token);
  if (link.error) return { error: link.error.code || 'link' };
  const l = link.data;
  if (!l || l.active === false || (l.expires_at && Date.parse(l.expires_at) <= now)) return {};
  const pay = await rent.declaredOne(db, ask.payment, l.property_id, l.tenant_id);
  if (pay.error) return { error: pay.error.code || 'payment' };
  const p = pay.data, at = Date.parse(p?.tenant_declared_at ?? ''), amount = Number(p?.amount);
  if (!p || !(amount > 0) || !(now - at <= DECLARED_FRESH_MS)) return {};
  return { userId: l.user_id, month: Number(p.period_month), amount };
}

/**
 * Στέλνει ή δεν στέλνει. Επιστρέφει σε πόσες συσκευές έφυγε· ο ενοικιαστής δεν
 * το μαθαίνει ποτέ (η διαδρομή απαντά πάντα το ίδιο).
 */
export async function notifyDeclared(db: SupabaseClient, ask: DeclaredAsk, deps: DeclaredDeps): Promise<{ sent: number; error?: string }> {
  const f = await freshDeclared(db, ask, deps.now);
  if (!('userId' in f)) return { sent: 0, ...(f.error ? { error: f.error } : {}) };

  return pushOwner(db, f.userId, { kind: 'declpush', key: ask.payment }, lang => declaredMessage(f, lang), deps);
}

/** Μία ειδοποίηση στις συσκευές του ιδιοκτήτη, μία φορά την ημέρα ανά `once.key`. */
async function pushOwner(
  db: SupabaseClient, userId: string, limit: { kind: string; key: string }, message: (lang: Locale) => PushMessage, deps: DeclaredDeps,
): Promise<{ sent: number; error?: string }> {
  const subs = await devicesOf(db, userId);
  if (subs.error) return { sent: 0, error: subs.error.code || 'subscriptions' };
  const rows = subs.rows;
  if (!rows.length) return { sent: 0 };

  const once = await db.rpc('allow_public_submit', { p_kind: limit.kind, p_token: limit.key, p_limit: 1, p_window: '1 day' });
  if (once.error) return { sent: 0, error: once.error.code || 'limit' };
  if (once.data !== true) return { sent: 0 };

  const msg = message(await deps.langOf(userId));
  const out = await Promise.all(rows.map(async sub => {
    const r = await deps.send(sub, msg);
    if (!r.sent && r.gone) await drop(db, sub.id);
    return r.sent;
  }));
  return { sent: out.filter(Boolean).length };
}

// ── Η ΒΛΑΒΗ ΠΟΥ ΔΗΛΩΣΕ Ο ΕΝΟΙΚΙΑΣΤΗΣ (30/12/2026) ────────────────────────────
// Το αίτημα γραφόταν και ο ιδιοκτήτης το μάθαινε μόνο αν άνοιγε τον φάκελο του
// ενοικιαστή. Ίδιοι κανόνες με τη δήλωση: ζωντανός σύνδεσμος, αίτημα των τελευταίων
// δέκα λεπτών από τον ίδιο σύνδεσμο, μία ειδοποίηση ανά αίτημα.
export const isRequestAsk = (body: unknown): body is { op: 'request'; token: string } =>
  !!body && typeof body === 'object' && (body as { op?: unknown }).op === 'request' && TOKEN_SHAPE.test(String((body as { token?: unknown }).token ?? ''));

/** Ο τίτλος που έγραψε ο ενοικιαστής, σε μία σύντομη γραμμή. */
export function requestMessage(title: string, lang: Locale): PushMessage {
  const t = title.replace(/\s+/g, ' ').trim().slice(0, 80);
  return lang === 'en'
    ? { title: 'Your tenant reported a problem', body: t, url: PUSH_URL, lang }
    : { title: 'Ο ενοικιαστής δήλωσε βλάβη', body: t, url: PUSH_URL };
}

export async function notifyRequest(db: SupabaseClient, token: string, deps: DeclaredDeps): Promise<{ sent: number; error?: string }> {
  const link = await portal.byToken(db, token);
  if (link.error) return { sent: 0, error: link.error.code || 'link' };
  const l = link.data;
  if (!l || l.active === false || (l.expires_at && Date.parse(l.expires_at) <= deps.now)) return { sent: 0 };
  const { data, error } = await db.from('maintenance_requests').select('id,title,created_at')
    .eq('property_id', l.property_id).eq('token', token).order('created_at', { ascending: false }).limit(1);
  if (error) return { sent: 0, error: error.code || 'request' };
  const r = (data as { id: string; title: string; created_at: string | null }[] | null)?.[0];
  if (!r || !(deps.now - Date.parse(r.created_at ?? '') <= DECLARED_FRESH_MS)) return { sent: 0 };
  return pushOwner(db, l.user_id, { kind: 'reqpush', key: r.id }, lang => requestMessage(r.title, lang), deps);
}
