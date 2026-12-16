'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΠΑΝΤΗΣΗ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ ΣΤΟ ΤΗΛΕΦΩΝΟ (16/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Στα 390 τα τέσσερα πλακίδια 2×2 έπιαναν 560 εικονοστοιχεία. Το «Συνολική
// αποπληρωμή» έπεφτε σε δύο γραμμές δίπλα σε ετικέτα μιας γραμμής και πάνω
// τους καθόταν η «Γρήγορη συμπλήρωση». Εδώ (≤640, `.loan-answer` στο
// globals.css): η δόση μεγάλη, τρία ποσά σε γραμμές με τα νούμερα δεξιά και
// μία πρόταση που λέει τι σημαίνουν. Ολα έρχονται έτοιμα από τον υπολογιστή·
// εδώ δεν υπολογίζεται τίποτα πέρα από το «πόσα για κάθε ευρώ».
// Στον υπολογιστή μένουν τα πλακίδια (`.loan-kpis`).
// ═══════════════════════════════════════════════════════════════════════════
import { fp, fpRate, feWhole } from '@/lib/core/format'
import { fmtEur } from '../../TabLoanData'
import { useAppEn } from '@/lib/i18n/appEn'

export function LoanAnswer({ monthly, meta, total, totalInt, ltv, ltvLimit, principal, labels }: {
  monthly: number; meta: string; total: number; totalInt: number; ltv: number; ltvLimit: number; principal: number
  /** Οι ετικέτες των πλακιδίων, ίδιες λέξεις και στις δύο όψεις. */
  labels: { monthly: string; total: string; interest: string; ltv: string }
}) {
  const LN = useAppEn('loan')
  const over = ltv > ltvLimit
  const rows: [string, string, boolean][] = [
    [labels.total, fmtEur(total), false],
    [labels.interest, fmtEur(totalInt), false],
    [labels.ltv, fp(ltv), over],
  ]
  return (
    <section className="card loan-answer" aria-label={labels.monthly}>
      <p className="ds-label" data-muted>{labels.monthly}</p>
      <span className="ds-big loan-answer-big">{fmtEur(monthly)}</span>
      <p className="ds-fig-meta loan-answer-meta">{meta}</p>
      <div className="ds-rows loan-answer-rows">
        {rows.map(([k, v, neg]) => (
          <div key={k} className="ds-row">
            <span className="ds-row-label">{k}</span>
            <span className="ds-row-value" data-tone={neg ? 'negative' : undefined}>{v}</span>
          </div>
        ))}
      </div>
      {/* Η ΚΡΙΣΗ ΣΕ ΜΙΑ ΠΡΟΤΑΣΗ: πόσα γυρίζουν για κάθε ευρώ που δανείζεσαι ή,
          πάνω από το όριο δανείου προς αξία, ότι η τράπεζα δύσκολα θα το δώσει. */}
      <p className="loan-answer-verdict">{over
        ? (LN ? LN.ltvAboveLimit(fpRate(ltvLimit)) : `Πάνω από ${fpRate(ltvLimit)} δάνειο προς αξία, οι τράπεζες σπάνια δανείζουν.`)
        : (LN ? LN.repayPerEuro(fmtEur(total / Math.max(principal, 1)), feWhole(1)) : `Επιστρέφεις ${fmtEur(total / Math.max(principal, 1))} για κάθε ${feWhole(1)} που δανείζεσαι.`)}</p>
    </section>
  )
}
