// npx tsx lib/property/statusGuide.test.ts
//
// «Τι ισχύει για σένα»: ποια σημεία βγαίνουν σε ποια κατάσταση, ότι κάθε ποσό
// είναι το ποσό της μηχανής (όχι δεύτερη αριθμητική) και ότι κανένα σημείο δεν
// φτάνει στην οθόνη χωρίς πηγή.

import { statusGuide, GUIDE_TEXT_GR, type GuideItem } from './statusGuide';
import { PLAN_EN } from '@/lib/i18n/en/app/plan';
import { enfiaYear, ENFIA_DEFAULTS, type EnfiaFacts } from '@/lib/facts/enfia';
import { enfiaReductionPct } from '@/lib/billing/enfia';
import { regulated } from '@/lib/legal/validity';
import { VACANT_TERMS } from '@/lib/accounting/updates2026';
import { DEBT_INSTALMENTS } from '@/lib/legal/enforcement/numbers';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';
import { GUIDE_FACTS, guideFact } from './guideFacts';
import SOURCES from '@/data/accounting-sources.json';
import type { PropertyStatus } from './status';

let pass = 0, fail = 0;
function eq(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; } else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`); }
}
function ok(name: string, cond: boolean) { if (cond) { pass++; } else { fail++; console.error(`✗ ${name}`); } }

const TODAY = '2026-12-16';
// Διαμέρισμα 85 τ.μ. με αντικειμενική 96.000€: αρκεί για εκτίμηση ΕΝΦΙΑ.
const FACTS: EnfiaFacts = { objValue: 96000, sqm: 85, yearBuilt: 1998, floor: '2', propType: 'apartment', ownershipPct: 100 };
const ENFIA = { settings: ENFIA_DEFAULTS, facts: FACTS };
const ids = (xs: GuideItem[]) => xs.map(x => x.id);
const by = (xs: GuideItem[], id: string) => xs.find(x => x.id === id);

// ── Ποια σημεία, σε ποια κατάσταση ──────────────────────────────────────
{
  const v = statusGuide({ status: 'vacant', today: TODAY, enfia: ENFIA, sqm: 85, propType: 'apartment' });
  eq('κενό: τα σημεία με τη σειρά τους', ids(v), ['enfia', 'e2-vacant', 'vacant-exemption', 'enfia-insurance']);

  const d = statusGuide({ status: 'disputed', today: TODAY, disputeKind: 'unpaid_rent', enfia: ENFIA });
  eq('αμφισβητούμενο, ενοίκια: τα σημεία με τη σειρά τους', ids(d), ['uncollected-rent', 'evidence', 'enfia']);

  const du = statusGuide({ status: 'disputed', today: TODAY, enfia: ENFIA });
  ok('αμφισβητούμενο χωρίς είδος: τα ανείσπρακτα μπαίνουν (μπορεί να είναι αυτό)', ids(du).includes('uncollected-rent'));

  const di = statusGuide({ status: 'disputed', today: TODAY, disputeKind: 'inheritance', enfia: ENFIA });
  ok('κληρονομιά: ούτε ανείσπρακτα ούτε ΕΝΦΙΑ (ο υπόχρεος κρίνεται από την αποδοχή)', !ids(di).includes('uncollected-rent') && !ids(di).includes('enfia'));

  const dd = statusGuide({ status: 'disputed', today: TODAY, disputeKind: 'debt', enfia: ENFIA });
  ok('οφειλή: η ρύθμιση σε δόσεις', ids(dd).includes('debt-instalments'));

  eq('ανακαίνιση', ids(statusGuide({ status: 'renovation', today: TODAY, enfia: ENFIA })), ['enfia', 'reno-39b']);
  eq('προς πώληση', ids(statusGuide({ status: 'for_sale', today: TODAY, enfia: ENFIA })), ['enfia', 'capital-gains']);

  for (const s of ['rent_long', 'rent_short', 'own_use'] as PropertyStatus[]) {
    eq(`${s}: κανένα σημείο (έχει ήδη τις δικές του καρτέλες)`, statusGuide({ status: s, today: TODAY, enfia: ENFIA }).length, 0);
  }
  ok('3 έως 5 σημεία σε κάθε κατάσταση με οδηγό',
    [v, d, du].every(xs => xs.length >= 3 && xs.length <= 5));
}

// ── Τα ποσά είναι της μηχανής ─────────────────────────────────────────
{
  const want = enfiaYear(ENFIA_DEFAULTS, 2026, FACTS).annual;
  ok('η εκτίμηση ΕΝΦΙΑ βγαίνει θετική (αλλιώς το τεστ δεν ελέγχει τίποτα)', want > 0);
  const v = statusGuide({ status: 'vacant', today: TODAY, enfia: ENFIA, sqm: 85 });
  eq('ΕΝΦΙΑ: το ποσό του enfiaYear', by(v, 'enfia')?.amount, want);

  const declared = statusGuide({ status: 'vacant', today: TODAY, enfia: { settings: ENFIA_DEFAULTS, facts: { stored: 312.4 } } });
  eq('ΕΝΦΙΑ: το δηλωμένο ποσό της καρτέλας περνά όπως είναι', by(declared, 'enfia')?.amount, 312.4);

  const none = statusGuide({ status: 'vacant', today: TODAY, enfia: null });
  eq('ΕΝΦΙΑ χωρίς στοιχεία: χωρίς ποσό, όχι μηδέν', by(none, 'enfia')?.amount, null);

  eq('ασφαλισμένη κατοικία: το ποσοστό της μηχανής',
    by(v, 'enfia-insurance')?.vars.pct, enfiaReductionPct('insurance', 96000, 2026));
  const rich = statusGuide({ status: 'vacant', today: TODAY, enfia: { settings: ENFIA_DEFAULTS, facts: { ...FACTS, objValue: 700000 } } });
  eq('ασφαλισμένη κατοικία πάνω από το όριο αξίας: το μικρότερο ποσοστό',
    by(rich, 'enfia-insurance')?.vars.pct, enfiaReductionPct('insurance', 700000, 2026));
  const insured = statusGuide({ status: 'vacant', today: TODAY, enfia: { settings: { ...ENFIA_DEFAULTS, enfiaReductions: ['insurance'] }, facts: FACTS } });
  ok('ήδη ασφαλισμένη: δεν ξαναθυμίζεται', !by(insured, 'enfia-insurance'));
  const shop = statusGuide({ status: 'vacant', today: TODAY, propType: 'shop', enfia: ENFIA });
  ok('κατάστημα: η έκπτωση είναι για κατοικίες', !by(shop, 'enfia-insurance'));
}

// ── Η τριετής απαλλαγή, προσαρμοσμένη στα τ.μ. ───────────────────────────
{
  const small = by(statusGuide({ status: 'vacant', today: TODAY, sqm: 85 }), 'vacant-exemption');
  eq('85 τ.μ.: μέσα στο όριο', small?.vars.fits, true);
  // 150 τ.μ.: 30 πάνω από τα 120, 20 τ.μ. ανά τέκνο πέρα από το 2ο → 2 + 2 = 4 τέκνα.
  const big = by(statusGuide({ status: 'vacant', today: TODAY, sqm: 150 }), 'vacant-exemption');
  eq('150 τ.μ.: εκτός ορίου', big?.vars.fits, false);
  eq('150 τ.μ.: χρειάζονται 4 εξαρτώμενα τέκνα του ενοικιαστή', big?.vars.children, 4);
  eq('το παράθυρο κλείνει όπου λέει το μητρώο ισχύος', small?.vars.until, regulated('vacant-rental-exemption').validTo);
  eq('το όριο τ.μ. από τη σταθερά', small?.vars.maxSqm, VACANT_TERMS.maxSqm);
  const after = statusGuide({ status: 'vacant', today: '2028-01-02', sqm: 85 });
  ok('μετά τη λήξη του παραθύρου: δεν εμφανίζεται', !by(after, 'vacant-exemption'));
  const unknown = by(statusGuide({ status: 'vacant', today: TODAY }), 'vacant-exemption');
  eq('χωρίς τ.μ.: δεν κρίνει', unknown?.vars.fits, null);
}

// ── Ανείσπρακτα και οφειλές ───────────────────────────────────────────
{
  const u = by(statusGuide({ status: 'disputed', today: TODAY, disputeKind: 'unpaid_rent' }), 'uncollected-rent');
  const decl = greekPropertyTaxObligations(2027, 'owner').find(o => o.kind === 'income-decl');
  eq('η προθεσμία της δήλωσης του επόμενου έτους, από το ημερολόγιο', u?.vars.by, decl?.date);
  const early = by(statusGuide({ status: 'disputed', today: '2026-03-01', disputeKind: 'unpaid_rent' }), 'uncollected-rent');
  const decl26 = greekPropertyTaxObligations(2026, 'owner').find(o => o.kind === 'income-decl');
  eq('πριν από τη φετινή προθεσμία: η φετινή', early?.vars.by, decl26?.date);
  const d = by(statusGuide({ status: 'disputed', today: TODAY, disputeKind: 'debt' }), 'debt-instalments');
  eq('δόσεις: από τη σταθερά', d?.vars.count, DEBT_INSTALMENTS.count);
  eq('προθεσμία αίτησης: από τη σταθερά', d?.vars.applyBy, DEBT_INSTALMENTS.applyBy);
}

// ── Κάθε σημείο έχει πηγή, επόμενη ενέργεια και ημερομηνία ή σήμανση ─────
{
  const all: GuideItem[] = [];
  for (const s of ['vacant', 'renovation', 'for_sale'] as PropertyStatus[]) all.push(...statusGuide({ status: s, today: TODAY, enfia: ENFIA, sqm: 85 }));
  for (const k of ['unpaid_rent', 'inheritance', 'co_ownership', 'boundary', 'debt', 'unknown'] as const) {
    all.push(...statusGuide({ status: 'disputed', today: TODAY, disputeKind: k, enfia: ENFIA }));
  }
  ok('υπάρχουν σημεία για έλεγχο', all.length > 10);
  for (const it of all) {
    ok(`${it.id}: τίτλος και επόμενη ενέργεια`, it.title.length > 0 && it.next.length > 0);
    ok(`${it.id}: νομική πηγή`, it.source.law.length > 0);
    ok(`${it.id}: επίσημος σύνδεσμος`, /^https:\/\/(api\.et\.gr|www\.aade\.gr|www\.myaade\.gov\.gr)\//.test(it.source.href) || it.source.href === 'https://www.myaade.gov.gr');
    ok(`${it.id}: ημερομηνία ISO ή ρητή σήμανση ελέγχου`,
      (it.source.asOf !== null && /^\d{4}-\d{2}-\d{2}$/.test(it.source.asOf)) || (it.source.asOf === null && it.source.by === null));
    ok(`${it.id}: «ελέγχθηκε από άνθρωπο» μόνο με ημερομηνία`, it.source.by !== 'human' || it.source.asOf !== null);
  }
  // Η ημερομηνία είναι του μητρώου, όχι επινοημένη.
  const e = all.find(x => x.id === 'enfia');
  const ec = regulated('enfia-coefficients');
  eq('ΕΝΦΙΑ: η ημερομηνία του μητρώου ισχύος', e?.source.asOf, ec.checkedAt ?? ec.toolReadAt);
  const ve = all.find(x => x.id === 'vacant-exemption');
  eq('απαλλαγή: ανάγνωση εργαλείου, όχι ανθρώπου', [ve?.source.asOf, ve?.source.by], [regulated('vacant-rental-exemption').toolReadAt, 'tool']);
}

// ── Οι πηγές του οδηγού που δεν ζουν στο μητρώο ισχύος ───────────────────
{
  // Η ημερομηνία της ασφαλισμένης κατοικίας είναι αντίγραφο του μητρώου πηγών.
  eq('ασφαλισμένη κατοικία: ίδια ημερομηνία με το data/accounting-sources.json',
    guideFact('guide-enfia-insurance').checkedAt, SOURCES.enfia_reduction.checkedAt);
  for (const f of GUIDE_FACTS) {
    ok(`${f.id}: χωρίς ανθρώπινο έλεγχο, καμία ψεύτικη ημερομηνία ανάγνωσης`, f.checkedAt !== null || !f.toolReadAt || /^\d{4}-\d{2}-\d{2}$/.test(f.toolReadAt));
  }
}

// ── Αγγλικά: κάθε σημείο, με τα ίδια ποσά ────────────────────────────────
{
  eq('κάθε σημείο έχει αγγλικό κείμενο', [...PLAN_EN.guideIds].sort(), Object.keys(GUIDE_TEXT_GR).sort());
  const v = statusGuide({ status: 'vacant', today: TODAY, enfia: ENFIA, sqm: 85 });
  for (const it of v) {
    const en = PLAN_EN.guideItem(it);
    ok(`${it.id}: αγγλικός τίτλος διαφορετικός από τον ελληνικό`, en.title !== it.title && en.next !== it.next);
    eq(`${it.id}: ίδιο ποσό και ίδια πηγή στα αγγλικά`, [en.amount, en.source.href, en.source.asOf], [it.amount, it.source.href, it.source.asOf]);
  }
}

console.log(fail === 0 ? `✓ statusGuide: ${pass} έλεγχοι πέρασαν` : `✗ statusGuide: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);
