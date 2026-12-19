// Το εξώφυλλο του «Το τελευταίο Σάββατο». Στατικό: η window.render(t) δεν αλλάζει τίποτα με τον χρόνο.
// Ζώνες: ό,τι διαβάζεται μένει μέσα στο y 250–1536 του 9:16 και στο κεντρικό 1080×1350 (κοπή του πλέγματος του Instagram).
(() => {
const C = window.FILM.COPY;
const fmt = new URLSearchParams(location.search).get('f') === '45' ? '45' : '916';
const W = 1080, H = fmt === '45' ? 1350 : 1920, k = fmt === '45' ? 0.8 : 1;
const S = (v) => Math.round(v * k), px = Math.round;
const add = (p, tag, cls, st, text) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, st || {}); if (text != null) e.textContent = text; p.appendChild(e); return e; };
const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';

const TW = S(600), TH = S(430);
const mask = `radial-gradient(60% ${fmt === '45' ? 40 : 30}% at 50% 56%, black 20%, transparent 100%)`;
add(stage, 'div', 'abs paper', { left: '0', top: '0', width: W + 'px', height: H + 'px', WebkitMaskImage: mask, maskImage: mask });
const GLOW = S(1100);
const glow = add(stage, 'div', 'abs glow', { width: GLOW + 'px', height: GLOW + 'px', left: px((W - GLOW) / 2) + 'px' });

const kick = add(stage, 'div', 'abs demo', { fontSize: S(30) + 'px', padding: `${S(16)}px ${S(30)}px`, color: 'var(--mkt-accent)' }, C.coverKicker);
const title = add(stage, 'div', 'abs cap', { left: S(90) + 'px', width: (W - 2 * S(90)) + 'px', fontSize: S(86) + 'px', lineHeight: '1.08', letterSpacing: '-0.04em' });
for (const [i, part] of C.coverTitle.split('*').entries()) { const sp = add(title, 'span', i % 2 ? 'hl' : '', null, part); }

const tile = add(stage, 'div', 'abs tile', { width: TW + 'px', height: TH + 'px', left: px((W - TW) / 2) + 'px', borderRadius: S(56) + 'px' });
// Βαλίτσα (Lucide «luggage», x 4–20) και δώρο (Lucide «gift», x 3–21), πάτος με πάτο, κεντραρισμένα κατά το σχέδιο.
const LUG = S(250), GIFT = px(LUG * 0.64), GAP = S(34);
const lugW = LUG * 16 / 24, giftW = GIFT * 18 / 24, gx = (TW - (lugW + GAP + giftW)) / 2, ly = (TH - LUG * 18 / 24) / 2 - LUG * 2 / 24;
const lug = add(tile, 'div', 'lug', { width: LUG + 'px', height: LUG + 'px', left: px(gx - LUG * 4 / 24) + 'px', top: px(ly) + 'px' });
lug.innerHTML = `<svg width="${LUG}" height="${LUG}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">`
  + '<path d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2"/><path d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14"/>'
  + '<path d="M10 20h4"/><circle cx="16" cy="20" r="2"/><circle cx="8" cy="20" r="2"/></svg>';
const gift = add(tile, 'div', 'gift', { width: GIFT + 'px', height: GIFT + 'px', left: px(gx + lugW + GAP - GIFT * 3 / 24) + 'px', top: px(ly + LUG * 22 / 24 - GIFT * 21 / 24) + 'px' });
gift.innerHTML = `<svg width="${GIFT}" height="${GIFT}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${(1.5 * LUG / GIFT).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round">`
  + '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/>'
  + '<path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>';
const LOGO = S(300);
const logo = add(stage, 'img', 'abs', { width: LOGO + 'px', left: px((W - LOGO) / 2) + 'px' }); logo.src = '/brand/properwise-logotypo-skouro.svg';

window.FILM_DUR = 1 / 30;
window.__ready = async () => {
  await document.fonts.ready; await logo.decode();
  const lh = px(LOGO * logo.naturalHeight / logo.naturalWidth);
  const g1 = S(44), g2 = S(84), g3 = S(96);
  const total = kick.offsetHeight + g1 + title.offsetHeight + g2 + TH + g3 + lh;
  // Οπτικό κέντρο λίγο πάνω από το γεωμετρικό· στο 9:16 μέσα στις ζώνες.
  let y = px(H / 2 - S(20) - total / 2);
  kick.style.top = y + 'px'; kick.style.left = px((W - kick.offsetWidth) / 2) + 'px'; y += kick.offsetHeight + g1;
  title.style.top = y + 'px'; y += title.offsetHeight + g2;
  tile.style.top = y + 'px'; glow.style.top = px(y + TH / 2 - GLOW / 2) + 'px'; y += TH + g3;
  logo.style.top = y + 'px';
  window.__box = { top: kick.offsetTop, bottom: y + lh };
};
window.render = async () => 'cover';
})();
