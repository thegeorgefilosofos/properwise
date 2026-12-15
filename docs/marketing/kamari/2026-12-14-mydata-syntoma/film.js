// Η μηχανή των δύο ταινιών της 14/12/2026 (myDATA «Έρχεται σύντομα» και «Γραφήματα»), v2 μετά τα σχόλια του ιδιοκτήτη:
// «απλά αλλά πολύ πυκνά… ζυγισμένα, στοιχισμένα, ακριβώς κεντραρισμένα». Ένα πλέγμα για 9:16 και 4:5:
//   · ετικέτα κατάστασης (μόνο στο myDATA) κεντραρισμένη πάνω· τίτλος κεντραρισμένος με σταθερή γραμμή βάσης·
//   · το κινητό ακριβώς στο κέντρο (PX = (W − PW) / 2, PW ζυγό), ίδια θέση σε κάθε χτύπο, ≥ 64 px από κάθε άκρη·
//   · μία ιδέα ανά χτύπο· η «κάμερα» πλησιάζει μέσα στην οθόνη την περιοχή που λέει ο τίτλος, με ήπιο ελατήριο.
// Ολα τα στυλ υπολογίζονται από το t μέσα στη window.render(t): καμία μετάβαση CSS, κανένας χρονομετρητής, κανένα
// Math.random ή Date.now. Οι οθόνες είναι λήψεις της εφαρμογής (capture.mjs → work/shots, work/boxes.json).
(() => {
const TL = JSON.parse(document.getElementById('timeline').textContent);
const FILM = window.FILM;
const Q = new URLSearchParams(location.search);
const fmt = Q.get('f') === '45' ? '45' : '916';
const W = 1080, H = fmt === '45' ? 1350 : 1920;
const px = Math.round, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = (t, a, d) => clamp((t - a) / d, 0, 1);
const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);
// Ελατήριο κλειστής μορφής, κρίσιμη απόσβεση (καμία υπερακόντιση). Μετά από 2″ κάθεται ακριβώς.
const spring = (t, a, w = 8) => { const x = t - a; if (x <= 0) return 0; if (x >= 2) return 1; return 1 - Math.exp(-w * x) * (1 + w * x); };
const $ = (id) => document.getElementById(id);
const add = (parent, tag, cls, style, text) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, style || {}); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
const C = FILM.COPY;

// ── Το πλέγμα. Ίδιο σχήμα στις δύο αναλογίες· οι αριθμοί είναι η κλίμακα του κάθε κάδρου. ──
const L = fmt === '916'
  ? { tagY: 262, tag: 30, base: 490, head: 64, demoY: 512, demo: 22, phoneY: 556, scrW: 586, BEZ: 14, title: 84, titleMid: 900,
      endLogoW: 520, endMid: 900, endT: 104, endS: 44, cta: 46 }
  : { tagY: 64, tag: 24, base: 236, head: 48, demoY: 254, demo: 18, phoneY: 300, scrW: 436, BEZ: 12, title: 74, titleMid: 640,
      endLogoW: 460, endMid: 640, endT: 92, endS: 40, cta: 42 };
const scrH = px(L.scrW * FILM.vh / FILM.vw), PW = L.scrW + 2 * L.BEZ, PH = scrH + 2 * L.BEZ;
const PX = (W - PW) / 2;   // PW ζυγό → ακέραιο, το ίδιο περιθώριο δεξιά και αριστερά
if (PX !== Math.floor(PX)) throw new Error('το πλάτος του κινητού πρέπει να είναι ζυγό');

const stage = $('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
add(stage, 'div', '', { position: 'absolute', inset: '0', background: 'linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-surface) 50%, var(--bg-base) 100%)' });
const tag = C.tag ? add(stage, 'div', 'abs tag', { fontSize: L.tag + 'px', top: L.tagY + 'px', padding: `${px(L.tag * 0.42)}px ${px(L.tag * 0.8)}px` }, C.tag) : null;
// Ο τίτλος του πρώτου χτύπου (χωρίς κινητό) στο μέσο του κάδρου· οι υπόλοιποι πάνω από το κινητό, σε σταθερή γραμμή βάσης.
const heads = C.heads.map((lines, i) => {
  const big = i === 0 && TL.titleFirst;
  const el = add(stage, 'div', 'abs head' + (big ? ' big' : ''), { left: '64px', width: (W - 128) + 'px', fontSize: (big ? L.title : L.head) + 'px' });
  lines.forEach((s, k) => add(el, 'div', k === lines.length - 1 && lines.length > 1 ? 'acc' : '', null, s));
  return el;
});
const demo = add(stage, 'div', 'abs demo', { left: '0', width: W + 'px', top: L.demoY + 'px', fontSize: L.demo + 'px' }, C.demo);
const phone = add(stage, 'div', 'abs phone', { left: PX + 'px', top: '0px', width: PW + 'px', height: PH + 'px', borderRadius: px(PW * 0.13) + 'px' });
const screen = add(phone, 'div', 'abs screen', { left: L.BEZ + 'px', top: L.BEZ + 'px', width: L.scrW + 'px', height: scrH + 'px', borderRadius: px(PW * 0.13 - L.BEZ) + 'px' });
const imgA = add(screen, 'img', 'abs shot'), imgB = add(screen, 'img', 'abs shot');
const touch = add(stage, 'div', 'abs touch', { width: '52px', height: '52px' });
const ripple = add(stage, 'div', 'abs ripple', { width: '52px', height: '52px' });
const endLogo = add(stage, 'img', 'abs', { width: L.endLogoW + 'px', left: px((W - L.endLogoW) / 2) + 'px' }); endLogo.src = '/brand/properwise-logotypo-skouro.svg';
const endT = add(stage, 'div', 'abs endt', { left: '64px', width: (W - 128) + 'px', fontSize: L.endT + 'px' }, C.endTitle);
const endS = add(stage, 'div', 'abs ends', { left: '64px', width: (W - 128) + 'px', fontSize: L.endS + 'px' }, C.endSub);
const cta = add(stage, 'div', 'abs cta', { fontSize: L.cta + 'px', padding: `${px(L.cta * 0.5)}px ${px(L.cta * 0.9)}px` }, C.cta);

// ── Οθόνες και κάμερα ──
const B = FILM.boxes;
const FADE = 0.3;   // πέρασμα οθόνης: η παλιά σβήνει στο φόντο, μετά μπαίνει η νέα· ποτέ οι δύο μαζί
const frameAt = (t) => {
  let i = -1; for (let k = 0; k < TL.shots.length; k++) if (TL.shots[k][0] <= t + 1e-9) i = k;
  const pick = (k, tt) => { const [t0, src] = TL.shots[Math.max(0, k)]; if (src.startsWith('seq:')) { const fr = B.seq[src.slice(4)]; return fr[clamp(Math.floor((tt - Math.max(0, t0)) * TL.fps + 1e-6), 0, fr.length - 1)]; } return B.still[src.slice(6)]; };
  const cur = pick(i, t), e = TL.shots[Math.max(0, i)];
  if (i > 0 && e[2] === 'fade' && t < e[0] + 2 * FADE) return { top: cur, under: pick(i - 1, e[0] - 1e-6), a: ease(ramp(t, e[0] + FADE, FADE)), ua: 1 - ease(ramp(t, e[0], FADE)) };
  return { top: cur, under: null, a: 1, ua: 0 };
};
const viewOf = (name) => { const v = TL.views[name]; return { z: Math.max(1, FILM.vw / v[2]), x: v[0], y: v[1] }; };
const camAt = (t) => {
  const vs = TL.cams; let s = viewOf(vs[0][1]);
  for (let k = 1; k < vs.length; k++) { if (vs[k][0] > t) break; const n = viewOf(vs[k][1]); const u = vs[k][2] === 'cut' ? 1 : spring(t, vs[k][0], 7);
    s = { z: Math.exp(Math.log(s.z) + (Math.log(n.z) - Math.log(s.z)) * u), x: s.x + (n.x - s.x) * u, y: s.y + (n.y - s.y) * u }; }
  // Το κάδρο δεν βγαίνει ποτέ έξω από τη λήψη.
  s.x = clamp(s.x, 0, FILM.vw - FILM.vw / s.z); s.y = clamp(s.y, 0, FILM.vh - FILM.vh / s.z);
  return s;
};
const toStage = (cam, phoneY, ax, ay) => { const k = (L.scrW / FILM.vw) * cam.z; return [PX + L.BEZ + (ax - cam.x) * k, phoneY + L.BEZ + (ay - cam.y) * k]; };

const loaded = { A: '', B: '' };
const setImg = async (img, key, name) => { if (!name) { img.style.visibility = 'hidden'; return; } img.style.visibility = 'visible'; const src = 'work/shots/' + name + '.png'; if (loaded[key] !== src) { loaded[key] = src; img.src = src; await img.decode(); } };

window.__ready = async () => {
  await document.fonts.ready; await endLogo.decode();
  // Σταθερή γραμμή βάσης: ο τίτλος κάθεται με την κάτω άκρη του στο L.base, μία ή δύο γραμμές.
  heads.forEach((e, i) => { if (i === 0 && TL.titleFirst) e.style.top = px(L.titleMid - e.offsetHeight / 2) + 'px'; else e.style.top = (L.base - e.offsetHeight) + 'px'; });
  // Το κλείσιμο: σήμα, τίτλος, υπότιτλος, κουμπί, στοιβαγμένα και κεντραρισμένα κάθετα γύρω από το L.endMid.
  const gap = px(L.endS * 0.8), lh = px(L.endLogoW * endLogo.naturalHeight / endLogo.naturalWidth);
  const tot = lh + gap + endT.offsetHeight + px(gap * 0.5) + endS.offsetHeight + px(gap * 1.4) + cta.offsetHeight;
  let y = px(L.endMid - tot / 2);
  endLogo.style.top = y + 'px'; y += lh + gap; endT.style.top = y + 'px'; y += endT.offsetHeight + px(gap * 0.5);
  endS.style.top = y + 'px'; y += endS.offsetHeight + px(gap * 1.4); cta.style.top = y + 'px';
  if (tag) tag.style.left = px((W - tag.offsetWidth) / 2) + 'px';
  cta.style.left = px((W - cta.offsetWidth) / 2) + 'px';
};
window.render = async (t) => {
  const sig = [];
  const o = (el, v) => { el.style.opacity = v.toFixed(3); el.style.visibility = v <= 0.001 ? 'hidden' : 'visible'; sig.push(v.toFixed(3)); };
  const tr = (el, x, y, s = 1) => { const v = `translate(${px(x)}px, ${px(y)}px)` + (s !== 1 ? ` scale(${s.toFixed(4)})` : ''); el.style.transform = v; sig.push(v); };
  // Οι τίτλοι: μπαίνουν σε 0,45″ (ανεβαίνουν 14 px), βγαίνουν σε 0,3″, ποτέ δύο μαζί.
  heads.forEach((e, i) => { const [a, b] = TL.heads[i]; const v = ease(ramp(t, a, 0.45)) * (1 - ease(ramp(t, b - 0.3, 0.3))); o(e, v); tr(e, 0, (1 - ease(ramp(t, a, 0.6))) * 14); });
  // Το κινητό: ανεβαίνει στο rise (κρίσιμη απόσβεση), φεύγει προς τα κάτω στο exit.
  const up = spring(t, TL.rise, 6), down = ease(ramp(t, TL.exit, 0.6));
  const phoneY = L.phoneY + (H + 40 - L.phoneY) * (1 - up) + (H + 40 - L.phoneY) * down;
  tr(phone, 0, phoneY);
  const pv = t < TL.rise ? 0 : 1 - ease(ramp(t, TL.exit + 0.25, 0.35)); o(phone, pv);
  o(demo, ease(ramp(t, TL.rise + 0.5, 0.45)) * (1 - ease(ramp(t, TL.exit - 0.3, 0.3))));
  if (tag) o(tag, 1 - ease(ramp(t, TL.end - 0.4, 0.4)));
  // Η οθόνη: λήψη και κάμερα.
  const fr = frameAt(t), cam = camAt(t), k = (L.scrW / FILM.vw) * cam.z;
  await setImg(imgA, 'A', fr.under); await setImg(imgB, 'B', fr.top);
  const place = (img) => { img.style.width = (FILM.vw * k).toFixed(3) + 'px'; img.style.transform = `translate(${(-cam.x * k).toFixed(2)}px, ${(-cam.y * k).toFixed(2)}px)`; };
  place(imgA); place(imgB); imgB.style.opacity = fr.a.toFixed(3); imgA.style.opacity = fr.ua.toFixed(3);
  sig.push(fr.under || '', fr.top, fr.a.toFixed(3), fr.ua.toFixed(3), cam.z.toFixed(5), cam.x.toFixed(3), cam.y.toFixed(3));
  // Το δάχτυλο: ήσυχος κύκλος, φτάνει 0,7″ πριν, πατά, φεύγει.
  let tv = 0, tx = 0, ty = 0, ts = 1, rv = 0, rs = 1;
  for (const [tc, target, fx = 0.5, fy = 0.5] of TL.taps) {
    if (t < tc - 0.8 || t > tc + 0.8) continue;
    const r = B[target]; const camT = camAt(tc); const [sx, sy] = toStage(camT, L.phoneY, r[0] + r[2] * fx, r[1] + r[3] * fy);
    const u = spring(t, tc - 0.8, 9); tx = sx + 40 * (1 - u); ty = sy + 70 * (1 - u);
    tv = ease(ramp(t, tc - 0.8, 0.3)) * (1 - ease(ramp(t, tc + 0.35, 0.3)));
    ts = 1 - 0.14 * Math.exp(-(((t - tc) / 0.05) ** 2));
    if (t >= tc) { const q = (t - tc) / 0.45; if (q < 1) { rv = (1 - q) * 0.7; rs = 1 + q * 0.9; } }
  }
  o(touch, tv); tr(touch, tx - 26, ty - 26, ts);
  o(ripple, rv * tv); tr(ripple, tx - 26, ty - 26, rs);
  // Το κλείσιμο.
  const e0 = TL.end, st = TL.endStep;
  o(endLogo, ease(ramp(t, e0, 0.45))); tr(endLogo, 0, (1 - ease(ramp(t, e0, 0.6))) * 14);
  o(endT, ease(ramp(t, e0 + st, 0.45))); tr(endT, 0, (1 - ease(ramp(t, e0 + st, 0.6))) * 14);
  o(endS, ease(ramp(t, e0 + 2 * st, 0.45))); tr(endS, 0, (1 - ease(ramp(t, e0 + 2 * st, 0.6))) * 14);
  o(cta, ease(ramp(t, e0 + 3 * st, 0.45))); tr(cta, 0, (1 - ease(ramp(t, e0 + 3 * st, 0.6))) * 14);
  return sig.join('|');
};
// Για τις μετρήσεις κεντραρίσματος και περιθωρίων (plan.md).
window.qaLayout = () => {
  const r = (e) => { const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; };
  const vis = (e) => e.style.visibility !== 'hidden' && +e.style.opacity > 0.5;
  return { phone: vis(phone) ? r(phone) : null, heads: heads.filter(vis).map((e) => ({ text: e.textContent, ...r(e) })), tag: tag && vis(tag) ? r(tag) : null,
    end: [endLogo, endT, endS, cta].filter(vis).map(r) };
};
})();
