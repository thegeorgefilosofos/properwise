// ═══════════════════════════════════════════════════════════════════════════
// /akinito-apo-to-exoteriko: ΑΚΙΝΗΤΟ ΣΤΗΝ ΕΛΛΑΔΑ ΑΠΟ ΤΟ ΕΞΩΤΕΡΙΚΟ (20/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η ελληνική εκδοχή του κόμβου, για τον ομογενή που ψάχνει στα ελληνικά. Όλο
// το περιεχόμενο ζει στο AbroadHub.tsx, κοινό με την αγγλική.
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΗΣ ΣΥΝΑΡΤΗΣΗ, όπως το /sygkrisi-excel-myaade: το next.config.ts
// την ξαναγράφει στο `ABROAD_INTERNAL` του διανομέα του /en.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import { publicMetadata } from '../publicMetadata';
import { shareImage } from '../og/share';
import { AbroadHub, COPY, abroadUrl } from './AbroadHub';

export const metadata: Metadata = publicMetadata({
  title: COPY.el.title, description: COPY.el.desc, url: abroadUrl('el'), image: shareImage('akinito-apo-to-exoteriko'),
});

export default function Page() {
  return <AbroadHub locale="el" />;
}
