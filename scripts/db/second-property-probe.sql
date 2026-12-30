-- ═══════════════════════════════════════════════════════════════════════════
--  ΤΟ ΔΕΥΤΕΡΟ ΑΚΙΝΗΤΟ ΘΕΛΕΙ ΣΥΝΔΡΟΜΗ ΚΑΙ ΣΤΗ ΔΟΚΙΜΗ (20261230200000)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα. Το ρολόι δεν αλλάζει, οπότε για τον νέο
--  λογαριασμό η ημερομηνία του κανόνα πάει μία ώρα πίσω ΜΟΝΟ μέσα στη συναλλαγή.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
do $probe$
declare
  palios uuid := 'e8000000-0000-4000-8000-000000000001';  -- σε δοκιμή, πριν από τον κανόνα
  neos   uuid := 'e8000000-0000-4000-8000-000000000002';  -- σε δοκιμή, μετά τον κανόνα
  syndr  uuid := 'e8000000-0000-4000-8000-000000000003';  -- νέος με συνδρομή
  thesi  uuid := 'e8000000-0000-4000-8000-000000000004';  -- νέος με θέση από πρόσκληση
  k uuid;
begin
  if public.trial_one_property_from() <> timestamptz '2026-12-31 22:00:00+00' then
    raise exception 'ΔΕΥΤΕΡΟ ΑΚΙΝΗΤΟ: ο κανόνας ξεκινά %', public.trial_one_property_from();
  end if;
  create or replace function public.trial_one_property_from() returns timestamptz language sql stable set search_path = ''
    as 'select now() - interval ''1 hour''';

  insert into auth.users (id, email, email_confirmed_at, created_at) values
    (palios, 'palios@deftero.test', now(), now() - interval '2 days'),
    (neos,   'neos@deftero.test',   now(), now()),
    (syndr,  'syndr@deftero.test',  now(), now()),
    (thesi,  'thesi@deftero.test',  now(), now());
  insert into public.billing_profiles (user_id) values (palios), (neos), (syndr), (thesi) on conflict (user_id) do nothing;
  update public.billing_profiles set plan = 'owner', subscription_status = 'active', trial_used_at = now() where user_id = syndr;
  update public.billing_profiles set bonus_properties = 1, bonus_properties_until = now() + interval '30 days' where user_id = thesi;

  foreach k in array array[palios, neos, syndr, thesi] loop
    if public.user_plan_rank(k) <> public.plan_rank('owner') then
      raise exception 'ΔΕΥΤΕΡΟ ΑΚΙΝΗΤΟ: οι δυνατότητες του % άλλαξαν (βαθμός %)', k, public.user_plan_rank(k);
    end if;
    insert into public.user_properties (user_id, name) values (k, 'πρώτο');
  end loop;

  insert into public.user_properties (user_id, name) values (palios, 'δεύτερο'), (syndr, 'δεύτερο'), (thesi, 'δεύτερο');
  begin
    insert into public.user_properties (user_id, name) values (neos, 'δεύτερο');
    raise exception 'ΔΕΥΤΕΡΟ ΑΚΙΝΗΤΟ: νέος λογαριασμός σε δοκιμή έβαλε δεύτερο χωρίς συνδρομή';
  exception when others then
    if sqlerrm not like 'PROPERTY_LIMIT%' then raise; end if;
  end;
  begin
    insert into public.user_properties (user_id, name) values (thesi, 'τρίτο');
    raise exception 'ΔΕΥΤΕΡΟ ΑΚΙΝΗΤΟ: η θέση από πρόσκληση μέτρησε διπλά';
  exception when others then
    if sqlerrm not like 'PROPERTY_LIMIT%' then raise; end if;
  end;
  if has_function_privilege('authenticated', 'private.plan_rank_of(uuid, boolean)', 'execute') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: η private.plan_rank_of καλείται από πελάτη';
  end if;
  raise notice 'probe: ο νέος λογαριασμός βάζει δεύτερο ακίνητο μόνο με συνδρομή ή θέση, ο παλιός όπως πριν';
end $probe$;
rollback;
