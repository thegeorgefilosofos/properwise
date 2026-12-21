// ═══════════════════════════════════════════════════════════════════════════
// ΤΙ ΝΕΟ: ΔΥΟ ΑΝΑΚΟΙΝΩΣΕΙΣ, ΤΙΠΟΤΑ ΑΛΛΟ (απόφαση ιδιοκτήτη 21/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο διακομιστής MCP (#836) και η απευθείας σύνδεση με το myDATA της ΑΑΔΕ. Οι μικρές
// αλλαγές της εβδομάδας ΔΕΝ μπαίνουν εδώ («όχι αυτό», ιδιοκτήτης 21/12/2026).
//
// ΤΟ «ΠΡΩΤΟ» ΧΩΡΙΣ ΕΠΙΦΥΛΑΞΗ ΣΕ ΑΥΤΗ ΤΗ ΣΕΛΙΔΑ: απόφαση ιδιοκτήτη 21/12/2026, αφού
// του τέθηκε ο κίνδυνος (το docs/mcp/katalogos.md ζητά «απ’ όσο γνωρίζουμε» στις
// αναρτήσεις και στον κατάλογο· εδώ ο ιδιοκτήτης το αφαίρεσε ρητά). Ό,τι άλλο
// λέγεται μένει γεγονός: το MCP «Σύντομα», το myDATA όπως το λένε κώδικας και Όροι.
//
// ΤΟ myDATA, ΟΠΩΣ ΤΟ ΚΑΝΕΙ Ο ΚΩΔΙΚΑΣ ΚΑΙ ΤΟ ΛΕΝΕ ΟΙ ΟΡΟΙ (Πολιτική απορρήτου §mydata):
// τα παραστατικά εξόδων με το ΑΦΜ του ιδιοκτήτη ως λήπτη έρχονται στα Εισερχόμενα
// (MydataInbox.tsx), με δικό του όνομα χρήστη και κλειδί του myDATA REST API
// (MydataConnect.tsx) ή μέσω του λογιστή του με «Επιτρέπω» (MydataConsent.tsx).
// Κωδικούς TAXISnet δεν ζητάμε ποτέ (app/trustLine.ts). ΟΧΙ myAADE, ΟΧΙ είσοδος με
// TAXISnet, ΟΧΙ η Νόα. Πίσω από σημαία (lib/mydata/flag.ts): «Σύντομα» όσο είναι
// κλειστή, «Διαθέσιμο» με ανοιχτή. Καμία ημερομηνία και κανένα πακέτο
// (docs/marketing/kamari/2026-12-14-mydata-syntoma/plan.md).
// ═══════════════════════════════════════════════════════════════════════════
import { MYDATA_ON } from '@/lib/mydata/flag';

export type NeaTag = 'Διαθέσιμο' | 'Σύντομα';

/**
 * Τα εργαλεία του διακομιστή, με τη σειρά του lib/mcp/server.ts (`registerTool`).
 * Δεν τυπώνονται: δίνουν το πλήθος της κάρτας και το app/nea/view.test.ts τα
 * κρατά ίδια με τον διακομιστή.
 */
export const MCP_TOOLS: readonly string[] = [
  'enfia_estimate', 'rental_tax_estimate', 'short_term_rental_estimate', 'rental_yield_estimate', 'mortgage_estimate',
  'renovation_tax_credit', 'electricity_tariff_compare', 'spiti_mou_3_status', 'tax_deadlines', 'find_guide',
];

/** Μία κάρτα ανακοίνωσης: τίτλος, το πολύ μία πρόταση, τρεις φράσεις. */
export interface Launch {
  /** Η άγκυρα στη σελίδα και στο σχήμα (`#id`). */
  id: string;
  tag: NeaTag;
  /** Πότε, ως λέξη· `null` όταν δεν λέγεται ημερομηνία. */
  when: string | null;
  title: string;
  /** Το πολύ μία πρόταση. */
  text: string | null;
  /** Τρεις φράσεις, 2 έως 6 λέξεις η καθεμία. */
  gains: readonly string[];
  link?: { href: string; label: string };
}

/**
 * Τα ονόματα των εργαλείων όπως τα βλέπει ο άνθρωπος στη λίστα της σύνδεσης (εικόνα
 * της κάρτας MCP). Ένα για κάθε αναγνωριστικό του MCP_TOOLS· τα αναγνωριστικά δεν
 * τυπώνονται ποτέ (app/nea/view.test.ts).
 */
export const MCP_TOOL_LABEL: Readonly<Record<string, string>> = {
  enfia_estimate: 'ΕΝΦΙΑ',
  rental_tax_estimate: 'Φόρος ενοικίων',
  short_term_rental_estimate: 'Βραχυχρόνια μίσθωση',
  rental_yield_estimate: 'Καθαρή απόδοση',
  mortgage_estimate: 'Δόση στεγαστικού',
  renovation_tax_credit: 'Έκπτωση ανακαίνισης',
  electricity_tariff_compare: 'Τιμολόγια ρεύματος',
  spiti_mou_3_status: 'Σπίτι μου ΙΙΙ',
  tax_deadlines: 'Προθεσμίες',
  find_guide: 'Οδηγοί',
};

/**
 * «Επιβεβαιωμένη» γιατί κάθε απάντηση φέρει την πηγή και την ημερομηνία ανθρώπινου
 * ελέγχου του μητρώου ισχύος (lib/legal/validity.ts, `checkedAt`). Όταν μία ομάδα κανόνων
 * δεν έχει ανθρώπινο έλεγχο (`checkedAt: null`), η λέξη φεύγει και μένει «με πηγή»
 * (app/nea/view.tsx). Χωρίς κόμμα μπροστά (ιδιοκτήτης 21/12/2026: μία γραμμή, χωρίς κόμμα).
 */
export const sourceWords = (verified: boolean) => (verified ? 'με επιβεβαιωμένη πηγή' : 'με πηγή');

// Συγχωνεύτηκε στις 21/12/2026· κυκλοφορία τον Ιανουάριο, η υποβολή στους
// καταλόγους της Anthropic και της OpenAI εκκρεμεί (docs/mcp/katalogos.md).
// Τι κερδίζεις: τίποτα για «πάντα σωστό» ή φορολογική συμβουλή· τα ποσά είναι των
// υπολογιστών μας και η πηγή του μητρώου ισχύος (lib/legal/validity.ts).
export const MCP: Launch = {
  id: 'mcp',
  tag: 'Σύντομα',
  when: 'Ιανουάριος 2027',
  title: 'Το πρώτο ελληνικό MCP για διαχείριση ακινήτων',
  text: `Οι ${MCP_TOOLS.length} υπολογισμοί του PROPERWISE για ακίνητα μέσα στις συνομιλίες σου στο Claude και στο ChatGPT.`,
  // Το τρίτο είναι ό,τι κάνει ο σύνδεσμος κάθε απάντησης (lib/mcp/tools.ts, `permalink`):
  // ανοίγει τον ίδιο υπολογισμό στον δημόσιο υπολογιστή, όχι λογαριασμό.
  gains: ['Πηγή σε κάθε ποσό', 'Χωρίς νέα εφαρμογή', 'Σύνδεσμος για να το ελέγξεις'],
  link: { href: '/ergaleia', label: `Δες τους ${MCP_TOOLS.length} υπολογισμούς` },
};

export const MYDATA: Launch = {
  id: 'mydata',
  tag: MYDATA_ON ? 'Διαθέσιμο' : 'Σύντομα',
  when: null,
  title: 'Απευθείας σύνδεση με το myDATA της ΑΑΔΕ',
  text: 'Η πρώτη πλατφόρμα διαχείρισης ακινήτων με απευθείας σύνδεση στο myDATA.',
  // Το πρώτο: ο συγχρονισμός τα φέρνει στα Εισερχόμενα (MydataInbox.tsx). Το δεύτερο:
  // MydataConnect.tsx ή MydataConsent.tsx. Το τρίτο: το κουμπί «Καταχώρηση».
  gains: ['Τα παραστατικά έρχονται μόνα τους', 'Με κλειδί ή μέσω λογιστή', 'Καταχώρηση με ένα πάτημα'],
  // Η ενότητα §mydata της Πολιτικής απορρήτου υπάρχει μόνο με ανοιχτή σημαία.
  link: MYDATA_ON ? { href: '/privacy#mydata', label: 'Τι βλέπουμε και τι όχι' } : undefined,
};

/** Η λωρίδα απόδειξης κάτω από την κορυφή: μόνο γεγονότα του κώδικα, κανένα πλήθος χρηστών. */
export const PROOF: readonly string[] = [
  `${MCP_TOOLS.length} υπολογισμοί`,
  'Πηγή σε κάθε απάντηση',
  'Κωδικούς TAXISnet δεν ζητάμε',
];

export const LAUNCHES: readonly Launch[] = [MCP, MYDATA];
