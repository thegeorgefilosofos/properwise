-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΑΝΑΓΝΩΡΙΣΤΙΚΟ ΤΗΣ ΤΡΑΠΕΖΙΚΗΣ ΣΥΝΔΕΣΗΣ: ΔΥΟ ΣΥΝΑΡΤΗΣΕΙΣ, ΜΟΝΟ ΓΙΑ ΤΟΝ ΔΙΑΚΟΜΙΣΤΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ. Ο `bank_connection_refs` (20260819160000) είναι πίνακας μόνο-υπηρεσίας:
-- RLS χωρίς πολιτικές και μηδέν δικαιώματα στον πελάτη. Η ανάγνωση κινήσεων
-- (lib/banking/rentSync.ts) χρειάζεται να το γράφει και να το διαβάζει. Περνά από
-- συναρτήσεις και όχι από ερώτημα πίνακα, ώστε ο scripts/guard-service-only-tables
-- να συνεχίσει να απαγορεύει κάθε άμεση πρόσβαση από την εφαρμογή.
--
-- Η εγγραφή ζητά και τον κάτοχο: αναγνωριστικό δεν δένεται ποτέ σε σύνδεση άλλου.
-- Καμία αλλαγή σε πίνακα, πολιτική ή δικαίωμα που υπάρχει.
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
