// Το πλαφόν αναπροσαρμογής των υφιστάμενων εμπορικών μισθώσεων, ανά έτος. Πηγή
// του 2026: άρθρο 59 ν. 5255/2025 · άρθρο 96 ν. 5007/2022 (η πλήρης σημείωση στο
// rentAdjustment.ts). Το διαβάζει και το updates2026.ts, που φορτώνεται σε
// δημόσιο εργαλείο· η μόνη εξάρτηση είναι η μορφοποίηση (lib/core/format).
import { fmtFor, fpRate, grDate } from '../core/format';

export const COMMERCIAL_RENT_CAP_2026 = { pct: 3, from: '2026-01-01', to: '2026-12-31' } as const;

/**
 * Το ίδιο όριο για το 2027. Άρθρο 140 παρ. 1 ν. 5371/2026 (ΦΕΚ Α΄ 221/23.12.2026,
 * σελ. 9934), που αλλάζει την παρ. 1 του άρθρου 96 ν. 5007/2022: «επιτρέπεται,
 * από την 1η Ιανουαρίου 2027 έως και την 31η Δεκεμβρίου 2027, αναπροσαρμογή του
 * μισθώματος που ανέρχεται σε ποσοστό τρία τοις εκατό (3%), κατά ανώτατο όριο,
 * επί του μισθώματος του έτους 2026». Ισχύς από τη δημοσίευση (άρθρο 176 παρ. 1,
 * σελ. 9953). Διαβάστηκε 26.12.2026 ΑΠΟ ΕΡΓΑΛΕΙΟ (pdftotext) στο PDF του api.et.gr.
 */
export const COMMERCIAL_RENT_CAP_2027 = { pct: 3, from: '2027-01-01', to: '2027-12-31' } as const;
/** Η πράξη που όρισε το όριο του 2027 και το ΦΕΚ της. */
export const COMMERCIAL_RENT_CAP_2027_ACT = { article: 'άρθρο 140 παρ. 1 ν. 5371/2026', fek: 'ΦΕΚ Α΄ 221/23.12.2026' } as const;

/** Κάθε περίοδος του ορίου με τη διάταξη που την όρισε, σε γενική («του άρθρου …»). */
export const COMMERCIAL_RENT_CAPS = [
  { ...COMMERCIAL_RENT_CAP_2026, law: 'άρθρου 59 ν. 5255/2025' },
  { ...COMMERCIAL_RENT_CAP_2027, law: 'άρθρου 140 παρ. 1 ν. 5371/2026' },
] as const;
export type CommercialRentCap = typeof COMMERCIAL_RENT_CAPS[number];

/** Η περίοδος του ορίου που καλύπτει μια ημερομηνία (ISO), ή `null`. */
export const commercialRentCapOn = (iso: string): CommercialRentCap | null =>
  COMMERCIAL_RENT_CAPS.find(c => iso >= c.from && iso <= c.to) ?? null;

/**
 * Η περίοδος με την οποία μιλά μια οθόνη για μια ημερομηνία: αυτή που την
 * καλύπτει, αλλιώς η πρώτη που ακολουθεί, αλλιώς η τελευταία.
 */
export const commercialRentCapNear = (iso: string): CommercialRentCap =>
  COMMERCIAL_RENT_CAPS.find(c => iso <= c.to) ?? COMMERCIAL_RENT_CAPS[COMMERCIAL_RENT_CAPS.length - 1];

/** Η διάταξη μιας περιόδου στην ονομαστική: «άρθρο 59 ν. 5255/2025». */
export const rentCapLawNom = (c: CommercialRentCap): string => c.law.replace('άρθρου', 'άρθρο');

/** Μία πρόταση για το 2027, με την πράξη και το ΦΕΚ της, από τη σταθερά. */
export const rentCap2027 = (): string =>
  `Το όριο ισχύει και το ${COMMERCIAL_RENT_CAP_2027.from.slice(0, 4)}: από ${grDate(COMMERCIAL_RENT_CAP_2027.from)} έως ${grDate(COMMERCIAL_RENT_CAP_2027.to)} `
  + `η αναπροσαρμογή δεν ξεπερνά το ${fpRate(COMMERCIAL_RENT_CAP_2027.pct)} επί του μισθώματος του ${Number(COMMERCIAL_RENT_CAP_2027.from.slice(0, 4)) - 1} `
  + `(${COMMERCIAL_RENT_CAP_2027_ACT.article}, ${COMMERCIAL_RENT_CAP_2027_ACT.fek}).`;
/** Ο αγγλικός δίδυμος του `rentCap2027`· η σελίδα δίνει τη δική της μορφή ημερομηνίας. */
export const rentCap2027En = (date: (iso: string) => string = fmtFor('en').date): string => {
  const f = fmtFor('en');
  return `The cap also applies in ${COMMERCIAL_RENT_CAP_2027.from.slice(0, 4)}: from ${date(COMMERCIAL_RENT_CAP_2027.from)} to ${date(COMMERCIAL_RENT_CAP_2027.to)} `
    + `an increase may not exceed ${f.fpRate(COMMERCIAL_RENT_CAP_2027.pct)} of the ${Number(COMMERCIAL_RENT_CAP_2027.from.slice(0, 4)) - 1} rent `
    + '(Article 140(1) of Law 5371/2026, Government Gazette A 221/23.12.2026).';
};

/**
 * Οι νέες μισθώσεις. Το άρθρο 96 παρ. 1 ν. 5007/2022, όπως το διαμόρφωσε το
 * άρθρο 59 ν. 5255/2025 (Α΄ 219/2025, σελ. 5909), μιλά για «αναπροσαρμογή
 * του μισθώματος … επί του μισθώματος του έτους 2025» και ΔΕΝ εξαιρεί ρητά τη
 * νέα μίσθωση. Η εξαίρεσή της είναι ερμηνεία (δεν υπάρχει μίσθωμα του 2025 για
 * να αναπροσαρμοστεί), όχι λέξεις του νόμου· έτσι τη γράφει κάθε κείμενο.
 * Η λογική του `rentCapPct` δεν αλλάζει.
 */
export const rentCapNewLease = (year: number): string =>
  `Ο νόμος δεν εξαιρεί ρητά τις νέες μισθώσεις. Κατά την κρατούσα ερμηνεία το όριο αφορά την αναπροσαρμογή υφιστάμενου μισθώματος, οπότε σε νέα μίσθωση του ${year} το αρχικό μίσθωμα συμφωνείται ελεύθερα.`;
/**
 * Η μίσθωση που ξεκίνησε μέσα στο 2026, το 2027. Το άρθρο 140 παρ. 1 ν. 5371/2026 μετρά
 * «επί του μισθώματος του έτους 2026»: τέτοια μίσθωση έχει μίσθωμα του 2026, άρα έχει και
 * όριο. Ίδια λογική με το `rentCapPct` (lib/documents/rentAdjustment.ts).
 */
export const rentCapSecondYear = (): string => {
  const y = Number(COMMERCIAL_RENT_CAP_2027.from.slice(0, 4));
  return `Μίσθωση που ξεκίνησε μέσα στο ${y - 1} δεν είχε όριο το ${y - 1}. Για αναπροσαρμογή μέσα στο ${y} έχει: έως ${fpRate(COMMERCIAL_RENT_CAP_2027.pct)} πάνω στο μίσθωμα του ${y - 1}.`;
};
/** Ο αγγλικός δίδυμος του `rentCapSecondYear`. */
export const rentCapSecondYearEn = (): string => {
  const y = Number(COMMERCIAL_RENT_CAP_2027.from.slice(0, 4));
  return `A lease that started in ${y - 1} had no cap in ${y - 1}. For an increase in ${y} it does: up to ${fmtFor('en').fpRate(COMMERCIAL_RENT_CAP_2027.pct)} of the ${y - 1} rent.`;
};
/** Ο αγγλικός δίδυμος του `rentCapNewLease`. */
export const rentCapNewLeaseEn = (year: number): string =>
  `The law does not explicitly exclude new leases. The prevailing reading is that the cap governs the adjustment of an existing rent, so on a new lease signed in ${year} the starting rent is agreed freely.`;
