// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΟΔΗΓΟΙ, ΓΡΑΜΜΕΝΟΙ ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Ο κατάλογος τροφοδοτεί την κεντρική σελίδα /odigos, τον χάρτη ιστότοπου
// (ημερομηνία τροποποίησης), τους «Σχετικούς οδηγούς» και την ημερομηνία που
// τυπώνει και δηλώνει κάθε οδηγός. Ένας οδηγός που ενημερώνεται αλλάζει ΕΔΩ το
// `updated` και το βλέπουν μαζί ο αναγνώστης, η μηχανή αναζήτησης και ο χάρτης.
//
// Ο ΦΥΛΑΚΑΣ guard-guide-updated το δένει με το περιεχόμενο. Αλλαξες σελίδα
// οδηγού; Αλλαξε εδώ το `updated` και τρέξε `npm run guides:stamp`. Αν η
// αλλαγή δεν έχει ουσία για τον αναγνώστη (καλωδίωση, ύφος), κράτα την
// ημερομηνία με `npm run guides:stamp -- --keep-date=<οδηγός>` και γράψε στο
// PR γιατί.
//
// Το υποσέλιδο κρατά τη δική του λίστα επίτηδες: εκεί η σειρά ακολουθεί τη
// στήλη των υπολογισμών και το guard-public-routes διαβάζει τις διαδρομές του.
// ═══════════════════════════════════════════════════════════════════════════
import { RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_TO } from '@/lib/accounting/renovation39b';

import { RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { feWhole, fpRate, grDateOf } from '@/lib/core/format';
import { COMMERCIAL_RENT_CAP_2026, COMMERCIAL_RENT_CAP_2027 } from '@/lib/documents/rentCap';
import type { TopicId } from '@/lib/core/topics';
import { E9_CORRECTIONS } from '@/lib/guides/e9Corrections';

// Η κλίμακα της περιγραφής βγαίνει από την κλίμακα που υπολογίζει: «15 / 25 /
// 35 / 45%», το όριο του τελευταίου κλιμακίου και η τεκμαρτή έκπτωση.
const RENT_SCALE = RENTAL_TAX_BRACKETS_2026.map(b => Math.round(b.rate * 100)).join(' / ') + '%';
const RENT_TOP_FROM = RENTAL_TAX_BRACKETS_2026[RENTAL_TAX_BRACKETS_2026.length - 1].from;

/** Το θέμα του οδηγού: τα ίδια θέματα με τον κόμβο των εργαλείων (lib/core/topics.ts). */
export type GuideTopic = TopicId;

export type Guide = {
  href: string;
  kicker: string;
  title: string;
  desc: string;
  /** Ημέρα πρώτης δημοσίευσης (ISO), από το ιστορικό του αρχείου. */
  published: string;
  /** Ημέρα τελευταίας ουσιαστικής αλλαγής περιεχομένου (ISO). */
  updated: string;
  /**
   * Ημέρα που ελέγχθηκαν οι πηγές του οδηγού στο κείμενο του νόμου ή της ΑΑΔΕ
   * (ISO), ή `null`. Η κεφαλίδα του οδηγού (`GuideUpdated`) την τυπώνει ΜΟΝΟ
   * όταν υπάρχει· δεν σημαίνει έλεγχο από δικηγόρο ή λογιστή.
   */
  checkedAt?: string | null;
  /**
   * Τα δημόσια εργαλεία (lib/core/publicTools) στα οποία ανήκει ο οδηγός. Από
   * εδώ βγαίνουν ΚΑΙ οι δύο κατευθύνσεις: το εργαλείο δείχνει τους οδηγούς του
   * (`guidesForTool`) και οι «Σχετικοί οδηγοί» προτιμούν όσους μοιράζονται
   * εργαλείο. Το guides.test.ts ελέγχει ότι κάθε εργαλείο έχει οδηγό.
   */
  tools: readonly string[];
  /**
   * Η ΟΜΑΔΑ ΤΟΥ ΣΤΟΝ ΚΟΜΒΟ /odigos (27.10.2026). Ο κόμβος ήταν μία λίστα καρτών
   * χωρίς κείμενο· τώρα χωρίζεται σε θέματα, το καθένα με την εισαγωγή του και
   * τους υπολογιστές του (app/odigos/page.tsx, lib/core/topics.ts). Υποχρεωτικό, ώστε
   * νέος οδηγός να μη μένει εκτός ομάδας χωρίς να το πει ο μεταγλωττιστής.
   */
  topic: GuideTopic;
  /**
   * Η ΝΟΜΙΚΗ ΒΑΣΗ ΣΤΗΝ ΚΕΦΑΛΙΔΑ (17/11/2026). Οι κανόνες του οδηγού στο μητρώο
   * ισχύος (lib/legal/validity.ts). Από εκεί η κεφαλίδα (`GuideUpdated`) γράφει
   * την πηγή (ΦΕΚ, ΑΑΔΕ) και τον παλαιότερο ανθρώπινο έλεγχό τους, χωρίς να
   * γράψει τίποτα με το χέρι. Υποχρεωτικό, ώστε νέος οδηγός να το δηλώσει· το
   * guides.test.ts ελέγχει ότι κάθε id υπάρχει στο μητρώο.
   */
  rules: readonly string[];
  /**
   * ΟΔΗΓΟΣ ΕΚΤΟΣ ΚΑΤΑΛΟΓΟΥ, με την αιτία του. Η σελίδα του απαντά σε όποιον
   * έχει τη διεύθυνση, αλλά καμία άλλη σελίδα δεν τον δείχνει: ούτε ο κόμβος
   * /odigos, ούτε οι «Σχετικοί οδηγοί», ούτε το εργαλείο του, ούτε το /llms.txt.
   * Από εδώ περνούν όλα μέσα από το `LISTED_GUIDES` και το `listed`· το
   * guard-unlisted-guides κοκκινίζει σε σύνδεσμο προς αυτόν από οποιαδήποτε
   * άλλη σελίδα.
   *
   * ΟΥΤΕ ΧΑΡΤΗΣ ΟΥΤΕ ΕΥΡΕΤΗΡΙΟ (27.10.2026). Ως τώρα ο χάρτης ιστότοπου τον
   * κρατούσε και η σελίδα δεν έλεγε `noindex`: η Google είχε στο ευρετήριο
   * σελίδα που ο κόμβος έκρυβε και που περίμενε νομικό έλεγχο. Ο χάρτης
   * (app/sitemap.ts) διαβάζει πλέον το `LISTED_GUIDES` και τα μεταδεδομένα
   * (app/publicMetadata.ts) το `HIDDEN_GUIDES` του app/odigos/hidden.ts, που το
   * guides.test.ts κρατά ίδιο με τους οδηγούς με `unlisted`.
   */
  unlisted?: string;
};

export const GUIDES: readonly Guide[] = [
  {
    href: '/odigos/forologia-enoikion-2026',
    kicker: 'Ενοίκια',
    title: 'Φορολογία ενοικίων 2026',
    desc: `Η κλίμακα ${RENT_SCALE} (όριο ${feWhole(RENT_TOP_FROM)}), η τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)} και η `
        + 'προϋπόθεση της τραπεζικής είσπραξης, με παραδείγματα σε ευρώ.',
    published: '2026-09-21',
    updated: '2027-01-01',
    tools: ['/ypologismos-forou-enoikion', '/symplirosi-e2', '/kathari-apodosi'],
    topic: 'enoikia',
    rules: ['rental-brackets', 'presumptive-deduction', 'vacant-rental-exemption'],
  },
  {
    href: '/odigos/airbnb-takk-2026',
    kicker: 'Βραχυχρόνια',
    // ΤΟ ΕΤΟΣ ΤΟΥ ΤΙΤΛΟΥ (01/01/2027). Τα ποσά του άρθρου 44 ν. 5177/2025 δεν έχουν
    // λήξη: ίδια το 2026 και το 2027. Η διεύθυνση δεν αλλάζει.
    title: 'Φορολογία Airbnb 2027',
    // Η ΠΕΡΙΓΡΑΦΗ ΤΗΣ ΣΕΛΙΔΑΣ, ΙΔΙΑ ΚΑΙ ΣΤΗΝ ΚΑΡΤΑ (05.10.2026): το κείμενο v2
    // ανοίγει με το τέλος ανθεκτικότητας και την αλλαγή της 1ης Νοεμβρίου.
    desc: 'Πόσο είναι το τέλος ανθεκτικότητας ανά διανυκτέρευση το 2027, καλοκαίρι και χειμώνα, '
        + 'πώς δηλώνεται στο myAADE και πώς φορολογείται το εισόδημα από Airbnb.',
    published: '2026-09-21',
    updated: '2027-01-01',
    tools: ['/vraxyxronia-i-makroxronia'],
    topic: 'enoikia',
    rules: ['climate-levy', 'municipal-accommodation-tax', 'str-registry', 'rental-brackets'],
  },
  // Η ΔΗΛΩΣΗ ΜΙΣΘΩΣΗΣ (22/12/2026, πέμπτο κύμα, πιο κάτω) μπαίνει εδώ, πριν από
  // τον οδηγό ΑΜΑ: στη σειρά του κύκλου των «Σχετικών οδηγών» ο ΑΜΑ έπεφτε στους
  // δύο συνδέσμους από άλλους οδηγούς, κάτω από το ελάχιστο του guides.test.ts.
  {
    href: '/odigos/dilosi-misthosis-taxisnet',
    kicker: 'Ενοίκια',
    // ΤΟ myAADE ΣΤΟΝ ΤΙΤΛΟ (27/12/2026). Η εφαρμογή της ΑΑΔΕ λέγεται πια myAADE και
    // ο κόσμος τη γράφει με τα δύο ονόματα· ο τίτλος έλεγε μόνο «Taxisnet». Η
    // διεύθυνση δεν αλλάζει.
    title: 'Δήλωση μίσθωσης στο myAADE (Taxisnet): προθεσμία, αλλαγή και\u00a0λύση',
    desc: 'Η δήλωση πληροφοριακών στοιχείων μίσθωσης στο myAADE: ποιος την κάνει, τι χρειάζεται, '
        + 'η προθεσμία, η τροποποίηση, η σιωπηρή παράταση, η λύση και η αποδοχή του ενοικιαστή.',
    published: '2026-12-22',
    updated: '2027-01-02',
    tools: ['/symplirosi-e2', '/ypologismos-forou-enoikion'],
    topic: 'enoikia',
    rules: ['guide-lease-pol1162', 'lease-declaration', 'info-declaration-fine'],
  },
  {
    href: '/odigos/vraxyxronia-ama-prodiagrafes-2026',
    kicker: 'Βραχυχρόνια',
    title: 'Βραχυχρόνια μίσθωση 2027: ΑΜΑ, αναστολή και προδιαγραφές',
    desc: 'Η αναστολή εγγραφών στο κέντρο της Αθήνας, γιατί ο ΑΜΑ δεν μεταβιβάζεται, '
        + 'οι προδιαγραφές ασφαλείας και τα πρόστιμα.',
    published: '2026-09-27',
    // ΕΠΑΛΗΘΕΥΣΗ 27/10/2026, ΕΓΚΡΙΣΗ ΙΔΙΟΚΤΗΤΗ. Ήταν εκτός καταλόγου από 13/10/2026
    // και περίμενε την υπογραφή της Legal. Κάθε ισχυρισμός ελέγχθηκε στο ΦΕΚ ή σε
    // επίσημη πηγή, δύο πρόστιμα και η διαγραφή σε μεταβίβαση διορθώθηκαν και
    // βγήκαν όσα δεν βρέθηκαν σε επίσημη πηγή. Ο πίνακας ελέγχου στο σχόλιο της
    // σελίδας και στο PR. Χωρίς `unlisted` ο οδηγός ξαναμπαίνει παντού μόνος του:
    // κόμβος, «Σχετικοί οδηγοί», εργαλείο, χάρτης και ευρετήριο. Μπήκε δίπλα στον
    // οδηγό Airbnb, το ίδιο θέμα: στη θέση του δεύτερου κύματος ο κύκλος των
    // «Σχετικών οδηγών» άφηνε τον οδηγό του στεγαστικού με δύο συνδέσμους.
    // 12/11/2026: το τέλος ανθεκτικότητας με το άρθρο 44 ν. 5177/2025 (το 53 ν.
    // 4389/2016 καταργήθηκε) και ο ν. 5073/2023 με τη σωστή ημερομηνία ΦΕΚ.
    updated: '2027-01-01',
    tools: ['/vraxyxronia-i-makroxronia'],
    topic: 'enoikia',
    rules: ['str-registry', 'str-freeze', 'climate-levy'],
  },
  {
    href: '/odigos/pos-ypologizetai-o-enfia',
    kicker: 'ΕΝΦΙΑ',
    title: 'Πώς υπολογίζεται ο ΕΝΦΙΑ',
    desc: 'Ο τύπος από την τιμή ζώνης επί τα τετραγωνικά, οι συντελεστές παλαιότητας '
        + 'και ορόφου, η αυτόματη μείωση ανά αξία και οι απαλλαγές.',
    published: '2026-09-21',
    // 13.10.2026: οι συντελεστές 0,8 και 0,60 των παλιών κτιρίων και το όριο
    // πληθυσμού του μικρού οικισμού («έως» 1.500, 1.700 στα σύνορα).
    // 13.11.2026: σύντομη απάντηση, δύο ακόμη παραδείγματα, νόμοι με σύνδεσμο.
    // 07.12.2026: τα όρια πληθυσμού της απαλλαγής από τον ΕΝΦΙΑ 2027 (2.000 και
    // 2.200, άρθρο 15 ν. 5355/2026).
    updated: '2027-01-02',
    tools: ['/ypologismos-enfia'],
    topic: 'enfia',
    rules: ['enfia-coefficients', 'enfia-thresholds', 'enfia-relief-criteria'],
  },
  {
    href: '/odigos/kathari-apodosi-akinitou',
    kicker: 'Απόδοση',
    title: 'Καθαρή απόδοση ακινήτου',
    desc: 'Από τη μεικτή απόδοση αφαιρούνται ο φόρος στο πραγματικό κλιμάκιο, ο ΕΝΦΙΑ '
        + 'και οι δαπάνες. Τι μένει καθαρό, με παράδειγμα σε ευρώ.',
    published: '2026-09-21',
    updated: '2026-12-27',
    tools: ['/kathari-apodosi', '/ypologismos-stegastikou-daneiou', '/exoda-agoras-akinitou', '/sygkrisi-timologion-revmatos'],
    topic: 'agora',
    rules: ['rental-brackets', 'presumptive-deduction', 'enfia-coefficients'],
  },
  // ── Δεύτερο κύμα (27.09.2026). Κάθε οδηγός γράφεται από δεδομένα που ήδη
  // τρέχουν στην εφαρμογή, με τη νομική βάση τους: lib/tax/greekTaxCalendar.ts
  // για τις προθεσμίες, lib/accounting/updates2026.ts για τις αλλαγές του 2026.
  {
    href: '/odigos/forologikes-prothesmies-idioktiton',
    kicker: 'Προθεσμίες',
    title: 'Φορολογικές προθεσμίες ιδιοκτήτη',
    desc: 'ΕΝΦΙΑ, Ε9, προσυμπληρωμένη δήλωση, Ε1/Ε2 και οι μηνιαίες υποχρεώσεις '
        + 'της βραχυχρόνιας, με ημερομηνία, υπεύθυνο και επίσημη πηγή.',
    published: '2026-09-27',
    updated: '2026-12-27',
    tools: ['/ypologismos-enfia', '/ypologismos-forou-enoikion', '/vraxyxronia-i-makroxronia'],
    topic: 'enfia',
    rules: ['enfia-instalments', 'income-tax-instalments', 'lease-declaration', 'str-registry'],
  },
  {
    href: '/odigos/enoikio-meso-trapezas',
    kicker: 'Ενοίκια',
    title: 'Ενοίκιο μέσω τράπεζας',
    // Η ΕΚΠΤΩΣΗ ΘΕΛΕΙ ΤΡΑΠΕΖΑ, ΤΑ ΜΕΤΡΗΤΑ ΔΕΝ ΑΠΑΓΟΡΕΥΟΝΤΑΙ (20.10.2026): η κάρτα
    // το έγραφε ως γεγονός («εισπράττεται ηλεκτρονικά»), ενώ η παρ. 5 του
    // άρθρου 39 ΚΦΕ είναι όρος για την έκπτωση (lib/billing/greekTax.ts).
    desc: `Από ${grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)} το ενοίκιο κατοικίας πρέπει να εισπράττεται μέσω τράπεζας για να μη χαθεί `
        + `η έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)}. Τι ισχύει για τα εισοδήματα ${FIRST_YEAR_BANK_RECEIPT - 2} και ${FIRST_YEAR_BANK_RECEIPT - 1}.`,
    published: '2026-09-27',
    updated: '2027-01-01',
    tools: ['/ypologismos-forou-enoikion'],
    topic: 'enoikia',
    rules: ['presumptive-deduction', 'rental-brackets'],
  },
  {
    href: '/odigos/plafon-3-emporikes-misthoseis-2026',
    kicker: 'Επαγγελματικές μισθώσεις',
    // Όριο και έτος από τη σταθερά της ειδοποίησης αναπροσαρμογής (20.10.2026).
    title: `Πλαφόν ${fpRate(COMMERCIAL_RENT_CAP_2026.pct)} στις επαγγελματικές μισθώσεις ${COMMERCIAL_RENT_CAP_2026.from.slice(0, 4)} και ${COMMERCIAL_RENT_CAP_2027.from.slice(0, 4)}`,
    desc: 'Ποιες μισθώσεις αφορά το όριο αναπροσαρμογής, ποιες όχι, τι ισχύει στις νέες '
        + 'συμβάσεις και ποιοι εκμισθωτές εξαιρούνται.',
    published: '2026-09-27',
    updated: '2027-01-01',
    tools: ['/anaprosarmogi-enoikiou', '/kathari-apodosi'],
    topic: 'enoikia',
    rules: ['rent-adjustment-cap', 'cpi-index'],
  },
  {
    href: '/odigos/ekptosi-forou-anakainisis',
    kicker: 'Ανακαίνιση',
    title: 'Έκπτωση φόρου για ανακαίνιση',
    desc: `Η μείωση φόρου ισούται με τη δαπάνη, έως ${feWhole(RENO_39B_CAP)} σε ${RENO_39B_YEARS} έτη, `
        + `για δαπάνες έως ${RENO_39B_TO}. Προϋποθέσεις, πληρωμή, υλικά και παράδειγμα.`,
    published: '2026-09-27',
    updated: '2027-01-01',
    tools: ['/ypologismos-ekptosis-anakainisis', '/ypologismos-forou-enoikion', '/kathari-apodosi'],
    topic: 'enfia',
    rules: ['renovation-39b'],
  },
  // ── Τρίτο κύμα (03.10.2026). Από τα ερωτήματα αναζήτησης: ο κόσμος ψάχνει τι
  // ΚΑΝΕΙ με τον ΕΝΦΙΑ (πληρωμή, πιστοποιητικό), όχι πώς
  // υπολογίζεται. Οι δόσεις από το lib/tax/greekTaxCalendar.ts.
  {
    href: '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko',
    kicker: 'ΕΝΦΙΑ',
    title: 'ΕΝΦΙΑ 2026: πληρωμή, δόσεις και πιστοποιητικό',
    desc: 'Πότε λήγει κάθε δόση, πώς γίνεται η πληρωμή στο myAADE και πώς εκδίδεται '
        + 'πιστοποιητικό ΕΝΦΙΑ για πώληση ή γονική παροχή.',
    published: '2026-10-03',
    // 13.11.2026: σύντομη απάντηση κάτω από τον τίτλο, ο Κώδικας με σύνδεσμο.
    updated: '2026-12-31',
    tools: ['/ypologismos-enfia'],
    topic: 'enfia',
    rules: ['enfia-instalments'],
  },
  // ── Τέταρτο κύμα (19.10.2026). Μετά τη ΔΕΘ ο κόσμος ψάχνει «Σπίτι μου 3». Τα
  // όρια του Ι και του ΙΙ από το lib/loans/recommend.ts· του ΙΙΙ από την ΚΥΑ
  // 214590 ΕΞ 2026 (lib/loans/spitiMou3.ts), από 22/12/2026.
  {
    href: '/odigos/spiti-mou-3-ti-allazei',
    kicker: 'Στεγαστικό',
    title: 'Σπίτι μου ΙΙΙ: τι ίσχυε και τι αλλάζει',
    desc: 'Οι όροι του Σπίτι μου ΙΙΙ από την ΚΥΑ στο ΦΕΚ, άρθρο προς άρθρο, '
        + 'δίπλα στα όρια του Σπίτι μου Ι και ΙΙ και τι μένει ως την έναρξη.',
    published: '2026-10-19',
    updated: '2027-01-01',
    tools: ['/ypologismos-stegastikou-daneiou', '/exoda-agoras-akinitou'],
    topic: 'agora',
    rules: ['loan-program-income-limits', 'spiti-mou-3'],
  },
  {
    href: '/odigos/eggyisi-enoikiou',
    kicker: 'Ενοίκια',
    title: 'Εγγύηση ενοικίου: πόση είναι και πότε επιστρέφεται',
    desc: 'Τι ισχύει για το ποσό και την επιστροφή, τι μπορεί να κρατήσει ο ιδιοκτήτης και τι όχι. '
        + 'Με υπολογισμό, όρο για το μισθωτήριο και έτοιμο αίτημα.',
    published: '2026-12-30',
    updated: '2027-01-02',
    tools: ['/anaprosarmogi-enoikiou'],
    topic: 'enoikia',
    rules: ['civil-lease'],
  },
  // Η «οριστικοποίηση ενφια» είναι το ερώτημα με τις περισσότερες εμφανίσεις
  // (Search Console, 31/12/2026)· ως τότε την απαντούσε μια ενότητα του οδηγού πληρωμής.
  {
    href: '/odigos/oristikopoiisi-enfia',
    kicker: 'ΕΝΦΙΑ',
    title: 'Οριστικοποίηση ΕΝΦΙΑ: τι είναι, ποιος την κάνει και πότε',
    desc: 'Την κάνει ο συμβολαιογράφος την ώρα του συμβολαίου. Εσύ εκδίδεις μόνο '
        + 'το πιστοποιητικό στο myAADE. Βήματα, ισχύς και οφειλές.',
    published: '2026-12-31',
    updated: '2027-01-01',
    tools: ['/ypologismos-enfia', '/exoda-agoras-akinitou'],
    topic: 'enfia',
    rules: ['property-register-e9', 'info-declaration-fine'],
  },
  // ── Πέμπτο κύμα (22/12/2026). Τα έξι θέματα (η δήλωση μίσθωσης πιο πάνω, πριν από τον ΑΜΑ) που ψάχνει συχνότερα ο ιδιοκτήτης
  // και δεν είχαν οδηγό. Οι αριθμοί ζουν στο lib/guides/**, με το άρθρο δίπλα σε
  // κάθε τιμή· οι πηγές στο lib/guides/sources.ts. Χωρίς `page.tsx`: τους
  // αποδίδει ο διανομέας του /en (app/odigos/GuideDoc.tsx, `GUIDE_INTERNAL`).
  // Οι περιγραφές μένουν χωρίς αριθμούς επίτηδες: ο κατάλογος φορτώνεται σε
  // κάθε εργαλείο και στο /llms.txt. Μια εισαγωγή από το lib/guides θα τον
  // βάραινε σε όλα.
  {
    href: '/odigos/epistrofi-enoikiou',
    kicker: 'Ενοίκια',
    title: 'Επιστροφή ενοικίου: ποιος τη δικαιούται, πότε και πόση',
    desc: 'Ποιος παίρνει την επιστροφή ενοικίου, με ποια όρια εισοδήματος και περιουσίας, '
        + 'πόση είναι και πότε πληρώνεται.',
    published: '2026-12-22',
    updated: '2027-01-01',
    tools: ['/anaprosarmogi-enoikiou', '/ypologismos-forou-enoikion'],
    topic: 'enoikia',
    rules: ['rent-rebate', 'guide-lease-pol1162'],
  },
  {
    href: '/odigos/timi-zonis-antikeimeniki-axia',
    kicker: 'ΕΝΦΙΑ',
    title: 'Τιμή ζώνης και αντικειμενική αξία: πώς τη βρίσκω',
    desc: 'Η τιμή ζώνης είναι η τιμή ανά τ.μ. της περιοχής· με τους συντελεστές βγαίνει η αντικειμενική '
        + 'αξία. Πού τη βρίσκεις και πώς αμφισβητείται.',
    published: '2026-12-22',
    updated: '2026-12-28',
    tools: ['/ypologismos-enfia', '/exoda-agoras-akinitou'],
    topic: 'enfia',
    rules: ['property-register-e9', 'enfia-coefficients'],
  },
  {
    href: '/odigos/e9-dilosi-stoixeion-akiniton',
    kicker: 'ΕΝΦΙΑ',
    title: 'Ε9: τι είναι, πότε υποβάλλεται και πώς διορθώνεται',
    desc: 'Στο Ε9 δηλώνεις τα ακίνητά σου στην ΑΑΔΕ και από αυτό βγαίνει ο ΕΝΦΙΑ. '
        + 'Πότε υποβάλλεται μετά από αγορά ή κληρονομιά και πώς διορθώνεται.',
    published: '2026-12-22',
    updated: '2026-12-29',
    tools: ['/ypologismos-enfia'],
    topic: 'enfia',
    rules: ['property-register-e9', 'info-declaration-fine', 'e9-corrections-2014-2026', 'enfia-coefficients'],
  },
  {
    href: '/odigos/goniki-paroxi-akinitou',
    kicker: 'Μεταβίβαση',
    title: 'Γονική παροχή ακινήτου: φόρος, αφορολόγητο και διαδικασία',
    desc: 'Πόσος φόρος βγαίνει σε γονική παροχή και δωρεά ακινήτου, το αφορολόγητο ποσό, '
        + 'η απαλλαγή πρώτης κατοικίας και τα βήματα ως το συμβόλαιο, με παράδειγμα.',
    published: '2026-12-22',
    updated: '2026-12-27',
    tools: ['/exoda-agoras-akinitou', '/ypologismos-enfia'],
    topic: 'agora',
    rules: ['inheritance-gift-tax', 'property-register-e9'],
  },
  {
    href: '/odigos/klironomia-akinitou',
    kicker: 'Μεταβίβαση',
    title: 'Κληρονομιά ακινήτου: φόρος, αποδοχή και προθεσμίες',
    desc: 'Ο φόρος κληρονομιάς ανά κατηγορία συγγένειας, η απαλλαγή πρώτης κατοικίας, '
        + 'η αποδοχή ή αποποίηση, η ευθύνη για τα χρέη και οι προθεσμίες.',
    published: '2026-12-22',
    updated: '2026-12-29',
    tools: ['/ypologismos-enfia', '/exoda-agoras-akinitou'],
    topic: 'agora',
    rules: ['inheritance-gift-tax', 'inheritance-renunciation', 'property-register-e9'],
  },
  // ── Αγοραστές και ιδιοκτήτες εκτός Ελλάδας (22.12.2026), από τον ίδιο
  // διανομέα με τους υπόλοιπους (app/odigos/GuideDoc.tsx).
  {
    href: '/odigos/akinito-stin-ellada-apo-to-exoteriko',
    kicker: 'Εξωτερικό',
    title: 'Κάτοικος εξωτερικού με ακίνητο στην Ελλάδα',
    desc: 'ΑΦΜ, ΕΝΦΙΑ, φόρος ενοικίων και προθεσμίες για όποιον ζει εκτός Ελλάδας, με την πηγή κάθε κανόνα.',
    published: '2026-12-22',
    updated: '2026-12-30',
    tools: ['/ypologismos-enfia', '/ypologismos-forou-enoikion', '/exoda-agoras-akinitou'],
    topic: 'enfia',
    rules: ['enfia-coefficients', 'enfia-instalments', 'rental-brackets', 'transfer-tax'],
  },
  // ── Έκτο κύμα (27/12/2026). Τα δύο έγγραφα της μίσθωσης που ψάχνουν ο
  // ενοικιαστής, ο φοιτητής και ο ιδιοκτήτης και δεν είχαν οδηγό: το πρωτόκολλο
  // παράδοσης και η απόδειξη ενοικίου, με υπόδειγμα προς αντιγραφή. Η βάση τους
  // είναι ο Αστικός Κώδικας (lib/guides/leaseCivil.ts, κανόνας `civil-lease` του
  // μητρώου ισχύος), μαζί με τη δήλωση της λύσης και την τραπεζική είσπραξη.
  // Η ΘΕΣΗ ΤΟΥΣ ΣΤΟΝ ΚΑΤΑΛΟΓΟ: πριν από τον τελευταίο οδηγό, με αυτή τη σειρά. Από
  // τη σειρά βγαίνει ο κύκλος των «Σχετικών οδηγών»· δίπλα στην επιστροφή ενοικίου
  // και στο Ε9 δύο οδηγοί έπεφταν στους δύο συνδέσμους, κάτω από το ελάχιστο του
  // guides.test.ts. Στον κόμβο η σειρά τους είναι του `GUIDE_GROUPS`.
  // Η ΔΙΟΡΘΩΣΗ ΤΟΥ Ε9 (27/12/2026): μόνο η τροποποιητική, τα λάθος τετραγωνικά, τα
  // έτη πίσω και ο ΕΝΦΙΑ. Τι είναι το Ε9 και πότε υποβάλλεται μένει στον οδηγό του
  // Ε9, ώστε οι δύο να μην απαντούν στο ίδιο ερώτημα.
  {
    href: '/odigos/diorthosi-e9',
    kicker: 'ΕΝΦΙΑ',
    // Τα έτη από τη σταθερά του άρθρου 17 παρ. 6 του Κώδικα Φορολογίας Περιουσίας
    // (lib/guides/e9Corrections.ts, αρχείο χωρίς εισαγωγές: δεν βαραίνει τον κατάλογο).
    title: `Διόρθωση Ε9: λάθος τετραγωνικά, ΕΝΦΙΑ και έτη ${E9_CORRECTIONS.fromYear}–${E9_CORRECTIONS.toYear} χωρίς πρόστιμα`,
    desc: `Πώς διορθώνεται λάθος στο Ε9, τι ισχύει για λάθος τετραγωνικά και τον ΕΝΦΙΑ και ποια διόρθωση των ετών ${E9_CORRECTIONS.fromYear} έως ${E9_CORRECTIONS.toYear} `
        + 'γίνεται χωρίς τόκους και πρόστιμα.',
    published: '2026-12-27',
    updated: '2027-01-01',
    tools: ['/ypologismos-enfia'],
    topic: 'enfia',
    rules: ['e9-corrections-2014-2026', 'info-declaration-fine', 'property-register-e9', 'enfia-coefficients'],
  },
  {
    href: '/odigos/koinoxrista-polykatoikias',
    kicker: 'Ενοίκια',
    title: 'Κοινόχρηστα: ποιος πληρώνει τι',
    desc: 'Ποιος πληρώνει καθαριότητα, θέρμανση, ανελκυστήρα και αποθεματικό, πώς βγαίνουν τα χιλιοστά '
        + 'και τι οφείλει ένα κλειστό διαμέρισμα.',
    published: '2026-12-30',
    updated: '2027-01-02',
    tools: ['/kathari-apodosi'],
    topic: 'enoikia',
    rules: ['building-charges', 'civil-lease'],
  },
  {
    href: '/odigos/poios-plironei-episkevi',
    kicker: 'Ενοίκια',
    title: 'Χάλασε κάτι στο ενοικιαζόμενο. Ποιος πληρώνει;',
    desc: 'Θερμοσίφωνας, υδραυλικά, υγρασία, σπασμένο τζάμι: ποιος πληρώνει κάθε ζημιά, '
        + 'τι κάνεις αν δεν απαντά ο ιδιοκτήτης και έτοιμα μηνύματα.',
    published: '2027-01-02',
    updated: '2027-01-02',
    tools: ['/anaprosarmogi-enoikiou'],
    topic: 'enoikia',
    rules: ['civil-lease'],
  },
  {
    href: '/odigos/apo-tin-aggelia-sto-misthotirio',
    kicker: 'Ενοίκια',
    title: 'Από την αγγελία στο μισθωτήριο: τα βήματα με τη σειρά',
    desc: 'Νοικιάζεις το ακίνητό σου; Ενεργειακό πιστοποιητικό, αγγελία, συμφωνητικό, εγγύηση, '
        + 'δήλωση μίσθωσης και πρώτο ενοίκιο, με λίστα για αντιγραφή.',
    published: '2027-01-02',
    updated: '2027-01-02',
    tools: ['/ypologismos-forou-enoikion', '/kathari-apodosi'],
    topic: 'enoikia',
    rules: ['lease-declaration', 'guide-lease-pol1162', 'civil-lease', 'presumptive-deduction'],
  },
  {
    href: '/odigos/apodeixi-enoikiou',
    kicker: 'Ενοίκια',
    title: 'Απόδειξη ενοικίου: πότε χρειάζεται, τι γράφει και υπόδειγμα',
    desc: 'Πότε ζητά ο ενοικιαστής απόδειξη ενοικίου, τι γράφει, τι ισχύει όταν το ενοίκιο '
        + 'πληρώνεται μέσω τράπεζας και ένα υπόδειγμα προς αντιγραφή.',
    published: '2026-12-27',
    updated: '2026-12-27',
    tools: ['/ypologismos-forou-enoikion', '/anaprosarmogi-enoikiou'],
    topic: 'enoikia',
    rules: ['civil-lease', 'presumptive-deduction'],
  },
  {
    href: '/odigos/protokollo-paradosis-paralavis-misthiou',
    kicker: 'Ενοίκια',
    title: 'Πρωτόκολλο παράδοσης και παραλαβής μισθίου, με υπόδειγμα',
    desc: 'Τι γράφει το πρωτόκολλο παράδοσης και παραλαβής μισθίου και τι προσέχουν '
        + 'ενοικιαστής και ιδιοκτήτης, με υπόδειγμα για έναρξη και λήξη.',
    published: '2026-12-27',
    updated: '2027-01-02',
    tools: ['/anaprosarmogi-enoikiou'],
    topic: 'enoikia',
    rules: ['civil-lease', 'guide-lease-pol1162'],
  },
  {
    href: '/odigos/o-enoikiastis-den-plironei',
    kicker: 'Ενοίκια',
    title: 'Ο ενοικιαστής δεν πληρώνει: τι κάνεις βήμα βήμα',
    desc: 'Εξώδικο, διαταγή απόδοσης και έξωση με τη σειρά τους. Οι νωρίτερες ημερομηνίες, '
        + 'το κόστος και πώς δεν φορολογούνται τα απλήρωτα ενοίκια.',
    published: '2026-12-28',
    updated: '2027-01-01',
    tools: ['/ypologismos-forou-enoikion', '/symplirosi-e2'],
    topic: 'enoikia',
    rules: ['lease-return-order', 'civil-lease'],
  },
  {
    href: '/odigos/telos-topikis-anaptyxis',
    kicker: 'Δημοτικά τέλη',
    title: 'Τέλος Τοπικής Ανάπτυξης: ποιος το πληρώνει και πόσο',
    desc: 'Το ΤΑΠ και ο φόρος ηλεκτροδοτούμενων χώρων γίνονται ένα τέλος. '
        + 'Ποιος το πληρώνει στη μίσθωση, πόσο είναι και ποιος απαλλάσσεται.',
    published: '2026-12-28',
    updated: '2027-01-01',
    tools: ['/kathari-apodosi', '/sygkrisi-timologion-revmatos'],
    topic: 'enfia',
    rules: ['local-development-levy'],
  },
  {
    href: '/odigos/foros-metavivasis-agorastes-ektos-ee-2027',
    kicker: 'Αγορά',
    title: 'Φόρος μεταβίβασης για αγοραστές εκτός ΕΕ',
    desc: 'Ο αυξημένος φόρος μεταβίβασης κατοικίας για φορολογικούς κατοίκους εκτός ΕΕ/ΕΟΧ: από πότε, '
        + 'ποιους αφορά, η εξαίρεση του άρθρου 42 και παραδείγματα σε ευρώ.',
    published: '2026-12-22',
    updated: '2026-12-27',
    tools: ['/exoda-agoras-akinitou'],
    topic: 'agora',
    rules: ['transfer-tax'],
  },
];

/** Ο οδηγός μπαίνει σε κόμβο, σχετικούς και εργαλεία (δες `unlisted`). */
const listed = (g: Guide): boolean => !g.unlisted;

/**
 * ΟΙ ΟΜΑΔΕΣ ΤΟΥ ΚΟΜΒΟΥ /odigos, ΜΕ ΒΑΣΗ ΤΗΝ ΚΑΤΑΣΤΑΣΗ ΤΟΥ ΑΝΑΓΝΩΣΤΗ (27/12/2026).
 * Ο κόμβος έδειχνε τρεις ομάδες ανά θέμα, με τους οδηγούς στη σειρά που γράφτηκαν:
 * ο ενοικιαστής και ο φοιτητής δεν έβρισκαν τον εαυτό τους, το Ε9 και η τιμή ζώνης
 * έρχονταν μετά τον ΕΝΦΙΑ που τροφοδοτούν και η γονική παροχή ήταν «αγορά». Εδώ
 * κάθε ομάδα είναι μια κατάσταση («νοικιάζω σπίτι», «έχω ακίνητο») και η σειρά μέσα
 * της είναι η σειρά που τα χρειάζεται κάποιος.
 *
 * Η σειρά του `GUIDES` ΔΕΝ αλλάζει: από αυτήν βγαίνει ο κύκλος των «Σχετικών
 * οδηγών», το /llms.txt και η ροή. Το `topic` μένει για τον κόμβο των εργαλείων και
 * τον αγγλικό κόμβο. Τα τρία παλιά `id` (`thema-enoikia`, `thema-enfia`,
 * `thema-agora`) μένουν, γιατί ο κόμβος /ergaleia δείχνει σε αυτά. Κάθε οδηγός του
 * καταλόγου ανήκει σε ΑΚΡΙΒΩΣ μία ομάδα: το guides.test.ts το ελέγχει και η σελίδα
 * σταματά το build αλλιώς.
 */
export const GUIDE_GROUPS: readonly { id: string; title: string; guides: readonly string[] }[] = [
  { id: 'thema-enoikiastes', title: 'Νοικιάζω σπίτι', guides: [
    '/odigos/eggyisi-enoikiou',
    '/odigos/koinoxrista-polykatoikias',
    '/odigos/protokollo-paradosis-paralavis-misthiou',
    '/odigos/poios-plironei-episkevi',
    '/odigos/apodeixi-enoikiou',
    '/odigos/epistrofi-enoikiou',
    '/odigos/spiti-mou-3-ti-allazei',
  ] },
  { id: 'thema-enoikia', title: 'Νοικιάζω το ακίνητό μου', guides: [
    '/odigos/apo-tin-aggelia-sto-misthotirio',
    '/odigos/o-enoikiastis-den-plironei',
    '/odigos/dilosi-misthosis-taxisnet',
    '/odigos/forologia-enoikion-2026',
    '/odigos/enoikio-meso-trapezas',
    '/odigos/plafon-3-emporikes-misthoseis-2026',
    '/odigos/kathari-apodosi-akinitou',
  ] },
  { id: 'thema-vraxyxronia', title: 'Βραχυχρόνια μίσθωση', guides: [
    '/odigos/vraxyxronia-ama-prodiagrafes-2026',
    '/odigos/airbnb-takk-2026',
  ] },
  { id: 'thema-enfia', title: 'Έχω ακίνητο: Ε9, ΕΝΦΙΑ και προθεσμίες', guides: [
    '/odigos/e9-dilosi-stoixeion-akiniton',
    '/odigos/diorthosi-e9',
    '/odigos/timi-zonis-antikeimeniki-axia',
    '/odigos/pos-ypologizetai-o-enfia',
    '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko',
    '/odigos/oristikopoiisi-enfia',
    '/odigos/telos-topikis-anaptyxis',
    '/odigos/forologikes-prothesmies-idioktiton',
    '/odigos/ekptosi-forou-anakainisis',
  ] },
  { id: 'thema-agora', title: 'Αγορά, οικογένεια και εξωτερικό', guides: [
    '/odigos/foros-metavivasis-agorastes-ektos-ee-2027',
    '/odigos/goniki-paroxi-akinitou',
    '/odigos/klironomia-akinitou',
    '/odigos/akinito-stin-ellada-apo-to-exoteriko',
  ] },
];

/**
 * ΟΙ ΟΔΗΓΟΙ ΠΟΥ ΔΕΙΧΝΟΥΝ ΟΙ ΑΛΛΕΣ ΣΕΛΙΔΕΣ: ο κόμβος /odigos, το πλήθος του
 * «Όλοι οι οδηγοί», το /llms.txt και ο χάρτης ιστότοπου. Το πλήρες `GUIDES`
 * το διαβάζουν μόνο οι κάρτες κοινοποίησης, που δεν είναι σύνδεσμοι.
 */
export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);

/**
 * ΟΙ ΟΔΗΓΟΙ ΕΝΟΣ ΕΡΓΑΛΕΙΟΥ, με τη σειρά του καταλόγου. Μέχρι τις 05/10/2026
 * κάθε εργαλείο έγραφε με το χέρι έναν σύνδεσμο το πολύ και δύο κανέναν· οι
 * έξι από τους δέκα οδηγούς είχαν ένα ως τρία εσωτερικά λινκ.
 */
export function guidesForTool(tool: string): Guide[] {
  return LISTED_GUIDES.filter(g => g.tools.includes(tool));
}

/**
 * ΟΙ «ΣΧΕΤΙΚΟΙ ΟΔΗΓΟΙ» ΤΟΥ ΚΑΘΕΝΟΣ. Πρώτα έως δύο που μοιράζονται εργαλείο
 * ή θέμα (`kicker`) και ό,τι μένει κυκλικά από τον επόμενο στον κατάλογο. Η κυκλική σειρά μοιράζει τους συνδέσμους: με «οι πρώτοι του
 * καταλόγου» οι τελευταίοι οδηγοί δεν τους έπαιρνε σχεδόν κανείς.
 *
 * ΤΟ `exclude` ΚΡΑΤΑ ΕΞΩ ΟΔΗΓΟ ΠΟΥ ΔΕΝ ΠΡΕΠΕΙ ΝΑ ΠΡΟΤΑΘΕΙ ΑΠΟ ΑΥΤΗ ΤΗ ΣΕΛΙΔΑ
 * (05.10.2026). Πρώτη χρήση: ο οδηγός Airbnb δεν έδειχνε τον οδηγό ΑΜΑ όσο
 * εκείνος είχε ανοιχτό P0· έκλεισε στις 07/10/2026 και η εξαίρεση έφυγε. Η
 * θέση που αδειάζει γεμίζει από τον επόμενο του κύκλου, οπότε η κάρτα δεν
 * λείπει. Η σελίδα που εξαιρεί το γράφει με την αιτία της. Ο οδηγός εκτός
 * καταλόγου (`unlisted`) μένει έξω από ΚΑΘΕ σελίδα, χωρίς `exclude`.
 */
export function relatedGuides(current: Guide, max: number, exclude: readonly string[] = []): Guide[] {
  const i = GUIDES.findIndex(g => g.href === current.href);
  const ring = [...GUIDES.slice(i + 1), ...GUIDES.slice(0, Math.max(0, i))]
    .filter(g => listed(g) && g.href !== current.href && !exclude.includes(g.href));
  // Δύο το πολύ από το ίδιο εργαλείο: με όλους, ο οδηγός με τρία εργαλεία
  // έπαιρνε οκτώ συνδέσμους και δύο άλλοι από δύο.
  const near = ring.filter(g => g.tools.some(t => current.tools.includes(t)) || g.kicker === current.kicker).slice(0, 2);
  return [...near, ...ring.filter(g => !near.includes(g))].slice(0, max);
}

/** Ο οδηγός μιας διαδρομής. Άγνωστη διαδρομή είναι σφάλμα γραφής, όχι κενό. */
export function guideAt(href: string): Guide {
  const g = GUIDES.find(x => x.href === href);
  if (!g) throw new Error(`Άγνωστος οδηγός: ${href}`);
  return g;
}

/**
 * Η τελευταία ουσιαστική αλλαγή σε οδηγό του κόμβου: η ημερομηνία του κόμβου
 * /odigos στον χάρτη, που αλλάζει όταν αλλάζει κάτι από όσα δείχνει.
 */
export const GUIDES_UPDATED: string = LISTED_GUIDES.map(g => g.updated).sort().at(-1)!;

/** Το όνομα της κάρτας κοινοποίησης του οδηγού στο /og/<slug> (app/og/share.ts). */
export function guideSlug(g: Guide): string {
  return `odigos-${g.href.split('/').pop()}`;
}

/**
 * Η εικόνα κοινοποίησης του οδηγού. Τη διαβάζει το δομημένο σχήμα, ώστε το
 * άρθρο να δείχνει την ίδια κάρτα με την κοινοποίηση.
 */
export function guideShareImageUrl(g: Guide): string {
  return `/og/${guideSlug(g)}`;
}
