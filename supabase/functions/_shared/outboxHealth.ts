// ═══════════════════════════════════════════════════════════════════════════
// Η ΥΓΕΙΑ ΤΗΣ ΟΥΡΑΣ EMAIL ΣΤΟΝ ΕΛΕΓΧΟ ΥΓΕΙΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Η `email_outbox_health()` (20261110132000) δίνει τις καταστάσεις του
// τελευταίου 24ώρου. Χωρίς αναγνώστη ήταν μέτρηση που δεν κοιτά κανείς. Το
// health-check τη διαβάζει και απαντά `email_ok` ΔΙΠΛΑ στο `ok`, όπως το
// `feeds_ok`: το `ok` μένει «οι σελίδες απαντούν», γιατί το διαβάζει η
// `health_status()`.
//
// ΚΑΤΩΦΛΙΑ. Ενα failed ή ένα probably_sent τη μέρα είναι θόρυβος (λάθος
// διεύθυνση, μια επανάληψη). Πέντε είναι μοτίβο: κάτι σπάει ή ξαναστέλνει
// με το ίδιο κλειδί.
// ═══════════════════════════════════════════════════════════════════════════

export const OUTBOX_LIMITS = { failed: 5, probably_sent: 5 } as const

export interface OutboxVerdict { ok: boolean; counts: Record<string, number>; why: string }

/** Η κρίση από τις γραμμές της `email_outbox_health()`. Σφάλμα ανάγνωσης = όχι εντάξει. */
export function outboxVerdict(rows: unknown, error: { message: string } | null): OutboxVerdict {
  if (error || !Array.isArray(rows)) return { ok: false, counts: {}, why: 'η ουρά δεν διαβάστηκε: ' + (error?.message ?? 'κενή απάντηση') }
  const counts: Record<string, number> = {}
  for (const r of rows as { status?: unknown; n?: unknown }[]) {
    if (typeof r?.status === 'string') counts[r.status] = Number(r.n) || 0
  }
  const over = (Object.keys(OUTBOX_LIMITS) as (keyof typeof OUTBOX_LIMITS)[])
    .filter(k => (counts[k] ?? 0) >= OUTBOX_LIMITS[k])
    .map(k => `${k}: ${counts[k]} (όριο ${OUTBOX_LIMITS[k]})`)
  return { ok: over.length === 0, counts, why: over.length ? over.join(' · ') : 'εντάξει' }
}

/**
 * Η ΠΡΟΩΘΗΣΗ ΤΩΝ EMAIL ΥΠΟΣΤΗΡΙΞΗΣ (`support_inbox_health()`, 20261110134000).
 * Δεν είναι εντάξει όταν κάποιο μήνυμα περιμένει πάνω από μία ώρα (το cron τρέχει
 * κάθε 10 λεπτά, άρα κάτι κολλά) ή όταν κάποιο έγινε failed μέσα στο 24ωρο.
 *
 * ΤΑ ΠΑΡΑΛΕΙΠΟΜΕΝΑ ΦΑΙΝΟΝΤΑΙ (`skipped24h`): μηνύματα που κρίθηκαν αυτόματα και
 * δεν προωθήθηκαν (lib/inbound/automated.ts). Δεν κοκκινίζουν την υγεία· μετριούνται
 * ώστε ένα λάθος θετικό (αίτημα ανθρώπου που κρίθηκε μαζικό) να μπορεί να φανεί.
 */
export interface SupportVerdict { ok: boolean; stalePending: number; failed24h: number; skipped24h: number; why: string }

export function supportVerdict(row: unknown, error: { message: string } | null, skipped: number | null = 0): SupportVerdict {
  const skipped24h = Number(skipped) || 0
  if (error || !row || typeof row !== 'object') {
    return { ok: false, stalePending: 0, failed24h: 0, skipped24h, why: 'η υποστήριξη δεν διαβάστηκε: ' + (error?.message ?? 'κενή απάντηση') }
  }
  const r = row as { stale_pending?: unknown; failed_24h?: unknown }
  const stalePending = Number(r.stale_pending) || 0
  const failed24h = Number(r.failed_24h) || 0
  const why = [
    stalePending ? `${stalePending} μηνύματα υποστήριξης περιμένουν πάνω από 1 ώρα` : '',
    failed24h ? `${failed24h} απέτυχαν οριστικά σε 24 ώρες` : '',
  ].filter(Boolean).join(' · ')
  const ok = !stalePending && !failed24h
  const note = skipped24h ? `${skipped24h} αυτόματα δεν προωθήθηκαν σε 24 ώρες` : ''
  return { ok, stalePending, failed24h, skipped24h, why: [why, note].filter(Boolean).join(' · ') || 'εντάξει' }
}
