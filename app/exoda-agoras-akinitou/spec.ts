// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΠΕΔΙΑ ΤΩΝ ΕΞΟΔΩΝ ΑΓΟΡΑΣ, ΟΠΩΣ ΤΑΞΙΔΕΥΟΥΝ ΣΤΗ ΔΙΕΥΘΥΝΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Σε δικό τους αρχείο, ώστε να τα διαβάζουν και η σελίδα (για το λυμένο
// παράδειγμα) και ο υπολογιστής, χωρίς η σελίδα να φορτώνει τον πελάτη.
//
// Η ΠΡΟΕΠΙΛΟΓΗ ΕΙΝΑΙ ΠΑΡΑΔΕΙΓΜΑ ΚΑΙ ΤΟ ΛΕΕΙ. Τίμημα 200.000€ με δάνειο
// 150.000€: το ίδιο ποσό δανείου με την προεπιλογή του υπολογιστή στεγαστικού,
// ώστε ο σύνδεσμος από το ένα εργαλείο στο άλλο να συνεχίζει το ίδιο σενάριο.
// Μεσίτης, δικηγόρος και λοιπά ξεκινούν από μηδέν: είναι ελεύθερη συμφωνία.
// Κτηματολόγιο και συμβολαιογράφος ξεκινούν ΚΕΝΑ (27/12/2026): κενό σημαίνει «με τα
// ποσά του ΦΕΚ», γραμμένο ποσό σημαίνει «η προσφορά που έχω».
// ═══════════════════════════════════════════════════════════════════════════
import { parseAmount } from '@/lib/core/greek';
import { NON_EU_BUYER_TRANSFER_TAX } from '@/lib/accounting/transfer';
import type { BuyKind, PurchaseInput } from '@/lib/tools/exodaAgoras';

// ΑΓΟΡΑΣΤΗΣ ΕΚΤΟΣ ΕΕ/ΕΟΧ (22/12/2026). `katoikia` είναι η φορολογική κατοικία
// του αγοραστή, `symvolaio` αν το οριστικό συμβόλαιο υπογράφεται πριν ή από την
// ημέρα έναρξης του 15% (άρθρο 53 παρ. 8 ν. 5355/2026), `art42` η εξαίρεση του
// άρθρου 42 ΚΦΠερ. Η προεπιλογή του `symvolaio` είναι «από»: όπως η
// `transferCosts` χωρίς ημερομηνία, ο υπολογισμός αφορά αγορά που έρχεται. Ο
// οδηγός για αγοραστές εκτός ΕΕ ανοίγει τον υπολογιστή με `?katoikia=ektos`.
export const SPEC = {
  timi: '200000', antikeimeniki: '', neodmito: 'oxi', anastoli: 'nai',
  katoikia: 'ee', symvolaio: 'apo', art42: 'oxi',
  proti: 'oxi', gamos: 'oxi', paidia: '0',
  ktim: 'nai', ktimatologio: '', mesitis: '0', symvolaiografos: '', dikigoros: '0', alla: '0',
  daneio: '150000',
} as const;

export const PATH = '/exoda-agoras-akinitou';

const amount = (s: string): number => Math.max(0, parseAmount(s) ?? 0);

/** Η προηγούμενη ημέρα μιας ISO ημερομηνίας: το τελευταίο συμβόλαιο με τον παλιό συντελεστή. */
function dayBefore(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

/**
 * Από τα πεδία της φόρμας στην είσοδο της μηχανής. Μία συνάρτηση για τη φόρμα
 * και για το λυμένο παράδειγμα της σελίδας: τα δύο δεν μπορούν να διαβάσουν
 * τα ίδια πεδία με άλλον τρόπο.
 */
export function purchaseInputOf(v: Readonly<Record<keyof typeof SPEC, string>>): PurchaseInput {
  const kind: BuyKind = v.neodmito !== 'nai' ? 'resale' : v.anastoli === 'oxi' ? 'newVat' : 'newSuspended';
  return {
    price: amount(v.timi), objective: amount(v.antikeimeniki), kind,
    firstHome: v.proti === 'nai', married: v.gamos === 'nai', children: Math.floor(amount(v.paidia)),
    cadastre: amount(v.ktimatologio), cadastreOperates: v.ktim !== 'oxi', agentPct: amount(v.mesitis), notaryNet: amount(v.symvolaiografos), lawyerNet: amount(v.dikigoros),
    other: amount(v.alla), loan: amount(v.daneio),
    buyerTaxResidence: v.katoikia === 'ektos' ? 'non_eu' : 'eu',
    contractDate: v.symvolaio === 'prin' ? dayBefore(NON_EU_BUYER_TRANSFER_TAX.from) : NON_EU_BUYER_TRANSFER_TAX.from,
    art42Beneficiary: v.art42 === 'nai',
  };
}
