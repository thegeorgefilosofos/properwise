// Ελεγχος των κειμένων κοινοποίησης με το copyFails (scripts/marketing/shorts/qa.ts) και των ψηφίων με τον πίνακα αριθμών.
//   npx tsx docs/marketing/kamari/2026-12-22-dyo-prosfores/qa-share.ts; echo "κωδικός: $?"
import { readFileSync } from 'node:fs';
import { copyFails } from '../../../../scripts/marketing/shorts/qa';
const md = readFileSync(new URL('./share-copy.md', import.meta.url), 'utf8');
const plan = readFileSync(new URL('./plan.md', import.meta.url), 'utf8');
const sections = md.split(/^## /m).slice(1);
const fails: string[] = [];
for (const s of sections) {
  const [head, ...body] = s.split('\n'); const text = body.join('\n').replace(/\*\*[^*]+:\*\*/g, '').trim();
  for (const f of copyFails(text, head.trim())) fails.push(`${head.trim()}: ${f}`);
  for (const n of text.match(/\d[\d.,]*\d|\d/g) ?? []) if (!plan.includes(n)) fails.push(`${head.trim()}: το ${n} δεν είναι στον πίνακα αριθμών`);
}
for (const f of fails) console.log('✗', f);
console.log(fails.length ? `✗ ${fails.length}` : `✓ ${sections.length} ενότητες`);
process.exit(fails.length ? 1 : 0);
