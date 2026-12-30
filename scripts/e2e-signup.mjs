#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΓΓΡΑΦΗ, ΣΕ ΠΡΑΓΜΑΤΙΚΟ ΠΕΡΙΗΓΗΤΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΓΕΝΝΗΣΕ ΤΟΝ ΠΑΓΚΟ (24/08/2026, από πραγματική εγγραφή). Το
// `loading` γινόταν ψευδές ΜΟΝΟ στο σφάλμα. Στην επιτυχία έμενε αναμμένο και
// η οθόνη «Ανοιξε το email σου» το κουβαλούσε από κάτω της. Οποιος πατούσε
// «Γράψε άλλη» γύριζε στη φόρμα και έβρισκε το κουμπί κλειδωμένο στο
// «Δημιουργία…», για πάντα. Καμία διέξοδος εκτός από ανανέωση της σελίδας.
//
// ΓΙΑΤΙ ΔΕΝ ΤΟ ΕΠΙΑΝΕ ΤΙΠΟΤΑ. Καμία δοκιμή μονάδας δεν πατά κουμπιά και η
// κατάσταση είναι σωστή σε κάθε ΜΕΜΟΝΩΜΕΝΟ βήμα: το λάθος υπάρχει μόνο στη
// ΣΕΙΡΑ «υποβολή, πίσω, ξανά». Αυτό φαίνεται μόνο πατώντας.
// ═══════════════════════════════════════════════════════════════════════════
import { chromePath } from './lib/chrome.mjs';
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const CHROME = chromePath();
const PAGE = resolve('.e2e-signup/index.html');
if (!existsSync(PAGE)) {
  console.error('✗ Λείπει ο πάγκος. Τρέξε πρώτα: node scripts/e2e-signup/build.mjs');
  process.exit(1);
}

let pass = 0;
const fails = [];
const check = (name, ok, detail = '') => {
  if (ok) { pass++; return; }
  fails.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(pathToFileURL(PAGE).href);
await page.waitForSelector('#su-email');

// ΤΟ ΚΟΥΜΠΙ ΔΕΝ ΕΙΝΑΙ ΠΟΤΕ `disabled` ΚΑΙ ΑΥΤΟ ΕΙΝΑΙ ΣΚΟΠΙΜΟ: μένει
// πατήσιμο ώστε ο handler να πει τον λόγο αντί να σωπάσει. Αρα το σφάλμα
// φαίνεται στο ΛΕΚΤΙΚΟ και στη ΣΥΜΠΕΡΙΦΟΡΑ, όχι σε μια ιδιότητα.
const submit = () => page.locator('form button[type="submit"]');

// ── Η ΦΟΡΜΑ ΣΥΜΠΛΗΡΩΝΕΤΑΙ ─────────────────────────────────────────────────
await page.locator('#su-email').fill('dokimastis@properwise.gr');
await page.locator('input[type="password"]').first().fill('Dokimastis2026!');

check('το κουμπί καλεί σε ενέργεια πριν την υποβολή',
  (await submit().textContent())?.includes('Ξεκίνα') === true);

// ── ΥΠΟΒΟΛΗ ───────────────────────────────────────────────────────────────
await submit().click();
await page.waitForSelector('text=Ο σύνδεσμος είναι στο email');
check('μετά την υποβολή εμφανίζεται η οθόνη επιβεβαίωσης', true);

// ── «ΕΠΙΒΕΒΑΙΩΣΑ ΤΟ EMAIL» ΣΤΗΝ ΙΔΙΑ ΚΑΡΤΕΛΑ (21/12/2026) ─────────────────────
// Ο σύνδεσμος του email ανοίγει συχνά σε άλλο πρόγραμμα (Instagram → Safari),
// όπου συνεδρία δεν στήνεται. Η καρτέλα της εγγραφής συνεχίζει μόνη της.
{
  const cont = page.getByRole('button', { name: 'Επιβεβαίωσα το email' });
  check('η συνέχεια είναι η κύρια ενέργεια της οθόνης', await cont.count() === 1
    && await cont.evaluate(el => el.getAttribute('data-variant') === 'primary' || el.className.includes('primary')));
  await page.evaluate(() => { window.__signIn = { code: 'email_not_confirmed' }; });
  await cont.click();
  const notYet = await page.getByText('δεν επιβεβαιώθηκε ακόμη', { exact: false }).first().waitFor({ timeout: 3000 }).then(() => true).catch(() => false);
  check('χωρίς επιβεβαίωση: λέγεται τι λείπει, όχι «σφάλμα»', notYet);
  await page.evaluate(() => { window.__signIn = null; });
  await cont.click();
  await page.waitForTimeout(300);
  const after = (await page.evaluate(() => window.__funnel ?? [])).map(c => c.p_step);
  check('μετά την επιβεβαίωση: η σύνδεση γίνεται και μετριέται μία φορά', after.filter(x => x === 'continued').length === 1, after.join(','));
  check('δύο προσπάθειες, δύο συνδέσεις', await page.evaluate(() => window.__signIns) === 2);
}

// ── ΚΑΙ ΠΙΣΩ, ΜΕ ΤΟ «ΓΡΑΨΕ ΑΛΛΗ» ──────────────────────────────────────────
await page.getByRole('button', { name: 'Άλλη διεύθυνση' }).click();
await page.waitForSelector('#su-email');

// ΕΔΩ ΕΙΝΑΙ ΟΛΟ ΤΟ ΝΟΗΜΑ ΤΟΥ ΑΡΧΕΙΟΥ.
const label = (await submit().textContent())?.trim() ?? '';
const dimmed = await submit().evaluate(el => getComputedStyle(el).opacity);
check('το κουμπί δεν μένει στο «Δημιουργία…» μετά το «Άλλη διεύθυνση»',
  !label.includes('…'), `γράφει «${label}»`);
check('και δεν μένει σβησμένο', Number(dimmed) > 0.9, `opacity=${dimmed}`);

// Και είναι πράγματι ξαναχρησιμοποιήσιμο: δεύτερη υποβολή περνά.
await page.locator('#su-email').fill('allos@properwise.gr');
await submit().click();
const back = await page.waitForSelector('text=Ο σύνδεσμος είναι στο email', { timeout: 4000 }).then(() => true).catch(() => false);
check('η δεύτερη υποβολή προχωρά κανονικά', back);

// ── ΤΟ ΧΩΝΙ ΜΕΤΡΙΕΤΑΙ ─────────────────────────────────────────────────────
// Η μέτρηση είναι ανώνυμη και σιωπηλή: αν σπάσει, κανείς δεν το βλέπει στην
// οθόνη. Γι' αυτό ο πάγκος διαβάζει τι στάλθηκε.
const funnel = async (p) => p.evaluate(() => window.__funnel ?? []);
const steps = (await funnel(page)).map(c => c.p_step);
check('χωνί: μετρήθηκε η προβολή', steps.includes('view'), steps.join(','));
check('χωνί: μετρήθηκαν υποβολή και αποστολή', steps.includes('submit') && steps.includes('sent'), steps.join(','));
check('χωνί: κάθε βήμα μία φορά ανά φόρτωση ακόμη και με δύο υποβολές',
  ['view', 'submit', 'sent'].every(s => steps.filter(x => x === s).length === 1), steps.join(','));
// ΤΑ ΕΞΙ ΠΕΔΙΑ, ΟΝΟΜΑΣΤΙΚΑ (22/12/2026). Το έκτο, `p_page`, είναι η ομάδα της
// πρώτης σελίδας της επίσκεψης (lib/analytics/signupPage.ts): ΜΙΑ λέξη από
// κλειστό κατάλογο επτά λέξεων, ποτέ διαδρομή, query ή referrer· σελίδα με
// μυστικό στη διεύθυνση γίνεται «other». Δεν ταυτοποιεί κανέναν και δεν δένεται
// με λογαριασμό: γράφεται στο ίδιο ανώνυμο άθροισμα ανά ημέρα με τα άλλα πέντε.
// Η βάση απορρίπτει ό,τι άλλο: η `count_signup_step` έχει ακριβώς έξι παραμέτρους
// και ελέγχει τον κατάλογο (20261222170000, scripts/db/anon-surface.sql), ο
// πίνακας δεν έχει grant ούτε πολιτική για κανέναν ρόλο.
const PAGES = ['home', 'owner', 'accountant', 'tenant', 'guide', 'en', 'other'];
check('χωνί: μόνο η συνάρτηση του χωνιού και μόνο τα έξι πεδία',
  (await funnel(page)).every(c => c.fn === 'count_signup_step'
    && Object.keys(c).sort().join() === 'fn,p_entry,p_in_app,p_mobile,p_page,p_source,p_step'));
check('χωνί: η πρώτη σελίδα είναι λέξη του καταλόγου, ποτέ διαδρομή',
  (await funnel(page)).every(c => PAGES.includes(c.p_page)), JSON.stringify((await funnel(page)).map(c => c.p_page)));
check('χωνί: σε κανονικό περιηγητή δεν μετρά οδηγία εφαρμογής', !steps.includes('app_note'));

// Υποβολή με email που δεν στέκει: μετριέται κάθε φορά, γιατί εκεί κολλάει ο κόσμος.
// (Η αποδοχή των Όρων είναι η ίδια η υποβολή από 13.11.2026, χωρίς κουτί.)
await page.getByRole('button', { name: 'Άλλη διεύθυνση' }).click();
await page.waitForSelector('#su-email');
await page.locator('#su-email').fill('allos@properwise');
await submit().click();
await submit().click();
await page.waitForTimeout(200);
const invalid = (await funnel(page)).filter(c => c.p_step === 'invalid').length;
check('χωνί: κάθε απορριφθείσα υποβολή μετριέται', invalid === 2, `invalid=${invalid}`);

// ── ΜΕΣΑ ΣΤΟ INSTAGRAM ────────────────────────────────────────────────────
// Εκεί η Google απαντά «403: disallowed_useragent». Το κουμπί της δεν πρέπει
// να φαίνεται· στη θέση του οδηγία και η φόρμα email ανέπαφη από κάτω.
const IG = 'Mozilla/5.0 (Linux; Android 14; SM-S911B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/129.0.6668.100 Mobile Safari/537.36 Instagram 350.0.0.43.109 Android';
for (const [name, ua, android] of [['Android', IG, true], ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.30.94', false]]) {
  const ctx = await browser.newContext({ userAgent: ua, viewport: { width: 390, height: 844 } });
  const ig = await ctx.newPage();
  await ig.goto(pathToFileURL(PAGE).href);
  await ig.waitForSelector('#su-email');
  await ig.waitForSelector('[role="note"]', { timeout: 4000 }).catch(() => null);
  check(`Instagram (${name}): χωρίς «Συνέχεια με Google»`, await ig.getByText('Συνέχεια με Google').count() === 0);
  check(`Instagram (${name}): η οδηγία ονομάζει την εφαρμογή`, await ig.getByText('μέσα από το Instagram').count() === 1);
  const chrome = await ig.locator('a[href^="intent://"]').count();
  check(`Instagram (${name}): σύνδεσμος για Chrome ${android ? 'υπάρχει' : 'δεν υπάρχει'}`, android ? chrome === 1 : chrome === 0);
  check(`Instagram (${name}): η φόρμα email μένει`, await ig.locator('#su-email').isVisible());
  const notes = (await ig.evaluate(() => window.__funnel ?? [])).filter(c => c.p_step === 'app_note');
  check(`Instagram (${name}): το χωνί μετρά την οδηγία μία φορά, ως Instagram μέσα σε εφαρμογή από κινητό`,
    notes.length === 1 && notes[0].p_source === 'instagram' && notes[0].p_in_app === true && notes[0].p_mobile === true,
    JSON.stringify(notes));
  await ctx.close();
}

// ── Ο ΑΝΩΝΥΜΟΣ ΕΠΙΣΚΕΠΤΗΣ: ΧΩΡΙΣ ΣΥΝΕΔΡΙΑ, Ο ΠΕΛΑΤΗΣ ΔΕΝ ΦΟΡΤΩΝΕΙ ─────────────
// Το `mayHaveSession()` απαντά «όχι» (lib/supabase/lazy.ts) και το effect της
// σελίδας βγαίνει νωρίς. Ό,τι η σελίδα έκανε ΧΩΡΙΣ χρήστη πρέπει να γίνεται
// ακόμη: εδώ ελέγχεται ότι η πρόωρη έξοδος δεν έφαγε τίποτα (12/11/2026).
{
  const PAGE_LOGIN = resolve('.e2e-signup/login.html');
  const anon = async (file, search = '') => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(() => { window.__mayHaveSession = false; });
    const p = await ctx.newPage();
    await p.goto(pathToFileURL(file).href + search);
    return { ctx, p };
  };

  // Ο ΣΥΝΔΕΣΜΟΣ ΕΠΙΒΕΒΑΙΩΣΗΣ ΑΠΟ ΑΛΛΗ ΣΥΣΚΕΥΗ. Το app/auth/callback στέλνει
  // στο /login?confirm=failed ΧΩΡΙΣ cookie συνεδρίας: ακριβώς η περίπτωση
  // όπου το effect βγαίνει νωρίς. Το μήνυμα και το κουμπί επαναποστολής
  // χάνονταν (εύρημα του ελέγχου του #534).
  {
    const { ctx, p } = await anon(PAGE_LOGIN, '?confirm=failed');
    await p.waitForSelector('#root form, #root input', { timeout: 6000 });
    const said = await p.getByText('δεν ισχύει πια', { exact: false }).first().waitFor({ timeout: 4000 }).then(() => true).catch(() => false);
    check('ανώνυμος, ?confirm=failed: λέγεται τι πήγε στραβά', said);
    const resend = await p.getByRole('button', { name: 'Νέο email επιβεβαίωσης' }).count();
    check('ανώνυμος, ?confirm=failed: το κουμπί επαναποστολής εμφανίζεται', resend === 1, `κουμπιά=${resend}`);
    check('ανώνυμος, ?confirm=failed: ο πελάτης δεν ρωτήθηκε', await p.evaluate(() => window.__getUser ?? 0) === 0);
    await ctx.close();
  }
  // Ο ΣΥΝΔΕΣΜΟΣ ΠΟΥ ΑΝΟΙΞΕ ΣΕ ΑΛΛΟ ΠΡΟΓΡΑΜΜΑ (21/12/2026): το email είναι
  // επιβεβαιωμένο. Θετική γραμμή, όχι κόκκινο πλαίσιο, όχι επαναποστολή.
  {
    const { ctx, p } = await anon(PAGE_LOGIN, '?confirm=elsewhere');
    await p.waitForSelector('#root input', { timeout: 6000 });
    const said = await p.getByText('Το email επιβεβαιώθηκε', { exact: false }).first().waitFor({ timeout: 4000 }).then(() => true).catch(() => false);
    check('ανώνυμος, ?confirm=elsewhere: λέγεται ότι επιβεβαιώθηκε', said);
    check('ανώνυμος, ?confirm=elsewhere: κανένα σφάλμα', await p.locator('[role="alert"]').count() === 0);
    check('ανώνυμος, ?confirm=elsewhere: καμία επαναποστολή', await p.getByRole('button', { name: 'Νέο email επιβεβαίωσης' }).count() === 0);
    check('ανώνυμος, ?confirm=elsewhere: ο πελάτης δεν ρωτήθηκε', await p.evaluate(() => window.__getUser ?? 0) === 0);
    await ctx.close();
  }
  // Η απλή σύνδεση χωρίς παράμετρο: καμία ειδοποίηση, καμία ερώτηση.
  {
    const { ctx, p } = await anon(PAGE_LOGIN);
    await p.waitForSelector('#root input', { timeout: 6000 });
    await p.waitForTimeout(300);
    check('ανώνυμος, /login: κανένα μήνυμα σφάλματος', await p.locator('[role="alert"]').count() === 0);
    check('ανώνυμος, /login: κανένα κουμπί επαναποστολής', await p.getByRole('button', { name: 'Νέο email επιβεβαίωσης' }).count() === 0);
    check('ανώνυμος, /login: ο πελάτης δεν ρωτήθηκε', await p.evaluate(() => window.__getUser ?? 0) === 0);
    await ctx.close();
  }
  // Η εγγραφή του ανώνυμου: ίδια φόρμα, ίδια υποβολή, χωρίς ερώτηση συνεδρίας.
  {
    const { ctx, p } = await anon(PAGE);
    await p.waitForSelector('#su-email');
    await p.locator('#su-email').fill('anonymos@properwise.gr');
    await p.locator('#su-password').fill('Dokimastis2026!');
    await p.locator('form button[type="submit"]').click();
    const sent = await p.waitForSelector('text=Ο σύνδεσμος είναι στο email', { timeout: 6000 }).then(() => true).catch(() => false);
    check('ανώνυμος, /signup: η εγγραφή ολοκληρώνεται', sent);
    check('ανώνυμος, /signup: ο πελάτης δεν ρωτήθηκε για συνεδρία', await p.evaluate(() => window.__getUser ?? 0) === 0);
    await ctx.close();
  }
}
// ── Η ΠΥΛΗ ΔΙΑΡΡΟΗΣ ΣΤΗΝ ΥΠΟΒΟΛΗ (10/11/2026) ───────────────────────────────
// Ψεύτικη υπηρεσία Have I Been Pwned: απαντά μετά από 700 ms, δηλαδή η
// υποβολή περιμένει. Σε αυτό το παράθυρο: δεύτερο πάτημα δεν δίνει δεύτερη
// εγγραφή, το πεδίο του κωδικού δεν αλλάζει· ο διαρρεύσας κωδικός που
// επικολλήθηκε και υποβλήθηκε ΑΜΕΣΩΣ απορρίπτεται.
{
  const { createHash } = await import('node:crypto');
  const LEAKED = 'Kalokairi2024!x';
  const sha = createHash('sha1').update(LEAKED).digest('hex').toUpperCase();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const gate = await ctx.newPage();
  const prefixes = [];
  await gate.route('https://api.pwnedpasswords.com/range/*', async route => {
    const prefix = route.request().url().split('/range/')[1];
    prefixes.push(prefix);
    await new Promise(r => setTimeout(r, 700));
    const body = prefix === sha.slice(0, 5) ? `${sha.slice(5)}:42\r\n0000000000000000000000000000000000A:0` : '0000000000000000000000000000000000A:0';
    await route.fulfill({ status: 200, body, contentType: 'text/plain' });
  });
  await gate.goto(pathToFileURL(PAGE).href);
  await gate.waitForSelector('#su-email');
  const sub = () => gate.locator('form button[type="submit"]');
  const pw = gate.locator('#su-password');

  await gate.locator('#su-email').fill('diplo@properwise.gr');
  await pw.fill('Dokimastis2026!');
  // Δύο υποβολές ΣΤΟ ΙΔΙΟ tick: το React δεν έχει προλάβει να αποδώσει το
  // `loading` της πρώτης. Δύο κλικ του Playwright δεν το δείχνουν, γιατί
  // ανάμεσά τους μεσολαβεί απόδοση· ένα γρήγορο διπλό πάτημα σε αργό κινητό ναι.
  await gate.evaluate(() => { const f = document.querySelector('form'); f.requestSubmit(); f.requestSubmit(); });
  const locked = await pw.evaluate(el => el.readOnly);
  check('πύλη: όσο ρωτά η υποβολή, το πεδίο του κωδικού δεν αλλάζει', locked === true);
  await gate.waitForSelector('text=Ο σύνδεσμος είναι στο email', { timeout: 6000 });
  check('πύλη: δύο πατήματα, μία εγγραφή', await gate.evaluate(() => window.__signups) === 1,
    `signUp=${await gate.evaluate(() => window.__signups)}`);

  await gate.getByRole('button', { name: 'Άλλη διεύθυνση' }).click();
  await gate.waitForSelector('#su-email');
  // Επικόλληση και ΑΜΕΣΗ υποβολή: ο έλεγχος του πεδίου δεν προλαβαίνει.
  await pw.fill(LEAKED);
  await sub().click();
  const refused = await gate.getByText('διαρροή').first().waitFor({ timeout: 6000 }).then(() => true).catch(() => false);
  check('πύλη: διαρρεύσας κωδικός που υποβλήθηκε αμέσως απορρίπτεται', refused);
  check('πύλη: και δεν έγινε δεύτερη εγγραφή', await gate.evaluate(() => window.__signups) === 1);
  check('πύλη: έφυγαν μόνο πεντάψηφα προθέματα', prefixes.length > 0 && prefixes.every(x => /^[0-9A-F]{5}$/.test(x)), prefixes.join(','));
  await ctx.close();
}

// ── ΤΟ «invalid» ΤΗΣ 23/12/2026: ΚΙΝΗΤΟ, ΜΙΑ ΑΠΟΡΡΙΨΗ, ΚΑΜΙΑ ΔΕΥΤΕΡΗ ΠΡΟΣΠΑΘΕΙΑ ──
// Στα 390, σε Safari και στους ενσωματωμένους περιηγητές του Instagram και του
// Facebook. Ο,τι έχει μία ανάγνωση περνά καθαρισμένο, ό,τι δεν έχει λέγεται δίπλα
// στο πεδίο, με την εστίαση εκεί και τι ακριβώς λείπει.
{
  const MOBILE = {
    Safari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    Instagram: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.30.94',
    Facebook: 'Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/129.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]',
  };
  const open = async (ua) => {
    const ctx = await browser.newContext({ userAgent: ua, viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto(pathToFileURL(PAGE).href);
    await p.waitForSelector('#su-email');
    return { ctx, p, sub: () => p.locator('form button[type="submit"]') };
  };
  const invalids = (p) => p.evaluate(() => (window.__funnel ?? []).filter(c => c.p_step === 'invalid').length);
  const sent = (p) => p.waitForSelector('text=Ο σύνδεσμος είναι στο email', { timeout: 4000 }).then(() => true).catch(() => false);
  const OK_PW = 'Kalimera2026!';
  for (const [app, ua] of Object.entries(MOBILE)) {
    // Ο κανόνας του κωδικού φαίνεται πριν από τον πρώτο χαρακτήρα.
    {
      const { ctx, p } = await open(ua);
      const rule = await p.locator('#su-pw-rule').textContent().catch(() => '');
      check(`${app}: ο κανόνας του κωδικού φαίνεται πριν από την πληκτρολόγηση`, /σύμβολο/.test(rule ?? '') && /10/.test(rule ?? ''), rule ?? '');
      check(`${app}: τα προαιρετικά ενημερωτικά δεν πιάνουν χώρο πριν ανοιχτούν`, !(await p.locator('#su-news-product').isVisible()));
      await p.getByText('Ενημερωτικά με email').first().click({ timeout: 2000 }).catch(() => {});
      check(`${app}: ανοίγουν με ένα πάτημα και μένουν δύο χωριστά, ατσεκάριστα`, await p.locator('#su-news-product').isVisible()
        && await p.locator('#su-news-market').isVisible() && !(await p.locator('#su-news-product').isChecked()) && !(await p.locator('#su-news-market').isChecked()));
      await ctx.close();
    }
    // Κεφαλαία, κενά, τελεία στο τέλος, κόμμα: περνούν καθαρισμένα, χωρίς «invalid».
    for (const typed of ['  Maria.Papa@Gmail.com. ', 'maria @gmail. com', 'maria@gmail,com']) {
      const { ctx, p, sub } = await open(ua);
      await p.locator('#su-email').fill(typed);
      await p.locator('#su-password').fill(OK_PW);
      await sub().click();
      const ok = await sent(p);
      const went = await p.evaluate(() => window.__signupEmail);
      check(`${app}: «${typed.trim()}» περνά με την πρώτη`, ok && await invalids(p) === 0, `invalid=${await invalids(p)}`);
      check(`${app}: «${typed.trim()}» φεύγει καθαρισμένο`, /^maria(\.papa)?@gmail\.com$/.test(went ?? ''), String(went));
      await ctx.close();
    }
    // gmail.con: η πρώτη υποβολή σταματά με «Μήπως εννοείς», ένα πάτημα διορθώνει.
    {
      const { ctx, p, sub } = await open(ua);
      await p.locator('#su-email').fill('maria@gmail.con');
      await p.locator('#su-password').fill(OK_PW);
      await sub().click();
      const hint = await p.locator('#su-email-hint').textContent({ timeout: 2000 }).catch(() => '');
      check(`${app}: gmail.con: «Μήπως εννοείς maria@gmail.com;»`, /Μήπως εννοείς\s*maria@gmail\.com;/.test(hint ?? ''), hint ?? '');
      check(`${app}: gmail.con: η εστίαση στο email`, await p.evaluate(() => document.activeElement?.id) === 'su-email');
      // Ο έλεγχος διαρροής περιμένει ως 2″ πριν από το `signUp`: η κρίση γίνεται μετά.
      await p.waitForTimeout(2300);
      check(`${app}: gmail.con: τίποτα δεν στάλθηκε`, await p.evaluate(() => window.__signups ?? 0) === 0);
      await p.locator('#su-email-hint button').click({ timeout: 2000 }).catch(() => {});
      check(`${app}: gmail.con: η πρόταση γράφεται στο πεδίο`, await p.locator('#su-email').inputValue() === 'maria@gmail.com');
      await sub().click();
      check(`${app}: gmail.con: μετά τη διόρθωση η εγγραφή φεύγει`, await sent(p) && await p.evaluate(() => window.__signupEmail) === 'maria@gmail.com');
      await ctx.close();
    }
    // Ελληνικό πληκτρολόγιο στο email: λέγεται, δεν φεύγει προς τη βάση.
    {
      const { ctx, p, sub } = await open(ua);
      await p.locator('#su-email').fill('μαρια@γμαιλ.ψομ');
      await p.locator('#su-password').fill(OK_PW);
      await sub().click();
      const msg = await p.locator('#su-email-err').textContent({ timeout: 2000 }).catch(() => '');
      check(`${app}: ελληνικά στο email: «λατινικούς χαρακτήρες»`, /λατινικούς/.test(msg ?? ''), msg ?? '');
      await p.waitForTimeout(2300);
      check(`${app}: ελληνικά στο email: τίποτα δεν στάλθηκε`, await p.evaluate(() => window.__signups ?? 0) === 0);
      await ctx.close();
    }
    // Έτοιμος κωδικός με ένα πάτημα: πριν από την πληκτρολόγηση και μετά την απόρριψη.
    for (const first of ['', 'kalimera']) {
      const { ctx, p, sub } = await open(ua);
      await p.locator('#su-email').fill('maria@gmail.com');
      if (first) { await p.locator('#su-password').fill(first); await sub().click(); }
      await p.getByRole('button', { name: 'Πρότεινέ μου έναν' }).click({ timeout: 2000 }).catch(() => {});
      const got = await p.locator('#su-password').inputValue();
      check(`${app}: έτοιμος κωδικός${first ? ' μετά την απόρριψη' : ''}: γράφεται στο πεδίο`, /^[A-Z][a-z]{3}-[a-z]{4}-[a-z]{4}-\d{4}$/.test(got), got);
      check(`${app}: έτοιμος κωδικός${first ? ' μετά την απόρριψη' : ''}: φαίνεται, για να τον κρατήσει`, await p.locator('#su-password').getAttribute('type') === 'text' && await p.locator('#su-pw-given').isVisible());
      await sub().click();
      check(`${app}: έτοιμος κωδικός${first ? ' μετά την απόρριψη' : ''}: η εγγραφή φεύγει με την πρώτη`, await sent(p));
      await ctx.close();
    }
    // Κωδικός χωρίς σύμβολο, κωδικός με ελληνικά: τι λείπει, δίπλα στο πεδίο, με εστίαση.
    for (const [pw, want] of [['Kalimera2026', /Λείπει ένα σύμβολο/], ['Καλημέρα2026!', /ελληνικά γράμματα/]]) {
      const { ctx, p, sub } = await open(ua);
      await p.locator('#su-email').fill('maria@gmail.com');
      await p.locator('#su-password').fill(pw);
      await sub().click();
      const err = p.locator('#su-pw-err');
      const text = await err.textContent({ timeout: 2000 }).catch(() => '');
      check(`${app}: «${pw}»: το μήνυμα λέει τι λείπει`, want.test(text ?? ''), text ?? '');
      check(`${app}: «${pw}»: η εστίαση στον κωδικό`, await p.evaluate(() => document.activeElement?.id) === 'su-password');
      const box = await err.boundingBox().catch(() => null);
      check(`${app}: «${pw}»: το μήνυμα μέσα στην οθόνη`, !!box && box.y >= 0 && box.y + box.height <= 664, JSON.stringify(box));
      check(`${app}: «${pw}»: τίποτα δεν χάθηκε`, await p.locator('#su-email').inputValue() === 'maria@gmail.com' && await p.locator('#su-password').inputValue() === pw);
      // Ζωντανό: με το σύμβολο το μήνυμα σβήνει και η εγγραφή φεύγει.
      await p.locator('#su-password').fill('Kalimera2026!');
      check(`${app}: «${pw}»: το μήνυμα σβήνει μόλις ο κωδικός περάσει`, await err.count() === 0);
      await sub().click();
      check(`${app}: «${pw}»: η δεύτερη υποβολή περνά`, await sent(p));
      await ctx.close();
    }
  }
}

await browser.close();

if (fails.length) {
  console.error(`✗ ${fails.length} από ${pass + fails.length} έλεγχοι εγγραφής απέτυχαν:\n`);
  for (const f of fails) console.error('  ' + f);
  process.exit(1);
}
console.log(`✅ ${pass} έλεγχοι εγγραφής σε πραγματικό Chromium`);
