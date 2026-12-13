-- ═══════════════════════════════════════════════════════════════════════════
--  ΤΟ ΑΝΟΙΓΜΑ ΤΟΥ ΣΥΝΔΕΣΜΟΥ ΛΟΓΙΣΤΗ ΚΑΤΑΓΡΑΦΕΤΑΙ ΚΑΙ ΕΧΕΙ ΟΡΙΟ (20261211100000)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα. Ο ανώνυμος καλεί τη `get_accountant_data`
--  ως `anon`, όπως ο περιηγητής του λογιστή:
--   (α) το επιτυχημένο άνοιγμα γράφεται: σύνδεσμος, ιδιοκτήτης, ώρα, χρήση και
--       το είδος της συσκευής, χωρίς καμία στήλη διεύθυνσης·
--   (β) ο ιδιοκτήτης διαβάζει τα δικά του ανοίγματα, άλλος χρήστης κανένα, ο
--       ανώνυμος κανένα· κανείς από το API δεν γράφει ή σβήνει γραμμή·
--   (γ) πάνω από το όριο ο σύνδεσμος απαντά `rate_limited` χωρίς δεδομένα·
--       το ίδιο κι ο άκυρος σύνδεσμος, με το δικό του όριο·
--   (δ) ο ανακλημένος σύνδεσμος δεν γράφεται ως άνοιγμα·
--  και: η προεπισκόπηση του ιδιοκτήτη δεν μετρά ως άνοιγμα, το μέλος γραφείου
--  δεν περνά από εδώ (γράφεται στο `firm_access_log`) και το καθάρισμα κρατά
--  όσο το ιστορικό του γραφείου.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
-- Τα προηγούμενα probes κάλεσαν κι αυτά τη συνάρτηση· το όριο μετρά από μηδέν.
delete from public.portal_pin_attempts where token like 'acct%';
do $probe$
declare
  a uuid := 'f6000000-0000-4000-8000-00000000000a';
  b uuid := 'f6000000-0000-4000-8000-00000000000b';
  pa uuid := 'f6000000-0000-4000-8000-0000000000fa';
begin
  insert into auth.users(id, email) values (a, 'a@link-log.test'), (b, 'b@link-log.test');
  insert into public.user_properties(id, user_id, name) values (pa, a, 'Του Α');
  insert into public.accountant_links(user_id, token, active) values (a, 'link-log-probe-a', true);
  insert into public.accountant_links(user_id, token, active) values (b, 'link-log-probe-b', true);
  -- Το σχήμα: καμία στήλη που κρατά διεύθυνση ή ολόκληρο τον περιηγητή.
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'accountant_link_opens'
                and column_name ~* '(ip|addr|agent|forwarded|header)') then
    raise exception 'ΓΚΠΔ: το ιστορικό ανοίγματος κρατά στήλη που ταυτοποιεί τον επισκέπτη';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.accountant_link_opens'::regclass) then
    raise exception 'ΔΙΑΡΡΟΗ: ο πίνακας ανοιγμάτων χωρίς RLS';
  end if;
  raise notice 'probe: ο πίνακας ανοιγμάτων έχει RLS και καμία στήλη διεύθυνσης';
end $probe$;

-- ── (α) Ο λογιστής ανοίγει τον σύνδεσμο, χωρίς λογαριασμό, από κινητό ───────
set local role anon;
select set_config('probe.uid', '', true);
select set_config('request.headers', '{"user-agent":"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148","x-forwarded-for":"203.0.113.7"}', true);
do $probe$
declare res json;
begin
  res := public.get_accountant_data('link-log-probe-a', 2025);
  if res is null or res -> 'properties' is null then raise exception 'Ο ενεργός σύνδεσμος δεν διαβάζει: %', res; end if;
  -- Δεύτερη κλήση για την ίδια χρήση αμέσως μετά: ίδια επίσκεψη, μία γραμμή.
  res := public.get_accountant_data('link-log-probe-a', 2025);
  -- Αλλη χρήση: νέα γραμμή, ο λογιστής κοίταξε και το 2024.
  res := public.get_accountant_data('link-log-probe-a', 2024);
end $probe$;
-- Ιδια χρήση από υπολογιστή μέσα στα ίδια δέκα λεπτά: άλλη συσκευή, δική της γραμμή.
select set_config('request.headers', '{"user-agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}', true);
do $probe$
declare res json;
begin
  res := public.get_accountant_data('link-log-probe-a', 2025);
  res := public.get_accountant_data('link-log-probe-a', 2025);
end $probe$;
reset role;
do $probe$
declare n int; r record;
begin
  select count(*) into n from public.accountant_link_opens
   where owner_id = 'f6000000-0000-4000-8000-00000000000a';
  if n <> 3 then raise exception 'ΚΑΤΑΓΡΑΦΗ: % γραμμές αντί για 3 (μία ανά χρήση, συσκευή και επίσκεψη)', n; end if;
  if (select count(*) from public.accountant_link_opens
       where owner_id = 'f6000000-0000-4000-8000-00000000000a' and tax_year = 2025 and client_hint = 'desktop') <> 1 then
    raise exception 'ΚΑΤΑΓΡΑΦΗ: η δεύτερη συσκευή στην ίδια επίσκεψη δεν πήρε δική της γραμμή';
  end if;
  select o.* into r from public.accountant_link_opens o
   where o.owner_id = 'f6000000-0000-4000-8000-00000000000a' and o.tax_year = 2025 and o.client_hint = 'mobile';
  if r.link_id is distinct from (select id from public.accountant_links where user_id = 'f6000000-0000-4000-8000-00000000000a') then
    raise exception 'ΚΑΤΑΓΡΑΦΗ: το άνοιγμα δεν δείχνει τον σύνδεσμο';
  end if;
  if r.client_hint <> 'mobile' then raise exception 'ΚΑΤΑΓΡΑΦΗ: συσκευή «%» αντί για mobile', r.client_hint; end if;
  if r.opened_at is null or r.opened_at < now() - interval '1 minute' then raise exception 'ΚΑΤΑΓΡΑΦΗ: χωρίς ώρα'; end if;
  if row_to_json(r)::text ~ '203\.0\.113' then raise exception 'ΓΚΠΔ: η διεύθυνση IP γράφτηκε'; end if;
  raise notice 'probe: (α) το άνοιγμα γράφεται με σύνδεσμο, ώρα, χρήση και συσκευή, χωρίς IP· άλλη συσκευή, άλλη γραμμή';
end $probe$;

-- ── Η προεπισκόπηση του ιδιοκτήτη δεν είναι άνοιγμα λογιστή ────────────────
set local role authenticated;
select set_config('probe.uid', 'f6000000-0000-4000-8000-00000000000a', true);
do $probe$
declare res json;
begin
  res := public.get_accountant_data('link-log-probe-a', 2023);
  if res is null then raise exception 'Ο ιδιοκτήτης δεν προεπισκοπεί τον σύνδεσμό του'; end if;
end $probe$;
reset role;
do $probe$
begin
  if exists (select 1 from public.accountant_link_opens where tax_year = 2023) then
    raise exception 'ΚΑΤΑΓΡΑΦΗ: η προεπισκόπηση του ιδιοκτήτη γράφτηκε ως άνοιγμα λογιστή';
  end if;
  raise notice 'probe: η προεπισκόπηση του ιδιοκτήτη δεν γράφεται';
end $probe$;

-- ── (β) Ποιος διαβάζει το ιστορικό ─────────────────────────────────────────
set local role authenticated;
select set_config('probe.uid', 'f6000000-0000-4000-8000-00000000000a', true);
do $probe$
declare n int;
begin
  select count(*) into n from public.accountant_link_opens;
  if n <> 3 then raise exception 'Ο ιδιοκτήτης βλέπει % ανοίγματα του συνδέσμου του αντί για 3', n; end if;
  -- Το token_since το γράφει μόνο η σκανδάλη: ο ιδιοκτήτης δεν το μετακινεί.
  update public.accountant_links set token_since = '2000-01-01' where user_id = 'f6000000-0000-4000-8000-00000000000a';
  if (select token_since from public.accountant_links where user_id = 'f6000000-0000-4000-8000-00000000000a') < now() - interval '1 day' then
    raise exception 'ΠΑΡΑΒΙΑΣΗ: ο πελάτης άλλαξε το token_since';
  end if;
  -- Ούτε ο ιδιοκτήτης αλλοιώνει το ιστορικό.
  begin
    insert into public.accountant_link_opens(link_id, owner_id) select id, user_id from public.accountant_links where user_id = 'f6000000-0000-4000-8000-00000000000a';
    raise exception 'ΠΑΡΑΒΙΑΣΗ: ο ιδιοκτήτης έγραψε δικό του άνοιγμα';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.accountant_link_opens;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'ΠΑΡΑΒΙΑΣΗ: ο ιδιοκτήτης έσβησε % ανοίγματα', n; end if;
  exception when insufficient_privilege then null;
  end;
end $probe$;
select set_config('probe.uid', 'f6000000-0000-4000-8000-00000000000b', true);
do $probe$
declare n int;
begin
  select count(*) into n from public.accountant_link_opens;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Β βλέπει % ανοίγματα του συνδέσμου του Α', n; end if;
  begin
    update public.accountant_link_opens set client_hint = 'desktop';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'ΠΑΡΑΒΙΑΣΗ: ο Β άλλαξε % ανοίγματα του Α', n; end if;
  exception when insufficient_privilege then null;
  end;
end $probe$;
set local role anon;
select set_config('probe.uid', '', true);
do $probe$
declare n int;
begin
  begin
    select count(*) into n from public.accountant_link_opens;
    if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ανώνυμος βλέπει % ανοίγματα', n; end if;
  exception when insufficient_privilege then null;
  end;
end $probe$;
reset role;
do $probe$ begin raise notice 'probe: (β) το ιστορικό το βλέπει μόνο ο ιδιοκτήτης και δεν το γράφει κανείς από το API'; end $probe$;

-- ── (γ) Πάνω από το όριο ───────────────────────────────────────────────────
-- Ο σύνδεσμος του Β: ίδιο όριο για όλους, μετρημένο ανά σύνδεσμο.
set local role anon;
select set_config('probe.uid', '', true);
select set_config('request.headers', '{"user-agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}', true);
do $probe$
declare res json; i int; lim int;
begin
  -- Οι δύο κλήσεις του Α μέτρησαν μόνο για τον Α.
  lim := 30;
  for i in 1..lim loop
    res := public.get_accountant_data('link-log-probe-b', 2025);
    if res is null or (res ->> 'rate_limited') is not null then
      raise exception 'ΟΡΙΟ: η κλήση % από % κόπηκε νωρίς: %', i, lim, res;
    end if;
  end loop;
  res := public.get_accountant_data('link-log-probe-b', 2025);
  if (res ->> 'rate_limited') is distinct from 'true' then raise exception 'ΟΡΙΟ: η κλήση % πέρασε: %', lim + 1, left(res::text, 120); end if;
  if (res ->> 'scope') is distinct from 'link' then raise exception 'ΟΡΙΟ: το όριο του συνδέσμου χωρίς scope link: %', res; end if;
  if res -> 'properties' is not null or res -> 'owner' is not null then raise exception 'ΔΙΑΡΡΟΗ: η άρνηση ορίου έφερε δεδομένα'; end if;
  -- Ο σύνδεσμος του Α δεν επηρεάζεται από τον Β.
  res := public.get_accountant_data('link-log-probe-a', 2025);
  if res is null or res -> 'properties' is null then raise exception 'ΟΡΙΟ: ο Β κλείδωσε και τον Α'; end if;
end $probe$;
reset role;
do $probe$
declare lim jsonb := private.accountant_link_limits();
begin
  if (lim ->> 'per_link')::int <> 30 then raise exception 'ΟΡΙΟ: το probe μετρά 30, η βάση λέει %', lim ->> 'per_link'; end if;
  raise notice 'probe: (γ) πάνω από % κλήσεις σε % λεπτά ο σύνδεσμος απαντά rate_limited χωρίς δεδομένα',
    lim ->> 'per_link', lim ->> 'window_minutes';
end $probe$;

-- Ο άκυρος σύνδεσμος: κάθε προσπάθεια μετρά στο κοινό όριο των άκυρων.
set local role anon;
do $probe$
declare res json; i int; lim int := 300;
begin
  for i in 1..lim loop
    res := public.get_accountant_data('link-log-probe-ανύπαρκτο-' || i, 2025);
    if res is not null then raise exception 'ΟΡΙΟ: άκυρος σύνδεσμος % απάντησε %', i, res; end if;
  end loop;
  res := public.get_accountant_data('link-log-probe-ανύπαρκτο-x', 2025);
  if (res ->> 'rate_limited') is distinct from 'true' then raise exception 'ΟΡΙΟ: οι άκυροι σύνδεσμοι δεν έχουν όριο: %', res; end if;
  -- Το κοινό όριο δεν ξέρει αν ο σύνδεσμος ισχύει: η σελίδα δεν πρέπει να το βεβαιώσει.
  if (res ->> 'scope') is distinct from 'bad' then raise exception 'ΟΡΙΟ: το κοινό όριο χωρίς scope bad: %', res; end if;
  -- Ο ενεργός σύνδεσμος του Α ανοίγει κανονικά: οι άκυροι δεν κλειδώνουν κανέναν.
  res := public.get_accountant_data('link-log-probe-a', 2025);
  if res is null or res -> 'properties' is null then raise exception 'ΟΡΙΟ: οι άκυροι σύνδεσμοι κλείδωσαν ενεργό σύνδεσμο'; end if;
end $probe$;
reset role;
do $probe$
declare n int;
begin
  if (private.accountant_link_limits() ->> 'bad_all')::int <> 300 then raise exception 'ΟΡΙΟ: το probe μετρά 300 άκυρους'; end if;
  -- Πάνω από το όριο η άρνηση δεν γράφει: ο πίνακας δεν φουσκώνει από επίθεση.
  select count(*) into n from public.portal_pin_attempts where token = 'acct_bad:*';
  if n <> 300 then raise exception 'ΟΡΙΟ: % προσπάθειες άκυρων γράφτηκαν αντί για 300', n; end if;
  -- Το token δεν αντιγράφεται στον πίνακα προσπαθειών.
  if exists (select 1 from public.portal_pin_attempts where token like '%link-log-probe%') then
    raise exception 'ΔΙΑΡΡΟΗ: το token του συνδέσμου γράφτηκε στις προσπάθειες';
  end if;
  raise notice 'probe: (γ) οι άκυροι σύνδεσμοι έχουν δικό τους όριο και πάνω από αυτό δεν γράφουν';
end $probe$;

-- ── (δ) Ο ανακλημένος σύνδεσμος δεν γράφεται ως άνοιγμα ───────────────────
-- Ο Α ανακαλεί όπως η εφαρμογή (lib/data/accountantLink.ts revoke): ανενεργός
-- με νέο token. Δοκιμάζονται το παλιό token κι έπειτα το νέο όσο είναι ανενεργό.
delete from public.portal_pin_attempts where token = 'acct_bad:*';
-- Το token_since πάει πρώτα πίσω (χωρίς τη σκανδάλη), ώστε να φανεί ότι η αλλαγή token το φέρνει στο τώρα.
alter table public.accountant_links disable trigger accountant_links_token_since;
update public.accountant_links set token_since = now() - interval '30 days' where user_id = 'f6000000-0000-4000-8000-00000000000a';
alter table public.accountant_links enable trigger accountant_links_token_since;
update public.accountant_links set active = false, token = 'link-log-probe-a-νέο'
 where user_id = 'f6000000-0000-4000-8000-00000000000a';
set local role anon;
do $probe$
declare res json;
begin
  res := public.get_accountant_data('link-log-probe-a', 2022);
  if res is not null then raise exception 'ΔΙΑΡΡΟΗ: το παλιό token διαβάζει μετά την ανάκληση: %', left(res::text, 120); end if;
  res := public.get_accountant_data('link-log-probe-a-νέο', 2022);
  if res is not null then raise exception 'ΔΙΑΡΡΟΗ: ανενεργός σύνδεσμος διαβάζει: %', left(res::text, 120); end if;
end $probe$;
reset role;
do $probe$
declare n int;
begin
  if (select token_since from public.accountant_links where user_id = 'f6000000-0000-4000-8000-00000000000a') < now() - interval '1 minute' then
    raise exception 'ΚΑΤΑΓΡΑΦΗ: η αλλαγή token δεν μετακίνησε το token_since';
  end if;
  if exists (select 1 from public.accountant_link_opens where tax_year = 2022) then
    raise exception 'ΚΑΤΑΓΡΑΦΗ: ο ανακλημένος σύνδεσμος γράφτηκε ως άνοιγμα';
  end if;
  select count(*) into n from public.portal_pin_attempts where token = 'acct_bad:*';
  if n <> 2 then raise exception 'ΟΡΙΟ: οι κλήσεις του ανακλημένου δεν μέτρησαν ως άκυρες (% αντί για 2)', n; end if;
  raise notice 'probe: (δ) ο ανακλημένος σύνδεσμος δεν γράφεται ως άνοιγμα και μετρά στους άκυρους';
end $probe$;

-- ── Το μέλος γραφείου δεν περνά από το όριο ούτε από το ιστορικό ──────────
-- Η `firm_client_data` διαβάζει την ίδια εικόνα από το `private.accountant_statement`.
do $probe$
begin
  if position('get_accountant_data' in pg_get_functiondef('public.firm_client_data(uuid,integer)'::regprocedure)) > 0 then
    raise exception 'ΚΑΤΑΓΡΑΦΗ: το μέλος γραφείου θα γραφόταν ως ανώνυμο άνοιγμα συνδέσμου';
  end if;
  if has_function_privilege('anon', 'private.accountant_statement(uuid,integer)', 'execute')
     or has_function_privilege('authenticated', 'private.accountant_statement(uuid,integer)', 'execute') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: η εικόνα του ιδιοκτήτη καλείται χωρίς token';
  end if;
  raise notice 'probe: το μέλος γραφείου διαβάζει χωρίς να μετρά ως άνοιγμα συνδέσμου· η εικόνα δεν καλείται απευθείας';
end $probe$;

-- ── Η διατήρηση ────────────────────────────────────────────────────────────
do $probe$
declare n int; l uuid;
begin
  select id into l from public.accountant_links where user_id = 'f6000000-0000-4000-8000-00000000000b';
  insert into public.accountant_link_opens(link_id, owner_id, opened_at, client_hint) values
    (l, 'f6000000-0000-4000-8000-00000000000b', now() - make_interval(months => private.firm_access_log_months()) - interval '1 day', 'desktop'),
    (l, 'f6000000-0000-4000-8000-00000000000b', now() - make_interval(months => private.firm_access_log_months()) + interval '1 day', 'desktop');
  perform private.accountant_link_opens_prune();
  select count(*) into n from public.accountant_link_opens
   where owner_id = 'f6000000-0000-4000-8000-00000000000b' and opened_at < now() - interval '1 month';
  if n <> 1 then raise exception 'ΔΙΑΤΗΡΗΣΗ: το καθάρισμα κράτησε % παλιά ανοίγματα αντί για 1', n; end if;
  raise notice 'probe: τα ανοίγματα κρατιούνται % μήνες, όσο το ιστορικό του γραφείου', private.firm_access_log_months();
end $probe$;
rollback;
