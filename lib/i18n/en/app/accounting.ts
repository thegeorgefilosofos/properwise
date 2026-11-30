// ═══════════════════════════════════════════════════════════════════════════
// Η ΛΟΓΙΣΤΙΚΗ ΣΤΑ ΑΓΓΛΙΚΑ (φάση 5)
// ─────────────────────────────────────────────────────────────────────────
// Ο μετρητής «Έτοιμη για τον λογιστή» (lib/accounting/yearReady.ts, ίδιος στη
// Λογιστική και στην κορυφή της αρχικής), το αρχείο για τον λογιστή
// (YearReadyCard), το πακέτο ανά ΑΦΜ (MeetingPackCard), η σύγκριση με το
// προσυμπληρωμένο Ε2 (E2ReconcileCard, E2PrefilledImport) και η κεφαλίδα της
// Λογιστικής: μενού αναφορών, επιλογέας χρονιάς, άδεια χρονιά, αποτυχημένη
// ανάγνωση και η κάρτα του συνδέσμου λογιστή. Οροι από το
// docs/i18n/GLOSSARY-EN.md §4.
//
// ΤΙ ΜΕΝΕΙ ΕΛΛΗΝΙΚΟ, ΕΠΙΤΗΔΕΣ. Ό,τι φεύγει προς τον λογιστή ή την ΑΑΔΕ: το
// αρχείο της χρονιάς (CSV, Pylon), το πακέτο ανά ΑΦΜ, το Ε2 σε Excel και οι
// αναφορές PDF. Η οθόνη το λέει στα αγγλικά δίπλα στο κουμπί.
//
// Ποσά και ημερομηνίες με τους ίδιους μορφοποιητές με τα ελληνικά
// (lib/i18n/en/app/format.ts). Ποσοστά, ψηφία και ονόματα πακέτων από τις
// σταθερές τους, ποτέ με το χέρι.
// ═══════════════════════════════════════════════════════════════════════════
import { APP_FMT } from '@/lib/i18n/en/app/format';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import type { PlanId } from '@/lib/billing/plans';
import type { YearReadyEn } from '@/lib/accounting/yearReady';
import type { E2ReconcileEn } from '@/lib/billing/e2Reconcile';

const f = APP_FMT;
const count = (n: number, one: string, many: string) => `${f.fn(n)} ${n === 1 ? one : many}`;
const props = (n: number) => count(n, 'property', 'properties');
const plan = (id: PlanId) => PLAN_COPY_EN[id].name;

/** Ο,τι φεύγει προς τον λογιστή μένει ελληνικό· η οθόνη το λέει μία φορά. */
const GREEK_FILE = 'The file is in Greek, as AADE and your accountant need it.';

/**
 * Τα δικαιολογητικά του φακέλου (lib/accounting/dossier.ts), ανά αναγνωριστικό.
 * Το τεστ δύο γλωσσών ελέγχει ότι κάθε γραμμή του καταλόγου έχει εδώ τίτλο.
 */
const DOCS: Record<string, string> = {
  atak: 'The property’s ATAK (its tax ID number)',
  enfia: 'ENFIA assessment notice',
  expenses: 'Summary of the year’s expenses',
  e1_residence: 'Main residence details for form E1',
  e2: 'Form E2, the schedule of property income',
  e2_prefilled: 'Your pre-filled form E2, printed',
  lease_declaration: 'Lease declaration',
  lease_contract: 'Signed lease',
  rent_receipts: 'Rent receipts or bank transactions',
  unpaid_rent: 'Legal action for unpaid rent',
  ama: 'The property registry number (AMA)',
  short_stays: 'Short-term stay declarations',
  platform_statements: 'Annual platform statements',
  climate_levy: 'Climate crisis resilience fee',
  e2_short: 'Form E2 marked as short-term rental',
  e2_vacant: 'Form E2 marked as vacant, with the months',
  vacancy_proof: 'Proof the property was vacant',
  reno_invoices: 'Invoices with your tax number (AFM)',
  reno_permit: 'Small-scale works permit or engineer’s certificate',
  pea: 'Energy performance certificate (PEA), before and after',
  acquisition_cost: 'Proof of acquisition cost',
  legal_docs: 'Court documents with dates',
  legal_fees: 'Lawyer’s invoices',
  e3: 'Form E3, the statement of business figures',
  books_single: 'Income and expense book',
  vat_returns: 'Periodic VAT returns',
  efka: 'Social security (EFKA) contributions certificate',
  balance_sheet: 'Balance sheet',
  income_statement: 'Income statement',
  notes: 'Notes to the financial statements',
  form_n: 'Form N, the company tax return',
  e3_company: 'Form E3',
  gemi: 'Filing with the business registry (GEMI)',
  inventory_count: 'Physical inventory count at 31 December',
  e9: 'Form E9, your property register at AADE',
  loan_interest: 'Loan interest certificate',
};

const months = (n: number) => count(n, 'month', 'months');

/** Τα ευρήματα της σύγκρισης με το προσυμπληρωμένο Ε2 (lib/billing/e2Reconcile.ts). */
const E2_FIND_EN: E2ReconcileEn = {
  fix: { aade: 'Fix it on myAADE', app: 'Fix it in the app', check: 'Check with your accountant' },
  column: { 13: 'col. 13 (leased)', 14: 'col. 14 (given at no cost)', 15: 'col. 15 (own use)', 16: 'col. 16 (unpaid rent)' },
  months: (app, aade, d, perMonth, amount) => `The app counts ${months(app)}, AADE ${aade}: ${months(d)} × ${perMonth} = ${amount}.`,
  ownership: (aadeGross, pct, appGross) => `AADE shows the whole rent (${aadeGross}). Your share, ${pct}, is ${appGross}.`,
  platformFee: fees => `The difference equals the platform fee (${fees}). The platform reports gross amounts. If you recorded what reached your account, the fee is missing: it is an expense, not a reduction of income.`,
  climateLevy: levy => `The difference equals the climate crisis resilience fee you collected and paid over (${levy}). It isn’t your income.`,
  unpaid: unpaid => `You have ${unpaid} of unpaid rent. Form E2 declares what is owed, whether or not it was collected. It moves to col. 16 only with a payment order or a lawsuit.`,
  estimated: 'The app’s amount is an estimate from the monthly rent, not a record of payments.',
  columnText: (ours, theirs) => `The app puts the amount in ${ours}, AADE in ${theirs}.`,
  columnAction: 'the type of use decides the column and the tax.',
  whatEstimated: 'record the year’s actual rent and look at the comparison again.',
  whatOwnership: (gross, pct) => `declare only your share, ${gross}, with ${pct} in col. 12.`,
  whatPlatform: 'record the stays with the gross amount and the fee separately.',
  whatLevy: levy => `take the climate fee (${levy}) out of the gross amount.`,
  whatMonths: (n, gross) => `the lease dates give ${months(n)}; the gross amount is ${gross}.`,
  whatUnexplained: amount => `${amount} isn’t explained by the app’s details.`,
  whatDecide: 'the difference is explained, but the fix needs a decision.',
  gross: (app, aade, diff) => `Gross: the app ${app}, AADE ${aade}, difference ${diff}.`,
  monthsText: (app, aade, diff) => `Months: the app ${app}, AADE ${aade}, difference ${diff}.`,
  monthsAade: n => `in col. 10 write ${n}, the months the lease covers within the year.`,
  monthsApp: 'fill in the lease dates, so the months come from them.',
  share: (app, aade) => `Share: the app ${app}, AADE ${aade}.`,
  shareAction: pct => `AADE’s share comes from form E9. If form E9 is right, set ${pct} on the property.`,
  tenantAfm: (app, appOk, aade, aadeOk) => `Tenant’s tax number: the app ${app}${appOk ? '' : ' (invalid)'}, AADE ${aade}${aadeOk ? '' : ' (invalid)'}.`,
  tenantAfmApp: 'the tenant’s tax number isn’t valid. Use the one on the lease.',
  tenantAfmAade: 'the tax number on the lease declaration isn’t valid. Correct the declaration.',
  tenantAfmCheck: 'one of the two is wrong. Compare them with the lease.',
  declRef: (app, aade) => `Lease declaration number: the app ${app}, AADE ${aade}.`,
  declRefAction: ref => `AADE issues the number. Write ${ref} in the property’s lease declaration.`,
  power: (app, aade) => `Electricity supply number: the app ${app}, AADE ${aade}.`,
  powerAction: 'compare with the property’s electricity bill and fix whichever side differs.',
  missingInAade: (gross, n, hasAtak) => `Missing from AADE: the app has ${gross}${n ? ` for ${months(n)}` : ''}${hasAtak ? '' : ' (no ATAK in the app)'}.`,
  missingInAadeEstimated: 'the amount is an estimate. If there was no lease, change the property’s status.',
  missingInAadeAdd: hasAtak => `add the row to form E2${hasAtak ? '' : ' and fill in the ATAK in the app, so the rows can be matched'}.`,
  aadeRow: atak => (atak ? `ATAK ${atak}` : 'AADE row'),
  missingInApp: (gross, n, afm) => `Missing from the app: AADE shows ${gross}${n ? ` for ${months(n)}` : ''}${afm ? `, tenant ${afm}` : ''}.`,
  missingInAppAction: 'record the lease with its ATAK and the tenant’s tax number. If there was no such lease, ask for a correction on myAADE.',
  matches: (n, total) => `AADE and the app agree ${n === 1 ? 'on the one row' : `on all ${n} rows`}: ${total}.`,
  differences: (theirs, ours, n) => `AADE shows ${theirs}, the app ${ours}. ${n === 1 ? 'One row needs' : `${n} rows need`} fixing.`,
};

/** Ο μετρητής: ίδια βήματα, ίδια σειρά, αγγλικό κείμενο. */
const READY_EN: YearReadyEn = {
  firstProperty: 'Add your first property',
  addRent: name => `${name}: add the rent`,
  monthsUnpaid: (name, n) => `${name}: ${count(n, 'month', 'months')} with no rent recorded`,
  uncategorised: n => count(n, 'expense without a category', 'expenses without a category'),
  doc: id => DOCS[id],
  e9: n => `Bring in form E9: the ATAK is missing on ${props(n)}`,
  mydata: 'Connect myDATA, AADE’s electronic books, through your accountant',
  ready: year => `Your ${year} is ready for your accountant`,
  steps: n => `${count(n, 'step', 'steps')} to your accountant`,
};

export const ACCOUNTING_EN = {
  docs: DOCS,
  ready: READY_EN,
  e2Find: E2_FIND_EN,
  greekFile: GREEK_FILE,

  /** Η εικόνα του μετρητή (YearReadyMeter). */
  meter: {
    label: 'Ready for your accountant',
    yours: 'Your year',
    ring: (done: number, total: number) => `${f.fn(done)} of ${f.fn(total)} ready`,
    yourYear: (headline: string) => `Your year: ${headline}`,
    more: (n: number) => `${f.fn(n)} more`,
  },

  /** Το αρχείο της χρονιάς για τον λογιστή (YearReadyCard). */
  file: {
    button: 'File for your accountant',
    busy: 'Preparing…',
    title: 'In the format your accountant chose',
    withPack: 'Your accountant gets it with the pack.',
    failed: 'The file didn’t download. Try again.',
    doneByAccountant: 'Downloaded in the format your accountant works with.',
    done: 'Downloaded. It opens in any accounting program.',
  },

  /** Το πακέτο ανά ΑΦΜ (MeetingPackCard). */
  pack: {
    eyebrow: (year: number) => `Pack for your accountant · ${year}`,
    contents: 'One pack per tax number (AFM): a one-page summary, form E2, the comparison with AADE’s pre-filled E2, amounts and receipts per property, short-term rentals, what is missing, and the year’s file in your accountant’s format. The files are in Greek, as your accountant needs them.',
    ownersFailed: 'The properties’ tax numbers didn’t load. Open Accounting again in a moment.',
    noOwners: 'The pack is made per taxpayer’s tax number (AFM). Set the owner’s tax number in ',
    afm: (afm: string) => `Tax number ${afm}`,
    properties: props,
    sent: (date: string, size: string | null) => ` · sent to your accountant on ${date}${size ? `, ${size}` : ''}`,
    notSent: ' · not sent yet',
    missing: (n: number) => ` · ${f.fn(n)} missing`,
    preparing: 'Preparing',
    download: 'Download pack',
    sending: 'Sending',
    sendAgain: 'Send again',
    send: 'Send',
    noProperties: 'No properties found for this tax number.',
    downloaded: (year: number, files: number) => `The ${year} pack downloaded · ${count(files, 'file', 'files')}`,
    notPrepared: 'The pack wasn’t prepared. Try again.',
    shareFailed: 'The pack wasn’t sent. Try again.',
    sentOk: 'Pack sent. Your accountant finds it in their list.',
  },

  /** «Επεξεργασία στοιχείων» του ακινήτου (EditDetailsLink), μέσα σε πρόταση. */
  editLink: {
    fromMenu: 'Edit details, in the property’s menu',
    one: 'Edit details',
    oneTail: ' for the property',
    each: 'Edit details for each property: ',
    property: 'Property',
    more: (n: number) => ` and ${f.fn(n)} more`,
  },

  /** Η σύγκριση με το προσυμπληρωμένο Ε2 (E2ReconcileCard). */
  e2: {
    status: {
      match: 'Matches',
      differs: 'Differs',
      missing_in_aade: 'Missing from AADE',
      missing_in_app: 'Missing from the app',
      vacant: 'Vacant or no amount',
    } as Record<string, string>,
    source: { pdf: 'from a PDF', paste: 'by pasting', manual: 'by hand' } as Record<string, string>,
    exportFailed: 'The export didn’t finish. Try again.',
    nothingToExport: 'There is no property to export.',
    exported: (year: number, n: number) => `Form E2 ${year} downloaded · ${props(n)}. The file is in Greek, as AADE needs it.`,
    atakSaved: 'ATAK saved',
    atakNotSaved: 'The ATAK wasn’t saved',
    originalFailed: 'The original can’t be opened right now. Try again.',
    loadFailed: (year: number) => `Your details for form E2 ${year} didn’t load. That doesn’t mean they’re missing.`,
    retry: 'Try again',
    emptyTitle: 'Comparison with the pre-filled form E2',
    emptyHint: 'Once a property has an ATAK and recorded rent, you compare it here with the form E2 that AADE pre-fills, before you sign.',
    upload: 'Upload the pre-filled form E2',
    exporting: 'Exporting…',
    download: 'Download form E2 (in Greek)',
    downloadXlsx: 'Download form E2 (Excel, in Greek)',
    noAfmOne: 'One property without the owner’s tax number (AFM) is left out.',
    noAfmMany: (n: number) => `${props(n)} without the owner’s tax number (AFM) are left out.`,
    setIt: ' Set it in ',
    title: (year: number) => `Comparison with the pre-filled form E2 · ${year}`,
    intro: 'AADE, the Greek tax authority, sends form E2 pre-filled, often with mistakes. Upload it once and the app compares it, lease by lease, with your own details.',
    afmGroup: 'Taxpayer’s tax number',
    afmChip: (afm: string, n: number) => `Tax number ${afm} · ${props(n)}`,
    storedFailed: 'The saved pre-filled form didn’t load. That doesn’t mean it wasn’t uploaded.',
    perAfm: 'Form E2 is filed per tax number (AFM), and the comparison opens here once one is set. Set the owner’s tax number in ',
    notUploaded: (afm: string) => `The pre-filled form for tax number ${afm} hasn’t been uploaded yet.`,
    appHas: (amount: string, n: number) => `The app has ${amount} on ${props(n)}. You or your accountant can upload it.`,
    uploadShort: 'Upload form E2',
    aadeSays: 'AADE says',
    app: 'The app',
    difference: 'Difference',
    appAmount: (amount: string) => `App ${amount}`,
    notInApp: 'Not in the app',
    aadeAmount: (amount: string) => `AADE ${amount}`,
    notInAade: 'not at AADE',
    uploaded: (rows: number, source: string, byAccountant: boolean, date: string) =>
      `${count(rows, 'AADE row', 'AADE rows')} · uploaded ${source} ${byAccountant ? 'by your accountant' : 'by you'} on ${date}`,
    original: 'The original',
    replace: 'Replace',
    noAfmLeftOne: 'One property has no owner’s tax number (AFM) and is left out of the comparison.',
    noAfmLeftMany: (n: number) => `${props(n)} have no owner’s tax number (AFM) and are left out of the comparison.`,
    withoutAtak: 'Without an ATAK, AADE’s rows can only be matched by the tenant’s tax number.',
    atakSource: (digits: number) => ` The ATAK is ${digits} digits and is on form E9, your property register at AADE.`,
    fromE9: 'Fill in from form E9',
    searchPlaceholder: 'Name or address',
    searchLabel: 'Search properties without an ATAK',
    property: 'Property',
    digits: (n: number) => `${n} digits`,
    saving: 'Saving…',
    save: 'Save',
    noMatch: (q: string) => `No property matches “${q}”.`,
    fewer: 'Fewer',
    moreWithout: (n: number) => `+${props(n)} without an ATAK`,
    foot: 'Where the details don’t show which figure is right, you decide with your accountant. Here you see where they differ, why, and where to fix it.',
  },

  /** Το ανέβασμα του προσυμπληρωμένου Ε2 (E2PrefilledImport). */
  e2Import: {
    columns: ['Col. 13 · Leased', 'Col. 14 · Given at no cost', 'Col. 15 · Own use', 'Col. 16 · Unpaid rent'],
    pdfFailure: {
      encrypted: 'The PDF is password-protected and can’t be read. Copy the table from myAADE and paste it.',
      no_text: 'The PDF has no text: it is a scan or a photo. Copy the table from myAADE or fill in the rows by hand.',
      not_pdf: 'The file isn’t a PDF.',
    } as Record<string, string>,
    unreadRows: (n: number) => `Found ${count(n, 'row', 'rows')} with amounts, but none with an ATAK, tenant’s tax number or dates. Try entering it by hand.`,
    noTable: 'No form E2 table was found in the text. Copy the whole table, with its headings.',
    pdfUnread: 'The PDF couldn’t be read. Copy the table from myAADE and paste it.',
    pdfNotUploaded: 'The PDF didn’t upload. The rows are saved without the original.',
    notLinked: 'The link with the owner is no longer valid. Ask for a new link.',
    notSaved: 'The rows weren’t saved. Try again.',
    saved: (n: number, year: number) => `Saved ${count(n, 'row', 'rows')} of the ${year} pre-filled form`,
    title: (year: number) => `Pre-filled form E2 · ${year}`,
    subtitle: 'The rows of Table I as myAADE shows them, to compare with the app.',
    analyze: 'Analyze',
    continue: 'Continue',
    back: 'Back',
    saving: 'Saving…',
    saveRows: (n: number) => `Save ${count(n, 'row', 'rows')}`,
    sourceLabel: 'Where the pre-filled form comes from',
    sources: ['PDF', 'Paste', 'By hand'],
    pdfHint: (year: number) => `On myAADE, AADE’s online portal, open the E1 and E2 application, open your ${year} form E2 and print it to PDF. Upload the file here: the original stays in your files.`,
    reading: 'Reading…',
    pickPdf: 'Choose the PDF',
    pasteHint: 'On myAADE, select the whole form E2 table, with its Greek headings, copy it and paste it here.',
    pasteLabel: 'The pre-filled table',
    manualKnown: (n: number) => `You start with ${n === 1 ? 'the ATAK of the property' : `the ${n} ATAKs of the properties`} in the app. Next to each one, write what myAADE shows.`,
    manualBlank: 'Write one row for each row of Table I that myAADE shows.',
    afmLabel: 'Taxpayer’s tax number (AFM)',
    nineDigits: '9 digits',
    afmInvalid: 'Write the tax number of the taxpayer on the form E2: 9 digits, with a valid check digit.',
    afmUnknown: (afm: string, list: string) => `${afm} isn’t the owner’s tax number on any property in the app (${list}). The comparison will only show rows saved under those.`,
    afmClash: (theirs: string, ours: string) => `The file shows taxpayer tax number ${theirs}. The rows will be saved under ${ours}: check that it is the right form.`,
    yearClash: (theirs: number, ours: number) => `The file is for ${theirs}. This saves ${ours}: change the year and try again.`,
    unread: (n: number) => `${n === 1 ? 'One row with an amount wasn’t' : `${n} rows with amounts weren’t`} recognized. If a row is missing below, add it by hand.`,
    check: (n: number) => `${n === 1 ? 'One row needs' : `${n} rows need`} checking: a field was read from its position, not from a heading.`,
    row: (i: number) => `Row ${i}`,
    checkBadge: 'Check',
    removeRow: (i: number) => `Remove row ${i}`,
    elevenDigits: '11 digits',
    tenantAfm: 'Tenant’s tax number',
    months: 'Months',
    monthlyRent: 'Monthly rent',
    share: 'Share',
    gross: 'Gross',
    column: 'Amount column',
    declRef: 'Lease declaration no.',
    addRow: 'Add a row',
    total: (amount: string, afm: string | null, year: number) => `Total of the rows: ${amount}. Saving replaces what was uploaded for ${afm ? `tax number ${afm}` : 'the taxpayer’s tax number'} and ${year}.`,
  },

  /** Η Λογιστική: κεφαλίδα, μενού, άδεια χρονιά, σύνδεσμος λογιστή. */
  screen: {
    title: 'Accounting',
    readFailed: 'Your financial data didn’t load',
    readFailedBody: 'Income, expenses and stays didn’t load. Don’t export form E2, a rent certificate or your accountant’s file before they do: they would come out with zeros. Your data hasn’t been lost.',
    retry: 'Try again',
    coOwned: (pct: string) => `Co-ownership ${pct}`,
    coOwnedLabel: 'Co-ownership',
    coOwnedHint: 'Every amount here is your own share, not the whole property’s. Expenses you marked as shared keep their own percentage.',
    taxation: 'Taxation',
    personal: 'Personal rent',
    personalTitle: (rate: string) => `Article 40: its own scale, with a ${rate} standard deduction`,
    business: 'Through a business',
    businessTitle: 'Article 15 or the corporate rate, when the property belongs to the business',
    more: 'More',
    moreTitle: 'Reports and actions',
    print: ['Download accounting report', 'Income, tax and net in a PDF for your accountant. The report is in Greek.'],
    official: ['Download verifiable report', 'A PDF with a document number and QR code, so your accountant can check it hasn’t changed. In Greek.'],
    adjust: ['Rent increase', 'A legal notice to the tenant, with an electronic signature'],
    builder: ['Build a report', 'A custom report for the whole portfolio'],
    bank: ['Import from your bank', 'Upload an account statement and match rent payments automatically'],
    split: ['Split between owners', 'Net per co-owner, with a management fee'],
    prevYear: 'Previous year',
    nextYear: 'Next year',
    start: (year: number) => `Start your accounting for ${year}`,
    startHintLabel: 'What you get',
    startHintIncome: (noun: string) => `Record ${noun} and expenses. From them come your tax, your cash balance and the reports for your accountant.`,
    startHint: 'Record the property’s expenses. From them come your cash balance and the reports for your accountant.',
    newExpense: 'New expense',
    /** Το έσοδο κάθε κατάστασης (lib/property/visibility `incomeEntry`), ανά καρτέλα. */
    income: {
      tenant: ['Record rent', 'rent'],
      clients: ['Record a stay', 'stays'],
      pricing: ['Price per night', 'the price per night'],
    } as Record<string, readonly [string, string]>,
    excel: ['Download only the Excel file', 'Transactions and the income statement in one file, in Greek. It is already in the property workbook.'],
    journal: 'Journal entries',
    journalOn: 'The full journal and a CSV export (SoftOne, Epsilon, QuickBooks, Xero), in Greek.',
    journalLocked: (id: PlanId) => `Journal entries and the double-entry trial balance come with the “${plan(id)}” plan and above.`,
    linkReady: 'The link is ready',
    send: 'Link for your accountant',
    sendTitle: 'A read-only link, with no passwords and no email. It covers all your properties.',
    sendLocked: (id: PlanId) => `Comes with the “${plan(id)}” plan and above, like the form E2 export.`,
    linkLabel: 'Accountant link',
    copied: 'Copied',
    copy: 'Copy',
    openPortal: 'Open the link',
    copyFailed: 'The link wasn’t copied. The browser didn’t allow access to the clipboard.',
    revoked: 'The old link was canceled and your accountant was signed out.',
    scope: ['Read-only access to ', 'all', ' your properties, not just this one.'],
    until: (date: string) => ` Valid until ${date}.`,
    revoke: 'Revoke',
    revokeTitle: 'Cancels the current link and creates a new one. The old link stops working at once, and any accountant who had opened it loses access.',
    linkNotCreated: 'The link for your accountant wasn’t created.',
    linkNotRevoked: 'The link wasn’t revoked.',
    insecure: 'The browser can’t create a secure link. Try again over a secure connection (https).',
    mfa: 'Giving your accountant access needs two-step verification. Turn it on in your Account, under Security, and try again.',
  },
};

export type AccountingEn = typeof ACCOUNTING_EN;
