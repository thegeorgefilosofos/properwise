// npx tsx app/perPropertyPriceLive.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΜΕ ΑΝΟΙΧΤΟ ΔΙΑΚΟΠΤΗ, ΚΑΘΕ ΤΙΜΗ ΕΙΝΑΙ ΤΟ ΣΥΝΟΛΟ ΓΙΑ ΤΑ ΑΚΙΝΗΤΑ ΣΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Το δίδυμο του app/perPropertyPrice.test.ts (κλειστός διακόπτης). Η απόφαση
// της 14/12/2026 έμεινε η ίδια: καμία τιμή στη σελίδα που δεν χρεώνεται. Με
// το `CREEM_USAGE_LIVE` η χρέωση ανά επιπλέον ακίνητο ΧΡΕΩΝΕΤΑΙ (το γεγονός
// `properties_snapshot` φτάνει στον μετρητή του εμπόρου), άρα λέγεται: με το
// σύνολο για το πλήθος ακινήτων, με τον κανόνα και με το πότε χρεώνεται.
//
// Ο διακόπτης διαβάζεται όταν φορτώνει το άρθρωμα, οπότε η μεταβλητή μπαίνει
// ΠΡΙΝ από κάθε εισαγωγή (δυναμικές εισαγωγές πιο κάτω).
// ═══════════════════════════════════════════════════════════════════════════
process.env.CREEM_USAGE_LIVE = '1';

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.error('  ✗ ' + name); } };
const text = (html: string) => html.replace(/­/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ');
const flat = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

async function main() {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { PLANS, PLAN_ORDER } = await import('@/lib/billing/plans');
  const { PLAN_FEATURES } = await import('@/lib/billing/planFeatures');
  const pricing = await import('@/lib/billing/pricing');
  const { fmtFor } = await import('@/lib/core/format');
  const { roundHalfUp } = await import('@/lib/core/money');
  const { billingWords, PER_PROPERTY_CHARGE } = await import('@/lib/legal/billingWords');
  const { default: PropertyPricing } = await import('@/components/PropertyPricing');
  const { default: PlanComparison } = await import('./dashboard/components/PlanComparison');
  const { default: TermsPage } = await import('./terms/page');
  const { termsSectionsEn } = await import('@/lib/i18n/en/legal/terms');
  const { PRICING_FREE_DESC } = await import('./landingContent');
  const fe = (n: number) => flat(fmtFor('el').fe(n));

  // ── Ο διακόπτης και τα ποσά ──────────────────────────────────────────────
  ok('η μεταβλητή ανοίγει τον διακόπτη', pricing.PER_PROPERTY_BILLING_LIVE === true);
  const o = PLANS.owner, a = PLANS.agency, f = PLANS.office;
  const ownerFour = roundHalfUp(o.priceMonthly + 3 * o.extraPropertyMonthly, 2);
  ok('«Ιδιοκτήτης+» με 4 ακίνητα: βάση + 3 × επιπλέον τον μήνα', pricing.priceForProperties('owner', 4, 'monthly') === ownerFour);
  ok('το παράδειγμα της απόφασης: 4,99 + 3 × 2,50 = 12,49', ownerFour === 12.49);
  ok('ετήσια: 10 × το μηνιαίο σύνολο', pricing.priceForProperties('owner', 4, 'annual') === roundHalfUp(ownerFour * pricing.ANNUAL_PAID_MONTHS, 2));
  ok('ένα ακίνητο: η βάση', pricing.priceForProperties('owner', 1, 'monthly') === o.priceMonthly && pricing.priceForProperties('owner', 1, 'annual') === o.priceAnnual);
  ok('«Επαγγελματίας» με 12: βάση + 2 × επιπλέον',
    pricing.priceForProperties('agency', 12, 'monthly') === roundHalfUp(a.priceMonthly + (12 - a.includedProperties) * a.extraPropertyMonthly, 2));
  ok('«Επαγγελματίας+» με 51: βάση + 1 × επιπλέον',
    pricing.priceForProperties('office', 51, 'monthly') === roundHalfUp(f.priceMonthly + f.extraPropertyMonthly, 2));
  ok('πάνω από το όριο: καμία τιμή', pricing.priceForProperties('owner', o.propertyCap + 1, 'monthly') === null);

  // ── Ο μήνας που δείχνουν οι οθόνες ───────────────────────────────────────
  {
    const m = pricing.shownPrice('owner', 'monthly', 4);
    ok('οθόνη, μηνιαία, 4 ακίνητα: 12,49 τον μήνα', m?.perMonth === 12.49 && m.annual === null && m.count === 4);
    const y = pricing.shownPrice('owner', 'annual', 4);
    const yTotal = roundHalfUp(ownerFour * pricing.ANNUAL_PAID_MONTHS, 2);
    ok('οθόνη, ετήσια, 4 ακίνητα: το ετήσιο σύνολο και ο μήνας του', y?.annual === yTotal && y.perMonth === roundHalfUp(yTotal / 12, 2));
    ok('οθόνη χωρίς πλήθος: η βάση', pricing.shownPrice('owner', 'monthly', null)?.perMonth === o.priceMonthly);
    ok('οθόνη με 0 ακίνητα: η βάση (το πακέτο περιλαμβάνει ήδη τα πρώτα)', pricing.shownPrice('owner', 'monthly', 0)?.perMonth === o.priceMonthly);
    ok('οθόνη πάνω από το όριο: καμία τιμή', pricing.shownPrice('owner', 'monthly', o.propertyCap + 1) === null);
  }

  // ── Η γραμμή «τι χρεώνεται» ───────────────────────────────────────────────
  const notLive = billingWords({} as NodeJS.ProcessEnv);
  const live = { ...notLive, live: true };
  ok('ανοιχτό ταμείο: η γραμμή λέει πότε χρεώνονται τα επιπλέον', pricing.chargeNoteFor(live, PER_PROPERTY_CHARGE) === PER_PROPERTY_CHARGE);
  ok('κλειστό ταμείο: η ειδοποίηση του τιμοκαταλόγου', pricing.chargeNoteFor(notLive, PER_PROPERTY_CHARGE) === notLive.pricingNotice?.title);
  ok('η γραμμή λέει «στην ανανέωση» και «περισσότερα» (μέγιστο της περιόδου)', /ανανέωση/.test(PER_PROPERTY_CHARGE) && /περισσότερα/.test(PER_PROPERTY_CHARGE));
  ok('η γραμμή δεν λέει πια «μόνο η βασική τιμή»', !/μόνο η βασική τιμή/.test(PER_PROPERTY_CHARGE));

  // ── /paketa: κάρτες, κανόνας, υπολογιστής ────────────────────────────────
  {
    const copy = Object.fromEntries(PLAN_ORDER.map(id => [id, { name: PLANS[id].name, tagline: PLANS[id].tagline, features: PLAN_FEATURES[id] }])) as never;
    const el = text(renderToStaticMarkup(createElement(PropertyPricing, { annualPill: '2', chargeNote: PER_PROPERTY_CHARGE, noaOwner: 1, freeDesc: PRICING_FREE_DESC, copy })));
    ok('/paketa: ο κανόνας ανά ακίνητο', el.includes('Κάθε ακίνητο πάνω από'));
    for (const id of ['owner', 'agency', 'office'] as const) ok(`/paketa: το ποσό ανά επιπλέον του «${PLANS[id].name}»`, el.includes(fe(PLANS[id].extraPropertyMonthly)));
    // Ο υπολογιστής ανοίγει με 3 ακίνητα στην ετήσια.
    ok('/paketa: ο υπολογιστής λέει το σύνολο για 3 ακίνητα', el.includes(fe(pricing.priceForProperties('owner', 3, 'annual')!)));
    ok('/paketa: η γραμμή χρέωσης κάτω από τον υπολογιστή', el.includes(PER_PROPERTY_CHARGE));
  }

  // ── Πακέτα στην εφαρμογή: το σύνολο για τα ακίνητα του χρήστη ────────────
  {
    const el = text(renderToStaticMarkup(createElement(PlanComparison, { profileType: 'individual', currentPlan: 'free', propertyCount: 4 })));
    const y = pricing.shownPrice('owner', 'annual', 4)!;
    ok('Πακέτα: ο μήνας του ετήσιου συνόλου για 4 ακίνητα', el.includes(fe(y.perMonth)));
    ok('Πακέτα: το ετήσιο σύνολο για 4 ακίνητα', el.includes(fe(y.annual!)));
    ok('Πακέτα: λέει για πόσα ακίνητα', el.includes('για 4 ακίνητα'));
    ok('Πακέτα: η χρέωση ανά επιπλέον', el.includes('ανά επιπλέον ακίνητο'));
    const one = text(renderToStaticMarkup(createElement(PlanComparison, { profileType: 'individual', currentPlan: 'free', propertyCount: 1 })));
    ok('Πακέτα με 1 ακίνητο: η βασική τιμή', one.includes(fe(pricing.shownPrice('owner', 'annual', 1)!.perMonth)));
    const over = text(renderToStaticMarkup(createElement(PlanComparison, { profileType: 'individual', currentPlan: 'free', propertyCount: o.propertyCap + 2 })));
    ok('Πακέτα πάνω από το όριο: λέει το όριο, όχι τιμή που δεν ισχύει', over.includes(`Έως ${o.propertyCap} ακίνητα`));
  }

  // ── Όροι χρήσης: ο κανόνας και το πότε ───────────────────────────────────
  {
    const el = text(renderToStaticMarkup(createElement(TermsPage)));
    ok('Όροι (el): «για κάθε επιπλέον»', /για κάθε επιπλέον/.test(el));
    ok('Όροι (el): πότε χρεώνονται τα επιπλέον', el.includes(flat(PER_PROPERTY_CHARGE).replace(/\s+/g, ' ')));
    const en = JSON.stringify(termsSectionsEn());
    ok('Όροι (en): «each extra»', /each extra/.test(en));
  }

  console.log(failed ? `✗ perPropertyPriceLive: ${failed} απέτυχαν από ${passed + failed}` : `✓ perPropertyPriceLive: ${passed} έλεγχοι πέρασαν`);
  if (failed) process.exit(1);
}
void main();

// Άρθρωμα, όχι σενάριο: τα ονόματα πιο πάνω μένουν σε αυτό το αρχείο.
export {};
