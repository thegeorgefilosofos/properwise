// Οι αριθμοί και οι ημερομηνίες της ταινίας «Το τελευταίο Σάββατο», από τον κώδικα και μόνο.
//   npx tsx docs/marketing/kamari/2026-12-19-teleutaio-savvato/facts.ts  → work/facts.json
//
// Ό,τι γράφει η ταινία έξω από το κινητό βγαίνει από εδώ. Αν μια συνθήκη της ιστορίας πάψει να ισχύει (π.χ. η
// επόμενη δόση του ΕΝΦΙΑ δεν είναι πια αυτή του Δεκεμβρίου), η παραγωγή σταματά αντί να πει κάτι που δεν ισχύει.
import { writeFileSync, mkdirSync } from 'node:fs';
import { enfiaInstalments, instalmentStatus } from '../../../../app/odigos/enfia-2026-pliromi-doseis-pistopoiitiko/schedule';

const TODAY = '2026-12-19';
const WEEK = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
const weekday = (iso: string) => WEEK[new Date(`${iso}T12:00:00Z`).getUTCDay()];
const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

// Η δόση του ΕΝΦΙΑ που λήγει μετά τη μέρα της ταινίας: lib/tax/greekTaxCalendar.ts μέσω του προγράμματος δόσεων του οδηγού.
const D = enfiaInstalments(2026);
const { next } = instalmentStatus(D, TODAY);
if (!next) throw new Error('Καμία δόση ΕΝΦΙΑ 2026 δεν λήγει μετά τις ' + TODAY);
const k = D.indexOf(next) + 1;
if (next.slice(0, 7) !== '2026-12') throw new Error(`Η επόμενη δόση (${next}) δεν είναι του Δεκεμβρίου: η ιστορία δεν ισχύει.`);
if (weekday(TODAY) !== 'Σάββατο') throw new Error(`Η ${TODAY} δεν είναι Σάββατο.`);

const facts = {
  today: TODAY,
  weekday: weekday(TODAY),
  enfia: { ordinal: `${k}η`, due: next, dueShort: dm(next), total: D.length },
};
mkdirSync(new URL('./work', import.meta.url), { recursive: true });
writeFileSync(new URL('./work/facts.json', import.meta.url), JSON.stringify(facts, null, 1));
console.log(JSON.stringify(facts, null, 1));
