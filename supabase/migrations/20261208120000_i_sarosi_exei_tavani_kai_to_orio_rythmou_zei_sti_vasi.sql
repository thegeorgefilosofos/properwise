-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΣΑΡΩΣΗ ΕΧΕΙ ΜΗΝΙΑΙΟ ΤΑΒΑΝΙ ΣΕ ΚΑΘΕ ΠΑΚΕΤΟ ΚΑΙ ΤΟ ΟΡΙΟ ΡΥΘΜΟΥ ΖΕΙ ΣΤΗ ΒΑΣΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ. Ελεγχος κώδικα 10.12.2026 στη διαδρομή /api/anthropic (ευρήματα β, γ)
-- και απόφαση ιδιοκτήτη 10.12.2026: «να διορθωθεί». Καμία πηγή δικαίου
-- (ΦΕΚ, νόμος, ΑΑΔΕ) δεν αφορά αυτή την αλλαγή· είναι όριο κόστους του
-- παρόχου AI.
--
-- ΤΟ ΣΦΑΛΜΑ (β). Η `ai_plan_limits()` (20261003100000) έδινε στη σάρωση
--     'scan', jsonb_build_array(5, null, null, null, null)
-- δηλαδή κανένα μηνιαίο όριο σε κανένα πληρωμένο πακέτο. Ο λογαριασμός των
-- 4,99€ σάρωνε με μόνο φράγμα το όριο ανά λεπτό (20), ως 864.000 εικόνες τον
-- μήνα στο ίδιο μοντέλο με το κλειδί μας.
--
-- ΤΟ ΣΦΑΛΜΑ (γ). Το όριο ανά λεπτό και ανά ημέρα ΟΛΩΝ των αιτημάτων του
-- /api/anthropic μετριόταν σε δύο `Map` στη μνήμη της διαδρομής. Σε serverless
-- κάθε στιγμιότυπο έχει τη δική του μνήμη: με Ν στιγμιότυπα το όριο ήταν Ν
-- φορές μεγαλύτερο και μηδενιζόταν σε κάθε κρύα εκκίνηση.
--
-- ΤΙ ΑΛΛΑΖΕΙ.
--   1. `ai_plan_limits()`: η σάρωση παίρνει ταβάνι σε κάθε βαθμό
--      (free 5, solo 100, owner 250, agency 800, office 2100) και μπαίνουν τα
--      `req_minute` (20) και `req_day` ανά βαθμό (150, 150, 150, 400, 400·
--      απόφαση ιδιοκτήτη 10.12.2026: τα επαγγελματικά πακέτα κάνουν μαζικές
--      εισαγωγές) του φράγματος ρυθμού. Ολα τα
--      άλλα νούμερα μένουν ίδια. Οι αριθμοί ΔΕΝ είναι γραμμένοι με το χέρι:
--      τους παράγει το lib/billing/aiLimits.ts (SCAN_LIMITS από την τιμή του
--      πακέτου, MAX_PER_MINUTE, REQUESTS_PER_DAY) και το
--      lib/billing/aiLimitsSql.test.ts κοκκινίζει αν αποκλίνουν.
--      Οι `take_scan_unit` (20261112170000) και `bump_scan_usage` δεν
--      αλλάζουν: διαβάζουν ήδη `v_cap->'scan'->>βαθμός` και το `null` ήταν
--      ο μόνος λόγος που δεν έκοβαν. Το ίδιο ατομικό `insert … on conflict …
--      do update … where` που κρατά τις ερωτήσεις κρατά πλέον και τη σάρωση.
--   2. `ai_request_rate`: ένας μετρητής ανά χρήστη (λεπτό, ημέρα Αθήνας), ΚΟΙΝΟΣ
--      για όλα τα στιγμιότυπα. Ιδιο σχήμα με την `ai_usage` (20260724093000).
--   3. `take_ai_request_slot(p_uid)`: ατομική κράτηση μιας θέσης, με τον ίδιο
--      τρόπο που η `take_ai_unit` κρατά μονάδα: ο μετρητής ανεβαίνει ΜΟΝΟ αν
--      έχει χώρο (`where … < όριο`), άρα δύο ταυτόχρονα αιτήματα δεν περνούν
--      και τα δύο το τελευταίο. Η άρνηση δεν γράφει τίποτα. Χωρίς επιστροφή:
--      μετρά ΠΡΟΣΠΑΘΕΙΕΣ, όπως το `Map` που αντικαθιστά.
--
-- RLS ΚΑΙ ΔΙΚΑΙΩΜΑΤΑ. Ο `ai_request_rate` έχει RLS ενεργή και ΚΑΜΙΑ πολιτική,
-- κανένα δικαίωμα σε `public`, `anon`, `authenticated`
-- (scripts/guard-service-only-tables.mjs). Τον γράφει μόνο η
-- `take_ai_request_slot`, SECURITY DEFINER με κλειδωμένο `search_path`, που
-- εκτελείται ΜΟΝΟ από `service_role`: ο χρήστης περνά ως `p_uid` από τη
-- συνεδρία στη διαδρομή, ποτέ από το σώμα. Ενας πελάτης που θα την καλούσε
-- απευθείας θα μπορούσε να γεμίσει το όριο άλλου χρήστη· γι' αυτό δεν μπορεί.
--
-- ΙΔΙΟΔΥΝΑΜΗ. `create or replace` με ίδια υπογραφή για την `ai_plan_limits`,
-- `create table if not exists`, `revoke`/`grant` που ξανατρέχουν.
-- Η απόδειξη: scripts/db/rls-probe.sql (ταβάνι σάρωσης συνδρομητή, φράγμα
-- ρυθμού χωρίς ίχνος στην άρνηση, κανένας πελάτης) και scripts/db-replay.sh.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Τα όρια ───────────────────────────────────────────────────────────
create or replace function public.ai_plan_limits()
returns jsonb language sql immutable
set search_path = public
as $$
  -- Σειρά βαθμών: free, solo, owner, agency, office (PLAN_RANK_ORDER).
  -- Σάρωση: μηνιαίο ταβάνι σε κάθε βαθμό (SCAN_LIMITS). Το `trial_scan` κόβει
  -- κάθε ανυψωμένο επίπεδο χωρίς πληρωμή, όπως τα `trial_day` και
  -- `trial_month` τις ερωτήσεις. `req_minute` / `req_day`: το φράγμα ρυθμού
  -- όλων των αιτημάτων (take_ai_request_slot).
  select jsonb_build_object(
    'per_minute',   20,
    'day',          jsonb_build_array(0, 10, 20, 50, 150),
    'month',        jsonb_build_array(0, 30, 60, 150, 500),
    'scan',         jsonb_build_array(5, 100, 250, 800, 2100),
    'trial_day',    7,
    'trial_month',  20,
    'trial_scan',   30,
    'tester_day',   30,
    'tester_month', 30,
    'pool',         2000,
    'req_minute',   20,
    'req_day',      jsonb_build_array(150, 150, 150, 400, 400)
  )
$$;

comment on function public.ai_plan_limits() is
  'Τα όρια της Νόας, της σάρωσης και του φράγματος ρυθμού ανά βαθμό πακέτου. Ταυτόσημα με το lib/billing/aiLimits.ts· το aiLimitsSql.test.ts τα αντιπαραβάλλει.';

revoke all on function public.ai_plan_limits() from public, anon;
grant execute on function public.ai_plan_limits() to authenticated, service_role;

-- ── 2. Ο κοινός μετρητής ρυθμού ─────────────────────────────────────────
create table if not exists public.ai_request_rate (
  user_id       uuid        primary key references auth.users(id) on delete cascade,
  minute_bucket timestamptz not null,
  minute_count  integer     not null default 0,
  day           date        not null,
  day_count     integer     not null default 0
);
-- ΧΩΡΙΣ `updated_at`: η στήλη θέλει σκανδάλη (20260819170000) και εδώ δεν
-- λέει τίποτα που να μην το λένε ήδη τα `minute_bucket` και `day`.

alter table public.ai_request_rate enable row level security;
-- Καμία πολιτική και κανένα δικαίωμα σε ρόλο πελάτη: τον γράφει μόνο η
-- SECURITY DEFINER από κάτω (scripts/guard-service-only-tables.mjs).
revoke all on table public.ai_request_rate from public, anon, authenticated;

comment on table public.ai_request_rate is
  'Το φράγμα ρυθμού του /api/anthropic ανά χρήστη (λεπτό, ημέρα Αθήνας), κοινό για όλα τα στιγμιότυπα. Μόνο υπηρεσία, μέσω take_ai_request_slot.';

-- ── 3. Η κράτηση μιας θέσης ─────────────────────────────────────────────
create or replace function public.take_ai_request_slot(p_uid uuid)
returns json language plpgsql security definer set search_path to 'public' as $$
declare
  v_now  timestamptz := now();
  v_min  timestamptz := date_trunc('minute', v_now);
  v_day  date        := (v_now at time zone 'Europe/Athens')::date;
  v_lim  jsonb       := public.ai_plan_limits();
  v_lmin integer     := (v_lim->>'req_minute')::integer;
  v_rank integer;
  v_lday integer;
  v_minc integer;
  v_dayc integer;
  v_cur  record;
begin
  if p_uid is null then
    return json_build_object('allowed', false, 'reason', 'auth');
  end if;

  -- ΤΟ ΗΜΕΡΗΣΙΟ ΑΠΟ ΤΟΝ ΒΑΘΜΟ ΤΟΥ ΠΑΚΕΤΟΥ, με τον ίδιο βοηθό που διαβάζουν οι
  -- take_ai_unit / take_scan_unit. Αγνωστος βαθμός → του δωρεάν.
  v_rank := coalesce(public.user_plan_rank(p_uid), 0);
  v_lday := (v_lim->'req_day'->>(case when v_rank between 0 and jsonb_array_length(v_lim->'req_day') - 1 then v_rank else 0 end))::integer;

  -- Ο μετρητής ανεβαίνει ΜΟΝΟ αν και τα δύο όρια έχουν χώρο. Σε READ
  -- COMMITTED η συνθήκη ξαναελέγχεται στη νεότερη έκδοση της γραμμής, όπως
  -- στην take_ai_unit (20261005150000).
  insert into public.ai_request_rate (user_id, minute_bucket, minute_count, day, day_count)
    values (p_uid, v_min, 1, v_day, 1)
  on conflict (user_id) do update set
    minute_count  = case when public.ai_request_rate.minute_bucket = v_min then public.ai_request_rate.minute_count + 1 else 1 end,
    minute_bucket = v_min,
    day_count     = case when public.ai_request_rate.day = v_day then public.ai_request_rate.day_count + 1 else 1 end,
    day           = v_day
  where (case when public.ai_request_rate.day = v_day then public.ai_request_rate.day_count else 0 end) < v_lday
    and (case when public.ai_request_rate.minute_bucket = v_min then public.ai_request_rate.minute_count else 0 end) < v_lmin
  returning minute_count, day_count into v_minc, v_dayc;

  if not found then
    -- Ποιο όριο έκλεισε. Μόνο ανάγνωση: η άρνηση δεν έγραψε τίποτα.
    select case when day = v_day then day_count else 0 end as dayc
      into v_cur from public.ai_request_rate where user_id = p_uid;
    return json_build_object('allowed', false,
      'reason', case when v_cur.dayc >= v_lday then 'day' else 'minute' end,
      'rank', v_rank, 'day_limit', v_lday);
  end if;

  return json_build_object('allowed', true, 'rank', v_rank, 'minute', v_minc, 'day', v_dayc,
    'minute_limit', v_lmin, 'day_limit', v_lday);
end; $$;

revoke all on function public.take_ai_request_slot(uuid) from public, anon, authenticated;
grant execute on function public.take_ai_request_slot(uuid) to service_role;

comment on function public.take_ai_request_slot(uuid) is
  'Κρατά μία θέση στο φράγμα ρυθμού του /api/anthropic (req_minute, req_day ανά βαθμό πακέτου της ai_plan_limits), ατομικά και κοινά για όλα τα στιγμιότυπα· η άρνηση δεν γράφει τίποτα. Μόνο service_role.';
