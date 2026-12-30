// ═══════════════════════════════════════════════════════════════════════════
// Η ΔΙΕΥΘΥΝΣΗ ΠΟΥ ΔΙΑΒΑΖΕΙ ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΤΟΥ ΤΗΛΕΦΩΝΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Καμία συνεδρία δεν φτάνει εδώ και δεν πρέπει: ο πελάτης είναι το Google
// Calendar ή το Ημερολόγιο του iPhone, που ζητά τη διεύθυνση κάθε λίγες ώρες
// χωρίς άνθρωπο μπροστά. Η ταυτότητα είναι το κουπόνι της διαδρομής — το ίδιο
// μοντέλο με την πύλη του μισθωτή και με τον σύνδεσμο του λογιστή.
//
// ── ΤΕΣΣΕΡΙΣ ΑΠΟΦΑΣΕΙΣ ───────────────────────────────────────────────────
//
// ΜΟΝΟ ΑΝΑΓΝΩΣΗ, ΠΟΤΕ ΓΡΑΦΗ. Οτι κι αν σταλεί σε αυτή τη διεύθυνση, τίποτα
// δεν αλλάζει στη βάση. Ενα κουπόνι που διέρρευσε κοστίζει ΑΝΑΓΝΩΣΗ των
// προθεσμιών — και ο ιδιοκτήτης το ακυρώνει μόνος του από τις Ρυθμίσεις.
//
// ΤΟ ΚΟΥΠΟΝΙ ΠΟΥ ΔΕΝ ΥΠΑΡΧΕΙ ΠΑΙΡΝΕΙ 404, ΧΩΡΙΣ ΕΞΗΓΗΣΗ. Μια απάντηση που
// ξεχωρίζει το «λάθος μορφή» από το «δεν βρέθηκε» λέει σε άγνωστο πόσο κοντά
// είναι.
//
// Η ΑΠΑΝΤΗΣΗ ΕΙΝΑΙ ΕΓΚΥΡΟ ΗΜΕΡΟΛΟΓΙΟ, ΑΚΟΜΗ ΚΑΙ ΑΔΕΙΟ, ΟΤΑΝ ΕΙΝΑΙ ΟΝΤΩΣ ΑΔΕΙΟ.
// Ενα άδειο ημερολόγιο από ΒΛΑΒΗ της βάσης είναι χειρότερο από σφάλμα: το
// Google και η Apple θεωρούν τη ροή αυθεντική και σβήνουν κάθε προθεσμία, για
// μία ώρα αποθήκευσης. Αν αποτύχει οποιαδήποτε ανάγνωση, απαντά 503 χωρίς
// αποθήκευση και ο πελάτης κρατά το προηγούμενο αντίγραφο.
//
// ΕΝΑ ΑΚΙΝΗΤΟ, ΑΝ ΖΗΤΗΘΗΚΕ ΕΝΑ. Το `?property=<uuid>` έρχεται από την παλιά
// διεύθυνση της συνδρομής (supabase/functions/calendar-feed), που έδειχνε ένα
// ακίνητο. Η συνδρομή μένει ό,τι ήταν: μόνο εκείνο, μόνο αν είναι του κατόχου
// του κουπονιού, αλλιώς το ίδιο 404 με το άγνωστο κουπόνι.
//
// ΤΟ ΠΑΡΑΘΥΡΟ ΕΙΝΑΙ ΕΝΑΣ ΜΗΝΑΣ ΠΙΣΩ ΚΑΙ ΕΝΑΣ ΧΡΟΝΟΣ ΜΠΡΟΣΤΑ. Ο ένας μήνας
// πίσω κρατά ό,τι μόλις έληξε και δεν πληρώθηκε· πιο παλιά είναι ιστορία και
// η ιστορία δεν ανήκει σε ημερολόγιο υπενθυμίσεων.
// ═══════════════════════════════════════════════════════════════════════════

import { createServiceClient, serviceClientError, SERVICE_CLIENT_LOG } from '@/lib/supabase/service';
import * as feedStore from '@/lib/data/calendarFeed';
import * as properties from '@/lib/data/properties';
import * as calendar from '@/lib/data/calendar';
import * as checklist from '@/lib/data/checklist';
import * as bills from '@/lib/data/bills';
import * as rent from '@/lib/data/rent';
import { deadlineItems, scopeToProperty, type DeadlineProperty, type DeadlineEvent, type DeadlineTask, type DeadlineBill, type DeadlineRent } from '@/lib/calendar/deadlines';
import { buildCalendarFeed } from '@/lib/calendar/feed';
import { PUBLIC_FEED, publicFeed } from '@/lib/calendar/publicFeed';
import { athensDatePlus } from '@/lib/core/time';
import { siteUrl } from '@/lib/core/site';

/** Πόσο πίσω και πόσο μπροστά κοιτά η συνδρομή. */
const DAYS_BACK = 30;
const DAYS_AHEAD = 365;

/** Το όνομα που θα δει ο χρήστης στη λίστα των ημερολογίων του. */
const CALENDAR_NAME = 'PROPERWISE · Προθεσμίες';

const log = (...parts: unknown[]) => console.info('[imerologio]', ...parts);

const notFound = () => new Response('Δεν βρέθηκε ημερολόγιο σε αυτή τη διεύθυνση.', {
  status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
});

const unavailable = () => new Response('Το ημερολόγιο δεν είναι διαθέσιμο.', {
  status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
});

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  // Η διεύθυνση τελειώνει σε `.ics` ώστε οι πελάτες ημερολογίου να την
  // αναγνωρίζουν ως αρχείο. Το κουπόνι είναι ό,τι μένει.
  const raw = (await params).token.replace(/\.ics$/i, '').toLowerCase();
  // ΟΙ ΠΡΟΘΕΣΜΙΕΣ ΟΛΩΝ, ΧΩΡΙΣ ΚΟΥΠΟΝΙ (30/12/2026): μόνο το φορολογικό ημερολόγιο,
  // κανένα στοιχείο χρήστη, καμία ανάγνωση βάσης (lib/calendar/publicFeed.ts).
  if (raw === PUBLIC_FEED) {
    return new Response(publicFeed(athensDatePlus(0), new Date()), { status: 200, headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="prothesmies-properwise.ics"',
      'Cache-Control': 'public, max-age=3600, s-maxage=21600',
      'X-Robots-Tag': 'noindex, nofollow',
    } });
  }
  // ΔΥΟ ΜΗΚΗ, ΜΙΑ ΜΟΡΦΗ. Τα κουπόνια του πίνακα είναι 64 δεκαεξαδικά ψηφία (δύο
  // uuid); ο έλεγχος δέχεται και μικρότερα ώστε να μη σπάσει αν αλλάξει η
  // προεπιλογή, αλλά ΤΙΠΟΤΑ που δεν είναι δεκαεξαδικό δεν φτάνει στη βάση.
  if (!/^[0-9a-f]{16,64}$/.test(raw)) return notFound();
  // Κενό = όλος ο λογαριασμός· οτιδήποτε άλλο κρίνεται από τη `scopeToProperty`.
  const only = (new URL(request.url).searchParams.get('property') ?? '').trim();

  const missing = serviceClientError(process.env);
  if (missing) {
    log(SERVICE_CLIENT_LOG, missing);
    return unavailable();
  }
  const db = createServiceClient();

  const { row: owner, error } = await feedStore.ownerOfToken(db, raw);
  if (error) {
    log('η αναζήτηση της συνδρομής απέτυχε:', error.message);
    return unavailable();
  }
  // ΤΟ ΛΗΓΜΕΝΟ ΚΟΥΠΟΝΙ ΕΙΝΑΙ ΑΓΝΩΣΤΟ ΚΟΥΠΟΝΙ ΚΑΙ ΑΠΑΝΤΑ ΤΟ ΙΔΙΟ. Μια
  // ξεχωριστή απάντηση «έληξε» θα έλεγε σε όποιον το βρήκε ότι κάποτε ίσχυε.
  if (!owner || feedStore.feedExpired(owner)) return notFound();

  const from = athensDatePlus(-DAYS_BACK);
  const to = athensDatePlus(DAYS_AHEAD);
  const userId = owner.user_id;

  const [props, events, tasks, unpaidBills, dues] = await Promise.all([
    properties.listWithError<DeadlineProperty>(db, userId, { columns: 'id,name' }),
    calendar.ofUserInRangeWithError<DeadlineEvent>(db, userId, from, to, 'id,property_id,title,event_date,amount,notes,status,source'),
    checklist.openOfUserWithError<DeadlineTask>(db, userId, 'id,property_id,description,due_date,note,calendar_event_id'),
    // ΤΟ ΑΠΛΗΡΩΤΟ ΚΑΙ ΜΕΣΑ ΣΤΟ ΠΑΡΑΘΥΡΟ ΤΟ ΚΡΙΝΕΙ Η ΒΑΣΗ. Ο χάρτης παρακάτω
    // ξαναελέγχει τα ίδια — και σωστά, γιατί είναι καθαρή συνάρτηση και δεν
    // ξέρει ποιος τη φώναξε — αλλά το ταξίδι των γραμμών γίνεται μία φορά.
    bills.ofUserWithError<DeadlineBill>(db, userId, 'id,property_id,name,type,amount,due_date,paid',
      { unpaid: true, dueFrom: from, dueTo: to }),
    rent.ofUserWithError<DeadlineRent>(db, userId, 'id,property_id,amount,due_date,paid,period_year,period_month',
      { unpaid: true, dueFrom: from, dueTo: to }),
  ]);
  const failedRead = [props, events, tasks, unpaidBills, dues].find(r => r.error)?.error;
  if (failedRead) {
    log('η ανάγνωση των προθεσμιών απέτυχε:', failedRead.message);
    return unavailable();
  }

  const all = {
    properties: props.rows, events: events.rows, tasks: tasks.rows,
    bills: unpaidBills.rows, rent: dues.rows, from, to,
  };
  const sources = only ? scopeToProperty(all, only) : all;
  if (!sources) return notFound();
  const items = deadlineItems(sources);

  const ics = buildCalendarFeed(items, { name: CALENDAR_NAME, now: new Date(), link: siteUrl('/dashboard?tab=calendar') });
  log(`${items.length} προθεσμίες, ${from} ως ${to}`);
  // Η ΠΡΩΤΗ ΑΝΑΓΝΩΣΗ ΚΛΕΙΝΕΙ ΤΗΝ ΠΡΟΤΑΣΗ «ΒΑΛΕ ΤΙΣ ΣΤΟ ΚΙΝΗΤΟ». Αποτυχία εδώ δεν
  // στερεί από κανέναν το ημερολόγιό του: η πρόταση απλώς μένει μία μέρα ακόμη.
  const mark = await feedStore.markFetched(db, raw);
  if (mark.error) log('η ώρα ανάγνωσης δεν γράφτηκε:', mark.error.message);

  return new Response(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="properwise.ics"',
      // Μία ώρα είναι το ΤΑΒΑΝΙ μιας αποθηκευμένης απάντησης, όχι ο ρυθμός
      // ανανέωσης. Πόσο συχνά ξαναρωτά το ημερολόγιο το ορίζει το
      // REFRESH-INTERVAL / X-PUBLISHED-TTL του ίδιου του αρχείου
      // (DEFAULT_TTL_HOURS, lib/calendar/feed.ts): μια νέα προθεσμία φαίνεται
      // σε ως εκείνες τις ώρες και η Google, που αγνοεί την υπόδειξη, ανανεώνει
      // με δικό της ρυθμό. Για προθεσμίες που απέχουν μέρες ή εβδομάδες αρκεί·
      // το σχόλιο έλεγε «την ίδια μέρα», που δεν το εγγυάται κανείς.
      'Cache-Control': 'private, max-age=3600',
      // Το robots.txt ΔΕΝ μπλοκάρει πια το /imerologio (#571: μόνο το /dashboard),
      // ώστε η μηχανή να διαβάζει αυτή την κεφαλίδα. Την ίδια στέλνει και το
      // next.config.ts (NOINDEX_PATHS) για τη διαδρομή· εδώ μένει ώστε η
      // απάντηση να τη φέρει όπως κι αν σερβιριστεί.
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
