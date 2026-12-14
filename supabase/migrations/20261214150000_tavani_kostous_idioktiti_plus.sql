-- ═══════════════════════════════════════════════════════════════════════════
-- ΤΑΒΑΝΙ ΚΟΣΤΟΥΣ ΣΤΟΝ «ΙΔΙΟΚΤΗΤΗΣ+»: ΟΙ ΣΑΡΩΣΕΙΣ ΣΤΟΝ ΔΙΚΟ ΤΟΥΣ ΚΑΝΟΝΑ
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: ανάθεση του ιδιοκτήτη, 14/12/2026 (έκθεση ιδρυτή, εύρημα Τ2 και
-- βελτίωση 5). Μέτρηση από τις σταθερές του κώδικα (lib/billing/aiLimits.ts,
-- lib/assistant/model.ts, lib/billing/plans.ts), με αριθμητική στο
-- lib/billing/aiLimits.test.ts:
--   · 60 ερωτήσεις (DECIDED_MONTHLY_QUESTIONS) × COST_PER_REQUEST_EUR
--   · σαρώσεις × COST_PER_SCAN_USD / USD_PER_EUR, όλες στο χειρότερο σχήμα
--   · απέναντι στην ετήσια τιμή ανά μήνα χωρίς ΦΠΑ και προμήθεια εμπόρου.
-- Με το δάπεδο της δοκιμής (30 σαρώσεις) το σύνολο περνούσε την καθαρή τιμή·
-- με τον κανόνα του 20% χωρίς δάπεδο (20 σαρώσεις) μένει κάτω.
--
-- Αλλάζει ΜΟΝΟ η θέση του «Ιδιοκτήτης+» στο κλειδί `scan` της `ai_plan_limits()`:
--   free 5 → 5 · solo 30 → 30 · owner 30 → 20 · agency 150 → 150 · office 400 → 400
-- Ολα τα άλλα κλειδιά είναι ίδια με την 20261214110000. Η `take_scan_unit`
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
    'day',          jsonb_build_array(5, 10, 20, 50, 150),
    'month',        jsonb_build_array(5, 30, 60, 150, 500),
    'scan',         jsonb_build_array(5, 30, 20, 150, 400),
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
