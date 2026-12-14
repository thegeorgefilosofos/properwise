// Ελεγχος στοίχισης, περιθωρίων και ζώνης ασφαλείας στα ίδια τα καρέ (κανόνες της v12, προσαρμοσμένοι στη v13).
//
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-06-tria-patimata/qa-frames.mjs; echo "κωδικός: $?"
//
// Το κλείσιμο μετριέται στο 19,07″, όταν το δαχτυλίδι της ζωντανής τελείας είναι στο μέγεθός της (αλλιώς απλώνεται αριστερά).
// Για κάθε στιγμή αποδίδει, στο ίδιο t, μόνο το φόντο (?qa=bg) και μόνο ένα στοιχείο (?qa=only:<όνομα>), χωρίς σκιές.
// Περιεχόμενο είναι ό,τι διαφέρει από το φόντο πάνω από 10 τόνους του γκρι. Μετρά:
//   1. ζώνη ασφαλείας: 9:16 στο y 250 έως 1640 (κείμενο ως 1536), 4:5 στο y 40 έως 1330·
//   2. αγκίστρι, χάπι, λεζάντες: αριστερή άκρη μελανιού = 72 px (± 4)·
//   3. κινητό (σε ακινησία, 5″· στα πλησιάσματα της v15 βγαίνει σκόπιμα από το κάδρο) και κλείσιμο: κεντραρισμένα
//      (|αριστερά − δεξιά| ≤ 6 px) και τουλάχιστον 72 px από τις άκρες.
// Αποτυγχάνει (κωδικός 1) αν ξεφύγει έστω ένα· τυπώνει όλες τις μετρήσεις.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const GX = 72, TOL = 4, W = 1080;
// [όνομα, t, στοιχείο, είδος μέτρησης, κείμενο;]
const SHOTS = [
  ['αγκίστρι', 0, 'hook', 'axis', true], ['χάπι', 2.9, 'pill', 'axis', true], ['βήμα 1', 5.5, 'cap', 'axis', true], ['βήμα 2', 8.0, 'cap', 'axis', true],
  ['βήμα 3', 10.8, 'cap', 'axis', true], ['myDATA', 12.9, 'cap', 'axis', true], ['λογιστής', 16.5, 'cap', 'axis', true],
  ['κινητό', 5.0, 'phone', 'center', false], ['κλείσιμο', 19.07, 'end', 'center', true],
];
const ZONE = { 916: [250, 1640, 1536], 45: [40, 1330, 1330] };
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
  for (const [name, t, part, kind, text] of SHOTS) {
    const b = join(tmp, `${fmt}-${t}-b.png`), c = join(tmp, `${fmt}-${t}-${part}.png`);
    if (still(fmt, b, t, 'bg') || still(fmt, c, t, `only:${part}`)) { console.log(`${name}: η απόδοση απέτυχε`); fails++; continue; }
    const p = bbox(gray(c), gray(b), H);
    if (p.top < 0) { console.log(`✗ ${name} (${t}″): δεν φαίνεται τίποτα`); fails++; continue; }
    const [z0, z1, zt] = ZONE[fmt], lim = text ? zt : z1;
    let ok = p.top >= z0 && p.bot < lim;
    let msg = `y ${p.top} έως ${p.bot} (ζώνη ${z0} έως ${lim})`;
    if (kind === 'axis') { ok = ok && Math.abs(p.left - GX) <= TOL; msg += ` · αριστερά ${p.left} px`; }
    else { ok = ok && Math.abs(p.left - p.right) <= 6 && p.left >= GX && p.right >= GX; msg += ` · αριστερά ${p.left}, δεξιά ${p.right} px`; }
    if (!ok) fails++;
    console.log(`${ok ? '✓' : '✗'} ${name} (${t.toFixed(2)}″): ${msg}`);
  }
}
rmSync(tmp, { recursive: true, force: true });
if (fails) { console.log(`ΑΠΟΤΥΧΙΕΣ: ${fails}`); process.exit(1); }
console.log('✓ ζώνη ασφαλείας, άξονας 72 px, κεντράρισμα κινητού και κλεισίματος');
