// Οι οθόνες του καμαριού «myDATA, έρχεται σύντομα» (14/12/2026), φωτεινό θέμα, δεδομένα επίδειξης του πάγκου.
//
//   BENCH_MODE=light BENCH_NOW=2026-12-14T10:00:00+02:00 node scripts/perf-bench/build-mobile.mjs
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-14-mydata-syntoma/capture.mjs
//
// Η σύνδεση myDATA ΔΕΝ είναι ενεργή στην παραγωγή (lib/mydata/flag.ts: NEXT_PUBLIC_MYDATA_SYNC και MYDATA_SYNC_ENABLED
// κλειστά). Οι οθόνες αποδίδονται εδώ τοπικά, από τις σκηνές myDATA του πάγκου (scripts/perf-bench/mydata.tsx), που
// αποδίδουν τα ίδια τα component χωρίς σημαία, με πλασματικά στοιχεία και χωρίς κανέναν χρήστη:
//   · `mydataSelfGuide`: ο οδηγός «Πώς βρίσκω το κλειδί» (MydataGuide), «Επόμενο» δύο φορές (1/3 → 3/3).
//   · `mydataSelfVerified`: όνομα χρήστη και κλειδί, «Η ΑΑΔΕ δέχτηκε το κλειδί.» (το `mydataSelfFilled` μόνο για τα κουτιά).
//   · `mydataInbox`: τα Εισερχόμενα «Από το myDATA», «Καταχώρηση» στο πρώτο παραστατικό.
// Τι αλλάζει στη λήψη (γράφεται και στο plan.md): ουδέτερα ονόματα παρόχων (NEUTRAL) και στα Εισερχόμενα κρύβονται η
// γραμμή-σύνοψη, η προειδοποίηση λήξης (λιγότερα λόγια σε κάδρο που διαβάζεται σε κινητό) και το παραστατικό άγνωστου
// εκδότη, που έχει για τίτλο ΑΦΜ (πλασματικό, αλλά κανένα ΑΦΜ σε καρέ).
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, scene, hideText, FPS, VW, VH } from './capkit.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const out = join(here, 'work/shots');
const b = await launch();
const boxes = { vw: VW, vh: VH, dsf: 4, fps: FPS, seq: {}, still: {}, facts: {} };
const rect = (p, fn) => p.evaluate(fn);

// ── 1. Ο οδηγός του κλειδιού ───────────────────────────────────────────────
{
  const S = await scene(b, root, 'mydataSelfGuide', out);
  const { p } = S;
  boxes.still.g1 = await S.shot('g-1');
  boxes.guideCard = await rect(p, () => { const el = [...document.querySelectorAll('button')].find((e) => e.textContent.includes('Πώς βρίσκω')); let e = el; while (e.parentElement && e.getBoundingClientRect().height < 500) e = e.parentElement; const q = e.getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)]; });
  const next = () => p.getByRole('button', { name: /^Επόμενο$|^Συμπλήρωση στοιχείων$/ }).first();
  boxes.next = [];
  for (const nm of ['g-2', 'g-3']) {
    boxes.next.push(await S.box(next()));
    boxes.seq[nm] = await S.seq(nm, 700, () => next().click());
  }
  boxes.facts.guideSteps = await p.evaluate(() => (document.body.innerText.match(/\b\d\/\d\b/) || [''])[0]);
  await S.close();
}
// ── 2. Κλειδί και έλεγχος ───────────────────────────────────────────────────
{
  const S = await scene(b, root, 'mydataSelfFilled', out);
  const { p } = S;
  boxes.still.c1 = await S.shot('c-1');
  boxes.fields = await rect(p, () => { const i = [...document.querySelectorAll('input')]; const a = i[0].getBoundingClientRect(), z = i[i.length - 1].getBoundingClientRect(); return [Math.round(a.x), Math.round(a.y), Math.round(a.width), Math.round(z.bottom - a.y)]; });
  await S.close();
  const V = await scene(b, root, 'mydataSelfVerified', out);
  boxes.still.c2 = await V.shot('c-2');
  boxes.ok = await rect(V.p, () => { const el = [...document.querySelectorAll('body *')].filter((e) => e.textContent.includes('Η ΑΑΔΕ δέχτηκε το κλειδί')).pop(); let e = el; while (e.parentElement && e.getBoundingClientRect().height < 50) e = e.parentElement; const q = e.getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)]; });
  await V.close();
}
// ── 3. Τα Εισερχόμενα «Από το myDATA» ──────────────────────────────────────
{
  const S = await scene(b, root, 'mydataInbox', out);
  const { p } = S;
  for (const t of ['για έλεγχο', 'σβήνει σε']) await hideText(p, t);
  // Παραστατικό άγνωστου εκδότη: ο τίτλος του είναι ΑΦΜ (πλασματικό του πάγκου). Δεν μπαίνει σε καρέ κανένα ΑΦΜ.
  await p.evaluate(() => { for (const el of [...document.querySelectorAll('body *')].filter((e) => /^ΑΦΜ \d/.test(e.textContent.trim()) && e.children.length === 0)) { let e = el; while (e.parentElement && e.getBoundingClientRect().height < 60) e = e.parentElement; e.style.display = 'none'; } });
  await S.neutral();
  await S.step(100);
  const go = p.getByRole('button', { name: 'Καταχώρηση' }).first();
  boxes.file = await S.box(go);
  boxes.firstDoc = await rect(p, () => { const el = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'Καταχώρηση'); let e = el; while (e.parentElement && e.getBoundingClientRect().height < 300) e = e.parentElement; const q = e.getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)]; });
  boxes.still.i0 = await S.shot('i-0');
  boxes.seq.file = await S.seq('i-1', 1200, async () => { await go.click(); await p.waitForTimeout(30); await S.neutral(); });
  await S.neutral();
  boxes.seq.file[boxes.seq.file.length - 1] = await S.shot('i-1-end');
  await S.close();
}
writeFileSync(join(here, 'work/boxes.json'), JSON.stringify(boxes, null, 1));
console.log(JSON.stringify(boxes, null, 0).slice(0, 1500));
await b.close();
process.exit(0);
