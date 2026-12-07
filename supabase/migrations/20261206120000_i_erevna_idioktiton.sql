-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΕΡΕΥΝΑ ΙΔΙΟΚΤΗΤΩΝ ΚΑΙ Η ΔΟΚΙΜΗ ΔΥΟ ΜΗΝΩΝ ΠΟΥ ΔΙΝΕΙ
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: απόφαση ιδιοκτήτη 06/12/2026. Δημόσια έρευνα στο /erevna και, ως
-- ευχαριστώ, δοκιμή `SURVEY_TRIAL_DAYS` (lib/billing/plans.ts) αντί για
-- `TRIAL_DAYS` σε όποιον ανοίξει λογαριασμό από τον σύνδεσμό της. Δεν
-- αλλάζει κανένα ποσό, κανένα πακέτο και καμία άλλη δοκιμή.
--
-- ΤΙ ΠΡΟΣΤΙΘΕΤΑΙ.
--   · `landlord_survey`: οι απαντήσεις. Μόνο οι απαντήσεις και το SHA-256 του
--     κωδικού. Κανένα email (χρησιμεύει μόνο για να φύγει ο σύνδεσμος και δεν
--     αποθηκεύεται: χωρίς λογαριασμό δεν θα έφευγε με καμία διαγραφή), καμία
--     διεύθυνση IP, κανένα αναγνωριστικό λογαριασμού: η εξαργύρωση γράφει
--     μόνο ΠΟΤΕ, όχι ΠΟΙΟΣ.
--     RLS ενεργό, καμία πολιτική, κανένα δικαίωμα σε anon/authenticated.
--   · `survey_submit(...)`: η μόνη είσοδος, μόνο για τον ρόλο υπηρεσίας
--     (app/api/erevna/route.ts). Συνολικό ταβάνι ανά δέκα λεπτά, με κλείδωμα,
--     πάνω από το όριο ανά διεύθυνση της διαδρομής (lib/erevna/limiter.ts).
--   · `survey_trial_days()`, `survey_code_days()`: οι αριθμοί, ίδιοι με το
--     `SURVEY_TRIAL_DAYS` και το `SURVEY_CODE_DAYS` (το db-replay τους συγκρίνει).
--   · `trial_days_for(uuid)`: οι ημέρες δοκιμής ενός λογαριασμού, από το
--     `app_metadata.trial`. Ίδιος κανόνας με το `trialDaysFor` της εφαρμογής.
--   · σκανδάλη `claim_survey_trial` στο auth.users: όταν το user_metadata
--     φέρει `erevna` (εγγραφή με email, ή επιστροφή από Google), εξαργυρώνει
--     τον κωδικό μία φορά, σβήνει το κλειδί από το user_metadata και γράφει
--     `trial: 'erevna'` στο app_metadata, που ο χρήστης δεν μπορεί να γράψει.
--
-- ΤΙ ΑΛΛΑΖΕΙ. Η `user_plan_rank` και η `trial_ending_enqueue` ρωτούν πλέον
-- την `trial_days_for(uuid)` αντί για την `trial_days()`. Χωρίς τη δεύτερη, ο
-- λογαριασμός των εξήντα ημερών θα έπαιρνε «η δοκιμή σου λήγει» την ημέρα 27.
-- Τα δύο σώματα είναι αυτούσια από τις 20261112190000 και 20260820240000·
-- αλλάζουν μόνο οι γραμμές του μήκους της δοκιμής.
--
-- Η ΕΓΓΡΑΦΗ ΔΕΝ ΠΕΦΤΕΙ ΠΟΤΕ ΕΞΑΙΤΙΑΣ ΤΗΣ ΕΡΕΥΝΑΣ. Ο,τι κι αν πάει στραβά στην
-- εξαργύρωση, η σκανδάλη το καταπίνει και ο λογαριασμός ανοίγει με τη
-- συνηθισμένη δοκιμή.
--
-- ΞΑΝΑΤΡΕΧΕΙ ΧΩΡΙΣ ΣΦΑΛΜΑ: `if not exists`, `create or replace`,
-- `drop trigger if exists`.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Οι απαντήσεις ────────────────────────────────────────────────────────
-- Μία στήλη ανά ερώτηση. Η πρώτη (`segment`) χωρίζει τον επισκέπτη και
-- ορίζει ποιες άλλες έχουν τιμή: ο ενοικιαστής δεν απαντά εργαλεία, ώρες,
-- έξοδα και «πόσα θα έδινες»· όποιος απαντά «τίποτα τον τελευταίο χρόνο»
-- (`last_task = 'none'`) δεν απαντά «τι σε καθυστέρησε» ούτε ιστορία. Οι
-- λίστες είναι η ένωση των επιλογών όλων των ομάδων· το ποια ανήκει σε ποια
-- ομάδα το ελέγχει το lib/erevna/answers.ts (το answers.test.ts συγκρίνει).
create table if not exists public.landlord_survey (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  segment         text not null check (segment in ('own', 'long', 'short', 'manager', 'tenant')),
  profile         text not null check (profile in ('1', '2-3', '4-10', '10+', 'm1-10', 'm11-50', 'm51-200', 'm200+', 't-private', 't-agent', 't-company')),
  last_task       text not null check (last_task in ('own-tax', 'own-enfia', 'own-bills', 'own-repair', 'own-transfer', 'none', 'long-lease', 'long-e2', 'long-late', 'long-raise', 'long-repair', 'long-turnover', 'short-registry', 'short-declare', 'short-fee', 'short-payouts', 'short-ops', 'short-e2', 'mgr-report', 'mgr-rent', 'mgr-lease', 'mgr-invoice', 'mgr-repair', 'mgr-tenant', 'ten-refund', 'ten-lease', 'ten-deposit', 'ten-repair', 'ten-raise', 'ten-bills')),
  friction        text check (friction in ('rules', 'papers', 'waiting', 'platform', 'late', 'money', 'smooth')),
  story           text check (char_length(story) <= 600),
  tools           text[] check (cardinality(tools) >= 1 and tools <@ array['accountant', 'sheet', 'paper', 'gov', 'app', 'pms', 'platform', 'mgmt', 'erp', 'memory']),
  hours           text check (hours in ('h-lt1', 'h1-3', 'h4-10', 'h10+', 'h-lt10', 'h10-40', 'h40-100', 'h100+')),
  spend           text check (spend in ('zero', 'low', 'mid', 'high', 'top', 'unknown')),
  wtp             text check (wtp in ('nothing', 'solo', 'owner', 'agency', 'office', 'above')),
  code_hash       text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  redeemed_at     timestamptz,
  -- Η διαδρομή: «τι σε καθυστέρησε» υπάρχει ακριβώς όταν υπήρξε δουλειά.
  constraint landlord_survey_friction_path check ((last_task = 'none') = (friction is null)),
  constraint landlord_survey_story_path check (last_task <> 'none' or story is null),
  -- Ο ενοικιαστής δεν έχει τις τέσσερις ερωτήσεις του ιδιοκτήτη· οι άλλοι τις έχουν όλες.
  constraint landlord_survey_owner_path check (
    case when segment = 'tenant'
      then tools is null and hours is null and spend is null and wtp is null
      else tools is not null and hours is not null and spend is not null and wtp is not null
    end)
);
create index if not exists landlord_survey_created_idx on public.landlord_survey (created_at);

alter table public.landlord_survey enable row level security;
revoke all on table public.landlord_survey from public, anon, authenticated;
grant all on table public.landlord_survey to service_role;
comment on table public.landlord_survey is
  'Η έρευνα ιδιοκτητών (/erevna): απαντήσεις και SHA-256 του κωδικού δοκιμής, χωρίς email ή άλλο στοιχείο ταυτότητας. Μόνο υπηρεσία· γράφεται από τη survey_submit, εξαργυρώνεται από τη σκανδάλη claim_survey_trial.';

-- ── 2. Οι αριθμοί ───────────────────────────────────────────────────────────
create or replace function public.survey_trial_days()
returns int language sql immutable
set search_path to 'public'
as $$ select 60 $$;
comment on function public.survey_trial_days() is
  'Οι ημέρες δοκιμής για λογαριασμό από την έρευνα ιδιοκτητών. Ίδιες με το SURVEY_TRIAL_DAYS του lib/billing/plans.ts (db-replay).';

create or replace function public.survey_code_days()
returns int language sql immutable
set search_path to 'public'
as $$ select 30 $$;
comment on function public.survey_code_days() is
  'Πόσες ημέρες μετά την απάντηση εξαργυρώνεται ο κωδικός. Ίδιες με το SURVEY_CODE_DAYS του lib/erevna/code.ts (db-replay).';

-- Οι ημέρες δοκιμής ενός λογαριασμού. Το app_metadata το γράφει μόνο η βάση
-- (η σκανδάλη παρακάτω) και ο ρόλος υπηρεσίας· ο χρήστης όχι.
create or replace function public.trial_days_for(p_uid uuid)
returns int language sql stable security definer
set search_path to 'public'
as $$
  select case when (select u.raw_app_meta_data->>'trial' from auth.users u where u.id = p_uid) = 'erevna'
              then public.survey_trial_days()
              else public.trial_days() end
$$;
revoke all on function public.trial_days_for(uuid) from public, anon, authenticated;
grant execute on function public.trial_days_for(uuid) to service_role;
comment on function public.trial_days_for(uuid) is
  'Οι ημέρες δοκιμής ενός λογαριασμού: survey_trial_days() αν το app_metadata.trial είναι erevna, αλλιώς trial_days(). Ίδιος κανόνας με το trialDaysFor του lib/billing/entitlements.ts.';

-- ── 3. Η είσοδος των απαντήσεων ─────────────────────────────────────────────
-- Το ταβάνι είναι συνολικό, γιατί η βάση δεν ξέρει ποιος στέλνει (δεν κρατά
-- διεύθυνση). Τριακόσιες απαντήσεις σε δέκα λεπτά είναι πολύ πάνω από κάθε
-- πραγματική καμπάνια και πολύ κάτω από ό,τι θα γέμιζε τον πίνακα.
create or replace function public.survey_submit(
  p_segment text, p_profile text, p_last_task text, p_friction text, p_story text,
  p_tools text[], p_hours text, p_spend text, p_wtp text, p_code_hash text)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_recent int; v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('landlord_survey_submit'));
  select count(*) into v_recent from public.landlord_survey where created_at > now() - interval '10 minutes';
  if v_recent >= 300 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  insert into public.landlord_survey (segment, profile, last_task, friction, story, tools, hours, spend, wtp, code_hash)
  values (p_segment, p_profile, p_last_task, p_friction, p_story, p_tools, p_hours, p_spend, p_wtp, p_code_hash)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.survey_submit(text, text, text, text, text, text[], text, text, text, text) from public, anon, authenticated;
grant execute on function public.survey_submit(text, text, text, text, text, text[], text, text, text, text) to service_role;
comment on function public.survey_submit(text, text, text, text, text, text[], text, text, text, text) is
  'Γράφει μία απάντηση της έρευνας ιδιοκτητών. Μόνο ρόλος υπηρεσίας (app/api/erevna). Συνολικό ταβάνι 300 ανά δέκα λεπτά: πάνω από αυτό rate_limited.';

-- ── 4. Η εξαργύρωση, στη γέννηση ή στην πρώτη ενημέρωση του λογαριασμού ─────
-- BEFORE, ώστε το κλειδί να μη γραφτεί ποτέ στο user_metadata και το
-- app_metadata να γραφτεί στην ίδια γραμμή, στην ίδια συναλλαγή με την
-- εξαργύρωση. Αν η εισαγωγή του λογαριασμού πέσει, πέφτει και η εξαργύρωση.
--
-- ΠΟΤΕ ΕΞΑΡΓΥΡΩΝΕΤΑΙ:
--   · ο κωδικός ταιριάζει σε απάντηση που δεν εξαργυρώθηκε, νεότερη από
--     survey_code_days() ημέρες·
--   · ο λογαριασμός δεν έχει ήδη πηγή δοκιμής (μία ανά λογαριασμό)·
--   · στην ενημέρωση (επιστροφή από Google), ο λογαριασμός είναι νεότερος της
--     μίας ημέρας: ο κωδικός είναι για νέο λογαριασμό, δεν παρατείνει παλιό.
create or replace function public.claim_survey_trial()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_code text; v_id uuid;
begin
  v_code := new.raw_user_meta_data->>'erevna';
  if v_code is null then return new; end if;
  -- Το κλειδί φεύγει πάντα, έγκυρο ή όχι: ο κωδικός δεν μένει στο προφίλ.
  new.raw_user_meta_data := new.raw_user_meta_data - 'erevna';
  begin
    if coalesce(new.raw_app_meta_data->>'trial', '') <> '' then return new; end if;
    if tg_op = 'UPDATE' and (old.created_at is null or old.created_at < now() - interval '1 day') then return new; end if;
    if v_code !~ '^[A-Za-z0-9_-]{43}$' then return new; end if;
    update public.landlord_survey
       set redeemed_at = now()
     where code_hash = encode(sha256(convert_to(v_code, 'UTF8')), 'hex')
       and redeemed_at is null
       and created_at > now() - make_interval(days => public.survey_code_days())
    returning id into v_id;
    if v_id is not null then
      new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('trial', 'erevna');
    end if;
  exception when others then
    raise warning 'claim_survey_trial: %', sqlstate;
  end;
  return new;
end;
$$;
revoke all on function public.claim_survey_trial() from public, anon, authenticated;

drop trigger if exists trg_claim_survey_trial on auth.users;
create trigger trg_claim_survey_trial
  before insert or update of raw_user_meta_data on auth.users
  for each row
  when (new.raw_user_meta_data ? 'erevna')
  execute function public.claim_survey_trial();

-- ── 5. Το επίπεδο πρόσβασης: η δοκιμή μετρά από την πηγή του λογαριασμού ────
-- Αυτούσια από 20261112190000· αλλάζει μόνο η γραμμή του μήκους της δοκιμής.
create or replace function public.user_plan_rank(p_uid uuid)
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
  if v_trial_used is null then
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

  return v_rank;
end;
$$;

comment on function public.user_plan_rank(uuid) is
  'Το επίπεδο πρόσβασης ενός λογαριασμού. Ακυρωμένη συνδρομή με mor_ends_at που πέρασε και past_due με mor_past_due_at παλαιότερο από past_due_grace_days() μετρούν ως free, χωρίς να περιμένουν γεγονός. Η τοπική δοκιμή ισχύει ΜΟΝΟ όσο δεν έχει σφραγιστεί το trial_used_at και κρατά trial_days_for(p_uid) ημέρες. Η κράτηση υποβάθμισης ανεβάζει μόνο λογαριασμό με ζωντανή συνδρομή.';

-- ── 6. Το «η δοκιμή σου λήγει» στις τρεις τελευταίες ημέρες της ΔΙΚΗΣ του ────
-- Αυτούσια από 20260820240000· αλλάζουν μόνο οι γραμμές του μήκους.
create or replace function public.trial_ending_enqueue()
returns integer
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare v_before int; v_after int;
begin
  select count(*) into v_before from public.email_outbox;

  insert into public.email_outbox (copy_id, to_email, to_name, params, category, dedup_key, scheduled_for)
  select 'trial_ending',
         lower(trim(u.email)),
         coalesce(nullif(trim(bp.owner_name), ''), nullif(trim(bp.full_name), '')),
         jsonb_build_object(
           'name', coalesce(nullif(trim(bp.owner_name), ''), nullif(trim(bp.full_name), '')),
           'trialDaysLeft', public.trial_days_for(u.id) - (current_date - u.created_at::date)
         ),
         'transactional',
         'trial_ending:'||u.id,
         now()
    from auth.users u
    left join public.billing_profiles bp on bp.user_id = u.id
   where u.email is not null and trim(u.email) <> ''
     and u.email_confirmed_at is not null
     and u.deleted_at is null
     -- Το παράθυρο: οι τρεις τελευταίες ημέρες της δοκιμής. Τρεις ημέρες
     -- πλάτος, ώστε μια χαμένη εκτέλεση του cron να μη σημαίνει χαμένο μήνυμα·
     -- το dedup_key εξασφαλίζει ότι φεύγει μία μόνο φορά.
     and (current_date - u.created_at::date)
           between public.trial_days_for(u.id) - 3 and public.trial_days_for(u.id) - 1
     -- ΜΟΝΟ ΟΠΟΙΟΣ ΔΕΝ ΘΑ ΧΡΕΩΘΕΙ. Οποιος έδωσε κάρτα έχει πακέτο και παίρνει
     -- το `charge_upcoming`, που λέει ποσό και ημερομηνία· δύο μηνύματα για το
     -- ίδιο γεγονός, με αντικρουόμενο νόημα, είναι χειρότερα από κανένα.
     and coalesce(bp.plan, 'free') = 'free'
     and (bp.comp_until is null or bp.comp_until <= now())
  on conflict (dedup_key) do nothing;

  select count(*) into v_after from public.email_outbox;
  return (v_after - v_before)::int;
end;
$$;

revoke all on function public.trial_ending_enqueue() from public, anon, authenticated;
grant execute on function public.trial_ending_enqueue() to service_role;

comment on function public.trial_ending_enqueue() is
  'Στέλνει το trial_ending τις τρεις τελευταίες ημέρες της δοκιμής, μία φορά ανά λογαριασμό, ΜΟΝΟ σε όποιον δεν έχει δηλώσει μέσο πληρωμής. Το μήκος της δοκιμής βγαίνει ανά λογαριασμό από το public.trial_days_for(uuid).';
