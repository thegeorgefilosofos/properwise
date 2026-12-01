// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΟΤΑΣΗ «THE APP IS ALSO IN ENGLISH»: ΜΙΑ ΦΟΡΑ, ΠΟΤΕ ΑΥΤΟΜΑΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Η εφαρμογή δεν αλλάζει γλώσσα από τον περιηγητή (lib/i18n/locale.ts): πολλοί
// Ελληνες ιδιοκτήτες έχουν αγγλικό περιηγητή. Ο χρήστης όμως που ο περιηγητής
// του δεν μιλά ελληνικά και ζητά πρώτα αγγλικά βλέπει ΜΙΑ πρόταση να αλλάξει.
// Δεν φαίνεται αν έχει ήδη διαλέξει γλώσσα (λογαριασμός ή cookie) ή αν την
// έκλεισε μία φορά. Το κλείσιμο γράφεται στη συσκευή και στον λογαριασμό
// (`app_locale: 'el'`, η ίδια επιλογή με τις Ρυθμίσεις), ώστε να μην ξαναβγεί
// σε άλλη συσκευή. Η αλλαγή γίνεται μόνο με το κουμπί.
// ═══════════════════════════════════════════════════════════════════════════
import { browserLacksGreek, type Locale } from './locale';

/**
 * ΤΑ ΚΕΙΜΕΝΑ ΕΙΝΑΙ ΑΓΓΛΙΚΑ ΚΑΙ ΖΟΥΝ ΕΔΩ, ΟΧΙ ΣΤΟ lib/i18n/en. Η πρόταση φαίνεται
 * σε ελληνική σελίδα, όπου κανένα αγγλικό λεξικό δεν κατεβαίνει (φύλακας
 * guard-en-client). Είναι λίγες λέξεις και αποδίδονται με `lang="en"`.
 */
export const LANG_OFFER_TEXT = {
  region: 'Language',
  text: 'The app is also available in English.',
  switch: 'Switch to English',
  switching: 'Switching…',
  keep: 'Keep Greek',
  failed: 'The language didn’t change. Try again, or use Account › Appearance and language.',
};

/** Το κλειδί της συσκευής: η πρόταση έκλεισε εδώ. */
export const LANG_OFFER_KEY = 'properwise.langOffer';

/** Ο περιηγητής ζητά πρώτα αγγλικά και καθόλου ελληνικά. */
export function prefersEnglish(languages: readonly string[]): boolean {
  const first = (languages[0] ?? '').trim().toLowerCase();
  return (first === 'en' || first.startsWith('en-')) && browserLacksGreek(languages.join(','));
}

/** Αν φαίνεται η πρόταση. Κάθε όρος είναι λόγος να ΜΗ φανεί. */
export function shouldOfferEnglish(o: {
  locale: Locale;
  /** Η γλώσσα του λογαριασμού (`user_metadata.app_locale`), αν διαλέχτηκε. */
  chosen: Locale | null;
  /** Υπάρχει cookie `pw_lang`: διαλέχτηκε σε αυτή τη συσκευή. */
  cookie: boolean;
  languages: readonly string[];
  dismissed: boolean;
}): boolean {
  return o.locale === 'el' && !o.chosen && !o.cookie && !o.dismissed && prefersEnglish(o.languages);
}
