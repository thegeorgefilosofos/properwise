-- ═══════════════════════════════════════════════════════════════════════════
--  myDATA ΑΠΟ ΤΟΝ ΙΔΙΟ ΤΟΝ ΙΔΙΟΚΤΗΤΗ (20261207100000)
-- ─────────────────────────────────────────────────────────────────────────
--  Ο Σ συνδέει το δικό του myDATA. Ο Τ είναι ξένος. Ρωτά το ίδιο το Postgres:
--    · σύνδεση μόνο με το κείμενο που ξέρει η βάση, με τικ υγείας, πακέτο, ΑΦΜ
--    · ο Τ δεν βλέπει ούτε την άδεια ούτε τα παραστατικά του Σ (RLS)
--    · η αρχή της άντλησης μόνο από τον ρόλο υπηρεσίας· μία τη φορά
--    · η σάρωση των νεκρών δεν ανακαλεί άδεια του ίδιου (δεν έχει λογιστή)·
--      αλλαγή ΑΦΜ ανακαλεί
--    · «Αποσύνδεση» με ένα πάτημα σβήνει όσα δεν καταχωρήθηκαν
--    · κανένα κλειδί δεν περνά από τη βάση (καμία στήλη, κανένα όρισμα)
--  Μετά το rls-probe (ορίζει το `auth.uid()` από το `probe.uid`), σε
--  συναλλαγή που αναιρείται. Κάθε αποτυχία σηκώνει exception.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
select set_config('request.jwt.claims', '{"aal":"aal1"}', true);

do $probe$ begin
  insert into auth.users(id, email) values
    ('5e000000-0000-4000-8000-0000000000a1', 's@mydata-self.test'),
    ('5e000000-0000-4000-8000-0000000000b2', 't@mydata-self.test');
  insert into public.billing_profiles(user_id, afm, owner_name, plan) values
    ('5e000000-0000-4000-8000-0000000000a1', '099000013', 'Ιδιοκτήτης Σ', 'owner'),
    ('5e000000-0000-4000-8000-0000000000b2', '801000012', 'Ξένος Τ', 'owner')
  on conflict (user_id) do update set afm = excluded.afm, owner_name = excluded.owner_name, plan = excluded.plan;
end $probe$;

-- ── 1. Η ΣΥΝΔΕΣΗ ─────────────────────────────────────────────────────────
select set_config('probe.uid', '5e000000-0000-4000-8000-0000000000a1', true);
set local role authenticated;
do $probe$
declare
  y int := extract(year from (now() at time zone 'Europe/Athens'))::int;
  h text := '1f2c1fad2cc49a29e7d869b6a49fef389f83a20b98c54eed5f34cdecbe47cc7f';
  r json;
begin
  r := public.mydata_self_connect(y, '2026-12-07.3', repeat('0', 64), true);
  if r->>'reason' is distinct from 'text_outdated' then raise exception 'ΓΚΠΔ: σύνδεση με κείμενο που η βάση δεν ξέρει: %', r; end if;
  r := public.mydata_self_connect(y, '2026-12-07.3', h, false);
  if r->>'reason' is distinct from 'health_unchecked' then raise exception 'ΓΚΠΔ: σύνδεση χωρίς τικ υγείας: %', r; end if;
  r := public.mydata_self_connect(y - 5, '2026-12-07.3', h, true);
  if r->>'reason' is distinct from 'bad_period' then raise exception 'ΠΕΡΙΟΔΟΣ: δέχτηκε έτος %: %', y - 5, r; end if;
  r := public.mydata_self_connect(y - 1, '2026-12-07.3', h, true);
  if not (r->>'ok')::boolean then raise exception 'ΣΥΝΔΕΣΗ: απέτυχε: %', r; end if;
  r := public.mydata_self_connect(y - 1, '2026-12-07.3', h, true);
  if not (r->>'existing')::boolean then raise exception 'ΣΥΝΔΕΣΗ: δεύτερη άδεια αντί για την ίδια: %', r; end if;
  r := public.mydata_my_consent();
  if not (r->>'self')::boolean then raise exception 'ΣΥΝΔΕΣΗ: η άδεια δεν λέει «του ίδιου»: %', r; end if;
  begin
    perform public.mydata_self_begin('5e000000-0000-4000-8000-0000000000a1');
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο χρήστης ξεκινά μόνος του άντληση';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: σύνδεση του ίδιου μόνο με κείμενο, τικ υγείας και περίοδο· η αρχή της άντλησης κλειστή στον χρήστη';
end $probe$;
reset role;

-- Ο Τ, χωρίς ΑΦΜ στη θέση του Σ, δεν παίρνει το ΑΦΜ του Σ.
update public.billing_profiles set afm = '099000013' where user_id = '5e000000-0000-4000-8000-0000000000b2';
select set_config('probe.uid', '5e000000-0000-4000-8000-0000000000b2', true);
set local role authenticated;
do $probe$ declare r json; begin
  r := public.mydata_self_connect(extract(year from (now() at time zone 'Europe/Athens'))::int, '2026-12-07.3',
         '1f2c1fad2cc49a29e7d869b6a49fef389f83a20b98c54eed5f34cdecbe47cc7f', true);
  if r->>'reason' is distinct from 'afm_taken' then raise exception 'ΠΑΡΑΒΙΑΣΗ: δεύτερη άδεια για το ίδιο ΑΦΜ: %', r; end if;
  raise notice 'probe: ένα ΑΦΜ, μία άδεια· ισχύει και για τη σύνδεση του ίδιου';
end $probe$;
reset role;
update public.billing_profiles set afm = '801000012' where user_id = '5e000000-0000-4000-8000-0000000000b2';

-- ── 2. Η ΑΝΤΛΗΣΗ, ΑΠΟ ΤΟΝ ΡΟΛΟ ΥΠΗΡΕΣΙΑΣ ───────────────────────────────────
do $probe$
declare
  s uuid := '5e000000-0000-4000-8000-0000000000a1';
  r json; l uuid; c uuid; n int;
begin
  r := public.mydata_self_begin('5e000000-0000-4000-8000-0000000000b2');
  if r->>'reason' is distinct from 'no_consent' then raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: άντληση χωρίς άδεια: %', r; end if;
  r := public.mydata_self_begin(s);
  if not (r->>'ok')::boolean then raise exception 'ΑΝΤΛΗΣΗ: δεν ξεκίνησε: %', r; end if;
  l := (r->>'lease')::uuid;
  r := public.mydata_self_begin(s);
  if r->>'reason' is distinct from 'busy' then raise exception 'ΑΝΤΛΗΣΗ: δεύτερη ταυτόχρονη: %', r; end if;
  select count(*), min(consent_id::text)::uuid into n, c from public.mydata_sync_targets(s, l, 'manual', null);
  if n <> 1 then raise exception 'ΑΝΤΛΗΣΗ: % στόχοι αντί για έναν', n; end if;
  r := public.mydata_ingest(l, c, jsonb_build_array(jsonb_build_object(
         'mark', '400001000000101', 'recipient_afm', '099000013', 'counterpart_afm', '090000045', 'counterpart_name', null,
         'doc_type', '2.1', 'series', 'Θ', 'aa', '0101', 'issue_date', '2026-03-01', 'title', 'Τιμολόγιο Παροχής Υπηρεσιών Θ 0101',
         'net_cents', 5000, 'vat_cents', 1200, 'gross_cents', 6200, 'is_credit', false, 'cancelled', false,
         'cancellation_mark', null, 'tier', 'review', 'category', null, 'category_label', null, 'expense_group', null,
         'reasons', '[]'::jsonb, 'correlated_mark', null),
         jsonb_build_object(
         'mark', '400001000000102', 'recipient_afm', '801000012', 'counterpart_afm', '090000045', 'counterpart_name', null,
         'doc_type', '2.1', 'series', 'Θ', 'aa', '0102', 'issue_date', '2026-03-02', 'title', 'Τιμολόγιο Παροχής Υπηρεσιών Θ 0102',
         'net_cents', 5000, 'vat_cents', 1200, 'gross_cents', 6200, 'is_credit', false, 'cancelled', false,
         'cancellation_mark', null, 'tier', 'review', 'category', null, 'category_label', null, 'expense_group', null,
         'reasons', '[]'::jsonb, 'correlated_mark', null)),
         '[]'::jsonb, '[]'::jsonb, 2, 400001000000102, null, true, 0);
  if not (r->>'ok')::boolean then raise exception 'ΑΝΤΛΗΣΗ: η σελίδα δεν γράφτηκε: %', r; end if;
  select count(*) into n from public.mydata_docs where client_id = s;
  if n <> 1 then raise exception 'ΠΑΡΑΒΙΑΣΗ: γράφτηκαν % παραστατικά (άλλο ΑΦΜ λήπτη δεν γράφεται)', n; end if;
  perform public.mydata_client_done(l, c, null, 1, false);
  perform public.mydata_sync_end(s, l, null, 1, false);
  r := public.mydata_self_begin(s);
  if r->>'reason' is distinct from 'too_soon' then raise exception 'ΑΝΤΛΗΣΗ: «Φέρε» ξανά μέσα σε 5 λεπτά: %', r; end if;
  if (select count(*) from public.mydata_access_log where client_id = s and action = 'self_fetch') <> 1 then
    raise exception 'ΑΡΧΕΙΟ: η άντληση του ίδιου δεν γράφτηκε';
  end if;
  raise notice 'probe: άντληση του ίδιου από τον ρόλο υπηρεσίας, μία τη φορά, μόνο με λήπτη το ΑΦΜ του';
end $probe$;

-- Καμία στήλη ΚΕΙΜΕΝΟΥ που μπορεί να κρατά κλειδί σε πίνακα του myDATA. Το
-- κλειδί ζει μόνο στο Vault (Ε2β, 20261207130000)· εδώ μόνο αναφορές (uuid) και
-- σημαίες.
do $probe$ begin
  if exists (select 1 from information_schema.columns
              where table_schema in ('public', 'private') and table_name like 'mydata%'
                and column_name ~ '(^|_)(key|secret|subscription|password)($|_)'
                and data_type in ('text', 'character varying', 'bytea', 'json', 'jsonb')) then
    raise exception 'ΚΛΕΙΔΙ: στήλη για κλειδί σε πίνακα myDATA';
  end if;
  raise notice 'probe: κανένα κλειδί σε απλή στήλη';
end $probe$;

-- ── 3. ΚΑΝΕΙΣ ΔΕΝ ΒΛΕΠΕΙ ΤΑ ΤΟΥ ΑΛΛΟΥ ───────────────────────────────────────
select set_config('probe.uid', '5e000000-0000-4000-8000-0000000000b2', true);
set local role authenticated;
do $probe$ begin
  if exists (select 1 from public.mydata_consents where client_id = '5e000000-0000-4000-8000-0000000000a1') then
    raise exception 'ΔΙΑΡΡΟΗ: ο Τ βλέπει την άδεια του Σ';
  end if;
  if exists (select 1 from public.mydata_docs where client_id = '5e000000-0000-4000-8000-0000000000a1') then
    raise exception 'ΔΙΑΡΡΟΗ: ο Τ βλέπει παραστατικά του Σ';
  end if;
  if (public.mydata_self_disconnect()->>'deleted')::int <> 0 then raise exception 'ΠΑΡΑΒΙΑΣΗ: ο Τ αποσύνδεσε τον Σ'; end if;
  raise notice 'probe: ο ξένος δεν βλέπει ούτε κόβει τίποτα του ιδιοκτήτη';
end $probe$;
reset role;
select set_config('probe.uid', '5e000000-0000-4000-8000-0000000000a1', true);
set local role authenticated;
do $probe$ begin
  if (select count(*) from public.mydata_docs where status = 'pending') <> 1 then
    raise exception 'ΑΠΩΛΕΙΑ: ο Σ δεν βλέπει το παραστατικό του';
  end if;
  raise notice 'probe: ο ιδιοκτήτης βλέπει τα δικά του στα Εισερχόμενα';
end $probe$;
reset role;

-- ── 4. ΣΑΡΩΣΗ, ΑΛΛΑΓΗ ΑΦΜ, ΑΠΟΣΥΝΔΕΣΗ ────────────────────────────────────────
do $probe$ begin
  perform private.mydata_revoke_dead('5e000000-0000-4000-8000-0000000000a1', null);
  if not exists (select 1 from public.mydata_consents where client_id = '5e000000-0000-4000-8000-0000000000a1' and revoked_at is null) then
    raise exception 'ΑΠΩΛΕΙΑ: η σάρωση ανακάλεσε άδεια του ίδιου (δεν έχει λογιστή)';
  end if;
  raise notice 'probe: η σάρωση δεν ανακαλεί άδεια του ίδιου';
end $probe$;

select set_config('probe.uid', '5e000000-0000-4000-8000-0000000000a1', true);
set local role authenticated;
do $probe$ declare r json; begin
  r := public.mydata_self_disconnect();
  if not (r->>'ok')::boolean or (r->>'deleted')::int < 1 then raise exception 'ΑΠΟΣΥΝΔΕΣΗ: %', r; end if;
  if public.mydata_my_consent() is not null then raise exception 'ΑΠΟΣΥΝΔΕΣΗ: η άδεια ισχύει ακόμη'; end if;
  if exists (select 1 from public.mydata_docs where status = 'pending') then raise exception 'ΓΚΠΔ: έμειναν εκκρεμή μετά την αποσύνδεση'; end if;
  raise notice 'probe: «Αποσύνδεση» με ένα πάτημα σβήνει όσα δεν καταχωρήθηκαν';
end $probe$;
reset role;

-- Αλλαγή ΑΦΜ: νέα σύνδεση και μετά αλλαγή στο προφίλ χρέωσης ανακαλεί.
select set_config('probe.uid', '5e000000-0000-4000-8000-0000000000a1', true);
set local role authenticated;
do $probe$ declare r json; begin
  r := public.mydata_self_connect(extract(year from (now() at time zone 'Europe/Athens'))::int, '2026-12-07.3',
         '1f2c1fad2cc49a29e7d869b6a49fef389f83a20b98c54eed5f34cdecbe47cc7f', true);
  if not (r->>'ok')::boolean then raise exception 'ΣΥΝΔΕΣΗ ξανά: %', r; end if;
end $probe$;
reset role;
do $probe$ begin
  update public.billing_profiles set afm = '801000024' where user_id = '5e000000-0000-4000-8000-0000000000a1';
  perform private.mydata_revoke_dead('5e000000-0000-4000-8000-0000000000a1', null);
  if exists (select 1 from public.mydata_consents where client_id = '5e000000-0000-4000-8000-0000000000a1' and revoked_at is null) then
    raise exception 'ΠΑΡΑΒΙΑΣΗ: η άδεια του ίδιου μένει μετά από αλλαγή ΑΦΜ';
  end if;
  raise notice 'probe: αλλαγή ΑΦΜ ανακαλεί και την άδεια του ίδιου';
end $probe$;

-- ── 5. ΤΟ ΚΛΕΙΔΙ ΣΤΟ VAULT (20261207130000, Ε2β) ─────────────────────────────
select set_config('probe.uid', '5e000000-0000-4000-8000-0000000000a1', true);
set local role authenticated;
do $probe$ begin
  begin
    perform public.mydata_key_put('5e000000-0000-4000-8000-0000000000a1', 'user-s', 'abcdefghijklmnop1234');
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο χρήστης γράφει κλειδί χωρίς τη συνάρτηση άκρου';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.mydata_key_get('5e000000-0000-4000-8000-0000000000a1');
    raise exception 'ΚΛΕΙΔΙ: ο χρήστης διαβάζει το κλειδί';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from private.mydata_keys;
    raise exception 'ΚΛΕΙΔΙ: ο χρήστης βλέπει τον πίνακα των κλειδιών';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: κανείς χρήστης δεν γράφει ή διαβάζει κλειδί';
end $probe$;
reset role;

do $probe$
declare
  s uuid := '5e000000-0000-4000-8000-0000000000a1';
  r json; k text; v uuid;
begin
  r := public.mydata_key_put(s, 'user-s', 'short');
  if r->>'reason' is distinct from 'bad_key_shape' then raise exception 'ΚΛΕΙΔΙ: δέχτηκε κλειδί λάθος μορφής: %', r; end if;
  if r::text like '%short%' then raise exception 'ΚΛΕΙΔΙ: η απάντηση κουβαλά το κλειδί'; end if;
  r := public.mydata_key_put(s, 'user-s', 'abcdefghijklmnop1234');
  if not (r->>'ok')::boolean then raise exception 'ΚΛΕΙΔΙ: δεν φυλάχτηκε: %', r; end if;
  if r::text like '%abcdefghijklmnop1234%' then raise exception 'ΚΛΕΙΔΙ: η απάντηση κουβαλά το κλειδί'; end if;
  select subscription_key into k from public.mydata_key_get(s);
  if k is distinct from 'abcdefghijklmnop1234' then raise exception 'ΑΠΩΛΕΙΑ: το κλειδί δεν διαβάζεται από τον ρόλο υπηρεσίας'; end if;
  r := public.mydata_key_put(s, 'user-s2', 'zyxwvutsrqponmlk9876');
  select subscription_key into k from public.mydata_key_get(s);
  if k is distinct from 'zyxwvutsrqponmlk9876' or (select count(*) from private.mydata_keys where user_id = s) <> 1 then
    raise exception 'ΚΛΕΙΔΙ: η αλλαγή κλειδιού δεν αντικατέστησε το παλιό';
  end if;
  if exists (select 1 from public.mydata_key_get('5e000000-0000-4000-8000-0000000000b2')) then
    raise exception 'ΔΙΑΡΡΟΗ: κλειδί για χρήστη που δεν έδωσε';
  end if;
  raise notice 'probe: φύλαξη και ανάγνωση μόνο από τον ρόλο υπηρεσίας, ένα κλειδί ανά χρήστη';
end $probe$;

select set_config('probe.uid', '5e000000-0000-4000-8000-0000000000b2', true);
set local role authenticated;
do $probe$ declare r json; begin
  if (public.mydata_key_status()->>'stored')::boolean then raise exception 'ΔΙΑΡΡΟΗ: ο Τ βλέπει φυλαγμένο κλειδί'; end if;
  r := public.mydata_key_forget();
  if (r->>'removed')::boolean then raise exception 'ΠΑΡΑΒΙΑΣΗ: ο Τ έσβησε κλειδί του Σ'; end if;
  raise notice 'probe: ο ξένος δεν βλέπει ούτε σβήνει το κλειδί του ιδιοκτήτη';
end $probe$;
reset role;

select set_config('probe.uid', '5e000000-0000-4000-8000-0000000000a1', true);
set local role authenticated;
do $probe$ declare r json; begin
  r := public.mydata_key_status();
  if not (r->>'stored')::boolean then raise exception 'ΚΛΕΙΔΙ: ο Σ δεν βλέπει ότι φυλάσσεται: %', r; end if;
  if r::text like '%zyxwvutsrqponmlk9876%' then raise exception 'ΚΛΕΙΔΙ: η κατάσταση κουβαλά το κλειδί'; end if;
  r := public.mydata_key_forget();
  if not (r->>'removed')::boolean then raise exception 'ΚΛΕΙΔΙ: η διαγραφή απέτυχε: %', r; end if;
  raise notice 'probe: ο ιδιοκτήτης βλέπει μόνο «φυλάσσεται» και το σβήνει με ένα πάτημα';
end $probe$;
reset role;

do $probe$
declare s uuid := '5e000000-0000-4000-8000-0000000000a1'; n int;
begin
  select count(*) into n from vault.secrets where name = 'mydata:' || s::text;
  if n <> 0 then raise exception 'ΚΛΕΙΔΙ: το μυστικό έμεινε στο Vault μετά τη διαγραφή'; end if;
  perform public.mydata_key_put(s, 'user-s', 'abcdefghijklmnop1234');
  perform public.mydata_key_drop(s);
  if exists (select 1 from private.mydata_keys where user_id = s) or exists (select 1 from vault.secrets where name = 'mydata:' || s::text) then
    raise exception 'ΚΛΕΙΔΙ: το απορριφθέν κλειδί δεν σβήστηκε';
  end if;
  perform public.mydata_key_put(s, 'user-s', 'abcdefghijklmnop1234');
end $probe$;
select set_config('probe.uid', '5e000000-0000-4000-8000-0000000000a1', true);
set local role authenticated;
do $probe$ declare r json; begin
  r := public.mydata_self_connect(extract(year from (now() at time zone 'Europe/Athens'))::int, '2026-12-07.3',
         '1f2c1fad2cc49a29e7d869b6a49fef389f83a20b98c54eed5f34cdecbe47cc7f', true);
  r := public.mydata_self_disconnect();
  if not (r->>'keyRemoved')::boolean then raise exception 'ΚΛΕΙΔΙ: η «Αποσύνδεση» δεν διέγραψε το κλειδί: %', r; end if;
end $probe$;
reset role;
do $probe$ begin
  if exists (select 1 from vault.secrets where name = 'mydata:5e000000-0000-4000-8000-0000000000a1') then
    raise exception 'ΚΛΕΙΔΙ: το μυστικό έμεινε στο Vault μετά την «Αποσύνδεση»';
  end if;
  raise notice 'probe: «Αποσύνδεση», απόρριψη από την ΑΑΔΕ και διαγραφή σβήνουν το μυστικό από το Vault';
end $probe$;

rollback;
