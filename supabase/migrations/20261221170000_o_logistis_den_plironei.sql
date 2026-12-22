-- ═══════════════════════════════════════════════════════════════════════════
-- Ο ΛΟΓΙΣΤΗΣ ΔΕΝ ΠΛΗΡΩΝΕΙ: ΔΩΡΕΑΝ ΠΡΟΣΚΛΗΣΕΙΣ ΓΙΑ ΤΟ ΓΡΑΦΕΙΟ ΚΑΙ ΑΝΤΑΜΟΙΒΗ ΣΕ ΠΡΟΪΟΝ
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: Απόφαση ιδιοκτήτη 21/12/2026 (πρόγραμμα για λογιστές).
--   1. «Δωρεάν για τον λογιστή». Ο χώρος του γραφείου και οι προσκλήσεις
--      πελατών γίνονται δωρεάν για επαληθευμένο λογιστικό γραφείο. Η
--      προστασία από απάτες μένει: επαληθευμένο email, όριο ανά ημέρα, ο
--      πελάτης αποδέχεται μέσα στην εφαρμογή.
--   3. Ανταμοιβή σε προϊόν, όχι σε μετρητά, με μέτρο τους συνδεδεμένους
--      ΕΝΕΡΓΟΥΣ πελάτες. Παράδειγμα του ιδιοκτήτη: με 10 πελάτες ο λογιστής
--      παίρνει δωρεάν τις δυνατότητες του «Επαγγελματία».
--
-- ΤΙ ΗΤΑΝ. Η πρόσκληση πελατών άνοιγε μόνο σε βαθμό «Επαγγελματίας» ή στη
-- δοκιμή (20261021120000): ο λογαριασμός γραφείου, που δεν έχει πακέτο ούτε
-- οθόνη αγοράς, δεν έστελνε τίποτα και η οθόνη έκρυβε την κάρτα.
--
-- ΤΙ ΑΛΛΑΖΕΙ.
--   · Νέος τρόπος αποστολέα «firm» στην `private.accountant_invite_mode`, με
--     σειρά paid > firm > trial. Τον έχει όποιος περνά την
--     `private.firm_invites_free`: επιβεβαιωμένη διεύθυνση, ενεργό μέλος με
--     ρόλο που ενεργεί (Υπεύθυνος ή λογιστής), αποδοχή των όρων επεξεργασίας
--     από γραφείο ΚΑΙ μέλος στην τρέχουσα έκδοση και ΑΦΜ γραφείου με σωστό
--     ψηφίο ελέγχου. Το ΑΦΜ δεν είναι ταυτοποίηση· είναι δήλωση με όνομα που
--     μένει στο γραφείο και κόβει τους λογαριασμούς μιας χρήσης.
--   · Ορια του «firm» (`send_quota_rule`): `accountant_invite_firm_day` 10 ανά
--     24 ώρες (INVITE_LIMITS.freeFirmPerDay). ΚΑΙ, ώσπου να αποδεχτεί ο πρώτος
--     πελάτης του γραφείου, το ίδιο συνολικό όριο με τη δοκιμή
--     (`accountant_invite_trial_total`, 25, στον ΙΔΙΟ μετρητή του χρήστη).
--     ΓΙΑΤΙ ΚΡΑΤΙΕΤΑΙ ΤΟ ΣΥΝΟΛΙΚΟ ΟΡΙΟ ΩΣ ΤΟΝ ΠΡΩΤΟ ΠΕΛΑΤΗ. Χωρίς αυτό, ένας
--     λογαριασμός μιας χρήσης με ένα επινοημένο «γραφείο» θα έστελνε 10 τη
--     μέρα για πάντα από το δικό μας domain. Με αυτό, μετά από 25 μηνύματα
--     χωρίς κανένα «ναι» η αποστολή σταματά· ο πραγματικός λογιστής, που
--     κάποιος πελάτης του αποδέχεται τις πρώτες μέρες, δεν το συναντά ποτέ.
--     Το μετρητή τον μοιράζεται με τη δοκιμή, ώστε δοκιμή και γραφείο να μη
--     δίνουν 25 + 25.
--   · Τα υπόλοιπα της πρόσκλησης ΔΕΝ αλλάζουν: η `accountant_invite_clients`
--     μένει ως έχει (δεύτερο βήμα, επιβεβαιωμένη διεύθυνση αποστολέα, 7 ημέρες
--     πριν από νέα αποστολή στην ίδια διεύθυνση, μόνιμο «όχι», αντιρρήσεις
--     μέσω υποστήριξης, απόφαση του πελάτη μέσα στην εφαρμογή).
--   · ΑΝΤΑΜΟΙΒΗ: `private.firm_reward_earned` → η `public.user_plan_rank` δίνει
--     βαθμό «Επαγγελματίας» στα μέλη γραφείου με `firm_reward_clients()`
--     συνδεδεμένους ενεργούς πελάτες, ακριβώς όπως την ιδιότητα συνεργάτη.
--     Ανεβαίνει ΜΟΝΟ ο λογαριασμός του μέλους. Η ανάγνωση κάθε πελάτη μένει
--     στο πακέτο του ίδιου του πελάτη (scripts/guard-accountant-plan-gate.mjs):
--     καμία συνάρτηση πρόσβασης σε πελάτη δεν αλλάζει εδώ.
--
-- ΣΥΝΔΕΔΕΜΕΝΟΣ ΕΝΕΡΓΟΣ ΠΕΛΑΤΗΣ (`private.firm_linked_active_clients`):
--   σύνδεση `accountant_clients` του γραφείου, ενεργή, με τον σύνδεσμο του
--   ιδιοκτήτη ζωντανό (ίδιο token, ενεργός, μη ληγμένος)· ο ιδιοκτήτης έχει
--   τουλάχιστον ένα ακίνητο και συνδέθηκε τις τελευταίες
--   `firm_active_client_days()` ημέρες· δεν είναι μέλος του ίδιου γραφείου.
--   Κάθε ιδιοκτήτης μετρά μία φορά. Μετρήσιμο από τη βάση, χωρίς νέο πίνακα.
--
-- ΟΙ ΑΡΙΘΜΟΙ ζουν στο lib/billing/firmReward.ts και στο
-- lib/billing/inviteLimits.ts· το lib/billing/firmReward.test.ts απαιτεί να
-- είναι ίδιοι με αυτούς εδώ. Η συμπεριφορά: scripts/db/firm-free-probe.sql.
-- Κανένας νέος πίνακας· όλες οι συναρτήσεις SECURITY DEFINER με σταθερό
-- search_path.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. ΟΙ ΑΡΙΘΜΟΙ ──────────────────────────────────────────────────────────
create or replace function private.firm_reward_clients()
returns int
language sql immutable
set search_path = ''
as $$
  select 10;  -- FIRM_REWARD_CLIENTS, lib/billing/firmReward.ts
$$;

create or replace function private.firm_active_client_days()
returns int
language sql immutable
set search_path = ''
as $$
  select 90;  -- FIRM_ACTIVE_CLIENT_DAYS, lib/billing/firmReward.ts
$$;

revoke all on function private.firm_reward_clients() from public, anon, authenticated;
revoke all on function private.firm_active_client_days() from public, anon, authenticated;

-- ── 2. ΠΟΣΟΙ ΣΥΝΔΕΔΕΜΕΝΟΙ ΕΝΕΡΓΟΙ ΠΕΛΑΤΕΣ ───────────────────────────────────
create or replace function private.firm_linked_active_clients(p_firm uuid)
returns int
language sql stable security definer
set search_path = 'public', 'pg_temp'
as $$
  select count(distinct ac.owner_id)::int
    from public.accountant_clients ac
    join public.accountant_links al
      on al.user_id = ac.owner_id
     and al.active
     and al.token = ac.claimed_token
    join auth.users u on u.id = ac.owner_id
   where p_firm is not null
     and ac.firm_id = p_firm
     and ac.active
     and (al.expires_at is null or al.expires_at > now())
     and u.last_sign_in_at > now() - make_interval(days => private.firm_active_client_days())
     and exists (select 1 from public.user_properties up where up.user_id = ac.owner_id)
     and not exists (select 1 from public.firm_members m
                      where m.firm_id = p_firm and m.user_id = ac.owner_id and m.status <> 'removed');
$$;

alter function private.firm_linked_active_clients(uuid) owner to postgres;
revoke all on function private.firm_linked_active_clients(uuid) from public, anon, authenticated;

-- ── 3. Η ΑΝΤΑΜΟΙΒΗ ─────────────────────────────────────────────────────────
-- Ενεργό μέλος, όροι αποδεκτοί από γραφείο και μέλος, στόχος πιασμένος. Το
-- πρώτο `exists` κόβει φθηνά κάθε λογαριασμό που δεν είναι μέλος γραφείου
-- (μοναδικός δείκτης `firm_members_one_active_firm`), πριν από το πλήθος.
create or replace function private.firm_reward_earned(p_uid uuid)
returns boolean
language sql stable security definer
set search_path = 'public', 'pg_temp'
as $$
  select p_uid is not null
     and exists (select 1 from public.firm_members m where m.user_id = p_uid and m.status = 'active')
     and private.firm_terms_ok(p_uid)
     and private.firm_linked_active_clients(private.firm_of(p_uid)) >= private.firm_reward_clients();
$$;

alter function private.firm_reward_earned(uuid) owner to postgres;
revoke all on function private.firm_reward_earned(uuid) from public, anon, authenticated;

-- ── 4. ΤΟ ΕΠΙΠΕΔΟ ΠΡΟΣΒΑΣΗΣ ─────────────────────────────────────────────────
-- Αυτούσια από 20261206120000· προστίθεται μόνο η ανταμοιβή του γραφείου.
create or replace function public.user_plan_rank(p_uid uuid)
returns int language plpgsql stable security definer set search_path = public as $$
declare
  v_plan text; v_comp_plan text; v_comp_until timestamptz;
  v_hold_plan text; v_hold_until timestamptz;
  v_status text; v_ends timestamptz; v_past_due timestamptz;
  v_trial_used timestamptz; v_created timestamptz; v_rank int := 0;
begin
  select plan, comp_plan, comp_until, trial_used_at, hold_plan, hold_until,
         subscription_status, mor_ends_at, mor_past_due_at
    into v_plan, v_comp_plan, v_comp_until, v_trial_used, v_hold_plan, v_hold_until,
         v_status, v_ends, v_past_due
    from billing_profiles where user_id = p_uid;

  -- ΑΚΥΡΩΜΕΝΗ ΚΑΙ ΛΗΓΜΕΝΗ: ΔΕΝ ΔΙΝΕΙ ΤΙΠΟΤΑ, ΟΣΟ ΚΙ ΑΝ ΓΡΑΦΕΙ Η ΣΤΗΛΗ.
  if v_status = 'cancelled' and v_ends is not null and v_ends <= now() then
    v_plan := 'free';
  end if;

  -- ΑΠΟΤΥΧΗΜΕΝΗ ΠΛΗΡΩΜΗ ΠΕΡΑ ΑΠΟ ΤΗ ΧΑΡΗ: ΟΥΤΕ ΑΥΤΗ ΔΙΝΕΙ ΤΙΠΟΤΑ.
  if v_status = 'past_due' and v_past_due is not null
     and v_past_due + make_interval(days => public.past_due_grace_days()) <= now() then
    v_plan := 'free';
  end if;

  v_rank := greatest(v_rank, public.plan_rank(v_plan));

  -- Δωρεάν μήνες (π.χ. από σύσταση φίλου).
  if v_comp_until is not null and v_comp_until > now() then
    v_rank := greatest(v_rank, public.plan_rank(v_comp_plan));
  end if;

  -- ΥΠΟΒΑΘΜΙΣΗ ΠΟΥ ΠΕΡΙΜΕΝΕΙ ΤΗΝ ΑΝΑΝΕΩΣΗ. Μόνο όσο η συνδρομή ζει.
  if coalesce(v_plan, 'free') <> 'free'
     and v_hold_until is not null and v_hold_until > now() then
    v_rank := greatest(v_rank, public.plan_rank(v_hold_plan));
  end if;

  -- ΤΟΠΙΚΗ ΔΟΚΙΜΗ, ΜΟΝΟ ΓΙΑ ΟΠΟΙΟΝ ΔΕΝ ΠΗΡΕ ΠΟΤΕ ΔΟΚΙΜΗ ΑΠΟ ΤΟΝ ΕΜΠΟΡΟ.
  if v_trial_used is null then
    select created_at into v_created from auth.users where id = p_uid;
    -- Το μήκος από την πηγή του λογαριασμού (20261206120000): η έρευνα
    -- ιδιοκτητών δίνει `survey_trial_days()`, όλοι οι άλλοι `trial_days()`.
    if v_created is not null and v_created > now() - make_interval(days => public.trial_days_for(p_uid)) then
      v_rank := greatest(v_rank, public.plan_rank('owner'));
    end if;
  end if;

  -- Συνεργάτης → πάντα «Επαγγελματίας».
  if exists (select 1 from referral_partners rp where rp.user_id = p_uid) then
    v_rank := greatest(v_rank, public.plan_rank('agency'));
  end if;

  -- ΛΟΓΙΣΤΙΚΟ ΓΡΑΦΕΙΟ ΜΕ ΤΟΝ ΣΤΟΧΟ ΤΩΝ ΠΕΛΑΤΩΝ (20261221170000) → «Επαγγελματίας».
  -- Ανεβάζει μόνο τον ίδιο τον λογαριασμό του μέλους· τα δεδομένα κάθε πελάτη
  -- τα κρίνει πάντα το `user_plan_rank` του πελάτη.
  if private.firm_reward_earned(p_uid) then
    v_rank := greatest(v_rank, public.plan_rank('agency'));
  end if;

  return v_rank;
end;
$$;

comment on function public.user_plan_rank(uuid) is
  'Το επίπεδο πρόσβασης ενός λογαριασμού. Ακυρωμένη συνδρομή με mor_ends_at που πέρασε και past_due με mor_past_due_at παλαιότερο από past_due_grace_days() μετρούν ως free, χωρίς να περιμένουν γεγονός. Η τοπική δοκιμή ισχύει ΜΟΝΟ όσο δεν έχει σφραγιστεί το trial_used_at και κρατά trial_days_for(p_uid) ημέρες. Η κράτηση υποβάθμισης ανεβάζει μόνο λογαριασμό με ζωντανή συνδρομή. Συνεργάτης και μέλος γραφείου με τον στόχο πελατών (firm_reward_earned) έχουν τουλάχιστον «Επαγγελματίας».';

-- ── 5. ΠΟΙΟ ΓΡΑΦΕΙΟ ΣΤΕΛΝΕΙ ΔΩΡΕΑΝ ──────────────────────────────────────────
create or replace function private.firm_invites_free(p_uid uuid)
returns boolean
language sql stable security definer
set search_path = 'public', 'pg_temp'
as $$
  select p_uid is not null
     and exists (select 1 from auth.users u where u.id = p_uid and u.email_confirmed_at is not null)
     and private.firm_terms_ok(p_uid)
     and exists (
       select 1 from public.firm_members m join public.firms f on f.id = m.firm_id
        where m.user_id = p_uid and m.status = 'active'
          and m.role in ('manager', 'accountant')
          and f.kind in ('accounting', 'tax')
          and private.mydata_afm_ok(coalesce(f.afm, '')));
$$;

alter function private.firm_invites_free(uuid) owner to postgres;
revoke all on function private.firm_invites_free(uuid) from public, anon, authenticated;

-- Εχει το γραφείο του αποστολέα έστω έναν πελάτη που αποδέχτηκε; Μέχρι τότε
-- ισχύει και το συνολικό όριο. Οποιαδήποτε ενεργή σύνδεση μετρά εδώ, όχι μόνο
-- η «ενεργή» της ανταμοιβής: ο πελάτης που μόλις είπε «ναι» δεν έχει ακόμη
-- απαραίτητα ακίνητο.
create or replace function private.firm_has_client(p_uid uuid)
returns boolean
language sql stable security definer
set search_path = 'public', 'pg_temp'
as $$
  select p_uid is not null and exists (
    select 1 from public.accountant_clients ac
     where ac.firm_id = private.firm_of(p_uid) and ac.active
       and not exists (select 1 from public.firm_members m
                        where m.firm_id = ac.firm_id and m.user_id = ac.owner_id and m.status <> 'removed'));
$$;

alter function private.firm_has_client(uuid) owner to postgres;
revoke all on function private.firm_has_client(uuid) from public, anon, authenticated;

-- ── 6. ΤΑ ΟΡΙΑ ──────────────────────────────────────────────────────────────
-- Ολόκληρος ο κατάλογος, γιατί η τελευταία γραφή είναι η ισχύουσα (ως τώρα
-- 20261123100000). Νέο: `accountant_invite_firm_day`.
create or replace function public.send_quota_rule(p_kind text)
returns table (max_units int, window_span interval)
language sql immutable set search_path = public as $$
  select t.max_units, t.window_span
    from (values
      ('client_email',                  3000, interval '24 hours'),
      ('org_invite',                      20, interval '24 hours'),
      ('accountant_invite',               50, interval '24 hours'),
      ('accountant_invite_trial_day',     10, interval '24 hours'),
      ('accountant_invite_trial_total',   25, interval '3650 days'),
      ('accountant_invite_firm_day',      10, interval '24 hours'),
      ('test_notification',               10, interval '24 hours'),
      ('tester_code',                      5, interval '24 hours'),
      ('ical_preview',                    60, interval  '1 hour'),
      ('mydata_connect',                  10, interval  '1 hour')
    ) as t(kind, max_units, window_span)
   where t.kind = btrim(coalesce(p_kind, ''))
$$;

alter function public.send_quota_rule(text) owner to postgres;
revoke all     on function public.send_quota_rule(text) from public, anon;
grant  execute on function public.send_quota_rule(text) to authenticated, service_role;

-- ── 7. Ο ΤΡΟΠΟΣ ΤΟΥ ΑΠΟΣΤΟΛΕΑ ───────────────────────────────────────────────
-- Από 20261021120000, με το «firm» ανάμεσα: 'paid' (βαθμός «Επαγγελματίας»
-- εκτός δοκιμής του εμπόρου· μαζί και το μέλος γραφείου με την ανταμοιβή), 'firm'
-- (γραφείο της `firm_invites_free`), 'trial', αλλιώς κενό → plan_required.
create or replace function private.accountant_invite_mode(p_uid uuid)
 returns text
 language plpgsql stable
 security definer
 set search_path to 'public', 'pg_temp'
as $$
declare v_status text; v_trial_used timestamptz; v_created timestamptz;
begin
  if p_uid is null then return null; end if;
  select bp.subscription_status, bp.trial_used_at into v_status, v_trial_used
    from billing_profiles bp where bp.user_id = p_uid;
  if coalesce(v_status, '') <> 'on_trial' and public.user_plan_rank(p_uid) >= public.plan_rank('agency') then
    return 'paid';
  end if;
  if private.firm_invites_free(p_uid) then return 'firm'; end if;
  if v_status = 'on_trial' then return 'trial'; end if;
  if v_trial_used is null then
    select u.created_at into v_created from auth.users u where u.id = p_uid;
    if v_created is not null and v_created > now() - (public.trial_days() || ' days')::interval then
      return 'trial';
    end if;
  end if;
  return null;
end $$;

alter function private.accountant_invite_mode(uuid) owner to postgres;
revoke all on function private.accountant_invite_mode(uuid) from public, anon, authenticated;

-- ── 8. ΜΙΑ ΜΟΝΑΔΑ ΑΠΟ ΤΟ ΣΩΣΤΟ ΟΡΙΟ ─────────────────────────────────────────
-- Δοκιμή: μέρα ΚΑΙ σύνολο. Γραφείο: μέρα· και σύνολο ώσπου να αποκτήσει
-- πελάτη. Αν κόψει η μέρα, η μονάδα του συνόλου επιστρέφεται.
create or replace function private.accountant_invite_bump(p_mode text)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $$
declare v_q json; v_day text; v_capped boolean;
begin
  if p_mode = 'paid' then
    v_q := public.bump_send_quota('accountant_invite', 1, 0, interval '0');
    return coalesce((v_q ->> 'allowed')::boolean, false);
  elsif p_mode in ('trial', 'firm') then
    v_day := case p_mode when 'firm' then 'accountant_invite_firm_day' else 'accountant_invite_trial_day' end;
    v_capped := p_mode = 'trial' or not private.firm_has_client(auth.uid());
    if v_capped then
      v_q := public.bump_send_quota('accountant_invite_trial_total', 1, 0, interval '0');
      if not coalesce((v_q ->> 'allowed')::boolean, false) then return false; end if;
    end if;
    v_q := public.bump_send_quota(v_day, 1, 0, interval '0');
    if not coalesce((v_q ->> 'allowed')::boolean, false) then
      if v_capped then
        update send_quota set units = greatest(units - 1, 0)
         where user_id = auth.uid() and kind = 'accountant_invite_trial_total';
      end if;
      return false;
    end if;
    return true;
  end if;
  return false;
end $$;

alter function private.accountant_invite_bump(text) owner to postgres;
revoke all on function private.accountant_invite_bump(text) from public, anon, authenticated;

-- ── 9. Η ΟΘΟΝΗ: ΤΡΟΠΟΣ, ΟΡΙΑ ΚΑΙ ΠΟΣΑ ΕΜΕΙΝΑΝ ───────────────────────────────
create or replace function public.my_accountant_invite_allowance()
 returns json
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_mode text;
  v_day text;
  v_capped boolean := false;
  v_used_day int := 0;
  v_used_total int := 0;
  v_max_day int;
  v_max_total int;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  v_mode := private.accountant_invite_mode(v_me);
  if v_mode is null then return json_build_object('mode', null); end if;
  v_day := case v_mode when 'paid' then 'accountant_invite'
                       when 'firm' then 'accountant_invite_firm_day'
                       else 'accountant_invite_trial_day' end;
  v_capped := v_mode = 'trial' or (v_mode = 'firm' and not private.firm_has_client(v_me));
  select r.max_units into v_max_day from public.send_quota_rule(v_day) r;
  select coalesce(max(q.units) filter (where q.bucket + r.window_span > now()), 0) into v_used_day
    from send_quota q, public.send_quota_rule(v_day) r
   where q.user_id = v_me and q.kind = v_day;
  if v_capped then
    select r.max_units into v_max_total from public.send_quota_rule('accountant_invite_trial_total') r;
    select coalesce(max(q.units) filter (where q.bucket + r.window_span > now()), 0) into v_used_total
      from send_quota q, public.send_quota_rule('accountant_invite_trial_total') r
     where q.user_id = v_me and q.kind = 'accountant_invite_trial_total';
  end if;
  return json_build_object(
    'mode', v_mode, 'perDay', v_max_day, 'usedToday', v_used_day,
    'total', v_max_total, 'usedTotal', case when v_capped then v_used_total end);
end $$;

alter function public.my_accountant_invite_allowance() owner to postgres;
revoke all     on function public.my_accountant_invite_allowance() from public, anon;
grant  execute on function public.my_accountant_invite_allowance() to authenticated;

comment on function public.my_accountant_invite_allowance() is
  'Πόσες προσκλήσεις λογιστή μπορεί να στείλει ακόμη ο συνδεδεμένος: τρόπος (paid/firm/trial), όριο ημέρας, συνολικό όριο (δοκιμή, ή γραφείο χωρίς πελάτη ακόμη) και χρήση.';

-- ── 10. Η ΠΡΟΟΔΟΣ ΤΟΥ ΓΡΑΦΕΙΟΥ ΠΡΟΣ ΤΗΝ ΑΝΤΑΜΟΙΒΗ ─────────────────────────
-- Το `earned` το διαβάζει και ο πίνακας ελέγχου του μέλους για το πακέτο
-- (`effectivePlan`), οπότε δίνεται και χωρίς δεύτερο βήμα. Το πλήθος είναι
-- στοιχείο του γραφείου και, όπως κάθε στοιχείο γραφείου, θέλει δεύτερο βήμα.
create or replace function public.my_firm_reward()
 returns json
 language plpgsql stable
 security definer
 set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_firm uuid;
begin
  if v_me is null then return json_build_object('earned', false); end if;
  v_firm := private.firm_of(v_me);
  if v_firm is null then return json_build_object('earned', false, 'member', false); end if;
  return json_build_object(
    'member', true,
    'earned', private.firm_reward_earned(v_me),
    'target', private.firm_reward_clients(),
    'linked', case when private.mfa_satisfied() then private.firm_linked_active_clients(v_firm) end);
end $$;

alter function public.my_firm_reward() owner to postgres;
revoke all     on function public.my_firm_reward() from public, anon;
grant  execute on function public.my_firm_reward() to authenticated;

comment on function public.my_firm_reward() is
  'Η ανταμοιβή του λογιστικού γραφείου του συνδεδεμένου: αν την έχει, ο στόχος και (με δεύτερο βήμα) πόσους συνδεδεμένους ενεργούς πελάτες μετρά το γραφείο.';
