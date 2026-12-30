// npx tsx lib/billing/planRank.test.ts
//
// Η ΚΑΤΑΤΑΞΗ ΠΛΑΝΩΝ ΖΕΙ ΣΕ ΔΥΟ ΣΗΜΕΙΑ ΚΑΙ ΠΡΕΠΕΙ ΝΑ ΣΥΜΦΩΝΟΥΝ.
//
//   πελάτης: rank = PLAN_ORDER.indexOf(plan)          (lib/billing/entitlements.ts)
//   βάση:    public.user_plan_rank + plan_max_properties  (migration)
//
// Παρεμβολή πλάνου στη μέση του PLAN_ORDER μετακινεί ΚΑΘΕ επόμενο επίπεδο κατά
// ένα. Αν αλλάξει μόνο ο πελάτης, ο συνδρομητής «Ιδιοκτήτης» διαβάζεται από τη
// βάση ως «Ένα ακίνητο» και χάνει δύο από τα τρία ακίνητά του — σιωπηλά, χωρίς
// σφάλμα πουθενά. Αυτό ακριβώς συνέβη όταν μπήκε το `solo` και γι' αυτό η
// αντιστοιχία γράφεται εδώ ρητά, με τους αριθμούς του migration.
import { readFileSync, readdirSync } from 'node:fs'
import { PLANS, PLAN_ORDER, TRIAL_ONE_PROPERTY_FROM, TRIAL_ONE_PROPERTY_FROM_DAY, normalizePlan, type PlanId } from './plans'
import { planAtLeast, FEATURE_MIN_PLAN, ALLOWED_PLANS, TRIAL_PLAN } from './entitlements'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

// ── Η ΑΝΤΙΣΤΟΙΧΙΑ ΜΕ ΤΟ MIGRATION ────────────────────────────────────────────
// Αντιγραμμένη από το 20260805090000_solo_plan.sql. Όποιος αλλάξει το ένα χωρίς
// το άλλο, ρίχνει αυτό το τεστ.
const DB_RANK: Record<PlanId, number> = { free: 0, solo: 1, owner: 2, agency: 3, office: 4 }
// ΤΟ ΟΡΙΟ ΑΚΙΝΗΤΩΝ ΔΙΑΒΑΖΕΤΑΙ ΑΠΟ ΤΗΝ ΤΕΛΕΥΤΑΙΑ ΜΕΤΑΒΑΣΗ ΠΟΥ ΟΡΙΖΕΙ ΤΗΝ
// `plan_max_properties` (20261210120000), όχι από αντίγραφο εδώ: αντίγραφο
// έμεινε στα 3 και 15 όταν οι σελίδες έλεγαν 10 και 50.
const MIG_DIR = 'supabase/migrations'
const MIG_HEAD = 'create or replace function public.plan_max_properties'
const MIG = readdirSync(MIG_DIR).filter(f => f.endsWith('.sql')).sort().reverse()
  .map(f => readFileSync(`${MIG_DIR}/${f}`, 'utf8')).find(sql => sql.includes(MIG_HEAD)) ?? ''
const MIG_BODY = MIG.slice(MIG.indexOf(MIG_HEAD), MIG.indexOf('$$;', MIG.indexOf(MIG_HEAD)))
const DB_MAX_PROPERTIES: Record<number, number> = Object.fromEntries(
  [...MIG_BODY.matchAll(/when (\d) then (\d+)/g)].map(m => [Number(m[1]), Number(m[2])])
)
DB_MAX_PROPERTIES[0] = Number(/else (\d+)/.exec(MIG_BODY)?.[1])
ok('η μετάβαση ορίζει όριο για κάθε βαθμό', [0, 1, 2, 3, 4].every(r => Number.isFinite(DB_MAX_PROPERTIES[r])))
// Η απόφαση του ιδιοκτήτη (10/12/2026), γραμμένη ρητά: 10 και 50, χωρίς όριο στο office.
ok('Ιδιοκτήτης+: έως 10 στη βάση', DB_MAX_PROPERTIES[2] === 10)
ok('Επαγγελματίας: έως 50 στη βάση', DB_MAX_PROPERTIES[3] === 50)
ok('Επαγγελματίας+: χωρίς όριο στη βάση', DB_MAX_PROPERTIES[4] === 2147483647)
ok('η σελίδα λέει ό,τι επιβάλλεται', PLANS.owner.propertyCap === PLANS.owner.maxProperties && PLANS.agency.propertyCap === PLANS.agency.maxProperties)

for (const id of PLAN_ORDER) {
  ok(`${id}: ίδιο rank σε πελάτη και βάση`, PLAN_ORDER.indexOf(id) === DB_RANK[id])
}
ok('κανένα πλάνο δεν λείπει από την αντιστοιχία', PLAN_ORDER.length === Object.keys(DB_RANK).length)

for (const id of PLAN_ORDER) {
  const dbMax = DB_MAX_PROPERTIES[DB_RANK[id]]
  const clientMax = PLANS[id].maxProperties
  const same = clientMax === Infinity ? dbMax > 1_000_000 : clientMax === dbMax
  ok(`${id}: ίδιο όριο ακινήτων (πελάτης ${clientMax}, βάση ${dbMax})`, same)
}

// ── Η ΔΟΚΙΜΗ ΔΕΝ ΥΠΟΒΑΘΜΙΖΕΤΑΙ ──────────────────────────────────────────────
// Η δοκιμή δίνει «Ιδιοκτήτης». Στο migration αυτό είναι πλέον rank 2 — ήταν 1.
// Αν κάποιος το ξαναγυρίσει σε 1, κάθε νέος λογαριασμός πέφτει από 3 ακίνητα σε 1
// ΜΕΣΑ στη δοκιμή του, δηλαδή ακριβώς στις πρώτες του μέρες.
ok('η δοκιμή δίνει «Ιδιοκτήτης»', TRIAL_PLAN === 'owner')
ok('και ο «Ιδιοκτήτης» είναι επίπεδο 2', DB_RANK[TRIAL_PLAN] === 2)
// Το δεύτερο ακίνητο θέλει συνδρομή για λογαριασμούς από αυτή τη στιγμή: ίδια σε πελάτη και βάση.
{
  const sql = readFileSync(`${MIG_DIR}/20261230200000_to_deftero_akinito_thelei_syndromi.sql`, 'utf8')
  const at = /trial_one_property_from\(\)[\s\S]*?timestamptz '([^']+)'/.exec(sql)?.[1] ?? ''
  ok('και το κείμενο των Όρων λέει την ίδια ημέρα', new Date(Date.parse(TRIAL_ONE_PROPERTY_FROM) + 2 * 3600e3).toISOString().slice(0, 10) === TRIAL_ONE_PROPERTY_FROM_DAY)
  ok('η έναρξη του κανόνα είναι ίδια σε βάση και οθόνη', Date.parse(at.replace(' ', 'T') + ':00') === Date.parse(TRIAL_ONE_PROPERTY_FROM))
}
ok('δηλαδή 10 ακίνητα στη δοκιμή, για όσους ξεκίνησαν πριν', DB_MAX_PROPERTIES[DB_RANK[TRIAL_PLAN]] === 10)

// ── ΤΟ «ΕΝΑ ΑΚΙΝΗΤΟ» ────────────────────────────────────────────────────────
ok('υπάρχει', !!PLANS.solo)
ok('κοστίζει 4,99€', PLANS.solo.priceMonthly === 4.99)
ok('ένα ακίνητο', PLANS.solo.maxProperties === 1)
ok('έχει δοκιμή', PLANS.solo.trialDays > 0)
// Το «solo» δεν πουλιέται πια (A4): η τιμή εκκίνησης του «Ιδιοκτήτης+» είναι ίδια.
ok('όχι ακριβότερο από τον Ιδιοκτήτη+', PLANS.solo.priceMonthly <= PLANS.owner.priceMonthly)
ok('ακριβότερο από το δωρεάν', PLANS.solo.priceMonthly > PLANS.free.priceMonthly)

// Ο ΛΟΓΟΣ ΥΠΑΡΞΗΣ ΤΟΥ: τα φορολογικά χωρίς να πληρώνεις για τρία ακίνητα.
// ΑΠΟ 25.09.2026 τα φορολογικά είναι δωρεάν· το solo προσθέτει τη Νόα.
ok('το Ε2 είναι δωρεάν', FEATURE_MIN_PLAN.e2_export === 'free')
ok('οι εισπράξεις είναι δωρεάν', FEATURE_MIN_PLAN.rent_collection === 'free')
ok('το δωρεάν τα έχει', planAtLeast('free', FEATURE_MIN_PLAN.e2_export))
ok('το solo τα έχει', planAtLeast('solo', FEATURE_MIN_PLAN.e2_export))
// …αλλά ΔΕΝ δίνει δεύτερο ακίνητο· εκεί αρχίζει ο «Ιδιοκτήτης».
ok('δεν δίνει δεύτερο ακίνητο', !planAtLeast('solo', FEATURE_MIN_PLAN.multi_property))
ok('ούτε σύγκριση, που θέλει δύο ακίνητα', !planAtLeast('solo', FEATURE_MIN_PLAN.comparison))
ok('ο Ιδιοκτήτης δίνει δεύτερο ακίνητο', planAtLeast('owner', FEATURE_MIN_PLAN.multi_property))

// ── Η ΜΟΝΟΤΟΝΙΑ ΤΗΣ ΣΚΑΛΑΣ ──────────────────────────────────────────────────
// Κάθε επόμενο πλάνο κοστίζει περισσότερο ΚΑΙ δίνει τουλάχιστον όσα το προηγούμενο.
// Χωρίς αυτό, υπάρχει πλάνο που δεν αγοράζει κανείς ποτέ — ή, χειρότερα, πλάνο
// που κοστίζει παραπάνω και δίνει λιγότερα.
for (let i = 1; i < PLAN_ORDER.length; i++) {
  const prev = PLANS[PLAN_ORDER[i - 1]], cur = PLANS[PLAN_ORDER[i]]
  // Το `solo` δεν πουλιέται πια (A4) και έχει την ίδια τιμή εκκίνησης με το `owner`: εκεί η σκάλα δεν είναι γνήσια αύξουσα.
  ok(`${cur.id}: όχι φθηνότερο από το ${prev.id}`, cur.priceMonthly >= prev.priceMonthly)
  ok(`${cur.id}: τουλάχιστον όσα ακίνητα με το ${prev.id}`, cur.maxProperties >= prev.maxProperties)
  ok(`${cur.id}: υψηλότερο επίπεδο από το ${prev.id}`, planAtLeast(cur.id, prev.id) && !planAtLeast(prev.id, cur.id))
}

// ── ΑΝΑΓΝΩΣΗ ΑΠΟΘΗΚΕΥΜΕΝΟΥ ΠΛΑΝΟΥ ──────────────────────────────────────────
ok('«solo» διαβάζεται', normalizePlan('solo') === 'solo')
ok('άγνωστο → δωρεάν', normalizePlan('premium-plus') === 'free')
ok('κενό → δωρεάν', normalizePlan(null) === 'free')
ok('ο Ιδιώτης μπορεί να αγοράσει το «Ένα ακίνητο»', ALLOWED_PLANS.individual.includes('solo'))

// ── ΕΤΗΣΙΑ ΤΙΜΗ ─────────────────────────────────────────────────────────────
// Πρέπει να συμφέρει, αλλιώς είναι διακοσμητική. Δέκα μήνες για δώδεκα.
for (const id of PLAN_ORDER) {
  const p = PLANS[id]
  if (p.priceMonthly === 0) continue
  ok(`${id}: η ετήσια είναι φθηνότερη από 12 μήνες`, p.priceAnnual < p.priceMonthly * 12)
}

console.log(fail === 0 ? `✓ planRank: ${pass} έλεγχοι πέρασαν` : `✗ planRank: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
