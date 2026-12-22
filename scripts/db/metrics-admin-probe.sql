-- ═══════════════════════════════════════════════════════════════════════════
--  ΟΙ ΜΕΤΡΗΣΕΙΣ ΤΟΥ ΔΙΑΧΕΙΡΙΣΤΗ: ΜΟΝΟ Ο ΔΙΑΧΕΙΡΙΣΤΗΣ, ΜΟΝΟ ΠΛΗΘΗ (20261221120000)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα. Μετά το rls-probe, που κάνει το
--  `auth.uid()` και το `auth.jwt()` να διαβάζουν το `probe.uid` και το
--  `request.jwt.claims`:
--   (α) ο anon δεν εκτελεί τη `metrics_admin`·
--   (β) χρήστης εκτός app_admins παίρνει 42501·
--   (γ) διαχειριστής με επαληθευμένη συσκευή χωρίς δεύτερο βήμα (aal1)
--       παίρνει 42501, όπως τον κόβει η `mfa_app_admins`·
--   (δ) διαχειριστής με aal2 παίρνει όλες τις ενότητες· τα πλήθη ακολουθούν
--       τα δεδομένα (διαφορά πριν και μετά) και η απάντηση δεν έχει κανένα
--       αναγνωριστικό ή email.
-- ═══════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP 1
reset role;
begin;

insert into auth.users(id, email) values
  ('ad000000-0000-4000-8000-00000000000a', 'boss@metrics.test'),
  ('ad000000-0000-4000-8000-00000000000b', 'user@metrics.test'),
  ('ad000000-0000-4000-8000-00000000000c', 'friend@metrics.test');
insert into public.app_admins(email) values ('boss@metrics.test');

-- ── (α) ο anon ───────────────────────────────────────────────────────────
set local role anon;
do $probe$
begin
  perform public.metrics_admin(4);
  raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο anon εκτέλεσε τη metrics_admin';
exception when insufficient_privilege then
  raise notice 'probe: ο anon δεν εκτελεί τη metrics_admin';
end $probe$;
reset role;

-- ── (β) χρήστης εκτός καταλόγου ───────────────────────────────────────────
set local role authenticated;
select set_config('probe.uid', 'ad000000-0000-4000-8000-00000000000b', true);
select set_config('request.jwt.claims', '{"aal":"aal2","email":"user@metrics.test"}', true);
do $probe$
begin
  perform public.metrics_admin(4);
  raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: χρήστης εκτός app_admins διάβασε τις μετρήσεις';
exception when insufficient_privilege then
  raise notice 'probe: χρήστης εκτός app_admins παίρνει άρνηση';
end $probe$;
reset role;

-- ── (γ) διαχειριστής με συσκευή, χωρίς δεύτερο βήμα ───────────────────────
insert into auth.mfa_factors(user_id, factor_type, status)
  values ('ad000000-0000-4000-8000-00000000000a', 'totp', 'verified');
set local role authenticated;
select set_config('probe.uid', 'ad000000-0000-4000-8000-00000000000a', true);
select set_config('request.jwt.claims', '{"aal":"aal1","email":"boss@metrics.test"}', true);
do $probe$
begin
  perform public.metrics_admin(4);
  raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: διαχειριστής χωρίς δεύτερο βήμα διάβασε τις μετρήσεις';
exception when insufficient_privilege then
  raise notice 'probe: διαχειριστής χωρίς δεύτερο βήμα παίρνει άρνηση';
end $probe$;

-- ── (δ) διαχειριστής με aal2 ──────────────────────────────────────────────
select set_config('request.jwt.claims', '{"aal":"aal2","email":"boss@metrics.test"}', true);
create temp table probe_before on commit drop as select public.metrics_admin(4) as j;
reset role;

-- Δεδομένα: τρία ανοίγματα και μία αποστολή από το TikTok, μία εγγραφή με
-- πρόσκληση που ενεργοποιήθηκε, ένα πακέτο με δωρεάν μήνες.
insert into public.signup_funnel as f (day, step, source, in_app, mobile, n)
  values ((now() at time zone 'Europe/Athens')::date, 'view', 'tiktok', true, true, 3),
         ((now() at time zone 'Europe/Athens')::date, 'sent', 'tiktok', true, true, 1)
  on conflict on constraint signup_funnel_pkey do update set n = f.n + excluded.n;
insert into public.referrals(code, referred_user_id, referrer_user_id, activated_at)
  values ('PROBE', 'ad000000-0000-4000-8000-00000000000c', 'ad000000-0000-4000-8000-00000000000b', now());
insert into public.billing_profiles(user_id, plan, comp_plan, comp_until)
  values ('ad000000-0000-4000-8000-00000000000c', 'owner', 'owner', now() + interval '30 days')
  on conflict (user_id) do update set plan = excluded.plan, comp_plan = excluded.comp_plan, comp_until = excluded.comp_until;

set local role authenticated;
create temp table probe_after on commit drop as select public.metrics_admin(4) as j;
reset role;

do $probe$
declare
  b jsonb := (select j from probe_before);
  a jsonb := (select j from probe_after);
  k text;
  n_before int; n_after int;
begin
  foreach k in array array['snapshot', 'weekly', 'value_funnel', 'signup', 'billing', 'referral'] loop
    if not a ? k then raise exception 'ΕΛΛΕΙΨΗ: λείπει η ενότητα %', k; end if;
  end loop;
  if jsonb_array_length(a->'weekly') <> 4 or jsonb_array_length(a->'referral'->'weekly') <> 4 then
    raise exception 'ΕΒΔΟΜΑΔΕΣ: ζητήθηκαν 4, ήρθαν % και %',
      jsonb_array_length(a->'weekly'), jsonb_array_length(a->'referral'->'weekly');
  end if;
  raise notice 'probe: ο διαχειριστής με δεύτερο βήμα παίρνει όλες τις ενότητες';

  select coalesce(sum((x->>'n')::int), 0) into n_before
    from jsonb_array_elements(b->'signup'->'by_source') x where x->>'source' = 'tiktok' and x->>'step' = 'view';
  select coalesce(sum((x->>'n')::int), 0) into n_after
    from jsonb_array_elements(a->'signup'->'by_source') x where x->>'source' = 'tiktok' and x->>'step' = 'view';
  if n_after - n_before <> 3 then raise exception 'ΧΩΝΙ: τα ανοίγματα του TikTok άλλαξαν κατά % αντί για 3', n_after - n_before; end if;

  if ((a->'referral'->'weekly'->0->>'invited')::int - (b->'referral'->'weekly'->0->>'invited')::int,
      (a->'referral'->'weekly'->0->>'activated')::int - (b->'referral'->'weekly'->0->>'activated')::int,
      (a->'referral'->'weekly'->0->>'paid')::int - (b->'referral'->'weekly'->0->>'paid')::int) <> (1, 1, 0) then
    raise exception 'ΠΡΟΣΚΛΗΣΕΙΣ: η εβδομάδα δεν μέτρησε μία εγγραφή, μία ενεργοποίηση, καμία πληρωμή';
  end if;
  if (a->'billing'->>'comp')::int - (b->'billing'->>'comp')::int <> 1 then
    raise exception 'ΠΑΚΕΤΑ: οι δωρεάν μήνες δεν μέτρησαν τον νέο λογαριασμό';
  end if;
  raise notice 'probe: τα πλήθη ακολουθούν τα δεδομένα (χωνί, προσκλήσεις, πακέτα)';

  if a::text ~* '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' or a::text like '%@%' then
    raise exception 'ΔΙΑΡΡΟΗ: η απάντηση έχει αναγνωριστικό ή email';
  end if;
  raise notice 'probe: η απάντηση δεν έχει αναγνωριστικό ούτε email';
end $probe$;

-- ═══════════════════════════════════════════════════════════════════════════
--  Η ΠΡΩΤΗ ΣΕΛΙΔΑ (20261222170000) ΚΑΙ ΤΟ ΚΑΝΑΛΙ ΤΩΝ ΛΟΓΙΣΤΩΝ (20261222170100)
--  Ιδια πόρτα με τη metrics_admin, μόνο πλήθη· η αποδεκτή πρόσκληση μετρά ως
--  εγγραφή με πρόσκληση και ως αποδοχή.
-- ═══════════════════════════════════════════════════════════════════════════
do $probe$
declare a jsonb := (select j from probe_after);
begin
  if not (a->'signup') ? 'by_page' then raise exception 'ΕΛΛΕΙΨΗ: λείπει η πρώτη σελίδα (by_page)'; end if;
  raise notice 'probe: η metrics_admin δίνει και την πρώτη σελίδα';
end $probe$;

set local role anon;
do $probe$
begin
  perform public.metrics_accountant_channel(30);
  raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο anon εκτέλεσε τη metrics_accountant_channel';
exception when insufficient_privilege then
  raise notice 'probe: ο anon δεν εκτελεί τη metrics_accountant_channel';
end $probe$;
reset role;

set local role authenticated;
select set_config('probe.uid', 'ad000000-0000-4000-8000-00000000000b', true);
select set_config('request.jwt.claims', '{"aal":"aal2","email":"user@metrics.test"}', true);
do $probe$
begin
  perform public.metrics_accountant_channel(30);
  raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: χρήστης εκτός app_admins διάβασε το κανάλι των λογιστών';
exception when insufficient_privilege then
  raise notice 'probe: χρήστης εκτός app_admins δεν διαβάζει το κανάλι των λογιστών';
end $probe$;
select set_config('probe.uid', 'ad000000-0000-4000-8000-00000000000a', true);
select set_config('request.jwt.claims', '{"aal":"aal2","email":"boss@metrics.test"}', true);
create temp table probe_ch_before on commit drop as select public.metrics_accountant_channel(30) as j;
reset role;

-- Ο b καλεί τον c· ο c φτιάχνει λογαριασμό μετά και δέχεται.
update auth.users set created_at = now() where id = 'ad000000-0000-4000-8000-00000000000c';
insert into public.accountant_invites(accountant_id, email, status, sent_at, answered_at, accepted_owner)
  values ('ad000000-0000-4000-8000-00000000000b', 'friend@metrics.test', 'accepted',
          now() - interval '1 day', now() - interval '1 hour', 'ad000000-0000-4000-8000-00000000000c');

set local role authenticated;
create temp table probe_ch_after on commit drop as select public.metrics_accountant_channel(30) as j;
reset role;

do $probe$
declare
  b jsonb := (select j from probe_ch_before);
  a jsonb := (select j from probe_ch_after);
  k text;
begin
  foreach k in array array['days', 'active_accountants', 'invites_sent', 'inviting_accountants', 'invites_signed_up',
                           'invites_accepted', 'invites_viewed', 'invited_signups', 'invited_paid', 'organic_signups', 'organic_paid'] loop
    if not a ? k then raise exception 'ΕΛΛΕΙΨΗ: λείπει το %', k; end if;
  end loop;
  if (a->>'days')::int <> 30 then raise exception 'ΧΩΝΙ: ζητήθηκαν 30 ημέρες, ήρθαν %', a->>'days'; end if;
  if ((a->>'invites_sent')::int - (b->>'invites_sent')::int,
      (a->>'invites_accepted')::int - (b->>'invites_accepted')::int,
      (a->>'invites_signed_up')::int - (b->>'invites_signed_up')::int,
      (a->>'invited_signups')::int - (b->>'invited_signups')::int,
      (a->>'active_accountants')::int - (b->>'active_accountants')::int) <> (1, 1, 1, 1, 1) then
    raise exception 'ΠΡΟΣΚΛΗΣΕΙΣ: η αποδεκτή πρόσκληση δεν μέτρησε σε αποστολή, αποδοχή, εγγραφή και λογιστή: % → %', b, a;
  end if;
  if (a->>'organic_signups')::int - (b->>'organic_signups')::int <> -1 then
    raise exception 'ΠΡΟΣΚΛΗΣΕΙΣ: ο προσκεκλημένος μετρά ακόμη ως οργανικός';
  end if;
  if a::text ~* '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' or a::text like '%@%' then
    raise exception 'ΔΙΑΡΡΟΗ: το κανάλι έχει αναγνωριστικό ή email';
  end if;
  raise notice 'probe: το κανάλι των λογιστών μετρά την πρόσκληση ως το τέλος, μόνο πλήθη';
end $probe$;

rollback;
