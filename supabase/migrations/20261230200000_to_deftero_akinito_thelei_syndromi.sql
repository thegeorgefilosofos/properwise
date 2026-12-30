-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΔΕΥΤΕΡΟ ΑΚΙΝΗΤΟ ΘΕΛΕΙ ΣΥΝΔΡΟΜΗ ΚΑΙ ΣΤΗ ΔΟΚΙΜΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: απόφαση ιδιοκτήτη 30/12/2026. Το πρώτο ακίνητο μένει χωρίς συνδρομή και
-- χωρίς κάρτα. Για λογαριασμούς που ανοίγουν από 01/01/2027 η δοκιμή δίνει τις
-- δυνατότητες του «Ιδιοκτήτης+» για ΕΝΑ ακίνητο. Ως τότε έδινε και τη χωρητικότητά
-- του (10), οπότε κανείς δεν συναντούσε συνδρομή όσο κρατούσε η δοκιμή.
--
-- ΚΑΝΕΙΣ ΔΕΝ ΧΑΝΕΙ Ο,ΤΙ ΤΟΥ ΕΙΠΑΜΕ: λογαριασμός με `created_at` πριν από την
-- `trial_one_property_from()` κρατά τα 10 ακίνητα ως το τέλος της δοκιμής του.
--
-- ΤΙ ΑΛΛΑΖΕΙ. Το σώμα της `public.user_plan_rank` (αυτούσιο από 20261221170000)
-- πάει στην `private.plan_rank_of(uuid, boolean)` με ερώτηση «μετρά και η δοκιμή;».
-- Η `user_plan_rank` δίνει ακριβώς ό,τι έδινε. ΜΟΝΟ η `enforce_property_limit`
-- ρωτά χωρίς τη δοκιμή, για νέους λογαριασμούς. Συνδρομή, δωρεάν μήνες, συνεργάτης,
-- ανταμοιβή γραφείου και θέσεις από πρόσκληση μετρούν όπως πριν.
--
-- Ο ίδιος κανόνας στην οθόνη: `propertyLimit`, lib/billing/entitlements.ts. Η
-- ημερομηνία είναι ίδια με το TRIAL_ONE_PROPERTY_FROM του lib/billing/plans.ts
-- (lib/billing/planRank.test.ts). Συμπεριφορά: scripts/db/second-property-probe.sql.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.trial_one_property_from()
returns timestamptz language sql immutable
set search_path = ''
as $$
  select timestamptz '2027-01-01 00:00:00+02';  -- TRIAL_ONE_PROPERTY_FROM, lib/billing/plans.ts
$$;
revoke all on function public.trial_one_property_from() from public, anon, authenticated;

create or replace function private.plan_rank_of(p_uid uuid, p_with_trial boolean)
returns int language plpgsql stable security definer set search_path = public as $$
declare
  v_plan text; v_comp_plan text; v_comp_until timestamptz;
  v_hold_plan text; v_hold_until timestamptz;
  v_status text; v_ends timestamptz; v_past_due timestamptz;
  v_trial_used timestamptz; v_created timestamptz; v_rank int := 0;
begin
  select plan, comp_plan, comp_until, trial_used_at, hold_plan, hold_until,
         subscription_status, mor_ends_at, mor_past_due_at
    into v_plan, v_comp_plan, v_comp_until, v_trial_used, v_hold_plan, v_hold_until,
         v_status, v_ends, v_past_due
    from billing_profiles where user_id = p_uid;

  -- ΑΚΥΡΩΜΕΝΗ ΚΑΙ ΛΗΓΜΕΝΗ: ΔΕΝ ΔΙΝΕΙ ΤΙΠΟΤΑ, ΟΣΟ ΚΙ ΑΝ ΓΡΑΦΕΙ Η ΣΤΗΛΗ.
  if v_status = 'cancelled' and v_ends is not null and v_ends <= now() then
    v_plan := 'free';
  end if;

  -- ΑΠΟΤΥΧΗΜΕΝΗ ΠΛΗΡΩΜΗ ΠΕΡΑ ΑΠΟ ΤΗ ΧΑΡΗ: ΟΥΤΕ ΑΥΤΗ ΔΙΝΕΙ ΤΙΠΟΤΑ.
  if v_status = 'past_due' and v_past_due is not null
     and v_past_due + make_interval(days => public.past_due_grace_days()) <= now() then
    v_plan := 'free';
  end if;

  v_rank := greatest(v_rank, public.plan_rank(v_plan));

  -- Δωρεάν μήνες (π.χ. από σύσταση φίλου).
  if v_comp_until is not null and v_comp_until > now() then
    v_rank := greatest(v_rank, public.plan_rank(v_comp_plan));
  end if;

  -- ΥΠΟΒΑΘΜΙΣΗ ΠΟΥ ΠΕΡΙΜΕΝΕΙ ΤΗΝ ΑΝΑΝΕΩΣΗ. Μόνο όσο η συνδρομή ζει.
  if coalesce(v_plan, 'free') <> 'free'
     and v_hold_until is not null and v_hold_until > now() then
    v_rank := greatest(v_rank, public.plan_rank(v_hold_plan));
  end if;

  -- ΤΟΠΙΚΗ ΔΟΚΙΜΗ, ΜΟΝΟ ΓΙΑ ΟΠΟΙΟΝ ΔΕΝ ΠΗΡΕ ΠΟΤΕ ΔΟΚΙΜΗ ΑΠΟ ΤΟΝ ΕΜΠΟΡΟ.
  if p_with_trial and v_trial_used is null then
    select created_at into v_created from auth.users where id = p_uid;
    -- Το μήκος από την πηγή του λογαριασμού (20261206120000): η έρευνα
    -- ιδιοκτητών δίνει `survey_trial_days()`, όλοι οι άλλοι `trial_days()`.
    if v_created is not null and v_created > now() - make_interval(days => public.trial_days_for(p_uid)) then
      v_rank := greatest(v_rank, public.plan_rank('owner'));
    end if;
  end if;

  -- Συνεργάτης → πάντα «Επαγγελματίας».
  if exists (select 1 from referral_partners rp where rp.user_id = p_uid) then
    v_rank := greatest(v_rank, public.plan_rank('agency'));
  end if;

  -- ΛΟΓΙΣΤΙΚΟ ΓΡΑΦΕΙΟ ΜΕ ΤΟΝ ΣΤΟΧΟ ΤΩΝ ΠΕΛΑΤΩΝ (20261221170000) → «Επαγγελματίας».
  -- Ανεβάζει μόνο τον ίδιο τον λογαριασμό του μέλους· τα δεδομένα κάθε πελάτη
  -- τα κρίνει πάντα το `user_plan_rank` του πελάτη.
  if private.firm_reward_earned(p_uid) then
    v_rank := greatest(v_rank, public.plan_rank('agency'));
  end if;

  return v_rank;
end;
$$;

alter function private.plan_rank_of(uuid, boolean) owner to postgres;
revoke all on function private.plan_rank_of(uuid, boolean) from public, anon, authenticated;

create or replace function public.user_plan_rank(p_uid uuid)
returns int language sql stable security definer set search_path = public as $$
  select private.plan_rank_of(p_uid, true);
$$;

comment on function public.user_plan_rank(uuid) is
  'Το επίπεδο πρόσβασης ενός λογαριασμού. Ακυρωμένη συνδρομή με mor_ends_at που πέρασε και past_due με mor_past_due_at παλαιότερο από past_due_grace_days() μετρούν ως free, χωρίς να περιμένουν γεγονός. Η τοπική δοκιμή ισχύει ΜΟΝΟ όσο δεν έχει σφραγιστεί το trial_used_at και κρατά trial_days_for(p_uid) ημέρες. Η κράτηση υποβάθμισης ανεβάζει μόνο λογαριασμό με ζωντανή συνδρομή. Συνεργάτης και μέλος γραφείου με τον στόχο πελατών (firm_reward_earned) έχουν τουλάχιστον «Επαγγελματίας».';

create or replace function public.enforce_property_limit() returns trigger
  language plpgsql security definer set search_path to 'public' as $$
declare
  v_count int;
  v_limit int;
  v_extra int;
  v_bonus int;
  v_created timestamptz;
begin
  select count(*) into v_count from user_properties where user_id = NEW.user_id;
  select created_at into v_created from auth.users where id = NEW.user_id;
  -- Για νέο λογαριασμό η δοκιμή δίνει δυνατότητες, όχι δεύτερο ακίνητο.
  v_limit := plan_max_properties(private.plan_rank_of(
    NEW.user_id, v_created is null or v_created < public.trial_one_property_from()));

  -- Τα επιπλέον προστίθενται ΜΟΝΟ σε πεπερασμένο όριο: το «απεριόριστο»
  -- (2147483647) συν οτιδήποτε ξεχειλίζει τον integer (20260811090000).
  if v_limit < 2147483647 then
    select coalesce(extra_properties, 0),
           case when bonus_properties_until is not null and bonus_properties_until > now()
                then coalesce(bonus_properties, 0) else 0 end
      into v_extra, v_bonus
      from billing_profiles where user_id = NEW.user_id;
    v_limit := v_limit + coalesce(v_extra, 0) + coalesce(v_bonus, 0);
  end if;

  if v_count >= v_limit then
    raise exception 'PROPERTY_LIMIT: Το πλάνο σου καλύπτει % ακίνητα. Πρόσθεσε ακίνητο ή αναβάθμισε.', v_limit
      using errcode = 'P0001';
  end if;
  return NEW;
end;
$$;
