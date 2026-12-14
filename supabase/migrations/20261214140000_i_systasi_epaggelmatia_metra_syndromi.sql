-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΑΝΤΑΜΟΙΒΗ «Ο ΝΕΟΣ ΕΓΙΝΕ ΕΠΑΓΓΕΛΜΑΤΙΑΣ» ΜΕΤΡΑ ΣΥΝΔΡΟΜΗ, ΟΧΙ ΔΙΑΚΟΠΤΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ 14/12/2026.
--
-- Η καρτέλα «Πρόσκληση» και οι Όροι χρήσης λένε ότι ο ιδιώτης που συστήνει
-- παίρνει έναν μήνα «Ιδιοκτήτης+» αν ο νέος γίνει ΣΥΝΔΡΟΜΗΤΗΣ «Επαγγελματίας».
-- Η `reconcile_referral_rewards` (τελευταίος ορισμός: 20261003120000) έκρινε
-- όμως από το `billing_profiles.profile_type = 'professional'`, δηλαδή από τον
-- διακόπτη «Ιδιώτης / Επαγγελματίας» των Ρυθμίσεων, που αλλάζει χωρίς πληρωμή.
-- Ενας νέος που γύριζε τον διακόπτη χάριζε στον συστήνοντα μήνα πακέτου.
--
-- Τώρα το σκέλος `per_referral_pro` ρωτά το ΠΛΗΡΩΜΕΝΟ πακέτο, με το ίδιο μέτρο
-- που ήδη χρησιμοποιεί ο στόχος συνδρομητών (`claim_referral_bonus`, `pro_paid`:
-- `is_paying_plan(bp.plan)`) και την κατάταξή του από το `agency` και πάνω
-- (`plan_rank`, ίδια σειρά με το PLAN_ORDER του lib/billing/plans.ts).
--
-- Η ανταμοιβή μένει ίδια: 1 μήνας `owner` (lib/referral/referral.ts,
-- INDIV_PRO_BONUS_MONTHS και individualReferrerReward). Το σκέλος `per_referral`
-- (θέση ακινήτου ανά ενεργή σύσταση) δεν αλλάζει.
--
-- ΤΙ ΔΕΝ ΚΑΝΕΙ: δεν σβήνει ανταμοιβές `per_referral_pro` που γράφτηκαν ήδη με
-- τον παλιό κανόνα. Ο ON CONFLICT κρατά τη γραμμή όπως είναι· νέες γράφονται
-- μόνο με τον νέο κανόνα. Αν ο νέος γίνει συνδρομητής αργότερα, η ανταμοιβή
-- γράφεται στην επόμενη συμφιλίωση, όπως και πριν.
--
-- Ελέγχεται: lib/referral/rewardTier.test.ts.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.reconcile_referral_rewards(p_code text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $$
declare
  v_owner uuid;
  v_ptype text;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  select user_id into v_owner from referral_codes where code = p_code;
  if v_owner is null or v_owner <> auth.uid() then return; end if;

  select coalesce(profile_type, 'individual') into v_ptype
    from billing_profiles where user_id = v_owner;
  v_ptype := coalesce(v_ptype, 'individual');

  -- Ο ΣΥΣΤΗΝΩΝ επαγγελματίας έχει δικό του πρόγραμμα (pro_paid, συνεργάτης).
  if v_ptype = 'professional' then return; end if;

  insert into referral_rewards (user_id, referral_id, kind, months, tier, reason, status)
  select v_owner, r.id, 'slot', 1, 'owner', 'per_referral', 'pending'
    from referrals r
   where r.referrer_user_id = v_owner and r.activated_at is not null
  on conflict (user_id, referral_id, reason) where referral_id is not null do nothing;

  -- Ο ΝΕΟΣ έγινε συνδρομητής «Επαγγελματίας» ή ανώτερου: πληρωμένο πακέτο, όχι διακόπτης.
  insert into referral_rewards (user_id, referral_id, kind, months, tier, reason, status)
  select v_owner, r.id, 'months', 1, 'owner', 'per_referral_pro', 'pending'
    from referrals r
    join billing_profiles bp on bp.user_id = r.referred_user_id
   where r.referrer_user_id = v_owner and r.activated_at is not null
     and public.is_paying_plan(bp.plan)
     and public.plan_rank(bp.plan) >= public.plan_rank('agency')
  on conflict (user_id, referral_id, reason) where referral_id is not null do nothing;
end;
$$;
