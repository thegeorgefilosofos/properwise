// v3: μία συνεχής διαδρομή στα 60 fps, με τη σημαία του myDATA ανοιχτή μόνο τοπικά (πάγκος klik). Σύνδεση
// (πλασματικό email, κωδικός σε τελείες) → Επισκόπηση → κύλιση ως «Σύνδεση με την ΑΑΔΕ» → «Σύνδεση» → όνομα χρήστη
// και κλειδί ΑΑΔΕ (πλασματικά, το κλειδί σε τελείες) → συναίνεση → «Σύνδεση» → «Ήρθαν 2 νέα παραστατικά.» →
// Εισερχόμενα «Από το myDATA» → «Καταχώρηση». Τα Εισερχόμενα του myDATA ο πάγκος klik δεν τα σερβίρει: το τελευταίο
// κομμάτι είναι το ίδιο component (MydataInbox) από τον πάγκο κινητού, με πέρασμα σελίδας ανάμεσα.
//
//   BENCH_NOW=2026-12-14T10:00:00+02:00 node scripts/perf-bench/build-klik.mjs
//   BENCH_MODE=light BENCH_NOW=2026-12-14T10:00:00+02:00 node scripts/perf-bench/build-mobile.mjs
//   node docs/marketing/kamari/2026-12-14-mydata-syntoma/build-login.mjs
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-14-mydata-syntoma/capture-v3.mjs
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recorder } from './recorder.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const R = await recorder({ root: resolve(here, '../../../..'), out: join(here, 'work/v3') });
const login = await R.open('login.html'), dash = await R.open('klik-video.html'), inbox = await R.open('mobile.html?c=mydataInbox');
// Εισερχόμενα: χωρίς σύνοψη, προειδοποίηση λήξης και το παραστατικό με τίτλο ΑΦΜ (όπως η v2).
await inbox.p.evaluate(() => {
  const hide = (el) => { let e = el; while (e.parentElement && e.parentElement.children.length === 1) e = e.parentElement; e.style.display = 'none'; };
  for (const t of ['για έλεγχο', 'σβήνει σε']) { const all = [...document.querySelectorAll('body *')].filter((e) => e.textContent.includes(t)); const el = all.find((e) => ![...e.children].some((c) => c.textContent.includes(t))); if (el) hide(el); }
  // Η κεφαλίδα με το όνομα του ακινήτου του πάγκου klik, ώστε η διαδρομή να μένει στο ίδιο ακίνητο.
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
  while ((t = w.nextNode())) if (/^Διαμέρισμα Οδός Παραδείγματος/.test(t.textContent)) t.textContent = 'Διαμέρισμα Παγκράτι';
  for (const el of [...document.querySelectorAll('body *')].filter((e) => /^ΑΦΜ \d/.test(e.textContent.trim()) && e.children.length === 0)) { let e = el; while (e.parentElement && e.getBoundingClientRect().height < 60) e = e.parentElement; e.style.display = 'none'; }
});
// ── Σύνδεση ──
R.switchTo(login, 'login');
const L = login.p;
await R.mark('zoom:form', L.locator('form').first());
await R.hold(1000);
await R.tap(L.locator('input[type=email]'), 'email', 120);
await R.type('demo@example.com', 70);
await R.tap(L.locator('input[type=password]'), 'password', 120);
await R.type('demo-kodikos', 65);
await R.hold(300);
await R.tap(L.locator('button[type=submit]'), 'login', 120);
// ── Επισκόπηση → σύνδεση με την ΑΑΔΕ ──
R.switchTo(dash, 'dash');
const D = dash.p;
await R.mark('zoom:top');
await R.hold(2200);
const card = D.getByText('Σύνδεση με την ΑΑΔΕ', { exact: true }).first();
await R.scrollTo(card, 150, 1500);
await R.mark('zoom:card', card);
await R.hold(900);
const cardBtn = card.locator('xpath=ancestor::*[.//button][1]').getByRole('button', { name: 'Σύνδεση', exact: true }).first();
await R.tap(cardBtn, 'aade', 1300);
const user = D.locator('input[autocomplete=username]').first(), key = D.locator('input[type=password]').first();
await R.mark('zoom:key', user);
await R.tap(user, 'user', 120);
await R.type('demo-properwise', 55);
await R.tap(key, 'key', 120);
await R.type('d3m0'.repeat(8), 28);
await R.hold(900);
const cb = D.locator('input[type=checkbox]').first();
await R.scrollTo(cb, 360, 1100);
await R.mark('zoom:consent', cb);
await R.tap(cb, 'consent', 600);
await R.tap(D.getByRole('button', { name: 'Σύνδεση', exact: true }).last(), 'connect', 900);
await R.scrollTo(D.getByText('Ήρθαν 2 νέα παραστατικά.').first(), 220, 800);
await R.mark('zoom:ok', D.getByText('Ήρθαν 2 νέα παραστατικά.').first());
await R.hold(3000);
// ── Εισερχόμενα «Από το myDATA» → Καταχώρηση ──
R.switchTo(inbox, 'inbox');
const I = inbox.p;
const go = I.getByRole('button', { name: 'Καταχώρηση' }).first();
await R.mark('zoom:doc', go.locator('xpath=ancestor::*[.//*[contains(text(),"124")]][1]'));
await R.hold(2000);
await R.tap(go, 'file', 3200);
await R.mark('end');
await R.done(join(here, 'work/journey.json'));
process.exit(0);
