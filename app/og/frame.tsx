// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΡΤΑ ΚΟΙΝΟΠΟΙΗΣΗΣ, ΜΙΑ ΦΟΡΑ ΓΙΑ ΚΑΘΕ ΣΕΛΙΔΑ
// ─────────────────────────────────────────────────────────────────────────
// Ηταν λεπτό λευκό κείμενο πάνω σε σκέτο ναυτικό: ίδια κάρτα για αρχική,
// υπολογιστές και οδηγούς, που σε Viber, LinkedIn και Facebook διαβαζόταν ως
// γενική. Τρία πράγματα έλειπαν και μπαίνουν εδώ, για όλες μαζί:
//
// 1. Η ΓΡΑΜΜΑΤΟΣΕΙΡΑ ΤΗΣ ΜΑΡΚΑΣ. Η ενσωματωμένη του ImageResponse δεν έχει το
//    πεζό «ω» χωρίς τόνο («ΔΩρεάν») και ζωγραφίζει λεπτά. Εδώ φορτώνεται η
//    Inter σε τρία πάχη, στατικά αντίτυπα (app/og/fonts) της μεταβλητής που
//    σερβίρει το site: το Satori δεν διαβάζει woff2 ούτε άξονα βάρους. Τα
//    έβγαλε το fontTools (varLib.instancer) από τα public/fonts/inter-*.woff2.
// 2. Η ΠΑΛΕΤΑ ΤΟΥ SITE, ΑΠΟ ΤΗΝ ΠΗΓΗ ΤΗΣ. Το Satori δεν ξέρει μεταβλητές CSS,
//    οπότε οι τιμές είναι τα tokens του app/globals.css, κυριολεκτικά στο
//    lib/core/ogColors.ts· το ogColors.test.ts τα κρατά ίδια με την πηγή.
// 3. ΠΕΡΙΕΧΟΜΕΝΟ ΤΗΣ ΣΕΛΙΔΑΣ. Ετικέτες με ό,τι κάνει τη σελίδα αυτή που είναι
//    (η κλίμακα του νόμου, τι ρωτά ο υπολογιστής, πότε ενημερώθηκε ο οδηγός)
//    και η διεύθυνσή της. Ποσά αποτελέσματος δεν γράφονται: η πλατφόρμα
//    κρατά την εικόνα εβδομάδες και ένα ποσό θα έμενε πίσω από τη σελίδα.
//
// 4. ΦΩΤΕΙΝΗ, ΟΠΩΣ Η ΑΡΧΙΚΗ (20/12/2026). Η κάρτα έμενε στο σκούρο ναυτικό ενώ
//    το site ανοίγει φωτεινό, με χαρτί σχεδίου και αξονομετρικό κτίριο. Η
//    προεπισκόπηση έλεγε άλλη μάρκα από τη σελίδα που άνοιγε. Τώρα η αρχική
//    δείχνει ό,τι το hero (ετικέτα, τίτλος, υπότιτλος, κουμπί, κτίριο) και οι
//    υπόλοιπες σελίδες το ίδιο χαρτί με τα δικά τους γεγονότα.
//
// Τα αρχεία διαβάζονται μέσα στη συνάρτηση και όχι στη φόρτωση του module: οι
// εικόνες φτιάχνονται στο χτίσιμο (force-static) και δεν χρειάζεται να
// πληρώνει τίποτα όποιος απλώς εισάγει τη μονάδα.
// ═══════════════════════════════════════════════════════════════════════════
import { ImageResponse } from 'next/og';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BRAND_PATHS, BRAND_VIEWBOX, BRAND_MARK_INK } from '@/components/BrandMark';
import { PRODUCT_NAME, SHARE_IMAGE, SITE } from '@/lib/core/site';
// Το `textTransform: uppercase` κρατά τον τόνο («ΟΔΗΓΌΣ»)· το grUpper τον βγάζει.
import { grUpper } from '@/lib/core/format';
import { T } from '@/components/tokens';
import { OG_COLORS, mixHex } from '@/lib/core/ogColors';
import { axoDataUri, AXO_RATIO } from './axo';
import { glue } from '../glue';

const SIZE = { width: SHARE_IMAGE.width, height: SHARE_IMAGE.height };

type Weight = 500 | 700 | 800;
type Font = { name: string; data: Buffer; weight: Weight; style: 'normal' };

let loaded: Font[] | null = null;

function fonts(): Font[] {
  if (loaded) return loaded;
  const root = process.cwd();
  // ΕΝΑ ΑΡΧΕΙΟ ΑΝΑ ΠΑΧΟΣ, ΜΕ ΕΛΛΗΝΙΚΑ ΚΑΙ ΛΑΤΙΝΙΚΑ ΜΑΖΙ. Με δύο αρχεία ανά πάχος
  // το Satori έβρισκε το ελληνικό γλύφο στο πρώτο ελληνικό αρχείο που φόρτωσε,
  // όποιο κι αν ήταν το ζητούμενο πάχος: ο τίτλος έβγαινε λεπτός και μόνο τα
  // λατινικά και τα ψηφία του έντονα. Τα δύο υποσύνολα της Inter ενώθηκαν με το
  // fontTools (merge) σε κάθε πάχος.
  loaded = ([500, 700, 800] as Weight[]).map(weight => ({
    name: 'Inter', weight, style: 'normal' as const,
    data: readFileSync(join(root, `app/og/fonts/inter-${weight}.ttf`)),
  }));
  return loaded;
}

export type OgFrame = {
  /** Η μικρή ετικέτα πάνω από τον τίτλο: «Υπολογιστής», «Οδηγός». */
  kicker?: string;
  title: string;
  /** Συνέχεια του τίτλου σε δεύτερη γραμμή (η αρχική). */
  accent?: string;
  /** Ο υπότιτλος της σελίδας, όπως τον γράφει η ίδια (η αρχική). */
  lede?: string;
  /** Το κουμπί της σελίδας, με τις λέξεις της (η αρχική). */
  cta?: string;
  /** Σύντομα γεγονότα της σελίδας, ως τέσσερα. */
  chips?: readonly string[];
  /** Η διαδρομή της σελίδας, για τη γραμμή της διεύθυνσης. */
  path?: string;
  /** Το αξονομετρικό κτίριο του hero στα δεξιά (η αρχική). */
  art?: 'axo';
};

const mark = (size: number, fill: string) => (
  <svg aria-hidden="true" width={size} height={size} viewBox={BRAND_VIEWBOX} fill={fill} fillRule="nonzero">
    {BRAND_PATHS.shape.map((d: string) => <path key={d} d={d} />)}
  </svg>
);

// Το χαρτί σχεδίου του hero: πλέγμα 24 εικ. που σβήνει με μάσκα γύρω από το
// κτίριο (.hc-paper, app/HomeStyles.tsx). Ως SVG, γιατί η μηχανή εικόνων δεν
// κάνει μάσκα σε επαναλαμβανόμενο φόντο.
const GRID = 24;
function paper(line: string, [cx, cy]: [number, number]): string {
  const { width: w, height: h } = SIZE;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">`
    + `<defs><pattern id="g" width="${GRID}" height="${GRID}" patternUnits="userSpaceOnUse">`
    + `<path d="M${GRID} 0H0V${GRID}" fill="none" stroke="${line}" stroke-width="1"/></pattern>`
    + `<radialGradient id="f" cx="${cx}" cy="${cy}" r="0.62" gradientTransform="translate(${cx} ${cy}) scale(0.62 1) translate(${-cx} ${-cy})">`
    + `<stop offset="0.3" stop-color="${OG_COLORS.surface}"/><stop offset="1" stop-color="${OG_COLORS.surface}" stop-opacity="0"/></radialGradient>`
    + `<mask id="m"><rect width="${w}" height="${h}" fill="url(#f)"/></mask></defs>`
    + `<rect width="${w}" height="${h}" fill="url(#g)" mask="url(#m)"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

export function ogFrame({ kicker, title, accent, lede, cta, chips = [], path = '', art }: OgFrame) {
  const c = OG_COLORS;
  const host = SITE.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const grid = mixHex(c.text, 0.11, c.base);
  const withArt = art === 'axo';
  const locale = path === '/en' || path.startsWith('/en/') ? 'en' : 'el';
  const long = title.length + (accent?.length ?? 0) > 52;
  // Το κτίριο: ύψος σχεδόν όλης της κάρτας, ξεχειλώνει δεξιά όπως στο hero.
  const axoW = 640;
  const axoH = Math.round(axoW / AXO_RATIO);
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', position: 'relative', display: 'flex',
          fontFamily: 'Inter', color: c.text, backgroundColor: c.base,
        }}
      >
        <img alt="" src={paper(grid, withArt ? [0.8, 0.52] : [0.96, 0.4])} width={SIZE.width} height={SIZE.height}
          style={{ position: 'absolute', left: 0, top: 0 }} />

        {withArt ? (
          <img alt="" src={axoDataUri(axoW)} width={axoW} height={axoH}
            style={{ position: 'absolute', right: -84, top: (SIZE.height - axoH) / 2 + 22 }} />
        ) : (
          <div style={{ position: 'absolute', right: -60, bottom: -80, display: 'flex', opacity: 0.05 }}>
            {mark(520, c.text)}
          </div>
        )}

        <div style={{
          position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          width: withArt ? 700 : '100%', height: '100%', padding: '56px 0 52px 72px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {mark(34, BRAND_MARK_INK)}
            <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: '0.18em', color: c.text }}>{PRODUCT_NAME}</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', paddingRight: withArt ? 0 : 72 }}>
            {kicker && (
              <div style={{ display: 'flex', fontSize: 17, fontWeight: 700, letterSpacing: '0.16em', color: c.faint, marginBottom: 24 }}>
                {grUpper(kicker)}
              </div>
            )}
            <div style={{
              display: 'flex', flexDirection: 'column',
              fontSize: withArt ? 58 : long ? 58 : 66, fontWeight: 700, lineHeight: 1.04, letterSpacing: '-0.045em',
              maxWidth: withArt ? 660 : 960,
            }}>
              {/* Οι γραμμές πέφτουν στο νόημα, όπως στη σελίδα (app/glue.ts, balance). */}
              <div style={{ display: 'flex', whiteSpace: withArt ? 'nowrap' : 'normal', textWrap: 'balance' }}>{glue(title, locale)}</div>
              {accent && <div style={{ display: 'flex', whiteSpace: 'nowrap' }}>{accent}</div>}
            </div>
            {lede && (
              <div style={{ display: 'flex', marginTop: 24, fontSize: 23, lineHeight: 1.45, color: c.muted, maxWidth: 540 }}>
                {glue(lede, locale)}
              </div>
            )}
            {chips.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: T.sp.md, marginTop: 32 }}>
                {chips.slice(0, 4).map(t => (
                  <div key={t} style={{
                    display: 'flex', padding: '10px 20px', borderRadius: T.radius.pill,
                    backgroundColor: c.surface, border: `1px solid ${c.border}`,
                    color: c.muted, fontSize: 23, fontWeight: 500,
                  }}>{t}</div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            {cta && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '15px 28px', borderRadius: T.radius.pill,
                backgroundColor: c.accent, color: c.surface, fontSize: 22, fontWeight: 700,
              }}>
                {cta}
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={c.surface} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: T.sp.md, color: c.faint, fontSize: 22, fontWeight: 500 }}>
              {!cta && <div style={{ display: 'flex', width: 28, height: 3, borderRadius: T.radius.hair, backgroundColor: c.accent }} />}
              {host}{path}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...SIZE, fonts: fonts() },
  );
}
