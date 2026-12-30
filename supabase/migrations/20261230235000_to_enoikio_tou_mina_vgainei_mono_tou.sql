-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΕΝΟΙΚΙΟ ΤΟΥ ΜΗΝΑ ΒΓΑΙΝΕΙ ΜΟΝΟ ΤΟΥ, ΟΠΩΣ ΤΟ ΛΕΕΙ Η ΟΘΟΝΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Εντολή ιδιοκτήτη 30/12/2026: δοκιμή κάθε
-- διαδικασίας με εικονικούς πελάτες και διόρθωση όσων βρεθούν. Όχι νόμος.
--
-- 1. ΟΙ ΔΟΣΕΙΣ. Η οθόνη γράφει «Οι μηνιαίες δόσεις δημιουργούνται αυτόματα», όμως
--    τις έφτιαχνε μόνο ο περιηγητής: στην αποθήκευση της μίσθωσης και όταν ο
--    ιδιοκτήτης άνοιγε τη «Μίσθωση και εγγύηση». Την 1η του μήνα η πύλη του
--    ενοικιαστή έγραφε «Καμία οφειλή» και η Επισκόπηση δεν περίμενε τίποτα.
--    Μέτρηση στο staging: μίσθωση τριών μηνών, 0,00€ αντί για 1.950,00€.
--
--    ΜΟΝΟ ΟΣΕΣ ΕΙΝΑΙ ΜΕΤΑ ΤΗΝ ΤΕΛΕΥΤΑΙΑ (ή, χωρίς καμία, η τρέχουσα): παλιά δόση που
--    έσβησε ο ιδιοκτήτης δεν ξαναγεννιέται. Ίδιος κανόνας με το lib/rent/frequency.ts:
--    κλειδί ο πρώτος μήνας, βήμα η συχνότητα, ποσό (ενοίκιο + υπηρεσίες) × μήνες,
--    η πρώτη λήξη ποτέ πριν από την έναρξη, τίποτα μετά την αποχώρηση ή τη λήξη
--    (15/12 έως 14/12 είναι δώδεκα δόσεις).
--    Τρέχει μετά τις αναπροσαρμογές (03:10), ώστε η δόση να έχει το νέο ποσό.
--
-- 2. Ο ΚΩΔΙΚΟΣ ΤΗΣ ΠΥΛΗΣ. Γινόταν δεκτό «12345678901234», ενώ η πύλη έκοβε στους 12:
--    ο ενοικιαστής δεν έμπαινε ποτέ. Τώρα 4 έως 8 ψηφία, χωρίς κενά.
--
-- 3. CHECK-IN. Τρεις υποβολές την ώρα ανά σύνδεσμο: η τετραμελής παρέα κλειδωνόταν.
--    Τώρα 12. Γέννηση στο μέλλον, άφιξη πριν από χρόνια και 99999999999 άτομα δεν
--    περνούν.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── ΠΟΣΟ ΕΠΙΒΑΡΥΝΕΤΑΙ Ο ΕΝΟΙΚΙΑΣΤΗΣ ΑΠΟ ΤΙΣ ΥΠΗΡΕΣΙΕΣ (lib/rent/services.ts) ──
create or replace function private.jnum(v jsonb)
returns numeric language sql immutable set search_path = ''
as $$
  select case when jsonb_typeof(v) = 'number' then greatest((v #>> '{}')::numeric, 0)
              when jsonb_typeof(v) = 'string' and (v #>> '{}') ~ '^\s*\d+(\.\d+)?\s*$' then (v #>> '{}')::numeric
              else 0 end;
$$;
create or replace function private.tenant_services_charge(p_services jsonb, p_cleaning jsonb)
returns numeric language sql immutable set search_path = ''
as $$
  with l as (
    select case when r ? 'cost' or r ? 'payer' then private.jnum(r -> 'cost')
                when (r -> 'included') = 'false'::jsonb then 0
                else greatest(private.jnum(r -> 'cost_owner'), private.jnum(r -> 'charged_tenant')) end as cost,
           case when r ? 'cost' or r ? 'payer' then r ->> 'payer'
                when private.jnum(r -> 'charged_tenant') > 0 and private.jnum(r -> 'cost_owner') > 0 then 'split'
                when private.jnum(r -> 'charged_tenant') > 0 then 'tenant' end as payer
      from jsonb_array_elements(case when jsonb_typeof(p_services) = 'array' then p_services else '[]'::jsonb end) r
     where jsonb_typeof(r) = 'object' and btrim(coalesce(r ->> 'name', '')) <> ''
    union all
    select greatest(private.jnum(p_cleaning -> 'total_owner'), private.jnum(p_cleaning -> 'total_tenant')),
           case when private.jnum(p_cleaning -> 'total_tenant') > 0 and private.jnum(p_cleaning -> 'total_owner') > 0 then 'split'
                when private.jnum(p_cleaning -> 'total_tenant') > 0 then 'tenant' end
     where jsonb_typeof(p_cleaning) = 'object'
  )
  select coalesce(sum(case payer when 'tenant' then cost when 'split' then cost / 2 else 0 end), 0) from l;
$$;

-- Ο τελευταίος μισθωτικός μήνας (lib/facts/leaseYear.ts, lastLeaseMonth): 15/12 έως 14/12 είναι
-- δώδεκα δόσεις, όχι δεκατρείς. Νέος μήνας μόνο αν η ημέρα της έναρξης πέφτει πριν από το τέλος.
create or replace function private.last_lease_month(p_start date, p_end date)
returns date language sql immutable set search_path = ''
as $$
  select case when p_end is null then null else greatest(date_trunc('month', p_start)::date,
    (date_trunc('month', p_end) - case when extract(day from p_end) >
      least(extract(day from p_start), extract(day from date_trunc('month', p_end) + interval '1 month - 1 day'))
      then interval '0' else interval '1 month' end)::date) end;
$$;

create or replace function private.generate_rent_instalments(p_today date default (now() at time zone 'Europe/Athens')::date)
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare v_n integer;
begin
  with t as (
    select t.id, t.property_id, t.user_id, t.lease_start,
           greatest(t.monthly_rent, 0) as base,
           private.tenant_services_charge(to_jsonb(t.streaming), to_jsonb(t.cleaning))
             + case when t.parking_extra then greatest(coalesce(t.parking_extra_price, 0), 0) else 0 end as svc,
           case t.payment_frequency when 'quarterly' then 3 when 'bimonthly' then 2 else 1 end as step,
           least(greatest(coalesce(t.rent_due_day, 1), 1), 28)::int as due_day,
           least(date_trunc('month', p_today)::date, private.last_lease_month(t.lease_start, t.lease_end), private.last_lease_month(t.lease_start, t.move_out_date)) as last_month,
           (select max(make_date(r.period_year, r.period_month, 1)) from public.rent_payments r where r.tenant_id = t.id) as newest
      from public.tenants t
     where t.monthly_rent > 0 and t.lease_start is not null and t.lease_start <= p_today
       and coalesce(t.status, 'active') <> 'past'
       and t.property_id is not null and t.user_id is not null
  ), p as (
    select t.*, g::date as period
      from t
      cross join lateral generate_series(date_trunc('month', t.lease_start)::timestamp, t.last_month::timestamp, make_interval(months => t.step)) g
  ), wanted as (
    select p.*, max(p.period) over (partition by p.id) as latest from p
  ), ins as (
    insert into public.rent_payments (tenant_id, property_id, user_id, period_year, period_month, amount, base_rent, services_charge, paid, due_date)
      select w.id, w.property_id, w.user_id, extract(year from w.period)::int, extract(month from w.period)::int,
             round((w.base + w.svc) * w.step, 2), round(w.base * w.step, 2), round(w.svc * w.step, 2), false,
             greatest(w.period + (w.due_day - 1), w.lease_start)
        from wanted w
       where case when w.newest is null then w.period = w.latest else w.period > w.newest end
    on conflict (tenant_id, period_year, period_month, part) do nothing
    returning 1
  )
  select count(*) into v_n from ins;
  return v_n;
end $$;
alter function private.generate_rent_instalments(date) owner to postgres;
revoke all on function private.generate_rent_instalments(date) from public, anon, authenticated;
revoke all on function private.last_lease_month(date, date) from public, anon, authenticated;
revoke all on function private.jnum(jsonb) from public, anon, authenticated;
revoke all on function private.tenant_services_charge(jsonb, jsonb) from public, anon, authenticated;

do $do$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('rent-instalments-daily') where exists (select 1 from cron.job where jobname = 'rent-instalments-daily');
    perform cron.schedule('rent-instalments-daily', '14 3 * * *', $cron$ select private.generate_rent_instalments(); $cron$);
  end if;
end $do$;

-- ── Ο ΚΩΔΙΚΟΣ ΤΗΣ ΠΥΛΗΣ ─────────────────────────────────────────────────────
create or replace function public.set_portal_pin(p_token text, p_pin text)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $$
declare v_ok int; v_pin text := regexp_replace(coalesce(p_pin, ''), '\s', '', 'g');
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_pin <> '' and v_pin !~ '^[0-9]{4,8}$' then
    raise exception 'pin_format' using errcode = '22023';
  end if;
  update portal_links
    set pin_hash = case when v_pin = '' then null else crypt(v_pin, gen_salt('bf')) end
    where token = p_token and user_id = auth.uid();
  get diagnostics v_ok = row_count;
  return v_ok > 0;
end; $$;

-- ── CHECK-IN: Η ΠΑΡΕΑ ΧΩΡΑΕΙ, ΤΑ ΑΔΥΝΑΤΑ ΟΧΙ ────────────────────────────────
create or replace function public.submit_checkin(p_token text, p_full_name text, p_id_number text, p_nationality text, p_birth_date text, p_phone text, p_email text, p_arrival_date text, p_guests integer, p_accepts boolean, p_privacy_consent boolean)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare v_link record; v_birth date := nullif(p_birth_date, '')::date; v_arrival date := nullif(p_arrival_date, '')::date;
begin
  select id into v_link from checkin_links
   where token = p_token and active = true and (expires_at is null or expires_at > now());
  if not found then return false; end if;
  if coalesce(trim(p_full_name), '') = '' then return false; end if;
  if coalesce(p_privacy_consent, false) = false then return false; end if;
  if v_birth > current_date or v_birth < date '1900-01-01'
     or v_arrival < current_date - 30 or v_arrival > current_date + 1095
     or p_guests < 1 or p_guests > 50 then
    raise exception 'checkin_invalid' using errcode = '22023';
  end if;

  -- Η ΣΕΙΡΑ. Μετά την αναμονή η γραμμή ξαναδιαβάζεται με το ίδιο κουπόνι: ο
  -- σύνδεσμος μπορεί στο μεταξύ να απενεργοποιήθηκε, να έληξε ή να άλλαξε.
  select * into v_link from checkin_links
   where id = v_link.id and token = p_token
     and active = true and (expires_at is null or expires_at > now())
     for no key update;
  if not found then return false; end if;

  if not allow_public_submit('checkin', p_token, 12, interval '1 hour') then return false; end if;

  insert into guest_checkins(token, user_id, client_id, property_id, full_name, id_number, nationality, birth_date, phone, email, arrival_date, guests_count, accepts_rules, privacy_consent, privacy_consent_at)
    values (p_token, v_link.user_id, v_link.client_id, v_link.property_id, left(p_full_name,160), left(p_id_number,60),
            left(p_nationality,60), v_birth, left(p_phone,40), left(p_email,160),
            v_arrival, p_guests, coalesce(p_accepts,false), true, now());

  -- Νέα έκδοση της γραμμής: όποια υποβολή περιμένει με παλιά φωτογραφία
  -- (REPEATABLE READ, SERIALIZABLE) παίρνει 40001 αντί να ξεπεράσει το ταβάνι.
  update checkin_links set token = token where id = v_link.id;
  return true;
end; $$;
