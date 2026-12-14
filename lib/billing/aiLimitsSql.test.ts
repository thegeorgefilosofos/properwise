// npx tsx lib/billing/aiLimitsSql.test.ts
//
// ΤΑ ΟΡΙΑ ΖΟΥΝ ΣΕ ΔΥΟ ΜΕΡΗ ΚΑΙ ΠΡΕΠΕΙ ΝΑ ΛΕΝΕ ΤΟ ΙΔΙΟ. Το lib/billing/aiLimits.ts
// τα δείχνει στην οθόνη και στο /paketa· η `ai_plan_limits()` της βάσης τα
// επιβάλλει (20261002100000, 20261005150000). Αν αλλάξει το ένα χωρίς το άλλο, ο χρήστης
// διαβάζει «30 ερωτήσεις» και η βάση τον σταματά στις 20, ή το αντίστροφο.
// Διαβάζεται η ΤΕΛΕΥΤΑΙΑ μετάβαση που ορίζει ΚΑΘΕ συνάρτηση, χωριστά: η
// 20261003100000 ξαναγράφει την `ai_plan_limits` και τη `bump_scan_usage`
// χωρίς να αγγίξει τη `bump_ai_usage`, που μένει στην 20261002100000.
import { readFileSync, readdirSync } from 'node:fs'
import {
  dailyLimitsByRank, aiLimitsFor, effectiveAiLimits, SCAN_LIMITS, TRIAL_LIMITS,
  FREE_POOL_PER_MONTH, MAX_PER_MINUTE, PLAN_RANK_ORDER, TRIAL_SCANS_PER_MONTH,
} from './aiLimits'
import * as limits from './requestLimits'
// Νέο όνομα (10.12.2026)· με `*` ώστε ο παλιός κώδικας να κοκκινίζει στον έλεγχο.
// Το ημερήσιο φράγμα ανά πακέτο (απόφαση ιδιοκτήτη 10.12.2026: 400 στα
// «Επαγγελματίας» και «Επαγγελματίας+», 150 στα άλλα).
const REQUESTS_PER_DAY = (limits as unknown as { REQUESTS_PER_DAY?: Record<string, number> }).REQUESTS_PER_DAY

let pass = 0, fail = 0
function eq(name: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got), w = JSON.stringify(want)
  if (g === w) pass++; else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`) }
}

const dir = 'supabase/migrations'
const files = readdirSync(dir).filter(f => f.endsWith('.sql')).sort().reverse()
/** Το σώμα της συνάρτησης όπως το ορίζει η ΤΕΛΕΥΤΑΙΑ μετάβαση που την ορίζει. */
function latest(fn: string): string {
  const head = `create or replace function public.${fn}`
  const file = files.find(f => readFileSync(`${dir}/${f}`, 'utf8').includes(head))
  if (!file) { console.error(`✗ καμία μετάβαση δεν ορίζει την ${fn}`); process.exit(1) }
  const sql = readFileSync(`${dir}/${file}`, 'utf8')
  const from = sql.indexOf(head)
  const end = sql.indexOf('$$;', from)
  return sql.slice(from, end < 0 ? undefined : end + 3)
}
const body = latest('ai_plan_limits()')
const num = (k: string) => Number(new RegExp(`'${k}',\\s*(\\d+)`).exec(body)?.[1])
const arr = (k: string) => (new RegExp(`'${k}',\\s*jsonb_build_array\\(([^)]*)\\)`).exec(body)?.[1] ?? '')
  .split(',').map(x => x.trim()).map(x => x === 'null' ? null : Number(x))

eq('σειρά βαθμών', PLAN_RANK_ORDER, ['free', 'solo', 'owner', 'agency', 'office'])
eq('ανά λεπτό', num('per_minute'), MAX_PER_MINUTE)
eq('ημέρα ανά βαθμό', arr('day'), dailyLimitsByRank())
eq('μήνας ανά βαθμό', arr('month'), PLAN_RANK_ORDER.map(p => aiLimitsFor(p).perMonth))
eq('σάρωση ανά βαθμό', arr('scan'), PLAN_RANK_ORDER.map(p => SCAN_LIMITS[p]))
eq('δοκιμή ημέρα', num('trial_day'), TRIAL_LIMITS.perDay)
eq('δοκιμή μήνας', num('trial_month'), TRIAL_LIMITS.perMonth)
// Ο δοκιμαστής στο ακριβότερο πληρωμένο πακέτο: το ταβάνι του φαίνεται μόνο εκεί.
eq('δοκιμαστής ημέρα', num('tester_day'), effectiveAiLimits('office', true, true).perDay)
eq('δοκιμαστής μήνας', num('tester_month'), effectiveAiLimits('office', true, true).perMonth)
eq('δεξαμενή', num('pool'), FREE_POOL_PER_MONTH)
eq('δοκιμή σάρωση', num('trial_scan'), TRIAL_SCANS_PER_MONTH)

// ΚΑΝΕΝΑ ΟΡΙΟ ΑΠΟ ΤΟΝ ΚΑΛΟΥΝΤΑ (20261005150000). Οι `take_ai_unit` και
// `take_scan_unit` δεν παίρνουν ορίσματα ορίων: διαβάζουν μόνο την
// `ai_plan_limits()`. Η συμπεριφορά δοκιμάζεται σε αληθινή βάση στο
// scripts/db/rls-probe.sql και στο scripts/test-ai-units-concurrency.mjs· εδώ
// ότι το κείμενο λέει το ίδιο με τον TS.
const ai = latest('take_ai_unit')
const scan = latest('take_scan_unit')
eq('take_ai_unit: υπογραφή χωρίς όρια', /take_ai_unit\(p_uid uuid, p_request_id uuid\)/.test(ai), true)
eq('take_scan_unit: υπογραφή χωρίς όρια', /take_scan_unit\(p_uid uuid, p_request_id uuid, p_file_hash text\)/.test(scan), true)
eq('take_ai_unit: δοκιμή από τη trial_day', /if v_pool then\s*\n\s*v_lday := least\(v_lday, \(v_lim->>'trial_day'\)/.test(ai), true)
// ΤΟ ΔΩΡΟ ΠΑΙΡΝΕΙ ΤΑ ΟΡΙΑ ΤΟΥ ΠΑΚΕΤΟΥ ΤΟΥ (20261112170000). Ο ίδιος όρος με την
// user_plan_rank (comp_until > now, βαθμός ≥ 1) και με τον TS (`giftPlan`).
const gift = /v_cr := case when v_cuntil is not null and v_cuntil > v_now then public\.plan_rank\(v_cplan\) else 0 end;/
eq('take_ai_unit: το δώρο κρίνεται από comp_plan και comp_until', gift.test(ai), true)
eq('take_scan_unit: ίδιος όρος δώρου', gift.test(scan), true)
eq('take_ai_unit: δώρο μόνο από βαθμό 1 και πάνω', /v_comp := not v_pay and v_cr between 1 and/.test(ai), true)
eq('take_ai_unit: το δώρο εκτός δεξαμενής', /v_pool := not v_pay and not v_comp\b/.test(ai), true)
eq('take_ai_unit: το δώρο στα όρια του πακέτου του', /if v_comp then\s*\n\s*v_lday := least\(v_lday, \(v_lim->'day'->>v_cr\)::integer\);\s*\n\s*v_lmon := least\(v_lmon, \(v_lim->'month'->>v_cr\)::integer\);/.test(ai), true)
eq('take_ai_unit: το αίτημα γράφει τη δεξαμενή που χρέωσε', /'ai', v_mon, v_day, v_pool\)/.test(ai), true)
eq('take_scan_unit: το δώρο δεν χρεώνει δεξαμενή', /v_charge := not v_pay and not v_comp and v_r >= 1;/.test(scan), true)
eq('take_scan_unit: το δώρο σαρώνει με το όριο του πακέτου του', /v_cap->'scan'->>\(case when v_comp then v_cr else v_r end\)/.test(scan), true)
eq('TS: το δώρο «agency» στα όρια του «agency»', effectiveAiLimits('agency', false, false, 'agency').perMonth, aiLimitsFor('agency').perMonth)
// Η ασφάλεια δεν αλλάζει: security definer, search_path, μόνο service_role.
for (const [name, f, sig] of [['take_ai_unit', ai, 'uuid, uuid'], ['take_scan_unit', scan, 'uuid, uuid, text']] as const) {
  eq(`${name}: security definer με search_path`, /returns json language plpgsql security definer set search_path to 'public'/.test(f), true)
  const file = files.find(x => readFileSync(`${dir}/${x}`, 'utf8').includes(`create or replace function public.${name}`))!
  const sql = readFileSync(`${dir}/${file}`, 'utf8')
  eq(`${name}: καμία εκτέλεση από πελάτη`, sql.includes(`revoke all on function public.${name}(${sig}) from public, anon, authenticated;`), true)
  eq(`${name}: μόνο service_role`, sql.includes(`grant execute on function public.${name}(${sig}) to service_role;`), true)
}
// Ο ΔΩΡΕΑΝ ΕΧΕΙ ΤΗ ΝΟΑ ΕΚΤΟΣ ΔΕΞΑΜΕΝΗΣ (απόφαση ιδιοκτήτη 14/12/2026): μόνο ο
// ανυψωμένος βαθμός χωρίς πληρωμή και χωρίς δώρο χρεώνει την κοινή δεξαμενή,
// όπως η `v_charge` της σάρωσης.
eq('δωρεάν: ερωτήσεις στη βάση', arr('month')[0], aiLimitsFor('free').perMonth)
eq('δωρεάν: ημερήσιο στη βάση', arr('day')[0], aiLimitsFor('free').perDay)
eq('take_ai_unit: ο δωρεάν εκτός δεξαμενής', /v_pool := not v_pay and not v_comp and v_r >= 1;/.test(ai), true)
eq('take_ai_unit: δοκιμαστής από τη tester_month', /v_lmon := least\(v_lmon, \(v_lim->>'tester_month'\)/.test(ai), true)
const pay = /v_pay\s*:=\s*coalesce\(v_plan, 'free'\) in \(([^)]*)\)/
eq('take_scan_unit: ίδιος ορισμός του «πληρώνει» με την take_ai_unit', pay.exec(scan)?.[1], pay.exec(ai)?.[1])
eq('take_scan_unit: ταβάνι της δοκιμής από τη trial_scan', /v_cap->>'trial_scan'/.test(scan), true)
eq('take_scan_unit: χρεώνει την κοινή δεξαμενή', /insert into public\.ai_budget/.test(scan), true)
eq('take_scan_unit: αρνείται με λόγο pool', /'reason', 'pool'/.test(scan), true)
eq('η δεξαμενή χρεώνεται μόνο κάτω από το ταβάνι', /where public\.ai_budget\.free_count < v_lpool/.test(ai) && /where public\.ai_budget\.free_count < v_lpool/.test(scan), true)
// Οι μεταβατικές δεν διαβάζουν τα ορίσματά τους.
eq('bump_ai_usage: περιτύλιγμα της take_ai_unit', /return public\.take_ai_unit\(auth\.uid\(\), gen_random_uuid\(\)\);/.test(latest('bump_ai_usage')), true)
eq('bump_scan_usage: περιτύλιγμα της take_scan_unit', /return public\.take_scan_unit\(auth\.uid\(\), gen_random_uuid\(\), null\);/.test(latest('bump_scan_usage')), true)

// ── ΤΟ ΤΑΒΑΝΙ ΤΗΣ ΣΑΡΩΣΗΣ ΚΑΙ ΤΟ ΟΡΙΟ ΡΥΘΜΟΥ ΣΤΗ ΒΑΣΗ (10.12.2026) ───────────
// Η βάση έλεγε `null` (χωρίς μηνιαίο όριο) σε κάθε πληρωμένο βαθμό και το
// όριο ανά λεπτό/ημέρα όλων των αιτημάτων ζούσε σε `Map` της διαδρομής.
eq('σάρωση: κανένας βαθμός χωρίς μηνιαίο όριο στη βάση', arr('scan').some(x => x === null), false)
eq('όριο ρυθμού ανά λεπτό στη βάση', num('req_minute'), MAX_PER_MINUTE)
eq('όριο ρυθμού ανά ημέρα στη βάση, ανά βαθμό', arr('req_day'), PLAN_RANK_ORDER.map(p => REQUESTS_PER_DAY?.[p]))
eq('όριο ρυθμού ανά ημέρα: free, solo, owner 150· agency, office 400', arr('req_day'), [150, 150, 150, 400, 400])
{
  const head = 'create or replace function public.take_ai_request_slot'
  const file = files.find(x => readFileSync(`${dir}/${x}`, 'utf8').includes(head))
  eq('υπάρχει η take_ai_request_slot', Boolean(file), true)
  if (file) {
    const slot = latest('take_ai_request_slot')
    const sql = readFileSync(`${dir}/${file}`, 'utf8')
    eq('take_ai_request_slot: μόνο ο χρήστης ως όρισμα', /take_ai_request_slot\(p_uid uuid\)/.test(slot), true)
    eq('take_ai_request_slot: security definer με search_path', /security definer set search_path to 'public'/.test(slot), true)
    eq('take_ai_request_slot: όρια από την ai_plan_limits', /v_lim->>'req_minute'/.test(slot) && /v_lim->'req_day'->>/.test(slot), true)
    eq('take_ai_request_slot: το ημερήσιο από τον βαθμό του πακέτου', /public\.user_plan_rank\(p_uid\)/.test(slot), true)
    eq('take_ai_request_slot: καμία εκτέλεση από πελάτη',
      sql.includes('revoke all on function public.take_ai_request_slot(uuid) from public, anon, authenticated;'), true)
    eq('take_ai_request_slot: μόνο service_role',
      sql.includes('grant execute on function public.take_ai_request_slot(uuid) to service_role;'), true)
    eq('ai_request_rate: RLS ενεργή', /alter table public\.ai_request_rate enable row level security;/.test(sql), true)
    eq('ai_request_rate: κανένα δικαίωμα στον πελάτη',
      /revoke all on table public\.ai_request_rate from public, anon, authenticated;/.test(sql), true)
  }
}

console.log(fail ? `✗ aiLimitsSql: ${fail} απέτυχαν από ${pass + fail}` : `✓ aiLimitsSql: ${pass} έλεγχοι πέρασαν`)
if (fail) process.exit(1)
