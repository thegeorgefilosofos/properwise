// ═══════════════════════════════════════════════════════════════════════════
// Η ΝΟΑ ΑΠΑΝΤΑ ΣΤΑ ΑΓΓΛΙΚΑ ΟΤΑΝ Η ΕΦΑΡΜΟΓΗ ΕΙΝΑΙ ΣΤΑ ΑΓΓΛΙΚΑ (φάση 14)
// ─────────────────────────────────────────────────────────────────────────
// Η γνώση και οι κανόνες της μένουν όπως είναι, ελληνικοί και ίδιοι για όλους
// (assistantPersona.ts). Στα αγγλικά ο διακομιστής προσθέτει ΜΟΝΟ αυτό το
// τρίτο μπλοκ, μετά το σταθερό και το προσωπικό: η cache του σταθερού μένει
// κοινή και στα ελληνικά δεν αλλάζει ούτε ένα byte. Κανένας αριθμός, κανένας
// φορολογικός κανόνας εδώ· μόνο η γλώσσα και τα ονόματα που βλέπει ο χρήστης.
// ═══════════════════════════════════════════════════════════════════════════
import { SHELL_EN } from '@/lib/i18n/en/app/shell';
import { ASSISTANT_NAME_EN } from '@/lib/i18n/en/noa';

const MENU = [...new Set(Object.values(SHELL_EN.nav))].map(n => `“${n}”`).join(', ');

/** Το μπλοκ της γλώσσας: μπαίνει τελευταίο, μόνο όταν η εφαρμογή είναι στα αγγλικά. */
export const NOA_ENGLISH = `LANGUAGE (this overrides only the rules above about writing in Greek): this user has the app in English. Reply in clear, natural English, whatever language the question is in, unless the user explicitly asks you to answer in Greek. Everything else above still applies unchanged: the facts, figures, tax rules, limits, plans, actions, tone and length. You are still ${ASSISTANT_NAME_EN}.
Keep the official Greek names the way the English app writes them: form E1, form E2, form E9, ENFIA, AADE, myAADE, TAXISnet, myDATA, tax number (AFM), Government Gazette (FEK). Do not invent English names for laws, forms or programmes; if a name has no English form, give the Greek name once in Latin letters or in Greek, with a short explanation.
The app is available in English and this user uses it; the language is changed under “Account”, in “Appearance and language”. This replaces what the text above says about the app being only in Greek. The files for AADE and the accountant stay in Greek.
When you name a screen of the app, use its English menu name: ${MENU}. Write amounts and dates the way the app does: 1.234,50€ and 02/11/2026.
Action tags and their codes stay exactly as specified above; only the text the user reads is in English.`;

/** Το σώμα του πελάτη ζητά αγγλικά; Μόνο η ακριβής τιμή `'en'` μετρά. */
export const wantsEnglish = (lang: unknown): boolean => lang === 'en';
