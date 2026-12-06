// npx tsx lib/erevna/trial.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΔΟΚΙΜΗ ΤΗΣ ΕΡΕΥΝΑΣ ΚΡΑΤΑ ΟΣΟ ΥΠΟΣΧΕΤΑΙ Η ΣΕΛΙΔΑ
// ─────────────────────────────────────────────────────────────────────────
// Ο λογαριασμός που άνοιξε από τον σύνδεσμο της έρευνας έχει στο app_metadata
// `trial: 'erevna'` (το γράφει η σκανδάλη της βάσης, όχι ο χρήστης). Η
// `trialState` πρέπει να του δίνει SURVEY_TRIAL_DAYS και σε όλους τους άλλους
// TRIAL_DAYS. Οι αναμενόμενες ημέρες είναι γραμμένες ανεξάρτητα: 45 ημέρες μετά
// την εγγραφή ο λογαριασμός της έρευνας έχει ακόμη 15, ο συνηθισμένος καμία.
// ═══════════════════════════════════════════════════════════════════════════
import { trialState, trialDaysFor, effectivePlan } from '../billing/entitlements';
import { TRIAL_DAYS, SURVEY_TRIAL_DAYS, TRIAL_SOURCE_SURVEY } from '../billing/plans';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const NOW = Date.parse('2026-12-06T10:00:00Z');
const daysAgo = (d: number) => new Date(NOW - d * 86400000).toISOString();

// Οι σταθερές όπως τις υποσχέθηκε ο ιδιοκτήτης: δύο μήνες αντί για έναν.
ok(SURVEY_TRIAL_DAYS === 60, `SURVEY_TRIAL_DAYS = 60 (είναι ${SURVEY_TRIAL_DAYS})`);
ok(TRIAL_DAYS === 30, `TRIAL_DAYS μένει 30 (είναι ${TRIAL_DAYS})`);
ok(TRIAL_SOURCE_SURVEY === 'erevna', 'η πηγή της δοκιμής λέγεται erevna, όπως τη γράφει η βάση');

ok(trialDaysFor(TRIAL_SOURCE_SURVEY) === 60, 'trialDaysFor(erevna) = 60');
ok(trialDaysFor(null) === 30, 'trialDaysFor(χωρίς πηγή) = 30');
ok(trialDaysFor('') === 30, 'trialDaysFor(κενό) = 30');
ok(trialDaysFor('referral') === 30, 'άγνωστη πηγή δεν δίνει τίποτα παραπάνω');
ok(trialDaysFor({ trial: 'erevna' } as unknown as string) === 30, 'μη κείμενο δεν δίνει τίποτα παραπάνω');

// Ημέρα 45: η έρευνα κρατά, η συνηθισμένη έληξε.
const survey45 = trialState({ createdAt: daysAgo(45), trialSource: TRIAL_SOURCE_SURVEY, now: NOW });
ok(survey45.active, 'έρευνα, ημέρα 45: η δοκιμή είναι ενεργή');
ok(survey45.daysLeft === 15, `έρευνα, ημέρα 45: μένουν 15 ημέρες (μένουν ${survey45.daysLeft})`);
ok(survey45.endsAt === '2026-12-21T10:00:00.000Z', `έρευνα: λήγει 60 ημέρες μετά την εγγραφή (${survey45.endsAt})`);

const plain45 = trialState({ createdAt: daysAgo(45), now: NOW });
ok(!plain45.active, 'χωρίς έρευνα, ημέρα 45: η δοκιμή έληξε');

// Το πακέτο που ανοίγει η δοκιμή στην ημέρα 45.
ok(effectivePlan({ plan: 'free', createdAt: daysAgo(45), trialSource: TRIAL_SOURCE_SURVEY, now: NOW }) === 'owner', 'έρευνα, ημέρα 45: «Ιδιοκτήτης+»');
ok(effectivePlan({ plan: 'free', createdAt: daysAgo(45), now: NOW }) === 'free', 'χωρίς έρευνα, ημέρα 45: χωρίς συνδρομή');

// Ημέρα 61: και η έρευνα έληξε.
const survey61 = trialState({ createdAt: daysAgo(61), trialSource: TRIAL_SOURCE_SURVEY, now: NOW });
ok(!survey61.active && survey61.daysLeft === 0, 'έρευνα, ημέρα 61: η δοκιμή έληξε');

// Η δοκιμή του εμπόρου σβήνει και αυτήν, όπως κάθε τοπική δοκιμή.
ok(!trialState({ createdAt: daysAgo(5), trialSource: TRIAL_SOURCE_SURVEY, trialUsedAt: daysAgo(1), now: NOW }).active,
  'έρευνα με σφραγισμένο trial_used_at: καμία τοπική δοκιμή');

console.log(`\nerevna/trial — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
