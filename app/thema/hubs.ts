// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΚΟΜΒΟΙ ΘΕΜΑΤΟΣ: /thema/<θέμα>, ΓΡΑΜΜΕΝΟΙ ΜΙΑ ΦΟΡΑ (17/11/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΟΥΝ. Ο κόμβος /odigos χωρίζει τους οδηγούς σε τρία πλατιά θέματα
// και ο /ergaleia τους υπολογιστές στα ίδια. Ο ιδιοκτήτης όμως ψάχνει ΕΝΑ
// πράγμα («φορολογία ενοικίων», «ΕΝΦΙΑ», «βραχυχρόνια μίσθωση») και η απάντηση
// ήταν μοιρασμένη σε δύο κόμβους, τρεις οδηγούς και δύο υπολογιστές. Κάθε
// κόμβος θέματος μαζεύει ό,τι υπάρχει ήδη για ένα ερώτημα: οδηγούς,
// υπολογιστές, τη νομική βάση από το μητρώο ισχύος και τις συχνές ερωτήσεις.
// Δεν γράφει δικό του κανόνα· παραπέμπει.
//
// ΜΙΑ ΠΗΓΗ ΓΙΑ ΣΕΛΙΔΑ, ΧΑΡΤΗ ΚΑΙ /llms.txt. Τον κατάλογο τον διαβάζουν η σελίδα
// (app/thema/HubPage.tsx), ο σκελετός του χάρτη (app/siteCatalogCore.ts), το
// sitemap.xml (app/sitemap.ts) και, μέσω του σκελετού, το /llms.txt. Νέος
// κόμβος μπαίνει ΕΔΩ και φαίνεται παντού μαζί.
//
// ΚΑΝΕΝΑΣ ΑΡΙΘΜΟΣ ΕΔΩ. Ο κατάλογος είναι ελαφρύς επίτηδες: τον φορτώνει η
// συνάρτηση του /llms.txt, που έχει όριο βάρους (docs/perf/server.json). Τα
// ποσά, οι συντελεστές και οι ημερομηνίες μπαίνουν στη σελίδα, από τη μηχανή.
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΟΥΣ ΣΥΝΑΡΤΗΣΗ. Το next.config.ts ξαναγράφει το /thema/<θέμα>
// στο `HUB_INTERNAL` του διανομέα του /en (app/en/[[...slug]]/page.tsx), όπως
// το /xartis. Ο διαμεσολαβητής βλέπει τη δημόσια διεύθυνση.
// ═══════════════════════════════════════════════════════════════════════════
import type { TopicId } from '@/lib/core/topics';

/** Η ρίζα των κόμβων θέματος. */
export const HUB_ROOT = '/thema';

/** Η εσωτερική ρίζα όπου τους ξαναγράφει το next.config.ts (δεν είναι σελίδα). */
export const HUB_INTERNAL = '/en/_thema';

/** Η σελίδα «Για ενοικιαστές»: κόμβος του καταλόγου με σταθερή διεύθυνση, γιατί τη δείχνουν
 *  η αρχική, το μενού και το υποσέλιδο (app/thema/hubs.test.ts κρατά το slug στον κατάλογο). */
export const TENANTS_SLUG = 'enoikiastes';
export const TENANTS_PATH = `${HUB_ROOT}/${TENANTS_SLUG}`;

export interface TopicHub {
  /** Το τελευταίο κομμάτι της διεύθυνσης: /thema/<slug>. */
  slug: string;
  /** Το σύντομο όνομα: στη διαδρομή, στον χάρτη και στις κάρτες. */
  label: string;
  /** Η επικεφαλίδα και ο τίτλος της σελίδας (έως 60 χαρακτήρες). */
  title: string;
  /** Η περιγραφή της σελίδας αποτελεσμάτων (70–160 χαρακτήρες, guard-meta-description). */
  desc: string;
  /** Το θέμα των δύο κόμβων (lib/core/topics.ts) όπου ανήκει. */
  topic: TopicId;
  /** Οι οδηγοί του, με τη σειρά που δείχνονται (app/odigos/guides.ts). */
  guides: readonly string[];
  /** Οι υπολογιστές του, με τη σειρά που δείχνονται (lib/core/publicTools.ts). */
  tools: readonly string[];
  /** Οι κανόνες του στο μητρώο ισχύος (lib/legal/validity.ts), για τη «Νομική βάση». */
  rules: readonly string[];
  /**
   * Η τελευταία ουσιαστική αλλαγή του ΔΙΚΟΥ του κειμένου (ISO). Η ημερομηνία
   * της σελίδας είναι η νεότερη από αυτήν και από τα μέλη του (`hubUpdated`,
   * app/thema/hubDates.ts), όπως του /odigos από τους οδηγούς του.
   */
  updated: string;
}

export const HUBS: readonly TopicHub[] = [
  {
    slug: 'forologia-enoikion',
    label: 'Φορολογία ενοικίων',
    title: 'Φορολογία ενοικίων 2026: κλίμακα, έκπτωση και Ε2',
    desc: 'Δες πώς φορολογείται το ενοίκιο του 2026: κλίμακα, τεκμαρτή έκπτωση, πληρωμή μέσω τράπεζας και Ε2. Με οδηγούς, υπολογιστές και πηγές.',
    topic: 'enoikia',
    guides: [
      '/odigos/forologia-enoikion-2026',
      '/odigos/enoikio-meso-trapezas',
      '/odigos/ekptosi-forou-anakainisis',
      '/odigos/plafon-3-emporikes-misthoseis-2026',
      '/odigos/o-enoikiastis-den-plironei',
      '/odigos/apo-tin-aggelia-sto-misthotirio',
      '/odigos/dilosi-misthosis-taxisnet',
      '/odigos/epistrofi-enoikiou',
    ],
    tools: ['/ypologismos-forou-enoikion', '/symplirosi-e2', '/anaprosarmogi-enoikiou', '/ypologismos-ekptosis-anakainisis', '/kathari-apodosi'],
    rules: ['rental-brackets', 'presumptive-deduction', 'vacant-rental-exemption', 'lease-declaration', 'rent-adjustment-cap', 'lease-return-order', 'renovation-39b', 'rent-rebate'],
    updated: '2027-01-02',
  },
  {
    slug: 'enfia',
    label: 'ΕΝΦΙΑ και προθεσμίες',
    title: 'ΕΝΦΙΑ: υπολογισμός, δόσεις, πιστοποιητικό, προθεσμίες',
    desc: 'Δες πώς βγαίνει ο ΕΝΦΙΑ, πότε λήγει κάθε δόση, πώς εκδίδεται το πιστοποιητικό και ποιες άλλες προθεσμίες έχεις ως ιδιοκτήτης.',
    topic: 'enfia',
    guides: [
      '/odigos/pos-ypologizetai-o-enfia',
      '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko',
      '/odigos/oristikopoiisi-enfia',
      '/odigos/forologikes-prothesmies-idioktiton',
      '/odigos/timi-zonis-antikeimeniki-axia',
      '/odigos/e9-dilosi-stoixeion-akiniton',
      '/odigos/diorthosi-e9',
      '/odigos/telos-topikis-anaptyxis',
      '/odigos/akinito-stin-ellada-apo-to-exoteriko',
    ],
    tools: ['/ypologismos-enfia'],
    rules: ['enfia-coefficients', 'enfia-thresholds', 'enfia-relief-criteria', 'enfia-instalments', 'income-tax-instalments', 'property-register-e9', 'local-development-levy'],
    updated: '2026-12-31',
  },
  {
    slug: 'vraxyxronia-misthosi',
    label: 'Βραχυχρόνια μίσθωση',
    title: 'Βραχυχρόνια μίσθωση: ΑΜΑ, τέλος ανθεκτικότητας, φόρος',
    desc: 'Δες τι χρειάζεται μια βραχυχρόνια μίσθωση: ΑΜΑ, προδιαγραφές, τέλος ανθεκτικότητας ανά βραδιά και φόρος εισοδήματος, με τις πηγές.',
    topic: 'enoikia',
    guides: ['/odigos/airbnb-takk-2026', '/odigos/vraxyxronia-ama-prodiagrafes-2026'],
    tools: ['/vraxyxronia-i-makroxronia', '/ypologismos-forou-enoikion'],
    rules: ['str-registry', 'str-freeze', 'climate-levy', 'municipal-accommodation-tax', 'rental-brackets'],
    updated: '2026-11-17',
  },
  // ΓΙΑ ΟΠΟΙΟΝ ΝΟΙΚΙΑΖΕΙ (26/12/2026). Ο ενοικιαστής είχε δύο υπολογιστές και δύο
  // οδηγούς που τον αφορούν και καμία σελίδα που να του τα μαζεύει· η μέτρηση
  // (lib/analytics/signupPage.ts) περίμενε ήδη αυτή τη διεύθυνση και έδινε 404.
  // Τελευταίος στον κατάλογο επίτηδες: ο σύνδεσμος «Θέμα» κάθε οδηγού δείχνει
  // στον ΠΡΩΤΟ κόμβο του και δεν αλλάζει.
  {
    slug: TENANTS_SLUG,
    label: 'Για ενοικιαστές',
    title: 'Για ενοικιαστές: αύξηση ενοικίου, επιστροφή, ρεύμα',
    desc: 'Αν νοικιάζεις σπίτι, δες πόσο αυξάνεται το ενοίκιο, πότε επιστρέφεται η εγγύηση, ποιος παίρνει επιστροφή ενοικίου και ποιο ρεύμα συμφέρει.',
    topic: 'enoikia',
    guides: [
      '/odigos/eggyisi-enoikiou',
      '/odigos/koinoxrista-polykatoikias',
      '/odigos/protokollo-paradosis-paralavis-misthiou',
      '/odigos/poios-plironei-episkevi',
      '/odigos/apodeixi-enoikiou',
      '/odigos/epistrofi-enoikiou',
      '/odigos/enoikio-meso-trapezas',
      '/odigos/telos-topikis-anaptyxis',
    ],
    tools: ['/anaprosarmogi-enoikiou', '/sygkrisi-timologion-revmatos'],
    rules: ['rent-rebate', 'rent-adjustment-cap', 'lease-declaration', 'civil-lease', 'building-charges', 'lease-return-order', 'bed-letting-fine'],
    updated: '2027-01-02',
  },
];

/** Η δημόσια διεύθυνση ενός κόμβου. */
export const hubPath = (h: Pick<TopicHub, 'slug'>): string => `${HUB_ROOT}/${h.slug}`;

/** Η εσωτερική διεύθυνση ενός κόμβου στον διανομέα του /en. */
export const hubInternal = (h: Pick<TopicHub, 'slug'>): string => `${HUB_INTERNAL}/${h.slug}`;

/** Ο κόμβος ενός slug, ή `undefined`. */
export const hubBySlug = (slug: string): TopicHub | undefined => HUBS.find(h => h.slug === slug);

/** Οι κόμβοι στους οποίους ανήκει ένας οδηγός, για τον σύνδεσμο «Θέμα» στην κεφαλίδα του. */
export const hubsOfGuide = (href: string): TopicHub[] => HUBS.filter(h => h.guides.includes(href));

// ═══ Η ΜΕΘΟΔΟΛΟΓΙΑ: ΠΩΣ ΒΓΑΙΝΟΥΝ ΟΙ ΑΡΙΘΜΟΙ ═════════════════════════════════
// Ζει δίπλα στους κόμβους γιατί αποδίδεται με τον ίδιο τρόπο (επανεγγραφή στον
// διανομέα του /en) και τη διαβάζουν οι ίδιοι αναγνώστες: χάρτης και /llms.txt.

/** Η δημόσια διεύθυνση της σελίδας μεθοδολογίας. */
export const METHOD_PATH = '/methodologia';

/** Η εσωτερική της διεύθυνση στον διανομέα του /en (next.config.ts). */
export const METHOD_INTERNAL = '/en/_methodologia';

/** Το όνομά της στον χάρτη, στο υποσέλιδο και στη διαδρομή. */
export const METHOD_LABEL = 'Πώς υπολογίζουμε';
