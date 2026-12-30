// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΝΕΟ ΣΤΑ ΑΓΓΛΙΚΑ (/en/whats-new, app/nea/view.tsx)
// ─────────────────────────────────────────────────────────────────────────
// Οι λέξεις της σελίδας, με τα ίδια κλειδιά με το `WORDS_EL` (τύπος `NeaWords`): νέα
// ελληνική λέξη χωρίς αγγλική κόβεται στον έλεγχο τύπων. Οι ίδιες οι ανακοινώσεις δεν
// ζουν εδώ αλλά δίπλα στις ελληνικές (app/nea/entries.ts, πεδίο `en`).
// Το κουμπί λέει ό,τι κάθε αγγλική σελίδα (`signupCtaEn`): καμία νέα λέξη χρέωσης.
// ═══════════════════════════════════════════════════════════════════════════
import { PRODUCT_NAME } from '@/lib/core/site';
import { signupCtaEn } from '@/lib/billing/trialOffer';
import { longDateEn } from '@/lib/i18n/en/dates';
import { ruleSourceEn } from '@/lib/i18n/en/rules';
import { MCP_TOOLS, MCP_TOOL_LABEL_EN, PROOF_EN, sourceWordsEn, TAG_EN } from '@/app/nea/entries';
import type { NeaWords } from '@/app/nea/view';

export const WHATS_NEW_PATH = '/en/whats-new';

/** `verified`: η ίδια συνθήκη με την ελληνική σελίδα (`VERIFIED`, app/nea/view.tsx). */
// Μόνο οι δύο κατηγορίες του δείγματος. Το λεξικό του πίνακα (lib/i18n/en/app) δεν φτάνει σε
// δημόσια σελίδα: μένει έξω από τη συνάρτησή της (lib/i18n/appEnTrace.test.ts).
const CATEGORY: Readonly<Record<string, string>> = { electricity: 'Electricity', water: 'Water' };

export function whatsNewWords(verified: boolean): NeaWords {
  return {
    locale: 'en',
    path: WHATS_NEW_PATH,
    label: 'What’s new',
    title: `What’s new on ${PRODUCT_NAME}: MCP and myDATA`,
    desc: `Property calculations inside Claude and ChatGPT: ${MCP_TOOLS.length} tools and a source with every answer. `
      + 'Plus a direct connection to myDATA, AADE’s electronic books.',
    listName: `What’s new on ${PRODUCT_NAME}`,
    h1: 'Your Greek property inside ChatGPT and Claude.',
    sub: `You ask and ${PRODUCT_NAME} answers ${sourceWordsEn(verified)}.`,
    cta: signupCtaEn(),
    trademarks: `Claude and ChatGPT are trademarks of Anthropic and OpenAI respectively. The connection is made by ${PRODUCT_NAME}.`,
    tag: t => TAG_EN[t],
    toolLabel: MCP_TOOL_LABEL_EN,
    proof: PROOF_EN, proofAria: 'At a glance',
    example: 'Example',
    chatAria: 'Example of a chat', chat: 'Chat', tool: 'ENFIA estimate', comes: 'Your ENFIA comes to:', perYear: 'a year', compose: 'Ask a question',
    sqm: n => `${n}\u00a0m²`,
    question: sqm => `How much ENFIA will I pay for an apartment of ${sqm}?`,
    assume: price => `With a zone price of ${price}/m²`,
    what: sqm => `ENFIA · ${sqm}`,
    source: (_name, url, checked) => (checked ? `Source: ${ruleSourceEn(url)} · read on ${longDateEn(checked)}` : `Source: ${ruleSourceEn(url)}`),
    server: 'MCP server', tools: n => `${n} tools`, toolsAria: 'The tools of the connection', more: n => `+${n} more`,
    answerExample: 'Example answer', everyAnswer: 'Every answer: amount, source and link',
    issuer: { electricity: 'Energy provider', water: 'Water company' },
    // Οι δύο δαπάνες του δείγματος (lib/demo/sample.ts), ανά κατηγορία.
    docWhat: category => ({ electricity: 'Electricity, shared meter', water: 'Water, two-month bill' } as Record<string, string>)[category] ?? '',
    category: slug => CATEGORY[slug] ?? slug,
    from: 'From myDATA', toCheck: n => `${n} to check`, property: 'Property', propertyName: 'Apartment, Pangrati', categoryField: 'Category',
    record: 'Record', original: 'The original stays in myDATA',
  };
}
