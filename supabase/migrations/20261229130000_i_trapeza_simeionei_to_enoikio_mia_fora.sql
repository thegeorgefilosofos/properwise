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
  'Αποτυπώματα κινήσεων που εξόφλησαν αυτή τη δόση και αναιρέθηκαν από τον ιδιοκτήτη. Η αυτόματη ανάγνωση δεν τις ξαναχρησιμοποιεί.';

create or replace function private.rent_undo_forgets_bank()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_key text;
begin
  delete from rent_bank_matches where rent_payment_id = new.id returning line_key into v_key;
  if v_key is not null and not (v_key = any (coalesce(new.bank_rejected, '{}'))) then
    new.bank_rejected := array_append(coalesce(new.bank_rejected, '{}'), v_key);
  end if;
  return new;
end; $$;
revoke execute on function private.rent_undo_forgets_bank() from public, anon, authenticated;

drop trigger if exists rent_payments_undo_forgets_bank on public.rent_payments;
create trigger rent_payments_undo_forgets_bank before update of paid on public.rent_payments
  for each row when (old.paid is true and new.paid is not true)
  execute function private.rent_undo_forgets_bank();

-- ── Μία δόση, με την απόδειξή της, ή τίποτα ─────────────────────────────────
create or replace function public.rent_settle_from_bank(
  p_user uuid, p_payment uuid, p_rent_amount numeric, p_booked_on date, p_amount numeric,
  p_payer text, p_reference text, p_by text, p_line_key text, p_method text
) returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
declare v record;
begin
  select id, amount, due_date, paid, bank_rejected into v from rent_payments
   where id = p_payment and user_id = p_user for update;
  -- Οσο απαντούσε η τράπεζα, ο ιδιοκτήτης μπορεί να τη σημείωσε ή να άλλαξε ποσό.
  if not found or v.paid is true or v.amount is distinct from p_rent_amount then return false; end if;
  if p_booked_on is null or p_line_key is null or p_line_key = any (coalesce(v.bank_rejected, '{}')) then return false; end if;
  delete from rent_bank_matches where rent_payment_id = p_payment;
  insert into rent_bank_matches (user_id, rent_payment_id, booked_on, amount, payer, reference, matched_by, line_key)
  values (p_user, p_payment, p_booked_on, p_amount, left(p_payer, 140), left(p_reference, 280), p_by, left(p_line_key, 120));
  -- Οι τέσσερις στήλες της είσπραξης μαζί, όπως το `paidFields` του lib/data/rent.ts.
  update rent_payments
     set paid = true, paid_date = p_booked_on, method = p_method, days_late = greatest(0, p_booked_on - coalesce(v.due_date, p_booked_on))
   where id = p_payment;
  return true;
end; $$;
revoke execute on function public.rent_settle_from_bank(uuid, uuid, numeric, date, numeric, text, text, text, text, text) from public, anon, authenticated;
grant  execute on function public.rent_settle_from_bank(uuid, uuid, numeric, date, numeric, text, text, text, text, text) to service_role;
