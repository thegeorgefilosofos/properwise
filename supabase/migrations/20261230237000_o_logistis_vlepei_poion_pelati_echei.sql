-- ═══════════════════════════════════════════════════════════════════════════
-- Ο ΛΟΓΙΣΤΗΣ ΒΛΕΠΕΙ ΠΟΙΟΝ ΠΕΛΑΤΗ ΕΧΕΙ ΚΑΙ ΤΙ ΑΠΑΝΤΗΣΕ
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Εντολή ιδιοκτήτη 30/12/2026: δοκιμή κάθε
-- διαδικασίας με εικονικούς πελάτες και διόρθωση όσων βρεθούν. Όχι νόμος.
--
-- 1. ΟΝΟΜΑ ΚΑΙ ΑΦΜ. Κάθε πελάτης έβγαινε «Ιδιοκτήτης» χωρίς ΑΦΜ, γιατί η λίστα διάβαζε
--    μόνο τα στοιχεία τιμολόγησης. Ο πελάτης τα γράφει στις ρυθμίσεις του ακινήτου. Τα
--    βλέπει μόνο όποιος έχει ήδη πρόσβαση· το email μόνο ο συνδεδεμένος λογιστής του,
--    ποτέ ο ανώνυμος σύνδεσμος.
-- 2. ΤΟ ΙΣΤΟΡΙΚΟ ΔΕΧΕΤΑΙ ΚΑΙ ΤΗΝ ΚΑΤΑΧΩΡΗΣΗ. Η 20261104120000 ξαναβάζει τον παλιό
--    περιορισμό σε κάθε νέα εκτέλεση και αρνείται το «record». Φεύγει εδώ, τελευταίος.
-- 3. ΤΟ ΑΙΤΗΜΑ ΦΕΥΓΕΙ ΜΑΖΙ ΜΕ ΤΗΝ ΠΡΟΣΒΑΣΗ. Γραφείο που ανακλήθηκε άφηνε στον πελάτη
--    ανοιχτό αίτημα. Σβήνει, δεν απαντιέται: η απάντηση θα έστελνε email στο γραφείο.
-- 4. Η ΑΠΑΝΤΗΣΗ ΦΑΙΝΕΤΑΙ. Μετά το «Το έστειλα» ο λογιστής ξανάβλεπε το ίδιο κενό.
-- 5. ΟΙ ΛΟΓΑΡΙΑΣΜΟΙ ΣΤΙΣ ΔΑΠΑΝΕΣ. Ο πελάτης έβλεπε 165,90€ και ο λογιστής 120,40€. Ιδιος
--    κανόνας με τη Λογιστική του πελάτη (billsWithoutExpense, lib/expenses/ledger.ts).
-- 6. ΤΟ ΓΡΑΦΕΙΟ ΣΤΗΝ ΚΑΡΤΑ ΤΟΥ ΑΙΤΗΜΑΤΟΣ. Ο πελάτης διάβαζε μόνο email.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Ποιος είναι ο πελάτης ─────────────────────────────────────────────────
-- Πρώτα η τιμολόγηση, μετά οι ρυθμίσεις των ακινήτων του (το συχνότερο ΑΦΜ και το
-- όνομα που γράφτηκε μαζί του), μετά το όνομα του λογαριασμού.
create or replace function private.client_identity(p_owner uuid)
returns table (name text, afm text)
language sql stable security definer
set search_path = 'public', 'pg_temp'
as $$
  with ps as (
    select nullif(btrim(s.owner_name), '') as n, nullif(btrim(s.owner_afm), '') as a
      from property_settings s
      join user_properties up on up.id = s.property_id and up.user_id = p_owner
  ), top as (
    select (select a from ps where a is not null group by a order by count(*) desc, a limit 1) as a
  )
  select coalesce(
           nullif(btrim(bp.owner_name), ''), nullif(btrim(bp.full_name), ''),
           (select ps.n from ps where ps.n is not null
             group by ps.n order by bool_or(ps.a = top.a) desc nulls last, count(*) desc, ps.n limit 1),
           nullif(btrim(u.raw_user_meta_data->>'full_name'), '')),
         coalesce(nullif(btrim(bp.afm), ''), top.a)
    from auth.users u
    cross join top
    left join billing_profiles bp on bp.user_id = u.id
   where u.id = p_owner;
$$;

-- ── 5. Οι λογαριασμοί που δεν έχουν γίνει δαπάνη ─────────────────────────────
-- Ημερομηνία: η πληρωμή, αλλιώς η λήξη. Χωρίς ΕΝΦΙΑ, όπως στη Λογιστική του πελάτη.
create or replace function private.bills_as_expenses(p_owner uuid, p_year integer)
returns table (property_id uuid, category text, amount numeric, date date)
language sql stable security definer
set search_path = 'public', 'pg_temp'
as $$
  select b.property_id, b.category, b.amount::numeric, d.day
    from bills b
    cross join lateral (
      select coalesce(case when b.paid then (b.paid_at at time zone 'UTC')::date end, b.due_date, (b.created_at at time zone 'UTC')::date) as day
    ) d
   where b.user_id = p_owner and b.amount > 0
     and extract(year from d.day) = p_year
     and coalesce(b.category, '') !~* '(enfia|ενφια|ΕΝΦΙΑ)'
     and not exists (select 1 from expenses e where e.bill_id = b.id);
$$;

-- ── 1, 4, 5. Η λίστα των πελατών ─────────────────────────────────────────────
-- Σώμα του 20261104150000, με όνομα, ΑΦΜ, απαντήσεις και λογαριασμούς.
create or replace function public.accountant_clients_overview(p_year integer)
returns json
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_firm uuid;
  v_rows json;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return '[]'::json; end if;
  v_firm := private.firm_of(v_me);

  select coalesce(json_agg(r order by r->>'name'), '[]'::json) into v_rows from (
    select json_build_object(
      'ownerId',      o.owner_id,
      'name',         coalesce(ci.name, lower(btrim(ou.email)), 'Ιδιοκτήτης'),
      'afm',          ci.afm,
      'linkedAt',     o.linked_at,
      'canAct',       public.accountant_link_live(v_me, o.owner_id),
      'assignees',    coalesce((
        select json_agg(json_build_object('userId', fa.user_id, 'name',
                 coalesce(nullif(trim(abp.owner_name), ''), nullif(trim(abp.full_name), ''), m.email))
               order by fa.assigned_at)
          from firm_client_assignees fa
          join firm_members m on m.firm_id = fa.firm_id and m.user_id = fa.user_id and m.status = 'active'
          left join billing_profiles abp on abp.user_id = fa.user_id
         where fa.firm_id = v_firm and fa.owner_id = o.owner_id
      ), '[]'::json),
      -- ΤΟ TOKEN ΔΕΝ ΦΕΥΓΕΙ ΑΠΟ ΤΗ ΒΑΣΗ (20261104150000). Το κλειδί μένει, για
      -- όποιον το διαβάζει, πάντα κενό: ο φάκελος ανοίγει με `firm_client_data`.
      'token',        null::text,
      'lastActivity', (
        select max(t) from (
          select max(e.created_at) as t from expenses e where e.user_id = o.owner_id
          union all
          select max(rp.created_at) from rent_payments rp where rp.user_id = o.owner_id
          union all
          select max(s.created_at) from client_stays s where s.user_id = o.owner_id
          union all
          select max(d.created_at) from property_documents d where d.user_id = o.owner_id
        ) moves
      ),
      'requests', coalesce((
        select json_agg(json_build_object(
          'id', ar.id, 'item', ar.item, 'note', ar.note, 'createdAt', ar.created_at
        ) order by ar.created_at)
        from accountant_requests ar
        where ar.owner_id = o.owner_id and ar.status = 'open'
          and (ar.accountant_id = v_me or ar.accountant_id in (
                select fm.user_id from firm_members fm where fm.firm_id = v_firm and fm.status = 'active'))
      ), '[]'::json),
      -- Τι απάντησε ο πελάτης στα τελευταία αιτήματα: ένα ανά στοιχείο, το νεότερο.
      'answered', coalesce((
        select json_agg(json_build_object('item', x.item, 'status', x.status, 'at', x.resolved_at) order by x.resolved_at desc)
        from (
          select distinct on (ar.item) ar.item, ar.status, ar.resolved_at
            from accountant_requests ar
           where ar.owner_id = o.owner_id and ar.status in ('done', 'dismissed')
             and ar.resolved_at > now() - interval '180 days'
             and (ar.accountant_id = v_me or ar.accountant_id in (
                   select fm.user_id from firm_members fm where fm.firm_id = v_firm and fm.status = 'active'))
           order by ar.item, ar.resolved_at desc
        ) x
      ), '[]'::json),
      'properties',   (select count(*) from user_properties up where up.user_id = o.owner_id),
      'expenses',     (select count(*) from expenses e
                        where e.user_id = o.owner_id and extract(year from e.date) = p_year)
                    + (select count(*) from private.bills_as_expenses(o.owner_id, p_year)),
      'uncategorised',(select count(*) from expenses e
                        where e.user_id = o.owner_id and extract(year from e.date) = p_year
                          and coalesce(nullif(trim(e.category), ''), '') = ''),
      'noSupplierAfm',(select count(*) from expenses e
                        where e.user_id = o.owner_id and extract(year from e.date) = p_year
                          and coalesce(nullif(trim(e.supplier_afm), ''), '') = ''),
      'rentsUnpaid',  (select count(*) from rent_payments rp
                        where rp.user_id = o.owner_id and rp.period_year = p_year and rp.paid is not true),
      'stays',        (select count(*) from client_stays s
                        where s.user_id = o.owner_id
                          and extract(year from coalesce(s.check_in, s.check_out)) = p_year),
      'staysNoFee',   (select count(*) from client_stays s
                        where s.user_id = o.owner_id
                          and extract(year from coalesce(s.check_in, s.check_out)) = p_year
                          and s.channel in ('airbnb', 'booking')
                          and coalesce(s.platform_fee, 0) <= 0),
      'openRequests', (select count(*) from accountant_requests ar
                        where ar.owner_id = o.owner_id and ar.status = 'open'
                          and (ar.accountant_id = v_me or ar.accountant_id in (
                                select fm.user_id from firm_members fm where fm.firm_id = v_firm and fm.status = 'active'))),
      'e2', json_build_object(
        'aadeRows',      (select count(*) from e2_prefilled ep
                           where ep.user_id = o.owner_id and ep.tax_year = p_year),
        'aadeChangedAt', (select max(ep.updated_at) from e2_prefilled ep
                           where ep.user_id = o.owner_id and ep.tax_year = p_year),
        'packs', coalesce((
          select json_agg(json_build_object(
            'ownerAfm', pk.owner_afm,
            'differences', pk.aade_differences,
            'checkedAt', pk.aade_checked_at,
            'missingCount', pk.missing_count,
            'missingTop', pk.missing_top,
            'filePath', pk.file_path,
            'sizeBytes', pk.size_bytes,
            'sharedAt', pk.shared_at
          ) order by pk.owner_afm)
          from accountant_packs pk
          where pk.user_id = o.owner_id and pk.tax_year = p_year
        ), '[]'::json)
      )
    ) as r
    from (
      select ac.owner_id, min(ac.linked_at) as linked_at
        from accountant_clients ac
       where (ac.accountant_id = v_me or (v_firm is not null and ac.firm_id = v_firm))
       group by ac.owner_id
    ) o
    left join auth.users ou on ou.id = o.owner_id
    left join lateral private.client_identity(o.owner_id) ci on true
    where private.firm_reads_owner(v_me, o.owner_id)
      -- Η ΚΛΕΙΔΑΡΙΑ ΤΟΥ ΒΑΘΜΟΥ 1 ΕΦΥΓΕ ΜΑΖΙ ΜΕ ΤΗΣ `get_accountant_data`
      -- (20260925190000): κάθε πακέτο ιδιοκτήτη στέλνει τον φάκελο στον λογιστή.
  ) sub;

  return v_rows;
end;
$$;

-- Σώμα του 20261003120000, με το ίδιο όνομα που θα δείξει η λίστα.
create or replace function public.accountant_claim(p_token text)
 returns json
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $$
declare
  v_link record;
  v_me uuid := auth.uid();
  v_name text;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null then return json_build_object('ok', false, 'reason', 'anonymous'); end if;

  select * into v_link from accountant_links
   where token = p_token and active = true and (expires_at is null or expires_at > now());
  if not found then return json_build_object('ok', false, 'reason', 'invalid'); end if;

  if v_link.user_id = v_me then return json_build_object('ok', false, 'reason', 'self'); end if;

  if exists (select 1 from accountant_clients
              where accountant_id = v_me and owner_id = v_link.user_id and active = false) then
    return json_build_object('ok', false, 'reason', 'revoked');
  end if;

  insert into accountant_clients (accountant_id, owner_id, claimed_token)
    values (v_me, v_link.user_id, p_token)
  on conflict (accountant_id, owner_id)
    do update set active = true, linked_at = now(), claimed_token = excluded.claimed_token;

  select coalesce(ci.name, lower(btrim(u.email)))
    into v_name from auth.users u left join lateral private.client_identity(u.id) ci on true
   where u.id = v_link.user_id;

  return json_build_object('ok', true, 'owner', coalesce(v_name, 'Ιδιοκτήτης'));
end $$;

-- Σώμα του 20261104150000: το ιστορικό λέει ποιος πελάτης άνοιξε.
create or replace function public.firm_access_history(p_limit int default 200)
returns json
language plpgsql stable security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_firm uuid := private.firm_of(auth.uid());
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null or v_firm is null or private.firm_role(v_me, v_firm) <> 'manager' then return '[]'::json; end if;
  return coalesce((
    select json_agg(x order by (x->>'at') desc) from (
      select json_build_object(
        'at', l.at, 'action', l.action, 'ownerId', l.owner_id,
        'member', coalesce(nullif(trim(mbp.owner_name), ''), nullif(trim(mbp.full_name), ''), m.email, l.member_name),
        'owner', coalesce(nullif(trim(obp.owner_name), ''), nullif(trim(obp.full_name), ''), ci.name, 'Ιδιοκτήτης')
      ) as x
        from firm_access_log l
        left join firm_members m on m.firm_id = l.firm_id and m.user_id = l.member_id
        left join billing_profiles mbp on mbp.user_id = l.member_id
        left join billing_profiles obp on obp.user_id = l.owner_id
        -- Μόνο όσο ο πελάτης δίνει ακόμη πρόσβαση: ο πρώην πελάτης δεν δίνει νέο στοιχείο.
        left join lateral (select c.name from private.client_identity(l.owner_id) c
                            where private.firm_reads_owner(v_me, l.owner_id)) ci on true
       where l.firm_id = v_firm
       order by l.at desc
       limit least(greatest(coalesce(p_limit, 200), 1), 500)
    ) s
  ), '[]'::json);
end $$;

-- ── 1, 5. Η εικόνα της χρήσης ────────────────────────────────────────────────
-- Σώμα του 20261211100000.
create or replace function private.accountant_statement(p_owner uuid, p_year integer)
returns json
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_props json; v_owner text;
  v_from date; v_to date;
begin
  v_from := make_date(p_year, 1, 1);
  v_to   := make_date(p_year + 1, 1, 1);

  -- Η ΚΛΕΙΔΑΡΙΑ ΤΟΥ ΒΑΘΜΟΥ 1 ΕΦΥΓΕ (20260925190000): ο δωρεάν «Ιδιοκτήτης»
  -- έχει το Ε2 και την πύλη. Η απόφαση μένει ίδια σε αυτή τη γραφή.

  select ci.name into v_owner from private.client_identity(p_owner) ci;
  select json_agg(sub.row) into v_props from (
    select json_build_object(
      'name', p.name, 'atak', p.atak, 'address', p.address, 'prop_type', p.prop_type,
      'sqm', p.sqm,
      'ownership', p.ownership,
      -- ΤΟ ΕΝΟΙΚΙΟ ΤΗΣ ΧΡΗΣΗΣ, ΟΠΩΣ ΣΤΟ Ε2: όλες οι περίοδοι, ανεξάρτητα από την είσπραξη.
      'rent_due', coalesce((
        select sum(rp.amount) from rent_payments rp
        where rp.property_id = p.id and rp.user_id = p_owner and rp.period_year = p_year
      ), 0),
      -- ΟΣΑ ΟΝΤΩΣ ΕΙΣΠΡΑΧΘΗΚΑΝ από τις περιόδους της χρήσης.
      'rent_collected', coalesce((
        select sum(rp.amount) from rent_payments rp
        where rp.property_id = p.id and rp.user_id = p_owner and rp.period_year = p_year
          and rp.paid is true
      ), 0),
      -- ΜΗΝΕΣ, ΟΧΙ ΓΡΑΜΜΕΣ. Κάθε περίοδος απλώνεται στους μήνες που καλύπτει.
      'rent_months', (
        select count(distinct cov.m) from rent_payments rp
        left join tenants t on t.id = rp.tenant_id
        cross join lateral generate_series(0,
          case t.payment_frequency when 'quarterly' then 2 when 'bimonthly' then 1 else 0 end) k
        cross join lateral (
          select (make_date(rp.period_year, rp.period_month, 1) + make_interval(months => k))::date as m
        ) cov
        where rp.property_id = p.id and rp.user_id = p_owner
          and rp.period_year between p_year - 1 and p_year
          and rp.period_month between 1 and 12
          and cov.m >= v_from and cov.m < v_to
      ),
      -- Ο ΤΡΟΠΟΣ ΕΙΣΠΡΑΞΗΣ, ΣΕ ΠΛΗΘΗ. Ιδιο φίλτρο με το `rentCollectionMode`.
      'rent_paid_with_method', (
        select count(*) from rent_payments rp
        where rp.property_id = p.id and rp.user_id = p_owner and rp.period_year = p_year
          and rp.paid is true and coalesce(trim(rp.method), '') <> ''
      ),
      'rent_paid_cash', (
        select count(*) from rent_payments rp
        where rp.property_id = p.id and rp.user_id = p_owner and rp.period_year = p_year
          and rp.paid is true and trim(rp.method) = 'Μετρητά'
      ),
      -- Η ΠΡΟΘΕΣΗ ΤΗΣ ΜΙΣΘΩΣΗΣ, μόνο όταν δεν υπάρχει απόδειξη. Κενό χωρίς μισθωτή.
      'lease_via_bank', (
        select t.e_payment is not false from tenants t where t.id = public.current_tenant_of(p.id)
      ),
      -- Συμφραζόμενο, ΟΧΙ έσοδο: τι νοικιάζεται σήμερα.
      'rent_monthly', (
        select t.monthly_rent from tenants t where t.id = public.current_tenant_of(p.id)
      ),
      'expenses', coalesce((
        select json_agg(json_build_object('category', x.category, 'amount', x.amount, 'date', x.date))
        from (
          select e.category, e.amount, e.date from expenses e
           where e.property_id = p.id and e.user_id = p_owner and extract(year from e.date) = p_year
          union all
          select b.category, b.amount, b.date from private.bills_as_expenses(p_owner, p_year) b
           where b.property_id = p.id
        ) x
      ), '[]'::json),
      -- ΚΑΘΕ ΔΙΑΜΟΝΗ ΜΕ ΝΥΧΤΑ ΜΕΣΑ ΣΤΗ ΧΡΗΣΗ. Χωρίς αναχώρηση, το έτος άφιξης.
      'stays', coalesce((
        select json_agg(json_build_object(
          'check_in', s.check_in, 'check_out', s.check_out, 'nights', s.nights,
          'total', s.total,
          'gross_guest_paid', s.gross_guest_paid,
          'climate_levy', s.climate_levy,
          'platform_fee', s.platform_fee,
          'amount_basis', s.amount_basis) order by s.check_in)
        from client_stays s
        where s.property_id = p.id and s.user_id = p_owner
          and (
            (s.check_in is not null and s.check_out is not null and s.check_out > s.check_in
              and s.check_in < v_to and s.check_out > v_from)
            or extract(year from coalesce(s.check_in, s.check_out)) = p_year
          )
      ), '[]'::json)
    ) as row
    from user_properties p where p.user_id = p_owner order by p.name
  ) sub;
  return json_build_object('owner', v_owner, 'year', p_year, 'properties', coalesce(v_props, '[]'::json));
end; $function$;

-- ── 6. Ποιος ρωτά ────────────────────────────────────────────────────────────
-- Σώμα του 20261021120000, με το όνομα του γραφείου.
create or replace function public.my_accountant_invites()
 returns json
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $$
declare
  v_me    uuid := auth.uid();
  v_email text := lower(btrim(coalesce(auth.email(), '')));
  v_rows  json;
begin
  if not private.mfa_satisfied() then
    raise exception 'mfa_required' using errcode = '42501';
  end if;
  if v_me is null or v_email = '' then return '[]'::json; end if;

  select coalesce(json_agg(json_build_object(
           'id', i.id,
           'name', left(coalesce(nullif(btrim(bp.owner_name), ''), nullif(btrim(bp.full_name), ''), ''), 80),
           -- Το λογιστικό γραφείο του αποστολέα, όταν έχει. Κείμενο που έγραψε ο ίδιος.
           'firm', (select left(btrim(f.name), 80) from firms f where f.id = private.firm_of(i.accountant_id)),
           'email', lower(btrim(u.email)),
           'sentAt', i.sent_at
         ) order by i.sent_at desc), '[]'::json)
    into v_rows
    from accountant_invites i
    join auth.users u on u.id = i.accountant_id
    left join billing_profiles bp on bp.user_id = i.accountant_id
   where i.email = v_email and i.status = 'sent' and i.accountant_id <> v_me
     and i.sent_at > now() - private.accountant_invite_retention();

  return v_rows;
end $$;

-- ── 2. Ο παλιός περιορισμός του ιστορικού ────────────────────────────────────
alter table public.firm_access_log drop constraint if exists firm_access_log_action_chk;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'firm_access_log_action_chk2') then
    alter table public.firm_access_log add constraint firm_access_log_action_chk2
      check (action in ('open', 'export', 'request', 'upload', 'record'));
  end if;
end $$;

-- ── 3. Το αίτημα χωρίς πρόσβαση ──────────────────────────────────────────────
-- Μένει όσο ο λογιστής ή το γραφείο του κρατά ζωντανή σύνδεση με τον πελάτη.
create or replace function private.accountant_requests_forget(p_owner uuid)
returns void
language sql security definer
set search_path = 'public', 'pg_temp'
as $$
  delete from accountant_requests r
   where r.owner_id = p_owner and r.status = 'open'
     and not exists (
       select 1 from accountant_clients ac
         join accountant_links al on al.user_id = ac.owner_id and al.active and al.token = ac.claimed_token
        where ac.owner_id = r.owner_id and ac.active
          and (ac.accountant_id = r.accountant_id
               or (ac.firm_id is not null and exists (
                     select 1 from firm_members m
                      where m.firm_id = ac.firm_id and m.user_id = r.accountant_id and m.status = 'active'))));
$$;

create or replace function private.accountant_access_ended()
returns trigger
language plpgsql security definer
set search_path = 'public', 'pg_temp'
as $$
begin
  if tg_table_name = 'accountant_links' then
    if old.active and not new.active then perform private.accountant_requests_forget(new.user_id); end if;
  elsif tg_op = 'DELETE' then
    perform private.accountant_requests_forget(old.owner_id);
  elsif old.active and not new.active then
    perform private.accountant_requests_forget(new.owner_id);
  end if;
  return null;
end $$;

drop trigger if exists accountant_clients_access_ended on public.accountant_clients;
create trigger accountant_clients_access_ended
  after delete or update of active on public.accountant_clients
  for each row execute function private.accountant_access_ended();
drop trigger if exists accountant_links_access_ended on public.accountant_links;
create trigger accountant_links_access_ended
  after update of active on public.accountant_links
  for each row execute function private.accountant_access_ended();

-- Όσα έμειναν ανοιχτά από γραφεία που έχουν ήδη ανακληθεί.
do $$
declare v uuid;
begin
  for v in select distinct owner_id from public.accountant_requests where status = 'open' loop
    perform private.accountant_requests_forget(v);
  end loop;
end $$;

-- ── Δικαιώματα ───────────────────────────────────────────────────────────────
do $$
declare f text;
begin
  foreach f in array array[
    'private.client_identity(uuid)', 'private.bills_as_expenses(uuid, integer)',
    'private.accountant_statement(uuid, integer)', 'private.accountant_requests_forget(uuid)',
    'private.accountant_access_ended()'
  ] loop
    execute format('alter function %s owner to postgres', f);
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.accountant_clients_overview(integer)', 'public.accountant_claim(text)',
    'public.firm_access_history(integer)', 'public.my_accountant_invites()'
  ] loop
    execute format('alter function %s owner to postgres', f);
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
