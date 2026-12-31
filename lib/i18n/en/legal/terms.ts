// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΟΡΟΙ ΧΡΗΣΗΣ ΣΤΑ ΑΓΓΛΙΚΑ: ΜΕΤΑΦΡΑΣΗ ΓΙΑ ΔΙΕΥΚΟΛΥΝΣΗ, ΟΧΙ ΝΕΟ ΚΕΙΜΕΝΟ
// ─────────────────────────────────────────────────────────────────────────
// Πιστή μετάφραση του app/terms/page.tsx, ενότητα προς ενότητα, με τις ίδιες
// πηγές για κάθε αριθμό (τιμές, ημέρες, όρια, στόχοι). Δεσμευτικό είναι το
// ελληνικό· η σύμβαση συνάπτεται στα ελληνικά και το κείμενο το λέει.
//
// ΣΚΟΠΙΜΕΣ ΑΠΟΚΛΙΣΕΙΣ ΔΙΑΤΥΠΩΣΗΣ, ΟΧΙ ΠΕΡΙΕΧΟΜΕΝΟΥ:
//   · «δωρεάν πακέτο» → «no-subscription plan» και «δωρεάν δοκιμή» → «trial»,
//     με τον κανόνα του προϊόντος για τη λέξη «free» δίπλα σε πακέτο ή τιμή·
//   · τα κουμπιά της υπαναχώρησης έχουν ελληνικά ονόματα στη (μόνο ελληνική)
//     φόρμα· εδώ αποδίδονται στα αγγλικά με τη σημείωση ότι η φόρμα είναι
//     στα ελληνικά.
// ═══════════════════════════════════════════════════════════════════════════
import type { LegalSection } from '@/app/legal-shell';
import { IDENTITY, identityIsPublished } from '@/lib/legal/identity';
import { ANNUAL_PAID_MONTHS, PER_PROPERTY_BILLING_LIVE } from '@/lib/billing/pricing';
import { PLANS, TRIAL_ONE_PROPERTY_FROM_DAY, TRIAL_DAYS, PRIORITY_SUPPORT_LINE, FREE_QUESTIONS_PER_MONTH, type PlanId } from '@/lib/billing/plans';
import { firstPlanWith } from '@/lib/billing/planFeatures';
import { SCAN_LIMITS, TRIAL_SCANS_PER_MONTH } from '@/lib/billing/aiLimits';
import { TRIAL_PLAN, EARLY_ACCESS_DAYS, PROFESSIONAL_MIN_PLAN, PARTNER_MIN_PLAN } from '@/lib/billing/entitlements';
import { fmtFor } from '@/lib/core/format';
import { trialOfferEn } from '@/lib/billing/trialOffer';
import { billingWordsEn, PER_PROPERTY_CHARGE_EN, FIRM_REWARD_RULE_EN, MYDATA_VIA_FIRM_EN } from '@/lib/legal/billingWords';
import { FIRM_ACTIVE_CLIENT_DAYS } from '@/lib/billing/firmReward';
import { PAID_SCAN_TERMS_EN, scanAllowanceEn } from '@/lib/legal/limitWords';
import { WITHDRAWAL_PATH } from '@/lib/legal/withdrawalLabels';
import { enPathFor } from '@/lib/i18n/paths';
import { activeSubprocessors, plannedSubprocessors, type Subprocessor } from '@/lib/legal/subprocessors';
import { siteUrl } from '@/lib/core/site';
import { INVITE_LIMITS } from '@/lib/data/accountantInvites';
import { FIRM_ACCESS_LOG_MONTHS, FIRM_UNDO_DAYS } from '@/lib/legal/firms';
import { PAYER_MAX, REFERENCE_MAX } from '@/lib/data/rentBank';
import { MYDATA_ON } from '@/lib/mydata/flag';
import { MYDATA_JOINT_VERSION, MYDATA_BREACH_NOTICE_HOURS, MYDATA_REQUEST_FORWARD_WORKDAYS } from '@/lib/legal/mydataJoint';
import { BACKUP_RETENTION_DAYS } from '@/lib/legal/subprocessors';
import {
  PRO_PAID_TARGET, PRO_PAID_BONUS_MONTHS, STREAK_TARGET_MONTHS, PARTNER_WELCOME_MONTHS,
  REFERRER_SLOT_MONTHS, PAID_FRIEND_MONTHS, PAID_FRIEND_HOLD_DAYS, REFERRAL_COMP_CAP_MONTHS, REFERRAL_COMP_WINDOW_DAYS,
  PRO_PAID_TIER, rewardMonthTier, partnerWelcomeTier, REFERRAL_FRIEND_DISCOUNT_PCT,
} from '@/lib/referral/referral';
import { PLAN_COPY_EN } from '../plans';
import { identityStatementEn, subprocessorNameEn } from './common';

const fe = fmtFor('en').fe;
const fpRate = fmtFor('en').fpRate;
const name = (id: PlanId) => PLAN_COPY_EN[id].name;
const namesOf = (list: readonly Subprocessor[]): string => {
  const n = list.map(subprocessorNameEn);
  return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};
const propertiesFor = (id: PlanId): string => {
  const n = PLANS[id].maxProperties;
  if (!Number.isFinite(n)) return 'unlimited properties';
  return n === 1 ? 'one property' : `up to ${n} properties`;
};
const months = (n: number): string => (n === 1 ? 'one month' : `${n} months`);
const priceModel = (id: PlanId) => {
  const p = PLANS[id];
  // Per-property billing is stated only while it is charged (PER_PROPERTY_BILLING_LIVE).
  if (!PER_PROPERTY_BILLING_LIVE) {
    return `${fe(p.priceMonthly)} a month, ${Number.isFinite(p.propertyCap) ? `for up to ${p.propertyCap} properties` : 'with no property limit'}`;
  }
  const cap = Number.isFinite(p.propertyCap) ? `, up to ${p.propertyCap} properties` : ', with no property limit';
  return `${fe(p.priceMonthly)} a month for ${p.includedProperties === 1 ? 'the first property' : `${p.includedProperties} properties`} and ${fe(p.extraPropertyMonthly)} a month for each extra one${cap}`;
};

// Τα ονόματα της φόρμας υπαναχώρησης, που είναι στα ελληνικά.
const WITHDRAW_EN = 'Withdraw from the contract here';
const WITHDRAW_CONFIRM_EN = 'Confirm withdrawal';

export const TERMS_EN = {
  title: 'Terms of use',
  metaTitle: 'Terms of use · PROPERWISE',
  description: `Read the terms of a PROPERWISE subscription: prices, the ${TRIAL_DAYS}-day trial, withdrawal, cancellation and your rights as a subscriber.`,
  intro: 'By creating an account you enter into a contract with us and accept these Terms. They are written as simply as possible, with respect for your rights as a consumer. We suggest you read them before you start.',
};

export function termsSectionsEn(): LegalSection[] {
  const words = billingWordsEn();
  const support = IDENTITY.supportEmail;
  const reward = {
    none: name(rewardMonthTier(null)),
    fromOwner: name(rewardMonthTier('owner')),
    fromAgency: name(rewardMonthTier('agency')),
    partnerAccess: name(PARTNER_MIN_PLAN),
    proPaid: name(PRO_PAID_TIER),
    partnerFromOwner: name(partnerWelcomeTier('owner')),
    partnerElse: name(partnerWelcomeTier('office')),
  };
  return [
    { h: 'Definitions', part: 'A. Our agreement', labelled: true, list: [
      '“Service” or “PROPERWISE”: the property management app and all its features.',
      `“We”: the operator of the Service. You can contact us at ${IDENTITY.supportEmail}.`,
      '“You” or “User”: the natural or legal person using the Service.',
      '“Subscription”: paid access to a plan of the Service beyond the no-subscription plan, bought at checkout and charged at the moment of purchase.',
    ] },
    { h: 'When you are a “consumer” and when you are not', p: [
      'Greek Law 2251/1994 on consumer protection, together with the right of withdrawal and the conformity rights described below, covers only natural persons acting outside their trade or profession. An owner managing their own properties is covered.',
      'If you use the Service in the course of a professional activity, that is, if you manage third parties’ properties or invoice related services, the contract is a business contract and the consumer protection provisions do not apply. Everything else applies in full in both cases.',
    ] },
    { h: 'The Service', p: [
      'PROPERWISE is an app for organizing and managing property, for owners and small offices. It provides data entry, calculations (taxes, yields, costs), reports, provider comparison, lease management and Noa, which answers questions about your properties using artificial intelligence.',
      'The Service evolves continuously and some features may change, be added or be withdrawn. We change something included in your subscription only for a valid reason, at no extra cost to you. If the change affects you negatively more than minimally, we inform you in good time and clearly before it takes effect, and you can terminate the contract without charge.',
    ] },
    { h: 'Eligibility and account', p: [
      'To use the Service you must be at least 18 years old and have legal capacity. You declare that the details you enter are accurate and up to date.',
      'You are responsible for the security of your sign-in details and for every action taken from your account. Notify us immediately if you suspect unauthorized access.',
    ] },
    { h: 'How the contract is concluded', p: [
      `The Greek law on electronic commerce (Presidential Decree 131/2003) requires that you know in advance exactly how you become bound. ${words.contractSteps}`,
      'Before every submission you see what you entered and can correct it, by going back or correcting the field in place; every detail of your account remains correctable after sign-up as well. The contract is concluded in Greek; if this English translation differs, the Greek text prevails. It is stored by us and you can read it whenever you like on this page, and every material change to it is notified to you in advance. We have not subscribed to any industry code of conduct.',
    ] },
    { h: 'Subscription, prices and trial', part: 'B. Subscription and money', p: [
      `The “${name('free')}” plan is provided at no charge, without a subscription: ${propertiesFor('free')}, the tax tools, ${SCAN_LIMITS.free} document scans and ${FREE_QUESTIONS_PER_MONTH} questions to Noa a month. There are three subscriptions, with no minimum term. ${PER_PROPERTY_BILLING_LIVE ? 'Each has a base price that includes some properties and a charge for every extra property.' : 'Each has a monthly price and a property limit.'} “${name('owner')}”, with Noa and ${scanAllowanceEn(SCAN_LIMITS.owner)}: ${priceModel('owner')}. “${name('agency')}”, with team management: ${priceModel('agency')}. “${name('office')}”: ${priceModel('office')}.${PER_PROPERTY_BILLING_LIVE ? ` ${PER_PROPERTY_CHARGE_EN}` : ''} Annual billing costs ${ANNUAL_PAID_MONTHS} times the monthly amount. The prices shown apply to consumers in Greece and include the applicable VAT; for customers outside Greece, VAT follows their country. In every case, you see the amount you will be charged at checkout before you confirm, and the VAT breakdown appears on the receipt.`,
      `${trialOfferEn(name(TRIAL_PLAN))} A second property needs a subscription. An account opened before ${fmtFor('en').date(TRIAL_ONE_PROPERTY_FROM_DAY)} may have up to ${PLANS.owner.propertyCap} properties until its trial ends. The trial is given once per account. The same limit and the same allowance apply to a partner while they have no months without charge in force. Months without charge from the referral programme and the prize-draw gift do not draw on the allowance: they have the limits of their plan. The plan you chose at sign-up applies from the activation of the subscription.`,
      words.planChange,
      words.afterTrial,
      `${words.paymentMethodAsked} No charge is ever made using details you have not given yourself for that purpose.`,
      'We reserve the right to adjust prices in the future. Any price change is notified to you by email before the renewal it applies to, in good time for you to decide whether to continue. The new price never applies to a period you have already paid for. Until the renewal you can cancel the subscription or terminate the contract without charge or penalty.',
      'Today there is no charge beyond the plan price. If an optional feature with its own cost is added, it will be switched on only by you, will appear as a separate line before you confirm, and will be listed here with its price before it becomes available.',
    ] },
    { h: 'Payments and billing', p: [
      words.chargingToday,
      ...(words.seller ? [`${words.seller.line} ${words.seller.termsLabel}: ${words.seller.termsUrl}`] : []),
      ...(words.contractParties ? [words.contractParties] : []),
      words.cardData,
      words.subscriptionPlace,
      words.renewal,
    ] },
    { h: 'Right of withdrawal', id: 'ypanachorisi', p: [
      'As a consumer you have the right to withdraw within 14 days of the conclusion of the contract, without giving a reason, under Greek Law 2251/1994 and Directive 2011/83/EU.',
      words.withdrawal,
      `The simplest way is the “${WITHDRAW_EN}” function on the page ${siteUrl(enPathFor(WITHDRAWAL_PATH) ?? WITHDRAWAL_PATH)}, which also appears in the footer of every page and in your Account, under Subscription. It works without signing in too. You fill in your name, your email and the contract, see the whole declaration and submit it with “${WITHDRAW_CONFIRM_EN}”. You immediately receive by email an acknowledgement with the content of the declaration and the date and time of submission. If you have a subscription and are signed in, its renewal is canceled immediately.`,
      `You can also send us a clear statement at ${support} before the period expires, preferably from your account’s email address so that we can find it immediately.${words.withdrawalVia ? ` ${words.withdrawalVia}` : ''} No reason or special form is needed. For example: “I withdraw from the PROPERWISE subscription contract I concluded on [date], with the account [email].” The deadline is met if the statement is sent before it expires, even if we read it later.`,
      'You can also use the model withdrawal form provided by law. Complete it and send it only if you wish to withdraw from the contract:',
    ], form: {
      label: 'Model withdrawal form',
      lines: [
        words.withdrawalTo
          ? `To: ${words.withdrawalTo}, or to ${IDENTITY.tradeName}, which forwards it: ${support}`
          : `To: ${identityIsPublished() ? `${IDENTITY.legalName}, ${IDENTITY.address}, ` : ''}${IDENTITY.tradeName}, ${support}`,
        '',
        'I hereby give notice that I withdraw from my contract for the provision of the following service: PROPERWISE subscription, plan […]',
        '',
        'Ordered on: […]',
        'Name of consumer: […]',
        'Address of consumer: […]',
        'Signature of consumer (only if this form is notified on paper): […]',
        'Date: […]',
      ],
    } },
    { h: 'Cancellation and refunds', p: [
      'You can cancel your subscription at any time from within the app, under subscription management in your Account, without needing to contact us. Cancellation applies from the next billing period and you keep access until the end of the period you have already paid for.',
      'Beyond the rights the law gives you (e.g. withdrawal, or your rights in case of defective performance) and the refund commitment for businesses in the section “Right of withdrawal”, paid periods are not refunded pro rata. If you run into a problem, contact us and we will deal with it in good faith.',
    ] },
    { h: 'Invitation and partner program', id: 'systaseis', part: 'C. Programs and benefits', p: [
      `The Service offers an invitation program on every account. You share your personal link. ${words.live ? `A friend who opens an account from your link and has never bought a subscription gets ${fpRate(REFERRAL_FRIEND_DISCOUNT_PCT)} off their first month if they choose a monthly subscription; the annual plan already carries its own discount and does not combine with it. ` : ''}The friend also starts with the ${TRIAL_DAYS}-day trial, like every new account.`,
      `What you earn, automatically and without asking: ${months(PAID_FRIEND_MONTHS)} as a gift for every friend who becomes a subscriber, once at least ${PAID_FRIEND_HOLD_DAYS} days have passed since their payment and provided their subscription is still in force. If they get their money back, the month is not given. Signing up or activating an account does not by itself earn a reward; extra properties credited for activations before 21/12/2026 apply for ${months(REFERRER_SLOT_MONTHS)} from when they were credited.`,
      `The gift month is on the plan above the one you pay for at the moment you earn it: “${reward.none}” if you pay no subscription or pay for “${name('solo')}”, “${reward.fromOwner}” if you pay for “${name('owner')}” and “${reward.fromAgency}” if you pay for “${name('agency')}” or “${name('office')}”. Gift months are added to the highest plan you have earned. Up to ${REFERRAL_COMP_CAP_MONTHS} gift months are credited within ${REFERRAL_COMP_WINDOW_DAYS} days; any beyond that wait and are credited as soon as they fit.`,
      `Partner program. As a professional, if ${PRO_PAID_TARGET} accounts you invited with a subscription to any plan are activated within the same calendar month, you earn an extra ${months(PRO_PAID_BONUS_MONTHS)} of “${reward.proPaid}”. You claim it from the program screen within the same month.`,
      `Partner status. If you reach this target for ${STREAK_TARGET_MONTHS} consecutive completed months, you obtain partner status. On obtaining it you earn ${months(PARTNER_WELCOME_MONTHS)} of “${reward.partnerFromOwner}” if your plan is “${name('solo')}” or “${name('owner')}”, otherwise ${months(PARTNER_WELCOME_MONTHS)} of “${reward.partnerElse}”. While you hold the status, your account has at least “${reward.partnerAccess}” access without charge, with the question and scan limits set out for the trial. Every month in which you reach the target again gives you the target month, as above. Partners also have priority in the release order of new features, as described in the next section.`,
      `Accounting firms. ${FIRM_REWARD_RULE_EN}${MYDATA_ON ? ` ${MYDATA_VIA_FIRM_EN}` : ''} An active client has a live link to the firm, at least one property and a sign-in within the last ${FIRM_ACTIVE_CLIENT_DAYS} days. The reward lasts while the target is met, applies only to each member’s own account, cannot be exchanged for cash and does not open any client data beyond what the client’s own plan allows.`,
      `${words.compMonths} A gift month runs alongside a subscription you already pay for and does not stop it.`,
      'The program is intended for genuine referrals. Abusive use (self-referrals, fake or duplicate accounts, mass unsolicited promotion) is prohibited. An account with the same phone number as yours gives no reward or discount. We reserve the right to cancel rewards obtained abusively and to amend or terminate the program, with prior notice of material changes.',
    ] },
    { h: 'Priority for new features', p: [
      `Subscribers to “${name('owner')}”, “${name('agency')}” and “${name('office')}” have priority in the release order: every new feature or improvement is added to these plans first, with “${name('office')}” first of all. The mobile app has not been released yet; when it is (App Store and Google Play), these plans will get access ${EARLY_ACCESS_DAYS} days earlier than the others. Priority concerns the order of release, not different service content. Bug fixes, security updates and those needed for the Service to remain in conformity with the contract are released to all plans at the same time.`,
    ] },
    { h: 'Support', p: [
      `For any question or problem, write to ${support}. On the “${name(firstPlanWith(PRIORITY_SUPPORT_LINE))}” plan, “Priority email support” means that your messages to this address are answered before the others. We do not commit to a specific response time; for complaints, the deadline in the section “Complaints and out-of-court resolution” applies.`,
    ] },
    { h: 'Feedback prize draw', id: 'klirosi', p: [
      `For as long as the app announces it, the Service may ask for your opinion once a month and enter you in a prize draw for one year of “${name('agency')}” subscription. The draw may be stopped with prior notice within the app; entries already made count normally in the draw for their month. Taking part is optional and costs nothing: no purchase is required and not taking part does not affect your account in any way.`,
      `Every holder of an active account aged over 18 may take part, with one entry per account per month. The draw takes place at the end of each calendar month: the winner is chosen at random from all the month’s entries and is notified by email at their account address. If they do not reply within 14 days, the prize is drawn again. The value of the prize is ${fe(PLANS.agency.priceAnnual)}, equal to the annual “${name('agency')}” subscription.`,
      `The prize is product value, is credited to the winner’s account and cannot be exchanged for cash or transferred. Your answers are used to improve the Service; they are not published under your name without your explicit consent. Winners’ names are not published either; any participant may ask for confirmation that the draw took place at ${support}. We reserve the right to exclude entries from fake or duplicate accounts and to amend or terminate the draw, with prior notice.`,
    ] },
    { h: 'Acceptable use', part: 'D. What is allowed and who owns what', p: ['You agree not to use the Service to:'], list: [
      'breach laws or the rights of third parties, or enter their data without a legal basis,',
      'attempt unauthorized access, overloading or interference with the security of the systems,',
      'send requests for access to a file to people with whom you have no professional relationship, or to obtain information by deception,',
      'use access to a client’s account beyond the level or purpose for which it was granted, or after it has been revoked,',
      'copy, resell or exploit the Service beyond its intended use.',
    ], note: `Inviting clients by email (a request for access to their file) is available without charge to an accounting or tax firm that has accepted the terms of the “Accounting or tax firm account” section and has declared a valid tax number (up to ${INVITE_LIMITS.freeFirmPerDay} a day and up to ${INVITE_LIMITS.trialTotal} in total until the first client accepts), from the “${name(PROFESSIONAL_MIN_PLAN)}” plan (up to ${INVITE_LIMITS.paidPerDay} a day) and during the trial (up to ${INVITE_LIMITS.trialPerDay} a day and ${INVITE_LIMITS.trialTotal} in total). The recipient decides inside the app; nothing of theirs is visible before they accept. The message is sent with your account’s confirmed address as sender; abuse is a material breach (see “Suspension and termination”).` },
    { h: 'Accounting or tax firm account', id: 'grafeia', p: [
      'A firm account is an account through which an accounting or tax firm views and, where the client allows it, records data in its clients’ accounts. Its use is professional, so consumer protection provisions do not apply (see “When you are a “consumer” and when you are not”).',
      words.firmAccount,
    ], list: [
      'No properties of its own: a firm account does not record properties, tenants, expenses, documents, rents or stays as an owner. A member who has properties of their own uses another account for them.',
      'Members and roles: the firm has at least one Firm manager. The Firm manager invites members, sets roles and assigns clients. Each person belongs to only one active firm. Every active member can use the firm’s features only after a second authentication step.',
      'Responsibility for members: the firm is liable towards us and towards its clients for every action of its members within the Service as for its own. It gives a role and an assignment only to those who need them for their work, removes without delay a member who leaves or no longer needs access and notifies us immediately if it suspects unauthorized access.',
      'Confidentiality: the firm ensures that each of its members is bound to confidentiality, by contract or by professional duty, for whatever they see in clients’ accounts and that this obligation continues after they leave.',
      'Purpose: the firm uses what it sees only for the work the client has entrusted to it. It does not use it for advertising, does not sell it and does not disclose it to third parties beyond what the law requires.',
      'Records on the client’s behalf: at the “Upload receipts” and “Bookkeeping on my behalf” levels the firm records only what the client gave it or what concerns the work entrusted to it and is responsible for its accuracy. Each record bears the name of the firm and of the member and is written to the activity log, which the client sees. The client may correct or delete it, or undo all of a day’s records.',
      'Acceptance of the terms: before the firm sees any client, the Firm manager accepts the terms of this section within the app on behalf of the firm and each member accepts them on joining the firm. Acceptance is recorded with version and date. When the terms change, access to clients stops until the Firm manager and the member accept the new version.',
      'Responsibility for records: the firm is responsible for the accuracy of what it records. We do not check the content of the firm’s records and we are liable only if the Service did not record them as they were given. The client sees the firm’s records in the daily summary and can undo them. All of this is without prejudice to mandatory provisions of law: it does not exclude liability for intent or gross negligence (Article 332 of the Greek Civil Code) nor does it limit consumer rights (Greek Law 2251/1994).',
      'Members outside the EEA: the firm grants access only to members who process clients’ data within the European Economic Area or with the safeguards of Chapter V of Regulation (EU) 2016/679 and is responsible for this.',
      'Loss of licence or cessation: if the firm loses its licence to practise or ceases its activity, it must stop using the firm account for its clients and inform them. The client can revoke the firm’s access at any time from Settings.',
      'Special categories of data: neither the firm nor the client uploads or records special categories of data (Article 9 of Regulation (EU) 2016/679), such as health data, unless they are necessary for a legal tax obligation. When they are found without being needed, they are deleted: the client deletes the document or the record and the firm that finds them notifies the client without delay.',
      `Death of the client: the client’s heirs or legal representative may ask by email to ${support}, with a document proving their capacity, for the account to be closed and the firm’s access to be revoked.`,
      `Processor for the client: for what it records in the client’s account, the firm acts as a processor on the client’s behalf (Article 28 of Regulation (EU) 2016/679) and undertakes towards the client to record only what the level allows and what the client asked for, to bind its members to confidentiality, to notify the client without undue delay of a breach affecting the client’s data (Article 33(2)), to assist the client with data subjects’ requests and not to engage another processor for these records without the client’s permission. We do not become the firm’s processor; for the firm’s records we remain the client’s processor.${MYDATA_ON ? ' For the “myDATA connection” the firm and we are joint controllers, under the section “myDATA connection: joint controller arrangement”.' : ''}`,
      'End of access: when the client revokes access or the firm removes a member, access stops immediately within the Service. The firm does not keep copies of what it saw beyond what the work entrusted to it or the law requires.',
      'Breach: misuse of access to a client’s account is a material breach (see “Suspension and termination”).',
    ] },
    { h: 'Obligations of the firm as a processor', id: 'grafeia-ekteloun', p: [
      'This section supplements the undertakings in the section “Accounting or tax firm account” for what the firm records in the client’s account as a processor (Article 28 GDPR). The firm takes on these obligations directly towards the client, who may rely on them independently. The firm:',
    ], list: [
      'takes appropriate technical and organisational security measures (Article 32 GDPR) for whatever it views, records or downloads from the client’s account, such as the second sign-in step for every member and the safekeeping of every file it downloads;',
      'assists the client, with the information available to it, with the obligations under Articles 32 to 36 GDPR: security of processing, notification and communication of a breach, impact assessment and prior consultation;',
      'does not engage another processor for these records without the client’s prior written authorisation. If the authorisation is general, it informs the client before adding or replacing one, so that the client can object. It binds anyone it engages by contract to the same data protection obligations and remains liable to the client for them;',
      'transfers client data outside the European Economic Area only as the section “Accounting or tax firm account” provides for members outside the EEA, with the safeguards of Chapter V GDPR;',
      'informs the client immediately if, in its opinion, an instruction infringes the GDPR or other data protection provisions;',
      `at the end of the access, what it recorded stays in the client’s account, which the client controls. It deletes copies it kept outside the Service, unless it needs them for the work it was given or the law requires them to be kept. Within the Service the firm continues to see only its own access history for the client, for ${FIRM_ACCESS_LOG_MONTHS} months from each action, not the activity log or the client’s data;`,
      'makes available to the client all information necessary to demonstrate compliance with Article 28 GDPR and allows audits by the client or an auditor the client appoints, at a reasonable time and with reasonable notice.',
    ] },
    // Μετάφραση των ενοτήτων «Σύνδεση myDATA» (app/terms/page.tsx), με την ίδια
    // σημαία και τις ίδιες σταθερές (lib/legal/mydataJoint.ts).
    ...(MYDATA_ON ? [{ h: 'myDATA connection: joint controller arrangement', id: 'mydata-grafeia', p: [
      `This section is the arrangement under Article 26 GDPR between us and the accounting or tax firm that uses the “myDATA connection” (version ${MYDATA_JOINT_VERSION.split('-').reverse().join('/')}). It applies from the moment the accountant accepts it in their workspace, before the first fetch. We keep the version and the time of acceptance. A new version needs a new acceptance and until then fetching stops.`,
    ], list: [
      'Scope: the fetch, that is the use of the firm’s key (user id and subscription key of AADE’s myDATA REST API), the call to the RequestDocs method for the firm’s clients who pressed “Allow”, the reading, filtering and entry of the documents into the client’s Inbox and the access log for them.',
      'Outside scope: what happens in the client’s account after entry (Inbox, automatic recording, retention, erasure) is our processing, under the Privacy Policy. The use the firm makes, as the client’s professional, of the documents it sees, like any other access it has to AADE, is its own processing.',
      'Purpose and means: the purpose is that the client sees on the Service the expense documents that carry their VAT number as recipient, to turn them into property expenses. The firm brings the key and its authorisation on myAADE. We set the platform, the fetching program, the scope and the retention periods. A fetch happens only when the firm asks for it. We send no documents or classifications to AADE.',
      'The key: the firm gives it in each session and we do not store it. It lives only in the memory of its browser tab and in the call that uses it. It is not written to a database, to an application log or to a backup. Every use of it is written to the access log, without the key.',
      'Data and data subjects: expense documents (MARK, issuer’s VAT number and name, type, series, number, date, amounts), clients’ VAT numbers, possible health data by inference and the access log. The data subjects are the firm’s clients who pressed “Allow” and the issuers of their documents.',
      'Information (Articles 13 and 14 GDPR): we provide the text before “Allow”, the Privacy Policy and the essence of this arrangement and we inform issuers. The firm gives no contrary information and refers to our texts.',
      'Legal basis: we collect and prove the client’s consent and their explicit consent for possible health data. The firm holds a valid authorisation on myAADE and a valid professional mandate for each client and complies with the terms of its registration to the myDATA REST API.',
      'Accuracy of the VAT number: the permission is granted only when the client’s VAT number on the Service matches the firm’s confirmation. The firm confirms the VAT number from its authorisations, not from the client’s profile.',
      'Minimisation and retention: we set and apply the limits of the Privacy Policy. The firm does not copy documents outside the Service without the client’s instruction.',
      'Security (Article 32 GDPR): we keep the Service’s access controls, the firm’s mandatory second sign-in step and the access log. The firm keeps its key outside the Service, its myAADE passwords, its account and its devices safe.',
      `Data subjects’ rights: we are the contact point for every request about the fetch, at the contact details of the Privacy Policy. The client and the issuer may exercise their rights against us or against the firm (Article 26(3) GDPR). The firm forwards to us every request about the fetch it receives within ${MYDATA_REQUEST_FORWARD_WORKDAYS} working days. Whoever receives a request coordinates it with the other, so that the data subject gets one answer in time (Article 12(3)).`,
      `Breach: for an incident on the Service we notify the firm at once, at the latest within ${MYDATA_BREACH_NOTICE_HOURS} hours, notify the Data Protection Authority for the fetch and inform our users where required. For an incident on the firm’s side (key, myAADE passwords, account or device) the firm notifies us within the same time, deletes its myDATA REST API registration and notifies the Authority. For the firm’s clients who are not our users the firm makes the assessment and the notification and we provide a timeline and the access log. Each side records the incident (Article 33(5)) and the Article 33 deadlines run for each from the moment it became aware.`,
      'Impact assessment and record of processing (Articles 30 and 35 GDPR): we carry out the impact assessment on behalf of both and give the firm a summary. Each side keeps its own entry in the record of processing.',
      'Processors (Article 28 GDPR): for the fetch we use the Service’s processors listed in the Privacy Policy, under our own contracts. The firm appoints no processor of its own for the fetch.',
      'Audit by AADE or the Data Protection Authority: we provide the access log and a description of the measures. The firm exports the access log for its clients from its workspace and provides the details of its authorisation and mandate.',
      `Term and end: the arrangement applies from its acceptance until the deletion of the firm’s account or termination. Since the key is not stored, at the end there is no key to erase. The documents in the clients’ accounts follow the Privacy Policy. The proof of the clients’ consent stays as long as the Policy sets, even after the firm’s account is deleted. What is erased also leaves the backups within ${BACKUP_RETENTION_DAYS} days.`,
      'Liability: towards data subjects each of the two is liable for the entire damage (Article 82(4) GDPR). Between us liability is shared according to each one’s part in the damage, as follows from the allocation in this section. Whoever compensated the data subject has a right of recourse against the other for that other’s part (Article 82(5)). The arrangement does not limit anyone’s liability towards data subjects.',
      'We publish the essence of the arrangement (Article 26(2) GDPR) in the Privacy Policy and on the screen before “Allow”: who is responsible for what, who informs, the contact point, that rights may be exercised against each and who notifies a breach.',
    ] }] : []),
    ...(MYDATA_ON ? [{ h: 'myDATA connection: the firm’s declarations', id: 'mydata-diloseis', p: [
      'Before the first fetch, the accountant who uses the “myDATA connection” declares the following. We keep the version and the time of the declaration:',
    ], list: [
      'I accept the arrangement in the section “myDATA connection” of the Terms as a joint controller with PROPERWISE.',
      'I am the holder of the user id and the key (subscription key) of the myDATA REST API and have not given them to anyone else.',
      'I use my key through the Service myself, for clients who have authorised me on myAADE, as I would use it in my own software. The Service does not store it and does not use it without my action.',
      'For every client whose VAT number I confirm I hold a valid authorisation on myAADE and a valid professional mandate. I take the VAT number from my authorisations, not from the client’s profile.',
      'I will notify you at once if the mandate ends, if I lose my licence to practise or if the authorisation is revoked.',
      `If an incident happens on my side, I will delete my myDATA REST API registration (which cancels the key) and notify you at the latest within ${MYDATA_BREACH_NOTICE_HOURS} hours.`,
      'I do not use the documents I see on the Service for any other purpose and do not copy them outside the Service without the client’s instruction.',
    ] }] : []),
    { h: 'Your content and license', p: [
      'The data and files you enter remain yours. You grant us a limited, non-exclusive license to store and process them solely so that the Service works for you. You can export or delete them at any time.',
    ] },
    { h: 'Processing agreement for third-party data', id: 'epexergasia', p: [
      'When you enter details of third parties, such as a tenant’s name, tax number (AFM) or lease, you are the controller and we are the processor under Article 28 of the General Data Protection Regulation (Regulation (EU) 2016/679, “GDPR”). This section is the processing agreement between us.',
      'Its subject matter is storing and processing these details solely so that the Service works for you (lease records, instalments, documents, declarations). Its duration is for as long as you keep an account and the details have not been deleted. The categories of data subjects are your tenants and partners and, for rent paid by bank transfer, the payer of the rent, who may be a third party; the categories of data are the identity, contact and lease details you enter and the details of the bank transaction that settled an instalment.',
      'Acceptance is requested within the app before the first time such details are saved, and is recorded with version and date. Without acceptance the details are not saved. As processor we undertake to:',
    ], list: [
      'process the details only on your documented instructions, that is, those you give by using the Service. These include transfers to third countries, which take place only as described in the Privacy Policy (“International transfers”). If the law requires us to carry out other processing, we inform you before it, unless that law prohibits it. We inform you immediately if, in our opinion, an instruction of yours infringes the GDPR;',
      'bind anyone with access to them on our side to confidentiality; members of an accounting firm to which you grant access are bound by the firm itself (see “Accounting or tax firm account”);',
      'take the security measures of Article 32, such as encryption in transit and access control per account;',
      'engage other processors only as listed on the “About us” page. We bind them by contract to the data protection obligations of Article 28 GDPR and remain liable to you for them; the Privacy Policy (“International transfers”) states with whom a contract has been concluded and with whom it is pending. Before adding or replacing one we inform you by email, in good time for you to object. If you object on reasonable grounds and no solution is found, you may terminate the contract without charge;',
      'help you respond to data subjects’ requests, with export and deletion from within the app;',
      'assist you with the obligations of Articles 32 to 36 and inform you without undue delay of a personal data breach;',
      'delete the details when you delete them or close your account, except those the law requires to be kept;',
      'provide you with all information needed to demonstrate compliance with this agreement, and allow audits within a reasonable time.',
    ], after: [
      'When you grant access to an accounting or tax firm, the following also applies. Your choice of level (“Read only”, “Upload receipts”, “Bookkeeping on my behalf”) is your documented instruction to us to allow the firm what the level describes and nothing beyond it; you may change or revoke it at any time. For the records the firm makes in your account you remain the controller and the firm acts as a processor on your behalf, under the terms of the section “Accounting or tax firm account”. We remain your processor: we do not become the firm’s processor and we do not process your data on instructions from the firm that go beyond the level you set.',
      `We keep an access history and an activity log of the firm, so that you can check what happened and undo mistakes. The activity log records which fields changed, not their values; for a tenant it keeps none of their data. The copy of the record before and after the action, needed for the undo, is deleted together with the record and in any event after ${FIRM_UNDO_DAYS} days. The other retention periods are set out in the Privacy Policy, section “Accounting and tax firms”.`,
      `For rent paid by bank transfer the following also applies. For each instalment settled by a transaction in the statement you upload, we process the credit date, the amount, the payer as written by the bank (up to ${PAYER_MAX} characters), the description (up to ${REFERENCE_MAX} characters), how it was matched and a fingerprint (hash) of the transaction. The statement is read on your device and the other transactions are not stored. For these details you are the controller and we are the processor (Article 28 GDPR); you provide the payer with the information required by Article 14 GDPR. The details are kept for as long as the instalment exists and are deleted with it or with your account. On your instruction, the tenant portal shows the collection IBAN and beneficiary name you set.`,
    ] },
    { h: 'Intellectual property', p: [
      'The Service, its design, code, trademarks and our content belong to us and are protected by intellectual property law. You acquire no right in them beyond the right to use the Service under these Terms.',
    ] },
    { h: 'Third-party services', p: [
      `The Service relies on third-party providers: ${namesOf(activeSubprocessors())}. Planned but processing no data today: ${namesOf(plannedSubprocessors())}. What each one does and where is on the “About us” page. For the providers we use, we are liable to you as for our own acts, in accordance with the law. We are not liable for third-party services that you choose and connect yourself, such as your Google account, which are governed by their own terms.`,
    ] },
    { h: 'Artificial intelligence, not professional advice', part: 'E. What we guarantee and our liability', p: [
      'Calculations (taxes, yields, costs) and the answers to your questions to Noa are supportive and indicative. They do not constitute tax, legal, accounting, insurance or investment advice. For binding decisions, always consult the appropriate professional (accountant, lawyer, notary, insurance or investment adviser) or the competent authority.',
      `The no-subscription plan includes ${FREE_QUESTIONS_PER_MONTH} questions to Noa a month and has a monthly limit on document scans; ${PAID_SCAN_TERMS_EN}. During the trial, and for a partner while they have no months without charge in force, scanning is limited to ${TRIAL_SCANS_PER_MONTH} documents a month. Months without charge from the referral programme and the prize-draw gift have the limits of their plan, for scanning as for questions to Noa. Each subscription includes a set number of questions to Noa per day and per month. The limit is in line with the subscription and is shown in the plan comparison within the app; accounts on trial, and a partner while they have no months without charge in force, have a lower limit. When it runs out, questions renew in the next cycle and all other features continue normally. We reserve the right to adjust the limits if the provider’s cost changes significantly, with prior notice. Reducing a limit is a change to the Service: the section “The Service” applies, including your right to terminate the contract without charge.`,
    ] },
    { h: 'Availability and maintenance', p: [
      'We make every reasonable effort to ensure high availability. There may be scheduled or unscheduled interruptions for maintenance or technical reasons; we announce scheduled ones in advance within the app where feasible.',
    ] },
    { h: 'Conformity of the Service and your remedies', p: [
      'Greek Law 4967/2022, which transposed Directive (EU) 2019/770 on contracts for the supply of digital content and digital services, sets out what we owe and what you are entitled to. We do not rely on an “as is” clause.',
      'We must provide a Service that matches its description, is fit for the purposes for which similar services are used, comes with the instructions and support you can reasonably expect, and is kept up to date so that it does not lose conformity for as long as your subscription lasts. These updates are part of the subscription and are not charged separately.',
      'If the Service is not in conformity, you first ask us to bring it into conformity, at no cost to you and within a reasonable time. If we do not, if that is impossible or if the lack of conformity recurs, you are entitled to a proportionate price reduction for the period in which the Service did not work properly, or to terminate the contract with a refund of the corresponding amount. In a serious lack of conformity you may terminate directly. On termination we return your data in a readable format, as the law requires and as you can already do yourself with one button.',
      'These guarantees concern the functioning of the Service. We do not guarantee the tax or financial outcome of your decisions, nor the content of calculations as advice: the section “Artificial intelligence, not professional advice” explains this.',
    ] },
    { h: 'Limitation of liability', p: [
      'We are liable for damage caused by our own fault, in accordance with the law. We keep a daily backup and, if data is lost through a fault of ours, we restore it from the latest one.',
      'If you use the Service as a professional, we are not liable for indirect or consequential loss or for loss of profit, except in cases of intent or gross negligence.',
      'No limitation in these Terms excludes or limits our liability for intent or gross negligence (Article 332 of the Greek Civil Code), or your rights as a consumer under Greek Laws 2251/1994 and 4967/2022. All limitations of liability in these Terms apply subject to mandatory law.',
    ] },
    { h: 'Indemnity', p: [
      'If you use the Service as a professional, you agree to indemnify us against third-party claims arising from unlawful or contract-breaching use of it, in particular from entering their data without a legal basis.',
    ] },
    { h: 'Transfer of the Service', p: [
      'In the future the Service may, in whole or in part, be transferred to another natural or legal person, by sale, contribution or another form of transfer. In that case your contract, your subscription and your data pass to the successor, which is bound by these Terms and by the Privacy Policy as in force at the time of the transfer.',
      'We will inform you in good time and in any case before the transfer takes effect in respect of your data, within the app and by message to your address. If you do not wish to continue with the successor, you can terminate the subscription and download all your data with one button, as you can today; any prepaid and unearned amount is refunded pro rata.',
      'You may not assign your contract or your account to a third party without our consent. The account is personal and is linked to the property data and third-party data you have entered.',
    ] },
    { h: 'Force majeure', p: [
      'We are not liable for failure to perform caused by an event that is unforeseeable and unavoidable even with the utmost care, such as a natural disaster, war, a general internet outage or an act of public authority. A failure of a provider we use is not in itself force majeure. If the failure continues, you may terminate the contract without charge and you are refunded the corresponding prepaid price for the period you did not use. All this applies subject to mandatory law and your rights as a consumer (Greek Law 2251/1994).',
    ] },
    { h: 'Complaints and out-of-court resolution', part: 'F. If something goes wrong', p: [
      `Before any other step, write to us at ${support}. We reply to every complaint without delay and within fourteen (14) days at the latest, with a reasoned position: what we found, what we propose and by when.`,
      'If we do not agree, as a consumer you can turn to the Hellenic Consumer Ombudsman (synigoroskatanaloti.gr), an independent authority that mediates at no cost to you. For a cross-border dispute, the European Consumer Centre Greece (eccgreece.gr) does the same.',
      'The European Online Dispute Resolution (ODR) platform, to which most websites used to refer, ceased operating on 20 July 2025 under Regulation (EU) 2024/3228.',
    ] },
    { h: 'Point of contact and notice of illegal content', id: 'anafora', p: [
      `The single point of contact, for authorities and for users, under Articles 11 and 12 of Regulation (EU) 2022/2065 on digital services, is ${IDENTITY.supportEmail}. You can write to us in Greek or in English.`,
      'If you find content in the Service that you consider illegal, write to us at the same address (Article 16 of the Regulation). Say exactly where the content is, why you consider it illegal, your name and email, and that the notice is made in good faith. We acknowledge receipt, examine the notice without undue delay and objectively, and inform you of our decision.',
      'We do not monitor the content users store in advance and we do not use automated means to review it or decide on it. If we restrict content or suspend an account, the statement of reasons in the section “Suspension and termination” applies.',
    ] },
    { h: 'Suspension and termination', p: [
      `We may suspend or terminate your account, or restrict content you stored, in the event of a material breach of the Terms or if the content is illegal, with prior notice where feasible. We send you by email, at the latest when the restriction takes effect, a clear and specific statement of reasons: what we restricted and for how long, the facts, the provision of the Terms or of the law we rely on, and whether the decision followed a notice from a third party. You can contest it by writing to ${IDENTITY.supportEmail}, without losing your right to go to court. You may also delete your account at any time.`,
      'Deleting your account also cancels your subscription: no further charge is made. The period you have already paid for is not refunded pro rata, beyond what the law provides and the refund commitment for businesses in the section “Right of withdrawal”.',
    ] },
    { h: 'Changes to the Terms', p: [
      'We may update the Terms. For material changes we notify you before they take effect and tell you what changes. If you do not agree, you terminate the contract at no cost, download your data and receive a refund of the corresponding amount for the period you did not use.',
    ] },
    { h: 'Governing law and jurisdiction', p: [
      'These Terms are governed by Greek law. The courts of Greece have jurisdiction over any dispute. As a consumer you keep the right to bring proceedings in the courts of your place of residence as well, where the law provides for it.',
    ] },
    { h: 'Other provisions', p: [
      'If any provision is held invalid, the rest remain in force. You may not assign your rights without our consent. These Terms, together with the Privacy Policy, constitute the entire agreement between us.',
    ] },
  ];
}

export const termsDisclaimerEn = (): string => identityIsPublished()
  ? 'Note: These Terms have been drawn up in accordance with Greek and European consumer protection law. The operator’s full details are on the “About us” page.'
  : `Note: These Terms have been drawn up in accordance with Greek and European consumer protection law. ${identityStatementEn()}`;
