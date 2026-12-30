// ═══════════════════════════════════════════════════════════════════════════
// ΜΟΝΟ ΟΙ ΣΤΗΛΕΣ ΠΟΥ ΑΛΛΑΞΕ Ο ΧΡΗΣΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Δύο ανοιχτές καρτέλες στο ίδιο ακίνητο: η μία έγραφε νέο μίσθωμα, η άλλη,
// ανοιγμένη από πριν, αποθήκευε ένα όνομα και έσβηνε το μίσθωμα, γιατί έστελνε
// ολόκληρη τη φόρμα της (εικονικοί πελάτες, 30/12/2026).
//
// Η σύγκριση γίνεται στα ΠΕΔΙΑ της φόρμας, όχι στις τιμές της βάσης: η εγγραφή
// κανονικοποιεί (το κενό γίνεται null, η παλιά κατάσταση γράφεται αλλιώς) και
// στήλη που ο χρήστης δεν άγγιξε θα φαινόταν αλλαγμένη.
// ═══════════════════════════════════════════════════════════════════════════

const same = (a: unknown, b: unknown): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);

/**
 * Οι στήλες του `row` που ένα τουλάχιστον πεδίο τους διαφέρει από το άνοιγμα.
 * Το `from` λέει από ποια πεδία βγαίνει κάθε στήλη· στήλη που λείπει δεν μεταγλωττίζεται.
 */
export function changedColumns<F extends object, R extends object>(
  row: R, before: F, now: F, from: { readonly [K in keyof R]-?: readonly (keyof F)[] },
): Partial<R> {
  const out: Partial<R> = {};
  for (const k of Object.keys(row) as (keyof R)[]) {
    if (from[k].some(f => !same(before[f], now[f]))) out[k] = row[k];
  }
  return out;
}

/** Το ίδιο για γραμμή που τα πεδία της έχουν το όνομα της στήλης (property_settings). */
export function changedKeys<R extends object>(row: R, before: object, now: object): Partial<R> {
  const b = before as Record<string, unknown>, n = now as Record<string, unknown>;
  return Object.fromEntries(Object.entries(row).filter(([k]) => !same(b[k], n[k]))) as Partial<R>;
}
