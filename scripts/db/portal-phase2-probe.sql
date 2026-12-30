-- ═══════════════════════════════════════════════════════════════════════════
--  ΠΥΛΗ ΕΝΟΙΚΙΑΣΤΗ, ΦΑΣΗ 2: ΚΑΘΕ ΕΝΟΙΚΙΑΣΤΗΣ ΒΛΕΠΕΙ ΜΟΝΟ ΤΑ ΔΙΚΑ ΤΟΥ
--  (20261211160000)
-- ─────────────────────────────────────────────────────────────────────────
--  Ρωτά το ίδιο το Postgres, ως `anon`, `authenticated` και `service_role`:
--    · λάθος κουπόνι: τίποτα
--    · ανακλημένο (γυρισμένο), απενεργοποιημένο ή ληγμένο κουπόνι: τίποτα
--    · κουπόνι με κωδικό, χωρίς κωδικό: μόνο «κλειδωμένο», κανένα στοιχείο
--    · ο ενοικιαστής Α δεν βλέπει ιστορικό, βλάβες, έγγραφα ή μηνύματα του Β,
--      ούτε του προηγούμενου ενοικιαστή του ίδιου σπιτιού
--    · έγγραφο χωρίς κοινοποίηση αόρατο στη λίστα και στη λήψη
--    · ο τρόπος επικοινωνίας του ιδιοκτήτη δεν φεύγει χωρίς ρητό άνοιγμα
--    · μηνύματα: μόνο ο ιδιοκτήτης γράφει, μόνο σε δικό του ενοικιαστή
--    · κοινοποίηση εγγράφου μόνο σε ενοικιαστή του ίδιου ακινήτου
--    · μετά από ανάκληση ο ιδιοκτήτης κρατά τις παλιές φωτογραφίες βλάβης
--      (αξιολόγηση #749, F1), το παλιό κουπόνι δεν ανοίγει τίποτα και το
--      ιστορικό κουπονιών δεν διαβάζεται από κανέναν πελάτη
--    · οι ημερομηνίες κατάστασης βλάβης γράφονται από τη βάση
--  Τρέχει μετά το rls-probe (ορίζει το `auth.uid()` από το `probe.uid` και
--  δίνει GRANT σε όλους τους πίνακες), σε συναλλαγή που αναιρείται.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);

do $probe$
declare
  a  uuid := 'e2e2e2e2-0000-4000-8000-00000000000a';
  b  uuid := 'e2e2e2e2-0000-4000-8000-00000000000b';
  pa uuid := 'e2e2e2e2-0000-4000-8000-0000000000fa';
  pb uuid := 'e2e2e2e2-0000-4000-8000-0000000000fb';
  ta uuid := 'e2e2e2e2-0000-4000-8000-0000000000ca';  -- ενοικιαστής Α (τώρα)
  t0 uuid := 'e2e2e2e2-0000-4000-8000-0000000000c0';  -- προηγούμενος ενοικιαστής του ίδιου σπιτιού
  tb uuid := 'e2e2e2e2-0000-4000-8000-0000000000cb';  -- ενοικιαστής Β
begin
  insert into auth.users(id, email) values (a, 'portal2-a@probe.test'), (b, 'portal2-b@probe.test');
  insert into public.user_properties(id, user_id, name) values (pa, a, 'Σπίτι Α'), (pb, b, 'Σπίτι Β');
  insert into public.tenants(id, property_id, user_id, full_name, monthly_rent, lease_start, lease_end, deposit_amount,
                             deposit_returned, deposit_return_date, deposit_return_amount)
    values (ta, pa, a, 'Ενοικιαστής Α', 650, current_date - 60, null, 1300, false, null, null),
           (t0, pa, a, 'Παλιός ενοικιαστής', 600, current_date - 900, current_date - 61, 1200, true, current_date - 50, 1100),
           (tb, pb, b, 'Ενοικιαστής Β', 480, current_date - 60, null, 960, false, null, null);
  insert into public.rent_payments(user_id, property_id, tenant_id, period_year, period_month, amount, paid, paid_date, payment_date, method)
    values (a, pa, ta, 2026, 11, 650, true, date '2026-11-03', date '2026-11-03', 'Τραπεζική κατάθεση'),
           (a, pa, ta, 2026, 12, 650, false, null, current_date, null),
           (a, pa, t0, 2026, 9, 611, true, date '2026-09-02', date '2026-09-02', null),
           (b, pb, tb, 2026, 11, 487, true, date '2026-11-05', date '2026-11-05', null);
  insert into public.maintenance_requests(property_id, user_id, tenant_id, title, status)
    values (pa, a, ta, 'Διαρροή Α', 'new'),
           (pa, a, t0, 'Βλάβη παλιού', 'done'),
           (pa, a, null, 'Χωρίς ενοικιαστή', 'new'),
           (pb, b, tb, 'Βλάβη Β', 'in_progress');
  insert into public.property_documents(id, property_id, user_id, kind, title, file_path, file_name, shared_tenant_id)
    values ('e2e2e2e2-0000-4000-8000-0000000000d1', pa, a, 'document', 'Μισθωτήριο Α', a || '/pa/lease-a.pdf', 'lease-a.pdf', ta),
           ('e2e2e2e2-0000-4000-8000-0000000000d2', pa, a, 'document', 'Εσωτερικό σημείωμα', a || '/pa/private.pdf', 'private.pdf', null),
           ('e2e2e2e2-0000-4000-8000-0000000000d3', pa, a, 'document', 'Μισθωτήριο παλιού', a || '/pa/lease-0.pdf', 'lease-0.pdf', t0),
           ('e2e2e2e2-0000-4000-8000-0000000000d4', pb, b, 'document', 'Μισθωτήριο Β', b || '/pb/lease-b.pdf', 'lease-b.pdf', tb);
  insert into public.portal_messages(user_id, property_id, tenant_id, kind, body)
    values (a, pa, ta, 'notice', 'Διακοπή νερού την Τρίτη'),
           (a, pa, t0, 'message', 'Μήνυμα στον παλιό'),
           (b, pb, tb, 'message', 'Μήνυμα του Β');
  insert into public.portal_links(property_id, user_id, token, tenant_id, pin_hash, contact_kind, contact_value, contact_shown)
    values (pa, a, 'probeportal2aaaaaaaaaaaaaaaaaaaa', ta, null, 'phone', '6900000001', false),
           (pb, b, 'probeportal2bbbbbbbbbbbbbbbbbbbb', tb, crypt('424242', gen_salt('bf')), null, null, false);
  insert into storage.buckets(id, name, public) values ('maintenance-photos', 'maintenance-photos', false)
    on conflict (id) do nothing;
  insert into storage.objects(bucket_id, name) values
    ('maintenance-photos', 'probeportal2aaaaaaaaaaaaaaaaaaaa/old.jpg'),
    ('maintenance-photos', 'probeportal2bbbbbbbbbbbbbbbbbbbb/b.jpg');
end $probe$;

-- ── Ο ανώνυμος με τα κουπόνια ─────────────────────────────────────────────
select set_config('request.jwt.claims', '{}', true);
select set_config('probe.uid', '', true);
set local role anon;
do $probe$
declare j json; t text; n int;
begin
  -- Λάθος κουπόνι.
  if public.get_portal_data('probeportal2zzzzzzzzzzzzzzzzzzzz', null) is not null then
    raise exception 'ΔΙΑΡΡΟΗ: λάθος κουπόνι πήρε απάντηση από την πύλη';
  end if;

  j := public.get_portal_data('probeportal2aaaaaaaaaaaaaaaaaaaa', null);
  t := j::text;
  if json_array_length(j -> 'paid') <> 1 or (j -> 'paid' -> 0 ->> 'amount')::numeric <> 650
     or j -> 'paid' -> 0 ->> 'paid_on' <> '2026-11-03' then
    raise exception 'Η πύλη δεν δίνει το ιστορικό πληρωμών του ενοικιαστή: %', j -> 'paid';
  end if;
  if json_array_length(j -> 'requests') <> 1 or j -> 'requests' -> 0 ->> 'title' <> 'Διαρροή Α' then
    raise exception 'Η πύλη δεν δίνει μόνο τις βλάβες του ενοικιαστή: %', j -> 'requests';
  end if;
  if json_array_length(j -> 'documents') <> 1 or j -> 'documents' -> 0 ->> 'name' <> 'Μισθωτήριο Α' then
    raise exception 'Η πύλη δεν δίνει μόνο τα κοινοποιημένα έγγραφα: %', j -> 'documents';
  end if;
  if json_array_length(j -> 'messages') <> 1 or j -> 'messages' -> 0 ->> 'kind' <> 'notice' then
    raise exception 'Η πύλη δεν δίνει μόνο τα μηνύματα του ενοικιαστή: %', j -> 'messages';
  end if;
  if (j -> 'deposit' ->> 'amount')::numeric <> 1300 or (j -> 'deposit' ->> 'returned')::boolean then
    raise exception 'Η πύλη δεν δίνει την εγγύηση του ενοικιαστή: %', j -> 'deposit';
  end if;
  -- Τίποτα του Β και τίποτα του προηγούμενου ενοικιαστή.
  if t like '%Ενοικιαστής Β%' or t like '%Βλάβη Β%' or t like '%Μισθωτήριο Β%' or t like '%Μήνυμα του Β%'
     or t like '%: 487.00%' then
    raise exception 'ΔΙΑΡΡΟΗ: ο ενοικιαστής Α βλέπει στοιχεία του Β: %', t;
  end if;
  if t like '%Βλάβη παλιού%' or t like '%Μισθωτήριο παλιού%' or t like '%Μήνυμα στον παλιό%' or t like '%: 611.00%'
     or t like '%: 1100%' then
    raise exception 'ΔΙΑΡΡΟΗ: ο ενοικιαστής Α βλέπει στοιχεία του προηγούμενου ενοικιαστή: %', t;
  end if;
  if t like '%Χωρίς ενοικιαστή%' then
    raise exception 'ΔΙΑΡΡΟΗ: αίτημα χωρίς ενοικιαστή δόθηκε σε ενοικιαστή';
  end if;
  -- Το έγγραφο χωρίς κοινοποίηση δεν φαίνεται ούτε ως όνομα ούτε ως αναγνωριστικό.
  if t like '%Εσωτερικό σημείωμα%' or t like '%e2e2e2e2-0000-4000-8000-0000000000d2%' or t like '%private.pdf%' then
    raise exception 'ΔΙΑΡΡΟΗ: έγγραφο χωρίς κοινοποίηση εμφανίζεται στην πύλη';
  end if;
  -- Καμία διαδρομή αποθήκευσης και κανένα αναγνωριστικό ιδιοκτήτη ή ενοικιαστή.
  if t like '%lease-a.pdf%' or t like '%e2e2e2e2-0000-4000-8000-00000000000a%'
     or t like '%e2e2e2e2-0000-4000-8000-0000000000ca%' then
    raise exception 'ΔΙΑΡΡΟΗ: η πύλη δίνει διαδρομή αρχείου ή εσωτερικό αναγνωριστικό: %', t;
  end if;
  -- Ο τρόπος επικοινωνίας είναι γραμμένος αλλά κλειστός.
  if j -> 'contact' is not null and (j ->> 'contact') is not null then
    raise exception 'ΔΙΑΡΡΟΗ: η πύλη δίνει τρόπο επικοινωνίας χωρίς ρητό άνοιγμα: %', j -> 'contact';
  end if;
  if t like '%6900000001%' then
    raise exception 'ΔΙΑΡΡΟΗ: το τηλέφωνο του ιδιοκτήτη φεύγει με κλειστή επιλογή';
  end if;

  -- Κουπόνι με κωδικό, χωρίς κωδικό ή με λάθος κωδικό: μόνο «κλειδωμένο».
  j := public.get_portal_data('probeportal2bbbbbbbbbbbbbbbbbbbb', null);
  if j::text <> '{"locked" : true}' then
    raise exception 'ΔΙΑΡΡΟΗ: σύνδεσμος με κωδικό έδωσε στοιχεία χωρίς κωδικό: %', j;
  end if;
  j := public.get_portal_data('probeportal2bbbbbbbbbbbbbbbbbbbb', '000000');
  if j::text like '%Βλάβη Β%' or j::text like '%Μισθωτήριο Β%' then
    raise exception 'ΔΙΑΡΡΟΗ: σύνδεσμος με κωδικό έδωσε στοιχεία με λάθος κωδικό';
  end if;
  j := public.get_portal_data('probeportal2bbbbbbbbbbbbbbbbbbbb', '424242');
  if j::text like '%Διαρροή Α%' or j::text like '%Μισθωτήριο Α%' or j::text like '%Διακοπή νερού%' then
    raise exception 'ΔΙΑΡΡΟΗ: ο ενοικιαστής Β βλέπει στοιχεία του Α';
  end if;
  if json_array_length(j -> 'documents') <> 1 or json_array_length(j -> 'requests') <> 1 then
    raise exception 'Ο ενοικιαστής Β με σωστό κωδικό δεν βλέπει τα δικά του: %', j;
  end if;

  -- Ο ανώνυμος δεν διαβάζει τους πίνακες ούτε καλεί τη λήψη εγγράφου.
  -- Το rls-probe δίνει GRANT σε όλους τους πίνακες: κόβει η RLS (0 γραμμές) ή,
  -- στην παραγωγή, η έλλειψη δικαιώματος. Και τα δύο είναι άρνηση.
  begin
    select count(*) into n from public.portal_messages;
    if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ανώνυμος διαβάζει % μηνύματα της πύλης', n; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    select count(*) into n from public.portal_token_history;
    if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο ανώνυμος διαβάζει % κουπόνια του ιστορικού', n; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.portal_document_path('probeportal2aaaaaaaaaaaaaaaaaaaa', null, 'e2e2e2e2-0000-4000-8000-0000000000d1');
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο ανώνυμος παίρνει διαδρομή αρχείου χωρίς τον διακομιστή';
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: λάθος κουπόνι τίποτα· ο Α δεν βλέπει τον Β ούτε τον προηγούμενο· έγγραφο χωρίς κοινοποίηση αόρατο';
  raise notice 'probe: ο τρόπος επικοινωνίας του ιδιοκτήτη δεν φεύγει κλειστός· ο κωδικός κλειδώνει όλα τα νέα στοιχεία';
end $probe$;

-- ── Η λήψη εγγράφου, όπως την καλεί ο διακομιστής ─────────────────────────
reset role;
set local role service_role;
do $probe$
declare j json;
begin
  j := public.portal_document_path('probeportal2aaaaaaaaaaaaaaaaaaaa', null, 'e2e2e2e2-0000-4000-8000-0000000000d1');
  if not (j ->> 'ok')::boolean or j ->> 'path' not like '%/pa/lease-a.pdf' then
    raise exception 'Το κοινοποιημένο έγγραφο δεν δίνεται για λήψη: %', j;
  end if;
  j := public.portal_document_path('probeportal2aaaaaaaaaaaaaaaaaaaa', null, 'e2e2e2e2-0000-4000-8000-0000000000d2');
  if (j ->> 'ok')::boolean or j::text like '%private.pdf%' then
    raise exception 'ΔΙΑΡΡΟΗ: έγγραφο χωρίς κοινοποίηση δόθηκε για λήψη: %', j;
  end if;
  j := public.portal_document_path('probeportal2aaaaaaaaaaaaaaaaaaaa', null, 'e2e2e2e2-0000-4000-8000-0000000000d3');
  if (j ->> 'ok')::boolean then
    raise exception 'ΔΙΑΡΡΟΗ: ο Α κατεβάζει το μισθωτήριο του προηγούμενου ενοικιαστή';
  end if;
  j := public.portal_document_path('probeportal2aaaaaaaaaaaaaaaaaaaa', null, 'e2e2e2e2-0000-4000-8000-0000000000d4');
  if (j ->> 'ok')::boolean then
    raise exception 'ΔΙΑΡΡΟΗ: ο Α κατεβάζει έγγραφο του Β με το δικό του κουπόνι';
  end if;
  j := public.portal_document_path('probeportal2bbbbbbbbbbbbbbbbbbbb', null, 'e2e2e2e2-0000-4000-8000-0000000000d4');
  if (j ->> 'ok')::boolean or j ->> 'reason' <> 'pin' then
    raise exception 'ΔΙΑΡΡΟΗ: η λήψη παρακάμπτει τον κωδικό της πύλης: %', j;
  end if;
  j := public.portal_document_path('probeportal2zzzzzzzzzzzzzzzzzzzz', null, 'e2e2e2e2-0000-4000-8000-0000000000d1');
  if (j ->> 'ok')::boolean then
    raise exception 'ΔΙΑΡΡΟΗ: λάθος κουπόνι κατεβάζει έγγραφο';
  end if;
  raise notice 'probe: η λήψη δίνει μόνο κοινοποιημένο έγγραφο του δικού της ενοικιαστή, με τον κωδικό';
end $probe$;

-- ── Ο ιδιοκτήτης Α: μηνύματα, κοινοποίηση, επικοινωνία, φωτογραφίες ──────
reset role;
alter table storage.objects enable row level security;
grant select, delete on storage.objects to authenticated;
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
set local role authenticated;
select set_config('probe.uid', 'e2e2e2e2-0000-4000-8000-00000000000a', true);
do $probe$
declare n int; blocked boolean;
begin
  select count(*) into n from public.portal_messages;
  if n <> 2 then raise exception 'Ο Α βλέπει % μηνύματα αντί για τα 2 δικά του', n; end if;

  -- Μήνυμα στον ενοικιαστή του Β, είτε στο ακίνητο του Β είτε στο δικό του.
  blocked := false;
  begin
    insert into public.portal_messages(property_id, tenant_id, body)
      values ('e2e2e2e2-0000-4000-8000-0000000000fb', 'e2e2e2e2-0000-4000-8000-0000000000cb', 'Ξένο');
  exception when others then blocked := true;
  end;
  if not blocked then raise exception 'ΔΙΑΡΡΟΗ: ο Α έστειλε μήνυμα στην πύλη του Β'; end if;
  blocked := false;
  begin
    insert into public.portal_messages(property_id, tenant_id, body)
      values ('e2e2e2e2-0000-4000-8000-0000000000fa', 'e2e2e2e2-0000-4000-8000-0000000000cb', 'Ξένο');
  exception when others then blocked := true;
  end;
  if not blocked then raise exception 'ΔΙΑΡΡΟΗ: ο Α έγραψε μήνυμα στο σπίτι του για ενοικιαστή του Β'; end if;
  blocked := false;
  begin
    insert into public.portal_messages(user_id, property_id, tenant_id, body)
      values ('e2e2e2e2-0000-4000-8000-00000000000b', 'e2e2e2e2-0000-4000-8000-0000000000fa', 'e2e2e2e2-0000-4000-8000-0000000000ca', 'Ψεύτικο');
  exception when others then blocked := true;
  end;
  if not blocked then raise exception 'ΔΙΑΡΡΟΗ: ο Α έγραψε μήνυμα στο όνομα του Β'; end if;
  insert into public.portal_messages(property_id, tenant_id, body)
    values ('e2e2e2e2-0000-4000-8000-0000000000fa', 'e2e2e2e2-0000-4000-8000-0000000000ca', 'Δεύτερο μήνυμα');

  -- Κοινοποίηση μόνο σε ενοικιαστή του ίδιου ακινήτου.
  blocked := false;
  begin
    update public.property_documents set shared_tenant_id = 'e2e2e2e2-0000-4000-8000-0000000000cb'
     where id = 'e2e2e2e2-0000-4000-8000-0000000000d2';
  exception when others then blocked := true;
  end;
  if not blocked then raise exception 'ΔΙΑΡΡΟΗ: ο Α κοινοποίησε έγγραφο σε ενοικιαστή του Β'; end if;

  -- Ο Α δεν αλλάζει τον σύνδεσμο του Β.
  update public.portal_links set contact_shown = true, contact_kind = 'phone', contact_value = '6999999999'
   where token = 'probeportal2bbbbbbbbbbbbbbbbbbbb';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Α άλλαξε την επικοινωνία της πύλης του Β'; end if;

  -- Ανοιχτή επιλογή χωρίς τιμή δεν γράφεται.
  blocked := false;
  begin
    update public.portal_links set contact_shown = true, contact_value = '  '
     where token = 'probeportal2aaaaaaaaaaaaaaaaaaaa';
  exception when check_violation then blocked := true;
  end;
  if not blocked then raise exception 'Η πύλη δέχτηκε ανοιχτή επικοινωνία χωρίς τιμή'; end if;

  -- Το ιστορικό κουπονιών δεν διαβάζεται από τον ιδιοκτήτη.
  begin
    select count(*) into n from public.portal_token_history;
    if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο συνδεδεμένος διαβάζει % κουπόνια του ιστορικού', n; end if;
  exception when insufficient_privilege then null;
  end;

  select count(*) into n from storage.objects where bucket_id = 'maintenance-photos';
  if n <> 1 then raise exception 'Ο Α βλέπει % φωτογραφίες βλάβης αντί για 1 πριν την ανάκληση', n; end if;
  raise notice 'probe: μηνύματα και κοινοποίηση μόνο σε δικό του ενοικιαστή του ίδιου ακινήτου';
end $probe$;

-- ── Ανάκληση: το παλιό κουπόνι πεθαίνει, οι φωτογραφίες μένουν στον Α ───
-- Ίδια γραφή με το `rotate` του lib/data/portal.ts.
update public.portal_links set token = 'probeportal2aaaaaaaaaaaaaaaanew1'
 where token = 'probeportal2aaaaaaaaaaaaaaaaaaaa';
do $probe$
declare n int;
begin
  select count(*) into n from storage.objects where bucket_id = 'maintenance-photos'
     and name = 'probeportal2aaaaaaaaaaaaaaaaaaaa/old.jpg';
  if n <> 1 then raise exception 'F1: μετά την ανάκληση ο Α δεν βλέπει πια τη φωτογραφία της βλάβης'; end if;
  delete from storage.objects where bucket_id = 'maintenance-photos' and name = 'probeportal2aaaaaaaaaaaaaaaaaaaa/old.jpg';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'F1: μετά την ανάκληση ο Α δεν σβήνει τη φωτογραφία της βλάβης'; end if;
  raise notice 'probe: μετά την ανάκληση ο ιδιοκτήτης βλέπει και σβήνει τις φωτογραφίες του παλιού κουπονιού';
end $probe$;

-- Η διαγραφή λογαριασμού (erase_account, my_storage_objects) βρίσκει και το παλιό πρόθεμα.
reset role;
do $probe$
begin
  if not ('probeportal2aaaaaaaaaaaaaaaaaaaa/' = any (private.storage_prefixes('e2e2e2e2-0000-4000-8000-00000000000a'))) then
    raise exception 'F1: η διαγραφή λογαριασμού δεν θα έβρισκε τις φωτογραφίες του παλιού κουπονιού';
  end if;
  if 'probeportal2aaaaaaaaaaaaaaaaaaaa/' = any (private.storage_prefixes('e2e2e2e2-0000-4000-8000-00000000000b')) then
    raise exception 'ΔΙΑΡΡΟΗ: το παλιό κουπόνι του Α μετρά στα αρχεία του Β';
  end if;
  raise notice 'probe: η διαγραφή λογαριασμού πιάνει και τα αρχεία των αποσυρμένων κουπονιών, μόνο του ίδιου χρήστη';
end $probe$;
set local role authenticated;
-- Ο Β δεν φτάνει στο ιστορικό του Α ούτε στις φωτογραφίες του.
select set_config('probe.uid', 'e2e2e2e2-0000-4000-8000-00000000000b', true);
do $probe$
declare n int;
begin
  select count(*) into n from storage.objects where bucket_id = 'maintenance-photos' and name like 'probeportal2aaaa%';
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Β βλέπει φωτογραφίες του παλιού κουπονιού του Α'; end if;
  select count(*) into n from public.portal_messages where body like '%νερού%';
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Β βλέπει μηνύματα του Α'; end if;
  delete from public.portal_messages where user_id = 'e2e2e2e2-0000-4000-8000-00000000000a';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Β έσβησε μηνύματα του Α'; end if;
  begin
    select count(*) into n from public.portal_token_history;
    if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Β διαβάζει % κουπόνια του ιστορικού', n; end if;
  exception when insufficient_privilege then null;
  end;
  raise notice 'probe: ο Β δεν φτάνει στο ιστορικό κουπονιών, στις φωτογραφίες ή στα μηνύματα του Α';
end $probe$;

-- Το παλιό κουπόνι δεν ανοίγει τίποτα· το νέο ναι.
select set_config('request.jwt.claims', '{}', true);
select set_config('probe.uid', '', true);
set local role anon;
do $probe$
begin
  if public.get_portal_data('probeportal2aaaaaaaaaaaaaaaaaaaa', null) is not null then
    raise exception 'ΔΙΑΡΡΟΗ: το ανακλημένο κουπόνι ανοίγει ακόμη την πύλη';
  end if;
  if public.portal_meta('probeportal2aaaaaaaaaaaaaaaaaaaa') ->> 'found' = 'true' then
    raise exception 'ΔΙΑΡΡΟΗ: το ανακλημένο κουπόνι βρίσκεται ακόμη';
  end if;
  if public.get_portal_data('probeportal2aaaaaaaaaaaaaaaanew1', null) is null then
    raise exception 'Το νέο κουπόνι δεν ανοίγει την πύλη';
  end if;
end $probe$;
reset role;
set local role service_role;
do $probe$
declare j json;
begin
  j := public.portal_document_path('probeportal2aaaaaaaaaaaaaaaaaaaa', null, 'e2e2e2e2-0000-4000-8000-0000000000d1');
  if (j ->> 'ok')::boolean then raise exception 'ΔΙΑΡΡΟΗ: το ανακλημένο κουπόνι κατεβάζει έγγραφο'; end if;
end $probe$;

-- Απενεργοποιημένο ή ληγμένο κουπόνι: τίποτα.
reset role;
update public.portal_links set active = false where token = 'probeportal2aaaaaaaaaaaaaaaanew1';
set local role anon;
do $probe$
begin
  if public.get_portal_data('probeportal2aaaaaaaaaaaaaaaanew1', null) is not null then
    raise exception 'ΔΙΑΡΡΟΗ: απενεργοποιημένο κουπόνι ανοίγει την πύλη';
  end if;
end $probe$;
reset role;
update public.portal_links set active = true, expires_at = now() - interval '1 day' where token = 'probeportal2aaaaaaaaaaaaaaaanew1';
set local role anon;
do $probe$
begin
  if public.get_portal_data('probeportal2aaaaaaaaaaaaaaaanew1', null) is not null then
    raise exception 'ΔΙΑΡΡΟΗ: ληγμένο κουπόνι ανοίγει την πύλη';
  end if;
  raise notice 'probe: ανακλημένο, απενεργοποιημένο ή ληγμένο κουπόνι δεν παίρνει τίποτα από καμία συνάρτηση';
end $probe$;

-- ── Η επικοινωνία φαίνεται μόνο όταν ανοίξει ─────────────────────────────
reset role;
update public.portal_links set expires_at = null, contact_shown = true where token = 'probeportal2aaaaaaaaaaaaaaaanew1';
set local role anon;
do $probe$
declare j json;
begin
  j := public.get_portal_data('probeportal2aaaaaaaaaaaaaaaanew1', null);
  if j -> 'contact' ->> 'value' is distinct from '6900000001' or j -> 'contact' ->> 'kind' <> 'phone' then
    raise exception 'Η ανοιχτή επικοινωνία δεν φαίνεται στην πύλη: %', j -> 'contact';
  end if;
  if json_array_length(j -> 'messages') <> 2 then
    raise exception 'Το νέο μήνυμα του ιδιοκτήτη δεν έφτασε στην πύλη: %', j -> 'messages';
  end if;
  raise notice 'probe: ο τρόπος επικοινωνίας φαίνεται μόνο με ρητό άνοιγμα του ιδιοκτήτη';
end $probe$;

-- ── Ημερομηνίες κατάστασης βλάβης και επιστροφή εγγύησης ─────────────────
reset role;
do $probe$
declare r record; j json;
begin
  update public.maintenance_requests set status = 'in_progress' where title = 'Διαρροή Α';
  select in_progress_at, resolved_at into r from public.maintenance_requests where title = 'Διαρροή Α';
  if r.in_progress_at is null or r.resolved_at is not null then
    raise exception 'Η έναρξη επισκευής δεν γράφτηκε από τη βάση: %', r;
  end if;
  update public.maintenance_requests set status = 'done' where title = 'Διαρροή Α';
  select in_progress_at, resolved_at into r from public.maintenance_requests where title = 'Διαρροή Α';
  if r.in_progress_at is null or r.resolved_at is null then
    raise exception 'Η ολοκλήρωση δεν γράφτηκε από τη βάση: %', r;
  end if;
  update public.maintenance_requests set status = 'new' where title = 'Διαρροή Α';
  select in_progress_at, resolved_at into r from public.maintenance_requests where title = 'Διαρροή Α';
  if r.in_progress_at is not null or r.resolved_at is not null then
    raise exception 'Η επαναφορά σε «νέο» κράτησε ημερομηνίες: %', r;
  end if;

  update public.tenants set deposit_returned = true, deposit_return_date = date '2026-12-01', deposit_return_amount = 1250
   where id = 'e2e2e2e2-0000-4000-8000-0000000000ca';
  j := public.get_portal_data('probeportal2aaaaaaaaaaaaaaaanew1', null);
  if (j -> 'deposit' ->> 'return_amount')::numeric <> 1250 or j -> 'deposit' ->> 'return_date' <> '2026-12-01' then
    raise exception 'Η επιστροφή εγγύησης δεν φτάνει στην πύλη: %', j -> 'deposit';
  end if;
  raise notice 'probe: η βάση γράφει τις ημερομηνίες της βλάβης· η επιστροφή εγγύησης φτάνει στην πύλη';
end $probe$;

-- ── Αδέσμευτος σύνδεσμος: κανένα από τα νέα στοιχεία (αξιολόγηση #755, F5) ──
-- Σύνδεσμος χωρίς `tenant_id` ακολουθεί τον τρέχοντα ενοικιαστή για τα βασικά.
-- Ιστορικό, βλάβες, έγγραφα, εγγύηση και μηνύματα θέλουν ρητό δέσιμο.
reset role;
do $probe$
declare
  a  uuid := 'e2e2e2e2-0000-4000-8000-00000000000a';
  pc uuid := 'e2e2e2e2-0000-4000-8000-0000000000fc';
  tc uuid := 'e2e2e2e2-0000-4000-8000-0000000000cc';
  j json;
begin
  insert into public.user_properties(id, user_id, name) values (pc, a, 'Σπίτι Γ');
  update auth.users set raw_user_meta_data = '{"full_name":"Ονομα Εγγραφής"}' where id = a;
  insert into public.tenants(id, property_id, user_id, full_name, monthly_rent, lease_start, deposit_amount)
    values (tc, pc, a, 'Ενοικιαστής Γ', 500, current_date - 30, 1000);
  insert into public.rent_payments(user_id, property_id, tenant_id, period_year, period_month, amount, paid, paid_date, payment_date)
    values (a, pc, tc, 2026, 11, 777, true, date '2026-11-02', date '2026-11-02');
  insert into public.maintenance_requests(property_id, user_id, tenant_id, title, status) values (pc, a, tc, 'Βλάβη Γ', 'new');
  insert into public.property_documents(id, property_id, user_id, kind, title, file_path, file_name, shared_tenant_id)
    values ('e2e2e2e2-0000-4000-8000-0000000000d5', pc, a, 'document', 'Μισθωτήριο Γ', a || '/pc/lease-c.pdf', 'lease-c.pdf', tc);
  insert into public.portal_messages(user_id, property_id, tenant_id, body) values (a, pc, tc, 'Μήνυμα Γ');
  insert into public.portal_links(property_id, user_id, token, tenant_id) values (pc, a, 'probeportal2unbound0000000000000', null);

  j := public.get_portal_data('probeportal2unbound0000000000000', null);
  if j is null then raise exception 'Ο αδέσμευτος σύνδεσμος δεν ανοίγει καθόλου την πύλη'; end if;
  if json_array_length(j -> 'paid') <> 0 or json_array_length(j -> 'requests') <> 0
     or json_array_length(j -> 'documents') <> 0 or json_array_length(j -> 'messages') <> 0
     or (j ->> 'deposit') is not null then
    raise exception 'ΔΙΑΡΡΟΗ: αδέσμευτος σύνδεσμος δίνει τα νέα στοιχεία του τρέχοντος ενοικιαστή: %', j;
  end if;
  if (j::text) like '%777%' or (j::text) like '%Μισθωτήριο Γ%' or (j::text) like '%Μήνυμα Γ%' then
    raise exception 'ΔΙΑΡΡΟΗ: αδέσμευτος σύνδεσμος δίνει στοιχεία του Γ';
  end if;
  j := public.portal_document_path('probeportal2unbound0000000000000', null, 'e2e2e2e2-0000-4000-8000-0000000000d5');
  if (j ->> 'ok')::boolean then raise exception 'ΔΙΑΡΡΟΗ: αδέσμευτος σύνδεσμος κατεβάζει έγγραφο'; end if;

  if (j ->> 'landlord') is not null then raise exception 'ΔΙΑΡΡΟΗ: αδέσμευτος σύνδεσμος δίνει το όνομα του ιδιοκτήτη'; end if;

  -- Δεμένος, ο ίδιος σύνδεσμος δίνει τα δικά του.
  update public.portal_links set tenant_id = tc where token = 'probeportal2unbound0000000000000';
  j := public.get_portal_data('probeportal2unbound0000000000000', null);
  if json_array_length(j -> 'paid') <> 1 or json_array_length(j -> 'documents') <> 1 then
    raise exception 'Ο δεμένος σύνδεσμος δεν δίνει τα στοιχεία του ενοικιαστή του: %', j;
  end if;

  -- Ο εκμισθωτής της απόδειξης: όνομα εγγραφής, μετά προφίλ. Ποτέ email ή αριθμός.
  if (public.get_portal_data('probeportal2unbound0000000000000', null) ->> 'landlord') is distinct from 'Ονομα Εγγραφής' then
    raise exception 'Η απόδειξη της πύλης δεν ξέρει ποιος εκμισθώνει: %', j ->> 'landlord';
  end if;
  update auth.users set raw_user_meta_data = '{"full_name":"owner@example.com"}' where id = a;
  if (public.get_portal_data('probeportal2unbound0000000000000', null) ->> 'landlord') is not null then
    raise exception 'ΔΙΑΡΡΟΗ: το email του ιδιοκτήτη βγήκε ως όνομα εκμισθωτή';
  end if;
  raise notice 'probe: αδέσμευτος σύνδεσμος δεν δίνει ιστορικό, βλάβες, έγγραφα, εγγύηση ή μηνύματα· δεμένος τα δίνει';
end $probe$;

-- ── Επικοινωνία που δεν γίνεται σύνδεσμος: άρνηση από τη βάση (F2) ───────
do $probe$
declare blocked boolean := false;
begin
  begin
    update public.portal_links set contact_kind = 'phone', contact_value = 'καλέστε με', contact_shown = false
     where token = 'probeportal2unbound0000000000000';
  exception when check_violation then blocked := true;
  end;
  if not blocked then raise exception 'Η βάση δέχτηκε τηλέφωνο χωρίς ψηφία'; end if;
  blocked := false;
  begin
    update public.portal_links set contact_kind = 'email', contact_value = 'javascript:alert(1)', contact_shown = false
     where token = 'probeportal2unbound0000000000000';
  exception when check_violation then blocked := true;
  end;
  if not blocked then raise exception 'Η βάση δέχτηκε email που δεν στέκει'; end if;
  update public.portal_links set contact_kind = 'phone', contact_value = '+30 (210) 123-4567', contact_shown = true
   where token = 'probeportal2unbound0000000000000';
  raise notice 'probe: τηλέφωνο ή email που δεν γίνεται σύνδεσμος δεν γράφεται, όπως στην πύλη';
end $probe$;

-- ── Κουπόνι που αποσύρθηκε ΠΡΙΝ από τη μετανάστευση (F1) ────────────────
-- Ζει μόνο στο αίτημα βλάβης. Η συμπλήρωση το βάζει στο ιστορικό του
-- ιδιοκτήτη, οπότε οι φωτογραφίες του ξαναφαίνονται. Δεύτερη κλήση: τίποτα νέο.
do $probe$
declare n int;
begin
  insert into public.maintenance_requests(property_id, user_id, token, tenant_id, title, status)
    values ('e2e2e2e2-0000-4000-8000-0000000000fa', 'e2e2e2e2-0000-4000-8000-00000000000a', 'probeportal2retired0000000000000', 'e2e2e2e2-0000-4000-8000-0000000000ca', 'Παλιά βλάβη', 'done');
  insert into storage.objects(bucket_id, name) values ('maintenance-photos', 'probeportal2retired0000000000000/x.jpg');
  perform private.backfill_portal_token_history();
  select count(*) into n from public.portal_token_history
   where token = 'probeportal2retired0000000000000' and user_id = 'e2e2e2e2-0000-4000-8000-00000000000a';
  if n <> 1 then raise exception 'F1: το κουπόνι που αποσύρθηκε πριν από τη μετανάστευση δεν μπήκε στο ιστορικό'; end if;
  if private.backfill_portal_token_history() <> 0 then raise exception 'F1: η συμπλήρωση δεν είναι ιδιοδύναμη'; end if;
  select count(*) into n from public.portal_token_history
   where token in ('probeportal2aaaaaaaaaaaaaaaanew1', 'probeportal2bbbbbbbbbbbbbbbbbbbb');
  if n <> 0 then raise exception 'F1: η συμπλήρωση έβαλε στο ιστορικό κουπόνι που ζει ακόμη'; end if;
end $probe$;
set local role authenticated;
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
select set_config('probe.uid', 'e2e2e2e2-0000-4000-8000-00000000000a', true);
do $probe$
declare n int;
begin
  select count(*) into n from storage.objects where bucket_id = 'maintenance-photos' and name = 'probeportal2retired0000000000000/x.jpg';
  if n <> 1 then raise exception 'F1: ο ιδιοκτήτης δεν βλέπει φωτογραφία κουπονιού που αποσύρθηκε πριν από τη μετανάστευση'; end if;
  raise notice 'probe: τα κουπόνια που αποσύρθηκαν πριν από τη μετανάστευση συμπληρώνονται στο ιστορικό, μία φορά';
end $probe$;
select set_config('probe.uid', 'e2e2e2e2-0000-4000-8000-00000000000b', true);
do $probe$
declare n int;
begin
  select count(*) into n from storage.objects where bucket_id = 'maintenance-photos' and name = 'probeportal2retired0000000000000/x.jpg';
  if n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο Β βλέπει φωτογραφία παλιού κουπονιού του Α'; end if;
end $probe$;
reset role;

-- ── Διαγραφή: ο ενοικιαστής παίρνει μαζί τα μηνύματά του, ο χρήστης όλα ──
do $probe$
declare n int;
begin
  delete from public.tenants where id = 'e2e2e2e2-0000-4000-8000-0000000000c0';
  select count(*) into n from public.portal_messages where body = 'Μήνυμα στον παλιό';
  if n <> 0 then raise exception 'ΓΚΠΔ: τα μηνύματα έμειναν μετά τη διαγραφή του ενοικιαστή'; end if;
  select count(*) into n from public.property_documents
   where id = 'e2e2e2e2-0000-4000-8000-0000000000d3' and shared_tenant_id is not null;
  if n <> 0 then raise exception 'Η κοινοποίηση έμεινε δεμένη σε ενοικιαστή που σβήστηκε'; end if;
  perform public.erase_account('e2e2e2e2-0000-4000-8000-00000000000a');
  select count(*) into n from public.portal_messages where user_id = 'e2e2e2e2-0000-4000-8000-00000000000a';
  if n <> 0 then raise exception 'ΓΚΠΔ: τα μηνύματα έμειναν μετά τη διαγραφή του χρήστη'; end if;
  select count(*) into n from public.portal_token_history where user_id = 'e2e2e2e2-0000-4000-8000-00000000000a';
  if n <> 0 then raise exception 'ΓΚΠΔ: το ιστορικό κουπονιών έμεινε μετά τη διαγραφή του χρήστη'; end if;
  raise notice 'probe: η διαγραφή ενοικιαστή ή χρήστη δεν αφήνει πίσω μηνύματα, κοινοποιήσεις ή κουπόνια';
end $probe$;

rollback;
