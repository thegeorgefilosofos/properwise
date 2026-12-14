// npx tsx app/perPropertyPrice.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΧΡΕΩΣΗ ΑΝΑ ΕΠΙΠΛΕΟΝ ΑΚΙΝΗΤΟ ΔΕΝ ΛΕΓΕΤΑΙ ΟΣΟ ΔΕΝ ΧΡΕΩΝΕΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη 14/12/2026. Το ταμείο χρεώνει μόνο τη βάση· οι σελίδες
// έλεγαν «+2,50 € για κάθε επιπλέον». Ενας διακόπτης (`PER_PROPERTY_BILLING_LIVE`
// στο lib/billing/pricing.ts) και κάθε επιφάνεια τον διαβάζει. Με τον
// διακόπτη κλειστό ο «Ιδιοκτήτης+» είναι η βασική τιμή για έως `propertyCap`
// ακίνητα. Ο μηχανισμός (`priceForProperties` με `perProperty = true`) μένει.
//
// Τα ποσά ανά επιπλέον διαβάζονται από το PLANS, ώστε η δοκιμή να πιάνει
// οποιοδήποτε από αυτά εμφανιστεί, όχι μόνο το σημερινό.
// ═══════════════════════════════════════════════════════════════════════════
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PLANS, PLAN_ORDER, type PlanId } from '@/lib/billing/plans';
import * as pricing from '@/lib/billing/pricing';
import { fmtFor } from '@/lib/core/format';
import { FAQ, FAQ_PRICE_Q, PRICING_FREE_DESC } from './landingContent';
import { faqEn, FAQ_PRICE_Q_EN } from '@/lib/i18n/en/landing';
import { termsSectionsEn } from '@/lib/i18n/en/legal/terms';
import { STABLE_KNOWLEDGE, KNOWLEDGE_PACKS } from './dashboard/components/assistantPersona';
import TermsPage from './terms/page';
import PropertyPricing from '@/components/PropertyPricing';
import PlanComparison from './dashboard/components/PlanComparison';
import { BASE_ONLY_CHARGE, billingWords } from '@/lib/legal/billingWords';

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.error('  ✗ ' + name); } };

const P = pricing as unknown as {
  PER_PROPERTY_BILLING_LIVE?: boolean;
  priceForProperties: (id: PlanId, n: number, c: 'monthly' | 'annual', perProperty?: boolean) => number | null;
};
const text = (html: string) => html.replace(/­/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ');
const SOLD: PlanId[] = ['owner', 'agency', 'office'];
const extrasEl = SOLD.map(id => fmtFor('el').fe(PLANS[id].extraPropertyMonthly));
const extrasEn = SOLD.map(id => fmtFor('en').fe(PLANS[id].extraPropertyMonthly));
const noExtra = (where: string, s: string, amounts: string[]) => {
  for (const a of amounts) ok(`${where}: κανένα ποσό ανά επιπλέον (${a})`, !s.replace(/ /g, ' ').includes(a.replace(/ /g, ' ')));
};

// ── Ο διακόπτης ────────────────────────────────────────────────────────────
ok('υπάρχει ο διακόπτης και είναι κλειστός', P.PER_PROPERTY_BILLING_LIVE === false);
ok('κλειστός: ο «Ιδιοκτήτης+» είναι η βάση για όσα χωρά',
  P.priceForProperties('owner', PLANS.owner.propertyCap, 'monthly') === PLANS.owner.priceMonthly
  && P.priceForProperties('owner', PLANS.owner.propertyCap, 'annual') === PLANS.owner.priceAnnual);
ok('κλειστός: πάνω από το όριο, καμία τιμή', P.priceForProperties('owner', PLANS.owner.propertyCap + 1, 'monthly') === null);
ok('κλειστός: ο «Επαγγελματίας+» μένει στη βάση του',
  P.priceForProperties('office', PLANS.office.includedProperties * 2, 'monthly') === PLANS.office.priceMonthly);
ok('ο μηχανισμός μένει: με χρέωση ανά ακίνητο το δεύτερο κοστίζει',
  P.priceForProperties('owner', 2, 'monthly', true) === Math.round((PLANS.owner.priceMonthly + PLANS.owner.extraPropertyMonthly) * 100) / 100);

// ── Η αρχική: «Πόσο κοστίζει;» ─────────────────────────────────────────────
{
  const el = FAQ.find(f => f.q === FAQ_PRICE_Q)?.a ?? '';
  noExtra('FAQ (el)', el, extrasEl);
  ok('FAQ (el): λέει το όριο του «Ιδιοκτήτης+»', el.includes(`έως ${PLANS.owner.propertyCap}`));
  ok('FAQ (el): λέει τη βάση του «Ιδιοκτήτης+»', el.includes(fmtFor('el').fe(PLANS.owner.priceMonthly)));
  const en = faqEn().find(f => f.q === FAQ_PRICE_Q_EN)?.a ?? '';
  noExtra('FAQ (en)', en, extrasEn);
  ok('FAQ (en): λέει το όριο', en.includes(`up to ${PLANS.owner.propertyCap}`));
}

// ── Όροι χρήσης ────────────────────────────────────────────────────────────
{
  const el = text(renderToStaticMarkup(createElement(TermsPage)));
  ok('Όροι (el): χωρίς «για κάθε επιπλέον»', !/για κάθε επιπλέον/.test(el));
  ok('Όροι (el): «Ιδιοκτήτης+» έως το όριο', el.includes(`έως ${PLANS.owner.propertyCap} ακίνητα`));
  const en = JSON.stringify(termsSectionsEn());
  ok('Όροι (en): χωρίς «each extra»', !/each extra/.test(en));
}

// ── Σελίδα πακέτων και /en/pricing ─────────────────────────────────────────
{
  const PLAN_WORDS = Object.fromEntries(PLAN_ORDER.map(id => [id, { name: PLANS[id].name, tagline: PLANS[id].tagline, features: PLANS[id].features }])) as Record<PlanId, { name: string; tagline: string; features: string[] }>;
  // Η γραμμή όπως τη στήνει η σελίδα, με κλειστό ΚΑΙ με ανοιχτό ταμείο: όσο ο
  // διακόπτης είναι κλειστός, το «μόνο η βασική τιμή» δεν λέγεται σε κανένα από τα δύο.
  const notLive = billingWords({} as NodeJS.ProcessEnv);
  ok('γραμμή τιμών: κλειστό ταμείο → η ειδοποίηση του τιμοκαταλόγου', pricing.chargeNoteFor(notLive, BASE_ONLY_CHARGE) === notLive.pricingNotice?.title);
  ok('γραμμή τιμών: ανοιχτό ταμείο, κλειστός διακόπτης → τίποτα', pricing.chargeNoteFor({ ...notLive, live: true }, BASE_ONLY_CHARGE) === (pricing.PER_PROPERTY_BILLING_LIVE ? BASE_ONLY_CHARGE : null));
  const props = { annualPill: '2', chargeNote: pricing.chargeNoteFor(notLive, BASE_ONLY_CHARGE), noaOwner: 1, freeDesc: PRICING_FREE_DESC, copy: PLAN_WORDS };
  const el = text(renderToStaticMarkup(createElement(PropertyPricing, props)));
  noExtra('/paketa', el, extrasEl);
  ok('/paketa: χωρίς τον κανόνα ανά ακίνητο', !el.includes('Κάθε ακίνητο πάνω από'));
  ok('/paketa: χωρίς «μόνο η βασική τιμή» όσο ο διακόπτης είναι κλειστός', !el.includes(BASE_ONLY_CHARGE));
  ok('/paketa: «Ιδιοκτήτης+» έως το όριο', el.includes(`έως ${PLANS.owner.propertyCap} ακίνητα`));
  const en = text(renderToStaticMarkup(createElement(PropertyPricing, { ...props, locale: 'en' as const })));
  noExtra('/en/pricing', en, extrasEn);
  ok('/en/pricing: χωρίς κανόνα ανά ακίνητο', !en.includes('Each property above'));
}

// ── Σύγκριση πακέτων στις Ρυθμίσεις ────────────────────────────────────────
{
  const el = text(renderToStaticMarkup(createElement(PlanComparison, { profileType: 'individual', currentPlan: 'free' })));
  ok('Ρυθμίσεις: χωρίς «ανά επιπλέον ακίνητο»', !el.includes('ανά επιπλέον ακίνητο'));
  ok('Ρυθμίσεις: «Ιδιοκτήτης+» έως το όριο', el.includes(`Έως ${PLANS.owner.propertyCap} ακίνητα`));
}

// ── Η Νόα ──────────────────────────────────────────────────────────────────
{
  const all = [STABLE_KNOWLEDGE, ...Object.values(KNOWLEDGE_PACKS)].join('\n');
  ok('Νόα: δεν λέει χρέωση για κάθε επιπλέον ακίνητο', !/για κάθε επιπλέον|ανά επιπλέον ακίνητο|δική του χρέωση/.test(all));
}

console.log(failed ? `✗ perPropertyPrice: ${failed} απέτυχαν από ${passed + failed}` : `✓ perPropertyPrice: ${passed} έλεγχοι πέρασαν`);
if (failed) process.exit(1);
