// npx tsx lib/seo/rootIcons.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΕΙΚΟΝΙΔΙΟ ΤΟΥ iOS ΚΑΙ ΣΤΗ ΡΙΖΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΒΡΕΘΗΚΕ (σάρωση της παραγωγής, 22/12/2026). Το `<link rel="apple-touch-icon">`
// δείχνει στο /icons/apple-touch-icon.png (app/layout.tsx), αλλά το Safari, οι
// προεπισκοπήσεις συνδέσμων (iMessage, Slack) και αρκετοί σαρωτές ζητούν και
// τη σταθερή διεύθυνση /apple-touch-icon.png χωρίς να διαβάσουν το HTML. Εκεί
// η παραγωγή έδινε 404 (το ίδιο το /apple-touch-icon-precomposed.png).
//
// Τα δύο αρχεία της ρίζας είναι αντίγραφα αυτού που φτιάχνει το
// scripts/build-brand-icons.mjs, που τα γράφει μαζί· εδώ φυλάγεται να μην
// αποκλίνουν.
// ═══════════════════════════════════════════════════════════════════════════
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(__dirname, '../..');
const SOURCE = join(ROOT, 'public/icons/apple-touch-icon.png');
let failed = 0;
for (const name of ['apple-touch-icon.png', 'apple-touch-icon-precomposed.png']) {
  const p = join(ROOT, 'public', name);
  const same = existsSync(p) && readFileSync(p).equals(readFileSync(SOURCE));
  if (same) console.log(`  ✓ public/${name} ίδιο με το public/icons/apple-touch-icon.png`);
  else { failed++; console.error(`  ✗ public/${name} λείπει ή διαφέρει από το public/icons/apple-touch-icon.png`); }
}
if (failed) process.exit(1);
