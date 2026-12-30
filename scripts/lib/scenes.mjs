// ═══════════════════════════════════════════════════════════════════════════
// Ο ΚΑΤΑΛΟΓΟΣ ΤΩΝ ΣΚΗΝΩΝ, ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// ΗΤΑΝ ΓΡΑΜΜΕΝΟΣ ΤΕΣΣΕΡΙΣ ΦΟΡΕΣ, μία σε κάθε σάρωση· και οι τέσσερις γραφές
// είχαν ήδη αποκλίνει: η στοίχιση χειριστηρίων και οι ετικέτες δεν έβλεπαν τα
// `roi-pro`, `accounting-pro`, `planReno`, `planSale` και `referralPro`.
//
// ΚΑΙ ΟΙ ΡΥΘΜΙΣΕΙΣ ΔΕΝ ΗΤΑΝ ΣΕ ΚΑΜΙΑ. Η καρτέλα με τα περισσότερα πεδία και
// τους περισσότερους διακόπτες της εφαρμογής δεν είχε δει σαρωτή ποτέ, γιατί
// δεν υπήρχε σκηνή γι' αυτήν. Οσο ο κατάλογος ζει σε τέσσερα σημεία, το
// επόμενο κενό μπαίνει την επόμενη φορά και δεν το βλέπει κανείς.
//
// Μία λίστα: ό,τι προστεθεί εδώ, το βλέπουν και οι τέσσερις σαρώσεις.
// ═══════════════════════════════════════════════════════════════════════════
export const SCENES = [
  'overview', 'portfolio', 'cash', 'rent', 'inbox', 'ledger', 'finances', 'checklist',
  'modal', 'select', 'compare', 'loan', 'loanAdvisor', 'pricing', 'bills', 'contacts',
  'wizard', 'tenantQuick', 'propEdit', 'propEditBasics', 'propEditMoney', 'roi', 'roi-pro', 'tenant', 'scan', 'scanReview', 'accounting', 'accounting-pro', 'accounting-owner',
  'budget', 'budgetPro',
  'calendar', 'calendarDay', 'clients', 'documents', 'inventory', 'settings', 'settingsPro',
  'billing', 'branding', 'referral', 'referralPro', 'plan', 'planReno', 'planSale',
  'myaade', 'myaadeReview', 'myaadeDone', 'myaadeError', 'sheetPick', 'sheetAsk', 'sheetReview',
  // Η μαζική καταχώρηση από Ε9 ή πράξη ΕΝΦΙΑ (09/11/2026).
  'bulkWizard', 'bulkE9', 'bulkMany', 'bulkPlan', 'bulkWrongDoc',
  // Τα λογιστικά γραφεία (scripts/perf-bench/firms.tsx).
  'firm', 'firmNew', 'firmInvite', 'firmWorkspace', 'firmWorkspaceAssociate', 'firmWorkspaceInvite',
  'firmEntryDocument', 'firmEntryBill', 'firmEntryTax', 'firmEntryLoan', 'firmEntryRent', 'firmEntryTenant', 'firmOwner',
  'firmSecondStep', 'firmOwnerDay', 'firmOwnerLink', 'firmOwnerUndo', 'firmOwnerRevoke', 'firmClientGone', 'firmClientSecondStep',
  // Ο φάκελος ενός πελάτη με γεμάτη χρήση (η κατάσταση ανά ακίνητο).
  'firmClient',
  // Η ίδια κατάσταση από τον σύνδεσμο του ιδιοκτήτη, χωρίς λογαριασμό (/accountant/[token]).
  'firmClientLink',
  // Η άδεια λίστα, το γραφείο χωρίς ιστορικό και το «Ζήτησέ το» (RequestSheet.tsx).
  'firmWorkspaceEmpty', 'firmQuiet', 'firmAsk', 'firmAskChannels', 'firmAskSent', 'firmBulkPick', 'firmAccount',
  // Η Επισκόπηση με την ενημέρωση των γραφείων (ΑΠ-11, lib/legal/policyNotice.ts).
  'overviewFirmNotice',
  // Η Επισκόπηση με «Διόρθωση» (CorrectionNotice.tsx, lib/legal/corrections.ts).
  'overviewCorrection',
  // Η αρχική του ιδιοκτήτη στον απλό χώρο: τα τέσσερα και το επόμενο βήμα (OwnerHome.tsx).
  'overviewOwner',
  // «Σήμερα» στην κορυφή της Επισκόπησης, με τις τρεις μορφές γραμμής (η ήρεμη γραμμή, todayCalm, είναι πολύ λίγο κείμενο για σκηνή).
  'todayActions',
  // myDATA μέσω λογιστή (scripts/perf-bench/mydata.tsx): η κάρτα του λογιστή σε
  // πέντε όψεις, η άδεια του πελάτη σε τέσσερις, τα Εισερχόμενα «Από το myDATA»
  // με τα επίπεδα του Α2.
  'mydataNone', 'mydataRejected', 'mydataSyncing', 'mydataReady', 'mydataDown',
  'mydataConsentNone', 'mydataConsent', 'mydataConsentDenied', 'mydataConsentPaused', 'mydataInbox',
  'mydataInboxCancelled',
  // Α2: τα επίπεδα (για έλεγχο με δύο ακίνητα, όλα αυτόματα).
  'mydataInboxTwo', 'mydataInboxAuto',
  // Θωράκιση 24/11/2026: λογιστής χωρίς δεύτερο βήμα, δύο λογιστές στην άδεια,
  // «Πώς πληρώθηκε;» με «Είναι η ίδια με …;».
  'mydataSecondStep', 'mydataConsentTwo', 'mydataInboxPay',
  // Πακέτο χωρίς τη Σύνδεση myDATA (από το «Ιδιοκτήτης+», 24/11/2026).
  'mydataConsentPlan',
  // «Μόνος μου» και η καθημερινή αυτόματη άντληση (11/12/2026): κάθε κατάσταση
  // της σύνδεσης και ο οδηγός με τις εικόνες, για τον σαρωτή συγκρούσεων 320–1440.
  'mydataSelfOpen', 'mydataSelfFilled', 'mydataSelfVerified', 'mydataSelfKeyWrong', 'mydataSelfConnected', 'mydataSelfRefused',
  'mydataSelfNoKey', 'mydataSelfAutoOff', 'mydataSelfKeyRejected', 'mydataSelfRate', 'mydataSelfGuide',
  // myDATA στην Επισκόπηση (κάρτα, γραμμή) και «Συνδέσεις» στις Ρυθμίσεις.
  'mydataOverviewNone', 'mydataOverviewConnected', 'mydataSettings',
];

// ═══ ΟΙ ΣΚΗΝΕΣ ΤΗΣ ΠΥΛΗΣ ΤΟΥ ΛΟΓΙΣΤΗ ════════════════════════════════════════
// Ο χώρος του λογιστή (/accountant/…) είναι δική του διαδρομή: δική του μπάρα
// (PortalBar), χωρίς την μπάρα ακινήτου, χωρίς κάτω πλοήγηση ΚΑΙ ΧΩΡΙΣ ΤΗ ΝΟΑ.
// Ο πάγκος τις αποδίδει γυμνές (perf-bench/mobile.tsx) και ο έλεγχος της Νόας
// δεν τις μετρά: δεν υπάρχει κουμπί να σκεπάσει κάτι.
export const PORTAL_SCENES = new Set([
  'firm', 'firmNew', 'firmInvite', 'firmWorkspace', 'firmWorkspaceAssociate', 'firmWorkspaceInvite',
  'firmEntryDocument', 'firmEntryBill', 'firmEntryTax', 'firmEntryLoan', 'firmEntryRent', 'firmEntryTenant',
  'firmSecondStep', 'firmClientGone', 'firmClientSecondStep', 'firmClient', 'firmClientLink',
  'firmWorkspaceEmpty', 'firmQuiet', 'firmAsk', 'firmAskChannels', 'firmAskSent', 'firmBulkPick', 'firmAccount',
  // Η κάρτα «Σύνδεση myDATA» ζει στον χώρο του λογιστή.
  'mydataNone', 'mydataRejected', 'mydataSyncing', 'mydataReady', 'mydataDown', 'mydataSecondStep',
]);

/** Οι σκηνές που ζητά η `E2E_ONLY`, αλλιώς όλες. */
export const scenesToRun = () => {
  const only = process.env.E2E_ONLY ? process.env.E2E_ONLY.split(',') : null;
  return only ? SCENES.filter(s => only.includes(s)) : SCENES;
};
