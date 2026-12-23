// npx tsx app/homeNav.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΣΥΝΔΕΣΜΟΣ ΤΗΣ ΚΕΦΑΛΙΔΑΣ ΛΕΕΙ ΠΟΥ ΠΑΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Το Lighthouse (έλεγχος SEO «link-text») κόβει σύνδεσμο με γενικό κείμενο.
// Η λίστα είναι η αγγλική του lighthouse/core/audits/seo/link-text.js (12.x),
// αντιγραμμένη εδώ. Στην παραγωγή (22/12/2026) το σύντομο «Start» της
// κεφαλίδας έριχνε το /en σε SEO 92.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Οι λέξεις ζουν στο `COPY` του app/HomeNav.tsx (το app/odigos/guides.test.ts
// τις διαβάζει από εκεί). Διαβάζεται η αγγλική γραμμή του.
const src = readFileSync(join(__dirname, 'HomeNav.tsx'), 'utf8');
const line = /^\s*en: \{([^\n]*)\},?$/m.exec(src)?.[1] ?? '';
const en = Object.fromEntries([...line.matchAll(/(\w+): '([^']*)'/g)].map(m => [m[1], m[2]]));

const GENERIC_EN = new Set([
  'click here', 'click this', 'go', 'here', 'information', 'learn more', 'more',
  'more info', 'more information', 'right here', 'read more', 'see more', 'start', 'this',
]);

let failed = 0;
const ok = (name: string, cond: boolean) => {
  if (cond) console.log(`  ✓ ${name}`);
  else { failed++; console.error(`  ✗ ${name}`); }
};

ok('βρέθηκε η αγγλική γραμμή της κεφαλίδας', Object.keys(en).length >= 6);
for (const key of ['how', 'pricing', 'accountants', 'guides', 'login', 'start'] as const) {
  const text = en[key] ?? '';
  ok(`en.${key} «${text}» δεν είναι γενικό κείμενο συνδέσμου`, !GENERIC_EN.has(text.trim().toLowerCase()));
}

if (failed) { console.error(`\n✗ ${failed} αποτυχίες`); process.exit(1); }
console.log('\n✓ όλα πράσινα');
