// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΣΤΙΓΜΙΟΤΥΠΟ ΤΗΣ ΜΑΖΙΚΗΣ ΠΡΟΣΚΛΗΣΗΣ, ΓΙΑ ΤΟ /logistes ΚΑΙ ΤΟ /en/for-accountants
// ─────────────────────────────────────────────────────────────────────────
// Η σελίδα δείχνει την κάρτα «Πρόσκληση πελατών» του χώρου του λογιστή
// (app/accountant/workspace/BulkInvite.tsx) όπως είναι μετά από μια αποστολή,
// και την κάρτα της ανταμοιβής (FirmReward.tsx). Δεν φορτώνει τον κώδικά τους:
// θα έσερνε Supabase και το στρώμα δεδομένων σε μια δημόσια σελίδα.
//
// ΓΙΑΤΙ ΔΕΝ ΕΙΝΑΙ ΕΠΙΝΟΗΣΗ. Κάθε λέξη εδώ είναι λέξη της οθόνης και το
// ./invitePreview.test.ts το ελέγχει: τα ελληνικά με το κείμενο του
// BulkInvite.tsx και τις καταστάσεις της βάσης (INVITE_STATUS_LABEL), τα
// αγγλικά με το λεξικό του χώρου (lib/i18n/en/app/accountant.ts). Οι
// διευθύνσεις είναι `example.gr`, όπως το placeholder της οθόνης· ο
// πραγματικός αναλυτής (`parseEmailList`) βρίσκει ακριβώς αυτές.
// ═══════════════════════════════════════════════════════════════════════════

/** Οι καταστάσεις που δείχνει το παράδειγμα (υποσύνολο του `InviteStatus`). */
import { FIRM_REWARD_CLIENTS, FIRM_ACTIVE_CLIENT_DAYS } from '@/lib/billing/firmReward';

export type PreviewStatus = 'sent' | 'already_client';

export const INVITE_PREVIEW = {
  /** Οπως τα επικολλά ο λογιστής: με όνομα ή σκέτη διεύθυνση. */
  lines: {
    el: ['pelatis@example.gr', 'Γ. Παπαδόπουλος <gp@example.gr>', 'grafeio@example.gr'],
    en: ['pelatis@example.gr', 'G. Papadopoulos <gp@example.gr>', 'grafeio@example.gr'],
  },
  rows: [
    { email: 'pelatis@example.gr', status: 'sent' },
    { email: 'gp@example.gr', status: 'sent' },
    { email: 'grafeio@example.gr', status: 'already_client' },
  ] as { email: string; status: PreviewStatus }[],
  /** Ενεργοί πελάτες στο παράδειγμα της ανταμοιβής: λιγότεροι από τον στόχο. */
  linked: 3,
} as const;

export interface InviteWords {
  title: string; emails: string; csv: string;
  sendTo: (n: number) => string; sentOf: (sent: number, total: number) => string;
  status: Record<PreviewStatus, string>;
  /** Η κάρτα «Ανταμοιβή γραφείου» (FirmReward.tsx), χωρίς τη φράση του πακέτου. */
  reward: { title: string; count: (n: number) => string; rule: string };
}

/** Τα ελληνικά της οθόνης. Τα αγγλικά ζουν στο app/en/for-accountants/inviteWords.ts. */
export const INVITE_WORDS_EL: InviteWords = {
  title: 'Πρόσκληση πελατών', emails: 'Διευθύνσεις email, μία ανά γραμμή', csv: 'Από αρχείο CSV',
  sendTo: n => (n === 1 ? 'Αποστολή σε 1' : `Αποστολή σε ${n}`),
  sentOf: (s, t) => `${s === 1 ? 'Στάλθηκε 1' : `Στάλθηκαν ${s}`} από ${t}`,
  status: { sent: 'Στάλθηκε', already_client: 'Είναι ήδη πελάτης σου' },
  // ΙΔΙΕΣ ΜΕ ΤΟ FIRM_REWARD_PROGRESS (lib/legal/billingWords.ts), ΕΔΩ ΑΝΤΙΓΡΑΦΟ: η
  // ανάγνωσή του από τη σελίδα το κρατούσε σε κομμάτι κοινό για 35 συναρτήσεις
  // (+29 KB, scripts/server-weight.mjs). Το τεστ απαιτεί να είναι ίδιες.
  reward: {
    title: 'Ανταμοιβή γραφείου',
    count: n => `${n} από ${FIRM_REWARD_CLIENTS} ενεργούς πελάτες`,
    rule: `Ενεργός πελάτης: ζωντανή σύνδεση, ακίνητο και είσοδος μέσα σε ${FIRM_ACTIVE_CLIENT_DAYS} ημέρες.`,
  },
};
