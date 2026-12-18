// Οι πραγματικές οθόνες του καμαριού «Πριν από τη γιορτή» (18/12/2026), φωτεινό θέμα, δεδομένα επίδειξης του πάγκου.
//
//   BENCH_MODE=light BENCH_NOW=2026-12-18T10:00:00+02:00 node scripts/perf-bench/build-mobile.mjs
//   npx tsx docs/marketing/kamari/2026-12-18-nea-xronia/facts.ts
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-18-nea-xronia/capture.mjs
//
// Μία σκηνή του πάγκου (scripts/perf-bench/mobile.tsx), `loanAdvisor&noa=1`, χωρίς κοψίματα:
//   · Δάνειο → Προγράμματα· από πάνω η Νόα (PropertyAssistant). Η απάντηση της επίδειξης είναι τα spitiMou3Line(),
//     spitiMou3ReportedLines() και spitiMou3ReportedCaveat() με την πηγή του SPITI_MOU_3_REPORTED (lib/loans/recommend.ts),
//     από το work/facts.json: καμία κλήση σε μοντέλο.
//   · η Νόα κλείνει, η ίδια λίστα φαίνεται → πάτημα στο Σπίτι μου ΙΙΙ → η κάρτα του TabLoanData ανοίγει → ομαλή κύλιση.
// Τι αλλάζει στη λήψη (γράφεται και στο plan.md): το όνομα του ακινήτου του πάγκου γίνεται «Διαμέρισμα, Παγκράτι» και
// τα ονόματα εταιρειών ουδέτερα (NEUTRAL).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, scene, NEUTRAL, FPS, VW, VH } from './capkit.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const out = join(here, 'work/shots');
const facts = JSON.parse(readFileSync(join(here, 'work/facts.json'), 'utf8'));
const NAME = 'Διαμέρισμα, Παγκράτι';
const PAIRS = [...NEUTRAL, ['Ακίνητο 2', NAME], ['Ακίνητο 1', NAME], ['Στούντιο Κουκάκι', NAME]];
const b = await launch();
const boxes = { vw: VW, vh: VH, dsf: 4, fps: FPS, seq: {}, still: {} };

// Η κεφαλίδα του ακινήτου γράφει «Διαμέρισμα Οδός Παραδείγματος …»: γίνεται το όνομα της ιστορίας.
async function names(p) {
  await p.evaluate(([pairs, name]) => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) {
      let s = n.textContent;
      if (/^Διαμέρισμα Οδός Παραδείγματος/.test(s.trim())) s = name;
      // Ο υπότιτλος της κεφαλίδας (όχι οι επιλογές του οδηγού): το ακίνητο της ιστορίας νοικιάζεται μακροχρόνια.
      if (s.trim() === 'Βραχυχρόνια μίσθωση' && !n.parentElement.closest('[role=dialog], .wz, form, label')) s = 'Μακροχρόνια μίσθωση';
      for (const [a, c] of pairs) s = s.split(a).join(c);
      if (s !== n.textContent) n.textContent = s;
    }
  }, [PAIRS, NAME]);
}
// Κάθε λήψη περνά πρώτα από τα ονόματα: η Νόα ξαναγράφει την κεφαλίδα της σε κάθε απόδοση.
const named = (S) => { const shot = S.shot; S.shot = async (nm) => { await names(S.p); return shot(nm); }; return S; };
const R = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });

// ── Μία συνεχής σκηνή: Προγράμματα → η Νόα από πάνω → κλείσιμο → η ίδια λίστα → Σπίτι μου ΙΙΙ ──
// Κανένα κόψιμο ανάμεσα: η Νόα ανοίγει και κλείνει πάνω από τη λίστα που φαίνεται πριν και μετά.
{
  const S = named(await scene(b, root, 'loanAdvisor', out, { q: '&noa=1' }));
  const { p } = S;
  await p.evaluate((noa) => {
    window.__fake.db.auth.getSession = async () => ({ data: { session: null }, error: null });
    const f = window.fetch;
    window.fetch = async (u, o) => String(u).includes('/api/anthropic')
      ? new Response(JSON.stringify({ content: [{ type: 'text', text: noa.a }], sources: noa.sources }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      : f(u, o);
  }, facts.noa);
  await p.getByText('Προγράμματα', { exact: true }).first().click(); for (let i = 0; i < 8; i++) await S.step(100);
  const row = p.getByText('Σπίτι μου ΙΙΙ', { exact: true }).first();
  await row.evaluate((t) => { const sc = document.querySelector('.app-content'); sc.scrollTop += t.getBoundingClientRect().top - 270; });
  await S.step(200);
  boxes.still.pList = await S.shot('p-list');
  // Η Νόα ανοίγει με την ερώτηση συμπληρωμένη (pos:ask, ο δίαυλος του AssistantStrip).
  await p.evaluate((q) => window.dispatchEvent(new CustomEvent('pos:ask', { detail: { q } })), facts.noa.q);
  boxes.seq.nOpen = await S.seq('n-open', 800, async () => { await names(p); });
  await names(p);
  boxes.nSend = await R(p.locator('button[aria-label="Αποστολή"]'));
  boxes.still.n0 = await S.shot('n0');
  boxes.seq.nAns = await S.seq('n-ans', 1500, async () => { await p.locator('button[aria-label="Αποστολή"]').click(); });
  await names(p);
  boxes.still.n1 = await S.shot('n1');
  boxes.nAnswer = await R(p.getByText(/Ανακοινώθηκε στη ΔΕΘ/).last());
  boxes.nChip = await R(p.locator('a, button').filter({ hasText: facts.noa.sources[0].label }).last());
  const close = p.locator('button[aria-label="Κλείσιμο"]').last();
  boxes.nClose = await R(close);
  boxes.seq.nClose = await S.seq('n-close', 700, () => close.click());
  await names(p);
  boxes.pRow = await R(row.locator('xpath=ancestor::button[1]'));
  boxes.pRowText = await R(row);
  boxes.seq.pOpen = await S.seq('p-open', 600, () => row.click());
  // Ομαλή κύλιση 0,8″ (ease in-out), καρέ προς καρέ, ως τον τίτλο της κάρτας κάτω από την κεφαλίδα.
  const d = await row.evaluate((t) => t.getBoundingClientRect().top - 86);
  const y0 = await p.evaluate(() => document.querySelector('.app-content').scrollTop);
  const n = Math.round(0.8 * FPS), files = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n, e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
    await p.evaluate((y) => { document.querySelector('.app-content').scrollTop = y; }, Math.round(y0 + d * e));
    await S.step(1000 / FPS); files.push(await S.shot('p-scroll-' + String(k).padStart(3, '0')));
  }
  boxes.seq.pScroll = files;
  boxes.pLabel = await R(p.getByText('Ανακοινώθηκε, χωρίς επίσημους όρους', { exact: true }).first());
  boxes.still.p0 = files[files.length - 1];
  boxes.progText = await p.evaluate(() => document.body.innerText.slice(0, 900));
  await S.close();
}
writeFileSync(join(here, 'work/boxes.json'), JSON.stringify(boxes, null, 1));
console.log('✓ λήψεις', Object.keys(boxes.still).length, 'στιγμιότυπα,', Object.keys(boxes.seq).length, 'ακολουθίες');

await b.close();
process.exit(0);
