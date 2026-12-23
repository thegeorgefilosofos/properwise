// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΣΕΛΙΔΑ ΤΗΣ ΕΠΙΣΚΕΨΗΣ, ΩΣ ΛΕΞΗ ΚΑΤΑΛΟΓΟΥ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΚΕΝΟ. Το χωνί της εγγραφής (signupFunnel.ts) ήξερε την πηγή (Instagram,
// αναζήτηση) και το `?from=` του κουμπιού, όχι ΠΟΙΟ ΚΟΙΝΟ έφερε την εγγραφή:
// ιδιοκτήτης, λογιστής, ενοικιαστής, οδηγοί ή αγγλικά. Χωρίς αυτό το σχέδιο
// ανάπτυξης δεν μπορούσε να κριθεί (σχέδιο, §9 «Μέτρηση»).
//
// ΠΩΣ, ΧΩΡΙΣ ΑΠΟΘΗΚΕΥΣΗ ΣΤΗ ΣΥΣΚΕΥΗ. Η καταγραφή πλοήγησης του ίδιου του
// περιηγητή κρατά τη διεύθυνση με την οποία άνοιξε η καρτέλα· επιβιώνει την
// ήπια πλοήγηση ως το /signup, όπως το `landingQuery` του χωνιού. Οταν η
// εγγραφή άνοιξε με πλήρη πλοήγηση (σκέτο <a>, π.χ. το κουμπί του /logistes),
// η καταγραφή λέει /signup και η σελίδα βγαίνει από τον referrer, μόνο αν είναι
// δικός μας τομέας. Κανένα cookie και καμία αποθήκευση του περιηγητή: το
// /privacy λέει ότι η μέτρηση δεν αποθηκεύει τίποτα στη συσκευή και το
// άρθρο 4§5 του ν. 3471/2006 θα ζητούσε συγκατάθεση.
//
// ΦΕΥΓΕΙ ΜΟΝΟ Η ΛΕΞΗ. Ποτέ η διαδρομή, ποτέ το query, ποτέ ο referrer. Σελίδα με
// μυστικό στη διεύθυνση (σύνδεσμος λογιστή, πύλη ενοικιαστή, check-in,
// επαλήθευση) γίνεται «other»: το /privacy τις εξαιρεί εντελώς από τη μέτρηση.
//
// Ο ΚΑΤΑΛΟΓΟΣ ΕΙΝΑΙ Ο ΙΔΙΟΣ ΜΕ ΤΗΣ ΒΑΣΗΣ (`signup_funnel.page`,
// 20261222170000)· το signupFunnel.test.ts κοκκινίζει όταν αποκλίνουν.
// ═══════════════════════════════════════════════════════════════════════════

export const SIGNUP_PAGES = ['home', 'owner', 'accountant', 'tenant', 'guide', 'en', 'other'] as const;
export type SignupPage = typeof SIGNUP_PAGES[number];

/** Το πρώτο κομμάτι της διαδρομής ή η ίδια, χωρίς κάθετο στο τέλος, σε πεζά. */
const clean = (path: string): string => {
  const p = String(path || '').split(/[?#]/)[0].toLowerCase();
  if (!p.startsWith('/')) return '';
  return p.length > 1 ? p.replace(/\/+$/, '') : p;
};
/** Η διαδρομή είναι η ίδια η `root` ή κάτω από αυτήν. */
const under = (p: string, root: string) => p === root || p.startsWith(root + '/');

/** Σελίδες με μυστικό στη διεύθυνση και η εφαρμογή: δεν μετρούν ως ομάδα. */
const SECRET = ['/accountant', '/portal', '/checkin', '/verify', '/unsubscribe', '/plirosa', '/dashboard'];
const GUIDE = ['/odigos', '/thema', '/nea', '/methodologia', '/prothesmies', '/imerologio', '/symplirosi-e2', '/vraxyxronia-i-makroxronia'];
const OWNER = ['/kathari-apodosi', '/exoda-agoras-akinitou', '/anaprosarmogi-enoikiou', '/ergaleia', '/paketa', '/tameio', '/trust', '/doro', '/xartis'];

/** Η ομάδα μιας διαδρομής του ιστότοπου. Πάντα λέξη του `SIGNUP_PAGES`. */
export function pageGroup(path: string): SignupPage {
  const p = clean(path);
  if (!p) return 'other';
  if (SECRET.some(r => under(p, r))) return 'other';
  if (p === '/') return 'home';
  if (under(p, '/logistes') || under(p, '/en/for-accountants')) return 'accountant';
  // Ο ενοικιαστής πριν από τους οδηγούς: η επιστροφή ενοικίου ζει μέσα στο /odigos.
  if (/(^|\/|-)epistrofi-enoikiou($|\/|-)/.test(p) || under(p, '/thema/enoikiastes')) return 'tenant';
  if (under(p, '/en')) return 'en';
  if (GUIDE.some(r => under(p, r)) || p.startsWith('/sygkrisi-')) return 'guide';
  if (OWNER.some(r => under(p, r)) || p.startsWith('/ypologismos-')) return 'owner';
  return 'other';
}

const bare = (h: string) => h.toLowerCase().replace(/^www\./, '');

/**
 * Η ομάδα της πρώτης σελίδας της επίσκεψης: η διεύθυνση με την οποία άνοιξε η
 * καρτέλα, αλλιώς (όταν αυτή είναι η ίδια η εγγραφή ή η σύνδεση) ο referrer
 * του ίδιου τομέα. Οτιδήποτε λείπει ή σπάει: «other».
 */
export function firstPage(
  perf: Pick<Performance, 'getEntriesByType'> | undefined, referrer: string, host: string,
): SignupPage {
  let nav = '';
  try {
    const name = (perf?.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined)?.name;
    nav = name ? new URL(name).pathname : '';
  } catch { nav = ''; }
  const navPath = clean(nav);
  if (navPath && navPath !== '/signup' && navPath !== '/login') return pageGroup(navPath);
  try {
    const ref = new URL(referrer);
    if (bare(ref.hostname) === bare(host)) return pageGroup(ref.pathname);
  } catch { /* χωρίς referrer ή χαλασμένος */ }
  return 'other';
}
