-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΜΕΡΙΚΗ ΠΛΗΡΩΜΗ ΚΡΑΤΑ ΤΟ ΥΠΟΛΟΙΠΟ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Εντολή ιδιοκτήτη 30/12/2026: δοκιμή κάθε
-- διαδικασίας με εικονικούς πελάτες και διόρθωση όσων βρεθούν. Όχι νόμος.
--
-- ΤΙ ΗΤΑΝ. Ο ενοικιαστής έδωσε 200€ από τα 550,50€. Η καταχώρηση έγραφε ποσό 200€ πάνω
-- στη δόση και τη σήμαινε εξοφλημένη: τα 350,50€ έφευγαν από τα ανείσπρακτα και το έτος
-- έβγαινε μικρότερο στον φόρο, που μετρά ό,τι οφείλεται.
--
-- ΤΩΡΑ Η ΔΟΣΗ ΧΩΡΙΖΕΤΑΙ ΣΕ ΔΥΟ ΓΡΑΜΜΕΣ ΤΟΥ ΙΔΙΟΥ ΜΗΝΑ: ό,τι μπήκε (πληρωμένο, `part` 1 και
-- πάνω) και ό,τι μένει (απλήρωτο, `part` 0). Το άθροισμα μένει ίδιο, άρα κάθε οθόνη που
-- προσθέτει γραμμές (ανείσπρακτα, εισπραγμένα, Ε2, φόρος, πύλη) βγάζει σωστό ποσό χωρίς
-- να ξέρει για μερικές πληρωμές.
--
-- Το κλειδί μοναδικότητας παίρνει το `part`. Μία δόση ανά μήνα εξακολουθεί να ισχύει για
-- ό,τι γράφει η εφαρμογή μόνη της: πάντα `part` 0.
-- ═══════════════════════════════════════════════════════════════════════════
alter table public.rent_payments add column if not exists part smallint not null default 0;
create unique index if not exists rent_payments_tenant_period_part_key
  on public.rent_payments (tenant_id, period_year, period_month, part);
drop index if exists public.rent_payments_tenant_period_key;

-- Με τα δικαιώματα του καλούντος: ισχύουν οι πολιτικές του πίνακα.
create or replace function public.rent_partial_payment(p_id uuid, p_amount numeric, p_paid_date date, p_method text, p_notes text)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare r public.rent_payments; v_base numeric; v_svc numeric; v_new uuid;
begin
  select * into r from public.rent_payments where id = p_id for update;
  if not found then raise exception 'rent_not_found' using errcode = 'P0002'; end if;
  if r.paid is true or p_amount is null or p_amount <= 0 or round(p_amount, 2) >= r.amount or p_paid_date is null then
    raise exception 'rent_partial_invalid' using errcode = '22023';
  end if;
  -- Μίσθωμα και υπηρεσίες στην ίδια αναλογία, ώστε το μίσθωμα του έτους να μην αλλάξει ούτε κατά λεπτό.
  v_base := case when r.base_rent is null then null else round(r.base_rent * round(p_amount, 2) / r.amount, 2) end;
  v_svc := case when r.base_rent is null then null else round(p_amount, 2) - v_base end;
  insert into public.rent_payments (tenant_id, property_id, user_id, period_year, period_month, part, amount, base_rent, services_charge,
                                    due_date, paid, paid_date, method, notes, days_late)
    values (r.tenant_id, r.property_id, r.user_id, r.period_year, r.period_month,
            (select coalesce(max(x.part), 0) + 1 from public.rent_payments x
              where x.tenant_id = r.tenant_id and x.period_year = r.period_year and x.period_month = r.period_month),
            round(p_amount, 2), v_base, v_svc, r.due_date, true, p_paid_date, p_method, nullif(btrim(p_notes), ''),
            greatest(0, p_paid_date - r.due_date))
    returning id into v_new;
  update public.rent_payments
     set amount = r.amount - round(p_amount, 2), base_rent = r.base_rent - v_base,
         services_charge = case when r.base_rent is null then r.services_charge else coalesce(r.services_charge, r.amount - r.base_rent) - v_svc end,
         tenant_declared = false, tenant_declared_at = null
   where id = r.id;
  return v_new;
end $$;

-- Η αναίρεση γυρίζει το ποσό στο υπόλοιπο του ίδιου μήνα, αντί να αφήσει δύο απλήρωτες γραμμές.
create or replace function public.rent_partial_undo(p_id uuid)
returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare r public.rent_payments; v_rest uuid;
begin
  select * into r from public.rent_payments where id = p_id for update;
  if not found or r.part = 0 then return false; end if;
  select id into v_rest from public.rent_payments
   where tenant_id = r.tenant_id and period_year = r.period_year and period_month = r.period_month and part = 0 and paid is not true for update;
  if v_rest is null then return false; end if;
  update public.rent_payments
     set amount = amount + r.amount, base_rent = base_rent + coalesce(r.base_rent, 0), services_charge = coalesce(services_charge, 0) + coalesce(r.services_charge, 0)
   where id = v_rest;
  delete from public.rent_payments where id = r.id;
  return true;
end $$;
revoke all on function public.rent_partial_payment(uuid, numeric, date, text, text) from public, anon;
revoke all on function public.rent_partial_undo(uuid) from public, anon;
grant execute on function public.rent_partial_payment(uuid, numeric, date, text, text) to authenticated;
grant execute on function public.rent_partial_undo(uuid) to authenticated;
