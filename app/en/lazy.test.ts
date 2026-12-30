// npx tsx app/en/lazy.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΝΕΝΑ ΒΑΡΥ COMPONENT ΠΕΛΑΤΗ ΣΤΑ ΚΟΙΝΑ ΚΟΜΜΑΤΙΑ ΤΟΥ ΔΙΑΝΟΜΕΑ
// ─────────────────────────────────────────────────────────────────────────
// Ο Turbopack δίνει σε κάθε component πελάτη μιας διαδρομής ΤΑ ΙΔΙΑ κομμάτια.
// Το app/en/[[...slug]]/page.tsx σερβίρει το /en, τους ελληνικούς οδηγούς, τους
// κόμβους, τον χάρτη και την είσοδο, οπότε ό,τι component πελάτη εισάγει
// στατικά μία από αυτές τις σελίδες το κατεβάζουν όλες (app/en/lazy.tsx,
// μέτρηση 22/12/2026: 1,04 MB ακατέργαστα σε κάθε οδηγό).
//
// Η δοκιμή διαβάζει τις εισαγωγές από τον διανομέα και κάτω, όπως ο bundler:
// ακολουθεί τα αρχεία του διακομιστή, σταματά στο πρώτο `'use client'` (το όριο)
// και από εκεί ακολουθεί τις ΣΤΑΤΙΚΕΣ εισαγωγές του πελάτη. Οι `import()` δεν
// ακολουθούνται: εκεί είναι ασύγχρονο κομμάτι. Δύο κανόνες:
//   1. Κανένα από τα modules που φορτώνει το app/en/lazy.tsx δεν φτάνει στατικά.
//   2. Ο κατάλογος των τιμολογίων ρεύματος (lib/energy/catalogue.ts) και ο
//      πελάτης του Supabase δεν φτάνουν στο κοινό πακέτο από κανέναν δρόμο.
// ═══════════════════════════════════════════════════════════════════════════
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = resolve(__dirname, '../..');
let failed = 0;
const ok = (name: string, cond: boolean, detail = '') => {
  if (cond) console.log(`  ✓ ${name}`);
  else { failed++; console.error(`  ✗ ${name}${detail ? `\n      ${detail}` : ''}`); }
};

function resolveSpec(spec: string, from: string): string | null {
  let base: string;
  if (spec.startsWith('@/')) base = join(ROOT, spec.slice(2));
  else if (spec.startsWith('.')) base = resolve(dirname(from), spec);
  else return null; // πακέτο του node_modules
  for (const ext of ['', '.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.tsx']) {
    const p = base + ext;
    if (existsSync(p) && !p.endsWith('/')) {
      try { readFileSync(p); return p; } catch { /* φάκελος */ }
    }
  }
  return null;
}

/** Οι στατικές εισαγωγές τιμών (όχι `import type`, όχι `import()`). */
function staticImports(file: string): string[] {
  const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const out: string[] = [];
  const re = /^\s*(import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/gm;
  for (const m of src.matchAll(re)) {
    if (m[2]) continue; // import type / export type
    // `import { type A, type B } from` μόνο με τύπους δεν φτάνει στο πακέτο.
    const names = m[3].replace(/[{}]/g, '').split(',').map(s => s.trim()).filter(Boolean);
    if (names.length && names.every(n => n.startsWith('type '))) continue;
    out.push(m[4]);
  }
  for (const m of src.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)) out.push(m[1]);
  return out;
}

const isClient = (file: string) => /^\s*['"]use client['"]/.test(readFileSync(file, 'utf8').replace(/^(\s*\/\/.*\n|\s*\/\*[\s\S]*?\*\/\s*)*/, ''));

/** Οι δύο διανομείς που προαποδίδουν: ό,τι ισχύει για τον έναν ισχύει και για τους αγγλικούς οδηγούς. */
const DISPATCHERS = [join(ROOT, 'app/en/[[...slug]]/page.tsx'), join(ROOT, 'app/en/guides/[[...slug]]/page.tsx')];

/** Τα modules που φτάνουν στο κοινό πακέτο πελάτη του διανομέα. */
function clientBundle(): Map<string, string> {
  const server = new Set<string>();
  const client = new Map<string, string>(); // module → από ποιο όριο πελάτη
  const walkClient = (f: string, boundary: string) => {
    if (client.has(f)) return;
    client.set(f, boundary);
    for (const s of staticImports(f)) { const r = resolveSpec(s, f); if (r) walkClient(r, boundary); }
  };
  const walkServer = (f: string) => {
    if (server.has(f)) return;
    if (isClient(f)) { walkClient(f, f); return; }
    server.add(f);
    for (const s of staticImports(f)) { const r = resolveSpec(s, f); if (r) walkServer(r); }
  };
  for (const d of DISPATCHERS) walkServer(d);
  return client;
}

const rel = (p: string) => relative(ROOT, p);
const bundle = clientBundle();
console.log(`Διανομέας: ${bundle.size} modules στο κοινό πακέτο πελάτη`);

console.log('\n1. Τα modules του app/en/lazy.tsx δεν φτάνουν στατικά');
const LAZY = join(ROOT, 'app/en/lazy.tsx');
const lazySrc = readFileSync(LAZY, 'utf8');
const lazyTargets = [...lazySrc.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)].map(m => resolveSpec(m[1], LAZY));
ok('το lazy.tsx φορτώνει τουλάχιστον τα 13 βαριά', lazyTargets.length >= 13, `βρέθηκαν ${lazyTargets.length}`);
// ΤΙ ΔΕΝ ΦΤΑΝΕΙ ΟΥΤΕ ΑΣΥΓΧΡΟΝΑ (27/12/2026): κάθε `import()` του διανομέα ανεβαίνει μαζί με τη
// συνάρτησή του. Φόρμες λογαριασμού και έρευνα ζουν στο app/ana/lazy.tsx, για τον δεύτερο διανομέα.
const accountForms = lazyTargets.filter(t => t && /app\/(login|signup|reset-password|erevna|ypanaxorisi)\//.test(t));
ok('καμία φόρμα λογαριασμού ή έρευνα στο lazy.tsx του /en', accountForms.length === 0, accountForms.map(t => rel(t!)).join(', '));
ok('ο διανομέας του /en δεν φτάνει στο app/ana/lazy.tsx', !bundle.has(join(ROOT, 'app/ana/lazy.tsx')));
for (const t of lazyTargets) {
  ok(`${t ? rel(t) : '(άλυτο)'} εκτός κοινού πακέτου`, !!t && !bundle.has(t), t && bundle.has(t) ? `μπαίνει από ${rel(bundle.get(t)!)}` : '');
}

console.log('\n2. Ο κατάλογος ρεύματος και ο πελάτης του Supabase εκτός κοινού πακέτου');
for (const heavy of ['lib/energy/catalogue.ts', 'lib/supabase/client.ts', 'lib/supabase/lazy.ts']) {
  const p = join(ROOT, heavy);
  ok(`${heavy} εκτός`, !bundle.has(p), bundle.has(p) ? `μπαίνει από ${rel(bundle.get(p)!)}` : '');
}

console.log('\n3. Η δοκιμή βλέπει το όριο (έλεγχος του ίδιου του ελέγχου)');
ok('το app/TocSpy.tsx των οδηγών είναι στο κοινό πακέτο', bundle.has(join(ROOT, 'app/TocSpy.tsx')));
ok('το ίδιο το app/en/lazy.tsx είναι στο κοινό πακέτο', bundle.has(LAZY));

if (failed) { console.error(`\n✗ ${failed} αποτυχίες`); process.exit(1); }
console.log('\n✓ όλα πράσινα');
