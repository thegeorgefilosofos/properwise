'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΟΨΗ ΤΗΣ ΠΡΩΤΗΣ ΟΘΟΝΗΣ (01/01/2027, ζήτημα ιδιοκτήτη: «τα 2 τρίτα είναι άδεια»)
// ─────────────────────────────────────────────────────────────────────────
// Γραμμική όψη ελληνικού δρόμου, όπως τη σχεδιάζει ένα αρχιτεκτονικό γραφείο πάνω στο
// πλέγμα: μονοκατοικία, πολυκατοικία, οικόπεδο. Ένα μόνο σημείο έχει χρώμα, το ακίνητο
// του χρήστη. Το είδος που διάλεξε αλλάζει ποιο φωτίζεται και η διεύθυνση που γράφει
// μπαίνει στην ετικέτα του σχεδίου. Διάκοσμος: ο αναγνώστης οθόνης την προσπερνά.
// ═══════════════════════════════════════════════════════════════════════════
import type { PropertyType } from '@/lib/property/types';

type Spot = 'flat' | 'shop' | 'house' | 'land';
const SPOT: Partial<Record<PropertyType, Spot>> = { house: 'house', maisonette: 'house', villa: 'house', shop: 'shop', warehouse: 'shop', parking: 'shop', storage: 'shop', land: 'land' };
/** Από πού φεύγει η γραμμή της ετικέτας για κάθε σημείο. */
const PIN: Record<Spot, [number, number]> = { flat: [262, 196], shop: [250, 352], house: [45, 300], land: [345, 340] };

// Σταθερές διαδρομές: ζωγραφιά, όχι γράφημα. Κανένα σημείο δεν βγαίνει από δεδομένα.
const FLOORS = [276, 224, 172, 120];
const repeat = (n: number, step: number, d: string, x0 = 0) => Array.from({ length: n }, (_, i) => `M${x0 + i * step} ${d}`).join('');
const RAIL = repeat(15, 6, '33v17', 4) + 'M0 33h92';
const ROOF_RAIL = repeat(34, 6, '106v14', 96) + 'M95 106h200';
const HATCH = repeat(74, 16, '399l7-8', -390);

/** Ένας όροφος του διαμερίσματος: μπαλκονόπορτα, παράθυρο, πλάκα, κάγκελα. */
function Unit({ x, y, on, awning }: { x: number; y: number; on?: boolean; awning?: boolean }) {
  return (
    <g className="e9f-u" transform={`translate(${x} ${y})`} data-on={on ? 'true' : undefined}>
      <path className="e9f-g" d="M12 12h30v38H12zM56 14h22v18H56z" />
      <path className="e9f-l" d="M27 12v38M67 14v18" />
      {awning && <path className="e9f-a" d="M6 6h42l5 13H1z" />}
      <path className="e9f-r" d={RAIL} />
      <path className="e9f-s" d="M-4 50H96v3.5H-4z" />
    </g>
  );
}

export default function E9Facade({ type, address }: { type: PropertyType; address: string }) {
  const spot: Spot = SPOT[type] ?? 'flat';
  const text = address.trim();
  const label = text.length > 28 ? `${text.slice(0, 27).trimEnd()}…` : text;
  const [px, py] = PIN[spot];
  const w = Math.max(72, label.length * 7.4 + 26);
  const lx = Math.min(Math.max(px, 12 + w / 2), 378 - w / 2);
  return (
    <div className="e9o-art" aria-hidden>
      <svg viewBox="0 0 390 404" preserveAspectRatio="xMidYMax meet" fill="none" strokeLinejoin="round" strokeLinecap="round">
        {/* Η γειτονιά, έξω από το κάδρο του κινητού: φαίνεται όταν η ζώνη είναι πλατιά. */}
        <g className="e9f-far">
          <path d="M-150 390V214h96V390M-168 390V262h18M-136 236h20v24h-20zM-94 236h20v24h-20zM-136 284h20v24h-20zM-94 284h20v24h-20zM-136 332h20v24h-20zM-94 332h20v24h-20z" />
          <path d="M414 390V190h104V390M518 250h40V390M430 212h22v26h-22zM478 212h22v26h-22zM430 262h22v26h-22zM478 262h22v26h-22zM430 312h22v26h-22zM478 312h22v26h-22z" />
        </g>

        {/* Μονοκατοικία με αέτωμα. */}
        <g className="e9f-house" data-on={spot === 'house' ? 'true' : undefined}>
          <path className="e9f-w" d="M10 390V286h70V390z" />
          <path className="e9f-w" d="M4 286 45 258l41 28z" />
          <path className="e9f-l" d="M10 338h70" />
          <path className="e9f-g" d="M20 300h14v26H20zM56 300h14v26H56zM20 350h14v22H20zM52 350h18v40H52z" />
          <path className="e9f-l" d="M27 300v26M63 300v26M27 350v22M61 350v40" />
          <circle className="e9f-l" cx="45" cy="275" r="4" />
        </g>

        {/* Πολυκατοικία: πιλοτή με κατάστημα, τέσσερις όροφοι, ρετιρέ, δώμα. */}
        <g>
          <path className="e9f-w" d="M176 72V50h34v22" />
          <path className="e9f-l" d="M232 72V58M254 72V58M228 58l24-9 6 4-24 9z" />
          <path className="e9f-w" d="M122 120V72h146v48" />
          <path className="e9f-g" d="M138 84h30v36h-30zM182 84h30v36h-30zM226 84h28v36h-28z" />
          <path className="e9f-l" d="M153 84v36M197 84v36M240 84v36M114 72h162" />
          <path className="e9f-r" d={ROOF_RAIL} />
          <path className="e9f-w" d="M95 390V120h200V390" />
          {FLOORS.map((y, i) => (
            <g key={y}>
              <Unit x={101} y={y} awning={i === 0 || i === 3} />
              <Unit x={197} y={y} on={i === 2 && spot === 'flat'} awning={i === 1 || i === 2} />
            </g>
          ))}
          <path className="e9f-g" d="M140 342h32v48h-32z" />
          <path className="e9f-l" d="M156 342v48M132 336h48M112 350h12v14h-12z" />
          <g className="e9f-shop" data-on={spot === 'shop' ? 'true' : undefined}>
            <path className="e9f-a" d="M202 336h82l5 12h-92z" />
            <path className="e9f-g" d="M206 352h48v32h-48zM260 352h20v38h-20z" />
          </g>
        </g>

        {/* Οικόπεδο με ελιά, όριο διακεκομμένο. */}
        <g className="e9f-land" data-on={spot === 'land' ? 'true' : undefined}>
          <path className="e9f-plot" d="M308 390v-26h74v26z" />
          <path className="e9f-l" d="M344 390c2-14-4-20 0-34M345 366c6-5 9-8 11-14" />
          <path className="e9f-tree" d="M330 352c-11 1-15-13-5-18-3-12 13-18 19-9 9-7 21 1 17 11 9 5 4 18-7 16-7 5-17 5-24 0z" />
        </g>

        <path className="e9f-ground" d="M-400 390H790" />
        <path className="e9f-hatch" d={HATCH} />

        {label && (
          <g className="e9f-tag" key={spot}>
            <g transform={`translate(${px} ${py})`}>
              <path d="M0 0V-1" transform={`scale(1 ${py - 22})`} />
              <circle r="3.5" />
            </g>
            <g className="e9f-tag-b" style={{ transformOrigin: `${lx}px 28px` }}>
              <rect x={lx - w / 2} y="0" width={w} height="28" rx="8" />
              <text x={lx} y="18.5" textAnchor="middle">{label}</text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

const INK = 'color-mix(in srgb,var(--text-primary) 62%,var(--bg-base))';
const THIN = 'color-mix(in srgb,var(--text-primary) 30%,var(--bg-base))';
const GLASS = 'color-mix(in srgb,var(--text-primary) 5%,var(--bg-surface))';
export const E9_FACADE_CSS = `
.e9o-art{position:relative;container-type:size;min-width:0;overflow:hidden}
.e9o-art>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.e9o-art path,.e9o-art circle,.e9o-art rect{vector-effect:non-scaling-stroke}
.e9f-w{fill:var(--bg-surface);stroke:${INK};stroke-width:1.5}
.e9f-l{stroke:${THIN};stroke-width:1}
.e9f-r{stroke:${THIN};stroke-width:1}
.e9f-g{fill:${GLASS};stroke:${THIN};stroke-width:1}
.e9f-s{fill:var(--bg-surface);stroke:${INK};stroke-width:1}
.e9f-a{fill:var(--bg-elevated);stroke:${THIN};stroke-width:1}
.e9f-far path{stroke:color-mix(in srgb,var(--text-primary) 14%,var(--bg-base));stroke-width:1}
.e9f-plot{stroke:${THIN};stroke-width:1;stroke-dasharray:4 4}
.e9f-tree{fill:var(--bg-surface);stroke:${INK};stroke-width:1.25}
.e9f-ground{stroke:${INK};stroke-width:1.5}
.e9f-hatch{stroke:${THIN};stroke-width:1}
.e9o-art .e9f-g,.e9o-art .e9f-a,.e9o-art .e9f-l,.e9o-art .e9f-r,.e9o-art .e9f-tree,.e9o-art .e9f-plot{transition:fill 320ms cubic-bezier(.2,.8,.2,1),stroke 320ms cubic-bezier(.2,.8,.2,1)}
[data-on="true"]>.e9f-g{fill:color-mix(in srgb,var(--accent) 24%,var(--bg-surface));stroke:var(--accent)}
[data-on="true"]>.e9f-a{fill:var(--accent);stroke:var(--accent)}
[data-on="true"]>.e9f-l,[data-on="true"]>.e9f-r{stroke:var(--accent)}
[data-on="true"]>.e9f-tree{fill:color-mix(in srgb,var(--accent) 20%,var(--bg-surface));stroke:var(--accent)}
[data-on="true"]>.e9f-plot{fill:color-mix(in srgb,var(--accent) 10%,var(--bg-surface));stroke:var(--accent)}
.e9f-tag path{stroke:var(--accent);stroke-width:1.25}
.e9f-tag circle{fill:var(--accent);stroke:var(--bg-surface);stroke-width:1.5}
.e9f-tag rect{fill:var(--accent)}
.e9f-tag text{fill:var(--accent-text);font-size:13px;font-weight:600;letter-spacing:-.01em}
.e9f-u{animation:e9f-in 420ms cubic-bezier(.2,.8,.2,1) both}
.e9f-tag{animation:e9f-in 240ms cubic-bezier(.2,.8,.2,1) both}
/* Σε χαμηλή ζώνη το σχέδιο μικραίνει· η ετικέτα μένει αναγνώσιμη. */
@container (max-height:280px){.e9o-art>svg{top:20px;height:calc(100% - 20px)}.e9f-tag-b{transform:scale(1.9)}}
@keyframes e9f-in{from{opacity:0}to{opacity:1}}
`;
