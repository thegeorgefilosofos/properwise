// Τα τρία stories του «Πριν από τη γιορτή». Στατικά καρέ 1080×1920 με τα στοιχεία της ταινίας:
//   1 · η λίστα της γιορτής με το ένα ανοιχτό θέμα (αγκίστρι, οδηγεί στο reel)·
//   2 · η απάντηση της Νόας, πραγματική λήψη της εφαρμογής, με δαχτυλίδι στην πηγή·
//   3 · οι τέσσερις δεσμεύσεις και η ευχή.
// Ζώνη: ό,τι διαβάζεται μένει από y 270 ως 1540 (πάνω η μπάρα του story, κάτω η απάντηση και τα αυτοκόλλητα).
(() => {
const F = window.FILM, C = F.COPY, B = F.boxes, ST = C.stories;
const QF = new URLSearchParams(location.search).get('f'), FMT = QF === '45' || QF === '169' ? QF : '916';
const WIDE = FMT === '169', W = WIDE ? 1920 : 1080, H = FMT === '45' ? 1350 : WIDE ? 1080 : 1920, px = Math.round;
const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
const add = (parent, tag, cls, style, text) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, style || {}); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
const ICON = {
  checks: '<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="M4.929 4.929 19.07 19.071"/>',
  key: '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
};
const svg = (k, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
const TICK = '<svg viewBox="0 0 24 24" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
// Τίτλος με μία λέξη τονισμένη, ίδιο στυλ με τους υπότιτλους της ταινίας (χωρίς κίνηση).
// Οι μικρές λέξεις πριν από την τονισμένη φράση κολλούν μαζί της, όπως στην ταινία: καμία πρόθεση ή άρθρο στο τέλος γραμμής.
const SMALL = new Set(['για', 'το', 'τη', 'την', 'τον', 'τα', 'τι', 'από', 'με', 'σε', 'στο', 'στη', 'ένα', 'και']);
const title = (parent, text, size, top) => {
  const el = add(parent, 'div', 'abs cap', { left: '80px', width: (W - 160) + 'px', top: top + 'px', fontSize: size + 'px' });
  const parts = text.split(/(\*[^*]+\*)/).filter(Boolean);
  parts.forEach((part, i) => {
    if (part.startsWith('*')) return;
    const next = parts[i + 1];
    if (!next || !next.startsWith('*')) { el.appendChild(document.createTextNode(part)); return; }
    const words = part.split(' '); const tail = [];
    while (words.length > 1 && words[words.length - 1] === '') words.pop();
    while (words.length && SMALL.has(words[words.length - 1].toLowerCase())) tail.unshift(words.pop());
    if (words.length) el.appendChild(document.createTextNode(words.join(' ') + ' '));
    const g = add(el, 'span', '', { whiteSpace: 'nowrap' });
    if (tail.length) g.appendChild(document.createTextNode(tail.join(' ') + ' '));
    add(g, 'span', 'hl', null, next.slice(1, -1));
    // η στίξη αμέσως μετά (. ; ,) μένει με τη φράση
    const after = parts[i + 2];
    if (after && /^[.;,:]/.test(after)) { g.appendChild(document.createTextNode(after[0])); parts[i + 2] = after.slice(1); }
  });
  return el;
};
const views = {};
const view = (n) => { const v = add(stage, 'div', 'abs', { left: '0', top: '0', width: W + 'px', height: H + 'px', display: 'none' }); views[n] = v;
  add(v, 'div', 'abs', { inset: '0', background: 'linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-surface) 46%, var(--bg-base) 100%)' });
  return v; };
const paper = (v, mask) => add(v, 'div', 'abs paper', { left: '0', top: '0', width: W + 'px', height: H + 'px', WebkitMaskImage: mask, maskImage: mask });
const logo = (v, w) => { const i = add(v, 'img', 'abs', { width: w + 'px', left: px((W - w) / 2) + 'px' }); i.src = '/brand/properwise-logotypo-skouro.svg'; return i; };

// ── 1 · Η λίστα ──
const v1 = view(1);
paper(v1, 'radial-gradient(70% 34% at 50% 52%, black 30%, transparent 100%)');
const pgW = 300, pgH = 346;
const pg = add(v1, 'div', 'abs card', { left: px((W - pgW) / 2) + 'px', width: pgW + 'px', height: pgH + 'px', borderRadius: '32px' });
add(pg, 'div', 'pg-head', { height: '78px', lineHeight: '78px', fontSize: '24px' }, C.xmas.month);
add(pg, 'div', 'pg-day', { top: '112px', fontSize: '172px' }, C.xmas.day);
add(pg, 'div', 'pg-year', { top: '294px', fontSize: '22px' }, C.xmas.year);
const note1 = add(v1, 'div', 'abs note', { fontSize: '30px', padding: '16px 28px' }, C.xmas.note);
const t1 = title(v1, ST.s1.title, 84, 0);
const LW = 900, ROW = 100, HEAD = 92;
const list = add(v1, 'div', 'abs panel', { left: px((W - LW) / 2) + 'px', width: LW + 'px', height: (HEAD + 4 * ROW + 14) + 'px', borderRadius: '36px' });
const lh = add(list, 'div', 'abs ph', { left: '44px', top: '34px', fontSize: '30px', gap: '14px' }); lh.innerHTML = svg('checks', 34); add(lh, 'span', '', null, C.listTitle);
C.list.forEach((s, i) => {
  const r = add(list, 'div', 'abs li lrow' + (i < 3 ? ' done' : ' on'), { left: '44px', right: '44px', top: (HEAD + i * ROW) + 'px', height: ROW + 'px', fontSize: '38px', gap: '22px' });
  const b = add(r, 'span', 'box', { width: '40px', height: '40px' }); if (i < 3) b.innerHTML = TICK; add(r, 'span', 'tx', null, s);
});
const foot1 = add(v1, 'div', 'abs tsub', { left: '80px', width: (W - 160) + 'px', fontSize: '38px' }, ST.s1.foot);

// ── 2 · Η απάντηση ──
const v2 = view(2);
paper(v2, 'radial-gradient(70% 40% at 50% 66%, black 25%, transparent 100%)');
const t2 = title(v2, ST.s2.title, 84, 0);
const sub2 = add(v2, 'div', 'abs tsub', { left: '80px', width: (W - 160) + 'px', fontSize: '40px' }, ST.s2.sub);
const demo2 = add(v2, 'div', 'abs demo', { left: '0', width: W + 'px', fontSize: '24px' }, C.demo);
const scrW = 760, BEZ = 18, scrH = px(scrW * F.vh / F.vw), PW = scrW + 2 * BEZ, PX = (W - PW) / 2;
const phone = add(v2, 'div', 'abs phone', { left: PX + 'px', width: PW + 'px', height: (scrH + 2 * BEZ) + 'px', borderRadius: px(PW * 0.13) + 'px' });
const screen = add(phone, 'div', 'abs screen', { left: BEZ + 'px', top: BEZ + 'px', width: scrW + 'px', height: scrH + 'px', borderRadius: px(PW * 0.13 - BEZ) + 'px' });
const shot = add(screen, 'img', 'abs shot', { width: scrW + 'px' }); shot.src = 'work/shots/' + B.still.n1 + '.png';
const ring = add(v2, 'div', 'abs ring');

// ── 3 · Οι δεσμεύσεις και η ευχή ──
const v3 = view(3);
paper(v3, 'radial-gradient(70% 34% at 50% 46%, black 30%, transparent 100%)');
const t3 = title(v3, ST.s3.title, 84, 0);
const sub3 = add(v3, 'div', 'abs tsub', { left: '80px', width: (W - 160) + 'px', fontSize: '42px' }, C.trustSub);
const TW = 900, TROW = 116, TIC = ['database', 'lock', 'ban', 'key'];
const tc = add(v3, 'div', 'abs panel', { left: px((W - TW) / 2) + 'px', width: TW + 'px', height: (C.trust.length * TROW + 28) + 'px', borderRadius: '40px' });
C.trust.forEach((s, i) => {
  const r = add(tc, 'div', 'abs prow tr', { left: '40px', right: '40px', top: (14 + i * TROW) + 'px', height: TROW + 'px', fontSize: '40px', gap: '28px' });
  r.innerHTML = `<span class="ti" style="width:68px;height:68px;border-radius:20px">${svg(TIC[i], 34)}</span>`; add(r, 'span', '', null, s);
});
const lg3 = logo(v3, 360);
const end3 = add(v3, 'div', 'abs endt', { left: '64px', width: (W - 128) + 'px', fontSize: '84px' }, C.endTitle);
const es3 = add(v3, 'div', 'abs ends', { left: '64px', width: (W - 128) + 'px', fontSize: '42px' }, C.endSub);

// ── 4 · Εξώφυλλο του reel (9:16 και 4:5): η ερώτηση της ταινίας, μεγάλη, για το πλέγμα του προφίλ ──
// Στο 9:16 όλο το περιεχόμενο μένει στο κεντρικό 1080×1350, ώστε να χωρά και στην περικοπή του πλέγματος.
const v4 = view(4);
paper(v4, 'radial-gradient(70% 38% at 50% 50%, black 30%, transparent 100%)');
const cpg = add(v4, 'div', 'abs card', { left: px((W - pgW) / 2) + 'px', width: pgW + 'px', height: pgH + 'px', borderRadius: '32px' });
add(cpg, 'div', 'pg-head', { height: '78px', lineHeight: '78px', fontSize: '24px' }, C.xmas.month);
add(cpg, 'div', 'pg-day', { top: '112px', fontSize: '172px' }, C.xmas.day);
add(cpg, 'div', 'pg-year', { top: '294px', fontSize: '22px' }, C.xmas.year);
const cnote = add(v4, 'div', 'abs note', { fontSize: '30px', padding: '16px 28px' }, C.xmas.note);
const t4 = title(v4, ST.cover.title, 88, 0);
const sub4 = add(v4, 'div', 'abs tsub', { left: '80px', width: (W - 160) + 'px', fontSize: '44px' }, ST.cover.sub);
const lg4 = logo(v4, 320);

const stack = (els, top, gaps) => { let y = top; els.forEach((e, i) => { e.style.top = px(y) + 'px'; y += e.offsetHeight + (gaps[i] || 0); }); return y; };
const centre = (e) => { e.style.left = px((W - e.offsetWidth) / 2) + 'px'; };
window.__ready = async () => {
  await document.fonts.ready;
  await Promise.all([shot.decode(), lg3.decode(), lg4.decode()]);
  for (const n of [1, 2, 3, 4]) views[n].style.display = 'block';
  // 1: σελίδα → ετικέτα → τίτλος → λίστα → υποσημείωση, κεντραρισμένα στη ζώνη 270–1540.
  centre(note1);
  const nh = note1.offsetHeight, h1 = pgH + 28 + nh + 64 + t1.offsetHeight + 56 + list.offsetHeight + 56 + foot1.offsetHeight;
  const y1 = px(905 - h1 / 2);
  pg.style.top = y1 + 'px'; note1.style.top = (y1 + pgH + 28) + 'px';
  stack([t1, list, foot1], y1 + pgH + 28 + nh + 64, [56, 56]);
  // 2: τίτλος, υπότιτλος, ετικέτα, κινητό που βγαίνει από κάτω.
  let y = stack([t2, sub2, demo2], 300, [28, 44]);
  phone.style.top = px(y + 24) + 'px';
  const K = scrW / F.vw, q = B.nChip, pad = 6;
  const sx = PX + BEZ + (q[0] - pad) * K, sy = y + 24 + BEZ + (q[1] - pad) * K;
  Object.assign(ring.style, { left: px(sx) + 'px', top: px(sy) + 'px', width: px((q[2] + 2 * pad) * K) + 'px', height: px((q[3] + 2 * pad) * K) + 'px', borderRadius: px((q[3] + 2 * pad) * K / 2) + 'px' });
  // 3: τίτλος, υπότιτλος, κάρτα, σήμα, ευχή.
  const h3 = t3.offsetHeight + 32 + sub3.offsetHeight + 56 + tc.offsetHeight + 110 + lg3.offsetHeight + 36 + end3.offsetHeight + 18 + es3.offsetHeight;
  stack([t3, sub3, tc, lg3, end3, es3], 905 - h3 / 2, [32, 56, 110, 36, 18]);
  // 4: σελίδα → ετικέτα → ερώτηση → υπότιτλος → σήμα, στο κέντρο του κάδρου.
  centre(cnote);
  const cn = cnote.offsetHeight;
  if (WIDE) {
    // 16:9: η σελίδα αριστερά, ο τίτλος δεξιά στοιχισμένος αριστερά, όπως οι δύο στήλες της ταινίας.
    const CX = 470, X = 840, TW = 800;
    cpg.style.left = px(CX - pgW / 2) + 'px'; cpg.style.top = px(H / 2 - (pgH + 28 + cn) / 2) + 'px';
    cnote.style.top = (cpg.offsetTop + pgH + 28) + 'px'; cnote.style.left = px(CX - cnote.offsetWidth / 2) + 'px';
    for (const e of [t4, sub4]) Object.assign(e.style, { left: X + 'px', width: TW + 'px', textAlign: 'left' });
    lg4.style.left = X + 'px';
    const h = t4.offsetHeight + 32 + sub4.offsetHeight + 72 + lg4.offsetHeight;
    stack([t4, sub4, lg4], H / 2 - h / 2, [32, 72]);
  } else {
    const h4 = pgH + 28 + cn + 72 + t4.offsetHeight + 32 + sub4.offsetHeight + 96 + lg4.offsetHeight;
    const y4 = px(H / 2 - h4 / 2);
    cpg.style.top = y4 + 'px'; cnote.style.top = (y4 + pgH + 28) + 'px';
    stack([t4, sub4, lg4], y4 + pgH + 28 + cn + 72, [32, 96]);
  }
};
window.render = async (n) => { for (const k of [1, 2, 3, 4]) views[k].style.display = k === Math.round(n) ? 'block' : 'none'; return String(n); };
window.qaLayout = () => [1, 2, 3].map((n) => [...views[n].querySelectorAll('.cap, .tsub, .panel, .note, .endt, .ends, .demo')].map((e) => { const r = e.getBoundingClientRect(); return [n, e.className, Math.round(r.top), Math.round(r.bottom)]; }));
})();
