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

// Η εξαίρεση υπάρχει ακόμη στο next.config.ts· χωρίς αυτήν η δοκιμή δεν έχει λόγο.
ok('next.config.ts: η εξαίρεση των lib_i18n_en_app_*', readFileSync('next.config.ts', 'utf8').includes(`'.next/server/chunks/ssr/lib_i18n_en_app_*'`));

console.log(`appEnTrace: ${pass} ✓, ${fail} ✗`);
if (fail) process.exit(1);
