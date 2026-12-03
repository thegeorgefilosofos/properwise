// Κάθε ορατή συμβολοσειρά της ανακοίνωσης και κάθε κείμενο κοινοποίησης, από το copyFails του
// scripts/marketing/shorts/qa.ts, συν οι κανόνες ακρίβειας της ανακοίνωσης (plan.md, «Τι λέμε και τι όχι»).
//
//   npx tsx docs/marketing/kamari/2026-11-24-aade-syndesi/qa-copy.ts; echo "κωδικός: $?"
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyFails } from '../../../../scripts/marketing/shorts/qa';
import { PLANS } from '../../../../lib/billing/plans';

const here = dirname(fileURLToPath(import.meta.url));
const film = readFileSync(join(here, 'film.html'), 'utf8');
const copy = readFileSync(join(here, 'share-copy.md'), 'utf8');
const plan = readFileSync(join(here, 'plan.md'), 'utf8');

const visible: string[] = [];
// v3: οι λεζάντες έχουν γραμμένη αλλαγή γραμμής (\\n)· ελέγχονται ως μία πρόταση.
const nl = (x: string) => x.replace(/\\n/g, ' ');
for (const m of film.matchAll(/\[CUT\[\d\], CUT\[\d\], '([^']+)'\]/g)) visible.push(nl(m[1]));
for (const m of film.matchAll(/cap: \{ \d: '([^']+)' \}/g)) visible.push(nl(m[1]));
// v12: η πρόσκληση κάθε story.
for (const m of film.matchAll(/cta: '([^']+)'/g)) visible.push(m[1]);
// v5: οι ετικέτες της σκηνής 4, τα στοιχεία του χαρτιού του λογιστή και η ετικέτα επίδειξης.
for (const m of film.matchAll(/'chip', \{[^}]*\}, '([^']+)'/g)) visible.push(m[1]);
// v6: οι φράσεις της ταινίας.
for (const m of film.matchAll(/line\(\d, '([^']+)'\)/g)) visible.push(m[1]);
for (const m of film.matchAll(/'badge fg', \{[^}]*\}, '([^']+)'/g)) visible.push(m[1]);
for (const m of film.matchAll(/const INV = \[([^\]]+)\]/g)) for (const x of m[1].matchAll(/'([^']+)'/g)) visible.push(x[1]);
for (const m of film.matchAll(/'badge', \{[^}]*\}, '([^']+)'/g)) visible.push(m[1]);
for (const m of film.matchAll(/const (?:HOOK|TITLE|MSG) = \[([^\]]+)\]/g)) for (const x of m[1].matchAll(/'([^']+)'/g)) visible.push(x[1]);
for (const m of film.matchAll(/const (?:TEASE|SUB|PLAN|FOLLOW) = '([^']+)'/g)) visible.push(m[1]);
for (const m of film.matchAll(/<div id="badge">([^<]+)<\/div>/g)) visible.push(m[1]);
const PLAN = /const PLAN = '([^']+)'/.exec(film)![1];
// Το πρότυπο της πρόσκλησης με το όνομα του πακέτου στη θέση της παρεμβολής.
const CTA = /const CTA = `([^`]+)`/.exec(film)![1].replace(/\$\{PLAN\}/, PLAN);
visible.push(CTA);

const fails: string[] = [];
// Το όνομα του πακέτου όπως στον κώδικα.
if (PLAN !== PLANS.owner.name) fails.push(`πακέτο «${PLAN}» ≠ PLANS.owner.name «${PLANS.owner.name}»`);

const sections = copy.split(/^## /m).slice(1).map((s) => ({ where: s.split('\n')[0], text: s.slice(s.indexOf('\n') + 1).trim() }));
const li = readFileSync(join(here, 'linkedin.md'), 'utf8').split(/^## /m).slice(1)
  .map((x) => ({ where: 'LinkedIn: ' + x.split('\n')[0], text: x.slice(x.indexOf('\n') + 1).trim() }));
for (const v of visible) fails.push(...copyFails(v, 'ταινία'));
for (const s of [...sections, ...li]) fails.push(...copyFails(s.text, s.where));
for (const x of li.filter((y) => y.where.includes('Ανάρτηση'))) {
  const lines = x.text.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'));
  if (lines.length < 4 || lines.length > 7) fails.push(`${x.where}: ${lines.length} γραμμές (4 έως 7)`);
  // Ψηφίο μόνο σε όνομα εντύπου της ΑΑΔΕ (Ε1, Ε2, Ε9): είναι όνομα, όχι αριθμός.
  if (/\d/.test(x.text.replace(/Ε[129](?!\d)/g, ''))) fails.push(`${x.where}: ψηφίο`);
  if (!lines[lines.length - 1].trim().endsWith(';')) fails.push(`${x.where}: δεν τελειώνει με ερώτηση`);
  const tags = x.text.match(/#\S+/g) ?? [];
  // v2: τα κείμενα του αξιολογητή είναι χωρίς hashtags· ως τέσσερα.
  if (tags.length > 4) fails.push(`${x.where}: ${tags.length} hashtags`);
}
const first = li.find((y) => y.where.includes('Πρώτο σχόλιο'));
if (!first || !first.text.includes('https://properwise.gr/?utm_source=linkedin&utm_medium=social&utm_campaign=aade')) fails.push('LinkedIn: πρώτο σχόλιο χωρίς τον σύνδεσμο');

// Ακρίβεια της ανακοίνωσης: καμία λέξη που υπονοεί επίσημη σχέση με την ΑΑΔΕ ή κάτι που δεν χτίζεται.
const FORBIDDEN: [RegExp, string][] = [
  [/—/, 'μεγάλη παύλα'], [/δωρεάν/i, '«δωρεάν»'], [/βοηθ/i, '«βοηθός»'],
  [/επίσημ/i, '«επίσημη»'], [/συνεργ/i, '«συνεργασία»'], [/πλήρως αυτόματ/i, '«πλήρως αυτόματα»'],
  [/απευθείας/i, '«απευθείας»'], [/gov\.gr/i, 'gov.gr'],
  // v2: τα μισθωτήρια δεν έχουν ακόμη οθόνη· δεν αναφέρονται πουθενά.
  [/μισθωτήρι/i, '«μισθωτήρια»'],
  // v10 (εντολή ιδιοκτήτη): όχι «χαρτιά» και κανένα θαυμαστικό.
  [/χαρτ/i, '«χαρτιά»'], [/!/, 'θαυμαστικό'],
  // Κανένας μήνας κυκλοφορίας (ο κώδικας δεν έχει ημερομηνία). Ο «Ιούνιος» του LinkedIn Β είναι η εποχή των δηλώσεων.
  [/Ιανουάρ|Φεβρουάρ|Μάρτ|Απρίλ|Μάι|Ιούλ|Αύγουστ|Σεπτέμβρ|Οκτώβρ|Νοέμβρ|Δεκέμβρ/, 'ημερομηνία κυκλοφορίας'],
];
for (const s of [...visible.map((text) => ({ where: 'ταινία', text })), ...sections, ...li]) {
  for (const [re, what] of FORBIDDEN) if (re.test(s.text)) fails.push(`${s.where}: ${what}`);
}
// v10: κάθε λεζάντα ως 8 λέξεις. Εξαιρούνται μόνο ο τίτλος και η κύρια λεζάντα, με τα λόγια του ιδιοκτήτη.
const OWNER_WORDS = ['Τα δεδομένα της ΑΑΔΕ, οργανωμένα στο PROPERWISE.', 'Τα παραστατικά του myDATA στο κινητό σου, με την έγκριση του λογιστή.'];
const captions = [...film.matchAll(/line\(\d, '([^']+)'\)/g), ...film.matchAll(/cap: \{ \d: '([^']+)' \}/g)].map((x) => nl(x[1]));
for (const c of captions) {
  const words = c.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
  if (!OWNER_WORDS.includes(c) && words > 8) fails.push(`λεζάντα με ${words} λέξεις (ως 8): «${c}»`);
}
for (const w of OWNER_WORDS) if (!captions.includes(w)) fails.push(`λείπει η φράση του ιδιοκτήτη: «${w}»`);
// v12: η φράση του κλεισίματος (MSG) την επιλέγει ο ιδιοκτήτης από το storyboard· η πρόσκληση και το «Ακολούθησε» μένουν αυτούσια.
for (const w of ['Έρχεται από το Ιδιοκτήτης+.', 'Ακολούθησε για να το δεις πρώτος.']) if (!visible.includes(w)) fails.push(`λείπει το κλείσιμο: «${w}»`);

// v12 (εντολή ιδιοκτήτη: λόγια που δεν επαναλαμβάνονται): καμία λέξη περιεχομένου (θέμα, πρώτα 5 γράμματα χωρίς τόνους)
// δύο φορές στις λεζάντες ενός κομματιού. Κομμάτι = η ταινία (λεζάντες και κλείσιμο) ή κάθε story χωριστά. Εξαιρούνται τα
// ονόματα (PROPERWISE, myDATA, myAADE, ΑΑΔΕ, Ε9, Ιδιοκτήτης+) και οι λειτουργικές λέξεις.
const plain = (w: string) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const STOP = new Set('ο η το οι τα του της των τον την τη στο στη στην στον στα στις στους σου σας μου μας με για και κι από σε ένα ένας μία μια να θα που ότι ό,τι όλα κάθε ως πριν μετά χωρίς πιο ή αν δεν μη μην'.split(' ').map(plain));
const NAMES = /^(properwise|mydata|myaade|ααδε|ε9|ιδιοκτητης\+?)$/i;
const stems = (text: string) => text.split(/[\s,.:;«»!?·()]+/).map((w) => w.trim()).filter(Boolean)
  .filter((w) => !NAMES.test(plain(w)) && !STOP.has(plain(w).replace(/[^\p{L}]/gu, '')) && /\p{L}{3,}/u.test(w))
  .map((w) => plain(w).replace(/[^\p{L}\d]/gu, '').slice(0, 5));
const pieces: { name: string; lines: string[] }[] = [];
const filmLines = [...film.matchAll(/line\(\d, '([^']+)'\)/g)].map((x) => nl(x[1]));
pieces.push({ name: 'ταινία', lines: [...filmLines, MSG_TEXT(), CTA, ...[...film.matchAll(/const FOLLOW = '([^']+)'/g)].map((x) => x[1])] });
for (const m of film.matchAll(/(\d): \{ cap: \{ \d: '([^']+)' \}(?:, cta: '([^']*)')?(, close: true)?/g)) pieces.push({ name: `story ${m[1]}`, lines: [nl(m[2]), ...(m[3] ? [m[3]] : []), ...(m[4] ? ['Έρχεται από το Ιδιοκτήτης+.', 'Ακολούθησε για να το δεις πρώτος.'] : [])] });
function MSG_TEXT() { const x = /const MSG = \['([^']+)'\]/.exec(film); return x ? x[1] : ''; }
for (const pc of pieces) {
  const seen = new Map<string, string>();
  for (const l of pc.lines) for (const st of new Set(stems(l))) {
    if (seen.has(st)) fails.push(`${pc.name}: η λέξη «${st}…» επαναλαμβάνεται («${seen.get(st)}» και «${l}»)`);
    else seen.set(st, l);
  }
}

// Κάθε ψηφίο των ορατών κειμένων και του share-copy στον πίνακα αριθμών του plan.md.
const table = plan.slice(plan.indexOf('## Αριθμοί'), plan.indexOf('## Αποφάσεις'));
const all = [...visible, ...sections.map((s) => s.text.replace(/https?:\S+/g, '').replace(/`[^`]*`/g, ''))].join('\n');
for (const tok of new Set(all.match(/[\dΑ-Ωα-ω]*\d[\d.,/€]*/g) ?? [])) {
  const t = tok.replace(/[.,]$/, '');
  // Όνομα εντύπου της ΑΑΔΕ (Ε1, Ε2, Ε9): όνομα, όχι αριθμός· εξαιρείται ρητά.
  if (/^Ε[129]$/.test(t)) continue;
  if (!table.includes(t)) fails.push(`ψηφίο χωρίς γραμμή στον πίνακα: «${t}»`);
}

console.log(`ορατές συμβολοσειρές: ${visible.length} · ενότητες: ${sections.length} · LinkedIn: ${li.length}`);
for (const v of visible) console.log('  ·', v);
if (fails.length) { console.log('ΑΠΟΤΥΧΙΕΣ:\n' + fails.join('\n')); process.exit(1); }
console.log('✓ καμία αποτυχία');
