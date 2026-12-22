-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΠΗΓΗ ΤΗΣ ΔΙΟΡΘΩΣΗΣ ΚΑΙ ΣΤΑ ΑΓΓΛΙΚΑ· ΚΑΝΕΝΑ EMAIL ΠΡΙΝ ΑΝΟΙΞΟΥΝ ΤΑ EMAIL
-- ─────────────────────────────────────────────────────────────────────────
-- Δεύτερος γύρος του 20261222130000 (αίτημα ιδιοκτήτη, νέα λειτουργία). Καμία
-- φορολογική τιμή δεν αλλάζει. Χωριστή μετάβαση, όχι αλλαγή της πρώτης: εκείνη
-- εφαρμόστηκε ήδη στο staging.
--
-- ΓΙΑΤΙ ΚΑΜΙΑ ΣΥΝΑΡΤΗΣΗ ΔΕΝ ΑΛΛΑΖΕΙ ΣΧΗΜΑ. Το staging μοιράζεται ανάμεσα στα
-- κλαδιά: το deploy ενός άλλου κλαδιού σημειώνει ως `reverted` τις εκδόσεις που
-- δεν έχει. Η επόμενη ανάπτυξη αυτού του κλαδιού τις ξανατρέχει πάνω στο
-- σχήμα που έμεινε. Η πρώτη μορφή αυτού του γύρου άλλαζε τις στήλες επιστροφής
-- της my_corrections() και σκόνταψε εκεί με 42P13 («cannot change return type
-- of existing function»). Η my_corrections() μένει όπως τη γράφει η 130000· η
-- αγγλική πηγή διαβάζεται από τον πίνακα, που ο συνδεδεμένος διαβάζει ήδη.
-- Η correction_notice_enqueue() κρατά την ίδια υπογραφή (integer, χωρίς
-- ορίσματα), οπότε το `create or replace` ξανατρέχει χωρίς σφάλμα.
--
-- 1. public.corrections.source_en: η πηγή στα αγγλικά, προαιρετική. Χωρίς
--    αυτήν η οθόνη και το email δείχνουν τη `source`.
-- 2. public.correction_notice_enqueue(): ΜΟΝΟ με ανοιχτό `emails_live`. Το
--    συναλλακτικό περνά τον διακόπτη στη drain_email_outbox (το trial_ending
--    μένει ως έχει). Η διόρθωση όχι: η πρώτη πραγματική δεν γράφει σε κανέναν
--    πριν ο ιδιοκτήτης ανοίξει τα email· ως τότε φτάνει μόνο στην εφαρμογή.
--    Και περνά την αγγλική πηγή στο email (`sourceEn`).
--
-- ΚΑΜΙΑ ΓΡΑΜΜΗ ΔΕΝ ΜΠΑΙΝΕΙ ΕΔΩ. Η πρώτη διόρθωση θα είναι δική της μετάβαση.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.corrections add column if not exists source_en text;
alter table public.corrections drop constraint if exists corrections_source_en_check;
alter table public.corrections add constraint corrections_source_en_check
  check (source_en is null or length(btrim(source_en)) > 0);

create or replace function public.correction_notice_enqueue()
returns integer
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare v_n int;
begin
  -- Πρώτα ο γενικός διακόπτης: όσο είναι κλειστός, τίποτα στην ουρά.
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
  'Υπηρεσιακό email correction_notice μία φορά ανά διόρθωση και χρήστη που αφορά (private.correction_concerns), για διορθώσεις των τελευταίων 7 ημερών, ΜΟΝΟ με emails_live = 1. Όχι σε όποιον την έκλεισε ήδη στην εφαρμογή. Κλειδί correction_notice:<διόρθωση>:<χρήστης>.';
