-- ═══════════════════════════════════════════════════════════════════════════
--  Ο ΠΕΛΑΤΗΣ ΑΠΟ ΤΟΝ ΣΥΝΔΕΣΜΟ ΤΟΥ ΓΡΑΦΕΙΟΥ (20261230220000, 20261230230000)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα, μετά το rls-probe (`probe.uid`).
--  Χωρίς «Αποδοχή» καμία σύνδεση· μόνο όνομα γραφείου· καμία πρόταση από
--  ιδιοκτήτη, γραφείο χωρίς όρους ή παλιά σύσταση· το «Όχι» δεν ξαναρωτιέται.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
do $probe$
declare
  l  uuid := 'ff000000-0000-4000-8000-0000000000a1';  -- λογιστής γραφείου με όρους
  a  uuid := 'ff000000-0000-4000-8000-0000000000a2';  -- λογιστής γραφείου χωρίς όρους
  i  uuid := 'ff000000-0000-4000-8000-0000000000a3';  -- ιδιοκτήτης που σύστησε φίλο
  p1 uuid := 'ff000000-0000-4000-8000-0000000000b1';
  p2 uuid := 'ff000000-0000-4000-8000-0000000000b2';
  p3 uuid := 'ff000000-0000-4000-8000-0000000000b3';
  p4 uuid := 'ff000000-0000-4000-8000-0000000000b4';
  p5 uuid := 'ff000000-0000-4000-8000-0000000000b5';
  p6 uuid := 'ff000000-0000-4000-8000-0000000000b6';
  p7 uuid := 'ff000000-0000-4000-8000-0000000000b7';
  f  uuid := 'ff000000-0000-4000-8000-00000000ff01';
  g  uuid := 'ff000000-0000-4000-8000-00000000ff02';
  u  uuid;
  card json;
  res  json;
  keys text;
begin
  foreach u in array array[l, a, i, p1, p2, p3, p4, p5, p6, p7] loop
    insert into auth.users(id, email, email_confirmed_at, created_at, raw_user_meta_data)
      values (u, 'u' || right(u::text, 2) || '@fref.test', now(), now(), '{}'::jsonb);
  end loop;
  insert into public.firms(id, name, kind, created_by) values
    (f, 'Γραφείο Δοκιμής', 'accounting', l), (g, 'Γραφείο χωρίς όρους', 'accounting', a);
  insert into public.firm_members(firm_id, user_id, email, role, status, joined_at, firm_only) values
    (f, l, 'ua1@fref.test', 'manager', 'active', now(), true),
    (g, a, 'ua2@fref.test', 'manager', 'active', now(), true);
  update public.firms set terms_version = null where id = g;
  insert into public.referral_codes(user_id, code) values (l, 'FREFL'), (a, 'FREFA'), (i, 'FREFI');
  insert into public.referrals(code, referred_user_id, referrer_user_id, created_at) values
    ('FREFL', p1, l, now()), ('FREFA', p2, a, now()), ('FREFI', p3, i, now()),
    ('FREFL', p4, l, now() - interval '400 days'), ('FREFL', p5, l, now()),
    ('FREFL', p6, l, now()), ('FREFL', p7, l, now());

  -- Ο πελάτης βλέπει το γραφείο, μόνο με το όνομά του.
  perform set_config('probe.uid', p1::text, true);
  card := public.my_firm_referral();
  if card is null or card->>'firm' <> 'Γραφείο Δοκιμής' then
    raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: ο πελάτης δεν βλέπει ποιος τον κάλεσε: %', card;
  end if;
  select string_agg(k, ',' order by k) into keys from json_object_keys(card) k;
  if keys <> 'firm,id' then raise exception 'ΔΙΑΡΡΟΗ: η πρόσκληση δείχνει και %', keys; end if;
  if exists (select 1 from public.accountant_clients where owner_id = p1) then
    raise exception 'ΔΙΑΡΡΟΗ: σύνδεση πριν από την αποδοχή';
  end if;

  -- Ξένος δεν αποδέχεται για λογαριασμό του.
  perform set_config('probe.uid', p3::text, true);
  res := public.firm_referral_answer((card->>'id')::uuid, true);
  if (res->>'ok')::boolean then raise exception 'ΔΙΑΡΡΟΗ: ξένος αποδέχτηκε'; end if;
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: ιδιοκτήτης φάνηκε ως λογιστής'; end if;

  perform set_config('probe.uid', p2::text, true);
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: γραφείο χωρίς όρους ζητά πρόσβαση'; end if;
  perform set_config('probe.uid', p4::text, true);
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: παλιά σύσταση ζητά πρόσβαση'; end if;

  -- Αποδοχή: πρώτα ζωντανός σύνδεσμος, μετά σύνδεση με το γραφείο, μόνο ανάγνωση.
  perform set_config('probe.uid', p1::text, true);
  res := public.firm_referral_answer((card->>'id')::uuid, true);
  if res->>'reason' is distinct from 'no_link' then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: σύνδεση χωρίς σύνδεσμο: %', res; end if;
  insert into public.accountant_links(user_id, token, active) values (p1, 'fref-probe-1', true);
  res := public.firm_referral_answer((card->>'id')::uuid, true);
  if not (res->>'ok')::boolean or not exists (
    select 1 from public.accountant_clients
     where owner_id = p1 and accountant_id = l and firm_id = f and active and access_level = 'read') then
    raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: η αποδοχή δεν σύνδεσε: %', res;
  end if;
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: ο συνδεδεμένος ξαναρωτιέται'; end if;

  -- Μετά την ανάκληση δεν ξαναρωτιέται.
  delete from public.accountant_clients where owner_id = p1;
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: ρωτά ξανά μετά την ανάκληση'; end if;

  -- Το «Όχι» δεν ξαναρωτιέται και δεν συνδέει.
  perform set_config('probe.uid', p5::text, true);
  card := public.my_firm_referral();
  res := public.firm_referral_answer((card->>'id')::uuid, false);
  if not (res->>'ok')::boolean or public.my_firm_referral() is not null
     or (public.firm_referral_answer((card->>'id')::uuid, true)->>'ok')::boolean
     or exists (select 1 from public.accountant_clients where owner_id = p5) then
    raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: το «Όχι» δεν κράτησε';
  end if;

  -- «Όχι» στο email του ίδιου λογιστή: ούτε ο σύνδεσμος ξαναρωτά.
  perform set_config('probe.uid', p6::text, true);
  if public.my_firm_referral() is null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: ο έκτος δεν βλέπει το γραφείο'; end if;
  insert into public.accountant_invites(accountant_id, email, status, sent_at, answered_at) values (l, 'ub6@fref.test', 'declined', now(), now());
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: ξαναρωτά μετά το «Όχι» στο email'; end if;

  -- Παλιά ανενεργή γραμμή άλλου γραφείου: η αποδοχή γράφει αυτό που είδε ο πελάτης.
  perform set_config('probe.uid', p7::text, true);
  insert into public.accountant_links(user_id, token, active) values (p7, 'fref-probe-7', true);
  insert into public.accountant_clients(accountant_id, owner_id, claimed_token, firm_id, active, access_level) values (l, p7, 'x', g, false, 'keep');
  delete from private.firm_referral_answers where owner_id = p7;
  card := public.my_firm_referral();
  res := public.firm_referral_answer((card->>'id')::uuid, true);
  if not exists (select 1 from public.accountant_clients where owner_id = p7 and firm_id = f and active and access_level = 'read') then
    raise exception 'ΔΙΑΡΡΟΗ: η αποδοχή ξύπνησε παλιό γραφείο ή επίπεδο: %', res;
  end if;

  if has_function_privilege('anon', 'public.my_firm_referral()', 'execute')
     or has_function_privilege('anon', 'public.firm_referral_answer(uuid, boolean)', 'execute')
     or has_function_privilege('authenticated', 'private.firm_referral_card(uuid)', 'execute')
     or has_table_privilege('authenticated', 'private.firm_referral_answers', 'select') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: η πρόσκληση γραφείου καλείται από λάθος ρόλο';
  end if;
  raise notice 'probe: ο πελάτης του συνδέσμου βλέπει μόνο το όνομα του γραφείου και συνδέεται μόνο με «Αποδοχή»';
end $probe$;
rollback;
