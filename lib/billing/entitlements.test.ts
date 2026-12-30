// npx tsx lib/billing/entitlements.test.ts
import { TRIAL_ONE_PROPERTY_FROM } from './plans';
import {
  livePlan,
  ALLOWED_PLANS, FEATURE_MIN_PLAN, TAB_MIN_PLAN, PROFESSIONAL_ONLY_TABS,
  planAtLeast, effectivePlan, activeComp, hasFeature, isTabAllowed,
  requiredPlanForTab, requiredPlanForFeature, propertyLimit, canAddProperty,
  paidPlanForProfile, isTabPurchasable,
  trialState, isOpenEnded, planFromParam, cycleFromParam, profileForPlan, activeHold,
  checkoutLanding, type EntitlementInput,
} from './entitlements';
import { PAST_DUE_GRACE_DAYS } from './subscription';
import { readFileSync } from 'node:fs';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const NOW = Date.parse('2026-07-20T00:00:00Z');
const daysFromNow = (d: number) => new Date(NOW + d * 86400000).toISOString();

// ── Επιτρεπόμενα πλάνα ανά προφίλ ──
ok(ALLOWED_PLANS.individual.join(',') === 'free,solo,owner', 'ιδιώτης → free,solo,owner');
ok(ALLOWED_PLANS.professional.join(',') === 'agency,office', 'επαγγελματίας → agency,office');
ok(ALLOWED_PLANS['individual'].includes('free') === true, 'ιδιώτης μπορεί δωρεάν');
ok(ALLOWED_PLANS['individual'].includes('owner') === true, 'ιδιώτης μπορεί ιδιοκτήτης');
ok(ALLOWED_PLANS['individual'].includes('agency') === false, 'ιδιώτης ΔΕΝ μπορεί επαγγελματίας');
ok(ALLOWED_PLANS['professional'].includes('agency') === true, 'επαγγελματίας μπορεί agency');
ok(ALLOWED_PLANS['professional'].includes('free') === false, 'επαγγελματίας ΔΕΝ μένει δωρεάν');
ok(ALLOWED_PLANS['professional'].includes('owner') === false, 'επαγγελματίας ΔΕΝ παίρνει ιδιοκτήτη');
ok(paidPlanForProfile('individual') === 'owner', 'πληρωμένο πλάνο ιδιώτη = owner');
ok(paidPlanForProfile('professional') === 'office', 'πληρωμένο πλάνο επαγγελματία = office');

// ── Σειρά πλάνων ──
ok(planAtLeast('agency', 'owner') === true, 'agency ≥ owner');
ok(planAtLeast('owner', 'owner') === true, 'owner ≥ owner');
ok(planAtLeast('free', 'owner') === false, 'free < owner');
ok(planAtLeast('owner', 'agency') === false, 'owner < agency');
ok(planAtLeast('agency', 'free') === true, 'agency ≥ free');

// ── Ενεργό πλάνο: βασικό ──
ok(effectivePlan({ plan: 'free' }) === 'free', 'βασικό free');
ok(effectivePlan({ plan: 'owner' }) === 'owner', 'βασικό owner');
ok(effectivePlan({ plan: 'agency' }) === 'agency', 'βασικό agency');
ok(effectivePlan({ plan: 'trial' }) === 'free', 'άγνωστο plan → free');
ok(effectivePlan({ plan: null }) === 'free', 'κενό plan → free');

// ── Ενεργό πλάνο: partner ανυψώνει σε agency ──
ok(effectivePlan({ plan: 'free', partner: true }) === 'agency', 'partner → agency');
ok(effectivePlan({ plan: 'owner', partner: true }) === 'agency', 'partner ανυψώνει owner→agency');
ok(effectivePlan({ plan: 'agency', partner: false }) === 'agency', 'agency χωρίς partner παραμένει');

// ── Ενεργό πλάνο: δωρεάν μήνες (comp) ──
ok(effectivePlan({ plan: 'free', compPlan: 'owner', compUntil: daysFromNow(10), now: NOW }) === 'owner', 'ενεργό comp owner ανυψώνει');
ok(effectivePlan({ plan: 'free', compPlan: 'agency', compUntil: daysFromNow(10), now: NOW }) === 'agency', 'ενεργό comp agency ανυψώνει');
ok(effectivePlan({ plan: 'free', compPlan: 'owner', compUntil: daysFromNow(-1), now: NOW }) === 'free', 'ληγμένο comp δεν ανυψώνει');
ok(effectivePlan({ plan: 'owner', compPlan: 'owner', compUntil: daysFromNow(10), now: NOW }) === 'owner', 'comp ίσο με βασικό δεν αλλάζει');
ok(effectivePlan({ plan: 'agency', compPlan: 'owner', compUntil: daysFromNow(10), now: NOW }) === 'agency', 'comp μικρότερο από βασικό δεν υποβαθμίζει');
ok(effectivePlan({ plan: 'free', compPlan: 'agency', compUntil: 'not-a-date', now: NOW }) === 'free', 'άκυρη ημερομηνία comp αγνοείται');
ok(effectivePlan({ plan: 'free', compUntil: daysFromNow(10), now: NOW }) === 'free', 'comp χωρίς compPlan αγνοείται');

// ── activeComp ──
ok(activeComp({ compPlan: 'owner', compUntil: daysFromNow(5), now: NOW })?.plan === 'owner', 'activeComp επιστρέφει owner');
ok(activeComp({ compPlan: 'owner', compUntil: daysFromNow(-5), now: NOW }) === null, 'activeComp ληγμένο → null');
ok(activeComp({ now: NOW }) === null, 'activeComp χωρίς στοιχεία → null');

// ── Δυνατότητες ανά ελάχιστο πλάνο ──
ok(FEATURE_MIN_PLAN.multi_property === 'owner', 'multi_property ≥ owner');
ok(FEATURE_MIN_PLAN.comparison === 'owner', 'comparison ≥ owner');
// Τα φορολογικά ΞΕΚΛΕΙΔΩΝΟΥΝ ΣΤΟ 3,90: αυτός είναι ο λόγος ύπαρξης του
// πλάνου «Ένα ακίνητο». Πριν, ο ιδιοκτήτης ενός σπιτιού πλήρωνε 9,90 για τρία
// ακίνητα ώστε να πάρει το Ε2 που αφορά το ένα του.
// ΑΠΟ 25.09.2026 ΔΩΡΕΑΝ: ο «Ιδιοκτήτης» χωρίς συνδρομή έχει τα φορολογικά.
ok(FEATURE_MIN_PLAN.e2_export === 'free', 'e2_export δωρεάν');
ok(FEATURE_MIN_PLAN.rent_collection === 'free', 'rent_collection δωρεάν');
ok(FEATURE_MIN_PLAN.clients === 'agency', 'clients ≥ agency');
ok(FEATURE_MIN_PLAN.portfolio === 'agency', 'portfolio ≥ agency');
ok(FEATURE_MIN_PLAN.report_branding === 'agency', 'report_branding ≥ agency');

// free δεν έχει καμία κλειδωμένη δυνατότητα
const free: EntitlementInput = { plan: 'free' };
ok(hasFeature(free, 'multi_property') === false, 'free δεν έχει multi_property');
ok(hasFeature(free, 'comparison') === false, 'free δεν έχει comparison');
ok(hasFeature(free, 'e2_export') === true, 'free έχει e2_export');
ok(hasFeature(free, 'clients') === false, 'free δεν έχει clients');
ok(hasFeature(free, 'portfolio') === false, 'free δεν έχει portfolio');
ok(hasFeature(free, 'report_branding') === false, 'free δεν έχει report_branding');

// owner έχει owner-δυνατότητες αλλά όχι agency
const owner: EntitlementInput = { plan: 'owner' };
ok(hasFeature(owner, 'multi_property') === true, 'owner έχει multi_property');
ok(hasFeature(owner, 'comparison') === true, 'owner έχει comparison');
ok(hasFeature(owner, 'e2_export') === true, 'owner έχει e2_export');
ok(hasFeature(owner, 'rent_collection') === true, 'owner έχει rent_collection');
ok(hasFeature(owner, 'clients') === false, 'owner ΔΕΝ έχει clients');
ok(hasFeature(owner, 'portfolio') === false, 'owner ΔΕΝ έχει portfolio');
ok(hasFeature(owner, 'report_branding') === false, 'owner ΔΕΝ έχει report_branding');

// ── ΚΙΝΗΣΕΙΣ ΤΡΑΠΕΖΑΣ ΑΠΟ «ΙΔΙΟΚΤΗΤΗΣ+» (απόφαση ιδιοκτήτη 24/11/2026) ──
// Η εισαγωγή CSV με αντιστοίχιση ενοικίων κατέβηκε ένα σκαλί. Το ημερολόγιο
// άρθρων μένει στο «Επαγγελματίας»: οι δύο δεν κρέμονται πια από το ίδιο σκαλί.
ok(FEATURE_MIN_PLAN.bank_import === 'owner', 'bank_import ≥ owner');
ok(FEATURE_MIN_PLAN.accounting_journal === 'agency', 'accounting_journal μένει ≥ agency');
ok(hasFeature(owner, 'bank_import') === true, 'owner έχει bank_import');
ok(hasFeature({ plan: 'owner', profileType: 'individual' }, 'bank_import') === true, 'owner ιδιώτης έχει bank_import');
ok(hasFeature(owner, 'accounting_journal') === false, 'owner ΔΕΝ έχει accounting_journal');
ok(hasFeature(free, 'bank_import') === false, 'free ΔΕΝ έχει bank_import');
ok(hasFeature({ plan: 'solo' }, 'bank_import') === false, 'solo ΔΕΝ έχει bank_import');
ok(requiredPlanForFeature('bank_import') === 'owner', 'required feature bank_import = owner');

// agency έχει τα πάντα
const agency: EntitlementInput = { plan: 'agency' };
(['multi_property','comparison','e2_export','rent_collection','clients','portfolio','report_branding','bank_import'] as const)
  .forEach(feat => ok(hasFeature(agency, feat) === true, `agency έχει ${feat}`));

// partner (free βάση) έχει τα πάντα μέσω ανύψωσης
const partner: EntitlementInput = { plan: 'free', partner: true };
ok(hasFeature(partner, 'clients') === true, 'partner έχει clients');
ok(hasFeature(partner, 'portfolio') === true, 'partner έχει portfolio');

// comp owner ξεκλειδώνει owner-δυνατότητες μόνο
const compOwner: EntitlementInput = { plan: 'free', compPlan: 'owner', compUntil: daysFromNow(15), now: NOW };
ok(hasFeature(compOwner, 'comparison') === true, 'comp owner ξεκλειδώνει comparison');
ok(hasFeature(compOwner, 'clients') === false, 'comp owner ΔΕΝ ξεκλειδώνει clients');

// ── Καρτέλες ──
ok(TAB_MIN_PLAN.comparison === 'owner', 'tab comparison ≥ owner');
ok(TAB_MIN_PLAN.portfolio === 'owner', 'tab portfolio ≥ owner: εκεί ζει η σύγκριση που δίνει ο πίνακας στο Ιδιοκτήτης+');
ok(FEATURE_MIN_PLAN.portfolio === 'agency', 'η συγκεντρωτική εικόνα μένει στο Επαγγελματίας');
ok(TAB_MIN_PLAN.clients === 'agency', 'tab clients ≥ agency');
ok(isTabAllowed(free, 'overview') === true, 'free βλέπει overview');
ok(isTabAllowed(free, 'finances') === true, 'free βλέπει δαπάνες');
ok(isTabAllowed(free, 'accounting') === true, 'free βλέπει λογιστική');
ok(isTabAllowed(free, 'tenant') === true, 'free βλέπει ενοικιαστή');
ok(isTabAllowed(free, 'inventory') === true, 'free βλέπει απογραφή');
ok(isTabAllowed(free, 'comparison') === false, 'free ΔΕΝ βλέπει σύγκριση');
ok(isTabAllowed(free, 'clients') === false, 'free ΔΕΝ βλέπει πελατολόγιο');
ok(isTabAllowed(owner, 'comparison') === true, 'owner βλέπει σύγκριση');
ok(isTabAllowed(owner, 'clients') === false, 'owner ΔΕΝ βλέπει πελατολόγιο');
ok(isTabAllowed(agency, 'clients') === true, 'agency βλέπει πελατολόγιο');
ok(isTabAllowed(agency, 'portfolio') === true, 'agency βλέπει χαρτοφυλάκιο');
ok(requiredPlanForTab('comparison') === 'owner', 'required tab comparison = owner');
ok(requiredPlanForTab('overview') === 'free', 'required tab overview = free (default)');
ok(requiredPlanForFeature('clients') === 'agency', 'required feature clients = agency');

// ── Σχετικότητα καρτέλας ανά προφίλ (portfolio/clients μόνο σε επαγγελματίες) ──
ok(PROFESSIONAL_ONLY_TABS.has('portfolio') === false, 'portfolio: φτάνει και ο ιδιώτης με Ιδιοκτήτης+');
ok(PROFESSIONAL_ONLY_TABS.has('clients') === true, 'clients professional-only');
ok(isTabPurchasable('individual', 'portfolio') === true, 'ιδιώτης με Ιδιοκτήτης+: η καρτέλα με τη σύγκριση');
ok(isTabPurchasable('individual', 'clients') === false, 'ιδιώτης δεν βλέπει πελατολόγιο καθόλου');
ok(isTabPurchasable('professional', 'portfolio') === true, 'επαγγελματίας βλέπει χαρτοφυλάκιο (έστω κλειδωμένο)');
ok(isTabPurchasable('individual', 'comparison') === true, 'ιδιώτης βλέπει σύγκριση (μπορεί να πάρει owner)');
ok(isTabPurchasable('individual', 'overview') === true, 'ιδιώτης βλέπει overview');
// Το νέο, ρητό όνομα: «θα το φτάσει ποτέ αυτό το προφίλ;» — τίποτα άλλο.
ok(isTabPurchasable('individual', 'clients') === false, 'ο ιδιώτης δεν αγοράζει ποτέ πελατολόγιο');
ok(isTabPurchasable('individual', 'comparison') === true, 'ο ιδιώτης φτάνει τη σύγκριση με το πλάνο Ιδιοκτήτης');
ok(isTabPurchasable('professional', 'overview') === true, 'ο επαγγελματίας βλέπει και τις δωρεάν καρτέλες');
ok(isTabPurchasable('professional', 'clients') === true, 'ο επαγγελματίας φτάνει το πελατολόγιο');
// Η λίστα παράγεται από το TAB_MIN_PLAN — καμία δεύτερη πηγή αλήθειας.
ok([...PROFESSIONAL_ONLY_TABS].sort().join(',') === 'clients', 'παράγεται ακριβώς από τα πλάνα των καρτελών');

// ── Όριο ακινήτων ──
ok(propertyLimit(free) === 1, 'free → 1 ακίνητο');
ok(propertyLimit(owner) === 10, 'owner → 10 ακίνητα');
ok(propertyLimit(agency) === 50, 'agency → 50 ακίνητα');
ok(propertyLimit(partner) === 50, 'partner → 50 ακίνητα');
ok(canAddProperty(free, 0) === true, 'free μπορεί το 1ο');
ok(canAddProperty(free, 1) === false, 'free ΔΕΝ μπορεί 2ο');
ok(canAddProperty(owner, 9) === true, 'owner μπορεί το 10ο');
ok(canAddProperty(owner, 10) === false, 'owner φράζει στα 10');
ok(canAddProperty(agency, 49) === true, 'agency μπορεί το 50ό');
ok(canAddProperty(agency, 50) === false, 'agency φράζει στα 50');
// ── ΟΙ ΘΕΣΕΙΣ ΑΠΟ ΣΥΣΤΑΣΕΙΣ ────────────────────────────────────────────────
// Η βάση τις μετρά στο `enforce_property_limit` από τον Αύγουστο. Η εφαρμογή
// δεν τις διάβαζε ποτέ: ο χρήστης που έφερνε φίλο έβλεπε «3 από 3» και κλειστό
// κουμπί, ενώ η βάση θα δεχόταν το τέταρτο ακίνητο. Ο ίδιος κανόνας και στις
// δύο πλευρές, ΜΑΖΙ με τη λήξη — μια θέση χωρίς ημερομηνία δεν μετρά.
{
  const NOW = Date.parse('2026-08-21T10:00:00Z');
  const bonus = (n: number | null, until: string | null) =>
    ({ ...owner, bonusProperties: n, bonusUntil: until, now: NOW });

  ok(propertyLimit(bonus(1, '2026-09-21T10:00:00Z')) === 11, 'μία θέση σε ισχύ ανεβάζει το όριο στα 11');
  ok(propertyLimit(bonus(3, '2026-09-21T10:00:00Z')) === 13, 'τρεις θέσεις, τρία ακίνητα πάνω από τα δέκα');
  ok(canAddProperty(bonus(1, '2026-09-21T10:00:00Z'), 10) === true, 'και το κουμπί ανοίγει για το ενδέκατο');

  // ── Η ΛΗΞΗ ────────────────────────────────────────────────────────────
  ok(propertyLimit(bonus(1, '2026-08-20T10:00:00Z')) === 10, 'ληγμένη θέση δεν μετρά');
  ok(propertyLimit(bonus(1, '2026-08-21T10:00:00Z')) === 10, 'ούτε αυτή που λήγει ΑΚΡΙΒΩΣ τώρα');
  ok(propertyLimit(bonus(1, null)) === 10, 'θέση χωρίς ημερομηνία λήξης δεν μετρά');
  ok(propertyLimit(bonus(1, '   ')) === 10, 'ούτε με κενή ημερομηνία');
  ok(propertyLimit(bonus(1, 'όχι ημερομηνία')) === 10, 'ούτε με ημερομηνία που δεν διαβάζεται');

  // ── ΤΑ ΣΚΟΥΠΙΔΙΑ ΔΕΝ ΜΕΓΑΛΩΝΟΥΝ ΤΟ ΟΡΙΟ ───────────────────────────────
  ok(propertyLimit(bonus(0, '2026-09-21T10:00:00Z')) === 10, 'μηδέν θέσεις, μηδέν αλλαγή');
  ok(propertyLimit(bonus(-4, '2026-09-21T10:00:00Z')) === 10, 'αρνητικές θέσεις δεν μικραίνουν το όριο');
  ok(propertyLimit(bonus(null, '2026-09-21T10:00:00Z')) === 10, 'κενό πλήθος δεν είναι θέση');
  ok(propertyLimit({ ...owner, bonusProperties: 2.7, bonusUntil: '2026-09-21T10:00:00Z', now: NOW }) === 12,
     'τα δεκαδικά στρογγυλοποιούνται προς τα κάτω');

  // ── ΤΟ ΑΠΕΡΙΟΡΙΣΤΟ ΜΕΝΕΙ ΑΠΕΡΙΟΡΙΣΤΟ ──────────────────────────────────
  ok(propertyLimit({ plan: 'office', bonusProperties: 5, bonusUntil: '2026-09-21T10:00:00Z', now: NOW }) === Infinity,
     'το απεριόριστο δεν γίνεται αριθμός επειδή κερδήθηκε θέση');
}

ok(canAddProperty(compOwner, 9) === true, 'comp owner μπορεί έως 10');
ok(canAddProperty(compOwner, 10) === false, 'comp owner σταματά στα 10');

// ── Δωρεάν δοκιμή 30 ημερών ─────────────────────────────────────────────────
{
  const DAY = 86400000;
  const now = Date.parse('2026-07-27T12:00:00Z');
  const mk = (daysAgo: number, extra = {}) =>
    ({ createdAt: new Date(now - daysAgo * DAY).toISOString(), now, ...extra });

  ok(trialState(mk(3)).active === true, 'νέος λογαριασμός → δοκιμή ενεργή');
  ok(trialState(mk(3)).daysLeft === 27, 'μένουν 27 ημέρες');
  ok(trialState(mk(31)).active === false, 'μετά τις 30 ημέρες → δοκιμή έληξε');
  ok(trialState({ now }).active === false, 'χωρίς createdAt → καμία δοκιμή');

  // ── Η ΔΟΚΙΜΗ ΕΙΝΑΙ ΜΙΑ ΑΝΑ ΛΟΓΑΡΙΑΣΜΟ ──────────────────────────────────
  // ΤΟ ΣΕΝΑΡΙΟ ΠΟΥ ΕΔΙΝΕ ΔΩΡΕΑΝ ΠΡΟΪΟΝ: ο πελάτης αγοράζει, μπαίνει σε δοκιμή
  // στον έμπορο, ακυρώνει τη ΔΕΥΤΕΡΗ ημέρα. Η συνδρομή πεθαίνει, το `plan`
  // γίνεται 'free' — και η τοπική δοκιμή συνέχιζε να του δίνει «Ιδιοκτήτης+»
  // για άλλες είκοσι οκτώ ημέρες, επειδή ο λογαριασμός ήταν ακόμη νέος.
  const sealed = { trialUsedAt: new Date(now - 2 * DAY).toISOString() };
  ok(trialState(mk(3, sealed)).active === false, 'με σφραγισμένη δοκιμή → καμία τοπική δοκιμή');
  ok(trialState(mk(3, sealed)).daysLeft === 0, 'και καμία ημέρα δεν απομένει');
  ok(effectivePlan(mk(3, sealed)) === 'free', 'ο ακυρωμένος πέφτει σε «χωρίς συνδρομή»');
  ok(propertyLimit(mk(3, sealed)) === 1, 'και το όριο γυρίζει στο ένα ακίνητο');
  // Η ΣΦΡΑΓΙΔΑ ΚΟΒΕΙ ΤΟ ΔΩΡΟ, ΟΧΙ ΤΗΝ ΑΓΟΡΑ. Ο,τι έγραψε ο webhook στο `plan`
  // μετράει ακέραιο· αλλιώς κάθε συνδρομητής θα έχανε ό,τι πλήρωσε.
  ok(effectivePlan(mk(3, { ...sealed, plan: 'agency' })) === 'agency',
    'η πληρωμένη συνδρομή δεν θίγεται από τη σφραγίδα');
  // Και οι δωρεάν μήνες των συστάσεων είναι ΑΛΛΟ πράγμα από τη δοκιμή.
  ok(effectivePlan(mk(3, { ...sealed, compPlan: 'owner', compUntil: new Date(now + 5 * DAY).toISOString() })) === 'owner',
    'οι δωρεάν μήνες σύστασης δεν θίγονται');
  // Ο ίδιος κανόνας ζει στη `public.user_plan_rank` και οι έλεγχοι απομόνωσης
  // τον επιβεβαιώνουν σε πραγματικό Postgres: εδώ ελέγχεται η ΟΘΟΝΗ, εκεί η
  // ΒΑΣΗ που κόβει το «Προσθήκη ακινήτου». Πρέπει να λένε το ίδιο.

  // Η δοκιμή δίνει ΠΑΝΤΑ «Ιδιοκτήτης» — ίδιο με τον server και τους Όρους χρήσης.
  ok(effectivePlan(mk(5)) === 'owner', 'δοκιμή ιδιώτη → owner');
  ok(effectivePlan(mk(5, { profileType: 'professional' })) === 'owner', 'δοκιμή επαγγελματία → ΕΠΙΣΗΣ owner (όχι agency)');
  ok(propertyLimit(mk(5, { profileType: 'professional' })) === 10, 'το όριο δοκιμής είναι 10, όσο και του server');
  ok(effectivePlan(mk(40)) === 'free', 'μετά τη λήξη → free');

  // ── ΤΟ ΔΕΥΤΕΡΟ ΑΚΙΝΗΤΟ ΘΕΛΕΙ ΣΥΝΔΡΟΜΗ ΚΑΙ ΣΤΗ ΔΟΚΙΜΗ (30/12/2026) ──────────
  {
    const from = Date.parse(TRIAL_ONE_PROPERTY_FROM);
    const at = (ms: number, extra = {}) => ({ createdAt: new Date(ms).toISOString(), now: from + 3 * DAY, ...extra });
    ok(propertyLimit(at(from - 1)) === 10, 'λογαριασμός πριν από την αλλαγή: 10 ως το τέλος της δοκιμής');
    ok(propertyLimit(at(from)) === 1 && !canAddProperty(at(from), 1), 'νέος λογαριασμός σε δοκιμή: το δεύτερο θέλει συνδρομή');
    ok(canAddProperty(at(from), 0), 'το πρώτο μπαίνει χωρίς συνδρομή');
    ok(effectivePlan(at(from)) === 'owner', 'οι δυνατότητες της δοκιμής δεν αλλάζουν');
    ok(propertyLimit(at(from, { plan: 'owner', trialUsedAt: new Date(from).toISOString() })) === 10, 'με συνδρομή: 10');
    ok(propertyLimit(at(from, { compPlan: 'owner', compUntil: new Date(from + 9 * DAY).toISOString() })) === 10, 'δωρεάν μήνες: όπως πριν');
    ok(propertyLimit(at(from, { partner: true })) === 50 && propertyLimit(at(from, { firmReward: true })) === 50, 'συνεργάτης και γραφείο: όπως πριν');
    ok(propertyLimit(at(from, { bonusProperties: 1, bonusUntil: new Date(from + 9 * DAY).toISOString() })) === 2, 'θέση από πρόσκληση: ένα παραπάνω');
  }

  // Η δοκιμή δεν υποβαθμίζει ποτέ πληρωμένο πλάνο.
  ok(effectivePlan(mk(40, { plan: 'agency' })) === 'agency', 'πληρωμένο agency μένει agency μετά τη δοκιμή');
  ok(effectivePlan(mk(5, { plan: 'agency' })) === 'agency', 'πληρωμένο agency δεν πέφτει σε owner λόγω δοκιμής');

  // Στη δοκιμή ξεκλειδώνουν τα χαρακτηριστικά για τα οποία θα πληρώσει.
  ok(hasFeature(mk(5), 'e2_export') === true, 'δοκιμή ξεκλειδώνει Ε2');
  // Μετά τη λήξη κλειδώνει ό,τι είναι πληρωμένο· το Ε2 μένει, είναι δωρεάν.
  ok(hasFeature(mk(40), 'comparison') === false, 'μετά τη λήξη κλειδώνει η σύγκριση');
  ok(hasFeature(mk(40), 'e2_export') === true, 'μετά τη λήξη το Ε2 μένει');
}

// ── ΟΤΑΝ Η ΛΗΞΗ ΔΕΝ ΕΙΝΑΙ ΛΗΞΗ ──────────────────────────────────────────────
// Η πρόσβαση χωρίς λήξη γράφεται με μακρινή ημερομηνία, γιατί η στήλη θέλει τιμή.
// Η οθόνη δεν επιτρέπεται να την τυπώσει: «έως τις 1 Ιανουαρίου 2100» διαβάζεται
// ως αστείο εκεί που ο χρήστης περιμένει όρο.
{
  const now = Date.UTC(2026, 7, 11);
  ok(isOpenEnded('2100-01-01', now) === true, 'το 2100 δεν είναι προθεσμία, είναι «ποτέ»');
  ok(isOpenEnded('2027-01-01', now) === false, 'ένας χρόνος μπροστά είναι κανονική λήξη');
  ok(isOpenEnded('2036-09-01', now) === true, 'πάνω από δέκα χρόνια μετρά ως «χωρίς λήξη»');
  ok(isOpenEnded('2036-07-01', now) === false, 'λίγο κάτω από δέκα χρόνια παραμένει ημερομηνία');
  ok(isOpenEnded(null, now) === false, 'χωρίς ημερομηνία, κανένα συμπέρασμα');
  ok(isOpenEnded('χθες', now) === false, 'ό,τι δεν είναι ημερομηνία δεν γίνεται «ποτέ»');
  ok(isOpenEnded('2020-01-01', now) === false, 'περασμένη ημερομηνία δεν είναι «χωρίς λήξη»');
}

// ── ΤΟ `?plan=` ΤΗΣ ΕΓΓΡΑΦΗΣ ────────────────────────────────────────────────
// Η παράμετρος γράφεται με το χέρι στη διεύθυνση. Δεκτά μόνο τα τέσσερα πακέτα
// με τιμή· το «free» είναι κατάσταση, όχι επιλογή και ό,τι άλλο δεν υπάρχει.
ok(planFromParam('solo') === 'owner', 'ο παλιός σύνδεσμος solo οδηγεί στο Ιδιοκτήτης+ (A4)');
ok(planFromParam('owner') === 'owner', 'το owner περνά');
ok(planFromParam('agency') === 'agency', 'το agency περνά');
ok(planFromParam('office') === 'office', 'το office περνά');
ok(planFromParam('free') === null, 'το free δεν είναι επιλογή πακέτου');
ok(planFromParam('trial') === null, 'πακέτο που δεν υπάρχει δεν γίνεται δεκτό');
ok(planFromParam('OWNER') === null, 'η γραφή δεν διορθώνεται σιωπηλά');
ok(planFromParam(null) === null, 'χωρίς παράμετρο, καμία επιλογή');
ok(planFromParam('') === null, 'κενή παράμετρος, καμία επιλογή');
// Ο,τι περνά τον έλεγχο πρέπει να είναι αγοράσιμο από ΚΑΠΟΙΟ προφίλ. Ο τύπος
// προφίλ δεν έχει δηλωθεί ακόμη στην εγγραφή, οπότε αυτό είναι το ανώτατο που
// μπορεί να επαληθευτεί εκείνη τη στιγμή.
for (const id of ['solo', 'owner', 'agency', 'office'] as const) {
  const chosen = planFromParam(id);
  ok(chosen !== null
    && (ALLOWED_PLANS['individual'].includes(chosen) || ALLOWED_PLANS['professional'].includes(chosen)),
    `το ${id} αγοράζεται από κάποιο προφίλ`);
}

// ── Η ΥΠΟΒΑΘΜΙΣΗ ΠΟΥ ΠΕΡΙΜΕΝΕΙ ΤΗΝ ΑΝΑΝΕΩΣΗ ──────────────────────────────
// Ο έμπορος αλλάζει την παραλλαγή τη στιγμή του αιτήματος: ο webhook γράφει
// αμέσως το χαμηλό πακέτο, ενώ ο πελάτης έχει πληρώσει ολόκληρη την περίοδο
// στο ψηλό. Ο ίδιος κανόνας ζει στη `public.user_plan_rank` και το db-replay
// τον ελέγχει εκεί με βαθμούς.
{
  const now = NOW;
  const held = { plan: 'solo', holdPlan: 'agency', holdUntil: daysFromNow(10), now };
  ok(effectivePlan(held) === 'agency', 'η κράτηση δίνει το πληρωμένο πακέτο');
  ok(activeHold(held)?.plan === 'agency', 'η κράτηση αναγνωρίζεται');
  ok(propertyLimit(held) === propertyLimit({ plan: 'agency', now }), 'και το όριο ακινήτων είναι του πληρωμένου');

  const expired = { plan: 'solo', holdPlan: 'agency', holdUntil: daysFromNow(-1), now };
  ok(effectivePlan(expired) === 'solo', 'στην ανανέωση η κράτηση λήγει μόνη της');
  ok(activeHold(expired) === null, 'ληγμένη κράτηση δεν είναι κράτηση');

  // ΚΑΙ ΔΕΝ ΑΝΑΣΤΑΙΝΕΙ ΝΕΚΡΗ ΣΥΝΔΡΟΜΗ. Οταν οι πληρωμές σταματήσουν, ο webhook
  // γράφει «free»: η κράτηση δεν επιτρέπεται να χαρίσει το ακριβό πακέτο.
  const dead = { plan: 'free', holdPlan: 'office', holdUntil: daysFromNow(300), trialUsedAt: daysFromNow(-40), createdAt: daysFromNow(-60), now };
  ok(activeHold(dead) === null, 'χωρίς συνδρομή, καμία κράτηση');
  ok(effectivePlan(dead) === 'free', 'ΔΩΡΕΑΝ ΠΡΟΪΟΝ: η κράτηση κράτησε νεκρή συνδρομή');

  // Η κράτηση ΑΝΕΒΑΖΕΙ, δεν κατεβάζει: αναβάθμιση μέσα σε κράτηση δεν χάνεται.
  const upgraded = { plan: 'office', holdPlan: 'solo', holdUntil: daysFromNow(10), now };
  ok(effectivePlan(upgraded) === 'office', 'η κράτηση δεν κατεβάζει ποτέ');

  ok(activeHold({ plan: 'solo', holdPlan: 'agency', holdUntil: null, now }) === null, 'χωρίς ημερομηνία, καμία κράτηση');
  ok(activeHold({ plan: 'solo', holdPlan: null, holdUntil: daysFromNow(10), now }) === null, 'χωρίς πακέτο, καμία κράτηση');
  ok(activeHold({ plan: 'solo', holdPlan: 'agency', holdUntil: 'αύριο', now }) === null, 'ό,τι δεν είναι ημερομηνία δεν κρατά');
}

// ── ΤΟ `?cycle=` ΤΗΣ ΕΓΓΡΑΦΗΣ ──────────────────────────────────────────────
// «Κανένα πακέτο» είναι υπαρκτή κατάσταση· «κανένας κύκλος» δεν είναι. Οταν
// λείπει ή δεν αναγνωρίζεται, ισχύει ο μηνιαίος — και η οθόνη τον γράφει.
ok(cycleFromParam('monthly') === 'monthly', 'το monthly περνά');
ok(cycleFromParam('annual') === 'annual', 'το annual περνά');
ok(cycleFromParam('ANNUAL') === 'annual', 'τα κεφαλαία δεν χάνουν την επιλογή');
ok(cycleFromParam(' annual ') === 'annual', 'τα κενά δεν χάνουν την επιλογή');
ok(cycleFromParam('weekly') === 'monthly', 'άγνωστος κύκλος πέφτει στον μηνιαίο');
ok(cycleFromParam(null) === 'monthly', 'χωρίς παράμετρο, μηνιαίος');
ok(cycleFromParam('') === 'monthly', 'κενή παράμετρος, μηνιαίος');

// ── ΠΟΥ ΠΡΟΣΓΕΙΩΝΕΤΑΙ Η ΕΓΓΡΑΦΗ ΚΑΙ Η ΣΥΝΔΕΣΗ ──────────────────────────────
ok(checkoutLanding('owner', 'annual') === '/tameio?plan=owner&cycle=annual', 'με πακέτο, στο ταμείο με πακέτο και κύκλο');
ok(checkoutLanding(null, 'monthly') === '/dashboard', 'χωρίς πακέτο, στον πίνακα');

// ── Ο ΤΥΠΟΣ ΠΡΟΦΙΛ ΠΟΥ ΑΓΟΡΑΖΕΙ ΤΟ ΠΑΚΕΤΟ ────────────────────────────────
// Το αντίστροφο του ALLOWED_PLANS. Υπάρχει για μία στιγμή: η αγορά γίνεται
// ΠΡΙΝ δηλωθεί ο τύπος και το πακέτο είναι η δήλωση.
ok(profileForPlan('agency') === 'professional', 'το agency θέλει επαγγελματία');
ok(profileForPlan('office') === 'professional', 'το office θέλει επαγγελματία');
ok(profileForPlan('solo') === 'individual', 'το solo είναι ιδιώτη');
ok(profileForPlan('owner') === 'individual', 'το owner είναι ιδιώτη');
ok(profileForPlan('free') === 'individual', 'χωρίς συνδρομή, ιδιώτης');
// Ο ΚΑΝΟΝΑΣ ΚΛΕΙΝΕΙ: ό,τι επιστρέφει πρέπει να ΜΠΟΡΕΙ να αγοράσει το πακέτο.
// Αλλιώς ο webhook θα έγραφε τύπο που κλειδώνει αυτό που μόλις πληρώθηκε.
for (const id of ['free', 'solo', 'owner', 'agency', 'office'] as const) {
  ok(ALLOWED_PLANS[profileForPlan(id)].includes(id), `ο τύπος του ${id} το αγοράζει`);
}

// ── ΑΚΥΡΩΜΕΝΗ ΣΥΝΔΡΟΜΗ: ΛΗΓΕΙ ΣΤΗΝ ΩΡΑ ΤΗΣ, ΟΧΙ ΟΤΑΝ ΦΤΑΣΕΙ ΓΕΓΟΝΟΣ ─────────
// Ιδιος κανόνας με την `public.user_plan_rank` (20260927200000).
{
  const T = Date.parse('2026-10-01T00:00:00Z');
  ok(livePlan({ plan: 'agency', subscription_status: 'cancelled', mor_ends_at: '2026-10-15T00:00:00Z' }, T) === 'agency',
     'ακυρωμένη με πληρωμένη περίοδο που τρέχει: κρατά το πακέτο');
  ok(livePlan({ plan: 'agency', subscription_status: 'cancelled', mor_ends_at: '2026-09-30T00:00:00Z' }, T) === 'free',
     'ακυρωμένη που έληξε: δωρεάν ακόμη κι αν η στήλη γράφει agency');
  ok(livePlan({ plan: 'agency', subscription_status: 'active', mor_ends_at: '2026-09-30T00:00:00Z' }, T) === 'agency',
     'ενεργή: η ημερομηνία λήξης δεν κρίνει');
  ok(livePlan({ plan: 'agency', subscription_status: 'cancelled', mor_ends_at: null }, T) === 'agency',
     'χωρίς ημερομηνία: η στήλη αποφασίζει, όπως πριν');
  ok(livePlan(null, T) === 'free', 'χωρίς γραμμή: δωρεάν');
  // Η ΑΠΟΤΥΧΗΜΕΝΗ ΠΛΗΡΩΜΗ ΚΡΑΤΑ ΤΟ ΠΑΚΕΤΟ ΜΟΝΟ ΜΕΣΑ ΣΤΗ ΧΑΡΗ (έλεγχος 12/11/2026).
  const DAY = 86_400_000;
  const failedAgo = (d: number) => new Date(T - d * DAY).toISOString();
  ok(livePlan({ plan: 'agency', subscription_status: 'past_due', mor_past_due_at: failedAgo(1) }, T) === 'agency',
     'past_due μέσα στη χάρη: κρατά το πακέτο');
  ok(livePlan({ plan: 'agency', subscription_status: 'past_due', mor_past_due_at: failedAgo(PAST_DUE_GRACE_DAYS + 1) }, T) === 'free',
     'past_due μετά τη χάρη: δωρεάν, όπως στη βάση');
  ok(livePlan({ plan: 'agency', subscription_status: 'past_due', mor_past_due_at: null }, T) === 'agency',
     'past_due χωρίς ώρα: η στήλη αποφασίζει');
}

// ── Σύνδεση myDATA: από το «Ιδιοκτήτης+» (απόφαση ιδιοκτήτη 24/11/2026) ──
{
  const F = 'mydata_sync' as Parameters<typeof hasFeature>[1];
  const paid = { trialUsedAt: '2026-01-01T00:00:00Z' };
  ok(FEATURE_MIN_PLAN[F] === 'owner', 'myDATA: ελάχιστο πακέτο owner');
  ok(hasFeature({ plan: 'owner', ...paid }, F), 'myDATA: owner ναι');
  ok(hasFeature({ plan: 'agency', ...paid }, F), 'myDATA: agency ναι (ό,τι ανοίγει μένει ανοιχτό)');
  ok(!hasFeature({ plan: 'solo', ...paid }, F), 'myDATA: solo (βασικό) όχι');
  ok(!hasFeature({ plan: 'free', ...paid }, F), 'myDATA: free όχι');
  // Ιδια τιμή με τη βάση (`private.mydata_min_plan()`, 20261124100000).
  const sql = readFileSync('supabase/migrations/20261124100000_to_mydata_thorakizetai.sql', 'utf8');
  ok(new RegExp(`function private\\.mydata_min_plan\\(\\)[\\s\\S]*?select '${FEATURE_MIN_PLAN[F]}'::text`).test(sql), 'myDATA: η βάση ζητά το ίδιο πακέτο');
}

console.log(`\nbilling/entitlements.ts — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
