// ═══════════════════════════════════════════════════════════════════════════
// «ΓΙΑ ΤΟΝ ΤΥΠΟ» (/typos) ΚΑΙ «PRESS» (/en/press): ΤΑ ΣΤΑΘΕΡΑ ΣΤΟΙΧΕΙΑ ΤΗΣ ΟΝΤΟΤΗΤΑΣ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ (22/12/2026). Δημοσιογράφος, κατάλογος ή μοντέλο που ψάχνει «τι
// είναι το PROPERWISE» έβρισκε την απάντηση σκόρπια: η πρόταση ταυτότητας στο
// «Ποιοι είμαστε», τα προϊόντα στην αρχική, το λογότυπο μόνο μέσα στο αποθετήριο.
// Εδώ μαζεύονται σε μία σελίδα με σταθερή διεύθυνση, που την παραθέτει όποιος
// γράφει για εμάς χωρίς να μαντέψει.
//
// ΤΙΠΟΤΑ ΓΡΑΜΜΕΝΟ ΔΕΥΤΕΡΗ ΦΟΡΑ. Η πρόταση από το BRAND_ABOUT, οι γραφές από το
// BRAND_ALT_NAMES (lib/seo/organization.ts), τα πλήθη από τους καταλόγους
// (PUBLIC_TOOLS, LISTED_GUIDES, MCP_TOOLS), η κατάσταση του MCP από το app/nea/entries.ts,
// τα χρώματα από το BrandMark.tsx και το lib/core/ogColors.ts (που τα κρατά ίδια
// με το globals.css), η επικοινωνία από το lib/legal/identity.ts. Κανένα πλήθος
// χρηστών, καμία βαθμολογία, καμία μαρτυρία: τίποτα που δεν ελέγχεται εδώ.
//
// ΤΟ «ΑΠ' ΟΣΟ ΓΝΩΡΙΖΟΥΜΕ» ΔΕΝ ΦΕΥΓΕΙ (docs/mcp/katalogos.md). Η σελίδα αυτή την
// παραθέτουν τρίτοι αυτούσια· η θέση του MCP λέγεται μόνο με την επιφύλαξη.
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΗΣ ΣΥΝΑΡΤΗΣΗ: και οι δύο γλώσσες από τον διανομέα του /en
// (next.config.ts, `TYPOS_INTERNAL`). Ο οργανισμός ένας, με το `organizationNode()`.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { ReactNode } from 'react';
import { T } from '@/components/tokens';
import { BRAND_DARK_BG, BRAND_MARK_INK } from '@/components/BrandMark';
import { OG_LIGHT } from '@/lib/core/ogColors';
import { FACEBOOK_URL, INSTAGRAM_URL, LINKEDIN_URL, SITE_HOST, SOCIAL_PROFILES, YOUTUBE_URL, siteUrl } from '@/lib/core/site';
import { PUBLIC_TOOLS } from '@/lib/core/publicTools';
import { IDENTITY, identityStatement } from '@/lib/legal/identity';
import { identityStatementEn } from '@/lib/i18n/en/legal/common';
import { monthYearEn } from '@/lib/i18n/en/legal/ui';
import { MONTHS_NOM } from '@/lib/core/months';
import { ASSISTANT_NAME } from '@/lib/assistant/identity';
import { ASSISTANT_NAME_EN } from '@/lib/i18n/en/noa';
import { enGuides } from '@/lib/i18n/en/guides';
import type { Locale } from '@/lib/i18n/locale';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { BRAND_ABOUT, BRAND_ALT_NAMES, ORG_REF, WEBSITE_ID, organizationNode } from '@/lib/seo/organization';
import { PublicHeader, PublicFooter, JsonLd, WRAP, WRAP_PAD } from '../PublicChrome';
import { LINK_STYLE } from '../linkStyle';
import { LISTED_GUIDES } from '../odigos/guides';
import { MCP, MCP_TOOLS } from '../nea/entries';
import { MCP_CLAIM, MCP_PATH } from '@/lib/mcp/claim';
import { Crumbs, Section, TwoCol, FactCard } from '../thema/parts';
import { PRESS_EN_LABEL, PRESS_EN_PATH, TYPOS_LABEL, TYPOS_PATH, TYPOS_UPDATED } from './path';

/** Η διεύθυνση του διακομιστή MCP, όπως τη δίνει ο κατάλογος (docs/mcp/katalogos.md). */
const MCP_URL = siteUrl(MCP_PATH);

/** Η πρώτη πρόταση του BRAND_ABOUT: τι είναι, σε μία πρόταση. Η δεύτερη: τι κρατά. */
const split = (s: string) => { const i = s.indexOf('. '); return [s.slice(0, i + 1), s.slice(i + 2)] as const; };

/** «Ιανουάριος 2027» → «January 2027», από τον ίδιο μήνα του app/nea/entries.ts. */
function whenEn(when: string | null): string | null {
  const m = when && /^(\S+) (\d{4})$/.exec(when);
  const i = m ? MONTHS_NOM.indexOf(m[1] as (typeof MONTHS_NOM)[number]) : -1;
  return m && i >= 0 ? monthYearEn(`${m[2]}-${String(i + 1).padStart(2, '0')}`) : null;
}

/** Τα κανάλια του SOCIAL_PROFILES με το όνομά τους· όποιο νέο μπει εκεί φαίνεται εδώ με τον τομέα του. */
const SOCIAL_NAME: Record<string, string> = { [LINKEDIN_URL]: 'LinkedIn', [INSTAGRAM_URL]: 'Instagram', [FACEBOOK_URL]: 'Facebook', [YOUTUBE_URL]: 'YouTube' };

/**
 * Τα αρχεία του public/brand: όνομα, αρχείο χωρίς κατάληξη, φόντο και ύψος της προεπισκόπησης.
 * Το εικονίδιο έχει το σήμα στο 69% του τετραγώνου του (scripts/brand/export-logo.mjs,
 * `avatarSvg`): στα 70 εικ. το σήμα βγαίνει όσο στα άλλα πλακίδια, 48.
 */
const LOGOS = [
  { el: 'Λογότυπο, σκούρο', en: 'Logo, dark', file: 'properwise-logotypo-skouro', bg: OG_LIGHT.surface, h: 48 },
  { el: 'Λογότυπο, λευκό', en: 'Logo, white', file: 'properwise-logotypo-lefko', bg: BRAND_DARK_BG, h: 48 },
  { el: 'Σήμα, σκούρο', en: 'Mark, dark', file: 'properwise-simvolo-skouro', bg: OG_LIGHT.surface, h: 48 },
  { el: 'Σήμα, λευκό', en: 'Mark, white', file: 'properwise-simvolo-lefko', bg: BRAND_DARK_BG, h: 48 },
  { el: 'Εικονίδιο, ανοιχτό φόντο', en: 'Icon, light background', file: 'properwise-eikonidio-lefko-fonto', bg: OG_LIGHT.surface, h: 70 },
  { el: 'Εικονίδιο, σκούρο φόντο', en: 'Icon, dark background', file: 'properwise-eikonidio-skouro-fonto', bg: BRAND_DARK_BG, h: 70 },
] as const;

const COLORS = [
  { hex: BRAND_MARK_INK, el: ['Μελάνι του σήματος', 'Το σήμα και η λέξη σε ανοιχτό φόντο.'], en: ['Brand ink', 'Mark and wordmark on light backgrounds.'] },
  { hex: BRAND_DARK_BG, el: ['Σκούρο φόντο', 'Πίσω από το λευκό λογότυπο και την εγκατεστημένη εφαρμογή.'], en: ['Dark background', 'Behind the white logo and the installed app.'] },
  { hex: OG_LIGHT.accent, el: ['Μπλε', 'Μόνο για την κύρια ενέργεια μιας σελίδας.'], en: ['Blue', 'Only for the main action on a page.'] },
  { hex: OG_LIGHT.paper, el: ['Χαρτί', 'Το φόντο του φωτεινού θέματος.'], en: ['Paper', 'The background of the light theme.'] },
  { hex: OG_LIGHT.ink, el: ['Κείμενο', 'Το κείμενο του φωτεινού θέματος.'], en: ['Text', 'Body text in the light theme.'] },
] as const;

const tools = PUBLIC_TOOLS.length, guides = LISTED_GUIDES.length, calls = MCP_TOOLS.length;
const [WHAT_EL, KEEPS_EL] = split(BRAND_ABOUT.el);
const [WHAT_EN, KEEPS_EN] = split(BRAND_ABOUT.en);
const MCP_STATUS = {
  el: [MCP.tag, MCP.when].filter(Boolean).join(' · '),
  en: [MCP.tag === 'Διαθέσιμο' ? 'Available' : 'Coming soon', whenEn(MCP.when)].filter(Boolean).join(' · '),
};

const COPY = {
  el: {
    path: TYPOS_PATH, crumb: TYPOS_LABEL, home: ['/', 'Αρχική', 'Διαδρομή'] as const,
    title: 'Για τον Τύπο: τα στοιχεία του PROPERWISE',
    description: 'Τι είναι το PROPERWISE σε μία πρόταση, για ποιους είναι, τα προϊόντα του, η σωστή γραφή του ονόματος, λογότυπα, χρώματα και επικοινωνία.',
    h1: 'Το PROPERWISE για τον Τύπο',
    what: WHAT_EL,
    more: `${KEEPS_EL} Οι υπολογιστές και οι οδηγοί είναι ανοιχτοί σε όλους χωρίς εγγραφή. Κάθε συντελεστής, όριο και προθεσμία βγαίνει από τον κώδικα με την επίσημη πηγή του.`,
    glance: 'Με μια ματιά',
    facts: [
      { k: 'Όνομα', v: IDENTITY.tradeName }, { k: 'Είδος', v: 'Διαδικτυακή εφαρμογή' }, { k: 'Χώρα', v: 'Ελλάδα' },
      { k: 'Γλώσσες', v: 'Ελληνικά, αγγλικά' }, { k: 'Ιστότοπος', v: SITE_HOST },
      { k: 'Υπολογιστές', v: String(tools) }, { k: 'Οδηγοί', v: String(guides) },
    ],
    note: 'Χωρίς πλήθη χρηστών και βαθμολογίες: μόνο όσα ελέγχονται στον ιστότοπο.',
    linksTitle: 'Πώς δουλεύουμε',
    links: [
      { href: '/methodologia', label: 'Πώς υπολογίζουμε' }, { href: '/trust', label: 'Ποιοι είμαστε' },
      { href: '/nea', label: 'Τι νέο' }, { href: '/xartis', label: 'Χάρτης ιστότοπου' },
    ],
    whoOver: 'Για ποιους', whoTitle: 'Τρεις άνθρωποι, ένα ακίνητο',
    who: [
      ['Ιδιοκτήτες', 'Ενοίκια, δαπάνες, ενοικιαστές και προθεσμίες ανά ακίνητο, με τον φόρο ενοικίων, το Ε2 και τον ΕΝΦΙΑ υπολογισμένα πριν από τη δήλωση.'],
      ['Λογιστές', 'Ο φάκελος κάθε πελάτη σε έναν σύνδεσμο: ενοίκια, δαπάνες και Ε2 ανά ΑΦΜ. Όλοι οι πελάτες σε μία λίστα, με ό,τι λείπει.'],
      ['Ενοικιαστές', 'Από τον σύνδεσμο του ιδιοκτήτη βλέπουν τι οφείλουν, πληρώνουν και στέλνουν αίτημα για βλάβη. Ο υπολογιστής αναπροσαρμογής ενοικίου είναι ανοιχτός σε όλους.'],
    ],
    doOver: 'Τι κάνει', doTitle: 'Τα προϊόντα',
    products: [
      { name: 'Υπολογιστές', href: '/ergaleia', count: `${tools} υπολογιστές`, text: 'ΕΝΦΙΑ, φόρος ενοικίων, καθαρή απόδοση, στεγαστικό, έξοδα αγοράς και ρεύμα, χωρίς εγγραφή. Κάθε αποτέλεσμα γράφει τη νομική του βάση.' },
      { name: 'Οδηγοί', href: '/odigos', count: `${guides} οδηγοί`, text: 'Φορολογία ενοικίων, ΕΝΦΙΑ, βραχυχρόνια μίσθωση και προθεσμίες, με την πηγή κάθε κανόνα και την ημερομηνία ενημέρωσης.' },
      { name: ASSISTANT_NAME, href: null, count: 'Μέσα στην εφαρμογή', text: `Η ${ASSISTANT_NAME} είναι η τεχνητή νοημοσύνη του ${IDENTITY.tradeName}: απαντά σε ερωτήσεις για τα ακίνητα, τα ποσά και τις προθεσμίες του χρήστη.` },
      { name: 'MCP για Claude και ChatGPT', href: '/nea', count: MCP_STATUS.el, text: `Οι ${calls} υπολογισμοί του ${IDENTITY.tradeName} μέσα στη συνομιλία, από τη διεύθυνση ${MCP_URL}. Μόνο ανάγνωση, χωρίς λογαριασμό και χωρίς προσωπικά στοιχεία.`, claim: MCP_CLAIM.el },
      { name: 'Πρόγραμμα για λογιστές', href: '/logistes', count: 'Για γραφεία', text: 'Ο ιδιοκτήτης στέλνει στον λογιστή έναν σύνδεσμο με ενοίκια, δαπάνες και Ε2 ανά ΑΦΜ. Ο λογιστής τα παίρνει σε Excel.' },
    ],
    nameOver: 'Το όνομα', nameTitle: 'Πώς γράφεται',
    name: [
      ['Γράφεται', `${IDENTITY.tradeName}, με κεφαλαία, σε μία λέξη.`],
      ['Διαβάζεται', `«${BRAND_ALT_NAMES[3].toLocaleLowerCase('el')}».`],
      ['Συναντάται και ως', `${BRAND_ALT_NAMES.join(', ')}. Στο κείμενο γράφεται ${IDENTITY.tradeName}.`],
      ['Η τεχνητή νοημοσύνη', `${ASSISTANT_NAME}, στα αγγλικά ${ASSISTANT_NAME_EN}.`],
    ],
    colorOver: 'Τα χρώματα', colorTitle: 'Η παλέτα',
    logoOver: 'Λογότυπο', logoTitle: 'Αρχεία για λήψη',
    logoLede: 'Το SVG είναι το πρωτότυπο και μεγαλώνει χωρίς απώλεια. Το PNG του λογότυπου και του σήματος κρατά τη διαφάνεια· τα εικονίδια έχουν δικό τους φόντο. Το σκούρο πάει σε ανοιχτό φόντο, το λευκό σε σκούρο.',
    download: 'Λήψη',
    contactOver: 'Επικοινωνία', contactTitle: 'Για ερωτήσεις και διορθώσεις',
    contactText: 'Ερωτήσεις του Τύπου και διορθώσεις σε στοιχείο αυτής της σελίδας:',
    operator: identityStatement(),
    social: 'Τα επίσημα κανάλια',
  },
  en: {
    path: PRESS_EN_PATH, crumb: PRESS_EN_LABEL, home: ['/en', 'Home', 'Breadcrumb'] as const,
    title: 'Press: facts about PROPERWISE',
    description: 'What PROPERWISE is in one sentence, who it is for, its products, how the name is written, logos, colors and press contact.',
    h1: 'PROPERWISE for the press',
    what: WHAT_EN,
    more: `${KEEPS_EN} The calculators and guides are open to everyone without sign-up. Every rate, threshold and deadline comes from the code with its official source.`,
    glance: 'At a glance',
    facts: [
      { k: 'Name', v: IDENTITY.tradeName }, { k: 'Type', v: 'Web app' }, { k: 'Country', v: 'Greece' },
      { k: 'Languages', v: 'Greek, English' }, { k: 'Website', v: SITE_HOST },
      { k: 'Calculators', v: String(tools) }, { k: 'Guides', v: String(guides) },
    ],
    note: 'No user counts and no ratings: only what can be checked on the site.',
    linksTitle: 'How we work',
    links: [
      { href: '/en/trust', label: 'About us' }, { href: '/en/methodology', label: 'How we calculate' },
      { href: '/en/whats-new', label: 'What’s new' }, { href: '/en/sitemap', label: 'Site map' },
    ],
    whoOver: 'Who it is for', whoTitle: 'Three people, one property',
    who: [
      ['Owners', 'Rent, expenses, tenants and deadlines for each property, with rental income tax, form E2 and ENFIA worked out before the tax return.'],
      ['Accountants', 'Each client’s file in one link: rent, expenses and E2 per tax number. Every client in one list, with whatever is missing.'],
      ['Tenants', 'From the owner’s link they see what is due, pay and report a repair. The rent increase calculator is open to everyone.'],
    ],
    doOver: 'What it does', doTitle: 'Products',
    products: [
      { name: 'Calculators', href: '/en/tools', count: `${tools} calculators`, text: 'ENFIA, rental income tax, net yield, mortgage, purchase costs and electricity, without sign-up. Every result states its legal basis.' },
      { name: 'Guides', href: '/en/guides', count: `${enGuides().length} guides in English`, text: 'Rental income tax, ENFIA, short-term letting and deadlines, with the source of every rule and the date it was updated.' },
      { name: ASSISTANT_NAME_EN, href: null, count: 'Inside the app', text: `${ASSISTANT_NAME_EN} is the AI of ${IDENTITY.tradeName}: it answers questions about the user’s properties, amounts and deadlines.` },
      { name: 'MCP for Claude and ChatGPT', href: '/en/whats-new', count: MCP_STATUS.en, text: `The ${calls} ${IDENTITY.tradeName} calculations inside the chat, at ${MCP_URL}. Read-only, no account and no personal data.`, claim: MCP_CLAIM.en },
      { name: 'Accountant program', href: '/en/for-accountants', count: 'For firms', text: 'The owner sends the accountant one link with rent, expenses and E2 per tax number. The accountant exports it to Excel.' },
    ],
    nameOver: 'The name', nameTitle: 'How it is written',
    name: [
      ['Written', `${IDENTITY.tradeName}, in capitals, as one word.`],
      ['Pronounced', '“proper wise”.'],
      ['Also seen as', `${BRAND_ALT_NAMES.join(', ')}. In running text, ${IDENTITY.tradeName}.`],
      ['The AI', `${ASSISTANT_NAME_EN}, in Greek ${ASSISTANT_NAME}.`],
    ],
    colorOver: 'Colors', colorTitle: 'The palette',
    logoOver: 'Logo', logoTitle: 'Files to download',
    logoLede: 'SVG is the original and scales without loss. The logo and mark PNGs keep transparency; the icons have their own background. Dark goes on light backgrounds, white on dark.',
    download: 'Download',
    contactOver: 'Contact', contactTitle: 'Questions and corrections',
    contactText: 'Press questions and corrections to anything on this page:',
    operator: identityStatementEn(),
    social: 'Official channels',
  },
} as const;

/** Τίτλος, περιγραφή και διεύθυνση της σελίδας, για το publicMetadata(…) της. */
export const pressMeta = (locale: Locale) => {
  const c = COPY[locale];
  return { title: c.title, description: c.description, url: siteUrl(c.path) };
};

/** Η επικεφαλίδα· το `<h1>` το γράφει η ίδια η σελίδα (scripts/guard-page-heading.mjs), όπως ο χάρτης. */
export const pressH1 = (locale: Locale): string => COPY[locale].h1;
export const H1_STYLE = { fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em', lineHeight: 1.1, margin: '0 0 20px', textWrap: 'balance' } as const;

const P = { fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' } as const;
const CARD = { padding: '16px 20px', borderRadius: T.radius.card, border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)' } as const;
const H3 = { fontSize: 16, fontWeight: 600, margin: 0, color: 'var(--text-primary)' } as const;
const grid = (min: number) => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fit,minmax(min(100%,${min}px),1fr))`, gap: 16 }) as const;
const TAG = { fontSize: 13, color: 'var(--text-tertiary)', whiteSpace: 'nowrap' } as const;

/** Μία γραμμή «ετικέτα · κείμενο» σε λίστα με λεπτή γραμμή ανάμεσα. */
function Rows({ rows }: { rows: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl style={{ ...CARD, margin: 0 }}>
      {rows.map(([k, v], i) => (
        <div key={k} style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', padding: '12px 0', borderTop: i ? '1px solid var(--border-subtle)' : 0 }}>
          <dt style={{ flex: '0 0 150px', fontSize: 14, color: 'var(--text-tertiary)' }}>{k}</dt>
          <dd style={{ flex: '1 1 240px', margin: 0, fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', textWrap: 'pretty' }}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function PressView({ locale, heading }: { locale: Locale; heading: ReactNode }) {
  const c = COPY[locale];
  const url = siteUrl(c.path);
  const home = locale === 'en' ? HOME_CRUMB_EN : undefined;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'WebPage', '@id': `${url}#webpage`, url, name: c.title, description: c.description, inLanguage: locale,
        isPartOf: { '@id': WEBSITE_ID }, about: ORG_REF, mainEntity: ORG_REF, publisher: ORG_REF,
        dateModified: TYPOS_UPDATED, breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      { '@id': `${url}#breadcrumb`, ...breadcrumbJsonLd([{ name: c.crumb, path: c.path }], home) },
    ],
  };

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader locale={locale} />
      <main data-nohy="" style={{ ...WRAP, padding: `clamp(24px,3.4vw,40px) ${WRAP_PAD} clamp(48px,6vw,80px)` }}>
        <Crumbs trail={[]} current={c.crumb} home={c.home} />
        {/* Η ΚΟΡΥΦΗ ΙΣΟΡΡΟΠΕΙ (22/12/2026). Οι σύνδεσμοι «Πώς δουλεύουμε» κάτω από το
            κείμενο σε μία σειρά, όχι κάτω από τη σύνοψη: αλλιώς η δεξιά στήλη
            έφτανε 250 εικ. χαμηλότερα από την αριστερή και άφηνε κενό. */}
        <TwoCol asideLabel={c.glance} aside={<FactCard title={c.glance} facts={c.facts} note={c.note} />} main={<>
          {heading}
          <p style={{ ...P, fontSize: 18, color: 'var(--text-primary)', margin: '0 0 16px' }}>{c.what}</p>
          <p style={P}>{c.more}</p>
          <nav className="th-box" aria-label={c.linksTitle} style={{ marginTop: 24 }}>
            <h2 style={{ ...H3, fontSize: 15, marginBottom: 4 }}>{c.linksTitle}</h2>
            <ul style={{ ...grid(150), gap: '0 24px', listStyle: 'none', margin: 0, padding: 0 }}>
              {c.links.map(l => (
                <li key={l.href}><Link href={l.href} className="lp-link po-tap th-link">{l.label}<span aria-hidden="true">›</span></Link></li>
              ))}
            </ul>
          </nav>
        </>} />

        <Section id="poioi" over={c.whoOver} title={c.whoTitle}>
          <div style={grid(260)}>
            {c.who.map(([k, v]) => (
              <div key={k} style={CARD}>
                <h3 style={H3}>{k}</h3>
                <p style={{ ...P, fontSize: 15, marginTop: 8 }}>{v}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section id="proionta" over={c.doOver} title={c.doTitle}>
          <ul style={{ ...CARD, listStyle: 'none', margin: 0 }}>
            {c.products.map((p, i) => (
              <li key={p.name} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 24px', padding: '16px 0', borderTop: i ? '1px solid var(--border-subtle)' : 0 }}>
                <div style={{ flex: '0 0 220px' }}>
                  <h3 style={H3}>{p.href ? <Link href={p.href} className="lp-link" style={{ color: 'inherit', textDecoration: 'none' }}>{p.name}</Link> : p.name}</h3>
                  <span style={TAG}>{p.count}</span>
                </div>
                <div style={{ flex: '1 1 320px' }}>
                  <p style={{ ...P, fontSize: 15 }}>{p.text}</p>
                  {'claim' in p && <p style={{ ...P, fontSize: 15, marginTop: 8, color: 'var(--text-primary)', fontWeight: 600 }}>{p.claim}</p>}
                </div>
              </li>
            ))}
          </ul>
        </Section>

        {/* Το όνομα και η παλέτα σε όλο το πλάτος, το ένα κάτω από το άλλο: δίπλα
            δίπλα η κάρτα του ονόματος ήταν μισή σε ύψος από της παλέτας. */}
        <Section id="onoma" over={c.nameOver} title={c.nameTitle}>
          <Rows rows={c.name} />
        </Section>

        <Section id="xromata" over={c.colorOver} title={c.colorTitle}>
          {/* Δείγμα αριστερά, όνομα, κωδικός και χρήση δεξιά: στο κινητό μία στενή σειρά
              ανά χρώμα, στον υπολογιστή πέντε στη σειρά, χωρίς ορφανό πλακίδιο. */}
          <ul style={{ ...grid(220), listStyle: 'none', margin: 0, padding: 0 }}>
            {COLORS.map(x => (
              <li key={x.hex} style={{ ...CARD, padding: 0, overflow: 'hidden', display: 'flex' }}>
                <span aria-hidden="true" style={{ flex: '0 0 56px', background: x.hex, borderRight: '1px solid var(--border-subtle)' }} />
                <span style={{ padding: '12px 14px', minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>{x[locale][0]}</span>
                  <code style={{ display: 'block', fontFamily: T.font.mono, fontSize: 13, color: 'var(--text-secondary)' }}>{x.hex}</code>
                  <span style={{ display: 'block', marginTop: 4, fontSize: 13, lineHeight: 1.5, color: 'var(--text-secondary)', textWrap: 'pretty' }}>{x[locale][1]}</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="logotypo" over={c.logoOver} title={c.logoTitle} lede={c.logoLede}>
          <ul style={{ ...grid(300), listStyle: 'none', margin: 0, padding: 0 }}>
            {LOGOS.map(l => (
              <li key={l.file} style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
                <span role="img" aria-label={l[locale]} style={{ display: 'block', aspectRatio: '3', background: `${l.bg} url("/brand/${l.file}.svg") center / auto ${l.h}px no-repeat`, borderBottom: '1px solid var(--border-subtle)' }} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 16px' }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{l[locale]}</span>
                  <span style={{ display: 'flex', gap: 16, fontSize: 14 }}>
                    {(['svg', 'png'] as const).map(ext => (
                      <a key={ext} href={`/brand/${l.file}.${ext}`} download className="lp-link po-tap-inline" style={LINK_STYLE}
                        aria-label={`${c.download}: ${l[locale]}, ${ext.toUpperCase()}`}>{ext.toUpperCase()}</a>
                    ))}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="epikoinonia" over={c.contactOver} title={c.contactTitle}>
          {/* Σε όλο το πλάτος, σε δύο στήλες: email και φορέας αριστερά, κανάλια δεξιά. */}
          <div style={{ ...CARD, ...grid(300), gap: '16px 48px' }}>
            <div>
              <p style={P}>
                {c.contactText}{' '}
                <a href={`mailto:${IDENTITY.supportEmail}`} className="lp-link" style={LINK_STYLE}>{IDENTITY.supportEmail}</a>
              </p>
              <p style={{ ...P, fontSize: 15, marginTop: 8 }}>{c.operator}</p>
            </div>
            <div>
              <h3 style={{ ...H3, fontSize: 15, marginBottom: 4 }}>{c.social}</h3>
              <ul style={{ ...grid(120), gap: '0 24px', listStyle: 'none', margin: 0, padding: 0 }}>
                {SOCIAL_PROFILES.map(u => (
                  <li key={u}><a href={u} rel="me noopener" className="lp-link po-tap th-link">{SOCIAL_NAME[u] ?? new URL(u).hostname}<span aria-hidden="true">›</span></a></li>
                ))}
              </ul>
            </div>
          </div>
        </Section>
      </main>
      <PublicFooter locale={locale} />
    </div>
  );
}
