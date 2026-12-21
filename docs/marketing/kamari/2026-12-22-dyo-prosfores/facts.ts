// Οι αριθμοί του «Δύο προσφορές», από τον κώδικα και μόνο.
//   npx tsx docs/marketing/kamari/2026-12-22-dyo-prosfores/facts.ts  → work/facts.json
// Είσοδοι επίδειξης (ποσό, διάρκεια, δύο επιτόκια)· όλα τα άλλα από το mortgagePlan() (lib/tools/stegastiko.ts) και
// τους κανόνες προσκλήσεων (lib/referral/referral.ts). Το capture.mjs ελέγχει ότι η οθόνη της εφαρμογής γράφει τα ίδια.
import { writeFileSync, mkdirSync } from 'node:fs';
import { mortgagePlan } from '../../../../lib/tools/stegastiko';
import { fe, fn } from '../../../../lib/core/format';
// Η τιμή του δωρεάν πακέτου μόνο από τη μία πηγή των λόγων χρέωσης (lib/legal/billingWords.ts).
import { freePlanPrice } from '../../../../lib/legal/billingWords';
import { PLANS } from '../../../../lib/billing/plans';
import { REFERRER_SLOT_MONTHS, ACTIVATION_MIN_PROPERTIES, ACTIVATION_MIN_DOCUMENTS } from '../../../../lib/referral/referral';

const AMOUNT = 150000, YEARS = 25, A = 3.1, B = 3.45;
const pa = mortgagePlan(AMOUNT, A, YEARS), pb = mortgagePlan(AMOUNT, B, YEARS);
const r2 = (x: number) => Math.round(x * 100) / 100;
const rate = (x: number) => `${fn(x, 2)}%`;
const facts = {
  amount: fe(AMOUNT), amountField: fn(AMOUNT, 2), years: YEARS,
  rateA: rate(A), rateB: rate(B), rateAField: fn(A, 2), rateBField: fn(B, 2),
  gap: fn(r2(B - A), 2),
  monthlyA: fe(pa.monthly), monthlyB: fe(pb.monthly), monthlyDiff: fe(r2(pb.monthly) - r2(pa.monthly)),
  interestA: fe(pa.totalInterest), interestB: fe(pb.totalInterest), interestDiff: fe(r2(pb.totalInterest) - r2(pa.totalInterest)),
  interestAN: r2(pa.totalInterest), interestBN: r2(pb.totalInterest), interestDiffN: r2(r2(pb.totalInterest) - r2(pa.totalInterest)),
  // Το πακέτο χωρίς συνδρομή: όνομα και δύο λέξεις της αρχικής· null αν αποκτήσει τιμή (τότε η σκηνή κόβεται).
  freePlan: PLANS.free.name, freePrice: freePlanPrice('el'),
  referral: { months: REFERRER_SLOT_MONTHS, props: ACTIVATION_MIN_PROPERTIES, docs: ACTIVATION_MIN_DOCUMENTS },
};
if (REFERRER_SLOT_MONTHS !== 1 || ACTIVATION_MIN_PROPERTIES !== 1 || ACTIVATION_MIN_DOCUMENTS !== 1)
  throw new Error('Οι κανόνες προσκλήσεων άλλαξαν: το κείμενο της σκηνής 6 πρέπει να ξαναγραφτεί.');
mkdirSync(new URL('./work', import.meta.url), { recursive: true });
writeFileSync(new URL('./work/facts.json', import.meta.url), JSON.stringify(facts, null, 1));
console.log(JSON.stringify(facts, null, 1));
