// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΕΣ ΟΘΟΝΕΣ ΤΗΣ ΕΦΑΡΜΟΓΗΣ ΕΙΝΑΙ ΣΤΑ ΑΓΓΛΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Το /en, η ξενάγηση και η εγγραφή έγραφαν «The app is in Greek today.
// English is on the way.» ενώ τέσσερις οθόνες ήταν ήδη αγγλικές (Χ8,
// αξιολόγηση 23/11/2026). Η λίστα είναι δεμένη με τα λεξικά της εφαρμογής
// (lib/i18n/appEn.tsx): νέο λεξικό οθόνης χωρίς όνομα εδώ δεν περνά τον
// έλεγχο τύπων, οπότε η πρόταση δεν μένει πίσω από την εφαρμογή.
// ═══════════════════════════════════════════════════════════════════════════
import type { AppEnKey } from '@/lib/i18n/appEn';

/** Το όνομα κάθε αγγλικής οθόνης, όπως το γράφει το μενού (SHELL_EN.nav). Η πύλη του λογιστή δεν είναι οθόνη του ιδιοκτήτη. */
export const APP_EN_SCREENS: Record<Exclude<AppEnKey, 'shell' | 'errors' | 'enfia' | 'noa' | 'accountant'>, string> = {
  overview: 'Overview',
  expenses: 'Expenses',
  tenants: 'Tenants',
  settings: 'Account',
  accounting: 'Accounting',
  calendar: 'Calendar',
};

/**
 * ΟΙ ΚΑΡΤΕΛΕΣ ΠΟΥ ΜΕΝΟΥΝ ΑΚΟΜΗ ΕΛΛΗΝΙΚΕΣ (φάση 9), με το όνομα του μενού
 * (SHELL_EN.nav). Το appScreens.test.ts ελέγχει ότι κάθε καρτέλα του μενού είναι
 * ή αγγλική οθόνη ή εδώ: όταν μεταφραστεί μία, φεύγει από τη λίστα και η
 * πρόταση της αρχικής αλλάζει μόνη της. Πρώτες οι πιο συχνές.
 */
export const APP_GREEK_TABS_EN: Record<string, string> = {
  documents: 'Property File',
  loan: 'Loan',
  pricing: 'Short-term rental',
  clients: 'Guests',
  inventory: 'Furniture and equipment',
  contacts: 'Contacts',
  checklist: 'To-dos',
  roi: 'Returns',
  plan: 'Planning',
  portfolio: 'Portfolio',
  referral: 'Invitation program',
};

const names = Object.values(APP_EN_SCREENS);
const greek = Object.values(APP_GREEK_TABS_EN);

/**
 * «The app is in English: Α, Β and Γ, plus the accountant workspace. …» Η
 * εφαρμογή λέγεται αγγλική και ό,τι μένει ελληνικό λέγεται με το όνομά του.
 * Χωρίς κόμμα πριν από το «and», όπως στα ελληνικά.
 */
export const APP_LANGUAGE_EN =
  `The app is in English: ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}, plus the accountant workspace.`
  + (greek.length ? ` A few tools, such as ${greek.slice(0, 2).join(' and ')}, are still in Greek.` : '')
  + ' Files for AADE and your accountant stay in Greek.';
