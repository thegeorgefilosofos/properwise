// ═══════════════════════════════════════════════════════════════════════════
// Η ΝΟΜΙΚΗ ΒΑΣΗ ΚΑΙ ΟΙ ΠΗΓΕΣ ΤΩΝ ΔΗΜΟΣΙΩΝ ΥΠΟΛΟΓΙΣΤΩΝ, ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Ζούσαν μέσα στο app/PublicChrome.tsx (`TOOL_SOURCES`), που είναι συστατικό
// σελίδας. Τις χρειάζεται πια και ο διακομιστής MCP (lib/mcp/tools.ts): ο
// βοηθός που απαντά με τον αριθμό μας πρέπει να λέει και τον νόμο που λέει η
// σελίδα, όχι δεύτερο αντίγραφο που μια μέρα θα διαφωνεί. Ετη, ποσοστό και
// ημερομηνία από τις σταθερές του υπολογισμού, όπως ήταν.
// ═══════════════════════════════════════════════════════════════════════════
import { FIRST_YEAR_NEW_BRACKETS, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { fpRate, grDateOf } from '@/lib/core/format';
import { ELECTRICITY_VAT_PCT } from '@/lib/energy/tariff';
import { RENO_39B_LAW, RENO_39B_KYA } from '@/lib/accounting/renovation39b';

/** Ο υπολογιστής ΕΝΦΙΑ (/ypologismos-enfia). */
export const ENFIA_LEGAL_BASIS =
  'ΕΝΦΙΑ: άρθρο 4 ν. 4223/2013, όπως τροποποιήθηκε με τον ν. 4916/2022 και κωδικοποιήθηκε στον ν. 5219/2025 · αντικειμενικές αξίες ΑΑΔΕ';

/**
 * Ο υπολογιστής φόρου ενοικίων (/ypologismos-forou-enoikion): η κλίμακα
 * (άρθρο 40, με τα νέα κλιμάκια από 2026), το 5% και η τράπεζα.
 */
export const RENT_LEGAL_BASIS =
  `Κλίμακα ενοικίων: άρθρο 40 ΚΦΕ (ν. 4172/2013), νέα κλιμάκια από ${grDateOf(FIRST_YEAR_NEW_BRACKETS, 1)} με τον ν. 5246/2025 · `
  + `τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)}: άρθρο 39 §3 ΚΦΕ · είσπραξη μέσω τράπεζας: ν. 5222/2025 άρθρο 210 (κύρωση από ${grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)})`;

/** Ο υπολογιστής βραχυχρόνιας ή μακροχρόνιας (/vraxyxronia-i-makroxronia). */
export const SHORT_LEGAL_BASIS =
  'Τέλος ανθεκτικότητας στην κλιματική κρίση: ν. 5162/2024 · φορολογία ενοικίων: άρθρα 39-40 ΚΦΕ, '
  + 'κλίμακα ν. 5246/2025 · μητρώο βραχυχρόνιας διαμονής (ΑΜΑ): ΑΑΔΕ';

/** Ο υπολογιστής καθαρής απόδοσης (/kathari-apodosi). */
export const YIELD_LEGAL_BASIS =
  `Κλίμακα ενοικίων ${FIRST_YEAR_NEW_BRACKETS}: ν. 5246/2025 · τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)}: άρθρο 39 §3 ΚΦΕ · ΕΝΦΙΑ: ν. 4223/2013, όπως ισχύει και κωδικοποιήθηκε στον ν. 5219/2025`;

/**
 * Ο υπολογιστής στεγαστικού (/ypologismos-stegastikou-daneiou). Το όριο δόσης
 * είναι μέτρο της Τράπεζας της Ελλάδος, όχι νόμος· γράφεται με την πράξη του,
 * όπως το κρατά το lib/loans/affordability.ts.
 */
export const LOAN_LEGAL_BASIS =
  'Όριο δόσης προς εισόδημα: Τράπεζα της Ελλάδος, ΠΕΕ 227/1/08.03.2024 (ισχύς από 01/01/2025) · '
  + 'μέσο επιτόκιο νέων στεγαστικών και Euribor: Ευρωπαϊκή Κεντρική Τράπεζα, με στοιχεία της Τράπεζας της Ελλάδος';

/**
 * Η σύγκριση ρεύματος (/sygkrisi-timologion-revmatos): τιμοκατάλογοι, όχι νόμος.
 * Οι δύο ρυθμιζόμενες γραμμές του τύπου (ΕΤΜΕΑΡ, ΦΠΑ) έχουν και νομική βάση.
 */
export const POWER_SOURCES =
  'Τιμές: τιμολόγια των παρόχων, διασταυρωμένα με το εργαλείο σύγκρισης της ΡΑΑΕΥ (energycost.gr) · '
  + `ΕΤΜΕΑΡ: ν. 4001/2011 · ΦΠΑ ${fpRate(ELECTRICITY_VAT_PCT)} στην ηλεκτρική ενέργεια: Κώδικας ΦΠΑ (ν. 2859/2000)`;

/** Η μείωση φόρου για ανακαίνιση (/ypologismos-ekptosis-anakainisis): νόμος και εφαρμοστική απόφαση. */
export const RENO_LEGAL_BASIS = `${RENO_39B_LAW} · ${RENO_39B_KYA}`;
