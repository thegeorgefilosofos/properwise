// npx tsx lib/onboarding/firstLook.test.ts
//
// Η ΤΡΙΤΗ ΟΘΟΝΗ ΤΗΣ ΠΡΩΤΗΣ ΕΙΣΟΔΟΥ ΛΕΕΙ ΜΟΝΟ ΟΣΑ ΒΓΑΖΕΙ Ο ΚΩΔΙΚΑΣ. Η προθεσμία
// είναι η πρώτη του φορολογικού ημερολογίου για τις καταστάσεις που διάλεξε ο
// χρήστης, ο ΕΝΦΙΑ έρχεται από το ίδιο `enfiaDeadline` με την Επισκόπηση και οι
// ενέργειες είναι το πολύ τρεις: καμία για κάτι που ο ιδιοκτήτης δεν έχει.
import { firstLook } from './firstLook';
import { enfiaDeadline } from './firstTax';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';
import { daysBetweenIso } from '@/lib/core/time';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const TODAY = '2026-12-10';

// ── Η προθεσμία: η πρώτη του ημερολογίου από σήμερα και μετά ────────────────
const rented = firstLook({ statuses: ['rent_long', 'own_use'], enfiaTotal: null, today: TODAY });
const all = [...greekPropertyTaxObligations(2026, 'long_term'), ...greekPropertyTaxObligations(2027, 'long_term'),
  ...greekPropertyTaxObligations(2026, 'owner'), ...greekPropertyTaxObligations(2027, 'owner')]
  .filter(o => o.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date));
ok('η προθεσμία είναι η πρώτη του ημερολογίου', rented.deadline?.id === all[0].id);
ok('οι ημέρες βγαίνουν από τη διαφορά ημερομηνιών', rented.deadline?.days === daysBetweenIso(TODAY, all[0].date));
ok('καμία προθεσμία στο παρελθόν', !!rented.deadline && rented.deadline.iso >= TODAY);

// ── Ο ΕΝΦΙΑ: ίδιος με την Επισκόπηση ────────────────────────────────────────
const plan = enfiaDeadline('own_use', TODAY, null);
ok('χωρίς ποσό: έτος του ημερολογίου, χωρίς ποσό', rented.enfia.year === plan?.year && rented.enfia.amount === null);
const known = firstLook({ statuses: ['own_use'], enfiaTotal: 320, today: TODAY });
ok('με ποσό από την πράξη: το ποσό αυτούσιο', known.enfia.amount === 320);
ok('με ποσό: η επόμενη δόση του ίδιου υπολογισμού', known.enfia.next === (enfiaDeadline('own_use', TODAY, 320)?.row?.date ?? enfiaDeadline('own_use', TODAY, 320)?.next?.date ?? null));

// ── Οι ενέργειες ───────────────────────────────────────────────────────────
ok('το πολύ τρεις', rented.actions.length <= 3);
ok('νοικιάζεται: πρώτη ο ενοικιαστής', rented.actions[0]?.key === 'tenant');
ok('χωρίς ποσό ΕΝΦΙΑ: ζητά το εκκαθαριστικό', rented.actions.some(a => a.key === 'enfia'));
ok('με ποσό ΕΝΦΙΑ: δεν το ξαναζητά', !known.actions.some(a => a.key === 'enfia'));
ok('ιδιοκατοίκηση με ποσό: μένει μόνο η σάρωση', known.actions.map(a => a.key).join() === 'scan');
ok('κενό ακίνητο: ούτε ενοικιαστής ούτε διαμονές', firstLook({ statuses: ['vacant'], enfiaTotal: null, today: TODAY }).actions.map(a => a.key).join() === 'enfia,scan');
ok('χωρίς μίσθωση: κανένας ενοικιαστής', !known.actions.some(a => a.key === 'tenant'));
ok('πάντα τουλάχιστον μία ενέργεια', known.actions.length >= 1);
ok('κάθε ενέργεια μία φορά', new Set(rented.actions.map(a => a.key)).size === rented.actions.length);

console.log(`firstLook: ${pass} ✓${fail ? `, ${fail} ✗` : ''}`);
if (fail) process.exit(1);
