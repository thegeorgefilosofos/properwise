// «Δύο προσφορές» (22/12/2026), πέμπτη γραφή. Η μηχανή της ταινίας, κατά τους κανόνες του kinisi:
//   · αγκίστρι: ο αριθμός πρώτα, 8.332,72€ περισσότεροι τόκοι για 0,35 μονάδες (facts.json)·
//   · το πρόβλημα: δύο έγγραφα προσφορών, η τράπεζα δείχνει τη μηνιαία δόση·
//   · η λύση: ο φορητός 13″ (device.mjs) με τον δημόσιο υπολογιστή στεγαστικού, χωρίς εγγραφή (capture.mjs, 1440×866)·
//   · η αποκάλυψη: κάρτα σύγκρισης, μετά το κόστος από το billingWords, μετά το properwise.gr·
//   · κάθε αλλαγή λεζάντας σε βύθιση 8 καρέ, ποτέ δύο μαζί· ελατήρια χωρίς αναπήδηση·
//   · καμία μετάβαση CSS, κανένας χρονομετρητής, κανένα Math.random/Date.now.
(() => {
const FILM = window.FILM, C = FILM.COPY, B = FILM.boxes, F = FILM.facts, DV = FILM.device;
const fmt = new URLSearchParams(location.search).get('f') === '45' ? '45' : '916';
const W = 1080, H = fmt === '45' ? 1350 : 1920, HALF = 4 / 30;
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
const SOFT = { w: 7.5, z: 1 }, HAND = { w: 12, z: 1 }, POP = { w: 16, z: 0.95 };
const add = (parent, tag, cls, style, text) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, style || {}); if (text != null) e.textContent = text; parent.appendChild(e); return e; };


// ── Ο χρόνος (″) ──
const D = 3.8; // δύο σελίδες πριν από τα έγγραφα: ο αριθμός (από το καρέ 0) και η ερώτηση
const T0 = {
  c1: [3.02, 6.5], docsIn: 2.6, hlA: 3.8, hlB: 4.35, pan: 6.3,
  c2: [6.8, 12.45], toRateA: 7.15, clickA: 7.6, typeA: [7.8, 8.3], calcA: 8.5, coA: [8.7, 10.0],
  toRateB: 10.0, clickB: 10.35, typeB: [10.55, 11.05], calcB: 11.2, coB: [11.35, 12.45],
  c3: [12.75, 16.55], cmp: [12.8, 16.55],
  c4: [16.85, 19.9], cost: [16.9, 19.9],
  lapOut: 19.95, end: 20.1, // η προτροπή μπαίνει όσο σβήνει ο φορητός: κανένα άδειο καρέ ανάμεσα
};
const T = Object.fromEntries(Object.entries(T0).map(([kk, v]) => [kk, Array.isArray(v) ? v.map((x) => x + D) : v + D]));
Object.assign(T, { n: [-1, 3.3], nNum: -1, nB: -1, q: [3.5, 6.5], q2: 4.6, endStep: 0.2 });
// Η ευχή στο τέλος, σε δική της σελίδα, αφού κάτσει η προτροπή.
Object.assign(T, { greet: [T.end + 2.9, T.end + 6.4] }); T.dur = T.greet[1] + 0.35;
// Ολη η ταινία λίγο πιο αργή, για να προλαβαίνει ο θεατής την πληροφορία.
const SLOW = 1.12;
window.FILM_DUR = T.dur * SLOW;

// ── Το πλέγμα ──
// Η οθόνη του φορητού: 1440×936 (η σελίδα 1440×866 κάτω από 70 της γραμμής καρτελών και διεύθυνσης) σε κλίμακα k.
const L = fmt === '916'
  ? { s: 1, capB: 600, cap: 58, DEVW: 1040, LY: 668, demoY: 330, demo: 19, docW: 468, docY: 752, PAN: 1550, hookY: 950, bugY: 258, bug: 330 }
  : { s: 0.8, capB: 296, cap: 46, DEVW: 880, LY: 336, demoY: 98, demo: 16, docW: 392, docY: 352, PAN: 1150, hookY: 700, bugY: 34, bug: 250 };
const S = (v) => px(v * L.s);
const IW = 1440, IH = 936, CH = 70;
const DF = L.DEVW / DV.w, DEVH = px(DV.h * DF);
const LX = px((W - L.DEVW) / 2), LY = L.LY;
const SX = LX + px(DV.screen.x * DF), SY = LY + px(DV.screen.y * DF), SWd = px(DV.screen.w * DF), k = SWd / IW, SHd = px(IH * k);
const MM = 1 / (DV.mmPerPx * (1 / DF));
if (B.vw !== 1440 || B.vh !== 866) throw new Error('η λήψη δεν είναι 1440×866');

const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
add(stage, 'div', 'abs surface', { left: '0', top: '0', width: W + 'px', height: H + 'px' });
// Το χαρτί σχεδίου της αρχικής σελίδας (.pf-paper, --hm-grid): πλέγμα 24 εικ. της οθόνης, εδώ 48 στην πυκνότητα του βίντεο.
add(stage, 'div', 'abs paper', { left: '0', top: '0', width: W + 'px', height: H + 'px' });
const GLOW = S(1600);
const glow = add(stage, 'div', 'abs glow', { left: px((W - GLOW) / 2) + 'px', top: px(LY + SHd * 0.45 - GLOW / 2) + 'px', width: GLOW + 'px', height: GLOW + 'px' });

// ── Το αγκίστρι: ο αριθμός πρώτα. Καρέ 0 = εξώφυλλο. ──
const bug = add(stage, 'img', 'abs bug', { width: L.bug + 'px', left: px((W - L.bug) / 2) + 'px', top: L.bugY + 'px' }); bug.src = '/brand/properwise-logotypo-skouro.svg';
// Σελίδα 1: η ευχή. Σελίδα 2: η ερώτηση. Σελίδα 3: ο αριθμός (και εξώφυλλο, καρέ 0).
const greetBg = add(stage, 'div', 'abs veil', { left: '0', top: '0', width: W + 'px', height: H + 'px', zIndex: '28' });
add(greetBg, 'div', 'abs paper', { left: '0', top: '0', width: W + 'px', height: H + 'px' });
const greet = add(stage, 'div', 'abs hook', { left: '0', top: '0', width: W + 'px', zIndex: '30' });
const GSTAR = S(120);
const gstar = add(greet, 'div', 'abs star', { left: px((W - GSTAR) / 2) + 'px', width: GSTAR + 'px', height: GSTAR + 'px' });
gstar.innerHTML = `<svg width="${GSTAR}" height="${GSTAR}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path pathLength="1" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>`;
const greetT = add(greet, 'div', 'abs hookq', { left: '84px', width: (W - 168) + 'px', fontSize: S(124) + 'px' });
const greetS = add(greet, 'div', 'abs hooka', { left: '84px', width: (W - 168) + 'px', fontSize: S(56) + 'px' });
const greetW = add(greet, 'div', 'abs hookq acc', { left: '84px', width: (W - 168) + 'px', fontSize: S(64) + 'px' });
const GLOGO = S(300);
const greetL = add(greet, 'img', 'abs', { width: GLOGO + 'px', left: px((W - GLOGO) / 2) + 'px' }); greetL.src = '/brand/properwise-logotypo-skouro.svg';
const qpg = add(stage, 'div', 'abs hook', { left: '0', top: '0', width: W + 'px' });
const hookQ = add(qpg, 'div', 'abs hookq', { left: '84px', width: (W - 168) + 'px', fontSize: S(74) + 'px' });
const hookQ2 = add(qpg, 'div', 'abs hookq acc', { left: '84px', width: (W - 168) + 'px', fontSize: S(104) + 'px' });
const hook = add(stage, 'div', 'abs hook', { left: '0', top: '0', width: W + 'px' });
const hookA = add(hook, 'div', 'abs hooka', { left: '84px', width: (W - 168) + 'px', fontSize: S(58) + 'px' });
const hookN = add(hook, 'div', 'abs hookn', { left: '0', width: W + 'px', fontSize: S(196) + 'px' }, C.hookN);
const hookB = add(hook, 'div', 'abs hookq', { left: '84px', width: (W - 168) + 'px', fontSize: S(84) + 'px' });
// Τα glued/tokens ορίζονται πιο κάτω (λεζάντες): οι λέξεις μπαίνουν στο __ready.
const WORDS = {};
// Φώτα γιορτής πίσω από τις δύο πρώτες σελίδες: ντετερμινιστικά (LCG με σταθερό σπόρο), καμία τυχαιότητα.
let seed = 20261222; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const lights = add(stage, 'div', 'abs', { left: '0', top: '0', width: W + 'px', height: H + 'px', zIndex: '29' });
const FL = Array.from({ length: 46 }, (_, i) => {
  const sz = px(6 + rnd() * 26 * L.s), gold = i % 3 === 0;
  const e = add(lights, 'div', gold ? 'abs flake g' : 'abs flake', { width: sz + 'px', height: sz + 'px' });
  return { e, x: rnd() * W, y: rnd() * H, v: S(40 + rnd() * 70), a: S(10 + rnd() * 26), w: 0.6 + rnd() * 1.2, ph: rnd() * 6.28, o: 0.38 + rnd() * 0.45, sz };
});
const nglow = add(hook, 'div', 'abs nglow', { left: px(W / 2 - S(520)) + 'px', width: S(1040) + 'px', height: S(520) + 'px' });

// ── Λεζάντες ──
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
const caps = ['c1', 'c2', 'c3', 'c4'].map((key) => {
  const el = add(stage, 'div', 'abs cap', { left: '84px', width: (W - 168) + 'px', fontSize: L.cap + 'px' });
  return { el, words: glued(el, tokens(C.caps[key])), a: T[key][0], b: T[key][1] };
});

// ── Τα δύο έγγραφα ──
// Α4 σε χαρτί με υφή, όπως τα φέρνει η τράπεζα. Στο πλαίσιο η μηνιαία δόση με μαρκαδόρο: αυτό δείχνει η τράπεζα.
const DW = L.docW, DH = px(DW * 1.414), U = DW / 410;
const u = (v) => px(v * U);
const SIG = 'M2 30c6-10 12-24 18-22 5 2-6 20-1 21 6 1 10-17 15-16 4 1-3 13 2 13 5 0 8-9 12-9 3 0 1 7 5 7 6 0 14-6 24-8 7-1 14 0 22 1';
function doc(letter, rate, monthly, hlAt) {
  const el = add(stage, 'div', 'abs paperdoc', { width: DW + 'px', height: DH + 'px' });
  add(el, 'div', 'abs grain', { left: '0', top: '0', width: DW + 'px', height: DH + 'px' });
  const head = add(el, 'div', 'abs dhead', { left: u(34) + 'px', top: u(30) + 'px', gap: u(10) + 'px' });
  add(head, 'div', 'mono', { width: u(28) + 'px', height: u(28) + 'px', borderRadius: u(7) + 'px', fontSize: u(15) + 'px' }, letter);
  const hb = add(head, 'div', null);
  add(hb, 'div', 'bank', { fontSize: u(14) + 'px' }, `${C.docBank} ${letter}`);
  add(hb, 'div', 'dk', { fontSize: u(8.5) + 'px', marginTop: u(2) + 'px' }, C.docDept);
  add(el, 'div', 'abs drule', { left: u(34) + 'px', top: u(76) + 'px', width: (DW - u(68)) + 'px' });
  add(el, 'div', 'abs dtitle', { left: u(34) + 'px', top: u(94) + 'px', fontSize: u(18) + 'px' }, C.docTitle);
  add(el, 'div', 'abs dbody', { left: u(34) + 'px', top: u(124) + 'px', width: (DW - u(68)) + 'px', fontSize: u(9.5) + 'px' }, C.docIntro);
  C.docRows(rate).forEach(([kk, v], i) => {
    const y = u(168 + i * 27);
    add(el, 'div', 'abs dk', { left: u(34) + 'px', top: y + 'px', fontSize: u(11) + 'px' }, kk);
    add(el, 'div', 'abs dv', { right: u(34) + 'px', top: y + 'px', fontSize: u(11) + 'px' }, v);
    add(el, 'div', 'abs dline', { left: u(34) + 'px', top: (y + u(19)) + 'px', width: (DW - u(68)) + 'px' });
  });
  const ry = u(300);
  add(el, 'div', 'abs dratebox', { left: u(34) + 'px', top: (ry - u(12)) + 'px', width: (DW - u(68)) + 'px', height: u(68) + 'px', borderRadius: u(6) + 'px' });
  add(el, 'div', 'abs dk', { left: u(48) + 'px', top: (ry + u(14)) + 'px', fontSize: u(11) + 'px' }, C.docMonthly);
  const hl = add(el, 'div', 'abs hlmark', { right: u(36) + 'px', top: (ry - u(3)) + 'px', height: u(50) + 'px', width: u(196) + 'px', transformOrigin: '0 50%' });
  hl.dataset.mode = 'dark'; // ο χρυσός του σκούρου θέματος: ο μαρκαδόρος είναι κίτρινος, όχι μπρούντζινος
  hl.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 176 50" preserveAspectRatio="none"><path d="M3 9 Q40 4 88 6 T173 5 L175 44 Q130 47 88 45 T2 46 Z" fill="currentColor"/></svg>`;
  add(el, 'div', 'abs drate', { right: u(48) + 'px', top: ry + 'px', fontSize: u(38) + 'px' }, monthly);
  add(el, 'div', 'abs dbody', { left: u(34) + 'px', top: u(380) + 'px', width: (DW - u(68)) + 'px', fontSize: u(9.5) + 'px' }, C.docFine);
  add(el, 'div', 'abs dbody', { left: u(34) + 'px', top: u(430) + 'px', width: (DW - u(68)) + 'px', fontSize: u(9.5) + 'px' }, C.docValid);
  const sg = add(el, 'div', 'abs dsig', { left: u(34) + 'px', top: u(464) + 'px', width: u(110) + 'px', height: u(40) + 'px' });
  sg.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 110 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${SIG}"/></svg>`;
  add(el, 'div', 'abs dline sig', { left: u(34) + 'px', top: u(506) + 'px', width: u(150) + 'px' });
  add(el, 'div', 'abs dk', { left: u(34) + 'px', top: u(512) + 'px', fontSize: u(9) + 'px' }, C.docSignBank);
  add(el, 'div', 'abs dline sig', { right: u(34) + 'px', top: u(506) + 'px', width: u(150) + 'px' });
  add(el, 'div', 'abs dk', { right: u(34) + 'px', top: u(512) + 'px', fontSize: u(9) + 'px', textAlign: 'right' }, C.docSign);
  add(el, 'div', 'abs dfoot', { left: u(34) + 'px', bottom: u(20) + 'px', width: (DW - u(68)) + 'px', fontSize: u(7.5) + 'px' }, C.docFoot);
  return { el, hl, hlAt };
}
const docs = [doc(C.offerA, F.rateA, F.monthlyA, T.hlA), doc(C.offerB, F.rateB, F.monthlyB, T.hlB)];
const GAP = S(22);
const DOCPOS = [
  { x: W / 2 - DW - GAP / 2, y: L.docY, r: -1.6 },
  { x: W / 2 + GAP / 2, y: L.docY + S(26), r: 1.2 },
];
const DIN = S(300);
const docIn = [new Track(DIN), new Track(DIN + S(40))]; docIn[0].to(T.docsIn, 0, SOFT); docIn[1].to(T.docsIn + 0.1, 0, SOFT);
const pan = new Track(0); pan.to(T.pan, 1, { w: 6.2, z: 1 }); pan.to(T.lapOut, 1.04, SOFT);

// ── Ο φορητός ──
const rig = add(stage, 'div', 'abs', { left: '0', top: '0', width: W + 'px', height: H + 'px', zIndex: '5' });
add(rig, 'div', 'abs ao', { left: px(W / 2 - L.DEVW * 0.56) + 'px', top: px(LY + DEVH - S(70)) + 'px', width: px(L.DEVW * 1.12) + 'px', height: S(90) + 'px' });
const devImg = add(rig, 'img', 'abs', { left: LX + 'px', top: LY + 'px', width: L.DEVW + 'px', height: DEVH + 'px' }); devImg.src = 'work/device.png';
const RAD = px(DV.radius * MM);
const screen = add(rig, 'div', 'abs screen', { left: SX + 'px', top: SY + 'px', width: SWd + 'px', height: SHd + 'px', borderRadius: `${RAD}px ${RAD}px 0 0` });
const NW = px(DV.notch.w * MM), NH = px(DV.notch.h * MM);
const notch = add(rig, 'div', 'abs notch', { left: px(SX + SWd / 2 - NW / 2) + 'px', top: (SY - 1) + 'px', width: NW + 'px', height: (NH + 1) + 'px', borderRadius: `0 0 ${px(NH * 0.45)}px ${px(NH * 0.45)}px` });
add(notch, 'div', 'abs cam', { left: px(NW / 2 - NH * 0.2) + 'px', top: px(NH * 0.3) + 'px', width: px(NH * 0.4) + 'px', height: px(NH * 0.4) + 'px' });
const inner = add(screen, 'div', 'inner', { width: IW + 'px', height: IH + 'px', transform: `scale(${k})` });
add(screen, 'div', 'abs glass', { left: '0', top: '0', width: SWd + 'px', height: SHd + 'px' });

// ── Ο φυλλομετρητής (γενικός, χωρίς σήμα): μία καρτέλα, η δημόσια σελίδα του υπολογιστή ──
const chrome = add(inner, 'div', 'abs bchrome', { left: '0', top: '0', width: IW + 'px', height: CH + 'px', zIndex: '50' });
const tabs = add(chrome, 'div', 'abs btabs', { left: '0', top: '0', width: IW + 'px', height: '34px' });
for (let i = 0; i < 3; i++) add(tabs, 'div', 'abs wdot', { left: (16 + i * 20) + 'px', top: '11px' });
const tab = add(tabs, 'div', 'abs btab', { left: '84px', top: '5px', width: '270px', height: '29px' });
const tabIcon = add(tab, 'img', 'abs', { left: '12px', top: '7px', width: '15px', height: '15px', borderRadius: '3px' }); tabIcon.src = '/brand/properwise-eikonidio-lefko-fonto.svg';
add(tab, 'div', 'abs btabt', { left: '34px', top: '7px', width: '210px' }, C.tabSite);
add(tab, 'div', 'abs btabx', { right: '10px', top: '7px' }, '×');
add(tabs, 'div', 'abs bplus', { left: '364px', top: '6px' }, '+');
const tool = add(chrome, 'div', 'abs btool', { left: '0', top: '34px', width: IW + 'px', height: '36px' });
const nav = add(tool, 'div', 'abs bnav', { left: '14px', top: '7px' });
nav.innerHTML = '<svg width="80" height="22" viewBox="0 0 80 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5l-6 6 6 6"/><path d="M36 5l6 6-6 6"/><path d="M70 6a6 6 0 1 0 2 5"/><path d="M72 3v4h-4"/></svg>';
const bar = add(tool, 'div', 'abs bbar', { left: '112px', top: '4px', width: (IW - 224) + 'px', height: '28px' });
const lock = add(bar, 'div', 'abs block', { left: '12px', top: '6px' });
lock.innerHTML = '<svg width="13" height="15" viewBox="0 0 13 15" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="1.5" y="6.5" width="10" height="7.5" rx="1.5"/><path d="M3.8 6.5V4.5a2.7 2.7 0 0 1 5.4 0v2"/></svg>';
const urlText = add(bar, 'div', 'abs burl', { left: '34px', top: '5px' }, C.urlSite);
urlText.style.color = 'var(--text-primary)';

// Οι σελίδες: κενό πεδίο, με 3,10, με 3,45. Αλλάζουν μόνο οι αριθμοί, άρα σβήνουν γρήγορα η μία στην άλλη.
const shot = (nm) => { const e = add(inner, 'img', 'shot', { top: CH + 'px', width: IW + 'px', height: (IH - CH) + 'px' }); e.src = `work/shots/${nm}.png`; return e; };
const SH = { c0: shot('calc-0'), ca: shot('calc-a'), cb: shot('calc-b') };
// Το πεδίο του επιτοκίου την ώρα που γράφεται: λευκό πάνω από την τιμή της λήψης, το κείμενο, ο δρομέας κειμένου.
const RB = B.calcRate, FW = RB[2] - 56; // χωρίς το «%» στα δεξιά
const rfield = add(inner, 'div', 'abs rfield', { left: (RB[0] + 1) + 'px', top: (RB[1] + CH + 1) + 'px', width: FW + 'px', height: (RB[3] - 2) + 'px', zIndex: '40' });
const rftext = add(rfield, 'span', 'abs rftext', { left: '14px', top: '11px' });
const rfcaret = add(rfield, 'div', 'abs rfcaret', { top: '11px', height: '22px' });
const rfocus = add(inner, 'div', 'abs rfocus', { left: (RB[0] - 3) + 'px', top: (RB[1] + CH - 3) + 'px', width: (RB[2] + 6) + 'px', height: (RB[3] + 6) + 'px', zIndex: '41' });

// Ο δείκτης, σε συντεταγμένες της οθόνης 1440×936.
const rip = add(inner, 'div', 'abs ripple', { zIndex: '80' });
const cur = add(inner, 'div', 'abs cursor', { zIndex: '90' });
cur.innerHTML = '<svg width="34" height="46" viewBox="0 0 15 20"><path d="M1 1v15.5l4-3.6 2.6 5.8 2.4-1.1-2.5-5.7h5.3z" fill="black" stroke="white" stroke-width="1.15" stroke-linejoin="round"/></svg>';
const P = (b, dx = 0.5, dy = 0.5) => [b[0] + b[2] * dx, b[1] + CH + b[3] * dy];
const cx = new Track(900), cy = new Track(640);
const moveTo = (t, [x, y]) => { cx.to(t, x, HAND); cy.to(t, y, HAND); };
moveTo(T.toRateA, P(RB, 0.34, 0.6));
moveTo(T.typeA[1] + 0.05, P(RB, 0.62, 1.6));
moveTo(T.toRateB, P(RB, 0.3, 0.6));
moveTo(T.typeB[1] + 0.05, P(RB, 0.62, 1.6));
const CLICKS = [T.clickA, T.clickB];

// ── Η μεγεθυμένη κάρτα αποτελέσματος, κομμένη από τη λήψη: δόση, σύνολο τόκων, επιτόκιο ──
const il = B.calcInterestLabel, iv = B.calcInterest, cm = B.calcMonthly;
const HERO = [cm[0], cm[1], iv[0] + iv[2] + 48 - cm[0], 150]; // δόση και σύνολο τόκων
const RING = [il[0] - 16, il[1] - 14, Math.max(il[2], iv[2]) + 32, iv[1] + iv[3] - il[1] + 28];
const CALLOUTS = [
  { a: T.coA[0], b: T.coA[1], src: 'calc-a' },
  { a: T.coB[0], b: T.coB[1], src: 'calc-b' },
];
const CO_W = W - 168, CO_MAXS = 1.75;
const callouts = CALLOUTS.map((c) => {
  const sc = Math.min(CO_MAXS, CO_W / HERO[2]), w = px(HERO[2] * sc), h = px(HERO[3] * sc);
  const el = add(stage, 'div', 'abs callout', { left: px((W - w) / 2) + 'px', top: px(SY + SHd * 0.66 - h / 2) + 'px', width: w + 'px', height: h + 'px', borderRadius: S(20) + 'px' });
  const im = add(el, 'img', 'abs', { left: px(-HERO[0] * sc) + 'px', top: px(-HERO[1] * sc) + 'px', width: px(1440 * sc) + 'px', height: px(866 * sc) + 'px', maxWidth: 'none' });
  im.src = `work/shots/${c.src}.png`;
  const rg = add(el, 'div', 'abs ring', { left: px((RING[0] - HERO[0]) * sc) + 'px', top: px((RING[1] - HERO[1]) * sc) + 'px',
    width: px(RING[2] * sc) + 'px', height: px(RING[3] * sc) + 'px', borderRadius: S(14) + 'px' });
  return { ...c, el, rg };
});

// ── Οι κάρτες της αποκάλυψης και του κόστους, πάνω από τον φορητό ──
const PW = W - 168, PX = px((W - PW) / 2);
const panel = () => add(stage, 'div', 'abs panel', { left: PX + 'px', width: PW + 'px', padding: `${S(48)}px ${S(56)}px`, borderRadius: S(28) + 'px' });
const prow = (p, l, v, cls = '') => { const r = add(p, 'div', 'prow' + cls, { fontSize: S(36) + 'px', marginTop: S(22) + 'px' }); add(r, 'div', 'pl', null, l); add(r, 'div', 'pv', null, v); return r; };
const cmpP = panel();
add(cmpP, 'div', 'pk', { fontSize: S(26) + 'px' }, C.cmpTitle);
prow(cmpP, C.cmpA, C.cmpValA); prow(cmpP, C.cmpB, C.cmpValB);
add(cmpP, 'div', 'prule', { marginTop: S(30) + 'px' });
const pd = add(cmpP, 'div', 'pdiff', { marginTop: S(26) + 'px' });
add(pd, 'div', 'pl', { fontSize: S(36) + 'px' }, C.cmpDiff);
add(pd, 'div', 'pv', { fontSize: S(96) + 'px' }, C.cmpDiffVal);
const costP = panel();
add(costP, 'div', 'pk', { fontSize: S(26) + 'px' }, C.costTool);
prow(costP, C.costToolLine, '').lastChild.remove();
add(costP, 'div', 'prule', { marginTop: S(30) + 'px' });
add(costP, 'div', 'pk', { fontSize: S(26) + 'px', marginTop: S(30) + 'px' }, C.costPlanLead);
const cr = prow(costP, C.costPlan, C.costPrice, ' pacc');
cr.lastChild.style.fontSize = S(64) + 'px';
add(costP, 'div', 'pl psub', { fontSize: S(30) + 'px', marginTop: S(8) + 'px', textAlign: 'right' }, C.costLine);
const PANELS = [{ el: cmpP, a: T.cmp[0], b: T.cmp[1] }, { el: costP, a: T.cost[0], b: T.cost[1] }];

const demo = add(stage, 'div', 'abs demo', { fontSize: L.demo + 'px', top: L.demoY + 'px' }, C.demoRates);

// ── Κλείσιμο ──
const veil = add(stage, 'div', 'abs veil', { left: '0', top: '0', width: W + 'px', height: H + 'px' });
const LOGO = fmt === '916' ? 600 : 500;
const endLogo = add(stage, 'img', 'abs', { width: LOGO + 'px', left: px((W - LOGO) / 2) + 'px' }); endLogo.src = '/brand/properwise-logotypo-skouro.svg';
const ENDT = fmt === '916' ? 92 : 80, ENDS = fmt === '916' ? 42 : 36;
const endT = add(stage, 'div', 'abs endt', { left: '84px', width: (W - 168) + 'px', fontSize: ENDT + 'px' }, C.endTitle);
const endS = add(stage, 'div', 'abs ends', { left: '84px', width: (W - 168) + 'px', fontSize: ENDS + 'px' });
glued(endS, tokens(C.endSub));
const cta = add(stage, 'div', 'abs cta', { fontSize: S(46) + 'px', padding: `${S(28)}px ${S(54)}px` }, C.cta);
const STAR = S(46);
const wish = add(stage, 'div', 'abs wish', { fontSize: S(38) + 'px', gap: S(16) + 'px' });
const star = add(wish, 'div', 'star', { width: STAR + 'px', height: STAR + 'px' });
star.innerHTML = `<svg width="${STAR}" height="${STAR}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path pathLength="1" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>`;
add(wish, 'div', null, null, C.endWish);

let sig = [];
const set = (el, prop, v) => { if (el.style[prop] !== v) el.style[prop] = v; sig.push(v); };
const txt = (el, v) => { if (el.textContent !== v) el.textContent = v; sig.push(v); };

window.__ready = async () => {
  await Promise.all([...document.images].map((im) => im.decode().catch(() => {})));
  await document.fonts.ready;
  // Κανένας τίτλος πάνω από δύο γραμμές (η αφιέρωση της ευχής σε μία): η γραμματοσειρά μικραίνει μόνο όσο χρειάζεται.
  const lines = (el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight);
  const fit = (el, max) => { let fs = parseFloat(el.style.fontSize); while (lines(el) > max + 0.2 && fs > 20) { fs *= 0.97; el.style.fontSize = fs.toFixed(1) + 'px'; } };
  for (const c of caps) fit(c.el, 2);
  // Το αγκίστρι: ο αριθμός χωρά στο πλάτος, οι τρεις γραμμές κεντραρισμένες στο L.hookY.
  const nw = hookN.scrollWidth; if (nw > W - S(110)) hookN.style.fontSize = px(S(196) * (W - S(110)) / nw) + 'px';
  for (const [nm, el, txt0] of [['gT', greetT, C.greetT], ['gS', greetS, C.greetS], ['q', hookQ, C.hookQ], ['q2', hookQ2, C.hookQ2], ['a', hookA, C.hookA], ['b', hookB, C.hookB], ['gW', greetW, C.endWish]]) WORDS[nm] = glued(el, tokens(txt0));
  for (const el of [hookQ, hookQ2, hookA, hookB, greetT, greetW]) fit(el, 2);
  fit(greetS, 1);
  const hh = (e) => e.getBoundingClientRect().height;
  const stack = (items) => { const tot = items.reduce((a2, [e, g]) => a2 + hh(e) + g, 0); let y = px(L.hookY - tot / 2); for (const [e, g] of items) { e.style.top = y + 'px'; y += hh(e) + g; } };
  stack([[gstar, S(56)], [greetT, S(30)], [greetS, S(44)], [greetW, 0]]);
  greetL.style.top = (fmt === '916' ? 1420 : 1130) + 'px';
  stack([[hookQ, S(64)], [hookQ2, 0]]);
  stack([[hookA, S(40)], [hookN, S(40)], [hookB, 0]]);
  nglow.style.top = px(parseFloat(hookN.style.top) + hh(hookN) / 2 - S(260)) + 'px';
  // Οι κάρτες: κέντρο στο μέσο της οθόνης του φορητού.
  for (const p of PANELS) { const h = p.el.getBoundingClientRect().height; p.el.style.top = px(SY + SHd * 0.55 - h / 2) + 'px'; }
  const lh = px(LOGO * endLogo.naturalHeight / endLogo.naturalWidth);
  for (const [el, base] of [[endT, ENDT], [endS, ENDS]]) { const w0 = el.scrollWidth; if (w0 > W - 120) el.style.fontSize = Math.floor(base * (W - 120) / w0) + 'px'; }
  const th = endT.getBoundingClientRect().height;
  const top = fmt === '916' ? 560 : 230;
  const ys = { logo: top, title: top + lh + S(130) };
  ys.sub = ys.title + th + S(40);
  ys.cta = ys.sub + endS.getBoundingClientRect().height + S(70);
  ys.wish = ys.cta + cta.getBoundingClientRect().height + S(110);
  endLogo.style.top = ys.logo + 'px'; endT.style.top = ys.title + 'px'; endS.style.top = ys.sub + 'px'; cta.style.top = ys.cta + 'px'; wish.style.top = ys.wish + 'px';
  for (const e of [cta, wish, demo]) { const w = e.getBoundingClientRect().width; e.style.left = px((W - w) / 2) + 'px'; }
};

window.render = (t0) => {
  sig = [];
  const t = t0 / SLOW;
  // Αγκίστρι.
  // Οι τρεις σελίδες της αρχής. Το καρέ 0 είναι το εξώφυλλο: η σελίδα του αριθμού, ολόκληρη.
  const cover = t < 1 / 60; // όλα τα υποκαρέ του καρέ 0
  const page = (el, v, dy = 0) => { set(el, 'display', v > 0 ? 'block' : 'none'); if (v > 0) { set(el, 'opacity', v.toFixed(3)); set(el, 'transform', `translateY(${px(dy)}px)`); } };
  const wordsIn = (ws, a, step = 0.05) => ws.forEach((w, i) => { const v = cover ? 1 : ease(ramp(t, a + i * step, 0.34)); set(w, 'opacity', v.toFixed(3)); set(w, 'transform', `translateY(${px((1 - v) * S(30))}px)`); });
  const rise1 = (el, a, v0 = 0) => { const v = cover ? 1 : Math.max(v0, ease(ramp(t, a, 0.45))); set(el, 'opacity', v.toFixed(3)); set(el, 'transform', `translateY(${px((1 - v) * S(28))}px)`); return v; };
  const gv = cover ? 0 : win(t, T.greet[0], T.greet[1] + 9, 0.3); // μένει ως το τελευταίο καρέ
  page(greet, gv, 0);
  set(greetBg, 'opacity', (cover ? 0 : ease(ramp(t, T.greet[0] - 0.1, 0.45))).toFixed(3));
  if (gv > 0) { const g0 = T.greet[0]; wordsIn(WORDS.gT, g0 + 0.5, 0.12); wordsIn(WORDS.gS, g0 + 0.95); wordsIn(WORDS.gW, g0 + 1.7, 0.1); rise1(greetL, g0 + 2.2); }
  if (gv > 0) { const dr = ease(ramp(t, T.greet[0] + 0.3, 1.1)); const sp = gstar.querySelector('path'); set(sp, 'strokeDasharray', '1'); set(sp, 'strokeDashoffset', (1 - dr).toFixed(4)); }
  const qv = cover ? 0 : win(t, T.q[0], T.q[1], 0.3);
  const lv = Math.max(win(t, -1, T.q[1], 0.4), win(t, T.greet[0], T.greet[1] + 1, 0.5));
  set(lights, 'display', lv > 0 ? 'block' : 'none');
  if (lv > 0) { set(lights, 'opacity', lv.toFixed(3)); for (const f of FL) { const y = ((f.y + f.v * t) % (H + 60)) - 30, x = f.x + Math.sin(t * f.w + f.ph) * f.a; set(f.e, 'transform', `translate(${px(x)}px, ${px(y)}px)`); set(f.e, 'opacity', (f.o * (0.75 + 0.25 * Math.sin(t * 2.1 + f.ph))).toFixed(3)); } }
  page(qpg, qv, -ease(ramp(t, T.q[1] - 0.3, 0.3)) * S(30));
  if (qv > 0) { wordsIn(WORDS.q, T.q[0] + 0.05); wordsIn(WORDS.q2, T.q2, 0.09); }
  const nv = cover ? 1 : win(t, T.n[0], T.n[1], 0.3);
  page(hook, nv, cover ? 0 : -ease(ramp(t, T.n[1] - 0.3, 0.3)) * S(30));
  if (nv > 0) {
    wordsIn(WORDS.a, T.n[0], 0.04);
    const pv0 = cover ? 1 : stepR(t - T.nNum, POP);
    set(hookN, 'opacity', (cover ? 1 : clamp(ease(ramp(t, T.nNum, 0.25)), 0, 1)).toFixed(3));
    set(hookN, 'transform', `scale(${(0.86 + 0.14 * pv0 + 0.06 * ease(ramp(Math.max(t, 0), 0, T.n[1]))).toFixed(4)})`);
    wordsIn(WORDS.b, T.nB, 0.08);
    const gl = 0.85 + 0.15 * Math.sin(Math.max(t, 0) * 3.2);
    set(nglow, 'opacity', (0.9 * gl).toFixed(3)); set(nglow, 'transform', `scale(${(0.7 + 0.3 * gl).toFixed(4)})`);
  }
  for (const c of caps) {
    const vis = t > c.a - 0.01 && t < c.b + 0.01;
    set(c.el, 'display', vis ? 'block' : 'none');
    if (!vis) continue;
    const h = c.el.getBoundingClientRect().height;
    set(c.el, 'top', px(L.capB - h) + 'px');
    const out = 1 - ease(ramp(t, c.b - HALF, HALF));
    c.words.forEach((w, i) => {
      const v = ease(ramp(t, c.a + i * 0.055, 0.32));
      set(w, 'opacity', (v * out).toFixed(3));
      set(w, 'transform', `translateY(${px((1 - v) * S(24))}px)`);
    });
  }
  // Τα έγγραφα: μπαίνουν, μαρκαδόρος στη δόση, μετά η κάμερα κατεβαίνει στον φορητό.
  const pv = pan.at(t), shift = -pv * L.PAN, endFade = 1 - ease(ramp(t, T.lapOut, 0.4));
  const docOn = pv < 0.999 && t > T.docsIn - 0.02;
  docs.forEach((d, i) => {
    const p = DOCPOS[i], off = docIn[i].at(t), fin = clamp(1 - off / DIN, 0, 1);
    set(d.el, 'display', docOn ? 'block' : 'none');
    if (!docOn) return;
    set(d.el, 'left', px(p.x) + 'px'); set(d.el, 'top', px(p.y + off + shift) + 'px');
    set(d.el, 'transform', `rotate(${p.r.toFixed(2)}deg)`);
    set(d.el, 'opacity', ease(clamp(fin * 1.6, 0, 1)).toFixed(3));
    set(d.hl, 'transform', `scaleX(${ease(ramp(t, d.hlAt, 0.5)).toFixed(4)})`);
  });
  // Ο φορητός.
  const lapOff = (1 - pv) * L.PAN;
  const lapOn = lapOff < H - LY;
  set(rig, 'display', lapOn ? 'block' : 'none');
  if (lapOn) { set(rig, 'transform', `translateY(${px(lapOff)}px)`); set(rig, 'opacity', endFade.toFixed(3)); }
  set(glow, 'transform', `translateY(${px(lapOff)}px)`);
  // Οι σελίδες.
  const fa = ease(ramp(t, T.calcA, 0.15)), fb = ease(ramp(t, T.calcB, 0.15));
  set(SH.c0, 'opacity', '1'); set(SH.ca, 'opacity', fa.toFixed(3)); set(SH.cb, 'opacity', fb.toFixed(3));
  // Το πεδίο που γράφεται.
  const inA = t >= T.clickA && t < T.calcA + 0.15, inB = t >= T.clickB && t < T.calcB + 0.15;
  let s = '', sel = false, typing = false;
  if (inA) { const n = Math.floor(clamp((t - T.typeA[0]) / (T.typeA[1] - T.typeA[0]), 0, 1) * F.rateAField.length + 0.0001); s = F.rateAField.slice(0, n); typing = t >= T.typeA[0] && t <= T.typeA[1]; }
  if (inB) {
    if (t < T.typeB[0]) { s = F.rateAField; sel = true; }
    else { const n = Math.max(1, Math.floor(clamp((t - T.typeB[0]) / (T.typeB[1] - T.typeB[0]), 0, 1) * F.rateBField.length + 0.0001)); s = F.rateBField.slice(0, n); typing = true; }
  }
  const fOn = inA ? 1 - (t >= T.calcA ? fa : 0) : inB ? 1 - (t >= T.calcB ? fb : 0) : 0;
  set(rfield, 'opacity', fOn.toFixed(3)); txt(rftext, s);
  rftext.className = sel ? 'abs rftext sel' : 'abs rftext'; sig.push(sel);
  set(rfcaret, 'left', px(14 + rftext.getBoundingClientRect().width / k + 1) + 'px');
  set(rfcaret, 'opacity', !sel && (typing || Math.floor(t * 2.4) % 2 === 0) ? '1' : '0');
  const foc = Math.max(win(t, T.clickA, T.calcA + 0.4, 0.12), win(t, T.clickB, T.calcB + 0.4, 0.12));
  set(rfocus, 'opacity', foc.toFixed(3));
  // Ο δείκτης.
  const cOn = ease(ramp(t, T.toRateA - 0.25, 0.25)) * (1 - ease(ramp(t, T.cmp[0] - 0.1, 0.3)));
  let press = 1;
  for (const c of CLICKS) { const d = t - c; if (d > -0.08 && d < 0.18) press = Math.min(press, 1 - 0.14 * Math.sin(Math.PI * clamp((d + 0.08) / 0.26, 0, 1))); }
  set(cur, 'opacity', cOn.toFixed(3));
  set(cur, 'transform', `translate(${(cx.at(t) - 3).toFixed(1)}px, ${(cy.at(t) - 2).toFixed(1)}px) scale(${press.toFixed(3)})`);
  let ro = 0, rr = 0;
  for (const c of CLICKS) { const d = t - c; if (d >= 0 && d < 0.45) { ro = 1 - d / 0.45; rr = 14 + 46 * ease(d / 0.45); } }
  set(rip, 'opacity', ro.toFixed(3)); set(rip, 'width', px(2 * rr) + 'px'); set(rip, 'height', px(2 * rr) + 'px');
  set(rip, 'transform', `translate(${px(cx.at(t) - rr)}px, ${px(cy.at(t) - rr)}px)`);
  // Οι μεγεθυμένες κάρτες.
  for (const c of callouts) {
    const v = win(t, c.a, c.b, 0.3);
    set(c.el, 'display', v > 0 ? 'block' : 'none');
    if (v <= 0) continue;
    set(c.el, 'opacity', v.toFixed(3));
    set(c.el, 'transform', `translateY(${px((1 - v) * S(46))}px) scale(${(0.94 + 0.06 * v).toFixed(4)})`);
    const r = ease(ramp(t, c.a + 0.35, 0.3)); set(c.rg, 'opacity', r.toFixed(3)); set(c.rg, 'transform', `scale(${(1.04 - 0.04 * r).toFixed(4)})`);
  }
  for (const p of PANELS) {
    const v = win(t, p.a, p.b, 0.3);
    set(p.el, 'display', v > 0 ? 'block' : 'none');
    if (v <= 0) continue;
    set(p.el, 'opacity', v.toFixed(3));
    set(p.el, 'transform', `translateY(${px((1 - v) * S(46))}px) scale(${(0.95 + 0.05 * v).toFixed(4)})`);
  }
  set(demo, 'opacity', win(t, -1, T.lapOut, 0.3).toFixed(3));
  set(bug, 'opacity', win(t, -1, T.lapOut, 0.3).toFixed(3));
  // Κλείσιμο.
  const e = T.end, st = T.endStep;
  set(veil, 'opacity', ease(ramp(t, T.lapOut + 0.1, 0.5)).toFixed(3));
  const rise = (el, a, dy = S(30)) => { const v = ease(ramp(t, a, 0.5)); set(el, 'opacity', v.toFixed(3)); set(el, 'transform', `translateY(${px((1 - v) * dy)}px)`); };
  rise(endLogo, e); rise(endT, e + st); rise(endS, e + 2 * st); rise(cta, e + 3.4 * st); set(wish, 'display', 'none');
  const sp = star.querySelector('path'); const dr = ease(ramp(t, e + 5 * st, 0.9));
  set(sp, 'strokeDasharray', '1'); set(sp, 'strokeDashoffset', (1 - dr).toFixed(4));
  return sig.join('|');
};
})();
