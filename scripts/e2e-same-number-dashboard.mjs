#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΙΔΙΟ ΜΕΓΕΘΟΣ, ΙΔΙΟ ΣΕ ΚΑΘΕ ΟΘΟΝΗ ΤΟΥ ΠΙΝΑΚΑ ΕΛΕΓΧΟΥ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΒΡΕΘΗΚΕ (02.11.2026). Στον πάγκο, για το ίδιο ακίνητο και το ίδιο έτος:
// φόρος 2026 1.012,11€ στην Επισκόπηση, 1.588,44€ στη Βραχυχρόνια, 1.758,04€
// στις Αποδόσεις· ακαθάριστα 7.102,54€ και 6.480,00€· «Απόδοση επί αξίας
// 5,56%» στον Προϋπολογισμό δίπλα σε καθαρή 2,82%. Ο αδελφός έλεγχος
// (e2e-same-number.mjs) κοιτά μόνο τις δημόσιες σελίδες χωρίς σύνδεση και δεν
// έφτανε ποτέ εδώ.
//
// ΠΩΣ. Οι οθόνες σημαδεύουν τα μεγέθη με `data-fact` και γράφουν την τιμή που
// δείχνουν στο `data-fact-value` (components/Theme.tsx: `Tile`, `fact`/`facts`).
// Το σενάριο ανοίγει τις σκηνές του πάγκου, μαζεύει τα σημάδια και ζητά κάθε
// μέγεθος ίσο σε λεπτά (ή εκατοστά της μονάδας) σε όλες τις οθόνες που το
// δείχνουν. ΚΑΝΕΝΑ ΑΝΑΜΕΝΟΜΕΝΟ ΠΟΣΟ ΓΡΑΜΜΕΝΟ ΕΔΩ: η πρώτη οθόνη είναι το μέτρο.
//
// ΚΑΙ Η ΔΙΑΦΟΡΑ ΘΕΛΕΙ ΟΝΟΜΑ. Η καθαρή των Αποδόσεων μπορεί να είναι
// μικρότερη, γιατί αφαιρεί εκτιμήσεις· τότε η ετικέτα της πρέπει να λέει
// «Εκτιμώμενη». Διαφορετικός αριθμός με ίδια ετικέτα είναι αποτυχία.
//
// ΤΡΕΞΕ: npm run e2e:samenum:dash   (χτίζει τον πάγκο και τρέχει)
// ═══════════════════════════════════════════════════════════════════════════
import { createRequire } from 'node:module';
import { chromePath } from './lib/chrome.mjs';
import { benchUrl } from './lib/paths.mjs';
import { applyMode } from './lib/bench-mode.mjs';
import { SEED_CONSENT } from './lib/consent.mjs';

const require = createRequire(import.meta.url);
let pkg;
try { pkg = require('playwright-core'); }
catch { console.error('Λείπει το playwright-core. Τρέξε: npm i -D playwright-core'); process.exit(2); }
const { chromium } = pkg;

const VIEWS = [
  { name: '1280', ctx: { viewport: { width: 1280, height: 900 } } },
  { name: '390', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
];
// Οι οθόνες και το ακίνητο: όλες δείχνουν το p0 του πάγκου.
const SCREENS = { overview: 'Επισκόπηση', roi: 'Αποδόσεις', pricing: 'Τιμές', portfolio: 'Χαρτοφυλάκιο', budgetPro: 'Προϋπολογισμός' };
const PROPERTY = 'p0';
// Τα ζεύγη που ΠΡΕΠΕΙ να είναι ίσα, με τις οθόνες που τα δείχνουν.
const PAIRS = [
  { fact: 'tax-year', what: 'φόρος ενοικίων του έτους', screens: ['overview', 'roi', 'pricing'] },
  // Χωρίς τις Αποδόσεις: εκεί μετρά το μίσθωμα × 12, εδώ οι μήνες της μίσθωσης (lib/facts/shownRent.ts).
  { fact: 'income-year', what: 'έσοδα του έτους (εισπραγμένα + κλεισμένα έως 31/12)', screens: ['overview', 'pricing'] },
  { fact: 'yield-gross', what: 'μεικτή απόδοση', screens: ['overview', 'roi'] },
  // Η Επισκόπηση δεν γράφει καθαρή απόδοση (αξιολόγηση 2, Υ4): το καθαρό της
  // χρονιάς λέγεται εκεί σε ευρώ και η καθαρή απόδοση ζει στην Απόδοση.
  { fact: 'yield-net-recorded', what: 'καθαρή απόδοση προ φόρου, μόνο με καταγραφές', screens: ['roi', 'budgetPro'] },
  { fact: 'occ-year', what: 'πληρότητα του έτους', screens: ['overview', 'portfolio'] },
];

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; return; }
  fail++;
  console.log('  ✗ ' + name + (extra ? `\n      ${extra}` : ''));
};
// «1.758,04€», «2,82%», «+2,82%»: σε εκατοστά, χωρίς πρόσημο και μονάδα.
const hund = t => {
  const s = String(t ?? '').replace(/[  ]/g, '').replace(/−/g, '-').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  return s && s !== '-' ? Math.round(Math.abs(Number(s)) * 100) : NaN;
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromePath(), args: ['--no-sandbox'] });
const table = [];

async function factsOf(ctx, scene) {
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(String(e)));
  await p.goto(benchUrl(scene, 6), { waitUntil: 'networkidle' });
  await p.waitForFunction(() => (document.querySelector('.app-content')?.innerText || '').trim().length > 120, { timeout: 8000 }).catch(() => {});
  // Τα μεγέθη που φορτώνουν δεύτερα (ο φόρος με τα άλλα ακίνητα) θέλουν μια ανάσα.
  await p.waitForTimeout(1200);
  const facts = await p.evaluate(() => [...document.querySelectorAll('[data-fact]')].map(el => ({
    name: el.getAttribute('data-fact'), property: el.getAttribute('data-fact-property'),
    value: el.getAttribute('data-fact-value'),
  })));
  ok(`${scene}: χωρίς σφάλμα σελίδας`, errors.length === 0, errors.join(' | '));
  await p.close();
  return facts.filter(f => !f.property || f.property === PROPERTY);
}

for (const v of VIEWS) {
  const ctx = await browser.newContext({ ...v.ctx, locale: 'el-GR' });
  await ctx.addInitScript(SEED_CONSENT);
  await applyMode(ctx);
  const by = {};
  for (const s of Object.keys(SCREENS)) by[s] = await factsOf(ctx, s);
  for (const pair of PAIRS) {
    const places = pair.screens.map(s => ({ screen: SCREENS[s], value: by[s].find(f => f.name === pair.fact)?.value ?? null }));
    for (const p of places) table.push({ view: v.name, what: pair.what, screen: p.screen, value: p.value ?? '(δεν εμφανίζεται)' });
    const want = hund(places[0].value);
    ok(`${v.name}: «${pair.what}» ίδιο σε ${places.length} οθόνες`,
      places.every(p => p.value != null && hund(p.value) === want && Number.isFinite(want)),
      places.map(p => `${p.screen}: ${p.value ?? '(κενό)'}`).join(' · '));
  }
  // ── Η ΚΟΡΥΦΗ ΤΗΣ ΕΠΙΣΚΟΠΗΣΗΣ ΕΙΝΑΙ ΤΟ ΑΘΡΟΙΣΜΑ ΤΩΝ ΜΕΡΩΝ ΤΗΣ (10/12/2026) ──
  // Το «Καθαρό» της κορυφής αφαιρούσε και την προμήθεια των διαμονών, που
  // κανένα πλακίδιο δεν έδειχνε: έσοδα − δαπάνες − φόρος δεν έβγαινε ποτέ ο
  // αριθμός από πάνω. Τώρα κάθε μέρος έχει το σημάδι του και ο έλεγχος κάνει
  // την αφαίρεση σε λεπτά, με πρόσημο.
  {
    const val = n => by.overview.find(f => f.name === n)?.value ?? null;
    const signed = t => { const c = hund(t); return /[−-]/.test(String(t ?? '')) ? -c : c; };
    const hero = val('net-year'), tile = val('net-year-tile');
    // Και ο ΕΝΦΙΑ, όπως στη Λογιστική (lib/accounting/net.ts, 16/12/2026).
    const parts = { 'income-year': val('income-year'), 'expenses-year': val('expenses-year'), 'fees-year': val('fees-year'), 'tax-year': val('tax-year'), 'enfia-year': val('enfia-year') };
    const sum = hund(parts['income-year']) - hund(parts['expenses-year']) - hund(parts['fees-year']) - hund(parts['tax-year']) - hund(parts['enfia-year']);
    table.push({ view: v.name, what: 'καθαρό κορυφής = έσοδα − δαπάνες − προμήθειες − φόρος − ΕΝΦΙΑ', screen: SCREENS.overview, value: `${hero} = ${Object.values(parts).join(' − ')}` });
    ok(`${v.name}: το καθαρό της κορυφής ισούται με τα μέρη του`,
      hero != null && Object.values(parts).every(x => x != null) && signed(hero) === sum,
      `κορυφή ${hero} · ${Object.entries(parts).map(([k, x]) => `${k} ${x}`).join(' · ')} · άθροισμα ${sum / 100}`);
    ok(`${v.name}: το καθαρό της κορυφής ίδιο με το πλακίδιο «Καθαρό έτους»`, hero != null && hero === tile, `κορυφή ${hero} · πλακίδιο ${tile}`);
  }
  // ── ΤΑ ΑΝΕΙΣΠΡΑΚΤΑ ΤΗΣ ΛΟΓΙΣΤΙΚΗΣ = ΤΑ ΛΗΞΙΠΡΟΘΕΣΜΑ ΤΗΣ ΚΑΡΤΑΣ ΤΟΥ ΜΙΣΘΩΤΗ ──
  // Η Λογιστική μετρούσε και τις δόσεις που δεν έχουν λήξει (lib/rent/due.ts):
  // «Ανείσπρακτα» τεσσάρων μηνών δίπλα σε κάρτα μισθωτή με τρεις ληξιπρόθεσμες.
  {
    const acc = await factsOf(ctx, 'accounting-owner');
    const ten = await factsOf(ctx, 'tenant');
    const un = acc.find(f => f.name === 'rent-uncollected')?.value ?? null;
    // Ίδιο μέγεθος και στις δύο: το μίσθωμα (base_rent) των δόσεων που έχουν λήξει, χωρίς υπηρεσίες.
    const od = ten.find(f => f.name === 'rent-overdue-base')?.value ?? null;
    // Η ΝΟΑ ΛΕΕΙ ΤΟ ΙΔΙΟ ΠΟΣΟ (αξιολόγηση #745): έλεγε «ανείσπρακτα 1.800€» δίπλα
    // σε Λογιστική 1.350€. Ανοίγει πάνω από τη σκηνή του ίδιου ακινήτου (p1).
    const noa = await (async () => {
      const p = await ctx.newPage();
      await p.goto(benchUrl('tenant', 6) + '&noa=1', { waitUntil: 'networkidle' });
      await p.waitForTimeout(800);
      // Στο τηλέφωνο δεν υπάρχει πλωτό κουμπί (απόφαση ιδιοκτήτη 11/12/2026): η Νόα
      // ανοίγει από το «Μενού» με το ίδιο συμβάν που στέλνει το askAssistant().
      if (await p.locator('.pa-fab:not(.pa-fab-close)').count()) await p.locator('.pa-fab:not(.pa-fab-close)').first().click().catch(() => {});
      else await p.evaluate(() => window.dispatchEvent(new CustomEvent('pos:ask', { detail: { q: '', send: false } })));
      await p.waitForSelector('[data-fact="noa-rent-uncollected"]', { state: 'attached', timeout: 8000 }).catch(() => {});
      const v = await p.evaluate(() => document.querySelector('[data-fact="noa-rent-uncollected"]')?.getAttribute('data-fact-value') ?? null);
      await p.close();
      return v;
    })();
    table.push({ view: v.name, what: 'ανείσπρακτο μίσθωμα χωρίς υπηρεσίες (p1)', screen: 'Λογιστική · Ενοικιαστές · Νόα', value: `${un} · ${od} · ${noa}` });
    ok(`${v.name}: η Νόα λέει τα ίδια ανείσπρακτα με τη Λογιστική`, un != null && noa != null && hund(un) === hund(noa), `Λογιστική ${un} · Νόα ${noa}`);
    ok(`${v.name}: ανείσπρακτο μίσθωμα της Λογιστικής ίδιο με το ληξιπρόθεσμο μίσθωμα του μισθωτή`, un != null && hund(un) === hund(od), `Λογιστική ${un} · Ενοικιαστές ${od}`);
  }
  // ── Η ΔΙΑΦΟΡΑ ΘΕΛΕΙ ΟΝΟΜΑ ──────────────────────────────────────────────
  // Η καθαρή που δείχνουν οι Αποδόσεις (με εκτιμήσεις) απέναντι στην ίδια μόνο με καταγραφές.
  const roiNet = await (async () => {
    const p = await ctx.newPage();
    await p.goto(benchUrl('roi', 6), { waitUntil: 'networkidle' });
    await p.waitForTimeout(1200);
    const r = await p.evaluate(() => {
      const card = document.querySelector('[data-fact="yield-net-recorded"]')?.closest('.kpi-card, .roi-metric');
      // Η ετικέτα χωρίς το ⓘ και το κείμενο της εξήγησής του.
      // Το `Tile` (και το `Metric` της κορυφής της Απόδοσης) γράφει την ετικέτα ως κείμενο και την τελευταία λέξη μέσα σε
      // span μαζί με το ⓘ: κρατάμε μόνο τους κόμβους κειμένου ως εκείνη τη λέξη.
      const el = card?.querySelector('.kpi-label, .roi-metric-label');
      const words = [...(el?.childNodes || [])].map(n => n.nodeType === 3 ? n.textContent : (n.firstChild?.nodeType === 3 ? n.firstChild.textContent : '')).join('');
      return card ? { label: words.replace(/\s+/g, ' ').trim(), value: (card.querySelector('.kpi-value, .roi-metric-value')?.textContent || '').trim() } : null;
    });
    await p.close();
    return r;
  })();
  const recNet = by.roi.find(f => f.name === 'yield-net-recorded')?.value;
  ok(`${v.name}: η Επισκόπηση δεν γράφει δεύτερη καθαρή απόδοση`, !by.overview.some(f => f.name === 'yield-net-recorded'));
  if (roiNet && recNet) {
    const differs = hund(roiNet.value) !== hund(recNet);
    table.push({ view: v.name, what: 'καθαρή απόδοση όπως γράφεται', screen: `Αποδόσεις «${roiNet.label}»`, value: roiNet.value });
    ok(`${v.name}: η καθαρή των Αποδόσεων που διαφέρει από τις καταγραφές λέγεται «Εκτιμώμενη»`,
      !differs || /^Εκτιμώμενη/.test(roiNet.label), `Αποδόσεις «${roiNet.label}» ${roiNet.value} · μόνο με καταγραφές ${recNet}`);
  } else ok(`${v.name}: η καθαρή εμφανίζεται στις Αποδόσεις`, false, JSON.stringify({ roiNet, recNet }));
  // ── ΤΡΙΑ ΒΡΑΧΥΧΡΟΝΙΑ: ΚΑΜΙΑ ΟΘΟΝΗ ΜΕ ΦΟΡΟ ΕΝΟΙΚΙΩΝ ΚΑΙ ΚΑΘΕ ΟΘΟΝΗ ΛΕΕΙ ΓΙΑΤΙ ──
  // Άρθρο 39Α ΚΦΕ (lib/facts/strBusiness.ts, 27/12/2026): ο πάγκος με `str=3`
  // έχει τρία βραχυχρόνια και ένα μακροχρόνιο.
  for (const scene of ['overview', 'pricing', 'roi', 'accounting', 'compare', 'budget']) {
    const p = await ctx.newPage();
    await p.goto(`${benchUrl(scene, 4)}&str=3`, { waitUntil: 'networkidle' });
    await p.waitForTimeout(1200);
    const r = await p.evaluate(() => ({
      tax: [...document.querySelectorAll('[data-fact="tax-year"]')].map(e => e.getAttribute('data-fact-value')),
      // Τα μαλακά ενωτικά του συλλαβιστή δεν είναι γράμματα.
      text: (document.querySelector('.app-content')?.innerText || '').replace(/\u00AD/g, '').replace(/\s+/g, ' '),
    }));
    await p.close();
    ok(`${v.name}: ${scene} με τρία βραχυχρόνια, κανένα ποσό φόρου ενοικίων`, r.tax.length === 0, r.tax.join(' · '));
    // Ο Προϋπολογισμός γράφει καθαρό βραχυχρόνιας μόνο σε μήνα με διαμονές.
    if (scene !== 'budget') ok(`${v.name}: ${scene} με τρία βραχυχρόνια, γράφει «πριν από τον φόρο εισοδήματος»`, /πριν από τον φόρο εισοδήματος/i.test(r.text));
  }
  await ctx.close();
}
await browser.close();

console.log('\nΠΙΝΑΚΑΣ ΣΥΝΕΠΕΙΑΣ (πίνακας ελέγχου, p0 του πάγκου)');
for (const r of table) console.log(`  ${r.view.padEnd(5)} ${r.what.padEnd(52)} ${r.screen.padEnd(40)} ${r.value}`);
console.log(`\nΊδιος αριθμός, πίνακας ελέγχου: ${pass} πέρασαν, ${fail} απέτυχαν`);
process.exit(fail ? 1 : 0);
