// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΤΑΙΡΙΑΣΜΑ ΤΗΣ ΜΠΑΡΑΣ ΕΝΤΟΛΩΝ (⌘K): ΑΡΧΗ ΛΕΞΗΣ ΧΩΡΙΣ ΤΟΝΟΥΣ ΚΑΙ GREEKLISH
// ─────────────────────────────────────────────────────────────────────────
// Αναζήτηση και κείμενο περνούν από την ΙΔΙΑ μεταγραφή σε λατινικά και από το
// ίδιο δίπλωμα των γραμμάτων που ο ιδιοκτήτης γράφει με δύο τρόπους (w/o,
// h/i, y/u/i, b/v, ch/kh/x, ει/οι/i, ντ/d, αυ/av/af). Ετσι «papad» βρίσκει τον Παπαδόπουλο, «kwstas» και
// «kostas» τον Κώστα, «deh» τη ΔΕΗ, «enfia» τον ΕΝΦΙΑ και τα ελληνικά βρίσκουν
// τα ελληνικά όπως πριν (shell/commandMatch.test.ts).
//
// ΑΡΧΗ ΛΕΞΗΣ, ΟΧΙ «ΠΕΡΙΕΧΕΙ»: το «δε» βρίσκει «ΔΕΗ» και «Δεκέμβριος», όχι το
// «ιδεώδες». Κάθε λέξη της αναζήτησης πρέπει να είναι αρχή κάποιας λέξης.
// ═══════════════════════════════════════════════════════════════════════════

const GREEK: Record<string, string> = {
  α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm',
  ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'x', ψ: 'ps', ω: 'o',
};

/**
 * Πεζά, χωρίς τόνους, σε λατινικά και με διπλωμένα τα διφορούμενα γράμματα.
 * Η ΣΕΙΡΑ ΜΕΤΡΑ (αξιολόγηση #746, 11/12/2026):
 *   · αυ/ευ/ηυ γίνονται av/ev/iv ΠΡΙΝ φύγουν τα σημάδια, ώστε το «ϋ» (Ταΰγετος)
 *     να μη διαβαστεί δίφθογγος·
 *   · ch/kh → x πριν από το h → i (Χρήστος, Χανιά)·
 *   · ντ/νδ → d (Ντίνος) και γγ → ng (Ευαγγελία)·
 *   · ει/οι → i ΜΕΤΑ το h → i («deh» βρίσκει ακόμη τη ΔΕΗ) και ΠΡΙΝ το
 *     y/u → i, ώστε το ου να μη γίνει i·
 *   · af/ef → av/ev: «kafsimo» και «kavsimo» βρίσκουν το Καύσιμο.
 */
export function fold(s: string): string {
  const nfd = s.toLowerCase().normalize('NFD').replace(/([αεη])υ(?!\u0308)/g, '$1β');
  const plain = nfd.replace(/[\u0300-\u036f]/g, '');
  const latin = [...plain].map(c => GREEK[c] ?? c).join('');
  return latin
    .replace(/[ck]h/g, 'x').replace(/ks/g, 'x')
    .replace(/n[td]/g, 'd').replace(/gg/g, 'ng')
    .replace(/w/g, 'o').replace(/h/g, 'i')
    .replace(/[eo]i/g, 'i')
    .replace(/[yu]/g, 'i').replace(/b/g, 'v')
    .replace(/([ae])f/g, '$1v');
}

const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);

/** Οι λέξεις της αναζήτησης, διπλωμένες· μία εναλλακτική ανά λέξη. */
export function queryAlternatives(q: string): string[][] {
  return words(q).map(t => [t]);
}

/** 2: όλες οι λέξεις στον τίτλο · 1: κάποια μόνο στα δευτερεύοντα · 0: δεν ταιριάζει. */
export function matchScore(it: { label: string; hint?: string; keywords?: string }, q: string[][]): number {
  if (!q.length) return 0;
  const head = words(it.label);
  const rest = words(`${it.hint || ''} ${it.keywords || ''}`);
  const hit = (hay: string[], alts: string[]) => alts.some(a => hay.some(h => h.startsWith(a)));
  if (q.every(alts => hit(head, alts))) return 2;
  if (q.every(alts => hit(head, alts) || hit(rest, alts))) return 1;
  return 0;
}

/**
 * Κάθε λέξη της αναζήτησης υπάρχει κάπου στο κείμενο ακόμη και στη μέση λέξης. Για
 * σύντομες λίστες (επιλογέας ακινήτου), όπου το «περιέχει» δεν φέρνει άσχετα.
 */
export function foldedIncludes(text: string, q: string): boolean {
  const hay = fold(text);
  return q.trim().split(/\s+/).every(w => hay.includes(fold(w)));
}
