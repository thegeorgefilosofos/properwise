'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ <html lang> ΑΠΟ ΤΗ ΔΙΑΔΡΟΜΗ, ΓΡΑΜΜΕΝΟ ΚΑΙ ΣΤΟ ΠΡΟΑΠΟΔΟΜΕΝΟ HTML
// ─────────────────────────────────────────────────────────────────────────
// Η ρίζα έπαιρνε τη γλώσσα από κεφαλίδα του αιτήματος (proxy.ts), άρα καμία
// σελίδα δεν μπορούσε να προαποδοθεί. Ενα component διακομιστή δεν ξέρει τη
// διαδρομή του· ένα component πελάτη την ξέρει και στο χτίσιμο
// (`usePathname`), οπότε το `/en/pricing` βγαίνει με `lang="en"` μέσα στο
// στατικό αρχείο, χωρίς σενάριο. Και στην πλοήγηση χωρίς φόρτωση η ιδιότητα
// ακολουθεί πλέον τη σελίδα· πριν έμενε όπως ήταν στην πρώτη φόρτωση.
//
// ΟΙ ΣΕΛΙΔΕΣ ΠΟΥ ΠΑΙΡΝΟΥΝ ΓΛΩΣΣΑ ΑΠΟ ΤΟΝ ΑΝΘΡΩΠΟ (ο πίνακας, ο χώρος του
// λογιστή, οι σελίδες παραλήπτη: lib/i18n/locale.ts) κρατούν τη διεύθυνσή
// τους, άρα η διαδρομή δεν λέει τη γλώσσα τους. Αποδίδονται πάντα ανά αίτημα·
// το δικό τους layout γράφει τη γλώσσα του αιτήματος με το `DocLang`
// (components/DocLang.tsx) πριν ενυδατωθεί οτιδήποτε. Εδώ, στον περιηγητή,
// κρατάμε ό,τι έγραψε εκείνο: η React δεν αγγίζει ιδιότητα που δεν αλλάζει.
// ═══════════════════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';
import { usePagePath } from '@/lib/i18n/usePagePath';
import { isAppPath, isRecipientPath, localeOfPath, type Locale } from '@/lib/i18n/locale';

/** Σελίδα που η γλώσσα της δεν βγαίνει από τη διαδρομή. */
const speaksPersonLocale = (path: string): boolean => isAppPath(path) || isRecipientPath(path);

function docLocale(path: string): Locale {
  if (typeof document !== 'undefined' && speaksPersonLocale(path)) {
    return document.documentElement.lang === 'en' ? 'en' : 'el';
  }
  return localeOfPath(path);
}

export default function HtmlRoot({ children }: { children: ReactNode }) {
  const path = usePagePath();
  return (
    <html lang={docLocale(path)} data-mode="light" suppressHydrationWarning>
      {children}
    </html>
  );
}

/** Το ελληνικό υποσύνολο του Inter προφορτώνεται μόνο σε σελίδα που δεν είναι αγγλική από τη διαδρομή της. */
export function GreekFontPreload() {
  const path = usePagePath();
  if (localeOfPath(path) !== 'el') return null;
  return <link rel="preload" href="/fonts/inter-greek.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />;
}
