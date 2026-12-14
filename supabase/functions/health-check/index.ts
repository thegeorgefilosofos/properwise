// ═══════════════════════════════════════════════════════════════════════════
// health-check — ο έλεγχος υγείας φεύγει από τους runners
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΜΕΤΡΗΘΗΚΕ (04/09/2026). Το workflow `health` έτρεχε ωριαία και έκαιγε 730
// από τα 840 προγραμματισμένα λεπτά Actions του μήνα — το 87% όλου του
// προγράμματος, το 37% ολόκληρου του δωρεάν ορίου των 2.000. Ταυτόχρονα το CI
// μετρήθηκε στα 64 λεπτά ανά εκτέλεση (όχι 45, όπως νόμιζε ο φύλακας), δηλαδή
// 16 εκτελέσεις τον μήνα: ΗΔΗ κάτω από το δάπεδο των 20, πριν προστεθεί
// οτιδήποτε. Ο έλεγχος που φυλάει την παραγωγή έτρωγε τον αγωγό που τη χτίζει.
//
// ΤΟ ΙΔΙΟ ΤΟ health.yml ΕΓΡΑΦΕ ΤΗ ΛΥΣΗ ΑΠΟ ΤΟΝ ΑΥΓΟΥΣΤΟ: «όταν χρειαστεί
// λεπτότερη ανάλυση, ο σωστός δρόμος ΔΕΝ είναι να ξανανέβει η συχνότητα εδώ,
// αλλά να φύγει ο έλεγχος από τους runners· pg_cron και pg_net υπάρχουν στο
// δωρεάν επίπεδο της Supabase». Αυτό κάνει αυτή η συνάρτηση.
//
// ΚΑΙ ΓΙΝΕΤΑΙ ΚΑΛΥΤΕΡΟΣ, ΟΧΙ ΦΤΗΝΟΤΕΡΟΣ. Το παράθυρο άγνοιας πέφτει από μία
// ώρα σε ένα τέταρτο — τέσσερις φορές πυκνότερα, με κόστος μηδέν. Και για
// πρώτη φορά υπάρχει ΙΣΤΟΡΙΚΟ: ο πίνακας `health_checks` κρατά κάθε πέρασμα,
// οπότε το «πόσο συχνά πέφτει» και το «πόσο κράτησε» γίνονται ερωτήσεις με
// απάντηση. Το GitHub Actions δεν έδινε ποτέ τίποτα από τα δύο.
//
// ΤΙ ΕΜΕΙΝΕ ΣΤΟ GITHUB. Ο έλεγχος ΜΕΤΑ ΑΠΟ DEPLOY στο main — η στιγμή με τη
// μεγαλύτερη αξία, όπως γράφει το ίδιο το workflow, γιατί εκεί γεννιούνται οι
// διακοπές. Είναι γεγονός, όχι πρόγραμμα: κοστίζει όσα τα pushes στο main.
// Ο ΣΥΝΕΧΗΣ έλεγχος είναι εδώ.
//
// Deploy: supabase functions deploy health-check
// ═══════════════════════════════════════════════════════════════════════════
import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { authorizeCron, cronDenial } from '../_shared/auth.ts'
import { runHealth, diagnose } from '../_shared/probe.mjs'
import { FEEDS, feedEntry, previousFeeds, feedAlert } from '../_shared/feedAlert.mjs'
import { senderFrom } from '../_shared/sender.mjs'
import { outboxVerdict, supportVerdict } from '../_shared/outboxHealth.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const CRON_SECRET = Deno.env.get('LIFECYCLE_CRON_SECRET') || ''
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') || ''
// ΤΟ ΟΝΟΜΑ ΤΗΣ ΜΕΤΑΒΛΗΤΗΣ ΕΙΝΑΙ ΑΥΤΟ ΠΟΥ ΧΡΗΣΙΜΟΠΟΙΟΥΝ ΟΙ ΑΛΛΕΣ ΕΝΝΙΑ. Ειχα
// γράψει `FROM_EMAIL` και θα ήταν πάντα κενό: καμία άλλη function δεν το λέει
// έτσι, άρα δεν υπάρχει στα secrets. Η ειδοποίηση διακοπής δεν θα έφευγε ποτέ
// και το μόνο σημάδι θα ήταν ένα «δεν έχει ρυθμιστεί παραλήπτης» που κανείς
// δεν διαβάζει. Ενα monitor που δεν ειδοποιεί είναι χειρότερο από κανένα.
const FROM_EMAIL = senderFrom(Deno.env.get('RESEND_FROM'))
const ALERT_EMAIL = Deno.env.get('HEALTH_ALERT_EMAIL') || ''
// Οι τροφοδοσίες ειδοποιούν και χωρίς ρυθμισμένο παραλήπτη: η υποστήριξη είναι
// το γραμματοκιβώτιο που διαβάζεται. Ο αποστολέας είναι ο ίδιος με τις εννιά
// αδελφές συναρτήσεις. Μια τροφοδοσία που σπάει σιωπηλά είναι ο λόγος που
// υπάρχει αυτό το μήνυμα (feedAlert.mjs).
const FEED_FROM = FROM_EMAIL
const FEED_TO = ALERT_EMAIL || 'support@properwise.gr'

const supabase = createClient(SUPABASE_URL, SERVICE_KEY)
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } })

type Verdict = { ok: boolean; status: number | string; ms: number; why: string; tries?: number }
type Outcome = { route: { path: string }; res: Verdict }

/**
 * Η ΔΙΕΥΘΥΝΣΗ ΔΕΝ ΜΑΝΤΕΥΕΤΑΙ ΠΟΤΕ.
 *
 * Ενας έλεγχος που χτυπά σιωπηλά λάθος site είναι χειρότερος από κανέναν: δίνει
 * ψεύτικη ησυχία όταν όλα καλά, ψεύτικο συναγερμό όταν όχι — και ο δεύτερος
 * μαθαίνει τον άνθρωπο να αγνοεί την ειδοποίηση. Συνέβη ήδη μια φορά.
 */
const baseUrl = () => (Deno.env.get('HEALTH_BASE_URL') || '').trim().replace(/\/+$/, '')

/**
 * ΕΝΑ ΜΗΝΥΜΑ ΑΝΑ ΜΕΤΑΒΑΣΗ, ΟΧΙ ΑΝΑ ΠΕΡΑΣΜΑ.
 *
 * Με έλεγχο κάθε τέταρτο, μια διακοπή δώδεκα ωρών θα έστελνε 48 μηνύματα. Ο
 * παραλήπτης θα σταματούσε να τα διαβάζει την πρώτη ώρα — δηλαδή η πυκνότητα
 * που κερδίσαμε θα κατέστρεφε την ειδοποίηση. Στέλνουμε μόνο όταν ΑΛΛΑΖΕΙ η
 * κατάσταση: όρθιο → πεσμένο και πεσμένο → όρθιο.
 */
async function alertOnTransition(wasOk: boolean | null, isOk: boolean, results: Outcome[], kind: string) {
  if (wasOk === isOk) return 'χωρίς μεταβολή'
  if (wasOk === null && isOk) return 'πρώτη μέτρηση, υγιής'
  if (!RESEND_API_KEY || !FROM_EMAIL || !ALERT_EMAIL) return 'δεν έχει ρυθμιστεί παραλήπτης'

  const failed = results.filter(r => !r.res.ok)
  const subject = isOk
    ? 'PROPERWISE · η παραγωγή απαντά ξανά'
    : `PROPERWISE · η παραγωγή ΔΕΝ απαντά (${failed.length} από ${results.length})`
  const lines = isOk
    ? ['Οι δημόσιες σελίδες απαντούν ξανά σωστά.']
    : [
        'Ο αυτόματος έλεγχος υγείας βρήκε ότι δημόσιες σελίδες δεν απαντούν σωστά.',
        '',
        ...failed.map(f => `${f.route.path}: ${f.res.why}`),
        '',
        kind === 'wrong-address'
          ? 'ΟΛΕΣ οι διαδρομές γύρισαν 404: πιθανότερη αιτία είναι λάθος HEALTH_BASE_URL, όχι βλάβη.'
          : kind === 'no-network'
            ? 'Καμία διαδρομή δεν απάντησε: σφάλμα δικτύου ή DNS, ή ολική διακοπή.'
            : 'Πρώτος ύποπτος το σύνορο server/πελάτη· δες τα Runtime Logs του Vercel.',
      ]

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM_EMAIL, to: ALERT_EMAIL, subject,
        html: `<pre style="font:14px ui-monospace,monospace">${lines.join('\n')}</pre>`,
      }),
    })
    return res.ok ? 'στάλθηκε' : `απέτυχε ${res.status}`
  } catch (err) {
    return `απέτυχε: ${String(err)}`
  }
}

async function sendFeedAlert(alert: { subject: string; lines: string[] } | null) {
  if (!alert) return 'χωρίς μεταβολή'
  if (!RESEND_API_KEY) return 'λείπει το RESEND_API_KEY'
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FEED_FROM, to: FEED_TO, subject: alert.subject, text: alert.lines.join('\n') }),
      signal: AbortSignal.timeout(10_000),
    })
    return res.ok ? 'στάλθηκε' : `απέτυχε ${res.status}`
  } catch (err) {
    return `απέτυχε: ${String(err)}`
  }
}

Deno.serve(async (req) => {
  const auth = await authorizeCron(req, {
    serviceKey: SERVICE_KEY, envSecret: CRON_SECRET, supabase,
    dbSecretName: ['lifecycle_cron', 'email_cron'],
  })
  if (!auth.ok) return json(...cronDenial(auth))

  const base = baseUrl()
  // ═══ ΤΟ 200 ΗΤΑΝ ΤΟ ΙΔΙΟ ΤΟ ΕΛΑΤΤΩΜΑ ══════════════════════════════════════
  // ΤΙ ΜΕΤΡΗΘΗΚΕ ΣΤΗΝ ΠΑΡΑΓΩΓΗ (07/09/2026, με ερωτήματα στη βάση):
  //
  //   public.health_checks                              0 γραμμές, ποτέ καμία
  //   public.health_status()                            ok = false
  //   cron.job_run_details, jobid 53 «health-every-15»   59 succeeded, 0 failed
  //   net._http_response, 24 γραμμές ως 16:45 UTC        200 {"skipped":"λείπει…"}
  //
  // Το HEALTH_BASE_URL δεν μπήκε ποτέ στα secrets της συνάρτησης: υπάρχει μόνο
  // ως secret του GitHub, για το health.yml. Καθε μία από τις 59 κλήσεις
  // σταμάτησε εδώ. Το «ΠΑΡΑΛΕΙΠΕΤΑΙ ΘΟΡΥΒΩΔΩΣ» ήταν λάθος περιγραφή: ένα 200 με
  // σώμα που δεν το διαβάζει άνθρωπος δεν είναι θόρυβος, είναι σιωπή.
  //
  // ΤΟ ΣΧΗΜΑ ΕΙΝΑΙ ΑΥΤΟ ΤΩΝ ΑΔΕΛΦΩΝ. Εξι συναρτήσεις άκρου αρνούνται σε μυστικό
  // που λείπει με `json({ error: … }, 500)`: send-client-email · send-newsletter
  // · send-market-digest · send-lifecycle-email · send-monthly-statements ·
  // send-test-notification. Ηταν η μόνη που απαντούσε 2xx.
  //
  // ΚΑΙ ΤΙ ΔΕΝ ΚΑΝΕΙ ΤΟ 500, ΓΡΑΜΜΕΝΟ ΩΣΤΕ ΝΑ ΜΗΝ ΞΑΝΑΠΙΣΤΕΥΤΕΙ: ΔΕΝ κοκκινίζει
  // το pg_cron. Η εργασία τρέχει `select net.http_post(...)`, που είναι
  // ασύγχρονο: γυρίζει αναγνωριστικό μόλις μπει το αίτημα στην ουρά, οπότε το
  // `cron.job_run_details` κρίνει την ΟΥΡΑ, όχι την απάντηση. Μετρημένο: και οι
  // 54 αποτυχίες που έχει καταγράψει ποτέ αυτή η βάση λένε «invalid URL … Bad
  // hostname», δηλαδή σφάλμα ΠΡΙΝ φύγει το αίτημα. Αυτό που κερδίζει το 500
  // είναι ότι η άρνηση γίνεται αναγνώσιμη εκεί που καταγράφεται η απάντηση
  // (`net._http_response`) χωρίς να διαβαστεί σώμα. Το κόκκινο στο pg_cron το
  // δίνει η `watch_health()`.
  //
  // ΚΑΙ ΔΕΝ ΓΡΑΦΕΙ ΓΡΑΜΜΗ: ΤΟ ΠΡΟΗΓΟΥΜΕΝΟ ΣΧΟΛΙΟ ΕΙΧΕ ΔΙΚΙΟ, ΜΕ ΕΝΑΝ ΛΟΓΟ
  // ΠΑΡΑΠΑΝΩ. Η `alertOnTransition` διαβάζει την ΤΕΛΕΥΤΑΙΑ γραμμή. Μια γραμμή
  // ok = false από λάθος ρύθμισης θα έστελνε, τη στιγμή που ο ιδιοκτήτης βάζει
  // το μυστικό, email «η παραγωγή απαντά ξανά» για διακοπή που δεν συνέβη ποτέ.
  // Και το κενό είναι ΗΔΗ ορισμένο ως βλάβη: η `health_status()` απαντά
  // «δεν έχει τρέξει ποτέ έλεγχος υγείας».
  if (!base) return json({ error: 'no_health_base_url', detail: 'Λείπει το HEALTH_BASE_URL στα secrets της function.' }, 500)

  const results = (await runHealth(base)) as Outcome[]
  const { kind, failed } = diagnose(results) as { kind: string; failed: Outcome[] }
  const ok = kind === 'ok'

  // Η ΠΙΟ ΑΚΡΙΒΗ ΣΙΩΠΗ ΤΟΥ ΑΠΟΘΕΤΗΡΙΟΥ ΗΤΑΝ ΕΔΩ. Ο συναγερμός χτυπά στη
  // ΜΕΤΑΒΑΣΗ: «ήταν καλά — τώρα δεν είναι». Το `wasOk === null` σημαίνει «δεν
  // ξέρω πώς ήταν» — τότε καμία μετάβαση δεν αναγνωρίζεται — δηλαδή δεν
  // στέλνεται ειδοποίηση. Χωρίς το `error`, μια αποτυχημένη ανάγνωση έδινε
  // ακριβώς αυτό το `null`: ο μηχανισμός που υπάρχει για να ξυπνήσει άνθρωπο
  // όταν πέσει η υπηρεσία, έμενε σιωπηλός επειδή έπεσε και η βάση του.
  const { data: prev, error: prevErr } = await supabase
    .from('health_checks').select('ok, details').order('ran_at', { ascending: false }).limit(1)
  if (prevErr) console.error('[health-check] προηγούμενη κατάσταση:', prevErr)
  // Με αποτυχία ανάγνωσης δεν προσποιούμαστε ότι ξέρουμε: αν η τωρινή μέτρηση
  // είναι ΚΑΚΗ, τη δηλώνουμε ως μετάβαση από «καλά», ώστε να φύγει ειδοποίηση.
  // Ενας συναγερμός παραπάνω είναι φθηνότερος από έναν που δεν χτύπησε.
  const wasOk = prev && prev.length ? Boolean(prev[0].ok) : prevErr ? true : null

  const alert = await alertOnTransition(wasOk, ok, results, kind)

  // ΟΙ ΤΡΟΦΟΔΟΣΙΕΣ ΚΡΙΝΟΝΤΑΙ ΧΩΡΙΣΤΑ. Δεν αλλάζουν το `ok`, που σημαίνει «οι
  // σελίδες απαντούν» και το διαβάζει η `health_status()`. Γράφονται στο
  // `details` με πρόθεμα `feed:`, για να ξέρει το επόμενο πέρασμα πώς ήταν.
  // Με αποτυχία ανάγνωσης της προηγούμενης γραμμής δεν στέλνουμε: χωρίς
  // μνήμη, κάθε πέρασμα θα ξανάστελνε το ίδιο μήνυμα.
  const feeds = await Promise.all(FEEDS.map(async (f) => {
    const { data, error: e } = await supabase.rpc(f.rpc)
    return feedEntry(f, Array.isArray(data) ? data[0] : data, e)
  }))
  const feedPrev = previousFeeds(prev && prev.length ? prev[0].details : null)
  const feedsAlert = prevErr ? 'χωρίς μνήμη, καμία αποστολή' : await sendFeedAlert(feedAlert(feedPrev, feeds))

  const { error } = await supabase.from('health_checks').insert({
    ok, kind, base,
    routes_count: results.length,
    failed_count: failed.length,
    details: [
      ...results.map(r => ({ path: r.route.path, ok: r.res.ok, status: r.res.status, ms: r.res.ms, why: r.res.why })),
      // ΜΝΗΜΗ ΜΟΝΟ ΓΙΑ ΟΣΑ ΕΙΠΑΜΕ. Αν το μήνυμα δεν έφυγε (28.09.2026: 422 από
      // λάθος αποστολέα), οι τροφοδοσίες δεν γράφονται· το επόμενο πέρασμα δεν
      // ξέρει πώς ήταν και ξαναστέλνει, αντί να σωπάσει για πάντα.
      ...(feedsAlert.startsWith('απέτυχε') || feedsAlert.startsWith('λείπει') ? [] : feeds),
    ],
  })
  if (error) return json({ ok, kind, alert, feeds_alert: feedsAlert, write_error: error.message }, 502)

  // ΤΟ `ok` ΜΕΝΕΙ «ΟΙ ΣΕΛΙΔΕΣ ΑΠΑΝΤΟΥΝ»: το διαβάζει η `health_status()`. Δίπλα
  // του όμως η απάντηση λέει πλέον ρητά αν σπάει τροφοδοσία. Στις 10/11/2026
  // διαβαζόταν `"ok":true,"kind":"ok"` με το `feed:market:σπασμένη` χωμένο σε
  // λίστα, δηλαδή ακριβώς το «όλα καλά» που δεν ίσχυε.
  const feedsOk = feeds.every(f => f.ok)
  // Η ουρά των email, χωριστά όπως οι τροφοδοσίες: failed ή probably_sent
  // πάνω από το κατώφλι του 24ώρου (_shared/outboxHealth.ts).
  const { data: outboxRows, error: outboxErr } = await supabase.rpc('email_outbox_health')
  const email = outboxVerdict(outboxRows, outboxErr)
  if (!email.ok) console.error('[health-check] ουρά email:', email.why)
  // Τα μηνύματα υποστήριξης που δεν έφτασαν στο inbox (lib/support/forwarder.ts).
  const { data: supportRow, error: supportErr } = await supabase.rpc('support_inbox_health')
  // Τα αυτόματα που δεν προωθήθηκαν στο 24ωρο (lib/inbound/automated.ts), για να
  // φαίνεται ένα λάθος θετικό. Μόνο πλήθος, κανένα πεδίο του μηνύματος.
  const { count: skippedCount, error: skippedErr } = await supabase.from('support_inbox')
    .select('id', { count: 'exact', head: true })
    .eq('forward_state', 'skipped')
    .gt('received_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
  if (skippedErr) console.error('[health-check] παραλειπόμενα υποστήριξης:', skippedErr.message)
  const support = supportVerdict(supportRow, supportErr, skippedCount)
  if (!support.ok) console.error('[health-check] υποστήριξη:', support.why)
  return json({ ok, feeds_ok: feedsOk, email_ok: email.ok, email: email.why, email_counts: email.counts,
    support_ok: support.ok, support: support.why, support_stale_pending: support.stalePending, support_skipped_24h: support.skipped24h, kind, checked: results.length, failed: failed.length, alert, feeds: feeds.map(f => `${f.path}:${f.ok ? 'ok' : 'σπασμένη'}`), feeds_alert: feedsAlert })
})
