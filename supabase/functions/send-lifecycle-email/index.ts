// ─────────────────────────────────────────────────────────────────────────
// send-lifecycle-email — η «μηχανή» των lifecycle/marketing emails. Δέχεται ένα
// event + παραλήπτη (email/όνομα/πλάνο/params), επιλέγει το τυποποιημένο template
// από το κοινό _shared/emailTemplates.ts και στέλνει ένα καθαρό, branded email
// μέσω Resend. Έτσι ΟΛΑ τα emails του κύκλου ζωής βγαίνουν από μία πηγή, ομοιόμορφα.
//
// Καλείται server-to-server (DB triggers / cron / thin app route). Αυθεντικοποίηση
// zero-config: service-role bearer, x-cron-secret env, ή cron_secrets (DB).
//
// Events: welcome | plan_upgraded | plan_downgraded | new_property | feedback |
//         mobile_launch | referral_invite | upsell | legislation | seasonal
//
// Deploy (μόλις υπάρχει verified domain): supabase functions deploy send-lifecycle-email
// (verify_jwt=false). Χρειάζεται RESEND_API_KEY + RESEND_FROM (branded αποστολέας).
// ─────────────────────────────────────────────────────────────────────────
import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { APP_URL } from '../_shared/site.ts'
import {
  welcomeEmail, planUpgradedEmail, planDowngradedEmail, newPropertyEmail,
  feedbackRequestEmail, mobileLaunchEmail, referralInviteEmail, upsellEmail,
  legislationUpdateEmail, seasonalCampaignEmail, listUnsubscribeHeaders, senderIdentity,
  type Plan, type PackageId, type Season, type Ctx, type Personal,
} from '../_shared/emailTemplates.ts'
import { CATALOG, DIGESTS } from '../_shared/emailCopy.ts'
// Τα αγγλικά δίδυμα, με τα ίδια αναγνωριστικά (emailCopy/en). Η γλώσσα είναι
// η «Γλώσσα μηνυμάτων και email» του παραλήπτη (lib/i18n/locale.ts, msgLocale).
import { CATALOG_EN, DIGESTS_EN } from '../_shared/emailCopy/en/index.ts'
import * as EN from '../_shared/emailCopy/en/templates.ts'
import { msgLangByEmail } from '../_shared/msgLang.ts'
import { guessGender } from '../_shared/gender.ts'
import { authorizeCron, cronDenial, type CronAuth } from '../_shared/auth.ts'
import { senderFrom, REPLY_TO } from '../_shared/sender.mjs'
import { COMMERCIAL, prefsFromRow, type LifecyclePrefs } from '../_shared/lifecycleConsent.ts'
import { weeklyPrefsOf } from '../_shared/weeklyConsent.ts'
import { WEEKLY_DIGEST_COPY_ID } from '../../../lib/digest/weeklyPref.ts'
import { projectRef, outboxIdempotencyKey, resendErrorName } from '../_shared/outboxKey.ts'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
const SUPABASE_URL   = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY    = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const CRON_SECRET    = Deno.env.get('LIFECYCLE_CRON_SECRET') || ''
const FROM_EMAIL     = senderFrom(Deno.env.get('RESEND_FROM'))
// Το περιβάλλον μπαίνει στο κλειδί μοναδικότητας (_shared/outboxKey.ts).
const PROJECT_REF    = projectRef(SUPABASE_URL)

const supabase = createClient(SUPABASE_URL, SERVICE_KEY)
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } })
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

async function authorized(req: Request): Promise<CronAuth> {
  return authorizeCron(req, { serviceKey: SERVICE_KEY, envSecret: CRON_SECRET, supabase })
}

// ═══════════════════════════════════════════════════════════════════════════
// ΕΜΠΟΡΙΚΟ Η ΣΥΝΑΛΛΑΚΤΙΚΟ: Η ΔΙΑΚΡΙΣΗ ΠΟΥ ΔΕΝ ΥΠΗΡΧΕ
//
// Η συνάρτηση έστελνε ΚΑΘΕ email το ίδιο: ούτε ρωτούσε αν ο παραλήπτης έχει
// απεγγραφεί, ούτε έβαζε σύνδεσμο απεγγραφής. Η απεγγραφή υπήρχε, δούλευε και
// την τηρούσε ΜΟΝΟ το newsletter — δηλαδή ο χρήστης πατούσε «απεγγραφή», η βάση
// το κατέγραφε και τα υπόλοιπα εμπορικά μηνύματα συνέχιζαν να φτάνουν.
//
// Ο νόμος δεν ζητά απεγγραφή από ΟΛΑ τα μηνύματα. Το «ο κωδικός σου άλλαξε» και
// το «η συνδρομή σου ανανεώθηκε» είναι συναλλακτικά: ο χρήστης ΠΡΕΠΕΙ να τα
// λάβει και ένας σύνδεσμος απεγγραφής εκεί είναι επικίνδυνος.
//
// Άρα η διάκριση γράφεται ρητά, μία φορά, εδώ:
//   ΣΥΝΑΛΛΑΚΤΙΚΟ  → φεύγει πάντα, χωρίς σύνδεσμο απεγγραφής.
//   ΕΜΠΟΡΙΚΟ      → φεύγει ΜΟΝΟ σε όποιον δεν έχει απεγγραφεί, ΠΑΝΤΑ με
//                    σύνδεσμο απεγγραφής.
//
// ΚΑΙ Η ΚΑΤΕΥΘΥΝΣΗ ΤΗΣ ΑΠΟΤΥΧΙΑΣ. Αν η ανάγνωση των προτιμήσεων αποτύχει, το
// συναλλακτικό φεύγει (η σιωπή θα ήταν χειρότερη: κανείς δεν παίρνει τον κωδικό
// του) και το εμπορικό ΔΕΝ φεύγει. Το λάθος προς τα εκεί κοστίζει ένα χαμένο
// διαφημιστικό· προς την άλλη κατεύθυνση κοστίζει παραβίαση.
// ═══════════════════════════════════════════════════════════════════════════
// Ο κατάλογος των εμπορικών και ο κανόνας της συναίνεσης (ρητό `true`) ζουν
// στο _shared/lifecycleConsent.ts, για να ελέγχονται με δοκιμή.

// ═══════════════════════════════════════════════════════════════════════════
// ΜΗΝΥΜΑΤΑ ΠΟΥ ΠΟΥΛΑΝΕ ΣΥΝΔΡΟΜΗ: ΦΕΥΓΟΥΝ ΜΟΝΟ ΟΤΑΝ ΜΠΟΡΟΥΝ ΝΑ ΤΗΡΗΘΟΥΝ
//
// «Αναβάθμισε τώρα», «έκπτωση με κωδικό», «η συνδρομή είναι στον Λογαριασμό»:
// όσο ο έμπορος καταχώρησης δεν είναι ενεργός, κανένα κουμπί δεν ολοκληρώνει
// αγορά. Το BILLING_LIVE ανάβει μαζί με το ταμείο της εφαρμογής (`isLive` της
// θύρας, lib/billing/merchant/). Και το SENDER_IDENTITY: το προωθητικό
// μήνυμα λέει ποιος το στέλνει· όσο η ταυτότητα λείπει δεν φεύγει.
// ═══════════════════════════════════════════════════════════════════════════
const BILLING_LIVE = Deno.env.get('BILLING_LIVE') === 'true'
const SELLS_SUBSCRIPTION = new Set([
  'upsell', 'seasonal',
  'free_month_upgrade', 'upsell_to_individual', 'upsell_to_professional', 'limit_reached', 'value_left',
  'annual_discount', 'reactivation_offer', 'winback_offer', 'winback_downgrade', 'plan_comparison',
  'black_friday', 'cyber_monday', 'christmas', 'new_year', 'summer_str',
]);

/**
 * Εμπορικό είναι και κάθε ενοποιημένη ενημέρωση (digest) του καταλόγου, εκτός
 * από την εβδομαδιαία σύνοψη: εκείνη έχει δικό της διακόπτη (weeklyPrefs).
 */
const isCommercial = (event: string, copyId: string): boolean =>
  COMMERCIAL.has(event) || (!!copyId && copyId !== WEEKLY_DIGEST_COPY_ID && copyId in DIGESTS);

/**
 * Η εβδομαδιαία σύνοψη: ο λογαριασμός που την έβαλε στην ουρά, ξαναρωτημένος
 * τώρα (_shared/weeklyConsent.ts), μαζί με το κουπόνι απεγγραφής του. Αποτυχία
 * ανάγνωσης δίνει `null`: η σύνοψη δεν φεύγει.
 */
async function weeklyPrefs(email: string, userId: unknown): Promise<LifecyclePrefs | null> {
  if (typeof userId !== 'string' || !userId) return null;
  try {
    const [{ data: u, error: uErr }, { data: row, error: rErr }] = await Promise.all([
      supabase.auth.admin.getUserById(userId),
      supabase.rpc('marketing_prefs_for_email', { p_email: email }),
    ]);
    if (uErr || rErr) return null;
    return weeklyPrefsOf(u?.user ?? null, email, userId, row, APP_URL);
  } catch { return null; }
}

/**
 * Οι προτιμήσεις του παραλήπτη από τη διεύθυνσή του.
 *
 * Επιστρέφει `null` όταν δεν βρεθεί χρήστης ή αποτύχει η ανάγνωση: ο καλών
 * αποφασίζει τι σημαίνει αυτό ανά είδος μηνύματος.
 */
async function marketingPrefs(email: string): Promise<LifecyclePrefs | null> {
  try {
    const { data, error } = await supabase.rpc('marketing_prefs_for_email', { p_email: email });
    if (error || !data) return null;
    return prefsFromRow(data, APP_URL);
  } catch { return null; }
}

// Επιλογή template από το event. Επιστρέφει { subject, html } ή null αν άγνωστο.
// Οι παράμετροι έρχονται από τη βάση ως jsonb: το σχήμα τους δεν ζει στον
// τύπο. `unknown` αντί για `any` — κάθε ανάγνωση περνά ήδη από ρητή μετατροπή
// («as Plan», «String(...)»), οπότε τίποτα δεν χάνεται και ο έλεγχος μένει.
function render(event: string, ctx: Ctx, params: Record<string, unknown>, lang: 'el' | 'en' = 'el'): { subject: string; html: string } | null {
  const plan = (params.plan as Plan | PackageId) || 'free'
  if (lang === 'en') return renderEn(event, ctx, params, plan)
  switch (event) {
    case 'welcome':          return welcomeEmail({ ...ctx, plan: plan as Plan })
    case 'plan_upgraded':    return planUpgradedEmail({ ...ctx, plan })
    case 'plan_downgraded':  return planDowngradedEmail({ ...ctx, plan })
    case 'new_property':     return newPropertyEmail({ ...ctx, propertyName: String(params.propertyName || 'Ακίνητο') })
    case 'feedback':         return feedbackRequestEmail(ctx)
    case 'mobile_launch':    return mobileLaunchEmail(ctx)
    case 'referral_invite':  return referralInviteEmail(ctx)
    case 'upsell':           return upsellEmail({ ...ctx, toPlan: params.toPlan as Plan | PackageId, discountPct: Number(params.discountPct) || 0, discountCode: params.discountCode == null ? undefined : String(params.discountCode), seasonLabel: params.seasonLabel == null ? undefined : String(params.seasonLabel) })
    case 'legislation':      return legislationUpdateEmail({ ...ctx, headline: String(params.headline || ''), summaryHtml: String(params.summaryHtml || '') })
    case 'seasonal':         return seasonalCampaignEmail({ ...ctx, season: params.season as Season, toPlan: params.toPlan as Plan | PackageId, discountPct: Number(params.discountPct) || undefined, discountCode: params.discountCode == null ? undefined : String(params.discountCode) })
    default:                 return null
  }
}

/** Τα ίδια πρότυπα στα αγγλικά, με τις ίδιες παραμέτρους. */
function renderEn(event: string, ctx: Ctx, params: Record<string, unknown>, plan: Plan | PackageId): { subject: string; html: string } | null {
  switch (event) {
    case 'welcome':          return EN.welcomeEmail({ ...ctx, plan: plan as Plan })
    case 'plan_upgraded':    return EN.planUpgradedEmail({ ...ctx, plan })
    case 'plan_downgraded':  return EN.planDowngradedEmail({ ...ctx, plan })
    case 'new_property':     return EN.newPropertyEmail({ ...ctx, propertyName: String(params.propertyName || 'Property') })
    case 'feedback':         return EN.feedbackRequestEmail(ctx)
    case 'mobile_launch':    return EN.mobileLaunchEmail(ctx)
    case 'referral_invite':  return EN.referralInviteEmail(ctx)
    case 'upsell':           return EN.upsellEmail({ ...ctx, toPlan: params.toPlan as Plan | PackageId, discountPct: Number(params.discountPct) || 0, discountCode: params.discountCode == null ? undefined : String(params.discountCode), seasonLabel: params.seasonLabel == null ? undefined : String(params.seasonLabel) })
    case 'legislation':      return EN.legislationUpdateEmail({ ...ctx, headline: String(params.headline || ''), summaryHtml: String(params.summaryHtml || '') })
    case 'seasonal':         return EN.seasonalCampaignEmail({ ...ctx, season: params.season as Season, toPlan: params.toPlan as Plan | PackageId, discountPct: Number(params.discountPct) || undefined, discountCode: params.discountCode == null ? undefined : String(params.discountCode) })
    default:                 return null
  }
}

/**
 * Οι τίτλοι μιας σύνοψης ξαναγράφονται στα αγγλικά από το αναγνωριστικό κάθε
 * μηνύματος, όταν ο προγραμματιστής της ουράς το κράτησε (schedule-email-outbox).
 */
function digestItemsEn(items: Personal['digestItems']): Personal['digestItems'] {
  if (!items) return items
  return items.map(it => {
    const fn = it.copyId ? { ...CATALOG_EN, ...DIGESTS_EN }[it.copyId] : undefined
    let title = it.title
    try { title = (fn && fn({ appUrl: APP_URL })?.subject) || it.title } catch { /* ο τίτλος όπως ήρθε */ }
    return { ...it, title }
  })
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  const auth = await authorized(req)
  if (!auth.ok) return json(...cronDenial(auth))
  // `definite`: σίγουρα δεν έφυγε τίποτα. Η reconcile αλλάζει τότε γενιά κλειδιού.
  if (!RESEND_API_KEY) return json({ error: 'no_resend_key', definite: true }, 500)

  let event = '', copyId = '', email = '', name = '', params: Record<string, unknown> = {}
  // Η γραμμή της ουράς (drain_email_outbox). Γίνεται κλειδί μοναδικότητας προς
  // τον Resend, ώστε η επανάληψη μετά από λήξη χρόνου να μη στέλνει δεύτερο email.
  let outboxId = '', outboxGen = 0
  try {
    const b = await req.json()
    event = String(b?.event || '').trim()
    copyId = String(b?.copyId || '').trim()   // κλειδί από το email catalog (emailCopy.CATALOG)
    email = String(b?.email || '').trim().toLowerCase()
    name = b?.name ? String(b.name).trim() : ''
    params = (b?.params && typeof b.params === 'object') ? b.params : {}
    outboxId = /^\d{1,19}$/.test(String(b?.outboxId ?? '')) ? String(b.outboxId) : ''
    outboxGen = /^\d{1,4}$/.test(String(b?.outboxGen ?? '')) ? Number(b.outboxGen) : 0
  } catch { return json({ error: 'bad_body' }, 400) }

  if (!event && !copyId) return json({ error: 'no_event' }, 400)
  if (!isEmail(email)) return json({ error: 'bad_email' }, 400)

  // Πλούσιο πλαίσιο εξατομίκευσης: όλα τα params περνούν ζωντανά στο κείμενο
  // (amount, deadlineDate, period, tenantName, cardLast4, digestItems, κ.λπ.),
  // με το appUrl/όνομα να υπερισχύουν από τον φάκελο.
  // ── Η ΑΠΕΓΓΡΑΦΗ, ΠΡΙΝ ΑΠΟ ΟΤΙΔΗΠΟΤΕ ΑΛΛΟ ────────────────────────────────
  const sells = SELLS_SUBSCRIPTION.has(copyId || event);
  if (sells && !BILLING_LIVE) return json({ skipped: 'billing_not_live', event, copyId }, 200);
  if (sells && !senderIdentity()) return json({ skipped: 'identity_pending', event, copyId }, 200);
  const commercial = isCommercial(event, copyId);
  // Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ: ίδιος δρόμος με το εμπορικό (απεγγραφή πάντα, φεύγει
  // μόνο με ρητό «ναι»), αλλά η συναίνεση είναι ο δικός της διακόπτης.
  const weekly = copyId === WEEKLY_DIGEST_COPY_ID;
  const prefs = weekly ? await weeklyPrefs(email, params.userId) : commercial ? await marketingPrefs(email) : null;
  if (commercial || weekly) {
    if (!prefs) return json({ skipped: 'no_prefs', event, copyId }, 200);
    if (!prefs.optedIn) return json({ skipped: 'unsubscribed', event, copyId }, 200);
  }

  const recipientName = name || (params.name as string) || undefined
  const personal: Personal = {
    ...(params as Personal),
    name: recipientName,
    appUrl: APP_URL,
    // Η ΚΑΤΑΣΤΑΣΗ ΤΟΥ ΤΑΜΕΙΟΥ ΑΠΟ ΤΟ ΠΕΡΙΒΑΛΛΟΝ, ΟΧΙ ΑΠΟ ΤΟΝ ΚΑΛΟΥΝΤΑ: το
    // trial_ending προτείνει πακέτο μόνο όταν αγοράζεται (emailCopy/upsell.ts).
    billingLive: BILLING_LIVE,
    // Ο σύνδεσμος απεγγραφής δεν εξαρτάται από το τι θυμήθηκε να στείλει ο
    // καλών: στο εμπορικό μπαίνει πάντα, από τη βάση.
    unsubUrl: prefs?.unsubUrl ?? (params.unsubUrl == null ? undefined : String(params.unsubUrl)),
    // Φύλο από το όνομα, αν δεν δόθηκε ρητά — για σωστή προσφώνηση.
    gender: (params.gender as Personal['gender']) || guessGender(recipientName),
    tenantGender: (params.tenantGender as Personal['tenantGender']) || guessGender(params.tenantName as string),
  }

  // Προτεραιότητα στο επιμελημένο catalog (copyId), μετά τα ενοποιημένα (DIGESTS),
  // αλλιώς τα lifecycle templates (event).
  // Η ΓΛΩΣΣΑ ΤΟΥ ΠΑΡΑΛΗΠΤΗ: ο λογαριασμός με αυτή τη διεύθυνση. Η πρόσκληση
  // λογιστή πηγαίνει σε κάποιον που ίσως δεν έχει λογαριασμό· τότε ακολουθεί
  // τη γλώσσα του λογαριασμού που την έστειλε. Αλλιώς, ελληνικά.
  const lang = (await msgLangByEmail(SUPABASE_URL, SERVICE_KEY, email))
    ?? (copyId === 'accountant_invite' && typeof params.accountantEmail === 'string' ? await msgLangByEmail(SUPABASE_URL, SERVICE_KEY, params.accountantEmail) : null)
    ?? 'el'
  if (lang === 'en') personal.digestItems = digestItemsEn(personal.digestItems)
  const byCopyId = lang === 'en' ? { ...CATALOG_EN, ...DIGESTS_EN } : { ...CATALOG, ...DIGESTS }
  const fromCatalog = !!(copyId && byCopyId[copyId])
  const tpl = fromCatalog ? byCopyId[copyId](personal) : render(event, personal, params, lang)
  // Ο ΚΑΤΑΛΟΓΟΣ ΜΠΟΡΕΙ ΝΑ ΑΡΝΗΘΕΙ. Μια προσφορά χωρίς ποσοστό και κωδικό δεν
  // έχει τίποτα να προσφέρει και δεν στέλνεται· δεν είναι σφάλμα.
  if (!tpl && fromCatalog) return json({ skipped: 'no_offer', event, copyId }, 200)
  // Αναβάθμιση χωρίς αναγνωρίσιμο πακέτο: καλύτερα κανένα email από «πακέτο undefined».
  if (!tpl && event === 'plan_upgraded') return json({ skipped: 'no_package', event }, 200)
  if (!tpl) return json({ error: 'unknown_email', event, copyId }, 400)

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      // Idempotency-Key: ο Resend το κρατά 24 ώρες. Δεύτερη κλήση με το ίδιο
      // κλειδί επιστρέφει την πρώτη απάντηση χωρίς νέα αποστολή· με άλλο σώμα,
      // 409 invalid_idempotent_request, όσο τρέχει η πρώτη, 409
      // concurrent_idempotent_requests. Η reconcile χειρίζεται το καθένα.
      headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', ...(outboxId ? { 'Idempotency-Key': outboxIdempotencyKey(PROJECT_REF, outboxId, outboxGen) } : {}) },
      // Στο εμπορικό μπαίνουν και οι κεφαλίδες απεγγραφής ενός πατήματος (RFC 8058).
      body: JSON.stringify({ from: FROM_EMAIL, reply_to: REPLY_TO, to: email, subject: tpl.subject, html: tpl.html, headers: commercial || weekly ? listUnsubscribeHeaders(prefs?.unsubUrl) : undefined }),
    })
    if (res.status === 409) { const detail = await res.text().catch(() => ''); return json({ error: 'idempotency_conflict', resendCode: resendErrorName(detail), detail: detail.slice(0, 300) }, 409) }
    // Ο Resend απάντησε με λάθος: σίγουρα δεν έφυγε. Η επόμενη προσπάθεια
    // παίρνει νέα γενιά κλειδιού, ώστε να μην ξαναπαιχτεί η ίδια απάντηση.
    if (!res.ok) { const detail = await res.text().catch(() => ''); return json({ error: 'send_failed', definite: true, resendStatus: res.status, detail: detail.slice(0, 300) }, 502) }
    return json({ sent: true, event })
  } catch (err) {
    // Αβέβαιο: το αίτημα ίσως έφτασε. ΟΧΙ `definite`, η επανάληψη κρατά το κλειδί.
    return json({ error: 'send_error', detail: String(err).slice(0, 300) }, 500)
  }
})
