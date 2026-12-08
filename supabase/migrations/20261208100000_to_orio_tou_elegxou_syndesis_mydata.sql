-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΟΡΙΟ ΤΟΥ «ΕΛΕΓΧΟΥ ΣΥΝΔΕΣΗΣ» myDATA (8/12/2026)
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: μέτρο ασφαλείας για τον έλεγχο σύνδεσης myDATA, απόφαση ιδιοκτήτη
-- 08.12.2026, πριν ανοίξει το myDATA στους χρήστες. Ο έλεγχος (ενέργεια `test`
-- της `mydata-sync`, PR #690) χρειάζεται σύνδεση και δεύτερο βήμα, αλλά η ΑΑΔΕ
-- φρενάρει ανά κλειδί και τίποτα δικό μας δεν σταματούσε έναν χρήστη να δοκιμάζει
-- πολλά διαφορετικά κλειδιά. Χωρίς όριο ο έλεγχος γίνεται μαντείο για κλεμμένα
-- κλειδιά.
--
-- ΤΟ ΟΡΙΟ (τα νούμερα έρχονται ως ορίσματα από τη συνάρτηση άκρου, μία πηγή):
--   · το πολύ N δοκιμές ανά χρήστη την ώρα·
--   · το πολύ M διαφορετικά ονόματα χρήστη ΑΑΔΕ ανά χρήστη το εικοσιτετράωρο·
--   · μετρά κάθε δοκιμή, ακόμη και την αποτυχημένη. Η άρνηση δεν μετρά.
--
-- ΤΙ ΦΥΛΑΓΕΤΑΙ: μόνο ο κατακερματισμός (sha256, 64 δεκαεξαδικά) του ονόματος,
-- αλατισμένος με τον χρήστη, μαζί με την ώρα. Ποτέ κλειδί, ποτέ όνομα. Σβήνεται μετά
-- από 48 ώρες (σε κάθε κλήση για τον ίδιο χρήστη και ωριαία με pg_cron).
--
-- ΠΡΟΣΒΑΣΗ: ιδιωτικό σχήμα, RLS χωρίς καμία πολιτική και κανένα δικαίωμα σε
-- anon/authenticated. Οι συναρτήσεις τρέχουν μόνο με τον ρόλο υπηρεσίας (τη
-- συνάρτηση άκρου). Ο μετρούμενος δεν φτάνει ούτε τον πίνακα ούτε τον μετρητή.
--
-- ΔΕΝ ΕΦΑΡΜΟΖΕΤΑΙ ΑΠΟ ΤΟ PR. Η συγχώνευση την ανεβάζει· αποφασίζει ο ιδιοκτήτης.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists private.mydata_test_attempts (
  id        bigserial   primary key,
  user_id   uuid        not null references auth.users (id) on delete cascade,
  name_hash text        not null check (name_hash ~ '^[0-9a-f]{64}$'),
  at        timestamptz not null default now()
);
create index if not exists mydata_test_attempts_user_at on private.mydata_test_attempts (user_id, at desc);
create index if not exists mydata_test_attempts_at on private.mydata_test_attempts (at);

alter table private.mydata_test_attempts enable row level security;
-- Καμία πολιτική: μόνο ο ρόλος υπηρεσίας (που προσπερνά το RLS) μέσω των συναρτήσεων.
revoke all on table private.mydata_test_attempts from public, anon, authenticated;
revoke all on sequence private.mydata_test_attempts_id_seq from public, anon, authenticated;
comment on table private.mydata_test_attempts is
  'Δοκιμές του ελέγχου σύνδεσης myDATA ανά χρήστη: κατακερματισμός ονόματος και ώρα. Ποτέ κλειδί. Σβήνεται μετά από 48 ώρες.';

-- ── Η ΠΥΛΗ ──────────────────────────────────────────────────────────────────
-- Μετρά τη δοκιμή και απαντά αν περνά. `retry_at`: πότε ελευθερώνεται θέση.
create or replace function public.mydata_test_gate(p_user uuid, p_name_hash text, p_max_attempts int, p_max_names int)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_attempts int; v_names int; v_retry timestamptz; v_known boolean;
begin
  if p_user is null then return json_build_object('allowed', false, 'reason', 'no_actor'); end if;
  if p_name_hash is null or p_name_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'name_hash must be 64 hex characters' using errcode = 'check_violation';
  end if;
  if p_max_attempts is null or p_max_attempts not between 1 and 100 or p_max_names is null or p_max_names not between 1 and 100 then
    raise exception 'limits out of range' using errcode = 'check_violation';
  end if;

  -- Μία δοκιμή τη φορά ανά χρήστη: δύο παράλληλες κλήσεις δεν περνούν το όριο.
  perform pg_advisory_xact_lock(hashtextextended('mydata_test_gate:' || p_user::text, 0));
  delete from private.mydata_test_attempts where user_id = p_user and at < v_now - interval '48 hours';

  -- 1. Δοκιμές την ώρα.
  select count(*) into v_attempts from private.mydata_test_attempts
   where user_id = p_user and at > v_now - interval '1 hour';
  if v_attempts >= p_max_attempts then
    select at + interval '1 hour' into v_retry from private.mydata_test_attempts
     where user_id = p_user and at > v_now - interval '1 hour'
     order by at asc offset (v_attempts - p_max_attempts) limit 1;
    return json_build_object('allowed', false, 'reason', 'attempts', 'retry_at', v_retry);
  end if;

  -- 2. Διαφορετικά ονόματα το εικοσιτετράωρο.
  select exists (select 1 from private.mydata_test_attempts
                  where user_id = p_user and name_hash = p_name_hash and at > v_now - interval '24 hours') into v_known;
  if not v_known then
    select count(distinct name_hash) into v_names from private.mydata_test_attempts
     where user_id = p_user and at > v_now - interval '24 hours';
    if v_names >= p_max_names then
      -- Θέση ελευθερώνεται όταν το παλιότερο όνομα βγει ολόκληρο από το παράθυρο.
      select last_at + interval '24 hours' into v_retry from (
        select max(at) as last_at from private.mydata_test_attempts
         where user_id = p_user and at > v_now - interval '24 hours'
         group by name_hash order by max(at) asc offset (v_names - p_max_names) limit 1
      ) t;
      return json_build_object('allowed', false, 'reason', 'names', 'retry_at', v_retry);
    end if;
  end if;

  insert into private.mydata_test_attempts (user_id, name_hash, at) values (p_user, p_name_hash, v_now);
  return json_build_object('allowed', true);
end $$;
revoke all on function public.mydata_test_gate(uuid, text, int, int) from public, anon, authenticated;
grant execute on function public.mydata_test_gate(uuid, text, int, int) to service_role;

-- ── ΚΑΘΑΡΙΣΜΑ ───────────────────────────────────────────────────────────────
create or replace function public.mydata_test_cleanup()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare v_n int;
begin
  delete from private.mydata_test_attempts where at < now() - interval '48 hours';
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.mydata_test_cleanup() from public, anon, authenticated;
grant execute on function public.mydata_test_cleanup() to service_role;

-- Ωριαία, αν υπάρχει pg_cron (όπως οι άλλες εργασίες· χωρίς αυτό το καθαρίζει η πύλη ανά χρήστη).
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    return;
  end if;
  if exists (select 1 from cron.job where jobname = 'mydata-test-cleanup') then
    perform cron.unschedule('mydata-test-cleanup');
  end if;
  perform cron.schedule('mydata-test-cleanup', '17 * * * *', $cron$ select public.mydata_test_cleanup(); $cron$);
end $$;
