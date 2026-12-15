// v3: μία συνεχής διαδρομή στα 60 fps. Σύνδεση (πλασματικό email, κωδικός σε τελείες) → Επισκόπηση («Σήμερα») →
// πραγματική κύλιση ως την πρόβλεψη → πάτημα, οι ράβδοι μεγαλώνουν → κύλιση στο γράφημα → πάτημα σε δύο μήνες.
//
//   BENCH_NOW=2026-12-14T10:00:00+02:00 node scripts/perf-bench/build-klik.mjs
//   node docs/marketing/kamari/2026-12-14-mydata-syntoma/build-login.mjs
//   CHROMIUM_PATH=… node docs/marketing/kamari/2026-12-14-grafimata/capture-v3.mjs
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recorder } from '../2026-12-14-mydata-syntoma/recorder.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const R = await recorder({ root: resolve(here, '../../../..'), out: join(here, 'work/v3') });
const login = await R.open('login.html'), dash = await R.open('klik-video.html');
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
// ── Επισκόπηση ──
R.switchTo(dash, 'dash');
const D = dash.p;
await R.mark('zoom:top');
await R.hold(2600);
const fc = D.locator('section.fc').first();
await R.scrollTo(fc, 86, 1500);
await R.hold(900);
await R.tap(fc.locator('.po-row-btn').first(), 'row', 2000);
await R.mark('zoom:hero', fc.locator('.fc-big'));
await R.hold(3600);
await R.scrollTo(fc.locator('[data-chart]'), 80, 900);
await R.mark('zoom:chart', fc.locator('[data-chart]'));
await R.hold(900);
await R.tap(fc.locator('button[aria-label^="Ιούνιος 2027"]').first(), 'jun', 3200);
await R.tap(fc.locator('button[aria-label^="Φεβρουάριος 2027"]').first(), 'feb', 3200);
await R.mark('end');
await R.done(join(here, 'work/journey.json'));
process.exit(0);
