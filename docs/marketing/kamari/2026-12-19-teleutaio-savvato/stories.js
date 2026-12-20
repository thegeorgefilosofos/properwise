// Τα τέσσερα stories του «Η τελευταία Κυριακή», Κυριακή 20/12. Στατικά καρέ 1080×1920:
//   1 · το ρολόι 10:04 με το «από τις 10:00 ως τις 10:04» (αγκίστρι, οδηγεί στο reel)·
//   2 · το «Σήμερα» με τις τρεις εκκρεμότητες μέσα στο δαχτυλίδι·
//   3 · «Όλα εντάξει για σήμερα.» και η ειδοποίηση της μαμάς·
//   4 · η ευχή, η βαλίτσα με το δώρο και η πρόσκληση με τη διεύθυνση.
// Τα 1–3 πατούν σε καθαρά καρέ της ταινίας (work/st/clean-<t>.png: film.html?clean=1, χωρίς λεζάντα· κάμερα ×1 στο 1, ×1,28 στα 2 και 3 με την πάνω άκρη στη θέση της ταινίας),
// οπότε κινητό, πλέγμα και φως είναι ακριβώς του reel. Πάνω τους μόνο τα κείμενα του story.
// Ζώνη: ό,τι διαβάζεται μένει από y 270 ως 1540 (πάνω η μπάρα του story, κάτω η απάντηση και τα αυτοκόλλητα).
(() => {
const C = window.FILM.COPY, ST = C.stories;
const W = 1080, H = 1920, px = Math.round;
const add = (p, tag, cls, st, text) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, st || {}); if (text != null) e.textContent = text; p.appendChild(e); return e; };
const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';

// Τίτλος με μία τονισμένη λέξη. Οι μικρές λέξεις πριν από την τονισμένη κολλούν μαζί της: καμία πρόθεση στο τέλος γραμμής.
const SMALL = new Set(['για', 'το', 'τη', 'την', 'τον', 'τα', 'τι', 'τις', 'η', 'ο', 'από', 'με', 'σε', 'στο', 'στη', 'ως', 'και', 'πριν']);
// Κάθε μικρή λέξη και κάθε ώρα κολλά με την επόμενη με αδιάσπαστο κενό: «από τις 10:00 ως τις 10:04», «πριν φύγεις».
const glue = (text) => text.split(' ').reduce((out, w, i, a) => out + w + (i === a.length - 1 ? '' : (SMALL.has(w.toLowerCase().replace(/^\*/, '')) || /^\d\d:\d\d$/.test(w)) ? '\u00a0' : ' '), '');
const title = (parent, cls, text, size, side = 90) => {
  const el = add(parent, 'div', 'abs ' + cls, { left: side + 'px', width: (W - 2 * side) + 'px', fontSize: size + 'px' });
  const parts = glue(text).split(/(\*[^*]+\*)/).filter(Boolean);
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part.startsWith('*')) continue;
    const next = parts[i + 1];
    if (!next || !next.startsWith('*')) { el.appendChild(document.createTextNode(part)); continue; }
    const words = part.split(' '); const tail = [];
    while (words.length > 1 && words[words.length - 1] === '') words.pop();
    while (words.length && SMALL.has(words[words.length - 1].toLowerCase())) tail.unshift(words.pop());
    if (words.length) { const tx = words.join(' '); el.appendChild(document.createTextNode(tx.endsWith('\u00a0') ? tx : tx + ' ')); }
    const g = add(el, 'span', 'nw');
    if (tail.length) g.appendChild(document.createTextNode(tail.join(' ') + ' '));
    add(g, 'span', 'hl', null, next.slice(1, -1));
    const after = parts[i + 2];
    if (after && /^[.;,:]/.test(after)) { g.appendChild(document.createTextNode(after[0])); parts[i + 2] = after.slice(1); }
  }
  return el;
};
const views = {};
const view = (n, bg) => {
  const v = add(stage, 'div', 'abs', { left: '0', top: '0', width: W + 'px', height: H + 'px', display: 'none' }); views[n] = v;
  if (bg) { const i = add(v, 'img', 'abs', { left: '0', top: '0', width: W + 'px', height: H + 'px' }); i.src = 'work/st/' + bg; v.bg = i; }
  return v;
};
// Το «Δεδομένα επίδειξης» στη θέση και στο μέγεθος της ταινίας (κέντρο 496px, 22px).
const demo = (v) => add(v, 'div', 'abs demo', { fontSize: '22px', padding: '11px 21px' }, C.demo);
const centre = (e) => { e.style.left = px((W - e.offsetWidth) / 2) + 'px'; };
const stack = (els, top, gaps) => { let y = top; els.forEach((e, i) => { e.style.top = px(y) + 'px'; y += e.offsetHeight + (gaps[i] || 0); }); return y; };
const heightOf = (els, gaps) => els.reduce((h, e, i) => h + e.offsetHeight + (i < els.length - 1 ? gaps[i] || 0 : 0), 0);

// ── 1 · Το ρολόι ──
const v1 = view(1, 'clean-28.6.png');
const k1 = add(v1, 'div', 'abs demo', { fontSize: '30px', padding: '16px 30px', color: 'var(--mkt-accent)' }, ST.s1.kicker);
const t1 = title(v1, 'cap', ST.s1.title.replace(', ', ',\n'), 66, 60); t1.style.whiteSpace = 'pre-line';

// ── 2 · Τι εκκρεμεί ──
const v2 = view(2, 'clean-9.7-z.png');
const t2 = title(v2, 'cap', ST.s2.title, 66);
const s2 = add(v2, 'div', 'abs ends', { left: '90px', width: (W - 180) + 'px', fontSize: '38px' }, ST.s2.sub);
const d2 = demo(v2);

// ── 3 · Η ειδοποίηση ──
const v3 = view(3, 'clean-23.4-z.png');
const t3 = title(v3, 'cap', ST.s3.title, 66);
const d3 = demo(v3);

// ── 5 · Το thumbnail του reel στο Instagram ──
// Το πλέγμα του προφίλ κόβει 3:4 στο κέντρο (y 240–1680): ετικέτα, τίτλος και ειδοποίηση μένουν εκεί.
// Το καρέ της ταινίας κατεβαίνει SHIFT (τέσσερα κελιά του πλέγματος στο ×1,28) και σβήνει προς τα πάνω
// μέσα σε χαρτί σχεδίου, ώστε ο τίτλος να έχει χώρο πάνω από το κινητό.
const SHIFT = 276;
const v5 = view(5);
add(v5, 'div', 'abs paper', { left: '0', top: '0', width: W + 'px', height: H + 'px', backgroundSize: '69px 69px' });
const fade = 'linear-gradient(180deg, transparent 0, black 340px)';
const bg5 = add(v5, 'img', 'abs', { left: '0', top: SHIFT + 'px', width: W + 'px', height: H + 'px', WebkitMaskImage: fade, maskImage: fade });
bg5.src = 'work/st/clean-23.4-z.png'; v5.bg = bg5;
const k5 = add(v5, 'div', 'abs demo', { fontSize: '30px', padding: '16px 30px', color: 'var(--mkt-accent)' }, C.coverKicker);
// Τρεις γραμμές νοήματος: «Πριν από το χωριό, / οι λογαριασμοί / της χρονιάς.»
const t5 = title(v5, 'cap', ST.thumb.title.replace(', ', ',\n').replace('* της', '*\nτης'), 90, 70); t5.style.whiteSpace = 'pre-line';
const d5 = demo(v5);

// ── 4 · Η ευχή και η πρόσκληση ──
const v4 = view(4);
const mask = 'radial-gradient(115% 80% at 50% 52%, black 55%, transparent 100%)';
add(v4, 'div', 'abs paper', { left: '0', top: '0', width: W + 'px', height: H + 'px', WebkitMaskImage: mask, maskImage: mask });
const GLOW = 1100, glow = add(v4, 'div', 'abs glow', { width: GLOW + 'px', height: GLOW + 'px', left: px((W - GLOW) / 2) + 'px' });
const LOGO = 300, logo = add(v4, 'img', 'abs', { width: LOGO + 'px', left: px((W - LOGO) / 2) + 'px' }); logo.src = '/brand/properwise-logotypo-skouro.svg';
const e4 = add(v4, 'div', 'abs endt', { left: '64px', width: (W - 128) + 'px', fontSize: '92px' }, C.endTitle);
const es4 = add(v4, 'div', 'abs ends', { left: '64px', width: (W - 128) + 'px', fontSize: '44px' }, C.endSub);
// Η βαλίτσα με το δώρο (Lucide «luggage» και «gift», ISC), όπως στο τέλος της ταινίας και στο εξώφυλλο.
const TW = 560, TH = 400;
const tile = add(v4, 'div', 'abs tile', { width: TW + 'px', height: TH + 'px', left: px((W - TW) / 2) + 'px', borderRadius: '52px' });
const LUG = 232, GIFT = px(LUG * 0.64), GAP = 32;
const lugW = LUG * 16 / 24, giftW = GIFT * 18 / 24, gx = (TW - (lugW + GAP + giftW)) / 2, ly = (TH - LUG * 18 / 24) / 2 - LUG * 2 / 24;
const lug = add(tile, 'div', 'lug', { width: LUG + 'px', height: LUG + 'px', left: px(gx - LUG * 4 / 24) + 'px', top: px(ly) + 'px' });
lug.innerHTML = `<svg width="${LUG}" height="${LUG}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">`
  + '<path d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2"/><path d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14"/>'
  + '<path d="M10 20h4"/><circle cx="16" cy="20" r="2"/><circle cx="8" cy="20" r="2"/></svg>';
const gift = add(tile, 'div', 'gift', { width: GIFT + 'px', height: GIFT + 'px', left: px(gx + lugW + GAP - GIFT * 3 / 24) + 'px', top: px(ly + LUG * 22 / 24 - GIFT * 21 / 24) + 'px' });
gift.innerHTML = `<svg width="${GIFT}" height="${GIFT}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${(1.5 * LUG / GIFT).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round">`
  + '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/>'
  + '<path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>';
const c4 = title(v4, 'ctal', C.ctaLine, 50, 70);
const b4 = add(v4, 'div', 'abs cta', { fontSize: '46px', padding: '24px 46px' }, C.cta);

window.FILM_DUR = 1 / 30;
window.__ready = async () => {
  await document.fonts.ready;
  await Promise.all([v1.bg.decode(), v2.bg.decode(), v3.bg.decode(), v5.bg.decode(), logo.decode()]);
  for (const n of [1, 2, 3, 4, 5]) views[n].style.display = 'block';
  // 1: ετικέτα και τίτλος στο κέντρο του χώρου πάνω από το πλακίδιο (το πλακίδιο αρχίζει στο 808).
  centre(k1);
  const h1 = heightOf([k1, t1], [44]);
  stack([k1, t1], px((290 + 760) / 2 - h1 / 2), [44]);
  // 2 και 3: ο τίτλος κάθεται πάνω από το «Δεδομένα επίδειξης» (κέντρο 496), όπως η λεζάντα της ταινίας.
  for (const [els, gaps, d] of [[[t2, s2], [18], d2], [[t3], [], d3]]) {
    centre(d); d.style.top = px(496 - d.offsetHeight / 2) + 'px';
    stack(els, 496 - d.offsetHeight / 2 - 36 - heightOf(els, gaps), gaps);
  }
  // 5: ετικέτα, τίτλος, «Δεδομένα επίδειξης», με την ειδοποίηση της ταινίας κάτω τους (κάθεται στο ~690 + SHIFT).
  centre(k5); centre(d5);
  stack([k5, t5, d5], 290, [40, 30]);
  // 4: σήμα, ευχή, πλακίδιο, πρόσκληση, κουμπί, κεντραρισμένα στη ζώνη 270–1540.
  centre(b4);
  const els4 = [logo, e4, es4, tile, c4, b4], g4 = [70, 22, 80, 72, 44];
  const top4 = px(905 - heightOf(els4, g4) / 2);
  stack(els4, top4, g4);
  glow.style.top = px(tile.offsetTop + TH / 2 - GLOW / 2) + 'px';
  window.__box = [1, 2, 3, 4].map((n) => [...views[n].querySelectorAll('.cap, .ends, .demo, .endt, .ctal, .cta, .tile, img:not(:first-child)')]
    .map((e) => [n, e.className || 'img', e.offsetTop, e.offsetTop + e.offsetHeight]));
};
window.render = async (n) => { for (const k of [1, 2, 3, 4, 5]) views[k].style.display = k === Math.round(n) ? 'block' : 'none'; return String(n); };
})();
