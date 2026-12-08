// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΤΟΙΧΕΙΑ ΠΛΗΡΩΜΗΣ ΓΙΑ ΑΝΤΙΓΡΑΦΗ, ΜΕ ΤΗ ΣΕΙΡΑ ΤΗΣ ΦΟΡΜΑΣ ΜΕΤΑΦΟΡΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Δικαιούχος, IBAN, ποσό, αιτιολογία. Ο IBAN και η RF χωρίς κενά, ώστε να
// επικολλώνται σε πεδία με όριο χαρακτήρων. Το ποσό με κόμμα όπως το γράφει
// το ελληνικό πληκτρολόγιο και χωρίς χωριστικό χιλιάδων («1250,05»): το
// «1.250,05» μπορεί να διαβαστεί 1,25. Το QR δεν εξαρτάται από αυτό: κουβαλά
// «EUR1250.05» κατά EPC069-12.
// ═══════════════════════════════════════════════════════════════════════════

export const copyAmount = (n: number): string => (Math.round(Number(n) * 100) / 100).toFixed(2).replace('.', ',');

export interface PayLabels { beneficiary: string; iban: string; amount: string; reference: string }
const EL: PayLabels = { beneficiary: 'Δικαιούχος', iban: 'IBAN', amount: 'Ποσό', reference: 'Αιτιολογία' };

/** Ολα μαζί, μία γραμμή το καθένα, για επικόλληση ή κοινοποίηση. */
export function payDetailsText(
  d: { beneficiary: string | null; iban: string; amount: number; rf: string }, l: PayLabels = EL,
): string {
  const nospace = (s: string) => s.replace(/\s+/g, '');
  return [
    d.beneficiary ? `${l.beneficiary}: ${d.beneficiary.trim()}` : '',
    `${l.iban}: ${nospace(d.iban).toUpperCase()}`,
    `${l.amount}: ${copyAmount(d.amount)}`,
    d.rf ? `${l.reference}: ${nospace(d.rf)}` : '',
  ].filter(Boolean).join('\n');
}
