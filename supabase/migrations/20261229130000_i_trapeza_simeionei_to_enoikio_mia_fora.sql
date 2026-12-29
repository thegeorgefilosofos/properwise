-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΤΡΑΠΕΖΑ ΣΗΜΕΙΩΝΕΙ ΤΟ ΕΝΟΙΚΙΟ: ΜΙΑ ΑΝΑΓΝΩΣΗ ΤΗ ΦΟΡΑ, ΜΙΑ ΕΞΟΦΛΗΣΗ ΑΝΑ ΔΟΣΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ. Ο `bank_connection_refs` (20260819160000) είναι πίνακας μόνο-υπηρεσίας:
-- RLS χωρίς πολιτικές και μηδέν δικαιώματα στον πελάτη. Η ανάγνωση κινήσεων
-- (lib/banking/rentSync.ts) χρειάζεται να το γράφει και να το διαβάζει. Περνά από
-- συναρτήσεις και όχι από ερώτημα πίνακα, ώστε ο scripts/guard-service-only-tables
-- να συνεχίσει να απαγορεύει κάθε άμεση πρόσβαση από την εφαρμογή.
--
-- Η εγγραφή ζητά και τον κάτοχο: αναγνωριστικό δεν δένεται ποτέ σε σύνδεση άλλου.
--
-- ΔΥΟ ΑΝΑΓΝΩΣΕΙΣ ΤΑΥΤΟΧΡΟΝΑ (ο ενοικιαστής δηλώνει, το πρωινό χρονοδιάγραμμα
-- τρέχει) δεν επιτρέπεται να πατήσουν η μία την άλλη. Η `bank_sync_begin` δίνει
-- τη σύνδεση σε έναν μόνο. Η `rent_settle_from_bank` γράφει δόση και απόδειξη
-- μαζί ή τίποτα και ποτέ πάνω σε δόση που είναι ήδη πληρωμένη.
--
-- Η ΑΝΑΙΡΕΣΗ ΜΕΝΕΙ. Η δόση που γυρίζει στο απλήρωτο, από όποια οθόνη, αφήνει την
-- απόδειξή της και θυμάται ποια κίνηση απορρίφθηκε (`bank_rejected`): η επόμενη
-- ανάγνωση δεν την ξαναφέρνει. Η σκανδάλη ζει εδώ και όχι στις οθόνες, γιατί
-- η αναίρεση γράφεται σε τέσσερα σημεία (Ενοικιαστής, Σήμερα, Νόα, εισαγωγή).
--
-- Νέες στήλες: δύο, χωρίς προεπιλογή. Καμία αλλαγή σε πολιτική ή δικαίωμα.
-- ═══════════════════════════════════════════════════════════════════════════
create or replace function public.bank_ref_save(p_connection uuid, p_user uuid, p_ref text)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if coalesce(btrim(p_ref), '') = '' then return false; end if;
  if not exists (select 1 from bank_connections where id = p_connection and user_id = p_user) then return false; end if;
  insert into bank_connection_refs (connection_id, external_ref) values (p_connection, p_ref)
    on conflict (connection_id) do update set external_ref = excluded.external_ref;
  return true;
end; $$;
revoke execute on function public.bank_ref_save(uuid, uuid, text) from public, anon, authenticated;
grant  execute on function public.bank_ref_save(uuid, uuid, text) to service_role;

create or replace function public.bank_ref_of(p_connection uuid, p_user uuid)
returns text
language sql
stable
security definer
set search_path to 'public'
as $$
  select r.external_ref from bank_connection_refs r
    join bank_connections c on c.id = r.connection_id
   where r.connection_id = p_connection and c.user_id = p_user;
$$;
revoke execute on function public.bank_ref_of(uuid, uuid) from public, anon, authenticated;
grant  execute on function public.bank_ref_of(uuid, uuid) to service_role;

-- ── Ως πότε έχει διαβαστεί και ποιος διαβάζει τώρα ─────────────────────────
alter table public.bank_connection_refs add column if not exists read_through date;
comment on column public.bank_connection_refs.read_through is
  'Η ημέρα της τελευταίας ΕΠΙΤΥΧΗΜΕΝΗΣ ανάγνωσης κινήσεων. Από εδώ συνεχίζει η επόμενη, ώστε ένα διάστημα χωρίς απάντηση να μη χάσει ενοίκιο.';

create or replace function public.bank_sync_begin(p_connection uuid, p_user uuid, p_gap_seconds integer)
returns table (external_ref text, read_through date)
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  -- Το UPDATE κλειδώνει τη γραμμή: δεύτερος ταυτόχρονος βλέπει τη νέα ώρα και φεύγει.
  update bank_connections c set last_sync_at = now()
   where c.id = p_connection and c.user_id = p_user and c.status = 'active'
     and (c.last_sync_at is null or c.last_sync_at <= now() - make_interval(secs => greatest(p_gap_seconds, 0)));
  if not found then return; end if;
  return query select r.external_ref, r.read_through from bank_connection_refs r where r.connection_id = p_connection;
end; $$;
revoke execute on function public.bank_sync_begin(uuid, uuid, integer) from public, anon, authenticated;
grant  execute on function public.bank_sync_begin(uuid, uuid, integer) to service_role;

create or replace function public.bank_sync_done(p_connection uuid, p_user uuid, p_through date)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  update bank_connection_refs r set read_through = greatest(r.read_through, p_through)
    from bank_connections c
   where c.id = r.connection_id and r.connection_id = p_connection and c.user_id = p_user;
  return found;
end; $$;
revoke execute on function public.bank_sync_done(uuid, uuid, date) from public, anon, authenticated;
grant  execute on function public.bank_sync_done(uuid, uuid, date) to service_role;

-- ── Η αναίρεση ──────────────────────────────────────────────────────────────
alter table public.rent_payments add column if not exists bank_rejected text[];
comment on column public.rent_payments.bank_rejected is
  'Κινήσεις που εξόφλησαν αυτή τη δόση και αναιρέθηκαν από τον ιδιοκτήτη: αποτύπωμα και «ημέρα|ποσό». Η αυτόματη ανάγνωση δεν τις ξαναχρησιμοποιεί.';

create or replace function private.rent_undo_forgets_bank()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_key text; v_day date; v_amount numeric;
begin
  delete from rent_bank_matches where rent_payment_id = new.id returning line_key, booked_on, amount into v_key, v_day, v_amount;
  if v_day is not null then
    -- Και ημέρα με ποσό: η ίδια κατάθεση έχει άλλο αποτύπωμα στο αντίγραφο κίνησης.
    new.bank_rejected := (select array_agg(distinct x) from unnest(
      coalesce(new.bank_rejected, '{}') || array[v_key, v_day::text || '|' || round(v_amount, 2)::text]) x where x is not null);
  end if;
  return new;
end; $$;
revoke execute on function private.rent_undo_forgets_bank() from public, anon, authenticated;

drop trigger if exists rent_payments_undo_forgets_bank on public.rent_payments;
create trigger rent_payments_undo_forgets_bank before update of paid on public.rent_payments
  for each row when (old.paid is true and new.paid is not true)
  execute function private.rent_undo_forgets_bank();

-- ── Μία κίνηση, όσες δόσεις εξοφλεί, με την απόδειξή τους, ή τίποτα ──────────
create or replace function public.rent_settle_from_bank(
  p_user uuid, p_payments uuid[], p_rent_amounts numeric[], p_booked_on date, p_amount numeric,
  p_payer text, p_reference text, p_by text, p_line_key text, p_method text
) returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
declare n integer := coalesce(cardinality(p_payments), 0);
begin
  if n = 0 or n is distinct from cardinality(p_rent_amounts) or p_booked_on is null or p_line_key is null then return false; end if;
  perform 1 from rent_payments where id = any (p_payments) and user_id = p_user order by id for update;
  -- Οσο απαντούσε η τράπεζα, ο ιδιοκτήτης μπορεί να σημείωσε κάποια ή να άλλαξε ποσό.
  if (select count(*) from rent_payments r join unnest(p_payments, p_rent_amounts) as x(id, amount) on x.id = r.id
       where r.user_id = p_user and r.paid is not true and r.amount = x.amount) <> n then return false; end if;
  -- Ή να αναίρεσε αυτή ακριβώς την κίνηση, σε όποια δόση του.
  if exists (select 1 from rent_payments r where r.user_id = p_user and r.bank_rejected is not null
              and r.bank_rejected && array[p_line_key, p_booked_on::text || '|' || round(p_amount, 2)::text]) then return false; end if;
  delete from rent_bank_matches where rent_payment_id = any (p_payments);
  insert into rent_bank_matches (user_id, rent_payment_id, booked_on, amount, payer, reference, matched_by, line_key)
  select p_user, x, p_booked_on, p_amount, left(p_payer, 140), left(p_reference, 280), p_by, left(p_line_key, 120) from unnest(p_payments) x;
  -- Οι τέσσερις στήλες της είσπραξης μαζί, όπως το `paidFields` του lib/data/rent.ts.
  update rent_payments r
     set paid = true, paid_date = p_booked_on, method = p_method, days_late = greatest(0, p_booked_on - coalesce(r.due_date, p_booked_on))
   where r.id = any (p_payments);
  return true;
end; $$;
revoke execute on function public.rent_settle_from_bank(uuid, uuid[], numeric[], date, numeric, text, text, text, text, text) from public, anon, authenticated;
grant  execute on function public.rent_settle_from_bank(uuid, uuid[], numeric[], date, numeric, text, text, text, text, text) to service_role;

-- ── Η ώρα της δήλωσης γράφεται μία φορά ─────────────────────────────────────
-- Οι υπενθυμίσεις σωπαίνουν τέσσερις ημέρες από τη δήλωση (lib/rent/declaredQuiet.ts).
-- Με νέα ώρα σε κάθε κλήση, όποιος κρατά τον σύνδεσμο θα τις κρατούσε σβηστές για
-- πάντα. Το σώμα αυτούσιο από το 20261003110000· αλλάζει μόνο το `tenant_declared_at`.
create or replace function public.declare_rent_payment(
  p_token text, p_payment_id uuid, p_note text, p_pin text default null
) returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_gate text; v_link record; v_ok int;
begin
  v_gate := public.portal_pin_gate(p_token, p_pin);
  if v_gate = 'notfound' then return false; end if;
  if v_gate = 'locked' then raise exception 'portal_locked' using errcode = 'P0001'; end if;
  if v_gate = 'pin' then return null; end if;

  if not allow_public_submit('declare', p_token, 10, interval '1 hour') then
    raise exception 'portal_rate_limited' using errcode = 'P0001';
  end if;

  select * into v_link from portal_links where token = p_token;
  if not found then return false; end if;

  update rent_payments rp
     set tenant_declared = true,
         tenant_declared_at = case when rp.tenant_declared is true then coalesce(rp.tenant_declared_at, now()) else now() end,
         tenant_note = left(coalesce(p_note,''), 500)
   where rp.id = p_payment_id
     and rp.property_id = v_link.property_id::uuid
     and rp.paid = false
     and (v_link.tenant_id is null or rp.tenant_id = v_link.tenant_id);

  get diagnostics v_ok = row_count;
  return v_ok > 0;
end; $$;
revoke execute on function public.declare_rent_payment(text, uuid, text, text) from public;
grant  execute on function public.declare_rent_payment(text, uuid, text, text) to anon, authenticated, service_role;
