'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΠΡΟΫΠΟΛΟΓΙΣΜΟΣ: ΜΙΑ ΕΡΩΤΗΣΗ ΑΝΑ ΟΘΟΝΗ (13/11/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο έλεγχος τον βαθμολόγησε 4/10. Η πρώτη οθόνη πήγαινε σε σημείωση και σε
// κάρτα ταμείου, ο μήνας έναντι σχεδίου ήταν κάτω από την πτυχή, κάθε ενότητα
// ξεκινούσε μαζεμένη και στα 375 η γραμμή κατηγορίας άνοιγε τη σελίδα στα 465.
//
// Τώρα η οθόνη απαντά «πώς πάει ο μήνας σε σχέση με το σχέδιό μου και τι με
// χρειάζεται τώρα»:
//   1. κεφαλίδα με μήνα και «Νέα δαπάνη»
//   2. «Ξόδεψες X από Y», με το πραγματικό ποσοστό
//   3. «Χρειάζονται εσένα»: ληξιπρόθεσμα, εκκρεμή, υπερβάσεις, με ένα πάτημα
//      στη φιλτραρισμένη λίστα των Δαπανών
//   4. οι κατηγορίες, πάντα ανοιχτές· πάτημα ανοίγει φύλλο με τις κινήσεις
//   5. όλα τα υπόλοιπα κάτω από ΕΝΑ «Περισσότερα»
// Στον υπολογιστή: 1.120 πλάτος, δύο στήλες (7 και 5).
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { NumberInput, TextInput, Toggle, ToggleTrack, InfoDot, CustomSelect } from './UIComponents';
import { T, TT, fd, feAuto, fn, ABSENT_SHORT, Skeleton, Btn, IconBtn, LinkBtn, Modal, ChipToggle } from '@/components/Theme';
import { Section, Figures, Figure } from '@/components/Paper';
import { UNPAID_LABEL, FIN_VIEWS } from '@/lib/facts/labels';
import { feSigned, fpSigned, fpRate } from '@/lib/core/format';
import { notify } from '@/components/Toast';
import { categoryStatus, UNCONTRACTED_WORDS as UW } from '@/lib/billing/budget';
import { PAYERS, type Props, type MonthItem } from './budget/model';
import { MonthBars, SplitTable } from './budget/charts';
import { useBudget } from './budget/useBudget';
import { progress, yearly, orderCats, suggestTarget, nameToCommit, hiddenSpend, type Target } from './budget/plan';
import { monthShort } from '@/lib/core/months';
import { athensToday } from '@/lib/core/time';
import { overdueWord, pendingWord, overWord, sumCents } from '@/lib/expenses/attention';
import { STR_BUSINESS_FROM, STR_BUSINESS_LABELS } from '@/lib/facts/strBusiness';
import { YIELD_SHORT_LABELS, YIELD_PRE_TAX_SUB } from '@/lib/facts/labels';
import { useAppEn } from '@/lib/i18n/appEn';
import type { BudgetEn } from '@/lib/i18n/en/app/budget';

/** Από πόσα βραχυχρόνια και πάνω η εκμίσθωση είναι επιχειρηματική (39Α ΚΦΕ). */

// ── Η ΔΙΑΤΑΞΗ ΔΥΟ ΣΤΗΛΩΝ ΚΡΙΝΕΤΑΙ ΑΠΟ ΤΟ ΠΛΑΤΟΣ, ΜΙΑ ΦΟΡΑ ─────────────────────
// Η δεξιά στήλη δεν είναι αντίγραφο της αριστερής: εκεί ζουν το ετήσιο και οι
// επαναλαμβανόμενες, που στο τηλέφωνο μπαίνουν στο «Περισσότερα». Με CSS θα
// έπρεπε να αποδοθούν δύο φορές· εδώ αποδίδονται μία, στη σωστή θέση.
const WIDE = '(min-width: 1024px)';
const subWide = (cb: () => void) => {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const m = window.matchMedia(WIDE); m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};
const useWide = () => useSyncExternalStore(subWide, () => !!window.matchMedia?.(WIDE).matches, () => false);

// Η ουδέτερη ράβδος: ήρεμη όσο δεν υπάρχει υπέρβαση. Η υπέρβαση παίρνει --negative.
const BAR_FILL = 'color-mix(in srgb, var(--text-primary) 42%, transparent)';

const NOTE = 'Τα σύνολα μετρούν λογαριασμούς και δαπάνες μαζί, στον μήνα της ημερομηνίας τους. Όσα δεν έχουν πληρωθεί μετρούν κι αυτά και σημειώνονται «εκκρεμεί».';

const Chevron = ({ dir = 'right', size = 16 }: { dir?: 'right' | 'left' | 'down'; size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
    style={{ transform: dir === 'left' ? 'rotate(180deg)' : dir === 'down' ? 'rotate(90deg)' : 'none', transition: 'transform 0.18s', flexShrink: 0 }}>
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

// Η ΕΠΙΚΕΦΑΛΙΔΑ ΚΑΡΤΑΣ ΕΙΝΑΙ ΤΟ ΚΟΙΝΟ `SecHdr` («πιο απλό», 29/11/2026), ίδια με
// τα Συμβόλαια δίπλα. Ηταν δική της `CardHead`, τέταρτη μορφή της ίδιας κεφαλίδας.

export default function BillsBudget({ propertyId, userId = '', profileType = 'individual', onScan, onOpenLedger, onOpenContracts }: Props) {
  const b = useBudget({ propertyId, userId, profileType });
  // Η ΑΓΓΛΙΚΗ ΟΘΟΝΗ (lib/i18n/en/app/budget.ts). Στα ελληνικά `null`.
  const B = useAppEn('budget');
  const SB = B ? B.strBusiness : STR_BUSINESS_LABELS;
  const payerText = (p: string) => (B ? B.payers[(PAYERS as readonly string[]).indexOf(p)] ?? p : p);
  const {
    isPro, budgets, catMonth, overBudget, _curYm, income, loanMonthly, rentalMode, strNights, fixed, yearEnd, viewYear, monthItems,
    invReturns, strPropCount, strBusiness, taxPctAuto, loading, saving,
    demoBusy, setMonthOffset, collapsed, toggleCollapse, updateBudget, labelOverrides, activeCats, hiddenBaseCats,
    catBudget, masterBudget, addCategory, removeCategory, restoreCategory, demoIds, demo, setDemo,
    removeDemo, renameCategory, catText, excludedMap, excludeItem, unexcludeItem, patchExcl, exclAmountOf, catForecast,
    forecastTotal, yearBars, catYtd, weekCats, weekTotalV, weekMax, rolloverOn, hasPrevMonth, carryIn,
    adjAvailable, _prevLabel, isCurMonth, viewYm, viewActuals, viewActualTotal, viewRecordedTotal, viewMonthLabel, viewItems,
    canGoNewer, canGoOlder, committedBills, hasIncome, insights, dismissSuggestion,
    targetSuggestions, notifyOn, isSTR, strPlatformPct, strMgmtPct, strTaxPct, waterfall, incomeDeductions,
    loadError, attention, monthsElapsed, isOverCat, retry, exclAmtDraft, setExclAmtDraft,
    monthTotals,
  } = b;

  const wide = useWide();
  const [sheetKey, setSheetKey] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [targetOpen, setTargetOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [showIdle, setShowIdle] = useState(false);
  const moreOpen = !collapsed.has('more');

  // ── ΣΚΕΛΕΤΟΣ: ΤΟ ΣΧΗΜΑ ΤΗΣ ΟΘΟΝΗΣ, ΟΧΙ ΣΠΙΝΕΡ ─────────────────────────────
  if (loading) {
    return (
      <div className="bud" aria-busy="true">
        <Skeleton h={36} w={240} r={8} style={{ marginBottom: T.sp.lg }} />
        <div className="bud-grid">
          <div className="bud-col ds-flow"><Skeleton h={168} r={T.radius.card} /><Skeleton h={320} r={T.radius.card} /></div>
          <div className="bud-col ds-flow"><Skeleton h={120} r={T.radius.card} /></div>
        </div>
        <BudgetStyles />
      </div>
    );
  }

  const newExpense = onScan ? <Btn variant="primary" onClick={onScan} className="bud-new">{B ? B.newExpense : 'Νέα δαπάνη'}</Btn> : null;

  // ── ΚΕΦΑΛΙΔΑ ───────────────────────────────────────────────────────────
  // Το «προφίλ ιδιώτη» έφυγε: δεν είναι πληροφορία προϋπολογισμού. Η σημείωση
  // των τριακοσίων εικονοστοιχείων έγινε ⓘ δίπλα στον τίτλο. Τίτλος, μήνας και
  // κύρια ενέργεια σε ΕΝΑ πλέγμα: στο τηλέφωνο ο τίτλος πάνω και από κάτω ο
  // μήνας με το κουμπί, από τα 1.024 και τα τρία σε μία σειρά.
  const header = (
    <div className="ds-head page-head bud-head">
      <h1 className="ds-title page-title bud-title">
        {B ? B.title : FIN_VIEWS.budget}<span className="bud-title-info"><InfoDot text={B ? B.note : NOTE} label={B ? B.howWeCount : 'Πώς μετράμε'} /></span>
      </h1>
      {!loadError && (
        <div className="bud-month" role="group" aria-label={B ? B.monthGroup : 'Μήνας'}>
          <IconBtn onClick={() => canGoOlder && setMonthOffset(o => o - 1)} disabled={!canGoOlder} label={B ? B.prevMonth : 'Προηγούμενος μήνας'}><Chevron dir="left" size={18} /></IconBtn>
          <span className="bud-month-label" aria-live="polite">
            <span className="bud-m-long">{viewMonthLabel}</span>
            <span className="bud-m-short" aria-hidden="true">{`${(B ? B.monthShort : monthShort)(Number(viewYm.slice(5, 7)) - 1)} ${viewYm.slice(0, 4)}`}</span>
          </span>
          <IconBtn onClick={() => canGoNewer && setMonthOffset(o => o + 1)} disabled={!canGoNewer} label={B ? B.nextMonth : 'Επόμενος μήνας'}><Chevron size={18} /></IconBtn>
          {!isCurMonth && <button type="button" className="bud-textbtn" onClick={() => setMonthOffset(0)}>{B ? B.today : 'Σήμερα'}</button>}
          {saving && <span style={{ ...TT.caption, marginLeft: T.sp.sm }}>{B ? B.saving : 'Αποθήκευση…'}</span>}
        </div>
      )}
      {newExpense}
    </div>
  );

  // ── ΣΦΑΛΜΑ: ΚΑΝΕΝΑ ΜΗΔΕΝΙΚΟ, ΚΑΝΕΝΑ ΠΑΡΑΔΕΙΓΜΑ ───────────────────────────
  if (loadError) {
    return (
      <div className="bud ds-flow">
        {header}
        <Section>
          <div role="alert" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: T.sp.md }}>
            <h2 style={{ ...TT.h2, margin: 0 }}>{B ? B.loadFailedTitle : 'Δεν φορτώθηκε ο προϋπολογισμός'}</h2>
            <p style={{ ...TT.body, color: 'var(--text-secondary)', margin: 0 }}>
              {B ? B.loadFailedBody : 'Τα ποσά δεν είναι μηδέν, απλώς δεν τα βλέπουμε τώρα. Έλεγξε τη σύνδεση και δοκίμασε ξανά.'}
            </p>
            <Btn variant="secondary" onClick={retry}>{B ? B.retry : 'Δοκίμασε ξανά'}</Btn>
          </div>
        </Section>
        <BudgetStyles />
      </div>
    );
  }

  const hasHistory = monthItems.length > 0 || Object.keys(monthTotals).length > 0;
  const hasAnyTarget = masterBudget != null || activeCats.some(c => catBudget(c.key) != null);
  const isEmpty = !demo && !hasHistory && !hasAnyTarget;
  const priorTotals = [1, 2, 3].map(k => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - k); return monthTotals[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`] || 0; });
  const suggestedTotal = suggestTarget(priorTotals);

  // ── ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΚΑΙ ΤΑ ΠΑΛΙΑ ΔΕΙΓΜΑΤΑ ────────────────────────────────────
  // ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΑΝΟΙΓΕΙ ΣΕ ΠΑΡΑΘΥΡΟ (feedback χρήστη, 23/11/2026). Γέμιζε το
  // ίδιο το ταμπλό με ψεύτικα ποσά, πάνω από μία λωρίδα «Βλέπεις ένα
  // παράδειγμα»: ο χρήστης δεν ήξερε πια ποια νούμερα είναι δικά του. Τώρα το
  // παράδειγμα ζει μέσα σε παράθυρο με δικό του τίτλο και πίσω του η οθόνη
  // μένει όπως ήταν, άδεια. Τα δεδομένα του παραδείγματος είναι τα ίδια.
  const demoBar = demoIds.length > 0 && !demo ? (
    <div className="bud-note">
      <span style={{ ...TT.bodySm, color: 'var(--text-secondary)', flex: '1 1 200px' }}>{B ? B.demoLeftover : 'Υπάρχουν δαπάνες δείγματος από παλιότερη έκδοση της εφαρμογής.'}</span>
      <Btn variant="secondary" onClick={removeDemo} disabled={demoBusy}>{demoBusy ? (B ? B.removing : 'Αφαίρεση…') : (B ? B.removeSample : 'Αφαίρεση δείγματος')}</Btn>
    </div>
  ) : null;

  // ── ΚΕΝΗ ΚΑΤΑΣΤΑΣΗ: ΑΠΟ ΚΕΝΟ ΣΧΕΔΙΟ, ΧΩΡΙΣ ΕΦΕΥΡΕΜΕΝΟΥΣ ΣΤΟΧΟΥΣ ─────────────
  const emptyCard = (
    <Section>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: T.sp.md }}>
        <h2 style={{ ...TT.h2, margin: 0 }}>{B ? B.emptyTitle : 'Ξεκίνα με έναν μηνιαίο στόχο'}</h2>
        <p style={{ ...TT.body, color: 'var(--text-secondary)', margin: 0 }}>
          {B ? B.emptyBody : 'Βάλε πόσα θέλεις να ξοδεύεις τον μήνα για το ακίνητο ή καταχώρησε την πρώτη δαπάνη με τη «Νέα δαπάνη». Θα βλέπεις εδώ πού πάνε τα χρήματα.'}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: T.sp.md, flexWrap: 'wrap' }}>
          <Btn variant="secondary" onClick={() => setTargetOpen(true)}>{B ? B.setTarget : 'Ορισμός μηνιαίου στόχου'}</Btn>
          <LinkBtn tone="quiet" onClick={() => setDemo(true)}>{B ? B.seeExample : 'Δες ένα παράδειγμα'}</LinkBtn>
        </div>
      </div>
    </Section>
  );

  // ── 2. «ΞΟΔΕΨΕΣ X ΑΠΟ Y» ───────────────────────────────────────────────────
  const withEstimates = isCurMonth && viewActualTotal - viewRecordedTotal > 0.005;
  const prog = progress(viewActualTotal, masterBudget);
  // ΕΝΑ ΝΟΥΜΕΡΟ ΠΑΓΙΩΝ ΣΤΗΝ ΟΘΟΝΗ: το «Πάγια ανά μήνα» των Συμβολαίων
  // (`fixedCostsOf`) όταν υπάρχει, αλλιώς τα πάγια που χρεώθηκαν τον μήνα.
  const heroFixed = fixed.perMonth > 0 ? fixed.perMonth : committedBills;
  const available = income - incomeDeductions - heroFixed - loanMonthly;
  const parts = [
    { l: B ? B.parts.deductions : 'κρατήσεις εσόδου', v: incomeDeductions },
    { l: B ? B.parts.fixed : 'πάγια', v: heroFixed },
    { l: B ? B.parts.loan : 'δόση δανείου', v: loanMonthly },
  ].filter(p => p.v > 0.004);
  const listOf = (xs: string[]) => B ? B.list(xs) : xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} και ${xs[xs.length - 1]}`;
  // ── ΤΟ ΜΕΓΑΛΟ ΝΟΥΜΕΡΟ ΕΙΝΑΙ ΤΟ ΔΙΑΘΕΣΙΜΟ (σχεδιασμός «χρήματα», 12/2026) ──
  // Στον τρέχοντα μήνα η κάρτα απαντά πρώτα «τι μένει»: εισπράξεις, πάγια και
  // δόση σε τρεις ορατές γραμμές που αθροίζουν στο ποσό από πάνω. Το «Αναλογεί
  // στον μήνα» (δαπάνες έναντι στόχου) γίνεται υπογραμμή με τη ράβδο του.
  const cashHero = isCurMonth && (hasIncome || heroFixed + loanMonthly > 0);
  const cashTitle = hasIncome ? (isPro ? (B ? B.cashLabel.pro : 'Ταμειακή ροή του μήνα') : (B ? B.cashLabel.owner : 'Διαθέσιμο του μήνα')) : (B ? B.cashLabel.cost : 'Μηνιαίο κόστος ακινήτου');
  // Χωρίς φόρο βραχυχρόνιας και χωρίς ποσοστό που έγραψε ο ίδιος: καμία γραμμή «κράτηση 0,00€».
  const noTaxReserve = strBusiness && !!waterfall && !(waterfall.taxReserve > 0);
  const cashInfo = B ? `${hasIncome
    ? B.cashInfo.income(rentalMode === 'short_term', feAuto(income), listOf(parts.map(p => `${p.l} ${feAuto(p.v)}`)))
    : B.cashInfo.costs(listOf(parts.map(p => `${p.l} ${feAuto(p.v)}`)))} ${hasIncome
    ? (noTaxReserve ? `${SB.before}.` : waterfall ? B.cashInfo.waterfall : B.cashInfo.rent)
    : B.cashInfo.fixed}` : `${hasIncome
    ? `${rentalMode === 'short_term' ? 'Εισπράξεις' : 'Ενοίκιο'} ${feAuto(income)}${parts.length ? ` μείον ${listOf(parts.map(p => `${p.l} ${feAuto(p.v)}`))}` : ''}.`
    : `${listOf(parts.map(p => `${p.l} ${feAuto(p.v)}`))}.`} ${hasIncome
    ? (noTaxReserve ? `${SB.before}. Ενδεικτικό.` : waterfall ? 'Εισπράξεις μετά την προμήθεια και την εκτίμηση φόρου, μείον πάγια και δόση δανείου. Ενδεικτικό.' : 'Ενοίκιο του μήνα μείον πάγια και δόση δανείου, προ φόρου. Ενδεικτικό.')
    : 'Τα πάγια του μήνα (ρεύμα, νερό, θέρμανση, τηλέφωνο, ασφάλεια, συνδρομές, κοινόχρηστα) και η δόση του δανείου.'}`;
  // Οι τρεις γραμμές αθροίζουν ακριβώς στο `safeRaw` (useBudget): καθαρές
  // εισπράξεις μείον πάγια μείον δόση.
  const heroLines = [
    { k: 'in', l: B ? B.heroLines.income : 'Εισπράξεις', v: income - incomeDeductions },
    { k: 'fixed', l: B ? B.heroLines.fixed : 'Πάγια', v: -heroFixed },
    { k: 'loan', l: B ? B.heroLines.loan : 'Δόση', v: -loanMonthly },
  ];
  const spentLabel = (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {withEstimates ? (B ? B.forMonth : 'Αναλογεί στον μήνα') : (B ? B.spent : 'Ξόδεψες')}
      {withEstimates && <InfoDot label={B ? B.whereFrom : 'Από τι βγαίνει'} text={B ? B.breakdown(feAuto(viewRecordedTotal), feAuto(viewActualTotal - viewRecordedTotal)) : `Καταχωρημένες ${feAuto(viewRecordedTotal)} · μηνιαίο μερίδιο όσων δεν καταχωρήθηκαν ${feAuto(viewActualTotal - viewRecordedTotal)}`} />}
    </span>
  );
  const progressBlock = prog ? (
    <>
      <div className={`bud-bar${cashHero ? '' : ' bud-bar-lg'}`} aria-hidden="true">
        <span style={{ width: `${prog.bar}%`, background: prog.over ? 'var(--negative)' : BAR_FILL }} />
      </div>
      <div className="bud-hero-cap">
        <span className="bud-num">{B ? B.ofTarget(fpRate(prog.pct)) : `${fpRate(prog.pct)} του στόχου`}</span>
        <span className="bud-num" style={{ color: prog.over ? 'var(--negative)' : 'var(--text-secondary)', fontWeight: 600 }}>
          {prog.over ? (B ? B.over(feAuto(-prog.left)) : `Υπέρβαση ${feAuto(-prog.left)}`) : (B ? B.left(feAuto(prog.left)) : `Μένουν ${feAuto(prog.left)}`)}
        </span>
      </div>
    </>
  ) : (
    <div style={{ marginTop: T.sp.md }}>
      <Btn variant="secondary" onClick={() => setTargetOpen(true)}>{B ? B.setTarget : 'Ορισμός μηνιαίου στόχου'}</Btn>
    </div>
  );
  const paceLine = isCurMonth && Math.abs(forecastTotal - viewActualTotal) > 0.005 && (
    <div style={{ ...TT.caption, marginTop: T.sp.sm }}>{B ? B.pace : 'Με τον ρυθμό ως τώρα, ο μήνας κλείνει στα '}<span className="bud-num">{feAuto(forecastTotal)}</span>.</div>
  );
  const carryLine = isCurMonth && rolloverOn && hasPrevMonth && carryIn !== 0 && (
    <div style={{ ...TT.caption, marginTop: T.sp.xs }}>
      {B ? B.carry(_prevLabel) : `Μεταφορά από τον ${_prevLabel} `}<span className="bud-num">{carryIn > 0 ? '+' : ''}{feAuto(carryIn)}</span>{B ? B.available : ' · πραγματικά διαθέσιμα '}<span className="bud-num">{feAuto(adjAvailable)}</span>
    </div>
  );
  const hero = cashHero ? (
    <Section>
      <div className="bud-hero-top">
        <span className="ds-label bud-label">
          {cashTitle}<InfoDot text={cashInfo} />
        </span>
        {masterBudget != null && <button type="button" className="bud-textbtn" onClick={() => setTargetOpen(true)}>{B ? B.changeTarget : 'Αλλαγή στόχου'}</button>}
      </div>
      <div className="bud-hero-fig">
        <span className="ds-big" style={{ color: available < 0 ? 'var(--negative)' : 'var(--text-primary)' }}>{feSigned(available)}</span>
      </div>
      <dl className="bud-lines">
        {heroLines.map(r => (
          <div key={r.k} className="bud-kv">
            <dt>{r.l}</dt>
            <dd className="bud-num" style={{ color: 'var(--text-primary)' }}>{r.v > 0 ? `+${feAuto(r.v)}` : feSigned(r.v)}</dd>
          </div>
        ))}
      </dl>
      <div className="bud-sub">
        <div className="bud-kv">
          <span style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>{spentLabel}</span>
          <span className="bud-num" style={{ ...TT.bodySm, color: 'var(--text-primary)', fontWeight: 600 }}>
            {feAuto(viewActualTotal)}{masterBudget != null ? <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}> / {feAuto(masterBudget)}</span> : <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}> · {B ? B.noTarget : 'χωρίς στόχο'}</span>}
          </span>
        </div>
        {prog ? progressBlock : (
          <button type="button" className="bud-textbtn bud-sub-btn" onClick={() => setTargetOpen(true)}>{B ? B.setTarget : 'Ορισμός μηνιαίου στόχου'}</button>
        )}
        {paceLine}{carryLine}
      </div>
    </Section>
  ) : (
    <Section>
      <div className="bud-hero-top">
        <span className="ds-label bud-label">{spentLabel}</span>
        {masterBudget != null && <button type="button" className="bud-textbtn" onClick={() => setTargetOpen(true)}>{B ? B.changeTarget : 'Αλλαγή στόχου'}</button>}
      </div>
      <div className="bud-hero-fig">
        <span className="ds-big">{feAuto(viewActualTotal)}</span>
        <span style={{ ...TT.body, color: 'var(--text-secondary)' }}>{masterBudget != null ? <>{B ? B.of : 'από '}<span className="bud-num">{feAuto(masterBudget)}</span></> : (B ? B.noTarget : 'χωρίς στόχο')}</span>
      </div>
      {progressBlock}{paceLine}{carryLine}
    </Section>
  );

  // ── 3. «ΘΕΛΟΥΝ ΤΗΝ ΠΡΟΣΟΧΗ ΣΟΥ» ──────────────────────────────────────────
  // Τέσσερις στοιβαγμένες λωρίδες υπέρβασης έγιναν γραμμές, με τον ρυθμό των
  // κατηγοριών: λέξη αριστερά, ποσό δεξιά, βελάκι. Κάθε γραμμή ανοίγει τις
  // Δαπάνες ήδη φιλτραρισμένες.
  //
  // ΕΝΑ ΧΡΟΝΙΚΟ ΠΛΑΙΣΙΟ: ΣΗΜΕΡΑ. Τα ληξιπρόθεσμα και τα εκκρεμή είναι πάντα
  // σημερινά· η υπέρβαση ακολουθούσε τον μήνα που κοιτάς και η κάρτα έδειχνε
  // σημερινές οφειλές δίπλα στην υπέρβαση του Οκτωβρίου. Μετρά πλέον κι αυτή
  // τον τρέχοντα μήνα και η κάρτα το λέει.
  const attnRows: { key: string; label: string; amount: number | null; tone: string; go: () => void }[] = [];
  if (attention.overdue.n > 0) attnRows.push({ key: 'overdue', label: B ? B.overdue(attention.overdue.n) : overdueWord(attention.overdue.n), amount: attention.overdue.sum, tone: 'var(--warning)', go: () => onOpenLedger?.({ kind: 'overdue' }) });
  if (attention.pending.n > 0) attnRows.push({ key: 'pending', label: B ? B.pending(attention.pending.n) : pendingWord(attention.pending.n), amount: attention.pending.sum, tone: 'var(--text-tertiary)', go: () => onOpenLedger?.({ kind: 'pending' }) });
  // ΕΝΑΣ ΑΡΙΘΜΟΣ ΥΠΕΡΒΑΣΗΣ ΣΤΗΝ ΟΘΟΝΗ. Το άθροισμα των υπερβάσεων ανά κατηγορία
  // (+251€) διαφωνούσε με την «Υπέρβαση 129,99€» της κάρτας από πάνω, που είναι
  // σύνολο έναντι στόχου. Η γραμμή λέει μόνο πόσες· τα ποσά είναι στη λίστα.
  if (overBudget.length > 0) attnRows.push({ key: 'over', label: B ? B.overCats(overBudget.length) : overWord(overBudget.length), amount: null, tone: 'var(--negative)',
    go: () => onOpenLedger?.({ kind: 'buckets', buckets: overBudget.map(c => c.key), month: _curYm, label: overBudget.map(c => c.label).join(', ') }) });
  const strWarn = !isPro && strPropCount >= STR_BUSINESS_FROM;
  // «Ανεξόφλητες» μόνο όταν όλες οι γραμμές είναι ανεξόφλητες· αλλιώς ουδέτερο.
  const attnTitle = !strWarn && attnRows.length > 0 && attnRows.every(r => r.key !== 'over') ? (B ? B.unpaid : UNPAID_LABEL) : (B ? B.attention : 'Θέλουν προσοχή');
  const attentionBlock = (attnRows.length > 0 || strWarn) ? (
    <Section label={attnTitle}>
      <div>
        {attnRows.length > 0 && (
          <ul className="bud-cats">
            {attnRows.map(r => (
              <li key={r.key}>
                <button type="button" className="bud-row" onClick={r.go} disabled={!onOpenLedger}>
                  <span aria-hidden="true" className="bud-dot" style={{ background: r.tone }} />
                  <span className="bud-row-label">{r.label}</span>
                  <span className="bud-row-amt bud-num">{r.amount != null ? feAuto(r.amount) : ''}</span>
                  <span className="bud-row-chev" aria-hidden="true"><Chevron size={16} /></span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {notifyOn && overBudget.length > 0 && <div style={{ ...TT.caption, marginTop: T.sp.sm }}>{B ? B.reminder : 'Θα λάβεις υπενθύμιση με email και στο Ημερολόγιο.'}</div>}
        {strWarn && (
          <p style={{ ...TT.bodySm, margin: attnRows.length ? `${T.sp.md}px 0 0` : 0 }}>
            {B ? (() => { const [a, s, c] = B.strWarn(strPropCount, STR_BUSINESS_FROM); return <>{a}<strong style={{ color: 'var(--text-primary)' }}>{s}</strong>{c}</>; })() : <>
            Έχεις <strong style={{ color: 'var(--text-primary)' }}>{strPropCount} βραχυχρόνια ακίνητα</strong>. Από {STR_BUSINESS_FROM} και πάνω η δραστηριότητα θεωρείται επιχειρηματική, με υποχρεώσεις ΦΠΑ, ΕΦΚΑ και προκαταβολής φόρου. Δες τη Λογιστική ή ρώτα τον λογιστή σου.</>}
          </p>
        )}
      </div>
    </Section>
  ) : null;

  // ── 4. ΟΙ ΚΑΤΗΓΟΡΙΕΣ, ΠΑΝΤΑ ΑΝΟΙΧΤΕΣ ───────────────────────────────────────
  // ΟΙ ΚΡΥΜΜΕΝΕΣ ΣΕ ΜΙΑ ΗΣΥΧΗ ΓΡΑΜΜΗ (επανέλεγχος PR 576). Η απόκρυψη αφορά τη
  // γραμμή και τον στόχο· τα χρήματα όμως ξοδεύτηκαν. Ό,τι ανήκει σε κρυμμένη
  // ή αφαιρεμένη κατηγορία μαζεύεται σε μία γραμμή χωρίς στόχο και χωρίς
  // ράβδο, ώστε η λίστα να αθροίζει στο «Ξόδεψες». Ο στόχος του μήνα και το
  // πλήθος των υπερβάσεων μετρούν μόνο τις ορατές κατηγορίες.
  const hiddenSum = hiddenSpend(viewActuals, activeCats.map(c => c.key));
  const rows = activeCats.map(c => {
    const actual = viewActuals[c.key] || 0;
    const target = catBudget(c.key);
    const projectedOver = isCurMonth && target != null && target > 0 && !isOverCat(c.key, actual)
      && categoryStatus(target, actual, catForecast(c.key)) === 'projected_over';
    return { key: c.key, label: c.label, actual, target, projectedOver };
  });
  const { active, idle } = orderCats(rows);
  const catRow = (r: typeof rows[number]) => {
    const p = progress(r.actual, r.target);
    const over = !!p?.over;
    // Η υπέρβαση τη λένε η κόκκινη ράβδος και το κόκκινο ποσό· γραμμένη και ως
    // τρίτη σειρά ήταν το ίδιο πράγμα τρεις φορές. Μένει μόνο για τον αναγνώστη
    // οθόνης. Η πρόβλεψη δεν φαίνεται αλλού, οπότε κρατά τη λέξη της.
    const status = !over && r.projectedOver ? (B ? B.projectedOver : 'προβλεπόμενη υπέρβαση') : '';
    return (
      // ΤΟ ΚΟΥΜΠΙ ΕΙΝΑΙ ΤΟ ΟΝΟΜΑ, Η ΕΠΙΦΑΝΕΙΑ ΕΙΝΑΙ ΟΛΗ Η ΣΕΙΡΑ. Ως κουμπί σε όλη
      // τη σειρά, ο αναγνώστης οθόνης διάβαζε «Υπηρεσίες και ΕΝΦΙΑ12,95€χωρίς
      // στόχο» σε μία λέξη και η δεξιά άκρη κάθε σειράς περνούσε κάτω από τη
      // Νόα στην κύλιση (e2e-noa-cover). Τώρα το όνομα του κουμπιού είναι η
      // κατηγορία, τα ποσά είναι η περιγραφή του και το ::after απλώνει το
      // πάτημα σε όλη τη σειρά όπως πριν.
      <li key={r.key} className="bud-cat">
        <button type="button" className="bud-cat-name" aria-haspopup="dialog" aria-describedby={`bud-amt-${r.key}`} onClick={() => setSheetKey(r.key)}>{r.label}</button>
        <span id={`bud-amt-${r.key}`} className="bud-cat-amt bud-num">
          <span style={{ color: over ? 'var(--negative)' : r.actual > 0 ? 'var(--text-primary)' : 'var(--text-tertiary)', fontWeight: r.actual > 0 ? 600 : 400 }}>{feAuto(r.actual)}</span>
          {r.target != null && <span style={{ color: 'var(--text-tertiary)' }}> / {feAuto(r.target)}</span>}
          {over && <span className="sr-only">{B ? B.overSr(feAuto(r.actual - (r.target ?? 0))) : `, υπέρβαση ${feAuto(r.actual - (r.target ?? 0))}`}</span>}
          {!p && <span className="sr-only">{B ? B.noTargetSr : ', χωρίς στόχο'}</span>}
          {status && <span className="sr-only">, {status}</span>}
        </span>
        <span className="bud-cat-chev" aria-hidden="true"><Chevron size={16} /></span>
        <span className="bud-cat-line" aria-hidden="true">
          {p
            ? <span className="bud-bar"><span style={{ width: `${p.bar}%`, background: over ? 'var(--negative)' : BAR_FILL }} /></span>
            : <span style={{ ...TT.caption }}>{B ? B.noTarget : 'χωρίς στόχο'}</span>}
        </span>
        {status && <span className="bud-cat-status" aria-hidden="true" style={{ color: 'var(--text-tertiary)' }}>{status}</span>}
      </li>
    );
  };
  const categories = (
    <Section label={<>{B ? B.byCategory : 'Ανά κατηγορία'}{<InfoDot text={B ? B.byCategoryInfo : 'Πάτησε μια κατηγορία για να δεις τις κινήσεις της, να αλλάξεις τον στόχο ή να εξαιρέσεις κάτι. Οι αλλαγές αποθηκεύονται μόνες τους.'} />}</>}>
      <ul className="bud-cats">
        {active.map(catRow)}
        {showIdle && idle.map(catRow)}
        {hiddenSum > 0.004 && (
          <li className="bud-hidden-row">
            <span>{B ? B.hiddenCats : 'Κρυμμένες κατηγορίες'}</span>
            <span className="bud-num">{feAuto(hiddenSum)}</span>
          </li>
        )}
      </ul>
      {active.length === 0 && !showIdle && <p style={{ ...TT.bodySm, margin: 0 }}>{B ? B.noActivity : 'Καμία κίνηση αυτόν τον μήνα.'}</p>}
      {/* Η ΚΥΡΙΑ ΕΝΕΡΓΕΙΑ ΠΡΩΤΗ, ΑΡΙΣΤΕΡΑ. Στο τηλέφωνο η κάτω δεξιά γωνία ανήκει
          στο πλωτό κουμπί της Νόας: δεξιά στοιχισμένο, το «+ Νέα κατηγορία»
          καθόταν από κάτω του (e2e-noa-cover). Στον υπολογιστή η σειρά αντιστρέφεται. */}
      <div className="bud-cats-foot">
        <button type="button" className="bud-textbtn bud-textbtn-accent" onClick={() => setAddOpen(true)}>{B ? B.newCategory : 'Νέα κατηγορία'}</button>
        {idle.length > 0 && (
          <button type="button" className="bud-textbtn" onClick={() => setShowIdle(v => !v)} aria-expanded={showIdle}>
            {showIdle ? (B ? B.fewer : 'Λιγότερες κατηγορίες') : (B ? B.showIdle(idle.length) : `Εμφάνιση ${idle.length} χωρίς κινήσεις`)}
          </button>
        )}
      </div>
    </Section>
  );

  // ── Η ΚΑΤΗΓΟΡΙΑ ΣΕ ΦΥΛΛΟ ────────────────────────────────────────────────────
  const sheetCat = sheetKey ? activeCats.find(c => c.key === sheetKey) ?? null : null;
  // ΤΟ ΟΝΟΜΑ ΓΡΑΦΕΤΑΙ ΣΕ ΠΡΟΣΧΕΔΙΟ (ανασκόπηση PR 576). Αποθηκευόταν σε κάθε
  // πλήκτρο, κομμένο: το κενό μετά από λέξη χανόταν και το «Θέρμανση σπιτιού»
  // δεν γραφόταν ποτέ. Αποθηκεύεται στην έξοδο από το πεδίο ή στο «Τέλος».
  const commitName = () => {
    if (sheetCat && nameDraft != null) { const v = nameToCommit(nameDraft, sheetCat.label); if (v) renameCategory(sheetCat.key, v); }
    setNameDraft(null);
  };
  const closeSheet = () => { commitName(); setSheetKey(null); };
  const sheet = sheetCat && (() => {
    const key = sheetCat.key;
    const target = catBudget(key);
    const actual = viewActuals[key] || 0;
    const items = viewItems.filter(it => it.catKey === key).sort((a, z) => (a.date < z.date ? 1 : -1));
    const hist = [1, 2, 3].map(k => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - k); return catMonth[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`]?.[key] || 0; });
    const sug = suggestTarget(hist);
    return (
      <Modal open onClose={closeSheet} size="sm" title={sheetCat.label}
        subtitle={<span className="bud-num">{feAuto(actual)}{target != null ? (B ? B.ofTargetSub(feAuto(target)) : ` από ${feAuto(target)}`) : (B ? B.noTargetSub : ', χωρίς στόχο')}</span>}
        footer={<>
          {/* Η ΑΦΑΙΡΕΣΗ ΛΕΕΙ ΤΙ ΑΦΑΙΡΕΙ, ΜΕ ΚΟΚΚΙΝΟ, ΜΑΚΡΙΑ ΑΠΟ ΤΟ «ΤΕΛΟΣ». Δεν
              ρωτά: η αναίρεση έρχεται με το μήνυμα (removeCategory). */}
          <span className="bud-sheet-danger">
            <button type="button" className="bud-textbtn bud-textbtn-danger" onClick={() => { setNameDraft(null); setSheetKey(null); removeCategory(key); }}>{B ? B.removeCategory : 'Αφαίρεση κατηγορίας'}</button>
          </span>
          <Btn variant="primary" onClick={closeSheet}>{B ? B.done : 'Τέλος'}</Btn>
        </>}>
        <div style={{ display: 'grid', gap: T.sp.md }}>
          <NumberInput label={B ? B.monthlyTarget : 'Μηνιαίος στόχος'} value={budgets[key] ?? ''} onChange={v => updateBudget(key, v)} suffix="€" optional min={0} />
          <div style={{ ...TT.caption, marginTop: -4 }}>
            {B ? B.leaveEmpty : 'Άφησε κενό για κατηγορία χωρίς στόχο.'}
            {sug != null && sug !== target && <> <LinkBtn onClick={() => updateBudget(key, String(sug))}>{B ? B.averageCta(feAuto(sug)) : `Βάλε τον μέσο όρο: ${feAuto(sug)}`}</LinkBtn></>}
          </div>
          <div onBlur={commitName}>
            <TextInput label={B ? B.name : 'Όνομα'} value={nameDraft ?? sheetCat.label} onChange={setNameDraft} />
          </div>
        </div>
        <div>
          <h3 style={{ ...TT.label, color: 'var(--text-primary)', margin: 0 }}>{B ? B.monthTx : 'Κινήσεις του μήνα'}</h3>
          <p style={{ ...TT.caption, margin: `2px 0 ${T.sp.sm}px` }}>{B ? B.monthTxHint : 'Κλείσε τον διακόπτη σε ό,τι δεν θέλεις να μετρά, π.χ. αν το πλήρωσε άλλος.'}</p>
          {items.length === 0
            ? <p style={{ ...TT.bodySm, margin: 0 }}>{B ? B.noTx : 'Καμία κίνηση σε αυτή την κατηγορία.'}</p>
            : <ul className="bud-items">{items.map(it => itemRow(it))}</ul>}
        </div>
      </Modal>
    );
  })();

  function itemRow(it: MonthItem) {
    const ex = excludedMap[it.id];
    const isEx = !!ex;
    const excl = exclAmountOf(it.id, it.amount);
    const partial = isEx && ex?.amount != null && ex.amount > 0 && ex.amount < it.amount;
    const label = catText(it.label);
    const name = `${label} ${fd(it.date)}`;
    const amtVal = exclAmtDraft[it.id] ?? (ex?.amount != null ? String(ex.amount) : '');
    return (
      <li key={it.id} className="bud-item">
        <div className="bud-item-row">
          <div style={{ minWidth: 0 }}>
            <div className="bud-ellipsis" style={{ ...TT.bodySm, color: isEx ? 'var(--text-tertiary)' : 'var(--text-primary)' }}>{label}</div>
            <div style={{ ...TT.caption }} className="bud-num">{fd(it.date)}{it.paid ? '' : (B ? B.pendingTag : ' · εκκρεμεί')}{isEx ? (partial ? (B ? B.countsOnly(feAuto(Math.max(0, it.amount - excl))) : ` · μετρά ${feAuto(Math.max(0, it.amount - excl))}`) : (B ? B.notCounted : ' · δεν μετρά')) : ''}</div>
          </div>
          <span className="bud-num" style={{ ...TT.bodySm, fontWeight: 600, color: isEx ? 'var(--text-tertiary)' : 'var(--text-primary)', textDecoration: isEx && !partial ? 'line-through' : 'none', whiteSpace: 'nowrap' }}>{feAuto(it.amount)}</span>
          <Toggle on={!isEx} ariaLabel={B ? B.countsToggle(name) : `${name}: μετρά στον προϋπολογισμό`}
            onChange={() => {
              if (isEx) { unexcludeItem(it.id); setExclAmtDraft(d => { const n = { ...d }; delete n[it.id]; return n; }); }
              // Χωρίς μήνυμα: ο διακόπτης ΕΙΝΑΙ η αναίρεση και το μήνυμα σκέπαζε τη λίστα.
              else excludeItem(it.id);
            }} />
        </div>
        {isEx && (
          <div className="bud-item-excl">
            <CustomSelect label={B ? B.reason : 'Λόγος'} value={ex?.payer ?? ''} onChange={v => patchExcl(it.id, { payer: v })}
              options={[{ value: '', label: B ? B.noReason : 'Χωρίς λόγο' }, ...PAYERS.map(p => ({ value: p, label: B ? B.paidBy(payerText(p)) : `Πληρώνει: ${p}` }))]} />
            <NumberInput label={B ? B.excludedAmount : 'Ποσό που εξαιρείται'} value={amtVal} suffix="€" optional min={0}
              onChange={v => { setExclAmtDraft(d => ({ ...d, [it.id]: v })); const n = Number(String(v).replace(',', '.')); patchExcl(it.id, { amount: Number.isFinite(n) && n > 0 ? n : undefined }); }} />
            <div style={{ ...TT.caption, gridColumn: '1 / -1' }}>{B ? B.emptyExcludes : 'Κενό ποσό: δεν μετρά καθόλου.'}</div>
          </div>
        )}
      </li>
    );
  }

  // ── ΣΤΟΧΟΣ ΜΗΝΑ ────────────────────────────────────────────────────────────
  const targetSheet = targetOpen && (
    <TargetSheet initial={budgets.total ?? (masterBudget != null ? String(masterBudget) : (suggestedTotal != null ? String(suggestedTotal) : ''))}
      suggested={suggestedTotal} hasExplicit={!!budgets.total} sumOfCats={(() => { const s = activeCats.map(c => catBudget(c.key)).filter((v): v is number => v != null); return s.length ? sumCents(s) : null; })()}
      onClose={() => setTargetOpen(false)} B={B}
      onSave={v => { updateBudget('total', v); setTargetOpen(false); notify(v ? (B ? B.targetSaved : 'Ο μηνιαίος στόχος αποθηκεύτηκε') : (B ? B.targetRemoved : 'Ο συνολικός στόχος αφαιρέθηκε')); }} />
  );

  // ── ΝΕΑ ΚΑΤΗΓΟΡΙΑ ────────────────────────────────────────────────────────────
  const addSheet = addOpen && (
    <AddCategorySheet hidden={hiddenBaseCats.map(c => ({ key: c.key, label: labelOverrides[c.key] ?? c.label }))}
      onClose={() => setAddOpen(false)} onAdd={n => { addCategory(n); setAddOpen(false); }} onRestore={k => { restoreCategory(k); setAddOpen(false); }} B={B} />
  );

  // ── ΕΤΗΣΙΑ ΕΙΚΟΝΑ ────────────────────────────────────────────────────────────
  // ΜΙΑ ΣΤΡΟΓΓΥΛΟΠΟΙΗΣΗ: τα ποσά από το ίδιο άθροισμα σε λεπτά με τις Δαπάνες,
  // χωρίς το στρογγύλεμα σε ευρώ του πυρήνα (2.527,00 έναντι 2.526,89).
  // Η ΧΡΟΝΙΑ ΤΟΥ ΜΗΝΑ ΠΟΥ ΒΛΕΠΕΙΣ (viewYm), ΟΧΙ ΤΟΥ ΡΟΛΟΓΙΟΥ. Στον Ιανουάριο,
  // πίσω στον Δεκέμβριο, η κάρτα λέει την περσινή χρονιά ολόκληρη.
  const yearLabel = String(viewYear);
  const closedYear = yearLabel < _curYm.slice(0, 4);
  const viewYtd = sumCents(Object.entries(monthTotals).filter(([ym]) => ym.startsWith(`${yearLabel}-`)).map(([, v]) => v));
  const viewMonths = viewYm.slice(0, 4) === _curYm.slice(0, 4) ? monthsElapsed : 12;
  const ytdTarget = masterBudget != null ? masterBudget * viewMonths : null;
  const ytdProg = progress(viewYtd, ytdTarget);
  const annualCard = (Object.keys(monthTotals).length > 0) && (
    <Section label={B ? B.annual : 'Ετήσια εικόνα'} aside={<span className="bud-num" style={{ ...TT.caption }}>{yearLabel}</span>}>
      {/* ΔΥΟ ΑΡΙΘΜΟΙ ΔΙΠΛΑ, ΣΤΟΙΧΙΣΜΕΝΟΙ ΑΡΙΣΤΕΡΑ: ως τώρα και ως το τέλος του
          έτους διαβάζονται μαζί· και η κάτω δεξιά γωνία μένει ελεύθερη για το
          πλωτό κουμπί της Νόας. */}
      <dl className="bud-annual">
        <div>
          <dt>{B ? B.ytd : 'Από την αρχή του έτους'}</dt>
          <dd className="bud-num"><strong style={{ color: 'var(--text-primary)' }}>{feAuto(viewYtd)}</strong>{ytdTarget != null && <span style={{ color: 'var(--text-tertiary)' }}> / {feAuto(ytdTarget)}</span>}</dd>
        </div>
        <div>
          {/* Κλειστό έτος: όλα είναι καταγραφές, όχι πρόβλεψη· χωρίς «≈». */}
          {closedYear
            ? <dt>{B ? B.yearRecorded : 'Καταχωρήθηκαν στο έτος'}</dt>
            : <dt style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{B ? B.yearForecast : 'Αναμένονται για το έτος'}<InfoDot text={B ? B.yearForecastInfo : 'Ανά μήνα: όσα καταχωρήθηκαν· στον τρέχοντα και στους επόμενους, για κάθε συμβόλαιο το μεγαλύτερο από το μηνιαίο του και όσα έχουν μπει, συν όσα έχουν μπει εκτός συμβολαίου.'} /></dt>}
          <dd className="bud-num" style={{ color: masterBudget != null && yearEnd > yearly(masterBudget) ? 'var(--negative)' : 'var(--text-primary)', fontWeight: 600 }}>{closedYear ? '' : '≈\u00a0'}{feAuto(yearEnd)}</dd>
        </div>
      </dl>
      {ytdProg && <div className="bud-bar" style={{ margin: `${T.sp.sm}px 0` }} aria-hidden="true"><span style={{ width: `${ytdProg.bar}%`, background: ytdProg.over ? 'var(--negative)' : BAR_FILL }} /></div>}
      {masterBudget != null && <div className="bud-kv"><span>{B ? B.yearTarget : 'Στόχος έτους'}</span><span className="bud-num">{feAuto(yearly(masterBudget))}</span></div>}
      {yearBars.some(x => x.value > 0 || (x.expected ?? 0) > 0) && <div style={{ marginTop: T.sp.lg }}><MonthBars data={yearBars} activeYm={viewYm} target={masterBudget} words={B ? B.chart : undefined} asOf={fd(athensToday())} /></div>}
      {catYtd.length > 0 && <div style={{ marginTop: T.sp.md }}><SplitTable slices={catYtd} words={B ? B.split : undefined} /></div>}
    </Section>
  );

  // ── ΕΠΑΝΑΛΑΜΒΑΝΟΜΕΝΕΣ ────────────────────────────────────────────────────────
  // Η κεφαλίδα λέει μόνο το μηνιαίο· το ετήσιο είναι ×12 του ΙΔΙΟΥ αθροίσματος,
  // όχι άθροισμα στρογγυλεμένων ετήσιων (1.728,00 έναντι 1.727,88).
  // ΕΝΑ ΝΟΥΜΕΡΟ ΜΕ ΤΑ ΣΥΜΒΟΛΑΙΑ (lib/billing/budget.ts, `fixedCostsOf`). Η
  // κεφαλίδα είναι το ίδιο «Πάγια ανά μήνα» που γράφει η καρτέλα Συμβόλαια· ό,τι
  // επαναλαμβάνεται χωρίς κατηγορία συμβολαίου φαίνεται χωριστά και δεν μπαίνει
  // στο άθροισμα.
  const every = (n: number) => n <= 1 ? (B ? B.cadence.monthly : 'Κάθε μήνα') : n === 2 ? (B ? B.cadence.bimonthly : 'Κάθε δύο μήνες') : n === 3 ? (B ? B.cadence.quarterly : 'Κάθε τρίμηνο') : n === 12 ? (B ? B.cadence.yearly : 'Κάθε χρόνο') : (B ? B.cadence.irregular : 'Ακανόνιστα');
  const known = fixed.cards.filter(c => c.known && (c.monthly ?? 0) > 0);
  const recurringCard = (known.length > 0 || fixed.uncontracted.length > 0) && (
    <Section label={<>{B ? B.recurring : 'Επαναλαμβανόμενες χρεώσεις'}{<InfoDot text={B ? B.recurringInfo : 'Τα πάγια που εντοπίζονται στις καταχωρημένες δαπάνες, όταν ο ίδιος πάροχος επαναλαμβάνεται σε πολλούς μήνες. Ίδιο ποσό με τα «Πάγια ανά μήνα» των Συμβολαίων.'} />}</>} aside={<span className="bud-num" style={{ ...TT.caption }}>{feAuto(fixed.perMonth)}{B ? B.perMonth : '/μήνα'}</span>}>
      <ul className="bud-list">
        {known.slice(0, wide ? 5 : 10).map(c => (
          <li key={c.kind} className="bud-list-row">
            <div style={{ minWidth: 0 }}>
              <div className="bud-ellipsis" style={{ ...TT.bodySm, color: 'var(--text-primary)' }}>{c.provider ? `${c.label} · ${c.provider}` : c.label}</div>
              <div style={{ ...TT.caption }}>{every(c.everyMonths)}</div>
            </div>
            <div style={{ textAlign: 'right' }} className="bud-num">
              <div style={{ ...TT.bodySm, color: 'var(--text-primary)', fontWeight: 600 }}>{feAuto(c.monthly ?? 0)}{B ? B.perMonth : '/μήνα'}</div>
              <div style={{ ...TT.caption }}>{feAuto(yearly(c.monthly ?? 0))}{B ? B.perYear : '/έτος'}</div>
            </div>
          </li>
        ))}
        {fixed.uncontracted.slice(0, 5).map(u => (
          <li key={u.key} className="bud-list-row">
            <div style={{ minWidth: 0 }}>
              <div className="bud-ellipsis" style={{ ...TT.bodySm, color: 'var(--text-primary)' }}>{catText(u.label)}</div>
              <div style={{ ...TT.caption }} className="bud-num">{every(u.everyMonths)} · {feAuto(u.monthly)}{B ? B.perMonth : '/μήνα'} · {B ? B.uncontracted : UW.tag}</div>
            </div>
            {onOpenContracts && <Btn variant="ghost" onClick={() => onOpenContracts()}>{B ? B.createContract : UW.create}</Btn>}
          </li>
        ))}
      </ul>
      {known.length > 1 && <div className="bud-kv" style={{ marginTop: T.sp.sm }}><span>{B ? B.allYear : 'Τον χρόνο, όλες μαζί'}</span><span className="bud-num" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{feAuto(yearly(fixed.perMonth))}</span></div>}
    </Section>
  );

  // ── ΤΑ ΥΠΟΛΟΙΠΑ, ΚΑΤΩ ΑΠΟ ΤΟ «ΠΕΡΙΣΣΟΤΕΡΑ» ──────────────────────────────────
  const weekCard = isCurMonth && weekTotalV > 0 && (
    <Section label={B ? B.week : 'Αυτή την εβδομάδα'} aside={<span className="bud-num" style={{ ...TT.caption }}>{feAuto(weekTotalV)}</span>}>
      <ul className="bud-list">
        {weekCats.map(c => (
          <li key={c.label} className="bud-week-row">
            <span className="bud-ellipsis" style={{ ...TT.bodySm, color: 'var(--text-primary)' }}>{c.label}</span>
            <span className="bud-bar" aria-hidden="true"><span style={{ width: `${(c.value / weekMax) * 100}%`, background: BAR_FILL }} /></span>
            <span className="bud-num" style={{ ...TT.bodySm, color: 'var(--text-primary)', fontWeight: 600, textAlign: 'right' }}>{feAuto(c.value)}</span>
          </li>
        ))}
      </ul>
    </Section>
  );

  const excludedHere = viewItems.filter(it => !!excludedMap[it.id]);
  const exclCard = excludedHere.length > 0 && (
    <Section label={<>{B ? B.exclusions(excludedHere.length) : `Εξαιρέσεις (${excludedHere.length})`}{<InfoDot text={B ? B.exclusionsInfo : 'Κινήσεις που δεν μετρούν στον προϋπολογισμό, π.χ. γιατί τις πλήρωσε άλλος. Εξαιρείς μια κίνηση από το φύλλο της κατηγορίας της.'} />}</>}>
      <ul className="bud-list">
        {excludedHere.map(it => (
          <li key={it.id} className="bud-list-row">
            <div style={{ minWidth: 0 }} id={`bud-ex-${it.id}`}>
              <div className="bud-ellipsis" style={{ ...TT.bodySm, color: 'var(--text-primary)' }}>{catText(it.label)}</div>
              <div style={{ ...TT.caption }} className="bud-num">{fd(it.date)}{B ? B.excludedOf(feAuto(exclAmountOf(it.id, it.amount)), feAuto(it.amount)) : ` · εξαιρούνται ${feAuto(exclAmountOf(it.id, it.amount))} από ${feAuto(it.amount)}`}{excludedMap[it.id]?.payer ? ` · ${payerText(excludedMap[it.id]?.payer ?? '')}` : ''}</div>
            </div>
            <Btn variant="ghost" onClick={() => unexcludeItem(it.id)} describedBy={`bud-ex-${it.id}`}>{B ? B.countIt : 'Να μετρά'}</Btn>
          </li>
        ))}
      </ul>
    </Section>
  );

  const suggestionsCard = isCurMonth && (targetSuggestions.length > 0 || insights.length > 0) && (
    <Section label={B ? B.observations : 'Παρατηρήσεις'}>
      <ul className="bud-list">
        {insights.map((t, i) => <li key={`i${i}`} style={{ ...TT.bodySm, padding: `${T.sp.sm}px 0` }}>{t}</li>)}
        {targetSuggestions.map(s => (
          <li key={s.key} style={{ padding: `${T.sp.sm}px 0`, display: 'grid', gap: T.sp.sm }}>
            <span style={{ ...TT.bodySm }}>{s.text}</span>
            <span style={{ display: 'flex', gap: T.sp.sm, flexWrap: 'wrap' }}>
              <Btn variant="secondary" onClick={s.apply}>{s.cta}</Btn>
              <Btn variant="ghost" onClick={() => dismissSuggestion(s.key)}>{B ? B.notNow : 'Όχι τώρα'}</Btn>
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );

  const strCard = isCurMonth && isSTR && waterfall && (
    <Section label={<>{B ? B.grossToNet : 'Από μεικτό σε καθαρό'}{<InfoDot text={B ? B.grossToNetInfo : 'Το έσοδο βραχυχρόνιας του μήνα μείον προμήθεια πλατφόρμας, τέλος ανθεκτικότητας ανά διανυκτέρευση, διαχείριση και εκτίμηση φόρου. Εκτίμηση· αλλάζεις τις παραδοχές από κάτω.'} />}</>} aside={strNights > 0 ? <span className="bud-num" style={{ ...TT.caption }}>{B ? B.nights(strNights, fn(strNights)) : strNights === 1 ? '1 διανυκτέρευση' : `${fn(strNights)} διανυκτερεύσεις`}</span> : undefined}>
      {[
        { l: B ? B.wf.gross : 'Μεικτό έσοδο', v: waterfall.gross as number | null, sub: false },
        { l: B ? B.wf.platform : 'Προμήθεια πλατφόρμας', v: -waterfall.platformFee, sub: true },
        { l: B ? B.wf.climate : 'Τέλος ανθεκτικότητας', v: waterfall.climateFee == null ? null : -waterfall.climateFee, sub: true },
        ...(waterfall.management > 0 ? [{ l: B ? B.wf.mgmt : 'Διαχείριση', v: -waterfall.management, sub: true }] : []),
        ...(noTaxReserve ? [] : [{ l: B ? B.wf.tax : 'Κράτηση φόρου (εκτίμηση)', v: -waterfall.taxReserve, sub: true }]),
      ].map(r => (
        <div key={r.l} className="bud-kv" style={{ color: r.sub ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
          <span>{r.l}</span>
          {r.v == null ? <span>{B ? B.missingNights : 'Λείπουν οι νύχτες'}</span> : <span className="bud-num">{feSigned(r.v)}</span>}
        </div>
      ))}
      <div className="bud-kv" style={{ borderTop: '1px solid var(--border-subtle)', marginTop: T.sp.sm, paddingTop: T.sp.sm, color: 'var(--text-primary)', fontWeight: 600 }}>
        <span>{noTaxReserve ? SB.net : waterfall.climateFee == null ? (B ? B.netNoFee : 'Καθαρό (χωρίς το τέλος)') : (B ? B.net : 'Καθαρό')}</span><span className="bud-num">{feSigned(waterfall.net)}</span>
      </div>
      <div style={{ ...TT.caption, marginTop: T.sp.sm }}>
        {waterfall.netPerNight != null ? <>{B ? B.netPerNight : 'Καθαρό ανά διανυκτέρευση '}<span className="bud-num">{feSigned(waterfall.netPerNight)}</span> · </> : null}{B ? B.margin : 'Περιθώριο '}<span className="bud-num">{fpSigned(waterfall.marginPct)}</span>
      </div>
      {noTaxReserve && <p style={{ ...TT.caption, margin: `${T.sp.sm}px 0 0` }}>{SB.why()}</p>}
      <div className="bud-assume">
        {([
          { l: B ? B.assume.platform : 'Προμήθεια πλατφόρμας %', raw: budgets.strPlatformPct ?? '15', val: strPlatformPct, key: 'strPlatformPct' },
          { l: B ? B.assume.mgmt : 'Διαχείριση %', raw: budgets.strMgmtPct ?? '0', val: strMgmtPct, key: 'strMgmtPct' },
          { l: B ? B.assume.tax : 'Συντελεστής φόρου %', raw: budgets.strTaxPct ?? String(strBusiness ? 0 : taxPctAuto ?? 15), val: strTaxPct, key: 'strTaxPct' },
        ]).map(a => <NumberInput key={a.key} label={a.l} value={a.raw} onChange={v => updateBudget(a.key, v)} suffix="%" min={0} max={100} />)}
      </div>
    </Section>
  );

  const proCard = isPro && invReturns && (
    <Section label={<>{B ? B.investment : 'Απόδοση επένδυσης'}{<InfoDot text={B ? B.investmentInfo(!!invReturns.onPurchase) : `Καθαρό προ δόσης: έσοδα μείον λειτουργικές δαπάνες, χωρίς τη δόση. Ταμειακή ροή: αυτό μείον τη δόση. Καθαρή απόδοση: καθαρό προ δόσης / ${invReturns.onPurchase ? 'τιμή αγοράς' : 'τρέχουσα αξία'}, πριν από τον φόρο. Απόδοση ιδίων κεφαλαίων: ταμειακή ροή / ίδια κεφάλαια. Ενδεικτικά, σε ετήσια βάση.`} />}</>}>
      {/* ΔΥΟ ΣΤΗΛΕΣ: στον υπολογιστή η κάρτα ζει στη στενή δεξιά στήλη και τέσσερα
          πλακίδια στη σειρά έσπαγαν τις ετικέτες σε δύο γραμμές, με τα νούμερα
          σε διαφορετικό ύψος (e2e-tile-row, budgetPro στα 1280). */}
      <Figures label={B ? B.investment : 'Απόδοση επένδυσης'}>
        <Figure label={B ? B.noi : 'Καθαρό προ δόσης'} value={feSigned(invReturns.noi)} />
        <Figure label={B ? B.cashFlow : 'Ταμειακή ροή'} value={feSigned(invReturns.preTaxCashFlow)} />
        <Figure label={B ? B.netYield : YIELD_SHORT_LABELS.net_pre_tax}
          value={<span data-fact={invReturns.onPurchase ? undefined : 'yield-net-recorded'} data-fact-value={invReturns.onPurchase ? undefined : fpSigned(invReturns.capRatePct)}>{fpSigned(invReturns.capRatePct)}</span>}
          meta={B ? `${invReturns.onPurchase ? B.onPurchase : B.onValue}, ${B.preTax}` : `${invReturns.onPurchase ? 'επί τιμής αγοράς' : 'επί τρέχουσας αξίας'}, ${YIELD_PRE_TAX_SUB}`} />
        <Figure label={B ? B.coc : 'Απόδοση ιδίων κεφαλαίων'} value={invReturns.cashOnCashPct != null ? fpSigned(invReturns.cashOnCashPct) : ABSENT_SHORT}
          meta={invReturns.cashOnCashPct != null ? undefined : (B ? B.cocNeeds : 'χρειάζεται τιμή αγοράς και προκαταβολή')} />
      </Figures>
    </Section>
  );

  const businessCard = isPro && (
    <Section label={B ? B.business : 'Επιχειρηματικές υποχρεώσεις'}>
      <p style={{ ...TT.bodySm, margin: 0 }}>
        {B ? B.businessBody : 'Εκτός από τον φόρο εισοδήματος, ως επιχείρηση έχεις τις μηνιαίες εισφορές ΕΦΚΑ, την προκαταβολή φόρου για την επόμενη χρήση και, αν παρέχεις υπηρεσίες, τον ΦΠΑ. Τα ακριβή ποσά είναι στη Λογιστική.'}
      </p>
    </Section>
  );

  const settingToggle = (settingKey: string, on: boolean, title: string, desc: string) => (
    <button type="button" role="switch" aria-checked={on} className="bud-setting" onClick={() => updateBudget(settingKey, on ? 'false' : 'true')}>
      <ToggleTrack on={on} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ ...TT.bodySm, display: 'block', color: 'var(--text-primary)', fontWeight: 600 }}>{title}</span>
        <span style={{ ...TT.caption, display: 'block' }}>{desc}</span>
      </span>
    </button>
  );
  const settingsCard = (
    <Section label={B ? B.settings : 'Ρυθμίσεις'}>
      <div style={{ display: 'grid', gap: T.sp.sm }}>
        {settingToggle('notifyOverspend', notifyOn, B ? B.notifyTitle : 'Ειδοποίηση σε υπέρβαση', B ? B.notifyDesc : 'Μήνυμα όταν μια κατηγορία περάσει τον στόχο, με email και στο Ημερολόγιο.')}
        {settingToggle('rollover', rolloverOn, B ? B.rolloverTitle : 'Μεταφορά υπολοίπου', B ? B.rolloverDesc : 'Ό,τι περισσέψει ή λείψει μεταφέρεται στον επόμενο μήνα.')}
      </div>
    </Section>
  );

  // Ο υπότιτλος λέει ΜΟΝΟ ό,τι υπάρχει από κάτω, με τη σειρά του.
  const moreList: [ReactNode, string][] = [
    [!wide && recurringCard, 'επαναλαμβανόμενες'],
    [suggestionsCard, 'παρατηρήσεις'], [weekCard, 'εβδομάδα'], [exclCard, 'εξαιρέσεις'], [strCard, 'μεικτό και καθαρό'],
    [proCard, 'απόδοση'], [businessCard, 'υποχρεώσεις'], [settingsCard, 'ρυθμίσεις'],
  ];
  const present = moreList.filter(([n]) => !!n);
  const moreItems = present.map(([n]) => n);
  const more = (
    <div className="bud-col ds-flow">
      {/* ΚΟΥΜΠΙ ΣΤΟ ΜΕΓΕΘΟΣ ΤΗΣ ΛΕΞΗΣ, Ο ΥΠΟΤΙΤΛΟΣ ΑΠΟ ΚΑΤΩ. Ως κάρτα σε όλο το
          πλάτος, το «Περισσότερα» ήταν το τελευταίο πράγμα της στήλης και στο
          τηλέφωνο περνούσε ολόκληρο κάτω από τη Νόα στην κύλιση (e2e-noa-cover). */}
      {/* Η ΠΕΡΙΛΗΨΗ ΜΟΝΟ ΟΣΟ ΕΙΝΑΙ ΚΛΕΙΣΤΟ (feedback χρήστη, 23/11/2026). Λέει τι
          κρύβεται από κάτω· μόλις ανοίξει, οι κάρτες λένε μόνες τους τι είναι.
          Με μία μόνο κάρτα η οθόνη διάβαζε «Ρυθμίσεις» και αμέσως από κάτω τον
          τίτλο «Ρυθμίσεις»: η ίδια λέξη δύο φορές, χωρίς λόγο. */}
      <div className="bud-more-head">
        <button type="button" className="bud-more" aria-expanded={moreOpen} aria-controls="bud-more-body" onClick={() => toggleCollapse('more')}>
          <span>{B ? B.more : 'Περισσότερα'}</span>
          <Chevron dir={moreOpen ? 'down' : 'right'} />
        </button>
      </div>
      {moreOpen && <div id="bud-more-body" className="bud-col ds-flow">{moreItems.map((x, i) => <div key={i}>{x}</div>)}</div>}
    </div>
  );

  const left = (
    <div className="bud-col ds-flow">
      {demoBar}
      {/* Η ΕΤΗΣΙΑ ΕΙΚΟΝΑ ΚΑΙ ΣΤΟ ΤΗΛΕΦΩΝΟ ΧΩΡΙΣ «ΠΕΡΙΣΣΟΤΕΡΑ»: η πρόβλεψη έτους
          είναι απάντηση, όχι λεπτομέρεια. */}
      {isEmpty ? emptyCard : <>{hero}{!wide && attentionBlock}{!wide && categories}{annualCard}</>}
    </div>
  );
  // Στο παράθυρο μία στήλη: το πλάτος του δεν σηκώνει τις δύο της οθόνης.
  const demoModal = demo && (
    <Modal open onClose={() => setDemo(false)} size="xl" title={B ? B.exampleTitle : 'Ένα παράδειγμα προϋπολογισμού'}
      subtitle={B ? B.exampleSub : 'Δεν αποθηκεύεται τίποτα και δεν αγγίζει τις δαπάνες.'}
      footer={<Btn variant="primary" onClick={() => setDemo(false)}>{B ? B.closeExample : 'Κλείσιμο παραδείγματος'}</Btn>}>
      <div className="bud-col ds-flow">{hero}{attentionBlock}{categories}{recurringCard}{annualCard}</div>
    </Modal>
  );
  const right = (
    <div className="bud-col ds-flow">
      {/* ΙΣΟΡΡΟΠΙΑ ΣΤΗΛΩΝ ΣΤΑ 1024+: αριστερά το διαθέσιμο και η χρονιά, δεξιά
          όσα θέλουν κίνηση, οι κατηγορίες και τα πάγια. */}
      {wide && !isEmpty && attentionBlock}
      {wide && !isEmpty && categories}
      {wide && recurringCard}
      {more}
    </div>
  );

  return (
    <div className="bud ds-flow">
      {header}
      {demo
        ? <div className="bud-grid"><div className="bud-col ds-flow">{emptyCard}</div></div>
        : <div className="bud-grid">{left}{right}</div>}
      {demoModal}
      {sheet}{targetSheet}{addSheet}
      <BudgetStyles />
    </div>
  );
}

// ── ΦΥΛΛΟ: Ο ΣΤΟΧΟΣ ΤΟΥ ΜΗΝΑ ───────────────────────────────────────────────────
function TargetSheet({ initial, suggested, hasExplicit, sumOfCats, onClose, onSave, B }: {
  initial: string; suggested: number | null; hasExplicit: boolean; sumOfCats: Target; onClose: () => void; onSave: (v: string) => void; B: BudgetEn | null;
}) {
  const [v, setV] = useState(initial);
  return (
    <Modal open onClose={onClose} size="sm" title={B ? B.targetTitle : 'Μηνιαίος στόχος'}
      footer={<>
        {hasExplicit && <Btn variant="ghost" onClick={() => onSave('')}>{B ? B.noOverall : 'Χωρίς συνολικό στόχο'}</Btn>}
        <Btn variant="primary" onClick={() => onSave(v.trim())} disabled={!v.trim()}>{B ? B.save : 'Αποθήκευση'}</Btn>
      </>}>
      <NumberInput label={B ? B.howMuch : 'Πόσα θέλεις να ξοδεύεις τον μήνα'} value={v} onChange={setV} suffix="€" optional min={0} />
      <p style={{ ...TT.bodySm, margin: 0 }}>
        {suggested != null ? <>{B ? B.avgLast : 'Ο μέσος όρος των τελευταίων μηνών είναι '}<span className="bud-num">{feAuto(suggested)}</span>. </> : null}
        {sumOfCats != null ? <>{B ? B.sumCats : 'Οι στόχοι των κατηγοριών αθροίζουν '}<span className="bud-num">{feAuto(sumOfCats)}</span>. </> : null}
        {B ? B.withoutOverall : 'Χωρίς συνολικό στόχο, μετράμε το άθροισμα των στόχων των κατηγοριών.'}
      </p>
    </Modal>
  );
}

// ── ΦΥΛΛΟ: ΝΕΑ ΚΑΤΗΓΟΡΙΑ ─────────────────────────────────────────────────────────
function AddCategorySheet({ hidden, onClose, onAdd, onRestore, B }: {
  hidden: { key: string; label: string }[]; onClose: () => void; onAdd: (name: string) => void; onRestore: (key: string) => void; B: BudgetEn | null;
}) {
  const [name, setName] = useState('');
  return (
    <Modal open onClose={onClose} size="sm" title={B ? B.newCatTitle : 'Νέα κατηγορία'}
      footer={<><Btn variant="ghost" onClick={onClose}>{B ? B.cancel : 'Ακύρωση'}</Btn><Btn variant="primary" disabled={!name.trim()} onClick={() => onAdd(name)}>{B ? B.add : 'Προσθήκη'}</Btn></>}>
      <TextInput label={B ? B.catName : 'Όνομα κατηγορίας'} value={name} onChange={setName} placeholder={B ? B.catPlaceholder : 'Καθαριότητα, φύλαξη'}
        onKeyDown={e => { if (e.key === 'Enter' && name.trim()) onAdd(name); }} />
      {hidden.length > 0 && (
        <div>
          <h3 style={{ ...TT.label, color: 'var(--text-primary)', margin: `0 0 ${T.sp.sm}px` }}>{B ? B.restore : 'Ή επανάφερε μία που αφαίρεσες'}</h3>
          <div style={{ display: 'flex', gap: T.sp.sm, flexWrap: 'wrap' }}>
            {hidden.map(h => <ChipToggle key={h.key} on={false} onClick={() => onRestore(h.key)}>{h.label}</ChipToggle>)}
          </div>
        </div>
      )}
    </Modal>
  );
}

// ── ΤΟ ΣΤΥΛ ΤΗΣ ΟΘΟΝΗΣ, ΣΕ ΚΛΑΣΕΙΣ ──────────────────────────────────────────────
// Οι media queries και το :hover δεν γράφονται inline. Ενα σημείο για κάθε
// απόσταση: 16 ανάμεσα σε κάρτες, 12 μέσα σε κάρτα, 44 κάθε στόχος αφής.
function BudgetStyles() {
  return (
    <style>{`
      .bud { font-family: ${T.font.sans}; color: var(--text-primary); }
      .bud-num { font-family: ${T.font.num}; font-variant-numeric: tabular-nums; }
      .bud-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .bud-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "title title" "month new"; align-items: center; gap: var(--ds-s1) var(--ds-s2); }
      .bud-title { grid-area: title; display: inline-flex; align-items: center; min-width: 0; }
      .bud-title-info { display: inline-flex; margin-left: calc(8px - (var(--h-sm) - 15px) / 2); }
      .bud-month { grid-area: month; }
      .bud-head > .bud-new { grid-area: new; justify-self: end; white-space: nowrap; }
      @media (min-width: 1024px) {
        .bud-head { grid-template-columns: auto auto minmax(0, 1fr) auto; grid-template-areas: "title month . new"; gap: ${T.sp.lg}px; }
      }
      .bud-m-short { display: none; }
      @media (max-width: 360px) { .bud-m-long { display: none; } .bud-m-short { display: inline; } }
      .bud-textbtn { display: inline-flex; align-items: center; min-height: var(--h-sm); padding: 0; border: 0; background: none; color: var(--text-secondary); font: inherit; font-size: var(--fs-note); font-weight: 500; white-space: nowrap; cursor: pointer; transition: color 0.15s; }
      .bud-cats-foot .bud-textbtn { font-weight: 600; }
      .bud-textbtn:hover { color: var(--text-primary); }
      .bud-textbtn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: ${T.radius.xs}px; }
      .bud-textbtn-accent { color: var(--text-primary); font-weight: 600; }
      .bud-textbtn-danger, .bud-textbtn-danger:hover { color: var(--negative); font-weight: 600; }
      .bud-hidden-row { display: flex; justify-content: space-between; align-items: center; gap: ${T.sp.md}px; min-height: 48px; padding-right: 28px; font-size: var(--fs-base); color: var(--text-tertiary); }
      .bud-textbtn-accent:hover { color: var(--text-primary); text-decoration: underline; }
      .bud-sheet-danger { margin-right: auto; display: inline-flex; align-items: center; }
      .bud-month { display: flex; align-items: center; gap: ${T.sp.xs}px; min-width: 0; margin-left: calc(2px - var(--h-sm) / 2); }
      @media (min-width: 1024px) { .bud-month { margin-left: 0; } }
      .bud-month-label { padding: 0 ${T.sp.xs}px; white-space: nowrap; font-size: var(--fs-base); font-weight: 600; color: var(--text-primary); }
      .bud-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ds-s4); align-items: start; }
      @media (min-width: 1024px) { .bud-grid { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: var(--ds-s4); } }
      .bud-col { display: block; min-width: 0; }
      .bud-hero-top { display: flex; align-items: center; justify-content: space-between; gap: ${T.sp.md}px; margin-bottom: ${T.sp.sm}px; min-height: 22px; }
      .bud-hero-top .bud-textbtn { margin: -12px 0; }
            .bud-hero-fig { display: flex; align-items: baseline; gap: ${T.sp.sm}px; flex-wrap: wrap; }
      .bud-big { font-family: ${T.font.num}; font-variant-numeric: tabular-nums; font-size: 28px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.1; }
      .bud-bar { display: block; height: 4px; border-radius: ${T.radius.hair}px; background: var(--bg-overlay); overflow: hidden; width: 100%; }
      .bud-bar > span { display: block; height: 100%; border-radius: inherit; transition: width 0.5s ease; }
      .bud-bar-lg { height: 8px; border-radius: ${T.radius.pill}px; margin: ${T.sp.md}px 0 ${T.sp.sm}px; }
      .bud-hero-cap { display: flex; justify-content: space-between; gap: ${T.sp.md}px; flex-wrap: wrap; font-size: var(--fs-xs); color: var(--text-tertiary); line-height: 1.45; }
      .bud-hero-cash { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: ${T.sp.md}px; row-gap: 2px; align-items: center; margin-top: ${T.sp.lg}px; padding-top: ${T.sp.md}px; border-top: 1px solid var(--border-subtle); }
      .bud-cash-label { grid-column: 1; grid-row: 1; display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
      .bud-cash-val { grid-column: 2; grid-row: 1; }
      .bud-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
      .bud-cats, .bud-list, .bud-items { list-style: none; margin: 0; padding: 0; }
      .bud-cat { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto 16px; grid-template-rows: auto 16px auto; column-gap: ${T.sp.md}px; row-gap: 6px; align-items: center; width: calc(100% + 16px); margin: 0 -8px; padding: 10px 8px; min-height: 56px; border-radius: ${T.radius.inner}px; cursor: pointer; transition: background 0.15s; }
      .bud-cats > li + li { border-top: 1px solid var(--border-subtle); }
      .bud-row { display: grid; grid-template-columns: 6px minmax(0, 1fr) auto 16px; column-gap: ${T.sp.md}px; align-items: center; width: calc(100% + 16px); margin: 0 -8px; padding: 10px 8px; min-height: 52px; border: 0; border-radius: ${T.radius.inner}px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: background 0.15s; }
      .bud-row:hover { background: var(--bg-elevated); }
      .bud-row:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
      .bud-row-label { min-width: 0; font-size: var(--fs-base); line-height: 1.35; }
      .bud-row-chev, .bud-cat-chev { display: inline-flex; color: var(--text-tertiary); transition: transform var(--ds-draw) cubic-bezier(0.34, 1.4, 0.64, 1), color .15s; }
      .bud-cat-chev { grid-column: 3; grid-row: 1 / -1; }
      .bud-row:hover .bud-row-chev, .bud-row:focus-visible .bud-row-chev, .bud-cat:hover .bud-cat-chev, .bud-cat:has(.bud-cat-name:focus-visible) .bud-cat-chev { color: var(--text-primary); transform: translateX(2px); }
      .bud-label { display: inline-flex; align-items: center; gap: var(--ds-s1); }
      .bud-row-amt { font-size: var(--fs-base); font-weight: 600; text-align: right; white-space: nowrap; }
      .bud-cat:hover { background: var(--bg-elevated); }
      .bud-cat:has(.bud-cat-name:focus-visible) { outline: 2px solid var(--accent); outline-offset: -2px; }
      .bud-cat-name { grid-column: 1; grid-row: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-size: var(--fs-base); font-weight: 500; text-align: left; cursor: pointer; }
      .bud-cat-name::after { content: ''; position: absolute; inset: 0; border-radius: inherit; }
      .bud-cat-name:focus-visible { outline: none; }
      .bud-cat-amt { grid-column: 2; grid-row: 1; white-space: nowrap; font-size: var(--fs-base); text-align: right; }
      .bud-cat-line { grid-column: 1 / span 2; grid-row: 2; display: flex; align-items: center; min-width: 0; height: 16px; }
      .bud-cat-status { grid-column: 1 / span 2; grid-row: 3; font-size: var(--fs-xs); font-weight: 600; line-height: 1.45; margin-top: -2px; }
      .bud-cats-foot { display: flex; justify-content: flex-start; align-items: center; gap: ${T.sp.xs}px ${T.sp.lg}px; flex-wrap: wrap; margin-top: ${T.sp.xs}px; padding-top: ${T.sp.md}px; border-top: 1px solid var(--border-subtle); }
      .bud-list > li + li, .bud-items > li + li { border-top: 1px solid var(--border-subtle); }
      .bud-list-row { display: flex; align-items: center; justify-content: space-between; gap: ${T.sp.md}px; padding: 10px 0; min-height: 56px; }
      .bud-week-row { display: grid; grid-template-columns: minmax(0, 140px) minmax(0, 1fr) 96px; gap: ${T.sp.md}px; align-items: center; padding: 10px 0; }
      .bud-lines { margin: ${T.sp.sm}px 0 0; }
      .bud-lines dt, .bud-lines dd { margin: 0; }
      .bud-sub-btn { margin-top: ${T.sp.xs}px; }
      .bud-legend { display: flex; align-items: center; gap: 8px; width: calc(100% + 16px); font-size: var(--fs-note); font-family: ${T.font.sans}; padding: 4px 8px; margin: 0 -8px; border-radius: ${T.radius.chip}px; background: transparent; border: none; cursor: default; text-align: left; color: inherit; }
      .bud-legend[data-on] { background: var(--bg-elevated); }
      .bud-sub { margin-top: ${T.sp.md}px; padding-top: ${T.sp.sm}px; border-top: 1px solid var(--border-subtle); }
      .bud-bars:focus-visible, .bud-legend:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
      .bud-annual { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: ${T.sp.md}px; margin: 0; padding: 4px 0; }
      .bud-annual dt { font-size: var(--fs-note); color: var(--text-secondary); }
      .bud-annual dd { margin: 2px 0 0; width: fit-content; max-width: 100%; font-size: var(--fs-base); }
      .bud-kv { display: flex; justify-content: space-between; align-items: baseline; gap: ${T.sp.md}px; font-size: var(--fs-note); color: var(--text-secondary); padding: 4px 0; }
      .bud-item { padding: ${T.sp.sm}px 0; }
      .bud-item-row { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: ${T.sp.md}px; min-height: 48px; }
      .bud-item-excl { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: ${T.sp.sm}px ${T.sp.md}px; margin-top: ${T.sp.sm}px; padding: ${T.sp.md}px; border-radius: ${T.radius.inner}px; background: var(--bg-elevated); }
      @media (max-width: 420px) { .bud-item-excl { grid-template-columns: minmax(0, 1fr); } }
      .bud-note { display: flex; align-items: center; gap: ${T.sp.md}px; flex-wrap: wrap; padding: ${T.sp.md}px ${T.sp.lg}px; border-radius: ${T.radius.card}px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); }
      @media (min-width: 1024px) { .bud-cats-foot { flex-direction: row-reverse; justify-content: space-between; } }
      .bud-more-head { display: grid; justify-items: start; gap: 2px; }
      .bud-more { display: inline-flex; align-items: center; gap: ${T.sp.sm}px; min-height: 44px; padding: 0; border: 0; background: none; color: var(--text-primary); font: inherit; font-size: var(--fs-md); font-weight: 600; cursor: pointer; transition: color 0.15s; }
      .bud-more:hover { color: var(--text-secondary); }
      .bud-more:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
      .bud-setting { width: 100%; display: flex; align-items: center; gap: ${T.sp.md}px; padding: ${T.sp.md}px; border-radius: ${T.radius.inner}px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); color: inherit; font: inherit; text-align: left; cursor: pointer; }
      .bud-setting:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
      .bud-assume { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr)); gap: ${T.sp.md}px; margin-top: ${T.sp.md}px; padding-top: ${T.sp.md}px; border-top: 1px solid var(--border-subtle); }
      /* ΣΤΟΝ ΥΠΟΛΟΓΙΣΤΗ Η ΓΡΑΜΜΗ ΚΑΤΗΓΟΡΙΑΣ ΣΦΙΓΓΕΙ ΣΤΑ 64: οι δέκα κατηγορίες
         χωρούν σε οθόνη 800 χωρίς κύλιση πριν από τις πρώτες επτά. */
      @media (min-width: 1024px) { .bud-cat { padding-top: 8px; padding-bottom: 8px; } }
    `}</style>
  );
}
