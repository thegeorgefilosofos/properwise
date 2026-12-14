-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΤΙΜΗ ΑΝΑ ΑΚΙΝΗΤΟ: Ο «ΙΔΙΟΚΤΗΤΗΣ+» ΞΕΚΙΝΑ ΑΠΟ 4,99€
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: απόφαση τιμολόγησης του ιδιοκτήτη, 10/12/2026 (A4). Κανείς δεν
-- πληρώνει σήμερα, άρα καμία υπάρχουσα συνδρομή δεν μεταφέρεται.
--
-- Δύο συναρτήσεις της βάσης αντιγράφουν το lib/billing και οι δοκιμές τις
-- αντιπαραβάλλουν (db-replay, aiLimitsSql.test.ts):
--
--   · `plan_price`: ο «Ιδιοκτήτης+» (`owner`) γίνεται 4,99€ τον μήνα και 49,90€
--     τον χρόνο (10 × μηνιαία). Τα άλλα πακέτα μένουν ως έχουν.
--   · `ai_plan_limits`: ΜΟΝΟ η σάρωση του `owner` αλλάζει, 250 → 100. Βγαίνει
--     από τη νέα τιμή με τον κανόνα του SCAN_LIMITS (lib/billing/aiLimits.ts).
--     Οι 60 ερωτήσεις του μένουν με απόφαση του ιδιοκτήτη
--     (DECIDED_MONTHLY_QUESTIONS). Ολα τα άλλα κλειδιά είναι ίδια με την
--     20261208120000.
--
-- Η `user_plan_rank`, η `plan_max_properties` και η `enforce_property_limit`
-- δεν αλλάζουν. Η χρέωση ανά επιπλέον ακίνητο δεν φτάνει στη βάση ώσπου ο
-- έμπορος να υποστηρίξει χρέωση ανά μονάδα.
--
-- Σειρά βαθμών: free, solo, owner, agency, office (PLAN_RANK_ORDER).
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.plan_price(p_plan text, p_cycle text)
returns numeric language sql immutable
set search_path = public
as $$
  select case
    when p_cycle = 'annual' then
      case p_plan
        when 'solo'   then 54.90
        when 'owner'  then 49.90
        when 'agency' then 299.00
        when 'office' then 799.00
        else 0
      end
    else
      case p_plan
        when 'solo'   then 4.99
        when 'owner'  then 4.99
        when 'agency' then 29.90
        when 'office' then 79.90
        else 0
      end
  end
$$;

create or replace function public.ai_plan_limits()
returns jsonb language sql immutable
set search_path = public
as $$
  select jsonb_build_object(
    'per_minute',   20,
    'day',          jsonb_build_array(0, 10, 20, 50, 150),
    'month',        jsonb_build_array(0, 30, 60, 150, 500),
    'scan',         jsonb_build_array(5, 100, 100, 800, 2100),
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
