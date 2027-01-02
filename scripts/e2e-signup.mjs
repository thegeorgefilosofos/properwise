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

check('το κουμπί καλεί σε ενέργεια πριν την υποβολή',
  (await submit().textContent())?.includes('Ξεκίνα') === true);

// ── ΥΠΟΒΟΛΗ ───────────────────────────────────────────────────────────────
await submit().click();
await page.waitForSelector('#email-code');
check('μετά την υποβολή εμφανίζεται η οθόνη επιβεβαίωσης', true);

// ── Ο ΚΩΔΙΚΟΣ ΣΤΗΝ ΙΔΙΑ ΣΕΛΙΔΑ (01/01/2027) ─────────────────────────────────────
// Χωρίς password και χωρίς σύνδεσμο που ανοίγει αλλού: έξι ψηφία, υποβολή μόνη της.
{
  const box = page.locator('#email-code');
  check('εγγραφή: κανένα πεδίο password', await page.locator('input[type="password"]').count() === 0);
  check('κωδικός: η εστίαση είναι ήδη στο πεδίο', await page.evaluate(() => document.activeElement?.id) === 'email-code');
  check('κωδικός: αριθμητικό πληκτρολόγιο και πρόταση από το email', await box.getAttribute('inputmode') === 'numeric' && await box.getAttribute('autocomplete') === 'one-time-code');
  await box.fill('999999');
  const wrong = await page.locator('#email-code-err').textContent({ timeout: 3000 }).catch(() => '');
  check('κωδικός: ο λάθος λέγεται δίπλα στο πεδίο, χωρίς να πατηθεί κουμπί', /δεν ταιριάζει/.test(wrong ?? ''), wrong ?? '');
  await page.reload();
  await page.waitForSelector('#email-code');
  check('κωδικός: η σελίδα που ξαναφόρτωσε γυρίζει στον κωδικό', await page.getByText('dokimastis@properwise.gr').count() === 1);
  await box.fill('123 456');
  await page.waitForFunction(() => (window.__funnel ?? []).some(c => c.p_step === 'continued'), null, { timeout: 4000 }).catch(() => {});
  const after = (await page.evaluate(() => window.__funnel ?? [])).map(c => c.p_step);
  check('κωδικός: με το κενό της αντιγραφής περνά και μετριέται μία φορά', after.filter(x => x === 'continued').length === 1, after.join(','));
  const sentUp = await page.evaluate(() => window.__updates ?? []);
  check('κωδικός: η αποδοχή των Όρων γράφεται αν λείπει', sentUp.some(u => u.data?.consent_terms_accepted_at), JSON.stringify(sentUp));
  check('κωδικός: νέος λογαριασμός δεν παίρνει password', !sentUp.some(u => u.password));
}
// Η επιτυχία σβήνει την αναμονή: νέα φόρτωση, καθαρή φόρμα, νέα υποβολή.
await page.reload();
await page.waitForSelector('#su-email');
await page.locator('#su-email').fill('dokimastis@properwise.gr');
await submit().click();
await page.waitForSelector('#email-code');

// ── ΚΑΙ ΠΙΣΩ, ΜΕ ΤΟ «ΓΡΑΨΕ ΑΛΛΗ» ──────────────────────────────────────────
await page.getByRole('button', { name: 'Άλλο email' }).click();
await page.waitForSelector('#su-email');

// ΕΔΩ ΕΙΝΑΙ ΟΛΟ ΤΟ ΝΟΗΜΑ ΤΟΥ ΑΡΧΕΙΟΥ.
const label = (await submit().textContent())?.trim() ?? '';
const dimmed = await submit().evaluate(el => getComputedStyle(el).opacity);
check('το κουμπί δεν μένει στο «Δημιουργία…» μετά το «Άλλο email»',
  !label.includes('…'), `γράφει «${label}»`);
check('και δεν μένει σβησμένο', Number(dimmed) > 0.9, `opacity=${dimmed}`);

// Και είναι πράγματι ξαναχρησιμοποιήσιμο: δεύτερη υποβολή περνά.
await page.locator('#su-email').fill('allos@properwise.gr');
await submit().click();
const back = await page.waitForSelector('#email-code', { timeout: 4000 }).then(() => true).catch(() => false);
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
await page.getByRole('button', { name: 'Άλλο email' }).click();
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

// ── ΑΠΟ ΟΠΟΥΔΗΠΟΤΕ ΚΑΙ ΑΝ ΕΡΧΕΤΑΙ, ΤΕΛΕΙΩΝΕΙ ΕΚΕΙ (02/01/2027) ─────────────────
// Κάθε εφαρμογή απ' όπου μοιράζουμε σύνδεσμο, ως το τέλος: email, κλείσιμο του
// παραθύρου για τον κωδικό, ίδιος σύνδεσμος ξανά, κωδικός, μέσα. Καμία δεν επιτρέπεται
// να δείξει το κουμπί της Google (εκεί απαντά 403) ούτε να ζητήσει έξοδο από την εφαρμογή.
{
  const A = 'Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/129.0 Mobile Safari/537.36';
  const I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
  const SAF = `${I.replace('Mobile', 'Version/18.0 Mobile')} Safari/604.1`;
  const FROM = [
    ['Facebook, iPhone', `${I} [FBAN/FBIOS;FBAV/470.0.0.40.109;FBDV/iPhone14,5]`, true],
    ['Facebook, Android', `${A} [FB_IAB/FB4A;FBAV/480.0.0.0;]`, true],
    ['Instagram story ή Linktree, iPhone', `${I} Instagram 350.0.0.30.94`, true],
    ['Instagram story ή Linktree, Android', `${A} Instagram 350.0.0.43.109 Android`, true],
    ['LinkedIn, iPhone', `${I} [LinkedInApp]/9.30.1`, true],
    ['LinkedIn, Android', `${A} [LinkedInApp]/9.30.1`, true],
    ['X, iPhone', `${I} Twitter for iPhone/10.60`, true],
    ['TikTok, Android', `${A} musical_ly_35.1.0 BytedanceWebview`, true],
    ['άγνωστη εφαρμογή, iPhone', I, true],
    ['άγνωστη εφαρμογή, Android', A, true],
    // Το YouTube και το Viber ανοίγουν συχνά τον κανονικό περιηγητή: εκεί η Google δουλεύει.
    ['YouTube προς Safari', SAF, false],
    ['YouTube προς Chrome', A.replace('; wv', '').replace('Version/4.0 ', ''), false],
  ];
  for (const [name, ua, inside] of FROM) {
    const ctx = await browser.newContext({ userAgent: ua, viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
    let p = await ctx.newPage();
    const open = async () => { await p.goto(pathToFileURL(PAGE).href); };
    await open();
    await p.waitForSelector('#su-email');
    if (inside) await p.waitForSelector('[role="note"]', { timeout: 4000 }).catch(() => null);
    check(`${name}: το κουμπί της Google ${inside ? 'δεν υπάρχει' : 'υπάρχει'}`, await p.getByText('Συνέχεια με Google').count() === (inside ? 0 : 1));
    const b = await p.locator('form button[type="submit"]').boundingBox();
    check(`${name}: το κουμπί φαίνεται χωρίς κύλιση σε μικρό κινητό`, !!b && b.y + b.height <= 640, JSON.stringify(b));
    await p.locator('#su-email').fill('maria@gmail.com');
    await p.locator('form button[type="submit"]').click();
    await p.waitForSelector('#email-code', { timeout: 4000 }).catch(() => null);
    await p.close();
    p = await ctx.newPage();
    await open();
    const back = await p.waitForSelector('#email-code', { timeout: 4000 }).then(() => true).catch(() => false);
    check(`${name}: το παράθυρο που έκλεισε ξανανοίγει στον κωδικό`, back);
    if (back) await p.locator('#email-code').fill('123456');
    const inNow = await p.waitForFunction(() => (window.__funnel ?? []).some(c => c.p_step === 'continued'), null, { timeout: 4000 }).then(() => true).catch(() => false);
    check(`${name}: η εγγραφή τελειώνει στην ίδια εφαρμογή`, inNow);
    await p.waitForTimeout(150);
    check(`${name}: το email δεν μένει στη συσκευή μετά την εγγραφή`, await p.evaluate(() => localStorage.getItem('pw-code-wait')) === null);
    await ctx.close();
  }
}

// ── ΜΕ GOOGLE ΑΠΟ ΚΑΘΕ ΚΑΝΟΝΙΚΟ ΠΕΡΙΗΓΗΤΗ (02/01/2027) ──────────────────────────
// Πρώτο κουμπί, πάνω από το email, και το πάτημα φεύγει προς την Google.
{
  const K = 'AppleWebKit/537.36 (KHTML, like Gecko)';
  const NORMAL = {
    'Windows, Chrome': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${K} Chrome/153.0.0.0 Safari/537.36`,
    'Windows, Edge': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${K} Chrome/153.0.0.0 Safari/537.36 Edg/153.0.0.0`,
    'Linux, Firefox': 'Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0',
    'Linux, Chrome': `Mozilla/5.0 (X11; Linux x86_64) ${K} Chrome/153.0.0.0 Safari/537.36`,
    'Mac, Safari': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
    'Android, Chrome': `Mozilla/5.0 (Linux; Android 14; K) ${K} Chrome/153.0.0.0 Mobile Safari/537.36`,
    'Android, Samsung Internet': `Mozilla/5.0 (Linux; Android 14; K) ${K} SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36`,
    'iPhone, Chrome': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/129.0.6668.69 Mobile/15E148 Safari/604.1',
  };
  for (const [name, ua] of Object.entries(NORMAL)) {
    const mobile = /Mobile/.test(ua);
    const ctx = await browser.newContext({ userAgent: ua, viewport: mobile ? { width: 360, height: 640 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile });
    const p = await ctx.newPage();
    await p.goto(pathToFileURL(PAGE).href);
    await p.waitForSelector('#su-email');
    const g = p.getByRole('button', { name: 'Συνέχεια με Google' });
    const gy = (await g.boundingBox())?.y ?? 1e9, ey = (await p.locator('#su-email').boundingBox())?.y ?? 0;
    check(`${name}: η Google πρώτη, πάνω από το email`, gy < ey, `${gy} ${ey}`);
    await g.click();
    await p.waitForTimeout(200);
    check(`${name}: το πάτημα φεύγει προς την Google`, (await p.evaluate(() => window.__funnel ?? [])).some(c => c.p_step === 'google'));
    await ctx.close();
  }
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
    await p.locator('form button[type="submit"]').click();
    const sent = await p.waitForSelector('#email-code', { timeout: 6000 }).then(() => true).catch(() => false);
    check('ανώνυμος, /signup: η εγγραφή ολοκληρώνεται', sent);
    check('ανώνυμος, /signup: ο πελάτης δεν ρωτήθηκε για συνεδρία', await p.evaluate(() => window.__getUser ?? 0) === 0);
    await ctx.close();
  }
}
// ── ΔΙΠΛΟ ΠΑΤΗΜΑ ΣΤΟ ΙΔΙΟ tick ──────────────────────────────────────────────────
// Το React δεν έχει προλάβει να αποδώσει το `loading` της πρώτης υποβολής.
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(PAGE).href);
  await p.waitForSelector('#su-email');
  await p.evaluate(() => { window.__otpDelay = 400; });
  await p.locator('#su-email').fill('diplo@properwise.gr');
  await p.evaluate(() => { const f = document.querySelector('form'); f.requestSubmit(); f.requestSubmit(); });
  await p.waitForSelector('#email-code', { timeout: 6000 });
  check('δύο πατήματα, ένας κωδικός', await p.evaluate(() => window.__signups) === 1);
  await ctx.close();
}

// ── ΚΩΔΙΚΟΣ ΟΚΤΩ ΨΗΦΙΩΝ ─────────────────────────────────────────────────────────
// Το μήκος το ορίζει ο πάροχος. Γρήγορο και αργό δίκτυο, πληκτρολόγηση και επικόλληση.
for (const [how, delay] of [['πληκτρολόγηση', 0], ['πληκτρολόγηση σε αργό δίκτυο', 900], ['επικόλληση', 0]]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 664 } });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(PAGE).href);
  await p.waitForSelector('#su-email');
  await p.evaluate(d => { window.__code = '12345678'; window.__verifyDelay = d; }, delay);
  await p.locator('#su-email').fill('okto@properwise.gr');
  await p.locator('form button[type="submit"]').first().click();
  const box = await p.waitForSelector('#email-code', { timeout: 6000 });
  if (how === 'επικόλληση') await box.fill('12345678');
  else await box.type('12345678', { delay: 90 });
  const ok8 = await p.waitForFunction(() => (window.__funnel ?? []).some(c => c.p_step === 'continued'), null, { timeout: 5000 }).then(() => true).catch(() => false);
  check(`κωδικός 8 ψηφίων, ${how}: περνά`, ok8, JSON.stringify(await p.evaluate(() => window.__verifies)));
  check(`κωδικός 8 ψηφίων, ${how}: κανένα σφάλμα στην οθόνη`, await p.locator('#email-code-err').count() === 0);
  await ctx.close();
}

// ── ΣΥΝΔΕΣΗ ΜΕ ΚΩΔΙΚΟ ΣΤΟ EMAIL ─────────────────────────────────────────────────
for (const unknown of [false, true]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 664 } });
  await ctx.addInitScript(() => { window.__mayHaveSession = false; });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(resolve('.e2e-signup/login.html')).href);
  await p.waitForSelector('#login-email');
  const ask = p.getByRole('button', { name: 'Σύνδεση με κωδικό στο email' });
  await ask.click();
  check('σύνδεση με κωδικό: χωρίς email λέγεται τι λείπει', await p.locator('[role="alert"]').count() === 1);
  if (unknown) await p.evaluate(() => { window.__otpError = { code: 'otp_disabled', message: 'Signups not allowed for otp' }; });
  await p.locator('#login-email').fill('maria@gmail.com');
  await ask.click();
  const shown = await p.waitForSelector('#email-code', { timeout: 4000 }).then(() => true).catch(() => false);
  check(`σύνδεση με κωδικό: ${unknown ? 'άγνωστο email, ίδια οθόνη' : 'ανοίγει το πεδίο'}`, shown);
  check('σύνδεση με κωδικό: δεν φτιάχνει λογαριασμό', await p.evaluate(() => window.__creates) === false);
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
  const sent = (p) => p.waitForSelector('#email-code', { timeout: 4000 }).then(() => true).catch(() => false);
  for (const [app, ua] of Object.entries(MOBILE)) {
    // Ένα πεδίο, κανένα password, το κουμπί ορατό χωρίς κύλιση.
    {
      const { ctx, p, sub } = await open(ua);
      check(`${app}: ένα μόνο πεδίο`, await p.locator('form input:visible').count() === 1);
      const b = await sub().boundingBox();
      check(`${app}: το κουμπί φαίνεται χωρίς κύλιση`, !!b && b.y + b.height <= 664, JSON.stringify(b));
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
      await sub().click();
      const hint = await p.locator('#su-email-hint').textContent({ timeout: 2000 }).catch(() => '');
      check(`${app}: gmail.con: «Μήπως εννοείς maria@gmail.com;»`, /Μήπως εννοείς\s*maria@gmail\.com;/.test(hint ?? ''), hint ?? '');
      check(`${app}: gmail.con: η εστίαση στο email`, await p.evaluate(() => document.activeElement?.id) === 'su-email');
      await p.waitForTimeout(300);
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
      await sub().click();
      const msg = await p.locator('#su-email-err').textContent({ timeout: 2000 }).catch(() => '');
      check(`${app}: ελληνικά στο email: «λατινικούς χαρακτήρες»`, /λατινικούς/.test(msg ?? ''), msg ?? '');
      await p.waitForTimeout(300);
      check(`${app}: ελληνικά στο email: τίποτα δεν στάλθηκε`, await p.evaluate(() => window.__signups ?? 0) === 0);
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
