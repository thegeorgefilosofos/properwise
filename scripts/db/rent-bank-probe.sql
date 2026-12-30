-- ═══════════════════════════════════════════════════════════════════════════
--  ΕΝΟΙΚΙΟ ΜΕΣΩ ΤΡΑΠΕΖΑΣ: ΚΑΝΕΙΣ ΔΕΝ ΒΛΕΠΕΙ Ή ΓΡΑΦΕΙ ΞΕΝΑ (20261208110000)
-- ─────────────────────────────────────────────────────────────────────────
--  Ο IBAN είσπραξης και η κίνηση της τράπεζας που εξόφλησε κάθε δόση είναι
--  οικονομικά δεδομένα του ιδιοκτήτη και του πληρωτή. Ρωτά το ίδιο το
--  Postgres, ως `authenticated` και ως `anon`:
--    · ο Α βλέπει, αλλάζει και σβήνει μόνο τον δικό του λογαριασμό είσπραξης
--    · ο Α δεν γράφει αντιστοίχιση σε δόση του Β, ούτε στο όνομα του Β
--    · η αντιστοίχιση δεν αλλάζει (μόνο σβήνεται και ξαναγράφεται)
--    · ο ανώνυμος δεν διαβάζει κανέναν από τους δύο πίνακες
--    · η πύλη δίνει τον δικαιούχο ΜΟΝΟ όταν ο IBAN της είναι ο λογαριασμός
--      είσπραξης (αλλιώς η τράπεζα του ενοικιαστή θα έλεγε «δεν ταιριάζει»)
--    · σβήνοντας τη δόση σβήνει η αντιστοίχιση· σβήνοντας τον χρήστη, όλα
--  Τρέχει μετά το rls-probe (που ορίζει το `auth.uid()` από το `probe.uid` και
--  δίνει GRANT σε όλους τους πίνακες, ώστε να κόβει η RLS και όχι η έλλειψη
--  δικαιώματος), σε συναλλαγή που αναιρείται.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);

do $probe$
declare
  a uuid := 'ebebebeb-0000-4000-8000-00000000000a';
  b uuid := 'ebebebeb-0000-4000-8000-00000000000b';
begin
  insert into auth.users(id, email) values (a, 'rentbank-a@probe.test'), (b, 'rentbank-b@probe.test');
  insert into public.user_properties(id, user_id, name)
    values ('ebebebeb-0000-4000-8000-0000000000fa', a, 'Του Α'), ('ebebebeb-0000-4000-8000-0000000000fb', b, 'Του Β');
  insert into public.tenants(id, property_id, user_id, full_name, monthly_rent, lease_start)
    values ('ebebebeb-0000-4000-8000-0000000000ca', 'ebebebeb-0000-4000-8000-0000000000fa', a, 'Ενοικιαστής Α', 650, current_date - 30),
           ('ebebebeb-0000-4000-8000-0000000000cb', 'ebebebeb-0000-4000-8000-0000000000fb', b, 'Ενοικιαστής Β', 480, current_date - 30);
  insert into public.rent_payments(id, user_id, property_id, tenant_id, period_year, period_month, amount, paid)
    values ('ebebebeb-0000-4000-8000-0000000000da', a, 'ebebebeb-0000-4000-8000-0000000000fa', 'ebebebeb-0000-4000-8000-0000000000ca', 2026, 12, 650, false),
           ('ebebebeb-0000-4000-8000-0000000000db', b, 'ebebebeb-0000-4000-8000-0000000000fb', 'ebebebeb-0000-4000-8000-0000000000cb', 2026, 12, 480, false);
  insert into public.rent_payee(user_id, iban, beneficiary) values (b, 'GR1402600000000000000000123', 'Ιδιοκτήτης Β');
  insert into public.portal_links(property_id, user_id, token, tenant_id, pin_hash)
    values ('ebebebeb-0000-4000-8000-0000000000fa', a, 'proberentbanklink000000000000000', 'ebebebeb-0000-4000-8000-0000000000ca', null);
end $probe$;

-- ── Ο Α, συνδεδεμένος ──────────────────────────────────────────────────────
set local role authenticated;
select set_config('probe.uid', 'ebebebeb-0000-4000-8000-00000000000a', true);

do $probe$
declare n int; blocked boolean;
begin
  select count(*) into n from public.rent_payee;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει % λογαριασμούς είσπραξης πριν ορίσει δικό του', n; end if;

  insert into public.rent_payee(user_id, iban, beneficiary) values (auth.uid(), 'GR1601101250000000012300695', 'Ιδιοκτήτης Α');
  select count(*) into n from public.rent_payee;
  if n <> 1 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει % λογαριασμούς είσπραξης αντί για 1', n; end if;

  update public.rent_payee set beneficiary = 'Το πήρα' where user_id = 'ebebebeb-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α άλλαξε τον λογαριασμό είσπραξης του Β'; end if;
  delete from public.rent_payee where user_id = 'ebebebeb-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α έσβησε τον λογαριασμό είσπραξης του Β'; end if;

  blocked := false;
  begin
    insert into public.rent_payee(user_id, iban, beneficiary) values ('ebebebeb-0000-4000-8000-00000000000b', 'GR1601101250000000012300695', 'Ψεύτικος');
  exception when others then blocked := true;
  end;
  if not blocked then raise exception 'ΔΙΑΡΡΟΗ: ο Α έγραψε λογαριασμό είσπραξης στο όνομα του Β'; end if;

  blocked := false;
  begin
    update public.rent_payee set iban = 'GR16 0110' where user_id = auth.uid();
  exception when check_violation then blocked := true;
  end;
  if not blocked then raise exception 'Ο λογαριασμός είσπραξης δέχτηκε IBAN που δεν είναι GR και 25 ψηφία'; end if;

  -- IRIS (20261229100000): μόνο ελληνικό κινητό, δέκα ψηφία από 69.
  blocked := false;
  begin
    update public.rent_payee set iris_phone = '2105550002' where user_id = auth.uid();
  exception when check_violation then blocked := true;
  end;
  if not blocked then raise exception 'Το IRIS δέχτηκε αριθμό που δεν είναι ελληνικό κινητό'; end if;
  update public.rent_payee set iris_phone = '6941234567' where user_id = auth.uid();

  -- Αντιστοίχιση: μόνο σε δική του δόση και στο δικό του όνομα.
  insert into public.rent_bank_matches(rent_payment_id, booked_on, amount, payer, reference, matched_by, line_key)
    values ('ebebebeb-0000-4000-8000-0000000000da', date '2026-12-03', 650, 'ENOIKIASTIS A', 'RF00', 'rf', 'st2|probe|1');
  blocked := false;
  begin
    insert into public.rent_bank_matches(rent_payment_id, booked_on, amount, matched_by)
      values ('ebebebeb-0000-4000-8000-0000000000db', date '2026-12-03', 480, 'manual');
  exception when others then blocked := true;
  end;
  if not blocked then raise exception 'ΔΙΑΡΡΟΗ: ο Α έγραψε «εξοφλήθηκε» σε δόση του Β'; end if;
  blocked := false;
  begin
    insert into public.rent_bank_matches(user_id, rent_payment_id, booked_on, amount, matched_by)
      values ('ebebebeb-0000-4000-8000-00000000000b', 'ebebebeb-0000-4000-8000-0000000000da', date '2026-12-03', 650, 'manual');
  exception when others then blocked := true;
  end;
  if not blocked then raise exception 'ΔΙΑΡΡΟΗ: ο Α έγραψε αντιστοίχιση στο όνομα του Β'; end if;

  update public.rent_bank_matches set amount = 1 where rent_payment_id = 'ebebebeb-0000-4000-8000-0000000000da';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Η αντιστοίχιση άλλαξε με update· γράφεται μόνο ξανά από την αρχή'; end if;

  blocked := false;
  begin
    insert into public.rent_bank_matches(rent_payment_id, booked_on, amount, matched_by)
      values ('ebebebeb-0000-4000-8000-0000000000da', date '2026-12-04', 650, 'manual');
  exception when unique_violation then blocked := true;
  end;
  if not blocked then raise exception 'Μία δόση πήρε δεύτερη αντιστοίχιση'; end if;

  raise notice 'probe: ο λογαριασμός είσπραξης και οι αντιστοιχίσεις τράπεζας είναι μόνο του ιδιοκτήτη';
end $probe$;

-- ── Ο Β δεν βλέπει τίποτα του Α ──────────────────────────────────────────
select set_config('probe.uid', 'ebebebeb-0000-4000-8000-00000000000b', true);
do $probe$
declare n int;
begin
  select count(*) into n from public.rent_bank_matches;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Β βλέπει % αντιστοιχίσεις του Α', n; end if;
  select count(*) into n from public.rent_payee where beneficiary = 'Ιδιοκτήτης Α';
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Β βλέπει τον λογαριασμό είσπραξης του Α'; end if;
  delete from public.rent_bank_matches;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Β έσβησε % αντιστοιχίσεις του Α', n; end if;
  raise notice 'probe: ο Β δεν βλέπει ούτε σβήνει τα του Α';
end $probe$;

-- ── Ο ανώνυμος: κανένας πίνακας· μόνο η πύλη, με το διακριτικό ───────────
select set_config('request.jwt.claims', '{}', true);
select set_config('probe.uid', '', true);
set local role anon;
do $probe$
declare n int; j json;
begin
  begin
    select count(*) into n from public.rent_payee;
    if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ανώνυμος διαβάζει % λογαριασμούς είσπραξης', n; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    select count(*) into n from public.rent_bank_matches;
    if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ανώνυμος διαβάζει % αντιστοιχίσεις', n; end if;
  exception when insufficient_privilege then null;
  end;

  j := public.get_portal_data('proberentbanklink000000000000000', null);
  if j -> 'payee' ->> 'iban' is distinct from 'GR1601101250000000012300695'
     or j -> 'payee' ->> 'beneficiary' is distinct from 'Ιδιοκτήτης Α'
     or j -> 'payee' ->> 'iris' is distinct from '6941234567' then
    raise exception 'Η πύλη δεν δίνει τον λογαριασμό είσπραξης του ιδιοκτήτη: %', j -> 'payee';
  end if;
  if (j::text) like '%Ιδιοκτήτης Β%' or (j::text) like '%GR1402600000000000000000123%' then
    raise exception 'ΔΙΑΡΡΟΗ: η πύλη του Α δείχνει τον λογαριασμό του Β';
  end if;
  raise notice 'probe: η πύλη δείχνει IBAN και δικαιούχο του δικού της ιδιοκτήτη, ο ανώνυμος δεν διαβάζει τους πίνακες';
end $probe$;

-- ── Ο δικαιούχος μόνο για τον δικό του IBAN ──────────────────────────────
reset role;
update public.tenants set rent_iban = 'GR14 0260 0000 0000 0000 0000 123' where id = 'ebebebeb-0000-4000-8000-0000000000ca';
set local role anon;
do $probe$
declare j json;
begin
  j := public.get_portal_data('proberentbanklink000000000000000', null);
  if j -> 'payee' ->> 'iban' is distinct from 'GR14 0260 0000 0000 0000 0000 123' then
    raise exception 'Ο IBAN του ενοικιαστή δεν προηγείται: %', j -> 'payee';
  end if;
  if j -> 'payee' ->> 'beneficiary' is not null then
    raise exception 'Η πύλη έδωσε δικαιούχο λογαριασμού είσπραξης πάνω σε άλλον IBAN: %', j -> 'payee';
  end if;
  if j -> 'payee' ->> 'iris' is not null then
    raise exception 'Η πύλη έδωσε κινητό IRIS ενώ ο ενοικιαστής πληρώνει σε άλλον IBAN: %', j -> 'payee';
  end if;
end $probe$;
reset role;
update public.tenants set rent_iban = 'gr16 0110-1250 0000 0001 2300 695' where id = 'ebebebeb-0000-4000-8000-0000000000ca';
set local role anon;
do $probe$
declare j json;
begin
  j := public.get_portal_data('proberentbanklink000000000000000', null);
  if j -> 'payee' ->> 'beneficiary' is distinct from 'Ιδιοκτήτης Α' then
    raise exception 'Ο ίδιος IBAN γραμμένος με κενά και πεζά έχασε τον δικαιούχο: %', j -> 'payee';
  end if;
  raise notice 'probe: η πύλη δίνει δικαιούχο μόνο όταν ο IBAN είναι ο λογαριασμός είσπραξης';
end $probe$;

-- ── Η αυτόματη ανάγνωση (20261229130000) ─────────────────────────────────
reset role;
do $probe$
declare
  a uuid := 'ebebebeb-0000-4000-8000-00000000000a'; b uuid := 'ebebebeb-0000-4000-8000-00000000000b';
  r uuid := 'ebebebeb-0000-4000-8000-0000000000da'; c uuid; n int; f text; x public.rent_payments;
begin
  foreach f in array array['bank_ref_save(uuid,uuid,text)', 'bank_ref_of(uuid,uuid)', 'bank_sync_begin(uuid,uuid,integer)', 'bank_sync_done(uuid,uuid,date)',
      'rent_settle_from_bank(uuid,uuid[],numeric[],date,numeric,text,text,text,text,text)'] loop
    if has_function_privilege('anon', 'public.' || f, 'execute') or has_function_privilege('authenticated', 'public.' || f, 'execute') then
      raise exception 'ΔΙΑΡΡΟΗ: ο πελάτης καλεί την %', f;
    end if;
  end loop;

  insert into public.bank_connections (user_id, provider, institution_id, institution_name, status) values (a, 'enablebanking', 'GR/X', 'X', 'active') returning id into c;
  if public.bank_ref_save(c, b, 's|u') then raise exception 'ΔΙΑΡΡΟΗ: ο Β έδεσε αναγνωριστικό σε σύνδεση του Α'; end if;
  if not public.bank_ref_save(c, a, 's|u') then raise exception 'Το αναγνωριστικό δεν γράφτηκε'; end if;
  select count(*) into n from public.bank_sync_begin(c, b, 0);
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Β διαβάζει τη σύνδεση του Α'; end if;
  select count(*) into n from public.bank_sync_begin(c, a, 600);
  if n <> 1 then raise exception 'Η πρώτη ανάγνωση δεν ξεκίνησε'; end if;
  select count(*) into n from public.bank_sync_begin(c, a, 600);
  if n <> 0 then raise exception 'Δεύτερη ανάγνωση μέσα στο διάστημα'; end if;
  perform public.bank_sync_done(c, a, current_date); perform public.bank_sync_done(c, a, current_date - 3);
  if (select read_through from public.bank_connection_refs where connection_id = c) <> current_date then raise exception 'Το «ως πότε διαβάστηκε» γύρισε πίσω'; end if;

  update public.rent_payments set paid = false, due_date = date '2026-12-05' where id = r;
  if public.rent_settle_from_bank(b, array[r], array[650]::numeric[], '2026-12-08', 650, 'Π', 'Τ', 'name', 'k1', 'M') then raise exception 'ΔΙΑΡΡΟΗ: ο Β εξόφλησε δόση του Α'; end if;
  if public.rent_settle_from_bank(a, array[r], array[600]::numeric[], '2026-12-08', 600, 'Π', 'Τ', 'name', 'k1', 'M') then raise exception 'Εξοφλήθηκε δόση με άλλο ποσό'; end if;
  if not public.rent_settle_from_bank(a, array[r], array[650]::numeric[], '2026-12-08', 650, 'Π', 'Τ', 'name', 'k1', 'M') then raise exception 'Η δόση δεν εξοφλήθηκε'; end if;
  select * into x from public.rent_payments where id = r;
  if x.paid is not true or x.paid_date <> '2026-12-08' or x.days_late <> 3 or x.method <> 'M' then raise exception 'Μισή είσπραξη: %', x; end if;
  if public.rent_settle_from_bank(a, array[r], array[650]::numeric[], '2026-12-08', 650, 'Π', 'Τ', 'name', 'k2', 'M') then raise exception 'Πληρωμένη δόση εξοφλήθηκε ξανά'; end if;
  if (select line_key from public.rent_bank_matches where rent_payment_id = r) <> 'k1' then raise exception 'Η δεύτερη εξόφληση πείραξε την απόδειξη της πρώτης'; end if;

  update public.rent_payments set paid = false, paid_date = null, method = null, days_late = null where id = r;
  select count(*) into n from public.rent_bank_matches where rent_payment_id = r;
  if n <> 0 then raise exception 'Η αναίρεση άφησε την απόδειξη'; end if;
  if public.rent_settle_from_bank(a, array[r], array[650]::numeric[], '2026-12-08', 650, 'Π', 'Τ', 'name', 'k1', 'M') then raise exception 'Η κίνηση που αναιρέθηκε ξαναγύρισε'; end if;
  if not public.rent_settle_from_bank(a, array[r], array[650]::numeric[], '2026-12-09', 650, 'Π', 'Τ', 'name', 'k3', 'M') then raise exception 'Μετά την αναίρεση δεν δέχεται άλλη κίνηση'; end if;
  -- Δύο μήνες με μία κατάθεση: και οι δύο ή κανένας.
  insert into public.rent_payments(id, user_id, property_id, tenant_id, period_year, period_month, amount, paid)
    values ('ebebebeb-0000-4000-8000-0000000000dc', a, 'ebebebeb-0000-4000-8000-0000000000fa', 'ebebebeb-0000-4000-8000-0000000000ca', 2027, 1, 650, false);
  if public.rent_settle_from_bank(a, array[r, 'ebebebeb-0000-4000-8000-0000000000dc']::uuid[], array[650, 650]::numeric[], '2026-12-20', 1300, 'Π', 'Τ', 'name', 'k4', 'M') then raise exception 'Εξοφλήθηκε ο ένας από τους δύο μήνες'; end if;
  if (select paid from public.rent_payments where id = 'ebebebeb-0000-4000-8000-0000000000dc') then raise exception 'Μισή εξόφληση δύο μηνών'; end if;
  -- Η αναίρεση ισχύει και για άλλη δόση και για άλλο αποτύπωμα της ίδιας κατάθεσης.
  if public.rent_settle_from_bank(a, array['ebebebeb-0000-4000-8000-0000000000dc']::uuid[], array[650]::numeric[], '2026-12-08', 650, 'Π', 'Τ', 'name', 'ob1|x', 'M') then raise exception 'Η κατάθεση που αναιρέθηκε έκλεισε άλλη δόση'; end if;
  -- Δεύτερη δήλωση δεν ανανεώνει την ώρα της πρώτης.
  update public.rent_payments set tenant_declared = true, tenant_declared_at = now() - interval '5 days' where id = 'ebebebeb-0000-4000-8000-0000000000dc';
  if not public.declare_rent_payment('proberentbanklink000000000000000', 'ebebebeb-0000-4000-8000-0000000000dc', '') then raise exception 'Η δήλωση δεν έγινε δεκτή'; end if;
  if (select tenant_declared_at from public.rent_payments where id = 'ebebebeb-0000-4000-8000-0000000000dc') > now() - interval '4 days' then raise exception 'Δεύτερη δήλωση ανανέωσε την ώρα της πρώτης'; end if;
  raise notice 'probe: η τράπεζα εξοφλεί μία φορά, μόνο του κατόχου και η αναίρεση μένει';
end $probe$;

-- ── Διαγραφή: η δόση παίρνει μαζί την αντιστοίχιση, ο χρήστης τα πάντα ────
reset role;
do $probe$
declare n int;
begin
  delete from public.rent_payments where id = 'ebebebeb-0000-4000-8000-0000000000da';
  select count(*) into n from public.rent_bank_matches where rent_payment_id = 'ebebebeb-0000-4000-8000-0000000000da';
  if n <> 0 then raise exception 'ΓΚΠΔ: η αντιστοίχιση έμεινε μετά τη διαγραφή της δόσης'; end if;
  perform public.erase_account('ebebebeb-0000-4000-8000-00000000000a');
  select count(*) into n from public.rent_payee where user_id = 'ebebebeb-0000-4000-8000-00000000000a';
  if n <> 0 then raise exception 'ΓΚΠΔ: ο λογαριασμός είσπραξης έμεινε μετά τη διαγραφή του χρήστη'; end if;
  raise notice 'probe: η διαγραφή δόσης ή χρήστη δεν αφήνει πίσω IBAN ή κίνηση τράπεζας';
end $probe$;

rollback;
