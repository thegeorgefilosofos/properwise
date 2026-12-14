import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { LANDING_EN } from '@/lib/i18n/en/landing';
import { publicMetadata } from '../publicMetadata';
import { shareImage } from '../og/share';
import HomeLanding from '../HomeLanding';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΡΧΙΚΗ ΣΤΑ ΑΓΓΛΙΚΑ (αρχική C, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΙΔΙΟ COMPONENT ΜΕ ΤΗΝ ΕΛΛΗΝΙΚΗ (app/HomeLanding.tsx), απόφαση ιδιοκτήτη: το
// /en είναι οπτικά ίδιο με το /, με τις ίδιες ενότητες στην ίδια σειρά, το ίδιο
// σχέδιο και το ίδιο πάνελ. Αλλάζουν μόνο οι λέξεις (app/homeCopy.ts). Δεν
// υπάρχει πια χωριστή αγγλική σήμανση που να αποκλίνει σιωπηλά.
//
// Εδώ ζουν μόνο τα μεταδεδομένα: ο τίτλος και η περιγραφή για την αναζήτηση
// (lib/i18n/en/landing.ts) και η εικόνα κοινοποίησης.
// ═══════════════════════════════════════════════════════════════════════════

const PATH = '/en';

export const metadata: Metadata = publicMetadata({
  title: `${LANDING_EN.title} · PROPERWISE`,
  description: LANDING_EN.description,
  url: siteUrl(PATH),
  image: shareImage('en-home'),
});

export default function LandingEn() {
  return <HomeLanding locale="en" description={LANDING_EN.description} pageName={LANDING_EN.title} />;
}
