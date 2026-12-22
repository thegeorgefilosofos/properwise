'use client'
import { useId, useState } from 'react'
import { parseAmount } from '@/lib/core/greek'
import {
  SPITI_MOU, SPITI_MOU_3, spitiMouEligibility, spitiMouPayment, spitiMouIncomeLimit, spitiMouStatus, spitiMouClosedLine,
  spitiMou3Line, spitiMou3InterestLine, annuityMonthly, rankLoans, type UserLoanNeeds, type BankInput,
} from '@/lib/loans/recommend'
import { SPITI_MOU_3_KYA, spitiMou3Check, spitiMou3ProgramStatus } from '@/lib/loans/spitiMou3'
import { T } from '@/components/tokens'
import { Bar, LinkBtn, fixedCols, fd } from '@/components/Theme'
import { athensToday } from '@/lib/core/time'
import { feWhole, fpRate } from '@/lib/core/format'

// ── «Σπίτι μου ΙΙ — για σένα» ────────────────────────────────────────────────
// Συγκεντρώνει σε μία εικόνα: το 50/50 σκέλος (άτοκο/τραπεζικό), την πραγματική
// δόση και εξοικονόμηση έναντι κανονικού δανείου, τα κριτήρια ένα-ένα (ναι/όχι),
// τις συμμετέχουσες τράπεζες και την αντίστροφη μέτρηση ως τη λήξη συμβολαίων.
const FONT = "'Inter',sans-serif"
/** Ο οδηγός του ΙΙΙ: η μία ενέργεια της κάρτας όσο το ΙΙ είναι κλειστό. */
const SPITI_3_GUIDE = '/odigos/spiti-mou-3-ti-allazei'

type Crit = { label: string; status: 'pass' | 'fail' | 'unknown'; detail: string; ref?: string }

/** Τα κριτήρια ένα-ένα, ίδια όψη για το ΙΙ και το ΙΙΙ. Το ΙΙΙ γράφει και το άρθρο της ΚΥΑ. */
function CritGrid({ crit }: { crit: Crit[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 8 }}>
      {crit.map(c => (
        <div key={c.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
          <span style={{ width: 18, height: 18, flexShrink: 0, borderRadius: T.radius.pill, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: c.status === 'pass' ? 'var(--accent-dim)' : 'var(--bg-elevated)', border: c.status === 'pass' ? 'none' : '1px solid var(--border-subtle)' }}>
            {c.status === 'pass'
              ? <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--text-primary)" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
              : c.status === 'fail'
              ? <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--negative)" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              : <span style={{ width: 5, height: 5, borderRadius: T.radius.pill, background: 'var(--text-tertiary)' }} />}
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 'var(--fs-base)', color: c.status === 'fail' ? 'var(--negative)' : 'var(--text-primary)', fontFamily: FONT, fontWeight: 500 }}>{c.label}</span>
            <span className="po-subline" style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: FONT }}>{c.ref ? `${c.detail} · ${c.ref}` : c.detail}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

export default function SpitiMouPanel({
  amount, propertyValue, years, bankRatePct, incomeMonthly, marital, childCount,
  sqm, yearBuilt, banks, euribor, fmtEur, fmtPct, onOpenCalculator,
}: {
  amount: number; propertyValue: number; years: number; bankRatePct: number
  incomeMonthly?: number; marital?: 'single' | 'married' | 'single_parent';
  /** Αριθμός εξαρτώμενων τέκνων για το εισοδηματικό όριο «Σπίτι μου ΙΙ».
   *  ΔΕΝ είναι React children — γι' αυτό δεν λέγεται `children`. */
  childCount?: number
  // Ο πίνακας τραπεζών πηγαίνει αυτούσιος στον `rankLoans`, άρα ο τύπος του
  // είναι αυτός που ζητά ο `rankLoans` — ούτε ένα πεδίο λιγότερο. Με `any[]`
  // χρειαζόταν `as any` στην κλήση παρακάτω, δηλαδή μια τράπεζα χωρίς
  // `fixed_min`/`max_ltv` περνούσε αθόρυβα και έβγαινε κατάταξη με μηδενικά
  // επιτόκια. Ίδιος τύπος με το LoanDocScan, που δέχεται τον ίδιο πίνακα.
  sqm?: number; yearBuilt?: number; banks: BankInput[]; euribor: number
  fmtEur: (n: number) => string; fmtPct: (n: number) => string; onOpenCalculator?: () => void
}) {
  const [hi, setHi] = useState(false)
  const [taxableText, setTaxableText] = useState('')
  const taxableId = useId()
  const incomeAnnual = incomeMonthly && incomeMonthly > 0 ? Math.round(incomeMonthly * 12) : undefined
  const needs: UserLoanNeeds = {
    amount, propertyValue, years, purpose: 'first_home', ratePreference: 'fixed',
    income: incomeAnnual, maritalStatus: marital ?? 'single', children: childCount ?? 0,
    propertySqm: sqm, propertyYearBuilt: yearBuilt, firstHome: true,
  }
  const today = athensToday()
  const elig = spitiMouEligibility(needs, today)
  const pay = spitiMouPayment(amount, bankRatePct, years, elig.interestFreeShare, elig.rateSubsidyShare)
  const normalMonthly = annuityMonthly(amount, bankRatePct, years)
  const months = years * 12
  const saveMonthly = Math.max(0, normalMonthly - pay.monthly)
  const saveTotal = Math.max(0, (normalMonthly - pay.monthly) * months)
  const incomeLimit = spitiMouIncomeLimit(needs.maritalStatus, needs.children)

  // Κριτήρια ένα-ένα: όσα ξέρουμε ελέγχονται, τα υπόλοιπα «προς επιβεβαίωση».
  // ΟΙ ΕΤΙΚΕΤΕΣ ΑΠΟ ΤΟ `SPITI_MOU`, ΟΧΙ ΑΠΟ ΤΟ ΧΕΡΙ. Έγραφαν «έως 250.000€»,
  // «190.000€», «150 τ.μ.», «2007» και «30 έτη» δίπλα στον έλεγχο που διάβαζε
  // ήδη τα ίδια όρια από τη σταθερά: με νέα όρια σε επόμενο κύκλο, η ετικέτα θα
  // έλεγε τον παλιό αριθμό και το ναι/όχι θα έκρινε με τον νέο.
  const crit: Crit[] = [
    { label: 'Πρώτη και κύρια κατοικία', status: 'unknown', detail: 'Προς επιβεβαίωση' },
    { label: `Ηλικία ${SPITI_MOU.ageMin}–${SPITI_MOU.ageMax} ετών`, status: 'unknown', detail: 'Προς επιβεβαίωση' },
    { label: `Αξία ακινήτου έως ${feWhole(SPITI_MOU.maxPropertyValue)}`, status: propertyValue > 0 ? (propertyValue <= SPITI_MOU.maxPropertyValue ? 'pass' : 'fail') : 'unknown', detail: propertyValue > 0 ? fmtEur(propertyValue) : 'Προς επιβεβαίωση' },
    { label: `Ποσό δανείου έως ${feWhole(SPITI_MOU.maxAmount)}`, status: amount > 0 ? (amount <= SPITI_MOU.maxAmount ? 'pass' : 'fail') : 'unknown', detail: amount > 0 ? fmtEur(amount) : 'Προς επιβεβαίωση' },
    { label: `Εμβαδόν έως ${SPITI_MOU.maxSqm} τ.μ.`, status: sqm && sqm > 0 ? (sqm <= SPITI_MOU.maxSqm ? 'pass' : 'fail') : 'unknown', detail: sqm && sqm > 0 ? `${sqm} τ.μ.` : 'Προς επιβεβαίωση' },
    { label: `Έτος κατασκευής έως ${SPITI_MOU.maxYearBuilt}`, status: yearBuilt && yearBuilt > 0 ? (yearBuilt <= SPITI_MOU.maxYearBuilt ? 'pass' : 'fail') : 'unknown', detail: yearBuilt && yearBuilt > 0 ? String(yearBuilt) : 'Προς επιβεβαίωση' },
    { label: `Διάρκεια έως ${SPITI_MOU.maxYears} έτη`, status: years > 0 ? (years <= SPITI_MOU.maxYears ? 'pass' : 'fail') : 'unknown', detail: `${years} έτη` },
    { label: `Εισόδημα έως ${fmtEur(incomeLimit)}`, status: incomeAnnual ? (incomeAnnual <= incomeLimit && incomeAnnual >= SPITI_MOU.incomeMin ? 'pass' : 'fail') : 'unknown', detail: incomeAnnual ? `${fmtEur(incomeAnnual)} τον χρόνο` : 'Προς επιβεβαίωση' },
  ]
  const hardFail = crit.some(c => c.status === 'fail')

  // Συμμετέχουσες τράπεζες, κατά συνολικό κόστος.
  const ranked = rankLoans(needs, banks, euribor, today).filter(r => r.spitiMouApplied && r.eligible).slice(0, 3)

  // ── ΤΟ ΠΡΟΓΡΑΜΜΑ ΔΕΧΕΤΑΙ ΑΚΟΜΗ ΑΙΤΗΣΗ; ─────────────────────────────────────
  // ΤΟ ΣΦΑΛΜΑ: η αντίστροφη μέτρηση ήταν ως τη λήξη ΣΥΝΑΨΗΣ ΣΥΜΒΟΛΑΙΩΝ και το
  // `applicationDeadline` καθόταν αχρησιμοποίητο δύο γραμμές πιο πάνω. Στις 8
  // Αυγούστου 2026 η κάρτα έγραφε «23 ημέρες ως τη λήξη» με σήμα «Πιθανώς
  // επιλέξιμο» — σε χρήστη που ΔΕΝ έχει κάνει αίτηση και δεν μπορεί πια: οι
  // αιτήσεις είχαν κλείσει στις 31/05. Οι 23 μέρες αφορούν μόνο όσους έχουν ήδη
  // έγκριση. Η κρίση έρχεται τώρα από το ΕΝΑ σημείο που την ξέρει.
  //
  // Και η μέρα είναι της Αθήνας, όπως σε κάθε άλλη κρίση προθεσμίας: με το
  // ρολόι του περιηγητή, ένας χρήστης σε άλλη ζώνη έβλεπε το πρόγραμμα ανοιχτό
  // ή κλειστό μία μέρα λάθος.
  const status = spitiMouStatus(today)
  const closedLine = spitiMouClosedLine(today)
  const deadline = new Date(SPITI_MOU.contractDeadline + 'T23:59:59')
  // Η αντίστροφη μέτρηση διαβάζει το ρολόι ΜΙΑ φορά, στην προσάρτηση: αλλιώς
  // κάθε απόδοση δίνει άλλη τιμή και ο διακομιστής διαφωνεί με τον περιηγητή.
  const [nowMs] = useState(() => Date.now())
  const daysLeft = Math.ceil((deadline.getTime() - nowMs) / 86400000)
  const deadlineStr = fd(deadline)

  // ══ ΚΛΕΙΣΤΟ ΠΡΟΓΡΑΜΜΑ, ΜΙΑ ΓΡΑΜΜΗ ════════════════════════════════════════
  // Το πάνελ έγραφε σήμα «Έκλεισε» και αμέσως κάτω μέσο επιτόκιο με το μισό
  // δάνειο χωρίς τόκο, «Δόση με Σπίτι μου ΙΙ» και «Εξοικονόμηση τον μήνα»: το
  // σήμα έλεγε ένα πράγμα και τα τρία μεγαλύτερα νούμερα της κάρτας το αντίθετο.
  // Όσο δεν δέχεται αιτήσεις, δεν δείχνεται κανένα όφελος.
  //
  // ΚΑΙ ΤΟ ΙΙΙ ΑΠΟ ΚΑΤΩ. Ως τις 22/12/2026 η κάρτα έγραφε «ανακοίνωση, όχι ΦΕΚ»
  // και τρία όρια της ανακοίνωσης της ΕΑΤ. Με την ΚΥΑ 214590 ΕΞ 2026 τα κριτήρια
  // ελέγχονται με τα στοιχεία του υπολογιστή, ένα-ένα, με το άρθρο τους, από την
  // `spitiMou3Check`. Καμία δόση ακόμη: τα επιτόκια των τραπεζών του
  // προγράμματος δεν έχουν δημοσιευτεί και οι αιτήσεις δεν έχουν ανοίξει.
  // Το εισόδημα του υπολογιστή είναι μηνιαίο επί δώδεκα, όχι το φορολογητέο
  // της δήλωσης: γράφεται «ενδεικτικά».
  // Το φορολογητέο της δήλωσης, αν το γράψει ο χρήστης, αντικαθιστά το
  // «μηνιαίο επί δώδεκα»: η εφαρμογή δεν κρατά το εκκαθαριστικό στο δάνειο.
  const taxable = parseAmount(taxableText)
  const s3Income = taxable !== null && taxable >= 0 ? taxable : incomeAnnual
  const s3Indicative = !(taxable !== null && taxable >= 0)
  const s3 = spitiMou3Check({
    household: marital ?? 'single', children: childCount ?? 0, income: s3Income,
    propertyValue: propertyValue > 0 ? propertyValue : undefined, amount: amount > 0 ? amount : undefined,
    sqm: sqm && sqm > 0 ? sqm : undefined, builtYear: yearBuilt && yearBuilt > 0 ? yearBuilt : undefined,
    years: years > 0 ? years : undefined, firstHome: true,
  }, today)
  const s3Status = spitiMou3ProgramStatus(today)
  const s3Crit: Crit[] = s3.checks.map(c => ({ label: c.label, status: c.state, ref: c.ref,
    detail: c.id === 'income' && c.state !== 'unknown' && s3Indicative ? `${c.detail}, ενδεικτικά` : c.detail }))
  const s3Verdict = s3.criteriaMet === false
    ? 'Με αυτά τα στοιχεία κάποιο κριτήριο δεν πληρούται.'
    : s3.criteriaMet === true
    ? 'Με αυτά τα στοιχεία πληρούνται τα κριτήρια της ΚΥΑ.'
    : 'Όσα συμπληρώθηκαν πληρούν τα κριτήρια· τα υπόλοιπα τα ελέγχει η τράπεζα.'
  if (closedLine) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontFamily: FONT }}>
        <p style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', lineHeight: 1.55, fontWeight: 500, textWrap: 'pretty' }}>{closedLine}</p>
        <section aria-labelledby="spiti3-card-title" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.card, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10, boxShadow: 'var(--elev-1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <p id="spiti3-card-title" style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em', margin: 0 }}>{SPITI_MOU_3.name}</p>
            <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, padding: '2px 8px', borderRadius: T.radius.chip, color: 'var(--accent)', background: 'color-mix(in srgb, var(--accent) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)' }}>{`ΦΕΚ ${SPITI_MOU_3_KYA.fek}`}</span>
            <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--text-tertiary)' }}>{s3Status.badge}</span>
          </div>
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0, textWrap: 'pretty' }}>{spitiMou3Line()}</p>
          <p style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--text-primary)', margin: '4px 0 0' }}>{s3Verdict}</p>
          <CritGrid crit={s3Crit} />
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 6 }}>
            <label htmlFor={taxableId} style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)', fontWeight: 500 }}>Φορολογητέο εισόδημα της δήλωσης</label>
            <input id={taxableId} inputMode="decimal" value={taxableText} onChange={e => setTaxableText(e.target.value)} placeholder="π.χ. 24.000"
              aria-describedby={`${taxableId}-h`}
              style={{ width: 140, minHeight: 44, padding: '0 12px', borderRadius: T.radius.inner, border: '1px solid var(--border-default)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: 'var(--fs-base)', fontVariantNumeric: 'tabular-nums' }} />
            <span id={`${taxableId}-h`} style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', flexBasis: '100%' }}>
              {s3Indicative ? 'Η ΚΥΑ μετρά το ετήσιο φορολογητέο της δήλωσης· ως τότε ο έλεγχος παίρνει το μηνιαίο επί δώδεκα, ενδεικτικά.' : 'Ο έλεγχος παίρνει το φορολογητέο της δήλωσης.'}
            </span>
          </div>
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-primary)', lineHeight: 1.55, margin: 0, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', textWrap: 'pretty' }}>{spitiMou3InterestLine()}</p>
          <a href={SPITI_3_GUIDE} style={{ alignSelf: 'flex-start', fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--accent)', textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>
            Οι όροι του {SPITI_MOU_3.name}, άρθρο προς άρθρο
          </a>
        </section>
      </div>
    )
  }


  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Hero: μπλεντ επιτόκιο + δόση + εξοικονόμηση */}
      <div onMouseEnter={() => setHi(true)} onMouseLeave={() => setHi(false)} onTouchStart={() => setHi(true)} onTouchEnd={() => setHi(false)}
        style={{ position: 'relative', background: 'var(--bg-surface)', border: `1px solid ${hi ? 'var(--border-default)' : 'var(--border-subtle)'}`, borderLeft: '3px solid var(--accent)', borderRadius: T.radius.card, padding: '18px 20px', transition: 'border-color 0.15s, box-shadow 0.15s', boxShadow: hi ? 'var(--elev-2)' : 'var(--elev-1)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            {/* Όσο δεν δέχεται αιτήσεις, το «Πιθανώς επιλέξιμο» είναι υπόσχεση
                που δεν μπορεί να τηρηθεί, όσο σωστά κι αν βγαίνουν τα κριτήρια. */}
            <span style={{ fontSize: 'var(--fs-xs)', padding: '3px 9px', borderRadius: T.radius.pill, background: (hardFail || !status.acceptsApplications) ? 'var(--bg-elevated)' : 'var(--accent)', color: (hardFail || !status.acceptsApplications) ? 'var(--text-secondary)' : 'var(--accent-text)', fontWeight: 700, fontFamily: FONT }}>{!status.acceptsApplications ? status.badge : hardFail ? 'Δεν πληρούνται κριτήρια' : 'Πιθανώς επιλέξιμο'}</span>
            <p style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', marginTop: 8, lineHeight: 1.5, fontFamily: FONT }}>
              Το {fpRate(Math.round(elig.interestFreeShare * 100))} του δανείου είναι <strong style={{ color: 'var(--text-primary)' }}>άτοκο</strong> (Ταμείο Ανάκαμψης) και το {fpRate(100 - Math.round(elig.interestFreeShare * 100))} με το επιτόκιο της τράπεζας{elig.rateSubsidyShare > 0 ? `, με επιπλέον ${fpRate(Math.round(elig.rateSubsidyShare * 100))} επιδότηση επιτοκίου για πολύτεκνους` : ''}.
            </p>
          </div>
          <div style={{ textAlign: 'right' as const, flexShrink: 0 }}>
            <p style={{ fontSize: 28, fontWeight: 700, color: hi ? 'var(--accent)' : 'var(--text-primary)', fontFamily: FONT, fontVariantNumeric: 'tabular-nums', lineHeight: 1, letterSpacing: '-0.02em', transition: 'color 0.15s' }}>{fmtPct(pay.blendedRatePct)}</p>
            <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 4, fontFamily: FONT }}>μέσο πραγματικό επιτόκιο</p>
          </div>
        </div>
      </div>

      {/* KPI: δόση vs κανονική + εξοικονόμηση */}
      {/* ΤΡΙΑ ΠΛΑΚΙΔΙΑ ΘΕΛΟΥΝ ΤΡΕΙΣ ΣΤΗΛΕΣ Η ΜΙΑ, ΠΟΤΕ ΔΥΟ. Το `auto-fit` με
          ελάχιστο 150 έδινε ΟΣΕΣ χωρούσαν: σε κάθε τηλέφωνο από 360 ως 440
          χωρούσαν ακριβώς δύο, οπότε η σειρά έσπαγε 2+1 με την «Εξοικονόμηση
          τον μήνα» μόνη της σε δεύτερη γραμμή — το πιο σημαντικό νούμερο του
          πάνελ, ξεκρέμαστο. Το `fixedCols` δηλώνει το ΠΛΗΘΟΣ και πέφτει μόνο σε
          διαιρέτη του: για τα τρία, σε ένα. */}
      <div {...fixedCols(3, 10, 'stretch')}>
        {[
          { k: 'Δόση με Σπίτι μου ΙΙ', v: fmtEur(pay.monthly), s: 'τον μήνα' },
          { k: 'Κανονική δόση', v: fmtEur(normalMonthly), s: `με ${fmtPct(bankRatePct)}` },
          { k: 'Εξοικονόμηση τον μήνα', v: fmtEur(saveMonthly), s: `${fmtEur(saveTotal)} συνολικά` },
        ].map(t => (
          <div key={t.k} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.card, padding: 16 }}>
            <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', fontFamily: FONT }}>{t.k}</p>
            <p style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1, marginTop: 8, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums', fontFamily: FONT }}>{t.v}</p>
            <p style={{ fontSize: 'var(--fs-xs)', marginTop: 4, color: 'var(--text-tertiary)', fontFamily: FONT }}>{t.s}</p>
          </div>
        ))}
      </div>

      {/* Κατανομή 50/50 */}
      <div>
        <Bar height={12} track="var(--bg-elevated)" style={{ border: '1px solid var(--border-subtle)' }}
          parts={[{ pct: elig.interestFreeShare * 100, title: 'Άτοκο σκέλος' }]} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', fontFamily: FONT }}>{fpRate(Math.round(elig.interestFreeShare * 100))} άτοκο · {fmtEur(amount * elig.interestFreeShare)}</span>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', fontFamily: FONT }}>{fpRate(100 - Math.round(elig.interestFreeShare * 100))} τραπεζικό · {fmtEur(amount - amount * elig.interestFreeShare)}</span>
        </div>
      </div>

      {/* Κριτήρια ένα-ένα */}
      <div>
        <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-secondary)', fontFamily: FONT, marginBottom: 8 }}>Κριτήρια ένταξης</p>
        <CritGrid crit={crit} />
      </div>

      {/* Συμμετέχουσες τράπεζες */}
      {ranked.length > 0 && (
        <div>
          <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-secondary)', fontFamily: FONT, marginBottom: 8 }}>Συμμετέχουσες τράπεζες, κατά συνολικό κόστος</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ranked.map((r, i) => (
              <div key={r.bankId} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', background: 'var(--bg-surface)', border: `1px solid ${i === 0 ? 'var(--border-accent)' : 'var(--border-subtle)'}`, borderRadius: 10 }}>
                <span style={{ width: 22, height: 22, flexShrink: 0, borderRadius: T.radius.pill, background: i === 0 ? 'var(--accent-dim)' : 'var(--bg-elevated)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--fs-xs)', fontWeight: 700, color: i === 0 ? 'var(--accent)' : 'var(--text-tertiary)', fontFamily: FONT }}>{i + 1}</span>
                <span style={{ flex: 1, minWidth: 0, fontSize: 'var(--fs-base)', fontWeight: 500, color: 'var(--text-primary)', fontFamily: FONT, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.bankName}</span>
                <span style={{ textAlign: 'right' as const, flexShrink: 0 }}>
                  <span style={{ display: 'block', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text-primary)', fontFamily: FONT, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{fmtEur(r.monthlyPayment)}</span>
                  <span style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: FONT, marginTop: 2 }}>τον μήνα · {fmtPct(r.effectiveRatePct)}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Προθεσμία + προειδοποίηση μίας τράπεζας */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 15px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderLeft: `3px solid ${daysLeft > 0 && daysLeft <= 60 ? 'var(--accent)' : 'var(--border-default)'}`, borderRadius: 10, flexWrap: 'wrap' }}>
        {/* Ο αριθμός των ημερών μπαίνει ΜΟΝΟ όταν αφορά τον αναγνώστη. Μεγάλο
            νούμερο δίπλα σε κλειστό πρόγραμμα διαβάζεται ως «προλαβαίνεις». */}
        {status.acceptsApplications && daysLeft > 0 ? (
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: daysLeft <= 60 ? 'var(--accent)' : 'var(--text-primary)', fontFamily: FONT, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{daysLeft}</span>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: FONT }}>ημέρες ως τη λήξη σύναψης συμβολαίων</span>
          </span>
        ) : (
          <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text-secondary)', fontFamily: FONT, fontWeight: 500, lineHeight: 1.55 }}>{status.note || 'Η προθεσμία σύναψης συμβολαίων έχει παρέλθει'}</span>
        )}
        {status.acceptsApplications && <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: FONT, marginLeft: 'auto' }}>Προθεσμία {deadlineStr}</span>}
      </div>
      <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', lineHeight: 1.6, fontFamily: FONT }}>
        Επιτρέπεται αίτηση σε <strong style={{ color: 'var(--text-secondary)' }}>μία μόνο τράπεζα</strong>, οπότε επίλεξε προσεκτικά με βάση το συνολικό κόστος. Τα στοιχεία είναι ενδεικτικά· επιβεβαίωσε την επιλεξιμότητα στην{' '}
        <a href="https://www.gov.gr/ipiresies/periousia-kai-phorologia/akinhta/elegkhos-epile3imotetas-programmatos-spiti-mou-ii" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 500 }}>επίσημη πύλη</a>.
        {onOpenCalculator && <> Συμπλήρωσε ηλικία, εισόδημα και στοιχεία ακινήτου στον <LinkBtn onClick={onOpenCalculator}>Υπολογιστή</LinkBtn> για ακριβέστερο έλεγχο.</>}
      </p>
    </div>
  )
}
