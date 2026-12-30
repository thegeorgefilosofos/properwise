-- ═══════════════════════════════════════════════════════════════════════════
--  Η ΑΠΟΜΟΝΩΣΗ ΤΩΝ ΔΕΔΟΜΕΝΩΝ, ΔΟΚΙΜΑΣΜΕΝΗ ΚΑΙ ΟΧΙ ΥΠΟΤΙΘΕΜΕΝΗ
-- ─────────────────────────────────────────────────────────────────────────
--  ΤΟ ΚΕΝΟ ΠΟΥ ΚΛΕΙΝΕΙ. Το db-replay.sh έγραφε στα σχόλιά του, τίμια, «δεν
--  ελέγχει συμπεριφορά RLS». Πέντε φύλακες διαβάζουν τις πολιτικές ως ΚΕΙΜΕΝΟ:
--  ότι υπάρχουν, ότι είναι τυλιγμένες σε select, ότι καλύπτουν κάθε πίνακα.
--  Κανένας δεν ρώτησε ποτέ το ίδιο το Postgres «βλέπει ο Α τα δεδομένα του Β;».
--
--  Για ένα SaaS πολλών πελατών αυτή είναι Η ερώτηση. Αν η απάντηση γίνει ποτέ
--  «ναι», δεν υπάρχει προϊόν: υπάρχει διαρροή προσωπικών και φορολογικών
--  δεδομένων, με ό,τι αυτό σημαίνει για τον ιδιοκτήτη και για εμάς.
--
--  ΠΩΣ ΓΙΝΕΤΑΙ ΑΛΗΘΙΝΟ. Το `auth.uid()` της σκαλωσιάς επιστρέφει null, δηλαδή
--  «κανένας συνδεδεμένος». Εδώ ξαναγράφεται ώστε να διαβάζει μεταβλητή
--  συνεδρίας, ακριβώς όπως το πραγματικό διαβάζει το JWT. Ύστερα το σενάριο
--  ΑΛΛΑΖΕΙ ΡΟΛΟ σε `authenticated` — τον ρόλο που χρησιμοποιεί κάθε αίτημα του
--  browser — και ρωτά τη βάση σαν να ήταν ο χρήστης.
--
--  ΚΑΘΕ ΕΛΕΓΧΟΣ ΣΚΑΕΙ ΤΟ ΣΕΝΑΡΙΟ ΟΤΑΝ ΑΠΟΤΥΧΕΙ. Χωρίς μετρητές που μπορεί να
--  αγνοηθούν: ένα `raise exception` σταματά το ψευδώνυμο psql με ON_ERROR_STOP.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Ο συνδεδεμένος χρήστης, όπως τον ξέρει το Supabase ─────────────────────
create or replace function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('probe.uid', true), '')::uuid $$;

-- ── Και το διακριτικό του, με δεύτερο βήμα ────────────────────────────────
-- Από το 20261104150000 το μέλος λογιστικού γραφείου (κάθε λογιστής που
-- διεκδίκησε πελάτη) χρειάζεται `aal2`. Ο έλεγχος τρέχει με αυτό από την
-- αρχή· για όποιον δεν είναι μέλος δεν αλλάζει τίποτα, γιατί χωρίς συσκευή
-- περνούσε έτσι κι αλλιώς. Το τμήμα του δεύτερου βήματος πιο κάτω αλλάζει
-- ρητά το επίπεδο και το επαναφέρει σε αυτό.
create or replace function auth.jwt() returns jsonb language sql stable as
$$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
set session "request.jwt.claims" = '{"aal":"aal2"}';

-- Το Supabase δίνει στους ρόλους του API πρόσβαση στους πίνακες· η RLS είναι
-- αυτή που κόβει, όχι η έλλειψη GRANT. Η σκαλωσιά έδινε μόνο στον service_role,
-- οπότε χωρίς αυτό ο έλεγχος θα περνούσε για λάθος λόγο.
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

do $probe$
declare
  a uuid := '11111111-1111-1111-1111-111111111111';
  b uuid := '22222222-2222-2222-2222-222222222222';
  pa uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  pb uuid := 'bbbbbbbb-0000-0000-0000-000000000001';
  n int;
begin
  insert into auth.users(id, email) values (a, 'a@probe.test'), (b, 'b@probe.test');
  insert into public.user_properties(id, user_id, name) values (pa, a, 'Του Α'), (pb, b, 'Του Β');
  raise notice 'probe: δύο ιδιοκτήτες, ένα ακίνητο ο καθένας';
end $probe$;

-- ── Ο Α, συνδεδεμένος ──────────────────────────────────────────────────────
set role authenticated;
set session "probe.uid" = '11111111-1111-1111-1111-111111111111';

do $probe$
declare n int; ok boolean;
begin
  select count(*) into n from public.user_properties;
  if n <> 1 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει % ακίνητα αντί για 1', n; end if;

  select count(*) into n from public.user_properties where name = 'Του Β';
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει το ακίνητο του Β'; end if;

  -- Γράψιμο σε ξένη γραμμή: η ενημέρωση δεν πρέπει να αγγίζει τίποτα.
  update public.user_properties set name = 'Το πήρα' where user_id = '22222222-2222-2222-2222-222222222222';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α ενημέρωσε % γραμμές του Β', n; end if;

  delete from public.user_properties where user_id = '22222222-2222-2222-2222-222222222222';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α έσβησε % γραμμές του Β', n; end if;

  -- Οι στήλες του Ε2 (20261001130000): ίδια απομόνωση με τη γραμμή τους. Ο Α
  -- γράφει παροχή ρεύματος και συνιδιοκτήτες στο δικό του, όχι στου Β.
  update public.user_properties set power_supply_no = '123456789', co_owners = '[{"name":"Συνιδιοκτήτης"}]'::jsonb
   where id = 'aaaaaaaa-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'ΑΠΟΜΟΝΩΣΗ: ο Α δεν έγραψε την παροχή ρεύματος του δικού του (% γραμμές)', n; end if;
  update public.user_properties set power_supply_no = '999999999' where id = 'bbbbbbbb-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α έγραψε την παροχή ρεύματος του Β'; end if;

  -- Και δεν μπορεί να φυτέψει γραμμή ΓΙΑ τον Β (WITH CHECK).
  begin
    insert into public.user_properties(user_id, name)
      values ('22222222-2222-2222-2222-222222222222', 'Δώρο');
    raise exception 'ΔΙΑΡΡΟΗ: ο Α καταχώρησε ακίνητο στο όνομα του Β';
  exception
    when insufficient_privilege then null;   -- αυτό ακριβώς περιμένουμε
    when others then
      if sqlerrm like 'ΔΙΑΡΡΟΗ%' then raise; end if;
      -- Το όριο ακινήτων του πλάνου χτυπά πριν την RLS σε κάποιες διαδρομές:
      -- και αυτό είναι άρνηση, όχι επιτυχία.
      if sqlerrm not like 'PROPERTY_LIMIT%' then raise; end if;
  end;

  raise notice 'probe: ο Α βλέπει μόνο τα δικά του και δεν γράφει σε ξένα';
end $probe$;

-- ── Ο ανώνυμος επισκέπτης ──────────────────────────────────────────────────
set role anon;
set session "probe.uid" = '';

do $probe$
declare n int;
begin
  select count(*) into n from public.user_properties;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ανώνυμος βλέπει % ακίνητα', n; end if;
  raise notice 'probe: ο ανώνυμος δεν βλέπει τίποτα';
end $probe$;

reset role;

-- ── Ο ΧΩΡΟΣ ΤΟΥ ΛΟΓΙΣΤΗ ΔΕΙΧΝΕΙ ΜΟΝΟ ΟΣΟΥΣ ΤΟΝ ΕΞΟΥΣΙΟΔΟΤΗΣΑΝ ────────────
-- Ο λογιστής βλέπει δεδομένα ΞΕΝΟΥ λογαριασμού μέσα από συνάρτηση που
-- παρακάμπτει την RLS. Αν ο έλεγχος σύνδεσης μέσα σε αυτήν λείψει ή σπάσει,
-- ένας λογαριασμός βλέπει ολόκληρη τη βάση. Εδώ δοκιμάζεται σαν επίθεση.
set role authenticated;
set session "probe.uid" = '22222222-2222-2222-2222-222222222222';

do $probe$
declare
  a uuid := '11111111-1111-1111-1111-111111111111';
  b uuid := '22222222-2222-2222-2222-222222222222';
  res json;
  n int;
begin
  -- Ο Β, χωρίς καμία σύνδεση, δεν βλέπει κανέναν πελάτη.
  res := public.accountant_clients_overview(2026);
  if json_array_length(res) <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: ασύνδετος λογιστής βλέπει % πελάτες', json_array_length(res);
  end if;

  -- Και δεν μπορεί να ζητήσει τίποτα από τον Α.
  res := public.accountant_request_item(a, 'Εκκαθαριστικό ΕΝΦΙΑ', null);
  if (res->>'ok')::boolean then
    raise exception 'ΔΙΑΡΡΟΗ: ασύνδετος λογιστής υπέβαλε αίτημα σε ξένο ιδιοκτήτη';
  end if;

  -- Ούτε με πλαστό token.
  res := public.accountant_claim('δεν-υπάρχει-τέτοιο-token');
  if (res->>'ok')::boolean then
    raise exception 'ΔΙΑΡΡΟΗ: άκυρο token έγινε δεκτό';
  end if;

  raise notice 'probe: ασύνδετος λογιστής δεν βλέπει και δεν ζητά τίποτα';
end $probe$;

reset role;

-- Τώρα ο Α τον εξουσιοδοτεί και μόνο τότε ανοίγει η πόρτα.
do $probe$
declare
  a uuid := '11111111-1111-1111-1111-111111111111';
  b uuid := '22222222-2222-2222-2222-222222222222';
begin
  insert into public.accountant_links (user_id, token, active) values (a, 'probe-token-α', true)
  on conflict do nothing;
end $probe$;

set role authenticated;
set session "probe.uid" = '22222222-2222-2222-2222-222222222222';

do $probe$
declare
  a uuid := '11111111-1111-1111-1111-111111111111';
  res json;
  row json;
begin
  res := public.accountant_claim('probe-token-α');
  if not (res->>'ok')::boolean then
    raise exception 'Η σύνδεση με έγκυρο token απέτυχε: %', res->>'reason';
  end if;

  res := public.accountant_clients_overview(2026);
  if json_array_length(res) <> 1 then
    raise exception 'Ο λογιστής έπρεπε να βλέπει έναν πελάτη, βλέπει %', json_array_length(res);
  end if;
  row := res->0;
  if (row->>'ownerId')::uuid <> a then
    raise exception 'Λάθος ιδιοκτήτης στη λίστα';
  end if;
  if (row->>'properties')::int <> 1 then
    raise exception 'Ο λογιστής βλέπει % ακίνητα αντί για 1', row->>'properties';
  end if;

  -- Το αίτημα περνά τώρα και το δεύτερο ίδιο δεν διπλογράφεται.
  res := public.accountant_request_item(a, 'Εκκαθαριστικό ΕΝΦΙΑ', 'Για τη δήλωση');
  if not (res->>'ok')::boolean then raise exception 'Το αίτημα απέτυχε: %', res->>'reason'; end if;
  res := public.accountant_request_item(a, 'Εκκαθαριστικό ΕΝΦΙΑ', 'Ξανά');
  if not (res->>'existing')::boolean then
    raise exception 'Το ίδιο αίτημα γράφτηκε δεύτερη φορά';
  end if;

  raise notice 'probe: με εξουσιοδότηση, ο λογιστής βλέπει έναν πελάτη και ζητά μία φορά';
end $probe$;

-- Και ο ΤΡΙΤΟΣ, που δεν τον εξουσιοδότησε κανείς, εξακολουθεί να μη βλέπει.
set session "probe.uid" = '33333333-3333-3333-3333-333333333333';
do $probe$
declare res json;
begin
  res := public.accountant_clients_overview(2026);
  if json_array_length(res) <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: τρίτος λογιστής βλέπει % πελάτες', json_array_length(res);
  end if;
  -- Και δεν διαβάζει τα αιτήματα των άλλων: η RLS του πίνακα το κόβει.
  perform 1 from public.accountant_requests;
  if (select count(*) from public.accountant_requests) <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: τρίτος βλέπει αιτήματα άλλων';
  end if;
  raise notice 'probe: τρίτος λογιστής δεν βλέπει ούτε πελάτες ούτε αιτήματα';
end $probe$;

reset role;

-- ── ΚΑΙ ΟΙ ΒΟΗΘΟΙ ΤΗΣ RLS ΔΕΝ ΕΙΝΑΙ ΠΙΑ ΕΚΤΕΘΕΙΜΕΝΟΙ ──────────────────────
-- Ο έλεγχος ασφαλείας της Supabase βρήκε έντεκα εσωτερικές συναρτήσεις που
-- εκτελούνταν μέσω `/rest/v1/rpc/...`. Δεν τις καλεί ποτέ η εφαρμογή· τις
-- καλούν ΟΙ ΠΟΛΙΤΙΚΕΣ. Μετακινήθηκαν σε ιδιωτικό σχήμα. Ο έλεγχος από πάνω
-- απέδειξε ότι οι πολιτικές συνεχίζουν να δουλεύουν· εδώ επιβεβαιώνεται ότι
-- καμία τους δεν έμεινε πίσω στο `public`.
do $probe$
declare leaked text;
begin
  select string_agg(p.proname, ', ' order by p.proname) into leaked
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('owns_parent_property', 'owns_portal_token', 'is_active_portal_token',
                       'is_active_org_member', 'is_org_owner', 'member_sees_property',
                       'member_sees_financials', 'org_owner_ids', 'org_editor_owner_ids');
  if leaked is not null then
    raise exception 'ΕΚΘΕΣΗ: οι βοηθοί της RLS είναι ακόμη στο public και καλούνται μέσω RPC: %', leaked;
  end if;
  raise notice 'probe: κανένας βοηθός της RLS δεν είναι εκτεθειμένος';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
--  9. Η ΔΙΑΔΡΟΜΗ ΤΟΥ `text`, ΠΟΥ ΔΕΝ ΠΕΡΝΟΥΣΕ ΑΠΟ ΠΟΥΘΕΝΑ
-- ─────────────────────────────────────────────────────────────────────────
--  ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΕΦΤΑΣΕ ΣΤΟΝ ΧΡΗΣΤΗ. Τρεις βοηθοί έχουν δύο υπερφορτώσεις,
--  `uuid` και `text`. Η `text` δεν κάνει τη δουλειά — ελέγχει τη μορφή και
--  καλεί την `uuid`, ΡΗΤΑ σχηματισμένη ως `public.…`. Όταν οι βοηθοί
--  μετακινήθηκαν στο `private`, το σώμα συνέχισε να δείχνει στο άδειο σχήμα:
--  κάθε εγγραφή σε πίνακα με `property_id text` έσκαγε με 42883.
--
--  Ο έλεγχος από πάνω δοκιμάζει `user_properties`, όπου το αναγνωριστικό είναι
--  `uuid`. Η διαδρομή `text` δεν αγγιζόταν. Εδώ αγγίζεται.
do $probe$
declare v boolean;
begin
  perform set_config('probe.uid', '11111111-1111-1111-1111-111111111111', false);
  set local role authenticated;

  -- Και οι τρεις υπερφορτώσεις κειμένου εκτελούνται. Αν κάποια δείχνει σε
  -- διεύθυνση που άδειασε, εδώ σκάει με undefined_function.
  select private.owns_parent_property('22222222-2222-2222-2222-222222222222'::text) into v;
  select private.member_sees_property('22222222-2222-2222-2222-222222222222'::text) into v;
  select private.member_sees_financials('22222222-2222-2222-2222-222222222222'::text) into v;

  -- Και η ανεκτική διαδρομή: ό,τι δεν είναι uuid περνά, γιατί ιστορικά
  -- κάποιοι πίνακες κρατούν εκεί ελεύθερο κείμενο.
  select private.member_sees_property('όχι-uuid') into v;
  if v is not true then
    raise exception 'Η ανεκτική διαδρομή του text έπαψε να επιτρέπει μη-uuid';
  end if;

  reset role;
  raise notice 'probe: και οι τρεις υπερφορτώσεις κειμένου εκτελούνται';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 10. Η ΕΓΓΥΗΣΗ ΤΗΣ ΔΙΑΓΡΑΦΗΣ ΕΙΝΑΙ ΔΗΛΩΤΙΚΗ, ΟΧΙ ΔΙΑΔΙΚΑΣΤΙΚΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΤΙ ΑΛΛΑΞΕ ΚΑΙ ΓΙΑΤΙ ΓΡΑΦΤΗΚΕ ΞΑΝΑ ΑΥΤΟΣ Ο ΕΛΕΓΧΟΣ. Ωσπου το `property_id` να
-- γίνει `uuid`, δεν μπορούσαν να μπουν ξένα κλειδιά, οπότε το σβήσιμο ακινήτου
-- κρεμόταν από σκανδάλη που έσβηνε δέκα πίνακες με το χέρι. Μια λίστα δέκα
-- ονομάτων μέσα σε συνάρτηση ξεχνά τον ενδέκατο πίνακα σιωπηλά.
--
-- Τώρα η εγγύηση είναι είκοσι τέσσερα ξένα κλειδιά `on delete cascade` και η
-- σκανδάλη έφυγε. Ο έλεγχος ελέγχει το ΑΠΟΤΕΛΕΣΜΑ, όχι τον μηχανισμό: αν
-- κάποτε αλλάξει ξανά ο τρόπος, ο έλεγχος συνεχίζει να έχει νόημα.
--
-- ΤΟ ΚΟΣΤΟΣ ΤΗΣ ΑΠΟΤΥΧΙΑΣ ΤΟΥ: ο ιδιοκτήτης πατά «Διαγραφή ακινήτου», η οθόνη
-- λέει ότι έγινε και στη βάση μένουν πίσω σύνδεσμοι πύλης, τιμολόγηση και
-- στοιχεία επισκεπτών. Καμία οθόνη δεν τα δείχνει και κανείς δεν μαθαίνει ποτέ.
do $probe$
declare
  v_uid  uuid := '11111111-1111-1111-1111-111111111111';
  v_prop uuid := '3f3f3f3f-3f3f-4f3f-8f3f-3f3f3f3f3f3f';
  n_fk integer; n integer;
begin
  -- Τα ξένα κλειδιά υπάρχουν και ΟΛΑ κάνουν cascade. Ενα «no action» ανάμεσά
  -- τους θα εμπόδιζε ολόκληρη τη διαγραφή αντί να καθαρίσει.
  select count(*) into n_fk
  from pg_constraint con join pg_class c on c.oid = con.conrelid
  join pg_namespace ns on ns.oid = c.relnamespace
  where ns.nspname = 'public' and con.contype = 'f' and con.confdeltype = 'c'
    and c.relname in ('checkin_links','client_stays','guest_checkins','ical_feeds','inventory_handovers',
      'inventory_items','inventory_maintenance','maintenance_requests','portal_links','pricing_settings')
    and con.conkey = array[(select attnum from pg_attribute where attrelid = c.oid and attname = 'property_id')];
  if n_fk <> 10 then
    raise exception 'Περίμενα δέκα ξένα κλειδιά property_id με cascade, βρήκα %', n_fk;
  end if;

  -- Και η σκανδάλη ΔΕΝ πρέπει να έχει επιστρέψει: δύο μηχανισμοί για την ίδια
  -- εγγύηση σημαίνει ότι κανείς δεν ξέρει ποιος από τους δύο δουλεύει.
  if exists (select 1 from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
             where ns.nspname = 'public' and p.proname = 'purge_property_children') then
    raise exception 'Η σκανδάλη purge_property_children ξαναγύρισε δίπλα στα ξένα κλειδιά';
  end if;

  insert into auth.users (id, email) values (v_uid, 'purge-probe@example.gr')
    on conflict (id) do nothing;
  insert into public.user_properties (id, user_id, name)
    values (v_prop, v_uid, 'Ακίνητο δοκιμής διαγραφής');
  insert into public.portal_links (property_id, user_id, token)
    values (v_prop, v_uid, 'purge-probe-token');
  insert into public.pricing_settings (property_id, user_id)
    values (v_prop, v_uid);

  -- ΠΡΩΤΑ ΒΕΒΑΙΩΣΟΥ ΟΤΙ ΥΠΑΡΧΟΥΝ. Χωρίς αυτό ο έλεγχος είναι κενός: αν οι
  -- εισαγωγές αποτύγχαναν σιωπηλά, το πλήθος μετά τη διαγραφή θα ήταν μηδέν
  -- έτσι κι αλλιώς και ο έλεγχος θα περνούσε χωρίς να έχει δοκιμάσει τίποτα.
  select (select count(*) from public.portal_links     where property_id = v_prop)
       + (select count(*) from public.pricing_settings where property_id = v_prop)
    into n;
  if n <> 2 then
    raise exception 'Ο έλεγχος είναι κενός: περίμενα δύο γραμμές παιδιών πριν τη διαγραφή, βρήκα %', n;
  end if;

  delete from public.user_properties where id = v_prop;

  select (select count(*) from public.portal_links     where property_id = v_prop)
       + (select count(*) from public.pricing_settings where property_id = v_prop)
    into n;
  if n <> 0 then
    raise exception 'Η διαγραφή ακινήτου άφησε % γραμμές παιδιών πίσω', n;
  end if;

  raise notice 'probe: η διαγραφή ακινήτου καθαρίζει τα παιδιά της από ξένο κλειδί';
end $probe$;

-- 11. ΤΟ ON CONFLICT ΤΗΣ ΕΙΣΑΓΩΓΗΣ ΤΡΑΠΕΖΑΣ ΒΡΙΣΚΕΙ ΤΟ ΕΥΡΕΤΗΡΙΟ ΤΟΥ
-- ─────────────────────────────────────────────────────────────────────────
-- ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΚΑΡΦΩΝΕΤΑΙ ΕΔΩ. Το `uq_expenses_dedup` ήταν μερικό ευρετήριο
-- και η Postgres δεν συμπεραίνει μερικό ευρετήριο από σκέτο ON CONFLICT: κάθε
-- εισαγωγή δαπάνης από τράπεζα έσκαγε με 42P10, ΑΦΟΥ όμως είχαν ήδη γραφτεί οι
-- εισπράξεις ενοικίων. Ο πληρωμένος πελάτης έβλεπε σφάλμα με τη μισή δουλειά
-- καταχωρημένη.
--
-- Ο έλεγχος εκτελεί ΤΗΝ ΙΔΙΑ εντολή που στέλνει η εφαρμογή, όχι κάτι παρόμοιο.
do $probe$
declare
  v_uid  uuid := '11111111-1111-1111-1111-111111111111';
  v_prop uuid := '4a4a4a4a-4a4a-4a4a-8a4a-4a4a4a4a4a4a';
  n integer;
begin
  insert into auth.users (id, email) values (v_uid, 'dedup-probe@example.gr')
    on conflict (id) do nothing;
  insert into public.user_properties (id, user_id, name)
    values (v_prop, v_uid, 'Ακίνητο δοκιμής αποτυπώματος')
    on conflict (id) do nothing;

  -- Πρώτη εισαγωγή με αποτύπωμα: πρέπει να μπει.
  insert into public.expenses (user_id, property_id, amount, description, category, date, dedup_hash)
    values (v_uid, v_prop, 87.40, 'ΔΕΗ', 'utilities', current_date, 'probe-hash-1')
    on conflict (user_id, dedup_hash) do nothing;

  -- Η ΙΔΙΑ δεύτερη φορά: πρέπει να παραλειφθεί σιωπηλά, όχι να σκάσει.
  insert into public.expenses (user_id, property_id, amount, description, category, date, dedup_hash)
    values (v_uid, v_prop, 87.40, 'ΔΕΗ', 'utilities', current_date, 'probe-hash-1')
    on conflict (user_id, dedup_hash) do nothing;

  select count(*) into n from public.expenses
    where user_id = v_uid and dedup_hash = 'probe-hash-1';
  if n <> 1 then
    raise exception 'Το αποτύπωμα δαπάνης δεν εμποδίζει τη διπλοεγγραφή: βρέθηκαν % γραμμές', n;
  end if;

  -- Και οι ΧΕΙΡΟΚΙΝΗΤΕΣ δαπάνες, που δεν έχουν αποτύπωμα, πρέπει να μένουν
  -- ελεύθερες: δύο πανομοιότυπες με NULL είναι δύο πραγματικά έξοδα.
  insert into public.expenses (user_id, property_id, amount, description, category, date)
    values (v_uid, v_prop, 12.00, 'Χειροκίνητη', 'other', current_date);
  insert into public.expenses (user_id, property_id, amount, description, category, date)
    values (v_uid, v_prop, 12.00, 'Χειροκίνητη', 'other', current_date);

  select count(*) into n from public.expenses
    where user_id = v_uid and dedup_hash is null and description = 'Χειροκίνητη';
  if n <> 2 then
    raise exception 'Η μοναδικότητα αποτυπώματος μπλοκάρει χειροκίνητες δαπάνες: βρέθηκαν % αντί για 2', n;
  end if;

  delete from public.user_properties where id = v_prop;
  raise notice 'probe: το ON CONFLICT της εισαγωγής τράπεζας βρίσκει το ευρετήριό του';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 12. ΤΟ ΜΕΛΟΣ ΧΩΡΙΣ ΟΙΚΟΝΟΜΙΚΑ ΔΕΝ ΒΛΕΠΕΙ ΤΟ ΜΙΣΘΩΜΑ
-- ─────────────────────────────────────────────────────────────────────────
-- ΤΟ ΚΕΝΟ ΠΟΥ ΚΛΕΙΝΕΙ. Ο διακόπτης «Οικονομικά στοιχεία → Κρυφά» πυλωρούσε
-- επτά πίνακες και ΟΧΙ τον `tenants`, όπου ζει το μίσθωμα, η εγγύηση, το
-- IBAN είσπραξης, το ΑΦΜ και η ταυτότητα του μισθωτή. Κανένας έλεγχος δεν
-- ρωτούσε τη βάση «τι βλέπει το μέλος χωρίς δικαίωμα;», οπότε η υπόσχεση της
-- οθόνης και η συμπεριφορά της βάσης απέκλιναν χωρίς να το μάθει κανείς.
--
-- ΓΙΑΤΙ ΕΛΕΓΧΟΝΤΑΙ ΚΑΙ ΟΙ ΔΥΟ ΠΛΕΥΡΕΣ. Ενας έλεγχος που ζητά μόνο μηδενικά
-- περνά και όταν το μέλος δεν βλέπει ΤΙΠΟΤΑ — δηλαδή και όταν η διόρθωση
-- έχει σπάσει την εφαρμογή. Εδώ το ίδιο ερώτημα τρέχει τρεις φορές: για το
-- μέλος χωρίς δικαίωμα, για το μέλος ΜΕ δικαίωμα και για τον ιδιοκτήτη.
do $probe$
declare
  a     uuid := '11111111-1111-1111-1111-111111111111';
  pa    uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  m_no  uuid := '55555555-5555-5555-5555-555555555555';
  m_yes uuid := '66666666-6666-6666-6666-666666666666';
  org   uuid := '77777777-7777-7777-7777-777777777777';
begin
  insert into auth.users (id, email)
    values (m_no, 'xoris-oikonomika@probe.test'), (m_yes, 'me-oikonomika@probe.test')
    on conflict (id) do nothing;

  insert into public.organizations (id, owner_user_id, name)
    values (org, a, 'Οργανισμός δοκιμής') on conflict (id) do nothing;

  insert into public.organization_members (org_id, user_id, email, role, status, can_view_financials)
    values (org, m_no,  'xoris-oikonomika@probe.test', 'member', 'active', false),
           (org, m_yes, 'me-oikonomika@probe.test',    'member', 'active', true)
    on conflict (org_id, email) do nothing;

  -- Ο μισθωτής, με ό,τι ακριβώς περιγράφει το εύρημα.
  insert into public.tenants (property_id, user_id, full_name, monthly_rent,
                              deposit_amount, rent_iban, afm, id_number)
    values (pa, a, 'Μισθωτής δοκιμής', 750.00, 1500.00,
            'GR1601101250000000012300695', '123456789', 'ΑΒ123456');
  insert into public.rent_config (property_id, user_id, actual_rent, target_rent)
    values (pa, a, 750.00, 800.00);
  insert into public.expenses (user_id, property_id, amount, description, category, date)
    values (a, pa, 42.00, 'Κοινόχρηστα', 'other', current_date);
  -- Η ΕΙΣΠΡΑΞΗ. Ο rent_payments είχε ΜΙΑ επιτρεπτική πολιτική, την own_* και
  -- καμία org_read_*: το μέλος με δικαίωμα οικονομικών έβλεπε μηδέν εισπράξεις
  -- ενώ η οθόνη της ομάδας υπόσχεται ρητά «Ενοίκια».
  insert into public.rent_payments (user_id, property_id, amount, payment_date, status)
    values (a, pa, 450.00, current_date, 'paid');

  raise notice 'probe: οργανισμός με δύο μέλη, μίσθωμα 750,00 €, IBAN και είσπραξη 450,00 €';
end $probe$;

-- ── Το μέλος ΧΩΡΙΣ δικαίωμα ────────────────────────────────────────────────
set role authenticated;
set session "probe.uid" = '55555555-5555-5555-5555-555555555555';

do $probe$
declare
  pa uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  n int;
begin
  -- ΠΡΩΤΑ ΟΤΙ Ο ΕΛΕΓΧΟΣ ΔΕΝ ΕΙΝΑΙ ΚΕΝΟΣ: το μέλος βλέπει κανονικά το ακίνητο.
  select count(*) into n from public.user_properties where id = pa;
  if n <> 1 then
    raise exception 'Ο έλεγχος είναι κενός: το μέλος βλέπει % ακίνητα αντί για 1', n;
  end if;

  -- ΚΑΙ ΜΕΤΑ ΟΤΙ ΤΟ ΜΙΣΘΩΜΑ ΔΕΝ ΦΤΑΝΕΙ ΠΟΤΕ ΣΕ ΑΥΤΟ.
  select count(*) into n from public.tenants where property_id = pa;
  if n <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: μέλος χωρίς οικονομικά βλέπει % μισθωτές', n;
  end if;

  select count(*) into n from public.tenants where monthly_rent is not null;
  if n <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: μέλος χωρίς οικονομικά διαβάζει το μίσθωμα';
  end if;

  select count(*) into n from public.tenants where rent_iban is not null or afm is not null;
  if n <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: μέλος χωρίς οικονομικά διαβάζει IBAN ή ΑΦΜ μισθωτή';
  end if;

  select count(*) into n from public.expenses where property_id = pa;
  if n <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: μέλος χωρίς οικονομικά βλέπει % δαπάνες', n;
  end if;

  select count(*) into n from public.rent_payments where property_id = pa;
  if n <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: μέλος χωρίς οικονομικά βλέπει % εισπράξεις', n;
  end if;

  -- Ούτε γράφει: χωρίς αυτό, το μέλος θα μπορούσε να αλλάξει το IBAN
  -- είσπραξης χωρίς να το βλέπει, που είναι χειρότερο από τη διαρροή.
  update public.tenants set rent_iban = 'GR0000000000000000000000000' where property_id = pa;
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: μέλος χωρίς οικονομικά άλλαξε % γραμμές μισθωτή', n;
  end if;

  raise notice 'probe: μέλος χωρίς οικονομικά βλέπει το ακίνητο, όχι το μίσθωμα';
end $probe$;

-- ── Το μέλος ΜΕ δικαίωμα και ο ιδιοκτήτης ────────────────────────────────
set session "probe.uid" = '66666666-6666-6666-6666-666666666666';

do $probe$
declare
  pa uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  n int;
  v numeric;
begin
  select count(*) into n from public.tenants where property_id = pa;
  if n <> 1 then
    raise exception 'Η διόρθωση έκρυψε τον μισθωτή και από μέλος ΜΕ δικαίωμα: % γραμμές', n;
  end if;

  select monthly_rent into v from public.tenants where property_id = pa;
  if v is distinct from 750.00 then
    raise exception 'Το μέλος με δικαίωμα διαβάζει μίσθωμα % αντί για 750,00', v;
  end if;

  select count(*) into n from public.expenses where property_id = pa;
  if n <> 1 then
    raise exception 'Η διόρθωση έκρυψε τις δαπάνες από μέλος ΜΕ δικαίωμα';
  end if;

  -- ΚΑΙ ΟΙ ΕΙΣΠΡΑΞΕΙΣ, ΠΟΥ ΕΙΝΑΙ ΤΟ ΠΡΩΤΟ ΠΡΑΓΜΑ ΠΟΥ ΥΠΟΣΧΕΤΑΙ Η ΟΘΟΝΗ.
  select count(*) into n from public.rent_payments where property_id = pa;
  if n <> 1 then
    raise exception 'Το μέλος ΜΕ δικαίωμα βλέπει % εισπράξεις αντί για 1', n;
  end if;

  select amount into v from public.rent_payments where property_id = pa;
  if v is distinct from 450.00 then
    raise exception 'Το μέλος με δικαίωμα διαβάζει είσπραξη % αντί για 450,00', v;
  end if;

  -- ΚΑΙ ΜΟΝΟ ΔΙΑΒΑΖΕΙ: η νέα πολιτική είναι FOR SELECT και τίποτα άλλο.
  update public.rent_payments set amount = 1.00 where property_id = pa;
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: μέλος άλλαξε % εισπράξεις', n;
  end if;

  raise notice 'probe: μέλος με δικαίωμα διαβάζει μίσθωμα 750,00 €, δαπάνες και είσπραξη 450,00 €';
end $probe$;

set session "probe.uid" = '11111111-1111-1111-1111-111111111111';

do $probe$
declare
  pa uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  n int;
begin
  select count(*) into n from public.tenants where property_id = pa;
  if n <> 1 then
    raise exception 'Ο ΙΔΙΟΚΤΗΤΗΣ έχασε τον μισθωτή του: % γραμμές', n;
  end if;

  -- Ο `rent_config` κρατά το ίδιο ποσό δεύτερη φορά και μπήκε στην ίδια πύλη.
  -- Σήμερα τον διαβάζει ΜΟΝΟ ο ιδιοκτήτης (καμία policy οργανισμού πάνω του),
  -- οπότε το μηδέν ενός μέλους δεν αποδεικνύει τίποτα· η νέα restrictive
  -- policy όμως θα μπορούσε να κόψει τον ίδιο τον ιδιοκτήτη. Αυτό ελέγχεται.
  select count(*) into n from public.rent_config where property_id = pa;
  if n <> 1 then
    raise exception 'Ο ΙΔΙΟΚΤΗΤΗΣ έχασε το ενοίκιο του ακινήτου του';
  end if;

  select count(*) into n from public.rent_payments where property_id = pa;
  if n <> 1 then
    raise exception 'Ο ΙΔΙΟΚΤΗΤΗΣ έχασε την είσπραξή του: % γραμμές', n;
  end if;

  update public.rent_payments set notes = 'σημείωση ιδιοκτήτη' where property_id = pa;
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'Ο ΙΔΙΟΚΤΗΤΗΣ δεν μπορεί πια να ενημερώσει την είσπραξή του';
  end if;

  update public.tenants set full_name = 'Μισθωτής, μετονομασμένος' where property_id = pa;
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'Ο ΙΔΙΟΚΤΗΤΗΣ δεν μπορεί πια να ενημερώσει τον μισθωτή του';
  end if;

  raise notice 'probe: ο ιδιοκτήτης βλέπει και ενημερώνει τα πάντα, όπως πριν';
end $probe$;

reset role;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΑΝΑΠΡΟΣΑΡΜΟΓΗ ΠΕΦΤΕΙ ΣΤΗΝ ΗΜΕΡΟΜΗΝΙΑ ΤΗΣ, ΟΥΤΕ ΜΙΑ ΜΕΡΑ ΝΩΡΙΤΕΡΑ
-- ─────────────────────────────────────────────────────────────────────────
-- Το εύρημα ήταν ότι υπογεγραμμένη ειδοποίηση με ισχύ 01/01/2027 ανέβαζε το
-- μίσθωμα ΣΗΜΕΡΑ. Δεν αρκεί να διαβαστεί η νέα συνάρτηση: τρεις ιδιότητες
-- ελέγχονται με εκτέλεση, γιατί και οι τρεις είναι σιωπηλές όταν σπάσουν.
-- ═══════════════════════════════════════════════════════════════════════════
do $probe$
declare
  a  uuid := '11111111-1111-1111-1111-111111111111';
  pa uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  t_future uuid; t_due uuid; t_expired uuid;
  n int; v numeric; d date; rest numeric;
begin
  insert into public.tenants (property_id, user_id, full_name, monthly_rent,
                              pending_rent, pending_rent_from)
    values (pa, a, 'Μελλοντική ισχύς', 600.00, 626.40, current_date + 120)
    returning id into t_future;
  insert into public.tenants (property_id, user_id, full_name, monthly_rent,
                              pending_rent, pending_rent_from)
    values (pa, a, 'Ωρίμασε προχθές', 600.00, 626.40, current_date - 2)
    returning id into t_due;
  -- Μίσθωση που έληξε ΠΡΙΝ την ημερομηνία ισχύος: δεν αναπροσαρμόζεται.
  insert into public.tenants (property_id, user_id, full_name, monthly_rent,
                              lease_end, pending_rent, pending_rent_from)
    values (pa, a, 'Ελήξε πριν την ισχύ', 600.00, current_date - 30, 626.40, current_date - 2)
    returning id into t_expired;

  n := public.apply_due_rent_adjustments();
  if n <> 1 then
    raise exception 'Εφαρμόστηκαν % αναπροσαρμογές αντί για 1', n;
  end if;

  select monthly_rent, pending_rent_from into v, d from public.tenants where id = t_future;
  if v is distinct from 600.00 or d is distinct from (current_date + 120) then
    raise exception 'Η ΜΕΛΛΟΝΤΙΚΗ ισχύς εφαρμόστηκε σήμερα: μίσθωμα %, ραντεβού %', v, d;
  end if;

  select monthly_rent, pending_rent into v, rest from public.tenants where id = t_due;
  if v is distinct from 626.40 then
    raise exception 'Η ωριμασμένη αναπροσαρμογή δεν εφαρμόστηκε: μίσθωμα %', v;
  end if;
  if rest is not null then
    raise exception 'Το ραντεβού έμεινε μετά την εφαρμογή του: %', rest;
  end if;

  select monthly_rent, pending_rent into v, rest from public.tenants where id = t_expired;
  if v is distinct from 600.00 then
    raise exception 'Ληγμένη μίσθωση πήρε αναπροσαρμογή: μίσθωμα %', v;
  end if;
  if rest is not null then
    raise exception 'Το ραντεβού ληγμένης μίσθωσης έμεινε να κοιτάζει το κενό: %', rest;
  end if;

  -- ΑΘΩΑ ΣΤΗΝ ΕΠΑΝΑΛΗΨΗ. Ο χρονοδρομολογητής μπορεί να τρέξει δύο φορές.
  n := public.apply_due_rent_adjustments();
  if n <> 0 then
    raise exception 'Δεύτερο τρέξιμο εφάρμοσε % αναπροσαρμογές· η εργασία δεν είναι ιδιοδύναμη', n;
  end if;

  -- Το ραντεβού είναι ΖΕΥΓΟΣ: ποσό χωρίς ημερομηνία δεν γράφεται.
  begin
    insert into public.tenants (property_id, user_id, full_name, pending_rent)
      values (pa, a, 'Μισό ραντεβού', 626.40);
    raise exception 'Γράφτηκε ποσό αναπροσαρμογής ΧΩΡΙΣ ημερομηνία ισχύος';
  exception when check_violation then null;
  end;

  delete from public.tenants where id in (t_future, t_due, t_expired);
  raise notice 'probe: η αναπροσαρμογή πέφτει στην ημερομηνία της, μία φορά';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΑΝΑΚΛΗΣΗ ΤΟΥ ΛΟΓΙΣΤΗ ΕΙΝΑΙ ΠΡΑΓΜΑΤΙΚΗ
-- ─────────────────────────────────────────────────────────────────────────
-- Το κουμπί λεγόταν «Ανάκληση», περιέστρεφε τον σύνδεσμο, η οθόνη έγραφε
-- «ανακλήθηκε» — και ο λογιστής που είχε ήδη μπει στον χώρο εργασίας συνέχιζε
-- να βλέπει τα πάντα. Ο έλεγχος εδώ κάνει ακριβώς τη διαδρομή του χρήστη:
-- σύνδεσμος → αξίωση → βλέπει → περιστροφή → ΔΕΝ βλέπει.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';

do $probe$
declare
  own uuid := 'cccccccc-0000-0000-0000-000000000001';   -- ο ιδιοκτήτης
  acc uuid := 'dddddddd-0000-0000-0000-000000000001';   -- ο λογιστής
  tok1 text := 'probe-token-protos';
  tok2 text := 'probe-token-deuteros';
  res json;
  live boolean;
begin
  insert into auth.users(id, email) values (own, 'own@probe.test'), (acc, 'acc@probe.test');
  insert into public.user_properties(id, user_id, name)
    values ('cccccccc-0000-0000-0000-0000000000f1', own, 'Το σπίτι του ιδιοκτήτη');

  -- Ο ιδιοκτήτης βγάζει σύνδεσμο.
  insert into public.accountant_links(user_id, token, active) values (own, tok1, true);

  -- Ο λογιστής τον αξιώνει.
  perform set_config('probe.uid', acc::text, true);
  res := public.accountant_claim(tok1);
  if (res->>'ok')::boolean is not true then
    raise exception 'Η αξίωση του συνδέσμου απέτυχε: %', res;
  end if;

  if not public.accountant_link_live(acc, own) then
    raise exception 'Ο λογιστής δεν βλέπει τον πελάτη του αμέσως μετά την αξίωση';
  end if;
  if json_array_length(public.accountant_clients_overview(2026)) <> 1 then
    raise exception 'Ο χώρος εργασίας δεν δείχνει τον πελάτη μετά την αξίωση';
  end if;
  if (public.accountant_request_item(own, 'Ε9') ->> 'ok')::boolean is not true then
    raise exception 'Ο συνδεδεμένος λογιστής δεν μπορεί να ζητήσει έγγραφο';
  end if;

  -- Ο ιδιοκτήτης πατά «Ανάκληση»: ο σύνδεσμος περιστρέφεται.
  perform set_config('probe.uid', own::text, true);
  update public.accountant_links set token = tok2 where user_id = own;

  -- ΤΟ ΚΡΙΣΙΜΟ: η παλιά αξίωση δεν στέκει πια σε τίποτα.
  perform set_config('probe.uid', acc::text, true);
  live := public.accountant_link_live(acc, own);
  if live then
    raise exception 'Η ΑΝΑΚΛΗΣΗ ΔΕΝ ΑΝΑΚΑΛΕΣΕ: ο λογιστής κρατά πρόσβαση μετά την περιστροφή';
  end if;
  if json_array_length(public.accountant_clients_overview(2026)) <> 0 then
    raise exception 'Ο χώρος εργασίας δείχνει ακόμη τον πελάτη μετά την ανάκληση';
  end if;
  res := public.accountant_request_item(own, 'Ε2');
  if (res->>'ok')::boolean is not false or res->>'reason' <> 'not_linked' then
    raise exception 'Ανακληθείς λογιστής εξακολουθεί να στέλνει αιτήματα: %', res;
  end if;

  -- Και ο ΠΑΛΙΟΣ σύνδεσμος δεν ξανανοίγει την πόρτα.
  res := public.accountant_claim(tok1);
  if (res->>'ok')::boolean is not false then
    raise exception 'Ο ανακληθείς σύνδεσμος ξανάδωσε πρόσβαση: %', res;
  end if;

  -- Ενώ ο ΝΕΟΣ σύνδεσμος, αν ο ιδιοκτήτης τον δώσει, δουλεύει κανονικά: η
  -- ανάκληση δεν είναι μπλόκο στον άνθρωπο, είναι τερματισμός της πρόσβασης.
  res := public.accountant_claim(tok2);
  if (res->>'ok')::boolean is not true then
    raise exception 'Ο νέος σύνδεσμος δεν δουλεύει μετά την ανάκληση: %', res;
  end if;
  if not public.accountant_link_live(acc, own) then
    raise exception 'Ο λογιστής δεν ξαναβλέπει τον πελάτη με τον νέο σύνδεσμο';
  end if;

  perform set_config('probe.uid', '', true);
  raise notice 'probe: η περιστροφή του συνδέσμου κόβει τον χώρο εργασίας, ο νέος τον ξανανοίγει';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΔΙΑΓΡΑΦΗ ΛΟΓΑΡΙΑΣΜΟΥ ΦΤΑΝΕΙ ΚΑΙ ΣΤΟΥΣ ΠΙΝΑΚΕΣ ΧΩΡΙΣ `user_id`
-- ─────────────────────────────────────────────────────────────────────────
-- Η `delete_my_account` σβήνει «κάθε πίνακα με στήλη user_id». Η ουρά των
-- email κλειδώνεται στη ΔΙΕΥΘΥΝΣΗ, όχι στον χρήστη: ο λογαριασμός έφευγε και
-- το `email_outbox` κρατούσε διεύθυνση, όνομα και περιεχόμενο — και ένα
-- προγραμματισμένο μήνυμα μπορούσε ακόμη να σταλεί σε κάποιον που είχε
-- ζητήσει διαγραφή.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';

do $probe$
declare
  v_uid  uuid := 'eeeeeeee-0000-0000-0000-000000000001';
  v_mail text := 'diagrafi-probe@example.gr';
  res json;
  n int;
begin
  insert into auth.users (id, email) values (v_uid, v_mail);
  insert into public.user_properties (user_id, name) values (v_uid, 'Το σπίτι που φεύγει');
  -- Η ουρά κρατά τη ΔΙΕΥΘΥΝΣΗ. Κεφαλαία και κενά επίτηδες: το ταίριασμα δεν
  -- επιτρέπεται να χάνει τη γραμμή επειδή κάποιος την έγραψε αλλιώς.
  insert into public.email_outbox (copy_id, to_email, to_name, params, category)
    values ('welcome', '  Diagrafi-Probe@Example.GR ', 'Ο χρήστης', '{}'::jsonb, 'lifecycle');
  insert into public.app_admins (email) values (v_mail);

  -- ΠΡΩΤΑ ΒΕΒΑΙΩΣΟΥ ΟΤΙ ΥΠΑΡΧΟΥΝ: αλλιώς το μηδέν στο τέλος δεν αποδεικνύει τίποτα.
  select (select count(*) from public.email_outbox where lower(btrim(to_email)) = v_mail)
       + (select count(*) from public.app_admins   where lower(btrim(email))    = v_mail)
    into n;
  if n <> 2 then
    raise exception 'Ο έλεγχος είναι κενός: περίμενα δύο γραμμές πριν τη διαγραφή, βρήκα %', n;
  end if;

  perform set_config('probe.uid', v_uid::text, true);
  res := public.delete_my_account();
  perform set_config('probe.uid', '', true);

  select (select count(*) from public.email_outbox where lower(btrim(to_email)) = v_mail)
       + (select count(*) from public.app_admins   where lower(btrim(email))    = v_mail)
    into n;
  if n <> 0 then
    raise exception 'Η διαγραφή λογαριασμού άφησε % γραμμές με τη διεύθυνση του χρήστη', n;
  end if;

  -- Και ο ίδιος ο χρήστης έφυγε, μαζί με ό,τι κρέμεται από πάνω του.
  if exists (select 1 from auth.users where id = v_uid) then
    raise exception 'Ο χρήστης επέζησε της διαγραφής του: %', res;
  end if;
  if exists (select 1 from public.user_properties where user_id = v_uid) then
    raise exception 'Το ακίνητο επέζησε της διαγραφής του λογαριασμού';
  end if;

  raise notice 'probe: η διαγραφή λογαριασμού αδειάζει και την ουρά των email';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΤΡΑΠΕΖΙΚΗ ΣΥΝΔΕΣΗ: ΤΙ ΒΛΕΠΕΙ Ο ΧΡΗΣΤΗΣ ΚΑΙ ΤΙ ΔΕΝ ΒΛΕΠΕΙ ΠΟΤΕ
-- ─────────────────────────────────────────────────────────────────────────
-- Τρία πράγματα κρίνονται εδώ και κανένα δεν φαίνεται από την οθόνη αν
-- σπάσει: η απομόνωση μεταξύ ιδιοκτητών, το ότι το αναγνωριστικό του παρόχου
-- μένει στον διακομιστή και το ότι η διακοπή της σύνδεσης δεν σβήνει βιβλία.
--
-- ΠΡΟΣΟΧΗ ΣΤΟ ΤΙ ΑΠΟΔΕΙΚΝΥΕΙ ΤΟ ΔΕΥΤΕΡΟ. Η σκαλωσιά παραπάνω έδωσε ΡΗΤΑ
-- δικαιώματα σε όλους τους πίνακες στον `authenticated`, άρα εδώ δοκιμάζεται
-- ο ΔΕΥΤΕΡΟΣ μηχανισμός άρνησης — RLS ενεργό με μηδέν πολιτικές — και όχι η
-- ανάκληση δικαιωμάτων. Ακριβώς αυτό θέλουμε: ότι η άρνηση κρατά ακόμη κι αν
-- κάποιος δώσει κατά λάθος GRANT.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';

do $probe$
declare
  ca uuid := 'cccccccc-0000-0000-0000-00000000000a';
  cb uuid := 'cccccccc-0000-0000-0000-00000000000b';
begin
  insert into public.bank_connections (id, user_id, provider, institution_id, institution_name, status)
    values (ca, '11111111-1111-1111-1111-111111111111', 'gocardless', 'NBG_ETHNGRAA', 'Εθνική Τράπεζα', 'active'),
           (cb, '22222222-2222-2222-2222-222222222222', 'gocardless', 'PIRAEUS_PIRBGRAA', 'Τράπεζα Πειραιώς', 'active');
  insert into public.bank_connection_refs (connection_id, external_ref)
    values (ca, 'req_tou_a'), (cb, 'req_tou_b');
  insert into public.bank_transactions (user_id, connection_id, txn_date, description, amount, dedup_hash)
    values ('11111111-1111-1111-1111-111111111111', ca, '2026-08-01', 'ΕΝΟΙΚΙΟ', 800, 'ob1|gocardless|' || ca || '|T1');
  raise notice 'probe: δύο τραπεζικές συνδέσεις, μία ανά ιδιοκτήτη';
end $probe$;

set role authenticated;
set session "probe.uid" = '11111111-1111-1111-1111-111111111111';

do $probe$
declare n int;
begin
  select count(*) into n from public.bank_connections;
  if n <> 1 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει % τραπεζικές συνδέσεις αντί για 1', n; end if;

  -- ΤΟ ΑΝΑΓΝΩΡΙΣΤΙΚΟ ΤΟΥ ΠΑΡΟΧΟΥ ΔΕΝ ΦΤΑΝΕΙ ΟΥΤΕ ΣΤΟΝ ΙΔΙΟ ΤΟΝ ΙΔΙΟΚΤΗΤΗ.
  -- Δεν το χρειάζεται· και μαζί με το κλειδί μας ανοίγει τις κινήσεις.
  select count(*) into n from public.bank_connection_refs;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: το αναγνωριστικό του παρόχου έφτασε στον περιηγητή (% γραμμές)', n; end if;

  -- Ούτε γράφεται από εκεί.
  begin
    insert into public.bank_connection_refs (connection_id, external_ref)
      values ('cccccccc-0000-0000-0000-00000000000a', 'req_plastos');
    raise exception 'ΔΙΑΡΡΟΗ: ο χρήστης έγραψε αναγνωριστικό παρόχου';
  exception
    when insufficient_privilege then null;
    when others then if sqlerrm like 'ΔΙΑΡΡΟΗ%' then raise; end if;
  end;

  -- ΜΙΑ ΖΩΝΤΑΝΗ ΣΥΝΔΕΣΗ ΑΝΑ ΤΡΑΠΕΖΑ. Χωρίς αυτό, δεύτερη προσπάθεια σύνδεσης
  -- θα άφηνε δεύτερη γραμμή — και το πρόσθετο χρεώνει ανά σύνδεση.
  begin
    insert into public.bank_connections (user_id, provider, institution_id, institution_name, status)
      values ('11111111-1111-1111-1111-111111111111', 'gocardless', 'NBG_ETHNGRAA', 'Εθνική Τράπεζα', 'pending');
    raise exception 'ΔΙΠΛΗ ΧΡΕΩΣΗ: δεύτερη ζωντανή σύνδεση στην ίδια τράπεζα πέρασε';
  exception
    when unique_violation then null;
    when others then if sqlerrm like 'ΔΙΠΛΗ%' then raise; end if;
  end;

  -- Η ΔΙΑΚΟΠΗ ΤΗΣ ΣΥΝΔΕΣΗΣ ΔΕΝ ΣΒΗΝΕΙ ΒΙΒΛΙΑ. Ο χρήστης παύει να πληρώνει το
  -- πρόσθετο· οι κινήσεις που έχουν ήδη συνδεθεί με ενοίκια μένουν.
  delete from public.bank_connections where id = 'cccccccc-0000-0000-0000-00000000000a';
  select count(*) into n from public.bank_transactions
   where user_id = '11111111-1111-1111-1111-111111111111' and dedup_hash like 'ob1|%';
  if n <> 1 then raise exception 'Η διακοπή της σύνδεσης έσβησε τις κινήσεις (% έμειναν)', n; end if;
  select count(*) into n from public.bank_transactions
   where dedup_hash like 'ob1|%' and connection_id is not null;
  if n <> 0 then raise exception 'Η κίνηση δείχνει ακόμη σε σύνδεση που δεν υπάρχει'; end if;

  raise notice 'probe: η τραπεζική σύνδεση μένει στον ιδιοκτήτη της, το αναγνωριστικό του παρόχου στον διακομιστή';
end $probe$;

reset role;
set session "probe.uid" = '';

do $probe$
declare n int;
begin
  -- Και το αναγνωριστικό της σβησμένης σύνδεσης έφυγε μαζί της.
  select count(*) into n from public.bank_connection_refs where external_ref = 'req_tou_a';
  if n <> 0 then raise exception 'Το αναγνωριστικό του παρόχου επέζησε της διαγραφής της σύνδεσης'; end if;
  raise notice 'probe: το αναγνωριστικό του παρόχου φεύγει μαζί με τη σύνδεση';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ «ΠΟΤΕ ΑΛΛΑΞΕ» ΑΛΛΑΖΕΙ ΟΤΑΝ ΑΛΛΑΖΕΙ Η ΓΡΑΜΜΗ
-- ─────────────────────────────────────────────────────────────────────────
-- Είκοσι πίνακες είχαν στήλη `updated_at` και καμία σκανδάλη να τη γράφει: η
-- τιμή έμενε αυτή της εισαγωγής για πάντα και τρία σημεία του κώδικα τη
-- συμπλήρωναν από το ρολόι του ΠΕΡΙΗΓΗΤΗ — που μπορεί να είναι λάθος ώρες.
--
-- Ο έλεγχος δεν ρωτά «υπάρχει σκανδάλη;»: την ΚΑΛΕΙ. Μια σκανδάλη γραμμένη με
-- λάθος χρόνο (AFTER αντί για BEFORE) υπάρχει και δεν κάνει τίποτα.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';

do $probe$
declare
  v_uid uuid := '9d9d9d9d-0000-0000-0000-000000000001';
  v_pid uuid;
  t0 timestamptz;
  t1 timestamptz;
  n int;
begin
  insert into auth.users (id, email) values (v_uid, 'updatedat-probe@example.gr');
  insert into public.user_properties (user_id, name) values (v_uid, 'Το σπίτι του χρόνου')
    returning id into v_pid;

  insert into public.tenants (user_id, property_id, full_name)
    values (v_uid, v_pid, 'Πρώτο όνομα');
  select updated_at into t0 from public.tenants where user_id = v_uid;
  if t0 is null then raise exception 'Το updated_at δεν πήρε τιμή στην εισαγωγή'; end if;

  -- ΔΕΝ ΣΥΓΚΡΙΝΟΥΜΕ ΧΡΟΝΟΥΣ ΚΑΙ ΓΙ' ΑΥΤΟ Ο ΕΛΕΓΧΟΣ ΔΕΝ ΕΙΝΑΙ ΚΕΝΟΣ. Η
  -- συνάρτηση γράφει `now()`, που μέσα στην ίδια συναλλαγή είναι ΣΤΑΘΕΡΟ: δύο
  -- διαδοχικές ενημερώσεις δίνουν την ίδια σφραγίδα και η σύγκριση «άλλαξε;»
  -- αποτυγχάνει ακόμη κι όταν η σκανδάλη δουλεύει.
  --
  -- Ελέγχεται αυτό που μετράει πραγματικά: ότι ο ΠΕΛΑΤΗΣ δεν μπορεί να γράψει
  -- δική του σφραγίδα. Ο κώδικας το έκανε σε τρία σημεία, με το ρολόι του
  -- περιηγητή, που μπορεί να είναι λάθος ώρες ή μέρες.
  update public.tenants
     set full_name = 'Δεύτερο όνομα', updated_at = timestamptz '2000-01-01 00:00:00+00'
   where user_id = v_uid;
  select updated_at into t1 from public.tenants where user_id = v_uid;
  if t1 = timestamptz '2000-01-01 00:00:00+00' then
    raise exception 'Το updated_at του tenants δέχτηκε σφραγίδα πελάτη: η σκανδάλη δεν έτρεξε';
  end if;
  if t1 < t0 then
    raise exception 'Το updated_at του tenants πήγε πίσω: % → %', t0, t1;
  end if;

  -- Και δεν μένει πίνακας με τη στήλη και χωρίς σκανδάλη που να τη γράφει.
  select count(*) into n
    from information_schema.columns c
   where c.table_schema = 'public' and c.column_name = 'updated_at'
     and not exists (
       select 1 from pg_trigger tg join pg_proc p on p.oid = tg.tgfoid
        where tg.tgrelid = (quote_ident(c.table_name))::regclass
          and not tg.tgisinternal and p.proname = 'update_updated_at_column');
  if n > 0 then
    raise exception '% πίνακες έχουν updated_at χωρίς σκανδάλη που να τη γράφει', n;
  end if;

  raise notice 'probe: το updated_at ανανεώνεται από τη βάση, σε κάθε πίνακα που το δηλώνει';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- ΚΑΘΕ ΞΕΝΟ ΚΛΕΙΔΙ ΕΧΕΙ ΕΥΡΕΤΗΡΙΟ ΚΑΙ ΚΑΘΕ user_id ΔΕΙΧΝΕΙ ΣΕ ΧΡΗΣΤΗ
-- ─────────────────────────────────────────────────────────────────────────
-- Το Postgres ευρετηριάζει το πρωτεύον κλειδί, όχι το ξένο: χωρίς ευρετήριο,
-- η διαγραφή μιας γονικής γραμμής σαρώνει ολόκληρο τον πίνακα-παιδί. Και η RLS
-- φιλτράρει σε κάθε ερώτημα με `user_id = auth.uid()`, οπότε ένα `user_id`
-- χωρίς ευρετήριο κάνει ΚΑΘΕ ανάγνωση σειριακή σάρωση.
-- ═══════════════════════════════════════════════════════════════════════════
do $probe$
declare bad text;
begin
  select string_agg(format('%s.%s', tbl, col), ', ') into bad from (
    select con.conrelid::regclass::text as tbl, a.attname as col
      from pg_constraint con
      join pg_attribute a on a.attrelid = con.conrelid and a.attnum = con.conkey[1]
     where con.contype = 'f' and array_length(con.conkey, 1) = 1
       and con.connamespace = 'public'::regnamespace
       and not exists (select 1 from pg_index i
                        where i.indrelid = con.conrelid and i.indkey[0] = con.conkey[1])
  ) q;
  if bad is not null then raise exception 'Ξένα κλειδιά χωρίς ευρετήριο: %', bad; end if;

  select string_agg(c.table_name, ', ') into bad
    from information_schema.columns c
   where c.table_schema = 'public' and c.column_name = 'user_id'
     and not exists (
       select 1 from pg_constraint con
        join pg_attribute a on a.attrelid = con.conrelid and a.attnum = any(con.conkey)
       where con.contype = 'f' and con.conrelid = (quote_ident(c.table_name))::regclass
         and a.attname = 'user_id');
  if bad is not null then raise exception 'Στήλες user_id χωρίς ξένο κλειδί: %', bad; end if;

  raise notice 'probe: κάθε ξένο κλειδί έχει ευρετήριο και κάθε user_id δείχνει σε χρήστη';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΣΥΝΔΡΟΜΗ ΔΕΝ ΓΡΑΦΕΤΑΙ ΑΠΟ ΤΗΝ ΚΟΝΣΟΛΑ ΤΟΥ ΠΕΡΙΗΓΗΤΗ
-- ─────────────────────────────────────────────────────────────────────────
-- Οι στήλες του εμπόρου μετονομάστηκαν από `stripe_*` σε `mor_*` και τέσσερις
-- καινούριες μπήκαν δίπλα τους. Μια στήλη που ΔΕΝ μπήκε στη σκανδάλη είναι
-- στήλη που γράφει ο καθένας: με το δημόσιο κλειδί, από την κονσόλα,
--
--     update billing_profiles set plan = 'office', subscription_status = 'active'
--
-- και η συνδρομή είναι δωρεάν.
--
-- Ο ΕΛΕΓΧΟΣ ΑΠΟΔΕΙΚΝΥΕΙ ΠΡΩΤΑ ΟΤΙ ΔΕΝ ΕΙΝΑΙ ΚΕΝΟΣ. Η πρώτη γραφή αυτού του
-- ελέγχου χρησιμοποιούσε `request.jwt.claims`, που η σκαλωσιά εδώ ΔΕΝ διαβάζει:
-- το `auth.uid()` έβγαινε null, η RLS έκοβε την ενημέρωση, καμία γραμμή δεν
-- άλλαζε — και ο έλεγχος «περνούσε» ό,τι κι αν έλεγε η σκανδάλη. Γι` αυτό
-- μετριέται το `row_count` και ελέγχεται ότι μια ΕΠΙΤΡΕΠΤΗ στήλη όντως άλλαξε.
-- ═══════════════════════════════════════════════════════════════════════════
-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΤΟΠΙΚΗ ΔΟΚΙΜΗ ΣΤΑΜΑΤΑ ΜΟΛΙΣ Ο ΕΜΠΟΡΟΣ ΔΩΣΕΙ ΤΗ ΔΙΚΗ ΤΟΥ
-- ─────────────────────────────────────────────────────────────────────────
-- ΤΟ ΣΕΝΑΡΙΟ ΠΟΥ ΕΔΙΝΕ ΔΩΡΕΑΝ ΠΡΟΪΟΝ. Ο πελάτης αγοράζει, μπαίνει σε δοκιμή
-- στον έμπορο, ακυρώνει τη ΔΕΥΤΕΡΗ ημέρα. Η συνδρομή πεθαίνει, ο webhook
-- γράφει `plan = 'free'` — και η βάση συνέχιζε να του δίνει βαθμό 2
-- («Ιδιοκτήτης+», τρία ακίνητα) για άλλες είκοσι οκτώ ημέρες, επειδή ο
-- λογαριασμός ήταν ακόμη νεότερος των τριάντα.
--
-- Καμία σουίτα TypeScript δεν πιάνει αυτό: ο κανόνας ζει σε συνάρτηση της
-- βάσης και η βάση είναι που κόβει το «Προσθήκη ακινήτου».
do $probe$
declare v_uid uuid := '3a3a3a3a-0000-4000-8000-00000000d0c1';
declare v_rank int;
begin
  insert into auth.users(id, email) values (v_uid, 'dokimi@probe.test')
    on conflict (id) do nothing;

  -- ΠΡΙΝ: λογαριασμός μιας ημέρας, χωρίς σφραγίδα. Η τοπική δοκιμή ισχύει.
  update public.billing_profiles
     set plan = 'free', trial_used_at = null where user_id = v_uid;
  v_rank := public.user_plan_rank(v_uid);
  if v_rank <> 2 then
    raise exception 'Ο έλεγχος θα ήταν κενός: νέος λογαριασμός χωρίς σφραγίδα έδωσε βαθμό % αντί για 2', v_rank;
  end if;

  -- ΜΕΤΑ: ο έμπορος έδωσε τη δοκιμή του και ο πελάτης ακύρωσε. Η τοπική
  -- δοκιμή ΔΕΝ ισχύει πια, ό,τι ηλικία κι αν έχει ο λογαριασμός.
  update public.billing_profiles
     set trial_used_at = now() - interval '2 days' where user_id = v_uid;
  v_rank := public.user_plan_rank(v_uid);
  if v_rank <> 0 then
    raise exception 'ΔΩΡΕΑΝ ΠΡΟΪΟΝ: με σφραγισμένη δοκιμή ο λογαριασμός κρατά βαθμό % αντί για 0. Αγόρασε, ακύρωσε τη δεύτερη ημέρα και κρατά τρία ακίνητα.', v_rank;
  end if;

  -- ΚΑΙ Η ΠΛΗΡΩΜΕΝΗ ΣΥΝΔΡΟΜΗ ΔΕΝ ΘΙΓΕΤΑΙ. Ο,τι έγραψε ο webhook στο `plan`
  -- μετράει ακέραιο· η σφραγίδα κόβει μόνο το ΔΩΡΟ, όχι την αγορά.
  update public.billing_profiles set plan = 'agency' where user_id = v_uid;
  v_rank := public.user_plan_rank(v_uid);
  if v_rank <> 3 then
    raise exception 'Η σφραγίδα της δοκιμής έκοψε πληρωμένη συνδρομή: βαθμός % αντί για 3', v_rank;
  end if;
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΓΡΑΜΜΗ ΧΡΕΩΣΗΣ ΓΕΝΝΙΕΤΑΙ ΜΑΖΙ ΜΕ ΤΟΝ ΛΟΓΑΡΙΑΣΜΟ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΕΛΕΓΧΕΤΑΙ ΕΔΩ ΚΑΙ ΟΧΙ ΣΕ ΣΟΥΙΤΑ TypeScript. Ο χειριστής πληρωμών κάνει
-- `update … where user_id = …`. Οταν η γραμμή λείπει, το PostgREST ΔΕΝ βγάζει
-- σφάλμα: ταιριάζουν μηδέν γραμμές, ο χειριστής απαντά 200 και ο έμπορος δεν
-- ξαναστέλνει ποτέ το γεγονός. Πελάτης χρεωμένος, χωρίς πακέτο, χωρίς ίχνος.
-- Κανένας έλεγχος με ψεύτικη βάση δεν πιάνει αυτό — μόνο η ίδια η σκανδάλη.
do $probe$
declare v_uid uuid := '5b5b5b5b-0000-4000-8000-00000000b111';
declare n int;
begin
  insert into auth.users(id, email) values (v_uid, 'neos@probe.test')
    on conflict (id) do nothing;
  select count(*) into n from public.billing_profiles where user_id = v_uid;
  if n <> 1 then
    raise exception 'Ο ΛΟΓΑΡΙΑΣΜΟΣ ΓΕΝΝΗΘΗΚΕ ΧΩΡΙΣ ΓΡΑΜΜΗ ΧΡΕΩΣΗΣ: % αντί για 1. Ο webhook θα ενημερώσει μηδέν γραμμές και θα απαντήσει επιτυχία.', n;
  end if;
  -- ΚΑΙ ΜΕ ΤΙΜΕΣ ΠΟΥ ΥΠΑΡΧΟΥΝ. Η προεπιλογή έλεγε 'trial' — πακέτο που δεν
  -- υπάρχει πουθενά στον κώδικα — και 'trialing', όνομα παρόχου που δεν
  -- επιλέχθηκε ποτέ. Σε ερώτημα SQL διαβάζονταν ως «σε δοκιμή».
  select count(*) into n from public.billing_profiles
   where user_id = v_uid and plan = 'free' and subscription_status is null;
  if n <> 1 then
    raise exception 'Η νέα γραμμή χρέωσης δεν γεννήθηκε ως «χωρίς πακέτο, χωρίς συνδρομή»';
  end if;
end $probe$;

do $probe$
declare v_uid uuid := '7c7c7c7c-0000-4000-8000-00000000c0de';
begin
  insert into auth.users(id, email) values (v_uid, 'emporos@probe.test')
    on conflict (id) do nothing;
  -- Το προφίλ ΥΠΑΡΧΕΙ ΗΔΗ: η σκανδάλη `ensure_billing_profile` το γεννά μαζί
  -- με τον λογαριασμό. Ο έλεγχος το γεμίζει όπως θα το έγραφε ο webhook, με
  -- ρόλο υπηρεσίας — γι' αυτό `on conflict do update` και όχι σκέτο insert:
  -- ένα `insert` εδώ έσκαγε σε παραβίαση πρωτεύοντος κλειδιού, δηλαδή ο
  -- έλεγχος απομόνωσης θα σταματούσε πριν ελέγξει οτιδήποτε.
  insert into public.billing_profiles(user_id, full_name, plan, subscription_status,
      mor_customer_id, mor_subscription_id, mor_variant_id, mor_renews_at, mor_ends_at, mor_event_at,
      trial_used_at, tester_since)
    values (v_uid, 'Πριν', 'solo', 'on_trial', 'cus-1', 'sub-1', 'var-1',
            timestamptz '2026-09-20', null, timestamptz '2026-08-20',
            timestamptz '2026-08-01', null)
    on conflict (user_id) do update set
      full_name = excluded.full_name, plan = excluded.plan,
      subscription_status = excluded.subscription_status,
      mor_customer_id = excluded.mor_customer_id,
      mor_subscription_id = excluded.mor_subscription_id,
      mor_variant_id = excluded.mor_variant_id,
      mor_renews_at = excluded.mor_renews_at, mor_ends_at = excluded.mor_ends_at,
      mor_event_at = excluded.mor_event_at,
      trial_used_at = excluded.trial_used_at, tester_since = excluded.tester_since;
end $probe$;

set role authenticated;
set session "probe.uid" = '7c7c7c7c-0000-4000-8000-00000000c0de';

do $probe$
declare n int;
begin
  update public.billing_profiles
     set full_name = 'Μετά',
         plan = 'office', subscription_status = 'active',
         mor_customer_id = 'δικό-μου', mor_subscription_id = 'δικό-μου',
         mor_variant_id = 'δικό-μου',
         mor_renews_at = timestamptz '2099-01-01', mor_ends_at = timestamptz '2099-01-01',
         mor_event_at = timestamptz '2099-01-01',
         -- ΟΙ ΔΥΟ ΠΟΥ ΔΙΝΟΥΝ ΔΩΡΕΑΝ ΧΡΗΣΗ: σβήσιμο της χρήσης δοκιμής ξεκινά νέα
         -- δοκιμή 30 ημερών και η ιδιότητα δοκιμαστή δίνει το προϊόν δωρεάν.
         trial_used_at = null, tester_since = timestamptz '2026-01-01',
         -- ΚΑΙ Η ΚΡΑΤΗΣΗ ΥΠΟΒΑΘΜΙΣΗΣ: μια γραμμή εδώ κρατά το ακριβότερο πακέτο
         -- ώς το 2100, χωρίς καμία συνδρομή από πίσω.
         hold_plan = 'office', hold_until = timestamptz '2099-01-01'
   where user_id = '7c7c7c7c-0000-4000-8000-00000000c0de';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'Ο έλεγχος θα ήταν κενός: η ενημέρωση άγγιξε % γραμμές αντί για 1', n;
  end if;
end $probe$;

reset role;
set session "probe.uid" = '';

do $probe$
declare r record;
begin
  select * into r from public.billing_profiles
   where user_id = '7c7c7c7c-0000-4000-8000-00000000c0de';

  -- Η απόδειξη ότι η γραμμή ΗΤΑΝ προσιτή: ό,τι επιτρέπεται άλλαξε.
  if r.full_name <> 'Μετά' then
    raise exception 'Ο έλεγχος είναι κενός: ούτε οι επιτρεπτές στήλες δεν γράφτηκαν';
  end if;

  if r.plan <> 'solo' then raise exception 'Ο χρήστης αναβάθμισε μόνος του το πακέτο: %', r.plan; end if;
  -- Η δοκιμή ξεκινά ως «on_trial» και ο χρήστης γράφει «active»: αν περάσει,
  -- η δοκιμαστική περίοδος δεν λήγει ποτέ.
  if r.subscription_status <> 'on_trial' then raise exception 'Ο χρήστης έγραψε την κατάσταση συνδρομής: %', r.subscription_status; end if;
  if r.mor_customer_id <> 'cus-1' then raise exception 'Ο χρήστης έγραψε τον πελάτη του εμπόρου'; end if;
  if r.mor_subscription_id <> 'sub-1' then raise exception 'Ο χρήστης έγραψε τη συνδρομή του εμπόρου'; end if;
  -- ΟΙ ΔΥΟ ΠΟΥ ΔΙΝΟΥΝ ΔΩΡΕΑΝ ΧΡΗΣΗ. Σβησμένη χρήση δοκιμής σημαίνει νέα δοκιμή
  -- 30 ημερών σε κάθε πάτημα· ιδιότητα δοκιμαστή σημαίνει ολόκληρο το προϊόν
  -- δωρεάν, χωρίς συνδρομή. Και τα δύο με μια γραμμή στην κονσόλα του περιηγητή.
  if r.trial_used_at is null then raise exception 'Ο χρήστης έσβησε τη χρήση της δοκιμής: μπορεί να ξαναρχίσει δοκιμή όποτε θέλει'; end if;
  if r.tester_since is not null then raise exception 'Ο χρήστης έγραψε μόνος του ιδιότητα δοκιμαστή: δωρεάν προϊόν'; end if;
  if r.hold_plan is not null or r.hold_until is not null then
    raise exception 'Ο χρήστης έγραψε μόνος του κράτηση υποβάθμισης: θα κρατούσε το ακριβότερο πακέτο ώς το 2099';
  end if;
  if r.mor_variant_id <> 'var-1' then raise exception 'Ο χρήστης έγραψε την παραλλαγή: θα διάλεγε πακέτο μόνος του'; end if;
  if r.mor_renews_at <> timestamptz '2026-09-20' then raise exception 'Ο χρήστης έγραψε την ημερομηνία ανανέωσης'; end if;
  if r.mor_ends_at is not null then raise exception 'Ο χρήστης έγραψε την ημερομηνία λήξης'; end if;
  if r.mor_event_at <> timestamptz '2026-08-20' then raise exception 'Ο χρήστης έγραψε την ώρα γεγονότος: θα έκοβε κάθε επόμενο webhook ως παλιό'; end if;

  -- ΚΑΙ ΚΑΜΙΑ ΣΤΗΛΗ `mor_` ΔΕΝ ΜΕΝΕΙ ΕΞΩ ΑΠΟ ΤΗ ΣΚΑΝΔΑΛΗ. Οι έλεγχοι από πάνω
  -- πιάνουν τις σημερινές· αυτός πιάνει την επόμενη που θα προστεθεί χωρίς να
  -- μπει στη λίστα.
  if exists (
    select 1 from information_schema.columns c
     where c.table_schema = 'public' and c.table_name = 'billing_profiles'
       and (c.column_name like 'mor\_%' or c.column_name like 'hold\_%')
       and pg_get_functiondef('public.lock_billing_plan'::regproc)
             not like '%old.' || c.column_name || '%'
  ) then
    raise exception 'Στήλη mor_ ή hold_ εκτός της lock_billing_plan: θα την έγραφε ο χρήστης';
  end if;

  raise notice 'probe: οι στήλες του εμπόρου γράφονται μόνο με ρόλο υπηρεσίας';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΥΠΟΒΑΘΜΙΣΗ ΠΕΡΙΜΕΝΕΙ ΤΗΝ ΑΝΑΝΕΩΣΗ ΚΑΙ ΔΕΝ ΑΝΑΣΤΑΙΝΕΙ ΝΕΚΡΗ ΣΥΝΔΡΟΜΗ
-- ─────────────────────────────────────────────────────────────────────────
-- Ο ΕΜΠΟΡΟΣ ΔΕΝ ΞΕΡΕΙ ΝΑ ΑΝΑΒΑΛΕΙ. Η παραλλαγή αλλάζει τη στιγμή του
-- αιτήματος, άρα ο webhook γράφει αμέσως το χαμηλότερο πακέτο· ο πελάτης όμως
-- έχει πληρώσει ολόκληρη την περίοδο στο ακριβότερο. Η αναβολή είναι δική μας,
-- και ζει σε αυτές τις δύο στήλες.
--
-- ΚΑΙ ΕΧΕΙ ΜΙΑ ΠΛΕΥΡΑ ΠΟΥ ΔΙΝΕΙ ΔΩΡΕΑΝ ΠΡΟΪΟΝ ΑΝ ΞΕΧΑΣΤΕΙ. Χωρίς τον όρο «όσο
-- η συνδρομή ζει», όποιος υποβαθμίστηκε και μετά σταμάτησε να πληρώνει θα
-- κρατούσε το ακριβό πακέτο ώς την ημερομηνία της κράτησης — και η ημερομηνία
-- τη γράφει ο webhook, δηλαδή θα μπορούσε να είναι έναν ολόκληρο χρόνο μακριά.
do $probe$
declare v_uid uuid := '9e9e9e9e-0000-4000-8000-00000000a1d0';
declare v_rank int;
begin
  insert into auth.users(id, email) values (v_uid, 'ypovathmisi@probe.test')
    on conflict (id) do nothing;

  -- ΠΡΙΝ: πληρωμένο «Ιδιοκτήτης», σφραγισμένη δοκιμή, καμία κράτηση.
  update public.billing_profiles
     set plan = 'solo', trial_used_at = now() - interval '40 days',
         hold_plan = null, hold_until = null
   where user_id = v_uid;
  v_rank := public.user_plan_rank(v_uid);
  if v_rank <> 1 then
    raise exception 'Ο έλεγχος θα ήταν κενός: πληρωμένο solo έδωσε βαθμό % αντί για 1', v_rank;
  end if;

  -- ΜΕΤΑ ΤΗΝ ΥΠΟΒΑΘΜΙΣΗ: ο webhook έγραψε ήδη το χαμηλό πακέτο, η κράτηση
  -- κρατά το πληρωμένο ώς την ανανέωση.
  update public.billing_profiles
     set hold_plan = 'agency', hold_until = now() + interval '10 days'
   where user_id = v_uid;
  v_rank := public.user_plan_rank(v_uid);
  if v_rank <> 3 then
    raise exception 'Η ΥΠΟΒΑΘΜΙΣΗ ΕΓΙΝΕ ΑΜΕΣΩΣ: βαθμός % αντί για 3. Ο πελάτης πλήρωσε τον μήνα και έχασε το Πελατολόγιο την ίδια ώρα.', v_rank;
  end if;

  -- ΣΤΗΝ ΑΝΑΝΕΩΣΗ Η ΚΡΑΤΗΣΗ ΛΗΓΕΙ ΜΟΝΗ ΤΗΣ, χωρίς καμία δουλειά από κανέναν.
  update public.billing_profiles
     set hold_until = now() - interval '1 minute' where user_id = v_uid;
  v_rank := public.user_plan_rank(v_uid);
  if v_rank <> 1 then
    raise exception 'Η κράτηση δεν έληξε στην ώρα της: βαθμός % αντί για 1. Ο πελάτης πληρώνει «Ιδιοκτήτη» και παίρνει «Επαγγελματία».', v_rank;
  end if;

  -- ΚΑΙ ΔΕΝ ΑΝΑΣΤΑΙΝΕΙ ΝΕΚΡΗ ΣΥΝΔΡΟΜΗ. Οταν οι πληρωμές σταματήσουν, ο webhook
  -- γράφει `plan = 'free'`· η κράτηση δεν επιτρέπεται να το ακυρώσει.
  update public.billing_profiles
     set plan = 'free', hold_plan = 'office', hold_until = now() + interval '300 days'
   where user_id = v_uid;
  v_rank := public.user_plan_rank(v_uid);
  if v_rank <> 0 then
    raise exception 'ΔΩΡΕΑΝ ΠΡΟΪΟΝ: η κράτηση κράτησε ζωντανό λογαριασμό χωρίς συνδρομή, βαθμός %', v_rank;
  end if;

  raise notice 'probe: η υποβάθμιση περιμένει την ανανέωση, λήγει μόνη της και δεν ανασταίνει νεκρή συνδρομή';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- ΚΑΜΙΑ ΧΡΕΩΣΗ ΧΩΡΙΣ ΠΡΟΕΙΔΟΠΟΙΗΣΗ ΚΑΙ ΚΑΜΙΑ ΠΡΟΕΙΔΟΠΟΙΗΣΗ ΓΙΑ ΧΡΕΩΣΗ ΠΟΥ
-- ΔΕΝ ΘΑ ΓΙΝΕΙ
-- ─────────────────────────────────────────────────────────────────────────
-- Οι Οροι δεσμεύονται σε ειδοποίηση πριν από κάθε ανανέωση. Η συνάρτηση που
-- τη στέλνει ζει στη βάση, δεν την πιάνει καμία σουίτα TypeScript και έχει
-- τέσσερις τρόπους να είναι σιωπηλά λάθος: να μη στείλει, να στείλει δύο
-- φορές, να στείλει λάθος ποσό, ή να στείλει σε ακυρωμένη συνδρομή.
do $probe$
declare v_uid uuid := 'c4c4c4c4-0000-4000-8000-00000000e1f0';
declare n int; v_amount numeric; v_trial text;
begin
  insert into auth.users(id, email, email_confirmed_at)
       values (v_uid, 'chreosi@probe.test', now())
    on conflict (id) do update set email_confirmed_at = excluded.email_confirmed_at;

  -- Μηνιαία συνδρομή σε δοκιμή, με πρώτη χρέωση σε τρεις ημέρες.
  update public.billing_profiles
     set plan = 'owner', billing_cycle = 'monthly',
         mor_subscription_id = 'sub-probe', mor_ends_at = null,
         mor_renews_at = now() + interval '3 days',
         subscription_status = 'on_trial'
   where user_id = v_uid;

  delete from public.email_outbox where to_email = 'chreosi@probe.test';
  perform public.charge_upcoming_enqueue();

  select count(*) into n from public.email_outbox
   where to_email = 'chreosi@probe.test' and copy_id = 'charge_upcoming';
  if n <> 1 then
    raise exception 'ΧΡΕΩΣΗ ΧΩΡΙΣ ΠΡΟΕΙΔΟΠΟΙΗΣΗ: % μηνύματα αντί για 1. Οι Οροι υπόσχονται ειδοποίηση πριν από κάθε ανανέωση.', n;
  end if;

  select (params->>'amount')::numeric, params->>'trialDaysLeft' into v_amount, v_trial
    from public.email_outbox where to_email = 'chreosi@probe.test' limit 1;
  -- Η ΤΙΜΗ ΤΟΥ «ΙΔΙΟΚΤΗΤΗΣ+» ΑΠΟ ΤΗΝ ΑΠΟΦΑΣΗ ΤΗΣ 10/12/2026 (μετάβαση 20261210110000):
  -- 4,99 τον μήνα, 49,90 τον χρόνο. Γραμμένη εδώ με το χέρι σκόπιμα: αν η
  -- `plan_price` ξεφύγει από την τιμή της σελίδας, η προαναγγελία το πιάνει.
  if v_amount <> 4.99 then
    raise exception 'Λάθος ποσό στην προαναγγελία: % αντί για 4.99', v_amount;
  end if;
  if v_trial is null then
    raise exception 'Η πρώτη χρέωση μετά τη δοκιμή δεν αναγνωρίστηκε ως τέλος δοκιμής';
  end if;

  -- ΔΕΥΤΕΡΗ ΕΚΤΕΛΕΣΗ ΤΗΝ ΕΠΟΜΕΝΗ ΗΜΕΡΑ: ούτε ένα διπλό.
  perform public.charge_upcoming_enqueue();
  select count(*) into n from public.email_outbox
   where to_email = 'chreosi@probe.test' and copy_id = 'charge_upcoming';
  if n <> 1 then
    raise exception 'Διπλή προαναγγελία για την ίδια ανανέωση: % μηνύματα', n;
  end if;

  -- ΑΛΛΗ ΑΝΑΝΕΩΣΗ, ΑΛΛΟ ΜΗΝΥΜΑ. Το κλειδί κρατά την ημερομηνία μέσα του: όταν
  -- η ανανέωση μετακινηθεί (αναβάθμιση που μετέθεσε τον κύκλο) ή όταν έρθει η
  -- επόμενη περίοδος, ο πελάτης ΠΡΕΠΕΙ να ειδοποιηθεί ξανά. Χωρίς την
  -- ημερομηνία στο κλειδί, το πρώτο μήνυμα θα ήταν και το τελευταίο της ζωής
  -- του λογαριασμού: μία ειδοποίηση και μετά χρόνια σιωπηλών χρεώσεων.
  update public.billing_profiles
     set mor_renews_at = now() + interval '2 days' where user_id = v_uid;
  perform public.charge_upcoming_enqueue();
  select count(*) into n from public.email_outbox
   where to_email = 'chreosi@probe.test' and copy_id = 'charge_upcoming';
  if n <> 2 then
    raise exception 'Η ΕΠΟΜΕΝΗ ΑΝΑΝΕΩΣΗ ΔΕΝ ΠΡΟΑΝΑΓΓΕΛΘΗΚΕ: % μηνύματα αντί για 2. Το κλειδί δεν κρατά την ημερομηνία, άρα κάθε λογαριασμός ειδοποιείται μία μόνο φορά στη ζωή του.', n;
  end if;

  -- ΕΤΗΣΙΑ: τρεις ημέρες πριν είναι ΠΟΛΥ ΑΡΓΑ, το παράθυρό της είναι στις 30.
  delete from public.email_outbox where to_email = 'chreosi@probe.test';
  update public.billing_profiles set billing_cycle = 'annual' where user_id = v_uid;
  perform public.charge_upcoming_enqueue();
  select count(*) into n from public.email_outbox where to_email = 'chreosi@probe.test';
  if n <> 0 then
    raise exception 'Η ετήσια ειδοποιήθηκε τρεις ημέρες πριν, ενώ οι Οροι λένε τριάντα';
  end if;

  update public.billing_profiles
     set mor_renews_at = now() + interval '29 days' where user_id = v_uid;
  perform public.charge_upcoming_enqueue();
  select (params->>'amount')::numeric into v_amount
    from public.email_outbox where to_email = 'chreosi@probe.test' limit 1;
  if v_amount is null or v_amount <> 49.90 then
    raise exception 'Η ετήσια δεν ειδοποιήθηκε στις είκοσι εννέα ημέρες, ή με λάθος ποσό: %', v_amount;
  end if;

  -- ΑΚΥΡΩΜΕΝΗ ΣΥΝΔΡΟΜΗ: δεν πρόκειται να χρεώσει, άρα δεν προαναγγέλλει.
  delete from public.email_outbox where to_email = 'chreosi@probe.test';
  update public.billing_profiles
     set mor_ends_at = now() + interval '29 days' where user_id = v_uid;
  perform public.charge_upcoming_enqueue();
  select count(*) into n from public.email_outbox where to_email = 'chreosi@probe.test';
  if n <> 0 then
    raise exception 'ΤΡΟΜΑΚΤΙΚΟ ΚΑΙ ΨΕΥΔΕΣ: ακυρωμένη συνδρομή πήρε υπενθύμιση ανανέωσης';
  end if;

  delete from public.email_outbox where to_email = 'chreosi@probe.test';
  raise notice 'probe: κάθε χρέωση προαναγγέλλεται μία φορά, με το σωστό ποσό και καμία ακυρωμένη';
end $probe$;

-- ΤΟ ΟΡΙΟ ΑΚΙΝΗΤΩΝ ΤΩΝ ΣΕΛΙΔΩΝ ΤΙΜΩΝ (απόφαση ιδιοκτήτη 10/12/2026, 20261210120000):
-- «έως 10» στον «Ιδιοκτήτης+», «έως 50» στον «Επαγγελματίας», χωρίς όριο στο
-- «Επαγγελματίας+». Αν η βάση κόβει νωρίτερα, ο συνδρομητής χάνει ό,τι αγόρασε.
do $probe$
begin
  if public.plan_max_properties(0) <> 1 or public.plan_max_properties(2) <> 10
     or public.plan_max_properties(3) <> 50 or public.plan_max_properties(4) <> 2147483647 then
    raise exception 'ΟΡΙΟ ΑΚΙΝΗΤΩΝ: % / % / % / % αντί για 1 / 10 / 50 / χωρίς όριο',
      public.plan_max_properties(0), public.plan_max_properties(2), public.plan_max_properties(3), public.plan_max_properties(4);
  end if;
  raise notice 'probe: το όριο ακινήτων της βάσης είναι αυτό των σελίδων τιμών';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
--  Η ΙΔΙΩΤΙΚΗ ΔΙΕΥΘΥΝΣΗ: ΤΟ ΚΟΥΠΟΝΙ ΔΕΝ ΔΙΑΒΑΖΕΤΑΙ ΚΑΙ ΔΕΝ ΓΡΑΦΕΤΑΙ ΑΠΟ ΞΕΝΟ
-- ─────────────────────────────────────────────────────────────────────────
--  ΤΙ ΘΑ ΣΗΜΑΙΝΕ ΔΙΑΡΡΟΗ ΕΔΩ. Οποιος ξέρει το κουπόνι κάποιου μπορεί να του
--  στέλνει «λογαριασμούς»: να γεμίσει την ουρά του με σκουπίδια, ή να του
--  υποβάλει παραστατικό που δεν υπάρχει. Και όποιος μπορεί να ΓΡΑΨΕΙ κουπόνι
--  μπορεί να βάλει το ΔΙΚΟ ΤΟΥ στη γραμμή ενός άλλου και να παραλαμβάνει την
--  αλληλογραφία του. Γι' αυτό ο πίνακας δεν έχει καμία πολιτική εγγραφής.
-- ═══════════════════════════════════════════════════════════════════════════

reset role;
set session "probe.uid" = '';

do $probe$
declare
  a uuid := '11111111-1111-1111-1111-111111111111';
  b uuid := '22222222-2222-2222-2222-222222222222';
  ta text; tb text;
begin
  -- ΤΟ ΚΟΥΠΟΝΙ ΓΕΝΝΗΘΗΚΕ ΜΑΖΙ ΜΕ ΤΟΝ ΛΟΓΑΡΙΑΣΜΟ. Κανείς δεν το ζήτησε: οι δύο
  -- χρήστες φτιάχτηκαν στην αρχή αυτού του σεναρίου, πριν υπάρξει η έννοια.
  select token into ta from public.inbound_mailboxes where user_id = a;
  select token into tb from public.inbound_mailboxes where user_id = b;
  if ta is null or tb is null then
    raise exception 'Ο λογαριασμός γεννήθηκε ΧΩΡΙΣ ιδιωτική διεύθυνση: κάθε μήνυμα προς αυτόν θα χανόταν σιωπηλά';
  end if;
  if ta !~ '^[0-9a-f]{16}$' then
    raise exception 'Το κουπόνι δεν έχει τη μορφή που περιμένει η εφαρμογή: %', ta;
  end if;
  if ta = tb then
    raise exception 'ΔΥΟ ΛΟΓΑΡΙΑΣΜΟΙ ΜΕ ΤΟ ΙΔΙΟ ΚΟΥΠΟΝΙ: τα μηνύματα του ενός θα πήγαιναν στον άλλον';
  end if;

  -- Δύο εισερχόμενα, ένα σε καθέναν, γραμμένα με τα δικαιώματα του διακομιστή.
  insert into public.inbound_messages (user_id, provider_id, subject, vendor, amount, due_date, category)
  values (a, 'prov_a_1', 'Λογαριασμός ρεύματος', 'ΔΕΗ', 87.45, date '2026-09-05', 'Ρεύμα'),
         (b, 'prov_b_1', 'Λογαριασμός νερού', 'ΕΥΔΑΠ', 34.20, date '2026-08-20', 'Νερό');
  raise notice 'probe: κάθε λογαριασμός γεννιέται με δική του ιδιωτική διεύθυνση';
end $probe$;

set role authenticated;
set session "probe.uid" = '11111111-1111-1111-1111-111111111111';

do $probe$
declare n int; t text;
begin
  select count(*) into n from public.inbound_mailboxes;
  if n <> 1 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει % κουπόνια αντί για το δικό του', n; end if;

  select count(*) into n from public.inbound_messages;
  if n <> 1 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει % εισερχόμενα αντί για 1', n; end if;
  select count(*) into n from public.inbound_messages where vendor = 'ΕΥΔΑΠ';
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει τον λογαριασμό του Β'; end if;

  -- ΤΟ ΚΟΥΠΟΝΙ ΔΕΝ ΓΡΑΦΕΤΑΙ ΟΥΤΕ ΣΤΟΝ ΕΑΥΤΟ ΣΟΥ. Δεν υπάρχει πολιτική
  -- εγγραφής· ό,τι κι αν στείλει η οθόνη, το Postgres το κόβει.
  begin
    update public.inbound_mailboxes set token = 'ffffffffffffffff'
     where user_id = '11111111-1111-1111-1111-111111111111';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο χρήστης άλλαξε μόνος του το κουπόνι του, χωρίς περιστροφή'; end if;
  exception
    when insufficient_privilege then null;
    when others then if sqlerrm like 'ΔΙΑΡΡΟΗ%' then raise; end if;
  end;

  begin
    insert into public.inbound_mailboxes (user_id, token)
      values ('22222222-2222-2222-2222-222222222222', 'aaaaaaaaaaaaaaaa');
    raise exception 'ΔΙΑΡΡΟΗ: ο Α έγραψε κουπόνι στο όνομα του Β και θα παρελάμβανε τα μηνύματά του';
  exception
    when insufficient_privilege or unique_violation then null;
    when others then if sqlerrm like 'ΔΙΑΡΡΟΗ%' then raise; end if;
  end;

  -- ΚΑΝΕΙΣ ΔΕΝ ΦΥΤΕΥΕΙ ΕΙΣΕΡΧΟΜΕΝΟ. Γράφει μόνο ο διακομιστής, αφού ελέγξει
  -- την υπογραφή του παρόχου· αλλιώς «ήρθε λογαριασμός» θα σήμαινε «το είπα».
  begin
    insert into public.inbound_messages (user_id, provider_id, subject, amount)
      values ('11111111-1111-1111-1111-111111111111', 'plasto_1', 'Δήθεν', 999);
    raise exception 'ΔΙΑΡΡΟΗ: ο χρήστης φύτεψε δικό του «εισερχόμενο»';
  exception
    when insufficient_privilege then null;
    when others then if sqlerrm like 'ΔΙΑΡΡΟΗ%' then raise; end if;
  end;

  -- Ο ΙΔΙΟΣ ΟΜΩΣ ΑΠΟΦΑΣΙΖΕΙ: η κατάσταση αλλάζει, γιατί αυτή είναι η δουλειά του.
  update public.inbound_messages set status = 'dismissed' where provider_id = 'prov_a_1';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Ο ιδιοκτήτης δεν μπόρεσε να απορρίψει το δικό του εισερχόμενο'; end if;

  -- ΤΟ ΤΙ ΕΓΡΑΦΕ ΤΟ ΜΗΝΥΜΑ ΕΙΝΑΙ ΙΣΤΟΡΙΚΟ ΚΑΙ ΔΕΝ ΞΑΝΑΓΡΑΦΕΤΑΙ.
  begin
    update public.inbound_messages set amount = 1 where provider_id = 'prov_a_1';
    raise exception 'ΔΙΑΡΡΟΗ: το ποσό που έγραφε το μήνυμα ξαναγράφτηκε από την οθόνη';
  exception
    when check_violation then null;
    when others then if sqlerrm like 'ΔΙΑΡΡΟΗ%' then raise; end if;
  end;

  update public.inbound_messages set status = 'filed' where provider_id = 'prov_b_1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α άλλαξε % εισερχόμενα του Β', n; end if;

  -- Η ΠΕΡΙΣΤΡΟΦΗ ΕΙΝΑΙ ΔΙΚΑΙΩΜΑ ΤΟΥ ΙΔΙΟΚΤΗΤΗ και αγγίζει ΜΟΝΟ τον ίδιο.
  select public.rotate_inbound_mailbox() into t;
  if t !~ '^[0-9a-f]{16}$' then raise exception 'Η περιστροφή δεν έδωσε κουπόνι: %', t; end if;
  select count(*) into n from public.inbound_mailboxes where token = t;
  if n <> 1 then raise exception 'Το νέο κουπόνι δεν γράφτηκε'; end if;
  raise notice 'probe: το κουπόνι διαβάζεται μόνο από τον κάτοχο, δεν γράφεται από κανέναν και αλλάζει με μία κλήση';
end $probe$;

reset role;
set session "probe.uid" = '';

do $probe$
declare tb text; n int;
begin
  select token into tb from public.inbound_mailboxes where user_id = '22222222-2222-2222-2222-222222222222';
  if tb is null then raise exception 'Η περιστροφή του Α έσβησε το κουπόνι του Β'; end if;
  select count(*) into n from public.inbound_messages where user_id = '22222222-2222-2222-2222-222222222222' and status = 'pending';
  if n <> 1 then raise exception 'Το εισερχόμενο του Β άλλαξε κατάσταση από ξένο χέρι'; end if;
  raise notice 'probe: η περιστροφή του ενός δεν αγγίζει τον άλλον';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
--  Η ΣΥΝΔΡΟΜΗ ΗΜΕΡΟΛΟΓΙΟΥ: ΔΙΚΟ ΚΟΥΠΟΝΙ, ΔΙΚΗ ΚΛΕΙΔΑΡΙΑ
-- ─────────────────────────────────────────────────────────────────────────
--  ΤΙ ΘΑ ΣΗΜΑΙΝΕ ΔΙΑΡΡΟΗ ΕΔΩ. Οποιος διαβάσει το κουπόνι κάποιου βλέπει κάθε
--  προθεσμία, κάθε ποσό και κάθε ημερομηνία πληρωμής του. Και όποιος μπορεί να
--  ΓΡΑΨΕΙ κουπόνι, βάζει το δικό του στη γραμμή ενός άλλου και διαβάζει το
--  ημερολόγιό του για πάντα.
-- ═══════════════════════════════════════════════════════════════════════════

reset role;
set session "probe.uid" = '';

do $probe$
declare
  a uuid := '11111111-1111-1111-1111-111111111111';
  b uuid := '22222222-2222-2222-2222-222222222222';
  ca text; cb text; ia text;
begin
  select token into ca from public.calendar_feed_tokens where user_id = a;
  select token into cb from public.calendar_feed_tokens where user_id = b;
  if ca is null or cb is null then
    raise exception 'Ο λογαριασμός γεννήθηκε ΧΩΡΙΣ συνδρομή ημερολογίου';
  end if;
  if ca !~ '^[0-9a-f]{16,64}$' then
    raise exception 'Το κουπόνι ημερολογίου δεν έχει τη μορφή που περιμένει η διαδρομή: %', ca;
  end if;
  if ca = cb then
    raise exception 'ΔΥΟ ΛΟΓΑΡΙΑΣΜΟΙ ΜΕ ΤΟ ΙΔΙΟ ΚΟΥΠΟΝΙ ΗΜΕΡΟΛΟΓΙΟΥ';
  end if;

  -- ΤΟ ΚΟΥΠΟΝΙ ΤΟΥ ΗΜΕΡΟΛΟΓΙΟΥ ΔΕΝ ΕΙΝΑΙ ΤΟ ΚΟΥΠΟΝΙ ΤΟΥ EMAIL. Αν ήταν, η
  -- διεύθυνση που κάθεται στις ρυθμίσεις κάθε τηλεφώνου θα άνοιγε και την πόρτα
  -- που δέχεται λογαριασμούς.
  select token into ia from public.inbound_mailboxes where user_id = a;
  if ia = ca then
    raise exception 'ΤΟ ΙΔΙΟ ΚΟΥΠΟΝΙ ΓΙΑ ΗΜΕΡΟΛΟΓΙΟ ΚΑΙ ΓΙΑ ΕΙΣΕΡΧΟΜΕΝΑ: δύο ρίσκα σε ένα μυστικό';
  end if;
  raise notice 'probe: κάθε λογαριασμός έχει δική του συνδρομή ημερολογίου, ξένη προς το ταχυδρομείο του';
end $probe$;

-- ΤΟ ΚΟΥΠΟΝΙ ΤΟΥ Α ΓΕΡΝΑΕΙ ΤΕΧΝΗΤΑ, ΜΕ ΤΑ ΔΙΚΑΙΩΜΑΤΑ ΤΟΥ ΔΙΑΚΟΜΙΣΤΗ. Ο ίδιος
-- ο χρήστης ΔΕΝ έχει πολιτική update — γι' αυτό υπάρχει η συνάρτηση
-- περιστροφής — οπότε μια τέτοια γραμμή μέσα στο μπλοκ του χρήστη θα άγγιζε
-- μηδέν γραμμές και ο έλεγχος από κάτω θα ήταν κενός.
update public.calendar_feed_tokens set expires_at = now() - interval '1 day'
 where user_id = '11111111-1111-1111-1111-111111111111';

set role authenticated;
set session "probe.uid" = '11111111-1111-1111-1111-111111111111';

do $probe$
declare n int; t text;
begin
  select count(*) into n from public.calendar_feed_tokens;
  if n <> 1 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει % συνδρομές αντί για τη δική του', n; end if;

  begin
    update public.calendar_feed_tokens set token = 'ffffffffffffffff'
     where user_id = '11111111-1111-1111-1111-111111111111';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο χρήστης άλλαξε μόνος του το κουπόνι ημερολογίου χωρίς περιστροφή'; end if;
  exception
    when insufficient_privilege then null;
    when others then if sqlerrm like 'ΔΙΑΡΡΟΗ%' then raise; end if;
  end;

  -- Ο πίνακας ΕΧΕΙ πολιτική insert (από το baseline), αλλά με `with check` στον
  -- ίδιο τον χρήστη: γραμμή στο όνομα άλλου δεν περνά.
  begin
    insert into public.calendar_feed_tokens (user_id, token)
      values ('22222222-2222-2222-2222-222222222222', 'bbbbbbbbbbbbbbbb');
    raise exception 'ΔΙΑΡΡΟΗ: ο Α έγραψε κουπόνι ημερολογίου στο όνομα του Β';
  exception
    when insufficient_privilege or unique_violation then null;
    when others then if sqlerrm like 'ΔΙΑΡΡΟΗ%' then raise; end if;
  end;

  select public.rotate_calendar_feed() into t;
  if t !~ '^[0-9a-f]{16,64}$' then raise exception 'Η περιστροφή ημερολογίου δεν έδωσε κουπόνι: %', t; end if;
  select count(*) into n from public.calendar_feed_tokens where token = t;
  if n <> 1 then raise exception 'Το νέο κουπόνι ημερολογίου δεν γράφτηκε'; end if;
  select count(*) into n from public.calendar_feed_tokens
   where token = t and expires_at > now() + interval '700 days';
  if n <> 1 then raise exception 'Η ΝΕΑ ΔΙΕΥΘΥΝΣΗ ΚΛΗΡΟΝΟΜΗΣΕ ΤΗ ΛΗΞΗ ΤΗΣ ΠΑΛΙΑΣ'; end if;
  raise notice 'probe: η συνδρομή διαβάζεται μόνο από τον κάτοχο και αλλάζει με μία κλήση';
end $probe$;

reset role;
set session "probe.uid" = '';

-- ═══════════════════════════════════════════════════════════════════════════
--  ΟΙ ΣΥΝΔΡΟΜΕΣ ΕΙΔΟΠΟΙΗΣΕΩΝ: ΔΙΚΗ ΣΟΥ ΣΥΣΚΕΥΗ, ΔΙΚΕΣ ΣΟΥ ΕΙΔΟΠΟΙΗΣΕΙΣ
-- ─────────────────────────────────────────────────────────────────────────
--  ΤΙ ΘΑ ΣΗΜΑΙΝΕ ΔΙΑΡΡΟΗ ΕΔΩ. Οποιος διαβάσει τη γραμμή ενός άλλου παίρνει τη
--  διεύθυνση push της συσκευής του ΚΑΙ τα κλειδιά κρυπτογράφησης — δηλαδή
--  μπορεί να στείλει ό,τι θέλει στο κλειδωμένο κινητό του, με το όνομά μας.
-- ═══════════════════════════════════════════════════════════════════════════

reset role;
set session "probe.uid" = '';

insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
values ('11111111-1111-1111-1111-111111111111', 'https://push.example/A', 'kA', 'aA'),
       ('22222222-2222-2222-2222-222222222222', 'https://push.example/B', 'kB', 'aB');
update public.push_subscriptions set failures = 3, last_sent_at = now()
 where endpoint = 'https://push.example/A';

set role authenticated;
set session "probe.uid" = '11111111-1111-1111-1111-111111111111';

do $probe$
declare n int; f int;
begin
  select count(*) into n from public.push_subscriptions;
  if n <> 1 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει % συνδρομές συσκευών αντί για τη δική του', n; end if;

  select count(*) into n from public.push_subscriptions where endpoint = 'https://push.example/B';
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει τα κλειδιά της συσκευής του Β'; end if;

  -- Η ΔΙΚΗ ΤΟΥ ΣΥΣΚΕΥΗ ΞΑΝΑΓΡΑΦΕΤΑΙ: ο περιηγητής ανανεώνει κλειδιά.
  update public.push_subscriptions set p256dh = 'kA2' where endpoint = 'https://push.example/A';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Ο χρήστης δεν μπόρεσε να ανανεώσει τα κλειδιά της συσκευής του'; end if;

  -- ΤΟ ΙΣΤΟΡΙΚΟ ΑΠΟΣΤΟΛΗΣ ΟΜΩΣ ΔΕΝ ΕΙΝΑΙ ΔΙΚΟ ΤΟΥ. Κρίνει πότε σβήνεται μια
  -- νεκρή συνδρομή· αν το έγραφε ο πελάτης, δεν θα έσβηνε ποτέ.
  update public.push_subscriptions set failures = 0, last_sent_at = null
   where endpoint = 'https://push.example/A';
  select failures into f from public.push_subscriptions where endpoint = 'https://push.example/A';
  if f <> 3 then raise exception 'ΔΙΑΡΡΟΗ: ο χρήστης μηδένισε μόνος του τις αποτυχίες (%)', f; end if;

  begin
    insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
      values ('22222222-2222-2222-2222-222222222222', 'https://push.example/C', 'kC', 'aC');
    raise exception 'ΔΙΑΡΡΟΗ: ο Α έγραψε συνδρομή στο όνομα του Β';
  exception
    when insufficient_privilege then null;
    when others then if sqlerrm like 'ΔΙΑΡΡΟΗ%' then raise; end if;
  end;

  delete from public.push_subscriptions where endpoint = 'https://push.example/B';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α έσβησε τη συσκευή του Β'; end if;

  raise notice 'probe: κάθε συσκευή ανήκει σε έναν και το ιστορικό αποστολής το γράφει ο διακομιστής';
end $probe$;

reset role;
set session "probe.uid" = '';

-- ═══════════════════════════════════════════════════════════════════════════
--  ΟΙ ΚΑΝΟΝΕΣ ΚΑΤΗΓΟΡΙΩΝ: Η ΛΟΓΙΣΤΙΚΗ ΕΠΙΛΟΓΗ ΤΟΥ ΕΝΟΣ ΔΕΝ ΠΑΕΙ ΣΤΟΝ ΑΛΛΟΝ
-- ─────────────────────────────────────────────────────────────────────────
--  ΤΙ ΘΑ ΣΗΜΑΙΝΕ ΔΙΑΡΡΟΗ ΕΔΩ. Η κατηγορία κρίνει την ΕΚΠΕΣΙΜΟΤΗΤΑ, δηλαδή
--  φόρο. Ενας κανόνας που περνά από τα βιβλία του ενός στα βιβλία του άλλου
--  αλλάζει τη φορολογική του δήλωση χωρίς να το ξέρει και ο κατάλογος των
--  παρόχων του είναι από μόνος του εικόνα της περιουσίας του.
-- ═══════════════════════════════════════════════════════════════════════════

reset role;
set session "probe.uid" = '';

insert into public.category_hints (user_id, vendor_key, category)
values ('11111111-1111-1111-1111-111111111111', 'zacharopoulos', 'Υδραυλικός'),
       ('22222222-2222-2222-2222-222222222222', 'papadopoulos', 'Ηλεκτρολόγος');

set role authenticated;
set session "probe.uid" = '11111111-1111-1111-1111-111111111111';

do $probe$
declare n int; c text;
begin
  select count(*) into n from public.category_hints;
  if n <> 1 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει % κανόνες αντί για τον δικό του', n; end if;

  select count(*) into n from public.category_hints where vendor_key = 'papadopoulos';
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α βλέπει τους παρόχους του Β'; end if;

  -- Ο ΔΙΚΟΣ ΤΟΥ ΚΑΝΟΝΑΣ ΑΛΛΑΖΕΙ: δεύτερη διόρθωση για τον ίδιο πάροχο.
  update public.category_hints set category = 'Επισκευή' where vendor_key = 'zacharopoulos';
  select category into c from public.category_hints where vendor_key = 'zacharopoulos';
  if c <> 'Επισκευή' then raise exception 'Ο χρήστης δεν μπόρεσε να διορθώσει τον κανόνα του (%)', c; end if;

  -- ΚΑΙ ΣΒΗΝΕΤΑΙ: όταν ξαναδιαλέξει ό,τι λέει η ταξινομία, ο κανόνας φεύγει.
  delete from public.category_hints where vendor_key = 'zacharopoulos';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Ο χρήστης δεν μπόρεσε να ακυρώσει τον κανόνα του'; end if;

  begin
    insert into public.category_hints (user_id, vendor_key, category)
      values ('22222222-2222-2222-2222-222222222222', 'nea', 'Κήπος');
    raise exception 'ΔΙΑΡΡΟΗ: ο Α έγραψε κανόνα στα βιβλία του Β';
  exception
    when insufficient_privilege then null;
    when others then if sqlerrm like 'ΔΙΑΡΡΟΗ%' then raise; end if;
  end;

  delete from public.category_hints where vendor_key = 'papadopoulos';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α έσβησε τον κανόνα του Β';
  end if;

  raise notice 'probe: οι κανόνες κατηγοριών μένουν στα βιβλία εκείνου που τους έγραψε';
end $probe$;

reset role;
set session "probe.uid" = '';

-- ═══════════════════════════════════════════════════════════════════════════
-- Ο ΛΟΓΑΡΙΑΣΜΟΣ ΧΩΡΙΣ ΣΥΝΔΡΟΜΗ: ΤΑ ΤΡΙΑ ΦΡΕΝΑ, ΔΟΚΙΜΑΣΜΕΝΑ ΕΝΑ ΕΝΑ
-- ─────────────────────────────────────────────────────────────────────────
-- Αυτός ο μηχανισμός ΣΒΗΝΕΙ ΔΕΔΟΜΕΝΑ. Δεν αρκεί «τρέχει η μετανάστευση»: το
-- ερώτημα είναι αν αρνείται να σβήσει σε καθεμία από τις καταστάσεις όπου η
-- διαγραφή θα ήταν λάθος. Επτά καταστάσεις, μία μία, με πραγματικό ρολόι.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';

do $probe$
declare
  v_uid  uuid := 'eeeeeeee-0000-0000-0000-000000000002';
  v_mail text := 'lapse-probe@example.gr';
  v_when timestamptz;
  res    json;
  n      int;
begin
  insert into auth.users (id, email) values (v_uid, v_mail);
  insert into public.billing_profiles (user_id) values (v_uid) on conflict (user_id) do nothing;
  update public.billing_profiles set plan = 'free', comp_until = null, trial_used_at = now()
   where user_id = v_uid;
  insert into public.user_properties (user_id, name) values (v_uid, 'Το σπίτι που λήγει');

  -- ΠΡΟΫΠΟΘΕΣΗ: ο λογαριασμός ΟΝΤΩΣ μετριέται μηδέν. Χωρίς αυτό, όσα
  -- ακολουθούν θα περνούσαν επειδή δεν υπάρχει τίποτα να σβηστεί.
  if public.user_plan_rank(v_uid) <> 0 then
    raise exception 'Ο έλεγχος είναι κενός: ο λογαριασμός μετρήθηκε επίπεδο %', public.user_plan_rank(v_uid);
  end if;

  -- ── ΦΡΕΝΟ 1: χωρίς ενεργή χρέωση, το ρολόι δεν ξεκινά καν ──────────────
  perform public.sweep_lapsed_accounts(false);
  select lapsed_at into v_when from public.billing_profiles where user_id = v_uid;
  if v_when is not null then
    raise exception 'ΦΡΕΝΟ 1 ΣΠΑΣΕ: ξεκίνησε ρολόι διαγραφής ενώ η χρέωση δεν είναι ενεργή';
  end if;

  -- ── Με ενεργή χρέωση, το ρολόι ξεκινά ΤΩΡΑ (ΦΡΕΝΟ 3) ──────────────────
  perform public.sweep_lapsed_accounts(true);
  select lapsed_at into v_when from public.billing_profiles where user_id = v_uid;
  if v_when is null then
    raise exception 'Ο σαρωτής δεν ξεκίνησε ρολόι σε λογαριασμό χωρίς συνδρομή';
  end if;
  if v_when < now() - interval '1 minute' then
    raise exception 'ΦΡΕΝΟ 3 ΣΠΑΣΕ: το ρολόι ξεκίνησε αναδρομικά, στις %', v_when;
  end if;

  -- ── Πριν την προθεσμία δεν σβήνει τίποτα ───────────────────────────────
  res := public.purge_lapsed_account(v_uid, true);
  if res->>'skipped' <> 'not_due' then
    raise exception 'Σβήστηκε λογαριασμός πριν τη λήξη της προθεσμίας: %', res;
  end if;

  -- Από εδώ και κάτω η προθεσμία έχει περάσει: το ρολόι πάει πίσω όσο η χάρη.
  update public.billing_profiles
     set lapsed_at = now() - ((public.account_grace_days() + 1) || ' days')::interval
   where user_id = v_uid;

  -- ── ΦΡΕΝΟ 1 ΚΑΙ ΣΤΗΝ ΙΔΙΑ ΤΗ ΔΙΑΓΡΑΦΗ ────────────────────────────────
  res := public.purge_lapsed_account(v_uid, false);
  if res->>'skipped' <> 'billing_not_live' then
    raise exception 'ΦΡΕΝΟ 1 ΣΠΑΣΕ: η διαγραφή προχώρησε με τη χρέωση ανενεργή: %', res;
  end if;

  -- ── ΦΡΕΝΟ 2: πλήρωσε ανάμεσα στη σάρωση και στην πράξη ─────────────────
  update public.billing_profiles set plan = 'solo' where user_id = v_uid;
  res := public.purge_lapsed_account(v_uid, true);
  if res->>'skipped' <> 'has_plan' then
    raise exception 'ΦΡΕΝΟ 2 ΣΠΑΣΕ: σβήστηκε λογαριασμός που είχε αποκτήσει πακέτο: %', res;
  end if;
  -- …και ο σαρωτής μηδενίζει το ρολόι του, αντί να το αφήνει να τρέχει.
  perform public.sweep_lapsed_accounts(true);
  select lapsed_at into v_when from public.billing_profiles where user_id = v_uid;
  if v_when is not null then
    raise exception 'Ο σαρωτής άφησε ρολόι διαγραφής σε συνδρομητή';
  end if;

  -- ── Ο ΔΙΑΧΕΙΡΙΣΤΗΣ ΔΕΝ ΧΡΟΝΟΜΕΤΡΕΙΤΑΙ ΠΟΤΕ ───────────────────────────
  update public.billing_profiles set plan = 'free' where user_id = v_uid;
  insert into public.app_admins (email) values (v_mail);
  perform public.sweep_lapsed_accounts(true);
  select lapsed_at into v_when from public.billing_profiles where user_id = v_uid;
  if v_when is not null then
    raise exception 'Ξεκίνησε ρολόι διαγραφής σε λογαριασμό διαχειριστή';
  end if;

  -- ── Η ΠΑΥΣΗ ΔΕΝ ΕΙΝΑΙ ΕΓΚΑΤΑΛΕΙΨΗ ────────────────────────────────────
  -- Ο πελάτης πατά «παύση» στην πύλη του εμπόρου: το πακέτο πέφτει σε «free»
  -- γιατί η παύση δεν δίνει πρόσβαση, αλλά η συνδρομή του υπάρχει και η κάρτα
  -- του είναι δηλωμένη. Σβήνοντάς τον, χάναμε ΚΑΙ τα δεδομένα του ΚΑΙ το
  -- `mor_subscription_id`, δηλαδή το μοναδικό αναγνωριστικό με το οποίο θα
  -- μπορούσαμε να ακυρώσουμε στον έμπορο.
  delete from public.app_admins where lower(btrim(email)) = v_mail;
  update public.billing_profiles
     set plan = 'free', lapsed_at = null,
         mor_subscription_id = 'sub_probe_1', subscription_status = 'paused'
   where user_id = v_uid;
  perform public.sweep_lapsed_accounts(true);
  select lapsed_at into v_when from public.billing_profiles where user_id = v_uid;
  if v_when is not null then
    raise exception 'Ξεκίνησε ρολόι διαγραφής σε συνδρομητή που πάτησε παύση';
  end if;
  update public.billing_profiles
     set lapsed_at = now() - ((public.account_grace_days() + 1) || ' days')::interval
   where user_id = v_uid;
  res := public.purge_lapsed_account(v_uid, true);
  if res->>'skipped' <> 'exempt' then
    raise exception 'Σβήστηκε λογαριασμός με ζωντανή συνδρομή στον έμπορο: %', res;
  end if;

  -- Το ίδιο για την αποτυχημένη είσπραξη: κάρτα που έληξε, όχι άνθρωπος που έφυγε.
  update public.billing_profiles set subscription_status = 'unpaid' where user_id = v_uid;
  res := public.purge_lapsed_account(v_uid, true);
  if res->>'skipped' <> 'exempt' then
    raise exception 'Σβήστηκε λογαριασμός σε ανείσπρακτη συνδρομή: %', res;
  end if;

  -- ΚΑΙ ΟΤΑΝ Ο ΕΜΠΟΡΟΣ ΛΕΕΙ ΟΤΙ ΤΕΛΕΙΩΣΕ, Η ΠΡΟΣΤΑΣΙΑ ΦΕΥΓΕΙ. Αλλιώς τα δύο
  -- παραπάνω θα σήμαιναν «κανένας συνδρομητής δεν σβήνεται ποτέ», που είναι
  -- άλλο σφάλμα με το ίδιο πράσινο.
  update public.billing_profiles set subscription_status = 'expired' where user_id = v_uid;
  if public.account_is_exempt(v_uid) then
    raise exception 'Ληγμένη συνδρομή κρατά τον λογαριασμό εξαιρεμένο για πάντα';
  end if;

  -- ── ΚΑΙ ΟΤΑΝ ΙΣΧΥΟΥΝ ΟΛΑ, ΣΒΗΝΕΙ ΠΡΑΓΜΑΤΙΚΑ ──────────────────────────
  -- Αλλιώς τα έξι παραπάνω θα αποδείκνυαν απλώς έναν μηχανισμό που δεν κάνει
  -- τίποτα ποτέ και θα περνούσαν όλα πράσινα.
  update public.billing_profiles
     set mor_subscription_id = null, subscription_status = null
   where user_id = v_uid;
  perform public.sweep_lapsed_accounts(true);
  update public.billing_profiles
     set lapsed_at = now() - ((public.account_grace_days() + 1) || ' days')::interval
   where user_id = v_uid;
  res := public.purge_lapsed_account(v_uid, true);
  if res->>'skipped' is not null then
    raise exception 'Ο λογαριασμός δεν σβήστηκε ενώ ίσχυαν όλα: %', res;
  end if;
  if exists (select 1 from auth.users where id = v_uid) then
    raise exception 'Ο λογαριασμός χωρίς συνδρομή επέζησε της προθεσμίας του';
  end if;
  select count(*) into n from public.user_properties where user_id = v_uid;
  if n <> 0 then
    raise exception 'Τα ακίνητα επέζησαν της αυτόματης διαγραφής';
  end if;

  raise notice 'probe: ο λογαριασμός χωρίς συνδρομή σβήνει στην ώρα του και μόνο τότε';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- ΚΑΙ ΤΟ ΗΜΕΡΗΣΙΟ ΠΕΡΑΣΜΑ, ΜΕ ΤΙΣ ΠΡΟΕΠΙΛΟΓΕΣ ΤΟΥ
-- ─────────────────────────────────────────────────────────────────────────
-- Ο προηγούμενος έλεγχος περνούσε το φρένο ΡΗΤΑ ως όρισμα. Το χρονόμετρο
-- όμως δεν περνά τίποτα: καλεί `sweep_and_purge_lapsed()` σκέτο και το φρένο
-- βγαίνει μόνο του από τη `billing_is_live()`. Αν αυτή η προεπιλογή είναι
-- λάθος, όλα τα παραπάνω περνούν πράσινα και το χρονόμετρο σβήνει τους
-- πάντες την πρώτη νύχτα. Εδώ δοκιμάζεται ΑΚΡΙΒΩΣ η διαδρομή του cron.
-- ═══════════════════════════════════════════════════════════════════════════
do $probe$
declare
  v_uid   uuid := 'eeeeeeee-0000-0000-0000-000000000003';
  v_payer uuid := 'eeeeeeee-0000-0000-0000-000000000004';
  out     json;
begin
  insert into auth.users (id, email) values (v_uid, 'krono-probe@example.gr');
  insert into public.billing_profiles (user_id) values (v_uid) on conflict (user_id) do nothing;
  update public.billing_profiles
     set plan = 'free', comp_until = null, trial_used_at = now(),
         lapsed_at = now() - ((public.account_grace_days() + 1) || ' days')::interval
   where user_id = v_uid;

  -- ΚΑΝΕΝΑΣ ΔΕΝ ΠΛΗΡΩΣΕ ΠΟΤΕ. Προηγούμενοι έλεγχοι αυτού του αρχείου
  -- (ο χειριστής του εμπόρου) αφήνουν πίσω τους συνδρομές, οπότε η κατάσταση
  -- «πριν ανοίξει το ταμείο» στήνεται ρητά. Η βάση είναι μιας χρήσης.
  update public.billing_profiles set mor_subscription_id = null
   where mor_subscription_id is not null;
  if public.billing_is_live() then
    raise exception 'Ο έλεγχος είναι κενός: η βάση θεωρεί ήδη ενεργή τη χρέωση';
  end if;
  out := public.sweep_and_purge_lapsed();
  if (out->>'live')::boolean then
    raise exception 'Το ημερήσιο πέρασμα θεώρησε ενεργή τη χρέωση χωρίς καμία συνδρομή: %', out;
  end if;
  if (out->>'erased')::int <> 0 or not exists (select 1 from auth.users where id = v_uid) then
    raise exception 'ΦΡΕΝΟ 1 ΣΠΑΣΕ ΣΤΟ ΧΡΟΝΟΜΕΤΡΟ: σβήστηκε λογαριασμός πριν ανοίξει το ταμείο: %', out;
  end if;

  -- Ανοίγει το ταμείο: ένας συνδρομητής, αληθινός, με αναγνωριστικό εμπόρου.
  insert into auth.users (id, email) values (v_payer, 'syndromitis-probe@example.gr');
  insert into public.billing_profiles (user_id) values (v_payer) on conflict (user_id) do nothing;
  update public.billing_profiles set mor_subscription_id = 'sub_probe_1' where user_id = v_payer;
  if not public.billing_is_live() then
    raise exception 'Η βάση δεν αναγνώρισε ενεργή χρέωση ενώ υπάρχει συνδρομή εμπόρου';
  end if;

  -- Το ρολόι είχε μηδενιστεί από το προηγούμενο πέρασμα· ξαναγυρίζει πίσω.
  update public.billing_profiles
     set lapsed_at = now() - ((public.account_grace_days() + 1) || ' days')::interval
   where user_id = v_uid;
  out := public.sweep_and_purge_lapsed();
  if (out->>'erased')::int <> 1 then
    raise exception 'Το ημερήσιο πέρασμα δεν έσβησε τον ληγμένο λογαριασμό: %', out;
  end if;
  if exists (select 1 from auth.users where id = v_uid) then
    raise exception 'Ο ληγμένος λογαριασμός επέζησε του ημερήσιου περάσματος';
  end if;
  -- Και ο συνδρομητής δεν ακουμπήθηκε.
  if not exists (select 1 from auth.users where id = v_payer) then
    raise exception 'ΤΟ ΠΕΡΑΣΜΑ ΕΣΒΗΣΕ ΣΥΝΔΡΟΜΗΤΗ';
  end if;

  raise notice 'probe: το ημερήσιο πέρασμα δεν αγγίζει τίποτα πριν ανοίξει το ταμείο';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
--  ΠΟΙΟΣ ΕΣΒΗΣΕ ΤΟ ΑΚΙΝΗΤΟ ΚΑΙ ΣΕ ΠΟΙΟΥ ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΓΡΑΦΕΤΑΙ
-- ─────────────────────────────────────────────────────────────────────────
--  Ενα μέλος με `can_edit` σβήνει ακίνητο του ιδιοκτήτη και καταρρέουν τριάντα
--  ένα πίνακες. Η `log_activity` έγραφε `user_id = auth.uid()`, δηλαδή τον
--  ΔΡΑΣΤΗ και η `my_activity` επιστρέφει «user_id = auth.uid() or actor_id =
--  auth.uid()». Αρα η γραμμή ελέγχου έμπαινε στο ημερολόγιο ΤΟΥ ΜΕΛΟΥΣ και ο
--  ιδιοκτήτης δεν τη έβλεπε ποτέ.
--
--  Ο έλεγχος απαιτεί τρία: η γραμμή να φτάνει στον ΙΔΙΟΚΤΗΤΗ, να ονομάζει τον
--  δράστη και να ΕΠΙΖΕΙ της διαγραφής του ακινήτου.
-- ═══════════════════════════════════════════════════════════════════════════
set role postgres;
set session "probe.uid" = '';

do $probe$
declare
  a     uuid := '11111111-1111-1111-1111-111111111111';
  pa    uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  m_yes uuid := '66666666-6666-6666-6666-666666666666';
  org   uuid := '77777777-7777-7777-7777-777777777777';
begin
  -- Το μέλος αποκτά και δικαίωμα επεξεργασίας, που είναι αυτό που δίνει DELETE.
  update public.organization_members set can_edit = true
   where org_id = org and user_id = m_yes;
  if not exists (select 1 from public.user_properties where id = pa and user_id = a) then
    raise exception 'Ο έλεγχος είναι κενός: λείπει το ακίνητο του οργανισμού';
  end if;
  raise notice 'probe: το μέλος πήρε can_edit στο ακίνητο του ιδιοκτήτη';
end $probe$;

-- Το ΜΕΛΟΣ σβήνει το ακίνητο του ιδιοκτήτη, αφού πρώτα γράψει τη γραμμή ελέγχου.
set role authenticated;
set session "probe.uid" = '66666666-6666-6666-6666-666666666666';

do $probe$
declare
  pa uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  n int;
begin
  perform public.log_activity('property_deleted', 'property', pa::text,
                              jsonb_build_object('name', 'Του Α'));
  delete from public.user_properties where id = pa;
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'Το μέλος με can_edit ΔΕΝ έσβησε το ακίνητο: % γραμμές', n;
  end if;
  raise notice 'probe: το μέλος έσβησε το ακίνητο και έγραψε γραμμή ελέγχου';
end $probe$;

-- Ο ΙΔΙΟΚΤΗΤΗΣ ανοίγει το ημερολόγιό του.
set session "probe.uid" = '11111111-1111-1111-1111-111111111111';

do $probe$
declare
  pa uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  r  record;
  n  int;
begin
  select count(*) into n from public.my_activity(100)
   where action = 'property_deleted' and entity_id = pa::text;
  if n <> 1 then
    raise exception 'Ο ΙΔΙΟΚΤΗΤΗΣ ΔΕΝ ΒΛΕΠΕΙ τη διαγραφή του ακινήτου του: % γραμμές', n;
  end if;

  select * into r from public.my_activity(100)
   where action = 'property_deleted' and entity_id = pa::text;
  if r.actor_email is distinct from 'me-oikonomika@probe.test' then
    raise exception 'Η γραμμή δεν ονομάζει τον δράστη: %', r.actor_email;
  end if;
  if r.user_id <> '11111111-1111-1111-1111-111111111111'::uuid then
    raise exception 'Η γραμμή γράφτηκε σε λάθος ημερολόγιο: %', r.user_id;
  end if;
  if r.metadata->>'name' is distinct from 'Του Α' then
    raise exception 'Χάθηκε το όνομα του ακινήτου που σβήστηκε: %', r.metadata;
  end if;
  -- ΚΑΙ ΤΟ ΑΚΙΝΗΤΟ ΟΝΤΩΣ ΕΦΥΓΕ: η γραμμή ελέγχου επέζησε του γεγονότος.
  if exists (select 1 from public.user_properties where id = pa) then
    raise exception 'Ο έλεγχος είναι κενός: το ακίνητο δεν σβήστηκε';
  end if;

  raise notice 'probe: ο ιδιοκτήτης βλέπει ΠΟΙΟΣ έσβησε το ακίνητό του και το ίχνος επέζησε';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
--  Η ΔΙΑΓΡΑΦΗ ΜΙΣΘΩΤΗ ΔΕΝ ΑΦΗΝΕΙ ΑΠΟΔΕΙΞΕΙΣ ΠΟΥ ΔΕΙΧΝΟΥΝ ΣΤΟ ΠΟΥΘΕΝΑ
-- ─────────────────────────────────────────────────────────────────────────
--  Πριν το 20260824100000, δεκαπέντε στήλες `uuid` έδειχναν σε δικό μας πίνακα
--  ΧΩΡΙΣ ξένο κλειδί. Σβήνοντας μισθωτή, η απόδειξη είσπραξης κρατούσε
--  `tenant_id` που δεν αντιστοιχούσε σε τίποτα: η οθόνη έδειχνε είσπραξη χωρίς
--  όνομα και το ημερολόγιο επικοινωνίας κρατούσε συνομιλίες με άνθρωπο που δεν
--  υπάρχει.
--
--  Ο έλεγχος απαιτεί ΔΥΟ ΔΙΑΦΟΡΕΤΙΚΕΣ συμπεριφορές, γιατί δεν είναι όλες
--  CASCADE: η είσπραξη ΕΠΙΖΕΙ με κενό μισθωτή (το ποσό μπήκε στο ταμείο), το
--  ημερολόγιο επικοινωνίας ΦΕΥΓΕΙ (δεν έχει νόημα χωρίς τον μισθωτή του).
-- ═══════════════════════════════════════════════════════════════════════════
set role postgres;
set session "probe.uid" = '';

do $probe$
declare
  b   uuid := '22222222-2222-2222-2222-222222222222';
  pb  uuid := 'bbbbbbbb-0000-0000-0000-000000000001';
  t   uuid := 'cccccccc-0000-0000-0000-000000000009';
  n   int;
  v   numeric;
begin
  insert into public.tenants (id, property_id, user_id, full_name, monthly_rent)
       values (t, pb, b, 'Μισθωτής προς διαγραφή', 500.00);
  insert into public.rent_payments (user_id, property_id, tenant_id, amount, payment_date, status)
       values (b, pb, t, 500.00, current_date, 'paid');
  insert into public.tenant_comm_log (user_id, property_id, tenant_id, type, summary, date)
       values (b, pb, t, 'email', 'Υπενθύμιση ενοικίου', current_date);

  delete from public.tenants where id = t;

  -- Η ΕΙΣΠΡΑΞΗ ΕΠΙΖΕΙ, ΜΕ ΚΕΝΟ ΜΙΣΘΩΤΗ. Το ποσό μπήκε στο ταμείο και στα
  -- βιβλία· δεν σβήνεται επειδή έφυγε ο άνθρωπος.
  select count(*) into n from public.rent_payments where property_id = pb;
  if n <> 1 then
    raise exception 'Η είσπραξη χάθηκε μαζί με τον μισθωτή: % γραμμές', n;
  end if;
  select amount into v from public.rent_payments where property_id = pb;
  if v is distinct from 500.00 then
    raise exception 'Το ποσό της είσπραξης άλλαξε: %', v;
  end if;
  select count(*) into n from public.rent_payments where property_id = pb and tenant_id is not null;
  if n <> 0 then
    raise exception 'ΟΡΦΑΝΗ ΑΝΑΦΟΡΑ: η είσπραξη δείχνει ακόμη σε σβησμένο μισθωτή';
  end if;

  -- ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΕΠΙΚΟΙΝΩΝΙΑΣ ΦΕΥΓΕΙ: είναι επικοινωνία ΜΕ ΑΥΤΟΝ.
  select count(*) into n from public.tenant_comm_log where property_id = pb;
  if n <> 0 then
    raise exception 'Το ημερολόγιο επικοινωνίας επέζησε του μισθωτή: % γραμμές', n;
  end if;

  raise notice 'probe: η είσπραξη επιζεί χωρίς μισθωτή, η επικοινωνία φεύγει μαζί του';
end $probe$;

-- ── ΚΑΙ Η ΔΑΠΑΝΗ ΕΠΙΖΕΙ ΤΗΣ ΔΙΑΓΡΑΦΗΣ ΤΟΥ ΠΡΟΜΗΘΕΥΤΗ ─────────────────────
do $probe$
declare
  b  uuid := '22222222-2222-2222-2222-222222222222';
  pb uuid := 'bbbbbbbb-0000-0000-0000-000000000001';
  k  uuid := 'dddddddd-0000-0000-0000-000000000009';
  n  int;
begin
  insert into public.contacts (id, user_id, property_id, role, full_name)
       values (k, b, pb, 'plumber', 'Υδραυλικός');
  insert into public.expenses (user_id, property_id, contact_id, amount, description, category, date)
       values (b, pb, k, 120.00, 'Επισκευή', 'other', current_date);

  delete from public.contacts where id = k;

  select count(*) into n from public.expenses where property_id = pb and amount = 120.00;
  if n <> 1 then
    raise exception 'Η δαπάνη χάθηκε μαζί με τον προμηθευτή: % γραμμές', n;
  end if;
  select count(*) into n from public.expenses where property_id = pb and contact_id is not null;
  if n <> 0 then
    raise exception 'ΟΡΦΑΝΗ ΑΝΑΦΟΡΑ: η δαπάνη δείχνει ακόμη σε σβησμένη επαφή';
  end if;

  raise notice 'probe: η δαπάνη επιζεί του προμηθευτή της, χωρίς ορφανή αναφορά';
end $probe$;

-- ── Ο ΔΟΚΙΜΑΣΤΗΣ ΔΕΝ ΜΠΑΙΝΕΙ ΠΟΤΕ ΣΤΗ ΣΕΙΡΑ ΤΗΣ ΔΙΑΓΡΑΦΗΣ ────────────────
-- Δεν πληρώνει συνδρομή εξ ορισμού, άρα το μηδενικό επίπεδο δεν σημαίνει
-- εγκαταλειμμένος λογαριασμός. Οσο η `account_is_exempt` δεν τον ήξερε, ο
-- σαρωτής του ξεκινούσε ρολόι και στις τριάντα ημέρες τον έσβηνε.
do $probe$
declare
  t uuid := '33333333-3333-3333-3333-333333333331';
begin
  insert into auth.users (id, email) values (t, 'dokimastis@properwise.gr');
  -- Το `trial_used_at` σφραγίζεται, αλλιώς ισχύει η τοπική δοκιμή των πρώτων
  -- ημερών και ο λογαριασμός θα είχε επίπεδο για λόγο άσχετο με τη δοκιμή εδώ.
  insert into public.billing_profiles (user_id, plan, trial_used_at) values (t, 'free', now())
    on conflict (user_id) do update set plan = 'free', tester_since = null, trial_used_at = now();

  if public.user_plan_rank(t) <> 0 then
    raise exception 'Η δοκιμή στήθηκε λάθος: ο λογαριασμός έχει ήδη επίπεδο';
  end if;
  if public.account_is_exempt(t) then
    raise exception 'Λογαριασμός χωρίς συνδρομή και χωρίς ιδιότητα δοκιμαστή εξαιρείται';
  end if;

  update public.billing_profiles set tester_since = now() where user_id = t;
  if not public.account_is_exempt(t) then
    raise exception 'Ο ΔΟΚΙΜΑΣΤΗΣ ΜΠΑΙΝΕΙ ΣΤΗ ΣΕΙΡΑ ΤΗΣ ΔΙΑΓΡΑΦΗΣ';
  end if;

  -- Και ο σαρωτής δεν του ξεκινά ρολόι.
  perform public.sweep_lapsed_accounts(true);
  if exists (select 1 from public.billing_profiles where user_id = t and lapsed_at is not null) then
    raise exception 'Ο σαρωτής ξεκίνησε ρολόι διαγραφής σε δοκιμαστή';
  end if;

  raise notice 'probe: ο δοκιμαστής δεν χρονομετρείται ποτέ για διαγραφή';
end $probe$;

-- ── Ο ΔΟΚΙΜΑΣΤΗΣ ΜΕ ΤΟ ΑΚΡΙΒΟΤΕΡΟ ΠΑΚΕΤΟ ΚΟΒΕΤΑΙ ΣΤΙΣ ΤΡΙΑΝΤΑ ────────────
-- ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΚΛΕΙΝΕΙ. Η `bump_ai_usage` κρίνει το «πληρώνει;» από το ΠΑΚΕΤΟ.
-- Ο δοκιμαστής παίρνει όποιο πακέτο θέλει δωρεάν, οπότε με «Επαγγελματίας+»
-- περνούσε ως πληρωμένος και δικαιούνταν 483 ερωτήσεις τον μήνα: 16,76 $ που
-- δεν πληρώνει κανείς. Και δεν μετρούσε ούτε στην κοινή δεξαμενή.
--
-- Ο έλεγχος καλεί την ΑΛΗΘΙΝΗ συνάρτηση ως ΑΛΗΘΙΝΟΣ χρήστης, τριάντα μία
-- φορές. Οχι ανάγνωση κειμένου: το νούμερο βγαίνει από τη βάση.
--
-- ΤΟ ΦΡΑΓΜΑ ΑΝΑ ΛΕΠΤΟ ΔΙΝΕΤΑΙ ΨΗΛΟ ΕΠΙΤΗΔΕΣ. Και οι τριάντα μία κλήσεις
-- πέφτουν στο ίδιο λεπτό, οπότε με την πραγματική τιμή (20) ο δοκιμαστής θα
-- κοβόταν στην εικοστή πρώτη για ΑΛΛΟ λόγο και το μηνιαίο ταβάνι δεν θα
-- δοκιμαζόταν ποτέ. Το φράγμα του λεπτού είναι δικό του θέμα: πιάνει script,
-- όχι κόστος· το μετρά ο δικός του έλεγχος.
do $probe$
declare
  t uuid := '33333333-3333-3333-3333-333333333332';
  day   int[] := array[10, 23, 59, 150, 483];
  mon   int[] := array[10, 23, 59, 150, 483];
  res   json;
  i     int;
begin
  insert into auth.users (id, email) values (t, 'dokimastis-noa@properwise.gr');
  -- Το ΑΚΡΙΒΟΤΕΡΟ πακέτο επίτηδες: εκεί ήταν η μεγαλύτερη τρύπα.
  insert into public.billing_profiles (user_id, plan, trial_used_at, tester_since)
    values (t, 'office', now(), now())
    on conflict (user_id) do update set plan = 'office', tester_since = now(), trial_used_at = now();
  perform set_config('probe.uid', t::text, true);

  -- Η ΠΡΩΤΗ ΕΡΩΤΗΣΗ ΠΕΡΝΑΕΙ ΚΑΙ ΤΟ ΟΡΙΟ ΠΟΥ ΕΠΙΣΤΡΕΦΕΙ ΕΙΝΑΙ ΤΟ ΔΙΚΟ ΤΟΥ.
  -- Χωρίς αυτόν τον έλεγχο, μια συνάρτηση που κόβει τους ΠΑΝΤΕΣ θα περνούσε.
  res := public.bump_ai_usage(200, day, mon, 1000, 7, 20, 30, 30);
  if (res->>'allowed')::boolean is not true then
    raise exception 'Ο δοκιμαστής κόπηκε στην ΠΡΩΤΗ ερώτηση: %', res;
  end if;
  if (res->>'month_limit')::int <> 30 then
    raise exception 'Ο ΔΟΚΙΜΑΣΤΗΣ ΠΑΙΡΝΕΙ ΤΟ ΠΑΚΕΤΟ ΤΟΥ ΣΥΝΔΡΟΜΗΤΗ: όριο %', res->>'month_limit';
  end if;
  if (res->>'tester')::boolean is not true then
    raise exception 'Η συνάρτηση δεν αναγνωρίζει τον δοκιμαστή: %', res;
  end if;

  -- Ερωτήσεις 2 ώς 30: όλες περνούν. Ο δοκιμαστής ρωτά μέσα στον μήνα, όχι
  -- μέσα σε ένα λεπτό: από τις 02.10.2026 το όριο λεπτού το κρατά ο
  -- διακομιστής (20), όποιο κι αν στείλει ο πελάτης, οπότε ο κάδος του λεπτού
  -- αδειάζει πριν από κάθε ερώτηση. Το όριο λεπτού κρίνεται πιο κάτω, χωριστά.
  for i in 2..30 loop
    update public.ai_usage set minute_count = 0 where user_id = t;
    res := public.bump_ai_usage(200, day, mon, 1000, 7, 20, 30, 30);
    if (res->>'allowed')::boolean is not true then
      raise exception 'Ο δοκιμαστής κόπηκε στην ερώτηση % από 30: %', i, res;
    end if;
  end loop;

  -- Η ΤΡΙΑΝΤΑ ΠΡΩΤΗ ΚΟΒΕΤΑΙ ΚΑΙ ΓΙΑ ΤΟΝ ΣΩΣΤΟ ΛΟΓΟ.
  update public.ai_usage set minute_count = 0 where user_id = t;
  res := public.bump_ai_usage(200, day, mon, 1000, 7, 20, 30, 30);
  if (res->>'allowed')::boolean is not false then
    raise exception 'Η 31η ερώτηση του δοκιμαστή ΠΕΡΑΣΕ: %', res;
  end if;
  if res->>'reason' <> 'month' then
    raise exception 'Ο δοκιμαστής κόπηκε για λάθος λόγο («%»), όχι για το μηνιαίο', res->>'reason';
  end if;

  perform set_config('probe.uid', '', true);
  raise notice 'probe: ο δοκιμαστής με πακέτο Επαγγελματίας+ κόβεται στις 30 ερωτήσεις';
end $probe$;

-- ── ΚΑΙ Ο ΣΥΝΔΡΟΜΗΤΗΣ ΠΟΥ ΠΛΗΡΩΝΕΙ ΔΕΝ ΑΓΓΙΧΤΗΚΕ ────────────────────────
-- Χωρίς αυτό, ένα ταβάνι που κόβει τους ΠΑΝΤΕΣ στις τριάντα θα περνούσε τον
-- παραπάνω έλεγχο πράσινο, ενώ θα είχε σπάσει το προϊόν για όποιον πληρώνει.
do $probe$
declare
  s uuid := '33333333-3333-3333-3333-333333333333';
  day   int[] := array[10, 23, 59, 150, 483];
  mon   int[] := array[10, 23, 59, 150, 483];
  res   json;
begin
  insert into auth.users (id, email) values (s, 'syndromitis@properwise.gr');
  insert into public.billing_profiles (user_id, plan, trial_used_at, tester_since)
    values (s, 'office', now(), null)
    on conflict (user_id) do update set plan = 'office', tester_since = null, trial_used_at = now();
  perform set_config('probe.uid', s::text, true);

  -- Από 05.10.2026 (20261005150000) κανένα όρισμα δεν διαβάζεται: ο πελάτης
  -- στέλνει 483, το όριο είναι του πακέτου όπως το λέει η ai_plan_limits().
  res := public.bump_ai_usage(200, day, mon, 1000, 7, 20, 30, 30);
  if (res->>'month_limit')::int <> (public.ai_plan_limits()->'month'->>4)::int then
    raise exception 'ΤΟ ΤΑΒΑΝΙ ΤΟΥ ΔΟΚΙΜΑΣΤΗ ΕΠΕΣΕ ΚΑΙ ΠΑΝΩ ΣΤΟΝ ΣΥΝΔΡΟΜΗΤΗ: όριο %', res->>'month_limit';
  end if;
  if (res->>'paying')::boolean is not true then
    raise exception 'Ο συνδρομητής δεν μετρά ως πληρωμένος: %', res;
  end if;

  perform set_config('probe.uid', '', true);
  raise notice 'probe: ο συνδρομητής που πληρώνει κρατά το όριο του πακέτου του, όχι του πελάτη';
end $probe$;

-- ── ΤΟ ΟΡΙΟ ΛΕΠΤΟΥ ΤΟ ΞΕΡΕΙ Ο ΔΙΑΚΟΜΙΣΤΗΣ (02.10.2026) ─────────────────────
-- Ο πελάτης στέλνει 200 ανά λεπτό, ο διακομιστής κρατά 20: η εικοστή πρώτη
-- ερώτηση του ίδιου λεπτού κόβεται με λόγο 'minute'. Πριν από τη μετάβαση
-- 20261002100000 περνούσε, γιατί το όριο ερχόταν από τον πελάτη. Ο ίδιος
-- συνδρομητής με το προηγούμενο μπλοκ: το staging-demo δέχεται ώς 20 χρήστες.
do $probe$
declare
  s uuid := '33333333-3333-3333-3333-333333333333';
  day   int[] := array[10, 23, 59, 150, 483];
  mon   int[] := array[10, 23, 59, 150, 483];
  res   json;
  i     int;
begin
  perform set_config('probe.uid', s::text, true);
  update public.ai_usage set minute_count = 0 where user_id = s;
  for i in 1..20 loop
    res := public.bump_ai_usage(200, day, mon, 1000, 7, 20, 30, 30);
    if (res->>'allowed')::boolean is not true then
      raise exception 'Η ερώτηση % από 20 του λεπτού κόπηκε: %', i, res;
    end if;
  end loop;
  res := public.bump_ai_usage(200, day, mon, 1000, 7, 20, 30, 30);
  if (res->>'allowed')::boolean is not false or res->>'reason' <> 'minute' then
    raise exception 'Η 21η ερώτηση του λεπτού ΠΕΡΑΣΕ με όριο 200 από τον πελάτη: %', res;
  end if;
  perform set_config('probe.uid', '', true);
  raise notice 'probe: ο πελάτης ζητά 200 το λεπτό, ο διακομιστής δίνει 20';
end $probe$;

-- ── ΔΩΡΕΑΝ «ΙΔΙΟΚΤΗΤΗΣ»: ΠΕΝΤΕ ΕΡΩΤΗΣΕΙΣ ΕΚΤΟΣ ΔΕΞΑΜΕΝΗΣ, ΠΕΝΤΕ ΣΑΡΩΣΕΙΣ ──────
-- Απόφαση ιδιοκτήτη 25.09.2026 (μετάβαση 20260925190000) και 14.12.2026
-- (20261214110000). Τρία πράγματα κρίνονται εδώ, με την ΑΛΗΘΙΝΗ συνάρτηση ως
-- ΑΛΗΘΙΝΟΣ χρήστης:
--   1. Η `bump_ai_usage` δίνει πέντε ερωτήσεις τον μήνα και κόβει την έκτη με
--      λόγο 'month'· η κοινή δεξαμενή ΔΕΝ κινείται, ούτε με την άρνηση. Ως
--      14.12.2026 ο δωρεάν αρνιόταν από την πρώτη με λόγο 'plan'.
--   2. Η `bump_scan_usage` δίνει πέντε σαρώσεις στον μήνα και κόβει την έκτη
--      με λόγο 'scan_month'· η `refund_scan_usage` επιστρέφει μία.
--   3. Ο συνδρομητής του «Ιδιοκτήτη με Νόα» σαρώνει χωρίς μηνιαίο όριο.
do $probe$
declare
  f uuid := '33333333-3333-3333-3333-333333333334';
  so uuid := '33333333-3333-3333-3333-333333333335';
  day   int[] := array[5, 10, 20, 50, 150];
  mon   int[] := array[5, 30, 60, 150, 500];
  scans int[] := array[5, null, null, null, null];
  res   json;
  pool0 int;
  pool1 int;
  i     int;
begin
  insert into auth.users (id, email) values (f, 'dorean-idioktitis@properwise.gr');
  insert into public.billing_profiles (user_id, plan, trial_used_at)
    values (f, 'free', now())
    on conflict (user_id) do update set plan = 'free', trial_used_at = now(), tester_since = null;
  perform set_config('probe.uid', f::text, true);

  select coalesce(sum(free_count), 0) into pool0 from public.ai_budget;
  for i in 1..5 loop
    res := public.bump_ai_usage(200, day, mon, 1000, 7, 20, 30, 30);
    if (res->>'allowed')::boolean is not true or (res->>'pool')::boolean is not false then
      raise exception 'Ο δωρεάν «Ιδιοκτήτης» κόπηκε ή χρέωσε δεξαμενή στην ερώτηση % από 5: %', i, res;
    end if;
  end loop;
  res := public.bump_ai_usage(200, day, mon, 1000, 7, 20, 30, 30);
  if (res->>'allowed')::boolean is not false or res->>'reason' <> 'month' then
    raise exception 'Η έκτη ερώτηση του δωρεάν πακέτου ΠΕΡΑΣΕ ή κόπηκε για λάθος λόγο: %', res;
  end if;
  select coalesce(sum(free_count), 0) into pool1 from public.ai_budget;
  if pool1 <> pool0 then
    raise exception 'Οι ερωτήσεις του δωρεάν πακέτου έφαγαν από την κοινή δεξαμενή: % → %', pool0, pool1;
  end if;
  if not exists (select 1 from public.ai_usage where user_id = f and month_count = 5) then
    raise exception 'Η άρνηση της έκτης ερώτησης μέτρησε, ή οι πέντε δεν μετρήθηκαν';
  end if;

  for i in 1..5 loop
    res := public.bump_scan_usage(100, scans);
    if (res->>'allowed')::boolean is not true then
      raise exception 'Η σάρωση % από 5 κόπηκε: %', i, res;
    end if;
  end loop;
  res := public.bump_scan_usage(100, scans);
  if (res->>'allowed')::boolean is not false or res->>'reason' <> 'scan_month' then
    raise exception 'Η έκτη σάρωση του δωρεάν πακέτου ΠΕΡΑΣΕ ή κόπηκε για λάθος λόγο: %', res;
  end if;
  -- Η άρνηση δεν μέτρησε: ο μετρητής στέκεται στο 5, όχι στο 6.
  if (res->>'month')::int <> 5 then
    raise exception 'Η άρνηση σάρωσης μέτρησε ως σάρωση: %', res;
  end if;
  res := public.refund_scan_usage(f);
  if (res->>'refunded')::boolean is not true then
    raise exception 'Η επιστροφή σάρωσης δεν έγινε: %', res;
  end if;
  res := public.bump_scan_usage(100, scans);
  if (res->>'allowed')::boolean is not true then
    raise exception 'Η επιστροφή σάρωσης δεν ελευθέρωσε θέση: %', res;
  end if;
  -- Και ο χρήστης δεν την καλεί μόνος του: αλλιώς θα μηδένιζε το όριο.
  if has_function_privilege('authenticated', 'public.refund_scan_usage(uuid, boolean)', 'execute') then
    raise exception 'Ο authenticated μπορεί να καλέσει την refund_scan_usage: το όριο σαρώσεων ανοίγει';
  end if;

  insert into auth.users (id, email) values (so, 'idioktitis-noa@properwise.gr');
  insert into public.billing_profiles (user_id, plan, trial_used_at)
    values (so, 'solo', now())
    on conflict (user_id) do update set plan = 'solo', trial_used_at = now(), tester_since = null;
  perform set_config('probe.uid', so::text, true);
  for i in 1..7 loop
    res := public.bump_scan_usage(100, scans);
    if (res->>'allowed')::boolean is not true then
      raise exception 'Ο «Ιδιοκτήτης με Νόα» κόπηκε στη σάρωση %: %', i, res;
    end if;
  end loop;
  res := public.bump_ai_usage(200, day, mon, 1000, 7, 20, 30, 30);
  if (res->>'allowed')::boolean is not true or (res->>'month_limit')::int <> 30 then
    raise exception 'Ο «Ιδιοκτήτης με Νόα» δεν παίρνει τις 30 ερωτήσεις του: %', res;
  end if;

  perform set_config('probe.uid', '', true);
  raise notice 'probe: ο δωρεάν «Ιδιοκτήτης» ρωτά τη Νόα πέντε φορές εκτός δεξαμενής και κόβεται στην έκτη ερώτηση και στην έκτη σάρωση· ο «Ιδιοκτήτης με Νόα» σαρώνει';
end $probe$;

-- ── Η ΣΑΡΩΣΗ ΧΩΡΙΣ ΣΥΝΔΡΟΜΗ ΜΕΤΡΙΕΤΑΙ (20261003100000) ────────────────────
-- ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΚΛΕΙΝΕΙ. Η `bump_scan_usage` έκοβε μόνο τον βαθμό 0. Η τοπική
-- δοκιμή ανεβάζει τον λογαριασμό στο «Ιδιοκτήτης+», οι δωρεάν μήνες σε ό,τι
-- γράφει το `comp_plan`: όλοι αυτοί σάρωναν χωρίς όριο και χωρίς να αγγίζουν
-- την κοινή δεξαμενή. Κρίνονται εδώ, με την ΑΛΗΘΙΝΗ συνάρτηση:
--   1. Η δοκιμή περνά ακριβώς `trial_scan` σαρώσεις, η καθεμία χρεώνει μία
--      μονάδα της δεξαμενής και η επόμενη κόβεται με 'scan_month' χωρίς να
--      χρεώσει τίποτα.
--   2. Η άρνηση του λεπτού δεν τρώει σάρωση του μήνα ούτε δεξαμενή.
--   3. Με γεμάτη δεξαμενή η σάρωση κόβεται με 'pool' και δεν μετρά πουθενά.
--   4. Οι δωρεάν μήνες κόβονται το ίδιο· ο δωρεάν βαθμός 0 και ο συνδρομητής
--      δεν αγγίζουν τη δεξαμενή.
-- ΤΟ ΦΡΑΓΜΑ ΑΝΑ ΛΕΠΤΟ αδειάζει πριν από κάθε σάρωση του βρόχου, όπως στον
-- δοκιμαστή πιο πάνω: αλλιώς η 21η θα κοβόταν για ΑΛΛΟ λόγο.
do $probe$
declare
  t     uuid := '33333333-3333-3333-3333-333333333336';
  -- Η μεταβατική bump_scan_usage δεν διαβάζει πια αυτά τα ορίσματα (περιτύλιγμα της take_scan_unit).
  scans int[] := array[5, null, null, null, null];
  cap   int  := (public.ai_plan_limits()->>'trial_scan')::int;
  lpool int  := (public.ai_plan_limits()->>'pool')::int;
  mon   date := date_trunc('month', (now() at time zone 'Europe/Athens'))::date;
  saved int;
  pool0 int;
  pool1 int;
  res   json;
  i     int;
begin
  if cap is null or cap <= (scans[1]) then
    raise exception 'Ο έλεγχος θα ήταν κενός: η ai_plan_limits() δεν έχει trial_scan πάνω από το δωρεάν (%)', cap;
  end if;
  -- Η ΔΟΚΙΜΗ ΔΕΝ ΥΠΟΣΧΕΤΑΙ ΠΕΡΙΣΣΟΤΕΡΑ ΑΠΟ ΤΟ ΠΑΚΕΤΟ ΤΗΣ (20261214150000): το
  -- `trial_scan` είναι min(30, scan του βαθμού 2), όπως το TRIAL_SCANS_PER_MONTH
  -- του lib/billing/aiLimits.ts. Σήμερα 20· η σάρωση cap + 1 (21) κόβεται πιο κάτω.
  if cap <> least(30, (public.ai_plan_limits()->'scan'->>2)::int) then
    raise exception 'Το trial_scan (%) δεν είναι min(30, όριο του «Ιδιοκτήτης+» %): η δοκιμή υπόσχεται άλλο από το πακέτο της',
      cap, public.ai_plan_limits()->'scan'->>2;
  end if;
  insert into auth.users (id, email) values (t, 'dokimi-sarosi@probe.test');
  insert into public.billing_profiles (user_id, plan, trial_used_at, tester_since, comp_plan, comp_until)
    values (t, 'free', null, null, null, null)
    on conflict (user_id) do update
      set plan = 'free', trial_used_at = null, tester_since = null, comp_plan = null, comp_until = null;
  if public.user_plan_rank(t) <> 2 then
    raise exception 'Ο έλεγχος θα ήταν κενός: ο λογαριασμός σε δοκιμή έχει βαθμό %', public.user_plan_rank(t);
  end if;
  perform set_config('probe.uid', t::text, true);

  -- Η δεξαμενή ξεκινά από γνωστό σημείο και επιστρέφει εκεί στο τέλος.
  select free_count into saved from public.ai_budget where month = mon;
  insert into public.ai_budget (month, free_count, updated_at) values (mon, 0, now())
    on conflict (month) do update set free_count = 0;

  -- 1. ΤΟ ΤΑΒΑΝΙ ΤΗΣ ΔΟΚΙΜΗΣ ΚΑΙ Η ΧΡΕΩΣΗ ΣΤΗ ΔΕΞΑΜΕΝΗ.
  for i in 1..cap loop
    update public.scan_usage set minute_count = 0 where user_id = t;
    res := public.bump_scan_usage(100, scans);
    if (res->>'allowed')::boolean is not true then
      raise exception 'Η σάρωση % από % της δοκιμής κόπηκε: %', i, cap, res;
    end if;
  end loop;
  if (res->>'month_limit')::int <> cap or (res->>'pool')::boolean is not true then
    raise exception 'Η δοκιμή δεν σαρώνει με το ταβάνι της ή εκτός δεξαμενής: %', res;
  end if;
  select free_count into pool1 from public.ai_budget where month = mon;
  if pool1 <> cap then
    raise exception 'ΣΑΡΩΣΗ ΕΚΤΟΣ ΔΕΞΑΜΕΝΗΣ: % σαρώσεις της δοκιμής χρέωσαν % μονάδες', cap, pool1;
  end if;
  update public.scan_usage set minute_count = 0 where user_id = t;
  res := public.bump_scan_usage(100, scans);
  if (res->>'allowed')::boolean is not false or res->>'reason' <> 'scan_month' then
    raise exception 'Η σάρωση % της δοκιμής ΠΕΡΑΣΕ ή κόπηκε για λάθος λόγο: %', cap + 1, res;
  end if;
  if (res->>'month')::int <> cap or (select month_count from public.scan_usage where user_id = t) <> cap then
    raise exception 'Η άρνηση του μήνα μέτρησε ως σάρωση: %', res;
  end if;
  if (select free_count from public.ai_budget where month = mon) <> cap then
    raise exception 'Η άρνηση του μήνα χρέωσε τη δεξαμενή';
  end if;

  -- 2. Η ΑΡΝΗΣΗ ΤΟΥ ΛΕΠΤΟΥ ΔΕΝ ΤΡΩΕΙ ΣΑΡΩΣΗ ΤΟΥ ΜΗΝΑ.
  update public.scan_usage
     set month_count = 0, minute_count = 20, minute_bucket = date_trunc('minute', now())
   where user_id = t;
  res := public.bump_scan_usage(100, scans);
  if (res->>'allowed')::boolean is not false or res->>'reason' <> 'minute' then
    raise exception 'Η 21η σάρωση του λεπτού ΠΕΡΑΣΕ με όριο 100 από τον πελάτη: %', res;
  end if;
  if (select month_count from public.scan_usage where user_id = t) <> 0 then
    raise exception 'Η άρνηση του λεπτού έφαγε σάρωση του μήνα';
  end if;
  if (select free_count from public.ai_budget where month = mon) <> cap then
    raise exception 'Η άρνηση του λεπτού χρέωσε τη δεξαμενή';
  end if;

  -- 3. ΓΕΜΑΤΗ ΔΕΞΑΜΕΝΗ: ΑΡΝΗΣΗ 'pool' ΧΩΡΙΣ ΙΧΝΟΣ.
  update public.scan_usage set minute_count = 0 where user_id = t;
  update public.ai_budget set free_count = lpool where month = mon;
  res := public.bump_scan_usage(100, scans);
  if (res->>'allowed')::boolean is not false or res->>'reason' <> 'pool' then
    raise exception 'Με γεμάτη δεξαμενή η σάρωση της δοκιμής ΠΕΡΑΣΕ ή κόπηκε για λάθος λόγο: %', res;
  end if;
  if (select month_count from public.scan_usage where user_id = t) <> 0
     or (select free_count from public.ai_budget where month = mon) <> lpool then
    raise exception 'Η άρνηση της δεξαμενής άφησε ίχνος στους μετρητές';
  end if;
  update public.ai_budget set free_count = 0 where month = mon;

  -- 4α. ΔΩΡΕΑΝ ΜΗΝΕΣ: ΤΟ ΟΡΙΟ ΤΟΥ ΠΑΚΕΤΟΥ ΤΟΥΣ, ΕΚΤΟΣ ΔΕΞΑΜΕΝΗΣ (20261112170000).
  -- Ως τις 12/11/2026 έπαιρναν το ταβάνι της δοκιμής και χρέωναν τη δεξαμενή·
  -- οι Όροι (§10, §13) υπόσχονται μήνες του πακέτου, όχι δοκιμή.
  update public.billing_profiles
     set trial_used_at = now(), comp_plan = 'agency', comp_until = now() + interval '20 days'
   where user_id = t;
  if public.user_plan_rank(t) <> 3 then
    raise exception 'Ο έλεγχος θα ήταν κενός: οι δωρεάν μήνες δίνουν βαθμό %', public.user_plan_rank(t);
  end if;
  update public.scan_usage set minute_count = 0 where user_id = t;
  res := public.bump_scan_usage(100, scans);
  -- Από 20261208120000 το πακέτο του δώρου έχει κι αυτό μηνιαίο ταβάνι σάρωσης.
  if (res->>'allowed')::boolean is not true
     or (res->>'month_limit')::int is distinct from (public.ai_plan_limits()->'scan'->>3)::int
     or (res->>'pool')::boolean is not false
     or (select free_count from public.ai_budget where month = mon) <> 0 then
    raise exception 'Οι δωρεάν μήνες σαρώνουν με το ταβάνι της δοκιμής ή από τη δεξαμενή: %', res;
  end if;
  -- Ως τότε η δεξαμενή είχε 1 από τον δωρεάν βαθμό 0 πιο κάτω· το κρατάμε ίδιο.
  update public.ai_budget set free_count = 1 where month = mon;

  -- 4β. ΔΩΡΕΑΝ ΒΑΘΜΟΣ 0: ΠΕΝΤΕ, ΕΚΤΟΣ ΔΕΞΑΜΕΝΗΣ.
  update public.billing_profiles set comp_plan = null, comp_until = null where user_id = t;
  update public.scan_usage set minute_count = 0, month_count = 0 where user_id = t;
  res := public.bump_scan_usage(100, scans);
  if (res->>'allowed')::boolean is not true or (res->>'month_limit')::int <> scans[1]
     or (select free_count from public.ai_budget where month = mon) <> 1 then
    raise exception 'Ο δωρεάν βαθμός 0 άλλαξε όριο ή χρέωσε τη δεξαμενή: %', res;
  end if;

  -- 4γ. ΣΥΝΔΡΟΜΗΤΗΣ: ΤΟ ΤΑΒΑΝΙ ΤΟΥ ΠΑΚΕΤΟΥ ΤΟΥ (20261208120000), ΕΚΤΟΣ ΔΕΞΑΜΕΝΗΣ.
  -- Ως τότε `month_limit` ήταν null: καμία σάρωση συνδρομητή δεν κοβόταν ποτέ.
  -- Από 20261214150000 το ταβάνι του «Ιδιοκτήτης+» είναι 20, ίσο με της δοκιμής·
  -- ο μετρητής στήνεται μία κάτω από το ΔΙΚΟ του ταβάνι, όπως ήταν.
  update public.billing_profiles set plan = 'owner' where user_id = t;
  update public.scan_usage set minute_count = 0, month_count = (public.ai_plan_limits()->'scan'->>2)::int - 1 where user_id = t;
  res := public.bump_scan_usage(100, scans);
  if (res->>'allowed')::boolean is not true
     or (res->>'month_limit')::int is distinct from (public.ai_plan_limits()->'scan'->>2)::int
     or (select free_count from public.ai_budget where month = mon) <> 1 then
    raise exception 'Ο συνδρομητής κόπηκε κάτω από το ταβάνι του ή χρέωσε τη δεξαμενή: %', res;
  end if;

  -- 4δ. ΔΟΚΙΜΑΣΤΗΣ ΣΕ ΠΛΗΡΩΜΕΝΟ ΠΑΚΕΤΟ: ΤΟ ΤΑΒΑΝΙ, ΧΩΡΙΣ ΔΕΞΑΜΕΝΗ (20261003130000).
  update public.billing_profiles set tester_since = now() where user_id = t;
  update public.scan_usage set minute_count = 0, month_count = cap where user_id = t;
  res := public.bump_scan_usage(100, scans);
  if (res->>'allowed')::boolean is not false or res->>'reason' <> 'scan_month'
     or (select free_count from public.ai_budget where month = mon) <> 1 then
    raise exception 'Ο δοκιμαστής σε πληρωμένο πακέτο σάρωσε πέρα από το ταβάνι ή χρέωσε τη δεξαμενή: %', res;
  end if;

  -- 5. Η ΕΠΙΣΤΡΟΦΗ ΓΥΡΙΖΕΙ ΚΑΙ ΤΗ ΔΕΞΑΜΕΝΗ, ΜΟΝΟ ΟΠΟΥ ΧΡΕΩΘΗΚΕ.
  update public.billing_profiles
     set plan = 'free', tester_since = null, trial_used_at = null, comp_plan = null, comp_until = null
   where user_id = t;
  update public.scan_usage set month_count = 3 where user_id = t;
  update public.ai_budget set free_count = 5 where month = mon;
  res := public.refund_scan_usage(t, true);
  if (res->>'refunded')::boolean is not true or (res->>'month')::int <> 2
     or (select free_count from public.ai_budget where month = mon) <> 4 then
    raise exception 'Η αποτυχημένη σάρωση της δοκιμής δεν γύρισε τη μονάδα της δεξαμενής: %', res;
  end if;
  res := public.refund_scan_usage(t);
  if (select free_count from public.ai_budget where month = mon) <> 4 then
    raise exception 'Η επιστροφή χωρίς p_pool πίστωσε τη δεξαμενή';
  end if;
  update public.billing_profiles set plan = 'owner' where user_id = t;
  res := public.refund_scan_usage(t, true);
  if (select free_count from public.ai_budget where month = mon) <> 4 then
    raise exception 'Η επιστροφή σάρωσης συνδρομητή πίστωσε δεξαμενή που δεν χρεώθηκε';
  end if;

  perform set_config('probe.uid', '', true);
  if saved is null then
    delete from public.ai_budget where month = mon;
  else
    update public.ai_budget set free_count = saved where month = mon;
  end if;
  delete from auth.users where id = t;
  raise notice 'probe: η δοκιμή και οι δωρεάν μήνες σαρώνουν ως % τον μήνα από την κοινή δεξαμενή· ο δωρεάν και ο συνδρομητής όπως πριν', cap;
end $probe$;

-- ── Η ΜΟΝΑΔΑ ΧΡΕΩΝΕΤΑΙ ΑΠΟ ΤΟΝ ΔΙΑΚΟΜΙΣΤΗ, ΜΙΑ ΦΟΡΑ (20261005150000) ───────
-- ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΚΛΕΙΝΕΙ. Η `bump_ai_usage` έγραφε μετρητή και δεξαμενή πριν
-- από τον έλεγχο και δεν τα γύριζε πίσω στην άρνηση: ένας λογαριασμός σε
-- δοκιμή γέμιζε την κοινή δεξαμενή με κλήσεις που αρνούνταν. Κρίνονται εδώ,
-- σειριακά, με τις ΑΛΗΘΙΝΕΣ συναρτήσεις (ο ταυτοχρονισμός στο
-- scripts/test-ai-units-concurrency.mjs):
--   1. Γεμάτη δεξαμενή: άρνηση 'pool' χωρίς ίχνος σε ai_usage, ai_budget,
--      ai_usage_requests. Το ίδιο από την παλιά `bump_ai_usage`.
--   2. Η επιστροφή ανά κλειδί γίνεται μία φορά· η δεύτερη λέει 'already'.
--   3. Το ίδιο αρχείο περνά τρεις φορές με μία χρέωση· η τέταρτη χρεώνεται.
--   4. Κανένας ρόλος πελάτη δεν εκτελεί τις νέες συναρτήσεις.
do $probe$
declare
  t     uuid := '33333333-3333-3333-3333-33333333333a';
  p     uuid := '33333333-3333-3333-3333-33333333333b';
  lpool int  := (public.ai_plan_limits()->>'pool')::int;
  mon   date := date_trunc('month', (now() at time zone 'Europe/Athens'))::date;
  saved int;
  r1    uuid := gen_random_uuid();
  res   json;
  n     int;
  i     int;
  f     text;
begin
  insert into auth.users (id, email) values (t, 'monada-dokimi@probe.test'), (p, 'monada-syndromitis@probe.test');
  insert into public.billing_profiles (user_id, plan, trial_used_at, tester_since, comp_plan, comp_until)
    values (t, 'free', null, null, null, null), (p, 'owner', now(), null, null, null)
    on conflict (user_id) do update
      set plan = excluded.plan, trial_used_at = excluded.trial_used_at, tester_since = null, comp_plan = null, comp_until = null;
  if public.user_plan_rank(t) < 1 then
    raise exception 'Ο έλεγχος θα ήταν κενός: ο λογαριασμός σε δοκιμή έχει βαθμό %', public.user_plan_rank(t);
  end if;
  select free_count into saved from public.ai_budget where month = mon;

  -- 1. ΓΕΜΑΤΗ ΔΕΞΑΜΕΝΗ: ΑΡΝΗΣΗ ΧΩΡΙΣ ΕΓΓΡΑΦΗ.
  insert into public.ai_budget (month, free_count, updated_at) values (mon, lpool, now())
    on conflict (month) do update set free_count = lpool;
  for i in 1..5 loop
    res := public.take_ai_unit(t, gen_random_uuid());
    if (res->>'allowed')::boolean is not false or res->>'reason' <> 'pool' then
      raise exception 'Με γεμάτη δεξαμενή η ερώτηση της δοκιμής ΠΕΡΑΣΕ ή κόπηκε για λάθος λόγο: %', res;
    end if;
  end loop;
  perform set_config('probe.uid', t::text, true);
  res := public.bump_ai_usage(200, array[0,10,20,50,150], array[0,30,60,150,500], 2000, 7, 20, 30, 30);
  perform set_config('probe.uid', '', true);
  if res->>'reason' <> 'pool' then
    raise exception 'Η παλιά bump_ai_usage δεν αρνείται με γεμάτη δεξαμενή: %', res;
  end if;
  if exists (select 1 from public.ai_usage where user_id = t and (month_count > 0 or day_count > 0 or minute_count > 0))
     or exists (select 1 from public.ai_usage_requests where user_id = t)
     or (select free_count from public.ai_budget where month = mon) <> lpool then
    raise exception 'ΑΡΝΗΣΗ ΜΕ ΙΧΝΟΣ: η άρνηση της δεξαμενής έγραψε μετρητή, δεξαμενή ή αίτημα';
  end if;

  -- 2. ΜΙΑ ΕΠΙΣΤΡΟΦΗ ΑΝΑ ΚΛΕΙΔΙ.
  update public.ai_budget set free_count = 0 where month = mon;
  res := public.take_ai_unit(t, r1);
  if (res->>'allowed')::boolean is not true or (select free_count from public.ai_budget where month = mon) <> 1 then
    raise exception 'Η ερώτηση της δοκιμής δεν χρεώθηκε σωστά: %', res;
  end if;
  res := public.take_ai_unit(t, r1);
  if res->>'reason' <> 'duplicate' or (select month_count from public.ai_usage where user_id = t) <> 1 then
    raise exception 'Το ίδιο κλειδί χρεώθηκε δεύτερη φορά: %', res;
  end if;
  res := public.refund_ai_unit(t, r1, true);
  if (res->>'refunded')::boolean is not true
     or (select month_count from public.ai_usage where user_id = t) <> 0
     or (select free_count from public.ai_budget where month = mon) <> 0 then
    raise exception 'Η επιστροφή δεν γύρισε ερώτηση και δεξαμενή: %', res;
  end if;
  res := public.refund_ai_unit(t, r1, true);
  if res->>'reason' <> 'already' or (select month_count from public.ai_usage where user_id = t) <> 0 then
    raise exception 'Η δεύτερη επιστροφή για το ίδιο κλειδί έκανε κάτι: %', res;
  end if;
  res := public.refund_ai_unit(p, r1, true);
  if (res->>'refunded')::boolean is not false then
    raise exception 'Ξένος χρήστης επέστρεψε μονάδα άλλου: %', res;
  end if;

  -- 3. ΕΝΑ ΑΡΧΕΙΟ, ΜΙΑ ΣΑΡΩΣΗ, ΤΡΕΙΣ ΧΡΗΣΕΙΣ.
  f := repeat('ab', 32);
  for i in 1..3 loop
    res := public.take_scan_unit(p, gen_random_uuid(), f);
    if (res->>'allowed')::boolean is not true then
      raise exception 'Η χρήση % του ίδιου αρχείου κόπηκε: %', i, res;
    end if;
  end loop;
  if (select month_count from public.scan_usage where user_id = p) <> 1 then
    raise exception 'Τρεις χρήσεις του ίδιου αρχείου χρέωσαν % σαρώσεις', (select month_count from public.scan_usage where user_id = p);
  end if;
  res := public.take_scan_unit(p, gen_random_uuid(), f);
  if (res->>'reuse')::boolean is not false or (select month_count from public.scan_usage where user_id = p) <> 2 then
    raise exception 'Η τέταρτη χρήση του ίδιου αρχείου πέρασε χωρίς χρέωση: %', res;
  end if;
  -- Και η ερώτηση στον συνδρομητή δεν αγγίζει τον μετρητή σαρώσεων.
  res := public.take_ai_unit(p, gen_random_uuid());
  if (res->>'allowed')::boolean is not true or (select month_count from public.scan_usage where user_id = p) <> 2
     or (select free_count from public.ai_budget where month = mon) <> 0 then
    raise exception 'Η ερώτηση του συνδρομητή χρέωσε σάρωση ή δεξαμενή: %', res;
  end if;

  -- 4. ΚΑΝΕΝΑΣ ΠΕΛΑΤΗΣ.
  foreach f in array array['public.take_ai_unit(uuid,uuid)', 'public.take_scan_unit(uuid,uuid,text)',
                           'public.refund_ai_unit(uuid,uuid,boolean)', 'public.prune_ai_usage_requests(integer)'] loop
    if has_function_privilege('anon', f::regprocedure, 'execute')
       or has_function_privilege('authenticated', f::regprocedure, 'execute') then
      raise exception 'Ο πελάτης εκτελεί την %: όριο και επιστροφή ανοίγουν', f;
    end if;
  end loop;
  -- Τα δικαιώματα πίνακα τα ανοίγει η κορυφή αυτού του αρχείου για όλους·
  -- εδώ κρίνεται η RLS: ενεργή και χωρίς καμία πολιτική.
  if not (select relrowsecurity from pg_class where oid = 'public.ai_usage_requests'::regclass)
     or exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ai_usage_requests') then
    raise exception 'Το ai_usage_requests έχει πολιτική ή χωρίς RLS: ο πελάτης θα έβλεπε αιτήματα';
  end if;

  if saved is null then delete from public.ai_budget where month = mon;
  else update public.ai_budget set free_count = saved where month = mon; end if;
  delete from auth.users where id in (t, p);
  raise notice 'probe: η άρνηση δεν γράφει τίποτα, η επιστροφή γίνεται μία φορά, το ίδιο αρχείο τρεις φορές με μία σάρωση';
end $probe$;

-- ── Η ΣΑΡΩΣΗ ΤΟΥ ΣΥΝΔΡΟΜΗΤΗ ΕΧΕΙ ΤΑΒΑΝΙ, ΤΟ ΦΡΑΓΜΑ ΡΥΘΜΟΥ ΖΕΙ ΣΤΗ ΒΑΣΗ (20261208120000)
-- ΤΑ ΣΦΑΛΜΑΤΑ ΠΟΥ ΚΛΕΙΝΟΥΝ. (β) Η `ai_plan_limits()` έδινε `null` στη σάρωση
-- κάθε πληρωμένου βαθμού: ο συνδρομητής δεν κοβόταν ποτέ. (γ) Το όριο ανά
-- λεπτό και ανά ημέρα όλων των αιτημάτων ζούσε σε `Map` κάθε στιγμιοτύπου.
-- Κρίνονται εδώ, με τις ΑΛΗΘΙΝΕΣ συναρτήσεις:
--   1. Κάθε βαθμός έχει μηνιαίο ταβάνι σάρωσης.
--   2. Ο συνδρομητής «solo» περνά ακριβώς ως το ταβάνι του και η επόμενη
--      κόβεται με 'scan_month', χωρίς αίτημα, χωρίς μετρητή, χωρίς δεξαμενή.
--   3. Η `take_ai_request_slot` δίνει ακριβώς `req_minute` θέσεις στο λεπτό· η
--      επόμενη κόβεται με 'minute' χωρίς να ανεβάσει μετρητή.
--   4. Το ημερήσιο: με `req_day` του βαθμού θέσεις στη μέρα κόβεται με 'day'·
--      κάθε βαθμός παίρνει το δικό του όριο (150 ως «Ιδιοκτήτης+», 400 στα
--      επαγγελματικά· απόφαση ιδιοκτήτη 10.12.2026).
--   5. Ξένος χρήστης δεν επηρεάζεται· κανένας ρόλος πελάτη δεν εκτελεί τη
--      συνάρτηση· ο πίνακας έχει RLS χωρίς πολιτική.
do $probe$
declare
  s     uuid := '33333333-3333-3333-3333-33333333334a';
  o     uuid := '33333333-3333-3333-3333-33333333334b';
  lim   jsonb := public.ai_plan_limits();
  scap  int;
  lmin  int  := (public.ai_plan_limits()->>'req_minute')::int;
  lday  int  := (public.ai_plan_limits()->'req_day'->>1)::int;
  p     text;
  r     int;
  mon   date := date_trunc('month', (now() at time zone 'Europe/Athens'))::date;
  saved int;
  res   json;
  n     int;
  i     int;
begin
  -- 1. ΚΑΝΕΝΑΣ ΒΑΘΜΟΣ ΧΩΡΙΣ ΤΑΒΑΝΙ.
  for i in 0..jsonb_array_length(lim->'scan') - 1 loop
    if (lim->'scan'->>i) is null or (lim->'scan'->>i)::int <= 0 then
      raise exception 'ΣΑΡΩΣΗ ΧΩΡΙΣ ΤΑΒΑΝΙ: ο βαθμός % έχει όριο %', i, lim->'scan'->>i;
    end if;
  end loop;
  if jsonb_array_length(lim->'req_day') <> jsonb_array_length(lim->'scan')
     or (lim->'req_day'->>1)::int <> 150 or (lim->'req_day'->>3)::int <> 400 or (lim->'req_day'->>4)::int <> 400 then
    raise exception 'Το ημερήσιο φράγμα ρυθμού δεν είναι ανά βαθμό (150 ως owner, 400 σε agency/office): %', lim->'req_day';
  end if;
  if lmin is null or lday is null or lmin <= 0 or lday < lmin then
    raise exception 'Η ai_plan_limits() δεν έχει φράγμα ρυθμού: req_minute %, req_day %', lmin, lday;
  end if;

  insert into auth.users (id, email) values (s, 'tavani-sarosis@probe.test'), (o, 'allos-xristis@probe.test');
  insert into public.billing_profiles (user_id, plan, trial_used_at, tester_since, comp_plan, comp_until)
    values (s, 'solo', now(), null, null, null), (o, 'solo', now(), null, null, null)
    on conflict (user_id) do update
      set plan = 'solo', trial_used_at = now(), tester_since = null, comp_plan = null, comp_until = null;
  if public.user_plan_rank(s) <> 1 then
    raise exception 'Ο έλεγχος θα ήταν κενός: ο συνδρομητής «solo» έχει βαθμό %', public.user_plan_rank(s);
  end if;
  scap := (lim->'scan'->>1)::int;
  select free_count into saved from public.ai_budget where month = mon;

  -- 2. ΣΥΝΔΡΟΜΗΤΗΣ ΣΤΟ ΤΑΒΑΝΙ: ΑΡΝΗΣΗ ΧΩΡΙΣ ΙΧΝΟΣ.
  res := public.take_scan_unit(s, gen_random_uuid(), null);
  if (res->>'allowed')::boolean is not true or (res->>'month_limit')::int <> scap
     or (res->>'pool')::boolean is not false then
    raise exception 'Ο συνδρομητής δεν σαρώνει με το ταβάνι του πακέτου του: %', res;
  end if;
  update public.scan_usage set month_count = scap - 1, minute_count = 0 where user_id = s;
  res := public.take_scan_unit(s, gen_random_uuid(), null);
  if (res->>'allowed')::boolean is not true then
    raise exception 'Η σάρωση % από % του συνδρομητή κόπηκε: %', scap, scap, res;
  end if;
  select count(*) into n from public.ai_usage_requests where user_id = s;
  update public.scan_usage set minute_count = 0 where user_id = s;
  res := public.take_scan_unit(s, gen_random_uuid(), null);
  if (res->>'allowed')::boolean is not false or res->>'reason' <> 'scan_month'
     or (res->>'month_limit')::int <> scap then
    raise exception 'ΣΑΡΩΣΗ ΠΕΡΑ ΑΠΟ ΤΟ ΤΑΒΑΝΙ: η σάρωση % του συνδρομητή ΠΕΡΑΣΕ ή κόπηκε για λάθος λόγο: %', scap + 1, res;
  end if;
  if (select month_count from public.scan_usage where user_id = s) <> scap
     or (select count(*) from public.ai_usage_requests where user_id = s) <> n
     or (select free_count from public.ai_budget where month = mon) is distinct from saved then
    raise exception 'Η άρνηση του ταβανιού άφησε ίχνος σε μετρητή, αίτημα ή δεξαμενή';
  end if;

  -- 3. ΤΟ ΛΕΠΤΟ: ακριβώς req_minute θέσεις, η επόμενη κόβεται χωρίς ίχνος.
  for i in 1..lmin loop
    res := public.take_ai_request_slot(s);
    if (res->>'allowed')::boolean is not true then
      raise exception 'Η θέση % από % του λεπτού κόπηκε: %', i, lmin, res;
    end if;
  end loop;
  res := public.take_ai_request_slot(s);
  if (res->>'allowed')::boolean is not false or res->>'reason' <> 'minute' then
    raise exception 'ΦΡΑΓΜΑ ΡΥΘΜΟΥ ΑΝΟΙΧΤΟ: το αίτημα % του λεπτού ΠΕΡΑΣΕ ή κόπηκε για λάθος λόγο: %', lmin + 1, res;
  end if;
  if (select minute_count from public.ai_request_rate where user_id = s) <> lmin
     or (select day_count from public.ai_request_rate where user_id = s) <> lmin then
    raise exception 'Η άρνηση του λεπτού ανέβασε μετρητή';
  end if;
  -- 5α. Ο ΑΛΛΟΣ ΧΡΗΣΤΗΣ ΔΕΝ ΕΠΗΡΕΑΖΕΤΑΙ.
  res := public.take_ai_request_slot(o);
  if (res->>'allowed')::boolean is not true then
    raise exception 'Το φράγμα ενός χρήστη έκοψε άλλον: %', res;
  end if;

  -- 4. Η ΗΜΕΡΑ: γεμάτη μέρα με άδειο λεπτό κόβεται με 'day'.
  update public.ai_request_rate set minute_count = 0, day_count = lday where user_id = s;
  res := public.take_ai_request_slot(s);
  if (res->>'allowed')::boolean is not false or res->>'reason' <> 'day' then
    raise exception 'ΦΡΑΓΜΑ ΗΜΕΡΑΣ ΑΝΟΙΧΤΟ: το αίτημα % της ημέρας ΠΕΡΑΣΕ ή κόπηκε για λάθος λόγο: %', lday + 1, res;
  end if;
  if (select day_count from public.ai_request_rate where user_id = s) <> lday then
    raise exception 'Η άρνηση της ημέρας ανέβασε μετρητή';
  end if;
  -- Νέο λεπτό σε άλλη μέρα: ο μετρητής ξεκινά από την αρχή.
  update public.ai_request_rate
     set day = day - 1, minute_bucket = minute_bucket - interval '1 day' where user_id = s;
  res := public.take_ai_request_slot(s);
  if (res->>'allowed')::boolean is not true or (res->>'day')::int <> 1 or (res->>'minute')::int <> 1 then
    raise exception 'Η νέα μέρα δεν μηδένισε το φράγμα: %', res;
  end if;

  -- 4β. ΚΑΘΕ ΠΑΚΕΤΟ ΤΟ ΔΙΚΟ ΤΟΥ ΗΜΕΡΗΣΙΟ.
  foreach p in array array['solo', 'owner', 'agency', 'office'] loop
    update public.billing_profiles set plan = p where user_id = o;
    r := public.user_plan_rank(o);
    delete from public.ai_request_rate where user_id = o;
    res := public.take_ai_request_slot(o);
    if (res->>'allowed')::boolean is not true
       or (res->>'day_limit')::int <> (lim->'req_day'->>r)::int
       or (res->>'day_limit')::int <> (case when p in ('agency', 'office') then 400 else 150 end) then
      raise exception 'Το πακέτο % (βαθμός %) πήρε ημερήσιο φράγμα %', p, r, res->>'day_limit';
    end if;
    update public.ai_request_rate
       set minute_count = 0, day_count = (lim->'req_day'->>r)::int where user_id = o;
    res := public.take_ai_request_slot(o);
    if (res->>'allowed')::boolean is not false or res->>'reason' <> 'day'
       or (res->>'day_limit')::int <> (lim->'req_day'->>r)::int then
      raise exception 'Το πακέτο % δεν κόπηκε στο δικό του ημερήσιο: %', p, res;
    end if;
  end loop;

  -- 5β. ΚΑΝΕΝΑΣ ΠΕΛΑΤΗΣ.
  if has_function_privilege('anon', 'public.take_ai_request_slot(uuid)'::regprocedure, 'execute')
     or has_function_privilege('authenticated', 'public.take_ai_request_slot(uuid)'::regprocedure, 'execute') then
    raise exception 'Ο πελάτης εκτελεί την take_ai_request_slot: γεμίζει το φράγμα ξένου χρήστη';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.ai_request_rate'::regclass)
     or exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ai_request_rate') then
    raise exception 'Το ai_request_rate έχει πολιτική ή χωρίς RLS';
  end if;

  delete from auth.users where id in (s, o);
  raise notice 'probe: ο συνδρομητής σαρώνει ως % τον μήνα· φράγμα ρυθμού % το λεπτό, % τη μέρα, στη βάση', scap, lmin, lday;
end $probe$;

-- ── ΤΟ ΔΩΡΟ ΠΑΙΡΝΕΙ ΤΑ ΟΡΙΑ ΤΟΥ ΠΑΚΕΤΟΥ ΤΟΥ (20261112170000) ───────────────
-- ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΚΛΕΙΝΕΙ. Ο νικητής της κλήρωσης και όποιος κερδίζει μήνες από
-- συστάσεις έχει `plan = 'free'` και το δώρο στο `comp_plan`. Η `take_ai_unit`
-- τον έκοβε στο πακέτο της δοκιμής και τον χρέωνε στην κοινή δεξαμενή, ενώ οι
-- Όροι (§10, §13) του υπόσχονται μήνες του πακέτου. Κρίνονται εδώ:
--   1. Δώρο «agency» σε ισχύ: τα όρια του «agency» στη Νόα, καμία δεξαμενή·
--      περνά ερώτηση πέρα από το ταβάνι της δοκιμής, ακόμη και με γεμάτη δεξαμενή.
--   2. Δώρο «solo» σε Συνεργάτη (βαθμός «agency»): τα όρια του «solo».
--   3. Δώρο που έληξε: πάλι η δοκιμή και η δεξαμενή.
--   4. Δοκιμαστής με δώρο: το ταβάνι του δοκιμαστή.
--   5. Η επιστροφή ερώτησης του δώρου δεν πιστώνει δεξαμενή που δεν χρεώθηκε.
do $probe$
declare
  t     uuid := '33333333-3333-3333-3333-33333333333c';
  lim   jsonb := public.ai_plan_limits();
  lpool int  := (lim->>'pool')::int;
  mon   date := date_trunc('month', (now() at time zone 'Europe/Athens'))::date;
  tday  int  := (lim->>'trial_day')::int;
  tmon  int  := (lim->>'trial_month')::int;
  saved int;
  r1    uuid := gen_random_uuid();
  res   json;
begin
  if (lim->'month'->>3)::int <= tmon or (lim->'day'->>3)::int <= tday then
    raise exception 'Ο έλεγχος θα ήταν κενός: το «agency» δεν έχει περισσότερα από τη δοκιμή';
  end if;
  insert into auth.users (id, email) values (t, 'doro-kliroseis@probe.test');
  insert into public.billing_profiles (user_id, plan, trial_used_at, tester_since, comp_plan, comp_until)
    values (t, 'free', now(), null, 'agency', now() + interval '1 year')
    on conflict (user_id) do update
      set plan = 'free', trial_used_at = now(), tester_since = null, comp_plan = 'agency', comp_until = now() + interval '1 year';
  if public.user_plan_rank(t) <> 3 then
    raise exception 'Ο έλεγχος θα ήταν κενός: το δώρο δίνει βαθμό %', public.user_plan_rank(t);
  end if;
  select free_count into saved from public.ai_budget where month = mon;

  -- 1. ΤΑ ΟΡΙΑ ΤΟΥ ΠΑΚΕΤΟΥ ΧΩΡΙΣ ΔΕΞΑΜΕΝΗ, ΑΚΟΜΗ ΚΑΙ ΜΕ ΓΕΜΑΤΗ ΔΕΞΑΜΕΝΗ.
  insert into public.ai_budget (month, free_count, updated_at) values (mon, lpool, now())
    on conflict (month) do update set free_count = lpool;
  insert into public.ai_usage (user_id, minute_bucket, minute_count, day, day_count, month, month_count, updated_at)
    values (t, date_trunc('minute', now()), 0, (now() at time zone 'Europe/Athens')::date, tday,
            mon, tmon, now())
    on conflict (user_id) do update set minute_count = 0, day = excluded.day, day_count = tday, month = mon, month_count = tmon;
  res := public.take_ai_unit(t, r1);
  if (res->>'allowed')::boolean is not true
     or (res->>'month_limit')::int <> (lim->'month'->>3)::int or (res->>'day_limit')::int <> (lim->'day'->>3)::int
     or (res->>'comp')::boolean is not true or (res->>'pool')::boolean is not false then
    raise exception 'ΤΟ ΔΩΡΟ ΚΟΠΗΚΕ ΣΤΗ ΔΟΚΙΜΗ Ή ΣΤΗ ΔΕΞΑΜΕΝΗ: %', res;
  end if;
  if (select free_count from public.ai_budget where month = mon) <> lpool
     or (select pool from public.ai_usage_requests where request_id = r1) is not false then
    raise exception 'Η ερώτηση του δώρου άγγιξε τη δεξαμενή';
  end if;

  -- 5. Η ΕΠΙΣΤΡΟΦΗ ΔΕΝ ΠΙΣΤΩΝΕΙ ΔΕΞΑΜΕΝΗ ΠΟΥ ΔΕΝ ΧΡΕΩΘΗΚΕ.
  update public.ai_budget set free_count = 5 where month = mon;
  res := public.refund_ai_unit(t, r1, true);
  if (res->>'refunded')::boolean is not true or (select free_count from public.ai_budget where month = mon) <> 5 then
    raise exception 'Η επιστροφή του δώρου πείραξε τη δεξαμενή: %', res;
  end if;

  -- 2. ΔΩΡΟ «solo» ΣΕ ΣΥΝΕΡΓΑΤΗ: ΤΑ ΟΡΙΑ ΤΟΥ «solo».
  insert into public.referral_partners (user_id) values (t) on conflict do nothing;
  update public.billing_profiles set comp_plan = 'solo' where user_id = t;
  update public.ai_usage set day_count = 0, month_count = 0, minute_count = 0 where user_id = t;
  res := public.take_ai_unit(t, gen_random_uuid());
  if (res->>'rank')::int <> 3 or (res->>'month_limit')::int <> (lim->'month'->>1)::int
     or (res->>'pool')::boolean is not false then
    raise exception 'Το δώρο «solo» σε Συνεργάτη δεν πήρε τα όρια του «solo»: %', res;
  end if;
  delete from public.referral_partners where user_id = t;

  -- 3. ΔΩΡΟ ΠΟΥ ΕΛΗΞΕ: Η ΔΟΚΙΜΗ ΚΑΙ Η ΔΕΞΑΜΕΝΗ.
  update public.billing_profiles
     set comp_plan = 'agency', comp_until = now() - interval '1 day', trial_used_at = null
   where user_id = t;
  update public.ai_usage set day_count = 0, month_count = 0, minute_count = 0 where user_id = t;
  res := public.take_ai_unit(t, gen_random_uuid());
  if (res->>'allowed')::boolean is not true or (res->>'month_limit')::int <> tmon
     or (res->>'pool')::boolean is not true or (select free_count from public.ai_budget where month = mon) <> 6 then
    raise exception 'Το δώρο που έληξε κράτησε τα όρια ή βγήκε από τη δεξαμενή: %', res;
  end if;

  -- 4. ΔΟΚΙΜΑΣΤΗΣ ΜΕ ΔΩΡΟ: ΤΟ ΤΑΒΑΝΙ ΤΟΥ ΔΟΚΙΜΑΣΤΗ.
  update public.billing_profiles
     set comp_plan = 'office', comp_until = now() + interval '1 year', tester_since = now()
   where user_id = t;
  update public.ai_usage set day_count = 0, month_count = 0, minute_count = 0 where user_id = t;
  res := public.take_ai_unit(t, gen_random_uuid());
  if (res->>'month_limit')::int <> (lim->>'tester_month')::int then
    raise exception 'Ο δοκιμαστής με δώρο ξέφυγε από το ταβάνι του: %', res;
  end if;

  if saved is null then delete from public.ai_budget where month = mon;
  else update public.ai_budget set free_count = saved where month = mon; end if;
  delete from auth.users where id = t;
  raise notice 'probe: το δώρο παίρνει τα όρια του πακέτου του εκτός δεξαμενής· η δοκιμή, το δώρο που έληξε και ο δοκιμαστής όπως πριν';
end $probe$;

-- ── ΤΟ CHECK-IN ΜΕΤΡΑ ΔΩΔΕΚΑ ΤΗΝ ΩΡΑ ΜΟΝΟ ΣΕ ΖΩΝΤΑΝΟ ΣΥΝΔΕΣΜΟ ─────────
-- Σειριακά εδώ· οι είκοσι ταυτόχρονες στο scripts/test-ai-units-concurrency.mjs.
do $probe$
declare
  o   uuid := '33333333-3333-3333-3333-33333333333c';
  tok text := 'probe-checkin-live';
  ok_ int := 0;
  i   int;
begin
  insert into auth.users (id, email) values (o, 'checkin-probe@probe.test');
  insert into public.checkin_links (token, user_id, active, expires_at) values
    (tok, o, true, now() + interval '7 days'),
    ('probe-checkin-off', o, false, null),
    ('probe-checkin-old', o, true, now() - interval '1 minute');
  for i in 1..14 loop
    if public.submit_checkin(tok, 'Επισκέπτης ' || i, 'AB123', 'GR', '1990-01-01', '69', 'g@x.gr', (current_date + 7)::text, 2, true, true) then
      ok_ := ok_ + 1;
    end if;
  end loop;
  if ok_ <> 12 or (select count(*) from public.guest_checkins where token = tok) <> 12 then
    raise exception 'Το check-in πέρασε % φορές την ώρα αντί για 12', ok_;
  end if;
  delete from public.portal_pin_attempts where token = 'checkin:' || tok;
  begin
    perform public.submit_checkin(tok, 'Χ', 'Χ', 'GR', (current_date + 1)::text, '', '', '', 1, true, true);
    raise exception 'Το check-in δέχτηκε γέννηση στο μέλλον';
  exception when invalid_parameter_value then null; end;
  if public.submit_checkin('probe-checkin-off', 'Χ', 'Χ', 'GR', '', '', '', '', 1, true, true)
     or public.submit_checkin('probe-checkin-old', 'Χ', 'Χ', 'GR', '', '', '', '', 1, true, true)
     or public.submit_checkin('probe-checkin-none', 'Χ', 'Χ', 'GR', '', '', '', '', 1, true, true) then
    raise exception 'Το check-in δέχτηκε ανενεργό, ληγμένο ή άγνωστο σύνδεσμο';
  end if;
  if exists (select 1 from public.guest_checkins where token in ('probe-checkin-off', 'probe-checkin-old', 'probe-checkin-none'))
     or exists (select 1 from public.portal_pin_attempts where token in ('checkin:probe-checkin-off', 'checkin:probe-checkin-old', 'checkin:probe-checkin-none')) then
    raise exception 'Το check-in σε νεκρό σύνδεσμο άφησε εγγραφή';
  end if;
  delete from public.guest_checkins where token = tok;
  delete from public.portal_pin_attempts where token = 'checkin:' || tok;
  delete from public.checkin_links where user_id = o;
  delete from auth.users where id = o;
  raise notice 'probe: το check-in δέχεται δώδεκα την ώρα και τίποτα σε νεκρό σύνδεσμο';
end $probe$;

-- ── ΤΑ ΕΞΙ ΚΕΙΜΕΝΑ ΦΕΥΓΟΥΝ ΠΡΑΓΜΑΤΙΚΑ ────────────────────────────────────
-- Δεν αρκεί να υπάρχει το SQL: ελέγχεται ότι μετά την `lifecycle_enqueue()`
-- υπάρχει γραμμή στην ουρά. Τα `year_end` και `quarterly_review` εξαρτώνται
-- από τον μήνα και δεν δοκιμάζονται εδώ· δοκιμάζονται τα τρία που ισχύουν
-- κάθε μέρα του χρόνου.
do $probe$
declare
  o uuid := '44444444-4444-4444-4444-444444444441';
  pr uuid := '44444444-0000-0000-0000-000000000001';
  te uuid := '44444444-0000-0000-0000-000000000002';
  n int;
begin
  insert into auth.users (id, email, email_confirmed_at, created_at, last_sign_in_at)
       values (o, 'adranis@properwise.gr', now(), now() - interval '90 days', now() - interval '35 days');
  insert into public.billing_profiles (user_id, plan) values (o, 'free')
    on conflict (user_id) do update set plan = 'free';
  insert into public.user_properties (id, user_id, name, rental_mode)
       values (pr, o, 'Βραχυχρόνιο', 'short_term');
  insert into public.tenants (id, user_id, property_id, full_name, email, lease_start, monthly_rent)
       values (te, o, pr, 'Νέος Ενοικιαστής', 'enoikiastis@properwise.gr', current_date, 480.00);
  -- Ενοικιαστής που έφυγε, με μίσθωση που «λήγει» σε δέκα μέρες: όπως τον
  -- γράφει η εφαρμογή (lib/data/tenants.ts), status 'past' και move_out_date.
  insert into public.tenants (id, user_id, property_id, full_name, lease_start, lease_end, monthly_rent, status, move_out_date)
       values ('44444444-0000-0000-0000-000000000003', o, pr, 'Πρώην Ενοικιαστής',
               current_date - 300, current_date + 10, 450.00, 'past', current_date - 5);

  perform public.lifecycle_enqueue();

  select count(*) into n from public.email_outbox
   where copy_id = 'inactive_30' and to_email = 'adranis@properwise.gr';
  if n <> 1 then raise exception 'Η αδράνεια 30 ημερών δεν μπήκε στην ουρά: % γραμμές', n; end if;

  select count(*) into n from public.email_outbox
   where copy_id = 'connect_calendar' and to_email = 'adranis@properwise.gr';
  if n <> 1 then raise exception 'Η σύνδεση ημερολογίου δεν μπήκε στην ουρά: % γραμμές', n; end if;

  -- ΣΤΟΝ ΕΝΟΙΚΙΑΣΤΗ ΔΕΝ ΦΕΥΓΕΙ ΤΙΠΟΤΑ (απόφαση ιδιοκτήτη 10/11/2026). Οι
  -- Ρυθμίσεις το υπόσχονται: «Στον ενοικιαστή δεν στέλνει τίποτα η εφαρμογή».
  select count(*) into n from public.email_outbox where to_email = 'enoikiastis@properwise.gr';
  if n <> 0 then raise exception 'Μπήκε στην ουρά email προς ενοικιαστή: % γραμμές', n; end if;

  -- ΚΑΙ Ο ΙΔΙΟΚΤΗΤΗΣ ΔΕΝ ΠΑΙΡΝΕΙ «ΛΗΓΕΙ Η ΜΙΣΘΩΣΗ» ΓΙΑ ΕΝΟΙΚΙΑΣΤΗ ΠΟΥ ΕΦΥΓΕ.
  select count(*) into n from public.email_outbox
   where copy_id = 'lease_ending' and to_email = 'adranis@properwise.gr';
  if n <> 0 then raise exception 'Ειδοποίηση λήξης για ενοικιαστή που έφυγε: % γραμμές', n; end if;

  -- ΚΑΙ ΔΕΥΤΕΡΗ ΕΚΤΕΛΕΣΗ ΔΕΝ ΞΑΝΑΣΤΕΛΝΕΙ ΤΙΠΟΤΑ.
  perform public.lifecycle_enqueue();
  select count(*) into n from public.email_outbox
   where copy_id in ('inactive_30', 'connect_calendar')
     and to_email = 'adranis@properwise.gr';
  if n <> 2 then raise exception 'Δεύτερο πέρασμα ξαναέστειλε: % γραμμές αντί για 2', n; end if;

  raise notice 'probe: τα κείμενα φεύγουν μία φορά, τίποτα στον ενοικιαστή, καμία λήξη για όποιον έφυγε';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
--  Ο ΜΕΤΡΗΤΗΣ ΑΠΟΣΤΟΛΩΝ ΔΕΝ ΜΗΔΕΝΙΖΕΤΑΙ ΑΠΟ ΤΟΝ ΙΔΙΟ ΤΟΝ ΧΡΗΣΤΗ
--  ─────────────────────────────────────────────────────────────────────────
--  Η `bump_send_quota` έχει grant στον ρόλο `authenticated`: κάθε συνδεδεμένος
--  τη φτάνει από τον περιηγητή του. Οσο το παράθυρο ερχόταν ως όρισμα, μια
--  κλήση με «1 hour» έκανε τον κουβά του ληγμένο και τον ΜΗΔΕΝΙΖΕ — δηλαδή το
--  όριο των 3.000 παραληπτών ανά εικοσιτετράωρο γινόταν 3.000 ανά ώρα, με δική
--  μας χρέωση και δική μας φήμη τομέα.
-- ═══════════════════════════════════════════════════════════════════════════
do $probe$
declare
  v_uid uuid := '9a9a9a9a-0000-4000-8000-000000000901'::uuid;
  res   json;
  v_units int;
begin
  insert into auth.users (id, email) values (v_uid, 'quota@probe.test');
  perform set_config('probe.uid', v_uid::text, true);

  -- Πέντε προσπάθειες κωδικού δοκιμαστή είναι το όριο του εικοσιτετραώρου.
  for i in 1..5 loop
    res := public.bump_send_quota('tester_code', 1, 5, interval '24 hours');
    if (res->>'allowed')::boolean is not true then
      raise exception 'Ο μετρητής έκοψε στην προσπάθεια %, ενώ το όριο είναι πέντε: %', i, res;
    end if;
  end loop;
  res := public.bump_send_quota('tester_code', 1, 5, interval '24 hours');
  if (res->>'allowed')::boolean is not false then
    raise exception 'Η έκτη προσπάθεια πέρασε ενώ το όριο είναι πέντε: %', res;
  end if;

  -- ── ΚΑΙ Η ΕΠΙΘΕΣΗ: ΙΔΙΑ ΚΛΗΣΗ, ΜΙΚΡΟΤΕΡΟ ΠΑΡΑΘΥΡΟ ─────────────────────
  -- Ο χρήστης γυρίζει τον κουβά του πίσω κατά δύο ώρες και ξανακαλεί λέγοντας
  -- «το παράθυρό μου είναι μία ώρα». Πριν, ο κουβάς μηδενιζόταν.
  update public.send_quota set bucket = now() - interval '2 hours'
   where user_id = v_uid and kind = 'tester_code';
  res := public.bump_send_quota('tester_code', 1, 5000, interval '1 hour');
  if (res->>'allowed')::boolean is not false then
    raise exception 'Ο χρήστης μηδένισε τον μετρητή του δίνοντας μικρότερο παράθυρο: %', res;
  end if;
  select units into v_units from public.send_quota where user_id = v_uid and kind = 'tester_code';
  if v_units < 5 then
    raise exception 'Ο κουβάς έπεσε στα % μονάδες: το παράθυρο του καλούντα μέτρησε', v_units;
  end if;

  -- ΚΑΙ ΤΟ ΠΑΡΑΘΥΡΟ ΤΗΣ ΒΑΣΗΣ ΚΥΛΑ ΚΑΝΟΝΙΚΑ. Αλλιώς τα παραπάνω θα σήμαιναν
  -- «κανένας μετρητής δεν μηδενίζεται ποτέ», που είναι άλλο σφάλμα.
  update public.send_quota set bucket = now() - interval '25 hours'
   where user_id = v_uid and kind = 'tester_code';
  res := public.bump_send_quota('tester_code', 1, 5, interval '24 hours');
  if (res->>'allowed')::boolean is not true then
    raise exception 'Ο μετρητής δεν κύλησε μετά το εικοσιτετράωρο: %', res;
  end if;

  -- ── ΤΟ ΑΓΝΩΣΤΟ ΕΙΔΟΣ ΚΛΕΙΝΕΙ ΤΗΝ ΠΟΡΤΑ ───────────────────────────────
  res := public.bump_send_quota('kati_pou_den_yparxei', 1, 5, interval '24 hours');
  if res->>'reason' <> 'unknown_kind' then
    raise exception 'Αγνωστο είδος αποστολής πέρασε με προεπιλεγμένο όριο: %', res;
  end if;

  perform set_config('probe.uid', '', true);
  delete from public.send_quota where user_id = v_uid;
  delete from auth.users where id = v_uid;
  raise notice '✓ ο μετρητής αποστολών κρατά το δικό του παράθυρο';
end
$probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΠΥΛΗ ΤΟΥ ΛΟΓΙΣΤΗ ΛΕΕΙ «ΕΙΣΠΡΑΞΕΙΣ» ΜΟΝΟ ΓΙΑ ΟΣΑ ΕΙΣΠΡΑΧΘΗΚΑΝ
-- ─────────────────────────────────────────────────────────────────────────
-- 20261001100000_i_pyli_logisti_xorizei_eispraxi_apo_dedoulevmeno.sql. Πριν, το
-- `rent_collected` άθροιζε και τις απλήρωτες περιόδους, το `rent_months`
-- μετρούσε γραμμές (τριμηνιαίο μίσθωμα: «4» για ολόκληρη χρονιά) και η
-- διαμονή που περνά την Πρωτοχρονιά έλειπε από τη δεύτερη χρονιά.
--
-- Μικρό σενάριο: τριμηνιαίο μίσθωμα 1.500€ τη δόση. Δόση Νοεμβρίου 2025 ως
-- Ιανουαρίου 2026, τέσσερις δόσεις του 2026 (τρεις πληρωμένες, μία σε
-- μετρητά, μία απλήρωτη) και μία διαμονή 28/12/2025 έως 05/01/2026. Ο
-- λογιστής ρωτά ως `anon`, όπως ανοίγει τον σύνδεσμο.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';

do $probe$
declare
  own uuid := 'eeeeeeee-0000-0000-0000-000000000001';
  pid uuid := 'eeeeeeee-0000-0000-0000-0000000000f1';
  tid uuid := 'eeeeeeee-0000-0000-0000-0000000000a1';
  cid uuid := 'eeeeeeee-0000-0000-0000-0000000000c1';
begin
  insert into auth.users(id, email) values (own, 'logistis-poso@probe.test');
  insert into public.user_properties(id, user_id, name) values (pid, own, 'Τριμηνιαίο');
  insert into public.tenants(id, property_id, user_id, full_name, monthly_rent, lease_start, lease_end,
                             payment_frequency, e_payment)
    values (tid, pid, own, 'Μισθωτής τριμήνου', 500, '2025-11-01', current_date + 365, 'quarterly', true);
  insert into public.rent_payments(user_id, property_id, tenant_id, period_year, period_month, amount, paid, method)
    values (own, pid, tid, 2025, 11, 1500, true,  'Τραπεζική κατάθεση'),
           (own, pid, tid, 2026,  1, 1500, true,  'Τραπεζική κατάθεση'),
           (own, pid, tid, 2026,  4, 1500, true,  'Μετρητά'),
           (own, pid, tid, 2026,  7, 1500, true,  'Τραπεζική κατάθεση'),
           (own, pid, tid, 2026, 10, 1500, false, null);
  insert into public.clients(id, user_id, type, full_name) values (cid, own, 'client', 'Επισκέπτης');
  insert into public.client_stays(user_id, client_id, property_id, check_in, check_out, nights, total,
                                  gross_guest_paid, climate_levy, platform_fee, amount_basis)
    values (own, cid, pid, '2025-12-28', '2026-01-05', 8, 800, 800, 16, 120, 'gross'),
           (own, cid, pid, '2024-07-01', '2024-07-03', 2, 200, 200, 0, 0, 'gross');
  insert into public.accountant_links(user_id, token, active) values (own, 'probe-token-poso', true);
end $probe$;

set role anon;
do $probe$
declare
  p26 json := (public.get_accountant_data('probe-token-poso', 2026) -> 'properties') -> 0;
  p25 json := (public.get_accountant_data('probe-token-poso', 2025) -> 'properties') -> 0;
begin
  if (p26->>'rent_due')::numeric is distinct from 6000 then
    raise exception 'rent_due 2026: % αντί για 6000 (όλες οι περίοδοι της χρήσης)', p26->>'rent_due';
  end if;
  if (p26->>'rent_collected')::numeric is distinct from 4500 then
    raise exception 'rent_collected 2026: % αντί για 4500. Η απλήρωτη δόση μετρά ως είσπραξη', p26->>'rent_collected';
  end if;
  if (p26->>'rent_months')::int is distinct from 12 then
    raise exception 'rent_months 2026: % αντί για 12. Μετρά γραμμές, όχι μήνες', p26->>'rent_months';
  end if;
  if (p25->>'rent_months')::int is distinct from 2 then
    raise exception 'rent_months 2025: % αντί για 2 (Νοέμβριος και Δεκέμβριος)', p25->>'rent_months';
  end if;
  if (p26->>'rent_paid_with_method')::int is distinct from 3 or (p26->>'rent_paid_cash')::int is distinct from 1 then
    raise exception 'πλήθη τρόπου είσπραξης 2026: % με τρόπο, % μετρητά', p26->>'rent_paid_with_method', p26->>'rent_paid_cash';
  end if;
  if (p26->>'lease_via_bank')::boolean is not true then
    raise exception 'lease_via_bank: % αντί για true', p26->>'lease_via_bank';
  end if;
  if json_array_length(p26->'stays') <> 1 or json_array_length(p25->'stays') <> 1 then
    raise exception 'η διαμονή της Πρωτοχρονιάς πρέπει να φτάνει και στις δύο χρήσεις: 2025=%, 2026=%',
      json_array_length(p25->'stays'), json_array_length(p26->'stays');
  end if;
  raise notice 'probe: η πύλη του λογιστή χωρίζει είσπραξη από δεδουλευμένο και μετρά μήνες, όχι γραμμές';
end $probe$;
reset role;

do $probe$
declare own uuid := 'eeeeeeee-0000-0000-0000-000000000001';
begin
  delete from public.accountant_links where user_id = own;
  delete from public.client_stays where user_id = own;
  delete from public.clients where user_id = own;
  delete from public.rent_payments where user_id = own;
  delete from public.tenants where user_id = own;
  delete from public.user_properties where user_id = own;
  delete from auth.users where id = own;
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΠΡΟΣΥΜΠΛΗΡΩΜΕΝΟ Ε2 ΚΑΙ Ο ΦΑΚΕΛΟΣ ΤΟΥ ΛΟΓΙΣΤΗ
-- ─────────────────────────────────────────────────────────────────────────
-- 20261001120000_to_prosympliromeno_e2_menei.sql. Ο ιδιοκτήτης ανεβάζει τις
-- γραμμές της ΑΑΔΕ· ο συνδεδεμένος λογιστής τις διαβάζει και ανεβάζει κι αυτός·
-- ο ξένος και ο ανώνυμος δεν βλέπουν τίποτα. Η περιστροφή του συνδέσμου κόβει
-- τον λογιστή από τις γραμμές και από τα αρχεία. Και κανείς δεν γράφει
-- `uploaded_by` για λογαριασμό άλλου.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';

do $probe$
declare
  own uuid := 'e2e2e2e2-0000-0000-0000-000000000001';
  acc uuid := 'e2e2e2e2-0000-0000-0000-0000000000ac';
  str uuid := 'e2e2e2e2-0000-0000-0000-0000000000ff';
  res json;
begin
  insert into auth.users(id, email) values (own, 'e2-own@probe.test'), (acc, 'e2-acc@probe.test'), (str, 'e2-str@probe.test');
  insert into public.accountant_links(user_id, token, active) values (own, 'probe-token-e2', true);
  perform set_config('probe.uid', acc::text, true);
  res := public.accountant_claim('probe-token-e2');
  if (res->>'ok')::boolean is not true then raise exception 'Η αξίωση του συνδέσμου απέτυχε: %', res; end if;
  -- Η σκαλωσιά δεν έχει RLS ούτε δικαιώματα στα αρχεία: τα παίρνει εδώ, για να
  -- ελεγχθούν οι ΠΡΑΓΜΑΤΙΚΕΣ πολιτικές και όχι η απουσία τους.
  alter table storage.objects enable row level security;
  grant select, insert on storage.objects to authenticated;
end $probe$;

-- ── Ο ιδιοκτήτης ανεβάζει ─────────────────────────────────────────────────
set role authenticated;
set session "probe.uid" = 'e2e2e2e2-0000-0000-0000-000000000001';
do $probe$
declare n int; who text;
begin
  n := public.e2_prefilled_replace('e2e2e2e2-0000-0000-0000-000000000001', 2025, '094014201', 'manual', null,
    '[{"atak":"01234567890","tenant_afm":"123456783","months":12,"monthly_rent":600,"ownership_pct":100,"gross":7200,"income_column":13}]'::jsonb);
  if n <> 1 then raise exception 'Ο ιδιοκτήτης ανέβασε % γραμμές αντί για 1', n; end if;
  select uploaded_by into who from public.e2_prefilled;
  if who <> 'owner' then raise exception 'uploaded_by: % αντί για owner', who; end if;
  insert into public.accountant_packs(user_id, tax_year, owner_afm, aade_differences, missing_count, missing_top, file_path)
    values ('e2e2e2e2-0000-0000-0000-000000000001', 2025, '094014201', 0, 1, array['Βεβαίωση τόκων'],
            'e2e2e2e2-0000-0000-0000-000000000001/accountant-pack/2025/fakelos.zip');
  raise notice 'probe: ο ιδιοκτήτης ανεβάζει το προσυμπληρωμένο και γράφεται «owner»';
end $probe$;

-- ── Ο ξένος δεν βλέπει, δεν γράφει, δεν αντικαθιστά ───────────────────────
set session "probe.uid" = 'e2e2e2e2-0000-0000-0000-0000000000ff';
do $probe$
declare n int;
begin
  select count(*) into n from public.e2_prefilled;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ξένος βλέπει % γραμμές προσυμπληρωμένου', n; end if;
  select count(*) into n from public.accountant_packs;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ξένος βλέπει % φακέλους', n; end if;
  update public.e2_prefilled set gross = 1 where user_id = 'e2e2e2e2-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ξένος άλλαξε % γραμμές', n; end if;
  begin
    perform public.e2_prefilled_replace('e2e2e2e2-0000-0000-0000-000000000001', 2025, '094014201', 'manual', null, '[]'::jsonb);
    raise exception 'ΔΙΑΡΡΟΗ: ο ξένος άδειασε το προσυμπληρωμένο του ιδιοκτήτη';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.e2_prefilled(user_id, tax_year, owner_afm, gross, source)
      values ('e2e2e2e2-0000-0000-0000-000000000001', 2025, '094014201', 1, 'manual');
    raise exception 'ΔΙΑΡΡΟΗ: ο ξένος φύτεψε γραμμή στον ιδιοκτήτη';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects(bucket_id, name) values ('property-files', 'e2e2e2e2-0000-0000-0000-000000000001/aade-e2/2025/xenos.pdf');
    raise exception 'ΔΙΑΡΡΟΗ: ο ξένος ανέβασε αρχείο στον φάκελο του ιδιοκτήτη';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: ο ξένος δεν βλέπει ούτε αγγίζει το προσυμπληρωμένο';
end $probe$;

-- ── Ο συνδεδεμένος λογιστής διαβάζει και ανεβάζει ─────────────────────────
set session "probe.uid" = 'e2e2e2e2-0000-0000-0000-0000000000ac';
do $probe$
declare n int; who text; by_user uuid; res json; e2 json;
begin
  select count(*) into n from public.e2_prefilled;
  if n <> 1 then raise exception 'Ο συνδεδεμένος λογιστής βλέπει % γραμμές αντί για 1', n; end if;
  n := public.e2_prefilled_replace('e2e2e2e2-0000-0000-0000-000000000001', 2025, '094014201', 'paste', null,
    '[{"atak":"01234567890","gross":7200},{"atak":"01234567891","gross":2400,"months":6}]'::jsonb);
  if n <> 2 then raise exception 'Ο λογιστής ανέβασε % γραμμές αντί για 2', n; end if;
  select min(uploaded_by), min(uploaded_by_user::text)::uuid into who, by_user from public.e2_prefilled;
  if who <> 'accountant' or by_user <> 'e2e2e2e2-0000-0000-0000-0000000000ac' then
    raise exception 'uploaded_by: % / % αντί για accountant / λογιστής', who, by_user;
  end if;
  -- Τον φάκελο τον βλέπει ΜΟΝΟ μέσα από τη λίστα του, όχι ως πίνακα.
  select count(*) into n from public.accountant_packs;
  if n <> 0 then raise exception 'Ο λογιστής διαβάζει τον πίνακα των φακέλων απευθείας (% γραμμές)', n; end if;
  res := public.accountant_clients_overview(2025);
  e2 := (res -> 0) -> 'e2';
  if (e2->>'aadeRows')::int <> 2 or json_array_length(e2->'packs') <> 1
     or (e2->'packs'->0->>'filePath') not like '%/accountant-pack/2025/fakelos.zip' then
    raise exception 'Η λίστα του λογιστή δεν δείχνει προσυμπληρωμένο και φάκελο: %', e2;
  end if;
  -- Αρχεία: ανεβάζει το PDF της ΑΑΔΕ, διαβάζει τον φάκελο, τίποτα άλλο.
  insert into storage.objects(bucket_id, name) values ('property-files', 'e2e2e2e2-0000-0000-0000-000000000001/aade-e2/2025/e2.pdf');
  begin
    insert into storage.objects(bucket_id, name) values ('property-files', 'e2e2e2e2-0000-0000-0000-000000000001/documents/misthotirio.pdf');
    raise exception 'ΔΙΑΡΡΟΗ: ο λογιστής ανέβασε αρχείο έξω από τον φάκελο του προσυμπληρωμένου';
  exception when insufficient_privilege then null;
  end;
  if not private.accountant_sees_file('e2e2e2e2-0000-0000-0000-000000000001/accountant-pack/2025/fakelos.zip', false) then
    raise exception 'Ο λογιστής δεν διαβάζει τον φάκελο που του έστειλε ο ιδιοκτήτης';
  end if;
  if private.accountant_sees_file('e2e2e2e2-0000-0000-0000-000000000001/documents/taftotita.pdf', false) then
    raise exception 'ΔΙΑΡΡΟΗ: ο λογιστής διαβάζει τα υπόλοιπα έγγραφα του ιδιοκτήτη';
  end if;
  raise notice 'probe: ο συνδεδεμένος λογιστής διαβάζει και ανεβάζει, γράφεται «accountant»';
end $probe$;

-- ── Ο ιδιοκτήτης περιστρέφει τον σύνδεσμο: ο λογιστής κόβεται ──────────────
reset role;
update public.accountant_links set token = 'probe-token-e2-neo' where user_id = 'e2e2e2e2-0000-0000-0000-000000000001';
set role authenticated;
set session "probe.uid" = 'e2e2e2e2-0000-0000-0000-0000000000ac';
do $probe$
declare n int;
begin
  select count(*) into n from public.e2_prefilled;
  if n <> 0 then raise exception 'Η ΑΝΑΚΛΗΣΗ ΔΕΝ ΑΝΑΚΑΛΕΣΕ: ο λογιστής βλέπει ακόμη % γραμμές', n; end if;
  begin
    perform public.e2_prefilled_replace('e2e2e2e2-0000-0000-0000-000000000001', 2025, '094014201', 'manual', null, '[]'::jsonb);
    raise exception 'Η ΑΝΑΚΛΗΣΗ ΔΕΝ ΑΝΑΚΑΛΕΣΕ: ο λογιστής αντικατέστησε γραμμές';
  exception when insufficient_privilege then null;
  end;
  if private.accountant_sees_file('e2e2e2e2-0000-0000-0000-000000000001/accountant-pack/2025/fakelos.zip', false) then
    raise exception 'Η ΑΝΑΚΛΗΣΗ ΔΕΝ ΑΝΑΚΑΛΕΣΕ: ο λογιστής διαβάζει ακόμη τον φάκελο';
  end if;
  raise notice 'probe: η περιστροφή του συνδέσμου κόβει τον λογιστή από το προσυμπληρωμένο και τον φάκελο';
end $probe$;

-- ── Ο ανώνυμος: τίποτα ────────────────────────────────────────────────────
set role anon;
set session "probe.uid" = '';
do $probe$
declare n int;
begin
  -- Η σκαλωσιά δίνει στον ανώνυμο δικαιώματα πίνακα, όπως το Supabase στους
  -- νέους πίνακες· ό,τι τον κόβει είναι οι πολιτικές, που είναι `to authenticated`.
  begin
    select count(*) into n from public.e2_prefilled;
    if n <> 0 then raise exception 'ΕΚΘΕΣΗ: ο ανώνυμος διαβάζει % γραμμές προσυμπληρωμένου', n; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    select count(*) into n from public.accountant_packs;
    if n <> 0 then raise exception 'ΕΚΘΕΣΗ: ο ανώνυμος διαβάζει % φακέλους', n; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.e2_prefilled(user_id, tax_year, owner_afm, gross, source)
      values ('e2e2e2e2-0000-0000-0000-000000000001', 2025, '094014201', 1, 'manual');
    raise exception 'ΕΚΘΕΣΗ: ο ανώνυμος φύτεψε γραμμή προσυμπληρωμένου';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.e2_prefilled_replace('e2e2e2e2-0000-0000-0000-000000000001', 2025, '094014201', 'manual', null, '[]'::jsonb);
    raise exception 'ΕΚΘΕΣΗ: ο ανώνυμος καλεί την αντικατάσταση';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: ο ανώνυμος δεν φτάνει ούτε στον πίνακα ούτε στη συνάρτηση';
end $probe$;

reset role;
set session "probe.uid" = '';
do $probe$
declare own uuid := 'e2e2e2e2-0000-0000-0000-000000000001';
begin
  delete from storage.objects where name like own::text || '/%';
  revoke select, insert on storage.objects from authenticated;
  alter table storage.objects disable row level security;
  delete from public.accountant_packs where user_id = own;
  delete from public.e2_prefilled where user_id = own;
  delete from public.accountant_clients where owner_id = own;
  delete from public.accountant_links where user_id = own;
  delete from auth.users where id in (own, 'e2e2e2e2-0000-0000-0000-0000000000ac', 'e2e2e2e2-0000-0000-0000-0000000000ff');
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- ΟΙ ΕΓΓΡΑΦΕΣ ΤΗΣ ΠΥΛΗΣ ΖΗΤΟΥΝ ΤΟΝ ΚΩΔΙΚΟ ΟΠΩΣ Η ΑΝΑΓΝΩΣΗ
-- ─────────────────────────────────────────────────────────────────────────
-- 20261003110000_oi_eggrafes_tis_pylis_zitoun_ton_kodiko.sql. Με κωδικό στον
-- σύνδεσμο, ο ανώνυμος που κρατά μόνο το κουπόνι δεν δηλώνει πληρωμή, δεν
-- στέλνει αίτημα και δεν παίρνει άδεια φωτογραφίας. Ο λάθος κωδικός μετρά στο
-- ΙΔΙΟ κλείδωμα με την ανάγνωση. Χωρίς κωδικό όλα δουλεύουν όπως πριν. Και
-- στο bucket των φωτογραφιών δεν γράφει πια κανείς απευθείας.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';

do $probe$
declare
  own uuid := 'cdcdcdcd-0000-0000-0000-000000000001';
  pid uuid := 'cdcdcdcd-0000-0000-0000-0000000000f1';
  tid uuid := 'cdcdcdcd-0000-0000-0000-0000000000a1';
  -- Ένας σύνδεσμος ανά ακίνητο: το δεύτερο ακίνητο έχει σύνδεσμο χωρίς κωδικό.
  pid2 uuid := 'cdcdcdcd-0000-0000-0000-0000000000f2';
  tid2 uuid := 'cdcdcdcd-0000-0000-0000-0000000000a2';
begin
  insert into auth.users(id, email) values (own, 'pyli-kodikos@probe.test');
  insert into public.user_properties(id, user_id, name)
    values (pid, own, 'Πύλη με κωδικό'), (pid2, own, 'Πύλη χωρίς κωδικό');
  insert into public.tenants(id, property_id, user_id, full_name, monthly_rent, lease_start)
    values (tid, pid, own, 'Ενοικιαστής με κωδικό', 500, current_date - 30),
           (tid2, pid2, own, 'Ενοικιαστής χωρίς κωδικό', 400, current_date - 30);
  insert into public.rent_payments(id, user_id, property_id, tenant_id, period_year, period_month, amount, paid)
    values ('cdcdcdcd-0000-0000-0000-0000000000b1', own, pid, tid, 2026, 9, 500, false),
           ('cdcdcdcd-0000-0000-0000-0000000000b2', own, pid2, tid2, 2026, 10, 400, false);
  insert into public.portal_links(property_id, user_id, token, tenant_id, pin_hash)
    values (pid, own, 'probepinlink00000000000000000000', tid, crypt('4321', gen_salt('bf'))),
           (pid2, own, 'probeopenlink0000000000000000000', tid2, null);
end $probe$;

-- ── Ο ανώνυμος με το κουπόνι αλλά χωρίς τον κωδικό ────────────────────────
set role anon;
do $probe$
declare r boolean;
begin
  r := public.declare_rent_payment('probepinlink00000000000000000000', 'cdcdcdcd-0000-0000-0000-0000000000b1', '', null);
  if r is not null then raise exception 'ΕΚΘΕΣΗ: δήλωση πληρωμής χωρίς κωδικό απάντησε %', r; end if;
  r := public.declare_rent_payment('probepinlink00000000000000000000', 'cdcdcdcd-0000-0000-0000-0000000000b1', '', '0000');
  if r is not null then raise exception 'ΕΚΘΕΣΗ: δήλωση πληρωμής με λάθος κωδικό απάντησε %', r; end if;
  r := public.submit_maintenance_request('probepinlink00000000000000000000', 'Διαρροή', '', '', '[]'::jsonb, null);
  if r is not null then raise exception 'ΕΚΘΕΣΗ: αίτημα βλάβης χωρίς κωδικό απάντησε %', r; end if;
  r := public.submit_maintenance_request('probepinlink00000000000000000000', 'Διαρροή', '', '', '[]'::jsonb, '1111');
  if r is not null then raise exception 'ΕΚΘΕΣΗ: αίτημα βλάβης με λάθος κωδικό απάντησε %', r; end if;
end $probe$;
reset role;

do $probe$
declare n int;
begin
  select count(*) into n from public.rent_payments
   where id = 'cdcdcdcd-0000-0000-0000-0000000000b1' and tenant_declared;
  if n <> 0 then raise exception 'ΕΚΘΕΣΗ: η δόση δηλώθηκε χωρίς τον κωδικό'; end if;
  select count(*) into n from public.maintenance_requests where token = 'probepinlink00000000000000000000';
  if n <> 0 then raise exception 'ΕΚΘΕΣΗ: γράφτηκαν % αιτήματα χωρίς τον κωδικό', n; end if;
  -- Δύο λάθος κωδικοί καταγράφηκαν· οι δύο κενοί όχι, όπως και στην ανάγνωση.
  select count(*) into n from public.portal_pin_attempts
   where token = 'probepinlink00000000000000000000' and not success;
  if n <> 2 then raise exception 'Οι λάθος κωδικοί των εγγραφών καταγράφηκαν % φορές αντί για 2', n; end if;
  raise notice 'probe: με κωδικό στον σύνδεσμο, δήλωση και αίτημα χωρίς τον κωδικό ή με λάθος δεν γράφουν τίποτα';
end $probe$;

-- ── Με τον σωστό κωδικό γράφουν και σβήνουν τις αποτυχίες ──────────────────
set role anon;
do $probe$
declare r boolean;
begin
  r := public.declare_rent_payment('probepinlink00000000000000000000', 'cdcdcdcd-0000-0000-0000-0000000000b1', 'έμβασμα', '4321');
  if r is not true then raise exception 'Η δήλωση με τον σωστό κωδικό απάντησε %', r; end if;
  r := public.submit_maintenance_request('probepinlink00000000000000000000', 'Διαρροή', 'Στο μπάνιο', '',
    '["probepinlink00000000000000000000/a.jpg","probeopenlink0000000000000000000/xeno.jpg","probepinlink00000000000000000000/../x.jpg",7]'::jsonb,
    '4321');
  if r is not true then raise exception 'Το αίτημα με τον σωστό κωδικό απάντησε %', r; end if;
end $probe$;
reset role;

do $probe$
declare n int; ph jsonb;
begin
  select count(*) into n from public.rent_payments
   where id = 'cdcdcdcd-0000-0000-0000-0000000000b1' and tenant_declared;
  if n <> 1 then raise exception 'Η δήλωση με τον σωστό κωδικό δεν γράφτηκε'; end if;
  select photos into ph from public.maintenance_requests where token = 'probepinlink00000000000000000000';
  if ph is distinct from '["probepinlink00000000000000000000/a.jpg"]'::jsonb then
    raise exception 'ΕΚΘΕΣΗ: το αίτημα κράτησε διαδρομές έξω από τον φάκελο του κουπονιού: %', ph;
  end if;
  select count(*) into n from public.portal_pin_attempts
   where token = 'probepinlink00000000000000000000' and not success;
  if n <> 0 then raise exception 'Ο σωστός κωδικός δεν έσβησε τις % αποτυχίες', n; end if;
  raise notice 'probe: με τον σωστό κωδικό η δήλωση και το αίτημα γράφουν· ξένες διαδρομές φωτογραφιών πετιούνται';
end $probe$;

-- ── Χωρίς κωδικό στον σύνδεσμο, όλα όπως πριν ─────────────────────────────
set role anon;
do $probe$
declare r boolean;
begin
  r := public.declare_rent_payment('probeopenlink0000000000000000000', 'cdcdcdcd-0000-0000-0000-0000000000b2', '', null);
  if r is not true then raise exception 'Ο σύνδεσμος χωρίς κωδικό δεν δηλώνει πια πληρωμή: %', r; end if;
  r := public.submit_maintenance_request('probeopenlink0000000000000000000', 'Βρύση', '', '', '[]'::jsonb);
  if r is not true then raise exception 'Ο σύνδεσμος χωρίς κωδικό δεν στέλνει πια αίτημα: %', r; end if;
  raise notice 'probe: ο σύνδεσμος χωρίς κωδικό δηλώνει και στέλνει όπως πριν';
end $probe$;

-- ── Ένα κλείδωμα για ανάγνωση και εγγραφές ────────────────────────────────
do $probe$
declare r boolean; d json;
begin
  for i in 1..3 loop
    r := public.declare_rent_payment('probepinlink00000000000000000000', 'cdcdcdcd-0000-0000-0000-0000000000b2', '', '000' || i);
  end loop;
  for i in 1..2 loop
    r := public.submit_maintenance_request('probepinlink00000000000000000000', 'Δοκιμή', '', '', '[]'::jsonb, '999' || i);
  end loop;
  begin
    r := public.declare_rent_payment('probepinlink00000000000000000000', 'cdcdcdcd-0000-0000-0000-0000000000b2', '', '4321');
    raise exception 'ΕΚΘΕΣΗ: μετά από πέντε λάθος κωδικούς η δήλωση πέρασε (%)', r;
  exception when others then
    if sqlerrm <> 'portal_locked' then raise; end if;
  end;
  begin
    r := public.submit_maintenance_request('probepinlink00000000000000000000', 'Δοκιμή', '', '', '[]'::jsonb, '4321');
    raise exception 'ΕΚΘΕΣΗ: μετά από πέντε λάθος κωδικούς το αίτημα πέρασε (%)', r;
  exception when others then
    if sqlerrm <> 'portal_locked' then raise; end if;
  end;
  -- Οι αποτυχίες των εγγραφών κλειδώνουν και την ανάγνωση: ένα κλείδωμα.
  d := public.get_portal_data('probepinlink00000000000000000000', '4321');
  if coalesce((d->>'rate_limited')::boolean, false) is not true then
    raise exception 'ΕΚΘΕΣΗ: οι λάθος κωδικοί των εγγραφών δεν κλείδωσαν την ανάγνωση: %', d;
  end if;
  raise notice 'probe: πέντε λάθος κωδικοί σε εγγραφές κλειδώνουν εγγραφές και ανάγνωση μαζί';
end $probe$;
reset role;

-- ── Η άδεια φωτογραφίας: κωδικός και είκοσι ανά ώρα ───────────────────────
-- Την καλεί ο ρόλος υπηρεσίας· εδώ ο ιδιοκτήτης της βάσης, που κάνει το ίδιο.
delete from public.portal_pin_attempts where token like '%probepinlink00000000000000000000';
do $probe$
declare j json;
begin
  j := public.portal_upload_slot('probepinlink00000000000000000000', null);
  if j->>'reason' is distinct from 'pin' then raise exception 'ΕΚΘΕΣΗ: άδεια φωτογραφίας χωρίς κωδικό: %', j; end if;
  j := public.portal_upload_slot('probepinlink00000000000000000000', '0000');
  if j->>'reason' is distinct from 'pin' then raise exception 'ΕΚΘΕΣΗ: άδεια φωτογραφίας με λάθος κωδικό: %', j; end if;
  if (select count(*) from public.portal_pin_attempts
       where token = 'probepinlink00000000000000000000' and not success) <> 1 then
    raise exception 'Ο λάθος κωδικός της φωτογραφίας δεν μέτρησε στο κλείδωμα';
  end if;
  j := public.portal_upload_slot('kanena-tetoio-kouponi', null);
  if j->>'reason' is distinct from 'notfound' then raise exception 'Άγνωστο κουπόνι πήρε απάντηση %', j; end if;
  for i in 1..20 loop
    j := public.portal_upload_slot('probepinlink00000000000000000000', '4321');
    if (j->>'ok')::boolean is not true then raise exception 'Η φωτογραφία % από 20 αρνήθηκε: %', i, j; end if;
  end loop;
  j := public.portal_upload_slot('probepinlink00000000000000000000', '4321');
  if j->>'reason' is distinct from 'rate_limited' then
    raise exception 'ΕΚΘΕΣΗ: η εικοστή πρώτη φωτογραφία της ώρας πήρε άδεια: %', j;
  end if;
  raise notice 'probe: η άδεια φωτογραφίας ζητά τον κωδικό και σταματά στις 20 την ώρα';
end $probe$;

-- ── Η δήλωση έχει ταβάνι: δέκα την ώρα ────────────────────────────────────
set role anon;
do $probe$
declare r boolean;
begin
  -- Μία ήδη από πάνω, από τον σύνδεσμο χωρίς κωδικό.
  for i in 2..10 loop
    r := public.declare_rent_payment('probeopenlink0000000000000000000', 'cdcdcdcd-0000-0000-0000-0000000000b2', '', null);
  end loop;
  begin
    r := public.declare_rent_payment('probeopenlink0000000000000000000', 'cdcdcdcd-0000-0000-0000-0000000000b2', '', null);
    raise exception 'ΕΚΘΕΣΗ: η ενδέκατη δήλωση της ώρας πέρασε (%)', r;
  exception when others then
    if sqlerrm <> 'portal_rate_limited' then raise; end if;
  end;
  raise notice 'probe: η δήλωση πληρωμής σταματά στις 10 την ώρα';
end $probe$;

-- ── Καμία υπογραφή χωρίς κωδικό και κανένας βοηθός στον πελάτη ────────────
do $probe$
declare n int;
begin
  begin
    perform public.portal_upload_slot('probeopenlink0000000000000000000', null);
    raise exception 'ΕΚΘΕΣΗ: ο ανώνυμος παίρνει μόνος του άδεια φωτογραφίας';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.portal_pin_gate('probepinlink00000000000000000000', '4321');
    raise exception 'ΕΚΘΕΣΗ: ο ανώνυμος ρωτά απευθείας τον έλεγχο κωδικού';
  exception when insufficient_privilege then null;
  end;
  select count(*) into n
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public'
     and p.proname in ('declare_rent_payment', 'submit_maintenance_request')
     and has_function_privilege('anon', p.oid, 'execute')
     and not ('p_pin' = any(coalesce(p.proargnames, '{}'::text[])));
  if n <> 0 then raise exception 'ΕΚΘΕΣΗ: % υπογραφές εγγραφής της πύλης χωρίς p_pin μένουν καλέσιμες', n; end if;
  if to_regprocedure('public.declare_rent_payment(text,uuid,text)') is not null
     or to_regprocedure('public.submit_maintenance_request(text,text,text,text,jsonb)') is not null then
    raise exception 'ΕΚΘΕΣΗ: οι παλιές υπογραφές χωρίς κωδικό υπάρχουν ακόμη';
  end if;
  raise notice 'probe: καμία εγγραφή της πύλης δεν καλείται χωρίς p_pin και οι βοηθοί μένουν στον διακομιστή';
end $probe$;
reset role;

-- ── Το bucket των φωτογραφιών δεν δέχεται απευθείας εγγραφή ───────────────
do $probe$
begin
  alter table storage.objects enable row level security;
  grant select, insert on storage.objects to anon, authenticated;
  if exists (select 1 from pg_policy where polrelid = 'storage.objects'::regclass and polname = 'maint_photos_insert') then
    raise exception 'ΕΚΘΕΣΗ: η πολιτική maint_photos_insert υπάρχει ακόμη';
  end if;
  if (select count(*) from pg_policy where polrelid = 'storage.objects'::regclass
        and polname in ('maint_photos_read_owner', 'maint_photos_delete_owner')) <> 2 then
    raise exception 'Χάθηκε η ανάγνωση ή η διαγραφή του ιδιοκτήτη στις φωτογραφίες βλάβης';
  end if;
  if not exists (select 1 from storage.buckets where id = 'maintenance-photos'
                  and file_size_limit = 10485760 and 'image/jpeg' = any(allowed_mime_types)
                  and not ('application/pdf' = any(allowed_mime_types))) then
    raise exception 'Το bucket maintenance-photos έχασε το όριο των 10 MB ή τον περιορισμό σε εικόνες';
  end if;
end $probe$;

set role anon;
do $probe$
begin
  begin
    insert into storage.objects(bucket_id, name) values ('maintenance-photos', 'probeopenlink0000000000000000000/anonymo.jpg');
    raise exception 'ΕΚΘΕΣΗ: ο ανώνυμος ανεβάζει απευθείας στο maintenance-photos';
  exception when insufficient_privilege then null;
  end;
end $probe$;
set role authenticated;
set session "probe.uid" = 'cdcdcdcd-0000-0000-0000-000000000001';
do $probe$
begin
  begin
    insert into storage.objects(bucket_id, name) values ('maintenance-photos', 'probeopenlink0000000000000000000/syndedemenos.jpg');
    raise exception 'ΕΚΘΕΣΗ: συνδεδεμένος λογαριασμός ανεβάζει απευθείας στο maintenance-photos';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: στο maintenance-photos γράφει μόνο η υπογεγραμμένη διεύθυνση του διακομιστή';
end $probe$;

reset role;
set session "probe.uid" = '';
do $probe$
declare own uuid := 'cdcdcdcd-0000-0000-0000-000000000001';
begin
  revoke select, insert on storage.objects from anon, authenticated;
  alter table storage.objects disable row level security;
  delete from public.portal_pin_attempts where token like '%probepinlink00000000000000000000'
                                            or token like '%probeopenlink0000000000000000000';
  delete from public.maintenance_requests where user_id = own;
  delete from public.portal_links where user_id = own;
  delete from public.rent_payments where user_id = own;
  delete from public.tenants where user_id = own;
  delete from public.user_properties where user_id = own;
  delete from auth.users where id = own;
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΜΙΣΗ ΣΥΝΕΔΡΙΑ ΔΕΝ ΔΙΑΒΑΖΕΙ ΤΙΠΟΤΑ ΑΠΟ ΤΗ ΒΑΣΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΤΟ ΣΦΑΛΜΑ (20261003120000). Ο χρήστης με δηλωμένη συσκευή TOTP και διακριτικό
-- «aal1» γύριζε στη σύνδεση μόνο όταν ζητούσε σελίδα. Το ίδιο διακριτικό
-- μιλούσε κατευθείαν στο PostgREST και διάβαζε ή έγραφε τα πάντα: καμία
-- πολιτική δεν κοίταζε το «aal». Εδώ ρωτιέται η ίδια η βάση, με τρεις
-- συνεδρίες του ίδιου σεναρίου:
--
--   · Μ με επαληθευμένη συσκευή και «aal1»: μηδέν γραμμές, καμία εγγραφή,
--     καμία RPC που αγγίζει δεδομένα, κανένα αρχείο·
--   · ο ίδιος Μ με «aal2»: όλα κανονικά·
--   · Ν με μόνο μισοτελειωμένη συσκευή και «aal1»: όλα κανονικά. Ο χρήστης
--     χωρίς 2FA δεν πρέπει να καταλάβει τίποτα.
--
-- Ο ΚΑΤΑΛΟΓΟΣ ΕΛΕΓΧΕΤΑΙ ΚΙ ΑΥΤΟΣ. Ένας νέος πίνακας με permissive πολιτική
-- χωρίς την restrictive, ή μια νέα SECURITY DEFINER χωρίς την πύλη, είναι η
-- ίδια τρύπα ξαναγεννημένη. Κοκκινίζει εδώ, με το όνομά της.
--
-- ΤΟ `auth.jwt()` ΔΙΑΒΑΖΕΙ ΤΙΣ ΑΞΙΩΣΕΙΣ ΟΠΩΣ ΣΤΟ SUPABASE. Η σκαλωσιά γύριζε
-- πάντα κενό αντικείμενο, δηλαδή καμία συνεδρία δεν θα έφτανε ποτέ «aal2» και
-- ο έλεγχος θα περνούσε για λάθος λόγο.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';
create or replace function auth.jwt() returns jsonb language sql stable as
$$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;

do $probe$
declare
  m uuid := 'f2f2f2f2-0000-4000-8000-0000000000a1';
  n uuid := 'f2f2f2f2-0000-4000-8000-0000000000b1';
begin
  insert into auth.users(id, email) values (m, 'mfa@probe.test'), (n, 'nomfa@probe.test')
    on conflict (id) do nothing;
  insert into public.user_properties(id, user_id, name) values
    ('f2f2f2f2-0000-4000-8000-0000000000a2', m, 'Του Μ'),
    ('f2f2f2f2-0000-4000-8000-0000000000b2', n, 'Του Ν');
  insert into public.activity_log(user_id, actor_id, action) values (m, m, 'probe'), (n, n, 'probe');
  -- Ο Μ πέρασε την εγγραφή της συσκευής. Ο Ν την άνοιξε και την εγκατέλειψε:
  -- ο μισοτελειωμένος παράγοντας δεν μετρά (lib/auth/mfa.ts, `hasVerifiedFactor`).
  insert into auth.mfa_factors(user_id, factor_type, status) values (m, 'totp', 'verified'), (n, 'totp', 'unverified');
  -- Ένα αρχείο του καθενός στον ιδιωτικό κάδο, για την ίδια ερώτηση στο storage.
  insert into storage.objects(bucket_id, name, owner) values
    ('property-files', m::text || '/mfa-probe.pdf', m),
    ('property-files', n::text || '/mfa-probe.pdf', n);
  alter table storage.objects enable row level security;
  grant select on storage.objects to authenticated;
  raise notice 'probe: δύο χρήστες, ο ένας με επαληθευμένη συσκευή';
end $probe$;

-- ── Ο Μ, ΜΕ ΤΟΝ ΚΩΔΙΚΟ ΜΟΝΟ ────────────────────────────────────────────────
set role authenticated;
set session "probe.uid" = 'f2f2f2f2-0000-4000-8000-0000000000a1';
set session "request.jwt.claims" = '{"aal":"aal1"}';

do $probe$
declare
  m uuid := 'f2f2f2f2-0000-4000-8000-0000000000a1';
  k int;
begin
  select count(*) into k from public.user_properties;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ 2FA: συνεδρία aal1 με συσκευή βλέπει % ακίνητα', k; end if;
  select count(*) into k from public.activity_log;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ 2FA: συνεδρία aal1 με συσκευή βλέπει % γραμμές ιστορικού', k; end if;

  update public.user_properties set name = 'Αλλαγμένο' where user_id = m;
  get diagnostics k = row_count;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ 2FA: συνεδρία aal1 ενημέρωσε % ακίνητα', k; end if;
  delete from public.user_properties where user_id = m;
  get diagnostics k = row_count;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ 2FA: συνεδρία aal1 έσβησε % ακίνητα', k; end if;

  begin
    insert into public.category_hints(user_id, vendor_key, category) values (m, 'mfa-probe', 'Λοιπά');
    raise exception 'ΔΙΑΡΡΟΗ 2FA: συνεδρία aal1 έγραψε γραμμή';
  exception when insufficient_privilege then null;
  end;

  -- Οι SECURITY DEFINER παρακάμπτουν την RLS: η πύλη ζει μέσα τους.
  begin
    perform public.export_my_data();
    raise exception 'ΔΙΑΡΡΟΗ 2FA: συνεδρία aal1 εξήγαγε τα δεδομένα του λογαριασμού';
  exception when insufficient_privilege then
    if sqlerrm <> 'mfa_required' then raise; end if;
  end;
  begin
    perform public.rotate_calendar_feed();
    raise exception 'ΔΙΑΡΡΟΗ 2FA: συνεδρία aal1 έβγαλε διεύθυνση ημερολογίου';
  exception when insufficient_privilege then
    if sqlerrm <> 'mfa_required' then raise; end if;
  end;
  select count(*) into k from public.my_activity(30);
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ 2FA: η my_activity έδωσε % γραμμές σε aal1', k; end if;

  select count(*) into k from storage.objects;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ 2FA: συνεδρία aal1 βλέπει % αρχεία', k; end if;

  raise notice 'probe: με κωδικό μόνο, ο χρήστης με συσκευή δεν διαβάζει, δεν γράφει, δεν εξάγει';
end $probe$;

-- ΤΟ ΑΓΝΩΣΤΟ ΚΛΕΙΝΕΙ. Διακριτικό χωρίς αξίωση «aal» δεν είναι «aal2».
set session "request.jwt.claims" = '{}';
do $probe$
declare k int;
begin
  select count(*) into k from public.user_properties;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ 2FA: διακριτικό χωρίς aal βλέπει % ακίνητα', k; end if;
  raise notice 'probe: διακριτικό χωρίς aal δεν περνά όποιον έχει συσκευή';
end $probe$;

-- ── Ο ΙΔΙΟΣ, ΜΕΤΑ ΤΟΝ ΕΞΑΨΗΦΙΟ ──────────────────────────────────────────────
set session "request.jwt.claims" = '{"aal":"aal2"}';
do $probe$
declare
  m uuid := 'f2f2f2f2-0000-4000-8000-0000000000a1';
  k int;
  dump jsonb;
begin
  select count(*) into k from public.user_properties;
  if k <> 1 then raise exception 'Ο έλεγχος θα ήταν κενός: σε aal2 ο Μ βλέπει % ακίνητα αντί για 1', k; end if;
  update public.user_properties set name = 'Του Μ' where user_id = m;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'Σε aal2 ο Μ δεν ενημέρωσε το ακίνητό του (% γραμμές)', k; end if;
  insert into public.category_hints(user_id, vendor_key, category) values (m, 'mfa-probe', 'Λοιπά');

  dump := public.export_my_data();
  if not (dump -> 'data') ? 'user_properties' then
    raise exception 'Σε aal2 η εξαγωγή δεν έφερε τα ακίνητα του Μ';
  end if;
  if public.rotate_calendar_feed() is null then raise exception 'Σε aal2 δεν βγήκε διεύθυνση ημερολογίου'; end if;
  select count(*) into k from public.my_activity(30);
  if k < 1 then raise exception 'Σε aal2 η my_activity δεν έδωσε το ιστορικό του Μ'; end if;
  select count(*) into k from storage.objects;
  if k <> 1 then raise exception 'Σε aal2 ο Μ βλέπει % αρχεία αντί για 1', k; end if;

  raise notice 'probe: μετά τον εξαψήφιο, ο ίδιος χρήστης δουλεύει κανονικά';
end $probe$;

-- ── Ο Ν, ΧΩΡΙΣ ΣΥΣΚΕΥΗ, ΜΕ ΤΟΝ ΚΩΔΙΚΟ ΜΟΝΟ ──────────────────────────────────
set session "probe.uid" = 'f2f2f2f2-0000-4000-8000-0000000000b1';
set session "request.jwt.claims" = '{"aal":"aal1"}';
do $probe$
declare
  n uuid := 'f2f2f2f2-0000-4000-8000-0000000000b1';
  k int;
  dump jsonb;
begin
  select count(*) into k from public.user_properties;
  if k <> 1 then raise exception 'Ο χρήστης χωρίς 2FA κόπηκε: βλέπει % ακίνητα αντί για 1', k; end if;
  update public.user_properties set name = 'Του Ν' where user_id = n;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'Ο χρήστης χωρίς 2FA δεν ενημέρωσε το ακίνητό του'; end if;
  insert into public.category_hints(user_id, vendor_key, category) values (n, 'mfa-probe', 'Λοιπά');
  dump := public.export_my_data();
  if not (dump -> 'data') ? 'user_properties' then raise exception 'Ο χρήστης χωρίς 2FA δεν εξήγαγε'; end if;
  if public.rotate_calendar_feed() is null then raise exception 'Ο χρήστης χωρίς 2FA δεν πήρε διεύθυνση ημερολογίου'; end if;
  select count(*) into k from storage.objects;
  if k <> 1 then raise exception 'Ο χρήστης χωρίς 2FA βλέπει % αρχεία αντί για 1', k; end if;
  raise notice 'probe: ο χρήστης χωρίς 2FA (με μισοτελειωμένη συσκευή) δεν καταλαβαίνει τίποτα';
end $probe$;

reset role;
set session "probe.uid" = '';
set session "request.jwt.claims" = '{"aal":"aal2"}';

-- ── Ο ΚΑΤΑΛΟΓΟΣ: ΚΑΘΕ ΠΟΡΤΑ ΠΡΟΣ ΔΕΔΟΜΕΝΑ ΕΧΕΙ ΤΗΝ ΠΥΛΗ ──────────────────────
-- Οι εξαιρέσεις γράφονται ΟΝΟΜΑΣΤΙΚΑ με τον λόγο τους. Γραμμή που περισσεύει
-- κοκκινίζει κι αυτή: ένας κατάλογος με φαντάσματα δεν τον διαβάζει κανείς.
create temporary table mfa_open_tables (name text primary key, why text);
insert into mfa_open_tables values
  ('bank_rates',      'Επιτόκια τραπεζών, δημόσια. Οι εγγραφές διαχειριστή ρωτούν το app_admins, που έχει την πύλη.'),
  ('energy_tariffs',  'Τιμολόγια ρεύματος, δημόσια. Γράφει μόνο ο ρόλος υπηρεσίας.'),
  ('loan_programs',   'Προγράμματα δανείων, δημόσια, μόνο ανάγνωση.'),
  ('market_rates',    'Δείκτες αγοράς, δημόσιοι, μόνο ανάγνωση.'),
  ('product_updates', 'Ανακοινώσεις προϊόντος, δημόσιες, μόνο ανάγνωση.');

create temporary table mfa_open_functions (name text primary key, why text);
insert into mfa_open_functions values
  ('delete_my_account', 'Έχει δική της πύλη 2FA από το 20260917120000.'),
  ('bump_ai_usage',     'Μετρητής: μόνο ανεβάζει το όριο του καλούντα, μετά τον έλεγχο της /api/anthropic.'),
  ('bump_scan_usage',   'Μετρητής σαρώσεων, ίδιος λόγος.'),
  ('refund_ai_usage',   'Επιστροφή μονάδας στον μετρητή της Νόας, μόνο του καλούντα.'),
  ('refund_scan_usage', 'Επιστροφή μονάδας στον μετρητή σαρώσεων, μόνο του καλούντα.'),
  ('bump_send_quota',   'Μετρητής αποστολών: τον καλούν διαδρομή και συναρτήσεις άκρου μετά τον δικό τους έλεγχο.'),
  ('my_plan_rank',      'Ένας ακέραιος, ο βαθμός πακέτου. Κανένα προσωπικό δεδομένο.'),
  ('get_accountant_data', 'Ανοίγει με το token του ιδιοκτήτη, όχι με πρόσωπο· τον καλεί κυρίως ο ανώνυμος. Το auth.uid() κρίνει μόνο αν ο καλών είναι ο ίδιος ο ιδιοκτήτης που προεπισκοπεί, ώστε να μη γραφτεί ως άνοιγμα λογιστή (20261211100000). Δεν δίνει τίποτα παραπάνω σε κανέναν.'),
  ('log_event',         'Μέτρηση προϊόντος: γράφει μία γραμμή στο όνομα του καλούντα, δεν διαβάζει τίποτα. Ετσι είναι στην παραγωγή (20261020170000).');

do $audit$
declare bad text;
begin
  select string_agg(c.relname, ', ' order by c.relname) into bad
    from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
   where ns.nspname = 'public' and c.relkind in ('r', 'p') and c.relrowsecurity
     and exists (select 1 from pg_policy p where p.polrelid = c.oid and p.polpermissive)
     and c.relname not in (select name from mfa_open_tables)
     and not exists (
       select 1 from pg_policies p
        where p.schemaname = 'public' and p.tablename = c.relname
          and p.permissive = 'RESTRICTIVE' and p.cmd = 'ALL'
          and 'authenticated' = any(p.roles)
          and p.qual like '%mfa_satisfied%' and p.with_check like '%mfa_satisfied%');
  if bad is not null then
    raise exception E'ΔΙΑΡΡΟΗ 2FA: πίνακες χωρίς την restrictive πολιτική του δεύτερου βήματος: %\n  Πρόσθεσε `create policy mfa_<πίνακας> ... as restrictive for all to authenticated`\n  με `(select private.mfa_satisfied())`, όπως στο 20261003120000.', bad;
  end if;

  if not exists (
    select 1 from pg_policies p
     where p.schemaname = 'storage' and p.tablename = 'objects'
       and p.permissive = 'RESTRICTIVE' and p.qual like '%mfa_satisfied%'
  ) then
    raise exception 'ΔΙΑΡΡΟΗ 2FA: το storage.objects έχασε την restrictive πολιτική του δεύτερου βήματος';
  end if;

  select string_agg(p.proname, ', ' order by p.proname) into bad
    from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public' and p.prosecdef
     and has_function_privilege('authenticated', p.oid, 'execute')
     and p.prosrc ~ 'auth\.uid\(\)'
     and p.prosrc !~ 'mfa_satisfied'
     and p.proname not in (select name from mfa_open_functions);
  if bad is not null then
    raise exception E'ΔΙΑΡΡΟΗ 2FA: SECURITY DEFINER χωρίς την πύλη του δεύτερου βήματος: %\n  Πρώτη εντολή μετά το begin: if not private.mfa_satisfied() then raise exception ''mfa_required'' using errcode = ''42501''; end if;', bad;
  end if;

  select string_agg(name, ', ') into bad from mfa_open_tables o
   where not exists (select 1 from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
                      where ns.nspname = 'public' and c.relname = o.name);
  if bad is not null then raise exception 'Ο κατάλογος mfa_open_tables κρατά πίνακες που δεν υπάρχουν: %', bad; end if;
  select string_agg(name, ', ') into bad from mfa_open_functions o
   where not exists (select 1 from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
                      where ns.nspname = 'public' and p.proname = o.name and p.prosrc !~ 'mfa_satisfied');
  if bad is not null then raise exception 'Ο κατάλογος mfa_open_functions κρατά συναρτήσεις που λείπουν ή έχουν ήδη την πύλη: %', bad; end if;

  raise notice 'probe: κάθε πίνακας με πολιτική και κάθε SECURITY DEFINER του χρήστη ρωτούν το δεύτερο βήμα';
end $audit$;

do $probe$
begin
  delete from storage.objects where name like 'f2f2f2f2-%/mfa-probe.pdf';
  revoke select on storage.objects from authenticated;
  alter table storage.objects disable row level security;
  delete from auth.mfa_factors where user_id in ('f2f2f2f2-0000-4000-8000-0000000000a1', 'f2f2f2f2-0000-4000-8000-0000000000b1');
  -- Οι δύο λογαριασμοί φεύγουν από τον ίδιο δρόμο με κάθε διαγραφή: το
  -- σενάριο του staging που ακολουθεί αρνείται βάση με πάνω από είκοσι χρήστες.
  perform public.erase_account('f2f2f2f2-0000-4000-8000-0000000000a1');
  perform public.erase_account('f2f2f2f2-0000-4000-8000-0000000000b1');
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΠΕΛΑΤΟΛΟΓΙΟ ΚΑΙ Η ΟΜΑΔΑ ΘΕΛΟΥΝ ΤΟ ΠΑΚΕΤΟ ΚΑΙ ΣΤΗ ΒΑΣΗ (20261003140000)
-- ─────────────────────────────────────────────────────────────────────────
-- ΤΟ ΣΦΑΛΜΑ. Το λουκέτο του «Πελατολογίου» και της ομάδας ζούσε μόνο στη
-- React: με το διακριτικό της συνεδρίας του, ο δωρεάν χρήστης έγραφε πελάτες
-- και προσκαλούσε μέλη κατευθείαν στο PostgREST. Εδώ ρωτιέται η ίδια η βάση,
-- με πέντε λογαριασμούς:
--
--   · δωρεάν, χωρίς δοκιμή: διαβάζει και σβήνει τα παλιά του, δεν γράφει
--     ούτε αλλάζει τίποτα, οι συναρτήσεις της ομάδας αρνούνται με plan_required·
--   · «Επαγγελματίας»: όλα κανονικά, πίνακες και συναρτήσεις·
--   · δοκιμή (νέος λογαριασμός): βαθμός 2, δεν γράφει, όπως δεν βλέπει και
--     την καρτέλα στην οθόνη·
--   · δωρεάν μήνες στο «Επαγγελματίας» (comp_plan): γράφει·
--   · συνεργάτης (referral_partners): γράφει.
--
-- Οι τρεις συναρτήσεις του ΜΕΛΟΥΣ μένουν ανοιχτές και για τον δωρεάν: το δικό
-- του πακέτο δεν κρίνει την ομάδα κάποιου άλλου.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';
set session "request.jwt.claims" = '{"aal":"aal2"}';

do $probe$
declare
  f uuid := 'f3f3f3f3-0000-4000-8000-0000000000f1';
  a uuid := 'f3f3f3f3-0000-4000-8000-0000000000a1';
  t uuid := 'f3f3f3f3-0000-4000-8000-0000000000d1';
  c uuid := 'f3f3f3f3-0000-4000-8000-0000000000c1';
  p uuid := 'f3f3f3f3-0000-4000-8000-0000000000e1';
begin
  insert into auth.users(id, email, created_at) values
    (f, 'plan-free@probe.test',    now() - interval '400 days'),
    (a, 'plan-agency@probe.test',  now() - interval '400 days'),
    (t, 'plan-trial@probe.test',   now()),
    (c, 'plan-comp@probe.test',    now() - interval '400 days'),
    (p, 'plan-partner@probe.test', now() - interval '400 days')
    on conflict (id) do nothing;
  insert into public.billing_profiles(user_id, plan, trial_used_at) values
    (f, 'free', now()), (a, 'agency', now()), (c, 'free', now()), (p, 'free', now())
    on conflict (user_id) do update set plan = excluded.plan, trial_used_at = excluded.trial_used_at;
  update public.billing_profiles
     set comp_plan = 'agency', comp_until = now() + interval '20 days'
   where user_id = c;
  insert into public.referral_partners(user_id) values (p) on conflict do nothing;
  -- Ο δωρεάν είχε πακέτο κάποτε: ένας πελάτης με μία διαμονή και ένα γραφείο.
  -- Αυτά είναι δικά του και μένουν δικά του.
  insert into public.clients(id, user_id, type, full_name)
    values ('f3f3f3f3-0000-4000-8000-00000000c0f1', f, 'client', 'Παλιός επισκέπτης');
  insert into public.client_stays(user_id, client_id, check_in, check_out, nights)
    values (f, 'f3f3f3f3-0000-4000-8000-00000000c0f1', date '2026-06-01', date '2026-06-04', 3);
  insert into public.organizations(id, owner_user_id, name)
    values ('f3f3f3f3-0000-4000-8000-00000000a0f1', f, 'Παλιό γραφείο');
  insert into public.organization_members(org_id, email, role, status, can_edit)
    values ('f3f3f3f3-0000-4000-8000-00000000a0f1', 'palios@probe.test', 'member', 'active', true);
  raise notice 'probe: πέντε λογαριασμοί, ένας με παλιό πελατολόγιο και γραφείο χωρίς πακέτο';
end $probe$;

-- ── Ο ΔΩΡΕΑΝ: ΔΙΑΒΑΖΕΙ ΚΑΙ ΣΒΗΝΕΙ, ΔΕΝ ΓΡΑΦΕΙ ──────────────────────────────
set role authenticated;
set session "probe.uid" = 'f3f3f3f3-0000-4000-8000-0000000000f1';

do $probe$
declare
  f uuid := 'f3f3f3f3-0000-4000-8000-0000000000f1';
  cid uuid := 'f3f3f3f3-0000-4000-8000-00000000c0f1';
  oid uuid := 'f3f3f3f3-0000-4000-8000-00000000a0f1';
  k int;
  v text;
begin
  if public.my_plan_rank() <> 0 then
    raise exception 'Ο έλεγχος θα ήταν κενός: ο δωρεάν έχει βαθμό % αντί για 0', public.my_plan_rank();
  end if;

  -- Διαβάζει ό,τι έχει.
  select count(*) into k from public.clients;
  if k <> 1 then raise exception 'Ο δωρεάν δεν βλέπει τον παλιό του πελάτη (% γραμμές)', k; end if;
  select count(*) into k from public.client_stays;
  if k <> 1 then raise exception 'Ο δωρεάν δεν βλέπει την παλιά του διαμονή (% γραμμές)', k; end if;
  select count(*) into k from public.organizations;
  if k <> 1 then raise exception 'Ο δωρεάν δεν βλέπει το παλιό του γραφείο (% γραμμές)', k; end if;

  -- Δεν γράφει νέο.
  begin
    insert into public.clients(user_id, type, full_name) values (f, 'client', 'Νέος επισκέπτης');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν έγραψε πελάτη';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.client_notes(user_id, client_id, body) values (f, cid, 'σχόλιο');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν έγραψε σχόλιο πελάτη';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.client_documents(user_id, client_id, name, file_path)
      values (f, cid, 'id.pdf', f::text || '/clients/' || cid::text || '/id.pdf');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν έγραψε έγγραφο πελάτη';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.client_stays(user_id, client_id, check_in, check_out, nights)
      values (f, cid, date '2026-07-01', date '2026-07-03', 2);
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν έγραψε διαμονή';
  exception when insufficient_privilege then null;
  end;
  -- Ο ανώνυμος επισκέπτης του καναλιού και οι διαμονές του μπαίνουν σε κάθε πακέτο (20261230236000)·
  -- με στοιχείο προσώπου, όχι.
  begin
    insert into public.clients(user_id, type, full_name, phone) values (f, 'client', 'Κρατήσεις Airbnb', '6900000000');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν έγραψε στοιχεία προσώπου κάτω από το όνομα του καναλιού';
  exception when insufficient_privilege then null;
  end;
  declare ch uuid; st uuid;
  begin
    insert into public.clients(user_id, type, full_name) values (f, 'client', 'Κρατήσεις Airbnb') returning id into ch;
    insert into public.client_stays(user_id, client_id, check_in, check_out, nights) values (f, ch, date '2026-07-01', date '2026-07-03', 2) returning id into st;
    update public.client_stays set nights = 2 where id = st;
    get diagnostics k = row_count;
    if k <> 1 then raise exception 'Η διαμονή της πλατφόρμας δεν ενημερώνεται στον δωρεάν'; end if;
    delete from public.client_stays where id = st;
    delete from public.clients where id = ch;
  end;
  begin
    insert into public.organizations(owner_user_id, name) values (f, 'Δεύτερο γραφείο');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν έστησε οργανισμό';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.organization_members(org_id, email, role, status) values (oid, 'melos@probe.test', 'member', 'invited');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν πρόσθεσε μέλος απευθείας';
  exception when insufficient_privilege then null;
  end;

  -- Δεν αλλάζει το παλιό: η ενημέρωση δεν βρίσκει γραμμή.
  update public.clients set full_name = 'Αλλαγμένο' where id = cid;
  get diagnostics k = row_count;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν ενημέρωσε % πελάτες', k; end if;
  select full_name into v from public.clients where id = cid;
  if v <> 'Παλιός επισκέπτης' then raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: το όνομα του πελάτη άλλαξε σε «%»', v; end if;
  update public.client_stays set nights = 9 where client_id = cid;
  get diagnostics k = row_count;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν ενημέρωσε % διαμονές', k; end if;
  update public.organizations set name = 'Αλλαγμένο' where id = oid;
  get diagnostics k = row_count;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν μετονόμασε % οργανισμούς', k; end if;

  -- Οι συναρτήσεις της ομάδας που γράφουν για τον ιδιοκτήτη αρνούνται με όνομα.
  -- Ο υπάρχων οργανισμός επιστρέφεται χωρίς πακέτο: από αυτόν φορτώνει η
  -- οθόνη της ομάδας, που πρέπει να μπορεί να βγάλει μέλη.
  if (public.ensure_organization()).id is distinct from oid then
    raise exception 'Η ensure_organization δεν επέστρεψε στον δωρεάν τον οργανισμό που ήδη έχει';
  end if;
  begin
    perform public.invite_org_member('melos@probe.test');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: η invite_org_member δούλεψε για τον δωρεάν';
  exception when insufficient_privilege then
    if sqlerrm <> 'plan_required' then raise; end if;
  end;
  begin
    perform public.rename_organization('Νέο όνομα');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: η rename_organization δούλεψε για τον δωρεάν';
  exception when insufficient_privilege then
    if sqlerrm <> 'plan_required' then raise; end if;
  end;
  begin
    perform public.set_member_edit('melos@probe.test', true);
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: η set_member_edit δούλεψε για τον δωρεάν';
  exception when insufficient_privilege then
    if sqlerrm <> 'plan_required' then raise; end if;
  end;
  begin
    perform public.clear_org_upgrade_request();
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: η clear_org_upgrade_request δούλεψε για τον δωρεάν';
  exception when insufficient_privilege then
    if sqlerrm <> 'plan_required' then raise; end if;
  end;
  select count(*) into k from public.organization_members where org_id = oid and email <> 'palios@probe.test';
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: % μέλη γράφτηκαν στο γραφείο του δωρεάν', k; end if;

  -- Η ΑΦΑΙΡΕΣΗ ΠΡΟΣΒΑΣΗΣ ΔΕΝ ΘΕΛΕΙ ΠΑΚΕΤΟ. Ο πρώην συνεργάτης του παλιού
  -- γραφείου χάνει πρώτα το δικαίωμα επεξεργασίας και μετά τη θέση του, χωρίς
  -- συνδρομή: αλλιώς θα έβλεπε τα ακίνητα όποιου σταμάτησε να πληρώνει.
  perform public.set_member_edit('palios@probe.test', false);
  select count(*) into k from public.organization_members where org_id = oid and email = 'palios@probe.test' and can_edit;
  if k <> 0 then raise exception 'Ο δωρεάν δεν μπόρεσε να αφαιρέσει δικαίωμα επεξεργασίας από μέλος του'; end if;
  perform public.revoke_org_member('palios@probe.test');
  select count(*) into k from public.organization_members where org_id = oid and email = 'palios@probe.test';
  if k <> 0 then raise exception 'Ο δωρεάν δεν μπόρεσε να βγάλει μέλος από την ομάδα του (% γραμμές)', k; end if;

  -- Οι συναρτήσεις του ΜΕΛΟΥΣ δεν ρωτούν πακέτο.
  perform public.accept_org_invites_for_me();
  perform public.request_member_edit();
  perform public.request_org_upgrade();

  -- Σβήνει ό,τι θέλει: πρώτα τη διαμονή, μετά τον πελάτη, μετά το γραφείο.
  delete from public.client_stays where client_id = cid;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'Ο δωρεάν δεν μπόρεσε να σβήσει τη διαμονή του (% γραμμές)', k; end if;
  delete from public.clients where id = cid;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'Ο δωρεάν δεν μπόρεσε να σβήσει τον πελάτη του (% γραμμές)', k; end if;
  delete from public.organizations where id = oid;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'Ο δωρεάν δεν μπόρεσε να σβήσει το γραφείο του (% γραμμές)', k; end if;

  raise notice 'probe: ο δωρεάν διαβάζει και σβήνει το πελατολόγιό του, δεν γράφει ούτε αλλάζει τίποτα';
end $probe$;

-- ── Ο «ΕΠΑΓΓΕΛΜΑΤΙΑΣ»: ΟΛΑ ΚΑΝΟΝΙΚΑ ────────────────────────────────────────
set session "probe.uid" = 'f3f3f3f3-0000-4000-8000-0000000000a1';

do $probe$
declare
  a uuid := 'f3f3f3f3-0000-4000-8000-0000000000a1';
  cid uuid;
  org public.organizations;
  k int;
  v text;
begin
  if public.my_plan_rank() <> 3 then
    raise exception 'Ο έλεγχος θα ήταν κενός: ο «Επαγγελματίας» έχει βαθμό % αντί για 3', public.my_plan_rank();
  end if;

  insert into public.clients(user_id, type, full_name) values (a, 'client', 'Επισκέπτης Α') returning id into cid;
  update public.clients set full_name = 'Επισκέπτης Α2' where id = cid;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'Ο «Επαγγελματίας» δεν ενημέρωσε τον πελάτη του (% γραμμές)', k; end if;
  insert into public.client_notes(user_id, client_id, body) values (a, cid, 'σχόλιο');
  insert into public.client_documents(user_id, client_id, name, file_path)
    values (a, cid, 'id.pdf', a::text || '/clients/' || cid::text || '/id.pdf');
  insert into public.client_stays(user_id, client_id, check_in, check_out, nights)
    values (a, cid, date '2026-07-01', date '2026-07-03', 2);
  update public.client_stays set nights = 3 where client_id = cid;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'Ο «Επαγγελματίας» δεν ενημέρωσε τη διαμονή του (% γραμμές)', k; end if;

  org := public.ensure_organization();
  if org.id is null then raise exception 'Η ensure_organization δεν έδωσε οργανισμό στον «Επαγγελματία»'; end if;
  perform public.rename_organization('Γραφείο Α');
  select name into v from public.organizations where id = org.id;
  if v <> 'Γραφείο Α' then raise exception 'Η rename_organization δεν έγραψε το όνομα («%»)', v; end if;
  perform public.invite_org_member('melos@probe.test');
  perform public.set_member_edit('melos@probe.test', true);
  select count(*) into k from public.organization_members where org_id = org.id and email = 'melos@probe.test' and can_edit;
  if k <> 1 then raise exception 'Το μέλος του «Επαγγελματία» δεν πήρε δικαίωμα επεξεργασίας'; end if;
  -- Το εύρος ακινήτων το αλλάζει απευθείας η οθόνη (OrgTeam, setMemberScope).
  update public.organization_members set can_view_financials = false where org_id = org.id and email = 'melos@probe.test';
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'Ο «Επαγγελματίας» δεν άλλαξε τα δικαιώματα του μέλους του (% γραμμές)', k; end if;
  perform public.revoke_org_member('melos@probe.test');
  perform public.clear_org_upgrade_request();

  raise notice 'probe: ο «Επαγγελματίας» γράφει πελατολόγιο και διαχειρίζεται ομάδα κανονικά';
end $probe$;

-- ── Η ΔΟΚΙΜΗ ΔΙΝΕΙ «ΙΔΙΟΚΤΗΤΗΣ+»: ΟΥΤΕ ΣΤΗΝ ΟΘΟΝΗ ΟΥΤΕ ΕΔΩ ─────────────────
set session "probe.uid" = 'f3f3f3f3-0000-4000-8000-0000000000d1';

do $probe$
declare t uuid := 'f3f3f3f3-0000-4000-8000-0000000000d1';
begin
  if public.my_plan_rank() <> 2 then
    raise exception 'Ο έλεγχος θα ήταν κενός: η δοκιμή έχει βαθμό % αντί για 2', public.my_plan_rank();
  end if;
  begin
    insert into public.clients(user_id, type, full_name) values (t, 'client', 'Επισκέπτης δοκιμής');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: η δοκιμή έγραψε πελάτη ενώ η οθόνη της κρύβει την καρτέλα';
  exception when insufficient_privilege then null;
  end;
  -- Χωρίς οργανισμό και χωρίς το πακέτο: νέος οργανισμός δεν φτιάχνεται.
  begin
    perform public.ensure_organization();
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: η ensure_organization έφτιαξε οργανισμό για τη δοκιμή';
  exception when insufficient_privilege then
    if sqlerrm <> 'plan_required' then raise; end if;
  end;
  raise notice 'probe: η δοκιμή μένει στο «Ιδιοκτήτης+» και δεν γράφει πελατολόγιο, όπως και στην οθόνη';
end $probe$;

-- ── ΔΩΡΕΑΝ ΜΗΝΕΣ ΚΑΙ ΣΥΝΕΡΓΑΤΗΣ: ΑΝΕΒΑΖΟΥΝ ΤΟΝ ΒΑΘΜΟ ΚΑΙ ΓΡΑΦΟΥΝ ──────────
set session "probe.uid" = 'f3f3f3f3-0000-4000-8000-0000000000c1';

do $probe$
declare c uuid := 'f3f3f3f3-0000-4000-8000-0000000000c1';
begin
  if public.my_plan_rank() <> 3 then
    raise exception 'Οι δωρεάν μήνες στο «Επαγγελματίας» δίνουν βαθμό % αντί για 3', public.my_plan_rank();
  end if;
  insert into public.clients(user_id, type, full_name) values (c, 'client', 'Επισκέπτης με δωρεάν μήνες');
  raise notice 'probe: οι δωρεάν μήνες στο «Επαγγελματίας» ανοίγουν το πελατολόγιο';
end $probe$;

set session "probe.uid" = 'f3f3f3f3-0000-4000-8000-0000000000e1';

do $probe$
declare p uuid := 'f3f3f3f3-0000-4000-8000-0000000000e1';
begin
  if public.my_plan_rank() < 3 then
    raise exception 'Ο συνεργάτης έχει βαθμό % αντί για τουλάχιστον 3', public.my_plan_rank();
  end if;
  insert into public.clients(user_id, type, full_name) values (p, 'client', 'Επισκέπτης συνεργάτη');
  raise notice 'probe: ο συνεργάτης γράφει πελατολόγιο';
end $probe$;

reset role;
set session "probe.uid" = '';

-- ── Ο ΚΑΤΑΛΟΓΟΣ: ΚΑΘΕ ΠΙΝΑΚΑΣ ΤΟΥ ΠΕΛΑΤΟΛΟΓΙΟΥ ΚΑΙ ΤΗΣ ΟΜΑΔΑΣ ΕΧΕΙ ΤΙΣ ΔΥΟ ──
-- Ονομαστικά, ώστε ένας πίνακας που θα χάσει την πολιτική σε επόμενη
-- μετανάστευση να κοκκινίσει με το όνομά του.
do $audit$
declare bad text;
begin
  select string_agg(t, ', ' order by t) into bad
    from unnest(array['clients', 'client_notes', 'client_documents', 'client_stays',
                      'organizations', 'organization_members']) as u(t)
   where not exists (
       select 1 from pg_policies p
        where p.schemaname = 'public' and p.tablename = u.t
          and p.policyname = 'plan_ins_' || u.t and p.permissive = 'RESTRICTIVE' and p.cmd = 'INSERT'
          and 'authenticated' = any(p.roles) and p.with_check like '%my_plan_rank%')
      or not exists (
       select 1 from pg_policies p
        where p.schemaname = 'public' and p.tablename = u.t
          and p.policyname = 'plan_upd_' || u.t and p.permissive = 'RESTRICTIVE' and p.cmd = 'UPDATE'
          and 'authenticated' = any(p.roles)
          and p.qual like '%my_plan_rank%' and p.with_check like '%my_plan_rank%');
  if bad is not null then
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: πίνακες του πελατολογίου ή της ομάδας χωρίς τις πολιτικές plan_ins_/plan_upd_: %', bad;
  end if;
  raise notice 'probe: έξι πίνακες του πελατολογίου και της ομάδας ρωτούν το πακέτο σε εισαγωγή και ενημέρωση';
end $audit$;

do $probe$
begin
  -- Οι πέντε λογαριασμοί φεύγουν από τον ίδιο δρόμο με κάθε διαγραφή: το
  -- σενάριο του staging που ακολουθεί αρνείται βάση με πάνω από είκοσι χρήστες.
  perform public.erase_account('f3f3f3f3-0000-4000-8000-0000000000f1');
  perform public.erase_account('f3f3f3f3-0000-4000-8000-0000000000a1');
  perform public.erase_account('f3f3f3f3-0000-4000-8000-0000000000d1');
  perform public.erase_account('f3f3f3f3-0000-4000-8000-0000000000c1');
  perform public.erase_account('f3f3f3f3-0000-4000-8000-0000000000e1');
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- ΟΙ ΚΙΝΗΣΕΙΣ ΤΡΑΠΕΖΑΣ ΑΝΟΙΓΟΥΝ ΑΠΟ ΤΟ «ΙΔΙΟΚΤΗΤΗΣ+» (20261124193000)
-- ─────────────────────────────────────────────────────────────────────────
-- Απόφαση ιδιοκτήτη 24/11/2026. Η οθόνη δείχνει την εισαγωγή CSV από τον
-- βαθμό 2 και η βάση πρέπει να δέχεται την εγγραφή από τον ίδιο βαθμό· αλλιώς
-- τα ενοίκια σημειώνονται πληρωμένα και η κίνηση γυρίζει 42501. Πέντε
-- λογαριασμοί, ρωτημένη η ίδια η βάση:
--
--   · δωρεάν (0) και «με Νόα» (1): δεν γράφουν κίνηση· ο δωρεάν διαβάζει και
--     σβήνει ό,τι είχε·
--   · «Ιδιοκτήτης+» (2): γράφει και σβήνει (η αναίρεση της εισαγωγής)·
--   · δοκιμή (νέος λογαριασμός, βαθμός 2): γράφει, όπως βλέπει και το κουμπί·
--   · «Επαγγελματίας» (3): γράφει, όπως πριν. Η αλλαγή μόνο ανοίγει.
--
-- Και οι επώνυμες αναφορές ΔΕΝ κατεβαίνουν μαζί: ο «Ιδιοκτήτης+» δεν γράφει
-- report_branding.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';
set session "request.jwt.claims" = '{"aal":"aal2"}';

do $probe$
declare
  f uuid := 'f4f4f4f4-0000-4000-8000-0000000000f1';
  s uuid := 'f4f4f4f4-0000-4000-8000-0000000000b1';
  o uuid := 'f4f4f4f4-0000-4000-8000-0000000000c1';
  t uuid := 'f4f4f4f4-0000-4000-8000-0000000000d1';
  a uuid := 'f4f4f4f4-0000-4000-8000-0000000000a1';
begin
  insert into auth.users(id, email, created_at) values
    (f, 'bank-free@probe.test',   now() - interval '400 days'),
    (s, 'bank-solo@probe.test',   now() - interval '400 days'),
    (o, 'bank-owner@probe.test',  now() - interval '400 days'),
    (t, 'bank-trial@probe.test',  now()),
    (a, 'bank-agency@probe.test', now() - interval '400 days')
    on conflict (id) do nothing;
  insert into public.billing_profiles(user_id, plan, trial_used_at) values
    (f, 'free', now()), (s, 'solo', now()), (o, 'owner', now()), (a, 'agency', now())
    on conflict (user_id) do update set plan = excluded.plan, trial_used_at = excluded.trial_used_at;
  -- Ο δωρεάν είχε πακέτο κάποτε: μία κίνηση που εισήχθη τότε μένει δική του.
  insert into public.bank_transactions(user_id, txn_date, description, amount, dedup_hash)
    values (f, date '2026-06-05', 'ΚΑΤΑΘΕΣΗ ΕΝΟΙΚΙΟΥ', 450, 'probe-bank-free-old');
  raise notice 'probe: πέντε λογαριασμοί για τις κινήσεις τράπεζας, ένας με παλιά κίνηση χωρίς πακέτο';
end $probe$;

set role authenticated;

-- ── ΒΑΘΜΟΣ 0 ΚΑΙ 1: ΔΙΑΒΑΖΟΥΝ ΚΑΙ ΣΒΗΝΟΥΝ, ΔΕΝ ΓΡΑΦΟΥΝ ─────────────────────
set session "probe.uid" = 'f4f4f4f4-0000-4000-8000-0000000000f1';
do $probe$
declare f uuid := 'f4f4f4f4-0000-4000-8000-0000000000f1'; k int;
begin
  if public.my_plan_rank() <> 0 then
    raise exception 'Ο έλεγχος θα ήταν κενός: ο δωρεάν έχει βαθμό % αντί για 0', public.my_plan_rank();
  end if;
  select count(*) into k from public.bank_transactions;
  if k <> 1 then raise exception 'Ο δωρεάν δεν βλέπει την παλιά του κίνηση (% γραμμές)', k; end if;
  begin
    insert into public.bank_transactions(user_id, txn_date, description, amount, dedup_hash)
      values (f, date '2026-11-05', 'ΚΑΤΑΘΕΣΗ ΕΝΟΙΚΙΟΥ', 450, 'probe-bank-free-new');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν έγραψε κίνηση τράπεζας';
  exception when insufficient_privilege then null;
  end;
  update public.bank_transactions set description = 'ΑΛΛΑΓΗ' where user_id = f;
  get diagnostics k = row_count;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο δωρεάν ενημέρωσε % κινήσεις', k; end if;
  delete from public.bank_transactions where user_id = f;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'Ο δωρεάν δεν μπόρεσε να σβήσει την κίνησή του (% γραμμές)', k; end if;
  raise notice 'probe: ο δωρεάν διαβάζει και σβήνει τις κινήσεις του, δεν γράφει νέες';
end $probe$;

set session "probe.uid" = 'f4f4f4f4-0000-4000-8000-0000000000b1';
do $probe$
declare s uuid := 'f4f4f4f4-0000-4000-8000-0000000000b1';
begin
  if public.my_plan_rank() <> 1 then
    raise exception 'Ο έλεγχος θα ήταν κενός: το «με Νόα» έχει βαθμό % αντί για 1', public.my_plan_rank();
  end if;
  begin
    insert into public.bank_transactions(user_id, txn_date, description, amount, dedup_hash)
      values (s, date '2026-11-05', 'ΚΑΤΑΘΕΣΗ ΕΝΟΙΚΙΟΥ', 450, 'probe-bank-solo');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: το «με Νόα» έγραψε κίνηση τράπεζας';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: το «με Νόα» δεν γράφει κινήσεις τράπεζας';
end $probe$;

-- ── ΒΑΘΜΟΣ 2: Ο «ΙΔΙΟΚΤΗΤΗΣ+» ΚΑΙ Η ΔΟΚΙΜΗ ΓΡΑΦΟΥΝ ──────────────────────────
set session "probe.uid" = 'f4f4f4f4-0000-4000-8000-0000000000c1';
do $probe$
declare o uuid := 'f4f4f4f4-0000-4000-8000-0000000000c1'; k int;
begin
  if public.my_plan_rank() <> 2 then
    raise exception 'Ο έλεγχος θα ήταν κενός: ο «Ιδιοκτήτης+» έχει βαθμό % αντί για 2', public.my_plan_rank();
  end if;
  insert into public.bank_transactions(user_id, txn_date, description, amount, dedup_hash)
    values (o, date '2026-11-04', 'ΚΑΤΑΘΕΣΗ ΕΝΟΙΚΙΟΥ ΝΟΕ', 450, 'probe-bank-owner');
  -- Η αναίρεση της εισαγωγής σβήνει ό,τι μόλις γράφτηκε.
  delete from public.bank_transactions where user_id = o and dedup_hash = 'probe-bank-owner';
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'Ο «Ιδιοκτήτης+» δεν αναίρεσε την εισαγωγή του (% γραμμές)', k; end if;
  -- Το σκαλί του επαγγελματία μένει κλειστό: επώνυμες αναφορές όχι.
  begin
    insert into public.report_branding(user_id, company_name) values (o, 'Επωνυμία');
    raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο «Ιδιοκτήτης+» έγραψε επωνυμία αναφορών';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: ο «Ιδιοκτήτης+» γράφει κινήσεις τράπεζας, όχι επωνυμία αναφορών';
end $probe$;

set session "probe.uid" = 'f4f4f4f4-0000-4000-8000-0000000000d1';
do $probe$
declare t uuid := 'f4f4f4f4-0000-4000-8000-0000000000d1';
begin
  if public.my_plan_rank() <> 2 then
    raise exception 'Ο έλεγχος θα ήταν κενός: η δοκιμή έχει βαθμό % αντί για 2', public.my_plan_rank();
  end if;
  insert into public.bank_transactions(user_id, txn_date, description, amount, dedup_hash)
    values (t, date '2026-11-04', 'ΚΑΤΑΘΕΣΗ ΕΝΟΙΚΙΟΥ', 450, 'probe-bank-trial');
  raise notice 'probe: η δοκιμή γράφει κινήσεις τράπεζας, όπως βλέπει και το κουμπί';
end $probe$;

-- ── ΒΑΘΜΟΣ 3: ΟΠΩΣ ΠΡΙΝ ────────────────────────────────────────────────────
set session "probe.uid" = 'f4f4f4f4-0000-4000-8000-0000000000a1';
do $probe$
declare a uuid := 'f4f4f4f4-0000-4000-8000-0000000000a1';
begin
  if public.my_plan_rank() <> 3 then
    raise exception 'Ο έλεγχος θα ήταν κενός: ο «Επαγγελματίας» έχει βαθμό % αντί για 3', public.my_plan_rank();
  end if;
  insert into public.bank_transactions(user_id, txn_date, description, amount, dedup_hash)
    values (a, date '2026-11-04', 'ΚΑΤΑΘΕΣΗ ΕΝΟΙΚΙΟΥ', 450, 'probe-bank-agency');
  raise notice 'probe: ο «Επαγγελματίας» γράφει κινήσεις τράπεζας όπως πριν';
end $probe$;

reset role;
set session "probe.uid" = '';

do $audit$
declare bad text;
begin
  -- Η πολιτική εισαγωγής ρωτά τον βαθμό του «Ιδιοκτήτης+», με το όνομά του.
  select string_agg(p.policyname || ':' || p.cmd, ', ') into bad
    from pg_policies p
   where p.schemaname = 'public' and p.tablename = 'bank_transactions'
     and p.policyname in ('plan_ins_bank_transactions', 'plan_upd_bank_transactions')
     and (p.permissive <> 'RESTRICTIVE'
          or coalesce(p.with_check, '') not like '%plan_rank(''owner''%'
          or (p.cmd = 'UPDATE' and coalesce(p.qual, '') not like '%plan_rank(''owner''%'));
  if bad is not null then
    raise exception 'Οι πολιτικές πακέτου του bank_transactions δεν ζητούν «Ιδιοκτήτης+»: %', bad;
  end if;
  perform public.erase_account('f4f4f4f4-0000-4000-8000-0000000000f1');
  perform public.erase_account('f4f4f4f4-0000-4000-8000-0000000000b1');
  perform public.erase_account('f4f4f4f4-0000-4000-8000-0000000000c1');
  perform public.erase_account('f4f4f4f4-0000-4000-8000-0000000000d1');
  perform public.erase_account('f4f4f4f4-0000-4000-8000-0000000000a1');
  raise notice 'probe: οι κινήσεις τράπεζας ανοίγουν από «Ιδιοκτήτης+» και οι πέντε λογαριασμοί έφυγαν';
end $audit$;

-- ═══════════════════════════════════════════════════════════════════════════
--  ΤΟ ΜΗΤΡΩΟ ΤΩΝ ΕΓΓΡΑΦΩΝ: ΓΡΑΦΕΙ ΜΟΝΟ Η `issue_document`, ΤΙΠΟΤΑ ΔΕΝ ΑΛΛΑΖΕΙ
-- ─────────────────────────────────────────────────────────────────────────
--  Μέχρι την 20261007100000 ο χρήστης έγραφε στο `issued_documents` από τον
--  περιηγητή ό,τι τύπο, αριθμό και ημερομηνία ήθελε, το άλλαζε μετά την
--  εκτύπωση και η /verify έδειχνε ως εκδότη την ΤΡΕΧΟΥΣΑ επωνυμία του.
--
--  Η κορυφή του αρχείου δίνει insert/update/delete σε κάθε πίνακα, ώστε να
--  κόβει η RLS και όχι η έλλειψη GRANT. Εδώ αυτό είναι σκόπιμο: η μετανάστευση
--  ανακαλεί τα δικαιώματα, αλλά η άρνηση πρέπει να κρατά ΚΑΙ χωρίς την
--  ανάκληση. Τρία στρώματα, το καθένα δοκιμασμένο μόνο του: χωρίς πολιτική
--  εγγραφής, trigger που αρνείται κάθε UPDATE, ανακληθέντα δικαιώματα.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';
set session "request.jwt.claims" = '{"aal":"aal2"}';

do $probe$
declare
  r uuid := 'f4f4f4f4-0000-4000-8000-0000000000a1';
  s uuid := 'f4f4f4f4-0000-4000-8000-0000000000b1';
begin
  insert into auth.users(id, email) values (r, 'register@probe.test'), (s, 'register-mfa@probe.test');
  insert into public.report_branding(user_id, enabled, company_name) values (r, true, 'Γραφείο Ρ');
  -- Ο Σ έχει επαληθευμένη συσκευή: σε aal1 δεν εκδίδει τίποτα.
  insert into auth.mfa_factors(user_id, factor_type, status) values (s, 'totp', 'verified');
  -- Μια γραμμή όπως οι οκτώ της παραγωγής: checksum του περιηγητή (djb2).
  insert into public.issued_documents(id, user_id, doc_type, subject, period, issued_at, summary, checksum, issuer)
    values ('PO-260901-LEGACYAA', r, 'Βεβαίωση ενοικίου', 'Παλιό', 'Έτος 2025', '2026-09-01T10:00:00Z', '{}', '0ABCDEF', 'Γραφείο Ρ');

  -- Ούτε ο ιδιοκτήτης της βάσης δεν αλλάζει εκδοθέν έγγραφο.
  begin
    update public.issued_documents set subject = 'Άλλο' where id = 'PO-260901-LEGACYAA';
    raise exception 'ΜΗΤΡΩΟ: ο ρόλος postgres άλλαξε εκδοθέν έγγραφο';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: ούτε ο ιδιοκτήτης της βάσης αλλάζει εκδοθέν έγγραφο';
end $probe$;

set role authenticated;
set session "probe.uid" = 'f4f4f4f4-0000-4000-8000-0000000000a1';
set session "request.jwt.claims" = '{"aal":"aal1"}';

do $probe$
declare
  r uuid := 'f4f4f4f4-0000-4000-8000-0000000000a1';
  k int;
  res json;
  v record;
begin
  -- 1. Ο ΠΕΡΙΗΓΗΤΗΣ ΔΕΝ ΓΡΑΦΕΙ ΣΤΟ ΜΗΤΡΩΟ, ΑΚΟΜΗ ΚΑΙ ΜΕ GRANT.
  begin
    insert into public.issued_documents(id, user_id, doc_type, issuer)
      values ('PO-240101-FORGEDAA', r, 'Βεβαίωση ενοικίου', 'Τράπεζα');
    raise exception 'ΜΗΤΡΩΟ: ο χρήστης έγραψε απευθείας στο μητρώο';
  exception when insufficient_privilege then null;
  end;
  update public.issued_documents set subject = 'Άλλο' where user_id = r;
  get diagnostics k = row_count;
  if k <> 0 then raise exception 'ΜΗΤΡΩΟ: ο χρήστης άλλαξε % εκδοθέντα έγγραφα', k; end if;
  delete from public.issued_documents where user_id = r;
  get diagnostics k = row_count;
  if k <> 0 then raise exception 'ΜΗΤΡΩΟ: ο χρήστης έσβησε % εκδοθέντα έγγραφα', k; end if;
  select count(*) into k from public.issued_documents;
  if k <> 1 then raise exception 'ΜΗΤΡΩΟ: ο χρήστης βλέπει % δικά του έγγραφα αντί για 1', k; end if;

  -- 2. Η ΠΟΡΤΑ: αριθμός, ώρα, εκδότης και αποτύπωμα από τον διακομιστή.
  res := public.issue_document('Βεβαίωση ενοικίου', 'Αλεξάνδρας 12', 'Έτος 2026', '{"total": 7200, "months": 12}');
  if (res->>'id') !~ '^PO-[0-9]{6}-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{8}$' then
    raise exception 'ΜΗΤΡΩΟ: αριθμός εκτός μορφής: %', res->>'id';
  end if;
  if (res->>'checksum') !~ '^[0-9a-f]{64}$' then
    raise exception 'ΜΗΤΡΩΟ: το αποτύπωμα δεν είναι sha256: %', res->>'checksum';
  end if;
  select * into v from public.verify_issued_document(res->>'id');
  if v.issuer <> 'Γραφείο Ρ' or v.checksum <> res->>'checksum' or not v.intact then
    raise exception 'ΜΗΤΡΩΟ: η επαλήθευση δεν βρήκε την έκδοση όπως γράφτηκε (%, %, %)', v.issuer, v.checksum, v.intact;
  end if;
  perform set_config('probe.issued', res->>'id', false);

  -- 3. Ο ΚΛΕΙΣΤΟΣ ΚΑΤΑΛΟΓΟΣ ΚΑΙ ΤΑ ΟΡΙΑ.
  begin
    perform public.issue_document('Πιστοποιητικό τράπεζας', '', '', '{}');
    raise exception 'ΜΗΤΡΩΟ: δέχτηκε τύπο εκτός καταλόγου';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.issue_document('Βεβαίωση ενοικίου', repeat('α', 201), '', '{}');
    raise exception 'ΜΗΤΡΩΟ: δέχτηκε αντικείμενο 201 χαρακτήρων';
  exception when string_data_right_truncation then null;
  end;
  begin
    perform public.issue_document('Βεβαίωση ενοικίου', '', '', '[1, 2]');
    raise exception 'ΜΗΤΡΩΟ: δέχτηκε σύνοψη που δεν είναι αντικείμενο';
  exception when invalid_parameter_value then null;
  end;

  -- 4. Η ΠΑΛΙΑ ΓΡΑΜΜΗ ΔΕΝ ΒΕΒΑΙΩΝΕΤΑΙ ΑΘΙΚΤΗ: μπορούσε να αλλάξει μέχρι σήμερα.
  select * into v from public.verify_issued_document('PO-260901-LEGACYAA');
  if v.intact then raise exception 'ΜΗΤΡΩΟ: γραμμή με checksum περιηγητή βεβαιώνεται άθικτη'; end if;

  raise notice 'probe: το μητρώο γράφεται μόνο από την issue_document, με αριθμό, ώρα και αποτύπωμα του διακομιστή';
end $probe$;

-- 5. Η ΑΛΛΑΓΗ ΕΠΩΝΥΜΙΑΣ ΔΕΝ ΞΑΝΑΓΡΑΦΕΙ ΤΗΝ ΙΣΤΟΡΙΑ.
reset role;
update public.report_branding set company_name = 'Τράπεζα Πειραιώς'
 where user_id = 'f4f4f4f4-0000-4000-8000-0000000000a1';

-- 6. Ο ανώνυμος επαληθεύει, δεν εκδίδει.
set role anon;
set session "probe.uid" = '';
set session "request.jwt.claims" = '{"aal":"aal2"}';
do $probe$
declare v record;
begin
  select * into v from public.verify_issued_document(current_setting('probe.issued'));
  if v.issuer <> 'Γραφείο Ρ' or not v.intact then
    raise exception 'ΜΗΤΡΩΟ: η επωνυμία της σήμερα ξανάγραψε τον εκδότη (% / %)', v.issuer, v.intact;
  end if;
  -- Και η παλιά μορφή, που μένει για τη σελίδα της προηγούμενης έκδοσης.
  select * into v from public.verify_document(current_setting('probe.issued'));
  if v.issuer <> 'Γραφείο Ρ' then
    raise exception 'ΜΗΤΡΩΟ: η verify_document δείχνει την επωνυμία της σήμερα (%)', v.issuer;
  end if;
  begin
    perform public.issue_document('Βεβαίωση ενοικίου', '', '', '{}');
    raise exception 'ΜΗΤΡΩΟ: ο ανώνυμος εξέδωσε έγγραφο';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: ο εκδότης μένει όπως ήταν στην έκδοση· ο ανώνυμος μόνο επαληθεύει';
end $probe$;

-- 7. Με συσκευή και κωδικό μόνο, δεν εκδίδεται τίποτα. Ούτε φαίνεται το ξένο.
set role authenticated;
set session "probe.uid" = 'f4f4f4f4-0000-4000-8000-0000000000b1';
set session "request.jwt.claims" = '{"aal":"aal1"}';
do $probe$
declare k int;
begin
  begin
    perform public.issue_document('Βεβαίωση ενοικίου', '', '', '{}');
    raise exception 'ΔΙΑΡΡΟΗ 2FA: συνεδρία aal1 εξέδωσε έγγραφο';
  exception when insufficient_privilege then
    if sqlerrm <> 'mfa_required' then raise; end if;
  end;
  perform set_config('request.jwt.claims', '{"aal":"aal2"}', false);
  select count(*) into k from public.issued_documents;
  if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Σ βλέπει % έγγραφα του Ρ', k; end if;
  raise notice 'probe: χωρίς δεύτερο βήμα καμία έκδοση· κανείς δεν βλέπει το μητρώο άλλου';
end $probe$;

reset role;
set session "probe.uid" = '';
set session "request.jwt.claims" = '{"aal":"aal2"}';
do $probe$
begin
  perform public.erase_account('f4f4f4f4-0000-4000-8000-0000000000a1');
  perform public.erase_account('f4f4f4f4-0000-4000-8000-0000000000b1');
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΜΑΖΙΚΗ ΠΡΟΣΚΛΗΣΗ ΤΟΥ ΛΟΓΙΣΤΗ (20261021090000)
-- ─────────────────────────────────────────────────────────────────────────
-- Ο λογιστής στέλνει λίστα· κάθε γραμμή παίρνει κατάσταση, τα διπλά και τα
-- άκυρα δεν στέλνονται και τίποτα του πελάτη δεν φαίνεται πριν πει «ναι» ο
-- ίδιος. Ο ξένος δεν βλέπει ούτε απαντά σε πρόσκληση που δεν είναι δική του.
-- Και η διεύθυνση του προσκεκλημένου σβήνει μαζί με τον λογαριασμό του.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';
set session "request.jwt.claims" = '{"aal":"aal2"}';
do $probe$
begin
  insert into auth.users(id, email, email_confirmed_at) values
    ('1a1a1a1a-0000-4000-8000-0000000000ac', 'inv-acc@probe.test', now()),
    ('1a1a1a1a-0000-4000-8000-0000000000c1', 'inv-cli@probe.test', now()),
    ('1a1a1a1a-0000-4000-8000-0000000000ff', 'inv-str@probe.test', now()),
    ('1a1a1a1a-0000-4000-8000-0000000000e1', 'inv-dec@probe.test', now()),
    ('1a1a1a1a-0000-4000-8000-0000000000a2', 'inv-unconf@probe.test', null);
  -- Ο λογιστής πληρώνει «Επαγγελματίας» (20261021120000). Ο ανεπιβεβαίωτος επίσης·
  -- ο ξένος δεν έχει ούτε πακέτο ούτε δοκιμή (τη δοκιμή την έχει ήδη χρησιμοποιήσει).
  insert into public.billing_profiles (user_id, plan, trial_used_at, owner_name) values
    ('1a1a1a1a-0000-4000-8000-0000000000ac', 'agency', now(), 'Ο λογιστής σου'),
    ('1a1a1a1a-0000-4000-8000-0000000000a2', 'agency', now(), null),
    ('1a1a1a1a-0000-4000-8000-0000000000ff', 'free', now(), null)
  on conflict (user_id) do update set plan = excluded.plan, trial_used_at = excluded.trial_used_at, owner_name = excluded.owner_name;
end $probe$;

-- ── Μόνο ο επαγγελματίας στέλνει, με επιβεβαιωμένη διεύθυνση (εύρημα A) ────
-- Πριν, ΟΠΟΙΟΣ έφτιαχνε λογαριασμό έστελνε 50 μηνύματα τη μέρα από το δικό μας
-- domain, με «Ο λογιστής σου ζητά πρόσβαση» και ελεύθερο όνομα αποστολέα.
set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000ff';
do $probe$
begin
  begin
    perform public.accountant_invite_clients(array['inv-cli@probe.test']);
    raise exception 'ΔΙΑΡΡΟΗ: λογαριασμός χωρίς πακέτο επαγγελματία έστειλε πρόσκληση λογιστή';
  exception when insufficient_privilege then
    if sqlerrm <> 'plan_required' then raise; end if;
  end;
  raise notice 'probe: ο λογαριασμός χωρίς πακέτο και χωρίς δοκιμή δεν στέλνει προσκλήσεις λογιστή';
end $probe$;

set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000a2';
do $probe$
begin
  begin
    perform public.accountant_invite_clients(array['inv-cli@probe.test']);
    raise exception 'ΔΙΑΡΡΟΗ: αποστολέας με ανεπιβεβαίωτη διεύθυνση έστειλε πρόσκληση';
  exception when insufficient_privilege then
    if sqlerrm <> 'email_unverified' then raise; end if;
  end;
  raise notice 'probe: ο αποστολέας χωρίς επιβεβαιωμένη διεύθυνση δεν στέλνει';
end $probe$;

reset role;
do $probe$
declare n int;
begin
  select count(*) into n from public.email_outbox where copy_id = 'accountant_invite';
  if n <> 0 then raise exception 'Οι αρνημένες προσκλήσεις έγραψαν % μηνύματα στην ουρά', n; end if;
end $probe$;

-- ── Η πρόσκληση v2 (20261217120000): γράφει μία φορά, πιστώνει μία φορά ────
-- Ο συστήνων b0 έχει τρεις φίλους που ενεργοποιήθηκαν. Οι Όροι 2026-12-21:
-- μήνας μόνο για φίλο που πληρώνει, μετά τις 17 ημέρες, έως 12 μήνες μέσα σε
-- 365 ημέρες. Η ενεργοποίηση μόνη της δεν δίνει τίποτα. Το
-- `profile_type` το αλλάζει ο ίδιος ο χρήστης και δεν αλλάζει τη βαθμίδα.
reset role;
set session "probe.uid" = '';
do $probe$
begin
  insert into auth.users(id, email, email_confirmed_at) values
    ('1a1a1a1a-0000-4000-8000-0000000000b0', 'inv-ref@probe.test', now()),
    ('1a1a1a1a-0000-4000-8000-0000000000b1', 'inv-f1@probe.test', now()),
    ('1a1a1a1a-0000-4000-8000-0000000000b2', 'inv-f2@probe.test', now()),
    ('1a1a1a1a-0000-4000-8000-0000000000b3', 'inv-f3@probe.test', now()),
    ('1a1a1a1a-0000-4000-8000-0000000000b4', 'inv-f4@probe.test', now()),
    ('1a1a1a1a-0000-4000-8000-0000000000b5', 'inv-f5@probe.test', now());
  insert into public.billing_profiles (user_id, plan, trial_used_at, profile_type, phone) values
    ('1a1a1a1a-0000-4000-8000-0000000000b0', 'free', now(), 'individual', '+30 697 1112223'),
    ('1a1a1a1a-0000-4000-8000-0000000000b1', 'free', now(), 'individual', null),
    ('1a1a1a1a-0000-4000-8000-0000000000b2', 'free', now(), 'individual', null),
    ('1a1a1a1a-0000-4000-8000-0000000000b3', 'free', now(), 'individual', null),
    ('1a1a1a1a-0000-4000-8000-0000000000b4', 'free', now(), 'individual', '6971112223'),
    ('1a1a1a1a-0000-4000-8000-0000000000b5', 'free', null, 'individual', null)
  on conflict (user_id) do update set plan = excluded.plan, trial_used_at = excluded.trial_used_at,
    profile_type = excluded.profile_type, phone = excluded.phone;
  insert into public.referral_codes (user_id, code) values ('1a1a1a1a-0000-4000-8000-0000000000b0', 'PROBEREF');
  insert into public.referrals (code, referred_user_id, referrer_user_id, activated_at) values
    ('PROBEREF', '1a1a1a1a-0000-4000-8000-0000000000b1', '1a1a1a1a-0000-4000-8000-0000000000b0', now() - interval '3 hours'),
    ('PROBEREF', '1a1a1a1a-0000-4000-8000-0000000000b2', '1a1a1a1a-0000-4000-8000-0000000000b0', now() - interval '2 hours'),
    ('PROBEREF', '1a1a1a1a-0000-4000-8000-0000000000b3', '1a1a1a1a-0000-4000-8000-0000000000b0', now() - interval '1 hour'),
    -- Αυτο-σύσταση: ίδιο πλήρες τηλέφωνο, γραμμένο μετά την εγγραφή.
    ('PROBEREF', '1a1a1a1a-0000-4000-8000-0000000000b4', '1a1a1a1a-0000-4000-8000-0000000000b0', now()),
    ('PROBEREF', '1a1a1a1a-0000-4000-8000-0000000000b5', '1a1a1a1a-0000-4000-8000-0000000000b0', null);
  -- Η παλιά γραφή: θέσεις μετρημένες όλη τη ζωή.
  update public.billing_profiles set bonus_properties = 7, bonus_properties_until = now() + interval '20 days'
   where user_id = '1a1a1a1a-0000-4000-8000-0000000000b0';
end $probe$;

set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000b0';
do $probe$
declare res json; cp text; cu timestamptz; cu2 timestamptz; bp int; n int; t text;
begin
  -- Ο χρήστης δεν γράφει δωρεάν μήνες στον εαυτό του (lock_billing_plan).
  update public.billing_profiles set comp_plan = 'agency', comp_until = now() + interval '1 year'
   where user_id = '1a1a1a1a-0000-4000-8000-0000000000b0';
  select comp_plan into cp from public.billing_profiles where user_id = '1a1a1a1a-0000-4000-8000-0000000000b0';
  if cp is not null then raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: ο χρήστης έγραψε comp_plan = % απευθείας', cp; end if;

  update public.billing_profiles set profile_type = 'professional'
   where user_id = '1a1a1a1a-0000-4000-8000-0000000000b0';
  -- Ο στόχος όγκου του μήνα δεν διεκδικείται πια: δίνεται μόνος του.
  res := public.claim_referral_bonus('PROBEREF', 'indiv_volume');
  if res->>'reason' is distinct from 'bad_kind' then raise exception 'Ο στόχος indiv_volume δέχεται ακόμη διεκδίκηση: %', res; end if;

  -- Η ενεργοποίηση δεν δίνει πια τίποτα (21/12/2026): ούτε θέση ούτε μήνα τριάδας.
  perform public.sync_comp_from_referrals();
  select count(*) into n from public.referral_rewards where user_id = auth.uid();
  if n <> 0 then raise exception 'Η ενεργοποίηση έδωσε % ανταμοιβές: η ανταμοιβή κρέμεται μόνο από φίλο που πληρώνει', n; end if;
  select comp_plan, comp_until, bonus_properties into cp, cu, bp from public.billing_profiles where user_id = auth.uid();
  if cp is not null then raise exception 'ΔΙΑΡΡΟΗ ΠΑΚΕΤΟΥ: χωρίς ανταμοιβή, comp_plan = %', cp; end if;
  if bp is distinct from 0 then raise exception 'Οι θέσεις που ισχύουν είναι %, όχι 0: μετρούσαν όλη τη ζωή', bp; end if;
  begin
    perform public.accountant_invite_clients(array['inv-cli@probe.test']);
    raise exception 'ΔΙΑΡΡΟΗ: «Επαγγελματίας» στις Ρυθμίσεις και τρεις φίλοι άνοιξαν την πρόσκληση λογιστή';
  exception when insufficient_privilege then
    if sqlerrm <> 'plan_required' then raise; end if;
  end;

  -- Δεύτερη εκτέλεση: τίποτα δεν δίνεται δεύτερη φορά.
  perform public.sync_comp_from_referrals();
  select comp_until into cu2 from public.billing_profiles where user_id = auth.uid();
  select count(*) into n from public.referral_rewards where user_id = auth.uid();
  if cu2 is distinct from cu or n <> 0 then raise exception 'Η δεύτερη εκτέλεση έδωσε ξανά: comp_until % → %, % γραμμές', cu, cu2, n; end if;

  -- Ο φίλος b5 δεν έχει αγοράσει ποτέ: ο συστήνων δεν δικαιούται έκπτωση φίλου.
  if public.my_friend_discount() then raise exception 'Έκπτωση φίλου σε όποιον δεν ήρθε με σύνδεσμο'; end if;
  raise notice 'probe: πρόσκληση v2, η ενεργοποίηση μόνη της δεν δίνει ανταμοιβή';
end $probe$;

-- Ο φίλος που ήρθε με σύνδεσμο και δεν αγόρασε ποτέ δικαιούται έκπτωση· η αυτο-σύσταση όχι.
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000b5';
do $probe$ begin
  if not public.my_friend_discount() then raise exception 'Ο φίλος b5 δεν πήρε την έκπτωση της πρώτης πληρωμής'; end if;
  -- Ένας κωδικός ως τη λήξη του: ο δεύτερος δεν φυλάγεται, ο πρώτος ξαναδίνεται.
  if not public.keep_friend_discount_code('PWF-0123456789ABCDEF', now() + interval '1 day') then raise exception 'Ο κωδικός του φίλου δεν φυλάχτηκε'; end if;
  if public.keep_friend_discount_code('PWF-FEDCBA9876543210', now() + interval '1 day') then raise exception 'Δεύτερος κωδικός φίλου όσο ισχύει ο πρώτος'; end if;
  if public.my_friend_discount_code() is distinct from 'PWF-0123456789ABCDEF' then raise exception 'Ο κωδικός του φίλου δεν ξαναδίνεται: %', public.my_friend_discount_code(); end if;
  if public.keep_friend_discount_code('οτιδήποτε', now() + interval '1 day') then raise exception 'Φυλάχτηκε κωδικός άλλης μορφής'; end if;
  -- Το probe δίνει επίτηδες SELECT σε όλους τους πίνακες· η RLS χωρίς πολιτική κρατά.
  if exists (select 1 from public.referral_friend_codes) then raise exception 'ΔΙΑΡΡΟΗ: ο χρήστης διαβάζει το referral_friend_codes'; end if;
end $probe$;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000b4';
do $probe$ begin
  if public.my_friend_discount() then raise exception 'ΔΙΑΡΡΟΗ: έκπτωση φίλου σε αυτο-σύσταση με το ίδιο τηλέφωνο'; end if;
  if public.keep_friend_discount_code('PWF-0123456789ABCDEF', now() + interval '1 day') then raise exception 'ΔΙΑΡΡΟΗ: κωδικός φίλου σε αυτο-σύσταση'; end if;
end $probe$;

-- Φίλος που πληρώνει: ο μήνας περιμένει τις 17 ημέρες και χάνεται με επιστροφή.
reset role;
do $probe$
begin
  update public.billing_profiles
     set plan = 'owner', subscription_status = 'active', mor_customer_id = 'cus_probe1', mor_subscription_id = 'sub_probe1'
   where user_id in ('1a1a1a1a-0000-4000-8000-0000000000b1', '1a1a1a1a-0000-4000-8000-0000000000b2', '1a1a1a1a-0000-4000-8000-0000000000b4');
end $probe$;
set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000b0';
do $probe$
declare n int; seen timestamptz;
begin
  perform public.sync_comp_from_referrals();
  select count(*) into n from public.referral_rewards where user_id = auth.uid() and reason = 'per_referral_paid';
  if n <> 0 then raise exception 'Μήνας για φίλο που πληρώνει πριν από τις 17 ημέρες: % γραμμές', n; end if;
end $probe$;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000b1';
do $probe$ begin
  if public.my_friend_discount() then raise exception 'Δεύτερη έκπτωση φίλου σε όποιον έχει ήδη συνδρομή'; end if;
end $probe$;
reset role;
do $probe$
declare n int;
begin
  select count(*) into n from public.referrals where referrer_user_id = '1a1a1a1a-0000-4000-8000-0000000000b0' and paid_seen_at is not null;
  if n <> 3 then raise exception 'Το ρολόι του φίλου που πληρώνει ξεκίνησε για % φίλους, όχι 3', n; end if;
  update public.referrals set paid_seen_at = now() - interval '18 days'
   where referrer_user_id = '1a1a1a1a-0000-4000-8000-0000000000b0' and paid_seen_at is not null;
  -- Ο b2 πήρε τα χρήματά του πίσω.
  update public.billing_profiles set mor_revoked_at = now(), mor_revoked_reason = 'refund'
   where user_id = '1a1a1a1a-0000-4000-8000-0000000000b2';
end $probe$;
set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000b0';
do $probe$
declare n int; t text;
begin
  perform public.sync_comp_from_referrals();
  select count(*), max(tier) into n, t from public.referral_rewards
   where user_id = auth.uid() and reason = 'per_referral_paid' and status = 'granted';
  if n <> 1 then raise exception 'Μήνες για φίλους που πληρώνουν: % αντί για 1 (η επιστροφή και η αυτο-σύσταση με ίδιο τηλέφωνο δεν δίνουν μήνα)', n; end if;
  if t is distinct from 'owner' then raise exception 'Ο συστήνων χωρίς συνδρομή πήρε μήνα «%», όχι «owner»', t; end if;
  raise notice 'probe: μήνας για φίλο που πληρώνει μετά τις 17 ημέρες, όχι μετά από επιστροφή';
end $probe$;
reset role;
do $probe$ begin
  if exists (select 1 from public.referrals where referred_user_id = '1a1a1a1a-0000-4000-8000-0000000000b2' and paid_seen_at is not null) then
    raise exception 'Το ρολόι του φίλου με επιστροφή δεν μηδενίστηκε';
  end if;
end $probe$;

-- Μικτές βαθμίδες: ο μήνας «Επαγγελματίας» δεν χάνεται δίπλα σε «Ιδιοκτήτης+».
reset role;
do $probe$
begin
  insert into public.referral_rewards (user_id, kind, months, tier, reason, status)
    values ('1a1a1a1a-0000-4000-8000-0000000000b0', 'months', 1, 'agency', 'pro_paid', 'pending');
end $probe$;
set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000b0';
do $probe$
declare cp text;
begin
  perform public.sync_comp_from_referrals();
  select comp_plan into cp from public.billing_profiles where user_id = '1a1a1a1a-0000-4000-8000-0000000000b0';
  if cp is distinct from 'agency' then raise exception 'Ο κερδισμένος μήνας «Επαγγελματίας» χάθηκε δίπλα σε «Ιδιοκτήτης+»: comp_plan = %', cp; end if;
  raise notice 'probe: με μικτές ανταμοιβές μετρά η υψηλότερη βαθμίδα';
end $probe$;

-- Ταβάνι ανά 365 ημέρες: ο 13ος μήνας περιμένει και πιστώνεται όταν χωρέσει.
reset role;
do $probe$
begin
  -- Χωρίς διαγραφή: το ledger είναι η αλήθεια και η επόμενη εκτέλεση θα ξανάγραφε
  -- ό,τι σβηστεί. Ένας παλιός μήνας «12» μέσα στις 365 ημέρες γεμίζει το ταβάνι.
  insert into public.referral_rewards (user_id, kind, months, tier, reason, status, granted_at, created_at)
    values ('1a1a1a1a-0000-4000-8000-0000000000b0', 'months', 12, 'owner', 'per_referral_pro', 'granted', now() - interval '10 days', now() - interval '10 days');
  insert into public.referral_rewards (user_id, kind, months, tier, reason, status)
    values ('1a1a1a1a-0000-4000-8000-0000000000b0', 'months', 1, 'agency', 'pro_paid', 'pending');
  update public.billing_profiles set comp_until = now() + interval '10 days'
   where user_id = '1a1a1a1a-0000-4000-8000-0000000000b0';
end $probe$;
set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000b0';
do $probe$
declare st text;
begin
  perform public.sync_comp_from_referrals();
  select status into st from public.referral_rewards where user_id = auth.uid() and reason = 'pro_paid' order by created_at desc, id limit 1;
  if st is distinct from 'pending' then raise exception 'Πάνω από 12 μήνες σε 365 ημέρες: ο μήνας πιστώθηκε (%)', st; end if;
end $probe$;
reset role;
do $probe$ begin
  update public.referral_rewards set granted_at = now() - interval '400 days'
   where user_id = '1a1a1a1a-0000-4000-8000-0000000000b0' and kind = 'months' and status = 'granted';
end $probe$;
set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000b0';
do $probe$
declare st text; cu timestamptz;
begin
  perform public.sync_comp_from_referrals();
  select status into st from public.referral_rewards where user_id = auth.uid() and reason = 'pro_paid' order by created_at desc, id limit 1;
  if st is distinct from 'granted' then raise exception 'Ο μήνας που περίμενε δεν πιστώθηκε όταν χώρεσε (%)', st; end if;
  -- Ενεργό δώρο επεκτείνεται από το τέλος του, όχι από σήμερα.
  select comp_until into cu from public.billing_profiles where user_id = auth.uid();
  if cu is null or cu < now() + interval '10 days' + interval '1 month' - interval '1 minute'
     or cu > now() + interval '10 days' + interval '1 month' + interval '1 minute' then
    raise exception 'Ενεργό comp: comp_until = %, αναμενόταν τέλος + 1 μήνας', cu;
  end if;
  raise notice 'probe: ταβάνι ανά 365 ημέρες, ο μήνας περιμένει και δεν χάνεται';
end $probe$;

-- Η πίστωση όλων δεν ανοίγει στον πελάτη.
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000b0';
do $probe$ begin
  begin
    perform public.referral_settle_all();
    raise exception 'ΔΙΑΡΡΟΗ: ο χρήστης κάλεσε την referral_settle_all';
  exception when insufficient_privilege then null;
  end;
end $probe$;

-- ── Ο λογιστής στέλνει ─────────────────────────────────────────────────────
set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000ac';
do $probe$
declare res json; st text;
begin
  res := public.accountant_invite_clients(array['Inv-Cli@probe.test', ' inv-cli@probe.test ', 'nobody@probe.test', 'όχι διεύθυνση@', 'inv-acc@probe.test']);
  select string_agg(x->>'status', ',' order by ord) into st from json_array_elements(res) with ordinality as t(x, ord);
  if st <> 'sent,duplicate,sent,invalid,self' then raise exception 'Οι καταστάσεις της πρόσκλησης: %', st; end if;
  if json_array_length(public.accountant_clients_overview(2026)) <> 0 then
    raise exception 'ΔΙΑΡΡΟΗ: ο λογιστής βλέπει πελάτη πριν την αποδοχή';
  end if;
  res := public.accountant_invite_clients(array['inv-cli@probe.test']);
  if res->0->>'status' <> 'already_invited' then raise exception 'Η ίδια πρόσκληση ξαναστάλθηκε: %', res; end if;
  begin
    insert into public.accountant_invites(accountant_id, email) values ('1a1a1a1a-0000-4000-8000-0000000000ac', 'x@probe.test');
    raise exception 'ΔΙΑΡΡΟΗ: πρόσκληση γράφτηκε χωρίς το όριο της συνάρτησης';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: η λίστα του λογιστή παίρνει κατάσταση ανά γραμμή και τίποτα δεν φαίνεται πριν την αποδοχή';
end $probe$;

reset role;
do $probe$
declare n int;
begin
  select count(*) into n from public.email_outbox where copy_id = 'accountant_invite' and category = 'transactional';
  if n <> 2 then raise exception 'Στην ουρά μπήκαν % προσκλήσεις αντί για 2', n; end if;
  if exists (select 1 from public.email_outbox where copy_id = 'accountant_invite'
              and params->>'accountantEmail' is distinct from 'inv-acc@probe.test') then
    raise exception 'Η πρόσκληση δεν κουβαλά την επιβεβαιωμένη διεύθυνση του αποστολέα';
  end if;
end $probe$;

-- ── Το «όχι» και οι 7 ημέρες δεν σβήνονται από τον λογιστή (εύρημα B) ──────
set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000ac';
do $probe$
declare res json; k int; wid uuid;
begin
  res := public.accountant_invite_clients(array['inv-dec@probe.test', 'w@probe.test']);
  if res->0->>'status' <> 'sent' or res->1->>'status' <> 'sent' then raise exception 'Αποστολή για απόσυρση: %', res; end if;

  -- Καμία διαγραφή ή ενημέρωση απευθείας: ούτε της «sent». Το σενάριο δίνει
  -- σκόπιμα GRANT σε όλα (όπως τα προεπιλεγμένα της παραγωγής), οπότε εδώ
  -- κόβει η RLS: καμία πολιτική διαγραφής ή ενημέρωσης, μηδέν γραμμές.
  begin
    delete from public.accountant_invites where email = 'w@probe.test';
    get diagnostics k = row_count;
    if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο λογιστής σβήνει πρόσκληση απευθείας'; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    update public.accountant_invites set sent_at = now() - interval '30 days' where email = 'w@probe.test';
    get diagnostics k = row_count;
    if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο λογιστής αλλάζει πρόσκληση απευθείας'; end if;
  exception when insufficient_privilege then null;
  end;

  -- Η απόσυρση σημαδεύει, δεν σβήνει· οι 7 ημέρες μένουν.
  select id into wid from public.accountant_invites where email = 'w@probe.test';
  res := public.accountant_invite_withdraw(wid);
  if (res->>'ok')::boolean is not true then raise exception 'Η απόσυρση απέτυχε: %', res; end if;
  if (select status from public.accountant_invites where id = wid) <> 'withdrawn' then raise exception 'Η απόσυρση δεν γράφει «withdrawn»'; end if;
  res := public.accountant_invite_withdraw(wid);
  if (res->>'ok')::boolean then raise exception 'Δεύτερη απόσυρση της ίδιας: %', res; end if;
  res := public.accountant_invite_clients(array['w@probe.test']);
  if res->0->>'status' <> 'already_invited' then raise exception 'ΔΙΑΡΡΟΗ: η απόσυρση μηδένισε τις 7 ημέρες: %', res; end if;
  raise notice 'probe: η απόσυρση περνά από τη συνάρτηση και κρατά τις 7 ημέρες';
end $probe$;

reset role;
do $probe$
begin
  if exists (select 1 from public.email_outbox where copy_id = 'accountant_invite' and to_email = 'w@probe.test' and status = 'pending') then
    raise exception 'Το μήνυμα της πρόσκλησης που αποσύρθηκε μένει στην ουρά';
  end if;
  if not exists (select 1 from public.email_outbox where copy_id = 'accountant_invite' and to_email = 'w@probe.test' and status = 'skipped' and last_error = 'withdrawn') then
    raise exception 'Η απόσυρση δεν ακύρωσε το μήνυμα στην ουρά';
  end if;
end $probe$;

set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000e1';
do $probe$
declare inv json; res json;
begin
  inv := public.my_accountant_invites();
  if json_array_length(inv) <> 1 then raise exception 'Ο προσκεκλημένος βλέπει % προσκλήσεις αντί για 1', json_array_length(inv); end if;
  if inv->0->>'email' <> 'inv-acc@probe.test' then raise exception 'Ο αποστολέας δεν φαίνεται με τη διεύθυνσή του: %', inv; end if;
  res := public.accountant_invite_answer((inv->0->>'id')::uuid, false);
  if res->>'status' <> 'declined' then raise exception 'Η άρνηση απέτυχε: %', res; end if;
end $probe$;

set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000ac';
do $probe$
declare res json; did uuid; k int;
begin
  select id into did from public.accountant_invites where email = 'inv-dec@probe.test';
  res := public.accountant_invite_withdraw(did);
  if (res->>'ok')::boolean then raise exception 'ΔΙΑΡΡΟΗ: ο λογιστής απέσυρε το «όχι» του πελάτη: %', res; end if;
  begin
    delete from public.accountant_invites where id = did;
    get diagnostics k = row_count;
    if k <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο λογιστής σβήνει το «όχι» του πελάτη'; end if;
  exception when insufficient_privilege then null;
  end;
  res := public.accountant_invite_clients(array['inv-dec@probe.test']);
  if res->0->>'status' <> 'declined' then raise exception 'ΔΙΑΡΡΟΗ: ο πελάτης που είπε «όχι» ξαναπροσκλήθηκε: %', res; end if;
  raise notice 'probe: το «όχι» του πελάτη δεν σβήνεται και δεν παρακάμπτεται';
end $probe$;

-- ── Εναντίωση χωρίς λογαριασμό, μέσω υποστήριξης (2ος έλεγχος) ─────────────
reset role;
set session "probe.uid" = '';
do $probe$
declare res json;
begin
  -- Η διεύθυνση έχει ήδη περάσει από την ουρά (σταλμένο και εκκρεμές μήνυμα) και
  -- από τις προσκλήσεις (ένα «όχι»): μετά την εναντίωση δεν μένει πουθενά.
  insert into public.email_outbox (copy_id, to_email, params, category, dedup_key, status, sent_at) values
    ('accountant_invite', 'Opt@probe.test', '{}'::jsonb, 'transactional', 'probe-opt-sent', 'sent', now()),
    ('accountant_invite', 'opt@probe.test', '{}'::jsonb, 'transactional', 'probe-opt-pending', 'pending', null);
  insert into public.accountant_invites (accountant_id, email, status) values
    ('1a1a1a1a-0000-4000-8000-0000000000ac', 'opt@probe.test', 'declined');
  perform set_config('probe.units', coalesce((select units from public.send_quota
     where user_id = '1a1a1a1a-0000-4000-8000-0000000000ac' and kind = 'accountant_invite'), 0)::text, false);
  res := public.accountant_invite_optout(' Opt@Probe.test ');
  if (res->>'ok')::boolean is not true then raise exception 'Η εναντίωση δεν καταχωρήθηκε: %', res; end if;
  if exists (select 1 from public.accountant_invite_optouts where address_sha256 like '%@%') then
    raise exception 'Η εναντίωση κρατά τη διεύθυνση αντί για αποτύπωμα';
  end if;
  if exists (select 1 from public.email_outbox where copy_id = 'accountant_invite' and lower(btrim(to_email)) = 'opt@probe.test') then
    raise exception 'Μετά την εναντίωση η διεύθυνση μένει στην ουρά των email (και σταλμένα)';
  end if;
  if exists (select 1 from public.accountant_invites where email = 'opt@probe.test') then
    raise exception 'Μετά την εναντίωση η διεύθυνση μένει στις προσκλήσεις';
  end if;
end $probe$;
set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000ac';
do $probe$
declare res json; n int;
begin
  res := public.accountant_invite_clients(array['opt@probe.test']);
  if res->0->>'status' <> 'declined' then raise exception 'ΔΙΑΡΡΟΗ: πρόσκληση σε διεύθυνση που αντιτάχθηκε: %', res; end if;
  begin
    -- Το σενάριο δίνει GRANT σε όλα· κόβει η RLS (καμία πολιτική ανάγνωσης).
    select count(*) into n from public.accountant_invite_optouts;
    if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο λογιστής διαβάζει τις εναντιώσεις (% γραμμές)', n; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.accountant_invite_optout('x@probe.test');
    raise exception 'ΔΙΑΡΡΟΗ: ο χρήστης καταχωρεί εναντιώσεις για άλλους';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: η εναντίωση μέσω υποστήριξης σταματά κάθε αποστολέα';
end $probe$;
reset role;
do $probe$
begin
  if exists (select 1 from public.accountant_invites where email = 'opt@probe.test') then
    raise exception 'Η διεύθυνση που αντιτάχθηκε γράφτηκε στις προσκλήσεις';
  end if;
  -- Η απάντηση «declined» για εναντίωση ΜΕΤΡΑ στο όριο όπως μια αποστολή.
  if (select units from public.send_quota where user_id = '1a1a1a1a-0000-4000-8000-0000000000ac' and kind = 'accountant_invite')
     is distinct from current_setting('probe.units')::int + 1 then
    raise exception 'Η δοκιμή διεύθυνσης που αντιτάχθηκε δεν μέτρησε στο όριο (πριν %, τώρα %)', current_setting('probe.units'),
      (select units from public.send_quota where user_id = '1a1a1a1a-0000-4000-8000-0000000000ac' and kind = 'accountant_invite');
  end if;
  if exists (select 1 from public.email_outbox where copy_id = 'accountant_invite' and to_email = 'opt@probe.test') then
    raise exception 'Μήνυμα μπήκε στην ουρά για διεύθυνση που αντιτάχθηκε';
  end if;
end $probe$;

-- ── Η διεύθυνση του αγνώστου δεν μένει για πάντα (εύρημα C) ───────────────
reset role;
set session "probe.uid" = '';
do $probe$
declare n int;
begin
  update public.accountant_invites set sent_at = now() - interval '91 days'
   where email in ('nobody@probe.test', 'w@probe.test', 'inv-dec@probe.test');
  n := public.prune_accountant_invites();
  if n <> 2 then raise exception 'Το σκούπισμα έσβησε % προσκλήσεις αντί για 2 (sent και withdrawn)', n; end if;
  if not exists (select 1 from public.accountant_invites where email = 'inv-dec@probe.test') then
    raise exception 'Το σκούπισμα έσβησε το «όχι» του προσκεκλημένου';
  end if;
  -- Η διεύθυνση του προσκεκλημένου ξαναμπαίνει για τη δοκιμή διαγραφής πιο κάτω.
  insert into public.accountant_invites (accountant_id, email) values ('1a1a1a1a-0000-4000-8000-0000000000ac', 'nobody@probe.test');
  raise notice 'probe: πρόσκληση χωρίς απάντηση πάνω από 90 ημέρες σβήνει· το «όχι» μένει';
end $probe$;

-- ── Ο ξένος δεν βλέπει και δεν απαντά ──────────────────────────────────────
set role authenticated;
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000ff';
do $probe$
declare res json; id uuid;
begin
  if json_array_length(public.my_accountant_invites()) <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ξένος βλέπει πρόσκληση άλλου'; end if;
  if (select count(*) from public.accountant_invites) <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ξένος διαβάζει τον πίνακα'; end if;
  reset role;
  select i.id into id from public.accountant_invites i where i.email = 'inv-cli@probe.test';
  set role authenticated;
  res := public.accountant_invite_answer(id, true);
  if (res->>'ok')::boolean then raise exception 'ΔΙΑΡΡΟΗ: ο ξένος αποδέχτηκε πρόσκληση άλλου: %', res; end if;
  raise notice 'probe: ο ξένος δεν βλέπει ούτε απαντά σε πρόσκληση που δεν είναι δική του';
end $probe$;

-- ── Ο πελάτης αποδέχεται, πρώτα χωρίς σύνδεσμο και μετά με ────────────────
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000c1';
do $probe$
declare res json; inv json;
begin
  inv := public.my_accountant_invites();
  if json_array_length(inv) <> 1 then raise exception 'Ο πελάτης βλέπει % προσκλήσεις αντί για 1', json_array_length(inv); end if;
  res := public.accountant_invite_answer((inv->0->>'id')::uuid, true);
  if res->>'reason' <> 'no_link' then raise exception 'Αποδοχή χωρίς σύνδεσμο: %', res; end if;
  insert into public.accountant_links(user_id, token, active) values ('1a1a1a1a-0000-4000-8000-0000000000c1', 'probe-token-inv', true);
  res := public.accountant_invite_answer((inv->0->>'id')::uuid, true);
  if (res->>'ok')::boolean is not true then raise exception 'Η αποδοχή απέτυχε: %', res; end if;
  if json_array_length(public.my_accountant_invites()) <> 0 then raise exception 'Η απαντημένη πρόσκληση μένει ανοιχτή'; end if;
  raise notice 'probe: η αποδοχή θέλει ζωντανό σύνδεσμο του ίδιου του πελάτη';
end $probe$;

-- ── Τώρα ο λογιστής τον βλέπει και δεν τον ξαναπροσκαλεί ─────────────────
set session "probe.uid" = '1a1a1a1a-0000-4000-8000-0000000000ac';
do $probe$
declare res json;
begin
  if json_array_length(public.accountant_clients_overview(2026)) <> 1 then raise exception 'Μετά την αποδοχή ο λογιστής δεν βλέπει τον πελάτη'; end if;
  res := public.accountant_invite_clients(array['inv-cli@probe.test']);
  if res->0->>'status' <> 'already_client' then raise exception 'Ο πελάτης ξαναπροσκλήθηκε: %', res; end if;
  if (select status from public.accountant_invites where email = 'inv-cli@probe.test') <> 'accepted' then
    raise exception 'Η πρόσκληση δεν γράφει «accepted»';
  end if;
  raise notice 'probe: μετά την αποδοχή ο λογιστής βλέπει τον πελάτη και δεν τον ξαναπροσκαλεί';
end $probe$;

-- ── Η διεύθυνση φεύγει με τον λογαριασμό του προσκεκλημένου ────────────────
reset role;
set session "probe.uid" = '';
do $probe$
declare n int;
begin
  insert into auth.users(id, email) values ('1a1a1a1a-0000-4000-8000-0000000000d1', 'Nobody@probe.test');
  delete from auth.users where id = '1a1a1a1a-0000-4000-8000-0000000000d1';
  select count(*) into n from public.accountant_invites where email = 'nobody@probe.test';
  if n <> 0 then raise exception 'Η διεύθυνση του διαγραμμένου επιβίωσε σε % προσκλήσεις', n; end if;
  if not exists (select 1 from public.email_outbox where copy_id = 'accountant_invite' and params->>'accountantEmail' = 'inv-acc@probe.test') then
    raise exception 'Το σενάριο δεν έχει μηνύματα με αποστολέα για να ελέγξει τη διαγραφή';
  end if;
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000ac');
  select count(*) into n from public.accountant_invites;
  if n <> 0 then raise exception 'Οι προσκλήσεις του λογιστή επιβίωσαν της διαγραφής του: %', n; end if;
  -- Ο αποστολέας φεύγει και από τα μηνύματα προς τρίτους (2ος έλεγχος, εύρημα 6).
  select count(*) into n from public.email_outbox where copy_id = 'accountant_invite'
     and (params ? 'accountantEmail' or params ? 'accountantName' or status = 'pending');
  if n <> 0 then raise exception 'Η διεύθυνση του διαγραμμένου αποστολέα μένει σε % μηνύματα της ουράς', n; end if;
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000c1');
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000ff');
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000e1');
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000a2');
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000b0');
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000b1');
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000b2');
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000b3');
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000b4');
  perform public.erase_account('1a1a1a1a-0000-4000-8000-0000000000b5');
  raise notice 'probe: οι προσκλήσεις σβήνουν με τον λογιστή και η διεύθυνση με τον προσκεκλημένο';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΠΡΟΣΚΛΗΣΗ ΣΤΗ ΔΟΚΙΜΗ (έγκριση ιδιοκτήτη 21/10/2026)
-- ─────────────────────────────────────────────────────────────────────────
-- Δοκιμή: 10 τη μέρα, 25 συνολικά. Επαγγελματίας: 50 τη μέρα. Δοκιμή που
-- έληξε ή λογαριασμός που τη χρησιμοποίησε: plan_required.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';
do $probe$
begin
  insert into auth.users(id, email, email_confirmed_at, created_at) values
    ('2b2b2b2b-0000-4000-8000-0000000000a1', 'tr-new@probe.test',  now(), now()),
    ('2b2b2b2b-0000-4000-8000-0000000000a2', 'tr-old@probe.test',  now(), now() - interval '40 days'),
    ('2b2b2b2b-0000-4000-8000-0000000000a3', 'tr-used@probe.test', now(), now()),
    ('2b2b2b2b-0000-4000-8000-0000000000a4', 'tr-paid@probe.test', now(), now());
  insert into public.billing_profiles (user_id, plan, trial_used_at) values
    ('2b2b2b2b-0000-4000-8000-0000000000a3', 'free', now()),
    ('2b2b2b2b-0000-4000-8000-0000000000a4', 'agency', now())
  on conflict (user_id) do update set plan = excluded.plan, trial_used_at = excluded.trial_used_at;
end $probe$;

set role authenticated;
set session "probe.uid" = '2b2b2b2b-0000-4000-8000-0000000000a1';
do $probe$
declare res json; st text; a json;
begin
  -- Ημέρα 1: έντεκα διευθύνσεις → δέκα στάλθηκαν, η ενδέκατη στο όριο.
  res := public.accountant_invite_clients(array(select 'd1-' || g || '@probe.test' from generate_series(1, 11) g));
  select string_agg(x->>'status', ',' order by ord) into st from json_array_elements(res) with ordinality as t(x, ord);
  if st <> repeat('sent,', 10) || 'rate_limited' then raise exception 'Δοκιμή, ημέρα 1: %', st; end if;
  a := public.my_accountant_invite_allowance();
  if a->>'mode' <> 'trial' or (a->>'perDay')::int <> 10 or (a->>'usedToday')::int <> 10 or (a->>'total')::int <> 25 or (a->>'usedTotal')::int <> 10 then
    raise exception 'Η οθόνη της δοκιμής διαβάζει λάθος υπόλοιπο: %', a;
  end if;
  raise notice 'probe: στη δοκιμή δέκα τη μέρα, η ενδέκατη κόβεται';
end $probe$;

-- Ημέρα 2: άλλες δέκα (σύνολο 20).
reset role;
update public.send_quota set bucket = now() - interval '25 hours'
 where user_id = '2b2b2b2b-0000-4000-8000-0000000000a1' and kind = 'accountant_invite_trial_day';
set role authenticated;
do $probe$
declare res json; st text;
begin
  res := public.accountant_invite_clients(array(select 'd2-' || g || '@probe.test' from generate_series(1, 10) g));
  select string_agg(x->>'status', ',' order by ord) into st from json_array_elements(res) with ordinality as t(x, ord);
  if st <> rtrim(repeat('sent,', 10), ',') then raise exception 'Δοκιμή, ημέρα 2: %', st; end if;
end $probe$;

-- Ημέρα 3: έξι διευθύνσεις → πέντε στάλθηκαν (σύνολο 25), η έκτη στο όριο της δοκιμής.
reset role;
update public.send_quota set bucket = now() - interval '25 hours'
 where user_id = '2b2b2b2b-0000-4000-8000-0000000000a1' and kind = 'accountant_invite_trial_day';
set role authenticated;
do $probe$
declare res json; st text;
begin
  res := public.accountant_invite_clients(array(select 'd3-' || g || '@probe.test' from generate_series(1, 6) g));
  select string_agg(x->>'status', ',' order by ord) into st from json_array_elements(res) with ordinality as t(x, ord);
  if st <> repeat('sent,', 5) || 'rate_limited' then raise exception 'Δοκιμή, ημέρα 3: %', st; end if;
end $probe$;

-- Ημέρα 4: η εικοστή έκτη κόβεται, με άδειο όριο ημέρας.
reset role;
update public.send_quota set bucket = now() - interval '25 hours'
 where user_id = '2b2b2b2b-0000-4000-8000-0000000000a1' and kind = 'accountant_invite_trial_day';
set role authenticated;
do $probe$
declare res json;
begin
  res := public.accountant_invite_clients(array['d4-1@probe.test']);
  if res->0->>'status' <> 'rate_limited' then raise exception 'ΔΙΑΡΡΟΗ: η δοκιμή έστειλε πάνω από 25: %', res; end if;
  raise notice 'probe: στη δοκιμή είκοσι πέντε συνολικά, η εικοστή έκτη κόβεται';
end $probe$;

reset role;
do $probe$
declare n int;
begin
  select count(*) into n from public.email_outbox where copy_id = 'accountant_invite' and params->>'accountantEmail' = 'tr-new@probe.test';
  if n <> 25 then raise exception 'Η δοκιμή έβαλε % μηνύματα στην ουρά αντί για 25', n; end if;
  -- Η μονάδα της ημέρας που κόπηκε δεν χάνει μονάδα από το σύνολο.
  if (select units from public.send_quota where user_id = '2b2b2b2b-0000-4000-8000-0000000000a1' and kind = 'accountant_invite_trial_total') <> 25 then
    raise exception 'Ο μετρητής της δοκιμής δεν είναι 25';
  end if;
end $probe$;

-- Δοκιμή που έληξε και λογαριασμός που τη χρησιμοποίησε: plan_required.
set role authenticated;
do $probe$
declare u text;
begin
  foreach u in array array['2b2b2b2b-0000-4000-8000-0000000000a2', '2b2b2b2b-0000-4000-8000-0000000000a3'] loop
    perform set_config('probe.uid', u, false);
    begin
      perform public.accountant_invite_clients(array['x-' || right(u, 2) || '@probe.test']);
      raise exception 'ΔΙΑΡΡΟΗ: ο % χωρίς ενεργή δοκιμή έστειλε πρόσκληση', u;
    exception when insufficient_privilege then
      if sqlerrm <> 'plan_required' then raise; end if;
    end;
    if public.my_accountant_invite_allowance()->>'mode' is not null then raise exception 'Η οθόνη δείχνει όρια σε λογαριασμό χωρίς δικαίωμα'; end if;
  end loop;
  raise notice 'probe: δοκιμή που έληξε ή χρησιμοποιήθηκε: plan_required';
end $probe$;

-- Επαγγελματίας: πενήντα τη μέρα, όπως πριν.
set session "probe.uid" = '2b2b2b2b-0000-4000-8000-0000000000a4';
do $probe$
declare res json; st text;
begin
  res := public.accountant_invite_clients(array(select 'p-' || g || '@probe.test' from generate_series(1, 51) g));
  select string_agg(x->>'status', ',' order by ord) into st from json_array_elements(res) with ordinality as t(x, ord);
  if st <> repeat('sent,', 50) || 'rate_limited' then raise exception 'Επαγγελματίας: %', st; end if;
  if public.my_accountant_invite_allowance()->>'mode' <> 'paid' then raise exception 'Ο επαγγελματίας δεν διαβάζεται ως paid'; end if;
  raise notice 'probe: ο επαγγελματίας στέλνει πενήντα τη μέρα';
end $probe$;

reset role;
set session "probe.uid" = '';
do $probe$
begin
  perform public.erase_account('2b2b2b2b-0000-4000-8000-0000000000a1');
  perform public.erase_account('2b2b2b2b-0000-4000-8000-0000000000a2');
  perform public.erase_account('2b2b2b2b-0000-4000-8000-0000000000a3');
  perform public.erase_account('2b2b2b2b-0000-4000-8000-0000000000a4');
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΕΥΡΟΣ ΑΚΙΝΗΤΩΝ ΚΑΙ ΤΑ ΟΙΚΟΝΟΜΙΚΑ ΤΟΥ ΜΕΛΟΥΣ, ΑΝΑ ΡΟΛΟ (10/11/2026)
-- ─────────────────────────────────────────────────────────────────────────
-- Οι restrictive πολιτικές scope_* (member_sees_property, member_sees_financials)
-- δεν δοκιμάζονταν πουθενά για μέλος με property_scope. Το migration
-- 20261116171000 τους βάζει φρουρό απόδοσης· αυτό το τμήμα αποδεικνύει ότι η
-- ΣΗΜΑΣΙΑ μένει ίδια, για ιδιοκτήτη, μέλος χωρίς όριο, μέλος με όριο σε ένα
-- ακίνητο, μέλος χωρίς οικονομικά και άσχετο χρήστη, σε ανάγνωση ΚΑΙ εγγραφή.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';
do $probe$
declare
  o     uuid := '5c5c5c5c-0000-4000-8000-000000000001';
  m_all uuid := '5c5c5c5c-0000-4000-8000-000000000002';
  m_one uuid := '5c5c5c5c-0000-4000-8000-000000000003';
  m_fin uuid := '5c5c5c5c-0000-4000-8000-000000000004';
  u     uuid := '5c5c5c5c-0000-4000-8000-000000000005';
  pa    uuid := '5c5c5c5c-0000-4000-8000-0000000000a1';
  pb    uuid := '5c5c5c5c-0000-4000-8000-0000000000b1';
  org   uuid := '5c5c5c5c-0000-4000-8000-0000000000c1';
begin
  insert into auth.users(id, email) values
    (o, 'scope-o@probe.test'), (m_all, 'scope-all@probe.test'), (m_one, 'scope-one@probe.test'),
    (m_fin, 'scope-fin@probe.test'), (u, 'scope-u@probe.test');
  insert into public.user_properties(id, user_id, name) values (pa, o, 'Εύρος Α'), (pb, o, 'Εύρος Β');
  insert into public.organizations(id, owner_user_id, name) values (org, o, 'Εύρος δοκιμής');
  insert into public.organization_members(org_id, user_id, email, role, status, can_view_financials, can_edit, property_scope) values
    (org, m_all, 'scope-all@probe.test', 'member', 'active', true,  true, null),
    (org, m_one, 'scope-one@probe.test', 'member', 'active', true,  true, array[pa]),
    (org, m_fin, 'scope-fin@probe.test', 'member', 'active', false, true, null);
  insert into public.tenants(property_id, user_id, full_name, monthly_rent) values (pa, o, 'Μισθωτής Α', 500), (pb, o, 'Μισθωτής Β', 600);
  insert into public.rent_payments(user_id, property_id, amount, payment_date, status) values (o, pa, 500, current_date, 'paid'), (o, pb, 600, current_date, 'paid');
  insert into public.expenses(user_id, property_id, amount, description, category, date) values
    (o, pa, 10, 'Εύρος Α', 'other', current_date), (o, pb, 20, 'Εύρος Β', 'other', current_date);
end $probe$;

set role authenticated;
do $probe$
declare
  -- χρήστης, ακίνητα, μισθωτές, εισπράξεις, δαπάνες (αναμενόμενα)
  cases text[][] := array[
    array['5c5c5c5c-0000-4000-8000-000000000001','ιδιοκτήτης',           '2','2','2','2'],
    array['5c5c5c5c-0000-4000-8000-000000000002','μέλος χωρίς όριο',     '2','2','2','2'],
    array['5c5c5c5c-0000-4000-8000-000000000003','μέλος με όριο στο Α',  '1','1','1','1'],
    array['5c5c5c5c-0000-4000-8000-000000000004','μέλος χωρίς οικονομικά','2','0','0','0'],
    array['5c5c5c5c-0000-4000-8000-000000000005','άσχετος χρήστης',      '0','0','0','0']];
  i int; np int; nt int; nr int; ne int;
begin
  for i in 1 .. array_length(cases, 1) loop
    perform set_config('probe.uid', cases[i][1], false);
    select count(*) into np from public.user_properties where id in ('5c5c5c5c-0000-4000-8000-0000000000a1','5c5c5c5c-0000-4000-8000-0000000000b1');
    select count(*) into nt from public.tenants where full_name in ('Μισθωτής Α','Μισθωτής Β');
    select count(*) into nr from public.rent_payments where property_id in ('5c5c5c5c-0000-4000-8000-0000000000a1','5c5c5c5c-0000-4000-8000-0000000000b1');
    select count(*) into ne from public.expenses where description in ('Εύρος Α','Εύρος Β');
    if (np, nt, nr, ne) <> (cases[i][3]::int, cases[i][4]::int, cases[i][5]::int, cases[i][6]::int) then
      raise exception 'ΕΥΡΟΣ: ο % βλέπει ακίνητα %, μισθωτές %, εισπράξεις %, δαπάνες % (αναμενόταν %/%/%/%)',
        cases[i][2], np, nt, nr, ne, cases[i][3], cases[i][4], cases[i][5], cases[i][6];
    end if;
  end loop;

  -- Εγγραφή: το μέλος με όριο γράφει στο Α και ΟΧΙ στο Β.
  perform set_config('probe.uid', '5c5c5c5c-0000-4000-8000-000000000003', false);
  insert into public.expenses(user_id, property_id, amount, description, category, date)
    values ('5c5c5c5c-0000-4000-8000-000000000003', '5c5c5c5c-0000-4000-8000-0000000000a1', 1, 'Εύρος γραφή Α', 'other', current_date);
  begin
    insert into public.expenses(user_id, property_id, amount, description, category, date)
      values ('5c5c5c5c-0000-4000-8000-000000000003', '5c5c5c5c-0000-4000-8000-0000000000b1', 1, 'Εύρος γραφή Β', 'other', current_date);
    raise exception 'ΔΙΑΡΡΟΗ ΕΥΡΟΥΣ: το μέλος με όριο στο Α έγραψε δαπάνη στο Β';
  exception when insufficient_privilege then null;
  end;
  -- Ο άσχετος δεν γράφει σε ακίνητο του ιδιοκτήτη.
  perform set_config('probe.uid', '5c5c5c5c-0000-4000-8000-000000000005', false);
  begin
    insert into public.tenants(property_id, user_id, full_name, monthly_rent)
      values ('5c5c5c5c-0000-4000-8000-0000000000a1', '5c5c5c5c-0000-4000-8000-000000000001', 'Ξένος', 1);
    raise exception 'ΔΙΑΡΡΟΗ: άσχετος χρήστης έγραψε μισθωτή στο ακίνητο άλλου';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: εύρος ακινήτων και οικονομικά μέλους, σε ανάγνωση και εγγραφή, για 5 ρόλους';
end $probe$;

reset role;
set session "probe.uid" = '';
do $probe$
begin
  perform public.erase_account('5c5c5c5c-0000-4000-8000-000000000003');
  perform public.erase_account('5c5c5c5c-0000-4000-8000-000000000002');
  perform public.erase_account('5c5c5c5c-0000-4000-8000-000000000004');
  perform public.erase_account('5c5c5c5c-0000-4000-8000-000000000005');
  perform public.erase_account('5c5c5c5c-0000-4000-8000-000000000001');
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Γ1 (29/11/2026): ΤΗΝ ΕΠΑΛΗΘΕΥΣΗ ΠΑΡΟΧΟΥ ΤΗ ΓΡΑΦΕΙ ΜΟΝΟ ΔΙΑΧΕΙΡΙΣΤΗΣ
-- ─────────────────────────────────────────────────────────────────────────
-- Ο απλός χρήστης ούτε διαβάζει ούτε γράφει το provider_verifications και δεν
-- μαθαίνει ποιος επαλήθευσε: βλέπει μόνο την verified_providers() (ΑΦΜ, είδη,
-- «ναι»). Χωρίς συνδεδεμένο χρήστη (σενάριο, migration) καμία γραμμή δεν γράφεται.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';
do $probe$
begin
  insert into auth.users(id, email) values
    ('6d6d6d6d-0000-4000-8000-000000000001', 'pv-admin@probe.test'),
    ('6d6d6d6d-0000-4000-8000-000000000002', 'pv-user@probe.test');
  insert into public.app_admins(email) values ('pv-admin@probe.test');
  -- Ούτε ο ιδιοκτήτης της βάσης σφραγίζει χωρίς άνθρωπο.
  begin
    insert into public.provider_verifications(afm, kinds) values ('090000045', array['electricity']);
    raise exception 'ΣΦΡΑΓΙΔΑ ΧΩΡΙΣ ΑΝΘΡΩΠΟ: γράφτηκε επαλήθευση χωρίς συνδεδεμένο χρήστη';
  exception when insufficient_privilege then null;
  end;
end $probe$;

set role authenticated;
-- Ο διαχειριστής, με δεύτερο βήμα: γράφει και η βάση σφραγίζει ΑΥΤΟΝ, όχι ό,τι έστειλε.
set session "probe.uid" = '6d6d6d6d-0000-4000-8000-000000000001';
set session "request.jwt.claims" = '{"aal":"aal2","email":"pv-admin@probe.test"}';
do $probe$
declare who uuid; n int;
begin
  insert into public.provider_verifications(afm, kinds, source_url, verified_by, verified_at)
    values ('090000045', array['electricity'], 'https://www.dei.gr/', '6d6d6d6d-0000-4000-8000-000000000002', '2000-01-01');
  select verified_by into who from public.provider_verifications where afm = '090000045';
  if who is distinct from '6d6d6d6d-0000-4000-8000-000000000001'::uuid then raise exception 'Η σφραγίδα πήρε το verified_by του καλούντος: %', who; end if;
  if (select verified_at from public.provider_verifications where afm = '090000045') < now() - interval '1 minute' then raise exception 'Η σφραγίδα πήρε το verified_at του καλούντος'; end if;
  select count(*) into n from public.provider_verifications;
  if n <> 1 then raise exception 'Ο διαχειριστής βλέπει % γραμμές επαλήθευσης', n; end if;
  raise notice 'probe: ο διαχειριστής επαληθεύει και η βάση σφραγίζει ποιος και πότε';
end $probe$;

-- Ο απλός χρήστης: ούτε ανάγνωση ούτε εγγραφή ούτε αλλαγή ούτε σβήσιμο· μόνο η συνάρτηση.
set session "probe.uid" = '6d6d6d6d-0000-4000-8000-000000000002';
set session "request.jwt.claims" = '{"aal":"aal2","email":"pv-user@probe.test"}';
do $probe$
declare n int;
begin
  select count(*) into n from public.provider_verifications;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: απλός χρήστης διαβάζει % επαληθεύσεις', n; end if;
  begin
    insert into public.provider_verifications(afm, kinds) values ('094079101', array['water']);
    raise exception 'ΔΙΑΡΡΟΗ: απλός χρήστης έγραψε επαλήθευση';
  exception when insufficient_privilege then null;
  end;
  update public.provider_verifications set kinds = array['gas'] where afm = '090000045';
  delete from public.provider_verifications where afm = '090000045';
  select count(*) into n from public.verified_providers() v where v.afm = '090000045' and v.kinds = array['electricity'] and v.verified;
  if n <> 1 then raise exception 'Ο απλός χρήστης άλλαξε ή έσβησε επαλήθευση, ή δεν τη βλέπει στη verified_providers()'; end if;
  raise notice 'probe: ο απλός χρήστης δεν αγγίζει το provider_verifications';
end $probe$;

-- Η συνάρτηση δεν έχει στήλη «ποιος» ή «πότε» και ο ανώνυμος δεν φτάνει τίποτα.
reset role;
do $probe$
declare outs text;
begin
  select array_to_string(p.proargnames, ',') into outs from pg_proc p where p.proname = 'verified_providers' and p.pronamespace = 'public'::regnamespace;
  if outs <> 'afm,kinds,verified' then raise exception 'Η verified_providers() δείχνει: %', outs; end if;
  if has_function_privilege('anon', 'public.verified_providers()', 'execute') then raise exception 'Ο ανώνυμος καλεί τη verified_providers()'; end if;
  raise notice 'probe: η verified_providers() δείχνει μόνο ΑΦΜ, είδη και «ναι»';
end $probe$;

-- Ο ανώνυμος: η RLS δεν του δείχνει τίποτα (το GRANT της αρχής του σεναρίου δεν μετρά).
set session "request.jwt.claims" = '{}';
set session "probe.uid" = '';
set role anon;
do $probe$
declare n int;
begin
  select count(*) into n from public.provider_verifications;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ανώνυμος διαβάζει % επαληθεύσεις', n; end if;
end $probe$;

reset role;
set session "request.jwt.claims" = '{"aal":"aal2"}';
-- Η διαγραφή του διαχειριστή που επαλήθευσε ολοκληρώνεται· η επαλήθευση μένει, χωρίς όνομα.
do $probe$
declare who uuid;
begin
  perform public.erase_account('6d6d6d6d-0000-4000-8000-000000000002');
  perform public.erase_account('6d6d6d6d-0000-4000-8000-000000000001');
  select verified_by into who from public.provider_verifications where afm = '090000045';
  if not found or who is not null then raise exception 'Η διαγραφή του διαχειριστή δεν άφησε την επαλήθευση χωρίς όνομα'; end if;
  delete from public.provider_verifications where afm = '090000045';
  delete from public.app_admins where email = 'pv-admin@probe.test';
  raise notice 'probe: ο διαχειριστής που επαλήθευσε σβήνεται, η επαλήθευση μένει χωρίς όνομα';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΟΜΑΔΑ ΑΠΟ ΤΗΝ ΠΡΟΣΚΛΗΣΗ ΩΣ ΤΗΝ ΑΦΑΙΡΕΣΗ (20261230238000)
-- ─────────────────────────────────────────────────────────────────────────
-- Τα ερωτήματα είναι αυτά που στέλνει η οθόνη: `my_team` και μετά ακίνητα και
-- γραμμές με το `user_id` του ΙΔΙΟΚΤΗΤΗ (lib/data/team.ts). Πριν απαντήσει, ο
-- προσκεκλημένος δεν βλέπει τίποτα· μετά βλέπει· ο ξένος ποτέ· όποιος βγει, παύει.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
set session "probe.uid" = '';
do $probe$
declare
  o  uuid := '7e7e7e7e-0000-4000-8000-000000000001';
  oa uuid := '7e7e7e7e-0000-4000-8000-0000000000c1';
  pa uuid := '7e7e7e7e-0000-4000-8000-0000000000a1';
begin
  insert into auth.users(id, email, created_at) values
    (o, 'team-owner@probe.test', now() - interval '400 days'),
    ('7e7e7e7e-0000-4000-8000-000000000002', 'team-member@probe.test', now() - interval '400 days'),
    ('7e7e7e7e-0000-4000-8000-000000000003', 'team-no@probe.test', now() - interval '400 days'),
    ('7e7e7e7e-0000-4000-8000-000000000004', 'team-stranger@probe.test', now() - interval '400 days');
  insert into public.billing_profiles(user_id, plan, trial_used_at, profile_type, legal_form) values (o, 'agency', now(), 'professional', 'company')
    on conflict (user_id) do update set plan = 'agency', trial_used_at = now(), profile_type = 'professional', legal_form = 'company';
  insert into public.user_properties(id, user_id, name) values (pa, o, 'Ομάδα Α');
  insert into public.tenants(property_id, user_id, full_name, monthly_rent) values (pa, o, 'Μισθωτής ομάδας', 500);
  insert into public.expenses(user_id, property_id, amount, description, category, date) values (o, pa, 10, 'Ομάδα δαπάνη', 'other', current_date);
  insert into public.organizations(id, owner_user_id, name) values (oa, o, 'Γραφείο δοκιμής');
  insert into public.organization_members(org_id, email, role, status) values
    (oa, 'team-member@probe.test', 'member', 'invited'), (oa, 'team-no@probe.test', 'member', 'invited');
end $probe$;

set role authenticated;
do $probe$
declare
  o  uuid := '7e7e7e7e-0000-4000-8000-000000000001';
  me uuid := '7e7e7e7e-0000-4000-8000-000000000002';
  oa uuid := '7e7e7e7e-0000-4000-8000-0000000000c1';
  pa uuid := '7e7e7e7e-0000-4000-8000-0000000000a1';
  r record; n int; i int;
begin
  -- Ο ξένος: ούτε πρόσκληση ούτε ομάδα ούτε γραμμή. Δεν απαντά για άλλον.
  perform set_config('probe.uid', '7e7e7e7e-0000-4000-8000-000000000004', false);
  select (select count(*) from public.my_org_invites()) + (select count(*) from public.my_team())
       + (select count(*) from public.user_properties where user_id = o) + (select count(*) from public.expenses where user_id = o) into n;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ ΟΜΑΔΑΣ: ο ξένος βλέπει % γραμμές', n; end if;
  if public.answer_org_invite(oa, true) then raise exception 'ΔΙΑΡΡΟΗ ΟΜΑΔΑΣ: ο ξένος αποδέχτηκε πρόσκληση άλλου'; end if;

  -- Ο προσκεκλημένος βλέπει την πρόσκληση και τίποτε άλλο πριν απαντήσει.
  perform set_config('probe.uid', me::text, false);
  select * into r from public.my_org_invites();
  if r.org_id is distinct from oa or r.org_name <> 'Γραφείο δοκιμής' or r.inviter <> 'team-owner@probe.test' then raise exception 'Η πρόσκληση δεν φαίνεται σωστά: %', r; end if;
  select (select count(*) from public.my_team()) + (select count(*) from public.user_properties where user_id = o) into n;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ ΟΜΑΔΑΣ: ο προσκεκλημένος βλέπει πριν αποδεχτεί'; end if;

  -- «Όχι»: η πρόσκληση φεύγει, πρόσβαση δεν ανοίγει, δεύτερη απάντηση δεν περνά.
  perform set_config('probe.uid', '7e7e7e7e-0000-4000-8000-000000000003', false);
  if not public.answer_org_invite(oa, false) then raise exception 'Το «Όχι» δεν γράφτηκε'; end if;
  if public.answer_org_invite(oa, true) then raise exception 'ΔΙΑΡΡΟΗ ΟΜΑΔΑΣ: μετά το «Όχι» πέρασε αποδοχή χωρίς νέα πρόσκληση'; end if;
  select (select count(*) from public.my_org_invites()) + (select count(*) from public.user_properties where user_id = o) into n;
  if n <> 0 then raise exception 'Μετά το «Όχι» φαίνονται ακόμη % γραμμές', n; end if;

  -- «Αποδοχή»: η ομάδα, το ακίνητο και οι γραμμές του, με το user_id του ιδιοκτήτη.
  perform set_config('probe.uid', me::text, false);
  if not public.answer_org_invite(oa, true) then raise exception 'Η «Αποδοχή» δεν γράφτηκε'; end if;
  select * into r from public.my_team();
  if r.owner_user_id is distinct from o or r.can_edit or r.owner_plan <> 'agency' or r.owner_legal_form is distinct from 'company' then raise exception 'Η my_team λέει: %', r; end if;
  select count(*) into n from public.user_properties where user_id = any (array[me, o]);
  select count(*) into i from public.expenses e join public.tenants t on t.property_id = e.property_id and t.user_id = o where e.property_id = pa and e.user_id = o;
  if n <> 1 or i <> 1 then raise exception 'Το μέλος βλέπει % ακίνητα και % γραμμές αντί για 1 και 1', n, i; end if;

  -- Ανάγνωση: η αλλαγή δεν πιάνει γραμμή (και δεν σκάει, γι' αυτό σταματά η οθόνη).
  update public.expenses set amount = 99 where property_id = pa;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ ΟΜΑΔΑΣ: μέλος μόνο με ανάγνωση άλλαξε % δαπάνες', n; end if;
end $probe$;

-- Ο ιδιοκτήτης δίνει επεξεργασία· το μέλος αλλάζει υπάρχουσα γραμμή, δεν γράφει νέα στο όνομα του ιδιοκτήτη.
set session "probe.uid" = '7e7e7e7e-0000-4000-8000-000000000001';
do $probe$ begin perform public.set_member_edit('team-member@probe.test', true); end $probe$;
set session "probe.uid" = '7e7e7e7e-0000-4000-8000-000000000002';
do $probe$
declare o uuid := '7e7e7e7e-0000-4000-8000-000000000001'; pa uuid := '7e7e7e7e-0000-4000-8000-0000000000a1'; n int;
begin
  update public.expenses set amount = 11 where property_id = pa and user_id = o;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Το μέλος με επεξεργασία δεν άλλαξε τη δαπάνη (% γραμμές)', n; end if;
  begin
    insert into public.expenses(user_id, property_id, amount, description, category, date) values (o, pa, 1, 'Νέα στο όνομα άλλου', 'other', current_date);
    raise exception 'ΔΙΑΡΡΟΗ ΟΜΑΔΑΣ: μέλος έγραψε νέα δαπάνη στο όνομα του ιδιοκτήτη';
  exception when insufficient_privilege then null;
  end;
end $probe$;

-- Χωρίς οικονομικά η νομική μορφή δεν δίνεται· μετά την αφαίρεση δεν μένει τίποτα.
set session "probe.uid" = '7e7e7e7e-0000-4000-8000-000000000001';
update public.organization_members set can_view_financials = false where email = 'team-member@probe.test';
set session "probe.uid" = '7e7e7e7e-0000-4000-8000-000000000002';
do $probe$
begin
  if (select t.owner_legal_form from public.my_team() t) is not null then raise exception 'ΔΙΑΡΡΟΗ ΟΜΑΔΑΣ: μέλος χωρίς οικονομικά μαθαίνει τη νομική μορφή'; end if;
end $probe$;
set session "probe.uid" = '7e7e7e7e-0000-4000-8000-000000000001';
do $probe$ begin perform public.revoke_org_member('team-member@probe.test'); perform public.invite_org_member('team-member@probe.test', 'member'); end $probe$;
-- Η αποχώρηση: ο ξένος και ο ιδιοκτήτης δεν σβήνουν τίποτα, το μέλος μόνο τη δική του γραμμή.
do $probe$
declare oa uuid := (select id from public.organizations where owner_user_id = '7e7e7e7e-0000-4000-8000-000000000001');
        n int := (select count(*) from public.organization_members where org_id = oa) - 1;
begin
  if public.leave_org(oa) then raise exception 'Ο ιδιοκτήτης έφυγε από τη δική του ομάδα'; end if;
  perform set_config('probe.uid', '7e7e7e7e-0000-4000-8000-000000000004', false);
  if public.leave_org(oa) then raise exception 'ΔΙΑΡΡΟΗ ΟΜΑΔΑΣ: ξένος έσβησε γραμμή με την αποχώρηση'; end if;
  perform set_config('probe.uid', '7e7e7e7e-0000-4000-8000-000000000002', false);
  if public.leave_org(oa) then raise exception 'Αποχώρηση πριν από την αποδοχή: η πρόσκληση απαντιέται με «Όχι»'; end if;
  if not public.answer_org_invite(oa, true) then raise exception 'Η νέα αποδοχή δεν γράφτηκε'; end if;
  if not public.leave_org(oa) then raise exception 'Το μέλος δεν έφυγε'; end if;
  if public.leave_org(oa) then raise exception 'Δεύτερη αποχώρηση έσβησε κάτι'; end if;
  perform set_config('probe.uid', '7e7e7e7e-0000-4000-8000-000000000001', false);
  if (select count(*) from public.organization_members where org_id = oa) <> n then raise exception 'Η αποχώρηση άγγιξε και άλλη γραμμή'; end if;
  if (select count(*) from public.activity_log where user_id = '7e7e7e7e-0000-4000-8000-000000000001' and action = 'member_left') <> 1 then raise exception 'Ο ιδιοκτήτης δεν βλέπει την αποχώρηση'; end if;
end $probe$;
set session "probe.uid" = '7e7e7e7e-0000-4000-8000-000000000002';
do $probe$
declare o uuid := '7e7e7e7e-0000-4000-8000-000000000001'; n int;
begin
  select (select count(*) from public.my_team()) + (select count(*) from public.my_org_invites())
       + (select count(*) from public.user_properties where user_id = o) + (select count(*) from public.tenants where user_id = o)
       + (select count(*) from public.expenses where user_id = o) into n;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ ΟΜΑΔΑΣ: όποιος αφαιρέθηκε βλέπει ακόμη % γραμμές', n; end if;
  raise notice 'probe: πρόσκληση, «Όχι», «Αποδοχή», ανάγνωση, επεξεργασία και αφαίρεση μέλους, με τα ερωτήματα της οθόνης';
end $probe$;

reset role;
set session "probe.uid" = '';
do $probe$
begin
  if has_function_privilege('anon', 'public.my_team()', 'execute') or has_function_privilege('anon', 'public.my_org_invites()', 'execute')
     or has_function_privilege('anon', 'public.leave_org(uuid)', 'execute')
     or has_function_privilege('anon', 'public.answer_org_invite(uuid, boolean)', 'execute') then raise exception 'ΔΙΑΡΡΟΗ ΟΜΑΔΑΣ: ο ανώνυμος καλεί συνάρτηση της ομάδας'; end if;
  perform public.erase_account('7e7e7e7e-0000-4000-8000-000000000002');
  perform public.erase_account('7e7e7e7e-0000-4000-8000-000000000003');
  perform public.erase_account('7e7e7e7e-0000-4000-8000-000000000004');
  perform public.erase_account('7e7e7e7e-0000-4000-8000-000000000001');
end $probe$;
