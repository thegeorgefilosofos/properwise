import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { nextWorkingDay } from '@/lib/calendar/greekHolidays';
import { E9, e9DeadlineFor } from '@/lib/guides/propertyRegister';
import { E9_CORRECTIONS } from '@/lib/guides/e9Corrections';
import { INFO_DECL_FINE } from '@/lib/guides/kfd';
import { SOURCES, kfpPage } from '@/lib/guides/sources';
import { longDateEn, monthNameEn } from '@/lib/i18n/en/dates';
import { gazetteEn, lawEn } from '@/lib/i18n/en/guides/cite';
import { publicMetadata } from '../../../publicMetadata';
import { shareImage } from '../../../og/share';
import { EXT } from '../../../odigos/GuideDoc';
import type { GlanceFact } from '../../../odigos/GuideParts';
import { GuideShellEn, type EnFaq, type EnSection } from '../GuideShellEn';

// ═══════════════════════════════════════════════════════════════════════════
// Ο οδηγός «Ε9: τι είναι και πότε υποβάλλεται» στα αγγλικά
// ─────────────────────────────────────────────────────────────────────────
// Οι προθεσμίες και το πρόστιμο του συμβολαιογράφου από το
// lib/guides/propertyRegister.ts, το πρόστιμο του εκπρόθεσμου Ε9 από το
// lib/guides/kfd.ts, τα έτη της ρύθμισης από το lib/guides/e9Corrections.ts και η
// ημερομηνία του παραδείγματος από την `e9DeadlineFor`, όπως στον ελληνικό οδηγό
// (ίδια αγορά). Οι νόμοι και τα ΦΕΚ των πηγών διαβάζονται από το
// lib/guides/sources.ts. Τα άρθρα είναι γραμμένα με το χέρι και στον ελληνικό.
// ═══════════════════════════════════════════════════════════════════════════
const PATH = '/en/guides/greek-form-e9';
const EL = '/odigos/e9-dilosi-stoixeion-akiniton';
const FIX_GUIDE = '/en/guides/correct-form-e9';
const f = fmtFor('en');

const AS_OF = `${E9.asOf.day} ${monthNameEn(E9.asOf.month)}`;
const BY = `${E9.changeBy.day} ${monthNameEn(E9.changeBy.month)}`;
const EX_BUY = '2026-03-10';
// Η 31/01/2027 είναι Κυριακή: η προθεσμία πάει στην επόμενη εργάσιμη (ΚΦΔ άρθρο 7 παρ. 1).
const EX_DUE = nextWorkingDay(e9DeadlineFor(EX_BUY));
const FINE = f.feWhole(INFO_DECL_FINE);
const YEARS_RANGE = `${E9_CORRECTIONS.fromYear} to ${E9_CORRECTIONS.toYear}`;

const H1 = 'Form E9: Greece’s property register for tax';
const DESC = `What form E9 is, who files it after a purchase or an inheritance in Greece, the ${BY} deadline, the ${FINE} late fine and how it leads to ENFIA.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(PATH), type: 'article', image: shareImage('en-guide-e9') });
}

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const STRONG = { color: 'var(--text-primary)' } as const;

/** Νόμος και ΦΕΚ μιας πηγής στα αγγλικά, με τους αριθμούς της σταθεράς. */
const citeEn = (cite: string) => `${lawEn(cite)} (${gazetteEn(/\(([^)]*)\)/.exec(cite)?.[1] ?? '')})`;

const GLANCE: readonly GlanceFact[] = [
  { k: 'Lists what you own on', v: AS_OF },
  { k: 'After a change', v: `by ${BY} of the next year` },
  { k: 'Notary files within', v: `${E9.notaryDays}\u00a0days` },
  { k: 'Filed late', v: `${FINE} fine` },
];

const FAQ: EnFaq[] = [
  {
    q: 'Do I file form E9 every year?',
    a: 'No. You file it once, for the year you first acquire property. After that you file it only when something changes in your properties (Article 2(2) and (3) of Law 5219/2025).',
  },
  {
    q: 'I bought a home. Who files form E9?',
    a: `The notary who drew up the deed, within ${E9.notaryDays}\u00a0days of signing, unless you expressly state that you will file it yourself (Article 2(6)). When the deed is uploaded to myPROPERTY, AADE’s platform for property transfers, a digital E9 is created automatically for the parties (Article 2(12)).`,
  },
  {
    q: 'Which floor area do I declare, the one on the deed or the actual one?',
    a: 'The actual one. If the actual floor area is larger than the one in the Cadastre, the deed or the building permit, or if the use has changed, you declare the actual floor area and the actual use (Article 2(5)). When it is smaller, you declare the actual one only for a building with an Electronic Building Identity (the building’s digital file, set up by an engineer) that proves it. This rule applies to E9 returns and ENFIA from 2027 (Article 128 of Law 5313/2026).',
  },
  {
    q: 'Can form E9 be used against me over unauthorized construction?',
    a: 'The law says the declaration is used only for tax purposes and cannot lead to the prosecution of the person who filed it (Article 2(10)). That does not legalize the property under planning rules.',
  },
  {
    q: 'What is the fine for a late form E9?',
    a: `${FINE} for each breach. When declarations are filed for several years with the same changes, a single fine applies (Tax Procedure Code, Article 53(1)(d)). There is no fine for a late declaration that concerns a minor (Article 53(13)). For the years ${YEARS_RANGE}, a special rule without fines applies for a limited time.`,
  },
  {
    q: 'Where do I find my form E9 and how do I print it?',
    a: `On myAADE, with your Taxisnet codes. It is a PDF called “Vevaiosi dilotheisas periousiakis katastasis” (certificate of declared property), which you can print. You can upload the same file to ${PRODUCT_NAME}, where it is read on your device.`,
  },
];

const QUICK = `Form E9 is the declaration of your property in Greece as it stood on ${AS_OF}, and ENFIA is calculated from it. You file it once, then only after a change, by ${BY} of the following year. `
  + `After a deed, the notary files it within ${E9.notaryDays}\u00a0days unless you take it on (Articles 1 and 2, Law 5219/2025).`;

const SECTIONS: readonly EnSection[] = [
  {
    id: 'what-it-is', over: '1. Definition', title: 'What is form E9?',
    body: <>
      <p className="lg-p">{`Form E9 is the declaration of property details in Greece. It updates the property register kept by AADE, the Greek tax authority, which records your rights in property as they stood on ${AS_OF} of each year (Article 1(1) and (2) of Law 5219/2025). It covers:`}</p>
      <ul className="lg-ul">
        <li>Full ownership.</li>
        <li>Bare ownership, where someone else has the use of the property.</li>
        <li>Usufruct, the right to use a property and take its income.</li>
        <li>The right of habitation, and surface rights, meaning a right to a building on land you don’t own.</li>
        <li>Exclusive use of a parking space, storage room or swimming pool in a common area.</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>AADE uses these details to calculate ENFIA, the annual property tax. You declare the property as it really is, as recorded in the Cadastre (the state’s register of land and property rights) or in the title deed. If the property is in fact larger or has a different use, you declare what is actually there (Article 2(5)). The register is confidential (Article 1(3)).</p>
    </>,
  },
  {
    id: 'when', over: '2. Deadline', title: 'When do you file form E9?',
    body: <>
      <p className="lg-p">{`You file it once, for the year you first acquire a right in property. After that you file it for every change: a purchase, a sale, a parental gift, a donation, an inheritance, or a usufruct being created or ended. A change is declared by ${BY} of the following year, that day included (Article 2(2), (3) and (8)).`}</p>
      <p className="lg-p"><strong style={STRONG}>Example.</strong>{` For a purchase on ${longDateEn(EX_BUY)}, the E9 for the change is filed by ${longDateEn(EX_DUE)}, because ${BY} falls on a Sunday.`}</p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>With a deed.</strong>{` The notary, the public official who draws up property deeds, files the declaration within ${E9.notaryDays}\u00a0days, unless the parties expressly state that they will file it themselves. A notary who fails to do so is fined ${f.feWhole(E9.notaryFine)} (Article 2(6)).`}</li>
        <li><strong style={STRONG}>With an inheritance.</strong>{` If the period for renouncing the inheritance has not ended by ${BY}, the declaration is filed by the last working day of the month after that period ends (Article 2(8)).`}</li>
        <li><strong style={STRONG}>Before a sale or a parental gift.</strong>{' The person transferring the property updates its details in the system before the transfer, donation or parental gift tax return is filed. The same applies before an inheritance tax return (Article 2(11)).'}</li>
      </ul>
    </>,
  },
  {
    id: 'corrections', over: '3. Corrections', title: 'How do you correct form E9, and what about past years?',
    body: <>
      <p className="lg-p">You correct a mistake by filing a new declaration of changes in AADE’s E9 application, with your Taxisnet codes. How errors are put right, and with which documents, is set by a decision of the Governor of AADE (Article 2(7)). Before you start, have the deed or the Cadastre entry to hand and, for floor area or floor level, the building permit or the plans.</p>
      <p className="lg-p">{`A late declaration carries a ${FINE} fine. If declarations for several years are filed together with the same changes, a single fine applies. There is no fine for ENFIA assessments that AADE itself puts together (Tax Procedure Code, Article 53(1)(d)).`}</p>
      <p className="lg-p">{`For the years ${YEARS_RANGE}, a declaration with the correct details can be filed for a limited time without each year’s tax, interest or fines (Article 17(6) of Law 5219/2025). Who this covers, and until when, is explained in the guide `}<Link href={FIX_GUIDE} className="lp-link" style={LINK}>Correcting form E9</Link>.</p>
    </>,
  },
  {
    id: 'enfia', over: '4. ENFIA', title: 'How does form E9 affect ENFIA?',
    body: <>
      <p className="lg-p">ENFIA is calculated from the details on form E9: zone price (the state’s reference price per m²), floor area, building age, floor and the total value of your property. A wrong floor area or year of construction on form E9 means a wrong ENFIA.</p>
      <p className="lg-p">The guide <Link href="/en/guides/how-enfia-is-calculated" className="lp-link" style={LINK}>How ENFIA is calculated</Link> shows what each detail counts for, and the <Link href="/en/guides/greek-zone-price-objective-value" className="lp-link" style={LINK}>zone price guide</Link> shows where to find yours.</p>
    </>,
  },
  {
    id: 'properwise', over: `5. In ${PRODUCT_NAME}`, title: `How do you bring form E9 into ${PRODUCT_NAME}?`,
    body: <>
      <p className="lg-p">{`Download the certificate of declared property (“Vevaiosi dilotheisas periousiakis katastasis”) from myAADE as a PDF and upload it to ${PRODUCT_NAME}. The text is read in your browser, the PDF does not leave your device, and each property gets its own record with its ATAK (property ID number), address, floor area and year. Anything that can’t be read with certainty is left blank for you to check. Your full name, father’s name and electricity supply number are not read.`}</p>
      <p className="lg-p"><Link href={withSignupEntry('/en/signup', 'guide')} className="lp-link po-tap" style={LINK}>Sign up and import your E9</Link>. Nothing is filed with AADE on your behalf and you are not asked for your Taxisnet codes. Form E9 itself is filed only in AADE’s application.</p>
    </>,
  },
];

const cited = (s: { cite: string; url: string }, url = s.url) =>
  <a href={url} {...EXT} hrefLang="el" className="lp-link" style={LINK}>{citeEn(s.cite)}</a>;

const SOURCE_LINES = [
  <>{'Property register and declaration of property details (form E9): Articles 1 and 2 of the Property Tax Code, '}{cited(SOURCES.kfp, kfpPage(3214))}{', pp. 3214–3215. Paragraphs 5 and 8 of Article 2 as written by Article 128 of '}{cited(SOURCES.law5313)}{'.'}</>,
  <>{'Fine for a late form E9: Article 53(1)(d) of the Tax Procedure Code, '}{cited(SOURCES.kfd)}{'. No fine for a late declaration that concerns a minor (paragraph 13): '}{cited(SOURCES.law5301)}{'.'}</>,
  <>{`Corrections for ${YEARS_RANGE} without each year’s tax, interest or fines: Article 17(6) of the Property Tax Code, added by Article 51 of `}{cited(SOURCES.law5355)}{'.'}</>,
  'How the form is filed and corrected is set by a decision of the Governor of AADE (Article 2(7) and (13)). This guide does not describe the screens of the application.',
  `Form E9 is read by ${PRODUCT_NAME} in the browser, without the PDF being sent anywhere.`,
];

export default function Page() {
  return (
    <GuideShellEn share="en-guide-e9" quick={QUICK} glance={GLANCE} el={EL} path={PATH} h1={H1} description={DESC}
      about="Greek declaration of property details (form E9) and AADE’s property register (Articles 1 and 2 of Law 5219/2025)"
      intro={<p className="lg-p">This guide explains what form E9 contains, when it is filed after a purchase or an inheritance, how a mistake is corrected and how it leads to ENFIA, Greece’s annual property tax.</p>}
      sections={SECTIONS}
      sources={SOURCE_LINES}
      faq={FAQ} faqTitle="What people ask about form E9"
      cta={{ title: 'ENFIA from your form E9 details', href: '/en/enfia-calculator', action: 'Calculate ENFIA',
        body: 'Enter the zone price, floor area, building age and floor from form E9. The calculator shows the annual ENFIA and how it is made up.' }} />
  );
}
