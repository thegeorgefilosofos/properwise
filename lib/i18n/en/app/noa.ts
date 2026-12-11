// ═══════════════════════════════════════════════════════════════════════════
// Η ΝΟΑ ΣΤΑ ΑΓΓΛΙΚΑ: ΜΟΝΟ ΤΟ ΠΕΡΙΒΛΗΜΑ (φάση 7)
// ─────────────────────────────────────────────────────────────────────────
// Το πάνελ της συνομιλίας (PropertyAssistant), οι ρυθμίσεις της, οι
// προτεινόμενες ερωτήσεις, τα όρια και τα μηνύματα σφάλματος. Οι απαντήσεις
// της Νόας μένουν ελληνικές: το μοντέλο και οι οδηγίες του δεν αλλάζουν. Ο
// χαιρετισμός το λέει στα αγγλικά. Η Νόα λέγεται με το όνομά της, χωρίς
// «assistant» και χωρίς φύλο (scripts/guard-en-copy.mjs). Ονόματα πακέτων από
// το PLAN_COPY_EN, τιμές και όρια από τον κώδικα.
// ═══════════════════════════════════════════════════════════════════════════
import { APP_FMT } from '@/lib/i18n/en/app/format';
import { ASSISTANT_NAME_EN as NOA, AI_DISCLOSURE_EN } from '@/lib/i18n/en/noa';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import type { OpenerContext } from '@/lib/assistant/openers';
import { confirmOnScreen } from '@/lib/assistant/identity';

const f = APP_FMT;
const MAX = 4;
const has = (v: number | null | undefined) => typeof v === 'number' && v > 0;
// Η Νόα απαντά στα αγγλικά όταν η εφαρμογή είναι στα αγγλικά (φάση 14, lib/assistant/noaLanguage.ts).

/** Οι προτεινόμενες ερωτήσεις: ίδιοι κανόνες με το `suggestedOpeners`. */
function openers(ctx: OpenerContext | null = {}): string[] {
  if (ctx === null) return ['What is pending on my property right now?', 'How much do I keep from the rent, after costs?', 'How much tax will I pay this year?'];
  if (ctx.setup) return ['I inherited a property: what should I do first?', 'Which papers do I need, and what am I missing?', 'How is a property’s ENFIA worked out?', 'I want to rent it out: where do I start?'].slice(0, MAX);
  const out: string[] = [];
  if (has(ctx.overdueRent)) out.push(`My tenant owes ${f.fe(ctx.overdueRent as number)} in rent: what do I do?`);
  const deadline = (ctx.nextDeadline || '').trim();
  if (deadline) out.push(`What do I need to do for “${deadline}”?`);
  if ((ctx.openTasks ?? 0) > 0 && !deadline) {
    const n = ctx.openTasks as number;
    out.push(n === 1 ? 'What do I have open in To-dos, and when is it due?' : `I have ${f.fn(n)} open to-dos: which is the most urgent?`);
  }
  if (!has(ctx.propertyValue)) out.push('What details are missing from my property?');
  if (has(ctx.monthlyRent)) out.push(`Of ${f.fe(ctx.monthlyRent as number)} a month, how much do I keep?`);
  if (has(ctx.expensesYtd)) out.push(`I spent ${f.fe(ctx.expensesYtd as number)} this year: where did it go?`);
  if (has(ctx.monthlyRent)) out.push('How much tax will I pay on the rent this year?');
  if (has(ctx.monthlyRent) && has(ctx.propertyValue)) out.push('What yield does my property make with today’s figures?');
  if (ctx.hasLoan) out.push('Should I pay down my loan early or keep the money?');
  if (ctx.isShortTerm) out.push('How much did I collect from stays this year, and how much do I declare?');
  if ((ctx.propertyCount ?? 0) > 1 && ctx.comparable !== false) out.push('Which of my properties performs best?');
  if (out.length < MAX) {
    const fallbacks: string[] = [];
    if (!has(ctx.monthlyRent)) fallbacks.push('What do you need to work out my tax?');
    if (!has(ctx.expensesYtd)) fallbacks.push('How do I add an expense from a photo?');
    fallbacks.push('What can you do with my data?');
    for (const x of fallbacks) { if (out.length >= MAX) break; out.push(x); }
  }
  return out.slice(0, MAX);
}

/** Ο χαιρετισμός: τι βλέπει η Νόα. */
function greeting(ctx: OpenerContext | null = {}): string {
  if (ctx === null) return `Hi, I’m ${NOA}. I’m looking at your details…`;
  if (ctx.setup) return `Hi, I’m ${NOA}. You haven’t added a property yet, so I answer in general terms. Once you add one, I’ll answer with your own figures.`;
  const name = (ctx.propertyName || '').trim();
  const many = (ctx.propertyCount ?? 0) > 1;
  const knows = has(ctx.monthlyRent) || has(ctx.expensesYtd) || !!ctx.hasLoan || has(ctx.enfia) || (ctx.openTasks ?? 0) > 0;
  const scope = many ? `your ${f.fn(ctx.propertyCount as number)} properties` : name ? `“${name}”` : 'your property';
  if (!knows) return `Hi, I’m ${NOA}. Once you enter the first details for ${scope}, I’ll answer based on them. Ask me what to enter first.`;
  return `Questions about ${many ? `the ${f.fn(ctx.propertyCount as number)} properties` : name ? `“${name}”` : 'the property'}.`;
}

export const NOA_EN = {
  name: NOA,
  openers,
  greeting,
  tagline: 'From the account’s data',
  sourceSheetSub: `The record ${NOA} used`,
  orb: {
    label: { idle: 'Ready', listening: 'Listening', thinking: 'Thinking', responding: 'Responding' },
    announce: { idle: '', listening: `${NOA} is listening`, thinking: `${NOA} is thinking`, responding: '' },
  },
  disclosure: [`${AI_DISCLOSURE_EN} It can make mistakes.`, 'Amounts for taxes and loans are indicative.'] as [string, string],
  askCta: `Ask ${NOA}`,
  placeholder: 'Write a question',
  openersLabel: 'Suggested questions',
  openAria: `Ask ${NOA} · open the chat`,
  speaking: `${NOA} is speaking…`,
  settingsTitle: `Settings · ${NOA}`,
  noKey: `${NOA}: I can’t answer right now. We know about it and are fixing it; try again later.`,
  dragHint: 'Drag to move it',
  close: 'Close',
  chatWith: `Chat with ${NOA}`,
  voiceOff: 'Turn off voice mode',
  voiceOn: 'Voice mode (speak freely)',
  voiceLabel: 'Voice mode',
  voice: {
    view: `Voice chat with ${NOA}`,
    start: 'Voice chat',
    mute: 'Mute microphone',
    unmute: 'Unmute microphone',
    end: 'End voice chat',
    muted: 'Microphone is muted',
    confirmNeeded: confirmOnScreen(true),
    confirm: 'Confirm',
    cancel: 'Cancel',
  },
  listening: 'Listening',
  stop: 'Stop',
  planTitle: `“${PLAN_COPY_EN.owner.name}” plan`,
  planBody: `${NOA} answers with the account’s figures, reads bills and sends deadline reminders.`,
  planPrice: (price: string, questions: number) => `from ${price} a month · ${f.fn(questions)} questions`,
  seePlan: 'See the plan',
  actions: {
    addProperty: 'Add your property', scan: 'Scan a document', book: (d: string) => `Book an appointment: ${d}`,
    client: (n: string) => `Record: ${n}`, expense: (a: string) => `Record an expense: ${a}`, checkin: (w: string) => `Check-in link: ${w}`,
    contact: (n: string) => `Add a contact: ${n}`, paid: (d: string) => `Mark as paid: ${d}`, task: 'New to-do', inventory: (n: string) => `Record: ${n}`,
    commitAnyway: 'Record it anyway', commit: (l: string) => `Record: ${l}`, feedback: 'Write your review', go: (tab: string) => `Go to: ${tab}`,
  },
  reach: { call: (n: string) => `Call ${n}`, email: (n: string) => `Email ${n}`, viber: (n: string) => `Open Viber to ${n}`, whatsapp: (n: string) => `Open WhatsApp to ${n}` },
  typing: `${NOA} is writing…`,
  limitReached: 'You’ve reached the question limit.',
  monthUsed: 'You’ve used this month’s questions. They renew on the 1st.',
  dayUsed: 'You’ve used today’s questions. They renew at midnight.',
  remaining: (left: number, limit: number, today: boolean) => `${f.fn(left)} of ${f.fn(limit)} questions left ${today ? 'today' : 'this month'}`,
  locked: (canBuy: boolean, perMonth: number) => `${NOA} isn’t included in the “${PLAN_COPY_EN.free.name}” plan. ${canBuy ? `With the “${PLAN_COPY_EN.owner.name}” plan you get ${f.fn(perMonth)} questions a month.` : `It comes with the “${PLAN_COPY_EN.owner.name}” plan and above.`}`,
  failed: 'I couldn’t answer just now. Try again in a moment.',
  planInSettings: 'See the plan in Settings',
  photoLabel: 'Photo of a receipt, bill or item',
  photoTitle: (inventory: string) => `Photograph a receipt or bill (it goes into Expenses) or an item (it goes into ${inventory})`,
  photoNoProperty: 'Photograph a document: add the property first, then it is read',
  dictation: 'Dictation',
  speakGreek: 'Speak',
  question: `Your question to ${NOA}`,
  send: 'Send',
  feedbackTitle: 'Your feedback',
  // Ρυθμίσεις της Νόας (AssistantSettings)
  settings: {
    intro: 'How you want it to work with you. Change it any time.',
    tone: 'How should it address you?',
    address: [['Informal', ' friendlier'], ['Formal', ' more official']] as [string, string][],
    toneHint: 'In Greek, informal for a friendlier chat or formal for a more official style.',
    memory: 'Remember conversations',
    memoryHint: 'Picks up where you left off, per property. The history stays only on this device.',
    clear: 'Delete this property’s memory',
    facts: 'What it remembers about you',
    forgetAll: 'Forget all of it',
    forget: 'Forget this',
    compare: 'Compare properties',
    compareHint: 'Lets it see your other properties too, for comparisons.',
    cancel: 'Cancel',
    save: 'Save',
  },
};

export type NoaEn = typeof NOA_EN;
