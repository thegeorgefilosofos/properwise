'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΟΨΗ ΤΗΣ ΠΡΩΤΗΣ ΟΘΟΝΗΣ (01/01/2027, ζήτημα ιδιοκτήτη: «τα 2 τρίτα είναι άδεια»)
// ─────────────────────────────────────────────────────────────────────────
// Γραμμική όψη ελληνικού δρόμου, όπως τη σχεδιάζει ένα αρχιτεκτονικό γραφείο πάνω στο
// πλέγμα: μονοκατοικία, πολυκατοικία, οικόπεδο. Ένα μόνο σημείο έχει χρώμα, το ακίνητο
// του χρήστη. Το είδος αλλάζει ποιο κτίσμα φωτίζεται, ο όροφος ποιο επίπεδο (κάθε
// επιλογή του lib/property/floors.ts έχει το δικό της· το υπόγειο σε τομή) και η
// διεύθυνση γράφεται στην ετικέτα. Διάκοσμος: ο αναγνώστης οθόνης την προσπερνά.
//
// ΤΑ ΠΑΧΗ ΕΙΝΑΙ ΤΟΥ ΣΧΕΔΙΟΥ: περίγραμμα 1,5, πλάκες και κουφώματα 1, κάγκελα 0,75.
// Η σκιά κάτω από κάθε πλάκα δίνει βάθος χωρίς χρώμα. Σε μικρή ζώνη τα κάγκελα και οι
// ρίγες κρύβονται: σε κλίμακα 1 προς 3 γίνονται μουντζούρα.
// ═══════════════════════════════════════════════════════════════════════════
import type { PropertyType } from '@/lib/property/types';

type Spot = 'flat' | 'shop' | 'house' | 'land' | 'under';
const SPOT: Partial<Record<PropertyType, Spot>> = { house: 'house', maisonette: 'house', villa: 'house', shop: 'shop', warehouse: 'shop', parking: 'under', storage: 'under', land: 'land' };
/** Έχει όροφο που αξίζει να ρωτηθεί; Διαμέρισμα, στούντιο, γραφείο. */
export const hasFloor = (t: PropertyType): boolean => !SPOT[t];

// Σταθερές διαδρομές: ζωγραφιά, όχι γράφημα. Κανένα σημείο δεν βγαίνει από δεδομένα.
const repeat = (n: number, step: number, d: string, x0 = 0) => Array.from({ length: n }, (_, i) => `M${x0 + i * step} ${d}`).join('');
const RAIL = repeat(17, 3.75, '20v11', -5);
const ROOF_RAIL = repeat(50, 4, '133v11', 97);
const TOP_RAIL = repeat(39, 4, '104v10', 119);
const HOUSE_RAIL = repeat(9, 3.5, '350v8', 31);
const TILES = repeat(11, 7, '304v20', 12);
const EARTH = repeat(50, 24, '399l5-5', -396) + repeat(50, 24, '401l7-7', -391) + repeat(50, 24, '403l9-9', -386);

/** Το πάνω μέρος κάθε ορόφου, από τον 1ο ως τον 6ο. */
const TOPS = [309, 276, 243, 210, 177, 144];
/** Θέση στο FLOORS: ποιο σημείο δείχνει η ετικέτα (x, y). Από το 5 ως το 10 οι όροφοι 1 ως 6. */
const LOW: [number, number][] = [[150, 407], [150, 400], [134, 374], [134, 374], [134, 352]];
const DEFAULT_FLOOR = 7;
const PIN: Record<Exclude<Spot, 'flat'>, [number, number]> = { shop: [262, 374], house: [45, 340], land: [351, 360], under: [150, 407] };
const pinOf = (spot: Spot, floor: number): [number, number] =>
  spot !== 'flat' ? PIN[spot] : LOW[floor] ?? (floor === 12 ? [204, 101] : floor === 11 ? [238, 130] : [264, TOPS[floor - 5] + 19]);

/** Ένα διαμέρισμα: μπαλκονόπορτα με μπαλκόνι που βγαίνει από την όψη, παράθυρο με ποδιά. */
function Unit({ on, awning, plant }: { on: boolean; awning?: boolean; plant?: boolean }) {
  return (
    <g className="e9f-u" data-on={on ? 'true' : undefined}>
      <path className="e9f-g" d="M14 8h33v23H14zM64 10h22v14H64z" />
      <path className="e9f-sh" d="M14 8h33v4H14zM64 10h22v3H64z" />
      <path className="e9f-l" d="M25 8v23M36 8v23M75 10v14M61.5 25.5h27" />
      {awning && <path className="e9f-a" d="M11 5h39l5 10H6z" />}
      {awning && <path className="e9f-f e9f-aw" d="M18.8 5l-3 10M26.6 5l-1.1 10M34.4 5l1.1 10M42.2 5l3 10" />}
      {plant && <path className="e9f-p" d="M49 20c-3-1-2-5 1-5 0-4 5-4 5 0 3 0 4 4 1 5z" />}
      <path className="e9f-f e9f-rail" d={RAIL} />
      <path className="e9f-r" d="M-5 20h60" />
      <path className="e9f-s" d="M-6.5 31H56.5v2.5H-6.5z" />
      <path className="e9f-sh" d="M0 33.5h56.5l-3 3.5H0z" />
    </g>
  );
}

export default function E9Facade({ type, address, floor = -1, floorText = '' }: { type: PropertyType; address: string; /** Θέση στο FLOORS, -1 όσο δεν ξέρουμε. */ floor?: number; floorText?: string }) {
  const spot: Spot = SPOT[type] ?? 'flat';
  const known = spot === 'flat' && floor >= 0;
  const at = known ? floor : DEFAULT_FLOOR;
  const lit = (n: number) => spot === 'flat' && at === n ? 'true' : undefined;
  const under = spot === 'under' || (spot === 'flat' && at < 2);

  const text = address.trim();
  const room = known && floorText ? 26 - floorText.length : 28;
  const street = known && floorText ? text.split(',')[0].trim() : text;
  const short = street.length > room ? `${street.slice(0, room - 1).trimEnd()}…` : street;
  const label = text && known && floorText ? `${short}, ${floorText}` : short;

  const [px, py] = pinOf(spot, at);
  // Η γραμμή βγαίνει δεξιά από το κτίριο και ανεβαίνει έξω από την όψη, όπως σε σχέδιο.
  const rx = spot === 'house' || spot === 'land' ? px : 310;
  const w = Math.max(72, label.length * 7.3 + 28);
  const lx = Math.min(Math.max(rx, 12 + w / 2), 378 - w / 2);
  return (
    <div className="e9o-art" aria-hidden>
      <svg viewBox="0 0 390 424" preserveAspectRatio="xMidYMax meet" fill="none" strokeLinejoin="round" strokeLinecap="round">
        {/* Η γειτονιά, έξω από το κάδρο του κινητού: φαίνεται όταν η ζώνη είναι πλατιά. */}
        <g className="e9f-far">
          <path d="M-152 392V228h96v164M-172 392V274h20M-120 228v-16h34v16M-156 260h104M-156 293h104M-156 326h104M-156 359h104" />
          <path d="M-140 236h18v18h-18zM-86 236h18v18h-18zM-140 269h18v18h-18zM-86 269h18v18h-18zM-140 302h18v18h-18zM-86 302h18v18h-18zM-140 335h18v18h-18zM-86 335h18v18h-18z" />
          <path d="M414 392V195h104v197M518 260h40v132M440 195v-14h40v14M410 228h112M410 261h112M410 294h112M410 327h112M410 360h112" />
          <path d="M428 203h20v18h-20zM484 203h20v18h-20zM428 236h20v18h-20zM484 236h20v18h-20zM428 269h20v18h-20zM484 269h20v18h-20zM428 302h20v18h-20zM484 302h20v18h-20zM428 335h20v18h-20zM484 335h20v18h-20z" />
        </g>

        <path className="e9f-f" d={EARTH} />

        {/* Μονοκατοικία: κεραμοσκεπή, καμινάδα, μπαλκόνι πάνω από την είσοδο. */}
        <g className="e9f-house" data-on={spot === 'house' ? 'true' : undefined}>
          <path className="e9f-w" d="M62 308v-16h9v16M60 292h13" />
          <path className="e9f-w" d="M12 392V325h66v67z" />
          <path className="e9f-sh" d="M12 325h66v4H12z" />
          <path className="e9f-a e9f-roof" d="M5 325 19 303h52l14 22z" />
          <path className="e9f-f e9f-tiles" d={TILES} clipPath="url(#street-roof)" />
          <path className="e9f-g" d="M18 334h11v14H18zM61 334h11v14H61zM37 333h16v25H37zM18 367h11v13H18zM61 367h11v13H61zM38 366h14v26H38z" />
          <path className="e9f-l" d="M23.5 334v14M66.5 334v14M45 333v25M23.5 367v13M66.5 367v13M16 349.5h15M59 349.5h15M16 381.5h15M59 381.5h15" />
          <path className="e9f-f e9f-rail" d={HOUSE_RAIL} />
          <path className="e9f-r" d="M31 350h28" />
          <path className="e9f-s" d="M29 358h32v2.5H29z" />
          <path className="e9f-s" d="M34 389h22v3H34z" />
          <circle className="e9f-k" cx="49" cy="380" r=".8" />
        </g>

        {/* Πολυκατοικία: ισόγειο με κατάστημα, έξι όροφοι, ο 7ος σε εσοχή, δώμα. */}
        <g>
          <path className="e9f-l" d="M222 88V76M238 88V80M218 78l19-7 5 3-19 7zM170 88V66M164 70h12M166 74h8" />
          <path className="e9f-w" d="M142 114V88h108v26" />
          <path className="e9f-s" d="M136 86h120v3H136z" />
          <g data-on={lit(12)}>
            <path className="e9f-g" d="M152 94h22v20h-22zM190 94h28v20h-28zM228 96h14v11h-14z" />
            <path className="e9f-sh" d="M142 89h108v3.5H142z" />
            <path className="e9f-l" d="M163 94v20M204 94v20M235 96v11" />
          </g>
          <path className="e9f-w" d="M118 144v-30h156v30" />
          <path className="e9f-f e9f-rail" d={TOP_RAIL} />
          <path className="e9f-r" d="M118 104h156" />
          <path className="e9f-s" d="M113 113h166v3H113z" />
          <g data-on={lit(11)}>
            <path className="e9f-g" d="M130 122h34v22h-34zM180 122h32v22h-32zM226 122h34v22h-34z" />
            <path className="e9f-sh" d="M118 116h156v4H118z" />
            <path className="e9f-l" d="M141 122v22M152 122v22M196 122v22M237 122v22M248 122v22" />
          </g>

          <path className="e9f-w" d="M95 392V144h200v248" />
          <path className="e9f-f e9f-rail" d={ROOF_RAIL} />
          <path className="e9f-r" d="M95 133h200" />
          <path className="e9f-s" d="M91 143h208v3H91z" />
          <path className="e9f-sh" d="M95 146h200v3.5H95z" />
          <path className="e9f-f" d="M195 150v192" />
          {TOPS.map((y, i) => (
            <g key={y}>
              <g transform={`translate(95 ${y})`}><Unit on={false} awning={i === 1 || i === 4} plant={i === 0 || i === 3} /></g>
              <g transform={`translate(295 ${y}) scale(-1 1)`}><Unit on={lit(i + 5) === 'true'} awning={i === 0 || i === 2 || i === 5} plant={i === 1 || i === 4} /></g>
            </g>
          ))}

          <path className="e9f-s" d="M93 342h204v3H93z" />
          <g data-on={lit(4)}>
            <path className="e9f-g" d="M106 348h24v8h-24zM138 348h24v8h-24z" />
            <path className="e9f-l" d="M118 348v8M150 348v8" />
          </g>
          <g data-on={lit(2) ?? lit(3)}>
            <path className="e9f-g" d="M106 363h24v17h-24zM138 363h24v17h-24z" />
            <path className="e9f-sh" d="M106 363h24v3h-24zM138 363h24v3h-24z" />
            <path className="e9f-l" d="M118 363v17M150 363v17M103.5 381.5h29M135.5 381.5h29" />
          </g>
          <path className="e9f-g" d="M178 355h30v37h-30z" />
          <path className="e9f-l" d="M193 355v37M198 355v37" />
          <path className="e9f-s" d="M172 351h42v3h-42zM174 389.5h38v2.5h-38z" />
          <g data-on={spot === 'shop' ? 'true' : undefined}>
            <path className="e9f-g" d="M222 358h46v27h-46zM272 358h16v34h-16z" />
            <path className="e9f-l" d="M237 358v27M253 358v27M219.5 386.5h51" />
            <path className="e9f-a" d="M220 348h70l4 11h-78z" />
            <path className="e9f-f e9f-aw" d="M230 348l-2.900 11M240 348l-1.700 11M250 348l-.6 11M260 348l.6 11M270 348l1.700 11M280 348l2.900 11" />
          </g>

          {/* Κάτω από τον δρόμο, σε τομή: φαίνεται μόνο όταν εκεί είναι το ακίνητο. */}
          <g className="e9f-under" data-on={under ? 'true' : undefined}>
            <path className="e9f-base" d="M95 392h200v27H95z" />
            <path className="e9f-g" d={spot === 'flat' && at === 1 ? 'M104 386h100v28H104z' : 'M104 396h100v18H104z'} />
            <path className="e9f-l" d={type === 'parking' ? 'M132 410c0-4 3-5 7-5l5-4h13l6 4c5 0 7 2 7 5zM143 405h19' : 'M114 414v-9h10v9M124 414v-6h10v6M180 414v-12h12v12'} />
            {type === 'parking' && <path className="e9f-k" d="M139 411a2 2 0 1 0 4 0 2 2 0 1 0-4 0M159 411a2 2 0 1 0 4 0 2 2 0 1 0-4 0" />}
          </g>
        </g>

        {/* Οικόπεδο: ελιά, ξερολιθιά, όρια με πασσάλους. */}
        <g className="e9f-land" data-on={spot === 'land' ? 'true' : undefined}>
          <path className="e9f-plot" d="M320 392v-34h62v34z" />
          <path className="e9f-t" d="M347 392c2-7 0-12-2-18l-5-6 2-1 5 4 3-8 2 1-1 9 5-4 1 1-5 7c-1 6 0 10 2 15z" />
          <path className="e9f-tree" d="M333 367c-7 0-10-7-5-11-3-6 3-11 8-9 1-7 10-9 14-4 5-4 12-1 12 5 6 0 9 6 5 10 2 6-3 10-9 9-4 4-9 3-11 0-4 4-11 4-14 0z" />
          <path className="e9f-f" d="M336 355l4-3M343 349l4-2M352 353l4 2M345 359l4-3M357 361l3-3M335 362l3-2" />
          <path className="e9f-s" d="M318 356h4v36h-4zM380 356h4v36h-4z" />
        </g>

        <path className="e9f-ground" d="M-400 392H95M295 392h495" />
        <path className="e9f-ground" d="M95 392h200" />
        {/* Η γραμμή σταματά πίσω από την ετικέτα. */}
        <clipPath id="street-sky"><path d="M-20 22h430v420H-20z" /></clipPath>
        <clipPath id="street-roof"><path d="M5 325 19 303h52l14 22z" /></clipPath>

        {label && (
          <g className="e9f-tag" key={spot}>
            <g clipPath="url(#street-sky)">
              <g className="e9f-pin" style={{ transform: `translate(${rx}px,${py}px)` }}>
                <rect className="e9f-v" x="-.6" y="-400" width="1.2" height="400" />
                <rect className="e9f-rise e9f-h" x="-1" y="-.6" width="1" height="1.2" style={{ transform: `scale(${rx - px},1)` }} />
                <circle className="e9f-rise" r="3.5" style={{ transform: `translate(${px - rx}px,0)` }} />
              </g>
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
.e9f-r{stroke:${INK};stroke-width:1}
.e9f-f{stroke:${THIN};stroke-width:.75}
.e9f-sh{fill:color-mix(in srgb,var(--text-primary) 11%,transparent)}
.e9f-k{fill:${INK}}
.e9f-p{fill:${GLASS};stroke:${THIN};stroke-width:1}
.e9f-t{fill:var(--bg-surface);stroke:${INK};stroke-width:1}
.e9f-g{fill:${GLASS};stroke:${THIN};stroke-width:1}
.e9f-s{fill:var(--bg-surface);stroke:${INK};stroke-width:1}
.e9f-a{fill:var(--bg-elevated);stroke:${THIN};stroke-width:1}
.e9f-far path{stroke:color-mix(in srgb,var(--text-primary) 14%,var(--bg-base));stroke-width:1}
.e9f-plot{stroke:${THIN};stroke-width:1;stroke-dasharray:4 4}
.e9f-tree{fill:var(--bg-surface);stroke:${INK};stroke-width:1.25}
.e9f-ground{stroke:${INK};stroke-width:1.5}
.e9f-base{fill:var(--bg-surface);stroke:${INK};stroke-width:1.5}
.e9f-under{opacity:0;transition:opacity 320ms cubic-bezier(.2,.8,.2,1)}
.e9f-under[data-on="true"]{opacity:1}
.e9o-art .e9f-g,.e9o-art .e9f-a,.e9o-art .e9f-l,.e9o-art .e9f-r,.e9o-art .e9f-f,.e9o-art .e9f-tree,.e9o-art .e9f-plot{transition:fill 320ms cubic-bezier(.2,.8,.2,1),stroke 320ms cubic-bezier(.2,.8,.2,1)}
[data-on="true"]>.e9f-g{fill:color-mix(in srgb,var(--accent) 24%,var(--bg-surface));stroke:var(--accent)}
[data-on="true"]>.e9f-a{fill:var(--accent);stroke:var(--accent)}
[data-on="true"]>.e9f-l,[data-on="true"]>.e9f-r,[data-on="true"]>.e9f-rail{stroke:var(--accent)}
[data-on="true"]>.e9f-aw,[data-on="true"]>.e9f-tiles{stroke:color-mix(in srgb,var(--accent-text) 45%,var(--accent))}
[data-on="true"]>.e9f-k{fill:var(--accent)}
[data-on="true"]>.e9f-tree{fill:color-mix(in srgb,var(--accent) 20%,var(--bg-surface));stroke:var(--accent)}
[data-on="true"]>.e9f-plot{fill:color-mix(in srgb,var(--accent) 10%,var(--bg-surface));stroke:var(--accent)}
.e9f-tag circle{fill:var(--accent);stroke:var(--bg-surface);stroke-width:1.5}
.e9f-tag rect{fill:var(--accent)}
.e9f-tag text{fill:var(--accent-text);font-size:13px;font-weight:600;letter-spacing:-.01em}
/* Η ένδειξη ανεβοκατεβαίνει στους ορόφους αντί να πηδά. */
.e9f-pin,.e9f-rise{transition:transform 420ms cubic-bezier(.2,.8,.2,1)}
.e9f-u{animation:e9f-in 420ms cubic-bezier(.2,.8,.2,1) both}
.e9f-tag{animation:e9f-in 240ms cubic-bezier(.2,.8,.2,1) both}
/* Σε στενή ζώνη οι γείτονες θα κόβονταν στην άκρη. */
@container (max-aspect-ratio:5/4){.e9f-far{display:none}}
/* Σε χαμηλή ζώνη το σχέδιο μικραίνει· η ετικέτα μένει αναγνώσιμη. */
@container (max-height:280px){.e9o-art>svg{top:20px;height:calc(100% - 20px)}.e9f-tag-b{transform:scale(1.9)}.e9f-f,.e9f-p,.e9f-sh{display:none}.e9f-l,.e9f-r{stroke-width:.75}.e9f-v{x:-1.5px;width:3px}.e9f-h{y:-1.5px;height:3px}.e9f-tag circle{r:6px}}
@container (max-height:170px){.e9o-art>svg{top:28px;height:calc(100% - 28px)}.e9f-tag-b{transform:scale(3.2)}}
@media (prefers-reduced-motion:reduce){.e9o-art *{transition:none!important;animation:none!important}}
@keyframes e9f-in{from{opacity:0}to{opacity:1}}
`;
