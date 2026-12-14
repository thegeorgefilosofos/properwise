-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΧΩΝΙ ΤΗΣ ΑΞΙΑΣ: ΕΠΙΣΚΕΨΗ → ΕΓΓΡΑΦΗ → ΠΡΩΤΟ ΑΚΙΝΗΤΟ → ΠΡΩΤΟ Ε2 → ΝΟΑ
-- ─────────────────────────────────────────────────────────────────────────
-- ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ, 14/12/2026: να φαίνεται πόσοι φτάνουν σε κάθε σκαλί ως
-- την πρώτη εξαγωγή του Ε2 και την πρώτη ερώτηση στη Νόα. Κανένας νέος πίνακας,
-- καμία νέα πολιτική: όλα γράφονται στο `product_events` (20261020170000), που
-- έχει ήδη RLS χωρίς permissive πολιτική και χωρίς κανένα δικαίωμα για anon και
-- authenticated. Ο περιηγητής γράφει μόνο μέσω της `log_event`, στο δικό του
-- auth.uid(), χωρίς να διαβάζει καμία γραμμή. Το χωνί το διαβάζει μόνο ο
-- service_role.
--
-- ── 1. ΜΙΑ ΦΟΡΑ ΑΝΑ ΛΟΓΑΡΙΑΣΜΟ ─────────────────────────────────────────────
-- Το νέο `e2_exported` το γράφει η app/api/e2/export σε κάθε λήψη· το σκαλί
-- όμως είναι «το ΠΡΩΤΟ Ε2». Μοναδικό ευρετήριο ανά λογαριασμό, όπως το
-- `product_events_signup_once_idx` της εγγραφής: η `log_event` και η
-- `log_event_for` κάνουν ήδη `on conflict do nothing` (χωρίς στόχο, άρα πιάνει
-- και μερικό ευρετήριο), οπότε η επανάληψη απλώς δεν γράφεται, χωρίς σφάλμα.
-- Το γεγονός είναι νέο, ο πίνακας δεν έχει ακόμη τέτοια γραμμή: το ευρετήριο
-- στήνεται χωρίς να σβηστεί τίποτα.
--
-- ΤΟ `property_added` ΔΕΝ ΠΑΙΡΝΕΙ ΕΥΡΕΤΗΡΙΟ ΚΑΙ ΚΑΜΙΑ ΓΡΑΜΜΗ ΔΕΝ ΣΒΗΝΕΤΑΙ. Ο
-- οδηγός το στέλνει κάθε φορά που τα ακίνητα γίνονται ένα, οπότε η παραγωγή
-- μπορεί να έχει ήδη επαναλήψεις και το `create unique index` θα έσκαγε. Το
-- σβήσιμό τους ΔΕΝ είναι ουδέτερο: η metrics_weekly (20261020150000) μετρά
-- ΚΑΘΕ γραμμή του product_events ως μέρα δραστηριότητας για το D1/D7/D30, άρα
-- θα ξανάγραφε την ιστορική επιστροφή. Το «μία φορά» του πρώτου ακινήτου το
-- κρατά εδώ η μέτρηση: το σκαλί ρωτά «υπάρχει», δηλαδή μετρά λογαριασμούς,
-- όσες γραμμές κι αν έχει ο καθένας.
--
-- ── 2. Η ΣΥΝΑΡΤΗΣΗ ΤΟΥ ΧΩΝΙΟΥ ─────────────────────────────────────────────
-- Οι ορισμοί είναι της metrics_funnel (20261031100000), ώστε τα δύο χωνιά να
-- συγκρίνονται: εβδομάδα Δευτέρας–Κυριακής σε ώρα Ελλάδας, κοόρτη οι
-- λογαριασμοί που γράφτηκαν μέσα στην εβδομάδα, χωρίς τους app_admins.
--
--   ΕΠΙΣΚΕΨΕΙΣ   ανοίγματα της σελίδας εγγραφής (signup_funnel, βήμα 'view'),
--                ανώνυμα. Οι επισκέψεις όλου του site είναι στο Vercel Web
--                Analytics, όταν ενεργοποιηθεί στο έργο.
--   ΕΓΓΡΑΦΕΣ     λογαριασμοί της εβδομάδας (auth.users.created_at).
--   ΑΚΙΝΗΤΟ      έχουν ακίνητο ή γεγονός property_added, όπως στη
--                metrics_funnel· και όσοι έχουν second_property_added ή
--                e2_exported, που δεν γίνονται χωρίς ακίνητο. Χωρίς αυτά, όποιος
--                πέρασε δύο ακίνητα μαζί από το Ε9 και μετά τα έσβησε θα
--                έβγαινε στο Ε2 χωρίς να είναι στο «Ακίνητο» (πάνω από 100%).
--   Ε2           γεγονός e2_exported. Γράφεται από 14/12/2026· όσοι κατέβασαν
--                Ε2 πριν από αυτό δεν φαίνονται (κάτω όριο).
--   ΝΟΑ          έστω ένα assistant_asked.
--
-- Μόνο πλήθη ανά εβδομάδα: κανένα αναγνωριστικό, κανένα email, κανένα ποσό.
-- Ιδιοδύναμη: ξανατρέχει χωρίς σφάλμα (scripts/db-replay.sh). Δοκιμή σε
-- πραγματικό Postgres: scripts/db/product-events-once-probe.sql.
-- ═══════════════════════════════════════════════════════════════════════════

create unique index if not exists product_events_e2_once_idx
  on public.product_events (user_id)
  where event = 'e2_exported';

create or replace function public.metrics_value_funnel(p_weeks integer default 12)
returns table (
  week_start     date,
  visits         integer,
  signups        integer,
  with_property  integer,
  e2_exported    integer,
  asked_noa      integer
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Europe/Athens')::date;
  v_weeks integer := greatest(1, least(coalesce(p_weeks, 12), 104));
  v_from  date;
begin
  if to_regclass('public.product_events') is null then
    raise exception 'λείπει ο πίνακας public.product_events (20261020170000)';
  end if;
  if to_regclass('public.signup_funnel') is null then
    raise exception 'λείπει ο πίνακας public.signup_funnel (20260930140000)';
  end if;
  v_from := date_trunc('week', v_today)::date - 7 * (v_weeks - 1);

  return query
  with excluded as (
    select u.id
      from auth.users u
      join public.app_admins a on lower(a.email) = lower(u.email)
  ), cohort as (
    select u.id as user_id,
           date_trunc('week', (u.created_at at time zone 'Europe/Athens')::date)::date as w
      from auth.users u
     where (u.created_at at time zone 'Europe/Athens')::date >= v_from
       and not exists (select 1 from excluded x where x.id = u.id)
  ), steps as (
    select c.user_id, c.w,
           (exists (select 1 from public.user_properties up where up.user_id = c.user_id)
             or exists (select 1 from public.product_events e where e.user_id = c.user_id
                          and e.event in ('property_added', 'second_property_added', 'e2_exported'))) as has_property,
           exists (select 1 from public.product_events e where e.user_id = c.user_id and e.event = 'e2_exported') as has_e2,
           exists (select 1 from public.product_events e where e.user_id = c.user_id and e.event = 'assistant_asked') as has_noa
      from cohort c
  ), weeks as (
    select g::date as w
      from generate_series(v_from, date_trunc('week', v_today)::date, interval '7 days') g
  )
  select
    wk.w,
    (select coalesce(sum(f.n), 0)
       from public.signup_funnel f
      where f.step = 'view' and f.day >= wk.w and f.day < wk.w + 7)::integer,
    count(s.user_id)::integer,
    count(s.user_id) filter (where s.has_property)::integer,
    count(s.user_id) filter (where s.has_e2)::integer,
    count(s.user_id) filter (where s.has_noa)::integer
  from weeks wk
  left join steps s on s.w = wk.w
  group by wk.w
  order by wk.w desc;
end;
$$;

comment on function public.metrics_value_funnel(integer) is
  'Χωνί της αξίας ανά εβδομάδα: επισκέψεις σελίδας εγγραφής, εγγραφές· από αυτούς πόσοι έχουν ακίνητο, κατέβασαν Ε2, ρώτησαν τη Νόα. Μόνο πλήθη, μόνο service_role. Ορισμοί στη μετανάστευση 20261214120000.';

revoke all on function public.metrics_value_funnel(integer) from public, anon, authenticated;
grant execute on function public.metrics_value_funnel(integer) to service_role;
