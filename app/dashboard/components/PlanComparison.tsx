'use client';

// ═══════════════════════════════════════════════════════════════════════════
// PlanComparison — η «φιλόδοξη» επιφάνεια σύγκρισης πλάνων (ξεχωριστή από τη
// νηφάλια Χρέωση). Αποκαλύπτεται μέσα στη σελίδα «Λογαριασμός» όταν ο χρήστης
// πατήσει «Σύγκρινε πλάνα» / «Δες τα πλάνα». Στόχος: premium, καθαρή, ζωντανή,
// αξιόπιστη εμπειρία αναβάθμισης, στο ίδιο design system με όλη την εφαρμογή.
//
// Το «κόλπο N26»: φωτίζουμε ΜΟΝΟ τα κέρδη. Κάθε δυνατότητα που ξεκλειδώνει ένα
// ανώτερο πλάνο (και δεν την έχει το τρέχον) παίρνει διακριτική accent έμφαση,
// ώστε το «τι κερδίζεις αν αναβαθμίσεις» να ξεχωρίζει, χωρίς να φωνάζει.
// Καμία χρέωση εδώ: η σύγκριση ΔΙΑΛΕΓΕΙ πακέτο και το στέλνει στην κάρτα
// χρέωσης από κάτω, που ανοίγει το ταμείο του παρόχου πληρωμών.
// ═══════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { PLANS, PLAN_ORDER, FREE_QUESTIONS_PER_MONTH, annualPerMonth, type PlanId } from '@/lib/billing/plans';
import { PER_PROPERTY_BILLING_LIVE } from '@/lib/billing/pricing';
import { ASSISTANT_ACC } from '@/lib/assistant/identity';
import { T, TT, Card, SecHdr, Btn, Segmented, Chip, feAuto, fixedCols } from '@/components/Theme';

// ── Ποια πλάνα συγκρίνονται εδώ ─────────────────────────────────────────────
// ΟΧΙ όλα. Το «Γραφείο» είναι πλάνο για χαρτοφυλάκια άνω των 40 ακινήτων και δεν
// αγοράζεται συγκρίνοντας γραμμές σε πίνακα — αγοράζεται με συνομιλία. Μπαίνοντάς
// το ως τέταρτη στήλη θα στρίμωχνε τις τρεις που ΠΡΑΓΜΑΤΙΚΑ επιλέγει ο χρήστης,
// ιδίως σε κινητό, για να διαφημίσει κάτι που αφορά ελάχιστους. Αναφέρεται με μία
// γραμμή κάτω από τον πίνακα, εκεί που ανήκει.
// ΟΙ ΣΤΗΛΕΣ ΕΙΝΑΙ ΤΑ ΠΛΑΝΑ ΠΟΥ ΜΠΟΡΕΙ ΝΑ ΑΓΟΡΑΣΕΙ ΚΑΠΟΙΟΣ — ΟΛΑ ΤΟΥΣ.
// Έλειπαν το «Ένα ακίνητο» (3,90€) και το «Γραφείο»: ο συνδρομητής του πρώτου
// άνοιγε τη σύγκριση πλάνων και δεν έβρισκε το δικό του πλάνο πουθενά.
// ═══ ΤΕΣΣΕΡΑ ΠΑΚΕΤΑ. ΤΟ «ΧΩΡΙΣ ΣΥΝΔΡΟΜΗ» ΔΕΝ ΕΙΝΑΙ ΠΑΚΕΤΟ ══════════════════
//
// Στεκόταν πρώτη στήλη στον τιμοκατάλογο, με τίτλο, ταγκλάιν, «Χωρίς χρέωση»
// και δικό της κουμπί — δηλαδή διαβαζόταν ως προσφορά. Δεν είναι: είναι η
// κατάσταση όπου ΔΕΝ έχεις πακέτο, ο σταθμός όπου κάθεται ο λογαριασμός ώσπου
// να διαλέξεις. Δωρεάν είναι μόνο η δοκιμαστική περίοδος και το λέει η
// υποδοχή, η αρχική σελίδα και οι Όροι.
//
// Μια στήλη με τιμή 0€ δίπλα σε τέσσερις με τιμή δεν είναι διαφάνεια — είναι
// πρόσκληση να μείνεις εκεί.
// ΟΙ ΣΤΗΛΕΣ ΟΡΙΖΟΝΤΑΙ ΜΙΑ ΦΟΡΑ, ΣΤΟΝ ΠΙΝΑΚΑ. Εδώ ήταν γραμμένες δεύτερη φορά,
// μαζί με ολόκληρο αντίγραφο του πίνακα των δεκαέξι γραμμών — που κανείς δεν
// ζωγράφιζε, αφού ο πίνακας μετακόμισε στο /paketa. Ενα αντίγραφο που δεν
// φαίνεται είναι χειρότερο από ένα που φαίνεται: όποιος διόρθωνε ΑΥΤΟ δεν θα
// έβλεπε καμία αλλαγή στην οθόνη και θα νόμιζε ότι διόρθωσε.
import { COMPARED } from '@/components/PlanMatrix';
import { useAppEn } from '@/lib/i18n/appEn';
import { useBillingWords } from './useBillingWords';

// Η δωρεάν δοκιμή ΔΕΝ ανακοινώνεται εδώ. Όσο τρέχει, ανεβάζει το ενεργό πλάνο
// σε «Ιδιοκτήτης», οπότε αυτή η στήλη είναι ήδη «το τρέχον πλάνο σου» — ένα τσιπ
// «30 ημέρες δωρεάν» δεν θα εμφανιζόταν ποτέ. Η κατάσταση της δοκιμής λέγεται
// μία φορά, στο πλαίσιο των Ρυθμίσεων, με τις ημέρες που απομένουν.
// Το δωρεάν πακέτο δεν αγοράζεται: η σύγκριση αγοράς δείχνει τα τρία πληρωμένα.
const BUYABLE = COMPARED.filter(id => id !== 'free');

export default function PlanComparison({ profileType, currentPlan, paidPlan = 'free', onUpgrade }: {
  profileType: 'individual' | 'professional';
  /** Το πακέτο που ανοίγει σήμερα: το πληρωμένο ή αυτό της δοκιμής. */
  currentPlan: PlanId;
  /** Το πακέτο που ΠΛΗΡΩΝΕΤΑΙ. `free` όταν δεν τρέχει συνδρομή. */
  paidPlan?: PlanId;
  /** Ποιο πακέτο διάλεξε και σε ποιον κύκλο. Η χρέωση από κάτω αγοράζει ΑΥΤΟ. */
  onUpgrade?: (plan: PlanId, cycle: 'monthly' | 'annual') => void;
}) {
  const BL = useAppEn('billing');
  // Το «Σε δοκιμή» στα αγγλικά από το billingWords (φάση 14).
  const bw = useBillingWords();
  const trialWord = bw?.screens?.comparison.inTrial ?? null;
  // Τι χρεώνεται σήμερα, από τον διακομιστή (billingWords, ανάλογα με το `live`).
  // Χωρίς απάντηση, σιωπή.
  const chargeNote = bw?.chargeNote ?? null;
  const TW = BL ? trialWord : null;
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('annual');

  const rankOf = (id: PlanId) => PLAN_ORDER.indexOf(id);
  // ΤΟ «ΔΙΚΟ ΣΟΥ» ΕΙΝΑΙ ΑΥΤΟ ΠΟΥ ΠΛΗΡΩΝΕΙΣ, ΟΧΙ ΑΥΤΟ ΤΗΣ ΔΟΚΙΜΗΣ (28.09.2026).
  // Η δοκιμή ανεβάζει το ενεργό πακέτο σε «Ιδιοκτήτης+» και η σύγκριση το
  // έδειχνε ως «Το πακέτο σου» χωρίς κουμπί. Ο χρήστης σε δοκιμή δεν μπορούσε
  // να αγοράσει ούτε αυτό ούτε το φθηνότερο: μόνο τα ακριβότερα είχαν κουμπί.
  const paid = paidPlan !== 'free';
  const curRank = paid ? rankOf(paidPlan) : -1;
  const recommended: PlanId = profileType === 'professional' ? 'agency' : 'owner';

  return (
    <div>
      {/* ── 1+2. Κεφαλίδα με διακόπτη κύκλου + στήλες πλάνων ───────────────── */}
      <Card className="acc-section" style={{ animationDelay: '0ms' }}>
        <SecHdr label={BL ? BL.planComparison : 'Σύγκριση πακέτων'} right={
          <Segmented label={BL ? BL.billingCycle : 'Χρέωση'} value={cycle} onChange={setCycle}
            options={[{ value: 'monthly', label: (BL ? BL.monthly : 'Μηνιαία') }, { value: 'annual', label: (BL ? BL.annual : 'Ετήσια') }]} />
        } />

        {/* ═══ Ο ΒΟΗΘΟΣ ΔΕΝ ΕΙΝΑΙ ΠΡΟΝΟΜΙΟ ΤΩΝ ΑΚΡΙΒΩΝ ΠΑΚΕΤΩΝ ═══════════════
            Η αρχική σελίδα το λέει πριν από τη σκάλα των τιμών· ο συνδρομητής
            που άνοιγε τη σύγκριση ΜΕΣΑ στην εφαρμογή δεν το ξανάβλεπε πουθενά
            και ο πίνακας από κάτω έδειχνε τον βοηθό ως μία ακόμη γραμμή. Όποιος
            κοιτούσε το φθηνότερο πακέτο έβγαζε το αντίθετο συμπέρασμα από την
            αλήθεια: ότι δεν τον έχει. Λέγεται μία φορά, πάνω από τη σκάλα,
            γιατί αφορά ΟΛΗ τη σκάλα. */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '11px 14px', marginBottom: 14, borderRadius: T.radius.inner, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: T.radius.chip, background: 'var(--accent-dim)', color: 'var(--accent)', flexShrink: 0 }}>
            <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.4-4.2A8 8 0 1 1 21 12" /><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" /></svg>
          </span>
          {/* Η αρχική σελίδα γράφει «ο βοηθός», γιατί ο επισκέπτης δεν ξέρει
              ακόμη το όνομα. Μέσα στην εφαρμογή το ξέρει και ο βοηθός έχει
              όνομα αντί για γένος (lib/assistant/identity.ts). */}
          {/* ΑΠΟ 14.12.2026 (απόφαση ιδιοκτήτη) και ο δωρεάν «Ιδιοκτήτης» έχει τη
              Νόα, με λίγες ερωτήσεις τον μήνα· ως τότε ήταν χωρίς αυτήν. Τα
              πακέτα της σύγκρισης την έχουν όλα, με περισσότερες. */}
          <span style={{ ...TT.bodySm, color: 'var(--text-primary)', fontWeight: 700 }}>{BL ? BL.allPlansHereInclude : 'Όλα τα πακέτα εδώ περιλαμβάνουν '}{BL ? BL.noa : ASSISTANT_ACC}</span>
          <span style={{ ...TT.bodySm, color: 'var(--text-tertiary)' }}>{BL ? BL.the : 'Το πακέτο «'}{BL ? BL.planName('free') : PLANS.free.name}{BL ? BL.planHasTheTax(FREE_QUESTIONS_PER_MONTH) : `» έχει τα φορολογικά και ${FREE_QUESTIONS_PER_MONTH} ερωτήσεις τον μήνα.`}</span>
        </div>

        {/* ΠΕΝΤΕ ΓΝΩΣΤΕΣ ΣΤΗΛΕΣ, ΟΧΙ «ΟΣΕΣ ΧΩΡΑΝΕ». Με ελάχιστο 220 το auto-fit
            έβγαζε τέσσερις κάρτες και μία μόνη της από κάτω στα συνηθισμένα
            πλάτη — δηλαδή ο τιμοκατάλογος διαβαζόταν σαν «τέσσερα πακέτα και
            κάτι άλλο». Το πλήθος είναι απόφαση, άρα γράφεται. */}
        <div {...fixedCols(BUYABLE.length, 12, 'stretch')}>
          {BUYABLE.map(id => {
            const p = PLANS[id];
            const isCurrent = paid && id === paidPlan;
            const inTrial = !paid && id === currentPlan;
            // ΚΑΜΙΑ ΣΤΗΛΗ ΚΛΕΙΔΩΜΕΝΗ. Οι στήλες του άλλου τρόπου χρήσης έβγαιναν
            // θαμπές με λουκέτο και ο τρόπος χρήσης δεν άλλαζε χωρίς το πακέτο:
            // κλειστός κύκλος. Κάθε πακέτο αγοράζεται από κάθε λογαριασμό και ο
            // τρόπος χρήσης ακολουθεί την αγορά (28.09.2026).
            const popular = !isCurrent && !inTrial && id === recommended;
            const colRank = rankOf(id);

            // Κάθε στήλη έχει τιμή, οπότε δεν υπάρχει «χωρίς χρέωση» να
            // ξεχωρίσει. Το ποσό περνά πάντα από τον μορφοποιητή.
            const priceMain = cycle === 'annual' ? feAuto(annualPerMonth(id)) : feAuto(p.priceMonthly);
            // ΤΟ ΚΕΡΔΟΣ ΛΕΓΕΤΑΙ ΜΕ ΤΑ ΙΔΙΑ ΛΟΓΙΑ ΜΕ ΤΗΝ ΑΡΧΙΚΗ: η ετήσια συνδρομή
            // δεν χαρίζει μήνες, χρεώνει λιγότερους (app/landingContent.ts,
            // «ΚΑΙ ΔΕΝ ΛΕΓΕΤΑΙ ΔΩΡΕΑΝ»). Γι' αυτό «2 μήνες λιγότερο» (απόφαση ιδιοκτήτη 10/12/2026), όχι
            // «1 μήνας δωρεάν».
            const paidMonths = p.priceAnnual > 0 && p.priceMonthly > 0 ? Math.round(p.priceAnnual / p.priceMonthly) : 0;
            const freeMonths = paidMonths > 0 ? 12 - paidMonths : 0;

            // Ένα και μόνο «ήρωας»: η προτεινόμενη στήλη (βάθος με surface-hero).
            const heroBg = popular ? 'var(--surface-hero)' : 'var(--bg-surface)';
            const borderColor = isCurrent || inTrial ? 'var(--accent)' : popular ? 'var(--accent-border)' : 'var(--border-subtle)';
            const boxShadow = popular ? 'var(--highlight-inset), var(--elev-2)' : isCurrent || inTrial ? '0 0 0 3px var(--accent-dim)' : 'none';

            // ΤΟ ΚΟΥΜΠΙ ΕΛΕΓΕ Ο,ΤΙ ΚΑΙ Η ΚΟΝΚΑΡΔΑ ΤΗΣ ΙΔΙΑΣ ΚΑΡΤΑΣ. Πάνω δεξιά
            // «Το πλάνο σου» με ζωντανή τελεία και εκατόν πενήντα εικονοστοιχεία
            // πιο κάτω ένα ανενεργό κουμπί «Το τρέχον πλάνο σου». Η κονκάρδα το
            // λέει καλύτερα, γιατί είναι κατάσταση και όχι ενέργεια.
            // ═══ ΕΝΑ ΚΟΥΜΠΙ ΚΑΙ ΜΟΝΟ ΠΡΟΣ ΤΑ ΠΑΝΩ ═══════════════════════════
            //
            // Υπήρχαν τρία λεκτικά: «Αναβάθμιση», «Υποβάθμιση» και «Διακοπή
            // συνδρομής». Τα δύο τελευταία έφυγαν, για διαφορετικό λόγο το
            // καθένα.
            //
            // Η ΥΠΟΒΑΘΜΙΣΗ δεν χρειάζεται όνομα. Ολόκληρη η κάρτα είναι ήδη
            // πατήσιμη: όποιος θέλει φθηνότερο πακέτο πατά εκείνο το πακέτο.
            // Μια ετικέτα «Υποβάθμιση» κάτω από κάθε φθηνότερη στήλη είναι μια
            // λέξη που δεν ζήτησε κανείς, τυπωμένη τρεις φορές στην ίδια σειρά.
            //
            // Η ΔΙΑΚΟΠΗ έφυγε μαζί με τη στήλη της. Δεν είναι πακέτο και ένας
            // τιμοκατάλογος δεν είναι το σημείο όπου προτείνεις στον συνδρομητή
            // να σταματήσει. Γίνεται από τις Ρυθμίσεις της χρέωσης, όπου
            // ανήκει.
            //
            // ΚΑΙ ΤΟ ΤΡΙΤΟ ΑΛΛΑΞΕ ΛΕΚΤΙΚΟ, ΓΙΑΤΙ ΕΛΕΓΕ ΚΑΤΙ ΠΟΥ ΔΕΝ ΕΚΑΝΕ.
            // ΤΟ ΚΟΥΜΠΙ ΚΟΥΒΑΛΑ ΤΗΝ ΕΠΙΛΟΓΗ. Καλούσε τον χειριστή που ΑΝΟΙΓΕΙ αυτή
            // τη σύγκριση, η οποία —για να διαβαστεί το κουμπί— είναι ήδη
            // ανοιχτή: το μόνο ορατό αποτέλεσμα ήταν κύλιση. Ύστερα έγινε «Στη
            // χρέωση», που ήταν τίμιο όσο δεν υπήρχε πληρωμή, αλλά έστελνε τον
            // χρήστη σε κάρτα που μάντευε μόνη της πακέτο. Τώρα στέλνει ΠΟΙΟ.
            // Το λεκτικό μένει κοντό: στα 360 εικονοστοιχεία η σειρά σπάει σε
            // δύο στήλες και το κουμπί έχει περίπου 124 να χωρέσει, όχι 160.
            // ΚΑΘΕ ΠΑΚΕΤΟ ΜΕ ΚΟΥΜΠΙ, ΠΡΟΣ ΤΑ ΠΑΝΩ ΚΑΙ ΠΡΟΣ ΤΑ ΚΑΤΩ (28.09.2026). Χωρίς
            // πληρωμένο πακέτο όλα λέγονται «Επιλογή» και ανοίγουν κατευθείαν το
            // ταμείο. Με πληρωμένο, «Αναβάθμιση» ή «Αλλαγή» στέλνουν στην κάρτα
            // χρέωσης, που λέει τι θα γίνει με τα χρήματα πριν πατηθεί το κουμπί.
            const cta = isCurrent
              ? null
              : <Btn variant={!paid || colRank > curRank ? 'primary' : 'secondary'} onClick={() => onUpgrade?.(id, cycle)}>
                  {!paid ? (BL ? BL.choose : 'Επιλογή') : colRank > curRank ? (BL ? BL.upgrade : 'Αναβάθμιση') : (BL ? BL.change : 'Αλλαγή')}
                </Btn>;

            return (
              <div key={id} className="acc-choice"
                style={{ position: 'relative', display: 'flex', flexDirection: 'column', background: heroBg, border: `1.5px solid ${borderColor}`, borderRadius: T.radius.card, boxShadow, padding: T.sp.lg }}>

                {/* ══ Η ΚΑΤΑΣΤΑΣΗ ΤΗΣ ΣΤΗΛΗΣ ΕΧΕΙ ΜΙΑ ΘΕΣΗ ΚΑΙ ΕΙΝΑΙ ΑΥΤΗ ══════
                    Το «Πιο δημοφιλές» καθόταν ως κορδέλα πάνω από την κάρτα και
                    το «Το πακέτο σου» ως κονκάρδα ΜΕΣΑ στη σειρά του τίτλου. Δύο
                    γλώσσες για το ίδιο πράγμα — και η δεύτερη δεν χωρούσε:
                    «Επαγγελματίας» στα 14 έντονα, συν μετάλλιο 22, συν κονκάρδα
                    με ζωντανή τελεία, μέσα σε στήλη διακοσίων τριάντα
                    εικονοστοιχείων. Η κονκάρδα ΠΑΤΟΥΣΕ πάνω στο όνομα, γιατί
                    κανένα από τα δύο δεν είχε άδεια να συρρικνωθεί.
                    Οι δύο καταστάσεις αποκλείουν η μία την άλλη (`popular`
                    ορίζεται ως «όχι το τρέχον»), οπότε μοιράζονται
                    την ίδια κορδέλα και η σειρά του τίτλου μένει στο όνομα. */}
                {(popular || isCurrent || inTrial) && (
                  <span lang={BL && !TW && inTrial && !isCurrent ? 'el' : undefined} style={{ position: 'absolute', top: -9, left: '50%', transform: 'translateX(-50%)', display: 'inline-flex', alignItems: 'center', gap: 6, background: isCurrent || inTrial ? 'var(--bg-surface)' : 'var(--accent)', color: isCurrent || inTrial ? 'var(--accent)' : 'var(--accent-text)', border: isCurrent || inTrial ? '1px solid var(--accent-border)' : 'none', borderRadius: T.radius.pill, padding: '2px 10px', fontSize: 'var(--fs-xs)', fontWeight: 700, fontFamily: T.font.sans, letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                    {(isCurrent || inTrial) && <span className="acc-live-dot accent" style={{ width: 6, height: 6, background: 'var(--accent)' }} />}
                    {isCurrent ? (BL ? BL.yourPlan : 'Το πακέτο σου') : inTrial ? (TW ?? 'Σε δοκιμή') : (BL ? BL.recommended : 'Προτεινόμενο')}
                  </span>
                )}

                {/* Όνομα + μετάλλιο. Το όνομα κόβεται με αποσιωπητικά αντί να
                    σπρώξει ό,τι έχει δίπλα του: σε στενή στήλη, ένα «…» είναι
                    πληροφορία· δύο στοιχεία το ένα πάνω στο άλλο δεν είναι. */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 22 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.sans, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{BL ? BL.planName(id) : p.name}</span>
                  </span>
                </div>

                {/* Ταγκλάιν πλάνου */}
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5, marginTop: 6, minHeight: 34 }}>{BL ? BL.planTagline(id) : p.tagline}</div>

                {/* Τιμή */}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 12 }}>
                  <span style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', color: isCurrent || inTrial ? 'var(--accent)' : 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{priceMain}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>{BL ? BL.aMonth : 'τον μήνα'}</span>
                </div>

                {cycle === 'annual' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{feAuto(p.priceAnnual)}{BL ? BL.year : '/χρόνο'}</span>
                    {freeMonths > 0 && (
                      <Chip>{(BL ? BL.monthsLess(freeMonths) : `${freeMonths} μήνες λιγότερο`)}</Chip>
                    )}
                  </div>
                )}

                {/* Το κόστος ανά ακίνητο βγαίνει από τα PLANS: όποτε αλλάξει τιμή ή
                    όριο, η γραμμή ακολουθεί χωρίς να ξεχαστεί.

                    ΚΑΙ ΑΚΟΛΟΥΘΕΙ ΤΟΝ ΚΥΚΛΟ ΠΟΥ ΒΛΕΠΕΙ Ο ΧΡΗΣΤΗΣ. Διαιρούσε πάντα
                    τη ΜΗΝΙΑΙΑ τιμή, ακόμη και στην ετήσια καρτέλα: η κάρτα έδειχνε
                    από πάνω το μηνιαίο ισοδύναμο της ετήσιας και από κάτω κόστος
                    ανά ακίνητο βγαλμένο από άλλη τιμή. Δύο νούμερα που δεν
                    διαιρούνται μεταξύ τους, στην ίδια κάρτα. */}
                {/* ΤΙΜΗ ΑΝΑ ΑΚΙΝΗΤΟ (A4): όσα ακίνητα περιλαμβάνει η βάση και τι κοστίζει
                    κάθε επιπλέον. Τα ποσά από τα PLANS, ποτέ γραμμένα με το χέρι. */}
                {/* ΧΩΡΙΣ ΧΡΕΩΣΗ ΑΝΑ ΑΚΙΝΗΤΟ ΔΕΝ ΛΕΓΕΤΑΙ ΠΟΣΟ ΑΝΑ ΑΚΙΝΗΤΟ (απόφαση ιδιοκτήτη
                    14/12/2026, `PER_PROPERTY_BILLING_LIVE`): το όριο του πακέτου. */}
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5, marginTop: 8 }}>
                  {PER_PROPERTY_BILLING_LIVE ? (<>
                    {BL ? BL.includesProperties(p.includedProperties) : (p.includedProperties === 1 ? 'Περιλαμβάνει το πρώτο ακίνητο' : `Περιλαμβάνει ${p.includedProperties}\u00A0ακίνητα`)}{' · '}
                    {`+${feAuto(p.extraPropertyMonthly)}`}{BL ? BL.perExtraProperty : ' ανά επιπλέον ακίνητο'}
                  </>) : Number.isFinite(p.propertyCap)
                    ? (BL ? BL.upToProperties(p.propertyCap) : `Έως ${p.propertyCap}\u00A0ακίνητα`)
                    : (BL ? BL.noPropertyLimit : 'Χωρίς όριο ακινήτων')}
                </div>
                {chargeNote && <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5, marginTop: 4 }}>{chargeNote}</div>}


                {/* CTA, καρφωμένο στη βάση ώστε οι στήλες να ισοϋψούνται */}
                {cta && <div style={{ marginTop: 'auto', paddingTop: 16 }}>{cta}</div>}
              </div>
            );
          })}
        </div>
      </Card>

      {/* ═══ Ο ΠΙΝΑΚΑΣ ΤΩΝ ΔΕΚΑΕΞΙ ΓΡΑΜΜΩΝ ΕΦΥΓΕ ΑΠΟ ΤΙΣ ΡΥΘΜΙΣΕΙΣ ═══════════
          Δεκαέξι γραμμές επί τέσσερις στήλες, δηλαδή εξήντα τέσσερα κελιά,
          κάθονταν μόνιμα ανοιχτά κάτω από τον τιμοκατάλογο. Ο συνδρομητής που
          μπήκε στις Ρυθμίσεις για να αλλάξει τη διεύθυνση τιμολόγησής του
          κυλούσε από πάνω τους κάθε φορά.

          Ενας πίνακας δυνατοτήτων διαβάζεται ΜΙΑ φορά στη ζωή του λογαριασμού,
          τη στιγμή που διαλέγεις πακέτο. Ζει πλέον στη δική του σελίδα, που
          ανοίγει και χωρίς λογαριασμό: την ίδια ερώτηση την κάνει και ο
          επισκέπτης, οπότε η απάντηση δεν έπρεπε να είναι κλειδωμένη. */}
      <Card className="acc-section" style={{ animationDelay: '80ms' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
          <span style={{ ...TT.bodySm, minWidth: 0 }}>{BL ? BL.allTheFeaturesLine : 'Όλες οι δυνατότητες, γραμμή προς γραμμή.'}</span>
          <Btn variant="secondary" href={BL ? '/en/pricing' : '/paketa'} newTab>{BL ? BL.whatEachPlanIncludes : 'Τι περιλαμβάνει κάθε πακέτο'}</Btn>
        </div>
      </Card>
    </div>
  );
}
