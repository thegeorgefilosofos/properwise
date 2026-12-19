// «Το τελευταίο Σάββατο» (19/12/2026). Η μηχανή της ταινίας, κατά τους κανόνες του kinisi:
//   · ένα σχήμα (το «πλακίδιο») γίνεται ρολόι 10:00 → βαλίτσα → κινητό → ρολόι 10:04 → βαλίτσα με το δώρο·
//   · στο κλείσιμο ζωγραφίζεται ένα έλατο με το αστέρι του·
//   · κάθε αλλαγή περιεχομένου μέσα σε βύθιση 8 καρέ (4 κάτω, 4 πάνω), ποτέ δύο κείμενα μαζί·
//   · ελατήρια κλειστής μορφής, χωρίς αναπήδηση· ακέραια px όταν φαίνεται κείμενο·
//   · οι οθόνες του κινητού είναι μία συνεχής λήψη της εφαρμογής (capture.mjs), χωρίς κανένα κόψιμο.
// Ολα τα στυλ από το t μέσα στη window.render(t): καμία μετάβαση CSS, κανένας χρονομετρητής, κανένα Math.random/Date.now.
(() => {
const FILM = window.FILM, C = FILM.COPY, B = FILM.boxes;
const fmt = new URLSearchParams(location.search).get('f') === '45' ? '45' : '916';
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
  c6: [18.4, 22.6], tapEnfia: 19.9, calm: 22.2, ringCalm: [21.7, 23.3],
  back: 23.4, roll: 24.45, c7: [25.25, 27.8],
  lug2: 27.8, c8: [27.8, 29.9], gift: 28.25,
  end: 29.9, endStep: 0.32, dur: 34,
};
window.FILM_DUR = T.dur;

// ── Το πλέγμα των δύο κάδρων ──
const L = fmt === '916'
// Ενα πλέγμα για όλη την ταινία: η λεζάντα πάντα στην ίδια ζώνη (κέντρο capC), με ένα μέγεθος· το «Δεδομένα
// επίδειξης» στο κέντρο demoC· πλακίδιο και κινητό στο ίδιο κέντρο, ώστε η μεταμόρφωση να μη «ταξιδεύει».
  ? { s: 1, capC: 364, cap: 60, demoC: 516, demo: 22, phoneY: 560, scrW: 640, BEZ: 14, tileW: 760, tileH: 720,
      tree: 260, endLogoW: 400, endMid: 900, endT: 92, endS: 48, cta: 44 }
  : { s: 0.8, capC: 172, cap: 48, demoC: 292, demo: 18, phoneY: 326, scrW: 500, BEZ: 12, tileW: 600, tileH: 560,
      tree: 200, endLogoW: 340, endMid: 650, endT: 84, endS: 44, cta: 40 };
const S = (v) => px(v * L.s);
const scrH = px(L.scrW * FILM.vh / FILM.vw), PW = L.scrW + 2 * L.BEZ, PH = scrH + 2 * L.BEZ, PX = (W - PW) / 2;
if (PX !== Math.floor(PX)) throw new Error('το πλάτος του κινητού πρέπει να είναι ζυγό');
const PR = px(PW * 0.13);

const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
const paper = (mask) => add(stage, 'div', 'abs paper', { left: '0', top: '0', width: W + 'px', height: H + 'px', WebkitMaskImage: mask, maskImage: mask });
const CY = L.phoneY + PH / 2, CYP = (100 * CY / H).toFixed(1);
const paperTile = paper(`radial-gradient(58% ${fmt === '916' ? 24 : 34}% at 50% ${CYP}%, black 20%, transparent 100%)`);
const paperPhone = paper(`radial-gradient(66% ${fmt === '916' ? 36 : 46}% at 50% ${CYP}%, black 20%, transparent 100%)`);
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
  phone: { w: L.scrW, h: scrH, r: PR - L.BEZ, cy: CY },
};
const tw = new Track(G.tile.w), th = new Track(G.tile.h), trr = new Track(G.tile.r), tcy = new Track(G.tile.cy);
const go = (t, g) => { tw.to(t, g.w, SHAPE); th.to(t, g.h, SHAPE); trr.to(t, g.r, SHAPE); tcy.to(t, g.cy, SHAPE); };
go(T.morph, G.phone); go(T.back + 0.36, G.tile);
const tile = add(stage, 'div', 'abs tile');

// Το ρολόι: «10:0» σταθερό· το τελευταίο ψηφίο γλιστρά από το 0 στο 4 (10:00 → 10:04).
const CLK = S(216);
const clockL = add(tile, 'div', 'layer');
const clock = add(clockL, 'div', 'clock', { top: S(104) + 'px', fontSize: CLK + 'px' });
const fixed = C.clockFrom.slice(0, -1), d0 = +C.clockFrom.slice(-1), d1 = +C.clockTo.slice(-1);
if (C.clockTo.slice(0, -1) !== fixed || d1 < d0) throw new Error('το ρολόι αλλάζει μόνο το τελευταίο ψηφίο');
add(clock, 'span', 'fx', { height: CLK + 'px', lineHeight: CLK + 'px' }, fixed);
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
const demo = add(stage, 'div', 'abs demo', { fontSize: L.demo + 'px', padding: `${px(L.demo * 0.5)}px ${px(L.demo * 0.95)}px` }, C.demo);
const phone = add(stage, 'div', 'abs phone', { left: PX + 'px', top: '0px', width: PW + 'px', height: PH + 'px', borderRadius: PR + 'px' });
const screen = add(phone, 'div', 'abs screen', { left: L.BEZ + 'px', top: L.BEZ + 'px', width: L.scrW + 'px', height: scrH + 'px', borderRadius: (PR - L.BEZ) + 'px' });
const img = add(screen, 'img', 'abs shot', { width: L.scrW + 'px' });
const ring = add(stage, 'div', 'abs ring');
const TOUCH = 56;
const touch = add(stage, 'div', 'abs touch', { width: TOUCH + 'px', height: TOUCH + 'px' });
const ripple = add(stage, 'div', 'abs ripple', { width: TOUCH + 'px', height: TOUCH + 'px' });
const K = L.scrW / FILM.vw;
const toStage = (ax, ay) => [PX + L.BEZ + ax * K, L.phoneY + L.BEZ + ay * K];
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
const endLogo = add(stage, 'img', 'abs', { width: L.endLogoW + 'px', left: px((W - L.endLogoW) / 2) + 'px' }); endLogo.src = '/brand/properwise-logotypo-skouro.svg';
const endT = add(stage, 'div', 'abs endt', { left: '64px', width: (W - 128) + 'px', fontSize: L.endT + 'px' }, C.endTitle);
const endS = add(stage, 'div', 'abs ends', { left: '64px', width: (W - 128) + 'px', fontSize: L.endS + 'px' });
glued(endS, tokens(C.endSub));
const cta = add(stage, 'div', 'abs cta', { fontSize: L.cta + 'px', padding: `${px(L.cta * 0.5)}px ${px(L.cta * 0.9)}px` }, C.cta);

let loaded = '';
const setImg = async (name) => { const src = 'work/shots/' + name + '.png'; if (loaded !== src) { loaded = src; img.src = src; await img.decode(); } };
const frameAt = (t) => {
  let i = 0; for (let k = 0; k < SHOTS.length; k++) if (SHOTS[k][0] <= t + 1e-9) i = k;
  const [t0, src] = SHOTS[i];
  if (src.startsWith('seq:')) { const fr = B.seq[src.slice(4)]; return fr[clamp(Math.floor((t - t0) * FPS + 1e-6), 0, fr.length - 1)]; }
  return B.still[src.slice(6)];
};

window.__ready = async () => {
  await document.fonts.ready; await endLogo.decode();
  for (const c of caps) c.el.style.top = px(L.capC - c.el.offsetHeight / 2) + 'px';
  // Το ρολόι και η μέρα: κεντραρισμένα κάθετα στο πλακίδιο ως ομάδα.
  const g = S(40), hh = CLK + g + day.offsetHeight, y0 = px((G.tile.h - hh) / 2);
  clock.style.top = y0 + 'px'; day.style.top = (y0 + CLK + g) + 'px';
  // «Δεδομένα επίδειξης»: στη μέση ακριβώς ανάμεσα στον υπότιτλο και στο κινητό.
  demo.style.top = px(L.demoC - demo.offsetHeight / 2) + 'px'; demo.style.left = px((W - demo.offsetWidth) / 2) + 'px';
  // Κλείσιμο: έλατο → ευχή → υπότιτλος της ευχής· πιο κάτω η υπογραφή: λογότυπο → διεύθυνση.
  const gap = px(L.endS * 0.8), lh = px(L.endLogoW * endLogo.naturalHeight / endLogo.naturalWidth);
  const G1 = px(gap * 1.1), G2 = px(gap * 0.7), G3 = px(gap * 2.6), G4 = px(gap * 0.9);
  const tot = TREE + G1 + endT.offsetHeight + G2 + endS.offsetHeight + G3 + lh + G4 + cta.offsetHeight;
  let y = px(L.endMid - tot / 2);
  tree.style.top = y + 'px'; star.style.top = px(y + TREE * 3 / 24 - STAR * 0.56) + 'px'; y += TREE + G1;
  endT.style.top = y + 'px'; y += endT.offsetHeight + G2;
  endS.style.top = y + 'px'; y += endS.offsetHeight + G3;
  endLogo.style.top = y + 'px'; y += lh + G4; cta.style.top = y + 'px';
  cta.style.left = px((W - cta.offsetWidth) / 2) + 'px';
};

window.render = async (t) => {
  const sig = [];
  const o = (el, v) => { v = clamp(v, 0, 1); el.style.opacity = v.toFixed(3); el.style.visibility = v <= 0.001 ? 'hidden' : 'visible'; sig.push(v.toFixed(3)); };
  const tr = (el, x, y, s = 1) => { const v = `translate(${px(x)}px, ${px(y)}px)` + (s !== 1 ? ` scale(${s.toFixed(4)})` : ''); el.style.transform = v; sig.push(v); };

  // Πλέγμα και φως: πίσω από το πλακίδιο στην ιστορία, πίσω από το κινητό όσο φαίνεται.
  const onPhone = ease(ramp(t, T.morph, 0.6)) * (1 - ease(ramp(t, T.back, 0.6)));
  const endV = ease(ramp(t, T.end, 0.4));
  o(paperTile, (1 - onPhone) * (1 - endV * 0.5)); o(paperPhone, onPhone);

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
  const SWAP_OUT = T.back + 0.34;
  const tileV = t < T.phoneIn ? 1 : t < SWAP_OUT ? 0 : 1 - endV;
  o(tile, tileV);
  Object.assign(tile.style, { width: px(w) + 'px', height: px(h) + 'px', borderRadius: px(r) + 'px' });
  tile.style.transformOrigin = '50% 50%'; tr(tile, (W - w) / 2, cy - h / 2, bump);
  sig.push(px(w), px(h), px(r));
  o(glow, 0.55 + 0.45 * onPhone); tr(glow, (W - GLOW) / 2, cy - GLOW / 2);
  // Το περιεχόμενο φεύγει πριν αλλάξει σχήμα και γυρίζει αφού καθίσει.
  const clockV = (t < T.lug ? 1 - ease(ramp(t, T.lug - HALF, HALF)) : 0) + (t >= T.back + 0.75 && t < T.lug2 ? ease(ramp(t, T.back + 0.75, 0.25)) * (1 - ease(ramp(t, T.lug2 - HALF, HALF))) : 0);
  const lugV = (t >= T.lug && t < T.morph ? ease(ramp(t, T.lug, HALF)) * (1 - ease(ramp(t, T.morph - 0.05, 0.15))) : 0) + (t >= T.lug2 ? ease(ramp(t, T.lug2, HALF)) : 0);
  o(clockL, clockV); o(lugL, lugV);
  // Το ψηφίο γλιστρά από το 0 στο 4 (ακέραια θέση όταν κάθεται).
  const ru = t >= T.back ? ease(ramp(t, T.roll, 0.42)) : 0;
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

  // Το κινητό: ίδιο σχήμα με το πλακίδιο τη στιγμή που εμφανίζεται και τη στιγμή που φεύγει.
  const phOn = t >= T.phoneIn && t < SWAP_OUT;
  // Το πλαίσιο μεγαλώνει γύρω από τη λευκή οθόνη, μετά ανάβει η εφαρμογή· στην επιστροφή ανάποδα.
  const phV = t < T.back ? ease(ramp(t, T.phoneIn + 0.2, 0.3)) : 1 - ease(ramp(t, T.back, 0.2));
  const bz = t < T.back ? ease(ramp(t, T.phoneIn, 0.36)) : 1 - ease(ramp(t, T.back + 0.06, 0.26));
  const BZ = L.BEZ * bz;
  screen.style.boxShadow = `0 0 0 ${BZ.toFixed(2)}px var(--mkt-text-primary), 0 0 0 ${(BZ + 1.5).toFixed(2)}px color-mix(in srgb, var(--mkt-text-primary) 70%, var(--mkt-bg-surface)),`
    + ` 0 ${px(3 * bz)}px ${px(8 * bz)}px ${px(BZ - 3 * bz)}px color-mix(in srgb, var(--mkt-text-primary) ${(30 * bz).toFixed(1)}%, transparent),`
    + ` 0 ${px(50 * bz)}px ${px(100 * bz)}px ${px(BZ - 40 * bz)}px color-mix(in srgb, var(--mkt-text-primary) ${(42 * bz).toFixed(1)}%, transparent)`;
  sig.push(BZ.toFixed(2));
  o(phone, phOn ? 1 : 0); o(img, phV); tr(phone, 0, L.phoneY);
  o(demo, win(t, T.phoneIn + 0.3, T.back, 0.3));
  await setImg(frameAt(t)); sig.push(loaded);
  // Δάχτυλο: φτάνει 0,8″ πριν, πατά, φεύγει.
  let tv = 0, tx = 0, ty = 0, ts = 1, rv = 0, rs = 1;
  for (const [tc, target, fx = 0.5, fy = 0.5] of TAPS) {
    if (t < tc - 0.8 || t > tc + 0.8) continue;
    const q = B[target]; const [sx, sy] = toStage(q[0] + q[2] * fx, q[1] + q[3] * fy);
    const u = stepR(t - (tc - 0.8), { w: 9, z: 1 }); tx = sx + 40 * (1 - u); ty = sy + 70 * (1 - u);
    tv = ease(ramp(t, tc - 0.8, 0.3)) * (1 - ease(ramp(t, tc + 0.3, 0.25)));
    ts = 1 - 0.14 * Math.exp(-(((t - tc) / 0.05) ** 2));
    if (t >= tc) { const k = (t - tc) / 0.45; if (k < 1) { rv = (1 - k) * 0.7; rs = 1 + k * 0.9; } }
  }
  o(touch, tv * phV); tr(touch, tx - TOUCH / 2, ty - TOUCH / 2, ts);
  o(ripple, rv * tv * phV); tr(ripple, tx - TOUCH / 2, ty - TOUCH / 2, rs);
  let rgv = 0;
  for (const [a, b, target, row] of RINGS) {
    const v = win(t, a, b, 0.25); if (v <= 0) continue;
    const q = B[target], pad = row ? 4 : 6;
    const x0 = row ? 8 : q[0] - pad, x1 = row ? FILM.vw - 8 : q[0] + q[2] + pad;
    const [sx, sy] = toStage(x0, q[1] - pad);
    const [ex, ey] = toStage(x1, q[1] + q[3] + pad);
    Object.assign(ring.style, { width: px(ex - sx) + 'px', height: px(ey - sy) + 'px', borderRadius: px(row ? 16 : (ey - sy) / 2) + 'px' });
    tr(ring, sx, sy); rgv = v; sig.push(target);
  }
  o(ring, rgv * phV);

  // Κλείσιμο.
  const e0 = T.end + 0.2, st = T.endStep;
  // Το έλατο ζωγραφίζεται, το αστέρι ανάβει στην κορυφή του, μετά η ευχή και η υπογραφή.
  const tu = ease(ramp(t, e0, 1.0));
  o(tree, t >= e0 ? ease(ramp(t, e0, 0.12)) : 0);
  treeStrokes.forEach((s, i) => { const u = clamp(tu * 1.15 - i * 0.15, 0, 1); s.style.strokeDasharray = '1 1'; s.style.strokeDashoffset = (1 - u).toFixed(4); });
  const sa = e0 + 0.85, su = stepR(t - sa, { w: 15, z: 0.6 });
  o(star, t >= sa ? ease(ramp(t, sa, 0.12)) : 0); star.style.transform = `scale(${(0.3 + 0.7 * su).toFixed(4)})`; sig.push(tu.toFixed(3), su.toFixed(3));
  [endT, endS, endLogo, cta].forEach((e, i) => { const a = e0 + 0.55 + i * st; o(e, ease(ramp(t, a, 0.45))); tr(e, 0, (1 - ease(ramp(t, a, 0.6))) * 14); });
  return sig.join('|');
};
window.qaLayout = () => {
  const r = (e) => { const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; };
  const vis = (e) => e.style.visibility !== 'hidden' && +e.style.opacity > 0.5;
  return { phone: vis(phone) ? r(phone) : null, caps: caps.filter((c) => vis(c.el)).map((c) => ({ key: c.key, ...r(c.el) })) };
};
})();
