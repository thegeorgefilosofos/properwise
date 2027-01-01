/* ═══════════════════════════════════════════════════════════════════════════
 * Service Worker — PROPERWISE
 * ─────────────────────────────────────────────────────────────────────────
 * ΣΚΟΠΟΣ: να μη δείχνει ο browser τον δεινόσαυρο όταν χαθεί το σήμα και να
 * ανοίγει το κέλυφος της εφαρμογής ακαριαία. ΤΙΠΟΤΑ ΠΕΡΙΣΣΟΤΕΡΟ.
 *
 * ΚΡΙΣΙΜΟΣ ΚΑΝΟΝΑΣ ΑΣΦΑΛΕΙΑΣ — ΔΕΝ ΑΠΟΘΗΚΕΥΕΤΑΙ ΠΟΤΕ ΤΙΠΟΤΑ ΠΡΟΣΩΠΙΚΟ.
 * Η cache περιέχει ΜΟΝΟ στατικά αρχεία της εφαρμογής (γραμματοσειρές,
 * εικονίδια, η σελίδα «χωρίς σύνδεση»). Κάθε αίτημα προς το Supabase, κάθε
 * HTML σελίδα και κάθε /api διαδρομή πάει ΠΑΝΤΑ στο δίκτυο και δεν γράφεται
 * ποτέ στην cache. Ο λόγος είναι απλός: στη συσκευή μπορεί να συνδεθεί άλλος
 * χρήστης και μια cache με ΑΦΜ ενοικιαστή ή μισθωτήριο θα επιβίωνε της
 * αποσύνδεσης. Αν χρειαστεί ποτέ offline ανάγνωση δεδομένων, γίνεται με
 * ρητή συγκατάθεση και καθαρισμό στο logout — όχι εδώ.
 *
 * Στρατηγική:
 *   navigate           → network-first, με fallback στη σελίδα /offline
 *   /_next/static/     → NETWORK-FIRST (δες παρακάτω γιατί), cache μόνο ως δίχτυ
 *   fonts/icons        → stale-while-revalidate
 *   όλα τα άλλα (API, Supabase, POST) → σκέτο δίκτυο, χωρίς άγγιγμα
 *
 * ═══ ΓΙΑΤΙ ΤΑ ΑΡΧΕΙΑ ΤΟΥ BUILD ΔΕΝ ΕΙΝΑΙ STALE-WHILE-REVALIDATE ═══════════
 *
 * ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΕΚΛΕΙΣΕ ΤΗΝ ΕΦΑΡΜΟΓΗ:
 * Η προηγούμενη έκδοση σέρβιρε τα `/_next/static/` με stale-while-revalidate,
 * δηλαδή ΠΡΩΤΑ ό,τι είχε αποθηκευμένο και ανανέωνε στο παρασκήνιο. Αυτό είναι
 * σωστό ΜΟΝΟ όταν το όνομα του αρχείου αλλάζει μαζί με το περιεχόμενό του.
 *
 * Με το Turbopack ΔΕΝ ισχύει. Τα ονόματα των chunk βγαίνουν από τη διαδρομή του
 * module και όχι από hash περιεχομένου: `08ij7tla2f_q_.js` μένει `08ij7tla2f_q_.js`
 * σε κάθε build, με ΑΛΛΟ περιεχόμενο μέσα.
 *
 * Το αποτέλεσμα ήταν θανατηφόρο και σιωπηλό:
 *   • Η σελίδα (navigate) ερχόταν ΚΑΙΝΟΥΡΓΙΑ, γιατί είναι network-first.
 *   • Τα chunk έρχονταν ΠΑΛΙΑ, από την cache, με το ίδιο όνομα.
 *   • Το νέο HTML ζητούσε modules που το παλιό chunk δεν είχε.
 *   • React error boundary: «Κάτι πήγε στραβά».
 *
 * Η αρχική σελίδα επιβίωνε επειδή έχει ελάχιστα chunk. Το dashboard, με δεκάδες,
 * έσπαγε πάντα. Και δεν υπήρχε διέξοδος: ο χρήστης δεν μπορούσε να φτάσει καν
 * στην αποσύνδεση που καθαρίζει τις caches.
 *
 * ΤΟ ΚΟΣΤΟΣ ΤΗΣ ΔΙΟΡΘΩΣΗΣ ΕΙΝΑΙ ΣΧΕΔΟΝ ΜΗΔΕΝ: τα αρχεία του build σερβίρονται με
 * `immutable` cache headers, οπότε το network-first χτυπά τη ΔΙΚΗ ΤΟΥ HTTP cache
 * του browser και δεν κατεβάζει τίποτα ξανά. Η cache του service worker μένει
 * μόνο ως δίχτυ για όταν πέσει το δίκτυο.
 * ═══════════════════════════════════════════════════════════════════════════ */

// Άλλαξε την έκδοση όποτε αλλάξει η λογική: οι παλιές caches σβήνονται στο
// activate. Το v2 είναι αυτό που ΞΕΚΛΕΙΔΩΝΕΙ τις ήδη χαλασμένες εγκαταστάσεις:
// σβήνει το δηλητηριασμένο pos-static-v1 με τα ασύμβατα chunk.
const VERSION = 'v2';
const SHELL_CACHE = `pos-shell-${VERSION}`;
const STATIC_CACHE = `pos-static-${VERSION}`;
const OFFLINE_URL = '/offline';
// Το αρχείο της «Κοινοποίησης», ώσπου να το πάρει η εφαρμογή (lib/share/inbox.ts: ίδια ονόματα).
const SHARE_CACHE = 'pos-share';
const SHARE_KEY = '/__shared';

// Το ελάχιστο που πρέπει να υπάρχει για να ανοίξει κάτι χωρίς δίκτυο.
const SHELL_ASSETS = [
  OFFLINE_URL,
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/fonts/inter-latin.woff2',
  '/fonts/inter-greek.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      // addAll αποτυγχάνει ολόκληρο αν λείπει ΕΝΑ αρχείο· προσθέτουμε ένα-ένα
      // ώστε ένα λάθος όνομα να μη ρίχνει όλη την εγκατάσταση.
      .then((cache) => Promise.allSettled(SHELL_ASSETS.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== SHELL_CACHE && k !== STATIC_CACHE && k !== SHARE_CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

/**
 * Αρχείο του build (JavaScript, CSS). Το όνομά του ΞΑΝΑΧΡΗΣΙΜΟΠΟΙΕΙΤΑΙ σε
 * επόμενο build με άλλο περιεχόμενο, άρα δεν επιτρέπεται να σερβιριστεί παλιό.
 */
function isBuildAsset(url) {
  return url.pathname.startsWith('/_next/static/');
}

/**
 * Αρχείο με σταθερό όνομα ΚΑΙ σταθερό περιεχόμενο, δικό μας. Γραμματοσειρές και
 * εικονίδια αλλάζουν σχεδόν ποτέ και όταν αλλάξουν, αλλάζει και το όνομα.
 */
function isStableAsset(url) {
  return url.pathname.startsWith('/fonts/')
      || url.pathname.startsWith('/icons/')
      || url.pathname === '/favicon.ico';
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  // ΚΟΙΝΟΠΟΙΗΣΗ ΑΠΟ ΤΟ ΚΙΝΗΤΟ (app/manifest.ts, share_target). Το αρχείο κρατιέται στη
  // συσκευή και η εφαρμογή ανοίγει και το διαβάζει. Δεν φεύγει στο δίκτυο από εδώ.
  if (req.method === 'POST' && new URL(req.url).origin === self.location.origin && new URL(req.url).pathname === '/dashboard/share') {
    event.respondWith((async () => {
      try {
        const file = (await req.formData()).get('file');
        const cache = await caches.open(SHARE_CACHE);
        await cache.delete(SHARE_KEY);
        if (file && typeof file !== 'string' && file.size) {
          await cache.put(SHARE_KEY, new Response(file, { headers: {
            'Content-Type': file.type || 'application/octet-stream',
            'X-Name': encodeURIComponent(file.name || ''), 'X-At': String(Date.now()),
          } }));
        }
      } catch { /* η εφαρμογή λέει ότι το αρχείο δεν ήρθε */ }
      return Response.redirect('/dashboard?action=share', 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Ποτέ δεδομένα: Supabase, API, οτιδήποτε άλλης προέλευσης.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Πλοήγηση: πάντα δίκτυο πρώτα (ώστε να μη δει ποτέ παλιά σελίδα άλλου
  // χρήστη), με ευγενική πτώση στη σελίδα «χωρίς σύνδεση».
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match(OFFLINE_URL).then((r) => r || Response.error()))
    );
    return;
  }

  // Αρχεία του build: ΠΑΝΤΑ δίκτυο πρώτα. Η cache είναι μόνο δίχτυ για offline.
  // Ένα παλιό chunk με το ίδιο όνομα και άλλο περιεχόμενο κλειδώνει την
  // εφαρμογή σε «Κάτι πήγε στραβά», χωρίς τρόπο διαφυγής για τον χρήστη.
  if (isBuildAsset(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        try {
          const res = await fetch(req);
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        } catch {
          const hit = await cache.match(req);
          return hit || Response.error();
        }
      })
    );
    return;
  }

  if (!isStableAsset(url)) return;

  // Σταθερά αρχεία: σερβίρουμε αμέσως ό,τι έχουμε και ανανεώνουμε στο παρασκήνιο.
  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      const network = fetch(req)
        .then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; })
        .catch(() => hit);
      return hit || network;
    })
  );
});

// Καθαρισμός κατ' απαίτηση (καλείται στο logout από την εφαρμογή). Δεν
// αποθηκεύουμε προσωπικά δεδομένα, αλλά ο καθαρισμός είναι φθηνός και σωστός.
self.addEventListener('message', (event) => {
  if (event.data !== 'pos-clear-caches') return;
  // ΔΕΝ σβήνουμε το SHELL_CACHE: γεμίζει ΜΟΝΟ στο install, το οποίο δεν ξανατρέχει
  // για ήδη εγκατεστημένο worker. Σβήνοντάς το, η σελίδα «χωρίς σύνδεση» χανόταν
  // οριστικά με την πρώτη αποσύνδεση και ο χρήστης έβλεπε ξανά τον δεινόσαυρο.
  // Καθαρίζουμε τα υπόλοιπα και το ξαναγεμίζουμε για κάθε ενδεχόμενο.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => caches.open(SHELL_CACHE))
      .then((cache) => Promise.allSettled(SHELL_ASSETS.map((u) => cache.add(u))))
  );
});

/* ═══════════════════════════════════════════════════════════════════════════
 * ΟΙ ΕΙΔΟΠΟΙΗΣΕΙΣ ΦΤΑΝΟΥΝ ΚΑΙ ΜΕ ΤΗΝ ΕΦΑΡΜΟΓΗ ΚΛΕΙΣΤΗ
 * ─────────────────────────────────────────────────────────────────────────
 * Ο διακομιστής στέλνει ΚΡΥΠΤΟΓΡΑΦΗΜΕΝΟ φάκελο· η υπηρεσία push (Google,
 * Apple, Mozilla) τον μεταφέρει χωρίς να τον διαβάζει και τον ανοίγει ΕΔΩ, με
 * τα κλειδιά που παρήγαγε ο ίδιος ο περιηγητής.
 *
 * ΜΙΑ ΕΙΔΟΠΟΙΗΣΗ ΤΗ ΦΟΡΑ, ΜΕ ΤΟ ΙΔΙΟ `tag`. Ενα τηλέφωνο που δεν άνοιξε για
 * τρεις ημέρες δεν πρέπει να δείξει τρεις σωρούς: η νέα αντικαθιστά την παλιά,
 * γιατί η παλιά μιλούσε για προθεσμίες που ίσως πέρασαν.
 *
 * ΤΟ ΠΑΤΗΜΑ ΔΕΝ ΑΝΟΙΓΕΙ ΔΕΥΤΕΡΟ ΠΑΡΑΘΥΡΟ. Αν η εφαρμογή είναι ήδη ανοιχτή,
 * έρχεται μπροστά· αλλιώς ανοίγει ένα.
 * ═══════════════════════════════════════════════════════════════════════════ */

const NOTIFY_TAG = 'pos-daily';

// ΟΙ ΛΕΞΕΙΣ ΤΟΥ ΙΔΙΟΥ ΤΟΥ SERVICE WORKER, ΣΤΙΣ ΔΥΟ ΓΛΩΣΣΕΣ. Τίτλο και σώμα τα
// γράφει ο διακομιστής στη γλώσσα του χρήστη (lib/push/message.ts)· εδώ μένουν
// μόνο το κουμπί και η επιβεβαίωσή του. Το `lang: 'en'` έρχεται με το μήνυμα,
// όταν ο χρήστης διάλεξε αγγλικά στη «Γλώσσα μηνυμάτων και email».
const WORDS = {
  el: { paid: 'Πλήρωσα', marked: 'Σημειώθηκε ως πληρωμένη', expense: 'Καταχωρήθηκε και στις δαπάνες του ακινήτου.', stopped: 'Οι υπενθυμίσεις της σταματούν.' },
  en: { paid: 'I paid', marked: 'Marked as paid', expense: 'It was also added to the property’s expenses.', stopped: 'Its reminders stop.' },
};

self.addEventListener('push', (event) => {
  // ΧΩΡΙΣ ΠΕΡΙΕΧΟΜΕΝΟ, ΤΙΠΟΤΑ. Μια ειδοποίηση «PROPERWISE» χωρίς να λέει τι,
  // ξοδεύει την προσοχή που θα χρειαστεί η επόμενη.
  let msg = null;
  try { msg = event.data ? event.data.json() : null; } catch { msg = null; }
  if (!msg || !msg.title || !msg.body) return;

  // «ΠΛΗΡΩΣΑ» (29/10/2026): όταν η ειδοποίηση λέει ΕΝΑ γεγονός, ο διακομιστής
  // στέλνει και διακριτικό (`pay`). Οι περιηγητές που δείχνουν κουμπιά το
  // δείχνουν· οι άλλοι αγνοούν το `actions` και το πάτημα ανοίγει τη σελίδα του.
  const pay = typeof msg.pay === 'string' && /^[A-Za-z0-9_-]{43}$/.test(msg.pay) ? msg.pay : null;
  const lang = msg.lang === 'en' ? 'en' : 'el';
  event.waitUntil(self.registration.showNotification(msg.title, {
    body: msg.body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: NOTIFY_TAG,
    renotify: true,
    actions: pay ? [{ action: 'plirosa', title: WORDS[lang].paid }] : [],
    data: { url: typeof msg.url === 'string' ? msg.url : '/dashboard', pay, lang },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const pay = event.notification.data && event.notification.data.pay;
  const w = WORDS[(event.notification.data && event.notification.data.lang) === 'en' ? 'en' : 'el'];
  // Το κουμπί «Πλήρωσα»: POST από το ίδιο origin και μια σύντομη επιβεβαίωση.
  // Αν αποτύχει, ανοίγει η σελίδα του διακριτικού, όπου ο χρήστης το ξαναδοκιμάζει.
  if (event.action === 'plirosa' && pay) {
    event.waitUntil(
      fetch('/api/plirosa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: pay, action: 'pay' }) })
        .then((r) => r.json().catch(() => ({ ok: false })))
        .then((out) => out && out.ok
          ? self.registration.showNotification(w.marked, { body: out.expense ? w.expense : w.stopped, icon: '/icons/icon-192.png', tag: NOTIFY_TAG })
          : self.clients.openWindow('/plirosa/' + pay))
        .catch(() => self.clients.openWindow('/plirosa/' + pay))
    );
    return;
  }
  const target = new URL((event.notification.data && event.notification.data.url) || '/dashboard', self.location.origin);
  // Μόνο δική μας διεύθυνση ανοίγει: το περιεχόμενο έρχεται από τον διακομιστή
  // μας, αλλά ένα `url` που δείχνει αλλού δεν έχει καμία δουλειά εδώ.
  if (target.origin !== self.location.origin) return;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if (new URL(w.url).origin === self.location.origin) return w.focus().then(() => w.navigate ? w.navigate(target.href) : w);
      }
      return self.clients.openWindow(target.href);
    })
  );
});
