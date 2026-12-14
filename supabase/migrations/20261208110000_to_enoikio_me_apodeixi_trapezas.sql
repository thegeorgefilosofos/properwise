-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΕΝΟΙΚΙΟ ΜΕ ΑΠΟΔΕΙΞΗ ΤΡΑΠΕΖΑΣ: ΛΟΓΑΡΙΑΣΜΟΣ ΕΙΣΠΡΑΞΗΣ ΚΑΙ ΑΝΤΙΣΤΟΙΧΙΣΕΙΣ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ. Το άρθρο 210 ν.5222/2025 (περ. ιζ' άρθρου 23 και παρ. 5 άρθρου 39
-- ΚΦΕ) θέλει το μίσθωμα να πληρώνεται σε λογαριασμό του εκμισθωτή· ισχύει από
-- 1/7/2027 κατά την Α.1187/2026 (ΦΕΚ Β' 5590/17-9-2026). Πηγές:
-- https://www.taxheaven.gr/law/5222/2025/arthro/210 και
-- https://www.e-nomothesia.gr/kat-oikonomia/apophase-aade-1187-2026.html
-- (docs/product/epektasi-2027.md §2). Ο ιδιοκτήτης χρειάζεται για κάθε μήνα
-- την κίνηση της τράπεζας που τον εξόφλησε.
--
-- ΤΟ PROPERWISE ΔΕΝ ΚΡΑΤΑ ΚΑΙ ΔΕΝ ΚΙΝΕΙ ΧΡΗΜΑΤΑ. Ο ενοικιαστής πληρώνει από
-- τη δική του τράπεζα στον IBAN του ιδιοκτήτη. Εδώ γράφεται μόνο (α) ποιον
-- IBAN και ποιο όνομα δικαιούχου να δείξει η πύλη και (β) ποια γραμμή του
-- αντιγράφου κίνησης, που ανέβασε ο ίδιος ο ιδιοκτήτης, εξόφλησε ποια δόση.
--
-- ΤΙ ΔΕΝ ΠΡΟΣΤΙΘΕΤΑΙ: ΠΙΝΑΚΑΣ «ΑΝΑΜΕΝΟΜΕΝΩΝ ΠΛΗΡΩΜΩΝ». Υπάρχει ήδη: το
-- `rent_payments` έχει ανά δόση ποσό, προθεσμία, ενοικιαστή και `paid`. Ενας
-- δεύτερος πίνακας με τα ίδια θα απέκλινε στην πρώτη αναπροσαρμογή. Η αναφορά
-- RF κάθε δόσης βγαίνει από το αναγνωριστικό της (lib/rent/reference.ts) και
-- δεν αποθηκεύεται.
--
-- 1. `rent_payee`: ένας λογαριασμός είσπραξης ανά ιδιοκτήτη, «μία φορά». Ο
--    IBAN του ενοικιαστή (`tenants.rent_iban`), όπου υπάρχει, προηγείται.
--    Ελέγχεται σχήμα GR + 25 ψηφία· το mod 97 το ελέγχει η οθόνη
--    (lib/core/iban.ts) πριν γράψει.
-- 2. `rent_bank_matches`: μία γραμμή ανά εξοφλημένη δόση, με ό,τι χρειάζεται
--    η απόδειξη: ημερομηνία πίστωσης, ποσό, πληρωτή όπως τον γράφει η
--    τράπεζα, απόσπασμα αιτιολογίας και τρόπο αντιστοίχισης. Όχι ολόκληρο το
--    αντίγραφο: οι άλλες κινήσεις του λογαριασμού δεν αποθηκεύονται ποτέ.
-- 3. `get_portal_data`: προστίθεται `payee` (IBAN και δικαιούχος), γιατί το
--    QR του EPC069-12 θέλει υποχρεωτικά όνομα δικαιούχου. Το όνομα το γράφει
--    ο ιδιοκτήτης ακριβώς για να το δει ο ενοικιαστής· δίνεται μόνο όταν
--    ο IBAN της πύλης είναι ο λογαριασμός είσπραξης.
--
-- RLS. Μόνο ο ίδιος, με `(select auth.uid())`. Η αντιστοίχιση γράφεται μόνο για
-- δόση που ανήκει στον ίδιο. Restrictive 2FA όπως σε κάθε πίνακα χρήστη
-- (20261003120000). Κανένα δικαίωμα στο anon.
--
-- ΙΔΙΟΔΥΝΑΜΗ: `if not exists`, φυλαγμένα περιορίσματα, `drop … if exists` πριν
-- από κάθε πολιτική, `create or replace` στη συνάρτηση.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Ο λογαριασμός είσπραξης ──────────────────────────────────────────────
create table if not exists public.rent_payee (
  user_id     uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  iban        text not null,
  beneficiary text not null,
  updated_at  timestamptz not null default now()
);

do $c$ begin
  if not exists (select 1 from pg_constraint where conname = 'rent_payee_iban_gr') then
    alter table public.rent_payee add constraint rent_payee_iban_gr check (iban ~ '^GR[0-9]{25}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'rent_payee_beneficiary_len') then
    alter table public.rent_payee add constraint rent_payee_beneficiary_len
      check (char_length(btrim(beneficiary)) between 1 and 70);
  end if;
end $c$;

-- Το updated_at το γράφει η βάση, όπως σε κάθε πίνακα (rls-probe.sql: «updated_at χωρίς σκανδάλη»).
drop trigger if exists trg_rent_payee_updated_at on public.rent_payee;
create trigger trg_rent_payee_updated_at before update on public.rent_payee
  for each row execute function public.update_updated_at_column();

alter table public.rent_payee enable row level security;

drop policy if exists sel_rent_payee on public.rent_payee;
create policy sel_rent_payee on public.rent_payee
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists ins_rent_payee on public.rent_payee;
create policy ins_rent_payee on public.rent_payee
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists upd_rent_payee on public.rent_payee;
create policy upd_rent_payee on public.rent_payee
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists del_rent_payee on public.rent_payee;
create policy del_rent_payee on public.rent_payee
  for delete to authenticated using (user_id = (select auth.uid()));
drop policy if exists mfa_rent_payee on public.rent_payee;
create policy mfa_rent_payee on public.rent_payee as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

revoke all on public.rent_payee from anon, authenticated;
grant select, insert, update, delete on public.rent_payee to authenticated;
grant all on public.rent_payee to service_role;

comment on table public.rent_payee is
  'Ο λογαριασμός είσπραξης ενοικίου του ιδιοκτήτη (IBAN, δικαιούχος) για την πύλη και το QR του EPC069-12. Το PROPERWISE δεν κινεί χρήματα.';

-- ── 2. Οι αντιστοιχίσεις κίνησης → δόσης ────────────────────────────────────
create table if not exists public.rent_bank_matches (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rent_payment_id uuid not null references public.rent_payments (id) on delete cascade,
  booked_on       date not null,
  amount          numeric(12,2) not null,
  payer           text,
  reference       text,
  matched_by      text not null,
  line_key        text,
  created_at      timestamptz not null default now()
);

do $c$ begin
  if not exists (select 1 from pg_constraint where conname = 'rent_bank_matches_one_per_payment') then
    alter table public.rent_bank_matches add constraint rent_bank_matches_one_per_payment unique (rent_payment_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'rent_bank_matches_amount_positive') then
    alter table public.rent_bank_matches add constraint rent_bank_matches_amount_positive check (amount > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'rent_bank_matches_by_known') then
    alter table public.rent_bank_matches add constraint rent_bank_matches_by_known
      check (matched_by in ('rf', 'name', 'amount', 'manual'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'rent_bank_matches_text_len') then
    alter table public.rent_bank_matches add constraint rent_bank_matches_text_len
      check (char_length(coalesce(payer, '')) <= 140 and char_length(coalesce(reference, '')) <= 280
             and char_length(coalesce(line_key, '')) <= 120);
  end if;
end $c$;

create index if not exists rent_bank_matches_user_idx on public.rent_bank_matches (user_id);

alter table public.rent_bank_matches enable row level security;

drop policy if exists sel_rent_bank_matches on public.rent_bank_matches;
create policy sel_rent_bank_matches on public.rent_bank_matches
  for select to authenticated using (user_id = (select auth.uid()));
-- Η δόση πρέπει να είναι δική του: αλλιώς θα έγραφε «εξοφλήθηκε» σε ξένη.
drop policy if exists ins_rent_bank_matches on public.rent_bank_matches;
create policy ins_rent_bank_matches on public.rent_bank_matches
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.rent_payments rp
                 where rp.id = rent_payment_id and rp.user_id = (select auth.uid()))
  );
drop policy if exists del_rent_bank_matches on public.rent_bank_matches;
create policy del_rent_bank_matches on public.rent_bank_matches
  for delete to authenticated using (user_id = (select auth.uid()));
drop policy if exists mfa_rent_bank_matches on public.rent_bank_matches;
create policy mfa_rent_bank_matches on public.rent_bank_matches as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

-- Καμία ενημέρωση: λάθος αντιστοίχιση σβήνεται και ξαναγράφεται.
revoke all on public.rent_bank_matches from anon, authenticated;
grant select, insert, delete on public.rent_bank_matches to authenticated;
grant all on public.rent_bank_matches to service_role;

comment on table public.rent_bank_matches is
  'Ποια κίνηση του αντιγράφου τράπεζας (που ανέβασε ο ιδιοκτήτης) εξόφλησε ποια δόση ενοικίου· για την απόδειξη είσπραξης μέσω τράπεζας.';

-- ── 3. Η πύλη δείχνει τον λογαριασμό είσπραξης ─────────────────────────────
-- ΤΟ ΣΩΜΑ ΑΝΤΙΓΡΑΦΕΤΑΙ ΑΥΤΟΥΣΙΟ από το 20261006150000. Διαφορές: το `user_id`
-- του ακινήτου στο `v_prop`, η ανάγνωση του `rent_payee` και το κλειδί `payee`.
create or replace function public.get_portal_data(p_token text, p_pin text default null)
returns json
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare v_gate text; v_link record; v_prop record; v_ten record; v_due json; v_total numeric; v_payee record;
begin
  v_gate := public.portal_pin_gate(p_token, p_pin);
  if v_gate = 'notfound' then return null; end if;
  if v_gate = 'locked' then return json_build_object('locked', true, 'rate_limited', true); end if;
  if v_gate = 'pin' then return json_build_object('locked', true); end if;

  select * into v_link from portal_links where token = p_token;

  select name, address, prop_type, user_id into v_prop from user_properties where id = v_link.property_id::uuid;

  if v_link.tenant_id is not null then
    select id, monthly_rent, lease_start, lease_end, deposit_amount, full_name, rent_iban into v_ten
      from tenants where id = v_link.tenant_id and property_id = v_link.property_id::uuid;
  else
    select id, monthly_rent, lease_start, lease_end, deposit_amount, full_name, rent_iban into v_ten
      from tenants where id = public.current_tenant_of(v_link.property_id);
  end if;

  select iban, beneficiary into v_payee from rent_payee where user_id = v_prop.user_id;

  select coalesce(json_agg(json_build_object(
           'id', rp.id, 'year', rp.period_year, 'month', rp.period_month,
           'amount', rp.amount, 'due_date', rp.due_date, 'declared', rp.tenant_declared
         ) order by rp.period_year, rp.period_month), '[]'::json),
         coalesce(sum(rp.amount), 0)
    into v_due, v_total
    from rent_payments rp
    where rp.tenant_id = v_ten.id and rp.paid = false;
  return json_build_object(
    'property', json_build_object('name', v_prop.name, 'address', v_prop.address, 'type', v_prop.prop_type),
    'tenant',   json_build_object('name', v_ten.full_name, 'rent', v_ten.monthly_rent,
      'lease_start', v_ten.lease_start, 'lease_end', v_ten.lease_end, 'deposit', v_ten.deposit_amount,
      'rent_iban', v_ten.rent_iban),
    -- Ο δικαιούχος μόνο για τον δικό του λογαριασμό: σε άλλον IBAN η τράπεζα
    -- του ενοικιαστή θα έβγαζε «το όνομα δεν ταιριάζει» (lib/rent/epcQr.ts, beneficiaryFor).
    'payee',    json_build_object('iban', coalesce(nullif(btrim(v_ten.rent_iban), ''), v_payee.iban),
      'beneficiary', case
        when nullif(btrim(v_ten.rent_iban), '') is null
          or upper(regexp_replace(v_ten.rent_iban, '[[:space:]-]', '', 'g')) = v_payee.iban
        then v_payee.beneficiary end),
    'payment_link', v_link.payment_link,
    'due',      v_due,
    'total_due', v_total
  );
end; $$;
