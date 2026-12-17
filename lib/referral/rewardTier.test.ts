// npx tsx lib/referral/rewardTier.test.ts
//
// Η ΜΗΧΑΝΗ, Η ΒΑΣΗ ΚΑΙ ΤΑ ΚΕΙΜΕΝΑ ΛΕΝΕ ΤΟ ΙΔΙΟ (πρόσκληση v2, Όροι 2026-12-17.2).
// Τρία πράγματα πρέπει να συμφωνούν: η μηχανή (lib/referral/referral.ts), η
// βάση (η τελευταία μετάβαση που ορίζει κάθε συνάρτηση) και κάθε κείμενο προς
// τον χρήστη, που διαβάζει αριθμούς και ονόματα πακέτων από τη μηχανή.
//
// ΓΙΑΤΙ ΔΙΑΒΑΖΕΙ SQL. Οι αριθμοί ζουν δύο φορές: στις σταθερές και κυριολεκτικά
// μέσα στην `private.referral_settle`. Έχουν ήδη αποκλίνει (η οθόνη έλεγε έναν
// μήνα, η βάση έδινε δύο· η οθόνη έλεγε «Ιδιοκτήτης με Νόα», η βάση έδινε
// «Ιδιοκτήτης+»). Η συμπεριφορά σε πραγματική βάση ελέγχεται στο
// scripts/db/rls-probe.sql και στο scripts/db/referral-pro-probe.sql.
import { readFileSync, readdirSync } from 'node:fs';
import {
  rewardMonthTier, REFERRER_SLOT_MONTHS, REFERRAL_ACTIVE_SLOT_CAP, FRIENDS_PER_BONUS_MONTH,
  BONUS_MONTHS_PER_MILESTONE, PAID_FRIEND_MONTHS, PAID_FRIEND_HOLD_DAYS, REFERRAL_COMP_CAP_MONTHS,
  REFERRAL_COMP_WINDOW_DAYS,
} from './referral';
import { PLANS, PLAN_ORDER } from '@/lib/billing/plans';
import { PLAN_COPY_EN } from '@/lib/i18n/en/plans';
import { KNOWLEDGE_PACKS } from '@/app/dashboard/components/assistantPersona';
import { termsSectionsEn } from '@/lib/i18n/en/legal/terms';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const PLANS_TO_TRY = ['free', 'solo', 'owner', 'agency', 'office', null, 'άγνωστο'] as const;

// ── 1. Η μηχανή: κανένας μήνας δώρου στο δωρεάν πακέτο ─────────────────────
for (const plan of PLANS_TO_TRY) {
  const t = rewardMonthTier(plan);
  ok(PLAN_ORDER.indexOf(t) > PLAN_ORDER.indexOf('free'), `μήνας δώρου για «${plan}»: «${t}», όχι δωρεάν πακέτο`);
}

// ── 2. Η βάση: η τελευταία μετάβαση που ορίζει κάθε συνάρτηση ────────────────
const dir = new URL('../../supabase/migrations/', import.meta.url);
const files = readdirSync(dir).filter(n => n.endsWith('.sql')).sort().reverse();
const latest = (head: string) => {
  for (const n of files) {
    const sql = readFileSync(new URL(n, dir), 'utf8');
    const from = sql.indexOf(head);
    if (from >= 0) {
      const end = sql.indexOf('$$;', from);
      return sql.slice(from, end >= 0 ? end : undefined);
    }
  }
  return '';
};
{
  // Η βαθμίδα: ίδια αντιστοίχιση με τη rewardMonthTier.
  const tier = latest('create or replace function private.referral_month_tier');
  const toAgency = /when b\.plan = '(\w+)' then 'agency'/.exec(tier)?.[1];
  const toOffice = /when b\.plan in \(([^)]*)\) then 'office'/.exec(tier)?.[1]?.split(',').map(x => x.trim().replace(/'/g, ''));
  const fallback = /else '(\w+)'/.exec(tier)?.[1];
  ok(!!toAgency && !!toOffice && !!fallback, 'βρέθηκε η αντιστοίχιση πακέτου στη referral_month_tier');
  for (const plan of PLANS_TO_TRY) {
    const sql = plan === toAgency ? 'agency' : toOffice?.includes(plan ?? '') ? 'office' : fallback;
    ok(sql === rewardMonthTier(plan), `μήνας δώρου για «${plan}»: βάση «${sql}», μηχανή «${rewardMonthTier(plan)}»`);
  }
  ok(/private\.referral_paying\(p_uid\)/.test(tier), 'η βαθμίδα κρίνεται από ό,τι ΠΛΗΡΩΝΕΙ, όχι από το πακέτο που γράφει το προφίλ');

  // Οι αριθμοί της πίστωσης.
  const settle = latest('create or replace function private.referral_settle');
  const num = (name: string) => Number(new RegExp(`${name}\\s+int := (\\d+);`).exec(settle)?.[1]);
  ok(num('v_slot_months') === REFERRER_SLOT_MONTHS, `θέση ανά φίλο: βάση ${num('v_slot_months')} μήνες, μηχανή ${REFERRER_SLOT_MONTHS}`);
  ok(num('v_slot_cap') === REFERRAL_ACTIVE_SLOT_CAP, `ταυτόχρονες θέσεις: βάση ${num('v_slot_cap')}, μηχανή ${REFERRAL_ACTIVE_SLOT_CAP}`);
  ok(num('v_every') === FRIENDS_PER_BONUS_MONTH, `φίλοι ανά μήνα δώρου: βάση ${num('v_every')}, μηχανή ${FRIENDS_PER_BONUS_MONTH}`);
  ok(num('v_every_months') === BONUS_MONTHS_PER_MILESTONE, `μήνες ανά τριάδα: βάση ${num('v_every_months')}, μηχανή ${BONUS_MONTHS_PER_MILESTONE}`);
  ok(num('v_paid_months') === PAID_FRIEND_MONTHS, `μήνες για φίλο που πληρώνει: βάση ${num('v_paid_months')}, μηχανή ${PAID_FRIEND_MONTHS}`);
  ok(num('v_hold_days') === PAID_FRIEND_HOLD_DAYS, `ημέρες αναμονής: βάση ${num('v_hold_days')}, μηχανή ${PAID_FRIEND_HOLD_DAYS}`);
  ok(num('v_cap') === REFERRAL_COMP_CAP_MONTHS, `ταβάνι μηνών: βάση ${num('v_cap')}, μηχανή ${REFERRAL_COMP_CAP_MONTHS}`);
  ok(num('v_window_days') === REFERRAL_COMP_WINDOW_DAYS, `παράθυρο ταβανιού: βάση ${num('v_window_days')} ημέρες, μηχανή ${REFERRAL_COMP_WINDOW_DAYS}`);
  // Ο μήνας τριών φίλων και ο μήνας φίλου που πληρώνει παίρνουν τη βαθμίδα της μηχανής.
  ok((settle.match(/private\.referral_month_tier\(p_uid\)/g) ?? []).length === 2, 'και οι δύο μήνες δώρου παίρνουν τη βαθμίδα της referral_month_tier');
  // Η θέση δεν ζει πια όλη τη ζωή: μετρά όσες πιστώθηκαν τον τελευταίο μήνα.
  ok(/bonus_properties\s+= v_active/.test(settle), 'οι θέσεις που ισχύουν ξαναϋπολογίζονται από τον τελευταίο μήνα');

  // Οι πόρτες της εφαρμογής περνούν όλες από την ίδια συνάρτηση.
  for (const head of ['create or replace function public.sync_comp_from_referrals', 'create or replace function public.reconcile_referral_rewards', 'create or replace function public.claim_referral_bonus']) {
    ok(/private\.referral_settle\(/.test(latest(head)), `${head.split('.').pop()}: πιστώνει μέσω private.referral_settle`);
  }
}

// ── 3. Τα κείμενα λένε το πακέτο της ΒΑΘΜΙΔΑΣ ────────────────────────────────
{
  const pack = KNOWLEDGE_PACKS.referral;
  for (const id of ['owner', 'agency', 'office'] as const) {
    ok(pack.includes(`«${PLANS[id].name}»`), `Νόα: η γνώση της πρόσκλησης ονομάζει το «${PLANS[id].name}»`);
  }
  ok(!/ΟΓΚΟΣ:|3 νέοι μέσα στον μήνα/.test(pack), 'Νόα: ο στόχος όγκου του μήνα δεν υπάρχει πια');

  const terms = termsSectionsEn().flatMap(s => [...(s.p ?? []), ...(s.list ?? [])]).filter(x => typeof x === 'string') as string[];
  const invite = terms.find(t => t.startsWith('The gift month is on the plan above')) ?? '';
  ok(invite.includes(`“${PLAN_COPY_EN.owner.name}”`) && invite.includes(`“${PLAN_COPY_EN.agency.name}”`) && invite.includes(`“${PLAN_COPY_EN.office.name}”`),
    'Όροι (en): η πρόσκληση ονομάζει τα πακέτα του μήνα δώρου από τη μηχανή');
  ok(!terms.some(t => t.startsWith('Monthly targets.')), 'Όροι (en): ο στόχος όγκου του μήνα δεν υπάρχει πια');
}

console.log(`\nreferral/rewardTier — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
