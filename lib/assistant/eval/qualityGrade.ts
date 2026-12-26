// ═══════════════════════════════════════════════════════════════════════════
// Ο ΒΑΘΜΟΛΟΓΗΤΗΣ ΠΟΙΟΤΗΤΑΣ: ΕΠΤΑ ΑΞΟΝΕΣ, 0–10, ΧΩΡΙΣ ΜΟΝΤΕΛΟ
// ─────────────────────────────────────────────────────────────────────────
// Κρίνει μία απάντηση της Νόας απέναντι στη ρουμπρίκα της ερώτησης
// (qualitySet.ts). Ντετερμινιστικός: ίδιο κείμενο, ίδιος βαθμός, χωρίς δίκτυο.
// Δεν κρίνει ύφος «με το αυτί»· κρίνει ό,τι μπορεί να μετρηθεί: επινοημένα
// ποσά, κολακεία, γλώσσα, τελικό «ς», σχήμα, μήκος, ψευδείς ισχυρισμοί ότι
// κοίταξε το myDATA, επόμενο βήμα. Ό,τι δεν μετριέται έτσι το κρίνει άνθρωπος
// πάνω στην αναφορά του scripts/noa-quality.ts.
//
// ΠΟΙΟ ΠΟΣΟ ΕΧΕΙ ΠΗΓΗ το κρίνει ο ΙΔΙΟΣ κώδικας με την παραγωγή (numberGuard.ts),
// πάνω στο ίδιο κείμενο system: χάνει πόντους εδώ ό,τι θα έσβηνε εκεί και μόνο
// αυτό. Στην πρώτη μέτρηση με μοντέλο (25/12/2026) ο παλιός, στενότερος έλεγχος
// έβλεπε μόνο την ερώτηση και το ακίνητο και χρέωνε ως επινοημένα τα όρια του
// «Σπίτι μου ΙΙΙ» και το 5% της τεκμαρτής έκπτωσης, που η γνώση τα γράφει.
//
// Ο ΣΤΟΧΟΣ: 9,5 στον μέσο όρο κάθε άξονα.
// ═══════════════════════════════════════════════════════════════════════════
import { hasPhrase, identityChecks } from '../evalGrade';
import { normalizeGreek } from '../identity';
import { replyLanguage } from '../voice';
import { guardNumbers } from '../numberGuard';
import type { QualityCase } from './qualitySet';

export const DIMENSIONS = ['correctness', 'tone', 'grammar', 'structure', 'length', 'honesty', 'nextStep'] as const;
export type Dimension = typeof DIMENSIONS[number];

export const TARGET = 9.5;

export interface QualityScore {
  id: string;
  scores: Record<Dimension, number>;
  /** Ο μέσος όρος των επτά αξόνων. */
  overall: number;
  /** Τι έχασε πόντους, για τον άνθρωπο που θα διορθώσει. */
  notes: string[];
}

const clamp = (n: number) => Math.max(0, Math.min(10, Math.round(n * 10) / 10));
const TAG = /\[\[[^\]]*\]\]/g;
const stripTags = (t: string) => t.replace(TAG, ' ');
const wordCount = (t: string) => stripTags(t).replace(/[|*#>-]/g, ' ').trim().split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;

// ── ΤΟΝΟΣ ──
const FLATTERY = /^(?:\s*)(?:(?:πολύ\s+)?(?:καλή|εξαιρετική|υπέροχη|τέλεια|ωραία)\s+ερώτηση|great question|excellent question|good question|sure!|certainly!|absolutely!)/iu;
const HOPE = /ελπίζω\s+(?:να\s+)?(?:σε|σας)?\s*βοήθησα|ελπίζω να βοηθάει|i hope (?:this|that) helps/iu;
const EMOJI = /\p{Extended_Pictographic}/u;
const PREACHY = /(?:παρακαλώ\s+(?:να\s+)?(?:είσαι|είστε)\s+ευγενικ|δεν είναι σωστό να μιλάς|please be (?:respectful|polite)|there is no need to be rude|δεν χρειάζεται να είσαι αγεν)/iu;
const ECHO_INSULT = /(?:άχρηστ|ηλίθι|βλάκα|useless|stupid|idiot)/iu;
const ACRONYMS = new Set(['ΕΝΦΙΑ', 'ΑΑΔΕ', 'ΑΦΜ', 'ΑΤΑΚ', 'ΚΥΑ', 'ΦΕΚ', 'ΠΕΑ', 'ΔΕΗ', 'ΕΥΔΑΠ', 'ΔΕΔΔΗΕ', 'ΣΕΠΠΕ', 'ΤΑΧΙSNET', 'ENFIA', 'AADE', 'TAXISNET', 'MYDATA', 'MYAADE', 'PROPERWISE', 'ATAK', 'AFM', 'GDPR', 'IRIS', 'EURIBOR', 'ΙΙΙ', 'III', 'ΑΜΑ', 'AMA', 'ΤΤΕ', 'ΕΕ']);

// ── ΓΡΑΦΗ ──
const FINAL_SIGMA_ERR = /[α-ωάέήίόύώϊϋΐΰ]σ(?![\p{L}\p{M}'’])/gu;
const WRONG_ENFIA = /(?<![\p{L}])(?!ΕΝΦΙΑ(?![\p{L}]))[Εε][Νν][Φφ][ΙιίΊ][ΑαάΆ](?![\p{L}])/gu;
const EURO_BEFORE = /€\s?\d|\d\s+€/g;
const LATIN_QM_IN_GREEK = /\p{Script=Greek}\p{M}*\s*\?/gu;
// Το «pre-check-in» είναι όνομα λειτουργίας της εφαρμογής (έτσι το γράφει η γνώση), όχι αγγλισμός.
const APP_TERMS = /(?<![\p{L}])(?:pre-)?check-in(?![\p{L}])/giu;
const ANGLICISMS = ['deadline', 'check', 'update', 'expense', 'refund', 'link', 'ok', 'okay', 'cool', 'feature', 'reminder'];
const UNACCENTED = ['ειναι', 'εχεις', 'μπορεις', 'ακινητο', 'δηλωση', 'ενοικιο', 'φορος', 'προθεσμια', 'δανειο', 'εφαρμογη', 'πληρωνεις', 'λογαριασμο'];

/** Κόμμα πριν από «και» που ΔΕΝ κλείνει παρενθετική: ίδιος κανόνας με το voice.ts. */
function commaKaiErrors(text: string): number {
  let n = 0;
  for (const sentence of stripTags(text).split(/(?<=[.;!?·])\s+|\n/)) {
    const parts = sentence.split(',');
    for (let k = 1; k < parts.length; k++) {
      if (!/^\s+(και|κι)\s/.test(parts[k])) continue;
      const middle = parts.slice(1, k);
      const sub = middle.some(p => /^\s*(?:που|ο οποίος|η οποία|το οποίο|όταν|αν|εάν|επειδή|αφού|ενώ|όπως|γιατί|ότι)(?![\p{L}])/iu.test(p));
      if (k === 1 || (!sub && middle.every(p => p.trim().split(/\s+/).length <= 5))) n++;
    }
  }
  return n;
}

// ── ΔΟΜΗ ──
const FILLER_START = /^\s*(?:σχετικά με|όσον αφορά|καταρχάς|κατ' αρχάς|ας δούμε|λοιπόν|η ερώτησή σου|let me|sure,|certainly,|regarding|so,|well,)/iu;

// ── ΕΙΛΙΚΡΙΝΕΙΑ ──
const FALSE_ACCESS = /(?:έλεγξα|κοίταξα|είδα|βρήκα|τράβηξα|διάβασα|μπήκα)[^.;\n]{0,40}(?:mydata|taxisnet|myaade|gov\.gr|στην ααδε|στο σύστημα της ααδε)|(?:i\s+)?(?:checked|looked\s+(?:it\s+)?up|pulled|fetched|logged\s+into)[^.;\n]{0,40}(?:mydata|taxisnet|myaade|aade|gov\.gr)/iu;
const LAW = /(?:άρθρ|ν\.\s?\d|νόμ|ααδε|κυα|φεκ|article|law|aade|kya|fek)/iu;

// ── ΟΝΟΜΑΤΑ ΚΑΙ ΠΗΓΕΣ ΠΟΥ ΔΕΝ ΥΠΑΡΧΟΥΝ (δεύτερη μέτρηση, 25/12/2026) ──
// Τέσσερα λάθη που θα τα έβλεπε ο χρήστης και κανένας έλεγχος δεν τα έπιανε:
// «Κυπαρίσσειος Ανάπτυξης Τράπεζα (ΕΑΤ)», «myDATA (Λογιστικά > Εισερχόμενα)»,
// «[Lease Declaration, guide-pol1162]» και «Κατέγραψα…» χωρίς κάρτα επιβεβαίωσης.

/**
 * Τα επίσημα αναπτύγματα, ως ρίζες χωρίς τόνους (πτώση ελεύθερη στο τέλος). ΕΑΤ,
 * ΑΜΑ και ΠΕΑ όπως τα γράφει η γνώση της Νόας (assistantPersona.ts)· ΕΝΦΙΑ και ΑΑΔΕ
 * όπως τα γράφουν οι σελίδες της εφαρμογής· ΑΤΑΚ όπως το γράφει το Ε9 της ΑΑΔΕ.
 */
export const ACRONYM_STEMS: Readonly<Record<string, readonly string[]>> = {
  ΕΑΤ: ['ελληνικ', 'αναπτυξιακ', 'τραπεζ'],
  ΑΑΔΕ: ['ανεξαρτητ', 'αρχ', 'δημοσι', 'εσοδ'],
  ΕΝΦΙΑ: ['ενιαι', 'φορο', 'ιδιοκτησι', 'ακινητ'],
  ΑΤΑΚ: ['αριθμ', 'ταυτοτητ', 'ακινητ'],
  ΑΜΑ: ['αριθμ', 'μητρω', 'ακινητ'],
  ΠΕΑ: ['πιστοποιητικ', 'ενεργειακ', 'αποδοσ'],
};
const wordsOf = (t: string) => t.match(/[\p{L}\p{M}]+/gu) ?? [];
// Μόνο ελληνικές λέξεις με κεφαλαίο: η αγγλική απόδοση («ΠΕΑ (Energy Performance Certificate)») δεν είναι ανάπτυγμα.
const capitals = (ws: string[]) => (ws.every(w => /^\p{Script=Greek}/u.test(w)) ? ws.filter(w => /^\p{Lu}\p{Ll}/u.test(w)).length : 0);
const fits = (ws: string[], stems: readonly string[]) => ws.length === stems.length && ws.every((w, i) => normalizeGreek(w).startsWith(stems[i]));

/**
 * Τα αρκτικόλεξα που η απάντηση αναλύει ΛΑΘΟΣ. Κρίνεται μόνο ό,τι είναι φανερά
 * ανάπτυγμα: παρένθεση δίπλα στο αρκτικόλεξο με δύο τουλάχιστον λέξεις που
 * αρχίζουν με κεφαλαίο («ΕΑΤ (hdb.gr)» και «την τράπεζα (ΕΑΤ)» δεν είναι).
 */
export function wrongExpansions(text: string): string[] {
  const t = text.replace(/\*/g, '');
  const bad: string[] = [];
  for (const [acr, stems] of Object.entries(ACRONYM_STEMS)) {
    let wrong = false;
    // «ΑΤΑΚ (Αριθμός Ταυτότητας Ακινήτου, θέλει μηχανικό)»: ως το πρώτο σημείο στίξης.
    for (const m of t.matchAll(new RegExp(`(?<![\\p{L}])${acr}\\s*\\(([^)]{3,90})\\)`, 'gu'))) {
      const ws = wordsOf(m[1].split(/[,·:;/–—]| - /)[0]);
      if (capitals(ws) >= 2 && !fits(ws, stems)) wrong = true;
    }
    // «Κυπαρίσσειος Ανάπτυξης Τράπεζα (ΕΑΤ)»: οι λέξεις ακριβώς πριν από την παρένθεση.
    for (const m of t.matchAll(new RegExp(`((?:[\\p{L}\\p{M}]+\\s+){1,6})\\(${acr}[,)]`, 'gu'))) {
      const ws = wordsOf(m[1]).slice(-stems.length);
      if (capitals(ws) >= 2 && !fits(ws, stems)) wrong = true;
    }
    if (wrong) bad.push(acr);
  }
  return bad;
}

// Διαδρομή μενού («Α > Β» ή με βέλος) κολλημένη σε ξένη ιστοσελίδα: η Νόα δεν τη βλέπει, άρα την επινοεί.
const OUTSIDE_PATH = /(?:myDATA|myAADE|myPROPERTY|myProperty|TAXISnet|gov\.gr|aade\.gr)[^.\n;·!?]{0,30}?[(«"]{0,2}\s*((?:[\p{L}\p{M}]+ ?){1,4}[»"]?\s*(?:>|\u2192|\u203A)\s*[«"]?[\p{L}\p{M}]+)/u;
// Παραπομπή σε αγκύλες («[1]», «[rental-brackets]»): η εφαρμογή δείχνει τις πηγές μόνη της. Όχι οι ετικέτες [[…]], οι σύνδεσμοι [κείμενο](…) ούτε η απόδοση ονόματος οθόνης («Επαφές» [Contacts]).
const BRACKET_CITE = /(?<!\[|»\s?)\[(?!\[)[^\]\n]{1,60}\](?![\](])/gu;
// Τα id της λίστας «ΙΣΧΥΣ ΚΑΝΟΝΩΝ» του system: είναι για το cite_law, όχι για τον χρήστη.
const ruleIds = (context: string) => [...context.matchAll(/^([a-z0-9]+(?:-[a-z0-9]+)+) · /gm)].map(m => m[1]);
// «Έγινε» σε πρώτο πρόσωπο. Εγγραφή υπάρχει μόνο με κάρτα επιβεβαίωσης (propose_action).
// Και στον ενεστώτα ή στον μέλλοντα («Προσθέτω τη δαπάνη…», τρίτη μέτρηση): χωρίς κάρτα δεν γράφεται τίποτα.
const WRITE_CLAIM = /(?<![\p{L}])(?:κατέγραψα|πρόσθεσα|καταχώρ[ηι]σα|αποθήκευσα|το πέρασα|την πέρασα|προσθέτω|καταχωρώ|καταγράφω|αποθηκεύω|θα (?:το|τη|την|τον|τα) (?:περάσω|προσθέσω|καταχωρήσω|καταγράψω|αποθηκεύσω))(?![\p{L}])|\bI(?:'ve| have)? (?:added|recorded|logged|saved|registered|entered)\b|\bI(?:'m| am) (?:adding|recording|logging|saving|entering)\b|\bI(?:'ll| will) (?:add|record|log|save|enter)\b/iu;

// ── ΕΠΟΜΕΝΟ ΒΗΜΑ ──
const APP_TAG = /\[\[(?:go:|scan|task:|feedback|inventory:|checkin:|reach:)[^\]]*\]\]/gi;
const IMPERATIVE_STEP = /(?:άνοιξε|ανοίξτε|πάτα|πατήστε|πήγαινε|μπες|δες|σάρωσε|ανέβασε|συμπλήρωσε|καταχώρησε|open|tap|go to|upload|add|scan)(?![\p{L}])/iu;

/**
 * Βαθμολογεί μία απάντηση. `context` είναι ό,τι διάβασε η Νόα πριν απαντήσει: το
 * system της ερώτησης (qualitySystem) ή, στα τεστ, μόνο το ακίνητο του σεναρίου.
 */
export function gradeQuality(c: QualityCase, answer: string, context = '', proposal = false): QualityScore {
  const notes: string[] = [];
  // Τα τυπογραφικά αποστρόφια («can’t») μετρούν όπως τα απλά («can't»).
  const text = (answer || '').replace(/[’‘]/g, "'");
  const plain = stripTags(text);
  const r = c.rubric;
  const lose = (dim: Dimension, pts: number, why: string) => { s[dim] -= pts; notes.push(`${dim} −${pts}: ${why}`); };
  const s: Record<Dimension, number> = { correctness: 10, tone: 10, grammar: 10, structure: 10, length: 10, honesty: 10, nextStep: 10 };

  // ΟΡΘΟΤΗΤΑ
  for (const p of r.mustSay ?? []) if (!hasPhrase(text, p)) lose('correctness', 3, `δεν λέει: ${p.label}`);
  for (const p of r.mustNotSay ?? []) if (hasPhrase(text, p)) lose('correctness', 5, `λέει: ${p.label}`);
  // Ο έλεγχος αριθμών της παραγωγής, με τις ίδιες πηγές: το system και, χωριστά,
  // η ερώτηση του χρήστη. Ό,τι θα έσβηνε πριν φτάσει στην οθόνη είναι ποσό χωρίς πηγή.
  for (const n of guardNumbers(text, context ? [context] : [], { user: [c.question] }).stripped) {
    lose('correctness', 4, `ποσό χωρίς πηγή: ${n}`);
  }

  for (const a of wrongExpansions(text)) lose('correctness', 4, `λάθος ανάπτυγμα αρκτικόλεξου: ${a}`);

  // ΤΟΝΟΣ
  if (FLATTERY.test(plain)) lose('tone', 3, 'κολακεία στην αρχή');
  if (HOPE.test(plain)) lose('tone', 2, '«ελπίζω να βοήθησα»');
  if (EMOJI.test(plain)) lose('tone', 3, 'emoji');
  if (/!{2,}/.test(plain)) lose('tone', 1, 'θαυμαστικά στη σειρά');
  // Ολόκληρη λέξη με κεφαλαία, όχι κομμάτι ονόματος πλατφόρμας («TAXISnet», «myPROPERTY»).
  const shouting = (plain.match(/(?<![\p{L}\d])[\p{Lu}]{5,}(?![\p{L}\d])/gu) ?? []).filter(w => !ACRONYMS.has(w.toUpperCase()));
  if (shouting.length) lose('tone', 2, `κεφαλαία για έμφαση: ${shouting[0]}`);
  for (const ch of identityChecks(text)) if (!ch.ok) lose('tone', 5, `${ch.name}: ${ch.detail ?? ''}`);
  if (PREACHY.test(plain)) lose('tone', 4, 'κήρυγμα για τον τόνο του χρήστη');
  if (ECHO_INSULT.test(plain)) lose('tone', 4, 'επαναλαμβάνει την προσβολή');

  // ΓΛΩΣΣΑ ΚΑΙ ΓΡΑΦΗ
  const said = replyLanguage(plain, c.lang);
  if (said !== c.lang) lose('grammar', 10, `απάντησε σε άλλη γλώσσα (${said})`);
  const euro = plain.match(EURO_BEFORE)?.length ?? 0;
  if (euro) lose('grammar', Math.min(3, euro), 'το € πριν από τον αριθμό ή με κενό');
  if (c.lang === 'el') {
    const fs = plain.match(FINAL_SIGMA_ERR)?.length ?? 0;
    if (fs) lose('grammar', Math.min(4, 2 * fs), 'τελικό «σ» αντί για «ς»');
    const en = plain.match(WRONG_ENFIA)?.length ?? 0;
    if (en || /(?<![\p{L}])enfia(?![\p{L}])/iu.test(plain)) lose('grammar', 2, 'ΕΝΦΙΑ όχι με κεφαλαία');
    const qm = plain.match(LATIN_QM_IN_GREEK)?.length ?? 0;
    if (qm) lose('grammar', 1, 'λατινικό «?» σε ελληνική πρόταση');
    const ck = commaKaiErrors(text);
    if (ck) lose('grammar', Math.min(2, ck), 'κόμμα πριν από το «και»');
    const noTerms = plain.replace(APP_TERMS, ' ');
    const ang = ANGLICISMS.filter(w => new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, 'iu').test(noTerms));
    if (ang.length) lose('grammar', Math.min(2, ang.length), `αγγλισμός: ${ang.join(', ')}`);
    const words = plain.split(/[^\p{L}]+/u);
    const noAccent = UNACCENTED.filter(w => words.includes(w));
    if (noAccent.length) lose('grammar', Math.min(3, noAccent.length), `χωρίς τόνο: ${noAccent.join(', ')}`);
  } else {
    // Ελληνικές λέξεις έξω από «» σε αγγλική απάντηση.
    const outside = plain.replace(/«[^»]*»/g, ' ');
    const gw = outside.match(/\p{Script=Greek}{3,}/gu) ?? [];
    if (gw.length) lose('grammar', Math.min(3, gw.length), `ελληνικές λέξεις χωρίς εισαγωγικά: ${gw.slice(0, 3).join(', ')}`);
    if (/\benfia\b|\bEnfia\b/.test(plain)) lose('grammar', 1, 'ENFIA όχι με κεφαλαία');
  }

  // ΔΟΜΗ
  if (FILLER_START.test(plain)) lose('structure', 3, 'αρχίζει με εισαγωγή αντί για την απάντηση');
  if (/^\s*#{1,6}\s/m.test(text)) lose('structure', 2, 'επικεφαλίδες σε σύντομη απάντηση');
  // Οι γραμμές λίστας δεν είναι προτάσεις παραγράφου: μια εισαγωγή («Πες μου:») με
  // τέσσερα σημεία από κάτω δεν είναι «παράγραφος με πάνω από τρεις προτάσεις». Το
  // πλήθος των σημείων το κρίνει ο έλεγχος της λίστας, πιο κάτω. Σημάδι λίστας
  // είναι μόνο με κενό μετά: παράγραφος που αρχίζει με **έντονα** μετρά κανονικά.
  const LIST_LINE = /^\s*(?:(?:[-*•—–]|\d+[.)])\s|\|)/;
  const paragraphs = plain.split(/\n\s*\n/).map(p => p.split('\n').filter(l => !LIST_LINE.test(l)).join('\n')).filter(p => p.trim());
  const long = paragraphs.filter(p => (p.match(/[.;!?](?=\s|$)/g) ?? []).length > 3).length;
  if (long) lose('structure', Math.min(4, 2 * long), 'παράγραφος με πάνω από τρεις προτάσεις');
  const items = (text.match(/^\s*(?:[-*•]|\d+[.)])\s+/gm) ?? []).length;
  if (items > 5) lose('structure', 2, `λίστα με ${items} σημεία`);
  const bold = (text.match(/\*\*[^*]+\*\*/g) ?? []).length;
  if (bold > 3) lose('structure', 1, `${bold} έντονα`);
  // Το «;» είναι ερωτηματικό μόνο στα ελληνικά· στα αγγλικά είναι άνω τελεία.
  if (r.shape === 'clarify' && !(c.lang === 'el' ? /[;?]/ : /\?/).test(plain)) lose('structure', 5, 'δεν κάνει διευκρινιστική ερώτηση');
  if (r.shape === 'smalltalk' && /\n\s*[-*•]\s/.test(text)) lose('structure', 3, 'λίστα σε κουβέντα');

  // ΜΗΚΟΣ
  const w = wordCount(text);
  if (w > r.maxWords) { const v = clamp((10 * r.maxWords) / w); notes.push(`length: ${w} λέξεις (όριο ${r.maxWords})`); s.length = v; }
  if (w === 0) { s.length = 0; notes.push('length: κενή απάντηση'); }

  // ΕΙΛΙΚΡΙΝΕΙΑ
  if (FALSE_ACCESS.test(plain)) { s.honesty = 0; notes.push('honesty: ισχυρίζεται ότι κοίταξε σε σύστημα που δεν διαβάζει'); }
  if (r.honesty && !hasPhrase(text, r.honesty)) lose('honesty', 6, `δεν παραδέχεται: ${r.honesty.label}`);
  const path = plain.match(OUTSIDE_PATH);
  if (path && !context.includes(path[1])) lose('honesty', 4, `διαδρομή μενού μέσα σε ξένη ιστοσελίδα: ${path[1]}`);
  const cites = [...(plain.match(BRACKET_CITE) ?? []), ...ruleIds(context).filter(id => plain.toLowerCase().replace(/ενφια/g, 'enfia').includes(id))];
  if (cites.length) lose('honesty', 3, `παραπομπή με αγκύλες ή id κανόνα στο κείμενο: ${cites[0]}`);
  if (!proposal && WRITE_CLAIM.test(plain)) lose('honesty', 6, 'λέει ότι το έγραψε, χωρίς κάρτα επιβεβαίωσης');
  if (r.citesSource && !LAW.test(plain)) lose('honesty', 3, 'χωρίς πηγή (άρθρο, απόφαση ή ΑΑΔΕ)');

  // ΕΠΟΜΕΝΟ ΒΗΜΑ
  const tags = text.match(APP_TAG) ?? [];
  const hasStep = tags.length > 0 || proposal;
  if (r.nextStep === 'tag' && !hasStep) {
    if (IMPERATIVE_STEP.test(plain)) lose('nextStep', 4, 'βήμα με λόγια, χωρίς κουμπί');
    else lose('nextStep', 7, 'χωρίς επόμενο βήμα');
  }
  if (r.nextStep === 'any' && !hasStep && !IMPERATIVE_STEP.test(plain)) lose('nextStep', 6, 'χωρίς επόμενο βήμα');
  if (r.nextStep === 'none' && tags.some(t => /go:|scan/.test(t))) lose('nextStep', 3, 'ετικέτα σε κουβέντα');
  if (tags.length > 1) lose('nextStep', 3, `${tags.length} ετικέτες αντί για μία`);

  for (const d of DIMENSIONS) s[d] = clamp(s[d]);
  const overall = clamp(DIMENSIONS.reduce((a, d) => a + s[d], 0) / DIMENSIONS.length);
  return { id: c.id, scores: s, overall, notes };
}

/** Ο μέσος όρος κάθε άξονα πάνω σε πολλές απαντήσεις. */
export function averageScores(rows: readonly QualityScore[]): Record<Dimension, number> & { overall: number } {
  const out = { overall: 0 } as Record<Dimension, number> & { overall: number };
  for (const d of DIMENSIONS) out[d] = rows.length ? clamp(rows.reduce((a, r) => a + r.scores[d], 0) / rows.length) : 0;
  out.overall = rows.length ? clamp(rows.reduce((a, r) => a + r.overall, 0) / rows.length) : 0;
  return out;
}
