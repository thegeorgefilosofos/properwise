// Ελεγχος των κειμένων των stories με το copyFails (scripts/marketing/shorts/qa.ts).
//   npx tsx docs/marketing/kamari/2026-12-22-dyo-prosfores/qa-stories.ts; echo "κωδικός: $?"
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { copyFails } from '../../../../scripts/marketing/shorts/qa';
const STORIES = createRequire(import.meta.url)('./stories-copy.js');
const facts = JSON.parse(readFileSync(new URL('./work/facts.json', import.meta.url), 'utf8'));
const flat = (v: unknown): string[] => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(flat) : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : [];
const all = [...flat(STORIES(facts)), STORIES.demo].map((s) => s.replace(/\*/g, '').replace(/\n/g, ' '));
const fails = all.flatMap((s) => copyFails(s, 'stories'));
for (const f of fails) console.log('✗', f);
console.log(fails.length ? `✗ ${fails.length} προβλήματα` : `✓ ${all.length} κείμενα χωρίς πρόβλημα`);
process.exit(fails.length ? 1 : 0);
