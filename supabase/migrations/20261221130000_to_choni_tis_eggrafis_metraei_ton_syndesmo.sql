-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΧΩΝΙ ΤΗΣ ΕΓΓΡΑΦΗΣ ΜΕΤΡΑΕΙ ΚΑΙ ΤΙ ΓΙΝΕΤΑΙ ΜΕ ΤΟΝ ΣΥΝΔΕΣΜΟ ΤΟΥ EMAIL
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: μέτρηση της public.signup_funnel, 12 εβδομάδες ως 21/12/2026. Μέσα σε
-- εφαρμογή (Instagram, Facebook): 12 προβολές, 12 οδηγίες για τη Google, 0
-- «Άνοιγμα στον Chrome», 2 υποβολές, 2 email επιβεβαίωσης. Εκτός εφαρμογής:
-- 217 προβολές, 2 υποβολές. Το χωνί σταματούσε στο «sent»: δεν ξέραμε πόσοι
-- πάτησαν τον σύνδεσμο ούτε πόσοι τον άνοιξαν σε ΑΛΛΟ πρόγραμμα από εκείνο της
-- εγγραφής. Αυτό συμβαίνει σε κάθε εγγραφή μέσα στο Instagram ή στο Facebook:
-- το email ανοίγει από την εφαρμογή του ταχυδρομείου, στο Safari ή στον Chrome,
-- και η ανταλλαγή PKCE αποτυγχάνει γιατί το κλειδί έμεινε στην εφαρμογή.
--
-- ΤΙ ΑΛΛΑΖΕΙ. Τρία νέα βήματα στον κλειστό κατάλογο:
--   confirmed  ο σύνδεσμος άνοιξε στο ίδιο πρόγραμμα· η συνεδρία στήθηκε
--   elsewhere  ο σύνδεσμος άνοιξε σε άλλο πρόγραμμα· email επιβεβαιωμένο, χωρίς συνεδρία
--   continued  «Επιβεβαίωσα το email» στην καρτέλα της εγγραφής και η σύνδεση πέρασε
-- Τα δύο πρώτα τα μετρά ο διακομιστής (app/auth/callback/route.ts), το τρίτο η
-- σελίδα εγγραφής (lib/analytics/signupFunnel.ts). Οι δύο κατάλογοι κρίνονται
-- ίσοι από το lib/analytics/signupFunnel.test.ts.
--
-- ΤΙ ΔΕΝ ΑΛΛΑΖΕΙ. Μόνο μετρητές ανά ημέρα· κανένα αναγνωριστικό, καμία IP,
-- κανένα User-Agent, καμία διεύθυνση email. Ίδιες πηγές, ίδιες είσοδοι, ίδιο
-- ταβάνι 1.000 ανά γραμμή και ημέρα, ίδιο όριο 600 κλήσεων το λεπτό, ίδια RLS
-- χωρίς πολιτική, ίδια υπογραφή και ίδια δικαιώματα με την 20261113163700.
--
-- ΣΕΙΡΑ ΑΝΑΠΤΥΞΗΣ. Αν η εφαρμογή στείλει νέο βήμα πριν από αυτή τη
-- μετανάστευση, η συνάρτηση το απορρίπτει σιωπηλά: χάνεται ένας μετρητής, η
-- εγγραφή δεν επηρεάζεται. Η supabase-deploy.yml την εφαρμόζει με το push στο main.
--
-- ΠΡΟΣΟΧΗ ΣΕ ΠΑΡΑΛΛΗΛΗ ΑΛΛΑΓΗ ΤΟΥ ΚΑΤΑΛΟΓΟΥ. Η συνάρτηση ξαναγράφεται ολόκληρη
-- (`create or replace`): όποια μετανάστευση τρέξει αργότερα κρατά ΜΟΝΟ τους
-- δικούς της καταλόγους. Μια νέα πηγή ή είσοδος από άλλο κλαδί πρέπει να
-- γράψει και τα βήματα αυτής εδώ· το ίδιο ισχύει αντίστροφα.
--
-- ΙΔΙΟΔΥΝΑΜΗ. `drop constraint if exists` πριν από την προσθήκη και
-- `create or replace` για τη συνάρτηση.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.signup_funnel drop constraint if exists signup_funnel_step_check;
alter table public.signup_funnel add constraint signup_funnel_step_check check (step in (
            'view', 'google', 'app_note', 'chrome', 'invalid', 'submit', 'sent', 'error',
            'confirmed', 'elsewhere', 'continued'));

create or replace function public.count_signup_step(
  p_step text, p_source text, p_in_app boolean, p_mobile boolean, p_entry text default 'other'
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_minute timestamptz := date_trunc('minute', now());
  v_n integer;
begin
  if p_step not in ('view', 'google', 'app_note', 'chrome', 'invalid', 'submit', 'sent', 'error',
                    'confirmed', 'elsewhere', 'continued')
     or p_source not in ('instagram', 'facebook', 'linkedin', 'tiktok', 'youtube', 'x', 'google', 'search',
                         'internal', 'direct', 'other')
     or p_entry is null
     or p_entry not in ('home', 'guide', 'calculator', 'pricing', 'other')
     or p_in_app is null or p_mobile is null then
    return;
  end if;

  -- Όριο ρυθμού: πάνω από 600 κλήσεις το λεπτό, για όλους μαζί, δεν μετρούν.
  insert into private.signup_funnel_minute as m (minute, n) values (v_minute, 1)
  on conflict (minute) do update set n = m.n + 1
  returning n into v_n;
  if v_n > 600 then
    return;
  end if;
  delete from private.signup_funnel_minute where minute < v_minute - interval '1 hour';

  insert into public.signup_funnel as f (day, step, source, in_app, mobile, entry, n)
  values ((now() at time zone 'Europe/Athens')::date, p_step, p_source, p_in_app, p_mobile, p_entry, 1)
  on conflict (day, step, source, in_app, mobile, entry)
  -- Ταβάνι ανά γραμμή και ημέρα, όπως στην 20260930140000.
  do update set n = f.n + 1 where f.n < 1000;
end;
$function$;

-- Ίδια δικαιώματα με την 20261113163700.
revoke execute on function public.count_signup_step(text, text, boolean, boolean, text) from public;
grant execute on function public.count_signup_step(text, text, boolean, boolean, text) to anon, authenticated, service_role;
