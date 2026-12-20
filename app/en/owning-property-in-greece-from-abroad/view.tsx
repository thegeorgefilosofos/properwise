// ═══════════════════════════════════════════════════════════════════════════
// /en/owning-property-in-greece-from-abroad (20/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο αγγλικός κόμβος για ιδιοκτήτες που ζουν εκτός Ελλάδας. Το περιεχόμενο ζει
// στο app/akinito-apo-to-exoteriko/AbroadHub.tsx, κοινό με την ελληνική.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { AbroadHub, COPY, abroadUrl } from '../../akinito-apo-to-exoteriko/AbroadHub';

export const metadata: Metadata = publicMetadata({
  title: COPY.en.title, description: COPY.en.desc, url: abroadUrl('en'), image: shareImage('en-owning-property-in-greece-from-abroad'),
});

export default function Page() {
  return <AbroadHub locale="en" />;
}
