// Ελεγχος κάθε ορατής συμβολοσειράς της ταινίας με το copyFails (scripts/marketing/shorts/qa.ts).
//   npx tsx docs/marketing/kamari/2026-12-22-dyo-prosfores/qa-copy.ts; echo "κωδικός: $?"
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { copyFails } from '../../../../scripts/marketing/shorts/qa';
const COPY = createRequire(import.meta.url)('./copy.js');
const facts = JSON.parse(readFileSync(new URL('./work/facts.json', import.meta.url), 'utf8'));
const C = COPY(facts);
const all: string[] = [C.greetT, C.greetS, C.hookQ, C.hookQ2, C.hookA, C.hookN, C.hookB, ...Object.values(C.caps as Record<string, string>), C.demoRates,
  C.docTitle, C.docBank, C.docDept, C.docIntro, C.docMonthly, C.docSign, C.docSignBank, C.docValid, C.docFoot, C.docFine,
  ...C.docRows(facts.rateA).flat().map(String), ...C.docRows(facts.rateB).flat().map(String), C.urlSite, C.tabSite,
  C.cmpTitle, C.cmpA, C.cmpB, C.cmpValA, C.cmpValB, C.cmpDiff, C.cmpDiffVal,
  C.costTool, C.costToolLine, C.costPlanLead, C.costPlan, C.costPrice, C.costLine,
  C.endTitle, C.endSub, C.cta, C.endWish].map((s: string) => s.replace(/\*/g, ''));
const fails = all.flatMap((s) => copyFails(s, 'ταινία'));
for (const f of fails) console.log('✗', f);
console.log(fails.length ? `✗ ${fails.length} προβλήματα` : `✓ ${all.length} κείμενα χωρίς πρόβλημα`);
process.exit(fails.length ? 1 : 0);
