// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΟ ΜΙΣΘΩΤΗΡΙΟ ΣΤΟΝ ΝΕΟ ΕΝΟΙΚΙΑΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Η ανάγνωση εγγράφου (lib/billing/scanPrompt.ts) δίνει ενοικιαστή, μίσθωμα και
// διάρκεια. Εδώ κρίνεται αν το χαρτί είναι μισθωτήριο και κρατιέται μόνο ό,τι στέκει:
// ημερομηνία που υπάρχει, ποσό θετικό, ημέρα 1 ως 31 (γράφεται το πολύ 28, όπως σε
// κάθε δόση), ΑΦΜ με σωστό ψηφίο ελέγχου που δεν είναι του ιδιοκτήτη. Ένα ψηφίο
// διαβασμένο λάθος σε θολή φωτογραφία δεν περνά. Ό,τι δεν διαβάστηκε μένει κενό.
//
// ΕΝΟΙΚΙΟ ΠΟΥ ΑΝΕΒΑΙΝΕΙ. Μισθωτήριο «700€ το πρώτο έτος, 720€ το δεύτερο» έμπαινε με
// 700€ για πάντα, ακόμη κι όταν έτρεχε ήδη το δεύτερο. Τώρα: στη φόρμα το σημερινό, οι
// περασμένες δόσεις με το δικό τους ποσό και η επόμενη αύξηση στην ώρα της.
// ═══════════════════════════════════════════════════════════════════════════
import type { ScannedDoc } from '@/lib/billing/documents'
import { isValidAfm } from '@/lib/core/greek'

export interface RentStep { from: string; rent: number }
export interface Person { name: string; afm: string }
export interface LeaseDraft {
  name: string; start: string; end: string; rent: string
  /** Όσα αποθηκεύονται μαζί: φαίνονται σε δικά τους πεδία μετά την ανάγνωση. */
  more: { afm: string; deposit_amount: string; rent_due_day: string }
  /** Το χαρτί έγραφε ΑΦΜ που δεν στέκει: το γράφει ο χρήστης από το χαρτί. */
  badAfm: boolean
  /** Οι υπόλοιποι ενοικιαστές, πέρα από τον πρώτο. */
  others: Person[]
  /** Όλα τα διαστήματα με το ποσό τους, μόνο όταν το ενοίκιο αλλάζει. */
  steps: RentStep[]
  atak: string
  /** Ό,τι άλλο γράφει το χαρτί. Φαίνεται, δεν αποθηκεύεται. */
  note: string
}

const digits = (v: unknown) => String(v ?? '').replace(/\D/g, '')
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const day = (v: unknown): string => {
  const s = text(v).slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return ''
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : ''
}
const positive = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null
}
const money = (v: unknown): string => { const n = positive(v); return n === null ? '' : String(n) }

/** Τα διαστήματα με αύξουσα έναρξη. Ένα μόνο διάστημα ή ίδιο ποσό παντού δεν είναι αλλαγή. */
function stepsOf(v: unknown): RentStep[] {
  if (!Array.isArray(v)) return []
  const rows = v.map(s => ({ from: day(s?.from), rent: positive(s?.rent) }))
  if (rows.length < 2 || rows.some(r => !r.from || r.rent === null)) return []
  const ok = rows as RentStep[]
  return ok.every((r, i) => i === 0 || r.from > ok[i - 1].from) && new Set(ok.map(r => r.rent)).size > 1 ? ok : []
}

/** Το ποσό που ισχύει μια μέρα. Πριν από το πρώτο διάστημα, το πρώτο. */
export const rentOn = (steps: readonly RentStep[], date: string): number | null =>
  steps.length ? (steps.filter(s => s.from <= date).at(-1) ?? steps[0]).rent : null
/** Οι αλλαγές που έρχονται μετά από μια μέρα. */
export const stepsAfter = (steps: readonly RentStep[], date: string): RentStep[] => steps.filter(s => s.from > date)

/**
 * Τα στοιχεία του μισθωτηρίου, ή `null` όταν το χαρτί δεν είναι μισθωτήριο. Με
 * `page` διαβάζεται σελίδα ενός μισθωτηρίου που έχει ήδη ανοίξει: η δεύτερη σελίδα
 * δεν έχει τίτλο ούτε ονόματα και μόνη της δεν αναγνωρίζεται.
 */
export function leaseDraft(doc: ScannedDoc, today: string, page = false): LeaseDraft | null {
  if (doc.doc_type !== 'lease' && !page) return null
  const start = day(doc.lease_start), end = day(doc.lease_end)
  const landlords = (doc.owners ?? []).map(o => digits(o?.afm))
  const afm = digits(doc.afm)
  const afmOk = isValidAfm(afm) && !landlords.includes(afm)
  const due = Number(doc.rent_due_day)
  const steps = stepsOf(doc.rent_steps)
  const others = (Array.isArray(doc.co_tenants) ? doc.co_tenants : [])
    .map(p => ({ name: text(p?.name), afm: isValidAfm(digits(p?.afm)) ? digits(p?.afm) : '' })).filter(p => p.name).slice(0, 5)
  const draft: LeaseDraft = {
    name: firstName(text(doc.tenant_name), others),
    start, end: end && (!start || end >= start) ? end : '',
    rent: steps.length ? String(rentOn(steps, today)) : money(doc.monthly_rent),
    more: {
      afm: afmOk ? afm : '',
      deposit_amount: money(doc.deposit),
      rent_due_day: Number.isInteger(due) && due >= 1 && due <= 31 ? String(Math.min(due, 28)) : '',
    },
    badAfm: !!afm && !afmOk, others, steps, atak: digits(doc.atak), note: text(doc.notes).slice(0, 240),
  }
  const empty = !draft.name && !draft.start && !draft.end && !draft.rent && Object.values(draft.more).every(v => !v)
  return page && doc.doc_type !== 'lease' && empty ? null : draft
}

/** Αν η ανάγνωση ένωσε όλα τα ονόματα στο πρώτο («Πέτρος, Σοφία»), μένει μόνο το πρώτο. */
function firstName(name: string, others: readonly Person[]): string {
  return others.reduce((n, p) => (n !== p.name && n.endsWith(p.name) ? n.slice(0, -p.name.length).replace(/[\s,;&]+$|\s+και\s*$/u, '').trim() || n : n), name)
}

/**
 * Η επόμενη σελίδα πάνω στην προηγούμενη. Νέο ολόκληρο μισθωτήριο (με όνομα)
 * παίρνει τη θέση του· αλλιώς συμπληρώνει μόνο ό,τι έλειπε.
 */
export function mergeLease(prev: LeaseDraft | null, next: LeaseDraft): LeaseDraft {
  if (!prev) return next
  const [a, b] = next.name && next.rent && next.start ? [next, prev] : [prev, next]
  return {
    name: a.name || b.name, start: a.start || b.start, end: a.end || b.end, rent: a.rent || b.rent,
    more: { afm: a.more.afm || b.more.afm, deposit_amount: a.more.deposit_amount || b.more.deposit_amount, rent_due_day: a.more.rent_due_day || b.more.rent_due_day },
    badAfm: !a.more.afm && !b.more.afm && (a.badAfm || b.badAfm),
    others: a.others.length ? a.others : b.others, steps: a.steps.length ? a.steps : b.steps,
    atak: a.atak || b.atak, note: [a.note, b.note].filter(Boolean).join(' '),
  }
}
