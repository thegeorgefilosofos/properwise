// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΥΝΔΕΣΗ ΤΡΑΠΕΖΑΣ ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ: ΠΟΙΟΣ ΤΗΝ ΕΧΕΙ ΚΑΙ ΤΙ ΚΑΝΕΙ ΟΤΑΝ ΚΛΕΙΣΕΙ ΔΟΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Τρία σημεία τη ζητούν: ο ιδιοκτήτης από την κάρτα του, το πρωινό χρονοδιάγραμμα
// και η στιγμή που ο ενοικιαστής δηλώνει πληρωμή. Και στα τρία ισχύει η ίδια
// πύλη (`eligible`) και φεύγει η ίδια ειδοποίηση. Δεν πετά ποτέ: μια βλάβη της
// τράπεζας δεν επιτρέπεται να ρίξει τη διαδρομή που την κάλεσε.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import { available } from '@/lib/billing/addons';
import { athensToday } from '@/lib/core/time';
import { fe } from '@/lib/core/format';
import { MONTHS_GEN } from '@/lib/core/months';
import { MONTHS_EN } from '@/lib/i18n/en/dates';
import { msgLocale, type Locale } from '@/lib/i18n/locale';
import { dpaAccepted } from '@/lib/legal/dpa';
import { devicesOf, drop } from '@/lib/data/pushSubscriptions';
import { PUSH_URL, type PushMessage } from '@/lib/push/message';
import { sendPush, vapidKeys } from '@/lib/push/send';
import { aisConfigError, getAisProvider, isPilot } from './provider';
import { syncRent, type Settled, type SyncResult } from './rentSync';

type Env = Record<string, string | undefined>;

/** Ρυθμισμένος πάροχος και, είτε τιμή για το πρόσθετο, είτε πιλοτικός λογαριασμός. */
export const eligible = (userId: string, env: Env): boolean =>
  aisConfigError(env) === '' && (available('bank_link') || isPilot(userId, env));

export function settledMessage(list: readonly Settled[], lang: Locale): PushMessage {
  const total = fe(list.reduce((s, x) => s + x.amount, 0)), one = list.length === 1 ? list[0] : null;
  if (lang === 'en') return { title: 'Rent received', body: `${one ? `${MONTHS_EN[one.month - 1] ?? ''} rent` : `${list.length} installments`}, ${total}. Marked as paid.`.trim(), url: PUSH_URL, lang };
  const g = one ? MONTHS_GEN[one.month - 1] : '';
  return { title: 'Μπήκε το ενοίκιο', body: `${one ? `Ενοίκιο${g ? ` ${g}` : ''}` : `${list.length} δόσεις`}, ${total}. Σημειώθηκε ως πληρωμένο.`, url: PUSH_URL };
}

/** Πόσο περιμένει ο καθένας την τράπεζα. Η δήλωση του ενοικιαστή και η πρωινή σειρά
 *  έχουν κι άλλη δουλειά μετά· ο ιδιοκτήτης που πάτησε το κουμπί περιμένει. */
export const WAIT = { declare: 12_000, morning: 12_000, morningAll: 60_000, owner: 40_000 } as const;

export async function autoSettle(service: SupabaseClient, userId: string, minGapMs: number, env: Env, waitMs: number): Promise<SyncResult> {
  const until = Date.now() + waitMs;
  const off: SyncResult = { settled: [], read: 0, skipped: 'no-connection' };
  if (!eligible(userId, env)) return off;
  try {
    const { data, error } = await service.auth.admin.getUserById(userId);
    if (error) return { ...off, error: 'user' };
    const meta = data.user?.user_metadata;
    const r = await syncRent(service, userId, { provider: getAisProvider(env), today: athensToday(), until, minGapMs, dpaAccepted: dpaAccepted(meta) });
    const keys = vapidKeys(env);
    if (r.settled.length && !('missing' in keys)) {
      const msg = settledMessage(r.settled, msgLocale(meta));
      const { rows } = await devicesOf(service, userId);
      await Promise.all(rows.map(async s => { const o = await sendPush(s, msg, keys); if (!o.sent && o.gone) await drop(service, s.id); }));
    }
    return r;
  } catch (e) {
    return { ...off, error: String((e as { code?: string }).code ?? 'unexpected') };
  }
}
