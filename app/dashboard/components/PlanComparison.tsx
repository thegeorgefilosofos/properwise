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

import { useState, type CSSProperties } from 'react';
import { PLANS, PLAN_ORDER, FREE_QUESTIONS_PER_MONTH, annualPerMonth, type PlanId } from '@/lib/billing/plans';
import { PER_PROPERTY_BILLING_LIVE, shownPrice } from '@/lib/billing/pricing';
import { T, Card, SecHdr, Btn, Segmented, Chip, feAuto } from '@/components/Theme';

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
import { COMPARED, distinctRows } from '@/components/PlanMatrix';
import { useAppEn } from '@/lib/i18n/appEn';
import { useBillingWords } from './useBillingWords';

// Η δωρεάν δοκιμή ΔΕΝ ανακοινώνεται εδώ. Όσο τρέχει, ανεβάζει το ενεργό πλάνο
// σε «Ιδιοκτήτης», οπότε αυτή η στήλη είναι ήδη «το τρέχον πλάνο σου» — ένα τσιπ
// «30 ημέρες δωρεάν» δεν θα εμφανιζόταν ποτέ. Η κατάσταση της δοκιμής λέγεται
// μία φορά, στο πλαίσιο των Ρυθμίσεων, με τις ημέρες που απομένουν.
// Το δωρεάν πακέτο δεν αγοράζεται: η σύγκριση αγοράς δείχνει τα τρία πληρωμένα.
const BUYABLE = COMPARED.filter(id => id !== 'free');

// ═══ ΜΙΑ ΣΥΓΚΡΙΣΗ, ΟΧΙ ΤΡΕΙΣ ΔΙΑΦΗΜΙΣΕΙΣ (αξιολόγηση 16/12/2026, 7,8/10) ═════
// Τρία γεμάτα μπλε κουμπιά, μπλε κορδέλα, η ίδια φράση του NOT_LIVE τρεις
// φορές, πλαίσιο για τη Νόα πάνω από τις τιμές και ο πίνακας των δυνατοτήτων
// σε άλλη σελίδα: τι αλλάζει από πακέτο σε πακέτο δεν φαινόταν πουθενά.
//
// Τώρα: η ετήσια πρώτη, ΕΝΑ κύριο κουμπί (το προτεινόμενο, ή το επόμενο πάνω
// από το πακέτο που πληρώνεις) και τα άλλα δευτερεύοντα. Κάτω από κάθε τιμή
// ΟΙ ΙΔΙΕΣ γραμμές στην ίδια σειρά, στοιχισμένες ανάμεσα στις στήλες με
// subgrid (`.pk-*` στο globals.css). Οι γραμμές είναι όσες ΔΙΑΦΕΡΟΥΝ ανάμεσα
// στα τρία, από τα ίδια μητρώα με τον πίνακα του /paketa (`distinctRows`).
// Στο τηλέφωνο οι στήλες στοιβάζονται με το προτεινόμενο πρώτο και κάθε
// πακέτο λέει μόνο ό,τι έχει.
const HEAD_ROWS = 5; // κονκάρδα+όνομα, ταγκλάιν, τιμή, ετήσιο ποσό, κουμπί

const ROW: CSSProperties = { alignItems: 'baseline', justifyContent: 'space-between', gap: T.sp.sm, padding: `${T.sp.sm}px 0`, borderTop: '1px solid var(--border-subtle)', fontSize: 13, lineHeight: 1.45, fontFamily: T.font.sans };

function Mark({ on }: { on: boolean }) {
  return on
    ? <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--positive)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, alignSelf: 'center' }}><path d="M20 6 9 17l-5-5" /></svg>
    : <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0, alignSelf: 'center' }}><path d="M7 12h10" /></svg>;
}

export default function PlanComparison({ profileType, currentPlan, paidPlan = 'free', paidCycle = null, propertyCount = null, onUpgrade }: {
  profileType: 'individual' | 'professional';
  /** Το πακέτο που ανοίγει σήμερα: το πληρωμένο ή αυτό της δοκιμής. */
  currentPlan: PlanId;
  /** Το πακέτο που ΠΛΗΡΩΝΕΤΑΙ. `free` όταν δεν τρέχει συνδρομή. */
  paidPlan?: PlanId;
  /**
   * Ο κύκλος που ΠΛΗΡΩΝΕΙ (`billing_profiles.billing_cycle`), μόνο με ζωντανή
   * συνδρομή (`planFieldsFromRow().paidCycle`). Ο διακόπτης ανοίγει σε αυτόν.
   */
  paidCycle?: 'monthly' | 'annual' | null;
  /**
   * Πόσα ακίνητα έχει ο λογαριασμός. Με χρέωση ανά ακίνητο
   * (`PER_PROPERTY_BILLING_LIVE`) κάθε στήλη λέει το ΣΥΝΟΛΟ γι' αυτά, όχι τη
   * βάση: «Ιδιοκτήτης+» με 4 ακίνητα είναι βάση συν 3 επιπλέον.
   */
  propertyCount?: number | null;
  /** Ποιο πακέτο διάλεξε και σε ποιον κύκλο. Η χρέωση από κάτω αγοράζει ΑΥΤΟ. */
  onUpgrade?: (plan: PlanId, cycle: 'monthly' | 'annual') => void;
}) {
  const BL = useAppEn('billing');
  // Το «Σε δοκιμή» στα αγγλικά από το billingWords (φάση 14).
  const bw = useBillingWords();
  const TW = BL ? bw?.screens?.comparison.inTrial ?? null : null;
  // Τι χρεώνεται σήμερα, από τον διακομιστή (billingWords, ανάλογα με το `live`).
  // ΜΙΑ ΦΟΡΑ κάτω από τις στήλες και μόνο με ανοιχτό ταμείο: ήταν τυπωμένη σε
  // κάθε στήλη. Χωρίς απάντηση, σιωπή.
  const chargeNote = bw?.chargeNote ?? null;
  const rankOf = (id: PlanId) => PLAN_ORDER.indexOf(id);
  // ΤΟ «ΔΙΚΟ ΣΟΥ» ΕΙΝΑΙ ΑΥΤΟ ΠΟΥ ΠΛΗΡΩΝΕΙΣ, ΟΧΙ ΑΥΤΟ ΤΗΣ ΔΟΚΙΜΗΣ (28.09.2026).
  // Ο χρήστης σε δοκιμή αγοράζει και το πακέτο της δοκιμής του.
  const paid = paidPlan !== 'free';

  // ── Ο ΚΥΚΛΟΣ ΠΟΥ ΠΛΗΡΩΝΕΙΣ, ΟΧΙ Η ΠΡΟΕΠΙΛΟΓΗ ΤΗΣ ΑΓΟΡΑΣ (17/12/2026) ─────
  // Η σύγκριση άνοιγε πάντα στην ετήσια και ο μηνιαίος συνδρομητής έβλεπε
  // στο δικό του πακέτο τον μήνα της ετήσιας, τιμή που δεν πληρώνει. Με συνδρομή
  // ανοίγει στον κύκλο της· χωρίς, η ετήσια μένει η προεπιλογή του προϊόντος.
  // Ο κύκλος διαβάζεται ασύγχρονα στις Ρυθμίσεις, οπότε όταν φτάσει μετά το
  // πρώτο άνοιγμα ρυθμίζεται κατά την απόδοση (όπως το `wantCycle` της κάρτας
  // χρέωσης), όχι σε effect που θα ζωγράφιζε πρώτα την ετήσια.
  const ownCycle = paid ? paidCycle : null;
  const [cycle, setCycle] = useState<'monthly' | 'annual'>(ownCycle ?? 'annual');
  const [seenCycle, setSeenCycle] = useState(ownCycle);
  if (ownCycle !== seenCycle) {
    setSeenCycle(ownCycle);
    if (ownCycle) setCycle(ownCycle);
  }
  const curRank = paid ? rankOf(paidPlan) : -1;
  const recommended: PlanId = profileType === 'professional' ? 'agency' : 'owner';
  // ΕΝΑ ΚΥΡΙΟ ΚΟΥΜΠΙ ΣΤΗΝ ΟΘΟΝΗ. Χωρίς συνδρομή, το προτεινόμενο· με συνδρομή,
  // το αμέσως επόμενο πακέτο πάνω από το δικό σου (ο δρόμος της αναβάθμισης).
  // Στο ανώτερο πακέτο δεν υπάρχει κύριο κουμπί: δεν υπάρχει πού να ανέβεις.
  const primary: PlanId | null = paid ? (BUYABLE.find(id => rankOf(id) > curRank) ?? null) : recommended;

  const rows = distinctRows(BUYABLE, BL ? 'en' : 'el');
  const span = HEAD_ROWS + rows.length;

  // ΤΟ ΚΕΡΔΟΣ ΤΗΣ ΕΤΗΣΙΑΣ ΛΕΓΕΤΑΙ ΜΙΑ ΦΟΡΑ, ΔΙΠΛΑ ΣΤΟΝ ΔΙΑΚΟΠΤΗ. Η ετήσια
  // συνδρομή δεν χαρίζει μήνες, χρεώνει λιγότερους (app/landingContent.ts):
  // «2 μήνες λιγότερο» (απόφαση ιδιοκτήτη 10/12/2026). Βγαίνει από τις τιμές.
  const r = PLANS[recommended];
  const lessMonths = r.priceMonthly > 0 ? 12 - Math.round(r.priceAnnual / r.priceMonthly) : 0;
  const same = BUYABLE.every(id => PLANS[id].priceMonthly > 0 && 12 - Math.round(PLANS[id].priceAnnual / PLANS[id].priceMonthly) === lessMonths);

  return (
    <Card className="acc-section" style={{ animationDelay: '0ms' }}>
      <SecHdr label={BL ? BL.planComparison : 'Πακέτα'} right={
        <span className="pk-cycle">
          {same && lessMonths > 0 && <Chip>{BL ? BL.monthsLess(lessMonths) : `${lessMonths}\u00A0μήνες λιγότερο`}</Chip>}
          <Segmented label={BL ? BL.billingCycle : 'Χρέωση'} value={cycle} onChange={setCycle}
            options={[{ value: 'annual', label: (BL ? BL.annual : 'Ετήσια') }, { value: 'monthly', label: (BL ? BL.monthly : 'Μηνιαία') }]} />
        </span>
      } />

      <div className="pk-wrap">
        <div className="pk-grid">
          {BUYABLE.map(id => {
            const p = PLANS[id];
            const isCurrent = paid && id === paidPlan;
            const inTrial = !paid && id === currentPlan;
            const popular = !isCurrent && id === recommended;
            const colRank = rankOf(id);
            // ΤΟ ΣΥΝΟΛΟ ΓΙΑ ΤΑ ΑΚΙΝΗΤΑ ΣΟΥ (17/12/2026). Με κλειστό διακόπτη ή
            // χωρίς πλήθος, η βάση. Οταν τα ακίνητα δεν χωρούν στο πακέτο δεν
            // υπάρχει σύνολο: μένει η βάση και η γραμμή λέει το όριο.
            const shown = shownPrice(id, cycle, propertyCount);
            const overCap = PER_PROPERTY_BILLING_LIVE && !shown;
            const priceMain = feAuto(shown ? shown.perMonth : cycle === 'annual' ? annualPerMonth(id) : p.priceMonthly);
            const priceYear = shown?.annual ?? p.priceAnnual;
            const badge = isCurrent ? (BL ? BL.yourPlan : 'Το πακέτο σου')
              : inTrial ? (TW ?? 'Σε δοκιμή')
              : popular ? (BL ? BL.recommended : 'Προτεινόμενο') : null;
            // ΚΑΘΕ ΠΑΚΕΤΟ ΜΕ ΚΟΥΜΠΙ ΕΚΤΟΣ ΑΠΟ ΤΟ ΔΙΚΟ ΣΟΥ (28.09.2026). Χωρίς
            // πληρωμένο πακέτο όλα λέγονται «Επιλογή». Με πληρωμένο, «Αναβάθμιση»
            // ή «Αλλαγή» στέλνουν στην κάρτα χρέωσης, που λέει τι θα γίνει με
            // τα χρήματα πριν πατηθεί το κουμπί. Κανένα δεν λέει «πληρωμή»: αν
            // το ταμείο είναι κλειστό, η κάρτα από κάτω το λέει με τις λέξεις των Ορων.
            const label = !paid ? (BL ? BL.choose : 'Επιλογή') : colRank > curRank ? (BL ? BL.upgrade : 'Αναβάθμιση') : (BL ? BL.change : 'Αλλαγή');
            return (
              <section key={id} className="pk-col" data-pop={popular || undefined} data-current={isCurrent || inTrial || undefined}
                aria-label={BL ? BL.planName(id) : p.name}
                style={{ '--pk-span': span } as CSSProperties}>
                <div className="pk-name">
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.3, minWidth: 0 }}>{BL ? BL.planName(id) : p.name}</h3>
                  {badge && <span lang={BL && !TW && inTrial ? 'el' : undefined}><Chip tone={isCurrent || inTrial ? 'positive' : 'neutral'}>{badge}</Chip></span>}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.45 }}>{BL ? BL.planTagline(id) : p.tagline}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, paddingTop: T.sp.md, whiteSpace: 'nowrap' }}>
                  <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.1, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{priceMain}</span>
                  <span style={{ fontSize: 13, color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>{BL ? BL.aMonth : 'τον μήνα'}</span>
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-tertiary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', lineHeight: 1.45, minHeight: 19, whiteSpace: 'nowrap' }}>
                  {cycle === 'annual' ? <>{feAuto(priceYear)}{BL ? BL.year : ' τον χρόνο'}</> : null}
                  {/* ΤΙΜΗ ΑΝΑ ΑΚΙΝΗΤΟ (A4) μόνο όταν χρεώνεται (`PER_PROPERTY_BILLING_LIVE`):
                      για πόσα ακίνητα είναι το σύνολο (ή το όριο όταν δεν χωρούν)
                      και πόσο κοστίζει κάθε επιπλέον. */}
                  {PER_PROPERTY_BILLING_LIVE && <span style={{ display: 'block', whiteSpace: 'normal', fontFamily: T.font.sans }}>
                    {overCap && Number.isFinite(p.propertyCap)
                      ? <>{BL ? BL.upToProperties(p.propertyCap) : `Έως ${p.propertyCap}\u00A0ακίνητα`}{' · '}</>
                      : shown?.count ? <>{BL ? BL.forProperties(shown.count) : (shown.count === 1 ? 'για 1\u00A0ακίνητο' : `για ${shown.count}\u00A0ακίνητα`)}{' · '}</> : null}
                    {`+${feAuto(p.extraPropertyMonthly)}`}{BL ? BL.perExtraProperty : ' ανά επιπλέον ακίνητο'}
                  </span>}
                </div>
                <div style={{ padding: `${T.sp.md}px 0` }}>
                  {!isCurrent && (
                    <Btn variant={id === primary ? 'primary' : 'secondary'} onClick={() => onUpgrade?.(id, cycle)}>{label}</Btn>
                  )}
                </div>
                {rows.map(row => {
                  const v = row.values[id];
                  return typeof v === 'string' ? (
                    <div key={row.label} className="pk-row" style={ROW}>
                      <span style={{ color: 'var(--text-secondary)', minWidth: 0 }} title={row.short ? row.label : undefined}>{row.short ?? row.label}</span>
                      {/* Το ημερήσιο όριο της Νόας («(20/ημέρα)») μένει στον πίνακα του
                          /paketa: εδώ η στήλη λέει το μηνιαίο σε μία γραμμή. */}
                      <span style={{ color: 'var(--text-primary)', fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{v.replace(/\s*\([^)]*\)$/, '')}</span>
                    </div>
                  ) : (
                    <div key={row.label} className="pk-row" data-off={!v || undefined} style={{ ...ROW, justifyContent: 'flex-start' }}>
                      <Mark on={v} />
                      <span style={{ color: v ? 'var(--text-secondary)' : 'var(--text-tertiary)', minWidth: 0 }}>
                        {v ? row.label : <><span className="sr-only">{BL ? 'Not included: ' : 'Δεν περιλαμβάνει: '}</span>{row.label}</>}
                      </span>
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      </div>

      {/* Η ΣΗΜΕΙΩΣΗ ΤΗΣ ΧΡΕΩΣΗΣ ΚΑΙ Ο ΠΛΗΡΗΣ ΠΙΝΑΚΑΣ, ΜΙΑ ΓΡΑΜΜΗ. Ο πίνακας των
          δεκαέξι γραμμών ζει στο /paketa, που ανοίγει και χωρίς λογαριασμό. */}
      <div className="pk-foot">
        <span style={{ fontSize: 13, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5, minWidth: 0, textWrap: 'pretty' }}>
          {/* ΧΩΡΙΣ ΑΝΟΙΧΤΟ ΤΑΜΕΙΟ Η ΣΗΜΕΙΩΣΗ ΖΕΙ ΜΟΝΟ ΣΤΗΝ ΚΑΡΤΑ ΤΗΣ ΣΥΝΔΡΟΜΗΣ από
              κάτω, με τις λέξεις των Όρων: γραμμένη και εδώ, διαβαζόταν δύο φορές. */}
          {bw?.live && chargeNote ? chargeNote
            : !paid ? (BL ? <>{BL.the}{BL.planName('free')}{BL.planHasTheTax(FREE_QUESTIONS_PER_MONTH)}</> : <>Το πακέτο «{PLANS.free.name}» έχει τα φορολογικά και {FREE_QUESTIONS_PER_MONTH}&nbsp;ερωτήσεις τον μήνα.</>)
            : null}
        </span>
        <a className="po-link" href={BL ? '/en/pricing' : '/paketa'} target="_blank" rel="noopener" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{BL ? BL.whatEachPlanIncludes : 'Όλες οι δυνατότητες'}</a>
      </div>
    </Card>
  );
}
