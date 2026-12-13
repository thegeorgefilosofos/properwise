// npx tsx lib/mydata/overview.test.ts
//
// Η Επισκόπηση δείχνει την κάρτα «Σύνδεση με την ΑΑΔΕ» όσο δεν υπάρχει δική
// σύνδεση myDATA και μία ήσυχη γραμμή μετά.
import { overviewMydata, pendingAsk } from './overview';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

const now = new Date('2026-12-13T10:00:00Z');
const at = '2026-12-13T02:12:00Z';

ok('χωρίς άδεια: κάρτα', overviewMydata(null, now).kind === 'card');
const viaAcc = overviewMydata({ self: false, lastSyncAt: at, lastNew: 3 }, now);
ok('σύνδεση μέσω λογιστή με άντληση: γραμμή, όχι κάρτα', viaAcc.kind === 'line' && viaAcc.text.startsWith('myDATA · τελευταία άντληση ') && viaAcc.text.endsWith(' · 3 νέα'));
ok('σύνδεση μέσω λογιστή χωρίς άντληση: τίποτα', overviewMydata({ self: false, lastSyncAt: null, lastNew: 0 }, now).kind === 'none');

const line = overviewMydata({ self: true, lastSyncAt: at, lastNew: 3, lastKind: 'auto' }, now);
ok('δική σύνδεση: γραμμή', line.kind === 'line');
const text = line.kind === 'line' ? line.text : '';
ok('η γραμμή αρχίζει «myDATA · τελευταία άντληση»', text.startsWith('myDATA · τελευταία άντληση '));
ok('η γραμμή λέει πότε (σήμερα, ώρα Αθήνας)', text.includes('σήμερα'));
ok('η γραμμή λέει τα νέα', text.endsWith(' · 3 νέα'));
const one = overviewMydata({ self: true, lastSyncAt: at, lastNew: 1 }, now);
ok('ένα νέο, ενικός', one.kind === 'line' && one.text.endsWith(' · 1 νέο'));
const noN = overviewMydata({ self: true, lastSyncAt: at }, now);
ok('χωρίς πλήθος: χωρίς «νέα»', noN.kind === 'line' && !noN.text.includes('νέ'));
const none = overviewMydata({ self: true, lastSyncAt: null, lastNew: 0 }, now);
ok('χωρίς άντληση ακόμη: γραμμή χωρίς ώρα', none.kind === 'line' && none.text === 'myDATA · καμία άντληση ακόμη');

// Το nonce της σύνδεσης: νέο ανοίγει, εξυπηρετημένο (ξαναστήσιμο της καρτέλας) όχι.
ok('χωρίς αίτημα: τίποτα', pendingAsk(0, 0) === 0);
ok('νέο αίτημα: ανοίγει', pendingAsk(1, 0) === 1);
ok('ξαναστήσιμο με εξυπηρετημένο nonce: δεν ξανανοίγει', pendingAsk(1, 1) === 0);
ok('δεύτερο αίτημα μετά το πρώτο: ανοίγει', pendingAsk(2, 1) === 2);

console.log(`overview: ${pass} ok, ${fail} λάθη`);
if (fail) process.exit(1);
