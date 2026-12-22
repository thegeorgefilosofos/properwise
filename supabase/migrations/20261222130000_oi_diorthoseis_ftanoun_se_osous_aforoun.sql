-- ═══════════════════════════════════════════════════════════════════════════
-- ΟΙ ΔΙΟΡΘΩΣΕΙΣ ΦΤΑΝΟΥΝ ΣΕ ΟΣΟΥΣ ΑΦΟΡΟΥΝ, ΜΙΑ ΦΟΡΑ
-- ─────────────────────────────────────────────────────────────────────────
-- ΑΙΤΗΜΑ ΙΔΙΟΚΤΗΤΗ (22/12/2026), ΝΕΑ ΛΕΙΤΟΥΡΓΙΑ. Κάτω από κάθε ποσό μπαίνει η
-- πρόταση «Κάθε ποσό είναι εκτίμηση με την πηγή του. Αν βρεθεί λάθος δικό μας,
-- το διορθώνουμε και σε ειδοποιούμε. Ισχύει πάντα το εκκαθαριστικό της ΑΑΔΕ.»
-- Ως σήμερα κανένας μηχανισμός δεν ειδοποιούσε κανέναν όταν διορθωνόταν ένας
-- κανόνας ή ένα ποσό. Εδώ γίνεται αληθινή για όποιον έχει λογαριασμό.
--
-- ΚΑΜΙΑ ΦΟΡΟΛΟΓΙΚΗ ΤΙΜΗ ΔΕΝ ΑΛΛΑΖΕΙ. Δύο πίνακες, τρεις συναρτήσεις, μία
-- καθημερινή εργασία. Κανένα lib/tax, lib/billing ή μητρώο ισχύος.
--
-- 1. public.corrections: μία γραμμή ανά διόρθωση, γραμμένη από μετάβαση (μόνο ο
--    ρόλος υπηρεσίας γράφει). Περιοχή από κλειστή λίστα (ίδια με το
--    lib/legal/corrections.ts), προαιρετικά τα αναγνωριστικά του μητρώου ισχύος
--    (lib/legal/validity.ts) που άλλαξαν, μία πρόταση σε δύο γλώσσες και η πηγή.
--    Ο συνδεδεμένος διαβάζει· ο anon τίποτα.
-- 2. public.correction_reads: «Εντάξει» στην εφαρμογή. Ο χρήστης διαβάζει και
--    γράφει ΜΟΝΟ τη δική του γραμμή· δεν αλλάζει, δεν σβήνει. Σβήνει μαζί με
--    τον λογαριασμό (on delete cascade).
-- 3. private.correction_concerns(χρήστης, περιοχή): ΠΟΙΟΝ ΑΦΟΡΑ, μία φορά, για
--    την οθόνη και για το email. ΕΝΦΙΑ όποιος έχει ακίνητο· φόρος ενοικίων
--    όποιος έχει ενοικιαστή ή ακίνητο που νοικιάζεται· βραχυχρόνια όποιος έχει
--    βραχυχρόνια· δάνεια όποιος έχει δάνειο· φόρος εισοδήματος, προθεσμίες, ΦΠΑ
--    και μεταβίβαση όλοι (τα υπολογίζει κάθε λογαριασμός, χωρίς στοιχείο που να
--    το δείχνει). Καλύτερα μια ειδοποίηση παραπάνω από έναν επηρεασμένο χωρίς.
-- 4. public.my_corrections(): όσες αφορούν τον συνδεδεμένο, δημοσιεύτηκαν μετά
--    την εγγραφή του (πριν από αυτήν δεν είδε το λάθος ποσό), μέσα στον χρόνο,
--    και δεν τις έχει κλείσει. Η νεότερη πρώτη.
-- 5. public.correction_notice_enqueue(): ΥΠΗΡΕΣΙΑΚΟ email, όχι εμπορικό, από
--    τον ίδιο δρόμο με τα υπόλοιπα (email_outbox → drain_email_outbox →
--    send-lifecycle-email, copy `correction_notice`). Όπως το trial_ending και
--    το feedback_prize_won: είναι υποχρέωσή μας, άρα `transactional`, χωρίς
--    συναίνεση εμπορικών και χωρίς σύνδεσμο απεγγραφής. Μόνο επιβεβαιωμένη,
--    μη διαγραμμένη διεύθυνση. Κλειδί `correction_notice:<διόρθωση>:<χρήστης>`:
--    το `on conflict (dedup_key) do nothing` κρατά το «μία φορά». Ο
--    καθαρισμός των 400 ημερών (20261116172000) σβήνει μόνο κλειδιά που
--    τελειώνουν σε περίοδο, όχι αυτό. Παράθυρο 7 ημερών: μια χαμένη εκτέλεση
--    δεν χάνει μήνυμα, μια παλιά διόρθωση δεν ξαναζωντανεύει. Όποιος την έκλεισε
--    ήδη στην εφαρμογή έχει ειδοποιηθεί και δεν παίρνει email. ΚΑΙ ΜΟΝΟ ΜΕ
--    ΑΝΟΙΧΤΟ `emails_live`: παρότι συναλλακτικό, δεν γράφει σε κανέναν πριν ο
--    ιδιοκτήτης ανοίξει τα email (το trial_ending δεν αλλάζει).
--
-- ΚΑΜΙΑ ΓΡΑΜΜΗ ΔΕΝ ΜΠΑΙΝΕΙ ΕΔΩ. Η μετάβαση φτιάχνει μόνο το σχήμα· η πρώτη
-- διόρθωση θα είναι δική της μετάβαση, με την πηγή της.
-- 6. Καθημερινά στις 07:15 UTC (09:15 ή 10:15 Αθήνα), δίπλα στο trial-ending
--    των 07:10· ποτέ νύχτα, γιατί το συναλλακτικό φεύγει αμέσως.
-- ═══════════════════════════════════════════════════════════════════════════

create schema if not exists private;

-- ── 1. Οι διορθώσεις ────────────────────────────────────────────────────────
create table if not exists public.corrections (
  id           uuid primary key default gen_random_uuid(),
  published_at timestamptz not null default now(),
  area         text not null,
  rule_ids     text[] not null default '{}',
  summary_el   text not null,
  summary_en   text not null,
  source       text not null,
  source_en    text,
  source_url   text,
  created_by   text not null,
  created_at   timestamptz not null default now(),
  constraint corrections_area_check check (area in ('enfia', 'rent_tax', 'income_tax', 'short_term', 'deadlines', 'loans', 'vat', 'transfer_tax')),
  constraint corrections_summary_check check (length(btrim(summary_el)) between 10 and 280 and length(btrim(summary_en)) between 10 and 280),
  constraint corrections_source_check check (length(btrim(source)) > 0 and (source_en is null or length(btrim(source_en)) > 0)),
  constraint corrections_source_url_check check (source_url is null or source_url ~ '^https://[^\s]+$'),
  constraint corrections_created_by_check check (length(btrim(created_by)) > 0)
);
create index if not exists corrections_published_idx on public.corrections (published_at desc);

comment on table public.corrections is
  'Μία γραμμή ανά διόρθωση λάθους δικού μας σε κανόνα ή ποσό. Τη γράφει μετάβαση (ρόλος υπηρεσίας). Ειδοποιεί στην εφαρμογή (my_corrections) και με υπηρεσιακό email (correction_notice_enqueue) όσους αφορά (private.correction_concerns).';

alter table public.corrections enable row level security;
revoke all on table public.corrections from public, anon, authenticated;
grant select on table public.corrections to authenticated;
grant all on table public.corrections to service_role;
drop policy if exists corrections_read on public.corrections;
-- Κάθε συνδεδεμένος διαβάζει κάθε διόρθωση: είναι δημοσίευση, όχι δεδομένο
-- χρήστη. Το ποια τον αφορά το κρίνει η my_corrections.
create policy corrections_read on public.corrections for select to authenticated
  using ((select auth.uid()) is not null);
-- Το δεύτερο βήμα, όπως σε κάθε πίνακα με πολιτική (20261003120000).
drop policy if exists mfa_corrections on public.corrections;
create policy mfa_corrections on public.corrections as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

-- ── 2. Το «Εντάξει» ─────────────────────────────────────────────────────────
create table if not exists public.correction_reads (
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  correction_id uuid not null references public.corrections(id) on delete cascade,
  read_at       timestamptz not null default now(),
  primary key (user_id, correction_id)
);
create index if not exists correction_reads_correction_idx on public.correction_reads (correction_id);

alter table public.correction_reads enable row level security;
revoke all on table public.correction_reads from public, anon, authenticated;
grant select, insert on table public.correction_reads to authenticated;
grant all on table public.correction_reads to service_role;
drop policy if exists correction_reads_own_select on public.correction_reads;
create policy correction_reads_own_select on public.correction_reads for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists correction_reads_own_insert on public.correction_reads;
create policy correction_reads_own_insert on public.correction_reads for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists mfa_correction_reads on public.correction_reads;
create policy mfa_correction_reads on public.correction_reads as restrictive for all to authenticated
  using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()));

-- ── 3. Ποιον αφορά ─────────────────────────────────────────────────────────
create or replace function private.correction_concerns(p_uid uuid, p_area text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_area in ('income_tax', 'deadlines', 'vat', 'transfer_tax') then true
    when p_area = 'enfia' then exists (
      select 1 from public.user_properties p where p.user_id = p_uid)
    when p_area = 'rent_tax' then exists (
      select 1 from public.tenants t where t.user_id = p_uid)
      or exists (
      select 1 from public.user_properties p where p.user_id = p_uid
         and (p.rental_mode in ('long_term', 'short_term') or p.status_detail in ('rented', 'seasonal')))
    when p_area = 'short_term' then exists (
      select 1 from public.user_properties p where p.user_id = p_uid
         and (p.rental_mode = 'short_term' or p.status_detail = 'seasonal'))
    when p_area = 'loans' then exists (
      select 1 from public.loans l where l.user_id = p_uid)
    else false
  end
$$;
revoke all on function private.correction_concerns(uuid, text) from public, anon, authenticated;

-- ── 4. Στην εφαρμογή ───────────────────────────────────────────────────────
create or replace function public.my_corrections()
returns table (id uuid, published_at timestamptz, area text, summary_el text, summary_en text, source text, source_en text, source_url text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.mfa_satisfied() then raise exception 'mfa_required' using errcode = '42501'; end if;
  return query
  select c.id, c.published_at, c.area, c.summary_el, c.summary_en, c.source, c.source_en, c.source_url
    from public.corrections c
    join auth.users u on u.id = (select auth.uid())
   where c.published_at <= now()
     and c.published_at >= u.created_at
     and c.published_at > now() - interval '365 days'
     and not exists (select 1 from public.correction_reads r where r.user_id = u.id and r.correction_id = c.id)
     and private.correction_concerns(u.id, c.area)
   order by c.published_at desc
   limit 10;
end;
$$;
revoke all on function public.my_corrections() from public, anon, authenticated;
grant execute on function public.my_corrections() to authenticated, service_role;

comment on function public.my_corrections() is
  'Οι διορθώσεις που αφορούν τον συνδεδεμένο (private.correction_concerns), δημοσιεύτηκαν μετά την εγγραφή του μέσα στον τελευταίο χρόνο, όσες δεν έχει κλείσει. Η νεότερη πρώτη.';

-- ── 5. Με email ─────────────────────────────────────────────────────────────
create or replace function public.correction_notice_enqueue()
returns integer
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare v_n int;
begin
  -- ΠΡΩΤΑ Ο ΓΕΝΙΚΟΣ ΔΙΑΚΟΠΤΗΣ. Το συναλλακτικό περνά το `emails_live` στην
  -- drain_email_outbox (το trial_ending μένει ως έχει). Η διόρθωση όχι: η πρώτη
  -- πραγματική δεν γράφει σε κανέναν πριν ο ιδιοκτήτης ανοίξει τα email. Όσο
  -- είναι κλειστά, η ειδοποίηση φτάνει μόνο μέσα στην εφαρμογή.
  if not coalesce((select secret = '1' from public.cron_secrets where name = 'emails_live' limit 1), false) then
    return 0;
  end if;
  insert into public.email_outbox (copy_id, to_email, to_name, params, category, dedup_key, scheduled_for)
  select 'correction_notice',
         lower(trim(u.email)),
         coalesce(nullif(trim(bp.owner_name), ''), nullif(trim(bp.full_name), '')),
         jsonb_build_object(
           'name', coalesce(nullif(trim(bp.owner_name), ''), nullif(trim(bp.full_name), '')),
           'area', c.area,
           'summaryEl', c.summary_el,
           'summaryEn', c.summary_en,
           'source', c.source,
           'sourceEn', c.source_en,
           'sourceUrl', c.source_url,
           'correctionDate', to_char(c.published_at at time zone 'Europe/Athens', 'DD/MM/YYYY')
         ),
         'transactional',
         'correction_notice:' || c.id || ':' || u.id,
         now()
    from public.corrections c
    join auth.users u on u.created_at <= c.published_at
    left join public.billing_profiles bp on bp.user_id = u.id
   where c.published_at <= now()
     and c.published_at > now() - interval '7 days'
     and u.email is not null and trim(u.email) <> ''
     and u.email_confirmed_at is not null
     and u.deleted_at is null
     and not exists (select 1 from public.correction_reads r where r.user_id = u.id and r.correction_id = c.id)
     and private.correction_concerns(u.id, c.area)
  on conflict (dedup_key) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;
revoke all on function public.correction_notice_enqueue() from public, anon, authenticated;
grant execute on function public.correction_notice_enqueue() to service_role;

comment on function public.correction_notice_enqueue() is
  'Υπηρεσιακό email correction_notice μία φορά ανά διόρθωση και χρήστη που αφορά (private.correction_concerns), για διορθώσεις των τελευταίων 7 ημερών. Όχι σε όποιον την έκλεισε ήδη στην εφαρμογή. Κλειδί correction_notice:<διόρθωση>:<χρήστης>.';

-- ── 6. Κάθε μέρα ────────────────────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron δεν είναι ενεργό: η ειδοποίηση διορθώσεων δεν προγραμματίζεται';
    return;
  end if;
  if exists (select 1 from cron.job where jobname = 'correction-notice-daily') then
    perform cron.unschedule('correction-notice-daily');
  end if;
  -- 07:15 UTC, μετά το trial-ending των 07:10.
  perform cron.schedule('correction-notice-daily', '15 7 * * *', $cron$ select public.correction_notice_enqueue(); $cron$);
end $$;
