-- ═══════════════════════════════════════════════════════════════════════════
--  ΤΟ ΟΡΙΟ ΤΟΥ «ΕΛΕΓΧΟΥ ΣΥΝΔΕΣΗΣ» myDATA (20261208100000)
-- ─────────────────────────────────────────────────────────────────────────
--  Μέτρο ασφαλείας (απόφαση ιδιοκτήτη 8/12/2026): ο έλεγχος δεν γίνεται
--  μαντείο για κλεμμένα κλειδιά της ΑΑΔΕ. Ρωτά το ίδιο το Postgres:
--    · η 6η δοκιμή μέσα στην ώρα αρνείται, με την ώρα που ξαναδοκιμάζει
--    · το 4ο διαφορετικό όνομα μέσα στο εικοσιτετράωρο αρνείται· ξανά ένα
--      από τα τρία ονόματα επιτρέπεται (μέσα στο όριο της ώρας)
--    · το όριο είναι ανά χρήστη: ο άλλος δεν επηρεάζεται
--    · η άρνηση δεν μετράται (δεν σπρώχνει το παράθυρο)
--    · γραμμές παλιότερες των 48 ωρών σβήνονται· όσες δεν είναι μένουν
--    · ο πίνακας δεν φαίνεται σε χρήστη (anon, authenticated) και η
--      συνάρτηση τρέχει μόνο με τον ρόλο υπηρεσίας
--    · μόνο κατακερματισμός 64 δεκαεξαδικών, τίποτα άλλο
--  Σε συναλλαγή που αναιρείται. Κάθε αποτυχία σηκώνει exception.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;

do $probe$ begin
  insert into auth.users(id, email) values
    ('7e000000-0000-4000-8000-0000000000a1', 'a@mydata-gate.test'),
    ('7e000000-0000-4000-8000-0000000000b2', 'b@mydata-gate.test');
end $probe$;

-- ── 1. ΤΟ ΟΡΙΟ ΤΗΣ ΩΡΑΣ ───────────────────────────────────────────────────
do $probe$
declare
  a uuid := '7e000000-0000-4000-8000-0000000000a1';
  h text := repeat('a', 64);
  r json; i int;
begin
  for i in 1..5 loop
    r := public.mydata_test_gate(a, h, 5, 3);
    if not (r->>'allowed')::boolean then raise exception 'ΟΡΙΟ ΩΡΑΣ: η δοκιμή % αρνήθηκε ενώ χωράει: %', i, r; end if;
  end loop;
  r := public.mydata_test_gate(a, h, 5, 3);
  if (r->>'allowed')::boolean or r->>'reason' is distinct from 'attempts' then raise exception 'ΟΡΙΟ ΩΡΑΣ: η 6η δοκιμή πέρασε: %', r; end if;
  if (r->>'retry_at')::timestamptz <= now() or (r->>'retry_at')::timestamptz > now() + interval '1 hour 1 minute' then
    raise exception 'ΟΡΙΟ ΩΡΑΣ: η ώρα ξαναδοκιμής εκτός ώρας: %', r;
  end if;
  if (select count(*) from private.mydata_test_attempts where user_id = a) <> 5 then
    raise exception 'ΟΡΙΟ ΩΡΑΣ: η άρνηση μετρήθηκε και σπρώχνει το παράθυρο';
  end if;
  -- Ο άλλος χρήστης δεν επηρεάζεται.
  r := public.mydata_test_gate('7e000000-0000-4000-8000-0000000000b2', h, 5, 3);
  if not (r->>'allowed')::boolean then raise exception 'ΟΡΙΟ ΩΡΑΣ: το όριο του Α χτύπησε τον Β: %', r; end if;
  -- Μια δοκιμή που βγήκε από την ώρα ελευθερώνει θέση.
  update private.mydata_test_attempts set at = now() - interval '61 minutes'
   where id = (select min(id) from private.mydata_test_attempts where user_id = a);
  r := public.mydata_test_gate(a, h, 5, 3);
  if not (r->>'allowed')::boolean then raise exception 'ΟΡΙΟ ΩΡΑΣ: δεν ελευθερώθηκε θέση μετά την ώρα: %', r; end if;
  raise notice 'probe: 5 δοκιμές την ώρα, η 6η αρνείται με ώρα, ανά χρήστη, η άρνηση δεν μετράται';
end $probe$;

-- ── 2. ΤΑ ΟΝΟΜΑΤΑ ΤΟΥ ΕΙΚΟΣΙΤΕΤΡΑΩΡΟΥ ────────────────────────────────────
do $probe$
declare
  b uuid := '7e000000-0000-4000-8000-0000000000b2';
  r json;
begin
  delete from private.mydata_test_attempts where user_id = b;
  r := public.mydata_test_gate(b, repeat('1', 64), 5, 3);
  r := public.mydata_test_gate(b, repeat('2', 64), 5, 3);
  r := public.mydata_test_gate(b, repeat('3', 64), 5, 3);
  if not (r->>'allowed')::boolean then raise exception 'ΟΝΟΜΑΤΑ: το 3ο όνομα αρνήθηκε: %', r; end if;
  r := public.mydata_test_gate(b, repeat('4', 64), 5, 3);
  if (r->>'allowed')::boolean or r->>'reason' is distinct from 'names' then raise exception 'ΟΝΟΜΑΤΑ: το 4ο όνομα πέρασε: %', r; end if;
  if r->>'retry_at' is null then raise exception 'ΟΝΟΜΑΤΑ: άρνηση χωρίς ώρα ξαναδοκιμής: %', r; end if;
  -- Το ίδιο όνομα ξανά επιτρέπεται (μέσα στο όριο της ώρας: 4η δοκιμή).
  r := public.mydata_test_gate(b, repeat('1', 64), 5, 3);
  if not (r->>'allowed')::boolean then raise exception 'ΟΝΟΜΑΤΑ: γνωστό όνομα αρνήθηκε: %', r; end if;
  -- Το πρώτο όνομα βγαίνει από το εικοσιτετράωρο: το νέο χωράει.
  update private.mydata_test_attempts set at = now() - interval '25 hours' where user_id = b and name_hash = repeat('1', 64);
  update private.mydata_test_attempts set at = now() - interval '2 hours' where user_id = b and name_hash <> repeat('1', 64);
  r := public.mydata_test_gate(b, repeat('4', 64), 5, 3);
  if not (r->>'allowed')::boolean then raise exception 'ΟΝΟΜΑΤΑ: δεν ελευθερώθηκε θέση μετά το εικοσιτετράωρο: %', r; end if;
  raise notice 'probe: 3 ονόματα το εικοσιτετράωρο, το 4ο αρνείται με ώρα, το γνωστό όνομα επιτρέπεται';
end $probe$;

-- ── 3. ΚΑΘΑΡΙΣΜΑ ΚΑΙ ΜΟΡΦΗ ───────────────────────────────────────────────
do $probe$
declare a uuid := '7e000000-0000-4000-8000-0000000000a1'; n int;
begin
  insert into private.mydata_test_attempts (user_id, name_hash, at) values (a, repeat('9', 64), now() - interval '49 hours');
  perform public.mydata_test_cleanup();
  select count(*) into n from private.mydata_test_attempts where at < now() - interval '48 hours';
  if n <> 0 then raise exception 'ΚΑΘΑΡΙΣΜΑ: έμειναν % γραμμές παλιότερες των 48 ωρών', n; end if;
  if not exists (select 1 from private.mydata_test_attempts where user_id = a) then
    raise exception 'ΚΑΘΑΡΙΣΜΑ: έσβησε και τις πρόσφατες';
  end if;
  begin
    perform public.mydata_test_gate(a, 'user-s', 5, 3);
    raise exception 'ΜΟΡΦΗ: δέχτηκε όνομα που δεν είναι κατακερματισμός';
  exception when check_violation or raise_exception then
    if sqlerrm like 'ΜΟΡΦΗ%' then raise; end if;
  end;
  raise notice 'probe: καθαρισμός πάνω από 48 ώρες· μόνο κατακερματισμός 64 δεκαεξαδικών';
end $probe$;

-- ── 4. ΑΠΟΜΟΝΩΣΗ: ΜΟΝΟ Ο ΡΟΛΟΣ ΥΠΗΡΕΣΙΑΣ ─────────────────────────────────
select set_config('probe.uid', '7e000000-0000-4000-8000-0000000000a1', true);
do $probe$ declare r text; begin
  foreach r in array array['anon', 'authenticated'] loop
    execute format('set local role %I', r);
    begin
      perform count(*) from private.mydata_test_attempts;
      raise exception 'ΔΙΑΡΡΟΗ: ο ρόλος % διαβάζει τον πίνακα προσπαθειών', r;
    exception when insufficient_privilege then null;
    end;
    begin
      perform public.mydata_test_gate('7e000000-0000-4000-8000-0000000000a1', repeat('a', 64), 5, 3);
      raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο ρόλος % καλεί την πύλη', r;
    exception when insufficient_privilege then null;
    end;
    begin
      perform public.mydata_test_cleanup();
      raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο ρόλος % καλεί τον καθαρισμό', r;
    exception when insufficient_privilege then null;
    end;
    reset role;
  end loop;
  if not (select relrowsecurity from pg_class where oid = 'private.mydata_test_attempts'::regclass) then
    raise exception 'RLS: κλειστή στον πίνακα προσπαθειών';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'private' and tablename = 'mydata_test_attempts') then
    raise exception 'RLS: ο πίνακας προσπαθειών έχει πολιτική, ενώ πρέπει να είναι μόνο της υπηρεσίας';
  end if;
  raise notice 'probe: ο πίνακας και οι συναρτήσεις του ορίου δεν φαίνονται σε χρήστη, RLS χωρίς πολιτικές';
end $probe$;

rollback;
