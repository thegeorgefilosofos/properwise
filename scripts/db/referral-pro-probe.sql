-- ═══════════════════════════════════════════════════════════════════════════
--  Η ΑΝΤΑΜΟΙΒΗ «Ο ΝΕΟΣ ΕΓΙΝΕ ΕΠΑΓΓΕΛΜΑΤΙΑΣ» ΜΕΤΡΑ ΣΥΝΔΡΟΜΗ (20261214140000)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα. Ενας ιδιώτης συστήνει τέσσερις νέους:
--   · διακόπτης «Επαγγελματίας» χωρίς πληρωμή       → ΚΑΜΙΑ ανταμοιβή μηνών
--   · πληρωμένο «Ιδιοκτήτης+» (owner)               → ΚΑΜΙΑ ανταμοιβή μηνών
--   · πληρωμένο «Επαγγελματίας» (agency)            → 1 μήνας owner
--   · πληρωμένο «Επαγγελματίας+» (office)           → 1 μήνας owner
--  Η θέση ακινήτου (per_referral) γράφεται για όλους, όπως πριν.
--  Τρέχει μετά το rls-probe: το `auth.uid()` διαβάζει το `probe.uid`.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
do $probe$
declare
  ref uuid := 'ad000000-0000-4000-8000-000000000001';
  n_sw uuid := 'ad000000-0000-4000-8000-000000000002';  -- διακόπτης, δωρεάν
  n_ow uuid := 'ad000000-0000-4000-8000-000000000003';  -- πληρωμένο owner
  n_ag uuid := 'ad000000-0000-4000-8000-000000000004';  -- πληρωμένο agency
  n_of uuid := 'ad000000-0000-4000-8000-000000000005';  -- πληρωμένο office
  c text := 'PROBEPRO';
  got uuid[];
begin
  insert into auth.users(id, email) values
    (ref, 'ref@probe.test'), (n_sw, 'sw@probe.test'), (n_ow, 'ow@probe.test'),
    (n_ag, 'ag@probe.test'), (n_of, 'of@probe.test')
  on conflict do nothing;

  insert into public.billing_profiles(user_id, profile_type, plan) values
    (ref,  'individual',   'free'),
    (n_sw, 'professional', 'free'),
    (n_ow, 'individual',   'owner'),
    (n_ag, 'professional', 'agency'),
    (n_of, 'professional', 'office')
  on conflict (user_id) do update set profile_type = excluded.profile_type, plan = excluded.plan;

  insert into public.referral_codes(user_id, code) values (ref, c);
  insert into public.referrals(code, referrer_user_id, referred_user_id, activated_at)
  select c, ref, u, now() from unnest(array[n_sw, n_ow, n_ag, n_of]) u;

  perform set_config('probe.uid', ref::text, true);
  perform public.reconcile_referral_rewards(c);

  select array_agg(r.referred_user_id order by r.referred_user_id) into got
    from public.referral_rewards w
    join public.referrals r on r.id = w.referral_id
   where w.user_id = ref and w.reason = 'per_referral_pro';

  if got is distinct from array[n_ag, n_of] then
    raise exception 'ΣΥΣΤΑΣΗ ΕΠΑΓΓΕΛΜΑΤΙΑ: ανταμοιβή μηνών σε % αντί για μόνο τους συνδρομητές agency/office', got;
  end if;
  if exists (select 1 from public.referral_rewards
              where user_id = ref and reason = 'per_referral_pro'
                and (months <> 1 or tier <> 'owner')) then
    raise exception 'ΣΥΣΤΑΣΗ ΕΠΑΓΓΕΛΜΑΤΙΑ: η ανταμοιβή δεν είναι 1 μήνας owner';
  end if;
  raise notice 'probe: η σύσταση επαγγελματία ανταμείβεται μόνο για πληρωμένο Επαγγελματίας και πάνω';

  if (select count(*) from public.referral_rewards where user_id = ref and reason = 'per_referral') <> 4 then
    raise exception 'ΣΥΣΤΑΣΗ ΕΠΑΓΓΕΛΜΑΤΙΑ: η θέση ακινήτου (per_referral) δεν γράφτηκε για κάθε ενεργή σύσταση';
  end if;
  raise notice 'probe: η θέση ακινήτου γράφεται για κάθε ενεργή σύσταση';
end
$probe$;
rollback;
