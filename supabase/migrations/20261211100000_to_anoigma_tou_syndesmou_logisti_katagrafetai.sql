-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΑΝΟΙΓΜΑ ΤΟΥ ΣΥΝΔΕΣΜΟΥ ΛΟΓΙΣΤΗ ΚΑΤΑΓΡΑΦΕΤΑΙ ΚΑΙ ΕΧΕΙ ΟΡΙΟ
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ. Κενό που βρέθηκε στη δουλειά του #751 και απόφαση ιδιοκτήτη να χτιστεί
-- (11.12.2026), με δεύτερη έγκριση πριν από την παραγωγή. Νομική βάση της
-- καταγραφής: άρθρο 5 §1 στ΄ ΓΚΠΔ (ακεραιότητα και εμπιστευτικότητα) και άρθρο
-- 32 (μέτρα ασφάλειας), μαζί με την υποχρέωση λογοδοσίας του άρθρου 5 §2.
-- Καμία πηγή φορολογικού δικαίου δεν αφορά αυτή την αλλαγή.
--
-- ΤΟ ΚΕΝΟ. Το μέλος λογιστικού γραφείου ανοίγει τον φάκελο με λογαριασμό,
-- δεύτερο βήμα και γραμμή στο `firm_access_log` (20261104150000). Ο ανώνυμος
-- σύνδεσμος του ιδιοκτήτη (`/accountant/<token>`, `get_accountant_data`) δίνει
-- ΤΗΝ ΙΔΙΑ εικόνα — όνομα, ΑΤΑΚ, διευθύνσεις, ενοίκια, δαπάνες, διαμονές —
-- σε όποιον κρατά το token, χωρίς κανένα ίχνος ότι άνοιξε και χωρίς κανένα
-- όριο στο πόσο συχνά. Ο ιδιοκτήτης δεν μπορούσε να μάθει αν ο σύνδεσμος που
-- έστειλε πριν από πέντε μήνες ανοίγει ακόμη ή από πού.
--
-- ΤΙ ΑΛΛΑΖΕΙ.
--   1. `accountant_link_opens`: μία γραμμή ανά επιτυχημένο άνοιγμα. Σύνδεσμος,
--      ιδιοκτήτης, ώρα, η χρήση που ζητήθηκε και το ΕΙΔΟΣ της συσκευής
--      (mobile, tablet, desktop, unknown) από το User-Agent.
--      ΚΑΜΙΑ ΔΙΕΥΘΥΝΣΗ IP, ούτε κατακερματισμένη. Ενα hash της IPv4 με αλάτι
--      είναι ακόμη ψευδώνυμο προσωπικό δεδομένο (αιτ. 26 ΓΚΠΔ): 2^32 τιμές
--      ξαναβγαίνουν σε δευτερόλεπτα από όποιον έχει το αλάτι· το αλάτι
--      ζει στην ίδια βάση. Ο ιδιοκτήτης δεν κερδίζει τίποτα από ένα hash που
--      δεν μπορεί να διαβάσει· κερδίζει από το «πότε» και το «τι κοίταξε».
--      Ούτε ολόκληρο το User-Agent: είναι αποτύπωμα συσκευής. Μένει μία λέξη.
--      Ιδια επίσκεψη, ίδια χρήση από το ίδιο είδος συσκευής μέσα σε δέκα
--      λεπτά: μία γραμμή, όχι μία ανά ανανέωση. Δεύτερη συσκευή άλλου είδους
--      γράφει δική της γραμμή. Η προεπισκόπηση του ιδιοκτήτη δεν γράφεται.
--   2. ΟΡΙΟ ΡΥΘΜΟΥ με το ίδιο μοτίβο και τον ίδιο πίνακα με τις δημόσιες
--      υποβολές (`allow_public_submit`, 20260806230000, πάνω στο
--      `portal_pin_attempts` του 20260724090000, που σκουπίζεται κάθε ώρα από
--      την `prune_portal_pin_attempts`, 20261004090000):
--        · ενεργός σύνδεσμος: 30 κλήσεις ανά 10 λεπτά, μετρημένες ανά σύνδεσμο
--          (κλειδί `acct:<id συνδέσμου>`)· ο λογιστής που αλλάζει χρήσεις και
--          ξαναφορτώνει δεν φτάνει ποτέ εκεί, ένα σενάριο που αντλεί ναι·
--        · άκυρος, ληγμένος ή ανακλημένος: 300 ανά 10 λεπτά ΣΥΝΟΛΙΚΑ (κλειδί
--          `acct_bad:*`). Ανά token δεν έχει νόημα: όποιος μαντεύει, μαντεύει
--          κάθε φορά άλλο. Το κοινό όριο δεν κλειδώνει κανέναν ενεργό σύνδεσμο
--          (εκείνοι μετρούν στο δικό τους) και κρατά τον πίνακα προσπαθειών
--          φραγμένο: πάνω από το όριο η άρνηση δεν γράφει τίποτα.
--      Το token ΔΕΝ γράφεται στον πίνακα προσπαθειών· μόνο το id του συνδέσμου.
--      Η μέτρηση γίνεται με κλείδωμα συμβουλευτικό ανά κλειδί, ώστε δύο
--      ταυτόχρονες κλήσεις να μη διαβάσουν και οι δύο «29» (το σφάλμα του
--      20261004090000). Πάνω από το όριο η απάντηση είναι
--      `{"rate_limited": true, "scope": "link"}` για ενεργό σύνδεσμο και
--      `{"rate_limited": true, "scope": "bad"}` για το κοινό όριο, χωρίς κανένα
--      δεδομένο. Στο δεύτερο η σελίδα δεν ξέρει αν ο σύνδεσμος ισχύει και δεν
--      λέει τίποτα γι' αυτό.
--   5. ΑΠΟ ΠΟΤΕ ΙΣΧΥΕΙ ΤΟ ΤΩΡΙΝΟ TOKEN: `accountant_links.token_since`. Η
--      περιστροφή αλλάζει το token στην ΙΔΙΑ γραμμή (ίδιο `id`), οπότε το
--      `link_id` μόνο του δεν ξεχωρίζει τα ανοίγματα του παλιού συνδέσμου. Η
--      στήλη τη γράφει μόνο σκανδάλη, σε κάθε αλλαγή token· ο πελάτης δεν την
--      αλλάζει. Η οθόνη δείχνει ανοίγματα από εκείνη τη στιγμή και μετά.
--   3. Η ΕΙΚΟΝΑ ΒΓΑΙΝΕΙ ΣΕ `private.accountant_statement(owner, year)`. Το σώμα
--      είναι το ίδιο με το 20261001100000, με `p_owner` στη θέση του
--      `v_link.user_id`. Η `firm_client_data` τη διαβάζει από εκεί: το μέλος
--      γραφείου γράφεται ήδη στο `firm_access_log` και δεν πρέπει ούτε να
--      μετρά στο όριο του ανώνυμου συνδέσμου ούτε να φαίνεται στον ιδιοκτήτη
--      ως «άνοιγμα συνδέσμου». Δεν καλείται από το API.
--   4. ΔΙΑΤΗΡΗΣΗ: όσο το ιστορικό του γραφείου, `private.firm_access_log_months()`
--      (12, `FIRM_ACCESS_LOG_MONTHS` του lib/legal/firms.ts). Ενας αριθμός για
--      τα δύο ιστορικά ανοίγματος. Καθάρισμα κάθε μέρα στο pg_cron, όπως το
--      `firm-access-log-prune` (20261105090000) και οι πίνακες καταγραφής
--      (20261116172000).
--
-- RLS ΚΑΙ ΔΙΚΑΙΩΜΑΤΑ. RLS ενεργή· μία πολιτική ανάγνωσης για τον ιδιοκτήτη
-- (`owner_id = auth.uid()`) και η restrictive του δεύτερου βήματος, όπως στο
-- `accountant_links`. Καμία πολιτική εγγραφής: τη γραμμή τη γράφει μόνο η
-- `get_accountant_data` (SECURITY DEFINER). `anon` χωρίς κανένα δικαίωμα,
-- `authenticated` μόνο `select`. Κάθε συνάρτηση με κλειδωμένο `search_path`.
--
-- ΣΒΗΣΙΜΟ ΛΟΓΑΡΙΑΣΜΟΥ. `owner_id` και `link_id` με `on delete cascade`: οι
-- γραμμές φεύγουν με τον χρήστη και με τον σύνδεσμο.
--
-- ΙΔΙΟΔΥΝΑΜΗ. `create table if not exists`, `create or replace` με ίδιες
-- υπογραφές, `drop policy if exists`, `revoke`/`grant` που ξανατρέχουν.
-- Η απόδειξη: scripts/db/accountant-link-log-probe.sql (α–δ, διατήρηση,
-- μέλος γραφείου) μέσα στο scripts/db-replay.sh.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Ο πίνακας ─────────────────────────────────────────────────────────
create table if not exists public.accountant_link_opens (
  id          bigint generated always as identity primary key,
  link_id     uuid        not null references public.accountant_links(id) on delete cascade,
  owner_id    uuid        not null references auth.users(id) on delete cascade,
  opened_at   timestamptz not null default now(),
  tax_year    smallint,
  client_hint text        not null default 'unknown'
);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'accountant_link_opens_hint_chk') then
    alter table public.accountant_link_opens add constraint accountant_link_opens_hint_chk
      check (client_hint in ('mobile', 'tablet', 'desktop', 'unknown'));
  end if;
end $$;
create index if not exists accountant_link_opens_owner_idx on public.accountant_link_opens (owner_id, opened_at desc);
create index if not exists accountant_link_opens_link_idx  on public.accountant_link_opens (link_id, tax_year, opened_at desc);

alter table public.accountant_link_opens enable row level security;
revoke all on table public.accountant_link_opens from public, anon, authenticated;
grant select on table public.accountant_link_opens to authenticated;
grant all on table public.accountant_link_opens to service_role;

drop policy if exists accountant_link_opens_owner_read on public.accountant_link_opens;
create policy accountant_link_opens_owner_read on public.accountant_link_opens for select to authenticated
  using (owner_id = (select auth.uid()));
-- Το δεύτερο βήμα (20261003120000), όπως στον ίδιο τον σύνδεσμο.
drop policy if exists mfa_accountant_link_opens on public.accountant_link_opens;
create policy mfa_accountant_link_opens on public.accountant_link_opens as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

-- ── 1β. Από πότε ισχύει το τωρινό token ─────────────────────────────────
alter table public.accountant_links add column if not exists token_since timestamptz;
update public.accountant_links set token_since = coalesce(rotated_at, created_at, now()) where token_since is null;

create or replace function private.accountant_links_token_since()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.token is distinct from old.token then
    new.token_since := now();
  else
    new.token_since := old.token_since;
  end if;
  return new;
end $$;

drop trigger if exists accountant_links_token_since on public.accountant_links;
create trigger accountant_links_token_since before insert or update on public.accountant_links
  for each row execute function private.accountant_links_token_since();

comment on column public.accountant_links.token_since is
  'Πότε άρχισε να ισχύει το τωρινό token. Τη γράφει μόνο η σκανδάλη accountant_links_token_since.';

comment on table public.accountant_link_opens is
  'Κάθε επιτυχημένο άνοιγμα του ανώνυμου συνδέσμου λογιστή: ώρα, χρήση, είδος συσκευής. Καμία διεύθυνση IP. Τη γράφει μόνο η get_accountant_data· τη διαβάζει μόνο ο ιδιοκτήτης. 12 μήνες.';

-- ── 2. Τα όρια, σε ένα σημείο ────────────────────────────────────────────
create or replace function private.accountant_link_limits()
returns jsonb
language sql immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'per_link',       30,   -- κλήσεις ανά ενεργό σύνδεσμο μέσα στο παράθυρο
    'bad_all',        300,  -- άκυρες κλήσεις συνολικά μέσα στο παράθυρο
    'window_minutes', 10,
    'visit_minutes',  10    -- ίδια χρήση μέσα σε τόσα λεπτά: ίδια επίσκεψη, μία γραμμή
  )
$$;

-- ── 3. Το είδος της συσκευής, μία λέξη ───────────────────────────────────
-- Από το User-Agent που περνά το PostgREST στο `request.headers`. Οτιδήποτε
-- άλλο (κενό, χαλασμένο json, κλήση εκτός API) γίνεται 'unknown'.
create or replace function private.accountant_client_hint()
returns text
language plpgsql stable
set search_path = ''
as $$
declare v_ua text;
begin
  begin
    v_ua := (nullif(current_setting('request.headers', true), '')::json) ->> 'user-agent';
  exception when others then
    return 'unknown';
  end;
  if coalesce(v_ua, '') = '' then return 'unknown'; end if;
  if v_ua ~* '(ipad|tablet)' then return 'tablet'; end if;
  if v_ua ~* '(mobi|iphone|android)' then return 'mobile'; end if;
  return 'desktop';
end $$;

-- ── 4. Η εικόνα της χρήσης, χωρίς token ──────────────────────────────────
-- Σώμα του 20261001100000, `p_owner` στη θέση του `v_link.user_id`.
create or replace function private.accountant_statement(p_owner uuid, p_year integer)
returns json
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_props json; v_owner text;
  v_from date; v_to date;
begin
  v_from := make_date(p_year, 1, 1);
  v_to   := make_date(p_year + 1, 1, 1);

  -- Η ΚΛΕΙΔΑΡΙΑ ΤΟΥ ΒΑΘΜΟΥ 1 ΕΦΥΓΕ (20260925190000): ο δωρεάν «Ιδιοκτήτης»
  -- έχει το Ε2 και την πύλη. Η απόφαση μένει ίδια σε αυτή τη γραφή.

  select coalesce(nullif(trim(owner_name), ''), full_name) into v_owner from billing_profiles where user_id = p_owner;
  select json_agg(sub.row) into v_props from (
    select json_build_object(
      'name', p.name, 'atak', p.atak, 'address', p.address, 'prop_type', p.prop_type,
      'sqm', p.sqm,
      'ownership', p.ownership,
      -- ΤΟ ΕΝΟΙΚΙΟ ΤΗΣ ΧΡΗΣΗΣ, ΟΠΩΣ ΣΤΟ Ε2: όλες οι περίοδοι, ανεξάρτητα από την είσπραξη.
      'rent_due', coalesce((
        select sum(rp.amount) from rent_payments rp
        where rp.property_id = p.id and rp.user_id = p_owner and rp.period_year = p_year
      ), 0),
      -- ΟΣΑ ΟΝΤΩΣ ΕΙΣΠΡΑΧΘΗΚΑΝ από τις περιόδους της χρήσης.
      'rent_collected', coalesce((
        select sum(rp.amount) from rent_payments rp
        where rp.property_id = p.id and rp.user_id = p_owner and rp.period_year = p_year
          and rp.paid is true
      ), 0),
      -- ΜΗΝΕΣ, ΟΧΙ ΓΡΑΜΜΕΣ. Κάθε περίοδος απλώνεται στους μήνες που καλύπτει.
      'rent_months', (
        select count(distinct cov.m) from rent_payments rp
        left join tenants t on t.id = rp.tenant_id
        cross join lateral generate_series(0,
          case t.payment_frequency when 'quarterly' then 2 when 'bimonthly' then 1 else 0 end) k
        cross join lateral (
          select (make_date(rp.period_year, rp.period_month, 1) + make_interval(months => k))::date as m
        ) cov
        where rp.property_id = p.id and rp.user_id = p_owner
          and rp.period_year between p_year - 1 and p_year
          and rp.period_month between 1 and 12
          and cov.m >= v_from and cov.m < v_to
      ),
      -- Ο ΤΡΟΠΟΣ ΕΙΣΠΡΑΞΗΣ, ΣΕ ΠΛΗΘΗ. Ιδιο φίλτρο με το `rentCollectionMode`.
      'rent_paid_with_method', (
        select count(*) from rent_payments rp
        where rp.property_id = p.id and rp.user_id = p_owner and rp.period_year = p_year
          and rp.paid is true and coalesce(trim(rp.method), '') <> ''
      ),
      'rent_paid_cash', (
        select count(*) from rent_payments rp
        where rp.property_id = p.id and rp.user_id = p_owner and rp.period_year = p_year
          and rp.paid is true and trim(rp.method) = 'Μετρητά'
      ),
      -- Η ΠΡΟΘΕΣΗ ΤΗΣ ΜΙΣΘΩΣΗΣ, μόνο όταν δεν υπάρχει απόδειξη. Κενό χωρίς μισθωτή.
      'lease_via_bank', (
        select t.e_payment is not false from tenants t where t.id = public.current_tenant_of(p.id)
      ),
      -- Συμφραζόμενο, ΟΧΙ έσοδο: τι νοικιάζεται σήμερα.
      'rent_monthly', (
        select t.monthly_rent from tenants t where t.id = public.current_tenant_of(p.id)
      ),
      'expenses', coalesce((
        select json_agg(json_build_object('category', e.category, 'amount', e.amount, 'date', e.date))
        from expenses e
        where e.property_id = p.id and e.user_id = p_owner and extract(year from e.date) = p_year
      ), '[]'::json),
      -- ΚΑΘΕ ΔΙΑΜΟΝΗ ΜΕ ΝΥΧΤΑ ΜΕΣΑ ΣΤΗ ΧΡΗΣΗ. Χωρίς αναχώρηση, το έτος άφιξης.
      'stays', coalesce((
        select json_agg(json_build_object(
          'check_in', s.check_in, 'check_out', s.check_out, 'nights', s.nights,
          'total', s.total,
          'gross_guest_paid', s.gross_guest_paid,
          'climate_levy', s.climate_levy,
          'platform_fee', s.platform_fee,
          'amount_basis', s.amount_basis) order by s.check_in)
        from client_stays s
        where s.property_id = p.id and s.user_id = p_owner
          and (
            (s.check_in is not null and s.check_out is not null and s.check_out > s.check_in
              and s.check_in < v_to and s.check_out > v_from)
            or extract(year from coalesce(s.check_in, s.check_out)) = p_year
          )
      ), '[]'::json)
    ) as row
    from user_properties p where p.user_id = p_owner order by p.name
  ) sub;
  return json_build_object('owner', v_owner, 'year', p_year, 'properties', coalesce(v_props, '[]'::json));
end; $function$;

-- ── 5. Ο σύνδεσμος: όριο, καταγραφή, εικόνα ──────────────────────────────
create or replace function public.get_accountant_data(p_token text, p_year integer)
returns json
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_link record;
  v_lim  jsonb    := private.accountant_link_limits();
  v_win  interval := make_interval(mins => (v_lim ->> 'window_minutes')::int);
begin
  select al.id, al.user_id into v_link from accountant_links al
   where al.token = p_token and al.active = true and (al.expires_at is null or al.expires_at > now());

  -- Ακυρος, ληγμένος ή ανακλημένος: μετρά στο κοινό όριο και δεν γράφεται
  -- ποτέ ως άνοιγμα. Πάνω από το όριο η άρνηση δεν γράφει τίποτα.
  if not found then
    perform pg_advisory_xact_lock(hashtext('acct_bad:*'));
    if not public.allow_public_submit('acct_bad', '*', (v_lim ->> 'bad_all')::int, v_win) then
      return json_build_object('rate_limited', true, 'scope', 'bad');
    end if;
    return null;
  end if;

  perform pg_advisory_xact_lock(hashtext('acct:' || v_link.id::text));
  if not public.allow_public_submit('acct', v_link.id::text, (v_lim ->> 'per_link')::int, v_win) then
    return json_build_object('rate_limited', true, 'scope', 'link');
  end if;

  -- Η ΚΛΕΙΔΑΡΙΑ ΤΟΥ ΒΑΘΜΟΥ 1 ΕΦΥΓΕ (20260925190000): ο δωρεάν «Ιδιοκτήτης»
  -- έχει το Ε2 και την πύλη. Η απόφαση μένει ίδια σε αυτή τη γραφή.

  -- Το άνοιγμα, μία φορά ανά επίσκεψη, χρήση και είδος συσκευής. Ο ιδιοκτήτης που προεπισκοπεί
  -- τον δικό του σύνδεσμο δεν είναι επισκέπτης.
  if auth.uid() is distinct from v_link.user_id
     and not exists (select 1 from accountant_link_opens o
                      where o.link_id = v_link.id and o.tax_year is not distinct from p_year::smallint
                        and o.client_hint = private.accountant_client_hint()
                        and o.opened_at > now() - make_interval(mins => (v_lim ->> 'visit_minutes')::int)) then
    insert into accountant_link_opens (link_id, owner_id, tax_year, client_hint)
      values (v_link.id, v_link.user_id, p_year::smallint, private.accountant_client_hint());
  end if;

  return private.accountant_statement(v_link.user_id, p_year);
end;
$$;

grant execute on function public.get_accountant_data(text, integer) to anon, authenticated, service_role;
revoke execute on function public.get_accountant_data(text, integer) from public;

comment on function public.get_accountant_data(text, integer) is
  'Η εικόνα της χρήσης για τον λογιστή. Επιστρέφει null αν ο σύνδεσμος δεν '
  'είναι ενεργός και {"rate_limited": true, "scope": "link"|"bad"} πάνω από το όριο ρυθμού '
  '(private.accountant_link_limits). Κάθε επιτυχημένο άνοιγμα γράφεται στο '
  'accountant_link_opens χωρίς διεύθυνση IP. Τα πεδία της εικόνας: '
  'private.accountant_statement.';

-- ── 6. Το μέλος γραφείου διαβάζει την εικόνα χωρίς τον σύνδεσμο ──────────
-- Ιδια με το 20261104150000, με την τελευταία γραμμή να διαβάζει την εικόνα
-- κατευθείαν: το άνοιγμα του μέλους γράφεται στο `firm_access_log`
-- (`firm_open_client`) και δεν μετρά στο όριο του ανώνυμου συνδέσμου.
create or replace function public.firm_client_data(p_owner uuid, p_year integer)
returns json
language plpgsql security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_token text;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null or p_owner is null or not private.firm_reads_owner(v_me, p_owner) then return null; end if;
  select al.token into v_token from accountant_links al
   where al.user_id = p_owner and al.active and (al.expires_at is null or al.expires_at > now())
   limit 1;
  if v_token is null then return null; end if;
  return private.accountant_statement(p_owner, p_year);
end $$;

-- ── 7. Η διατήρηση ───────────────────────────────────────────────────────
create or replace function private.accountant_link_opens_prune()
returns int
language plpgsql security definer
set search_path = 'public', 'pg_temp'
as $$
declare v_n int;
begin
  delete from public.accountant_link_opens
   where opened_at < now() - make_interval(months => private.firm_access_log_months());
  get diagnostics v_n = row_count;
  return v_n;
end $$;

do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron δεν είναι ενεργό: το καθάρισμα των ανοιγμάτων του συνδέσμου δεν προγραμματίζεται';
    return;
  end if;
  -- accountant-link-opens-prune: κάθε μέρα 03:53 UTC, μακριά από το :00 και
  -- από τα άλλα καθαρίσματα (02:29, 03:17, 03:41, 04:41, :17 κάθε ώρας).
  if exists (select 1 from cron.job where jobname = 'accountant-link-opens-prune') then
    perform cron.unschedule('accountant-link-opens-prune');
  end if;
  perform cron.schedule('accountant-link-opens-prune', '53 3 * * *', 'select private.accountant_link_opens_prune()');
end $$;

-- ── 8. Κανείς από το API δεν καλεί τους βοηθούς ──────────────────────────
do $$
declare f text;
begin
  foreach f in array array[
    'private.accountant_link_limits()', 'private.accountant_client_hint()', 'private.accountant_links_token_since()',
    'private.accountant_statement(uuid, integer)', 'private.accountant_link_opens_prune()'
  ] loop
    execute format('alter function %s owner to postgres', f);
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
