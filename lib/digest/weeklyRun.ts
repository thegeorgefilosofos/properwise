// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ ΜΠΑΙΝΕΙ ΣΤΗΝ ΟΥΡΑ ΠΟΥ ΥΠΑΡΧΕΙ ΗΔΗ
// ─────────────────────────────────────────────────────────────────────────
// ΚΑΝΕΝΑΣ ΔΕΥΤΕΡΟΣ ΔΡΟΜΟΣ ΑΠΟΣΤΟΛΗΣ. Η σύνοψη γίνεται μία γραμμή στο
// `email_outbox` μέσω της `enqueue_email`. Από εκεί την παίρνει ο
// προγραμματιστής (schedule-email-outbox: `digest_*` = P2, πρωί, με τα όρια
// ημέρας και εβδομάδας) και τη στέλνει η send-lifecycle-email μέσω Resend. Το
// καθάρισμα της ουράς (#523) την καλύπτει χωρίς τίποτα καινούριο.
//
// ΚΑΝΕΝΑ ΝΕΟ ΧΡΟΝΟΜΕΤΡΟ. Την καλεί η πρωινή διαδρομή `/api/push` (pg_cron
// κάθε μέρα), που ήδη γράφει τις φορολογικές προθεσμίες στο ημερολόγιο πριν
// από οτιδήποτε άλλο. Εδώ κρίνεται μόνο αν είναι Δευτέρα.
//
// ΟΙ ΑΝΑΓΝΩΣΕΙΣ ΕΙΝΑΙ ΕΞΑΡΤΗΣΕΙΣ, ώστε η απόφαση να δοκιμάζεται χωρίς βάση
// (weeklyRun.test.ts). Οι πραγματικές ζουν στο weeklyLoad.ts.
// ═══════════════════════════════════════════════════════════════════════════
import { athensToday } from '@/lib/core/time';
import { msgLocale } from '@/lib/i18n/locale';
import { isDigestDay, weekKey, weeklyDigestItems, type WeeklyInput } from './weekly';
import { weeklyDigestOn, WEEKLY_DIGEST_COPY_ID } from './weeklyPref';

export interface DigestUser {
  id: string; email: string; name: string | null; lang: 'el' | 'en';
  /** Για τη δοκιμή του πακέτου (`effectivePlan`), όπως στον πίνακα. */
  createdAt?: string | null;
  /** Η πηγή της δοκιμής (`app_metadata.trial`): η έρευνα ιδιοκτητών δίνει μεγαλύτερη. */
  trialSource?: unknown;
}

export interface EnqueueRow {
  copyId: string;
  email: string;
  name: string | null;
  /** Λειτουργικό: δεν είναι διαφήμιση, η συναίνεση είναι ο δικός του διακόπτης. */
  category: 'operational';
  dedupKey: string;
  params: Record<string, unknown>;
}

type Err = { message: string } | null;

export interface RunDeps {
  /** Οσοι άναψαν τη σύνοψη, με επιβεβαιωμένη διεύθυνση. */
  users(): Promise<{ rows: DigestUser[]; error: Err }>;
  /** Τα δεδομένα ενός λογαριασμού· `null` όταν κάτι δεν διαβάστηκε. */
  load(u: DigestUser, today: string): Promise<WeeklyInput | null>;
  enqueue(row: EnqueueRow): Promise<{ error: Err }>;
}

export interface RunResult {
  day: boolean;
  users: number;
  enqueued: number;
  /** Χωρίς τίποτα εκκρεμές: κανένα email, σκόπιμα. */
  quiet: number;
  failed: number;
  error?: string;
}

export interface RawUser {
  id: string;
  created_at?: string | null;
  email?: string | null;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
  app_metadata?: Record<string, unknown> | null;
}

/** Η διαδρομή μέσα στην εφαρμογή, χωρίς τη διεύθυνσή της. */
const pathOf = (href: string, appUrl: string): string => (href.startsWith(`${appUrl}/`) ? href.slice(appUrl.length) : href);

/** Από τους λογαριασμούς της ταυτοποίησης, όσοι παίρνουν σύνοψη. */
export function digestUsersOf(raw: readonly RawUser[]): DigestUser[] {
  const out: DigestUser[] = [];
  for (const u of raw) {
    const email = String(u.email || '').trim();
    if (!email || !u.email_confirmed_at || !weeklyDigestOn(u.user_metadata)) continue;
    const name = typeof u.user_metadata?.full_name === 'string' && u.user_metadata.full_name.trim() ? u.user_metadata.full_name.trim() : null;
    out.push({ id: u.id, email, name, lang: msgLocale(u.user_metadata), createdAt: u.created_at ?? null, trialSource: u.app_metadata?.trial ?? null });
  }
  return out;
}

/**
 * Μία εκτέλεση. Οχι Δευτέρα: τίποτα. Δευτέρα: για κάθε λογαριασμό, ό,τι
 * εκκρεμεί γίνεται μία γραμμή της ουράς· τίποτα εκκρεμές, καμία γραμμή.
 * Αποτυχία ενός δεν σταματά τους υπόλοιπους.
 */
export async function runWeeklyDigest(now: Date, deps: RunDeps): Promise<RunResult> {
  const res: RunResult = { day: isDigestDay(now), users: 0, enqueued: 0, quiet: 0, failed: 0 };
  if (!res.day) return res;
  const today = athensToday(now);

  const { rows, error } = await deps.users();
  if (error) return { ...res, error: error.message };
  res.users = rows.length;

  for (const u of rows) {
    try {
      const input = await deps.load(u, today);
      if (!input) { res.failed++; continue; }
      const items = weeklyDigestItems(input);
      if (!items.length) { res.quiet++; continue; }
      const { error: qErr } = await deps.enqueue({
        copyId: WEEKLY_DIGEST_COPY_ID, email: u.email, name: u.name, category: 'operational',
        dedupKey: weekKey(u.id, today),
        // Ο λογαριασμός ταξιδεύει με τη γραμμή: η αποστολή ξαναρωτά τον ΙΔΙΟ
        // λογαριασμό αν η σύνοψη είναι ακόμη ανοιχτή (_shared/weeklyConsent.ts).
        // Οι σύνδεσμοι ως διαδρομή (`/dashboard?…`): τη διεύθυνση τη βάζει το
        // πρότυπο από το δικό του APP_URL και δέχεται μόνο τέτοιες διαδρομές.
        params: { userId: u.id, digestItems: items.map(({ title, detail, href }) => ({ title, ...(detail ? { detail } : {}), href: pathOf(href, input.appUrl) })) },
      });
      if (qErr) res.failed++; else res.enqueued++;
    } catch {
      res.failed++;
    }
  }
  return res;
}
