-- ═══════════════════════════════════════════════════════════════════════════
-- ΟΙ ΔΙΑΜΟΝΕΣ ΤΗΣ ΠΛΑΤΦΟΡΜΑΣ ΜΠΑΙΝΟΥΝ ΣΕ ΚΑΘΕ ΠΑΚΕΤΟ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Εντολή ιδιοκτήτη 30/12/2026: δοκιμή κάθε
-- διαδικασίας με εικονικούς πελάτες και διόρθωση όσων βρεθούν. Όχι νόμος.
--
-- 1. ΤΟ CSV ΤΟΥ AIRBNB ΚΑΙ ΤΟΥ BOOKING. Κάθε πακέτο υπόσχεται «Airbnb και Booking: τι
--    δηλώνεις κάθε μήνα» και η αρχική δείχνει «Εισαγωγή CSV Airbnb» σε όλους. Η
--    προεπισκόπηση έβγαζε σωστά ποσά και η καταχώρηση αρνιόταν πάντα κάτω από τον
--    «Επαγγελματία» (42501 στις clients και client_stays, 20261003140000). Μέτρηση στο
--    staging: τρεις στους τρεις οικοδεσπότες, σε δωρεάν, solo και δοκιμή.
--
--    Ανοίγει ΜΟΝΟ ο συγκεντρωτικός επισκέπτης του καναλιού, με σταθερό όνομα και χωρίς
--    στοιχεία προσώπου και οι διαμονές που κρέμονται από αυτόν (lib/data/strImport.ts).
--    Το πελατολόγιο με ονόματα, σχόλια και έγγραφα μένει όπου ήταν.
--
-- 2. Η ΔΙΟΡΘΩΣΗ ΣΕ ΟΣΟΥΣ ΕΙΔΑΝ ΤΟ ΠΟΣΟ. Λογαριασμός που γράφτηκε πριν από τη διόρθωση
--    και έβαλε ακίνητο μετά διάβαζε «το ποσό σου μπορεί να άλλαξε» χωρίς να έχει δει
--    ποτέ ποσό. Τώρα όποιος έχει ακίνητα τη βλέπει μόνο αν κάποιο
--    υπήρχε πριν από τη διόρθωση.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function private.is_channel_client_name(p_name text)
returns boolean language sql immutable set search_path = ''
as $$ select p_name in ('Κρατήσεις Airbnb', 'Κρατήσεις Booking') $$;

create or replace function private.is_channel_stay(p_client_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.clients c
    where c.id = p_client_id and c.user_id = (select auth.uid()) and c.type = 'client' and private.is_channel_client_name(c.full_name));
$$;
revoke all on function private.is_channel_client_name(text) from public, anon;
revoke all on function private.is_channel_stay(uuid) from public, anon;
grant execute on function private.is_channel_client_name(text), private.is_channel_stay(uuid) to authenticated, service_role;

drop policy if exists plan_ins_clients on public.clients;
create policy plan_ins_clients on public.clients as restrictive for insert to authenticated
  with check ((select public.my_plan_rank()) >= public.plan_rank('agency')
    or (type = 'client' and private.is_channel_client_name(full_name) and afm is null and phone is null and email is null));

drop policy if exists plan_ins_client_stays on public.client_stays;
create policy plan_ins_client_stays on public.client_stays as restrictive for insert to authenticated
  with check ((select public.my_plan_rank()) >= public.plan_rank('agency') or private.is_channel_stay(client_id));
drop policy if exists plan_upd_client_stays on public.client_stays;
create policy plan_upd_client_stays on public.client_stays as restrictive for update to authenticated
  using ((select public.my_plan_rank()) >= public.plan_rank('agency') or private.is_channel_stay(client_id))
  with check ((select public.my_plan_rank()) >= public.plan_rank('agency') or private.is_channel_stay(client_id));

create or replace function public.my_corrections()
returns table (id uuid, published_at timestamptz, area text, summary_el text, summary_en text, source text, source_url text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.mfa_satisfied() then raise exception 'mfa_required' using errcode = '42501'; end if;
  return query
  select c.id, c.published_at, c.area, c.summary_el, c.summary_en, c.source, c.source_url
    from public.corrections c
    join auth.users u on u.id = (select auth.uid())
   where c.published_at <= now()
     and c.published_at >= u.created_at
     and c.published_at > now() - interval '365 days'
     and (exists (select 1 from public.user_properties p where p.user_id = u.id and p.created_at < c.published_at)
          or not exists (select 1 from public.user_properties p where p.user_id = u.id))
     and not exists (select 1 from public.correction_reads r where r.user_id = u.id and r.correction_id = c.id)
     and private.correction_concerns(u.id, c.area)
   order by c.published_at desc
   limit 10;
end;
$$;
revoke all on function public.my_corrections() from public, anon, authenticated;
grant execute on function public.my_corrections() to authenticated, service_role;
