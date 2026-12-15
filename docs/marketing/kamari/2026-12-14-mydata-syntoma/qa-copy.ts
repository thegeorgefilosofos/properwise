// Κάθε ορατή συμβολοσειρά των δύο ταινιών της 14/12/2026 και κάθε κείμενο κοινοποίησης, από το copyFails του
// scripts/marketing/shorts/qa.ts, τα όρια μηκών (LIMITS) και οι κανόνες ακρίβειας των plan.md.
//
//   npx tsx docs/marketing/kamari/2026-12-14-mydata-syntoma/qa-copy.ts; echo "κωδικός: $?"
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyFails, LIMITS } from '../../../../scripts/marketing/shorts/qa';
import { MYDATA_ON } from '../../../../lib/mydata/flag';

const here = dirname(fileURLToPath(import.meta.url));
const fails: string[] = [];
const FILMS = [{ dir: here, mydata: true }, { dir: join(here, '../2026-12-14-grafimata'), mydata: false }];

for (const { dir, mydata } of FILMS) for (const page of ['film.html', 'film-v3.html', 'film-v4.html']) {
  const name = `${dir.split('/').pop()}/${page}`;
  const film = readFileSync(join(dir, page), 'utf8');
  const block = /const COPY = \{([\s\S]*?)\n\};/.exec(film);
  if (!block) throw new Error(`${name}: λείπει το COPY`);
  const strings = [...block[1].matchAll(/'([^']*)'/g)].map((m) => m[1]);
  const visible = strings;
  for (const s of strings) {
    // Κανένα ψηφίο γραμμένο με το χέρι: μόνο το {N}, που η ταινία το παίρνει από τη λήψη της εφαρμογής.
    if (/\d/.test(s)) fails.push(`${name}: ψηφίο με το χέρι στην ταινία: «${s}»`);
  }
  for (const s of visible) fails.push(...copyFails(s, `${name} ταινία`));
  // v4 (σχόλιο ιδιοκτήτη): ουδέτερη φωνή στην ταινία, κανένα «σου/μου».
  if (page === 'film-v4.html') for (const s of visible) if (/(?<![\p{L}])(σου|μου|σας)(?![\p{L}])/u.test(s)) fails.push(`${name}: «σου/μου» στην ταινία: «${s}»`);
  if (!strings.some((s) => s.includes('properwise.gr'))) fails.push(`${name}: το κλείσιμο δεν δείχνει το properwise.gr`);
  if (/δωρεάν|δοκιμ|κάρτα|χρέωσ|συνδρομ/i.test(block[1])) fails.push(`${name}: λέξη χρέωσης στην ταινία (μόνο από το billingWords.ts)`);
  if (mydata) {
    // Η σύνδεση myDATA δεν είναι ανοιχτή: η ταινία το λέει από το πρώτο καρέ (tag) και στο κλείσιμο.
    if (!/tag: 'Έρχεται σύντομα'/.test(block[1]) || !/endTitle: 'Έρχεται σύντομα'/.test(block[1])) fails.push(`${name}: λείπει το «Έρχεται σύντομα» από την ετικέτα ή το κλείσιμο`);
    if (MYDATA_ON) fails.push(`${name}: η σημαία του myDATA είναι ανοιχτή σε αυτό το περιβάλλον: ξαναδές αν ισχύει το «έρχεται»`);
  }
  if (/σήμερα|ημερομην|\d{1,2}\/\d{1,2}/.test(block[1])) fails.push(`${name}: ημερομηνία ή υπόσχεση χρόνου στην ταινία`);

  if (page !== 'film.html') continue;
  const copy = readFileSync(join(dir, 'share-copy.md'), 'utf8');
  if (/(?<![\p{L}])(σου|μου|σας)(?![\p{L}])/u.test(copy.replace(/^#.*$/m, ''))) fails.push(`${name}: «σου/μου» στα κείμενα κοινοποίησης (v4: ουδέτερη φωνή)`);
  const sections = copy.split(/^## /m).slice(1).map((s) => ({ where: s.split('\n')[0].trim(), text: s.slice(s.indexOf('\n') + 1).trim() }));
  for (const s of sections) {
    fails.push(...copyFails(s.text, `${name} ${s.where}`));
    if (/\d/.test(s.text.replace(/#\S+/g, ''))) fails.push(`${name} ${s.where}: ψηφίο στο κείμενο`);
    if (/—|–/.test(s.text)) fails.push(`${name} ${s.where}: μεγάλη παύλα`);
    if (/δωρεάν|δοκιμ|κάρτα|χρέωσ|συνδρομ/i.test(s.text)) fails.push(`${name} ${s.where}: λέξη χρέωσης (μόνο από το billingWords.ts)`);
    if (/ενθουσιασμ|Στον σημερινό|Ας βουτήξουμε|Δεν είναι απλώς|Συνοψίζοντας|πιστεύουμε ότι|επαναστατικ/i.test(s.text)) fails.push(`${name} ${s.where}: σημάδι κειμένου μηχανής`);
    if (/ενέκρινε|εγκεκριμέν|πιστοποιημέν|συνεργάτης της ΑΑΔΕ|επίσημ/i.test(s.text)) fails.push(`${name} ${s.where}: υπονοεί έγκριση της ΑΑΔΕ`);
    if (mydata) {
      // Κάθε πρόταση που συνδέει το myDATA με την εφαρμογή λέει ότι έρχεται· καμία ημερομηνία.
      if (!/έρχεται|σύντομα|δεν είναι ακόμη ανοιχτή/i.test(s.text) && /myDATA/.test(s.text.replace(/#\S+/g, ''))) fails.push(`${name} ${s.where}: myDATA χωρίς «έρχεται»`);
      if (/διαθέσιμ|ήδη ανοιχτ|ζωντανό|τώρα στην εφαρμογή/i.test(s.text)) fails.push(`${name} ${s.where}: υπονοεί ότι το myDATA είναι διαθέσιμο`);
    }
    const tags = s.text.match(/#[\p{L}\p{N}_]+/gu) ?? [];
    if (s.where === 'Instagram') {
      const cap = s.text.split('\nΕναλλακτικό κείμενο:')[0];
      if ([...cap].length > LIMITS.igCaption) fails.push(`${name}: Instagram πάνω από ${LIMITS.igCaption}`);
      if ([...cap.split('\n')[0]].length > LIMITS.firstLine) fails.push(`${name}: Instagram πρώτη γραμμή πάνω από ${LIMITS.firstLine}`);
      if (tags.length > LIMITS.igHashtags) fails.push(`${name}: Instagram ${tags.length} hashtags`);
      const alt = s.text.split('Εναλλακτικό κείμενο:')[1] ?? '';
      if (!alt || [...alt.trim()].length > LIMITS.alt) fails.push(`${name}: εναλλακτικό κείμενο λείπει ή πάνω από ${LIMITS.alt}`);
    }
    if (s.where === 'YouTube Shorts') {
      const title = /Τίτλος: (.*)/.exec(s.text)?.[1] ?? '';
      if ([...title].length > LIMITS.ytTitle || [...title.replace(/\s*#Shorts$/, '')].length > LIMITS.ytTitleVisible) fails.push(`${name}: τίτλος YouTube μακρύς`);
    }
    if (s.where === 'X' && [...s.text].length > 280) fails.push(`${name}: X ${[...s.text].length} χαρακτήρες (όριο 280)`);
    if (s.where === 'LinkedIn' && [...s.text].length > 3000) fails.push(`${name}: LinkedIn πάνω από 3000`);
    if (s.where === 'TikTok' && [...s.text].length > LIMITS.ttCaption) fails.push(`${name}: TikTok μακρύ`);
    if (s.where === 'Καρφιτσωμένο σχόλιο' && [...s.text].length > LIMITS.pinned) fails.push(`${name}: καρφιτσωμένο μακρύ`);
  }
  for (const need of ['Instagram', 'LinkedIn', 'YouTube Shorts', 'X', 'TikTok']) if (!sections.some((s) => s.where === need)) fails.push(`${name}: λείπει η ενότητα ${need}`);
}
if (fails.length) { console.log(fails.map((f) => '✗ ' + f).join('\n')); process.exit(1); }
console.log('✓ κείμενα ταινιών και κοινοποίησης: καθαρά');
