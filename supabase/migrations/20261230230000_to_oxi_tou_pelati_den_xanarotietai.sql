-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΑΠΑΝΤΗΣΗ ΤΟΥ ΠΕΛΑΤΗ ΣΤΟ ΓΡΑΦΕΙΟ ΙΣΧΥΕΙ ΑΠΟ ΟΠΟΥ ΚΑΙ ΝΑ ΔΟΘΗΚΕ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Συνέχεια της 20261230220000 (απόφαση
-- ιδιοκτήτη 30/12/2026), μετά από έλεγχο του ίδιου PR. Όχι νόμος.
--
-- ΤΙ ΕΣΠΑΓΕ. Η απάντηση γραφόταν από την οθόνη στα user metadata, μόνο από τη
-- νέα κάρτα. Όποιος έλεγε «Όχι» στο email του ίδιου λογιστή, ή ανακαλούσε
-- πρόσβαση που είχε δώσει με άλλο τρόπο, ξανάβλεπε την ερώτηση.
--
-- ΤΩΡΑ Η ΒΑΣΗ ΤΟ ΚΡΑΤΑ (`private.firm_referral_answers`): με το «Όχι», με το
-- «Αποδοχή» και με κάθε σύνδεση με αυτόν τον λογιστή ή το γραφείο του, από
-- όποιον δρόμο. Ο πίνακας ζει στο `private`: δεν τον διαβάζει ο λογιστής ούτε
-- μπαίνει στην εξαγωγή του. Σβήνει με τον λογαριασμό του πελάτη.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists private.firm_referral_answers (
  owner_id    uuid        primary key references auth.users (id) on delete cascade,
  answered_at timestamptz not null default now()
);
alter table private.firm_referral_answers owner to postgres;
alter table private.firm_referral_answers enable row level security;
revoke all on table private.firm_referral_answers from public, anon, authenticated;

-- ── ΚΑΘΕ ΣΥΝΔΕΣΗ ΜΕ ΑΥΤΟΝ ΠΟΥ ΤΟΝ ΚΑΛΕΣΕ ΕΙΝΑΙ ΑΠΑΝΤΗΣΗ ──────────────────────
create or replace function private.firm_referral_settle()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into private.firm_referral_answers (owner_id)
    select new.owner_id
     where exists (
       select 1 from public.referrals r
        where r.referred_user_id = new.owner_id
          and (r.referrer_user_id = new.accountant_id
               or exists (select 1 from public.firm_members m
                           where m.user_id = r.referrer_user_id and m.firm_id = new.firm_id)))
  on conflict (owner_id) do nothing;
  return null;
end $$;
alter function private.firm_referral_settle() owner to postgres;
revoke all on function private.firm_referral_settle() from public, anon, authenticated;

drop trigger if exists accountant_clients_referral on public.accountant_clients;
create trigger accountant_clients_referral
  after insert or update on public.accountant_clients
  for each row execute function private.firm_referral_settle();

-- Οι συνδέσεις που υπάρχουν ήδη.
insert into private.firm_referral_answers (owner_id)
  select distinct ac.owner_id
    from public.accountant_clients ac
    join public.referrals r on r.referred_user_id = ac.owner_id
   where r.referrer_user_id = ac.accountant_id
      or exists (select 1 from public.firm_members m where m.user_id = r.referrer_user_id and m.firm_id = ac.firm_id)
on conflict (owner_id) do nothing;

-- ── ΠΟΙΟ ΓΡΑΦΕΙΟ ΡΩΤΑ, ΜΕ ΤΟΝ ΚΩΔΙΚΟ ΤΟΥ ────────────────────────────────────
drop function if exists private.firm_referral_of(uuid);
create or replace function private.firm_referral_card(p_user uuid)
returns table (referral_id uuid, accountant_id uuid, firm_id uuid, firm_name text)
language sql stable security definer
set search_path = ''
as $$
  select r.id, r.referrer_user_id, f.id, left(btrim(f.name), 160)
    from public.referrals r
    join public.firm_members m on m.user_id = r.referrer_user_id and m.status = 'active'
    join public.firms f on f.id = m.firm_id
   where p_user is not null
     and r.referred_user_id = p_user
     and r.referrer_user_id <> p_user
     and r.created_at > now() - private.accountant_invite_retention()
     and btrim(coalesce(f.name, '')) <> ''
     and private.firm_terms_ok(r.referrer_user_id)
     and not exists (select 1 from private.firm_referral_answers a where a.owner_id = p_user)
     -- Πρόσκληση με email του ίδιου, σε όποια κατάσταση: εκείνη ρωτά ή απαντήθηκε.
     and not exists (
       select 1 from public.accountant_invites i
         join auth.users u on u.id = p_user
        where i.accountant_id = r.referrer_user_id
          and i.email = lower(btrim(coalesce(u.email, '')))
          and i.status <> 'withdrawn')
   limit 1;
$$;
alter function private.firm_referral_card(uuid) owner to postgres;
revoke all on function private.firm_referral_card(uuid) from public, anon, authenticated;

create or replace function public.my_firm_referral()
returns json
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_me  uuid := auth.uid();
  v_out json;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return null; end if;
  select json_build_object('id', x.referral_id, 'firm', x.firm_name) into v_out
    from private.firm_referral_card(v_me) x;
  return v_out;
end $$;

-- ── «ΑΠΟΔΟΧΗ» ΚΑΙ «ΟΧΙ» ────────────────────────────────────────────────────
-- Παλιά ανενεργή γραμμή του ίδιου λογιστή παίρνει το γραφείο που είδε ο πελάτης
-- και ξεκινά πάλι από «μόνο ανάγνωση».
drop function if exists public.firm_referral_accept(uuid);
create or replace function public.firm_referral_answer(p_id uuid, p_accept boolean)
returns json
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me    uuid := auth.uid();
  v_acc   uuid;
  v_firm  uuid;
  v_token text;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return json_build_object('ok', false, 'reason', 'anonymous'); end if;

  select x.accountant_id, x.firm_id into v_acc, v_firm
    from private.firm_referral_card(v_me) x where x.referral_id = p_id;
  if v_acc is null then return json_build_object('ok', false, 'reason', 'invalid'); end if;

  if not coalesce(p_accept, false) then
    insert into private.firm_referral_answers (owner_id) values (v_me) on conflict (owner_id) do nothing;
    return json_build_object('ok', true);
  end if;

  select l.token into v_token from public.accountant_links l
   where l.user_id = v_me and l.active = true and (l.expires_at is null or l.expires_at > now());
  if v_token is null then return json_build_object('ok', false, 'reason', 'no_link'); end if;

  insert into public.accountant_clients (accountant_id, owner_id, claimed_token, firm_id)
    values (v_acc, v_me, v_token, v_firm)
  on conflict (accountant_id, owner_id)
    do update set active = true, linked_at = now(), claimed_token = excluded.claimed_token,
                  firm_id = excluded.firm_id, access_level = 'read';
  return json_build_object('ok', true);
end $$;
alter function public.firm_referral_answer(uuid, boolean) owner to postgres;
revoke all     on function public.firm_referral_answer(uuid, boolean) from public, anon;
grant  execute on function public.firm_referral_answer(uuid, boolean) to authenticated;
comment on function public.firm_referral_answer(uuid, boolean) is
  'Η απάντηση του πελάτη στο γραφείο που τον κάλεσε με τον σύνδεσμό του. Η αποδοχή θέλει ζωντανό σύνδεσμο λογιστή.';
