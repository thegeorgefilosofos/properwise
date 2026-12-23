// ═══════════════════════════════════════════════════════════════════════════
// ΓΡΑΦΕΙ ΤΑ ΣΤΑΤΙΚΑ ΑΡΧΕΙΑ ΓΙΑ ΜΗΧΑΝΕΣ: public/humans.txt, public/odigos/feed.xml,
// public/llms-full.txt
// ─────────────────────────────────────────────────────────────────────────
// Δεν φυλάει, ΓΡΑΦΕΙ. Οτι τα αρχεία συμφωνούν με τον κώδικα (lib/seo/humans.ts,
// lib/seo/feed.ts, lib/seo/llmsFull.ts) το φυλάει το app/siteCatalog.test.ts. Στατικά και όχι
// διαδρομές του app/, γιατί κάθε διαδρομή ανεβαίνει ως δική της συνάρτηση
// (scripts/server-weight.mjs, docs/perf/server.json).
//   npx tsx scripts/machine-files.ts
// ═══════════════════════════════════════════════════════════════════════════
import { mkdirSync, writeFileSync } from 'node:fs';
import { humansText } from '../lib/seo/humans';
import { guidesFeed } from '../lib/seo/feed';
import { llmsFullText } from '../lib/seo/llmsFull';
import { shareIndexEntries } from '../app/og/shareCards';

const MACHINE_FILES = { 'public/humans.txt': humansText, 'public/odigos/feed.xml': guidesFeed, 'public/llms-full.txt': llmsFullText } as const;

mkdirSync('public/odigos', { recursive: true });
for (const [path, make] of Object.entries(MACHINE_FILES)) {
  writeFileSync(path, make());
  console.log(`✓ ${path}`);
}

// ΤΟ ΕΥΡΕΤΗΡΙΟ ΤΩΝ ΚΑΡΤΩΝ ΚΟΙΝΟΠΟΙΗΣΗΣ (22/12/2026). Το διαβάζουν οι σελίδες
// (app/og/share.ts) ώστε να μην κουβαλούν τον κατάλογο· το ελέγχει το
// app/og/version.test.ts.
const SHARE_INDEX_FILE = 'app/og/shareIndex.ts';
writeFileSync(SHARE_INDEX_FILE, `// Παράγεται από το scripts/machine-files.ts (app/og/shareCards.ts). Μην το γράφεις με το χέρι.
// Το ελέγχει το app/og/version.test.ts· για κάθε κάρτα το αποτύπωμα του περιεχομένου και το alt.
import type { ShareCard } from './shareCards';

export const SHARE_INDEX: Record<string, { d?: string; c?: Omit<ShareCard, 'year'>; alt: string }> = ${JSON.stringify(shareIndexEntries(), null, 2)};
`);
console.log(`✓ ${SHARE_INDEX_FILE}`);
