// «Η τελευταία Κυριακή» (20/12/2026). Η μηχανή της ταινίας, κατά τους κανόνες του kinisi:
//   · ένα σχήμα (το «πλακίδιο») γίνεται ρολόι 10:00 → βαλίτσα → κινητό → ρολόι 10:04 → βαλίτσα με το δώρο·
//   · στο κλείσιμο ζωγραφίζεται ένα έλατο με το αστέρι του·
//   · κάθε αλλαγή περιεχομένου μέσα σε βύθιση 8 καρέ (4 κάτω, 4 πάνω), ποτέ δύο κείμενα μαζί·
//   · ελατήρια κλειστής μορφής, χωρίς αναπήδηση· ακέραια px όταν φαίνεται κείμενο·
//   · οι οθόνες του κινητού είναι μία συνεχής λήψη της εφαρμογής (capture.mjs), χωρίς κανένα κόψιμο.
// Ολα τα στυλ από το t μέσα στη window.render(t): καμία μετάβαση CSS, κανένας χρονομετρητής, κανένα Math.random/Date.now.
(() => {
const FILM = window.FILM, C = FILM.COPY, B = FILM.boxes;
const fmt = new URLSearchParams(location.search).get('f') === '45' ? '45' : '916';
// ?clean=1: καθαρό καρέ για τα stories (stories.js): χωρίς λεζάντα, σήμα και ετικέτα, το κινητό ολόκληρο (κάμερα ×1).
const CLEAN = new URLSearchParams(location.search).get('clean') === '1';
const CLEAN_Z = Number(new URLSearchParams(location.search).get('z') || 1);
const W = 1080, H = fmt === '45' ? 1350 : 1920, FPS = 30, HALF = 4 / FPS;
const px = Math.round, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = (t, a, d) => clamp((t - a) / d, 0, 1);
const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);
const win = (t, a, b, d = HALF) => ease(ramp(t, a, d)) * (1 - ease(ramp(t, b - d, d)));
const dipf = (t, T) => { const d = Math.abs(t - T); return d >= HALF ? 1 : d / HALF; };
function stepR(tau, { w, z }) {
  if (tau <= 0) return 0;
  if (z >= 1) { const x = w * tau; return 1 - Math.exp(-x) * (1 + x); }
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * tau) * (Math.cos(wd * tau) + (z * w / wd) * Math.sin(wd * tau));
}
class Track {
  constructor(v0) { this.v0 = v0; this.cur = v0; this.ev = []; }
  to(t, v, sp) { if (v !== this.cur) { this.ev.push([t, v - this.cur, sp]); this.cur = v; } return this; }
  at(t) { let v = this.v0; for (const [ti, d, sp] of this.ev) v += d * stepR(t - ti, sp); return v; }
}
const SHAPE = { w: 22, z: 0.9 };
const add = (parent, tag, cls, style, text) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, style || {}); if (text != null) e.textContent = text; parent.appendChild(e); return e; };

// ── Ο χρόνος (″). Μία ιδέα ανά χτύπο· οι υπότιτλοι δεν επικαλύπτονται ποτέ. ──
const T = {
  c1: [0.3, 3.4], lug: 3.4, c2: [3.4, 7.3],
  morph: 7.4, phoneIn: 7.85, c3: [8.05, 10.8], ringRows: [8.8, 10.6],
  c4: [10.8, 15.4], tapOpen: 11.6, tapAll: 12.8, tapSave: 13.8, saveOut: 15.9,
  c5: [15.4, 18.4], tapRent: 16.3, rentOut: 18.7,
  c6: [18.4, 22.6], tapEnfia: 19.9, calm: 22.2, ringCalm: [21.7, 23.0],
  notifIn: 22.75, notifOut: 24.85,
  back: 25.4, c7: [26.45, 29.8],
  lug2: 29.8, c8: [29.8, 31.9], gift: 30.25,
  end: 31.9, endB: 34.7, endStep: 0.3, dur: 38.6,
};
window.FILM_DUR = T.dur;

// ── Το πλέγμα των δύο κάδρων ──
// Ενα πλέγμα για όλη την ταινία: η λεζάντα πάντα στην ίδια ζώνη με ένα μέγεθος· το κάτω της άκρο στο capB·
// το «Δεδομένα επίδειξης» στο demoC· πλακίδιο και κινητό στο ίδιο κέντρο, ώστε η μεταμόρφωση να μη «ταξιδεύει».
// Το κινητό: iPhone 393×852 pt σε κλίμακα K. Οθόνη SW πλάτος, γωνία 55 pt, μαύρο πλαίσιο 9 pt, μεταλλική στεφάνη 4 pt.
const L = fmt === '916'
  ? { s: 1, capB: 456, cap: 58, demoC: 496, demo: 22, devY: 534, SW: 568, tileW: 760, tileH: 720,
      tree: 280, endT: 88, endS: 46, logoW: 460, ctaL: 50, cta: 46 }
  : { s: 0.8, capB: 250, cap: 46, demoC: 284, demo: 18, devY: 314, SW: 448, tileW: 600, tileH: 560,
      tree: 220, endT: 80, endS: 40, logoW: 400, ctaL: 44, cta: 40 };
const S = (v) => px(v * L.s);
const PT = { w: 393, h: 852, sb: 59, home: 34, r: 55, bez: 9, band: 4 };
const K = L.SW / PT.w, SW = L.SW, SH = px(PT.h * K), SR = px(PT.r * K);
const EDGE = (PT.bez + PT.band) * K;
const SX = (W - SW) / 2, SY = px(L.devY + EDGE);
if (SX !== Math.floor(SX)) throw new Error('το πλάτος της οθόνης πρέπει να είναι ζυγό');
if (Math.abs(FILM.vw - PT.w) > 0.5 || Math.abs(FILM.vh - (PT.h - PT.sb - PT.home)) > 0.5) throw new Error('η λήψη δεν είναι 393×759');

const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
const paper = (mask) => add(stage, 'div', 'abs paper', { left: '0', top: '0', width: W + 'px', height: H + 'px', WebkitMaskImage: mask, maskImage: mask });
const CY = SY + SH / 2, CYP = (100 * CY / H).toFixed(1);
// Το πλέγμα της αρχικής σε όλο το κάδρο, σε κάθε πλάνο: σβήνει μόνο μαλακά προς τις γωνίες.
const paperAll = paper('radial-gradient(115% 80% at 50% 52%, black 55%, transparent 100%)');
const GLOW = S(1200);
const glow = add(stage, 'div', 'abs glow', { left: '0', top: '0', width: GLOW + 'px', height: GLOW + 'px' });

// ── Υπότιτλοι ──
// Καμία μικρή λέξη στο τέλος γραμμής: άρθρα, προθέσεις και σύνδεσμοι κολλούν με την επόμενη λέξη, οι αδύναμοι τύποι
// (της, μου, σου) με την προηγούμενη. Η στίξη δεν χωρίζεται ποτέ από τη λέξη της.
const GLUE = new Set(['ο', 'η', 'το', 'οι', 'τα', 'τη', 'την', 'τον', 'της', 'του', 'των', 'στο', 'στη', 'στην', 'στον', 'στα', 'στις', 'στους',
  'με', 'σε', 'και', 'για', 'από', 'ότι', 'να', 'θα', 'δεν', 'τι', 'που', 'ένα', 'μια', 'μία']);
const CLITIC = new Set(['της', 'του', 'μου', 'σου', 'τους']);
const bare = (w) => w.toLowerCase().replace(/[.,;:«»]/g, '');
function glued(el, toks) {
  const n = toks.length, words = [];
  const join = (i) => i < n - 1 && (toks[i + 1].attach || (!/[.,;:]$/.test(toks[i].s) && ((!toks[i].hl && GLUE.has(bare(toks[i].s))) || (!toks[i + 1].hl && CLITIC.has(bare(toks[i + 1].s))))));
  let grp = null;
  toks.forEach((tk, i) => {
    if (!grp) { if (i) el.appendChild(document.createTextNode(' ')); grp = add(el, 'span', 'nw'); }
    else if (!tk.attach) grp.appendChild(document.createTextNode(' '));
    words.push(add(grp, 'span', tk.hl ? 'w hl' : 'w', null, tk.s));
    if (!join(i)) grp = null;
  });
  return words;
}
const tokens = (text) => {
  const toks = [];
  for (const part of text.split(/(\*[^*]+\*)/).filter(Boolean)) {
    if (part.startsWith('*')) { toks.push({ s: part.slice(1, -1), hl: true, attach: false }); continue; }
    const lead = !/^\s/.test(part) && toks.length > 0;
    part.split(/\s+/).filter(Boolean).forEach((w, k) => toks.push({ s: w, hl: false, attach: lead && k === 0 }));
  }
  return toks;
};
function caption(key, mode) {
  const el = add(stage, 'div', 'abs cap', { left: '96px', width: (W - 192) + 'px', fontSize: L.cap + 'px' });
  return { key, mode, el, words: glued(el, tokens(C.caps[key])), a: T[key][0], b: T[key][1] };
}
const caps = [caption('c1', 'story'), caption('c2', 'story'), caption('c3', 'phone'), caption('c4', 'phone'), caption('c5', 'phone'),
  caption('c6', 'phone'), caption('c7', 'story'), caption('c8', 'story')];

// ── Το πλακίδιο ──
const G = {
  // Το πλακίδιο γίνεται η ΟΘΟΝΗ του κινητού (λευκό σε λευκό)· το σκούρο πλαίσιο μεγαλώνει μετά γύρω της.
  tile: { w: L.tileW, h: L.tileH, r: S(64), cy: CY },
  phone: { w: SW, h: SH, r: SR, cy: CY },
};
const tw = new Track(G.tile.w), th = new Track(G.tile.h), trr = new Track(G.tile.r), tcy = new Track(G.tile.cy);
const go = (t, g) => { tw.to(t, g.w, SHAPE); th.to(t, g.h, SHAPE); trr.to(t, g.r, SHAPE); tcy.to(t, g.cy, SHAPE); };
go(T.morph, G.phone); go(T.back + 0.42, G.tile);
const tile = add(stage, 'div', 'abs tile');

// Το ρολόι: «10:0» σταθερό· το τελευταίο ψηφίο γλιστρά από το 0 στο 4 (10:00 → 10:04).
const CLK = S(216);
const clockL = add(tile, 'div', 'layer');
const clock = add(clockL, 'div', 'clock', { top: S(104) + 'px', fontSize: CLK + 'px' });
const fixed = C.clockFrom.slice(0, -1), d0 = +C.clockFrom.slice(-1), d1 = +C.clockTo.slice(-1);
if (C.clockTo.slice(0, -1) !== fixed || d1 < d0) throw new Error('το ρολόι αλλάζει μόνο το τελευταίο ψηφίο');
// Κάθε χαρακτήρας χωριστά: ανεβαίνουν ένας ένας στο πρώτο καρέ· η άνω και κάτω τελεία αναπνέει όπως σε ρολόι.
const clkCh = [...fixed].map((ch) => add(clock, 'span', 'fx', { height: CLK + 'px', lineHeight: CLK + 'px' }, ch));
const colon = clkCh.find((e) => e.textContent === ':');
const dg = add(clock, 'span', 'dg', { height: CLK + 'px' });
const col = add(dg, 'span', '');
const dOld = add(col, 'span', '', { height: CLK + 'px', lineHeight: CLK + 'px' }, String(d0));
const dNew = add(col, 'span', '', { height: CLK + 'px', lineHeight: CLK + 'px' }, String(d1));
const day = add(clockL, 'div', 'day', { top: S(356) + 'px', fontSize: S(36) + 'px' }, C.day);

// Η βαλίτσα: Lucide «luggage» (ISC), αυτούσιο το σχήμα της, ζωγραφίζεται με την πινελιά.
const LUG = S(300);
const lugL = add(tile, 'div', 'layer');
const lug = add(lugL, 'div', 'lug', { width: LUG + 'px', height: LUG + 'px', left: px((G.tile.w - LUG) / 2) + 'px', top: px((G.tile.h - LUG) / 2) + 'px' });
lug.innerHTML = `<svg width="${LUG}" height="${LUG}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">`
  + '<path pathLength="1" d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2"/><path pathLength="1" d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14"/>'
  + '<path pathLength="1" d="M10 20h4"/><circle pathLength="1" cx="16" cy="20" r="2"/><circle pathLength="1" cx="8" cy="20" r="2"/></svg>';
const strokes = [...lug.querySelectorAll('path, circle')];
// Τη δεύτερη φορά η βαλίτσα κάνει χώρο δεξιά της για το δώρο: Lucide «gift» (ISC), πάτος με πάτο με τη βαλίτσα.
// Η ομάδα βαλίτσα + δώρο κεντράρεται στο πλακίδιο κατά το πραγματικό πλάτος των σχεδίων (βαλίτσα x 4–20, δώρο x 3–21).
const GIFT = px(LUG * 0.64), GAP2 = S(36);
const lugW = LUG * 16 / 24, giftW = GIFT * 18 / 24, grpX = (G.tile.w - (lugW + GAP2 + giftW)) / 2;
const LUG_X1 = px((G.tile.w - LUG) / 2), LUG_X2 = px(grpX - LUG * 4 / 24);
const gift = add(lugL, 'div', 'gift', { width: GIFT + 'px', height: GIFT + 'px', left: px(grpX + lugW + GAP2 - GIFT * 3 / 24) + 'px',
  top: px((G.tile.h - LUG) / 2 + LUG * 22 / 24 - GIFT * 21 / 24) + 'px' });
gift.innerHTML = `<svg width="${GIFT}" height="${GIFT}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${(1.5 * LUG / GIFT).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round">`
  + '<rect pathLength="1" x="3" y="8" width="18" height="4" rx="1"/><path pathLength="1" d="M12 8v13"/><path pathLength="1" d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/>'
  + '<path pathLength="1" d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>';
const giftStrokes = [...gift.querySelectorAll('path, rect')];

// ── Το κινητό ──
// Το σήμα PROPERWISE πάνω από τη λεζάντα, σε όλη την ιστορία (το κλείσιμο έχει το μεγάλο σήμα).
const BRAND_W = fmt === '916' ? 200 : 150, BRAND_CY = fmt === '916' ? 176 : 44;
const brand = add(stage, 'img', 'abs', { width: BRAND_W + 'px', left: px((W - BRAND_W) / 2) + 'px' }); brand.src = '/brand/properwise-logotypo-skouro.svg';
const demo = add(stage, 'div', 'abs demo', { fontSize: L.demo + 'px', padding: `${px(L.demo * 0.5)}px ${px(L.demo * 0.95)}px` }, C.demo);
// Το iPhone: στεφάνη και μαύρο πλαίσιο πίσω από την οθόνη (μεγαλώνουν γύρω της στη μεταμόρφωση), πλαϊνά κουμπιά,
// οθόνη με γραμμή κατάστασης (ώρα, σήμα, Wi-Fi, μπαταρία), Dynamic Island, την εφαρμογή και την ένδειξη αρχικής.
// Χωρίς σήμα κατασκευαστή.
// ── Η κάμερα ──
// Κινητό, δάχτυλο και δαχτυλίδι ζουν μέσα στην «κάμερα»: πλησιάζει εκεί που γίνεται η κίνηση και ανοίγει όταν
// μιλά η εφαρμογή. x' = P + (x − F)·s: το σημείο F της σκηνής πάει στο κέντρο P του κάδρου, μεγεθυσμένο s φορές.
// Το κάδρο κόβεται μαλακά λίγο πάνω από το πλαίσιο, ώστε η λεζάντα και το «Δεδομένα επίδειξης» να μένουν καθαρά.
const VTOP = L.devY, VC = (VTOP + H) / 2;
const viewMask = `linear-gradient(to bottom, transparent ${VTOP - S(30)}px, black ${VTOP - S(6)}px)`;
const view = add(stage, 'div', 'abs', { left: '0', top: '0', width: W + 'px', height: H + 'px', WebkitMaskImage: viewMask, maskImage: viewMask });
const cam = add(view, 'div', 'abs', { left: '0', top: '0', width: W + 'px', height: H + 'px', transformOrigin: '0 0' });
const dev = add(cam, 'div', 'abs dev', { left: SX + 'px', top: SY + 'px', width: SW + 'px', height: SH + 'px' });
const frame = add(dev, 'div', 'abs frame');
const bezel = add(dev, 'div', 'abs bezel');
const BTN = [['l', 117, 33], ['l', 175, 63], ['l', 252, 63], ['r', 209, 99]].map(([side, y, h]) =>
  ({ side, el: add(dev, 'div', 'abs hwbtn', { top: px(y * K) + 'px', height: px(h * K) + 'px', width: px(4 * K) + 'px', borderRadius: px(2 * K) + 'px' }) }));
const screen = add(dev, 'div', 'abs screen', { left: '0', top: '0', width: SW + 'px', height: SH + 'px', borderRadius: SR + 'px' });
const app = add(screen, 'div', 'abs', { left: '0', top: '0', width: SW + 'px', height: SH + 'px' });
const stTop = add(app, 'div', 'abs', { left: '0', top: '0', width: SW + 'px', height: px(PT.sb * K) + 'px' });
const img = add(app, 'img', 'abs shot', { left: '0', top: px(PT.sb * K) + 'px', width: SW + 'px' });
const stBot = add(app, 'div', 'abs', { left: '0', top: px((PT.h - PT.home) * K) + 'px', width: SW + 'px', height: (SH - px((PT.h - PT.home) * K)) + 'px' });
const sbTime = add(app, 'div', 'abs sbtime', { fontSize: (17 * K).toFixed(2) + 'px', width: px(110 * K) + 'px', left: px(6 * K) + 'px', top: px(19 * K) + 'px', height: px(22 * K) + 'px', lineHeight: px(22 * K) + 'px' });
const sbIcons = add(app, 'div', 'abs sbicons', { left: px(293.5 * K) + 'px', top: px(23.5 * K) + 'px' });
sbIcons.innerHTML = `<svg width="${px(72 * K)}" height="${px(13 * K)}" viewBox="0 0 72 13" fill="currentColor">`
  + '<rect x="0" y="8.5" width="3" height="4" rx="1"/><rect x="4.7" y="6" width="3" height="6.5" rx="1"/><rect x="9.4" y="3.5" width="3" height="9" rx="1"/><rect x="14.1" y="1" width="3" height="11.5" rx="1"/>'
  + '<g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M26.4 6.3A6.5 6.5 0 0 1 35.6 6.3"/><path d="M23.9 3.8A10 10 0 0 1 38.1 3.8"/></g><circle cx="31" cy="10.6" r="1.7"/>'
  + '<rect x="45.5" y="0.5" width="23.5" height="12" rx="3.6" fill="none" stroke="currentColor" stroke-opacity="0.4"/><rect x="47.5" y="2.5" width="17" height="8" rx="2"/><rect x="70" y="4.5" width="1.6" height="4" rx="0.8" fill-opacity="0.4"/></svg>';
const island = add(screen, 'div', 'abs island', { left: px((PT.w - 125) / 2 * K) + 'px', top: px(11 * K) + 'px', width: px(125 * K) + 'px', height: px(37 * K) + 'px', borderRadius: px(18.5 * K) + 'px' });
const homeI = add(screen, 'div', 'abs homei', { left: px((PT.w - 139) / 2 * K) + 'px', top: px((PT.h - 8 - 5) * K) + 'px', width: px(139 * K) + 'px', height: px(5 * K) + 'px', borderRadius: px(2.5 * K) + 'px' });
// Η ειδοποίηση: πανό του iOS κάτω από τη Dynamic Island, γενικό εικονίδιο μηνύματος (Lucide «message-circle»)
// στο γαλάζιο του σήματος, χωρίς σήμα άλλης εφαρμογής.
const NB = { x: 10, y: 54, w: PT.w - 20, h: 74, r: 24, ic: 38 };
const notif = add(screen, 'div', 'abs notif', { left: px(NB.x * K) + 'px', top: '0', width: px(NB.w * K) + 'px', height: px(NB.h * K) + 'px', borderRadius: px(NB.r * K) + 'px' });
const nIcon = add(notif, 'div', 'abs nicon', { left: px(14 * K) + 'px', top: px((NB.h - NB.ic) / 2 * K) + 'px', width: px(NB.ic * K) + 'px', height: px(NB.ic * K) + 'px', borderRadius: px(9 * K) + 'px' });
const NI = px(22 * K);
nIcon.innerHTML = `<svg width="${NI}" height="${NI}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>`;
const nTx = px((14 + NB.ic + 11) * K), nW = px(NB.w * K) - nTx - px(16 * K);
const nFrom = add(notif, 'div', 'abs nfrom', { left: nTx + 'px', top: px(16 * K) + 'px', width: nW + 'px', fontSize: (15 * K).toFixed(2) + 'px' }, C.notifFrom);
const nWhen = add(notif, 'div', 'abs nwhen', { left: nTx + 'px', top: px(17 * K) + 'px', width: nW + 'px', fontSize: (13 * K).toFixed(2) + 'px' }, C.notifWhen);
const nText = add(notif, 'div', 'abs ntext', { left: nTx + 'px', top: px(37 * K) + 'px', width: nW + 'px', fontSize: (15 * K).toFixed(2) + 'px' }, C.notifText);
const glass = add(screen, 'div', 'abs glass', { left: '0', top: '0', width: SW + 'px', height: SH + 'px' });
const ring = add(cam, 'div', 'abs ring');
// Το άγγιγμα όπως το δείχνει το iOS στις εγγραφές οθόνης: γκρι ημιδιάφανος δίσκος 44 pt, μέσα στην κάμερα.
const TOUCH = px(44 * K);
const touch = add(cam, 'div', 'abs touch', { width: TOUCH + 'px', height: TOUCH + 'px' });
const ripple = add(cam, 'div', 'abs ripple', { width: TOUCH + 'px', height: TOUCH + 'px' });
const toStage = (ax, ay) => [SX + ax * K, SY + (PT.sb + ay) * K];
// Τα πλάνα της κάμερας: [από, μεγέθυνση 9:16, μεγέθυνση 4:5]. Η πάνω άκρη του κινητού μένει ΠΑΝΤΑ καρφωμένη κάτω
// από το «Δεδομένα επίδειξης» και στο κέντρο: η κάμερα πλησιάζει προς τα κάτω, το κινητό δεν κόβεται ποτέ από πάνω
// και ποτέ στα πλάγια, κόβεται μόνο στην κάτω άκρη του κάδρου, όπως σε πραγματική λήψη.
// Κάθε μεγέθυνση είναι η μεγαλύτερη που χωρά ολόκληρο ό,τι δείχνει το πλάνο (μετρημένο στο work/shots):
//   γραμμές του Σήμερα ως το Ταμείο · το παράθυρο ως το «Καταχώρηση» (745 pt) · τα μηνύματα της εφαρμογής ·
//   το «Όλα εντάξει» με το πλαίσιο του κινητού μέσα στο πλάτος (1080 − 2 × 24).
const SHOTS_CAM = [
  [T.phoneIn + 0.55, 1.5, 1.5],                        // Σήμερα: οι γραμμές που εκκρεμούν
  [T.tapOpen - 0.75, 1.6, 1.6],                        // η γραμμή «Ανείσπρακτα»
  [T.tapOpen + 0.12, 1.15, 1.08],                      // το παράθυρο ολόκληρο, ως το κουμπί
  [T.tapSave + 0.12, 1.3, 1.25],                       // οι γραμμές και το μήνυμα
  // το μήνυμα του ενοικίου έχει δύο γραμμές και «Αναίρεση»: κάθεται χαμηλότερα, η κάμερα ανοίγει περισσότερο
  [T.tapRent - 0.75, 1.6, 1.6], [T.tapRent + 0.12, 1.2, 1.12],
  [T.tapEnfia - 0.75, 1.6, 1.6], [T.tapEnfia + 0.12, 1.2, 1.12],
  [T.ringCalm[0] - 0.2, 1.68, 1.68],                   // «Όλα εντάξει»
  [T.notifIn - 0.15, 1.55, 1.55],                      // η ειδοποίηση
  [T.back - 0.6, 1, 1],
];
// Πιο αργό ελατήριο από πριν: λιγότερο θάμπωμα στη μετακίνηση, ήρεμη κίνηση κάμερας.
const CAM = { w: 6, z: 1 };
const cs = new Track(1);
for (const [t0, a, b] of SHOTS_CAM) cs.to(t0, fmt === '45' ? b : a, CAM);
// Η ώρα της γραμμής κατάστασης προχωρά με την ιστορία: 10:00 όταν ανάβει, 10:04 όταν όλα έχουν κλείσει.
const MIN_AT = [12.2, 15.0, 17.9, 21.0];
// Μία συνεχής λήψη. Τα «μετά» είναι η ίδια οθόνη όταν το μήνυμα της εφαρμογής έχει φύγει (χωρίς κίνηση, όπως εκεί).
const SHOTS = [
  [0, 'still:s0'], [T.tapOpen, 'seq:open'], [T.tapAll, 'seq:all'], [T.tapSave, 'seq:save'], [T.saveOut, 'still:saveOut'],
  [T.tapRent, 'seq:rent'], [T.rentOut, 'still:rentOut'], [T.tapEnfia, 'seq:enfia'], [T.calm, 'still:calm'],
];
const TAPS = [[T.tapOpen, 'late', 0.3], [T.tapAll, 'all'], [T.tapSave, 'save'], [T.tapRent, 'rent'], [T.tapEnfia, 'enfia']];
// Δαχτυλίδι γύρω από ό,τι λέει ο υπότιτλος: [από, ως, κουτί, ολόκληρη γραμμή]
const RINGS = [[T.ringRows[0], T.ringRows[1], 'rows', true], [T.ringCalm[0], T.ringCalm[1], 'calm', false]];

// ── Κλείσιμο ──
// Το έλατο: Lucide «tree-pine» (ISC), ζωγραφίζεται με την πινελιά· το αστέρι (Lucide «star») κάθεται στην κορυφή του.
const TREE = L.tree, STAR = px(TREE * 0.3);
const tree = add(stage, 'div', 'abs tree', { width: TREE + 'px', height: TREE + 'px', left: px((W - TREE) / 2) + 'px' });
tree.innerHTML = `<svg width="${TREE}" height="${TREE}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">`
  + '<path pathLength="1" d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z"/>'
  + '<path pathLength="1" d="M12 22v-3"/></svg>';
const treeStrokes = [...tree.querySelectorAll('path')];
const star = add(stage, 'div', 'abs star', { width: STAR + 'px', height: STAR + 'px', left: px((W - STAR) / 2) + 'px' });
// Το χρυσό του σκούρου θέματος (--warning στο [data-mode="dark"]): στο φωτεινό το ίδιο token είναι χάλκινο.
star.dataset.mode = 'dark';
star.innerHTML = `<svg width="${STAR}" height="${STAR}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">`
  + '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/></svg>';
const endT = add(stage, 'div', 'abs endt', { left: '64px', width: (W - 128) + 'px', fontSize: L.endT + 'px' }, C.endTitle);
const endS = add(stage, 'div', 'abs ends', { left: '64px', width: (W - 128) + 'px', fontSize: L.endS + 'px' });
glued(endS, tokens(C.endSub));
// Δεύτερη κάρτα: η υπογραφή και η πρόσκληση.
const endLogo = add(stage, 'img', 'abs', { width: L.logoW + 'px', left: px((W - L.logoW) / 2) + 'px' }); endLogo.src = '/brand/properwise-logotypo-skouro.svg';
const ctaL = add(stage, 'div', 'abs ctal', { left: '64px', width: (W - 128) + 'px', fontSize: L.ctaL + 'px' });
glued(ctaL, tokens(C.ctaLine));
const cta = add(stage, 'div', 'abs cta', { fontSize: L.cta + 'px', padding: `${px(L.cta * 0.52)}px ${px(L.cta * 1.0)}px` }, C.cta);

let loaded = '';
// Οι λωρίδες πάνω (γραμμή κατάστασης) και κάτω (ένδειξη αρχικής) παίρνουν το χρώμα της πρώτης και της τελευταίας
// γραμμής της λήψης: λευκό όταν η εφαρμογή είναι λευκή, σκιασμένο όταν το παράθυρο σκιάζει την οθόνη.
const cnv = document.createElement('canvas'); cnv.width = 1; cnv.height = 1; const cx2 = cnv.getContext('2d', { willReadFrequently: true });
const edge = new Map();
const rgbAt = (y) => { cx2.clearRect(0, 0, 1, 1); cx2.drawImage(img, 2, y, 1, 1, 0, 0, 1, 1); const [r, g, b] = cx2.getImageData(0, 0, 1, 1).data; return `rgb(${r}, ${g}, ${b})`; };
const setImg = async (name) => {
  const src = 'work/shots/' + name + '.png';
  if (loaded !== src) { loaded = src; img.src = src; await img.decode(); if (!edge.has(src)) edge.set(src, [rgbAt(0), rgbAt(img.naturalHeight - 1)]); }
  const [a, b] = edge.get(src); stTop.style.background = a; stBot.style.background = b;
};
const frameAt = (t) => {
  let i = 0; for (let k = 0; k < SHOTS.length; k++) if (SHOTS[k][0] <= t + 1e-9) i = k;
  const [t0, src] = SHOTS[i];
  if (src.startsWith('seq:')) { const fr = B.seq[src.slice(4)]; return fr[clamp(Math.floor((t - t0) * FPS + 1e-6), 0, fr.length - 1)]; }
  return B.still[src.slice(6)];
};

window.__ready = async () => {
  await document.fonts.ready; await endLogo.decode(); await brand.decode();
  brand.style.top = px(BRAND_CY - BRAND_W * brand.naturalHeight / brand.naturalWidth / 2) + 'px';
  for (const c of caps) c.el.style.top = (L.capB - c.el.offsetHeight) + 'px';
  // Το ρολόι και η μέρα: κεντραρισμένα κάθετα στο πλακίδιο ως ομάδα.
  const g = S(40), hh = CLK + g + day.offsetHeight, y0 = px((G.tile.h - hh) / 2);
  clock.style.top = y0 + 'px'; day.style.top = (y0 + CLK + g) + 'px';
  demo.style.top = px(L.demoC - demo.offsetHeight / 2) + 'px'; demo.style.left = px((W - demo.offsetWidth) / 2) + 'px';
  // Πρώτη κάρτα κλεισίματος: έλατο → ευχή → «Σε εσένα…», στο οπτικό κέντρο (λίγο πάνω από το γεωμετρικό).
  const mid = H / 2 - S(24), gA1 = S(64), gA2 = S(20);
  let y = px(mid - (TREE + gA1 + endT.offsetHeight + gA2 + endS.offsetHeight) / 2);
  tree.style.top = y + 'px'; star.style.top = px(y + TREE * 3 / 24 - STAR * 0.56) + 'px'; y += TREE + gA1;
  endT.style.top = y + 'px'; y += endT.offsetHeight + gA2; endS.style.top = y + 'px';
  // Δεύτερη κάρτα: λογότυπο → πρόσκληση → κουμπί.
  const lh = px(L.logoW * endLogo.naturalHeight / endLogo.naturalWidth), gB1 = S(72), gB2 = S(56);
  y = px(mid - (lh + gB1 + ctaL.offsetHeight + gB2 + cta.offsetHeight) / 2);
  endLogo.style.top = y + 'px'; y += lh + gB1; ctaL.style.top = y + 'px'; y += ctaL.offsetHeight + gB2;
  cta.style.top = y + 'px'; cta.style.left = px((W - cta.offsetWidth) / 2) + 'px';
};

window.render = async (t) => {
  const sig = [];
  const o = (el, v) => { v = clamp(v, 0, 1); el.style.opacity = v.toFixed(3); el.style.visibility = v <= 0.001 ? 'hidden' : 'visible'; sig.push(v.toFixed(3)); };
  const tr = (el, x, y, s = 1) => { const v = `translate(${px(x)}px, ${px(y)}px)` + (s !== 1 ? ` scale(${s.toFixed(4)})` : ''); el.style.transform = v; sig.push(v); };

  // Πλέγμα και φως: πίσω από το πλακίδιο στην ιστορία, πίσω από το κινητό όσο φαίνεται.
  const onPhone = ease(ramp(t, T.morph, 0.6)) * (1 - ease(ramp(t, T.back, 0.6)));
  const endV = ease(ramp(t, T.end, 0.4));
  o(paperAll, 1);
  o(brand, ease(ramp(t, 0.2, 0.4)) * (1 - ease(ramp(t, T.end - HALF, HALF))));

  // Υπότιτλοι, λέξη προς λέξη.
  for (const c of caps) {
    const vis = t >= c.a - 0.01 && t < c.b + 0.01;
    o(c.el, vis ? 1 - ease(ramp(t, c.b - HALF, HALF)) : 0);
    if (!vis) continue;
    c.words.forEach((w, i) => { const u = ease(ramp(t, c.a + i * 0.075, 0.24)); w.style.opacity = u.toFixed(3); w.style.transform = `translateY(${px((1 - u) * 12)}px)`; sig.push(u.toFixed(3)); });
  }

  // Το πλακίδιο: γεωμετρία από ελατήρια, περιεχόμενο σε βυθίσεις.
  const w = tw.at(t), h = th.at(t), r = trr.at(t), cy = tcy.at(t);
  const SWAPS = [T.lug, T.lug2];
  const bump = 1 - 0.03 * SWAPS.reduce((a, ts) => a + Math.exp(-(((t - ts - 0.06) / 0.12) ** 2)), 0);
  // Ορατό ως τη στιγμή που το κινητό το σκεπάζει· ξαναβγαίνει από κάτω του στην επιστροφή· σβήνει στο κλείσιμο.
  // Η αλλαγή πλακίδιο ↔ σώμα κινητού γίνεται όταν η οθόνη είναι σβηστή και τα δύο έχουν το ίδιο σχήμα: δεν φαίνεται.
  const SWAP_OUT = T.back + 0.4;
  const tileV = t < T.phoneIn ? ease(ramp(t, 0, 0.45)) : t < SWAP_OUT ? 0 : 1 - endV;
  // Η είσοδος: το πλακίδιο ανεβαίνει από 0,94 στο μέγεθός του με ελατήριο, από το πρώτο καρέ.
  const enter = 0.94 + 0.06 * stepR(t, { w: 8, z: 0.85 });
  o(tile, tileV);
  Object.assign(tile.style, { width: px(w) + 'px', height: px(h) + 'px', borderRadius: px(r) + 'px' });
  tile.style.transformOrigin = '50% 50%'; tr(tile, (W - w) / 2, cy - h / 2, bump * enter);
  sig.push(px(w), px(h), px(r));
  o(glow, 0.55 + 0.45 * onPhone); tr(glow, (W - GLOW) / 2, cy - GLOW / 2);
  // Το περιεχόμενο φεύγει πριν αλλάξει σχήμα και γυρίζει αφού καθίσει.
  const clockV = (t < T.lug ? 1 - ease(ramp(t, T.lug - HALF, HALF)) : 0) + (t >= T.back + 0.75 && t < T.lug2 ? ease(ramp(t, T.back + 0.75, 0.25)) * (1 - ease(ramp(t, T.lug2 - HALF, HALF))) : 0);
  const lugV = (t >= T.lug && t < T.morph ? ease(ramp(t, T.lug, HALF)) * (1 - ease(ramp(t, T.morph - 0.05, 0.15))) : 0) + (t >= T.lug2 ? ease(ramp(t, T.lug2, HALF)) : 0);
  o(clockL, clockV); o(lugL, lugV);
  // Το ρολόι δείχνει την ώρα της γραμμής κατάστασης: 10:00 πριν από το κινητό, 10:04 μετά.
  const ru = t >= T.back ? 1 : 0;
  const chs = [...clkCh, dg];
  chs.forEach((e, i) => { const u = ease(ramp(t, 0.12 + i * 0.06, 0.5)); e.style.transform = `translateY(${((1 - u) * CLK * 0.22).toFixed(1)}px)`; e.style.opacity = u.toFixed(3); sig.push(u.toFixed(3)); });
  const dayU = ease(ramp(t, 0.5, 0.5)); day.style.opacity = dayU.toFixed(3); day.style.transform = `translateY(${((1 - dayU) * 16).toFixed(1)}px)`;
  if (t > 0.6) { const cu = 0.42 + 0.58 * (0.5 + 0.5 * Math.cos(2 * Math.PI * (t - 0.6))); colon.style.opacity = cu.toFixed(3); sig.push(cu.toFixed(3)); }
  col.style.transform = `translateY(${-px(ru * CLK)}px)`; dOld.style.opacity = (1 - ru).toFixed(3); dNew.style.opacity = ru.toFixed(3); sig.push(ru.toFixed(3));
  // Η βαλίτσα ζωγραφίζεται την πρώτη φορά· τη δεύτερη είναι ήδη εκεί, με το ✓.
  const du = t < T.lug2 ? ease(ramp(t, T.lug + 0.05, 0.9)) : 1;
  strokes.forEach((s, i) => { const u = clamp(du * 1.25 - i * 0.06, 0, 1); s.style.strokeDasharray = '1 1'; s.style.strokeDashoffset = (1 - u).toFixed(4); });
  sig.push(du.toFixed(3));
  lug.style.left = (t < T.lug2 ? LUG_X1 : LUG_X2) + 'px';
  const gu = ease(ramp(t, T.gift, 0.7));
  o(gift, t >= T.gift ? ease(ramp(t, T.gift, 0.1)) : 0);
  giftStrokes.forEach((s, i) => { const u = clamp(gu * 1.3 - i * 0.1, 0, 1); s.style.strokeDasharray = '1 1'; s.style.strokeDashoffset = (1 - u).toFixed(4); });
  sig.push(gu.toFixed(3));

  // Το κινητό: η λευκή οθόνη έχει το σχήμα του πλακιδίου τη στιγμή της αλλαγής· στεφάνη και πλαίσιο μεγαλώνουν γύρω
  // της, μετά ανάβει η οθόνη. Στην επιστροφή ανάποδα.
  const phOn = t >= T.phoneIn && t < SWAP_OUT;
  const phV = t < T.back ? ease(ramp(t, T.phoneIn + 0.22, 0.3)) : 1 - ease(ramp(t, T.back, 0.2));
  const bz = t < T.back ? ease(ramp(t, T.phoneIn, 0.4)) : 1 - ease(ramp(t, T.back + 0.08, 0.3));
  const Eb = PT.bez * K * bz, Ef = EDGE * bz;
  Object.assign(bezel.style, { left: (-Eb).toFixed(2) + 'px', top: (-Eb).toFixed(2) + 'px', width: (SW + 2 * Eb).toFixed(2) + 'px', height: (SH + 2 * Eb).toFixed(2) + 'px', borderRadius: (SR + Eb).toFixed(2) + 'px' });
  Object.assign(frame.style, { left: (-Ef).toFixed(2) + 'px', top: (-Ef).toFixed(2) + 'px', width: (SW + 2 * Ef).toFixed(2) + 'px', height: (SH + 2 * Ef).toFixed(2) + 'px', borderRadius: (SR + Ef).toFixed(2) + 'px',
    boxShadow: `inset 0 0 0 ${(1.2 * bz).toFixed(2)}px color-mix(in srgb, var(--mkt-bg-surface) 30%, transparent),`
      + ` 0 ${px(4 * bz)}px ${px(10 * bz)}px -2px color-mix(in srgb, var(--mkt-text-primary) ${(26 * bz).toFixed(1)}%, transparent),`
      + ` 0 ${px(60 * bz)}px ${px(120 * bz)}px -${px(40 * bz)}px color-mix(in srgb, var(--mkt-text-primary) ${(40 * bz).toFixed(1)}%, transparent)` });
  for (const b of BTN) { b.el.style.left = (b.side === 'l' ? -Ef - 2.6 * K : SW + Ef - 1.4 * K).toFixed(2) + 'px'; o(b.el, bz); }
  sig.push(Eb.toFixed(2));
  o(dev, phOn ? 1 : 0); o(app, phV); o(island, ease(ramp(t, T.phoneIn + 0.12, 0.25)) * (t < T.back ? 1 : 1 - ease(ramp(t, T.back + 0.04, 0.2)))); o(homeI, phV); o(glass, bz);
  let mi = 0; for (const m of MIN_AT) if (t >= m) mi++;
  const hm = C.clockFrom.slice(0, -1) + String(Math.min(d0 + mi, d1)); if (sbTime.textContent !== hm) sbTime.textContent = hm; sig.push(hm);
  o(demo, win(t, T.phoneIn + 0.3, T.back, 0.3));
  // Η ειδοποίηση κατεβαίνει με ελατήριο, κάθεται, ανεβαίνει και φεύγει.
  const nIn = stepR(t - T.notifIn, { w: 13, z: 0.82 }), nOut = ease(ramp(t, T.notifOut, 0.35));
  const ny = (-NB.h - 12) * K + (NB.y + NB.h + 12) * K * nIn - (NB.y + NB.h + 12) * K * nOut;
  o(notif, t >= T.notifIn && t < T.notifOut + 0.4 ? 1 - ease(ramp(t, T.notifOut, 0.22)) : 0);
  notif.style.transform = `translateY(${ny.toFixed(2)}px) scale(${(0.97 + 0.03 * nIn).toFixed(4)})`; sig.push(ny.toFixed(2));
  await setImg(frameAt(t)); sig.push(loaded);
  // Το σημείο που μένει ακίνητο: η πάνω άκρη του κινητού (VTOP). F = VTOP + (VC − VTOP) / s.
  const zs = CLEAN ? CLEAN_Z : cs.at(t), zf = VTOP + (VC - VTOP) / zs;
  cam.style.transform = `translate(${(W / 2 - W / 2 * zs).toFixed(2)}px, ${(VC - zf * zs).toFixed(2)}px) scale(${zs.toFixed(4)})`;
  sig.push(zs.toFixed(4), zf.toFixed(2));
  // Δάχτυλο: φτάνει 0,8″ πριν, πατά, φεύγει.
  let tv = 0, tx = 0, ty = 0, ts = 1, rv = 0, rs = 1;
  for (const [tc, target, fx = 0.5, fy = 0.5] of TAPS) {
    if (t < tc - 0.8 || t > tc + 0.8) continue;
    const q = B[target]; const [sx, sy] = toStage(q[0] + q[2] * fx, q[1] + q[3] * fy);
    const u = stepR(t - (tc - 0.8), { w: 9, z: 1 }); tx = sx + 28 * K * (1 - u); ty = sy + 48 * K * (1 - u);
    tv = ease(ramp(t, tc - 0.8, 0.3)) * (1 - ease(ramp(t, tc + 0.3, 0.25)));
    ts = 1 - 0.12 * Math.exp(-(((t - tc) / 0.06) ** 2));
    if (t >= tc) { const k = (t - tc) / 0.4; if (k < 1) { rv = (1 - k) * 0.6; rs = 1 + k * 0.7; } }
  }
  o(touch, tv * phV); tr(touch, tx - TOUCH / 2, ty - TOUCH / 2, ts);
  o(ripple, rv * tv * phV); tr(ripple, tx - TOUCH / 2, ty - TOUCH / 2, rs);
  let rgv = 0;
  for (const [a, b, target, row] of RINGS) {
    const v = win(t, a, b, 0.25); if (v <= 0) continue;
    // Γραμμές: όλο το πλάτος του περιεχομένου (16 pt από κάθε άκρη) με 8 pt αέρα. Φράση: χάπι γύρω από τις λέξεις,
    // 11 pt δεξιά και αριστερά, 6 pt πάνω και κάτω: το χάπι αφήνει 5 pt ως την άκρη της οθόνης.
    const q = B[target], padY = row ? 4 : 6, padX = 11;
    // Οπτική διόρθωση: η τελεία του τέλους αφήνει κενό δεξιά της μέσα στο πλάτος του κειμένου (−3 pt).
    const x0 = row ? 8 : q[0] - padX, x1 = row ? FILM.vw - 8 : q[0] + q[2] + padX - 3;
    const [sx, sy] = toStage(x0, q[1] - padY);
    const [ex, ey] = toStage(x1, q[1] + q[3] + padY);
    Object.assign(ring.style, { width: (ex - sx).toFixed(2) + 'px', height: (ey - sy).toFixed(2) + 'px', borderRadius: (row ? 16 * K : (ey - sy) / 2).toFixed(2) + 'px' });
    ring.style.borderWidth = (2.5 / zs).toFixed(2) + 'px';
    ring.style.transform = `translate(${sx.toFixed(2)}px, ${sy.toFixed(2)}px)`; rgv = v; sig.push(target, sx.toFixed(2), sy.toFixed(2));
  }
  o(ring, rgv * phV);

  // Κλείσιμο, πρώτη κάρτα: το έλατο ζωγραφίζεται, το αστέρι ανάβει, μετά η ευχή. Φεύγει σε βύθιση πριν από τη δεύτερη.
  const e0 = T.end + 0.2, st = T.endStep, outA = 1 - ease(ramp(t, T.endB - HALF, HALF));
  const tu = ease(ramp(t, e0, 1.0));
  o(tree, (t >= e0 ? ease(ramp(t, e0, 0.12)) : 0) * outA);
  treeStrokes.forEach((s, i) => { const u = clamp(tu * 1.15 - i * 0.15, 0, 1); s.style.strokeDasharray = '1 1'; s.style.strokeDashoffset = (1 - u).toFixed(4); });
  const sa = e0 + 0.85, su = stepR(t - sa, { w: 15, z: 0.6 });
  o(star, (t >= sa ? ease(ramp(t, sa, 0.12)) : 0) * outA); star.style.transform = `scale(${(0.3 + 0.7 * su).toFixed(4)})`; sig.push(tu.toFixed(3), su.toFixed(3));
  [endT, endS].forEach((e, i) => { const a = e0 + 0.55 + i * st; o(e, ease(ramp(t, a, 0.45)) * outA); tr(e, 0, (1 - ease(ramp(t, a, 0.6))) * 14); });
  // Δεύτερη κάρτα: λογότυπο, πρόσκληση, κουμπί.
  [endLogo, ctaL, cta].forEach((e, i) => { const a = T.endB + 0.05 + i * st; o(e, ease(ramp(t, a, 0.45))); tr(e, 0, (1 - ease(ramp(t, a, 0.6))) * 14); });
  if (CLEAN) for (const e of [...caps.map((c) => c.el), brand, demo]) e.style.opacity = '0';
  return sig.join('|');
};
window.qaLayout = () => {
  const r = (e) => { const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; };
  const vis = (e) => e.style.visibility !== 'hidden' && +e.style.opacity > 0.5;
  return { phone: vis(dev) ? r(dev) : null, caps: caps.filter((c) => vis(c.el)).map((c) => ({ key: c.key, ...r(c.el) })) };
};
})();
