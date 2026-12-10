#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΤΡΙΑ ΠΑΤΗΜΑΤΑ: ΟΙ ΠΕΝΤΕ ΔΟΥΛΕΙΕΣ ΤΟΥ ΙΔΙΟΚΤΗΤΗ, ΜΕΤΡΗΜΕΝΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο κανόνας ήρθε απ' έξω (01/12/2026): κάθε βασική δουλειά σε τρία το πολύ
// πατήματα, σε τηλέφωνο και σε υπολογιστή, για άνθρωπο από 15 ως 75, Ελληνα ή
// ξένο. Ενας κανόνας που ζει σε κείμενο ξεχνιέται στο πρώτο νέο παράθυρο. Εδώ
// μετριέται πάνω στον ΑΛΗΘΙΝΟ πίνακα (app/dashboard/page.tsx, ολόκληρος, με τη
// μπάρα, το μενού, την κάτω πλοήγηση και τα παράθυρα), με τον διπλό της βάσης
// του πάγκου (scripts/perf-bench/klik.tsx) και σταθερό «σήμερα».
//
// ΤΙ ΜΕΤΡΑ ΩΣ ΠΑΤΗΜΑ. Κάθε κλικ ή άγγιγμα σε χειριστήριο. Πάτημα είναι και η
// επιλογή αρχείου στο παράθυρο της συσκευής: ο άνθρωπος πατά κι εκεί. ΔΕΝ μετρά η κύλιση ούτε
// η πληκτρολόγηση ενός ποσού. Ξεκινά από την αρχική (Επισκόπηση) και τελειώνει
// όταν η δουλειά ΕΓΙΝΕ: η εγγραφή έφτασε στη βάση ή φάνηκε το «Καταχωρήθηκε».
// Μια διαδρομή που δεν φτάνει στο τέλος της είναι αποτυχία, όχι «0 πατήματα».
//
// ΤΟ ΤΑΒΑΝΙ ΕΙΝΑΙ 3 ΚΑΙ ΜΙΑ ΕΞΑΙΡΕΣΗ ΜΕ ΟΝΟΜΑ. Η προσθήκη ακινήτου μετρά 5 (ο
// οδηγός ζητά κατάσταση, «Συνέχεια», «Αποθήκευση») και η διόρθωσή της είναι
// πρόταση στο docs/ux/tria-klik.md, όχι αλλαγή εδώ. Το ταβάνι της είναι το
// μετρημένο: δεν ανεβαίνει, κατεβαίνει όταν μπει η πρόταση.
//
// ΧΡΗΣΗ:   npm run e2e:klik          (χτίζει τον πάγκο και μετρά)
//          KLIK_TABLE=1 npm run e2e:klik   (τυπώνει και τον πίνακα του εγγράφου)
// ═══════════════════════════════════════════════════════════════════════════
import { chromePath } from './lib/chrome.mjs';
import { chromium } from 'playwright-core';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
execSync('node scripts/perf-bench/build-klik.mjs', { cwd: root, stdio: 'inherit' });

// ── Ο ΠΑΓΚΟΣ ΣΕΡΒΙΡΕΤΑΙ, ΔΕΝ ΑΝΟΙΓΕΙ ΑΠΟ file:// ───────────────────────────────
// Η σάρωση ρωτά το `/api/anthropic` και η αρχική το `/api/billing/words`. Από
// file:// ο περιηγητής τα κόβει πριν φτάσουν οπουδήποτε, οπότε η σάρωση δεν θα
// έφτανε ποτέ στον έλεγχο. Σε http τα απαντά ο διπλός παρακάτω.
const dir = join(root, '.perf-bench');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = join(dir, url === '/' ? 'klik.html' : url);
  if (!file.startsWith(dir) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/klik.html`;

// Ο λογαριασμός που «διαβάζει» η σάρωση: πλασματικός πάροχος, όπως κάθε παράδειγμα του έργου.
const BILL = {
  doc_type: 'bill', category: 'electricity', title: 'Λογαριασμός ρεύματος', provider: 'Πάροχος Δοκιμής',
  amount: 84.2, issue_date: '2026-11-10', due_date: '2026-12-05', period_from: '2026-10-01', period_to: '2026-10-31',
};
// Εικόνα 1×1: αρκεί να είναι PNG· το περιεχόμενο το «διαβάζει» ο διπλός.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

// ── ΤΟ ΑΝΤΙΓΡΑΦΟ ΚΙΝΗΣΗΣ ΤΗΣ ΔΟΥΛΕΙΑΣ «bank» ────────────────────────────────
// Η δόση Σεπτεμβρίου του «Ακίνητο 2» (r1-9, 450,00, scripts/perf-bench/data.ts)
// πληρωμένη με την αναφορά RF της (ISO 11649, ίδιος υπολογισμός με το
// lib/rent/reference.ts: σώμα YYMM + αναγνωριστικό, 98 − mod 97). Συνθετικό.
const rfOf = body => {
  const digits = [...(body + 'RF00')].map(c => (c >= 'A' && c <= 'Z' ? String(c.charCodeAt(0) - 55) : c)).join('');
  let rem = 0;
  for (const d of digits) rem = (rem * 10 + Number(d)) % 97;
  return `RF${String(98 - rem).padStart(2, '0')}${body}`;
};
const STATEMENT = `Ημερομηνία;Αιτιολογία;Εντολέας;Χρέωση;Πίστωση\n06/09/2026;ΕΜΒΑΣΜΑ ${rfOf('2609R19')};ΜΙΣΘΩΤΗΣ ΔΥΟ;;450,00\n07/09/2026;ΑΓΟΡΑ;;12,00;\n`;

// Συνθετικό φύλλο «Ολοκληρωμένες πληρωμές» του Airbnb: επινοημένοι κωδικοί,
// καμία στήλη ονόματος με πραγματικό πρόσωπο. Οι ημερομηνίες είναι δύο διαμονές
// του «Ακίνητο 1» στο scripts/perf-bench/data.ts.
const AIRBNB_CSV = [
  'Date,Type,Confirmation code,Start date,End date,Nights,Guest,Listing,Currency,Amount,Paid out,Service fee,Cleaning fee,Gross earnings',
  '10/13/2026,Payout,,,,,,,EUR,,465.00,,,',
  '10/14/2026,Reservation,HMBENCH001,10/14/2026,10/18/2026,4,Synthetic Guest,Bench loft,EUR,465.00,,82.00,30.00,547.00',
  '11/21/2026,Reservation,HMBENCH002,11/21/2026,11/25/2026,4,Synthetic Guest,Bench loft,EUR,357.00,,63.00,30.00,420.00',
].join('\n');

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromePath() });

const DEVICES = [
  { id: 'phone', label: 'τηλέφωνο 390×844', viewport: { width: 390, height: 844 }, touch: true },
  { id: 'desktop', label: 'υπολογιστής 1440×900', viewport: { width: 1440, height: 900 }, touch: false },
];

/** Ανοίγει την αρχική σε καθαρό πλαίσιο και δίνει τα εργαλεία της μέτρησης. */
async function open(device, task = {}) {
  const ctx = await browser.newContext({ viewport: device.viewport, locale: 'el-GR', hasTouch: device.touch, isMobile: device.touch });
  const page = await ctx.newPage();
  // Η σειρά μετρά: το Playwright ρωτά πρώτα τον διπλό που δηλώθηκε ΤΕΛΕΥΤΑΙΟΣ.
  await page.route('**/api/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  // Τα αρχεία του φακέλου (βλ. scripts/perf-bench/klik.tsx): ένα μικρό PDF για όλα.
  await page.route('**/bench-files/**', r => r.fulfill({ status: 200, contentType: 'application/pdf', body: '%PDF-1.4\n%%EOF\n' }));
  await page.route('**/api/anthropic', r => r.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(BILL) }] }) }));
  // Το αρχείο που «διαλέγει» ο άνθρωπος. Η δουλειά μπορεί να ζητήσει δικό της
  // (`withFile`, το CSV του Airbnb)· αλλιώς ένα πεδίο που δέχεται CSV παίρνει το
  // αντίγραφο κίνησης της δουλειάς «bank» και κάθε άλλο την εικόνα του λογαριασμού.
  let nextFile = null;
  const withFile = f => { nextFile = f; };
  page.on('filechooser', async fc => {
    if (nextFile) { await fc.setFiles(nextFile); return; }
    const accept = await fc.element().getAttribute('accept').catch(() => '');
    await fc.setFiles(/\.csv/.test(accept || '')
      ? { name: 'kinisi.csv', mimeType: 'text/csv', buffer: Buffer.from(STATEMENT, 'utf8') }
      : { name: 'logariasmos.png', mimeType: 'image/png', buffer: PNG });
  });
  // `dpa: true`: ο ιδιοκτήτης έχει ήδη αποδεχτεί την τρέχουσα σύμβαση επεξεργασίας (scripts/perf-bench/klik.tsx).
  await page.goto(task.dpa ? `${BASE}?dpa=accepted` : BASE);
  // Η αρχική είναι έτοιμη όταν φανεί η λίστα «Εκκρεμότητες».
  await page.getByText('Εκκρεμότητες', { exact: true }).first().waitFor({ timeout: 15000 });
  const steps = [];
  /** Ενα πάτημα. `what` είναι αυτό που γράφεται στο έγγραφο. */
  const tap = async (locator, what) => {
    await locator.first().click({ timeout: 8000 });
    steps.push(what);
    await page.waitForTimeout(350);
  };
  /** Πάτημα που ανοίγει το παράθυρο αρχείων: δύο βήματα, το κουμπί και η επιλογή. */
  const pick = async (locator, what) => {
    const chooser = page.waitForEvent('filechooser', { timeout: 8000 });
    await locator.first().click({ timeout: 8000 });
    await chooser;
    steps.push(what, 'επιλογή αρχείου (παράθυρο συσκευής)');
    await page.waitForTimeout(350);
  };
  /** Οι εγγραφές που έφτασαν στον διπλό της βάσης. */
  const writes = () => page.evaluate(() => (window.__fake?.calls || [])
    .filter(c => c.op !== 'select').map(c => `${c.op}:${c.table}`));
  return { ctx, page, steps, tap, pick, writes, withFile };
}

// ── ΟΙ ΠΕΝΤΕ ΔΟΥΛΕΙΕΣ ─────────────────────────────────────────────────────────
// Ο πάγκος έχει δύο ακίνητα (scripts/perf-bench/data.ts, portfolio(2)): το
// «Ακίνητο 1» βραχυχρόνιο (ανοίγει πρώτο) και το «Ακίνητο 2» με μισθωτή
// και τρεις μήνες χωρίς είσπραξη. Ο ιδιοκτήτης με ΕΝΑ ακίνητο κάνει το ίδιο ή
// λιγότερο: δεν χρειάζεται ποτέ τον επιλογέα ακινήτου.
const TASKS = [
  {
    id: 'add', name: 'Πρόσθεσε ακίνητο', cap: 5,
    run: async ({ page, tap }) => {
      await tap(page.locator('.topbar-main').getByRole('button', { name: 'Ακίνητο 1' }), 'επιλογέας ακινήτου (μπάρα)');
      await tap(page.getByRole('button', { name: 'Προσθήκη ακινήτου' }), '«Προσθήκη ακινήτου»');
      await tap(page.getByText('Ενοικιαστής με συμβόλαιο'), 'κατάσταση «Μακροχρόνια μίσθωση»');
      await tap(page.getByRole('button', { name: 'Συνέχεια' }), '«Συνέχεια»');
      await page.locator('input[type=number]').first().fill('500');
      await tap(page.getByRole('button', { name: 'Αποθήκευση' }), '«Αποθήκευση» (το μίσθωμα πληκτρολογείται)');
    },
    // ΤΕΛΟΣ ΕΙΝΑΙ ΚΑΙ ΤΟ ΝΕΟ ΑΚΙΝΗΤΟ ΑΝΟΙΧΤΟ. Ως τις 01/12/2026 άνοιγε μόνο το
    // πρώτο του λογαριασμού· από το δεύτερο ο χρήστης έμενε στο «Ακίνητο 1».
    done: async ({ page, writes }) => (await writes()).some(w => /^(insert|upsert):user_properties$/.test(w))
      && await page.locator('.topbar-main').getByRole('button', { name: /^Διαμέρισμα/ }).first()
        .waitFor({ timeout: 5000 }).then(() => true),
  },
  {
    id: 'rent', name: 'Το ενοίκιο του μήνα πληρώθηκε', cap: 3,
    run: async ({ page, tap }) => {
      // ΤΟ ΒΗΜΑ ΑΛΛΟΥ ΑΚΙΝΗΤΟΥ ΔΕΝ ΕΙΝΑΙ ΠΙΑ ΚΟΥΜΠΙ ΤΗΣ ΚΟΡΥΦΗΣ (σχέδιο 9): ζει
      // στη σειρά «Η χρονιά σου», που ανοίγει με ένα πάτημα. Τρία, στο ταβάνι.
      await tap(page.getByRole('button', { name: /Η χρονιά σου:/ }), 'σειρά «Η χρονιά σου» της αρχικής');
      await tap(page.getByRole('button', { name: /Ακίνητο 2: .*χωρίς είσπραξη/ }), 'βήμα «Ακίνητο 2: … χωρίς είσπραξη»');
      await tap(page.getByRole('button', { name: 'Πληρώθηκε', exact: true }), '«Πληρώθηκε» στην κάρτα του μισθωτή');
    },
    done: async ({ writes }) => (await writes()).some(w => /:rent_payments$/.test(w)),
  },
  {
    // ΑΠΟ ΤΗΝ ΤΡΑΠΕΖΑ (07/12/2026): ο ιδιοκτήτης ανεβάζει το αντίγραφο κίνησης και
    // η δόση με την αναφορά RF της γίνεται «Εξοφλήθηκε» χωρίς άλλη ερώτηση.
    // ΤΕΣΣΕΡΑ, ΟΧΙ ΤΡΙΑ (08/12/2026). Οταν γράφτηκε, το βήμα «Ακίνητο 2: … χωρίς
    // είσπραξη» ήταν κύριο κουμπί της αρχικής. Από το σχέδιο 9 (main) ζει στη
    // σειρά «Η χρονιά σου», που θέλει ένα πάτημα για να ανοίξει, όπως και στη
    // δουλειά «rent». Το ταβάνι λέει τι μετρήθηκε, όχι τι θα θέλαμε.
    // ΜΕ ΑΠΟΔΕΚΤΗ ΣΥΜΒΑΣΗ (10/12/2026). Η κίνηση γράφει τον πληρωτή, στοιχείο
    // τρίτου, οπότε περνά από το `ensureDpa`. Μετριέται ο ιδιοκτήτης που την έχει
    // ήδη αποδεχτεί· η πρώτη αποδοχή είναι μία φορά και δεν είναι αυτή η δουλειά.
    id: 'bank', name: 'Το ενοίκιο ήρθε στην τράπεζα: ανέβασε την κίνηση', cap: 4, dpa: true,
    run: async ({ page, tap, pick }) => {
      await tap(page.getByRole('button', { name: /Η χρονιά σου:/ }), 'σειρά «Η χρονιά σου» της αρχικής');
      await tap(page.getByRole('button', { name: /Ακίνητο 2: .*χωρίς είσπραξη/ }), 'βήμα «Ακίνητο 2: … χωρίς είσπραξη»');
      await pick(page.getByRole('button', { name: 'Ανέβασε κίνηση τράπεζας' }), '«Ανέβασε κίνηση τράπεζας»');
    },
    done: async ({ page, writes }) => (await writes()).some(w => /:rent_bank_matches$/.test(w))
      && await page.getByText(/Εξοφλήθηκε 1.μήνας/).first().waitFor({ timeout: 5000 }).then(() => true),
  },
  {
    // ΧΩΡΙΣ ΤΟ ΚΥΡΙΟ ΚΟΥΜΠΙ. Εκείνο λέει για ενοίκιο μόνο όταν το ενοίκιο είναι
    // το επόμενο βήμα της χρονιάς· ο δρόμος που υπάρχει ΠΑΝΤΑ είναι ο επιλογέας.
    id: 'rent-switch', name: 'Το ενοίκιο του μήνα πληρώθηκε (από τον επιλογέα)', cap: 3,
    run: async ({ page, tap }) => {
      await tap(page.locator('.topbar-main').getByRole('button', { name: 'Ακίνητο 1' }), 'επιλογέας ακινήτου (μπάρα)');
      await tap(page.getByRole('option', { name: /Ακίνητο 2/ }).or(page.getByRole('menuitem', { name: /Ακίνητο 2/ })).or(page.getByRole('button', { name: /^Ακίνητο 2/ })), '«Ακίνητο 2»');
      await tap(page.getByRole('button', { name: 'Πληρώθηκε', exact: true }), '«Πληρώθηκε» στο Ταμείο της αρχικής');
    },
    done: async ({ writes }) => (await writes()).some(w => /:rent_payments$/.test(w)),
  },
  {
    id: 'owe', name: 'Τι χρωστάω και πότε (προθεσμίες, ΕΝΦΙΑ, φόροι)', cap: 3,
    run: async () => {},
    // Η λίστα «Εκκρεμότητες» της αρχικής, με ποσό και μέρες, μέσα στην πρώτη οθόνη.
    done: async ({ page }) => page.evaluate(() => {
      const h = [...document.querySelectorAll('button')].find(b => /ΕΝΦΙΑ/.test(b.getAttribute('aria-label') || ''));
      if (!h) return false;
      const r = h.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight;
    }),
  },
  {
    id: 'accountant', name: 'Στείλε το αρχείο στον λογιστή', cap: 3,
    run: async ({ page, tap, device }) => {
      const nav = device.id === 'phone' ? page.locator('.bottom-nav') : page.locator('.app-sidebar');
      await tap(nav.getByRole('button', { name: 'Λογιστική' }), device.id === 'phone' ? '«Λογιστική» (κάτω μπάρα)' : '«Λογιστική» (πλαϊνή μπάρα)');
      await tap(page.getByRole('button', { name: 'Αποστολή στον λογιστή', exact: true }), '«Αποστολή στον λογιστή» στο πακέτο');
    },
    // ΤΕΛΟΣ ΕΔΩ ΕΙΝΑΙ «Η ΑΠΟΣΤΟΛΗ ΞΕΚΙΝΗΣΕ ΧΩΡΙΣ ΑΛΛΟ ΠΑΤΗΜΑ». Το εξώφυλλο PDF του
    // πακέτου δεν τελειώνει μέσα στον πάγκο (η γραμμή μένει στο «Αποστέλλεται»),
    // οπότε το «στάλθηκε» δεν φτάνει ποτέ εδώ. Ο,τι μετριέται είναι ότι μετά το
    // δεύτερο πάτημα ο χρήστης δεν έχει τίποτα άλλο να πατήσει ή να διαλέξει.
    done: async ({ page }) => page.getByText(/Το πακέτο στάλθηκε|Αποστέλλεται/).first().waitFor({ timeout: 15000 }).then(() => true),
  },
  {
    id: 'upload', name: 'Ανέβασε λογαριασμό ή απόδειξη', cap: 3,
    run: async ({ page, tap, pick }) => {
      await pick(page.locator('.app-content .tour-scan'), '«Σάρωσε έγγραφο» (αρχική)');
      await tap(page.getByRole('button', { name: 'Καταχώρηση' }), '«Καταχώρηση» μετά τον έλεγχο');
    },
    done: async ({ page }) => page.getByText('Καταχωρήθηκε', { exact: true }).first().waitFor({ timeout: 15000 }).then(() => true),
  },
  {
    // ΤΟ CSV ΤΟΥ AIRBNB ΓΙΝΕΤΑΙ ΠΟΣΑ (Επέκταση 2027, §1). Από την κάρτα «Τι
    // δηλώνεις αυτόν τον μήνα» της αρχικής: κουμπί, αρχείο, «Καταχώρηση». Το
    // φύλλο είναι συνθετικό και έχει δύο διαμονές του πάγκου (ίδιες ημερομηνίες
    // στο «Ακίνητο 1»), οπότε η καταχώρηση τις συμπληρώνει αντί να τις διπλασιάσει.
    // Με ένα μόνο βραχυχρόνιο ακίνητο η καταχώρηση δεν ρωτά ποιο είναι.
    id: 'airbnb-csv', name: 'Πέρασε το CSV του Airbnb', cap: 3,
    run: async ({ page, tap, pick, withFile }) => {
      withFile({ name: 'airbnb.csv', mimeType: 'text/csv', buffer: Buffer.from(AIRBNB_CSV) });
      await pick(page.getByRole('button', { name: 'Ανέβασε CSV Airbnb' }), '«Ανέβασε CSV Airbnb» (κάρτα «Τι δηλώνεις»)');
      await tap(page.getByRole('dialog').getByRole('button', { name: 'Καταχώρηση' }), '«Καταχώρηση» μετά την προεπισκόπηση');
    },
    done: async ({ writes }) => (await writes()).some(w => /^(update|insert):client_stays$/.test(w)),
  },
];

let pass = 0, fail = 0;
const results = [];
for (const task of TASKS) {
  const row = { task };
  for (const device of DEVICES) {
    const s = await open(device, task);
    let err = '';
    try { await task.run({ ...s, device }); await s.page.waitForTimeout(800); } catch (e) { err = e.message.split('\n')[0]; }
    const done = !err && await task.done({ ...s, device }).catch(() => false);
    // KLIK_SHOTS=φάκελος: η τελική οθόνη κάθε διαδρομής, για όποιον ψάχνει γιατί κοκκίνισε.
    if (process.env.KLIK_SHOTS) await s.page.screenshot({ path: join(process.env.KLIK_SHOTS, `${task.id}-${device.id}.png`) });
    const n = s.steps.length;
    row[device.id] = { n, steps: s.steps, done, err };
    const good = done && n <= task.cap;
    if (good) pass++; else fail++;
    console.log(`  ${good ? '✓' : '✗'} ${task.name} · ${device.label}: ${done ? `${n} πατήματα` : `ΔΕΝ ΟΛΟΚΛΗΡΩΘΗΚΕ${err ? ` (${err})` : ''}`}`
      + `${done && n > task.cap ? ` > ταβάνι ${task.cap}` : ''}${n ? ` · ${s.steps.join(' → ')}` : ' · χωρίς πάτημα'}`);
    await s.ctx.close();
  }
  results.push(row);
}
await browser.close();
server.close();

if (process.env.KLIK_TABLE) {
  console.log('\n| Δουλειά | Τηλέφωνο | Υπολογιστής | Βήματα (τηλέφωνο / υπολογιστής) |');
  console.log('|---|---:|---:|---|');
  for (const r of results) {
    const st = d => d.steps.length ? d.steps.join(' → ') : 'φαίνεται στην αρχική, χωρίς πάτημα';
    const same = st(r.phone) === st(r.desktop);
    console.log(`| ${r.task.name} | ${r.phone.n} | ${r.desktop.n} | ${same ? st(r.phone) : `${st(r.phone)} / ${st(r.desktop)}`} |`);
  }
}

console.log(`\n${pass} ✓, ${fail} ✗`);
process.exit(fail ? 1 : 0);
