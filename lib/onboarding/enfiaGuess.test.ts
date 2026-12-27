// npx tsx lib/onboarding/enfiaGuess.test.ts
//
// «ΔΕΝ ΤΟ ΞΕΡΩ, ΥΠΟΛΟΓΙΣΜΟΣ» ΣΤΟΝ ΟΔΗΓΟ ΑΚΙΝΗΤΟΥ. Η εκτίμηση δεν έχει δικό της
// τύπο: είναι η `estimateENFIAFromFacts`, με την ίδια επιλογή αξίας που κάνει
// το `enfiaForYear` (αντικειμενική πριν από την εμπορική). Ετσι το ποσό που
// βλέπει ο ιδιοκτήτης στον οδηγό είναι το ίδιο με την εκτίμηση της Επισκόπησης.
import { enfiaGuess, enfiaGuessable } from './enfiaGuess';
import { estimateENFIAFromFacts } from '@/lib/billing/enfia';
import { enfiaForYear, ENFIA_DEFAULTS } from '@/lib/facts/enfia';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const year = 2026;
const base = { sqm: '90', yearBuilt: '1995', floor: '3ος', propType: 'apartment', ownership: '100', year };

{
  const got = enfiaGuess({ ...base, objValue: '120000', value: '' });
  const want = estimateENFIAFromFacts({ value: 120000, sqm: 90, yearBuilt: '1995', floor: '3ος', taxYear: year, propType: 'apartment', ownershipPct: 100, objective: true })!.annual;
  ok('ίδιο ποσό με την estimateENFIAFromFacts', got != null && Math.abs(got - want) < 0.005);
  ok('στρογγυλό σε λεπτά', got != null && Math.round(got * 100) === got * 100);
}

// Η ΑΝΤΙΚΕΙΜΕΝΙΚΗ ΠΡΙΝ ΑΠΟ ΤΗΝ ΕΜΠΟΡΙΚΗ, όπως στο enfiaForYear.
{
  const both = enfiaGuess({ ...base, objValue: '96000', value: '180000' });
  const obj = enfiaGuess({ ...base, objValue: '96000', value: '' });
  const mkt = enfiaGuess({ ...base, objValue: '', value: '180000' });
  ok('με τις δύο αξίες μετρά η αντικειμενική', both === obj && both !== mkt);
  ok('χωρίς αντικειμενική μετρά η εμπορική', mkt != null && mkt > 0);
}

// ΙΔΙΟ ΝΟΥΜΕΡΟ ΜΕ ΤΗΝ ΕΠΙΣΚΟΠΗΣΗ: όταν ο οδηγός δεν γράφει δηλωμένο ΕΝΦΙΑ, η
// Επισκόπηση βγάζει την εκτίμηση από τα ίδια στοιχεία του ακινήτου.
{
  const facts = { objValue: 120000, value: null, sqm: 90, yearBuilt: 1995, floor: '3ος', propType: 'apartment', ownershipPct: 50 };
  const overview = enfiaForYear(ENFIA_DEFAULTS, year, facts).inUse.annual;
  const wizard = enfiaGuess({ ...base, objValue: '120000', value: '', ownership: '50' });
  ok('ο οδηγός και η Επισκόπηση λένε το ίδιο ποσό', wizard != null && Math.abs(wizard - overview) < 0.005);
}

ok('το μερίδιο μπαίνει στον υπολογισμό', (enfiaGuess({ ...base, objValue: '120000', value: '', ownership: '50' }) ?? 0) < (enfiaGuess({ ...base, objValue: '120000', value: '' }) ?? 0));
ok('χωρίς εμβαδόν, καμία εκτίμηση', enfiaGuess({ ...base, sqm: '', objValue: '120000', value: '' }) === null);
ok('χωρίς αξία, καμία εκτίμηση', enfiaGuess({ ...base, objValue: '', value: '' }) === null);
ok('δεκαδικά με κόμμα', enfiaGuess({ ...base, sqm: '90,0', objValue: '120000', value: '' }) === enfiaGuess({ ...base, objValue: '120000', value: '' }));
ok('οικόπεδο: ο πίνακας των κτισμάτων δεν ισχύει', !enfiaGuessable('land') && enfiaGuess({ ...base, propType: 'land', objValue: '50000', value: '' }) === null);
ok('διαμέρισμα: υπάρχει εκτίμηση', enfiaGuessable('apartment'));

console.log(`${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
