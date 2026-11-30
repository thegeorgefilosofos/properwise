-- ═══════════════════════════════════════════════════════════════════════════
-- ΟΙ ΠΑΡΟΧΟΙ ΕΠΑΛΗΘΕΥΟΝΤΑΙ ΑΠΟ ΑΝΘΡΩΠΟ (Γ1)
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ. Απόφαση ιδιοκτήτη 29/11/2026: σελίδα «Επαλήθευσα» και αυτόματη
-- καταχώρηση λογαριασμών από επαληθευμένους παρόχους.
--
-- ΤΙ ΣΗΜΑΙΝΕΙ ΜΙΑ ΓΡΑΜΜΗ. «Το είδε άνθρωπος»: διαχειριστής άνοιξε την πηγή του
-- παρόχου (lib/mydata/providers.ts) και πάτησε «Επαλήθευσα» στην οθόνη
-- «Πάροχοι». Η εφαρμογή μετρά τον πάροχο επαληθευμένο όταν έχει `checkedAt`
-- στο αρχείο Ή γραμμή εδώ (`providerVerified`).
--
-- ΚΑΝΕΝΑΣ ΣΠΟΡΟΣ, ΚΑΜΙΑ ΑΥΤΟΜΑΤΗ ΣΦΡΑΓΙΔΑ. Αυτό το migration δεν γράφει
-- γραμμή. Η σκανδάλη βάζει `verified_by = auth.uid()` και `verified_at = now()`
-- σε κάθε εισαγωγή και αλλαγή και αρνείται όταν δεν υπάρχει συνδεδεμένος
-- χρήστης: ούτε σενάριο με το κλειδί υπηρεσίας ούτε migration γράφει
-- «επαληθεύτηκε» χωρίς άνθρωπο πίσω του.
--
-- ΠΟΙΟΣ ΒΛΕΠΕΙ ΤΙ.
--   · Ο πίνακας: μόνο διαχειριστές (`app_admins`, ίδιος έλεγχος με το
--     `bank_rates_admin_write`). Η `mfa_app_admins` κρύβει τον κατάλογο χωρίς
--     δεύτερο βήμα, άρα και εδώ χωρίς δεύτερο βήμα δεν περνά κανείς.
--   · Οι υπόλοιποι: μόνο η `verified_providers()`, με ΑΦΜ, είδη και «ναι».
--     Ποτέ ποιος ή πότε.
--
-- Το scripts/db/rls-probe.sql το αποδεικνύει με διαχειριστή και απλό χρήστη.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.provider_verifications (
  afm         text primary key check (afm ~ '^[0-9]{9}$'),
  -- Ποιος πάτησε. Αν σβηστεί ο λογαριασμός του, η επαλήθευση μένει (την έκανε
  -- άνθρωπος) και χάνεται μόνο το όνομα.
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz not null default now(),
  source_url  text check (source_url is null or source_url ~ '^https://'),
  kinds       text[] not null default '{}'
                check (kinds <@ array['electricity', 'water', 'gas', 'telecom', 'common', 'insurance']::text[])
);

comment on table public.provider_verifications is
  'Γ1: πάροχοι που επαλήθευσε διαχειριστής πατώντας «Επαλήθευσα». Γράφεται μόνο από συνδεδεμένο διαχειριστή· η σκανδάλη σφραγίζει ποιος και πότε.';

create index if not exists provider_verifications_by on public.provider_verifications (verified_by);

alter table public.provider_verifications enable row level security;

-- ── Η σφραγίδα τη βάζει η βάση, όχι ο καλών ────────────────────────────────
create or replace function private.stamp_provider_verification()
returns trigger
language plpgsql
set search_path to ''
as $$
begin
  -- Το ξένο κλειδί `on delete set null` (σβήσιμο του λογαριασμού που
  -- επαλήθευσε) αλλάζει ΜΟΝΟ το verified_by σε κενό: περνά χωρίς σφραγίδα,
  -- αλλιώς η διαγραφή λογαριασμού διαχειριστή δεν θα ολοκληρωνόταν ποτέ.
  if tg_op = 'UPDATE' and new.verified_by is null and old.verified_by is not null
     and new.afm = old.afm and new.kinds = old.kinds and new.verified_at = old.verified_at
     and new.source_url is not distinct from old.source_url then
    return new;
  end if;
  if auth.uid() is null then
    raise exception 'PROVIDER_VERIFY_HUMAN: την επαλήθευση την κάνει συνδεδεμένος διαχειριστής'
      using errcode = '42501';
  end if;
  new.verified_by := auth.uid();
  new.verified_at := now();
  return new;
end;
$$;

drop trigger if exists provider_verifications_stamp on public.provider_verifications;
create trigger provider_verifications_stamp
  before insert or update on public.provider_verifications
  for each row execute function private.stamp_provider_verification();

-- ── Μόνο διαχειριστές ──────────────────────────────────────────────────────
drop policy if exists provider_verifications_admin on public.provider_verifications;
create policy provider_verifications_admin on public.provider_verifications
  for all to authenticated
  using (exists (select 1 from public.app_admins a where a.email = (select auth.jwt() ->> 'email')))
  with check (exists (select 1 from public.app_admins a where a.email = (select auth.jwt() ->> 'email')));

-- Ιδια πύλη δεύτερου βήματος με κάθε πίνακα διαχειριστή (20261003120000).
drop policy if exists mfa_provider_verifications on public.provider_verifications;
create policy mfa_provider_verifications on public.provider_verifications as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

revoke all on public.provider_verifications from anon;

-- ── Ο,τι βλέπουν όλοι: ΑΦΜ, είδη, «επαληθευμένος». Ποτέ ποιος ──────────────
create or replace function public.verified_providers()
returns table (afm text, kinds text[], verified boolean)
language sql
stable
security definer
set search_path to ''
as $$
  select v.afm, v.kinds, true from public.provider_verifications v order by v.afm
$$;

comment on function public.verified_providers() is
  'Γ1: οι πάροχοι που επαλήθευσε άνθρωπος, με τα είδη τους. Δεν δείχνει ποιος ή πότε.';

revoke execute on function public.verified_providers() from public, anon;
grant execute on function public.verified_providers() to authenticated, service_role;

-- ── Τα email: ό,τι μπήκε μόνο του φαίνεται με «Αναίρεση» ───────────────────
alter table public.inbound_messages add column if not exists auto_filed boolean not null default false;
-- Το ΑΦΜ του παρόχου του μητρώου που βρέθηκε στο μήνυμα (μόνο αυτό, ποτέ του
-- πελάτη). Δίνει το ιστορικό «ο χρήστης έχει καταχωρήσει ο ίδιος αυτόν τον
-- πάροχο» και τον έλεγχο διπλού (ίδιο ΑΦΜ, ποσό, ημερομηνία).
alter table public.inbound_messages add column if not exists issuer_afm text check (issuer_afm is null or issuer_afm ~ '^[0-9]{9}$');
create index if not exists inbound_messages_issuer on public.inbound_messages (user_id, issuer_afm) where issuer_afm is not null;

comment on column public.inbound_messages.auto_filed is
  'Γ1: καταχωρήθηκε χωρίς πάτημα (επαληθευμένος πάροχος με ένα είδος). Η «Αναίρεση» το ξαναφέρνει για έλεγχο.';

comment on table public.inbound_messages is
  'Ουρά εισερχομένων: τι έφτασε στην ιδιωτική διεύθυνση και τι διαβάστηκε. Γίνεται δαπάνη με πάτημα ανθρώπου, ή μόνο του όταν ο πάροχος επαληθεύτηκε από άνθρωπο (auto_filed, με «Αναίρεση»).';
