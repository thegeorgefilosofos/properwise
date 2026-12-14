-- ═══════════════════════════════════════════════════════════════════════════
-- Ο ΙΔΙΟΚΤΗΤΗΣ ΦΕΡΝΕΙ ΤΑ ΔΙΚΑ ΤΟΥ ΑΠΟ ΤΟ myDATA, ΜΕ ΤΟ ΔΙΚΟ ΤΟΥ ΚΛΕΙΔΙ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ. Η Σύνδεση myDATA υπάρχει μόνο μέσω λογιστή: λογιστής μέσα στο
-- PROPERWISE, αποδοχή ρύθμισης άρθρου 26, επιβεβαίωση ΑΦΜ, άδεια, άντληση από
-- τον λογιστή. Στην παραγωγή όλοι οι πίνακες `mydata_*` έχουν μηδέν γραμμές
-- (docs/product/epektasi-2027.md). Ο ιδιοκτήτης (7/12/2026): «να είναι η
-- καλύτερη και πιο εύκολη διασύνδεση με ΑΑΔΕ στην αγορά».
--
-- ΤΙ ΚΑΝΕΙ. Μια άδεια ΤΟΥ ΙΔΙΟΥ (`self`): πελάτης και «λογιστής» είναι ο ίδιος
-- λογαριασμός. Ολη η υπάρχουσα μηχανή μένει ίδια (μίσθωση, ΜΑΡΚ, καραντίνα,
-- εγγραφή σελίδων, Εισερχόμενα, ελαχιστοποίηση, διατήρηση). Αλλάζουν μόνο οι
-- έλεγχοι που ρωτούν «υπάρχει ζωντανός σύνδεσμος με λογιστή;» και «επιβεβαίωσε
-- ο λογιστής το ΑΦΜ;»: για άδεια του ίδιου ΔΕΝ υπάρχει λογιστής.
--
-- ΠΗΓΗ ΓΙΑ ΤΟΝ ΤΡΟΠΟ.
--   · ΑΑΔΕ, myDATA REST API, τεκμηρίωση ERP v2.0.2 (09/2026), §4.1 κεφαλίδες
--     `aade-user-id` και subscription key του χρήστη που καλεί· §4.2 RequestDocs:
--     χωρίς entityVatNumber απαντά για το ΑΦΜ της εγγραφής.
--     https://www.aade.gr/sites/default/files/2026-09/myDATA%20API%20Documentation%20v2.0.2_official_erp_1.pdf
--   · ΑΑΔΕ, Συχνές Ερωτήσεις «Εγγραφή στο myDATA REST API - Εξουσιοδοτήσεις»
--     (22/02/2023), ερ. 3 (εγγραφή με κωδικούς TAXISnet, «Νέα εγγραφή»), 6
--     («Χρήστες»), 7 («Διαγραφή»), 11 (κενό entityVatNumber = το ΑΦΜ της εγγραφής).
--     https://www.aade.gr/sites/default/files/2023-02/FAQs_myDATA_RESTAPI_eksousiodotiseis.pdf
--
-- Ε2 ΜΕΝΕΙ ΟΠΩΣ ΕΙΝΑΙ (απόφαση ιδιοκτήτη 24/11/2026). Καμία συνάρτηση εδώ δεν
-- δέχεται, φυλάει ή διαβάζει κλειδί. Το κλειδί περνά μόνο από το σώμα της
-- κλήσης στη συνάρτηση άκρου και από εκεί στις κεφαλίδες της ΑΑΔΕ. Κανένα cron.
-- Ο φύλακας scripts/guard-mydata-key.mjs το ελέγχει και εδώ.
--
-- ΑΣΦΑΛΕΙΑ.
--   · Το ΑΦΜ της άδειας είναι ΜΟΝΟ του προφίλ χρέωσης του ίδιου χρήστη. Ο
--     κινητήρας και η `mydata_ingest` κρατούν μόνο παραστατικά με λήπτη αυτό το
--     ΑΦΜ (`recipient_afm`), άρα ένα ξένο κλειδί δεν φέρνει ξένα παραστατικά
--     σε αυτόν τον λογαριασμό. Ενα ΑΦΜ, μία ενεργή άδεια (υπάρχον ευρετήριο).
--   · Ενας συγχρονιστής ανά πελάτη (υπάρχον ευρετήριο): άδεια του ίδιου ή μέσω
--     λογιστή, όχι και τα δύο. Η αλλαγή γίνεται με ρητή επιβεβαίωση.
--   · Η αρχή της άντλησης (`mydata_self_begin`) μόνο για τον ρόλο υπηρεσίας·
--     το `p_user` το βάζει η συνάρτηση άκρου από το JWT.
--   · Κανένας νέος πίνακας. Ο,τι διαβάζει ο χρήστης περνά από τις υπάρχουσες
--     πολιτικές RLS (`client_id = auth.uid()`).
--
-- ΔΕΝ ΕΦΑΡΜΟΖΕΤΑΙ ΑΠΟ ΤΟ PR. Η συγχώνευση την ανεβάζει· αποφασίζει ο ιδιοκτήτης.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Η ΑΔΕΙΑ ΤΟΥ ΙΔΙΟΥ ───────────────────────────────────────────────────
alter table public.mydata_consents add column if not exists self boolean not null default false;
comment on column public.mydata_consents.self is
  'Η άδεια είναι του ίδιου του ιδιοκτήτη, με το δικό του κλειδί REST API (client_id = accountant_id). Κανένας λογιστής.';

do $c$ begin
  if exists (select 1 from pg_constraint where conname = 'mydata_consents_no_self') then
    alter table public.mydata_consents drop constraint mydata_consents_no_self;
  end if;
  -- Ιδιος λογαριασμός και στις δύο θέσεις ΜΟΝΟ σε άδεια του ίδιου. Αδεια
  -- του ίδιου ΜΟΝΟ με τον ίδιο λογαριασμό.
  alter table public.mydata_consents add constraint mydata_consents_no_self
    check (self or client_id is distinct from accountant_id);
  if not exists (select 1 from pg_constraint where conname = 'mydata_consents_self_shape') then
    alter table public.mydata_consents add constraint mydata_consents_self_shape
      check (not self or client_id = accountant_id);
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
    'self_connected', 'self_fetch'));
end $c$;

-- ── 3. ΤΟ ΚΕΙΜΕΝΟ ΤΗΣ ΣΥΝΔΕΣΗΣ ──────────────────────────────────────────────
-- Ιδιο με το lib/mydata/selfText.ts· το selfText.test.ts το ελέγχει.
create or replace function private.mydata_self_text_ok(p_version text, p_hash text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (p_version, p_hash) in (
    ('2026-12-07', '513a3e39166ba96d01361cc3fe7033d3865f03152495ec6a0e064b63319e298e'));
$$;
revoke all on function private.mydata_self_text_ok(text, text) from public, anon, authenticated;

-- ── 4. ΤΟ ΑΦΜ ΤΗΣ ΑΔΕΙΑΣ ────────────────────────────────────────────────────
-- Μέσω λογιστή: ίδιο με την 20261123100000. Του ίδιου: το ΑΦΜ της άδειας είναι
-- αυτό που γράφει σήμερα το προφίλ χρέωσης. Αλλαγή ΑΦΜ ανακαλεί, όπως πριν.
create or replace function private.mydata_afm_bound(p_consent uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.mydata_consents c
      join public.billing_profiles bp on bp.user_id = c.client_id
     where c.id = p_consent
       and private.mydata_clean_afm(bp.afm) = c.afm
       and (c.self or exists (
             select 1 from public.mydata_afm_confirmations f
              where f.accountant_id = c.accountant_id and f.client_id = c.client_id and f.afm = c.afm)));
$$;

-- ── 5. Η ΑΔΕΙΑ ΙΣΧΥΕΙ ───────────────────────────────────────────────────────
-- Ιδια με την 20261124100000· η άδεια του ίδιου δεν ρωτά σύνδεσμο λογιστή.
create or replace function private.mydata_consent_ok(p_consent uuid, p_lease uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.mydata_consents c
     where c.id = p_consent and c.revoked_at is null and c.status <> 'paused'
       and private.mydata_lease_ok(p_lease, c.accountant_id)
       and c.client_id = (select k.lease_client from public.mydata_connections k
                           where k.accountant_id = c.accountant_id and k.lease_id = p_lease)
       and (c.self or public.accountant_link_live(c.accountant_id, c.client_id))
       and private.mydata_afm_bound(c.id)
       and private.mydata_plan_ok(c.client_id));
$$;
revoke all on function private.mydata_consent_ok(uuid, uuid) from public, anon, authenticated;

-- ── 6. Η ΣΑΡΩΣΗ ΤΩΝ ΝΕΚΡΩΝ ──────────────────────────────────────────────────
-- Ιδια με την 20261123100000. Η άδεια του ίδιου δεν έχει σύνδεσμο λογιστή για
-- να «πεθάνει»· ανακαλείται μόνο αν αλλάξει το ΑΦΜ.
create or replace function private.mydata_revoke_dead(p_owner uuid, p_accountant uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r       record;
  v_state text;
  v_n     integer := 0;
begin
  for r in select c.id, c.client_id, c.accountant_id, c.afm, c.status, c.self
             from public.mydata_consents c
            where c.revoked_at is null
              and (p_owner is null or c.client_id = p_owner)
              and (p_accountant is null or c.accountant_id = p_accountant)
            order by c.id
            for update loop
    if not private.mydata_afm_bound(r.id) then
      perform private.mydata_revoke(r.id, 'afm_changed', auth.uid());
      v_n := v_n + 1;
      continue;
    end if;
    if r.self then continue; end if;
    v_state := private.mydata_link_state(r.accountant_id, r.client_id);
    if v_state = 'dead' then
      perform private.mydata_revoke(r.id, 'unlinked', auth.uid());
      v_n := v_n + 1;
    elsif v_state = 'paused' and r.status <> 'paused' then
      update public.mydata_consents set status = 'paused', paused_at = now(), resume = null, next_retry_at = null where id = r.id;
      perform private.mydata_log(r.client_id, r.accountant_id, auth.uid(), r.afm, 'consent_paused', null, null);
    elsif v_state = 'live' and r.status = 'paused' then
      update public.mydata_consents set status = 'pending', paused_at = null, last_error_code = null where id = r.id;
    end if;
  end loop;
  return v_n;
end $$;

-- ── 7. Η ΑΔΕΙΑ ΜΟΥ: ΚΑΙ ΑΝ ΕΙΝΑΙ ΤΟΥ ΙΔΙΟΥ ────────────────────────────────────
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
      'lastManualAt', c.last_manual_at, 'more', c.resume is not null)
      from public.mydata_consents c where c.client_id = v_me and c.revoked_at is null);
end $$;

-- ── 8. «ΣΥΝΔΕΣΗ»: ΑΔΕΙΑ ΤΟΥ ΙΔΙΟΥ ─────────────────────────────────────────────
-- Κείμενο με έκδοση και αποτύπωμα (απόδειξη, ΓΚΠΔ 7§1), ρητό τικ υγείας
-- (9§2(α)), πακέτο, ΑΦΜ στο προφίλ χρέωσης. Αν υπάρχει άδεια μέσω λογιστή,
-- αλλάζει μόνο με ρητή επιβεβαίωση (`p_switch`). Κανένα διαπιστευτήριο εδώ.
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
  if p_from_year is null or p_from_year not in (v_year, v_year - 1) then
    return json_build_object('ok', false, 'reason', 'bad_period');
  end if;
  select private.mydata_clean_afm(bp.afm) into v_afm from public.billing_profiles bp where bp.user_id = v_me;
  if v_afm is null or not private.mydata_afm_ok(v_afm) then
    return json_build_object('ok', false, 'reason', 'no_afm');
  end if;
  if exists (select 1 from public.mydata_consents k
              where k.afm = v_afm and k.revoked_at is null and k.client_id <> v_me) then
    return json_build_object('ok', false, 'reason', 'afm_taken');
  end if;

  select * into v_old from public.mydata_consents where client_id = v_me and revoked_at is null;
  if found and v_old.self then return json_build_object('ok', true, 'existing', true); end if;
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

-- ── 9. «ΑΠΟΣΥΝΔΕΣΗ»: ΕΝΑ ΠΑΤΗΜΑ ──────────────────────────────────────────────
-- Σβήνουν όσα δεν καταχωρήθηκαν (`mydata_revoke`)· οι δαπάνες μένουν. Κλειδί
-- δεν υπάρχει για να σβηστεί: δεν φυλάχτηκε ποτέ (Ε2).
create or replace function public.mydata_self_disconnect()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_id uuid;
  v_n  integer := 0;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return json_build_object('ok', false, 'reason', 'anonymous'); end if;
  select id into v_id from public.mydata_consents where client_id = v_me and self and revoked_at is null;
  if v_id is not null then v_n := private.mydata_revoke(v_id, 'client', v_me); end if;
  return json_build_object('ok', true, 'deleted', v_n);
end $$;
revoke all on function public.mydata_self_disconnect() from public, anon;
grant execute on function public.mydata_self_disconnect() to authenticated;

-- ── 10. Η ΑΡΧΗ ΜΙΑΣ ΑΝΤΛΗΣΗΣ ΤΟΥ ΙΔΙΟΥ ─────────────────────────────────────────
-- Ιδιοι κανόνες με τη `mydata_sync_begin`: μία άντληση τη φορά, «Φέρε» ανά 5
-- λεπτά εκτός αν η προηγούμενη άφησε σελίδες. Χωρίς ρύθμιση άρθρου 26 (δεν
-- υπάρχει τρίτος) και χωρίς σύνδεσμο λογιστή. Μόνο ο ρόλος υπηρεσίας.
create or replace function public.mydata_self_begin(p_user uuid)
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
   where client_id = p_user and accountant_id = p_user and self and revoked_at is null and status <> 'paused'
   for update;
  if not found or not private.mydata_afm_bound(k.id) or not private.mydata_plan_ok(p_user) then
    return json_build_object('ok', false, 'reason', 'no_consent');
  end if;
  insert into public.mydata_connections (accountant_id) values (p_user) on conflict (accountant_id) do nothing;
  select * into c from public.mydata_connections where accountant_id = p_user for update;
  if c.lease_id is not null and c.lease_at > now() - interval '10 minutes' then
    return json_build_object('ok', false, 'reason', 'busy');
  end if;
  if k.last_manual_at > now() - interval '5 minutes' and k.resume is null then
    return json_build_object('ok', false, 'reason', 'too_soon', 'retryAt', k.last_manual_at + interval '5 minutes');
  end if;
  update public.mydata_connections
     set lease_id = v_lease, lease_at = now(), lease_kind = 'manual', lease_actor = p_user,
         lease_client = p_user, last_manual_at = now(), last_partial = false
   where accountant_id = p_user;
  update public.mydata_consents set last_manual_at = now() where id = k.id;
  perform private.mydata_log(p_user, p_user, p_user, k.afm, 'self_fetch', null, 'manual');
  return json_build_object('ok', true, 'lease', v_lease);
end $$;
revoke all on function public.mydata_self_begin(uuid) from public, anon, authenticated;
grant execute on function public.mydata_self_begin(uuid) to service_role;
