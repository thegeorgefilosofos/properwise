import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { fmtFor } from '@/lib/core/format';

const { fpRate } = fmtFor('en');
import { SITE, siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { organizationNode, ORG_REF } from '@/lib/seo/organization';
import { athensToday } from '@/lib/core/time';
import { declarationYear } from '@/lib/core/declarationYear';
import { IDENTITY } from '@/lib/legal/identity';
import { billingWordsEn, freePlanPrice, priceFromEn, FIRM_REWARD_RULE_EN, MYDATA_VIA_FIRM_EN } from '@/lib/legal/billingWords';
import { INVITE_BATCH } from '@/lib/data/inviteBatch';
import { FIRM_REWARD_CLIENTS } from '@/lib/billing/firmReward';
import { PLANS, TRIAL_DAYS } from '@/lib/billing/plans';
import { FEATURE_MIN_PLAN } from '@/lib/billing/entitlements';
import { MYDATA_ON } from '@/lib/mydata/flag';
import {
  PRO_PAID_TARGET, PRO_PAID_BONUS_MONTHS, STREAK_TARGET_MONTHS,
  PARTNER_WELCOME_MONTHS, PARTNER_MONTHLY_FREE_MONTHS, partnerWelcomeTier,
} from '@/lib/referral/referral';
import { ACCOUNTANT_LINK_DAYS } from '@/lib/data/accountantLink';
import { PACK_FILES } from '@/lib/accounting/meetingPack';
import { FIRM_KIND_PARAM } from '@/lib/auth/accountKind';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import { ASSISTANT_NAME_EN as NOA } from '@/lib/i18n/en/noa';
import { countEn } from '@/lib/i18n/en/guides/cite';
import { LANDING_EN } from '@/lib/i18n/en/landing';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { TRUST_LINE } from '../../trustLine';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { AccountantsView, type AccountantsCopy } from '../../logistes/AccountantsView';
import { ACCOUNTANT_ICONS as I } from '../../logistes/icons';
import { sampleStatement, sampleClient } from '../../logistes/sample';
import { INVITE_PREVIEW } from '../../logistes/invitePreview';
import { INVITE_WORDS_EN } from './inviteWords';

// ═══════════════════════════════════════════════════════════════════════════
// «ΓΙΑ ΛΟΓΙΣΤΕΣ» ΣΤΑ ΑΓΓΛΙΚΑ (/en/for-accountants, ζεύγος του /logistes)
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΙΔΙΟ COMPONENT ΜΕ ΤΗΝ ΕΛΛΗΝΙΚΗ (app/logistes/AccountantsView.tsx): ίδιες
// ενότητες, ίδια σειρά, ίδιο παράδειγμα. Εδώ μόνο οι λέξεις, από τις ίδιες πηγές.
// Η εκκρεμότητα του παραδείγματος μεταφράζεται από το κλειδί της· τα ονόματα των
// αρχείων του φακέλου μένουν ελληνικά, όπως είναι μέσα στο zip.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/for-accountants';
/** Ο χώρος του λογιστή και η εγγραφή γραφείου είναι ελληνικά: σκέτο <a>, πλήρης πλοήγηση. */
const WORKSPACE = '/accountant/workspace';
const SIGNUP_FIRM = `/signup?kind=${FIRM_KIND_PARAM}`;
const URL = siteUrl(PATH);
const H1 = 'For accountants: clients’ rent and form E2, in Excel';
const TITLE = `For accountants: rent and form E2 in Excel · ${PRODUCT_NAME}`;
const DESC = 'Owners in Greece send the accountant one link: rent, expenses, stays and form E2 by tax number, in Excel. All clients in one list, with what is missing.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('en-for-accountants') });
}

const plan = (id: keyof typeof PLAN_COPY_EN) => PLAN_COPY_EN[id].name;
const months = (n: number): string => (n === 1 ? 'one month' : `${countEn(n)} months`);
const LINK_PLAN_ID = FEATURE_MIN_PLAN.e2_export;

const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const SC = sampleClient.counts;
/** Η φράση κάθε εκκρεμότητας στα αγγλικά, από το κλειδί της (lib/data/accountant.ts). */
const gapEn = (key: string, item: string): string => ({
  no_properties: 'No property entered yet',
  no_expenses: 'No expenses entered for the tax year',
  uncategorised: n(SC.uncategorised, 'expense without a category', 'expenses without a category'),
  no_supplier_afm: n(SC.noSupplierAfm, 'expense without the supplier’s tax number', 'expenses without the supplier’s tax number'),
  stays_no_fee: n(SC.staysNoFee, 'platform booking without its commission', 'platform bookings without their commission'),
  rents_unpaid: n(SC.rentsUnpaid, 'unpaid rent', 'unpaid rents'),
  owner_afm: 'No tax number (AFM) entered',
  aade_e2: 'The pre-filled E2 hasn’t been uploaded',
  aade_diff: 'The pre-filled E2 doesn’t match',
  pack: 'The accountant’s file hasn’t been sent',
} as Record<string, string>)[key] ?? item;
const READY_EN = sampleClient.gaps.length === 0 ? 'Ready' : sampleClient.ready.blocking === 0 ? 'Almost ready' : 'Not ready to file';

const FAQ = [
  {
    q: 'Are the client’s TAXISnet credentials needed?',
    a: `${TRUST_LINE.en[0]} The link opens without any of the owner’s credentials. The pre-filled E2 is downloaded from myAADE and uploaded separately.`,
  },
  {
    q: 'Is an account needed to see a client’s figures?',
    a: 'No. The link the owner sends opens without an account or a password, read-only. A firm account is needed once, to see all clients together, send requests and download the file they send.',
  },
  {
    q: 'How long is the link valid?',
    a: `${countEn(ACCOUNTANT_LINK_DAYS)} days from the moment the owner creates it. It can be revoked at any time: the old one stops working immediately and a new one is created.`.replace(/^./, c => c.toUpperCase()),
  },
  {
    q: 'Can the accountant change a client’s figures?',
    a: 'No. Anything missing is requested from the owner, who enters it. On their behalf, the accountant uploads only AADE’s pre-filled form E2, for the comparison.',
  },
  {
    q: 'Are tenants or guests visible through the link?',
    a: 'No. The link carries amounts and property details, no third party’s identity: no tenant, no guest, no supplier. Tenants, tax numbers and invoices exist only in the file the owner sends.',
  },
  {
    q: 'Does the E2 in Excel follow the form?',
    a: 'Yes. The columns follow form E2 with its numbering, one sheet per tax number, with Supplements I and II. Anything the app doesn’t record, such as transfers or a payment order for unpaid rent, is listed on the review sheet for the accountant to fill in.',
  },
];

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    organizationNode(),
    { '@type': 'WebPage', '@id': `${URL}#webpage`, url: URL, name: H1, description: DESC, inLanguage: 'en',
      isPartOf: { '@id': `${SITE}/#website` }, publisher: ORG_REF,
      audience: { '@type': 'Audience', audienceType: 'Accountants and tax advisors' },
      about: { '@type': 'Thing', name: 'Clients’ rent, expenses and Greek form E2 in Excel for accountants' } },
    breadcrumbJsonLd([{ name: 'For accountants', path: PATH }], HOME_CRUMB_EN),
    { '@type': 'FAQPage', inLanguage: 'en', mainEntity: FAQ.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ],
};

export default function Page() {
  /** Η χρήση που ανοίγει η πύλη, όπως στην ελληνική σελίδα, σε κάθε απόδοση. */
  const PACK_YEAR = declarationYear(athensToday());
  const words = billingWordsEn();
  const sample = sampleStatement(PACK_YEAR, ['Apartment', 'Studio']);
  const noSub = PLANS[LINK_PLAN_ID].priceMonthly === 0 ? freePlanPrice('en') : null;
  const partner = { fromOwner: plan(partnerWelcomeTier('owner')), otherwise: plan(partnerWelcomeTier('office')) };
  const LINK_PLAN = plan(LINK_PLAN_ID);
  const iw = INVITE_WORDS_EN;

  const c: AccountantsCopy = {
    kicker: 'For accountants',
    h1: H1,
    lede: `Owners keep their rent, expenses and stays in ${PRODUCT_NAME} all year. The accountant sees the tax year as it will be declared, with anything missing listed first and an Excel or CSV file of the transactions.`,
    cta: ['Firm account', SIGNUP_FIRM],
    folderLink: 'The accountant’s file',
    trust: [TRUST_LINE.en[0], `The link is valid for ${countEn(ACCOUNTANT_LINK_DAYS)} days.`],
    note: LANDING_EN.appLanguage,
    win: {
      label: 'Example: one client in the accountant portal',
      portal: 'Accountant portal', client: 'Example client', year: String(PACK_YEAR),
      meta: `${sample.rows.length} properties · Tax year ${PACK_YEAR}`,
      cols: ['Property', 'Income', 'Expenses'], total: 'Total',
      sub: r => r.shortGross > 0
        ? `Short-term${r.missingAtak ? '\u00a0·\u00a0no ATAK' : ''}`
        : `Rent, form E2${r.share ? `\u00a0·\u00a0${fpRate(r.share)}` : ''}`,
      gaps: 'What is missing', gapText: gapEn, more: k => `${k} more`,
      ready: READY_EN,
      source: 'Example with illustrative amounts. Totals and gaps come from the same calculation as the portal.',
    },
    gets: {
      over: 'What the accountant gets',
      h: 'Every client with property, in one place',
      items: [
        { i: I.list, t: 'One client list', d: 'How ready each client is for the tax year, in one word. Those who can’t close come first, with what is missing in plain words.' },
        { i: I.sheet, t: 'Form E2 in Excel', d: 'Columns with the form’s numbering, one sheet per tax number. Includes the E1 codes and ATAK numbers for the cross-check with form E9.' },
        { i: I.building, t: 'The year by property', d: 'Rent as on form E2, short-term rentals at declarable gross, expenses by category and the owner’s share.' },
        { i: I.check, t: 'Comparison with AADE', d: 'The pre-filled E2 is uploaded and the list shows whether it matches or how many differences were found.' },
        { i: I.message, t: 'Requests instead of calls', d: 'A request next to each gap. The owner sees it in their Accounting tab and closes it.' },
        { i: I.download, t: 'One-click download', d: 'One Excel workbook per client, all in one folder, with numeric cells.' },
      ],
    },
    firm: {
      id: 'firm', over: 'For the firm', h: 'Every client with one invitation',
      p: 'The accountant invites clients from the firm’s workspace. Whoever accepts joins the list with their file.',
      rows: [
        { t: 'A list or a CSV file', d: `Up to ${INVITE_BATCH} addresses at a time, sent from the firm’s address. Each client decides; nothing of theirs is visible before they say “yes”.` },
        { t: iw.reward.title, d: FIRM_REWARD_RULE_EN },
        ...(MYDATA_ON ? [{ t: 'myDATA', d: MYDATA_VIA_FIRM_EN }] : []),
      ],
      win: {
        label: 'Example: inviting clients in the firm’s workspace',
        bar: ['Clients', iw.title], title: iw.title, emails: iw.emails, lines: INVITE_PREVIEW.lines.en,
        csv: iw.csv, send: iw.sendTo(INVITE_PREVIEW.rows.length),
        sent: iw.sentOf(INVITE_PREVIEW.rows.filter(r => r.status === 'sent').length, INVITE_PREVIEW.rows.length),
        results: INVITE_PREVIEW.rows.map(r => ({ email: r.email, status: iw.status[r.status], ok: r.status === 'sent' })),
        reward: {
          title: iw.reward.title, count: iw.reward.count(INVITE_PREVIEW.linked), rule: iw.reward.rule,
          pct: Math.round((INVITE_PREVIEW.linked / FIRM_REWARD_CLIENTS) * 100),
        },
        source: 'Example with example.gr addresses: the list and the result of sending. Words and statuses as in the firm’s workspace.',
      },
    },
    access: {
      over: 'Access',
      h: 'No owner credentials',
      p: 'Access belongs to the owner: granted with a link and withdrawn with one tap.',
      steps: [
        { t: 'The owner creates the link', d: `From their Accounting tab, for all their properties. ${noSub ? `Available on every plan, with ${noSub.line.toLowerCase()}.` : `Available from the “${LINK_PLAN}” plan.`}` },
        { t: 'It opens without an account', d: 'Read-only, with no password and no email. It opens on the tax year being filed now.' },
        { t: 'It joins the firm’s list', d: 'With a firm account the link is pasted once and the client stays on the list.' },
      ],
      guards: [
        { i: I.eye, t: 'Read-only', d: 'The client’s figures can’t be changed through the link. Anything missing is requested.' },
        { i: I.clock, t: 'Expiry and revocation', d: `The link is valid for ${countEn(ACCOUNTANT_LINK_DAYS)} days. It can be revoked at any time and the old one stops at once.` },
        { i: I.shield, t: 'No third-party identity', d: 'No tenant, no guest, no supplier. Those stay in the owner’s file.' },
        { i: I.lock, t: 'Verification and history', d: 'Firm members open client files with two-step verification. Every opening is recorded in the firm’s history.' },
      ],
    },
    folder: {
      id: 'file', over: 'The file', h: 'Form E2 in Excel, one file per tax number',
      p: [
        'From their Accounting tab, the owner builds one file for each tax number and tax year and sends it to the accountant. Two spouses’ properties don’t go on the same form: each taxpayer has their own E2.',
        'It downloads from the client list while the link is valid. The comparison with the pre-filled form runs on the owner’s device and the list shows only whether it matches or how many differences were found.',
      ],
      card: `The file for tax year ${PACK_YEAR}`,
      tree: [
        { name: PACK_FILES.cover, what: 'One page: who, what, how much and what is missing.' },
        { name: PACK_FILES.e2(PACK_YEAR), what: 'Form E2 for the tax number, column by column, with Supplements I and II.' },
        { name: PACK_FILES.review, what: 'A comparison with AADE’s pre-filled form by property, short-term stays and what is missing.' },
        { name: `${PACK_FILES.papers}/`, what: 'The year’s invoices and receipts.' },
        { name: '…/', what: 'One subfolder for each property under the tax number.', sub: true },
        { name: `${PACK_FILES.aade}/`, what: 'The original pre-filled form, once it has been uploaded.' },
      ],
      fine: 'File names are in Greek, as they appear in the zip.',
    },
    saved: {
      over: 'Before it reaches the accountant',
      h: 'Less typing, fewer phone calls',
      rows: [
        { t: 'Amounts', d: 'Numeric cells in the .xlsx. The calculation is the same as on screen, so file and screen never disagree.' },
        { t: 'Short-term rentals', d: 'The climate resilience fee is already removed, since it isn’t income. A stay that crosses the new year is split by its nights.' },
        { t: 'Co-ownership', d: 'Income and expenses are also shown for the owner’s share.' },
        { t: 'Pending items', d: 'A request stays on the list as pending, with the date it was sent, until it is closed.' },
        { t: NOA, d: `On the plans that include ${NOA}, from “${plan('owner')}”, the owner asks about their own data. For taxes and returns, ${NOA} explicitly refers them to an accountant.` },
      ],
    },
    price: {
      over: 'Pricing',
      h: 'What it costs',
      lines: [
        words.firmAccount,
        <>The owner’s link is available {noSub ? 'on every plan, starting with the' : 'from the'} <b style={{ color: 'var(--text-primary)', fontWeight: 600 }}>“{LINK_PLAN}”</b> plan{noSub ? ` (${noSub.line.toLowerCase()})` : ` (${priceFromEn(PLANS[LINK_PLAN_ID].priceMonthly)})`}.</>,
      ],
      partner: {
        h: 'Partner program',
        rows: [
          { t: 'Monthly target', d: `${PRO_PAID_TARGET} accounts with a subscription, activated within the same calendar month, earn ${months(PRO_PAID_BONUS_MONTHS)} of “${plan('agency')}”.` },
          { t: 'Partner status', d: `Hitting the target for ${countEn(STREAK_TARGET_MONTHS)} consecutive months: ${months(PARTNER_WELCOME_MONTHS)} of “${partner.fromOwner}” on “${plan('owner')}”, otherwise “${partner.otherwise}”.` },
          { t: 'From then on', d: `Every month that hits the target gives ${months(PARTNER_MONTHLY_FREE_MONTHS)} of subscription without charge.` },
        ],
        fine: `${words.compMonths}${words.partnerTarget ? ` ${words.partnerTarget}` : ''} The invited person starts with the ${TRIAL_DAYS}-day trial, like every new account.`,
        terms: ['The program terms', '/en/terms#systaseis'],
      },
    },
    final: {
      h: 'The first client, from today',
      p: 'A firm account, then the link the owner sent. With an existing account, clients are one tap away.',
      second: ['Clients', WORKSPACE],
      mail: ['For a firm with many clients, or a question before signing up, write to ', '.'],
    },
    faq: { over: 'FAQ', title: 'What accountants ask', list: FAQ },
    fine: 'Amounts are as the owner entered them. The portal also shows an indicative tax as a cross-check, not an assessment; the accountant reviews and files the return.',
  };

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader locale="en" />
      <AccountantsView c={c} sample={sample} client={sampleClient} supportEmail={IDENTITY.supportEmail} hyphen={x => x} />
      <div style={{ height: 'clamp(56px,7vw,88px)' }} />
      <PublicFooter locale="en" />
    </div>
  );
}
