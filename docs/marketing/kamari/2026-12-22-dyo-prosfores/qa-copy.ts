// Ελεγχος κάθε ορατής συμβολοσειράς της ταινίας με το copyFails (scripts/marketing/shorts/qa.ts).
//   npx tsx docs/marketing/kamari/2026-12-22-dyo-prosfores/qa-copy.ts; echo "κωδικός: $?"
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { copyFails } from '../../../../scripts/marketing/shorts/qa';
const COPY = createRequire(import.meta.url)('./copy.js');
const facts = JSON.parse(readFileSync(new URL('./work/facts.json', import.meta.url), 'utf8'));
const C = COPY(facts);
const all: string[] = [...Object.values(C.caps as Record<string, string>), `${C.offer} ${C.offerA}`, C.offerSub, C.demoRates, C.demo,
  C.query, C.resTitle, C.resDesc, C.endTitle, C.endSub, C.cta, C.docTitle, C.docRate, C.docSign, C.docFine, C.docDept, C.docIntro, C.docSignBank, C.docValid, C.docFoot, C.tabSite, C.tabLogin, C.tabApp, ...C.docRows.flat()].map((s: string) => s.replace(/\*/g, ''));
const fails = all.flatMap((s) => copyFails(s, 'ταινία'));
for (const f of fails) console.log('✗', f);
console.log(fails.length ? `✗ ${fails.length} προβλήματα` : `✓ ${all.length} κείμενα χωρίς πρόβλημα`);
process.exit(fails.length ? 1 : 0);
