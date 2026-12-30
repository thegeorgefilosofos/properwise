// ═══════════════════════════════════════════════════════════════════════════
// Ο ΧΩΡΟΣ ΤΟΥ ΛΟΓΙΣΤΗ ΚΑΙ ΤΑ ΓΡΑΦΕΙΑ ΣΤΑ ΑΓΓΛΙΚΑ (φάση 8)
// ─────────────────────────────────────────────────────────────────────────
// Η λίστα των πελατών, η λήψη των βιβλίων, η μορφή των αρχείων, τα μέλη, οι
// ρόλοι και οι αναθέσεις, τα αιτήματα προς τον πελάτη, η πρόσκληση με email
// και η αποδοχή των όρων επεξεργασίας. Ό,τι φεύγει από την οθόνη (βιβλία,
// φάκελοι, αιτήματα και μηνύματα προς τον πελάτη) μένει ελληνικό: ο πελάτης
// και το λογιστικό πρόγραμμα το διαβάζουν στα ελληνικά. Η οθόνη το λέει.
// Ποσά, ημερομηνίες και πλήθη έρχονται από τον κώδικα. Τίποτα δεν γράφεται
// με το χέρι.
// ═══════════════════════════════════════════════════════════════════════════
import { grDate } from '@/lib/core/format';
import type { AadeState, ClientCounts } from '@/lib/data/accountant';
import type { FirmRole } from '@/lib/data/firmRoles';
import type { FirmKind } from '@/lib/data/firmWords';
import type { InviteMail } from '@/lib/data/firms';
import type { AskChannel } from '@/lib/accountant/ask';
import type { InviteStatus } from '@/lib/data/accountantInvites';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const diffs = (n: number) => (n === 0 ? 'no differences' : n === 1 ? 'one difference' : `${n} differences`);
const channelWord = (ch: AskChannel) => (ch === 'email' ? 'the email' : ch === 'sms' ? 'the SMS' : 'WhatsApp');

const ROLE: Record<FirmRole, string> = { manager: 'Firm manager', accountant: 'Accountant', associate: 'Associate' };

const REASON: Record<string, string> = {
  not_allowed: 'The client has not given the firm this permission.',
  dpa: 'The client must first accept the processing terms. Once they accept them in the app, the entry opens.',
  property: 'This property does not belong to this client.',
  type: 'PDF, JPG and PNG are accepted.',
  size: 'The file is larger than 50 MB.',
  no_loan: 'The property has no loan. An installment can only be recorded against an existing loan.',
  already_paid: 'It is already marked as paid.',
  future: 'The payment date cannot be in the future.',
  not_payable: 'This is not an installment that closes with a payment.',
  paid_at: 'Enter when the bill was paid.',
  amount: 'Enter the amount paid.',
  too_late: 'More than 24 hours have passed. Only the owner can remove it now.',
  not_ours: 'You can only change what your firm entered.',
  window: 'Undo works for today and yesterday. Refresh the page.',
  mfa_required: 'The second sign-in code is needed.',
  not_manager: 'Only the firm manager can do this.',
  last_manager: 'The firm needs at least one manager.',
  email: 'The email address is not valid.',
  afm: 'The AFM has 9 digits.',
  name: 'Enter the firm’s name.',
  in_other_firm: 'You are already a member of another firm with clients. Leave that one first.',
  firm_account: 'A firm account sees its clients. Properties are entered by the owner.',
  terms_version: 'The terms changed in the meantime. Refresh the page and read them again.',
  owner_account: 'Your account has properties of its own. Use a different email address for the firm.',
};

export const ACCOUNTANT_EN = {
  // ── Η μπάρα της πύλης ──────────────────────────────────────────────────
  portal: 'Accountant portal',
  portalHome: 'Accountant portal: home',
  yearAria: 'Year',
  yearOption: (y: number) => `Year ${y}`,
  account: 'Account',
  toOwner: 'Go to the owner dashboard',
  switchAccount: 'Sign in with another account',
  signingOut: 'Signing out…',
  signOut: 'Sign out',
  signOutFailed: 'You were not signed out. Try again.',

  // ── Χωρίς σύνδεση ──────────────────────────────────────────────────────
  noAccount: 'No account',
  signInTitle: 'All your clients in one list',
  signInMeta: 'Every owner who gave you access, and what each one is missing.',
  signIn: 'Sign in',
  signUp: 'Firm account',
  pendingClient: 'The client you had open.',

  // ── Η λίστα ────────────────────────────────────────────────────────────
  title: 'Your clients',
  whoAria: 'Who you see',
  whoYouSee: 'You only see the clients who have authorized the firm. Access ends at once when the client revokes it or when you leave the firm.',
  firmLink: (team: boolean) => (team ? 'The firm' : 'My firm'),
  /** Ίδιοι κανόνες με το `clientCounts`. */
  counts: (total: number, gaps: number) => [
    `${total}\u00a0${total === 1 ? 'client' : 'clients'}`, ...(gaps > 0 ? [`${gaps}\u00a0with missing items`] : []), ...(total > gaps ? [`${total - gaps}\u00a0ready`] : []),
  ],
  more: 'More',
  newClient: 'New client',
  newClientHint: 'With the link the owner sent you.',
  showMoney: 'Show amounts',
  hideMoney: 'Hide amounts',
  loading: 'Loading…',
  packs: (n: number) => (n === 1 ? 'The pack' : `The ${n} packs`),
  packsHeavy: 'Many or large folders: they download one by one',
  packsBusy: (p: string) => `Downloading${p ? ` ${p}` : '…'}`,
  preparing: 'Preparing…',
  downloadBooks: 'Download the books',
  greekFiles: 'The files are in Greek, as your accounting software expects.',
  books: (n: number) => (n === 0
    ? 'No book is available for this year.'
    : `${n === 1 ? 'One book' : `${n} books`} downloaded. The files are in Greek, as your accounting software expects.`),
  packsDone: (done: number, mode: 'one' | 'each', failed: string[]) => {
    const lost = failed.length ? ` Not downloaded: ${failed.join(', ')}.` : '';
    if (done === 0) return `No folder was downloaded.${lost}`;
    const how = mode === 'one' ? 'in one zip' : 'one by one, because together they exceed the single-file limit';
    return `${done === 1 ? '1 folder' : `${done} folders`} downloaded ${how}. The files are in Greek.${lost}`;
  },

  // ── Νέος πελάτης ───────────────────────────────────────────────────────
  linkAria: 'Link the owner sent you',
  linkPlaceholder: 'The owner’s link',
  adding: 'Adding…',
  add: 'Add',
  added: (owner: string | undefined) => `Added: ${owner}`,
  linkSelf: 'This link is your own.',
  linkBad: 'The link is not valid. Ask the owner for a new one.',

  // ── Πρόσκληση σε γραφείο και όροι ──────────────────────────────────────
  invitedTail: (role: FirmRole) => ` invites you to the firm. Role: ${ROLE[role]}.`,
  decline: 'Decline',
  accept: 'Accept',
  joined: 'You joined the firm.',
  inviteDeclined: 'The invitation was declined.',
  termsLabel: 'Processing terms',
  termsMine: 'The firm’s clients appear once you accept the processing terms on their behalf.',
  termsFirm: 'The firm’s clients appear once you accept the processing terms on the firm’s behalf.',
  termsManager: 'The firm’s clients appear once the firm manager accepts the processing terms.',
  termsNeeded: 'You need to accept the processing terms.',
  termsAccept: 'I accept the',
  termsLink: 'processing terms',
  termsTail: 'on behalf of the firm’s clients.',
  termsHref: '/en/terms#grafeia',
  termsGreek: 'The Greek version of the terms is the legally binding text.',

  // ── Φίλτρα και αναθέσεις ───────────────────────────────────────────────
  filtersAria: 'Client filters',
  mine: 'Mine',
  blocked: 'With open items',
  ready: 'Ready',
  assignee: 'Assignee',
  anyAssignee: 'Any assignee',
  noAssignee: 'Unassigned',
  unassigned: 'unassigned',
  picked: (n: number) => `${n} selected`,
  assignTo: 'Assign to',
  assignToPh: 'Assign to…',
  assign: 'Assign',
  unassign: 'Remove assignment',
  clearPick: 'Clear selection',
  assigned: (on: boolean, n: number) => (on
    ? (n === 1 ? '1 client assigned.' : `${n} clients assigned.`)
    : (n === 1 ? '1 assignment removed.' : `${n} assignments removed.`)),

  // ── Αναζήτηση και κενές καταστάσεις ────────────────────────────────────
  searchAria: 'Search clients',
  searchPh: 'Name or AFM',
  found: (n: number) => (n === 0 ? 'No client with this name or AFM.' : plural(n, 'client', 'clients')),
  readFailed: 'Your client list did not load. That does not mean it is empty; we just got no answer.',
  retry: 'Try again',
  emptyTitle: 'No clients in the list',
  emptyHint: 'The owner sends you the link from their Accounting, in the file for the accountant. You paste it into “New client”.',
  notAssigned: 'No client is assigned to you yet. The firm manager assigns them.',
  filterEmptyTitle: 'No clients match these filters',
  filterEmptyHint: 'Change the assignee or the status to see more.',

  // ── Η κάρτα του πελάτη ─────────────────────────────────────────────────
  pick: (name: string) => `Select: ${name}`,
  properties: (n: number) => `${n} ${n === 1 ? 'property' : 'properties'}`,
  afm: (afm: string) => ` · AFM ${afm}`,
  afmChanged: (date: string) => `The client changed their AFM on ${date}. For myDATA, check it in your myAADE.`,
  moneyFailed: 'The amounts could not be read',
  noEntries: 'No entries this year',
  income: 'Income',
  expenses: 'Expenses',
  newEntry: 'New entry',
  newEntryFor: (name: string) => `New entry for ${name}`,
  actionsFor: (name: string) => `Actions for ${name}`,
  removeFromList: 'Remove from the list',
  removeTitle: (name: string) => `Remove ${name}?`,
  removeMsg: 'They leave your list. Nothing of theirs is deleted and they can come back with their link.',
  remove: 'Remove',
  removed: 'The client was removed',
  notRemoved: 'The client was not removed',
  requestActions: 'Actions for the request',
  unask: 'Take it back',
  unaskFailed: 'The request was not withdrawn',
  askedOn: (d: string) => `Requested ${d}`,
  answered: (status: 'done' | 'dismissed', d: string) => (status === 'done' ? `Answered ${d}` : `Said it does not apply, ${d}`),
  missing: 'What’s missing',
  askAll: (n: number) => `Ask for all (${n})`,
  askIt: 'Ask for it',
  uploadIt: 'Upload it',
  uploadNew: 'Upload a new one',
  replaceIt: 'Replace it',
  e2Folder: (year: number) => `E2 ${year} and folder`,
  packLine: (afm: string, missing: number) => `Folder for AFM ${afm}${missing ? ` · ${missing} missing` : ' · complete'}`,
  sentOn: (d: string) => `sent ${d}`,
  downloading: 'Downloading…',
  codes: 'E1 and E2 codes',
  downloadFolder: 'Download the folder',
  otherRequests: 'Other requests',
  greekRequest: 'Sent to the client in Greek',
  propertyFallback: 'Property',
  packFailed: 'The pack did not download. If the client revoked access, it is no longer available; otherwise try again.',
  packNoCodes: 'The pack was sent before the codes sheet was added. Ask the client to send it again.',
  atakFailed: 'The client’s ATAK numbers could not be read; manual entry starts empty.',

  /** Η εκκρεμότητα στα αγγλικά. Το αίτημα που φεύγει μένει το ελληνικό `item`. */
  gap: (key: string, c: ClientCounts, st: AadeState): string => {
    switch (key) {
      case 'no_properties': return 'Has not entered any property';
      case 'no_expenses': return 'No expenses entered for the year';
      case 'uncategorised': return plural(c.uncategorised, 'expense without a category', 'expenses without a category');
      case 'no_supplier_afm': return plural(c.noSupplierAfm, 'expense without the supplier’s AFM', 'expenses without the supplier’s AFM');
      case 'stays_no_fee': return plural(c.staysNoFee, 'platform booking without a commission', 'platform bookings without a commission');
      case 'rents_unpaid': return plural(c.rentsUnpaid, 'unpaid rent', 'unpaid rents');
      case 'owner_afm': return 'Has not filled in an AFM';
      case 'aade_e2': return 'The prefilled E2 has not been uploaded';
      case 'aade_diff': return ACCOUNTANT_EN.aade(st);
      case 'pack': return 'Has not sent the file for the accountant';
      default: return key;
    }
  },
  /** Ίδιοι κανόνες με το `readinessOf`. */
  readiness: (gaps: number, blocking: number) => (gaps === 0 ? 'Ready' : blocking === 0 ? 'Almost ready' : 'With open items'),
  /** Ίδιοι κανόνες με το `aadeStateLabel`. */
  aade: (st: AadeState): string => {
    switch (st.kind) {
      case 'not_uploaded': return 'The prefilled E2 has not been uploaded';
      case 'pending': {
        const head = `The prefilled E2 was uploaded${st.uploadedAt ? ` ${grDate(st.uploadedAt)}` : ''}; the new comparison runs when the client opens the app`;
        return st.last ? `${head}. The previous comparison (${grDate(st.last.checkedAt)}) found ${diffs(st.last.count)}.` : head;
      }
      case 'matches': return 'Matches the prefilled E2';
      case 'differences': return `${st.count === 1 ? 'One difference' : `${st.count} differences`} from the prefilled E2`;
    }
  },
  /** Ίδιοι κανόνες με το `lastMove`. `null`: καμία κίνηση ποτέ. */
  move: (days: number | null) => {
    if (days === null) return 'No activity yet';
    const when = days <= 0 ? 'today'
      : days === 1 ? 'yesterday'
        : days < 30 ? `${days} days ago`
          : days < 60 ? 'a month ago'
            : days < 365 ? `${Math.floor(days / 30)} months ago`
              : days < 730 ? 'a year ago'
                : `${Math.floor(days / 365)} years ago`;
    return `Activity ${when}`;
  },

  // ── Το γραφείο ─────────────────────────────────────────────────────────
  role: ROLE,
  roleHint: {
    manager: 'All clients, members and assignments.',
    accountant: 'The clients assigned to them.',
    associate: 'The clients assigned to them, read only.',
  } as Record<FirmRole, string>,
  kind: { accounting: 'Accounting firm', tax: 'Tax advisory firm' } as Record<FirmKind, string>,
  entry: {
    document: 'Document',
    bill: 'Bill payment',
    rent: 'Rent received',
    tax: 'Tax installment',
    loan: 'Loan installment',
    tenant: 'Tenant',
  },
  accessAction: {
    open: 'Opened the file',
    export: 'Downloaded',
    request: 'Requested a document',
    upload: 'Uploaded a document',
    record: 'Made an entry',
  } as Record<string, string>,
  reason: (r: string) => REASON[r] ?? 'It did not go through. Try again.',
  inviteOutcome: (o: { existing: boolean; member: boolean; mail: InviteMail | null; email: string; portal: string }) => {
    if (o.member) return 'This address already belongs to a member of the firm.';
    const first = o.existing ? 'This address already had an invitation.' : 'The invitation was saved.';
    if (o.mail === 'sent') return `${first} Email ${o.existing ? 'sent again' : 'sent'} to ${o.email}.`;
    const why = o.mail === 'off' ? 'Sending email is not switched on.' : 'The email was not sent.';
    return `${first} ${why} To accept it, the member signs in at ${o.portal} with the address ${o.email}.`;
  },
  backToClients: 'Your clients',
  firmFailed: 'The firm’s details did not load. That does not mean they are missing; we just got no answer.',
  newFirm: 'New firm',
  firmDetailsTitle: 'The firm’s details',
  firmDetailsMeta: 'The name is shown to the owners who authorize you and to the members you invite.',
  creating: 'Creating…',
  createFirm: 'Create firm',
  saved: 'The firm’s details were saved.',
  inviteMember: 'Invite a member',
  members: 'Members',
  invitedOn: (d: string) => `Invited on ${d}`,
  memberClients: (n: number | null, since: string | null) => `${n === null ? 'All clients' : plural(n, 'client', 'clients')}${since ? ` · since ${since}` : ''}`,
  roleOf: (who: string) => `Role: ${who}`,
  pending: 'pending',
  leaveFirm: 'Leave the firm',
  cancelInvite: 'Cancel invitation',
  removeFromFirm: 'Remove from the firm',
  removeMember: (who: string) => `Remove member: ${who}`,
  leaveMsg: 'You will no longer see the firm’s clients.',
  cancelInviteMsg: 'The invitation stops being valid.',
  removeMemberMsg: 'They lose access to the firm’s clients at once. Their assignments are deleted.',
  leave: 'Leave',
  firmDetails: 'Firm details',
  saving: 'Saving…',
  save: 'Save',
  history: 'Access history',
  historyEmptyTitle: 'Nothing opened yet',
  historyEmptyHint: 'Here you see which member opened which client and when, once the first file is opened.',
  allHistory: (n: number) => `All history (${n})`,
  cancel: 'Cancel',
  sending: 'Sending…',
  sendInvite: 'Send invitation',
  email: 'Email',
  roleLabel: 'Role',
  name: 'Name',
  afmLabel: 'AFM',
  kindLabel: 'Type',
  phone: 'Phone',
  address: 'Address',
  afmBad: 'The AFM is not valid. Check the digits.',

  // ── Νέα εγγραφή για πελάτη (FirmEntry) ─────────────────────────────────
  itemLabel: { bill: 'Bill', rent: 'Rent', tax: 'Tax installment', loan: 'Loan installment' } as Record<string, string>,
  docSaved: 'The document was saved in the client’s Files.',
  tenantSaved: 'The tenant was added.',
  paymentMarked: 'The payment was recorded.',
  billSaved: 'The paid bill was recorded.',
  entryUndone: 'The entry was undone.',
  undo: 'Undo',
  noLoan: 'None of the client’s properties has a loan.',
  noProperties: 'The client has no properties yet. Owners add their properties themselves.',
  property: 'Property',
  pickProperty: 'Choose a property',
  pickFile: 'Choose the file',
  fileHint: 'PDF, JPG or PNG, up to 50 MB',
  fileInput: 'The document’s file',
  docTitle: 'Title',
  docTitlePh: 'Electricity, October',
  docDate: 'Document date',
  openItem: 'Open item',
  pickItem: 'Choose an open item',
  otherBill: 'Another bill, already paid',
  noItemsBill: 'No open items. Enter the bill that was paid and its amount.',
  noItems: 'No open items on this property.',
  bill: 'Bill',
  billPh: 'Electricity',
  amount: 'Amount',
  paidOn: 'Payment date',
  fullName: 'Full name',
  monthlyRent: 'Monthly rent',
  leaseStart: 'Lease start',
  leaseEnd: 'Lease end',
  ownerInforms: 'The owner informs the tenant about the processing.',

  // ── Δεύτερο βήμα ───────────────────────────────────────────────────────
  mfaBeforeFirst: 'Before the first client',
  mfaSecond: 'Second step',
  mfaTitle: 'Two-step verification',
  mfaWhy: 'The firm sees other people’s files. So every member signs in with their password and with the authenticator app on their phone.',
  mfaAsk: 'Enter the six-digit code from the authenticator app.',
  mfaWrong: 'The code is not right. Try again.',
  mfaMoved: 'The connection changed. Try again.',
  mfaStuck: 'We cannot complete the second step right now. Try again shortly.',
  mfaCodeAria: 'Six-digit code',
  mfaChecking: 'Verifying…',
  mfaEnable: 'Turn on',
  mfaContinue: 'Continue',
  mfaStep1: 'Download the app',
  mfaStep1Text: 'Google Authenticator or Microsoft Authenticator, on your phone.',
  mfaStep2: 'Scan the QR code',
  mfaStep2Text: 'In the app, tap “+” and point at the code.',
  mfaQrAria: 'QR code for the authenticator app',
  mfaSamePhone: 'On the same phone? Copy the code and paste it into the app.',
  mfaCopied: 'Copied',
  mfaCopy: 'Copy code',
  mfaStep3: 'Enter the six-digit code',
  mfaStep3Text: 'The one the app shows now.',
  mfaFromNow: 'From now on, every sign-in will also ask for the six-digit code.',

  // ── Αίτημα προς τον πελάτη (RequestSheet) ──────────────────────────────
  channel: { app: 'In the app', email: 'Email', whatsapp: 'WhatsApp', viber: 'Viber', sms: 'SMS' } as Record<AskChannel, string>,
  askNotSent: 'The request was not sent. Check your connection and try again.',
  openChannel: (ch: AskChannel) => (ch === 'email' ? 'Open the email' : ch === 'sms' ? 'Open the SMS' : `Open ${ch === 'whatsapp' ? 'WhatsApp' : 'Viber'}`),
  askAllTitle: 'Ask for all',
  askItTitle: 'Ask for it',
  askSubtitle: (owner: string, year: number) => `${owner} · Year ${year}`,
  close: 'Close',
  send: 'Send',
  sendWith: (ch: AskChannel) => (ch === 'email' ? 'Send by email' : `Send with ${ch === 'sms' ? 'SMS' : ch === 'whatsapp' ? 'WhatsApp' : 'Viber'}`),
  sentAt: (d: string) => `Sent in the app on ${d}`,
  sentExternal: (ch: AskChannel) => (ch === 'viber'
    ? 'Open Viber: choose the contact and tap send.'
    : `Open ${channelWord(ch)} with the message ready.`),
  sentOne: 'The client sees it in their Accounting, in Greek.',
  sentMany: 'The client sees them in their Accounting, in Greek.',
  whatYouAsk: 'What you ask for',
  note: 'Note, optional',
  notePh: 'E.g. the October one, with the receipts',
  inAppNote: 'The client sees it in their Accounting, with your note.',
  sendWithLabel: 'Send with',
  viberHint: 'It is recorded in the app and opens Viber with the message ready: choose the contact in Viber.',
  externalHint: (ch: AskChannel) => `It is recorded in the app and opens ${channelWord(ch)} with the message ready.`,
  inAppHint: 'The client sees it in their Accounting.',
  message: 'The message',
  messageGreek: 'Your client receives the request in Greek.',

  // ── Ο σύνδεσμος για πελάτες (ClientLink, 23/12/2026) ───────────────────
  // Ίδιο σχήμα με το CLIENT_LINK_EL (app/accountant/workspace/clientLinkWords.ts).
  // Το μήνυμα προς τον πελάτη και η σελίδα που ανοίγει μένουν ελληνικά.
  clientLink: {
    title: 'Your link for clients',
    intro: 'One link and one QR code for all your clients; nothing of theirs shows until they give you access.',
    linkLabel: 'The link',
    copy: 'Copy',
    copied: 'Link copied',
    share: 'Share',
    preview: 'What your client sees',
    viber: 'Viber',
    whatsapp: 'WhatsApp',
    email: 'Email',
    qrAlt: 'QR code with your link for clients',
    qrDownload: 'Download PNG',
    qrFile: 'qr-client-invitation.png',
    qrNote: 'For print, the office or the folder.',
    message: 'The ready message (in Greek, for your clients)',
    messageCopy: 'Copy message',
    messageCopied: 'Message copied',
    firmShown: (name: string) => `Your client sees “Your accountant invites you” and the name “${name}”.`,
    firmHidden: 'Your firm’s name shows to clients once the firm accepts the processing terms.',
    pairTip: 'A client who signs up through your link joins your list with one “Accept”.',
    results: 'How your invitations are doing',
    byLink: (joined: number, active: number) =>
      joined === 0 ? 'By link: no sign-ups yet.'
        : `By link: ${plural(joined, 'sign-up', 'sign-ups')}, ${active} with a property and a document.`,
    byEmail: (sent: number, accepted: number, waiting: number) =>
      sent === 0 ? 'By email: no invitations yet.'
        : `By email: ${plural(sent, 'invitation', 'invitations')}, ${accepted} accepted, ${waiting} waiting.`,
    resultsNote: 'Who signed up is not shown: a client joins your list when they give you access.',
    failed: 'The link was not ready. Try again shortly.',
  },

  // ── Πρόσκληση πελατών με email (BulkInvite) ────────────────────────────
  inviteClients: 'Invite clients',
  inviteIntro: 'Send everyone one message, with your address as the sender. Each person decides for themselves; you see nothing of theirs before they say “yes”.',
  planGreek: 'Plan details are in Greek for now:',
  inviteByEmail: 'Invite by email',
  emails: 'Email addresses, one per line',
  fromCsv: 'From a CSV file',
  csvAria: 'File with your clients',
  sendTo: (n: number) => (n === 0 ? 'Send' : `Send to ${n}`),
  resend: 'The same address gets a message again after 7 days; anyone who answered “no” does not.',
  sentOf: (sent: number, total: number) => `${sent} sent of ${total}`,
  waiting: (n: number, total: number) => `${n} waiting for an answer · ${total} in total`,
  sentOnLine: (d: string) => ` · sent ${d}`,
  takeBack: 'Take it back',
  andMore: (n: number) => `And ${n} more.`,
  historyFailed: 'Your earlier invitations could not be read',
  inviteNotWithdrawn: 'The invitation was not withdrawn',
  invitesNotSent: 'The invitations were not sent. Try again shortly.',
  verifyFirst: 'Confirm your address first: it is the sender your client sees.',
  inviteStatus: {
    sent: 'Sent',
    already_invited: 'Already sent in the last 7 days',
    already_client: 'Already your client',
    declined: 'The client said “no”; it is not sent again',
    accepted: 'Accepted',
    withdrawn: 'You took it back',
    duplicate: 'Duplicate in the list',
    invalid: 'Not an email address',
    self: 'This is your own address',
    rate_limited: 'You reached the limit',
    over_limit: 'Too many at once; send them in a second list',
  } as Record<InviteStatus, string>,

  // ── Η μορφή των αρχείων (ExportFormatCard) ─────────────────────────────
  formatNotSaved: 'The choice was not saved. Try again.',
  formatSaved: 'Saved. Your clients will get this format.',
  clientFiles: 'Client files',
  yourSoftware: 'Your software',
  formatNote: 'Each of your clients downloads their transactions in this format, in Greek.',
  formatLabel: { pylon_kiniseis: 'Pylon (Transactions)', neutral_csv: 'Generic CSV' } as Record<string, string>,
  formatHint: {
    pylon_kiniseis: 'Nine columns, income and expense groups, for one import into Pylon.',
    neutral_csv: 'Nine columns separated by «;», Greek decimals, UTF-8.',
  } as Record<string, string>,
};

export type AccountantEn = typeof ACCOUNTANT_EN;
