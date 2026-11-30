// npx tsx lib/inbound/autoFile.test.ts
//
// Γ1 (απόφαση ιδιοκτήτη 29/11/2026): λογαριασμός με email μπαίνει μόνος του
// ΜΟΝΟ όταν ο εκδότης είναι πάροχος του μητρώου που επαλήθευσε άνθρωπος, με
// ΕΝΑ είδος. Ολα τα άλλα «Για έλεγχο», με την κατηγορία προσυμπληρωμένη.
import { inboundDecision, type InboundFacts } from './autoFile';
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
  parsedSlug: null, history: { n: 2, avg: 80 }, duplicate: false, ...f,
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

console.log(`inbound autoFile: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);
