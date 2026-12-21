-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΟ ΧΩΝΙ ΤΗΣ ΕΓΓΡΑΦΗΣ ΜΕΤΡΑΕΙ ΚΑΙ ΤΟΥΣ ΒΟΗΘΟΥΣ AI
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΑΓΓΙΖΕΤΑΙ ΠΡΟΣΤΑΤΕΥΜΕΝΗ ΔΙΑΔΡΟΜΗ. Ο δημόσιος διακομιστής MCP
-- (supabase/functions/mcp, 21/12/2026) απαντά μέσα στον Claude και στο ChatGPT
-- με σύνδεσμο `?from=assistant` προς τον υπολογιστή. Ο κλειστός κατάλογος
-- πηγών δεν έχει «ai»: όποιος ερχόταν από βοηθό γραφόταν «search» ή «other» και
-- το κανάλι δεν θα ξεχώριζε ποτέ. Πηγή: ανάγνωση του
-- lib/analytics/signupFunnel.ts· όχι νόμος ή ΦΕΚ. Ίδιο μοτίβο με την
-- 20261007170000 (YouTube).
--
-- ΤΙ ΑΛΛΑΖΕΙ. Μόνο ο κατάλογος: η στήλη `source` και ο έλεγχος της
-- `count_signup_step` δέχονται και «ai». Ίδια υπογραφή πέντε παραμέτρων με
-- την 20261113163700, ίδιο όριο 600 κλήσεων το λεπτό, ίδιο ταβάνι 1.000 ανά
-- γραμμή και ημέρα, ίδια RLS χωρίς πολιτική, ίδια δικαιώματα. Κανένα
-- αναγνωριστικό: η λέξη «ai» είναι λέξη καταλόγου, όχι διεύθυνση.
--
-- ΣΕΙΡΑ ΑΝΑΠΤΥΞΗΣ. Αν η εφαρμογή στείλει «ai» πριν από αυτή τη μετανάστευση,
-- η συνάρτηση το απορρίπτει σιωπηλά (όπως κάθε άγνωστη πηγή): χάνεται ένας
-- μετρητής, τίποτα δεν σπάει.
--
-- ΜΕΤΑ ΤΗΝ 20261221130000 (#837), ΜΕ ΟΛΑ ΤΑ ΒΗΜΑΤΑ ΤΗΣ. Η `create or replace`
-- ξαναγράφει ΟΛΗ τη συνάρτηση: όποια τρέξει δεύτερη ορίζει τι μετρά. Η #837
-- πρόσθεσε τα βήματα «confirmed», «elsewhere» και «continued»· αυτή τα κρατά
-- όλα και προσθέτει την πηγή «ai». Το ίδιο και ο έλεγχος `step` του πίνακα,
-- που ξαναγράφεται εδώ με την ίδια ένωση. Το
-- lib/analytics/signupFunnel.test.ts κοκκινίζει όταν οι κατάλογοι της
-- τελευταίας μετανάστευσης διαφέρουν από τους καταλόγους της εφαρμογής.
--
-- ΙΔΙΟΔΥΝΑΜΗ. `drop constraint if exists` πριν από την προσθήκη και
-- `create or replace` για τη συνάρτηση.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.signup_funnel drop constraint if exists signup_funnel_step_check;
alter table public.signup_funnel add constraint signup_funnel_step_check check (step in (
            'view', 'google', 'app_note', 'chrome', 'invalid', 'submit', 'sent', 'error',
            'confirmed', 'elsewhere', 'continued'));

alter table public.signup_funnel drop constraint if exists signup_funnel_source_check;
alter table public.signup_funnel add constraint signup_funnel_source_check check (source in (
            'instagram', 'facebook', 'linkedin', 'tiktok', 'youtube', 'x', 'google', 'search',
            'ai', 'internal', 'direct', 'other'));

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
                         'ai', 'internal', 'direct', 'other')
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

-- Ίδια δικαιώματα με την 20261110152000, στη νέα υπογραφή.
revoke execute on function public.count_signup_step(text, text, boolean, boolean, text) from public;
grant execute on function public.count_signup_step(text, text, boolean, boolean, text) to anon, authenticated, service_role;
