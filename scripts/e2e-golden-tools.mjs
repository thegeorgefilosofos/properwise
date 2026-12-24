#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΧΡΥΣΑ ΠΑΡΑΔΕΙΓΜΑΤΑ ΣΤΗΝ ΟΘΟΝΗ: ΟΤΙ ΓΡΑΦΕΙ Η ΣΕΛΙΔΑ == ΝΟΜΟΣ == ΜΗΧΑΝΗ
// ─────────────────────────────────────────────────────────────────────────
// Το lib/tools/golden/golden.test.ts αποδεικνύει ότι η μηχανή κάθε δημόσιου
// υπολογιστή βγάζει τα ποσά που βγαίνουν με το χέρι από τον νόμο. Εδώ
// ανοίγει κάθε παράδειγμα σε πραγματικό Chromium, με τα πεδία του στη
// διεύθυνση, ελληνικά και αγγλικά, σε κινητό (390) και υπολογιστή (1440) και
// διαβάζει τα μεγάλα νούμερα της κάρτας (`.po-tool-hero .po-fig`). Πρέπει να
// είναι τα ποσά του παραδείγματος, στο λεπτό.
//
// ΚΑΝΕΝΑ ΑΝΑΜΕΝΟΜΕΝΟ ΠΟΣΟ ΓΡΑΜΜΕΝΟ ΕΔΩ: τα διαβάζει από το
// lib/tools/golden/golden.test.cases.ts, όπου κάθε ποσό έχει τις πράξεις και την πηγή του.
// Για τα τιμολόγια ρεύματος, όπου ο κατάλογος αλλάζει κάθε μήνα, το φθηνότερο
// της οθόνης συγκρίνεται με τον τύπο πάνω στις τιμές του ίδιου τιμολογίου.
//
// ΚΑΙ ΚΑΤΙ ΑΚΟΜΗ ΣΕ ΚΑΘΕ ΣΕΛΙΔΑ: ποσό σε μία γραμμή (κανένα «180,28» με το «€»
// στην επόμενη), πεδία ποσού χωρίς μεγέθυνση στο iOS (γράμματα ≥16px) και με
// αριθμητικό πληκτρολόγιο (`inputmode`).
//
// ΤΡΕΞΕ: με διακομιστή σηκωμένο (npm run build && npm run start)
//     node scripts/e2e-golden-tools.mjs
// ═══════════════════════════════════════════════════════════════════════════
import { register as registerEsm } from 'tsx/esm/api';
import { register as registerCjs } from 'tsx/cjs/api';
import { createRequire } from 'node:module';
import { chromePath } from './lib/chrome.mjs';
import { SEED_CONSENT } from './lib/consent.mjs';
import { pool } from './lib/sweep.mjs';

const require = createRequire(import.meta.url);
let pkg;
try { pkg = require('playwright-core'); }
catch { console.error('Λείπει το playwright-core. Τρέξε: npm i -D playwright-core'); process.exit(2); }
const { chromium } = pkg;

registerEsm();
registerCjs();
const { GOLDEN_CASES, GOLDEN_PATHS } = await import('../lib/tools/golden/golden.test.cases.ts');
const { comparePower, powerInput } = await import('../lib/tools/revma.ts');
const { SPEC: POWER_SPEC } = await import('../app/sygkrisi-timologion-revmatos/spec.ts');
const { ETMEAR } = await import('../lib/energy/tariff.ts');

const B = process.env.E2E_BASE || 'http://localhost:3000';
const VIEWS = [
  { name: '390', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  // Στον υπολογιστή τα δύο πρώτα παραδείγματα κάθε εργαλείου: το ποσό είναι το
  // ίδιο σε κάθε πλάτος, ελέγχεται ότι η κάρτα του υπολογιστή το δείχνει.
  { name: '1440', ctx: { viewport: { width: 1440, height: 900 } }, perTool: 2 },
];

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; return; } fail++; console.log('  ✗ ' + name + (extra ? `\n      ${extra}` : '')); };

/** «1.026,00 €», «€1,026.00», «−0,45%», «+1.020,00€» → αριθμός. Η γλώσσα λέει ποιο είναι το δεκαδικό. */
function num(text, en) {
  let s = String(text ?? '').replace(/[\u00AD\u202F\u00A0\s]/g, '').replace(/[−–]/g, '-');
  s = en ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  const m = s.match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : NaN;
}
const cent = n => Math.round(n * 100);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromePath(), args: ['--no-sandbox'] });
const table = [];

async function heroes(p, block = 0) {
  const h = p.locator('.po-tool-hero').nth(block);
  await h.waitFor({ timeout: 10_000 }).catch(() => {});
  if (!(await h.count())) return [];
  return h.evaluate(el => [...el.querySelectorAll('.po-fig')].map(f => f.innerText));
}

/** Ποσά σε μία γραμμή και πεδία που δεν μεγεθύνουν το iOS. */
async function hygiene(p, label, check = ok) {
  const split = await p.evaluate(() => [...document.querySelectorAll('.po-fig, .po-ledger-row dd:first-of-type, td.num')]
    .filter(e => e.offsetParent && /\d/.test(e.innerText) && e.getClientRects().length > 1 && !/\n/.test(e.innerText))
    .map(e => e.innerText).slice(0, 3));
  check(`${label}: κανένα ποσό σπασμένο σε δύο γραμμές`, split.length === 0, split.join(' | '));
  const inputs = await p.evaluate(() => [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio])')]
    .filter(i => i.offsetParent).map(i => ({ id: i.id || i.name, fs: parseFloat(getComputedStyle(i).fontSize), mode: i.getAttribute('inputmode'),
      // Πεδίο ποσού: γράφει αριθμό. Το «Όνομα για την εκτύπωση» είναι κείμενο και θέλει πληκτρολόγιο γραμμάτων.
      amount: /^[\d.,\s−-]+$/.test(i.value) })));
  const small = inputs.filter(i => i.fs < 16);
  check(`${label}: πεδία με γράμματα ≥16px (χωρίς μεγέθυνση στο iOS)`, small.length === 0, small.map(i => `${i.id} ${i.fs}px`).join(', '));
  const noPad = inputs.filter(i => i.amount && !i.mode);
  check(`${label}: πεδία ποσού με αριθμητικό πληκτρολόγιο`, noPad.length === 0, noPad.map(i => i.id).join(', '));
}

// ═══ ΠΑΡΑΛΛΗΛΑ, ΜΕ ΤΗΝ ΑΝΑΦΟΡΑ ΣΤΗ ΣΕΙΡΑ ΤΗΣ ΛΙΣΤΑΣ (24/12/2026) ═══════════
// Οι 570 έλεγχοι άνοιγαν μία σελίδα τη φορά και πρόσθεσαν δύο λεπτά σε ένα
// «Rendered checks» που ήδη ακουμπούσε το όριο των 45΄. Κάθε παράδειγμα
// μένει ΠΛΗΡΗΣ φόρτωση της διεύθυνσής του: αυτό είναι που ελέγχεται (τα πεδία
// στη διεύθυνση → τα ποσά στην κάρτα), οπότε δεν αλλάζει σε «γράψε στα πεδία
// της ήδη φορτωμένης σελίδας». Αλλάζει μόνο ότι τρέχουν μαζί, σε παράλληλες
// σελίδες του ΙΔΙΟΥ περιηγητή και του ΙΔΙΟΥ context ανά πλάτος (scripts/lib/
// sweep.mjs, `pool`). Κάθε δουλειά κρατά τα αποτελέσματά της και τυπώνονται
// μετά, στη σειρά της λίστας: ίδιο κείμενο σε κάθε εκτέλεση.
for (const view of VIEWS) {
  const ctx = await browser.newContext(view.ctx);
  await ctx.addInitScript(SEED_CONSENT);
  const jobs = [];
  const seen = new Set(), taken = new Map();
  for (const c of GOLDEN_CASES) {
    if (!c.hero.length) continue;
    // Η σελίδα δεν δέχεται πια αυτά τα πεδία (π.χ. χρονιά που δεν προσφέρεται): μένει στη μηχανή.
    if (c.screenUntil && new Date().toISOString().slice(0, 10) > c.screenUntil) continue;
    if (view.perTool) { const n = taken.get(c.tool) ?? 0; if (n >= view.perTool) continue; taken.set(c.tool, n + 1); }
    for (const lang of ['el', 'en']) {
      const path = GOLDEN_PATHS[c.tool][lang];
      if (!path) continue;
      // Η υγιεινή τρέχει στην ΠΡΩΤΗ σελίδα κάθε διεύθυνσης κατά τη σειρά της λίστας, όπως πριν.
      jobs.push({ kind: 'case', c, lang, path, hygiene: !seen.has(path) });
      seen.add(path);
    }
  }
  // ── Τιμολόγια ρεύματος: το φθηνότερο της οθόνης == ο τύπος στο ίδιο τιμολόγιο ──
  for (const lang of ['el', 'en']) {
    const path = lang === 'en' ? '/en/electricity-tariffs' : '/sygkrisi-timologion-revmatos';
    for (const kwh of ['150', '300', '600']) jobs.push({ kind: 'power', lang, path, kwh });
  }

  const results = await pool(jobs, async (job) => {
    const events = [];
    const rec = (name, cond, extra = '') => events.push(['ok', name, !!cond, extra]);
    const p = await ctx.newPage();
    try {
      if (job.kind === 'case') {
        const { c, lang, path } = job;
        const en = lang === 'en';
        const q = new URLSearchParams(c.query).toString();
        const res = await p.goto(`${B}${path}${q ? `?${q}` : ''}`, { waitUntil: 'networkidle' });
        rec(`${view.name} ${lang} ${c.id}: HTTP 200`, res?.status() === 200, `HTTP ${res?.status()}`);
        const shown = await heroes(p, c.heroBlock ?? 0);
        c.hero.forEach((want, i) => {
          const got = num(shown[i], en);
          events.push(['table', { view: view.name, lang, id: c.id, i, want, screen: shown[i] ?? '(λείπει)' }]);
          rec(`${view.name} ${lang} ${c.id}: νούμερο ${i + 1} της κάρτας = ${want}`, cent(got) === cent(want),
            `η οθόνη γράφει «${shown[i] ?? '(λείπει)'}»`);
        });
        if (job.hygiene) await hygiene(p, `${view.name} ${path}`, rec);
      } else {
        const { lang, path, kwh } = job;
        await p.goto(`${B}${path}?kwh=${kwh}`, { waitUntil: 'networkidle' });
        const today = new Date();
        const r = comparePower(powerInput({ ...POWER_SPEC, kwh }), today);
        const shown = await heroes(p);
        if (!r.cheapest) {
          rec(`${view.name} ${lang} ρεύμα ${kwh}: χωρίς σειρά, χωρίς «φθηνότερο»`, shown.length === 0, shown.join(' | '));
        } else {
          const t = r.cheapest.t, k = Number(kwh);
          const want = t.type === 'fixed_monthly' ? r.cheapest.monthly
            : Math.round(((t.fixed + k * (t.kwh_day ?? 0) + k * ETMEAR) * (1 + (t.vat ?? 6) / 100)) * 100) / 100;
          const simple = t.type !== 'fixed_monthly' && !t.kwh_tier2 && t.fixed_tier2 == null;
          rec(`${view.name} ${lang} ρεύμα ${kwh}: φθηνότερο = ${want}`, cent(num(shown[0], lang === 'en')) === cent(simple ? want : r.cheapest.monthly),
            `η οθόνη γράφει «${shown[0]}», ${t.id}`);
          rec(`${view.name} ${lang} ρεύμα ${kwh}: τον χρόνο = 12 × μήνας`, cent(num(shown[1], lang === 'en')) === cent(r.cheapest.annual), `«${shown[1]}»`);
        }
        if (kwh === '300') await hygiene(p, `${view.name} ${path}`, rec);
      }
    } finally { await p.close(); }
    return events;
  }, { floor: 4 });

  for (const events of results) for (const [kind, a, b, extra] of events) {
    if (kind === 'table') table.push(a);
    else ok(a, b, extra);
  }
  await ctx.close();
}
await browser.close();

if (process.env.E2E_TABLE) console.table(table);
console.log(`\nΧρυσά παραδείγματα στην οθόνη: ${pass} ✓ · ${fail} ✗`);
process.exit(fail ? 1 : 0);
