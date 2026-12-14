// npx tsx app/freeNoaWords.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΩΡΕΑΝ «ΙΔΙΟΚΤΗΤΗΣ» ΕΧΕΙ ΤΗ ΝΟΑ: ΚΑΝΕΝΑ ΚΕΙΜΕΝΟ ΔΕΝ ΛΕΕΙ ΤΟ ΑΝΤΙΘΕΤΟ
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη 14/12/2026: μετά τη δοκιμή ο λογαριασμός στο `free` έχει
// FREE_QUESTIONS_PER_MONTH ερωτήσεις τον μήνα. Ως τότε Οροι, billingWords,
// αρχική, Ρυθμίσεις, email και η ίδια η Νόα έλεγαν «χωρίς τη Νόα». Κάθε
// επιφάνεια εδώ πρέπει να ΜΗΝ το λέει και να λέει τον αριθμό από τη σταθερά.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as plans from '@/lib/billing/plans';
import { billingWords, billingWordsEn } from '@/lib/legal/billingWords';
import { IDENTITY, type LegalIdentity } from '@/lib/legal/identity';
import { PROVIDER_ENV } from '@/lib/legal/merchant';
import { FAQ } from './landingContent';
import { faqEn } from '@/lib/i18n/en/landing';
import { termsSectionsEn } from '@/lib/i18n/en/legal/terms';
import { STABLE_KNOWLEDGE, KNOWLEDGE_PACKS } from './dashboard/components/assistantPersona';
import TermsPage from './terms/page';
import PlanComparison from './dashboard/components/PlanComparison';
import { BILLING_EN } from '@/lib/i18n/en/app/billing';
import { PARTS_EN } from '@/lib/i18n/en/landingParts';

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.error('  ✗ ' + name); } };
const text = (html: string) => html.replace(/­/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ');

const N = (plans as unknown as { FREE_QUESTIONS_PER_MONTH?: number }).FREE_QUESTIONS_PER_MONTH;
ok('υπάρχει η σταθερά των ερωτήσεων του δωρεάν', typeof N === 'number' && N > 0);
const NO_NOA_EL = /χωρίς (τη |την )?Νόα|ΧΩΡΙΣ εμένα|δεν περιλαμβάνομαι|δεν περιλαμβάνεται (στο|χωρίς)|χωρίς αυτήν\./;
const NO_NOA_EN = /without (Noa|her)\b/;
const says = (name: string, s: string, re: RegExp, n = re === NO_NOA_EN ? `${N} questions` : `${N}\u00A0ερωτήσεις`) => {
  ok(`${name}: δεν λέει ότι ο δωρεάν είναι χωρίς Νόα`, !re.test(s));
  ok(`${name}: λέει τον αριθμό των ερωτήσεων`, s.replace(/\u00A0/g, ' ').includes(n.replace(/\u00A0/g, ' ')));
};

// ── billingWords ───────────────────────────────────────────────────────────
// Οι δύο καταστάσεις του ταμείου, όπως στο lib/legal/billingWords.test.ts.
const SELLER: LegalIdentity = { ...IDENTITY, legalName: 'Δ', address: 'Δ', afm: 'Δ', phone: 'Δ' };
const LIVE = {
  [PROVIDER_ENV]: 'creem', CREEM_API_KEY: 'κ', CREEM_WEBHOOK_SECRET: 'μ',
  CREEM_PRODUCTS: 'p1:solo:monthly,p2:solo:annual,p3:owner:monthly:4.99,p4:owner:annual:49.9,p5:agency:monthly,p6:agency:annual,p7:office:monthly,p8:office:annual',
};
for (const [live, env] of [[false, {}], [true, LIVE]] as const) {
  const el = billingWords(env, SELLER), en = billingWordsEn(env, SELLER);
  ok(`billingWords: η κατάσταση ${live} στήθηκε`, el.live === live);
  says(`billingWords(${live}).afterTrial`, el.afterTrial, NO_NOA_EL);
  says(`billingWords(${live}).afterTrialShort`, el.afterTrialShort, NO_NOA_EL);
  says(`billingWordsEn(${live}).afterTrial`, en.afterTrial, NO_NOA_EN);
  says(`billingWordsEn(${live}).afterTrialShort`, en.afterTrialShort, NO_NOA_EN);
}

// ── Όροι ────────────────────────────────────────────────────────────────────
says('Όροι (el)', text(renderToStaticMarkup(createElement(TermsPage))), NO_NOA_EL);
says('Όροι (en)', JSON.stringify(termsSectionsEn()), NO_NOA_EN);

// ── Αρχική ──────────────────────────────────────────────────────────────────
{
  const q = FAQ.find(f => /Πόσες ερωτήσεις/.test(f.q))?.a ?? '';
  says('FAQ ερωτήσεων (el)', q, NO_NOA_EL);
  const e = faqEn().find(f => /How many .*questions/.test(f.q))?.a ?? '';
  says('FAQ ερωτήσεων (en)', e, NO_NOA_EN);
  ok('αρχική (en): η Νόα δεν λέγεται «χωρίς» για τον δωρεάν', !NO_NOA_EN.test(PARTS_EN.noa.noSub));
}

// ── Ρυθμίσεις ───────────────────────────────────────────────────────────────
{
  const el = text(renderToStaticMarkup(createElement(PlanComparison, { profileType: 'individual', currentPlan: 'free' })));
  ok('Ρυθμίσεις: όχι «τα φορολογικά χωρίς αυτήν»', !/χωρίς αυτήν/.test(el));
  ok('Ρυθμίσεις (en): όχι «without her»', !NO_NOA_EN.test(BILLING_EN.planHasTheTax(N ?? 0)));
}

// ── Η Νόα για τον εαυτό της ────────────────────────────────────────────────
{
  const all = [STABLE_KNOWLEDGE, ...Object.values(KNOWLEDGE_PACKS)].join('\n');
  ok('Νόα: δεν λέει ότι δεν περιλαμβάνεται στον δωρεάν', !NO_NOA_EL.test(all));
  ok('Νόα: λέει τις ερωτήσεις του δωρεάν', all.includes(`«${plans.PLANS.free.name}» χωρίς συνδρομή είναι ${N}`));
}

// Το email υποβάθμισης ελέγχεται στο supabase/functions/_shared/emailCopy/truth.test.ts.

console.log(failed ? `✗ freeNoaWords: ${failed} απέτυχαν από ${passed + failed}` : `✓ freeNoaWords: ${passed} έλεγχοι πέρασαν`);
if (failed) process.exit(1);
