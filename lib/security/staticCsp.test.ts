// npx tsx lib/security/staticCsp.test.ts
//
// ΣΤΑΤΙΚΗ ΣΕΛΙΔΑ ΚΑΤΩ ΑΠΟ CSP ΜΕ NONCE ΔΕΝ ΤΡΕΧΕΙ ΚΑΝΕΝΑ ΣΕΝΑΡΙΟ. Και δεν
// φαίνεται πουθενά πριν από την παραγωγή: το χτίσιμο περνά, η σελίδα ανοίγει,
// το HTML είναι σωστό, απλώς τίποτα δεν ενυδατώνεται. Το αντίστροφο λάθος
// είναι ήσυχο με άλλον τρόπο: σελίδα με στοιχεία χρήστη που παίρνει τη στατική
// CSP χάνει το nonce της χωρίς να σπάσει τίποτα.
//
// Εδώ ελέγχεται, χωρίς χτίσιμο, ότι οι δύο αποφάσεις μένουν μία:
//   · κάθε σελίδα του app/ είναι ή στον στατικό κατάλογο ή στις σελίδες ανά
//     αίτημα του lib/security/staticCsp.ts, ποτέ σε κανέναν και ποτέ στους δύο·
//   · σελίδα ανά αίτημα διαβάζει το αίτημα (αλλιώς θα προαποδιδόταν)·
//   · στατική σελίδα δεν το διαβάζει (αλλιώς θα έτρεχε συνάρτηση σε κάθε επίσκεψη)·
//   · η ρίζα δεν διαβάζει το αίτημα (αλλιώς ΚΑΜΙΑ σελίδα δεν μένει στατική).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { isPerRequestPath, isStaticPublicPath, prerenderedKey, PER_REQUEST_DISPATCHED, perRequestRewrites, sessionHomeInternal } from './staticCsp';
import { publicPathOf, localeOfPath, PER_REQUEST_PREFIX } from '@/lib/i18n/locale';
import { HEAD_SCRIPTS } from '@/app/headScripts';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const isStatic = isStaticPublicPath;
const throws = (f: () => unknown): boolean => { try { f(); return false; } catch { return true; } };
ok('το κλειδί σελίδας ανά αίτημα σταματά το χτίσιμο του διανομέα που προαποδίδει',
  throws(() => prerenderedKey('/en/login')) && prerenderedKey('/en/pricing') === '/en/pricing');

// ── ΟΙ ΣΕΛΙΔΕΣ ΤΟΥ app/ ──────────────────────────────────────────────────
const DISPATCHERS = new Set(['app/en/[[...slug]]/page.tsx', 'app/en/guides/[[...slug]]/page.tsx', 'app/ana/[[...slug]]/page.tsx']);
function pages(dir = 'app'): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = join(dir, e.name).replace(/\\/g, '/');
    if (e.isDirectory()) return e.name.startsWith('_') || p === 'app/api' ? [] : pages(p);
    return e.name === 'page.tsx' && !DISPATCHERS.has(p) ? [p] : [];
  });
}
/** Η διεύθυνση της σελίδας, με «x» στη θέση κάθε δυναμικού τμήματος. */
const routeOf = (file: string): string =>
  '/' + dirname(file).split('/').slice(1).map(seg => (seg.startsWith('[') ? 'x' : seg)).join('/');
/** Η σελίδα και κάθε layout από πάνω της, εκτός από τη ρίζα. */
function chain(file: string): string {
  const out = [readFileSync(file, 'utf8')];
  for (let d = dirname(file); d !== 'app'; d = dirname(d)) {
    const l = join(d, 'layout.tsx');
    if (existsSync(l)) out.push(readFileSync(l, 'utf8'));
  }
  return out.join('\n');
}
/** Ανάγνωση του αιτήματος: ό,τι κρατά τη σελίδα σε απόδοση ανά αίτημα. */
const READS_REQUEST = /<DocLang\b|requestLocale\(|perRequest\(|createClient\(|dynamic = 'force-dynamic'/;

const all = pages();
ok('βρέθηκαν οι σελίδες του app/', all.length > 30);
for (const file of all) {
  const route = routeOf(file);
  const per = isPerRequestPath(route), st = isStatic(route);
  ok(`${file}: ούτε στατική ούτε ανά αίτημα στο lib/security/staticCsp.ts`, per || st);
  ok(`${file}: και στατική και ανά αίτημα`, !(per && st));
  if (per) ok(`${file}: σελίδα ανά αίτημα που δεν διαβάζει το αίτημα (θα προαποδιδόταν χωρίς nonce)`, READS_REQUEST.test(chain(file)));
  if (st) ok(`${file}: στατική σελίδα που διαβάζει το αίτημα (θα έτρεχε συνάρτηση σε κάθε επίσκεψη)`, !READS_REQUEST.test(chain(file)));
}

// ── Η ΡΙΖΑ ───────────────────────────────────────────────────────────────
const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const layout = strip(readFileSync('app/layout.tsx', 'utf8'));
ok('η ρίζα δεν εισάγει next/headers', !/next\/headers/.test(layout));
ok('η ρίζα δεν διαβάζει headers() ούτε cookies()', !/\b(headers|cookies|connection)\(\)/.test(layout));
ok('η ρίζα δεν είναι async', /export default function RootLayout/.test(layout));
const notFound = strip(readFileSync('app/not-found.tsx', 'utf8'));
ok('η σελίδα «δεν βρέθηκε» δεν διαβάζει το αίτημα (αποδίδεται μέσα σε ΚΑΘΕ σελίδα)',
  !/<DocLang\b|requestLocale\(|perRequest\(|createClient\(|headers\(\)|cookies\(\)/.test(notFound));
ok('αλλά η δική της διαδρομή αποδίδεται ανά αίτημα: διεύθυνση που δεν υπάρχει παίρνει nonce',
  /export const dynamic = 'force-dynamic';/.test(notFound));
ok('τα σενάρια του <head> γράφονται από το HEAD_SCRIPTS, χωρίς nonce',
  /HEAD_SCRIPTS\.map\(/.test(layout) && !/nonce=/.test(layout));
ok('τέσσερα σενάρια, κανένα κενό, κανένα που να κλείνει μόνο του την ετικέτα',
  HEAD_SCRIPTS.length === 4 && HEAD_SCRIPTS.every(s => s.trim().length > 0 && !/<\/script/i.test(s)));

// ── ΟΙ ΔΥΟ ΔΙΑΝΟΜΕΙΣ ─────────────────────────────────────────────────────
const anaKeys = [...readFileSync('app/ana/[[...slug]]/page.tsx', 'utf8').matchAll(/^\s*\['([^']+)',\s*\{\s*view:/gm)].map(m => m[1]);
ok('ο δεύτερος διανομέας έχει κατάλογο', anaKeys.length >= PER_REQUEST_DISPATCHED.length + 2);
for (const p of PER_REQUEST_DISPATCHED) {
  ok(`${p}: στο next.config.ts αλλά όχι στον δεύτερο διανομέα (η διεύθυνση θα έδινε 404)`, anaKeys.includes(p));
  ok(`${p}: παίρνει CSP με nonce`, isPerRequestPath(p));
}
for (const k of anaKeys) {
  ok(`${k}: στον δεύτερο διανομέα χωρίς να είναι σελίδα ανά αίτημα ή αρχική`, isPerRequestPath(k) || sessionHomeInternal(k) !== undefined);
}
ok('ο δεύτερος διανομέας ζητά απόδοση ανά αίτημα', /await perRequest\(\)/.test(readFileSync('app/ana/[[...slug]]/page.tsx', 'utf8')));
const enSrc = readFileSync('app/en/[[...slug]]/page.tsx', 'utf8');
const enKeys = [...enSrc.matchAll(/^\s*\['(\/en[^']*)',\s*\{\s*view:/gm)].map(m => m[1]);
ok('ο διανομέας του /en έχει κατάλογο', enKeys.length > 20);
for (const k of enKeys) ok(`${k}: σελίδα ανά αίτημα στον διανομέα που προαποδίδει`, isStatic(k));
ok('ο διανομέας του /en προαποδίδει και ελέγχει κάθε κλειδί', /generateStaticParams/.test(enSrc) && /prerenderedKey\(key\)/.test(enSrc));
ok('και δεν διαβάζει το αίτημα', !/perRequest\(|requestLocale\(/.test(strip(enSrc)));
// Ο διανομέας των αγγλικών οδηγών (29/12/2026): οι ίδιοι όροι.
const guideSrc = readFileSync('app/en/guides/[[...slug]]/page.tsx', 'utf8');
const guideKeys = [...guideSrc.matchAll(/^\s*\['(\/en\/guides[^']*)',\s*\{\s*view:/gm)].map(m => m[1]);
ok('ο διανομέας των αγγλικών οδηγών έχει κατάλογο', guideKeys.length > 20);
for (const k of guideKeys) ok(`${k}: στατική και μόνο στον δικό του διανομέα`, isStatic(k) && !enKeys.includes(k));
ok('ο διανομέας των αγγλικών οδηγών προαποδίδει, ελέγχει κάθε κλειδί και δεν διαβάζει το αίτημα',
  /generateStaticParams/.test(guideSrc) && /prerenderedKey\(key\)/.test(guideSrc) && !/perRequest\(|requestLocale\(/.test(strip(guideSrc)));

// ── ΟΙ ΕΣΩΤΕΡΙΚΕΣ ΔΙΑΔΡΟΜΕΣ ──────────────────────────────────────────────
ok('rewrites: κάθε σελίδα του δεύτερου διανομέα στο πρόθεμά του',
  perRequestRewrites().every(r => r.destination === PER_REQUEST_PREFIX + r.source && publicPathOf(r.destination) === r.source));
ok('η αρχική με συνεδρία: / και /en, τίποτε άλλο',
  sessionHomeInternal('/') === '/ana' && sessionHomeInternal('/en') === '/ana/en' && sessionHomeInternal('/paketa') === undefined);
ok('η εσωτερική διαδρομή γυρίζει στη διεύθυνση του επισκέπτη',
  publicPathOf('/ana') === '/' && publicPathOf('/ana/en') === '/en' && publicPathOf('/ana/en/login') === '/en/login'
  && publicPathOf('/en/_odigos/x') === '/odigos/x' && publicPathOf('/en/pricing') === '/en/pricing' && publicPathOf('/anaprosarmogi-enoikiou') === '/anaprosarmogi-enoikiou');
ok('ελληνική σελίδα του διανομέα μένει ελληνική και στο χτίσιμο',
  localeOfPath('/en/_xartis') === 'el' && localeOfPath('/en/_odigos/x') === 'el' && localeOfPath('/en') === 'en' && localeOfPath('/en/pricing') === 'en');
ok('η εσωτερική διαδρομή παίρνει την πολιτική της δημόσιας',
  isPerRequestPath('/ana/en/login') && !isPerRequestPath('/en/_xartis') && isStatic('/en/_xartis') && !isStatic('/en/_erevna'));

// ── ΤΙ ΠΑΙΡΝΕΙ NONCE ΚΑΙ ΤΙ ΟΧΙ ──────────────────────────────────────────
for (const p of ['/dashboard', '/dashboard/paroxoi', '/login', '/signup', '/reset-password', '/tameio', '/ypanaxorisi',
  '/accountant/workspace', '/accountant/abc', '/portal/abc', '/checkin/abc', '/plirosa/abc', '/unsubscribe/abc',
  '/epivevaiosi-email/abc', '/verify', '/verify/abc', '/doro/abc', '/logistis/abc', '/offline', '/api/x', '/auth/callback',
  '/en/login', '/en/signup', '/en/reset-password', '/en/withdrawal', '/erevna', '/login/']) {
  ok(`${p}: σελίδα με στοιχεία χρήστη χωρίς nonce`, isPerRequestPath(p) && !isStatic(p));
}
for (const p of ['/', '/en', '/paketa', '/odigos', '/odigos/x', '/en/pricing', '/en/guides/x', '/ypologismos-enfia', '/prothesmies/2027-01', '/thema/x', '/xartis', '/paketa/']) {
  ok(`${p}: δημόσια σελίδα εκτός στατικού καταλόγου`, isStatic(p) && !isPerRequestPath(p));
}
ok('διεύθυνση που δεν υπάρχει: εκτός στατικού καταλόγου, άρα nonce', !isStatic('/den-yparxei') && !isStatic('/dashboard/den-yparxei'));

// ── Ο ΔΙΑΜΕΣΟΛΑΒΗΤΗΣ ─────────────────────────────────────────────────────
const proxy = readFileSync('proxy.ts', 'utf8');
ok('η στατική πολιτική δεν έχει nonce ούτε strict-dynamic (θα ακύρωναν το unsafe-inline)',
  /const STATIC_SCRIPT_SRC = "script-src 'self' 'unsafe-inline'";/.test(proxy));
ok('η πολιτική με nonce δεν έχει unsafe-inline',
  /`script-src 'self' 'nonce-\$\{nonce\}' \$\{hashes\} 'strict-dynamic'\$\{TURNSTILE_ORIGIN\}`/.test(proxy));
ok('ποια από τις δύο, το κρίνει ο στατικός κατάλογος και η αρχική με συνεδρία',
  /const staticPage = !sessionHome && isStaticPublicPath\(pagePath\);/.test(proxy));
ok('το nonce περνά στο αίτημα μόνο σε σελίδα ανά αίτημα', /if \(isProd && !staticPage\) \{\s*requestHeaders\.set\("x-nonce", nonce\);/.test(proxy));
ok('αλλιώς σβήνεται, ώστε να μην το ορίζει ο επισκέπτης', /requestHeaders\.delete\("x-nonce"\);\s*requestHeaders\.delete\("Content-Security-Policy"\);/.test(proxy));
ok('οι κατακερματισμοί βγαίνουν από το HEAD_SCRIPTS', /HEAD_SCRIPTS\.map\(async/.test(proxy) && /crypto\.subtle\.digest\("SHA-256"/.test(proxy));

console.log(fail === 0 ? `✓ staticCsp: ${pass} έλεγχοι πέρασαν` : `✗ staticCsp: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);
