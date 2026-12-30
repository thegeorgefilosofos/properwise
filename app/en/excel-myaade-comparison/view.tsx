// ═══════════════════════════════════════════════════════════════════════════
// /en/excel-myaade-comparison: EXCEL, myAADE Ή PROPERWISE, ΣΤΑ ΑΓΓΛΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Ζεύγος του /sygkrisi-excel-myaade (app/sygkrisi-excel-myaade/view.tsx): ίδιες
// ενότητες, ίδιες γραμμές, ίδιες ερωτήσεις. Κάθε πρόταση για το προϊόν αντιστοιχεί
// στον κώδικα που γράφει εκείνο το αρχείο· τιμή και πακέτο από το PLANS και το
// billingWords. Χωρίς ορατή ημερομηνία, όπως και το ελληνικό.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { T } from '@/components/tokens';
import { siteUrl, SITE, PRODUCT_NAME } from '@/lib/core/site';
import { PLANS, FREE_SCANS_PER_MONTH } from '@/lib/billing/plans';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import { freePlanPrice, priceFromEn, pricingFromLineEn } from '@/lib/legal/billingWords';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { organizationNode, ORG_REF } from '@/lib/seo/organization';
import { PublicHeader, PublicFooter, JsonLd, ToolCta, WRAP, WRAP_PAD } from '../../PublicChrome';
import { HubLink } from '../../HubParts';
import { TRUST_LINE } from '../../trustLine';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { Crumbs, Section, TwoCol, FactCard, LinkBox, FaqGrid, type FaqItem } from '../../thema/parts';
import { PAID_FROM } from '../../sygkrisi-excel-myaade/view';

const PATH = '/en/excel-myaade-comparison';
const URL = siteUrl(PATH);
const LABEL = `Excel, myAADE or ${PRODUCT_NAME}`;
const TITLE = 'Excel or myAADE for your Greek property: what each does';
const DESC = 'myAADE gives you a pre-filled form E2 and Excel keeps what you type. '
  + 'What neither covers: checking the E2, ENFIA, deadlines and the accountant’s file.';

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('en-excel-myaade-comparison') });

/** Το πακέτο χωρίς συνδρομή. */
const PLAN = PLANS.free;
const PLAN_NAME = PLAN_COPY_EN.free.name;
const propertiesWord = (n: number) => (n === 1 ? 'one property' : `${n} properties`);
const lower = (s: string) => s[0].toLowerCase() + s.slice(1);

const P = { fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: `0 0 ${T.sp.lg}px`, textWrap: 'pretty' } as const;
const STRONG = { color: 'var(--text-primary)', fontWeight: 600 } as const;

/** Μία γραμμή του πίνακα: τι κάνει το καθένα για το ίδιο θέμα. */
interface Row { topic: string; aade: string; excel: string; app: string }

const ROWS: readonly Row[] = [
  {
    topic: 'Form E2 for rent',
    aade: 'Gives you the form pre-filled, from the data AADE holds.',
    excel: 'Does not know the form. You set up the columns by hand.',
    app: 'Compares the pre-filled form with the owner’s records lease by lease and lists every difference.',
  },
  {
    topic: 'Rent, expenses and tenants',
    aade: 'Shows what has been declared to AADE.',
    excel: 'Keeps what you type, with no checks.',
    app: 'Rent due and received, expenses and the tenant for each property, all year.',
  },
  {
    topic: 'Lease declaration',
    aade: 'This is where you file it.',
    excel: 'Does not check it.',
    app: 'Checks tax numbers, the ATAK (the property’s tax ID number) and dates before you file and shows the deadline.',
  },
  {
    topic: 'ENFIA',
    aade: 'The assessment notice, once it is issued.',
    excel: 'Only with formulas you write and update yourself.',
    app: 'A calculation for each property with the coefficients and reductions in the law.',
  },
  {
    topic: 'Deadlines',
    aade: 'The place where you file.',
    excel: 'Does not know any deadline.',
    app: 'A calendar for each property, with an email before every deadline.',
  },
  {
    topic: 'For the accountant',
    aade: 'The form as AADE prepared it.',
    excel: 'A file in whatever layout each person gave it.',
    app: 'Form E2 in Excel with the columns of the official form, one sheet per tax number.',
  },
  {
    topic: 'TAXISnet credentials',
    aade: 'Needed to sign in.',
    excel: 'Not needed.',
    app: TRUST_LINE.en[0],
  },
];

export default function Page() {
  const noFee = freePlanPrice('en');
  const priceLine = noFee ? noFee.line : priceFromEn(PLAN.priceMonthly);
  const forWhat = `for ${propertiesWord(PLAN.maxProperties)}`;

  const FAQ: readonly FaqItem[] = [
    {
      q: 'Do I need to give my TAXISnet credentials?',
      a: `${TRUST_LINE.en[0]} You download the pre-filled form E2 from myAADE and add it yourself, as a PDF, by pasting it or by hand.`,
    },
    {
      q: `Does ${PRODUCT_NAME} file the return?`,
      a: 'No. It checks before you file and gives you the details in the order of the form. You or your accountant file it on myAADE.',
    },
    {
      q: 'What if the pre-filled form does not match my records?',
      a: 'Each difference shows both amounts and where to correct it. Where the data is not enough to tell which one is right, the action is “Check with your accountant”.',
    },
    {
      q: 'How much does it cost for one property?',
      a: `${noFee ? `The “${PLAN_NAME}” plan covers ${propertiesWord(PLAN.maxProperties)} with ${lower(noFee.line)}` : `The “${PLAN_NAME}” plan costs ${priceLine} ${forWhat}`}. It includes form E2 for the accountant, ENFIA and the lease declaration check. ${pricingFromLineEn(PAID_FROM)}`,
      link: { href: '/en/pricing', label: 'All plans' },
    },
    {
      q: 'Where is my data kept?',
      a: `${TRUST_LINE.en[1]} Each account is separate and the accountant sees only what the owner opens to them with a link.`,
      link: { href: '/en/trust', label: 'About us' },
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'WebPage', '@id': `${URL}#webpage`, url: URL, name: TITLE, description: DESC, inLanguage: 'en',
        isPartOf: { '@id': `${SITE}/#website` }, publisher: ORG_REF,
        about: { '@type': 'Thing', name: 'Property records, Greek form E2 and ENFIA: Excel, myAADE and an app' },
      },
      { '@id': `${URL}#breadcrumb`, ...breadcrumbJsonLd([{ name: LABEL, path: PATH }], HOME_CRUMB_EN) },
      { '@type': 'FAQPage', inLanguage: 'en', mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  };

  const aside = <>
    <FactCard title={`The “${PLAN_NAME}” plan`} facts={[
      { k: 'Price', v: priceLine },
      { k: 'Properties', v: String(PLAN.maxProperties) },
      { k: 'Scans a month', v: String(FREE_SCANS_PER_MONTH) },
      { k: 'TAXISnet credentials', v: 'Not required' },
    ]} note={TRUST_LINE.en[1]} />
    <LinkBox title="The same topics, without an account" links={[
      { href: '/en/form-e2-guide', label: 'Form E2, column by column' },
      { href: '/en/enfia-calculator', label: 'ENFIA calculator' },
      { href: '/en/tax-deadlines', label: 'Tax deadlines for owners' },
      { href: '/en/for-accountants', label: 'For accountants' },
      { href: '/en/methodology', label: 'How we calculate' },
    ]} />
  </>;

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader locale="en" entry="guide" />
      <main data-nohy="" style={{ ...WRAP, padding: `clamp(24px,3.4vw,40px) ${WRAP_PAD} clamp(48px,6vw,80px)` }}>
        <Crumbs home={['/en', 'Home', 'Breadcrumb']} trail={[]} current={LABEL} />
        <TwoCol asideLabel={`The “${PLAN_NAME}” plan`} aside={aside} main={<>
          <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
            lineHeight: 1.1, margin: `0 0 ${T.sp.xl}px`, textWrap: 'balance' }}>
            {TITLE}
          </h1>
          <p style={{ ...P, fontSize: 18, color: 'var(--text-primary)' }}>
            {`myAADE, the online portal of the Greek tax authority AADE, gives you form E2 (the schedule of property income) pre-filled. Excel keeps what you type into it. ${PRODUCT_NAME} keeps rent, expenses and tenants all year, checks the pre-filled form against them and gives your accountant a finished file.`}
          </p>
          <p style={{ ...P, margin: 0 }}>
            None of the three replaces the others. You still file the return on myAADE and the accountant’s file is still an Excel
            file. What changes is who keeps the year’s records and who checks them.
          </p>
        </>} />

        <Section id="table" over="The comparison" title="What each one does"
          lede="One topic per row, with what each one does today.">
          <div className="po-table-box" style={{ marginTop: 14 }}>
            <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
              <table className="po-table po-stack po-stack-cmp tbl-fixed" style={{ '--tbl-min': '680px' } as CSSProperties}>
                <caption>{`myAADE, Excel and ${PRODUCT_NAME}, topic by topic`}</caption>
                <colgroup><col style={{ width: '19%' }} /><col style={{ width: '25%' }} /><col style={{ width: '25%' }} /><col style={{ width: '31%' }} /></colgroup>
                <thead>
                  <tr>
                    <th scope="col">Topic</th>
                    <th scope="col">myAADE</th>
                    <th scope="col">Excel</th>
                    <th scope="col">{PRODUCT_NAME}</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(r => (
                    <tr key={r.topic}>
                      <th scope="row">{r.topic}</th>
                      <td className="po-stack-full" data-label="myAADE">{r.aade}</td>
                      <td className="po-stack-full" data-label="Excel">{r.excel}</td>
                      <td className="po-stack-full" data-label={PRODUCT_NAME}>{r.app}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Section>

        <div className="th-split">
          <Section id="myaade" over="myAADE" title="The first source, not its own check">
            <p style={P}>
              The pre-filled form E2 comes from the data AADE holds and the taxpayer can correct it. To know whether it needs a
              correction, you need records of your own: the rent that was agreed, the rent that was paid and the months it covers.
            </p>
            <p style={{ ...P, margin: 0 }}>
              {`On ${PRODUCT_NAME} you add the pre-filled form once and it is compared with the year’s records, lease by lease. Each difference shows both amounts and where to correct it. Your accountant can add the same form from their own workspace.`}
            </p>
          </Section>

          <Section id="excel" over="Excel" title="It keeps numbers, not rules">
            <p style={P}>
              A spreadsheet keeps what you type. It does not know the tax brackets for rent, the coefficients of ENFIA (the annual
              property tax) or the deadline for a lease declaration. When the law changes, the formulas stay the same until someone
              changes them.
            </p>
            <p style={{ ...P, margin: 0 }}>
              {`On ${PRODUCT_NAME} every rate, limit and deadline lives in one place in the engine, with its official source. This is explained in `}
              <HubLink href="/en/methodology">How we calculate</HubLink>.
            </p>
          </Section>
        </div>

        <Section id="plan" over="The plan" title={`What the “${PLAN_NAME}” plan includes`}
          lede={`${priceLine} ${forWhat}. Everything the table says about ${PRODUCT_NAME} is in this plan.`}>
          <ul className="lg-ul" style={{ margin: 0 }}>
            {PLAN_COPY_EN.free.features.map(f => <li key={f} style={{ ...P, margin: `0 0 ${T.sp.sm}px` }}><span style={STRONG}>{f}</span></li>)}
          </ul>
          <ToolCta locale="en" href="/signup" title={`Your first property on ${PRODUCT_NAME}`}
            body="Download form E9 (your property register at AADE) or the ENFIA assessment from myAADE and add it. Every property in it is found automatically." />
        </Section>

        <FaqGrid id="questions" over="FAQ" title="What owners ask" faq={FAQ} />

        <p style={{ margin: `${T.sp.xl}px 0 0`, fontSize: 13, lineHeight: 1.6, color: 'var(--text-tertiary)', maxWidth: 720 }}>
          The app’s amounts are estimates. The official document is AADE’s assessment notice. The accountant or the taxpayer checks
          the return and files it.
        </p>
      </main>
      <PublicFooter locale="en" entry="guide" />
    </div>
  );
}
