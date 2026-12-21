-- ═══════════════════════════════════════════════════════════════════════════
-- ΟΙ ΜΕΤΡΗΣΕΙΣ ΦΑΙΝΟΝΤΑΙ ΣΤΟΝ ΔΙΑΧΕΙΡΙΣΤΗ, ΜΕΣΑ ΣΤΗΝ ΕΦΑΡΜΟΓΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΕΓΚΡΙΣΗ ΙΔΙΟΚΤΗΤΗ, 21/12/2026: «πρώτα η μέτρηση». Υποδομή μέτρησης: μία
-- συνάρτηση ανάγνωσης. Κανένας νέος πίνακας, καμία νέα πολιτική, καμία αλλαγή
-- σε δεδομένα χρήστη.
--
-- ΤΙ ΕΛΕΙΠΕ. Οι μετρήσεις (metrics_snapshot, metrics_weekly, 20261020150000·
-- metrics_value_funnel, 20261214120000) εκτελούνται μόνο από τον service_role,
-- δηλαδή μόνο από το `npm run metrics:report` σε υπολογιστή με το κλειδί της
-- υπηρεσίας. Ο ιδιοκτήτης δεν τις έβλεπε ποτέ από το τηλέφωνο. Και τρία
-- πράγματα δεν τα έδινε καμία: το χωνί της σελίδας εγγραφής ανά βήμα, πηγή και
-- σημείο εισόδου (signup_funnel), τα πακέτα (billing_profiles) και οι
-- προσκλήσεις (referrals).
--
-- ── ΠΟΙΟΣ ΤΗΝ ΕΚΤΕΛΕΙ ─────────────────────────────────────────────────────
-- Μόνο ο `authenticated`· revoke από public, anon και service_role. ΠΡΩΤΑ ο ίδιος
-- κανόνας με τον κατάλογο διαχειριστών, όπως τον διαβάζει το
-- app/api/billing/diagnostic/route.ts με τον πελάτη του χρήστη:
--   · `app_admins_self`: γραμμή με `email = auth.jwt() ->> 'email'`·
--   · `mfa_app_admins` (restrictive): `private.mfa_satisfied()`, δηλαδή aal2
--     ή καμία επαληθευμένη συσκευή.
-- Αλλιώς σφάλμα 42501, χωρίς καμία λέξη για τα δεδομένα. Η συνάρτηση είναι
-- security definer γιατί καλεί τις μετρήσεις του service_role και διαβάζει
-- πίνακες χωρίς δικαίωμα για τον περιηγητή· η πόρτα είναι ο έλεγχος αυτός.
--
-- ── ΤΙ ΒΓΑΙΝΕΙ ────────────────────────────────────────────────────────────
-- Μόνο πλήθη. Κανένα αναγνωριστικό, κανένα email, κανένα ποσό ανά χρήστη. Οι
-- λογαριασμοί του app_admins βγαίνουν έξω, όπως σε κάθε μέτρηση.
--   snapshot      metrics_snapshot()
--   weekly        metrics_weekly(p_weeks)
--   value_funnel  metrics_value_funnel(p_weeks)
--   signup        signup_funnel: εβδομάδα × βήμα, πηγή × βήμα, είσοδος × βήμα
--   billing       πλήθος ανά πακέτο, πληρωμένοι, δωρεάν μήνες, σε αναμονή,
--                 δοκιμαστές· και ανά εβδομάδα οι λογαριασμοί με γεγονός
--                 checkout_started, trial_started, subscription_started
--   referral      ανά εβδομάδα εγγραφής του φίλου: εγγραφές με πρόσκληση,
--                 πόσοι ενεργοποιήθηκαν, πόσοι πληρώνουν
-- p_weeks: 1 έως 52, όπως στο scripts/metrics-report.ts.
--
-- Δοκιμή σε πραγματικό Postgres: scripts/db/metrics-admin-probe.sql.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.metrics_admin(p_weeks integer default 12)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Athens')::date;
  v_weeks integer := greatest(1, least(coalesce(p_weeks, 12), 52));
  v_from  date;
  v_out   jsonb;
begin
  -- Η ΠΟΡΤΑ: ο ίδιος κανόνας με τις πολιτικές app_admins_self και mfa_app_admins.
  if not exists (
    select 1 from public.app_admins a
     where a.email = (auth.jwt() ->> 'email')
  ) or not (select private.mfa_satisfied()) then
    raise exception 'μόνο για διαχειριστές' using errcode = '42501';
  end if;

  v_from := date_trunc('week', v_today)::date - 7 * (v_weeks - 1);

  with excluded as (
    select u.id
      from auth.users u
      join public.app_admins a on lower(a.email) = lower(u.email)
  ), sf as (
    select f.day, f.step, f.source, f.entry, f.n
      from public.signup_funnel f
     where f.day >= v_from
  ), bp as (
    select b.*
      from public.billing_profiles b
     where not exists (select 1 from excluded x where x.id = b.user_id)
  ), ev as (
    select date_trunc('week', (e.created_at at time zone 'Europe/Athens')::date)::date as w,
           e.event, e.user_id
      from public.product_events e
     where e.event in ('checkout_started', 'trial_started', 'subscription_started')
       and (e.created_at at time zone 'Europe/Athens')::date >= v_from
       and not exists (select 1 from excluded x where x.id = e.user_id)
  ), rf as (
    select date_trunc('week', (r.created_at at time zone 'Europe/Athens')::date)::date as w,
           r.activated_at, r.paid_seen_at
      from public.referrals r
     where (r.created_at at time zone 'Europe/Athens')::date >= v_from
       and not exists (select 1 from excluded x where x.id = r.referred_user_id)
  ), weeks as (
    select g::date as w
      from generate_series(v_from, date_trunc('week', v_today)::date, interval '7 days') g
  )
  select jsonb_build_object(
    'generated_on', v_today,
    'weeks', v_weeks,
    'snapshot', (select to_jsonb(s) from public.metrics_snapshot() s limit 1),
    'weekly', coalesce((select jsonb_agg(to_jsonb(w) order by w.week_start desc) from public.metrics_weekly(v_weeks) w), '[]'::jsonb),
    'value_funnel', coalesce((select jsonb_agg(to_jsonb(v) order by v.week_start desc) from public.metrics_value_funnel(v_weeks) v), '[]'::jsonb),
    'signup', jsonb_build_object(
      'weekly', coalesce((
        select jsonb_agg(jsonb_build_object('week_start', t.w, 'step', t.step, 'n', t.n) order by t.w desc, t.step)
          from (select date_trunc('week', sf.day)::date as w, sf.step, sum(sf.n)::integer as n
                  from sf group by 1, 2) t), '[]'::jsonb),
      'by_source', coalesce((
        select jsonb_agg(jsonb_build_object('source', t.source, 'step', t.step, 'n', t.n) order by t.source, t.step)
          from (select sf.source, sf.step, sum(sf.n)::integer as n from sf group by 1, 2) t), '[]'::jsonb),
      'by_entry', coalesce((
        select jsonb_agg(jsonb_build_object('entry', t.entry, 'step', t.step, 'n', t.n) order by t.entry, t.step)
          from (select sf.entry, sf.step, sum(sf.n)::integer as n from sf group by 1, 2) t), '[]'::jsonb)
    ),
    'billing', jsonb_build_object(
      'by_plan', coalesce((
        select jsonb_agg(jsonb_build_object('plan', t.plan, 'n', t.n) order by t.n desc, t.plan)
          from (select coalesce(nullif(bp.plan, ''), 'free') as plan, count(*)::integer as n
                  from bp group by 1) t), '[]'::jsonb),
      'paid', (select count(*) from bp
                where bp.mor_subscription_id is not null
                  and bp.mor_revoked_at is null
                  and bp.subscription_status in ('active', 'past_due'))::integer,
      'on_trial', (select count(*) from bp
                    where bp.mor_subscription_id is not null
                      and bp.mor_revoked_at is null
                      and bp.subscription_status = 'on_trial')::integer,
      'comp', (select count(*) from bp
                where bp.comp_plan is not null
                  and (bp.comp_until is null or bp.comp_until > now()))::integer,
      'hold', (select count(*) from bp
                where bp.hold_plan is not null
                  and (bp.hold_until is null or bp.hold_until > now()))::integer,
      'testers', (select count(*) from bp where bp.tester_since is not null)::integer,
      'trial_ever', (select count(*) from bp where bp.trial_used_at is not null)::integer,
      'weekly', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'week_start', wk.w,
                 'checkout_started', (select count(distinct ev.user_id) from ev where ev.w = wk.w and ev.event = 'checkout_started'),
                 'trial_started', (select count(distinct ev.user_id) from ev where ev.w = wk.w and ev.event = 'trial_started'),
                 'subscription_started', (select count(distinct ev.user_id) from ev where ev.w = wk.w and ev.event = 'subscription_started'))
               order by wk.w desc)
          from weeks wk), '[]'::jsonb)
    ),
    'referral', jsonb_build_object(
      'weekly', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'week_start', wk.w,
                 'invited', (select count(*) from rf where rf.w = wk.w),
                 'activated', (select count(*) from rf where rf.w = wk.w and rf.activated_at is not null),
                 'paid', (select count(*) from rf where rf.w = wk.w and rf.paid_seen_at is not null))
               order by wk.w desc)
          from weeks wk), '[]'::jsonb)
    )
  ) into v_out;

  return v_out;
end;
$$;

comment on function public.metrics_admin(integer) is
  'Οι μετρήσεις για τον διαχειριστή μέσα στην εφαρμογή: στιγμή, εβδομάδες, χωνιά, πακέτα, προσκλήσεις. Μόνο πλήθη. Εκτελεί ο authenticated, περνά μόνο όποιος είναι στο app_admins με δεύτερο βήμα (20261221120000).';

revoke all on function public.metrics_admin(integer) from public, anon, service_role;
grant execute on function public.metrics_admin(integer) to authenticated;
