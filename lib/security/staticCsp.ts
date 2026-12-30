// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΕΣ ΣΕΛΙΔΕΣ ΕΙΝΑΙ ΣΤΑΤΙΚΕΣ ΚΑΙ ΠΟΙΕΣ ΑΠΟΔΙΔΟΝΤΑΙ ΑΝΑ ΑΙΤΗΜΑ
// ─────────────────────────────────────────────────────────────────────────
// Η CSP με nonce θέλει απόδοση ανά αίτημα: το nonce γράφεται στα σενάρια την
// ώρα που αποδίδεται η σελίδα. Μια προαποδομένη σελίδα δεν έχει nonce, οπότε
// κάτω από τέτοια CSP ο περιηγητής θα έκοβε ΟΛΑ τα σενάριά της. Αρα οι δύο
// αποφάσεις είναι μία και γράφονται εδώ, μία φορά:
//
//   · σελίδα του καταλόγου STATIC → προαποδίδεται, μένει στο CDN και παίρνει
//     τη στατική CSP (proxy.ts)·
//   · σελίδα του καταλόγου PER_REQUEST → nonce ανά αίτημα και ΠΡΕΠΕΙ να
//     αποδίδεται ανά αίτημα: διαβάζει το αίτημα στο layout της (`DocLang`,
//     `requestLocale`, `perRequest`, συνεδρία).
//
// ΚΑΘΕ ΣΕΛΙΔΑ ΤΟΥ app/ ΑΝΗΚΕΙ ΣΕ ΕΝΑΝ ΑΠΟ ΤΟΥΣ ΔΥΟ. Το
// lib/security/staticCsp.test.ts κόβει σελίδα που δεν είναι σε κανέναν, σελίδα
// που είναι και στους δύο και σελίδα ανά αίτημα που δεν διαβάζει το αίτημα.
// Ετσι νέα σελίδα δεν παίρνει ποτέ πολιτική χωρίς να το αποφασίσει κάποιος.
//
// ΣΤΟΝ ΣΤΑΤΙΚΟ ΚΑΤΑΛΟΓΟ μπαίνει ΜΟΝΟ δημόσιο περιεχόμενο χωρίς συνεδρία και
// χωρίς φόρμα που στέλνει στοιχεία: αρχική, πακέτα, εργαλεία (υπολογίζουν στον
// περιηγητή), οδηγοί, προθεσμίες, νομικά κείμενα. Η σύνδεση, η εγγραφή, η
// επαναφορά κωδικού, το ταμείο, η υπαναχώρηση, η έρευνα, ο πίνακας και κάθε
// σελίδα με διακριτικό είναι ανά αίτημα.
//
// Η ΠΡΟΕΠΙΛΟΓΗ ΕΙΝΑΙ Η ΑΥΣΤΗΡΗ. Ο διαμεσολαβητής ρωτά «είναι στον στατικό
// κατάλογο;» και ό,τι δεν είναι παίρνει nonce: και η διεύθυνση που δεν
// υπάρχει, γι' αυτό η σελίδα «δεν βρέθηκε» αποδίδεται ανά αίτημα
// (app/not-found.tsx).
//
// Το αρχείο το φορτώνουν και ο διαμεσολαβητής και το next.config.ts: κανένα
// `import` εκτός από το lib/i18n/locale.ts, με σχετική διαδρομή.
// ═══════════════════════════════════════════════════════════════════════════
import { isAppPath, isRecipientPath, publicPathOf, perRequestInternal } from '../i18n/locale';

const STATIC_EXACT = new Set<string>([
  '/', '/paketa', '/logistes', '/ergaleia', '/odigos', '/prothesmies',
  '/privacy', '/terms', '/trust',
  // Οι υπολογιστές: ό,τι πληκτρολογείται μένει στον περιηγητή.
  '/ypologismos-forou-enoikion', '/ypologismos-enfia', '/vraxyxronia-i-makroxronia',
  '/kathari-apodosi', '/ypologismos-stegastikou-daneiou', '/exoda-agoras-akinitou',
  '/sygkrisi-timologion-revmatos', '/anaprosarmogi-enoikiou',
  '/ypologismos-ekptosis-anakainisis', '/symplirosi-e2',
  // Ελληνικές σελίδες που αποδίδει ο διανομέας του /en (next.config.ts, rewrites).
  '/xartis', '/methodologia', '/sygkrisi-excel-myaade', '/nea', '/typos', '/spiti-mou-3',
  '/en',
]);

const STATIC_PREFIXES = ['/odigos/', '/prothesmies/', '/thema/', '/en/'] as const;

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΕΥΤΕΡΟΣ ΔΙΑΝΟΜΕΑΣ: ΟΙ ΣΕΛΙΔΕΣ ΑΝΑ ΑΙΤΗΜΑ ΠΟΥ ΕΙΧΑΝ ΤΗ ΣΥΝΑΡΤΗΣΗ ΤΟΥ /en
// ─────────────────────────────────────────────────────────────────────────
// Οι αγγλικές φόρμες λογαριασμού, η αγγλική υπαναχώρηση και η έρευνα ζούσαν
// στον διανομέα του /en. Εκείνος πλέον προαποδίδει. Μια διαδρομή που
// προαποδίδει δεν μπορεί να αποδώσει ανά αίτημα ούτε μία από τις σελίδες της
// (ο Next απαντά 500, DYNAMIC_SERVER_USAGE). Περνούν λοιπόν σε δεύτερο
// διανομέα (app/ana/[[...slug]]/page.tsx), με rewrite στο next.config.ts: η
// διεύθυνση του επισκέπτη μένει ίδια. Μία συνάρτηση παραπάνω, μέσα στο όριο
// του `npm run perf:server`.
// ═══════════════════════════════════════════════════════════════════════════
/** Οι σελίδες του δεύτερου διανομέα που σερβίρονται πάντα από εκεί (next.config.ts, rewrites). */
export const PER_REQUEST_DISPATCHED = [
  '/erevna', '/en/login', '/en/signup', '/en/reset-password', '/en/withdrawal',
] as const;

/** Τα rewrites του next.config.ts προς τον δεύτερο διανομέα. */
export const perRequestRewrites = (): { source: string; destination: string }[] =>
  PER_REQUEST_DISPATCHED.map(source => ({ source, destination: perRequestInternal(source) }));

// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΡΧΙΚΗ ΤΟΥ ΣΥΝΔΕΔΕΜΕΝΟΥ: ΙΔΙΑ ΔΙΕΥΘΥΝΣΗ, ΑΠΟΔΟΣΗ ΑΝΑ ΑΙΤΗΜΑ
// ─────────────────────────────────────────────────────────────────────────
// Η αρχική (/ και /en) ρωτούσε τη συνεδρία σε ΚΑΘΕ αίτημα, για να γράψει «Ο
// πίνακάς σου» αντί για εγγραφή. Μία ανάγνωση cookie και η πιο πολυσύχναστη
// σελίδα του ιστότοπου δεν έμενε ποτέ στο CDN, ούτε για τον ανώνυμο επισκέπτη
// ούτε για τη μηχανή αναζήτησης, που δεν έχουν συνεδρία να ρωτηθεί.
//
// Τώρα η αρχική προαποδίδεται όπως τη βλέπει ο ανώνυμος. Οποιος κουβαλά cookie
// συνεδρίας (`sb-*`) περνά, μέσα στον διαμεσολαβητή, στην ίδια σελίδα
// αποδομένη ανά αίτημα από τον δεύτερο διανομέα (proxy.ts): ίδια διεύθυνση,
// ίδιο HTML με πριν, ίδια CSP με nonce.
// ═══════════════════════════════════════════════════════════════════════════
/** Η εσωτερική διαδρομή της αρχικής με συνεδρία, ή undefined αν η διεύθυνση δεν είναι αρχική. */
export const sessionHomeInternal = (path: string): string | undefined =>
  (path === '/' || path === '/en' ? perRequestInternal(path) : undefined);

// ── ΟΙ ΣΕΛΙΔΕΣ ΚΑΙ ΟΙ ΔΙΑΔΡΟΜΕΣ ΑΝΑ ΑΙΤΗΜΑ: CSP ΜΕ NONCE, ΟΠΩΣ ΠΑΝΤΑ ─────────
const PER_REQUEST_EXACT = new Set<string>([
  '/login', '/signup', '/reset-password', '/tameio', '/ypanaxorisi',
  ...PER_REQUEST_DISPATCHED,
]);

const PER_REQUEST_PREFIXES = [
  // Με διακριτικό στη διεύθυνση.
  '/accountant/', '/logistis/', '/doro/', '/imerologio/',
  // Διαδρομές χωρίς HTML: η κεφαλίδα τους μένει όπως ήταν.
  '/api/', '/auth/',
] as const;

/**
 * Σελίδα ή διαδρομή που αποδίδεται ανά αίτημα και παίρνει CSP με nonce: ο
 * πίνακας και ο χώρος του λογιστή, οι σελίδες παραλήπτη, οι φόρμες
 * λογαριασμού, ό,τι ανοίγει με διακριτικό.
 */
export function isPerRequestPath(path: string): boolean {
  const p = clean(path);
  return isAppPath(p) || isRecipientPath(p) || PER_REQUEST_EXACT.has(p)
    || PER_REQUEST_PREFIXES.some(pre => p.startsWith(pre));
}

/** Χωρίς τελική κάθετο, με τη διεύθυνση του επισκέπτη (όχι την εσωτερική του διανομέα). */
function clean(path: string): string {
  return publicPathOf(path.length > 1 ? path.replace(/\/+$/, '') || '/' : path);
}

/** Αν η σελίδα της διεύθυνσης `path` προαποδίδεται και παίρνει τη στατική CSP: δημόσιο περιεχόμενο του στατικού καταλόγου. */
export function isStaticPublicPath(path: string): boolean {
  const p = clean(path);
  if (isPerRequestPath(p)) return false;
  return STATIC_EXACT.has(p) || STATIC_PREFIXES.some(pre => p.startsWith(pre));
}

/**
 * Το κλειδί μιας σελίδας του διανομέα που προαποδίδει
 * (app/en/[[...slug]]/page.tsx), όπως δόθηκε. Αν η σελίδα δεν είναι στον
 * στατικό κατάλογο, το χτίσιμο σταματά: εκεί θα έβγαινε χωρίς nonce.
 */
export function prerenderedKey(key: string): string {
  if (!isStaticPublicPath(key)) {
    throw new Error(`${key}: δεν είναι στον στατικό κατάλογο του lib/security/staticCsp.ts. Σελίδα ανά αίτημα μπαίνει στο app/ana/[[...slug]]/page.tsx.`);
  }
  return key;
}
