// Ελεγχος κάθε ορατής συμβολοσειράς της ταινίας με το copyFails (scripts/marketing/shorts/qa.ts).
//   npx tsx docs/marketing/kamari/2026-12-18-nea-xronia/qa-copy.ts; echo "κωδικός: $?"
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { copyFails } from '../../../../scripts/marketing/shorts/qa';
const COPY = createRequire(import.meta.url)('./copy.js');
const facts = JSON.parse(readFileSync(new URL('./work/facts.json', import.meta.url), 'utf8'));
const C = COPY(facts);
const all: string[] = [C.listTitle, C.questionsTitle, ...C.list, ...C.questions, ...Object.values(C.caps as Record<string, string>).map((s) => s.replace(/\*/g, '')),
  C.trustSub, ...C.trust, C.demo, C.endTitle, C.endSub, C.cta, C.xmas.month, C.xmas.note, C.today.month,
  ...Object.values(C.stories as Record<string, Record<string, string>>).flatMap((o) => Object.values(o)).map((s) => s.replace(/\*/g, ''))];
const fails = all.flatMap((s) => copyFails(s, 'ταινία'));
for (const f of fails) console.log('✗', f);
console.log(fails.length ? `✗ ${fails.length} προβλήματα` : `✓ ${all.length} κείμενα χωρίς πρόβλημα`);
process.exit(fails.length ? 1 : 0);
