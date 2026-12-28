// Κάθε ορατή συμβολοσειρά του reel «Τρία βήματα» (v13) και κάθε κείμενο κοινοποίησης, από το copyFails του
// scripts/marketing/shorts/qa.ts, συν οι κανόνες ακρίβειας του plan.md («Τι λέμε και τι όχι»).
//
//   npx tsx docs/marketing/kamari/2026-12-06-tria-patimata/qa-copy.ts; echo "κωδικός: $?"
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyFails } from '../../../../scripts/marketing/shorts/qa';
import { billingWords } from '../../../../lib/legal/billingWords';
import { TRIAL_DAYS, PLANS } from '../../../../lib/billing/plans';
import { FEATURE_MIN_PLAN } from '../../../../lib/billing/entitlements';

const here = dirname(fileURLToPath(import.meta.url));
const film = readFileSync(join(here, 'film.html'), 'utf8');
const copy = readFileSync(join(here, 'share-copy.md'), 'utf8');
const plan = readFileSync(join(here, 'plan.md'), 'utf8');
const fails: string[] = [];

// Τα κείμενα της ταινίας: το αντικείμενο COPY του film.html (κάθε συμβολοσειρά σε μονά εισαγωγικά).
const block = /const COPY = \{([\s\S]*?)\n\};/.exec(film);
if (!block) throw new Error('Λείπει το COPY από το film.html');
const COPY: Record<string, string | string[]> = {};
for (const m of block[1].matchAll(/^\s*(\w+): (\[[^\]]*\]|'[^']*'),/gm)) {
  COPY[m[1]] = m[2].startsWith('[') ? [...m[2].matchAll(/'([^']*)'/g)].map((x) => x[1]) : m[2].slice(1, -1);
}
const S = (k: string) => COPY[k] as string, A = (k: string) => COPY[k] as string[];
const trial = billingWords({} as never).trialBadge;
// Ό,τι φαίνεται στην οθόνη: το COPY και η γραμμή της δοκιμής, που η ταινία τη διαβάζει από το facts.json.
// v15: ο μετρητής «Βήμα n από N», με τα ψηφία από τη θέση και το πλήθος των βημάτων, όπως τα βάζει η ταινία.
const labels = A('steps').map((_, i) => S('stepLabel').replace('{n}', String(i + 1)).replace('{N}', String(A('steps').length)));
const visible = [S('hook'), S('pill'), ...labels, ...A('steps'), S('mydata'), S('send'), S('demo'), S('audience'), S('cta'), trial];
if (!S('cta').includes('properwise.gr')) fails.push('το κουμπί του κλεισίματος δεν δείχνει το properwise.gr');
if (/\d/.test(S('stepLabel'))) fails.push('ψηφίο γραμμένο με το χέρι στον μετρητή');

// 1. Το αγκίστρι αυτούσιο, όπως το έδωσε ο ιδιοκτήτης (07/12/2026, με το «χρόνο»). Οι γραμμές του ίδιες με αυτό.
const OWNER_HOOK = 'Πόσο χρόνο σου παίρνει να οργανώσεις το ακίνητό σου τον μήνα;';
if (S('hook') !== OWNER_HOOK) fails.push(`αγκίστρι «${S('hook')}» ≠ «${OWNER_HOOK}»`);
if (A('hookLines').join(' ') !== S('hook')) fails.push('οι γραμμές του αγκιστριού δεν φτιάχνουν το αγκίστρι');
if (S('audience') !== 'Για ακίνητα στην Ελλάδα.') fails.push('η γραμμή κοινού άλλαξε από την εντολή του ιδιοκτήτη (07/12/2026)');

// 2. Η δοκιμή: μόνο από τον κώδικα. Η ταινία δεν τη γράφει με το χέρι· τα κείμενα τη γράφουν μόνο ως trialBadge.
if (!trial.includes(String(TRIAL_DAYS))) fails.push('το trialBadge δεν έχει το TRIAL_DAYS');
const facts = JSON.parse(readFileSync(join(here, 'work/facts.json'), 'utf8'));
if (facts.trial !== trial || facts.trialDays !== TRIAL_DAYS) fails.push('το work/facts.json είναι παλιό: τρέξε το facts.ts');
if (/χωρίς κάρτα|δοκιμ/i.test(block[1]) || new RegExp(`\\b${TRIAL_DAYS}\\b`).test(block[1])) fails.push('η ταινία γράφει με το χέρι τη δοκιμή ή τον αριθμό της');
if (!/fetch\('work\/facts\.json'\)/.test(film)) fails.push('η ταινία δεν διαβάζει το facts.json');

const sections = copy.split(/^## /m).slice(1).map((s) => ({ where: s.split('\n')[0], text: s.slice(s.indexOf('\n') + 1).trim() }));
const lines = (s: { text: string }) => s.text.split('\n').filter((l) => l.trim());
for (const s of sections) for (const l of lines(s)) {
  if (/δοκιμ/i.test(l) && !l.includes(trial)) fails.push(`${s.where}: η δοκιμή χωρίς τη διατύπωση του trialBadge: «${l.slice(0, 60)}»`);
  // Κάθε αναφορά στο myDATA λέει ότι έρχεται (FEATURE_MIN_PLAN.mydata_sync: η σύνδεση δεν είναι ενεργή).
  // Όπου το myDATA συνδέεται με την εφαρμογή (PROPERWISE, εφαρμογή, σύνδεση, φέρνει, μπαίνει), η πρόταση λέει ότι έρχεται.
  // Το myDATA ως πηγή του Δημοσίου («τα παραστατικά στο myDATA») δεν είναι υπόσχεση για λειτουργία.
  for (const sent of l.split(/(?<=[.;:])\s+/)) if (/myDATA/.test(sent) && !/^#/.test(sent.trim()) && /PROPERWISE|εφαρμογ|σύνδεσ|φέρν|μπαίν|συγχρον/i.test(sent + ' ' + l) && !/έρχεται|σύντομα/i.test(sent)) fails.push(`${s.where}: myDATA χωρίς «έρχεται»: «${sent.slice(0, 70)}»`);
  if (/myDATA/.test(l) && !/^#/.test(l.trim()) && !/έρχεται|σύντομα/i.test(s.text)) fails.push(`${s.where}: το myDATA αναφέρεται χωρίς πουθενά «έρχεται»`);
}
if (!/έρχεται/.test(S('mydata'))) fails.push('η λεζάντα του myDATA δεν λέει «έρχεται»');
if (copy.includes('Ιδιοκτήτης+') && PLANS[FEATURE_MIN_PLAN.mydata_sync].name !== 'Ιδιοκτήτης+') fails.push('το πακέτο του myDATA άλλαξε');

// 3. copyFails σε κάθε ορατή γραμμή και κάθε ενότητα.
for (const v of visible) fails.push(...copyFails(v, 'ταινία'));
for (const s of sections) fails.push(...copyFails(s.text, s.where));

// 4. Λέξεις που δεν λέμε.
const FORBIDDEN: [RegExp, string][] = [
  [/—/, 'μεγάλη παύλα'], [/!/, 'θαυμαστικό'], [/δωρεάν/i, '«δωρεάν»'], [/βοηθ/i, '«βοηθός»'], [/μήνες\s+(δωρεάν|δώρο)|3\s*μήνες/i, 'άλλη προσφορά'],
  [/πατήματα/i, '«πατήματα» (τα πατήματα δεν είναι τρία, βλ. plan.md)'], [/αυτόματ/i, '«αυτόματα»'], [/συγχρονί/i, '«συγχρονίζει»'],
  [/ενθουσιασμ|στον σημερινό|ας βουτήξουμε|ας εξερευνήσουμε|είναι σημαντικό να|συνοψίζοντας|δεν είναι απλώς/i, 'σημάδι κειμένου μηχανής'],
  [/επίσημ|συνεργ/i, 'σχέση με την ΑΑΔΕ'],
];
for (const s of [...visible.map((text) => ({ where: 'ταινία', text })), ...sections]) for (const [re, what] of FORBIDDEN) if (re.test(s.text)) fails.push(`${s.where}: ${what}`);
// Λεζάντες του reel (εντολή ιδιοκτήτη 07/12/2026): Instagram ως 4 σύντομες γραμμές με 3 έως 5 hashtags, LinkedIn 4 έως 6
// γραμμές με 3 hashtags, TikTok ως 3 γραμμές. Ισχύει για την επιλογή και για την εναλλακτική.
const text = (s: { text: string }) => lines(s).filter((l) => !l.trim().startsWith('#'));
const LIM: Record<string, [number, number, number, number]> = { Instagram: [1, 4, 3, 5], LinkedIn: [4, 6, 3, 3], TikTok: [1, 3, 3, 5] };
for (const [name, [lo, hi, t0, t1]] of Object.entries(LIM)) {
  const all = sections.filter((x) => x.where === name || x.where.startsWith(name + ' ('));
  if (!all.length) { fails.push(`λείπει η ενότητα ${name}`); continue; }
  for (const s of all) {
    const n = text(s).length, tags = (s.text.match(/#\S+/g) ?? []).length;
    if (n < lo || n > hi) fails.push(`${s.where}: ${n} γραμμές (${lo} έως ${hi})`);
    if (tags < t0 || tags > t1) fails.push(`${s.where}: ${tags} hashtags (${t0} έως ${t1})`);
    // Καμία ανάρτηση δεν ανοίγει με ερώτηση (anartisi: «ρητορική ερώτηση στην αρχή»)· η πρώτη γραμμή ως 140 χαρακτήρες.
    if (text(s)[0].trim().endsWith(';')) fails.push(`${s.where}: ανοίγει με ερώτηση`);
    if ([...text(s)[0]].length > 140) fails.push(`${s.where}: πρώτη γραμμή πάνω από 140 χαρακτήρες`);
    if (name !== 'LinkedIn' && !/δεδομένα επίδειξης/.test(s.text)) fails.push(`${s.where}: λείπει η σημείωση για τα δεδομένα επίδειξης`);
    if (name === 'Instagram' && !s.text.includes(S('audience').replace(/\.$/, ''))) fails.push(`${s.where}: λείπει η γραμμή κοινού`);
    if (name === 'LinkedIn' && /\d/.test(s.text.replace(/Ε[129](?!\d)/g, ''))) fails.push(`${s.where}: ψηφίο (.claude/skills/anartisi/references/kanalia.md)`);
  }
}
// Τα stories: τα κείμενα της οθόνης (COPY του stories.html) περνούν από τους ίδιους κανόνες και η ενότητα τα αναφέρει αυτούσια.
const stories = readFileSync(join(here, 'stories.html'), 'utf8');
const sblock = /const COPY = \{([\s\S]*?)\n\};/.exec(stories);
if (!sblock) fails.push('Λείπει το COPY από το stories.html');
else {
  const SC: Record<string, string | string[]> = {};
  for (const m of sblock[1].matchAll(/^\s*(\w+): (\[[^\]]*\]|'[^']*'),/gm)) SC[m[1]] = m[2].startsWith('[') ? [...m[2].matchAll(/'([^']*)'/g)].map((x) => x[1]) : m[2].slice(1, -1);
  const sv = [SC.hook as string, ...(SC.steps as string[]), SC.tap as string, SC.demo as string, SC.audience as string, SC.cta as string];
  if (SC.hook !== S('hook') || SC.cta !== S('cta') || SC.audience !== S('audience')) fails.push('stories: το αγκίστρι, η γραμμή κοινού ή το κουμπί διαφέρουν από την ταινία');
  if ((SC.steps as string[]).join('|') !== A('steps').join('|')) fails.push('stories: τα βήματα διαφέρουν από την ταινία');
  if (/χωρίς κάρτα|δοκιμ/i.test(sblock[1]) || new RegExp(`\\b${TRIAL_DAYS}\\b`).test(sblock[1])) fails.push('stories: η δοκιμή γραμμένη με το χέρι');
  if (!/fetch\('work\/facts\.json'\)/.test(stories)) fails.push('stories: δεν διαβάζει το facts.json');
  const sec = sections.find((x) => x.where === 'Stories');
  for (const v of sv) {
    fails.push(...copyFails(v, 'stories'));
    for (const [re, what] of FORBIDDEN) if (re.test(v)) fails.push(`stories: ${what}`);
    if (sec && v !== SC.demo && !sec.text.includes(v)) fails.push(`stories: η ενότητα δεν αναφέρει «${v}»`);
  }
  if (/\d/.test(SC.tap as string)) fails.push('stories: ψηφίο στο «Ένα πάτημα…»');
}

// 5. Λεζάντες ως 8 λέξεις· το αγκίστρι εξαιρείται (λόγια του ιδιοκτήτη).
for (const c of [...A('steps'), S('mydata'), S('send')]) {
  const w = c.split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length;
  if (w > 8) fails.push(`λεζάντα με ${w} λέξεις (ως 8): «${c}»`);
}

// 6. Καμία λέξη περιεχομένου δύο φορές στα κείμενα της ταινίας (θέμα: πρώτα 5 γράμματα χωρίς τόνους). Εξαιρούνται τα ονόματα,
//    οι λειτουργικές λέξεις και τα ζεύγη όπου και οι δύο γραμμές είναι λόγια του ιδιοκτήτη (αγκίστρι, γραμμή κοινού).
const plain = (w: string) => w.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const STOP = new Set('ο η το οι τα του της των τον την τη στο στη στην στον στα στις στους σου σας μου μας με για και κι από σε ένα ένας μία μια να θα που ότι ό,τι όλα κάθε ως πριν μετά χωρίς πιο ή αν δεν μη μην λες'.split(' ').map(plain));
const NAMES = /^(properwise|properwisegr|mydata|myaade|ααδε|ε9)$/i;
const stems = (text: string) => text.split(/[\s,.:;«»!?·()]+/).map((w) => w.trim()).filter(Boolean)
  .filter((w) => !NAMES.test(plain(w).replace(/\./g, '')) && !STOP.has(plain(w).replace(/[^\p{L}]/gu, '')) && /\p{L}{3,}/u.test(w))
  .map((w) => plain(w).replace(/[^\p{L}\d]/gu, '').slice(0, 5));
// Λόγια του ιδιοκτήτη (06/12 και 07/12/2026): το αγκίστρι, η γραμμή κοινού και το βήμα 2. Η λέξη «ακίνητο» επαναλαμβάνεται εκεί σκόπιμα.
const OWNER = new Set([S('hook'), S('audience'), A('steps')[1]]);
// Ο μετρητής επαναλαμβάνει τη λέξη «Βήμα» σκόπιμα (ίδια ετικέτα, άλλος αριθμός): μετρά μία φορά.
const stemLines = visible.filter((l) => !labels.slice(1).includes(l));
const seen = new Map<string, string>();
for (const l of stemLines) for (const st of new Set(stems(l))) {
  const prev = seen.get(st);
  if (prev && !(OWNER.has(prev) && OWNER.has(l))) fails.push(`ταινία: η λέξη «${st}…» επαναλαμβάνεται («${prev}» και «${l}»)`);
  else if (!prev) seen.set(st, l);
}

// 7. Κάθε ψηφίο των ορατών κειμένων και του share-copy στον πίνακα αριθμών του plan.md.
const table = plan.slice(plan.indexOf('## Αριθμοί'), plan.indexOf('## Τι άλλαξε'));
const all = [...visible, ...sections.map((s) => s.text.replace(/https?:\S+/g, '').replace(/`[^`]*`/g, ''))].join('\n');
for (const tok of new Set(all.match(/[\dΑ-Ωα-ω]*\d[\d.,/€]*/g) ?? [])) {
  const t = tok.replace(/[.,]$/, '');
  if (/^Ε[129]$/.test(t)) continue;
  if (!new RegExp(`\\|\\s*${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\|`).test(table)) fails.push(`ψηφίο χωρίς γραμμή στον πίνακα: «${t}»`);
}

console.log(`ορατές συμβολοσειρές: ${visible.length} · ενότητες: ${sections.length}`);
for (const v of visible) console.log('  ·', v);
if (fails.length) { console.log('ΑΠΟΤΥΧΙΕΣ:\n' + fails.join('\n')); process.exit(1); }
console.log('✓ καμία αποτυχία');
