-- ═══════════════════════════════════════════════════════════════════════════
--  ΤΟ ΧΩΝΙ ΤΗΣ ΑΞΙΑΣ ΜΕΤΡΑ ΜΙΑ ΦΟΡΑ ΑΝΑ ΛΟΓΑΡΙΑΣΜΟ, ΚΑΙ ΜΟΝΟ Ο ΔΙΑΚΟΜΙΣΤΗΣ ΤΟ ΔΙΑΒΑΖΕΙ (20261214120000)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα. Ο χρήστης γράφει όπως η εφαρμογή, με τη
--  `log_event` ως `authenticated` (ο χρήστης από το auth.uid(), εδώ το
--  `probe.uid`):
--   (α) η πρώτη εξαγωγή Ε2 και η εγγραφή γράφονται μία φορά ανά λογαριασμό,
--       όσες φορές κι αν σταλούν, χωρίς σφάλμα·
--   (β) η ερώτηση στη Νόα ΔΕΝ περιορίζεται: κάθε ερώτηση μένει γραμμή·
--   (γ) η `metrics_value_funnel` μετρά ΛΟΓΑΡΙΑΣΜΟΥΣ: δύο `property_added` του
--       ίδιου λογαριασμού είναι ένας στο «Ακίνητο»· όποιος κατέβασε Ε2 είναι
--       και στο «Ακίνητο»· οι επισκέψεις είναι το βήμα 'view' του signup_funnel.
--       Ελέγχεται η ΔΙΑΦΟΡΑ πριν και μετά, ώστε άλλα δεδομένα της βάσης να μη
--       μετρούν·
--   (δ) ο περιηγητής (anon, authenticated) δεν διαβάζει κανένα γεγονός, ούτε
--       δικό του ούτε ξένο, ακόμη και με GRANT στον πίνακα (η RLS δεν έχει
--       permissive πολιτική), και δεν εκτελεί τη `metrics_value_funnel`.
-- ═══════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP 1
reset role;
begin;

create temp table probe_before on commit drop as
  select * from public.metrics_value_funnel(1);

insert into auth.users(id, email) values
  ('fe000000-0000-4000-8000-00000000000a', 'a@funnel.test'),
  ('fe000000-0000-4000-8000-00000000000b', 'b@funnel.test');

-- ── Ο Α όπως η εφαρμογή: δύο φορές το καθένα (λήψη ξανά, ακίνητο μετά από διαγραφή)
set local role authenticated;
select set_config('probe.uid', 'fe000000-0000-4000-8000-00000000000a', true);
do $probe$
begin
  for i in 1..2 loop
    perform public.log_event('signed_up', '{}'::jsonb);
    perform public.log_event('property_added', '{"count":1}'::jsonb);
    perform public.log_event('e2_exported', '{"properties":1}'::jsonb);
    perform public.log_event('assistant_asked', '{"source":"typed"}'::jsonb);
  end loop;
end $probe$;

-- ── Ο Β κατέβασε Ε2 χωρίς γεγονός ακινήτου (πέρασε δύο μαζί και τα έσβησε)
select set_config('probe.uid', 'fe000000-0000-4000-8000-00000000000b', true);
do $probe$
begin
  perform public.log_event('signed_up', '{}'::jsonb);
  perform public.log_event('second_property_added', '{"count":2}'::jsonb);
  perform public.log_event('e2_exported', '{"properties":2}'::jsonb);
end $probe$;

-- ── (δ) ο περιηγητής δεν διαβάζει γεγονότα, ούτε τα δικά του
do $probe$
declare n int;
begin
  -- Χωρίς δικαίωμα ή χωρίς γραμμή: και τα δύο κλείνουν. Το rls-probe δίνει
  -- επίτηδες GRANT σε όλους τους πίνακες, οπότε εδώ κόβει η RLS.
  begin
    select count(*) into n from public.product_events;
    if n > 0 then raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο authenticated διάβασε % γεγονότα', n; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.metrics_value_funnel(1);
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο authenticated εκτέλεσε το χωνί';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: ο authenticated δεν διαβάζει γεγονότα ούτε εκτελεί το χωνί';
end $probe$;
reset role;

set local role anon;
do $probe$
declare n int;
begin
  -- Χωρίς δικαίωμα ή χωρίς γραμμή: και τα δύο κλείνουν. Το rls-probe δίνει
  -- επίτηδες GRANT σε όλους τους πίνακες, οπότε εδώ κόβει η RLS.
  begin
    select count(*) into n from public.product_events;
    if n > 0 then raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο anon διάβασε % γεγονότα', n; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.metrics_value_funnel(1);
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο anon εκτέλεσε το χωνί';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: ο anon δεν διαβάζει γεγονότα ούτε εκτελεί το χωνί';
end $probe$;
reset role;

do $probe$
declare
  a uuid := 'fe000000-0000-4000-8000-00000000000a';
  b uuid := 'fe000000-0000-4000-8000-00000000000b';
  n int;
  r record;
  p record;
begin
  -- (α)
  for r in select e, (select count(*) from public.product_events x where x.user_id = a and x.event = e) as c
             from unnest(array['signed_up', 'e2_exported']) e loop
    if r.c <> 1 then raise exception 'ΔΙΠΛΟΤΥΠΟ: % γράφτηκε % φορές για τον ίδιο λογαριασμό', r.e, r.c; end if;
  end loop;
  raise notice 'probe: εγγραφή και πρώτο Ε2 μία φορά ανά λογαριασμό';

  -- (β)
  select count(*) into n from public.product_events where user_id = a and event = 'assistant_asked';
  if n <> 2 then raise exception 'ΑΠΩΛΕΙΑ: οι ερωτήσεις στη Νόα έγιναν % αντί για 2', n; end if;
  raise notice 'probe: κάθε ερώτηση στη Νόα μένει γραμμή';

  -- (γ) τρία ανοίγματα της σελίδας εγγραφής σήμερα
  insert into public.signup_funnel as f (day, step, source, in_app, mobile, n)
    values ((now() at time zone 'Europe/Athens')::date, 'view', 'direct', false, false, 3)
    on conflict on constraint signup_funnel_pkey do update set n = f.n + 3;
  select * into p from probe_before limit 1;
  select * into r from public.metrics_value_funnel(1) limit 1;
  if (r.visits - p.visits, r.signups - p.signups, r.with_property - p.with_property,
      r.e2_exported - p.e2_exported, r.asked_noa - p.asked_noa) <> (3, 2, 2, 2, 1) then
    raise exception 'ΧΩΝΙ: διαφορά (%, %, %, %, %), θέλει (3, 2, 2, 2, 1): επισκέψεις, εγγραφές, ακίνητο, Ε2, Νόα',
      r.visits - p.visits, r.signups - p.signups, r.with_property - p.with_property,
      r.e2_exported - p.e2_exported, r.asked_noa - p.asked_noa;
  end if;
  raise notice 'probe: το χωνί της αξίας μετρά λογαριασμούς, όχι γραμμές';
end $probe$;
rollback;
