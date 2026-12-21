-- ═══════════════════════════════════════════════════════════════════════════
-- myDATA ΜΕΣΩ ΤΟΥ ΛΟΓΙΣΤΗ ΣΕ ΚΑΘΕ ΠΑΚΕΤΟ
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: Απόφαση ιδιοκτήτη 21/12/2026 (πρόγραμμα για λογιστές, σημείο 2): «Ο
-- λογιστής το στήνει, ο πελάτης απλώς λέει «ναι»». Το «Επιτρέπω» προς τον
-- λογιστή γίνεται χωρίς χρέωση για τον πελάτη στο δωρεάν πακέτο που είναι
-- συνδεδεμένος με το γραφείο του λογιστή.
--
-- ΤΙ ΗΤΑΝ. Η Σύνδεση myDATA ζητούσε «Ιδιοκτήτης+» από τον πελάτη σε κάθε
-- σημείο (20261124100000 §11): άδεια, στόχοι άντλησης, κάθε σελίδα, η
-- καταχώρηση από τα Εισερχόμενα και η γραμμή του λογιστή.
--
-- ΤΙ ΑΛΛΑΖΕΙ. Νέος έλεγχος `private.mydata_client_ok(πελάτης, λογιστής)`: το
-- πακέτο του πελάτη (`mydata_plan_ok`, αμετάβλητο) Ή ζωντανή σύνδεση του
-- πελάτη με ΑΥΤΟΝ τον λογιστή (`accountant_link_live`, που ζητά και τους
-- όρους του γραφείου). Μπαίνει στη θέση του `mydata_plan_ok` μόνο στις
-- διαδρομές του λογιστή. Ανάκληση του συνδέσμου = τέλος της δωρεάν πρόσβασης,
-- όπως ήδη τέλος της άντλησης.
--
-- ΤΙ ΔΕΝ ΑΛΛΑΖΕΙ.
--   · Το δικό του κλειδί του ιδιοκτήτη (`mydata_self_*`, `mydata_auto_*`) μένει
--     στο «Ιδιοκτήτης+»: `FEATURE_MIN_PLAN.mydata_sync` και `mydata_min_plan()`.
--     Η άδεια `self` έχει `accountant_id = client_id`, οπότε ο νέος έλεγχος
--     πέφτει πάντα στο πακέτο.
--   · Η συγκατάθεση ΓΚΠΔ: ίδιο κείμενο, ίδια έκδοση και αποτύπωμα, ίδιο ρητό
--     τικ για δεδομένα υγείας, ίδιο ΑΦΜ που επιβεβαιώνει ο λογιστής.
--
-- Τα σώματα είναι αυτούσια από την τελευταία γραφή τους (20261124100000,
-- 20261207100000)· αλλάζει μόνο η κλήση του ελέγχου. Στην καταχώρηση από τα
-- Εισερχόμενα ο έλεγχος πάει μετά την ανάγνωση του παραστατικού, για να ξέρει
-- από ποιον λογιστή ήρθε. Η TS πλευρά: `mydataViaAccountant`
-- (lib/billing/entitlements.ts). Η συμπεριφορά: scripts/db/mydata-probe.sql §12ι.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function private.mydata_client_ok(p_client uuid, p_accountant uuid)
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select private.mydata_plan_ok(p_client)
      or (p_accountant is not null and p_client is not null and p_accountant <> p_client
          and public.accountant_link_live(p_accountant, p_client));
$$;
alter function private.mydata_client_ok(uuid, uuid) owner to postgres;
revoke all on function private.mydata_client_ok(uuid, uuid) from public, anon, authenticated;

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
       and private.mydata_client_ok(c.client_id, c.accountant_id));
$$;

create or replace function public.mydata_sync_targets(p_accountant uuid, p_lease uuid, p_kind text, p_parser text default null)
returns table (consent_id uuid, afm text, window_from date, last_mark bigint, resume jsonb)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.mydata_lease_ok(p_lease, p_accountant) then return; end if;
  update public.mydata_connections set lease_parser = p_parser where accountant_id = p_accountant and lease_id = p_lease;
  perform private.mydata_revoke_dead(null, p_accountant);
  return query
    select c.id, c.afm, c.window_from, c.last_mark, c.resume
      from public.mydata_consents c
     where c.accountant_id = p_accountant and c.revoked_at is null and c.status <> 'paused'
       -- ΑΝΑ ΠΕΛΑΤΗ: μόνο η άδεια του πελάτη της μίσθωσης, με επιβεβαιωμένο ΑΦΜ.
       and c.client_id = (select k.lease_client from public.mydata_connections k
                           where k.accountant_id = p_accountant and k.lease_id = p_lease)
       and private.mydata_afm_bound(c.id)
       and private.mydata_client_ok(c.client_id, c.accountant_id)
       and (p_kind = 'manual' or c.last_error_code is distinct from 'quarantine'
            or c.quarantine_at is null or c.quarantine_at <= now() - interval '7 days'
            or c.parser_version is distinct from p_parser)
       and (p_kind <> 'retry' or (c.next_retry_at is not null and c.next_retry_at <= now()))
       and (p_kind in ('manual', 'nightly') or c.status <> 'forbidden')
     order by c.last_sync_at nulls first, c.granted_at;
end $$;

create or replace function public.mydata_sync_begin(p_accountant uuid, p_kind text, p_actor uuid default null, p_client uuid default null)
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
  if p_kind is distinct from 'manual' then return json_build_object('ok', false, 'reason', 'bad_kind'); end if;
  if p_accountant is null or p_actor is null or p_actor <> p_accountant then
    return json_build_object('ok', false, 'reason', 'no_actor');
  end if;
  if p_client is null then return json_build_object('ok', false, 'reason', 'no_client'); end if;
  select * into c from public.mydata_connections where accountant_id = p_accountant for update;
  if not found or c.joint_version is distinct from private.mydata_joint_version() then
    return json_build_object('ok', false, 'reason', 'joint_terms');
  end if;
  select * into k from public.mydata_consents
   where accountant_id = p_accountant and client_id = p_client and revoked_at is null and status <> 'paused'
   for update;
  if not found or not private.mydata_afm_bound(k.id) or not private.mydata_client_ok(p_client, p_accountant)
     or not public.accountant_link_live(p_accountant, p_client) then
    return json_build_object('ok', false, 'reason', 'no_consent');
  end if;
  if c.lease_id is not null and c.lease_at > now() - interval '10 minutes' then
    return json_build_object('ok', false, 'reason', 'busy');
  end if;
  if k.last_manual_at > now() - interval '5 minutes' and k.resume is null then
    return json_build_object('ok', false, 'reason', 'too_soon', 'retryAt', k.last_manual_at + interval '5 minutes');
  end if;
  update public.mydata_connections
     set lease_id = v_lease, lease_at = now(), lease_kind = 'manual', lease_actor = p_actor,
         lease_client = p_client, last_manual_at = now(), last_partial = false
   where accountant_id = p_accountant;
  update public.mydata_consents set last_manual_at = now() where id = k.id;
  -- Κάθε χρήση του κλειδιού γράφεται: ποιος, πότε, για ποιον πελάτη. Ποτέ το ίδιο το κλειδί.
  perform private.mydata_log(p_client, p_accountant, p_actor, k.afm, 'key_used', null, 'manual');
  return json_build_object('ok', true, 'lease', v_lease);
end $$;

create or replace function public.mydata_consent_grant(
  p_accountant uuid, p_from_year integer, p_text_version text, p_text_hash text, p_health boolean,
  p_switch boolean default false)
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
  v_id   uuid;
  v_conf text;
  v_drop integer;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return json_build_object('ok', false, 'reason', 'anonymous'); end if;
  if not private.mydata_consent_text_ok(p_text_version, p_text_hash) then
    return json_build_object('ok', false, 'reason', 'text_outdated');
  end if;
  if p_health is not true then return json_build_object('ok', false, 'reason', 'health_unchecked'); end if;
  -- Η Σύνδεση myDATA από το «Ιδιοκτήτης+» (§11, απόφαση ιδιοκτήτη 24/11/2026)·
  -- προς λογιστή με ζωντανή σύνδεση σε κάθε πακέτο (απόφαση ιδιοκτήτη 21/12/2026).
  if not private.mydata_client_ok(v_me, p_accountant) then
    return json_build_object('ok', false, 'reason', 'plan_required');
  end if;
  if p_accountant is null or p_accountant = v_me then return json_build_object('ok', false, 'reason', 'not_linked'); end if;
  if not exists (select 1 from public.accountant_clients ac
                  where ac.accountant_id = p_accountant and ac.owner_id = v_me and ac.active)
     or not public.accountant_link_live(p_accountant, v_me) then
    return json_build_object('ok', false, 'reason', 'not_linked');
  end if;
  if p_from_year is null or p_from_year not in (v_year, v_year - 1) then
    return json_build_object('ok', false, 'reason', 'bad_period');
  end if;
  select private.mydata_clean_afm(bp.afm) into v_afm
    from public.billing_profiles bp where bp.user_id = v_me;
  if v_afm is null or not private.mydata_afm_ok(v_afm) then
    return json_build_object('ok', false, 'reason', 'no_afm');
  end if;
  select f.afm into v_conf from public.mydata_afm_confirmations f
   where f.accountant_id = p_accountant and f.client_id = v_me;
  if v_conf is null then return json_build_object('ok', false, 'reason', 'afm_unconfirmed'); end if;
  if v_conf <> v_afm then return json_build_object('ok', false, 'reason', 'afm_mismatch'); end if;
  if exists (select 1 from public.mydata_consents k
              where k.afm = v_afm and k.revoked_at is null and k.client_id <> v_me) then
    return json_build_object('ok', false, 'reason', 'afm_taken');
  end if;

  select * into v_old from public.mydata_consents where client_id = v_me and revoked_at is null;
  if found and v_old.accountant_id = p_accountant then
    return json_build_object('ok', true, 'existing', true);
  end if;
  -- ΑΛΛΑΓΗ ΛΟΓΙΣΤΗ ΜΟΝΟ ΜΕ ΡΗΤΗ ΕΠΙΒΕΒΑΙΩΣΗ (Σ6 νομικού ελέγχου). Η οθόνη λέει
  -- πόσα σβήνουν: τα παραστατικά που δεν καταχωρήθηκαν. Οι δαπάνες μένουν.
  if found and p_switch is not true then
    return json_build_object('ok', false, 'reason', 'switch_confirm',
      'pending', (select count(*) from public.mydata_docs d where d.consent_id = v_old.id and d.status not in ('filed', 'linked')));
  end if;
  if found then v_drop := private.mydata_revoke(v_old.id, 'switched', v_me); end if;

  insert into public.mydata_consents (client_id, accountant_id, afm, window_from, consent_text_version, consent_text_hash, health_consent)
  values (v_me, p_accountant, v_afm, make_date(p_from_year, 1, 1), p_text_version, p_text_hash, true)
  returning id into v_id;
  perform private.mydata_log(v_me, p_accountant, v_me, v_afm, 'consent_granted', null, null);
  return json_build_object('ok', true, 'existing', false, 'deleted', coalesce(v_drop, 0));
end $$;

create or replace function public.mydata_clients_status()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_me uuid := auth.uid();
begin
  if not private.mfa_satisfied() or not private.mydata_aal2() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return '[]'::json; end if;
  return coalesce((
    select json_agg(r order by r->>'name') from (
      select json_build_object(
        'ownerId',     ac.owner_id,
        'name',        coalesce(nullif(btrim(bp.owner_name), ''), nullif(btrim(bp.full_name), ''), 'Πελάτης'),
        'consent',     c.id is not null,
        'status',      c.status,
        'lastSyncAt',  c.last_sync_at,
        'lastNew',     c.last_new,
        'error',       c.last_error_code,
        'nextRetryAt', c.next_retry_at,
        'lastManualAt', c.last_manual_at,
        -- Η τελευταία άντληση άφησε σελίδες: το επόμενο πάτημα συνεχίζει αμέσως.
        'more',        c.resume is not null,
        -- Το πακέτο του ΠΕΛΑΤΗ περιλαμβάνει τη Σύνδεση myDATA. Μόνο ναι/όχι· ποτέ ποιο πακέτο.
        'planOk',      private.mydata_client_ok(ac.owner_id, v_me),
        -- Μόνο πλήθος: το περιεχόμενο των εκκρεμών μένει στον ιδιοκτήτη.
        'pending',     (select count(*) from public.mydata_docs d where d.consent_id = c.id and d.status = 'pending'),
        'afmConfirmed', exists (select 1 from public.mydata_afm_confirmations f
                                 where f.accountant_id = v_me and f.client_id = ac.owner_id),
        'quarantined', (select count(*) from public.mydata_quarantine q where q.consent_id = c.id),
        'afmChangedAt', (select x.changed_at from private.mydata_afm_changes x
                          where x.client_id = ac.owner_id and x.changed_at > ac.linked_at)
      ) as r
      from public.accountant_clients ac
      left join public.billing_profiles bp on bp.user_id = ac.owner_id
      left join public.mydata_consents c
        on c.client_id = ac.owner_id and c.accountant_id = v_me and c.revoked_at is null
      where ac.accountant_id = v_me and ac.active
        and private.mydata_link_state(v_me, ac.owner_id) <> 'dead'
    ) s
  ), '[]'::json);
end $$;

create or replace function public.mydata_doc_link(p_doc uuid, p_expense uuid, p_property uuid, p_label text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me  uuid := auth.uid();
  d     public.mydata_docs%rowtype;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  -- Πακέτο του πελάτη (29/11/2026): από «Ιδιοκτήτης+» (§13).
  select * into d from public.mydata_docs where id = p_doc and client_id = v_me and status = 'pending' for update;
  if not found then return json_build_object('ok', false, 'reason', 'not_found'); end if;
  if not private.mydata_client_ok(v_me, (select c.accountant_id from public.mydata_consents c where c.id = d.consent_id)) then
    return json_build_object('ok', false, 'reason', 'plan_required');
  end if;
  if p_expense is null or p_expense is distinct from private.mydata_match_expense(
       v_me, p_property, d.counterpart_afm, d.counterpart_name, p_label,
       case when d.is_credit then -1 else 1 end * d.gross_cents, d.aa, d.issue_date) then
    return json_build_object('ok', false, 'reason', 'mismatch');
  end if;
  update public.mydata_docs
     set status = 'linked', expense_id = p_expense, decided_at = now(), filed_by = 'user'
   where id = d.id;
  return json_build_object('ok', true);
end $$;

create or replace function public.mydata_doc_filed(p_doc uuid, p_expense uuid, p_category text default null)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me  uuid := auth.uid();
  d     public.mydata_docs%rowtype;
  e     record;
  v_sig integer;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  select * into d from public.mydata_docs where id = p_doc and client_id = v_me;
  if not found then return json_build_object('ok', false, 'reason', 'not_found'); end if;
  if not private.mydata_client_ok(v_me, (select c.accountant_id from public.mydata_consents c where c.id = d.consent_id)) then
    return json_build_object('ok', false, 'reason', 'plan_required');
  end if;
  if d.status not in ('pending', 'filed') then return json_build_object('ok', false, 'reason', 'not_pending'); end if;
  select id, user_id, amount, vat_amount, dedup_hash into e from public.expenses where id = p_expense;
  v_sig := case when d.is_credit then -1 else 1 end;
  if not found or e.user_id is distinct from v_me
     or e.dedup_hash is distinct from ('mydata:' || d.mark)
     or round(e.amount * 100)::bigint <> v_sig * d.gross_cents
     or round(coalesce(e.vat_amount, 0) * 100)::bigint <> v_sig * d.vat_cents then
    return json_build_object('ok', false, 'reason', 'mismatch');
  end if;
  update public.mydata_docs
     set status = 'filed', expense_id = p_expense, decided_at = now(), filed_by = 'user',
         category = case when p_category ~ '^[a-z_]{1,32}$' then p_category else category end
   where id = p_doc;
  return json_build_object('ok', true);
end $$;
