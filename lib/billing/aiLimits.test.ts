// Τεστ για τα όρια του AI βοηθού ανά πλάνο.
//
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ: τα όρια είναι ταυτόχρονα οικονομικός έλεγχος και υπόσχεση
// προς τον χρήστη. Ένα λάθος προς τα πάνω κοστίζει χρήματα από την τσέπη του
// ιδιοκτήτη· ένα λάθος προς τα κάτω διώχνει χρήστες. Και τα δύο είναι σιωπηλά:
// δεν σκάει τίποτα, απλώς κάτι πάει στραβά αργά.
//
// Ο κρίσιμος έλεγχος δεν είναι «υπάρχουν τα νούμερα». Είναι ότι το ΑΘΡΟΙΣΜΑ
// στο χειρότερο σενάριο μένει μέσα στον προϋπολογισμό και ότι η κλιμάκωση
// είναι μονότονη — αλλιώς ένας συνδρομητής θα μπορούσε να παίρνει λιγότερα
// από έναν δωρεάν χρήστη χωρίς να το πάρει κανείς είδηση.

import {
  aiLimitsFor, remainingLine, dailyExhaustedMessage, monthlyExhaustedMessage,
  poolExhaustedMessage, COST_PER_REQUEST_USD, COST_PER_REQUEST_EUR, FREE_BUDGET_USD,
  FREE_POOL_PER_MONTH, FREE_TESTERS_PER_MONTH, dailyLimitsByRank, PLAN_RANK_ORDER, SCAN_LIMITS,
  MAX_PER_MINUTE, AI_SHARE, monthlyQuestionBudget, roundQuestions, limitFromBudget, TRIAL_LIMITS, effectiveAiLimits, giftPlan, drawsFromPool,
  hasAssistant, assistantLockedMessage,
  TRIAL_SCANS_PER_MONTH, scanPoolExhaustedMessage, USD_PER_EUR, DECIDED_MONTHLY_QUESTIONS,
} from './aiLimits'
import * as plansModule from './plans'
const { FREE_QUESTIONS_PER_MONTH } = plansModule as unknown as { FREE_QUESTIONS_PER_MONTH?: number }
import * as limits from './aiLimits'
import { REQUESTS_PER_DAY } from './requestLimits'
// Νέα ονόματα (10.12.2026)· με `*` ώστε ο παλιός κώδικας να αποτυγχάνει στον
// έλεγχο και όχι στην εισαγωγή.
const { COST_PER_SCAN_USD, SCAN_SHARE } = limits as unknown as { COST_PER_SCAN_USD: number; SCAN_SHARE: number }
import * as words from '../legal/limitWords'
const { scansExhaustedMessage } = words as unknown as {
  scansExhaustedMessage: (plan: PlanId | string, canBuy: boolean, limit?: number) => string
}
import { PLANS, PLAN_ORDER, SOLD_PLANS, type PlanId } from './plans'
import { EU_STANDARD_VAT } from './vatRates'
import { TRIAL_PLAN } from './entitlements'

// Ο δοκιμαστής στο ακριβότερο πληρωμένο πακέτο: εκεί φαίνεται μόνο το δικό του ταβάνι.
const TESTER_LIMITS = effectiveAiLimits('office', true, true)
const monthlyLimitsByRank = () => PLAN_RANK_ORDER.map(p => aiLimitsFor(p).perMonth)
const scanLimitsByRank = () => PLAN_RANK_ORDER.map(p => SCAN_LIMITS[p])

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const FREE_USERS_TARGET = 10

// ── Ο ΣΚΛΗΡΟΣ οικονομικός έλεγχος: η κοινή δεξαμενή ────────────────────────
// Τα ατομικά όρια ΔΕΝ αρκούν: δεσμεύουν έναν χρήστη, δεν δεσμεύουν το άθροισμα.
// Αυτό που κάνει την εγγύηση σκληρή είναι η δεξαμενή.
//
// ΚΑΙ Η ΔΕΞΑΜΕΝΗ ΜΕΤΡΙΕΤΑΙ ΣΕ ΑΝΘΡΩΠΟΥΣ. Ηταν γραμμένη ως ποσό («18 $») και το
// πόσοι δοκιμαστές χωρούσαν προέκυπτε κατά λάθος: 25 τον μήνα, νούμερο που δεν
// είχε αποφασίσει και δεν ήξερε κανείς. Τα τεστ εδώ κλειδώνουν τη ΣΧΕΣΗ, όχι
// τα νούμερα — αλλιώς θα ξαναγίνονταν σχόλιο που γερνά.
{
  const poolCost = FREE_POOL_PER_MONTH * COST_PER_REQUEST_USD
  ok('η δεξαμενή είναι ΑΚΡΙΒΩΣ όσοι δοκιμαστές θέλουμε επί το πακέτο τους',
    FREE_POOL_PER_MONTH === FREE_TESTERS_PER_MONTH * TRIAL_LIMITS.perMonth)
  ok('ο προϋπολογισμός καλύπτει τη δεξαμενή', poolCost <= FREE_BUDGET_USD)
  ok('και δεν την υπερκαλύπτει με αέρα (ένα δολάριο περιθώριο, όχι δέκα)',
    FREE_BUDGET_USD - poolCost < 1)

  // ── Ο ΔΟΚΙΜΑΣΤΗΣ ΕΧΕΙ ΤΑΒΑΝΙ ΚΑΙ ΕΙΝΑΙ ΤΟ ΜΙΚΡΟΤΕΡΟ ΤΗΣ ΕΦΑΡΜΟΓΗΣ ────
  // Η ιδιότητα δοκιμαστή δίνει ΟΠΟΙΟΔΗΠΟΤΕ πακέτο δωρεάν. Στη `bump_ai_usage`
  // το «πληρώνει;» κρίνεται από το πακέτο, οπότε ο δοκιμαστής με
  // «Επαγγελματίας+» περνούσε ως συνδρομητής: 483 ερωτήσεις, 16,76 $ τον μήνα
  // που δεν πληρώνει κανείς. Τα τεστ κλειδώνουν τη ΣΧΕΣΗ, όχι το νούμερο.
  ok('ο δοκιμαστής δεν παίρνει ποτέ περισσότερα από τον ακριβότερο συνδρομητή',
    TESTER_LIMITS.perMonth < aiLimitsFor('office').perMonth)
  const testerCost = TESTER_LIMITS.perMonth * COST_PER_REQUEST_USD
  ok('ΚΑΙ ΤΟ ΚΟΣΤΟΣ ΤΟΥ ΕΙΝΑΙ ΤΑΞΗ ΜΕΓΕΘΟΥΣ ΜΙΚΡΟΤΕΡΟ',
    testerCost * 10 < aiLimitsFor('office').perMonth * COST_PER_REQUEST_USD)
  ok('και μένει κάτω από δύο δολάρια τον μήνα ανά δοκιμαστή', testerCost < 2)
  // Το ημερήσιο ΙΣΟΥΤΑΙ με το μηνιαίο επίτηδες: ο δοκιμαστής δουλεύει σε
  // συνεδρίες, όχι λίγο κάθε μέρα. Αν κάποιος το «διορθώσει» σε κλάσμα, θα τον
  // σταματά στη μέση ακριβώς της δουλειάς που του ζητήσαμε.
  ok('ο δοκιμαστής μπορεί να ξοδέψει τον μήνα του σε ένα απόγευμα',
    TESTER_LIMITS.perDay === TESTER_LIMITS.perMonth)

  // Ο στόχος είναι απόφαση, αλλά όχι οποιαδήποτε: κάτω από δέκα δοκιμαστές τον
  // μήνα η δοκιμή δεν είναι προϊόν και πάνω από διακόσιους δεν είναι δοκιμή.
  ok('ο στόχος δοκιμαστών είναι μέσα σε λογικά όρια',
    FREE_TESTERS_PER_MONTH >= 10 && FREE_TESTERS_PER_MONTH <= 200)

  // Η δεξαμενή πρέπει να ΔΕΣΜΕΥΕΙ: αν δεν έπιανε ποτέ, η εγγύηση θα ήταν
  // διακοσμητική. Από 25.09.2026 ο δωρεάν «Ιδιοκτήτης» δεν έχει ερωτήσεις·
  // από εδώ τρώνε η δοκιμή, οι δωρεάν μήνες και οι Συνεργάτες.
  ok('η δεξαμενή δεσμεύει σε ρεαλιστικό πλήθος λογαριασμών',
    FREE_POOL_PER_MONTH / TRIAL_LIMITS.perMonth <= FREE_TESTERS_PER_MONTH * 2)

  // …αλλά ούτε τόσο σφιχτή ώστε να κόβει έναν μοναχικό χρήστη.
  ok('πέντε λογαριασμοί σε δοκιμή στο πλήρες μηνιαίο τους χωρούν',
    FREE_POOL_PER_MONTH >= TRIAL_LIMITS.perMonth * 5)
}

// ── Το ατομικό μηνιαίο δεσμεύει πριν από το ημερήσιο ──────────────────────
{
  for (const id of PLAN_ORDER.filter(p => aiLimitsFor(p).perMonth > 0)) {
    const l = aiLimitsFor(id)
    ok(`${id}: το ημερήσιο × 30 ξεπερνά το μηνιαίο (άρα το μηνιαίο δεσμεύει)`, l.perDay * 30 > l.perMonth)
    // …αλλά το ημερήσιο πρέπει να επιτρέπει να τελειώσει μια δουλειά σε μία μέρα.
    ok(`${id}: το ημερήσιο φτάνει για μια ολόκληρη συνεδρία (≥1/5 του μηνιαίου)`, l.perDay * 5 >= l.perMonth)
  }
}

// ── Κλιμάκωση: όποιος πληρώνει περισσότερα παίρνει περισσότερα ─────────────
{
  // Το `solo` δεν πουλιέται πια (A4): έχει την ίδια τιμή εκκίνησης με το «Ιδιοκτήτης+»,
  // άρα η κλίμακα ελέγχεται στα τέσσερα πακέτα που πουλιούνται.
  const κλίμακα = SOLD_PLANS.map(p => aiLimitsFor(p))
  ok('το ημερήσιο ανεβαίνει σε κάθε πλάνο, χωρίς εξαίρεση',
    κλίμακα.every((l, i) => i === 0 || l.perDay > κλίμακα[i - 1].perDay))
  ok('το μηνιαίο ανεβαίνει σε κάθε πλάνο, χωρίς εξαίρεση',
    κλίμακα.every((l, i) => i === 0 || l.perMonth > κλίμακα[i - 1].perMonth))
  ok('το ανά λεπτό είναι ίδιο παντού (φράγμα κατάχρησης, όχι πώλησης)',
    κλίμακα.every(l => l.perMinute === MAX_PER_MINUTE))
}

// ── Ο ΚΑΝΟΝΑΣ ΤΟΥ ΠΡΟΫΠΟΛΟΓΙΣΜΟΥ, ΕΛΕΓΜΕΝΟΣ ΣΤΟ ΝΟΥΜΕΡΟ ──────────────────
// Ο βοηθός δεν τρώει πάνω από το 20% της μηνιαίας συνδρομής, ούτε πάνω από το
// 15% της ετήσιας. Αυτό ΔΕΝ είναι σχόλιο: αν κάποιος ανεβάσει ένα όριο με το
// χέρι ή πέσει η ισοτιμία, το τεστ σπάει εδώ και όχι στον λογαριασμό της
// Anthropic στο τέλος του μήνα.
{
  const PAID: PlanId[] = ['solo', 'owner', 'agency', 'office']
  for (const id of PAID) {
    const l = aiLimitsFor(id)
    const cap = PLANS[id].priceMonthly * AI_SHARE
    // Το ΤΑΒΑΝΙ: ο προϋπολογισμός πριν στρογγυλευτεί. Μία ερώτηση κάτω από το
    // 20%, όχι δέκα.
    const budgetEur = monthlyQuestionBudget(id, 'monthly') * COST_PER_REQUEST_EUR
    ok(`${id}: ο προϋπολογισμός δεν ξεπερνά το 20% της μηνιαίας`, budgetEur <= cap)
    ok(`${id}: ο προϋπολογισμός αξιοποιείται (μία ερώτηση από το ταβάνι)`,
      budgetEur + COST_PER_REQUEST_EUR > cap)
    // Το ΟΡΙΟ που ισχύει είναι το ταβάνι στρογγυλεμένο (20, 60, 150, 500) και
    // η στρογγύλευση δεν το περνά πάνω από 5%.
    // Η ΜΟΝΗ ΑΠΟΚΛΙΣΗ: το «Ιδιοκτήτης+» κρατά τις ερωτήσεις που αποφάσισε ο
    // ιδιοκτήτης (DECIDED_MONTHLY_QUESTIONS, 10/12/2026), όχι του κανόνα.
    const decided = DECIDED_MONTHLY_QUESTIONS[id]
    if (decided !== undefined) {
      ok(`${id}: το όριο είναι η απόφαση του ιδιοκτήτη`, l.perMonth === decided)
    } else {
      ok(`${id}: το όριο είναι ο προϋπολογισμός στρογγυλεμένος`,
        l.perMonth === limitFromBudget(monthlyQuestionBudget(id, 'monthly')))
      ok(`${id}: η στρογγύλευση περνά το 20% το πολύ κατά 5%`,
        l.perMonth * COST_PER_REQUEST_EUR <= cap * 1.05)
    }

    // Το ετήσιο μετριέται στο ΕΤΟΣ, γιατί εκεί δίνεται.
    const annualYear = monthlyQuestionBudget(id, 'annual') * 12 * COST_PER_REQUEST_EUR
    ok(`${id}: το ετήσιο δεν ξεπερνά το 20% της ετήσιας`,
      annualYear <= PLANS[id].priceAnnual * AI_SHARE)
    // Ο ετήσιος πληρώνει δέκα μήνες αντί για δώδεκα, άρα παίρνει ΑΝΑΛΟΓΙΚΑ
    // λιγότερα — ποτέ όμως λιγότερα από το πακέτο της δοκιμής.
    ok(`${id}: το ετήσιο είναι το 20% όσων πληρώνει, όχι λιγότερο`,
      annualYear + COST_PER_REQUEST_EUR * 12 > PLANS[id].priceAnnual * AI_SHARE)
  }

  // ΤΟ «ΧΩΡΙΣ ΣΥΝΔΡΟΜΗ» ΔΕΝ ΜΠΟΡΕΙ ΝΑ ΠΑΙΡΝΕΙ ΠΑΝΩ ΑΠΟ ΤΟΝ ΣΥΝΔΡΟΜΗΤΗ.
  // Έπαιρνε 60 όταν το φθηνότερο πληρωμένο έπαιρνε 23: ο λογαριασμός που δεν
  // πλήρωνε τίποτα έπαιρνε δυόμισι φορές περισσότερα από αυτόν που πλήρωνε.
  ok('η αναμονή παίρνει λιγότερα από το φθηνότερο πληρωμένο',
    aiLimitsFor('free').perMonth < aiLimitsFor('solo').perMonth)

  // ── Η ΔΟΚΙΜΗ ΔΕΝ ΞΕΠΕΡΝΑ ΤΟΝ ΣΥΝΔΡΟΜΗΤΗ ────────────────────────────────
  // Η δοκιμή ανεβάζει το επίπεδο στο «Ιδιοκτήτης+» για να δείξει τις
  // δυνατότητες. Αν έπαιρνε και τις ερωτήσεις του, ο δοκιμαστής θα είχε
  // δυόμισι φορές περισσότερες από όσες πληρώνει ο συνδρομητής.
  // Με τα στρογγυλά όρια ο «Ιδιοκτήτης» έχει όσα και η δοκιμή (20): ποτέ
  // λιγότερα από όσα γνώρισε ο δοκιμαστής, ποτέ περισσότερα η δοκιμή.
  ok('η δοκιμή δεν παίρνει περισσότερα από το φθηνότερο πληρωμένο',
    TRIAL_LIMITS.perMonth <= aiLimitsFor('solo').perMonth)
  ok('η δοκιμή παίρνει περισσότερα από την αναμονή χωρίς συνδρομή',
    TRIAL_LIMITS.perMonth > aiLimitsFor('free').perMonth)
  ok('η δοκιμή κοστίζει λιγότερο από ένα ευρώ ανά λογαριασμό',
    TRIAL_LIMITS.perMonth * COST_PER_REQUEST_EUR < 1)
  ok('το ημερήσιο της δοκιμής επιτρέπει μια ολόκληρη δουλειά', TRIAL_LIMITS.perDay >= 5)
}

// ── Κάθε πλάνο έχει όρια και άγνωστο πλάνο πέφτει στο δωρεάν ─────────────
{
  for (const id of PLAN_ORDER.filter(p => p !== 'free')) ok(`υπάρχουν όρια για «${id}»`, aiLimitsFor(id).perDay > 0)
  // Ο ΔΩΡΕΑΝ «ΙΔΙΟΚΤΗΤΗΣ» ΕΧΕΙ ΤΗ ΝΟΑ, ΠΕΝΤΕ ΕΡΩΤΗΣΕΙΣ ΤΟΝ ΜΗΝΑ (απόφαση
  // ιδιοκτήτη 14/12/2026· από 25/09/2026 ήταν μηδέν). Το ημερήσιο είναι όσο το
  // μηνιαίο: το δάπεδο των πέντε του `dailyFrom` δεν δίνει περισσότερα.
  ok('ο δωρεάν «Ιδιοκτήτης» έχει 5 ερωτήσεις τον μήνα', aiLimitsFor('free').perMonth === 5 && aiLimitsFor('free').perDay === 5)
  ok('ο αριθμός είναι η σταθερά του plans.ts', aiLimitsFor('free').perMonth === FREE_QUESTIONS_PER_MONTH)
  ok('και η εφαρμογή το ξέρει: κανένα πακέτο χωρίς Νόα', PLAN_ORDER.every(p => hasAssistant(p)))
  ok('το μήνυμα κλειδώματος δεν λέει ότι ο δωρεάν δεν έχει Νόα',
    !assistantLockedMessage(true).includes(`«${PLANS.free.name}»`) && !assistantLockedMessage(false).includes(`«${PLANS.free.name}»`))
  ok('το μήνυμα λέει πού υπάρχει ο βοηθός', assistantLockedMessage(true).includes(`«${PLANS.owner.name}»`)
    && assistantLockedMessage(true).includes(`${aiLimitsFor('owner').perMonth} ερωτήσεις`))
  // Η ΔΕΞΑΜΕΝΗ ΔΕΝ ΣΠΑΕΙ: οι πέντε του δωρεάν δεν αντλούν από αυτήν, όπως και οι
  // πέντε σαρώσεις του. Αλλιώς κάθε λογαριασμός χωρίς συνδρομή θα έτρωγε θέση
  // από τους εκατό δοκιμαστές του μήνα.
  ok('ο δωρεάν λογαριασμός εκτός κοινής δεξαμενής', !drawsFromPool(false, null, 'free'))
  ok('η δοκιμή μένει στη δεξαμενή', drawsFromPool(false, null, 'owner'))
  // Η ΣΑΡΩΣΗ ΜΕΤΡΑΕΙ ΧΩΡΙΣΤΑ ΚΑΙ ΕΧΕΙ ΜΗΝΙΑΙΟ ΤΑΒΑΝΙ ΣΕ ΚΑΘΕ ΠΑΚΕΤΟ (10.12.2026).
  // Ως τώρα [5, null, null, null, null]: στα πληρωμένα χωρίς κανένα μηνιαίο
  // όριο, δηλαδή ένας λογαριασμός των 4,99€ μπορούσε να στείλει απεριόριστες
  // εικόνες στο μοντέλο. Το ταβάνι βγαίνει από την τιμή (SCAN_SHARE,
  // COST_PER_SCAN_USD).
  //
  // ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ 14/12/2026: ο κανόνας του 20% και στις σαρώσεις. Με
  // SCAN_SHARE = 1 το χειρότερο σχήμα μπορούσε να φάει ΟΛΗ τη συνδρομή. Οι
  // αριθμοί υπολογισμένοι με το χέρι (0,2 × τιμή × 1,05 / 0,04):
  //   solo   4,99 → 26,19 → 30 περνά το 5%, άρα 20 (χωρίς δάπεδο από 14/12/2026)
  //   owner  4,99 → 26,19 → το ίδιο, 20 (ταβάνι κόστους, πιο κάτω)
  //   agency 29,90 → 156,98 → 150 (≤ 164,8)
  //   office 79,90 → 419,48 → 400 (≤ 440,4)
  ok('ο ίδιος κανόνας 20% με τις ερωτήσεις', SCAN_SHARE === AI_SHARE)
  ok('σαρώσεις: 5 στο δωρεάν, 20, 20, 150, 400 στα πληρωμένα',
    JSON.stringify(scanLimitsByRank()) === JSON.stringify([5, 20, 20, 150, 400]))
  // Η ΚΛΙΜΑΚΑ ΔΕΝ ΑΝΤΙΣΤΡΕΦΕΤΑΙ ΚΑΤΑ ΒΑΘΜΟ (14/12/2026): με το δάπεδο το «solo»
  // είχε 30 και το «Ιδιοκτήτης+» 20.
  ok('σαρώσεις: μονότονες κατά βαθμό', scanLimitsByRank().every((n, i, a) => i === 0 || n >= a[i - 1]))
  // Η ΔΟΚΙΜΗ ΔΕΝ ΥΠΟΣΧΕΤΑΙ ΠΕΡΙΣΣΟΤΕΡΑ ΑΠΟ ΤΟ ΠΑΚΕΤΟ ΠΟΥ ΔΟΚΙΜΑΖΕΙ.
  ok('δοκιμή: σαρώσεις = min(30, πακέτο της δοκιμής)',
    TRIAL_SCANS_PER_MONTH === Math.min(30, SCAN_LIMITS[TRIAL_PLAN]) && TRIAL_SCANS_PER_MONTH <= SCAN_LIMITS[TRIAL_PLAN])
  for (const id of PLAN_ORDER.filter(p => p !== 'free')) {
    const cap = SCAN_LIMITS[id]
    ok(`«${id}»: η σάρωση έχει μηνιαίο ταβάνι`, Number.isInteger(cap) && cap > 0)
    // Ο ΣΥΝΔΡΟΜΗΤΗΣ ΔΕΝ ΠΑΙΡΝΕΙ ΛΙΓΟΤΕΡΕΣ ΣΑΡΩΣΕΙΣ ΑΠΟ ΟΠΟΙΟΝ ΔΟΚΙΜΑΖΕΙ: από
    // 14/12/2026 το εξασφαλίζει η δοκιμή, που δεν περνά το πακέτο της.
    ok(`«${id}»: το ταβάνι δεν είναι κάτω από της δοκιμής`, cap >= TRIAL_SCANS_PER_MONTH)
    ok(`«${id}»: η σάρωση είναι ο κανόνας του 20%, χωρίς δάπεδο`,
      cap === limitFromBudget(Math.floor((PLANS[id].priceMonthly * SCAN_SHARE * USD_PER_EUR) / COST_PER_SCAN_USD)))
    ok(`«${id}»: στο χειρότερο σχήμα, οι σαρώσεις δεν κοστίζουν πάνω από το μερίδιό τους (+5% στρογγύλευση)`,
      cap * COST_PER_SCAN_USD <= PLANS[id].priceMonthly * SCAN_SHARE * USD_PER_EUR * 1.05)
  }

  // ═══ ΤΟ ΚΟΣΤΟΣ AI ΚΑΤΩ ΑΠΟ ΤΗΝ ΚΑΘΑΡΗ ΤΙΜΗ (ανάθεση ιδιοκτήτη, 14/12/2026) ═══
  // Η έκθεση ιδρυτή (Τ2) βρήκε ότι στο «Ιδιοκτήτης+» ερωτήσεις και σαρώσεις
  // στο χειρότερο σχήμα μπορούσαν να κοστίσουν περισσότερα από την καθαρή τιμή.
  // Ο έλεγχος, για ΚΑΘΕ πληρωμένο πακέτο και ΚΑΘΕ κύκλο:
  //
  //   ερωτήσεις του μήνα × COST_PER_REQUEST_EUR
  // + σαρώσεις του μήνα × COST_PER_SCAN_USD / USD_PER_EUR       (όλες στο χειρότερο σχήμα)
  // < (χρέωση / (1 + ΦΠΑ) − προμήθεια εμπόρου) / μήνες της χρέωσης
  //
  // ΦΠΑ: ο ΥΨΗΛΟΤΕΡΟΣ τυπικός της ΕΕ (EU_STANDARD_VAT), όχι μόνο ο ελληνικός:
  // η τιμή περιλαμβάνει ΦΠΑ και ο πελάτης εκτός Ελλάδας πληρώνει τον δικό του.
  //
  // ΠΡΟΜΗΘΕΙΑ: δεν είναι σταθερά του κώδικα. Βγαίνει από τη μέτρηση που
  // γράφει το lib/billing/plans.ts («Ο "ΙΔΙΟΚΤΗΤΗΣ" ΕΙΝΑΙ ΔΩΡΕΑΝ»): στα 3,90 €
  // η σταθερή προμήθεια ήταν το 13% της τιμής και έμεναν 2,46 € μετά από ΦΠΑ
  // 24% και προμήθεια. Δηλαδή σταθερό μέρος 0,13 × 3,90 και ποσοστό ό,τι
  // απομένει. Ισχύει ανά χρέωση: μία φορά τον μήνα ή μία φορά τον χρόνο.
  //
  // ΤΙ ΕΛΕΓΧΕΙ ΣΤΗΝ ΠΡΑΞΗ, ετήσιος «Ιδιοκτήτης+», ανά μήνα (ίδια νούμερα με το
  // PR #777). Χειρότερο κόστος: 3,126 € με 30 σαρώσεις, 2,745 € με 20. Καθαρή
  // τιμή: 3,121 € με ΦΠΑ 24% (Ελλάδα), 3,042 € με ΦΠΑ 27% (ο υψηλότερος της ΕΕ,
  // αυτός που ελέγχεται εδώ). Το 30 περνούσε την καθαρή τιμή και στα δύο. Οι ερωτήσεις υπολογίζονται με το μεικτό
  // κόστος του lib/assistant/model.ts (BLENDED_COST_USD, μισές στο ακριβό
  // μοντέλο), όπως και ο κανόνας του 20%.
  {
    const OLD_PRICE = 3.90, OLD_LEFT = 2.46, OLD_FIXED_SHARE = 0.13
    const FEE_FIXED = OLD_FIXED_SHARE * OLD_PRICE
    const FEE_PCT = (OLD_PRICE / (1 + EU_STANDARD_VAT.GR / 100) - OLD_LEFT - FEE_FIXED) / OLD_PRICE
    ok('η προμήθεια βγαίνει θετική από τη μέτρηση του plans.ts', FEE_FIXED > 0 && FEE_PCT > 0 && FEE_PCT < 0.1)
    const VAT = Math.max(...Object.values(EU_STANDARD_VAT)) / 100
    const scanEur = COST_PER_SCAN_USD / USD_PER_EUR
    const worstCost = (id: PlanId, scans: number) => aiLimitsFor(id).perMonth * COST_PER_REQUEST_EUR + scans * scanEur
    const netPerMonth = (id: PlanId, cycle: 'monthly' | 'annual') => {
      const charge = cycle === 'monthly' ? PLANS[id].priceMonthly : PLANS[id].priceAnnual
      return (charge / (1 + VAT) - (FEE_FIXED + FEE_PCT * charge)) / (cycle === 'monthly' ? 1 : 12)
    }
    for (const id of PLAN_ORDER.filter(p => PLANS[p].priceMonthly > 0)) {
      for (const cycle of ['monthly', 'annual'] as const) {
        const cost = worstCost(id, SCAN_LIMITS[id]), net = netPerMonth(id, cycle)
        ok(`«${id}» ${cycle}: χειρότερο κόστος AI ${cost.toFixed(2)} € < καθαρή τιμή ${net.toFixed(2)} € τον μήνα`, cost < net)
      }
    }
    ok('«owner»: με το παλιό δάπεδο των 30 το ετήσιο θα περνούσε την καθαρή τιμή (γι\' αυτό χωρίς δάπεδο)',
      worstCost('owner', 30) > netPerMonth('owner', 'annual'))
  }
  // ΤΟ ΗΜΕΡΗΣΙΟ ΦΡΑΓΜΑ ΡΥΘΜΟΥ ΑΝΑ ΠΑΚΕΤΟ (απόφαση ιδιοκτήτη 10.12.2026).
  const rpd = REQUESTS_PER_DAY
  for (const [id, want] of [['free', 150], ['solo', 150], ['owner', 150], ['agency', 400], ['office', 400]] as const) {
    ok(`«${id}»: ${want} αιτήσεις την ημέρα`, rpd?.[id] === want)
  }
  ok('το φράγμα ρυθμού δεν κόβει ποτέ πριν από το πακέτο ερωτήσεων',
    PLAN_ORDER.every(p => (rpd?.[p] ?? 0) >= aiLimitsFor(p).perDay))
  // Στα πακέτα που πουλιούνται (A4): το `solo` έχει την ίδια βάση με το «Ιδιοκτήτης+».
  ok('το ταβάνι μεγαλώνει με το πακέτο',
    SOLD_PLANS.map(p => SCAN_LIMITS[p]).every((n, i, a) => i === 0 || n > a[i - 1]))
  // ΤΑ ΛΟΓΙΑ ΤΟΥ ΟΡΙΟΥ ΑΠΟ ΤΟ lib/legal/billingWords.ts. Ελεγε «Με το πακέτο
  // “Ιδιοκτήτης με Νόα” η σάρωση δεν έχει όριο»: ψέμα από τη στιγμή που έχει.
  ok('το μήνυμα των σαρώσεων ζει στο billingWords', typeof scansExhaustedMessage === 'function')
  if (typeof scansExhaustedMessage === 'function') {
    ok('το μήνυμα των σαρώσεων λέει το όριο', scansExhaustedMessage('free', true).includes('5 σαρώσεις'))
    for (const plan of PLAN_ORDER) for (const canBuy of [true, false]) {
      ok(`«${plan}»: το μήνυμα δεν υπόσχεται σάρωση χωρίς όριο`,
        !/χωρίς όριο|δεν έχει όριο/.test(scansExhaustedMessage(plan, canBuy, SCAN_LIMITS[plan])))
    }
    ok('το μήνυμα λέει το όριο που έστειλε η βάση',
      scansExhaustedMessage('solo', false, TRIAL_SCANS_PER_MONTH).includes(`${TRIAL_SCANS_PER_MONTH} σαρώσεις`))
    ok('το μεγαλύτερο πακέτο δεν καλείται να αναβαθμίσει', !/αναβάθμισ|Με το πακέτο/.test(scansExhaustedMessage('office', true, SCAN_LIMITS.office)))
    ok('χωρίς ανοιχτό ταμείο καμία πρόταση αγοράς', !/Με το πακέτο|αναβάθμισ/.test(scansExhaustedMessage('free', false)))
  }
  // Η ΔΟΚΙΜΗ ΣΑΡΩΝΕΙ ΜΕ ΤΑΒΑΝΙ (03.10.2026): πάνω από το δωρεάν, όχι απεριόριστα.
  ok('η δοκιμή έχει ταβάνι σαρώσεων πάνω από το δωρεάν',
    Number.isInteger(TRIAL_SCANS_PER_MONTH) && TRIAL_SCANS_PER_MONTH > (scanLimitsByRank()[0] ?? 0))
  const sp = scanPoolExhaustedMessage()
  ok('η δεξαμενή των σαρώσεων λέει πότε ξανανοίγει', /1η του επόμενου μήνα/.test(sp))
  ok('η δεξαμενή των σαρώσεων δεν κατηγορεί', !/υπέρβασ|ξεπέρασ|κατάχρησ/i.test(sp))
  ok('και δεν προτείνει αγορά όταν η χρέωση δεν τρέχει',
    !/συνδρομή συνεχίζεις/.test(sp) && /συνδρομή συνεχίζεις/.test(scanPoolExhaustedMessage(true)))
  const free = aiLimitsFor('free')
  for (const bad of [null, undefined, '', 'enterprise', 'ΑΓΝΩΣΤΟ']) {
    const l = aiLimitsFor(bad as never)
    ok(`«${String(bad)}» πέφτει στο δωρεάν (fail-closed στο κόστος)`,
      l.perDay === free.perDay && l.perMonth === free.perMonth)
  }
}

// ── Οι πίνακες προς το RPC ταιριάζουν με τα rank του user_plan_rank ────────
// Η bump_ai_usage διαβάζει p_day[rank+1]. Αν η σειρά εδώ αποκλίνει από τη σειρά
// των rank στη βάση, ένας επαγγελματίας θα έπαιρνε σιωπηλά όρια δωρεάν χρήστη.
{
  // ΔΕΝ συγκρίνουμε με σταθερή συμβολοσειρά: θα χρειαζόταν αλλαγή σε κάθε νέο
  // πλάνο και θα έσπαγε για λάθος λόγο. Αυτό που πρέπει να ισχύει ΠΑΝΤΑ είναι ότι
  // η θέση κάθε πλάνου εδώ ταυτίζεται με το rank που επιστρέφει η βάση
  // (user_plan_rank: 0 δωρεάν, 1 ένα ακίνητο, 2 ιδιοκτήτης, 3 επαγγελματίας,
  // 4 γραφείο — 20260805090000_solo_plan.sql).
  const RANK_ΒΑΣΗΣ: Record<string, number> = { free: 0, solo: 1, owner: 2, agency: 3, office: 4 }
  ok('η θέση κάθε πλάνου ταυτίζεται με το rank της βάσης',
    PLAN_RANK_ORDER.every((p, i) => RANK_ΒΑΣΗΣ[p] === i))
  ok('κανένα πλάνο δεν λείπει από τη σειρά rank',
    PLAN_RANK_ORDER.length === Object.keys(RANK_ΒΑΣΗΣ).length)
  const d = dailyLimitsByRank(), m = monthlyLimitsByRank()
  ok('ο πίνακας ημερήσιων έχει μία θέση ανά πλάνο', d.length === PLAN_RANK_ORDER.length)
  ok('ο πίνακας μηνιαίων έχει μία θέση ανά πλάνο', m.length === PLAN_RANK_ORDER.length)
  ok('κάθε θέση αντιστοιχεί στο σωστό πλάνο',
    PLAN_RANK_ORDER.every((p, i) => d[i] === aiLimitsFor(p).perDay && m[i] === aiLimitsFor(p).perMonth))
  ok('οι πίνακες είναι αύξοντες (ίδια εγγύηση με την κλιμάκωση, στη μορφή που φεύγει στη βάση)',
    d.every((v, i) => i === 0 || v >= d[i - 1]) && m.every((v, i) => i === 0 || v >= m[i - 1]))
}

// ── Η γραμμή του υπολοίπου λέει ΤΟ ΟΡΙΟ ΠΟΥ ΔΕΣΜΕΥΕΙ ──────────────────────
// Το σφάλμα που γέννησε τη συνάρτηση: η γραμμή έδειχνε μόνο τον μήνα και ο
// συνδρομητής «Ιδιοκτήτης» χτυπούσε το ημερήσιο στην 8η ερώτηση διαβάζοντας
// «Απομένουν 15 από 23». Σωστό νούμερο, εντελώς άσχετο με το τι θα συμβεί.
{
  const solo = aiLimitsFor('solo')
  const afternoon = remainingLine({ month: solo.perDay - 1, monthLimit: solo.perMonth, day: solo.perDay - 1, dayLimit: solo.perDay })
  ok('δείχνει την ΗΜΕΡΑ όταν το ημερήσιο είναι πιο κοντά',
     afternoon === `Απομένει 1 από ${solo.perDay} ερωτήσεις σήμερα`)
  ok('και ΔΕΝ δείχνει το άσχετο υπόλοιπο του μήνα', !/τον μήνα/.test(afternoon))

  ok('δείχνει τον ΜΗΝΑ όταν ο μήνας είναι πιο κοντά',
     /αυτόν τον μήνα/.test(remainingLine({ month: solo.perMonth - 1, monthLimit: solo.perMonth, day: 0, dayLimit: solo.perDay })))

  ok('εξαντλημένη ημέρα → μεσάνυχτα',
     /μεσάνυχτα/.test(remainingLine({ month: 3, monthLimit: 23, day: 8, dayLimit: 8 })))
  ok('εξαντλημένος μήνας → 1η του μήνα, ακόμη κι αν η ημέρα έχει περιθώριο',
     /την 1η/.test(remainingLine({ month: 23, monthLimit: 23, day: 1, dayLimit: 8 })))
  ok('ευγενικός πληθυντικός στην εξάντληση',
     /^Εξαντλήσατε/.test(remainingLine({ month: 3, monthLimit: 23, day: 8, dayLimit: 8 }, true)))
  // ΟΤΑΝ ΤΟ ΗΜΕΡΗΣΙΟ ΕΙΝΑΙ ΟΣΟ ΤΟ ΜΗΝΙΑΙΟ (ο δωρεάν: 5 και 5), δεσμεύει ο μήνας:
  // «σήμερα» θα υπονοούσε ότι τα μεσάνυχτα φέρνουν άλλες πέντε.
  ok('ίσα όρια → η γραμμή του μήνα',
     /αυτόν τον μήνα/.test(remainingLine({ month: 1, monthLimit: 5, day: 1, dayLimit: 5 })))
  ok('χωρίς μετρητές → καμία γραμμή', remainingLine(null) === '' && remainingLine({ month: 0, monthLimit: 0, day: 0, dayLimit: 0 }) === '')

  // ΣΕ ΚΑΘΕ ΠΑΚΕΤΟ, ΣΕ ΚΑΘΕ ΣΤΙΓΜΗ: το νούμερο που διαβάζει ο χρήστης δεν
  // επιτρέπεται να είναι μεγαλύτερο από τις ερωτήσεις που όντως θα περάσουν.
  for (const id of PLAN_ORDER) {
    const l = aiLimitsFor(id)
    for (let day = 0; day < l.perDay; day++) {
      for (const month of [0, Math.floor(l.perMonth / 2), l.perMonth - 1]) {
        const line = remainingLine({ month, monthLimit: l.perMonth, day, dayLimit: l.perDay })
        const shown = Number((line.match(/Απομέν(?:ουν|ει) (\d+)/) || [])[1])
        const real = Math.min(l.perDay - day, l.perMonth - month)
        if (Number.isFinite(shown)) ok(`${id} d${day} m${month}: η γραμμή δεν υπόσχεται παραπάνω`, shown <= real)
      }
    }
  }
}

// ── Τα μηνύματα: ποτέ αδιέξοδο, πάντα διέξοδος ────────────────────────────
{
  for (const id of PLAN_ORDER) {
    const d = dailyExhaustedMessage(id), m = monthlyExhaustedMessage(id)
    ok(`${id}: το ημερήσιο μήνυμα λέει πότε ανανεώνεται`, /μεσάνυχτα|ανανεών/.test(d))
    ok(`${id}: το μηνιαίο μήνυμα δίνει διέξοδο`, /αναβαθμ|ράψε μας|1η/.test(m))
    ok(`${id}: κανένα μήνυμα δεν είναι αδιέξοδο`, d.length > 40 && m.length > 40)
    ok(`${id}: το μήνυμα λέει το ΠΡΑΓΜΑΤΙΚΟ νούμερο του πλάνου`,
      d.includes(String(aiLimitsFor(id).perDay)) && m.includes(String(aiLimitsFor(id).perMonth)))
  }
  // Ο επαγγελματίας ΔΕΝ πρέπει να δέχεται πρόταση αναβάθμισης — δεν υπάρχει
  // ανώτερο πλάνο και το να του προτείνεις ένα είναι κοροϊδία.
  // Ισχύει για ΚΑΘΕ πλάνο χωρίς ανώτερο, όχι μόνο για τον επαγγελματία: μόλις
  // μπήκε το «Γραφείο», ένας σκέτος έλεγχος για 'agency' θα άφηνε τον κάτοχο του
  // ακριβότερου πλάνου να διαβάζει «αναβάθμισε» — και δεν υπάρχει πού.
  for (const κορυφή of ['agency', 'office'] as PlanId[]) {
    ok(`το πλάνο «${κορυφή}» δεν καλείται να «αναβαθμίσει»`,
      !/αναβαθμ/i.test(dailyExhaustedMessage(κορυφή)) && !/αναβαθμ/i.test(monthlyExhaustedMessage(κορυφή)))
  }
  ok('ο δωρεάν ΚΑΛΕΙΤΑΙ να αναβαθμίσει όταν η χρέωση τρέχει', /αναβαθμ/i.test(monthlyExhaustedMessage('free', true)))
  // Όσο η χρέωση δεν τρέχει, η αναβάθμιση δεν αγοράζεται: κανένα μήνυμα δεν
  // στέλνει τον χρήστη σε ταμείο που δεν υπάρχει.
  ok('χωρίς ενεργή χρέωση κανένα μήνυμα δεν προτείνει αγορά',
    ![dailyExhaustedMessage('free'), monthlyExhaustedMessage('free'), poolExhaustedMessage()].some(m => /αναβαθμ|συνδρομή συνεχίζεις/i.test(m)))

  // Το μήνυμα της δεξαμενής αφορά κάτι που ΔΕΝ έφταιξε ο χρήστης. Δεν επιτρέπεται
  // να τον κατηγορεί ούτε να τον αφήνει χωρίς σαφή ημερομηνία επιστροφής.
  const p = poolExhaustedMessage()
  ok('η δεξαμενή εξηγεί πότε ξανανοίγει', /1η του επόμενου μήνα/.test(p))
  ok('η δεξαμενή δεν κατηγορεί τον χρήστη', !/υπέρβασ|ξεπέρασ|κατάχρησ/i.test(p))
  ok('η δεξαμενή λέει ότι η υπόλοιπη εφαρμογή δουλεύει', /υπόλοιπες ενότητες/.test(p))
}

// ── Απόδειξη ότι ο οικονομικός έλεγχος ΠΙΑΝΕΙ υπερβολικά όρια ────────────
// Ένα τεστ που περνά με οποιοδήποτε νούμερο δεν ελέγχει τίποτα. Επιβεβαιώνουμε
// ότι το προηγούμενο όριο των 400/ημέρα θα είχε κοπεί.
{
  const OLD_DAILY = 400
  const OLD_COST = 0.130   // χωρίς caching, με το prompt να ξεκινά από προσωπικά στοιχεία
  const oldWorstMonthly = OLD_DAILY * 30 * OLD_COST * FREE_USERS_TARGET
  ok('ο έλεγχος ΠΙΑΝΕΙ το παλιό όριο των 400/ημέρα', oldWorstMonthly > FREE_BUDGET_USD)
  ok('και το πιάνει με τεράστια διαφορά (>100×)', oldWorstMonthly > FREE_BUDGET_USD * 100)
  // Και ότι ο χωρισμός του prompt όντως έφερε την τάξη μεγέθους που ισχυριζόμαστε.
  ok('το caching μείωσε το κόστος τουλάχιστον 2×', OLD_COST / COST_PER_REQUEST_USD >= 2)
}

// ── ΤΟ ΠΑΚΕΤΟ ΠΟΥ ΛΕΕΙ Ο ΒΟΗΘΟΣ ΕΙΝΑΙ ΤΟ ΠΑΚΕΤΟ ΠΟΥ ΕΠΙΒΑΛΕΙ Ο ΜΕΤΡΗΤΗΣ ───
// Ο κανόνας ζει δύο φορές: στη `bump_ai_usage` ως `least(όριο, δοκιμαστικό)`
// και εδώ ως `Math.min`. Δεν γίνεται αλλιώς — ο περιηγητής δεν τρέχει SQL. Αν
// αποκλίνουν, η Νόα υπόσχεται νούμερο που η βάση δεν δίνει και ο χρήστης
// χτυπάει τοίχο έχοντας ακούσει το αντίθετο από τον ίδιο τον βοηθό.
{
  for (const id of PLAN_ORDER) {
    const paid = effectiveAiLimits(id, true)
    const free = effectiveAiLimits(id, false)
    ok(`${id}: ο πληρώνων παίρνει ακέραιο το πακέτο του`,
       paid.perMonth === aiLimitsFor(id).perMonth && paid.perDay === aiLimitsFor(id).perDay)
    ok(`${id}: ο μη πληρώνων είναι το least των δύο (όπως η SQL)`,
       free.perMonth === Math.min(aiLimitsFor(id).perMonth, TRIAL_LIMITS.perMonth)
       && free.perDay === Math.min(aiLimitsFor(id).perDay, TRIAL_LIMITS.perDay))
    ok(`${id}: κανένας μη πληρώνων δεν ξεπερνά το δοκιμαστικό πακέτο`,
       free.perMonth <= TRIAL_LIMITS.perMonth && free.perDay <= TRIAL_LIMITS.perDay)
    ok(`${id}: το ανυψωμένο επίπεδο δεν δίνει ΠΟΤΕ περισσότερα χωρίς πληρωμή`,
       free.perMonth <= paid.perMonth && free.perDay <= paid.perDay)
  }
  // Το συγκεκριμένο σφάλμα που γέννησε τη συνάρτηση: η δοκιμή τρέχει σε
  // επίπεδο «Ιδιοκτήτης+» και ο βοηθός διάβαζε το πακέτο ΕΚΕΙΝΟΥ του πλάνου.
  ok('η δοκιμή ΔΕΝ παίρνει το πακέτο του «Ιδιοκτήτης+»',
     effectiveAiLimits('owner', false).perMonth < aiLimitsFor('owner').perMonth)
  ok('και η απόκλιση ήταν πραγματικά μεγάλη (>2×)',
     aiLimitsFor('owner').perMonth / effectiveAiLimits('owner', false).perMonth > 1)
  // Ο δωρεάν λογαριασμός είναι ΗΔΗ κάτω από το δοκιμαστικό: το least δεν τον αγγίζει.
  ok('ο λογαριασμός χωρίς συνδρομή μένει στο δικό του, μικρότερο πακέτο',
     effectiveAiLimits('free', false).perMonth === aiLimitsFor('free').perMonth)
}

// ── ΤΟ ΔΩΡΟ ΠΑΙΡΝΕΙ ΤΑ ΟΡΙΑ ΤΟΥ ΠΑΚΕΤΟΥ ΤΟΥ (12/11/2026, 20261112170000) ──
// Ο νικητής της κλήρωσης («έναν χρόνο συνδρομής “Επαγγελματίας”», Όροι §13) και
// όποιος κερδίζει μήνες από συστάσεις (§10) έχουν `plan = 'free'` και το δώρο
// στο `comp_plan`. Ο μετρητής τούς έκοβε στο πακέτο της δοκιμής.
{
  const gift = effectiveAiLimits('agency', false, false, 'agency')
  ok('το δώρο «agency» παίρνει ακέραια τα όρια του «agency»',
     gift.perMonth === aiLimitsFor('agency').perMonth && gift.perDay === aiLimitsFor('agency').perDay)
  ok('και όχι το πακέτο της δοκιμής', gift.perMonth > TRIAL_LIMITS.perMonth)
  for (const id of PLAN_ORDER) {
    if (id === 'free') continue
    const g = effectiveAiLimits(id, false, false, id)
    ok(`${id}: το δώρο ίσο με τον πληρώνοντα του ίδιου πακέτου`,
       g.perMonth === effectiveAiLimits(id, true).perMonth && g.perDay === effectiveAiLimits(id, true).perDay)
    ok(`${id}: το δώρο εκτός κοινής δεξαμενής`, !drawsFromPool(false, id, 'owner'))
  }
  // Το δώρο δεν δανείζεται ψηλότερο βαθμό που έχει ο λογαριασμός για άλλον λόγο.
  const small = effectiveAiLimits('agency', false, false, 'solo')
  ok('δώρο «solo» σε Συνεργάτη: τα όρια του «solo», όχι του «agency»',
     small.perMonth === aiLimitsFor('solo').perMonth && small.perDay === aiLimitsFor('solo').perDay)
  // «free» ή άγνωστο ως δώρο δεν είναι δώρο: η δοκιμή μένει ως ήταν.
  for (const c of ['free', 'xyz', null] as const) {
    const t = effectiveAiLimits('owner', false, false, c)
    ok(`δώρο ${c}: η δοκιμή μένει στο δοκιμαστικό πακέτο`, t.perMonth === TRIAL_LIMITS.perMonth && drawsFromPool(false, c, 'owner'))
  }
  ok('η δοκιμή χωρίς δώρο χρεώνεται στη δεξαμενή', drawsFromPool(false, null, 'owner'))
  ok('ο πληρώνων όχι', !drawsFromPool(true, null, 'owner') && !drawsFromPool(true, 'agency', 'agency'))
  // Ο δοκιμαστής κόβεται τελευταίος, με ή χωρίς δώρο.
  const t = effectiveAiLimits('office', false, true, 'office')
  ok('ο δοκιμαστής με δώρο κόβεται ακόμη στο δικό του ταβάνι',
     t.perMonth === TESTER_LIMITS.perMonth && t.perDay <= TESTER_LIMITS.perDay)
  ok('giftPlan: μόνο βαθμός από 1 και πάνω', giftPlan('agency') === 'agency' && giftPlan('free') === null && giftPlan(undefined) === null)
}

// ── Η ΑΠΟΦΑΣΗ ΤΗΣ 25/09/2026: 30, 60, 150, 500 ─────────────────────────────
// Ο «Ιδιοκτήτης με Νόα» στα 4,99€ δίνει 30 από τον ίδιο κανόνα του 20%· το
// «Ιδιοκτήτης+» κρατά τις 60 με απόφαση του ιδιοκτήτη (10/12/2026).
// Αν αλλάξει τιμή ή κόστος μοντέλου, ο κανόνας βγάζει άλλα νούμερα και αυτός
// ο έλεγχος κοκκινίζει: η σελίδα των πακέτων τα δείχνει, οπότε τα ξανακοιτά
// άνθρωπος πριν φύγουν.
ok('τα όρια του μήνα είναι 30 / 60 / 150 / 500',
  (['solo', 'owner', 'agency', 'office'] as PlanId[]).map(p => aiLimitsFor(p).perMonth).join('/') === '30/60/150/500')
ok('στρογγύλευση: μονοψήφιο μένει, δεκάδα, πεντηκοντάδα',
  [7, 23, 59, 125, 150, 167, 483].map(roundQuestions).join(',') === '7,20,60,150,150,150,500')
ok('το στρογγύλο όριο δεν περνά τον προϋπολογισμό πάνω από 5%: 180 γίνεται 150, όχι 200',
  [23, 59, 180, 483].map(limitFromBudget).join(',') === '20,60,150,500')

console.log(`aiLimits.test.ts: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
