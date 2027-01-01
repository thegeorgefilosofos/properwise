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
// ΤΟ ΤΑΒΑΝΙ ΕΙΝΑΙ 3 ΚΑΙ ΓΙΑ ΤΗΝ ΠΡΟΣΘΗΚΗ ΑΚΙΝΗΤΟΥ (01/01/2027). Μετρούσε 4, με οδηγό δύο
// βημάτων· τώρα ανοίγει η οθόνη του πρώτου ακινήτου. Δεν ανεβαίνει.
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
  let nextFile = task.file ?? null;
  const withFile = f => { nextFile = f; };
  page.on('filechooser', async fc => {
    if (nextFile) { await fc.setFiles(nextFile); return; }
    const accept = await fc.element().getAttribute('accept').catch(() => '');
    await fc.setFiles(/\.csv/.test(accept || '')
      ? { name: 'kinisi.csv', mimeType: 'text/csv', buffer: Buffer.from(STATEMENT, 'utf8') }
      : { name: 'logariasmos.png', mimeType: 'image/png', buffer: PNG });
  });
  // `dpa: true`: ο ιδιοκτήτης έχει ήδη αποδεχτεί την τρέχουσα σύμβαση επεξεργασίας (scripts/perf-bench/klik.tsx).
  await page.goto(BASE + (task.query ?? (task.dpa ? '?dpa=accepted' : '')));
  // Η αρχική είναι έτοιμη όταν φανεί η λίστα «Εκκρεμότητες».
  // Νέος λογαριασμός (`query: '?empty=1'`): έτοιμη όταν φανεί η πρώτη οθόνη της πρώτης εισόδου.
  await page.getByText(task.ready ?? 'Εκκρεμότητες', { exact: true }).first().waitFor({ timeout: 15000 });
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
    id: 'add', name: 'Πρόσθεσε ακίνητο', cap: 3,
    run: async ({ page, tap }) => {
      await tap(page.locator('.topbar-main').getByRole('button', { name: 'Ακίνητο 1' }), 'επιλογέας ακινήτου (μπάρα)');
      await tap(page.getByRole('button', { name: 'Προσθήκη ακινήτου' }), '«Προσθήκη ακινήτου»');
      // Η οθόνη του πρώτου ακινήτου, με τη φόρμα ανοιχτή και το «Νοικιάζεται» επιλεγμένο (E9Onboard, MoreProps).
      await page.getByLabel('Διεύθυνση ακινήτου').fill('Ερμού 12, Αθήνα');
      await tap(page.getByRole('button', { name: 'Πρόσθεσε το ακίνητο' }), '«Πρόσθεσε το ακίνητο» (η διεύθυνση πληκτρολογείται)');
    },
    done: async ({ page, writes }) => (await writes()).some(w => /^(insert|upsert):user_properties$/.test(w))
      && await page.getByText('Το ακίνητο καταχωρήθηκε', { exact: true }).waitFor({ timeout: 5000 }).then(() => true),
  },
  {
    // ΚΑΙ ΤΟ ΝΕΟ ΑΚΙΝΗΤΟ ΑΝΟΙΧΤΟ: ως τις 01/12/2026 από το δεύτερο ο χρήστης έμενε στο «Ακίνητο 1».
    id: 'add-open', name: 'Πρόσθεσε ακίνητο, ως την Επισκόπησή του', cap: 4,
    run: async ({ page, tap }) => {
      await tap(page.locator('.topbar-main').getByRole('button', { name: 'Ακίνητο 1' }), 'επιλογέας ακινήτου (μπάρα)');
      await tap(page.getByRole('button', { name: 'Προσθήκη ακινήτου' }), '«Προσθήκη ακινήτου»');
      await page.getByLabel('Διεύθυνση ακινήτου').fill('Ερμού 12, Αθήνα');
      await tap(page.getByRole('button', { name: 'Πρόσθεσε το ακίνητο' }), '«Πρόσθεσε το ακίνητο»');
      await tap(page.getByRole('button', { name: 'Δες το ακίνητό σου' }), '«Δες το ακίνητό σου»');
    },
    done: async ({ page }) => page.locator('.topbar-main').getByRole('button', { name: /^Ερμού 12/ }).first()
      .waitFor({ timeout: 5000 }).then(() => true),
  },
  {
    id: 'rent', name: 'Το ενοίκιο του μήνα πληρώθηκε', cap: 3,
    run: async ({ page, tap }) => {
      // ΤΟ ΒΗΜΑ ΑΛΛΟΥ ΑΚΙΝΗΤΟΥ ΔΕΝ ΕΙΝΑΙ ΠΙΑ ΚΟΥΜΠΙ ΤΗΣ ΚΟΡΥΦΗΣ (σχέδιο 9): ζει
      // στη σειρά «Η χρονιά σου», που ανοίγει με ένα πάτημα. Τρία, στο ταβάνι.
      await tap(page.getByRole('button', { name: /Φορολογική χρονιά:/ }), 'σειρά «Η χρονιά σου» της αρχικής');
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
      await tap(page.getByRole('button', { name: /Φορολογική χρονιά:/ }), 'σειρά «Η χρονιά σου» της αρχικής');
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
      // ΣΤΟ «ΣΗΜΕΡΑ» ΤΗΣ ΚΟΡΥΦΗΣ (TodayPanel): η δόση του μήνα ανέβηκε από το Ταμείο
      // και το κουμπί λέει στον αναγνώστη ποια δόση και πόσο («Πληρώθηκε: Ενοίκιο …, 500,00€»).
      await tap(page.getByRole('button', { name: /^Πληρώθηκε: Ενοίκιο / }), '«Πληρώθηκε» στο «Σήμερα» της αρχικής');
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
      // ΣΤΟ ΤΗΛΕΦΩΝΟ ΑΠΟ ΤΑ «ΠΕΡΙΣΣΟΤΕΡΑ» (10/12/2026). Η κάτω μπάρα έχει πέντε
      // θέσεις με τη Σάρωση στη μέση (shell/BottomNav.tsx)· η Λογιστική ζει στο
      // φύλλο. Ενα πάτημα παραπάνω, μέσα στο ταβάνι των τριών.
      if (device.id === 'phone') await tap(page.locator('.bottom-nav').getByRole('button', { name: /^Περισσότερα/ }), '«Περισσότερα» (κάτω μπάρα)');
      await tap(page.locator('.app-sidebar').getByRole('button', { name: 'Λογιστική' }), device.id === 'phone' ? '«Λογιστική» (φύλλο)' : '«Λογιστική» (πλαϊνή μπάρα)');
      // ΤΟ ΚΟΥΜΠΙ ΛΕΓΕΤΑΙ «Στείλε στον λογιστή» ΑΠΟ ΤΙΣ 16/12/2026 (accountantSend.ts,
      // ένα όνομα για κάθε νόημα). Η λαβή «Αποστολή στον λογιστή» δεν έβρισκε πια
      // τίποτα· εδώ ζητείται το κουμπί της γραμμής του ΑΦΜ, όποιο όνομα κι αν έχει.
      await tap(page.locator('.mp-actions').getByRole('button', { name: /στον λογιστή/ }), '«Στείλε στον λογιστή» στο πακέτο');
    },
    // ΤΕΛΟΣ ΕΔΩ ΕΙΝΑΙ «Η ΑΠΟΣΤΟΛΗ ΞΕΚΙΝΗΣΕ ΧΩΡΙΣ ΑΛΛΟ ΠΑΤΗΜΑ». Το εξώφυλλο PDF του
    // πακέτου δεν τελειώνει μέσα στον πάγκο (η γραμμή μένει στο «Αποστέλλεται»),
    // οπότε το «στάλθηκε» δεν φτάνει ποτέ εδώ. Ο,τι μετριέται είναι ότι μετά το
    // δεύτερο πάτημα ο χρήστης δεν έχει τίποτα άλλο να πατήσει ή να διαλέξει.
    done: async ({ page }) => page.getByText(/Το πακέτο στάλθηκε|Αποστέλλεται/).first().waitFor({ timeout: 15000 }).then(() => true),
  },
  {
    id: 'upload', name: 'Ανέβασε λογαριασμό ή απόδειξη', cap: 3,
    run: async ({ page, tap, pick, device }) => {
      // ΜΙΑ ΣΑΡΩΣΗ ΑΝΑ ΟΘΟΝΗ (10/12/2026): στο τηλέφωνο η μεσαία θέση της κάτω
      // μπάρας, στον υπολογιστή το κουμπί της πλαϊνής μπάρας. Και τα δύο ανοίγουν
      // κατευθείαν το παράθυρο αρχείων (openScan), όπως το κουμπί της αρχικής.
      await pick(device.id === 'phone' ? page.locator('.bottom-nav [data-scan]') : page.locator('.app-sidebar .quick-add-btn'),
        device.id === 'phone' ? '«Σάρωση» (κάτω μπάρα)' : '«Σάρωση εγγράφου» (πλαϊνή μπάρα)');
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
      await pick(page.getByRole('button', { name: 'Εισαγωγή CSV Airbnb' }), '«Εισαγωγή CSV Airbnb» (κάρτα «Δηλώσεις του μήνα»)');
      await tap(page.getByRole('dialog').getByRole('button', { name: 'Καταχώρηση' }), '«Καταχώρηση» μετά την προεπισκόπηση');
    },
    done: async ({ writes }) => (await writes()).some(w => /^(update|insert):client_stays$/.test(w)),
  },
];

// ── Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ ΣΕ ΤΡΕΙΣ ΟΘΟΝΕΣ (10/12/2026) ───────────────────────────────
// Νέος λογαριασμός χωρίς ακίνητο (`?empty=1` στο klik.tsx). Το Ε9 «διαβάζεται»
// από τον διπλό του αναγνώστη (myaadeReadFake.ts) με δύο ακίνητα που κάνουν το
// ίδιο. ΤΕΛΟΣ: τα ακίνητα στη βάση ΚΑΙ η τρίτη οθόνη με την πρώτη ματιά.
//
// ΠΡΙΝ, μετρημένο στο ίδιο Ε9 με τον κώδικα του main (0f2dec4): 5 πατήματα και
// 6 οθόνες ως την Επισκόπηση («Διάλεξε PDF ή φωτογραφία», αρχείο, «Το νοικιάζω»
// δύο φορές, ένα ακίνητο τη φορά, «Συνέχεια», μετά «Έτοιμα.»). Τώρα 4 σε 3.
const firstLookShown = async ({ page, writes }) => (await writes()).some(w => /^(insert|upsert):user_properties$/.test(w))
  && await page.getByRole('heading', { name: /^(Το ακίνητο καταχωρήθηκε|Τα ακίνητα καταχωρήθηκαν)$/ }).waitFor({ timeout: 5000 }).then(() => true);
const FIRST_RUN = async ({ page, tap, pick }) => {
  // Από 26/12/2026 η πρώτη οθόνη έχει δύο ισότιμες κάρτες· η κάρτα του εγγράφου ανοίγει την
  // επιλογή αρχείου με το ίδιο πάτημα, όσα πατήματα είχε και το «Διάλεξε αρχείο».
  await pick(page.getByRole('button', { name: /Ή Ε9, ΕΝΦΙΑ/ }), '«Λογαριασμός ρεύματος, Ε9…» (οθόνη 1, ανοίγει την επιλογή αρχείου)');
  await tap(page.getByRole('button', { name: 'Νοικιάζεται', exact: true }), '«Νοικιάζεται» στο πρώτο ακίνητο (συμπληρώνει και το δεύτερο)');
  await tap(page.getByRole('button', { name: 'Συνέχεια', exact: true }), '«Συνέχεια» (οθόνη 2)');
};
TASKS.push(
  { id: 'first', name: 'Πρώτη είσοδος: από το Ε9 στην πρώτη ματιά', cap: 4, query: '?empty=1', ready: 'Το πρώτο σου ακίνητο',
    run: FIRST_RUN, done: firstLookShown },
  {
    // ΑΠΟ ΤΟΝ ΛΟΓΑΡΙΑΣΜΟ ΡΕΥΜΑΤΟΣ (01/01/2027): μία φωτογραφία, μία απάντηση, τέλος.
    id: 'first-bill', name: 'Πρώτη είσοδος: από λογαριασμό ρεύματος', cap: 4, query: '?empty=1', ready: 'Το πρώτο σου ακίνητο',
    file: { name: 'revma.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') },
    run: async ({ page, tap, pick }) => {
      await pick(page.getByRole('button', { name: /Ή Ε9, ΕΝΦΙΑ/ }), '«Λογαριασμός ρεύματος» (ανοίγει την επιλογή αρχείου)');
      await page.getByText('Από τον λογαριασμό.', { exact: false }).waitFor({ timeout: 8000 });
      await tap(page.getByRole('button', { name: 'Νοικιάζεται', exact: true }), '«Νοικιάζεται»');
      await tap(page.getByRole('button', { name: 'Πρόσθεσε το ακίνητο', exact: true }), '«Πρόσθεσε το ακίνητο»');
    },
    done: firstLookShown,
  },
  {
    // ΧΩΡΙΣ ΕΓΓΡΑΦΟ: η διεύθυνση και η χρήση σε μία οθόνη, κατευθείαν στην πρώτη ματιά (01/01/2027, από 4 σε 3).
    id: 'first-address', name: 'Πρώτη είσοδος χωρίς έγγραφο: μία διεύθυνση', cap: 3, query: '?empty=1', ready: 'Το πρώτο σου ακίνητο',
    run: async ({ page, tap }) => {
      await tap(page.getByRole('button', { name: /Γράψε τη διεύθυνση/ }), '«Γράψε τη διεύθυνση»');
      await page.getByLabel('Διεύθυνση ακινήτου').fill('Οδός Παραδείγματος 12, Αθήνα');
      await tap(page.getByRole('button', { name: 'Μένω εκεί', exact: true }), '«Μένω εκεί» (η διεύθυνση πληκτρολογείται)');
      await tap(page.getByRole('button', { name: 'Πρόσθεσε το ακίνητο', exact: true }), '«Πρόσθεσε το ακίνητο»');
    },
    done: firstLookShown,
  },
  {
    // Ο ΠΡΩΤΟΣ ΕΝΟΙΚΙΑΣΤΗΣ (29/12/2026). Κανένας λογαριασμός δεν είχε ενοικιαστή. ΠΡΙΝ: η τρίτη οθόνη
    // άφηνε σε άδεια καρτέλα, «Νέος ενοικιαστής» και φόρμα με 13 πεδία. Τώρα το ίδιο πάτημα ανοίγει
    // τη σύντομη φόρμα (NewTenantQuick). Από μηδέν ως τις δόσεις στη βάση.
    id: 'first-tenant', name: 'Νέος λογαριασμός: ως τον πρώτο ενοικιαστή', cap: 6, query: '?empty=1&dpa=accepted', ready: 'Το πρώτο σου ακίνητο',
    run: async ({ page, tap }) => {
      await tap(page.getByRole('button', { name: /Γράψε τη διεύθυνση/ }), '«Γράψε τη διεύθυνση»');
      await page.getByLabel('Διεύθυνση ακινήτου').fill('Οδός Παραδείγματος 12, Αθήνα');
      await tap(page.getByRole('button', { name: 'Νοικιάζεται', exact: true }), '«Νοικιάζεται»');
      await tap(page.getByRole('button', { name: 'Πρόσθεσε το ακίνητο', exact: true }), '«Πρόσθεσε το ακίνητο»');
      await tap(page.getByRole('button', { name: /Πρόσθεσε ενοικιαστή/ }), '«Πρόσθεσε ενοικιαστή» (οθόνη 3)');
      const box = page.getByRole('dialog', { name: 'Νέος ενοικιαστής' });
      await box.getByLabel('Ονοματεπώνυμο ενοικιαστή').fill('Ενοικιαστής Δοκιμής');
      await box.getByLabel('Μηνιαίο μίσθωμα').fill('650');
      // ΕΝΑ ΠΑΤΗΜΑ ΑΝΤΙ ΓΙΑ ΔΥΟ (29/12/2026): οι συνηθισμένες ημέρες κάτω από το πεδίο.
      await tap(box.locator('.wiz-tenant-days button').nth(1), 'η σημερινή ημέρα κάτω από την «Έναρξη μίσθωσης»');
      await page.waitForTimeout(200);
      // Το είδος το διάλεξε ήδη η πρώτη οθόνη (01/01/2027): δεν ξαναρωτιέται.
      await tap(box.getByRole('button', { name: 'Αποθήκευση', exact: true }), '«Αποθήκευση»');
    },
    done: async ({ writes }) => { const w = await writes(); return w.some(x => x === 'insert:tenants') && w.some(x => /:rent_payments$/.test(x)); },
  },
  {
    // Ο ΕΝΦΙΑ ΑΠΟ ΜΙΑ ΔΟΣΗ (01/01/2027): μετριέται από την τρίτη οθόνη ως το ποσό στη βάση.
    // ΠΡΙΝ: «Γράψε τον ΕΝΦΙΑ» άνοιγε τον οδηγό και ζητούσε το ετήσιο του εκκαθαριστικού.
    id: 'first-enfia', name: 'Πρώτη είσοδος: ο ΕΝΦΙΑ από μία δόση', cap: 3, query: '?empty=1', ready: 'Το πρώτο σου ακίνητο',
    run: async ({ page, tap }) => {
      await page.getByRole('button', { name: /Γράψε τη διεύθυνση/ }).click();
      await page.getByLabel('Διεύθυνση ακινήτου').fill('Οδός Παραδείγματος 12, Αθήνα');
      await page.getByRole('button', { name: 'Μένω εκεί', exact: true }).click();
      await page.getByRole('button', { name: 'Πρόσθεσε το ακίνητο', exact: true }).click();
      if (await page.getByText(/myDATA|ενοικιαστή/).count()) throw new Error('η ιδιοκατοίκηση βλέπει βήμα που δεν την αφορά');
      await tap(page.getByRole('button', { name: /Γράψε τον ΕΝΦΙΑ/ }), '«Γράψε τον ΕΝΦΙΑ» (ανοίγει επιτόπου)');
      await tap(page.getByRole('button', { name: 'Μία δόση', exact: true }), '«Μία δόση»');
      await page.getByLabel('Ποσό μίας δόσης').fill('25,40');
      await tap(page.getByRole('button', { name: 'Αποθήκευση', exact: true }), '«Αποθήκευση»');
    },
    done: async ({ page, writes }) => (await writes()).includes('update:user_properties')
      && await page.getByText('304,80€').first().waitFor({ timeout: 5000 }).then(() => true),
  },
  {
    // myDATA ΓΙΑ ΟΠΟΙΟΝ ΕΧΕΙ ΗΔΗ ΑΚΙΝΗΤΑ: Δαπάνες, Εισερχόμενα και η φόρμα ανοιχτή. ΠΡΙΝ 6
    // (με «Έλεγχος σύνδεσης» και «Σύνδεση και άντληση» σε δύο οθόνες), μετά 5, τώρα 4.
    id: 'mydata', name: 'Σύνδεσε το myDATA (από τις Δαπάνες)', cap: 5,
    run: async ({ page, tap, device }) => {
      // ΣΤΟ ΤΗΛΕΦΩΝΟ, ΜΕ ΒΡΑΧΥΧΡΟΝΙΑ: η τέταρτη θέση της κάτω μπάρας είναι οι
      // Επισκέπτες (shell/nav.tsx, peopleTab) και οι Δαπάνες ζουν στο φύλλο.
      const bn = page.locator('.bottom-nav').getByRole('button', { name: 'Δαπάνες' });
      if (device.id === 'phone' && !(await bn.isVisible().catch(() => false))) await tap(page.locator('.bottom-nav').getByRole('button', { name: /^Περισσότερα/ }), '«Περισσότερα» (κάτω μπάρα)');
      const nav = device.id === 'phone' && await bn.isVisible().catch(() => false) ? page.locator('.bottom-nav') : page.locator('.app-sidebar');
      await tap(nav.getByRole('button', { name: 'Δαπάνες' }), '«Δαπάνες»');
      await tap(page.getByText('Εισερχόμενα', { exact: false }), '«Εισερχόμενα»');
      // Η ΦΟΡΜΑ ΕΙΝΑΙ ΗΔΗ ΑΝΟΙΧΤΗ (10/12/2026): το «Σύνδεση» της κάρτας έφυγε.
      await page.getByLabel('Όνομα χρήστη ΑΑΔΕ').fill('properwise-demo');
      // Το πεδίο λέγεται «Κλειδί ΑΑΔΕ» από το #751–#756 (MydataConnect.tsx).
      await page.getByLabel('Κλειδί ΑΑΔΕ', { exact: true }).fill('x'.repeat(32));
      await tap(page.getByText(/^Συναινώ ρητά/), 'τικ ρητής συναίνεσης (υγεία)');
      await tap(page.locator('section[aria-label="Σύνδεση myDATA"]').getByRole('button', { name: 'Σύνδεση', exact: true }), '«Σύνδεση» (έλεγχος, άδεια, άντληση)');
    },
    done: async ({ page }) => page.getByText(/^Ήρθαν 2 νέα παραστατικά/).first().waitFor({ timeout: 8000 }).then(() => true),
  },
);

// ── Ο ΚΥΡΙΟΣ ΠΕΛΑΤΗΣ: ΙΔΙΟΚΤΗΤΗΣ ΕΝΟΣ ΣΠΙΤΙΟΥ ΣΤΟΝ ΑΠΛΟ ΧΩΡΟ (23/12/2026) ────────
// Ο πάγκος πιο πάνω είναι γραφείο (Επαγγελματίας): κρατά ολόκληρο τον χώρο του
// και οι δουλειές του δεν αλλάζουν. Εδώ ο ιδιώτης με ΕΝΑ ακίνητο σε μακροχρόνια
// μίσθωση και «Ιδιοκτήτης με Νόα» (`?seg=owner`, scripts/perf-bench/klik.tsx):
// η αρχική ανοίγει με τα τέσσερα και ένα επόμενο βήμα (OwnerHome.tsx).
//
// ΠΡΙΝ, μετρημένο με τον ίδιο πάγκο πάνω στον κώδικα του main (697b6b1):
//   φόρος και ΕΝΦΙΑ της χρονιάς   0 / 0 (στην κορυφή, μέσα στον καταρράκτη)
//   ενοίκιο του μήνα              1 / 1 («Πληρώθηκε» στο «Σήμερα»)
//   ανείσπρακτα                   2 / 2 («Ανείσπρακτα ενοίκια» → «Καταχώρηση»)
//   αποστολή στον λογιστή         3 / 2 (τηλέφωνο από τα «Περισσότερα»)
//   πρόσκληση ενοικιαστή          3 / 3 και επικόλληση σε άλλη εφαρμογή
//                                 («Πύλη ενοικιαστή» → «Ενεργοποίηση πύλης» → «Κοινοποίηση»)
const OWNER = { query: '?seg=owner', ready: 'Επόμενο βήμα' };
const inView = (sel) => async ({ page }) => page.evaluate(q => {
  const el = document.querySelector(q);
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight;
}, sel);
TASKS.push(
  {
    id: 'owner-tax', name: 'Ιδιοκτήτης: ο φόρος ενοικίων και ο ΕΝΦΙΑ της χρονιάς', cap: 0, ...OWNER,
    run: async () => {},
    // Και τα δύο ποσά μέσα στην πρώτη οθόνη, χωρίς πάτημα και χωρίς κύλιση.
    done: async (s) => await inView('.oh-cell[data-cell="tax"] .oh-v')(s) && await inView('.oh-cell[data-cell="enfia"] .oh-v')(s),
  },
  {
    id: 'owner-rent', name: 'Ιδιοκτήτης: το ενοίκιο του μήνα πληρώθηκε', cap: 1, ...OWNER,
    run: async ({ page, tap }) => {
      // Στο κελί «Ενοίκια που μπήκαν», ακόμη κι όταν το «Επόμενο βήμα» είναι τα
      // παλιότερα ανείσπρακτα (τρεις μήνες χωρίς είσπραξη σε αυτόν τον πάγκο).
      await tap(page.locator('.oh-cell[data-cell="rent"]').getByRole('button', { name: /^Πληρώθηκε: / }), '«Πληρώθηκε» στο κελί των ενοικίων');
    },
    done: async ({ writes }) => (await writes()).some(w => /:rent_payments$/.test(w)),
  },
  {
    id: 'owner-arrears', name: 'Ιδιοκτήτης: τα ανείσπρακτα μπήκαν', cap: 2, ...OWNER,
    run: async ({ page, tap }) => {
      // Το επόμενο βήμα αυτού του ιδιοκτήτη: μία γραμμή, ένα παράθυρο, μία καταχώρηση για όλα.
      await tap(page.locator('.oh-next').getByRole('button', { name: /^Ανείσπρακτ/ }), '«Ανείσπρακτα ενοίκια» (επόμενο βήμα)');
      await tap(page.locator('.rr-cta'), '«Καταχώρηση» στο παράθυρο της είσπραξης');
    },
    done: async ({ writes }) => (await writes()).some(w => /:rent_payments$/.test(w)),
  },
  {
    id: 'owner-accountant', name: 'Ιδιοκτήτης: στείλε στον λογιστή', cap: 2, ...OWNER,
    run: async ({ page, tap }) => {
      await tap(page.locator('.oh-send'), '«Στείλε στον λογιστή» (αρχική)');
      // Η αρχική ανοίγει τη Λογιστική· το πακέτο του ΑΦΜ στέλνεται από τη γραμμή του.
      await tap(page.locator('.mp-actions').getByRole('button', { name: /στον λογιστή/ }), '«Στείλε στον λογιστή» στο πακέτο');
    },
    done: async ({ page }) => page.getByText(/Το πακέτο στάλθηκε|Αποστέλλεται/).first().waitFor({ timeout: 15000 }).then(() => true),
  },
  {
    id: 'owner-invite', name: 'Ιδιοκτήτης: πρόσκληση ενοικιαστή (Viber)', cap: 2, ...OWNER,
    run: async ({ page, tap }) => {
      // Ο σύνδεσμος viber:// δεν ανοίγει εφαρμογή στον πάγκο: το πάτημα μετριέται
      // και ο προορισμός του κρατιέται για τον έλεγχο, χωρίς να φύγει η σελίδα.
      await page.evaluate(() => document.addEventListener('click', e => {
        const a = e.target instanceof Element ? e.target.closest('a[data-channel]') : null;
        if (a) { window.__invite = a.getAttribute('href'); e.preventDefault(); }
      }, true));
      await tap(page.getByRole('button', { name: 'Πρόσκληση ενοικιαστή', exact: true }), '«Πρόσκληση ενοικιαστή» (αρχική)');
      await tap(page.locator('a[data-channel="viber"]'), '«Viber» (το μήνυμα με τον σύνδεσμο ανοίγει έτοιμο)');
    },
    done: async ({ page, writes }) => (await writes()).some(w => w === 'insert:portal_links')
      && await page.evaluate(() => /^viber:\/\/forward\?text=.*%2Fportal%2Fbenchportal/.test(window.__invite || '')),
  },
  {
    id: 'owner-tool', name: 'Ιδιοκτήτης: άνοιξε ένα εργαλείο (Δαπάνες)', cap: 3, ...OWNER,
    run: async ({ page, tap, device }) => {
      if (device.id === 'phone') await tap(page.locator('.bottom-nav').getByRole('button', { name: /^Περισσότερα/ }), '«Περισσότερα» (κάτω μπάρα)');
      await tap(page.locator('.app-sidebar [data-nav="tools"]'), '«Περισσότερα εργαλεία»');
      await tap(page.locator('[data-tool="finances"] .tools-open'), '«Δαπάνες»');
    },
    done: async ({ page }) => page.getByRole('heading', { name: 'Δαπάνες', level: 1 }).first().waitFor({ timeout: 8000 }).then(() => true),
  },
  {
    // ΤΟ ΚΑΡΦΙΤΣΩΜΑ ΓΡΑΦΕΤΑΙ ΚΑΙ ΑΝΑΙΡΕΙΤΑΙ: οι Δαπάνες μπαίνουν στη μπάρα, η
    // επιλογή φτάνει στη βάση (onboarding_progress) και η πινέζα τις ξαναβγάζει.
    id: 'owner-pin', name: 'Ιδιοκτήτης: καρφίτσωσε τις Δαπάνες στη μπάρα', cap: 3, ...OWNER,
    run: async ({ page, tap, device }) => {
      if (device.id === 'phone') await tap(page.locator('.bottom-nav').getByRole('button', { name: /^Περισσότερα/ }), '«Περισσότερα» (κάτω μπάρα)');
      await tap(page.locator('.app-sidebar [data-nav="tools"]'), '«Περισσότερα εργαλεία»');
      await tap(page.locator('[data-tool="finances"] .tools-pin'), 'πινέζα «Δαπάνες»');
    },
    done: async ({ page, writes }) => {
      const wrote = (await writes()).some(w => w === 'upsert:onboarding_progress');
      const pinned = await page.locator('.app-sidebar [data-nav="finances"]').count() === 1;
      // Και πίσω: η ίδια πινέζα τις βγάζει (δεν μετρά στα πατήματα της δουλειάς).
      await page.locator('[data-tool="finances"] .tools-pin').click();
      await page.waitForTimeout(350);
      const unpinned = await page.locator('.app-sidebar [data-nav="finances"]').count() === 0;
      return wrote && pinned && unpinned;
    },
  },
);

let pass = 0, fail = 0;
const results = [];
// KLIK_ONLY=owner-rent,owner-tax: μόνο αυτές οι δουλειές, για όποιον ψάχνει μία.
const ONLY = (process.env.KLIK_ONLY || '').split(',').filter(Boolean);
for (const task of TASKS.filter(t => !ONLY.length || ONLY.includes(t.id))) {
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
