// supabase/functions/bank-rates-updater/index.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΤΡΟΦΟΔΟΣΙΑ ΤΩΝ ΣΤΕΓΑΣΤΙΚΩΝ ΕΠΙΤΟΚΙΩΝ: ΚΑΘΕ ΕΒΔΟΜΑΔΑ, ΜΕ ΔΙΑΣΤΑΥΡΩΣΗ, ΜΕ ΙΧΝΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Δεν υπάρχει δημόσιο feed επιτοκίων τραπεζών. Το μοντέλο ψάχνει στο web
// (server tool web_search) τις τρέχουσες τιμές και επιστρέφει δομημένο JSON.
// Ο,τι επιστρέφει είναι ΠΡΟΤΑΣΗ, όχι γεγονός — και έτσι αντιμετωπίζεται:
//
//   • Συγκρίνεται με τη γραμμή που ισχύει (lib/loans/rateFeed.ts). Μικρή
//     μεταβολή εφαρμόζεται. Μεγάλη μεταβολή κρατιέται, γράφεται στο
//     `bank_rate_changes` και εφαρμόζεται μόνο αν το επόμενο, ανεξάρτητο
//     πέρασμα επιστρέψει την ίδια τιμή.
//   • Κάθε πέρασμα, πετυχημένο ή όχι, γράφει γραμμή στο `bank_rate_checks`.
//     Το «ελέγχθηκε σήμερα, αμετάβλητα» στην οθόνη βγαίνει από εκεί.
//   • `verified_at` σήμερα παίρνουν ΜΟΝΟ όσες τράπεζες ήρθαν με διεύθυνση στον
//     δικό τους τομέα (`isOfficialSource`). Επιβεβαίωση είναι και το «ίδιο με
//     χθες» — αλλά επιβεβαίωση από την ίδια την τράπεζα, όχι από τρίτον. Η τιμή
//     γράφεται έτσι κι αλλιώς· αυτό που κρατιέται είναι η ΥΠΟΓΡΑΦΗ.
//
// Deploy: supabase functions deploy bank-rates-updater --no-verify-jwt
// Secret:  supabase secrets set ANTHROPIC_API_KEY="sk-ant-..."
// Τρέχει κάθε Δευτέρα μέσω pg_cron (migration 20260928130000· καθημερινά ως τότε).
// Οι τράπεζες αλλάζουν δελτία λίγες φορές τον χρόνο· το καθημερινό πέρασμα
// ήταν η μεγαλύτερη σταθερή δαπάνη στον πάροχο AI.
// ═══════════════════════════════════════════════════════════════════════════

import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { authorizeCron, cronDenial, type CronAuth, type MinimalSupabaseClient } from '../_shared/auth.ts'
import {
  diffBank, decide, changeKey, MIN_BANKS, isOfficialSource, BANK_HOSTS, BANK_LISTS, recomputeFixedMin, coherentFixed, RATE_FIELDS,
  type CurrentBank, type ProposedBank, type Change, type CheckedField,
} from '../../../lib/loans/rateFeed.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY') || ''
const MODEL = 'claude-sonnet-5'

// Χάρτης ονομάτων → bank_id (όπως στον πίνακα bank_rates).
const BANK_IDS: Record<string, string> = {
  'εθνικη': 'ethniki', 'national': 'ethniki', 'nbg': 'ethniki',
  'alpha': 'alpha',
  'eurobank': 'eurobank',
  'πειραιως': 'piraeus', 'piraeus': 'piraeus', 'peiraios': 'piraeus',
  'optima': 'optima',
  'credia': 'credia', 'crediabank': 'credia', 'παγκρητια': 'credia',
  // Η Attica εξαγοράστηκε από την Credia — δεν την ψάχνουμε πια (ένα web search
  // λιγότερο) και τυχόν πρόταση για «attica» πέφτει έξω στο resolveBankId.
}

function resolveBankId(name: string): string | null {
  const n = (name || '').toLowerCase()
  for (const key of Object.keys(BANK_IDS)) if (n.includes(key)) return BANK_IDS[key]
  return null
}

// Δεκαδικός σε λογικά όρια στεγαστικού επιτοκίου (%).
function sanePct(v: unknown): number | null {
  const x = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'))
  return Number.isFinite(x) && x >= 0.3 && x <= 8 ? Math.round(x * 100) / 100 : null
}
function saneUrl(v: unknown): string | null {
  return typeof v === 'string' && /^https:\/\/[^\s]+$/.test(v) ? v.slice(0, 300) : null
}

// ── ΤΟ ΚΕΙΜΕΝΟ ΣΥΣΤΗΜΑΤΟΣ ΕΣΤΕΛΝΕ ΤΟ ΜΟΝΤΕΛΟ ΣΕ ΣΥΓΚΡΙΤΙΚΟΥΣ ΙΣΤΟΤΟΠΟΥΣ ────
// Εγραφε «επίσημες σελίδες τραπεζών, vresdaneio.gr, e-stegastiko.gr, Τράπεζα
// Ελλάδος». Δύο από τις τέσσερις πηγές ζουν από προμήθεια παραπομπής: έχουν
// κίνητρο να δείχνουν το ελκυστικότερο νούμερο, όχι το ισχύον και γερνούν
// χωρίς ημερομηνία. Η τιμή έμπαινε στη βάση με `verified_at` σημερινό.
//
// Η οδηγία εδώ είναι η μισή δουλειά· η άλλη μισή είναι ο έλεγχος στο
// `isOfficialSource`, γιατί η οδηγία ήδη έλεγε «επίσημες» και δεν αρκούσε.
const EPISIMOI_TOMEIS = [...new Set(Object.values(BANK_HOSTS).flat())].join(', ')

const SYSTEM = `Είσαι αναλυτής στεγαστικών δανείων στην Ελλάδα. Χρησιμοποίησε αναζήτηση στο web για να βρεις τα ΤΡΕΧΟΝΤΑ στεγαστικά επιτόκια των ελληνικών τραπεζών.
Η ΔΙΕΥΘΥΝΣΗ ΠΟΥ ΘΑ ΕΠΙΣΤΡΕΨΕΙΣ ΠΡΕΠΕΙ ΝΑ ΕΙΝΑΙ ΣΕ ΕΝΑΝ ΑΠΟ ΑΥΤΟΥΣ ΤΟΥΣ ΤΟΜΕΙΣ: ${EPISIMOI_TOMEIS}.
Συγκριτικοί ιστότοποι δανείων ΔΕΝ γίνονται δεκτοί ως πηγή, ούτε καν όταν η τιμή τους φαίνεται σωστή: ζουν από προμήθεια παραπομπής και γερνούν χωρίς ημερομηνία. Αν δεν βρίσκεις την τιμή στη σελίδα ή στο PDF της ίδιας της τράπεζας, ΠΑΡΕΛΕΙΨΕ την τράπεζα.
Για κάθε τράπεζα βρες: το χαμηλότερο («από») σταθερό επιτόκιο ανά διάρκεια 3/5/10/15/20 ετών, το περιθώριο (spread) πάνω από Euribor για κυμαινόμενο, το ανώτατο δάνειο προς αξία (LTV %), αν συμμετέχει στο πρόγραμμα «Σπίτι μου ΙΙ» και τη σελίδα (URL) από την οποία πήρες τις τιμές.
Όλα τα σταθερά είναι από ΕΝΑ προϊόν, αυτό που γράφει το μήνυμα. Ποτέ μη συμπληρώνεις διάρκεια από άλλο προϊόν.
Φράση όπως «σταθερό από 2,90% για 3, 5, 10 ή 20 χρόνια» δίνει ΜΟΝΟ το χαμηλότερο όλων, όχι την τιμή κάθε διάρκειας: τότε δίνεις τιμή μόνο για τις διάρκειες που ο τιμοκατάλογος γράφει χωριστά.
Επίστρεψε ΑΠΟΚΛΕΙΣΤΙΚΑ έγκυρο JSON, χωρίς κείμενο εκτός JSON:
{"banks":[{"bank":"Εθνική","fixed_3yr":2.9,"fixed_5yr":3.3,"fixed_10yr":3.8,"fixed_15yr":4.1,"fixed_20yr":4.2,"variable_spread_min":1.6,"variable_spread_max":2.8,"max_ltv":90,"spiti_mou":true,"source_url":"https://..."}]}
Παρέλειψε όποιο πεδίο δεν βρίσκεις με ασφάλεια. Ποτέ μην μαντεύεις αριθμό. Αριθμοί με τελεία δεκαδικό, χωρίς σύμβολα.`

type RateRow = Record<string, unknown>

// ═══ ΜΙΑ ΚΛΗΣΗ ΑΝΑ ΤΡΑΠΕΖΑ, ΠΑΡΑΛΛΗΛΑ, ΜΕ ΔΙΚΟ ΤΗΣ ΧΡΟΝΙΚΟ ΟΡΙΟ ═══════════
// ΤΟ ΣΦΑΛΜΑ, ΟΠΩΣ ΦΑΝΗΚΕ (29.09.2026). Με έγκυρο κλειδί για πρώτη φορά, το
// πέρασμα ΔΕΝ άφησε καμία γραμμή στο `bank_rate_checks`: μία κλήση με έξι
// αναζητήσεις στη σειρά ξεπερνούσε το όριο χρόνου της εργασίας παρασκηνίου και
// ο χρόνος εκτέλεσης την έκοβε πριν φτάσει στην καταγραφή. Ως τότε δεν είχε
// φανεί, γιατί κάθε πέρασμα αποτύγχανε στο πρώτο δευτερόλεπτο (υπόλοιπο 0).
//
// Τώρα κάθε τράπεζα έχει τη δική της κλήση με δύο αναζητήσεις και όριο
// `PER_BANK_MS`· οι έξι τρέχουν μαζί, άρα το σύνολο κρατά όσο η αργότερη.
// Τράπεζα που αργεί ή αποτυγχάνει γράφεται στα details και δεν ρίχνει τις άλλες.
//
// ΚΑΙ ΜΕΤΑ ΚΑΙ ΟΙ ΕΞΙ ΣΤΑ 100s (29.09.2026, 11:04). Το πέρασμα πλέον
// καταγραφόταν, αλλά με «Signal timed out» για όλες. Δύο πράγματα έτρωγαν τον
// χρόνο χωρίς να δίνουν τίποτα σε αυτή τη δουλειά: η αναζήτηση
// `web_search_20260209`, που φιλτράρει τα αποτελέσματα τρέχοντας κώδικα στο
// παρασκήνιο· και η σκέψη σε πλήρες βάθος για να διαβαστούν πέντε αριθμοί από
// μια σελίδα. Τώρα βασική αναζήτηση.
//
// ΚΑΙ ΜΕΤΑ, 14s ΑΛΛΑ ΜΟΝΟ 2 ΑΠΟ ΤΙΣ 3 (29.09.2026, 11:45). Καμία αποτυχία, αλλά
// τέσσερις τράπεζες γύρισαν χωρίς αριθμό που να περνά: η αναζήτηση έβγαζε
// συγκριτικούς ιστότοπους, που ο έλεγχος πηγής (`isOfficialSource`) ορθά
// απορρίπτει. Τώρα κάθε κλήση ψάχνει ΜΟΝΟ στους τομείς της δικής της τράπεζας
// (`allowed_domains` από το ίδιο `BANK_HOSTS` που κρίνει την πηγή), με μία
// αναζήτηση παραπάνω και `effort: medium` — ο χρόνος το σηκώνει άνετα.
const BANKS = ['Εθνική', 'Alpha Bank', 'Eurobank', 'Τράπεζα Πειραιώς', 'Optima Bank', 'CrediaBank']
const PER_BANK_MS = 100_000

async function callAnthropic(bank: string): Promise<RateRow[]> {
  const hosts = BANK_HOSTS[resolveBankId(bank) ?? ''] ?? []
  const list = BANK_LISTS[resolveBankId(bank) ?? '']
  const messages: { role: 'user' | 'assistant'; content: unknown }[] = [{ role: 'user', content: `Τράπεζα: ${bank}.${list ? ` Προϊόν: ${list.product}. Ο τιμοκατάλογος: ${list.url}.` : ''} Βρες τα τρέχοντα στεγαστικά επιτόκια ΜΟΝΟ αυτής της τράπεζας και επίστρεψε μόνο το JSON.` }]
  let text = ''
  const signal = AbortSignal.timeout(PER_BANK_MS)
  for (let i = 0; i < 3; i++) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal,
      headers: { 'x-api-key': ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODEL, max_tokens: 1500, system: SYSTEM,
        output_config: { effort: 'medium' },
        tools: [{
          type: 'web_search_20250305', name: 'web_search', max_uses: 3,
          ...(hosts.length ? { allowed_domains: [...hosts] } : {}),
        }],
        messages,
      }),
    })
    if (!res.ok) throw new Error(`anthropic ${res.status}: ${await res.text()}`)
    const data = await res.json()
    text += ((data.content || []) as { type: string; text?: string }[]).filter(c => c.type === 'text').map(c => c.text ?? '').join('\n')
    if (data.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: data.content }); continue }
    break
  }
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) throw new Error('no JSON in model output')
  const parsed = JSON.parse(m[0])
  return Array.isArray(parsed?.banks) ? parsed.banks : []
}

/** Η πρόταση του μοντέλου, στενεμένη σε αριθμούς που έχουν νόημα. */
function narrow(b: RateRow): { id: string; proposed: ProposedBank; spiti?: boolean; url: string | null } | null {
  const nameOf = (v: unknown): string => (typeof v === 'string' ? v : '')
  const id = resolveBankId(nameOf(b?.bank) || nameOf(b?.bank_id))
  if (!id) return null
  const proposed: ProposedBank = {}
  for (const f of ['fixed_3yr', 'fixed_5yr', 'fixed_10yr', 'fixed_15yr', 'fixed_20yr', 'variable_spread_min', 'variable_spread_max'] as const) {
    const v = sanePct(b[f]); if (v !== null) proposed[f] = v
  }
  const ltv = Number(b.max_ltv); if (ltv >= 50 && ltv <= 95) proposed.max_ltv = Math.round(ltv)
  // Χρειάζεται τουλάχιστον ένα σταθερό επιτόκιο για να μετρήσει ως εύρημα.
  if (!['fixed_3yr', 'fixed_5yr', 'fixed_10yr', 'fixed_15yr', 'fixed_20yr'].some(f => f in proposed)) return null
  return { id, proposed, spiti: typeof b.spiti_mou === 'boolean' ? b.spiti_mou : undefined, url: saneUrl(b.source_url) }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } })

const CRON_SECRET = Deno.env.get('BANK_RATES_CRON_SECRET') || ''
async function authorized(req: Request, sb: MinimalSupabaseClient): Promise<CronAuth> {
  return authorizeCron(req, { serviceKey: SUPABASE_SERVICE_KEY, envSecret: CRON_SECRET, supabase: sb })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
  const auth = await authorized(req, supabase)
  if (!auth.ok) return json(...cronDenial(auth))

  // ── ΤΟ ΒΑΡΥ ΤΡΕΧΕΙ ΣΤΟ ΠΑΡΑΣΚΗΝΙΟ, Η ΑΠΑΝΤΗΣΗ ΦΕΥΓΕΙ ΑΜΕΣΩΣ ────────────────
  // Το web_search σε έξι τράπεζες μαζί με τη διασταύρωση ξεπερνά το όριο 150s
  // της σύγχρονης απάντησης — μετρημένο: 504 IDLE_TIMEOUT. Ο καλών είναι ο
  // pg_cron, που ΔΕΝ διαβάζει σώμα· του απαντάμε «δεκτό» στη στιγμή και η
  // δουλειά συνεχίζει με `waitUntil`. Το αποτέλεσμα δεν χάνεται: γράφεται στο
  // `bank_rate_checks`, εκεί ακριβώς που το διαβάζει η οθόνη. Χωρίς το
  // waitUntil η εργασία θα κοβόταν με την απάντηση· με αυτό ζει ως το τέλος της.
  const work = runUpdate().catch((e) =>
    console.error('bank-rates-updater bg:', (e as Error).message))
  const rt = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime
  if (rt?.waitUntil) rt.waitUntil(work)
  return json({ ok: true, status: 'accepted' }, 202)
})

// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΘΑΥΤΟ ΔΟΥΛΕΙΑ, ΞΕΧΩΡΙΣΤΗ ΩΣΤΕ Η ΑΠΑΝΤΗΣΗ ΝΑ ΦΕΥΓΕΙ ΠΡΙΝ ΤΟ ΟΡΙΟ 150s
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΙΧΝΟΣ ΓΡΑΦΕΤΑΙ ΣΕ ΚΑΘΕ ΕΞΟΔΟ. Ενα πέρασμα που απέτυχε και δεν το είπε
// είναι ίδιο με πέρασμα που δεν έγινε — και αυτή ακριβώς η σιωπή κράτησε την
// οθόνη στο «56 ημέρες».
// ΚΑΙ ΟΤΑΝ ΑΠΟΤΥΧΕΙ Η ΙΔΙΑ Η ΚΑΤΑΓΡΑΦΗ, ΤΟ ΛΕΕΙ ΔΥΝΑΤΑ. Το πρώτο πέρασμα που
// έτρεξε ποτέ στην παραγωγή (03/09/2026 06:24) δεν άφησε γραμμή: οι πίνακες
// είχαν γεννηθεί δευτερόλεπτα πριν και το PostgREST κρατούσε ακόμη το παλιό
// σχήμα, οπότε το `insert` γύρισε σφάλμα. Το σφάλμα πήγαινε ΜΟΝΟ στην
// κονσόλα, δηλαδή ένα σύστημα φτιαγμένο για να μην υπάρχει σιωπή απέτυχε
// σιωπηλά — και μάλιστα στην πρώτη του εγγραφή.
async function runUpdate(): Promise<void> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
  const log = async (ok: boolean, reason: string, extra: Record<string, unknown> = {}) => {
    const { error } = await supabase.from('bank_rate_checks').insert({
      ok, reason, banks_found: Number(extra.found ?? 0), banks_applied: Number(extra.applied ?? 0),
      banks_held: Number(extra.held ?? 0), details: extra,
    })
    // Οταν αποτύχει η ΙΔΙΑ η καταγραφή, το λέει δυνατά στην κονσόλα: δεν υπάρχει
    // πια σώμα απάντησης να το κουβαλήσει, η δουλειά τρέχει στο παρασκήνιο.
    if (error) console.error('bank_rate_checks insert:', error.message)
  }

  try {
    if (!ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not set')
    const settled = await Promise.allSettled(BANKS.map(b => callAnthropic(b)))
    const failures: Record<string, string> = {}
    settled.forEach((r, i) => { if (r.status === 'rejected') failures[BANKS[i]] = String((r.reason as Error)?.message ?? r.reason).slice(0, 160) })
    // Αν απέτυχαν ΟΛΕΣ, ο λόγος είναι κοινός (κλειδί, υπόλοιπο, δίκτυο): τον
    // γράφουμε αυτούσιο, όπως πριν, για να τον διαβάζει η bank_feed_health().
    if (Object.keys(failures).length === BANKS.length) throw new Error(Object.values(failures)[0])
    const raw = settled.flatMap(r => r.status === 'fulfilled' ? r.value : [])
    const found = raw.map(narrow).filter((x): x is NonNullable<typeof x> => !!x)
    // Ποια τράπεζα δεν έδωσε τίποτα που περνά: χωρίς αυτό το «2 από 3» δεν
    // λέει ποιες τέσσερις έλειψαν, ούτε αν φταίει η αναζήτηση ή ο έλεγχος.
    const foundIds = new Set(found.map(f => f.id))
    const empty = BANKS.filter((b, i) => settled[i].status === 'fulfilled' && !foundIds.has(resolveBankId(b) ?? ''))

    // ΚΑΘΕ ΤΡΑΠΕΖΑ ΚΡΙΝΕΤΑΙ ΜΟΝΗ ΤΗΣ (απόφαση ιδιοκτήτη, 29.09.2026). Ως τώρα,
    // κάτω από MIN_BANKS επίσημα ευρήματα δεν γραφόταν ΤΙΠΟΤΑ: δύο τράπεζες με
    // τιμή από τη δική τους σελίδα πετιούνταν επειδή οι άλλες τέσσερις δεν
    // βρέθηκαν. Ο λόγος του κανόνα («λίγες τράπεζες = κακή αναζήτηση») δεν
    // κάνει λάθος την τιμή που ΒΡΕΘΗΚΕ: κάθε εύρημα έχει ήδη περάσει επίσημη
    // πηγή, λογικά όρια και περνά από κράτηση για μεγάλες μεταβολές. Οι
    // τράπεζες χωρίς εύρημα δεν αγγίζονται και το `verified_at` τους μένει
    // παλιό, όπως πρέπει. Ανεπαρκές είναι μόνο το μηδέν.
    if (found.length === 0) {
      await log(false, 'insufficient_valid_rows: 0', { found: 0, failures, empty })
      return
    }
    const partial = found.length < MIN_BANKS

    // ── Ο,τι ισχύει σήμερα, για σύγκριση ─────────────────────────────────
    const { data: rows, error: readErr } = await supabase.from('bank_rates').select('*')
    if (readErr) throw new Error(`read bank_rates: ${readErr.message}`)
    const current = new Map<string, CurrentBank>((rows ?? []).map((r: CurrentBank) => [r.bank_id, r]))

    // ── Οι κρατημένες προτάσεις των τελευταίων ημερών, για δεύτερη επιβεβαίωση ──
    // 10 ΗΜΕΡΕΣ, ΟΧΙ 3: με ένα πέρασμα την εβδομάδα, το «επόμενο, ανεξάρτητο
    // πέρασμα» έρχεται σε επτά μέρες. Με τρεις, καμία μεγάλη μεταβολή δεν θα
    // επιβεβαιωνόταν ποτέ. Ιδιο παράθυρο με τη bank_feed_health().
    const since = new Date(Date.now() - 10 * 86400000).toISOString()
    // ΑΔΕΙΟ ΣΥΝΟΛΟ ΣΗΜΑΙΝΕΙ «ΤΙΠΟΤΑ ΔΕΝ ΕΧΕΙ ΕΠΙΒΕΒΑΙΩΘΕΙ», δηλαδή καμία
    // μεταβολή δεν εφαρμόζεται σήμερα. Είναι σωστό όταν όντως δεν υπάρχουν
    // κρατημένες προτάσεις — και είναι σιωπηλή απενεργοποίηση ολόκληρου του
    // μηχανισμού όταν απλώς δεν διαβάστηκε ο πίνακας: τα επιτόκια μένουν
    // παγωμένα και η εργασία απαντά «ολοκληρώθηκε» κάθε μέρα.
    const { data: held, error: heldErr } = await supabase.from('bank_rate_changes')
      .select('bank_id,field,new_value').eq('applied', false).gte('ran_at', since)
    if (heldErr) throw new Error(`κρατημένες προτάσεις: ${heldErr.message}`)
    const confirmed = new Set<string>((held ?? []).map((h: { bank_id: string; field: string; new_value: number }) =>
      changeKey({ bank_id: h.bank_id, field: h.field, next: Number(h.new_value) })))

    const today = new Date().toISOString().slice(0, 10)
    let applied = 0, heldNow = 0, unchanged = 0
    const changeRows: Record<string, unknown>[] = []
    const perBank: Record<string, string> = {}

    for (const f of found) {
      const cur = current.get(f.id)
      if (!cur) { perBank[f.id] = 'άγνωστη τράπεζα στον πίνακα'; continue }
      // ΜΗ ΕΠΙΣΗΜΗ ΠΗΓΗ: ΚΑΜΙΑ ΤΙΜΗ (29.09.2026). Ως τώρα η τιμή γραφόταν έτσι κι
      // αλλιώς, απλώς χωρίς υπογραφή (verified_at). Με τον κανόνα «κάθε τράπεζα
      // κρίνεται μόνη της» αυτό θα σήμαινε ότι μία σελίδα συχνών ερωτήσεων ή ένας
      // συγκριτικός ιστότοπος αλλάζει μόνος του το επιτόκιο στην οθόνη. Τώρα
      // γράφεται μόνο ό,τι επιβεβαιώνει η ίδια η τράπεζα στο δελτίο της.
      if (!isOfficialSource(f.id, f.url)) {
        perBank[f.id] = f.url ? 'μη επίσημη πηγή: καμία αλλαγή' : 'χωρίς διεύθυνση πηγής: καμία αλλαγή'
        unchanged++
        continue
      }
      const fixed = coherentFixed(cur, f.proposed)
      if (fixed.dropped) perBank[f.id + ':σταθερά'] = fixed.dropped === 'flat'
        ? 'ίδια τιμή σε κάθε διάρκεια: κρατήθηκε μόνο η μικρότερη' : 'τιμές από διαφορετικά προϊόντα: κανένα σταθερό'
      const changes: Change[] = diffBank(cur, fixed.proposed)
      const { apply, hold } = decide(changes, confirmed)

      // ── ΤΟ `verified_at` ΘΕΛΕΙ ΤΗΝ ΙΔΙΑ ΤΗΝ ΤΡΑΠΕΖΑ ─────────────────────
      // Εγραφε «επιβεβαιώθηκε σήμερα» για ΚΑΘΕ τράπεζα που βρέθηκε, με όποια
      // διεύθυνση κι αν γύριζε το μοντέλο — και το κείμενο συστήματος το
      // έστελνε ρητά σε δύο συγκριτικούς ιστότοπους. Ο χρήστης διάβαζε
      // «επιβεβαιωμένο» και σύγκρινε δάνειο τριάντα ετών πάνω σε τιμή τρίτου.
      //
      // Τώρα η επιβεβαίωση είναι ΥΠΟ ΟΡΟΥΣ. Η τιμή γράφεται έτσι κι αλλιώς —
      // δεν πετάμε πληροφορία· αυτό που δεν γράφεται είναι η υπογραφή.
      const episimi = isOfficialSource(f.id, f.url)
      const patch: Record<string, unknown> = episimi ? { verified_at: today } : {}
      // ΤΟ ΕΠΙΣΗΜΟ ΔΕΛΤΙΟ ΔΕΝ ΑΝΤΙΚΑΘΙΣΤΑΤΑΙ ΑΠΟ ΣΥΓΚΡΙΤΙΚΟ ΙΣΤΟΤΟΠΟ (28.09.2026).
      // Οι τιμές διορθώθηκαν με το χέρι από το δελτίο κάθε τράπεζας
      // (20260928150000). Ενα πέρασμα που βρίσκει μόνο τρίτη πηγή θα έσβηνε τον
      // σύνδεσμο προς το δελτίο, ενώ η υπογραφή (verified_at) μένει παλιά.
      const curUrl = (cur as unknown as { source_url?: string | null }).source_url ?? null
      if (f.url && (episimi || !isOfficialSource(f.id, curUrl))) patch.source_url = f.url
      if (!episimi) perBank[f.id + ':πηγή'] = f.url ? 'μη επίσημη πηγή, χωρίς επιβεβαίωση' : 'χωρίς διεύθυνση πηγής'
      if (f.spiti !== undefined) patch.spiti_mou = f.spiti
      for (const c of apply) {
        // Τα σταθερά ζουν ως κείμενο στον πίνακα, τα περιθώρια και το LTV ως αριθμοί.
        patch[c.field] = (c.field as CheckedField).startsWith('fixed_') ? c.next.toFixed(2) : c.next
        changeRows.push({ bank_id: c.bank_id, field: c.field, old_value: c.old, new_value: c.next, applied: true,
          reason: c.delta == null ? 'πρώτη τιμή σε κενό πεδίο' : confirmed.has(changeKey(c)) ? 'επιβεβαιώθηκε από δεύτερο πέρασμα' : `μεταβολή ${c.delta > 0 ? '+' : ''}${c.delta}` })
      }
      for (const c of hold) {
        changeRows.push({ bank_id: c.bank_id, field: c.field, old_value: c.old, new_value: c.next, applied: false,
          reason: `μεταβολή ${c.delta! > 0 ? '+' : ''}${c.delta}: περιμένει δεύτερη επιβεβαίωση` })
      }
      // Τιμή που άλλαξε από το πέρασμα δεν βγαίνει πια από το δελτίο με την
      // ημερομηνία του: η ημερομηνία εγγράφου σβήνει, για να μη δείχνει η οθόνη
      // «δελτίο της τάδε» δίπλα σε τιμή που δεν γράφει εκείνο το δελτίο.
      if (apply.length) patch.source_doc_date = null
      // Το fixed_min αλλάζει ΜΟΝΟ όταν άλλαξε στήλη σταθερού (recomputeFixedMin):
      // αλλιώς έσβηνε το σταθερό 1 έτους της Alpha, που δεν έχει στήλη.
      const fixedMin = recomputeFixedMin(apply, Object.fromEntries(RATE_FIELDS.map(k => [k, patch[k] ?? cur[k]])), cur)
      if (fixedMin != null) patch.fixed_min = fixedMin

      const { error } = await supabase.from('bank_rates').update(patch).eq('bank_id', f.id)
      if (error) { perBank[f.id] = `σφάλμα εγγραφής: ${error.message}`; continue }
      if (apply.length) applied++
      if (hold.length) heldNow++
      if (!apply.length && !hold.length) unchanged++
      perBank[f.id] = `${apply.length} εφαρμόστηκαν, ${hold.length} κρατήθηκαν`
    }

    if (changeRows.length) {
      const { error } = await supabase.from('bank_rate_changes').insert(changeRows)
      if (error) console.error('bank_rate_changes insert:', error.message)
    }

    const summary = { found: found.length, applied, held: heldNow, unchanged, banks: perBank, failures, empty, verified_at: today }
    await log(true, partial ? `μερικό: ${found.length} από ${BANKS.length} τράπεζες` : 'εντάξει', summary)
    console.log('bank-rates-updater:', JSON.stringify(summary))
  } catch (e) {
    const msg = (e as Error).message
    console.error('bank-rates-updater error:', msg)
    await log(false, msg.slice(0, 300))
    // Κράτα τα υπάρχοντα δεδομένα σε οποιαδήποτε αποτυχία — η οθόνη διαβάζει το
    // ίχνος από το bank_rate_checks, όχι το σώμα της απάντησης.
  }
}
