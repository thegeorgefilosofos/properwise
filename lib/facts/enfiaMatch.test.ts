// npx tsx lib/facts/enfiaMatch.test.ts
//
// «ΤΑΙΡΙΑΖΕΙ ΜΕ ΤΟ ΕΚΚΑΘΑΡΙΣΤΙΚΟ ΣΟΥ;» (απόφαση ιδιοκτήτη, 21/12/2026). Η
// οθόνη του ΕΝΦΙΑ κρατούσε το ποσό του εκκαθαριστικού και την εκτίμηση της
// μηχανής δίπλα-δίπλα χωρίς να λέει αν συμφωνούν. Η ετυμηγορία είναι καθαρή
// συνάρτηση: ίδιο ποσό μέσα σε ανοχή στρογγυλοποίησης, αλλιώς η διαφορά σε
// ευρώ. Το εκκαθαριστικό δεν «διορθώνεται» ποτέ από τη μηχανή.
import {
  ENFIA_MATCH_TOLERANCE_CENTS, ENFIA_MATCH_CAUSES, ENFIA_MATCH_TOTAL_RATIO, enfiaBillMatch, enfiaMatchCopy,
} from './enfiaMatch';
import { ENFIA_ZONE_TAX, ENFIA_FLOOR_COEF, ENFIA_AGE_BANDS } from '@/lib/billing/enfia';
import { fe, fn } from '@/lib/core/format';

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean, extra = '') => {
  if (cond) pass++; else { fail++; console.error(`✗ ${name}${extra ? ` (${extra})` : ''}`); }
};

// ── Πότε δεν λέει τίποτα ─────────────────────────────────────────────────
ok('χωρίς ποσό εκκαθαριστικού: καμία ετυμηγορία', enfiaBillMatch(0, 250) === null);
ok('χωρίς εκτίμηση: καμία ετυμηγορία', enfiaBillMatch(250, 0) === null);
ok('εκτίμηση null: καμία ετυμηγορία', enfiaBillMatch(250, null) === null);
ok('αρνητικό ή NaN: καμία ετυμηγορία', enfiaBillMatch(-5, 250) === null && enfiaBillMatch(250, Number.NaN) === null);

// ── Ίδιο ποσό ────────────────────────────────────────────────────────────
const exact = enfiaBillMatch(252, 252);
ok('ακριβώς ίδιο: same, 0 λεπτά', exact?.kind === 'same' && exact.diffCents === 0, JSON.stringify(exact));
const fp = enfiaBillMatch(0.1 + 0.2, 0.3);
ok('κινητή υποδιαστολή δεν γεννά διαφορά', fp?.kind === 'same' && fp.diffCents === 0, JSON.stringify(fp));
const edge = enfiaBillMatch(252, 252 + ENFIA_MATCH_TOLERANCE_CENTS / 100);
ok('στο όριο της ανοχής: ακόμη same', edge?.kind === 'same' && edge.diffCents === ENFIA_MATCH_TOLERANCE_CENTS, JSON.stringify(edge));

// ── Διαφέρει ─────────────────────────────────────────────────────────────
const over = enfiaBillMatch(252, 252 + (ENFIA_MATCH_TOLERANCE_CENTS + 1) / 100);
ok('ένα λεπτό πάνω από την ανοχή: differs', over?.kind === 'differs', JSON.stringify(over));
const lower = enfiaBillMatch(264.4, 252);
ok('εκτίμηση μικρότερη: differs, 1240 λεπτά, όχι πάνω',
  lower?.kind === 'differs' && lower.diffCents === 1240 && lower.estimateHigher === false, JSON.stringify(lower));
const higher = enfiaBillMatch(252, 264.4);
ok('εκτίμηση μεγαλύτερη: estimateHigher', higher?.kind === 'differs' && higher.estimateHigher === true);

// ── Η ανοχή είναι στρογγυλοποίηση, όχι άλλο στοιχείο ──────────────────────
// Το μικρότερο πραγματικό λάθος στοιχείο: ένα τετραγωνικό στη φθηνότερη ζώνη,
// στον μικρότερο συντελεστή ορόφου, με πλήρη ιδιοκτησία. Πρέπει να βγαίνει ΠΑΝΤΑ
// «Διαφέρει»· αλλιώς η ανοχή θα έκρυβε λάθος δεδομένο πίσω από το «Ίδιο ποσό».
const minSqmCents = Math.round(Math.min(...Object.values(ENFIA_ZONE_TAX)) * Math.min(...Object.values(ENFIA_FLOOR_COEF)) * 100);
ok('η ανοχή είναι κάτω από τον φόρο ενός τ.μ. της φθηνότερης ζώνης',
  ENFIA_MATCH_TOLERANCE_CENTS < minSqmCents, `${ENFIA_MATCH_TOLERANCE_CENTS} ≥ ${minSqmCents}`);
ok('η ανοχή είναι ακέραια λεπτά, θετική', Number.isInteger(ENFIA_MATCH_TOLERANCE_CENTS) && ENFIA_MATCH_TOLERANCE_CENTS > 0);

// ── Το κείμενο ───────────────────────────────────────────────────────────
const sameCopy = enfiaMatchCopy(exact!);
ok('same: τίτλος «Ίδιο ποσό με το εκκαθαριστικό»', sameCopy.title === 'Ίδιο ποσό με το εκκαθαριστικό', sameCopy.title);
const nearCopy = enfiaMatchCopy(enfiaBillMatch(252, 252.03)!);
ok('same με λεπτά: λέει τη διαφορά και τη στρογγυλοποίηση', nearCopy.note.includes(fe(0.03)) && nearCopy.note.includes('στρογγυλοποίηση'), nearCopy.note);

const diffCopy = enfiaMatchCopy(lower!);
ok('differs: τίτλος «Διαφέρει κατά 12,40€ από την εκτίμηση» με το fe()', diffCopy.title === `Διαφέρει κατά ${fe(12.4)} από την εκτίμηση`, diffCopy.title);
ok('differs: το ποσό γράφεται ΜΙΑ φορά', (diffCopy.title + ' ' + diffCopy.note).split(fe(12.4)).length === 2, diffCopy.note);
ok('differs: μία πρόταση αιτιών και «Ισχύει το εκκαθαριστικό»', diffCopy.note.endsWith('Ισχύει το εκκαθαριστικό.') && diffCopy.note.split('. ').length === 2, diffCopy.note);
ok('differs: απαριθμεί ΜΟΝΟ τις αιτίες της μηχανής', ENFIA_MATCH_CAUSES.every(c => diffCopy.note.includes(c)), diffCopy.note);
ok('differs: δεν ισχυρίζεται ότι λάθος είναι το εκκαθαριστικό', !/λάθος|λανθασμένο|σωστό ποσό/.test(diffCopy.note + diffCopy.title));

// ── Σύνολο του ΑΦΜ αντί για το ακίνητο: ούτε «Ίδιο» ούτε «Διαφέρει» ────────
// Όποιος γράψει το σύνολο του εκκαθαριστικού (όλα τα ακίνητα) στο πεδίο του
// ενός ακινήτου θα έβλεπε «Διαφέρει κατά» ένα ολόκληρο δεύτερο ακίνητο, με
// αιτίες που δεν ισχύουν. Πάνω από το όριο η οθόνη δεν διαλέγει εξήγηση.
const total = enfiaBillMatch(252 * ENFIA_MATCH_TOTAL_RATIO, 252);
ok('εκκαθαριστικό στο όριο του λόγου: unclear', total?.kind === 'unclear', JSON.stringify(total));
ok('δύο ίσα ακίνητα (διπλάσιο): unclear', enfiaBillMatch(504, 252)?.kind === 'unclear');
ok('λίγο κάτω από το όριο: differs', enfiaBillMatch(252 * ENFIA_MATCH_TOTAL_RATIO - 0.5, 252)?.kind === 'differs');
ok('εκτίμηση πολύ ΠΑΝΩ από το ποσό: differs, όχι unclear (δεν είναι σύνολο)', enfiaBillMatch(100, 300)?.kind === 'differs');
// Ό,τι αφήνει η φόρμα άγνωστο μετρά 1,00. Όροφος και παλαιότητα που λείπουν
// εξηγούν το πολύ τον μεγαλύτερο συντελεστή τους: αυτό δεν πρέπει να φτάνει το όριο.
const unknownSpread = Math.max(...Object.values(ENFIA_FLOOR_COEF)) * Math.max(...ENFIA_AGE_BANDS.map(b => b.coef));
ok('όροφος και παλαιότητα που λείπουν μένουν κάτω από το όριο', unknownSpread < ENFIA_MATCH_TOTAL_RATIO, `${unknownSpread} ≥ ${ENFIA_MATCH_TOTAL_RATIO}`);
const totalCopy = enfiaMatchCopy(total!);
ok('unclear: χωρίς «Διαφέρει» και χωρίς «Ίδιο»', !/Διαφέρει|Ίδιο/.test(totalCopy.title + totalCopy.note), totalCopy.title + totalCopy.note);
ok('unclear: λέει το ΑΦΜ και τον λόγο από τη σταθερά', totalCopy.note.includes('ΑΦΜ') && totalCopy.note.includes(fn(ENFIA_MATCH_TOTAL_RATIO)), totalCopy.note);

ok('κανένα κόμμα πριν από «και»', ![sameCopy, nearCopy, diffCopy, totalCopy].some(c => /,\s*και(?![\p{L}\p{N}])/u.test(c.title + ' ' + c.note)));

console.log(`enfiaMatch: ✓ ${pass} · ✗ ${fail}`);
if (fail) process.exit(1);
