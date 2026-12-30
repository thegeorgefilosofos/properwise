-- ═══════════════════════════════════════════════════════════════════════════
--  ΤΟ ΕΝΟΙΚΙΟ ΤΟΥ ΜΗΝΑ ΒΓΑΙΝΕΙ ΜΟΝΟ ΤΟΥ (20261230235000)
-- ─────────────────────────────────────────────────────────────────────────
--  Σε συναλλαγή που αναιρείται πάντα, με δοσμένη «σήμερα»: 01/01/2027. Τα ποσά
--  είναι υπολογισμένα στο χέρι, όπως τα βγάζει το app/dashboard/components/rentInstalments.ts.
-- ═══════════════════════════════════════════════════════════════════════════
reset role;
begin;
do $probe$
declare
  u uuid := 'e9000000-0000-4000-8000-000000000001';
  pr uuid := 'e9000000-0000-4000-8000-000000000002';
  a uuid; b uuid; c uuid; d uuid; e uuid; f uuid; g uuid;
  n int; r record;
begin
  insert into auth.users(id, email) values (u, 'enoikio@dosi.test');
  insert into public.user_properties(id, user_id, name) values (pr, u, 'Διαμέρισμα');
  -- μηνιαία με υπηρεσίες: 600 + 20 (ενοικιαστής) + 15 (μισά του 30) = 635, πληρωμή στις 5
  insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start, lease_end, rent_due_day, payment_frequency, streaming)
    values (u, pr, 'Α', 600, '2026-10-01', '2029-09-30', 5, 'monthly', '[{"name":"Νερό","cost":20,"payer":"tenant"},{"name":"Ίντερνετ","cost":30,"payer":"split"},{"name":"Κήπος","cost":99,"payer":"owner"}]') returning id into a;
  insert into public.rent_payments(tenant_id, property_id, user_id, period_year, period_month, amount, paid, due_date) values (a, pr, u, 2026, 11, 635, true, '2026-11-05');
  -- τριμηνιαία από 01/10: η επόμενη αρχίζει τον Ιανουάριο, 3 × 500
  insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start, payment_frequency) values (u, pr, 'Β', 500, '2026-10-01', 'quarterly') returning id into b;
  insert into public.rent_payments(tenant_id, property_id, user_id, period_year, period_month, amount, paid, due_date) values (b, pr, u, 2026, 10, 1500, true, '2026-10-01');
  -- έληξε, αποχώρησε, δεν άρχισε, χωρίς ενοίκιο: τίποτα για τον Ιανουάριο
  insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start, lease_end) values (u, pr, 'Γ', 400, '2023-06-01', '2026-05-31') returning id into c;
  insert into public.rent_payments(tenant_id, property_id, user_id, period_year, period_month, amount, paid, due_date) values (c, pr, u, 2026, 5, 400, true, '2026-05-01');
  insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start, move_out_date, status) values (u, pr, 'Δ', 400, '2025-01-01', '2026-12-10', 'past') returning id into d;
  insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start) values (u, pr, 'Ε', 400, '2027-02-01') returning id into e;
  -- χωρίς καμία δόση, έναρξη 15/01/2027 με «σήμερα» 20/01: μία, λήξη όχι πριν από την έναρξη
  insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start, rent_due_day) values (u, pr, 'Ζ', 700, '2027-01-15', 1) returning id into f;

  -- Μετράμε μόνο τον δικό μας ιδιοκτήτη: η εργασία γράφει για όλους και για όσους άφησαν άλλες δοκιμές.
  select count(*) into n from public.rent_payments where user_id = u;
  perform private.generate_rent_instalments('2027-01-01');
  select count(*) - n into n from public.rent_payments where user_id = u;
  -- Α: Δεκέμβριος και Ιανουάριος · Β: Ιανουάριος
  if n <> 3 then raise exception 'ΔΟΣΕΙΣ: γράφτηκαν % αντί για 3', n; end if;
  select * into r from public.rent_payments where tenant_id = a and period_year = 2027 and period_month = 1;
  if r.amount <> 635 or r.base_rent <> 600 or r.services_charge <> 35 or r.due_date <> date '2027-01-05' or r.paid then raise exception 'ΔΟΣΕΙΣ: λάθος δόση με υπηρεσίες: %', r; end if;
  select * into r from public.rent_payments where tenant_id = b and period_year = 2027 and period_month = 1;
  if r.amount <> 1500 or r.due_date <> date '2027-01-01' then raise exception 'ΔΟΣΕΙΣ: λάθος τριμηνιαία: %', r; end if;
  if exists (select 1 from public.rent_payments where tenant_id in (d, e, f)) or (select count(*) from public.rent_payments where tenant_id = c) <> 1 then
    raise exception 'ΔΟΣΕΙΣ: μίσθωση που έληξε, αποχώρησε ή δεν άρχισε πήρε δόση';
  end if;
  -- δεύτερη φορά την ίδια μέρα: τίποτα· σβησμένη παλιά δόση δεν ξαναγεννιέται
  delete from public.rent_payments where tenant_id = a and period_year = 2026 and period_month = 12;
  select count(*) into n from public.rent_payments where user_id = u;
  perform private.generate_rent_instalments('2027-01-01');
  if (select count(*) from public.rent_payments where user_id = u) <> n then raise exception 'ΔΟΣΕΙΣ: ξαναγράφτηκαν'; end if;
  perform private.generate_rent_instalments('2027-01-20');
  select * into r from public.rent_payments where tenant_id = f;
  if r.period_month <> 1 or r.due_date <> date '2027-01-15' or r.amount <> 700 then raise exception 'ΔΟΣΕΙΣ: η πρώτη δόση λήγει πριν από την έναρξη: %', r; end if;
  if private.last_lease_month('2023-10-01', '2026-10-01') <> date '2026-09-01' or private.last_lease_month('2024-12-15', '2026-12-14') <> date '2026-11-01'
     or private.last_lease_month('2023-10-01', '2026-09-30') <> date '2026-09-01' then raise exception 'ΔΟΣΕΙΣ: μία παραπάνω στο τέλος της μίσθωσης'; end if;
  -- Η ΣΕΙΡΑ ΣΥΝΕΧΙΖΕΤΑΙ, ΔΕΝ ΜΑΝΤΕΥΕΤΑΙ (20261230239000).
  declare h uuid; i uuid; j uuid; k uuid; l uuid;
  begin
    -- Χωρίς καμία δόση από το 2023: μία μόνη θα έσβηνε την εκτίμηση του Ε2.
    insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start) values (u, pr, 'Η', 500, '2023-01-01') returning id into h;
    -- Τελευταία τον Ιανουάριο του 2025: όχι είκοσι τρεις οφειλές σε μία νύχτα.
    insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start) values (u, pr, 'Θ', 500, '2024-01-01') returning id into i;
    insert into public.rent_payments(tenant_id, property_id, user_id, period_year, period_month, amount, paid) values (i, pr, u, 2025, 1, 500, true);
    -- Προπληρωμένος Μάρτιος: ο Ιανουάριος και ο Φεβρουάριος βγαίνουν κανονικά.
    insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start) values (u, pr, 'Ι', 500, '2024-01-01') returning id into j;
    insert into public.rent_payments(tenant_id, property_id, user_id, period_year, period_month, amount, paid) values (j, pr, u, 2026, 12, 500, true), (j, pr, u, 2027, 3, 500, true);
    -- Ποσό που δεν χωρά: παραλείπεται μόνο αυτός.
    insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start, payment_frequency) values (u, pr, 'Κ', 99999999, '2027-02-01', 'quarterly') returning id into k;
    insert into public.tenants(user_id, property_id, full_name, monthly_rent, lease_start) values (u, pr, 'Λ', 450, '2027-02-01') returning id into l;
    perform private.generate_rent_instalments('2027-02-01');
    if exists (select 1 from public.rent_payments where tenant_id in (h, k)) or (select count(*) from public.rent_payments where tenant_id = i) <> 1 then raise exception 'ΔΟΣΕΙΣ: γράφτηκε δόση χωρίς συνέχεια'; end if;
    if (select string_agg(period_month::text, ',' order by period_year, period_month) from public.rent_payments where tenant_id = j) <> '12,1,2,3' then raise exception 'ΔΟΣΕΙΣ: η προπληρωμή σταμάτησε τους ενδιάμεσους'; end if;
    if (select count(*) from public.rent_payments where tenant_id = l) <> 1 then raise exception 'ΔΟΣΕΙΣ: ένα κακό ποσό σταμάτησε τους υπόλοιπους'; end if;
    -- Χαρισμένο ενοίκιο: σβήνει και δεν ξαναγεννιέται, ούτε του τρέχοντος μήνα. Ο επόμενος βγαίνει.
    delete from public.rent_payments where tenant_id = l;
    perform private.generate_rent_instalments('2027-02-02');
    if exists (select 1 from public.rent_payments where tenant_id = l) then raise exception 'ΔΟΣΕΙΣ: η σβησμένη ξαναγεννήθηκε'; end if;
    perform private.generate_rent_instalments('2027-03-01');
    if (select max(period_month) from public.rent_payments where tenant_id = l) <> 3 then raise exception 'ΔΟΣΕΙΣ: μετά τη σβησμένη σταμάτησαν όλες'; end if;
    delete from public.rent_payments where period_year = 2027 and period_month in (2, 3) and tenant_id in (a, b, f);
  end;
  if has_function_privilege('authenticated', 'private.generate_rent_instalments(date)', 'execute') then
    raise exception 'ΑΝΟΙΧΤΗ ΠΟΡΤΑ: ο πελάτης γεννά δόσεις για όλους';
  end if;
  -- ΜΕΡΙΚΗ ΠΛΗΡΩΜΗ: 200 από τα 635. Το άθροισμα του μήνα και του μισθώματος δεν αλλάζει· η αναίρεση γυρίζει τα πάντα.
  declare pid uuid; part_id uuid;
  begin
    select id into pid from public.rent_payments where tenant_id = a and period_year = 2027 and period_month = 1;
    part_id := public.rent_partial_payment(pid, 200, '2027-01-08', 'Μετρητά', null);
    select amount, paid into r from public.rent_payments where id = pid;
    if r.amount <> 435 or r.paid then raise exception 'ΜΕΡΙΚΗ: το υπόλοιπο είναι % αντί για 435', r.amount; end if;
    select sum(amount) as t, sum(base_rent) as b, sum(services_charge) as s, count(*) as c into r from public.rent_payments where tenant_id = a and period_year = 2027 and period_month = 1;
    if r.t <> 635 or r.b <> 600 or r.s <> 35 or r.c <> 2 then raise exception 'ΜΕΡΙΚΗ: ο μήνας άλλαξε: %', r; end if;
    begin perform public.rent_partial_payment(pid, 435, '2027-01-08', null, null); raise exception 'ΜΕΡΙΚΗ: δέχτηκε ολόκληρο το ποσό';
    exception when invalid_parameter_value then null; end;
    perform private.generate_rent_instalments('2027-01-20');
    if (select count(*) from public.rent_payments where tenant_id = a and period_year = 2027 and period_month = 1) <> 2 then raise exception 'ΜΕΡΙΚΗ: η νυχτερινή εργασία ξαναέβγαλε τη δόση'; end if;
    if not public.rent_partial_undo(part_id) then raise exception 'ΜΕΡΙΚΗ: η αναίρεση δεν έγινε'; end if;
    select amount, base_rent, services_charge into r from public.rent_payments where id = pid;
    if r.amount <> 635 or r.base_rent <> 600 or r.services_charge <> 35 then raise exception 'ΜΕΡΙΚΗ: η αναίρεση άφησε %', r; end if;
  end;
  raise notice 'probe: το ενοίκιο του μήνα βγαίνει μόνο του, με υπηρεσίες, συχνότητα, έναρξη και λήξη';
end $probe$;
rollback;
