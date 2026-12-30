import Link from 'next/link';
import { BrandLogo } from '@/components/BrandMark';
import type { Locale } from '@/lib/i18n/locale';
import { localHref } from '@/lib/i18n/paths';
import { CHROME_EN } from '@/lib/i18n/en/chrome';
import { startFreeCta, signupCtaEn } from '@/lib/billing/trialOffer';
import { withSignupEntry, type SignupEntry } from '@/lib/analytics/signupEntry';
import LangSwitcher from './LangSwitcher';
import PubThemeSwitch from './PubThemeSwitch';
import PublicMenu from './PublicMenu';
import { publicMenuGroups } from './PublicChrome';
import { HOW_ID } from './homeAnchors';
import { TOOLS_HUB } from '@/lib/core/publicTools';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΕΦΑΛΙΔΑ ΤΗΣ ΑΡΧΙΚΗΣ, ΕΚΔΟΧΗ B (απόφαση ιδιοκτήτη, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η λέξη PROPERWISE αραιή με το μικρό σήμα, λεπτή γραμμή από κάτω, σύνδεσμοι
// 13 εικ. στο τρίτο γκρι, η «Σύνδεση» πιο αχνή και δεξιά ένα σκούρο κουμπί με
// ελαφρώς στρογγυλεμένες γωνίες, όχι μπλε: το μπλε μένει για το κουμπί του
// hero. Το στυλ ζει στο app/globals.css (.hn-*, «ΤΟ ΔΗΜΟΣΙΟ ΠΛΑΙΣΙΟ»).
//
// ΜΙΑ ΚΕΦΑΛΙΔΑ ΓΙΑ ΚΑΘΕ ΔΗΜΟΣΙΑ ΣΕΛΙΔΑ (10/12/2026). Την αποδίδουν η αρχική
// (/ και /en) και το `PublicHeader` (app/PublicChrome.tsx) σε οδηγούς,
// υπολογισμούς, νομικά, λογιστές και τιμές: ίδιοι σύνδεσμοι με την ίδια σειρά.
// Έξω από την αρχική το «Πώς δουλεύει» πάει στην ενότητά της. Η σύνδεση και η
// εγγραφή παίρνουν την `AuthNav` πιο κάτω: μόνο λέξη, γλώσσα και θέμα.
//
// Στο κινητό: η λέξη αριστερά, δεξιά το κουμπί και το μενού (app/PublicMenu.tsx),
// που κρατά τους συνδέσμους, τη γλώσσα και το θέμα. Το μενού εμφανίζεται εκεί
// όπου κρύβονται οι σύνδεσμοι κειμένου (≤960), ώστε κανένας να μη χάνεται.
// ═══════════════════════════════════════════════════════════════════════════
const arrow = <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

const COPY = {
  el: { how: 'Πώς δουλεύει', calcs: 'Υπολογισμοί', pricing: 'Τιμές', accountants: 'Για λογιστές', guides: 'Οδηγοί', login: 'Σύνδεση', start: 'Ξεκίνα', menu: 'Μενού', dark: undefined as string | undefined, home: 'Αρχική PROPERWISE', nav: 'Κύρια πλοήγηση' },
  // «Sign up», όχι «Start» (22/12/2026): ως τα 1100 το κουμπί δείχνει μόνο αυτή
  // τη λέξη και το Lighthouse έβγαζε το /en με SEO 92 για σύνδεσμο χωρίς
  // περιγραφή (link-text). Φυλάει το app/homeNav.test.ts.
  en: { how: 'How it works', calcs: 'Calculators', pricing: 'Pricing', accountants: 'For accountants', guides: 'Guides', login: 'Log in', start: 'Sign up', menu: CHROME_EN.menu, dark: CHROME_EN.dark, home: 'PROPERWISE home', nav: 'Main navigation' },
} as const;

/** Η σελίδα της κεφαλίδας που διαβάζει ο επισκέπτης: σημειώνεται με `aria-current`. */
export type NavCurrent = 'paketa' | 'logistes' | 'odigos' | 'ergaleia';

export function HomeNav({ locale, loggedIn = false, dashboard, home = false, current, entry = 'home', signup }: {
  locale: Locale;
  loggedIn?: boolean;
  /** Το λεκτικό του κουμπιού προς τον πίνακα, όταν υπάρχει συνεδρία. */
  dashboard?: string;
  /** Στην ίδια την αρχική το «Πώς δουλεύει» είναι άγκυρα της σελίδας. */
  home?: boolean;
  current?: NavCurrent;
  entry?: SignupEntry;
  /**
   * Άλλο κουμπί εγγραφής από το γενικό: η σελίδα των λογιστών ανοίγει τον
   * λογαριασμό γραφείου, όπως το κουμπί της σελίδας της (26/12/2026). Η
   * διεύθυνση γράφεται όπως είναι, χωρίς μετάφραση: η φόρμα του γραφείου
   * υπάρχει μόνο στα ελληνικά.
   */
  signup?: { href: string; label: string; short: string };
}) {
  const en = locale === 'en';
  const t = COPY[locale];
  const href = (p: string) => (en ? localHref('en', p) : p);
  const how = home ? `#${HOW_ID[locale]}` : `${en ? '/en' : '/'}#${HOW_ID[locale]}`;
  // ΟΙ ΥΠΟΛΟΓΙΣΜΟΙ ΣΤΗΝ ΚΕΦΑΛΙΔΑ (26/12/2026). Είναι ο πρώτος λόγος που φτάνει
  // κάποιος εδώ από την αναζήτηση και στον υπολογιστή δεν είχαν σύνδεσμο: μόνο
  // η τελευταία ενότητα της αρχικής και το υποσέλιδο οδηγούσαν σε αυτούς.
  const links: [string, string, NavCurrent?][] = [
    [how, t.how],
    [href(TOOLS_HUB.href), t.calcs, 'ergaleia'],
    [href('/odigos'), t.guides, 'odigos'],
    [href('/paketa'), t.pricing, 'paketa'],
    [href('/logistes'), t.accountants, 'logistes'],
  ];
  // Ένα λεκτικό σε κάθε σελίδα, «Ξεκίνα χωρίς συνδρομή», από την ίδια πηγή
  // (lib/billing/trialOffer.ts): χωρίς «δωρεάν», όπως ζητούν οι κανόνες των σελίδων.
  const cta = en ? signupCtaEn() : startFreeCta();
  return (
    <header className="hn">
      <nav className="hn-in" aria-label={t.nav}>
        <Link href={en ? '/en' : '/'} className="hn-word" aria-label={t.home}><BrandLogo variant="word" /></Link>
        <div className="hn-links">
          {links.map(([h, l, k]) => <Link key={h} href={h} className="hn-link" aria-current={k && k === current ? 'page' : undefined}>{l}</Link>)}
        </div>
        <span className="hn-grow" />
        {/* Η ΓΛΩΣΣΑ ΚΑΙ ΤΟ ΘΕΜΑ (app/LangSwitcher.tsx, app/PubThemeSwitch.tsx), ήσυχα, όπως οι σύνδεσμοι. */}
        <LangSwitcher place="head" />
        <PubThemeSwitch place="head" label={t.dark} />
        {loggedIn ? (
          // Ο ΠΙΝΑΚΑΣ ΕΙΝΑΙ ΕΛΛΗΝΙΚΟΣ: πλήρης πλοήγηση (σκέτο <a>), ώστε η ρίζα να ξαναγράψει το `<html lang>`.
          <a href="/dashboard" className="hn-btn">{dashboard}{arrow}</a>
        ) : (<>
          <Link href={href('/login')} className="hn-link hn-login">{t.login}</Link>
          <Link href={signup ? signup.href : href(withSignupEntry('/signup', entry))} className="hn-btn">
            {/* Το σύντομο «Ξεκίνα» ως τα 1100 (.hn-cta-s, HomeStyles): στα 1024 το πλήρες περνούσε την ακμή. */}
            <span className="hn-cta-l">{signup ? signup.label : cta}</span><span className="hn-cta-s">{signup ? signup.short : t.start}</span>{arrow}
          </Link>
        </>)}
        <span className="hn-menu">
          <PublicMenu current={current} groups={publicMenuGroups(locale, loggedIn, links.filter(([, , k]) => k !== 'ergaleia').map(([h, l]) => [h, l] as const))} label={t.menu} themeLabel={t.dark} />
        </span>
      </nav>
    </header>
  );
}

/**
 * Η ΚΕΦΑΛΙΔΑ ΤΗΣ ΣΥΝΔΕΣΗΣ, ΤΗΣ ΕΓΓΡΑΦΗΣ ΚΑΙ ΤΗΣ ΕΠΑΝΑΦΟΡΑΣ. Ίδια λέξη, ίδιο
 * ύψος και ίδια γραμμή με της αρχικής, χωρίς συνδέσμους και κουμπί: όποιος
 * βρίσκεται σε φόρμα κωδικού δεν χρειάζεται δρόμους έξω από αυτήν. Η γλώσσα
 * και το θέμα μένουν ορατά και στο κινητό (`bar`, `aside`), αφού εδώ δεν
 * υπάρχει μενού να τα κρατήσει.
 */
export function AuthNav({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  return (
    <header className="hn">
      <nav className="hn-in" aria-label={t.nav}>
        <Link href={locale === 'en' ? '/en' : '/'} className="hn-word" aria-label={t.home}><BrandLogo variant="word" /></Link>
        <span className="hn-grow" />
        {/* Χωρίς διακόπτη θέματος (10/12/2026): η φόρμα δεν χρειάζεται δεύτερη απόφαση. */}
        <LangSwitcher place="bar" />
      </nav>
    </header>
  );
}
