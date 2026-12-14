// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΡΟΕΣ ΕΙΔΗΣΕΩΝ ΠΟΥ ΔΙΑΒΑΖΕΙ Ο ΔΡΟΜΕΑΣ, ΜΙΑ ΛΙΣΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη (11/2026): οι βοηθοί έρευνας διαβάζουν κάθε οικονομικό,
// φορολογικό, νομικό site και τους παρόχους. Ο δρομέας του GitHub διαβάζει τις
// δημοσιευμένες ροές RSS/Atom με απλό HTTP, χωρίς μοντέλο, μία φορά την ημέρα,
// και περνά στη σάρωση μόνο ΤΙΤΛΟΥΣ και συνδέσμους που ταιριάζουν στο θέμα
// (ενδείξεις, ποτέ αποδείξεις: η επαλήθευση μένει σε επίσημους τομείς και ΦΕΚ).
//
// ΠΩΣ ΚΛΑΔΕΥΕΤΑΙ. Οι διευθύνσεις των ροών δεν μπορούν να ελεγχθούν από εκεί που
// γράφτηκε η λίστα· τις ελέγχει ο δρομέας σε κάθε εκτέλεση. Οπου δεν είναι γνωστή
// η ροή, δίνεται η αρχική σελίδα και η ροή βρίσκεται από το
// `<link rel="alternate" type="application/rss+xml">` της (το αρχείο καταγραφής
// γράφει τη διεύθυνση, για να καρφιτσωθεί εδώ στο `url`). Ροή που αποτυγχάνει
// τρεις συνεχόμενες εκτελέσεις γράφεται στο αρχείο καταγραφής ως υποψήφια για
// αφαίρεση· δεν κοκκινίζει την εκτέλεση.
//
// Φόρουμ λογιστών μόνο με επίσημη ροή. Κανένα σώμα άρθρου, κανένα όνομα χρήστη,
// κανένα περιεχόμενο ανάρτησης: μόνο τίτλος, πηγή, ημερομηνία, σύνδεσμος.
// ═══════════════════════════════════════════════════════════════════════════
import type { TopicId } from './config';
import { AADE_HOME } from '../../lib/tax/aade';

/** Θεματική ετικέτα ροής· κάθε ετικέτα έχει τις λέξεις-κλειδιά της. */
export type FeedTag = 'tax' | 'legal' | 'programmes' | 'utilities' | 'str' | 'market';

export type Feed = {
  name: string;
  /** Η αρχική σελίδα (για εύρεση της ροής όταν το `url` λείπει). */
  home: string;
  /** Η διεύθυνση της ροής, όταν είναι γνωστή. */
  url?: string;
  kind: 'news' | 'forum' | 'official';
  tags: FeedTag[];
};

export const FEEDS: readonly Feed[] = [
  // ── Φορολογικά και λογιστικά ──
  { name: 'ΑΑΔΕ', home: AADE_HOME, kind: 'official', tags: ['tax'] },
  { name: 'Υπουργείο Οικονομικών', home: 'https://minfin.gov.gr/', url: 'https://minfin.gov.gr/feed/', kind: 'official', tags: ['tax', 'programmes'] },
  { name: 'taxheaven', home: 'https://www.taxheaven.gr/', url: 'https://www.taxheaven.gr/bibliothiki/soft/xml/soft_new.xml', kind: 'news', tags: ['tax', 'legal'] },
  { name: 'eforologia', home: 'https://www.eforologia.gr/', kind: 'news', tags: ['tax'] },
  { name: 'e-forologia', home: 'https://www.e-forologia.gr/', kind: 'news', tags: ['tax'] },
  { name: 'forologikanea', home: 'https://www.forologikanea.gr/', url: 'https://www.forologikanea.gr/RSS/news/', kind: 'news', tags: ['tax'] },
  { name: 'ot.gr', home: 'https://www.ot.gr/', kind: 'news', tags: ['tax', 'market', 'programmes'] },
  { name: 'capital.gr', home: 'https://www.capital.gr/', url: 'https://www.capital.gr/api/tags/all/', kind: 'news', tags: ['tax', 'market'] },
  { name: 'naftemporiki', home: 'https://www.naftemporiki.gr/', url: 'https://www.naftemporiki.gr/feed/', kind: 'news', tags: ['tax', 'market', 'utilities'] },
  { name: 'newmoney', home: 'https://www.newmoney.gr/', kind: 'news', tags: ['tax', 'market'] },
  { name: 'mononews', home: 'https://www.mononews.gr/', kind: 'news', tags: ['tax', 'market', 'utilities'] },
  { name: 'Καθημερινή, Οικονομία', home: 'https://www.kathimerini.gr/economy/', kind: 'news', tags: ['tax', 'market', 'legal'] },
  { name: 'in.gr, Οικονομία', home: 'https://www.in.gr/economy/', url: 'https://www.in.gr/economy/feed/', kind: 'news', tags: ['tax', 'market'] },
  // ── Νομικά, ακίνητα, δεδομένα ──
  { name: 'Κτηματολόγιο', home: 'https://www.ktimatologio.gr/', kind: 'official', tags: ['legal'] },
  { name: 'ΤΕΕ', home: 'https://web.tee.gr/', kind: 'official', tags: ['legal'] },
  { name: 'ΑΠΔΠΧ', home: 'https://www.dpa.gr/', kind: 'official', tags: ['legal'] },
  { name: 'opengov (διαβουλεύσεις)', home: 'https://www.opengov.gr/', kind: 'official', tags: ['legal', 'tax'] },
  { name: 'Βουλή', home: 'https://www.hellenicparliament.gr/', kind: 'official', tags: ['legal', 'tax'] },
  // ── Προγράμματα, δάνεια, επιτόκια ──
  { name: 'ΕΚΤ, δελτία τύπου', home: 'https://www.ecb.europa.eu/', url: 'https://www.ecb.europa.eu/rss/press.html', kind: 'official', tags: ['programmes'] },
  { name: 'Τράπεζα της Ελλάδος', home: 'https://www.bankofgreece.gr/', kind: 'official', tags: ['programmes', 'market'] },
  { name: 'Ελληνική Αναπτυξιακή Τράπεζα', home: 'https://hdb.gr/', kind: 'official', tags: ['programmes'] },
  // ── Ενέργεια, νερό, τηλεπικοινωνίες ──
  { name: 'ΡΑΑΕΥ', home: 'https://www.raaey.gr/', kind: 'official', tags: ['utilities'] },
  { name: 'ΔΕΔΔΗΕ', home: 'https://deddie.gr/', kind: 'official', tags: ['utilities'] },
  { name: 'ΔΕΗ', home: 'https://www.dei.gr/', kind: 'official', tags: ['utilities'] },
  { name: 'ΕΥΔΑΠ', home: 'https://www.eydap.gr/', kind: 'official', tags: ['utilities'] },
  { name: 'ΕΥΑΘ', home: 'https://www.eyath.gr/', url: 'https://www.eyath.gr/feed/', kind: 'official', tags: ['utilities'] },
  { name: 'ΕΕΤΤ', home: 'https://www.eett.gr/', url: 'https://www.eett.gr/feed/', kind: 'official', tags: ['utilities'] },
  // ── Αγορά ──
  { name: 'ΕΛΣΤΑΤ', home: 'https://www.statistics.gr/', kind: 'official', tags: ['market'] },
];

/** Σε ποιο θέμα της έρευνας πάει κάθε ετικέτα. */
export const TAG_TOPIC: Record<FeedTag, TopicId> = {
  tax: 'daily',
  legal: 'daily',
  str: 'daily',
  programmes: 'weekly',
  market: 'weekly',
  utilities: 'tariffs',
};

/**
 * Λέξεις-κλειδιά ανά ετικέτα, χωρίς τόνους και πεζές (ρίζες). Οι σύντομες (έως
 * 4 γράμματα) ταιριάζουν μόνο ως ολόκληρη λέξη, ώστε το «αμα» να μην πιάνει το
 * «πραγματικά». Ενας τίτλος μπορεί να ταιριάξει σε πολλές ετικέτες.
 */
export const TAG_KEYWORDS: Record<FeedTag, string[]> = {
  tax: ['ενφια', 'ενοικ', 'μισθωσ', 'ααδε', 'mydata', 'ε9', 'ε2', 'ε1', 'φεκ', 'εγκυκλ', 'προθεσμ', 'φορολογ', 'φορου', 'υπεραξ', 'νεοδμητ', 'μεταβιβασ', 'τεκμαρτ', 'φπα', 'κφε', 'αντικειμενικ', 'ακινητ'],
  legal: ['μισθωσ', 'ενοικιαστ', 'αρειου παγου', 'αρειος παγος', 'συμβουλιο της επικρατειασ', 'στε', 'κτηματολογ', 'αυθαιρετ', 'νοκ', 'οικοδομικ', 'αδεια δομησ', 'πολεοδομ', 'πεα', 'ενεργειακ πιστοποιητικ', 'πολυκατοικ', 'κοινοχρηστ', 'συμβολαιογραφ', 'απδπχ', 'προσωπικων δεδομενων', 'gdpr', 'διαβουλευσ', 'νομοσχεδι', 'καταναλωτ'],
  programmes: ['σπιτι μου', 'εξοικονομ', 'ανακαινιζ', 'επιτοκ', 'euribor', 'εκτ', 'τραπεζα τησ ελλαδοσ', 'στεγαστικ', 'δανει', 'αναπτυξιακη τραπεζα', 'ecb', 'interest rate'],
  utilities: ['τιμολογ', 'ρευμα', 'ηλεκτρικ', 'φυσικο αεριο', 'αεριου', 'ρααευ', 'ετμεαρ', 'δεη', 'δεδδηε', 'ευδαπ', 'ευαθ', 'υδρευσ', 'εεττ', 'internet', 'ευρυζωνικ', 'πρασινο τιμολογ', 'κινητη τηλεφων', 'σταθερη τηλεφων'],
  str: ['βραχυχρον', 'airbnb', 'αμα', 'booking', 'μητρωο ακινητων βραχυχρονιασ', 'τουριστικ καταλυμ'],
  market: ['δτκ', 'πληθωρισμ', 'ελστατ', 'τιμεσ κατοικιων', 'τιμων κατοικιων', 'δεικτησ τιμων', 'αναπροσαρμογ', 'αγορα ακινητων'],
};

/** Οι τομείς των ειδησεογραφικών ροών: μία λίστα, από εδώ (όχι δεύτερη στο config.ts). */
export const NEWS_DOMAINS: readonly string[] = FEEDS.filter((f) => f.kind !== 'official').map((f) => new URL(f.home).hostname.replace(/^www\./, ''));

/** Οι τομείς από τους οποίους επιτρέπεται να διαβάσει ο δρομέας ροές. */
export const FEED_HOSTS: readonly string[] = [...new Set(FEEDS.flatMap((f) => [f.home, f.url].filter((u): u is string => !!u).map((u) => new URL(u).hostname.replace(/^www\./, ''))))];
