// Έλεγχος των stories (stories.html) σε ΚΑΘΕ καρέ, από τα κουτιά του DOM (window.qaLayout).
//
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-06-tria-patimata/qa-stories.mjs; echo "κωδικός: $?"
//
// Αποτυγχάνει αν, σε οποιοδήποτε καρέ ενός story:
//   1. ένα κείμενο βγαίνει από τη ζώνη του Instagram: y 250 έως 1580 (πάνω 250 px και κάτω 340 px κλειστά), x 72 έως 1008·
//   2. δύο κείμενα ή ένα κείμενο και ένα μπλοκ (κάρτα, κινητό) τέμνονται·
//   3. κάτι (κείμενο, μπλοκ, σήμα) πέφτει στην περιοχή του αυτοκόλλητου (δημοσκόπηση στο 1, σύνδεσμος στο 4)·
//   4. τα τελευταία 15 καρέ (0,5″) δεν είναι ίδια: το τελικό καρέ πρέπει να είναι ακίνητο και καθαρό.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'qa-stories-'));
const EPS = 1, Y0 = 250, Y1 = 1920 - 340, X0 = 72, X1 = 1080 - 72;
const cut = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const hit = (a, b) => { const c = cut(a, b); return c[2] - c[0] > EPS && c[3] - c[1] > EPS; };
const f = (b) => b.map((v) => Math.round(v)).join(',');
let total = 0;
for (const s of [1, 2, 3, 4]) {
  const out = join(tmp, `s${s}.json`);
  const st = spawnSync('node', [join(here, 'render.mjs'), 'layout', '916', out], { env: { ...process.env, PAGE: 'stories.html', STORY: String(s) }, stdio: ['ignore', 'ignore', 'inherit'] }).status;
  if (st !== 0) { console.log(`✗ story ${s}: το render.mjs layout απέτυχε (${st})`); total++; continue; }
  const frames = JSON.parse(readFileSync(out, 'utf8'));
  const found = new Map();
  const note = (msg, t, ex) => { const r = found.get(msg); if (r) { r[1] = t; r[2]++; } else found.set(msg, [t, t, 1, ex]); };
  for (const fr of frames) {
    const { t, texts, blocks, logo, sticker } = fr;
    for (const x of texts) if (x.b[1] < Y0 - EPS || x.b[3] > Y1 + EPS || x.b[0] < X0 - 2 || x.b[2] > X1 + 2) note(`«${x.text}» έξω από τη ζώνη`, t, f(x.b));
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) if (hit(texts[i].b, texts[j].b)) note(`«${texts[i].text}» τέμνει «${texts[j].text}»`, t, '');
    for (const x of texts) for (const b of blocks) if (hit(x.b, b.b)) note(`«${x.text}» πάνω σε ${b.k}`, t, `${f(x.b)} ∩ ${f(b.b)}`);
    if (logo) for (const x of texts) if (hit(x.b, logo) && !/επίδειξης/.test(x.text)) note(`«${x.text}» πάνω στο σήμα`, t, '');
    if (sticker) for (const x of [...texts.map((y) => ({ n: y.text, b: y.b })), ...blocks.map((y) => ({ n: y.k, b: y.b }))]) if (hit(x.b, sticker)) note(`«${x.n}» στην περιοχή του αυτοκόλλητου`, t, `${f(x.b)} ∩ ${f(sticker)}`);
  }
  const tail = frames.slice(-15).map((x) => JSON.stringify({ ...x, t: 0 }));
  if (tail.some((x) => x !== tail[0])) note('το τελικό μισό δευτερόλεπτο δεν είναι ακίνητο', frames.at(-1).t, '');
  if (!found.size) { console.log(`✓ story ${s}: ${frames.length} καρέ, ζώνες, αυτοκόλλητο και τελικό καρέ εντάξει`); continue; }
  total += found.size;
  console.log(`✗ story ${s}: ${frames.length} καρέ`);
  for (const [msg, [a, b, n, ex]] of found) console.log(`  ${a.toFixed(2)}–${b.toFixed(2)}″ (${n} καρέ): ${msg} ${ex}`);
}
rmSync(tmp, { recursive: true, force: true });
console.log(total ? `✗ ${total} ευρήματα` : '✓ τα τέσσερα stories περνούν');
process.exit(total ? 1 : 0);
