-- ═══════════════════════════════════════════════════════════════════════════
--  ΟΙ ΔΙΟΡΘΩΣΕΙΣ ΦΤΑΝΟΥΝ ΣΕ ΟΣΟΥΣ ΑΦΟΡΟΥΝ, ΜΙΑ ΦΟΡΑ (20261222130000, 20261222140000, 20261227150000, 20261227160000)
-- ─────────────────────────────────────────────────────────────────────────
--  «Αν βρεθεί λάθος δικό μας, το διορθώνουμε και σε ειδοποιούμε.» Εδώ, σε
--  πραγματικό Postgres και σε κλώνο (scripts/db-replay.sh), γιατί γράφει:
--   · δικαιώματα: ο anon τίποτα· ο συνδεδεμένος διαβάζει τις διορθώσεις και
--     γράφει ΜΟΝΟ τη δική του ανάγνωση· γράφει μόνο ο ρόλος υπηρεσίας·
--   · ποιος βλέπει ποια: ΕΝΦΙΑ όποιος έχει ακίνητο, φόρο ενοικίων όποιος
--     νοικιάζει, βραχυχρόνια όποιος έχει βραχυχρόνια, δάνεια όποιος έχει δάνειο,
--     τις γενικές όλοι· όχι διόρθωση από πριν την εγγραφή του· όχι όσες έκλεισε·
--   · email: τίποτα όσο ο ιδιοκτήτης δεν έχει ανοίξει το `emails_live`·
--     ένα ανά διόρθωση και χρήστη, υπηρεσιακό, μόνο σε επιβεβαιωμένη
--     διεύθυνση· δεύτερη εκτέλεση δεν βάζει τίποτα· όποιος την έκλεισε ήδη
--     στην εφαρμογή δεν παίρνει email· το κλειδί δεν το σβήνει ο καθαρισμός.
-- ═══════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP on

create or replace function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('probe.uid', true), '')::uuid $$;

reset role;
begin;
do $probe$
declare
  p  uuid := 'c0c0c0c0-0000-4000-8000-000000000001';  -- ακίνητο σε μακροχρόνια, με ενοικιαστή
  s  uuid := 'c0c0c0c0-0000-4000-8000-000000000002';  -- ακίνητο σε βραχυχρόνια
  n  uuid := 'c0c0c0c0-0000-4000-8000-000000000003';  -- χωρίς ακίνητο
  l  uuid := 'c0c0c0c0-0000-4000-8000-000000000004';  -- μόνο δάνειο
  late uuid := 'c0c0c0c0-0000-4000-8000-000000000005'; -- γράφτηκε μετά τις διορθώσεις
  u  uuid := 'c0c0c0c0-0000-4000-8000-000000000006';  -- ανεπιβεβαίωτη διεύθυνση
  d  uuid := 'c0c0c0c0-0000-4000-8000-000000000007';  -- διαγραμμένος
  c_enfia uuid := 'c1c1c1c1-0000-4000-8000-000000000001';
  c_rent  uuid := 'c1c1c1c1-0000-4000-8000-000000000002';
  c_str   uuid := 'c1c1c1c1-0000-4000-8000-000000000003';
  c_loan  uuid := 'c1c1c1c1-0000-4000-8000-000000000004';
  c_dl    uuid := 'c1c1c1c1-0000-4000-8000-000000000005';
  c_old   uuid := 'c1c1c1c1-0000-4000-8000-000000000006';  -- πριν από τρία χρόνια
  got text; want text; v_n int; v_again int; err text;
begin
  -- ── Δικαιώματα ──────────────────────────────────────────────────────────
  if not (select relrowsecurity from pg_class where oid = 'public.corrections'::regclass)
     or not (select relrowsecurity from pg_class where oid = 'public.correction_reads'::regclass) then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: πίνακας διορθώσεων χωρίς RLS';
  end if;
  if has_table_privilege('anon', 'public.corrections', 'select')
     or has_table_privilege('anon', 'public.correction_reads', 'select')
     or has_table_privilege('anon', 'public.correction_reads', 'insert') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο anon διαβάζει ή γράφει διορθώσεις';
  end if;
  if has_table_privilege('authenticated', 'public.corrections', 'insert')
     or has_table_privilege('authenticated', 'public.corrections', 'update')
     or has_table_privilege('authenticated', 'public.corrections', 'delete') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο συνδεδεμένος γράφει διορθώσεις';
  end if;
  if has_table_privilege('authenticated', 'public.correction_reads', 'update')
     or has_table_privilege('authenticated', 'public.correction_reads', 'delete') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο συνδεδεμένος αλλάζει ή σβήνει ίχνος ανάγνωσης';
  end if;
  if not has_table_privilege('authenticated', 'public.corrections', 'select')
     or not has_table_privilege('authenticated', 'public.correction_reads', 'insert') then
    raise exception 'ΔΙΟΡΘΩΣΕΙΣ: ο συνδεδεμένος δεν διαβάζει διορθώσεις ή δεν κλείνει τη δική του';
  end if;
  if has_function_privilege('anon', 'public.my_corrections()', 'execute')
     or not has_function_privilege('authenticated', 'public.my_corrections()', 'execute') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: λάθος δικαίωμα στην my_corrections';
  end if;
  if has_function_privilege('anon', 'public.correction_notice_enqueue()', 'execute')
     or has_function_privilege('authenticated', 'public.correction_notice_enqueue()', 'execute') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο πελάτης βάζει email στην ουρά';
  end if;
  raise notice 'probe: διορθώσεις με RLS· γράφει μόνο η υπηρεσία, ο χρήστης μόνο τη δική του ανάγνωση';

  -- ── Οι λογαριασμοί και οι διορθώσεις ────────────────────────────────────
  insert into auth.users (id, email, email_confirmed_at, created_at, deleted_at) values
    (p, 'p@diorthosi.test', now(), now() - interval '60 days', null),
    (s, 's@diorthosi.test', now(), now() - interval '60 days', null),
    (n, 'n@diorthosi.test', now(), now() - interval '60 days', null),
    (l, 'l@diorthosi.test', now(), now() - interval '60 days', null),
    (late, 'late@diorthosi.test', now(), now() - interval '1 hour', null),
    (u, 'u@diorthosi.test', null, now() - interval '60 days', null),
    (d, 'd@diorthosi.test', now(), now() - interval '60 days', now() - interval '1 day');
  insert into public.user_properties (user_id, name, rental_mode, status_detail) values
    (p, 'Μακροχρόνια', 'long_term', 'rented'),
    (s, 'Βραχυχρόνια', 'short_term', 'seasonal'),
    (late, 'Νέο', 'long_term', 'rented'),
    (u, 'Ανεπιβεβαίωτου', 'long_term', 'rented'),
    (d, 'Διαγραμμένου', 'long_term', 'rented');
  insert into public.tenants (user_id, full_name) values (p, 'Ενοικιαστής');
  insert into public.loans (user_id) values (l);

  -- Οι πραγματικές διορθώσεις των μεταβάσεων δεν μετρούν στα αναμενόμενα (η συναλλαγή αναιρείται).
  delete from public.corrections;
  -- Τα ακίνητα υπήρχαν πριν από τη διόρθωση· αυτό που μπήκε μετά δεν είδε ποτέ λάθος ποσό (20261230236000).
  update public.user_properties set created_at = now() - interval '50 days' where user_id in (p, s, n, l, u, d);
  insert into public.corrections (id, published_at, area, summary_el, summary_en, source, source_url, created_by) values
    (c_enfia, now() - interval '2 days', 'enfia', 'Ο ΕΝΦΙΑ οικοπέδου διορθώθηκε.', 'Plot ENFIA was corrected.', 'ν. 4223/2013', 'https://www.aade.gr/', 'probe'),
    (c_rent,  now() - interval '2 days', 'rent_tax', 'Η κλίμακα ενοικίων διορθώθηκε.', 'Rental brackets were corrected.', 'ν. 5246/2025', null, 'probe'),
    (c_str,   now() - interval '2 days', 'short_term', 'Το τέλος ανθεκτικότητας διορθώθηκε.', 'The resilience fee was corrected.', 'ν. 5073/2023', null, 'probe'),
    (c_loan,  now() - interval '2 days', 'loans', 'Το όριο εισοδήματος διορθώθηκε.', 'The income limit was corrected.', 'ΚΥΑ', null, 'probe'),
    (c_dl,    now() - interval '2 days', 'deadlines', 'Η προθεσμία του Ε2 διορθώθηκε.', 'The E2 deadline was corrected.', 'ΑΑΔΕ', null, 'probe'),
    (c_old,   now() - interval '3 years', 'deadlines', 'Παλιά διόρθωση προθεσμίας.', 'An old deadline correction.', 'ΑΑΔΕ', null, 'probe');

  begin
    insert into public.corrections (area, summary_el, summary_en, source, created_by)
    values ('weather', 'Άγνωστη περιοχή κανόνα.', 'Unknown rule area.', 'x', 'probe');
    raise exception 'ΔΙΟΡΘΩΣΕΙΣ: περιοχή εκτός λίστας πέρασε τον περιορισμό';
  exception when check_violation then null;
  end;
  begin
    insert into public.corrections (area, summary_el, summary_en, source, source_url, created_by)
    values ('enfia', 'Σύνδεσμος που δεν είναι https.', 'A link that is not https.', 'x', 'javascript:alert(1)', 'probe');
    raise exception 'ΔΙΟΡΘΩΣΕΙΣ: σύνδεσμος πηγής χωρίς https πέρασε τον περιορισμό';
  exception when check_violation then null;
  end;
  update public.corrections set source_en = 'Law 4223/2013' where id = c_enfia;
  -- Προεπιλογή: καμία διόρθωση δεν φεύγει με email (20261227150000).
  if exists (select 1 from public.corrections where send_email) then raise exception 'ΔΙΟΡΘΩΣΕΙΣ: διόρθωση με email χωρίς ρητή επιλογή'; end if;
  begin
    update public.corrections set source_en = '   ' where id = c_rent;
    raise exception 'ΔΙΟΡΘΩΣΕΙΣ: κενή αγγλική πηγή πέρασε τον περιορισμό';
  exception when check_violation then null;
  end;
  raise notice 'probe: οι περιορισμοί κόβουν άγνωστη περιοχή, σύνδεσμο χωρίς https και κενή αγγλική πηγή';

  -- ── Ποιος βλέπει ποια, ως ο ίδιος ───────────────────────────────────────
  perform set_config('probe.uid', p::text, true);
  set local role authenticated;
  select string_agg(area, ',' order by area) into got from public.my_corrections();
  want := 'deadlines,enfia,rent_tax';
  if got is distinct from want then raise exception 'ΔΙΟΡΘΩΣΕΙΣ: ο ιδιοκτήτης μακροχρόνιας βλέπει «%», όχι «%»', got, want; end if;
  -- Η αγγλική πηγή διαβάζεται από τον πίνακα (20261222140000): η my_corrections
  -- κρατά το σχήμα της, ώστε να ξανατρέχει στο staging χωρίς 42P13.
  select c.source_en into got from public.corrections c where c.id = c_enfia;
  if got is distinct from 'Law 4223/2013' then raise exception 'ΔΙΟΡΘΩΣΕΙΣ: ο συνδεδεμένος δεν διαβάζει την αγγλική πηγή (%)', got; end if;

  perform set_config('probe.uid', s::text, true);
  select string_agg(area, ',' order by area) into got from public.my_corrections();
  want := 'deadlines,enfia,rent_tax,short_term';
  if got is distinct from want then raise exception 'ΔΙΟΡΘΩΣΕΙΣ: ο ιδιοκτήτης βραχυχρόνιας βλέπει «%», όχι «%»', got, want; end if;

  perform set_config('probe.uid', n::text, true);
  select string_agg(area, ',' order by area) into got from public.my_corrections();
  want := 'deadlines';
  if got is distinct from want then raise exception 'ΔΙΟΡΘΩΣΕΙΣ: ο χρήστης χωρίς ακίνητο βλέπει «%», όχι «%»', got, want; end if;

  perform set_config('probe.uid', l::text, true);
  select string_agg(area, ',' order by area) into got from public.my_corrections();
  want := 'deadlines,loans';
  if got is distinct from want then raise exception 'ΔΙΟΡΘΩΣΕΙΣ: ο χρήστης με δάνειο βλέπει «%», όχι «%»', got, want; end if;

  perform set_config('probe.uid', late::text, true);
  select string_agg(area, ',' order by area) into got from public.my_corrections();
  if got is not null then raise exception 'ΔΙΟΡΘΩΣΕΙΣ: νέος λογαριασμός βλέπει διόρθωση από πριν την εγγραφή του (%)', got; end if;
  raise notice 'probe: ο καθένας βλέπει μόνο όσες τον αφορούν, όχι από πριν την εγγραφή του';

  -- ── Το «Εντάξει» γράφει τη δική του ανάγνωση, όχι ξένη ──────────────────
  perform set_config('probe.uid', p::text, true);
  insert into public.correction_reads (correction_id) values (c_enfia);
  select string_agg(area, ',' order by area) into got from public.my_corrections();
  if got is distinct from 'deadlines,rent_tax' then raise exception 'ΔΙΟΡΘΩΣΕΙΣ: η κλεισμένη ξαναφαίνεται (%)', got; end if;
  -- Δεύτερο «Εντάξει» (δεύτερη καρτέλα): χωρίς σφάλμα.
  insert into public.correction_reads (correction_id) values (c_enfia) on conflict do nothing;
  begin
    insert into public.correction_reads (user_id, correction_id) values (n, c_dl);
    raise exception 'ΔΙΑΡΡΟΗ: ο χρήστης έγραψε ανάγνωση για άλλον';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.corrections (area, summary_el, summary_en, source, created_by)
    values ('enfia', 'Διόρθωση από τον πελάτη.', 'Correction from the client.', 'x', 'client');
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο συνδεδεμένος έγραψε διόρθωση';
  exception when insufficient_privilege then null;
  end;
  perform set_config('probe.uid', n::text, true);
  select count(*) into v_n from public.correction_reads;
  if v_n <> 0 then raise exception 'ΔΙΑΡΡΟΗ: ο χρήστης βλέπει % ξένες αναγνώσεις', v_n; end if;
  reset role;
  perform set_config('probe.uid', '', true);
  raise notice 'probe: το «Εντάξει» κλείνει μόνο τη δική του, μία φορά';

  -- ── Email: τίποτα πριν ανοίξει ο ιδιοκτήτης τα email ─────────────────────
  -- Η πρώτη πραγματική διόρθωση δεν γράφει σε κανέναν όσο το `emails_live` δεν
  -- είναι '1', παρότι είναι συναλλακτική (το trial_ending μένει ως έχει).
  delete from public.cron_secrets where name = 'emails_live';
  v_n := public.correction_notice_enqueue();
  if v_n <> 0 or exists (select 1 from public.email_outbox where copy_id = 'correction_notice') then
    raise exception 'ΔΙΟΡΘΩΣΕΙΣ: email μπήκε στην ουρά χωρίς emails_live (%)', v_n;
  end if;
  insert into public.cron_secrets (name, secret) values ('emails_live', '0');
  v_n := public.correction_notice_enqueue();
  if v_n <> 0 then raise exception 'ΔΙΟΡΘΩΣΕΙΣ: email μπήκε στην ουρά με emails_live = 0 (%)', v_n; end if;
  update public.cron_secrets set secret = '1' where name = 'emails_live';
  raise notice 'probe: κανένα email διόρθωσης πριν ανοίξει το emails_live';

  -- ── Email: μόνο όσες το ζητούν ρητά ─────────────────────────────────────
  v_n := public.correction_notice_enqueue();
  if v_n <> 0 or exists (select 1 from public.email_outbox where copy_id = 'correction_notice') then
    raise exception 'ΔΙΟΡΘΩΣΕΙΣ: email χωρίς send_email (%)', v_n;
  end if;
  update public.corrections set send_email = true;
  raise notice 'probe: χωρίς send_email καμία διόρθωση δεν μπαίνει στην ουρά';

  -- ── Email: ένα ανά διόρθωση και χρήστη, ποτέ δεύτερο ────────────────────
  v_n := public.correction_notice_enqueue();
  select string_agg(split_part(o.to_email, '@', 1) || ':' || c.area, ',' order by o.to_email, c.area) into got
    from public.email_outbox o
    join public.corrections c on o.dedup_key like 'correction_notice:' || c.id || ':%'
   where o.copy_id = 'correction_notice';
  -- Ο p έκλεισε ήδη τον ΕΝΦΙΑ στην εφαρμογή: ειδοποιήθηκε, δεν παίρνει email γι' αυτόν.
  want := 'l:deadlines,l:loans,n:deadlines,p:deadlines,p:rent_tax,s:deadlines,s:enfia,s:rent_tax,s:short_term';
  if got is distinct from want then raise exception E'ΔΙΟΡΘΩΣΕΙΣ: η ουρά έχει\n    «%»\n  αντί για\n    «%»', got, want; end if;
  if v_n <> 9 then raise exception 'ΔΙΟΡΘΩΣΕΙΣ: η enqueue επέστρεψε % αντί για 9', v_n; end if;
  if exists (select 1 from public.email_outbox where copy_id = 'correction_notice' and category <> 'transactional') then
    raise exception 'ΔΙΟΡΘΩΣΕΙΣ: η ειδοποίηση διόρθωσης μπήκε ως εμπορική ή κρατημένη';
  end if;
  if exists (select 1 from public.email_outbox where copy_id = 'correction_notice'
              and (params->>'summaryEl' is null or params->>'summaryEn' is null or params->>'area' is null)) then
    raise exception 'ΔΙΟΡΘΩΣΕΙΣ: το email δεν έχει την περίληψη και στις δύο γλώσσες';
  end if;

  if (select params->>'sourceEn' from public.email_outbox
       where copy_id = 'correction_notice' and dedup_key like 'correction_notice:' || c_enfia || ':%' limit 1) is distinct from 'Law 4223/2013' then
    raise exception 'ΔΙΟΡΘΩΣΕΙΣ: το email δεν έχει την αγγλική πηγή';
  end if;

  v_again := public.correction_notice_enqueue();
  if v_again <> 0 then raise exception 'ΔΙΠΛΟ EMAIL: η δεύτερη εκτέλεση έβαλε % ακόμη', v_again; end if;
  -- Ούτε μετά την αποστολή ούτε αφού ο χρήστης κλείσει τη γραμμή στην εφαρμογή.
  update public.email_outbox set status = 'sent' where copy_id = 'correction_notice';
  insert into public.correction_reads (user_id, correction_id) values (s, c_str);
  v_again := public.correction_notice_enqueue();
  if v_again <> 0 then raise exception 'ΔΙΠΛΟ EMAIL: μετά την αποστολή μπήκαν % ακόμη', v_again; end if;
  -- Ο καθαρισμός των 400 ημερών σβήνει μόνο κλειδιά περιόδου (20261116172000)·
  -- το κλειδί της διόρθωσης δεν μοιάζει με περίοδο, άρα κρατά το «μία φορά».
  if exists (select 1 from public.email_outbox where copy_id = 'correction_notice'
              and (dedup_key ~ ':[0-9]{4}(-[0-9]{1,2})?$' or dedup_key ~ ':[0-9]{4}-[0-9]{2}-[0-9]{2}$')) then
    raise exception 'ΔΙΠΛΟ EMAIL: το κλειδί της διόρθωσης μοιάζει με περίοδο και θα σβηστεί';
  end if;
  raise notice 'probe: ένα υπηρεσιακό email ανά διόρθωση και χρήστη· δεύτερη εκτέλεση, τίποτα';
end $probe$;
rollback;
