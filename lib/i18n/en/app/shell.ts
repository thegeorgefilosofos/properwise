// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΚΕΛΥΦΟΣ ΤΗΣ ΕΦΑΡΜΟΓΗΣ ΣΤΑ ΑΓΓΛΙΚΑ (app/dashboard/page.tsx και γύρω του)
// ─────────────────────────────────────────────────────────────────────────
// Πλαϊνή μπάρα, πάνω μπάρα, επιλογέας ακινήτου, κάτω μπάρα του κινητού,
// αναζήτηση (⌘K), κατάσταση ακινήτου, η κενή οθόνη του νέου λογαριασμού και
// τα μηνύματα του κελύφους. Οροι από το docs/i18n/GLOSSARY-EN.md.
//
// ΦΤΑΝΕΙ ΜΟΝΟ ΣΤΟΝ ΧΡΗΣΤΗ ΠΟΥ ΔΙΑΛΕΞΕ ΑΓΓΛΙΚΑ, με δυναμικό import()
// (lib/i18n/appEn.tsx). Ο Ελληνας χρήστης δεν το κατεβάζει ποτέ.
// ═══════════════════════════════════════════════════════════════════════════
import type { PropertyStatus } from '@/lib/property/status';
import { ASSISTANT_NAME_EN } from '@/lib/i18n/en/noa';
import { taxTitleEn } from '@/lib/i18n/taxTitleEn';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import { feAuto } from '@/lib/core/format';
import { PLANS, annualPerMonth, type PlanId } from '@/lib/billing/plans';
import type { AsOfCopy } from '@/lib/facts/prices';
import { sourceRef } from '@/lib/facts/taxLimits';

// ── Η ΓΡΑΜΜΗ «ΠΟΤΕ ΕΛΕΓΧΘΗΚΕ · ΠΗΓΗ» (components/AsOfNote.tsx, lib/facts/prices.ts) ──
// Το όνομα κάθε πηγής τιμών στα αγγλικά, από το `sourceId` του καταλόγου τιμών.
// Ό,τι δεν έχει κλειδί (nova.gr, vodafone.gr) γράφεται όπως ήρθε: είναι ήδη λατινικά.
const PRICE_SOURCE_EN: Record<string, string> = {
  raaey: 'RAAEY (the Greek energy regulator), energycost.gr',
  insurers: 'insurers’ own websites, only for plans that show a source',
  telekom: 'Telekom, home offers catalog',
  provider: 'the provider’s website',
};
// Ο,τι εκκρεμεί για κάθε εγγραφή του μητρώου ισχύος (lib/legal/validity.ts,
// `pending`), με το κλειδί της εγγραφής. Ο σύνδεσμος οδηγεί σε ελληνική σελίδα·
// ο τίτλος λέει στα αγγλικά τι περιμένουμε. Το lib/i18n/en/app/asOf.test.ts
// κρατά τη λίστα ίση με το μητρώο.
export const PENDING_EN: Record<string, string> = {
  'business-brackets': 'The bill with the measures announced at the 90th Thessaloniki International Fair, for 2026 and 2027',
  'enfia-thresholds': 'The bill with the measures announced at the 90th Thessaloniki International Fair, for 2026 and 2027',
};
const GAZETTE_ISSUE: Record<string, string> = { '1': 'A', '2': 'B', '4': 'D' };

/** Οι λέξεις της γραμμής ελέγχου στα αγγλικά. */
const AS_OF_EN: AsOfCopy = {
  checked: (date, rules) => `${rules ? 'Rules checked' : 'Last updated'} ${date}`,
  unchecked: 'No check date, so confirm at the source',
  source: 'Source: ',
  sourceName: f => {
    if (f.rules) {
      const r = sourceRef(f.url);
      if (r.kind === 'fek') return `Government Gazette\u00a0${GAZETTE_ISSUE[r.issue] ? `${GAZETTE_ISSUE[r.issue]}\u00a0` : ''}${r.no}/${r.year}`;
      if (r.kind === 'aade') return 'AADE';
      return 'AADE or the Government Gazette';
    }
    return (f.sourceId && PRICE_SOURCE_EN[f.sourceId]) || f.source;
  },
  pending: () => 'Pending: ',
  pendingTitle: p => (p.id && PENDING_EN[p.id]) || 'a pending decision (Greek source)',
};

export const SHELL_EN = {
  /** «Rules checked 26/08/2026 · Source: Government Gazette B 5590/2026» (AsOfNote). */
  asOf: AS_OF_EN,
  /** Το προεπιλεγμένο όνομα του ⓘ (InfoHint) για τον αναγνώστη οθόνης. */
  infoMore: 'More information',
  loading: 'Loading…',
  account: 'Account',
  /** Τα ονόματα των καρτελών, ένα ανά κωδικό (lib/nav/labels.ts). */
  nav: {
    portfolio: 'Portfolio',
    overview: 'Overview',
    calendar: 'Calendar',
    finances: 'Expenses',
    accounting: 'Accounting',
    loan: 'Loan',
    tenant: 'Tenants',
    pricing: 'Short-term rental',
    clients: 'Guests',
    inventory: 'Furniture and equipment',
    documents: 'Property File',
    contacts: 'Contacts',
    checklist: 'To-dos',
    roi: 'Returns',
    plan: 'Planning',
    referral: 'Invitation program',
    settings: 'Account',
  } as Record<string, string>,
  /** Οι τρεις ετικέτες ομάδων της πλαϊνής μπάρας (shell/nav.tsx, NAV_GROUPS). */
  navGroup: { today: 'Today', property: 'Property', money: 'Money' } as Record<'today' | 'property' | 'money', string>,
  partnerProgram: 'Partner program',
  /** Η ενότητα της σύγκρισης μέσα στις Αποδόσεις (page.tsx). */
  vsOtherProperties: 'Compared with your other properties',
  /** Η κατάσταση του ακινήτου, με την εξήγησή της (lib/property/status.ts). */
  status: {
    rent_long: ['Long-term rental', 'A tenant with a lease and monthly rent'],
    rent_short: ['Short-term rental', 'Airbnb, Booking, stays by the night'],
    vacant: ['Vacant', 'Not earning right now'],
    own_use: ['Own use', 'You or someone close to you lives there'],
    renovation: ['Renovation', 'Under works, not rented out'],
    for_sale: ['For sale', 'In the process of being sold'],
    disputed: ['Disputed', 'A legal matter or dispute is open'],
  } as Record<PropertyStatus, readonly [string, string]>,
  /** Η σύντομη γραμμή του μενού κατάστασης (STATUSES[].note). */
  statusNote: { rent_long: 'Lease, monthly rent', rent_short: 'Airbnb, Booking' } as Partial<Record<PropertyStatus, string>>,
  statusHead: 'Status',
  statusTitle: 'Property status and tools (edit, delete)',
  editDetails: 'Edit details',
  deleteProperty: 'Delete property',
  goTo: (tab: string) => `Go to ${tab}`,
  scanTitle: {
    property: 'Take a photo of any document or upload it: a bill, a payment receipt, a lease, an insurance policy',
    bulk: 'Several properties at once, from form E9 or the ENFIA assessment',
    none: 'Add a property first',
  },
  scanLabel: 'Scan a document',
  scanModal: 'Scan a document',
  /** Η μεσαία θέση της κάτω μπάρας: μία λέξη. */
  scanShort: 'Scan',
  more: 'More',
  /** «More, 2 to-dos»: το ίδιο μήνυμα με το μενού, με το όνομα του κουμπιού. */
  moreTitle: (menu: string) => menu.replace(/^Menu/, 'More'),
  /** Η κουκκίδα του επιλογέα: κάποιο ακίνητο έχει εκπρόθεσμη προθεσμία. */
  overdueDot: 'Overdue items',
  /** Η μπάρα στο Χαρτοφυλάκιο, στη θέση του ονόματος του ακινήτου. */
  allProperties: 'All properties',
  /** Η Σύγκριση ακινήτων (Χαρτοφυλάκιο χωρίς το πακέτο του, Απόδοση). */
  compare: {
    title: 'Property comparison',
    none: 'There aren’t two properties of the same type to compare. The comparison puts properties of the same market side by side.',
    portfolioIn: (plan: string) => `The portfolio view, with income and open items for every property in one list, is in the ${plan} plan.`,
    lockTitle: 'Compare properties side by side',
    lockShort: (plan: string) => `Returns, expenses and providers for every property in one table. Unlocks with the ${plan} plan.`,
  },
  clientsLock: {
    title: (tab: string) => `${tab} and prospects`,
    benefit: (plan: string) => `Guests, stay history and prospects in one place. Unlocks with the ${plan} plan.`,
  },
  /** Η γραμμή του Φακέλου προς τα Έπιπλα και τον εξοπλισμό. */
  inventoryLink: {
    open: 'Open inventory',
    body: 'Everything inside the property, with its value, its warranty and the handover record.',
  },
  lockedTab: 'Available on a higher plan',
  planName: (id: PlanId) => PLAN_COPY_EN[id].name,
  /** Η κάρτα και το λουκέτο του FeatureLock.tsx. Τιμές μόνο από το PLANS. */
  lock: {
    locked: ', locked',
    plan: (id: PlanId) => `${PLAN_COPY_EN[id].name} plan`,
    perks: (id: PlanId) => PLAN_COPY_EN[id].features.slice(0, 3),
    price: (id: PlanId) => {
      const p = PLANS[id];
      return `${feAuto(p.priceMonthly)} a month${p.priceAnnual > 0 ? ` or ${feAuto(p.priceAnnual)} a year (${feAuto(annualPerMonth(id))} a month)` : ''}`;
    },
    see: 'See the plans and upgrade',
    current: (id: PlanId) => `Current plan: ${PLAN_COPY_EN[id].name}`,
    noTie: 'No commitment. Change plans whenever you want.',
  },
  fewerTabs: 'Fewer tabs',
  fewerTabsTitle: 'Hides the tabs you don’t need right now. Nothing is lost: they come back with one click.',
  allTabs: 'All tabs',
  allTabsTitle: 'The app shows what you need now first. The other tabs appear once they make sense, or now with one click.',
  /** «Περισσότερα εργαλεία» του απλού χώρου (shell/ToolsSheet.tsx, lib/nav/workspace.ts). */
  tools: {
    label: 'More tools',
    subtitle: 'Open them from here. The pin puts a tool on the bar and takes it off again.',
    pin: (tool: string) => `Put on the bar: ${tool}`,
    unpin: (tool: string) => `Take off the bar: ${tool}`,
    pinTitle: 'Put it on the bar',
    unpinTitle: 'On the bar. Tap to take it off.',
    autoNote: 'on the bar for short-term rentals',
    search: 'Search',
    searchNote: 'Property, tenant, document or command',
    showAll: 'All tools on the bar',
    notes: {
      finances: 'Bills, building fees and every expense of the home',
      pricing: 'Nightly price, occupancy and seasons',
      clients: 'Bookings, guests and the Airbnb or Booking connection',
      roi: 'Return, cash flow and comparing properties',
      loan: 'Installments, balance and comparing loan offers',
      inventory: 'Everything in the home, with warranties and handover',
      checklist: 'Every open item and reminder in one list',
      referral: 'Send PROPERWISE to someone who needs it',
    } as Record<string, string>,
  },
  /** Η πρόσκληση του ενοικιαστή (InviteTenant.tsx). */
  invite: {
    button: 'Invite tenant',
    subtitle: 'Your tenant sees the rent and the lease and writes to you about repairs.',
    lead: 'Send the link with:',
    email: 'Email',
    pin: (pin: string) => `Portal PIN: ${pin}. Give it separately, not in the same message. It won’t be shown again.`,
    copy: 'Copy message',
    copied: 'Message copied',
    copyFailed: 'Not copied. Keep the link from the tenant portal',
    readFailed: 'The tenant link was not read',
    createFailed: 'The tenant link was not created',
    pinFailed: 'The portal PIN was not set',
    pinKept: 'The link already has a PIN. If you no longer have it, make a new one: the old one stops working.',
    pinNew: 'New PIN',
  },
  accountTitle: 'Account and settings',
  signOut: 'Log out',
  menu: 'Menu',
  closeMenu: 'Close menu',
  noaName: ASSISTANT_NAME_EN,
  /** Οι σύντομες ετικέτες της κάτω μπάρας κάτω από τα 360. */
  bnShort: { overview: 'Home', more: 'Menu' } as Record<string, string>,
  menuUnknown: 'Menu, to-dos could not be checked: reload the page',
  menuPending: (n: number) => `Menu, ${n} ${n === 1 ? 'to-do' : 'to-dos'}`,
  pendingUnknownTitle: 'To-dos could not be checked. Reload the page.',
  searchTitle: (kbd: string) => `Search and commands (${kbd})`,
  search: 'Search',
  noPropertyYet: 'No property yet',
  loadFailed: {
    title: 'Your properties didn’t load',
    body: 'Your data is safe. The connection is usually the cause.',
    retry: 'Try again',
  },
  empty: {
    /** Η πρώτη είσοδος από το Ε9 (E9Onboard.tsx). Το «E9» είναι όνομα εντύπου της ΑΑΔΕ. */
    e9: {
      title: 'Upload your E9. We take it from there.',
      pick: 'Choose a PDF or photo',
      close: 'Close',
      cancel: 'Cancel',
      back: 'Back',
      page: (page: number, pages: number) => `Page ${page} of ${pages}`,
      summary: (n: number) => `${n} ${n === 1 ? 'property' : 'properties'}`,
      fileLabel: 'Your E9, as a PDF or photo',
      where: 'Where do I find my E9?',
      manual: 'Without E9',
      reading: 'Reading your E9…',
      readingPhoto: 'Reading the photo…',
      found: ['Properties', 'm²', 'Floors'],
      retry: 'Try another file',
      failTitle: 'This file couldn’t be read',
      failHint: 'Upload the E9 PDF from myAADE, or a photo of it.',
      ask: 'What does each one do?',
      choices: { rent_long: 'I rent it', rent_short: 'Short-term', vacant: 'Empty', own_use: 'I live here' },
      meta: (sqm: string | null, floor: string | null) => [sqm ? `${sqm} m²` : null, floor ? `floor ${floor}` : null].filter(Boolean).join(' · '),
      untitled: (n: number) => `Property ${n}`,
      count: (done: number, all: number) => `${done} of ${all}`,
      done: 'Done.',
      go: 'Continue',
      saving: 'Saving…',
      missing: 'Choose for each one.',
      notFit: (n: number) => `${n} ${n === 1 ? 'doesn’t' : 'don’t'} fit your plan.`,
      plans: 'See plans',
      failed: 'Nothing was saved. Try again.',
      dailyLimit: 'You’ve reached the daily import limit. Try again later.',
      stepsLabel: 'How to download your E9',
      stepLogin: 'Sign in to myAADE',
      stepSave: 'Save the E9 as a PDF',
      // Τρεις οθόνες (10/12/2026): έγγραφο, «Αυτά βρήκαμε», πρώτη ματιά.
      step: (n: number) => `Step ${n} of 3`,
      later: 'Later',
      startTitle: 'Your first property',
      startLead: 'With an address or with your E9.',
      e9Title: 'Upload your E9',
      e9Sub: 'All your properties at once',
      dropSub: 'PDF from myAADE, or a photo',
      dropHint: ', or drop it here',
      pickFile: 'Choose file',
      onDevice: 'The PDF is read on your device.',
      addrTitle: 'Type the address',
      addrSub: 'No document needed',
      addrLabel: 'Property address',
      addrPlaceholder: 'e.g. 12 Ermou St, Athens',
      fullWizard: 'Open the full form',
      foundTitle: 'Here’s what we found',
      foundLead: (n: number) => n === 1 ? 'One property in your E9.' : `${n} properties in your E9.`,
      useQ: 'How is it used today?',
      typeQ: 'What kind of property is it?',
      uses: { rent_long: 'Rented', rent_short: 'Short-term', vacant: 'Empty', own_use: 'I live here' },
      filled: 'Same answer for the rest. Change any that differ.',
      lookTitle: (n: number) => n === 1 ? 'Your property' : 'Your properties',
      addedTitle: (n: number) => n === 1 ? 'Property added' : 'Properties added',
      noaSay: (k: number) => k === 1 ? 'I found 1 step to get you started' : `I found ${k} steps to get you started`,
      enfiaLabel: (year: number) => `ENFIA ${year}`,
      enfiaFromAct: 'From the assessment',
      enfiaNoAmount: 'No amount yet',
      enfiaNone: 'No amount',
      enfiaAdd: 'Not added yet',
      deadlineLabel: 'DEADLINE',
      deadlineTitle: taxTitleEn,
      inDays: (d: number) => d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`,
      firstSteps: 'First steps',
      actions: {
        tenant: 'Add your tenant',
        stays: 'Bring in your stays',
        enfia: 'Add the ENFIA amount',
        mydata: 'Connect myDATA',
        scan: 'Scan a bill',
      },
      openBoard: 'Open your dashboard',
    },
  },
  back: (tab: string) => `Back: ${tab}`,
  /** Η πρόσκληση εγκατάστασης και ειδοποιήσεων (app/InstallBanner.tsx). */
  install: {
    label: ['Notifications', 'Install the app'],
    title: ['Turn on notifications', 'Add it to your home screen'],
    sub: ['One last step', 'PROPERWISE, as an app'],
    notify: (tab: string) => `For anything with a due date: ENFIA, unpaid rent, leases and bills. Turn them off any time in the “${tab}” tab.`,
    prompt: 'Opens with one tap, full screen and without an address bar. Handy when you photograph a bill on the spot.',
    ios: ['Tap ', 'Share', ' in the browser bar, then ', '“Add to Home Screen”', '. On iPhone, that is the only way to get notifications about due dates.'],
    opening: 'Opening…', open: 'Turn on', install: 'Install', notNow: 'Not now', ok: 'OK',
  },
  mainNav: 'Main navigation',
  activeProperty: (name: string) => `Active property: ${name}`,
  ownerAdds: 'Only the owner can add new entries to a team property.',
  teamReadOnly: 'You can only view this team property.',
  /** Η αναζήτηση (⌘K). */
  cmdk: {
    sheet: 'Import properties from Excel',
    goHint: 'Go to',
    navGroup: 'Navigation',
    propertyHint: 'Property',
    propertiesGroup: 'Properties',
    actionsGroup: 'Actions',
    tenantsGroup: 'Tenants',
    expensesGroup: 'Expenses',
    documentsGroup: 'Documents',
    deadlinesGroup: 'Deadlines',
    contactsGroup: 'Contacts',
    actionHint: 'Action',
    ask: `Ask ${ASSISTANT_NAME_EN}`,
    add: 'Add a property',
    scan: 'Scan a document',
    collectRent: 'Record rent received',
    newExpense: 'New expense',
    bulk: 'Add many from form E9 or ENFIA',
    sendAccountant: 'Send to the accountant',
    themeDark: 'Switch to dark theme',
    themeLight: 'Switch to light theme',
    /** Ονομα για δαπάνη ή έγγραφο χωρίς τίτλο. */
    expense: 'Expense',
    document: 'Document',
    results: 'Results',
    loading: 'Loading…',
    language: 'Language: Ελληνικά',
    signOut: 'Log out',
    recent: 'Recent',
    suggested: 'Suggested',
    quick: 'Quick jump',
    dialog: 'Search and commands',
    input: 'Search or command',
    placeholder: 'Search or command',
    none: (q: string) => `No results for “${q}”`,
  },
  /** Ο επιλογέας ακινήτου της πάνω μπάρας. */
  switcher: {
    change: 'Switch property',
    properties: 'Properties',
    filter: 'Name or address',
    filterLabel: 'Search properties',
    noMatch: 'No property matches.',
    add: 'Add a property',
  },
  /** Η καρτέλα που δεν φόρτωσε (TabBoundary). */
  boundary: {
    title: 'This section didn’t load',
    body: 'The other sections work as usual and your data is safe. Try again or carry on from the menu.',
    copy: 'Click to copy',
    retry: 'Try again',
  },
  update: { text: 'A new version of PROPERWISE is available.', action: 'Reload' },
  /** Οι επιβεβαιώσεις του κελύφους. */
  confirmDelete: (name: string, mine: boolean) =>
    `Delete the property “${name}” for good?\n\n`
    + `Everything linked to it will be deleted (income, expenses, bills, tenant, loans, inventory, documents, stays), together with the history of your conversations with ${ASSISTANT_NAME_EN} about it. This can’t be undone.`
    + (mine ? '' : '\n\nThe property isn’t yours: it belongs to the owner who added you to the team. The deletion is written to their log under your name.'),
  /** Αλλαγή κατάστασης με ενοικιαστή που μένει ακόμη. */
  confirmStatus: (tenant: string) =>
    `${tenant} is still listed as the tenant.\n\nIf they have moved out, record the move-out in the “Tenants” tab first. Otherwise their rent and reminders keep running.`,
  confirmStatusLabel: 'Change status',
  confirmDeleteLabel: 'Delete for good',
  unsavedScan: 'The scan is done and its details haven’t been saved yet.',
  /** Τα κουμπιά των διαλόγων (components/confirmBus.ts) όταν τα ζητά το κέλυφος. */
  dialog: {
    confirmTitle: 'Confirm',
    cancel: 'Cancel',
    discardTitle: 'Discard your changes?',
    discardConfirm: 'Close without saving',
    discardCancel: 'Continue',
  },
  signOutConfirm: {
    title: 'Log out?',
    message: (tab: string) => `There are scans in “${tab}” that haven’t been saved. They are lost when you log out.`,
    confirm: 'Log out without saving',
    cancel: 'Continue',
  },
};

/** Η μορφή του λεξικού: τα ελληνικά του κελύφους έχουν το ίδιο σχήμα. */
export type ShellEn = typeof SHELL_EN;
