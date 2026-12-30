// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΥΝΟΛΑ ΤΟΥ ΔΑΝΕΙΟΥ ΟΠΩΣ ΦΑΙΝΟΝΤΑΙ (23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η μηχανή (lib/tools/stegastiko.ts, `mortgagePlan`) βγάζει τους τόκους από τη
// δόση χωρίς στρογγυλοποίηση: 750,9354 × 300 − 150.000 = 75.280,61. Η κάρτα όμως
// γράφει δόση 750,94 και όποιος κάνει τον πολλαπλασιασμό βρίσκει 75.282,00. Η
// τράπεζα χρεώνει τη στρογγυλεμένη δόση, οπότε η όψη γράφει τα σύνολα από αυτήν:
// δόση × δόσεις = σύνολο = κεφάλαιο + τόκοι, στο λεπτό. Η μηχανή δεν αλλάζει
// (την κλειδώνουν οι χρυσές περιπτώσεις του lib/tools/golden).
// ═══════════════════════════════════════════════════════════════════════════
import type { mortgagePlan } from '@/lib/tools/stegastiko';

type Plan = ReturnType<typeof mortgagePlan>;

/** Το ίδιο σχέδιο με δόση στο λεπτό και σύνολα που βγαίνουν από αυτήν. */
export function shownPlan<P extends Plan>(p: P): P {
  const principal = Math.round((p.totalPaid - p.totalInterest) * 100);
  const monthly = Math.round(p.monthly * 100);
  const paid = monthly * p.months;
  return { ...p, monthly: monthly / 100, totalPaid: paid / 100, totalInterest: Math.max(0, paid - principal) / 100 };
}
