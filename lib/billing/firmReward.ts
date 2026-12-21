// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΝΤΑΜΟΙΒΗ ΤΟΥ ΛΟΓΙΣΤΙΚΟΥ ΓΡΑΦΕΙΟΥ, ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ 21/12/2026. Ο λογιστής δεν πληρώνει: ο χώρος του γραφείου
// και οι προσκλήσεις πελατών είναι δωρεάν για γραφείο που έχει αποδεχτεί τους
// όρους. Η ανταμοιβή είναι σε προϊόν και όχι σε μετρητά· μετριέται με τους
// συνδεδεμένους ΕΝΕΡΓΟΥΣ πελάτες: με `FIRM_REWARD_CLIENTS` τα μέλη του γραφείου
// έχουν τις δυνατότητες του `FIRM_REWARD_PLAN` (lib/billing/entitlements.ts).
//
// ΣΥΝΔΕΔΕΜΕΝΟΣ ΕΝΕΡΓΟΣ ΠΕΛΑΤΗΣ, όπως τον μετρά η βάση
// (`private.firm_linked_active_clients`, 20261221170000):
//   · σύνδεση `accountant_clients` του γραφείου, ενεργή, με τον σύνδεσμο του
//     ιδιοκτήτη ζωντανό (ίδιο token, ενεργός, μη ληγμένος)·
//   · ο ιδιοκτήτης έχει τουλάχιστον ένα ακίνητο·
//   · ο ιδιοκτήτης συνδέθηκε τις τελευταίες `FIRM_ACTIVE_CLIENT_DAYS` ημέρες·
//   · ο ιδιοκτήτης δεν είναι μέλος του ίδιου γραφείου.
// Κάθε ιδιοκτήτης μετρά μία φορά.
//
// Ξεχωριστό αρχείο, χωρίς εξαρτήσεις: το διαβάζουν η μηχανή των πακέτων, τα
// λόγια της χρέωσης και η οθόνη του γραφείου. Το firmReward.test.ts το κρατά
// ίσο με τη βάση.
// ═══════════════════════════════════════════════════════════════════════════

/** Πόσοι συνδεδεμένοι ενεργοί πελάτες δίνουν την ανταμοιβή (το παράδειγμα του ιδιοκτήτη). */
export const FIRM_REWARD_CLIENTS = 10;

/** Μέσα σε πόσες ημέρες πρέπει να έχει συνδεθεί ο πελάτης για να μετρά ως ενεργός. */
export const FIRM_ACTIVE_CLIENT_DAYS = 90;

export interface FirmRewardState {
  linked: number;
  target: number;
  earned: boolean;
  /** Πόσοι λείπουν ακόμη· 0 όταν ο στόχος έχει πιαστεί. */
  left: number;
}

/** Η πρόοδος προς την ανταμοιβή από το πλήθος της βάσης. Καθαρή συνάρτηση. */
export function firmRewardState(linked: number): FirmRewardState {
  const n = Number.isFinite(linked) && linked > 0 ? Math.floor(linked) : 0;
  return { linked: n, target: FIRM_REWARD_CLIENTS, earned: n >= FIRM_REWARD_CLIENTS, left: Math.max(FIRM_REWARD_CLIENTS - n, 0) };
}

/** Η απάντηση της `public.my_firm_reward()`, όπως τη διαβάζουν οι οθόνες. */
export interface FirmRewardRead {
  /** Ενεργό μέλος γραφείου. */
  member: boolean;
  /** Η βάση δίνει την ανταμοιβή (`private.firm_reward_earned`). */
  earned: boolean;
  /** Συνδεδεμένοι ενεργοί πελάτες· `null` χωρίς δεύτερο βήμα. */
  linked: number | null;
}

/** Διαβάζει την απάντηση της βάσης· ό,τι δεν είναι σαφές μετρά ως «όχι». Καθαρή συνάρτηση. */
export function readFirmReward(data: unknown): FirmRewardRead {
  const d = data && typeof data === 'object' ? data as Record<string, unknown> : {};
  return {
    member: d.member === true,
    earned: d.earned === true,
    linked: typeof d.linked === 'number' && Number.isFinite(d.linked) ? d.linked : null,
  };
}
