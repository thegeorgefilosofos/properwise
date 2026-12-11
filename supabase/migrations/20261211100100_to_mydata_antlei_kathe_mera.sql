-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΑΝΤΛΗΣΗ myDATA ΓΙΝΕΤΑΙ ΚΑΙ ΑΥΤΟΜΑΤΑ, ΜΙΑ ΦΟΡΑ ΤΗΝ ΗΜΕΡΑ
-- ─────────────────────────────────────────────────────────────────────────
-- ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ 11/12/2026: «Θέλω να αντλεί τα πάντα από ΑΑΔΕ είτε
-- αυτόματα κάθε μέρα και όποτε ο χρήστης πατά άντληση». Αντικαθιστά, ΜΟΝΟ για
-- τον δρόμο «Μόνος μου», το «κανένα cron» της Ε2 (24/11/2026) και της Ε2β
-- (7/12/2026, 20261207130000). Ο δρόμος μέσω λογιστή μένει όπως ήταν: το
-- κλειδί του λογιστή δεν φυλάσσεται, άρα καμία προγραμματισμένη άντληση.
--
-- ΕΝΑΣ ΚΑΙ ΜΟΝΟ ΠΡΟΓΡΑΜΜΑΤΙΣΜΕΝΟΣ ΔΡΟΜΟΣ (το ελέγχει το scripts/guard-mydata-key.mjs):
--   · η εργασία `mydata-auto-daily` καλεί τη `mydata-sync` με `{"action":"auto"}`·
--   · η συνάρτηση άκρου ζητά από τη βάση ΕΝΑΝ χρήστη τη φορά (`mydata_auto_pick`)
--     και διαβάζει το κλειδί ΜΟΝΟ αυτού του χρήστη από το Vault·
--   · επιλέγεται ΜΟΝΟ άδεια του ίδιου (`self`), ενεργή, όχι σε παύση, όχι με
--     άρνηση ΑΑΔΕ (105), με φυλαγμένο κλειδί, επιβεβαιωμένο ΑΦΜ, πακέτο και
--     ΑΠΟΔΟΧΗ ΚΕΙΜΕΝΟΥ ΠΟΥ ΛΕΕΙ ΤΗΝ ΑΥΤΟΜΑΤΗ ΑΝΤΛΗΣΗ (2026-12-11).
--
-- ΓΙΑΤΙ ΝΕΑ ΑΠΟΔΟΧΗ ΚΑΙ ΟΧΙ ΣΙΩΠΗΛΗ ΕΠΕΚΤΑΣΗ. Οι αποδοχές με το 2026-12-07.3
-- έλεγαν «η άντληση γίνεται μόνο όταν πατάς». Δεν καλύπτουν καθημερινή
-- άντληση χωρίς πάτημα (ΓΚΠΔ 7§1, η συναίνεση αφορά ό,τι διαβάστηκε). Μένουν
-- έγκυρες για το κουμπί· η αυτόματη ενεργοποιείται μόνο όταν ο χρήστης
-- αποδεχτεί το νέο κείμενο (ίδια άδεια, νέα έκδοση, `mydata_self_connect`).
-- Στην παραγωγή σήμερα: 0 συνδέσεις, άρα κανείς δεν χάνει τίποτα.
--
-- ΟΡΙΑ ΤΗΣ ΑΑΔΕ (ζωντανή δοκιμή 8/12/2026, docs/product/mydata.md): 429 μετά από
-- περίπου 16 αιτήματα σε 5 λεπτά, Retry-After 200 ως 292″. Η συνάρτηση άκρου
-- πάει έναν έναν, με κενό ανάμεσα, ως 12 σελίδες ανά χρήστη και σταματά σε 429.
-- Ο ΜΑΡΚ και το σημείο συνέχισης είναι τα ίδια με του κουμπιού.
--
-- Η ΩΡΑ. Ευρώπη/Αθήνα 04:00–05:59, κάθε 10 λεπτά (04:03, 04:13, …). Το cron
-- τρέχει σε UTC (01:03–03:53) και η συνάρτηση αγνοεί ό,τι πέφτει έξω από το
-- παράθυρο της Αθήνας, ίδιο μοτίβο με το send-reminders (20261110131000).
-- Κάθε χρήστης αντλείται το πολύ μία φορά ανά ημέρα Αθήνας.
--
-- ΑΡΧΕΙΟ. Κάθε εκτέλεση γράφει στο `mydata_access_log` ΜΙΑ γραμμή `auto_run`
-- χωρίς χρήστη και ΑΦΜ (πλήθος χρηστών και κωδικός τέλους). Κάθε χρήστης
-- γράφει `auto_fetch`. Κανένα περιεχόμενο παραστατικού. Η υγεία
-- (`mydata_auto_health`, feedAlert.mjs) κοκκινίζει όταν υπάρχουν συνδέσεις
-- και καμία εκτέλεση σε 36 ώρες.
--
-- ΔΕΝ ΕΦΑΡΜΟΖΕΤΑΙ ΑΠΟ ΤΟ PR. Η συγχώνευση την ανεβάζει· αποφασίζει ο ιδιοκτήτης.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. ΣΤΗΛΕΣ ──────────────────────────────────────────────────────────────
alter table public.mydata_consents add column if not exists last_auto_at timestamptz;
alter table public.mydata_consents add column if not exists last_sync_kind text;
comment on column public.mydata_consents.last_auto_at is
  'Πότε επιλέχθηκε τελευταία για αυτόματη άντληση (μία φορά ανά ημέρα Αθήνας).';
comment on column public.mydata_consents.last_sync_kind is
  'Πώς έγινε η τελευταία επιτυχής άντληση: manual (κουμπί) ή auto (καθημερινή).';
do $c$ begin
  if not exists (select 1 from pg_constraint where conname = 'mydata_consents_sync_kind_known') then
    alter table public.mydata_consents add constraint mydata_consents_sync_kind_known
      check (last_sync_kind is null or last_sync_kind in ('manual', 'auto'));
  end if;
end $c$;

-- ── 2. ΤΟ ΑΡΧΕΙΟ ΠΡΟΣΒΑΣΗΣ ─────────────────────────────────────────────────
do $c$ begin
  if exists (select 1 from pg_constraint where conname = 'mydata_access_log_action_known') then
    alter table public.mydata_access_log drop constraint mydata_access_log_action_known;
  end if;
  alter table public.mydata_access_log add constraint mydata_access_log_action_known check (action in (
    'consent_granted', 'consent_revoked', 'consent_paused', 'afm_confirmed',
    'key_saved', 'key_removed', 'key_rejected', 'key_read', 'key_used', 'joint_accepted',
    'sync_fetch', 'sync_done', 'sync_failed', 'page_rejected', 'invalid_quarantined',
    'provider_ignored', 'cancel_flagged', 'cancel_removed_expense',
    'auto_filed', 'auto_undone', 'not_property', 'reissue_linked',
    'self_connected', 'self_fetch',
    'auto_fetch', 'auto_run', 'auto_accepted'));
end $c$;
create index if not exists mydata_access_log_auto_run on public.mydata_access_log (at desc) where action = 'auto_run';

-- ── 3. ΤΟ ΚΕΙΜΕΝΟ ΤΗΣ ΣΥΝΔΕΣΗΣ ΛΕΕΙ ΤΗΝ ΑΥΤΟΜΑΤΗ ΑΝΤΛΗΣΗ ──────────────────────
-- Ιδιο με το lib/mydata/selfText.ts (2026-12-11). Νέα σύνδεση μόνο με αυτό.
create or replace function private.mydata_self_text_ok(p_version text, p_hash text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (p_version, p_hash) in (
    ('2026-12-11', '0900c579a226c47e0f85158977cfa063262ab7ba49169d35ae65db8327b3b40e'));
$$;
revoke all on function private.mydata_self_text_ok(text, text) from public, anon, authenticated;

-- Οι εκδόσεις που λένε την καθημερινή αυτόματη άντληση (MYDATA_SELF_AUTO_VERSIONS).
create or replace function private.mydata_self_auto_ok(p_version text)
returns boolean
language sql
immutable
set search_path = ''
as $$ select coalesce(p_version in ('2026-12-11'), false) $$;
revoke all on function private.mydata_self_auto_ok(text) from public, anon, authenticated;

-- Η αρχή της σημερινής ημέρας στην Αθήνα, ως στιγμή.
create or replace function private.mydata_athens_day_start()
returns timestamptz
language sql
stable
set search_path = ''
as $$ select (date_trunc('day', now() at time zone 'Europe/Athens')) at time zone 'Europe/Athens' $$;
revoke all on function private.mydata_athens_day_start() from public, anon, authenticated;

-- ── 4. ΠΩΣ ΕΓΙΝΕ Η ΤΕΛΕΥΤΑΙΑ ΑΝΤΛΗΣΗ ─────────────────────────────────────────
-- Η `mydata_client_done` γράφει το `last_sync_at`· εδώ μπαίνει δίπλα το είδος
-- της μίσθωσης που την έκανε (manual/auto): το «lastKind» της `mydata_my_consent`.
create or replace function private.mydata_sync_kind()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.last_sync_at is distinct from old.last_sync_at then
    new.last_sync_kind := (select case when k.lease_kind in ('manual', 'auto') then k.lease_kind end
                             from public.mydata_connections k where k.accountant_id = new.accountant_id);
  end if;
  return new;
end $$;
revoke all on function private.mydata_sync_kind() from public, anon, authenticated;
drop trigger if exists mydata_consents_sync_kind on public.mydata_consents;
create trigger mydata_consents_sync_kind before update of last_sync_at on public.mydata_consents
  for each row execute function private.mydata_sync_kind();

-- ── 5. «ΣΥΝΔΕΣΗ»: ΚΑΙ ΝΕΑ ΑΠΟΔΟΧΗ ΓΙΑ ΤΗΝ ΑΥΤΟΜΑΤΗ ─────────────────────────────
-- Ιδια με την 20261207100000. Μία αλλαγή: άδεια του ίδιου που υπάρχει με
-- παλιότερη έκδοση κειμένου παίρνει τη νέα (`upgraded`), με νέο τικ υγείας,
-- και το `bad_period` κρίνεται μετά από αυτήν, μόνο για νέα άδεια.
create or replace function public.mydata_self_connect(
  p_from_year integer, p_text_version text, p_text_hash text, p_health boolean, p_switch boolean default false)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me   uuid := auth.uid();
  v_afm  text;
  v_year integer := extract(year from (now() at time zone 'Europe/Athens'))::int;
  v_old  record;
  v_drop integer;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return json_build_object('ok', false, 'reason', 'anonymous'); end if;
  if not private.mydata_self_text_ok(p_text_version, p_text_hash) then
    return json_build_object('ok', false, 'reason', 'text_outdated');
  end if;
  if p_health is not true then return json_build_object('ok', false, 'reason', 'health_unchecked'); end if;
  if not private.mydata_plan_ok(v_me) then return json_build_object('ok', false, 'reason', 'plan_required'); end if;
  select private.mydata_clean_afm(bp.afm) into v_afm from public.billing_profiles bp where bp.user_id = v_me;
  if v_afm is null or not private.mydata_afm_ok(v_afm) then
    return json_build_object('ok', false, 'reason', 'no_afm');
  end if;
  if exists (select 1 from public.mydata_consents k
              where k.afm = v_afm and k.revoked_at is null and k.client_id <> v_me) then
    return json_build_object('ok', false, 'reason', 'afm_taken');
  end if;

  select * into v_old from public.mydata_consents where client_id = v_me and revoked_at is null;
  if found and v_old.self then
    if v_old.consent_text_version is distinct from p_text_version then
      update public.mydata_consents
         set consent_text_version = p_text_version, consent_text_hash = p_text_hash, health_consent = true
       where id = v_old.id;
      perform private.mydata_log(v_me, v_me, v_me, v_old.afm, 'auto_accepted', null, null);
      return json_build_object('ok', true, 'existing', true, 'upgraded', true);
    end if;
    return json_build_object('ok', true, 'existing', true, 'upgraded', false);
  end if;
  -- Η περίοδος κρίνεται μόνο για ΝΕΑ άδεια. Η αναβάθμιση πιο πάνω κρατά το
  -- `window_from` της παλιάς: από 1/1/2027 μια άδεια με αρχή το 2025 θα έπεφτε
  -- αλλιώς σε `bad_period` και η αυτόματη δεν θα άνοιγε ποτέ.
  if p_from_year is null or p_from_year not in (v_year, v_year - 1) then
    return json_build_object('ok', false, 'reason', 'bad_period');
  end if;
  if found and p_switch is not true then
    return json_build_object('ok', false, 'reason', 'switch_confirm',
      'pending', (select count(*) from public.mydata_docs d where d.consent_id = v_old.id and d.status not in ('filed', 'linked')));
  end if;
  if found then v_drop := private.mydata_revoke(v_old.id, 'switched', v_me); end if;

  insert into public.mydata_consents (client_id, accountant_id, self, afm, window_from, consent_text_version, consent_text_hash, health_consent)
  values (v_me, v_me, true, v_afm, make_date(p_from_year, 1, 1), p_text_version, p_text_hash, true);
  perform private.mydata_log(v_me, v_me, v_me, v_afm, 'self_connected', null, null);
  return json_build_object('ok', true, 'existing', false, 'deleted', coalesce(v_drop, 0));
end $$;
revoke all on function public.mydata_self_connect(integer, text, text, boolean, boolean) from public, anon;
grant execute on function public.mydata_self_connect(integer, text, text, boolean, boolean) to authenticated;

-- ── 6. Η ΑΔΕΙΑ ΜΟΥ: ΜΕ ΤΗΝ ΑΥΤΟΜΑΤΗ ΑΝΤΛΗΣΗ ───────────────────────────────────
-- Ιδια με την 20261207100000, με: `auto` (η άδεια καλύπτει την καθημερινή),
-- `lastKind` (manual/auto), `lastAutoAt` και `keyRejectedAt` (η ΑΑΔΕ απέρριψε
-- το φυλαγμένο κλειδί μετά την τελευταία φύλαξη). Μόνο ώρες και κωδικοί.
create or replace function public.mydata_my_consent()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_me uuid := auth.uid();
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return null; end if;
  return (
    select json_build_object(
      'accountantId', c.accountant_id, 'windowFrom', c.window_from, 'grantedAt', c.granted_at,
      'status', c.status, 'lastSyncAt', c.last_sync_at, 'lastNew', c.last_new,
      'error', c.last_error_code, 'nextRetryAt', c.next_retry_at, 'self', c.self,
      'lastManualAt', c.last_manual_at, 'more', c.resume is not null,
      'auto', c.self and private.mydata_self_auto_ok(c.consent_text_version),
      'lastKind', c.last_sync_kind, 'lastAutoAt', c.last_auto_at,
      'keyRejectedAt', (select max(l.at) from public.mydata_access_log l
                         where l.client_id = v_me and l.action = 'key_rejected'
                           and l.at > coalesce((select max(s.at) from public.mydata_access_log s
                                                 where s.client_id = v_me and s.action = 'key_saved'), '-infinity'::timestamptz)))
      from public.mydata_consents c where c.client_id = v_me and c.revoked_at is null);
end $$;

-- ── 7. ΠΟΙΟΣ ΑΝΤΛΕΙΤΑΙ ΤΩΡΑ: ΕΝΑΣ ΤΗ ΦΟΡΑ, ΜΟΝΟ Ο ΡΟΛΟΣ ΥΠΗΡΕΣΙΑΣ ────────────
-- Η μόνη πηγή χρηστών για την αυτόματη άντληση. Ο επιλεγμένος «κλειδώνει» για
-- τη σημερινή ημέρα Αθήνας πριν από οτιδήποτε άλλο (`skip locked`: δύο
-- εκτελέσεις δεν παίρνουν ποτέ τον ίδιο). Πρώτα όσοι περίμεναν περισσότερο.
create or replace function public.mydata_auto_pick()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare v_id uuid; v_user uuid;
begin
  select c.id, c.client_id into v_id, v_user
    from public.mydata_consents c
    join private.mydata_keys k on k.user_id = c.client_id
   where c.self and c.client_id = c.accountant_id
     and c.revoked_at is null
     and c.status not in ('paused', 'forbidden')
     and private.mydata_self_auto_ok(c.consent_text_version)
     and (c.last_auto_at is null or c.last_auto_at < private.mydata_athens_day_start())
     and private.mydata_afm_bound(c.id)
     and private.mydata_plan_ok(c.client_id)
   order by c.last_auto_at nulls first, c.granted_at
   limit 1
   for update of c skip locked;
  if v_id is null then return null; end if;
  update public.mydata_consents set last_auto_at = now() where id = v_id;
  return v_user;
end $$;
revoke all on function public.mydata_auto_pick() from public, anon, authenticated;
grant execute on function public.mydata_auto_pick() to service_role;

-- ── 8. Η ΑΡΧΗ ΜΙΑΣ ΑΥΤΟΜΑΤΗΣ ΑΝΤΛΗΣΗΣ ─────────────────────────────────────────
-- Ιδιοι έλεγχοι με την επιλογή, ξανά, με μίσθωση `auto` χωρίς πρόσωπο. Δεν
-- αγγίζει το `last_manual_at`: το κουμπί «Άντληση» δεν περιμένει την αυτόματη.
create or replace function public.mydata_auto_begin(p_user uuid)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.mydata_connections%rowtype;
  k public.mydata_consents%rowtype;
  v_lease uuid := gen_random_uuid();
begin
  if p_user is null then return json_build_object('ok', false, 'reason', 'no_actor'); end if;
  select * into k from public.mydata_consents
   where client_id = p_user and accountant_id = p_user and self and revoked_at is null
     and status not in ('paused', 'forbidden')
   for update;
  if not found or not private.mydata_self_auto_ok(k.consent_text_version)
     or not exists (select 1 from private.mydata_keys m where m.user_id = p_user)
     or not private.mydata_afm_bound(k.id) or not private.mydata_plan_ok(p_user) then
    return json_build_object('ok', false, 'reason', 'no_consent');
  end if;
  insert into public.mydata_connections (accountant_id) values (p_user) on conflict (accountant_id) do nothing;
  select * into c from public.mydata_connections where accountant_id = p_user for update;
  if c.lease_id is not null and c.lease_at > now() - interval '10 minutes' then
    return json_build_object('ok', false, 'reason', 'busy');
  end if;
  update public.mydata_connections
     set lease_id = v_lease, lease_at = now(), lease_kind = 'auto', lease_actor = null,
         lease_client = p_user, last_partial = false
   where accountant_id = p_user;
  perform private.mydata_log(p_user, p_user, null, k.afm, 'auto_fetch', null, 'auto');
  return json_build_object('ok', true, 'lease', v_lease);
end $$;
revoke all on function public.mydata_auto_begin(uuid) from public, anon, authenticated;
grant execute on function public.mydata_auto_begin(uuid) to service_role;

-- ── 9. ΤΟ ΑΡΧΕΙΟ ΚΑΘΕ ΕΚΤΕΛΕΣΗΣ ────────────────────────────────────────────
-- Μία γραμμή, χωρίς χρήστη και ΑΦΜ: πόσοι χρήστες και γιατί σταμάτησε.
create or replace function public.mydata_auto_log_run(p_users integer, p_stop text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_stop is null or p_stop not in ('done', 'budget', 'rate', 'error', 'config') then
    raise exception 'bad_stop' using errcode = '23514';
  end if;
  perform private.mydata_log(null, null, null, null, 'auto_run', greatest(coalesce(p_users, 0), 0), p_stop);
end $$;
revoke all on function public.mydata_auto_log_run(integer, text) from public, anon, authenticated;
grant execute on function public.mydata_auto_log_run(integer, text) to service_role;

-- ── 10. Η ΥΓΕΙΑ (feed:mydata στο supabase/functions/_shared/feedAlert.mjs) ────
-- Πράσινη χωρίς επιλέξιμη σύνδεση. Κόκκινη όταν υπάρχουν και η τελευταία
-- εκτέλεση είναι παλιότερη από 36 ώρες ή σταμάτησε με σφάλμα δικό μας.
create or replace function public.mydata_auto_health()
returns table (ok boolean, reason text)
language sql
stable
security definer
set search_path = ''
as $$
  with eligible as (
    select count(*)::int as n
      from public.mydata_consents c
      join private.mydata_keys k on k.user_id = c.client_id
     where c.self and c.revoked_at is null and c.status not in ('paused', 'forbidden')
       and private.mydata_self_auto_ok(c.consent_text_version)
  ), last_run as (
    select l.at, l.detail from public.mydata_access_log l
     where l.action = 'auto_run' order by l.at desc limit 1
  )
  select
    case when (select n from eligible) = 0 then true
         when not exists (select 1 from last_run) or (select at from last_run) < now() - interval '36 hours' then false
         when (select detail from last_run) in ('error', 'config') then false
         else true end,
    case when (select n from eligible) = 0 then 'καμία σύνδεση με αυτόματη άντληση'
         when not exists (select 1 from last_run) or (select at from last_run) < now() - interval '36 hours'
           then format('καμία αυτόματη άντληση τις τελευταίες 36 ώρες (%s συνδέσεις)', (select n from eligible))
         when (select detail from last_run) in ('error', 'config')
           then format('η τελευταία αυτόματη άντληση σταμάτησε: %s', (select detail from last_run))
         else 'εντάξει' end;
$$;
revoke all on function public.mydata_auto_health() from public, anon, authenticated;
grant execute on function public.mydata_auto_health() to service_role;

-- ── 11. Ο ΠΡΟΓΡΑΜΜΑΤΙΣΜΟΣ: ΜΙΑ ΕΡΓΑΣΙΑ ──────────────────────────────────────
-- Ιδιο μοτίβο με το 00000000000002_scheduling.sql και το 20261110131000.
-- 01:03–03:53 UTC κάθε 10 λεπτά· η συνάρτηση κρατά μόνο 04:00–05:59 Αθήνας.
do $$
declare
  v_base text := private.functions_base_url();
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron δεν είναι ενεργό: η αυτόματη άντληση myDATA δεν προγραμματίστηκε';
    return;
  end if;
  -- Χωρίς διεύθυνση δεν μαντεύουμε (20260902140000).
  if v_base is null or v_base = '' then
    raise warning '[cron] Το vault δεν έχει functions_base_url: η αυτόματη άντληση myDATA δεν προγραμματίστηκε.';
    return;
  end if;
  v_base := regexp_replace(v_base, '/+$', '');
  if exists (select 1 from cron.job where jobname = 'mydata-auto-daily') then perform cron.unschedule('mydata-auto-daily'); end if;
  perform cron.schedule('mydata-auto-daily', '3-53/10 1-3 * * *', format($cron$
    select net.http_post(
      url     := %L,
      headers := jsonb_build_object('Content-Type','application/json',
                   'x-cron-secret', (select secret from public.cron_secrets where name = 'email_cron')),
      body    := '{"action":"auto"}'::jsonb, timeout_milliseconds := 150000);
  $cron$, v_base || '/functions/v1/mydata-sync'));
end $$;
