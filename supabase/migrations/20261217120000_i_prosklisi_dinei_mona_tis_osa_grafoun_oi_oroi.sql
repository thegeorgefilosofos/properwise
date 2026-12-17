-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΠΡΟΣΚΛΗΣΗ ΔΙΝΕΙ ΜΟΝΗ ΤΗΣ ΟΣΑ ΓΡΑΦΟΥΝ ΟΙ ΟΡΟΙ (v2)
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: απόφαση ιδιοκτήτη 17/12/2026 («Κάν' τα να ταυτίζονται σε ό,τι μας φέρνει
-- παραπάνω λεφτά και εγγραφές… σχεδίασέ το σωστά») και οι Όροι 2026-12-17.2,
-- ενότητα «Πρόγραμμα πρόσκλησης και συνεργατών» (app/terms/page.tsx, #systaseis).
-- Οι αριθμοί είναι του lib/referral/referral.ts· η lib/referral/rewardTier.test.ts
-- τους διαβάζει από εδώ και κοκκινίζει αν αποκλίνουν.
--
-- ΤΙ ΕΚΑΝΕ Ο ΚΩΔΙΚΑΣ ΚΑΙ ΔΕΝ ΤΟ ΕΛΕΓΑΝ ΟΙ ΟΡΟΙ (τελευταίοι ορισμοί:
-- sync_comp_from_referrals 20261116173000, reconcile 20261214140000,
-- claim 20261003120000):
--   1. Οι θέσεις ακινήτου μετρούσαν ΟΛΗ ΤΗ ΖΩΗ. Το `bonus_properties` γινόταν το
--      σύνολο των θέσεων που κερδήθηκαν ποτέ, οπότε μετά από λήξη η επόμενη
--      σύσταση έδινε Ν+1 ακίνητα για έναν μήνα, όχι ένα. Οι Όροι: «ένα επιπλέον
--      ακίνητο για έναν μήνα».
--   2. Οι μήνες είχαν ταβάνι 12 για όλη τη ζωή (`v_cap`, `comp_months_granted`)
--      που οι Όροι δεν ανέφεραν. Ο 13ος μήνας γραφόταν και δεν πιστωνόταν ποτέ.
--   3. Ο επαγγελματίας συστήνων δεν έπαιρνε θέση ανά σύσταση (η reconcile
--      σταματούσε), ενώ οι Όροι έλεγαν «όποιο πακέτο κι αν έχεις».
--   4. Ο στόχος «3 μέσα στον μήνα» ήθελε κουμπί και χανόταν στο τέλος του μήνα.
--   5. Ο μήνας «ο νέος έγινε Επαγγελματίας» δινόταν μόλις άλλαζε το πακέτο, μέσα
--      στις 14 ημέρες της επιστροφής χρημάτων· επιστροφή δεν τον έπαιρνε πίσω.
--   6. Ο μήνας «χωρίς χρέωση» σε πακέτο ίσο με αυτό που πληρώνει ο συνδρομητής
--      δεν του έδινε τίποτα: η συνδρομή στον έμπορο συνεχίζει να χρεώνεται.
--
-- ΤΙ ΚΑΝΕΙ ΤΩΡΑ. Κάθε ανταμοιβή γράφεται μία φορά στο `referral_rewards`
-- (pending) και πιστώνεται μία φορά (granted, με `granted_at`) από την
-- `private.referral_settle`. Την καλούν η εφαρμογή (sync/reconcile), η
-- διεκδίκηση του στόχου και ένα καθημερινό cron για όλους.
--   · Φίλος που ενεργοποιείται: +1 θέση για 1 μήνα. Ταυτόχρονα έως 10.
--   · Κάθε 3 φίλοι που ενεργοποιούνται: 1 μήνας, χωρίς κουμπί και χωρίς μήνα-προθεσμία.
--   · Φίλος που πληρώνει: 1 μήνας, όταν περάσουν 17 ημέρες από τότε που τον
--     είδαμε να πληρώνει (14 της υπαναχώρησης και 3 για να ολοκληρωθεί μια
--     επιστροφή που ζητήθηκε την τελευταία μέρα) και αν πληρώνει ακόμη.
--   · Ο μήνας είναι στο επόμενο πακέτο από αυτό που πληρώνει ο συστήνων.
--   · Έως 12 μήνες μέσα σε 365 ημέρες· όσοι περισσεύουν πιστώνονται μόλις χωρέσουν.
--   · Αυτο-σύσταση με το ίδιο πλήρες τηλέφωνο δεν δίνει τίποτα, ακόμη κι όταν
--     το τηλέφωνο γράφτηκε μετά την εγγραφή.
--   · Ο φίλος: `my_friend_discount()` λέει στο ταμείο αν δικαιούται την έκπτωση
--     της πρώτης πληρωμής (app/api/billing/checkout/flow.ts).
--
-- ΜΕΤΑΒΑΣΗ. Η παλιά sync_comp_from_referrals πίστωνε μήνες ως το
-- `comp_months_granted` (με ταβάνι 12 για όλη τη ζωή) και θέσεις χωρίς λήξη
-- ανά γραμμή. Γράφονται `granted`, με `granted_at` την ημέρα της εγγραφής:
-- όλες οι θέσεις και, ανά χρήστη, οι παλαιότερες γραμμές μηνών που χωρούν στο
-- `comp_months_granted`. Όσοι μήνες δεν πιστώθηκαν ποτέ (πάνω από το παλιό
-- ταβάνι, ή γραμμή που δεν πρόλαβε να τη δει η sync) μένουν `pending` και τους
-- πιστώνει η πρώτη εκτέλεση της νέας συνάρτησης, μέσα στο νέο ταβάνι. Το
-- `bonus_properties` ξαναϋπολογίζεται από τις θέσεις του τελευταίου μήνα.
-- Στην παραγωγή, στις 10/11/2026, το `referral_rewards` είχε 0 γραμμές
-- (20261110120000).
--
-- ΔΕΝ ΕΦΑΡΜΟΖΕΤΑΙ ΣΤΗΝ ΠΑΡΑΓΩΓΗ ΑΠΟ ΤΟ PR. Ελέγχθηκε με scripts/db-replay.sh.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Στήλες: πότε πιστώθηκε, πότε τον είδαμε να πληρώνει ─────────────────
alter table public.referral_rewards add column if not exists granted_at timestamptz;
alter table public.referrals add column if not exists paid_seen_at timestamptz;

comment on column public.referral_rewards.granted_at is
  'Πότε πιστώθηκε η ανταμοιβή (private.referral_settle). Κενό όσο είναι pending.';
comment on column public.referrals.paid_seen_at is
  'Πότε είδαμε πρώτη φορά τον φίλο να πληρώνει. Ο μήνας per_referral_paid δίνεται 14 ημέρες μετά, αν πληρώνει ακόμη.';

update public.referral_rewards
   set status = 'granted', granted_at = coalesce(created_at, now())
 where granted_at is null and kind = 'slot';

update public.referral_rewards rr
   set status = 'granted', granted_at = coalesce(rr.created_at, now())
  from (
    select r.id,
           sum(coalesce(r.months, 0)) over (partition by r.user_id order by r.created_at, r.id) as upto,
           coalesce(bp.comp_months_granted, 0) as applied
      from public.referral_rewards r
      left join public.billing_profiles bp on bp.user_id = r.user_id
     where r.kind = 'months' and r.granted_at is null
  ) x
 where rr.id = x.id and x.upto <= x.applied;

update public.referral_rewards set status = 'pending' where granted_at is null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'referral_rewards_status_check') then
    alter table public.referral_rewards
      add constraint referral_rewards_status_check check (status in ('pending', 'granted'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'referral_rewards_granted_check') then
    alter table public.referral_rewards
      add constraint referral_rewards_granted_check check (status <> 'granted' or granted_at is not null);
  end if;
end $$;

create index if not exists referral_rewards_user_status_idx
  on public.referral_rewards (user_id, status, kind);

-- ── 1β. Ο κωδικός έκπτωσης του φίλου: ένας ανά λογαριασμό όσο ισχύει ──────
-- Χωρίς αυτόν, κάθε άνοιγμα του ταμείου έφτιαχνε νέο κωδικό μίας χρήσης στον
-- έμπορο, που φαίνεται στο ταμείο και δεν είναι δεμένος με τον αγοραστή:
-- όποιος δικαιούται θα μάζευε κωδικούς για τρίτους. Τώρα ο ίδιος κωδικός
-- ξαναδίνεται ως τη λήξη του και νέος φτιάχνεται το πολύ μία φορά τη μέρα.
create table if not exists public.referral_friend_codes (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  code       text not null check (code ~ '^PWF-[0-9A-Z]{16}$'),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.referral_friend_codes enable row level security;
revoke all on table public.referral_friend_codes from public, anon, authenticated;
grant all on table public.referral_friend_codes to service_role;
comment on table public.referral_friend_codes is
  'Ο εφάπαξ κωδικός έκπτωσης του φίλου (πρόσκληση v2), ένας ανά λογαριασμό όσο ισχύει. Μόνο υπηρεσία· ο χρήστης περνά από τις my_friend_discount_code / keep_friend_discount_code.';

-- ── 2. Βοηθοί ──────────────────────────────────────────────────────────────
-- Πληρώνει τώρα: ζωντανή συνδρομή στον έμπορο, χωρίς επιστροφή, όχι δοκιμαστής.
create or replace function private.referral_paying(p_uid uuid)
 returns boolean
 language sql
 stable
 security definer
 set search_path to 'public'
as $$
  select exists (
    select 1 from public.billing_profiles b
     where b.user_id = p_uid
       and b.mor_subscription_id is not null
       and b.mor_revoked_at is null
       and b.tester_since is null
       and coalesce(b.subscription_status, '') = 'active'
       and public.is_paying_plan(b.plan)
  );
$$;
revoke all on function private.referral_paying(uuid) from public, anon, authenticated;

-- Το πακέτο του μήνα δώρου: το επόμενο από αυτό που πληρώνει (rewardMonthTier).
create or replace function private.referral_month_tier(p_uid uuid)
 returns text
 language sql
 stable
 security definer
 set search_path to 'public'
as $$
  select coalesce((
    select case
             when b.plan = 'owner' then 'agency'
             when b.plan in ('agency', 'office') then 'office'
             else 'owner'
           end
      from public.billing_profiles b
     where b.user_id = p_uid and private.referral_paying(p_uid)
  ), 'owner');
$$;
revoke all on function private.referral_month_tier(uuid) from public, anon, authenticated;

-- Ίδιο πλήρες τηλέφωνο, με την κανονικοποίηση της redeem_referral (9+ ψηφία).
create or replace function private.referral_same_phone(p_a uuid, p_b uuid)
 returns boolean
 language plpgsql
 stable
 security definer
 set search_path to 'public'
as $$
declare v_a text; v_b text;
begin
  select nullif(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), '') into v_a from public.billing_profiles where user_id = p_a;
  select nullif(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), '') into v_b from public.billing_profiles where user_id = p_b;
  v_a := case when v_a like '0030%' then substr(v_a, 5) when v_a like '30%' and length(v_a) = 12 then substr(v_a, 3) else v_a end;
  v_b := case when v_b like '0030%' then substr(v_b, 5) when v_b like '30%' and length(v_b) = 12 then substr(v_b, 3) else v_b end;
  -- Ποτέ NULL: ένα `not NULL` μέσα σε `where` κόβει τη γραμμή σιωπηλά, δηλαδή
  -- όποιος δεν έχει γράψει τηλέφωνο δεν θα έπαιρνε καμία ανταμοιβή.
  return coalesce(v_a is not null and length(v_a) >= 9 and v_a = v_b, false);
end;
$$;
revoke all on function private.referral_same_phone(uuid, uuid) from public, anon, authenticated;

-- ── 3. Η μία συνάρτηση που γράφει και πιστώνει ─────────────────────────────
create or replace function private.referral_settle(p_uid uuid)
 returns void
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $$
declare
  v_slot_months  int := 1;    -- REFERRER_SLOT_MONTHS
  v_slot_cap     int := 10;   -- REFERRAL_ACTIVE_SLOT_CAP
  v_every        int := 3;    -- FRIENDS_PER_BONUS_MONTH
  v_every_months int := 1;    -- BONUS_MONTHS_PER_MILESTONE
  v_paid_months  int := 1;    -- PAID_FRIEND_MONTHS
  v_hold_days    int := 17;   -- PAID_FRIEND_HOLD_DAYS (WITHDRAWAL_DAYS + REFUND_SETTLE_DAYS)
  v_cap          int := 12;   -- REFERRAL_COMP_CAP_MONTHS
  v_window_days  int := 365;  -- REFERRAL_COMP_WINDOW_DAYS
  v_tier   text;
  v_used   int;
  v_active int;
  v_last   timestamptz;
  v_have   int;
  r        record;
begin
  if p_uid is null then return; end if;
  -- Μία εκτέλεση ανά χρήστη τη φορά: η εφαρμογή, η διεκδίκηση και το cron μαζί
  -- δεν γράφουν διπλή ανταμοιβή ούτε πιστώνουν δύο φορές την ίδια.
  perform pg_advisory_xact_lock(hashtext('referral_settle:' || p_uid::text));

  -- α. Το ρολόι του φίλου που πληρώνει. Ξεκινά όταν τον δούμε να πληρώνει και
  --    μηδενίζεται αν σταματήσει πριν δοθεί ο μήνας (επιστροφή, ακύρωση).
  update public.referrals rf set paid_seen_at = now()
   where rf.referrer_user_id = p_uid and rf.paid_seen_at is null
     and private.referral_paying(rf.referred_user_id);
  update public.referrals rf set paid_seen_at = null
   where rf.referrer_user_id = p_uid and rf.paid_seen_at is not null
     and not private.referral_paying(rf.referred_user_id)
     and not exists (select 1 from public.referral_rewards x
                      where x.user_id = p_uid and x.referral_id = rf.id and x.reason = 'per_referral_paid');

  -- β. Θέση ακινήτου για κάθε φίλο που ενεργοποιήθηκε.
  insert into public.referral_rewards (user_id, referral_id, kind, months, tier, reason, status)
  select p_uid, rf.id, 'slot', v_slot_months, 'owner', 'per_referral', 'pending'
    from public.referrals rf
   where rf.referrer_user_id = p_uid and rf.activated_at is not null
     and not private.referral_same_phone(p_uid, rf.referred_user_id)
  on conflict (user_id, referral_id, reason) where referral_id is not null do nothing;

  -- γ. Μήνας κάθε v_every φίλους. Η γραμμή δένεται με τον φίλο που κλείνει την
  --    τριάδα· το πλήθος των ήδη γραμμένων κόβει διπλή τριάδα αν σβηστεί φίλος.
  -- Ο παλιός στόχος όγκου (indiv_volume) μετρά ως τριάδα που δόθηκε ήδη.
  select count(*)::int into v_have from public.referral_rewards
   where user_id = p_uid and reason in ('friends_milestone', 'indiv_volume');
  insert into public.referral_rewards (user_id, referral_id, kind, months, tier, reason, status)
  select p_uid, a.id, 'months', v_every_months, private.referral_month_tier(p_uid), 'friends_milestone', 'pending'
    from (select rf.id, row_number() over (order by rf.activated_at, rf.id) as n
            from public.referrals rf
           where rf.referrer_user_id = p_uid and rf.activated_at is not null
             and not private.referral_same_phone(p_uid, rf.referred_user_id)) a
   where a.n % v_every = 0 and a.n / v_every > v_have
  on conflict (user_id, referral_id, reason) where referral_id is not null do nothing;

  -- δ. Μήνας για κάθε φίλο που πληρώνει, μετά τις ημέρες της επιστροφής.
  insert into public.referral_rewards (user_id, referral_id, kind, months, tier, reason, status)
  select p_uid, rf.id, 'months', v_paid_months, private.referral_month_tier(p_uid), 'per_referral_paid', 'pending'
    from public.referrals rf
   where rf.referrer_user_id = p_uid
     and rf.paid_seen_at is not null
     and rf.paid_seen_at <= now() - make_interval(days => v_hold_days)
     and private.referral_paying(rf.referred_user_id)
     and not private.referral_same_phone(p_uid, rf.referred_user_id)
     -- Ο φίλος που έδωσε ήδη τον παλιό μήνα «έγινε Επαγγελματίας» δεν δίνει δεύτερο.
     and not exists (select 1 from public.referral_rewards x
                      where x.user_id = p_uid and x.referral_id = rf.id and x.reason = 'per_referral_pro')
  on conflict (user_id, referral_id, reason) where referral_id is not null do nothing;

  -- ε. Πίστωση, από την παλιότερη. Ό,τι δεν χωρά στο ταβάνι μένει pending.
  for r in
    select id, kind, months, tier from public.referral_rewards
     where user_id = p_uid and status = 'pending'
     order by created_at, id
     for update
  loop
    if r.kind = 'slot' then
      select count(*)::int into v_active from public.referral_rewards
       where user_id = p_uid and kind = 'slot' and status = 'granted'
         and granted_at > now() - make_interval(months => v_slot_months);
      continue when v_active >= v_slot_cap;
      update public.referral_rewards set status = 'granted', granted_at = now() where id = r.id;
    elsif r.kind = 'months' then
      select coalesce(sum(months), 0)::int into v_used from public.referral_rewards
       where user_id = p_uid and kind = 'months' and status = 'granted'
         and granted_at > now() - make_interval(days => v_window_days);
      continue when v_used + coalesce(r.months, 0) > v_cap;
      v_tier := coalesce(nullif(btrim(r.tier), ''), 'owner');
      -- Ενεργό ανώτερο δώρο δεν χαμηλώνει· ληγμένο ξεκινά από σήμερα. Το definer
      -- παρακάμπτει το lock_billing_plan, όπως η sync που αντικαθιστά.
      insert into public.billing_profiles (user_id, comp_plan, comp_until, comp_started_at)
      values (p_uid, v_tier, now() + make_interval(months => coalesce(r.months, 0)), now())
      on conflict (user_id) do update set
        comp_plan       = case
                            when billing_profiles.comp_until > now()
                             and public.plan_rank(billing_profiles.comp_plan) > public.plan_rank(excluded.comp_plan)
                            then billing_profiles.comp_plan
                            else excluded.comp_plan
                          end,
        comp_started_at = case
                            when billing_profiles.comp_until is null or billing_profiles.comp_until < now() then now()
                            else coalesce(billing_profiles.comp_started_at, now())
                          end,
        comp_until      = greatest(coalesce(billing_profiles.comp_until, now()), now())
                          + make_interval(months => coalesce(r.months, 0));
      update public.referral_rewards set status = 'granted', granted_at = now() where id = r.id;
    end if;
  end loop;

  -- ζ. Οι θέσεις που ισχύουν τώρα: όσες πιστώθηκαν τον τελευταίο μήνα. Λήγουν
  --    όλες μαζί με την τελευταία (υπέρ του χρήστη· η επόμενη εκτέλεση διορθώνει).
  select count(*)::int, max(granted_at) into v_active, v_last from public.referral_rewards
   where user_id = p_uid and kind = 'slot' and status = 'granted'
     and granted_at > now() - make_interval(months => v_slot_months);
  update public.billing_profiles
     set bonus_properties       = v_active,
         bonus_properties_until = case when v_active > 0
                                       then v_last + make_interval(months => v_slot_months)
                                       else bonus_properties_until end
   where user_id = p_uid
     and (coalesce(bonus_properties, 0) <> v_active
          or (v_active > 0 and bonus_properties_until is distinct from v_last + make_interval(months => v_slot_months)));
end;
$$;
revoke all on function private.referral_settle(uuid) from public, anon, authenticated;

-- ── 4. Οι πόρτες της εφαρμογής: ίδιες υπογραφές, ίδια πύλη MFA ────────────
create or replace function public.sync_comp_from_referrals()
 returns void
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $$
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if auth.uid() is null then return; end if;
  perform private.referral_settle(auth.uid());
end;
$$;

create or replace function public.reconcile_referral_rewards(p_code text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $$
declare v_owner uuid;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  select user_id into v_owner from referral_codes where code = p_code;
  if v_owner is null or v_owner <> auth.uid() then return; end if;
  perform private.referral_settle(v_owner);
end;
$$;

-- Ο στόχος συνδρομητών του προγράμματος συνεργατών: μόνο για επαγγελματίες,
-- όπως λένε οι Όροι. Ο στόχος όγκου (indiv_volume) έφυγε: τον αντικαθιστά ο
-- μήνας κάθε τριών φίλων, που δίνεται μόνος του.
create or replace function public.claim_referral_bonus(p_code text, p_kind text)
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $$
declare
  v_owner uuid; v_count int; v_target int; v_months int; v_tier text; v_exists int; v_ptype text; v_id uuid; v_status text;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  select user_id into v_owner from referral_codes where code = p_code;
  if v_owner is null or v_owner <> auth.uid() then return json_build_object('ok', false, 'reason', 'not_owner'); end if;

  if    p_kind = 'pro_paid'     then v_target := 5; v_months := 1; v_tier := 'agency';
  else return json_build_object('ok', false, 'reason', 'bad_kind'); end if;

  select coalesce(profile_type, 'individual') into v_ptype from billing_profiles where user_id = v_owner;
  if coalesce(v_ptype, 'individual') <> 'professional' then
    return json_build_object('ok', false, 'reason', 'not_professional');
  end if;

  perform pg_advisory_xact_lock(hashtext('referral_bonus:' || p_kind || ':' || v_owner::text));

  select count(*) filter (where is_paying_plan(bp.plan))::int
    into v_count
    from referrals r
    left join billing_profiles bp on bp.user_id = r.referred_user_id
   where r.referrer_user_id = v_owner and r.activated_at is not null
     and date_trunc('month', r.activated_at) = date_trunc('month', now());

  if v_count < v_target then return json_build_object('ok', false, 'reason', 'not_reached', 'count', v_count, 'target', v_target); end if;

  select count(*)::int into v_exists from referral_rewards
   where user_id = v_owner and reason = p_kind
     and date_trunc('month', created_at) = date_trunc('month', now());
  if v_exists > 0 then return json_build_object('ok', false, 'reason', 'already_claimed'); end if;

  insert into referral_rewards (user_id, kind, months, tier, reason, status)
       values (v_owner, 'months', v_months, v_tier, p_kind, 'pending')
    returning id into v_id;
  perform private.referral_settle(v_owner);
  select status into v_status from referral_rewards where id = v_id;
  return json_build_object('ok', true, 'status', v_status, 'months', v_months, 'tier', v_tier);
end;
$$;

-- ── 5. Η έκπτωση του φίλου: δικαιούται; ────────────────────────────────────
-- Ήρθε με σύνδεσμο, δεν είναι αυτο-σύσταση με το ίδιο τηλέφωνο και δεν έχει
-- αγοράσει ποτέ (κανένας πελάτης ή συνδρομή στον έμπορο). Ο κωδικός της
-- έκπτωσης φτιάχνεται στο ταμείο, μίας χρήσης.
create or replace function public.my_friend_discount()
 returns boolean
 language plpgsql
 stable
 security definer
 set search_path to 'public'
as $$
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if auth.uid() is null then return false; end if;
  return exists (
           select 1 from public.referrals rf
            where rf.referred_user_id = auth.uid()
              and rf.referrer_user_id is not null
              and rf.referrer_user_id <> auth.uid()
              and not private.referral_same_phone(rf.referrer_user_id, auth.uid()))
     and not exists (
           select 1 from public.billing_profiles b
            where b.user_id = auth.uid()
              and (b.mor_subscription_id is not null or b.mor_customer_id is not null));
end;
$$;
revoke all on function public.my_friend_discount() from public, anon;
grant execute on function public.my_friend_discount() to authenticated, service_role;

-- Ο κωδικός που ισχύει ακόμη για τον καλούντα, ή NULL.
create or replace function public.my_friend_discount_code()
 returns text
 language plpgsql
 stable
 security definer
 set search_path to 'public'
as $$
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  return (select code from public.referral_friend_codes
           where user_id = auth.uid() and expires_at > now() + interval '30 minutes');
end;
$$;
revoke all on function public.my_friend_discount_code() from public, anon;
grant execute on function public.my_friend_discount_code() to authenticated, service_role;

-- Φυλάει τον κωδικό που μόλις έφτιαξε ο έμπορος. Μόνο για όποιον δικαιούται και
-- όχι αν υπάρχει ήδη κωδικός που ισχύει: νέος το πολύ μία φορά ανά λήξη.
create or replace function public.keep_friend_discount_code(p_code text, p_expires timestamptz)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $$
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if auth.uid() is null or p_code !~ '^PWF-[0-9A-Z]{16}$' or p_expires is null
     or p_expires > now() + interval '2 days' or not public.my_friend_discount() then
    return false;
  end if;
  insert into public.referral_friend_codes (user_id, code, expires_at)
  values (auth.uid(), p_code, p_expires)
  on conflict (user_id) do update set code = excluded.code, expires_at = excluded.expires_at, created_at = now()
   where referral_friend_codes.expires_at <= now() + interval '30 minutes';
  return found;
end;
$$;
revoke all on function public.keep_friend_discount_code(text, timestamptz) from public, anon;
grant execute on function public.keep_friend_discount_code(text, timestamptz) to authenticated, service_role;

-- ── 6. Το cron: όλοι, κάθε μέρα ────────────────────────────────────────────
-- Ο μήνας του φίλου που πληρώνει ωριμάζει 14 ημέρες μετά, ενώ ο συστήνων
-- μπορεί να μην ανοίξει την εφαρμογή. Και η θέση δώρου μειώνει τα ακίνητα
-- που χρεώνει ο μετρητής, που διαβάζει τη στήλη χωρίς να περάσει από εδώ.
create or replace function public.referral_settle_all()
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $$
declare r record; n int := 0;
begin
  perform pg_advisory_xact_lock(hashtext('referral_settle_all'));
  for r in
    select distinct s.u from (
      select referrer_user_id as u from public.referrals where referrer_user_id is not null
      union
      select user_id from public.referral_rewards where status = 'pending'
    ) s
  loop
    -- Ένας χρήστης που αποτυγχάνει δεν αναιρεί την πίστωση των υπολοίπων.
    begin
      perform private.referral_settle(r.u);
      n := n + 1;
    exception when others then
      raise warning 'referral_settle_all: % για %', sqlerrm, r.u;
    end;
  end loop;
  return n;
end;
$$;
revoke all on function public.referral_settle_all() from public, anon, authenticated;
grant execute on function public.referral_settle_all() to service_role;

do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron δεν είναι ενεργό: η πίστωση των προσκλήσεων δεν προγραμματίζεται';
    return;
  end if;
  if exists (select 1 from cron.job where jobname = 'referral-settle-daily') then
    perform cron.unschedule('referral-settle-daily');
  end if;
  -- 03:20 UTC, μετά την κλήρωση αξιολόγησης των 03:00.
  perform cron.schedule('referral-settle-daily', '20 3 * * *', 'select public.referral_settle_all()');
end $$;
