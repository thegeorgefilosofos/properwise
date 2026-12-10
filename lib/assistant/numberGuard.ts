// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΑΡΙΘΜΟΣ ΤΗΣ ΝΟΑΣ ΕΧΕΙ ΠΗΓΗ: ΕΡΓΑΛΕΙΟ Ή ΤΟΝ ΙΔΙΟ ΤΟΝ ΧΡΗΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Ως 10.12.2026 οι συντελεστές ζούσαν μέσα στο prompt και το μοντέλο έκανε τις
// πράξεις μόνο του. Ενα «περίπου 1.850€» δίπλα σε οθόνη που έγραφε 1.832,40€
// ήταν δύο αλήθειες για το ίδιο ποσό. Τώρα τα ποσά βγαίνουν από τα εργαλεία
// (lib/assistant/tools.ts) και εδώ ελέγχεται η τελική απάντηση: κάθε αριθμός
// που ΔΕΝ υπάρχει σε αποτέλεσμα εργαλείου ή στα μηνύματα του χρήστη φεύγει·
// η απάντηση παραπέμπει στον πίνακα υπολογισμού.
//
// ΤΙ ΜΕΤΡΑ ΩΣ ΑΡΙΘΜΟΣ. Μια ακολουθία ψηφίων με τελείες και κόμματα ανάμεσα
// («1.234,56», «20.10.2026», «4172»). Δύο γραφές του ίδιου ποσού («1.234,5» και
// «1234,50») είναι ο ίδιος αριθμός: συγκρίνεται η ΤΙΜΗ όπου η γραφή διαβάζεται
// ως ποσό, αλλιώς το κείμενο.
//
// ΤΙ ΔΕΝ ΕΛΕΓΧΕΤΑΙ.
//   · Οι οδηγίες ενεργειών [[...]]: δεν φαίνονται στον χρήστη και τις διαβάζει
//     το parseAction του πελάτη· κάθε εγγραφή θέλει πλέον επιβεβαίωση.
//   · Ένα μοναχικό ψηφίο χωρίς μονάδα («3 βήματα», «η 2η δόση»): δεν είναι ποσό
//     ούτε συντελεστής. Το ίδιο ψηφίο με «%» ή «€» δίπλα ελέγχεται κανονικά.
// ═══════════════════════════════════════════════════════════════════════════

/** Ό,τι μένει στη θέση του αριθμού που αφαιρέθηκε. */
export const STRIPPED = '…';

/** Η πρόταση που προστίθεται όταν αφαιρέθηκε αριθμός. */
export const STRIPPED_WITH_CALC = 'Τα ποσά είναι στον πίνακα υπολογισμού από κάτω.';
export const STRIPPED_NO_CALC = 'Δεν υπάρχει εγγραφή για αυτό.';

const NUM = /\d+(?:[.,]\d+)*/g;
// Ο αριθμός μαζί με ό,τι τον κάνει ποσό: πρόσημο μπροστά, μονάδα πίσω.
const NUM_WITH_UNIT = /[-−+]?\d+(?:[.,]\d+)*(?:\s?(?:€|%|ευρώ|τοις εκατό))?/g;
const DIRECTIVE = /\[\[[^\]]*\]\]/g;

/**
 * Η τιμή μιας ελληνικής γραφής αριθμού, ή `null` όταν δεν είναι ποσό
 * (ημερομηνία, «4172/2013», μεικτή γραφή).
 */
export function valueOf(token: string): number | null {
  // 1.234.567,89 / 1.234 / 1234,5 / 1234
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(token)) return Number(token.replace(/\./g, '').replace(',', '.'));
  if (/^\d+(?:,\d+)?$/.test(token)) return Number(token.replace(',', '.'));
  // Αγγλική γραφή που μπορεί να γράψει το μοντέλο: 1234.56 (ένα σημείο, όχι τριάδα).
  if (/^\d+\.\d{1,2}$/.test(token)) return Number(token);
  return null;
}

/** Τα αποτυπώματα των αριθμών ενός κειμένου: τιμή όπου υπάρχει μαζί με το κείμενο. */
export function numbersIn(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(NUM)) {
    const t = m[0];
    out.add(`t:${t}`);
    const v = valueOf(t);
    if (v != null) out.add(`v:${roundKey(v)}`);
    // Ημερομηνία ή αριθμός νόμου: και τα κομμάτια του μετρούν μόνα τους, ώστε
    // το «2026» μιας ημερομηνίας να επιτρέπει το «2026» του κειμένου.
    if (/[.,]/.test(t) && v == null) for (const part of t.split(/[.,]/)) {
      out.add(`t:${part}`);
      out.add(`v:${roundKey(Number(part))}`);
    }
  }
  return out;
}

const roundKey = (v: number) => (Math.round(v * 100) / 100).toFixed(2);

function allowed(token: string, pool: Set<string>): boolean {
  if (pool.has(`t:${token}`)) return true;
  const v = valueOf(token);
  return v != null && pool.has(`v:${roundKey(v)}`);
}

export interface GuardResult {
  /** Το κείμενο μετά τον έλεγχο. */
  text: string;
  /** Οι αριθμοί που αφαιρέθηκαν, όπως γράφτηκαν. */
  stripped: string[];
}

/**
 * Αφαιρεί κάθε αριθμό χωρίς πηγή. `sources` είναι τα κείμενα των αποτελεσμάτων
 * των εργαλείων και των μηνυμάτων του χρήστη. `hasCalc` διαλέγει την πρόταση
 * που κλείνει την απάντηση.
 */
export function guardNumbers(text: string, sources: readonly string[], hasCalc: boolean): GuardResult {
  const pool = new Set<string>();
  for (const s of sources) for (const k of numbersIn(s)) pool.add(k);
  const stripped: string[] = [];
  // Οι οδηγίες μένουν όπως είναι: κόβουμε το κείμενο γύρω τους.
  const parts: string[] = [];
  let last = 0;
  for (const d of text.matchAll(DIRECTIVE)) {
    parts.push(scrub(text.slice(last, d.index), pool, stripped));
    parts.push(d[0]);
    last = (d.index ?? 0) + d[0].length;
  }
  parts.push(scrub(text.slice(last), pool, stripped));
  let out = parts.join('');
  if (stripped.length) {
    out = out.replace(/[ \t]+([.,;:·])/g, '$1').replace(/[ \t]{2,}/g, ' ').trimEnd();
    out = `${out}\n\n${hasCalc ? STRIPPED_WITH_CALC : STRIPPED_NO_CALC}`;
  }
  return { text: out, stripped };
}

function scrub(segment: string, pool: Set<string>, stripped: string[]): string {
  return segment.replace(NUM_WITH_UNIT, (whole) => {
    const tokens = whole.match(NUM) ?? [];
    const unit = /€|%|ευρώ|τοις εκατό/.test(whole);
    // Μοναχικό ψηφίο χωρίς μονάδα: αρίθμηση, όχι ποσό.
    if (!unit && tokens.length === 1 && /^\d$/.test(tokens[0])) return whole;
    if (tokens.every(t => allowed(t, pool))) return whole;
    stripped.push(whole.trim());
    return STRIPPED;
  });
}
