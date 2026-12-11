-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΠΥΛΗ ΕΝΟΙΚΙΑΣΤΗ, ΦΑΣΗ 2: ΙΣΤΟΡΙΚΟ, ΒΛΑΒΕΣ, ΕΓΓΡΑΦΑ, ΕΓΓΥΗΣΗ, ΜΗΝΥΜΑΤΑ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ. Η `get_portal_data` έδινε μόνο ακίνητο, βασικά της μίσθωσης,
-- ανεξόφλητες δόσεις και λογαριασμό πληρωμής (#749, «Τι δεν γίνεται χωρίς
-- μετανάστευση»). Ο ενοικιαστής δεν έβλεπε τι έχει ήδη πληρώσει, τι έγινε με
-- τη βλάβη που δήλωσε, ούτε κανένα χαρτί της μίσθωσής του. Απόφαση ιδιοκτήτη:
-- φάση 2 της πύλης, με αλλαγή στη βάση.
--
-- ΤΙ ΠΡΟΣΤΙΘΕΤΑΙ
--   1. `property_documents.shared_tenant_id`: η κοινοποίηση ενός εγγράφου σε
--      ΣΥΓΚΕΚΡΙΜΕΝΟ ενοικιαστή. Κενό σημαίνει «δεν κοινοποιείται» και είναι η
--      προεπιλογή. Δεμένο σε άνθρωπο, όχι στο ακίνητο: όταν αλλάξει ενοικιαστής,
--      ο επόμενος δεν βλέπει το μισθωτήριο του προηγούμενου.
--   2. `maintenance_requests.in_progress_at`: πότε ξεκίνησε η επισκευή. Το
--      γράφει σκανδάλη μαζί με το `resolved_at`, από όποια οθόνη κι αν αλλάξει
--      η κατάσταση (η κάρτα της πύλης δεν έγραφε `resolved_at` καθόλου).
--   3. `tenants.deposit_return_amount`: πόσα επιστράφηκαν από την εγγύηση. Ως
--      τώρα υπήρχαν μόνο «επεστράφη» και ημερομηνία.
--   4. `portal_links.contact_*`: ένας τρόπος επικοινωνίας που ο ιδιοκτήτης
--      γράφει ΓΙΑ την πύλη και ανοίγει ρητά (`contact_shown`, εξ ορισμού όχι).
--      Δεν διαβάζεται τίποτα από το προφίλ του. Η τιμή ελέγχεται με το ίδιο
--      σχήμα που δέχεται η πύλη (lib/portal/records.ts, contactHref).
--   5. `portal_messages`: μηνύματα και ανακοινώσεις ιδιοκτήτη προς ΕΝΑΝ
--      ενοικιαστή. Ο ενοικιαστής μόνο διαβάζει.
--   6. `portal_token_history`: τα κουπόνια που αποσύρθηκαν (ανάκληση, νέος
--      ενοικιαστής, διαγραφή). Ανεξάρτητη αξιολόγηση του #749, εύρημα F1: οι
--      φωτογραφίες βλάβης ζουν κάτω από `<κουπόνι>/…` και η
--      `private.owns_portal_token` με την `private.storage_prefixes` κοίταζαν
--      μόνο το ΤΡΕΧΟΝ κουπόνι. Μετά από `rotate` ή `reissue` ο ιδιοκτήτης δεν
--      μπορούσε να δει ή να σβήσει τις παλιές φωτογραφίες και η διαγραφή
--      λογαριασμού τις άφηνε πίσω. Οι δύο βοηθοί δέχονται πλέον και τα
--      αποσυρμένα κουπόνια του ΙΔΙΟΥ χρήστη.· τα κουπόνια που αποσύρθηκαν
--      πριν από αυτή τη μετανάστευση συμπληρώνονται από τα αιτήματα βλάβης
--      (`private.backfill_portal_token_history`, αξιολόγηση #755). Οι συναρτήσεις της πύλης μένουν
--      μόνο στο τρέχον: το αποσυρμένο κουπόνι εξακολουθεί να παίρνει «δεν
--      βρέθηκε».
--   7. `get_portal_data`: νέα κλειδιά `paid`, `requests`, `documents`,
--      `deposit`, `messages`, `contact`.
--   8. `portal_document_path`: η διαδρομή ενός κοινοποιημένου εγγράφου, για να
--      την υπογράψει η διαδρομή του διακομιστή με λήξη 60 δευτερολέπτων.
--
-- ΤΟ ΜΟΝΤΕΛΟ ΑΣΦΑΛΕΙΑΣ
--   · Κάθε ανάγνωση της πύλης περνά από την `portal_pin_gate`: κουπόνι που
--     υπάρχει ΤΩΡΑ, ενεργό, μη ληγμένο και κωδικός όταν υπάρχει. Ανακλημένο ή
--     γυρισμένο κουπόνι δεν βρίσκεται.
--   · Κάθε νέα γραμμή φιλτράρεται με το ακίνητο του συνδέσμου ΚΑΙ τον
--     ενοικιαστή στον οποίο είναι ΔΕΜΕΝΟΣ ο σύνδεσμος (`tenant_id`). Αδέσμευτος
--     σύνδεσμος δεν παίρνει κανένα από τα νέα στοιχεία (αξιολόγηση #755). Αιτήματα χωρίς ενοικιαστή (παλιές γραμμές) δεν
--     δίνονται σε κανέναν.
--   · Κανένα στοιχείο του ιδιοκτήτη πέρα από όσα έγραψε ο ίδιος για την πύλη.
--     Κανένα αναγνωριστικό εκτός από του εγγράφου, που χρειάζεται για τη λήψη.
--   · `search_path` ρητό σε κάθε συνάρτηση, καμία δυναμική SQL.
--   · Ο νέος πίνακας μηνυμάτων: RLS μόνο του ιδιοκτήτη, γονικό ακίνητο,
--     ενοικιαστής του ίδιου ακινήτου, δεύτερο βήμα, κανένα δικαίωμα στο anon.
--   · Ο πίνακας ιστορικού κουπονιών: RLS χωρίς καμία πολιτική και χωρίς
--     δικαιώματα για anon και authenticated. Τον γράφει μόνο η σκανδάλη.
--
-- ΔΟΚΙΜΕΣ: scripts/db/portal-phase2-probe.sql (μέσω scripts/db-replay.sh).
--
-- ΙΔΙΟΔΥΝΑΜΗ: `if not exists`, φυλαγμένα περιορίσματα, `drop … if exists` πριν
-- από κάθε πολιτική και σκανδάλη, `create or replace` στις συναρτήσεις.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Κοινοποίηση εγγράφου σε ενοικιαστή ──────────────────────────────────
alter table public.property_documents
  add column if not exists shared_tenant_id uuid references public.tenants (id) on delete set null;

create index if not exists property_documents_shared_tenant_idx
  on public.property_documents (shared_tenant_id) where shared_tenant_id is not null;

comment on column public.property_documents.shared_tenant_id is
  'Ο ενοικιαστής που βλέπει το έγγραφο στην πύλη του. Κενό: δεν κοινοποιείται (προεπιλογή).';

-- Ο ενοικιαστής πρέπει να είναι του ΙΔΙΟΥ ακινήτου. Αλλιώς ένα έγγραφο θα
-- δεχόταν αναγνωριστικό ξένου ενοικιαστή. Η πύλη ούτως ή άλλως ζητά και τα δύο
-- (ακίνητο και ενοικιαστή του συνδέσμου)· αυτή είναι η δεύτερη κλειδαριά.
drop policy if exists share_ins_property_documents on public.property_documents;
create policy share_ins_property_documents on public.property_documents as restrictive for insert to authenticated
  with check (shared_tenant_id is null or exists (
    select 1 from public.tenants t where t.id = shared_tenant_id and t.property_id = property_documents.property_id));
drop policy if exists share_upd_property_documents on public.property_documents;
create policy share_upd_property_documents on public.property_documents as restrictive for update to authenticated
  with check (shared_tenant_id is null or exists (
    select 1 from public.tenants t where t.id = shared_tenant_id and t.property_id = property_documents.property_id));

-- ── 2. Ημερομηνίες κατάστασης βλάβης ───────────────────────────────────────
alter table public.maintenance_requests add column if not exists in_progress_at timestamptz;

create or replace function public.maintenance_status_dates()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'in_progress' then
      new.in_progress_at := coalesce(new.in_progress_at, now());
      new.resolved_at := null;
    elsif new.status = 'done' then
      new.resolved_at := coalesce(new.resolved_at, now());
    elsif new.status = 'new' then
      new.in_progress_at := null;
      new.resolved_at := null;
    end if;
  end if;
  return new;
end; $$;
revoke all on function public.maintenance_status_dates() from public, anon, authenticated;

drop trigger if exists trg_maintenance_status_dates on public.maintenance_requests;
create trigger trg_maintenance_status_dates before update of status on public.maintenance_requests
  for each row execute function public.maintenance_status_dates();

-- ── 3. Ποσό επιστροφής εγγύησης ────────────────────────────────────────────
alter table public.tenants add column if not exists deposit_return_amount numeric(12,2);
do $c$ begin
  if not exists (select 1 from pg_constraint where conname = 'tenants_deposit_return_amount_nonneg') then
    alter table public.tenants add constraint tenants_deposit_return_amount_nonneg
      check (deposit_return_amount is null or deposit_return_amount >= 0);
  end if;
end $c$;

-- ── 4. Τρόπος επικοινωνίας στην πύλη, μόνο με ρητή επιλογή ────────────────
alter table public.portal_links add column if not exists contact_shown boolean not null default false;
alter table public.portal_links add column if not exists contact_kind text;
alter table public.portal_links add column if not exists contact_value text;
do $c$ begin
  if not exists (select 1 from pg_constraint where conname = 'portal_links_contact_kind_known') then
    alter table public.portal_links add constraint portal_links_contact_kind_known
      check (contact_kind is null or contact_kind in ('phone', 'email'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'portal_links_contact_value_len') then
    alter table public.portal_links add constraint portal_links_contact_value_len
      check (char_length(coalesce(contact_value, '')) <= 120);
  end if;
  -- Ίδιο σχήμα με το contactHref της πύλης (lib/portal/records.ts): τηλέφωνο
  -- 5 έως 15 ψηφία με προαιρετικό + ή email με @ και τομέα (αξιολόγηση #755, F2).
  if not exists (select 1 from pg_constraint where conname = 'portal_links_contact_value_shape') then
    alter table public.portal_links add constraint portal_links_contact_value_shape
      check (nullif(btrim(coalesce(contact_value, '')), '') is null
             or (contact_kind = 'phone' and regexp_replace(contact_value, '[[:space:]().-]', '', 'g') ~ '^\+?[0-9]{5,15}$')
             or (contact_kind = 'email' and btrim(contact_value) ~ '^[^[:space:]@:/<>"]+@[^[:space:]@:/<>"]+\.[^[:space:]@:/<>"]{2,}$'));
  end if;
  -- Ανοιχτό σημαίνει ότι υπάρχει κάτι να δειχτεί.
  if not exists (select 1 from pg_constraint where conname = 'portal_links_contact_shown_has_value') then
    alter table public.portal_links add constraint portal_links_contact_shown_has_value
      check (not contact_shown or (contact_kind is not null and char_length(btrim(coalesce(contact_value, ''))) > 0));
  end if;
end $c$;

-- ── 5. Μηνύματα ιδιοκτήτη προς ενοικιαστή ──────────────────────────────────
create table if not exists public.portal_messages (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  property_id uuid not null references public.user_properties (id) on delete cascade,
  tenant_id   uuid not null references public.tenants (id) on delete cascade,
  kind        text not null default 'message',
  body        text not null,
  created_at  timestamptz not null default now()
);

do $c$ begin
  if not exists (select 1 from pg_constraint where conname = 'portal_messages_kind_known') then
    alter table public.portal_messages add constraint portal_messages_kind_known
      check (kind in ('message', 'notice'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'portal_messages_body_len') then
    alter table public.portal_messages add constraint portal_messages_body_len
      check (char_length(btrim(body)) between 1 and 2000);
  end if;
end $c$;

create index if not exists portal_messages_tenant_idx on public.portal_messages (tenant_id, created_at desc);
create index if not exists portal_messages_user_idx on public.portal_messages (user_id);
create index if not exists portal_messages_property_idx on public.portal_messages (property_id);

alter table public.portal_messages enable row level security;

drop policy if exists sel_portal_messages on public.portal_messages;
create policy sel_portal_messages on public.portal_messages
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists ins_portal_messages on public.portal_messages;
create policy ins_portal_messages on public.portal_messages
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists del_portal_messages on public.portal_messages;
create policy del_portal_messages on public.portal_messages
  for delete to authenticated using (user_id = (select auth.uid()));

-- Ο κανόνας του 20260810060000: η εγγραφή δένει και τον γονέα. Ο πίνακας
-- γεννήθηκε μετά τη λίστα εκείνης της μετανάστευσης (φύλακας rls-parent-scope).
drop policy if exists parent_ins_portal_messages on public.portal_messages;
create policy parent_ins_portal_messages on public.portal_messages as restrictive for insert
  with check (private.owns_parent_property(property_id));
-- Και ο ενοικιαστής είναι του ίδιου ακινήτου: αλλιώς η γραμμή θα έφτανε στην
-- πύλη άλλου σπιτιού.
drop policy if exists tenant_ins_portal_messages on public.portal_messages;
create policy tenant_ins_portal_messages on public.portal_messages as restrictive for insert to authenticated
  with check (exists (select 1 from public.tenants t
                       where t.id = tenant_id and t.property_id = portal_messages.property_id));
drop policy if exists mfa_portal_messages on public.portal_messages;
create policy mfa_portal_messages on public.portal_messages as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

-- Καμία ενημέρωση: ένα μήνυμα που έφυγε δεν ξαναγράφεται, σβήνεται.
revoke all on public.portal_messages from anon, authenticated;
grant select, insert, delete on public.portal_messages to authenticated;
grant all on public.portal_messages to service_role;

comment on table public.portal_messages is
  'Μηνύματα και ανακοινώσεις του ιδιοκτήτη προς έναν ενοικιαστή· ο ενοικιαστής τα διαβάζει μόνο μέσω της get_portal_data.';

-- ── 6. Τα αποσυρμένα κουπόνια (αξιολόγηση #749, F1) ────────────────────────
create table if not exists public.portal_token_history (
  token       text not null,
  user_id     uuid not null references auth.users (id) on delete cascade,
  retired_at  timestamptz not null default now(),
  primary key (token, user_id)
);
create index if not exists portal_token_history_user_idx on public.portal_token_history (user_id);

alter table public.portal_token_history enable row level security;
-- Καμία πολιτική και κανένα δικαίωμα: τον διαβάζουν μόνο οι δύο βοηθοί
-- SECURITY DEFINER παρακάτω και τον γράφει μόνο η σκανδάλη.
revoke all on public.portal_token_history from anon, authenticated;
grant all on public.portal_token_history to service_role;

comment on table public.portal_token_history is
  'Κουπόνια πύλης που αποσύρθηκαν, ώστε ο ιδιοκτήτης να κρατά τις φωτογραφίες βλάβης κάτω από αυτά. Ποτέ δεν ανοίγουν την πύλη.';

create or replace function public.portal_token_retire()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if tg_op = 'DELETE' then
    insert into portal_token_history(token, user_id)
      values (old.token, old.user_id)
      on conflict (token, user_id) do nothing;
    return old;
  end if;
  if new.token is distinct from old.token then
    insert into portal_token_history(token, user_id)
      values (old.token, old.user_id)
      on conflict (token, user_id) do nothing;
  end if;
  return new;
end; $$;
revoke all on function public.portal_token_retire() from public, anon, authenticated;

drop trigger if exists trg_portal_token_retire on public.portal_links;
create trigger trg_portal_token_retire after update of token or delete on public.portal_links
  for each row execute function public.portal_token_retire();

-- Οι πολιτικές του `maintenance-photos` καλούν αυτήν. Ίδια υπογραφή, ίδιος
-- κάτοχος, ίδια δικαιώματα: αλλάζει μόνο το σώμα.
-- ΤΑ ΚΟΥΠΟΝΙΑ ΠΟΥ ΑΠΟΣΥΡΘΗΚΑΝ ΠΡΙΝ ΑΠΟ ΑΥΤΗ ΤΗ ΜΕΤΑΝΑΣΤΕΥΣΗ (αξιολόγηση #755, F1).
-- Η σκανδάλη γράφει μόνο από εδώ και πέρα. Ο,τι γύρισε νωρίτερα (reissue από
-- το 20260804200000, rotate από το #749) φαίνεται στα αιτήματα βλάβης: κάθε
-- αίτημα κρατά το κουπόνι με το οποίο στάλθηκε. Τα κουπόνια που δεν υπάρχουν
-- πια στο `portal_links` μπαίνουν στο ιστορικό, με χρήστη το αίτημα ή, αν
-- λείπει, τον ιδιοκτήτη του ακινήτου. Ιδιοδύναμο: `on conflict do nothing`.
create or replace function private.backfill_portal_token_history() returns integer
  language plpgsql security definer
  set search_path to 'public'
  as $$
declare v_n int;
begin
  insert into public.portal_token_history(token, user_id)
  select distinct mr.token, coalesce(mr.user_id, p.user_id)
    from public.maintenance_requests mr
    left join public.user_properties p on p.id::text = mr.property_id::text
   where nullif(btrim(mr.token), '') is not null
     and coalesce(mr.user_id, p.user_id) is not null
     and not exists (select 1 from public.portal_links l where l.token = mr.token)
  on conflict (token, user_id) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function private.backfill_portal_token_history() from public, anon, authenticated;
select private.backfill_portal_token_history();

create or replace function private.owns_portal_token(p_token text) returns boolean
  language sql stable security definer
  set search_path to 'public'
  as $$
  select exists(select 1 from public.portal_links where token = p_token and user_id = (select auth.uid()))
      or exists(select 1 from public.portal_token_history where token = p_token and user_id = (select auth.uid()));
$$;

create or replace function private.storage_prefixes(p_uid uuid) returns text[]
    language plpgsql security definer
    set search_path to 'public'
    as $$
declare prefixes text[];
begin
  prefixes := array[p_uid::text || '/'];
  select prefixes || coalesce(array_agg('receipts/' || p.id::text || '/'), '{}'::text[])
    into prefixes from public.user_properties p where p.user_id::text = p_uid::text;
  select prefixes || coalesce(array_agg(l.token || '/'), '{}'::text[])
    into prefixes from public.portal_links l where l.user_id::text = p_uid::text;
  select prefixes || coalesce(array_agg(h.token || '/'), '{}'::text[])
    into prefixes from public.portal_token_history h where h.user_id::text = p_uid::text;
  return prefixes;
end $$;
revoke all on function private.storage_prefixes(uuid) from public, anon, authenticated;

-- ── 7. Η πύλη δίνει τα νέα στοιχεία ────────────────────────────────────────
-- ΤΟ ΣΩΜΑ ΑΝΤΙΓΡΑΦΕΤΑΙ ΑΥΤΟΥΣΙΟ από το 20261208110000. Διαφορές: τα κλειδιά
-- `paid`, `requests`, `documents`, `deposit`, `messages`, `contact` και οι
-- στήλες της εγγύησης στο `v_ten`.
create or replace function public.get_portal_data(p_token text, p_pin text default null)
returns json
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare v_gate text; v_link record; v_prop record; v_ten record; v_due json; v_total numeric; v_payee record;
        v_paid json; v_reqs json; v_docs json; v_msgs json; v_bound uuid;
begin
  v_gate := public.portal_pin_gate(p_token, p_pin);
  if v_gate = 'notfound' then return null; end if;
  if v_gate = 'locked' then return json_build_object('locked', true, 'rate_limited', true); end if;
  if v_gate = 'pin' then return json_build_object('locked', true); end if;

  select * into v_link from portal_links where token = p_token;

  select name, address, prop_type, user_id into v_prop from user_properties where id = v_link.property_id::uuid;

  if v_link.tenant_id is not null then
    select id, monthly_rent, lease_start, lease_end, deposit_amount, full_name, rent_iban,
           deposit_returned, deposit_return_date, deposit_return_amount into v_ten
      from tenants where id = v_link.tenant_id and property_id = v_link.property_id::uuid;
  else
    select id, monthly_rent, lease_start, lease_end, deposit_amount, full_name, rent_iban,
           deposit_returned, deposit_return_date, deposit_return_amount into v_ten
      from tenants where id = public.current_tenant_of(v_link.property_id);
  end if;

  select iban, beneficiary into v_payee from rent_payee where user_id = v_prop.user_id;

  -- ΤΑ ΝΕΑ ΚΛΕΙΔΙΑ ΘΕΛΟΥΝ ΔΕΜΕΝΟ ΕΝΟΙΚΙΑΣΤΗ (αξιολόγηση #755, F5). Σύνδεσμος
  -- χωρίς `tenant_id` ακολουθεί «όποιον μένει τώρα» (current_tenant_of) για τα
  -- βασικά της φάσης 1. Για ιστορικό, βλάβες, έγγραφα, εγγύηση και μηνύματα
  -- αυτό θα έδινε τα χαρτιά ενός ανθρώπου σε όποιον κρατά έναν παλιό, αδέσμευτο
  -- σύνδεσμο. Μόνο ο ενοικιαστής στον οποίο δέθηκε ρητά ο σύνδεσμος· μόνο
  -- όσο ανήκει ακόμη στο ακίνητο (το `v_ten` το ελέγχει πάνω).
  v_bound := case when v_link.tenant_id is not null then v_ten.id end;

  select coalesce(json_agg(json_build_object(
           'id', rp.id, 'year', rp.period_year, 'month', rp.period_month,
           'amount', rp.amount, 'due_date', rp.due_date, 'declared', rp.tenant_declared
         ) order by rp.period_year, rp.period_month), '[]'::json),
         coalesce(sum(rp.amount), 0)
    into v_due, v_total
    from rent_payments rp
    where rp.tenant_id = v_ten.id and rp.paid = false;

  -- Οι εξοφλημένες δόσεις ΑΥΤΟΥ του ενοικιαστή, νεότερη πρώτη, χωρίς
  -- αναγνωριστικό. Ημερομηνία: η εξόφληση, αλλιώς η πίστωση της τράπεζας.
  select coalesce(json_agg(x.j order by x.y desc, x.m desc), '[]'::json) into v_paid
    from (
      select rp.period_year y, rp.period_month m, json_build_object(
               'year', rp.period_year, 'month', rp.period_month, 'amount', rp.amount,
               'paid_on', coalesce(rp.paid_date, bm.booked_on, rp.payment_date),
               'method', nullif(btrim(rp.method), '')) j
        from rent_payments rp
        left join rent_bank_matches bm on bm.rent_payment_id::text = rp.id::text
       where rp.tenant_id::text = v_bound::text and rp.property_id::text = v_link.property_id::text and rp.paid = true
       order by rp.period_year desc, rp.period_month desc
       limit 36
    ) x;

  -- Μόνο τα αιτήματα αυτού του ενοικιαστή σε αυτό το ακίνητο. Χωρίς περιγραφή,
  -- τηλέφωνο, φωτογραφίες ή τεχνικό: ο ενοικιαστής τα έγραψε, δεν τα ξαναχρειάζεται.
  select coalesce(json_agg(x.j order by x.c desc), '[]'::json) into v_reqs
    from (
      select mr.created_at c, json_build_object(
               'title', mr.title, 'status', coalesce(mr.status, 'new'),
               'created_at', mr.created_at, 'in_progress_at', mr.in_progress_at, 'resolved_at', mr.resolved_at) j
        from maintenance_requests mr
       where mr.tenant_id::text = v_bound::text and mr.property_id::text = v_link.property_id::text
       order by mr.created_at desc
       limit 20
    ) x;

  select coalesce(json_agg(x.j order by x.d desc), '[]'::json) into v_docs
    from (
      select coalesce(pd.doc_date::timestamptz, pd.created_at) d, json_build_object(
               'id', pd.id, 'name', coalesce(nullif(btrim(pd.title), ''), pd.file_name),
               'category', pd.category, 'date', coalesce(pd.doc_date, pd.created_at::date),
               'mime', pd.mime, 'size', pd.size_bytes) j
        from property_documents pd
       where pd.shared_tenant_id::text = v_bound::text and pd.property_id::text = v_link.property_id::text
       order by coalesce(pd.doc_date::timestamptz, pd.created_at) desc
       limit 50
    ) x;

  select coalesce(json_agg(x.j order by x.c desc), '[]'::json) into v_msgs
    from (
      select pm.created_at c, json_build_object('kind', pm.kind, 'body', pm.body, 'created_at', pm.created_at) j
        from portal_messages pm
       where pm.tenant_id::text = v_bound::text and pm.property_id::text = v_link.property_id::text
       order by pm.created_at desc
       limit 30
    ) x;

  return json_build_object(
    'property', json_build_object('name', v_prop.name, 'address', v_prop.address, 'type', v_prop.prop_type),
    'tenant',   json_build_object('name', v_ten.full_name, 'rent', v_ten.monthly_rent,
      'lease_start', v_ten.lease_start, 'lease_end', v_ten.lease_end, 'deposit', v_ten.deposit_amount,
      'rent_iban', v_ten.rent_iban),
    -- Ο δικαιούχος μόνο για τον δικό του λογαριασμό: σε άλλον IBAN η τράπεζα
    -- του ενοικιαστή θα έβγαζε «το όνομα δεν ταιριάζει» (lib/rent/epcQr.ts, beneficiaryFor).
    'payee',    json_build_object('iban', coalesce(nullif(btrim(v_ten.rent_iban), ''), v_payee.iban),
      'beneficiary', case
        when nullif(btrim(v_ten.rent_iban), '') is null
          or upper(regexp_replace(v_ten.rent_iban, '[[:space:]-]', '', 'g')) = v_payee.iban
        then v_payee.beneficiary end),
    'payment_link', v_link.payment_link,
    'due',      v_due,
    'total_due', v_total,
    'paid',     v_paid,
    'requests', v_reqs,
    'documents', v_docs,
    'deposit',  case when v_bound is null then null else json_build_object(
      'amount', v_ten.deposit_amount, 'returned', coalesce(v_ten.deposit_returned, false),
      'return_date', v_ten.deposit_return_date, 'return_amount', v_ten.deposit_return_amount) end,
    'messages', v_msgs,
    -- Μόνο όταν ο ιδιοκτήτης το άνοιξε. Κλειστό, η τιμή δεν φεύγει καν από τη βάση.
    'contact',  case when v_link.contact_shown and nullif(btrim(v_link.contact_value), '') is not null
      then json_build_object('kind', v_link.contact_kind, 'value', btrim(v_link.contact_value)) end
  );
end; $$;
revoke execute on function public.get_portal_data(text, text) from public;
grant  execute on function public.get_portal_data(text, text) to anon, authenticated, service_role;

-- ── 8. Η διαδρομή ενός κοινοποιημένου εγγράφου ─────────────────────────────
-- Την καλεί ΜΟΝΟ η διαδρομή του διακομιστή (/api/portal/upload-url, `op:
-- 'file'`), με τον ρόλο υπηρεσίας, πριν υπογράψει διεύθυνση 60 δευτερολέπτων.
-- Ίδια πύλη με την ανάγνωση: λάθος κωδικός μετρά στο κλείδωμα. Ταβάνι 60 λήψεις
-- την ώρα ανά κουπόνι.
create or replace function public.portal_document_path(p_token text, p_pin text, p_doc_id uuid)
returns json
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_gate text; v_link record; v_ten_id uuid; v_doc record;
begin
  v_gate := public.portal_pin_gate(p_token, p_pin);
  if v_gate <> 'ok' then return json_build_object('ok', false, 'reason', v_gate); end if;

  select * into v_link from portal_links where token = p_token;
  -- Μόνο δεμένος ενοικιαστής, που ανήκει ακόμη στο ακίνητο (αξιολόγηση #755, F5).
  select t.id into v_ten_id from tenants t
   where t.id = v_link.tenant_id and t.property_id::text = v_link.property_id::text;
  if v_ten_id is null then return json_build_object('ok', false, 'reason', 'notfound'); end if;

  select file_path, file_name, mime into v_doc
    from property_documents
   where id = p_doc_id and shared_tenant_id = v_ten_id and property_id::text = v_link.property_id::text;
  if not found or coalesce(v_doc.file_path, '') = '' then
    return json_build_object('ok', false, 'reason', 'notfound');
  end if;

  if not allow_public_submit('doc', p_token, 60, interval '1 hour') then
    return json_build_object('ok', false, 'reason', 'rate_limited');
  end if;
  return json_build_object('ok', true, 'path', v_doc.file_path, 'name', v_doc.file_name, 'mime', v_doc.mime);
end; $$;
revoke execute on function public.portal_document_path(text, text, uuid) from public, anon, authenticated;
grant  execute on function public.portal_document_path(text, text, uuid) to service_role;
