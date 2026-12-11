// npx tsx lib/inbound/autoFile.test.ts
//
// Γ1 (απόφαση ιδιοκτήτη 29/11/2026): λογαριασμός με email μπαίνει μόνος του
// ΜΟΝΟ όταν ο εκδότης είναι πάροχος του μητρώου που επαλήθευσε άνθρωπος, με
// ΕΝΑ είδος. Ολα τα άλλα «Για έλεγχο», με την κατηγορία προσυμπληρωμένη.
import { inboundDecision, propertyForSupply, type InboundFacts } from './autoFile';
import { registryWith, providerByAfm, KIND_CATEGORY } from '../mydata/providers';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

// Τα ΑΦΜ από το μητρώο, όχι γραμμένα με το χέρι ως «επαληθευμένα».
const DEI = providerByAfm('090000045')!.afm;
const EYDAP = providerByAfm('094079101')!.afm;
const CUSTOMER = '099000049';
const P1 = 'aaaaaaaa-0000-4000-8000-000000000001';

const facts = (f: Partial<InboundFacts> = {}): InboundFacts => ({
  afms: [CUSTOMER, DEI], amount: 88.5, date: '2026-11-20', propertyIds: [P1], learnedSlug: null,
  parsedSlug: null, history: { n: 2, avg: 80 }, duplicate: false, supplyPropertyId: null, ...f,
});
const one = registryWith([{ afm: DEI, kinds: ['electricity'] }]);

{
  const d = inboundDecision(facts(), one);
  ok('επαληθευμένος, ένα είδος: αυτόματα', d.auto);
  ok('αυτόματα: κατηγορία από το είδος', d.slug === KIND_CATEGORY.electricity.slug);
  ok('αυτόματα: στο μόνο ακίνητο', d.propertyId === P1);
  ok('αυτόματα: ο πάροχος βρέθηκε ανάμεσα σε ΑΦΜ πελάτη', d.provider?.afm === DEI);
}
{
  const d = inboundDecision(facts(), registryWith([]));
  ok('χωρίς επαλήθευση: για έλεγχο', !d.auto);
  ok('χωρίς επαλήθευση και χωρίς είδος: καμία πρόταση', d.slug === null);
  ok('το checkedAt του αρχείου μένει null (κανείς δεν το έβαλε)', providerByAfm(DEI)!.checkedAt === null);
}
{
  const both = inboundDecision(facts(), registryWith([{ afm: DEI, kinds: ['electricity', 'gas'] }]));
  ok('ρεύμα και αέριο: για έλεγχο', !both.auto);
  ok('ρεύμα και αέριο: προτείνει «Ρεύμα»', both.slug === KIND_CATEGORY.electricity.slug);
  const chosen = inboundDecision(facts({ learnedSlug: 'gas' }), registryWith([{ afm: DEI, kinds: ['electricity', 'gas'] }]));
  ok('ρεύμα και αέριο: ό,τι διάλεξε ο χρήστης μετρά πρώτο', !chosen.auto && chosen.slug === 'gas');
  const none = inboundDecision(facts(), registryWith([{ afm: DEI, kinds: [] }]));
  ok('επαληθευμένος χωρίς είδος: για έλεγχο', !none.auto && none.slug === null);
}
{
  ok('άλλη επιλογή του χρήστη για τον πάροχο: για έλεγχο με τη δική του', (() => { const d = inboundDecision(facts({ learnedSlug: 'repairs' }), one); return !d.auto && d.slug === 'repairs'; })());
  ok('ίδια επιλογή του χρήστη: αυτόματα', inboundDecision(facts({ learnedSlug: KIND_CATEGORY.electricity.slug }), one).auto);
  ok('χωρίς ποσό: για έλεγχο, με πρόταση', (() => { const d = inboundDecision(facts({ amount: null }), one); return !d.auto && d.slug === KIND_CATEGORY.electricity.slug; })());
  ok('μηδενικό ποσό: για έλεγχο', !inboundDecision(facts({ amount: 0 }), one).auto);
  ok('χωρίς ημερομηνία: για έλεγχο', !inboundDecision(facts({ date: null }), one).auto);
  ok('δύο ακίνητα: για έλεγχο (ποιο σπίτι;)', !inboundDecision(facts({ propertyIds: [P1, 'bbbbbbbb-0000-4000-8000-000000000001'] }), one).auto);
  ok('κανένα ακίνητο: για έλεγχο', !inboundDecision(facts({ propertyIds: [] }), one).auto);
  ok('κανένα ΑΦΜ: για έλεγχο', !inboundDecision(facts({ afms: [] }), one).auto);
  const two = registryWith([{ afm: DEI, kinds: ['electricity'] }, { afm: EYDAP, kinds: ['water'] }]);
  const d = inboundDecision(facts({ afms: [DEI, EYDAP] }), two);
  ok('δύο πάροχοι στο ίδιο μήνυμα: για έλεγχο, χωρίς μαντεψιά', !d.auto && d.provider === null && d.slug === null);
}

// Ασφάλεια (αξιολόγηση κώδικα): το email δεν επαληθεύει αποστολέα. Αυτόματα
// μόνο για πάροχο που ο ίδιος χρήστης έχει καταχωρήσει με το χέρι, με ποσό
// στα συνηθισμένα του και όχι για τον ίδιο λογαριασμό δεύτερη φορά.
{
  ok('χωρίς καταχώρηση του χρήστη από τον ίδιο πάροχο: για έλεγχο', !inboundDecision(facts({ history: null }), one).auto);
  ok('ιστορικό με μηδέν: για έλεγχο', !inboundDecision(facts({ history: { n: 0, avg: 0 } }), one).auto);
  ok('πάνω από 2× τον μέσο όρο: για έλεγχο', !inboundDecision(facts({ amount: 161, history: { n: 2, avg: 80 } }), one).auto);
  ok('ως 2× τον μέσο όρο: αυτόματα', inboundDecision(facts({ amount: 160, history: { n: 2, avg: 80 } }), one).auto);
  ok('ίδιος λογαριασμός ξανά (ποσό και ημερομηνία): για έλεγχο', !inboundDecision(facts({ duplicate: true }), one).auto);
  const gas = inboundDecision(facts({ parsedSlug: 'gas' }), registryWith([{ afm: DEI, kinds: ['electricity', 'gas'] }]));
  ok('ρεύμα και αέριο, το θέμα λέει αέριο: πρόταση «Φυσικό αέριο»', !gas.auto && gas.slug === 'gas');
  const odd = inboundDecision(facts({ parsedSlug: 'repair' }), registryWith([{ afm: DEI, kinds: ['electricity', 'gas'] }]));
  ok('ρεύμα και αέριο, άσχετη ανάγνωση θέματος: πρόταση «Ρεύμα»', odd.slug === KIND_CATEGORY.electricity.slug);
}


// Δρομολόγηση με αριθμό παροχής: με πολλά ακίνητα, ο αριθμός παροχής του
// λογαριασμού που ταιριάζει σε ΕΝΑ μόνο ακίνητο λέει ποιο σπίτι είναι.
{
  const P2 = 'bbbbbbbb-0000-4000-8000-000000000001';
  const homes = [{ id: P1, power_supply_no: '123456789017' }, { id: P2, power_supply_no: '223456789012' }];
  ok('παροχή: ταιριάζει σε ένα ακίνητο', propertyForSupply('223456789012', homes) === P2);
  ok('παροχή: με κενά και παύλες από τον λογαριασμό', propertyForSupply('2 23456789-01 2', homes) === P2);
  ok('παροχή: άγνωστος αριθμός, κανένα', propertyForSupply('999999999999', homes) === null);
  ok('παροχή: χωρίς αριθμό, κανένα', propertyForSupply(null, homes) === null);
  ok('παροχή: ίδιος αριθμός σε δύο ακίνητα, κανένα', propertyForSupply('123456789017', [...homes, { id: 'c', power_supply_no: '123456789017' }]) === null);
  ok('παροχή: τα 9 ψηφία του Ε2 στο ακίνητο ταιριάζουν', propertyForSupply('223456789012', [{ id: P1, power_supply_no: '123456789' }, { id: P2, power_supply_no: '223456789' }]) === P2);
  ok('παροχή: λίγα ψηφία δεν ταιριάζουν', propertyForSupply('2234', [{ id: P2, power_supply_no: '2234' }]) === null);
  const two = [P1, P2];
  const d = inboundDecision(facts({ propertyIds: two, supplyPropertyId: propertyForSupply('223456789012', homes) }), one);
  ok('δύο ακίνητα με διαφορετική παροχή: αυτόματα', d.auto);
  ok('δύο ακίνητα με διαφορετική παροχή: στο ακίνητο της παροχής', d.propertyId === P2);
  const u = inboundDecision(facts({ propertyIds: two, supplyPropertyId: propertyForSupply('999999999999', homes) }), one);
  ok('δύο ακίνητα, άγνωστη παροχή: για έλεγχο', !u.auto && u.propertyId === null);
  ok('παροχή εκτός λίστας ακινήτων: για έλεγχο', !inboundDecision(facts({ propertyIds: two, supplyPropertyId: 'zzz' }), one).auto);
}

console.log(`inbound autoFile: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);
