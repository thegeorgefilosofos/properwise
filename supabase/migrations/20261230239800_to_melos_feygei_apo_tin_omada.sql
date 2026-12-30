-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΜΕΛΟΣ ΦΕΥΓΕΙ ΜΟΝΟ ΤΟΥ ΑΠΟ ΤΗΝ ΟΜΑΔΑ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Εντολή ιδιοκτήτη 30/12/2026: δοκιμή κάθε
-- διαδικασίας με εικονικούς πελάτες και διόρθωση όσων βρεθούν. Όχι νόμος.
--
-- Όποιος δεχόταν μια πρόσκληση δεν είχε τρόπο να φύγει: μόνο ο ιδιοκτήτης αφαιρούσε
-- μέλος (`revoke_org_member`). Η `leave_org` σβήνει ΜΟΝΟ τη δική του ενεργή γραμμή και
-- ποτέ του ιδιοκτήτη. Σβήνει, δεν γράφει `revoked`: εκείνο σημαίνει «Δεν δέχτηκε»
-- (20261230238000). Ο ιδιοκτήτης το διαβάζει στη Δραστηριότητα.
--
-- ΚΑΜΙΑ ΠΟΛΙΤΙΚΗ RLS ΔΕΝ ΑΛΛΑΖΕΙ.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.leave_org(p_org uuid)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_email text;
  v_owner uuid;
begin
  if not private.mfa_satisfied() then raise exception 'mfa_required' using errcode = '42501'; end if;
  if v_me is null or p_org is null then return false; end if;
  delete from public.organization_members m
   where m.org_id = p_org and m.user_id = v_me and m.status = 'active' and m.role <> 'owner'
  returning m.email into v_email;
  if not found then return false; end if;
  select o.owner_user_id into v_owner from public.organizations o where o.id = p_org;
  insert into public.activity_log(user_id, actor_id, actor_email, action, entity, entity_id, metadata)
  values (v_owner, v_me, v_email, 'member_left', 'organization', p_org::text, jsonb_build_object('email', v_email));
  return true;
end $$;
alter function public.leave_org(uuid) owner to postgres;
revoke all     on function public.leave_org(uuid) from public, anon;
grant  execute on function public.leave_org(uuid) to authenticated;
comment on function public.leave_org(uuid) is
  'Ο συνδεδεμένος φεύγει από ομάδα στην οποία είναι ενεργό μέλος. Αγγίζει μόνο τη δική του γραμμή.';
