// Ποια μορφή ισχύει για τον ιδιοκτήτη, από τις γραμμές που του δείχνει η RLS.
import { pickFormat } from './exportPrefs';

let passed = 0, failed = 0;
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const A = 'acc-a', B = 'acc-b', ME = 'owner-1';

ok('χωρίς λογιστή: καμία μορφή', pickFormat([], [], ME) === null);
ok('λογιστής χωρίς επιλογή: καμία μορφή', pickFormat([], [{ accountantId: A, linkedAt: '2026-01-01' }], ME) === null);
ok('ο λογιστής διάλεξε Pylon', pickFormat([{ accountant_id: A, format: 'pylon_kiniseis' }], [{ accountantId: A, linkedAt: '2026-01-01' }], ME) === 'pylon_kiniseis');
ok('δύο λογιστές: ο πιο πρόσφατος σύνδεσμος', pickFormat(
  [{ accountant_id: A, format: 'pylon_kiniseis' }, { accountant_id: B, format: 'neutral_csv' }],
  [{ accountantId: A, linkedAt: '2026-01-01' }, { accountantId: B, linkedAt: '2026-06-01' }], ME) === 'neutral_csv');
ok('δύο λογιστές, ο νεότερος χωρίς επιλογή: του άλλου', pickFormat(
  [{ accountant_id: A, format: 'pylon_kiniseis' }],
  [{ accountantId: A, linkedAt: '2026-01-01' }, { accountantId: B, linkedAt: '2026-06-01' }], ME) === 'pylon_kiniseis');
ok('η δική μου γραμμή (είμαι κι εγώ λογιστής) δεν μετρά', pickFormat(
  [{ accountant_id: ME, format: 'pylon_kiniseis' }], [{ accountantId: ME, linkedAt: '2026-01-01' }], ME) === null);
ok('γραμμή λογιστή που δεν με βλέπει πια δεν μετρά', pickFormat([{ accountant_id: A, format: 'pylon_kiniseis' }], [], ME) === null);

console.log(`data/exportPrefs.test.ts: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
