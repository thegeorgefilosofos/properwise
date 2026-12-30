-- ═══════════════════════════════════════════════════════════════════════════
-- Ο ΠΕΛΑΤΗΣ ΠΟΥ ΗΡΘΕ ΑΠΟ ΤΟΝ ΣΥΝΔΕΣΜΟ ΤΟΥ ΛΟΓΙΣΤΗ ΣΥΝΔΕΕΤΑΙ ΜΕ ΕΝΑ ΠΑΤΗΜΑ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Απόφαση ιδιοκτήτη 30/12/2026 (πιο
-- εύκολες διαδικασίες για τους λογιστές και τους πελάτες τους). Όχι νόμος.
--
-- ΤΙ ΕΛΕΙΠΕ. Ο λογιστής μοιράζει έναν σύνδεσμο (/logistis/<κωδικός>). Ο πελάτης
-- γραφόταν από αυτόν και η βάση ήξερε ποιος τον κάλεσε (`referrals`), αλλά η
-- σύνδεση με το γραφείο ήθελε άλλα τέσσερα βήματα: Λογιστική, νέος σύνδεσμος,
-- αντιγραφή, αποστολή. Τώρα η πρώτη οθόνη ρωτά «Αποδοχή» ή «Όχι».
--
-- ΤΙΠΟΤΑ ΧΩΡΙΣ ΤΟ «ΝΑΙ» ΤΟΥ ΠΕΛΑΤΗ. Καμία γραμμή δεν γράφεται πριν πατήσει ο
-- ίδιος και ο λογιστής δεν μαθαίνει ούτε ποιος γράφτηκε ούτε ποιος είπε «Όχι».
-- Ο πελάτης βλέπει ΜΟΝΟ το όνομα του γραφείου, το ίδιο που έγραφε η σελίδα της
-- πρόσκλησης· ποτέ email ή στοιχείο προσώπου.
--
-- ΜΟΝΟ ΓΡΑΦΕΙΟ ΜΕ ΤΟΥΣ ΤΡΕΧΟΝΤΕΣ ΟΡΟΥΣ (`private.firm_terms_ok`), μόνο για όσο
-- ζει και μια πρόσκληση με email (`private.accountant_invite_retention`) και
-- όχι όταν υπάρχει ήδη σύνδεση ή εκκρεμεί πρόσκληση με email του ίδιου.
--
-- Η ΑΠΑΝΤΗΣΗ ΖΕΙ ΣΤΟΝ ΛΟΓΑΡΙΑΣΜΟ ΤΟΥ ΠΕΛΑΤΗ (`firm_invite_answered` στα
-- user metadata, το γράφει ο ίδιος), όχι στο `referrals`: εκείνη η γραμμή
-- μπαίνει και στην εξαγωγή του λογιστή και θα του έλεγε ποιος αρνήθηκε.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function private.firm_referral_of(p_user uuid)
returns table (referral_id uuid, accountant_id uuid, firm_name text)
language sql stable security definer
set search_path = ''
as $$
  select r.id, r.referrer_user_id, left(btrim(f.name), 160)
    from public.referrals r
    join public.firm_members m on m.user_id = r.referrer_user_id and m.status = 'active'
    join public.firms f on f.id = m.firm_id
   where p_user is not null
     and r.referred_user_id = p_user
     and r.referrer_user_id <> p_user
     and r.created_at > now() - private.accountant_invite_retention()
     and btrim(coalesce(f.name, '')) <> ''
     and private.firm_terms_ok(r.referrer_user_id)
     and not exists (
       select 1 from public.accountant_clients ac
        where ac.owner_id = p_user and ac.active
          and (ac.accountant_id = r.referrer_user_id or ac.firm_id = f.id))
   limit 1;
$$;
alter function private.firm_referral_of(uuid) owner to postgres;
revoke all on function private.firm_referral_of(uuid) from public, anon, authenticated;

-- ── ΤΙ ΒΛΕΠΕΙ Ο ΠΕΛΑΤΗΣ ─────────────────────────────────────────────────────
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
    from private.firm_referral_of(v_me) x
    join auth.users u on u.id = v_me
   where coalesce(u.raw_user_meta_data ->> 'firm_invite_answered', '') <> x.referral_id::text
     and not exists (
       select 1 from public.accountant_invites i
        where i.accountant_id = x.accountant_id
          and i.email = lower(btrim(coalesce(u.email, '')))
          and i.status = 'sent'
          and i.sent_at > now() - private.accountant_invite_retention());
  return v_out;
end $$;
alter function public.my_firm_referral() owner to postgres;
revoke all     on function public.my_firm_referral() from public, anon;
grant  execute on function public.my_firm_referral() to authenticated;
comment on function public.my_firm_referral() is
  'Το γραφείο από τον σύνδεσμο του οποίου γράφτηκε ο συνδεδεμένος, αν δεν έχει απαντήσει. Μόνο το όνομα του γραφείου.';

-- ── ΤΟ «ΑΠΟΔΟΧΗ» ────────────────────────────────────────────────────────────
-- Ίδια εγγραφή με την `accountant_invite_answer`: η σύνδεση γράφεται με τον
-- ζωντανό σύνδεσμο του πελάτη, ξεκινά από «μόνο ανάγνωση» και ανακαλείται
-- όπως κάθε άλλη.
create or replace function public.firm_referral_accept(p_id uuid)
returns json
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me    uuid := auth.uid();
  v_acc   uuid;
  v_token text;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return json_build_object('ok', false, 'reason', 'anonymous'); end if;

  select x.accountant_id into v_acc from private.firm_referral_of(v_me) x where x.referral_id = p_id;
  if v_acc is null then return json_build_object('ok', false, 'reason', 'invalid'); end if;

  select l.token into v_token from public.accountant_links l
   where l.user_id = v_me and l.active = true and (l.expires_at is null or l.expires_at > now());
  if v_token is null then return json_build_object('ok', false, 'reason', 'no_link'); end if;

  insert into public.accountant_clients (accountant_id, owner_id, claimed_token)
    values (v_acc, v_me, v_token)
  on conflict (accountant_id, owner_id)
    do update set active = true, linked_at = now(), claimed_token = excluded.claimed_token;
  return json_build_object('ok', true);
end $$;
alter function public.firm_referral_accept(uuid) owner to postgres;
revoke all     on function public.firm_referral_accept(uuid) from public, anon;
grant  execute on function public.firm_referral_accept(uuid) to authenticated;
comment on function public.firm_referral_accept(uuid) is
  'Ο πελάτης δίνει πρόσβαση στο γραφείο που τον κάλεσε με τον σύνδεσμό του. Θέλει ζωντανό σύνδεσμο λογιστή.';
