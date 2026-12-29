// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΙΝΗ ΔΙΑΔΡΟΜΗ: ΠΟΙΟΣ ΠΡΕΠΕΙ ΝΑ ΞΕΡΕΙ ΚΑΤΙ ΣΗΜΕΡΑ ΚΑΙ ΤΟ ΜΑΘΑΙΝΕΙ
// ─────────────────────────────────────────────────────────────────────────
// Καλείται ΜΙΑ φορά την ημέρα από το χρονοδιάγραμμα της βάσης, με το ίδιο
// κοινό μυστικό που χρησιμοποιούν ήδη οι υπόλοιπες εργασίες. Κανένας άνθρωπος
// δεν είναι μπροστά, άρα καμία συνεδρία δεν υπάρχει να ελεγχθεί.
//
// ── ΤΕΣΣΕΡΙΣ ΑΠΟΦΑΣΕΙΣ ───────────────────────────────────────────────────
//
// ΣΙΩΠΗ ΟΤΑΝ ΔΕΝ ΥΠΑΡΧΕΙ ΛΟΓΟΣ. Η `dailyPush` επιστρέφει `null` όταν δεν λήγει
// τίποτα και τότε η συσκευή δεν χτυπά. Μια «καλημέρα, όλα καλά» κάθε πρωί
// είναι ο πιο σίγουρος τρόπος να κλείσει ο χρήστης τις ειδοποιήσεις πριν έρθει
// εκείνη που μετράει.
//
// ΚΑΘΕ ΧΡΗΣΤΗΣ ΔΙΑΒΑΖΕΤΑΙ ΜΙΑ ΦΟΡΑ, ΟΧΙ ΜΙΑ ΑΝΑ ΣΥΣΚΕΥΗ. Κινητό, tablet και
// υπολογιστής του ίδιου ανθρώπου δίνουν τρεις γραμμές και ΕΝΑ μήνυμα.
//
// Η ΝΕΚΡΗ ΣΥΝΔΡΟΜΗ ΦΕΥΓΕΙ, Η ΑΠΟΤΥΧΗΜΕΝΗ ΜΕΝΕΙ. 404 και 410 σημαίνουν «αυτή η
// διεύθυνση δεν υπάρχει πια»· οτιδήποτε άλλο σημαίνει «όχι τώρα».
//
// ΜΙΑ ΑΠΟΤΥΧΙΑ ΕΝΟΣ ΔΕΝ ΣΤΑΜΑΤΑ ΤΟΥΣ ΥΠΟΛΟΙΠΟΥΣ. Η εργασία τρέχει μέχρι το
// τέλος και απαντά με τον απολογισμό της· τα σφάλματα ζουν στα αρχεία
// καταγραφής, όχι σε μια πρόωρη έξοδο.
//
// ── ΠΡΩΤΑ ΟΙ ΠΡΟΘΕΣΜΙΕΣ, ΜΕΤΑ ΟΙ ΕΙΔΟΠΟΙΗΣΕΙΣ (20.10.2026) ────────────────
// Οι φορολογικές προθεσμίες (ΕΝΦΙΑ, Ε1/Ε2, Ε9, μηνιαίες της βραχυχρόνιας)
// γράφονταν στο ημερολόγιο μόνο με κουμπί. Τώρα αυτή η πρωινή εργασία περνά
// πρώτα κάθε ιδιοκτήτη από τον ΙΔΙΟ συγχρονισμό της καρτέλας
// (lib/calendar/taxSync.ts) και μετά στέλνει: το push των 05:00 και το email
// των 06:00 βρίσκουν έτσι γραμμένες τις προθεσμίες της ημέρας. Ο,τι άλλαξε ο
// χρήστης μένει όπως το άφησε. Τρέχει ΚΑΙ χωρίς κλειδιά VAPID: το email και η
// συνδρομή του κινητού δεν εξαρτώνται από το push.
//
// ΓΙΑΤΙ ΕΔΩ ΚΑΙ ΟΧΙ ΣΕ ΔΙΚΗ ΤΟΥ ΔΙΑΔΡΟΜΗ. Κάθε διαδρομή είναι ξεχωριστή
// συνάρτηση που ανεβαίνει με ολόκληρο το ίχνος της σε κάθε ανάπτυξη
// (scripts/server-weight.mjs). Η σειρά «γράψε, μετά ειδοποίησε» χωρά σε μία.
// ═══════════════════════════════════════════════════════════════════════════

import { NextResponse } from 'next/server';
import { createServiceClient, serviceClientError, SERVICE_CLIENT_LOG } from '@/lib/supabase/service';
import { cronSecretOk, CRON_SECRET_ENV } from '@/lib/api/cronSecret';
import * as devices from '@/lib/data/pushSubscriptions';
import * as properties from '@/lib/data/properties';
import { reminderOccurrences, isIncomeInstalmentSource, type Recurrable } from '@/lib/calendar/recurrence';
import { onceOnDay, payableReminder } from '@/lib/calendar/onceOnDay';
import * as calendar from '@/lib/data/calendar';
import { isClosedStatus } from '@/lib/facts/deadlines';
import * as checklist from '@/lib/data/checklist';
import * as bills from '@/lib/data/bills';
import * as rent from '@/lib/data/rent';
import {
  deadlineItems, type DeadlineProperty, type DeadlineEvent, type DeadlineTask,
  type DeadlineBill, type DeadlineRent,
} from '@/lib/calendar/deadlines';
import { dailyPush, alreadySentToday, eventIdOfUid, HORIZON_DAYS } from '@/lib/push/message';
import { mintPayToken } from '@/lib/reminders/payMint';
import { sendPush, vapidKeys } from '@/lib/push/send';
import { endpointHost } from '@/lib/push/subscription';
import { athensToday, athensDatePlus } from '@/lib/core/time';
import { reportRoute, codeOf } from '@/lib/observability/route';
import { syncAllTaxDeadlines } from '@/lib/calendar/taxSync';
import { reportUsage, usageDeps } from '@/lib/billing/usageReport';
import { msgLocale } from '@/lib/i18n/locale';
import { runWeeklyDigest } from '@/lib/digest/weeklyRun';
import { weeklyDeps } from '@/lib/digest/weeklyLoad';
import { SITE } from '@/lib/core/site';
import { aisConfigError } from '@/lib/banking/provider';
import { autoSettle, WAIT } from '@/lib/banking/auto';
import { SYNC_EVERY_MS } from '@/lib/banking/rentSync';
import { waitsForConfirm, type Declaration } from '@/lib/rent/declaredQuiet';
import { activeUsers } from '@/lib/data/bankConnections';

/**
 * Πόσο πίσω κοιτά η ειδοποίηση.
 *
 * Το εκπρόθεσμο δεν παύει να είναι εκπρόθεσμο την επόμενη μέρα, αλλά μετά από
 * έναν μήνα δεν είναι υπενθύμιση: είναι ιστορία και η ίδια ειδοποίηση κάθε
 * πρωί για πάντα εκπαιδεύει τον χρήστη να την αγνοεί.
 */
const DAYS_BACK = 30;

/** Μετά από τόσες συνεχόμενες αποτυχίες, η γραμμή δεν αξίζει άλλη προσπάθεια. */
const MAX_FAILURES = 5;

const log = (...parts: unknown[]) => console.info('[push]', ...parts);

export async function POST(request: Request) {
  if (!cronSecretOk(request.headers, process.env[CRON_SECRET_ENV])) {
    // ΔΕΝ ΛΕΕΙ ΑΝ ΕΦΤΑΙΓΕ ΤΟ ΜΥΣΤΙΚΟ Η Η ΑΠΟΥΣΙΑ ΤΟΥ. Η διαφορά θα έλεγε σε
    // άγνωστο αν η εγκατάσταση είναι ρυθμισμένη.
    log('κλήση χωρίς το μυστικό του χρονοδιαγράμματος');
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const missing = serviceClientError(process.env);
  if (missing) {
    log(SERVICE_CLIENT_LOG, missing);
    void reportRoute('api/push', 'service client missing', { status: 503 });
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }
  const db = createServiceClient();

  // ── ΟΙ ΠΡΟΘΕΣΜΙΕΣ ΤΗΣ ΗΜΕΡΑΣ, ΓΡΑΜΜΕΝΕΣ ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΕΙΔΟΠΟΙΗΣΗ ─────────
  const sweep = await syncAllTaxDeadlines(db, athensToday());
  const deadlines = { owners: sweep.owners, inserted: sweep.inserted, updated: sweep.updated, removed: sweep.removed, failed: sweep.failed };
  if (sweep.readError) {
    log('οι προθεσμίες δεν γράφτηκαν, τα ακίνητα δεν διαβάστηκαν:', sweep.readError.message);
    void reportRoute('api/push', 'deadlines: properties not read', { status: 502, code: codeOf(sweep.readError) });
  } else {
    log(`προθεσμίες: ${sweep.owners} ιδιοκτήτες · ${sweep.inserted} νέες · ${sweep.updated} ενημερώθηκαν · ${sweep.removed} έφυγαν · ${sweep.failed} απέτυχαν`);
    if (sweep.failed) void reportRoute('api/push', 'deadlines: some owners not synced', { status: 207 });
  }

  // ── Η ΕΒΔΟΜΑΔΙΑΙΑ ΣΥΝΟΨΗ ΜΕ EMAIL, ΤΗ ΔΕΥΤΕΡΑ (30.11.2026) ────────────────
  // Μετά τις προθεσμίες, ώστε να τις βρει γραμμένες· πριν από τα κλειδιά VAPID,
  // γιατί δεν εξαρτάται από το push. Μόνο όσοι την άναψαν, μόνο όταν κάτι
  // εκκρεμεί. Δεν στέλνει: τη βάζει στην ουρά email (lib/digest/weeklyRun.ts).
  const weekly = await runWeeklyDigest(new Date(), weeklyDeps(db, SITE));
  if (weekly.day) {
    log(`εβδομαδιαία σύνοψη: ${weekly.users} την έχουν ανοιχτή · ${weekly.enqueued} στην ουρά · ${weekly.quiet} χωρίς εκκρεμότητα · ${weekly.failed} απέτυχαν`);
    if (weekly.error) void reportRoute('api/push', 'weekly digest: users not read', { status: 502 });
    else if (weekly.failed) void reportRoute('api/push', 'weekly digest: some users not queued', { status: 207 });
  }

  // ── ΤΟ ΠΛΗΘΟΣ ΑΚΙΝΗΤΩΝ ΣΤΟΝ ΜΕΤΡΗΤΗ ΤΟΥ ΕΜΠΟΡΟΥ (17/12/2026) ──────────────
  // Το δίχτυ ασφαλείας της χρέωσης ανά ακίνητο (lib/billing/usageReport.ts):
  // κάθε συνδρομητής, μία φορά την ημέρα. Πιάνει ό,τι χάθηκε στη στιγμή της
  // αλλαγής και δίνει σε κάθε νέα περίοδο την πρώτη της μέτρηση. Εδώ και όχι σε
  // δική του διαδρομή για τον λόγο της κεφαλίδας· πριν από τα κλειδιά VAPID,
  // γιατί δεν εξαρτάται από το push. Με κλειστό διακόπτη (`CREEM_USAGE_LIVE`)
  // δεν διαβάζει και δεν στέλνει τίποτα. Δεν πετά ποτέ.
  const usage = await reportUsage(usageDeps(db));
  if (!usage.skipped) {
    log(`μετρητής ακινήτων: ${usage.sent} στάλθηκαν · ${usage.failed} απέτυχαν${usage.codes.length ? ` · ${usage.codes.join(',')}` : ''}`);
    if (usage.failed || usage.codes.length) void reportRoute('api/push', 'usage: properties not reported', { status: usage.failed ? 502 : 207, code: usage.codes.join(',').slice(0, 60) || null });
  }

  // ── ΤΑ ΕΝΟΙΚΙΑ ΠΟΥ ΕΙΔΕ Η ΤΡΑΠΕΖΑ (29/12/2026) ────────────────────────────
  // Πριν από τις ειδοποιήσεις: δόση που μπήκε χθες το βράδυ δεν επιτρέπεται να
  // χτυπήσει σήμερα ως ληξιπρόθεσμη. Χωρίς ρυθμισμένο πάροχο δεν ρωτά ούτε τη βάση.
  const bank = { users: 0, settled: 0, failed: 0 };
  if (aisConfigError(process.env) === '') {
    const connected = await activeUsers(db);
    if (connected.error) void reportRoute('api/push', 'rent sync: connections not read', { status: 502, code: connected.error });
    // Οι ειδοποιήσεις δεν περιμένουν αργές τράπεζες: όσοι δεν χώρεσαν είναι πρώτοι αύριο.
    const stop = Date.now() + WAIT.morningAll;
    for (const id of connected.ids) {
      if (Date.now() >= stop) { log(`τράπεζα: ${connected.ids.length - bank.users} μένουν για την επόμενη φορά`); break; }
      const r = await autoSettle(db, id, SYNC_EVERY_MS, process.env, WAIT.morning);
      bank.users++; bank.settled += r.settled.length; if (r.error) bank.failed++;
    }
    log(`τράπεζα: ${bank.users} συνδεδεμένοι · ${bank.settled} δόσεις πληρώθηκαν · ${bank.failed} χωρίς απάντηση`);
    if (bank.failed) void reportRoute('api/push', 'rent sync: some banks not read', { status: 207 });
  }

  const keys = vapidKeys(process.env);
  if ('missing' in keys) {
    log(`λείπει το ${keys.missing}`);
    return NextResponse.json({ error: 'not_configured', deadlines, weekly, usage }, { status: 503 });
  }

  const { rows, error } = await devices.all(db);
  if (error) {
    log('οι συνδρομές δεν διαβάστηκαν:', error.message);
    void reportRoute('api/push', 'subscriptions not read', { status: 502, code: codeOf(error) });
    return NextResponse.json({ error: 'read_failed', deadlines, weekly, usage }, { status: 502 });
  }

  const today = athensToday();
  const from = athensDatePlus(-DAYS_BACK);
  const to = athensDatePlus(HORIZON_DAYS);

  // Μία ανάγνωση ανά ΑΝΘΡΩΠΟ, όσες συσκευές κι αν έχει.
  const byUser = new Map<string, devices.SendRow[]>();
  for (const row of rows) {
    const list = byUser.get(row.user_id);
    if (list) list.push(row); else byUser.set(row.user_id, [row]);
  }

  let sent = 0, quiet = 0, dropped = 0, failed = 0, skipped = 0;

  for (const [userId, subs] of byUser) {
    const due = subs.filter(s => !alreadySentToday(s.last_sent_at, today, athensToday));
    skipped += subs.length - due.length;
    if (!due.length) continue;

    // Η ΓΛΩΣΣΑ ΤΟΥ ΜΗΝΥΜΑΤΟΣ: η «Γλώσσα μηνυμάτων και email» του Λογαριασμού
    // (lib/i18n/locale.ts, msgLocale). Αποτυχία ανάγνωσης δίνει ελληνικά: μια
    // ειδοποίηση που έφυγε στα ελληνικά είναι λιγότερο κακό από μία που δεν έφυγε.
    const lang = await db.auth.admin.getUserById(userId)
      .then(r => (r.error ? 'el' as const : msgLocale(r.data.user?.user_metadata)), () => 'el' as const);

    const [props, eventRead, tasks, unpaidBills, dues] = await Promise.all([
      properties.list<DeadlineProperty>(db, userId, { columns: 'id,name' }),
      // ΚΑΙ ΟΙ ΣΕΙΡΕΣ ΠΟΥ ΞΕΚΙΝΗΣΑΝ ΠΡΙΝ ΑΠΟ ΤΟ ΕΥΡΟΣ (10/11/2026). Ως τότε η
      // ειδοποίηση έβλεπε μόνο αποθηκευμένες γραμμές, οπότε μια μηνιαία σειρά
      // ειδοποιούσε μόνο την πρώτη της ημερομηνία.
      calendar.ofUserWithSeries<DeadlineEvent & Recurrable>(db, userId, from, to,
        'id,property_id,title,event_date,amount,notes,status,source,recurring,recurring_interval,recurrence_until,recurrence_count,recurrence_exdates'),
      checklist.openOfUser<DeadlineTask>(db, userId, 'id,property_id,description,due_date,note,calendar_event_id'),
      bills.ofUser<DeadlineBill>(db, userId, 'id,property_id,name,type,amount,due_date,paid',
        { unpaid: true, dueFrom: from, dueTo: to }),
      // Οσες δήλωσε ο ενοικιαστής σωπαίνουν λίγες ημέρες: ο ιδιοκτήτης ειδοποιήθηκε
      // τη στιγμή της δήλωσης (lib/push/declared.ts) και τις έχει πρώτες στο «Σήμερα».
      rent.ofUser<DeadlineRent & Declaration>(db, userId, 'id,property_id,amount,due_date,paid,period_year,period_month,tenant_declared,tenant_declared_at',
        { unpaid: true, dueFrom: from, dueTo: to }).then(rs => rs.filter(r => !waitsForConfirm(r, Date.now()))),
    ]);

    // Οι εμφανίσεις της σειράς με τους κανόνες του ημερολογίου· ληξιπρόθεσμο
    // μόνο το μεμονωμένο γεγονός, όπως στο email (lib/calendar/recurrence.ts).
    const occ = reminderOccurrences(eventRead.rows, today, to);
    // Οι ειδοποιήσεις μιας ημέρας (λήξη ΠΕΑ, lib/calendar/onceOnDay.ts) μόνο τη
    // δική τους ημέρα: ούτε ως επερχόμενες ούτε ως ληξιπρόθεσμες. Οι δόσεις του
    // φόρου εισοδήματος έχουν τις δικές τους υπενθυμίσεις στο email (τριών
    // ημερών, ή την ίδια μέρα αν εκείνη δεν έφυγε)· η ειδοποίηση τηλεφώνου δεν
    // τις ξαναλέει (lib/calendar/recurrence.ts).
    const events: DeadlineEvent[] = [...occ.overdue.filter(e => e.event_date >= from), ...occ.upcoming]
      .filter(e => !onceOnDay(e) || e.event_date === today)
      .filter(e => !isIncomeInstalmentSource(e.source));
    // Εκκρεμότητα δεμένη με γεγονός που έκλεισε («Πλήρωσα», Ημερολόγιο) δεν χτυπά:
    // τα κλειστά δεν φτάνουν ως τη `deadlineItems`, οπότε κρίνονται εδώ.
    const closedIds = new Set(eventRead.rows.filter(e => isClosedStatus(e.status)).map(e => e.id));
    const openTasks = tasks.filter(t => !t.calendar_event_id || !closedIds.has(t.calendar_event_id));
    const msg = dailyPush(
      deadlineItems({ properties: props, events, tasks: openTasks, bills: unpaidBills, rent: dues, from, to, lang }),
      today,
      lang,
    );
    if (!msg) { quiet += due.length; continue; }
    // «ΠΛΗΡΩΣΑ» ΣΤΗΝ ΕΙΔΟΠΟΙΗΣΗ: μόνο όταν λέει ΕΝΑ γεγονός ημερολογίου. Ενα
    // διακριτικό για όλες τις συσκευές του χρήστη· όποια πατηθεί πρώτη το εξαργυρώνει.
    const eventId = eventIdOfUid(msg.uid);
    const payable = !!eventId && events.some(e => e.id === eventId && payableReminder(e));
    const pay = payable && eventId ? await mintPayToken(db, userId, eventId, 'push', new Date()) : null;
    const out = { title: msg.title, body: msg.body, url: msg.url, ...(pay ? { pay } : {}), ...(msg.lang ? { lang: msg.lang } : {}) };

    for (const sub of due) {
      const outcome = await sendPush(sub, out, keys);
      if (outcome.sent) { sent++; await devices.markSent(db, sub.id); continue; }
      // ΤΟ ΑΡΧΕΙΟ ΚΑΤΑΓΡΑΦΗΣ ΔΕΝ ΠΑΙΡΝΕΙ ΠΟΤΕ ΟΛΟΚΛΗΡΗ ΤΗ ΔΙΕΥΘΥΝΣΗ: όποιος τη
      // διαβάσει μπορεί να στέλνει ο ίδιος σε εκείνο το τηλέφωνο.
      log(`${endpointHost(sub.endpoint)}: ${outcome.status || 'χωρίς κωδικό'} ${outcome.reason}`);
      if (outcome.gone || sub.failures + 1 >= MAX_FAILURES) {
        dropped++; await devices.drop(db, sub.id);
      } else {
        failed++; await devices.markFailure(db, sub.id, sub.failures);
      }
    }
  }

  log(`${byUser.size} χρήστες · ${sent} στάλθηκαν · ${quiet} χωρίς λόγο · ${dropped} σβήστηκαν · ${failed} απέτυχαν · ${skipped} είχαν ήδη πάρει`);
  return NextResponse.json({ users: byUser.size, sent, quiet, dropped, failed, skipped, deadlines, weekly, usage });
}
