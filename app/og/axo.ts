// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΞΟΝΟΜΕΤΡΙΚΟ ΤΟΥ HERO, ΓΙΑ ΤΗΝ ΚΑΡΤΑ ΚΟΙΝΟΠΟΙΗΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Το ίδιο σχέδιο με την αρχική (app/HomeAxoSvg.ts), όχι αντίγραφο: το
// scripts/render-hero-axo.mjs γράφει και τα δύο αρχεία. Στη σελίδα το βάφουν κλάσεις με
// μεταβλητές CSS (.hc-axo, app/HomeStyles.tsx)· ο Resvg του next/og δεν ξέρει
// ούτε μεταβλητές ούτε color-mix ούτε `vector-effect`. Εδώ κάθε κλάση γίνεται
// χαρακτηριστικά SVG με τους ίδιους κανόνες και την ίδια σειρά προτεραιότητας,
// και το πάχος της γραμμής μετριέται σε εικονοστοιχεία της κάρτας.
// ═══════════════════════════════════════════════════════════════════════════
import { brotliDecompressSync } from 'node:zlib';
import { AXO_PACKED, AXO_PACKED_VIEWBOX as AXO_VIEWBOX } from './axoPacked';

// Το σχέδιο φτάνει συμπιεσμένο (app/og/axoPacked.ts, ~7 KB αντί για 32 KB στη
// συνάρτηση) και ανοίγει μία φορά, την ώρα που ζωγραφίζεται η κάρτα.
let body: string | null = null;
const axoBody = () => (body ??= brotliDecompressSync(Buffer.from(AXO_PACKED, 'base64')).toString('utf8'));

type Props = { fill?: string; fillOpacity?: number; stroke?: string; sw?: number; so?: number };
type Surface = 't' | 'f' | 's' | 'g' | 'gs' | 'none';

// Οι κανόνες του .hc-axo, με τη σειρά τους. Η επιφάνεια είναι όνομα (t, f, s,
// g, gs, όπως τα --ax-*), το πάχος σε px οθόνης (non-scaling-stroke).
const RULES: { sel: string[]; fill?: Surface; fillOpacity?: number; line?: boolean; noLine?: boolean; sw?: number; so?: number }[] = [
  { sel: ['tp'], fill: 't', line: true, sw: 0.8, so: 0.78 },
  { sel: ['fr'], fill: 'f', line: true, sw: 0.8, so: 0.78 },
  { sel: ['sd'], fill: 's', line: true, sw: 0.8, so: 0.78 },
  { sel: ['slab', 'fr'], sw: 0.9, so: 0.9 },
  { sel: ['slab', 'sd'], sw: 0.9, so: 0.9 },
  { sel: ['base'], so: 0.5 },
  { sel: ['gl'], fill: 'g', line: true, sw: 0.55, so: 0.55 },
  { sel: ['gl', 'sdg'], fill: 'gs' },
  { sel: ['door'], fill: 'g', line: true, sw: 0.6, so: 0.7 },
  { sel: ['sh'], fill: 'f', line: true, sw: 0.55, so: 0.55 },
  { sel: ['hh'], fill: 'none', line: true, sw: 0.4, so: 0.32 },
  { sel: ['h'], fill: 'none', line: true, sw: 0.5, so: 0.42 },
  { sel: ['d'], fill: 'none', line: true, sw: 0.6, so: 0.5 },
  { sel: ['e'], fill: 'none', line: true, sw: 0.85, so: 0.85 },
  { sel: ['rl'], fill: 't', fillOpacity: 0.55, noLine: true },
  { sel: ['rl', 'rls'], fill: 's', fillOpacity: 0.55 },
  { sel: ['nb'], so: 0.38 },
  { sel: ['nb', 'gl'], fill: 'f' },
  { sel: ['core', 'fr'], fill: 'g' },
  { sel: ['core', 'sd'], fill: 'gs' },
  { sel: ['col', 'fr'], fill: 't' },
  { sel: ['col', 'sd'], fill: 's' },
  { sel: ['slat'], sw: 0.5 },
  { sel: ['slat', 'tp'], fill: 't' },
  { sel: ['panel'], fill: 's', line: true, sw: 0.6, so: 0.7 },
  { sel: ['tree'], fill: 't', fillOpacity: 0.85, line: true, sw: 0.8, so: 0.7 },
  { sel: ['shadow'], noLine: true },
  { sel: ['hatchln'], line: true, so: 0.2, sw: 0.6 },
];
// Ο καταρράκτης: πρώτα η εξειδίκευση (πλήθος κλάσεων), μετά η σειρά.
const CASCADE = RULES.map((r, i) => ({ ...r, i })).sort((a, b) => a.sel.length - b.sel.length || a.i - b.i);

const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Το `color-mix(in srgb, a p%, b)` του φύλλου στυλ. */
export function mix(a: string, p: number, b: string): string {
  const [x, y] = [hex(a), hex(b)];
  return '#' + x.map((v, i) => Math.round(v * p + y[i] * (1 - p)).toString(16).padStart(2, '0')).join('');
}

/** Το σχέδιο ως αυτόνομο SVG σε φωτεινό χαρτί, για πλάτος `width` px. */
export function axoSvg({ ink, surface, width, weight = 1 }: { ink: string; surface: string; width: number; weight?: number }): string {
  // Οι επιφάνειες του φωτεινού θέματος (HomeStyles.tsx: --ax-t, --ax-f, …).
  const S: Record<Exclude<Surface, 'none'>, string> = {
    t: surface, f: mix(ink, 0.02, surface), s: mix(ink, 0.06, surface), g: mix(ink, 0.08, surface), gs: mix(ink, 0.11, surface),
  };
  const [, , vbW] = AXO_VIEWBOX.split(' ').map(Number);
  const px = vbW / width; // μονάδες σχεδίου ανά εικονοστοιχείο
  const attrs = (cls: string): string => {
    const set = new Set(cls.split(/\s+/));
    const p: Props = {};
    for (const r of CASCADE) {
      if (!r.sel.every(c => set.has(c))) continue;
      if (r.fill) { p.fill = r.fill === 'none' ? 'none' : S[r.fill]; p.fillOpacity = r.fillOpacity; }
      if (r.line) p.stroke = ink;
      if (r.noLine) p.stroke = 'none';
      if (r.sw !== undefined) p.sw = r.sw;
      if (r.so !== undefined) p.so = r.so;
    }
    const out: string[] = [];
    if (p.fill) out.push(`fill="${p.fill}"`);
    if (p.fillOpacity !== undefined) out.push(`fill-opacity="${p.fillOpacity}"`);
    if (p.stroke) out.push(`stroke="${p.stroke}"`);
    if (p.stroke && p.stroke !== 'none') {
      out.push(`stroke-width="${+((p.sw ?? 1) * weight * px).toFixed(4)}"`, `stroke-linejoin="round"`, `stroke-linecap="round"`);
      if (p.so !== undefined) out.push(`stroke-opacity="${p.so}"`);
    }
    return out.join(' ');
  };
  const drawn = axoBody().replace(/class="([^"]+)"/g, (_, c: string) => attrs(c));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${AXO_VIEWBOX}">${drawn}</svg>`;
}

/** Ο λόγος πλάτους προς ύψος του σχεδίου. */
export const AXO_RATIO = (() => { const [, , w, h] = AXO_VIEWBOX.split(' ').map(Number); return w / h; })();
