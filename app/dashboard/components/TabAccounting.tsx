'use client'
import AmountInput from '@/app/dashboard/components/AmountInput';
import { useRef, useState } from 'react'
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { collectionModeReason } from '@/lib/tax/rentCollectionMode';
import { T, Btn, IconBtn, Segmented, LinkBtn, Skeleton, SkeletonKPIs, InfoBanner, Disclosure, RowButton, Modal, fe, fn } from '@/components/Theme'
import { Paper } from '@/components/Paper';
import { TT } from '@/components/tokens'
import { hy } from '@/components/Hyphen'
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu'
import { ChevronDown, ChevronLeft, ChevronRight, Download, ArrowUpRight } from 'lucide-react'
import { InfoHint } from './InfoHint'
import BankImport from './BankImport'
import E2ReconcileCard from './E2ReconcileCard'
import { Landmark, Lock, Unlock } from 'lucide-react'
import { art15ZeroChildren, rentalBracketsForYear, RENTAL_TAX_BRACKETS_2026, bracketsLabelForYear, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT, BUSINESS_INCOME_BRACKETS_2026, NEW_PROFESSIONAL_BRACKETS_2026, CORPORATE_TAX_RATE_2026, advanceTaxRate, ADVANCE_TAX_RATE_COMPANY, DIVIDEND_WITHHOLDING_RATE, STR_INDIVIDUAL_MAX_PROPERTIES } from '@/lib/billing/greekTax'
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/accounting/statement'
import { NEW_PROFESSIONAL_GROSS_CAP, SOLE_YEARS, soleMinIncome, type SoleYears } from '@/lib/accounting/businessScale'
import { CustomSelect } from './UIComponents'
import { FEATURE_MIN_PLAN, hasFeature, isTabPurchasable, planAtLeast, requiredPlanForTab } from '@/lib/billing/entitlements'
import { PLANS } from '@/lib/billing/plans'
import EnfiaPanel from './EnfiaPanel';
import AccountantDossier from './AccountantDossier'
import { RentStrip } from './accounting/RentStrip'
import { downloadE2 } from './e2Download'
import { MONTHS_SHORT } from '@/lib/core/months'
import { useYearFile } from './YearReadyCard'
import { useYearReady } from './YearReadyMeter'
import type { ReadyItem } from '@/lib/accounting/yearReady'
import { readyDocsOf } from '@/lib/accounting/yearReadyInputs'
import { ACCOUNTANT_COPY_LABEL } from './accountantSend'
import { UNCOLLECTED_RENT_RULE as UNCOLLECTED_RULE } from '@/lib/accounting/dossier'
import { statusLabel, type StatusRow } from '@/lib/property/status'
// Το λογιστικό πρόσημο: τυπογραφικό μείον, όχι ενωτικό και ποτέ «−0,00€».
import { feSigned, feWhole, fpRate, grDateOf } from '@/lib/core/format'
import { AppAsOfNote } from './AppAsOfNote'
import { taxLimitAsOf } from '@/lib/facts/taxLimits'
import { incomeEntry, type IncomeEntry } from '@/lib/property/visibility'
import { useAppEn } from '@/lib/i18n/appEn'
import { printAccountingReport, downloadOfficialAccountingReport, type ReconLite } from './accountingReport'
import ReportBuilder from './ReportBuilder'
import JournalExport from './JournalExport'
import OwnerSplit from './OwnerSplit'
import RentAdjustmentModal from './RentAdjustmentModal'
import { AADE_CALENDAR_URL } from '@/lib/tax/greekTaxCalendar'
import { Printer, ShieldCheck } from 'lucide-react'
import { notifyError } from '@/components/Toast';
import { failed, MSG } from '@/lib/core/dbError';
import {
  eur, pct, athensYear, STATUS_META, toneStyle, statusInk, ACC_WORDS,
} from './accounting/model'
import { card, cardTitle, Fold, Check, Kpi } from './accounting/Bits'
import { useAccounting, type AccountingProps } from './accounting/useAccounting'
import { usePropertyRentTax } from './usePropertyRentTax'
import { navLabel } from '@/lib/nav/labels'
import { TAX_BASIS_LABELS, rentTaxBasisLabel } from '@/lib/facts/labels'
import { STR_BUSINESS_LABELS } from '@/lib/facts/strBusiness'
import { isIndividualTaxpayer } from '@/lib/accounting/taxProfile'
import {
  TaxScaleCard, ConsolidationCard, AdvisoryCard, ChangesCard, TransferCostCard, CashFlowFold,
  TrialBalanceFold,
} from './accounting/AdvancedTools'
import { PLATFORM_FEE_CATEGORY } from '@/lib/tax/shortTermTax'
import { STAY_CHANNEL_LABELS } from '@/lib/clients/clients'

// «ΠΡΟΜΗΘΕΙΑ ΑΛΛΟ» (αξιολόγηση 2, Μ15). Η κίνηση βγαίνει από το lib/tax/shortTermTax
// (`Προμήθεια ${κανάλι}`), προστατευμένη διαδρομή. Για το κανάλι «Άλλο» η οθόνη
// γράφει το όνομα της κατηγορίας, χωρίς να αλλάζει η πηγή ή το αρχείο του λογιστή.
const OTHER_CHANNEL_FEE = `Προμήθεια ${STAY_CHANNEL_LABELS.other}`
const moveLabel = (description: string): string => description === OTHER_CHANNEL_FEE ? PLATFORM_FEE_CATEGORY : description

// ── ΔΥΟ ΚΑΤΑΣΤΑΣΕΙΣ ΤΗΣ ΟΘΟΝΗΣ, ΩΣ ΔΙΚΑ ΤΟΥΣ ΚΟΜΜΑΤΙΑ (φάση 5) ───────────────
// Η ανάγνωση που απέτυχε και η άδεια χρονιά. Χωριστά ώστε το τεστ δύο γλωσσών
// (app/dashboard/appLocale.test.ts) να τα αποδίδει χωρίς βάση· η εικόνα και τα
// ελληνικά είναι τα ίδια με πριν, ως το byte.

/** Τα οικονομικά δεδομένα δεν διαβάστηκαν: η οθόνη το λέει πριν από κάθε εξαγωγή. */
export function AccountingReadFailed({ onRetry }: { onRetry: () => void }) {
  const E = useAppEn('accounting')?.screen
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
      <div role="alert" style={{ borderTop: '1px solid var(--hairline)', padding: '16px 0' }}>
        <p style={{ fontSize:14, fontWeight:600, color:'var(--text-primary)', fontFamily:T.font.sans, margin:0 }}>
          {E ? E.readFailed : 'Τα οικονομικά δεδομένα δεν διαβάστηκαν'}
        </p>
        <p style={{ fontSize: 'var(--fs-base)', lineHeight:1.6, color:'var(--text-secondary)', fontFamily:T.font.sans, margin:'6px 0 0' }}>
          {E ? E.readFailedBody : <>Τα έσοδα, οι δαπάνες και οι διαμονές δεν φορτώθηκαν. Μην εξαγάγεις Ε2,
          βεβαίωση ενοικίου ή φάκελο λογιστή πριν φορτωθούν: θα έβγαιναν με
          μηδενικά. Τα δεδομένα σου δεν έχουν χαθεί.</>}
        </p>
        <div style={{ marginTop:12 }}>
          <Btn variant="secondary" onClick={onRetry}>{E ? E.retry : 'Δοκίμασε ξανά'}</Btn>
        </div>
      </div>
    </div>
  )
}

/** Η άδεια χρονιά: ένας τίτλος και η κίνηση που έχει νόημα για αυτό το ακίνητο. */
export function AccountingStart({ year, income, onIncome, onExpense }: {
  year: number
  /** Το έσοδο της κατάστασης (`incomeEntry`), ή `null` όπου δεν υπάρχει. */
  income: IncomeEntry | null
  onIncome: () => void
  onExpense: () => void
}) {
  const E = useAppEn('accounting')?.screen
  return (
    <div style={{ ...card, padding:'26px 24px' }}>
      {/* ΧΩΡΙΣ ΕΙΚΟΝΙΔΙΟ (16/12/2026). Το κουτάκι του εγγράφου, στην επίπεδη όψη
          της καρτέλας, έχανε το περίγραμμά του και έμενε μια γραμμή πάνω από
          ένα σχέδιο, ενώ έσπρωχνε τίτλο και κουμπί μακριά από την ακμή όλων
          των άλλων καρτών. Τίτλος και κουμπί ξεκινούν πλέον από την ίδια ακμή. */}
      <div>
        <div>
          {/* ΕΝΑΣ ΤΙΤΛΟΣ ΚΑΙ ΜΙΑ ΚΙΝΗΣΗ (αξιολόγηση «πιο απλό»). Η εξήγηση και οι
              τρεις κουκκίδες («Έσοδα και πρόβλεψη φόρου» κ.λπ.) πήγαν πίσω από
              το ⓘ: τις διαβάζει όποιος ρωτά, όχι κάθε φορά. */}
          <p style={{ fontSize:16, fontWeight:700, color:'var(--text-primary)', margin:0, fontFamily: T.font.sans, letterSpacing:'0.1px', textWrapStyle:'balance' }}>{E ? E.start(year) : <>Ξεκίνα τη λογιστική σου για&nbsp;το&nbsp;{year}</>}<InfoHint label={E ? E.startHintLabel : 'Τι θα βγει'}>{E
            ? (income ? E.startHintIncome(E.income[income.tab]?.[1] ?? income.noun) : E.startHint)
            : income
            ? `Καταχώρησε ${income.noun} και δαπάνες. Από αυτά βγαίνουν ο φόρος, το ταμειακό υπόλοιπο και οι αναφορές για τον λογιστή.`
            : 'Καταχώρησε τις δαπάνες του ακινήτου. Από αυτά βγαίνουν το ταμειακό υπόλοιπο και οι αναφορές για τον λογιστή.'}</InfoHint></p>
          <div className="act-row" style={{ display:'flex', alignItems:'center', gap:10, margin:'18px 0 0', flexWrap:'wrap' }}>
            {/* ═══ ΤΟ ΚΟΥΜΠΙ ΠΗΓΑΙΝΕ ΣΕ ΚΑΡΤΕΛΑ ΠΟΥ ΔΕΝ ΥΠΑΡΧΕΙ ═══════════
                Το κύριο κουμπί έλεγε πάντα «Καταχώρηση ενοικίου» και καλούσε
                `onNavigate('tenant')`. Ομως ο Ενοικιαστής είναι ορατός ΜΟΝΟ
                σε μακροχρόνια μίσθωση: σε βραχυχρόνια, κενό, ιδιοχρησία,
                ανακαίνιση, προς πώληση και νομική εκκρεμότητα κρύβεται με
                γραμμένο λόγο. Η Λογιστική όμως φαίνεται και στις επτά.
                Το `navSafe` της σελίδας ρίχνει σιωπηλά στην Επισκόπηση
                όποιον ζητήσει αόρατη καρτέλα, άρα σε έξι στις επτά
                καταστάσεις το κύριο, μπλε κουμπί της κενής οθόνης πετούσε
                τον χρήστη αλλού χωρίς λέξη εξήγησης.

                Τώρα η κενή οθόνη προτείνει ό,τι ΥΠΑΡΧΕΙ για αυτό το ακίνητο:
                ενοίκιο στη μακροχρόνια, διαμονή στη βραχυχρόνια· όπου
                δεν υπάρχει έσοδο, κύρια ενέργεια γίνεται το έξοδο — που
                είναι και η μόνη καρτέλα ορατή σε κάθε κατάσταση. */}
            {/* ΕΝΑ ΚΥΡΙΟ (guard-screen-budget): το έσοδο όπου υπάρχει, αλλιώς η δαπάνη. */}
            <Btn variant="primary" onClick={income ? onIncome : onExpense}>{income ? (E && E.income[income.tab] ? E.income[income.tab][0] : income.label) : E ? E.newExpense : 'Νέα δαπάνη'}</Btn>
            {/* Το έξοδο γίνεται κύρια ενέργεια μόνο όταν δεν υπάρχει έσοδο δίπλα του. */}
            {/* Ανοίγει τη φόρμα και όχι μόνο την καρτέλα· λέγεται όπως το
                κουμπί των Δαπανών. */}
            {income && <Btn variant="secondary" onClick={onExpense}>{E ? E.newExpense : 'Νέα δαπάνη'}</Btn>}
          </div>
        </div>
      </div>
    </div>
  )
}

const KPI_TAXES = (year: number) => `Φόροι και τέλη ${year}`

const SOLE_YEARS_LABEL: Record<SoleYears, string> = { first3: '1ο έως 3ο έτος', fourth: '4ο έτος', fifth: '5ο έτος', later: '6ο έτος και μετά' }

export default function TabAccounting({ propertyId, userId, profileType='individual', legalForm='individual', plan='free', status='rent_long', onNavigate, onAddExpense, onEditProperty, onOpenProperty, reloadKey }: AccountingProps & {
  /** Ανοίγει άλλο ακίνητο σε καρτέλα: τα βήματα του «Έτοιμη για τον λογιστή» αφορούν όλο το χαρτοφυλάκιο. */
  onOpenProperty?: (propertyId: string, tab: string) => void
  /** Ανοίγει τη φόρμα νέας δαπάνης στις Δαπάνες, όχι μόνο την καρτέλα. */
  onAddExpense?: () => void
  /** Ανοίγει τον οδηγό του ακινήτου στο ΑΦΜ του ιδιοκτήτη, από όπου το ζητούν οι κάρτες. */
  onEditProperty?: (propertyId: string) => void
}) {
  const {
    supabase, branding, reportBuilderOpen, setReportBuilderOpen, journalOpen, setJournalOpen,
    splitOpen, setSplitOpen, adjustOpen, setAdjustOpen, genOfficial, setGenOfficial,
    genOfficialCert, loading, readFailed, year, setYear, mode, elpForm, setElp, elp, age, ekfa,
    firstYears, soleYears, updateSoleYears, distribution, setDistribution, claimedUncollected,
    setClaimedUncollected, rentsBankOverride, setRentsBankOverride, xferSide, setXferSide,
    xferPrice, setXferPrice, xferFirstHome, setXferFirstHome, xferAgent, setXferAgent, openAdvisory,
    xferMarried, setXferMarried, xferChildren, setXferChildren,
    xferResidence, setXferResidence, xferArt42, setXferArt42, xferDate, setXferDate, children, updateChildren,
    setOpenAdvisory, advisoryOpen, setAdvisoryOpen, changesOpen, setChangesOpen,
    ledgerOpen, setLedgerOpen, consolOpen, setConsolOpen, balanceOpen, setBalanceOpen,
    openChange, setOpenChange, advisoryRef, changesRef, showBankImport, setShowBankImport,
    setRefreshKey, hoverBracket, setHoverBracket, taxHot, setTaxHot, xferOpen, setXferOpen,
    cashOpen, setCashOpen, canJournal, journalPlanName, canAccountantPortal, canBankImport,
    canPortfolioReport, canOwnerSplit, advancedOpen, setAdvancedOpen, acctCopied, setAcctCopied,
    acctBusy, acctLink, acctRevoked, acctUntil, updateAge, updateEkfa, rent, stays, prop, allRent,
    allStays, isShort, regime, ownPct, isCoOwned, enfiaLoading, enfiaNow, enfia, enfiaSource,
    enfiaEstimated, enfiaState, enfiaBlock, rentAccruedYear, collection, bankMatters, rentsBank,
    expensesYear, billsYear, expensesTotal, deductibleTotal, loanInterestYear, businessMode,
    inventoryDepr, grossIncome, uncollectedRent, consolidation, myTaxShare, portfolio, strIncomeBusiness, minNetIncome,
    taxRows, statement, advisory, relevantChanges, xferEffectivePrice, xfer, provMonth, provision,
    cash, book, recentLedger, trial, jTotals, recon, rs, maxCash, dossierProps, dossier,
    doubleEntry, dossierExport, closing, lockErr, closingErr, printCertificate,
    officialRentCertificate, drift, lockYear, unlockYear, shareWithAccountant, revokeAccountantLink,
    exportBundle, strNotice, strNoticeSeen, setStrNoticeSeen,
  } = useAccounting({ propertyId, userId, profileType, legalForm, plan, status, onNavigate, reloadKey })
  // Ο ΦΟΡΟΣ ΤΗΣ ΕΠΙΣΚΟΠΗΣΗΣ, ΑΠΟ ΤΗΝ ΙΔΙΑ ΣΥΝΑΡΤΗΣΗ (έλεγχος 18/11/2026). Η
  // Λογιστική φορολογεί τα ενοίκια που καταχωρήθηκαν· η Επισκόπηση όλη τη
  // χρονιά. Για ακίνητο με μίσθωση και καμία δόση ακόμη η μία έγραφε φόρο και η
  // άλλη 0,00€ χωρίς εξήγηση. Ο αριθμός της Επισκόπησης γράφεται εδώ με τη βάση
  // του, από την `propertyRentTax` μέσω του `usePropertyRentTax`, όχι ξανά.
  const rentTaxYear = usePropertyRentTax(propertyId, userId, profileType, isIndividualTaxpayer(profileType, legalForm), reloadKey)
  // Τα αγγλικά της κεφαλίδας, των μενού και του συνδέσμου λογιστή, ή `null` στα
  // ελληνικά. Οι αναφορές PDF και τα αρχεία μένουν ελληνικά· το λέει το μενού.
  const E = useAppEn('accounting')?.screen
  const X = useAppEn('accounting')?.tax
  const SB = X ? X.strBusiness : STR_BUSINESS_LABELS
  const X0 = useAppEn('accounting')
  // Η κλίμακα της χρονιάς στα αγγλικά, από τα ίδια κλιμάκια με το ελληνικό `bracketsLabelForYear`.
  const scaleEn = (y: number) => { const b = rentalBracketsForYear(y); return X ? X.scale(b === RENTAL_TAX_BRACKETS_2026, b.map(r => fn(r.rate*100)).join('/')) : '' }
  // Ο υπολογισμός ΕΝΦΙΑ ανοίγει σε φύλλο από μία γραμμή (αξιολόγηση «πιο απλό»).
  const [enfiaOpen, setEnfiaOpen] = useState(false)

  // Το σκαλί της εξόδου: ο χρήστης πήρε κάτι που δίνεται σε τρίτον. Μετριέται
  // ΠΟΙΟ είδος αναφοράς, όχι το περιεχόμενό της.
  function printReport(){
    void track(supabase, PRODUCT_EVENTS.report_generated, { kind: 'accounting' });
    const reconLite:ReconLite[] = recon.map(r=>{ const m=STATUS_META[r.status]; return { label:r.expected.label||'', paid:r.paidAmount, expected:r.expected.amount, statusLabel:m.label, statusColor:statusInk(r.status) } })
    printAccountingReport({
      propName: prop?.name||'Ακίνητο', address: prop?.address??undefined, year, regimeLabel,
      statement, provision, reconciliation: reconLite,
      expectedTotal: rs.expectedTotal, collectedTotal: rs.collectedTotal, outstanding: rs.outstanding,
      enfiaEstimated,
      ownerName: dossierExport.ownerName, ownershipPct: ownPct, branding,
    })
  }

  async function officialReport(){
    void track(supabase, PRODUCT_EVENTS.report_generated, { kind: 'official' });
    if(genOfficial) return
    const reconLite:ReconLite[] = recon.map(r=>{ const m=STATUS_META[r.status]; return { label:r.expected.label||'', paid:r.paidAmount, expected:r.expected.amount, statusLabel:m.label, statusColor:statusInk(r.status) } })
    setGenOfficial(true)
    try {
      await downloadOfficialAccountingReport({
        propName: prop?.name||'Ακίνητο', address: prop?.address??undefined, year, regimeLabel,
        statement, provision, reconciliation: reconLite,
        expectedTotal: rs.expectedTotal, collectedTotal: rs.collectedTotal, outstanding: rs.outstanding,
        enfiaEstimated,
        ownerName: dossierExport.ownerName, ownershipPct: ownPct, branding,
      }, { supabase, userId })
    } catch { notifyError(failed(MSG.pdf)) }
    finally { setGenOfficial(false) }
  }

  // Ξέρουμε το σχήμα της οθόνης (σειρά μετρικών + πίνακας λογιστικής), οπότε
  // δείχνουμε το σχήμα αντί για κυκλικό δείκτη: η διάταξη δεν «πηδά» όταν
  // φτάσουν τα δεδομένα.
  // Και ο ΕΝΦΙΑ: χωρίς αυτόν η Κατάσταση θα ζωγράφιζε πρώτα την εκτίμηση και
  // μετά το περσινό ποσό, δηλαδή λάθος πρόβλεψη για ένα καρέ.
  // Ο ίδιος υπολογισμός με την αρχική (lib/accounting/yearReadyInputs.ts).
  const readyDocs = readyDocsOf(dossier, dossierProps)
  // ── ΕΝΑ «⋯» ΣΤΗΝ ΟΘΟΝΗ (σχεδιασμός «χρήματα», 12/2026) ───────────────────
  // Ο φάκελος είχε δικό του «⋯» και η κάρτα του Ε2 δικό της «Κατέβασε Ε2».
  // Τώρα όλα ζουν στο «⋯» της κεφαλίδας· οι κάρτες δίνουν εδώ τις ενέργειές τους.
  // Ο πίνακας της συμφωνίας ενοικίων κλειστός· η λωρίδα λέει την εικόνα.
  const [reconDetails, setReconDetails] = useState(false)
  const bookRef = useRef<(() => void) | null>(null)
  // ΕΝΑΣ ΜΕΤΡΗΤΗΣ (06/12/2026): ο ίδιος με την αρχική, μέσα στην κεφαλή του
  // φακέλου. Το αρχείο της χρονιάς πάει στο «⋯» του φακέλου. Πριν από κάθε
  // πρόωρη επιστροφή: είναι hooks.
  const yearReadyState = useYearReady({ userId, year, properties: dossierProps, rent: allRent, docs: readyDocs, business: profileType === 'professional' })
  const yearFile = useYearFile({ userId, year, book, ownerName: dossierExport.ownerName, propName: dossierExport.propName, ready: yearReadyState.ready })
  if(loading || enfiaLoading) return (<><SkeletonKPIs n={1} /><Skeleton h={280} r={14} /></>)

  // Η ΕΤΙΚΕΤΑ ΛΕΕΙ ΤΗΝ ΚΑΤΑΣΤΑΣΗ, ΟΧΙ ΤΟ ΚΑΘΕΣΤΩΣ. Το `regime` είναι
  // μακροχρόνιο για κάθε ακίνητο που δεν είναι βραχυχρόνιο, οπότε ένα κενό
  // ακίνητο έβγαινε «Μακροχρόνια μίσθωση» και στο PDF του λογιστή.
  const regimeLabel = businessMode ? 'Επιχείρηση (ΕΛΠ)' : statusLabel(prop as StatusRow)
  // Έχει το έτος πραγματική κίνηση; Αν όχι, αντί για τοίχο από «0€» δείχνουμε μια
  // ήρεμη, καθοδηγητική αφετηρία (τι θα ξεκλειδώσει μόλις μπουν δεδομένα).
  const hasActivity = grossIncome>0 || expensesTotal>0 || rentAccruedYear>0 || book.length>0
  // ── «ΤΟ ΒΓΑΖΟΥΜΕ ΗΔΗ» ΘΕΛΕΙ ΔΕΔΟΜΕΝΑ ΑΠΟ ΤΑ ΟΠΟΙΑ ΝΑ ΒΓΕΙ ────────────────
  // Ο φάκελος μετρούσε κάθε γραμμή που φτιάχνει η εφαρμογή ως έτοιμη· σε
  // άδεια χρονιά έγραφε «Τα 4 από τα 14 τα βγάζουμε ήδη από τα δεδομένα σου»
  // ακριβώς πάνω από το «Ξεκίνα τη λογιστική σου». Κάθε γραμμή μετρά πλέον
  // μόνο όταν υπάρχει αυτό από το οποίο βγαίνει, στο χαρτοφυλάκιο της χρονιάς.
  const yearKey = String(year)
  const rentThisYear = allRent.some(r=>r.period_year===year) || rent.some(r=>r.period_year===year)
  const staysThisYear = allStays.some(st=>String(st.check_in||'').slice(0,4)===yearKey) || stays.some(st=>String(st.check_in||'').slice(0,4)===yearKey)
  const costsThisYear = expensesYear.length>0 || billsYear.length>0
  // Ο κανόνας «έτοιμο όταν υπάρχουν τα δεδομένα» ζει στο lib/facts/completeness
  // (`appItemReady`)· εδώ μόνο του δίνουμε τι έχει η χρήση.
  const yearData = { rent: rentThisYear, stays: staysThisYear, costs: costsThisYear }

  // Κάθε βήμα οδηγεί στη διόρθωσή του: στο ίδιο ακίνητο με την καρτέλα, σε
  // άλλο ακίνητο αφού ανοίξει εκείνο.
  const fixReady = (i: ReadyItem) => {
    const go = (tab: string) => (i.propertyId && i.propertyId !== propertyId && onOpenProperty ? onOpenProperty(i.propertyId, tab) : onNavigate?.(tab))
    if (i.fix === 'rent') go('tenant')
    else if (i.fix === 'expenses') onNavigate?.('finances')
    else if (i.fix === 'mydata') onNavigate?.('settings')
    else if (i.fix === 'property' && i.propertyId) onEditProperty?.(i.propertyId)
    else document.getElementById('acd-dossier')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Πού γράφεται το έσοδο αυτού του ακινήτου, από τη ΜΙΑ πηγή που ξέρει και την
  // ορατότητα των καρτελών. Δοκιμή τα σταυρώνει: ό,τι προτείνεται εδώ είναι
  // ορατό· όπου δεν υπάρχει έσοδο δεν προτείνεται καρτέλα εσόδου.
  // Ο ιδιώτης δεν φτάνει τους «Επισκέπτες» με κανένα πακέτο του: εκεί η
  // πρόταση δείχνει τη «Βραχυχρόνια», που τη φτάνει.
  const income = incomeEntry(status, {
    guestsReachable: isTabPurchasable(profileType, 'clients') || planAtLeast(plan, requiredPlanForTab('clients')),
  })

  // ── ΤΑ ΚΟΥΜΠΙΑ ΠΟΥ ΦΕΥΓΟΥΝ ΠΡΟΣ ΤΟΝ ΛΟΓΙΣΤΗ ────────────────────────────
  // Πηγαίνουν μέσα στην κάρτα του φακέλου, γιατί απαντούν την ίδια ερώτηση.
  // Ο φάκελος είναι το κύριο κουμπί και μένει εκεί· εδώ είναι όσα δεν είναι ο
  // φάκελος: το σκέτο Excel (για όποιον θέλει μόνο τα νούμερα), η ζωντανή πύλη
  // και το ημερολόγιο άρθρων όπου υπάρχει.
  // ΣΕ ΕΝΑ «ΠΕΡΙΣΣΟΤΕΡΑ» (14/11/2026). Ηταν τρία κουμπιά με περίγραμμα σε τρία
  // πλάτη, στοιβαγμένα στο κινητό κάτω από το κύριο. Η εξήγηση που ζούσε στο
  // `title` του περιτυλίγματος (αόρατη στο κινητό) γίνεται η περιγραφή της
  // γραμμής του μενού, ορατή παντού. Το κλείδωμα του πακέτου λέγεται εκεί.
  const lockIcon = <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
  const accountantMore: ActionMenuItem[] = [
    { key:'excel', label:E ? E.excel[0] : 'Κατέβασε μόνο το Excel', icon:<Download size={14}/>, onClick:exportBundle,
      description:E ? E.excel[1] : 'Κινήσεις και κατάσταση αποτελεσμάτων σε ένα αρχείο. Περιέχεται ήδη στο βιβλίο εργασίας ακινήτου.' },
    // Ο ΣΥΝΔΕΣΜΟΣ ΒΓΗΚΕ ΑΠΟ ΤΟ «⋯» (17/11/2026): είναι πια το ορατό κουμπί
    // «Στείλε στον λογιστή σου» δίπλα στον φάκελο (`accountantSend` πιο κάτω).
    // ΤΟ ΚΛΕΙΔΩΜΕΝΟ ΦΑΙΝΕΤΑΙ ΕΚΕΙ ΠΟΥ ΠΑΤΙΕΤΑΙ: το λουκέτο στη θέση του
    // εικονιδίου, το πάτημα πηγαίνει στα πακέτα. Μόνο σε όποιον κρατά
    // διπλογραφικά βιβλία, δηλαδή σε όποιον το ημερολόγιο άρθρων χρησιμεύει.
    ...(doubleEntry ? [{ key:'journal', label:E ? E.journal : 'Ημερολόγιο άρθρων',
      onClick:()=>{ if(!canJournal){ onNavigate?.('settings'); return } setJournalOpen(true) },
      icon: canJournal
        ? <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16v16H4z"/><path d="M4 10h16M10 4v16"/></svg>
        : lockIcon,
      description: E ? (canJournal ? E.journalOn : E.journalLocked(FEATURE_MIN_PLAN.accounting_journal)) : canJournal
        ? 'Ημερολόγιο άρθρων και εξαγωγή CSV (γενικό, QuickBooks, Xero).'
        : `Το ημερολόγιο άρθρων και το ισοζύγιο διπλογραφικής περιλαμβάνονται από το πακέτο «${journalPlanName}» και πάνω.` }] : []),
  ]
  // Χωρίς πακέτο το πάτημα πηγαίνει στις Ρυθμίσεις (shareWithAccountant), όπως
  // έκανε και η γραμμή του μενού που αντικαθιστά.
  // «ΣΥΝΔΕΣΜΟΣ» ΚΑΙ ΟΧΙ «ΣΤΕΙΛΕ» (αξιολόγηση 2, Υ5). Δίπλα του το πακέτο ανά ΑΦΜ
  // έχει το δικό του «Στείλε», που στέλνει αρχείο. Αυτό εδώ δίνει πρόσβαση
  // ανάγνωσης: δύο διαφορετικές πράξεις, δύο διαφορετικές λέξεις.
  const accountantSend = { label: acctLink ? (E ? E.linkReady : 'Ο σύνδεσμος είναι έτοιμος') : E ? E.send : ACCOUNTANT_COPY_LABEL, onClick: shareWithAccountant, busy: acctBusy,
    title: E ? (canAccountantPortal ? E.sendTitle : E.sendLocked(FEATURE_MIN_PLAN.e2_export)) : canAccountantPortal ? 'Σύνδεσμος χωρίς κωδικούς και χωρίς email, μόνο για ανάγνωση. Καλύπτει όλα τα ακίνητα.' : `Περιλαμβάνεται από το πακέτο «${PLANS[FEATURE_MIN_PLAN.e2_export].name}» και πάνω, όπως και η εξαγωγή Ε2.` }
  const accountantActions = acctLink ? (
    <>
      {acctLink && (
        // ═══ Η ΚΑΡΤΑ ΤΟΥ ΣΥΝΔΕΣΜΟΥ, ΣΕ ΤΡΕΙΣ ΣΕΙΡΕΣ (02/11/2026) ═══════════════
        // ΤΙ ΦΩΤΟΓΡΑΦΗΘΗΚΕ ΣΕ IPHONE. Ηταν μία γραμμή με τύλιγμα και η στοίβα
        // του `.acd-actions` την έκανε στήλη: το εικονίδιο μόνο του σε δική του
        // σειρά πάνω από τη διεύθυνση, το «Άνοιγμα πύλης» αριστερά μέσα σε
        // κουμπί όλου του πλάτους και το «Ανάκληση» να κρέμεται δίπλα σε
        // παράγραφο τριών σειρών.
        //
        // ΤΩΡΑ: εικονίδιο και διεύθυνση στην ίδια σειρά, οι δύο ενέργειες ίσες
        // από κάτω, η εμβέλεια σε όλο το πλάτος και η ανάκληση στο τέλος της,
        // ως καθαρό κουμπί-κείμενο. Στον υπολογιστή χωράνε σε δύο σειρές. Οι
        // κανόνες ζουν στην `.acct-link` του globals.css.
        <div className="acct-link">
          <div className="acct-link-url">
            <span className="acct-link-icon" aria-hidden="true">
              <svg aria-hidden="true" width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>
            </span>
            <input aria-label={E ? E.linkLabel : 'Σύνδεσμος λογιστή'} readOnly value={acctLink} onFocus={e=>e.currentTarget.select()} style={{ flex:1, minWidth:0, border:'none', background:'transparent', color:'var(--text-secondary)', fontSize:12, fontFamily: T.font.sans, outline:'none', textOverflow:'ellipsis' }} />
          </div>
          <div className="acct-link-actions">
            {/* ΜΕΝΕΙ ΧΕΙΡΟΠΟΙΗΤΟ: κάθεται σε σειρά με το «Άνοιγμα πύλης» των T.h.sm
                και το minHeight T.h.md του Btn θα ψήλωνε μόνο αυτό, σπάζοντας τη
                στοίχιση της γραμμής. */}
            <button onClick={async ()=>{ try{ await navigator.clipboard.writeText(acctLink); setAcctCopied(true); setTimeout(()=>setAcctCopied(false),2000) }catch{ notifyError(E ? E.copyFailed : 'Ο σύνδεσμος δεν αντιγράφηκε. Ο φυλλομετρητής δεν έδωσε πρόσβαση στο πρόχειρο.') } }} style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', height:T.h.sm, padding:'0 12px', borderRadius:T.radius.pill, border:'1px solid var(--border-default)', background:'var(--bg-surface)', color:acctCopied?'var(--positive)':'var(--text-secondary)', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily: T.font.sans, whiteSpace:'nowrap' }}>{E ? (acctCopied ? E.copied : E.copy) : acctCopied?'Αντιγράφηκε':'Αντιγραφή'}</button>
            <a href={acctLink} target="_blank" rel="noreferrer" style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', gap: 4, height:T.h.sm, padding:'0 13px', borderRadius:T.radius.pill, background:'var(--accent)', color:'var(--accent-text)', fontSize:12, fontWeight:600, textDecoration:'none', fontFamily: T.font.sans, whiteSpace:'nowrap' }}>{E ? E.openPortal : 'Άνοιγμα πύλης'}<ArrowUpRight size={13}/></a>
          </div>
          <div className="acct-link-foot">
            {/* Η ΕΜΒΕΛΕΙΑ ΛΕΓΕΤΑΙ ΕΚΕΙ ΠΟΥ ΠΑΙΡΝΕΤΑΙ Η ΑΠΟΦΑΣΗ. Ο πίνακας
                accountant_links δεν έχει στήλη ακινήτου: ο σύνδεσμος είναι ΑΝΑ
                ΧΡΗΣΤΗ και ο RPC επιστρέφει κάθε ακίνητο του κατόχου, με
                διεύθυνση, ΑΤΑΚ και μίσθωμα. Το κουμπί όμως ζει μέσα στην καρτέλα
                ΕΝΟΣ ακινήτου, οπότε η φυσική ανάγνωση ήταν «μοιράζομαι αυτό
                εδώ». Η μόνη ένδειξη ήταν σε tooltip που δεν ανοίγει σε κινητό.
                Το «όλα» τονίζεται με βάρος, όχι με κεφαλαία: μέσα σε πρόταση τα
                κεφαλαία διαβάζονται ως φωνή. */}
            <span className="acct-link-meta" style={{ color:acctRevoked?'var(--positive)':'var(--text-tertiary)' }}>{acctRevoked?(E ? E.revoked : 'Ο παλιός σύνδεσμος ακυρώθηκε και ο λογιστής βγήκε.'):E ? <>{E.scope[0]}<strong style={{ fontWeight:600, color:'var(--text-secondary)' }}>{E.scope[1]}</strong>{E.scope[2]}{acctUntil ? E.until(acctUntil.replace(/^\D+/, '')) : ''}</> : <>Πρόσβαση μόνο για ανάγνωση, σε <strong style={{ fontWeight:600, color:'var(--text-secondary)' }}>όλα</strong> τα ακίνητά σου, όχι μόνο σε αυτό.{acctUntil?` Ισχύει ${acctUntil}.`:''}</>}</span>
            {/* LinkBtn και όχι Btn ghost: η ενέργεια είναι κείμενο χωρίς κουτί.
                Ο τόνος `danger` λέει ότι η ανάκληση σβήνει τον σύνδεσμο. */}
            <LinkBtn tone="danger" className="acct-link-revoke" onClick={revokeAccountantLink} disabled={acctBusy} title={E ? E.revokeTitle : 'Ακυρώνει τον τρέχοντα σύνδεσμο και δημιουργεί καινούριο· ο παλιός παύει αμέσως να λειτουργεί και όποιος λογιστής τον είχε ήδη ανοίξει χάνει την πρόσβαση'}>{E ? E.revoke : 'Ανάκληση'}</LinkBtn>
          </div>
        </div>
      )}
    </>
  ) : null

  // ══ ΟΤΑΝ Η ΑΝΑΓΝΩΣΗ ΑΠΕΤΥΧΕ, Η ΟΘΟΝΗ ΔΕΝ ΠΑΡΙΣΤΑΝΕΙ ΤΗΝ ΠΛΗΡΗ ═══════════
  // Το προηγούμενο σφάλμα αυτής της οθόνης, γραμμένο στα σχόλιά της, ήταν
  // «μηδέν έσοδα, μηδέν φόρος, μηδέν πρόβλεψη — σε PDF με αριθμό εγγράφου και
  // κωδικό QR επαλήθευσης». Ο δρόμος προς εκείνο το PDF περνούσε από τρεις
  // αναγνώσεις που γυρίζουν άδεια λίστα και όταν αποτύχουν.
  //
  // Δεν κρύβεται η οθόνη: ο ιδιοκτήτης μπορεί να θέλει να δει ό,τι φόρτωσε.
  // Λέγεται όμως, πάνω από όλα, ότι η εικόνα ΔΕΝ είναι πλήρης — πριν πατήσει
  // «Φάκελος λογιστή».
  if(readFailed) return <AccountingReadFailed onRetry={()=>setRefreshKey(k=>k+1)} />

  return (
    <Paper flatCards className="acc-paper">
      {/* Κεφαλίδα: τίτλος, διακόπτης όψης και έτος */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, flexWrap:'wrap' }}>
        <div style={{ minWidth:0 }}>
          {/* `h1` ΚΑΙ ΟΧΙ `h2`: ΕΙΝΑΙ Ο ΤΙΤΛΟΣ ΤΗΣ ΟΘΟΝΗΣ. Ως `h2` άφηνε την
              ιεραρχία χωρίς κορυφή και η πλοήγηση ανά επικεφαλίδα ξεκινούσε από
              το δεύτερο επίπεδο. Η εμφάνιση δεν αλλάζει: ίδιο μέγεθος, ίδιο
              βάρος, ίδια απόσταση — αλλάζει μόνο τι ακούει ο αναγνώστης οθόνης. */}
          <h1 className="page-title" style={{ ...TT.display, margin:0 }}>{E ? E.title : 'Λογιστική'}</h1>
          {/* Η ΚΑΤΑΣΤΑΣΗ ΦΑΙΝΕΤΑΙ ΗΔΗ ΣΤΗ ΜΠΑΡΑ (αξιολόγηση 2, Χ1): ο υπότιτλος λέει μόνο τι έχει η οθόνη. */}
          {/* ΧΩΡΙΣ ΥΠΟΤΙΤΛΟ (αξιολόγηση «πιο απλό», 29/11/2026). «Έσοδα, φόρος και
              καθαρό αποτέλεσμα.» έλεγε ό,τι λένε οι αριθμοί από κάτω. Η επιχείρηση
              λέγεται μόνο όταν ισχύει, ως σήμα δίπλα στον διακόπτη. */}
          {/* ══════════════════════════════════════════════════════════════
              Ο ΣΥΝΙΔΙΟΚΤΗΤΗΣ ΠΡΕΠΕΙ ΝΑ ΞΕΡΕΙ ΤΙ ΚΟΙΤΑΖΕΙ

              Τα ποσά κόβονται πλέον στο μερίδιό του — αλλά ένας αριθμός που
              άλλαξε σιωπηλά είναι δεύτερη έκπληξη μετά την πρώτη. Η γραμμή
              λέει ΤΙ βλέπει και ΓΙΑΤΙ, ώστε να μπορεί να το διασταυρώσει με
              το μισθωτήριο και με τα αδέρφια του.

              Δεν εμφανίζεται σε πλήρη ιδιοκτησία: εκεί δεν λέει τίποτα.
              ══════════════════════════════════════════════════════════════ */}
          {isCoOwned && (
            <p style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', margin:'6px 0 0', fontFamily: T.font.sans }}>
              {E ? E.coOwned(fpRate(ownPct)) : <>Συνιδιοκτησία {fpRate(ownPct)}</>}<InfoHint label={E ? E.coOwnedLabel : 'Συνιδιοκτησία'}>{E ? E.coOwnedHint : 'Κάθε ποσό εδώ είναι το ΔΙΚΟ μερίδιο, όχι το σύνολο του ακινήτου. Οι δαπάνες που δήλωσες μοιρασμένες κρατούν το δικό τους ποσοστό.'}</InfoHint>
            </p>
          )}
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
          {/* ΜΙΑ ΕΡΩΤΗΣΗ, ΟΧΙ ΔΥΟ. Δίπλα σε αυτή ζούσε δεύτερη, «Ατομική ή
              νομικό πρόσωπο», που είναι η νομική μορφή: δηλώθηκε στην υποδοχή
              και δεν ξαναρωτιέται. Αυτή εδώ είναι διαφορετικό ερώτημα και δεν
              συμπεραίνεται: αν το ΑΚΙΝΗΤΟ ανήκει στην επιχείρηση. Το ενοίκιο
              φυσικού προσώπου φορολογείται με το άρθρο 40, ακόμη κι όταν ο
              ιδιοκτήτης έχει επιχείρηση για κάτι άλλο. */}
          {mode==='professional'&&(
            <Segmented label={E ? E.taxation : 'Φορολόγηση'} value={elp} onChange={setElp}
              options={[
                {value:'personal',label:E ? E.personal : 'Ενοίκια ιδιώτη',title:E ? E.personalTitle(fpRate(PRESUMPTIVE_DEDUCTION_RATE*100)) : `Άρθρο 40: δική του κλίμακα, με τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE*100)}`},
                {value:'business',label:E ? E.business : 'Μέσω επιχείρησης',title:E ? E.businessTitle : 'Άρθρο 15 ή εταιρικός συντελεστής, όταν το ακίνητο ανήκει στην επιχείρηση'},
              ]}/>
          )}
          {/* «Επίσημη» έλεγε ότι το έγγραφο το εκδίδει αρχή. Το PDF φέρει αριθμό
              εγγράφου και QR για να ελέγξει ο λογιστής ότι δεν άλλαξε· αυτό
              λέει και το όνομά του. Η αναπροσαρμογή ενοικίου εμφανίζεται μόνο
              όπου υπάρχει μισθωτής να ειδοποιηθεί. */}
          {/* ΕΝΑ «⋯» ΓΙΑ ΟΛΑ (αξιολόγηση «πιο απλό»): ήταν πλάκα με εικονίδιο,
              τρεις λέξεις και βέλος, η πιο φαρδιά ενέργεια της κεφαλίδας για
              πράξεις που γίνονται μία φορά τον χρόνο. */}
          <div style={{ display:'flex', alignItems:'center', gap:4 }}>
            <IconBtn label={E ? E.prevYear : 'Προηγούμενο έτος'} onClick={()=>setYear(y=>y-1)}><ChevronLeft size={17}/></IconBtn>
            <span style={{ fontSize:16, fontWeight:700, color:'var(--text-primary)', fontFamily: T.font.sans, minWidth:60, textAlign:'center', fontVariantNumeric:'tabular-nums' }}>{year}</span>
            <IconBtn label={E ? E.nextYear : 'Επόμενο έτος'} onClick={()=>setYear(y=>y+1)}><ChevronRight size={17}/></IconBtn>
          </div>
          {/* ΤΟ «⋯» ΣΤΗΝ ΑΚΡΗ (16/12/2026): ενέργειες στη δεξιά άκρη, το έτος δίπλα
              στον τίτλο που ορίζει. Στο τηλέφωνο το «⋯» δεν κάθεται πια στη μέση. */}
          <ActionMenu iconOnly label={E ? E.more : 'Περισσότερα'} title={E ? E.moreTitle : 'Αναφορές και ενέργειες'} align="right" items={[
            { key:'book', label:E ? E.bookItem[0] : ACC_WORDS.book[0], description:E ? E.bookItem[1] : ACC_WORDS.book[1], icon:<Download size={16}/>, onClick:()=>{ if (bookRef.current) bookRef.current(); else void exportBundle() } },
            ...(yearFile ? [yearFile] : []),
            ...accountantMore,
            { key:'e2', label:E ? E.e2Item[0] : ACC_WORDS.e2[0], description:E ? E.e2Item[1] : ACC_WORDS.e2[1], icon:<Download size={16}/>, onClick:()=>{ if (hasFeature({ plan }, 'e2_export')) void downloadE2(year, X0?.e2); else onNavigate?.('settings') } },
            { key:'print', label:E ? E.print[0] : 'Κατέβασε λογιστική αναφορά', description:E ? E.print[1] : 'Σύνοψη εσόδων, φόρου και καθαρού σε PDF, έτοιμη για τον λογιστή', icon:<Printer size={16}/>, onClick:printReport },
            { key:'official', label:E ? E.official[0] : 'Κατέβασε αναφορά με επαλήθευση', description:E ? E.official[1] : 'PDF με αριθμό εγγράφου και QR για να ελέγξει ο λογιστής ότι δεν άλλαξε', icon:<ShieldCheck size={16}/>, onClick:officialReport, busy:genOfficial },
            ...(status==='rent_long' ? [
              { key:'adjust', label:E ? E.adjust[0] : 'Αναπροσαρμογή ενοικίου', description:E ? E.adjust[1] : 'Νόμιμη ειδοποίηση προς τον μισθωτή, με ηλεκτρονική υπογραφή', icon:<svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>, onClick:()=>setAdjustOpen(true) },
            ] : []),
            ...(canPortfolioReport ? [
              { key:'builder', label:E ? E.builder[0] : 'Σύνθεση αναφοράς', description:E ? E.builder[1] : 'Προσαρμοσμένη αναφορά για όλο το χαρτοφυλάκιο', icon:<svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>, onClick:()=>setReportBuilderOpen(true) },
            ] : []),
            ...(canBankImport ? [
              { key:'bank', label:E ? E.bank[0] : 'Εισαγωγή από τράπεζα', description:E ? E.bank[1] : 'Ανέβασε κίνηση λογαριασμού και αντιστοίχισε αυτόματα τις εισπράξεις', icon:<Landmark size={16}/>, onClick:()=>setShowBankImport(true) },
            ] : []),
            ...(canOwnerSplit ? [
              { key:'split', label:E ? E.split[0] : 'Κατανομή σε ιδιοκτήτες', description:E ? E.split[1] : 'Καθαρό ανά συνιδιοκτήτη, με διαχειριστική αμοιβή', icon:<svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>, onClick:()=>setSplitOpen(true) },
            ] : []),
          ]}/>
        </div>
      </div>

      {/* Αφετηρία — όταν δεν υπάρχει καμία κίνηση για το έτος. Πρώτη, πριν από
          τον φάκελο: είναι η μόνη ενέργεια που έχει νόημα σε άδεια χρονιά. */}
      {!hasActivity && <AccountingStart year={year} income={income}
        onIncome={()=>income && onNavigate?.(income.tab)} onExpense={()=>onAddExpense ? onAddExpense() : onNavigate?.('finances')} />}

      {/* Ο ΦΑΚΕΛΟΣ, ΜΠΡΟΣΤΑ ΑΠΟ ΟΛΑ. Είναι η ερώτηση που έχει ο ιδιοκτήτης πριν
          από κάθε άλλη — «τι πρέπει να πάω στον λογιστή και τι μου λείπει;» —
          και μαζί του, στην ΙΔΙΑ κάρτα, ό,τι άλλο φεύγει προς τον λογιστή. */}
      {/* ΧΩΡΙΣ ΚΙΝΗΣΗ, Ο ΦΑΚΕΛΟΣ ΜΑΖΕΥΕΙ ΣΤΗΝ ΚΑΡΤΑ ΤΟΥ. Η αφετηρία καθόταν κάτω
          από 1.700 εικονοστοιχεία καταλόγου: ο χρήστης που δεν έχει γράψει
          ακόμη τίποτα έβλεπε πρώτα τι θα ζητήσει ο λογιστής και μετά πώς να
          ξεκινήσει. Τώρα ξεκινά από το «ξεκίνα» και ο κατάλογος ανοίγει με ένα
          πάτημα. */}
      {/* «ΕΤΟΙΜΗ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ» (lib/accounting/yearReady.ts): μία γραμμή πάνω
          από τον φάκελο. Τα δικαιολογητικά τα μετρά ο ίδιος μετρητής με τον
          φάκελο (lib/facts/completeness): μόνο όσα είναι δουλειά του ιδιοκτήτη
          και σταματούν τη δήλωση. */}
      <div id="acd-dossier">
      <AccountantDossier userId={userId} onEditProperty={onEditProperty} state={dossier} year={year} properties={dossierProps} exportSource={dossierExport} actions={accountantActions} more={[]} bookRef={bookRef} send={accountantSend} meter={hasActivity ? { r: yearReadyState, onFix: fixReady } : undefined} canShareLink={canAccountantPortal}
        compact={!hasActivity} yearData={yearData} />
      </div>

      {/* ══ ΠΡΩΤΑ ΟΣΑ ΘΕΛΟΥΝ ΚΑΤΙ ΑΠΟ ΣΕΝΑ, ΜΕΤΑ ΟΣΑ ΣΕ ΕΝΗΜΕΡΩΝΟΥΝ ═════════════
          Feedback χρήστη (23/11/2026): «χάος· κάποιες ενότητες ανοιχτές, κάποιες
          κλειστές, κάποιες περιγραφικές, κάποιες θέλουν ενέργεια». Ο έλεγχος
          του Ε2 ζητά ενέργεια (ανέβασμα, ΑΤΑΚ) και καθόταν τελευταίος, κάτω από
          κάθε αριθμό. Μπαίνει εδώ, μαζί με τον φάκελο.

          ΕΝΑΣ ΚΑΝΟΝΑΣ ΓΙΑ ΑΝΟΙΧΤΟ ΚΑΙ ΚΛΕΙΣΤΟ, σε όλη την καρτέλα:
            · ό,τι ζητά κάτι από σένα, ανοιχτό («Χρειάζεται από εσένα», Ε2)·
            · ό,τι εξηγεί ή είναι εργαλείο, κλειστό («Πριν τον στείλεις», «Από τι
              βγαίνει αυτή η λίστα», «Το κάνει ο λογιστής», «Προχωρημένα»)·
            · οι αριθμοί της χρονιάς πάντα ορατοί, χωρίς πάτημα (φόρος,
              κατάσταση αποτελεσμάτων, κινήσεις, ΕΝΦΙΑ): ο λογιστής τους θέλει
              και δεν κρύβονται. */}
      <E2ReconcileCard userId={userId} year={year} plan={plan} onUpgrade={()=>onNavigate?.('settings')} onEditProperty={onEditProperty}
        exportInMenu onUploaded={()=>{ if (!dossier.have.includes('e2_prefilled')) dossier.toggle('e2_prefilled') }} />

      {/* ΤΟ ΚΑΘΕΣΤΩΣ ΠΡΙΝ ΑΠΟ ΤΟΝ ΑΡΙΘΜΟ. Με περισσότερα βραχυχρόνια από το όριο
          ο φόρος από κάτω δεν είναι αυτός που θα δηλώσει· το λέμε πάνω από το
          ποσό, όχι μέσα σε υποσημείωση. Κλείνει ανά ακίνητο, για όποιον έχει
          ήδη κάνει έναρξη. */}
      {strNotice && !strNoticeSeen && (
        <InfoBanner tone="warning">
          {X ? <><strong>{X.strTitle(strNotice.title.match(/\d+/)?.[0] ?? '')}</strong> {X.strBody(fn(STR_INDIVIDUAL_MAX_PROPERTIES))} </> : <><strong>{strNotice.title}</strong> {strNotice.body} </>}<LinkBtn onClick={()=>setStrNoticeSeen(true)}>{X ? X.strDone : 'Το έχω ήδη τακτοποιήσει'}</LinkBtn>
        </InfoBanner>
      )}

      {hasActivity && (<>
      {/* ═══════════════════════════════════════════════════════════════════
          ΕΝΑΣ ΑΡΙΘΜΟΣ ΣΤΗΝ ΚΟΡΥΦΗ· ΕΙΝΑΙ Ο ΜΟΝΟΣ ΠΟΥ ΔΕΝ ΛΕΕΙ Η ΚΑΤΑΣΤΑΣΗ

          ΗΤΑΝ ΔΥΟ ΠΛΑΚΙΔΙΑ ΜΕ ΔΥΟ ΔΙΑΦΟΡΕΤΙΚΕΣ ΜΟΝΑΔΕΣ ΧΡΟΝΟΥ, ΔΙΠΛΑ ΔΙΠΛΑ,
          ΙΔΙΟ ΜΕΓΕΘΟΣ. «Καθαρό ταμείο · 2026» και «Πρόβλεψη φόρου · μήνα». Ο
          χρήστης έβαζε το μάτι του σε δύο αριθμούς που ΔΕΝ συγκρίνονται· ο
          δεύτερος γύριζε στο έτος μέσα στη δική του υποσημείωση («σύνολο … τον
          χρόνο»). Ηταν η πρώτη εικόνα της οθόνης.

          ΚΑΙ ΤΟ ΠΡΩΤΟ ΗΤΑΝ ΗΔΗ ΓΡΑΜΜΕΝΟ ΤΕΣΣΕΡΑ ΕΚΑΤΟΣΤΑ ΠΙΟ ΚΑΤΩ. Το
          `statement.netCash` είναι η ΤΕΛΕΥΤΑΙΑ γραμμή της Κατάστασης
          Αποτελεσμάτων, «Ταμειακό υπόλοιπο», με δική της γραμμή από πάνω, δικό
          της βάρος και δικό της τόνο. Το ίδιο νούμερο, δύο φορές, σε μια ανάσα.
          Το σχόλιο του `Kpi` κατέγραφε ήδη ότι ΤΡΙΑ πλακίδια είχαν φύγει για
          ακριβώς αυτόν τον λόγο· αυτό είχε μείνει πίσω.

          ΜΕΝΕΙ Ο ΦΟΡΟΣ, ΓΙΑΤΙ ΕΙΝΑΙ ΤΟ ΜΟΝΟ ΑΘΡΟΙΣΜΑ ΠΟΥ ΔΕΝ ΥΠΑΡΧΕΙ ΑΛΛΟΥ.
          Το `annualTaxTotal` είναι φόρος εισοδήματος συν φόρος μερισμάτων συν
          φόροι και τέλη ακινήτου. Η Κατάσταση τα δείχνει ως ΞΕΧΩΡΙΣΤΕΣ γραμμές
          και δεν τα αθροίζει ποτέ: κανείς δεν σου λέει «τόσα θα δώσεις φέτος».
          Και είναι το μόνο νούμερο της οθόνης που κοιτάζει ΜΠΡΟΣΤΑ.

          Ο ΜΗΝΑΣ ΓΙΝΕΤΑΙ ΑΝΑΓΝΩΣΗ ΤΟΥ ΕΤΟΥΣ, ΟΧΙ ΑΝΤΑΓΩΝΙΣΤΗΣ ΤΟΥ. Δεν είναι
          δεύτερο μέγεθος, είναι ο ίδιος αριθμός διά δώδεκα. Πάει στη γραμμή
          υποστήριξης, όπου ανήκει κάθε παράγωγη ανάγνωση. Για το ΤΡΕΧΟΝ έτος
          όμως φεύγει: εκεί το μηνιαίο ποσό το λέει το «Πώς βγαίνει ο φόρος»
          (ως τον Δεκέμβριο) και δύο διαφορετικά «τον μήνα» στην ίδια οθόνη
          δεν λένε στον χρήστη πόσα να βάλει στην άκρη.
          ═══════════════════════════════════════════════════════════════════ */}
      {/* Η ΕΤΙΚΕΤΑ ΛΕΕΙ ΤΙ ΑΘΡΟΙΖΕΙ. Έγραφε «Πρόβλεψη φόρου» πάνω σε φόρο
          εισοδήματος ΣΥΝ ΕΝΦΙΑ ΣΥΝ ΤΑΚΚ, ενώ ο φάκελος του λογιστή στην ίδια
          σελίδα λέει για το ΤΑΚΚ ότι δεν είναι έσοδο του ιδιοκτήτη. Το σύνολο
          μένει (δεν το γράφει κανείς άλλος), με όνομα που το περιγράφει και με
          τον φόρο εισοδήματος ξεχωριστά στη γραμμή από κάτω. */}
      {/* ΤΙ ΔΕΝ ΜΕΤΡΑ Ο ΦΟΡΟΣ ΤΗΣ ΕΠΙΧΕΙΡΗΣΗΣ, ΔΙΠΛΑ ΣΤΟ ΠΟΣΟ (αξιολόγηση λογιστή,
          20/10/2026). Με τον διακόπτη «Ενοίκια ιδιώτη / Μέσω επιχείρησης» ο
          χρήστης βλέπει δύο φόρους και τους συγκρίνει. Ο δεύτερος δεν έχει μέσα
          του εισφορές ΕΦΚΑ, ΦΠΑ, τήρηση βιβλίων και αμοιβή λογιστή: για κανένα
          από αυτά δεν υπάρχει στο αποθετήριο ποσό με επίσημη πηγή, οπότε δεν
          προστίθεται κανένα. Λέγεται ρητά και πρώτο στη σημείωση. Ο αριθμός
          γράφεται ήσυχα (`muted`) ώστε να μη διαβάζεται ως οικονομία. Το
          ελάχιστο τεκμαρτό του άρθρου 28Α ΜΕΤΡΑ ήδη στην ατομική (useAccounting,
          `presumptiveMinIncome`) και λέγεται κι αυτό. */}
      {statement.strBusiness ? (
        // ΚΑΜΙΑ ΚΛΙΜΑΚΑ ΕΝΟΙΚΙΩΝ ΣΤΗΝ ΕΠΙΧΕΙΡΗΜΑΤΙΚΗ ΒΡΑΧΥΧΡΟΝΙΑ (άρθρο 39Α ΚΦΕ): ό,τι
        // ξέρουμε (ΕΝΦΙΑ, τέλη) και δίπλα, ορατό, ότι ο φόρος εισοδήματος λείπει και γιατί.
        <Kpi label={provision.annualTaxTotal>0 ? (X ? X.kpi(true, year) : KPI_TAXES(year)) : SB.tax(year)} value={provision.annualTaxTotal>0 ? eur(provision.annualTaxTotal) : SB.omitted}
          hot={taxHot} onHover={setTaxHot} warn={SB.note({ longTax: statement.incomeTax>0 })} note={`${X ? X.recorded(year) : TAX_BASIS_LABELS.recorded(year)}.`} />
      ) : (
      <Kpi label={X ? X.kpi(provision.propertyTaxes>0, year, businessMode) : provision.propertyTaxes>0 ? (businessMode ? `Φόρος εισοδήματος και τέλη ${year}` : KPI_TAXES(year)) : `Φόρος εισοδήματος ${year}`} value={eur(provision.annualTaxTotal)}
        hot={taxHot} onHover={setTaxHot} muted={businessMode}
        // Η ΕΠΙΦΥΛΑΞΗ ΤΗΣ ΕΠΙΧΕΙΡΗΣΗΣ ΜΕΝΕΙ ΟΡΑΤΗ, ΟΧΙ ΠΙΣΩ ΑΠΟ ΤΟ ⓘ: χωρίς αυτήν ο
        // μικρότερος αριθμός διαβάζεται ως οικονομία (αξιολόγηση λογιστή, 20/10/2026).
        warn={businessMode ? X ? X.notIncluded : 'Δεν περιλαμβάνονται: εισφορές ΕΦΚΑ, ΦΠΑ, τήρηση βιβλίων και αμοιβή λογιστή.' : undefined}
        note={X ? X.kpiNote({ business: businessMode, sole: elpForm==='sole'&&grossIncome>0&&!firstYears, basis: X.recorded(year), propertyTaxes: provision.propertyTaxes>0 ? eur(provision.propertyTaxes) : null, enfiaApart: businessMode && enfia>0, incomeTax: provision.annualTaxTotal-provision.propertyTaxes>0 ? eur(provision.annualTaxTotal-provision.propertyTaxes) : null, monthly: year===athensYear() ? null : eur(provision.monthly), overview: !businessMode && year===athensYear() && rentTaxYear && Math.abs(rentTaxYear.tax-(provision.annualTaxTotal-provision.propertyTaxes))>=0.005 ? X.overviewTax(rentTaxYear.income.basis==='received' ? X.received : X.fullYear(year), eur(rentTaxYear.tax), isCoOwned) : null }) : <>
          {businessMode && <>
            {elpForm==='sole'&&grossIncome>0&&!firstYears ? ' Περιλαμβάνεται το ελάχιστο τεκμαρτό εισόδημα του άρθρου 28Α.' : ''}
            {' Δεν συγκρίνεται με τα ενοίκια ιδιώτη: τη σύγκριση την κάνει ο λογιστής. '}
          </>}
          {`${TAX_BASIS_LABELS.recorded(year)}. `}
          {provision.propertyTaxes>0
            ? (provision.annualTaxTotal-provision.propertyTaxes>0
              ? `Φόρος εισοδήματος ${eur(provision.annualTaxTotal-provision.propertyTaxes)} και ${eur(provision.propertyTaxes)} φόροι και τέλη ακινήτου. `
              : 'Χωρίς φόρο εισοδήματος: όλο το ποσό είναι φόροι και τέλη ακινήτου. ')
            : ''}
          {year===athensYear() ? 'Ενδεικτικά.' : `Ενδεικτικά. Το ένα δωδέκατο είναι ${eur(provision.monthly)} τον μήνα.`}
          {/* Ο ΙΔΙΟΣ ΑΡΙΘΜΟΣ ΔΕΝ ΓΡΑΦΕΤΑΙ ΔΕΥΤΕΡΗ ΦΟΡΑ (αξιολόγηση 2, Μ2). Οταν η
              εκτίμηση όλης της χρονιάς βγαίνει ίδια με τον φόρο εισοδήματος από
              πάνω, η πρόταση έλεγε το ίδιο ποσό δεύτερη φορά. */}
          {!businessMode && year===athensYear() && rentTaxYear && Math.abs(rentTaxYear.tax-(provision.annualTaxTotal-provision.propertyTaxes))>=0.005 && <>
            {' '}<strong style={{ fontWeight:600, color:'var(--text-secondary)' }}>{rentTaxBasisLabel(rentTaxYear.income.basis, year)}: {eur(rentTaxYear.tax)}</strong>
            {` φόρος ενοικίων${isCoOwned ? ' για όλο το ακίνητο' : ''}, ο ίδιος αριθμός με την ${navLabel('overview')}.`}
          </>}
          {/* ΕΝΑΣ ΦΟΡΟΛΟΓΟΥΜΕΝΟΣ, ΓΡΑΜΜΕΝΟ (28.09.2026). Η κλίμακα εφαρμόζεται στο
              σύνολο των ακινήτων του λογαριασμού. Σε λογαριασμό με πολλούς
              πελάτες αυτό δεν είναι ο φόρος κανενός τους· ως τον υπολογισμό ανά
              πελάτη, η παραδοχή λέγεται δίπλα στο νούμερο. */}
          {' Ο φόρος υπολογίζεται για έναν φορολογούμενο.'}
        </>} />
      )}

      {/* Κατάσταση Αποτελεσμάτων + Πρόβλεψη φόρου */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap:16 }}>
        <div className="po-fig-card" style={card}>
          <p style={cardTitle}>{X ? X.statement : 'Κατάσταση αποτελεσμάτων'}</p>
          <div style={{ display:'flex', flexDirection:'column' }}>
            {statement.lines.map((l0)=>{ const l = l0.key==='incomeTax' && dossierProps.length>1 ? { ...l0, key:'incomeTaxShare', label:`${l0.label}${ACC_WORDS.taxShare}` } : l0 /* πολλά ακίνητα: το μερίδιο αυτού */
              const strong = l.kind==='subtotal'||l.kind==='result'
              return (
                <div key={l.key} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 0', borderTop:l.kind==='result'?'1px solid var(--border-subtle)':'none' }}>
                  {/* Η ετικέτα παίρνει το ΙΔΙΟ μέγεθος με το ποσό της ίδιας γραμμής. Ηταν
                      13,5 δίπλα σε ποσό 14: το τελευταίο μέγεθος της εφαρμογής που
                      δεν ανήκε σε καμία κλίμακα· προσπαθούσε να πει «σχεδόν 14».
                      Την έμφαση τη λέει ήδη το βάρος, 600 έναντι 400. */}
                  <span style={{ flex:1, fontSize:strong?14:13, fontFamily: T.font.sans, fontWeight:strong?600:400, color:l.kind==='result'?'var(--text-primary)':'var(--text-secondary)' }}>{X ? X.line(l.key, { business: businessMode, rate: fpRate(PRESUMPTIVE_DEDUCTION_RATE*100), dividend: fpRate(DIVIDEND_WITHHOLDING_RATE*100), enfia: enfiaEstimated ? 'estimate' : enfiaSource==='lastYear' ? 'lastYear' : 'declared', claimed: claimedUncollected, kind: l.kind, strBusiness: statement.strBusiness }) ?? l.label : l.label}</span>
                  <span className="po-fig" data-tone={l.kind==='result'?(l.amount>=0?'accent':'negative'):undefined} data-fact={l.key==='uncollected'?'rent-uncollected':l.key==='notYetDue'?'rent-not-yet-due':undefined} data-fact-value={l.key==='uncollected'||l.key==='notYetDue'?fe(l.amount):undefined} style={{ fontSize:strong?14:13, fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums', fontWeight:strong?700:500 }}>{/* Μηδενικός φόρος γράφεται «0,00€», όχι «−0,00€»: το μείον λέει «αφαιρείται κάτι». */}{feSigned(l.negative && l.amount ? -l.amount : l.amount)}</span>
                </div>
              )
            })}
          </div>
          {/* ── ΟΙ ΔΥΟ ΠΑΡΑΔΟΧΕΣ, ΔΙΠΛΑ ΣΤΙΣ ΓΡΑΜΜΕΣ ΠΟΥ ΑΛΛΑΖΟΥΝ ────────────
              Η τραπεζική είσπραξη ζούσε σε ΔΙΚΗ ΤΗΣ κάρτα, μακριά από την
              «Τεκμαρτή έκπτωση 5%» που ενεργοποιεί ή σβήνει. Ο χρήστης έβλεπε
              έναν διακόπτη χωρίς αποτέλεσμα και ένα αποτέλεσμα χωρίς αιτία,
              με μια ολόκληρη κάρτα ανάμεσά τους. Μια παράμετρος διαβάζεται
              μόνο δίπλα στο νούμερο που κουνάει. */}
          {!businessMode && ((regime==='individual_longterm' && bankMatters) || uncollectedRent>0) && (
            <div style={{ marginTop:12, paddingTop:12, borderTop:'1px solid var(--border-subtle)', display:'flex', flexDirection:'column', gap:10 }}>
              {/* Η ΕΡΩΤΗΣΗ ΔΕΝ ΜΠΑΙΝΕΙ ΟΠΟΥ ΔΕΝ ΑΛΛΑΖΕΙ ΤΙΠΟΤΑ. Για χρήσεις ως το
                  2025 η έκπτωση δινόταν ανεξάρτητα από τον τρόπο είσπραξης: ένα
                  κουτάκι που δεν κουνάει κανένα νούμερο διδάσκει τον χρήστη ότι
                  οι ερωτήσεις μας δεν αλλάζουν τίποτα. */}
              {regime==='individual_longterm' && bankMatters && (
                <div>
                  <div style={{ display:'flex', alignItems:'center', gap: 8, flexWrap:'wrap' }}>
                    <Check checked={rentsBank} onChange={v=>setRentsBankOverride(v===collection.viaBank?null:v)} label={X ? <span style={{ fontSize:12, color:'var(--text-secondary)' }}>{X.viaBank[0]}<strong style={{ color:'var(--text-primary)' }}>{X.viaBank[1]}</strong>{X.viaBank[2]}</span> : <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Τα ενοίκια εισπράττονται <strong style={{ color:'var(--text-primary)' }}>μέσω τράπεζας</strong>.</span>}/>
                    <InfoHint>{X ? X.bankRule(grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT), fpRate(PRESUMPTIVE_DEDUCTION_RATE*100)) : <>Από {grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)} (ν. 5222/2025, άρθρο 210· έναρξη με την απόφαση ΑΑΔΕ Α.1187/2026) τα μισθώματα κατοικίας θα πρέπει να εισπράττονται με τραπεζικό ή ηλεκτρονικό μέσο (κατάθεση, IRIS, έμβασμα). Με μετρητά θα χάνεται η τεκμαρτή έκπτωση {fpRate(PRESUMPTIVE_DEDUCTION_RATE*100)} και θα φορολογείσαι στο 100% του ενοικίου. Για τις χρήσεις 2025-2026 η έκπτωση δίνεται ανεξάρτητα από τον τρόπο είσπραξης.</>}</InfoHint>
                  </div>
                  {/* ΑΠΟ ΠΟΥ ΤΟ ΞΕΡΕΙ. Χωρίς αυτή τη γραμμή, ο χρήστης βλέπει ένα
                      τσεκαρισμένο κουτάκι και δεν έχει λόγο να το ελέγξει — που
                      είναι ακριβώς πώς περνά απαρατήρητος ένας μικρότερος φόρος. */}
                  {/* Οι δύο γραμμές κρέμονται κάτω από την ετικέτα: κουτάκι 17 συν το κενό της σειράς. */}
                  <p style={{ margin:'4px 0 0', paddingLeft: 17 + T.sp.sm, fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight:1.5 }}>
                    {X ? <span lang="el">{collectionModeReason(collection)}</span> : collectionModeReason(collection)}
                    {rentsBankOverride !== null && (X ? X.yourAnswer : ' Το άλλαξες εσύ· μετράει η δική σου απάντηση.')}
                  </p>
                  {!rentsBank && <p style={{ margin:'4px 0 0', paddingLeft: 17 + T.sp.sm, fontSize: 'var(--fs-note)', color:'var(--negative)', fontFamily: T.font.sans }}>{X ? X.cash : 'Χωρίς τραπεζική είσπραξη ο φόρος υπολογίζεται στο 100% των ενοικίων.'}</p>}
                </div>
              )}
              {uncollectedRent>0 && (
                <Check align="start" checked={claimedUncollected} onChange={setClaimedUncollected}
                  hint={X ? X.uncollectedRule : UNCOLLECTED_RULE}
                  label={X ? <span style={{ fontSize:12, color:'var(--text-secondary)' }}>{X.uncollected[0](eur(uncollectedRent))}<strong style={{ color:'var(--text-primary)' }}>{X.uncollected[1]}</strong>{X.uncollected[2]}</span> : <span style={{ fontSize:12, color:'var(--text-secondary)' }}>Τα ανείσπρακτα ({eur(uncollectedRent)}) έχουν <strong style={{ color:'var(--text-primary)' }}>διεκδικηθεί νομικά</strong>, να μη φορολογηθούν φέτος.</span>} />
              )}
            </div>
          )}
        </div>

        {/* ΤΙ ΔΕΝ ΛΕΕΙ ΗΔΗ Ο ΑΡΙΘΜΟΣ ΑΠΟ ΠΑΝΩ. Η κάρτα έλεγε ξανά το ετήσιο
            σύνολο και το φορολογητέο — δύο μεγέθη που κάθονται πλέον κάτω από
            τον ίδιο τους τον τίτλο, στο πλακίδιο του φόρου. Εδώ μένει μόνο ό,τι
            δεν χωρά σε πλακίδιο: από πού βγαίνει, τι μέρος του είναι φόροι
            ακινήτου και τι πληρώνεται πότε. Και η επιφύλαξη, που ήταν
            ΞΕΧΩΡΙΣΤΗ ΚΑΡΤΑ για μία πρόταση, έγινε το υποσέλιδό της. */}
      </div>
        {/* ΚΛΕΙΣΤΟ ΑΝΟΙΓΟΜΕΝΟ (αξιολόγηση «πιο απλό», 29/11/2026). Δύο παράγραφοι,
            δύο γραμμές πηγής και μια επιφύλαξη, ανοιχτά σε κάθε επίσκεψη, για
            μια ερώτηση που κάνει κανείς μία φορά. Τα κείμενα και τα ψηφία δεν
            αλλάζουν: έρχονται από τις ίδιες συναρτήσεις, πίσω από ένα πάτημα. */}
        <div className="po-fig-card" style={{ ...card, display:'flex', flexDirection:'column', paddingTop:8, paddingBottom:8 }}>
          <Disclosure summary={X ? X.how : 'Πώς βγαίνει ο φόρος'}>
          {/* ΠΕΡΑ ΠΕΡΑ, ΟΧΙ ΡΙΓΜΕΝΗ ΔΕΞΙΑ ΑΚΡΗ. Με όλες τις προτάσεις παρούσες η
              εξήγηση βγαίνει 283 χαρακτήρες σε κουτί 510 — δύο στήλες του
              πλέγματος μείον το γέμισμα της κάρτας — δηλαδή τέσσερις γραμμές
              που τελείωναν η καθεμιά αλλού. Η στοίχιση ΜΟΝΗ ΤΗΣ όμως τεντώνει
              τα κενά: μετρημένο σε 195 κενά, διάμεσο 5,5 έναντι φυσικού 4,2.
              Πάνε μαζί — `po-just` στο κουτί που κρατά το κείμενο, `hy()` γύρω
              από το κείμενο. */}
          <p className="po-just" style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', margin:0, fontFamily: T.font.sans, lineHeight:1.6 }}>
            {statement.strBusiness ? SB.note({ longTax: statement.incomeTax>0 }) : X ? X.howText({ business: businessMode, company: elpForm==='company', longTerm: regime==='individual_longterm', corporate: fpRate(CORPORATE_TAX_RATE_2026*100), rate: fpRate(PRESUMPTIVE_DEDUCTION_RATE*100), scale: scaleEn(year), share: myTaxShare!=null&&(consolidation?.count??0)>1, incomeTax: statement.incomeTax>0 ? [eur(statement.incomeTax), eur(statement.taxableIncome), pct(statement.effectiveRate)] : null, perMonth: year===athensYear()&&provision.incomeTaxMonthly>0 ? eur(provision.incomeTaxMonthly) : null, enfia: enfia>0, advance: provision.advanceTax>0 ? [eur(provision.advanceTax), eur(provision.firstYearTotal)] : null }) : hy(<>
            {businessMode
              ? (elpForm==='company' ? <>Σταθερός συντελεστής <strong style={{ color:'var(--text-primary)' }}>{fpRate(CORPORATE_TAX_RATE_2026*100)}</strong> στα καθαρά κέρδη, μετά από εκπιπτόμενα έξοδα, αποσβέσεις και τόκους.</> : <>Κλίμακα άρθρου 15 στα καθαρά κέρδη, μετά από εκπιπτόμενα έξοδα, εισφορές ΕΦΚΑ, αποσβέσεις και τόκους.</>)
              : (regime==='individual_longterm'
                  ? <>Τεκμαρτή έκπτωση {fpRate(PRESUMPTIVE_DEDUCTION_RATE*100)} και προοδευτική {bracketsLabelForYear(year)}{!businessMode&&myTaxShare!=null&&(consolidation?.count??0)>1?<>, στο σύνολο των ενοικίων όπως στο Ε1: ο φόρος εδώ είναι <strong style={{ color:'var(--text-primary)' }}>το μερίδιο αυτού του ακινήτου</strong></>:''}.</>
                  // ΤΟ ΜΕΡΙΔΙΟ ΛΕΓΕΤΑΙ ΚΑΙ ΕΔΩ. Ο φόρος της βραχυχρόνιας είναι κι
                  // αυτός κομμάτι του ενός φόρου στο σύνολο των ενοικίων: χωρίς
                  // τη φράση, όποιος έκανε 15% επί του φορολογητέου έβρισκε άλλο
                  // ποσό και συμπέραινε ότι ο φόρος είναι λάθος. Τα τέλη έφυγαν
                  // από την πρόταση: δεν είναι μέρος αυτού του φόρου.
                  : <>Τεκμαρτή έκπτωση {fpRate(PRESUMPTIVE_DEDUCTION_RATE*100)} και προοδευτική {bracketsLabelForYear(year)} στα μεικτά{myTaxShare!=null&&(consolidation?.count??0)>1?<>, στο σύνολο των ενοικίων όπως στο Ε1: ο φόρος εδώ είναι <strong style={{ color:'var(--text-primary)' }}>το μερίδιο αυτού του ακινήτου</strong></>:''}. Οι πραγματικές δαπάνες δεν εκπίπτουν.</>)}
            {/* Ο «μέσος συντελεστής» του statement.ts είναι φόρος ΠΡΟΣ ΜΕΙΚΤΑ
                (effRate = incomeTax / gross), όχι προς το φορολογητέο. Γραμμένα
                στην ίδια πρόταση, τα δύο μεγέθη διαβάζονταν ως πολλαπλασιασμός
                που δεν βγαίνει: 14,25% επί 11.400 δεν κάνει 1.710. Ο ιδιοκτήτης
                που κάνει τον έλεγχο συμπεραίνει ότι ο φόρος είναι λάθος. */}
            {statement.incomeTax>0?<> Ο φόρος εισοδήματος βγαίνει {eur(statement.incomeTax)} σε φορολογητέο {eur(statement.taxableIncome)}, δηλαδή {pct(statement.effectiveRate)} των μεικτών εσόδων.</>:''}
            {/* ΕΝΑ ΜΗΝΙΑΙΟ ΠΟΣΟ ΓΙΑ ΤΟ ΤΡΕΧΟΝ ΕΤΟΣ: το ένα δωδέκατο. Μοιραζόταν στους
                μήνες που έμεναν, οπότε τον Δεκέμβριο ζητούσε όλο τον φόρο σε έναν
                μήνα, ενώ πληρώνεται μετά τη δήλωση. Ο ΕΝΦΙΑ μένει έξω (βλ. taxProvision). */}
            {year===athensYear()&&provision.incomeTaxMonthly>0?<> Για τον φόρο εισοδήματος, <strong style={{ color:'var(--text-primary)' }}>{eur(provision.incomeTaxMonthly)} τον μήνα</strong>.{enfia>0?' Ο ΕΝΦΙΑ πληρώνεται χωριστά, εφάπαξ ή σε δόσεις ως τον Φεβρουάριο.':''}</>:''}
            {provision.advanceTax>0?<> Συν προκαταβολή {eur(provision.advanceTax)}, που πιστώνεται τον επόμενο χρόνο: σύνολο πρώτου έτους {eur(provision.firstYearTotal)}.</>:''}
            </>)}
          </p>
          {/* Η ΚΛΙΜΑΚΑ ΚΑΙ ΤΟ 5% ΜΕ ΤΟ ΠΟΤΕ ΤΑ ΕΙΔΕ ΑΝΘΡΩΠΟΣ (lib/facts/taxLimits). */}
          <AppAsOfNote fact={taxLimitAsOf(businessMode ? 'business' : 'rent')} />
          <p style={{ fontSize: 'var(--fs-note)', color:'var(--text-tertiary)', margin:0, paddingTop:12, borderTop:'1px solid var(--border-subtle)', fontFamily: T.font.sans, lineHeight:1.55 }}>
            {X ? X.indicative : 'Ενδεικτικά ποσά. Το τελικό ποσό το επιβεβαιώνει ο λογιστής ή το εκκαθαριστικό στο '}<a href={AADE_CALENDAR_URL} target="_blank" rel="noreferrer" style={{ color:'var(--accent)', textDecoration:'none' }}>myAADE</a>.
            <InfoHint>
              {X ? X.info({ business: businessMode, company: elpForm==='company', longTerm: regime==='individual_longterm', corporate: fpRate(CORPORATE_TAX_RATE_2026*100), advanceCompany: fpRate(ADVANCE_TAX_RATE_COMPANY*100), dividend: fpRate(DIVIDEND_WITHHOLDING_RATE*100), soleFrom: fpRate(BUSINESS_INCOME_BRACKETS_2026[0].rate*100), soleTo: fpRate(BUSINESS_INCOME_BRACKETS_2026[BUSINESS_INCOME_BRACKETS_2026.length-1].rate*100), minNet: eur(minNetIncome.amount), minNetYear: minNetIncome.sourceYear!==year ? [minNetIncome.sourceYear, year] : null, advanceSole: fpRate(advanceTaxRate('sole', false, year)*100), rate: fpRate(PRESUMPTIVE_DEDUCTION_RATE*100), strMax: strNotice ? fn(STR_INDIVIDUAL_MAX_PROPERTIES) : null, enfiaEstimate: enfiaEstimated&&provision.propertyTaxes>0 ? [eur(enfia), enfiaNow.estimateFrom==='facts' ? (enfiaNow.estimateBasis==='objective' ? 'objective' : 'market') : 'form'] : null, enfiaLastYear: enfiaSource==='lastYear'&&provision.propertyTaxes>0 ? eur(enfia) : null, enfiaBlock: !!enfiaBlock }) : <>
              {businessMode
                ? (elpForm==='company' ? `Νομικό πρόσωπο: ${fpRate(CORPORATE_TAX_RATE_2026*100)} επί των καθαρών κερδών (μετά από εκπιπτόμενα έξοδα, αποσβέσεις κτιρίου και εξοπλισμού, καθώς και τόκους), συν προκαταβολή φόρου ${fpRate(ADVANCE_TAX_RATE_COMPANY*100)} και ${fpRate(DIVIDEND_WITHHOLDING_RATE*100)} φόρος στη διανομή μερίσματος.` : `Ατομική επιχείρηση: κλίμακα άρθρου 15 (${fpRate(BUSINESS_INCOME_BRACKETS_2026[0].rate*100)} έως ${fpRate(BUSINESS_INCOME_BRACKETS_2026[BUSINESS_INCOME_BRACKETS_2026.length-1].rate*100)}) επί των καθαρών κερδών, μετά από εκπιπτόμενα έξοδα, ΕΦΚΑ, αποσβέσεις και τόκους, με τεκμαρτό ελάχιστο καθαρό εισόδημα ${eur(minNetIncome.amount)}${minNetIncome.sourceYear!==year?` (ποσό ${minNetIncome.sourceYear}: για το ${year} δεν έχει ανακοινωθεί κατώτατος μισθός)`:''} και προκαταβολή φόρου ${fpRate(advanceTaxRate('sole', false, year)*100)}.`)
                : (regime==='individual_longterm' ? `Μακροχρόνια μίσθωση φυσικού προσώπου: το εισόδημα φορολογείται κατά το άρθρο 40, με τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE*100)} για επισκευές και συντήρηση. Οι λοιπές δαπάνες, ο ΕΝΦΙΑ και οι τόκοι δανείου δεν εκπίπτουν.` : `Βραχυχρόνια μίσθωση φυσικού προσώπου: εισόδημα ακινήτων, με τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE*100)} στα μεικτά (άρθρο 39 ΚΦΕ). Οι πραγματικές δαπάνες δεν εκπίπτουν. Επιπλέον το τέλος ανθεκτικότητας ανά διανυκτέρευση και το τέλος παρεπιδημούντων όπου ισχύει.${strNotice?` Με περισσότερα από ${fn(STR_INDIVIDUAL_MAX_PROPERTIES)} ακίνητα σε βραχυχρόνια ισχύουν οι κανόνες του επιχειρηματικού εισοδήματος.`:''}`)}
              {/* Η πρόταση απαριθμούσε ΔΥΟ στοιχεία («αξία και τ.μ.»)
                  ενώ η εκτίμηση διαβάζει πλέον ΤΕΣΣΕΡΑ. Ο ιδιοκτήτης που
                  συμπλήρωσε έτος κατασκευής ή όροφο έβλεπε το νούμερο να
                  αλλάζει χωρίς να λέει τίποτα η οθόνη από πού ήρθε. */}
              {enfiaEstimated&&provision.propertyTaxes>0?` Ο ΕΝΦΙΑ (${eur(enfia)}) είναι εκτίμηση${enfiaNow.estimateFrom==='facts'?` από τα καταχωρημένα στοιχεία του ακινήτου: ${enfiaNow.estimateBasis==='objective'?'αντικειμενική αξία':'εμπορική αξία (δεν έχεις γράψει αντικειμενική)'}, τ.μ., έτος κατασκευής και όροφος`:' από τη φόρμα της γραμμής «ΕΝΦΙΑ»'}. Γράψε το περσινό ή το φετινό ποσό στη γραμμή «ΕΝΦΙΑ», πιο κάτω.`:''}
              {enfiaSource==='lastYear'&&provision.propertyTaxes>0?` Ο ΕΝΦΙΑ (${eur(enfia)}) είναι το περσινό ποσό που έγραψες. Μόλις βγει το φετινό εκκαθαριστικό, γράψε το στη γραμμή «ΕΝΦΙΑ».`:''}
              {/* Ο ΕΝΦΙΑ ΠΟΥ ΛΕΙΠΕΙ ΛΕΓΕΤΑΙ. Η πρόβλεψη χωρίς αυτόν είναι
                  μικρότερη από την πραγματική και ο ιδιοκτήτης δεν είχε τρόπο
                  να δει γιατί το ποσό δεν εμφανίστηκε ποτέ. */}
              {enfiaBlock?` ${enfiaBlock} Το ποσό λείπει από την πρόβλεψη ώσπου να το γράψεις στη γραμμή «ΕΝΦΙΑ», πιο κάτω.`:''}
              {/* Ο ΕΝΦΙΑ ΔΕΝ ΕΙΝΑΙ ΜΕΣΑ ΣΤΟ ΠΟΣΟ ΤΗΣ ΕΠΙΧΕΙΡΗΣΗΣ (κριτική εσωτερικού,
                  08/12/2026). Εκεί εκπίπτει ως δαπάνη (`enfia:0` στο
                  useAccounting), οπότε το πλακίδιο λεγόταν «Φόροι και τέλη» πάνω
                  στο τέλος μόνο, με τον ΕΝΦΙΑ χωριστά πιο κάτω. Η ετικέτα λέει
                  τώρα τι αθροίζει και εδώ λέγεται πού είναι ο ΕΝΦΙΑ. */}
              {businessMode&&enfia>0?' Ο ΕΝΦΙΑ εκπίπτει ως δαπάνη, οπότε δεν μετρά στους φόρους και τα τέλη του πλακιδίου.':''}
              </>}
            </InfoHint>
          </p>
          </Disclosure>
        </div>
      </>)}

      {/* ═══════════════════════════════════════════════════════════════════
          Η ΠΑΡΑΜΕΤΡΟΣ ΔΙΑΒΑΖΕΤΑΙ ΔΙΠΛΑ ΣΤΟ ΝΟΥΜΕΡΟ ΠΟΥ ΚΟΥΝΑΕΙ
          ─────────────────────────────────────────────────────────────────
          ΗΤΑΝ ΠΑΝΩ ΑΠΟ ΟΛΑ, ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΑΡΙΘΜΟ. Ο χρήστης άνοιγε τη Λογιστική
          και το πρώτο που του ζητούσε η οθόνη ήταν να συμπληρώσει εισφορές
          ΕΦΚΑ, ηλικία και ποσοστό διανομής κερδών, χωρίς να έχει δει ούτε έναν
          αριθμό από αυτούς που τα τρία αυτά αλλάζουν. Είσοδος πριν από έξοδο.

          ΤΟΝ ΚΑΝΟΝΑ ΤΟΝ ΓΡΑΦΕΙ ΗΔΗ ΤΟ ΙΔΙΟ ΑΡΧΕΙΟ, για το κουτάκι της τραπεζικής
          είσπραξης: «Μια παράμετρος διαβάζεται μόνο δίπλα στο νούμερο που
          κουνάει». Εκεί εφαρμόστηκε, εδώ όχι.

          Και τα τρία πεδία κουνούν τα ΙΔΙΑ νούμερα: οι εισφορές είναι έκπτωση
          της Κατάστασης, η ηλικία διαλέγει κλίμακα, το ποσοστό διανομής γεννά
          τον φόρο μερισμάτων. Κάθονται λοιπόν από κάτω τους.
          ═══════════════════════════════════════════════════════════════════ */}
      {businessMode&&(
        <div style={{ ...card, display:'flex', gap:14, flexWrap:'wrap', alignItems:'stretch' }}>
          {elpForm==='sole'&&(
            <div style={{ display:'flex', flexDirection:'column', gap: 4, minWidth:150 }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)', fontFamily: T.font.sans, fontWeight:500 }}>{X ? X.efka : 'Εισφορές ΕΦΚΑ / έτος'}</span>
              <AmountInput aria-label={X ? X.efkaLabel : 'Εισφορές ΕΦΚΑ ανά έτος'} value={ekfa} onValue={v=>updateEkfa(v===''?'':Number(v))} placeholder=""
                onFocus={e=>e.currentTarget.style.borderColor='var(--accent)'} onBlur={e=>e.currentTarget.style.borderColor='var(--border-control)'}
                style={{ width:110, height:T.h.lg, padding:'10px 16px', borderRadius:10, border:'1px solid var(--border-control)', background:'var(--bg-surface)', color:'var(--text-primary)', fontSize:14, fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums', textAlign:'right', outline:'none', transition:'border-color 0.14s' }}/>
              <span style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily: T.font.sans }}>{X ? X.efkaNote : 'Εκπίπτουν και μειώνουν το ταμείο.'}</span>
            </div>
          )}
          {elpForm==='sole'&&(
            <div style={{ display:'flex', flexDirection:'column', gap: 4, minWidth:150 }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)', fontFamily: T.font.sans, fontWeight:500 }}>{X ? X.age : 'Ηλικία'}<InfoHint>{X ? X.ageNote : 'Μειωμένη κλίμακα νέων (έως 30 ετών).'}</InfoHint></span>
              <input aria-label={X ? X.age : 'Ηλικία'} type="number" inputMode="numeric" min={16} max={99} value={age} onChange={e=>updateAge(e.target.value===''?'':Math.max(0,Number(e.target.value)))} placeholder=""
                title={X ? X.ageTitle : 'Προαιρετικό. Ενεργοποιεί τη μειωμένη κλίμακα νέων (ν. 5246/2025) στην ατομική επιχείρηση.'}
                onFocus={e=>e.currentTarget.style.borderColor='var(--accent)'} onBlur={e=>e.currentTarget.style.borderColor='var(--border-control)'}
                style={{ width:90, height:T.h.lg, padding:'10px 16px', borderRadius:10, border:'1px solid var(--border-control)', background:'var(--bg-surface)', color:'var(--text-primary)', fontSize:14, fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums', textAlign:'right', outline:'none', transition:'border-color 0.14s' }}/>
            </div>
          )}
          {elpForm==='sole'&&(
            <div style={{ display:'flex', flexDirection:'column', gap: 4, minWidth:150 }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)', fontFamily: T.font.sans, fontWeight:500 }}>{X ? X.children : 'Εξαρτώμενα τέκνα'}<InfoHint>{X ? X.childrenNote(art15ZeroChildren(year)) : <>Μειωμένοι συντελεστές στα τρία πρώτα κλιμάκια. Με {art15ZeroChildren(year)} ή περισσότερα, μηδενικός φόρος στα δύο πρώτα.</>}</InfoHint></span>
              <input aria-label={X ? X.children : 'Εξαρτώμενα τέκνα'} type="number" inputMode="numeric" min={0} max={20} value={children} onKeyDown={e=>{ if(e.key==='-'||e.key==='e'||e.key==='+'||e.key==='.'||e.key===',') e.preventDefault() }} onChange={e=>updateChildren(e.target.value===''?'':Math.min(20,Math.max(0,Math.floor(Number(e.target.value)||0))))}
                onFocus={e=>e.currentTarget.style.borderColor='var(--accent)'} onBlur={e=>e.currentTarget.style.borderColor='var(--border-control)'}
                style={{ width:90, height:T.h.lg, padding:'10px 16px', borderRadius:T.radius.inner, border:'1px solid var(--border-control)', background:'var(--bg-surface)', color:'var(--text-primary)', fontSize:14, fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums', textAlign:'right', outline:'none', transition:'border-color 0.14s' }}/>
            </div>
          )}
          {elpForm==='company'&&(
            <div style={{ display:'flex', flexDirection:'column', gap: 4, minWidth:150 }}>
              <span style={{ fontSize:12, color:'var(--text-secondary)', fontFamily: T.font.sans, fontWeight:500 }}>{X ? X.distribution : 'Διανομή κερδών'}</span>
              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                <input aria-label={X ? X.distributionLabel : 'Διανομή κερδών σε ποσοστό'} type="number" inputMode="numeric" min={0} max={100} value={distribution} onChange={e=>setDistribution(e.target.value===''?'':Math.min(100,Math.max(0,Number(e.target.value))))} placeholder=""
                  onFocus={e=>{ e.currentTarget.style.borderColor='var(--accent)'; e.currentTarget.style.boxShadow='0 0 0 3px var(--accent-soft)' }} onBlur={e=>{ e.currentTarget.style.borderColor='var(--border-control)'; e.currentTarget.style.boxShadow='none' }}
                  style={{ width:74, height:T.h.lg, padding:'10px 16px', borderRadius:10, border:'1px solid var(--border-control)', background:'var(--bg-elevated)', color:'var(--text-primary)', fontSize:14, fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums', textAlign:'right', outline:'none', transition:'border-color 0.14s' }}/>
                <span style={{ color:'var(--text-tertiary)', fontSize:14 }}>%</span>
              </div>
              <span style={{ fontSize: 'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily: T.font.sans }}>{X ? X.dividendNote(fpRate(DIVIDEND_WITHHOLDING_RATE*100)) : <>Το μέρισμα φορολογείται επιπλέον με {fpRate(DIVIDEND_WITHHOLDING_RATE*100)}.</>}</span>
            </div>
          )}
          <div style={{ display:'flex', flexDirection:'column', gap:6, minWidth:220, ...(elpForm==='sole' ? null : { justifyContent:'center', paddingLeft:14, borderLeft:'1px solid var(--border-subtle)' }) }}>
            {elpForm==='sole' && <CustomSelect label={X ? X.soleYears : 'Έτη δραστηριότητας'} value={soleYears} onChange={v=>updateSoleYears(v as SoleYears)}
              options={SOLE_YEARS.map(y=>({ value:y, label:X ? X.soleYearsOf[y] : SOLE_YEARS_LABEL[y] }))}/>}
            {elpForm!=='sole' && <Check checked={firstYears} onChange={v=>updateSoleYears(v?'first3':'later')} label={<span style={{ fontWeight:500, color:'var(--text-primary)' }}>{X ? X.newBusiness : 'Νέα επιχείρηση (πρώτη τριετία)'}</span>} align="start" />}
            {/* Κρέμασμα κάτω από την ετικέτα: κουτάκι 17 συν το κενό της σειράς. */}
            {elpForm==='sole' && (soleYears==='fourth'||soleYears==='fifth') && <span style={{ fontSize:12, color:'var(--text-tertiary)', lineHeight:1.5 }}>{X ? X.soleYearsNote(eur(soleMinIncome(minNetIncome.amount, soleYears) ?? 0), eur(minNetIncome.amount)) : <>Ελάχιστο εισόδημα {eur(soleMinIncome(minNetIncome.amount, soleYears) ?? 0)} αντί για {eur(minNetIncome.amount)}.</>}</span>}
            {(elpForm!=='sole' || firstYears) && <span style={{ fontSize:12, color:'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight:1.5, paddingLeft: elpForm==='sole' ? 0 : 17 + T.sp.sm }}>{X ? X.newBusinessNote(fpRate(NEW_PROFESSIONAL_BRACKETS_2026[0].rate*100), fpRate(BUSINESS_INCOME_BRACKETS_2026[0].rate*100), eur(NEW_PROFESSIONAL_GROSS_CAP)) : <>Πρώτα 3 έτη: 1ο κλιμάκιο {fpRate(NEW_PROFESSIONAL_BRACKETS_2026[0].rate*100)} (αντί {fpRate(BUSINESS_INCOME_BRACKETS_2026[0].rate*100)}), ακαθάριστα έως {feWhole(NEW_PROFESSIONAL_GROSS_CAP)}, μισή προκαταβολή, χωρίς ελάχιστο εισόδημα.</>}</span>}
          </div>
        </div>
      )}

      {/* ══ Η ΣΥΜΦΩΝΙΑ ΕΝΟΙΚΙΩΝ ΔΕΝ ΑΦΟΡΑ ΤΗ ΒΡΑΧΥΧΡΟΝΙΑ ══════════════════════
          Η κάρτα αποδιδόταν ΠΑΝΤΑ. Σε βραχυχρόνιο ακίνητο δεν υπάρχουν «ενοίκια
          του μήνα» να συμφωνήσουν με τίποτα — υπάρχουν κρατήσεις και αυτές τις
          δείχνει η διπλανή στήλη. Το αποτέλεσμα ήταν μια κάρτα με ΜΙΑ πρόταση
          μέσα («Δεν υπάρχουν καταχωρημένα ενοίκια για το 2026»), τεντωμένη στο
          ύψος της διπλανής λίστας: ~700 εικονοστοιχεία κενού, στη μισή οθόνη,
          για ένα πράγμα που δεν πρόκειται ποτέ να γεμίσει.

          ΚΑΙ ΤΟ ΤΕΝΤΩΜΑ ΦΕΥΓΕΙ ΚΑΙ ΓΙΑ ΤΗ ΜΑΚΡΟΧΡΟΝΙΑ. Οι δύο κάρτες δεν είναι
          ισότιμα πλακίδια σειράς — είναι δύο ανεξάρτητα πάνελ, το ένα σύνοψη και
          το άλλο λίστα. Το `alignItems: 'start'` αφήνει την καθεμιά στο ύψος του
          περιεχομένου της. (Ο κανόνας «ίδιο ύψος» ισχύει για ΣΕΙΡΑ ομοειδών
          καρτών, όχι για δύο διαφορετικά πράγματα δίπλα-δίπλα.) */}
      {/* ═══ ΤΟ ΚΑΘΟΛΙΚΟ ΘΕΛΕΙ ΠΛΑΤΟΣ, ΟΧΙ ΜΙΣΗ ΚΑΡΤΑ ══════════════════════════
          ΤΙ ΜΕΤΡΗΘΗΚΕ (05/09/2026, 768). Το πλέγμα έσπαγε σε δύο στήλες των 352
          και το καθολικό είναι ΤΕΤΡΑΣΤΗΛΟ: ημερομηνία, περιγραφή, χρέωση,
          πίστωση. Στην περιγραφή έμεναν 72 εικονοστοιχεία για κείμενο που ζητά
          152 — «Συντήρηση καυστήρα» γινόταν «Συντήρη…».

          Το 320 ήταν σωστό για κάρτες με μία στήλη αριθμών· εδώ οι στήλες είναι
          τέσσερις. Στα 430 το καθολικό παίρνει ολόκληρο το πλάτος ως τα 876 και
          σπάει σε δύο μόνο όταν υπάρχει πραγματικά χώρος και για τις δύο.

          ΑΛΛΑΖΕΙ ΜΟΝΟ ΑΥΤΟ ΤΟ ΠΛΕΓΜΑ. Τα άλλα τρία της καρτέλας μένουν στα 320:
          κρατούν κάρτες με λίγες στήλες, όπου δύο δίπλα δίπλα διαβάζονται μια
          χαρά και η αλλαγή θα τους έτρωγε χώρο χωρίς λόγο. */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 430px), 1fr))', gap:16, alignItems:'start' }}>
        {!isShort && (
          <section style={card}>
          <div style={{ display:'flex', alignItems:'baseline', justifyContent:'space-between', gap:12, flexWrap:'wrap', marginBottom:12 }}>
            <p style={{ ...cardTitle, margin:0 }}>{X ? X.recon : ACC_WORDS.recon}</p>
            <span style={{ fontSize:12, color:'var(--text-secondary)', fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums' }}>{X ? X.collected : 'Εισπράχθηκαν'} <strong style={{ color:'var(--text-primary)' }}>{eur(rs.collectedTotal)}</strong> / {eur(rs.expectedTotal)}</span>
          </div>
          {recon.length>0 && <RentStrip rows={recon} year={year}
            monthShort={m0 => X ? X.monthLabel(`${year}-${m0+1}`).split(' ')[0] : MONTHS_SHORT[m0]}
            statusWord={st => X ? X.reconStatus[st] : STATUS_META[st].label}
            source={X ? X.stripSource(year) : ACC_WORDS.stripSource(year)} noRent={X ? X.stripNone : ACC_WORDS.noRent} />}
          <Disclosure open={reconDetails} onToggle={()=>setReconDetails(o=>!o)} lazy summary={X ? X.details : ACC_WORDS.details} style={{ marginTop:8 }}>
          {recon.length===0?(
            <p style={{ fontSize: 'var(--fs-base)', color:'var(--text-tertiary)', fontFamily: T.font.sans, padding:'12px 0' }}>{X ? X.noRent(year) : <>Δεν υπάρχουν καταχωρημένα ενοίκια για το {year}.</>}</p>
          ):(
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              {recon.map((r,i)=>{ const m=STATUS_META[r.status]; return (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 10px', borderRadius:10, background:'var(--bg-surface)', border:'1px solid var(--border-subtle)' }}>
                  {/* Η κουκκίδα έφυγε: έλεγε με χρώμα ό,τι λέει η λέξη δίπλα της. */}
                  <span style={{ flex:1, fontSize: 'var(--fs-base)', fontWeight:m.strong?600:400, color:'var(--text-primary)', fontFamily: T.font.sans }}>{X ? X.monthLabel(r.expected.id) : r.expected.label}</span>
                  <span style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontVariantNumeric:'tabular-nums', fontFamily: T.font.sans }}>{eur(r.paidAmount)} / {eur(r.expected.amount)}</span>
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight:600, ...toneStyle(m.tone), borderRadius: T.radius.modal, padding:'2px 9px', fontFamily: T.font.sans, minWidth:78, textAlign:'center' }}>{X ? X.reconStatus[r.status] : m.label}</span>
                </div>
              )})}
            </div>
          )}
          {rs.collectedTotal>0&&(
            <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap', marginTop:12 }}>
              {/* Το `title` κάθε βεβαίωσης λέει ΤΙ ακριβώς βγαίνει και για ποιον·
                  ζει στο περιτύλιγμα γιατί το «Επίσημο PDF» απενεργοποιείται όσο
                  ετοιμάζεται το αρχείο και το απενεργοποιημένο κουμπί δεν δείχνει
                  παντού το δικό του tooltip. */}
              <span style={{ display:'inline-flex' }} title={X ? X.certTitle : 'Ετήσια βεβαίωση καταβληθέντων ενοικίων (PDF) για τον μισθωτή'}>
                <Btn variant="secondary" onClick={printCertificate}><Printer size={13}/>{X ? X.cert : 'Βεβαίωση ενοικίου'}</Btn>
              </span>
              <span style={{ display:'inline-flex' }} title={X ? X.certOfficialTitle : 'Η βεβαίωση ενοικίου σε PDF με αριθμό εγγράφου και QR, για να ελέγξει όποιος τη λάβει ότι δεν άλλαξε'}>
                <Btn variant="secondary" onClick={officialRentCertificate} disabled={genOfficialCert}><ShieldCheck size={14}/>{X ? (genOfficialCert ? X.creating : X.certOfficial) : genOfficialCert?'Δημιουργία…':'PDF με επαλήθευση'}</Btn>
              </span>
            </div>
          )}
          </Disclosure>
          </section>
        )}

        <Fold open={ledgerOpen} onToggle={()=>setLedgerOpen(o=>!o)} title={X ? (mode==='professional' ? X.book : X.recent) : mode==='professional'?'Βιβλίο εσόδων-εξόδων':'Πρόσφατες κινήσεις'}>
          {recentLedger.length===0?(
            <p style={{ fontSize: 'var(--fs-base)', color:'var(--text-tertiary)', fontFamily: T.font.sans, padding:'8px 0' }}>{X ? X.noMoves(year) : <>Καμία κίνηση για το {year}.</>}</p>
          ):(
            <div style={{ display:'flex', flexDirection:'column' }}>
                {/* ═══ Η ΧΡΟΝΙΑ ΕΙΝΑΙ ΛΙΠΟΣ ΣΕ ΚΑΡΤΕΛΑ ΠΟΥ ΕΧΕΙ ΗΔΗ ΧΡΟΝΙΑ ══════════════
                    ΤΙ ΜΕΤΡΗΘΗΚΕ (05/09/2026, 768). Η γραμμή είναι τέσσερις στήλες μέσα σε
                    320 εικονοστοιχεία: ημερομηνία 74, ετικέτα, δύο ποσά 172. Στην ετικέτα
                    έμεναν 44 και το «Συντήρηση καυστήρα» ζητούσε 141 — έχανε το 71% του.
                    Δίπλα του το «Συντήρηση κλιματιστικού» θα έδειχνε το ίδιο στέλεχος.

                    Το `book` βγαίνει από το `buildLedger(yearEntries)`: η καρτέλα ΕΙΝΑΙ ήδη
                    μιας χρήσης, με τον επιλογέα έτους από πάνω. Το «/2026» σε δεκατέσσερις
                    σειρές δεν προσθέτει τίποτα — απλώς κρατά 28 εικονοστοιχεία που τα
                    χρειάζεται η μόνη στήλη που ΛΕΕΙ κάτι.

                    Και η ετικέτα αποκτά δάπεδο οκτώ χαρακτήρων, ώστε να μη γίνει ξανά
                    στέλεχος αν προστεθεί κάποτε πέμπτη στήλη. */}
              {/* Κεφαλίδα μόνο στο βιβλίο: εκεί η μεσαία στήλη είναι το ΥΠΟΛΟΙΠΟ μετά
                  την κίνηση και χωρίς όνομα διαβαζόταν ως δεύτερο ποσό. */}
              {mode==='professional'&&(
                <div aria-hidden style={{ display:'flex', alignItems:'center', gap:10, padding:'4px 0 6px', borderBottom:'1px solid var(--border-subtle)', fontSize:'var(--fs-xs)', color:'var(--text-tertiary)', fontFamily: T.font.sans }}>
                  <span style={{ width:46, flexShrink:0 }}>{X ? X.cols[0] : 'Ημ/νία'}</span>
                  <span style={{ flex:1, minWidth:'8ch' }}>{X ? X.cols[1] : 'Περιγραφή'}</span>
                  {/* Πρώτα το ποσό, μετά το υπόλοιπο που αφήνει: η σειρά κάθε βιβλίου. */}
                  <span style={{ width:92, textAlign:'right' }}>{X ? X.cols[2] : 'Ποσό'}</span>
                  <span style={{ width:80, textAlign:'right' }}>{X ? X.cols[3] : 'Υπόλοιπο'}</span>
                </div>
              )}
              {(mode==='professional'?book.slice(-14).reverse():recentLedger).map((e,i,arr)=>(
                <div key={i} style={{ display:'flex', flexWrap:'wrap', alignItems:'center', gap:'4px 10px', padding:'9px 0', borderBottom:i<arr.length-1?'1px solid var(--border-subtle)':'none' }}>
                  <span style={{ fontSize:12, color:'var(--text-tertiary)', fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums', width:46, flexShrink:0 }}>{e.date.slice(8,10)}/{e.date.slice(5,7)}</span>
                  {/* Στενή οθόνη: τα ποσά κατεβαίνουν σε δεύτερη σειρά αντί να κοπεί ή να σπάσει η περιγραφή. */}
                  <span style={{ flex:'1 1 12ch', fontSize: 'var(--fs-base)', color:'var(--text-primary)', fontFamily: T.font.sans }} lang={X && e.source === 'expense' ? 'el' : undefined}>{X ? X.moveLine(e.source, e.description) : moveLabel(e.description)}</span>
                  {/* Ποσό και υπόλοιπο μαζί, πάντα δεξιά: όταν δεν χωρούν, κατεβαίνουν μαζί. */}
                  <span style={{ display:'flex', alignItems:'center', gap:10, flexShrink:0, marginLeft:'auto' }}>
                    <span style={{ fontSize: 'var(--fs-base)', fontWeight:600, color:'var(--text-primary)', fontVariantNumeric:'tabular-nums', fontFamily: T.font.sans, width:92, textAlign:'right' }}>{e.type==='income'?'+':'−'}{eur(e.amount)}</span>
                    {mode==='professional'&&<span title={X ? X.balanceAfter : 'Υπόλοιπο μετά την κίνηση'} style={{ fontSize:12, color:'var(--text-tertiary)', fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums', width:80, textAlign:'right' }}><span className="sr-only">{X ? `${X.balanceAfter} ` : 'Υπόλοιπο μετά την κίνηση '}</span>{feSigned(e.balance)}</span>}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Fold>
      </div>

      {/* Ο ΕΝΦΙΑ, ΜΕΤΑ ΤΗΝ ΕΙΚΟΝΑ ΤΗΣ ΧΡΗΣΗΣ: πρώτα «πόσα βγάζω και τι φόρο»,
          μετά το έντυπο του ακινήτου. Ο έλεγχος του προσυμπληρωμένου Ε2 ανέβηκε
          στις ενέργειες, κάτω από τον φάκελο (δες εκεί). */}
      {/* ΜΙΑ ΓΡΑΜΜΗ ΠΟΥ ΑΝΟΙΓΕΙ ΦΥΛΛΟ (αξιολόγηση «πιο απλό», 29/11/2026). Ο
          υπολογισμός ήταν ολόκληρος μέσα στη σελίδα: εκκρεμότητες νόμου, τρεις
          παράγραφοι και φόρμα, κάθε φορά. Το ποσό διαβάζεται χωρίς άνοιγμα και
          έρχεται από το ίδιο `enfiaState` (`now.inUse`) που δίνει και η φόρμα. */}
      <div className="po-fig-card" style={{ ...card, paddingTop:4, paddingBottom:4 }}>
        <RowButton haspopup="dialog" onClick={()=>setEnfiaOpen(true)} label={X ? `ENFIA ${year}` : `ΕΝΦΙΑ ${year}`}
          meta={X ? X.enfiaMeta(enfiaNow.inUse.source, fe(enfiaNow.inUse.annual)) : enfiaNow.inUse.source==='none' ? 'Γράψε το ποσό'
            // Η ΠΗΓΗ ΛΕΓΕΤΑΙ ΟΤΑΝ ΔΕΝ ΕΙΝΑΙ ΤΟ ΕΚΚΑΘΑΡΙΣΤΙΚΟ: εκτίμηση και περσινό ποσό
            // δεν διαβάζονται σαν δηλωμένο ποσό.
            : enfiaNow.inUse.source==='estimate' ? `${fe(enfiaNow.inUse.annual)} · εκτίμηση`
            : enfiaNow.inUse.source==='lastYear' ? `${fe(enfiaNow.inUse.annual)} · περσινό`
            : fe(enfiaNow.inUse.annual)} />
      </div>
      <Modal open={enfiaOpen} onClose={()=>setEnfiaOpen(false)} title={X ? `ENFIA ${year}` : `ΕΝΦΙΑ ${year}`} size="lg">
        <EnfiaPanel propertyId={propertyId} userId={userId} year={year} enfia={enfiaState} inSheet />
      </Modal>

      {/* ── ΠΡΟΧΩΡΗΜΕΝΑ ───────────────────────────────────────────────────────
          Ο απλός ιδιοκτήτης θέλει τέσσερα πράγματα: έσοδα, έξοδα, φόρους και τι
          πάει στον λογιστή. Τα υπόλοιπα εργαλεία δεν είναι περιττά — είναι απλώς
          δεύτερα. Ζουν εδώ, ένα κλικ μακριά, αντί να γεμίζουν την πρώτη ματιά
          του ανθρώπου που θέλει μόνο να ξέρει πού βρίσκεται. */}
      <div style={card}>
        <button onClick={()=>setAdvancedOpen(o=>!o)} aria-expanded={advancedOpen} className="acc-toggle acc-row">
          <div style={{ flex:1, minWidth:0 }}>
            <p style={{ ...cardTitle, margin:0 }}>{X ? X.advanced : 'Προχωρημένα εργαλεία'}</p>
          </div>
          <ChevronDown size={18} aria-hidden style={{ color:'var(--text-tertiary)', flexShrink:0, transform:advancedOpen?'rotate(180deg)':'none', transition:'transform 0.18s' }}/>
        </button>
        {advancedOpen && (
        <div style={{ display:'flex', flexDirection:'column', gap:16, marginTop:16 }}>

        {/* Κλείσιμο χρήσης, premium κατάσταση με σαφή ένδειξη ανοιχτό/κλειστό */}
        {(()=>{ const isCurrent = year===athensYear()
          const isFuture = year>athensYear()
          const st = closingErr?'unknown':drift?'drift':closing?'locked':'open'
          const meta = { open:{ c:isCurrent?'var(--text-primary)':'var(--text-tertiary)', label:'ΑΝΟΙΧΤΟ' }, locked:{ c:'var(--positive)', label:'ΚΛΕΙΣΜΕΝΟ' }, drift:{ c:'var(--warning)', label:'ΑΠΟΚΛΙΣΗ' }, unknown:{ c:'var(--text-tertiary)', label:'ΑΓΝΩΣΤΗ ΚΑΤΑΣΤΑΣΗ' } }[st]
          const lockLabel = X ? X.lock.badge[st] : meta.label
          return (
          <div style={{ ...card, display:'flex', alignItems:'center', gap:12, flexWrap:'wrap', borderColor: st==='drift'?'var(--warning)':'var(--border-subtle)' }}>
            <span style={{ display:'inline-flex', alignItems:'center', gap:6, height:26, padding:'0 10px', borderRadius: T.radius.chip, background: st==='drift' ? `color-mix(in srgb, var(--warning) 12%, transparent)` : 'var(--bg-elevated)', color: st==='drift' ? 'var(--warning)' : 'var(--text-secondary)', fontSize: 'var(--fs-xs)', fontWeight:700, letterSpacing:'0.5px', fontFamily: T.font.sans }}>
              {st==='unknown'?<Unlock size={12}/>:st==='open'?(isCurrent?<span className="live-dot" style={{ width:7, height:7, borderRadius: T.radius.pill, background:'var(--text-primary)', flexShrink:0 }}/>:<Unlock size={12}/>):<Lock size={12}/>}{lockLabel}
            </span>
            <span style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', fontFamily: T.font.sans }}>
              {X ? X.lock.text(st, year, isCurrent, isFuture, provMonth, closing ? closing.locked_at : null) : st==='unknown'?<>Δεν μπορέσαμε να διαβάσουμε αν η χρήση {year} είναι κλειδωμένη. Δεν εμφανίζεται κουμπί κλειδώματος: αν είναι ήδη κλειδωμένη, ένα νέο κλείδωμα θα έσβηνε το αρχικό στιγμιότυπο. Ανανέωσε τη σελίδα.</>:st==='open'?(isCurrent?<>Χρήση {year} σε εξέλιξη · μήνας {provMonth} από 12.</>:isFuture?<>Η χρήση {year} δεν έχει ξεκινήσει ακόμη.</>:<>Χρήση {year} ολοκληρωμένη, έτοιμη για κλείδωμα.</>):st==='drift'?<>Η χρήση {year} κλειδώθηκε, αλλά τα δεδομένα άλλαξαν έκτοτε.</>:<>Χρήση {year}, κλειδωμένη στις {new Date(closing!.locked_at).toLocaleDateString('el-GR')}.</>}
              <InfoHint>{X ? X.lock.hint : <>Το κλείδωμα κρατά αμετάβλητο στιγμιότυπο των αριθμών του έτους (χρήσιμο μετά την υποβολή στην ΑΑΔΕ). Αν αργότερα αλλάξεις ενοίκια ή έξοδα, εμφανίζεται προειδοποίηση απόκλισης, χωρίς να χαθεί το αρχικό κλείδωμα.</>}</InfoHint>
              {lockErr && <span style={{ display:'block', marginTop:4, color:'var(--negative)', fontSize:12 }}>{lockErr}</span>}
              {closingErr && <span style={{ display:'block', marginTop:4, color:'var(--negative)', fontSize:12 }}>{closingErr}</span>}
            </span>
            <div style={{ flex:1 }}/>
            {st==='unknown' ? null : st==='open'
              ? (isFuture ? null : <Btn variant="secondary" onClick={lockYear}><Lock size={13}/>{X ? X.lock.lock : 'Κλείδωμα έτους'}</Btn>)
              : <>
                  {/* ΜΕΝΕΙ ΧΕΙΡΟΠΟΙΗΤΟ: το περίγραμμα και το κείμενο είναι --warning
                      και ο τόνος προειδοποίησης δεν είναι ρόλος του Btn· ως secondary
                      θα έχανε τη μόνη ένδειξη ότι τα δεδομένα άλλαξαν μετά το κλείδωμα. */}
                  {st==='drift'&&<button onClick={lockYear} style={{ height:T.h.sm, padding:'0 13px', borderRadius: T.radius.card, border:'1px solid var(--warning)', background:'transparent', color:'var(--warning)', fontSize: 'var(--fs-base)', fontWeight:500, cursor:'pointer', fontFamily: T.font.sans }}>{X ? X.lock.update : 'Ενημέρωση'}</button>}
                  {/* `ghost`: ήταν ήδη διάφανο και χωρίς περίγραμμα, δίπλα στο
                      «Ενημέρωση» που κρατά τον τόνο της προειδοποίησης. */}
                  <Btn variant="ghost" onClick={unlockYear}><Unlock size={13}/>{X ? X.lock.unlock : 'Ξεκλείδωμα'}</Btn>
                </>}
          </div>
        )})()}

        {/* Η κλίμακα, με έμφαση στο κλιμάκιο του χρήστη. Ο ΤΙΤΛΟΣ ΛΕΕΙ ΧΡΟΝΙΑ
            ΜΟΝΟ ΣΤΗΝ ΕΠΙΧΕΙΡΗΜΑΤΙΚΗ ΚΑΙ ΕΙΝΑΙ ΣΚΟΠΙΜΟ: τα κλιμάκια των ενοικίων
            βγαίνουν από το `rentalRowsForYear(year)` και ακολουθούν τον επιλογέα,
            οπότε η χρονιά λέγεται ήδη εκεί. Τα επιχειρηματικά βγαίνουν από τη
            σταθερή `BUSINESS_INCOME_ROWS_2026`, που ΔΕΝ τον ακολουθεί: εκεί το
            «2026» δεν είναι επανάληψη, είναι η μόνη προειδοποίηση ότι ο πίνακας
            δείχνει άλλη χρονιά από αυτήν που διάλεξε ο χρήστης. */}
        {statement.strBusiness && !(statement.incomeTax>0) ? null : !(businessMode&&elpForm==='company') ? (
          <TaxScaleCard
            businessMode={businessMode} taxRows={taxRows} statement={statement} hoverBracket={hoverBracket}
            setHoverBracket={setHoverBracket}
          />
        ) : (
          <div style={{ ...card, display:'flex', alignItems:'center', justifyContent:'space-between', gap:20, flexWrap:'wrap' }}>
            <div style={{ minWidth:0, flex:1 }}>
              <p style={{ ...cardTitle, margin:0 }}>{X ? X.entity : 'Νομικό πρόσωπο'}</p>
              {/* ΙΔΙΟ ΣΧΗΜΑ ΜΕ ΤΗΝ ΕΞΗΓΗΣΗ ΤΟΥ ΦΟΡΟΥ, ΙΔΙΑ ΔΟΥΛΕΙΑ. 190 χαρακτήρες
                  σε κουτί 560 —το `maxWidth` της ίδιας γραμμής— βγάζουν τρεις
                  γραμμές στον υπολογιστή· στα 430 το κουτί πέφτει κοντά στα 380
                  κι οι γραμμές γίνονται τέσσερις. Στοίχιση πέρα πέρα με μαλακά
                  ενωτικά από κάτω: χωριστά, η μία τεντώνει τα κενά κι ο άλλος
                  δεν έχει τι να κλείσει. */}
              <p className="po-just" style={{ fontSize: 'var(--fs-base)', color:'var(--text-secondary)', margin:'7px 0 0', fontFamily: T.font.sans, lineHeight:1.6, maxWidth:560 }}>{X ? X.entityText(fpRate(CORPORATE_TAX_RATE_2026*100), fpRate(DIVIDEND_WITHHOLDING_RATE*100)) : hy(<>Σταθερός φόρος <strong style={{ color:'var(--text-primary)' }}>{fpRate(CORPORATE_TAX_RATE_2026*100)}</strong> επί των καθαρών κερδών, ανεξαρτήτως ύψους εισοδήματος (ΑΕ, ΕΠΕ, ΙΚΕ, ΟΕ, ΕΕ). Στη διανομή μερίσματος προστίθεται φόρος {fpRate(DIVIDEND_WITHHOLDING_RATE*100)} και ισχύει προκαταβολή φόρου για το επόμενο έτος.</>)}</p>
            </div>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minWidth:104, height:76, borderRadius: T.radius.popup, background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)', flexShrink:0 }}>
              <span style={{ fontSize:28, fontWeight:700, color:'var(--text-primary)', fontFamily: T.font.sans, fontVariantNumeric:'tabular-nums', lineHeight:1 }}>{fpRate(CORPORATE_TAX_RATE_2026*100)}</span>
              <span style={{ fontWeight: 600, fontSize: 'var(--fs-base)', lineHeight: 1.3, color:'var(--text-tertiary)', fontFamily: T.font.sans, marginTop: 4 }}>{X ? X.rate : 'Συντελεστής'}</span>
            </div>
          </div>
        )}

        {/* Επαγγελματίας: ενοποίηση χαρτοφυλακίου + εκπιπτόμενα */}
        {/* ΔΥΟ ΣΤΗΛΕΣ ΜΟΝΟ ΟΤΑΝ Η ΚΑΘΕΜΙΑ ΠΑΙΡΝΕΙ ΟΣΟ ΔΙΝΕΙ ΤΟ ΤΗΛΕΦΩΝΟ.
            ΜΕΤΡΗΜΕΝΟ ΣΤΗ ΣΚΗΝΗ accounting-pro. Το πλέγμα είναι φωλιασμένο στην
            κάρτα των προχωρημένων: στα 430 η .app-content κρατά 12 δεξιά
            αριστερά (αφήνει 406) και η κάρτα άλλα 16, οπότε το πλέγμα πιάνει
            374 και βγάζει μία στήλη των 374. Με ελάχιστο 320 έσπαγε σε δύο
            στήλες ήδη στα 768, δηλαδή 336 η καθεμιά: 38 ΛΙΓΟΤΕΡΑ ΑΠΟ ΤΟ
            ΤΗΛΕΦΩΝΟ. Εκεί το «75.600,00€» ζητούσε 96 σε κουτί 91 (κομμένο) ·
            τα ονόματα των ακινήτων 73 σε 62 (με αποσιωπητικά). Στα 834 έβγαζε
            369, πάλι κάτω από το τηλέφωνο. Με ελάχιστο 380 οι δύο στήλες
            ξεκινούν στα 856 του παραθύρου με 380 η καθεμιά, δηλαδή ποτέ
            στενότερες από το τηλέφωνο. Χαμηλότερο ελάχιστο δεν κάνει: στα 800
            το εσωτερικό κελί βγαίνει ακριβώς 96 για τιμή που ζητά 96.
            ΚΟΣΤΟΣ, ΜΕΤΡΗΜΕΝΟ: στα 768 η ενότητα ψηλώνει από 582 σε 698 · στα
            834 από 564 σε 698. Στα 430 και από τα 1024 κι επάνω δεν αλλάζει
            τίποτα. */}
        {mode==='professional'&&(
          <ConsolidationCard
            elp={elp} consolOpen={consolOpen} setConsolOpen={setConsolOpen} portfolio={portfolio} strIncomeBusiness={strIncomeBusiness} year={year}
            propertyId={propertyId} deductibleTotal={deductibleTotal} expensesTotal={expensesTotal}
            inventoryDepr={inventoryDepr} loanInterestYear={loanInterestYear}
          />
        )}

        {/* Συμβουλευτική, καθαρές, στοχευμένες προτάσεις με αξία (ανοιγοκλείνει ομοιόμορφα) */}
        {advisory.length>0 && (
        <AdvisoryCard
          advisoryRef={advisoryRef} setAdvisoryOpen={setAdvisoryOpen} setOpenAdvisory={setOpenAdvisory}
          advisoryOpen={advisoryOpen} advisory={advisory} openAdvisory={openAdvisory}
        />
        )}

        {/* «Τι άλλαξε» — επίκαιροι κανόνες 2026 σχετικοί με το προφίλ (διακριτικό) */}
        {relevantChanges.length>0 && (
        <ChangesCard
          changesRef={changesRef} setChangesOpen={setChangesOpen} setOpenChange={setOpenChange}
          changesOpen={changesOpen} relevantChanges={relevantChanges} openChange={openChange}
        />
        )}

        {/* Κόστος αγοράς & πώλησης, δομημένη εκτίμηση μεταβίβασης */}
        <TransferCostCard
          xferOpen={xferOpen} setXferOpen={setXferOpen} xferSide={xferSide} setXferSide={setXferSide}
          xferPrice={xferPrice} setXferPrice={setXferPrice} prop={prop} xferFirstHome={xferFirstHome}
          setXferFirstHome={setXferFirstHome} xferAgent={xferAgent} setXferAgent={setXferAgent}
          xferMarried={xferMarried} setXferMarried={setXferMarried} xferChildren={xferChildren} setXferChildren={setXferChildren}
          xferResidence={xferResidence} setXferResidence={setXferResidence} xferArt42={xferArt42} setXferArt42={setXferArt42} xferDate={xferDate} setXferDate={setXferDate}
          xferEffectivePrice={xferEffectivePrice} xfer={xfer}
        />

        {/* Ταμειακές ροές */}
        <CashFlowFold cashOpen={cashOpen} setCashOpen={setCashOpen} cash={cash} year={year} maxCash={maxCash} />

        {/* ── ΤΟ ΙΣΟΖΥΓΙΟ ΚΑΙ ΜΟΝΟ ΑΥΤΟ ────────────────────────────────────
            Εδώ καθόταν ολόκληρη κάρτα «Για τον λογιστή»: Excel, ζωντανή πύλη,
            ημερολόγιο άρθρων και ισοζύγιο, διπλωμένα μέσα σε άλλο δίπλωμα, στο
            τέλος της καρτέλας. Δηλαδή η ερώτηση «τι δίνω στον λογιστή μου;»
            απαντιόταν ΔΥΟ φορές — μία στην κορυφή, με τον φάκελο και μία εδώ
            κάτω με το ίδιο ακριβώς Excel που ήδη περιέχει ο φάκελος. Τα κουμπιά
            ανέβηκαν στην κάρτα του φακέλου, όπου ανήκουν.
            ΜΕΝΕΙ ΤΟ ΙΣΟΖΥΓΙΟ, γιατί είναι πίνακας και όχι ενέργεια και ΜΟΝΟ
            στα διπλογραφικά: ένας ιδιοκτήτης με ένα διαμέρισμα δεν πρέπει να δει
            ποτέ τη λέξη· μια ΙΚΕ πρέπει να τη δει με έμφαση. Ποιος έχει τι, το
            ξέρει ο φάκελος (dossier.ts) — εδώ απλώς υπακούμε στην απάντησή του. */}
        {canJournal && doubleEntry && (
        <TrialBalanceFold
          balanceOpen={balanceOpen} setBalanceOpen={setBalanceOpen} trial={trial} year={year}
          jTotals={jTotals}
        />
        )}

        </div>
        )}
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          Η ΚΑΡΤΑ ΠΟΥ ΠΟΥΛΟΥΣΕ ΤΟ ΠΑΚΕΤΟ ΣΤΟ ΤΕΛΟΣ ΤΗΣ ΛΟΓΙΣΤΙΚΗΣ ΕΦΥΓΕ.
          ───────────────────────────────────────────────────────────────────
          Καθόταν κάτω από όλα, σε πλήρες πλάτος, με δικό της τίτλο, παράγραφο
          και έγχρωμο κουμπί: την τελευταία εικόνα που έπαιρνε ο χρήστης από τη
          Λογιστική του δεν την έδιναν τα νούμερά του, την έδινε μια διαφήμιση.
          Και τη διάβαζε ΚΑΘΕ μη συνδρομητής του «Επαγγελματία», ακόμη κι ο
          ιδιοκτήτης ενός διαμερίσματος που δεν θα κρατήσει ποτέ διπλογραφικά.

          Ό,τι έλεγε λέγεται ήδη σε δύο σημεία που τα ζητά ο χρήστης: η σύγκριση
          πακέτων στις Ρυθμίσεις έχει τη γραμμή «Λογιστικό ημερολόγιο» με το
          σκαλί της· το ίδιο το κουμπί «Ημερολόγιο άρθρων» πιο πάνω δείχνει
          πλέον λουκέτο αντί να κρύβεται. Η πληροφορία μένει· η διαφήμιση φεύγει.
          ═════════════════════════════════════════════════════════════════════ */}

      {showBankImport&&<BankImport propertyId={propertyId} userId={userId} year={year} onClose={()=>setShowBankImport(false)} onDone={()=>setRefreshKey(k=>k+1)} />}
      <ReportBuilder open={reportBuilderOpen} onClose={()=>setReportBuilderOpen(false)} userId={userId} supabase={supabase} branding={branding} />
      <JournalExport open={journalOpen} onClose={()=>setJournalOpen(false)} userId={userId} supabase={supabase} />
      <OwnerSplit open={splitOpen} onClose={()=>setSplitOpen(false)} userId={userId} supabase={supabase} branding={branding} />
      <RentAdjustmentModal open={adjustOpen} onClose={()=>setAdjustOpen(false)} userId={userId} supabase={supabase} branding={branding} />
    </Paper>
  )
}
