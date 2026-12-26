// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΠΟΣΟ ΤΗΣ ΝΟΑΣ ΕΧΕΙ ΠΗΓΗ: ΕΡΓΑΛΕΙΟ, ΣΥΜΦΡΑΖΟΜΕΝΑ Ή ΤΟΝ ΙΔΙΟ ΤΟΝ ΧΡΗΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Ως 10.12.2026 οι συντελεστές ζούσαν μέσα στο prompt και το μοντέλο έκανε τις
// πράξεις μόνο του. Τώρα τα ποσά βγαίνουν από τα εργαλεία (lib/assistant/tools.ts)
// και εδώ ελέγχεται η τελική απάντηση: κάθε ποσό που ΔΕΝ υπάρχει στις πηγές
// φεύγει.
//
// ΠΗΓΕΣ (noaLoop.ts): τα αποτελέσματα των εργαλείων, τα μηνύματα του χρήστη,
// οι προηγούμενες απαντήσεις της Νόας και τα μπλοκ system του διακομιστή
// (γνώση, προσωπικό πλαίσιο, ακίνητα). Από τις πηγές ΔΕΝ μετρούν ημερομηνίες,
// αναγνωριστικά (UUID, `id=…`) και αριθμοί νόμων: τα ψηφία τους δεν είναι ποσά
// και άφηναν να περάσει ένα «15%» επειδή υπήρχε η 15/07 ή ένα «8.400€» επειδή
// υπήρχε ένα UUID με «8400» μέσα του (αξιολόγηση #744).
//
// ΤΑΙΡΙΑΣΜΑ ΑΝΑ ΕΙΔΟΣ: ποσό σε ευρώ μόνο με ποσό σε ευρώ, ποσοστό μόνο με
// ποσοστό. Γυμνός αριθμός των πηγών επιτρέπει ποσό μόνο αν τον έγραψε ο χρήστης. Το «€5» και το «5€»
// είναι το ίδιο ποσό. Η γραφή «1,234.56» διαβάζεται και με τον αγγλικό τρόπο.
//
// ΤΙ ΔΕΝ ΑΓΓΙΖΕΤΑΙ ΠΟΤΕ στην απάντηση: ημερομηνίες («15/07/2026», «31 Ιουλίου
// 2026», «31 December 2026», «January 2027», σκέτο έτος), τακτικά («10η», «2ος», «10th»), παραπομπές σε νόμους («ν. 4172/2013»,
// «άρθρο 39Β», «παρ. 2», αριθμός ΦΕΚ) και ένα μοναχικό ψηφίο χωρίς μονάδα.
//
// ΟΙ ΟΔΗΓΙΕΣ [[…]] ελέγχονται κι αυτές: οδηγία με ποσό χωρίς πηγή σβήνεται
// ολόκληρη, γιατί θα γινόταν κουμπί με επινοημένο ποσό.
//
// Γνωστό όριο: αριθμοί γραμμένοι με λέξεις («χίλια ευρώ») δεν πιάνονται.
// ═══════════════════════════════════════════════════════════════════════════

/** Ό,τι μένει στη θέση του αριθμού που αφαιρέθηκε. */
export const STRIPPED = '…';

/** Η πρόταση που προστίθεται όταν αφαιρέθηκε ποσό και υπάρχει πίνακας υπολογισμού. */
export const STRIPPED_WITH_CALC = 'Τα ποσά είναι στον πίνακα υπολογισμού από κάτω.';
/** Μόνο όταν ένα εργαλείο κλήθηκε και δεν βρήκε τίποτα. */
export const STRIPPED_NO_CALC = 'Δεν υπάρχει εγγραφή για αυτό.';

type Kind = 'money' | 'pct' | 'plain';

const MONTHS = '(?:Ιανουαρ|Φεβρουαρ|Μαρτ|Απριλ|Μαΐ|Μαι|Ιουν|Ιουλ|Αυγουστ|Σεπτεμβρ|Οκτωβρ|Νοεμβρ|Δεκεμβρ)\\p{L}*';
// Η Νόα απαντά και στα αγγλικά (noaLanguage.ts). Στην πρώτη μέτρηση με μοντέλο
// (25/12/2026) το «through January 2027» έχανε το έτος του, γιατί μόνο οι
// ελληνικοί μήνες ήταν ημερομηνία. Μόνο με κεφαλαίο πρώτο γράμμα («May», όχι το
// ρήμα «may») και μόνο έτος 19xx ή 20xx χωρίς μονάδα μετά.
const MONTHS_EN = '(?:January|February|March|April|May|June|July|August|September|October|November|December)';
const YEAR_EN = '(?:19|20)\\d{2}(?![.,]?\\d|\\s?(?:€|%|euros?\\b|percent\\b))';
// Ό,τι δεν είναι ποσό: σβήνεται από τις πηγές και δεν ελέγχεται στην απάντηση.
const NOT_AMOUNTS: RegExp[] = [
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
  /\bid=\S+/g,
  /\b\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z?)?\b/g,
  /\b\d{1,2}[./]\d{1,2}[./]\d{2,4}\b/g,
  new RegExp(`\\b\\d{1,2}(?:η|ης)?\\s+${MONTHS}(?:\\s+\\d{4})?`, 'gu'),
  new RegExp(`${MONTHS}\\s+\\d{4}`, 'gu'),
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTHS_EN}\\b(?:,?\\s+${YEAR_EN})?`, 'g'),
  new RegExp(`\\b${MONTHS_EN}\\s+(?:\\d{1,2}(?:st|nd|rd|th)?,?\\s+)?${YEAR_EN}`, 'g'),
  // Νόμος, άρθρο, παράγραφος: ΟΧΙ όταν ακολουθεί μονάδα («παρ. 1.850€» είναι ποσό).
  /(?:ν\.|Ν\.|άρθρ\p{L}*|παρ\.|ΦΕΚ|ΚΥΑ|ΠΟΛ|Α\.|αρ\.|περ\.|εδ\.)\s*[Α-Ωα-ω΄']*\s*\d[\d./]*(?![\d./])[Α-Ωα-ωA-Za-z΄]*(?!\s?(?:€|%|ευρώ))/gu,
  /\b\d+\/\d{4}\b/g,
  // Τακτικό («10η», «2ος»), ΟΧΙ όταν ακολουθεί νόμισμα: «1850ων ευρώ» είναι ποσό.
  /\b\d+(?:η|ης|ος|ου|ο|ων|ες|οι)(?!\p{L})(?!\s?(?:€|%|ευρώ|τοις))/gu,
  // Το αγγλικό τακτικό («10th instalment»), με τον ίδιο όρο: όχι όταν ακολουθεί μονάδα.
  /\b\d+(?:st|nd|rd|th)\b(?!\s?(?:€|%|euros?\b|percent\b))/g,
  // Σκέτο έτος ΜΟΝΟ σε πλαίσιο ημερομηνίας («το 2027», «ΕΝΦΙΑ 2026», «χρήση 2025»).
  // Το «Θα πληρώσεις 1950 τον χρόνο» και το «€ 1950» ελέγχονται κανονικά. Και στα
  // αγγλικά: «no announcement yet for 2027» είναι έτος, «for 2050 euros» είναι ποσό.
  /(?<=(?:^|[\s(«])(?:το|του|τον|της|τη|την|στο|στον|στη|στην|στις|έτος|έτους|έτη|χρήση|χρήσης|από|έως|ως|μέχρι|για|εισοδήματα|εισοδημάτων|δήλωση|δηλώσεις|ΕΝΦΙΑ|Ε1|Ε2|Ε9|φορολογικό|φορολογικού|in|of|since|until|year|for|by|from|during|through)\s)(?:19|20)\d{2}\b(?![.,]\d|\s?(?:€|%|ευρώ|euros?\b))/giu,
];
const MASK = '\u0000';
const mask = (t: string) => NOT_AMOUNTS.reduce((s, re) => s.replace(re, m => MASK.repeat(m.length)), t);

// Ποσό με τη μονάδα του, μπροστά ή πίσω.
const NUMERIC = /(€\s?)?([-−+]?\d+(?:[.,]\d+)*)(\s?(?:€|%|ευρώ|τοις εκατό))?/g;
const DIRECTIVE = /\[\[[^\]]*\]\]/g;

/** Οι τιμές που μπορεί να σημαίνει μια γραφή: ελληνική, συν αγγλική όπου ταιριάζει. */
export function valuesOf(token: string): number[] {
  const t = token.replace(/^[-−+]/, '');
  const out: number[] = [];
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(t)) out.push(Number(t.replace(/\./g, '').replace(',', '.')));
  else if (/^\d+(?:,\d+)?$/.test(t)) out.push(Number(t.replace(',', '.')));
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(t)) out.push(Number(t.replace(/,/g, '')));
  else if (/^\d+\.\d{1,2}$/.test(t)) out.push(Number(t));
  return out;
}

const key = (v: number) => (Math.round(v * 100) / 100).toFixed(2);
const kindOf = (pre: string | undefined, post: string | undefined): Kind =>
  pre || /€|ευρώ/.test(post ?? '') ? 'money' : /%|τοις/.test(post ?? '') ? 'pct' : 'plain';

/** Τα ποσά ενός κειμένου ανά είδος, χωρίς ημερομηνίες, αναγνωριστικά και νόμους. */
export function numbersIn(text: string): Map<Kind, Set<string>> {
  const pool = new Map<Kind, Set<string>>([['money', new Set()], ['pct', new Set()], ['plain', new Set()]]);
  for (const m of mask(text).matchAll(NUMERIC)) {
    const kind = kindOf(m[1], m[3]);
    for (const v of valuesOf(m[2])) pool.get(kind)!.add(key(v));
  }
  return pool;
}

type Pool = Map<Kind | 'userPlain', Set<string>>;
const emptyPool = (): Pool => new Map([['money', new Set()], ['pct', new Set()], ['plain', new Set()], ['userPlain', new Set()]]);

function allowed(kind: Kind, values: number[], pool: Pool): boolean {
  const has = (k: Kind | 'userPlain') => values.some(v => pool.get(k)!.has(key(v)));
  // Γυμνός αριθμός στην απάντηση: φτάνει να υπάρχει η τιμή, σε όποιο είδος.
  if (kind === 'plain') return has('plain') || has('money') || has('pct') || has('userPlain');
  // Ποσό ή ποσοστό: ΙΔΙΟ είδος στις πηγές. Ο γυμνός αριθμός μετρά μόνο όταν τον
  // έγραψε ο ίδιος ο χρήστης («ενοίκιο 12000»): τα «85 τ.μ.» ενός εργαλείου ή ο
  // Τ.Κ. 11633 του system δεν επιτρέπουν «85€» ή «11.633€» (αξιολόγηση 7bb1b3f).
  return has(kind) || has('userPlain');
}

export interface GuardResult {
  /** Το κείμενο μετά τον έλεγχο. */
  text: string;
  /** Οι αριθμοί που αφαιρέθηκαν, όπως γράφτηκαν. */
  stripped: string[];
}

export interface GuardOptions {
  /** Υπάρχει πίνακας υπολογισμού: η απάντηση παραπέμπει εκεί. */
  hasCalc?: boolean;
  /** Ενα εργαλείο κλήθηκε και δεν βρήκε εγγραφή. */
  foundNothing?: boolean;
  /** Τα μηνύματα του χρήστη: μόνο οι δικοί του γυμνοί αριθμοί επιτρέπουν ποσό ή ποσοστό. */
  user?: readonly string[];
}

/**
 * Αφαιρεί κάθε ποσό χωρίς πηγή. `sources`: κείμενα εργαλείων, χρήστη,
 * προηγούμενων απαντήσεων και system. Το τρίτο όρισμα, για συμβατότητα, είναι
 * το `hasCalc` ή οι επιλογές.
 */
export function guardNumbers(text: string, sources: readonly string[], opts: boolean | GuardOptions = {}): GuardResult {
  const o: GuardOptions = typeof opts === 'boolean' ? { hasCalc: opts } : opts;
  const pool = emptyPool();
  for (const s of sources) for (const [k, set] of numbersIn(s)) for (const v of set) pool.get(k)!.add(v);
  for (const s of o.user ?? []) for (const [k, set] of numbersIn(s)) for (const v of set) pool.get(k === 'plain' ? 'userPlain' : k)!.add(v);
  const stripped: string[] = [];
  const parts: string[] = [];
  let last = 0;
  for (const d of text.matchAll(DIRECTIVE)) {
    parts.push(scrub(text.slice(last, d.index), pool, stripped));
    // Οδηγία με ποσό χωρίς πηγή: φεύγει ολόκληρη.
    const before = stripped.length;
    scrub(d[0], pool, stripped);
    parts.push(stripped.length > before ? '' : d[0]);
    last = (d.index ?? 0) + d[0].length;
  }
  parts.push(scrub(text.slice(last), pool, stripped));
  let out = parts.join('');
  if (stripped.length) {
    out = out.replace(/[ \t]+([.,;:·])/g, '$1').replace(/[ \t]{2,}/g, ' ').trimEnd();
    const tail = o.hasCalc ? STRIPPED_WITH_CALC : o.foundNothing ? STRIPPED_NO_CALC : '';
    if (tail) out = `${out}\n\n${tail}`;
  }
  return { text: out, stripped };
}

function scrub(segment: string, pool: Pool, stripped: string[]): string {
  const masked = mask(segment);
  let out = '';
  let last = 0;
  for (const m of masked.matchAll(NUMERIC)) {
    const at = m.index ?? 0;
    const whole = segment.slice(at, at + m[0].length);
    const kind = kindOf(m[1], m[3]);
    const values = valuesOf(m[2]);
    const lone = kind === 'plain' && /^\d$/.test(m[2]);
    out += segment.slice(last, at);
    if (lone || !values.length || allowed(kind, values, pool)) out += whole;
    else { stripped.push(whole.trim()); out += STRIPPED + (/\s$/.test(whole) ? ' ' : ''); }
    last = at + m[0].length;
  }
  return out + segment.slice(last);
}
