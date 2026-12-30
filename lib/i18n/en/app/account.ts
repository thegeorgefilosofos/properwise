// ═══════════════════════════════════════════════════════════════════════════
// Ο ΥΠΟΛΟΙΠΟΣ ΛΟΓΑΡΙΑΣΜΟΣ ΣΤΑ ΑΓΓΛΙΚΑ (φάση 13)
// ─────────────────────────────────────────────────────────────────────────
// Η ομάδα (OrgTeam), η ασφάλεια (SecuritySettings), η επωνυμία στις αναφορές
// (ReportBranding), τα λογιστικά γραφεία (FirmAccess), «Τι έρχεται»
// (SettingsRoadmap) και οι δύο φόρμες του «Γράψε μας» (SupportForm,
// Feedback). Τα PDF μένουν ελληνικά, όπως κάθε αρχείο· η κλήρωση και τα
// δώρα της μένουν ελληνικά, γιατί λέξεις χρέωσης γράφονται μόνο στο
// lib/legal/billingWords.ts.
// ═══════════════════════════════════════════════════════════════════════════

import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import { PLAN_ORDER, type PlanId } from '@/lib/billing/plans';
import { hasEarlyAccess, FIRST_IN_LINE } from '@/lib/billing/rollout';
import { ACCOUNTANT_EN } from '@/lib/i18n/en/app/accountant';
import type { AccessLevel, FirmDay, LogEntry } from '@/lib/data/firms';

/** «“Owner” and “Agency”»: τα πακέτα προτεραιότητας μετά το πρώτο, με τα αγγλικά τους ονόματα. */
const EARLY_REST = PLAN_ORDER.filter(p => hasEarlyAccess(p) && p !== FIRST_IN_LINE).map(p => `“${PLAN_COPY_EN[p].name}”`).join(' and ');

const list = (xs: string[]) => (xs.length <= 1 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const KIND_WORD: Record<string, string> = {
  document: 'Document', tenant: 'Tenant', bill: 'Bill', rent: 'Rent received', expense: 'Expense', event: 'Installment',
};
const FIELD_WORD: Record<string, string> = {
  amount: 'amount', date: 'date', doc_date: 'date', issue_date: 'issue date', due_date: 'due date',
  payment_date: 'payment date', paid_date: 'payment date', paid_at: 'payment date',
  title: 'title', name: 'name', description: 'description', category: 'category', notes: 'notes',
  period: 'period', period_month: 'month', period_year: 'year', method: 'payment method', payment_method: 'payment method',
  full_name: 'full name', phone: 'phone', email: 'email', afm: 'tax number (AFM)', lease_start: 'lease start',
  lease_end: 'lease end', monthly_rent: 'rent', deposit: 'deposit', status: 'status', paid: 'payment',
  supplier: 'supplier', store_vendor: 'supplier', vat_rate: 'VAT', vat_amount: 'VAT',
};
const ACTION_WORD: Record<string, string> = {
  insert: 'recorded', delete: 'removed', mark_paid: 'payment marked', revert: 'restored',
};
const changed = (fields: string[] | null): string => {
  const words = [...new Set((fields ?? []).map(f => FIELD_WORD[f]).filter(Boolean))];
  const n = fields?.length ?? 0;
  if (words.length === 0) return n === 1 ? 'one field changed' : n > 1 ? `${n} fields changed` : 'changed';
  return `${list(words)} changed`;
};

export const ACCOUNT_EN = {
  /** Το όνομα του πακέτου από το PLAN_COPY_EN, ποτέ γραμμένο εδώ. */
  planName: (id: PlanId) => PLAN_COPY_EN[id].name,
  earlyRest: EARLY_REST,
  loading: 'Loading',
  notSet: 'Not set',
  noDate: 'No date',
  /** Οι αρνήσεις του Supabase Auth στην αλλαγή κωδικού (PW_REFUSED). */
  pwRefused: {
    current_password_invalid: 'Your current password isn’t right.',
    current_password_required: 'Enter your current password to change it.',
    same_password: 'The new password is the same as the current one. Choose another.',
    insufficient_aal: 'Changing the password also needs your two-step verification code. Sign out, log in again and try once more.',
    reauthentication_needed: 'Changing the password needs a recent sign-in. Sign out, log in again and try once more.',
  } as Record<string, string>,
  pwLeaked: 'This password appears in a known data breach. Choose another.',
  pwWeak: 'The password doesn’t meet all the security requirements.',
  // ── Λογιστικά γραφεία (lib/data/firms) ──
  firmKind: ACCOUNTANT_EN.kind,
  firmRole: ACCOUNTANT_EN.role,
  firmReason: ACCOUNTANT_EN.reason,
  /** Το επίπεδο πρόσβασης: όνομα και τι σημαίνει. */
  levels: {
    read: ['Read only', 'The firm sees your details. It writes nothing.'],
    upload: ['Upload documents', 'The firm uploads documents to your properties. You confirm the entry.'],
    keep: ['Keep my books', 'The firm records payments, rent received, tenants and documents for your properties. Properties, settings and billing stay with you.'],
  } as Record<AccessLevel, readonly [string, string]>,
  /** Οι μέρες της αναίρεσης, με τη σειρά του undoDaysFrom. */
  days: [['Today', 'today'], ['Yesterday', 'yesterday'], ['The day before yesterday', 'the day before yesterday']] as readonly (readonly [string, string])[],
  /** «“Firm”: today recorded 2 payments and 1 document.» (daySentence) */
  daySentence: (d: FirmDay, when: string): string => {
    const c = d.counts;
    const pay = (c.bill ?? 0) + (c.event ?? 0) + (c.expense ?? 0);
    const parts: string[] = [];
    const say = (n: number, one: string, many: string) => { if (n > 0) parts.push(`${n} ${n === 1 ? one : many}`); };
    say(pay, 'payment', 'payments');
    say(c.rent ?? 0, 'rent receipt', 'rent receipts');
    say(c.tenant ?? 0, 'tenant', 'tenants');
    say(c.document ?? 0, 'document', 'documents');
    return parts.length ? `“${d.firmName}” recorded ${list(parts)} ${when}.` : '';
  },
  /** «Bill “Power March” · amount and due date changed» (logLine). */
  logLine: (r: Pick<LogEntry, 'kind' | 'action' | 'label' | 'fields'>): string => {
    const what = r.label ? `${KIND_WORD[r.kind] ?? r.kind} “${r.label}”` : (KIND_WORD[r.kind] ?? r.kind);
    return `${what} · ${r.action === 'update' ? changed(r.fields) : ACTION_WORD[r.action] ?? r.action}`;
  },
  /** «Τι έρχεται»: η σύνδεση με την τράπεζα (ITEMS του SettingsRoadmap). */
  items: [{
    name: 'Bank connection',
    line: 'Your transactions, ready to record.',
    detail: 'You connect your account from your bank’s own page, read-only. Each transaction appears ready and you record it with one tap.',
    chip: 'Coming soon',
  }],
  // ── OrgTeam.tsx ──
  owner: 'Owner',
  member: 'Member',
  active: 'Active',
  invited: 'Invited',
  revoked: 'Declined',
  edit: 'Edit',
  read: 'Read',
  theChangeWasnT: 'The change wasn’t saved.',
  savingDidnTFinish: 'Saving didn’t finish.',
  enterAValidEmail: 'Enter a valid email.',
  theInvitationWasnT: 'The invitation wasn’t sent.',
  anInvitationWasSent: (p0: string | number) => `An invitation was sent by email to ${p0}.`,
  memberWasAddedThey: (p0: string | number) => `The invitation for ${p0} is saved. They get access once they log in with this email and press “Accept”.`,
  removingDidnTFinish: 'Removing didn’t finish.',
  removeAskTitle: (email: string) => `Remove member ${email}?`,
  removeAskBody: 'They lose access to your properties right away. Anything they changed stays.',
  /** Η πρόσκληση και η γραμμή πάνω από ακίνητο ομάδας (TeamNotices.tsx). */
  teamNotices: {
    title: (org: string) => (org ? `You’re invited to the team “${org}”` : 'You’re invited to a team'),
    from: (inviter: string) => `From ${inviter}. If you accept, you’ll see the properties they assign to you.`,
    accept: 'Accept', no: 'No',
    failed: 'Your answer wasn’t saved. Try again.',
    accepted: 'You joined the team. Its properties are in your list.',
    of: (org: string) => (org ? `Property of the team “${org}”.` : 'A property of your team.'),
    ownerOnly: 'Only the owner can see the details on this screen.',
    edit: 'You can change what’s there. The owner adds new entries.',
    read: 'You can only view it.',
    noMoney: 'You can’t see the finances or the tenants.',
    hiddenTitle: 'Hidden from you',
    hiddenHint: 'The owner keeps the finances and the tenants hidden. If you need them, ask the owner for access.',
    openFile: 'Property File',
  },
  changingAccessDidnT: 'Changing access didn’t finish.',
  theRequestWasnT: 'The request wasn’t sent.',
  theTeamOpensWith: (p0: string | number) => `The team opens with the “${p0}” plan`,
  yourSubscriptionDoesnT: 'Your subscription doesn’t cover it. With that plan, chosen under Subscription above, you set up a firm and invite colleagues.',
  theTeamDetailsDidn: 'The team details didn’t load',
  weCouldnTRead: 'We couldn’t read whether you belong to an organization. Refresh the page and try again shortly.',
  youHaveEditRights: 'You have edit rights to the portfolio.',
  theEditRequestWas: 'The edit request was sent to the owner.',
  requestEditRights: 'Request edit rights',
  teamsYouAreIn: 'Teams you’re a member of',
  unnamedTeam: 'Unnamed team',
  youCanOnlyView: 'You can only view.',
  leaveTeam: 'Leave',
  leaveAskTitle: (org: string) => (org ? `Leave the team “${org}”?` : 'Leave the team?'),
  leaveAskBody: 'You won’t see its properties any more. To rejoin, you need a new invitation.',
  leftTeam: 'You left the team.',
  leaveFailed: 'Leaving didn’t finish. Try again.',
  aMemberAskedYou: 'A member asked you to upgrade the subscription.',
  gotIt: 'Got it',
  organizationName: 'Organization name',
  theNameYourTeam: 'The name your team sees.',
  teamName: 'Team name',
  yourFirmSName: 'Your firm’s name',
  saving: 'Saving…',
  save: 'Save',
  cancel: 'Cancel',
  saved: 'Saved ✓',
  change: 'Change',
  members: 'Members',
  yourOrganizationSTeam: 'Your organization’s team.',
  noMembersYet: 'No members yet',
  inviteColleaguesAndGive: 'Invite colleagues and give them access to specific properties.',
  organizationMembers: 'Organization members',
  role: 'Role',
  status: 'Status',
  you: 'You',
  asksToEdit: 'Asks to edit',
  approve: 'Approve',
  no: 'No',
  access: 'Access',
  remove: 'Remove',
  permissions: 'Permissions',
  k: (p0: string | number, p1: string | number) => `${p0} ${p1}`,
  allProperties: 'All properties',
  withFinances: 'with finances',
  withoutFinances: 'without finances',
  financialDetails: 'Financial details',
  rentExpensesBillsLoans: 'Rent, expenses, bills, loans and accounting.',
  visible: 'Visible',
  hidden: 'Hidden',
  properties: 'Properties',
  whichPropertiesTheMember: 'Which properties the member can access.',
  all: 'All',
  selected: 'Selected',
  inviteAMember: 'Invite a member',
  emailAddressToInvite: 'Email address to invite',
  theMemberSEmail: 'e.g. maria@example.com',
  inviting: 'Inviting…',
  invite: 'Invite',
  weSendAnInvitation: 'We send an invitation by email. The member logs in with the same email, presses “Accept” and starts with read rights. The owner allows editing from the “Access” column.',
  theOwnerHasFull: 'The owner has full control. Each member has two permissions that you give: “Access” (editing and deleting) and “Finances” (rent, expenses, loans and tenants).',
  // ── SecuritySettings.tsx ──
  theAccountDetailsCouldn: 'The account details couldn’t be read',
  twoStepVerificationWasn: 'Two-step verification wasn’t turned on',
  theCodeIsnT: 'The code isn’t right. Try again.',
  twoStepVerificationWasn2: 'Two-step verification wasn’t turned off',
  twoStepVerificationWasn3: 'Two-step verification wasn’t turned off: the server kept your device. Don’t delete the authenticator app, and try again.',
  twoStepVerificationWasn4: 'Two-step verification wasn’t turned off. Try again.',
  theTwoPasswordsDon: 'The two passwords don’t match.',
  thePasswordDidnT: 'The password didn’t change',
  thePasswordWasUpdated: 'The password was updated, but your other devices weren’t signed out. Close them with “Sign out of all devices” below.',
  thePasswordWasUpdated2: 'The password was updated. We signed out every other device where your account was open.',
  refreshThePageUntil: ' Refresh the page: until they are read, the sign-in details below aren’t valid.',
  password: 'Password',
  atLeastCharactersWith: (p0: string | number) => `At least ${p0} characters, with a lowercase letter, a capital, a number and a symbol.`,
  currentPassword: 'Current password',
  newPassword: 'New password',
  confirm: 'Confirm',
  saving2: 'Saving…',
  save2: 'Save',
  twoStepVerification: 'Two-step verification',
  aSecondLayerOf: 'A second layer of security, with any authenticator app (Google Authenticator, Authy, Microsoft Authenticator, 1Password).',
  checkingStatus: 'Checking status',
  twoStepVerificationIsn: 'Two-step verification isn’t available right now.',
  evenIfYourPassword: 'Even if your password leaks, no one can log in without the temporary code from your own app.',
  itAppliesOnlyTo: 'It applies only to your account; each team member has their own account and their own verification, so turning it on here doesn’t affect anyone else’s access.',
  turningOn: 'Turning on…',
  turnOn: 'Turn on',
  n1ScanTheQr: '1. Scan the QR code with your authenticator app',
  verificationQrCode: 'Verification QR code',
  orEnterTheCode: 'or enter the code manually',
  n2EnterTheSix: '2. Enter the six-digit code from the app',
  confirming: 'Confirming…',
  cancel2: 'Cancel',
  active2: 'Active',
  turningOff: 'Turning off…',
  confirmTurningOff: 'Confirm turning off',
  turnOff: 'Turn off',
  yourAccountWillBe: 'Your account will be protected by your password alone.',
  currentSession: 'Current session',
  email: 'Email',
  lastSignIn: 'Last sign-in',
  signOutEverywhere: 'Sign out everywhere',
  endsTheSessionOn: 'Ends the session on every device and browser. You will need to log in again.',
  signingOut: 'Signing out…',
  signOutOfAll: 'Sign out of all devices',
  // ── FirmAccess.tsx ──
  revokeAccess: (p0: string | number) => `Revoke access: ${p0}`,
  fromThisMomentNo: 'From this moment no member of the firm sees your details. Your link is renewed, so no copy of the old one opens. Anything the firm has already entered stays in your account.',
  revokeTheFirm: 'Revoke the firm',
  accessRevoked: 'Access revoked.',
  levelNeedsDpa: 'The level did not change: you need to accept the data processing agreement.',
  accountingFirms: 'Accounting firms',
  theFirmsThatSee: 'The firms that see you couldn’t be read. Their access hasn’t changed.',
  tryAgain: 'Try again',
  since: (p0: string | number, p1: string | number) => `${p0} · since ${p1}`,
  openedYourFileOn: (p0: string | number) => ` · opened your file on ${p0}`,
  whoSeesYou: (p0: string | number) => `Who sees you: ${p0}`,
  whatIsAllowedTo: (p0: string | number) => `What ${p0} is allowed to do`,
  theEntriesCouldnT: 'The entries couldn’t be read. Try again.',
  undoAll: (p0: string | number, p1: string | number) => `Undo all: ${p0}, ${p1}`,
  everythingTheFirmEntered: (p0: string | number, p1: string | number) => `Everything the firm ${p1} entered ${p0} is removed, and the payments it marked reopen. Anything you changed in the meantime stays.`,
  undoAll2: 'Undo all',
  theFirmSEntries: (p0: string | number) => `The firm’s entries from ${p0} were undone.`,
  theFirmAddedA: 'The firm added a tenant. Let the tenant know how their details are processed.',
  view: 'View',
  daySubtitle: (p0: string | number, p1: string | number, p2: string | number) => `${p0}, ${p1} · ${p2}`,
  ok: 'OK',
  k3: (p0: string | number, p1: string | number) => `${p0} · ${p1}`,
  // ── ReportBranding.tsx ──
  theBrandingCouldnT: 'The branding couldn’t be read',
  theFileIsnT: 'The file isn’t a PNG, JPG or WebP image.',
  theImageCouldnT: 'The image couldn’t be processed. Try another file.',
  theFileIsToo: 'The file is too large. Choose an image up to 500 KB.',
  theBrandingWasnT: 'The branding wasn’t saved',
  brandingOnReports: 'Branding on reports',
  availableFromThe: 'Available from the “',
  planWithTheUpgrade: '” plan. With the upgrade, every printable PDF carries your business’s logo, details and colors.',
  seeThePlans: 'See the plans',
  yourBusinessName: 'Your business name',
  whateverYouSetHere: 'Whatever you set here goes into the header of every PDF you send',
  showMyBrandingOn: 'Show my branding on reports',
  businessOrOfficeName: 'Business or office name',
  realEstateOffice: 'Real estate office',
  contactPhone: 'Contact phone',
  contactEmail: 'Contact email',
  contactPhoneInvalid: 'The phone number needs 10 digits. Write a number from abroad with a + in front.',
  contactEmailInvalid: 'That email doesn’t look right. Check the @ and the ending (e.g. .com).',
  logo: 'Logo',
  businessLogo: 'Business logo',
  change2: 'Change',
  uploadALogo: 'Upload a logo',
  remove2: 'Remove',
  pngJpgOrWebp: 'PNG, JPG or WebP · up to 500 KB · resized automatically',
  color: 'Color',
  brandColor: 'Brand color',
  brandColorCode: 'Brand color code',
  thisIsHowIt: 'This is how it will look (reports are in Greek)',
  properwiseMark: 'PROPERWISE mark',
  refreshThePageUntil2: ' Refresh the page; until it is read, saving stays closed so that blanks aren’t written over your details.',
  saving3: 'Saving…',
  saved2: 'Saved',
  saveBranding: 'Save branding',
  // ── SettingsRoadmap.tsx ──
  youLeftTheList: 'You left the list. You can join again whenever you like.',
  youDidnTLeave: 'You didn’t leave the list. Try again.',
  whatSComing: 'What’s coming',
  noDates: 'No dates.',
  mobileApp: 'Mobile app',
  inDevelopment: 'In development',
  youPhotographADocument: 'You photograph a document and it is recorded on its own, wherever you are.',
  itWillOpenFirst: (p0: string | number, p1: string | number) => ` It will open first for “${p0}”, then for ${p1} and Partners, and later for everyone.`,
  isInThePriority: (p0: string | number) => ` “${p0}” is in the priority group.`,
  youAlreadyHaveIt: 'You already have it on your home screen.',
  deviceNotificationsAreTurned: 'Device notifications are turned on from “Account”, under “Notifications”.',
  installItOnYour: 'Install it on your home screen now.',
  itOpensWithIts: 'It opens with its own icon, without an address bar, and it can receive notifications.',
  in: 'In ',
  menuInstallAppIn: ': menu “⋮” · “Install app”. In ',
  shareAddToHome: ': “Share” · “Add to Home Screen”.',
  install: 'Install',
  weLlLetYou: 'We’ll let you know',
  leaving: 'Leaving…',
  leaveTheList: 'Leave the list',
  signingUp: 'Signing up…',
  notifyMeWhenIt: 'Notify me when it’s out',
  less: 'Less',
  more: 'More',
  // ── Feedback.tsx ──
  somethingWentWrongTry: 'Your message wasn’t sent. Try again shortly.',
  writeAFewMore: 'Write a few more words, so we understand exactly what you mean.',
  reviewDraw: 'Review draw',
  iAmOver18: 'I am over 18',
  iAcceptTheGift: 'I accept the gift',
  itDidnTGo: 'It didn’t go through just now. Try again shortly.',
  in1Day: 'in 1 day',
  inDays: (p0: string | number) => `in ${p0} days`,
  thankYouWeHeard: 'Thank you, we heard you.',
  weKeptItAnd: (p0: string | number) => `We kept it and the team is looking at it. Have another idea? Tell us again ${p0}.`,
  weAlreadyHaveYour: (p0: string | number) => `We already have your message for this month and are working on it. Tell us your opinion again ${p0}.`,
  close: 'Close',
  makeProperwiseBetter: 'Make PROPERWISE better',
  yourMessage: 'Your message',
  writeFreelyInYour: 'Write freely, in your own words. What would help you most?',
  greatYourMessageIs: 'Great, your message is ready.',
  writeAFewMore2: (p0: string | number, p1: string | number) => `Write a few more words (${p0}/${p1}).`,
  drawTerms: 'Draw terms',
  sending: 'Sending…',
  send: 'Send',
  anotherTime: 'Another time',
  withYourNameOnce: 'With your name, once a month.',
  // ── SupportForm.tsx ──
  theMessageWasnT: 'The message wasn’t sent.',
  yourMessageWasSent: 'Your message was sent. We will reply to your account email.',
  theMessageWasnT2: 'The message wasn’t sent. Check your connection and try again.',
  support: 'Support',
  theReplyComesTo: 'The reply comes to your account email.',
  withMessagesFromHere: (p0: string | number) => ` With “${p0}”, messages from here are answered with priority.`,
  subject: 'Subject',
  subjectOptional: 'Subject (optional)',
  yourMessage2: 'Your message',
  whatDoYouNeed: 'What do you need?',
  sent: 'Sent.',
  sending2: 'Sending…',
  send2: 'Send',
};

export type AccountEn = typeof ACCOUNT_EN;
