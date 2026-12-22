// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΚΔΟΣΗ ΤΟΥ ΣΧΕΔΙΟΥ ΤΩΝ ΚΑΡΤΩΝ ΚΟΙΝΟΠΟΙΗΣΗΣ, ΑΠΟ ΤΑ ΙΔΙΑ ΤΑ ΑΡΧΕΙΑ
// ─────────────────────────────────────────────────────────────────────────
// Το WhatsApp, το Viber, το LinkedIn και το Facebook κρατούν την προεπισκόπηση
// ανά διεύθυνση εικόνας. Το /og/home άλλαξε σχέδιο και ο σύνδεσμος του
// properwise.gr έδειχνε για εβδομάδες την παλιά κάρτα (22/12/2026). Η διεύθυνση
// της εικόνας παίρνει έτσι `?v=` που αλλάζει όποτε αλλάζει η εικόνα.
//
// ΤΙ ΜΕΤΡΑΕΙ. Κάθε αρχείο του έργου που διαβάζει το σχέδιο (app/og/frame.tsx,
// app/og/homeFrame.tsx και ό,τι εισάγουν, μεταβατικά) και οι γραμματοσειρές
// του app/og/fonts. Κανένας κατάλογος με το χέρι: μια νέα εισαγωγή μπαίνει
// μόνη της στο άθροισμα. Το περιεχόμενο κάθε κάρτας (τίτλος, γεγονότα, το ποσό
// της αρχικής) προστίθεται χωριστά, ανά κάρτα, στο app/og/version.ts.
//
// ΤΡΕΧΕΙ ΜΟΝΟ ΣΤΟ ΧΤΙΣΙΜΟ. Το καλεί το next.config.ts και το αποτέλεσμα
// μπαίνει στον κώδικα ως `process.env.OG_FRAME_HASH`. Καμία σελίδα δεν το
// εισάγει: θέλει τον δίσκο.
// ═══════════════════════════════════════════════════════════════════════════
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

/** Τα αρχεία που ζωγραφίζουν τις κάρτες· από εδώ ξεκινά η αναζήτηση. */
export const OG_FRAME_ENTRIES = ['app/og/frame.tsx', 'app/og/homeFrame.tsx'] as const;
/** Ό,τι διαβάζεται από τον δίσκο και όχι με εισαγωγή. */
export const OG_FRAME_ASSET_DIRS = ['app/og/fonts'] as const;

const EXTS = ['', '.ts', '.tsx', '.mjs', '.js', '/index.ts', '/index.tsx'];
// Οι εισαγωγές μόνο τύπων (`import type`) δεν ζωγραφίζουν τίποτα και μένουν έξω.
const SPEC = /(?:import|export)\s+(?!type\s)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

function resolveLocal(root: string, from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith('@/')) base = join(root, spec.slice(2));
  else if (spec.startsWith('.')) base = resolve(dirname(from), spec);
  else return null;
  for (const e of EXTS) {
    const p = base + e;
    if (existsSync(p) && statSync(p).isFile()) return p;
  }
  return null;
}

/** Τα αρχεία του έργου που φτάνει το σχέδιο, ταξινομημένα, σχετικά με τη ρίζα. */
export function ogFrameFiles(root: string = process.cwd()): string[] {
  const seen = new Set<string>();
  const stack = OG_FRAME_ENTRIES.map(f => join(root, f)).filter(f => existsSync(f));
  while (stack.length) {
    const f = stack.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(SPEC)) {
      const p = resolveLocal(root, f, m[1] ?? m[2]);
      if (p && !seen.has(p)) stack.push(p);
    }
  }
  for (const d of OG_FRAME_ASSET_DIRS) {
    const dir = join(root, d);
    if (!existsSync(dir)) continue;
    for (const n of readdirSync(dir)) seen.add(join(dir, n));
  }
  return [...seen].map(f => relative(root, f)).sort();
}

/** Δέκα δεκαεξαδικά από το SHA-256 όλων των αρχείων του σχεδίου. */
export function ogFrameHash(root: string = process.cwd()): string {
  const h = createHash('sha256');
  for (const f of ogFrameFiles(root)) {
    h.update(f);
    h.update('\0');
    h.update(readFileSync(join(root, f)));
    h.update('\0');
  }
  return h.digest('hex').slice(0, 10);
}
