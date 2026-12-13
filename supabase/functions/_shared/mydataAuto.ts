// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΘΗΜΕΡΙΝΗ ΑΥΤΟΜΑΤΗ ΑΝΤΛΗΣΗ myDATA: Ο ΒΡΟΧΟΣ (απόφαση ιδιοκτήτη 11/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// «Θέλω να αντλεί τα πάντα από ΑΑΔΕ είτε αυτόματα κάθε μέρα και όποτε ο
// χρήστης πατά άντληση». Ο ΜΟΝΟΣ προγραμματισμένος δρόμος του myDATA
// (20261211100100, scripts/guard-mydata-key.mjs):
//
//   · ΠΟΙΟΣ: τον διαλέγει η βάση, ένας τη φορά (`mydata_auto_pick`): μόνο άδεια
//     του ίδιου, με φυλαγμένο κλειδί, ενεργή, χωρίς 105, με επιβεβαιωμένο ΑΦΜ
//     και αποδοχή του κειμένου που λέει την αυτόματη άντληση. Ποτέ μέσω λογιστή.
//   · ΤΟ ΚΛΕΙΔΙ: διαβάζεται από το Vault μόνο για τον χρήστη που μόλις επιλέχθηκε.
//   · ΟΡΙΑ ΑΑΔΕ (ζωντανή δοκιμή 8/12/2026: ~16 αιτήματα / 5′, Retry-After
//     200–292″): ένας ένας, με κενό ανάμεσα, ως AUTO_MAX_PAGES σελίδες ανά
//     χρήστη. Σε 429 σταματά ΟΛΗ η εκτέλεση· η επόμενη (10′ μετά) συνεχίζει.
//   · ΣΤΑΔΙΑΚΑ: ο ίδιος κινητήρας με το κουμπί, άρα ΜΑΡΚ και continuationToken.
//   · 401 / 403 κενό: το κλειδί σβήνεται όπως στο κουμπί (mydataKeys.afterRun).
//   · ΑΡΧΕΙΟ: μία γραμμή ανά εκτέλεση με πλήθος και κωδικό. Τίποτα άλλο.
// Χωρίς Deno και χωρίς δίκτυο: όλα έρχονται ως εξαρτήσεις (mydataAuto.test.ts).
// ═══════════════════════════════════════════════════════════════════════════
import type { Credentials, RunResult } from './mydataEngine.ts'
import { afterRun } from './mydataKeys.ts'
import { AUTO_ATHENS_HOURS } from '../../../lib/mydata/autoWindow.ts'

export { AUTO_ATHENS_HOURS }

/** Σελίδες ανά χρήστη σε μία αυτόματη άντληση: κάτω από τα ~16 αιτήματα / 5′. */
export const AUTO_MAX_PAGES = 12
/** Απόσταση ανάμεσα σε δύο σελίδες του ίδιου χρήστη. */
export const AUTO_PAGE_GAP_MS = 1500
/** Απόσταση ανάμεσα σε δύο χρήστες. */
export const AUTO_USER_GAP_MS = 3000
/** Χρόνος που πρέπει να μένει για να επιλεγεί ακόμη ένας χρήστης. */
export const AUTO_MIN_LEFT_MS = 45_000

export type AutoStop = 'done' | 'budget' | 'rate' | 'error'

export interface AutoSummary {
  /** Χρήστες που αντλήθηκαν (με κλειδί). */
  users: number
  added: number
  /** Η ΑΑΔΕ απέρριψε το φυλαγμένο κλειδί (401 / 403 κενό): σβήστηκε. */
  rejected: number
  /** Η ΑΑΔΕ αρνείται το ΑΦΜ (105). */
  refused: number
  failed: number
  noKey: number
  stop: AutoStop
  retryAt: string | null
}

export interface AutoDeps {
  /** Ο επόμενος επιλέξιμος χρήστης, ήδη «κλειδωμένος» για σήμερα, ή null. */
  pick(): Promise<string | null>
  /** Το φυλαγμένο κλειδί ΑΥΤΟΥ του χρήστη, ή null. */
  creds(user: string): Promise<Credentials | null>
  /** Μία άντληση με τον κινητήρα (μίσθωση `auto`). */
  run(user: string, creds: Credentials): Promise<RunResult>
  dropKey(user: string): Promise<void>
  /** Η γραμμή της εκτέλεσης στο αρχείο: πλήθος χρηστών και κωδικός. */
  log(users: number, stop: AutoStop): Promise<void>
  sleep(ms: number): Promise<void>
  now(): number
  deadline: number
}

/** Η αυτόματη άντληση μιας εκτέλεσης. Δεν πετά· επιστρέφει μόνο πλήθη και κωδικούς. */
export async function runAuto(d: AutoDeps): Promise<AutoSummary> {
  const s: AutoSummary = { users: 0, added: 0, rejected: 0, refused: 0, failed: 0, noKey: 0, stop: 'done', retryAt: null }
  let seen = 0
  try {
    for (;;) {
      if (d.deadline - d.now() < AUTO_MIN_LEFT_MS) { s.stop = 'budget'; break }
      const user = await d.pick()
      if (!user) { s.stop = 'done'; break }
      if (seen++ > 0) await d.sleep(AUTO_USER_GAP_MS)
      const creds = await d.creds(user)
      if (!creds) { s.noKey++; continue }
      const r = await d.run(user, creds)
      s.users++
      s.added += r.added
      if (afterRun(r, 'stored').drop) { await d.dropKey(user); s.rejected++; continue }
      if (r.error === 'forbidden') { s.refused++; continue }
      if (r.error === 'rate' || r.reason === 'rate') { s.failed++; s.stop = 'rate'; s.retryAt = r.retryAt ?? null; break }
      if (r.error || !r.ok) s.failed++
    }
  } catch {
    s.stop = 'error'
  }
  try { await d.log(s.users, s.stop) } catch { /* το αρχείο δεν σταματά τίποτα */ }
  return s
}

const hourFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Athens', hour: '2-digit', hour12: false })

/** Η ώρα Αθήνας (0–23). */
export function athensHour(at: Date): number {
  return Number(hourFmt.format(at)) % 24
}

/** Μέσα στο παράθυρο 04:00–05:59 Αθήνας; Το cron τρέχει σε UTC (20261211100100). */
export function inAutoWindow(at: Date): boolean {
  return AUTO_ATHENS_HOURS.includes(athensHour(at))
}
