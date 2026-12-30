#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Ο,ΤΙ ΚΡΙΝΕΤΑΙ ΜΟΝΟ ΑΦΟΥ ΖΩΓΡΑΦΙΣΤΕΙ
// ─────────────────────────────────────────────────────────────────────────
// ΤΡΕΙΣ ΚΑΤΗΓΟΡΙΕΣ ΠΟΥ ΚΑΝΕΝΑΣ ΕΛΕΓΧΟΣ ΠΗΓΑΙΟΥ ΔΕΝ ΠΙΑΝΕΙ:
//
//   ΔΙΑΤΑΞΗ    Τι ξεφεύγει, τι κόβεται, τι δεν πιάνεται με δάχτυλο, τι
//              διαβάζεται κάτω από 11 εικονοστοιχεία, τι πέφτει πάνω σε τι.
//              Το πλάτος ενός στοιχείου δεν υπάρχει πριν το υπολογίσει ο
//              περιηγητής.
//   ΑΝΤΙΘΕΣΗ   Ο φύλακας πηγαίου λύνει τα var() αλλά όχι τα color-mix(). Και
//              κανένα φύλλο στυλ δεν ξέρει ποιο χρώμα κατέληξε από πίσω.
//   ΕΣΤΙΑΣΗ    Αν φαίνεται πού βρίσκεται το πληκτρολόγιο. Κρίνεται σε
//              εικονοστοιχεία, γιατί ο έλεγχος ιδιοτήτων έβγαλε οκτώ ψεύτικα.
//
// ΓΙΑΤΙ ΜΠΗΚΕ ΣΤΟ ΑΠΟΘΕΤΗΡΙΟ. Οι μετρητές ζούσαν σε πρόχειρο φάκελο μιας
// συνεδρίας: κάθε εύρημα που έβγαλαν κόστισε ώρες και θα χάνονταν με το
// container. Ο,τι βρήκε πραγματικό ελάττωμα ανήκει στη σουίτα.
//
// ΤΡΕΧΕΙ ΜΕ ΔΙΑΚΟΜΙΣΤΗ:
//     npm run build && npm run start &
//     npm run e2e:rendered
//
// ΜΗΔΕΝ ΔΕΝ ΣΗΜΑΙΝΕΙ ΤΙΠΟΤΑ ΑΝ Ο ΕΛΕΓΧΟΣ ΔΕΝ ΜΠΟΡΕΙ ΝΑ ΚΟΚΚΙΝΙΣΕΙ:
//     npm run e2e:rendered -- --prove
// βάζει το ελάττωμα κάθε κατηγορίας πίσω και απαιτεί να το βρει.
// ═══════════════════════════════════════════════════════════════════════════
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { chromePath } from './lib/chrome.mjs';
import { PUBLIC, BENCH, benchUrl, SIZES, BASE, dismissConsent } from './rendered/targets.mjs';
import { AUDIT, LAYOUT_BUG } from './rendered/layout.mjs';
import { MEASURE, CONTRAST_BUG } from './rendered/contrast.mjs';
import { NO_CARET, FOCUSABLE, measureFocus } from './rendered/focus.mjs';
import { abortIfStyleless } from './lib/served-css.mjs';
import { installPaint } from './lib/paint.mjs';
import { pool, still, benchReady } from './lib/sweep.mjs';

import { readFileSync } from 'node:fs';
const PROVE = process.argv.includes('--prove');
const BENCH_FILE = `${process.cwd()}/.perf-bench/mobile.html`;
if (!existsSync(BENCH_FILE)) {
  console.error(`✗ λείπει ο πάγκος: ${BENCH_FILE}\n  Τρέξε: node scripts/perf-bench/build-mobile.mjs`);
  process.exit(2);
}
try {
  const r = await fetch(BASE + '/', { redirect: 'manual' });
  if (!r.status) throw new Error('χωρίς απάντηση');
} catch (e) {
  console.error(`✗ ο διακομιστής δεν απαντά στο ${BASE} (${e.message})\n  Τρέξε: npm run build && npm run start`);
  process.exit(2);
}

let findings = 0;
const report = (title, rows) => {
  if (!rows.length) return;
  findings += rows.length;
  console.log(`\n  ── ${title}  (${rows.length})`);
  for (const x of rows.slice(0, 6)) console.log(`       · ${x}`);
  if (rows.length > 6) console.log(`       … και ${rows.length - 6}`);
};

const browser = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] });

// ═══ 0. ΑΠΑΝΤΑΕΙ ΔΕΝ ΣΗΜΑΙΝΕΙ ΣΕΡΒΙΡΕΙ ═════════════════════════════════════
// Ο ΑΝΙΧΝΕΥΤΗΣ ΥΠΗΡΧΕ ΗΔΗ ΚΑΙ ΑΥΤΟΣ Ο ΣΑΡΩΤΗΣ ΔΕΝ ΤΟΝ ΚΑΛΟΥΣΕ. Το
// scripts/lib/served-css.mjs γράφει μόνο του «ένας ανιχνευτής που ζει σε ένα
// αρχείο προστατεύει ένα αρχείο». Ομως τον καλούσαν μόνο το e2e-layout και
// το e2e-mobile. Ο τρίτος σαρωτής δημόσιων σελίδων ήταν αυτός εδώ.
//
// ΤΙ ΚΟΣΤΙΣΕ, ΜΕΤΡΗΜΕΝΟ (07/09/2026). Δύο διακομιστές έτρεχαν μαζί· ο παλιός
// κρατούσε τη θύρα κι έδειχνε σε κομμάτια που είχε αντικαταστήσει το νέο
// χτίσιμο, οπότε το φύλλο στυλ επέστρεφε 500. Ο έλεγχος πέρασε το `fetch` από
// πάνω —απαντούσε 200— και μέτρησε ΓΥΜΝΟ HTML: **1.378 ευρήματα**, με κανόνες
// CSS να εμφανίζονται ως κείμενο μέσα στη σελίδα. Καμία από αυτές τις
// μετρήσεις δεν υπήρχε στην εφαρμογή· το ψάξιμό τους κόστισε δύο πλήρεις
// σαρώσεις πριν φανεί η αιτία.
//
// Το `fetch` από πάνω μένει: απαντά στην ερώτηση «υπάρχει διακομιστής;». Αυτό
// εδώ απαντά στη διαφορετική ερώτηση «σερβίρει την εφαρμογή ή το σκελετό της;».
await abortIfStyleless(browser, BASE);

// ═══ 1. ΔΙΑΤΑΞΗ, ΣΕ ΚΑΘΕ ΠΑΡΑΘΥΡΟ ══════════════════════════════════════════
// ΕΝΑ ΘΕΜΑ ΦΤΑΝΕΙ ΕΔΩ ΚΑΙ ΕΙΝΑΙ ΜΕΤΡΗΜΕΝΟ ΟΤΙ ΦΤΑΝΕΙ. Η αντίθεση παρακάτω
// τρέχει δύο φορές, μία ανά θέμα, γιατί το χρώμα αλλάζει με το θέμα. Η
// ΔΙΑΤΑΞΗ όχι: μετρήθηκε (15/09/2026) ολόκληρος ο AUDIT σε 12 δημόσιες
// σελίδες × 3 πλάτη (390, 820, 1440) × 2 θέματα — 0 ευρήματα και στα δύο,
// 0 διαφορές ανάμεσά τους. Δεύτερο πέρασμα εδώ θα διπλασίαζε τον χρόνο
// αυτής της δουλειάς για μετρημένα μηδέν νέα ευρήματα.
//
// ΤΟ ΙΔΙΟ ΠΕΙΡΑΜΑ ΧΩΡΙΣ ΤΟΝ `installPaint` ΕΒΓΑΛΕ 72 ΕΥΡΗΜΑΤΑ. Ολα ψεύτικα:
// στοιχεία πιασμένα στη μέση της κίνησης αποκάλυψης. Οποιος μετρά διάταξη
// χωρίς να παγώσει πρώτα την κίνηση, μετρά τον χρόνο του, όχι τη σελίδα.
// ═══ ΠΑΡΑΛΛΗΛΑ, ΜΕ ΤΗΝ ΑΝΑΦΟΡΑ ΣΤΗ ΣΕΙΡΑ ΤΗΣ ΛΙΣΤΑΣ (24/12/2026) ═══════════
// ΤΟ ΒΗΜΑ ΚΡΑΤΟΥΣΕ 15–18΄, ΣΧΕΔΟΝ ΤΟ ΜΙΣΟ ΤΟΥ «Rendered checks». 536
// φορτώσεις, μία τη φορά, η καθεμία με `networkidle` (μισό δευτερόλεπτο
// ησυχίας δικτύου) και μετά σταθερό ύπνο: 250 χιλιοστά στις σελίδες, 1.500
// στον πάγκο, 60 + 140 σε κάθε στοιχείο της εστίασης. Το job έφτασε τα 40–45΄
// σε όριο 45΄ και ακυρωνόταν. Τώρα κάθε συνδυασμός είναι μία δουλειά στο
// `pool` του scripts/lib/sweep.mjs και ο ύπνος έγινε ερώτηση στη σελίδα
// (`still`, `benchReady`: γραμματοσειρές, κινήσεις, DOM ακίνητο). Οι
// συνδυασμοί, οι μετρήσεις και τα όρια είναι ΟΙ ΙΔΙΟΙ. Η αναφορά τυπώνεται
// στη σειρά της λίστας, όχι στη σειρά που τελείωσαν, ώστε δύο εκτελέσεις να
// συγκρίνονται γραμμή προς γραμμή.
const FLOOR = { floor: 4 };
/** Κάθε δουλειά κρατά τη δική της αναφορά· τυπώνεται μετά, στη σειρά. */
const flush = (logs) => { for (const log of logs) for (const [title, rows] of log) { if (title === null) console.log(rows); else report(title, rows); } };
const layoutRows = (r) => [
  ...r.bleed.map(x => `ξεφεύγει: ${x}`), ...r.small.map(x => `στόχος < 44: ${x}`),
  ...r.tiny.map(x => `κείμενο < 11px: ${x}`), ...r.clipped.map(x => `κόβεται: ${x}`),
  ...r.overlap.map(x => `επικάλυψη: ${x}`),
];

console.log('\n╔═══ ΔΙΑΤΑΞΗ ═══════════════════════════════════════════════');
const layoutJobs = [
  ...SIZES.flatMap(([sname, w, h]) => PUBLIC.map(path => ({ sname, w, h, path }))),
  ...SIZES.filter(s => s[1] <= 1280).flatMap(([sname, w, h]) => BENCH.map(c => ({ sname, w, h, c }))),
];
flush(await pool(layoutJobs, async ({ sname, w, h, path, c }) => {
  const log = [];
  const touch = w < 1024;
  // Το .lp-reveal οδηγείται από την κύλιση· με σβηστή κίνηση η διάταξη είναι
  // ακίνητη και μετρήσιμη. Είναι πραγματική διαδρομή χρήστη, όχι παράκαμψη.
  const p = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: w < 700, reducedMotion: 'reduce' });
  await p.addInitScript(installPaint);
  try {
    if (path) {
      await p.goto(BASE + path, { waitUntil: 'networkidle', timeout: 30000 });
      await dismissConsent(p);
      await still(p);
    } else {
      await p.goto(benchUrl(c, 30), { waitUntil: 'load', timeout: 30000 });
      await benchReady(p);
    }
    if (PROVE) { await p.addStyleTag({ content: LAYOUT_BUG }); await still(p); }
    const r = await p.evaluate(AUDIT, { vw: w, touch });
    log.push([path ? `${sname} ${w}×${h} · ${path}` : `${sname} ${w}×${h} · πάγκος ${c}`, layoutRows(r)]);
  } catch (e) {
    log.push([null, path ? `  ! ${path} @${w}: ${e.message.slice(0, 70)}` : `  ! πάγκος ${c} @${w}: ${e.message.slice(0, 70)}`]);
  }
  await p.close();
  return log;
}, FLOOR));

// ═══ 2. ΑΝΤΙΘΕΣΗ, ΣΤΑ ΔΥΟ ΘΕΜΑΤΑ ═══════════════════════════════════════════
console.log('\n╔═══ ΑΝΤΙΘΕΣΗ ═════════════════════════════════════════════');
let onGradient = 0;
const contrastJobs = [['dark', 'σκούρο'], ['light', 'φωτεινό']].flatMap(([mode, label]) => [
  ...PUBLIC.map(path => ({ mode, label, path })),
  ...BENCH.map(c => ({ mode, label, c })),
]);
flush(await pool(contrastJobs, async ({ mode, label, path, c }) => {
  const log = [];
  if (path) {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    await p.addInitScript(m => { try { localStorage.setItem('pos_mode', m); localStorage.setItem('pos_mode_set', '1'); } catch { /* κλειστή αποθήκη */ } }, mode);
    try {
      await p.goto(BASE + path, { waitUntil: 'networkidle', timeout: 30000 });
      await dismissConsent(p);
      if (PROVE) await p.addStyleTag({ content: CONTRAST_BUG });
      await still(p);
      const { rows, skipped } = await p.evaluate(MEASURE);
      onGradient += skipped;
      log.push([`${label} · ${path}`, rows.map(x => `${x.ratio}:1 (θέλει ${x.need}) ${x.size}px ${x.fg} σε ${x.bg} «${x.t}»`)]);
    } catch (e) { log.push([null, `  ! ${path} [${label}]: ${e.message.slice(0, 70)}`]); }
    await p.close();
  } else {
    const p = await browser.newPage({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    try {
      await p.goto(benchUrl(c), { waitUntil: 'load', timeout: 30000 });
      await benchReady(p);
      if (mode === 'light') await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'light'));
      if (PROVE) await p.addStyleTag({ content: CONTRAST_BUG });
      await still(p);
      const { rows, skipped } = await p.evaluate(MEASURE);
      onGradient += skipped;
      log.push([`${label} · πάγκος ${c}`, rows.map(x => `${x.ratio}:1 (θέλει ${x.need}) ${x.size}px «${x.t}»`)]);
    } catch (e) { log.push([null, `  ! πάγκος ${c} [${label}]: ${e.message.slice(0, 70)}`]); }
    await p.close();
  }
  return log;
}, FLOOR));

// ═══ 3. ΕΣΤΙΑΣΗ, ΣΕ ΕΙΚΟΝΟΣΤΟΙΧΕΙΑ ═════════════════════════════════════════
console.log('\n╔═══ ΕΣΤΙΑΣΗ ══════════════════════════════════════════════');
let checked = 0;
const focusJobs = [...PUBLIC.map(x => [BASE + x, x]), ...BENCH.map(c => [benchUrl(c, 8), 'πάγκος ' + c])];
flush(await pool(focusJobs, async ([url, name]) => {
  const log = [];
  const file = url.startsWith('file:');
  const p = await browser.newPage({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' });
  const bad = [];
  try {
    await p.goto(url, { waitUntil: file ? 'load' : 'networkidle', timeout: 30000 });
    await p.addStyleTag({ content: NO_CARET });
    if (file) await benchReady(p);
    else { await dismissConsent(p); await still(p); }
    for (const h of (await p.$$(FOCUSABLE)).slice(0, 30)) {
      const r = await measureFocus(p, h, { focus: !PROVE });
      checked++;
      if (r) bad.push(r);
    }
  } catch (e) { log.push([null, `  ! ${name}: ${e.message.slice(0, 70)}`]); }
  log.push([name, bad]);
  await p.close();
  return log;
}, FLOOR));

await browser.close();
const head = `${findings} ευρήματα · ${onGradient} κείμενα πάνω σε εικόνα, αμέτρητα · ${checked} στοιχεία ελέγχθηκαν για εστίαση`;
if (PROVE) {
  console.log(`\n═══ ΑΠΟΔΕΙΞΗ: ${head}`);
  console.log(findings > 0
    ? '✅ ΜΗ ΚΕΝΟΣ: με τα ελαττώματα μέσα, ο έλεγχος τα βρήκε.'
    : '❌ ΚΕΝΟΣ: τα ελαττώματα μπήκαν και ο έλεγχος δεν είδε τίποτα.');
  process.exit(findings > 0 ? 0 : 1);
}
// ═══ ΚΑΣΤΑΝΙΑ, ΓΙΑΤΙ ΤΟ ΣΙΩΠΗΡΟ ΜΗΔΕΝ ΔΕΝ ΗΤΑΝ ΠΟΤΕ ΑΛΗΘΕΙΑ ══════════════════
// Ο έλεγχος έκοβε σε ΟΠΟΙΟΔΗΠΟΤΕ εύρημα, δηλαδή το όριό του ήταν μηδέν. Πάνω
// σε 256 πραγματικά ευρήματα αυτό δεν είναι αυστηρότητα: είναι έλεγχος που
// κοκκινίζει πάντα, άρα δεν λέει τίποτα όταν κάτι ΝΕΟ σπάσει. Και δεν το είχε
// δει κανείς, επειδή ήταν το τριακοστό έκτο βήμα ενός job που ακυρωνόταν στο
// δέκατο ένατο.
//
// Το όριο ζει τώρα στο scripts/rendered-baseline.json με γραμμένο τον λόγο
// κάθε κίνησής του και πάει ΜΟΝΟ προς τα κάτω, όπως κάθε άλλη καστάνια εδώ.
const LIMIT = JSON.parse(readFileSync(new URL('./rendered-baseline.json', import.meta.url), 'utf8'));
console.log(`\n═══ ${head}`);
if (findings > LIMIT.max) {
  console.error(`\n✗ ${findings} ευρήματα, πάνω από το όριο ${LIMIT.max}. Κάτι ΝΕΟ έσπασε.`);
  process.exit(1);
}
if (findings < LIMIT.max) {
  console.log(`   ↓ ${findings} < όριο ${LIMIT.max}. Κατέβασε το "max" στο scripts/rendered-baseline.json.`);
}
console.log(`✅ Ο,τι κρίνεται αφού ζωγραφιστεί: ${findings} ευρήματα, στο όριο ${LIMIT.max} ή κάτω.`);
process.exit(0);
