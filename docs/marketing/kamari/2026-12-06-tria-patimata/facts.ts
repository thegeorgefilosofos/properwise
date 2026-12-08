// Τα γεγονότα που η ταινία δεν γράφει με το χέρι, από τον κώδικα, στο work/facts.json (το διαβάζει το film.html).
//
//   npx tsx docs/marketing/kamari/2026-12-06-tria-patimata/facts.ts
//
//   trial:     η γραμμή της δοκιμής, το `trialBadge` του lib/legal/billingWords.ts («Δοκιμή ${TRIAL_DAYS} ημερών
//              χωρίς κάρτα»). Ίδια με ταμείο ανοιχτό ή κλειστό (απόφαση ιδιοκτήτη 27.09.2026).
//   trialDays: το TRIAL_DAYS του lib/billing/plans.ts, για τον έλεγχο.
//   mydataPlan: το πακέτο από το οποίο ΘΑ ανοίγει η σύνδεση myDATA (FEATURE_MIN_PLAN.mydata_sync), για τα κείμενα.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { billingWords } from '../../../../lib/legal/billingWords';
import { TRIAL_DAYS, PLANS } from '../../../../lib/billing/plans';
import { FEATURE_MIN_PLAN } from '../../../../lib/billing/entitlements';

const here = dirname(fileURLToPath(import.meta.url));
const w = billingWords({} as never);
const facts = { trial: w.trialBadge, trialDays: TRIAL_DAYS, mydataPlan: PLANS[FEATURE_MIN_PLAN.mydata_sync].name };
if (!facts.trial.includes(String(TRIAL_DAYS))) throw new Error('Η γραμμή της δοκιμής δεν έχει το TRIAL_DAYS');
mkdirSync(join(here, 'work'), { recursive: true });
writeFileSync(join(here, 'work/facts.json'), JSON.stringify(facts, null, 1));
console.log(JSON.stringify(facts));
