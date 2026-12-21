// «Δύο προσφορές» (22/12/2026). Η μηχανή της ταινίας, κατά τους κανόνες του kinisi:
//   · αγκίστρι: δύο φύλλα προσφορών· μετά ένας φορητός χωρίς σήμα, που κρατά όλη την ιστορία ως το κλείσιμο·
//   · μέσα στην οθόνη: ουδέτερη αναζήτηση → σύνδεση → υπολογιστής δανείου → σύγκριση → προσκλήσεις (capture.mjs)·
//   · η κάμερα πλησιάζει την οθόνη με ελατήρια χωρίς αναπήδηση· κάθε αλλαγή λεζάντας μέσα σε βύθιση 8 καρέ·
//   · ποτέ δύο λεζάντες μαζί· καμία μετάβαση CSS, κανένας χρονομετρητής, κανένα Math.random/Date.now.
(() => {
const FILM = window.FILM, C = FILM.COPY, B = FILM.boxes, F = FILM.facts;
const fmt = new URLSearchParams(location.search).get('f') === '45' ? '45' : '916';
const W = 1080, H = fmt === '45' ? 1350 : 1920, FPS = 30, HALF = 4 / FPS;
const px = Math.round, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = (t, a, d) => clamp((t - a) / d, 0, 1);
const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);
const win = (t, a, b, d = HALF) => ease(ramp(t, a, d)) * (1 - ease(ramp(t, b - d, d)));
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
const CAM = { w: 9, z: 1 }, HAND = { w: 13, z: 1 }, POP = { w: 18, z: 0.92 };
const add = (parent, tag, cls, style, text) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, style || {}); if (text != null) e.textContent = text; parent.appendChild(e); return e; };

// ── Ο χρόνος (″) ──
const T = {
  c1: [-0.6, 3.3], offersOut: 3.25, lapIn: 3.35,
  c2: [3.45, 7.15], typeA: 3.95, typeB: 5.25, enter: 5.55, toRes: 6.0, clickRes: 6.55, login: 6.85,
  c3: [7.25, 10.0], toEmail: 7.3, clickEmail: 7.7, email: 7.85, toPass: 8.15, clickPass: 8.45, pass: 8.6,
  toSubmit: 8.8, clickSubmit: 9.15, loanA: 9.45,
  c4: [10.1, 14.5], ringA: [10.4, 11.7], toRate: 11.55, clickRate: 11.95, loanB: 12.2, ringB: [12.5, 14.0],
  toAdd: 13.6, clickAdd: 14.1, scen: 14.45,
  c5: [14.6, 19.3], zoomIn: 14.7, ringDiff: [15.9, 19.1],
  c6: [19.4, 23.5], ref: 19.3, ringRef: [20.7, 23.3],
  lapOut: 23.55, end: 23.95, endStep: 0.32, dur: 29.5,
};
window.FILM_DUR = T.dur;

// ── Το πλέγμα των δύο κάδρων ──
// Οθόνη του φορητού: 1280×800 της λήψης σε κλίμακα k. Λεζάντα πάντα στην ίδια ζώνη, κάτω άκρο στο capB.
const L = fmt === '916'
  ? { s: 1, capB: 640, cap: 60, SWd: 896, lapY: 770, demo: 22, offW: 400, offH: 520, offY: 800,
      logoW: 440, endT: 104, endS: 46, cta: 46 }
  : { s: 0.8, capB: 318, cap: 48, SWd: 768, lapY: 400, demo: 19, offW: 330, offH: 430, offY: 410,
      logoW: 380, endT: 88, endS: 40, cta: 40 };
const S = (v) => px(v * L.s);
const k = L.SWd / 1280, SWd = L.SWd, SHd = px(800 * k);
const BEZ = S(18), LIDW = SWd + 2 * BEZ, LIDH = SHd + 2 * BEZ + S(6);
const LX = px((W - LIDW) / 2), LY = L.lapY, SX = LX + BEZ, SY = LY + BEZ;
const BASEW = px(LIDW * 1.1), BASEH = S(26), BX = px((W - BASEW) / 2), BY = LY + LIDH;
const SCX = SX + SWd / 2, SCY = SY + SHd / 2;
const DEMO_Y = BY + BASEH + S(56);
if (FILM.boxes.vw !== 1280 || FILM.boxes.vh !== 800) throw new Error('η λήψη δεν είναι 1280×800');

const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
const mask = 'radial-gradient(115% 80% at 50% 52%, black 55%, transparent 100%)';
add(stage, 'div', 'abs paper', { left: '0', top: '0', width: W + 'px', height: H + 'px', WebkitMaskImage: mask, maskImage: mask });
const GLOW = S(1300);
const glow = add(stage, 'div', 'abs glow', { left: px((W - GLOW) / 2) + 'px', top: px(SCY - GLOW / 2) + 'px', width: GLOW + 'px', height: GLOW + 'px' });

// ── Λεζάντες λέξη προς λέξη, με κόλλα στις μικρές λέξεις ──
const GLUE = new Set(['ο', 'η', 'το', 'οι', 'τα', 'τη', 'την', 'τον', 'της', 'του', 'των', 'στο', 'στη', 'στην', 'στον', 'στα',
  'με', 'σε', 'και', 'για', 'από', 'να', 'θα', 'δεν', 'τι', 'που', 'ένα', 'έναν', 'μια', 'μία', 'μόνο']);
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
    part.split(/\s+/).filter(Boolean).forEach((w, j) => toks.push({ s: w, hl: false, attach: lead && j === 0 }));
  }
  return toks;
};
const caps = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((key) => {
  const el = add(stage, 'div', 'abs cap', { left: '90px', width: (W - 180) + 'px', fontSize: L.cap + 'px' });
  return { el, words: glued(el, tokens(C.caps[key])), a: T[key][0], b: T[key][1] };
});

// ── Οι δύο προσφορές (αγκίστρι) ──
const OG = S(36);
const offers = [[C.offerA, F.rateA], [C.offerB, F.rateB]].map(([lt, rate], i) => {
  const x = px(W / 2 + (i ? OG / 2 : -OG / 2 - L.offW));
  const el = add(stage, 'div', 'abs offer', { left: x + 'px', top: L.offY + 'px', width: L.offW + 'px', height: L.offH + 'px', borderRadius: S(36) + 'px' });
  add(el, 'div', 'abs k', { left: S(40) + 'px', top: S(44) + 'px', fontSize: S(24) + 'px' }, `${C.offer} ${lt}`);
  add(el, 'div', 'abs r', { left: S(36) + 'px', top: S(110) + 'px', fontSize: S(106) + 'px' }, rate);
  add(el, 'div', 'abs s', { left: S(40) + 'px', top: S(256) + 'px', fontSize: S(26) + 'px' }, C.offerSub);
  for (let j = 0; j < 4; j++) add(el, 'div', 'abs bar', { left: S(40) + 'px', top: S(332 + j * 40) + 'px', height: S(12) + 'px', width: px((L.offW - S(80)) * [1, 0.86, 0.94, 0.62][j]) + 'px' });
  return el;
});

// ── Ο φορητός (κάμερα: ένα σύνολο που μεγαλώνει γύρω από ένα σημείο της οθόνης) ──
const rig = add(stage, 'div', 'abs', { left: '0', top: '0', width: W + 'px', height: H + 'px', transformOrigin: '0 0' });
const base = add(rig, 'div', 'abs base', { left: BX + 'px', top: BY + 'px', width: BASEW + 'px', height: BASEH + 'px', borderRadius: `${S(4)}px ${S(4)}px ${S(22)}px ${S(22)}px` });
add(base, 'div', 'abs notch', { left: px((BASEW - S(150)) / 2) + 'px', top: '0', width: S(150) + 'px', height: S(9) + 'px', borderRadius: `0 0 ${S(9)}px ${S(9)}px` });
add(rig, 'div', 'abs lid', { left: LX + 'px', top: LY + 'px', width: LIDW + 'px', height: LIDH + 'px', borderRadius: `${S(26)}px ${S(26)}px ${S(6)}px ${S(6)}px` });
const screen = add(rig, 'div', 'abs screen', { left: SX + 'px', top: SY + 'px', width: SWd + 'px', height: SHd + 'px', borderRadius: S(6) + 'px' });
const inner = add(screen, 'div', 'inner', { transform: `scale(${k})` });
add(screen, 'div', 'abs glass', { left: '0', top: '0', width: SWd + 'px', height: SHd + 'px' });

// Η αναζήτηση: ουδέτερη σελίδα. Πρώτα ένα πεδίο στη μέση, μετά τα αποτελέσματα.
const srch = add(inner, 'div', 'srch');
const fld = add(srch, 'div', 'field', { height: '58px', fontSize: '20px', gap: '14px', padding: '0 24px' });
fld.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const qtext = add(fld, 'span', '', { whiteSpace: 'pre' });
const caret = add(fld, 'span', 'caret', { height: '24px', marginLeft: '-12px' });
const results = add(srch, 'div', 'abs', { left: '0', top: '0', width: '1280px', height: '800px' });
add(results, 'div', 'hair', { left: '0', top: '104px', width: '1280px' });
const res = add(results, 'div', 'res', { left: '64px', top: '146px', width: '700px' });
const ru = add(res, 'div', 'u'); const fav = add(ru, 'img'); fav.src = '/brand/properwise-eikonidio-lefko-fonto.svg'; add(ru, 'span', '', null, C.resUrl);
const rtitle = add(res, 'div', 't', null, C.resTitle);
add(res, 'div', 'd', null, C.resDesc);
for (let j = 0; j < 3; j++) {
  const y = 340 + j * 140;
  add(results, 'div', 'sk', { left: '64px', top: y + 'px', width: '260px', height: '14px' });
  add(results, 'div', 'sk', { left: '64px', top: (y + 30) + 'px', width: [480, 420, 520][j] + 'px', height: '20px' });
  add(results, 'div', 'sk', { left: '64px', top: (y + 66) + 'px', width: '640px', height: '12px' });
  add(results, 'div', 'sk', { left: '64px', top: (y + 88) + 'px', width: [520, 590, 460][j] + 'px', height: '12px' });
}
const fx = new Track(320), fy = new Track(352), fw = new Track(640);
fx.to(T.enter, 64, POP); fy.to(T.enter, 26, POP); fw.to(T.enter, 640, POP);

// Οι λήψεις της εφαρμογής.
const shot = (nm) => { const e = add(inner, 'img', 'shot'); e.src = `work/shots/${nm}.png`; e.style.opacity = '0'; return e; };
const SH = { login0: shot('login-0'), login1: shot('login-1'), login2: shot('login-2'), loanA: shot('loan-a'), loanB: shot('loan-b'), scen: shot('scen'), ref: shot('ref') };
const PAGES = [['srch', 0], ['login0', T.login], ['login1', T.email], ['login2', T.pass], ['loanA', T.loanA], ['loanB', T.loanB], ['scen', T.scen], ['ref', T.ref]];
// Φόρτωση σελίδας: 0,22″ σβήσιμο από πάνω. Πληκτρολόγηση (email, κωδικός, επιτόκιο): αλλαγή στο καρέ, όπως η εφαρμογή.
const INSTANT = new Set(['login1', 'login2', 'loanB']);
const scenY = new Track(90); scenY.to(T.scen, 0, POP);

// Ο δείκτης του ποντικιού και τα δαχτυλίδια, σε συντεταγμένες της λήψης.
const rip = add(inner, 'div', 'abs ripple');
const cur = add(inner, 'div', 'abs cursor');
cur.innerHTML = '<svg width="30" height="40" viewBox="0 0 15 20"><path d="M1 1v15.5l4-3.6 2.6 5.8 2.4-1.1-2.5-5.7h5.3z" fill="black" stroke="white" stroke-width="1.2" stroke-linejoin="round"/></svg>';
const mid = (b, dx = 0.5, dy = 0.5) => [b[0] + b[2] * dx, b[1] + b[3] * dy];
const rb = (b) => [b[0], b[1], b[2], b[3]];
const resBox = [64, 170, 700, 34];
const cx = new Track(900), cy = new Track(560);
const moveTo = (t, [x, y]) => { cx.to(t, x, HAND); cy.to(t, y, HAND); };
moveTo(T.toRes, mid(resBox, 0.32, 0.6));
moveTo(T.toEmail, mid(B.email, 0.3)); moveTo(T.toPass, mid(B.pass, 0.3)); moveTo(T.toSubmit, mid(B.submit, 0.46));
moveTo(T.toRate, mid(B.rate, 0.4)); moveTo(T.toAdd, mid(B.add, 0.5));
moveTo(T.scen + 0.4, [B.diff[0] + B.diff[2] + 70, B.diff[1] + B.diff[3] + 60]);
const CLICKS = [T.clickRes, T.clickEmail, T.clickPass, T.clickSubmit, T.clickRate, T.clickAdd];
const tb = B.scenTable;
const CALLOUTS = [
  { a: T.ringA[0], b: T.ringB[1], src: (t) => (t < T.loanB ? 'loan-a' : 'loan-b'), crop: [B.kpi[0] - 12, B.kpi[1] - 12, 1080 + 24, B.kpi[3] + 24], ring: B.kpi },
  { a: T.ringDiff[0] - 0.6, b: T.ringDiff[1], src: () => 'scen', crop: [tb[0], tb[1], tb[2], 176], ring: [B.diff[0] - 12, B.diff[1] + 4, B.diff[2] + 20, B.diff[3] - 8], ringFrom: T.ringDiff[0] },
  { a: T.ringRef[0], b: T.ringRef[1], src: () => 'ref', crop: [B.refYou[0] - 10, B.refYou[1] - 10, B.refYou[2] + 20, B.refYou[3] + 20], ring: null },
];
const CO_W = W - S(100), CO_MAXS = 1.75;
const callouts = CALLOUTS.map((c) => {
  const sc = Math.min(CO_MAXS, CO_W / c.crop[2]), w = px(c.crop[2] * sc), h = px(c.crop[3] * sc);
  const el = add(stage, 'div', 'abs callout', { left: px((W - w) / 2) + 'px', top: px(SY + SHd * 0.64 - h / 2) + 'px', width: w + 'px', height: h + 'px', borderRadius: S(22) + 'px' });
  const imgs = {};
  for (const nm of new Set([c.src(0), c.src(99)])) {
    const im = add(el, 'img', 'abs', { left: px(-c.crop[0] * sc) + 'px', top: px(-c.crop[1] * sc) + 'px', width: px(1280 * sc) + 'px', height: px(800 * sc) + 'px', maxWidth: 'none' });
    im.src = `work/shots/${nm}.png`; imgs[nm] = im;
  }
  const rg = c.ring ? add(el, 'div', 'abs ring', { left: px((c.ring[0] - c.crop[0]) * sc - 8) + 'px', top: px((c.ring[1] - c.crop[1]) * sc - 8) + 'px',
    width: px(c.ring[2] * sc + 16) + 'px', height: px(c.ring[3] * sc + 16) + 'px', borderRadius: S(20) + 'px' }) : null;
  return { ...c, el, imgs, rg };
});

// Η κάμερα δεν πλησιάζει: ο φορητός μένει ολόκληρος στο κάδρο (kinisi). Οι λεπτομέρειες βγαίνουν μπροστά του ως
// μεγεθυμένη κάρτα (callout), κομμένη από την ίδια λήψη.
const cz = new Track(1), cfx = new Track(640), cfy = new Track(400);
cz.to(T.lapOut, 0.86, CAM);
const lapY = new Track(H * 0.45); lapY.to(T.lapIn, 0, { w: 10, z: 1 }); lapY.to(T.lapOut, S(80), CAM);

const demo = add(stage, 'div', 'abs demo', { fontSize: L.demo + 'px', padding: `${S(14)}px ${S(24)}px` });
const demoR = add(stage, 'div', 'abs demo', { fontSize: L.demo + 'px', padding: `${S(14)}px ${S(24)}px` });
demo.textContent = C.demoRates; demoR.textContent = C.demo;

// ── Κλείσιμο ──
const endLogo = add(stage, 'img', 'abs', { width: L.logoW + 'px', left: px((W - L.logoW) / 2) + 'px' }); endLogo.src = '/brand/properwise-logotypo-skouro.svg';
const STAR = S(92);
const star = add(stage, 'div', 'abs star', { width: STAR + 'px', height: STAR + 'px', left: px((W - STAR) / 2) + 'px' });
star.innerHTML = `<svg width="${STAR}" height="${STAR}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path pathLength="1" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>`;
const ORN = S(30);
const orns = [[-0.36, 'r'], [-0.22, 'g'], [0.22, 'g'], [0.36, 'r']].map(([dx, c]) => {
  const e = add(stage, 'div', `abs orn ${c}`, { width: ORN + 'px', height: ORN + 'px', left: px(W / 2 + dx * W - ORN / 2) + 'px' });
  e.innerHTML = `<svg width="${ORN}" height="${ORN}" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="13" r="8"/><rect x="9.5" y="2.5" width="5" height="4" rx="1"/></svg>`;
  return e;
});
const endT = add(stage, 'div', 'abs endt', { left: '0', width: W + 'px', fontSize: L.endT + 'px' }, C.endTitle);
const endS = add(stage, 'div', 'abs ends', { left: '110px', width: (W - 220) + 'px', fontSize: L.endS + 'px' });
glued(endS, tokens(C.endSub));
const cta = add(stage, 'div', 'abs cta', { fontSize: L.cta + 'px', padding: `${S(28)}px ${S(54)}px` }, C.cta);

let sig = [];
const set = (el, prop, v) => { if (el.style[prop] !== v) el.style[prop] = v; sig.push(v); };

window.__ready = async () => {
  await Promise.all([...document.images].map((im) => im.decode().catch(() => {})));
  await document.fonts.ready;
  // Τα μέτρα του κλεισίματος, από τα πραγματικά ύψη.
  const lh = px(L.logoW * endLogo.naturalHeight / endLogo.naturalWidth);
  const top = fmt === '916' ? 600 : 250;
  const ys = { logo: top, star: top + lh + S(130), title: top + lh + S(130) + STAR + S(56) };
  ys.sub = ys.title + L.endT + S(44);
  const subH = endS.getBoundingClientRect().height;
  ys.cta = ys.sub + subH + S(70);
  window.__END = ys;
  endLogo.style.top = ys.logo + 'px'; star.style.top = ys.star + 'px'; endT.style.top = ys.title + 'px'; endS.style.top = ys.sub + 'px'; cta.style.top = ys.cta + 'px';
  orns.forEach((e, i) => { e.style.top = px(ys.star + STAR / 2 - ORN / 2 + [26, -8, -8, 26][i] * L.s) + 'px'; });
  const cw = cta.getBoundingClientRect().width; cta.style.left = px((W - cw) / 2) + 'px';
  for (const d of [demo, demoR]) { const w = d.getBoundingClientRect().width; d.style.left = px((W - w) / 2) + 'px'; d.style.top = DEMO_Y + 'px'; }
};

window.render = (t) => {
  sig = [];
  // Λεζάντες: λέξη λέξη από κάτω, σβήνουν όλες μαζί στη βύθιση.
  for (const c of caps) {
    const vis = t > c.a - 0.01 && t < c.b + 0.01;
    set(c.el, 'display', vis ? 'block' : 'none');
    if (!vis) continue;
    const h = c.el.getBoundingClientRect().height;
    set(c.el, 'top', px(L.capB - h) + 'px');
    const out = 1 - ease(ramp(t, c.b - HALF, HALF));
    c.words.forEach((w, i) => {
      const u = ease(ramp(t, c.a + i * 0.055, 0.32));
      set(w, 'opacity', (u * out).toFixed(3));
      set(w, 'transform', `translateY(${px((1 - u) * S(26))}px)`);
    });
  }
  // Οι προσφορές.
  offers.forEach((el, i) => {
    const u = 1, o = 1 - ease(ramp(t, T.offersOut - i * 0.04, 0.3));
    set(el, 'opacity', (u * o).toFixed(3));
    set(el, 'transform', `translateY(${px((1 - u) * S(60) + (1 - o) * S(120))}px) rotate(${((i ? 1 : -1) * 2.2 * u).toFixed(2)}deg)`);
  });
  // Ο φορητός και η κάμερα.
  const lapOn = t >= T.lapIn - 0.01;
  const lapFade = 1 - ease(ramp(t, T.lapOut, 0.32));
  set(rig, 'display', lapOn && lapFade > 0 ? 'block' : 'none');
  if (lapOn) {
    const z = cz.at(t), ox = SCX - z * (SX + cfx.at(t) * k), oy = SCY - z * (SY + cfy.at(t) * k) + lapY.at(t);
    set(rig, 'transform', `translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px) scale(${z.toFixed(4)})`);
    set(rig, 'opacity', (ease(ramp(t, T.lapIn, 0.25)) * lapFade).toFixed(3));
  }
  set(glow, 'opacity', (0.5 + 0.5 * ease(ramp(t, T.lapIn, 0.6))).toFixed(3));
  // Η σελίδα που φαίνεται.
  let cur_ = 0; PAGES.forEach(([, a], i) => { if (t >= a) cur_ = i; });
  PAGES.forEach(([nm, a], i) => {
    const el = nm === 'srch' ? srch : SH[nm];
    let o = 0;
    if (i === cur_) o = INSTANT.has(nm) ? 1 : (i === 0 ? 1 : ease(ramp(t, a, 0.22)));
    else if (i === cur_ - 1 && !INSTANT.has(PAGES[cur_][0])) o = 1; // από κάτω όσο σβήνει η νέα
    set(el, 'opacity', o.toFixed(3));
    set(el, 'zIndex', String(i));
  });
  set(SH.scen, 'transform', `translateY(${px(scenY.at(t))}px)`);
  // Η αναζήτηση: γράμμα γράμμα, μετά το πεδίο ανεβαίνει και φαίνονται τα αποτελέσματα.
  const q = C.query, nch = Math.floor(clamp((t - T.typeA) / (T.typeB - T.typeA), 0, 1) * q.length);
  qtext.textContent = q.slice(0, nch) || ' ';
  sig.push(nch);
  set(caret, 'opacity', t < T.enter && Math.floor(t * 2.4) % 2 === 0 ? '1' : (t < T.typeB && t > T.typeA ? '1' : '0'));
  set(fld, 'left', px(fx.at(t)) + 'px'); set(fld, 'top', px(fy.at(t)) + 'px'); set(fld, 'width', px(fw.at(t)) + 'px');
  const ru_ = ease(ramp(t, T.enter + 0.12, 0.35));
  set(results, 'opacity', ru_.toFixed(3)); set(results, 'transform', `translateY(${px((1 - ru_) * 24)}px)`);
  set(rtitle, 'textDecoration', t >= T.toRes + 0.35 && t < T.login ? 'underline' : 'none');
  // Ο δείκτης: φαίνεται από την αναζήτηση ως το ζουμ της σύγκρισης.
  const cOn = ease(ramp(t, T.toRes - 0.2, 0.25)) * (1 - ease(ramp(t, T.zoomIn + 0.8, 0.3)));
  let press = 1;
  for (const c of CLICKS) { const d = t - c; if (d > -0.08 && d < 0.18) press = Math.min(press, 1 - 0.14 * Math.sin(Math.PI * clamp((d + 0.08) / 0.26, 0, 1))); }
  set(cur, 'opacity', cOn.toFixed(3));
  set(cur, 'transform', `translate(${(cx.at(t) - 3).toFixed(1)}px, ${(cy.at(t) - 2).toFixed(1)}px) scale(${press.toFixed(3)})`);
  let ro = 0, rr = 0;
  for (const c of CLICKS) { const d = t - c; if (d >= 0 && d < 0.45) { ro = 1 - d / 0.45; rr = 14 + 46 * ease(d / 0.45); } }
  set(rip, 'opacity', ro.toFixed(3));
  set(rip, 'width', px(2 * rr) + 'px'); set(rip, 'height', px(2 * rr) + 'px');
  set(rip, 'transform', `translate(${px(cx.at(t) - rr)}px, ${px(cy.at(t) - rr)}px)`);
  // Οι μεγεθυμένες κάρτες: ανεβαίνουν από την οθόνη, το δαχτυλίδι κλείνει γύρω από ό,τι λέει η λεζάντα.
  for (const c of callouts) {
    const u = win(t, c.a, c.b, 0.3);
    set(c.el, 'display', u > 0 ? 'block' : 'none');
    if (u <= 0) continue;
    set(c.el, 'opacity', u.toFixed(3));
    set(c.el, 'transform', `translateY(${px((1 - u) * S(46))}px) scale(${(0.94 + 0.06 * u).toFixed(4)})`);
    const nm = c.src(t); for (const [k_, im] of Object.entries(c.imgs)) set(im, 'opacity', k_ === nm ? '1' : '0');
    if (c.rg) { const v = ease(ramp(t, (c.ringFrom ?? c.a) + 0.35, 0.3)); set(c.rg, 'opacity', v.toFixed(3)); set(c.rg, 'transform', `scale(${(1.04 - 0.04 * v).toFixed(4)})`); }
  }
  // Οι ετικέτες επίδειξης.
  set(demo, 'opacity', win(t, -1, T.c5[1], 0.3).toFixed(3));
  set(demoR, 'opacity', win(t, T.c6[0], T.c6[1], 0.3).toFixed(3));
  // Κλείσιμο: σήμα, αστέρι που ζωγραφίζεται, στολίδια, ευχή, πρόταση, κουμπί.
  const e = T.end, st = T.endStep;
  const rise = (el, a, dy = S(30)) => { const u = ease(ramp(t, a, 0.5)); set(el, 'opacity', u.toFixed(3)); set(el, 'transform', `translateY(${px((1 - u) * dy)}px)`); };
  rise(endLogo, e); rise(star, e + st, 0); rise(endT, e + 2 * st); rise(endS, e + 3 * st); rise(cta, e + 4.4 * st);
  const p = star.querySelector('path'); const dr = ease(ramp(t, e + st, 0.9));
  set(p, 'strokeDasharray', '1'); set(p, 'strokeDashoffset', (1 - dr).toFixed(4));
  orns.forEach((o, i) => { const u = ease(ramp(t, e + 1.6 * st + i * 0.08, 0.45)); set(o, 'opacity', u.toFixed(3)); set(o, 'transform', `translateY(${px((1 - u) * -S(24))}px)`); });
  return sig.join('|');
};
})();
