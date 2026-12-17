-- ═══════════════════════════════════════════════════════════════════════════
--  Ο ΜΗΝΑΣ «ΦΙΛΟΣ ΠΟΥ ΠΛΗΡΩΝΕΙ» ΜΕΤΡΑ ΠΛΗΡΩΜΕΝΗ ΣΥΝΔΡΟΜΗ (20261217120000)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα. Ενας ιδιώτης συστήνει τέσσερις νέους:
--   · διακόπτης «Επαγγελματίας» χωρίς πληρωμή       → ΚΑΝΕΝΑΣ μήνας
--   · πληρωμένο «Ιδιοκτήτης+» (owner)               → 1 μήνας, μετά τις 17 ημέρες
--   · πληρωμένο «Επαγγελματίας» (agency)            → κανένας: έδωσε ήδη τον παλιό per_referral_pro
--   · πληρωμένο «Επαγγελματίας+» (office)           → 1 μήνας, μετά τις 17 ημέρες
--  Ο συστήνων δεν πληρώνει, άρα ο μήνας είναι «Ιδιοκτήτης+» (owner).
--  Η θέση ακινήτου (per_referral) γράφεται για όλους· οι τέσσερις φίλοι
--  δίνουν και έναν μήνα τριών φίλων (friends_milestone).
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

  insert into public.billing_profiles(user_id, profile_type, plan, subscription_status, mor_subscription_id) values
    (ref,  'individual',   'free',   null,     null),
    (n_sw, 'professional', 'free',   null,     null),
    (n_ow, 'individual',   'owner',  'active', 'sub_ow'),
    (n_ag, 'professional', 'agency', 'active', 'sub_ag'),
    (n_of, 'professional', 'office', 'active', 'sub_of')
  on conflict (user_id) do update set profile_type = excluded.profile_type, plan = excluded.plan,
    subscription_status = excluded.subscription_status, mor_subscription_id = excluded.mor_subscription_id;

  insert into public.referral_codes(user_id, code) values (ref, c);
  insert into public.referrals(code, referrer_user_id, referred_user_id, activated_at)
  select c, ref, u, now() from unnest(array[n_sw, n_ow, n_ag, n_of]) u;

  perform set_config('probe.uid', ref::text, true);
  perform public.reconcile_referral_rewards(c);
  if exists (select 1 from public.referral_rewards where user_id = ref and reason = 'per_referral_paid') then
    raise exception 'ΦΙΛΟΣ ΠΟΥ ΠΛΗΡΩΝΕΙ: μήνας πριν περάσουν οι 17 ημέρες της επιστροφής';
  end if;

  update public.referrals set paid_seen_at = now() - interval '18 days'
   where referrer_user_id = ref and paid_seen_at is not null;
  -- Ο n_ag έδωσε ήδη τον παλιό μήνα «ο νέος έγινε Επαγγελματίας»: όχι δεύτερος.
  insert into public.referral_rewards (user_id, referral_id, kind, months, tier, reason, status, granted_at)
  select ref, r.id, 'months', 1, 'owner', 'per_referral_pro', 'granted', now()
    from public.referrals r where r.referred_user_id = n_ag;
  perform public.reconcile_referral_rewards(c);

  select array_agg(r.referred_user_id order by r.referred_user_id) into got
    from public.referral_rewards w
    join public.referrals r on r.id = w.referral_id
   where w.user_id = ref and w.reason = 'per_referral_paid';

  if got is distinct from array[n_ow, n_of] then
    raise exception 'ΦΙΛΟΣ ΠΟΥ ΠΛΗΡΩΝΕΙ: μήνας σε % αντί για τους δύο συνδρομητές χωρίς παλιό μήνα', got;
  end if;
  if exists (select 1 from public.referral_rewards
              where user_id = ref and reason = 'per_referral_paid'
                and (months <> 1 or tier <> 'owner' or status <> 'granted')) then
    raise exception 'ΦΙΛΟΣ ΠΟΥ ΠΛΗΡΩΝΕΙ: η ανταμοιβή δεν είναι 1 μήνας owner πιστωμένος';
  end if;
  raise notice 'probe: ο μήνας για φίλο που πληρώνει δίνεται μόνο για πληρωμένη συνδρομή, μετά τις 17 ημέρες';

  if (select count(*) from public.referral_rewards where user_id = ref and reason = 'per_referral') <> 4 then
    raise exception 'ΦΙΛΟΣ ΠΟΥ ΠΛΗΡΩΝΕΙ: η θέση ακινήτου (per_referral) δεν γράφτηκε για κάθε ενεργή σύσταση';
  end if;
  if (select count(*) from public.referral_rewards where user_id = ref and reason = 'friends_milestone') <> 1 then
    raise exception 'ΦΙΛΟΣ ΠΟΥ ΠΛΗΡΩΝΕΙ: τέσσερις φίλοι δεν έδωσαν ακριβώς έναν μήνα τριών φίλων';
  end if;
  raise notice 'probe: η θέση ακινήτου γράφεται για κάθε ενεργή σύσταση και ο μήνας κάθε τρεις';
end
$probe$;
rollback;
