// npx tsx lib/referral/rewardTier.test.ts
//
// ΟΙ ΜΗΝΕΣ ΤΟΥ ΠΡΟΓΡΑΜΜΑΤΟΣ ΠΡΟΣΚΛΗΣΗΣ ΕΙΝΑΙ ΜΗΝΕΣ «ΙΔΙΟΚΤΗΤΗΣ+» (`owner`).
// Απόφαση ιδιοκτήτη 14/12/2026: το `free` («Ιδιοκτήτης») είναι δωρεάν από τις
// 25.09.2026, άρα «ένας μήνας Ιδιοκτήτη» δεν έχει αξία. Τρία πράγματα πρέπει να
// λένε το ίδιο: η μηχανή (lib/referral/referral.ts), η βάση (η τελευταία
// μετάβαση που ορίζει κάθε συνάρτηση) και κάθε κείμενο προς τον χρήστη, που
// διαβάζει το όνομα του πακέτου από τη βαθμίδα της ανταμοιβής και όχι από το χέρι.
import { readFileSync, readdirSync } from 'node:fs';
import {
  individualReferrerReward, INDIV_VOLUME_TIER, INDIV_PRO_BONUS_MONTHS, INDIV_VOLUME_BONUS_MONTHS,
} from './referral';
import { PLANS, PLAN_ORDER } from '@/lib/billing/plans';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import { KNOWLEDGE_PACKS } from '@/app/dashboard/components/assistantPersona';
import { termsSectionsEn } from '@/lib/i18n/en/legal/terms';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const PRO_OUTCOME_TIER = individualReferrerReward(false, 'agency').tier;

// ── 1. Η μηχανή ────────────────────────────────────────────────────────────
// Η τιμή είναι γραμμένη εδώ κυριολεκτικά: είναι η απόφαση της 14/12/2026, όχι
// υπολογισμός της ίδιας συνάρτησης που ελέγχεται.
ok(PRO_OUTCOME_TIER === 'owner', `ο νέος γίνεται Επαγγελματίας: μήνας «${PRO_OUTCOME_TIER}», όχι «owner»`);
ok(INDIV_VOLUME_TIER === 'owner', `στόχος όγκου: μήνας «${INDIV_VOLUME_TIER}», όχι «owner»`);
ok(PLAN_ORDER.indexOf(PRO_OUTCOME_TIER) > PLAN_ORDER.indexOf('free')
  && PLAN_ORDER.indexOf(INDIV_VOLUME_TIER) > PLAN_ORDER.indexOf('free'),
  'καμία ανταμοιβή σε μήνες δεν δίνει το δωρεάν πακέτο');

// ── 2. Η βάση: η τελευταία μετάβαση που ορίζει κάθε συνάρτηση ────────────────
{
  const dir = new URL('../../supabase/migrations/', import.meta.url);
  const files = readdirSync(dir).filter(n => n.endsWith('.sql')).sort().reverse();
  const latest = (head: string) => {
    for (const n of files) {
      const sql = readFileSync(new URL(n, dir), 'utf8');
      const from = sql.indexOf(head);
      if (from >= 0) return sql.slice(from, sql.indexOf('$$;', from) >= 0 ? sql.indexOf('$$;', from) : undefined);
    }
    return '';
  };

  // Η ανταμοιβή «ο νέος έγινε επαγγελματίας» (per_referral_pro).
  const reconcile = latest('create or replace function public.reconcile_referral_rewards');
  const pro = /'months',\s*(\d+),\s*'(\w+)',\s*'per_referral_pro'/.exec(reconcile);
  ok(!!pro, 'η βάση γράφει την ανταμοιβή per_referral_pro');
  ok(pro?.[2] === PRO_OUTCOME_TIER, `per_referral_pro: η βάση γράφει «${pro?.[2]}», η μηχανή «${PRO_OUTCOME_TIER}»`);
  ok(Number(pro?.[1]) === INDIV_PRO_BONUS_MONTHS, `per_referral_pro: η βάση δίνει ${pro?.[1]} μήνες, η μηχανή ${INDIV_PRO_BONUS_MONTHS}`);

  // ΠΟΤΕ ΔΙΝΕΤΑΙ (απόφαση ιδιοκτήτη 14/12/2026). Η καρτέλα και οι Όροι λένε «αν
  // γίνει συνδρομητής «Επαγγελματίας»». Η βάση έκρινε από το `profile_type`,
  // δηλαδή από έναν διακόπτη των Ρυθμίσεων χωρίς πληρωμή. Το σκέλος του
  // per_referral_pro πρέπει να ρωτά το ΠΛΗΡΩΜΕΝΟ πακέτο, όπως ο στόχος
  // συνδρομητών (`is_paying_plan`) και την κατάταξή του από το `agency` και πάνω.
  const proLeg = reconcile.slice(reconcile.lastIndexOf('insert into referral_rewards'));
  ok(proLeg.includes("'per_referral_pro'"), 'per_referral_pro: βρέθηκε το σκέλος της ανταμοιβής');
  ok(!/profile_type/.test(proLeg), 'per_referral_pro: η συνθήκη δεν κρίνεται από το profile_type');
  ok(/is_paying_plan\(bp\.plan\)/.test(proLeg), 'per_referral_pro: δίνεται μόνο σε πληρωμένο πακέτο (is_paying_plan)');
  const minPlan = /plan_rank\(bp\.plan\)\s*>=\s*(?:public\.)?plan_rank\('(\w+)'\)/.exec(proLeg)?.[1];
  ok(minPlan === 'agency', `per_referral_pro: ελάχιστο πακέτο «${minPlan}», όχι «agency» (το outcome της μηχανής)`);

  // Ο στόχος όγκου (indiv_volume): ίδιο μοτίβο με το referral.test.ts.
  const claim = latest('create or replace function public.claim_referral_bonus');
  const vol = /p_kind = 'indiv_volume'\s*then[^;]*;\s*v_months := (\d+);\s*v_tier := '(\w+)'/.exec(claim);
  ok(vol?.[2] === INDIV_VOLUME_TIER, `indiv_volume: η βάση γράφει «${vol?.[2]}», η μηχανή «${INDIV_VOLUME_TIER}»`);
  ok(Number(vol?.[1]) === INDIV_VOLUME_BONUS_MONTHS, `indiv_volume: η βάση δίνει ${vol?.[1]} μήνες, η μηχανή ${INDIV_VOLUME_BONUS_MONTHS}`);

  // Η εφαρμογή στο billing_profiles: ανταμοιβή χωρίς βαθμίδα πέφτει σε `owner`,
  // ποτέ σε πακέτο rank 0.
  const sync = latest('create or replace function public.sync_comp_from_referrals');
  const fallbacks = [...sync.matchAll(/coalesce\([^;]*?,\s*'(\w+)'\)\s*(?:as tier|;)/g)].map(m => m[1]);
  ok(fallbacks.length >= 2 && fallbacks.every(t => t === 'owner'),
    `sync_comp_from_referrals: η βαθμίδα χωρίς τιμή πέφτει σε «${fallbacks.join(', ')}», όχι «owner»`);
}

// ── 3. Τα κείμενα λένε το πακέτο της ΒΑΘΜΙΔΑΣ ────────────────────────────────
// Αν αλλάξει η βαθμίδα, το κείμενο ακολουθεί· αν το κείμενο γράφει όνομα με το
// χέρι, αυτή η ενότητα κοκκινίζει τη μέρα που η βαθμίδα αλλάζει.
{
  const pack = KNOWLEDGE_PACKS.referral;
  const persPro = /γίνει ΕΠΑΓΓΕΛΜΑΤΙΑΣ: εσύ [^«]*«([^»]+)»/.exec(pack)?.[1];
  const persVol = /ΟΓΚΟΣ: [^«]*«([^»]+)»/.exec(pack)?.[1];
  ok(persPro === PLANS[PRO_OUTCOME_TIER].name, `Νόα: ο νέος Επαγγελματίας δίνει «${persPro}», η βαθμίδα «${PLANS[PRO_OUTCOME_TIER].name}»`);
  ok(persVol === PLANS[INDIV_VOLUME_TIER].name, `Νόα: ο στόχος όγκου δίνει «${persVol}», η βαθμίδα «${PLANS[INDIV_VOLUME_TIER].name}»`);

  const terms = termsSectionsEn().flatMap(s => [...(s.p ?? []), ...(s.list ?? [])]).filter(x => typeof x === 'string') as string[];
  const invite = terms.find(t => t.startsWith('The Service offers an invitation program')) ?? '';
  const targets = terms.find(t => t.startsWith('Monthly targets.')) ?? '';
  const enPro = /you earn instead [^“]*“([^”]+)”/.exec(invite)?.[1];
  const enVol = /you earn an extra [^“]*“([^”]+)”/.exec(targets)?.[1];
  ok(enPro === PLAN_COPY_EN[PRO_OUTCOME_TIER].name, `Όροι (en): ο νέος Επαγγελματίας δίνει “${enPro}”, η βαθμίδα “${PLAN_COPY_EN[PRO_OUTCOME_TIER].name}”`);
  ok(enVol === PLAN_COPY_EN[INDIV_VOLUME_TIER].name, `Όροι (en): ο στόχος όγκου δίνει “${enVol}”, η βαθμίδα “${PLAN_COPY_EN[INDIV_VOLUME_TIER].name}”`);
}

console.log(`\nreferral/rewardTier — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
