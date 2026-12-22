-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΧΩΝΙ ΤΗΣ ΕΓΓΡΑΦΗΣ ΜΕΤΡΑΕΙ ΚΑΙ ΤΗΝ ΠΡΩΤΗ ΣΕΛΙΔΑ ΤΗΣ ΕΠΙΣΚΕΨΗΣ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Μέτρηση εγκεκριμένη από τον
-- ιδιοκτήτη (22/12/2026): ποιο κοινό φέρνει εγγραφές (ιδιοκτήτες, λογιστές,
-- ενοικιαστές, οδηγοί, αγγλικά). Ως τώρα το χωνί ήξερε την πηγή κίνησης και
-- το `?from=` του κουμπιού, όχι από ποια ομάδα σελίδων ξεκίνησε η επίσκεψη·
-- χωρίς αυτό το σχέδιο ανάπτυξης δεν μπορούσε να κριθεί. Πηγή: ανάγνωση του
-- lib/analytics/signupPage.ts· όχι νόμος ή ΦΕΚ. Ίδιο μοτίβο με την
-- 20261113163700 (σημείο εισόδου).
--
-- ΤΙ ΑΛΛΑΖΕΙ. Μία νέα διάσταση `page` με κλειστό κατάλογο (home, owner,
-- accountant, tenant, guide, en, other), μέσα στο πρωτεύον κλειδί. Η
-- `count_signup_step` παίρνει έκτη παράμετρο `p_page` με προεπιλογή 'other',
-- ώστε ο κώδικας που στέλνει πέντε (και ο διακομιστής του app/auth/callback)
-- να συνεχίζει να μετρά. Ό,τι υπάρχει ήδη στον πίνακα γίνεται 'other'. Η
-- `metrics_admin` δίνει και `by_page` για την οθόνη του διαχειριστή.
--
-- ΤΙ ΔΕΝ ΑΛΛΑΖΕΙ. Μόνο μετρητές ανά ημέρα· καμία διαδρομή, κανένα query,
-- κανένας referrer, κανένα αναγνωριστικό, τίποτα στη συσκευή και τίποτα
-- δεμένο με λογαριασμό. Η εφαρμογή στέλνει ΜΟΝΟ λέξη του καταλόγου και σελίδα
-- με μυστικό στη διεύθυνση (σύνδεσμος λογιστή, πύλη ενοικιαστή) γίνεται
-- 'other' πριν φύγει. Ίδιο ταβάνι 1.000 ανά γραμμή και ημέρα, ίδιο όριο 600
-- κλήσεων το λεπτό, ίδια RLS χωρίς πολιτική, ίδια δικαιώματα. Η πόρτα της
-- `metrics_admin` μένει ίδια: app_admins με δεύτερο βήμα.
--
-- ΚΑΙ ΟΛΑ ΤΑ ΒΗΜΑΤΑ ΚΑΙ ΟΙ ΠΗΓΕΣ ΤΗΣ 20261221150000. Η `create or replace`
-- ξαναγράφει ΟΛΗ τη συνάρτηση· το lib/analytics/signupFunnel.test.ts
-- κοκκινίζει αν η τελευταία γραφή χάσει βήμα, πηγή, είσοδο ή σελίδα.
--
-- ΓΙΑΤΙ ΣΒΗΝΕΤΑΙ Η ΥΠΟΓΡΑΦΗ ΤΩΝ ΠΕΝΤΕ. Με δύο συναρτήσεις (πέντε και έξι με
-- προεπιλογή) η κλήση με πέντε θα ήταν διφορούμενη («function is not unique»).
--
-- ΣΕΙΡΑ ΑΝΑΠΤΥΞΗΣ. Πρώτα η μετανάστευση, μετά η εφαρμογή (η supabase-deploy.yml
-- την εφαρμόζει με το push στο main). Αν η εφαρμογή στείλει `p_page` πριν από
-- αυτήν, το PostgREST δεν βρίσκει συνάρτηση και ο πελάτης καταπίνει το σφάλμα:
-- χάνεται ένας μετρητής, η εγγραφή δεν επηρεάζεται.
--
-- ΙΔΙΟΔΥΝΑΜΗ. `add column if not exists`, `drop constraint if exists` πριν από
-- κάθε προσθήκη, `drop function if exists`, `create or replace`.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.signup_funnel add column if not exists page text not null default 'other';

alter table public.signup_funnel drop constraint if exists signup_funnel_page_check;
alter table public.signup_funnel add constraint signup_funnel_page_check check (page in (
            'home', 'owner', 'accountant', 'tenant', 'guide', 'en', 'other'));

alter table public.signup_funnel drop constraint if exists signup_funnel_pkey;
alter table public.signup_funnel add constraint signup_funnel_pkey
  primary key (day, step, source, in_app, mobile, entry, page);

comment on column public.signup_funnel.page is
  'Ομάδα της πρώτης σελίδας της επίσκεψης, από κλειστό κατάλογο (lib/analytics/signupPage.ts). Λέξη καταλόγου, όχι διαδρομή.';

alter table public.signup_funnel enable row level security;
revoke all on table public.signup_funnel from public, anon, authenticated;

drop function if exists public.count_signup_step(text, text, boolean, boolean, text);

create or replace function public.count_signup_step(
  p_step text, p_source text, p_in_app boolean, p_mobile boolean, p_entry text default 'other', p_page text default 'other'
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_minute timestamptz := date_trunc('minute', now());
  v_n integer;
begin
  if p_step not in ('view', 'google', 'app_note', 'chrome', 'invalid', 'submit', 'sent', 'error',
                    'confirmed', 'elsewhere', 'continued')
     or p_source not in ('instagram', 'facebook', 'linkedin', 'tiktok', 'youtube', 'x', 'google', 'search',
                         'ai', 'internal', 'direct', 'other')
     or p_entry is null
     or p_entry not in ('home', 'guide', 'calculator', 'pricing', 'other')
     or p_page is null
     or p_page not in ('home', 'owner', 'accountant', 'tenant', 'guide', 'en', 'other')
     or p_in_app is null or p_mobile is null then
    return;
  end if;

  -- Όριο ρυθμού: πάνω από 600 κλήσεις το λεπτό, για όλους μαζί, δεν μετρούν.
  insert into private.signup_funnel_minute as m (minute, n) values (v_minute, 1)
  on conflict (minute) do update set n = m.n + 1
  returning n into v_n;
  if v_n > 600 then
    return;
  end if;
  delete from private.signup_funnel_minute where minute < v_minute - interval '1 hour';

  insert into public.signup_funnel as f (day, step, source, in_app, mobile, entry, page, n)
  values ((now() at time zone 'Europe/Athens')::date, p_step, p_source, p_in_app, p_mobile, p_entry, p_page, 1)
  on conflict (day, step, source, in_app, mobile, entry, page)
  -- Ταβάνι ανά γραμμή και ημέρα, όπως στην 20260930140000.
  do update set n = f.n + 1 where f.n < 1000;
end;
$function$;

-- Ίδια δικαιώματα με την 20261221150000, στη νέα υπογραφή.
revoke execute on function public.count_signup_step(text, text, boolean, boolean, text, text) from public;
grant execute on function public.count_signup_step(text, text, boolean, boolean, text, text) to anon, authenticated, service_role;

-- ── Η ΟΘΟΝΗ ΤΟΥ ΔΙΑΧΕΙΡΙΣΤΗ: ΙΔΙΑ ΣΥΝΑΡΤΗΣΗ ΜΕ ΤΗΝ 20261221120000 ΚΑΙ `by_page` ──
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
    select f.day, f.step, f.source, f.entry, f.page, f.n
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
          from (select sf.entry, sf.step, sum(sf.n)::integer as n from sf group by 1, 2) t), '[]'::jsonb),
      'by_page', coalesce((
        select jsonb_agg(jsonb_build_object('page', t.page, 'step', t.step, 'n', t.n) order by t.page, t.step)
          from (select sf.page, sf.step, sum(sf.n)::integer as n from sf group by 1, 2) t), '[]'::jsonb)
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
  'Οι μετρήσεις για τον διαχειριστή μέσα στην εφαρμογή: στιγμή, εβδομάδες, χωνιά (και πρώτη σελίδα, 20261222170000), πακέτα, προσκλήσεις. Μόνο πλήθη. Εκτελεί ο authenticated, περνά μόνο όποιος είναι στο app_admins με δεύτερο βήμα.';

revoke all on function public.metrics_admin(integer) from public, anon, service_role;
grant execute on function public.metrics_admin(integer) to authenticated;
