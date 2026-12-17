// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΠΟΣΤΟΛΗ ΤΟΥ ΠΛΗΘΟΥΣ ΑΚΙΝΗΤΩΝ: ΔΥΟ ΑΦΟΡΜΕΣ, ΜΙΑ ΣΥΝΑΡΤΗΣΗ
// ─────────────────────────────────────────────────────────────────────────
// (1) Οταν αλλάζει το πλήθος ακινήτων στον πίνακα του χρήστη
//     (app/api/billing/usage, μόνο για τον ίδιο).
// (2) Κάθε πρωί, για κάθε συνδρομητή, ως δίχτυ ασφαλείας: ό,τι χάθηκε από
//     δίκτυο, ακίνητο που μπήκε από άλλη οθόνη· και η ΠΡΩΤΗ μέτρηση κάθε νέας
//     περιόδου (app/api/push, το πρωινό πέρασμα του χρονοδιαγράμματος).
//
// ΠΟΤΕ ΔΕΝ ΣΤΑΜΑΤΑ ΤΟΝ ΧΡΗΣΤΗ. Δεν πετά: κάθε αποτυχία (βάση, έμπορος,
// δίκτυο) γίνεται κωδικός στον απολογισμό, ο καλών τον στέλνει στην καταγραφή
// σφαλμάτων και η ενέργεια του χρήστη έχει ήδη γίνει. Η επόμενη αφορμή ξανα-
// στέλνει· ο μετρητής κρατά το μέγιστο, άρα η επανάληψη δεν κοστίζει.
//
// ΠΟΤΕ ΔΕΝ ΣΤΕΛΝΕΙ ΜΗΔΕΝ ΣΤΗ ΘΕΣΗ ΤΟΥ «ΔΕΝ ΞΕΡΩ». Πλήθος που δεν διαβάστηκε
// παραλείπεται και μετριέται ως αποτυχία.
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import * as billing from '@/lib/data/billing';
import * as properties from '@/lib/data/properties';
import { merchant, type UsageEvent, type UsageResult, type BillingEnv } from './merchant';
import { PER_PROPERTY_BILLING_LIVE } from './pricing';
import {
  usageAccount, propertiesEvent, batches, USAGE_COLUMNS, REPORTED_STATUSES, type UsageRow, type UsageAccount,
} from './usage';

export interface UsageDeps {
  /** Ο διακόπτης (`CREEM_USAGE_LIVE`). Κλειστός: τίποτα δεν διαβάζεται, τίποτα δεν φεύγει. */
  live: boolean;
  now: Date;
  /** Οι γραμμές χρέωσης προς έλεγχο. */
  accounts: () => Promise<{ rows: UsageRow[]; error: unknown }>;
  /** Το πλήθος ακινήτων, ή `null` όταν η βάση δεν απάντησε. */
  countFor: (userId: string) => Promise<number | null>;
  /** Ενα πακέτο έως 100 γεγονότων προς τον έμπορο. */
  send: (events: UsageEvent[]) => Promise<UsageResult>;
}

export interface UsageTally {
  /** Γεγονότα που δέχτηκε ο έμπορος. */
  sent: number;
  /** Λογαριασμοί που δεν αναφέρθηκαν λόγω σφάλματος. */
  failed: number;
  /** `off` όταν ο διακόπτης είναι κλειστός. */
  skipped: 'off' | null;
  /** Σύντομοι κωδικοί για την καταγραφή: `accounts`, `count`, `send`, `warn:<κωδικός>`. */
  codes: string[];
}

/** Η αναφορά. Δεν πετά ποτέ. */
export async function reportUsage(deps: UsageDeps): Promise<UsageTally> {
  const tally: UsageTally = { sent: 0, failed: 0, skipped: null, codes: [] };
  const code = (c: string) => { if (!tally.codes.includes(c)) tally.codes.push(c); };
  if (!deps.live) return { ...tally, skipped: 'off' };

  let rows: UsageRow[] = [];
  try {
    const r = await deps.accounts();
    if (r.error) { code('accounts'); return tally; }
    rows = r.rows;
  } catch { code('accounts'); return tally; }

  const nowIso = deps.now.toISOString();
  const accounts = rows.map(r => usageAccount(r, nowIso)).filter((a): a is UsageAccount => a !== null);

  // Λίγα αιτήματα τη φορά: ο πίνακας δεν δέχεται χιλιάδες ταυτόχρονα.
  const events: UsageEvent[] = [];
  for (const group of batches(accounts, 10)) {
    const counts = await Promise.all(group.map(a => deps.countFor(a.userId).catch(() => null)));
    group.forEach((a, i) => {
      const n = counts[i];
      if (n === null || n === undefined) { tally.failed++; code('count'); return; }
      events.push(propertiesEvent(a, n, deps.now));
    });
  }

  for (const chunk of batches(events)) {
    let res: UsageResult;
    try { res = await deps.send(chunk); } catch { res = { accepted: 0, warnings: [], error: 'throw' }; }
    if (res.error) { tally.failed += chunk.length; code('send'); continue; }
    tally.sent += chunk.length;
    for (const w of res.warnings) code(`warn:${w}`);
  }
  return tally;
}

/**
 * Οι πραγματικές εξαρτήσεις, με τον πελάτη υπηρεσίας. Με `userId` μόνο εκείνος
 * ο λογαριασμός· χωρίς, όλοι οι συνδρομητές που αναφέρονται.
 */
export function usageDeps(db: SupabaseClient, opts: { userId?: string; env?: BillingEnv; now?: Date } = {}): UsageDeps {
  const env = opts.env ?? process.env;
  const mor = merchant(env);
  return {
    live: PER_PROPERTY_BILLING_LIVE,
    now: opts.now ?? new Date(),
    accounts: async () => {
      if (opts.userId) {
        const { data, error } = await billing.profileOutcome<UsageRow>(db, opts.userId, USAGE_COLUMNS);
        return { rows: data ? [data] : [], error };
      }
      return billing.subscribersIn<UsageRow>(db, USAGE_COLUMNS, REPORTED_STATUSES);
    },
    countFor: uid => properties.countOrNull(db, uid),
    send: events => mor.reportUsage(events, env),
  };
}
