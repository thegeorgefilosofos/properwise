// npx tsx lib/mydata/stateCopy.test.ts
//
// ΟΙ ΚΑΤΑΣΤΑΣΕΙΣ ΤΟΥ myDATA «ΜΟΝΟΣ ΜΟΥ» (ιδιοκτήτης 11/12/2026): ουδέτερη φωνή,
// μία πρόταση και μία λεπτομέρεια, ώρες από δεδομένα, «Τελευταία άντληση:
// σήμερα 04:12 · αυτόματα».
import { stateFor, resultLine, lastFetchLine, selfStateLine, athensWhen, ACCEPTED, AUTO_OFF, CHECKING, FETCHING, NOT_CONNECTED, type StateLine } from './stateCopy';
import { GUIDE_NO_BUSINESS } from './guide';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name); } };

const NOW = new Date('2026-12-11T10:00:00Z'); // 12:00 Αθήνα

/** Ολα τα κείμενα, για τον έλεγχο φωνής. */
function allStateTexts(): string[] {
  const codes = ['auth', 'key_rejected', 'rate', 'rate_local', 'forbidden', 'no_consent', 'too_soon', 'busy', 'disabled',
    'mfa_required', 'anonymous', 'bad_user', 'bad_key_shape', 'no_key', 'error', 'down'];
  const lines: StateLine[] = [
    CHECKING, FETCHING, ACCEPTED, NOT_CONNECTED, AUTO_OFF, resultLine(0), resultLine(1), resultLine(12),
    ...codes.map(c => stateFor(c)), stateFor('rate', { retryAt: '2026-12-11T12:05:00Z' }), stateFor('too_soon', { waitMin: 3 }),
    stateFor('rate_local', { retryAt: '2026-12-11T12:05:00Z' }),
    selfStateLine({ status: 'ok', lastSyncAt: '2026-12-11T02:12:00Z', lastKind: 'auto', auto: true }, true, new Date('2026-12-11T10:00:00Z')),
    selfStateLine({ status: 'ok', lastSyncAt: null, auto: false }, true),
    selfStateLine({ status: 'ok', lastSyncAt: null }, false),
  ];
  return lines.flatMap(l => [l.text, l.detail ?? '']).filter(Boolean);
}

const texts = allStateTexts();
// Τα ονόματα μέσα σε «» είναι ονόματα (κουμπί, δρόμος, λίστα της ΑΑΔΕ): δεν μετρούν στη φωνή.
const voice = (t: string) => t.replace(/«[^»]*»/g, '«»');

ok('υπάρχουν κείμενα για έλεγχο', texts.length > 25);
for (const t of texts) {
  ok(`ουδέτερη φωνή, χωρίς σου/μου/σας: «${t}»`, !/(^|[^\p{L}])(σου|μου|σας|σένα|εσύ)(?=$|[^\p{L}])/u.test(voice(t)));
  ok(`χωρίς θαυμαστικό: «${t}»`, !t.includes('!'));
  ok(`χωρίς ορολογία: «${t}»`, !/\b(REST|API|token|HTTP|429|401|403|105)\b/i.test(t));
  ok(`χωρίς κόμμα πριν από το «και»: «${t}»`, !/,\s*(και|κι)(?![\p{L}\p{N}])/u.test(t));
  ok(`TAXISnet γράφεται σωστά: «${t}»`, !/taxis/i.test(t) || /TAXISnet/.test(t));
  ok(`μία πρόταση ανά γραμμή: «${t}»`, (t.match(/[.;…](\s|$)/g) ?? []).length <= 1);
  ok(`χωρίς προστακτική β' προσώπου: «${t}»`, !/(^|\s)(Πάτα|Δοκίμασε|Αντέγραψε|Έλεγξε|Σύνδεσε|Βγάλε|Συνδέσου|Επικόλλησε)/.test(t));
}

// Οι καταστάσεις που ζήτησε ο ιδιοκτήτης.
ok('δεκτό κλειδί', ACCEPTED.text === 'Η ΑΑΔΕ δέχτηκε το κλειδί.' && ACCEPTED.tone === 'ok');
ok('Ν νέα', resultLine(3).text === 'Ήρθαν 3 νέα παραστατικά.' && resultLine(1).text === 'Ήρθε 1 νέο παραστατικό.');
ok('τίποτα νέο', resultLine(0).text === 'Κανένα νέο παραστατικό.');
ok('η ΑΑΔΕ δεν απαντά', stateFor('server').text === 'Η ΑΑΔΕ δεν απαντά αυτή τη στιγμή.' && stateFor(undefined).tone === 'wait');
ok('λάθος κλειδί', stateFor('auth').tone === 'warn');
ok('η ΑΑΔΕ αρνείται το ΑΦΜ, με τον δρόμο «Μέσω του λογιστή μου»', /ΑΦΜ/.test(stateFor('forbidden').text) && /«Μέσω του λογιστή μου»/.test(stateFor('forbidden').detail ?? ''));
ok('429 με ώρα από το Retry-After', stateFor('rate', { retryAt: '2026-12-11T12:05:00Z' }).text === 'Η ΑΑΔΕ ζήτησε παύση έως τις 14:05.');
ok('429 χωρίς ώρα δεν τυπώνει ώρα', !/\d/.test(stateFor('rate', { retryAt: 'όχι ώρα' }).text));
ok('η σύνδεση δεν ισχύει πια', stateFor('no_consent').text === 'Η σύνδεση δεν ισχύει πια.');
ok('τα λεπτά αναμονής από δεδομένα', stateFor('too_soon', { waitMin: 4 }).detail === 'Νέα άντληση σε 4 λεπτά.');

// «Τελευταία άντληση: σήμερα 04:12 · αυτόματα», ώρα Αθήνας.
ok('σήμερα, αυτόματα', lastFetchLine('2026-12-11T02:12:00Z', 'auto', NOW) === 'Τελευταία άντληση: σήμερα\u00a004:12 · αυτόματα');
ok('χθες, με το κουμπί', lastFetchLine('2026-12-10T19:40:00Z', 'manual', NOW) === 'Τελευταία άντληση: χθες\u00a021:40');
ok('παλιότερα: ημερομηνία', lastFetchLine('2026-12-08T02:12:00Z', 'auto', NOW) === 'Τελευταία άντληση: 08/12/2026\u00a004:12 · αυτόματα');
ok('γύρω από τα μεσάνυχτα μετρά η μέρα της Αθήνας', athensWhen('2026-12-10T22:30:00Z', NOW) === 'σήμερα\u00a000:30');
ok('η ώρα δεν σπάει από τη μέρα (κενό U+00A0)', !/(σήμερα|χθες|\d{4}) \d/.test(lastFetchLine('2026-12-11T02:12:00Z', 'auto', NOW)));
ok('χωρίς άντληση, κενό', lastFetchLine(null, 'auto', NOW) === '');

// Η γραμμή του συνδεδεμένου.
const live = selfStateLine({ status: 'ok', lastSyncAt: '2026-12-11T02:12:00Z', lastKind: 'auto', auto: true }, true, NOW);
ok('συνδεδεμένο: τελευταία άντληση και αυτόματη', live.text === 'Τελευταία άντληση: σήμερα\u00a004:12' && /04:00–06:00/.test(live.detail ?? ''));
ok('συνδεδεμένο: το «αυτόματα» μία φορά', (`${live.text} ${live.detail}`.match(/αυτόματ/gi) ?? []).length === 1);
ok('παλιά αποδοχή: η αυτόματη δεν είναι ενεργή', selfStateLine({ status: 'ok', lastSyncAt: null, auto: false }, true, NOW).detail === AUTO_OFF.text);
ok('η ΑΑΔΕ απέρριψε το κλειδί', selfStateLine({ status: 'ok', lastSyncAt: null, keyRejectedAt: '2026-12-11T02:12:00Z' }, false, NOW).text === stateFor('key_rejected').text);
ok('η άρνηση ΑΦΜ προηγείται', selfStateLine({ status: 'forbidden', lastSyncAt: null }, true, NOW).text === stateFor('forbidden').text);

// Καμία αιτία χωρίς πηγή: η ΑΑΔΕ δεν έχει πει ποια ΑΦΜ παίρνουν κλειδί (GUIDE_NO_BUSINESS).
{
  const f = stateFor('forbidden');
  ok('105: δεν μαντεύει αιτία («συνήθως», «χωρίς επιχείρηση»)', !/συνήθως|χωρίς επιχείρηση/.test(`${f.text} ${f.detail ?? ''}`));
  ok('105: λέει ότι η ΑΑΔΕ δεν έχει πει, όπως ο οδηγός', /η ΑΑΔΕ δεν έχει πει/i.test(f.detail ?? '') && /δεν έχει πει/.test(GUIDE_NO_BUSINESS));
  ok('105: δείχνει τον δρόμο του λογιστή', (f.detail ?? '').includes('«Μέσω του λογιστή μου»'));
}
console.log(`stateCopy: ${pass} ✓ · ${fail} ✗`);
if (fail) process.exit(1);
