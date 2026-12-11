// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΤΑΙΡΙΑΣΜΑ ΤΗΣ ΜΠΑΡΑΣ ΕΝΤΟΛΩΝ (⌘K): ΑΡΧΗ ΛΕΞΗΣ, ΧΩΡΙΣ ΤΟΝΟΥΣ, ΚΑΙ GREEKLISH
// ─────────────────────────────────────────────────────────────────────────
// Αναζήτηση και κείμενο περνούν από την ΙΔΙΑ μεταγραφή σε λατινικά και από το
// ίδιο δίπλωμα των γραμμάτων που ο ιδιοκτήτης γράφει με δύο τρόπους (w/o,
// h/i, y/u/i, b/v). Ετσι «papad» βρίσκει τον Παπαδόπουλο, «kwstas» και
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

/** Πεζά, χωρίς τόνους, σε λατινικά και με διπλωμένα τα διφορούμενα γράμματα. */
export function fold(s: string): string {
  const plain = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const latin = [...plain].map(c => GREEK[c] ?? c).join('');
  return latin.replace(/ks/g, 'x').replace(/w/g, 'o').replace(/h/g, 'i').replace(/[yu]/g, 'i').replace(/b/g, 'v');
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
