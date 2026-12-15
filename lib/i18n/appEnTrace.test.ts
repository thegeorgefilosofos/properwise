// npx tsx lib/i18n/appEnTrace.test.ts
//
// ΤΑ ΑΓΓΛΙΚΑ ΛΕΞΙΚΑ ΤΟΥ ΠΙΝΑΚΑ ΦΤΑΝΟΥΝ ΜΟΝΟ ΜΕ import(). Το next.config.ts κρατά
// έξω από τα ίχνη των συναρτήσεων τα κομμάτια SSR `lib_i18n_en_app_*` (2,42 MB
// ανά ανάπτυξη), γιατί στον διακομιστή οι φορτωτές του lib/i18n/appEn.tsx δεν
// τρέχουν ποτέ. Αυτό ισχύει όσο κανένα αρχείο έξω από τον φάκελο δεν εισάγει
// ΣΤΑΤΙΚΑ τιμή από το lib/i18n/en/app: τότε το κομμάτι θα φορτωνόταν μαζί με τη
// σελίδα και η εξαίρεση θα την έριχνε με «Cannot find module».
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (d ? `\n    ${d}` : '')) } };

const files = execFileSync('git', ['ls-files', 'app', 'components', 'lib'], { encoding: 'utf8' })
  .split('\n')
  .filter(f => /\.(ts|tsx|mjs|js)$/.test(f) && !/\.test\.tsx?$/.test(f) && !f.startsWith('lib/i18n/en/app/'));

// Εισαγωγή ή επανεξαγωγή ΤΙΜΗΣ προς το lib/i18n/en/app (με @/ ή σχετική διαδρομή).
// Το `import type` περνά· το `import(` (δυναμικό) δεν ταιριάζει, γιατί θέλει `from`.
// Η ρήτρα δεν περνά εισαγωγικά, ώστε να μην ενώσει δύο διαδοχικές εισαγωγές.
const VALUE_IMPORT = /^\s*(?:import|export)\s+(?!type\b)[^;'"]*?from\s+['"](?:@\/lib\/i18n\/en\/app|(?:\.\.?\/)+(?:[\w-]+\/)*en\/app)\//m;

// ΟΙ ΔΙΑΔΡΟΜΕΣ API ΕΠΙΤΡΕΠΟΝΤΑΙ. Οι χειριστές (`route.ts`) χτίζονται στο
// .next/server/chunks/, όχι στο chunks/ssr/ που αφορά η εξαίρεση: η Νόα
// (lib/assistant/noaLanguage.ts) και η εβδομαδιαία σύνοψη (lib/digest/weekly.ts)
// διαβάζουν εκεί τα αγγλικά τους κανονικά. Ελέγχεται λοιπόν ο ΓΡΑΦΟΣ: κανένα
// αρχείο που εισάγει στατικά λεξικό δεν φτάνει, από οποιονδήποτε δρόμο, σε
// σελίδα, διάταξη ή άλλο αρχείο του δέντρου σελίδων.
const SPEC = /^\s*(?:import|export)\s+(?!type\b)[^;'"]*?from\s+['"]([^'"]+)['"]/gm;
const EXT = ['', '.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.tsx'];
const known = new Set(files);
const resolve = (from: string, spec: string): string | null => {
  let base: string;
  if (spec.startsWith('@/')) base = spec.slice(2);
  else if (spec.startsWith('.')) base = new URL(spec, 'file:///' + from).pathname.slice(1);
  else return null;
  for (const e of EXT) if (known.has(base + e)) return base + e;
  return null;
};
const importers = new Map<string, string[]>();
const direct: string[] = [];
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  if (VALUE_IMPORT.test(src)) direct.push(f);
  for (const m of src.matchAll(SPEC)) {
    const to = resolve(f, m[1]);
    if (to) importers.set(to, [...(importers.get(to) ?? []), f]);
  }
}
const PAGE_TREE = /^app\/(?:.*\/)?(?:page|layout|template|not-found|error|global-error|loading|default)\.tsx?$/;
const reached = new Set<string>(direct);
const queue = [...direct];
const pages: string[] = [];
while (queue.length) {
  const f = queue.shift()!;
  if (PAGE_TREE.test(f)) pages.push(f);
  for (const up of importers.get(f) ?? []) if (!reached.has(up)) { reached.add(up); queue.push(up); }
}
ok('κανένα στατικό λεξικό του lib/i18n/en/app δεν φτάνει σε σελίδα', pages.length === 0,
  `${pages.join(', ')} ← ${direct.join(', ')}`);
ok('ο γράφος βλέπει τις γνωστές διαδρομές API', reached.has('app/api/anthropic/route.tsx'));

// Ο έλεγχος πιάνει αυτό που λέει ότι πιάνει.
ok('πιάνει @/ εισαγωγή', VALUE_IMPORT.test(`import { SHELL_EN } from '@/lib/i18n/en/app/shell';`));
ok('πιάνει σχετική εισαγωγή', VALUE_IMPORT.test(`import { SHELL_EN } from './en/app/shell';`));
ok('πιάνει επανεξαγωγή', VALUE_IMPORT.test(`export { SHELL_EN } from '@/lib/i18n/en/app/shell';`));
ok('αφήνει το import type', !VALUE_IMPORT.test(`import type { SHELL_EN } from './en/app/shell';`));
ok('αφήνει το δυναμικό import()', !VALUE_IMPORT.test(`  shell: () => import('./en/app/shell').then(m => m.SHELL_EN),`));

// ── ΟΙ ΦΟΡΤΩΤΕΣ ΤΡΕΧΟΥΝ ΜΟΝΟ ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ ────────────────────────────────
// Η εξαίρεση στέκει γιατί κανένας δρόμος δεν τρέχει τα `import()` των λεξικών
// στον διακομιστή. Τρεις κανόνες κρατούν αυτούς τους δρόμους εκεί που είναι:
//   1. `import()` λεξικού μόνο στο `LOADERS` του lib/i18n/appEn.tsx·
//   2. `loadAppEn` μόνο μέσα στο appEn.tsx: ορισμός, `useEffect` του `useAppEn`,
//      `keys.map(loadAppEn)` του `withAppEn`, που φυλάει το `pageIsEn()`·
//   3. κάθε `withAppEn(` μέσα σε `dynamic(...)` με `ssr: false`.
const APP_EN = 'lib/i18n/appEn.tsx';
const DYN_DICT = /import\(\s*['"`][^'"`]*\ben\/app\//;
const dynImports = (f: string, src: string): string[] =>
  f === APP_EN ? [] : src.split('\n').flatMap((l, i) => (DYN_DICT.test(l) ? [`${f}:${i + 1}`] : []));

const LOAD_OK = [/^export function loadAppEn\(key: AppEnKey\)/, /useEffect\(\(\) => \{ if \(en\) void loadAppEn\(key\); \}/, /keys\.map\(loadAppEn\)/];
const loadCalls = (f: string, src: string): string[] =>
  src.split('\n').flatMap((l, i) => {
    if (!/\bloadAppEn\b/.test(l) || /^\s*(\/\/|\*)/.test(l)) return [];
    if (f === APP_EN && LOAD_OK.some(r => r.test(l.trim()))) return [];
    return [`${f}:${i + 1}`];
  });

/** Το κείμενο από το `(` στη θέση `open` ως το ταιριαστό `)`, ή ως το τέλος. */
const balanced = (src: string, open: number): string => {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '(') depth++;
    else if (src[i] === ')' && --depth === 0) return src.slice(open, i + 1);
  }
  return src.slice(open);
};
const withoutSsrFalse = (f: string, src: string): string[] => {
  if (f === APP_EN) return [];
  const out: string[] = [];
  for (const m of src.matchAll(/\bwithAppEn\(/g)) {
    const line = src.slice(0, m.index).split('\n').length;
    const before = src.slice(0, m.index);
    const dyn = /\bdynamic\(\s*$/.exec(before);
    if (!dyn) { out.push(`${f}:${line} (έξω από dynamic)`); continue; }
    const args = balanced(src, dyn.index + 'dynamic'.length);
    const opts = args.slice(1 + balanced(src, m.index! + 'withAppEn'.length).length + 'withAppEn'.length);
    if (!/\bssr\s*:\s*false\b/.test(opts)) out.push(`${f}:${line} (χωρίς ssr: false)`);
  }
  return out;
};

const all = files.map(f => [f, readFileSync(f, 'utf8')] as const);
const bad1 = all.flatMap(([f, s]) => dynImports(f, s));
const bad2 = all.flatMap(([f, s]) => loadCalls(f, s));
const bad3 = all.flatMap(([f, s]) => withoutSsrFalse(f, s));
ok('import() λεξικού μόνο στο lib/i18n/appEn.tsx', bad1.length === 0, bad1.join(', '));
ok('loadAppEn μόνο μέσα στο appEn.tsx (useAppEn, withAppEn)', bad2.length === 0, bad2.join(', '));
ok('κάθε withAppEn( μέσα σε dynamic(..., { ssr: false })', bad3.length === 0, bad3.join(', '));
ok('ο κανόνας 3 βλέπει τις γνωστές χρήσεις', all.filter(([, s]) => /\bwithAppEn\(/.test(s)).length >= 3);
ok('ο κανόνας 2 βλέπει το appEn.tsx', /keys\.map\(loadAppEn\)/.test(readFileSync(APP_EN, 'utf8')));

// Φυτεμένα σφάλματα: κάθε κανόνας κοκκινίζει στο δικό του.
const X = 'app/x/Tab.tsx';
ok('κανόνας 1: πιάνει import() με @/', dynImports(X, `const d = await import('@/lib/i18n/en/app/plan');`).length === 1);
ok('κανόνας 1: πιάνει import() σχετικό', dynImports(X, `load: () => import("../../lib/i18n/en/app/shell")`).length === 1);
ok('κανόνας 1: αφήνει άλλο import()', dynImports(X, `() => import('./TabPlan')`).length === 0);
ok('κανόνας 2: πιάνει loadAppEn έξω από το appEn.tsx', loadCalls(X, `void loadAppEn('plan');`).length === 1);
ok('κανόνας 2: πιάνει άγνωστη κλήση μέσα στο appEn.tsx', loadCalls(APP_EN, `export const preload = () => loadAppEn('shell');`).length === 1);
ok('κανόνας 2: αφήνει τον ορισμό', loadCalls(APP_EN, `export function loadAppEn(key: AppEnKey): Promise<void> {`).length === 0);
ok('κανόνας 3: πιάνει dynamic χωρίς ssr: false', withoutSsrFalse(X, `const T = dynamic(withAppEn(['plan'], () => import('./TabPlan')), { loading: W });`).length === 1);
ok('κανόνας 3: πιάνει dynamic χωρίς επιλογές', withoutSsrFalse(X, `const T = dynamic(withAppEn(['plan'], () => import('./TabPlan')));`).length === 1);
ok('κανόνας 3: πιάνει withAppEn έξω από dynamic', withoutSsrFalse(X, `const load = withAppEn(['plan'], () => import('./TabPlan'));`).length === 1);
ok('κανόνας 3: δεν μπερδεύει ssr: false μέσα στον φορτωτή', withoutSsrFalse(X, `const T = dynamic(withAppEn(['plan'], () => import('./TabPlan').then(m => ({ ssr: false, ...m }))), { loading: W });`).length === 1);
ok('κανόνας 3: αφήνει τη σωστή μορφή', withoutSsrFalse(X, `const T = dynamic(withAppEn(['plan', 'errors'], () => import('./TabPlan')), { loading: TabWait, ssr: false });`).length === 0);

// Η εξαίρεση υπάρχει ακόμη στο next.config.ts· χωρίς αυτήν η δοκιμή δεν έχει λόγο.
ok('next.config.ts: η εξαίρεση των lib_i18n_en_app_*', readFileSync('next.config.ts', 'utf8').includes(`'.next/server/chunks/ssr/lib_i18n_en_app_*'`));

console.log(`appEnTrace: ${pass} ✓, ${fail} ✗`);
if (fail) process.exit(1);
