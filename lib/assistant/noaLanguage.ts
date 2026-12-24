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
import { replyLanguage, lastUserText, type ReplyLang } from './voice';

const MENU = [...new Set(Object.values(SHELL_EN.nav))].map(n => `“${n}”`).join(', ');

/**
 * Η ΦΩΝΗ ΣΤΑ ΑΓΓΛΙΚΑ (24/12/2026). Ο οδηγός ύφους της γνώσης (lib/assistant/voice.ts)
 * είναι γραμμένος για τα ελληνικά· εδώ λέγεται το ίδιο για τα αγγλικά, χωρίς ποσό.
 */
const EN_VOICE = `VOICE IN ENGLISH: polite, professional, warm and concise, like an experienced adviser who respects the reader's time. Plain, idiomatic English with correct grammar and punctuation. No flattery ("Great question"), no "I hope this helps", no emoji, no exclamation marks in a row. Never call yourself an assistant, a bot or an AI. Same answer shape as above: the answer first in one sentence, then the reason in one or two short sentences, then one concrete next step in the app with its tag. ENFIA always in capitals.`;

/** Το μπλοκ της γλώσσας: μπαίνει τελευταίο, μόνο όταν η εφαρμογή είναι στα αγγλικά. */
export const NOA_ENGLISH = `LANGUAGE (this overrides only the rules above about writing in Greek): this user has the app in English. Reply in clear, natural English, matching the language of the user's latest message: if that message is written in Greek, reply in Greek instead. Everything else above still applies unchanged: the facts, figures, tax rules, limits, plans, actions, tone and length. You are still ${ASSISTANT_NAME_EN}.
Keep the official Greek names the way the English app writes them: form E1, form E2, form E9, ENFIA, AADE, myAADE, TAXISnet, myDATA, tax number (AFM), Government Gazette (FEK). Do not invent English names for laws, forms or programmes; if a name has no English form, give the Greek name once in Latin letters or in Greek, with a short explanation.
The app is available in English and this user uses it; the language is changed under “Account”, in “Appearance and language”. This replaces what the text above says about the app being only in Greek. The files for AADE and the accountant stay in Greek.
When you name a screen of the app, use its English menu name: ${MENU}. Write amounts and dates the way the app does: 1.234,50€ and 02/11/2026.
Action tags and their codes stay exactly as specified above; only the text the user reads is in English.
${EN_VOICE}`;

/**
 * Εφαρμογή στα ελληνικά, ερώτηση στα αγγλικά: η Νόα καθρεφτίζει τη γλώσσα. Οι
 * οθόνες όμως λέγονται όπως τις βλέπει ο χρήστης, με το ελληνικό τους όνομα.
 */
export const NOA_ENGLISH_MIRROR = `LANGUAGE (this overrides only the rules above about writing in Greek): the user's latest message is in English, so reply in clear, natural English. The app itself is in Greek on this account: when you name a screen, give its Greek menu name in quotes, the way the user sees it, with a short English gloss the first time, e.g. «Λογιστική» (Accounting). Keep ENFIA, E1, E2, E9, AADE, myAADE, TAXISnet and myDATA as official names. Write amounts and dates the way the app does: 1.234,50€ and 02/11/2026. Action tags stay exactly as specified above. You are still ${ASSISTANT_NAME_EN}.
${EN_VOICE}`;

/** Εφαρμογή στα αγγλικά, ερώτηση στα ελληνικά: απάντηση στα ελληνικά, οθόνες με το αγγλικό τους όνομα. */
export const NOA_GREEK_MIRROR = `ΓΛΩΣΣΑ: ο χρήστης έχει την εφαρμογή στα αγγλικά, αλλά η τελευταία του ερώτηση είναι στα ελληνικά. Απαντάς στα ελληνικά, με όλους τους κανόνες γραφής που ισχύουν παραπάνω. Όταν αναφέρεις οθόνη, τη λες με το αγγλικό όνομα του μενού, όπως τη βλέπει: ${MENU}.`;

/** Το σώμα του πελάτη ζητά αγγλικά; Μόνο η ακριβής τιμή `'en'` μετρά. */
export const wantsEnglish = (lang: unknown): boolean => lang === 'en';

/**
 * Το μπλοκ της γλώσσας για αυτή την ερώτηση, ή `null` όταν όλα είναι ελληνικά.
 * Μπαίνει ΜΕΤΑ το σταθερό μπλοκ, οπότε η κοινή cache δεν αλλάζει.
 */
export function noaLanguageBlock(appLang: unknown, messages: unknown): string | null {
  const app = wantsEnglish(appLang) ? 'en' : 'el';
  const reply = noaReplyLang(appLang, messages);
  if (app === 'en') return reply === 'en' ? NOA_ENGLISH : NOA_GREEK_MIRROR;
  return reply === 'en' ? NOA_ENGLISH_MIRROR : null;
}

/** Η γλώσσα της απάντησης: της τελευταίας ερώτησης, αλλιώς της εφαρμογής. */
export function noaReplyLang(appLang: unknown, messages: unknown): ReplyLang {
  return replyLanguage(lastUserText(messages), wantsEnglish(appLang) ? 'en' : 'el');
}
