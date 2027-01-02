'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΤΑΣΤΑΣΗ ΤΟΥ ΠΙΝΑΚΑ: ΧΡΗΣΤΗΣ, ΑΚΙΝΗΤΑ, ΠΛΟΗΓΗΣΗ, ΡΥΘΜΙΣΕΙΣ, ΕΝΕΡΓΕΙΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Ό,τι φορτώνει και θυμάται το κέλυφος του πίνακα: ο χρήστης και το πλάνο
// του, τα ακίνητα και το ενεργό, η καρτέλα και η ορατότητά της, οι
// ειδοποιήσεις του μενού, η διαγραφή ακινήτου, η αποσύνδεση και οι εντολές
// της παλέτας. Η σελίδα (page.tsx) μόνο το αποδίδει.
// ═══════════════════════════════════════════════════════════════════════════
import { useNavHistory } from '../useNavHistory'
import { useEffect, useState, useCallback, useMemo, useRef, useSyncExternalStore } from 'react'
import { A11Y_KEY, APP_ATTR, applyA11y, parseA11y } from '@/lib/core/a11yPrefs'
import { createClient } from '@/lib/supabase/client'
import { REFERRAL_SAVED_EVENT } from '@/lib/data/accountantInvites';
import { hardNavigate } from '@/lib/core/navigate'
import { endSession, SIGN_OUT_FAILED } from '@/lib/auth/endSession'
import { anyKeptUnsaved } from '../keptDrafts'
import { navLabel } from '@/lib/nav/labels'
import * as propertyStore from '@/lib/data/properties'
import * as teamStore from '@/lib/data/team'
import { setTeamScope } from '@/lib/supabase/teamGuard'
import { countChanged, reportPropertyCount } from '@/lib/billing/usageClient'
import * as documentStore from '@/lib/data/documents'
import * as feedStore from '@/lib/data/calendarFeed'
import * as tenantStore from '@/lib/data/tenants'
import { confirmLeavesLong } from '../statusAsk'
import { syncOwnerTaxDeadlines } from '@/lib/calendar/taxSync'
import * as settingsStore from '@/lib/data/settings'
import { enfiaCarrySettings, type EnfiaCarry } from '@/lib/tools/enfiaCarry'
import { rentDraftKey, rentWizardDraft } from '@/lib/tools/rentCarry'
import { writeDraft } from '@/lib/ui/dismiss'
import { athensToday } from '@/lib/core/time'
import { formatNavHash, parseNavHash } from '@/lib/nav/history'
import { lastProperty, pickProperty, rememberProperty } from '@/lib/property/lastSelected'
// Το προφίλ χρέωσης έχει ένα σπίτι: lib/data/billing.
import * as billing from '@/lib/data/billing'
import { readFirmReward } from '@/lib/billing/firmReward'
import type { User } from '@supabase/supabase-js'
import { readStatus, writeStatus, type PropertyStatus } from '@/lib/property/status'
import type { OwnerContext } from '@/lib/property/visibility'
import { LEGAL_FORMS, type LegalForm } from '@/lib/accounting/dossier'
import { confirmDialog, confirmDiscard } from '@/components/ConfirmDialog'
import { useAppEn } from '@/lib/i18n/appEn'
import { notify, notifyError, notifyOk } from '@/components/Toast'
import { PLAN_COLUMNS, CHECKOUT_RETURN_SAY, planFieldsFromRow, planReadApplies, pollUntil, subscriptionArrived, takeAddAfterCheckout, takeCheckoutReturn, type PlanProfileRow } from '@/lib/billing/planRefresh'
import { clearHistory as clearAssistantHistory } from '../assistantPersona'
import {
  effectivePlan, activeBonusSlots, canAddProperty, planAtLeast, trialState, PROFESSIONAL_MIN_PLAN, type EntitlementInput,
} from '@/lib/billing/entitlements'
import { PLANS, normalizePlan, type BillingCycle, type PlanId } from '@/lib/billing/plans'
import { extraPropertyCharge } from '@/lib/billing/pricing'
import { loadBillingWords } from '../useBillingWords'
import { feAuto } from '@/components/Theme'
import { reveal, sanitizeRevealed, coreTabs, type DisclosureSignals } from '@/lib/nav/disclosure'
import { workspaceOf, pin, unpin, pinsOf, withPins } from '@/lib/nav/workspace'
import { isShortTerm } from '@/lib/property/status'
import { startPanel } from '@/lib/home/start'
import { saved } from '@/components/dbWrite'
import { logActivity } from '@/lib/activity'
import { track, trackOnboarding, PRODUCT_EVENTS, toolArrivedProps, type WizardFrom } from '@/lib/analytics/events'
import type { Property } from './model'
import { NAV_ITEMS, LAUNCH, applyLaunchTab } from './nav'
import { useInventoryAlerts, useChecklistAlerts } from './alerts'


/** Η πλατφόρμα δεν αλλάζει όσο είναι ανοιχτή η σελίδα: καμία συνδρομή. */
const KBD_NEVER_CHANGES = () => () => {};

// ΤΟ ΕΝΔΕΚΑΤΟ ΑΚΙΝΗΤΟ ΧΡΕΩΝΕΤΑΙ ΚΑΙ ΔΕΝ ΤΟ ΕΛΕΓΕ ΚΑΝΕΙΣ (30/12/2026). Το πακέτο
// περιλαμβάνει κάποια ακίνητα και τα επόμενα χρεώνονται στην ανανέωση. Λέγεται πριν
// από την καταχώρηση και μετά από μαζική εισαγωγή. Λέξεις μόνο από το billingWords,
// ποσό από το pricing.ts· όσο δεν χρεώνεται τίποτα, δεν λέγεται τίποτα.
type Subscribed = { plan: PlanId; status: string | null | undefined; cycle: BillingCycle; freeSlots: number };
async function sayExtraCharge(sub: Subscribed | null, count: number) {
  const each = sub && extraPropertyCharge({ ...sub, count });
  if (!sub || each === null) return;
  const w = await loadBillingWords();
  if (!w?.live || !w.nextProperty || !w.chargeNote) return;
  notify(`${w.nextProperty.extra}: ${feAuto(each)} ${sub.cycle === 'annual' ? w.nextProperty.perYear : w.nextProperty.perMonth}. ${w.chargeNote}`, { duration: 12000 });
}

export function useDashboard() {
  // Το αγγλικό λεξικό του κελύφους, ή `null` στα ελληνικά (lib/i18n/appEn.tsx).
  const E = useAppEn('shell')
  const teamWords = useAppEn('errors')?.team
  const supabase = createClient();
  // Ο χρήστης έρχεται από `supabase.auth.getUser()` — έχει δικό του τύπο. Με
  // `any` κανένα από τα ~30 σημεία που διαβάζουν `user.id`/`user.email`/
  // `user.created_at` δεν ελεγχόταν, ούτε το `user_metadata`.
  const [user, setUser] = useState<User | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  // Για την ουρά των εισερχομένων: φέρνει μηνύματα ΟΛΩΝ των ακινήτων και ο
  // χρήστης διαλέγει πού γράφεται το καθένα.
  const [selected, setSelected] = useState<Property | null>(null);
  // ── ΤΑ ΑΚΙΝΗΤΑ ΤΗΣ ΟΜΑΔΑΣ (lib/data/team.ts) ───────────────────────────────
  // Στη λίστα μπαίνουν και όσα μου ανέθεσαν. Από εκεί και πέρα ό,τι δείχνει ο πίνακας
  // για το ακίνητο διαβάζεται με τον κάτοχό του (`ownerId`) και αθροίζει μόνο τα δικά
  // του (`scoped`). Τα όρια του πακέτου μετρούν μόνο όσα είναι δικά μου (`ownProperties`).
  const [teams, setTeams] = useState<teamStore.TeamOrg[]>([]);
  const teamsRef = useRef<teamStore.TeamOrg[]>([]);
  const meId = user?.id ?? '';
  const { ownerId, team, props: scoped } = useMemo(() => teamStore.scopeOf(selected, meId, properties, teams), [selected, meId, properties, teams]);
  const ownProperties = useMemo(() => properties.filter(p => p.user_id === meId), [properties, meId]);
  const shared = !!selected && !!meId && ownerId !== meId;
  useEffect(() => {
    if (!meId) return;
    setTeamScope({
      me: meId,
      foreign: new Map(properties.filter(p => p.user_id !== meId).map(p => [p.id, !!teams.find(t => t.owner_user_id === p.user_id)?.can_edit])),
      active: shared ? { canEdit: !!team?.can_edit } : null,
      say: teamWords,
    });
    return () => setTeamScope(null);
  }, [meId, properties, teams, shared, team, teamWords]);
  const financeProperties = scoped.map(p => ({ id: p.id, name: p.name }));
  // Η ΚΑΡΤΕΛΑ ΕΙΝΑΙ ΤΟΠΟΘΕΣΙΑ. Ήταν `useState`, οπότε η διεύθυνση έμενε
  // `/dashboard` όσο βαθιά κι αν πήγαινε ο χρήστης: το «πίσω» του περιηγητή τον
  // έβγαζε από την εφαρμογή αντί να τον γυρίσει καρτέλα, η ανανέωση τον πετούσε
  // στην Επισκόπηση και δεν μπορούσε να στείλει σύνδεσμο ούτε σελιδοδείκτη.
  // Ίδια διεπαφή — κανένα από τα είκοσι `setNav` δεν άλλαξε.
  const [nav, setNav] = useNavHistory('overview');
  // Μετά τα effects του δρομολογητή, που έρχονται τελευταία στην ίδια απόδοση.
  useEffect(() => { const t = setTimeout(applyLaunchTab, 0); return () => clearTimeout(t); }, []);
  // ΤΟ ΙΣΤΟΡΙΚΟ ΠΛΟΗΓΗΣΗΣ ΕΦΥΓΕ ΑΠΟ ΕΔΩ. Κρατούσε την προηγούμενη καρτέλα για
  // να τη δείχνει ο σύνδεσμος επιστροφής — τρία hooks και μια κατάσταση που
  // παρήγαγε κύκλους ανάμεσα σε καρτέλες που παραπέμπουν η μία στην άλλη.
  // Ο κανόνας του «πίσω» είναι πλέον ένας και σταθερός· βλ. `backTab` πιο κάτω.

  // Deep-link καρτέλα ενοικιαστή → Απογραφή/Παράδοση με προ-συμπληρωμένα στοιχεία.
  const [handoverIntent, setHandoverIntent] = useState<{tenantName?:string;tenantPhone?:string;type?:'check_in'|'check_out'}|null>(null);
  // ΤΟ ΑΚΟΡΝΤΕΟΝ ΕΦΥΓΕ ΜΑΖΙ ΜΕ ΤΙΣ ΟΜΑΔΕΣ. Εδώ ζούσαν δύο states —`openGroup` με
  // αρχική τιμή 'Οικονομικά' και ένας καθρέφτης `lastNav` που τα συγχρόνιζε
  // μέσα στην ίδια απόδοση για να μην τινάζεται η μπάρα. Δύο states, ένας
  // συγχρονισμός και ένα σχόλιο τεσσάρων γραμμών, για να ανοιγοκλείνουν δύο
  // ομάδες που δεν μπορούσαν να έχουν πάνω από τρεις γραμμές.
  // Σταδιακή αποκάλυψη: ποιες καρτέλες έχει ήδη ανοίξει ο χρήστης και αν ζήτησε
  // να τις βλέπει όλες. Φορτώνονται από τη βάση ώστε να τον ακολουθούν παντού.
  const [revealedTabs, setRevealedTabs] = useState<string[]>([]);
  // Καθρέφτης του revealedTabs για σύγχρονη ανάγνωση/γράψιμο μέσα σε effect —
  // αποτρέπει το «τελευταίο γράψιμο κερδίζει» σε γρήγορη διαδοχή πλοηγήσεων.
  const revealedRef = useRef<string[]>([]);
  // Οι πινέζες του απλού χώρου (lib/nav/workspace.ts): στην ίδια στήλη, με πρόθεμα
  // `pin:`, ξεχωριστά από ό,τι απλώς άνοιξε ο χρήστης. Κάθε εγγραφή της στήλης
  // γράφει ΚΑΙ τα δύο, ώστε η μία να μη σβήνει ποτέ την άλλη.
  const [pinnedTabs, setPinnedTabs] = useState<string[]>([]);
  const pinsRef = useRef<string[]>([]);
  // Ζωντανός μόνο όσο είναι mounted το component. ΔΕΝ μηδενίζεται σε κάθε αλλαγή
  // καρτέλας (αυτό ακριβώς ακύρωνε τις ενημερώσεις πριν).
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;   // το StrictMode τρέχει setup→cleanup→setup
    return () => { mountedRef.current = false; };
  }, []);
  const [navShowAll, setNavShowAll] = useState(false);
  const [navPrefsLoaded, setNavPrefsLoaded] = useState(false);
  // ΤΡΙΤΗ ΚΑΤΑΣΤΑΣΗ, ΞΕΧΩΡΙΣΤΗ ΑΠΟ ΤΟ «ΔΕΝ ΦΟΡΤΩΘΗΚΕ ΑΚΟΜΗ».
  // Το fail-open παρακάτω είναι σωστό για ΑΠΟΤΥΧΙΑ ανάγνωσης, αλλά το
  // navPrefsLoaded=false σήμαινε ταυτόχρονα «φορτώνει» ΚΑΙ «απέτυχε». Επειδή
  // ξεκινά false, κάθε φόρτωση της σελίδας περνούσε από κατάσταση «δείξε τα
  // πάντα»: η πλαϊνή μπάρα άνοιγε με δεκαεπτά καρτέλες, οι μισές αχνές και
  // άσχετες με το ακίνητο και μετά μάζευε σε έξι. Ένα μενού που αναδιπλώνεται
  // μπροστά στα μάτια σου δεν διαβάζεται ως «φόρτωσε» — διαβάζεται ως χαλασμένο.
  const [navPrefsFailed, setNavPrefsFailed] = useState(false);
  const [navSignals, setNavSignals] = useState<DisclosureSignals>({});
  const [loading, setLoading] = useState(true);
  /** Η ανάγνωση ακινήτων απέτυχε — ΔΙΑΦΟΡΕΤΙΚΟ από «δεν έχει ακίνητα». */
  const [loadError, setLoadError] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState(false);
  const [editProperty, setEditProperty] = useState<Property | null>(null);
  // Από πού άνοιξε ο οδηγός: η Λογιστική τον ανοίγει στο ΑΦΜ του ιδιοκτήτη.
  const [editFocus, setEditFocus] = useState<'owner_afm' | 'rent' | 'basics' | 'enfia' | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);  // συρόμενο μενού σε κινητό/tablet
  // Η ΑΛΛΑΓΗ ΑΚΙΝΗΤΟΥ ΑΛΛΑΖΕΙ ΟΛΗ ΤΗΝ ΟΘΟΝΗ ΚΑΙ ΔΕΝ ΑΝΑΚΟΙΝΩΝΟΤΑΝ. Οποιος
  // διαβάζει με αναγνώστη οθόνης άκουγε σιωπή: τα δεδομένα κάτω από τα δάχτυλά
  // του γίνονταν άλλου ακινήτου χωρίς καμία ένδειξη. Μία ήσυχη ζώνη το λέει.
  const [announce, setAnnounce] = useState('');
  const [cmdkOpen, setCmdkOpen] = useState(false);        // command palette (⌘K)
  // Ανοιχτή από την πρώτη απόδοση όταν το ζήτησε η συντόμευση του εικονιδίου. Το
  // παράθυρο ούτως ή άλλως περιμένει χρήστη και ακίνητο, που φορτώνονται μετά,
  // οπότε η αρχική τιμή δεν αλλάζει τίποτα στην πρώτη εικόνα — αλλάζει το ότι
  // δεν χρειάζεται δεύτερη απόδοση για να φανεί.
  const [quickAddOpen, setQuickAddOpen] = useState(LAUNCH.scan);// γρήγορη προσθήκη με φωτογραφία/σάρωση
  // Ανοίγει τη χειροκίνητη φόρμα δαπάνης από το τέταρτο πλακίδιο της σάρωσης.
  const [manualExpense, setManualExpense] = useState(0);
  // Ποιο αίτημα του μετρητή έχει ήδη ανοίξει φόρμα. Οι Δαπάνες στήνονται μόλις
  // ανοίξει η καρτέλα, οπότε το καθολικό χρειάζεται να ξέρει αν ο αριθμός που
  // βρίσκει στην πρώτη του απόδοση είναι εκκρεμές αίτημα ή παλιό.
  const [handledExpense, setHandledExpense] = useState(0);

  // ── Ο ΠΙΝΑΚΑΣ «ΑΠΟ ΠΟΥ ΞΕΚΙΝΑΣ» ─────────────────────────────────────────
  // Τα σήματα διαβάζονται ΜΙΑ φορά, μαζί με τα υπόλοιπα counts της εκκίνησης:
  // ο πίνακας δεν δικαιολογεί δικό του ερώτημα σε κάθε φόρτωση της Επισκόπησης.
  const [startSignals, setStartSignals] = useState({ documents: 0, calendarLinked: false, hasTenant: false });
  const [startCollapsed, setStartCollapsed] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [scanAfterAdd, setScanAfterAdd] = useState(false);// «Σάρωση εγγράφου» της υποδοχής: σάρωση μόλις αποθηκευτεί το ακίνητο
  // Η εκτίμηση του δημόσιου υπολογιστή ΕΝΦΙΑ που ήρθε μαζί με την εγγραφή
  // (lib/tools/enfiaCarry.ts). Ζει ώσπου να αποθηκευτεί ή να κλείσει ο οδηγός.
  const [enfiaCarry, setEnfiaCarry] = useState<EnfiaCarry | null>(LAUNCH.enfia);
  const [plan, setPlan] = useState<string>('free');       // τρέχον πακέτο συνδρομής (billing_profiles)
  const [compPlan, setCompPlan] = useState<string|null>(null);   // δωρεάν πρόσβαση: επίπεδο (π.χ. από referral)
  const [compUntil, setCompUntil] = useState<string|null>(null); // δωρεάν πρόσβαση: λήξη (ISO)
  // Η σφραγίδα της δοκιμής. Οσο λείπει, ισχύει η τοπική δοκιμή των 30 ημερών·
  // μόλις μπει, η πρόσβαση βγαίνει ΑΠΟΚΛΕΙΣΤΙΚΑ από τη συνδρομή.
  const [trialUsedAt, setTrialUsedAt] = useState<string|null>(null);
  // ΚΡΑΤΗΣΗ ΥΠΟΒΑΘΜΙΣΗΣ: το πακέτο που έχει πληρωθεί και κρατιέται ως την
  // ανανέωση. Χωρίς αυτά τα δύο, ο πελάτης που ζήτησε να κατέβει έχανε την ίδια
  // ώρα ό,τι είχε πληρώσει για ολόκληρο τον μήνα.
  const [holdPlan, setHoldPlan] = useState<string|null>(null);
  // ΟΙ ΘΕΣΕΙΣ ΑΠΟ ΣΥΣΤΑΣΕΙΣ ΔΙΑΒΑΖΟΝΤΑΙ ΚΑΙ ΔΕΝ ΔΙΑΒΑΖΟΝΤΑΝ. Η βάση τις μετρά
  // στο όριο ακινήτων από τον Αύγουστο· η οθόνη δεν τις ήξερε, οπότε ο χρήστης
  // που έφερνε φίλο έβλεπε το κουμπί «Προσθήκη ακινήτου» κλειστό ενώ η βάση θα
  // δεχόταν το επόμενο ακίνητο.
  const [bonusProps, setBonusProps] = useState<number|null>(null);
  const [bonusUntil, setBonusUntil] = useState<string|null>(null);
  const [holdUntil, setHoldUntil] = useState<string|null>(null);
  // ΤΟ ΟΝΟΜΑ ΙΔΙΟΚΤΗΤΗ ΕΙΧΕ ΔΥΟ ΣΤΗΛΕΣ ΚΑΙ ΚΑΝΕΝΑΝ ΑΝΑΓΝΩΣΤΗ ΕΔΩ.
  // Διαβαζόταν από το `billing_profiles.owner_name`, κρατιόταν σε κατάσταση και
  // περνούσε στην Επισκόπηση μαζί με χειριστή αποθήκευσης — που δεν
  // χρησιμοποιούσε κανένα από τα δύο. Το όνομα που ΟΝΤΩΣ τυπώνεται στα επίσημα
  // έγγραφα και στη δήλωση μίσθωσης ζει στο `property_settings.owner_name`,
  // γράφεται στον οδηγό προσθήκης ακινήτου και είναι η μία πηγή.
  const [profileType, setProfileType] = useState<'individual'|'professional'>('individual'); // τύπος προφίλ → οδηγεί το interface
  // ΝΟΜΙΚΗ ΜΟΡΦΗ (φυσικό / νομικό πρόσωπο): ένα από τα τρία κριτήρια ορατότητας.
  //
  // ΔΕΝ ΕΙΝΑΙ ΤΟ ΙΔΙΟ ΜΕ ΤΟ profile_type. Το «Επαγγελματίας» περιγράφει τον ρόλο
  // στην εφαρμογή (διαχειρίζεται ξένα ακίνητα)· η νομική μορφή περιγράφει τον
  // φορολογούμενο. Ένας μεσίτης μπορεί να είναι ατομική επιχείρηση και ένας
  // ιδιώτης με τρία ακίνητα να τα έχει σε ΙΚΕ. Η μαντεψιά από το ένα στο άλλο θα
  // έδειχνε ΕΦΚΑ και αποσβέσεις κτιρίου σε κάποιον που δεν έχει επιχείρηση.
  //
  // Η στήλη `legal_form` υπάρχει πλέον στο billing_profiles (migration
  // 20260729120000_legal_form.sql) και διαβάζεται παρακάτω. Οι τέσσερις τιμές της
  // βάσης διπλώνουν στις δύο που χρειάζεται η μηχανή ορατότητας: ό,τι έχει
  // επιχειρηματική δραστηριότητα (ατομική, Ο.Ε./Ε.Ε., εταιρεία) μετρά ως 'company'
  // εδώ, γιατί το ερώτημα που απαντά αυτό το πεδίο είναι «να δείξω ΕΦΚΑ, Ε3 και
  // απόσβεση κτιρίου;». Ο ΙΣΟΛΟΓΙΣΜΟΣ δεν κρίνεται από εδώ — κρέμεται από τα
  // βιβλία (`bookkeeping`), γιατί μια Ο.Ε. μπορεί να είναι απλογραφικά.
  // Αν λείπει ή είναι άγνωστη η τιμή, μένει το ασφαλές 'individual': κρύβει τα
  // εταιρικά αντί να τα εφευρίσκει σε κάποιον που δεν έχει επιχείρηση.
  // ΜΙΑ ΤΙΜΗ, ΜΙΑ ΚΑΤΑΣΤΑΣΗ. Εδώ κρατιόνταν ΔΥΟ states γεμισμένα απο την ίδια
  // στήλη της βάσης: το `taxForm` με τις τέσσερις μορφές και το `legalForm` με
  // τη δυαδική περίληψή του. Δύο εντολές ενημέρωσης για μια πληροφορία που
  // είναι μία — και δύο πράγματα που μπορούν να ξεσυγχρονιστούν. Η ορατότητα
  // παίρνει πλέον την πραγματική μορφή και κάνει τη σύμπτυξη μέσα της.
  const [taxForm, setTaxForm] = useState<LegalForm>('individual');
  const [isPartner, setIsPartner] = useState(false);      // ιδιότητα Συνεργάτη (referral_partners)
  const [firmReward, setFirmReward] = useState(false);    // ανταμοιβή λογιστικού γραφείου (my_firm_reward)
  const [showUpgrade, setShowUpgrade] = useState(false);  // modal ορίου ακινήτων
  // Η ΕΝΔΕΙΞΗ ΣΥΝΤΟΜΕΥΣΗΣ ΔΕΝ ΕΙΝΑΙ ΚΑΤΑΣΤΑΣΗ, ΕΙΝΑΙ ΙΔΙΟΤΗΤΑ ΤΗΣ ΣΥΣΚΕΥΗΣ.
  // Ήταν κατάσταση με προεπιλογή «Ctrl K» και ένα effect που την άλλαζε σε «⌘K»
  // μετά την πρώτη απόδοση: ο χρήστης του Mac έβλεπε το «Ctrl K» να αναβοσβήνει.
  // Το `useSyncExternalStore` δέχεται ξεχωριστή τιμή για τον διακομιστή, οπότε το
  // React ξέρει ότι η διαφορά είναι δηλωμένη και όχι ασυμφωνία ενυδάτωσης.
  const kbdHint = useSyncExternalStore(
    KBD_NEVER_CHANGES,
    () => (/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '') ? '⌘K' : 'Ctrl K'),
    () => 'Ctrl K',
  );

  // Οι ρυθμίσεις προσβασιμότητας ΔΕΝ εφαρμόζονται πια εδώ στη φόρτωση: τις
  // γράφει στο <html> το σενάριο του θέματος πριν το πρώτο paint
  // (lib/core/a11yPrefs.ts). Από effect, ο χρήστης με μεγάλο κείμενο έβλεπε
  // πρώτα το μικρό. Εδώ μένει μόνο ο συγχρονισμός ανάμεσα σε καρτέλες: η
  // αλλαγή στη μία φτάνει στην άλλη με το συμβάν `storage`, χωρίς ανανέωση.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== A11Y_KEY) return;
      try { applyA11y(document.documentElement, parseA11y(e.newValue)); } catch { /* χωρίς DOM */ }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      // Φεύγοντας από τον πίνακα ελέγχου (πλοήγηση χωρίς ανανέωση), το σημάδι
      // του πρώτου paint φεύγει μαζί· τη μεγέθυνση την κρατά μόνο το `.app-shell`.
      try { document.documentElement.removeAttribute(APP_ATTR); } catch { /* χωρίς DOM */ }
    };
  }, []);

  // Καθολικό ⌘K / Ctrl+K για άνοιγμα του command palette.
  //
  // ΚΑΙ ΤΟ ESCAPE, ΠΟΥ ΕΛΕΙΠΕ ΕΝΤΕΛΩΣ. Το συρόμενο μενού και το μενού
  // κατάστασης άνοιγαν με πληκτρολόγιο και ΔΕΝ έκλειναν με πληκτρολόγιο: ο
  // μόνος τρόπος ήταν κλικ πάνω σε ένα πέπλο που δεν εστιάζεται. Οποιος
  // πλοηγείται με Tab έμενε κλειδωμένος μέσα σε ένα μενού που είχε ανοίξει
  // μόνος του. Η μία συνδρομή στο πληκτρολόγιο κλείνει και τα δύο: το Escape
  // σημαίνει «πίσω» και δεν υπάρχει λόγος να το γράψει καθένα ξεχωριστά.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); setCmdkOpen(v => !v); return; }
      if (e.key === 'Escape') { setSidebarOpen(false); setStatusDropdown(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { alertCount: inventoryAlerts, itemCount: inventoryItems, alertsUnknown: inventoryAlertsUnknown } = useInventoryAlerts(selected?.id||null, user ? ownerId : null);
  const checklistAlerts = useChecklistAlerts(selected?.id||null);
  /** Οσες εκκρεμότητες ΞΕΡΟΥΜΕ: από την Απογραφή κι από τη Λίστα εργασιών. */
  const pendingCount = inventoryAlerts + checklistAlerts;
  /** Αν μια από τις αναγνώσεις δεν έγινε, το άθροισμα δεν είναι βεβαιότητα.
   *  Το δηλώνει προς το παρόν μόνο η Απογραφή: η `checklist.open` πετά το δικό
   *  της σφάλμα κι η διόρθωση ανήκει στο lib/data/checklist.ts. */
  const pendingUnknown = inventoryAlertsUnknown;

  // Δικαιώματα συνδρομής: το «ενεργό» πλάνο ορίζει τι βλέπεις (βασικό πλάνο,
  // ανυψωμένο από ενεργούς δωρεάν μήνες ή ιδιότητα Συνεργάτη).
  const ownEnt: EntitlementInput = { plan, profileType, partner: isPartner, firmReward, compPlan, compUntil, trialUsedAt, holdPlan, holdUntil, bonusProperties: bonusProps, bonusUntil, createdAt: user?.created_at ?? null,
    // Η πηγή της δοκιμής (έρευνα ιδιοκτητών): τη γράφει η βάση στο app_metadata.
    trialSource: user?.app_metadata?.trial ?? null };
  // ΣΕ ΑΚΙΝΗΤΟ ΤΗΣ ΟΜΑΔΑΣ ΙΣΧΥΕΙ ΤΟ ΠΑΚΕΤΟ ΚΑΙ Η ΦΟΡΟΛΟΓΙΑ ΤΟΥ ΙΔΙΟΚΤΗΤΗ. Με τα δικά
  // μου, ένα μέλος χωρίς συνδρομή θα έβλεπε λουκέτα πάνω σε όσα πλήρωσε εκείνος και
  // τον φόρο μιας εταιρείας υπολογισμένο ως ιδιώτη.
  const ownerProfile: 'individual' | 'professional' = team?.owner_profile_type === 'professional' ? 'professional' : 'individual';
  const ent: EntitlementInput = team ? { plan: team.owner_plan, profileType: ownerProfile } : ownEnt;
  const effPlan = effectivePlan(ent);
  const viewForm: LegalForm = team ? (LEGAL_FORMS.find(f => f === team.owner_legal_form) ?? 'individual') : taxForm;

  // ── ΤΟ ΠΕΡΙΕΧΟΜΕΝΟ ΤΟΥ ΠΙΝΑΚΑ ΥΠΟΔΟΧΗΣ ──────────────────────────────────
  // Η ΔΟΚΙΜΗ ΡΩΤΙΕΤΑΙ ΑΠΟ ΤΗΝ ΙΔΙΑ ΠΗΓΗ ΜΕ ΤΟ ΠΛΑΝΟ. Ένας δεύτερος υπολογισμός
  // «είναι σε δοκιμή;» εδώ θα διαφωνούσε με το `effectivePlan` την ημέρα που θα
  // άλλαζε ο ορισμός — και ο χρήστης θα έβλεπε πίνακα δοκιμής με πληρωμένο πλάνο.
  const trial = trialState(ownEnt);
  const startState = startPanel({
    properties: ownProperties.length,
    documents: startSignals.documents,
    calendarLinked: startSignals.calendarLinked,
    // Ο ενοικιαστής ζητιέται μόνο σε ακίνητο που τον έχει (lib/home/start.ts).
    rented: !!selected && readStatus(selected) === 'rent_long',
    hasTenant: startSignals.hasTenant,
    // Τα βασικά του ακινήτου που βλέπει: διεύθυνση και εμβαδόν (lib/home/start.ts).
    basicsDone: !!selected?.address?.trim() && Number(selected?.sqm) > 0,
    trialActive: trial.active,
    daysLeft: trial.daysLeft,
  });
  // ═══ ΤΟ ΒΗΜΑ ΤΣΕΚΑΡΕΤΑΙ ΜΟΛΙΣ ΓΙΝΕΙ, ΟΧΙ ΣΤΗΝ ΕΠΟΜΕΝΗ ΦΟΡΤΩΣΗ ═══════════
  // Τα σήματα του πίνακα («σάρωσε ένα έγγραφο», «βάλε τις προθεσμίες στο κινητό σου»)
  // μετριόνταν μία φορά, στο άνοιγμα. Ο χρήστης σάρωνε, γύριζε στην
  // Επισκόπηση και έβρισκε το βήμα ακόμη ανοιχτό με το κουμπί «Άνοιγμα»: η
  // εφαρμογή του έλεγε ότι δεν έκανε αυτό που μόλις έκανε. Τώρα ξαναμετρώνται
  // κάθε φορά που επιστρέφει στην Επισκόπηση ή κλείνει η σάρωση, όσο ο
  // πίνακας είναι ορατός. Μόνο προς τα πάνω: μια ανάγνωση που αποτυγχάνει (0)
  // δεν ξετσεκάρει βήμα που είχε ήδη γίνει.
  const refreshStartSignals = useCallback(async () => {
    if (!user) return;
    const [docCount, feedRes, tenantCount] = await Promise.all([
      documentStore.countOfUser(supabase, user.id),
      feedStore.feed(supabase, user.id),
      tenantStore.countOfUser(supabase, user.id),
    ]);
    setStartSignals(cur => {
      const next = { documents: Math.max(cur.documents, docCount || 0), calendarLinked: cur.calendarLinked || feedStore.feedConnected(feedRes.row), hasTenant: cur.hasTenant || !!tenantCount };
      return next.documents === cur.documents && next.calendarLinked === cur.calendarLinked && next.hasTenant === cur.hasTenant ? cur : next;
    });
  }, [user, supabase]);
  const startPrimed = useRef(false);
  useEffect(() => {
    if (!user || nav !== 'overview' || quickAddOpen || showAddModal || !startState.visible) return;
    // Την πρώτη φορά τα μέτρησε ήδη η `init`.
    if (!startPrimed.current) { startPrimed.current = true; return; }
    void refreshStartSignals();
  }, [user, nav, quickAddOpen, showAddModal, startState.visible, refreshStartSignals]);

  const toggleStartPanel = (next: boolean) => {
    setStartCollapsed(next);
    if (!user) return;
    void saved('Η προτίμηση του πίνακα δεν αποθηκεύτηκε', supabase.from('onboarding_progress')
      .upsert({ user_id: user.id, start_collapsed: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }));
  };

  // Ο τρόπος «Επαγγελματίας» απαιτεί το πλάνο Επαγγελματίας (agency). Χωρίς αυτό, ο
  // χρήστης βλέπει ΜΟΝΟ την εμπειρία «Ιδιώτη» — δεν εμφανίζονται καθόλου οι
  // επαγγελματικές καρτέλες (η αλλαγή τρόπου στις Ρυθμίσεις παραπέμπει σε αναβάθμιση).
  const proEligible = planAtLeast(effPlan, PROFESSIONAL_MIN_PLAN);
  const effProfileType: 'individual' | 'professional' = !proEligible ? 'individual' : team ? ownerProfile : profileType;

  // Ο λογαριασμός μου (Ρυθμίσεις, πρόσκληση, όριο της Νόας) δεν αλλάζει με το ακίνητο που κοιτώ.
  const ownPlan = effectivePlan(ownEnt);
  const ownProfile: 'individual' | 'professional' = planAtLeast(ownPlan, PROFESSIONAL_MIN_PLAN) ? profileType : 'individual';

  // ── ΤΙ ΑΦΟΡΑ ΑΥΤΟΝ ΤΟΝ ΧΡΗΣΤΗ ────────────────────────────────────────────
  // Τα τρία κριτήρια, μαζεμένα σε ένα αντικείμενο: νομική μορφή και ΟΛΑ τα ακίνητα
  // (η κατάσταση του επιλεγμένου δίνεται χωριστά, ανά απόφαση). Καμία μαντεψιά εδώ —
  // η λογική ζει στο lib/property/visibility.ts.
  const ownerCtx: OwnerContext = useMemo(() => ({ legalForm: viewForm, properties: scoped }), [viewForm, scoped]);

  // «Δείξε μου τα πάντα»: ρητή επιλογή του χρήστη. Fail-open: αν οι προτιμήσεις δεν
  // διαβάστηκαν (σφάλμα δικτύου), δείχνουμε τα πάντα. Καλύτερα ένα γεμάτο μενού παρά
  // να «εξαφανιστούν» καρτέλες επειδή έπεσε ένα ερώτημα.
  // «Δείξε μου τα πάντα» ΜΟΝΟ όταν το ζήτησε ο χρήστης, ή όταν η ανάγνωση των
  // προτιμήσεων ΑΠΕΤΥΧΕ (fail-open: καλύτερα γεμάτο μενού παρά να «εξαφανιστούν»
  // καρτέλες επειδή έπεσε ένα ερώτημα). Όσο ΦΟΡΤΩΝΕΙ, δείχνουμε μόνο τις βασικές
  // — είναι εξ ορισμού σχετικές με κάθε ακίνητο, οπότε δεν μπορεί να είναι λάθος.
  const showAllTabsPref = navShowAll || navPrefsFailed;

  // ── Σταδιακή αποκάλυψη καρτελών ──────────────────────────────────────────
  const disclosure = useMemo(() => ({
    profileType: effProfileType,
    revealed: revealedTabs,
    showAll: showAllTabsPref,
    // Μόνο σήματα ΣΥΣΣΩΡΕΥΣΗΣ. Η κατάσταση του ακινήτου δεν περνά από εδώ: την
    // κρίνει το tabDecision και ήταν γραμμένη και στα δύο σημεία.
    signals: { ...navSignals, openTasks: checklistAlerts },
  }), [effProfileType, revealedTabs, showAllTabsPref, navSignals, checklistAlerts]);

  // ── Ο ΑΠΛΟΣ ΧΩΡΟΣ ΤΟΥ ΙΔΙΟΚΤΗΤΗ (lib/nav/workspace.ts, 23/12/2026) ──────────
  // Ο ιδιώτης βλέπει στη μπάρα τις πέντε δουλειές του και τα υπόλοιπα στα
  // «Περισσότερα εργαλεία». Ο επαγγελματίας κρατά ολόκληρο τον χώρο του. Η
  // βραχυχρόνια κρίνεται από τα ακίνητα που έχει, όχι από μαντεψιά.
  const workspace = workspaceOf(effProfileType);
  const shortTermOwner = scoped.some(p => isShortTerm(p));

  // Κάθε επίσκεψη σε καρτέλα την αποκαλύπτει μόνιμα — από όπου κι αν ήρθε
  // (μενού, ⌘K, βοηθός, πλακίδιο Επισκόπησης). Ένα σημείο, καμία διαρροή.
  // ΟΧΙ ΣΤΟΝ ΑΠΛΟ ΧΩΡΟ: εκεί η ίδια στήλη κρατά ό,τι καρφίτσωσε ο χρήστης και
  // ένα άνοιγμα από τα «Περισσότερα εργαλεία» δεν είναι καρφίτσωμα. Αλλιώς κάθε
  // επίσκεψη θα ξαναγέμιζε τη μπάρα που μόλις αδειάσαμε.
  useEffect(() => {
    if (!navPrefsLoaded || !user) return;
    if (workspace === 'simple') return;
    // Καταγράφουμε ΚΑΘΕ επίσκεψη σε μη-βασική καρτέλα, ακόμη κι όταν είναι ήδη
    // ορατή. Παλιότερα βγαίναμε νωρίς αν η καρτέλα φαινόταν — που με ενεργό το
    // «Δες όλες τις καρτέλες» ισχύει ΠΑΝΤΑ, οπότε τίποτα δεν καταγραφόταν και
    // επιστρέφοντας στο απλοποιημένο μενού ο χρήστης έχανε ό,τι χρησιμοποιούσε.
    if (coreTabs(effProfileType).includes(nav)) return;
    if (revealedRef.current.includes(nav)) return;

    // Ο ref είναι η πηγή για το γράψιμο και ενημερώνεται ΣΥΓΧΡΟΝΑ: δύο γρήγορες
    // πλοηγήσεις συσσωρεύουν αντί να γράφει η δεύτερη πάνω στην πρώτη (το state
    // δεν προλαβαίνει να ενημερωθεί μέσα σε ένα round-trip δικτύου).
    const next = reveal(revealedRef.current, nav);
    revealedRef.current = next;
    const tab = nav;
    supabase.from('onboarding_progress').upsert({ user_id: user.id, revealed_tabs: withPins(next, pinsRef.current) }, { onConflict: 'user_id' })
      .then(({ error }) => {
        if (error) {
          // ΠΡΟΣΟΧΗ στην επαναφορά: μια αποτυχία ΔΕΝ επιτρέπεται να σβήσει καρτέλα
          // που μια μεταγενέστερη, ΕΠΙΤΥΧΗΜΕΝΗ εγγραφή έχει ήδη αποθηκεύσει. Ο ref
          // είναι κοινός, οπότε αφαιρούμε μόνο αν είναι ακόμη το ΤΕΛΕΥΤΑΙΟ στοιχείο
          // — δηλαδή αν καμία άλλη εγγραφή δεν πρόλαβε να το «κλειδώσει» από πίσω.
          const cur = revealedRef.current;
          if (cur[cur.length - 1] === tab) revealedRef.current = cur.slice(0, -1);
          return;
        }
        // Δημοσιεύουμε ΜΟΝΟ ό,τι επιβεβαιωμένα γράφτηκε (`next`), όχι τον τρέχοντα
        // ref: αυτός μπορεί να περιέχει καρτέλες με εγγραφή ακόμη σε πτήση, που
        // ίσως αποτύχει. Η ενεργή καρτέλα φαίνεται ούτως ή άλλως (id===nav) και
        // η δική της εγγραφή θα τη δημοσιεύσει μόλις επιβεβαιωθεί.
        if (mountedRef.current) {
          setRevealedTabs(prev => (prev.includes(tab) ? prev : [...prev, tab]));
        }
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav, navPrefsLoaded, user, effProfileType, workspace]);

  // ── ΚΑΡΦΙΤΣΩΜΑ ΣΤΗ ΜΠΑΡΑ, ΜΕ ΑΝΑΙΡΕΣΗ ─────────────────────────────────────
  // Αλλάζει αμέσως στην οθόνη και γράφεται στη βάση· αν η εγγραφή αποτύχει,
  // γυρίζει πίσω και το λέει (`saved`). Ο ref κρατά τη σειρά δύο γρήγορων
  // πατημάτων, όπως στην αποκάλυψη παραπάνω.
  // ΜΟΝΟ ΑΦΟΥ ΔΙΑΒΑΣΤΟΥΝ ΟΙ ΠΡΟΤΙΜΗΣΕΙΣ. Πριν από αυτό (ή αν η ανάγνωση έπεσε)
  // οι refs είναι κενοί και μία πινέζα θα έγραφε πάνω από όσες υπάρχουν ήδη.
  const setPinned = (id: string, on: boolean) => {
    if (!navPrefsLoaded || navPrefsFailed) {
      notify('Οι προτιμήσεις της μπάρας δεν έχουν διαβαστεί ακόμη. Δοκίμασε ξανά σε λίγο.', { tone: 'warning' });
      return;
    }
    const before = pinsRef.current;
    const next = on ? pin(before, id) : unpin(before, id);
    if (next === before) return;
    pinsRef.current = next;
    setPinnedTabs(next);
    if (!user) return;
    void saved(on ? 'Το εργαλείο δεν μπήκε στη μπάρα' : 'Το εργαλείο δεν βγήκε από τη μπάρα',
      supabase.from('onboarding_progress').upsert({ user_id: user.id, revealed_tabs: withPins(revealedRef.current, next) }, { onConflict: 'user_id' }))
      .then(ok => {
        if (ok || !mountedRef.current || pinsRef.current !== next) return;
        pinsRef.current = before;
        setPinnedTabs(before);
      });
  };

  // Μία πηγή αλήθειας για το «απλοποιημένο μενού»: το κουμπί στην μπάρα και ο
  // διακόπτης στις Ρυθμίσεις γράφουν εδώ, ώστε η αλλαγή να φαίνεται αμέσως.
  const setNavShowAllPref = (v: boolean) => {
    setNavShowAll(v);
    if (user) void saved('Η προτίμηση μενού δεν αποθηκεύτηκε',
      supabase.from('onboarding_progress').upsert({ user_id: user.id, nav_show_all: v }, { onConflict: 'user_id' }));
  };
  const showAllTabs = () => setNavShowAllPref(true);

  // ── ΤΟ ΠΑΚΕΤΟ: ΜΙΑ ΑΝΑΓΝΩΣΗ, ΠΟΥ ΞΑΝΑΓΙΝΕΤΑΙ ─────────────────────────────
  // Διαβαζόταν μία φορά, μέσα στην αρχική φόρτωση. Μετά από αγορά ή αλλαγή
  // πακέτου οι κλειδωμένες καρτέλες, η πύλη «Προσθήκη ακινήτου» και η σύγκριση
  // πακέτων έμεναν στο παλιό ως την επόμενη ανανέωση (έλεγχος 12.11.2026,
  // εύρημα 5). Οι στήλες του πακέτου ζουν στο lib/billing/planRefresh.ts·
  // εδώ προστίθενται μόνο όσες κρατά ο πίνακας (τύπος προφίλ, νομική μορφή).
  /** Ανεβαίνει σε κάθε νέα ανάγνωση μετά από αλλαγή: οι Ρυθμίσεις ξαναδιαβάζουν το δικό τους. */
  const [planVersion, setPlanVersion] = useState(0);
  const subRef = useRef<Subscribed | null>(null);
  const loadPlan = useCallback(async (uid: string): Promise<(PlanProfileRow & { profile_type?: string|null; legal_form?: string|null }) | null> => {
    const outcome = await billing.profileOutcome<PlanProfileRow & { profile_type?: string|null; legal_form?: string|null }>(supabase, uid, `${PLAN_COLUMNS}, profile_type, legal_form`);
    // Σφάλμα ανάγνωσης: καμία εγγραφή στην οθόνη (planReadApplies). Ενα σφάλμα
    // δικτύου δεν κάνει τον συνδρομητή «δωρεάν» ούτε τον επαγγελματία «ιδιώτη».
    if (!planReadApplies(outcome)) return null;
    const data = outcome.data;
    if (!mountedRef.current) return data;
    const f = planFieldsFromRow(data);
    // Η συνδρομή όπως χρεώνεται, όχι το πακέτο που ισχύει: δωρεάν μήνες δεν χρεώνουν ακίνητα.
    subRef.current = { plan: normalizePlan(data?.plan), status: data?.subscription_status, cycle: data?.billing_cycle === 'annual' ? 'annual' : 'monthly',
      freeSlots: activeBonusSlots({ bonusProperties: f.bonusProperties, bonusUntil: f.bonusUntil }) };
    setPlan(f.plan); setCompPlan(f.compPlan); setCompUntil(f.compUntil); setTrialUsedAt(f.trialUsedAt);
    setHoldPlan(f.holdPlan); setHoldUntil(f.holdUntil); setBonusProps(f.bonusProperties); setBonusUntil(f.bonusUntil);
    setProfileType(data?.profile_type === 'professional' ? 'professional' : 'individual');
    const raw = data?.legal_form ?? '';
    setTaxForm(LEGAL_FORMS.includes(raw as LegalForm) ? raw as LegalForm : 'individual');
    return data;
  }, [supabase]);

  /** Κάτι άλλαξε το πακέτο στον διακομιστή (κάρτα χρέωσης): ξαναδιάβασέ το παντού. */
  const refreshPlan = useCallback(async () => {
    if (!user) return;
    await loadPlan(user.id);
    if (mountedRef.current) setPlanVersion(v => v + 1);
  }, [user, loadPlan]);

  // ΑΠΟ ΠΟΥ ΑΝΟΙΞΕ Ο ΟΔΗΓΟΣ. Το σκαλί `wizard_opened` γράφεται εδώ, τη στιγμή
  // που ο οδηγός πράγματι ανοίγει: όταν το πακέτο δεν επιτρέπει άλλο ακίνητο
  // ανοίγει η αναβάθμιση και δεν μετρά.
  const openWizard = (from: WizardFrom) => {
    setShowAddModal(true);
    void trackOnboarding(supabase, { event: PRODUCT_EVENTS.wizard_opened, from });
  };

  /**
   * Μετά το ταμείο: περίμενε τη συνδρομή με όριο και πες την αλήθεια.
   *
   * Ο webhook μπορεί να έχει ήδη έρθει (η πρώτη ανάγνωση το δείχνει) ή να
   * αργήσει. Αν δεν έρθει μέσα στο όριο, η οθόνη ΔΕΝ λέει ότι άλλαξε: λέει ότι
   * περιμένουμε τον πάροχο και τι να κάνει ο χρήστης.
   */
  const awaitCheckout = async (uid: string, first: Promise<PlanProfileRow | null>) => {
    const arrivedSay = (row: PlanProfileRow | null) =>
      CHECKOUT_RETURN_SAY.arrived(PLANS[normalizePlan(planFieldsFromRow(row).plan)].name);
    // Από το «Προσθήκη ακινήτου» στο ταμείο και πίσω στον οδηγό (UpgradeModal).
    const add = takeAddAfterCheckout();
    const firstRow = await first.catch(() => null);
    if (subscriptionArrived(firstRow)) { notifyOk(arrivedSay(firstRow)); if (add) openWizard('other'); return; }
    notify(CHECKOUT_RETURN_SAY.waiting);
    const r = await pollUntil({
      read: () => loadPlan(uid),
      done: subscriptionArrived,
      cancelled: () => !mountedRef.current,
      waitFirst: true,
    });
    if (!mountedRef.current) return;
    if (r.arrived) { setPlanVersion(v => v + 1); notifyOk(arrivedSay(r.row)); if (add) openWizard('other'); }
    else notify(CHECKOUT_RETURN_SAY.late, { duration: 0 });
  };

  const seenCount = useRef<number | null>(null);
  const fetchProperties = useCallback(async (uid: string) => {
    // ΤΟ «ΔΕΝ ΔΙΑΒΑΣΤΗΚΕ» ΔΕΝ ΕΙΝΑΙ «ΔΕΝ ΕΧΕΙΣ ΤΙΠΟΤΑ».
    //
    // Το `error` πεταγόταν και το `data || []` έκανε την αποτυχία να μοιάζει με
    // κενό χαρτοφυλάκιο: ο ιδιοκτήτης τριών ακινήτων, με κακό δίκτυο ή ληγμένο
    // token, έβλεπε «Καλωσήρθες — πρόσθεσε το πρώτο σου ακίνητο». Το χειρότερο
    // δεν είναι η λάθος οθόνη· είναι ότι πιστεύει πως έχασε τα δεδομένα του.
    const { rows: props, error } = await propertyStore.visibleWithError<Property>(supabase, uid,
      // Αν δεν διαβαστεί η ομάδα, μένει ό,τι ξέραμε: ένα σφάλμα δικτύου δεν βγάζει κανέναν από αυτήν.
      teamStore.mine(supabase).then(t => { if (t) { teamsRef.current = t; setTeams(t); } return teamsRef.current.map(x => x.owner_user_id); }),
      { columns: '*', orderBy: 'created_at' });
    if (error) { setLoadError(true); return null; }
    setLoadError(false);
    setProperties(props);
    // ── ΤΟ ΠΛΗΘΟΣ ΠΡΟΣ ΤΟΝ ΜΕΤΡΗΤΗ ΤΟΥ ΕΜΠΟΡΟΥ (17/12/2026) ──────────────────
    // Κάθε δρόμος που προσθέτει ή σβήνει ακίνητο (οδηγός, Ε9, σάρωση,
    // διαγραφή) τελειώνει εδώ. Οταν το πλήθος αλλάξει, ο διακομιστής το μετρά
    // και το στέλνει (lib/billing/usageClient.ts). Δεν περιμένει, δεν σταματά
    // τίποτα· με κλειστό διακόπτη δεν φεύγει αίτημα.
    const ownCount = props.filter(p => p.user_id === uid).length;
    if (countChanged(seenCount.current, ownCount)) reportPropertyCount();
    if (seenCount.current !== null && ownCount > seenCount.current + 1) void sayExtraCharge(subRef.current, ownCount);
    seenCount.current = ownCount;
    // Η ΑΝΑΝΕΩΣΗ ΑΝΟΙΓΕΙ ΤΟ ΙΔΙΟ ΑΚΙΝΗΤΟ. Πρώτα ό,τι ορίζει η διεύθυνση, μετά το
    // τελευταίο που είχε ανοιχτό σε αυτή τη συσκευή (lib/property/lastSelected.ts).
    if (props.length > 0 && !selected) setSelected(pickProperty(props, parseNavHash(window.location.hash, '').propertyId, lastProperty(uid)));
    else if (selected) setSelected(props.find(p => p.id === selected.id) || props[0] || null);
    // Η λίστα επιστρέφεται για όποιον θέλει να διαλέξει ΑΜΕΣΩΣ ένα ακίνητο
    // που μόλις γράφτηκε (οδηγός → σάρωση), χωρίς να περιμένει την απόδοση.
    return props;
  }, [selected, supabase]);
  // Αποχώρηση από ομάδα στις Ρυθμίσεις: τα ακίνητά της φεύγουν από τη λίστα αμέσως.
  useEffect(() => {
    if (!meId) return;
    const again = () => { void fetchProperties(meId); };
    window.addEventListener(teamStore.TEAM_CHANGED, again);
    return () => window.removeEventListener(teamStore.TEAM_CHANGED, again);
  }, [meId, fetchProperties]);

  // Κάθε αλλαγή ακινήτου γράφεται στη συσκευή. Αν η διεύθυνση κουβαλά άλλο ακίνητο,
  // διορθώνεται στη θέση της: αλλιώς η ανανέωση θα γύριζε σε εκείνο που άφησε.
  const selectedId = selected?.id, userId = user?.id;
  useEffect(() => {
    if (!selectedId || !userId) return;
    rememberProperty(userId, selectedId);
    const at = parseNavHash(window.location.hash, '');
    if (at.tab && at.propertyId && at.propertyId !== selectedId) {
      window.history.replaceState(window.history.state, '', formatNavHash({ tab: at.tab, propertyId: selectedId }));
    }
  }, [selectedId, userId]);

  // ── ΟΙ ΦΟΡΟΛΟΓΙΚΕΣ ΠΡΟΘΕΣΜΙΕΣ ΔΕΝ ΠΕΡΙΜΕΝΟΥΝ ΚΟΥΜΠΙ ───────────────────────
  // Γράφονται από τον ΕΝΑ συγχρονισμό (lib/calendar/taxSync.ts): κάθε πρωί από
  // το πρόγραμμα του διακομιστή και εδώ, μία φορά τη μέρα σε κάθε συσκευή και
  // αμέσως μόλις αλλάξει η κατάσταση ενός ακινήτου. Δεν μπλοκάρει την οθόνη και
  // η αποτυχία δεν λέγεται: το πρόγραμμα του πρωινού θα τα γράψει ούτως ή άλλως.
  const refreshTaxDeadlines = useCallback((uid: string, force = false) => {
    const key = `tax_sync_${uid}`;
    const today = athensToday();
    if (!force) { try { if (localStorage.getItem(key) === today) return; } catch { /* ιδιωτική περιήγηση */ } }
    void syncOwnerTaxDeadlines(supabase, uid).then(r => {
      if (r.error) return;
      try { localStorage.setItem(key, today); } catch { /* ιδιωτική περιήγηση */ }
    });
  }, [supabase]);

  useEffect(() => {
    const init = async () => {
      const asked = await supabase.auth.getUser();
      // ΤΟ ΔΙΚΤΥΟ ΠΟΥ ΕΠΕΣΕ ΔΕΝ ΕΙΝΑΙ ΑΠΟΣΥΝΔΕΣΗ (02/01/2027): τότε μιλά η συνεδρία της
      // συσκευής. Τα δεδομένα τα φυλά η βάση σε κάθε ανάγνωση, όχι αυτή η γραμμή.
      const user = asked.data.user ?? (asked.error?.name === 'AuthRetryableFetchError' ? (await supabase.auth.getSession()).data.session?.user : null);
      if (!user) { hardNavigate('/login'); return; }
      // Ο ΛΟΓΑΡΙΑΣΜΟΣ ΓΡΑΦΕΙΟΥ ΑΝΟΙΓΕΙ ΣΤΟΝ ΧΩΡΟ ΤΟΥ. Δεν έχει ακίνητα να δει
      // εδώ ούτε μπορεί να καταχωρήσει (η βάση το αρνείται, 20261104120000).
      if (user.user_metadata?.account_kind === 'firm') { hardNavigate('/accountant/workspace'); return; }
      setUser(user);
      // Καταγραφή παραπομπής (referral) στην πρώτη σύνδεση, idempotent. Η RPC
      // αναλύει τον κωδικό στον κάτοχο, μπλοκάρει την αυτο-παραπομπή και γράφει
      // τον referrer, ώστε η σύσταση να προσμετράται σωστά στον συστήνοντα.
      const refBy = (user.user_metadata as { referred_by?: string } | null)?.referred_by;
      // Μόλις γραφτεί, η κάρτα «το γραφείο σε κάλεσε» ξαναδιαβάζει (AccountantInvites).
      if (refBy) { supabase.rpc('redeem_referral', { p_code: String(refBy) }).then(() => { window.dispatchEvent(new Event(REFERRAL_SAVED_EVENT)); }); }
      // Ιδιότητα συνεργάτη (για το έμβλημα στο header), αν έχει κερδηθεί.
      supabase.from('referral_partners').select('user_id').eq('user_id', user.id).maybeSingle().then(({ data }) => setIsPartner(!!data));
      // Η ανταμοιβή του λογιστικού γραφείου: η βάση τη δίνει στη `user_plan_rank`
      // (20261221170000)· εδώ φτάνει στην οθόνη με τον ίδιο κανόνα.
      supabase.rpc('my_firm_reward').then(({ data, error }) => setFirmReward(!error && readFirmReward(data).earned));
      // Τρέχον πλάνο (για το όριο ακινήτων). Αν δεν υπάρχει προφίλ, δωρεάν.
      const planRead = loadPlan(user.id);
      // Η ΕΠΙΣΤΡΟΦΗ ΑΠΟ ΤΟ ΤΑΜΕΙΟ. Η παράμετρος σβήνεται αμέσως, ώστε μια
      // ανανέωση να μην ξαναξεκινά την αναμονή (lib/billing/planRefresh.ts).
      const ret = takeCheckoutReturn(window.location.search);
      if (ret.search !== window.location.search) {
        window.history.replaceState(null, '', window.location.pathname + ret.search + window.location.hash);
      }
      if (ret.returned) void awaitCheckout(user.id, planRead);
      // Μετατροπή κερδισμένων μηνών referral σε ενεργή δωρεάν πρόσβαση (server-verified,
      // idempotent). Εφαρμόζεται για την επόμενη φόρτωση· δεν είναι gameable από τον client.
      supabase.rpc('sync_comp_from_referrals').then(() => {});
      // Η πρόσκληση σε ομάδα δεν γίνεται πια δεκτή μόνη της: ρωτά η κάρτα TeamInvites.
      // Καλωσόρισμα πρώτης χρήσης: μόνο για νέο χρήστη (χωρίς ακίνητα) που δεν
      // έχει ξαναδεί το onboarding (πρόοδος στη βάση, όχι μόνο τοπικά).
      // Το `finally` εγγυάται ότι ο δείκτης φόρτωσης κλείνει ΠΑΝΤΑ: αν κάποιο
      // await (ανάγνωση ακινήτων ή τα ερωτήματα υποδοχής) πετάξει, χωρίς αυτό
      // η οθόνη θα έμενε για πάντα στο spinner.
      try {
        await fetchProperties(user.id);
        refreshTaxDeadlines(user.id);
        const cnt = (t: string) => supabase.from(t).select('id', { count: 'exact', head: true }).eq('user_id', user.id);
        // ΕΝΑ COUNT ΛΙΓΟΤΕΡΟ ΣΕ ΚΑΘΕ ΦΟΡΤΩΣΗ: ΕΦΥΓΕ ΤΟ cnt('contacts').
        // Γέμιζε το σήμα `hasContacts`, που έθρεφε τον κανόνα αποκάλυψης
        // 'contacts' — για καρτέλα που δεν υπάρχει ούτε στα NAV_GROUPS
        // (δεκατρείς κωδικοί) ούτε στο NAV_ORDER (δεκαέξι). Τα τρία σημεία που
        // διαβάζουν την αποκάλυψη διατρέχουν ΜΟΝΟ ids των NAV_GROUPS, άρα το
        // 'contacts' δεν ρωτήθηκε ποτέ. Οι Επαφές αποδίδονται ως ενότητα μέσα
        // στο Αρχείο και ο μόνος δρόμος στο nav==='contacts' (ο βοηθός) κρίνεται
        // από το tabDecision. Πέντε COUNT έγιναν τέσσερα, ίδια ακριβώς οθόνη.
        const [{ data: ob, error: obErr }, { count, error: countErr }, { count: docCount }, loanRes, invRes, feedRes, tenantCount] = await Promise.all([
          supabase.from('onboarding_progress').select('revealed_tabs, nav_show_all, start_collapsed').eq('user_id', user.id).maybeSingle(),
          cnt('user_properties'),
          cnt('property_documents'),
          cnt('loans'),
          cnt('inventory_items'),
          // Το τρίτο βήμα του πίνακα υποδοχής: «οι προθεσμίες στο κινητό του».
          // Το σήμα δεν είναι πάτημα κουμπιού αλλά ΓΕΓΟΝΟΣ: ένα ημερολόγιο
          // διάβασε τη συνδρομή (lib/home/start.ts). Τα φορολογικά γεγονότα
          // δεν είναι πια σήμα, γιατί γράφονται μόνα τους με το πρώτο ακίνητο.
          feedStore.feed(supabase, user.id),
          tenantStore.countOfUser(supabase, user.id),
        ]);
        setStartSignals({ documents: docCount || 0, calendarLinked: feedStore.feedConnected(feedRes.row), hasTenant: !!tenantCount });
        // ΑΓΝΩΣΤΟ ΔΕΝ ΣΗΜΑΙΝΕΙ ΜΗΔΕΝ. Αποτυχημένη μέτρηση γυρίζει `count: null`
        // και το `|| 0` θα άνοιγε τον οδηγό σε ιδιοκτήτη με ακίνητα. Μόνο
        // μετρημένο μηδέν τον ανοίγει.
        //
        // ΜΕ ΤΗΝ ΕΚΤΙΜΗΣΗ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ Ο ΟΔΗΓΟΣ ΑΝΟΙΓΕΙ ΚΑΤΕΥΘΕΙΑΝ. Ο επισκέπτης
        // μόλις έγραψε τα στοιχεία του ακινήτου του· το καλωσόρισμα θα τον ρωτούσε
        // «από πού ξεκινάς» για κάτι που έχει ήδη ξεκινήσει. Μόνο σε λογαριασμό
        // χωρίς ακίνητα: όποιος έχει ήδη, δεν ανοίγει οδηγό που δεν ζήτησε.
        // ΠΟΙΟΣ ΥΠΟΛΟΓΙΣΤΗΣ ΕΦΕΡΕ ΤΟΝ ΛΟΓΑΡΙΑΣΜΟ (lib/tools/toolCarry.ts). Μία φορά,
        // στην εκκίνηση που κουβαλά την πηγή: η διεύθυνση έχει ήδη καθαριστεί.
        if (LAUNCH.src) void track(supabase, PRODUCT_EVENTS.tool_arrived, toolArrivedProps({
          tool: LAUNCH.src, carried: LAUNCH.enfia ? 'enfia' : LAUNCH.rent !== null ? 'rent' : 'none', first: !countErr && count === 0,
        }));
        if (LAUNCH.enfia && !countErr && count === 0) { setShowAddModal(true); void trackOnboarding(supabase, { event: PRODUCT_EVENTS.wizard_opened, from: 'other' }); }
        // ΤΟ ΕΝΟΙΚΙΟ ΤΗΣ ΑΡΧΙΚΗΣ (lib/tools/rentCarry.ts). Ο οδηγός ανοίγει με το
        // μίσθωμα γραμμένο: γράφεται ΜΟΝΟ αυτό στο πρόχειρό του, πριν ανοίξει,
        // και ο οδηγός το διαβάζει όπως κάθε πρόχειρο. Ίδιοι όροι με τον ΕΝΦΙΑ.
        else if (LAUNCH.rent !== null && !countErr && count === 0) {
          writeDraft(rentDraftKey(user.id), rentWizardDraft(LAUNCH.rent));
          setShowAddModal(true);
          void trackOnboarding(supabase, { event: PRODUCT_EVENTS.wizard_opened, from: 'other' });
        }
        // Η ΣΥΝΤΟΜΕΥΣΗ «ΣΑΡΩΣΗ» ΧΩΡΙΣ ΑΚΙΝΗΤΟ ΔΕΝ ΕΚΑΝΕ ΤΙΠΟΤΑ (20.10.2026). Το
        // παράθυρο της σάρωσης ανοίγει μόνο με επιλεγμένο ακίνητο, οπότε όποιος
        // πατούσε το εικονίδιο της εφαρμογής σε άδειο λογαριασμό έβλεπε την
        // κενή οθόνη, χωρίς καμία απάντηση στο πάτημα. Τώρα ανοίγει ο οδηγός
        // και η σάρωση ακολουθεί μόλις αποθηκευτεί το ακίνητο, ο ίδιος δρόμος
        // με το «Σάρωσε έγγραφο».
        else if (LAUNCH.scan && !countErr && count === 0) {
          setEnfiaCarry(null);
          // Η σάρωση ανοίγει πλέον και χωρίς ακίνητο (μόνο με τη μαζική): εδώ
          // ανοίγει ο οδηγός, οπότε το παράθυρο της σάρωσης δεν ανοίγει από πάνω
          // του. Ξανανοίγει μόλις αποθηκευτεί το ακίνητο (`scanAfterAdd`).
          setQuickAddOpen(false);
          setScanAfterAdd(true);
          setShowAddModal(true);
          void trackOnboarding(supabase, { event: PRODUCT_EVENTS.wizard_opened, from: 'scan' });
        }
        else setEnfiaCarry(null);
        // Σταδιακή αποκάλυψη: τι έχει ήδη ανοίξει + τι δικαιολογούν τα δεδομένα.
        //
        // ΚΡΙΣΙΜΟ: το supabase-js ΔΕΝ πετά εξαίρεση σε σφάλμα ερωτήματος — γυρίζει
        // { data: null, error }. Το try/catch από κάτω δεν πιάνει τίποτα. Αν δεν
        // ελέγξουμε ρητά το `error`, ένα αποτυχημένο read (π.χ. η εφαρμογή ανέβηκε
        // πριν εφαρμοστεί το migration που προσθέτει τις στήλες) θα περνούσε ως
        // «διαβάστηκαν κενές προτιμήσεις» και θα ΕΚΡΥΒΕ καρτέλες αντί να ανοίξει
        // fail-open. Μόνο όταν το read πετύχει δηλώνουμε τις προτιμήσεις φορτωμένες.
        const rec = ob as { revealed_tabs?: unknown; nav_show_all?: boolean; start_collapsed?: boolean | null } | null;
        setStartCollapsed(!!rec?.start_collapsed);
        if (obErr) {
          setNavPrefsFailed(true);    // → fail-open: φαίνονται ΟΛΕΣ οι καρτέλες
        } else {
          setNavPrefsFailed(false);
          const loadedTabs = sanitizeRevealed(rec?.revealed_tabs, NAV_ITEMS.map(i => i.id));
          revealedRef.current = loadedTabs;
          setRevealedTabs(loadedTabs);
          const loadedPins = pinsOf(rec?.revealed_tabs);
          pinsRef.current = loadedPins;
          setPinnedTabs(loadedPins);
          setNavShowAll(!!rec?.nav_show_all);
          setNavPrefsLoaded(true);
        }
        setNavSignals({
          hasLoan: (loanRes.count || 0) > 0,
          hasDocuments: (docCount || 0) > 0,
          hasInventory: (invRes.count || 0) > 0,
          daysSinceSignup: user.created_at
            ? Math.floor((Date.now() - new Date(user.created_at).getTime()) / 86400000)
            : 0,
        });
        // Ενεργοποίηση σύστασης: ο νέος χρήστης έχει ≥1 ακίνητο & ≥1 σαρωμένο
        // έγγραφο → η σύστασή του «κλειδώνει» (idempotent, μόνο τη δική του γραμμή).
        if ((count || 0) >= 1 && (docCount || 0) >= 1) supabase.rpc('mark_referral_activated').then(() => {});
      } catch {}
      setLoading(false);
    };
    init();
    // ── ΤΡΕΧΕΙ ΜΙΑ ΦΟΡΑ ΚΑΙ ΠΡΕΠΕΙ ΝΑ ΤΡΕΧΕΙ ΜΙΑ ΦΟΡΑ ──────────────────────
    // Ο κανόνας ζητά `fetchProperties` στις εξαρτήσεις. Το `fetchProperties`
    // είναι `useCallback` με το `selected` μέσα του, δηλαδή αλλάζει ταυτότητα
    // κάθε φορά που ο χρήστης διαλέγει άλλο ακίνητο. Βάζοντάς το εδώ, ολόκληρη
    // η `init()` —έλεγχος ταυτότητας, προφίλ, πλάνο, συστάσεις, προσκλήσεις,
    // δώδεκα ερωτήματα— θα ξανάτρεχε σε ΚΑΘΕ αλλαγή ακινήτου.
    //
    // Η σιωπή δεν είναι άγνοια: γράφεται εδώ ώστε ο επόμενος να μη «διορθώσει»
    // μια εξάρτηση που είναι λάθος.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Προσθήκη ακινήτου με έλεγχο ορίου πλάνου: αν έφτασες το όριο, δείξε αναβάθμιση.
  const tryAddProperty = (from: WizardFrom = 'other') => {
    if (canAddProperty(ownEnt, ownProperties.length)) { openWizard(from); void sayExtraCharge(subRef.current, ownProperties.length + 1); }
    else setShowUpgrade(true);
  };

  // ── Η ΕΚΤΙΜΗΣΗ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ ΓΙΝΕΤΑΙ ΡΥΘΜΙΣΕΙΣ ΕΝΦΙΑ ΤΟΥ ΝΕΟΥ ΑΚΙΝΗΤΟΥ ──
  // Καλείται ΠΡΙΝ από τη φόρτωση της λίστας που επιλέγει το νέο ακίνητο: η
  // Επισκόπηση διαβάζει τις ρυθμίσεις μία φορά, μόλις ανοίξει· αν τις έβρισκε
  // άδειες θα έδειχνε «χωρίς ΕΝΦΙΑ» ως την επόμενη φόρτωση. Τι γράφεται και πότε
  // ΔΕΝ γράφεται τίποτα το κρίνει το `enfiaCarrySettings`: μόνο ό,τι ξαναβγάζει
  // ακριβώς το ποσό που είδε ο επισκέπτης.
  const dropEnfiaCarry = () => setEnfiaCarry(null);
  const commitEnfiaCarry = async (propertyId: string | null) => {
    const carry = enfiaCarry;
    setEnfiaCarry(null);
    if (!carry || !propertyId || !user) return;
    // Τα τετραγωνικά και το ποσοστό ΟΠΩΣ ΑΠΟΘΗΚΕΥΤΗΚΑΝ: αν τα άλλαξε στον οδηγό,
    // η εκτίμηση περιγράφει άλλο ακίνητο και δεν γράφεται. Αποτυχία ανάγνωσης
    // δεν σταματά τη ροή: το ακίνητο υπάρχει, απλώς χωρίς την εκτίμηση.
    let facts: { sqm: number | null; ownership: number | null } | null = null;
    try {
      facts = await propertyStore.one<{ sqm: number | null; ownership: number | null }>(supabase, propertyId, 'sqm,ownership', user.id);
    } catch { return; }
    if (!facts) return;
    const data = enfiaCarrySettings(carry.inputs, facts, Number(athensToday().slice(0, 4)));
    if (!data) return;
    await saved('Η εκτίμηση ΕΝΦΙΑ του υπολογιστή δεν αποθηκεύτηκε στο ακίνητο',
      settingsStore.put(supabase, propertyId, user.id, 'services', data));
  };

  // Το `id` λείπει από το μενού της μπάρας (το επιλεγμένο ακίνητο) και δίνεται
  // από το Χαρτοφυλάκιο, όπου η κατάσταση αλλάζει από τη γραμμή του ακινήτου.
  // Επιστρέφει αν γράφτηκε, ώστε το Χαρτοφυλάκιο να το πει με «Αποθηκεύτηκε».
  const updateStatus = async (status: PropertyStatus, id?: string): Promise<boolean> => {
    const pid = id ?? selected?.id;
    if (!pid||!user) return false;
    // ΕΝΑ ΠΑΤΗΜΑ ΕΚΡΥΒΕ ΤΟΝ ΕΝΟΙΚΙΑΣΤΗ. Η καρτέλα του έφευγε, οι δόσεις και οι υπενθυμίσεις
    // έμεναν (εικονικοί πελάτες, 30/12/2026). Οποιος μένει ακόμη, λέγεται πριν από την αλλαγή.
    if (!await confirmLeavesLong(supabase, pid, status, E)) return false;
    if (!await saved('Η κατάσταση του ακινήτου δεν άλλαξε',
      propertyStore.update(supabase, pid, writeStatus(status), properties.find(x => x.id === pid)?.user_id ?? user.id))) return false;
    setStatusDropdown(false);
    // Βραχυχρόνια ↔ μακροχρόνια αλλάζει τις προθεσμίες: οι μηνιαίες δηλώσεις
    // μπαίνουν ή φεύγουν τώρα, όχι αύριο το πρωί.
    refreshTaxDeadlines(user.id, true);
    await fetchProperties(user.id);
    return true;
  };

  // Οριστική διαγραφή του τρέχοντος ακινήτου μαζί με τα συνδεδεμένα δεδομένα του.
  // Αν ήταν το τελευταίο ακίνητο, ανοίγει αυτόματα η νέα καταχώρηση (ξεκινάς από την αρχή).
  const deletePropertyById = async (pid: string, name: string) => {
    if (!user) return;
    // Το `wasLast` διαβάζεται ΠΡΙΝ τον διάλογο: το native confirm πάγωνε τη σελίδα,
    // οπότε «πλήθος ακινήτων» σήμαινε πάντα «τη στιγμή του κλικ». Ο νέος διάλογος δεν
    // παγώνει τίποτα — αν το μετρούσαμε μετά το await και εν τω μεταξύ φορτωνόταν άλλο
    // ακίνητο, ο οδηγός «νέα καταχώρηση» θα άνοιγε (ή δεν θα άνοιγε) άστοχα.
    const holder = properties.find(x => x.id === pid)?.user_id ?? user.id;
    const wasLast = ownProperties.length <= 1 && holder === user.id;
    // ── ΟΤΑΝ ΣΒΗΝΕΙΣ ΞΕΝΟ ΑΚΙΝΗΤΟ, ΤΟ ΞΕΡΕΙΣ ΠΡΙΝ ΤΟ ΠΑΤΗΣΕΙΣ ─────────────
    // Ενα μέλος οργανισμού με δικαίωμα επεξεργασίας μπορεί να σβήσει ακίνητο
    // ΤΟΥ ΙΔΙΟΚΤΗΤΗ: η πολιτική del_user_properties το επιτρέπει ρητά. Ο
    // διάλογος έλεγε τα ίδια λόγια και στις δύο περιπτώσεις, σαν να ήταν δικό
    // του. Δεν αφαιρούμε το δικαίωμα που έδωσε ο ιδιοκτήτης· λέμε τι είναι.
    const mine = holder === user.id;
    if (!mine && !teams.find(t => t.owner_user_id === holder)?.can_edit) {
      notifyError(E ? E.teamReadOnly : 'Στο ακίνητο της ομάδας έχεις μόνο ανάγνωση.');
      return;
    }
    const ok = await (E ? confirmDialog(E.confirmDelete(name, mine), {
      tone: 'negative', title: E.dialog.confirmTitle, confirmLabel: E.confirmDeleteLabel, cancelLabel: E.dialog.cancel,
    }) : confirmDialog(
      `Οριστική διαγραφή του ακινήτου «${name}»;\n\n`+
      `Θα διαγραφούν όλα τα συνδεδεμένα στοιχεία του (έσοδα, δαπάνες, λογαριασμοί, `+
      `ενοικιαστής, δάνεια, απογραφή, έγγραφα, διαμονές), μαζί με το ιστορικό `+
      `της συνομιλίας με τη Νόα γι’ αυτό. Η ενέργεια δεν αναιρείται.`+
      (mine ? `` : `\n\nΤο ακίνητο δεν είναι δικό σου: ανήκει στον ιδιοκτήτη που σε πρόσθεσε στην ομάδα. Η διαγραφή γράφεται στο ημερολόγιό του με το όνομα.`),
      { tone: 'negative', confirmLabel: 'Οριστική διαγραφή' }
    ));
    if (!ok) return;
    // ── Η ΓΡΑΜΜΗ ΕΛΕΓΧΟΥ ΓΡΑΦΕΤΑΙ ΠΡΙΝ, ΟΧΙ ΜΕΤΑ ────────────────────────
    // Μετά τη διαγραφή το ακίνητο δεν υπάρχει και η log_activity δεν μπορεί
    // πια να βρει τον ιδιοκτήτη του — άρα η γραμμή θα κατέληγε στο ημερολόγιο
    // του δράστη, που είναι ακριβώς το σφάλμα που κλείνει η μετανάστευση
    // 20260824080000. Το όνομα ταξιδεύει στα μεταδεδομένα, γιατί ο πίνακας
    // κρατά μόνο αναγνωριστικό και το αναγνωριστικό δεν λέει τίποτα σε άνθρωπο.
    await logActivity(supabase, 'property_deleted', 'property', pid, { name });
    setStatusDropdown(false);
    // ── ΤΟ ΚΑΘΑΡΙΣΜΑ ΕΦΥΓΕ ΑΠΟ ΕΔΩ ────────────────────────────────────────
    // Εδώ καθόταν χειρόγραφη λίστα είκοσι πέντε πινάκων και είκοσι πέντε
    // ερωτήματα διαγραφής με `allSettled` — δηλαδή χωρίς κανείς να κοιτάζει τι
    // απάντησαν. Η λίστα ξεχνούσε έξι πίνακες (ανάμεσά τους τον ενεργό σύνδεσμο
    // δήλωσης άφιξης, με τα στοιχεία ταυτότητας των επισκεπτών), περιλάμβανε
    // έναν που δεν έχει καν στήλη `property_id` και ίσχυε μόνο για όποιον
    // σβήνει ακίνητο ΑΠΟ ΑΥΤΗ ΤΗΝ ΟΘΟΝΗ.
    //
    // Το καθάρισμα είναι πλέον ιδιότητα της βάσης: ξένα κλειδιά με CASCADE όπου
    // ο τύπος τα επιτρέπει, σκανδάλη όπου δεν τα επιτρέπει ακόμη. Ισχύει για
    // κάθε καλούντα — οθόνη, edge function, διαγραφή λογαριασμού — και δεν
    // ξεχνά, γιατί δεν είναι λίστα που συντηρεί άνθρωπος.
    // Βλ. supabase/migrations/20260814090000_referential_integrity.sql
    //
    // Το ακίνητο είναι η τελευταία γραμμή που φεύγει. Αν μείνει, ο χρήστης το
    // βλέπει άδειο στη λίστα και νομίζει ότι κάτι χάλασε μόνο του.
    if (!await saved('Το ακίνητο δεν διαγράφηκε',
      propertyStore.remove(supabase, pid, holder))) return;
    // Σβήσε τη συνομιλία/μνήμη του βοηθού για το συγκεκριμένο ακίνητο (τοπικά στον browser).
    try { clearAssistantHistory(pid); } catch {}
    if (selected?.id === pid) setSelected(null);
    await fetchProperties(user.id);
    if (wasLast) { setNav('overview'); openWizard('empty'); }
  };
  const deleteProperty = () => { if (selected) deletePropertyById(selected.id, selected.name); };

  // Καθάρισμα demo με ένα κλικ: σβήνει τα δείγματα ακίνητα/πελάτες/διαμονές.

  // ΟΣΟ ΔΙΑΒΑΖΕΤΑΙ ΤΟ ΕΓΓΡΑΦΟ, ΤΟ ΠΑΡΑΘΥΡΟ ΔΕΝ ΚΛΕΙΝΕΙ. Με Escape και
  // κλικ-στο-φόντο, ένα κατά λάθος πάτημα στη μέση της αναγνώρισης θα έχανε
  // τη σάρωση που πληρώθηκε.
  //
  // ΚΑΙ ΔΕΝ ΣΒΗΝΕΙ ΠΙΑ ΤΙΠΟΤΑ. Το κλείσιμο διέγραφε το «κενό προσχέδιο» που
  // έφτιαχνε σιωπηλά η «Σάρωση εγγράφου» της υποδοχής. Το προσχέδιο δεν
  // υπάρχει: η σάρωση ξεκινά πάνω σε ακίνητο που ο χρήστης αποθήκευσε από τον
  // οδηγό, με δική του κατάσταση· ένα κλείσιμο δεν έχει λόγο να το αγγίξει.
  const [scanBusy, setScanBusy] = useState(false);
  // ΚΑΙ ΣΤΟ ΒΗΜΑ ΕΛΕΓΧΟΥ ΡΩΤΑ ΠΡΙΝ ΚΛΕΙΣΕΙ (έλεγχος 19/10/2026). Η σάρωση έχει
  // ήδη μετρήσει στο όριο του μήνα και τα στοιχεία της ζουν μόνο στη φόρμα· ένα
  // Escape ή ένα πάτημα στο φόντο τα έσβηνε χωρίς ερώτηση.
  const [scanDirty, setScanDirty] = useState(false);

  const closeQuickAdd = () => setQuickAddOpen(false);
  const requestCloseQuickAdd = async () => {
    if (scanBusy) return;
    if (scanDirty && !(await confirmDiscard(E ? E.unsavedScan : 'Η σάρωση έγινε και τα στοιχεία της δεν έχουν καταχωρηθεί.',
      E ? { title: E.dialog.discardTitle, confirmLabel: E.dialog.discardConfirm, cancelLabel: E.dialog.discardCancel } : undefined))) return;
    closeQuickAdd();
  };

  // Υγιεινή αποσύνδεσης σε κοινόχρηστη συσκευή.
  //
  // Οι caches του service worker ΔΕΝ κρατούν προσωπικά δεδομένα (μόνο στατικά),
  // οπότε από μόνες τους δεν ήταν το πρόβλημα. Το πραγματικό ρίσκο είναι το
  // localStorage: οι συνομιλίες του βοηθού κρατούν έως 40 μηνύματα ανά ακίνητο
  // και μέσα τους περνούν ονόματα ενοικιαστών, ΑΦΜ και ποσά. Αυτά σβήνονται.
  // Οι «αναμνήσεις» μένουν: είναι ρητή επιλογή του χρήστη, κλειδωμένες στο δικό
  // του id και καθαρίζονται από τις Ρυθμίσεις.
  const signOut = async () => {
    // ΠΡΩΤΑ η αποσύνδεση. Αν αποτύχει (π.χ. χαμένο δίκτυο), ο χρήστης παραμένει
    // συνδεδεμένος — και θα ήταν παράλογο να έχει ήδη χάσει τις συνομιλίες του
    // για μια αποσύνδεση που δεν έγινε. Το supabase-js επιστρέφει το σφάλμα ως
    // τιμή, δεν το πετά, οπότε το ελέγχουμε ρητά.
    // ΟΙ ΕΙΔΟΠΟΙΗΣΕΙΣ ΦΕΥΓΟΥΝ ΠΡΙΝ ΑΠΟ ΤΗ ΣΥΝΕΔΡΙΑ ΚΑΙ ΕΙΝΑΙ Η ΣΩΣΤΗ ΣΕΙΡΑ.
    // Η συνδρομή push ανήκει στη ΣΥΣΚΕΥΗ, όχι στη συνεδρία: χωρίς αυτό το βήμα,
    // ο αποσυνδεδεμένος υπολογιστής θα συνέχιζε να δείχνει κάθε πρωί τις
    // προθεσμίες του προηγούμενου χρήστη — και σε κοινή συσκευή αυτό είναι
    // διαρροή, όχι ενόχληση. Το σβήσιμο της γραμμής ΘΕΛΕΙ τη συνεδρία που
    // πρόκειται να λήξει: μετά την αποσύνδεση, η RLS δεν θα το επέτρεπε ποτέ.
    // Τα τρία βήματα (ειδοποιήσεις, συνεδρία, περιηγητής) ζουν στο
    // lib/auth/endSession: τα μοιράζεται με την πύλη του λογιστή.
    // ΟΙ ΜΗ ΚΑΤΑΧΩΡΗΜΕΝΕΣ ΣΑΡΩΣΕΙΣ ΡΩΤΟΥΝ ΕΔΩ, ΟΣΟ ΥΠΑΡΧΕΙ ΑΚΟΜΗ ΣΥΝΕΔΡΙΑ. Μετά
    // το `endSession` τίποτα δεν επιτρέπεται να σταματήσει την έξοδο: το
    // `hardNavigate` σβήνει τα προσχέδια και τον φύλακα ανανέωσης πριν φύγει.
    if (anyKeptUnsaved() && !(await confirmDialog(E ? {
      title: E.signOutConfirm.title, message: E.signOutConfirm.message(E.nav.documents),
      confirmLabel: E.signOutConfirm.confirm, cancelLabel: E.signOutConfirm.cancel, tone: 'negative',
    } : {
      title: 'Να γίνει αποσύνδεση;',
      message: `Στην καρτέλα «${navLabel('documents')}» υπάρχουν σαρώσεις που δεν έχουν καταχωρηθεί. Με την αποσύνδεση χάνονται.`,
      confirmLabel: 'Αποσύνδεση χωρίς καταχώρηση', cancelLabel: 'Συνέχεια', tone: 'negative',
    }))) return;
    if (!await endSession(supabase)) {
      // duration 0 = μένει ώσπου να το κλείσει ο χρήστης, ίδιο βάρος με το alert που
      // αντικατέστησε.
      notifyError(SIGN_OUT_FAILED, { duration: 0 });
      return;
    }
    // ΠΛΗΡΗΣ ΦΟΡΤΩΣΗ, ΟΧΙ ΠΛΟΗΓΗΣΗ ΤΟΥ ROUTER: μετά την αποσύνδεση θέλουμε να
    // πεθάνει ΟΛΗ η μνήμη της εφαρμογής, όχι να μείνει ζωντανή με άδειο χρήστη.
    // Η σκληρή πλοήγηση (πλήρες reload) ζει στο lib/core/navigate.
    hardNavigate('/login');
  };

  return {
    user, properties, scoped, ownProperties, ownerId, team, shared, ownEnt, ownPlan, ownProfile, financeProperties, selected, setSelected, nav, setNav, handoverIntent,
    setHandoverIntent, navShowAll, loading, loadError, showAddModal, setShowAddModal,
    statusDropdown, setStatusDropdown, editProperty, setEditProperty, editFocus, setEditFocus, sidebarOpen, setSidebarOpen,
    announce, setAnnounce, cmdkOpen, setCmdkOpen, quickAddOpen, setQuickAddOpen, manualExpense,
    setManualExpense, handledExpense, setHandledExpense, startCollapsed, showPreview, setShowPreview,
    scanAfterAdd, setScanAfterAdd, plan, planVersion, refreshPlan, profileType, setProfileType, taxForm: viewForm, showUpgrade, setShowUpgrade,
    kbdHint, inventoryItems, checklistAlerts, pendingCount, pendingUnknown, ent, effPlan, trial,
    startState, toggleStartPanel, effProfileType, ownerCtx, showAllTabsPref, disclosure,
    setNavShowAllPref, showAllTabs, fetchProperties, tryAddProperty, openWizard, updateStatus, deleteProperty,
    scanBusy, setScanBusy, setScanDirty, closeQuickAdd, requestCloseQuickAdd, signOut, enfiaCarry, dropEnfiaCarry, commitEnfiaCarry,
    workspace, shortTermOwner, pinnedTabs, setPinned,
  }
}
