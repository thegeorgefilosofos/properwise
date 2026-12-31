// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΔΟΜΗΜΕΝΟ ΣΧΗΜΑ ΚΑΙ Η ΥΠΟΓΡΑΦΗ ΤΩΝ ΔΗΜΟΣΙΩΝ ΥΠΟΛΟΓΙΣΤΩΝ
// ─────────────────────────────────────────────────────────────────────────
// ΔΥΟ ΣΕΛΙΔΕΣ, ΤΟ ΙΔΙΟ ΣΧΗΜΑ ΓΡΑΜΜΕΝΟ ΔΥΟ ΦΟΡΕΣ (13.10.2026). Ο φόρος ενοικίων
// και ο ΕΝΦΙΑ έστηναν με το χέρι την εφαρμογή και τις συχνές ερωτήσεις, χωρίς
// συντάκτη. Τα δύο κείμενα των σελίδων (λυμένο παράδειγμα, «Πώς δηλώνεται στο
// Ε2», δύο παραδείγματα ΕΝΦΙΑ) θέλουν υπογραφή, ίδια ορατή και στο σχήμα.
//
// Η ΥΠΟΓΡΑΦΗ ΕΙΝΑΙ «Ομάδα Properwise» (απόφαση ιδιοκτήτη, 13.10.2026). Ο
// εκδότης μένει ο οργανισμός της αρχικής (ORG_ID), όπως στους οδηγούς: κανένα
// στοιχείο ταυτότητας δεν αλλάζει, μόνο δηλώνεται ποιος έγραψε το κείμενο.
//
// ΕΝΑ ΣΕΝΑΡΙΟ ΑΝΑ ΣΕΛΙΔΑ. Το scripts/e2e-public-tools.mjs μετρά ακριβώς ένα
// `application/ld+json`: εφαρμογή και ερωτήσεις μπαίνουν στο ίδιο `@graph`.
//
// ΟΙ ΕΡΩΤΗΣΕΙΣ ΤΟΥ ΣΧΗΜΑΤΟΣ ΕΙΝΑΙ Ο ΙΔΙΟΣ ΠΙΝΑΚΑΣ ΠΟΥ ΑΠΟΔΙΔΕΙ Η ΣΕΛΙΔΑ.
// Η συνάρτηση δεν δέχεται άλλες: το `FAQPage` λέει μόνο ό,τι διαβάζει ο
// επισκέπτης στις «Συχνές ερωτήσεις» από κάτω.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import { hy } from '@/components/Hyphen';
import { SITE, TEAM_NAME } from '@/lib/core/site';
import { organizationNode, ORG_REF, WEBSITE_ID } from '@/lib/seo/organization';
import { PUBLIC_TOOLS, TOOLS_HUB } from '@/lib/core/publicTools';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { PAGE_UPDATED } from './pageUpdated';

/**
 * Η υπογραφή του περιεχομένου, ορατή στη σελίδα. Στο σχήμα ο συντάκτης είναι ο
 * οργανισμός (`ORG_REF`, lib/seo/organization.ts): ως 14/11/2026 ήταν δεύτερος
 * κόμβος `Organization` χωρίς `@id`, δηλαδή άλλη οντότητα από τον εκδότη.
 */
const CONTENT_AUTHOR = TEAM_NAME;

/** Μία ερώτηση με την απάντησή της, όπως την αποδίδει η σελίδα. */
interface ToolFaq { q: string; a: string }

/** Ο υπολογιστής στεγαστικού, στη διεύθυνση του καταλόγου των εργαλείων. */
const MORTGAGE_PATH = '/ypologismos-stegastikou-daneiou';
/** Τα έξοδα αγοράς: η άλλη ερώτηση πριν από το δάνειο. */
const PURCHASE_PATH = '/exoda-agoras-akinitou';
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;

/**
 * Η ΔΙΑΔΡΟΜΗ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ: «Αρχική › Εργαλεία › <υπολογιστής>» (27.10.2026).
 * Το όνομα είναι η ετικέτα του καταλόγου (lib/core/publicTools.ts), η ίδια με
 * το υποσέλιδο· ο μεσαίος κρίκος είναι ο κόμβος /ergaleia (`TOOLS_HUB`), με
 * δική του σελίδα, όπως ζητά η Google για κάθε ενδιάμεσο κρίκο
 * (lib/seo/breadcrumbs.ts). Άγνωστη διαδρομή είναι σφάλμα γραφής.
 */
export function toolBreadcrumb(path: string) {
  const tool = PUBLIC_TOOLS.find(t => t.href === path);
  if (!tool) throw new Error(`Άγνωστος δημόσιος υπολογιστής: ${path}`);
  return breadcrumbJsonLd([{ name: TOOLS_HUB.label, path: TOOLS_HUB.href }, { name: tool.label, path: tool.href }]);
}

/**
 * Ο ΚΟΜΒΟΣ ΤΗΣ ΕΦΑΡΜΟΓΗΣ, ΔΕΜΕΝΟΣ ΜΕ ΤΟΝ ΙΣΤΟΤΟΠΟ (έλεγχος SEO 22/12/2026). Χωρίς
 * `@id`, `isPartOf` και `dateModified` η μηχανή δεν μπορούσε να τον δέσει με τον
 * ιστότοπο (WEBSITE_ID) ούτε να ξέρει πότε άλλαξε, ενώ η σελίδα τυπώνει
 * «Τελευταία ενημέρωση». Η ημερομηνία είναι η ίδια με τη σελίδα και τον χάρτη
 * (PAGE_UPDATED, app/pageUpdated.ts)· υπολογιστής χωρίς γραμμή εκεί σπάει το
 * χτίσιμο, δεν βγαίνει χωρίς ημερομηνία. Το `@id` είναι της σελίδας («<url>#app»),
 * όχι το APP_ID της αρχικής, που είναι η ίδια η εφαρμογή PROPERWISE.
 */
export function toolAppNode({ name, url, description, category = 'FinanceApplication' }: {
  name: string; url: string; description: string; category?: string;
}) {
  const path = url.slice(SITE.length);
  const updated = (PAGE_UPDATED as Record<string, string>)[path];
  if (!updated) throw new Error(`Υπολογιστής χωρίς ημερομηνία στο PAGE_UPDATED: ${path}`);
  return {
    '@type': 'WebApplication',
    '@id': `${url}#app`,
    name,
    url,
    isPartOf: { '@id': WEBSITE_ID },
    applicationCategory: category,
    operatingSystem: 'Web',
    inLanguage: 'el',
    description,
    dateModified: updated,
    // ΧΩΡΙΣ `offers` ΜΕ ΤΙΜΗ 0 (Search Console, 31/12/2026): η Google έδειχνε τους υπολογιστές ως
    // προϊόν, 1.945 εμφανίσεις με 6 κλικ (0,3%, έναντι 1,4% στο σύνολο). Μηδενική τιμή κάτω
    // από «Υπολογισμός ΕΝΦΙΑ» διαβάζεται και ως αποτέλεσμα.
    isAccessibleForFree: true,
    author: ORG_REF,
    publisher: ORG_REF,
  };
}

/** Εφαρμογή, διαδρομή και συχνές ερωτήσεις ενός δημόσιου υπολογιστή, σε ένα `@graph`. */
export function toolJsonLd({ name, url, description, faq }: {
  name: string; url: string; description: string; faq: readonly ToolFaq[];
}) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      toolAppNode({ name, url, description }),
      toolBreadcrumb(url.slice(SITE.length)),
      {
        '@type': 'FAQPage',
        mainEntity: faq.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };
}

/**
 * ΤΟ ΕΠΟΜΕΝΟ ΒΗΜΑ ΠΟΥ ΕΛΕΙΠΕ (13.10.2026). Ο φόρος ενοικίων και ο ΕΝΦΙΑ έστελναν
 * ο ένας στον άλλον, στη βραχυχρόνια και στην καθαρή απόδοση· όχι στον
 * υπολογιστή στεγαστικού. Μία παράγραφος για τις δύο σελίδες, ώστε να λένε το
 * ίδιο με τα ίδια λόγια. Ό,τι υπόσχεται ο σύνδεσμος είναι η περιγραφή του
 * εργαλείου στον κατάλογό του (lib/core/publicTools.ts).
 *
 * ΧΩΡΙΣ ΣΥΝΔΕΣΜΟ ΣΤΟΝ ΟΔΗΓΟ ΑΜΑ, ΕΠΙΤΗΔΕΣ. Ο ιδιοκτήτης τον ζήτησε μαζί με
 * τον στεγαστικό. Η απόφαση της 13/10/2026 όμως αφαιρεί κάθε σύνδεσμο προς
 * εκείνον τον οδηγό ώσπου να υπογράψει η Legal (άλλο PR, με φύλακα που
 * κοκκινίζει). Η απόφαση υπερισχύει: δεν προστίθεται εδώ.
 */
export function ToolOnwardLinks() {
  return (
    <p className="po-just" style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: '12px 0 0' }}>{hy(<>
      Για αγορά ακινήτου με δάνειο, ο{' '}
      <Link href={MORTGAGE_PATH} className="lp-link" style={LINK}>υπολογισμός στεγαστικού δανείου</Link>{' '}
      δείχνει τη δόση, τους τόκους και πόσο δάνειο επιτρέπει το εισόδημα. Τα{' '}
      <Link href={PURCHASE_PATH} className="lp-link" style={LINK}>έξοδα αγοράς ακινήτου</Link>{' '}
      δείχνουν τον φόρο μεταβίβασης και πόσα μετρητά χρειάζονται πέρα από το δάνειο.
    </>)}</p>
  );
}

/** Η ορατή υπογραφή κάτω από τα κείμενα της σελίδας: το ίδιο όνομα με το `author`. */
export function ToolByline() {
  return (
    <p style={{ margin: 'clamp(28px,4vw,40px) 0 0', fontSize: 13, lineHeight: 1.6, color: 'var(--text-tertiary)' }}>
      Κείμενα και παραδείγματα: {CONTENT_AUTHOR}.
    </p>
  );
}
