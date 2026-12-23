// npx tsx lib/seo/websiteRef.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΕΝΑΣ ΙΣΤΟΤΟΠΟΣ ΣΤΟ ΣΧΗΜΑ: ΚΑΘΕ `isPartOf` ΔΕΙΧΝΕΙ ΣΤΟ `WEBSITE_ID`
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΒΡΕΘΗΚΕ (σάρωση της παραγωγής, 22/12/2026). Οι κόμβοι θεμάτων (/thema/*),
// ο /xartis και ο /en/sitemap έγραφαν μέσα στο `isPartOf` δικό τους `WebSite`
// χωρίς `@id` και χωρίς `name` (στον αγγλικό χάρτη και με διεύθυνση /en). Για
// τη μηχανή είναι δεύτερος, ανώνυμος ιστότοπος δίπλα στο `#website` της
// αρχικής, που κρατά το όνομα και τις γραφές του (lib/seo/organization.ts). Οι
// υπόλοιπες σελίδες ήδη γράφουν `isPartOf: { '@id': WEBSITE_ID }`.
//
// Ο ΚΑΝΟΝΑΣ: κόμβος `'@type': 'WebSite'` γράφεται μόνο στο websiteNode().
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = resolve(__dirname, '../..');
const HOME = 'lib/seo/organization.ts';

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

const offenders: string[] = [];
for (const dir of ['app', 'lib', 'components']) {
  for (const f of walk(join(ROOT, dir))) {
    const r = relative(ROOT, f);
    if (r === HOME) continue;
    const src = readFileSync(f, 'utf8');
    src.split('\n').forEach((line, i) => {
      if (/['"]@type['"]\s*:\s*['"]WebSite['"]/.test(line)) offenders.push(`${r}:${i + 1}: ${line.trim()}`);
    });
  }
}

if (offenders.length) {
  console.error(`✗ κόμβος WebSite έξω από το ${HOME} (γράψε isPartOf: { '@id': WEBSITE_ID }):`);
  for (const o of offenders) console.error('    ' + o);
  process.exit(1);
}
console.log(`✓ ο μόνος κόμβος WebSite είναι το websiteNode() του ${HOME}`);
