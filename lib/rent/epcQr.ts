// ═══════════════════════════════════════════════════════════════════════════
// QR ΠΛΗΡΩΜΗΣ ΚΑΤΑ EPC069-12
// ─────────────────────────────────────────────────────────────────────────
// Πηγή: European Payments Council, EPC069-12 «Quick Response Code: Guidelines
// to Enable Data Capture for the Initiation of a SEPA Credit Transfer»
// (https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/
// quick-response-code-guidelines-enable-data-capture-initiation).
//
// Το QR δεν πληρώνει τίποτα: προσυμπληρώνει μια μεταφορά στην εφαρμογή της
// τράπεζας του ενοικιαστή, που την εγκρίνει εκεί. Τα χρήματα πάνε από τον
// λογαριασμό του στον λογαριασμό του ιδιοκτήτη· το PROPERWISE δεν τα αγγίζει.
//
// ΤΟ ΣΧΗΜΑ, μία τιμή ανά γραμμή, με αυτή τη σειρά:
//    1 BCD            σήμα
//    2 002            έκδοση (στην 002 το BIC είναι προαιρετικό εντός ΕΟΧ)
//    3 1              κωδικοποίηση UTF-8
//    4 SCT            SEPA Credit Transfer
//    5 BIC            κενό
//    6 δικαιούχος     έως 70 χαρακτήρες, υποχρεωτικό
//    7 IBAN           υποχρεωτικό
//    8 EUR0.01 … EUR999999999.99
//    9 σκοπός         RENT (κωδικός ISO 20022 ExternalPurpose1Code)
//   10 αναφορά RF     έως 35, δομημένη (ISO 11649)
//   11 αιτιολογία     έως 140, ΜΟΝΟ όταν δεν υπάρχει RF
//   12 σημείωμα       έως 70, δεν το χρησιμοποιούμε
// Συνολικά έως 331 byte. Μετά το τελευταίο συμπληρωμένο πεδίο δεν μπαίνει τίποτα.
// ═══════════════════════════════════════════════════════════════════════════
import { ibanCompact, isValidIban } from '../core/iban';
import { isValidRf } from '../myaade/rf';

export const EPC_MAX_BYTES = 331;

export interface EpcInput {
  name: string;
  iban: string;
  amount: number;
  /** Αναφορά RF· αν υπάρχει, η ελεύθερη αιτιολογία δεν γράφεται. */
  reference?: string;
  text?: string;
}

/** Μία γραμμή: χωρίς αλλαγές γραμμής μέσα, κομμένη σε σημεία κώδικα. */
const field = (s: string | undefined, max: number): string =>
  [...String(s ?? '').replace(/[\r\n]+/g, ' ').trim()].slice(0, max).join('');

const bytes = (s: string): number => new TextEncoder().encode(s).length;

/** Το κείμενο του QR, ή `null` όταν κάτι δεν επιτρέπει σωστή μεταφορά. */
export function epcPayload(input: EpcInput): string | null {
  const iban = ibanCompact(input.iban);
  if (!isValidIban(iban)) return null;
  let name = field(input.name, 70);
  if (!name) return null;
  const amount = Math.round(Number(input.amount) * 100) / 100;
  if (!Number.isFinite(amount) || amount < 0.01 || amount > 999999999.99) return null;
  const ref = String(input.reference ?? '').replace(/\s+/g, '').toUpperCase();
  if (ref && (!isValidRf(ref) || ref.length > 35)) return null;
  let text = ref ? '' : field(input.text, 140);

  const build = () => {
    const lines = ['BCD', '002', '1', 'SCT', '', name, iban, `EUR${amount.toFixed(2)}`, 'RENT', ref, text];
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    return lines.join('\n');
  };
  // Πάνω από το όριο κόβεται πρώτα η αιτιολογία, μετά το όνομα. Ποτέ ποσό, IBAN ή RF.
  let out = build();
  while (bytes(out) > EPC_MAX_BYTES && text) { text = [...text].slice(0, -1).join('').trimEnd(); out = build(); }
  while (bytes(out) > EPC_MAX_BYTES && name.length > 1) { name = [...name].slice(0, -1).join('').trimEnd(); out = build(); }
  return bytes(out) <= EPC_MAX_BYTES ? out : null;
}

/**
 * Το όνομα δικαιούχου για το QR ενός IBAN: του λογαριασμού είσπραξης· μόνο
 * όταν ο IBAN είναι ΑΥΤΟΣ ο λογαριασμός. Η τράπεζα του ενοικιαστή ελέγχει όνομα
 * και IBAN μαζί (επαλήθευση δικαιούχου, Κανονισμός (ΕΕ) 2024/886)· ένα όνομα
 * άλλου λογαριασμού, ή ένα «Ιδιοκτήτης», θα έβγαζε «δεν ταιριάζει». Χωρίς
 * όνομα δεν γίνεται QR (`epcPayload`) και μένει η αντιγραφή. Ο ίδιος κανόνας
 * είναι στη `get_portal_data` (20261208110000).
 */
export function beneficiaryFor(
  iban: string | null | undefined, payee: { iban: string; beneficiary: string } | null | undefined,
): string | null {
  const name = payee?.beneficiary?.trim();
  return name && payee && ibanCompact(iban) === ibanCompact(payee.iban) ? name : null;
}

/** Ο IBAN του αιτήματος: του ενοικιαστή αν έχει δικό του, αλλιώς ο λογαριασμός είσπραξης, όπως στην πύλη. */
export const requestIban = (tenantIban: string | null | undefined, payee: { iban: string } | null | undefined): string =>
  tenantIban?.trim() || payee?.iban?.trim() || '';

/**
 * Το μέγεθος του QR στην πύλη σε εικονοστοιχεία CSS και η ζώνη ησυχίας σε
 * modules (4, ISO/IEC 18004). Με 240 και το μεγαλύτερο QR που χωρά στα 331
 * byte, κάθε module είναι πάνω από 3 εικονοστοιχεία CSS· σε οθόνη 2x, 6 φυσικά.
 * Το φυλάει το lib/rent/payQr.test.ts.
 */
export const PAY_QR = { size: 240, margin: 4 } as const;
