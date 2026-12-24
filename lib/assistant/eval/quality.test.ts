// npx tsx lib/assistant/eval/quality.test.ts
//
// Το σετ ποιότητας της Νόας (24/12/2026): το μέγεθος και η κάλυψη του σετ, ο
// βαθμολογητής πάνω σε γραμμένες απαντήσεις, ο έλεγχος του prompt και το
// γυάλισμα της απάντησης. Κανένα δίκτυο, κανένα μοντέλο.
import { QUALITY_CASES, EVAL_PROPERTY } from './qualitySet';
import { gradeQuality, averageScores, DIMENSIONS, TARGET, moneyAndPercents } from './qualityGrade';
import { auditPrompt, AUDIT_CHECKS } from './promptAudit';
import { QUALITY_FIXTURES } from './qualityFixtures';
import { qualitySystem } from './qualitySystem';
import { polishAnswer } from '../voice';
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
ok('ποσά και ποσοστά', JSON.stringify(moneyAndPercents('Από 1.234,50€ σε 15% και € 20')) === JSON.stringify([1234.5, 15, 20]));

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
