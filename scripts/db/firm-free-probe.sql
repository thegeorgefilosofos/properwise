-- ═══════════════════════════════════════════════════════════════════════════
--  Ο ΛΟΓΙΣΤΗΣ ΔΕΝ ΠΛΗΡΩΝΕΙ (20261221170000, απόφαση ιδιοκτήτη 21/12/2026)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα. Μετά το rls-probe: το `auth.uid()`
--  διαβάζει το `probe.uid`· τα δοκιμαστικά γραφεία έχουν αποδεχτεί τους όρους.
--   · γραφείο χωρίς ΑΦΜ: καμία αποστολή (plan_required)·
--   · με έγκυρο ΑΦΜ: τρόπος «firm», 10 τη μέρα, 25 συνολικά ώσπου να έρθει
--     πελάτης· οι 12 της λίστας → 10 στάλθηκαν, 2 στο όριο·
--   · μέλος με ρόλο «Συνεργάτης» ή χωρίς επιβεβαιωμένη διεύθυνση: όχι·
--   · με τον πρώτο πελάτη φεύγει το συνολικό όριο·
--   · 9 ενεργοί πελάτες: όχι ανταμοιβή· ανενεργός ή χωρίς ακίνητο δεν μετρά·
--   · 10: βαθμός «Επαγγελματίας» για το μέλος, τρόπος «paid»· ο βαθμός των
--     πελατών δεν αλλάζει.
--   · η εβδομαδιαία σύνοψη (20261222100000, απόφαση ιδιοκτήτη 22/12/2026): ο
--     ρόλος υπηρεσίας διαβάζει την ανταμοιβή του μέλους με τη
--     `firm_reward_for`· anon και authenticated δεν την καλούν.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
do $probe$
declare
  m  uuid := 'fe000000-0000-4000-8000-0000000000a1';   -- Υπεύθυνος
  s  uuid := 'fe000000-0000-4000-8000-0000000000a2';   -- Συνεργάτης
  u  uuid := 'fe000000-0000-4000-8000-0000000000a3';   -- λογιστής χωρίς επιβεβαίωση
  f  uuid := 'fe000000-0000-4000-8000-00000000ff01';
  old timestamptz := now() - interval '400 days';
  o  uuid;
  i  int;
  res json;
  sent int;
  refused boolean;
begin
  insert into auth.users(id, email, email_confirmed_at, created_at) values
    (m, 'm@free.test', now(), old), (s, 's@free.test', now(), old), (u, 'u@free.test', null, old);
  insert into public.billing_profiles(user_id, profile_type, plan, trial_used_at) values
    (m, 'professional', 'free', old), (s, 'professional', 'free', old), (u, 'professional', 'free', old)
  on conflict (user_id) do update set plan = 'free', trial_used_at = excluded.trial_used_at;
  insert into public.firms(id, name, kind, created_by) values (f, 'Γραφείο Δοκιμής', 'accounting', m);
  insert into public.firm_members(firm_id, user_id, email, role, status, joined_at, firm_only) values
    (f, m, 'm@free.test', 'manager', 'active', now(), true),
    (f, s, 's@free.test', 'associate', 'active', now(), true),
    (f, u, 'u@free.test', 'accountant', 'active', now(), true);

  -- Δώδεκα ιδιοκτήτες: ακίνητο, σύνδεσμος, είσοδος σήμερα. Ο 11ος χωρίς
  -- ακίνητο, ο 12ος με τελευταία είσοδο πριν από 100 ημέρες.
  for i in 1..12 loop
    o := ('fe000000-0000-4000-8000-0000000001' || lpad(i::text, 2, '0'))::uuid;
    insert into auth.users(id, email, email_confirmed_at, last_sign_in_at) values
      (o, 'o' || i || '@free.test', now(), case when i = 12 then now() - interval '100 days' else now() end);
    if i <> 11 then
      insert into public.user_properties(user_id, name) values (o, 'Ακίνητο ' || i);
    end if;
    insert into public.accountant_links(user_id, token, active) values (o, 'free-probe-' || i, true);
  end loop;

  perform set_config('probe.uid', m::text, true);

  -- ── 1. Χωρίς ΑΦΜ: τίποτα ───────────────────────────────────────────────
  if private.accountant_invite_mode(m) is not null then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: γραφείο χωρίς ΑΦΜ στέλνει (τρόπος %)', private.accountant_invite_mode(m);
  end if;
  begin
    perform public.accountant_invite_clients(array['x@free.test']);
    refused := false;
  exception when insufficient_privilege then refused := true;
  end;
  if not refused then raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: πρόσκληση χωρίς ΑΦΜ γραφείου'; end if;
  raise notice 'probe: γραφείο χωρίς έγκυρο ΑΦΜ δεν στέλνει';

  update public.firms set afm = '123456789' where id = f;   -- λάθος ψηφίο ελέγχου
  if private.accountant_invite_mode(m) is not null then raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ΑΦΜ με λάθος ψηφίο ελέγχου'; end if;

  -- ── 2. Με έγκυρο ΑΦΜ: «firm», 10 τη μέρα, 25 συνολικά ──────────────────
  update public.firms set afm = '094014201' where id = f;
  if private.accountant_invite_mode(m) is distinct from 'firm' then
    raise exception 'ΑΠΩΛΕΙΑ: το γραφείο με ΑΦΜ και όρους δεν στέλνει (τρόπος %)', private.accountant_invite_mode(m);
  end if;
  res := public.my_accountant_invite_allowance();
  if (res->>'mode') <> 'firm' or (res->>'perDay')::int <> 10 or (res->>'total')::int <> 25 then
    raise exception 'ΟΡΙΟ: λάθος όρια γραφείου: %', res;
  end if;
  res := public.accountant_invite_clients(array(select 'c' || g || '@free.test' from generate_series(1, 12) g));
  select count(*) filter (where e->>'status' = 'sent') into sent from json_array_elements(res) e;
  if sent <> 10 or (select count(*) from json_array_elements(res) e where e->>'status' = 'rate_limited') <> 2 then
    raise exception 'ΟΡΙΟ: 12 διευθύνσεις έδωσαν % αποστολές: %', sent, res;
  end if;
  if (select units from public.send_quota where user_id = m and kind = 'accountant_invite_trial_total') <> 10 then
    raise exception 'ΟΡΙΟ: το συνολικό όριο δεν μέτρησε ή δεν επέστρεψε τις μονάδες της ημέρας';
  end if;
  raise notice 'probe: γραφείο με ΑΦΜ και όρους στέλνει 10 τη μέρα και μετρά στο συνολικό όριο';

  -- ── 3. Συνεργάτης ή χωρίς επιβεβαίωση: όχι ─────────────────────────────
  if private.firm_invites_free(s) or private.firm_invites_free(u) then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: συνεργάτης ή ανεπιβεβαίωτη διεύθυνση στέλνει δωρεάν';
  end if;
  raise notice 'probe: ο συνεργάτης και η ανεπιβεβαίωτη διεύθυνση δεν στέλνουν δωρεάν';

  -- ── 4. Ο πρώτος πελάτης βγάζει το συνολικό όριο ────────────────────────
  insert into public.accountant_clients(accountant_id, owner_id, claimed_token, firm_id)
    values (m, 'fe000000-0000-4000-8000-000000000101', 'free-probe-1', f);
  res := public.my_accountant_invite_allowance();
  if res->>'total' is not null then raise exception 'ΟΡΙΟ: με πελάτη μένει το συνολικό όριο: %', res; end if;

  -- ── 5. Η ανταμοιβή ─────────────────────────────────────────────────────
  for i in 2..12 loop
    if i = 10 then continue; end if;   -- ο 10ος έρχεται τελευταίος
    insert into public.accountant_clients(accountant_id, owner_id, claimed_token, firm_id)
      values (m, ('fe000000-0000-4000-8000-0000000001' || lpad(i::text, 2, '0'))::uuid, 'free-probe-' || i, f);
  end loop;
  -- 1..9 ενεργοί· ο 11 χωρίς ακίνητο και ο 12 ανενεργός δεν μετρούν.
  if private.firm_linked_active_clients(f) <> 9 then
    raise exception 'ΑΝΤΑΜΟΙΒΗ: μετρήθηκαν % αντί για 9 ενεργούς', private.firm_linked_active_clients(f);
  end if;
  if private.firm_reward_earned(m) or public.user_plan_rank(m) >= public.plan_rank('agency') then
    raise exception 'ΑΝΤΑΜΟΙΒΗ: δόθηκε με 9 ενεργούς πελάτες';
  end if;
  insert into public.accountant_clients(accountant_id, owner_id, claimed_token, firm_id)
    values (m, 'fe000000-0000-4000-8000-000000000110', 'free-probe-10', f);
  if not private.firm_reward_earned(m) or public.user_plan_rank(m) < public.plan_rank('agency')
     or public.user_plan_rank(s) < public.plan_rank('agency') then
    raise exception 'ΑΝΤΑΜΟΙΒΗ: δεν δόθηκε στα μέλη με 10 ενεργούς πελάτες';
  end if;
  if private.accountant_invite_mode(m) is distinct from 'paid' then
    raise exception 'ΑΝΤΑΜΟΙΒΗ: το μέλος με ανταμοιβή δεν στέλνει ως επαγγελματίας';
  end if;
  if public.user_plan_rank('fe000000-0000-4000-8000-000000000101') >= public.plan_rank('agency') then
    raise exception 'ΔΙΑΡΡΟΗ: ο πελάτης πήρε τον βαθμό του γραφείου';
  end if;
  res := public.my_firm_reward();
  if not (res->>'earned')::boolean or (res->>'linked')::int <> 10 or (res->>'target')::int <> 10 then
    raise exception 'ΑΝΤΑΜΟΙΒΗ: η οθόνη διαβάζει %', res;
  end if;
  raise notice 'probe: με 10 συνδεδεμένους ενεργούς πελάτες τα μέλη έχουν «Επαγγελματίας», οι πελάτες όχι';

  -- ── 6. Ο πελάτης ανακαλεί: η ανταμοιβή φεύγει ──────────────────────────
  update public.accountant_links set active = false where token = 'free-probe-10';
  if private.firm_reward_earned(m) then raise exception 'ΑΝΤΑΜΟΙΒΗ: έμεινε μετά την ανάκληση του συνδέσμου'; end if;
  raise notice 'probe: η ανάκληση ενός συνδέσμου κατεβάζει το γραφείο κάτω από τον στόχο';

  -- ── 7. Ξένος: τίποτα ───────────────────────────────────────────────────
  perform set_config('probe.uid', 'fe000000-0000-4000-8000-000000000102', true);
  res := public.my_firm_reward();
  if coalesce((res->>'member')::boolean, false) or (res->>'earned')::boolean then
    raise exception 'ΔΙΑΡΡΟΗ: ο πελάτης βλέπει την ανταμοιβή του γραφείου: %', res;
  end if;
  raise notice 'probe: ο πελάτης δεν βλέπει τίποτα του γραφείου';

  -- ── 8. Η εβδομαδιαία σύνοψη, με τον ρόλο υπηρεσίας ─────────────────────
  update public.accountant_links set active = true where token = 'free-probe-10';
  if has_function_privilege('anon', 'public.firm_reward_for(uuid)', 'execute')
     or has_function_privilege('authenticated', 'public.firm_reward_for(uuid)', 'execute') then
    raise exception 'ΔΙΑΡΡΟΗ: η firm_reward_for καλείται από ρόλο πελάτη';
  end if;
  execute 'set local role service_role';
  if public.firm_reward_for(m) is not true or public.firm_reward_for(s) is not true then
    raise exception 'ΑΝΤΑΜΟΙΒΗ: ο ρόλος υπηρεσίας δεν βλέπει την ανταμοιβή των μελών';
  end if;
  if public.firm_reward_for('fe000000-0000-4000-8000-000000000101') is not false or public.firm_reward_for(null) is not false then
    raise exception 'ΔΙΑΡΡΟΗ: η firm_reward_for δίνει ανταμοιβή σε πελάτη ή σε κανέναν';
  end if;
  execute 'reset role';
  begin
    execute 'set local role authenticated';
    perform public.firm_reward_for(m);
    refused := false;
  exception when insufficient_privilege then refused := true;
  end;
  execute 'reset role';
  if not refused then raise exception 'ΔΙΑΡΡΟΗ: ο συνδεδεμένος ρωτά την ανταμοιβή άλλου'; end if;
  begin
    execute 'set local role anon';
    perform public.firm_reward_for(m);
    refused := false;
  exception when insufficient_privilege then refused := true;
  end;
  execute 'reset role';
  if not refused then raise exception 'ΔΙΑΡΡΟΗ: ο ανώνυμος ρωτά την ανταμοιβή μέλους'; end if;
  raise notice 'probe: η σύνοψη (ρόλος υπηρεσίας) βλέπει την ανταμοιβή· anon και authenticated όχι';
end
$probe$;
rollback;
