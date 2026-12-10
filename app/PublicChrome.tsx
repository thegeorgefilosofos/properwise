// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΚΕΛΥΦΟΣ ΤΩΝ ΔΗΜΟΣΙΩΝ ΣΕΛΙΔΩΝ — ΚΕΦΑΛΙΔΑ, ΥΠΟΣΕΛΙΔΟ, ΚΕΦΑΛΙΔΑ ΕΝΟΤΗΤΑΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΡΟΒΛΗΜΑ ΠΟΥ ΛΥΝΕΙ. Εκτός από την αρχική, το προϊόν έχει τέσσερις ακόμη
// σελίδες που βλέπει κάποιος πριν συνδεθεί: τον υπολογιστή φόρου, το «Ποιοι
// είμαστε», την Πολιτική απορρήτου και τους Όρους χρήσης. Καθεμία έστηνε τη
// δική της κεφαλίδα και το δικό της υποσέλιδο, με το χέρι:
//
//   · τρία διαφορετικά μέτρα (760, 780, 860) — δηλαδή το λογότυπο ξεκινούσε
//     από άλλο σημείο σε κάθε σελίδα και ο επισκέπτης που πηγαίνει από τη μία
//     στην άλλη βλέπει το κεφάλι της σελίδας να «χοροπηδά»
//   · τρεις εκδοχές κουμπιού: μια κανονική, μια γυμνός σύνδεσμος σε μπλε, μια
//     καθόλου
//   · τέσσερα υποσέλιδα: ένα πλήρες, ένα με τρεις γυμνούς συνδέσμους, ένα με
//     τέσσερις και ένα ανύπαρκτο
//
// Ο επισκέπτης που έρχεται από αναζήτηση προσγειώνεται σε ΜΙΑ από αυτές — και
// συνήθως όχι στην αρχική. Αν η σελίδα προσγείωσης δεν μοιάζει με το προϊόν
// που του προτείνει, το πρώτο πράγμα που μαθαίνει είναι ότι δεν προσέχουμε.
//
// ΤΙ ΔΕΝ ΚΑΝΕΙ. Η κεφαλίδα της αρχικής μένει δική της (κολλητή, ημιδιαφανής,
// με θόλωμα). Οι ΣΥΝΔΕΣΜΟΙ της όμως είναι οι ίδιοι παντού, μέσω του `PublicNav`.
// ═══════════════════════════════════════════════════════════════════════════
import { PUBLIC_TOOLS, TOOLS_HUB } from '@/lib/core/publicTools';
import { PRODUCT_NAME, LINKEDIN_URL, INSTAGRAM_URL, FACEBOOK_URL, YOUTUBE_URL } from '@/lib/core/site';
import { jsonLdScript } from '@/lib/core/jsonLd';
import { BrandLogo } from '@/components/BrandMark';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { T } from '@/components/tokens';
import { TRIAL_DAYS } from '@/lib/billing/plans';
import { TRIAL_LINE, TRIAL_LINE_EN } from '@/lib/legal/billingWords';
import { RENO_39B_LAW, RENO_39B_KYA } from '@/lib/accounting/renovation39b';
import { E1_4D2_SOURCE } from '@/lib/accounting/e1Codes';
import { signupCta } from '@/lib/billing/trialOffer';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { hy } from '@/components/Hyphen';
import PublicMenu, { type MenuGroup } from './PublicMenu';
import { ToolCtaLink } from './ToolCtaLink';
import { asOfDate } from '@/lib/facts/prices';
import { FIRST_YEAR_NEW_BRACKETS, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { ELECTRICITY_VAT_PCT } from '@/lib/energy/tariff';
import { fpRate, grDate, grDateOf, fmtFor } from '@/lib/core/format';
import { COMMERCIAL_RENT_CAP_2026 } from '@/lib/documents/rentAdjustment';
import { COMMERCIAL_STAMP_DUTY } from '@/lib/billing/commercialLease';
import { TRANSFER_TAX_MAIN_RATE, MUNICIPAL_SURCHARGE_RATE, NEW_BUILD_VAT_RATE, NEW_BUILD_VAT_SUSPENDED_UNTIL } from '@/lib/accounting/transfer';
import type { Locale } from '@/lib/i18n/locale';
import { CHROME_EN, enLinks } from '@/lib/i18n/en/chrome';
import { enTools, enToolLabel } from '@/lib/i18n/en/tools';
import { signupCtaEn } from '@/lib/billing/trialOffer';
import LangSwitcher from './LangSwitcher';
import PubThemeSwitch from './PubThemeSwitch';
import { TOOL_SHELL_EN, TOOL_SOURCES_EN } from '@/lib/i18n/en/tools/shell';
import { localHref } from '@/lib/i18n/paths';
import { WITHDRAWAL_LABEL, WITHDRAWAL_PATH } from '@/lib/legal/withdrawalLabels';

/**
 * ΕΝΑ ΜΕΤΡΟ ΓΙΑ ΟΛΕΣ ΤΙΣ ΔΗΜΟΣΙΕΣ ΣΕΛΙΔΕΣ — ΤΟ ΙΔΙΟ ΜΕ ΤΗΣ ΑΡΧΙΚΗΣ.
 *
 * Είναι κατά λέξη το δοχείο της αρχικής (1140 με περιθώριο ως 48, δηλαδή 1044
 * ωφέλιμα). Οποιοδήποτε άλλο νούμερο εδώ σημαίνει ότι το λογότυπο μετακινείται
 * τη στιγμή που ο επισκέπτης πατά «Όροι χρήσης» — η ακριβώς ίδια ασυνέπεια που
 * λύνει αυτό το αρχείο, μόνο που θα την είχαμε γράψει εμείς.
 */
export const WRAP = {
  maxWidth: 1140,
  margin: '0 auto',
  // Το `--pub-gutter` (globals.css) ισούται με clamp(20px,5vw,48px) παντού, ΕΚΤΟΣ
  // κάτω από τα 360 όπου πέφτει στα 14 — όσο και η κεφαλίδα, ώστε το περιεχόμενο
  // να μη ξεκινά πιο μέσα από το λογότυπο από πάνω του.
  padding: '0 var(--pub-gutter)',
} as const;

/** Το οριζόντιο περιθώριο του WRAP, για όποιον χτίζει δικό του padding. */
export const WRAP_PAD = 'var(--pub-gutter)';

/**
 * Το μέτρο του τρεχούμενου κειμένου, όπου δεν το ορίζει ήδη η στήλη.
 *
 * ΓΙΑΤΙ ΣΤΕΝΟΤΕΡΟ ΑΠΟ ΤΗ ΣΕΛΙΔΑ: μια παράγραφος 15 εικονοστοιχείων σε πλάτος
 * 1044 βγάζει γραμμές των εκατόν τριάντα ενός χαρακτήρων. Το μάτι χάνει τη
 * σειρά του γυρίζοντας αριστερά και σε νομικό κείμενο αυτό δεν είναι αισθητικό
 * θέμα: είναι ο λόγος που κανείς δεν διαβάζει τους όρους. Στις νομικές σελίδες
 * το μέτρο το δίνει η ίδια η στήλη κειμένου (712 εικονοστοιχεία), οπότε εκεί
 * δεν χρειάζεται δεύτερο όριο από πάνω.
 */
export const READING = 720;

/**
 * ΟΙ ΣΥΝΔΕΣΜΟΙ ΤΗΣ ΚΕΦΑΛΙΔΑΣ, ΙΔΙΟΙ ΣΕ ΚΑΘΕ ΔΗΜΟΣΙΑ ΣΕΛΙΔΑ.
 *
 * Η αρχική είχε «Σύνδεση» χωρίς «Τιμές» και οι υπόλοιπες «Τιμές» χωρίς
 * «Σύνδεση»: ο συνδρομητής που προσγειωνόταν στο /paketa ή στο /trust δεν είχε
 * τρόπο να μπει στον λογαριασμό του από την κεφαλίδα. Τώρα και οι τρεις
 * σύνδεσμοι ζουν εδώ και τους διαβάζουν και οι δύο κεφαλίδες.
 *
 * ΣΤΟ ΤΗΛΕΦΩΝΟ ΤΟ ΖΕΥΓΑΡΙ «ΤΙΜΕΣ · ΣΥΝΔΕΣΗ» ΓΙΝΕΤΑΙ ΣΚΕΤΟ «ΣΥΝΔΕΣΗ». Ηταν
 * «Είσοδος» στο τηλέφωνο και «Σύνδεση» στον υπολογιστή, δύο λέξεις για την ίδια
 * κίνηση· από 28.09.2026 μία, ίδια με τη σελίδα που ανοίγει. Μετρημένο σε
 * Chromium με την Inter: σήμα, τρεις σύνδεσμοι και κουμπί τελειώνουν στα 424
 * εικονοστοιχεία με το κανονικό γέμισμα και στα 382 με γέμισμα τεσσάρων, ενώ
 * η οθόνη των 390 αφήνει 370. Δεν χωρούν με κανένα γέμισμα.
 *
 * ΑΠΟ 06.10.2026 ΚΟΥΜΠΙ ΜΕΝΟΥ ΣΤΗ ΘΕΣΗ ΤΟΥΣ. Κάτω από τα 640 η σειρά γίνεται
 * «σήμα · Ξεκίνα · μενού» και το φύλλο του μενού κρατά Οδηγοί, Τιμές, Σύνδεση
 * με τη σειρά του υπολογιστή. Ετσι ο επιστρέφων χρήστης έχει την είσοδο ένα
 * πάτημα μακριά, ο νέος βλέπει τις τιμές χωρίς να κυλήσει ως το υποσέλιδο.
 * Από 12.10.2026 (ζήτημα 289) και το «Ποιοι είμαστε» και, σε δική τους ομάδα, οι
 * υπολογισμοί του υποσέλιδου.
 *
 * Ο ΣΥΝΔΕΔΕΜΕΝΟΣ ΧΡΗΣΤΗΣ ΠΕΡΝΙΕΤΑΙ ΩΣ ΣΤΟΙΧΕΙΟ, ΟΧΙ ΩΣ ΣΗΜΑΙΑ. Ό,τι συνδέει
 * αυτό το αρχείο το ελέγχει ο guard-public-routes ως δημόσια διαδρομή· ο
 * σύνδεσμος προς τον πίνακα ζει στη σελίδα που ξέρει ότι υπάρχει συνεδρία.
 */
// ΟΙ ΣΥΝΔΕΣΜΟΙ ΤΗΣ ΚΕΦΑΛΙΔΑΣ ΑΝΑ ΓΛΩΣΣΑ. Τα ελληνικά είναι ΑΥΤΟΥΣΙΑ όσα
// έγραφε η κεφαλίδα· τα αγγλικά ζουν στο lib/i18n/en/chrome.ts και δείχνουν
// ΜΟΝΟ σελίδες που υπάρχουν στα αγγλικά (lib/i18n/paths.ts).
const NAV_EL = {
  guides: ['/odigos', 'Οδηγοί'] as [string, string],
  pricing: ['/paketa', 'Τιμές'] as [string, string],
  about: ['/trust', 'Ποιοι είμαστε'] as [string, string],
  login: ['/login', 'Σύνδεση'] as [string, string],
  signup: '/signup', calcs: 'Υπολογισμοί', allTools: 'Όλοι οι υπολογισμοί', start: 'Ξεκίνα',
};
function navFor(locale: Locale) {
  if (locale === 'el') return { ...NAV_EL, cta: signupCta(), tools: PUBLIC_TOOLS.map(t => [t.href, t.label] as [string, string]), hub: TOOLS_HUB.href };
  const e = CHROME_EN.nav;
  return {
    guides: enLinks([e.guides])[0] ?? null, pricing: enLinks([e.pricing])[0] ?? null,
    about: enLinks([e.about])[0] ?? null, login: enLinks([e.login])[0] ?? null,
    signup: enLinks([['/signup', '']])[0]?.[0] ?? '/signup', calcs: e.calcs, allTools: e.allTools, start: e.start,
    cta: signupCtaEn(), tools: enTools().map(t => [t.href, t.label] as [string, string]), hub: enLinks([['/ergaleia', '']])[0]?.[0] ?? null,
  };
}

/**
 * Οι ομάδες του μενού του τηλεφώνου: σελίδες (Οδηγοί, Τιμές, Ποιοι είμαστε,
 * Σύνδεση) και υπολογισμοί. Μία φορά εδώ· τις παίρνει και η κεφαλίδα της
 * αρχικής (app/HomeNav.tsx), που βάζει μπροστά τους δικούς της συνδέσμους.
 */
export function publicMenuGroups(locale: Locale, signedIn: boolean, lead: readonly (readonly [string, string])[] = []): MenuGroup[] {
  const t = navFor(locale);
  const pages: [string, string][] = [t.guides, t.pricing, t.about].filter((x): x is [string, string] => !!x);
  if (!signedIn && t.login) pages.push(t.login);
  const seen = new Set(lead.map(([h]) => h));
  return [
    { links: [...lead, ...pages.filter(([h]) => !seen.has(h))] },
    { label: t.calcs, links: [...t.tools, ...(t.hub ? [[t.hub, t.allTools] as const] : [])] },
  ];
}

export function PublicNav({ signedIn, current, locale = 'el' }: { signedIn?: ReactNode; current?: 'paketa' | 'odigos'; locale?: Locale }) {
  // ΙΔΙΟ ΥΨΟΣ ΜΕ ΤΟ ΚΟΥΜΠΙ ΚΑΙ ΤΗ ΓΛΩΣΣΑ (16/11/2026). Με «8px 10px» οι σύνδεσμοι
  // είχαν 37 ύψος δίπλα στα 44 του κουμπιού και του επιλογέα γλώσσας: ίδιο
  // κέντρο, αλλά τρία ύψη στην ίδια σειρά και στόχος αφής κάτω από 44. Το
  // κείμενο μένει όπου ήταν· μεγαλώνει μόνο η περιοχή που πατιέται.
  const link = { color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 14, fontWeight: 600, padding: '0 10px', minHeight: 44, display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap' } as const;
  const t = navFor(locale);
  const menu = publicMenuGroups(locale, !!signedIn);
  return (
    <div className="lp-nav-row" style={{ display: 'flex', alignItems: 'center', gap: T.sp.sm }}>
      {/* Η ΣΕΛΙΔΑ ΠΟΥ ΔΙΑΒΑΖΕΙΣ ΦΑΙΝΕΤΑΙ ΣΤΗΝ ΚΕΦΑΛΙΔΑ (01.10.2026). Το
          `aria-current` υπήρχε για τον αναγνώστη οθόνης και το μάτι δεν έβλεπε
          τίποτα: στο /paketa το «Τιμές» ήταν ίδιο με το «Σύνδεση». Πρώτος τόνος
          και μια γραμμή στο χρώμα της έμφασης από κάτω (globals.css). */}
      {/* ΟΙ ΟΔΗΓΟΙ ΣΤΗΝ ΚΕΦΑΛΙΔΑ (05/10/2026). Δέκα οδηγοί ζούσαν μόνο στο
          υποσέλιδο και στον κόμβο /odigos, που δεν τον έδειχνε καμία κεφαλίδα:
          όποιος προσγειωνόταν σε έναν υπολογιστή δεν μάθαινε ότι υπάρχουν. Στο
          τηλέφωνο ζει στο μενού (βλ. πιο κάτω) και στο υποσέλιδο. */}
      {t.guides && <Link href={t.guides[0]} aria-current={current === 'odigos' ? 'page' : undefined} className="lp-link lp-nav-link lp-hide-sm" data-xs-elsewhere="/odigos"
        style={current === 'odigos' ? { ...link, color: 'var(--text-primary)', textDecoration: undefined } : link}>{t.guides[1]}</Link>}
      {t.pricing && <Link href={t.pricing[0]} aria-current={current === 'paketa' ? 'page' : undefined} className="lp-link lp-nav-link lp-hide-sm" data-xs-elsewhere="/paketa"
        style={current === 'paketa' ? { ...link, color: 'var(--text-primary)', textDecoration: undefined } : link}>{t.pricing[1]}</Link>}
      {/* Η ΓΛΩΣΣΑ (app/LangSwitcher.tsx): από τα 768 εδώ, πιο κάτω στο μενού. */}
      <LangSwitcher place="head" />
      {/* Φωτεινό ή σκούρο (app/PubThemeSwitch.tsx): εδώ από τα 900, ως τα 640 στο μενού, παντού στο υποσέλιδο. */}
      <PubThemeSwitch place="head" label={locale === 'en' ? CHROME_EN.dark : undefined} />
      {!signedIn ? (<>
        {t.login && <Link href={t.login[0]} className="lp-link lp-nav-link lp-hide-sm" data-xs-elsewhere="/login" style={link}>
          {t.login[1]}
        </Link>}
        {/* Το σχήμα του κοινού κουμπιού της δημόσιας πλευράς (`--btn-*` στο
            globals.css): χάπι, 44, λεκτικό 15. Μένει `Link` για την πλοήγηση
            χωρίς επαναφόρτωση· τη γεωμετρία την παίρνει από τις ίδιες τιμές. */}
        <Link href={t.signup} className="lp-cta lp-primary" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 'var(--btn-h, 44px)', textDecoration: 'none', fontSize: 'var(--btn-fs, 15px)', fontWeight: 700, padding: '0 20px', borderRadius: T.radius.pill, whiteSpace: 'nowrap' }}>
          <span className="lp-hide-xs">{t.cta}</span><span className="lp-only-xs">{t.start}</span>
        </Link>
      </>) : signedIn}
      {/* ΟΔΗΓΟΙ ΚΑΙ ΤΙΜΕΣ ΚΑΙ ΣΤΟ ΤΗΛΕΦΩΝΟ (06/10/2026). Κάτω από τα 640 οι τρεις
          σύνδεσμοι κείμενου φεύγουν από τη σειρά και μπαίνουν, ίδιοι και με την
          ίδια σειρά, στο φύλλο ενός κουμπιού 44 (app/PublicMenu.tsx). */}
      <PublicMenu current={current} groups={menu} label={locale === 'en' ? CHROME_EN.menu : undefined} themeLabel={locale === 'en' ? CHROME_EN.dark : undefined} />
    </div>
  );
}

export function PublicHeader({ current, locale = 'el' }: { current?: 'paketa' | 'odigos'; locale?: Locale } = {}) {
  return (
    <header style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-surface)' }}>
      <div style={{ ...WRAP, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <Link href={locale === 'en' ? '/en' : '/'} className="lp-link lp-brand" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'var(--text-primary)' }}>
          <BrandLogo />
        </Link>
        <PublicNav current={current} locale={locale} />
      </div>
    </header>
  );
}

/** Μία στήλη συνδέσμων. Ίδια γεωμετρία σε κάθε δημόσια σελίδα. */
// ΠΕΝΤΕ ΓΡΑΜΜΕΣ ΑΝΑ ΣΤΗΛΗ, ΟΧΙ ΠΑΡΑΠΑΝΩ (23/11/2026). Από 04/11 οι στήλες είχαν
// πέντε συνδέσμους και από κάτω ένα «Επιπλέον εργαλεία +» ή «Επιπλέον οδηγοί +»
// με τα υπόλοιπα, ενώ η Εμπιστοσύνη είχε έξι: 5, 6, 6, 6 σειρές. Ο ιδιοκτήτης:
// «ακριβώς 5 γραμμές, όχι παραπάνω». Τώρα κάθε στήλη έχει ακριβώς πέντε και ο
// πέμπτος των Υπολογισμών και των Οδηγών είναι ο κόμβος τους, από όπου φτάνει
// κανείς σε όλους (app/publicFooter.test.ts).
function FootCol({ label, links }: { label: string; links: [string, string][] }) {
  // ΤΟ ΚΕΝΟ ΗΤΑΝ 12 ΠΑΝΤΟΥ, ΑΡΑ Η ΚΕΦΑΛΙΔΑ ΔΕΝ ΑΝΗΚΕ ΠΟΥΘΕΝΑ. Δέκα ανάμεσα στους
  // συνδέσμους και δεκαοκτώ κάτω από την κεφαλίδα (.lp-foothead, .lp-footlinks).
  // ΔΥΟ ΤΙΤΛΟΙ, ΕΝΑΣ ΑΝΑ ΠΛΑΤΟΣ, ΧΩΡΙΣ JAVASCRIPT (04/11/2026). Στον υπολογιστή
  // ο τίτλος είναι τίτλος και η λίστα φαίνεται πάντα· ως τα 1024 η στήλη είναι
  // σειρά που ανοίγει. Ενα συστατικό του πελάτη γι' αυτό ανέβαζε το βάρος του
  // διακομιστή πάνω από το όριο (server-weight, 190,1 στα 189,9 MB).
  return (
    <div className="lp-footcol">
      <p className="lp-foothead lp-foot-wide">{label}</p>
      <details className="lp-footacc">
        <summary className="lp-foothead lp-foot-narrow">{label}{FOOT_I}</summary>
        <div className="lp-footlinks">
          {links.map(([href, text]) => <Link key={href} href={href} className="lp-link lp-footlink">{text}</Link>)}
        </div>
      </details>
    </div>
  );
}
const FOOT_I = <span aria-hidden className="lp-foot-i" />;

// ΤΕΣΣΕΡΙΣ ΥΠΟΛΟΓΙΣΜΟΙ ΜΕ ΤΗ ΣΕΙΡΑ ΣΠΟΥΔΑΙΟΤΗΤΑΣ (23/11/2026): ΕΝΦΙΑ, φόρος
// ενοικίων, έκπτωση ανακαίνισης, καθαρή απόδοση. Οι διαδρομές μόνο· το λεκτικό
// από τον κατάλογο (PUBLIC_TOOLS, TOOL_EN), ώστε να μη γράφεται δεύτερη φορά.
const FOOT_TOOLS = ['/ypologismos-enfia', '/ypologismos-forou-enoikion', '/ypologismos-ekptosis-anakainisis', '/kathari-apodosi'] as const;

// ΟΙ ΟΔΗΓΟΙ ΔΕΝ ΞΑΝΑΛΕΝΕ ΟΣΑ ΛΕΝΕ ΟΙ ΥΠΟΛΟΓΙΣΜΟΙ ΔΙΠΛΑ (23/11/2026). Ως τότε η
// στήλη καθρέφτιζε τους υπολογισμούς γραμμή προς γραμμή: «Έκπτωση φόρου
// ανακαίνισης» αριστερά και «Έκπτωση φόρου για ανακαίνιση» δεξιά, το ίδιο με
// τη φορολογία ενοικίων, την καθαρή απόδοση και τον ΕΝΦΙΑ. Ο ιδιοκτήτης το
// διάβασε ως επανάληψη. Ο οδηγός κάθε υπολογισμού είναι ήδη ένα πάτημα μακριά,
// στη σελίδα του υπολογισμού (ToolGuides)· εδώ μπαίνουν τέσσερα ΑΛΛΑ θέματα:
// βραχυχρόνια, προθεσμίες, επαγγελματικές μισθώσεις, στεγαστικό. Η λίστα
// είναι γραμμένη εδώ επίτηδες: ο κατάλογος των οδηγών δεν μπαίνει στο κέλυφος
// (~6 KB gzip σε κάθε δημόσια σελίδα). Το guides.test ελέγχει ότι κάθε σύνδεσμος
// εδώ είναι δημοσιευμένος οδηγός και το publicFooter.test ότι κανένας δεν είναι
// ο οδηγός υπολογισμού που ήδη φαίνεται.
const FOOT_GUIDES: [string, string][] = [
  ['/odigos/airbnb-takk-2026', 'Φορολογία Airbnb 2026'],
  ['/odigos/forologikes-prothesmies-idioktiton', 'Φορολογικές προθεσμίες ιδιοκτήτη'],
  ['/odigos/plafon-3-emporikes-misthoseis-2026', 'Πλαφόν επαγγελματικών ενοικίων'],
  ['/odigos/spiti-mou-3-ti-allazei', 'Σπίτι μου ΙΙΙ: τι αλλάζει'],
];

// ΤΟ ΠΕΡΙΕΧΟΜΕΝΟ ΤΟΥ ΥΠΟΣΕΛΙΔΟΥ ΑΝΑ ΓΛΩΣΣΑ. Τα ελληνικά αυτούσια, με τη σειρά
// και τα σχόλια που εξηγούν κάθε στήλη στο σώμα του PublicFooter· τα αγγλικά από το
// lib/i18n/en/chrome.ts, μόνο με σελίδες που υπάρχουν στα αγγλικά.
function footFor(locale: Locale) {
  if (locale === 'en') {
    const e = CHROME_EN.foot;
    return {
      home: '/en', about: e.about, db: e.db,
      // ΤΟ ΑΠΟΡΡΗΤΟ ΜΙΑ ΦΟΡΑ (23/11/2026). Στα αγγλικά δεν υπάρχει σελίδα
      // μεθοδολογίας για πέμπτη γραμμή της Εμπιστοσύνης· το «Privacy» μένει
      // στη στήλη και φεύγει από τη γραμμή του τέλους, αντί να φαίνεται δύο φορές.
      privacy: null as [string, string] | null,
      siteMap: enLinks([e.siteMap])[0] ?? null,
      social: e.social,
      cols: [
        { label: e.product, links: enLinks([['/', e.home], ['/signup', signupCtaEn()], ['/paketa', e.pricing], ['/logistes', e.accountants], ['/#faq', e.faq]]) },
        { label: CHROME_EN.nav.calcs, links: enLinks([...FOOT_TOOLS.map(h => [h, enToolLabel(h)] as [string, string]), [TOOLS_HUB.href, e.allCalcs]]) },
        { label: e.guides, links: enLinks([...e.guideLinks, ['/odigos', e.allGuides]]) },
        // Η ΥΠΑΝΑΧΩΡΗΣΗ ΜΕΝΕΙ ΚΑΙ ΣΤΑ ΑΓΓΛΙΚΑ. Το άρθ. 11α της Οδηγίας 2011/83/ΕΕ
        // θέλει τη λειτουργία εμφανή σε κάθε σελίδα· από 03.11.2026 η φόρμα
        // υπάρχει και στα αγγλικά (/en/withdrawal, ζεύγος στο PAGE_PAIRS).
        { label: e.trust, links: enLinks([...e.trustLinks, [WITHDRAWAL_PATH, e.withdraw]]) },
      ],
    };
  }
  const toolLabel = new Map(PUBLIC_TOOLS.map(t => [t.href, t.label]));
  return {
    home: '/',
    // ΕΝΑ ΣΥΝΘΗΜΑ ΣΕ ΔΥΟ ΓΛΩΣΣΕΣ (10/12/2026): τι κρατά η εφαρμογή, όχι «με μια ματιά».
    about: ['ΕΝΦΙΑ, ενοίκια και προθεσμίες κάθε ακινήτου στην Ελλάδα.', 'Για ιδιοκτήτες, διαχειριστές και λογιστές.'],
    db: 'Βάση δεδομένων στην ΕΕ (Φρανκφούρτη)',
    privacy: ['/privacy', 'Πολιτική απορρήτου'] as [string, string] | null,
    // Ο ΧΑΡΤΗΣ ΙΣΤΟΤΟΠΟΥ (16/11/2026): ήσυχος, στη γραμμή του απορρήτου, όπου τον
    // ψάχνει όποιος ξέρει ότι υπάρχει. Οι στήλες από πάνω μένουν για τις σελίδες.
    siteMap: ['/xartis', 'Χάρτης ιστότοπου'] as [string, string] | null,
    social: (net: string, newTab: boolean) => newTab ? `Το PROPERWISE στο ${net} (ανοίγει σε νέα καρτέλα)` : `Το PROPERWISE στο ${net}`,
    cols: [
      { label: 'Προϊόν', links: [['/', 'Αρχική'], ['/signup', signupCta()], ['/paketa', 'Πακέτα και τιμές'], ['/logistes', 'Για λογιστές'], ['/#faq', 'Συχνές ερωτήσεις']] as [string, string][] },
      { label: 'Υπολογισμοί', links: [...FOOT_TOOLS.map(h => [h, toolLabel.get(h) ?? ''] as [string, string]), [TOOLS_HUB.href, 'Όλοι οι υπολογισμοί']] as [string, string][] },
      { label: 'Οδηγοί', links: [...FOOT_GUIDES, ['/odigos', 'Όλοι οι οδηγοί']] as [string, string][] },
      // ΤΟ «ΑΠΟΡΡΗΤΟ» ΒΓΗΚΕ ΑΠΟ ΤΗ ΣΤΗΛΗ (23/11/2026): η γραμμή του τέλους έχει
      // ήδη την «Πολιτική απορρήτου», την ίδια σελίδα. Η υπαναχώρηση μένει.
      { label: 'Εμπιστοσύνη', links: [['/trust', 'Ποιοι είμαστε'], ['/methodologia', 'Πώς υπολογίζουμε'], ['/terms', 'Όροι χρήσης'], [WITHDRAWAL_PATH, WITHDRAWAL_LABEL], ['/trust#epikoinonia', 'Επικοινωνία']] as [string, string][] },
    ],
  };
}

/** `maxWidth`: το πλάτος του πλέγματος της σελίδας. Η αρχική δίνει το δικό της
 *  (`--hc-max`, app/HomeStyles.tsx), ώστε το υποσέλιδο να στοιχίζεται με το περιεχόμενο. */
export function PublicFooter({ locale = 'el', maxWidth }: { locale?: Locale; maxWidth?: string } = {}) {
  const f = footFor(locale);
  return (
    <footer style={{ borderTop: '1px solid var(--border-subtle)' }}>
      <div style={{ ...WRAP, ...(maxWidth ? { maxWidth } : {}), padding: `clamp(36px,5vw,56px) ${WRAP_PAD} calc(clamp(24px,3vw,32px) + env(safe-area-inset-bottom, 0px))` }}>
        <div className="lp-foot">
          <div>
            <Link href={f.home} className="lp-link lp-brand" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, textDecoration: 'none', color: 'var(--text-primary)', width: 'fit-content' }}>
              <BrandLogo />
            </Link>
            {/* ΔΥΟ ΠΡΟΤΑΣΕΙΣ, ΔΥΟ ΓΡΑΜΜΕΣ ΚΑΙ Η ΑΛΛΑΓΗ ΕΙΝΑΙ ΡΗΤΗ.
                Ηταν μία συνεχόμενη φράση που άφηνε την αναδίπλωση στο πλάτος
                της στήλης: έσπαγε σε τρεις γραμμές και το πού έσπαγε άλλαζε
                με κάθε μέγεθος οθόνης — άλλοτε στη μέση της πρώτης πρότασης,
                άλλοτε μετά. Δύο μπλοκ σπάνε ΜΟΝΟ εκεί που τελειώνει νόημα. */}
            {/* 400 ΚΑΙ ΟΧΙ 340: στα 340 η πρώτη πρόταση άφηνε το «Ελλάδα.» μόνο
                του σε δεύτερη σειρά, σε κάθε δημόσια σελίδα. */}
            {/* ΧΩΡΙΣ ΣΥΛΛΑΒΙΣΜΟ (29.09.2026): το `hy()` με πλήρη στοίχιση έβγαζε
                «…στην Ελλά- / δα.» στα 390 — χειρότερο από το ορφανό «Ελλάδα.».
                Με ισορροπημένη αναδίπλωση σπάει σε «…προθεσμίες / ακινήτων στην Ελλάδα.». */}
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>
              <span style={{ display: 'block', textWrap: 'balance' }}>{f.about[0]}</span>
              <span style={{ display: 'block' }}>{f.about[1]}</span>
            </p>
          </div>
          {/* ΤΡΕΙΣ ΣΤΗΛΕΣ ΤΩΝ ΤΡΙΩΝ. Η μεσαία είχε δύο συνδέσμους και έμοιαζε
              κολοβή δίπλα στις άλλες· έλειπε όμως και ο υπολογιστής ΕΝΦΙΑ, που
              υπάρχει, σερβίρεται και δεν τον έδειχνε καμία σελίδα. */}
          {/* Η ΣΕΙΡΑ ΑΚΟΛΟΥΘΕΙ ΤΗΝ ΠΡΟΘΕΣΗ: πρώτα η δοκιμή, μετά το τι κοστίζει
              μετά τη δοκιμή. Το «Τιμές» πήγαινε πριν το «Ξεκίνα», δηλαδή
              ρωτούσε για χρήματα κάποιον που δεν έχει δει ακόμη το προϊόν. */}
          {/* Τα πακέτα οδηγούν στη σελίδα που τα αναλύει γραμμή προς γραμμή: η
              ενότητα τιμών της αρχικής απέχει ένα κύλισμα, το /paketa δεν είχε
              καμία είσοδο από τη δημόσια πλευρά. */}
          {/* ΚΑΙ Ο ΛΟΓΙΣΤΗΣ ΕΧΕΙ ΠΟΡΤΑ (03.10.2026). Το «Για ιδιοκτήτες και
              επαγγελματίες» από αριστερά δεν έδειχνε πουθενά τον άνθρωπο που
              παίρνει τον φάκελο· η σελίδα του μπαίνει δίπλα στα πακέτα. */}
          {f.cols.map(c => c.links.length > 0 && <FootCol key={c.label} label={c.label} links={c.links} />)}
          {/* Υπολογισμοί χωρίς εγγραφή: απαντούν «πόσο» πριν μας γνωρίσει κανείς. */}
          {/* ΟΙ ΟΔΗΓΟΙ ΘΕΛΟΥΝ ΔΙΚΗ ΤΟΥΣ ΣΤΗΛΗ, ΜΕ ΤΟ ΟΝΟΜΑ ΤΟΥ ΚΑΘΕΝΟΣ. Ενας
              σύνδεσμος «Οδηγοί» κρυμμένος στο τέλος των εργαλείων διαβαζόταν ως
              πάρεργο. Ξεχωριστή στήλη δείχνει το βάθος του περιεχομένου· η
              κεφαλή /odigos τους μαζεύει. Ως 23/11/2026 η σειρά καθρέφτιζε τους
              υπολογισμούς (ΕΝΦΙΑ δίπλα σε ΕΝΦΙΑ)· διαβαζόταν ως το ίδιο θέμα δύο
              φορές, οπότε η στήλη έχει πλέον άλλα θέματα (FOOT_GUIDES). */}
          {/* ΚΑΙ Ο ΚΟΜΒΟΣ ΕΧΕΙ ΣΥΝΔΕΣΜΟ (05/10/2026): τέσσερις από τους δέκα
              φαίνονταν εδώ και κανένας δρόμος προς τους άλλους έξι. */}
          {/* ΚΑΜΙΑ ΔΗΜΟΣΙΑ ΣΕΛΙΔΑ ΔΕΝ ΕΔΙΝΕ ΤΡΟΠΟ ΝΑ ΜΑΣ ΜΙΛΗΣΕΙ ΚΑΝΕΙΣ. Η
              διεύθυνση υποστήριξης υπήρχε στο μητρώο νομικής ταυτότητας και
              δεν την τύπωνε καμία σελίδα εκτός από το «Ποιοι είμαστε». Ο
              επισκέπτης που έχει ερώτηση πριν δώσει τα φορολογικά του
              στοιχεία δεν ψάχνει· φεύγει. */}
          {/* ΤΟ «ΕΠΙΚΟΙΝΩΝΙΑ» ΗΤΑΝ ΩΜΟ `mailto:` ΜΕΣΑ ΣΕ ΣΤΗΛΗ ΣΕΛΙΔΩΝ. Δύο
              προβλήματα — και τα δύο πραγματικά: σε συσκευή χωρίς ρυθμισμένο
              πρόγραμμα αλληλογραφίας το πάτημα δεν κάνει ΤΙΠΟΤΑ· και όποιος
              το πατήσει βρίσκεται μπροστά σε άδειο μήνυμα χωρίς να ξέρει πού
              γράφει, πότε θα πάρει απάντηση ή αν η διεύθυνση είναι η σωστή
              για το θέμα του. Η ενότητα «Πώς μας βρίσκεις» απαντά και στα
              τρία: τρεις διευθύνσεις κατά θέμα, με χρόνους απόκρισης· και
              καθεμιά πατιέται. Η στήλη γίνεται έτσι ομοιογενής — τέσσερις
              σελίδες, όχι τρεις σελίδες και μία ενέργεια.

              Η ΥΠΑΝΑΧΩΡΗΣΗ ΜΠΗΚΕ ΠΕΜΠΤΗ (20/10/2026), με την ένδειξη του νόμου
              «Υπαναχώρηση από τη σύμβαση εδώ»: το άρθ. 11α της Οδηγίας
              2011/83/ΕΕ θέλει τη λειτουργία εμφανή και διαθέσιμη σε όλη την
              προθεσμία, όχι κρυμμένη στους Όρους (lib/legal/withdrawal.ts). */}
        </div>
        <div className="po-foot-bar" style={{ marginTop: 'clamp(32px,4vw,48px)', paddingTop: T.sp.lg, borderTop: '1px solid var(--border-subtle)', fontSize: 12, color: 'var(--text-tertiary)' }}>
          <span>© {new Date().getFullYear()} PROPERWISE</span>
          {/* Η ΓΛΩΣΣΑ ΚΑΙ ΣΤΟ ΥΠΟΣΕΛΙΔΟ, σε κάθε πλάτος (app/LangSwitcher.tsx). */}
          <LangSwitcher place="foot" />
          {/* Και το θέμα, σε κάθε πλάτος: η κεφαλίδα το δείχνει από τα 900 και το μενού ως τα 640. */}
          <PubThemeSwitch place="foot" label={locale === 'en' ? CHROME_EN.dark : undefined} />
          {/* ΤΟ «ΣΧΕΔΙΑΣΜΕΝΟ ΓΙΑ GDPR» ΔΕΝ ΕΛΕΓΕ ΤΙΠΟΤΑ ΕΛΕΓΞΙΜΟ. Ο τόπος της βάσης
              είναι αυτός του μητρώου εκτελούντων (lib/legal/subprocessors) και
              το απόρρητο είναι σελίδα που διαβάζεται. Ούτε το «Απόρρητο κατά
              GDPR» έλεγε κάτι ελέγξιμο: ήταν ισχυρισμός συμμόρφωσης σε κάθε
              σελίδα, ενώ εκκρεμούν συμβάσεις επεξεργασίας που η ίδια η Πολιτική
              ομολογεί. Ο σύνδεσμος λέει το όνομα της σελίδας, τίποτα παραπάνω. */}
          <span className="po-foot-legal">
            {/* Η ΤΕΛΕΙΑ ΔΕΝ ΚΡΕΜΕΤΑΙ (01.10.2026). Στα 360 η γραμμή αναδιπλωνόταν
                και το «·» έμενε μόνο στο τέλος της πρώτης σειράς. Κάτω από τα 440
                τα δύο στοιχεία μπαίνουν το ένα κάτω από το άλλο και το σημάδι
                που τα χωρίζει φεύγει (`.po-foot-sep`, globals.css). */}
            <span style={{ whiteSpace: 'nowrap' }}>{f.db}</span>
            {f.privacy && <>
            <span className="po-foot-sep" aria-hidden="true"> · </span>
            <Link href={f.privacy[0]} className="lp-link" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2, whiteSpace: 'nowrap' }}>{f.privacy[1]}</Link>
            </>}
            {f.siteMap && <>
            <span className="po-foot-sep" aria-hidden="true"> · </span>
            <Link href={f.siteMap[0]} className="lp-link" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2, whiteSpace: 'nowrap' }}>{f.siteMap[1]}</Link>
            </>}
          </span>
          {/* ΤΑ ΣΗΜΑΤΑ ΣΤΟ ΤΕΛΟΣ ΤΗΣ ΤΕΛΕΥΤΑΙΑΣ ΓΡΑΜΜΗΣ, ΟΠΟΥ ΤΑ ΨΑΧΝΕΙ ΤΟ ΜΑΤΙ. Εκεί
                το βάζουν όσοι στήνουν υποσέλιδα με συνέπεια: μονόχρωμο, στο χρώμα
                του κειμένου γύρω του και όχι στο μπλε του LinkedIn, που θα ήταν το
                μόνο ξένο χρώμα της σελίδας. Ανοίγει σε νέα καρτέλα: ο επισκέπτης
                δεν χάνει τη θέση του στον υπολογισμό που είχε ανοιχτό. */}
            <span className="po-socials">
              <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer me" className="po-social"
                aria-label={f.social('LinkedIn', true)} title={f.social('LinkedIn', false)}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden focusable="false">
                  <path fill="currentColor" d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
                </svg>
              </a>
              {/* ΤΟ INSTAGRAM ΜΕ ΤΟ ΙΔΙΟ ΒΑΡΟΣ ΜΕ ΤΟ LINKEDIN (04.10.2026). Περίγραμμα
                  πάχους 2 σε κουτί 24, ώστε στα 18 pixel να διαβάζεται όσο σκούρο
                  είναι το γεμάτο τετράγωνο δίπλα του. Ούτε το ροζ-πορτοκαλί της
                  πλατφόρμας: μονόχρωμο, όπως ο γείτονάς του. */}
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer me" className="po-social"
                aria-label={f.social('Instagram', true)} title={f.social('Instagram', false)}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden focusable="false" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.4" />
                  <circle cx="12" cy="12" r="4.4" />
                  <circle cx="17.6" cy="6.4" r="1.3" fill="currentColor" stroke="none" />
                </svg>
              </a>
              {/* ΤΟ FACEBOOK (29.10.2026). Το ίδιο μονόχρωμο γεμάτο σχήμα με το
                  LinkedIn, το «f» κομμένο μέσα στον κύκλο, χωρίς το μπλε της
                  πλατφόρμας. */}
              <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer me" className="po-social"
                aria-label={f.social('Facebook', true)} title={f.social('Facebook', false)}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden focusable="false">
                  <path fill="currentColor" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07Z" />
                </svg>
              </a>
              {/* ΤΟ YOUTUBE (05.10.2026), όπου ανεβαίνουν τα reels ως Shorts. Το ίδιο
                  μονόχρωμο γεμάτο σχήμα με το LinkedIn, το «play» κομμένο μέσα του,
                  χωρίς το κόκκινο της πλατφόρμας. */}
              <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer me" className="po-social"
                aria-label={f.social('YouTube', true)} title={f.social('YouTube', false)}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden focusable="false">
                  <path fill="currentColor" fillRule="evenodd" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z" />
                </svg>
              </a>
            </span>
        </div>
      </div>
    </footer>
  );
}

/** Κεφαλίδα ενότητας: ετικέτα με κουκκίδα και τίτλος, όπως στην αρχική. */
export function SectionHead({ over, title, sub }: { over: string; title: string; sub?: ReactNode }) {
  return (
    <div style={{ marginBottom: 'clamp(18px,2.4vw,26px)' }}>
      <div className="lp-eyebrow">{over}</div>
      <h2 style={{ fontSize: 'clamp(21px,3vw,28px)', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.15, margin: 0, textWrap: 'balance' }}>{title}</h2>
      {sub && <p className="po-just" style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '10px 0 0', maxWidth: READING }}>{hy(sub)}</p>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΟΣΚΛΗΣΗ ΣΤΟ ΤΕΛΟΣ ΤΩΝ ΔΩΡΕΑΝ ΕΡΓΑΛΕΙΩΝ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΚΟΙΝΗ. Ο κάθε υπολογιστής έστηνε τη δική του κάρτα, με το χέρι: ίδια
// γεωμετρία αντιγραμμένη, ίδιο κουμπί γραμμένο δύο φορές και δύο εκδοχές της
// φράσης για τη δοκιμή. Με τρίτο εργαλείο θα γίνονταν τρεις.
//
// ΔΥΟ ΓΡΑΜΜΕΣ, ΟΧΙ ΜΙΑ ΠΑΡΑΓΡΑΦΟΣ. Η υπόσχεση του προϊόντος και οι όροι της
// δοκιμής είναι δύο διαφορετικά πράγματα και τα διαβάζει διαφορετικός
// άνθρωπος: το πρώτο πείθει, το δεύτερο καθησυχάζει. Κολλημένα σε μία σειρά,
// το «30 ημέρες δωρεάν» χανόταν στο τέλος μιας πρότασης για λογιστική.
//
// ΔΕΝ ΤΥΠΩΝΕΤΑΙ. Σε χαρτί που πάει στον λογιστή, μια πρόσκληση για δοκιμή δεν
// είναι πληροφορία.
// ═══════════════════════════════════════════════════════════════════════════

// Η ΦΡΑΣΗ ΤΗΣ ΔΟΚΙΜΗΣ ΕΡΧΕΤΑΙ ΑΠΟ ΤΟ billingWords (αξιολόγηση σχεδίασης 3). Ηταν
// γραμμένη εδώ με το χέρι («Χωρίς συνδρομή για ένα ακίνητο, με τη Νόα…»), έξω
// από το αρχείο όπου ζει κάθε λέξη για δοκιμή και χρέωση. Το «χωρίς συνδρομή»
// το λέει ήδη το κουμπί δίπλα (`signupCta()`). Μένει η `TRIAL_LINE`, με τις
// ημέρες από το `TRIAL_DAYS`.
const trialLine = (en: boolean): string => (en ? TRIAL_LINE_EN : TRIAL_LINE).many.replace('{n}', String(TRIAL_DAYS));

// Η ΕΠΙΦΥΛΑΞΗ (`EstimateNote`) ΚΑΙ ΤΟ ΟΡΙΟ ΠΟΥ ΕΠΙΒΛΗΘΗΚΕ (`ToolClampNote`) ΖΟΥΝ
// ΣΤΟ app/ToolNotes.tsx. Τα καλούν οι υπολογιστές, που τρέχουν στον περιηγητή·
// όποιο εξάρτημα εισάγουν από ΕΔΩ φέρνει στο πακέτο τους και το υπόλοιπο
// κέλυφος: λογότυπο, πακέτα χρέωσης, ταυτότητα βοηθού.

/**
 * Η ΕΡΩΤΗΣΗ ΤΟΥ ΑΠΟΡΡΗΤΟΥ, ΙΔΙΑ ΣΕ ΚΑΘΕ ΥΠΟΛΟΓΙΣΤΗ.
 *
 * Ελεγε «κανένα ποσό δεν στέλνεται σε διακομιστή», ενώ ο σύνδεσμος κοινοποίησης
 * γράφει τα ποσά στη διεύθυνση της σελίδας (app/ToolShare.tsx): κάθε ανανέωση
 * ή κοινοποιημένος σύνδεσμος τα ταξιδεύει μαζί του. Η απάντηση λέει τι ισχύει.
 */
export const TOOL_PRIVACY_FAQ = {
  q: 'Τα δεδομένα μου αποθηκεύονται;',
  a: 'Όχι. Ο υπολογισμός γίνεται στη συσκευή σου και δεν κρατάμε κανένα ποσό σε λογαριασμό '
   + 'ή βάση δεδομένων. Τα ποσά μπαίνουν στη διεύθυνση της σελίδας μόνο για να μπορείς να τη '
   + 'μοιραστείς· δεν χρειάζεται ούτε email ούτε εγγραφή.',
} as const;

/**
 * ΤΑ ΔΟΜΗΜΕΝΑ ΔΕΔΟΜΕΝΑ, ΓΡΑΜΜΕΝΑ ΜΙΑ ΦΟΡΑ ΚΑΙ ΜΕ ΔΙΑΦΥΓΗ.
 *
 * Η ίδια γραμμή `JSON.stringify(jsonLd)` ήταν σε πέντε σελίδες. Πέρα από την
 * επανάληψη, το `JSON.stringify` ΔΕΝ ΕΙΝΑΙ ΑΣΦΑΛΕΣ μέσα σε `<script>`: αν μια
 * τιμή περιέχει «</script», ο αναλυτής HTML κλείνει την ετικέτα εκεί και ό,τι
 * ακολουθεί γίνεται σήμα προς εκτέλεση. Σήμερα όλες οι τιμές είναι σταθερές
 * γραμμένες από εμάς, άρα δεν υπάρχει κίνδυνος· η διαφυγή μπαίνει ΤΩΡΑ ώστε να
 * μην εξαρτάται η ασφάλεια από το να θυμηθεί κάποιος τον κανόνα την ημέρα που
 * θα βάλει εδώ όνομα ακινήτου ή κείμενο χρήστη.
 *
 * Το «<» γίνεται `\u003c`: μένει έγκυρο JSON, ίδιο για τη μηχανή αναζήτησης,
 * και δεν μπορεί να κλείσει ετικέτα.
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdScript(data) }}
    />
  );
}

/**
 * Η ΕΙΣΑΓΩΓΗ ΚΑΘΕ ΔΩΡΕΑΝ ΥΠΟΛΟΓΙΣΤΗ, ΓΡΑΜΜΕΝΗ ΜΙΑ ΦΟΡΑ.
 *
 * Οι τέσσερις υπολογιστές είχαν την ΙΔΙΑ παράγραφο αντιγραμμένη: ίδιο στυλ,
 * ίδια εγγύηση απορρήτου, ίδια υποσημείωση, ίδιο σχόλιο δεκαπέντε γραμμών.
 * Διέφερε μόνο η πρώτη πρόταση, αυτή που λέει τι κάνει ο κάθε υπολογιστής.
 *
 * Η επανάληψη δεν ήταν αθώα: όταν η υποσημείωση διορθώθηκε ώστε να πιάνει δική
 * της σειρά, η ίδια διόρθωση χρειάστηκε να γίνει τέσσερις φορές. Η επόμενη θα
 * ήθελε πάλι τέσσερις και η πρώτη που θα ξεχνιόταν θα άφηνε έναν υπολογιστή
 * να δείχνει διαφορετικά από τους αδελφούς του.
 *
 * ΤΙ ΜΕΝΕΙ ΙΔΙΟ ΓΙΑ ΟΛΟΥΣ: η δεύτερη σειρά με την εγγύηση απορρήτου κλείνει
 * με τη σταθερή φράση «με τα δικά σου δεδομένα και χωρίς εγγραφή» και η
 * υποσημείωση είναι μπλοκ γιατί ενσωματωμένη χωρούσε μόνο στα 1280 — μετρημένο σε 768 και σε
 * 390, έσπαγε στη μέση και άφηνε το «το PROPERWISE.» ορφανό.
 */
export function ToolLede({ children, locale = 'el', lawYear }: { children: ReactNode; locale?: Locale; lawYear?: number }) {
  if (locale === 'en') {
    // ΣΤΑ ΑΓΓΛΙΚΑ: αριστερή στοίχιση χωρίς συλλαβισμό· επιπλέον μία ήσυχη γραμμή
    // ότι ο υπολογισμός εφαρμόζει το ελληνικό φορολογικό δίκαιο του έτους.
    const E = TOOL_SHELL_EN;
    return (
      <p className="po-tool-lede" style={{ fontSize: 'clamp(15px,2vw,17px)', lineHeight: 1.6,
        color: 'var(--text-secondary)', margin: '0 0 clamp(26px,3.5vw,36px)', textWrap: 'pretty' }}>
        {children}{' '}{E.lede}
        <span style={{ display: 'block', marginTop: 8, fontSize: 12, color: 'var(--text-tertiary)' }}>
          {E.same}{lawYear ? <>{' '}{E.law(lawYear)}</> : null}
        </span>
      </p>
    );
  }
  // ΠΕΡΑ ΠΕΡΑ, ΜΙΑ ΠΑΡΑΓΡΑΦΟΣ (απόφαση ιδιοκτήτη, 26.09.2026). Οι δύο
  // προτάσεις ήταν δύο γραμμές-μπλοκ που σταματούσαν σε τυχαία σημεία, ενώ τα
  // πεδία από κάτω έφταναν ως τη δεξιά άκρη της στήλης. Τώρα ρέουν σε ΜΙΑ
  // παράγραφο με πλήρη στοίχιση πάνω στα μαλακά ενωτικά του `hy`: αρχίζει και
  // κλείνει στις ίδιες κατακόρυφες με τα πεδία. Ίδια αγωγή για τους τέσσερις.
  return (
    <p className="po-tool-lede po-just" style={{ fontSize: 'clamp(15px,2vw,17px)', lineHeight: 1.6,
      color: 'var(--text-secondary)', margin: '0 0 clamp(26px,3.5vw,36px)' }}>
      {/* Η ΔΕΥΤΕΡΗ ΣΕΙΡΑ ΚΛΕΙΝΕΙ ΜΕ ΤΗ ΣΤΑΘΕΡΗ ΦΡΑΣΗ ΤΟΥ ΠΡΟΪΟΝΤΟΣ ΓΙΑ ΤΟΥΣ
          ΥΠΟΛΟΓΙΣΤΕΣ. Πριν έσπαγε μετά το «Χωρίς εγγραφή και χωρίς email:» και
          στα 390 άφηνε ορφανή σειρά· και το «μένει εκεί» δεν ίσχυε αυστηρά,
          αφού τα ποσά γράφονται στη διεύθυνση για να κοινοποιούνται. */}
      {hy(children)}{' '}
      {hy('Ο υπολογισμός γίνεται στη συσκευή σου, με τα δικά σου δεδομένα και χωρίς εγγραφή.')}
      {/* ΧΩΡΙΣ ΑΣΤΕΡΙΣΚΟ ΚΑΙ ΧΩΡΙΣ ΣΥΛΛΑΒΙΣΜΟ. Ο αστερίσκος δεν παρέπεμπε σε
          τίποτα από πάνω του και σε γραμμή 12 εικονοστοιχείων ο `hy` έκοβε
          «Ενδεικτι-κός» στα 390. Δύο κοντές προτάσεις σπάνε στα κενά τους. */}
      <span style={{ display: 'block', marginTop: 8, fontSize: 12, color: 'var(--text-tertiary)' }}>
        Οι ίδιοι υπολογισμοί με την εφαρμογή {PRODUCT_NAME}. Ενδεικτικοί, όχι επίσημο έγγραφο.
      </span>
    </p>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ΝΟΜΙΚΗ ΒΑΣΗ — το σήμα E-E-A-T που δείχνει ΑΠΟ ΠΟΥ βγαίνει ο αριθμός.
// ─────────────────────────────────────────────────────────────────────────
// Οι υπολογιστές ήδη γράφουν τον νόμο μέσα στο κείμενό τους· εδώ απλώς τον
// επιφανειοποιούμε ρητά, δίπλα στο αποτέλεσμα — όπως κάνουν τα αξιόπιστα
// φορολογικά εργαλεία (κάθε απάντηση με παραπομπή σε επίσημη πηγή). Καμία
// εφεύρεση: μόνο ό,τι ήδη ισχύει στη μία πηγή αλήθειας των `lib`.
const TOOL_SOURCES = {
  // Η μείωση φόρου για ανακαίνιση: νόμος και εφαρμοστική απόφαση από το lib/accounting/renovation39b.ts.
  reno: `${RENO_39B_LAW} · ${RENO_39B_KYA}`,
  // Ο οδηγός του Ε2: το έντυπο και ο πίνακας κωδικών, από το lib/accounting/e1Codes.ts.
  e2: `Ε2 και ${E1_4D2_SOURCE}, όπως τα εφαρμόζει η μηχανή του Ε2 της εφαρμογής`,
  enfia: 'ΕΝΦΙΑ: άρθρο 4 ν. 4223/2013, όπως τροποποιήθηκε με τον ν. 4916/2022 και κωδικοποιήθηκε στον ν. 5219/2025 · αντικειμενικές αξίες ΑΑΔΕ',
  // Κάθε κανόνας που εφαρμόζει η σελίδα για τις δύο χρονιές του επιλογέα:
  // η κλίμακα (άρθρο 40, με τα νέα κλιμάκια από 2026), το 5% και η τράπεζα.
  // Έτη, ποσοστό και ημερομηνία από τις σταθερές του υπολογισμού (20.10.2026).
  rent: `Κλίμακα ενοικίων: άρθρο 40 ΚΦΕ (ν. 4172/2013), νέα κλιμάκια από ${grDateOf(FIRST_YEAR_NEW_BRACKETS, 1)} με τον ν. 5246/2025 · `
    + `τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)}: άρθρο 39 §3 ΚΦΕ · είσπραξη μέσω τράπεζας: ν. 5222/2025 άρθρο 210 (κύρωση από ${grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)})`,
  short: 'Τέλος ανθεκτικότητας στην κλιματική κρίση: ν. 5162/2024 · φορολογία ενοικίων: άρθρα 39-40 ΚΦΕ, '
    + 'κλίμακα ν. 5246/2025 · μητρώο βραχυχρόνιας διαμονής (ΑΜΑ): ΑΑΔΕ',
  yield: `Κλίμακα ενοικίων ${FIRST_YEAR_NEW_BRACKETS}: ν. 5246/2025 · τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)}: άρθρο 39 §3 ΚΦΕ · ΕΝΦΙΑ: ν. 4223/2013, όπως ισχύει και κωδικοποιήθηκε στον ν. 5219/2025`,
  // Το όριο δόσης είναι μέτρο της Τράπεζας της Ελλάδος, όχι νόμος· γράφεται με
  // την πράξη του, όπως το κρατά το lib/loans/affordability.ts. Οι τιμές αγοράς
  // έχουν δική τους ημερομηνία δίπλα στο πεδίο.
  loan: 'Όριο δόσης προς εισόδημα: Τράπεζα της Ελλάδος, ΠΕΕ 227/1/08.03.2024 (ισχύς από 01/01/2025) · '
    + 'μέσο επιτόκιο νέων στεγαστικών και Euribor: Ευρωπαϊκή Κεντρική Τράπεζα, με στοιχεία της Τράπεζας της Ελλάδος',
  // Τα έξοδα αγοράς: κάθε συντελεστής με το άρθρο του, από τις σταθερές που
  // υπολογίζουν (lib/accounting/transfer.ts). Τα τέλη Κτηματολογίου και οι αμοιβές
  // δεν έχουν εδώ πηγή γιατί δεν μπαίνουν από τον υπολογιστή.
  buy: `Φόρος μεταβίβασης ${fpRate(TRANSFER_TAX_MAIN_RATE * 100)} και πρόσθετος ${fpRate(MUNICIPAL_SURCHARGE_RATE * 100)} υπέρ Δήμων, απαλλαγή πρώτης κατοικίας: `
    + `ν. 5219/2025, άρθρα 24 έως 27 και 40 έως 44 · ΦΠΑ νεόδμητου ${fpRate(NEW_BUILD_VAT_RATE * 100)}: Κώδικας ΦΠΑ (ΦΕΚ Α΄ 162/2024), άρθρα 24 και 26, `
    + `αναστολή έως ${NEW_BUILD_VAT_SUSPENDED_UNTIL} (άρθρο 70, όπως ισχύει μετά το άρθρο 17 ν. 5355/2026, ΦΕΚ Α΄ 188/13.11.2026)`,
  // Η σύγκριση ρεύματος δεν εφαρμόζει νόμο αλλά τιμοκαταλόγους: οι πηγές της
  // είναι οι πάροχοι και η ΡΑΑΕΥ, όπως τις καταγράφει το data/price-sources.json.
  // Οι δύο ρυθμιζόμενες γραμμές του τύπου (ΕΤΜΕΑΡ, ΦΠΑ) έχουν και νομική βάση.
  power: 'Τιμές: τιμολόγια των παρόχων, διασταυρωμένα με το εργαλείο σύγκρισης της ΡΑΑΕΥ (energycost.gr) · '
    + `ΕΤΜΕΑΡ: ν. 4001/2011 · ΦΠΑ ${fpRate(ELECTRICITY_VAT_PCT)} στην ηλεκτρική ενέργεια: Κώδικας ΦΠΑ (ν. 2859/2000)`,
  // Η αναπροσαρμογή ενοικίου: το όριο, η περίοδός του και το τέλος από τις
  // σταθερές που εφαρμόζει ο υπολογισμός (lib/documents/rentAdjustment.ts,
  // lib/billing/commercialLease.ts)· ο δείκτης από το δελτίο της ΕΛΣΤΑΤ.
  adjust: `Όριο αναπροσαρμογής ${fpRate(COMMERCIAL_RENT_CAP_2026.pct)} στις υφιστάμενες επαγγελματικές μισθώσεις (ΠΔ 34/1995), `
    + `${grDate(COMMERCIAL_RENT_CAP_2026.from)} έως ${grDate(COMMERCIAL_RENT_CAP_2026.to)}: άρθρο 59 ν. 5255/2025 · άρθρο 96 ν. 5007/2022 · `
    + 'ΔΤΚ: ΕΛΣΤΑΤ, ανακοίνωση για την αναπροσαρμογή μισθωμάτων (δωδεκάμηνη μεταβολή και 75% αυτής) · '
    + `Ψηφιακό Τέλος Συναλλαγής ${fpRate(COMMERCIAL_STAMP_DUTY * 100)}: άρθρο 6 ν. 5177/2025`,
} as const;
/** Η ετικέτα του πλαισίου: «Νομική βάση» όπου εφαρμόζεται νόμος, «Πηγές» όπου τιμοκατάλογος. */
const SOURCE_BADGE: Partial<Record<keyof typeof TOOL_SOURCES, string>> = { power: 'Πηγές' };
// ΚΑΙ ΠΟΤΕ ΕΛΕΓΧΘΗΚΕ (05.10.2026). Το πλαίσιο έγραφε τον νόμο χωρίς ημερομηνία:
// ο αναγνώστης δεν ήξερε αν η κλίμακα που βλέπει είναι του μήνα ή περσινή. Την
// ημερομηνία τη δίνει η σελίδα (`checked`), από το μητρώο ισχύος για τα
// φορολογικά όρια (lib/facts/taxLimits) ή από τον κατάλογο τιμών για το ρεύμα.
// Δεν υπολογίζεται εδώ επίτηδες: το αρχείο το φορτώνουν και εργαλεία του
// περιηγητή και το μητρώο θα έμπαινε στο πακέτο τους. Υποχρεωτικό πεδίο: κάθε
// σελίδα αποφασίζει. Το δάνειο δίνει ρητά `null`, γιατί οι τιμές αγοράς του
// γράφουν δική τους ημερομηνία δίπλα στο πεδίο.
//
// ΚΑΙ ΠΟΤΕ ΑΛΛΑΞΕ Η ΣΕΛΙΔΑ (19/10/2026). Το `checked` ήταν μόνο ο έλεγχος των
// ορίων: η σελίδα ΕΝΦΙΑ έγραφε «Τελευταία ενημέρωση 26/08/2026» δίπλα σε
// παράδειγμα με συντελεστή που μπήκε στις 13/10. Με `updated` (η νεότερη από
// έλεγχο και αλλαγή περιεχομένου, app/pageUpdated.ts) το πλαίσιο γράφει και
// τις δύο όταν διαφέρουν: «Έλεγχος ορίων … · Τελευταία ενημέρωση …». Η
// «Τελευταία ενημέρωση» είναι πάντα η ημερομηνία του χάρτη.
export function ToolSources({ kind, checked, updated, locale = 'el' }: {
  locale?: Locale;
  kind: keyof typeof TOOL_SOURCES; checked: string | null; updated?: string | null;
}) {
  const last = updated ?? checked;
  return (
    locale === 'en' ? <aside className="po-tool-sources po-noprint" aria-label={TOOL_SHELL_EN.sourcesLabel}>
      <span className="po-src-badge">{kind === 'power' ? TOOL_SHELL_EN.badgeSources : TOOL_SHELL_EN.badge}</span>
      <span className="po-src-txt">
        {TOOL_SOURCES_EN[kind]}
        {checked && last && last !== checked && <> · {TOOL_SHELL_EN.checked(fmtFor('en').date(checked))}</>}
        {last && <> · {TOOL_SHELL_EN.updated(fmtFor('en').date(last))}</>}
      </span>
    </aside> :
    <aside className="po-tool-sources po-noprint" aria-label="Νομική βάση και πηγές">
      <span className="po-src-badge">{SOURCE_BADGE[kind] ?? 'Νομική βάση'}</span>
      <span className="po-src-txt po-just">
        {hy(TOOL_SOURCES[kind])}
        {checked && last && last !== checked && <> · Έλεγχος ορίων {asOfDate(checked)}</>}
        {last && <> · Τελευταία ενημέρωση {asOfDate(last)}</>}
      </span>
    </aside>
  );
}

// ΑΠΟΔΙΔΕΤΑΙ ΣΤΗ ΣΕΛΙΔΑ ΚΑΙ ΠΕΡΝΑ ΣΤΟΝ ΥΠΟΛΟΓΙΣΤΗ ΕΤΟΙΜΗ (`cta`). Δεν έχει τίποτα
// διαδραστικό, αλλά οι υπολογιστές τρέχουν στον περιηγητή: εισαγμένη από εκεί
// έφερνε στο πακέτο τους αυτό το αρχείο μαζί με όσα θέλει η γραμμή της δοκιμής
// (πακέτα και λέξεις χρέωσης) και το λογότυπο. Από τη
// σελίδα ο περιηγητής παίρνει μόνο το HTML της, στην ίδια θέση.
/**
 * @param href Πού πηγαίνει το κουμπί της εγγραφής. Προεπιλογή η εγγραφή με
 *   `?from=calculator` (lib/analytics/signupEntry.ts)· ο
 *   υπολογιστής που τυλίγει το `ToolCta` μπορεί να τη γράψει από πάνω με τα
 *   πεδία του (`ToolCtaHref`, app/ToolCtaLink.tsx).
 */
export function ToolCta({ title, body, href = withSignupEntry('/signup', 'calculator'), locale = 'el' }: { title: string; body: ReactNode; href?: string; locale?: Locale }) {
  const en = locale === 'en';
  return (
    <div className="po-noprint" style={{
      marginTop: 20, padding: 'clamp(16px, 4vw, 22px)', borderRadius: T.radius.card,
      border: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)',
      display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14,
    }}>
      <div style={{ flex: 1, minWidth: 240 }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.015em' }}>
          {title}
        </p>
        <p className="po-just" style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)' }}>{hy(<>
          {body}
        </>)}</p>
        <p style={{ margin: '8px 0 0', fontSize: 'var(--fs-base)', color: 'var(--text-tertiary)' }}>
          {trialLine(en)}
        </p>
      </div>
      <ToolCtaLink href={localHref(locale, href)} className="lp-cta lp-primary" style={{
        display: 'inline-flex', alignItems: 'center', height: T.h.lg, padding: '0 24px',
        borderRadius: T.radius.pill, fontSize: 14, fontWeight: 700,
        textDecoration: 'none', whiteSpace: 'nowrap',
      }}>
        {en ? signupCtaEn() : signupCta()}
      </ToolCtaLink>
    </div>
  );
}
