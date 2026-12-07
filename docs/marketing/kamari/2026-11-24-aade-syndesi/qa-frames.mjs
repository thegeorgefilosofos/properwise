// Ελεγχος στοίχισης, περιθωρίων και ζώνης ασφαλείας στα ίδια τα καρέ (v6: κάμερα σε τρισδιάστατο στούντιο).
//
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-11-24-aade-syndesi/qa-frames.mjs; echo "κωδικός: $?"
//
// Για κάθε κεφάλαιο αποδίδει, στο ίδιο t, το κανονικό καρέ χωρίς σκιές και κόκκο (?qa=1), μόνο το φόντο (?qa=bg) και
// μόνο ένα στοιχείο (?qa=only:<όνομα>). Περιεχόμενο είναι ό,τι διαφέρει από το φόντο πάνω από 10 τόνους του γκρι. Μετρά:
//   1. ζώνη ασφαλείας: 9:16 όλο το περιεχόμενο στο y 250 έως 1600, 4:5 στο y 100 έως 1350·
//   2. φράσεις, ετικέτα «Δεδομένα επίδειξης» και κλείσιμο: αριστερή άκρη μελανιού = 72 px (± 4)·
//   3. η κάρτα του ΜΑΡΚ: τουλάχιστον 72 px από την αριστερή και τη δεξιά άκρη του κάδρου.
// Οι συσκευές κινούνται ελεύθερα στο στούντιο (κινηματογραφική κάμερα)· δεν μετρώνται στο πλέγμα.
// Αποτυγχάνει (κωδικός 1) αν ξεφύγει έστω ένα· τυπώνει όλες τις μετρήσεις.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const GX = 72, TOL = 4, W = 1080;
// [όνομα, t, στοιχείο που μετριέται στο πλέγμα, είδος μέτρησης]
const SHOTS = [
  ['άνοιγμα (τίτλος)', 2.5, 'line', 'axis'], ['το παραστατικό προσγειώνεται', 11.2, 'line', 'axis'], ['ο ίδιος ΜΑΡΚ (φράση)', 16.5, 'line', 'axis'],
  ['ο ίδιος ΜΑΡΚ (κάρτα)', 16.5, 'chip', 'margin'], ['Ε9', 23.2, 'line', 'axis'], ['κλείσιμο', 28.0, 'end', 'axis'],
];
const ZONE = { 916: [250, 1600], 45: [100, 1350] };
const tmp = mkdtempSync(join(tmpdir(), 'qa-frames-'));
const gray = (png) => spawnSync('ffmpeg', ['-v', 'error', '-i', png, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 64 << 20 }).stdout;
const still = (fmt, png, t, qa) => spawnSync('node', [join(here, 'render.mjs'), 'stills', fmt, png, String(t), '1'], { env: { ...process.env, QA: qa }, stdio: ['ignore', 'ignore', 'inherit'] }).status;
const bbox = (fa, fb, H) => {
  let L = W, R = -1, top = -1, bot = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (Math.abs(fa[i] - fb[i]) <= 10) continue;
    if (x < L) L = x; if (x > R) R = x; if (top < 0) top = y; bot = y;
  }
  return { left: L, right: W - 1 - R, top, bot };
};
let fails = 0;
for (const fmt of process.env.QA_FMT ? [process.env.QA_FMT] : ['916', '45']) {
  const H = fmt === '45' ? 1350 : 1920;
  console.log(`── ${fmt === '45' ? '4:5' : '9:16'} ──`);
  for (const [name, t, part, kind] of SHOTS) {
    const a = join(tmp, `${fmt}-${t}-a.png`), b = join(tmp, `${fmt}-${t}-b.png`), c = join(tmp, `${fmt}-${t}-${part}.png`);
    if (still(fmt, a, t, '1') || still(fmt, b, t, 'bg') || (part && still(fmt, c, t, `only:${part}`))) { console.log(`${name}: η απόδοση απέτυχε`); fails++; continue; }
    const fb = gray(b), all = bbox(gray(a), fb, H);
    const [z0, z1] = ZONE[fmt], okZ = all.top >= z0 && all.bot < z1;
    let msg = `y ${all.top} έως ${all.bot} (ζώνη ${z0} έως ${z1})`, ok = okZ;
    if (part) {
      const p = bbox(gray(c), fb, H);
      if (kind === 'axis') { const okA = Math.abs(p.left - GX) <= TOL; ok = ok && okA; msg += ` · ${part}: αριστερά ${p.left} px`; }
      else { const okM = p.left >= GX && p.right >= GX; ok = ok && okM; msg += ` · κάρτα ΜΑΡΚ: αριστερά ${p.left} px, δεξιά ${p.right} px (≥ ${GX})`; }
    }
    if (!ok) fails++;
    console.log(`${ok ? '✓' : '✗'} ${name} (${t.toFixed(2)}″): ${msg}`);
  }
}
rmSync(tmp, { recursive: true, force: true });
if (fails) { console.log(`ΑΠΟΤΥΧΙΕΣ: ${fails}`); process.exit(1); }
console.log('✓ ζώνη ασφαλείας, άξονας 72 px και περιθώρια της κάρτας ΜΑΡΚ');
