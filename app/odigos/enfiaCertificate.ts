// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΙΣΤΟΠΟΙΗΤΙΚΟ ΕΝΦΙΑ ΚΑΙ Η ΟΡΙΣΤΙΚΟΠΟΙΗΣΗ ΤΟΥ: ΚΟΙΝΑ ΤΩΝ ΔΥΟ ΟΔΗΓΩΝ (31/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Τα διαβάζουν ο οδηγός πληρωμής και ο οδηγός οριστικοποίησης, ελληνικός και
// αγγλικός. Οι διευθύνσεις του gov.gr και του mitos.gov.gr ήταν γραμμένες δύο
// φορές, μία σε κάθε γλώσσα. Η νομική βάση είναι στο data/accounting-sources.json
// (enfia_certificate, enfia_certificate_decision).
//
// Χωρίς React και χωρίς 'use client'.
// ═══════════════════════════════════════════════════════════════════════════

/** Η υπηρεσία του συμβολαιογράφου στο gov.gr. */
export const GOV_FINALIZE = 'https://www.gov.gr/arxes/anexartete-arkhe-demosion-esodon-aade/anexartete-arkhe-demosion-esodon-aade/egkuroteta-oristikopoiese-pistopoietikou-enphia';

/** Η διαδικασία έκδοσης στο Εθνικό Μητρώο Διοικητικών Διαδικασιών. */
export const MITOS_CERT = 'https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%A0%CE%B9%CF%83%CF%84%CE%BF%CF%80%CE%BF%CE%B9%CE%B7%CF%84%CE%B9%CE%BA%CF%8C_%CE%95%CE%9D.%CE%A6.%CE%99.%CE%91.';

/** Διαφορά στην επιφάνεια που δεν εμποδίζει το συμβόλαιο: άρθρο 60 παρ. 1 ν. 5104/2024. */
export const CERT_TOLERANCE = { buildingSqm: 5, plotPct: 2 } as const;
