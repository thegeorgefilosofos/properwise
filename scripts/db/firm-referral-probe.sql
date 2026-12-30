-- ═══════════════════════════════════════════════════════════════════════════
--  Ο ΠΕΛΑΤΗΣ ΑΠΟ ΤΟΝ ΣΥΝΔΕΣΜΟ ΤΟΥ ΓΡΑΦΕΙΟΥ (20261230220000)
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
  f  uuid := 'ff000000-0000-4000-8000-00000000ff01';
  g  uuid := 'ff000000-0000-4000-8000-00000000ff02';
  u  uuid;
  card json;
  res  json;
  keys text;
begin
  foreach u in array array[l, a, i, p1, p2, p3, p4, p5] loop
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
    ('FREFL', p4, l, now() - interval '400 days'), ('FREFL', p5, l, now());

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
  res := public.firm_referral_accept((card->>'id')::uuid);
  if (res->>'ok')::boolean then raise exception 'ΔΙΑΡΡΟΗ: ξένος αποδέχτηκε'; end if;
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: ιδιοκτήτης φάνηκε ως λογιστής'; end if;

  perform set_config('probe.uid', p2::text, true);
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: γραφείο χωρίς όρους ζητά πρόσβαση'; end if;
  perform set_config('probe.uid', p4::text, true);
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: παλιά σύσταση ζητά πρόσβαση'; end if;

  -- Αποδοχή: πρώτα ζωντανός σύνδεσμος, μετά σύνδεση με το γραφείο, μόνο ανάγνωση.
  perform set_config('probe.uid', p1::text, true);
  res := public.firm_referral_accept((card->>'id')::uuid);
  if res->>'reason' is distinct from 'no_link' then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: σύνδεση χωρίς σύνδεσμο: %', res; end if;
  insert into public.accountant_links(user_id, token, active) values (p1, 'fref-probe-1', true);
  res := public.firm_referral_accept((card->>'id')::uuid);
  if not (res->>'ok')::boolean or not exists (
    select 1 from public.accountant_clients
     where owner_id = p1 and accountant_id = l and firm_id = f and active and access_level = 'read') then
    raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: η αποδοχή δεν σύνδεσε: %', res;
  end if;
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: ο συνδεδεμένος ξαναρωτιέται'; end if;

  -- Το «Όχι» δεν ξαναρωτιέται.
  perform set_config('probe.uid', p5::text, true);
  card := public.my_firm_referral();
  update auth.users set raw_user_meta_data = jsonb_build_object('firm_invite_answered', card->>'id') where id = p5;
  if public.my_firm_referral() is not null then raise exception 'ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ: το «Όχι» ξαναρωτιέται'; end if;

  if has_function_privilege('anon', 'public.my_firm_referral()', 'execute')
     or has_function_privilege('anon', 'public.firm_referral_accept(uuid)', 'execute')
     or has_function_privilege('authenticated', 'private.firm_referral_of(uuid)', 'execute') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: η πρόσκληση γραφείου καλείται από λάθος ρόλο';
  end if;
  raise notice 'probe: ο πελάτης του συνδέσμου βλέπει μόνο το όνομα του γραφείου και συνδέεται μόνο με «Αποδοχή»';
end $probe$;
rollback;
