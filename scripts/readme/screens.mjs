// ═══════════════════════════════════════════════════════════════════════════
// THE README IMAGES · docs/readme/*.png
// ─────────────────────────────────────────────────────────────────────────
// One hero (MacBook and iPhone) and one panel per feature, drawn from the
// perf bench: the same components as the app, in its light theme, with
// invented data. Devices are plain CSS, no third-party marks. Each panel
// carries its own light canvas with rounded corners, so it reads the same on
// GitHub's light and dark themes.
//
// Every panel also comes in the app's dark theme (`*-dark.png`); the README
// picks one with prefers-color-scheme.
//
// GitHub shows README images at about 880 px. Panels are laid out at 880 and
// rendered at 2x; every screen is captured at the exact pixel size it lands
// on, so nothing is resampled. Output goes through sharp as a palette PNG.
//
// Before capture the bench's placeholder names become ordinary Greek ones
// (invented too), tax numbers and test addresses are removed, focus rings are
// cleared. If a bench placeholder survives, the script stops.
//
// One more panel, `calculator.png`, is the public ΕΝΦΙΑ calculator from a
// production server, with the defaults the page itself fills in. It is drawn
// only when README_SITE points at that server; otherwise it is left as is.
//
// The same real screens also go on the home page (26/12/2026): four single
// iPhones on a transparent ground, in both themes, as WebP at 1x and 2x
// (public/home/phone-*.webp, list in app/homePhones.ts). They replace the
// hand-built mock screens the home page used to draw in HTML.
//
// README_ONLY=phones,home limits the run to the named outputs (panel names,
// `scan-flow`, `home`), so one new panel does not rewrite every image.
//
// Run:  node scripts/perf-bench/build-mobile.mjs
//       node scripts/readme/screens.mjs [out]
//       npm run build && npx next start -p 3111 &
//       README_SITE=http://localhost:3111 node scripts/readme/screens.mjs [out]
// ═══════════════════════════════════════════════════════════════════════════
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { spawnSync } from 'node:child_process';
import { chromePath } from '../lib/chrome.mjs';
import { SEED_CONSENT } from '../lib/consent.mjs';

const ROOT = process.cwd();
const BENCH = join(ROOT, '.perf-bench/mobile.html');
if (!fs.existsSync(BENCH)) throw new Error('Missing bench: node scripts/perf-bench/build-mobile.mjs');
const OUT = resolve(process.argv[2] || join(ROOT, 'docs/readme'));
fs.mkdirSync(OUT, { recursive: true });
/** The home page's phones. With an explicit [out] they land beside it, for a dry run. */
const HOME_OUT = process.argv[2] ? join(OUT, 'home') : join(ROOT, 'public/home');
const ONLY = process.env.README_ONLY?.split(',').map(x => x.trim()).filter(Boolean);
const want = name => !ONLY || ONLY.includes(name);

// ── Names ────────────────────────────────────────────────────────────────
// The bench keeps a deliberately long first title (it tests truncation) and
// numbered properties and tenants; the README shows a small, plausible
// portfolio instead. All names are invented. Properties carry a type and an
// area, never a street and house number, which would point at a real home.
const N_PROPS = 6;
const PROPS = ['Διαμέρισμα Παγκράτι', 'Στούντιο Κουκάκι', 'Μεζονέτα Γλυφάδα', 'Γκαρσονιέρα Πατήσια', 'Διαμέρισμα Θεσσαλονίκη', 'Κατάστημα Πειραιάς'];
// The bench's street placeholders, with or without a number, become an area.
const AREAS = ['Παγκράτι', 'Κουκάκι', 'Πατήσια', 'Κυψέλη'];
const TENANTS = ['Σοφία Δημητρίου', 'Πέτρος Νικολάου', 'Δέσποινα Ανδρέου', 'Χρήστος Βασιλείου', 'Κατερίνα Ιωάννου', 'Στέλιος Γεωργίου'];
const initials = name => name.split(/\s+/).map(w => w[0]).join('').toUpperCase();
const NAMES = [
  ['Διαμέρισμα Οδός Παραδείγματος 12, τρίτος όροφος, κέντρο Αθήνας', PROPS[0]],
  ['Στούντιο στο κέντρο', PROPS[1]],
  ['Δημητρακοπούλου 12, Αθήνα', 'Κουκάκι, Αθήνα'],
  ['logariasmos-revmatos-avgoustos-2026.png', 'revma.png'],
  ...PROPS.map((b, i) => [`Ακίνητο ${i + 1}`, b]),
  ...TENANTS.map((b, i) => [`Μισθωτής ${i + 1}`, b]),
  ['maria.ypodeigmatos@example.com', 'Μαρία Γεωργίου'],
  ['Λογιστικό Γραφείο Παράδειγμα', 'Λογιστικό Γραφείο Κωνσταντίνου'],
  ['Φοροτεχνικό Γραφείο Υπόδειγμα', 'Φοροτεχνικό Γραφείο Σταθοπούλου'],
  ['Γιώργος Παραδείγματος', 'Γιώργος Παπαδόπουλος'],
  ['Ελένη Παραδείγματος', 'Ελένη Κωνσταντίνου'],
  ['Νίκος Δοκιμής', 'Νίκος Αλεξίου'],
  ['Κώστας Δοκιμαστής', 'Κώστας Μαυρίδης'],
  ['Άννα Υποδείγματος', 'Άννα Θεοδώρου'],
  ['Ιδιοκτήτης Δοκιμών', 'Ελένη Μαρκοπούλου'],
  ['Δήμος Δοκιμής', 'Δήμος Αθηναίων'],
  ['Δήμου Δοκιμής', 'Δήμου Αθηναίων'],
];
// Avatars carry initials computed from the bench name: matched as whole leaves.
const INITIALS = TENANTS.map((b, i) => [initials(`Μισθωτής ${i + 1}`), initials(b)]);
// A word, a house number and a comma reads as a street address: none may show.
const LEFTOVER = /\p{L}{3,} \d{1,3}[α-ω]?,(?!\d)|Ακίνητο \d|Μισθωτής \d|Παράδειγ|Υπόδειγ|Υποδείγ|Δοκιμ|example\.com|ΑΦΜ\s*\d|Νέοι Όροι|WhatsApp|Viber|SMS/u;

const browser = await chromium.launch({ executablePath: chromePath() });
const pngSize = buf => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) });

/** Cleans a bench scene and returns the colour at the top edge. */
const clean = ([map, inits, areas]) => {
  const st = document.createElement('style');
  st.textContent = '*:focus,*:focus-visible,*:focus-within{outline:none!important}*:focus,*:focus-visible{box-shadow:none!important}';
  document.head.append(st);
  document.activeElement?.blur?.();
  const leaves = () => [...document.querySelectorAll('body *')].filter(e => e.childElementCount === 0);
  const hide = el => { if (el) el.style.display = 'none'; };
  // The one-time "what changed" notice is not part of the product shot.
  for (const leaf of leaves().filter(e => /Νέοι Όροι/.test(e.textContent))) {
    let box = leaf;
    while (box.parentElement && box.parentElement !== document.body && getComputedStyle(box).borderTopStyle === 'none' && getComputedStyle(box).position === 'static') box = box.parentElement;
    hide(box);
  }
  for (const leaf of leaves().filter(e => e.textContent.trim() === 'neo.melos@example.com')) {
    let row = leaf;
    while (row.parentElement && row.parentElement.childElementCount < 3) row = row.parentElement;
    hide(row);
  }
  for (const leaf of leaves().filter(e => /^Στοιχεία γραφείου$/i.test(e.textContent.trim()))) { hide(leaf.nextElementSibling); hide(leaf); }
  // Tax numbers typed into inputs: empty the field.
  for (const inp of document.querySelectorAll('input')) if (/^\d{9}$/.test(inp.value)) inp.value = '';
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    let t = n.textContent;
    for (const [a, b] of map) if (t.includes(a)) t = t.split(a).join(b);
    t = t.replace(/(?:Οδός|Οδού) Παραδείγματος(?: (\d+))?(?:, Αθήνα)?|Οδός (\d+), Αθήνα/g, (_, a, b) => areas[Number(a ?? b ?? 0) % areas.length]);
    t = t.replace(/\s*·\s*ΑΦΜ\s*\d{9}/g, '').replace(/^ΑΦΜ\s*\d{9}\s*·\s*/, '').replace(/[\w.]+@example\.com\s*·\s*/g, '').replace(/\s*·\s*ΑΤΑΚ\s*\d+/g, '');
    if (t !== n.textContent) n.textContent = t;
  }
  for (const el of leaves()) {
    const t = el.textContent.replace(/\s*·\s*ΑΦΜ\s*\d{9}/g, '').replace(/\s*ΑΦΜ\s*\d{9}/g, '');
    if (t !== el.textContent) el.textContent = t;
  }
  for (const el of leaves()) if (el.textContent === 'D') el.textContent = 'Ε';
  for (const el of leaves()) for (const [a, b] of inits) if (el.textContent.trim() === a) el.textContent = b;
  const rgba = c => { const m = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0]; return [m[0], m[1], m[2], m[3] ?? 1]; };
  let col = [255, 255, 255];
  for (const el of document.elementsFromPoint(innerWidth / 2, 2).reverse()) {
    const [r, g, b, a] = rgba(getComputedStyle(el).backgroundColor);
    if (a > 0) col = [col[0] * (1 - a) + r * a, col[1] * (1 - a) + g * a, col[2] * (1 - a) + b * a];
  }
  return { top: `rgb(${col.map(Math.round).join(',')})`, text: document.body.innerText };
};

// A sheet sits on clean content: no blur and no dimming behind it. A centred
// dialog keeps a light tint, or the page title shows through under its edge.
const flatSheet = () => {
  const d = document.querySelector('[role="dialog"]');
  let box = d;
  while (box && box.getBoundingClientRect().height >= innerHeight - 1 && box.firstElementChild) box = box.firstElementChild;
  const centred = !!box && box.getBoundingClientRect().bottom < innerHeight - 2;
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (cs.position === 'fixed' && r.width >= innerWidth - 1 && r.height >= innerHeight - 1) {
      el.style.background = centred ? 'rgba(15,27,46,.16)' : 'transparent';
      el.style.backdropFilter = 'none';
      el.style.webkitBackdropFilter = 'none';
    }
    if (/blur/.test(cs.filter)) el.style.filter = 'none';
  }
  if (d && !centred) d.style.boxShadow = '0 -10px 40px rgba(15,27,46,.14), 0 -1px 0 rgba(15,27,46,.06)';
};

// The lowest gap of at least MIN px with no text, control or image across it,
// at or above the viewport's bottom edge. Returns the viewport height when
// nothing is cut.
const sectionEnd = () => {
  const H = innerHeight;
  const ink = [];
  // What a scrolling or clipping ancestor hides is not on screen.
  const add = (el, r) => {
    let t = r.top, b = r.bottom;
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.visibility === 'hidden' || cs.display === 'none') return;
      if (cs.overflowY !== 'visible') { const c = a.getBoundingClientRect(); t = Math.max(t, c.top); b = Math.min(b, c.bottom); }
    }
    if (r.width > 0 && b > t && b > 0 && t < H) ink.push([t, b]);
  };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.textContent.trim() || !n.parentElement) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) add(n.parentElement, r);
  }
  for (const el of document.querySelectorAll('input,select,textarea,button,img,svg,[role="checkbox"],[role="progressbar"]')) add(el, el.getBoundingClientRect());
  const tops = [];
  // A bordered row or small card that crosses the edge is kept whole or left
  // out. A tall card may run off the screen, as it would when scrolling.
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (!(r.top < H && r.bottom > H) || r.height > H * 0.2 || r.width < 120) continue;
    const cs = getComputedStyle(el);
    const boxed = parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderBottomWidth) > 0 || cs.boxShadow !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor);
    if (boxed) { add(el, r); tops.push(r.top); }
  }
  // Ink that reaches the last few pixels counts as cut: it would touch the bezel.
  if (!ink.some(([t, b]) => t < H && b > H - 14)) return H;
  // Cutting right at the top of the row that crosses is the cleanest edge.
  const row = Math.min(...tops);
  if (row > H * 0.6 && !ink.some(([t, b]) => t < row - 0.5 && b > row + 0.5)) return Math.floor(row);
  ink.sort((a, b) => a[0] - b[0]);
  // Prefer a wide gap near the bottom, then any row gap near it, then
  // anything that still leaves most of the screen.
  for (const [MIN, LOW] of [[40, 0.85], [28, 0.85], [18, 0.85], [12, 0.85], [28, 0.6], [12, 0.6]]) {
    let best = 0, reach = 0;
    for (const [t, b] of ink) {
      if (t >= H - 14) break;
      if (t - reach >= MIN) best = reach + Math.min(24, Math.floor((t - reach) / 2));
      reach = Math.max(reach, b);
    }
    if (best > H * LOW) return Math.round(best);
  }
  return H;
};

const PHONE_VW = 330;
const PHONE_SB = Math.round(54 * PHONE_VW / 393);
const PHONE_VH = Math.round(PHONE_VW * 852 / 393) - PHONE_SB;
const LAPTOP_VW = 1040;

/** One bench screen, captured at its final width (CSS px of the panel) at 2x. */
async function screen(scene, { device, width, prep, vw = LAPTOP_VW, mode = 'light', tap, query = '', init, n = N_PROPS }) {
  const vp = device === 'phone' ? { width: PHONE_VW, height: PHONE_VH } : { width: vw, height: Math.round(vw * 10 / 16) };
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2 * width / vp.width, locale: 'el-GR', colorScheme: mode });
  const p = await ctx.newPage();
  if (init) await p.addInitScript(init[0], init[1]);
  await p.goto(`file://${BENCH}?c=${scene}&n=${n}${query}`, { waitUntil: 'networkidle' });
  await p.evaluate(m => document.documentElement.setAttribute('data-mode', m), mode);
  await p.waitForTimeout(1200);
  if (prep) await prep(p);
  const res = await p.evaluate(clean, [NAMES, INITIALS, AREAS]);
  const left = res.text.match(LEFTOVER);
  if (left) throw new Error(`Scene ${scene}: «${res.text.slice(Math.max(0, left.index - 60), left.index + 40)}» left on screen.`);
  await p.waitForTimeout(300);
  // A laptop screen ends between sections, never through a line of text.
  const cut = device === 'laptop' ? await p.evaluate(sectionEnd) : vp.height;
  const buf = await p.screenshot({ clip: { x: 0, y: 0, width: vp.width, height: cut } });
  // The same screen with a finger on the control the next step starts from.
  let tapBuf;
  if (tap) {
    const found = await p.evaluate(showTap, tap);
    if (!found) throw new Error(`Scene ${scene}: no visible «${tap}» to tap.`);
    tapBuf = await p.screenshot({ clip: { x: 0, y: 0, width: vp.width, height: cut } });
  }
  await ctx.close();
  const { w, h } = pngSize(buf);
  const url = b => `data:image/png;base64,${b.toString('base64')}`;
  return { src: url(buf), tapSrc: tapBuf && url(tapBuf), w: w / 2, h: h / 2, top: res.top };
}

/** A touch mark on the lowest visible control whose text starts with `text`. */
const showTap = text => {
  const hits = [...document.querySelectorAll('button, a, [role="button"], label')]
    .filter(el => el.textContent.trim().startsWith(text))
    .map(el => el.getBoundingClientRect())
    .filter(r => r.width > 0 && r.height > 0 && r.bottom <= innerHeight && r.top >= 0);
  if (!hits.length) return false;
  const r = hits.sort((a, b) => b.bottom - a.bottom)[0];
  const d = 46;
  const dot = document.createElement('div');
  dot.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;width:${d}px;height:${d}px;border-radius:50%;left:${r.left + r.width / 2 - d / 2}px;top:${r.top + r.height / 2 - d / 2}px;background:rgba(120,130,150,.32);box-shadow:0 0 0 2px rgba(255,255,255,.75),0 2px 10px rgba(0,0,0,.18)`;
  document.body.append(dot);
  return true;
};

/** A public page from a running production server, cookie notice already seen. */
const SITE = process.env.README_SITE?.replace(/\/$/, '');
async function sitePage(path, { device, width, vw = LAPTOP_VW, mode = 'light' }) {
  const vp = device === 'phone' ? { width: PHONE_VW, height: PHONE_VH } : { width: vw, height: Math.round(vw * 10 / 16) };
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2 * width / vp.width, locale: 'el-GR', colorScheme: mode });
  await ctx.addInitScript(SEED_CONSENT);
  // The public site opens light whatever the system says (lib/core/pubMode.ts);
  // dark is the visitor's own choice, stored under this key.
  await ctx.addInitScript(m => { try { localStorage.setItem('pw_pub_mode', m); } catch { /* none */ } }, mode);
  const p = await ctx.newPage();
  await p.goto(`${SITE}${path}`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  const top = await p.evaluate(() => {
    for (const el of document.elementsFromPoint(innerWidth / 2, 2)) {
      const c = getComputedStyle(el).backgroundColor;
      if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c;
    }
    return '#fff';
  });
  const cut = device === 'laptop' ? await p.evaluate(sectionEnd) : vp.height;
  const buf = await p.screenshot({ clip: { x: 0, y: 0, width: vp.width, height: cut } });
  await ctx.close();
  const { w, h } = pngSize(buf);
  return { src: `data:image/png;base64,${buf.toString('base64')}`, w: w / 2, h: h / 2, top };
}

// ── Devices ──────────────────────────────────────────────────────────────
const statusBar = (k, bg, h) => {
  const u = v => `${Math.round(v * k * 100) / 100}px`;
  return `<div class="sb" style="height:${h}px;background:${bg};padding:0 ${u(26)} 0 ${u(42)};font-size:${u(15)}">
  <span>9:41</span>
  <span class="ic" style="gap:${u(5)}">
   <i class="sig" style="gap:${u(1.7)};height:${u(10.5)}">${[3.5, 5.5, 8, 10.5].map(v => `<b style="width:${u(2.7)};height:${u(v)};border-radius:${u(0.8)}"></b>`).join('')}</i>
   <i class="wifi" style="width:${u(15)};height:${u(10.5)}">${[15, 9.6, 4.4].map(d => `<b style="width:${u(d)};height:${u(d)};border-width:${u(2)};left:${u((15 - d) / 2)};top:${u((15 - d) / 2 + 1)}"></b>`).join('')}</i>
   <i class="bat" style="width:${u(23)};height:${u(11)};border-radius:${u(3.4)};padding:${u(1.8)}"><b style="border-radius:${u(1.8)}"></b><s style="width:${u(1.4)};height:${u(3.8)};right:${u(-2.8)}"></s></i>
  </span></div>`;
};
const phoneBox = shot => {
  const k = shot.w / PHONE_VW;
  const sb = Math.round(PHONE_SB * k);
  const bez = Math.round(10 * k);
  const ri = Math.round(46 * k);
  return { k, sb, bez, ri, W: shot.w + 2 * (bez + 3), H: sb + shot.h + 2 * (bez + 3) };
};
const iphone = (shot, { x, y, z = 2 }) => {
  const { k, sb, bez, ri, W, H } = phoneBox(shot);
  return `<div class="floor" style="left:${x + W * 0.08}px;top:${y + H - 20}px;width:${W * 0.84}px;height:36px"></div>
 <div class="phone" style="left:${x}px;top:${y}px;width:${W}px;height:${H}px;border-radius:${ri + bez + 3}px;z-index:${z}">
  <i class="btn" style="left:-2px;top:${Math.round(H * 0.17)}px;height:${Math.round(H * 0.04)}px"></i>
  <i class="btn" style="left:-2px;top:${Math.round(H * 0.24)}px;height:${Math.round(H * 0.075)}px"></i>
  <i class="btn" style="left:-2px;top:${Math.round(H * 0.33)}px;height:${Math.round(H * 0.075)}px"></i>
  <i class="btn" style="right:-2px;top:${Math.round(H * 0.27)}px;height:${Math.round(H * 0.11)}px"></i>
  <div class="bez" style="padding:${bez}px;border-radius:${ri + bez}px">
   <div class="scr" style="border-radius:${ri}px">
    <i class="island" style="width:${Math.round(104 * k)}px;height:${Math.round(31 * k)}px;top:${Math.round(9 * k)}px;margin-left:${-Math.round(52 * k)}px"></i>
    ${statusBar(k, shot.top, sb)}
    <img src="${shot.src}" style="width:${shot.w}px;height:${shot.h}px" alt="">
   </div>
  </div>
 </div>`;
};
const macBox = shot => {
  const sw = shot.w;
  const band = Math.round(sw * 0.026);
  const side = Math.round(sw * 0.016);
  const top = Math.round(sw * 0.018);
  const bottom = Math.round(sw * 0.02);
  const lidW = sw + 2 * side + 4;
  const lidH = band + shot.h + top + bottom + 4;
  const baseW = Math.round(lidW * 1.05 / 2) * 2;
  const baseH = Math.round(sw * 0.022);
  const hinge = Math.max(4, Math.round(sw * 0.006));
  return { sw, band, side, top, bottom, lidW, lidH, baseW, baseH, hinge, H: lidH + hinge + baseH };
};
const macbook = (shot, { x, y }) => {
  const { sw, band, side, top, bottom, lidW, lidH, baseW, baseH, hinge, H } = macBox(shot);
  const notchW = Math.round(sw * 0.075);
  const r1 = Math.round(sw * 0.024);
  return `<div class="floor" style="left:${x + baseW * 0.04}px;top:${y + H - 18}px;width:${baseW * 0.92}px;height:36px"></div>
 <div class="mac" style="left:${x}px;top:${y}px;width:${baseW}px">
  <div class="lid" style="width:${lidW}px;height:${lidH}px;margin:0 auto;border-radius:${r1 + 2}px ${r1 + 2}px ${Math.round(sw * 0.008)}px ${Math.round(sw * 0.008)}px">
   <div class="lbez" style="padding:${top}px ${side}px ${bottom}px;border-radius:${r1}px ${r1}px ${Math.round(sw * 0.006)}px ${Math.round(sw * 0.006)}px">
    <div class="lscr" style="border-radius:${Math.round(sw * 0.011)}px ${Math.round(sw * 0.011)}px 0 0">
     <div style="height:${band}px;background:${shot.top}"></div>
     <i class="notch" style="width:${notchW}px;height:${band}px;margin-left:${-notchW / 2}px;border-radius:0 0 ${Math.round(band * 0.4)}px ${Math.round(band * 0.4)}px"></i>
     <img src="${shot.src}" style="width:${shot.w}px;height:${shot.h}px" alt="">
    </div>
   </div>
  </div>
  <div class="hinge" style="width:${Math.round(lidW * 0.94)}px;height:${hinge}px"></div>
  <div class="base" style="height:${baseH}px;border-radius:0 0 ${Math.round(baseW * 0.06)}px ${Math.round(baseW * 0.06)}px / 0 0 ${baseH}px ${baseH}px">
   <i class="lip" style="width:${Math.round(baseW * 0.15)}px;height:${Math.round(baseH * 0.42)}px;margin-left:${-Math.round(baseW * 0.075)}px"></i>
  </div>
 </div>`;
};

// ── The panel ────────────────────────────────────────────────────────────
// The app's tokens (app/globals.css): canvas near --bg-base, ink --text-primary.
// The dark canvas sits a step above the app's dark --bg-base, so the device
// frames still read against it on GitHub's dark page.
const THEMES = {
  light: { canvas: '#eef1f5', ink: '#0f1b2e', shade: '15,27,46', inkRgb: '15,27,46', scr: '#fff' },
  dark: { canvas: '#151d2a', ink: '#e4eaf2', shade: '0,0,0', inkRgb: '228,234,242', scr: '#0b111a' },
};
let C = THEMES.light;
const PW = 880;
const css = () => `
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent}
.panel{position:relative;width:${PW}px;overflow:hidden;border-radius:20px;background:${C.canvas}}
.floor{position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgba(${C.shade},.20),rgba(${C.shade},.07) 55%,rgba(${C.shade},0))}
.phone{position:absolute;padding:3px;background:linear-gradient(145deg,#4a4d54,#1d1e22 22%,#0d0e10 60%,#2c2e33);
 box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),0 2px 4px rgba(${C.shade},.10),0 14px 28px -6px rgba(${C.shade},.20),0 30px 48px -18px rgba(${C.shade},.28)}
.phone .btn{position:absolute;width:3px;border-radius:2px;background:linear-gradient(90deg,#1d1e22,#4a4d54)}
.phone .bez{background:#000;height:100%}
.phone .scr{position:relative;overflow:hidden;height:100%;background:${C.scr}}
.phone img,.mac img{display:block}
.phone .island{position:absolute;left:50%;border-radius:99px;background:#000;z-index:3}
.sb{display:flex;align-items:center;justify-content:space-between;font-family:-apple-system,'Inter',sans-serif;font-weight:600;letter-spacing:-.01em;color:${C.ink}}
.sb .ic{display:flex;align-items:center}
.sb i{display:block;position:relative}
.sig{display:flex!important;align-items:flex-end}.sig b{display:block;background:${C.ink}}
.wifi{overflow:hidden}.wifi b{position:absolute;border-radius:50%;border-style:solid;border-color:${C.ink} transparent transparent transparent}
.wifi b:last-child{border-color:${C.ink};background:${C.ink}}
.bat{box-shadow:inset 0 0 0 1px rgba(${C.inkRgb},.45)}.bat b{display:block;width:80%;height:100%;background:${C.ink}}.bat s{position:absolute;top:50%;transform:translateY(-50%);border-radius:0 2px 2px 0;background:rgba(${C.inkRgb},.45)}
.mac{position:absolute;z-index:1}
.lid{padding:2px;background:linear-gradient(180deg,#d4d7dc,#a9adb4 40%,#8f939a);box-shadow:0 2px 4px rgba(${C.shade},.08),0 22px 44px -16px rgba(${C.shade},.24)}
.lbez{background:#0a0a0b;height:100%}
.lscr{position:relative;overflow:hidden;background:${C.scr}}
.notch{position:absolute;left:50%;top:0;background:#0a0a0b;z-index:3}
.hinge{margin:0 auto;background:linear-gradient(180deg,#5d6168,#9a9ea5 70%,#c4c7cc);border-radius:0 0 3px 3px}
.base{position:relative;background:linear-gradient(180deg,#f3f4f6 0%,#dcdfe3 22%,#c3c7cd 62%,#9599a1 100%);box-shadow:0 22px 36px -12px rgba(${C.shade},.32)}
.base .lip{position:absolute;left:50%;top:0;border-radius:0 0 10px 10px;background:linear-gradient(180deg,#a6aab1,#d2d5da)}
`;
const panel = (h, inner, w = PW) => `<!doctype html><html><head><meta charset="utf-8"><style>${css()}</style></head>
<body><div class="panel" style="height:${h}px;width:${w}px">${inner}</div></body></html>`;

// Layouts: everything centred in the panel with even margins.
const PAD = 40;
const twoPhones = (a, b, gap = 56) => {
  const pa = phoneBox(a), pb = phoneBox(b);
  const h = Math.ceil(Math.max(pa.H, pb.H) + 2 * PAD);
  const x0 = Math.round((PW - pa.W - pb.W - gap) / 2);
  return { h, html: `${iphone(a, { x: x0, y: PAD })}${iphone(b, { x: x0 + pa.W + gap, y: PAD })}` };
};
// The phone covers the laptop's right bezel and frame, never its screen.
const macAndPhone = (lap, ph) => {
  const m = macBox(lap), p = phoneBox(ph);
  const h = Math.ceil(Math.max(m.H, p.H) + 2 * PAD);
  const overlap = Math.round((m.baseW - m.lidW) / 2) + 2 + m.side - 4;
  const x0 = Math.round((PW - (m.baseW + p.W - overlap)) / 2);
  return { h, html: `${macbook(lap, { x: x0, y: PAD + Math.round((h - 2 * PAD - m.H) / 2) })}${iphone(ph, { x: x0 + m.baseW - overlap, y: h - PAD - p.H })}` };
};
const threePhones = (a, b, c, gap = 40) => {
  const boxes = [a, b, c].map(phoneBox);
  const h = Math.ceil(Math.max(...boxes.map(x => x.H)) + 2 * PAD);
  let x = Math.round((PW - boxes.reduce((n, v) => n + v.W, 0) - 2 * gap) / 2);
  const html = [a, b, c].map((shot, i) => { const out = iphone(shot, { x, y: PAD }); x += boxes[i].W + gap; return out; }).join('');
  return { h, html };
};
const macOnly = lap => {
  const m = macBox(lap);
  return { h: Math.ceil(m.H + 2 * PAD), html: macbook(lap, { x: Math.round((PW - m.baseW) / 2), y: PAD }) };
};

// ── Shots ────────────────────────────────────────────────────────────────
const PHONE_W = 244;
const MAC_W = 640;
// Narrower than a lone laptop, so laptop and phone sit side by side; a
// narrower viewport keeps the type at the same size.
const MAC_W_PAIR = 540;
const PAIR_VW = 940;
const sheet = async p => { await p.evaluate(flatSheet); };
// Tenants and rent are shown on a long-term let (the bench's p1), not on the
// short-term flat the top bar starts on.
const longTerm = async p => {
  await p.evaluate(name => {
    const bar = document.querySelector('.app-topbar');
    for (const el of bar ? bar.querySelectorAll('*') : []) {
      if (el.childElementCount) continue;
      if (el.textContent.trim() === 'Βραχυχρόνια μίσθωση') el.textContent = 'Μακροχρόνια μίσθωση';
      else if (el.textContent.includes('Οδός Παραδείγματος 12, τρίτος')) el.textContent = name;
    }
  }, PROPS[1]);
};
// The firm's export settings card is set once; the client list is the story.
const noExportCard = async p => {
  await p.evaluate(() => {
    const leaf = [...document.querySelectorAll('body *')].find(e => e.childElementCount === 0 && e.textContent.trim() === 'Αρχεία πελατών');
    let box = leaf;
    while (box && getComputedStyle(box).borderTopStyle === 'none') box = box.parentElement;
    if (box && box !== document.body) box.style.display = 'none';
  });
};
// Noa's answer: the sample conversation the chat scanner uses (invented
// figures for two properties), stored as the device's history before the first
// paint and opened the way every screen of the app opens it.
const NOA_CHAT = [
  { role: 'user', text: 'Ποιο ακίνητο μου αφήνει περισσότερα φέτος;' },
  {
    role: 'assistant',
    text: 'Το Κουκάκι σου αφήνει περισσότερα φέτος: **6.229,50€** καθαρά, έναντι 5.700,00€ για την Κυψέλη.\n\n'
      // Three columns: a fourth was cut at the edge of the phone.
      + '| Ακίνητο | Ενοίκια | Καθαρά |\n|---|---|---|\n'
      + '| Κουκάκι | 7.440,00€ | 6.229,50€ |\n'
      + '| Κυψέλη | 6.000,00€ | 5.700,00€ |\n'
      + '| Σύνολο | 13.440,00€ | 11.929,50€ |\n\n'
      + 'Επόμενο βήμα: άνοιξε τη Σύγκριση για να δεις και τον φόρο ανά ακίνητο.',
    sources: [
      { id: 'renttax:2026', kind: 'record', label: 'Ενοίκια 2026', title: 'Εισόδημα από ενοίκια 2026', fields: [{ label: 'Ακίνητα', value: '2' }] },
      { id: 'law:rental-brackets', kind: 'law', label: 'Κλίμακα φόρου ενοικίων', title: 'Κλίμακα φόρου εισοδήματος από ακίνητα', href: 'https://www.aade.gr/polites/eisodima' },
      { id: 'deadlines:a:b', kind: 'record', label: 'Φορολογικό ημερολόγιο' },
    ],
  },
];
const NOA = {
  query: `&noa=1&noaName=${encodeURIComponent(PROPS[1])}`,
  init: [hist => { try { localStorage.clear(); localStorage.setItem('pa_hist_p1', hist); } catch { /* private window */ } }, JSON.stringify(NOA_CHAT)],
  prep: async p => {
    await p.evaluate(() => window.dispatchEvent(new CustomEvent('pos:ask', { detail: {} })));
    await p.waitForSelector('.pa-panel', { timeout: 5000 });
    await p.waitForTimeout(900);
  },
};
/** Every panel in one theme. The file name carries `-dark` for the dark one. */
async function panelsIn(mode) {
  const o = { mode };
  // Each shot is taken only when a wanted panel asks for it (README_ONLY):
  // one stale scene must not stop a run that does not draw it.
  const defs = {
    heroLap: () => screen('overview', { device: 'laptop', width: MAC_W_PAIR, vw: PAIR_VW, ...o }),
    heroPh: () => screen('scanReview', { device: 'phone', width: 210, prep: sheet, ...o }),
    scan: () => screen('scanReview', { device: 'phone', width: PHONE_W, prep: sheet, ...o }),
    ledger: () => screen('finances', { device: 'phone', width: PHONE_W, ...o }),
    today: () => screen('overview', { device: 'phone', width: PHONE_W, ...o }),
    books: () => screen('accounting', { device: 'phone', width: PHONE_W, ...o }),
    tenant: () => screen('tenant', { device: 'phone', width: PHONE_W, prep: longTerm, ...o }),
    rent: () => screen('rent', { device: 'phone', width: PHONE_W, prep: async p => { await longTerm(p); await sheet(p); }, ...o }),
    aade: () => screen('myaadeReview', { device: 'laptop', width: MAC_W, prep: sheet, ...o }),
    firmLap: () => screen('firmWorkspace', { device: 'laptop', width: MAC_W_PAIR, vw: PAIR_VW, prep: noExportCard, ...o }),
    firmPh: () => screen('firmOwner', { device: 'phone', width: 210, ...o }),
    // Three phones side by side: at 210 each they keep the panel's margins.
    todayS: () => screen('overview', { device: 'phone', width: 210, ...o }),
    noaS: () => screen('overview', { device: 'phone', width: 210, ...NOA, ...o }),
    calcLap: () => sitePage('/ypologismos-enfia', { device: 'laptop', width: MAC_W_PAIR, vw: 1180, ...o }),
    calcPh: () => sitePage('/ypologismos-enfia', { device: 'phone', width: 210, ...o }),
  };
  const taken = {};
  const shot = async name => (taken[name] ??= await defs[name]());
  const list = {
    hero: async () => macAndPhone(await shot('heroLap'), await shot('heroPh')),
    scan: async () => twoPhones(await shot('scan'), await shot('ledger')),
    tax: async () => twoPhones(await shot('today'), await shot('books')),
    rent: async () => twoPhones(await shot('tenant'), await shot('rent')),
    myaade: async () => macOnly(await shot('aade')),
    accountants: async () => macAndPhone(await shot('firmLap'), await shot('firmPh')),
    phones: async () => threePhones(await shot('todayS'), await shot('heroPh'), await shot('noaS')),
    ...(SITE ? { calculator: async () => macAndPhone(await shot('calcLap'), await shot('calcPh')) } : {}),
  };
  const sfx = mode === 'dark' ? '-dark' : '';
  const out = {};
  for (const [k, make] of Object.entries(list)) if (want(k)) out[`${k}${sfx}`] = { ...await make(), theme: mode };
  return out;
}
const panels = { ...await panelsIn('light'), ...await panelsIn('dark') };

// ── Render ───────────────────────────────────────────────────────────────
const tmp = join(OUT, '.tmp.html');
const page = await browser.newPage({ viewport: { width: PW, height: 600 }, deviceScaleFactor: 2 });
const problems = [];
for (const [name, { h, html, theme = 'light' }] of Object.entries(panels)) {
  if (!want(name.replace(/-dark$/, ''))) continue;
  C = THEMES[theme];
  fs.writeFileSync(tmp, panel(h, html));
  await page.setViewportSize({ width: PW, height: h });
  await page.goto(`file://${tmp}`, { waitUntil: 'load' });
  const bad = await page.evaluate(PW => {
    const out = [];
    for (const el of document.querySelectorAll('.phone, .mac')) {
      const r = el.getBoundingClientRect();
      if (r.left < 8 || r.right > PW - 8 || r.top < 8 || r.bottom > innerHeight - 8) out.push(`device outside the panel (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.right)},${Math.round(r.bottom)})`);
    }
    for (const img of document.querySelectorAll('.phone img, .mac img')) {
      const r = img.getBoundingClientRect();
      const on = v => Math.abs(v * 2 - Math.round(v * 2)) < 0.01;
      if (!on(r.left) || !on(r.top) || r.width * 2 !== img.naturalWidth || r.height * 2 !== img.naturalHeight) out.push(`screen off the pixel grid: ${r.left},${r.top} ${r.width}x${r.height}`);
    }
    return out;
  }, PW);
  bad.forEach(x => problems.push(`${name}: ${x}`));
  const buf = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: PW, height: h } });
  const file = join(OUT, `${name}.png`);
  await sharp(buf).png({ palette: true, quality: 92, effort: 10, compressionLevel: 9 }).toFile(file);
  console.log(`${name}.png  ${PW * 2}x${h * 2}  ${Math.round(fs.statSync(file).size / 1024)} KB`);
}

// ── The scan flow, as a short loop · docs/readme/scan-flow(-dark).webp ────
// Four real screens in the order the owner meets them: the overview, the scan
// sheet, the draft the reader filled in, the expenses it lands in. Before each
// cut a touch mark sits on the control that leads to the next screen. The
// model's answer is the bench's fixed sample; nothing is drawn by hand.
const FLOW_W = 400;
const FLOW_PHONE = 280;
const FLOW = [
  { scene: 'overview', tap: 'Σάρωση', hold: 1.3 },
  { scene: 'scan', prep: sheet, tap: 'Ανέβασε αρχείο', hold: 1.4 },
  { scene: 'scanReview', prep: sheet, tap: 'Καταχώρηση', hold: 2.4 },
  { scene: 'finances', hold: 2.2 },
];
const TAP = 0.45;
const FADE = 0.35;
const FPS = 15;
for (const mode of want('scan-flow') ? ['light', 'dark'] : []) {
  C = THEMES[mode];
  const dir = fs.mkdtempSync(join(OUT, '.flow-'));
  const stills = [];
  for (const [i, step] of FLOW.entries()) {
    const shot = await screen(step.scene, { device: 'phone', width: FLOW_PHONE, prep: step.prep, tap: step.tap, mode });
    const box = phoneBox(shot);
    const h = Math.ceil(box.H + 2 * PAD - 10);
    const x = Math.round((FLOW_W - box.W) / 2);
    for (const [k, src, dur] of [['a', shot.src, step.hold], ...(shot.tapSrc ? [['b', shot.tapSrc, TAP]] : [])]) {
      fs.writeFileSync(tmp, panel(h, iphone({ ...shot, src }, { x, y: PAD - 6 }), FLOW_W));
      await page.setViewportSize({ width: FLOW_W, height: h });
      await page.goto(`file://${tmp}`, { waitUntil: 'load' });
      const f = join(dir, `${i}${k}.png`);
      await page.screenshot({ path: f, omitBackground: true, clip: { x: 0, y: 0, width: FLOW_W, height: h } });
      stills.push({ f, dur, cut: k === 'b' });
    }
  }
  // Each still is a looped input; consecutive ones join with a fade, except a
  // touch mark, which appears at once. The last screen fades back to the first.
  const seq = [...stills, { ...stills[0], dur: FADE }];
  const inputs = seq.flatMap(s => ['-loop', '1', '-t', String(s.dur + FADE), '-i', s.f]);
  // Transition i starts where the stills before it add up to (xfade offsets
  // count from the start of the joined stream).
  let chain = '', prev = '[0]', t = 0;
  for (let i = 1; i < seq.length; i++) {
    t += seq[i - 1].dur;
    const d = seq[i].cut ? 1 / FPS : FADE;
    chain += `${prev}[${i}]xfade=transition=fade:duration=${d.toFixed(3)}:offset=${t.toFixed(3)}[v${i}];`;
    prev = `[v${i}]`;
  }
  const total = t + FADE;
  const file = join(OUT, `scan-flow${mode === 'dark' ? '-dark' : ''}.webp`);
  const args = ['-y', '-v', 'error', ...inputs, '-filter_complex', `${chain}${prev}fps=${FPS},format=yuva420p[out]`, '-map', '[out]', '-t', total.toFixed(3),
    '-c:v', 'libwebp_anim', '-lossless', '0', '-quality', '70', '-compression_level', '6', '-loop', '0', file];
  const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
  if (r.status !== 0) problems.push(`scan-flow ${mode}: ffmpeg exited ${r.status}`);
  else console.log(`${file.split('/').pop()}  ${FLOW_W * 2}px  ${total.toFixed(1)} s  ${Math.round(fs.statSync(file).size / 1024)} KB`);
  fs.rmSync(dir, { recursive: true, force: true });
}

// ── The home page's phones · public/home/phone-<name>(-dark)(@2x).webp ────
// One iPhone per file on a transparent ground: the page lays them out and
// picks the theme. The screen is captured at the exact size it lands on at 2x;
// the 1x file is the same picture halved. `app/homePhones.ts` carries the
// width and height the page writes on each <img>, and a test keeps the two in step.
const HOME_PHONE = 248;
const HOME_SHOTS = {
  // The one-property story of the page's own steps (scripts/perf-bench/story.ts).
  overview: { scene: 'overview', n: 1, query: '&story=1' },
  scan: { scene: 'scanReview', prep: sheet, n: 1, query: '&story=1' },
  noa: { scene: 'overview', ...NOA },
  accounting: { scene: 'accounting', n: 1, query: '&story=1' },
};
if (want('home')) {
  fs.mkdirSync(HOME_OUT, { recursive: true });
  const sizes = {};
  for (const mode of ['light', 'dark']) {
    C = THEMES[mode];
    for (const [name, { scene, ...opts }] of Object.entries(HOME_SHOTS)) {
      const shot = await screen(scene, { device: 'phone', width: HOME_PHONE, mode, ...opts });
      const box = phoneBox(shot);
      // Room for the frame's own shadow: none is drawn on the transparent
      // ground (the page adds its own), so the margin is only the side buttons.
      const M = 4;
      const w = Math.ceil(box.W + 2 * M), h = Math.ceil(box.H + 2 * M);
      fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${css()}.phone{box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}.floor{display:none}</style></head>
<body><div style="position:relative;width:${w}px;height:${h}px">${iphone(shot, { x: M, y: M })}</div></body></html>`);
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`file://${tmp}`, { waitUntil: 'load' });
      const buf = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
      const base = `phone-${name}${mode === 'dark' ? '-dark' : ''}`;
      await sharp(buf).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile(join(HOME_OUT, `${base}@2x.webp`));
      await sharp(buf).resize(w, h).webp({ quality: 88, alphaQuality: 90, effort: 6 }).toFile(join(HOME_OUT, `${base}.webp`));
      if (sizes[name] && (sizes[name].w !== w || sizes[name].h !== h)) problems.push(`home ${name}: the two themes differ in size`);
      sizes[name] = { w, h };
      console.log(`${base}.webp  ${w}x${h}  ${Math.round(fs.statSync(join(HOME_OUT, `${base}.webp`)).size / 1024)} KB · @2x ${Math.round(fs.statSync(join(HOME_OUT, `${base}@2x.webp`)).size / 1024)} KB`);
    }
  }
  console.log(`home sizes: ${JSON.stringify(sizes)}`);
}

fs.rmSync(tmp, { force: true });
await browser.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
