// Έλεγχος επικαλύψεων σε ΚΑΘΕ καρέ, από τα κουτιά του DOM (window.qaLayout), όχι με το μάτι (κανόνες της v12, προσαρμοσμένοι).
//
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-06-tria-patimata/qa-overlap.mjs; echo "κωδικός: $?"
//
// Για κάθε καρέ της ταινίας (9:16 και 4:5) αποτυγχάνει αν:
//   1. δύο ορατά στοιχεία του κάδρου (σήμα, ετικέτα, αγκίστρι, χάπι, μετρητής, λεζάντα, κλείσιμο) τέμνονται·
//   2. ένα από αυτά τέμνει το κινητό (το ορατό του κομμάτι μέσα στο κάδρο): τίποτα δεν κάθεται πάνω στο κινητό·
//   3. δύο κείμενα ιστορίας (αγκίστρι ή λεζάντες) φαίνονται στο ίδιο καρέ: το παλιό και το νέο δεν συναντιούνται·
//   4. ένα στοιχείο του κάδρου βγαίνει έξω από το κάδρο ή από τα πλευρικά περιθώρια των 72 px·
//   5. το σήμα του PROPERWISE (γωνία ή κλείσιμο) δεν φαίνεται καθαρά για πάνω από 9 καρέ.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const TARGETS = (process.env.QA_TARGETS || '916,45').split(',');
const NAME = { 916: 'ταινία 9:16', 45: 'ταινία 4:5' };
const tmp = mkdtempSync(join(tmpdir(), 'qa-overlap-'));
const EPS = 1, M = 72;
const cut = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const hit = (a, b) => { const c = cut(a, b); return c[2] - c[0] > EPS && c[3] - c[1] > EPS; };
const f = (b) => b.map((v) => Math.round(v)).join(',');

let total = 0;
for (const tg of TARGETS) {
  const out = join(tmp, tg + '.json');
  const st = spawnSync('node', [join(here, 'render.mjs'), 'layout', tg, out], { stdio: ['ignore', 'ignore', 'inherit'] }).status;
  if (st !== 0) { console.log(`✗ ${NAME[tg]}: το render.mjs layout απέτυχε (${st})`); total++; continue; }
  const frames = JSON.parse(readFileSync(out, 'utf8'));
  const found = new Map();
  let noBrand = 0, noBrandFrom = 0;
  const note = (msg, t, ex) => { const r = found.get(msg); if (r) { r[1] = t; r[2]++; } else found.set(msg, [t, t, 1, ex]); };
  for (const fr of frames) {
    const { t, overlay, phone, W, H } = fr;
    for (let i = 0; i < overlay.length; i++) for (let j = i + 1; j < overlay.length; j++) {
      const a = overlay[i], b = overlay[j];
      if (hit(a.b, b.b)) note(`«${a.text}» (${a.k}) τέμνει «${b.text}» (${b.k})`, t, `${f(a.b)} ∩ ${f(b.b)}`);
    }
    if (phone) { const pv = cut(phone.b, [0, 0, W, H]); for (const a of overlay) if (hit(a.b, pv)) note(`«${a.text}» (${a.k}) πάνω στο κινητό`, t, `${f(a.b)} ∩ ${f(pv)}`); }
    if (fr.caps > 1) note('δύο κείμενα ιστορίας στο ίδιο καρέ', t, `${fr.caps}`);
    for (const a of overlay) if (a.b[0] < M - 2 || a.b[2] > W - M + 2 || a.b[1] < 0 || a.b[3] > H) note(`«${a.text}» (${a.k}) έξω από τα περιθώρια των ${M} px`, t, f(a.b));
    if (!fr.brandOn) { if (!noBrand) noBrandFrom = t; noBrand++; if (noBrand > 9) note('το σήμα του PROPERWISE δεν φαίνεται', t, `από ${noBrandFrom.toFixed(2)}″`); } else noBrand = 0;
  }
  if (!found.size) { console.log(`✓ ${NAME[tg]}: ${frames.length} καρέ, καμία επικάλυψη`); continue; }
  total += found.size;
  console.log(`✗ ${NAME[tg]}: ${frames.length} καρέ`);
  for (const [msg, [a, b, n, ex]] of found) console.log(`  ${a.toFixed(2)}–${b.toFixed(2)}″ (${n} καρέ): ${msg} · ${ex}`);
}
rmSync(tmp, { recursive: true, force: true });
console.log(total ? `✗ ${total} ευρήματα` : '✓ κανένα στοιχείο δεν τέμνει άλλο, σε κανένα καρέ');
process.exit(total ? 1 : 0);
