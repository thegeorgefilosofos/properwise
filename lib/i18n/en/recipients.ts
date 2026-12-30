// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΣΕΛΙΔΕΣ ΤΟΥ ΠΑΡΑΛΗΠΤΗ ΣΤΑ ΑΓΓΛΙΚΑ (πύλη, check-in, «Πλήρωσα», απεγγραφή,
// επιβεβαίωση διεύθυνσης, επαλήθευση, χωρίς σύνδεση)
// ─────────────────────────────────────────────────────────────────────────
// Ιδια διεύθυνση και στις δύο γλώσσες (lib/i18n/locale.ts, isRecipientPath).
// Μόνο το κείμενο της οθόνης: ό,τι γράφει ο ιδιοκτήτης (όνομα ακινήτου,
// διεύθυνση, τίτλος προθεσμίας) και ό,τι στέλνεται στη βάση μένει όπως είναι.
// ΜΟΝΟ ΚΕΙΜΕΝΟ, ΧΩΡΙΣ ΣΥΝΑΡΤΗΣΕΙΣ, στα λεξικά που φτάνουν στον περιηγητή. Το
// διαβάζει το layout κάθε σελίδας στον διακομιστή και το περνά ως τιμή στον
// πάροχο (app/RecipientCopy.tsx): ταξιδεύει μέσα στο ωφέλιμο φορτίο της
// αγγλικής απόκρισης και ΠΟΤΕ σε αρχείο JavaScript. ΜΕΤΡΗΜΕΝΟ (03.11.2026): με
// πάροχο κάτω από το app/en, όπως στους υπολογιστές, το λεξικό κατέβαινε ως
// δικό του αρχείο και στην ελληνική πύλη ενοικιαστή, γιατί η διαδρομή είναι
// μία. Τα «{n}» τα γεμίζει η σελίδα. Ορολογία: docs/i18n/GLOSSARY-EN.md.
//
// ΓΙΑ ΝΟΜΙΚΟ ΕΛΕΓΧΟ. Η ενημέρωση και η συναίνεση της φόρμας check-in, η
// ενημέρωση του άρθρου 14 GDPR στην επιβεβαίωση διεύθυνσης και το «τι δεν
// βεβαιώνει» της επαλήθευσης είναι πιστή απόδοση του ελληνικού, που μένει το
// δεσμευτικό. Θέλουν ματιά δικηγόρου πριν στηριχτεί κανείς στα αγγλικά.
// ═══════════════════════════════════════════════════════════════════════════
import { fmtFor } from '@/lib/core/format';
import { MONTHS_EN } from './dates';
import { PROPERTY_TYPES_EN } from './app/portfolio';

const f = fmtFor('en');

/** Η φόρτωση ενός συνδέσμου (lib/portal/linkLoad.ts). */
export const LINK_EN = {
  notFoundTitle: 'This link wasn’t found or has expired',
  offlineTitle: 'The page didn’t load',
  offlineBody: 'We got no response just now, so we don’t know yet whether the link is valid. Try again in a moment.',
  retry: 'Try again',
  loading: 'Loading…',
  sending: 'Sending…',
  noServer: 'We couldn’t reach the server. Check the connection and try again.',
  poweredBy: 'Powered by PROPERWISE',
  privacy: 'Privacy',
  privacyPolicy: 'Privacy policy',
};

/** Η πύλη του ενοικιαστή (app/portal/[token]). */
export const PORTAL_EN = {
  title: 'Tenant portal',
  pinTitle: 'Code required',
  pinBody: 'The owner provides the code.',
  pinChecking: 'Checking…',
  pinEnter: 'Enter',
  pinWrong: 'That code doesn’t match.',
  pinRateLimited: 'Too many failed attempts. Try again in {n} minutes.',
  // Τα κοινά μηνύματα εγγραφής (lib/portal/writes.ts, PORTAL_SAY).
  writePin: 'The portal code wasn’t accepted. The owner may have changed it: reload the page and enter the new code.',
  // Τα λεπτά τα γεμίζει η σελίδα από το PIN_LOCK_MINUTES (lib/portal/writes.ts).
  writeLocked: 'Too many failed code attempts. Try again in {n} minutes.',
  declareLimit: 'Too many payment notices in the last hour. Try again later.',
  requestLimit: 'Too many requests in the last hour. Try again later. For anything urgent, call the owner.',
  photoLimit: 'Too many photos were uploaded in the last hour. The rest can be sent later.',
  declareFailed: 'The payment notice wasn’t sent. Try again in a moment.',
  requestFailed: 'The request wasn’t sent. Try again in a moment.',
  due: 'Amount due',
  dueBy: 'Due',
  awaitingOwner: '{x} declared · awaiting confirmation',
  declare: 'I’ve paid',
  payMethod: 'Payment',
  payNow: 'Pay now',
  payNowNote: 'You pay through the owner’s payment provider.',
  copied: 'Copied',
  copy: 'Copy',
  qrHint: 'Scan from another device with a banking app.',
  qrAlt: 'Rent payment QR code',
  beneficiary: 'Beneficiary',
  amount: 'Amount',
  reference: 'Payment reference',
  referenceNote: 'Use this reference exactly as shown.',
  payIris: 'Pay with IRIS',
  copyIban: 'Copy IBAN',
  next: 'Copied. Send {x}, then tap “I’ve paid”.',
  copyAll: 'Copy payment details',
  copiedAll: 'Copied',
  way: 'How to pay',
  irisPhone: 'Mobile number',
  types: PROPERTY_TYPES_EN as Record<string, string>,
  irisHow: 'Open IRIS in your banking app and paste the mobile number.',
  irisLimit: 'No charge between individuals, up to {x} a day.',
  standing: 'For a monthly standing order, use your name as the reference.',
  share: 'Share',
  statusDue: 'Pending',
  statusLate: 'Overdue',
  statusDeclared: 'Declared',
  rent: 'Monthly rent',
  leaseStart: 'Start',
  leaseEnd: 'End',
  deposit: 'Deposit',
  property: 'Property',
  lease: 'Lease',
  noLease: 'The lease details haven’t been filled in yet.',
  requestTitle: 'Maintenance or request',
  reportFault: 'Report an issue',
  sent: 'The request was sent to the owner.',
  newRequest: 'New request',
  photosLostOne: 'One photo didn’t upload.',
  photosLostMany: '{n} photos didn’t upload.',
  photosLostNetOne: 'One photo didn’t upload, probably because of the connection.',
  photosLostNetMany: '{n} photos didn’t upload, probably because of the connection.',
  photosResend: 'They can be sent again in a new request.',
  subject: 'Subject',
  subjectPlaceholder: 'Leak in the bathroom',
  description: 'Description',
  descriptionPlaceholder: 'What’s wrong and since when',
  phone: 'Phone (optional)',
  photos: 'Photos (optional)',
  addPhotos: 'Add photos',
  photosLabel: 'Photos of the problem',
  photoPreview: 'Photo preview',
  removePhoto: 'Remove photo',
  maxPhotos: 'Up to {n} photos.',
  imagesOnly: 'Only JPEG, PNG, WEBP, HEIC or GIF photos.',
  tooLarge: 'Photos over {n} MB weren’t added.',
  photoNotImage: 'A file isn’t a photo and wasn’t added.',
  photoUnreadable: 'A photo couldn’t be opened on this device. A JPEG or PNG shot works as usual.',
  noDue: 'Nothing due',
  notFoundBody: 'The owner can send a new portal link.',
  send: 'Send request',
  noAmount: 'Not given',
  noDate: 'No date',
  months: [...MONTHS_EN] as string[],
};

/** Η πύλη, φάση 2 (app/portal/[token]/PortalRecords.tsx): ίδια κλειδιά με το PORTAL_RECORDS_EL. */
export const PORTAL_RECORDS_EN = {
  paidTitle: 'Payments',
  paidEmpty: 'No paid installments yet.',
  receipt: 'Receipt',
  receiptFailed: 'The receipt wasn’t created. Try again in a moment.',
  requestsTitle: 'Requests',
  stepReceived: 'Received',
  stepInProgress: 'In progress',
  stepDone: 'Done',
  statusNew: 'New',
  statusInProgress: 'In progress',
  statusDone: 'Done',
  docsTitle: 'Documents',
  docOpen: 'Download',
  docFailed: 'The document didn’t open. Try again in a moment.',
  docGone: 'This document is no longer shared.',
  docLimit: 'Too many downloads in the last hour. Try again later.',
  docUnnamed: 'Document',
  messagesTitle: 'From the owner',
  notice: 'Notice',
  depositStatus: 'Deposit status',
  depositHeld: 'Held',
  depositReturned: 'Returned',
  depositReturn: 'Returned amount',
  depositWithheld: 'Withheld',
  contact: 'Contact',
  contactPhone: 'Phone',
  contactEmail: 'Email',
};

/** Η απόδειξη πληρωμής στα αγγλικά (lib/portal/records.ts, RECEIPT_EL). */
export const PORTAL_RECEIPT_EN = {
  docType: 'Rent payment receipt',
  title: 'Rent payment receipt',
  statement: 'The owner recorded this installment as paid.',
  partStatement: (rest: string | null) => rest ? `Part payment. ${rest} is still owed.` : 'Part payment. Together with the others, the installment is fully paid.',
  period: 'Period',
  amount: 'Amount',
  paidOn: 'Payment date',
  method: 'Method',
  tenant: 'Tenant',
  landlord: 'Landlord',
  issued: 'Date issued',
  page: 'Page',
  /** Στη σειρά του PAY_METHODS (lib/rent/payMethods.ts). */
  methods: ['Cash', 'Bank transfer', 'Electronic payment', 'Card', 'IRIS'] as readonly string[],
  property: 'Property',
  disclaimer: 'This receipt is generated from the owner’s records in PROPERWISE. It is not a tax document.',
  months: [...MONTHS_EN] as string[],
};

/** Τα στοιχεία διαμονής του επισκέπτη (app/checkin/[token]). */
export const CHECKIN_EN = {
  title: 'Guest details',
  askHost: 'Ask your host for an updated link.',
  welcome: 'Welcome. Fill in your details for a quick check-in.',
  sentTitle: 'Thank you. Your details have been sent to your host.',
  sentSub: 'Have a good trip and enjoy your stay.',
  formTitle: 'Your details',
  formSub: 'Your host needs them for the stay declaration required by law. They stay private: only your host sees them.',
  fullName: 'Full name *',
  fullNamePlaceholder: 'As on your ID card or passport',
  idNumber: 'ID card or passport number *',
  nationality: 'Nationality *',
  nationalityPlaceholder: 'British',
  birthDate: 'Date of birth',
  arrival: 'Arrival date',
  phone: 'Phone (optional)',
  email: 'Email (optional)',
  guests: 'Number of guests',
  consentBefore: 'My identity details are requested by the host because the law requires them for the stay declaration. If I gave a phone number or email, I agree to them being used only to contact me about this booking. I have read the ',
  consentLink: 'Privacy policy',
  consentAfter: '.',
  limited: 'Too many submissions from this link. Try again in an hour.',
  unknown: 'The submission didn’t go through. Try again shortly.',
  invalid: 'Some details don’t look right. Check the dates and the number of guests.',
  problem: {
    idNumber: 'Enter your ID card or passport number.',
    nationality: 'Enter your nationality.',
    birthDate: 'Check the date of birth.',
    arrival: 'Check the arrival date.',
    guests: 'Enter how many guests are coming, from 1 to 50.',
  },
  send: 'Send details',
  footnote: 'Your details are sent encrypted and only your host sees them. You can ask for them to be deleted at any time.',
};

/** Η σελίδα «Πλήρωσα» των υπενθυμίσεων (app/plirosa/[token]). */
export const PAY_EN = {
  expired: 'This link has expired',
  error: 'This didn’t load just now',
  invalid: 'This link isn’t valid',
  tryAgain: 'Try again in a moment. ',
  fromApp: 'You can also mark the payment from your property’s Calendar in the app.',
  ask: 'It will be marked as paid and its reminders will stop.',
  withExpense: 'Also record it in the property’s expenses, as ENFIA',
  duplicate: 'An expense is already recorded for this installment.',
  paid: 'I’ve paid',
  paidDone: (expense: boolean) => `${expense ? 'Marked as paid and recorded in the property’s expenses.' : 'Marked as paid.'} Its reminders stop.`,
  undo: 'Undo',
  undoWindow: (h: number) => `You can undo it from here for ${h} hours; after that, from the Calendar in the app.`,
  undone: (expense: boolean) => `The deadline is open again${expense ? ' and the expense was deleted' : ''}.`,
  used: 'This deadline is already marked as paid.',
  failed: 'That didn’t work just now. Try again in a moment, or mark it from the Calendar in the app.',
  money: (n: number) => f.fe(n),
};

/** Η απεγγραφή από τα ενημερωτικά email (app/unsubscribe/[token]). */
export const UNSUB_EN = {
  title: 'Unsubscribe from newsletters',
  notFound: 'This link isn’t valid or has expired. You can change your preferences under “Account” in the app.',
  error: 'We couldn’t read your preferences. The link wasn’t checked, so it may well be valid.',
  ifNot: ['If that doesn’t work, write to ', ' and we’ll unsubscribe you ourselves.'] as const,
  failed: 'The unsubscribe didn’t go through. Try again in a moment, or send us a message and we’ll remove you ourselves.',
  expired: 'This link is no longer valid. Use the link in the latest email, or “Account” in the app.',
  doneAll: 'You’ve unsubscribed from all newsletters.',
  doneProduct: 'You’ve unsubscribed from product news.',
  doneMarket: 'You’ve unsubscribed from market data.',
  choose: 'Choose what to unsubscribe from. Service emails (reminders, statements) aren’t affected.',
  product: 'Unsubscribe from product news',
  market: 'Unsubscribe from market data',
  all: 'Unsubscribe from everything',
  none: 'You’ve unsubscribed from all newsletters.',
  weekly: 'Unsubscribe from the summary',
  weeklyDone: 'You’ve unsubscribed from the weekly summary.',
};

/** Η επιβεβαίωση της διεύθυνσης υπενθυμίσεων (app/epivevaiosi-email/[token]). */
export const CONFIRM_EMAIL_EN = {
  title: 'Confirm your reminder address',
  metaTitle: 'Confirm address',
  metaDescription: 'Confirm the address for PROPERWISE reminders.',
  ask: 'Do you want to receive PROPERWISE reminders at this address?',
  whyBefore: 'A PROPERWISE user set this address to receive reminders. See the ',
  whyLink: 'Privacy policy',
  yes: 'Yes, confirm',
  notYou: 'If you didn’t ask for this, close the page. You won’t receive anything.',
  confirming: 'Confirming…',
  done: 'Address confirmed.',
  doneBody: 'From now on, reminders for bills, rent and calendar events will reach this address. To stop them, the address can be changed or removed from the account that set it.',
  invalid: 'This link isn’t valid, has expired or has already been used. A new confirmation can be sent from the account that set this address, under Notifications.',
  offline: 'We got no response, so the link wasn’t checked. It may be valid.',
};

/** Η επαλήθευση εγγράφου (app/verify, app/verify/[id]). */
export const VERIFY_EN = {
  title: 'Verify a document',
  metaDescription: 'Check that a document is registered with PROPERWISE, using its number.',
  metaDescriptionId: 'Check that a document is registered with PROPERWISE and hasn’t changed since it was issued.',
  printed: 'The code is printed next to the QR code on the document.',
  codeLabel: 'Document code',
  codeMissing: 'Enter the code exactly as it is printed on the document.',
  check: 'Check',
  checking: 'Checking the document…',
  notFound: 'No document found with this code',
  notFoundBody: ['The code ', ' doesn’t match any document registered with PROPERWISE. Check that the QR code was scanned correctly, or ask the issuer for a new copy.'] as const,
  error: 'The check didn’t complete',
  errorBody: ['We got no response for the code ', '. That says nothing about the document: we didn’t get to check it.'] as const,
  retry: 'Try again',
  absent: 'Not given',
  intact: 'Registered document, unchanged since it was issued',
  changed: 'The record doesn’t match its fingerprint',
  legacy: 'Registered document, older format',
  issuedOn: 'Issued through PROPERWISE on {date} by the issuer “{issuer}”, as they declared themselves. ',
  issuedNoDate: 'Issued through PROPERWISE by the issuer “{issuer}”, as they declared themselves. ',
  intactBody: 'The record hasn’t changed since then. Compare the fingerprint below with the one printed at the bottom of the document.',
  changedBody: 'The details in the record no longer match the fingerprint written when it was issued. Don’t rely on this document without confirmation from the issuer.',
  legacyBody: 'It was registered before the registry had a server-side fingerprint, so we can’t confirm it hasn’t changed since.',
  docType: 'Document type',
  subject: 'Subject',
  period: 'Period',
  issuedAt: 'Date issued',
  issuer: 'Issuer, as declared',
  number: 'Document number',
  fingerprint: 'Fingerprint',
  fine: 'The document’s content and the issuer’s name are the issuer’s own statements. PROPERWISE records the issue and doesn’t vouch for the accuracy of the details or the identity of the issuer. This page shows no amounts or sensitive details: if the paper you hold shows amounts, confirm them with the issuer.',
};

/** Η σελίδα χωρίς σύνδεση (app/offline). */
export const OFFLINE_EN = {
  metaTitle: 'Offline',
  metaDescription: 'There’s no internet connection. Try again when it’s back.',
  title: 'You’re offline',
  body: 'Your device can’t see the network right now. Your data is safe; as soon as the connection is back, everything shows up as normal.',
  retry: 'Try again',
};

/**
 * Ό,τι φτάνει στον περιηγητή, σε ένα αντικείμενο: το περνά το layout κάθε
 * σελίδας στον πάροχο (app/RecipientCopy.tsx). Μόνο κείμενο και πίνακες.
 */
export const RECIPIENT_COPY_EN = {
  link: LINK_EN, portal: PORTAL_EN, records: PORTAL_RECORDS_EN, receipt: PORTAL_RECEIPT_EN, checkin: CHECKIN_EN,
  unsub: UNSUB_EN, confirm: CONFIRM_EMAIL_EN, verify: VERIFY_EN,
};
