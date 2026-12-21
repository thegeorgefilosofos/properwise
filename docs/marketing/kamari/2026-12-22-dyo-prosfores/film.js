// «Δύο προσφορές» (22/12/2026), δεύτερη γραφή. Η μηχανή της ταινίας, κατά τους κανόνες του kinisi:
//   · αγκίστρι: δύο έγγραφα προσφορών στεγαστικού στο γραφείο· η κάμερα κατεβαίνει στον φορητό 13″ (device.mjs)·
//   · στην οθόνη ένα παράθυρο φυλλομετρητή: αναζήτηση από τη γραμμή διεύθυνσης → η σελίδα του PROPERWISE →
//     «Σύνδεση» → «Συνέχεια με Google» → υπολογιστής δανείου → σύγκριση → προσκλήσεις (capture.mjs, 1440×866)·
//   · ο φορητός μένει ολόκληρος στο κάδρο· οι λεπτομέρειες βγαίνουν μπροστά του ως μεγεθυμένη κάρτα·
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
const T = {
  c1: [-0.6, 3.4], hlA: 1.05, hlB: 1.7, pan: 3.25,
  c2: [3.7, 8.2], toBar: 4.45, clickBar: 4.75, typeA: 4.9, typeB: 5.9, suggest: 5.0, toSug: 6.05, clickSug: 6.5, site: 6.85,
  c2b: [8.3, 11.5], toLogin: 7.45, clickLogin: 7.85, login: 8.15, toGoogle: 8.85, clickGoogle: 9.4, loanA: 10.35,
  c4: [11.6, 16.1], coKpi: [11.85, 15.7], toRate: 13.0, clickRate: 13.4, loanB: 13.65, toAdd: 15.15, clickAdd: 15.6, scen: 15.95,
  c5: [16.2, 20.9], coScen: [16.7, 20.7],
  c6: [21.0, 25.1], ref: 20.9, coRef: [22.0, 24.9],
  lapOut: 25.15, end: 25.6, endStep: 0.32, dur: 31.2,
};
window.FILM_DUR = T.dur;

// ── Το πλέγμα ──
// Η οθόνη του φορητού: 1440×936 (η σελίδα 1440×866 κάτω από 70 της γραμμής καρτελών και διεύθυνσης) σε κλίμακα k.
// Ο φορητός είναι η εικόνα του device.mjs· η οθόνη του πέφτει στο ορθογώνιο που δίνει το device.json.
const L = fmt === '916'
  ? { s: 1, capB: 600, cap: 58, DEVW: 1040, LY: 668, demoY: 286, demo: 21, docW: 468, docY: 752, PAN: 1550 }
  : { s: 0.8, capB: 296, cap: 46, DEVW: 880, LY: 336, demoY: 34, demo: 17, docW: 392, docY: 352, PAN: 1150 };
const S = (v) => px(v * L.s);
const IW = 1440, IH = 936, CH = 70;
const DF = L.DEVW / DV.w, DEVH = px(DV.h * DF);
const LX = px((W - L.DEVW) / 2), LY = L.LY;
const SX = LX + px(DV.screen.x * DF), SY = LY + px(DV.screen.y * DF), SWd = px(DV.screen.w * DF), k = SWd / IW, SHd = px(IH * k);
const MM = 1 / (DV.mmPerPx * (1 / DF));
if (B.vw !== 1440 || B.vh !== 866) throw new Error('η λήψη δεν είναι 1440×866');

const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
// Ο χώρος: μία συνεχής ματ επιφάνεια με μαλακό φως από πάνω αριστερά· τα έγγραφα και ο φορητός πατούν στην ίδια.
add(stage, 'div', 'abs surface', { left: '0', top: '0', width: W + 'px', height: H + 'px' });
const GLOW = S(1600);
const glow = add(stage, 'div', 'abs glow', { left: px((W - GLOW) / 2) + 'px', top: px(LY + SHd * 0.45 - GLOW / 2) + 'px', width: GLOW + 'px', height: GLOW + 'px' });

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
const caps = ['c1', 'c2', 'c2b', 'c4', 'c5', 'c6'].map((key) => {
  const el = add(stage, 'div', 'abs cap', { left: '84px', width: (W - 168) + 'px', fontSize: L.cap + 'px' });
  return { el, words: glued(el, tokens(C.caps[key])), a: T[key][0], b: T[key][1] };
});

// ── Τα δύο έγγραφα ──
// Α4 (1:1,414) σε χαρτί με υφή, ξαπλωμένα στο γραφείο, όπως τα φέρνει η τράπεζα: κεφαλίδα, τίτλος, πίνακας όρων,
// το επιτόκιο σε πλαίσιο με μαρκαδόρο, κείμενο, υπογραφή. Κανένα γέμισμα με γκρι μπάρες: όλο το κείμενο είναι αληθινό.
const DW = L.docW, DH = px(DW * 1.414), U = DW / 410;
const u = (v) => px(v * U);
const SIG = 'M2 30c6-10 12-24 18-22 5 2-6 20-1 21 6 1 10-17 15-16 4 1-3 13 2 13 5 0 8-9 12-9 3 0 1 7 5 7 6 0 14-6 24-8 7-1 14 0 22 1';
function doc(letter, rate, hlAt) {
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
  C.docRows.forEach(([kk, v], i) => {
    const y = u(168 + i * 27);
    add(el, 'div', 'abs dk', { left: u(34) + 'px', top: y + 'px', fontSize: u(11) + 'px' }, kk);
    add(el, 'div', 'abs dv', { right: u(34) + 'px', top: y + 'px', fontSize: u(11) + 'px' }, v);
    add(el, 'div', 'abs dline', { left: u(34) + 'px', top: (y + u(19)) + 'px', width: (DW - u(68)) + 'px' });
  });
  const ry = u(300);
  add(el, 'div', 'abs dratebox', { left: u(34) + 'px', top: (ry - u(12)) + 'px', width: (DW - u(68)) + 'px', height: u(68) + 'px', borderRadius: u(6) + 'px' });
  add(el, 'div', 'abs dk', { left: u(48) + 'px', top: (ry + u(14)) + 'px', fontSize: u(11) + 'px' }, C.docRate);
  const hl = add(el, 'div', 'abs hlmark', { right: u(36) + 'px', top: (ry - u(3)) + 'px', height: u(50) + 'px', width: u(176) + 'px', transformOrigin: '0 50%' });
  hl.dataset.mode = 'dark'; // ο χρυσός του σκούρου θέματος: ο μαρκαδόρος είναι κίτρινος, όχι μπρούντζινος
  hl.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 176 50" preserveAspectRatio="none"><path d="M3 9 Q40 4 88 6 T173 5 L175 44 Q130 47 88 45 T2 46 Z" fill="currentColor"/></svg>`;
  add(el, 'div', 'abs drate', { right: u(48) + 'px', top: ry + 'px', fontSize: u(40) + 'px' }, rate);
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
const docs = [doc(C.offerA, F.rateA, T.hlA), doc(C.offerB, F.rateB, T.hlB)];
// Αγκίστρι: τα δύο φύλλα δίπλα δίπλα, ελαφρά στραβά, όπως τα αφήνει κάποιος στο γραφείο. Μπαίνουν με μία κίνηση
// από κάτω και κάθονται. Στη μετάβαση η κάμερα κατεβαίνει: έγγραφα και φορητός κινούνται μαζί, ποτέ το ένα πάνω στο άλλο.
const GAP = S(22);
const DOCPOS = [
  { x: W / 2 - DW - GAP / 2, y: L.docY, r: -1.6 },
  { x: W / 2 + GAP / 2, y: L.docY + S(26), r: 1.2 },
];
const docIn = [new Track(S(120)), new Track(S(150))]; docIn[0].to(-0.95, 0, SOFT); docIn[1].to(-0.85, 0, SOFT); // στο καρέ 0 κάθονται ήδη: είναι το εξώφυλλο
const pan = new Track(0); pan.to(T.pan, 1, { w: 6.2, z: 1 }); pan.to(T.lapOut, 1.04, SOFT);

// ── Ο φορητός ──
// Η εικόνα του device.mjs (αλουμίνιο, γυαλί, πλήκτρα, σκιά), η οθόνη από πάνω στο ορθογώνιό της, η εγκοπή με την κάμερα.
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

// ── Ο φυλλομετρητής (γενικός, χωρίς σήμα): καρτέλα, γραμμή διεύθυνσης, πρόοδος φόρτωσης ──
const chrome = add(inner, 'div', 'abs bchrome', { left: '0', top: '0', width: IW + 'px', height: CH + 'px', zIndex: '50' });
const tabs = add(chrome, 'div', 'abs btabs', { left: '0', top: '0', width: IW + 'px', height: '34px' });
for (let i = 0; i < 3; i++) add(tabs, 'div', 'abs wdot', { left: (16 + i * 20) + 'px', top: '11px' });
const tab = add(tabs, 'div', 'abs btab', { left: '84px', top: '5px', width: '250px', height: '29px' });
const tabIcon = add(tab, 'img', 'abs', { left: '12px', top: '7px', width: '15px', height: '15px', borderRadius: '3px' }); tabIcon.src = '/brand/properwise-eikonidio-lefko-fonto.svg';
const tabText = add(tab, 'div', 'abs btabt', { left: '34px', top: '7px', width: '190px' });
add(tab, 'div', 'abs btabx', { right: '10px', top: '7px' }, '×');
add(tabs, 'div', 'abs bplus', { left: '344px', top: '6px' }, '+');
const tool = add(chrome, 'div', 'abs btool', { left: '0', top: '34px', width: IW + 'px', height: '36px' });
const nav = add(tool, 'div', 'abs bnav', { left: '14px', top: '7px' });
nav.innerHTML = '<svg width="80" height="22" viewBox="0 0 80 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5l-6 6 6 6"/><path d="M36 5l6 6-6 6"/><path d="M70 6a6 6 0 1 0 2 5"/><path d="M72 3v4h-4"/></svg>';
const bar = add(tool, 'div', 'abs bbar', { left: '112px', top: '4px', width: (IW - 224) + 'px', height: '28px' });
const lock = add(bar, 'div', 'abs block', { left: '12px', top: '6px' });
lock.innerHTML = '<svg width="13" height="15" viewBox="0 0 13 15" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="1.5" y="6.5" width="10" height="7.5" rx="1.5"/><path d="M3.8 6.5V4.5a2.7 2.7 0 0 1 5.4 0v2"/></svg>';
const urlText = add(bar, 'div', 'abs burl', { left: '34px', top: '5px' });
const urlCaret = add(bar, 'div', 'abs caret', { top: '6px', height: '17px' });
const prog = add(chrome, 'div', 'abs bprog', { left: '0', top: (CH - 2) + 'px', height: '2px' });
// Οι προτάσεις της γραμμής διεύθυνσης: η αναζήτηση και η σελίδα του PROPERWISE, ο τίτλος της όπως τον δίνει η ίδια.
const sug = add(inner, 'div', 'abs bsug', { left: '112px', top: '64px', width: (IW - 224) + 'px', zIndex: '60' });
const sugRow = (icon, a, b, on) => {
  const r = add(sug, 'div', on ? 'srow on' : 'srow');
  const i = add(r, 'div', 'sic'); i.innerHTML = icon;
  add(r, 'div', 'sa', null, a); if (b) add(r, 'div', 'sb', null, b);
  return r;
};
const MAG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const sugQ = sugRow(MAG, '', null, false);
const sugSite = sugRow('<img src="/brand/properwise-eikonidio-lefko-fonto.svg" width="16" height="16" style="border-radius:3px">', C.resTitle, C.urlSite, false);
const sugQ2 = sugRow(MAG, '', null, false);

// Η κενή καρτέλα και οι σελίδες.
const blank = add(inner, 'div', 'abs bblank', { left: '0', top: CH + 'px', width: IW + 'px', height: (IH - CH) + 'px' });
const shot = (nm) => { const e = add(inner, 'img', 'shot', { top: CH + 'px', width: IW + 'px', height: (IH - CH) + 'px' }); e.src = `work/shots/${nm}.png`; e.style.opacity = '0'; return e; };
const SH = { site: shot('site'), login0: shot('login-0'), loanA: shot('loan-a'), loanB: shot('loan-b'), scen: shot('scen'), ref: shot('ref') };
const PAGES = [['blank', -9], ['site', T.site], ['login0', T.login], ['loanA', T.loanA], ['loanB', T.loanB], ['scen', T.scen], ['ref', T.ref]];
const INSTANT = new Set(['loanB']);
const scenY = new Track(70); scenY.to(T.scen, 0, POP);
// Η πρόοδος φόρτωσης πριν από κάθε νέα σελίδα· στη Google η επιστροφή κρατά περισσότερο (το OAuth γίνεται εκτός κάδρου).
const LOADS = [[T.clickSug, T.site], [T.clickLogin, T.login], [T.clickGoogle, T.loanA], [T.ref - 0.35, T.ref]];
const URLS = [[-9, '', C.tabSearch], [T.clickSug, C.urlSite, C.tabSite], [T.login, C.urlLogin, C.tabLogin], [T.loanA, C.urlApp, C.tabApp]];

// Ο δείκτης και τα δαχτυλίδια, σε συντεταγμένες της οθόνης 1440×900.
const rip = add(inner, 'div', 'abs ripple', { zIndex: '80' });
const cur = add(inner, 'div', 'abs cursor', { zIndex: '90' });
cur.innerHTML = '<svg width="34" height="46" viewBox="0 0 15 20"><path d="M1 1v15.5l4-3.6 2.6 5.8 2.4-1.1-2.5-5.7h5.3z" fill="black" stroke="white" stroke-width="1.15" stroke-linejoin="round"/></svg>';
const P = (b, dx = 0.5, dy = 0.5) => [b[0] + b[2] * dx, b[1] + CH + b[3] * dy];
const cx = new Track(1000), cy = new Track(600);
const moveTo = (t, [x, y]) => { cx.to(t, x, HAND); cy.to(t, y, HAND); };
moveTo(T.toBar, [520, 52]); moveTo(T.toSug, [520, 64 + 46 + 23]); moveTo(T.toLogin, P(B.siteLogin, 0.45, 0.55));
moveTo(T.toGoogle, P(B.google, 0.42)); moveTo(T.toRate, P(B.rate, 0.4)); moveTo(T.toAdd, P(B.add, 0.5));
moveTo(T.scen + 0.4, [B.diff[0] + B.diff[2] + 90, B.diff[1] + CH + B.diff[3] + 80]);
const CLICKS = [T.clickBar, T.clickSug, T.clickLogin, T.clickGoogle, T.clickRate, T.clickAdd];

// ── Οι μεγεθυμένες κάρτες, κομμένες από τις λήψεις ──
const tb = B.scenTable;
const CALLOUTS = [
  { a: T.coKpi[0], b: T.coKpi[1], src: (t) => (t < T.loanB ? 'loan-a' : 'loan-b'), crop: [B.kpi[0] - 12, B.kpi[1] - 12, 1080 + 24, B.kpi[3] + 24], ring: B.kpi, ringFrom: T.coKpi[0] },
  { a: T.coScen[0], b: T.coScen[1], src: () => 'scen', crop: [tb[0], tb[1], tb[2], 178], ring: [B.diff[0] - 12, B.diff[1] - 7, B.diff[2] + 24, B.diff[3] + 14], ringFrom: T.coScen[0] + 0.5 },
  { a: T.coRef[0], b: T.coRef[1], src: () => 'ref', crop: [B.refYou[0] - 10, B.refYou[1] - 10, B.refYou[2] + 20, B.refYou[3] + 20], ring: null },
];
const CO_W = W - S(90), CO_MAXS = 1.75;
const callouts = CALLOUTS.map((c) => {
  const sc = Math.min(CO_MAXS, CO_W / c.crop[2]), w = px(c.crop[2] * sc), h = px(c.crop[3] * sc);
  const el = add(stage, 'div', 'abs callout', { left: px((W - w) / 2) + 'px', top: px(SY + SHd * 0.62 - h / 2) + 'px', width: w + 'px', height: h + 'px', borderRadius: S(20) + 'px' });
  const imgs = {};
  for (const nm of new Set([c.src(0), c.src(99)])) {
    const im = add(el, 'img', 'abs', { left: px(-c.crop[0] * sc) + 'px', top: px(-c.crop[1] * sc) + 'px', width: px(1440 * sc) + 'px', height: px(866 * sc) + 'px', maxWidth: 'none' });
    im.src = `work/shots/${nm}.png`; imgs[nm] = im;
  }
  const rg = c.ring ? add(el, 'div', 'abs ring', { left: px((c.ring[0] - c.crop[0]) * sc - 8) + 'px', top: px((c.ring[1] - c.crop[1]) * sc - 8) + 'px',
    width: px(c.ring[2] * sc + 16) + 'px', height: px(c.ring[3] * sc + 16) + 'px', borderRadius: S(20) + 'px' }) : null;
  return { ...c, el, imgs, rg };
});

const demo = add(stage, 'div', 'abs demo', { fontSize: L.demo + 'px', padding: `${S(12)}px ${S(22)}px`, top: L.demoY + 'px' }, C.demoRates);
const demoR = add(stage, 'div', 'abs demo', { fontSize: L.demo + 'px', padding: `${S(12)}px ${S(22)}px`, top: L.demoY + 'px' }, C.demo);

// ── Κλείσιμο ──
const veil = add(stage, 'div', 'abs veil', { left: '0', top: '0', width: W + 'px', height: H + 'px' });
const LOGO = fmt === '916' ? 440 : 380;
const endLogo = add(stage, 'img', 'abs', { width: LOGO + 'px', left: px((W - LOGO) / 2) + 'px' }); endLogo.src = '/brand/properwise-logotypo-skouro.svg';
const STAR = S(92);
const star = add(stage, 'div', 'abs star', { width: STAR + 'px', height: STAR + 'px', left: px((W - STAR) / 2) + 'px' });
star.innerHTML = `<svg width="${STAR}" height="${STAR}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path pathLength="1" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>`;
const ORN = S(30);
const orns = [[-0.36, 'r'], [-0.22, 'g'], [0.22, 'g'], [0.36, 'r']].map(([dx, c]) => {
  const e = add(stage, 'div', `abs orn ${c}`, { width: ORN + 'px', height: ORN + 'px', left: px(W / 2 + dx * W - ORN / 2) + 'px' });
  e.innerHTML = `<svg width="${ORN}" height="${ORN}" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="13" r="8"/><rect x="9.5" y="2.5" width="5" height="4" rx="1"/></svg>`;
  return e;
});
const ENDT = fmt === '916' ? 104 : 88, ENDS = fmt === '916' ? 46 : 40;
const endT = add(stage, 'div', 'abs endt', { left: '0', width: W + 'px', fontSize: ENDT + 'px' }, C.endTitle);
const endS = add(stage, 'div', 'abs ends', { left: '110px', width: (W - 220) + 'px', fontSize: ENDS + 'px' });
glued(endS, tokens(C.endSub));
const cta = add(stage, 'div', 'abs cta', { fontSize: S(46) + 'px', padding: `${S(28)}px ${S(54)}px` }, C.cta);

let sig = [];
const set = (el, prop, v) => { if (el.style[prop] !== v) el.style[prop] = v; sig.push(v); };
const txt = (el, v) => { if (el.textContent !== v) el.textContent = v; sig.push(v); };

window.__ready = async () => {
  await Promise.all([...document.images].map((im) => im.decode().catch(() => {})));
  await document.fonts.ready;
  const lh = px(LOGO * endLogo.naturalHeight / endLogo.naturalWidth);
  const top = fmt === '916' ? 600 : 250;
  const ys = { logo: top, star: top + lh + S(130), title: top + lh + S(130) + STAR + S(56) };
  ys.sub = ys.title + ENDT + S(44);
  ys.cta = ys.sub + endS.getBoundingClientRect().height + S(70);
  endLogo.style.top = ys.logo + 'px'; star.style.top = ys.star + 'px'; endT.style.top = ys.title + 'px'; endS.style.top = ys.sub + 'px'; cta.style.top = ys.cta + 'px';
  orns.forEach((e, i) => { e.style.top = px(ys.star + STAR / 2 - ORN / 2 + [26, -8, -8, 26][i] * L.s) + 'px'; });
  const cw = cta.getBoundingClientRect().width; cta.style.left = px((W - cw) / 2) + 'px';
  for (const d of [demo, demoR]) { const w = d.getBoundingClientRect().width; d.style.left = px((W - w) / 2) + 'px'; }
  // Οι γραμμές της πρότασης: το ύψος τους για τον δείκτη.
  sugQ.lastChild.textContent = C.query;
};

window.render = (t) => {
  sig = [];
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
  // Τα έγγραφα: μπαίνουν, μαρκαδόρος στο επιτόκιο, μετά η κάμερα κατεβαίνει στον φορητό.
  const pv = pan.at(t), shift = -pv * L.PAN, endFade = 1 - ease(ramp(t, T.lapOut, 0.4));
  const docOn = pv < 0.999;
  docs.forEach((d, i) => {
    const p = DOCPOS[i], fin = clamp(1 - docIn[i].at(t) / S(150), 0, 1);
    set(d.el, 'display', docOn ? 'block' : 'none');
    if (!docOn) return;
    set(d.el, 'left', px(p.x) + 'px'); set(d.el, 'top', px(p.y + docIn[i].at(t) + shift) + 'px');
    set(d.el, 'transform', `rotate(${p.r.toFixed(2)}deg)`);
    set(d.el, 'opacity', ease(clamp(fin * 1.6, 0, 1)).toFixed(3));
    set(d.hl, 'transform', `scaleX(${ease(ramp(t, d.hlAt, 0.5)).toFixed(4)})`);
  });
  // Ο φορητός: έρχεται από κάτω με την ίδια κίνηση της κάμερας.
  const lapOff = (1 - pv) * L.PAN;
  const lapOn = lapOff < H - LY;
  set(rig, 'display', lapOn ? 'block' : 'none');
  if (lapOn) { set(rig, 'transform', `translateY(${px(lapOff)}px)`); set(rig, 'opacity', endFade.toFixed(3)); }
  set(glow, 'transform', `translateY(${px(lapOff)}px)`);
  // Η σελίδα που φαίνεται.
  let ci = 0; PAGES.forEach(([, a], i) => { if (t >= a) ci = i; });
  PAGES.forEach(([nm, a], i) => {
    const el = nm === 'blank' ? blank : SH[nm];
    let o = 0;
    if (i === ci) o = INSTANT.has(nm) || i === 0 ? 1 : ease(ramp(t, a, 0.2));
    else if (i === ci - 1 && !INSTANT.has(PAGES[ci][0])) o = 1;
    set(el, 'opacity', o.toFixed(3)); set(el, 'zIndex', String(i + 1));
  });
  set(SH.scen, 'transform', `translateY(${px(scenY.at(t))}px)`);
  // Η γραμμή διεύθυνσης: εστίαση, πληκτρολόγηση, προτάσεις.
  let url = '', ttl = ''; for (const [a, uu, tt] of URLS) if (t >= a) { url = uu; ttl = tt; }
  const typing = t >= T.clickBar && t < T.clickSug;
  const q = C.query, nch = Math.floor(clamp((t - T.typeA) / (T.typeB - T.typeA), 0, 1) * q.length);
  txt(urlText, typing ? q.slice(0, nch) : url);
  set(urlText, 'color', typing || url ? 'var(--text-primary)' : 'var(--text-tertiary)');
  if (!typing && !url) txt(urlText, C.tabSearch === ttl ? 'Αναζήτηση ή διεύθυνση' : '');
  txt(tabText, ttl);
  set(tabIcon, 'opacity', url ? '1' : '0');
  set(lock, 'opacity', !typing && url ? '1' : '0');
  set(urlText, 'left', !typing && url ? '34px' : '14px');
  set(bar, 'boxShadow', typing ? 'inset 0 0 0 2px var(--accent)' : 'none');
  const cw = urlText.getBoundingClientRect().width / k;
  set(urlCaret, 'left', px((!typing && url ? 34 : 14) + cw + 1) + 'px');
  set(urlCaret, 'opacity', typing && (t < T.typeA || t > T.typeB ? Math.floor(t * 2.2) % 2 === 0 : true) ? '1' : '0');
  const so = typing ? ease(ramp(t, T.suggest, 0.18)) : 0;
  set(sug, 'opacity', so.toFixed(3));
  set(sug, 'transform', `translateY(${px((1 - so) * -6)}px)`);
  txt(sugQ.children[1], q.slice(0, Math.max(1, nch)));
  txt(sugQ2.children[1], `${q.slice(0, Math.max(1, nch))} 2026`);
  const onSite = t >= T.toSug + 0.3;
  sugSite.className = onSite ? 'srow on' : 'srow'; sugQ.className = onSite ? 'srow' : 'srow on'; sig.push(onSite);
  // Πρόοδος φόρτωσης.
  let pg = 0, po = 0;
  for (const [a, b] of LOADS) if (t >= a && t < b + 0.35) { pg = t < b ? 0.15 + 0.7 * ease(ramp(t, a, b - a)) : 1; po = 1 - ease(ramp(t, b, 0.35)); }
  set(prog, 'width', px(IW * pg) + 'px'); set(prog, 'opacity', po.toFixed(3));
  // Ο δείκτης.
  const cOn = ease(ramp(t, T.toBar - 0.2, 0.25)) * (1 - ease(ramp(t, T.coScen[0] + 0.2, 0.3)));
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
    const nm = c.src(t); for (const [kk, im] of Object.entries(c.imgs)) set(im, 'opacity', kk === nm ? '1' : '0');
    if (c.rg) { const r = ease(ramp(t, (c.ringFrom ?? c.a) + 0.35, 0.3)); set(c.rg, 'opacity', r.toFixed(3)); set(c.rg, 'transform', `scale(${(1.04 - 0.04 * r).toFixed(4)})`); }
  }
  set(demo, 'opacity', win(t, -1, T.c5[1], 0.3).toFixed(3));
  set(demoR, 'opacity', win(t, T.c6[0], T.c6[1], 0.3).toFixed(3));
  // Κλείσιμο.
  const e = T.end, st = T.endStep;
  set(veil, 'opacity', ease(ramp(t, T.lapOut + 0.1, 0.5)).toFixed(3));
  const rise = (el, a, dy = S(30)) => { const v = ease(ramp(t, a, 0.5)); set(el, 'opacity', v.toFixed(3)); set(el, 'transform', `translateY(${px((1 - v) * dy)}px)`); };
  rise(endLogo, e); rise(star, e + st, 0); rise(endT, e + 2 * st); rise(endS, e + 3 * st); rise(cta, e + 4.4 * st);
  const sp = star.querySelector('path'); const dr = ease(ramp(t, e + st, 0.9));
  set(sp, 'strokeDasharray', '1'); set(sp, 'strokeDashoffset', (1 - dr).toFixed(4));
  orns.forEach((o, i) => { const v = ease(ramp(t, e + 1.6 * st + i * 0.08, 0.45)); set(o, 'opacity', v.toFixed(3)); set(o, 'transform', `translateY(${px((1 - v) * -S(24))}px)`); });
  return sig.join('|');
};
})();
