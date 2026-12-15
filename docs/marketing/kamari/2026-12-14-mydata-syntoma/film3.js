// v3 (σχόλια ιδιοκτήτη: «δεν έχουν κίνηση… login και περιήγηση μέσα στο app… λιγότερα»): η μηχανή παίζει μία
// συνεχή καταγραφή της εφαρμογής στα 60 fps (recorder.mjs → work/journey.json, work/v3/*.png) μέσα σε κινητό ακριβώς
// στο κέντρο, με έναν τίτλο ανά χτύπο, ζουμ με ελατήριο εκεί που γίνεται η δουλειά, πέρασμα σελίδας όπως στην
// εφαρμογή, ήσυχο κύμα στα πατήματα και ήπια αιώρηση του κινητού. Ο χρόνος της ταινίας και της καταγραφής είναι ένας:
// t = t0 + καρέ / fps. Ολα τα στυλ υπολογίζονται από το t μέσα στη window.render(t).
(() => {
const TL = JSON.parse(document.getElementById('timeline').textContent);
const FILM = window.FILM, J = FILM.journey;
const Q = new URLSearchParams(location.search);
const fmt = Q.get('f') === '45' ? '45' : '916';
const W = 1080, H = fmt === '45' ? 1350 : 1920;
const px = Math.round, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = (t, a, d) => clamp((t - a) / d, 0, 1);
const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);
const spring = (t, a, w = 8) => { const x = t - a; if (x <= 0) return 0; if (x >= 2) return 1; return 1 - Math.exp(-w * x) * (1 + w * x); };
const add = (parent, tag, cls, style, text) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, style || {}); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
const C = FILM.COPY, FPS = J.fps;
const INTRO = TL.intro || 0;   // v4: άνοιγμα με το σήμα της PROPERWISE στο κέντρο, πριν ανέβει το κινητό
const tOf = (f) => TL.t0 + f / FPS;
const mk = (name) => J.marks.find((m) => m.name === name);
const tEnd = tOf(J.frames.length);
const T_EXIT = tEnd - 0.15, T_END = tEnd + 0.35;

const L = fmt === '916'
  ? { tagY: 262, tag: 30, base: 490, head: 66, demoY: 512, demo: 22, phoneY: 553, scrW: 536, BEZ: 14, endLogoW: 620, endMid: 900, endT: 104, endS: 44, cta: 46 }
  : { tagY: 64, tag: 24, base: 236, head: 50, demoY: 254, demo: 18, phoneY: 300, scrW: 404, BEZ: 12, endLogoW: 540, endMid: 640, endT: 92, endS: 40, cta: 42 };
// v4.2 (ιδιοκτήτης: «οι οθόνες κόβονται, τα θέλω όλα να φαίνονται όπως θα τα βλέπει πραγματικά ο χρήστης»): ολόκληρη
// η οθόνη του κινητού, χωρίς ζουμ· γραμμή κατάστασης επάνω (SB) και λωρίδα αρχικής οθόνης κάτω (HI), σε CSS px της θύρας.
const SB = 47, HI = 34, K0 = L.scrW / J.vw;
const scrH = px(L.scrW * (SB + J.vh + HI) / J.vw), PW = L.scrW + 2 * L.BEZ, PH = scrH + 2 * L.BEZ, PX = (W - PW) / 2;
if (PX !== Math.floor(PX)) throw new Error('το πλάτος του κινητού πρέπει να είναι ζυγό');

const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
add(stage, 'div', '', { position: 'absolute', inset: '0', background: 'linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-surface) 50%, var(--bg-base) 100%)' });
const tag = C.tag ? add(stage, 'div', 'abs tag', { fontSize: L.tag + 'px', top: L.tagY + 'px', padding: `${px(L.tag * 0.42)}px ${px(L.tag * 0.8)}px` }, C.tag) : null;
const heads = TL.heads.map((_, i) => { const lines = C.heads[i]; const el = add(stage, 'div', 'abs head', { left: '64px', width: (W - 128) + 'px', fontSize: L.head + 'px' });
  lines.forEach((s, k) => add(el, 'div', k === lines.length - 1 && lines.length > 1 ? 'acc' : '', null, s)); return el; });
const demo = add(stage, 'div', 'abs demo', { left: '0', width: W + 'px', top: L.demoY + 'px', fontSize: L.demo + 'px' }, C.demo);
const phone = add(stage, 'div', 'abs phone', { left: PX + 'px', top: '0px', width: PW + 'px', height: PH + 'px', borderRadius: px(PW * 0.13) + 'px' });
const screen = add(phone, 'div', 'abs screen', { left: L.BEZ + 'px', top: L.BEZ + 'px', width: L.scrW + 'px', height: scrH + 'px', borderRadius: px(PW * 0.13 - L.BEZ) + 'px' });
const sbar = add(screen, 'div', 'abs sbar', { left: '0', top: '0', width: L.scrW + 'px', height: px(SB * K0) + 'px', fontSize: (15.5 * K0).toFixed(2) + 'px', padding: `0 ${px(30 * K0)}px 0 ${px(34 * K0)}px` });
add(sbar, 'span', 'sb-time', null, J.clock || '');
const sbIcons = add(sbar, 'span', 'sb-icons', { gap: px(6 * K0) + 'px' });
sbIcons.innerHTML = `<svg viewBox="0 0 18 12" width="${px(18 * K0)}" height="${px(12 * K0)}"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>`
  + `<svg viewBox="0 0 16 12" width="${px(16 * K0)}" height="${px(12 * K0)}"><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0z"/><path d="M3.4 6.8a6.5 6.5 0 0 1 9.2 0l-1.5 1.5a4.4 4.4 0 0 0-6.2 0z"/><path d="M1.2 4.6a9.6 9.6 0 0 1 13.6 0l-1.5 1.5a7.5 7.5 0 0 0-10.6 0z"/></svg>`
  + `<svg viewBox="0 0 27 13" width="${px(27 * K0)}" height="${px(13 * K0)}"><rect x="0.5" y="0.5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity="0.4"/><rect x="2.5" y="2.5" width="17" height="8" rx="2"/><rect x="25" y="4.5" width="1.6" height="4" rx="0.8" opacity="0.4"/></svg>`;
const app = add(screen, 'div', 'abs', { left: '0', top: px(SB * K0) + 'px', width: L.scrW + 'px', height: px(J.vh * K0) + 'px', overflow: 'hidden' });
const hbar = add(screen, 'div', 'abs hbar', { left: '0', top: px((SB + J.vh) * K0) + 'px', width: L.scrW + 'px', height: (scrH - px((SB + J.vh) * K0)) + 'px' });
add(hbar, 'div', 'abs hbar-line', { width: px(134 * K0) + 'px', height: px(5 * K0) + 'px', left: px((L.scrW - 134 * K0) / 2) + 'px', top: px(20 * K0) + 'px' });
const imgA = add(app, 'img', 'abs shot'), imgB = add(app, 'img', 'abs shot');
// Το χρώμα της γραμμής κατάστασης και της κάτω λωρίδας: η πρώτη και η τελευταία γραμμή του καρέ της εφαρμογής.
const edge = document.createElement('canvas'); edge.width = 1; edge.height = 2; const ectx = edge.getContext('2d', { willReadFrequently: true });
const edgeColors = (img) => { ectx.drawImage(img, 4, 1, 1, 1, 0, 0, 1, 1); ectx.drawImage(img, 4, img.naturalHeight - 2, 1, 1, 0, 1, 1, 1);
  const d = ectx.getImageData(0, 0, 1, 2).data; return [`rgb(${d[0]},${d[1]},${d[2]})`, `rgb(${d[4]},${d[5]},${d[6]})`]; };
const TOUCH = 44;
const touch = add(stage, 'div', 'abs touch', { width: TOUCH + 'px', height: TOUCH + 'px' });
const ripple = add(stage, 'div', 'abs ripple', { width: TOUCH + 'px', height: TOUCH + 'px' });
const endLogo = add(stage, 'img', 'abs', { width: L.endLogoW + 'px', left: px((W - L.endLogoW) / 2) + 'px' }); endLogo.src = '/brand/properwise-logotypo-skouro.svg';
const introLogo = add(stage, 'img', 'abs', { width: L.endLogoW + 'px', left: px((W - L.endLogoW) / 2) + 'px' }); introLogo.src = endLogo.src;
const endT = add(stage, 'div', 'abs endt', { left: '64px', width: (W - 128) + 'px', fontSize: L.endT + 'px' }, C.endTitle);
const endS = add(stage, 'div', 'abs ends', { left: '64px', width: (W - 128) + 'px', fontSize: L.endS + 'px' }, C.endSub);
const cta = add(stage, 'div', 'abs cta', { fontSize: L.cta + 'px', padding: `${px(L.cta * 0.5)}px ${px(L.cta * 0.9)}px` }, C.cta);

// ── Η κάμερα μέσα στην οθόνη: ένα κάδρο ανά σημάδι «zoom:…» ──
// fit: το στοιχείο γεμίζει το πλάτος (χωρίς τα περιθώρια της εφαρμογής), κοντά στο πάνω τρίτο· full: όλη η οθόνη·
// close: κοντινό πάνω στο στοιχείο (ως ×1,6), για τη στιγμή που μετρά.
const VW = J.vw, VH = J.vh;
const viewFor = (rule, box) => {
  if (rule === 'full' || !box || TL.fullScreen) return { z: 1, x: 0, y: 0 };
  const [bx, by, , bh] = box;
  // fit: ×1,06 κεντραρισμένο, κόβει μόνο τα πλάγια περιθώρια της εφαρμογής· close: ×1,5 από την αριστερή άκρη του στοιχείου.
  const z = rule === 'close' ? 1.5 : 1.06, vw = VW / z, vh = VH / z;
  const x = rule === 'close' ? clamp(bx - 14, 0, VW - vw) : (VW - vw) / 2;
  const y = clamp(by + bh / 2 - vh * (rule === 'close' ? 0.4 : 0.35), 0, VH - vh);
  return { z, x, y };
};
const cams = TL.cams.map(([name, rule]) => { const m = mk(name); if (!m) throw new Error('λείπει το σημάδι ' + name); return { t: tOf(m.f), v: viewFor(rule, m.box) }; });
const camAt = (t) => {
  let s = cams[0].v;
  for (let k = 1; k < cams.length; k++) { if (cams[k].t > t) break; const n = cams[k].v, u = spring(t, cams[k].t, 6);
    s = { z: Math.exp(Math.log(s.z) + (Math.log(n.z) - Math.log(s.z)) * u), x: s.x + (n.x - s.x) * u, y: s.y + (n.y - s.y) * u }; }
  return s;
};
// ── Οι σελίδες: πέρασμα όπως στην εφαρμογή, η νέα μπαίνει από δεξιά, η παλιά υποχωρεί λίγο αριστερά. ──
const pages = J.marks.filter((m) => m.name.startsWith('page:')).slice(1).map((m) => tOf(m.f));
const SLIDE = 0.42;
// Ανάμεσα στο πάτημα που αλλάζει σελίδα και στην αλλαγή, η καταγραφή κρατά το καρέ του πατήματος (+2): ο πάγκος της
// σύνδεσης δεν έχει διακομιστή και μετά από λίγο γράφει σφάλμα δικτύου, που δεν είναι μέρος της διαδρομής.
const freeze = J.marks.filter((m) => m.name.startsWith('page:') && m.f > 0).map((p) => {
  const tp = J.marks.filter((m) => m.name.startsWith('tap:') && m.f <= p.f).pop();
  return tp && p.f - tp.f < FPS ? [tp.f + 2, p.f] : null; }).filter(Boolean);
const frameName = (t) => { let f = clamp(Math.floor((t - TL.t0) * FPS + 1e-6), 0, J.frames.length - 1);
  for (const [a, b] of freeze) if (f > a && f < b) f = a; return J.frames[f]; };
const taps = J.marks.filter((m) => m.name.startsWith('tap:')).map((m) => ({ t: tOf(m.f), box: m.box }));

const baselineOf = (el) => { const line = el.lastElementChild || el; const m = document.createElement('span'); m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  line.appendChild(m); const y = m.getBoundingClientRect().top; m.remove(); return y; };
const loaded = { A: '', B: '' };
const setImg = async (img, key, name) => { if (!name) { img.style.visibility = 'hidden'; return; } img.style.visibility = 'visible'; const src = 'work/v3/' + name + '.png'; if (loaded[key] !== src) { loaded[key] = src; img.src = src; await img.decode(); img.__edge = edgeColors(img); } };
// v4.4: τα όρια των τίτλων στα ίδια σημάδια· η αλλαγή είναι αληθινό διασταυρούμενο σβήσιμο (0,5″ γύρω από το σημάδι,
// άθροισμα αδιαφάνειας 1, χωρίς κενό).
const XF = 0.5;
const headTimes = TL.heads.map(([a, b]) => [a === 0 ? null : tOf(mk(a).f), b === 'end' ? null : tOf(mk(b).f)]);

window.__ready = async () => {
  await document.fonts.ready; await endLogo.decode(); await introLogo.decode();
  introLogo.style.top = px(L.endMid - (L.endLogoW * introLogo.naturalHeight / introLogo.naturalWidth) / 2) + 'px';
  // v4.4: η γραμμή βάσης της τελευταίας γραμμής κάθε τίτλου σε ακέραιο px της σκηνής.
  heads.forEach((e) => { e.style.top = (L.base - e.offsetHeight) + 'px'; const y = baselineOf(e); e.style.top = (L.base - e.offsetHeight + Math.round(y) - y) + 'px'; });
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
  // v4.3 (ιδιοκτήτης: «το κινητό να μην κουνιέται πάνω κάτω, ούτε το properwise.gr»): κανένα στοιχείο έξω από την
  // οθόνη δεν μετακινείται ούτε αλλάζει κλίμακα. Κινείται μόνο το περιεχόμενο της οθόνης· ό,τι άλλο, μόνο αδιαφάνεια.
  // Οι τίτλοι αλλάζουν επί τόπου (διασταυρούμενο σβήσιμο), στην ίδια γραμμή βάσης.
  heads.forEach((e, i) => { const [a, b] = headTimes[i];
    const vin = a == null ? ease(ramp(t, INTRO + 0.25, 0.45)) : ease(ramp(t, a - XF / 2, XF));
    const vout = b == null ? 1 - ease(ramp(t, T_EXIT - 0.3, 0.3)) : 1 - ease(ramp(t, b - XF / 2, XF));
    o(e, vin * vout); tr(e, 0, 0); });
  // Το σήμα: μπαίνει, κάθεται, ανεβαίνει λίγο και σβήνει πριν έρθει το κινητό.
  if (INTRO > 0) { o(introLogo, ease(ramp(t, 0.1, 0.5)) * (1 - ease(ramp(t, INTRO - 0.3, 0.4)))); tr(introLogo, 0, 0); } else o(introLogo, 0);
  // Το κινητό: ακίνητο σε όλη τη διάρκεια, μπαίνει και φεύγει μόνο με σβήσιμο.
  tr(phone, 0, L.phoneY);
  o(phone, ease(ramp(t, INTRO > 0 ? INTRO - 0.3 : 0, 0.45)) * (1 - ease(ramp(t, T_EXIT, 0.5))));
  o(demo, ease(ramp(t, INTRO + 0.6, 0.45)) * (1 - ease(ramp(t, T_EXIT - 0.3, 0.3))));
  if (tag) o(tag, 1 - ease(ramp(t, T_END - 0.4, 0.4)));
  // Η οθόνη.
  const cam = camAt(t), k = (L.scrW / VW) * cam.z;
  const pt = pages.find((p) => t >= p && t < p + SLIDE);
  const place = (img, dx) => { img.style.width = (VW * k).toFixed(3) + 'px'; img.style.transform = `translate(${(-cam.x * k + dx).toFixed(2)}px, ${(-cam.y * k).toFixed(2)}px)`; };
  if (pt != null) {
    const u = ease(ramp(t, pt, SLIDE));
    await setImg(imgA, 'A', frameName(pt - 1e-6)); await setImg(imgB, 'B', frameName(t));
    place(imgA, -0.28 * L.scrW * u); place(imgB, L.scrW * (1 - u)); imgA.style.opacity = (1 - 0.5 * u).toFixed(3); imgB.style.opacity = '1';
    sig.push('p', u.toFixed(4));
  } else {
    await setImg(imgA, 'A', null); await setImg(imgB, 'B', frameName(t)); place(imgB, 0); imgB.style.opacity = '1';
  }
  // Το χρώμα της γραμμής κατάστασης ακολουθεί το πέρασμα σελίδας (μείξη), χωρίς απότομη αλλαγή.
  const mixE = (k) => { if (!imgB.__edge) return null; if (pt == null || !imgA.__edge) return imgB.__edge[k]; const u = ease(ramp(t, pt, SLIDE));
    return `color-mix(in srgb, ${imgA.__edge[k]} ${(100 * (1 - u)).toFixed(1)}%, ${imgB.__edge[k]})`; };
  if (imgB.__edge) { sbar.style.background = mixE(0); hbar.style.background = mixE(1); sig.push(sbar.style.background); }
  sig.push(loaded.A, loaded.B, cam.z.toFixed(5), cam.x.toFixed(3), cam.y.toFixed(3));
  // Το δάχτυλο: μικρός ήσυχος κύκλος, φτάνει 0,5″ πριν από το πάτημα, κύμα στο πάτημα.
  let tv = 0, tx = 0, ty = 0, ts = 1, rv = 0, rs = 1;
  for (const tp of taps) {
    if (t < tp.t - 0.55 || t > tp.t + 0.6) continue;
    const c = camAt(tp.t), kk = (L.scrW / VW) * c.z, [bx, by, bw, bh] = tp.box;
    const sx = PX + L.BEZ + (bx + (bw > 200 ? bw * 0.78 : bw / 2) - c.x) * kk, sy = L.phoneY + L.BEZ + px(SB * K0) + (by + bh / 2 - c.y) * kk;
    // v4.4: λεπτός δακτύλιος χωρίς γέμισμα, ώστε το κείμενο του πεδίου να διαβάζεται· στα φαρδιά πεδία πατά στο δεξί
    // τέταρτο, όπου το κείμενο σπάνια φτάνει. Εμφανίζεται επί τόπου και σβήνει με ήπιο κύμα.
    tx = sx; ty = sy;
    tv = ease(ramp(t, tp.t - 0.35, 0.25)) * (1 - ease(ramp(t, tp.t + 0.3, 0.3)));
    ts = 1 - 0.08 * Math.exp(-(((t - tp.t) / 0.05) ** 2));
    if (t >= tp.t) { const q = (t - tp.t) / 0.45; if (q < 1) { rv = (1 - q) * 0.45; rs = 1 + q * 0.6; } }
  }
  o(touch, tv * 0.6); tr(touch, tx - TOUCH / 2, ty - TOUCH / 2, ts);
  o(ripple, rv * tv); tr(ripple, tx - TOUCH / 2, ty - TOUCH / 2, rs);
  const st = 0.35;
  // Η κάρτα του τέλους: ακίνητη, μόνο σβήσιμο, ένα στοιχείο μετά το άλλο.
  o(endLogo, ease(ramp(t, T_END, 0.45))); tr(endLogo, 0, 0);
  o(endT, ease(ramp(t, T_END + st, 0.45))); tr(endT, 0, 0);
  o(endS, ease(ramp(t, T_END + 2 * st, 0.45))); tr(endS, 0, 0);
  o(cta, ease(ramp(t, T_END + 3 * st, 0.45))); tr(cta, 0, 0);
  return sig.join('|');
};
window.FILM_DUR = T_END + TL.endHold;
// Για τον έλεγχο: η γραμμή βάσης της τελευταίας γραμμής κάθε τίτλου και τα κουτιά των σταθερών στοιχείων (px της σκηνής).
window.qaLayout = () => {
  const base = (el) => Math.round(baselineOf(el) * 100) / 100;
  const bx = (el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 100) / 100); };
  return { headO: heads.map((e) => Number(e.style.opacity)), heads: heads.map(base), tag: tag ? bx(tag) : null, phone: bx(phone), endLogo: bx(endLogo), endT: bx(endT), endS: bx(endS), cta: bx(cta), intro: bx(introLogo) };
};
// Για τις μετρήσεις και τον ήχο: οι χρόνοι των γεγονότων.
window.FILM_EVENTS = { taps: taps.map((x) => x.t), keys: J.marks.filter((m) => m.name === 'key').map((m) => tOf(m.f)), pages, end: T_END, exit: T_EXIT };
})();
