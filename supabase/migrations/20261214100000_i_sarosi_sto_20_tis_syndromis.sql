-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΣΑΡΩΣΗ ΣΤΟ 20% ΤΗΣ ΣΥΝΔΡΟΜΗΣ, Ο ΙΔΙΟΣ ΚΑΝΟΝΑΣ ΜΕ ΤΙΣ ΕΡΩΤΗΣΕΙΣ
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: απόφαση του ιδιοκτήτη, 14/12/2026. Το μηνιαίο ταβάνι της σάρωσης
-- έβγαινε από ΟΛΗ τη μηνιαία τιμή (SCAN_SHARE = 1): στο χειρότερο σχήμα ο
-- συνδρομητής που σάρωνε ως το ταβάνι κόστιζε σε μοντέλο όσο πλήρωνε. Τώρα
-- ισχύει το 20% των ερωτήσεων (SCAN_SHARE = AI_SHARE, lib/billing/aiLimits.ts),
-- με δάπεδο τις σαρώσεις της δοκιμής (`trial_scan`).
--
-- Αλλάζει ΜΟΝΟ το κλειδί `scan` της `ai_plan_limits()`:
--   free 5 → 5 · solo 100 → 30 · owner 100 → 30 · agency 800 → 150 · office 2100 → 400
-- Ολα τα άλλα κλειδιά είναι ίδια με την 20261210110000. Η `take_scan_unit`
-- δεν αλλάζει: διαβάζει μόνο την `ai_plan_limits()`. Το
-- lib/billing/aiLimitsSql.test.ts αντιπαραβάλλει τη σειρά με το SCAN_LIMITS.
--
-- Σειρά βαθμών: free, solo, owner, agency, office (PLAN_RANK_ORDER).
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.ai_plan_limits()
returns jsonb language sql immutable
set search_path = public
as $$
  select jsonb_build_object(
    'per_minute',   20,
    'day',          jsonb_build_array(0, 10, 20, 50, 150),
    'month',        jsonb_build_array(0, 30, 60, 150, 500),
    'scan',         jsonb_build_array(5, 30, 30, 150, 400),
    'trial_day',    7,
    'trial_month',  20,
    'trial_scan',   30,
    'tester_day',   30,
    'tester_month', 30,
    'pool',         2000,
    'req_minute',   20,
    'req_day',      jsonb_build_array(150, 150, 150, 400, 400)
  )
$$;
