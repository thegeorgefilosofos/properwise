-- Σκαλωσιά Supabase: ό,τι δίνει η πλατφόρμα και δεν υπάρχει σε γυμνό Postgres.
create schema if not exists auth;
create schema if not exists storage;
create schema if not exists extensions;
create extension if not exists pgcrypto;
create extension if not exists "uuid-ossp";
-- ΤΟ ΟΜΟΙΩΜΑ ΠΡΕΠΕΙ ΝΑ ΕΧΕΙ ΚΑΘΕ ΣΤΗΛΗ ΠΟΥ ΑΓΓΙΖΕΙ ΜΕΤΑΝΑΣΤΕΥΣΗ.
-- Το `deleted_at` έλειπε, ενώ τέσσερις μεταναστεύσεις το διαβάζουν. Δεν
-- φαινόταν, γιατί και οι τέσσερις το είχαν μέσα σε ΣΩΜΑ ΣΥΝΑΡΤΗΣΗΣ: η
-- PostgreSQL δεν επιλύει ονόματα σε plpgsql κατά τη δημιουργία, μόνο στην
-- κλήση. Η πρώτη μετανάστευση με σκέτο `insert … select` πάνω στη στήλη το
-- αποκάλυψε αμέσως. Δηλαδή το ομοίωμα ήταν ήδη αναληθές· απλώς κανείς δεν το
-- είχε ρωτήσει με τρόπο που να απαντά.
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text, raw_user_meta_data jsonb default '{}'::jsonb,
  -- Το app_metadata: μόνο η βάση και ο ρόλος υπηρεσίας το γράφουν (η δοκιμή της
  -- έρευνας, 20261206120000, γράφει εκεί την πηγή της).
  raw_app_meta_data jsonb default '{}'::jsonb,
  email_confirmed_at timestamptz, created_at timestamptz default now(),
  last_sign_in_at timestamptz, phone text, confirmed_at timestamptz,
  deleted_at timestamptz
);
-- Οι συνεδρίες: η μέτρηση επιστροφής (20261020150000) διαβάζει πότε άνοιξε και
-- πότε ανανεώθηκε τελευταία μια σύνδεση. Μόνο οι στήλες που αγγίζονται.
create table if not exists auth.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null, created_at timestamptz, updated_at timestamptz
);
create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
create or replace function auth.role() returns text language sql stable as $$ select 'authenticated'::text $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
-- Η διεύθυνση του συνδεδεμένου, όπως τη δίνει το Supabase από το διακριτικό.
-- Εδώ βγαίνει από τη γραμμή του χρήστη, ώστε να ακολουθεί όποιο `auth.uid()`
-- ορίσει το σενάριο: η `ensure_organization` τη γράφει στο μέλος-ιδιοκτήτη και
-- το scripts/db/rls-probe.sql την καλεί πλέον ως αληθινός χρήστης.
create or replace function auth.email() returns text language sql stable as
$$ select u.email from auth.users u where u.id = auth.uid() $$;
-- Ο κατάλογος των δεύτερων παραγόντων, όσο χρειάζεται για να ρωτηθεί «έχει ο
-- χρήστης επαληθευμένη συσκευή;». Η `delete_my_account` τον διαβάζει για την
-- πύλη 2FA, οπότε το ομοίωμα ΠΡΕΠΕΙ να τον έχει ή η κλήση σκάει στο db-replay.
create table if not exists auth.mfa_factors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid, friendly_name text, factor_type text,
  status text, created_at timestamptz default now(),
  updated_at timestamptz default now(), secret text
);
create table if not exists storage.buckets (id text primary key, name text, public boolean default false);
create table if not exists storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid, created_at timestamptz default now(), metadata jsonb);
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
  if not exists (select 1 from pg_roles where rolname='supabase_admin') then create role supabase_admin nologin; end if;
  if not exists (select 1 from pg_roles where rolname='postgres') then create role postgres login superuser; end if;
end $$;
grant usage on schema auth, storage, public to anon, authenticated, service_role;
-- pg_cron: δεν υπάρχει σε γυμνό Postgres. Στήνεται ως σχήμα με τις δύο
-- συναρτήσεις που καλούν οι μεταναστεύσεις, ώστε να ελεγχθεί το ΥΠΟΛΟΙΠΟ SQL.
create schema if not exists cron;
create table if not exists cron.job (jobid bigserial primary key, schedule text, command text, jobname text unique, active boolean default true);
create or replace function cron.schedule(job_name text, schedule text, command text) returns bigint language plpgsql as $$
declare v bigint; begin
  insert into cron.job(schedule, command, jobname) values (schedule, command, job_name)
  on conflict (jobname) do update set schedule=excluded.schedule, command=excluded.command returning jobid into v;
  return v; end $$;
create or replace function cron.schedule(schedule text, command text) returns bigint language sql as $$ select cron.schedule(md5(command), schedule, command) $$;
create or replace function cron.unschedule(job_name text) returns boolean language plpgsql as $$ begin delete from cron.job where jobname=job_name; return true; end $$;
create or replace function cron.unschedule(job_id bigint) returns boolean language plpgsql as $$ begin delete from cron.job where jobid=job_id; return true; end $$;
-- alter_job: αλλάζει χρονοδιάγραμμα χωρίς να ξαναγραφτεί η εντολή (και τα μυστικά της).
create or replace function cron.alter_job(job_id bigint, schedule text default null, command text default null, database text default null, username text default null, active boolean default null) returns void language plpgsql as $$
begin
  update cron.job j set schedule = coalesce(alter_job.schedule, j.schedule), command = coalesce(alter_job.command, j.command), active = coalesce(alter_job.active, j.active) where j.jobid = job_id;
end $$;

-- vault: τα μυστικά του project.
create schema if not exists vault;
create table if not exists vault.decrypted_secrets (id uuid default gen_random_uuid(), name text, decrypted_secret text);
create table if not exists vault.secrets (id uuid default gen_random_uuid(), name text, secret text);
-- Οι δύο συναρτήσεις του Vault που καλούν οι μεταναστεύσεις (υπογραφές του
-- supabase_vault). Εδώ τίποτα δεν κρυπτογραφείται: γράφουν και στους δύο
-- πίνακες, ώστε το `decrypted_secrets` να δίνει ό,τι θα έδινε η όψη της
-- πλατφόρμας. Και το σβήσιμο από το `secrets` φτάνει στο `decrypted_secrets`.
create or replace function vault.create_secret(new_secret text, new_name text default null, new_description text default '', new_key_id uuid default null)
returns uuid language plpgsql as $$
declare v uuid := gen_random_uuid(); begin
  insert into vault.secrets(id, name, secret) values (v, new_name, new_secret);
  insert into vault.decrypted_secrets(id, name, decrypted_secret) values (v, new_name, new_secret);
  return v; end $$;
create or replace function vault.update_secret(secret_id uuid, new_secret text default null, new_name text default null, new_description text default null, new_key_id uuid default null)
returns void language plpgsql as $$ begin
  update vault.secrets set secret = coalesce(new_secret, secret), name = coalesce(new_name, name) where id = secret_id;
  update vault.decrypted_secrets set decrypted_secret = coalesce(new_secret, decrypted_secret), name = coalesce(new_name, name) where id = secret_id;
end $$;
create or replace function vault.stub_secrets_gone() returns trigger language plpgsql as $$
begin delete from vault.decrypted_secrets where id = old.id; return old; end $$;
drop trigger if exists stub_secrets_gone on vault.secrets;
create trigger stub_secrets_gone after delete on vault.secrets for each row execute function vault.stub_secrets_gone();

-- storage: οι βοηθοί που χρησιμοποιούν οι πολιτικές.
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
create or replace function storage.filename(name text) returns text language sql immutable as $$ select split_part(name, '/', -1) $$;
create or replace function storage.extension(name text) returns text language sql immutable as $$ select split_part(name, '.', -1) $$;
alter table storage.buckets add column if not exists file_size_limit bigint;
alter table storage.buckets add column if not exists allowed_mime_types text[];
alter table storage.objects add column if not exists path_tokens text[];
alter table storage.objects add column if not exists updated_at timestamptz default now();
alter table storage.objects add column if not exists last_accessed_at timestamptz default now();
create extension if not exists pg_trgm;
create extension if not exists btree_gist;
-- Η δημοσίευση realtime της πλατφόρμας.
do $$ begin
  if not exists (select 1 from pg_publication where pubname='supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;
grant all on all tables in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
