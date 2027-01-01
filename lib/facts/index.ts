// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΠΗΓΗ ΑΛΗΘΕΙΑΣ ΓΙΑ ΤΑ ΝΟΥΜΕΡΑ ΚΑΙ ΤΗΝ ΚΑΤΑΣΤΑΣΗ ΤΟΥ ΑΚΙΝΗΤΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Καθαρές συναρτήσεις, χωρίς React και χωρίς βάση. Κάθε οθόνη (Επισκόπηση,
// Δαπάνες, Χαρτοφυλάκιο, Αποδόσεις, Λογιστική, Νόα) διαβάζει από εδώ, ώστε
// δύο οθόνες που δείχνουν το ίδιο πράγμα να δείχνουν τον ίδιο αριθμό με την
// ίδια ετικέτα. Ο χάρτης «αριθμός → συνάρτηση → οθόνες» είναι στο docs/facts.md.
// ═══════════════════════════════════════════════════════════════════════════
export * from './labels';
export * from './status';
export * from './expenses';
export * from './income';
export * from './hosting';
export * from './platformFees';
export * from './yield';
export * from './enfia';
export * from './taxpayer';
export * from './taxIncome';
export * from './rentTax';
export * from './strBusiness';
export * from './deadlines';
export * from './completeness';
export * from './lastYear';
