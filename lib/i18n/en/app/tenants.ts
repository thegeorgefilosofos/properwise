// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΝΟΙΚΙΑΣΤΗΣ ΚΑΙ ΤΟ ΕΝΟΙΚΙΟ ΣΤΑ ΑΓΓΛΙΚΑ (φάση 4α)
// ─────────────────────────────────────────────────────────────────────────
// TabTenant (λίστα, σύνοψη, ντοσιέ, φόρμα), η είσπραξη (PaymentsView), η
// εγγύηση (DepositView), η επισκόπηση του ντοσιέ (DashboardView), το παράθυρο
// «Είσπραξη ενοικίου» της Επισκόπησης (RentReceived) και τα κοινά κομμάτια
// της καρτέλας. Οροι από το docs/i18n/GLOSSARY-EN.md §4.2.
//
// ΤΙ ΜΕΝΕΙ ΕΛΛΗΝΙΚΟ, ΕΠΙΤΗΔΕΣ. Ό,τι γράφεται στη βάση (τρόπος πληρωμής,
// τρόπος εγγύησης, τύπος εγγράφου, τίτλοι εγγράφων στο Αρχείο), ό,τι φεύγει
// προς τον ενοικιαστή (μηνύματα, απόδειξη, μηνιαία κατάσταση) και οι εξαγωγές
// Excel για τον λογιστή. Η οθόνη το λέει στα αγγλικά δίπλα στο κουμπί.
//
// Οι τιμές που γράφονται στη βάση στα ελληνικά (PAY_METHODS, ID_DOCS) έχουν
// εδώ ΠΙΝΑΚΑ ΜΕ ΤΗΝ ΙΔΙΑ ΣΕΙΡΑ, όχι χάρτη με ελληνικά κλειδιά: το αρχείο δεν
// επιτρέπεται να έχει ελληνικό γράμμα (scripts/guard-en-copy.mjs).
//
// Ποσά και ημερομηνίες με τους ίδιους μορφοποιητές με τα ελληνικά
// (lib/i18n/en/app/format.ts): «1.234,50€», «02/11/2026». Ποσοστά και
// ημερομηνίες έναρξης μέτρων από τις σταθερές τους, ποτέ με το χέρι.
// ═══════════════════════════════════════════════════════════════════════════
import { STR_BUSINESS_EN } from '@/lib/i18n/en/app/strBusiness';
import { APP_FMT } from '@/lib/i18n/en/app/format';
import { MONTHS_EN, longDateEn, monthYearEn } from '@/lib/i18n/en/dates';
import { lawEn, firstArticleEn } from '@/lib/i18n/en/guides/cite';
import { FIRST_MONTH_BANK_RECEIPT, FIRST_YEAR_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { COMMERCIAL_STAMP_DUTY } from '@/lib/billing/commercialLease';
import { PEA_LAW } from '@/lib/property/peaExpiry';
import type { LeasePathWords } from '@/lib/rent/leasePath';
import { grDateOf } from '@/lib/core/format';

const f = APP_FMT;
const count = (n: number, one: string, many: string) => `${f.fn(n)} ${n === 1 ? one : many}`;
const days = (n: number) => count(n, 'day', 'days');
const ord = (n: number) => {
  const t = n % 100;
  const s = t >= 11 && t <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th';
  return `${n}${s}`;
};
const BANK_FROM = grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT);
const DEDUCTION = f.fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100);
const PEA_REF = `${lawEn(PEA_LAW)}, ${firstArticleEn(PEA_LAW.split(',')[1] ?? '')}`;

/** Ενα παράθυρο επιβεβαίωσης στα αγγλικά (components/confirmBus.ts): τίτλος και κουμπιά, όχι οι ελληνικές προεπιλογές. */
const ask = (message: string, confirmLabel = 'Confirm', negative = false) => ({
  title: 'Confirm', message, confirmLabel, cancelLabel: 'Cancel',
  tone: (negative ? 'negative' : 'neutral') as 'negative' | 'neutral',
});

/** Τα πεδία του μητρώου (lib/property/fields.ts): όνομα και «γιατί το ζητάμε». */
const FIELDS: Record<string, readonly [string, string]> = {
  'tenant.full_name': ['Full name', 'It goes on the lease and on form E2.'],
  'tenant.afm': ['Tax number (AFM)', 'Form E2, the schedule of property income, asks for the tenant’s tax number. Without it the return can’t be completed.'],
  'tenant.phone': ['Phone', 'So you can reach them when you need to.'],
  'tenant.email': ['Email', 'So you can send them receipts and messages from the app yourself. The app never sends them anything on its own.'],
  'tenant.id_doc': ['ID document', 'The ID card or passport number goes on the lease. Without it the lease doesn’t identify the tenant.'],
  'tenant.iban': ['Tenant’s IBAN', 'So you can return the deposit without having to track them down after they move out.'],
  'tenant.profession': ['Occupation', 'For your own picture of the tenant. It goes on no return and nobody else sees it.'],
  'tenant.lease_category': ['Type of lease', `A commercial lease owes the Digital Transaction Duty of ${f.fpRate(COMMERCIAL_STAMP_DUTY * 100)} on the rent. A residential lease doesn’t.`],
  'tenant.lease_type': ['Length', 'The end date follows from the length. A residential lease is protected for at least three years, even if you agree on less.'],
  'tenant.lease_start': ['Lease start', 'This sets the deadline for declaring the lease on myAADE, AADE’s online portal: by the end of the month after the start.'],
  'tenant.aade_lease_decl_ref': ['Lease declaration number', 'AADE gives it to you when you file the lease declaration, and it goes in column 19 of form E2.'],
  'tenant.lease_end': ['Lease end', 'So we can remind you before it ends, not after.'],
  'tenant.rent': ['Monthly rent', 'The basis for form E2 and for the tax.'],
  'tenant.rent_iban': ['IBAN for rent', `From ${BANK_FROM} (Law 5222/2025), collecting rent through a bank decides whether you get the ${DEDUCTION} standard deduction.`],
  'tenant.rent_due_day': ['Payment day', 'It sets when an installment becomes overdue. Without it, the word “late” means nothing.'],
  'tenant.payment_frequency': ['How often rent is paid', 'Installments are created at this pace. Almost always monthly.'],
  'tenant.deposit': ['Deposit', 'It isn’t your income: you give it back. We keep it separate so it stays out of the tax.'],
  'tenant.deposit_method': ['How the deposit was paid', 'A cash deposit leaves no trace: in a dispute at move-out you can’t prove it was paid.'],
  'tenant.deposit_paid_on': ['Paid on', 'Together with the method, this is your proof that the amount came in and when.'],
  'tenant.deposit_returned': ['Deposit returned', 'Until it is returned, it is money you hold for someone else, shown separately in the totals.'],
  'tenant.furnishing': ['Furnishing', 'It decides whether there are any services or an equipment inventory. For an unfurnished home we ask for none of that.'],
  'tenant.services': ['What you pay and what the tenant pays', 'It settles disagreements before they start. Open lines: description, cost, who pays.'],
  'tenant.parking': ['Parking', 'If it is charged separately, the amount is added to the monthly installment and to your gross rent.'],
  'tenant.extra_perks': ['Extras', 'Storage room, garden, shared washing machine: whatever was agreed and doesn’t show in the amount.'],
  'tenant.lease_doc': ['Lease and other documents', 'Without the paper, the file for your accountant is incomplete and you end up searching for it in June.'],
  'tenant.notes': ['Notes', 'Anything you want to remember about this lease. It appears on no document.'],
};

export const TENANTS_EN = {
  strBusiness: STR_BUSINESS_EN,
  fields: FIELDS,
  /** Οι τιμές που μένουν ελληνικές στη βάση, με την ίδια σειρά (PAY_METHODS, DEPOSIT_METHODS). */
  /** Αποχώρηση και επιστροφή εγγύησης (TenantEnd.tsx). */
  end: {
    cancel: 'Cancel', save: 'Record',
    moveOutTitle: 'Tenant move-out', moveOutDate: 'Move-out date',
    moveOutNote: 'They move to past tenants and rent stops on that day.',
    beforeStart: 'The move-out can’t be before the lease starts.',
    depositTitle: 'Deposit return', depositAmount: 'Amount returned', depositDate: 'Return date',
    depositNote: 'The suggested amount is the deposit minus unpaid installments and damages charged.',
  },
  payMethods: ['Cash', 'Bank transfer', 'Electronic payment', 'Card', 'IRIS'] as readonly string[],
  /** ID_DOCS, με την ίδια σειρά. */
  idDocs: ['Police ID card', 'Passport', 'Military ID card', 'Student pass', 'Other'] as readonly string[],
  furnishing: { empty: 'Unfurnished', furnished: 'Furnished', turnkey: 'Turnkey (everything included)' } as Record<string, string>,
  leaseTypes: { monthly: 'Monthly', biannual: 'Six months', annual: 'One year', '18months': '18 months', '24months': '24 months', '36months': '36 months', custom: 'Custom' } as Record<string, string>,
  leaseCategories: { residential: 'Residential', commercial: 'Commercial' } as Record<string, string>,
  frequencies: { monthly: 'Monthly', bimonthly: 'Every two months', quarterly: 'Quarterly' } as Record<string, string>,
  /** Ποιος πληρώνει μια υπηρεσία (ServiceBySelect). */
  payer: { owner: 'Owner', tenant: 'Tenant', split: 'Half and half' } as Record<string, string>,
  status: { paid: 'Paid', overdue: 'Overdue', pending: 'Pending' } as Record<string, string>,
  month: (i0: number) => MONTHS_EN[i0] ?? '',
  monthShort: (i0: number) => (MONTHS_EN[i0] ?? '').slice(0, 3),
  noDate: 'No date',
  longDate: longDateEn,
  notSet: 'Not set',
  choose: 'Choose…',
  days,
  ask,
  closeError: 'Close error message',
  /** Οι κάρτες ΑΑΔΕ (components/AadeLink.tsx): η διαδρομή στο myAADE μένει ελληνική. */
  aade: {
    labels: { lease: 'Lease declaration', income: 'Income tax return' } as Record<string, string>,
    path: 'On myAADE, AADE’s online portal (menus in Greek): ',
    login: 'needs your TAXISnet credentials',
  },
  /** «2026-01-15» → «28 February 2026»: η τελευταία ημέρα του επόμενου μήνα (προθεσμία δήλωσης μίσθωσης). */
  lastDayNextMonth: (iso: string) => {
    const m = /^(\d{4})-(\d{2})/.exec(iso);
    if (!m) return '';
    const y = Number(m[1]), mo = Number(m[2]);
    const last = new Date(Date.UTC(y, mo + 1, 0));
    return `${last.getUTCDate()} ${MONTHS_EN[last.getUTCMonth()]} ${last.getUTCFullYear()}`;
  },
  /** «Τι δεν έγινε» για τα σφάλματα της βάσης· ο λόγος από το `errors` (lib/i18n/en/app/errors.ts). */
  err: {
    commNotRead: 'The communication history didn’t load',
    commNotSaved: 'The entry wasn’t saved',
    commNotDeleted: 'The entry wasn’t deleted',
    damageNotUpdated: 'The damage record wasn’t updated',
    damageNotSaved: 'The damage record wasn’t saved',
    damageNotDeleted: 'The damage record wasn’t deleted',
    requestStatusNotSaved: 'The request status wasn’t saved',
    requestNotClosed: 'The request wasn’t closed',
    costNotRecorded: 'The request was closed, but the cost wasn’t recorded in expenses',
    damageNotRecorded: 'The damage wasn’t recorded',
    requestNotDeleted: 'The request wasn’t deleted',
    assignNotSaved: 'The assignment wasn’t saved',
    depositNotRecorded: 'The deposit return wasn’t recorded',
    docNotFiled: 'The document wasn’t filed',
    docsNotLinked: 'The documents weren’t linked to the tenant',
    fileNotUploaded: 'The file wasn’t uploaded',
    installmentsNotCreated: 'The installments weren’t created',
    installmentsNotUpdated: 'The installments weren’t updated',
    leaseNotLinked: 'The lease was uploaded but wasn’t linked to the tenant',
    leaseNotUnlinked: 'The lease wasn’t removed',
    moveOutNotRecorded: 'The move-out wasn’t recorded',
    paymentNotDeleted: 'The payment wasn’t deleted',
    paymentNotRecorded: 'The payment wasn’t recorded',
    receiptNotRecorded: 'The payment wasn’t recorded',
    undoNotSaved: 'The undo wasn’t saved',
  } as Record<string, string>,

  // ── Η καρτέλα: τίτλος, λίστα, κάρτες ────────────────────────────────────
  sub: 'Current and past leases, with each tenant’s file',
  more: 'More',
  menu: {
    lease: ['Draft a lease', 'A private agreement, signed by both sides.'],
    decl: ['Lease declaration', 'The fields of the declaration to AADE, the Greek tax authority, checked and ready to copy.'],
    xlsx: ['Export to Excel', 'All tenants in a spreadsheet. The file is in Greek, as your accountant needs it.'],
  } as Record<string, readonly [string, string]>,
  newTenant: 'New tenant',
  searchLabel: 'Search tenants',
  searchHint: 'Name, tax number or phone',
  segLabel: 'Which tenants are shown',
  segs: { all: 'All', current: 'Current', past: 'Past' } as Record<string, string>,
  empty: ['No tenants yet', 'With a tenant added, you see the lease, rent, deposit, damages and renewal here.'],
  noMatch: ['No tenants found', 'Change the filter or the search.'],
  openCard: (name: string) => `Open file: ${name}`,
  period: (from: string, to: string) => `${from} to ${to}`,
  noPeriod: 'no lease period',
  afm: (afm: string) => `AFM ${afm}`,
  badge: { overdue: 'Overdue', past: 'Past', ended: 'Ended', current: 'Current', declared: 'Payment reported' },
  actionsFor: (name: string) => `Actions for ${name}`,
  deleteTenant: 'Delete tenant',
  strip: { rent: 'Rent', deposit: 'Deposit', overdue: 'Overdue' },
  pendingRent: (amount: string, from: string) => `Rent goes to ${amount} from ${from}`,
  endsIn: (d: number) => `Lease ends in ${days(d)}`,
  history: ['Tenant history', 'Monthly rent for each lease'],
  /** Ο τίτλος της κάρτας «Ενοίκιο: πληρωμή μέσω τράπεζας» (RentBankPanel). */
  bankCard: 'Rent: bank transfer payment',
  /** Η ίδια κάρτα, το σώμα της. Η απόδειξη της τράπεζας μένει στα ελληνικά. */
  bank: {
    month: (m: number, y: number) => `${MONTHS_EN[m - 1] ?? ''} ${y}`,
    ibanBad: 'Check the IBAN. A Greek IBAN starts with GR and has 27 characters.', irisBad: 'Check the IRIS mobile number. It has 10 digits and starts with 69.',
    payeeMissing: 'Enter the account holder’s name as the bank has it.', payeeFailed: 'Not saved. Try again.', payeeSaved: 'The collection account was saved.',
    needsDpa: 'Not recorded: you need to accept the data processing agreement.', failed: 'Not recorded. Try again.', proofFailed: 'The bank proof wasn’t saved, so nothing changed. Try again.',
    undone: 'The match was undone.', noLines: 'No transactions were found in the file. Check that it is an account statement.', seenFailed: 'The previous matches couldn’t be read. Try again.',
    settled: (n: number) => `${count(n, 'month', 'months')} paid, from the bank statement.`, undo: 'Undo', noRent: 'The file has no deposits that look like rent.',
    tooBig: 'The file is too large for an account statement.', unread: 'The file couldn’t be read. Download the statement again as CSV or Excel.',
    none: 'None', column: (i: number) => `Column ${i}`, reading: 'Reading…', upload: 'Upload bank statement', fileLabel: 'Account statement',
    intro: 'The account your tenant pays into. Enter the name exactly as the bank has it: the tenant’s bank checks it against the IBAN.',
    iban: 'IBAN for rent', payee: 'Account holder', iris: 'Mobile number for IRIS (optional)',
    irisHint: (max: string) => `For individuals who don’t rent through a business. You can receive up to ${max} a day in total, in the account linked to IRIS.`,
    cancel: 'Cancel', saving: 'Saving…', save: 'Save', account: 'Collection account', change: 'Change', addPayee: 'Add account holder',
    empty: 'Your tenant sees where to pay once you set the account.', setAccount: 'Set collection account',
    mapIntro: 'We didn’t recognize the columns in the file. Show us which is which:', date: 'Date', amount: 'Amount', details: 'Details', payer: 'Payer', read: 'Read',
    already: (n: number) => `${count(n, 'transaction', 'transactions')} in the file had already been recorded.`,
    otherAmount: ['A different amount from the installment (', '), so it wasn’t recorded.'], sameAmount: 'Same amount, with no reference or payer name.', no: 'No', yes: 'Correct',
    deposit: 'Deposit', whose: 'Same amount as an open month. Whose payment is it?', paid: 'Paid', proof: 'Receipt',
  },

  // ── Η σύνοψη ────────────────────────────────────────────────────────────
  summary: {
    aria: 'Lease summary',
    rent: 'Monthly rent',
    leases: (n: number) => count(n, 'active lease', 'active leases'),
    overdue: 'Overdue',
    installments: (n: number) => count(n, 'installment', 'installments'),
    nothingOwed: 'nothing owed',
    deposits: 'Deposits held',
    past: 'Past tenants',
  },

  // ── Το ντοσιέ ───────────────────────────────────────────────────────────
  dossier: {
    aria: (name: string) => `Tenant file: ${name}`,
    edit: 'Edit',
    handover: 'Handover',
    movedOut: 'Moved out',
    tabs: { overview: 'Overview', lease: 'Lease and deposit', condition: 'Damage and repairs', legal: 'Legal and tax', comm: 'Communication', docs: 'Documents' } as Record<string, string>,
    pastNote: (moveOut: string | null) => `Past tenant${moveOut ? `: moved out ${moveOut}` : ''}. The file is kept for the property’s history.`,
    dueDay: (day: number) => [`You expect the rent on the `, `${ord(day)}`, ` of each month. Monthly installments are created automatically from the lease start.`] as const,
    leasePdf: 'Lease (PDF)',
    uploaded: 'Uploaded lease',
    remove: 'Delete',
    openPdf: 'Open PDF',
    uploading: 'Uploading…',
    replacePdf: 'Replace PDF',
    uploadHint: 'Upload the lease as a PDF',
    pickPdf: 'Choose PDF',
    external: 'External link',
    openLink: 'Open link',
    noExternal: 'No external link yet. Add one from “Edit”, under “Documents” (Google Drive, Dropbox and so on).',
  },

  // ── Μηνύματα της καρτέλας ───────────────────────────────────────────────
  toast: {
    closeUnsaved: 'The details you entered will be lost.',
    docNeedsDpa: 'The document wasn’t uploaded: you need to accept the data processing agreement first.',
    docUploaded: 'Document uploaded',
    docFailed: 'The document wasn’t uploaded. Try again.',
    declRef: (err: string) => `Lease declaration number: ${err}`,
    saveNeedsDpa: 'The details weren’t saved: you need to accept the data processing agreement first.',
    ourSchema: (msg: string) => `Saving failed because of an error on our side, not something you did. What you entered is still on the screen. Technical detail: ${msg}`,
    ourRls: (msg: string) => `Saving failed because of a permissions error on our side. What you entered is still on the screen. Technical detail: ${msg}`,
    saveFailed: (msg: string) => `Saving failed: ${msg}`,
    unknown: 'Unknown error',
    teamInstalments: 'Saved. The owner’s installments don’t change by themselves.',
    noInstallments: (err: string) => `The tenant was saved, but the rent installments weren’t created. ${err}`,
    saved: 'Saved',
    added: 'Tenant added',
    movedOut: 'The tenant moved to the history',
    del: (name: string) => `Delete “${name}” for good? Their payments, which count toward income, their damages and the uploaded lease are deleted with them.`,
    delLabel: 'Delete for good',
    deleted: 'Tenant deleted',
    notDeleted: 'The tenant wasn’t deleted',
    nothingDeleted: 'Nothing was deleted.',
    filesLeft: 'The tenant was deleted, but the lease wasn’t removed from the files',
    pdfUploaded: 'PDF uploaded',
    pdfNotOpened: 'The PDF didn’t open. Try again.',
    pdfDeleted: 'The PDF was deleted',
    purge: {
      tenant_not_found: 'The tenant wasn’t found. Maybe it was already deleted or you don’t have access to it. Nothing was deleted.',
      tenant_not_deletable: 'You don’t have permission to delete this tenant. Nothing was deleted.',
      payments_not_deletable: 'You don’t have permission to delete this tenant’s payments, so nothing was deleted. Ask the account owner to delete it.',
      damages_not_deletable: 'You don’t have permission to delete this tenant’s damage records, so nothing was deleted. Ask the account owner to delete it.',
    } as Record<string, string>,
  },

  // ── Η φόρμα ─────────────────────────────────────────────────────────────
  form: {
    edit: 'Edit tenant',
    add: 'New tenant',
    sub: 'We ask only for what matters for this lease. Each field says why.',
    cancel: 'Cancel',
    saving: 'Saving…',
    saveChanges: 'Save changes',
    addTenant: 'Add tenant',
    who: 'Who the tenant is',
    lease: 'The lease',
    duration: 'Length',
    dayUnit: (n: number) => (n === 1 ? 'day' : 'days'),
    rentTitle: 'The rent',
    dueDay: (day: number) => ord(day),
    viaBank: 'Through a bank',
    pending: (amount: string, from: string) => `A rent change to ${amount} from ${from} is pending, from a signed notice. Changing the rent here cancels it.`,
    cash: (rate: string) => `Collecting in cash loses the ${rate} standard deduction, and the tax is worked out on 100% of the gross rent.`,
    oldServices: (n: number) => `You have ${count(n, 'service line', 'service lines')} from an earlier setup. They don’t show for an unfurnished home but are kept; change the furnishing to “Furnished” to see them.`,
    externalLink: 'External link',
    signedLease: 'Signed lease',
    signedLeaseHint: 'PDF or image, stored with the property’s documents',
    moreFields: 'More fields',
    moreLabel: 'More',
    optional: (n: number) => (n === 1 ? 'optional field' : 'optional fields'),
    professionHint: 'Engineer',
    idDocType: 'Document type',
    idDocNumber: 'Document number',
    idScan: 'Scanned ID card or passport',
    idScanHint: 'PDF or image',
    returnDate: 'Return date',
    returnAmount: 'Returned amount',
    parkingIncluded: 'Included in the rent',
    parkingExtra: 'Charged separately',
    parkingPrice: 'Monthly price',
    perksHint: 'Storage room, garden…',
    errors: { full_name: 'The full name is required', afm: 'The AFM isn’t valid. Check the 9 digits.', lease_end: 'The end date can’t be before the start date.', lease_category: 'The type of lease (residential or commercial) is required' } as Record<string, string>,
  },

  /** Ο επεξεργαστής υπηρεσιών (ServicesEditor). */
  services: {
    intro: 'One line for each recurring cost you agreed on: cleaning, boiler service, TV subscription, internet. Whatever is charged to the tenant is added to the monthly installment automatically.',
    desc: 'Description',
    descHint: 'Boiler service',
    cost: 'Cost per month',
    who: 'Who pays',
    removeTitle: 'Remove line',
    remove: 'Remove',
    add: 'Add line',
    you: 'You pay / month',
    tenant: 'Tenant pays / month',
  },

  /** Η ειδοποίηση ΠΕΑ σε νέα μίσθωση (lib/property/peaExpiry.ts, leasePeaNotice). */
  pea: {
    title: 'A valid energy performance certificate (PEA) is needed',
    why: `For a new lease the PEA is shown and handed to the tenant, and its number goes on the lease declaration (${PEA_REF}).`,
    missing: 'We have no PEA expiry date on file for this property.',
    missingAction: 'If you already have one, add its number and expiry date in the property details or scan the certificate.',
    expiresBefore: (date: string) => `The PEA we have on file expires on ${date}, before the lease starts.`,
    expired: (date: string) => `The PEA we have on file expired on ${date}.`,
    expiredAction: 'If you already have a newer one, add the new expiry date in the property details or scan the certificate.',
    ref: 'For reference: ',
    registry: 'Building Inspection Registry (buildingcert.gr)',
  },

  // ── «Από την αγγελία στο μισθωτήριο» (LeasePath, lib/rent/leasePath.ts) ──
  path: {
    title: 'From listing to lease',
    guide: { label: 'Every step in detail', href: '/en/guides/from-listing-to-lease-greece' },
    progress: (done, total) => `${done} of ${total}`,
    steps: {
      pea: { title: 'Energy class', cta: 'Add' },
      lease: { title: 'Lease', cta: 'Draft' },
      declaration: { title: 'Lease declaration', cta: 'Prepare' },
      deposit: { title: 'Deposit', cta: 'Add' },
      rent: { title: 'First rent', cta: 'Record' },
    },
    vacantLease: { title: 'Lease', cta: 'It’s rented', note: 'Once you find a tenant' },
    note: (s, date) => {
      switch (s.key) {
        case 'pea':
          if (s.done) return `Valid until ${date}`;
          return s.late ? `Expired ${date}` : 'PEA for the listing';
        case 'lease':
          return s.done ? 'In your files' : 'Your details filled in';
        case 'declaration':
          if (s.done) return 'Recorded';
          if (!date) return 'By the end of next month';
          return s.late ? `Was due ${date}` : `Due ${date}`;
        case 'deposit':
          return s.done ? 'Recorded' : 'Amount and date paid';
        case 'rent':
          return s.done ? 'Received' : 'With a receipt';
      }
    },
  } satisfies LeasePathWords as LeasePathWords,

  // ── Κοινά κομμάτια (TabTenantParts) ─────────────────────────────────────
  missing: (n: number) => `${count(n, 'detail is', 'details are')} missing for the tax return:`,
  file: { uploading: 'Uploading…', pick: 'Choose file' },
  bars: {
    ontime: 'On time', late: 'Late', unpaid: 'Unpaid', paid: 'Paid',
    late_by: (n: number) => ` (late by ${days(n)})`,
    empty: ['No payments yet', 'The 12-month chart starts with the first payment.'],
  },
  alerts: {
    ended: 'The lease has ended: renew it or start the move-out',
    endsSoon: (d: number) => `The lease ends ${d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${days(d)}`}`,
    endsTalk: (d: number) => `The lease ends in ${days(d)}: start the renewal conversation`,
    ends: (d: number) => `The lease ends in ${days(d)}`,
    unpaid: (n: number) => `${f.fn(n)} unpaid rents`,
  },

  // ── Η επισκόπηση του ντοσιέ (DashboardView) ─────────────────────────────
  dash: {
    base: 'Base rent',
    total: 'Monthly total',
    ownerCosts: 'Owner costs',
    leaseEnd: 'Lease end',
    ended: 'Ended',
    open: 'Amounts owed',
    deposit: 'Deposit',
    howPays: 'How they pay',
    none: 'No installment has been recorded yet. Once the first payment is recorded, you’ll see here how many installments were paid and how late.',
    paidOf: (paid: number, all: number) => `${f.fn(paid)} of ${f.fn(all)}`,
    paidTail: ' installments paid',
    lateCount: ' late, average delay ',
    dayTail: ' day',
    daysTail: ' days',
    noLate: 'never late',
    overdueTail: ' overdue',
    overdueCard: 'Overdue installments',
    owes: 'owed ',
    history: 'Payment history, last 12 months',
    payments: 'Payments',
    rate: 'Paid in full',
    avgLate: 'Average delay',
    avgDays: (n: string) => `${n} days`,
    noDelay: 'None',
    received: 'Received',
    analysis: 'Tenant finances',
    grossYear: 'Gross rent per year',
    costsYear: 'Owner costs per year',
    netYear: 'Net income per year',
    openTotal: 'Total owed',
  },

  // ── Η είσπραξη (PaymentsView) ───────────────────────────────────────────
  pay: {
    received: 'Received',
    overdue: 'Overdue',
    installments: (n: number) => count(n, 'installment', 'installments'),
    pending: 'Pending',
    count: 'Installments',
    title: 'Rent ledger',
    dueDay: 'Due day',
    scan: 'Scan',
    scanFull: 'Scan a receipt',
    export: 'Excel',
    exportTitle: 'Export to Excel (.xlsx), in Greek',
    generate: 'Try again',
    close: 'Close',
    add: 'Record',
    greekNote: 'Receipts, statements, messages to the tenant and the Excel file are in Greek, as the tenant and your accountant need them.',
    missing: (n: number) => `${count(n, 'monthly installment is', 'monthly installments are')} missing from the lease and couldn’t be created.`,
    declared: (n: number) => `${count(n, 'payment', 'payments')} reported by the tenant`,
    declaredBody: 'The tenant reported a payment through the tenant portal. Confirm you received it to record it as paid.',
    confirmReceipt: 'Received',
    notReceived: 'Not received',
    amountIn: 'Amount received',
    partialRest: (rest: string) => `${rest} stays unpaid.`,
    partialSaved: (rest: string) => `Recorded. ${rest} left to pay`,
    partial: 'partial payment',
    rest: 'balance',
    splitMonth: (rest: string) => `Part of this month is already paid. ${rest} is left: enter up to that amount.`,
    monthPaid: 'This month is already paid. To change it, undo the payment first.',
    notReceivedAsk: 'The payment didn’t arrive? The installment goes back to owed, for the tenant too.',
    stale: (n: number, target: string, split: string) => `${count(n, 'pending installment doesn’t', 'pending installments don’t')} match the current amount (${target}${split}).`,
    split: (rent: string, services: string) => `: rent ${rent} + services ${services}`,
    updatePending: 'Update pending',
    month: 'Month',
    year: 'Year',
    amount: 'Amount',
    method: 'Payment method',
    paid: 'Paid',
    paidDate: 'Payment date',
    note: 'Note',
    optional: 'optional',
    cancel: 'Cancel',
    saving: 'Saving…',
    record: 'Record',
    empty: 'No installments yet',
    emptyReady: 'They’re created automatically from the lease.',
    emptyNeeds: 'Set the lease start and the monthly rent to create installments automatically.',
    cols: ['Period', 'Amount', 'Status', 'Method', 'Payment date', 'Due', 'Actions'] as readonly string[],
    rentPlus: (rent: string, services: string) => `rent ${rent} + services ${services}`,
    reportedByTenant: 'Reported by the tenant',
    markPaid: 'Paid',
    undo: 'Undo',
    request: 'Payment request',
    statement: 'Statement',
    receipt: 'Receipt',
    email: 'Email',
    del: 'Delete',
    delAsk: 'Delete this payment?',
    markTitle: 'Mark as paid',
    receiptLink: 'Receipt link (optional)',
    reqSub: (rent: string, services: string) => ` (rent ${rent} + services ${services})`,
    markSettled: 'Mark as paid',
    qrAlt: 'Payment QR code',
    qrHint: 'Scan with a banking app to pre-fill the transfer.',
    iban: 'IBAN for payment',
    copied: 'Copied',
    copy: 'Copy',
    copyFail: 'The copy didn’t work. Select the IBAN and copy it by hand.',
    noIban: 'Add an IBAN for payment in the tenant’s details to create a QR code and pre-fill the transfer.',
    share: 'Share the request (in Greek)',
    copyText: 'Copy text',
    textCopied: 'Text copied',
    textCopyFail: 'The copy didn’t work. Select the text and copy it by hand.',
    scanTitle: 'Scan a receipt',
    analysing: 'Reading the document…',
    paymentReceipt: 'Payment receipt',
    docType: (t: string) => `Type: ${t}`,
    notReceipt: 'The document wasn’t recognized as a payment receipt. Choose an installment yourself before marking it.',
    noOpen: 'No open installment to match. The payment will be recorded as a new entry.',
    match: 'Match to installment',
    tooBig: (mb: number) => `The file is larger than ${mb} MB. Try a smaller photo.`,
    unreadable: 'This file can’t be read. Upload a photo (JPG, PNG) or a PDF.',
    scanFailed: 'The scan didn’t finish. Try again.',
    unclear: 'The document couldn’t be read. Try a clearer photo.',
    slow: 'The scan took too long. Check your connection and try again.',
    created: (n: number) => `Created ${count(n, 'installment', 'installments')}`,
    upToDate: 'The installments are up to date',
    synced: 'The pending installments were updated',
    markedPaid: 'Recorded as paid',
    fillAmount: 'Enter an amount',
    recorded: 'The payment was recorded',
  },

  // ── Η εγγύηση (DepositView) ─────────────────────────────────────────────
  deposit: {
    title: 'Deposit details',
    amount: 'Deposit amount',
    method: 'Paid by',
    paidOn: 'Paid on',
    status: 'Status',
    returned: 'Returned',
    held: 'Held',
    returnDate: 'Return date',
    gaveBack: 'You returned',
    kept: 'You kept',
    markReturned: 'Mark as returned',
    notIncome: 'The deposit isn’t your income: it isn’t part of your gross rent and isn’t taxed. You hold it and give it back.',
    whenTitle: 'When and on what terms it is returned',
    when: ['The deposit is returned when the lease ends ', ', based on the move-out date', ' (no end or move-out date set)', ', after ', 'checking for damage', ' and ', 'settling anything still owed', '.'] as readonly string[],
    heldRow: 'Deposit held',
    unpaid: 'Unpaid rent',
    damages: 'Chargeable damage',
    net: 'Net to return (estimate)',
    netNote: 'An estimate based on unpaid rent and the damage you marked as chargeable to the tenant. The final settlement happens at handover.',
  },

  // ── Επικοινωνία (CommView) ──────────────────────────────────────────────
  comm: {
    types: { call: 'Phone call', email: 'Email', sms: 'Text message', meeting: 'Meeting', note: 'Note' } as Record<string, string>,
    short: { call: 'Call', email: 'Email', sms: 'Text', meeting: 'Meeting', note: 'Note' } as Record<string, string>,
    quick: 'Quick contact',
    call: 'Call',
    email: 'Email',
    reminder: (d: number, stage: 0 | 1 | 2) => `Reminder: the lease ends in ${days(d)}, ${['ask for a renewal decision now', 'let the tenant know', 'start the renewal conversation'][stage]}`,
    history: 'Communication history',
    close: 'Close',
    add: '+ New entry',
    type: 'Type of contact',
    date: 'Date',
    outcome: 'Outcome',
    outcomeHint: 'Positive, negative…',
    summary: 'Summary *',
    summaryAria: 'Summary of the contact',
    summaryHint: 'What was said…',
    cancel: 'Cancel',
    saving: 'Saving…',
    save: 'Save',
    loading: 'Loading…',
    loadErrTail: ' Until it loads we can’t tell whether the history is empty: don’t record again a contact that may already be there.',
    empty: ['No contact yet', 'Record calls, messages and visits. The history with the tenant stays in one place.'],
    delAsk: 'Delete this entry?',
    del: 'Delete',
  },

  // ── Νομικά και φόρος (LegalTaxView) ─────────────────────────────────────
  legal: {
    gross: 'Annual gross rent',
    estimate: 'estimate',
    tax: 'Tax for this property',
    effective: (rate: string) => `effective rate ${rate} of gross rent`,
    duty: (rate: string) => `Digital Transaction Duty (${rate})`,
    net: (commercial: boolean) => (commercial ? 'Net after tax and duty' : 'Net after tax'),
    netSub: 'assuming you bear the whole duty',
    head: 'An estimate for this property, the same as on Overview. The tax brackets apply to all your rent together.',
    many: (n: string) => `You have ${n} properties with income: the tax is worked out once on all of them, and this is this property’s share.`,
    one: 'If you get a second property that earns rent, the total may move you into a higher bracket, so the tax won’t simply be the sum of the two estimates.',
    rentLine: (rent: string, category: string) => `Tenant’s rent ${rent}/month, lease type “${category}”`,
    viaBank: (rate: string, taxable: string, cash: boolean) => `, with a ${rate} standard deduction (taxable ${taxable})${cash ? ' because the rent is collected through a bank' : ''}.`,
    beforeBank: (rate: string, taxable: string, year: number, from: string) => `, with a ${rate} standard deduction (taxable ${taxable}). For tax year ${year} the deduction applies however the rent is collected; the bank requirement applies to rent from ${from}.`,
    reduced: (rate: string, full: string, taxable: string, from: string) => `, with a ${rate} standard deduction instead of ${full} (taxable ${taxable}): for rent collected in cash from ${from}, the deduction isn’t given.`,
    none: (full: string) => `. Because the rent isn’t recorded as collected electronically, the ${full} standard deduction doesn’t apply and the whole gross rent is taxed.`,
    title: (year: number) => `Income tax on rent (${year})`,
    cols: ['Income bracket', 'Rate'] as readonly string[],
    over: (amount: string) => `Over ${amount}`,
    here: 'here',
    calc: (taxable: string, gross: string, deduction: string, all: string, tax: string) => `The tax is worked out bracket by bracket on the taxable income (${taxable} = gross ${gross}${deduction}${all}), ${tax} in total for this property. Confirm the final return with an accountant or AADE.`,
    minus: (rate: string) => ` minus the ${rate} standard deduction`,
    allProps: (amount: string) => `; all properties together ${amount}`,
    duties: 'Obligations and framework',
    declTitle: 'AADE, lease declaration',
    decl: (start: string | null, due: string | null) => `Every new lease, and every change to or end of a lease, is declared online to AADE, the Greek tax authority, by the end of the month after the start or the change.${start && due ? ` For a start on ${start}, the deadline is ${due}.` : ''} Without the declaration the lease isn’t recognized for tax. After you file, the tenant (and any co-owners) is notified through myAADE or by email and has 30 days to accept or reject it; otherwise it counts as accepted (in force from 02/06/2025). Let them know in good time. Confirm the exact deadline with AADE (link below).`,
    bankTitle: 'Collecting through a bank',
    bankYes: (rate: string, taxable: string, gross: string) => `The rent is collected through a bank, so the ${rate} standard deduction applies and ${taxable} is taxed instead of ${gross}.`,
    bankNo: (from: string, rate: string, gross: string, reduced: string) => `The rent is recorded as not collected through a bank. From ${from} (Law 5222/2025), the ${rate} standard deduction will require collection through a bank; without it 100% of the gross rent will be taxed, that is ${gross} instead of ${reduced}. For tax years 2025-2026 the deduction applies as usual; add an IBAN for rent in the lease details in good time.`,
    cpiTitle: 'CPI rent increase',
    cpi: (tab: string) => `The rent is increased however and whenever the lease’s rent increase clause says, usually based on ELSTAT’s consumer price index (CPI). Use the “Rent increase” action in the “${tab}” tab, under “Reports and actions”.`,
    cpiShort: ' If a home was let for less than three years without a rent increase clause, the law (Article 2, Law 1703/1987) provides a yearly increase equal to 75% of the CPI change until three years are up; with a low or negative CPI the rent stays practically the same. Check how it applies to your lease.',
    raiseTitle: 'Legal rent increase',
    raiseCommercial: (year: number, cap: string) => `For existing commercial leases (Presidential Decree 34/1995), the increase for ${year} can’t exceed ${cap} of the ${year - 1} rent, even if market prices rose more. By the prevailing reading, it doesn’t apply to a new lease signed in ${year}.`,
    raiseHome: (cap: string) => `During an active residential lease you can’t raise the rent on your own, unless there is an explicit rent increase clause (for example CPI or a fixed percentage). A new, higher rent only comes with a new agreement the tenant also accepts. There is no general state cap on residential rents (the ${cap} cap applies only to commercial leases).`,
    minTitle: 'Minimum length and deposit',
    minCommercial: 'A commercial lease has a legal minimum length of three years.',
    minHome: 'A residential lease is protected for at least three years, even if a shorter term is agreed.',
    deposit: (amount: string) => ` The deposit${amount ? ` (${amount})` : ''} is returned when the lease ends, after checking for damage.`,
    dutyTitle: 'Digital Transaction Duty',
    dutyCommercial: (rate: string, gross: string, year: string, month: string) => `Commercial lease: ${rate} of the rent, the duty that replaced stamp duty at the same rate (Article 6, Law 5177/2025). For annual rent of ${gross} it comes to ${year} a year, or ${month} a month. You declare and pay it to the state as the landlord; who bears the cost is set by the lease, and it is usually charged to the tenant. It isn’t owed if the lease is lawfully subject to VAT.`,
    dutyHome: 'Residential lease: no Digital Transaction Duty is owed.',
  },

  // ── Φθορές (DamagesView) ────────────────────────────────────────────────
  damages: {
    delAsk: 'Delete this damage record?',
    del: 'Delete',
    noDate: 'No date',
    leaseYear: (n: number) => `Lease year ${n}`,
    total: 'Total cost',
    charged: 'Charged to tenant',
    open: 'Repairs pending',
    title: 'Damage and repairs',
    close: 'Close',
    add: '+ New record',
    date: 'Date',
    cost: 'Cost',
    chargeTenant: 'Charge to the tenant',
    desc: 'Description *',
    descHint: 'Damaged kitchen counter',
    repaired: 'Repaired',
    repairedOn: 'Repair date',
    note: 'Note',
    optional: 'optional',
    cancel: 'Cancel',
    saving: 'Saving…',
    save: 'Save',
    record: 'Record',
    empty: ['No damage or repairs yet', 'Record each damage with a photo and cost. It backs up whatever you keep from the deposit.'],
    repairedBadge: (date: string) => `Repaired${date ? ` ${date}` : ''}`,
    pending: 'Pending',
    edit: 'Edit',
  },

  // ── Αιτήματα βλάβης (MaintenanceView) ───────────────────────────────────
  maint: {
    status: { new: 'New', in_progress: 'In progress', done: 'Done' } as Record<string, string>,
    updated: 'The request was updated',
    doneCost: 'Done and recorded in expenses',
    done: 'Done',
    toDamage: 'Recorded as damage',
    delAsk: 'Delete this request?',
    assigned: 'Assignment saved',
    title: 'Repair requests',
    intro: 'Requests the tenant sends through the tenant portal. Manage their status and, if it is damage, record it in the damage history.',
    photoErrTail: ' The requests show as usual; only their photos are missing, which are the main way to judge whether a technician is needed.',
    empty: ['No repair requests yet', 'Requests from the tenant portal appear here.'],
    resolved: (date: string) => ` · resolved ${date}`,
    photoAlt: 'Photo of the fault',
    photosMissing: 'Some photos of this request were not found in storage.',
    assignedTo: 'Assigned to: ',
    contractor: 'Contractor or technician',
    contractorHint: 'For example: plumber’s name',
    contact: 'Phone or email',
    fromContacts: 'From your contacts',
    cancel: 'Cancel',
    save: 'Save',
    costAsk: 'Cost of the work? If you fill it in, it is recorded in the property’s expenses automatically.',
    cost: 'Cost',
    optional: 'Optional',
    complete: 'Complete',
    assign: 'Assign',
    assignTo: 'Assign to a contractor',
    whatsapp: 'WhatsApp the contractor',
    message: 'Message the contractor',
    recordDamage: 'Record as damage',
    del: 'Delete',
    history: 'Property history',
    count: (n: number) => count(n, 'request', 'requests'),
    greekNote: 'Messages to the contractor are in Greek.',
  },

  // ── Αναπροσαρμογή (RentAdjustView) και ανανέωση (RenewalView) ───────────
  adjust: {
    source: (date: string) => `ELSTAT, consumer price index change · last updated ${date}`,
    monthYear: monthYearEn,
    period: (ym: string) => {
      const [y, m] = ym.split('-').map(Number);
      const endM = m === 1 ? 12 : m - 1, endY = m === 1 ? y - 1 : y;
      return `${MONTHS_EN[m - 1]} ${y - 1} to ${MONTHS_EN[endM - 1]} ${endY}`;
    },
    /** «the 3% cap of Article 59, Law 5255/2025 for 2026». */
    capPhrase: (rate: string, law: string, year: string) => `the ${rate} cap of ${firstArticleEn(law)}, ${lawEn(law)} for ${year}`,
    capLine: (basis: string, pct: string, phrase: string) => `${basis} ${pct}: ${phrase} applies`,
    basis: { custom: 'Lease percentage', cpi75: '75% of CPI', cpi: 'CPI' } as Record<string, string>,
    capNote: (commercial: boolean, phrase: string) => ` ${commercial ? 'For this existing commercial lease' : 'For an existing commercial lease'}, ${phrase} also applies.`,
    whatTitle: 'What the consumer price index (CPI) is',
    what: ['The ', 'consumer price index (CPI)', ' is the official index ELSTAT, Greece’s statistics authority, uses to measure the yearly change in the cost of living. The rent is increased however and whenever the lease’s rent increase clause says, which sets the percentage or the index and how often.'] as readonly string[],
    facts: [['Legal basis', 'Lease clause'], ['How often', 'As the lease says'], ['Latest index', '']] as readonly (readonly [string, string])[],
    check: 'Check at the source',
    expired: (date: string) => `The lease ended on ${date}. Renew it before any rent increase.`,
    expiring: (d: number, date: string) => `The lease ends ${d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${days(d)}`} (${date}).`,
    calc: 'Rent increase calculator',
    current: 'Current monthly rent',
    ends: (date: string) => `Ends: ${date}`,
    month: 'Effective month',
    monthOpt: (month: string, idx: string | null) => (idx === null ? `${month}, no index` : `${month}, CPI ${idx}`),
    noIndex: (month: string, latest: string) => `For ${month} we have no published index yet. The latest we have is for ${latest}. Enter the percentage your lease sets. The notice will state it as a percentage you set, not as ELSTAT data.`,
    custom: 'Lease percentage',
    share75: '75% of the change (commercial lease)',
    pct: 'Increase percentage (%)',
    pctAria: 'Increase percentage',
    pctHint: 'As the lease states it, for example three and a half.',
    historyTitle: 'CPI: consumer price index, the basis for rent increases',
    history: 'CPI history',
    currentShort: 'Current rent',
    newRent: 'New rent',
    rowPct: (custom: boolean, idx: string, share75: boolean) => (custom ? 'Lease percentage' : `CPI ${idx}${share75 ? ' (75%)' : ''}`),
    applied: 'Applied (legal cap)',
    perMonth: 'Change per month',
    perYear: 'Change per year',
    customNote: 'A percentage you set based on the lease. The notice will state it as such.',
    capped: (line: string, rent: string, uncapped: string) => `${line}. The new rent is ${rent} instead of ${uncapped}. The notice says the same.`,
    needsType: (home: string, line: string, commercial: string) => `The lease isn’t marked as residential or commercial. For a residential lease the new rent is ${home}. If it is an existing commercial lease, ${line} and the new rent is ${commercial}. Set the lease type in the tenant’s details to print the notice.`,
    setTypeFirst: 'Set the lease type first',
    print: 'Print the rent increase notice (in Greek)',
    pctFirst: 'Enter the increase percentage first',
    noOrigin: 'The notice goes to another person and stays in their records. We don’t print it with a figure that has no source. Enter the lease percentage or choose an effective month with a published index.',
    links: 'Obligations and links',
  },
  renewal: {
    basisMarket: (perSqm: string, sqm: string) => `based on the average price of ${perSqm}/m² in the area times the property’s ${sqm} m²`,
    cpiTitle: 'Based on CPI',
    current: 'Current rent',
    withCpi: (month: string, pct: string) => `With CPI ${month} (${pct})`,
    cpiLabel: 'With CPI',
    noIndex: 'no confirmed index',
    cpiNote: ['Yearly increase based on CPI, ', 'if the lease provides for it', '. It isn’t a cap: there is no general state limit on residential rents. '] as readonly string[],
    marketTitle: 'Based on the market / area',
    avg: (n: number) => `Average price per m² (${count(n, 'comparable', 'comparables')})`,
    mine: (sqm: string) => `× your ${sqm} m²`,
    gap: 'Current rent difference',
    below: 'The current rent is below the area estimate for your size. Any increase in an active residential lease only happens through a rent increase clause or a new agreement.',
    above: 'The current rent is at or above the area estimate for your size.',
    noComps: (tab: string) => `No comparable rents are recorded for the area, so we don’t suggest an amount. You can see what your area fetches in the “${tab}” tab.`,
    noSqm: (n: number) => `There ${n === 1 ? 'is 1 comparable' : `are ${n} comparables`}, but the property has no floor area recorded. Without your m², the area average says nothing about your property, so we don’t suggest an amount.`,
    compsNoSqm: (n: number) => `The ${count(n, 'comparable has', 'comparables have')} no floor area, so there is no price per m². Without it, a raw average would compare unlike properties.`,
    untilThen: ' Until then, use the proposal based on the law (CPI).',
    proposal: 'Renewal proposal to send',
    noBasis: 'There is no basis for a proposed amount: no price per m² from comparables and no confirmed CPI. Enter a percentage in the calculator below to draft a notice.',
    greekNote: 'The proposal text is in Greek, as the tenant will read it.',
    copy: 'Copy',
    email: 'Email',
    variance: (range: string | null, mine: string | null) => `Careful with the comparison: ${[range, mine].filter(Boolean).join(' and ')}. Price per m² isn’t linear in size; check the listings before you send a proposal.`,
    range: (min: number, max: number) => `the comparables range from ${min} to ${max} m²`,
    mineVs: (mine: number, avg: number) => `your property is ${mine} m² while their average is ${avg} m²`,
  },

  // ── «Είσπραξη ενοικίου» από την Επισκόπηση (RentReceived) ────────────────
  received: {
    title: (n: number) => (n === 1 ? 'Rent received' : 'Rents received'),
    footer: (tab: string) => `Record a partial payment or a different amount in the “${tab}” tab.`,
    cancel: 'Cancel',
    recording: 'Recording…',
    /** Η γραμμή «Ενοίκιο Ιανουαρίου 2026» (lib/home/cash.ts), από τη δόση και όχι από το ελληνικό κείμενο. */
    line: (year: number | null | undefined, month: number | null | undefined) => (month && month >= 1 && month <= 12
      ? `Rent for ${MONTHS_EN[month - 1]}${year ? ` ${year}` : ''}`
      : 'Rent'),
    due: (date: string) => `Due ${date}`,
    late: (n: number) => `${days(n)} late`,
    selectAll: (n: number) => `Select all (${n})`,
    clearAll: 'Clear all',
    group: 'Installments to record',
    date: 'Date received',
    method: 'How it was paid',
    cashWarning: (from: string, rate: string) => `From ${from} (Law 5222/2025), the ${rate} standard deduction will require rent to be collected through a bank or electronic payment; with cash it will be lost. For rent collected before then, the deduction applies as usual.`,
    /** lib/home/rentReceipt.ts: recordLabel, receiptNote. */
    recordLabel: (n: number, total: string) => (n === 0 ? 'Record' : n === 1 ? `Record · ${total}` : `Record ${n} installments · ${total}`),
    note: (done: number, asked: number) => (done === 0
      ? 'The payment wasn’t recorded'
      : done === asked
        ? (asked === 1 ? 'The payment was recorded' : `Recorded ${asked} installments`)
        : `Recorded ${done} of ${asked} installments. The rest stay open.`),
  },
};

/** Η μορφή του λεξικού. */
export type TenantsEn = typeof TENANTS_EN;
