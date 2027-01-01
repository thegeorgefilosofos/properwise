// Σελίδα «χωρίς σύνδεση» — ό,τι βλέπει ο χρήστης όταν ο service worker δεν
// μπορεί να φέρει τη σελίδα. Στατική, χωρίς δεδομένα, χωρίς αιτήματα δικτύου.
// Στόχος: να μη μοιάζει με σφάλμα του app αλλά με ήρεμη ενημέρωση και να
// δώσει τη μία χρήσιμη κίνηση (δοκίμασε ξανά).

import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { noindexPage } from '@/lib/seo/noindex';
import { requestLocale } from '@/lib/i18n/serverLocale';
import { OFFLINE_EN } from '@/lib/i18n/en/recipients';
import LangSwitcher from '../LangSwitcher';

// ΤΟ ΟΝΟΜΑ ΤΟ ΒΑΖΕΙ ΤΟ ΠΡΟΤΥΠΟ, ΟΧΙ Η ΣΕΛΙΔΑ. Το app/layout.tsx ορίζει
// «template: '%s · PROPERWISE'», οπότε γράφοντας το όνομα και εδώ η καρτέλα
// του περιηγητή έλεγε «Χωρίς σύνδεση · PROPERWISE · PROPERWISE».
// Εκτός ευρετηρίου: σελίδα του service worker, όχι περιεχόμενο. Χωρίς αυτό
// ήταν ευρετηριάσιμη με canonical την αρχική.
// ΚΑΙ ΣΤΑ ΑΓΓΛΙΚΑ, ΣΤΗΝ ΙΔΙΑ ΔΙΕΥΘΥΝΣΗ (lib/i18n/locale.ts, isRecipientPath).
export async function generateMetadata(): Promise<Metadata> {
  return (await requestLocale()) === 'en'
    ? noindexPage(OFFLINE_EN.metaTitle, OFFLINE_EN.metaDescription)
    : noindexPage('Χωρίς σύνδεση', 'Δεν υπάρχει σύνδεση στο διαδίκτυο. Δοκίμασε ξανά όταν επανέλθει.');
}

export default async function OfflinePage() {
  const en = (await requestLocale()) === 'en';
  return (
    <div style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, position: 'relative' }}>
      <div style={{ position: 'absolute', top: 'max(12px, env(safe-area-inset-top, 0px))', right: 12 }}>
        <LangSwitcher place="bar" here={en ? 'en' : 'el'} />
      </div>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', margin: '0 0 10px' }}>{en ? OFFLINE_EN.title : 'Δεν υπάρχει σύνδεση'}</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7, margin: '0 0 22px' }}>
          {en ? OFFLINE_EN.body : 'Η συσκευή σου δεν βλέπει το δίκτυο αυτή τη στιγμή. Τα δεδομένα είναι ασφαλή· μόλις επανέλθει η σύνδεση, όλα εμφανίζονται κανονικά.'}
        </p>
        <a href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: T.h.lg, padding: '0 22px', borderRadius: T.radius.pill, background: 'var(--accent)', color: 'var(--accent-text)', textDecoration: 'none', fontSize: 14, fontWeight: 700 }}>
          {en ? OFFLINE_EN.retry : 'Δοκίμασε ξανά'}
        </a>
      </div>
    </div>
  );
}
