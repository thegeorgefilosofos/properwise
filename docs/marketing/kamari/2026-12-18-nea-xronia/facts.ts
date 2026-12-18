// Οι αριθμοί και τα κείμενα της ταινίας «Πριν από τη γιορτή», από τον κώδικα και μόνο.
//   npx tsx docs/marketing/kamari/2026-12-18-nea-xronia/facts.ts  → work/facts.json
import { writeFileSync, mkdirSync } from 'node:fs';
import { spitiMou3Line, spitiMou3ReportedLines, spitiMou3ReportedCaveat, SPITI_MOU_3, SPITI_MOU_3_REPORTED } from '../../../../lib/loans/recommend';

const TODAY = '2026-12-18';
const noa = {
  q: `Τι ισχύει για το ${SPITI_MOU_3.name};`,
  // Η απάντηση της επίδειξης: οι τρεις συναρτήσεις που λένε το ίδιο σε κάθε οθόνη της εφαρμογής.
  a: [spitiMou3Line(), `Τι έχει ανακοινωθεί: ${spitiMou3ReportedLines().slice(0, 2).join(' ')}`, spitiMou3ReportedCaveat()].join('\n\n'),
  sources: [{ id: 'law:spiti-mou-3', kind: 'law', label: SPITI_MOU_3_REPORTED.source.label, href: SPITI_MOU_3_REPORTED.source.url }],
};
mkdirSync(new URL('./work', import.meta.url), { recursive: true });
writeFileSync(new URL('./work/facts.json', import.meta.url), JSON.stringify({ today: TODAY, startLabel: SPITI_MOU_3.startLabel, reported: SPITI_MOU_3_REPORTED, noa }, null, 1));
console.log(JSON.stringify({ noa }, null, 1));
