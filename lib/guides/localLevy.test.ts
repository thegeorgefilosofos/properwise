// Τρέξε: npx tsx lib/guides/localLevy.test.ts
import { LOCAL_LEVY, LEVY_RATES_2027, ARTA_2026, localLevy, oldLevies, diavgeiaUrl, diavgeiaSearchUrl, perMilleText } from './localLevy';
import { LEVY_TOWNS, findTowns } from './levyTowns';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗', n); } };

ok('72.000 × 0,70‰ = 50,40', localLevy(72_000, 0.70) === 50.4);
ok('72.000 × 0,30‰ = 21,60', localLevy(72_000, LOCAL_LEVY.minPerMille) === 21.6);
ok('συνιδιοκτήτης 50%: το μισό', localLevy(72_000, 0.70, 50) === 25.2);
ok('μηδενική ή αρνητική αξία: μηδέν', localLevy(0, 0.7) === 0 && localLevy(-5, 0.7) === 0);
ok('ποσοστό πάνω από 100 δεν διογκώνει', localLevy(72_000, 0.70, 250) === 50.4);

// Η απόφαση του Δήμου Αρταίων: κατοικία 80 τ.μ. με παλαιότητα 0,60 πληρώνει τα ίδια
// στα 902€ το τ.μ., λιγότερα σε φθηνότερη ζώνη και περισσότερα σε ακριβότερη.
const arta = LEVY_RATES_2027.find(r => r.town === 'Αρταίων')!.perMille;
const at = (zone: number) => {
  const value = 80 * zone * 0.60;
  return localLevy(value, arta) - oldLevies({ value, sqm: 80, ...ARTA_2026 });
};
ok(`σημείο ισορροπίας στα 902€ (${at(902).toFixed(2)})`, Math.abs(at(902)) <= 0.02);
ok('φθηνότερη ζώνη: λιγότερα', at(650) < 0);
ok('ακριβότερη ζώνη: περισσότερα', at(1300) > 0);

// Ο ΚΑΤΑΛΟΓΟΣ ΤΩΝ ΔΗΜΩΝ.
ok(`332 δήμοι (${LEVY_TOWNS.length})`, LEVY_TOWNS.length === 332);
ok('κανένας δήμος ή κωδικός δύο φορές', new Set(LEVY_TOWNS.map(t => t.name)).size === 332 && new Set(LEVY_TOWNS.map(t => t.uid)).size === 332);
ok('συντελεστής μόνο μαζί με την απόφασή του', LEVY_TOWNS.every(t => t.perMille === null || t.ada !== null));
ok('κανένας κάτω από το κατώτατο του νόμου', LEVY_TOWNS.every(t => [t.perMille, ...(t.range ?? [])].every(r => r === null || r >= LOCAL_LEVY.minPerMille)));
// Λάθος μονάδα στην απόφαση («70‰», «0,45%») δεν περνά στον κατάλογο: κανένας δήμος δεν έχει πάνω από 2‰.
ok('κανένας με λάθος μονάδα', LEVY_TOWNS.every(t => [t.perMille, ...(t.range ?? [])].every(r => r === null || r < 2)));
ok('ανά ενότητα: με απόφαση, χαμηλότερος πριν από υψηλότερο, χωρίς ενιαίο', LEVY_TOWNS.every(t => !t.range || (t.ada !== null && t.range[0] < t.range[1] && t.perMille === null)));
ok('δύο, τρία και τέσσερα δεκαδικά', perMilleText(0.7) === '0,70‰' && perMilleText(0.768) === '0,768‰' && perMilleText(0.6458) === '0,6458‰' && perMilleText(1.11) === '1,11‰');
ok('κάθε ΑΔΑ έχει τη μορφή της Διαύγειας', LEVY_TOWNS.every(t => t.ada === null || /^[0-9Α-Ω]{7,8}(?:[0-9Α-Ω]{2,3})?-[0-9Α-Ω]{3}$/.test(t.ada)));
ok('οι δήμοι της σελίδας συμφωνούν με τον κατάλογο', LEVY_RATES_2027.every(r => LEVY_TOWNS.some(t => t.name === r.town && t.ada === r.ada && t.perMille === r.perMille)));
const first = (q: string) => findTowns(q)[0]?.name;
for (const [q, want] of [['Ζωγράφου', 'Ζωγράφου'], ['ζωγραφος', 'Ζωγράφου'], ['μαρουσι', 'Αμαρουσίου'], ['Αθήνα', 'Αθηναίων'], ['Σαντορίνη', 'Θήρας'], ['Εύοσμος', 'Ελευθερίου Κορδελιού – Ευόσμου'],
  ['χαλανδρι', 'Χαλανδρίου'], ['Καλλιθέα', 'Καλλιθέας'], ['Πάτρα', 'Πατρέων'], ['Κως', 'Κω'], ['Ηράκλειο Κρ', 'Ηρακλείου Κρήτης'], ['Βούλα', 'Βάρης – Βούλας – Βουλιαγμένης']] as const) ok(`αναζήτηση «${q}» → ${want} (βγήκε ${first(q)})`, first(q) === want);
ok('κενή αναζήτηση: τίποτα', findTowns('  ').length === 0 && findTowns('ξψζ').length === 0);
ok('ο σύνδεσμος αναζήτησης έχει θέμα και φορέα', decodeURIComponent(diavgeiaSearchUrl(6104)) === 'https://diavgeia.gov.gr/search?query=subject:"Τοπικής Ανάπτυξης"&fq=organizationUid:"6104"&sort=recent&page=0');
ok('ο σύνδεσμος της Διαύγειας κωδικοποιεί τα ελληνικά', !/[Α-Ω]/.test(diavgeiaUrl(LEVY_RATES_2027[0].ada)));

console.log(`localLevy: ${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
