-- ═══════════════════════════════════════════════════════════════════════════
--  ΤΙ ΒΛΕΠΕΙ Ο ΛΟΓΙΣΤΗΣ ΓΙΑ ΤΟΝ ΠΕΛΑΤΗ ΤΟΥ (20261230237000)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα, μετά το rls-probe (`probe.uid`).
--  Όνομα και ΑΦΜ από τις ρυθμίσεις των ακινήτων, μόνο με πρόσβαση· λογαριασμοί
--  στις δαπάνες μία φορά· απάντηση στο αίτημα· αίτημα που φεύγει με την ανάκληση.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
do $probe$
declare
  l  uuid := 'fc000000-0000-4000-8000-0000000000a1';  -- λογιστής, υπεύθυνος γραφείου
  s  uuid := 'fc000000-0000-4000-8000-0000000000a2';  -- ξένος λογιστής
  p1 uuid := 'fc000000-0000-4000-8000-0000000000b1';  -- στοιχεία μόνο στις ρυθμίσεις
  p2 uuid := 'fc000000-0000-4000-8000-0000000000b2';  -- κανένα στοιχείο, μόνο email
  p3 uuid := 'fc000000-0000-4000-8000-0000000000b3';  -- όνομα λογαριασμού
  p4 uuid := 'fc000000-0000-4000-8000-0000000000b4';  -- δεν έδωσε ποτέ πρόσβαση
  f  uuid := 'fc000000-0000-4000-8000-00000000ff01';
  h1 uuid := 'fc000000-0000-4000-8000-0000000000c1';
  h2 uuid := 'fc000000-0000-4000-8000-0000000000c2';
  h3 uuid := 'fc000000-0000-4000-8000-0000000000c3';
  b1 uuid := 'fc000000-0000-4000-8000-0000000000d1';
  y  int  := extract(year from now())::int;
  u  uuid;
  r  uuid;
  j  jsonb;
  c1 jsonb;
begin
  foreach u in array array[l, s, p1, p2, p3, p4] loop
    insert into auth.users(id, email, email_confirmed_at, created_at, raw_user_meta_data)
      values (u, 'V' || right(u::text, 2) || '@fcv.test', now(), now(), '{}'::jsonb);
  end loop;
  update auth.users set raw_user_meta_data = '{"full_name":"Μαρία Λογαριασμού"}' where id = p3;
  insert into public.firms(id, name, kind, created_by) values (f, 'Γραφείο Όψης', 'accounting', l);
  insert into public.firm_members(firm_id, user_id, email, role, status, joined_at, firm_only)
    values (f, l, 'va1@fcv.test', 'manager', 'active', now(), true);
  perform set_config('probe.uid', l::text, true);
  if not (public.firm_accept_terms(private.firm_terms_version())->>'ok')::boolean then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: οι όροι του γραφείου δεν γράφτηκαν';
  end if;

  insert into public.user_properties(id, user_id, name) values (h1, p1, 'Α'), (h2, p1, 'Β'), (h3, p4, 'Γ');
  -- Το ίδιο ακίνητο στήνει ίσως γραμμή ρυθμίσεων μόνο του: γράφεται πάνω της.
  delete from public.property_settings where property_id in (h1, h2, h3);
  insert into public.property_settings(property_id, user_id, owner_name, owner_afm) values
    (h1, p1, 'Ελένη Ρυθμίσεων', '090000045'), (h2, p1, ' ', null), (h3, p4, 'Ξένη Πελάτισσα', '094014201');

  -- ΟΙ ΛΟΓΑΡΙΑΣΜΟΙ: ένας έγινε δαπάνη, ένας όχι, ένας ΕΝΦΙΑ, ένας άλλης χρονιάς.
  insert into public.bills(id, property_id, user_id, type, category, amount, due_date, paid, paid_at) values
    (b1, h1, p1, 'electricity', 'electricity', 120.40, make_date(y, 3, 1), true, make_timestamptz(y, 3, 2, 12, 0, 0));
  delete from public.expenses where bill_id = b1;
  insert into public.expenses(property_id, user_id, description, amount, category, date, bill_id)
    values (h1, p1, 'Ρεύμα', 120.40, 'electricity', make_date(y, 3, 2), b1);
  insert into public.bills(property_id, user_id, type, category, amount, due_date, paid, paid_at) values
    (h1, p1, 'water', 'water', 45.50, make_date(y, 4, 1), true, make_timestamptz(y, 4, 2, 12, 0, 0)),
    (h1, p1, 'other', 'enfia', 300, make_date(y, 5, 1), true, make_timestamptz(y, 5, 2, 12, 0, 0)),
    (h1, p1, 'water', 'water', 99, make_date(y - 1, 4, 1), true, make_timestamptz(y - 1, 4, 2, 12, 0, 0));

  insert into public.accountant_links(user_id, token, active) values
    (p1, 'fcv-1', true), (p2, 'fcv-2', true), (p3, 'fcv-3', true), (p4, 'fcv-4', true);

  -- Η προσθήκη λέει ήδη το σωστό όνομα.
  if public.accountant_claim('fcv-1')->>'owner' is distinct from 'Ελένη Ρυθμίσεων' then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: η προσθήκη δεν λέει το όνομα των ρυθμίσεων';
  end if;
  perform public.accountant_claim('fcv-2');
  perform public.accountant_claim('fcv-3');

  j := public.accountant_clients_overview(y)::jsonb;
  select x into c1 from jsonb_array_elements(j) x where x->>'ownerId' = p1::text;
  if c1->>'name' is distinct from 'Ελένη Ρυθμίσεων' or c1->>'afm' is distinct from '090000045' then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: λάθος όνομα ή ΑΦΜ: % %', c1->>'name', c1->>'afm';
  end if;
  if (c1->>'expenses')::int <> 2 then raise exception 'ΟΨΗ ΠΕΛΑΤΗ: οι δαπάνες μετρούν %', c1->>'expenses'; end if;
  if (select x->>'name' from jsonb_array_elements(j) x where x->>'ownerId' = p2::text) is distinct from 'vb2@fcv.test' then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: χωρίς όνομα δεν φαίνεται το email';
  end if;
  if (select x->>'name' from jsonb_array_elements(j) x where x->>'ownerId' = p3::text) is distinct from 'Μαρία Λογαριασμού' then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: δεν φαίνεται το όνομα του λογαριασμού';
  end if;
  if j::text like '%Ξένη%' or j::text like '%094014201%' then raise exception 'ΔΙΑΡΡΟΗ: φαίνεται όποιος δεν έδωσε πρόσβαση'; end if;

  -- Τα στοιχεία τιμολόγησης προηγούνται.
  insert into public.billing_profiles(user_id, full_name, afm) values (p1, 'Ελένη Τιμολόγησης', '090000045')
    on conflict (user_id) do update set full_name = excluded.full_name, afm = excluded.afm;
  if (select name from private.client_identity(p1)) <> 'Ελένη Τιμολόγησης' then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: οι ρυθμίσεις πέρασαν πάνω από την τιμολόγηση';
  end if;

  -- Ο φάκελος: 120,40€ συν 45,50€, κάθε ευρώ μία φορά και χωρίς ΕΝΦΙΑ.
  j := public.firm_client_data(p1, y)::jsonb;
  if (select sum((e->>'amount')::numeric) from jsonb_array_elements(j->'properties') p, jsonb_array_elements(p->'expenses') e) is distinct from 165.90 then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: οι δαπάνες του φακέλου δεν είναι 165,90: %', j->'properties';
  end if;
  -- Ο ανώνυμος σύνδεσμος δεν δίνει ποτέ email.
  if public.get_accountant_data('fcv-2', y)::text like '%@fcv.test%' then
    raise exception 'ΔΙΑΡΡΟΗ: ο ανώνυμος σύνδεσμος δείχνει email';
  end if;

  -- Το άνοιγμα και η καταχώρηση γράφονται, με το όνομα του πελάτη.
  perform public.firm_open_client(p3);
  if not exists (select 1 from public.firm_access_log where firm_id = f and owner_id = p3 and action = 'open') then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: το άνοιγμα δεν γράφτηκε';
  end if;
  insert into public.firm_access_log(firm_id, member_id, owner_id, action) values (f, l, p3, 'record');
  if public.firm_access_history(10)::text not like '%Μαρία Λογαριασμού%' then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: το ιστορικό δεν λέει ποιον πελάτη άνοιξε';
  end if;

  -- Η απάντηση φτάνει στον λογιστή.
  perform public.accountant_request_item(p1, 'Δεν έχει συμπληρώσει ΑΦΜ', null);
  select id into r from public.accountant_requests where owner_id = p1;
  update public.accountant_requests set status = 'done', resolved_at = now() where id = r;
  select x into c1 from jsonb_array_elements(public.accountant_clients_overview(y)::jsonb) x where x->>'ownerId' = p1::text;
  if c1->'answered'->0->>'status' is distinct from 'done' or c1->'answered'->0->>'at' is null then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: η απάντηση δεν φαίνεται: %', c1->'answered';
  end if;

  -- Με την ανάκληση φεύγει το ανοιχτό αίτημα, μένει το απαντημένο.
  perform public.accountant_request_item(p1, 'Ανοιχτό', null);
  perform public.accountant_request_item(p3, 'Άλλου πελάτη', null);
  perform set_config('probe.uid', p1::text, true);
  perform public.owner_revoke_firm(f);
  if exists (select 1 from public.accountant_requests where owner_id = p1 and status = 'open')
     or not exists (select 1 from public.accountant_requests where id = r)
     or not exists (select 1 from public.accountant_requests where owner_id = p3 and status = 'open') then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: η ανάκληση άφησε ή πήρε λάθος αιτήματα';
  end if;
  update public.accountant_links set active = false, token = 'fcv-3b' where user_id = p3;
  if exists (select 1 from public.accountant_requests where owner_id = p3 and status = 'open') then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: αίτημα χωρίς ενεργό σύνδεσμο';
  end if;
  perform set_config('probe.uid', l::text, true);
  if public.accountant_clients_overview(y)::text like '%' || p1 || '%' or public.firm_client_data(p1, y) is not null then
    raise exception 'ΔΙΑΡΡΟΗ: ο ανακλημένος λογιστής βλέπει ακόμη';
  end if;

  -- Η κάρτα του αιτήματος λέει το γραφείο.
  insert into public.accountant_invites(accountant_id, email, status, sent_at) values (l, 'vb4@fcv.test', 'sent', now());
  perform set_config('probe.uid', p4::text, true);
  if public.my_accountant_invites()->0->>'firm' is distinct from 'Γραφείο Όψης' then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: το αίτημα δεν λέει το γραφείο: %', public.my_accountant_invites();
  end if;

  if exists (select 1 from pg_constraint where conname = 'firm_access_log_action_chk')
     or not exists (select 1 from pg_constraint where conname = 'firm_access_log_action_chk2') then
    raise exception 'ΟΨΗ ΠΕΛΑΤΗ: ο παλιός περιορισμός του ιστορικού γύρισε';
  end if;
  if has_function_privilege('authenticated', 'private.client_identity(uuid)', 'execute')
     or has_function_privilege('anon', 'private.client_identity(uuid)', 'execute')
     or has_function_privilege('authenticated', 'private.bills_as_expenses(uuid, integer)', 'execute')
     or has_function_privilege('authenticated', 'private.accountant_requests_forget(uuid)', 'execute')
     or has_function_privilege('anon', 'public.accountant_clients_overview(integer)', 'execute')
     or has_function_privilege('anon', 'public.accountant_claim(text)', 'execute')
     or has_function_privilege('anon', 'public.my_accountant_invites()', 'execute')
     or has_function_privilege('anon', 'public.firm_access_history(integer)', 'execute') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: συνάρτηση του λογιστή καλείται από λάθος ρόλο';
  end if;
  raise notice 'probe: ο λογιστής βλέπει όνομα, ΑΦΜ, λογαριασμούς και απαντήσεις μόνο όσο έχει πρόσβαση';
end $probe$;
rollback;
