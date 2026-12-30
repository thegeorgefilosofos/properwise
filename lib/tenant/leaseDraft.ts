// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΟ ΜΙΣΘΩΤΗΡΙΟ ΣΤΟΝ ΝΕΟ ΕΝΟΙΚΙΑΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Η ανάγνωση εγγράφου (lib/billing/scanPrompt.ts) δίνει ήδη ενοικιαστή, μίσθωμα και
// διάρκεια. Εδώ κρίνεται αν το χαρτί είναι μισθωτήριο και κρατιέται μόνο ό,τι στέκει:
// ημερομηνία που υπάρχει, ποσό θετικό, ΑΦΜ εννέα ψηφίων, ημέρα 1 ως 31. Ό,τι δεν
// διαβάστηκε μένει κενό· καμία εικασία.
// ═══════════════════════════════════════════════════════════════════════════
import type { ScannedDoc } from '@/lib/billing/documents'

export interface LeaseDraft {
  name: string; start: string; end: string; rent: string
  more: { afm?: string; deposit_amount?: string; rent_due_day?: string }
}

const day = (v: unknown): string => {
  const s = typeof v === 'string' ? v.trim().slice(0, 10) : ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return ''
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : ''
}
const money = (v: unknown): string => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? String(v) : '')

/** Τα στοιχεία του μισθωτηρίου, ή `null` όταν το χαρτί δεν είναι μισθωτήριο. */
export function leaseDraft(doc: ScannedDoc): LeaseDraft | null {
  if (doc.doc_type !== 'lease') return null
  const start = day(doc.lease_start), end = day(doc.lease_end)
  const afm = String(doc.afm ?? '').replace(/\D/g, '')
  const due = Number(doc.rent_due_day)
  return {
    name: String(doc.tenant_name ?? '').trim(),
    start, end: end && (!start || end >= start) ? end : '',
    rent: money(doc.monthly_rent),
    more: {
      ...(afm.length === 9 ? { afm } : {}),
      ...(money(doc.deposit) ? { deposit_amount: money(doc.deposit) } : {}),
      ...(Number.isInteger(due) && due >= 1 && due <= 31 ? { rent_due_day: String(due) } : {}),
    },
  }
}
