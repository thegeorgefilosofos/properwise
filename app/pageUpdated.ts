// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΗΜΕΡΟΜΗΝΙΑ ΕΝΗΜΕΡΩΣΗΣ ΑΝΑ ΣΕΛΙΔΑ, ΙΔΙΑ ΓΙΑ ΤΟΝ ΑΝΑΓΝΩΣΤΗ ΚΑΙ ΤΟΝ ΧΑΡΤΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (13.10.2026). Οι τέσσερις φορολογικοί υπολογιστές έγραφαν
// «Τελευταία ενημέρωση 26/08/2026» (ο παλαιότερος έλεγχος του μητρώου ισχύος)
// και ο χάρτης ιστότοπου έδινε για τις ίδιες σελίδες `lastModified`
// 2026-09-25, από σταθερά γραμμένη με το χέρι στο app/sitemap.ts. Το «Ποιοι
// είμαστε» έγραφε «Έκδοση 04/10/2026» και ο χάρτης 2026-10-03. Δύο πηγές για
// το ίδιο γεγονός, που καμία δοκιμή δεν έβαζε δίπλα δίπλα.
//
// Ο ΚΑΝΟΝΑΣ. Κάθε δημόσια σελίδα του χάρτη, εκτός από τους οδηγούς, έχει ΕΔΩ
// μία ημερομηνία. Τη διαβάζουν ο χάρτης και, όπου η σελίδα τυπώνει ημερομηνία,
// η ίδια η σελίδα. Οπου η ημερομηνία ζει ήδη σε μητρώο (έλεγχος των ορίων,
// κατάλογος τιμών, έκδοση της πολιτικής), εδώ δεν ξαναγράφεται· διαβάζεται.
// Με το χέρι μένουν μόνο όσες σελίδες δεν τυπώνουν ημερομηνία: αλλάζουν μαζί
// με την ουσιαστική αλλαγή της σελίδας, ποτέ με τη σημερινή σε κάθε χτίσιμο
// (μια ημερομηνία που αλλάζει χωρίς να αλλάξει η σελίδα μαθαίνει στη μηχανή
// αναζήτησης να την αγνοεί).
//
// ΟΙ ΟΔΗΓΟΙ ΕΙΝΑΙ ΑΛΛΟΥ. Το `updated` κάθε οδηγού ζει στο app/odigos/guides.ts,
// δεμένο με το περιεχόμενό του (guideStamps.json, guard-guide-updated). Ο
// κόμβος /odigos παίρνει τη νεότερη από αυτές.
//
// ΟΙ ΦΟΡΟΛΟΓΙΚΟΙ ΥΠΟΛΟΓΙΣΤΕΣ ΕΧΟΥΝ ΔΥΟ ΗΜΕΡΟΜΗΝΙΕΣ (19/10/2026). Η σελίδα τους
// έπαιρνε μόνο τον έλεγχο των ορίων (`taxLimitAsOf(...).checkedAt`), οπότε ο
// χάρτης έδινε 2026-08-26 για το /ypologismos-enfia και το
// /ypologismos-forou-enoikion αφού το #401 (18/10) είχε αλλάξει H1, λυμένα
// παραδείγματα και FAQ. Τώρα: «έλεγχος ορίων» από το μητρώο ισχύος, όπως ήταν,
// και «τελευταία αλλαγή περιεχομένου» από τη σφραγίδα σελίδας και μηχανής
// (app/toolStamps.json, scripts/guard-tool-updated.mjs). Ο χάρτης και η
// «Τελευταία ενημέρωση» παίρνουν τη νεότερη από τις δύο. Το checkedAt του
// lib/legal/validity.ts δεν αγγίζεται.
//
// ΤΟ ΦΥΛΑΕΙ το app/pageUpdated.test.ts: αποδίδει κάθε σελίδα του χάρτη και
// βάζει την ορατή ημερομηνία δίπλα στο `lastModified`.
//
// ΜΟΝΟ ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ: το διαβάζουν η σελίδα και ο χάρτης, ποτέ συστατικό του
// περιηγητή (το μητρώο ισχύος θα έμπαινε στο πακέτο του).
// ═══════════════════════════════════════════════════════════════════════════
import { taxLimitAsOf } from '@/lib/facts/taxLimits';
import { PRICE_FACTS } from '@/lib/facts/prices';
import { POLICY_DATE } from '@/lib/legal/identity';
import { CPI_CONFIRMED_AT } from '@/lib/market/cpi';
import TOOL_STAMPS from './toolStamps.json';
import { PUBLIC_TOOLS } from '@/lib/core/publicTools';
import { PURCHASE_SOURCES_CHECKED } from '@/lib/tools/exodaAgoras';
import { E2_GUIDE_CHECKED } from '@/lib/tools/e2Odigos';
import { MORTGAGE_PAGE_UPDATED } from '@/lib/tools/stegastiko';
import { RENO_PAGE_UPDATED } from '@/lib/tools/renoDate';

/** Μητρώο χωρίς ημερομηνία ελέγχου σπάει το χτίσιμο, δεν γίνεται σιωπηλά «καμία». */
function checked(iso: string | null, what: string): string {
  if (!iso) throw new Error(`${what}: η πηγή της ημερομηνίας δεν έχει ημερομηνία ελέγχου`);
  return iso;
}

/** Οι υπολογιστές με σφραγίδα περιεχομένου και το κλειδί των ορίων τους. */
// Σε μία γραμμή επίτηδες: το app/pageUpdated.test.ts διαβάζει τις γραμμές
// «'/διαδρομή': …» του PAGE_UPDATED και μια δεύτερη τέτοια γραμμή εδώ θα τη μπέρδευε.
const TOOL_LIMIT = { '/ypologismos-forou-enoikion': 'rent', '/ypologismos-enfia': 'enfia', '/vraxyxronia-i-makroxronia': 'short', '/kathari-apodosi': 'yield' } as const;
export type StampedTool = keyof typeof TOOL_LIMIT;

/** Ο έλεγχος των ορίων ενός υπολογιστή: η «Νομική βάση» ελέγχθηκε τότε. */
export function limitsChecked(path: StampedTool): string | null {
  return taxLimitAsOf(TOOL_LIMIT[path]).checkedAt;
}

/** Η τελευταία αλλαγή περιεχομένου (σελίδα ή μηχανή), ή `null` όταν δεν έχει οριστεί. */
export function contentUpdated(path: StampedTool): string | null {
  return (TOOL_STAMPS.tools as Record<string, { updated: string | null } | undefined>)[path]?.updated ?? null;
}

/** Η ημερομηνία της σελίδας: η νεότερη από τον έλεγχο των ορίων και την αλλαγή περιεχομένου. */
function toolDate(path: StampedTool): string {
  const c = contentUpdated(path), l = limitsChecked(path);
  // Ομάδα που η πηγή της μόλις άλλαξε δεν έχει ακόμη `checkedAt` στο μητρώο: τότε
  // μετρά η αλλαγή περιεχομένου. Χωρίς καμία από τις δύο το build σπάει.
  return checked(c && (!l || c > l) ? c : l, path);
}

export const PAGE_UPDATED = {
  // ── ΧΩΡΙΣ ΟΡΑΤΗ ΗΜΕΡΟΜΗΝΙΑ ΣΤΗ ΣΕΛΙΔΑ: ΜΕ ΤΟ ΧΕΡΙ ──────────────────────────
  // Η αρχική άλλαξε πλήθη στη λωρίδα αριθμών (πάροχοι ρεύματος #373 05/10,
  // ασφαλιστικές #395 12/10/2026)· ο χάρτης έλεγε ακόμη 03/10 (19/10/2026).
  // 14/11/2026: νέα ενότητα «Εργαλεία και οδηγοί» με συνδέσμους στο κείμενο.
  // 27/12/2026: πρώτη επαφή με το ενοίκιο (#873), νέες ερωτήσεις και κείμενα (#884, #892).
  '/': '2026-12-27',
  // 14/12/2026: σύνδεσμος στη σύγκριση με το Excel και το myAADE, κάτω από τις ερωτήσεις.
  '/paketa': '2026-12-14',
  // 30/12/2026: έτοιμος κωδικός και email που συγχωρεί (#867).
  '/signup': '2026-12-30',
  // Η πύλη, η λίστα των πελατών και ο φάκελος ανά ΑΦΜ που περιγράφει η σελίδα.
  // 30/12/2026: ο σύνδεσμος του γραφείου και η σελίδα του πελάτη (#921).
  '/logistes': '2026-12-30',
  // Η σύγκριση με το Excel και το myAADE: η πρώτη έκδοση της σελίδας.
  '/sygkrisi-excel-myaade': '2026-12-14',
  // Τι νέο: ίδια με το NEA_UPDATED του app/nea/path.ts (το ελέγχει το app/nea/view.test.ts).
  // Γραμμένη εδώ και όχι εισαγμένη: το pageUpdated μπαίνει σε κάθε υπολογιστή και οδηγό.
  '/nea': '2026-12-21',
  // Για τον Τύπο: ίδια με το TYPOS_UPDATED του app/typos/path.ts (το ελέγχει το app/typos/view.test.ts).
  '/typos': '2026-12-30',
  // «Δικαιούμαι το Σπίτι μου ΙΙΙ;» (app/spiti-mou-3/view.tsx): μέσος όρος τριετίας και χωριστή ερώτηση για
  // παιδί με αναπηρία (27/12/2026), πίνακας εισοδηματικών ορίων (30/12/2026).
  '/spiti-mou-3': '2026-12-30',
  // Τα έξοδα αγοράς: η ημέρα που ελέγχθηκαν οι πηγές τους στο κείμενο των ΦΕΚ,
  // από τη μηχανή τους. Ο φόρος μεταβίβασης έχει και δικό του μητρώο ισχύος
  // (`transfer-tax`, lib/legal/validity.ts), όχι κλειδί στο lib/facts/taxLimits.
  '/exoda-agoras-akinitou': PURCHASE_SOURCES_CHECKED,
  // ── Ο ΥΠΟΛΟΓΙΣΤΗΣ ΣΤΕΓΑΣΤΙΚΟΥ: Η ΑΛΛΑΓΗ ΤΟΥ ΙΔΙΟΥ (lib/tools/stegastiko.ts) ───
  // Δεν ακολουθεί τους φόρους: αλλάζει όταν αλλάξει ο ίδιος. Από 13/11/2026 η
  // σελίδα έχει κείμενα κάτω από τη φόρμα και τυπώνει την ημερομηνία στο
  // πλαίσιο των πηγών, όπως οι άλλοι υπολογιστές. Το μέσο επιτόκιο κρατά τη
  // δική του ημερομηνία δίπλα στην τιμή.
  '/ypologismos-stegastikou-daneiou': MORTGAGE_PAGE_UPDATED,
  // ── Η ΕΚΠΤΩΣΗ ΑΝΑΚΑΙΝΙΣΗΣ: Η ΤΕΛΕΥΤΑΙΑ ΑΛΛΑΓΗ ΤΗΣ ΣΕΛΙΔΑΣ (lib/tools/reno.ts) ────
  '/ypologismos-ekptosis-anakainisis': RENO_PAGE_UPDATED,
  // ── ΤΟ Ε2: ΟΙ ΠΗΓΕΣ ΤΟΥ ΟΔΗΓΟΥ (lib/tools/e2Odigos.ts) ───────────────────────
  '/symplirosi-e2': E2_GUIDE_CHECKED,

  // ── ΟΙ ΦΟΡΟΛΟΓΙΚΟΙ ΥΠΟΛΟΓΙΣΤΕΣ: ΕΛΕΓΧΟΣ ΟΡΙΩΝ Ή ΑΛΛΑΓΗ ΠΕΡΙΕΧΟΜΕΝΟΥ ─────────
  // Η «Τελευταία ενημέρωση» του πλαισίου «Νομική βάση» (`ToolSources`): η
  // νεότερη από τον παλαιότερο έλεγχο των ορίων και τη σφραγίδα περιεχομένου.
  '/ypologismos-forou-enoikion': toolDate('/ypologismos-forou-enoikion'),
  '/ypologismos-enfia': toolDate('/ypologismos-enfia'),
  '/vraxyxronia-i-makroxronia': toolDate('/vraxyxronia-i-makroxronia'),
  '/kathari-apodosi': toolDate('/kathari-apodosi'),

  // ── Η ΣΥΓΚΡΙΣΗ ΡΕΥΜΑΤΟΣ: Ο ΕΛΕΓΧΟΣ ΤΟΥ ΚΑΤΑΛΟΓΟΥ ΤΙΜΟΛΟΓΙΩΝ ─────────────────
  // Αλλάζει με τον κατάλογο, όχι με τον νόμο (lib/facts/prices, data/price-sources.json).
  '/sygkrisi-timologion-revmatos': checked(PRICE_FACTS.electricity.checkedAt, 'electricity'),

  // ── Η ΑΝΑΠΡΟΣΑΡΜΟΓΗ ΕΝΟΙΚΙΟΥ: Ο ΕΛΕΓΧΟΣ ΤΟΥ ΠΙΝΑΚΑ ΤΟΥ ΔΤΚ ─────────────────
  // Αλλάζει με κάθε μηνιαίο δελτίο της ΕΛΣΤΑΤ που μπαίνει στο lib/market/cpi.ts.
  '/anaprosarmogi-enoikiou': checked(CPI_CONFIRMED_AT, 'ΔΤΚ ΕΛΣΤΑΤ'),

  // ── ΕΜΠΙΣΤΟΣΥΝΗ ΚΑΙ ΝΟΜΙΚΑ: Η ΕΚΔΟΣΗ ΠΟΥ ΤΥΠΩΝΟΥΝ ─────────────────────────
  // «Έκδοση … · Τελευταία ενημέρωση: …» και στις τρεις, από την ημερομηνία του
  // `POLICY_VERSION` (`POLICY_DATE`, χωρίς το αύξον της ίδιας μέρας).
  '/trust': POLICY_DATE,
  '/privacy': POLICY_DATE,
  '/terms': POLICY_DATE,
} as const satisfies Record<string, string>;

export type DatedPage = keyof typeof PAGE_UPDATED;

/**
 * Η ΗΜΕΡΟΜΗΝΙΑ ΤΟΥ ΚΟΜΒΟΥ /ergaleia (27.10.2026): η νεότερη από τους
 * υπολογιστές που δείχνει, όπως του /odigos από τους οδηγούς του. Υπολογιστής
 * χωρίς γραμμή εδώ δεν μετρά· ο ίδιος ο υπολογιστής έχει δική του στον χάρτη.
 */
export const TOOLS_UPDATED: string = PUBLIC_TOOLS
  .map(t => (PAGE_UPDATED as Record<string, string>)[t.href])
  .filter((d): d is string => typeof d === 'string')
  .sort().at(-1)!;
