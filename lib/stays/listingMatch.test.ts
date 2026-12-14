// npx tsx lib/stays/listingMatch.test.ts
// Ποια καταχώρηση του φύλλου πάει σε ποιο ακίνητο. Ρωτάμε μία φορά, μόνο όταν
// δεν είναι προφανές· η απάντηση μένει.
import { matchListings, listingKey } from './listingMatch';

let pass = 0, fail = 0;
function eq(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++; else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`); }
}

const P = [
  { id: 'p1', name: 'Σπίτι στην Πλάκα', shortTerm: true },
  { id: 'p2', name: 'Loft Θεσσαλονίκη', shortTerm: true },
  { id: 'p3', name: 'Γκαρσονιέρα', shortTerm: false },
];

{
  const m = matchListings('airbnb', ['Σπίτι στην Πλάκα'], P, {});
  eq('ίδιο όνομα, χωρίς τόνους και πεζά', m['Σπίτι στην Πλάκα'], { propertyId: 'p1', how: 'name' });
}
{
  const m = matchListings('airbnb', ['Cozy loft near the sea'], P, {});
  eq('δύο βραχυχρόνια, άγνωστο όνομα: ρωτάμε', m['Cozy loft near the sea'], { propertyId: null, how: null });
}
{
  const m = matchListings('airbnb', ['Cozy loft near the sea'], P, { [listingKey('airbnb', 'Cozy loft near the sea')]: 'p2' });
  eq('η απάντηση που θυμόμαστε κερδίζει', m['Cozy loft near the sea'], { propertyId: 'p2', how: 'remembered' });
}
{
  const m = matchListings('airbnb', ['Anything'], [P[0], P[2]], {});
  eq('ένα μόνο βραχυχρόνιο: πάει εκεί χωρίς ερώτηση', m.Anything, { propertyId: 'p1', how: 'only' });
}
{
  const m = matchListings('airbnb', ['A', 'B'], [P[0], P[2]], {});
  eq('δύο καταχωρήσεις, ένα βραχυχρόνιο: ρωτάμε (μπορεί η μία να είναι άλλο σπίτι)', [m.A.propertyId, m.B.propertyId], [null, null]);
}
{
  const m = matchListings('airbnb', ['Σπίτι'], P, {});
  eq('μισό όνομα που ταιριάζει σε ένα: ταιριάζει', m['Σπίτι'], { propertyId: 'p1', how: 'name' });
}
{
  const m = matchListings('airbnb', ['loft'], [...P, { id: 'p4', name: 'Loft Αθήνα', shortTerm: true }], {});
  eq('μισό όνομα που ταιριάζει σε δύο: ρωτάμε', m.loft.propertyId, null);
}
{
  const m = matchListings('airbnb', ['X'], P, { [listingKey('airbnb', 'X')]: 'gone' });
  eq('θυμόμαστε ακίνητο που δεν υπάρχει πια: ρωτάμε', m.X.propertyId, null);
}
eq('το κλειδί δεν εξαρτάται από τόνους και κενά', listingKey('airbnb', '  Σπίτι  στην Πλάκα '), listingKey('airbnb', 'σπιτι στην πλακα'));

console.log(`stays/listingMatch.test.ts: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
