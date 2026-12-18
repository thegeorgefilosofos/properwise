// «Πριν από τη γιορτή» (18/12/2026). Η μηχανή της ταινίας, κατά τους κανόνες του kinisi:
//   · ένα σχήμα (η «κάρτα») γίνεται σελίδα ημερολογίου → λίστα της γιορτής → μία γραμμή → ξανά η σελίδα της γιορτής·
//   · κάθε αλλαγή περιεχομένου μέσα σε βύθιση 8 καρέ (4 κάτω, 4 πάνω), ποτέ δύο κείμενα μαζί·
//   · ελατήρια κλειστής μορφής, χωρίς αναπήδηση· ακέραια px όταν φαίνεται κείμενο·
//   · οι οθόνες του κινητού είναι λήψεις της εφαρμογής (capture.mjs), η κάμερα δεν κινείται ποτέ πάνω από κείμενο.
// Ολα τα στυλ από το t μέσα στη window.render(t): καμία μετάβαση CSS, κανένας χρονομετρητής, κανένα Math.random/Date.now.
(() => {
const FILM = window.FILM, C = FILM.COPY, B = FILM.boxes;
const Q = new URLSearchParams(location.search);
const fmt = Q.get('f') === '45' ? '45' : Q.get('f') === '169' ? '169' : '916';
const W = fmt === '169' ? 1920 : 1080, H = fmt === '45' ? 1350 : fmt === '169' ? 1080 : 1920, FPS = 30, HALF = 4 / FPS;
// 16:9: δύο στήλες. Αριστερά η εικόνα (κάρτα, κινητό) με κέντρο CX, δεξιά οι υπότιτλοι στοιχισμένοι αριστερά (CAPX, CAPW).
const WIDE = fmt === '169', CX = WIDE ? 660 : W / 2, CAPX = WIDE ? 1112 : 72, CAPW = WIDE ? 720 : W - 144;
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
const SHAPE = { w: 24, z: 0.86 }, SOFT = { w: 7, z: 1 };
// Εικονίδια Lucide (ISC), αυτούσια τα σχήματά τους.
const ICON = {
  tv: '<path d="m17 2-5 5-5-5"/><rect width="20" height="15" x="2" y="7" rx="2"/>',
  ask: '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="M4.929 4.929 19.07 19.071"/>',
  checks: '<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/>',
  key: '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
};
const svg = (k, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
const add = (parent, tag, cls, style, text) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, style || {}); if (text != null) e.textContent = text; parent.appendChild(e); return e; };

// ── Ο χρόνος (″). Μία ιδέα ανά χτύπο· οι υπότιτλοι δεν επικαλύπτονται ποτέ. ──
const T = {
  c1: [0.3, 2.6], d25: 2.9, c2: [2.6, 5.4],
  list: 5.4, li: [5.75, 6.1, 6.45, 6.8], chk: [7.0, 7.45, 7.9], c3: [5.6, 8.4], hl4: 8.7, c3b: [8.4, 10.4],
  strip: 10.4, qs: [10.8, 11.3, 11.8, 12.3], c4: [10.6, 14.6], c5: [14.6, 17.2],
  rev: 17.2, c6: [17.45, 19.2],
  rise: 19.0, c7: [19.3, 22.2], noaOpen: 19.9, send: 21.4, c8: [22.2, 25.0], c9: [25.0, 27.6],
  close: 27.6, c10: [27.8, 32.6], tapRow: 29.2, scroll: 29.9,
  exit: 32.6, c13: [32.9, 37.0], tsub: 33.5, chips: [34.0, 34.5, 35.0, 35.5],
  back: 37.0, c14: [37.2, 40.4],
  end: 40.4, endStep: 0.32, dur: 47.0,
};
window.FILM_DUR = T.dur;

// ── Το πλέγμα των δύο κάδρων ──
const L = WIDE
  ? { s: 0.8, cy: 510, stripCy: 326, capStory: 62, capPhone: 62, revCy: 450, revCap: 560, revLogo: 440, demo: 18, scrW: 400, BEZ: 12,
      trT: 76, trSub: 38, endLogoW: 440, endMid: 540, endT: 100, endS: 44, cta: 42 }
  : fmt === '916'
  ? { s: 1, cy: 760, stripCy: 520, qY: 690, qStep: 122, q: 42, capTop: 1280, capStory: 68, revCy: 720, revCap: 940, revLogo: 560,
      base: 490, capPhone: 60, demoY: 512, demo: 22, phoneY: 556, scrW: 586, BEZ: 14,
      trTop: 560, trT: 84, trSub: 42, chipY: 860, chipStep: 128, chip: 44, endLogoW: 520, endMid: 900, endT: 112, endS: 50, cta: 46 }
  : { s: 0.8, cy: 500, stripCy: 300, qY: 420, qStep: 98, q: 36, capTop: 960, capStory: 58, revCy: 470, revCap: 660, revLogo: 480,
      base: 236, capPhone: 46, demoY: 254, demo: 18, phoneY: 300, scrW: 436, BEZ: 12,
      trTop: 250, trT: 68, trSub: 36, chipY: 520, chipStep: 108, chip: 38, endLogoW: 460, endMid: 640, endT: 96, endS: 44, cta: 42 };
const S = (v) => px(v * L.s);
const scrH = px(L.scrW * FILM.vh / FILM.vw), PW = L.scrW + 2 * L.BEZ, PH = scrH + 2 * L.BEZ, PX = CX - PW / 2;
if (WIDE) { L.phoneY = px((H - PH) / 2); L.demoY = L.phoneY - 36; }
if (PX !== Math.floor(PX)) throw new Error('το πλάτος του κινητού πρέπει να είναι ζυγό');

const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
add(stage, 'div', '', { position: 'absolute', inset: '0', background: 'linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-surface) 46%, var(--bg-base) 100%)' });

// Το χαρτί σχεδίου της αρχικής σελίδας (.hc-paper, --hm-grid): πλέγμα που σβήνει με μάσκα, ώστε να μη φτάνει κάτω
// από κείμενο που διαβάζεται. Κελί 54 px (1080 / 20, γραμμή στο κέντρο), γραμμή 2 px: στην οθόνη του κινητού δίνει
// περίπου τα 24 px και την 1 γραμμή της σελίδας. Δύο φύλλα: ένα πίσω από τις κάρτες, ένα πίσω από το κινητό.
const paper = (mask) => add(stage, 'div', 'abs paper', { left: '0', top: '0', width: W + 'px', height: H + 'px', WebkitMaskImage: mask, maskImage: mask });
const paperCard = paper(WIDE ? 'radial-gradient(36% 56% at 34% 50%, black 30%, transparent 100%)' : fmt === '916' ? 'radial-gradient(62% 30% at 50% 40%, black 30%, transparent 100%)' : 'radial-gradient(64% 44% at 50% 40%, black 30%, transparent 100%)');
const paperPhone = paper(WIDE ? 'radial-gradient(30% 60% at 34% 50%, black 25%, transparent 100%)' : fmt === '916' ? 'radial-gradient(70% 36% at 50% 62%, black 25%, transparent 100%)' : 'radial-gradient(66% 46% at 50% 64%, black 25%, transparent 100%)');

// ── Υπότιτλοι ──
// Καμία μικρή λέξη στο τέλος γραμμής: άρθρα, προθέσεις και σύνδεσμοι κολλούν με την επόμενη λέξη, οι αδύναμοι τύποι
// (της, μου, σου) με την προηγούμενη. Η στίξη δεν χωρίζεται ποτέ από τη λέξη της. Ποτέ κόλλημα πάνω από κόμμα ή τελεία.
const GLUE = new Set(['ο', 'η', 'το', 'οι', 'τα', 'τη', 'την', 'τον', 'της', 'του', 'των', 'στο', 'στη', 'στην', 'στον', 'στα', 'στις', 'στους',
  'με', 'σε', 'και', 'για', 'από', 'ότι', 'να', 'θα', 'δεν', 'τι', 'όλη', 'όλα', 'ένα', 'μια', 'μία']);
const CLITIC = new Set(['της', 'του', 'μου', 'σου', 'τους']);
const bare = (w) => w.toLowerCase().replace(/[.,;:«»]/g, '');
// tokens: [{ s, hl, attach }] → λέξεις σε ομάδες χωρίς αλλαγή γραμμής μέσα τους. Επιστρέφει τα span των λέξεων.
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
  const size = mode === 'phone' ? L.capPhone : mode === 'trust' ? L.trT : L.capStory;
  const side = WIDE && mode !== 'rev';
  const el = add(stage, 'div', 'abs cap', { left: (side ? CAPX : 72) + 'px', width: (side ? CAPW : W - 144) + 'px', fontSize: size + 'px', textAlign: side ? 'left' : 'center' });
  const words = glued(el, tokens(C.caps[key]));
  return { key, mode, el, words, a: T[key][0], b: T[key][1] };
}
const caps = [
  caption('c1', 'story'), caption('c2', 'story'), caption('c3', 'story'), caption('c3b', 'story'), caption('c4', 'story'), caption('c5', 'story'),
  caption('c6', 'rev'), caption('c7', 'phone'), caption('c8', 'phone'), caption('c9', 'phone'), caption('c10', 'phone'),
  caption('c13', 'trust'), caption('c14', 'story'),
];

// ── Η κάρτα ──
const G = {
  date: { w: S(520), h: S(600), r: S(52), cy: L.cy },
  list: { w: S(940), h: S(92 + 4 * 100 + 14), r: S(36), cy: L.cy },
  strip: { w: S(940), h: S(140), r: S(36), cy: L.stripCy },
};
const cw = new Track(G.date.w), ch = new Track(G.date.h), cr = new Track(G.date.r), ccy = new Track(G.date.cy);
const go = (t, g) => { cw.to(t, g.w, SHAPE); ch.to(t, g.h, SHAPE); cr.to(t, g.r, SHAPE); ccy.to(t, g.cy, SHAPE); };
go(T.list, G.list); go(T.strip, G.strip); go(T.rev + 0.4, G.date); // η επιστροφή στη σελίδα γίνεται κρυφά
const card = add(stage, 'div', 'abs card');
function datePage(parent) {
  const l = add(parent, 'div', 'layer');
  const head = add(l, 'div', 'pg-head', { height: S(136) + 'px', lineHeight: S(136) + 'px', fontSize: S(42) + 'px' });
  const day = add(l, 'div', 'pg-day', { top: S(196) + 'px', fontSize: S(300) + 'px' });
  const year = add(l, 'div', 'pg-year', { top: S(510) + 'px', fontSize: S(38) + 'px' });
  return { l, set: (p) => { head.textContent = p.month; day.textContent = p.day; year.textContent = p.year; } };
}
const pg = datePage(card);
// Η σελίδα του ημερολογίου: σήμερα → Χριστούγεννα · στο τέλος ξανά τα Χριστούγεννα.
const PAGES = [[0, C.today], [T.d25, C.xmas], [T.back, C.xmas]];
const FLIPS = [T.d25];
const listL = add(card, 'div', 'layer');
// Η λίστα: η ίδια κάρτα με σειρές όπως οι ειδήσεις και οι δεσμεύσεις (κεφαλίδα με εικονίδιο, λεπτές γραμμές).
const lhead = add(listL, 'div', 'abs ph', { left: S(44) + 'px', top: S(34) + 'px', fontSize: S(30) + 'px', gap: S(14) + 'px' });
lhead.innerHTML = svg('checks', S(34)); add(lhead, 'span', '', null, C.listTitle);
const items = C.list.map((s, i) => {
  const r = add(listL, 'div', 'abs li lrow', { left: S(44) + 'px', right: S(44) + 'px', top: S(92 + i * 100) + 'px', height: S(100) + 'px', fontSize: S(38) + 'px', gap: S(22) + 'px' });
  const b = add(r, 'span', 'box', { width: S(40) + 'px', height: S(40) + 'px' }); add(r, 'span', 'tx', null, s);
  b.innerHTML = '<svg viewBox="0 0 24 24" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
  return { r, chk: b.firstChild };
});
const stripL = add(card, 'div', 'layer');
const strip = add(stripL, 'div', 'abs li on', { left: S(44) + 'px', top: '0px', height: S(140) + 'px', fontSize: S(38) + 'px', gap: S(22) + 'px' });
add(strip, 'span', 'box', { width: S(40) + 'px', height: S(40) + 'px' }); add(strip, 'span', '', null, C.list[3]);
// Οσα ακούει: μία κάρτα στο πλάτος της γραμμής, κάθε ερώτηση μία σειρά. Η τελευταία είναι αυτή που θα κάνει στη Νόα.
const QROW = S(100), QHEAD = S(92);
const qcard = add(stage, 'div', 'abs panel', { left: px(CX - G.strip.w / 2) + 'px', width: G.strip.w + 'px', height: (QHEAD + C.questions.length * QROW + S(14)) + 'px', borderRadius: S(36) + 'px' });
const qhead = add(qcard, 'div', 'abs ph', { left: S(44) + 'px', top: S(34) + 'px', fontSize: S(30) + 'px', gap: S(14) + 'px' });
qhead.innerHTML = svg('tv', S(34)); add(qhead, 'span', '', null, C.questionsTitle);
const qs = C.questions.map((q, i) => {
  const r = add(qcard, 'div', 'abs prow' + (i === C.questions.length - 1 ? ' key' : ''), { left: S(44) + 'px', right: S(44) + 'px', top: (QHEAD + i * QROW) + 'px', height: QROW + 'px', fontSize: S(38) + 'px', gap: S(22) + 'px' });
  r.innerHTML = `<span class="pi" style="width:${S(56)}px;height:${S(56)}px;border-radius:${S(16)}px">${svg('ask', S(30))}</span>`; add(r, 'span', '', null, q);
  return r;
});
const note = add(stage, 'div', 'abs note', { fontSize: S(40) + 'px', padding: `${S(20)}px ${S(34)}px` });
const revLogo = add(stage, 'img', 'abs', { width: L.revLogo + 'px', left: px((W - L.revLogo) / 2) + 'px' }); revLogo.src = '/brand/properwise-logotypo-skouro.svg';

// ── Το κινητό ──
const demo = add(stage, 'div', 'abs demo', { left: (WIDE ? PX : 0) + 'px', width: (WIDE ? PW : W) + 'px', top: L.demoY + 'px', fontSize: L.demo + 'px' }, C.demo);
const phone = add(stage, 'div', 'abs phone', { left: PX + 'px', top: '0px', width: PW + 'px', height: PH + 'px', borderRadius: px(PW * 0.13) + 'px' });
const screen = add(phone, 'div', 'abs screen', { left: L.BEZ + 'px', top: L.BEZ + 'px', width: L.scrW + 'px', height: scrH + 'px', borderRadius: px(PW * 0.13 - L.BEZ) + 'px' });
const img = add(screen, 'img', 'abs shot', { width: L.scrW + 'px' });
const ring = add(stage, 'div', 'abs ring');
const touch = add(stage, 'div', 'abs touch', { width: '52px', height: '52px' });
const ripple = add(stage, 'div', 'abs ripple', { width: '52px', height: '52px' });
const K = L.scrW / FILM.vw;
const toStage = (phoneY, ax, ay) => [PX + L.BEZ + ax * K, phoneY + L.BEZ + ay * K];
const SHOTS = [
  // Το πρώτο καρέ του ανοίγματος είναι κενό στην εφαρμογή (οι σειρές φεύγουν πριν μπει η κάρτα): το ':2' τα παραλείπει.
  // Μία συνεχής λήψη: η λίστα των προγραμμάτων, η Νόα από πάνω, ξανά η λίστα, η κάρτα του Σπίτι μου ΙΙΙ. Καμία βύθιση.
  [0, 'still:pList'], [T.noaOpen, 'seq:nOpen'], [T.send, 'seq:nAns'], [T.close, 'seq:nClose'], [T.tapRow, 'seq:pOpen:2'], [T.scroll, 'seq:pScroll'],
];
// [χρόνος, κουτί, fx, fy, πόσο μένει μετά το πάτημα, σβήσιμο]: το κλείσιμο φεύγει νωρίς, πριν φανεί η λίστα κάτω από το δάχτυλο.
const TAPS = [[T.send, 'nSend'], [T.close, 'nClose', 0.5, 0.5, 0.02, 0.12], [T.tapRow, 'pRowText']];
// Δαχτυλίδι γύρω από ό,τι λέει ο υπότιτλος: [από, ως, κουτί, ολόκληρη γραμμή]
const RINGS = [[T.c9[0] + 0.3, T.close - 0.2, 'nChip', false], [T.scroll + 1.0, T.exit, 'pLabel', false]];

// ── Εμπιστοσύνη ──
const tsub = add(stage, 'div', 'abs tsub', { left: CAPX + 'px', width: CAPW + 'px', fontSize: L.trSub + 'px', textAlign: WIDE ? 'left' : 'center' }, C.trustSub);
// Οι τέσσερις δεσμεύσεις: μία κάρτα, μία σειρά η καθεμία, με εικονίδιο σε πλακίδιο.
const TICONS = ['database', 'lock', 'ban', 'key'], TROW = S(116), TW = S(900);
const tcard = add(stage, 'div', 'abs panel', { left: px(CX - TW / 2) + 'px', width: TW + 'px', height: (C.trust.length * TROW + S(28)) + 'px', borderRadius: S(40) + 'px' });
const chips = C.trust.map((t, i) => {
  const r = add(tcard, 'div', 'abs prow tr', { left: S(40) + 'px', right: S(40) + 'px', top: (S(14) + i * TROW) + 'px', height: TROW + 'px', fontSize: S(40) + 'px', gap: S(28) + 'px' });
  r.innerHTML = `<span class="ti" style="width:${S(68)}px;height:${S(68)}px;border-radius:${S(20)}px">${svg(TICONS[i], S(34))}</span>`; add(r, 'span', '', null, t);
  return r;
});

// ── Κλείσιμο ──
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
  let name;
  if (src.startsWith('seq:')) { const [, sk, skip = 0] = src.split(':'); const fr = B.seq[sk].slice(+skip); name = fr[clamp(Math.floor((t - t0) * FPS + 1e-6), 0, fr.length - 1)]; }
  else if (src.startsWith('file:')) name = src.slice(5);
  else name = B.still[src.slice(6)];
  // Βύθιση της οθόνης γύρω από κάθε «fade»: η παλιά λήψη ως το T, η νέα από το T.
  let f = 1; for (const [tf, , kind] of SHOTS) if (kind === 'fade') f = Math.min(f, dipf(t, tf));
  if (i + 1 < SHOTS.length && SHOTS[i + 1][2] === 'fade' && t > SHOTS[i + 1][0] - HALF) f = Math.min(f, dipf(t, SHOTS[i + 1][0]));
  return { name, f };
};

window.__ready = async () => {
  await document.fonts.ready; await Promise.all([revLogo.decode(), endLogo.decode()]);
  for (const c of caps) {
    if (WIDE && c.mode !== 'rev' && c.mode !== 'trust') c.el.style.top = px(H / 2 - c.el.offsetHeight / 2) + 'px';
    else if (c.mode === 'phone') c.el.style.top = (L.base - c.el.offsetHeight) + 'px';
    else if (c.mode === 'rev') c.el.style.top = L.revCap + 'px';
    else if (c.mode === 'trust') c.el.style.top = L.trTop + 'px';
    else c.el.style.top = L.capTop + 'px';
  }
  const t13 = caps.find((c) => c.key === 'c13');
  if (WIDE) {
    // Τίτλος και υπότιτλος δεξιά, κεντραρισμένοι κάθετα· η κάρτα αριστερά, στο κέντρο.
    const g = px(L.trSub * 0.6), h = t13.el.offsetHeight + g + tsub.offsetHeight;
    t13.el.style.top = px(H / 2 - h / 2) + 'px';
    tsub.style.top = (t13.el.offsetTop + t13.el.offsetHeight + g) + 'px';
    tcard.style.top = px(H / 2 - tcard.offsetHeight / 2) + 'px';
  } else {
    tsub.style.top = (L.trTop + t13.el.offsetHeight + px(L.trSub * 0.6)) + 'px';
    tcard.style.top = (tsub.offsetTop + tsub.offsetHeight + S(52)) + 'px';
  }
  qcard.style.top = px(G.strip.cy + G.strip.h / 2 + S(28)) + 'px';
  revLogo.style.top = px(L.revCy - revLogo.offsetHeight / 2) + 'px';
  const gap = px(L.endS * 0.8), lh = px(L.endLogoW * endLogo.naturalHeight / endLogo.naturalWidth);
  // Ρυθμός: σήμα → τίτλος (1,3), τίτλος → φράση (0,9), φράση → κουμπί (2,0), σε μονάδες του μεγέθους της φράσης.
  const tot = lh + gap * 1.3 + endT.offsetHeight + px(gap * 0.9) + endS.offsetHeight + px(gap * 2.0) + cta.offsetHeight;
  let y = px(L.endMid - tot / 2);
  endLogo.style.top = y + 'px'; y += px(lh + gap * 1.3); endT.style.top = y + 'px'; y += endT.offsetHeight + px(gap * 0.9);
  endS.style.top = y + 'px'; y += endS.offsetHeight + px(gap * 2.0); cta.style.top = y + 'px';
  cta.style.left = px((W - cta.offsetWidth) / 2) + 'px';
};

window.render = async (t) => {
  const sig = [];
  const o = (el, v) => { v = clamp(v, 0, 1); el.style.opacity = v.toFixed(3); el.style.visibility = v <= 0.001 ? 'hidden' : 'visible'; sig.push(v.toFixed(3)); };
  const tr = (el, x, y, s = 1) => { const v = `translate(${px(x)}px, ${px(y)}px)` + (s !== 1 ? ` scale(${s.toFixed(4)})` : ''); el.style.transform = v; sig.push(v); };

  // Φωτάκια: στην ιστορία και στο κλείσιμο.
  // Το χαρτί: πίσω από τις κάρτες στην ιστορία και στο κλείσιμο, πίσω από το κινητό όσο φαίνεται.
  const onPhone = ease(ramp(t, T.rise - 0.3, 0.6)) * (1 - ease(ramp(t, T.exit, 0.5)));
  o(paperCard, 1 - onPhone); o(paperPhone, onPhone);

  // Υπότιτλοι, λέξη προς λέξη.
  for (const c of caps) {
    const out = 1 - ease(ramp(t, c.b - HALF, HALF));
    const vis = t >= c.a - 0.01 && t < c.b + 0.01;
    o(c.el, vis ? out : 0);
    if (!vis) continue;
    c.words.forEach((w, i) => { const u = ease(ramp(t, c.a + i * 0.075, 0.24)); w.style.opacity = u.toFixed(3); w.style.transform = `translateY(${px((1 - u) * 12)}px)`; sig.push(u.toFixed(3)); });
  }

  // Η κάρτα: γεωμετρία από ελατήρια, περιεχόμενο σε βυθίσεις.
  const w = cw.at(t), h = ch.at(t), r = cr.at(t), cy = ccy.at(t);
  const bump = 1 - 0.035 * FLIPS.reduce((a, tf) => a + Math.exp(-(((t - tf - 0.06) / 0.12) ** 2)), 0);
  const cardV = 1 - ease(ramp(t, T.rev, 0.3));
  const backV = ease(ramp(t, T.back, 0.4)) * (1 - ease(ramp(t, T.end, 0.3)));
  o(card, t < T.back ? cardV : backV);
  Object.assign(card.style, { width: px(w) + 'px', height: px(h) + 'px', borderRadius: px(r) + 'px' });
  tr(card, CX - w / 2, cy - h / 2, bump); card.style.transformOrigin = '50% 50%';
  sig.push(px(w), px(h), px(r));
  const IN = 0.16; // το νέο περιεχόμενο περιμένει να καθίσει το σχήμα
  o(listL, win(t, T.list + IN, T.strip));
  o(stripL, win(t, T.strip + IN, T.rev));
  let fi = 0; PAGES.forEach(([tp], k) => { if (t >= tp) fi = k; });
  const P = PAGES[fi][1];
  pg.set(P);
  let pf = Math.max(win(t, -1, T.list), t >= T.back ? backV : 0);
  for (const tf of FLIPS) pf *= dipf(t, tf);
  o(pg.l, pf);
  items.forEach((e, i) => {
    o(e.r, ease(ramp(t, T.li[i], 0.3)));
    const done = i < T.chk.length && t >= T.chk[i];
    e.r.classList.toggle('done', done); sig.push(done ? 1 : 0);
    if (i < T.chk.length) o(e.chk, ease(ramp(t, T.chk[i], 0.18)));
  });
  items[3].r.classList.toggle('on', t >= T.hl4); sig.push(t >= T.hl4 ? 1 : 0);
  // Η σημείωση κάτω από τη σελίδα: ο τίτλος της προθεσμίας, από τον κώδικα.
  note.textContent = P.note || '';
  note.style.left = px(CX - note.offsetWidth / 2) + 'px';
  tr(note, 0, G.date.cy + G.date.h / 2 + S(40));
  o(note, P.note ? pf * (t < T.list ? ease(ramp(t, T.d25 + 0.25, 0.3)) : 1) : 0); sig.push(fi);
  const qv = ease(ramp(t, T.qs[0] - 0.3, 0.35)) * (1 - ease(ramp(t, T.rev - HALF, HALF)));
  o(qcard, qv); tr(qcard, 0, (1 - ease(ramp(t, T.qs[0] - 0.3, 0.5))) * 18);
  qs.forEach((e, i) => { const u = ease(ramp(t, T.qs[i], 0.35)); o(e, u); tr(e, 0, (1 - u) * 12); });
  o(revLogo, win(t, T.rev + 0.12, T.rise, 0.3));

  // Το κινητό.
  const up = stepR(t - T.rise, { w: 6, z: 1 }), down = ease(ramp(t, T.exit, 0.55));
  const phoneY = L.phoneY + (H + 40 - L.phoneY) * (1 - up) + (H + 40 - L.phoneY) * down;
  tr(phone, 0, phoneY);
  o(phone, t < T.rise ? 0 : 1 - ease(ramp(t, T.exit + 0.3, 0.3)));
  o(demo, win(t, T.rise + 0.5, T.exit, 0.3));
  const fr = frameAt(t);
  await setImg(fr.name); img.style.opacity = fr.f.toFixed(3); sig.push(fr.name, fr.f.toFixed(3));
  // Δάχτυλο: ήσυχος δακτύλιος, φτάνει 0,7″ πριν, πατά, φεύγει.
  let tv = 0, tx = 0, ty = 0, ts = 1, rv = 0, rs = 1;
  for (const [tc, target, fx = 0.5, fy = 0.5, hold = 0.35, fade = 0.25] of TAPS) {
    if (t < tc - 0.8 || t > tc + 0.8) continue;
    const q = B[target]; const [sx, sy] = toStage(L.phoneY, q[0] + q[2] * fx, q[1] + q[3] * fy);
    const u = stepR(t - (tc - 0.8), { w: 9, z: 1 }); tx = sx + 40 * (1 - u); ty = sy + 70 * (1 - u);
    tv = ease(ramp(t, tc - 0.8, 0.3)) * (1 - ease(ramp(t, tc + hold, fade)));
    ts = 1 - 0.14 * Math.exp(-(((t - tc) / 0.05) ** 2));
    if (t >= tc) { const k = (t - tc) / 0.45; if (k < 1) { rv = (1 - k) * 0.7; rs = 1 + k * 0.9; } }
  }
  o(touch, tv); tr(touch, tx - 26, ty - 26, ts);
  o(ripple, rv * tv); tr(ripple, tx - 26, ty - 26, rs);
  let rgv = 0;
  for (const [a, b, target, row] of RINGS) {
    const v = win(t, a, b, 0.25); if (v <= 0) continue;
    const q = B[target], pad = 6;
    const x0 = row ? 8 : q[0] - pad, x1 = row ? FILM.vw - 8 : q[0] + q[2] + pad;
    const [sx, sy] = toStage(L.phoneY, x0, q[1] - pad - (row ? 4 : 0));
    const [ex, ey] = toStage(L.phoneY, x1, q[1] + q[3] + pad + (row ? 4 : 0));
    Object.assign(ring.style, { width: px(ex - sx) + 'px', height: px(ey - sy) + 'px', borderRadius: px(row ? 14 : (ey - sy) / 2) + 'px' });
    tr(ring, sx, sy); rgv = v; sig.push(target);
  }
  o(ring, rgv * (t < T.exit ? 1 : 0));

  // Εμπιστοσύνη.
  o(tsub, win(t, T.tsub, T.back, 0.3)); tr(tsub, 0, (1 - ease(ramp(t, T.tsub, 0.4))) * 12);
  o(tcard, win(t, T.chips[0] - 0.3, T.back, 0.3)); tr(tcard, 0, (1 - ease(ramp(t, T.chips[0] - 0.3, 0.5))) * 18);
  chips.forEach((e, i) => { const u = ease(ramp(t, T.chips[i], 0.35)); o(e, u); tr(e, 0, (1 - u) * 12); });

  // Κλείσιμο.
  const e0 = T.end + 0.15, st = T.endStep;
  [endLogo, endT, endS, cta].forEach((e, i) => { o(e, ease(ramp(t, e0 + i * st, 0.45))); tr(e, 0, (1 - ease(ramp(t, e0 + i * st, 0.6))) * 14); });
  return sig.join('|');
};
window.qaLayout = () => {
  const r = (e) => { const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; };
  const vis = (e) => e.style.visibility !== 'hidden' && +e.style.opacity > 0.5;
  return { phone: vis(phone) ? r(phone) : null, caps: caps.filter((c) => vis(c.el)).map((c) => ({ key: c.key, ...r(c.el) })) };
};
})();
