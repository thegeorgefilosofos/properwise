-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΜΕΛΟΣ ΤΗΣ ΟΜΑΔΑΣ ΞΕΡΕΙ ΣΕ ΠΟΙΟΝ ΑΝΗΚΕΙ ΚΑΙ ΑΠΑΝΤΑΕΙ ΣΤΗΝ ΠΡΟΣΚΛΗΣΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Εντολή ιδιοκτήτη 30/12/2026: δοκιμή κάθε
-- διαδικασίας με εικονικούς πελάτες και διόρθωση όσων βρεθούν. Όχι νόμος.
--
-- 1. ΤΟ ΜΕΛΟΣ ΔΕΝ ΕΒΛΕΠΕ ΚΑΝΕΝΑ ΑΚΙΝΗΤΟ. Οι πολιτικές RLS το επέτρεπαν από την αρχή,
--    όμως η οθόνη ζητούσε μόνο ακίνητα με το δικό του `user_id`. Για να ζητήσει και
--    του οργανισμού πρέπει να ξέρει ποιανού είναι, τι δικαίωμα έχει και με ποια
--    μορφή φορολογείται ο ιδιοκτήτης: αλλιώς ο φόρος του ιδιοκτήτη θα έβγαινε με τη
--    νομική μορφή του μέλους. Η `my_team` δίνει μόνο αυτά, μόνο σε ενεργό μέλος. Η
--    νομική μορφή δίνεται μόνο σε όποιον βλέπει οικονομικά.
--
-- 2. Η ΠΡΟΣΚΛΗΣΗ ΓΙΝΟΤΑΝ ΔΕΚΤΗ ΜΟΝΗ ΤΗΣ στην πρώτη σύνδεση. Τώρα η οθόνη τη δείχνει
--    (`my_org_invites`) και γράφεται ό,τι απαντήσει ο άνθρωπος (`answer_org_invite`).
--    Το «Όχι» γράφει `revoked`: ο ιδιοκτήτης βλέπει ότι δεν έγινε δεκτή και μπορεί να
--    ξαναπροσκαλέσει (`invite_org_member`). Η αφαίρεση μέλους σβήνει τη γραμμή, άρα το
--    `revoked` δεν σημαίνει τίποτε άλλο.
--
-- ΚΑΜΙΑ ΠΟΛΙΤΙΚΗ RLS ΔΕΝ ΑΛΛΑΖΕΙ. Η `accept_org_invites_for_me` μένει για όσους έχουν
-- ανοιχτή παλιά έκδοση της εφαρμογής· η νέα δεν την καλεί.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.my_team()
returns table (org_id uuid, org_name text, owner_user_id uuid, can_edit boolean, can_view_financials boolean,
               owner_plan text, owner_profile_type text, owner_legal_form text)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not private.mfa_satisfied() then raise exception 'mfa_required' using errcode = '42501'; end if;
  return query
  select o.id, left(btrim(coalesce(o.name, '')), 160), o.owner_user_id,
         coalesce(m.can_edit, false), m.can_view_financials,
         case public.user_plan_rank(o.owner_user_id)
           when 4 then 'office' when 3 then 'agency' when 2 then 'owner' when 1 then 'solo' else 'free' end,
         coalesce(b.profile_type, 'individual'),
         case when m.can_view_financials then coalesce(b.legal_form, 'individual') end
    from public.organization_members m
    join public.organizations o on o.id = m.org_id
    left join public.billing_profiles b on b.user_id = o.owner_user_id
   where m.user_id = (select auth.uid())
     and m.status = 'active'
     and o.owner_user_id <> m.user_id
   order by m.joined_at nulls last, o.id;
end $$;
alter function public.my_team() owner to postgres;
revoke all     on function public.my_team() from public, anon;
grant  execute on function public.my_team() to authenticated;
comment on function public.my_team() is
  'Οι ομάδες στις οποίες ο συνδεδεμένος είναι ενεργό μέλος: ποιανού είναι τα ακίνητα και τι δικαίωμα έχει.';

create or replace function public.my_org_invites()
returns table (org_id uuid, org_name text, inviter text)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not private.mfa_satisfied() then raise exception 'mfa_required' using errcode = '42501'; end if;
  return query
  select o.id, left(btrim(coalesce(o.name, '')), 160), u.email::text
    from public.organization_members m
    join public.organizations o on o.id = m.org_id
    join auth.users u on u.id = o.owner_user_id
   where lower(m.email) = lower(coalesce(auth.email(), ''))
     and m.status = 'invited'
     and o.owner_user_id <> (select auth.uid())
   order by m.invited_at, o.id;
end $$;
alter function public.my_org_invites() owner to postgres;
revoke all     on function public.my_org_invites() from public, anon;
grant  execute on function public.my_org_invites() to authenticated;
comment on function public.my_org_invites() is
  'Οι προσκλήσεις σε ομάδα που περιμένουν απάντηση από το email του συνδεδεμένου.';

create or replace function public.answer_org_invite(p_org uuid, p_accept boolean)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare n int;
begin
  if not private.mfa_satisfied() then raise exception 'mfa_required' using errcode = '42501'; end if;
  if (select auth.uid()) is null or p_accept is null then return false; end if;
  update public.organization_members
     set user_id   = case when p_accept then (select auth.uid()) end,
         status    = case when p_accept then 'active' else 'revoked' end,
         joined_at = case when p_accept then coalesce(joined_at, now()) end
   where org_id = p_org
     and lower(email) = lower(coalesce(auth.email(), ''))
     and status = 'invited';
  get diagnostics n = row_count;
  return n > 0;
end $$;
alter function public.answer_org_invite(uuid, boolean) owner to postgres;
revoke all     on function public.answer_org_invite(uuid, boolean) from public, anon;
grant  execute on function public.answer_org_invite(uuid, boolean) to authenticated;
comment on function public.answer_org_invite(uuid, boolean) is
  'Το «Αποδοχή» ή το «Όχι» του προσκεκλημένου. Αγγίζει μόνο πρόσκληση προς το δικό του email που περιμένει.';
