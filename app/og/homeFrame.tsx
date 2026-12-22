// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΡΤΑ ΚΟΙΝΟΠΟΙΗΣΗΣ ΤΗΣ ΑΡΧΙΚΗΣ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η κάρτα του properwise.gr έδειχνε το πρώτο σχέδιο: ναυτικό φόντο, μισός
// τίτλος στο μπλε και τέσσερις γενικές ετικέτες. Τώρα φορά τη γλώσσα του hero:
// φωτεινό χαρτί σχεδίου, ο τίτλος ολόκληρος στο μελάνι, το αξονομετρικό
// κτίριο (app/og/axo.ts) και ένα αποδεικτικό ποσό από τον κώδικα: ο ΕΝΦΙΑ του
// παραδείγματος του ζωντανού υπολογισμού (lib/tools/homeDemo.ts).
//
// ΟΛΑ ΣΤΟ ΚΕΝΤΡΙΚΟ ΤΕΤΡΑΓΩΝΟ (απόφαση ιδιοκτήτη, 22/12/2026). Η συμπαγής
// προεπισκόπηση του WhatsApp κόβει το κέντρο της εικόνας σε τετράγωνο
// (x 285–915) και το δείχνει στα ~100 px. Η πρώτη εκδοχή, αριστερά στοιχισμένη
// όπως το hero, έχανε εκεί την αρχή του τίτλου. Σήμα, τίτλος, ποσό και
// διεύθυνση μένουν κεντραρισμένα μέσα σε 560 px· τα κτίρια ζουν στα πλάγια
// περιθώρια, ήσυχα· το τετράγωνο δεν τα χρειάζεται. Κανένα κουμπί: στη
// συνομιλία ο ίδιος ο σύνδεσμος είναι η ενέργεια· το μπλε δεν μπαίνει.
// ═══════════════════════════════════════════════════════════════════════════
import { ImageResponse } from 'next/og';
import { BRAND_PATHS, BRAND_VIEWBOX } from '@/components/BrandMark';
import { HOME_HERO, PRODUCT_NAME, SITE } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { OG_LIGHT } from '@/lib/core/ogColors';
import { homeDemo, HOME_DEMO_SPEC } from '@/lib/tools/homeDemo';
import { ENFIA_LAW, HOME_DEMO_WORDS, nb } from '../homeDemoWords';
import { T } from '@/components/tokens';
import { assets, SIZE } from './frame';
import { axoSvg, AXO_RATIO } from './axo';

const c = OG_LIGHT;
/** Το ασφαλές περιθώριο κάθε κειμένου. */
const M = 56;
/** Το κεντρικό τετράγωνο (x 285–915): ό,τι κρατά η συμπαγής μικρογραφία του WhatsApp. */
const SQ = 630;
/** Το πλάτος που επιτρέπεται στο κείμενο μέσα στο τετράγωνο. */
const TEXT_W = 560;
/** Το κελί του χαρτιού σχεδίου (το --grid-cell του hero είναι 24 στη σελίδα). */
const CELL = 30;

/** Το αποδεικτικό ποσό: ο ΕΝΦΙΑ του παραδείγματος, με τη συνάρτηση και τα πεδία της αρχικής. */
export type HomeProof = { year: number; enfia: number | null };
export const homeProof = (year: number): HomeProof => ({ year, enfia: homeDemo({ ...HOME_DEMO_SPEC }, year).enfia });

/** Οι λέξεις της κάρτας, από τις ίδιες πηγές με την κάρτα της αρχικής (app/homeDemoWords.ts). */
export function homeWords(locale: 'el' | 'en', proof: HomeProof) {
  const words = HOME_DEMO_WORDS[locale];
  const { fe, fn } = fmtFor(locale);
  return {
    lines: HOME_HERO[locale].h1,
    label: words.enfia(proof.year),
    amount: proof.enfia === null ? '' : fe(proof.enfia),
    // Μία σύντομη γραμμή: ότι είναι παράδειγμα, τα τετραγωνικά του και ο νόμος.
    source: `${words.example} ${fn(Number(HOME_DEMO_SPEC.tm), 0)}\u00A0${words.fields.tm[1]} · ${nb(ENFIA_LAW[locale])}`,
  };
}

/** Οι γραμμές του χαρτιού σχεδίου, ως ένα μονοπάτι. */
function gridPath(w: number, h: number): string {
  const d: string[] = [];
  for (let x = CELL; x < w; x += CELL) d.push(`M${x} 0V${h}`);
  for (let y = CELL; y < h; y += CELL) d.push(`M0 ${y}H${w}`);
  return d.join('');
}

export function ogHome(locale: 'el' | 'en', proof: HomeProof) {
  const { fonts } = assets();
  const w = homeWords(locale, proof);
  const { width: W, height: H } = SIZE;
  // Τα δύο κτίρια, ίδιο σχέδιο και καθρέφτης, έξω από το κεντρικό τετράγωνο.
  const drawW = 400;
  const drawH = Math.round(drawW / AXO_RATIO);
  const svg = axoSvg({ ink: c.ink, surface: c.surface, width: drawW, weight: 1.5 });
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  const side = (W - SQ) / 2;
  const building = (left: boolean) => (
    <div style={{
      position: 'absolute', bottom: -24, [left ? 'left' : 'right']: side - drawW + 6, width: drawW, height: drawH, display: 'flex', opacity: 0.45,
      ...(left ? { transform: 'scaleX(-1)' } : {}),
      backgroundImage: `url(${src})`, backgroundSize: `${drawW}px ${drawH}px`, backgroundRepeat: 'no-repeat',
    }} />
  );
  const a = (hex: string, alpha: string) => `${hex}${alpha}`;

  return new ImageResponse(
    (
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

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: TEXT_W }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 52, fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.04em', textAlign: 'center', whiteSpace: 'nowrap' }}>
              {w.lines.map(l => <div key={l} style={{ display: 'flex' }}>{l}</div>)}
            </div>

            <div style={{
              display: 'flex', alignItems: 'center', gap: 20, marginTop: 40, padding: '16px 28px',
              backgroundColor: c.surface, border: `1px solid ${c.border}`, borderRadius: T.radius.card,
              boxShadow: `0 1px 2px ${a(c.ink, '0f')}, 0 10px 28px ${a(c.ink, '12')}`,
            }}>
              <div style={{ display: 'flex', fontSize: 26, fontWeight: 700, color: c.muted }}>{w.label}</div>
              <div style={{ display: 'flex', paddingLeft: 20, borderLeft: `1px solid ${c.border}`, fontSize: 40, fontWeight: 700, letterSpacing: '-0.03em' }}>{w.amount}</div>
            </div>
            <div style={{ display: 'flex', marginTop: 14, fontSize: 19, fontWeight: 500, color: c.faint }}>{w.source}</div>
          </div>

          <div style={{ display: 'flex', fontSize: 20, fontWeight: 500, color: c.faint }}>{SITE.replace(/^https?:\/\//, '').replace(/\/$/, '')}</div>
        </div>
      </div>
    ),
    { ...SIZE, fonts },
  );
}
