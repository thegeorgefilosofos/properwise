// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΑΡΧΙΚΑ ΣΤΟ ΚΟΥΜΠΙ ΤΟΥ ΛΟΓΑΡΙΑΣΜΟΥ (αξιολόγηση περσόνων, εύρημα 21)
// ─────────────────────────────────────────────────────────────────────────
// Χωρίς όνομα στον λογαριασμό, το κουμπί έπαιρνε το πρώτο γράμμα του email: ο
// λογιστής έβλεπε ένα σκέτο «D» πάνω δεξιά, που δεν έλεγε ούτε ποιος είναι ούτε
// ποιο γραφείο. Η σειρά τώρα: τα αρχικά του ονόματος, αλλιώς του γραφείου,
// και μόνο στο τέλος το email.
// ═══════════════════════════════════════════════════════════════════════════

const words = (s: string) => s.split(/[\s@._+-]+/).filter(w => /\p{L}/u.test(w));
// Κεφαλαίο χωρίς τόνο («ή» → «Η»): το `el-GR` της ICU δεν τον βγάζει πάντα.
const upper = (c: string | undefined) => (c ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleUpperCase('el-GR');

/** Δύο γράμματα: της πρώτης και της τελευταίας λέξης («Λογιστικό Γραφείο Νικολάου» → «ΛΝ»). */
function firstLast(s: string): string {
  const w = words(s);
  if (w.length === 0) return '';
  if (w.length === 1) return upper(w[0][0]);
  return upper(w[0][0]) + upper(w[w.length - 1][0]);
}

export function accountInitials(who: { name?: string | null; firm?: string | null; email?: string | null }): string {
  const name = who.name?.trim();
  if (name && words(name).length) return firstLast(name);
  const firm = who.firm?.trim();
  if (firm && words(firm).length) return firstLast(firm);
  // Το email δεν είναι όνομα: μόνο το τοπικό του μέρος, ένα γράμμα ανά λέξη.
  const local = (who.email ?? '').split('@')[0];
  return words(local).slice(0, 2).map(w => upper(w[0])).join('') || '?';
}
