// Τρέξε: npx tsx lib/guides/localLevy.test.ts
import { LOCAL_LEVY, LEVY_RATES_2027, ARTA_2026, localLevy, oldLevies, diavgeiaUrl } from './localLevy';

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

const over = LEVY_RATES_2027.filter(r => r.perMille > LOCAL_LEVY.maxPerMille);
ok('μόνο η Παλλήνη πάνω από το ανώτατο', over.length === 1 && over[0].town === 'Παλλήνης');
ok('κάθε ΑΔΑ έχει επτά και τρεις χαρακτήρες', LEVY_RATES_2027.every(r => /^[0-9Α-Ω]{7}-[0-9Α-Ω]{3}$/.test(r.ada)));
ok('ο σύνδεσμος της Διαύγειας κωδικοποιεί τα ελληνικά', !/[Α-Ω]/.test(diavgeiaUrl(LEVY_RATES_2027[0].ada)));

console.log(`localLevy: ${pass} πέρασαν, ${fail} απέτυχαν`);
if (fail) process.exit(1);
