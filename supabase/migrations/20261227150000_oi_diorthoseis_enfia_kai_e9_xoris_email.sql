-- ═══════════════════════════════════════════════════════════════════════════
-- ΟΙ ΔΙΟΡΘΩΣΕΙΣ ΕΝΦΙΑ ΚΑΙ Ε9 ΦΑΙΝΟΝΤΑΙ ΣΤΗΝ ΕΦΑΡΜΟΓΗ, ΧΩΡΙΣ EMAIL
-- ─────────────────────────────────────────────────────────────────────────
-- ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ (27/12/2026): «Να γίνει αλλά να μην πάει σε κανένα mail».
-- Ως σήμερα κάθε γραμμή του public.corrections έμπαινε στην ουρά των email την
-- επόμενη 07:15 UTC (correction-notice-daily). Τώρα το email θέλει ρητή επιλογή
-- ανά διόρθωση. Η ειδοποίηση μέσα στην εφαρμογή μένει ως έχει: τηρεί το «Αν
-- βρεθεί λάθος δικό μας, το διορθώνουμε και σε ειδοποιούμε».
--
-- 1. public.corrections.send_email, προεπιλογή ΟΧΙ. Όποια διόρθωση πρέπει να
--    φύγει και με email το γράφει η δική της μετάβαση.
-- 2. public.correction_notice_enqueue(): μόνο όσες έχουν send_email. Τίποτα
--    άλλο δεν αλλάζει σε αυτήν (ίδια υπογραφή, ίδιο κλειδί, ίδιο emails_live).
-- 3. Δύο διορθώσεις δικών μας λαθών, με σταθερό id ώστε να ξανατρέχει το staging.
--    ΕΝΦΙΑ: ν. 5219/2025 (ΦΕΚ Α΄ 130/18.07.2025), άρθρα 6, 11 και 13.
--    Ε9: ν. 5219/2025 άρθρο 2 παρ. 8, όπως ισχύει με το άρθρο 128 παρ. 2
--    ν. 5313/2026 (ΦΕΚ Α΄ 102/25.06.2026). Η 31/01/2027 είναι Κυριακή, άρα 01/02/2027.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.corrections add column if not exists send_email boolean not null default false;
comment on column public.corrections.send_email is
  'Φεύγει και email; Προεπιλογή όχι (απόφαση ιδιοκτήτη 27/12/2026): η διόρθωση φαίνεται μόνο στην εφαρμογή, εκτός αν η μετάβασή της γράψει ρητά true.';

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
   where c.send_email
     and c.published_at <= now()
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
  'Υπηρεσιακό email correction_notice μία φορά ανά διόρθωση και χρήστη που αφορά (private.correction_concerns), για διορθώσεις των τελευταίων 7 ημερών με send_email, ΜΟΝΟ με emails_live = 1. Όχι σε όποιον την έκλεισε ήδη στην εφαρμογή. Κλειδί correction_notice:<διόρθωση>:<χρήστης>.';

insert into public.corrections (id, area, summary_el, summary_en, source, source_en, source_url, created_by, send_email) values
  ('d1a70000-2712-4000-8000-000000000001', 'enfia',
   'Η εκτίμηση ΕΝΦΙΑ δεν υπολόγιζε σωστά τη φορολογητέα αξία του ακινήτου και άφηνε έξω τον συντελεστή πρόσοψης. Το διορθώσαμε, οπότε το ποσό σου μπορεί να άλλαξε. Ισχύει πάντα το εκκαθαριστικό.',
   'The ENFIA estimate got the taxable value of the property wrong and left out the frontage coefficient. We have corrected it, so your amount may have changed. Your assessment notice always prevails.',
   'ν. 5219/2025, άρθρα 6, 11 και 13 (ΦΕΚ Α΄ 130/18.07.2025)', 'Law 5219/2025, Articles 6, 11 and 13 (Government Gazette A 130/18.07.2025)',
   'https://api.et.gr/apiFEK/1/2025/130/pdf#page=7', 'PROPERWISE', false),
  ('d1a70000-2712-4000-8000-000000000002', 'deadlines',
   'Το ημερολόγιο έγραφε για το Ε9 τέλος Φεβρουαρίου. Η σωστή προθεσμία είναι η 31η Ιανουαρίου. Για ό,τι άλλαξε στα ακίνητά σου το 2026 λήγει στις 01/02/2027, γιατί η 31/01 είναι Κυριακή.',
   'The calendar showed the end of February for form E9. The correct deadline is 31 January. For anything that changed in your properties in 2026 it is 1 February 2027, because 31 January is a Sunday.',
   'ν. 5219/2025, άρθρο 2 παρ. 8, όπως ισχύει με τον ν. 5313/2026 (ΦΕΚ Α΄ 102/25.06.2026)', 'Law 5219/2025, Article 2(8), as amended by Law 5313/2026 (Government Gazette A 102/25.06.2026)',
   'https://api.et.gr/apiFEK/1/2026/102/pdf#page=91', 'PROPERWISE', false)
on conflict (id) do nothing;
