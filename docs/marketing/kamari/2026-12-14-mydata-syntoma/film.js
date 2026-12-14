// Η μηχανή των δύο ταινιών της 14/12/2026 (myDATA «Έρχεται σύντομα» και «Γραφήματα»).
// Κάθε film.html δίνει το χρονολόγιο (#timeline), το COPY και τις ρυθμίσεις του (window.FILM) και φορτώνει αυτό το αρχείο.
// Ολα τα στυλ υπολογίζονται από το t μέσα στη window.render(t): καμία μετάβαση CSS, κανένας χρονομετρητής, κανένα
// Math.random ή Date.now. Οι οθόνες είναι λήψεις της εφαρμογής (capture.mjs → work/shots, work/boxes.json).
(() => {
const TL = JSON.parse(document.getElementById('timeline').textContent);
const FILM = window.FILM;
const Q = new URLSearchParams(location.search);
const fmt = Q.get('f') === '45' ? '45' : '916';
const W = 1080, H = fmt === '45' ? 1350 : 1920;
const F = 1 / TL.fps, DIP = 4 * F;
const px = Math.round, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = (t, a, d) => clamp((t - a) / d, 0, 1);
const smooth = (u) => u * u * u * (u * (u * 6 - 15) + 10);
// Ελατήριο κλειστής μορφής (kinisi): ζ = 1 για κάμερα και κείμενο, 0,72 έως 0,9 για σχήματα. Μετά από 1,2″ κάθεται ακριβώς.
const spring = (t, a, w = 14, z = 1) => { const x = t - a; if (x <= 0) return 0; if (x >= 1.2) return 1;
  if (z >= 1) return 1 - Math.exp(-w * x) * (1 + w * x);
  const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + (z * w / wd) * Math.sin(wd * x)); };
// Ορατότητα κειμένου: 4 καρέ μέσα μετά το a, 4 καρέ έξω πριν από το b.
const shown = (t, a, b) => smooth(ramp(t, a, DIP)) * (1 - smooth(ramp(t, b - DIP, DIP)));
const $ = (id) => document.getElementById(id);
const add = (parent, tag, cls, style, text) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, style || {}); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
const C = FILM.COPY;

const L = fmt === '916'
  ? { topY: 250, logoH: 44, pill: 36, capY: 348, cap: 68, hookY: 560, hook: 92, scrW: 600, phoneY: 590, peekY: 1430, badgeY: 534, badge: 24,
      endLogoW: 560, endLogoY: 640, endT: 112, endTY: 760, endS: 46, endSY: 1010, cta: 48, ctaY: 1120 }
  : { topY: 60, logoH: 38, pill: 28, capY: 132, cap: 56, hookY: 300, hook: 84, scrW: 449, phoneY: 340, peekY: 1000, badgeY: 296, badge: 22,
      endLogoW: 500, endLogoY: 440, endT: 100, endTY: 552, endS: 42, endSY: 660, cta: 44, ctaY: 760 };
const BEZ = fmt === '916' ? 14 : 12;
const scrH = px(L.scrW * FILM.vh / FILM.vw), PW = L.scrW + 2 * BEZ, PH = scrH + 2 * BEZ, PX = px((W - PW) / 2);

const stage = $('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
add(stage, 'div', '', { position: 'absolute', inset: '0', background: 'linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-surface) 45%, var(--bg-base) 100%)' });
// Η πάνω γραμμή: το σήμα αριστερά και, όπου υπάρχει, η ετικέτα κατάστασης δεξιά (ορατή από το πρώτο καρέ).
const logo = add(stage, 'img', 'abs', { height: L.logoH + 'px', left: '72px', top: L.topY + 'px' }); logo.src = '/brand/properwise-logotypo-skouro.svg';
let tag = null;
if (C.tag) { tag = add(stage, 'div', 'abs tag', { fontSize: L.pill + 'px', right: '72px', top: px(L.topY + L.logoH / 2 - L.pill * 0.95) + 'px', padding: `${px(L.pill * 0.45)}px ${px(L.pill * 0.75)}px` }, C.tag); }
// Αγκίστρι: γραμμές που μπαίνουν μία μία.
const hook = C.hookLines.map((s, i) => add(stage, 'div', 'abs hook' + (i === C.hookLines.length - 1 ? ' acc' : ''), { left: '72px', width: '936px', fontSize: L.hook + 'px', top: px(L.hookY + i * L.hook * 1.06) + 'px' }, s));
const caps = C.caps.map((s) => add(stage, 'div', 'abs cap', { left: '72px', width: '936px', fontSize: L.cap + 'px', top: L.capY + 'px' }, s));
const badge = add(stage, 'div', 'abs badge', { fontSize: L.badge + 'px', top: L.badgeY + 'px' }, C.demo);
// Το κινητό: σώμα, οθόνη και δύο στρώσεις εικόνας (η από κάτω για τα περάσματα).
const phone = add(stage, 'div', 'abs phone', { left: PX + 'px', width: PW + 'px', height: PH + 'px', borderRadius: px(PW * 0.135) + 'px' });
const screen = add(phone, 'div', 'abs screen', { left: BEZ + 'px', top: BEZ + 'px', width: L.scrW + 'px', height: scrH + 'px', borderRadius: px(PW * 0.135 - BEZ) + 'px' });
const imgA = add(screen, 'img', 'abs shot'), imgB = add(screen, 'img', 'abs shot');
const touch = add(stage, 'div', 'abs touch', { width: '74px', height: '74px' });
const ripple = add(stage, 'div', 'abs ripple', { width: '74px', height: '74px' });
// Κλείσιμο.
const endLogo = add(stage, 'img', 'abs', { width: L.endLogoW + 'px', left: px((W - L.endLogoW) / 2) + 'px', top: L.endLogoY + 'px' }); endLogo.src = '/brand/properwise-logotypo-skouro.svg';
const endT = add(stage, 'div', 'abs endt', { left: '60px', width: '960px', fontSize: L.endT + 'px', top: L.endTY + 'px' }, C.endTitle);
const endS = add(stage, 'div', 'abs ends', { left: '60px', width: '960px', fontSize: L.endS + 'px', top: L.endSY + 'px' }, C.endSub);
const cta = add(stage, 'div', 'abs cta', { fontSize: L.cta + 'px', top: L.ctaY + 'px', padding: `${px(L.cta * 0.5)}px ${px(L.cta * 0.9)}px` }, C.cta);

// ── Οθόνες και κάμερα ──
const B = FILM.boxes;
const frameAt = (t) => {
  // Η τελευταία λήψη που ξεκίνησε· ακολουθία = ένα καρέ ανά 1/30″ από τη στιγμή της, κρατά το τελευταίο.
  let i = -1; for (let k = 0; k < TL.shots.length; k++) if (TL.shots[k][0] <= t + 1e-9) i = k;
  const pick = (k, tt) => { const [t0, src] = TL.shots[Math.max(0, k)]; if (src.startsWith('seq:')) { const fr = B.seq[src.slice(4)]; return fr[clamp(Math.floor((tt - Math.max(0, t0)) * TL.fps + 1e-6), 0, fr.length - 1)]; } return B.still[src.slice(6)]; };
  const cur = pick(i, t), e = TL.shots[Math.max(0, i)];
  // «fade»: η νέα λήψη μπαίνει σε 8 καρέ πάνω από την προηγούμενη (το προηγούμενο κάδρο κρατά το τελευταίο του καρέ).
  // Βύθιση, όχι διάλυση: 4 καρέ η παλιά οθόνη σβήνει στο φόντο της οθόνης, 4 καρέ μπαίνει η νέα. Τα γράμματα των δύο
  // λήψεων δεν συναντιούνται ποτέ στο ίδιο καρέ (kinisi, κανόνας 2).
  if (i > 0 && e[2] === 'fade' && t < e[0] + 2 * DIP) return { top: cur, under: pick(i - 1, e[0] - 1e-6), a: smooth(ramp(t, e[0] + DIP, DIP)), ua: 1 - smooth(ramp(t, e[0], DIP)) };
  return { top: cur, under: null, a: 1, ua: 0 };
};
const viewOf = (name) => { const v = TL.views[name]; const z = Math.max(1, FILM.vw / v[2]); return { z, x: v[0], y: v[1] }; };
const camAt = (t) => {
  const vs = TL.cams; let s = viewOf(vs[0][1]);
  for (let k = 1; k < vs.length; k++) { if (vs[k][0] > t) break; const n = viewOf(vs[k][1]); const u = spring(t, vs[k][0], 30); s = { z: Math.exp(Math.log(s.z) + (Math.log(n.z) - Math.log(s.z)) * u), x: s.x + (n.x - s.x) * u, y: s.y + (n.y - s.y) * u }; }
  return s;
};
// Από συντεταγμένες της εφαρμογής (CSS px της λήψης) σε συντεταγμένες της σκηνής.
const toStage = (cam, phoneY, ax, ay) => { const k = (L.scrW / FILM.vw) * cam.z; return [PX + BEZ + (ax - cam.x) * k, phoneY + BEZ + (ay - cam.y) * k]; };

let loaded = { A: '', B: '' };
const setImg = async (img, key, name) => { if (!name) { img.style.visibility = 'hidden'; return; } img.style.visibility = 'visible'; const src = 'work/shots/' + name + '.png'; if (loaded[key] !== src) { loaded[key] = src; img.src = src; await img.decode(); } };

window.__ready = async () => {
  await document.fonts.ready; await Promise.all([logo, endLogo].map((i) => i.decode()));
  // Το κλείσιμο στοιβάζεται από το ύψος του τίτλου (μία ή δύο γραμμές).
  const gap = px(L.endS * 0.7);
  endS.style.top = (endT.offsetTop + endT.offsetHeight + gap) + 'px';
  cta.style.top = (endS.offsetTop + endS.offsetHeight + px(gap * 1.6)) + 'px';
};
window.render = async (t) => {
  const sig = [];
  const o = (el, v) => { el.style.opacity = v.toFixed(3); el.style.visibility = v <= 0.001 ? 'hidden' : 'visible'; sig.push(v.toFixed(3)); };
  const tr = (el, x, y, s = 1) => { const v = `translate(${px(x)}px, ${px(y)}px)` + (s !== 1 ? ` scale(${s.toFixed(4)})` : ''); el.style.transform = v; sig.push(v); };
  const blur = (el, b) => { el.style.filter = b > 0.05 ? `blur(${b.toFixed(2)}px)` : 'none'; sig.push(b.toFixed(2)); };
  // Το αγκίστρι.
  hook.forEach((e, i) => { const a = TL.hookIn[i]; const v = shown(t, a, TL.rise); o(e, v); blur(e, (1 - smooth(ramp(t, a, DIP))) * 6 + smooth(ramp(t, TL.rise - DIP, DIP)) * 6); tr(e, 0, (1 - smooth(ramp(t, a, 3 * DIP))) * 18); });
  // Οι λεζάντες.
  caps.forEach((e, i) => { const [a, b] = TL.caps[i]; const v = shown(t, a, b); o(e, v); blur(e, (1 - v) * 6); tr(e, 0, (1 - smooth(ramp(t, a, 3 * DIP))) * 14); });
  // Το κινητό: κρυφοκοιτάζει, ανεβαίνει στο rise, φεύγει προς τα κάτω στο exit.
  const up = spring(t, TL.rise - 0.25, 11, 0.86), down = smooth(ramp(t, TL.exit, 0.45));
  const peek = smooth(ramp(t, TL.peek, 0.5));
  const phoneY = H + 40 + (L.peekY - H - 40) * peek + (L.phoneY - L.peekY) * up + (H + 60 - L.phoneY) * down;
  tr(phone, 0, phoneY - 0); phone.style.top = '0px';
  o(phone, 1 - smooth(ramp(t, TL.exit + 0.2, 0.25)));
  o(badge, shown(t, TL.rise + 0.4, TL.exit));
  badge.style.left = px((W - badge.offsetWidth) / 2) + 'px';
  if (tag) o(tag, 1 - smooth(ramp(t, TL.end - 2 * DIP, 2 * DIP)));
  o(logo, 1 - smooth(ramp(t, TL.end - 2 * DIP, 2 * DIP)));
  // Η οθόνη: λήψη και κάμερα.
  const fr = frameAt(t), cam = camAt(t), k = (L.scrW / FILM.vw) * cam.z;
  const placeImg = (img) => { img.style.width = px(FILM.vw * k) + 'px'; tr(img, -cam.x * k, -cam.y * k); };
  await setImg(imgA, 'A', fr.under); await setImg(imgB, 'B', fr.top);
  sig.push(fr.under || '', fr.top, fr.a.toFixed(3), cam.z.toFixed(4));
  placeImg(imgA); placeImg(imgB); imgB.style.opacity = fr.a.toFixed(3); imgA.style.opacity = fr.ua.toFixed(3); sig.push(fr.ua.toFixed(3));
  // Το δάχτυλο: φτάνει 0,5″ πριν από το πάτημα, πατά (συμπίεση και κύμα), φεύγει.
  let tv = 0, tx = 0, ty = 0, ts = 1, rv = 0, rs = 1;
  for (const [tc, target, fx = 0.5, fy = 0.5] of TL.taps) {
    if (t < tc - 0.6 || t > tc + 0.6) continue;
    const bx = B[target] ? B[target] : TL.boxes[target]; const r = Array.isArray(bx[0]) ? bx[0] : bx;
    const camT = camAt(tc); const [sx, sy] = toStage(camT, phoneY, r[0] + r[2] * fx, r[1] + r[3] * fy);
    const u = spring(t, tc - 0.6, 12); tx = sx + 60 * (1 - u); ty = sy + 110 * (1 - u);
    tv = smooth(ramp(t, tc - 0.6, 0.2)) * (1 - smooth(ramp(t, tc + 0.3, 0.25)));
    ts = 1 - 0.16 * Math.exp(-(((t - tc) / 0.045) ** 2));
    if (t >= tc) { const q = (t - tc) / 0.4; if (q < 1) { rv = (1 - q) * 0.9; rs = 1 + q * 1.1; } }
  }
  o(touch, tv); tr(touch, tx - 37, ty - 37, ts);
  o(ripple, rv * tv); tr(ripple, tx - 37, ty - 37, rs);
  // Το κλείσιμο.
  const e0 = TL.end;
  o(endLogo, smooth(ramp(t, e0, 2 * DIP))); tr(endLogo, 0, (1 - spring(t, e0, 12)) * 24);
  o(endT, smooth(ramp(t, e0 + TL.endStep, DIP))); blur(endT, (1 - smooth(ramp(t, e0 + TL.endStep, DIP))) * 6);
  o(endS, smooth(ramp(t, e0 + 2 * TL.endStep, DIP))); blur(endS, (1 - smooth(ramp(t, e0 + 2 * TL.endStep, DIP))) * 6);
  const cu = spring(t, e0 + 3 * TL.endStep, 15, 0.8); o(cta, smooth(ramp(t, e0 + 3 * TL.endStep, DIP)));
  cta.style.left = px((W - cta.offsetWidth) / 2) + 'px'; tr(cta, 0, 0, cu >= 0.999 && t > e0 + 3 * TL.endStep + 1 ? 1 : 0.9 + 0.1 * cu);
  return sig.join('|');
};
// Για τον έλεγχο επικαλύψεων: τα κουτιά κάθε ορατού κειμένου στη σκηνή.
window.qaLayout = () => ({ boxes: [...stage.querySelectorAll('.hook, .cap, .badge, .tag, .endt, .ends, .cta')].filter((e) => e.style.visibility !== 'hidden' && +e.style.opacity > 0.5).map((e) => { const r = e.getBoundingClientRect(); return { cls: e.className, text: e.textContent, x: r.x, y: r.y, w: r.width, h: r.height }; }),
  phone: (() => { const r = phone.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, o: +phone.style.opacity }; })() });
})();
