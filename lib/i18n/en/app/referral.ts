// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΡΟΓΡΑΜΜΑ ΣΥΝΕΡΓΑΤΩΝ ΣΤΑ ΑΓΓΛΙΚΑ (app/dashboard/components/TabReferral.tsx)
// ─────────────────────────────────────────────────────────────────────────
// Η οθόνη, ο σύνδεσμος, η πρόοδος και οι προσκλήσεις. ΟΙ ΑΝΤΑΜΟΙΒΕΣ ΜΕΝΟΥΝ
// ΕΛΛΗΝΙΚΕΣ: μήνες συνδρομής «χωρίς χρέωση», η δοκιμή του φίλου, το όριο των
// μηνών. Λέξεις χρέωσης γράφονται μόνο στο lib/legal/billingWords.ts· μια
// αγγλική διατύπωση εδώ θα ήταν νέα δέσμευση χρέωσης. Η οθόνη τις δείχνει με
// lang="el" και το λέει (`rewardsGreek`)· οι Όροι στα αγγλικά τις έχουν
// από το billingWords. Το μήνυμα της πρόσκλησης φεύγει στον παραλήπτη όπως
// είναι, ελληνικό.
// ═══════════════════════════════════════════════════════════════════════════

import { ACTIVATION_MIN_PROPERTIES, ACTIVATION_MIN_DOCUMENTS } from '@/lib/referral/referral';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import type { PlanId } from '@/lib/billing/plans';

export const REFERRAL_EN = {
  planName: (id: PlanId) => PLAN_COPY_EN[id].name,
  rewardsGreek: 'Reward amounts and trial terms are shown in Greek. The program terms are in English.',
  ledePro: 'Every owner you invite reaches you with the same file, in the same structure, with file names that don’t change from year to year. You stop chasing documents in June.',
  ledeIndividual: 'Invite another owner and get a gift month once they subscribe.',
  /** Από πού ήρθε μια ανταμοιβή (`referral_rewards.reason`). */
  reasons: {
    per_referral: 'Friend referral', per_referral_pro: 'Professional referral',
    friends_milestone: 'Friends', per_referral_paid: 'Friend subscriber',
    indiv_volume: 'Monthly target', pro_paid: 'Monthly target',
    referee_welcome: 'Welcome reward', milestone: 'Monthly reward',
    partner: 'Partner status', partner_welcome: 'Partner status', other: 'Reward',
  } as Record<string, string>,
  actProps: `${ACTIVATION_MIN_PROPERTIES === 1 ? 'one property' : `${ACTIVATION_MIN_PROPERTIES} properties`}`,
  actDocs: `${ACTIVATION_MIN_DOCUMENTS === 1 ? 'one document' : `${ACTIVATION_MIN_DOCUMENTS} documents`}`,
  // ── TabReferral.tsx ──
  referralProgress: 'Referral progress',
  wellDoneYouMade: 'Well done, you made it.',
  inviteWithinTheSame: (p0: string | number) => `Invite ${p0} within the same month.`,
  justOneMoreTo: 'Just one more to go.',
  moreToGo: (p0: string | number) => `${p0} more to go.`,
  lastDayOfThe: 'Last day of the month',
  daysLeftUntilThe: (p0: string | number) => `${p0} days left until the end of the month`,
  yourRewardHasBeen: 'Your reward has been recorded. It is credited to your subscription.',
  recording: 'Recording…',
  claimYourReward: 'Claim your reward',
  theRewardWasnT: 'The reward wasn’t recorded. Try again.',
  theReferralCodeWasn: 'The referral code wasn’t recorded',
  invitationQrCode: 'Invitation QR code',
  scanToInvite: 'Scan to invite',
  showTheCodeSo: 'Show the code so your link opens on their phone.',
  done: 'Done',
  properwisePartnerProgram: 'PROPERWISE · Partner program',
  inviteYourClientsGet: 'Invite your clients. Get the same file from all of them.',
  knowAnotherOwner: 'Know another owner?',
  youAreInThe: 'You are in the top ',
  byInvitationsThisMonth: ' by invitations this month',
  ownersInvitedAFriend: ' owners invited a friend this month',
  yourPersonalLink: 'Your personal link',
  code: 'Code ',
  copied: 'Copied',
  copy: 'Copy',
  linkCopied: 'Link copied',
  messageCopied: 'Message copied',
  share: 'Share',
  message: 'Message',
  more: 'More',
  email: 'Email',
  opensANewEmail: 'Opens a new email with the invitation text.',
  qrCode: 'QR code',
  forSomeoneNextTo: 'For someone next to you to scan.',
  invitations: 'Invitations',
  activated: 'Activated',
  subscribersThisMonth: 'Subscribers this month',
  giftMonths: 'Gift months',
  subscribers: 'Subscribers',
  thisYear: 'This year',
  whySendTheLink: 'Why send the link to your clients',
  theSameFileFrom: 'The same file from every client: same structure, same names, every year.',
  aWhatSMissing: 'A “What’s missing” sheet that says it, so you don’t have to look for it.',
  theTrapsCaughtBefore: 'The traps caught before they become mistakes: AMA, gross instead of net, the climate resilience fee.',
  yourOwnLinkPer: 'Your own link per client, read-only. No client list and no third-party details.',
  targetsAndPartnerStatus: 'Targets and partner status',
  thisMonthSTarget: 'This month’s target',
  subscribersOnAnyPlan: 'Subscribers, on any plan',
  partnerStatus: 'Partner status',
  monthsWithTheTarget: 'Months with the target reached',
  months: 'months',
  youAreAProperwise: 'You are a PROPERWISE partner',
  statusActive: 'Status active.',
  hitTheTargetOf: (p0: string | number, p1: string | number) => `Hit the target of ${p0} subscribers for ${p1} months in a row.`,
  priorityAccessToNew: 'Priority access to new releases and upgrades',
  whatYouBothGet: 'What each of you gets',
  youEarn: 'You earn',
  yourFriend: 'Your friend',
  yourInvitations: 'Your invitations',
  of: ' of ',
  activated2: ' activated',
  activationPending: 'Not started yet',
  missingAndRemindThem: (p0: string | number, p1: string | number) => `Missing: ${p0} and ${p1}.`,
  started: (p0: string | number) => `Started ${p0}`,
  noInvitationsYet: 'No invitations yet',
  shareYourLinkEvery: 'Every friend who signs up from your link appears here.',
  yourRewards: 'Your rewards',
  active: 'Active',
  pending: 'Pending',
  programTerms: 'Program terms',
  exportMyData: 'Export my data',
};

export type ReferralEn = typeof REFERRAL_EN;
