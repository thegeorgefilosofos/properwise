// Οι πραγματικές οθόνες του καμαριού «Πριν από τη γιορτή» (18/12/2026), φωτεινό θέμα, δεδομένα επίδειξης του πάγκου.
//
//   BENCH_MODE=light BENCH_NOW=2026-12-18T10:00:00+02:00 node scripts/perf-bench/build-mobile.mjs
//   npx tsx docs/marketing/kamari/2026-12-18-nea-xronia/facts.ts
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-18-nea-xronia/capture.mjs
//
// Δύο σκηνές του πάγκου (scripts/perf-bench/mobile.tsx):
//   · `calendar&noa=1`: η Νόα (PropertyAssistant). Η απάντηση της επίδειξης είναι τα spitiMou3Line(),
//     spitiMou3ReportedLines() και spitiMou3ReportedCaveat() με την πηγή του SPITI_MOU_3_REPORTED (lib/loans/recommend.ts),
//     από το work/facts.json: καμία κλήση σε μοντέλο.
//   · `loanAdvisor`: Δάνειο → Προγράμματα → Σπίτι μου ΙΙΙ, η κάρτα του TabLoanData όπως τη δείχνει η εφαρμογή.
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

// ── 1. Η Νόα ────────────────────────────────────────────────────────────────
{
  const S = named(await scene(b, root, 'calendar', out, { q: '&noa=1' }));
  const { p } = S;
  await p.evaluate((noa) => {
    window.__fake.db.auth.getSession = async () => ({ data: { session: null }, error: null });
    const f = window.fetch;
    window.fetch = async (u, o) => String(u).includes('/api/anthropic')
      ? new Response(JSON.stringify({ content: [{ type: 'text', text: noa.a }], sources: noa.sources }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      : f(u, o);
  }, facts.noa);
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
  await S.close();
}
// ── 2. Τα προγράμματα στέγασης: η κάρτα του Σπίτι μου ΙΙΙ (TabLoanData, «Ανακοινώθηκε, χωρίς επίσημους όρους») ──
{
  const S = named(await scene(b, root, 'loanAdvisor', out));
  const { p } = S;
  await p.getByText('Προγράμματα', { exact: true }).first().click(); for (let i = 0; i < 8; i++) await S.step(100);
  await p.getByText('Σπίτι μου ΙΙΙ', { exact: true }).first().click(); for (let i = 0; i < 8; i++) await S.step(100);
  await p.evaluate(() => {
    const t = [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && e.textContent.trim() === 'Σπίτι μου ΙΙΙ').pop();
    const sc = document.querySelector('.app-content') || document.scrollingElement; sc.scrollTop += t.getBoundingClientRect().top - 86;
  });
  await S.step(200);
  boxes.pLabel = await R(p.getByText('Ανακοινώθηκε, χωρίς επίσημους όρους', { exact: true }).first());
  boxes.still.p0 = await S.shot('p0');
  boxes.progText = await p.evaluate(() => document.body.innerText.slice(0, 600));
  await S.close();
}
writeFileSync(join(here, 'work/boxes.json'), JSON.stringify(boxes, null, 1));
console.log('✓ λήψεις', Object.keys(boxes.still).length, 'στιγμιότυπα,', Object.keys(boxes.seq).length, 'ακολουθίες');

await b.close();
process.exit(0);
