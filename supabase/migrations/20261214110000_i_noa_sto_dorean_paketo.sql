-- ═══════════════════════════════════════════════════════════════════════════
-- Η ΝΟΑ ΣΤΟ ΔΩΡΕΑΝ ΠΑΚΕΤΟ: ΠΕΝΤΕ ΕΡΩΤΗΣΕΙΣ ΤΟΝ ΜΗΝΑ, ΕΚΤΟΣ ΔΕΞΑΜΕΝΗΣ
-- ─────────────────────────────────────────────────────────────────────────
-- ΠΗΓΗ: απόφαση του ιδιοκτήτη, 14/12/2026. Ο «Ιδιοκτήτης» (`free`, βαθμός 0)
-- ήταν από 25/09/2026 χωρίς Νόα: `month` και `day` μηδέν και η `take_ai_unit`
-- αρνιόταν με λόγο `plan`. Μετά τη δοκιμή ο λογαριασμός παίρνει πέντε ερωτήσεις
-- τον μήνα (FREE_QUESTIONS_PER_MONTH, lib/billing/plans.ts).
--
--   · `ai_plan_limits`: `month` free 0 → 5 και `day` free 0 → 5 (το ημερήσιο
--     βγαίνει ίσο με το μηνιαίο από το `dailyFrom`). Ολα τα άλλα κλειδιά ίδια
--     με την 20261214100000.
--   · `take_ai_unit`: ο βαθμός 0 ΔΕΝ χρεώνει την κοινή δεξαμενή. Αλλιώς κάθε
--     λογαριασμός χωρίς συνδρομή θα έτρωγε θέσεις από τους δοκιμαστές του
--     μήνα (`pool` 2000 = 100 × 20) και η δοκιμή θα έκλεινε για όσους
--     ήρθαν να δοκιμάσουν. Ιδιος κανόνας με τη σάρωση (`v_charge … v_r >= 1`).
--     Η δεξαμενή μένει όπως ήταν: ίδιο ταβάνι, ίδιοι που αντλούν.
--
-- Η `bump_ai_usage` είναι περιτύλιγμα της `take_ai_unit` και δεν αλλάζει. Η
-- `refund_ai_unit` επιστρέφει στη δεξαμενή μόνο ό,τι το αίτημα χρέωσε
-- (`ai_usage_requests.pool`), άρα δεν αλλάζει. Το lib/billing/aiLimitsSql.test.ts
-- αντιπαραβάλλει τα όρια και τον όρο της δεξαμενής με το aiLimits.ts.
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

create or replace function public.take_ai_unit(p_uid uuid, p_request_id uuid)
returns json language plpgsql security definer set search_path to 'public' as $$
declare
  v_now     timestamptz := now();
  v_min     timestamptz := date_trunc('minute', v_now);
  v_day     date        := (v_now at time zone 'Europe/Athens')::date;
  v_mon     date        := date_trunc('month', (v_now at time zone 'Europe/Athens'))::date;
  v_lim     jsonb       := public.ai_plan_limits();
  v_lminute integer     := (v_lim->>'per_minute')::integer;
  v_lpool   integer     := (v_lim->>'pool')::integer;
  v_plan    text;
  v_tester  timestamptz;
  v_cplan   text;
  v_cuntil  timestamptz;
  v_pay     boolean;
  v_comp    boolean;
  v_cr      integer;
  v_pool    boolean;
  v_rank    integer;
  v_r       integer;
  v_lday    integer;
  v_lmon    integer;
  v_minc    integer;
  v_dayc    integer;
  v_monc    integer;
  v_deny    text;
  v_cur     record;
begin
  if p_uid is null or p_request_id is null then
    return json_build_object('allowed', false, 'reason', 'auth');
  end if;

  -- ΤΑ ΟΡΙΑ ΤΑ ΞΕΡΕΙ ΜΟΝΟ Ο ΔΙΑΚΟΜΙΣΤΗΣ. Η ίδια λογική με τη bump_ai_usage της
  -- 20261002100000, χωρίς το `least` με τον καλούντα: δεν υπάρχει καλών.
  v_rank := coalesce(public.user_plan_rank(p_uid), 0);
  v_r := case when v_rank between 0 and jsonb_array_length(v_lim->'month') - 1 then v_rank else 0 end;
  v_lday := (v_lim->'day'->>v_r)::integer;
  v_lmon := (v_lim->'month'->>v_r)::integer;

  select plan, tester_since, comp_plan, comp_until into v_plan, v_tester, v_cplan, v_cuntil
    from public.billing_profiles where user_id = p_uid;
  v_pay := coalesce(v_plan, 'free') in ('solo', 'owner', 'agency', 'office');
  -- ΔΩΡΟ ΣΕ ΙΣΧΥ: πακέτο με βαθμό και λήξη που δεν πέρασε, όπως το μετρά η
  -- user_plan_rank (20260927200000). Δίνει τα όρια του ΔΙΚΟΥ ΤΟΥ πακέτου.
  v_cr := case when v_cuntil is not null and v_cuntil > v_now then public.plan_rank(v_cplan) else 0 end;
  v_comp := not v_pay and v_cr between 1 and jsonb_array_length(v_lim->'month') - 1;
  -- Μόνο ο μη πληρώνων χωρίς δώρο σε ΑΝΥΨΩΜΕΝΟ βαθμό (δοκιμή, Συνεργάτης)
  -- κοστίζει από την κοινή δεξαμενή. Ο δωρεάν «Ιδιοκτήτης» (βαθμός 0) έχει
  -- τις δικές του ερωτήσεις εκτός δεξαμενής, όπως οι σαρώσεις του (`v_charge`).
  v_pool := not v_pay and not v_comp and v_r >= 1;
  -- Ο μη πληρώνων χωρίς δώρο δεν παίρνει ποτέ περισσότερα από το πακέτο της δοκιμής.
  if v_pool then
    v_lday := least(v_lday, (v_lim->>'trial_day')::integer);
    v_lmon := least(v_lmon, (v_lim->>'trial_month')::integer);
  end if;
  -- Το δώρο παίρνει τα όρια του πακέτου του, όχι ενός ψηλότερου βαθμού που
  -- ο λογαριασμός έχει για άλλον λόγο (δοκιμή, Συνεργάτης).
  if v_comp then
    v_lday := least(v_lday, (v_lim->'day'->>v_cr)::integer);
    v_lmon := least(v_lmon, (v_lim->'month'->>v_cr)::integer);
  end if;
  -- Ο δοκιμαστής κόβεται τελευταίος, ώστε να κόβει και τον «πληρωμένο».
  if v_tester is not null then
    v_lday := least(v_lday, (v_lim->>'tester_day')::integer);
    v_lmon := least(v_lmon, (v_lim->>'tester_month')::integer);
  end if;

  -- Πακέτο χωρίς Νόα σταματά εδώ, πριν γραφτεί οτιδήποτε. Από 20261214110000
  -- κανένα πακέτο δεν έχει μηδέν· ο έλεγχος μένει για όποιο μπει.
  if v_lmon <= 0 or v_lday <= 0 then
    return json_build_object('allowed', false, 'reason', 'plan', 'rank', v_rank);
  end if;

  -- ΟΛΑ Ή ΤΙΠΟΤΑ. Ό,τι γράφεται μέσα σε αυτό το μπλοκ σβήνει με την άρνηση.
  begin
    insert into public.ai_usage_requests (request_id, user_id, kind, period, day, pool)
      values (p_request_id, p_uid, 'ai', v_mon, v_day, v_pool)
      on conflict (request_id) do nothing;
    if not found then
      raise exception using errcode = 'PWU01', message = 'duplicate';
    end if;

    -- Ο μετρητής ανεβαίνει ΜΟΝΟ αν και τα τρία όρια έχουν χώρο. Σε READ
    -- COMMITTED η συνθήκη ξαναελέγχεται στη νεότερη έκδοση της γραμμής· σε
    -- REPEATABLE READ και SERIALIZABLE μια ταυτόχρονη αλλαγή δίνει 40001.
    insert into public.ai_usage (user_id, minute_bucket, minute_count, day, day_count, month, month_count, updated_at)
      values (p_uid, v_min, 1, v_day, 1, v_mon, 1, v_now)
    on conflict (user_id) do update set
      minute_count  = case when public.ai_usage.minute_bucket = v_min then public.ai_usage.minute_count + 1 else 1 end,
      minute_bucket = v_min,
      day_count     = case when public.ai_usage.day   = v_day then public.ai_usage.day_count   + 1 else 1 end,
      day           = v_day,
      month_count   = case when public.ai_usage.month = v_mon then public.ai_usage.month_count + 1 else 1 end,
      month         = v_mon,
      updated_at    = v_now
    where (case when public.ai_usage.month = v_mon then public.ai_usage.month_count else 0 end) < v_lmon
      and (case when public.ai_usage.day   = v_day then public.ai_usage.day_count   else 0 end) < v_lday
      and (case when public.ai_usage.minute_bucket = v_min then public.ai_usage.minute_count else 0 end) < v_lminute
    returning minute_count, day_count, month_count into v_minc, v_dayc, v_monc;
    if not found then
      raise exception using errcode = 'PWU01', message = 'user';
    end if;

    -- Η ΔΕΞΑΜΕΝΗ ΤΕΛΕΥΤΑΙΑ, μόνο για ό,τι κατά τα άλλα περνά.
    if v_pool then
      insert into public.ai_budget (month, free_count, updated_at)
        values (v_mon, 1, v_now)
      on conflict (month) do update set
        free_count = public.ai_budget.free_count + 1,
        updated_at = v_now
      where public.ai_budget.free_count < v_lpool;
      if not found then
        raise exception using errcode = 'PWU01', message = 'pool';
      end if;
    end if;
  exception when sqlstate 'PWU01' then
    v_deny := sqlerrm;
  end;

  if v_deny = 'duplicate' then
    return json_build_object('allowed', false, 'reason', 'duplicate', 'rank', v_rank);
  end if;
  if v_deny = 'pool' then
    return json_build_object('allowed', false, 'reason', 'pool', 'rank', v_rank);
  end if;
  if v_deny = 'user' then
    -- Ποιο όριο έκλεισε. Μόνο ανάγνωση: η απόφαση έχει ήδη παρθεί.
    select case when month = v_mon then month_count else 0 end as monc,
           case when day = v_day then day_count else 0 end as dayc
      into v_cur from public.ai_usage where user_id = p_uid;
    return json_build_object(
      'allowed', false,
      'reason', case when v_cur.monc >= v_lmon then 'month'
                     when v_cur.dayc >= v_lday then 'day'
                     else 'minute' end,
      'rank', v_rank,
      'month', v_cur.monc, 'month_limit', v_lmon,
      'day', v_cur.dayc, 'day_limit', v_lday);
  end if;

  return json_build_object(
    'allowed', true, 'rank', v_rank, 'paying', v_pay,
    'comp', v_comp, 'pool', v_pool,
    'tester', v_tester is not null,
    'minute', v_minc, 'day', v_dayc, 'month', v_monc,
    'day_limit', v_lday, 'month_limit', v_lmon,
    'request_id', p_request_id
  );
end; $$;

revoke all on function public.take_ai_unit(uuid, uuid) from public, anon, authenticated;
grant execute on function public.take_ai_unit(uuid, uuid) to service_role;

comment on function public.take_ai_unit(uuid, uuid) is
  'Χρεώνει μία ερώτηση στη Νόα πριν από την κλήση στον πάροχο. Όρια μόνο από ai_plan_limits() και το πακέτο· το δώρο σε ισχύ (comp_plan/comp_until) παίρνει τα όρια του πακέτου του, εκτός δεξαμενής· ο δωρεάν βαθμός 0 έχει τις ερωτήσεις του εκτός δεξαμενής· άρνηση χωρίς καμία εγγραφή· η δεξαμενή τελευταία. Μόνο service_role.';
