-- ═══════════════════════════════════════════════════════════════════════════
--  myDATA: Η ΚΑΘΗΜΕΡΙΝΗ ΑΥΤΟΜΑΤΗ ΑΝΤΛΗΣΗ (απόφαση ιδιοκτήτη 11/12/2026)
-- ─────────────────────────────────────────────────────────────────────────
--  «Θέλω να αντλεί τα πάντα από ΑΑΔΕ είτε αυτόματα κάθε μέρα και όποτε ο
--  χρήστης πατά άντληση». Ρωτά το ίδιο το Postgres ποιος επιλέγεται:
--    · ΜΟΝΟ άδεια του ίδιου (δρόμος «Μόνος μου»), με φυλαγμένο κλειδί στο
--      Vault, ενεργή, με επιβεβαιωμένο ΑΦΜ, πακέτο και ΚΕΙΜΕΝΟ ΠΟΥ ΛΕΕΙ ΤΗΝ
--      ΑΥΤΟΜΑΤΗ ΑΝΤΛΗΣΗ (2026-12-11). Παλιότερη αποδοχή: μόνο χειροκίνητα.
--    · ΠΟΤΕ άδεια μέσω λογιστή (το κλειδί του λογιστή δεν φυλάσσεται)
--    · ΠΟΤΕ άδεια όπου η ΑΑΔΕ αρνείται το ΑΦΜ (105)
--    · μία φορά ανά ημέρα Αθήνας· η επιλογή «κλειδώνει» τον χρήστη
--    · επιλογή, αρχή και αρχείο μόνο από τον ρόλο υπηρεσίας
--    · η αυτόματη δεν τρώει το όριο των 5 λεπτών του κουμπιού «Άντληση»
--    · νέα αποδοχή (ίδια άδεια, νέα έκδοση) ενεργοποιεί την αυτόματη
--    · η υγεία κοκκινίζει όταν υπάρχουν συνδέσεις και καμία εκτέλεση σε 36 ώρες
--  Μετά το rls-probe (ορίζει το `auth.uid()` από το `probe.uid`), σε
--  συναλλαγή που αναιρείται. Κάθε αποτυχία σηκώνει exception.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
select set_config('request.jwt.claims', '{"aal":"aal1"}', true);

-- a1: εντάξει · a2: παλιό κείμενο · a3: χωρίς κλειδί · a4: μέσω λογιστή (a6) · a5: η ΑΑΔΕ αρνείται το ΑΦΜ
do $probe$
declare y int := extract(year from (now() at time zone 'Europe/Athens'))::int;
begin
  insert into auth.users(id, email) values
    ('5a000000-0000-4000-8000-0000000000a1', 'a1@mydata-auto.test'),
    ('5a000000-0000-4000-8000-0000000000a2', 'a2@mydata-auto.test'),
    ('5a000000-0000-4000-8000-0000000000a3', 'a3@mydata-auto.test'),
    ('5a000000-0000-4000-8000-0000000000a4', 'a4@mydata-auto.test'),
    ('5a000000-0000-4000-8000-0000000000a5', 'a5@mydata-auto.test'),
    ('5a000000-0000-4000-8000-0000000000a6', 'a6@mydata-auto.test');
  insert into public.billing_profiles(user_id, afm, owner_name, plan) values
    ('5a000000-0000-4000-8000-0000000000a1', '099000105', 'Α1', 'owner'),
    ('5a000000-0000-4000-8000-0000000000a2', '099000117', 'Α2', 'owner'),
    ('5a000000-0000-4000-8000-0000000000a3', '099000129', 'Α3', 'owner'),
    ('5a000000-0000-4000-8000-0000000000a4', '099000142', 'Α4', 'owner'),
    ('5a000000-0000-4000-8000-0000000000a5', '099000154', 'Α5', 'owner')
  on conflict (user_id) do update set afm = excluded.afm, owner_name = excluded.owner_name, plan = excluded.plan;
  insert into public.mydata_consents (client_id, accountant_id, self, afm, window_from, consent_text_version, consent_text_hash, health_consent, status) values
    ('5a000000-0000-4000-8000-0000000000a1', '5a000000-0000-4000-8000-0000000000a1', true, '099000105', make_date(y, 1, 1), '2026-12-11', repeat('a', 64), true, 'ok'),
    ('5a000000-0000-4000-8000-0000000000a2', '5a000000-0000-4000-8000-0000000000a2', true, '099000117', make_date(y, 1, 1), '2026-12-07.3', repeat('b', 64), true, 'ok'),
    ('5a000000-0000-4000-8000-0000000000a3', '5a000000-0000-4000-8000-0000000000a3', true, '099000129', make_date(y, 1, 1), '2026-12-11', repeat('c', 64), true, 'ok'),
    ('5a000000-0000-4000-8000-0000000000a4', '5a000000-0000-4000-8000-0000000000a6', false, '099000142', make_date(y, 1, 1), '2026-11-30', repeat('d', 64), true, 'ok'),
    ('5a000000-0000-4000-8000-0000000000a5', '5a000000-0000-4000-8000-0000000000a5', true, '099000154', make_date(y, 1, 1), '2026-12-11', repeat('e', 64), true, 'forbidden');
  -- Κλειδιά σε όλους εκτός από τον a3. Ακόμη και ο πελάτης του λογιστή (a4)
  -- έχει γραμμή: η επιλογή πρέπει να τον αφήνει έξω επειδή η άδεια ΔΕΝ είναι του ίδιου.
  perform public.mydata_key_put('5a000000-0000-4000-8000-0000000000a1', 'user-a1', 'abcdefghijklmnop0001');
  perform public.mydata_key_put('5a000000-0000-4000-8000-0000000000a2', 'user-a2', 'abcdefghijklmnop0002');
  perform public.mydata_key_put('5a000000-0000-4000-8000-0000000000a4', 'user-a4', 'abcdefghijklmnop0004');
  perform public.mydata_key_put('5a000000-0000-4000-8000-0000000000a5', 'user-a5', 'abcdefghijklmnop0005');
  perform public.mydata_key_put('5a000000-0000-4000-8000-0000000000a6', 'user-a6', 'abcdefghijklmnop0006');
end $probe$;

-- ── 1. ΚΛΕΙΣΤΟ ΣΤΟΝ ΧΡΗΣΤΗ ──────────────────────────────────────────────────
select set_config('probe.uid', '5a000000-0000-4000-8000-0000000000a1', true);
set local role authenticated;
do $probe$ begin
  begin
    perform public.mydata_auto_pick();
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο χρήστης διαλέγει ποιος αντλείται';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.mydata_auto_begin('5a000000-0000-4000-8000-0000000000a1');
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο χρήστης ξεκινά αυτόματη άντληση';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.mydata_auto_log_run(1, 'done');
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο χρήστης γράφει στο αρχείο εκτελέσεων';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: επιλογή, αρχή και αρχείο της αυτόματης άντλησης κλειστά στον χρήστη';
end $probe$;
reset role;

-- ── 2. ΠΟΙΟΣ ΕΠΙΛΕΓΕΤΑΙ ─────────────────────────────────────────────────────
do $probe$
declare a uuid; b uuid; h record;
begin
  select * into h from public.mydata_auto_health();
  if h.ok then raise exception 'ΥΓΕΙΑ: «εντάξει» με επιλέξιμη σύνδεση και καμία εκτέλεση: %', h.reason; end if;
  a := public.mydata_auto_pick();
  if a is distinct from '5a000000-0000-4000-8000-0000000000a1' then
    raise exception 'ΕΠΙΛΟΓΗ: διάλεξε % αντί για τον μόνο επιλέξιμο (a1)', a;
  end if;
  b := public.mydata_auto_pick();
  if b is not null then
    raise exception 'ΕΠΙΛΟΓΗ: δεύτερη επιλογή % (παλιό κείμενο, χωρίς κλειδί, λογιστής, 105 ή ήδη σήμερα)', b;
  end if;
  raise notice 'probe: επιλέγεται μόνο άδεια του ίδιου με κλειδί, νέο κείμενο, χωρίς 105, μία φορά τη μέρα';
end $probe$;

-- ── 3. Η ΑΡΧΗ: ΜΙΣΘΩΣΗ «auto», ΧΩΡΙΣ ΝΑ ΤΡΩΕΙ ΤΟ ΟΡΙΟ ΤΟΥ ΚΟΥΜΠΙΟΥ ───────────
do $probe$
declare
  s uuid := '5a000000-0000-4000-8000-0000000000a1';
  r json; l uuid; c uuid; n int;
begin
  r := public.mydata_auto_begin('5a000000-0000-4000-8000-0000000000a2');
  if r->>'reason' is distinct from 'no_consent' then raise exception 'ΣΥΝΑΙΝΕΣΗ: αυτόματη με κείμενο που δεν τη λέει: %', r; end if;
  r := public.mydata_auto_begin('5a000000-0000-4000-8000-0000000000a4');
  if r->>'reason' is distinct from 'no_consent' then raise exception 'ΛΟΓΙΣΤΗΣ: αυτόματη για άδεια μέσω λογιστή: %', r; end if;
  r := public.mydata_auto_begin('5a000000-0000-4000-8000-0000000000a3');
  if r->>'reason' is distinct from 'no_consent' then raise exception 'ΚΛΕΙΔΙ: αυτόματη χωρίς φυλαγμένο κλειδί: %', r; end if;
  r := public.mydata_auto_begin(s);
  if not (r->>'ok')::boolean then raise exception 'ΑΡΧΗ: δεν ξεκίνησε: %', r; end if;
  l := (r->>'lease')::uuid;
  if (select lease_kind from public.mydata_connections where accountant_id = s) is distinct from 'auto' then
    raise exception 'ΑΡΧΕΙΟ: η μίσθωση δεν λέει «auto»';
  end if;
  select count(*), min(consent_id::text)::uuid into n, c from public.mydata_sync_targets(s, l, 'auto', null);
  if n <> 1 then raise exception 'ΑΡΧΗ: % στόχοι αντί για έναν', n; end if;
  perform public.mydata_client_done(l, c, null, 0, false);
  perform public.mydata_sync_end(s, l, null, 0, false);
  if (select last_sync_kind from public.mydata_consents where id = c) is distinct from 'auto' then
    raise exception 'ΟΘΟΝΗ: η τελευταία άντληση δεν γράφει «αυτόματα»';
  end if;
  if (select count(*) from public.mydata_access_log where client_id = s and action = 'auto_fetch' and detail = 'auto') <> 1 then
    raise exception 'ΑΡΧΕΙΟ: η αυτόματη άντληση δεν γράφτηκε στο αρχείο πρόσβασης';
  end if;
  r := public.mydata_self_begin(s);
  if not (r->>'ok')::boolean then raise exception 'ΚΟΥΜΠΙ: η αυτόματη έφαγε το όριο των 5 λεπτών της «Άντλησης»: %', r; end if;
  perform public.mydata_sync_end(s, (r->>'lease')::uuid, null, 0, false);
  raise notice 'probe: η αυτόματη άντληση έχει δική της μίσθωση και αφήνει το κουμπί ελεύθερο';
end $probe$;

-- ── 4. ΝΕΑ ΑΠΟΔΟΧΗ: ΙΔΙΑ ΑΔΕΙΑ, ΝΕΑ ΕΚΔΟΣΗ ───────────────────────────────────
select set_config('probe.uid', '5a000000-0000-4000-8000-0000000000a2', true);
set local role authenticated;
do $probe$ declare r json; begin
  r := public.mydata_my_consent();
  if (r->>'auto')::boolean then raise exception 'ΣΥΝΑΙΝΕΣΗ: η παλιά αποδοχή φαίνεται με αυτόματη: %', r; end if;
  r := public.mydata_self_connect(extract(year from (now() at time zone 'Europe/Athens'))::int, '2026-12-07.3', repeat('b', 64), true);
  if r->>'reason' is distinct from 'text_outdated' then raise exception 'ΣΥΝΑΙΝΕΣΗ: νέα σύνδεση με το κείμενο χωρίς την αυτόματη: %', r; end if;
  r := public.mydata_self_connect(extract(year from (now() at time zone 'Europe/Athens'))::int, '2026-12-11',
         '0900c579a226c47e0f85158977cfa063262ab7ba49169d35ae65db8327b3b40e', true);
  if not (r->>'upgraded')::boolean then raise exception 'ΣΥΝΑΙΝΕΣΗ: η νέα αποδοχή δεν ανανέωσε την άδεια: %', r; end if;
  r := public.mydata_my_consent();
  if not (r->>'auto')::boolean then raise exception 'ΣΥΝΑΙΝΕΣΗ: μετά τη νέα αποδοχή η αυτόματη δεν ισχύει: %', r; end if;
  raise notice 'probe: η αυτόματη ενεργοποιείται μόνο με νέα αποδοχή του κειμένου';
end $probe$;
reset role;
do $probe$ begin
  if public.mydata_auto_pick() is distinct from '5a000000-0000-4000-8000-0000000000a2' then
    raise exception 'ΕΠΙΛΟΓΗ: μετά τη νέα αποδοχή ο a2 δεν επιλέγεται';
  end if;
  if (select count(*) from public.mydata_access_log where client_id = '5a000000-0000-4000-8000-0000000000a2' and action = 'auto_accepted') <> 1 then
    raise exception 'ΑΡΧΕΙΟ: η νέα αποδοχή δεν γράφτηκε';
  end if;
  raise notice 'probe: η νέα αποδοχή γράφεται στο αρχείο και φέρνει τον χρήστη στην επιλογή';
end $probe$;

-- ── 4β. ΝΕΑ ΑΠΟΔΟΧΗ ΓΙΑ ΑΔΕΙΑ ΜΕ ΑΡΧΗ ΠΑΛΙΑ ΧΡΟΝΙΑ ─────────────────────────────
-- Η οθόνη στέλνει το έτος του `windowFrom`. Από 1/1/2027 μια άδεια με αρχή το
-- 2025 είναι «πριν από δύο χρόνια»: η αναβάθμιση πρέπει να περνά, γιατί δεν
-- ανοίγει νέα περίοδο. Νέα άδεια με το ίδιο έτος κόβεται (mydata-self-probe).
reset role;
do $probe$ declare y int := extract(year from (now() at time zone 'Europe/Athens'))::int; begin
  insert into auth.users(id, email) values ('5a000000-0000-4000-8000-0000000000a7', 'a7@mydata-auto.test');
  insert into public.billing_profiles(user_id, afm, owner_name, plan) values
    ('5a000000-0000-4000-8000-0000000000a7', '099000166', 'Α7', 'owner')
  on conflict (user_id) do update set afm = excluded.afm, owner_name = excluded.owner_name, plan = excluded.plan;
  insert into public.mydata_consents (client_id, accountant_id, self, afm, window_from, consent_text_version, consent_text_hash, health_consent, status) values
    ('5a000000-0000-4000-8000-0000000000a7', '5a000000-0000-4000-8000-0000000000a7', true, '099000166', make_date(y - 2, 1, 1), '2026-12-07.3', repeat('f', 64), true, 'ok');
end $probe$;
select set_config('probe.uid', '5a000000-0000-4000-8000-0000000000a7', true);
set local role authenticated;
do $probe$ declare r json; y int := extract(year from (now() at time zone 'Europe/Athens'))::int; begin
  r := public.mydata_self_connect(y - 2, '2026-12-11', '0900c579a226c47e0f85158977cfa063262ab7ba49169d35ae65db8327b3b40e', true);
  if r->>'reason' = 'bad_period' or not coalesce((r->>'upgraded')::boolean, false) then
    raise exception 'ΣΥΝΑΙΝΕΣΗ: η αποδοχή για άδεια με αρχή το % κόπηκε: %', y - 2, r;
  end if;
  if (select window_from from public.mydata_consents where client_id = '5a000000-0000-4000-8000-0000000000a7' and revoked_at is null) <> make_date(y - 2, 1, 1) then
    raise exception 'ΣΥΝΑΙΝΕΣΗ: η αναβάθμιση άλλαξε την αρχή της άδειας';
  end if;
  raise notice 'probe: η νέα αποδοχή περνά και για άδεια με αρχή πριν από δύο χρόνια';
end $probe$;
reset role;

-- ── 5. ΤΟ ΑΡΧΕΙΟ ΕΚΤΕΛΕΣΕΩΝ ΚΑΙ Η ΥΓΕΙΑ ──────────────────────────────────────
do $probe$ declare h record; begin
  perform public.mydata_auto_log_run(2, 'done');
  begin
    perform public.mydata_auto_log_run(1, 'Η ΑΑΔΕ είπε κάτι');
    raise exception 'ΑΡΧΕΙΟ: δέχτηκε κείμενο αντί για κωδικό';
  exception when check_violation or raise_exception then
    if sqlerrm like 'ΑΡΧΕΙΟ:%' then raise; end if;
  end;
  if exists (select 1 from public.mydata_access_log where action = 'auto_run' and (client_id is not null or afm is not null)) then
    raise exception 'ΑΡΧΕΙΟ: η γραμμή της εκτέλεσης κουβαλά χρήστη ή ΑΦΜ';
  end if;
  select * into h from public.mydata_auto_health();
  if not h.ok then raise exception 'ΥΓΕΙΑ: κόκκινη μετά από εκτέλεση: %', h.reason; end if;
  raise notice 'probe: κάθε εκτέλεση γράφεται μόνο με πλήθος και κωδικό· η υγεία τη βλέπει';
end $probe$;

-- Χωρίς καμία επιλέξιμη σύνδεση η υγεία είναι πράσινη (παραγωγή σήμερα: 0 συνδέσεις).
do $probe$ declare h record; begin
  delete from public.mydata_access_log where action = 'auto_run';
  update public.mydata_consents set revoked_at = now(), revoke_reason = 'client' where client_id::text like '5a000000-%';
  select * into h from public.mydata_auto_health();
  if not h.ok then raise exception 'ΥΓΕΙΑ: κόκκινη χωρίς καμία σύνδεση: %', h.reason; end if;
  raise notice 'probe: χωρίς συνδέσεις η υγεία δεν κοκκινίζει';
end $probe$;

rollback;
