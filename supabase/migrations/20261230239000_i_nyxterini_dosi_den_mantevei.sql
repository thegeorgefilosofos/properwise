-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΝΥΧΤΕΡΙΝΗ ΔΟΣΗ ΣΥΝΕΧΙΖΕΙ ΜΙΑ ΣΕΙΡΑ, ΔΕΝ ΤΗ ΜΑΝΤΕΥΕΙ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Αξιολόγηση της 20261230235000 (30/12/2026),
-- με εκτέλεση: η πρώτη νύχτα θα άλλαζε ποσά που ο ιδιοκτήτης δεν άγγιξε. Όχι νόμος.
--
-- 1. ΧΩΡΙΣ ΚΑΜΙΑ ΔΟΣΗ, ΜΟΝΟ Ο ΠΡΩΤΟΣ ΜΗΝΑΣ. Μίσθωση από το 2023 χωρίς δόσεις έπαιρνε μία,
--    του τρέχοντος μήνα: το Ε2 άφηνε την εκτίμηση των 6.000€ και έγραφε 500€. Όλη τη
--    σειρά τη γράφει ο περιηγητής, όταν ανοίξει την καρτέλα ο ιδιοκτήτης.
-- 2. ΤΟ ΠΟΛΥ ΔΥΟ ΔΟΣΕΙΣ ΠΙΣΩ. Τελευταία δόση τον Ιανουάριο του 2025 γεννούσε μονομιάς 23
--    απλήρωτες, που η πύλη και οι υπενθυμίσεις δείχνουν ως οφειλή. Μεγαλύτερο κενό μένει
--    όπως είναι.
-- 3. Η ΣΒΗΣΜΕΝΗ ΔΕΝ ΞΑΝΑΓΕΝΝΙΕΤΑΙ, ούτε του τρέχοντος μήνα: κρατάμε ως ποια περίοδο
--    έφτασε η εργασία (private.rent_generated). Η προπληρωμή ενός μελλοντικού μήνα δεν
--    σταματά τους ενδιάμεσους.
-- 4. ΕΝΑΣ ΕΝΟΙΚΙΑΣΤΗΣ ΤΗ ΦΟΡΑ. Ένα ποσό που δεν χωρά στη στήλη ή ένας «13ος μήνας»
--    σταματούσε τις δόσεις όλων, κάθε νύχτα.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists private.rent_generated (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  through   date not null
);
alter table private.rent_generated owner to postgres;
alter table private.rent_generated enable row level security;
revoke all on table private.rent_generated from public, anon, authenticated;

create or replace function private.generate_rent_instalments(p_today date default (now() at time zone 'Europe/Athens')::date)
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  t record;
  v_cur date := date_trunc('month', p_today)::date;
  v_first date; v_latest date; v_anchor date; v_missing int; v_rows int; v_n integer := 0;
begin
  for t in
    select x.id, x.property_id, x.user_id, x.lease_start, x.lease_end, x.move_out_date, x.monthly_rent, x.streaming, x.cleaning,
           x.parking_extra, x.parking_extra_price, x.rent_due_day, g.through,
           case x.payment_frequency when 'quarterly' then 3 when 'bimonthly' then 2 else 1 end as step
      from public.tenants x
      left join private.rent_generated g on g.tenant_id = x.id
     where x.monthly_rent > 0 and x.lease_start is not null and x.lease_start <= p_today
       and coalesce(x.status, 'active') <> 'past'
       and x.property_id is not null and x.user_id is not null
  loop
    begin
      v_first := date_trunc('month', t.lease_start)::date;
      select max(s)::date into v_latest
        from generate_series(v_first::timestamp,
               least(v_cur, private.last_lease_month(t.lease_start, t.lease_end), private.last_lease_month(t.lease_start, t.move_out_date))::timestamp,
               make_interval(months => t.step)) s;
      continue when v_latest is null;

      select greatest(max(make_date(r.period_year, r.period_month, 1)), t.through) into v_anchor
        from public.rent_payments r
       where r.tenant_id = t.id and r.period_month between 1 and 12 and r.period_year between 1900 and 2200
         and r.period_year * 12 + r.period_month <= extract(year from v_cur) * 12 + extract(month from v_cur);
      if v_anchor is null then
        continue when not (v_latest = v_first and v_first = v_cur);
        v_anchor := (v_first - interval '1 month')::date;
      end if;

      select count(*) into v_missing
        from generate_series(v_first::timestamp, v_latest::timestamp, make_interval(months => t.step)) s
       where s > v_anchor;
      continue when v_missing > 2;

      if v_missing > 0 then
        insert into public.rent_payments (tenant_id, property_id, user_id, period_year, period_month, amount, base_rent, services_charge, paid, due_date)
          select t.id, t.property_id, t.user_id, extract(year from s)::int, extract(month from s)::int,
                 round((t.monthly_rent + c.svc) * t.step, 2), round(t.monthly_rent * t.step, 2), round(c.svc * t.step, 2), false,
                 greatest(s::date + (least(greatest(coalesce(t.rent_due_day, 1), 1), 28)::int - 1), t.lease_start)
            from generate_series(v_first::timestamp, v_latest::timestamp, make_interval(months => t.step)) s
           cross join (select private.tenant_services_charge(to_jsonb(t.streaming), to_jsonb(t.cleaning))
                         + case when t.parking_extra then greatest(coalesce(t.parking_extra_price, 0), 0) else 0 end as svc) c
           where s > v_anchor and s >= v_cur - make_interval(months => 2 * t.step)
        on conflict (tenant_id, period_year, period_month, part) do nothing;
        get diagnostics v_rows = row_count;
        v_n := v_n + v_rows;
      end if;
      insert into private.rent_generated as g (tenant_id, through) values (t.id, v_latest)
        on conflict (tenant_id) do update set through = excluded.through where g.through < excluded.through;
    exception when others then
      raise warning 'δόση ενοικίου: ο ενοικιαστής % παραλείφθηκε (%)', t.id, sqlstate;
    end;
  end loop;
  return v_n;
end $$;
alter function private.generate_rent_instalments(date) owner to postgres;
revoke all on function private.generate_rent_instalments(date) from public, anon, authenticated;
