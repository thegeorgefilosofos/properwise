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
import { ASSISTANT_NAME_EN } from '@/lib/i18n/en/noa';

/** Το όνομα κάθε αγγλικής οθόνης, όπως το γράφει το μενού (SHELL_EN.nav). Η πύλη του λογιστή δεν είναι οθόνη του ιδιοκτήτη. */
export const APP_EN_SCREENS: Record<Exclude<AppEnKey, 'shell' | 'errors' | 'enfia' | 'noa' | 'accountant' | 'account' | 'billing'>, string> = {
  overview: 'Overview',
  expenses: 'Expenses',
  tenants: 'Tenants',
  settings: 'Account',
  accounting: 'Accounting',
  calendar: 'Calendar',
  archive: 'Property File',
  loan: 'Loan',
  rental: 'Short-term rental',
  guests: 'Guests',
  inventory: 'Furniture and equipment',
  contacts: 'Contacts',
  checklist: 'To-dos',
  returns: 'Returns',
  plan: 'Planning',
  portfolio: 'Portfolio',
  referral: 'Invitation program',
};

/**
 * ΟΙ ΚΑΡΤΕΛΕΣ ΠΟΥ ΜΕΝΟΥΝ ΑΚΟΜΗ ΕΛΛΗΝΙΚΕΣ, με το όνομα του μενού (SHELL_EN.nav).
 * Αδειασε στη φάση 13: κάθε καρτέλα έχει λεξικό. Το appScreens.test.ts ελέγχει
 * ότι κάθε καρτέλα του μενού είναι αγγλική ή γραμμένη εδώ· αν ποτέ προστεθεί
 * καρτέλα χωρίς λεξικό, μπαίνει εδώ και η πρόταση την ονομάζει μόνη της.
 */
export const APP_GREEK_TABS_EN: Record<string, string> = {};

const greek = Object.values(APP_GREEK_TABS_EN);

/**
 * «The app is in English. Subscription and billing details, Noa’s answers and
 * the files for AADE and your accountant stay in Greek.» Η πρόταση λέει ακριβώς
 * τι μένει ελληνικό: η κάρτα της συνδρομής και οι ανταμοιβές (λέξεις χρέωσης
 * μόνο από το billingWords), οι απαντήσεις της Νόας και τα αρχεία για ΑΑΔΕ και
 * λογιστή. Αν κάποτε μείνει καρτέλα ελληνική, την ονομάζει. Χωρίς κόμμα πριν
 * από το «and».
 */
export const APP_LANGUAGE_EN = 'The app is in English. '
  + (greek.length ? `${greek.length === 1 ? greek[0] : `${greek.slice(0, -1).join(', ')} and ${greek[greek.length - 1]}`}, ` : '')
  + `Subscription and billing details, ${ASSISTANT_NAME_EN}’s answers and the files for AADE and your accountant stay in Greek.`;
