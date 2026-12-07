'use client';

import { useSyncExternalStore } from 'react';
import { PUB_MODE_KEY, pubModeOf, type PubMode } from '@/lib/core/pubMode';
import { THEME_COLOR } from '@/lib/core/themeColor';

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΙΑΚΟΠΤΗΣ ΦΩΤΕΙΝΟ / ΣΚΟΥΡΟ ΤΗΣ ΔΗΜΟΣΙΑΣ ΠΛΕΥΡΑΣ (06/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Το εικονίδιο ΔΕΝ το διαλέγει η React: τα δύο σχέδια αποδίδονται πάντα και το
// CSS δείχνει το σωστό από το `data-pub` του <html>, που το έχει ήδη γράψει το
// σενάριο πριν το paint. Ετσι το HTML του διακομιστή συμφωνεί με την οθόνη και
// δεν υπάρχει στιγμή με λάθος εικονίδιο. Η React διαβάζει το ίδιο χαρακτηριστικό
// (`useSyncExternalStore`) μόνο για το `aria-pressed`· έτσι οι δύο διακόπτες,
// κεφαλίδας και μενού, δεν διαφωνούν ποτέ.
//
// Τρεις θέσεις, όπως η γλώσσα: στην κεφαλίδα από τα 900, μέσα στο μενού ως τα
// 640 και στο υποσέλιδο σε κάθε πλάτος (globals.css, `.pub-theme`). Ανάμεσα
// στα 641 και 899 η κεφαλίδα δεν χωρά άλλο κουμπί: στα 768 έσπρωχνε τη σελίδα
// οκτώ εικονοστοιχεία δεξιά (e2e:hscroll).
// ═══════════════════════════════════════════════════════════════════════════

const apply = (m: PubMode) => {
  document.documentElement.setAttribute('data-pub', m);
  try { localStorage.setItem(PUB_MODE_KEY, m); } catch { /* κλειστή αποθήκη: ισχύει ως το κλείσιμο */ }
  for (const b of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) b.content = THEME_COLOR[m];
};

const read = (): PubMode => pubModeOf(document.documentElement.getAttribute('data-pub'));
const watch = (onChange: () => void) => {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pub'] });
  return () => mo.disconnect();
};

export default function PubThemeSwitch({ place, label = 'Σκούρο θέμα' }: {
  place: 'head' | 'list' | 'foot' | 'aside';
  /** Το όνομα του διακόπτη στη γλώσσα της σελίδας. */
  label?: string;
}) {
  const dark = useSyncExternalStore(watch, read, () => 'light' as PubMode) === 'dark';
  const flip = () => apply(read() === 'dark' ? 'light' : 'dark');
  return (
    <button type="button" onClick={flip} aria-pressed={dark} aria-label={label}
      className={`pub-theme pub-theme-${place}`}>
      <svg className="pub-theme-moon" aria-hidden="true" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
      <svg className="pub-theme-sun" aria-hidden="true" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round">
        <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      {(place === 'list' || place === 'foot') && <span className="pub-theme-word">{label}</span>}
    </button>
  );
}
