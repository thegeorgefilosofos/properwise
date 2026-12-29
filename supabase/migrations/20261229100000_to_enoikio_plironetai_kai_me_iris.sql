-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΕΝΟΙΚΙΟ ΠΛΗΡΩΝΕΤΑΙ ΚΑΙ ΜΕ IRIS: ΤΟ ΚΙΝΗΤΟ ΤΟΥ ΙΔΙΟΚΤΗΤΗ ΣΤΗΝ ΠΥΛΗ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ. Η πύλη έδινε μόνο IBAN και QR. Στο κινητό το QR δεν σαρώνεται από την
-- ίδια οθόνη, οπότε ο ενοικιαστής αντέγραφε 27 χαρακτήρες. Με IRIS αρκεί ένα
-- κινητό. Κατά τη ΔΙΑΣ (https://www.dias.com.gr/el/services/iris-payments/,
-- ανάγνωση 29/12/2026): μεταξύ ιδιωτών χωρίς IBAN, χωρίς χρέωση για τον
-- χρήστη, έως 1.000€ την ημέρα και 5.000€ τον μήνα. Το όριο ζει στο
-- lib/rent/iris.ts, όχι εδώ.
--
-- ΤΟ PROPERWISE ΔΕΝ ΚΡΑΤΑ, ΔΕΝ ΚΙΝΕΙ ΚΑΙ ΔΕΝ ΞΕΚΙΝΑ ΠΛΗΡΩΜΗ. Δείχνει το κινητό
-- και το ποσό· την πληρωμή την κάνει ο ενοικιαστής στην εφαρμογή της τράπεζάς
-- του. Ν. 4537/2018 (ΦΕΚ Α' 84/15.05.2018): άρθρο 3 περ. ι (τεχνική υποστήριξη
-- χωρίς κατοχή κεφαλαίων εξαιρείται, η εκκίνηση πληρωμής όχι) και άρθρο 37.
--
-- 1. `rent_payee.iris_phone`: προαιρετικό ελληνικό κινητό, 10 ψηφία από 69. Το
--    γράφει ο ιδιοκτήτης ακριβώς για να το δει ο ενοικιαστής· δεν
--    συμπληρώνεται ποτέ από το προφίλ του.
-- 2. `get_portal_data`: το `payee` αποκτά το κλειδί `iris`. Δίνεται με τον
--    ίδιο κανόνα που δίνεται και ο δικαιούχος.
--
-- RLS: καμία αλλαγή. Οι πολιτικές και τα δικαιώματα του `rent_payee`
-- (20261208110000) είναι σε επίπεδο πίνακα και πιάνουν και τη νέα στήλη.
--
-- ΙΔΙΟΔΥΝΑΜΗ: `add column if not exists`, φυλαγμένο περιόρισμα,
-- `create or replace` στη συνάρτηση.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.rent_payee add column if not exists iris_phone text;

do $c$ begin
  if not exists (select 1 from pg_constraint where conname = 'rent_payee_iris_mobile') then
    alter table public.rent_payee add constraint rent_payee_iris_mobile
      check (iris_phone is null or iris_phone ~ '^69[0-9]{8}$');
  end if;
end $c$;

comment on column public.rent_payee.iris_phone is
  'Κινητό με ενεργό IRIS για το ενοίκιο, προαιρετικό. Φαίνεται στην πύλη ενοικιαστή. Το PROPERWISE δεν κινεί χρήματα.';

-- ── Η πύλη δίνει και το κινητό του IRIS ────────────────────────────────────
-- ΤΟ ΣΩΜΑ ΑΝΤΙΓΡΑΦΕΤΑΙ ΑΥΤΟΥΣΙΟ από το 20261211160000. Διαφορές: η ανάγνωση του
-- `iris_phone` και το κλειδί `iris` στο `payee`.
create or replace function public.get_portal_data(p_token text, p_pin text default null)
returns json
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare v_gate text; v_link record; v_prop record; v_ten record; v_due json; v_total numeric; v_payee record;
        v_paid json; v_reqs json; v_docs json; v_msgs json; v_bound uuid;
begin
  v_gate := public.portal_pin_gate(p_token, p_pin);
  if v_gate = 'notfound' then return null; end if;
  if v_gate = 'locked' then return json_build_object('locked', true, 'rate_limited', true); end if;
  if v_gate = 'pin' then return json_build_object('locked', true); end if;

  select * into v_link from portal_links where token = p_token;

  select name, address, prop_type, user_id into v_prop from user_properties where id = v_link.property_id::uuid;

  if v_link.tenant_id is not null then
    select id, monthly_rent, lease_start, lease_end, deposit_amount, full_name, rent_iban,
           deposit_returned, deposit_return_date, deposit_return_amount into v_ten
      from tenants where id = v_link.tenant_id and property_id = v_link.property_id::uuid;
  else
    select id, monthly_rent, lease_start, lease_end, deposit_amount, full_name, rent_iban,
           deposit_returned, deposit_return_date, deposit_return_amount into v_ten
      from tenants where id = public.current_tenant_of(v_link.property_id);
  end if;

  select iban, beneficiary, iris_phone into v_payee from rent_payee where user_id = v_prop.user_id;

  -- ΤΑ ΝΕΑ ΚΛΕΙΔΙΑ ΘΕΛΟΥΝ ΔΕΜΕΝΟ ΕΝΟΙΚΙΑΣΤΗ (αξιολόγηση #755, F5). Σύνδεσμος
  -- χωρίς `tenant_id` ακολουθεί «όποιον μένει τώρα» (current_tenant_of) για τα
  -- βασικά της φάσης 1. Για ιστορικό, βλάβες, έγγραφα, εγγύηση και μηνύματα
  -- αυτό θα έδινε τα χαρτιά ενός ανθρώπου σε όποιον κρατά έναν παλιό, αδέσμευτο
  -- σύνδεσμο. Μόνο ο ενοικιαστής στον οποίο δέθηκε ρητά ο σύνδεσμος· μόνο
  -- όσο ανήκει ακόμη στο ακίνητο (το `v_ten` το ελέγχει πάνω).
  v_bound := case when v_link.tenant_id is not null then v_ten.id end;

  select coalesce(json_agg(json_build_object(
           'id', rp.id, 'year', rp.period_year, 'month', rp.period_month,
           'amount', rp.amount, 'due_date', rp.due_date, 'declared', rp.tenant_declared
         ) order by rp.period_year, rp.period_month), '[]'::json),
         coalesce(sum(rp.amount), 0)
    into v_due, v_total
    from rent_payments rp
    where rp.tenant_id = v_ten.id and rp.paid = false;

  -- Οι εξοφλημένες δόσεις ΑΥΤΟΥ του ενοικιαστή, νεότερη πρώτη, χωρίς
  -- αναγνωριστικό. Ημερομηνία: η εξόφληση, αλλιώς η πίστωση της τράπεζας.
  select coalesce(json_agg(x.j order by x.y desc, x.m desc), '[]'::json) into v_paid
    from (
      select rp.period_year y, rp.period_month m, json_build_object(
               'year', rp.period_year, 'month', rp.period_month, 'amount', rp.amount,
               'paid_on', coalesce(rp.paid_date, bm.booked_on, rp.payment_date),
               'method', nullif(btrim(rp.method), '')) j
        from rent_payments rp
        left join rent_bank_matches bm on bm.rent_payment_id::text = rp.id::text
       where rp.tenant_id::text = v_bound::text and rp.property_id::text = v_link.property_id::text and rp.paid = true
       order by rp.period_year desc, rp.period_month desc
       limit 36
    ) x;

  -- Μόνο τα αιτήματα αυτού του ενοικιαστή σε αυτό το ακίνητο. Χωρίς περιγραφή,
  -- τηλέφωνο, φωτογραφίες ή τεχνικό: ο ενοικιαστής τα έγραψε, δεν τα ξαναχρειάζεται.
  select coalesce(json_agg(x.j order by x.c desc), '[]'::json) into v_reqs
    from (
      select mr.created_at c, json_build_object(
               'title', mr.title, 'status', coalesce(mr.status, 'new'),
               'created_at', mr.created_at, 'in_progress_at', mr.in_progress_at, 'resolved_at', mr.resolved_at) j
        from maintenance_requests mr
       where mr.tenant_id::text = v_bound::text and mr.property_id::text = v_link.property_id::text
       order by mr.created_at desc
       limit 20
    ) x;

  select coalesce(json_agg(x.j order by x.d desc), '[]'::json) into v_docs
    from (
      select coalesce(pd.doc_date::timestamptz, pd.created_at) d, json_build_object(
               'id', pd.id, 'name', coalesce(nullif(btrim(pd.title), ''), pd.file_name),
               'category', pd.category, 'date', coalesce(pd.doc_date, pd.created_at::date),
               'mime', pd.mime, 'size', pd.size_bytes) j
        from property_documents pd
       where pd.shared_tenant_id::text = v_bound::text and pd.property_id::text = v_link.property_id::text
       order by coalesce(pd.doc_date::timestamptz, pd.created_at) desc
       limit 50
    ) x;

  select coalesce(json_agg(x.j order by x.c desc), '[]'::json) into v_msgs
    from (
      select pm.created_at c, json_build_object('kind', pm.kind, 'body', pm.body, 'created_at', pm.created_at) j
        from portal_messages pm
       where pm.tenant_id::text = v_bound::text and pm.property_id::text = v_link.property_id::text
       order by pm.created_at desc
       limit 30
    ) x;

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
        then v_payee.beneficiary end,
      -- Το IRIS πιστώνει τον λογαριασμό που έχει συνδέσει ο ιδιοκτήτης. Οταν ο
      -- ενοικιαστής έχει ΑΛΛΟΝ IBAN (π.χ. του συνιδιοκτήτη), δεν δίνεται.
      'iris', case
        when nullif(btrim(v_ten.rent_iban), '') is null
          or upper(regexp_replace(v_ten.rent_iban, '[[:space:]-]', '', 'g')) = v_payee.iban
        then v_payee.iris_phone end),
    'payment_link', v_link.payment_link,
    'due',      v_due,
    'total_due', v_total,
    'paid',     v_paid,
    'requests', v_reqs,
    'documents', v_docs,
    'deposit',  case when v_bound is null then null else json_build_object(
      'amount', v_ten.deposit_amount, 'returned', coalesce(v_ten.deposit_returned, false),
      'return_date', v_ten.deposit_return_date, 'return_amount', v_ten.deposit_return_amount) end,
    'messages', v_msgs,
    -- Μόνο όταν ο ιδιοκτήτης το άνοιξε. Κλειστό, η τιμή δεν φεύγει καν από τη βάση.
    'contact',  case when v_link.contact_shown and nullif(btrim(v_link.contact_value), '') is not null
      then json_build_object('kind', v_link.contact_kind, 'value', btrim(v_link.contact_value)) end
  );
end; $$;
revoke execute on function public.get_portal_data(text, text) from public;
grant  execute on function public.get_portal_data(text, text) to anon, authenticated, service_role;
