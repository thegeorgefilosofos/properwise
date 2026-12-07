// v9: έλεγχος επικαλύψεων σε ΚΑΘΕ καρέ, από τα κουτιά του DOM (όχι με το μάτι).
//
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-11-24-aade-syndesi/qa-overlap.mjs; echo "κωδικός: $?"
//   QA_TARGETS=916,s3 … για λιγότερους στόχους.
//
// Για κάθε καρέ της ταινίας (9:16, 4:5) και των τριών stories, το render.mjs layout δίνει από το film.html
// (window.qaLayout) τα κουτιά (λεζάντες, ετικέτα, κάρτα ΜΑΡΚ, κλείσιμο, σημάδι story) και τις γραμμές κειμένου
// κάθε ορατής λήψης της οθόνης, προβαλλόμενες με την κάμερα (boxes.text του capture.mjs). Αποτυγχάνει αν:
//   1. δύο ορατά στοιχεία του κάδρου (λεζάντα, ετικέτα, κάρτα, κλείσιμο, σημάδι) τέμνονται·
//   2. ένα από αυτά πέφτει σε ορατό κείμενο της οθόνης (γράμματα πάνω σε γράμματα). Εξαίρεση μόνο η κάρτα ΜΑΡΚ όταν
//      είναι εντελώς αδιαφανής (opacity ≥ 0,98): μπροστά από το κινητό κρύβει ό,τι έχει πίσω της, δεν το αφήνει να φανεί.
//      Η κάρτα είναι κάτω από τα σβησίματα του κάδρου, οπότε μετρά μόνο το ορατό της κομμάτι·
//   4. ένα στοιχείο του κάδρου εκτός από τις λεζάντες (κάρτα ΜΑΡΚ, ετικέτα, κλείσιμο, σημάδι story) τέμνει το εξωτερικό
//      περίγραμμα του κινητού (το ορατό κομμάτι και των δύο): τίποτα δεν κάθεται πάνω στο κινητό. Η κάρτα θέλει
//      και κενό ≥ 48 px γύρω της·
//   5. η αντανάκλαση ή οι σκιές του κινητού στο δάπεδο τέμνουν την κάρτα ΜΑΡΚ ή μια κάρτα κλεισίματος·
//   6. το κείμενο της κάρτας ΜΑΡΚ δεν είναι ο πραγματικός ΜΑΡΚ (INV[3]) ή ο αριθμός κινείται, σε όποιο καρέ φαίνεται:
//      ένας σταθερός αριθμός, ποτέ ενδιάμεσες τιμές·
//   7. το σήμα του PROPERWISE (γωνία ή κάρτα κλεισίματος) δεν φαίνεται καθαρά (ορατότητα > 0,5) για πάνω από 0,3″·
//   3. μια κάρτα της οθόνης (ακίνητο του Ε9, κομμάτι του παραστατικού) φαίνεται ενώ ο τίτλος της είναι κάτω από το
//      σβήσιμο της κορυφής: κομμάτι κάρτας χωρίς τίτλο κάτω από την ετικέτα.
// Ορατό κείμενο της οθόνης = ό,τι βρίσκεται μέσα στην οθόνη του κινητού και κάτω από το συμπαγές της κορυφής
// (TOPF.solid) και πάνω από το συμπαγές του πάτου (FB.solid), με ορατότητα > 0,02.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const TARGETS = (process.env.QA_TARGETS || '916,45,s1,s2,s3').split(',');
const NAME = { 916: 'ταινία 9:16', 45: 'ταινία 4:5', s1: 'story 1', s2: 'story 2', s3: 'story 3' };
const tmp = mkdtempSync(join(tmpdir(), 'qa-overlap-'));
const OPAQUE = 0.98, EPS = 1, OPAQUE_MIN = 0.02, GAP = 48;
const cut = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const hit = (a, b) => { const c = cut(a, b); return c[2] - c[0] > EPS && c[3] - c[1] > EPS; };
const f = (b) => b.map((v) => Math.round(v)).join(',');

let total = 0;
for (const tg of TARGETS) {
  const out = join(tmp, tg + '.json');
  const st = spawnSync('node', [join(here, 'render.mjs'), 'layout', tg, out], { stdio: ['ignore', 'ignore', 'inherit'] }).status;
  if (st !== 0) { console.log(`✗ ${NAME[tg]}: το render.mjs layout απέτυχε (${st})`); total++; continue; }
  const frames = JSON.parse(readFileSync(out, 'utf8'));
  const found = new Map(); // μήνυμα → [πρώτο t, τελευταίο t, πλήθος, παράδειγμα]
  let noBrand = 0, noBrandFrom = 0;
  const note = (msg, t, ex) => { const r = found.get(msg); if (r) { r[1] = t; r[2]++; } else found.set(msg, [t, t, 1, ex]); };
  for (const fr of frames) {
    const { t, overlay, ui, topf, fb } = fr;
    const vis = [0, topf.solid, 1e5, fb.solid];
    // Η κάρτα ΜΑΡΚ είναι κάτω από τα σβησίματα της κορυφής και του πάτου: μετρά μόνο το ορατό της κομμάτι.
    for (const a of overlay) if (a.under) a.b = cut(a.b, vis);
    overlay.splice(0, overlay.length, ...overlay.filter((a) => a.b[2] - a.b[0] > EPS && a.b[3] - a.b[1] > EPS));
    // 1. στοιχεία του κάδρου μεταξύ τους
    for (let i = 0; i < overlay.length; i++) for (let j = i + 1; j < overlay.length; j++) {
      const a = overlay[i], b = overlay[j];
      // Η κάρτα του κλεισίματος περιέχει τη στοίβα του κλεισίματος: εκεί η τομή είναι το ζητούμενο.
      if ((a.container && b.k === 'κλείσιμο') || (b.container && a.k === 'κλείσιμο')) continue;
      if (hit(a.b, b.b)) note(`«${a.text}» (${a.k}) τέμνει «${b.text}» (${b.k})`, t, `${f(a.b)} ∩ ${f(b.b)}`);
    }
    // 2. στοιχεία του κάδρου πάνω σε ορατό κείμενο της οθόνης
    for (const L of ui) for (const q of L.lines) {
      const v = cut(cut(q, L.clip), vis);
      if (v[2] - v[0] <= EPS || v[3] - v[1] <= EPS) continue;
      for (const a of overlay) {
        if (!hit(a.b, v)) continue;
        if (a.opaque && a.o >= OPAQUE) continue;
        note(`«${a.text}» (${a.k}, ορατότητα ${a.o < OPAQUE ? 'μερική' : 'πλήρης'}) πάνω σε κείμενο της οθόνης (${L.name})`, t, `${f(a.b)} ∩ ${f(v)}`);
      }
    }
    // 4. η κάρτα ΜΑΡΚ πάνω στο κινητό
    // Η κάρτα ΜΑΡΚ θέλει και κενό ≥ 48 px από το κινητό (εντολή ιδιοκτήτη).
    const pad = (a) => (a.k === 'κάρτα ΜΑΡΚ' ? [a.b[0] - GAP, a.b[1] - GAP, a.b[2] + GAP, a.b[3] + GAP] : a.b);
    if (fr.phone && fr.phone.o > OPAQUE_MIN) for (const a of overlay) if (a.k !== 'λεζάντα' && hit(pad(a), cut(fr.phone.b, vis)))
      note(`«${a.text}» (${a.k}) πάνω στο κινητό`, t, `${f(a.b)} ∩ κινητό ${f(cut(fr.phone.b, vis))}, ορατότητα κινητού ${fr.phone.o.toFixed(2)}`);
    // 5. αντανάκλαση ή σκιά του κινητού πάνω στην κάρτα
    for (const fl of fr.floor || []) if (fl.o > OPAQUE_MIN) for (const a of overlay) if ((a.k === 'κάρτα ΜΑΡΚ' || a.container) && hit(a.b, fl.b))
      note(`${fl.k} του κινητού πάνω στην κάρτα ΜΑΡΚ`, t, `${f(a.b)} ∩ ${f(fl.b)}, ορατότητα ${fl.o.toFixed(2)}`);
    // 6. ο ΜΑΡΚ της κάρτας: ένας σταθερός, πραγματικός αριθμός
    if (fr.mark && fr.mark.num > OPAQUE_MIN && (fr.mark.text !== fr.mark.expect || fr.mark.moving)) note('η κάρτα ΜΑΡΚ δείχνει άλλο κείμενο από τον πραγματικό ΜΑΡΚ ή ο αριθμός κινείται', t, `«${fr.mark.text}» ≠ «${fr.mark.expect}»`);
    // 7. το σήμα ορατό σε όλη τη διάρκεια (διάκενο ως 9 καρέ στη διασταύρωση γωνίας και κάρτας)
    if (fr.brandOn === false) { if (!noBrand) noBrandFrom = t; noBrand++; if (noBrand > 9) note('το σήμα του PROPERWISE δεν φαίνεται', t, `από ${noBrandFrom.toFixed(2)}″`); } else noBrand = 0;
    // 3. κάρτα χωρίς τίτλο κάτω από το σβήσιμο της κορυφής
    for (const L of ui) {
      if (!L.card || !L.lines.length) continue;
      const lines = L.lines.map((q) => cut(q, L.clip)).filter((q) => q[2] > q[0] && q[3] > q[1]);
      if (!lines.length) continue;
      const title = L.lines.reduce((m, q) => (q[1] < m[1] ? q : m));
      const shown = lines.some((q) => q[3] > topf.end && q[1] < fb.solid);
      if (shown && title[1] < topf.end) note(`κάρτα «${L.name}» φαίνεται χωρίς τον τίτλο της (τίτλος κάτω από το σβήσιμο της κορυφής)`, t, `τίτλος y ${Math.round(title[1])} < ${topf.end}, ορατότητα ${L.o.toFixed(2)}`);
    }
  }
  if (!found.size) { console.log(`✓ ${NAME[tg]}: ${frames.length} καρέ, καμία επικάλυψη`); continue; }
  total += found.size;
  console.log(`✗ ${NAME[tg]}: ${frames.length} καρέ`);
  for (const [msg, [a, b, n, ex]] of found) console.log(`  ${a.toFixed(2)}–${b.toFixed(2)}″ (${n} καρέ): ${msg} · ${ex}`);
}
rmSync(tmp, { recursive: true, force: true });
console.log(total ? `✗ ${total} ευρήματα` : '✓ κανένα στοιχείο δεν τέμνει άλλο, σε κανένα καρέ');
process.exit(total ? 1 : 0);
