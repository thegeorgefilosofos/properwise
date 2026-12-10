import Link from 'next/link';
import { BrandLogo } from '@/components/BrandMark';
import type { Locale } from '@/lib/i18n/locale';
import { localHref } from '@/lib/i18n/paths';
import { CHROME_EN } from '@/lib/i18n/en/chrome';
import { startFreeCta, signupCtaEn } from '@/lib/billing/trialOffer';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import LangSwitcher from './LangSwitcher';
import PubThemeSwitch from './PubThemeSwitch';
import PublicMenu from './PublicMenu';
import { publicMenuGroups } from './PublicChrome';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΕΦΑΛΙΔΑ ΤΗΣ ΑΡΧΙΚΗΣ, ΕΚΔΟΧΗ B (απόφαση ιδιοκτήτη, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η λέξη PROPERWISE αραιή και χωρίς το εικονίδιο, λεπτή γραμμή από κάτω,
// σύνδεσμοι 13 εικ. στο τρίτο γκρι, η «Σύνδεση» πιο αχνή και δεξιά ένα σκούρο
// κουμπί με ελαφρώς στρογγυλεμένες γωνίες, όχι μπλε: το μπλε μένει για το
// κουμπί του hero. Ένα συστατικό για το / και το /en· αλλάζει μόνο αυτό το
// αρχείο αν ξανασχεδιαστεί η μπάρα. Το στυλ ζει στο app/HomeStyles.tsx (.hn-*).
//
// Στο κινητό: η λέξη αριστερά, δεξιά το κουμπί και το μενού (app/PublicMenu.tsx),
// που κρατά τους συνδέσμους, τη γλώσσα και το θέμα. Το μενού εμφανίζεται εκεί
// όπου κρύβονται οι σύνδεσμοι κειμένου (≤960), ώστε κανένας να μη χάνεται.
// ═══════════════════════════════════════════════════════════════════════════
const arrow = <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

const COPY = {
  el: { how: 'Πώς δουλεύει', pricing: 'Τιμές', accountants: 'Για λογιστές', guides: 'Οδηγοί', login: 'Σύνδεση', start: 'Ξεκίνα', menu: 'Μενού', dark: undefined as string | undefined, home: 'Αρχική PROPERWISE', nav: 'Κύρια πλοήγηση' },
  en: { how: 'How it works', pricing: 'Pricing', accountants: 'For accountants', guides: 'Guides', login: 'Log in', start: 'Start', menu: CHROME_EN.menu, dark: CHROME_EN.dark, home: 'PROPERWISE home', nav: 'Main navigation' },
} as const;

export function HomeNav({ locale, loggedIn, dashboard, howId }: { locale: Locale; loggedIn: boolean; dashboard: string; howId: string }) {
  const en = locale === 'en';
  const t = COPY[locale];
  const href = (p: string) => (en ? localHref('en', p) : p);
  const links: [string, string][] = [
    [`#${howId}`, t.how],
    [href('/paketa'), t.pricing],
    [href('/logistes'), t.accountants],
    [href('/odigos'), t.guides],
  ];
  const cta = en ? signupCtaEn() : startFreeCta();
  return (
    <header className="hn">
      <nav className="hn-in" aria-label={t.nav}>
        <Link href={en ? '/en' : '/'} className="hn-word" aria-label={t.home}><BrandLogo variant="word" /></Link>
        <div className="hn-links">
          {links.map(([h, l]) => <Link key={h} href={h} className="hn-link">{l}</Link>)}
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
          <Link href={href(withSignupEntry('/signup', 'home'))} className="hn-btn">
            {/* Το σύντομο «Ξεκίνα» ως τα 1100 (.hn-cta-s, HomeStyles): στα 1024 το πλήρες περνούσε την ακμή. */}
            <span className="hn-cta-l">{cta}</span><span className="hn-cta-s">{t.start}</span>{arrow}
          </Link>
        </>)}
        <span className="hn-menu">
          <PublicMenu groups={publicMenuGroups(locale, loggedIn, links)} label={t.menu} themeLabel={t.dark} />
        </span>
      </nav>
    </header>
  );
}
