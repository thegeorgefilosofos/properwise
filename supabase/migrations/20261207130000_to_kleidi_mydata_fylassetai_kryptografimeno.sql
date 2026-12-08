-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΚΛΕΙΔΙ myDATA ΦΥΛΑΣΣΕΤΑΙ ΚΡΥΠΤΟΓΡΑΦΗΜΕΝΟ ΣΤΟ VAULT (Ε2β, 7/12/2026)
-- ─────────────────────────────────────────────────────────────────────────
-- ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ 7/12/2026, στο PR #690: «Β, επίσης να μπορεί να μπεις και
-- με τους δυο τρόπους […] και με λογιστή και μόνος, να είναι 10/10». Αντικαθιστά
-- την Ε2 της 24/11/2026 («το κλειδί δεν φυλάσσεται πουθενά»). Η επικόλληση
-- γίνεται ΜΙΑ φορά· κάθε επόμενο «Φέρε» είναι ένα πάτημα.
--
-- ΤΟ ΝΕΟ ΑΜΕΤΑΒΛΗΤΟ (το ελέγχει το scripts/guard-mydata-key.mjs):
--   · Το κλειδί ζει ΜΟΝΟ στο Supabase Vault (`vault.secrets`, κρυπτογραφημένο).
--     Ο πίνακας `private.mydata_keys` κρατά μόνο την αναφορά (`secret_id`) και
--     το όνομα χρήστη της ΑΑΔΕ, που δεν είναι μυστικό. Καμία στήλη κειμένου
--     με κλειδί, πουθενά.
--   · Το γράφει και το διαβάζει ΜΟΝΟ ο ρόλος υπηρεσίας (η συνάρτηση άκρου
--     `mydata-sync`): `mydata_key_put` και `mydata_key_get`. Κανένας χρήστης,
--     ούτε ο ίδιος, δεν το ξαναβλέπει.
--   · «Αποσύνδεση» (ή «Διαγραφή κλειδιού») σβήνει τη γραμμή και η σκανδάλη
--     σβήνει το μυστικό από το Vault. Το ίδιο η διαγραφή λογαριασμού (cascade).
--   · Κλειδί που η ΑΑΔΕ απορρίπτει (401) σβήνεται αμέσως (`mydata_key_drop`).
--   · Καμία αυτόματη άντληση: κανένα cron. Η λήψη γίνεται όταν πατά ο χρήστης.
--
-- ΠΗΓΗ ΓΙΑ ΤΟ VAULT: Supabase, «Vault»: https://supabase.com/docs/guides/database/vault
-- (`vault.create_secret`, `vault.update_secret`, `vault.decrypted_secrets`).
-- Κρυπτογράφηση με κλειδί εκτός της βάσης (pgsodium/libsodium).
--
-- ΔΕΝ ΕΦΑΡΜΟΖΕΤΑΙ ΑΠΟ ΤΟ PR. Η συγχώνευση την ανεβάζει· αποφασίζει ο ιδιοκτήτης.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Η ΑΝΑΦΟΡΑ ΣΤΟ ΜΥΣΤΙΚΟ ───────────────────────────────────────────────
-- Ιδιωτικό σχήμα (δεν το βλέπει το PostgREST), RLS χωρίς καμία πολιτική και
-- κανένα δικαίωμα σε anon/authenticated: μόνο οι συναρτήσεις παρακάτω.
create table if not exists private.mydata_keys (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  aade_user_id text not null check (length(aade_user_id) between 1 and 100 and aade_user_id !~ '\s'),
  secret_id    uuid not null,
  saved_at     timestamptz not null default now(),
  used_at      timestamptz
);
alter table private.mydata_keys enable row level security;
revoke all on table private.mydata_keys from public, anon, authenticated;
comment on table private.mydata_keys is
  'Πού είναι στο Vault το κλειδί myDATA κάθε χρήστη. Το ίδιο το κλειδί ζει μόνο κρυπτογραφημένο στο vault.secrets.';

create or replace function private.mydata_keys_drop()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from vault.secrets where id = old.secret_id;
  return old;
end $$;
revoke all on function private.mydata_keys_drop() from public, anon, authenticated;

drop trigger if exists mydata_keys_drop on private.mydata_keys;
create trigger mydata_keys_drop after delete on private.mydata_keys
  for each row execute function private.mydata_keys_drop();

-- ── 2. ΦΥΛΑΞΗ: ΜΟΝΟ Ο ΡΟΛΟΣ ΥΠΗΡΕΣΙΑΣ ───────────────────────────────────────
-- Η συνάρτηση άκρου το καλεί μόνο ΑΦΟΥ η ΑΑΔΕ δεχτεί το κλειδί. Το `p_user`
-- βγαίνει από το JWT. Σφάλματα: κωδικοί, ποτέ το κλειδί.
create or replace function public.mydata_key_put(p_user uuid, p_aade_user text, p_key text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare v_secret uuid;
begin
  if p_user is null then return json_build_object('ok', false, 'reason', 'no_actor'); end if;
  if p_key is null or p_key !~ '^[A-Za-z0-9]{16,200}$' then return json_build_object('ok', false, 'reason', 'bad_key_shape'); end if;
  if p_aade_user is null or length(p_aade_user) not between 1 and 100 or p_aade_user ~ '\s' then
    return json_build_object('ok', false, 'reason', 'bad_user');
  end if;
  select secret_id into v_secret from private.mydata_keys where user_id = p_user for update;
  if v_secret is null then
    v_secret := vault.create_secret(p_key, 'mydata:' || p_user::text, 'myDATA subscription key');
    insert into private.mydata_keys (user_id, aade_user_id, secret_id) values (p_user, p_aade_user, v_secret);
  else
    perform vault.update_secret(v_secret, p_key);
    update private.mydata_keys set aade_user_id = p_aade_user, saved_at = now() where user_id = p_user;
  end if;
  perform private.mydata_log(p_user, p_user, p_user, null, 'key_saved', null, null);
  return json_build_object('ok', true);
end $$;
revoke all on function public.mydata_key_put(uuid, text, text) from public, anon, authenticated;
grant execute on function public.mydata_key_put(uuid, text, text) to service_role;

-- ── 3. ΑΝΑΓΝΩΣΗ: ΜΟΝΟ Ο ΡΟΛΟΣ ΥΠΗΡΕΣΙΑΣ, ΓΙΑ ΕΝΑ «ΦΕΡΕ» ────────────────────
create or replace function public.mydata_key_get(p_user uuid)
returns table (aade_user_id text, subscription_key text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  update private.mydata_keys set used_at = now() where user_id = p_user;
  return query
    select k.aade_user_id, s.decrypted_secret
      from private.mydata_keys k
      join vault.decrypted_secrets s on s.id = k.secret_id
     where k.user_id = p_user;
end $$;
revoke all on function public.mydata_key_get(uuid) from public, anon, authenticated;
grant execute on function public.mydata_key_get(uuid) to service_role;

-- Η ΑΑΔΕ απέρριψε το φυλαγμένο κλειδί (401): σβήνεται, μαζί με το μυστικό.
create or replace function public.mydata_key_drop(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from private.mydata_keys where user_id = p_user) then
    delete from private.mydata_keys where user_id = p_user;
    perform private.mydata_log(p_user, p_user, null, null, 'key_rejected', null, 'auth');
  end if;
end $$;
revoke all on function public.mydata_key_drop(uuid) from public, anon, authenticated;
grant execute on function public.mydata_key_drop(uuid) to service_role;

-- ── 4. Ο ΧΡΗΣΤΗΣ: ΒΛΕΠΕΙ ΜΟΝΟ ΑΝ ΥΠΑΡΧΕΙ, ΚΑΙ ΤΟ ΣΒΗΝΕΙ ΜΕ ΕΝΑ ΠΑΤΗΜΑ ─────────
create or replace function public.mydata_key_status()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_me uuid := auth.uid();
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return json_build_object('stored', false); end if;
  return coalesce((select json_build_object('stored', true, 'savedAt', k.saved_at, 'usedAt', k.used_at)
                     from private.mydata_keys k where k.user_id = v_me), json_build_object('stored', false));
end $$;
revoke all on function public.mydata_key_status() from public, anon;
grant execute on function public.mydata_key_status() to authenticated;

create or replace function public.mydata_key_forget()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare v_me uuid := auth.uid(); v_n integer;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return json_build_object('ok', false, 'reason', 'anonymous'); end if;
  delete from private.mydata_keys where user_id = v_me;
  get diagnostics v_n = row_count;
  if v_n > 0 then perform private.mydata_log(v_me, v_me, v_me, null, 'key_removed', null, null); end if;
  return json_build_object('ok', true, 'removed', v_n > 0);
end $$;
revoke all on function public.mydata_key_forget() from public, anon;
grant execute on function public.mydata_key_forget() to authenticated;

-- ── 5. «ΑΠΟΣΥΝΔΕΣΗ» ΣΒΗΝΕΙ ΚΑΙ ΤΟ ΚΛΕΙΔΙ ─────────────────────────────────────
-- Ιδια με την 20261207100000, με το κλειδί να φεύγει στην ίδια συναλλαγή.
create or replace function public.mydata_self_disconnect()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_id uuid;
  v_n  integer := 0;
  v_k  integer := 0;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return json_build_object('ok', false, 'reason', 'anonymous'); end if;
  select id into v_id from public.mydata_consents where client_id = v_me and self and revoked_at is null;
  if v_id is not null then v_n := private.mydata_revoke(v_id, 'client', v_me); end if;
  delete from private.mydata_keys where user_id = v_me;
  get diagnostics v_k = row_count;
  if v_k > 0 then perform private.mydata_log(v_me, v_me, v_me, null, 'key_removed', null, null); end if;
  return json_build_object('ok', true, 'deleted', v_n, 'keyRemoved', v_k > 0);
end $$;

-- ── 6. ΤΟ ΚΕΙΜΕΝΟ ΤΗΣ ΣΥΝΔΕΣΗΣ ΛΕΕΙ ΤΩΡΑ ΟΤΙ ΤΟ ΚΛΕΙΔΙ ΦΥΛΑΣΣΕΤΑΙ ───────────
-- Ιδιο με το lib/mydata/selfText.ts (2026-12-07.3). Η έκδοση 2026-12-07 δεν δόθηκε ποτέ
-- (σημαία κλειστή) και δεν γίνεται πια δεκτή: έλεγε «δεν το φυλάμε».
create or replace function private.mydata_self_text_ok(p_version text, p_hash text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (p_version, p_hash) in (
    ('2026-12-07.3', '1f2c1fad2cc49a29e7d869b6a49fef389f83a20b98c54eed5f34cdecbe47cc7f'));
$$;
revoke all on function private.mydata_self_text_ok(text, text) from public, anon, authenticated;
