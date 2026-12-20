// Ελεγχος κάθε ορατής συμβολοσειράς της ταινίας με το copyFails (scripts/marketing/shorts/qa.ts).
//   npx tsx docs/marketing/kamari/2026-12-19-teleutaio-savvato/qa-copy.ts; echo "κωδικός: $?"
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { copyFails } from '../../../../scripts/marketing/shorts/qa';
const COPY = createRequire(import.meta.url)('./copy.js');
const facts = JSON.parse(readFileSync(new URL('./work/facts.json', import.meta.url), 'utf8'));
const C = COPY(facts);
const all: string[] = [C.clockFrom, C.clockTo, C.day, ...Object.values(C.caps as Record<string, string>).map((s) => s.replace(/\*/g, '')),
  C.demo, C.endTitle, C.endSub, C.ctaLine.replace(/\*/g, ''), C.cta,
  C.coverKicker, C.coverTitle.replace(/\*/g, ''), C.notifFrom, C.notifWhen, C.notifText,
  C.stories.s1.kicker, C.stories.s1.title, C.stories.s2.title, C.stories.s2.sub, C.stories.s3.title, C.stories.thumb.title].map((s: string) => s.replace(/\*/g, ''));
const fails = all.flatMap((s) => copyFails(s, 'ταινία'));
for (const f of fails) console.log('✗', f);
for (const s of all) console.log('·', s);
console.log(fails.length ? `✗ ${fails.length} προβλήματα` : `✓ ${all.length} κείμενα χωρίς πρόβλημα`);
process.exit(fails.length ? 1 : 0);
