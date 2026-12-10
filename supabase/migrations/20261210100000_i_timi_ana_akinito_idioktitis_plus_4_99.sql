-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΤΙΜΗ ΑΝΑ ΑΚΙΝΗΤΟ: Ο «ΙΔΙΟΚΤΗΤΗΣ+» ΞΕΚΙΝΑ ΑΠΟ 4,99€ (απόφαση ιδιοκτήτη A4)
-- ─────────────────────────────────────────────────────────────────────────
-- ΓΙΑΤΙ ΧΡΕΙΑΖΕΤΑΙ ΜΕΤΑΒΑΣΗ. Δύο συναρτήσεις της βάσης αντιγράφουν το PLANS του
-- lib/billing/plans.ts και το db-replay / aiLimitsSql.test.ts τις αντιπαραβάλλουν:
--
--   · `plan_price`: ο «Ιδιοκτήτης+» (`owner`) γίνεται 4,99€ τον μήνα και 49,90€
--     τον χρόνο (10 × μηνιαία, δύο μήνες δωρεάν). Η ετήσια του `solo` μένει 54,90.
--   · `ai_plan_limits`: το πακέτο ερωτήσεων βγαίνει από την τιμή (20% της
--     συνδρομής, lib/billing/aiLimits.ts). Στα 4,99€ ο `owner` παίρνει όσα το
--     `solo`: 30 τον μήνα και 10 την ημέρα. Οι άλλες θέσεις μένουν ως έχουν.
--
-- ΤΙ ΔΕΝ ΑΛΛΑΖΕΙ. Η `user_plan_rank`, η `plan_max_properties` και η
-- `enforce_property_limit` μένουν ίδιες: ο κατάλογος των πέντε κλειδιών
-- (free, solo, owner, agency, office) δεν μετακινείται, άρα καμία αποθηκευμένη
-- γραμμή και κανένας έλεγχος δικαιωμάτων δεν αλλάζει. Τα `agency` και `office`
-- κρατούν τις τιμές τους (29,90 / 79,90 μηνιαία, 299 / 799 ετήσια).
--
-- ΣΕΙΡΑ ΘΕΣΕΩΝ: free, solo, owner, agency, office (PLAN_RANK_ORDER).
-- Σάρωση, δοκιμή, δοκιμαστές και δεξαμενή μένουν όπως στην 20261003100000.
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
    'day',          jsonb_build_array(0, 10, 10, 50, 150),
    'month',        jsonb_build_array(0, 30, 30, 150, 500),
    'scan',         jsonb_build_array(5, null, null, null, null),
    'trial_day',    7,
    'trial_month',  20,
    'trial_scan',   30,
    'tester_day',   30,
    'tester_month', 30,
    'pool',         2000
  )
$$;
