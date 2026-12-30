// ═══════════════════════════════════════════════════════════════════════════
// ΛΑΤΙΝΙΚΗ ΓΡΑΦΗ ΠΑΝΩ ΣΕ ΕΛΛΗΝΙΚΟ ΚΑΤΑΛΟΓΟ ΠΕΡΙΟΧΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Ο κατάλογος των ζωνών είναι στα ελληνικά και η βάση δέχεται μόνο ελληνικά γράμματα
// (`zone_search`). Ο αγγλόφωνος γράφει «Kolonaki», «Glyfada», «Halandri». Εδώ το λατινικό
// γίνεται αρχή ελληνικής λέξης, με τις πιθανές γραφές του «i» και του «o» και η
// απάντηση ξαναελέγχεται ως προς τον ήχο. Όλα τρέχουν στη συσκευή.
// ═══════════════════════════════════════════════════════════════════════════
import { transliterate } from '@/lib/core/uploadPath';
import type { ZonePrice } from './match';

export const isGreek = (s: string): boolean => /\p{Script=Greek}/u.test(s);

/** Οι λέξεις ενός λατινικού ονόματος, με τις διπλές γραφές του ίδιου ήχου σε μία. Το «Αγ.» του καταλόγου είναι και Αγία και Άγιος. */
export const latinWords = (s: string): string[] => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\bag(?:ia|ias|ios|iou|ii|ioi|ion)?\b[\s.]+(?=[a-z])/g, 'ag ')
  .replace(/\bmunicipality( of)?\b|\bstreet\b|\bavenue\b/g, ' ').replace(/[ck]h/g, 'h').replace(/ph/g, 'f').replace(/([ae])[uf]/g, '$1v')
  .replace(/m[pb]/g, 'b').replace(/b/g, 'v').replace(/g[hkg]|ng/g, 'g').replace(/c/g, 'k').replace(/ks/g, 'x').replace(/w/g, 'o')
  .replace(/ou/g, 'u').replace(/[eo]i|y/g, 'i').replace(/ai/g, 'e').replace(/(.)\1+/g, '$1')
  .split(/[^a-z]+/).filter(Boolean);

/** Χωρίς την κατάληξη: «kipseli» και «kipselis», «nera» και «neron». Μένουν τουλάχιστον τρία γράμματα. */
const root = (x: string): string => {
  const cut = x.replace(/[aeiouy]+[sn]?$/, '');
  return cut.length >= 3 ? cut : x.length > 4 ? x.slice(0, -1) : x;
};

/** Κάθε λέξη που γράφτηκε αρχίζει μια λέξη του ονόματος. */
export const latinFits = (typed: readonly string[], words: readonly string[]): boolean =>
  typed.length > 0 && typed.every(q => words.some(x => x.startsWith(root(q))));

/** Ολόκληρο το όνομα, ως την κατάληξη: «halandri» και «halandriu», όχι «halandritsa». */
export const latinSame = (typed: readonly string[], words: readonly string[]): boolean =>
  typed.length > 0 && typed.every(q => words.some(x => root(x) === root(q)));

/** Ελληνικό τοπωνύμιο με λατινικά: «ΓΚΙΩΝΑΣ» → «Gkionas», «Αθήνα, 1ο διαμέρισμα» → «Athens, district 1». */
export const placeLatin = (s: string): string => transliterate(
  s.normalize('NFD').replace(/(\d+)ο δ[^\s,]*/gi, 'district $1').replace(/\s*&\s*/g, ' and ').replace(/\u0301/g, '').normalize('NFC').toLowerCase()
    .replace(/ου/g, 'ou').replace(/([αε])υ(?=[αεηιοωυβγδζλμνρ])/g, '$1v').replace(/([αε])υ/g, '$1f')
    .replace(/γγ/g, 'ng').replace(/γχ/g, 'nch').replace(/(^|[^\p{L}])μπ/gu, '$1b'),
).replace(/(^|[^\p{L}])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()).replace(/District/g, 'district').replace(/\b(?:Kai|And)\b/g, 'and').replace(/^Athina(?=,)/, 'Athens');

/** Ό,τι χρειάζεται η κατάταξη από μια περιοχή του καταλόγου. */
interface Place { id: number; name: string; hint: string; municipality: string; zones: number }

/**
 * Η ΣΕΙΡΑ ΤΩΝ ΑΠΟΤΕΛΕΣΜΑΤΩΝ (29/12/2026). `towns`: οι δήμοι που ταιριάζουν, `same` όσοι έχουν
 * ακριβώς αυτό το όνομα. Το «Paros» αρχίζει και την Πάργα· ο δήμος με το ίδιο όνομα
 * προηγείται πάντα, με την έδρα του πρώτη και μετά ό,τι απλώς αρχίζει έτσι.
 * `shown`: το όνομα που θα δει ο αναγνώστης («Corfu Town» για το «ΚΕΡΚΥΡΑΙΩΝ»).
 */
export function rankPlaces<A extends Place>(typed: readonly string[], rows: readonly A[], towns: readonly string[], same: readonly string[], shown: (a: A) => string = () => ''): A[] {
  const words = (a: A) => latinWords(`${placeLatin(`${a.name} ${a.hint}`)} ${shown(a)}`);
  const seat = (a: A) => a.name.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === a.municipality.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const rank = (a: A) => {
    const own = latinSame(typed, words(a));
    if (same.includes(a.municipality)) return own || seat(a) ? 0 : 2;
    if (own) return towns.includes(a.municipality) ? 0 : 1;
    return towns.includes(a.municipality) ? 3 : 4;
  };
  const order = (a: A) => { const i = same.indexOf(a.municipality); return i < 0 ? same.length : i; };
  return rows.filter((a, i) => rows.findIndex(x => x.id === a.id) === i && (towns.includes(a.municipality) || latinFits(typed, words(a))))
    .sort((a, b) => rank(a) - rank(b) || order(a) - order(b) || b.zones - a.zones).slice(0, 8);
}

/** Ένας ήχος, οι ελληνικές του γραφές. Με δύο γραφές η εικασία διακλαδώνεται. */
const SOUNDS: readonly (readonly [string, readonly string[]])[] = [
  ['th', ['Θ']], ['ch', ['Χ']], ['kh', ['Χ']], ['ps', ['Ψ']], ['ks', ['Ξ']], ['ph', ['Φ']], ['ou', ['ΟΥ']], ['ai', ['ΑΙ']], ['ei', ['ΕΙ']], ['oi', ['ΟΙ']],
  ['au', ['ΑΥ']], ['eu', ['ΕΥ']], ['av', ['ΑΒ', 'ΑΥ']], ['ev', ['ΕΥ', 'ΕΒ']], ['af', ['ΑΦ', 'ΑΥ']], ['ef', ['ΕΥ', 'ΕΦ']], ['ss', ['Σ', 'ΣΣ']], ['mp', ['ΜΠ']], ['mb', ['ΜΠ']], ['gk', ['ΓΚ']], ['gg', ['ΓΓ']], ['ngr', ['ΓΚΡ']], ['ng', ['ΓΓ', 'ΓΚ']], ['gr', ['ΓΡ', 'ΓΚΡ']], ['a', ['Α']], ['b', ['ΜΠ', 'Β']], ['c', ['Κ']], ['d', ['Δ']],
  ['e', ['Ε']], ['f', ['Φ']], ['g', ['Γ']], ['h', ['Χ']], ['i', ['Ι', 'Η']], ['k', ['Κ']], ['l', ['Λ']], ['m', ['Μ']], ['n', ['Ν']], ['o', ['Ο', 'Ω']], ['p', ['Π']],
  ['r', ['Ρ']], ['s', ['Σ']], ['t', ['Τ']], ['u', ['ΟΥ']], ['v', ['Β']], ['w', ['Ω']], ['x', ['Ξ']], ['y', ['Υ']], ['z', ['Ζ']],
];

/** Οι αρχές μιας ελληνικής λέξης για μια λατινική. Σταματά στην πρώτη αμφιβολία μετά το πέμπτο γράμμα. */
function starts(word: string): string[] {
  let out = [''];
  let rest = root(word);
  while (rest) {
    const hit = SOUNDS.find(([k]) => rest.startsWith(k));
    if (!hit) return out;
    if (hit[1].length > 1 && out[0].length >= 5) return out;
    out = out.flatMap(x => hit[1].map(g => x + g));
    rest = rest.slice(hit[0].length);
  }
  return out;
}

/** Έως τέσσερα ερωτήματα προς τη `zone_search`: οι γραφές της πρώτης λέξης, με ό,τι είναι βέβαιο από τις άλλες. */
export function greekGuesses(typed: string): string[] {
  const words = typed.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/).filter(Boolean).slice(0, 3);
  if (!words.length || words[0].length < 2) return [];
  // «Agios Dimitrios»: το «ΑΓ» είναι βέβαιο, οι γραφές είναι της δεύτερης λέξης.
  if (words.length > 1 && /^ag(i(a|as|os|ou|oi|i|on))?$/.test(words[0])) return starts(words[1]).filter(x => x.length >= 2).slice(0, 4).map(x => `ΑΓ ${x}`);
  const more = words.slice(1).map(starts).filter(x => x.length === 1 && x[0].length >= 2).map(x => ` ${x[0]}`).join('');
  return starts(words[0]).filter(x => x.length >= 2).slice(0, 4).map(x => x + more);
}

/** Οι ζώνες που γράφουν τον δρόμο στα όριά τους, για δρόμο γραμμένο με λατινικά (βλ. `zonesOnStreet`). */
export function streetLatin(zones: readonly ZonePrice[], street: string): ZonePrice[] {
  const typed = latinWords(street).filter(x => x !== 'odos' && x !== 'leoforos');
  if (typed.join('').length < 3) return [];
  return zones.filter(z => (z.bounds ?? '').split(/\n| - |\(από | μέχρι |\)/).some(s => latinFits(typed, latinWords(placeLatin(s)))));
}
