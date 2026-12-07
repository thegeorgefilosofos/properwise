-- ═══════════════════════════════════════════════════════════════════════════
--  Η ΕΡΕΥΝΑ ΙΔΙΟΚΤΗΤΩΝ ΚΑΙ Η ΔΟΚΙΜΗ ΤΩΝ ΕΞΗΝΤΑ ΗΜΕΡΩΝ (20261206120000)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα.
--   · ο πίνακας δεν ανοίγει σε anon/authenticated, ούτε η είσοδός του· δεν
--     κρατά email, χρήστη ή διεύθυνση·
--   · ο κωδικός εξαργυρώνεται μία φορά σε νέο λογαριασμό και δεν μένει στο
--     user_metadata· άκυρος ή ληγμένος κωδικός δεν ρίχνει την εγγραφή·
--   · ο λογαριασμός της έρευνας έχει «Ιδιοκτήτης+» την ημέρα 45, ο
--     συνηθισμένος όχι· το «η δοκιμή σου λήγει» φεύγει στο τέλος της δικής του·
--   · πάνω από το συνολικό ταβάνι, rate_limited.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
do $probe$
declare
  code1 text := repeat('a', 43);
  code2 text := repeat('b', 43);
  code3 text := repeat('c', 43);
  code4 text := repeat('d', 43);
  s uuid := 'e7000000-0000-4000-8000-000000000001';  -- έρευνα, ημέρα 45
  n uuid := 'e7000000-0000-4000-8000-000000000002';  -- συνηθισμένος, ημέρα 45
  r uuid := 'e7000000-0000-4000-8000-000000000003';  -- ξαναχρησιμοποιεί τον code1
  g uuid := 'e7000000-0000-4000-8000-000000000004';  -- Google, νέος
  o uuid := 'e7000000-0000-4000-8000-000000000005';  -- Google, παλιός λογαριασμός
  x uuid := 'e7000000-0000-4000-8000-000000000006';  -- άκυρος κωδικός
  e28 uuid := 'e7000000-0000-4000-8000-000000000007'; -- έρευνα, ημέρα 28
  p28 uuid := 'e7000000-0000-4000-8000-000000000008'; -- συνηθισμένος, ημέρα 28
  owner_rank int := public.plan_rank('owner');
  meta jsonb; app jsonb; err text;
begin
  -- ── Δικαιώματα ──────────────────────────────────────────────────────────
  if has_table_privilege('anon', 'public.landlord_survey', 'select')
     or has_table_privilege('authenticated', 'public.landlord_survey', 'select')
     or has_table_privilege('anon', 'public.landlord_survey', 'insert')
     or has_table_privilege('authenticated', 'public.landlord_survey', 'insert') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο πίνακας της έρευνας διαβάζεται ή γράφεται από πελάτη';
  end if;
  if has_function_privilege('anon', 'public.survey_submit(text, text, text, text, text, text[], text, text, text, text)', 'execute')
     or has_function_privilege('authenticated', 'public.survey_submit(text, text, text, text, text, text[], text, text, text, text)', 'execute') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: η survey_submit καλείται χωρίς τον ρόλο υπηρεσίας';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.landlord_survey'::regclass) then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο πίνακας της έρευνας χωρίς RLS';
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'landlord_survey'
              and (column_name like '%email%' or column_name like '%user%' or column_name like '%ip%')) then
    raise exception 'ΕΡΕΥΝΑ: ο πίνακας κρατά στοιχείο ταυτότητας (email, χρήστη ή διεύθυνση)';
  end if;
  raise notice 'probe: ο πίνακας της έρευνας μόνο για τον ρόλο υπηρεσίας, με RLS και χωρίς στοιχείο ταυτότητας';

  -- ── Απαντήσεις ──────────────────────────────────────────────────────────
  perform public.survey_submit('long', '2-3', 'long-lease', 'rules', null, array['accountant', 'sheet'], 'h1-3', 'mid', 'owner', encode(sha256(convert_to(code1, 'UTF8')), 'hex'));
  perform public.survey_submit('short', '1', 'short-declare', 'platform', 'κάτι', array['platform'], 'h4-10', 'low', 'solo', encode(sha256(convert_to(code2, 'UTF8')), 'hex'));
  perform public.survey_submit('own', '10+', 'none', null, null, array['memory'], 'h-lt1', 'zero', 'nothing', encode(sha256(convert_to(code3, 'UTF8')), 'hex'));
  perform public.survey_submit('tenant', 't-private', 'ten-refund', 'waiting', null, null, null, null, null, encode(sha256(convert_to(code4, 'UTF8')), 'hex'));
  begin
    perform public.survey_submit('tenant', 't-agent', 'ten-raise', 'late', null, array['sheet'], 'h1-3', 'low', 'solo', encode(sha256(convert_to('z', 'UTF8')), 'hex'));
    raise exception 'ΕΡΕΥΝΑ: ενοικιαστής με ερωτήσεις ιδιοκτήτη πέρασε τον περιορισμό';
  exception when check_violation then null;
  end;
  begin
    perform public.survey_submit('long', '1', 'none', 'late', null, array['sheet'], 'h1-3', 'low', 'solo', encode(sha256(convert_to('y', 'UTF8')), 'hex'));
    raise exception 'ΕΡΕΥΝΑ: «τίποτα τον τελευταίο χρόνο» με «τι σε καθυστέρησε» πέρασε τον περιορισμό';
  exception when check_violation then null;
  end;
  raise notice 'probe: οι απαντήσεις γράφονται και οι περιορισμοί κόβουν το λάθος';

  -- ── Εγγραφή με email: ο κωδικός εξαργυρώνεται, το κλειδί φεύγει ─────────
  insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data, created_at)
  values (s, 's@erevna.test', jsonb_build_object('erevna', code1, 'news', true), '{"provider":"email"}', now() - interval '45 days');
  select raw_user_meta_data, raw_app_meta_data into meta, app from auth.users where id = s;
  if meta ? 'erevna' then raise exception 'ΕΡΕΥΝΑ: ο κωδικός έμεινε στο user_metadata'; end if;
  if (meta->>'news') is distinct from 'true' then raise exception 'ΕΡΕΥΝΑ: χάθηκε άλλο κλειδί του user_metadata'; end if;
  if app->>'trial' is distinct from 'erevna' or app->>'provider' is distinct from 'email' then
    raise exception 'ΕΡΕΥΝΑ: το app_metadata δεν πήρε την πηγή ή έχασε τα δικά του (%)', app;
  end if;
  if (select redeemed_at from public.landlord_survey where code_hash = encode(sha256(convert_to(code1, 'UTF8')), 'hex')) is null then
    raise exception 'ΕΡΕΥΝΑ: η απάντηση δεν σημειώθηκε εξαργυρωμένη';
  end if;
  raise notice 'probe: η εγγραφή εξαργυρώνει τον κωδικό, γράφει app_metadata.trial και σβήνει το κλειδί';

  -- ── Το επίπεδο πρόσβασης την ημέρα 45 ───────────────────────────────────
  insert into auth.users (id, email, created_at) values (n, 'n@erevna.test', now() - interval '45 days');
  if public.trial_days_for(s) <> public.survey_trial_days() or public.trial_days_for(n) <> public.trial_days() then
    raise exception 'ΕΡΕΥΝΑ: trial_days_for δίνει % και %', public.trial_days_for(s), public.trial_days_for(n);
  end if;
  if public.user_plan_rank(s) < owner_rank then raise exception 'ΕΡΕΥΝΑ: ο λογαριασμός της έρευνας έχασε τη δοκιμή την ημέρα 45'; end if;
  if public.user_plan_rank(n) >= owner_rank then raise exception 'ΕΡΕΥΝΑ: ο συνηθισμένος λογαριασμός κρατά δοκιμή την ημέρα 45'; end if;
  raise notice 'probe: την ημέρα 45 η έρευνα έχει «Ιδιοκτήτης+», ο συνηθισμένος όχι';

  -- ── Μία φορά ────────────────────────────────────────────────────────────
  insert into auth.users (id, email, raw_user_meta_data) values (r, 'r@erevna.test', jsonb_build_object('erevna', code1));
  if (select raw_app_meta_data->>'trial' from auth.users where id = r) is not null then
    raise exception 'ΕΡΕΥΝΑ: ο ίδιος κωδικός έδωσε δεύτερη δοκιμή';
  end if;
  raise notice 'probe: ο κωδικός δεν εξαργυρώνεται δεύτερη φορά';

  -- ── Άκυρος κωδικός: η εγγραφή περνά, χωρίς δοκιμή, χωρίς κλειδί ─────────
  insert into auth.users (id, email, raw_user_meta_data) values (x, 'x@erevna.test', '{"erevna":"1"}');
  select raw_user_meta_data, raw_app_meta_data into meta, app from auth.users where id = x;
  if meta ? 'erevna' or coalesce(app->>'trial', '') <> '' then raise exception 'ΕΡΕΥΝΑ: ο άκυρος κωδικός άφησε ίχνος ή έδωσε δοκιμή'; end if;
  raise notice 'probe: άκυρος κωδικός δεν ρίχνει την εγγραφή';

  -- ── Google: ο κωδικός έρχεται με ενημέρωση, μόνο σε νέο λογαριασμό ───────
  insert into auth.users (id, email, raw_user_meta_data) values (g, 'g@erevna.test', '{}');
  update auth.users set raw_user_meta_data = raw_user_meta_data || jsonb_build_object('erevna', code2) where id = g;
  if (select raw_app_meta_data->>'trial' from auth.users where id = g) is distinct from 'erevna' then
    raise exception 'ΕΡΕΥΝΑ: η επιστροφή από Google δεν εξαργύρωσε τον κωδικό';
  end if;
  insert into auth.users (id, email, raw_user_meta_data, created_at) values (o, 'o@erevna.test', '{}', now() - interval '3 days');
  update auth.users set raw_user_meta_data = raw_user_meta_data || jsonb_build_object('erevna', code3) where id = o;
  if (select raw_app_meta_data->>'trial' from auth.users where id = o) is not null then
    raise exception 'ΕΡΕΥΝΑ: ο κωδικός παρέτεινε παλιό λογαριασμό';
  end if;
  if (select raw_user_meta_data ? 'erevna' from auth.users where id = o) then raise exception 'ΕΡΕΥΝΑ: ο κωδικός έμεινε στον παλιό λογαριασμό'; end if;
  if (select redeemed_at from public.landlord_survey where code_hash = encode(sha256(convert_to(code3, 'UTF8')), 'hex')) is not null then
    raise exception 'ΕΡΕΥΝΑ: ο παλιός λογαριασμός ξόδεψε τον κωδικό';
  end if;
  raise notice 'probe: η επιστροφή από Google εξαργυρώνει μόνο σε λογαριασμό μίας ημέρας';

  -- ── Ληγμένος κωδικός ────────────────────────────────────────────────────
  update public.landlord_survey set created_at = now() - make_interval(days => public.survey_code_days() + 1)
   where code_hash = encode(sha256(convert_to(code4, 'UTF8')), 'hex');
  insert into auth.users (id, email, raw_user_meta_data) values ('e7000000-0000-4000-8000-000000000009', 'l@erevna.test', jsonb_build_object('erevna', code4));
  if (select raw_app_meta_data->>'trial' from auth.users where id = 'e7000000-0000-4000-8000-000000000009') is not null then
    raise exception 'ΕΡΕΥΝΑ: ληγμένος κωδικός έδωσε δοκιμή';
  end if;
  raise notice 'probe: ο κωδικός λήγει μετά από survey_code_days() ημέρες';

  -- ── Το «η δοκιμή σου λήγει» στο τέλος της δικής του δοκιμής ─────────────
  insert into auth.users (id, email, email_confirmed_at, created_at, raw_app_meta_data) values
    (e28, 'e28@erevna.test', now(), now() - interval '28 days', '{"trial":"erevna"}'),
    (p28, 'p28@erevna.test', now(), now() - interval '28 days', '{}');
  perform public.trial_ending_enqueue();
  if exists (select 1 from public.email_outbox where dedup_key = 'trial_ending:' || e28) then
    raise exception 'ΕΡΕΥΝΑ: ο λογαριασμός των εξήντα ημερών πήρε «η δοκιμή σου λήγει» την ημέρα 28';
  end if;
  if not exists (select 1 from public.email_outbox where dedup_key = 'trial_ending:' || p28) then
    raise exception 'ΕΡΕΥΝΑ: ο συνηθισμένος λογαριασμός έχασε το «η δοκιμή σου λήγει»';
  end if;
  update auth.users set created_at = now() - make_interval(days => public.survey_trial_days() - 2) where id = e28;
  perform public.trial_ending_enqueue();
  if (select (params->>'trialDaysLeft')::int from public.email_outbox where dedup_key = 'trial_ending:' || e28) is distinct from 2 then
    raise exception 'ΕΡΕΥΝΑ: στο τέλος των εξήντα ημερών το email δεν έφυγε με 2 ημέρες';
  end if;
  raise notice 'probe: το «η δοκιμή σου λήγει» φεύγει στο τέλος της δοκιμής κάθε λογαριασμού';

  -- ── Το συνολικό ταβάνι ──────────────────────────────────────────────────
  insert into public.landlord_survey (segment, profile, last_task, friction, tools, hours, spend, wtp, code_hash)
  select 'long', '1', 'long-late', 'late', array['paper'], 'h1-3', 'zero', 'nothing', encode(sha256(convert_to('fill' || i, 'UTF8')), 'hex')
    from generate_series(1, 300) i;
  begin
    perform public.survey_submit('long', '1', 'long-late', 'waiting', null, array['paper'], 'h1-3', 'zero', 'nothing', encode(sha256(convert_to('over', 'UTF8')), 'hex'));
    raise exception 'ΕΡΕΥΝΑ: η 301η απάντηση στα δέκα λεπτά πέρασε';
  exception when raise_exception then
    get stacked diagnostics err = message_text;
    if err <> 'rate_limited' then raise; end if;
  end;
  raise notice 'probe: πάνω από το συνολικό ταβάνι, rate_limited';
end
$probe$;
rollback;
