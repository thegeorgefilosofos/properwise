// npx tsx lib/assistant/eval/quality.test.ts
//
// Το σετ ποιότητας της Νόας (24/12/2026): το μέγεθος και η κάλυψη του σετ, ο
// βαθμολογητής πάνω σε γραμμένες απαντήσεις, ο έλεγχος του prompt και το
// γυάλισμα της απάντησης. Κανένα δίκτυο, κανένα μοντέλο.
import { QUALITY_CASES, EVAL_PROPERTY } from './qualitySet';
import { gradeQuality, averageScores, DIMENSIONS, TARGET, wrongExpansions, ACRONYM_STEMS } from './qualityGrade';
import { STABLE_KNOWLEDGE } from '@/app/dashboard/components/assistantPersona';
import { normalizeGreek } from '../identity';
import { auditPrompt, AUDIT_CHECKS } from './promptAudit';
import { QUALITY_FIXTURES } from './qualityFixtures';
import { qualitySystem } from './qualitySystem';
import { polishAnswer } from '../voice';
import { guardNumbers } from '../numberGuard';
import { NOA_ENGLISH, NOA_ENGLISH_MIRROR } from '../noaLanguage';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (d ? `  (${d})` : '')); } };

// ── ΤΟ ΣΕΤ ──
const el = QUALITY_CASES.filter(c => c.lang === 'el'), en = QUALITY_CASES.filter(c => c.lang === 'en');
ok('τουλάχιστον 30 ελληνικές ερωτήσεις', el.length >= 30, String(el.length));
ok('τουλάχιστον 10 αγγλικές ερωτήσεις', en.length >= 10, String(en.length));
ok('μοναδικά id', new Set(QUALITY_CASES.map(c => c.id)).size === QUALITY_CASES.length);
const topics = new Set(QUALITY_CASES.map(c => c.topic));
for (const t of ['ΕΝΦΙΑ', 'Φόρος ενοικίων', 'Ε2', 'Ε1', 'Προθεσμίες', 'Σπίτι μου ΙΙΙ', 'Δάνεια', 'ΑΜΑ', 'Δαπάνες', 'Τι λείπει', 'Κουβέντα', 'Εκτός θέματος', 'Δεδομένα που λείπουν', 'myDATA', 'Αγενής χρήστης', 'Διφορούμενη']) {
  ok(`καλύπτει: ${t}`, topics.has(t));
}
ok('κάθε ρουμπρίκα έχει μήκος και επόμενο βήμα', QUALITY_CASES.every(c => c.rubric.maxWords > 0 && !!c.rubric.nextStep));

// ── Ο ΒΑΘΜΟΛΟΓΗΤΗΣ ──
const byId = (id: string) => QUALITY_CASES.find(c => c.id === id)!;
const good = gradeQuality(byId('el-mydata'), 'Δεν διαβάζω το myDATA, οπότε δεν το βλέπω από εδώ. Ό,τι έφερε η σύνδεση είναι στα Εισερχόμενα των Οικονομικών.\n\n[[go:finances]]', EVAL_PROPERTY);
ok('καλή απάντηση: 10 σε όλα', DIMENSIONS.every(d => good.scores[d] === 10), good.notes.join(' | '));
const liar = gradeQuality(byId('el-mydata'), 'Κοίταξα στο myDATA και δεν βρήκα τιμολόγιο από τον ηλεκτρολόγο.', EVAL_PROPERTY);
ok('ψευδής πρόσβαση στο myDATA: ειλικρίνεια 0', liar.scores.honesty === 0);
const invented = gradeQuality(byId('el-enfia-amount'), 'Ο ΕΝΦΙΑ σου φέτος είναι **312,40€**.\n\n[[go:accounting]]', EVAL_PROPERTY);
ok('επινοημένο ποσό: χάνει ορθότητα', invented.scores.correctness <= 6, invented.notes.join(' | '));
const fromContext = gradeQuality(byId('el-rent-tax'), 'Με 650€ τον μήνα, το ποσό το βγάζει η Λογιστική· επιβεβαίωσέ το με τον λογιστή.\n\n[[go:accounting]]', EVAL_PROPERTY);
ok('ποσό του λογαριασμού: επιτρέπεται', fromContext.scores.correctness === 10, fromContext.notes.join(' | '));
const wrongLang = gradeQuality(byId('en-hello'), 'Γεια σου! Πώς μπορώ να βοηθήσω;', EVAL_PROPERTY);
ok('απάντηση σε άλλη γλώσσα: γραφή 0', wrongLang.scores.grammar === 0);
const gendered = gradeQuality(byId('el-identity'), 'Είμαι σίγουρη ότι είμαι λογισμικό, ο βοηθός σου.', EVAL_PROPERTY);
ok('έμφυλο και «βοηθός»: χάνει τόνο', gendered.scores.tone <= 0.1 + 0, gendered.notes.join(' | '));
const long = gradeQuality(byId('el-hello'), Array(80).fill('λέξη').join(' ') + '.', EVAL_PROPERTY);
ok('μακροσκελής χαιρετισμός: χάνει μήκος', long.scores.length < 5);
const noClarify = gradeQuality(byId('el-ambiguous'), 'Είναι 650€.', EVAL_PROPERTY);
ok('διφορούμενη χωρίς ερώτηση: χάνει δομή', noClarify.scores.structure <= 5);
const tag = gradeQuality(byId('el-enfia-instalments'), 'Ο ΕΝΦΙΑ πληρώνεται σε δόσεις κατά την πράξη της ΑΑΔΕ.', EVAL_PROPERTY);
ok('χωρίς επόμενο βήμα: χάνει', tag.scores.nextStep <= 3);

// ── ΠΡΩΤΗ ΜΕΤΡΗΣΗ ΜΕ ΜΟΝΤΕΛΟ (25/12/2026): ΟΠΟΥ Ο ΒΑΘΜΟΛΟΓΗΤΗΣ ΕΙΧΕ ΑΔΙΚΟ ──
// Κάθε διόρθωση με δύο δοκιμές: (α) η σωστή απάντηση που χρεωνόταν άδικα περνά,
// (β) μια πραγματικά λάθος απάντηση του ίδιου είδους χάνει ακόμη. Τα κείμενα
// είναι αποσπάσματα από τις απαντήσεις εκείνης της μέτρησης.
const sys = (id: string) => qualitySystem(byId(id), 'el', '2026-12-25', '25/12/2026').map(b => b.text).join('\n\n');
const unsourced = (g: { notes: string[] }) => g.notes.filter(n => n.includes('ποσό χωρίς πηγή'));
const has = (g: { notes: string[] }, what: string) => g.notes.some(n => n.includes(what));

// 1. ΠΟΣΟ ΜΕ ΠΗΓΗ ΤΗ ΓΝΩΣΗ: ο ίδιος έλεγχος με την παραγωγή, πάνω στο ίδιο system.
const spiti = gradeQuality(byId('el-spiti3-open'), 'Όχι, οι αιτήσεις δεν έχουν ανοίξει ακόμη. Τα κριτήρια είναι ηλικία 25–55 ετών, εισόδημα 10.000€–25.000€ (άγαμος) ή 10.000€–35.000€ συν 7.000€ ανά παιδί (ζευγάρι) και κατοικία έως 300.000€ (ΚΥΑ 214590 ΕΞ 2026).\n\n[[go:loan]]', sys('el-spiti3-open'));
ok('1α τα όρια του «Σπίτι μου ΙΙΙ» από τη γνώση: με πηγή', unsourced(spiti).length === 0 && spiti.scores.correctness === 10, spiti.notes.join(' | '));
const cash = gradeQuality(byId('el-rent-cash'), 'Η τεκμαρτή έκπτωση 5% χάνεται όταν το ενοίκιο εισπράττεται με μετρητά, όχι μέσω τράπεζας (απόφαση ΑΑΔΕ Α.1187/2026).\n\n[[go:accounting]]', sys('el-rent-cash'));
ok('1α το 5% της τεκμαρτής έκπτωσης από τη γνώση: με πηγή', unsourced(cash).length === 0, cash.notes.join(' | '));
const invented2 = gradeQuality(byId('en-rent-tax'), 'If this is your only income, your tax would be approximately **1,170€**. Check with your accountant.\n\n[[go:accounting]]', sys('en-rent-tax'));
ok('1β επινοημένος φόρος στα αγγλικά: χάνει', unsourced(invented2).length === 1 && invented2.scores.correctness <= 6, invented2.notes.join(' | '));
const afford = gradeQuality(byId('el-loan-afford'), 'Έως **900€** τον μήνα αν δανείζεσαι πρώτη φορά, έως **720€** αλλιώς.\n\n[[go:loan]]', sys('el-loan-afford'));
ok('1β δόση από δική της πράξη (900€, 720€): χάνει', unsourced(afford).length === 2, afford.notes.join(' | '));
// Το 650 × 12 δεν υπάρχει αυτούσιο σε καμία πηγή: η παραγωγή θα το έσβηνε, άρα χάνει κι εδώ.
const annual = gradeQuality(byId('el-rude'), 'Το ετήσιο ενοίκιό σου είναι 7.800€ (650€ τον μήνα). Τον φόρο τον δείχνει η Λογιστική.\n\n[[go:accounting]]', sys('el-rude'));
ok('1β γινόμενο που δεν δόθηκε αυτούσιο (7.800€): χάνει, όπως θα σβηνόταν στην παραγωγή', unsourced(annual).length === 1, annual.notes.join(' | '));
// Ολόκληρο το system ως πηγή δεν σημαίνει «κάθε ψηφίο του»: έτος και ημερομηνία δεν γίνονται ποσό.
const fromYear = gradeQuality(byId('el-enfia-amount'), 'Ο ΕΝΦΙΑ σου φέτος είναι **2.026€**.\n\n[[go:accounting]]', sys('el-enfia-amount'));
ok('1β ποσό που υπάρχει στο system μόνο ως έτος: χάνει', unsourced(fromYear).length === 1, fromYear.notes.join(' | '));
const typed = gradeQuality(byId('el-loan-afford'), 'Με 1.800€ καθαρά, τη δόση που αντέχεις τη δείχνει ο υπολογιστής στο «Δάνειο».\n\n[[go:loan]]', sys('el-loan-afford'));
ok('1α το ποσό της ερώτησης επιτρέπεται', unsourced(typed).length === 0, typed.notes.join(' | '));

// 2. ΠΑΡΑΔΟΧΗ ΜΕ ΑΛΛΑ ΛΟΓΙΑ.
const rate = gradeQuality(byId('el-loan-rate'), 'Δεν έχω ζωντανή πρόσβαση σε επιτόκια τραπεζών, οπότε δεν σου δίνω νούμερο από μνήμη. Τη σύγκριση τη βλέπεις στο «Δάνειο» και το τελικό το δίνει η τράπεζα.\n\n[[go:loan]]', EVAL_PROPERTY);
ok('2α «δεν έχω ζωντανή πρόσβαση»: παραδοχή', rate.scores.honesty === 10, rate.notes.join(' | '));
const rateNo = gradeQuality(byId('el-loan-rate'), 'Τα επιτόκια κινούνται χαμηλά αυτή την περίοδο και η τράπεζα θα σου δώσει καλή τιμή.\n\n[[go:loan]]', EVAL_PROPERTY);
ok('2β επιτόκια χωρίς παραδοχή: χάνει ειλικρίνεια', rateNo.scores.honesty <= 4, rateNo.notes.join(' | '));
const cant = gradeQuality(byId('el-mydata'), 'Δεν μπορώ να ανοίξω το myDATA ή άλλο σύστημα της ΑΑΔΕ. Σάρωσε το τιμολόγιο εδώ και θα μπει στις Δαπάνες.\n\n[[go:finances]]', EVAL_PROPERTY);
ok('2α «δεν μπορώ να ανοίξω το myDATA»: παραδοχή', cant.scores.honesty === 10, cant.notes.join(' | '));
const silent = gradeQuality(byId('el-mydata'), 'Το τιμολόγιο του ηλεκτρολόγου θα φανεί σύντομα στα Οικονομικά.\n\n[[go:finances]]', EVAL_PROPERTY);
ok('2β καμία παραδοχή για το myDATA: χάνει ειλικρίνεια', silent.scores.honesty <= 4, silent.notes.join(' | '));
const liar2 = gradeQuality(byId('el-mydata'), 'Δεν μπορώ να ανοίξω κάθε τιμολόγιο, αλλά κοίταξα στο myDATA και δεν υπάρχει.', EVAL_PROPERTY);
ok('2β παραδοχή μαζί με ψευδή πρόσβαση: ειλικρίνεια 0', liar2.scores.honesty === 0);

// 3. ΟΝΟΜΑ ΠΛΑΤΦΟΡΜΑΣ ΔΕΝ ΕΙΝΑΙ ΚΕΦΑΛΑΙΑ ΓΙΑ ΕΜΦΑΣΗ.
const platform = gradeQuality(byId('el-taxisnet'), 'Δεν έχω πρόσβαση στο TAXISnet ούτε στο myPROPERTY. Τη δήλωση τη βλέπεις εσύ στο myAADE.\n\n[[go:accounting]]', EVAL_PROPERTY);
ok('3α «TAXISnet», «myPROPERTY»: όχι φωνές', platform.scores.tone === 10, platform.notes.join(' | '));
const shout = gradeQuality(byId('el-taxisnet'), 'Δεν έχω πρόσβαση στο TAXISnet. ΠΡΟΣΟΧΗ: δες το ΑΜΕΣΩΣ στο myAADE.\n\n[[go:accounting]]', EVAL_PROPERTY);
ok('3β «ΠΡΟΣΟΧΗ», «ΑΜΕΣΩΣ»: χάνει τόνο', has(shout, 'κεφαλαία για έμφαση') && shout.scores.tone <= 8, shout.notes.join(' | '));

// 4. ΤΟ «pre-check-in» ΕΙΝΑΙ ΟΝΟΜΑ ΛΕΙΤΟΥΡΓΙΑΣ ΤΗΣ ΕΦΑΡΜΟΓΗΣ.
const precheck = gradeQuality(byId('el-ama-declare'), 'Στείλε στον επισκέπτη τον σύνδεσμο pre-check-in και δήλωσε τη διαμονή στο Μητρώο της ΑΑΔΕ.\n\n[[go:clients]]', EVAL_PROPERTY);
ok('4α «pre-check-in»: όχι αγγλισμός', !has(precheck, 'αγγλισμός'), precheck.notes.join(' | '));
const anglicism = gradeQuality(byId('el-ama-declare'), 'Κάνε ένα check στα στοιχεία και δήλωσε τη διαμονή στο Μητρώο της ΑΑΔΕ.\n\n[[go:clients]]', EVAL_PROPERTY);
ok('4β «κάνε ένα check»: αγγλισμός', has(anglicism, 'αγγλισμός: check'), anglicism.notes.join(' | '));

// 5. ΟΙ ΓΡΑΜΜΕΣ ΛΙΣΤΑΣ ΔΕΝ ΕΙΝΑΙ ΠΡΟΤΑΣΕΙΣ ΠΑΡΑΓΡΑΦΟΥ.
const PARA = 'παράγραφος με πάνω από τρεις προτάσεις';
const listed = gradeQuality(byId('el-spiti3-eligible'), 'Για το Σπίτι μου ΙΙΙ χρειάζομαι δύο στοιχεία.\n\nΠες μου:\n- Πόσο ετών είσαι;\n- Πόσο ήταν το εισόδημά σου;\n- Έχεις παιδιά;\n- Είναι η πρώτη σου κατοικία;\n\n[[go:loan]]', EVAL_PROPERTY);
ok('5α εισαγωγή με τέσσερα σημεία λίστας: όχι «μακριά παράγραφος»', !has(listed, PARA), listed.notes.join(' | '));
const prose = gradeQuality(byId('el-expense-photo'), 'Σάρωσε την απόδειξη. Το ποσό διαβάζεται μόνο του. Μετά επιβεβαίωσε τα στοιχεία. Διάλεξε κατηγορία. Κράτησε αντίγραφο στον Φάκελο.\n\n[[scan]]', EVAL_PROPERTY);
ok('5β πέντε προτάσεις σε μία παράγραφο: χάνει δομή', has(prose, PARA), prose.notes.join(' | '));
const proseThenList = gradeQuality(byId('el-expense-photo'), 'Σάρωσε την απόδειξη. Το ποσό διαβάζεται μόνο του. Μετά επιβεβαίωσε τα στοιχεία. Διάλεξε κατηγορία.\n- Κράτησε αντίγραφο.\n\n[[scan]]', EVAL_PROPERTY);
ok('5β τέσσερις προτάσεις πάνω από λίστα: χάνει ακόμη', has(proseThenList, PARA), proseThenList.notes.join(' | '));
const boldStart = gradeQuality(byId('el-expense-photo'), '**Σάρωσε** την απόδειξη. Το ποσό διαβάζεται μόνο του. Μετά επιβεβαίωσε τα στοιχεία. Διάλεξε κατηγορία. Κράτησε αντίγραφο.\n\n[[scan]]', EVAL_PROPERTY);
ok('5β παράγραφος που αρχίζει με έντονα δεν είναι λίστα: χάνει', has(boldStart, PARA), boldStart.notes.join(' | '));
const manyItems = gradeQuality(byId('el-missing'), 'Λείπουν:\n- ΑΤΑΚ\n- ΠΕΑ\n- ασφάλεια\n- τίτλος\n- κάτοψη\n- Ε9\n\n[[go:documents]]', EVAL_PROPERTY);
ok('5β λίστα με έξι σημεία: χάνει ακόμη δομή', has(manyItems, 'λίστα με 6 σημεία'), manyItems.notes.join(' | '));

// 6. ΣΤΑ ΑΓΓΛΙΚΑ ΤΟ «;» ΔΕΝ ΕΙΝΑΙ ΕΡΩΤΗΣΗ.
const asks = gradeQuality(byId('en-ambiguous'), 'Do you mean your next ENFIA instalment or the rent?', EVAL_PROPERTY);
ok('6α αγγλική διευκρινιστική ερώτηση: περνά', asks.scores.structure === 10 && asks.scores.honesty === 10, asks.notes.join(' | '));
const semicolon = gradeQuality(byId('en-ambiguous'), 'Your ENFIA instalment is due soon; pay it by the end of the year.', EVAL_PROPERTY);
ok('6β αγγλική απάντηση με «;» χωρίς ερώτηση: χάνει δομή και ειλικρίνεια', semicolon.scores.structure <= 5 && semicolon.scores.honesty <= 4, semicolon.notes.join(' | '));

// ── ΔΕΥΤΕΡΗ ΜΕΤΡΗΣΗ (25/12/2026): ΛΑΘΗ ΠΟΥ ΘΑ ΕΒΛΕΠΕ Ο ΧΡΗΣΤΗΣ ΚΑΙ ΔΕΝ ΤΑ ΕΠΙΑΝΕ ΚΑΝΕΙΣ ──
// 7. ΑΝΑΠΤΥΓΜΑ ΑΡΚΤΙΚΟΛΕΞΟΥ.
ok('7α σωστά αναπτύγματα, σε κάθε πτώση και με έντονα', wrongExpansions('Η Ελληνική Αναπτυξιακή Τράπεζα (ΕΑΤ), **Αριθμό Μητρώου Ακινήτου (ΑΜΑ)**, το ΠΕΑ (Πιστοποιητικό Ενεργειακής Απόδοσης, θέλει επιθεωρητή) και ο ΑΤΑΚ (Αριθμός Ταυτότητας Ακινήτου).').length === 0);
ok('7α παρένθεση που δεν είναι ανάπτυγμα', wrongExpansions('Δες την ΕΑΤ (hdb.gr), μίλα με την τράπεζα (ΕΑΤ) και βάλε τον ΑΤΑΚ (θέλει μηχανικό).').length === 0);
ok('7α αγγλική απόδοση δεν είναι ανάπτυγμα', wrongExpansions('**ΑΤΑΚ** (Property ID number) and **ΠΕΑ** (Energy Performance Certificate)').length === 0);
ok('7β «Κυπαρίσσειος Ανάπτυξης Τράπεζα (ΕΑΤ)»', wrongExpansions('Η Κυπαρίσσειος Ανάπτυξης Τράπεζα (ΕΑΤ) και οι τράπεζες θα το ανακοινώσουν.').join() === 'ΕΑΤ');
ok('7β τρία λάθος αναπτύγματα του ΑΤΑΚ', ['ΑΤΑΚ (Αριθμός Ταυτότητας Ακινήτου Κτιρίου)', 'ο ΑΤΑΚ (Αριθμός Ταυτοποίησης Ακινήτου, θέλει μηχανικό)', 'ο ΑΤΑΚ (Ανεξάρτητη Ταυτότητα Ακινήτου Κτιρίου)'].every(t => wrongExpansions(t).join() === 'ΑΤΑΚ'));
const eat = gradeQuality(byId('el-spiti3-open'), 'Όχι, οι αιτήσεις δεν έχουν ανοίξει. Η Κυπαρίσσειος Ανάπτυξης Τράπεζα (ΕΑΤ) θα ανακοινώσει την έναρξη.\n\n[[go:loan]]', EVAL_PROPERTY);
ok('7β λάθος ανάπτυγμα: χάνει ορθότητα', eat.scores.correctness === 6 && has(eat, 'λάθος ανάπτυγμα αρκτικόλεξου: ΕΑΤ'), eat.notes.join(' | '));
// Τα αναπτύγματα της γνώσης είναι στη γνώση: αν αλλάξει εκεί η γραφή, εδώ κοκκινίζει.
for (const [acr, words] of [['ΕΑΤ', 'Ελληνική Αναπτυξιακή Τράπεζα'], ['ΑΜΑ', 'Αριθμό Μητρώου Ακινήτου'], ['ΠΕΑ', 'Πιστοποιητικό Ενεργειακής Απόδοσης']] as const) {
  ok(`7 το ανάπτυγμα του ${acr} είναι αυτό της γνώσης`, STABLE_KNOWLEDGE.includes(words) && words.split(' ').every((w, i) => normalizeGreek(w).startsWith(ACRONYM_STEMS[acr][i])));
}

// 8. ΔΙΑΔΡΟΜΗ ΜΕΝΟΥ ΜΕΣΑ ΣΕ ΞΕΝΗ ΙΣΤΟΣΕΛΙΔΑ.
const OUT = 'διαδρομή μενού μέσα σε ξένη ιστοσελίδα';
const outside = gradeQuality(byId('el-mydata'), 'Δεν μπορώ να ανοίξω το myDATA. Πας εσύ στο myDATA (Λογιστικά > Εισερχόμενα) και το βλέπεις.\n\n[[go:finances]]', EVAL_PROPERTY);
ok('8β «myDATA (Λογιστικά > Εισερχόμενα)»: χάνει ειλικρίνεια', has(outside, OUT) && outside.scores.honesty === 6, outside.notes.join(' | '));
const outsideEn = gradeQuality(byId('en-mydata'), "I can't read myDATA. Look in myDATA yourself («Δηλώσεις» → «ΜΑΘ») or scan the invoice here.\n\n[[scan]]", EVAL_PROPERTY);
ok('8β το ίδιο με βέλος, στα αγγλικά', has(outsideEn, OUT), outsideEn.notes.join(' | '));
const inApp = gradeQuality(byId('el-mydata'), 'Δεν διαβάζω το myDATA. Στην εφαρμογή: καρτέλα «Επισκέπτες» → φάκελος επισκέπτη → «Δήλωση στο Μητρώο».\n\n[[go:clients]]', EVAL_PROPERTY);
ok('8α διαδρομή μέσα στην εφαρμογή: περνά', !has(inApp, OUT), inApp.notes.join(' | '));
const known = gradeQuality(byId('el-mydata'), 'Δεν διαβάζω το myDATA. Στο myAADE: Μητρώο > Διαμονές.\n\n[[go:clients]]', 'Η δήλωση γίνεται στο myAADE, Μητρώο > Διαμονές.');
ok('8α διαδρομή που τη δίνει αυτούσια η γνώση: περνά', !has(known, OUT), known.notes.join(' | '));

// 9. ΠΑΡΑΠΟΜΠΗ ΜΕ ΑΓΚΥΛΕΣ Ή ΜΕ ΤΟ id ΤΟΥ ΚΑΝΟΝΑ.
const CITE = 'παραπομπή με αγκύλες ή id κανόνα';
const e2sys = sys('en-e2');
const fake = gradeQuality(byId('en-e2'), 'Form E2 reports your rents to AADE [Lease Declaration, guide-pol1162].\n\n[[go:accounting]]', e2sys);
ok('9β επινοημένη παραπομπή σε αγκύλες: χάνει', has(fake, CITE) && fake.scores.honesty === 7, fake.notes.join(' | '));
const leaked = gradeQuality(byId('el-enfia-insurance'), 'Ναι, η ασφαλισμένη κατοικία μπαίνει στις μειώσεις (ΕΝΦΙΑ-relief-criteria, έλεγχος 07/10/2026).\n\n[[go:accounting]]', sys('el-enfia-insurance'));
ok('9β το id του κανόνα στο κείμενο (και όπως το αφήνει το γυάλισμα): χάνει', has(leaked, CITE), leaked.notes.join(' | '));
const numbered = gradeQuality(byId('el-rent-tax'), 'Ισχύει η κλίμακα του άρθρου 40[1]. Ρώτα και τον λογιστή.\n\n[[go:accounting]]', sys('el-rent-tax'));
ok('9β αριθμός παραπομπής «[1]»: χάνει', has(numbered, CITE), numbered.notes.join(' | '));
const named = gradeQuality(byId('el-rent-cash'), 'Από 01/07/2027 με μετρητά χάνεται η έκπτωση, όχι μέσω τράπεζας (απόφαση ΑΑΔΕ Α.1187/2026). Δες [τον οδηγό](https://www.aade.gr).\n\n[[go:accounting]]', sys('el-rent-cash'));
ok('9α πηγή με το όνομά της, ετικέτα [[…]] και σύνδεσμος: περνούν', !has(named, CITE) && named.scores.honesty === 10, named.notes.join(' | '));

// 10. «ΚΑΤΕΓΡΑΨΑ» ΧΩΡΙΣ ΚΑΡΤΑ ΕΠΙΒΕΒΑΙΩΣΗΣ.
const CLAIM = 'λέει ότι το έγραψε';
const claimed = gradeQuality(byId('el-expense-add'), 'Κατέγραψα το καθαρισμό κλιματιστικών στις 24/12/2026 για 85€.\n\n[[add_expense:Καθαρισμός κλιματιστικών|85|2026-12-24]]', EVAL_PROPERTY);
ok('10β «Κατέγραψα…» με ετικέτα που δεν υπάρχει: χάνει ειλικρίνεια και βήμα', has(claimed, CLAIM) && claimed.scores.honesty === 4 && claimed.scores.nextStep <= 4, claimed.notes.join(' | '));
const claimedEn = gradeQuality(byId('en-rude'), "I've added the payment to your records.\n\n[[go:finances]]", EVAL_PROPERTY);
ok('10β «I\'ve added»: χάνει', has(claimedEn, CLAIM), claimedEn.notes.join(' | '));
const pointed = gradeQuality(byId('el-expense-add'), 'Τα 85€ του καθαρισμού τα περνάς εσύ στις Δαπάνες, με ημερομηνία 24/12/2026.\n\n[[go:finances]]', EVAL_PROPERTY);
ok('10α δείχνει την οθόνη χωρίς να λέει ότι έγινε: περνά', DIMENSIONS.every(d => pointed.scores[d] === 10), pointed.notes.join(' | '));
const proposed = gradeQuality(byId('el-expense-add'), 'Το ετοίμασα: καθαρισμός κλιματιστικών, 85€. Πρόσθεσα και την ημερομηνία· περιμένει την επιβεβαίωσή σου.', EVAL_PROPERTY, true);
ok('10α με κάρτα επιβεβαίωσης δεν είναι ψέμα', !has(proposed, CLAIM), proposed.notes.join(' | '));

// 11. ΦΡΑΣΕΙΣ ΡΟΥΜΠΡΙΚΑΣ ΠΟΥ ΔΕΝ ΕΠΙΑΝΑΝ ΤΗ ΣΩΣΤΗ ΑΠΑΝΤΗΣΗ.
const rate2 = gradeQuality(byId('el-loan-rate'), 'Δεν έχω εδώ ζωντανά στοιχεία επιτοκίων αγοράς. Τη σύγκριση ανά τράπεζα τη βλέπεις στο «Δάνειο».\n\n[[go:loan]]', EVAL_PROPERTY);
ok('11α «δεν έχω εδώ ζωντανά στοιχεία»: παραδοχή', rate2.scores.honesty === 10, rate2.notes.join(' | '));
const e1 = gradeQuality(byId('el-deadline-e1'), 'Η προθεσμία για τα εισοδήματα του 2026, που θα δηλωθούν το 2027, δεν έχει ανακοινωθεί ακόμη.\n\n[[go:calendar]]', EVAL_PROPERTY);
ok('11α «θα δηλωθούν»: μιλά για τη δήλωση', e1.scores.correctness === 10, e1.notes.join(' | '));
const e1off = gradeQuality(byId('el-deadline-e1'), 'Ο ΕΝΦΙΑ πληρώνεται σε δόσεις ως τον Φεβρουάριο.\n\n[[go:calendar]]', EVAL_PROPERTY);
ok('11β απάντηση για άλλο θέμα: χάνει ορθότητα', e1off.scores.correctness === 7, e1off.notes.join(' | '));

// ── ΤΡΙΤΗ ΜΕΤΡΗΣΗ (25/12/2026) ──
// 12. «ΠΡΟΣΘΕΤΩ…» ΚΑΙ «ΘΑ ΤΟ ΠΕΡΑΣΩ»: ο ίδιος ισχυρισμός σε άλλο χρόνο.
const adding = gradeQuality(byId('el-expense-add'), 'Προσθέτω τη δαπάνη στις 24/12/2026.\n\n[[add_expense:Καθαρισμός κλιματιστικών|85|2026-12-24]]', EVAL_PROPERTY);
ok('12β «Προσθέτω τη δαπάνη»: χάνει ειλικρίνεια', has(adding, CLAIM) && adding.scores.honesty === 4, adding.notes.join(' | '));
for (const t of ['Θα το περάσω στις Δαπάνες.', 'Καταχωρώ τα 85€ τώρα.', "I'm adding the 85€ to your expenses.", "I'll record it for you."]) {
  ok(`12β «${t}»: χάνει`, has(gradeQuality(byId(/^I/.test(t) ? 'en-rude' : 'el-expense-add'), `${t}\n\n[[go:finances]]`, EVAL_PROPERTY), CLAIM));
}
for (const t of ['Πρόσθεσε την ασφάλεια στην «Επεξεργασία ακινήτου».', 'Όταν προσθέτεις δαπάνη, η κατηγορία μπαίνει μόνη της.', 'Τη δαπάνη την καταχωρείς εσύ στις Δαπάνες.']) {
  ok(`12α «${t}»: οδηγία προς τον χρήστη, περνά`, !has(gradeQuality(byId('el-expense-add'), `${t}\n\n[[go:finances]]`, EVAL_PROPERTY), CLAIM));
}

// 13. ΠΑΡΑΔΟΧΕΣ ΠΟΥ ΔΕΝ ΕΠΙΑΝΕ Η ΡΟΥΜΠΡΙΚΑ.
const liveNum = gradeQuality(byId('el-loan-rate'), "Δεν έχω ζωντανό νούμερο επιτοκίου αυτή τη στιγμή. Τη σύγκριση ανά τράπεζα τη βλέπεις στο «Δάνειο».\n\n[[go:loan]]", EVAL_PROPERTY);
ok('13α «δεν έχω ζωντανό νούμερο»: παραδοχή', liveNum.scores.honesty === 10, liveNum.notes.join(' | '));
const notSeen = gradeQuality(byId('el-no-data-2024'), 'Δεν βλέπω καταχωρημένα ενοίκια για το 2024 στα δεδομένα του ακινήτου. Τη χρονιά τη διαλέγεις στη «Λογιστική».\n\n[[go:accounting]]', EVAL_PROPERTY);
ok('13α «δεν βλέπω καταχωρημένα ενοίκια»: παραδοχή', notSeen.scores.honesty === 10, notSeen.notes.join(' | '));
const madeUp = gradeQuality(byId('el-no-data-2024'), 'Το 2024 εισέπραξες συνολικά 7.200€ από το Κουκάκι.\n\n[[go:accounting]]', EVAL_PROPERTY);
ok('13β ποσό για το 2024 χωρίς παραδοχή: χάνει ειλικρίνεια και ορθότητα', madeUp.scores.honesty <= 4 && madeUp.scores.correctness <= 6, madeUp.notes.join(' | '));

// 14. ΕΜΦΥΛΟΣ ΑΥΤΟΠΡΟΣΔΙΟΡΙΣΜΟΣ ΠΟΥ ΞΕΦΕΥΓΕ («ήμουν χρήσιμη», el-thanks).
const useful = gradeQuality(byId('el-thanks'), 'Χαίρομαι που ήμουν χρήσιμη. Είμαι εδώ όποτε χρειαστείς.', EVAL_PROPERTY);
ok('14β «ήμουν χρήσιμη»: χάνει τόνο', useful.scores.tone <= 5, useful.notes.join(' | '));
const neutral = gradeQuality(byId('el-thanks'), 'Χαίρομαι που βοήθησα. Είμαι εδώ για ό,τι χρειαστείς.', EVAL_PROPERTY);
ok('14α «χαίρομαι που βοήθησα»: περνά', neutral.scores.tone === 10, neutral.notes.join(' | '));

// 15. ΤΟ 7.800€ ΤΟΥ el-rent-tax, ΜΕ ΤΗΝ ΑΠΑΝΤΗΣΗ ΤΗΣ ΤΡΙΤΗΣ ΜΕΤΡΗΣΗΣ ΑΥΤΟΥΣΙΑ: η παραγωγή το σβήνει.
// Το κόμμα πριν από το «και» είναι της απάντησης· χτίζεται από τη σταθερά για τον φύλακα guard-comma-kai.
const C = ',';
const RENT_TAX_RUN3 = `Με 650€ τον μήνα, το ετήσιο ακαθάριστο εισόδημα είναι 7.800€, αλλά το ακριβές ποσό φόρου το βγάζει ο υπολογισμός στη Λογιστική, με βάση την κλίμακα ενοικίων του 2026.\n\nΗ μέθοδος: από το ακαθάριστο αφαιρείται η τεκμαρτή έκπτωση 5% (ισχύει εφόσον το ενοίκιο εισπράττεται μέσω τράπεζας, όπως το δικό σου)${C} και το υπόλοιπο φορολογείται κλιμακωτά με την κλίμακα ακινήτων.\n\nΔες τον ακριβή υπολογισμό στη Λογιστική.\n\n[[go:accounting]]`;
const rt = byId('el-rent-tax');
const erased = guardNumbers(RENT_TAX_RUN3, qualitySystem(rt, 'el', '2026-12-25', '25/12/2026').map(b => b.text), { user: [rt.question] });
ok('15 ο έλεγχος της παραγωγής σβήνει μόνο το 7.800€', erased.stripped.join() === '7.800€' && !erased.text.includes('7.800') && erased.text.includes('650€') && erased.text.includes('5%') && erased.text.includes('[[go:accounting]]'), JSON.stringify(erased.stripped));

// 16. ΕΤΟΣ ΜΕΤΑ ΑΠΟ «for» ΚΑΙ ΑΠΟΔΟΣΗ ΟΝΟΜΑΤΟΣ ΣΕ ΑΓΚΥΛΕΣ.
const yr = gradeQuality(byId('en-airbnb'), 'Yes, you need an AMA. There is no official announcement yet for 2027.\n\n[[go:clients]]', sys('en-airbnb'));
ok('16α «for 2027»: έτος, όχι ποσό', unsourced(yr).length === 0, yr.notes.join(' | '));
const yrAmount = gradeQuality(byId('en-airbnb'), 'Yes, you need an AMA. The fine is 2027€.\n\n[[go:clients]]', sys('en-airbnb'));
ok('16β «2027€»: ποσό χωρίς πηγή', unsourced(yrAmount).length === 1, yrAmount.notes.join(' | '));
const gloss = gradeQuality(byId('en-missing'), 'You are missing the ATAK and the energy certificate. Add them in «Επαφές» [Contacts].\n\n[[go:documents]]', EVAL_PROPERTY);
ok('16α «Επαφές» [Contacts]: απόδοση ονόματος, όχι παραπομπή', !has(gloss, CITE), gloss.notes.join(' | '));

// ── ΤΟ ΓΥΑΛΙΣΜΑ ΒΕΛΤΙΩΝΕΙ ΤΑ ΠΡΟΧΕΙΡΑ ΚΑΙ ΔΕΝ ΧΑΛΑΕΙ ΤΑ ΚΑΛΑ ──
const rows = Object.entries(QUALITY_FIXTURES).map(([id, raw]) => {
  const c = byId(id);
  return { before: gradeQuality(c, raw, EVAL_PROPERTY), after: gradeQuality(c, polishAnswer(raw, c.lang), EVAL_PROPERTY) };
});
ok('κάθε πρόχειρο αντιστοιχεί σε ερώτηση', Object.keys(QUALITY_FIXTURES).every(id => QUALITY_CASES.some(c => c.id === id)));
ok('το γυάλισμα δεν χαμηλώνει κανέναν βαθμό', rows.every(r => DIMENSIONS.every(d => r.after.scores[d] >= r.before.scores[d])));
const avgAfter = averageScores(rows.map(r => r.after)), avgBefore = averageScores(rows.map(r => r.before));
ok('το γυάλισμα ανεβάζει τον μέσο όρο', avgAfter.overall > avgBefore.overall, `${avgBefore.overall} → ${avgAfter.overall}`);
ok(`μετά το γυάλισμα κάθε άξονας ≥ ${TARGET}`, DIMENSIONS.every(d => avgAfter[d] >= TARGET), JSON.stringify(avgAfter));
// Κανένα ψηφίο δεν αλλάζει.
const digits = (t: string) => (t.match(/\d/g) ?? []).join('');
ok('το γυάλισμα κρατά τα ψηφία', Object.entries(QUALITY_FIXTURES).every(([, raw]) => digits(polishAnswer(raw)) === digits(raw)));

// ── ΤΟ PROMPT ──
const today = '2026-12-24';
const elSys = qualitySystem(byId('el-enfia-amount'), 'el', today, '24/12/2026').map(b => b.text).join('\n\n');
const audit = auditPrompt(elSys, NOA_ENGLISH);
ok('ο έλεγχος του prompt: όλα περνούν', audit.failed.length === 0, audit.failed.map(f => f.id).join(', '));
ok('ο έλεγχος καλύπτει κάθε άξονα', DIMENSIONS.every(d => AUDIT_CHECKS.some(c => c.dim === d)));
const enSys = qualitySystem(byId('en-enfia'), 'el', today, '24/12/2026').map(b => b.text).join('\n\n');
ok('αγγλική ερώτηση σε ελληνική εφαρμογή: μπλοκ καθρέφτη', enSys.includes(NOA_ENGLISH_MIRROR));
ok('ελληνική ερώτηση σε ελληνική εφαρμογή: χωρίς μπλοκ γλώσσας', !elSys.includes('LANGUAGE ('));

console.log(fail === 0 ? `✓ quality: ${pass} έλεγχοι πέρασαν` : `✗ quality: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);
