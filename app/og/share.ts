// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΚΑΡΤΕΣ ΚΟΙΝΟΠΟΙΗΣΗΣ ΤΩΝ ΔΗΜΟΣΙΩΝ ΣΕΛΙΔΩΝ, ΣΕ ΕΝΑΝ ΚΑΤΑΛΟΓΟ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΜΙΑ ΔΙΑΔΡΟΜΗ ΚΑΙ ΟΧΙ ΕΝΑ opengraph-image.tsx ΑΝΑ ΣΕΛΙΔΑ. Κάθε τέτοιο
// αρχείο γίνεται δική του συνάρτηση στον διακομιστή, με ~4,5 MB του Next μέσα
// της· κάθε συνάρτηση ανεβαίνει χωριστά σε κάθε ανάπτυξη. Εννέα κάρτες
// ανέβασαν το βάρος ανά ανάπτυξη από 207 σε 262 MB. Εδώ όλες βγαίνουν από το
// /og/<slug>: μία συνάρτηση, στατική, χτισμένη μία φορά στο build.
//
// ΤΟ ΑΡΧΕΙΟ ΔΕΝ ΦΕΡΝΕΙ ΤΟ next/og. Τον κατάλογο τον διαβάζουν και τα
// μεταδεδομένα των σελίδων· αν ζούσε μαζί με τη σχεδίαση της κάρτας, κάθε
// σελίδα θα κουβαλούσε τη μηχανή εικόνων στο ίχνος της.
// ═══════════════════════════════════════════════════════════════════════════
import { SHARE_IMAGE, SHARE_VERSION, HOME_TITLE_LINES, HOME_HERO } from '@/lib/core/site';
import { HOME_KICKER } from '../landingContent';
import { startFreeCta } from '@/lib/billing/trialOffer';
import { GUIDES, guideSlug } from '../odigos/guides';
import { RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_NEW_BRACKETS } from '@/lib/billing/greekTax';
import { fpRate, grDate } from '@/lib/core/format';
import { DSTI_LIMIT } from '@/lib/loans/affordability';
import { PRICE_FACTS } from '@/lib/facts/prices';
import { ASSISTANT_TO } from '@/lib/assistant/identity';
import { PUBLIC_TOOLS, TOOLS_HUB } from '@/lib/core/publicTools';
import { COMMERCIAL_RENT_CAP_2026 } from '@/lib/documents/rentAdjustment';
import { TRANSFER_TAX_RATE } from '@/lib/accounting/transfer';
import { EN_SHARE_CARDS } from './shareEn';
import { HUBS, hubPath, METHOD_PATH, METHOD_LABEL } from '../thema/hubs';
import { SYGKRISI_PATH, SYGKRISI_LABEL } from '../sygkrisi-excel-myaade/path';
import { ABROAD_PATH } from '../akinito-apo-to-exoteriko/path';

export type ShareCard = {
  /** Οδηγός, υπολογιστής ή σελίδα που μιλά σε ένα κοινό (π.χ. /logistes). */
  kind: 'guide' | 'calc' | 'page';
  over: string;
  title: string;
  /** Συνέχεια του τίτλου στο μπλε της μάρκας (μόνο η αρχική). */
  accent?: string;
  /** Ο υπότιτλος της σελίδας, όπως τον γράφει η ίδια (μόνο η αρχική). */
  lede?: string;
  /** Το κουμπί της σελίδας, με τις λέξεις της (μόνο η αρχική). */
  cta?: string;
  /** Το αξονομετρικό κτίριο του hero στα δεξιά (μόνο η αρχική). */
  art?: 'axo';
  /** Σύντομα γεγονότα της σελίδας για την κάρτα (app/og/frame.tsx). */
  chips: readonly string[];
  /** Η διαδρομή της σελίδας, γραμμένη στο κάτω μέρος της κάρτας. */
  path: string;
};

// ΤΑ ΓΕΓΟΝΟΤΑ ΤΗΣ ΚΑΡΤΑΣ ΕΡΧΟΝΤΑΙ ΑΠΟ ΤΙΣ ΠΗΓΕΣ ΤΟΥΣ. Οι συντελεστές από την
// κλίμακα του νόμου, η ημερομηνία από τον κατάλογο των οδηγών. Ποσά
// αποτελέσματος δεν μπαίνουν: η πλατφόρμα κρατά την εικόνα εβδομάδες.
const RENT_RATES = RENTAL_TAX_BRACKETS_2026.map(b => fpRate(b.rate * 100)).join(' · ');

export const SHARE_CARDS: Record<string, ShareCard> = {
  // Η αρχική και κάθε σελίδα χωρίς δική της κάρτα (SHARE_IMAGE, lib/core/site.ts).
  // Ζούσε στο app/opengraph-image.tsx, που το Next βάζει στο τμήμα της ρίζας:
  // ό,τι διάβαζε από τον δίσκο ταξίδευε σε κάθε συνάρτηση της ανάπτυξης.
  // Ο τίτλος της αρχικής, ο ίδιος με την καρτέλα και τη σελίδα (lib/core/site.ts).
  'home': { kind: 'calc', over: HOME_KICKER, title: HOME_TITLE_LINES[0], accent: HOME_TITLE_LINES[1],
    // ΤΟ HERO ΤΗΣ ΑΡΧΙΚΗΣ, ΟΧΙ ΠΕΡΙΛΗΨΗ ΤΟΥ (20/12/2026). Ετικέτα, τίτλος,
    // υπότιτλος, κουμπί και κτίριο, όλα από τις ίδιες πηγές με τη σελίδα: όποιος
    // πατά τον σύνδεσμο βλέπει πρώτα ό,τι είδε στην προεπισκόπηση. Ο υπότιτλος
    // κρατά τα δύο πρώτα κομμάτια του hero· το τρίτο («η πηγή του») το λέει η σελίδα.
    lede: `${HOME_HERO.el.lede[0]} ${HOME_HERO.el.lede[1]}`, cta: startFreeCta(), art: 'axo',
    chips: [], path: '' },
  'ypologismos-enfia': { kind: 'calc', over: 'Υπολογιστής', title: 'Υπολογισμός του ΕΝΦΙΑ ανά ακίνητο',
    chips: ['Τετραγωνικά', 'Τιμή ζώνης', 'Όροφος', 'Παλαιότητα'], path: '/ypologismos-enfia' },
  'ypologismos-forou-enoikion': { kind: 'calc', over: 'Υπολογιστής', title: 'Ο φόρος των ενοικίων, κλιμάκιο προς κλιμάκιο',
    chips: [`Κλίμακα ${FIRST_YEAR_NEW_BRACKETS}`, RENT_RATES, 'Με πραγματικό ενοίκιο'], path: '/ypologismos-forou-enoikion' },
  'kathari-apodosi': { kind: 'calc', over: 'Υπολογιστής', title: 'Πόσο αποδίδει πραγματικά ένα ακίνητο',
    chips: ['Μεικτή και καθαρή', 'Φόρος στο σωστό κλιμάκιο', 'ΕΝΦΙΑ και δαπάνες'], path: '/kathari-apodosi' },
  'vraxyxronia-i-makroxronia': { kind: 'calc', over: 'Υπολογιστής', title: 'Βραχυχρόνια ή μακροχρόνια;',
    chips: ['Πληρότητα', 'ΤΑΚΚ', 'Προμήθεια', 'Φόρος'], path: '/vraxyxronia-i-makroxronia' },
  // Το όριο δόσης από τον κανόνα που εφαρμόζει ο υπολογιστής (DSTI_LIMIT), όχι
  // γραμμένο εδώ. Κανένα επιτόκιο στην κάρτα: η πλατφόρμα την κρατά εβδομάδες.
  'ypologismos-stegastikou-daneiou': { kind: 'calc', over: 'Υπολογιστής', title: 'Πόση δόση και πόσο στεγαστικό δάνειο',
    chips: ['Σταθερό ή κυμαινόμενο', 'Τόκοι ανά έτος', `Όριο δόσης ${fpRate(DSTI_LIMIT.firstTimeBuyer * 100)} ή ${fpRate(DSTI_LIMIT.other * 100)}`],
    path: '/ypologismos-stegastikou-daneiou' },
  // Ο συντελεστής από τη σταθερά που υπολογίζει (lib/accounting/transfer.ts).
  'exoda-agoras-akinitou': { kind: 'calc', over: 'Υπολογιστής', title: 'Το κόστος πάνω από την τιμή του ακινήτου',
    chips: [`Φόρος μεταβίβασης ${fpRate(TRANSFER_TAX_RATE * 100)}`, 'Πρώτη κατοικία', 'Μετρητά εκτός δανείου'],
    path: '/exoda-agoras-akinitou' },
  // Η ΗΜΕΡΟΜΗΝΙΑ ΕΛΕΓΧΟΥ ΚΑΙ ΟΧΙ ΤΙΜΗ: η πλατφόρμα κρατά την εικόνα εβδομάδες
  // και μια τιμή θα έμενε πίσω από τον κατάλογο. Η μέρα του ελέγχου μένει αληθής.
  'sygkrisi-timologion-revmatos': { kind: 'calc', over: 'Σύγκριση', title: 'Τι θα πλήρωνες με κάθε τιμολόγιο ρεύματος',
    chips: ['Σταθερά, κυμαινόμενα, πράσινα', 'Με πραγματικές κιλοβατώρες', `Τιμές ελεγμένες ${grDate(PRICE_FACTS.electricity.checkedAt)}`],
    path: '/sygkrisi-timologion-revmatos' },
  // Το όριο και το έτος από τη σταθερά που εφαρμόζει ο υπολογισμός. Κανένας
  // δείκτης στην κάρτα: αλλάζει κάθε μήνα και η πλατφόρμα κρατά την εικόνα εβδομάδες.
  'anaprosarmogi-enoikiou': { kind: 'calc', over: 'Υπολογιστής', title: 'Πόσο γίνεται το ενοίκιο με την αναπροσαρμογή',
    chips: ['Ποσοστό ή ΔΤΚ ΕΛΣΤΑΤ', 'Πίνακας ανά έτος', `Όριο ${fpRate(COMMERCIAL_RENT_CAP_2026.pct)} στις επαγγελματικές ${COMMERCIAL_RENT_CAP_2026.from.slice(0, 4)}`],
    path: '/anaprosarmogi-enoikiou' },
  'odigos': { kind: 'guide', over: 'Οδηγοί', title: 'Οδηγοί για ιδιοκτήτες ακινήτων: φόροι, ενοίκια, στέγαση',
    chips: GUIDES.map(g => g.kicker), path: '/odigos' },
  // Η ΣΕΛΙΔΑ ΤΩΝ ΛΟΓΙΣΤΩΝ. Τη μοιράζεται λογιστής σε λογιστή, οπότε η κάρτα λέει
  // τι παίρνει εκείνος, όχι τι κάνει ο ιδιοκτήτης.
  'logistes': { kind: 'page', over: 'Για λογιστές', title: 'Ενοίκια και Ε2 των πελατών σε Excel',
    chips: ['Σύνδεσμος μόνο για ανάγνωση', 'Ε2 ανά ΑΦΜ', 'Τι λείπει, πρώτο', 'Όλοι οι πελάτες σε μία λίστα'], path: '/logistes' },
  // ΤΑ ΠΑΚΕΤΑ ΚΑΙ ΤΟ «ΠΟΙΟΙ ΕΙΜΑΣΤΕ» (27.10.2026). Κοινοποιούνταν με τη γενική
  // κάρτα της αρχικής. Κανένα ποσό στην κάρτα των πακέτων: οι τιμές ζουν στο
  // lib/billing/plans και η πλατφόρμα κρατά την εικόνα εβδομάδες. Τα γεγονότα
  // είναι όσα λέει η περιγραφή της κάθε σελίδας.
  'paketa': { kind: 'page', over: 'Πακέτα', title: 'Τι περιλαμβάνει κάθε πακέτο',
    chips: ['Γραμμή προς γραμμή', `Ερωτήσεις ${ASSISTANT_TO}`, 'Σάρωση εγγράφων', 'Εξαγωγή Ε2'], path: '/paketa' },
  // Ο κόμβος των εργαλείων: τα ονόματα των υπολογιστών από τον κατάλογο τους.
  'ergaleia': { kind: 'calc', over: 'Εργαλεία', title: 'Υπολογισμοί για ιδιοκτήτες ακινήτων, χωρίς εγγραφή',
    chips: PUBLIC_TOOLS.map(t => t.label), path: TOOLS_HUB.href },
  'ypologismos-ekptosis-anakainisis': { kind: 'calc', over: 'Υπολογιστής', title: 'Πόσο μειώνεται ο φόρος για ανακαίνιση',
    chips: ['Άρθρο 39Β ΚΦΕ', 'Ανά έτος', 'Με το όριο κάθε έτους'], path: '/ypologismos-ekptosis-anakainisis' },
  'symplirosi-e2': { kind: 'calc', over: 'Οδηγός Ε2', title: 'Ε2: τι γράφεται σε κάθε στήλη',
    chips: ['Στήλη προς στήλη', 'Κωδικός του Ε1', 'Η μηχανή του λογιστή'], path: '/symplirosi-e2' },
  // Οι προθεσμίες του ιδιοκτήτη: μία κάρτα για τον κόμβο και κάθε μήνα. Κανένα
  // ποσό και καμία ημερομηνία: η πλατφόρμα κρατά την εικόνα εβδομάδες.
  'prothesmies': { kind: 'page', over: 'Προθεσμίες', title: 'Οι προθεσμίες του ιδιοκτήτη, μήνα μήνα',
    chips: ['ΕΝΦΙΑ', 'Βραχυχρόνια μίσθωση', 'Δηλώσεις', 'Με την επίσημη πηγή'], path: '/prothesmies' },
  'trust': { kind: 'page', over: 'Εμπιστοσύνη', title: 'Ποιοι είμαστε και τι γίνεται με τα δεδομένα',
    chips: ['Πού φυλάσσονται', 'Ποιος τα βλέπει', 'Τι δεν κάνουμε ποτέ'], path: '/trust' },
  // ΟΙ ΚΟΜΒΟΙ ΘΕΜΑΤΟΣ ΚΑΙ Η ΜΕΘΟΔΟΛΟΓΙΑ (17/11/2026, app/thema/hubs.ts). Τα
  // γεγονότα είναι πλήθη από τον κατάλογο, κανένα ποσό: η πλατφόρμα κρατά την
  // εικόνα εβδομάδες.
  ...Object.fromEntries(HUBS.map(h => [`thema-${h.slug}`, {
    kind: 'guide' as const, over: 'Θέμα', title: h.title,
    chips: [`${h.guides.length} ${h.guides.length === 1 ? 'οδηγός' : 'οδηγοί'}`, `${h.tools.length} ${h.tools.length === 1 ? 'υπολογιστής' : 'υπολογιστές'}`, 'Με τη νομική βάση'],
    path: hubPath(h),
  }])),
  'methodologia': { kind: 'page', over: METHOD_LABEL, title: 'Από πού βγαίνει κάθε αριθμός του PROPERWISE',
    chips: ['Μία πηγή για κάθε κανόνα', 'Μητρώο ισχύος', 'Έλεγχος από άνθρωπο'], path: METHOD_PATH },
  // Η ΣΥΓΚΡΙΣΗ ΜΕ ΤΟ EXCEL ΚΑΙ ΤΟ myAADE (14/12/2026). Κανένα ποσό και κανένα όριο:
  // η πλατφόρμα κρατά την εικόνα εβδομάδες και τα όρια ζουν στο PLANS.
  'sygkrisi-excel-myaade': { kind: 'page', over: 'Σύγκριση', title: SYGKRISI_LABEL,
    chips: ['Έλεγχος του προσυμπληρωμένου Ε2', 'ΕΝΦΙΑ και προθεσμίες', 'Αρχείο για τον λογιστή'], path: SYGKRISI_PATH },
  // Ο ΚΟΜΒΟΣ ΓΙΑ ΙΔΙΟΚΤΗΤΕΣ ΣΤΟ ΕΞΩΤΕΡΙΚΟ (20/12/2026), χωρίς ποσά, όπως η σύγκριση.
  'akinito-apo-to-exoteriko': { kind: 'page', over: 'Οδηγός', title: 'Ακίνητο στην Ελλάδα, ενώ ζεις στο εξωτερικό',
    chips: ['ΕΝΦΙΑ', 'Ενοίκια και φόρος', 'Βραχυχρόνια μίσθωση', 'Επίσημες πηγές'], path: ABROAD_PATH },
  // ΚΑΙ ΟΙ ΑΓΓΛΙΚΕΣ (app/og/shareEn.ts), με κλειδί «en-…».
  ...EN_SHARE_CARDS,
  ...Object.fromEntries(GUIDES.map(g => [guideSlug(g), {
    kind: 'guide' as const, over: 'Οδηγός', title: g.title,
    chips: [g.kicker, `Ενημερώθηκε ${grDate(g.updated)}`, 'Με τις πηγές του νόμου'], path: g.href,
  }])),
};

export type ShareSlug = keyof typeof SHARE_CARDS;

/** Η εικόνα κοινοποίησης μιας σελίδας, για το `openGraph` και την κάρτα X. */
export function shareImage(slug: ShareSlug) {
  const c = SHARE_CARDS[slug];
  return { url: `/og/${slug}?v=${SHARE_VERSION}`, width: SHARE_IMAGE.width, height: SHARE_IMAGE.height, alt: c.title };
}
