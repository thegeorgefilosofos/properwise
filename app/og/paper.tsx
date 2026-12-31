// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΧΑΡΤΙ ΚΑΘΕ ΚΑΡΤΑΣ ΚΟΙΝΟΠΟΙΗΣΗΣ (31/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η αρχική είχε φωτεινό χαρτί σχεδίου και οι υπόλοιπες κάρτες σκούρο ναυτικό:
// ο σύνδεσμος ενός υπολογιστή έμοιαζε με άλλη εταιρεία. Εδώ ζουν μία φορά το
// πλέγμα, τα δύο κτίρια, το σήμα και το κεντρικό τετράγωνο (x 285–915) που
// κρατά η συμπαγής μικρογραφία του WhatsApp· τα φορούν και τα δύο σχέδια
// (homeFrame.tsx, frame.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';
import { BRAND_PATHS, BRAND_VIEWBOX } from '@/components/BrandMark';
import { PRODUCT_NAME, SHARE_IMAGE, SITE } from '@/lib/core/site';
import { OG_LIGHT as c } from '@/lib/core/ogColors';
import { axoSvg, AXO_RATIO } from './axo';

/** Το ασφαλές περιθώριο κάθε κειμένου. */
const M = 56;
/** Το κεντρικό τετράγωνο (x 285–915): ό,τι κρατά η συμπαγής μικρογραφία του WhatsApp. */
const SQ = 630;
/** Το πλάτος που επιτρέπεται στο κείμενο μέσα στο τετράγωνο. */
export const TEXT_W = 560;
/** Το κελί του χαρτιού σχεδίου (το --grid-cell του hero είναι 24 στη σελίδα). */
const CELL = 30;

/** Οι γραμμές του χαρτιού σχεδίου, ως ένα μονοπάτι. */
function gridPath(w: number, h: number): string {
  const d: string[] = [];
  for (let x = CELL; x < w; x += CELL) d.push(`M${x} 0V${h}`);
  for (let y = CELL; y < h; y += CELL) d.push(`M0 ${y}H${w}`);
  return d.join('');
}

/** Χαρτί, κτίρια στα πλάγια, σήμα πάνω και διεύθυνση κάτω· το περιεχόμενο στη μέση. */
export function paper(content: ReactNode, path = '') {
  const { width: W, height: H } = SHARE_IMAGE;
  // Τα δύο κτίρια, ίδιο σχέδιο και καθρέφτης, έξω από το κεντρικό τετράγωνο.
  const drawW = 400;
  const drawH = Math.round(drawW / AXO_RATIO);
  const svg = axoSvg({ ink: c.ink, surface: c.surface, width: drawW, weight: 1.5 });
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  const side = (W - SQ) / 2;
  // Η πιο μακριά διεύθυνση (62 χαρακτήρες) μένει κι αυτή μέσα στα 560 px.
  const address = SITE.replace(/^https?:\/\//, '').replace(/\/$/, '') + path;
  const building = (left: boolean) => (
    <div style={{
      position: 'absolute', bottom: -24, [left ? 'left' : 'right']: side - drawW + 6, width: drawW, height: drawH, display: 'flex', opacity: 0.45,
      ...(left ? { transform: 'scaleX(-1)' } : {}),
      backgroundImage: `url(${src})`, backgroundSize: `${drawW}px ${drawH}px`, backgroundRepeat: 'no-repeat',
    }} />
  );
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', fontFamily: 'Inter', color: c.ink, backgroundColor: c.paper }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d={gridPath(W, H)} stroke={c.ink} strokeOpacity={0.04} strokeWidth={1} />
      </svg>
      {building(true)}
      {building(false)}

      <div style={{
        position: 'absolute', left: side, top: 0, width: SQ, height: H, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'space-between', padding: `${M}px 0 ${M}px`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <svg aria-hidden="true" width={30} height={30} viewBox={BRAND_VIEWBOX} fill={c.ink} fillRule="nonzero">
            {BRAND_PATHS.shape.map((d: string) => <path key={d} d={d} />)}
          </svg>
          <div style={{ display: 'flex', fontSize: 22, fontWeight: 700, letterSpacing: '0.2em' }}>{PRODUCT_NAME}</div>
        </div>
        {content}
        <div style={{ display: 'flex', fontSize: address.length > 54 ? 18 : 20, fontWeight: 500, color: c.faint }}>{address}</div>
      </div>
    </div>
  );
}
