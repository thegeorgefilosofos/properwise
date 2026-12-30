// ═══════════════════════════════════════════════════════════════════════════
// Ο 15% ΓΙΑ ΑΓΟΡΑΣΤΕΣ ΕΚΤΟΣ ΕΕ/ΕΟΧ: ΤΑ ΝΟΥΜΕΡΑ ΚΑΙ ΤΩΝ ΔΥΟ ΓΛΩΣΣΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Ο ελληνικός και ο αγγλικός οδηγός γράφουν τα ίδια παραδείγματα· βγαίνουν
// εδώ, από την ίδια μηχανή με τον υπολογιστή εξόδων αγοράς (`purchaseCosts`)
// και τη Λογιστική (`transferTaxRateFor`). Κανένα ποσοστό ή ποσό στο χέρι: οι
// τιμές των παραδειγμάτων είναι υποθέσεις, όχι κανόνες.
//
// Η ΠΗΓΗ. Αρθρο 16 ν. 5355/2026, ΦΕΚ Α΄ 188/13.11.2026 (επανεκτύπωση), σελ.
// 8908: νέα παρ. 1Α στο άρθρο 27 ΚΦΠερ. Ισχύς: άρθρο 53 παρ. 8, «για
// οριστικά συμβόλαια που καταρτίζονται από την 1η.7.2027 και μετά».
// Ξαναδιαβάστηκε 22.12.2026 με pdftotext στο PDF του api.et.gr, sha256
// 45c528b7c73343888bd15b285f1ed66ce22100b8f5156eb9c5358434765ec904: ίδιο
// αρχείο με την ανάγνωση της 08.12.2026 στο lib/legal/validity.ts. Ανάγνωση
// εργαλείου· το `checkedAt` της εγγραφής `transfer-tax` το γράφει άνθρωπος.
// ═══════════════════════════════════════════════════════════════════════════
import { NON_EU_BUYER_TRANSFER_TAX, TRANSFER_TAX_RATE, TRANSFER_TAX_MAIN_RATE, MUNICIPAL_SURCHARGE_RATE, transferTaxRateFor } from '@/lib/accounting/transfer';
import { purchaseCosts } from '@/lib/tools/exodaAgoras';
import { regulated } from '@/lib/legal/validity';

/** Οι τιμές των παραδειγμάτων (υποθέσεις). */
const PRICES = [250_000, 400_000, 800_000] as const;

/** Η τελευταία ημέρα με τον παλιό συντελεστή. */
function dayBefore(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

export const FROM = NON_EU_BUYER_TRANSFER_TAX.from;
export const LAST_OLD_DAY = dayBefore(FROM);
/** 15% · 3% · 3% · 15,45% · 3,09%, ως κλάσματα. */
export const RATES = {
  main: NON_EU_BUYER_TRANSFER_TAX.mainRate,
  usual: TRANSFER_TAX_MAIN_RATE,
  municipal: MUNICIPAL_SURCHARGE_RATE,
  total: transferTaxRateFor({ buyerTaxResidence: 'non_eu' }),
  usualTotal: TRANSFER_TAX_RATE,
} as const;

const taxOf = (price: number, residence: 'eu' | 'non_eu', contractDate: string): number =>
  purchaseCosts({ price, kind: 'resale', buyerTaxResidence: residence, contractDate })
    .lines.find(l => l.key === 'transferTax')?.amount ?? 0;

/** Ανά τιμή: ο φόρος πριν από την έναρξη, από την έναρξη και η διαφορά. */
export const EXAMPLES = PRICES.map(price => {
  const before = taxOf(price, 'non_eu', LAST_OLD_DAY);
  const after = taxOf(price, 'non_eu', FROM);
  return { price, before, after, extra: after - before };
});

/** Η εγγραφή του μητρώου: πηγή και κατάσταση ελέγχου, όπως είναι. */
const RULE = regulated('transfer-tax');
export const SOURCE_URL = RULE.source;
export const TOOL_READ: string | null = RULE.checkedAt === null ? RULE.toolReadAt ?? null : null;
export const HUMAN_CHECKED: string | null = RULE.checkedAt;

/** Ο υπολογιστής ανοίγει με αγοραστή εκτός ΕΕ/ΕΟΧ και συμβόλαιο από την έναρξη. */
export const CALC_QUERY = '?katoikia=ektos&symvolaio=apo';
