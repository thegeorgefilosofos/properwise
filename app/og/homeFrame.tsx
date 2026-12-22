// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΡΤΑ ΚΟΙΝΟΠΟΙΗΣΗΣ ΤΗΣ ΑΡΧΙΚΗΣ, ΣΤΗ ΓΛΩΣΣΑ ΤΟΥ HERO (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η κάρτα του properwise.gr έδειχνε το πρώτο σχέδιο: ναυτικό φόντο, μισός
// τίτλος στο μπλε και τέσσερις γενικές ετικέτες. Το hero είναι πια μελάνι σε
// φωτεινό χαρτί σχεδίου, ο τίτλος ολόκληρος στο μελάνι, ένα αξονομετρικό
// κτίριο και ένα κουμπί, το μόνο μπλε της σελίδας. Η κάρτα κάνει το ίδιο:
//
//   · ΤΟ ΙΔΙΟ ΣΧΕΔΙΟ, από τα μονοπάτια του hero (app/og/axo.ts).
//   · Ο ΙΔΙΟΣ ΤΙΤΛΟΣ, στις δύο γραμμές του (HOME_HERO, lib/core/site.ts).
//   · ΕΝΑ ΑΠΟΔΕΙΚΤΙΚΟ ΠΟΣΟ ΑΝΤΙ ΓΙΑ ΕΤΙΚΕΤΕΣ: ο ΕΝΦΙΑ του παραδείγματος του
//     ζωντανού υπολογισμού με τη γραμμή της πηγής του, όπως στην κάρτα της
//     αρχικής (app/HomeDemo.tsx). Ποσό και πηγή από τον κώδικα.
//   · ΤΟ ΜΠΛΕ ΜΟΝΟ ΣΤΟ ΚΟΥΜΠΙ, με τις λέξεις του κουμπιού του hero.
//
// ΦΩΤΕΙΝΟ ΧΑΡΤΙ ΚΑΙ ΣΤΗ ΜΙΚΡΟΓΡΑΦΙΑ. Μέσα στη σκούρη συνομιλία του WhatsApp ή
// του iMessage το φωτεινό ορθογώνιο ξεχωρίζει· το σκούρο χανόταν στο φόντο. Οι
// γραμμές του σχεδίου είναι πιο παχιές από της σελίδας, ώστε να μένουν ορατές
// όταν η εικόνα μικραίνει στα 400 px.
//
// ΑΣΦΑΛΗ ΠΕΡΙΘΩΡΙΑ. Κείμενο και κουμπί μένουν μέσα σε 64 px από κάθε άκρη·
// μόνο το σχέδιο βγαίνει, όπως στο hero, από τη δεξιά και την κάτω πλευρά.
// ═══════════════════════════════════════════════════════════════════════════
import { ImageResponse } from 'next/og';
import { BRAND_PATHS, BRAND_VIEWBOX } from '@/components/BrandMark';
import { HOME_HERO, PRODUCT_NAME, SITE } from '@/lib/core/site';
import { fmtFor } from '@/lib/core/format';
import { OG_LIGHT } from '@/lib/core/ogColors';
import { ENFIA_FLOOR_SHORT } from '@/lib/billing/enfiaFloors';
import { enfiaAgeChoices } from '@/lib/billing/enfia';
import { ENFIA_FLOOR_SHORT_EN, enfiaAgeChoicesEn } from '@/lib/i18n/en/tools/enfia';
import { SPEC as ENFIA_SPEC } from '@/lib/tools/enfiaSpec';
import { homeDemo, HOME_DEMO_SPEC } from '@/lib/tools/homeDemo';
import { HOME_DEMO_WORDS } from '../homeDemoWords';
import { startFreeCta, signupCtaEn } from '@/lib/billing/trialOffer';
import { T } from '@/components/tokens';
import { assets, SIZE } from './frame';
import { axoSvg, AXO_RATIO } from './axo';

const c = OG_LIGHT;
/** Το ασφαλές περιθώριο κάθε κειμένου. */
const M = 64;
/** Το κελί του χαρτιού σχεδίου (το --grid-cell του hero είναι 24 στη σελίδα). */
const CELL = 30;

/** Το αποδεικτικό ποσό: ο ΕΝΦΙΑ του παραδείγματος, με τη συνάρτηση και τα πεδία της αρχικής. */
export type HomeProof = { year: number; enfia: number | null };
export const homeProof = (year: number): HomeProof => ({ year, enfia: homeDemo({ ...HOME_DEMO_SPEC }, year).enfia });

/** Οι λέξεις της κάρτας, από τα ίδια σημεία με την κάρτα της αρχικής (app/HomeLanding.tsx). */
export function homeWords(locale: 'el' | 'en', proof: HomeProof) {
  const en = locale === 'en';
  const words = HOME_DEMO_WORDS[locale];
  const { fe, fn } = fmtFor(locale);
  const floorKey = ENFIA_SPEC.orofos as keyof typeof ENFIA_FLOOR_SHORT;
  const age = (en ? enfiaAgeChoicesEn(proof.year) : enfiaAgeChoices(proof.year)).find(a => a.key === ENFIA_SPEC.palaiotita)?.label ?? '';
  const [tmUnit, zoniUnit] = [words.fields.tm[1], words.fields.zoni[1]];
  return {
    lines: HOME_HERO[locale].h1,
    label: words.enfia(proof.year),
    amount: proof.enfia === null ? '' : fe(proof.enfia),
    // Τα δύο πεδία του παραδείγματος, όπως τα δείχνει η κάρτα της αρχικής.
    inputs: `${fn(Number(HOME_DEMO_SPEC.tm), 0)} ${tmUnit} · ${fn(Number(HOME_DEMO_SPEC.zoni), 0)} ${zoniUnit}`,
    source: words.enfiaSrc(en ? ENFIA_FLOOR_SHORT_EN[floorKey] : ENFIA_FLOOR_SHORT[floorKey], age),
    example: words.example,
    // Οι λέξεις του κουμπιού του hero, από την ίδια πηγή με το app/homeCopy.ts.
    cta: en ? signupCtaEn() : startFreeCta(),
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
  // Το σχέδιο δεξιά, λίγο έξω από την άκρη όπως στο hero. Η αριστερή του
  // πτέρυγα αρχίζει μετά την πρώτη γραμμή του τίτλου.
  const drawW = 560;
  const drawH = Math.round(drawW / AXO_RATIO);
  const svg = axoSvg({ ink: c.ink, surface: c.surface, width: drawW, weight: 1.7 });
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  const a = (hex: string, alpha: string) => `${hex}${alpha}`;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', fontFamily: 'Inter', color: c.ink, backgroundColor: c.paper }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={gridPath(W, H)} stroke={c.ink} strokeOpacity={0.045} strokeWidth={1} />
        </svg>

        <div style={{
          position: 'absolute', right: -30, top: (H - drawH) / 2 + 10, width: drawW, height: drawH, display: 'flex',
          backgroundImage: `url(${src})`, backgroundSize: `${drawW}px ${drawH}px`, backgroundRepeat: 'no-repeat',
        }} />

        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: `${M}px ${M + 8}px ${M}px`, width: '100%', height: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <svg aria-hidden="true" width={26} height={26} viewBox={BRAND_VIEWBOX} fill={c.ink} fillRule="nonzero">
              {BRAND_PATHS.shape.map((d: string) => <path key={d} d={d} />)}
            </svg>
            <div style={{ display: 'flex', fontSize: 19, fontWeight: 700, letterSpacing: '0.2em' }}>{PRODUCT_NAME}</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', flexDirection: 'column', fontSize: 62, fontWeight: 700, lineHeight: 1.06, letterSpacing: '-0.045em' }}>
              {w.lines.map(l => <div key={l} style={{ display: 'flex' }}>{l}</div>)}
            </div>

            <div style={{
              display: 'flex', flexDirection: 'column', marginTop: 36, width: 440, padding: '20px 24px 20px',
              backgroundColor: c.surface, border: `1px solid ${c.border}`, borderRadius: T.radius.card,
              boxShadow: `0 1px 2px ${a(c.ink, '0f')}, 0 12px 32px ${a(c.ink, '14')}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', fontSize: 16, fontWeight: 500, color: c.faint }}>{w.inputs}</div>
                <div style={{ display: 'flex', padding: '4px 10px', borderRadius: T.radius.chip, backgroundColor: c.paper, color: c.muted, fontSize: 14, fontWeight: 500 }}>{w.example}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', fontSize: 22, fontWeight: 700, letterSpacing: '-0.01em' }}>{w.label}</div>
                <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, letterSpacing: '-0.03em' }}>{w.amount}</div>
              </div>
              <div style={{ display: 'flex', marginTop: 6, fontSize: 17, fontWeight: 500, color: c.faint }}>{w.source}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '14px 26px', borderRadius: T.radius.pill,
              backgroundColor: c.accent, color: c.onAccent, fontSize: 22, fontWeight: 700, letterSpacing: '-0.01em',
            }}>
              {w.cta}
              <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={c.onAccent} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </div>
            <div style={{ display: 'flex', fontSize: 20, fontWeight: 500, color: c.faint }}>{SITE.replace(/^https?:\/\//, '').replace(/\/$/, '')}</div>
          </div>
        </div>
      </div>
    ),
    { ...SIZE, fonts },
  );
}
