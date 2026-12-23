// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΒΟΗΘΟΙ ΕΡΕΥΝΑΣ: ΜΟΝΤΕΛΑ, ΤΙΜΕΣ, ΟΡΙΑ ΚΑΙ ΘΕΜΑΤΑ, ΣΕ ΕΝΑ ΣΗΜΕΙΟ
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη 29/11/2026: βοηθοί έρευνας με κλειδί Console, όριο 33$/μήνα
// στο Console και 30$/μήνα στον δικό μας κώδικα. Τα τρία ξεχωριστά νούμερα δεν
// είναι πλεονασμός: το Console κόβει το κλειδί, ο κώδικας κόβει την εκτέλεση
// πριν φτάσει εκεί, ώστε το κλειδί να μη μείνει ποτέ κομμένο στη μέση του μήνα.
//
// Οι τιμές ανά token είναι οι δημοσιευμένες τιμές λίστας του API (Νοέμβριος
// 2026). Αν αλλάξουν, αλλάζουν ΕΔΩ και τα τεστ του κόστους το δείχνουν.
// ═══════════════════════════════════════════════════════════════════════════

/** Ο δικός μας μηνιαίος φραγμός. Το Console κόβει στα 33. */
export const MONTHLY_CAP_USD = 30;

/**
 * ΣΚΛΗΡΟ ΑΝΩΤΑΤΟ ΑΝΑ ΕΚΤΕΛΕΣΗ, όποιο κι αν είναι το θέμα. Η δεύτερη δοκιμή
 * (30/11/2026) κόστισε 1,0411$ για μία καθημερινή εκτέλεση: επί 30 ημέρες
 * περνούσε μόνη της το όριο του μήνα. Με 0,60$ ο χειρότερος μήνας (κάθε
 * εκτέλεση στο όριό της) μένει κάτω από 20$· το τεστ το ελέγχει.
 */
export const RUN_HARD_CAP_USD = 0.6;

/**
 * ΑΝΑΚΤΗΣΗ ΤΟΥ ΧΑΜΕΝΟΥ ΧΡΟΝΟΥ (`--since`), το πολύ 60 ημέρες πίσω. Η δεύτερη
 * δοκιμή βρήκε τον ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026) μόνο από δευτερογενείς
 * πηγές. Από την επόμενη μέρα ήταν «παλαιότερα του παραθύρου» των τριών
 * ημερών και καμία εκτέλεση δεν θα τον ξανάβλεπε. Πέρα από 60 ημέρες, ό,τι
 * χάθηκε το πιάνουν οι λήξεις του μητρώου ισχύος, όχι η αναζήτηση.
 */
export const MAX_CATCHUP_DAYS = 60;

/**
 * Πόσα tokens φέρνει μια ανάκτηση σελίδας. Ενα ΦΕΚ είναι εκατοντάδες σελίδες·
 * χωρίς όριο, μία ανάκτηση γεμίζει το πλαίσιο και την ξαναδιαβάζει κάθε γύρος
 * του βρόχου. Η σάρωση χρειάζεται μόνο να ΕΝΤΟΠΙΣΕΙ· η επαλήθευση χρειάζεται το
 * απόσπασμα, γι' αυτό παίρνει περισσότερα.
 */
export const SCAN_FETCH_TOKENS = 4000;
export const VERIFY_FETCH_TOKENS = 4000;

/**
 * ΤΟ ΧΕΙΡΟΤΕΡΟ ΜΙΑΣ ΑΝΑΖΗΤΗΣΗΣ, ΜΕΤΡΗΜΕΝΟ. Στο run 46390028650 μία κλήση
 * επαλήθευσης με 3 αναζητήσεις σε επίσημους τομείς έγραψε 203.931 tokens στη
 * μνήμη: περίπου 60.000 ανά αναζήτηση. Το όριο ανάκτησης φράζει τις σελίδες,
 * τίποτα όμως δεν φράζει το μέγεθος των αποτελεσμάτων μιας αναζήτησης. Ο
 * φραγμός ανά κλήση (agent.ts, worstOf) υπολογίζει με αυτό το νούμερο και κάθε
 * κλήση που το ξεπερνά σταματά όλη την εκτέλεση.
 */
export const SEARCH_TOKENS_WORST = 60_000;

/**
 * Το ίδιο, για αναζήτηση ΠΕΡΙΟΡΙΣΜΕΝΗ σε επίσημους τομείς (επαλήθευση). Στο run
 * 46400083216 μία επαλήθευση με 1 αναζήτηση και 2 ανακτήσεις έγραψε 186.691
 * tokens στη μνήμη (0,5041$): τα αποτελέσματα από et.gr/aade.gr κουβαλούν
 * ολόκληρες σελίδες. Με αυτό το νούμερο η επαλήθευση με αναζήτηση δεν χωράει
 * σχεδόν ποτέ στα 0,60$· είναι η τελευταία λύση, μετά τον δρομέα.
 */
export const OFFICIAL_SEARCH_TOKENS_WORST = 200_000;

/** Σάρωση: φθηνό μοντέλο με αναζήτηση. Επαλήθευση: ισχυρότερο, μόνο όταν υπάρχει εύρημα. */
export const SCAN_MODEL = 'claude-sonnet-5-5';
export const VERIFY_MODEL = 'claude-opus-5-5';

/**
 * Η επαλήθευση ΜΕΣΩ ΙΣΤΟΥ (αναζήτηση/ανάκτηση) με το φθηνότερο μοντέλο. Εκεί
 * πάνε τα tokens των σελίδων· ο πραγματικός φύλακας της ποιότητας είναι ο έλεγχος
 * του αυτολεξεί αποσπάσματος από τον κώδικα. Το ισχυρότερο (VERIFY_MODEL)
 * κρατιέται για τη σύντομη κρίση πάνω στο έγγραφο που κατέβασε ο δρομέας.
 */
export const VERIFY_WEB_MODEL = 'claude-sonnet-5-5';

/** Δολάρια ανά εκατομμύριο tokens. */
export type Price = { input: number; output: number; cacheRead: number };

export const PRICES: Record<string, Price> = {
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1 },
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2 },
  'claude-opus-4-8': { input: 5, output: 25, cacheRead: 0.5 },
  'claude-sonnet-5': { input: 2, output: 10, cacheRead: 0.2 },
};

/**
 * Αν απαντήσει μοντέλο που δεν είναι στον πίνακα (π.χ. εφεδρικό μετά από
 * άρνηση), χρεώνεται με την ακριβότερη τιμή λίστας. Ο φραγμός υπερεκτιμά,
 * ποτέ δεν υποεκτιμά.
 */
export const UNKNOWN_PRICE: Price = { input: 10, output: 50, cacheRead: 1 };

/** Η εγγραφή στη μνήμη πέντε λεπτών κοστίζει 1,25 φορές την είσοδο. */
export const CACHE_WRITE_FACTOR = 1.25;

/** Δέκα δολάρια ανά χίλιες αναζητήσεις. Η ανάκτηση σελίδας χρεώνεται μόνο σε tokens. */
export const USD_PER_SEARCH = 0.01;

// ── ΟΙ ΠΡΟΣΤΑΤΕΥΜΕΝΕΣ ΔΙΑΔΡΟΜΕΣ ─────────────────────────────────────────────
// Οι ίδιες με του AGENTS.md και του grok-gefyra.yml. Εύρημα που καταλήγει εδώ
// παίρνει την ετικέτα `protected`: τη διόρθωση την κάνει άνθρωπος με ΦΕΚ.
export const PROTECTED_PATHS = [
  'lib/tax/',
  'lib/billing/greekTax.ts',
  'lib/billing/enfia.ts',
  'lib/legal/validity.ts',
  'supabase/migrations/',
  'docs/legal/',
  'docs/compliance/',
  '.github/workflows/',
  'data/',
] as const;

/** Αρχεία που, αν τα αγγίζει εύρημα, σημαίνουν ότι θέλουν ματιά οι Οροι ή το Απόρρητο. */
export const TERMS_FILES = ['docs/legal/terms-of-service.md', 'docs/legal/privacy-policy.md', 'docs/legal/dpa.md'] as const;

// ── ΤΙ ΜΕΤΡΑ ΩΣ ΕΠΙΣΗΜΗ ΠΗΓΗ ────────────────────────────────────────────────
// Ειδησεογραφικά και λογιστικά site (eforologia, taxheaven, κ.λπ.) είναι καλά
// για να ΒΡΕΘΕΙ μια αλλαγή, ποτέ για να ΑΠΟΔΕΙΧΘΕΙ. Εύρημα χωρίς σελίδα από
// αυτή τη λίστα πετιέται στην επαλήθευση. Οι πάροχοι ενέργειας και τηλεφωνίας
// προστίθενται από το data/price-sources.json (βλ. officialDomains στο context.ts).
export const OFFICIAL_DOMAINS = [
  'aade.gr',
  'et.gr',
  // Η Αρχή Προστασίας Δεδομένων: αποφάσεις και οδηγίες που αλλάζουν τι πρέπει
  // να λέει η Πολιτική απορρήτου μιας υπηρεσίας SaaS.
  'dpa.gr',
  'minfin.gov.gr',
  'gov.gr',
  'hellenicparliament.gr',
  'opengov.gr',
  'raaey.gr',
  'energycost.gr',
  'eett.gr',
  'bankofgreece.gr',
  'ecb.europa.eu',
  'eur-lex.europa.eu',
  'statistics.gr',
  'hdb.gr',
  'eydap.gr',
  'eyath.gr',
  'fysikoaerioellados.gr',
  'nbg.gr',
  'eurobank.gr',
  'piraeusbank.gr',
  'alpha.gr',
  'optimabank.gr',
] as const;

// Οι ειδησεογραφικοί τομείς (NEWS_DOMAINS) ζουν στο feeds.ts, μαζί με τις ροές τους: μία λίστα.

// ── ΤΑ ΘΕΜΑΤΑ ───────────────────────────────────────────────────────────────
export type TopicId = 'daily' | 'weekly' | 'tariffs';

export type Topic = {
  id: TopicId;
  title: string;
  /** Το cron του research.yml που το ξυπνά. Ο φύλακας των λεπτών το διαβάζει από εκεί. */
  cron: string;
  /** Τι ψάχνει, στα ελληνικά, για το μοντέλο. */
  focus: string;
  /** Πού ψάχνει πρώτα. */
  sources: string[];
  /** Ποιες εγγραφές του μητρώου ισχύος (lib/legal/validity.ts) αφορά. */
  validity: RegExp;
  /** Ποιες πηγές του data/accounting-sources.json αφορά. */
  accounting: RegExp;
  /** Ποιες ενότητες του data/price-sources.json αφορά. */
  prices: RegExp;
  /** Ποιους υπολογιστές του lib/core/publicTools.ts αφορά (με βάση το href). */
  tools: RegExp;
  /** Επιπλέον αρχεία με τιμές που δεν έχουν μητρώο. */
  extraFiles: string[];
  maxSearches: number;
  maxFetches: number;
  /** Πόσες ημέρες πίσω κοιτά μια κανονική εκτέλεση. */
  windowDays: number;
  /**
   * Ο προϋπολογισμός μιας εκτέλεσης ανάκτησης (`--since`). ΠΕΡΙΣΣΟΤΕΡΕΣ ΑΝΑΚΤΗΣΕΙΣ,
   * ΟΧΙ ΑΝΑΖΗΤΗΣΕΙΣ: με 60.000 tokens στο χειρότερο ανά αναζήτηση (SEARCH_TOKENS_WORST),
   * τρίτη αναζήτηση δεν χωράει σε 0,60$ ανά εκτέλεση. Μια ανάκτηση φράζεται στα
   * 4.000 tokens και κοστίζει ελάχιστα.
   */
  catchup: { maxSearches: number; maxFetches: number };
  /**
   * Ανώτατο κόστος μιας εκτέλεσης, σάρωση και επαλήθευση μαζί. Είναι και το
   * «χειρότερο» που ρωτά ο φραγμός του μήνα πριν ξεκινήσει η εκτέλεση.
   */
  maxRunUsd: number;
};

export const TOPICS: Record<TopicId, Topic> = {
  daily: {
    id: 'daily',
    title: 'ΑΑΔΕ, ΦΕΚ, Υπουργείο Οικονομικών, φορολογικά νέα',
    cron: '17 5 * * *',
    focus:
      'Νέες ανακοινώσεις, αποφάσεις και εγκύκλιοι της ΑΑΔΕ, νέα ΦΕΚ, νόμοι και τροπολογίες του Υπουργείου Οικονομικών που αλλάζουν φόρο ακινήτων, ενοίκια, ΕΝΦΙΑ, προθεσμίες, βραχυχρόνια μίσθωση, myDATA, Ε1/Ε2/Ε9, μεταβίβαση. Και αλλαγές στο καταναλωτικό δίκαιο, στην προστασία δεδομένων (GDPR, αποφάσεις και οδηγίες της ΑΠΔΠΧ) και στο ηλεκτρονικό εμπόριο που επηρεάζουν τους Ορους ή την Πολιτική απορρήτου μιας συνδρομητικής υπηρεσίας SaaS (termsImpact).',
    sources: ['aade.gr', 'et.gr', 'minfin.gov.gr', 'eforologia.gr', 'taxheaven.gr', 'opengov.gr', 'dpa.gr'],
    validity: /^(rental-brackets|income-tax-instalments|deposit-interest|business-brackets|self-employed|advance-tax|depreciation|enfia|climate-levy|municipal|str-|lease-declaration|rent-adjustment|transfer-tax|presumptive|vacant|renovation|new-build|capital-gains|vat-rates|enforcement|debt-|servicer|bilateral)/,
    accounting: /^(mydata|elp|kfe|vat|income|rent|self|renovation|enfia|digital|annual|transfer|lease|building|myaade|str|parepidimounton|property|income_tax|deposit|enforcement|consumer)/,
    prices: /^$/,
    tools: /enfia|anakainisis|forou|apodosi|vraxyxronia|anaprosarmogi|e2|exoda/,
    extraFiles: ['lib/tax/greekTaxCalendar.ts', 'lib/facts/deadlines.ts'],
    maxSearches: 2,
    maxFetches: 2,
    windowDays: 3,
    catchup: { maxSearches: 2, maxFetches: 4 },
    maxRunUsd: 0.5,
  },
  weekly: {
    id: 'weekly',
    title: 'Επιτόκια, δάνεια, κρατικά προγράμματα, αγορά ακινήτων',
    cron: '47 5 * * 1',
    focus:
      'Αποφάσεις επιτοκίων της ΕΚΤ, Euribor, στεγαστικά επιτόκια και όροι των τραπεζών (σταθερό, κυμαινόμενο, περιθώριο, LTV), κρατικά προγράμματα (Σπίτι μου, Ανακαινίζω, Εξοικονομώ, στεγαστικά της Αναπτυξιακής Τράπεζας): ανοίγματα, κλεισίματα, όρια εισοδήματος, προθεσμίες. Νέα αγοράς ακινήτων της εβδομάδας που αλλάζουν κάτι που γράφουν οι οδηγοί.',
    sources: ['ecb.europa.eu', 'bankofgreece.gr', 'hdb.gr', 'gov.gr', 'minfin.gov.gr', 'nbg.gr', 'eurobank.gr', 'piraeusbank.gr', 'alpha.gr'],
    // Οι κανόνες των οδηγών του Δεκεμβρίου 2026 (lib/guides/**) εδώ, όχι στο
    // daily: αλλάζουν σπάνια, με νόμο. Το πλαίσιο του daily είναι στο όριο.
    validity: /^(loan-programs|loan-program-income-limits|spiti-mou|renovation-39b|cpi-index|transfer-tax|rent-rebate|guide-lease|property-register|info-declaration|inheritance)/,
    accounting: /^(mortgage_credit|anakainisi|renovation|energy_performance|deposit_interest|transfer|guide_)/,
    prices: /^insurance$/,
    tools: /stegastikou|exoda|apodosi/,
    extraFiles: ['lib/loans/programStatus.ts', 'lib/loans/energyPrograms.ts', 'lib/loans/rateFeed.ts', 'lib/market/ecb.ts'],
    maxSearches: 2,
    maxFetches: 3,
    windowDays: 7,
    catchup: { maxSearches: 2, maxFetches: 4 },
    maxRunUsd: 0.6,
  },
  tariffs: {
    id: 'tariffs',
    title: 'Τιμολόγια ρεύματος, αερίου, νερού, τηλεπικοινωνιών',
    cron: '13 6 7,22 * *',
    focus:
      'Νέα τυποποιημένα τιμολόγια ρεύματος του μήνα στο energycost.gr της ΡΑΑΕΥ και στις σελίδες των προμηθευτών, τιμές φυσικού αερίου, ρυθμιζόμενες χρεώσεις (ΕΤΜΕΑΡ, ΥΚΩ, δίκτυα), τιμολόγια ΕΥΔΑΠ/ΕΥΑΘ, πακέτα σταθερού internet και τηλεφωνίας, αλλαγές ΦΠΑ σε λογαριασμούς.',
    sources: ['energycost.gr', 'raaey.gr', 'eydap.gr', 'eyath.gr', 'eett.gr'],
    validity: /^(vat-rates)/,
    accounting: /^(etmear|climate_levy|ert_levy)/,
    prices: /^(electricity|gas|telecom|water)$/,
    tools: /revmatos/,
    extraFiles: ['lib/energy/catalogue.ts', 'lib/energy/tariff.ts', 'lib/energy/gas.ts', 'lib/energy/raaeyCatalogue.ts'],
    maxSearches: 2,
    maxFetches: 4,
    windowDays: 16,
    catchup: { maxSearches: 2, maxFetches: 5 },
    maxRunUsd: 0.6,
  },
};

/** Πόσα ευρήματα επαληθεύονται σε μία εκτέλεση. Τα υπόλοιπα περιμένουν την επόμενη. */
export const MAX_VERIFY_PER_RUN = 3;

/** Κάτω από αυτή τη βεβαιότητα της επαλήθευσης, δεν ανοίγει ζήτημα. */
export const MIN_CONFIDENCE = 0.7;
