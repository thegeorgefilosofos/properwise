-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΚΑΝΑΛΙ ΤΩΝ ΛΟΓΙΣΤΩΝ ΜΕΤΡΙΕΤΑΙ ΣΕ 30 ΗΜΕΡΕΣ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Απόφαση ιδιοκτήτη 22/12/2026: ο
-- σύνδεσμος του λογιστή ανοίγει και στο δωρεάν πακέτο, με όρο να μετριέται το
-- κανάλι. Μέτρηση εγκεκριμένη από τον ιδιοκτήτη, χωρίς νέο προσωπικό δεδομένο.
-- Πηγή: η απόφαση· όχι νόμος ή ΦΕΚ.
--
-- 1. ΠΟΙΟΣ ΛΟΓΙΣΤΗΣ ΚΑΛΕΣΕ ΠΟΙΟΝ ΙΔΙΟΚΤΗΤΗ. Η πρόσκληση (accountant_invites)
--    κρατά ήδη λογιστή και διεύθυνση. Στην αποδοχή γράφεται στην ίδια γραμμή ο
--    λογαριασμός που δέχτηκε (`accepted_owner`). Κανένα νέο στοιχείο προσώπου:
--    ο δεσμός λογιστή και ιδιοκτήτη υπάρχει ήδη στο `accountant_clients`· εδώ
--    απλώς λέγεται ότι ήρθε από πρόσκληση και όχι από επικόλληση συνδέσμου. Η
--    στήλη σβήνει με τον λογαριασμό (`on delete set null`) και η γραμμή με τη
--    διαγραφή του λογιστή (υπάρχον `on delete cascade`). Οι παλιές αποδοχές
--    συμπληρώνονται μία φορά από τη διεύθυνση, μόνο όπου υπάρχει και η σύνδεση.
--
-- 2. ΟΙ ΑΡΙΘΜΟΙ ΤΩΝ 30 ΗΜΕΡΩΝ (`metrics_accountant_channel`). Μόνο πλήθη, με
--    την πόρτα της `metrics_admin` (app_admins με δεύτερο βήμα), χωρίς τους
--    λογαριασμούς των διαχειριστών. Οι ορισμοί, ένας ανά πεδίο:
--      active_accountants   λογιστές με πρόσκληση που στάλθηκε ή άνοιγμα φακέλου
--                           πελάτη (firm_access_log) μέσα στο διάστημα·
--      invites_sent         προσκλήσεις που στάλθηκαν στο διάστημα·
--      inviting_accountants πόσοι λογιστές τις έστειλαν·
--      invites_signed_up    από αυτές, πόσες διευθύνσεις έφτιαξαν λογαριασμό
--                           ΜΕΤΑ την πρόσκληση·
--      invites_accepted     πόσες έγιναν δεκτές·
--      invites_viewed       από τις δεκτές, πόσες είδε λογιστής μετά την αποδοχή
--                           (άνοιγμα φακέλου ή του συνδέσμου του ιδιοκτήτη)·
--      invited_*/organic_*  νέοι λογαριασμοί του διαστήματος, με δεκτή πρόσκληση
--                           λογιστή ή χωρίς· `paid` όσοι ξεκίνησαν συνδρομή
--                           (product_events `subscription_started`).
--
-- ΙΔΙΟΔΥΝΑΜΗ. `add column if not exists`, `create or replace`, συμπλήρωση μόνο
-- όπου η στήλη είναι κενή.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.accountant_invites
  add column if not exists accepted_owner uuid references auth.users (id) on delete set null;

comment on column public.accountant_invites.accepted_owner is
  'Ο λογαριασμός που δέχτηκε την πρόσκληση (20261222170100): ποιος λογιστής κάλεσε ποιον ιδιοκτήτη. Σβήνει με τον λογαριασμό.';

create index if not exists accountant_invites_accepted_owner_idx
  on public.accountant_invites (accepted_owner) where accepted_owner is not null;

-- Οι παλιές αποδοχές, μία φορά: ίδια διεύθυνση ΚΑΙ ζωντανή ή παλιά σύνδεση με τον ίδιο λογιστή.
update public.accountant_invites i
   set accepted_owner = u.id
  from auth.users u
 where i.status = 'accepted'
   and i.accepted_owner is null
   and lower(u.email) = i.email
   and exists (select 1 from public.accountant_clients ac
                where ac.accountant_id = i.accountant_id and ac.owner_id = u.id);

-- ── 1. Η ΑΠΟΔΟΧΗ ΓΡΑΦΕΙ ΤΟΝ ΙΔΙΟΚΤΗΤΗ (ίδια με την 20261021120000 + μία στήλη) ──
create or replace function public.accountant_invite_answer(p_id uuid, p_accept boolean)
 returns json
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $$
declare
  v_me    uuid := auth.uid();
  v_email text := lower(btrim(coalesce(auth.email(), '')));
  v_inv   record;
  v_token text;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null or v_email = '' then return json_build_object('ok', false, 'reason', 'anonymous'); end if;

  select * into v_inv from accountant_invites
   where id = p_id and email = v_email and status = 'sent'
     and sent_at > now() - private.accountant_invite_retention()
   for update;
  if not found then return json_build_object('ok', false, 'reason', 'invalid'); end if;
  if v_inv.accountant_id = v_me then return json_build_object('ok', false, 'reason', 'self'); end if;

  if not coalesce(p_accept, false) then
    update accountant_invites set status = 'declined', answered_at = now() where id = v_inv.id;
    return json_build_object('ok', true, 'status', 'declined');
  end if;

  select token into v_token from accountant_links
   where user_id = v_me and active = true and (expires_at is null or expires_at > now());
  if v_token is null then return json_build_object('ok', false, 'reason', 'no_link'); end if;

  insert into accountant_clients (accountant_id, owner_id, claimed_token)
    values (v_inv.accountant_id, v_me, v_token)
  on conflict (accountant_id, owner_id)
    do update set active = true, linked_at = now(), claimed_token = excluded.claimed_token;

  -- ΠΟΙΟΣ ΛΟΓΙΣΤΗΣ ΚΑΛΕΣΕ ΠΟΙΟΝ ΙΔΙΟΚΤΗΤΗ: η ίδια γραμμή, ο λογαριασμός που δέχτηκε.
  update accountant_invites set status = 'accepted', answered_at = now(), accepted_owner = v_me where id = v_inv.id;
  return json_build_object('ok', true, 'status', 'accepted');
end;
$$;

alter function public.accountant_invite_answer(uuid, boolean) owner to postgres;
revoke all     on function public.accountant_invite_answer(uuid, boolean) from public, anon;
grant  execute on function public.accountant_invite_answer(uuid, boolean) to authenticated;

-- ── 2. ΟΙ ΑΡΙΘΜΟΙ ΤΟΥ ΚΑΝΑΛΙΟΥ ──────────────────────────────────────────────
create or replace function public.metrics_accountant_channel(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 90));
  v_from timestamptz;
  v_out  jsonb;
begin
  -- Η ΠΟΡΤΑ: ο ίδιος κανόνας με τη `metrics_admin` (20261221120000).
  if not exists (
    select 1 from public.app_admins a
     where a.email = (auth.jwt() ->> 'email')
  ) or not (select private.mfa_satisfied()) then
    raise exception 'μόνο για διαχειριστές' using errcode = '42501';
  end if;

  v_from := now() - make_interval(days => v_days);

  with excluded as (
    select u.id
      from auth.users u
      join public.app_admins a on lower(a.email) = lower(u.email)
  ), inv as (
    select i.accountant_id, i.email, i.status, i.sent_at, i.answered_at, i.accepted_owner
      from public.accountant_invites i
     where i.sent_at >= v_from
       and not exists (select 1 from excluded x where x.id = i.accountant_id)
  ), active as (
    select inv.accountant_id as id from inv
    union
    select l.user_id from public.firm_access_log l
     where l.at >= v_from
       and not exists (select 1 from excluded x where x.id = l.user_id)
  ), cohort as (
    select u.id,
           exists (select 1 from public.accountant_invites i where i.accepted_owner = u.id) as invited,
           exists (select 1 from public.product_events e
                    where e.user_id = u.id and e.event = 'subscription_started') as paid
      from auth.users u
     where u.created_at >= v_from
       and not exists (select 1 from excluded x where x.id = u.id)
  )
  select jsonb_build_object(
    'days', v_days,
    'active_accountants', (select count(*) from active)::integer,
    'invites_sent', (select count(*) from inv)::integer,
    'inviting_accountants', (select count(distinct inv.accountant_id) from inv)::integer,
    'invites_signed_up', (select count(*) from inv
                           where exists (select 1 from auth.users u
                                          where lower(u.email) = inv.email and u.created_at >= inv.sent_at))::integer,
    'invites_accepted', (select count(*) from inv where inv.status = 'accepted')::integer,
    'invites_viewed', (select count(*) from inv
                        where inv.status = 'accepted' and inv.accepted_owner is not null
                          and (exists (select 1 from public.firm_access_log l
                                        where l.owner_id = inv.accepted_owner and l.at >= inv.answered_at)
                            or exists (select 1 from public.accountant_link_opens o
                                        where o.owner_id = inv.accepted_owner and o.opened_at >= inv.answered_at)))::integer,
    'invited_signups', (select count(*) from cohort where cohort.invited)::integer,
    'invited_paid', (select count(*) from cohort where cohort.invited and cohort.paid)::integer,
    'organic_signups', (select count(*) from cohort where not cohort.invited)::integer,
    'organic_paid', (select count(*) from cohort where not cohort.invited and cohort.paid)::integer
  ) into v_out;

  return v_out;
end;
$$;

comment on function public.metrics_accountant_channel(integer) is
  'Το κανάλι των λογιστών στις τελευταίες N ημέρες (προεπιλογή 30): ενεργοί λογιστές, προσκλήσεις, πρόσκληση→εγγραφή, πρόσκληση→πρώτη ματιά, συνδρομή με πρόσκληση ή χωρίς. Μόνο πλήθη. Περνά μόνο όποιος είναι στο app_admins με δεύτερο βήμα (20261222170100).';

revoke all on function public.metrics_accountant_channel(integer) from public, anon, service_role;
grant execute on function public.metrics_accountant_channel(integer) to authenticated;
