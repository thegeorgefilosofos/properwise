'use client';

import { BrandLogo } from '@/components/BrandMark'
import Typesetter from '@/components/Typesetter';
import { propertyTypeLabel } from '@/lib/property/types';
import TabBoundary  from './components/TabBoundary';
// ΟΙ ΚΑΡΤΕΛΕΣ ΚΑΤΕΒΑΙΝΟΥΝ ΟΤΑΝ ΑΝΟΙΞΟΥΝ. Το «γιατί», μετρημένο, στο lazyTabs.tsx.
import {
  TabFinances,
  TabCalendar,
  TabRentROI,
  TabPricing,
  TabSettings,
  TabReferral,
  TabTenant,
  TabLoan,
  TabAccounting,
  TabInventory,
  TabContacts,
  TabChecklist,
  TabDocuments,
  TabComparison,
  TabPlan,
  TabClients,
  PortfolioTab,
  AddPropertyWizard,
  DocumentScan,
} from './components/lazyTabs';
import { strBusinessFor } from '@/lib/accounting/taxpayerIncome';
import { isIndividualTaxpayer } from '@/lib/accounting/taxProfile';
import { taxpayerScope } from '@/lib/facts/taxpayer';
import { athensToday } from '@/lib/core/time';
import { STATUSES, readStatus, isShortTerm, statusLabel as statusLabelOf } from '@/lib/property/status';
import { agendaCoveredByStart } from '@/lib/home/start';
import { tabDecision, canCompare } from '@/lib/property/visibility';
import AmaStrip from './components/AmaStrip';
import { navLabel } from '@/lib/nav/labels';
import { backTarget } from '@/lib/nav/history';
import StartPanel from './components/StartPanel';
import DemoPreview from './components/DemoPreview';
import { CommandPalette, type CommandItem } from './components/CommandPalette';
import { T, Btn, Modal, Skeleton, SecHdr } from '@/components/Theme';
import PropertyAssistant from './components/PropertyAssistant';
import PropertySwitcher from './components/PropertySwitcher';
import DpaModal from './components/DpaModal';
import CookieConsent from '@/app/CookieConsent';
import UpdateWatcher from './components/UpdateWatcher';
import NewsChip from './components/NewsChip';
import AppLangOffer from './components/AppLangOffer';
import { metaLocale } from '@/lib/i18n/locale';
import { planBriefing } from './components/assistantPersona';
import UpgradeModal from './components/UpgradeModal';
import ChannelConnectCard from './components/str/ChannelConnectCard';
import dynamic from 'next/dynamic';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useTheme } from '@/app/ThemeProvider';
import { fe, fd } from '@/components/Theme';
import { SCAN_ACCEPT } from './components/scanAccept';
import { MYDATA_ON } from '@/lib/mydata/flag';
import { useAppEn, withAppEn } from '@/lib/i18n/appEn';
import { useLocale } from '@/lib/i18n/useLocale';
import { useAccountLocale } from './components/shell/useAccountLocale';
import { MYAADE_OPEN_EVENT, type MyaadeOpenDetail, type BulkFromScan } from './components/myaadeOpen';
import { ACCOUNTANT_SEND_EVENT, focusAccountantSend, sendToAccountant } from './components/accountantSend';
import { useAppointmentReminders } from './components/useAppointmentReminders';
import { notify } from '@/components/Toast';
import { OWNER_ADDS, TeamBanner, TeamInvites, TeamNoMoney, hidesMoney } from './components/TeamNotices';
import FeatureLock, { LockBadge } from './components/FeatureLock';
import { PLANS } from '@/lib/billing/plans';
import { isTabAllowed, isTabPurchasable, propertyPlan, hasFeature, planAtLeast, paidPlanForProfile, requiredPlanForFeature, propertyLimit, activeComp } from '@/lib/billing/entitlements';

// Η ΕΙΣΑΓΩΓΗ ΑΠΟ ΤΟ myAADE ΦΟΡΤΩΝΕΤΑΙ ΜΟΝΟ ΟΤΑΝ ΑΝΟΙΞΕΙ: ο αναλυτής και ο
// αναγνώστης PDF δεν βαραίνουν την αρχική σελίδα του πίνακα.
const NewTenantQuick = dynamic(withAppEn(['wizard'], () => import('./components/NewTenantQuick')), { ssr: false });
const SheetImport = dynamic(withAppEn(['myaade', 'errors'], () => import('./components/SheetImport')), { ssr: false });
const MyaadeImport = dynamic(withAppEn(['myaade', 'errors'], () => import('./components/MyaadeImport')), { ssr: false });
// Ο πελάτης χωρίς ακίνητο δεν φτάνει στη Λογιστική, όπου ζουν τα αιτήματα του λογιστή.
// Η πρώτη είσοδος (Ε9) μόνο σε όποιον δεν έχει ακίνητο: δεν βαραίνει τον πίνακα των υπολοίπων.
const E9Onboard = dynamic(withAppEn(['myaade'], () => import('./components/E9Onboard')), { ssr: false });
const AccountantInvites = dynamic(() => import('./components/AccountantInvites'), { ssr: false });
import { hasAssistant } from '@/lib/billing/aiLimits';
import { enfiaCarryWizard } from '@/lib/tools/enfiaCarry';
import { isTabVisible, hiddenTabCount } from '@/lib/nav/disclosure';
import { inSimpleBar, sheetTools, isPinned, canPin, TOOL_NOTES } from '@/lib/nav/workspace';
import { ToolsSheet } from './components/shell/ToolsSheet';
import { askAssistant } from './components/AssistantStrip';
import type { FirstGo } from './components/E9Onboard';
import type { TenantForm } from './components/TenantQuick';
import { NoaOrb } from './components/NoaOrb';
import { ASSISTANT_NAME } from '@/lib/assistant/identity';
import { useShared } from './components/useShared';
import { useFocusTrap } from './components/shell/useFocusTrap';
import { SHELL_WRITE_EVENT } from '@/lib/supabase/writeSignal';
import {
  type Property,
} from './components/shell/model'
import {
  NAV_ITEMS, NAV_LABEL, NAV_ICON, NAV_GROUPS, SELF_DISCLOSING, ic, BOTTOM_FIXED, BOTTOM_SHORT, peopleTab, TOOLS_ICON, TOOLS_LABEL,
} from './components/shell/nav'
import { BottomNav } from './components/shell/BottomNav'
import { loadCommandEntities, loadOverdueProperties } from './components/shell/commandData'
import { CMD_EL, CMD_KW } from './components/shell/commandCopy'
import { OverviewTab } from './components/OverviewTab'
import { useDashboard } from './components/shell/useDashboard'

/** Το ένα πεδίο αρχείου της σάρωσης (openScan). */
const SCAN_PICK_ID = 'po-scan-pick';

export default function Dashboard() {
  const {
    user, properties, scoped, ownProperties, ownerId, team, shared, ownEnt, ownPlan, ownProfile, financeProperties, selected, setSelected, nav, setNav, handoverIntent,
    setHandoverIntent, navShowAll, loading, loadError, showAddModal, setShowAddModal,
    editProperty, setEditProperty, editFocus, setEditFocus, sidebarOpen, setSidebarOpen,
    announce, setAnnounce, cmdkOpen, setCmdkOpen, quickAddOpen, setQuickAddOpen, manualExpense,
    setManualExpense, handledExpense, setHandledExpense, startCollapsed, showPreview, setShowPreview,
    scanAfterAdd, setScanAfterAdd, plan, planVersion, refreshPlan, profileType, setProfileType, taxForm, showUpgrade, setShowUpgrade,
    kbdHint, inventoryItems, checklistAlerts, pendingCount, pendingUnknown, ent, effPlan, trial,
    startState, toggleStartPanel, effProfileType, ownerCtx, showAllTabsPref, disclosure,
    setNavShowAllPref, showAllTabs, fetchProperties, tryAddProperty, updateStatus, deleteProperty,
    setScanBusy, setScanDirty, closeQuickAdd, requestCloseQuickAdd, signOut, enfiaCarry, dropEnfiaCarry, commitEnfiaCarry,
    workspace, shortTermOwner, pinnedTabs, setPinned,
  } = useDashboard()
  // ── Ο ΑΠΛΟΣ ΧΩΡΟΣ (lib/nav/workspace.ts): ο ιδιώτης βλέπει στη μπάρα τις πέντε
  // δουλειές του και τα υπόλοιπα στα «Περισσότερα εργαλεία». Ο επαγγελματίας
  // κρατά ολόκληρο τον χώρο του, ακριβώς όπως ήταν.
  const simple = workspace === 'simple'
  const [toolsOpen, setToolsOpen] = useState(false)
  // Το ακίνητο για το οποίο πατήθηκε «Σύνδεση Airbnb / Booking»: οι Επισκέπτες
  // ανοίγουν με το παράθυρο της σύνδεσης πάνω του και το καθαρίζουν.
  const [connectFor, setConnectFor] = useState<string | null>(null)

  // Ο χειροποίητος κύκλος είχε ΔΙΚΟ ΤΟΥ inline <style> με @keyframes spin — ακριβές
  // διπλότυπο του globals.css. Δύο ορισμοί της ίδιας κίνησης σημαίνει ότι μια αλλαγή
  // ταχύτητας στο ένα σημείο άφηνε το άλλο πίσω.
  // ΤΟ `!user` ΔΕΝ ΕΙΝΑΙ ΑΜΥΝΤΙΚΟ — ΤΟ ΑΠΟΚΑΛΥΨΕ Ο ΤΥΠΟΣ.
  // Με `useState<any>` περνούσαν αμέτρητα `user.id` στις καρτέλες παρακάτω
  // χωρίς κανέναν έλεγχο· ο σωστός τύπος έβγαλε 20 σφάλματα «possibly null».
  // Ο έλεγχος μπαίνει ΕΔΩ και όχι σε κάθε χρήση, γιατί εδώ είναι η αλήθεια:
  // το `init()` κάνει `setUser` ΠΡΙΝ το `fetchProperties` και όταν ο χρήστης
  // λείπει κάνει redirect στο /login ΧΩΡΙΣ `setLoading(false)` — άρα το
  // `loading===false` συνεπάγεται ήδη `user !== null` (μοναδικό
  // `setLoading(false)` αυτού του component: γραμμή 1340, στο τέλος του init·
  // το άλλο, στη γραμμή 449, ανήκει στο τοπικό `loading` του OverviewTab).
  // ΓΙ' ΑΥΤΟ ΤΟ `!user` ΔΕΝ ΑΛΛΑΖΕΙ ΣΥΜΠΕΡΙΦΟΡΑ: στο μονοπάτι του redirect το
  // `loading` μένει true και ο δείκτης φόρτωσης έδειχνε ήδη. Γράφεται εδώ,
  // στο υπάρχον gate, για να ΚΩΔΙΚΟΠΟΙΗΣΕΙ την αναλλοίωτη μία φορά και να
  // στενέψει τον τύπο για ΟΛΗ την απόδοση — αντί για 20 `!` ή cast στα σημεία
  // χρήσης, που θα σιώπαγαν τον έλεγχο αντί να τον ικανοποιήσουν.
  // ── Η ΜΑΖΙΚΗ ΚΑΤΑΧΩΡΗΣΗ ΑΝΟΙΓΕΙ ΟΠΟΙΑΔΗΠΟΤΕ ΣΤΙΓΜΗ (απόφαση ιδιοκτήτη 10/11/2026)
  // Σημεία εισόδου: η κάρτα στο πρώτο βήμα του «Νέο
  // ακίνητο» (με ή χωρίς ακίνητα), το Ctrl+K, η καρτέλα ΕΝΦΙΑ και η «Σάρωση
  // εγγράφου» όταν το έγγραφο είναι Ε9 ή εκκαθαριστικό ΕΝΦΙΑ. Η καρτέλα ΕΝΦΙΑ,
  // βαθιά μέσα στη Λογιστική, στέλνει γεγονός (όπως το «pos:ask»). Η σάρωση
  // περνά και το αρχείο, ώστε να μην ανεβαίνει δεύτερη φορά.
  // ── ΧΩΡΙΣ ΥΠΟΔΟΧΗ ΚΑΙ ΧΩΡΙΣ ΠΕΡΙΗΓΗΣΗ (απόφαση ιδιοκτήτη, 29/11/2026) ──
  // Ηταν παράθυρο υποδοχής με τρία βήματα, πίσω του η κενή οθόνη με τα ίδια
  // τρία βήματα σε κάρτες, μετά το πρώτο ακίνητο μια περιήγηση με προβολείς.
  // Τώρα η κενή οθόνη είναι το καλωσόρισμα με ένα κουμπί. Μετά το πρώτο
  // ακίνητο ο χρήστης πέφτει στην Επισκόπηση με τον φόρο του.
  const [myaadeOpen, setMyaadeOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [myaadeFile, setMyaadeFile] = useState<File | null>(null);
  // Το PDF που η Σάρωση έστειλε κατευθείαν (χωρίς βήμα ελέγχου): η μαζική δείχνει
  // τότε το «Κράτα αντίγραφο» και τον δρόμο πίσω, «Σάρωσέ το ως έγγραφο».
  const [myaadeFromScan, setMyaadeFromScan] = useState<BulkFromScan | null>(null);
  // Το αρχείο που γυρίζει από τη μαζική στην κανονική σάρωση.
  const [scanBackFile, setScanBackFile] = useState<File | null>(null);
  // Το αρχείο του `scanBackFile` ήρθε από το «Σάρωσε έγγραφο» της Επισκόπησης
  // (true) ή γύρισε από τη μαζική (false). Το πρώτο περνά από τον έλεγχο Ε9/ΕΝΦΙΑ
  // όπως κάθε αρχείο που διαλέγεται μέσα στη Σάρωση· το δεύτερο τον έχει περάσει.
  const [scanSniff, setScanSniff] = useState(false);
  // Η σύνδεση myDATA («Μόνος μου») από την Επισκόπηση, το ⌘K και τις Ρυθμίσεις: ένας δρόμος.
  const [mydataNonce, setMydataNonce] = useState(0);
  const [handledMydata, setHandledMydata] = useState(0);
  // «Ο ενοικιαστής σου» ανοίγει τη σύντομη φόρμα, όχι την καρτέλα που έχει το κουμπί της φόρμας.
  const [quickTenant, setQuickTenant] = useState(false);
  // Μετρά τις αποθηκεύσεις του οδηγού: η Λογιστική έχει δικό της αντίγραφο του ακινήτου και το ξαναδιαβάζει.
  const [propertyEdits, setPropertyEdits] = useState(0);
  /** Αρχείο από την «Κοινοποίηση» του κινητού, σε λογαριασμό χωρίς ακίνητο: το διαβάζει η πρώτη είσοδος. */
  const [sharedFile, setSharedFile] = useState<File | null>(null);
  /** «Δες τα πακέτα»: ο Λογαριασμός ανοίγει πάνω στα πακέτα. */
  const [plansOpen, setPlansOpen] = useState(false);
  const [fullTenant, setFullTenant] = useState<TenantForm | null>(null);
  // Οι νέες εγγραφές σε ακίνητο της ομάδας ανήκουν στον ιδιοκτήτη: η βάση τις αρνείται, άρα
  // δεν ανοίγει σάρωση που ξοδεύει το όριο του μήνα ούτε φόρμα που δεν θα αποθηκευτεί.
  const ownerAdds = () => { if (shared) notify(E ? E.ownerAdds : OWNER_ADDS, { tone: 'warning' }); return shared; };
  const openNewTenant = () => { if (!ownerAdds()) setQuickTenant(true); };
  const openMydata = () => { setNav('finances'); setMydataNonce(n => n + 1); };
  const openMyaade = (file: File | null = null, fromScan: BulkFromScan | null = null) => { setMyaadeFile(file); setMyaadeFromScan(fromScan); setMyaadeOpen(true); };
  // Η σάρωση χωρίς ακίνητο: μόνο με μετρημένα άδεια λίστα, όχι στη φόρτωση ή σε σφάλμα.
  const scanNoProperty = !selected && !loading && !loadError && properties.length === 0;
  /** Μετά την καταχώρηση: η Επισκόπηση του νέου ακινήτου και πάνω της το βήμα που διάλεξε. */
  const openAdded = (p: Property, go?: FirstGo) => {
    setSelected(p); setNav('overview');
    if (go === 'tenant') openNewTenant(); else if (go === 'stays') setNav('clients'); else if (go === 'scan') setQuickAddOpen(true);
    else if (go === 'edit-enfia') { setEditFocus('enfia'); setEditProperty(p); }
  };
  const [fullAdd, setFullAdd] = useState(false);
  if (!showAddModal && fullAdd) setFullAdd(false);
  const quickAdd = showAddModal && !fullAdd && !enfiaCarry && ownProperties.length > 0;
  const closeMyaade = () => { setMyaadeOpen(false); setMyaadeFile(null); setMyaadeFromScan(null); };
  // Το αρχείο της επιστροφής ζει όσο είναι ανοιχτή η Σάρωση: στο επόμενο άνοιγμα
  // δεν ξαναδιαβάζεται. Ρύθμιση στην απόδοση, όχι σε εφέ (όπως το `initialApplied`).
  if (!quickAddOpen && scanBackFile) setScanBackFile(null);
  useEffect(() => {
    const open = (e: Event) => { setMyaadeFile((e as CustomEvent<MyaadeOpenDetail>).detail?.file ?? null); setMyaadeFromScan(null); setMyaadeOpen(true); };
    window.addEventListener(MYAADE_OPEN_EVENT, open);
    return () => window.removeEventListener(MYAADE_OPEN_EVENT, open);
  }, []);
  // «Στείλε στον λογιστή σου» από την κάρτα της Επισκόπησης ή τις Ρυθμίσεις:
  // ανοίγει η Λογιστική και το κουμπί έρχεται στην οθόνη (accountantSend.ts).
  useEffect(() => {
    const go = () => { setNav('accounting'); focusAccountantSend(); };
    window.addEventListener(ACCOUNTANT_SEND_EVENT, go);
    return () => window.removeEventListener(ACCOUNTANT_SEND_EVENT, go);
  }, [setNav]);

  // «ΔΕΚΑ ΛΕΠΤΑ ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΡΑΝΤΕΒΟΥ»: σε κάθε καρτέλα, για όλα τα ακίνητα.
  useAppointmentReminders(user?.id);

  // ── Η ΓΛΩΣΣΑ ΤΗΣ ΕΦΑΡΜΟΓΗΣ (lib/i18n/appEn.tsx) ─────────────────────────
  // `E` είναι το αγγλικό λεξικό του κελύφους, ή `null` στα ελληνικά: τότε κάθε
  // κείμενο παρακάτω είναι το ελληνικό που ήταν, χωρίς καμία αλλαγή. Στα
  // αγγλικά η σελίδα περιμένει το λεξικό μαζί με τα δεδομένα, ώστε να μη δείξει
  // ούτε ένα καρέ ελληνικά.
  const E = useAppEn('shell');
  // Κοινοποιημένο αρχείο: με ακίνητο στη Σάρωση, που ξεχωρίζει μόνη της το Ε9 από έναν
  // λογαριασμό· χωρίς ακίνητο το διαβάζει η πρώτη είσοδος.
  useShared(!!user && !loading && (!!selected || scanNoProperty), E?.shareMissing, f => {
    if (scanNoProperty) { setSharedFile(f); return; }
    if (shared) { notify(E ? E.ownerAdds : OWNER_ADDS, { tone: 'warning' }); return; }
    setScanSniff(true); setScanBackFile(f); setQuickAddOpen(true);
  });
  // Η Επισκόπηση είναι η πρώτη οθόνη: το λεξικό της κατεβαίνει μαζί με του κελύφους.
  const EO = useAppEn('overview');
  const locale = useLocale();
  useAccountLocale(user, locale);
  const tabName = (id: string) => (E ? E.nav[id] ?? id : navLabel(id));
  const { mode: themeMode, toggleMode } = useTheme();

  // ── ΜΙΑ ΣΑΡΩΣΗ, ΕΝΑ ΠΕΔΙΟ ΑΡΧΕΙΟΥ (10/12/2026) ─────────────────────────────
  // Το «Σάρωσε έγγραφο» της πλαϊνής μπάρας άνοιγε την οθόνη με τους τρόπους
  // και το ίδιο κουμπί της Επισκόπησης το παράθυρο αρχείων: δύο κουμπιά με
  // το ίδιο όνομα και άλλη συμπεριφορά. Τώρα και τα δύο, η μεσαία θέση της
  // κάτω μπάρας και η εντολή του ⌘K καλούν το `openScan`: ανοίγει κατευθείαν
  // το παράθυρο αρχείων της συσκευής (στο τηλέφωνο προσφέρει και την κάμερα)
  // και από πίσω του η Σάρωση. Οποιος κλείσει το παράθυρο χωρίς αρχείο
  // βρίσκει εκεί τους άλλους τρόπους: φωτογραφία, χειροκίνητα, τράπεζα, Ε9.
  // Το πεδίο καλείται ΜΕΣΑ στο πάτημα: το Safari του iPhone ανοίγει το
  // παράθυρο αρχείων μόνο από χειρονομία του χρήστη. Το πεδίο βρίσκεται με το
  // id του (`SCAN_PICK_ID`) και όχι με ref: η ίδια συνάρτηση μπαίνει και στις
  // εντολές του ⌘K, που χτίζονται στην απόδοση.
  // Τα ακίνητα με εκπρόθεσμη προθεσμία, για την κουκκίδα του επιλογέα.
  const [overdueIds, setOverdueIds] = useState<Set<string>>(() => new Set());
  const overdueFor = user?.id ?? null;
  // ΤΑ ΔΕΔΟΜΕΝΑ ΤΟΥ ΚΕΛΥΦΟΥΣ ΔΕΝ ΜΕΝΟΥΝ ΟΠΩΣ ΦΟΡΤΩΣΑΝ. Ο μετρητής ανεβαίνει όταν
  // ο χρήστης φεύγει από καρτέλα όπου αλλάζουν γεγονότα, δαπάνες, έγγραφα ή
  // μισθωτές και μετά από κάθε σάρωση· η υπογραφή των ακινήτων αλλάζει με κάθε
  // προσθήκη, μετονομασία ή αλλαγή κατάστασης. Και τα δύο ξαναφορτώνουν την
  // κουκκίδα και τις λίστες της αναζήτησης.
  const [shellNonce, setShellNonce] = useState(0);
  const [navSeen, setNavSeen] = useState(nav);
  if (nav !== navSeen) {
    setNavSeen(nav);
    if (['calendar', 'finances', 'documents', 'tenant', 'checklist', 'clients'].includes(navSeen)) setShellNonce(n => n + 1);
  }
  const propsSig = properties.map(p => `${p.id}:${p.name}:${readStatus(p)}`).join('|');
  useEffect(() => {
    if (!overdueFor) return;
    let live = true;
    void loadOverdueProperties(overdueFor).then(set => { if (live) setOverdueIds(set); }).catch(() => {});
    return () => { live = false; };
  }, [overdueFor, shellNonce, propsSig]);
  // Η ημέρα που ζήτησε η αναζήτηση στο Ημερολόγιο· σβήνει μόλις φύγει από εκεί.
  // Ο αριθμός κάνει και τη δεύτερη επιλογή της ίδιας ημέρας νέο άνοιγμα.
  const [calFocus, setCalFocus] = useState<{ date?: string; link?: boolean; n: number } | null>(null);
  if (calFocus && nav !== 'calendar') setCalFocus(null);
  // ΤΟ ΦΥΛΛΟ ΠΑΙΡΝΕΙ ΤΗΝ ΕΣΤΙΑΣΗ ΚΑΙ ΤΗΝ ΕΠΙΣΤΡΕΦΕΙ. Ανοίγοντας, η εστίαση πηγαίνει
  // στο «Κλείσιμο» του φύλλου· κλείνοντας, γυρίζει στο κουμπί που το άνοιξε
  // («Περισσότερα» ή το χάμπουργκερ), αλλιώς ο χρήστης πληκτρολογίου χανόταν.
  // ΚΑΙ ΜΕΝΕΙ ΜΕΣΑ (αξιολόγηση #746, 11/12/2026): όσο είναι ανοιχτό, το φύλλο
  // είναι παράθυρο (`role="dialog"`, `aria-modal`), το Tab κυκλοφορεί μόνο μέσα
  // του και η στήλη με την κάτω μπάρα παίρνουν `inert` (shell/useFocusTrap.ts).
  const sheetRef = useRef<HTMLElement>(null);
  useFocusTrap(sheetRef, sidebarOpen, '.app-main, .bottom-nav');
  useEffect(() => {
    if (!sidebarOpen) return;
    const t = setTimeout(() => document.querySelector<HTMLElement>('#app-nav-sheet .sidebar-close')?.focus(), 30);
    return () => clearTimeout(t);
  }, [sidebarOpen]);
  // ΚΑΘΕ ΕΓΓΡΑΦΗ ΞΑΝΑΦΟΡΤΩΝΕΙ ΚΟΥΚΚΙΔΑ ΚΑΙ ⌘K (αξιολόγηση #746, 11/12/2026). Το
  // «Έγινε» της Επισκόπησης, μια ενέργεια της Νόας ή μια γραμμή σε οποιαδήποτε
  // καρτέλα στέλνει σήμα από τον πελάτη του Supabase (lib/supabase/writeSignal.ts).
  // Μια μαζική καταχώρηση στέλνει πολλά: ένα ανέβασμα του μετρητή ανά 300ms.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    const onWrite = () => { if (t) return; t = setTimeout(() => { t = null; setShellNonce(n => n + 1); }, 300); };
    window.addEventListener(SHELL_WRITE_EVENT, onWrite);
    return () => { window.removeEventListener(SHELL_WRITE_EVENT, onWrite); if (t) clearTimeout(t); };
  }, []);

  if (loading || !user || (locale === 'en' && (!E || !EO))) return (
    // ΣΚΕΛΕΤΟΣ, ΟΧΙ ΚΥΚΛΟΣ ΠΟΥ ΓΥΡΙΖΕΙ («Πιο απλό, 3»): το σχήμα της αρχικής,
    // με τη γραμμή της χρονιάς πρώτη, ώσπου να έρθει ο λογαριασμός.
    <div style={{minHeight:'calc(100vh / var(--zoom, 1))',background:'var(--bg-base)',padding:`${T.sp.section*2}px ${T.sp.lg}px`}}>
      <div style={{maxWidth:720,margin:'0 auto'}}>
        <Skeleton rows={4} h={44} r={T.radius.inner} label={E ? E.loading : 'Φόρτωση'} />
      </div>
    </div>
  );

  // ΟΝΟΜΑ, ΟΧΙ ΚΟΜΜΑΤΙ ΤΟΥ EMAIL (02.10.2026). Το μενού έγραφε «DE demo»: τα δύο
  // πρώτα γράμματα και το τοπικό μέρος της διεύθυνσης. Αρχικά από το όνομα που
  // δήλωσε ο χρήστης· χωρίς όνομα, ένα γράμμα και η λέξη «Λογαριασμός».
  const fullName = String(user?.user_metadata?.full_name ?? '').trim();
  const nameWords = fullName.split(/\s+/).filter(Boolean);
  const userInitials = nameWords.length
    ? (nameWords[0][0] + (nameWords.length > 1 ? nameWords[nameWords.length - 1][0] : '')).toUpperCase()
    : (user?.email?.[0] ?? '·').toUpperCase();
  const userLabel = fullName || (E ? E.account : 'Λογαριασμός');
  const statusLabel = selected ? (E ? E.status[readStatus(selected)][0] : statusLabelOf(selected)) : '';
  const menuLabel = E ? (pendingUnknown ? E.menuUnknown : pendingCount > 0 ? E.menuPending(pendingCount) : E.menu) : pendingUnknown
    ? 'Μενού, εκκρεμότητες χωρίς έλεγχο: χρειάζεται ανανέωση της σελίδας'
    : pendingCount > 0
      ? `Μενού, ${pendingCount} ${pendingCount === 1 ? 'εκκρεμότητα' : 'εκκρεμότητες'}`
      : 'Μενού';
  // Η `getBadge` έφυγε: απαντούσε μόνο για `inventory` και `checklist`, που δεν
  // είναι καρτέλες του μενού. Τα δύο πλήθη τα διαβάζει απευθείας η κάτω μπάρα.

  // ── ΜΙΑ ΑΠΟΦΑΣΗ ΟΡΑΤΟΤΗΤΑΣ, ΕΝΑ ΣΗΜΕΙΟ ───────────────────────────────────
  //
  // Πριν αποφάσιζαν ΔΥΟ φίλτρα που δεν ήξεραν το ένα το άλλο: το `isTabRelevant`
  // κοιτούσε μόνο τον τύπο προφίλ, το `tabFitsStatus` μόνο την κατάσταση του
  // ακινήτου. Κανένα δεν ήξερε πόσα ακίνητα έχει ο χρήστης ούτε αν είναι φυσικό ή
  // νομικό πρόσωπο — δύο από τα τρία κριτήρια που ορίζουν τι βλέπει ο καθένας.
  // Τώρα αποφασίζει ένα αρχείο, το lib/property/visibility.ts· εδώ μένει η όψη.
  //
  // ΔΥΟ ΕΡΩΤΗΣΕΙΣ ΠΟΥ ΔΕΝ ΜΠΕΡΔΕΥΟΝΤΑΙ:
  //   • «Με αφορά;»          → tabDecision — κρύβει, με γραμμένο λόγο
  //   • «Θέλει αναβάθμιση;»  → isTabAllowed / FeatureLock — κλειδώνει, δεν κρύβει
  // Καρτέλα που δεν σε αφορά ΔΕΝ γίνεται ποτέ upsell: το λουκέτο πάνω σε κάτι που
  // δεν θα χρειαστείς είναι υπόσχεση αξίας που δεν υπάρχει.
  //
  // ΔΕΝ ΔΙΑΓΡΑΦΕΤΑΙ ΤΙΠΟΤΑ. Οι καρτέλες φεύγουν από την πλοήγηση, τα δεδομένα
  // μένουν ακέραια και επιστρέφουν τη στιγμή που το ακίνητο αλλάζει κατάσταση.
  const decide = (id: string) => tabDecision(id, ownerCtx, selected, { hasInventory: inventoryItems > 0 });

  // Ορατή στην πλοήγηση: ό,τι αφορά τον χρήστη — και, αν ζήτησε «δείξε τα όλα»,
  // και τα υπόλοιπα, αχνά και με τον λόγο ως tooltip.
  // Το «δείξε τα όλα» ανασταίνει ό,τι κρύβεται επειδή δεν χρειάζεται ΑΚΟΜΗ. ΔΕΝ
  // ανασταίνει ό,τι δεν ισχύει καθόλου για αυτό το ακίνητο: ο Ενοικιαστής σε
  // βραχυχρόνια, οι Αποδόσεις σε ιδιοχρησία. Εκεί το αχνό κουμπί δεν είναι
  // δυνατότητα που δεν έχει ανοίξει, είναι λάθος στην οθόνη.
  // ΨΕΥΔΟ-ΚΑΡΤΕΛΕΣ: δεν είναι οθόνες του μενού αλλά ΕΝΕΡΓΕΙΕΣ που ανοίγουν
  // παράθυρο πάνω από την τρέχουσα οθόνη — η σάρωση και η επεξεργασία των
  // στοιχείων του ακινήτου. Δεν περνούν από τη μηχανή ορατότητας γιατί δεν
  // εξαρτώνται από την κατάσταση: ισχύουν πάντα. Χωρίς αυτή τη γραμμή, το
  // φίλτρο της ατζέντας θα τις έκοβε ως «αόρατες καρτέλες».
  const PSEUDO_TABS = new Set(['scan', 'edit']);
  const navVisible = (id: string) => {
    if (PSEUDO_TABS.has(id)) return true;
    // Η φόρμα του νέου ενοικιαστή φαίνεται όπου φαίνεται η καρτέλα της.
    const d = decide(id === 'tenant-new' ? 'tenant' : id); return d.visible || (showAllTabsPref && d.applies);
  };

  // Αν ο χρήστης βρίσκεται σε καρτέλα που μόλις έπαψε να τον αφορά (άλλαξε την
  // κατάσταση, διέγραψε ακίνητο), δεν τον αφήνουμε σε οθόνη που δεν ισχύει.
  // Παράγεται κατά την απόδοση, όχι σε effect: το effect θα έδειχνε για ένα καρέ
  // την παλιά οθόνη.
  const navSafe = navVisible(nav) ? nav : 'overview';

  // ── Η ΜΠΑΡΑ ΚΑΙ ΤΑ ΕΡΓΑΛΕΙΑ ΤΟΥ ΑΠΛΟΥ ΧΩΡΟΥ ──────────────────────────────
  // Η μπάρα ρωτά το lib/nav/workspace.ts· το αν αφορά το ακίνητο και αν ανοίγει
  // με το πακέτο μένει στο `decide` και στα entitlements, όπως πριν.
  const simpleIn = { pinned: pinnedTabs, shortTerm: shortTermOwner, showAll: showAllTabsPref };
  const inBar = (id: string) => inSimpleBar(id, simpleIn);
  const toolRows = sheetTools(id => isTabPurchasable(effProfileType, id) && navVisible(id)).map(id => ({
    id, label: tabName(id), note: TOOL_NOTES[id], icon: NAV_ICON[id] || '', locked: !isTabAllowed(ent, id),
    pinned: isPinned(id, pinnedTabs), pinnable: canPin(id),
    auto: !isPinned(id, pinnedTabs) && inSimpleBar(id, { ...simpleIn, showAll: false }),
  }));

  // ═══ «ΣΥΝΔΕΣΗ AIRBNB / BOOKING» ΣΤΗΝ ΕΠΙΣΚΟΠΗΣΗ ΚΑΙ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ ═══════════
  // Η σύνδεση ζει στους Επισκέπτες και ακολουθεί το πακέτο τους, χωρίς αλλαγή
  // (lib/billing/entitlements.ts, `clients`). Η κάρτα φαίνεται σε όποιον μπορεί
  // να φτάσει την καρτέλα: με το πακέτο ανοίγει το παράθυρο, χωρίς αυτό το
  // λουκέτο οδηγεί στην ίδια κλειδωμένη οθόνη της καρτέλας, με το πακέτο που
  // την ανοίγει. Στον ιδιώτη, που δεν την αγοράζει με κανένα πακέτο, δεν φαίνεται.
  const channelOpen = isTabAllowed(ent, 'clients');
  const channelSlot = selected && user && !shared && isTabPurchasable(effProfileType, 'clients') && navVisible('clients')
    ? <ChannelConnectCard key={`channel-${selected.id}`} userId={ownerId} propertyId={selected.id} locked={!channelOpen}
        onConnect={() => { setConnectFor(selected.id); setNav('clients'); }} onUpgrade={() => setNav('clients')} />
    : null;

  // ── ΤΟ «ΠΙΣΩ» ΜΟΝΟ ΟΠΟΥ ΔΕΝ ΦΤΑΝΕΙ Η ΠΛΑΪΝΗ ΜΠΑΡΑ (feedback χρήστη #1) ─────
  //
  // Ηταν «‹ Επισκόπηση» πάνω από τον τίτλο σχεδόν κάθε καρτέλας, ενώ η πλαϊνή
  // μπάρα έχει ήδη γραμμή «Επισκόπηση». Μένει μόνο στις οθόνες που δεν έχουν
  // δική τους γραμμή (Εκκρεμότητες, Έπιπλα) και γυρνά από όπου ήρθε ο χρήστης,
  // όπως το πλήκτρο του περιηγητή: Ημερολόγιο → Εκκρεμότητες → πίσω στο
  // Ημερολόγιο. Ο κανόνας και οι γονείς ζουν στο lib/nav/history.ts (backTarget).
  // Η κατάσταση του ιστορικού διαβάζεται στην απόδοση: αλλάζει μόνο μαζί με το
  // hash, που ξαναποδίδει ήδη την οθόνη (useNavHistory).
  //
  // ΣΤΟ TABLET ΜΕΝΕΙ ΜΙΚΡΟ (αξιολόγηση του feedback). Από 769 ως 1024 η πλαϊνή
  // μπάρα είναι συρτάρι και η κάτω μπάρα του κινητού δεν υπάρχει: εκεί το
  // «‹ Επισκόπηση» είναι ο μόνος ορατός δρόμος πίσω, οπότε φαίνεται μόνο εκεί
  // (`.dash-up-tablet`, globals.css). Στον υπολογιστή υπάρχει η πλαϊνή μπάρα,
  // στο κινητό η κάτω μπάρα ξεκινά από την Επισκόπηση.
  const back = backTarget(navSafe, typeof window === 'undefined' ? null : window.history.state);
  const up = back ?? (navSafe !== 'overview' && navSafe !== 'portfolio' ? { tab: 'overview', history: false } : null);
  const backLabel = up ? tabName(up.tab) : '';

  // Καρτέλες του λογαριασμού, όχι του ακινήτου: η μπάρα δεν δείχνει επιλογέα
  // ακινήτου εκεί και ο Λογαριασμός με το Πρόγραμμα ανοίγουν και χωρίς ακίνητο.
  const ACCOUNT_LEVEL = new Set(['settings', 'referral']);
  const accountTab = ACCOUNT_LEVEL.has(nav) || navSafe === 'portfolio';
  // Οι τέσσερις καρτέλες της κάτω μπάρας (shell/nav.tsx, peopleTab).
  // Καρτέλα κλειδωμένη πίσω από πακέτο δεν παίρνει θέση στον αντίχειρα: εκεί
  // μένουν οι Δαπάνες, που ανοίγουν πάντα.
  // Στον απλό χώρο, όταν δεν υπάρχει άνθρωπος του ακινήτου, τη θέση την παίρνει
  // η Λογιστική (φόροι και λογιστής), όχι οι Δαπάνες, που ζουν στα εργαλεία.
  const people = selected ? peopleTab(readStatus(selected), id => isTabPurchasable(effProfileType, id) && navVisible(id) && isTabAllowed(ent, id), simple ? 'accounting' : 'finances') : (simple ? 'accounting' : 'finances');
  const bottomIds: [string, string, string] = [BOTTOM_FIXED[0], BOTTOM_FIXED[1], people];

  // ── ΑΛΛΑΓΗ ΑΚΙΝΗΤΟΥ ΧΩΡΙΣ ΝΑ ΧΑΝΕΤΑΙ Η ΘΕΣΗ ────────────────────────────────
  //
  // Κάθε αλλαγή ακινήτου έκανε `setNav('overview')`. Ο ιδιοκτήτης με τρία ακίνητα
  // που ήθελε να δει τις Δαπάνες και των τριών, έκανε έξι κλικ αντί για τρία:
  // ακίνητο → Επισκόπηση (αθέλητα) → Δαπάνες, ξανά και ξανά. Η μία κίνηση που
  // ζητούσε («δείξε μου το επόμενο») τον πήγαινε κάπου που δεν ζήτησε.
  //
  // Η επαναφορά ήταν και περιττή: το `navSafe` παραπάνω ήδη γυρίζει στην
  // Επισκόπηση όταν η καρτέλα δεν ισχύει για το επιλεγμένο ακίνητο (κενό ακίνητο
  // δεν έχει Απόδοση, μη μισθωμένο δεν έχει Ενοικιαστή). Δηλαδή ο μηδενισμός δεν
  // προστάτευε από τίποτα· απλώς πετούσε τη θέση του χρήστη σε κάθε περίπτωση,
  // ενώ ο έλεγχος έτρεχε ούτως ή άλλως.
  //
  // Τώρα: η καρτέλα κρατιέται όταν στέκει και πέφτει στην Επισκόπηση μόνο όταν
  // πραγματικά δεν αφορά το νέο ακίνητο.
  const switchProperty = (p: Property) => {
    setSelected(p);
    setSidebarOpen(false);
    setAnnounce(E ? E.activeProperty(p.name) : `Ενεργό ακίνητο: ${p.name}`);
  };

  const openScan = () => {
    setSidebarOpen(false);
    if (ownerAdds()) return;
    // Χωρίς ακίνητο η Σάρωση έχει μόνο τη μαζική (Ε9, ΕΝΦΙΑ): ανοίγει όπως πριν.
    if (!selected) { if (scanNoProperty) setQuickAddOpen(true); return; }
    (document.getElementById(SCAN_PICK_ID) as HTMLInputElement | null)?.click();
    setQuickAddOpen(true);
  };

  // ── Η ΜΠΑΡΑ ΕΝΤΟΛΩΝ (⌘K) ─────────────────────────────────────────────────
  // Οι ομάδες με τη σειρά που φαίνονται. Οι οντότητες (μισθωτές, δαπάνες,
  // έγγραφα, προθεσμίες, επαφές) φορτώνουν στο πρώτο άνοιγμα (commandData.ts).
  const CM = E ? E.cmdk : CMD_EL;
  const G = {
    actions: CM.actionsGroup, properties: CM.propertiesGroup, tenants: CM.tenantsGroup, expenses: CM.expensesGroup,
    documents: CM.documentsGroup, deadlines: CM.deadlinesGroup, contacts: CM.contactsGroup, nav: CM.navGroup,
  };
  const propName = (id: string) => properties.find(p => p.id === id)?.name ?? '';
  // Μετάβαση σε καρτέλα ΑΛΛΟΥ ακινήτου: πρώτα το ακίνητο, μετά η καρτέλα.
  const goProp = (pid: string | null | undefined, tab: string) => {
    // Ακίνητο που διαγράφηκε μετά τη φόρτωση της λίστας: καμία μετάβαση.
    const p = pid ? properties.find(x => x.id === pid) : undefined;
    if (pid && !p) return;
    if (p && p.id !== selected?.id) switchProperty(p);
    if (p || selected) setNav(tab);
  };

  const longTerm = selected && readStatus(selected) === 'rent_long' ? selected : scoped.find(p => readStatus(p) === 'rent_long');
  const act = (id: string, label: string, keywords: string, action: () => void) =>
    ({ id: `act-${id}`, label, group: G.actions, keywords, action });
  const cmdItems: CommandItem[] = [
    // Η ΝΟΑ ΜΠΑΙΝΕΙ ΠΡΩΤΗ: είναι ο συντομότερος δρόμος προς οτιδήποτε άλλο.
    act('ask', CM.ask, CMD_KW.ask, () => askAssistant()),
    ...(selected ? [act('scan', CM.scan, CMD_KW.scan, () => openScan())] : []),
    ...(longTerm ? [act('rent', CM.collectRent, CMD_KW.rent, () => goProp(longTerm.id, 'tenant'))] : []),
    ...(selected ? [act('expense', CM.newExpense, CMD_KW.expense, () => { setNav('finances'); setManualExpense(n => n + 1); })] : []),
    ...(MYDATA_ON && selected && !shared ? [{ id: 'act-mydata', label: 'myDATA', group: G.actions, keywords: 'mydata aade ααδε σύνδεση παραστατικά δαπάνες', action: () => openMydata() }] : []),
    // ΧΩΡΙΣ ΕΛΕΓΧΟ ΟΡΙΟΥ, ΕΠΙΤΗΔΕΣ: η εισαγωγή ταιριάζει και τα υπάρχοντα και
    // δείχνει η ίδια ποια νέα είναι «Εκτός πακέτου».
    // Το ίδιο όνομα με τη Νόα, που το λέει στον χρήστη (assistantPersona.ts).
    { id: 'act-bulk', label: 'Μαζική καταχώρηση από Ε9 ή ΕΝΦΙΑ', group: G.actions, keywords: CMD_KW.bulk, action: () => openMyaade(), ...(E ? { label: E.cmdk.bulk } : {}) },
    act('sheet', CM.sheet, CMD_KW.sheet, () => setSheetOpen(true)),
    ...(selected ? [act('accountant', CM.sendAccountant, CMD_KW.accountant, () => sendToAccountant())] : []),
    act('add', CM.add, CMD_KW.add, () => tryAddProperty()),
    act('theme', themeMode === 'dark' ? CM.themeLight : CM.themeDark, CMD_KW.theme, toggleMode),
    // Ο ΔΡΟΜΟΣ ΠΙΣΩ ΣΤΑ ΕΛΛΗΝΙΚΑ ΜΕΝΕΙ ΠΑΝΤΑ ΣΤΗΝ ΑΝΑΖΗΤΗΣΗ: όποιος άλλαξε γλώσσα
    // κατά λάθος δεν χρειάζεται να βρει τη ρύθμιση σε ξένη γλώσσα.
    act('lang', CM.language, CMD_KW.lang, () => setNav('settings')),
    act('signout', CM.signOut, CMD_KW.signout, () => signOut()),
    ...properties.map(p => ({
      id: `prop-${p.id}`, label: p.name, hint: E ? E.status[readStatus(p)][0] : statusLabelOf(p), group: G.properties,
      keywords: `${p.address||''} ${propertyTypeLabel(p.prop_type)}`,
      // Η καρτέλα ΔΕΝ μηδενίζεται στην αλλαγή ακινήτου — δες switchProperty.
      action: () => switchProperty(p),
    })),
    ...NAV_ITEMS.filter(item => isTabPurchasable(effProfileType, item.id) && (selected ? navVisible(item.id) : item.id === 'settings' || item.id === 'referral')).map(item => ({
      id: `nav-${item.id}`, label: E ? tabName(item.id) : item.label, hint: CM.goHint, group: G.nav,
      keywords: item.id, action: () => setNav(item.id),
    })),
  ];
  // Οι λίστες της αναζήτησης. Τα ποσά και οι ημερομηνίες έρχονται από τη βάση.
  // Κάθε γραμμή κρατά μόνο τον προορισμό της (`target`): το ακίνητο που είναι
  // ανοιχτό τη στιγμή του πατήματος το ξέρει η σελίδα, όχι η λίστα.
  const loadCmdEntities = async (): Promise<{ items: CommandItem[]; complete: boolean }> => {
    const d = await loadCommandEntities(ownerId);
    const items: CommandItem[] = [
      ...d.tenants.map(t => ({ id: `ten-${t.id}`, label: String(t.full_name), propertyId: t.property_id, group: G.tenants,
        keywords: CMD_KW.tenant, target: { propertyId: t.property_id, tab: 'tenant' } })),
      ...d.expenses.map(x => ({ id: `exp-${x.id}`, label: `${x.store_vendor || x.description || CM.expense} · ${fe(Number(x.amount) || 0)}`,
        hint: x.date ? fd(x.date) : undefined, propertyId: x.property_id, group: G.expenses,
        keywords: `${x.description || ''} dapani`, target: { propertyId: x.property_id, tab: 'finances' } })),
      ...d.documents.map(x => ({ id: `doc-${x.id}`, label: x.title || x.file_name || CM.document, propertyId: x.property_id, group: G.documents,
        keywords: `${x.file_name || ''} ${x.kind || ''}`, target: { propertyId: x.property_id, tab: 'documents' } })),
      ...d.deadlines.map(x => ({ id: `ddl-${x.id}`, label: x.title, hint: fd(x.event_date), propertyId: x.property_id, group: G.deadlines,
        target: { propertyId: x.property_id, tab: 'calendar', date: x.event_date } })),
      ...d.contacts.map(c => ({ id: `con-${c.id}`, label: c.full_name, propertyId: c.property_id, group: G.contacts,
        keywords: c.role || '', target: { propertyId: c.property_id, tab: 'documents' } })),
    ];
    return { items, complete: d.complete };
  };
  const cmdOrder = [G.actions, G.properties, G.tenants, G.expenses, G.documents, G.deadlines, G.contacts, G.nav];

  // Ο Λογαριασμός και το Πρόγραμμα πρόσκλησης, με ή χωρίς ακίνητο. Οι ενότητες
  // των Ρυθμίσεων που θέλουν ακίνητο κρύβονται με `propertyId: null`.
  // Η ίδια πρόταση για τη Σύγκριση, όπου κι αν κλειδώνει (Χαρτοφυλάκιο, Απόδοση).
  const lockBenefit = E ? E.compare.lockShort(E.planName('owner')) : `Απόδοση, δαπάνες και πάροχοι όλων των ακινήτων σε έναν πίνακα. Ξεκλειδώνει με το πακέτο ${PLANS.owner.name}.`;
  const accountContent = (
    <>
      {nav==='referral'  && <TabReferral userId={user.id} plan={plan} profileType={ownProfile}/>}
      {nav==='settings'  && <TabSettings key={selected ? selected.id : 'account'} propertyId={shared ? null : selected?.id ?? null} userId={user.id} profileType={ownProfile} declaredType={profileType} onProfileChange={setProfileType} releaseFrom={ownPlan} onPlanChanged={refreshPlan} planVersion={planVersion} openPlans={plansOpen} onPlansShown={()=>setPlansOpen(false)} onMydata={MYDATA_ON && selected && !shared ? openMydata : undefined}/>}
    </>
  );

  return (
    <div className="app-shell">
      {/* Η ζώνη που ανακοινώνει την αλλαγή ενεργού ακινήτου. Κενή στην πρώτη
          απόδοση: μια ήσυχη ζώνη με περιεχόμενο από την αρχή διαβάζεται μαζί με
          τη σελίδα και χάνει τον λόγο ύπαρξής της. */}
      <p role="status" aria-live="polite" className="sr-only">{announce}</p>

      {/* Σκίαση πίσω από το συρόμενο μενού (μόνο κινητό/tablet).
          `aria-hidden`: είναι πέπλο, όχι χειριστήριο — δεν πρέπει να εστιάζεται
          ούτε να ανακοινώνεται. Ο δρόμος του πληκτρολογίου είναι το Escape, που
          μέχρι τώρα δεν υπήρχε καθόλου. */}
      <div aria-hidden className={`app-scrim ${sidebarOpen?'open':''}`} onClick={()=>setSidebarOpen(false)}/>
      <aside id="app-nav-sheet" ref={sheetRef} className={`app-sidebar ${sidebarOpen?'open':''}${selected ? ' has-bnav' : ''}`}
        role={sidebarOpen ? 'dialog' : undefined} aria-modal={sidebarOpen || undefined}
        aria-label={sidebarOpen ? (E ? E.bnShort.more : 'Μενού') : undefined}>
        {/* Ορατό κλείσιμο του συρταριού και του φύλλου (≤1024, globals.css). */}
        <button type="button" className="sidebar-close" onClick={()=>setSidebarOpen(false)} aria-label={E ? E.closeMenu : 'Κλείσιμο μενού'}>
          <svg aria-hidden="true" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
        {/* ΤΟ ΛΟΓΟΤΥΠΟ ΕΙΝΑΙ ΞΑΝΑ ΠΟΡΤΑ ΚΑΙ ΤΩΡΑ ΔΕΝ ΕΙΝΑΙ Η ΜΟΝΗ.
            Είχε γίνει απλό σήμα επειδή ως μοναδικός δρόμος προς την Επισκόπηση
            δεν μπορούσε να πει «είσαι ήδη εδώ»: πλοήγηση χωρίς κατάσταση. Το
            πρόβλημα το έλυσε η γραμμή «Επισκόπηση», που υπάρχει πλέον πρώτη στο
            μενού με aria-current. Το σήμα μπορεί λοιπόν να ξαναγίνει πόρτα χωρίς
            να ξαναφέρει το ελάττωμα: όποιος θέλει να ξέρει πού βρίσκεται το
            διαβάζει στη γραμμή και όποιος έμαθε από κάθε άλλη εφαρμογή ότι το
            λογότυπο γυρίζει στην αρχή, το πατά και γυρίζει.

            Το `aria-label` λέει τον προορισμό και όχι το όνομα του προϊόντος:
            ένας αναγνώστης οθόνης που ανακοινώνει «PROPERWISE, κουμπί» δεν
            πληροφορεί κανέναν για το τι θα συμβεί. */}
        <button type="button" className="sidebar-logo" aria-label={E ? E.goTo(tabName('overview')) : `Πήγαινε στην ${navLabel('overview')}`}
          onClick={()=>{ setNav('overview'); setSidebarOpen(false); }}>
          <BrandLogo size={22} />
        </button>

        {/* Κεντρικό κουμπί: μια φωτογραφία → αυτόματη καταχώρηση παντού.
            Το εικονίδιο ήταν 20 μέσα σε δικό του γυάλινο πλαίσιο 42×42, με άλλη
            ακτίνα και τρεις δικές του εσωτερικές σκιές — κουτί μέσα σε κουτί.
            Πλέον είναι 18, στη ΙΔΙΑ στήλη με κάθε άλλο εικονίδιο της μπάρας. */}
        <button
          onClick={openScan}
          className="quick-add-btn"
          disabled={!selected&&!scanNoProperty}
          title={E ? (selected ? E.scanTitle.property : scanNoProperty ? E.scanTitle.bulk : E.scanTitle.none) : selected ? 'Φωτογράφισε ή ανέβασε οποιοδήποτε έγγραφο: λογαριασμό, απόδειξη πληρωμής, μισθωτήριο, ασφαλιστήριο' : scanNoProperty ? 'Πολλά ακίνητα μαζί από το Ε9 ή την πράξη ΕΝΦΙΑ' : 'Πρόσθεσε πρώτα ένα ακίνητο'}>
          <span className="quick-add-icon" aria-hidden>
            <svg aria-hidden="true" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
          </span>
          <span className="quick-add-label">{E ? E.scanLabel : 'Σάρωση εγγράφου'}</span>
        </button>

        {/* Η ΝΟΑ ΠΡΩΤΗ ΣΤΟ «ΜΕΝΟΥ» ΤΟΥ ΤΗΛΕΦΩΝΟΥ (απόφαση ιδιοκτήτη 11/12/2026). Στο
            τηλέφωνο δεν αιωρείται κουμπί Νόας· ανοίγει από εδώ και από το ⌘K. Ορατή
            μόνο ως τα 768 (globals.css)· πάνω από εκεί υπάρχει το πλωτό κουμπί.
            Έκτη θέση στην κάτω μπάρα δεν χωρά στα 320: 53px ανά θέση και το
            «Ημερολόγιο» στα 11px θέλει περίπου 58. */}
        {selected && (
          <button type="button" className="sheet-noa" onClick={()=>{ setSidebarOpen(false); askAssistant(); }}>
            <span className="sheet-noa-orb" aria-hidden><NoaOrb size={28} /></span>
            <span className="sheet-noa-label">{E ? E.noaName : ASSISTANT_NAME}</span>
          </button>
        )}

        {/* Η ΛΙΣΤΑ ΑΚΙΝΗΤΩΝ ΕΦΥΓΕ ΑΠΟ ΕΔΩ, ΣΤΗΝ ΠΑΝΩ ΜΠΑΡΑ.
            Απέδιδε ΚΑΘΕ ακίνητο ως γραμμή 46 εικονοστοιχείων. Με το πακέτο
            «Επαγγελματίας» (15 ακίνητα) αυτό είναι 908 εικονοστοιχεία ΠΑΝΩ από
            την πρώτη γραμμή πλοήγησης: σε οθόνη 900 ο χρήστης κυλούσε για να
            βρει τις «Δαπάνες», σε 768 δεν έβλεπε καμία καρτέλα χωρίς κύλιση.
            Δηλαδή όσο πιο πολλά πλήρωνε, τόσο χειρότερα δούλευε η εφαρμογή.
            Το ύψος του μενού δεν εξαρτάται πια από το πλήθος των ακινήτων.
            Βλ. components/PropertySwitcher.tsx. */}
        <div className="sidebar-nav" style={{flex:1}}>
          {NAV_GROUPS.map((group,gi) => {
            // Χωρίς διπλότυπα: τα εργαλεία (Απογραφή/Αρχείο/Εκκρεμότητες) είναι δωρεάν
            // και στα δύο προφίλ· εμφανίζονται όμως σε ΕΝΑ σημείο ανά προφίλ — στον
            // Ιδιώτη μέσα στην Επισκόπηση, στον Επαγγελματία στην πλαϊνή μπάρα.
            // Οι Επαφές δεν αναφέρονται εδώ γιατί ΔΕΝ είναι εργαλείο του μενού:
            // αποδίδονται ως ενότητα μέσα στο Αρχείο, όπου και ανήκουν.
            // ΤΡΙΑ ΦΙΛΤΡΑ, ΤΡΕΙΣ ΔΙΑΦΟΡΕΤΙΚΕΣ ΕΡΩΤΗΣΕΙΣ:
            //   1. Θα το φτάσει ποτέ με πλάνο του προφίλ του; (αλλιώς ούτε λουκέτο)
            //   2. Έχει ήδη νόημα να το δει τώρα; (σταδιακή αποκάλυψη, συν η ενεργή
            //      καρτέλα ώστε να μη «φεύγει» κάτω από τα πόδια του)
            //   3. Τον αφορά; (κατάσταση, πλήθος ακινήτων, νομική μορφή)
            // Το τρίτο κρατά και τον ΛΟΓΟ: με «δείξε τα όλα» η καρτέλα μένει αχνή και
            // ο λόγος γίνεται tooltip, αντί να εξαφανίζεται χωρίς εξήγηση.
            const items = group.ids
              .filter(id => isTabPurchasable(effProfileType, id)
                         && (id===nav || (simple ? inBar(id) : SELF_DISCLOSING.has(id) || isTabVisible(id, disclosure))))
              .map(id => ({ id, d: decide(id) }))
              .filter(x => x.d.visible || (showAllTabsPref && x.d.applies));
            if (items.length === 0) return null;
            // ΣΤΟ ΦΥΛΛΟ ΤΟΥ ΚΙΝΗΤΟΥ ΔΕΝ ΞΑΝΑΛΕΓΕΤΑΙ Ο,ΤΙ ΕΧΕΙ Η ΚΑΤΩ ΜΠΑΡΑ: οι
            // γραμμές της κρύβονται κάτω από τα 768 (globals.css, `.in-bnav`) και
            // μαζί τους η ετικέτα, όταν η ομάδα αδειάζει ολόκληρη.
            const allInBnav = !!selected && items.every(x => bottomIds.includes(x.id));
            return (
            <div className={`${group.end ? 'sidebar-section sidebar-section-end' : 'sidebar-section'}${allInBnav ? ' in-bnav' : ''}`} key={gi}
              role={group.label ? 'group' : undefined} aria-labelledby={group.key ? `sbg-${group.key}` : undefined}>
              {group.key && <div className="sidebar-group-label" id={`sbg-${group.key}`}>{E ? E.navGroup[group.key] : group.label}</div>}
              {items.map(({ id, d }) => { const locked=!isTabAllowed(ent, id); return (
                // Η μη-σχετική καρτέλα (ορατή μόνο με «δείξε τα όλα») είναι αχνή και
                // λέει γιατί. Χωρίς λουκέτο και χωρίς έμβλημα: δεν της ζητάμε τίποτα,
                // την αφήνουμε στη θέση της για όποιον θέλει να ξέρει ότι υπάρχει.
                //
                // ΤΟ ΕΜΒΛΗΜΑ ΕΦΥΓΕ ΑΠΟ ΕΔΩ. Ηταν κόκκινος μετρητής που δεν
                // εμφανίστηκε ΠΟΤΕ: η `getBadge` απαντούσε μόνο για `inventory` και
                // `checklist` και κανένα από τα δύο δεν είναι καρτέλα του μενού.
                // Κώδικας που παραβίαζε και τον κανόνα του κόκκινου, για μια
                // περίπτωση που δεν υπήρχε.
                // ΤΟ `data-nav` ΕΙΝΑΙ ΓΙΑ ΤΟΝ ΕΛΕΓΧΟ ΚΑΙ ΓΙ' ΑΥΤΟ ΔΕΝ ΕΙΝΑΙ ΠΕΡΙΤΤΟ.
                // Το σενάριο e2e ανοίγει ΚΑΘΕ καρτέλα και βεβαιώνεται ότι κατέβηκε
                // και αποδόθηκε. Χωρίς σταθερή λαβή θα έπρεπε να πατά ελληνικές
                // ετικέτες — που αλλάζουν με τον τύπο προφίλ («Πρόγραμμα
                // Συνεργατών» αντί για «Προσκλήσεις») και με κάθε διόρθωση
                // κειμένου, δηλαδή ο έλεγχος θα έσπαγε για λόγους άσχετους με
                // αυτό που ελέγχει.
                <button key={id} data-nav={id} className={`sidebar-item ${nav===id?'active':''}${selected && bottomIds.includes(id) ? ' in-bnav' : ''}`} onClick={()=>{setNav(id);setSidebarOpen(false);}} disabled={!selected && !ACCOUNT_LEVEL.has(id)}
                  aria-current={nav===id ? 'page' : undefined}
                  style={d.visible ? undefined : { opacity: 0.45 }}
                  title={d.visible ? (locked ? (E ? E.lockedTab : 'Διαθέσιμο σε ανώτερο πακέτο') : undefined) : d.reason}>
                  <span className="sidebar-item-icon" aria-hidden>{ic(NAV_ICON[id]||'')}</span>
                  <span className="sidebar-item-label">{id==='referral' && effProfileType==='professional' ? (E ? E.partnerProgram : 'Πρόγραμμα συνεργατών') : E ? tabName(id) : NAV_LABEL[id]}</span>
                  {d.visible && locked && <LockBadge/>}
                </button>
              );})}
            </div>
          );})}

          {/* ΟΙ ΚΡΥΜΜΕΝΕΣ ΚΑΡΤΕΛΕΣ ΔΕΝ ΕΙΝΑΙ ΜΥΣΤΙΚΟ ΚΑΙ Ο ΔΙΑΚΟΠΤΗΣ ΕΧΕΙ ΔΥΟ ΚΑΤΕΥΘΥΝΣΕΙΣ.
              Το κουμπί ήταν μονόδρομος: μόλις πατιόταν, το πλήθος των κρυμμένων
              γινόταν μηδέν και το ίδιο το κουμπί ΕΞΑΦΑΝΙΖΟΤΑΝ. Το μενού έμενε
              γεμάτο για πάντα, εκτός αν ο χρήστης μάντευε ότι η αναίρεση λέγεται
              «Απλοποιημένο μενού», βρίσκεται σε άλλη καρτέλα, μέσα σε πτυσσόμενη
              ενότητα. Τώρα η επιστροφή είναι στο ίδιο σημείο με τη μετάβαση. */}
          {simple && selected && (
            // «ΠΕΡΙΣΣΟΤΕΡΑ ΕΡΓΑΛΕΙΑ» ΣΤΗ ΘΕΣΗ ΤΟΥ «ΟΛΕΣ ΟΙ ΚΑΡΤΕΛΕΣ +N». Χωρίς αριθμό:
            // στα 256 της μπάρας το «+6» έκοβε το όνομα. Το όνομα λέει ήδη τι υπάρχει.
            <button type="button" onClick={() => { setSidebarOpen(false); setToolsOpen(true); }} className="sidebar-item" data-nav="tools"
              aria-haspopup="dialog" aria-expanded={toolsOpen}>
              <span className="sidebar-item-icon" aria-hidden>{ic(TOOLS_ICON)}</span>
              <span className="sidebar-item-label">{E ? E.tools.label : TOOLS_LABEL}</span>
            </button>
          )}
          {!simple && (() => {
            // Μετρώνται μόνο όσες ΑΦΟΡΟΥΝ τον χρήστη: το «+3» δεν πρέπει να υπόσχεται
            // καρτέλες που, μόλις τις αποκαλύψει, θα του πουν ότι δεν τον αφορούν.
            const candidates = NAV_GROUPS.flatMap(g => g.ids)
              .filter(id => isTabPurchasable(effProfileType, id) && decide(id).visible
                         && id !== nav && !SELF_DISCLOSING.has(id));
            if (navShowAll) {
              // Χωρίς κρυμμένες, δεν υπάρχει τι να επαναφέρεις.
              if (hiddenTabCount(candidates, { ...disclosure, showAll: false }) === 0) return null;
              return (
                <button type="button" onClick={() => setNavShowAllPref(false)} className="sidebar-item" style={{ color: 'var(--text-tertiary)' }}
                  title={E ? E.fewerTabsTitle : 'Κρύβει ξανά όσες καρτέλες δεν χρειάζεσαι αυτή τη στιγμή. Δεν χάνεται τίποτα: επανέρχονται με ένα κλικ.'}>
                  <span className="sidebar-item-icon" aria-hidden>{ic('M4 6h16|M4 12h10|M4 18h6')}</span>
                  <span className="sidebar-item-label">{E ? E.fewerTabs : 'Λιγότερες καρτέλες'}</span>
                </button>
              );
            }
            const hidden = hiddenTabCount(candidates, disclosure);
            if (hidden === 0) return null;
            return (
              <button type="button" onClick={showAllTabs} className="sidebar-item" style={{ color: 'var(--text-tertiary)' }}
                title={E ? E.allTabsTitle : 'Η εφαρμογή δείχνει πρώτα όσα χρειάζεσαι τώρα. Οι υπόλοιπες καρτέλες εμφανίζονται μόλις αποκτήσουν νόημα, ή τώρα με ένα κλικ.'}>
                <span className="sidebar-item-icon" aria-hidden>{ic('M4 6h16|M4 12h16|M4 18h16')}</span>
                <span className="sidebar-item-label">{E ? E.allTabs : 'Όλες οι καρτέλες'}</span>
                <span className="sidebar-hidden-count">+{hidden}</span>
              </button>
            );
          })()}
        </div>
        {/* ΤΟ ΥΠΟΣΕΛΙΔΟ ΗΤΑΝ ΝΑΡΚΗ. Ολόκληρη η γραμμή του χρήστη ήταν ΕΝΑ κουμπί
            αποσύνδεσης και η μόνη ένδειξη ήταν η λέξη «Αποσύνδεση» γραμμένη
            ως υπότιτλος — δηλαδή ακριβώς εκεί όπου κάθε εφαρμογή γράφει το
            email σου. Οποιος πατούσε νομίζοντας «ο λογαριασμός μου» έβγαινε
            έξω. Η γραμμή πάει τώρα στον Λογαριασμό· η αποσύνδεση έχει δικό της
            κουμπί, με δικό της όνομα και δικό της στόχο αφής. */}
        <div className="sidebar-footer">
          <button className="user-row" onClick={()=>{setNav('settings');setSidebarOpen(false);}} title={E ? E.accountTitle : 'Λογαριασμός και ρυθμίσεις'}>
            <span className="user-avatar" aria-hidden>{userInitials}</span>
            <span className="user-name po-elide">{userLabel}</span>
          </button>
          <button className="sign-out-btn" onClick={signOut} aria-label={E ? E.signOut : 'Αποσύνδεση'} title={E ? E.signOut : 'Αποσύνδεση'}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>
          </button>
        </div>
      </aside>

      <main className="app-main">
        <header className={`app-topbar${selected ? ' has-bnav' : ''}${accountTab ? ' is-account' : ''}`}>
          {/* ΤΟ ΣΗΜΑ ΑΚΟΛΟΥΘΕΙ ΤΗΝ ΠΟΡΤΑ. Οι εκκρεμότητες Απογραφής και Λίστας
              ζουν σε καρτέλες που ανοίγουν ΜΟΝΟ από την πλαϊνή μπάρα. Κάτω από
              τα 768 η πόρτα είναι τα «Περισσότερα» της κάτω μπάρας και το
              χάμπουργκερ κρύβεται (globals.css, `.has-bnav`). */}
          {/* ΤΡΕΙΣ ΚΑΤΑΣΤΑΣΕΙΣ, ΟΧΙ ΔΥΟ: όταν η ανάγνωση της Απογραφής αποτύχει, η
              κουκκίδα μένει και το μήνυμα λέει τι δεν έγινε. */}
          <button className="nav-toggle" onClick={()=>setSidebarOpen(v=>!v)} aria-controls="app-nav-sheet" aria-expanded={sidebarOpen}
            aria-label={menuLabel}
            title={pendingUnknown ? (E ? E.pendingUnknownTitle : 'Οι εκκρεμότητες δεν ελέγχθηκαν· χρειάζεται ανανέωση της σελίδας.') : undefined}
            style={{ position: 'relative' }}>
            {(pendingCount > 0 || pendingUnknown) && <span className="bottom-nav-badge"/>}
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
          </button>
          {selected && !accountTab ? (
            <div className="topbar-main">
              {/* ═══ ΜΙΑ ΣΕΙΡΑ: ΤΟ ΑΚΙΝΗΤΟ, Η ΚΑΤΑΣΤΑΣΗ ΤΟΥ ΑΠΟ ΚΑΤΩ (10/12/2026) ═══
                  Η κατάσταση ήταν δεύτερο κουμπί και στο τηλέφωνο δεύτερη σειρά
                  της μπάρας. Τώρα είναι ο υπότιτλος του επιλογέα και το μενού της
                  (κατάσταση, επεξεργασία, διαγραφή) ζει στο ίδιο πάνελ, κάτω από
                  τα ακίνητα. Η κουκκίδα λέει ότι κάποιο ακίνητο έχει εκπρόθεσμο. */}
              <PropertySwitcher
                items={properties.map(p => ({ id: p.id, name: p.name, status: E ? E.status[readStatus(p)][0] : statusLabelOf(p), address: p.address, alert: overdueIds.has(p.id) }))}
                activeId={selected.id}
                subtitle={statusLabel}
                alertLabel={E ? E.overdueDot : 'Υπάρχουν εκπρόθεσμα'}
                onSelect={(id)=>{ const p = properties.find(x=>x.id===id); if (p) switchProperty(p); }}
                onAdd={()=>tryAddProperty()}
                footer={(close) => (
                  <>
                    {/* ═══ ΕΝΑ ΗΣΥΧΟ ΜΕΝΟΥ, ΟΧΙ ΚΑΤΑΛΟΓΟΣ ═══════════════════════
                        Μία γραμμή ανά κατάσταση, σημάδι στην τρέχουσα, μια σύντομη
                        δεύτερη γραμμή μόνο στις δύο μισθώσεις. Η διαγραφή είναι
                        ουδέτερη ώσπου να την πλησιάσεις (`.po-menu-danger`) και
                        ζητά πάντα επιβεβαίωση (useDashboard, confirmDialog). */}
                    <div className="po-menu-label" id="sw-status-head">{E ? E.statusHead : 'Κατάσταση'}</div>
                    {/* Τα βελάκια κινούνται μέσα στην ομάδα, όπως σε κάθε ομάδα επιλογών· το Tab
                        μπαίνει στην επιλεγμένη και βγαίνει από την ομάδα. */}
                    <div role="radiogroup" aria-labelledby="sw-status-head" onKeyDown={e => {
                      if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
                      const radios = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
                      const at = radios.indexOf(document.activeElement as HTMLButtonElement);
                      if (at < 0) return;
                      e.preventDefault();
                      const n = radios.length;
                      const to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (at + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + n) % n;
                      radios[to].focus();
                    }}>
                      {STATUSES.map(({ key: k, label: v, note }) => {
                        const active = readStatus(selected)===k;
                        const sub = E ? E.statusNote[k] : note;
                        return (
                          <button type="button" className="po-menu-item" key={k} role="radio" aria-checked={active} tabIndex={active ? 0 : -1} onClick={()=>{ close(); if (!active) void updateStatus(k); }}>
                            <span style={{flex:1,minWidth:0}}>
                              <span style={{display:'block'}}>{E ? E.status[k][0] : v}</span>
                              {sub && <span className="po-menu-note">{sub}</span>}
                            </span>
                            {active && <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><path d="M20 6 9 17l-5-5"/></svg>}
                          </button>
                        );
                      })}
                    </div>
                    <div className="po-menu-sep" role="separator"/>
                    <button type="button" className="po-menu-item" onClick={()=>{ close(); setEditProperty(selected); }}>
                      <svg aria-hidden="true" className="po-menu-ico" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                      {E ? E.editDetails : 'Επεξεργασία στοιχείων'}
                    </button>
                    <button type="button" className="po-menu-item po-menu-danger" onClick={()=>{ close(); void deleteProperty(); }}>
                      <svg aria-hidden="true" className="po-menu-ico" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      {E ? E.deleteProperty : 'Διαγραφή ακινήτου'}
                    </button>
                  </>
                )} />
            </div>
          ) : selected && navSafe === 'portfolio' ? (
            // ΤΟ ΧΑΡΤΟΦΥΛΑΚΙΟ ΛΕΕΙ ΤΙ ΔΕΙΧΝΕΙ (benchmark αισθητικής #19, 21/12/2026).
            // Είναι οθόνη όλων των ακινήτων· η μπάρα κρατά τη θέση του ονόματος με
            // «Όλα τα ακίνητα», ώστε ο επιλογέας να μη μοιάζει ότι διαλέγει ένα.
            <div className="topbar-main topbar-scope"><span className="topbar-switch-name">{E ? E.allProperties : 'Όλα τα ακίνητα'}</span></div>
          ) : (
            // ΧΩΡΙΣ «Κανένα ακίνητο ακόμη» (απόφαση ιδιοκτήτη 01/12/2026). Στις
            // καρτέλες του λογαριασμού το λογότυπο κρατά τη θέση του ονόματος
            // στο τηλέφωνο, όπου δεν υπάρχει πλαϊνή μπάρα να το δείξει.
            <div className="topbar-main topbar-brand"><span className="topbar-brand-mark"><BrandLogo size={20} /></span></div>
          )}
          {/* ΤΟ ΗΣΥΧΟ «N ΝΕΑ»: ό,τι ήρθε μόνο του, στη μπάρα για να φαίνεται από
              κάθε καρτέλα. Μόνο όταν υπάρχει κάτι· ποτέ αναδυόμενο. */}
          {/* ΤΟ «N ΝΕΑ» ΜΕΝΕΙ ΚΑΙ ΣΤΟΝ ΑΠΛΟ ΧΩΡΟ: ό,τι ήρθε μόνο του (email, myDATA)
              δεν έχει άλλη πόρτα. Φαίνεται μόνο όταν υπάρχει κάτι. */}
          {selected && <NewsChip userId={user.id} onNavigate={(t)=>setNav(t)} />}
          {/* Η ΝΟΑ ΕΝΑ ΠΑΤΗΜΑ ΜΑΚΡΙΑ ΚΑΙ ΣΤΟ ΤΗΛΕΦΩΝΟ (απλός χώρος). Από τα 769 πλέει
              το δικό της κουμπί· ως τα 768 στέκεται εδώ, στη θέση της αναζήτησης, που
              ζει στα «Περισσότερα εργαλεία» και στο Ctrl/⌘K. Το «N νέα» μένει δίπλα της. */}
          {selected && simple && (
            <button type="button" className="topbar-noa po-hov-fill" onClick={() => askAssistant()} aria-label={E ? E.noaName : ASSISTANT_NAME}>
              <NoaOrb size={26} />
            </button>
          )}
          {selected && !simple && (
            <button onClick={()=>setCmdkOpen(true)} className="topbar-search po-hov-fill" title={E ? E.searchTitle(kbdHint) : `Αναζήτηση και εντολές (${kbdHint})`} aria-label={E ? E.search : 'Αναζήτηση'} style={{display:'flex',alignItems:'center',gap:8,height:T.h.md,padding:'0 10px 0 12px',borderRadius: T.radius.pill,border:'1px solid var(--border-default)',color:'var(--text-secondary)',cursor:'pointer',flexShrink:0}} >
              <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
              <span className="desktop-only" style={{fontSize: 'var(--fs-xs)',fontFamily: T.font.mono,color:'var(--text-tertiary)',border:'1px solid var(--border-subtle)',borderRadius: T.radius.xs,padding:'1px 5px'}}>{kbdHint}</span>
            </button>
          )}
        </header>
        {/* ΤΟ ΠΕΔΙΟ ΑΡΧΕΙΟΥ ΤΗΣ ΣΑΡΩΣΗΣ: ένα για όλα τα κουμπιά (openScan). */}
        <input id={SCAN_PICK_ID} type="file" accept={SCAN_ACCEPT} hidden data-scan-pick aria-label={E ? E.scanLabel : 'Σάρωση εγγράφου'}
          onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { setScanSniff(true); setScanBackFile(f); setQuickAddOpen(true); } }} />

        {/* Η ΠΡΟΤΑΣΗ ΓΛΩΣΣΑΣ (φάση 9): μία φορά, σε αγγλικό περιηγητή, ποτέ αυτόματα. */}
        <AppLangOffer locale={locale} chosen={metaLocale(user.user_metadata)} />

        {!selected && loadError ? (
          <div className="app-content" style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center'}}>
            <div style={{maxWidth:460,width:'100%',textAlign:'center'}}>
              <h1 style={{fontFamily: T.font.sans,fontSize:22,fontWeight:700,color:'var(--text-primary)',margin:'0 0 10px'}}>{E ? E.loadFailed.title : 'Τα ακίνητα δεν φορτώθηκαν'}</h1>
              <p style={{fontFamily: T.font.sans,fontSize:14,color:'var(--text-secondary)',lineHeight:1.6,margin:'0 auto 20px',maxWidth:400}}>
                {E ? E.loadFailed.body : 'Τα δεδομένα είναι ασφαλή. Συνήθως φταίει η σύνδεση.'}
              </p>
              <Btn variant="primary" onClick={()=>{ if(user) fetchProperties(user.id); }}>{E ? E.loadFailed.retry : 'Νέα προσπάθεια'}</Btn>
            </div>
          </div>
        ) : !selected && ACCOUNT_LEVEL.has(nav) ? (
          // ΧΩΡΙΣ ΑΚΙΝΗΤΟ, Ο ΛΟΓΑΡΙΑΣΜΟΣ ΑΝΟΙΓΕΙ (10/12/2026). Η γραμμή του χρήστη
          // πήγαινε στον Λογαριασμό και η οθόνη έμενε η πρώτη είσοδος: ο νέος
          // χρήστης δεν μπορούσε να αλλάξει γλώσσα, πακέτο ή να σβήσει τον
          // λογαριασμό του πριν προσθέσει ακίνητο.
          <div className="app-content">{accountContent}</div>
        ) : !selected ? (
          // Η πρώτη είσοδος καλύπτει όλη την οθόνη ώσπου να κλείσει με το ×·
          // μετά κάθεται εδώ, κάτω από τη μπάρα (E9Onboard.tsx).
          <div className="app-content" style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center'}}>
            <div style={{maxWidth:640,width:'100%',textAlign:'center'}}>
              {/* Η ΚΕΝΗ ΟΘΟΝΗ ΕΙΝΑΙ ΤΟ Ε9 (απόφαση ιδιοκτήτη, 01/12/2026). Ηταν
                  χαιρετισμός και «Πρόσθεσε το πρώτο ακίνητο», που άνοιγε τον
                  οδηγό. Τώρα: ανέβασε το Ε9, πες τι κάνει το καθένα, Επισκόπηση.
                  Ο οδηγός μένει πίσω από το «Χωρίς Ε9». Ο χαιρετισμός έφυγε: η
                  οθόνη λέει μόνο τι κάνεις τώρα. */}
              <E9Onboard userId={user.id} limit={propertyLimit(ownEnt)}
                sharedFile={sharedFile}
                onUpgrade={() => setShowUpgrade(true)}
                // Το βήμα που πάτησε στην τρίτη οθόνη ανοίγει πάνω στο πρώτο ακίνητο.
                onDone={async (firstId, go) => { const list = await fetchProperties(user.id); const p = list?.find(x => x.id === firstId) ?? list?.[0]; if (p) openAdded(p, go); }}
                // Τα αιτήματα λογιστή μέσα στη ροή, για να μη μένουν κρυμμένα πίσω της.
                extra={<><TeamInvites onAccepted={() => fetchProperties(user.id)} /><AccountantInvites userId={user.id} canShare={hasFeature(ownEnt,'e2_export')} /></>} />
            </div>
          </div>
        ) : (
          <>
            {/* ΚΑΘΕ ΚΑΡΤΕΛΑ ΣΕ ΔΙΚΟ ΤΗΣ ΔΙΧΤΥ.
                Είκοσι δύο καρτέλες ζουν σε ΕΝΑ δέντρο React. Χωρίς αυτό, ένα
                σφάλμα σε οποιαδήποτε ανέβαινε ως το boundary ΟΛΗΣ της διαδρομής
                και η εφαρμογή δεν άνοιγε καθόλου: ο ιδιοκτήτης έχανε ενοίκια,
                ημερολόγιο και έγγραφα επειδή κάπου αλλού κάτι βρήκε ένα null.
                Το `key` ξαναστήνει το δίχτυ σε κάθε αλλαγή καρτέλας, ώστε ένα
                σφάλμα σε μία να μην κρατά κλειδωμένες τις υπόλοιπες. */}
            <TabBoundary name={nav} key={nav}>
            <div className="app-content">
              {/* Πέρα πέρα, με ενωτικό, σε κάθε παράγραφο της καρτέλας (26.09.2026). */}
              <Typesetter />
              <CookieConsent inline />
              {shared && !ACCOUNT_LEVEL.has(nav) && <TeamBanner team={team} tab={nav} />}
              {up && (
                // ΜΕΝΕΙ ΧΕΙΡΟΠΟΙΗΤΟ. Το γέμισμα «4px 4px 4px 0» ακουμπά το βελάκι
                // στο αριστερό όριο του κειμένου της σελίδας· το `Btn` γράφει
                // «9px 18px» και θα το έσπρωχνε δεκαοκτώ μέσα, δηλαδή το «Πίσω»
                // θα έπαυε να στοιχίζεται με τον τίτλο από κάτω του.
                <button className={back ? undefined : 'dash-up-tablet'} onClick={()=>{ if (up.history) window.history.back(); else setNav(up.tab); }} title={E ? E.back(backLabel) : `Πίσω: ${backLabel}`} aria-label={E ? E.back(backLabel) : `Πίσω: ${backLabel}`}
                  style={{display:'inline-flex',alignItems:'center',gap:6,marginBottom:14,padding:'4px 4px 4px 0',border:'none',background:'transparent',color:'var(--text-tertiary)',fontFamily: T.font.sans,fontSize: 'var(--fs-base)',fontWeight:600,cursor:'pointer'}}
                  onMouseEnter={e=>e.currentTarget.style.color='var(--text-primary)'} onMouseLeave={e=>e.currentTarget.style.color='var(--text-tertiary)'}>
                  <svg aria-hidden="true" width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
                  {backLabel}
                </button>
              )}
              {hidesMoney(team, navSafe) ? <>{navSafe === 'overview' && <TeamInvites onAccepted={() => fetchProperties(user.id)} />}<TeamNoMoney onOpenFile={() => setNav('documents')} /></> : <>
              {/* ΤΟ ΚΛΕΙΔΩΜΑ ΑΚΟΛΟΥΘΕΙ ΤΟΝ ΠΙΝΑΚΑ ΤΟΥ /paketa. Επαγγελματίας: η
                  συγκεντρωτική εικόνα. Ιδιοκτήτης+: η σύγκριση ακινήτων, που ο
                  πίνακας του δίνει, όποια κι αν είναι η κατάσταση του επιλεγμένου.
                  Κάτω από αυτό: λουκέτο στη σύγκριση, με το πακέτο που την ανοίγει. */}
              {navSafe==='portfolio' && (hasFeature(ent,'portfolio')
                ? <PortfolioTab properties={scoped} userId={ownerId} onOwnersChanged={()=>fetchProperties(user.id)} onSelectProperty={(id)=>{ const p=properties.find(x=>x.id===id); if(p){ setSelected(p); setNav('overview'); } }} onChangeStatus={(id, k)=>updateStatus(k, id)}/>
                : isTabAllowed(ent,'comparison')
                  ? <div>
                      <SecHdr label={E ? E.compare.title : 'Σύγκριση ακινήτων'}/>
                      {canCompare(scoped)
                        ? <TabComparison properties={scoped} userId={ownerId} onNavigate={(t)=>setNav(t)} profileType={effProfileType} legalForm={taxForm}/>
                        : <p style={{fontSize:'var(--fs-note)',color:'var(--text-secondary)',fontFamily:T.font.sans,lineHeight:1.55}}>{E ? E.compare.none : 'Η σύγκριση θέλει δύο ακίνητα ίδιου τύπου. Βάζει δίπλα-δίπλα ακίνητα ίδιας αγοράς.'}</p>}
                      {/* Η ΠΡΟΣΚΛΗΣΗ ΜΟΝΟ ΣΕ ΟΠΟΙΟΝ ΜΠΟΡΕΙ ΝΑ ΤΗ ΔΕΧΤΕΙ. Ο ιδιώτης
                          δεν αγοράζει το πακέτο της συγκεντρωτικής εικόνας με
                          κανένα πλάνο του προφίλ του· γι' αυτόν η γραμμή ήταν
                          υπόσχεση χωρίς δρόμο. */}
                      {planAtLeast(paidPlanForProfile(effProfileType), requiredPlanForFeature('portfolio')) && (
                        <p style={{marginTop:T.sp.section,fontSize:'var(--fs-xs)',color:'var(--text-tertiary)',fontFamily:T.font.sans,lineHeight:1.55}}>{E ? E.compare.portfolioIn(E.planName(requiredPlanForFeature('portfolio'))) : `Η συγκεντρωτική εικόνα, με έσοδα και εκκρεμότητες όλων των ακινήτων σε μία λίστα, είναι στο πακέτο ${PLANS[requiredPlanForFeature('portfolio')].name}.`}</p>
                      )}
                    </div>
                  : <FeatureLock title={E ? E.compare.lockTitle : 'Σύγκριση ακινήτων δίπλα-δίπλα'} benefit={lockBenefit} requiredPlan="owner" currentPlan={effPlan} onManage={()=>setNav('settings')} />)}
              {/* ═══ Ο ΠΙΝΑΚΑΣ ΤΗΣ ΔΟΚΙΜΗΣ, ΚΑΤΩ ΑΠΟ ΤΟ ΚΕΝΤΡΙΚΟ ΠΟΣΟ ═══════════
                  Η κατάστασή του ζει ΕΔΩ, γιατί είναι πλαίσιο του λογαριασμού
                  (τα βήματά του μετρούν ό,τι έχει ο ΧΡΗΣΤΗΣ). Η Επισκόπηση τον
                  δέχεται έτοιμο ως `startSlot` και τον βάζει κάτω από το ποσό
                  της κορυφής (13/11/2026: πάνω από όλα έκρυβε στο τηλέφωνο τον
                  φόρο του νέου χρήστη). */}
              {/* ═══ ΤΟ `key` ΕΙΝΑΙ Ο ΔΙΑΚΟΠΤΗΣ ΤΗΣ ΚΟΥΡΣΑΣ ═══════════════════════
                  ΤΟ ΣΦΑΛΜΑ: αλλάζεις ακίνητο ενώ φορτώνει το προηγούμενο. Η
                  `load` δεν έχει ακύρωση και το component ΔΕΝ ξαναστηνόταν —
                  άρα οι δεκατρείς παράλληλες ερωτήσεις του παλιού ακινήτου
                  γύριζαν αργότερα και έγραφαν πάνω στις καινούργιες. Ο χρήστης
                  έβλεπε το όνομα, τη διεύθυνση και την κατάσταση του ακινήτου Β
                  με τις δαπάνες, τους λογαριασμούς, τον μισθωτή και τον
                  ΕΚΤΙΜΩΜΕΝΟ ΦΟΡΟ του ακινήτου Α. Χωρίς σφάλμα, χωρίς σπίνερ
                  και απολύτως πειστικά.

                  Με `key`, η αλλαγή ακινήτου δεν είναι ενημέρωση· είναι νέος
                  πίνακας. Ό,τι επιστρέψει από την προηγούμενη φόρτωση γράφει σε
                  component που δεν υπάρχει πια και η React το αγνοεί. Το ίδιο
                  ισχύει για κάθε καρτέλα που φορτώνει δικά της δεδομένα. */}
              {navSafe==='overview'  && <OverviewTab key={selected.id} prop={selected}
                startSlot={shared ? <TeamInvites onAccepted={() => fetchProperties(user.id)} /> : <><TeamInvites onAccepted={() => fetchProperties(user.id)} /><AccountantInvites userId={user.id} canShare={hasFeature(ownEnt,'e2_export')} /><StartPanel state={startState} collapsed={startCollapsed} onToggle={toggleStartPanel}
                  onNavigate={(t)=> t==='scan' ? openScan() : t==='add' ? tryAddProperty() : t==='edit-basics' ? (setEditFocus('basics'), setEditProperty(selected)) : t==='tenant-new' ? openNewTenant() : t==='calendar-link' ? (setNav('calendar'), setCalFocus(f => ({ link: true, n: (f?.n ?? 0) + 1 }))) : setNav(t)}
                  onPreview={()=>setShowPreview(true)} /></>} agendaExclude={agendaCoveredByStart(startState)} properties={scoped} userId={ownerId} onNavigate={(t)=> t==='scan' ? openScan() : t==='edit' ? setEditProperty(selected) : t==='edit-rent' ? (setEditFocus('rent'), setEditProperty(selected)) : t==='edit-enfia' ? (setEditFocus('enfia'), setEditProperty(selected)) : t==='mydata' ? openMydata() : t==='tenant-new' ? openNewTenant() : setNav(t)} tabVisible={navVisible} profileType={effProfileType} legalForm={taxForm} simple={simple}
                onOpenProperty={(id,t)=>{ const p=properties.find(x=>x.id===id); if(p){ setSelected(p); setNav(t); } }}
                onEditProperty={(id)=>{ const p=properties.find(x=>x.id===id); if(p){ setEditFocus('owner_afm'); setEditProperty(p); } }} channelSlot={channelSlot}/>}
              {nav==='finances'  && <TabFinances key={selected.id} propertyId={selected.id} userId={ownerId} propertyName={selected.name} properties={financeProperties} profileType={effProfileType} legalForm={taxForm} onScan={openScan} onNewExpense={()=>setManualExpense(n=>n+1)} openAddNonce={manualExpense} handledAddNonce={handledExpense} onAddHandled={setHandledExpense} mydataNonce={mydataNonce} handledMydataNonce={handledMydata} onMydataHandled={setHandledMydata} />}
              {nav==='calendar'  && <Fragment key={calFocus ? `${calFocus.date ?? 'link'}:${calFocus.n}` : 'cal'}><TabCalendar key={selected.id} focusDate={calFocus?.date} linkPhone={calFocus?.link} propertyId={selected.id} userId={ownerId} openTasks={checklistAlerts} onOpenTasks={()=>setNav('checklist')} channelSlot={isShortTerm(selected) ? channelSlot : null}/></Fragment>}
              {/* ═══ Η ΒΡΑΧΥΧΡΟΝΙΑ ΣΤΕΚΕΤΑΙ ΜΟΝΗ ΤΗΣ ═══════════════════════════
                  Ζούσε μέσα στην καρτέλα «Πελάτης», που απαιτεί πακέτο
                  Επαγγελματία. Ο ιδιώτης με ακίνητο σε Airbnb δεν έφτανε ΠΟΤΕ
                  στη δυναμική τιμή ούτε στο «τι μου μένει» — τα δύο εργαλεία που
                  τον αφορούν περισσότερο από κάθε άλλο. Το πελατολόγιο μένει
                  επαγγελματικό εργαλείο· η βραχυχρόνια μίσθωση δεν είναι. */}
              {navSafe==='pricing'   && (<>
                <AmaStrip userId={ownerId} propertyId={selected.id}/>
                <TabPricing key={selected.id} propertyId={selected.id} userId={ownerId} propertyName={selected.name} propertyRent={(selected.target_rent??undefined)} propertySqm={selected.sqm??undefined} profileType={effProfileType} legalForm={taxForm} onNavigate={(t)=>setNav(t)}/>
              </>)}
              {/* Η ΚΕΦΑΛΙΔΑ ΤΗΣ ΑΞΙΟΠΟΙΗΣΗΣ ΕΦΥΓΕ ΑΠΟ ΕΔΩ. Γραφόταν δύο φορές:
                  εδώ ως «ΑΞΙΟΠΟΙΗΣΗ ΑΚΙΝΗΤΟΥ / Κενό· πώς θα μισθωθεί…» και
                  αμέσως μετά μέσα στην καρτέλα ως «ΚΕΝΟ · Όνομα» πάνω από τον
                  δικό της τίτλο. Η κατάσταση εμφανιζόταν δύο φορές σε εξήντα
                  εικονοστοιχεία και ο υπότιτλος του PLAN_SUB έλεγε ό,τι λέει
                  ήδη ο τίτλος της καρτέλας με καλύτερα λόγια. Η επικεφαλίδα ζει
                  μέσα στο component, όπως σε κάθε άλλη καρτέλα. */}
              {navSafe==='plan'      && <TabPlan key={selected.id} propertyId={selected.id} userId={ownerId} status={readStatus(selected)} property={selected} onEdit={shared ? undefined : focus=>{ setEditFocus(focus); setEditProperty(selected); }}/>}
              {navSafe==='tenant'    && <TabTenant key={selected.id} peaExpiry={selected.pea_expiry ?? null} onEditBasics={()=>{ setEditFocus('basics'); setEditProperty(selected); }} openNew={fullTenant} onNewOpened={()=>setFullTenant(null)} propertyId={selected.id} userId={ownerId} plan={effPlan} profileType={effProfileType} legalForm={taxForm} onStartHandover={(tenantName,tenantPhone,type)=>{ setHandoverIntent({tenantName,tenantPhone,type}); setNav('inventory'); }}/>}
              {/* ═══ ΑΠΟΔΟΣΗ — ΜΙΑ ΚΑΡΤΕΛΑ ΓΙΑ ΜΙΑ ΕΡΩΤΗΣΗ ═══════════════════════
                  Τρεις καρτέλες απαντούσαν στο ίδιο πράγμα από τρεις μεριές:
                  «Αποδόσεις» (πόσο αποδίδει ΑΥΤΟ), «Σύγκριση» (πόσο αποδίδει σε
                  σχέση με τα άλλα), «Σχέδιο» (τι να το κάνω). Ο ιδιοκτήτης δεν
                  σκέφτεται σε τρεις καρτέλες — σκέφτεται «αξίζει;».
                  Τώρα μία, με ενότητες που εμφανίζονται ΜΟΝΟ όταν έχουν νόημα:
                  το Σχέδιο μόνο σε κενό/προς πώληση/ανακαίνιση/νομική εκκρεμότητα,
                  η Σύγκριση μόνο με δεύτερο ακίνητο. Καμία υποκαρτέλα. */}
              {navSafe==='roi' && (
                <>
                  <TabRentROI key={selected.id} propertyId={selected.id} userId={ownerId} propertyValue={selected.value??undefined} profileType={effProfileType} legalForm={taxForm} plan={effPlan}/>
                  {/* ═══ ΤΟ «ΣΧΕΔΙΟ» ΗΤΑΝ ΕΔΩ ΚΑΙ ΔΕΝ ΤΟ ΕΒΛΕΠΕ ΚΑΝΕΙΣ ═══════════
                      Αποδιδόταν μέσα στην Απόδοση, με συνθήκη τις τέσσερις
                      καταστάσεις κενό / προς πώληση / ανακαίνιση / αμφισβητούμενο.
                      Μόνο που η Απόδοση φαίνεται ΑΚΡΙΒΩΣ στις δύο άλλες
                      καταστάσεις — μακροχρόνια και βραχυχρόνια — γιατί χωρίς
                      έσοδο δεν υπάρχει απόδοση να μετρηθεί. Οι δύο συνθήκες ήταν
                      αλληλοαποκλειόμενες: το Σχέδιο δεν εμφανίστηκε ποτέ σε
                      κανέναν χρήστη. Τετρακόσιες εβδομήντα οκτώ γραμμές
                      συμβουλευτικής, γραμμένες και απρόσιτες.

                      Τώρα στέκει μόνο του στο μενού, ακριβώς εκεί που λείπει. */}
                  {/* ΔΥΟ ΚΑΝΟΝΕΣ ΓΙΑ ΕΝΑ ΕΡΩΤΗΜΑ. Εδώ αρκούσε «πάνω από ένα
                      ακίνητο», ενώ η ίδια η εφαρμογή ορίζει τη σύγκριση ως δύο
                      ακίνητα ΙΔΙΟΥ ΤΥΠΟΥ (canCompare). Με διαμέρισμα και θέση
                      στάθμευσης, η οθόνη τύπωνε τίτλο και υπότιτλο «2 ακίνητα
                      δίπλα-δίπλα» και από κάτω η ίδια η σύγκριση απαντούσε
                      «δεν υπάρχουν δύο ακίνητα ίδιου τύπου». */}
                  {canCompare(scoped) && (
                    <div style={{marginTop:T.sp.section}}>
                      <SecHdr label={E ? E.vsOtherProperties : 'Σε σχέση με τα υπόλοιπα ακίνητα'}/>
                      {isTabAllowed(ent,'comparison')
                        ? <TabComparison properties={scoped} userId={ownerId} onNavigate={(t)=>setNav(t)} profileType={effProfileType} legalForm={taxForm}/>
                        : <FeatureLock title={E ? E.compare.lockTitle : 'Σύγκριση ακινήτων δίπλα-δίπλα'} benefit={lockBenefit} requiredPlan="owner" currentPlan={effPlan} onManage={()=>setNav('settings')} />}
                    </div>
                  )}
                </>
              )}
              {nav==='loan'      && <TabLoan key={selected.id} propertyId={selected.id} userId={ownerId} propertyValue={selected.value??undefined} propertySqm={selected.sqm??undefined} propertyYearBuilt={selected.year_built??undefined} profileType={effProfileType} plan={effPlan}/>}
              {nav==='accounting'&& <TabAccounting key={selected.id} reloadKey={propertyEdits} propertyId={selected.id} userId={ownerId} profileType={effProfileType} legalForm={taxForm} plan={effPlan} status={readStatus(selected)} onNavigate={(t)=>setNav(t)} onAddExpense={()=>{ setNav('finances'); setManualExpense(n=>n+1); }} onEditProperty={(id)=>{ const p=properties.find(x=>x.id===id); if(p){ setEditFocus('owner_afm'); setEditProperty(p); } }} onOpenProperty={(id,t)=>{ const p=properties.find(x=>x.id===id); if(p){ setSelected(p); setNav(t); } }}/>}
              </>}
              {navSafe==='inventory' && <TabInventory key={selected.id} propertyId={selected.id} userId={ownerId} profileType={effProfileType} handoverIntent={handoverIntent} onIntentConsumed={()=>setHandoverIntent(null)} properties={scoped}/>}
              {nav==='checklist' && <TabChecklist key={selected.id} propertyId={selected.id} userId={ownerId} profileType={effProfileType} property={selected}/>}
              {/* Ο ΕΛΕΓΧΟΣ ΤΟΥ ΑΜΑ ΕΙΝΑΙ ΕΞΩ ΑΠΟ ΤΟ FeatureLock, ΣΚΟΠΙΜΑ.
                  Ο ΑΜΑ που λείπει ή δεν αναγράφεται στην αγγελία κλείνει την
                  καταχώρηση — 12.145 στάλθηκαν για απενεργοποίηση το 2025. Κανείς
                  δεν πληρώνει συνδρομή για να μάθει ότι έχει πρόβλημα. Το CRM από
                  κάτω κλειδώνει· η προειδοποίηση ποτέ. */}
              {navSafe==='clients'   && (
                <>
                  <AmaStrip userId={ownerId} propertyId={selected.id}/>
                  {isTabAllowed(ent,'clients')
                    ? <TabClients userId={ownerId} openPropertyId={selected.id} connectPropertyId={connectFor} onConnectConsumed={()=>setConnectFor(null)} onSelectProperty={(id)=>{ const p=properties.find(x=>x.id===id); if(p){ setSelected(p); setNav('overview'); } }}/>
                    : <FeatureLock title={E ? E.clientsLock.title(tabName('clients')) : `${navLabel('clients')} και υποψήφιοι`} benefit={E ? E.clientsLock.benefit(E.planName('agency')) : `Επισκέπτες, ιστορικό διαμονών και υποψήφιοι σε ένα σημείο. Ξεκλειδώνει με το πακέτο ${PLANS.agency.name}.`} requiredPlan="agency" currentPlan={effPlan} onManage={()=>setNav('settings')} />}
                  {/* Η δυναμική τιμή ανά νύχτα αφορά ΜΟΝΟ βραχυχρόνια — δηλαδή
                      ακριβώς τους επισκέπτες αυτής της καρτέλας. Ως χωριστή
                      καρτέλα ήταν ένας προορισμός που κανείς δεν σκεφτόταν να
                      επισκεφθεί όταν όριζε τιμή. */}
                </>
              )}
              {/* Πάροχοι, τεχνικοί, τράπεζες: είναι στοιχεία ΤΟΥ ΑΚΙΝΗΤΟΥ, όπως
                  τα έγγραφά του. Δύο καρτέλες για «πού βρίσκω αυτό που χρειάζομαι
                  για το ακίνητο» ήταν μία παραπάνω. */}
              {/* ΤΟ «contacts» ΔΕΝ ΕΙΧΕ ΟΘΟΝΗ ΚΑΙ Ο ΒΟΗΘΟΣ ΕΣΤΕΛΝΕ ΕΚΕΙ.
                  Μετά την ενοποίηση, οι Επαφές ζουν ΜΕΣΑ στο Αρχείο. Κανένας
                  κλάδος όμως δεν απέδιδε τίποτα για nav==='contacts': η Νόα
                  έγραφε [[go:contacts]] σε τέσσερις απαντήσεις, ο χρήστης
                  πατούσε και έβλεπε ΜΟΝΟ το κουμπί «Πίσω» πάνω από κενή οθόνη.
                  Ο κωδικός μένει ζωντανός —τον ξέρει το NAV_LABELS και τον
                  στέλνει ο βοηθός— και οδηγεί εκεί που όντως είναι οι επαφές. */}
              {(nav==='documents' || nav==='contacts') && (
                <>
                  <TabDocuments key={selected.id} propertyId={selected.id} userId={ownerId}/>
                  {/* Η επικεφαλίδα ζει ΜΕΣΑ στο component, μαζί με τις ενέργειές
                      της. Εδώ γραφόταν δεύτερη φορά και από κάτω το ίδιο το
                      component τύπωνε τίτλο σελίδας με υπότιτλο που έλεγε την
                      ίδια πρόταση με άλλες λέξεις. */}
                  <div style={{marginTop:T.sp.section}}>
                    <TabContacts key={selected.id} propertyId={selected.id} userId={ownerId} embedded profileType={effProfileType} properties={scoped}/>
                  </div>
                  {/* ΤΑ ΠΡΑΓΜΑΤΑ ΤΟΥ ΑΚΙΝΗΤΟΥ, ΜΑΖΙ ΜΕ ΤΑ ΧΑΡΤΙΑ ΚΑΙ ΤΟΥΣ
                      ΑΝΘΡΩΠΟΥΣ ΤΟΥ. Ο εξοπλισμός ήταν «εργαλείο» στην πλαϊνή
                      μπάρα, δίπλα στο Αρχείο, κάτω από ένα όνομα ομάδας που δεν
                      έλεγε τίποτα για κανένα από τα δύο. Εδώ είναι μία γραμμή
                      που οδηγεί στην πλήρη σελίδα, όχι δεύτερο αντίγραφό της. */}
                  {/* Ο ΣΥΝΔΕΣΜΟΣ ΕΜΦΑΝΙΖΟΤΑΝ ΧΩΡΙΣ ΚΑΜΙΑ ΣΥΝΘΗΚΗ.
                      Η καρτέλα του όμως φαίνεται μόνο σε μίσθωση: σε ιδιοχρησία,
                      κενό, ανακαίνιση, προς πώληση ή αμφισβητούμενο, ο χρήστης
                      διάβαζε τίτλο ενότητας και κάρτα «Άνοιγμα απογραφής» και
                      το πάτημα τον γύριζε σιωπηλά στην Επισκόπηση. Πέντε από τις
                      επτά καταστάσεις. Ίδιος κανόνας με το μενού, ένα σημείο. */}
                  {navVisible('inventory') && (
                  <div style={{marginTop:T.sp.section}}>
                    {/* Χωρίς υπότιτλο (21/12/2026): έλεγε ό,τι λέει η γραμμή από κάτω. */}
                    <SecHdr label={tabName('inventory')}/>
                    <button onClick={()=>setNav('inventory')}
                      style={{display:'flex',alignItems:'center',gap:12,width:'100%',textAlign:'left',padding:'14px 16px',borderRadius: T.radius.popup,border:'1px solid var(--border-subtle)',background:'var(--bg-elevated)',cursor:'pointer',fontFamily:'inherit'}}>
                      <div style={{minWidth:0,flex:1}}>
                        <p style={{fontSize:14,fontWeight:500,color:'var(--text-primary)',marginBottom:2}}>{E ? E.inventoryLink.open : 'Άνοιγμα απογραφής'}</p>
                        <p style={{fontSize: 'var(--fs-note)',color:'var(--text-tertiary)',lineHeight:1.5}}>{E ? E.inventoryLink.body : 'Ό,τι υπάρχει μέσα στο ακίνητο, με την αξία του, την εγγύησή του και το πρωτόκολλο παράδοσης.'}</p>
                      </div>
                      <svg aria-hidden="true" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><path d="M9 18l6-6-6-6"/></svg>
                    </button>
                  </div>
                  )}
                </>
              )}
              {accountContent}
            </div>
            </TabBoundary>
          </>
        )}
      </main>

      {/* Κάτω μπάρα πλοήγησης, μόνο σε κινητό (≤768px, μέσω CSS· shell/BottomNav.tsx) */}
      {selected && (
        <BottomNav ids={bottomIds} nav={navSafe} label={E ? E.mainNav : 'Κύρια πλοήγηση'} tabName={tabName}
          onNav={(id)=>{ setSidebarOpen(false); setNav(id); }} onScan={openScan} onMore={()=>setSidebarOpen(v=>!v)}
          scanLabel={E ? E.scanShort : 'Σάρωση'} moreLabel={E ? E.more : 'Περισσότερα'}
          moreTitle={E ? E.moreTitle(menuLabel) : menuLabel.replace(/^Μενού/, 'Περισσότερα')}
          moreBadge={pendingCount > 0 || pendingUnknown} moreOpen={sidebarOpen}
          short={E ? E.bnShort : BOTTOM_SHORT} />
      )}

      {/* Η μηνιαία παρότρυνση για γνώμη δεν αιωρείται πια εδώ πάνω από το
          περιεχόμενο· αποδίδεται στη ροή, στο τέλος της Επισκόπησης (02.10.2026). */}
      <UpdateWatcher/>

      {/* Βοηθός ακινήτου, ορατός σε ΚΑΘΕ καρτέλα, πλωτό κουμπί κάτω δεξιά */}
      {selected&&user&&(
        <PropertyAssistant
          propertyId={selected.id} userId={ownerId}
          propContext={{
            name: selected.name,
            propType: propertyTypeLabel(selected.prop_type)||undefined,
            address: selected.address||undefined, value: selected.value||undefined,
            objValue: selected.obj_value!=null ? Number(selected.obj_value) : undefined,
            sqm: selected.sqm||undefined, status: statusLabelOf(selected),
            targetRent: selected.target_rent||undefined,
            statusKey: readStatus(selected),
            enfia: selected.enfia!=null ? Number(selected.enfia) : undefined,
            yearBuilt: selected.year_built||undefined, floor: selected.floor??undefined,
            ownership: selected.ownership!=null ? Number(selected.ownership) : undefined,
            postalCode: selected.postal_code||undefined,
            strBusiness: isShortTerm(selected) && strBusinessFor({ props: scoped, propertyId: selected.id, ownerClientIds: taxpayerScope(effProfileType, null), year: Number(athensToday().slice(0, 4)), individual: selected.client_id ? undefined : isIndividualTaxpayer(effProfileType, taxForm) }),
          }}
          allProperties={scoped.map(p=>({
            name: p.name, propType: propertyTypeLabel(p.prop_type)||undefined,
            value: p.value||undefined, targetRent: p.target_rent||undefined,
            sqm: p.sqm||undefined, status: statusLabelOf(p),
          }))}
          // Ο ΒΟΗΘΟΣ ΔΕΝ ΠΑΡΑΚΑΜΠΤΕΙ ΤΗΝ ΟΡΑΤΟΤΗΤΑ.
          // Το parseAction επικυρώνει το [[go:x]] μόνο απέναντι στον στατικό
          // NAV_MAP — τον κατάλογο ΟΛΩΝ των καρτελών. Χωρίς αυτόν τον έλεγχο, η
          // Νόα μπορούσε να στείλει τον ιδιοκτήτη ενός ιδιοκατοικούμενου
          // ακινήτου στην «Τιμολόγηση», δηλαδή σε οθόνη που η ίδια η εφαρμογή
          // έχει κρίνει ότι δεν τον αφορά.
          onNavigate={(tab)=>{ if (navVisible(tab)) setNav(tab); }}
          canNavigate={navVisible}
          // Κρίνει το ενεργό πακέτο. Από 14.12.2026 και ο δωρεάν «Ιδιοκτήτης»
          // έχει τη Νόα (FREE_QUESTIONS_PER_MONTH)· το κλείδωμα μένει για πακέτο με μηδέν.
          assistantLocked={!hasAssistant(ownPlan)}
          planBrief={planBriefing(ownPlan, plan, trial.active ? trial.daysLeft : undefined, activeComp(ownEnt)?.plan ?? null)}
          onScan={openScan}
        />
      )}

      {/* Η ΝΟΑ ΠΕΡΙΜΕΝΕΙ ΤΟ ΠΡΩΤΟ ΑΚΙΝΗΤΟ (απόφαση ιδιοκτήτη 01/12/2026). Πριν
          από αυτό η κενή οθόνη ήταν «Πρόσθεσε το πρώτο ακίνητο» και η Νόα
          στεκόταν δίπλα της για όσους δεν ξεκινούσαν. Τώρα η κενή οθόνη είναι η
          πρώτη είσοδος από το Ε9 (E9Onboard.tsx), με το κουμπί της στη ζώνη του
          αντίχειρα: η φούσκα της Νόας θα καθόταν πάνω του. Εμφανίζεται μόλις
          υπάρξει ακίνητο, στο μπλοκ από πάνω. */}

      {simple && (
        <ToolsSheet open={toolsOpen} onClose={() => setToolsOpen(false)} tools={toolRows} kbdHint={kbdHint}
          onOpen={(id) => { setToolsOpen(false); setNav(id); }}
          onPin={setPinned}
          showAll={navShowAll} onShowAll={setNavShowAllPref}
          onSearch={() => { setToolsOpen(false); setCmdkOpen(true); }} />
      )}

      <CommandPalette open={cmdkOpen} onClose={()=>setCmdkOpen(false)} items={cmdItems} load={loadCmdEntities}
        loadKey={`${shellNonce}|${ownerId}|${propsSig}`} propertyName={propName}
        order={cmdOrder} emptyGroups={[G.actions]}
        onTarget={(t)=>{ if (t.date) { const date = t.date; setCalFocus(c => ({ date, n: (c?.n ?? 0) + 1 })); } goProp(t.propertyId, t.tab); }} />

      {/* Η ΣΑΡΩΣΗ ΗΤΑΝ ΤΟ ΤΕΛΕΥΤΑΙΟ ΧΕΙΡΟΓΡΑΦΟ ΠΑΡΑΘΥΡΟ ΤΗΣ ΣΕΛΙΔΑΣ.
          Είχε ωμό `rgba(0,0,0,0.32)` για φόντο — πιο ανοιχτό από το T.scrim
          (0,55) που φοράει κάθε άλλο παράθυρο, οπότε η ΠΙΟ κεντρική ενέργεια
          της εφαρμογής σκοτείνιαζε λιγότερο από μια επιβεβαίωση διαγραφής.
          Ακτίνα 14 αντί 18, δικό του «×» σε κύκλο 34 εικονοστοιχείων, καμία
          αντίδραση στο Escape, καμία επιστροφή εστίασης και καμία κλειδαριά
          κύλισης: το φόντο κυλούσε πίσω από τον σαρωτή. */}
      {/* ΧΩΡΙΣ ΥΠΟΤΙΤΛΟ, ΓΙΑΤΙ ΤΟΝ ΕΧΕΙ ΗΔΗ ΤΟ ΠΕΡΙΕΧΟΜΕΝΟ. Το ίδιο το
          DocumentScan ανοίγει με «Πρόσθεσε ένα έγγραφο» και από κάτω τη γραμμή
          «Φωτογράφισε ή ανέβασε οτιδήποτε…». Ο υπότιτλος του παραθύρου έλεγε τα
          ίδια με άλλες λέξεις, δηλαδή δύο τίτλοι και δύο υπότιτλοι στη σειρά —
          και έμεναν και πάνω από την οθόνη επιτυχίας («Καταχωρήθηκε»), όπου δεν
          σαρώνει πια τίποτα. Ο τίτλος μένει: είναι το όνομα του παραθύρου δίπλα
          στο «×» και το μόνο που ακούει ο αναγνώστης οθόνης — το χειρόγραφο
          παράθυρο δεν είχε κανένα. */}
      {/* ΚΑΙ ΧΩΡΙΣ ΑΚΙΝΗΤΟ, ΜΕ ΜΟΝΟ ΤΗ ΜΑΖΙΚΗ (12/11/2026). Ηταν `quickAddOpen&&user&&selected`:
          ο άδειος λογαριασμός δεν είχε σάρωση, ενώ το Ε9 ή η πράξη ΕΝΦΙΑ είναι
          ακριβώς ο τρόπος να φτιάξει τα ακίνητά του. Ανοίγει μόνο ΑΦΟΥ φορτώσει
          η λίστα και βγει μετρημένα άδεια (`scanNoProperty`): στη φόρτωση το
          `selected` είναι ακόμη κενό και το DocumentScan κρατά το ακίνητο από το
          πρώτο του άνοιγμα. */}
      <Modal open={!!(quickAddOpen&&user&&(selected||scanNoProperty))} onClose={requestCloseQuickAdd} size="lg"
        title={E ? E.scanModal : 'Σάρωση εγγράφου'}>
        {/* ΤΟ ΚΛΕΙΔΙ ΔΕΝ ΑΛΛΑΖΕΙ ΜΕ ΤΟ ΑΚΙΝΗΤΟ (έλεγχος PR 547). Ηταν `selected?.id`:
            κάθε αλλαγή του επιλεγμένου ακινήτου όσο το παράθυρο ήταν ανοιχτό (π.χ.
            η επαναφόρτωση μετά από καταχώρηση) ξαναέστηνε τη σάρωση και έσβηνε τον
            έλεγχο που ήταν στη μέση. Το ακίνητο της σάρωσης το κρατά το ίδιο το
            DocumentScan (`targetId`). Ξαναστήνεται μόνο στο πέρασμα από «χωρίς
            ακίνητο» σε «με ακίνητο», όπου υπάρχει μόνο η πρώτη οθόνη. */}
        {user&&(selected||scanNoProperty)&&<DocumentScan key={selected ? 'property' : 'none'} propertyId={selected?.id ?? null} initialFile={scanBackFile ?? undefined} initialSniff={scanSniff} userId={user.id} properties={ownProperties} onBusyChange={setScanBusy} onDirtyChange={setScanDirty}
          onManual={()=>{ closeQuickAdd(); setNav('finances'); setManualExpense(n=>n+1); }}
          onOpenAccounting={()=>{ closeQuickAdd(); setNav('accounting'); }} onClose={closeQuickAdd}
          onBulkImport={(file, fromScan)=>{ closeQuickAdd(); setScanBackFile(null); openMyaade(file, fromScan ?? null); }}
          onSaved={async()=>{ setShellNonce(n => n + 1); await fetchProperties(user.id);}}/>}
      </Modal>

      {/* ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΔΕΝ ΓΡΑΦΕΙ ΤΙΠΟΤΑ. Ήταν ακίνητο μέσα στον λογαριασμό, με
          κουμπί καθαρισμού που έψαχνε λάθος όνομα και δεν εμφανιζόταν ποτέ. */}
      <DemoPreview open={showPreview} onClose={()=>setShowPreview(false)}
        onAddProperty={()=>{ setShowPreview(false); tryAddProperty(); }} />
      {/* Ο ΟΔΗΓΟΣ ΑΝΟΙΓΕΙ ΜΕ ΟΣΑ ΕΓΡΑΨΕ Ο ΕΠΙΣΚΕΠΤΗΣ ΣΤΟΝ ΥΠΟΛΟΓΙΣΤΗ ΕΝΦΙΑ.
          Τετραγωνικά, ποσοστό, όροφος (όπου η αντιστοίχιση είναι μία) και
          βοηθητικοί χώροι. Η εκτίμηση γράφεται στις ρυθμίσεις ΕΝΦΙΑ του νέου
          ακινήτου ΠΡΙΝ το επιλέξει η λίστα, ώστε η Επισκόπηση να ανοίξει με το
          ίδιο ποσό (useDashboard, commitEnfiaCarry). */}
      {/* ΤΟ ΕΠΟΜΕΝΟ ΑΚΙΝΗΤΟ ΣΤΗΝ ΟΘΟΝΗ ΤΟΥ ΠΡΩΤΟΥ (01/01/2027). Ο οδηγός ανοίγει με «Όλα τα
          στοιχεία», με εκτίμηση του υπολογιστή ΕΝΦΙΑ και όσο δεν υπάρχει κανένα. */}
      {quickAdd&&user&&<E9Onboard userId={user.id} limit={propertyLimit(ownEnt)} onUpgrade={()=>setShowUpgrade(true)}
        more={{ names: ownProperties.map(p=>p.name), onE9: f=>{ setShowAddModal(false); openMyaade(f); }, onFull: ()=>setFullAdd(true), onClose: ()=>setShowAddModal(false) }}
        onDone={async(id,go)=>{ setShowAddModal(false); const p=(await fetchProperties(user.id))?.find(x=>x.id===id); if(p) openAdded(p,go); }}/>}
      {showAddModal&&!quickAdd&&user&&<AddPropertyWizard userId={user.id}
        initial={enfiaCarry ? enfiaCarryWizard(enfiaCarry.inputs) : undefined}
        // Η ΜΑΖΙΚΗ ΚΑΤΑΧΩΡΗΣΗ ΣΤΟ ΠΡΩΤΟ ΒΗΜΑ, ΠΑΝΤΑ (απόφαση ιδιοκτήτη 10/11/2026).
        // Ως τις 09/11 φαινόταν μόνο χωρίς κανένα ακίνητο· όποιος είχε ένα και
        // ήθελε να περάσει τα υπόλοιπα δεν έβρισκε δρόμο από εδώ.
        onBulkImport={()=>{ setShowAddModal(false); setScanAfterAdd(false); dropEnfiaCarry(); openMyaade(); }}
        onSheetImport={()=>{ setShowAddModal(false); setScanAfterAdd(false); dropEnfiaCarry(); setSheetOpen(true); }}
        hasProperties={ownProperties.length > 0} takenNames={ownProperties.map(p=>p.name)} otherProperties={ownProfile==='professional' ? undefined : ownProperties}
        onClose={()=>{setShowAddModal(false);setScanAfterAdd(false);dropEnfiaCarry();}} onSaved={async(id)=>{
        setShowAddModal(false);
        await commitEnfiaCarry(id);
        const list = await fetchProperties(user.id);
        const savedProp = id ? list?.find(p => p.id === id) : undefined;
        const added = scanAfterAdd ? savedProp : undefined;
        setScanAfterAdd(false);
        if (added) { setSelected(added); setNav('overview'); setQuickAddOpen(true); }
        // Ο ΦΟΡΟΣ ΑΜΕΣΩΣ ΜΕΤΑ ΤΗΝ ΑΠΟΘΗΚΕΥΣΗ: η Επισκόπηση του νέου ακινήτου,
        // με τον φόρο ενοικίων στην κορυφή (OverviewTab). Οχι όταν ακολουθεί
        // σάρωση: εκεί ο χρήστης ζήτησε ήδη την επόμενη κίνηση.
        // ΚΑΘΕ ΝΕΟ ΑΚΙΝΗΤΟ, ΟΧΙ ΜΟΝΟ ΤΟ ΠΡΩΤΟ. Ως τις 01/12/2026 ίσχυε μόνο για το
        // πρώτο του λογαριασμού· από το δεύτερο ο χρήστης έμενε στο ακίνητο που
        // είχε ανοιχτό και το νέο φαινόταν μόνο στο κύριο κουμπί της αρχικής
        // (e2e-tria-klik, δουλειά «add»). Η επεξεργασία δεν περνά από εδώ.
        else if (savedProp) { setSelected(savedProp); setNav('overview'); }
      }}/>}
      {editProperty&&user&&<AddPropertyWizard userId={editProperty.user_id} existing={editProperty} focus={editFocus} otherProperties={effProfileType==='professional' ? undefined : scoped}
        // Η επεξεργασία γυρίζει εκεί όπου άνοιξε: στην Επισκόπηση, που
        // ξαναδιαβάζει το ακίνητο και δείχνει τον φόρο με το νέο μίσθωμα.
        onClose={()=>{setEditProperty(null);setEditFocus(null);}}
        onSaved={async()=>{setEditProperty(null);setEditFocus(null);await fetchProperties(user.id);setPropertyEdits(n=>n+1);}}/>}
      {/* Μετά την αποθήκευση, η καρτέλα του: εκεί φαίνονται αμέσως οι δόσεις που μόλις μπήκαν. */}
      {quickTenant&&user&&selected&&<NewTenantQuick key={selected.id} userId={user.id} property={selected}
        onClose={()=>setQuickTenant(false)} onSaved={()=>{ setQuickTenant(false); setNav('tenant'); }}
        onFull={form=>{ setQuickTenant(false); setFullTenant(form); setNav('tenant'); }}/>}
      {sheetOpen&&<SheetImport userId={user.id} limit={propertyLimit(ownEnt)} onUpgrade={()=>{ setSheetOpen(false); setShowUpgrade(true); }}
        onClose={()=>setSheetOpen(false)} onSaved={async()=>{ await fetchProperties(user.id); }}/>}
      {myaadeOpen&&<MyaadeImport userId={user.id} limit={propertyLimit(ownEnt)} initialFile={myaadeFile ?? undefined}
        fromScan={myaadeFromScan ?? undefined}
        // «ΣΑΡΩΣΕ ΤΟ ΩΣ ΕΓΓΡΑΦΟ»: πίσω στη Σάρωση με το ίδιο αρχείο, μόνο όταν η
        // σάρωση είχε ακίνητο (χωρίς ακίνητο ένα έγγραφο δεν έχει πού να μπει).
        onScanAsDocument={myaadeFromScan?.propertyId && myaadeFile ? ()=>{ const f = myaadeFile; closeMyaade(); setScanSniff(false); setScanBackFile(f); setQuickAddOpen(true); } : undefined}
        onUpgrade={()=>{ closeMyaade(); setShowUpgrade(true); }}
        onClose={closeMyaade}
        onSaved={async()=>{ await fetchProperties(user.id); }}
        // Οι δόσεις ζουν στο ημερολόγιο ακινήτου: χωρίς επιλεγμένο, το πρώτο της λίστας.
        onOpenCalendar={async()=>{ closeMyaade(); const list = await fetchProperties(user.id); if (!selected && list?.[0]) setSelected(list[0]); setNav('calendar'); }}/>}
      {showUpgrade&&<UpgradeModal currentCount={ownProperties.length} planId={propertyPlan(ownEnt)} onClose={()=>setShowUpgrade(false)} onManage={()=>{setShowUpgrade(false);setPlansOpen(true);setNav('settings');}}/>}
      <DpaModal />
    </div>
  );
}