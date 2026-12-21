// npx tsx lib/billing/firmReward.test.ts
//
// ΔΩΡΕΑΝ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ (απόφαση ιδιοκτήτη 21/12/2026). Δύο πλευρές λένε το
// ίδιο πράγμα και πρέπει να συμφωνούν:
//   · η βάση (`user_plan_rank`, `private.firm_reward_clients()`,
//     `private.firm_active_client_days()`, η `send_quota_rule`)·
//   · ο κώδικας της οθόνης (`effectivePlan`, `FIRM_REWARD_CLIENTS`,
//     `FIRM_ACTIVE_CLIENT_DAYS`, `INVITE_LIMITS.freeFirmPerDay`).
// Η συμπεριφορά στη βάση ελέγχεται στο scripts/db/firm-free-probe.sql.
import { readFileSync, readdirSync } from 'node:fs';
import { FIRM_REWARD_CLIENTS, FIRM_ACTIVE_CLIENT_DAYS, firmRewardState, readFirmReward } from './firmReward';
import { effectivePlan, FIRM_REWARD_PLAN, PROFESSIONAL_MIN_PLAN } from './entitlements';
import { INVITE_LIMITS } from './inviteLimits';

let pass = 0, fail = 0;
function eq(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++; else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`); }
}

const DIR = 'supabase/migrations';
const files = readdirSync(DIR).filter(f => f.endsWith('.sql')).sort();
/** Η τελευταία γραφή μιας συνάρτησης, ως το κλείσιμο του dollar-quote. */
function latest(head: string): string {
  let body = '';
  for (const f of files) {
    const sql = readFileSync(`${DIR}/${f}`, 'utf8');
    let at = sql.indexOf(head);
    while (at >= 0) {
      const end = sql.indexOf('$$;', at);
      body = sql.slice(at, end < 0 ? sql.length : end);
      at = sql.indexOf(head, at + head.length);
    }
  }
  return body;
}

// ── ΤΑ ΝΟΥΜΕΡΑ ΕΙΝΑΙ ΤΑ ΙΔΙΑ ΣΤΙΣ ΔΥΟ ΠΛΕΥΡΕΣ ───────────────────────────────
eq('ο στόχος της ανταμοιβής: το παράδειγμα του ιδιοκτήτη', FIRM_REWARD_CLIENTS, 10);
eq('η ανταμοιβή: το πακέτο του επαγγελματία', FIRM_REWARD_PLAN, PROFESSIONAL_MIN_PLAN);
{
  const n = /select\s+(\d+)\s*;/.exec(latest('create or replace function private.firm_reward_clients('))?.[1];
  eq('στόχος: ίδιος με τη βάση', Number(n), FIRM_REWARD_CLIENTS);
  const d = /select\s+(\d+)\s*;/.exec(latest('create or replace function private.firm_active_client_days('))?.[1];
  eq('ενεργός πελάτης: ίδιες ημέρες με τη βάση', Number(d), FIRM_ACTIVE_CLIENT_DAYS);
}
{
  const rule = latest('create or replace function public.send_quota_rule(');
  eq('όριο γραφείου: ίδιο με τη βάση',
    Number(/\('accountant_invite_firm_day',\s*(\d+),/.exec(rule)?.[1]), INVITE_LIMITS.freeFirmPerDay);
  eq('όριο γραφείου: όχι πάνω από της δοκιμής', INVITE_LIMITS.freeFirmPerDay <= INVITE_LIMITS.trialPerDay, true);
}
{
  const rank = latest('create or replace function public.user_plan_rank(');
  eq('user_plan_rank: η ανταμοιβή του γραφείου ανεβάζει στο ίδιο πακέτο',
    /if private\.firm_reward_earned\(p_uid\) then\s*\n\s*v_rank := greatest\(v_rank, public\.plan_rank\('(\w+)'\)\);/.exec(rank)?.[1],
    FIRM_REWARD_PLAN);
  // Τα υπόλοιπα της συνάρτησης δεν χάθηκαν στην αντιγραφή.
  for (const keep of ['referral_partners', 'trial_days_for(p_uid)', 'past_due_grace_days()', 'v_hold_until']) {
    eq(`user_plan_rank: κρατά το ${keep}`, rank.includes(keep), true);
  }
}
{
  const mode = latest('create or replace function private.accountant_invite_mode(');
  eq('accountant_invite_mode: ο τρόπος «firm» υπάρχει', /return 'firm';/.test(mode), true);
  eq('accountant_invite_mode: το γραφείο κρίνεται από την private.firm_invites_free',
    /private\.firm_invites_free\(p_uid\)/.test(mode), true);
  const free = latest('create or replace function private.firm_invites_free(');
  for (const need of ['email_confirmed_at is not null', 'private.firm_terms_ok(p_uid)', 'private.mydata_afm_ok(']) {
    eq(`firm_invites_free: ζητά ${need}`, free.includes(need), true);
  }
}

// ── Η ΟΘΟΝΗ ΛΕΕΙ Ο,ΤΙ Η ΒΑΣΗ ─────────────────────────────────────────────────
eq('χωρίς ανταμοιβή: δωρεάν', effectivePlan({ plan: 'free' }), 'free');
eq('με ανταμοιβή: το πακέτο της ανταμοιβής', effectivePlan({ plan: 'free', firmReward: true }), FIRM_REWARD_PLAN);
eq('η ανταμοιβή δεν κατεβάζει ακριβότερο πακέτο', effectivePlan({ plan: 'office', firmReward: true }), 'office');
eq('πρόοδος: κάτω από τον στόχο', firmRewardState(3), { linked: 3, target: FIRM_REWARD_CLIENTS, earned: false, left: FIRM_REWARD_CLIENTS - 3 });
eq('πρόοδος: στον στόχο', firmRewardState(FIRM_REWARD_CLIENTS).earned, true);
eq('πρόοδος: πάνω από τον στόχο δεν μένει αρνητικό', firmRewardState(FIRM_REWARD_CLIENTS + 4).left, 0);
eq('πρόοδος: σκουπίδι ως μηδέν', firmRewardState(Number.NaN).linked, 0);

// ── Η ΑΠΑΝΤΗΣΗ ΤΗΣ `my_firm_reward` ─────────────────────────────────────────
eq('όχι μέλος: τίποτα', readFirmReward({ earned: false, member: false }), { member: false, earned: false, linked: null });
eq('μέλος χωρίς δεύτερο βήμα: χωρίς πλήθος', readFirmReward({ member: true, earned: true, target: 10, linked: null }), { member: true, earned: true, linked: null });
eq('μέλος με δεύτερο βήμα', readFirmReward({ member: true, earned: false, target: 10, linked: 4 }), { member: true, earned: false, linked: 4 });
eq('σκουπίδι: τίποτα', readFirmReward('x'), { member: false, earned: false, linked: null });
eq('earned μόνο ως αληθές boolean', readFirmReward({ member: true, earned: 'true', linked: 2 }).earned, false);

console.log(fail === 0 ? `✓ firmReward: ${pass} έλεγχοι πέρασαν` : `✗ firmReward: ${fail} απέτυχαν από ${pass + fail}`);
if (fail > 0) process.exit(1);
