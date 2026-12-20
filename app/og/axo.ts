// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΞΟΝΟΜΕΤΡΙΚΟ ΤΗΣ ΑΡΧΙΚΗΣ, ΓΙΑ ΤΗΝ ΚΑΡΤΑ ΚΟΙΝΟΠΟΙΗΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Το κτίριο του hero (app/HomeAxoSvg.ts) έχει μόνο κλάσεις, που τις βάφει το
// CSS της σελίδας (.hc-axo, app/HomeStyles.tsx). Η μηχανή εικόνων δεν διαβάζει
// ούτε CSS ούτε `vector-effect`, οπότε εδώ κάθε κλάση γίνεται στυλ πάνω στο ίδιο
// το σχήμα. Οι κανόνες είναι οι ίδιοι με τη σελίδα, με την ίδια σειρά, ώστε η
// προεπισκόπηση του συνδέσμου να δείχνει ό,τι βλέπει όποιος τον ανοίγει.
//
// Το πάχος γραμμής στη σελίδα μετριέται σε εικονοστοιχεία οθόνης
// (non-scaling-stroke). Εδώ γίνεται μονάδα του σχεδίου, με την κλίμακα της
// εικόνας: ίδια λεπτή γραμμή σε όποιο μέγεθος μπει.
// ═══════════════════════════════════════════════════════════════════════════
import { AXO_BODY, AXO_VIEWBOX } from '../HomeAxoSvg';
import { OG_COLORS, mixHex } from '@/lib/core/ogColors';

type Props = { fill?: string; fillOpacity?: number; stroke?: string; sw?: number; so?: number };

const [, , VB_W, VB_H] = AXO_VIEWBOX.split(' ').map(Number);
export const AXO_RATIO = VB_W / VB_H;

/** Οι κανόνες του .hc-axo στο φωτεινό θέμα, με τη σειρά της σελίδας. */
function rules(): [string[], Props][] {
  const { text: ln, surface } = OG_COLORS;
  const t = surface;
  const f = mixHex(ln, 0.02, surface), s = mixHex(ln, 0.06, surface);
  const g = mixHex(ln, 0.08, surface), gs = mixHex(ln, 0.11, surface);
  return [
    [['tp'], { fill: t, stroke: ln, sw: 0.8, so: 0.78 }],
    [['fr'], { fill: f, stroke: ln, sw: 0.8, so: 0.78 }],
    [['sd'], { fill: s, stroke: ln, sw: 0.8, so: 0.78 }],
    [['slab', 'fr'], { sw: 0.9, so: 0.9 }],
    [['slab', 'sd'], { sw: 0.9, so: 0.9 }],
    [['base'], { so: 0.5 }],
    [['gl'], { fill: g, stroke: ln, sw: 0.55, so: 0.55 }],
    [['gl', 'sdg'], { fill: gs }],
    [['door'], { fill: g, stroke: ln, sw: 0.6, so: 0.7 }],
    [['sh'], { fill: f, stroke: ln, sw: 0.55, so: 0.55 }],
    [['hh'], { fill: 'none', stroke: ln, sw: 0.4, so: 0.32 }],
    [['h'], { fill: 'none', stroke: ln, sw: 0.5, so: 0.42 }],
    [['d'], { fill: 'none', stroke: ln, sw: 0.6, so: 0.5 }],
    [['e'], { fill: 'none', stroke: ln, sw: 0.85, so: 0.85 }],
    [['rl'], { fill: t, fillOpacity: 0.55, stroke: 'none' }],
    [['rl', 'rls'], { fill: s, fillOpacity: 0.55 }],
    [['nb'], { so: 0.38 }],
    [['nb', 'gl'], { fill: f }],
    [['core', 'fr'], { fill: g }],
    [['core', 'sd'], { fill: gs }],
    [['col', 'fr'], { fill: t }],
    [['col', 'sd'], { fill: s }],
    [['slat'], { sw: 0.5 }],
    [['slat', 'tp'], { fill: t }],
    [['panel'], { fill: s, stroke: ln, sw: 0.6, so: 0.7 }],
    [['tree'], { fill: t, fillOpacity: 0.85, stroke: ln, sw: 0.8, so: 0.7 }],
    [['shadow'], { stroke: 'none' }],
    [['hatchln'], { stroke: ln, so: 0.2, sw: 0.6 }],
  ];
}

/**
 * Το κτίριο ως εικόνα SVG (data URI), για πλάτος `widthPx` στην κάρτα.
 * Οι κανόνες εφαρμόζονται όπως στο CSS: πρώτα η ειδικότητα, μετά η σειρά.
 */
export function axoDataUri(widthPx: number): string {
  const unit = VB_W / widthPx;
  const list = rules().map((r, i) => ({ cls: r[0], p: r[1], i }))
    .sort((a, b) => a.cls.length - b.cls.length || a.i - b.i);
  const body = AXO_BODY.replace(/class="([^"]*)"/g, (_m, c: string) => {
    const have = new Set(c.split(/\s+/));
    const p: Props = {};
    for (const r of list) if (r.cls.every(k => have.has(k))) Object.assign(p, r.p);
    const a: string[] = ['stroke-linejoin="round"', 'stroke-linecap="round"'];
    if (p.fill) a.push(`fill="${p.fill}"`);
    if (p.fillOpacity !== undefined) a.push(`fill-opacity="${p.fillOpacity}"`);
    if (p.stroke) a.push(`stroke="${p.stroke}"`);
    if (p.sw !== undefined) a.push(`stroke-width="${(p.sw * unit).toFixed(4)}"`);
    if (p.so !== undefined) a.push(`stroke-opacity="${p.so}"`);
    return a.join(' ');
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${AXO_VIEWBOX}" width="${widthPx}" height="${Math.round(widthPx / AXO_RATIO)}">${body}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}
