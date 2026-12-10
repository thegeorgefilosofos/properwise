import Link from 'next/link';
import { type ReactNode } from 'react';
import { hy } from '@/components/Hyphen';
import { T } from '@/components/tokens';
import { PublicHeader, PublicFooter, SectionHead, WRAP, WRAP_PAD } from './PublicChrome';
import { LINK_STYLE } from './linkStyle';
import { BackLink } from './BackLink';
import { transliterate } from '@/lib/core/uploadPath';
import { grDate } from '@/lib/core/format';
import { versionDate, versionSuffix } from '@/lib/legal/identity';
import { LegalForm } from './LegalForm';
import { TocSpy } from './TocSpy';
import type { Locale } from '@/lib/i18n/locale';
import { localHref } from '@/lib/i18n/paths';
import { LEGAL_UI_EN } from '@/lib/i18n/en/legal/ui';

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΚΕΛΥΦΟΣ ΤΩΝ ΤΡΙΩΝ ΣΕΛΙΔΩΝ ΕΜΠΙΣΤΟΣΥΝΗΣ
// (Ποιοι είμαστε · Πολιτική απορρήτου · Όροι χρήσης)
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΑΛΛΑΞΕ ΚΑΙ ΓΙΑΤΙ
//
// 1) ΤΟ ΕΥΡΕΤΗΡΙΟ ΗΤΑΝ ΚΟΥΤΙ ΠΟΥ ΚΥΛΟΥΣΕ ΚΑΙ ΧΑΝΟΤΑΝ. Δεκατέσσερις ενότητες σε
//    δύο στήλες μέσα σε πλαίσιο, στην κορυφή: ο αναγνώστης το διάβαζε μία φορά,
//    κατέβαινε και από εκεί και πέρα δεν είχε ιδέα πού βρίσκεται ούτε πώς να
//    πάει αλλού. Νομικό κείμενο δεν διαβάζεται από την αρχή ως το τέλος·
//    διαβάζεται στοχευμένα. Το ευρετήριο μένει ΚΑΡΦΩΜΕΝΟ στο πλάι όσο κυλάς.
//
// 2) ΤΟ ΚΕΙΜΕΝΟ ΗΤΑΝ 14 ΕΙΚΟΝΟΣΤΟΙΧΕΙΑ, ΜΙΚΡΟΤΕΡΟ ΑΠΟ ΚΑΘΕ ΑΛΛΗ ΣΕΛΙΔΑ. Οι
//    δεσμευτικοί όροι τυπώνονταν σε μέγεθος ψιλών γραμμάτων, ενώ η αρχική
//    διαβάζει στα 15. Ό,τι δεσμεύει τον χρήστη δεν επιτρέπεται να είναι το πιο
//    δυσανάγνωστο κείμενο του προϊόντος.
//
// 3) Η ΠΡΟΕΙΔΟΠΟΙΗΣΗ ΣΤΟ ΤΕΛΟΣ ΗΤΑΝ ΠΟΡΤΟΚΑΛΙ. Φορούσε τα χρώματα που η
//    εφαρμογή κρατά για εκκρεμότητες, δηλαδή το σήμα «κάτι πάει στραβά» — και
//    προσπερνιόταν όπως προσπερνιέται κάθε κίτρινο πλαίσιο.
//
// 4) ΤΟ «ΠΟΙΟΙ ΕΙΜΑΣΤΕ» ΕΣΤΗΝΕ ΔΙΚΟ ΤΟΥ ΚΟΣΜΟ. Δική του κεφαλίδα, δικό του
//    μέτρο (780 αντί 720), δικά του μεγέθη τίτλων, κανένα ευρετήριο και κανένα
//    υποσέλιδο. Οι τρεις σελίδες που ζητούν εμπιστοσύνη διάβαζαν σαν να τις
//    έγραψαν τρεις διαφορετικοί άνθρωποι. Τώρα μοιράζονται το ίδιο `LegalLayout`
//    και διαφέρουν μόνο στο περιεχόμενο — που είναι και το μόνο που πρέπει.
//
// Η ΚΕΦΑΛΙΔΑ ΚΑΙ ΤΟ ΥΠΟΣΕΛΙΔΟ ΕΡΧΟΝΤΑΙ ΑΠΟ ΤΟ PublicChrome, όπως και στον
// υπολογιστή φόρου: ένα μέτρο, ένα κουμπί, ένα υποσέλιδο παντού.
// ═══════════════════════════════════════════════════════════════════════════


/** Οι τρεις σελίδες εμπιστοσύνης, για τους συνδέσμους στο τέλος καθεμιάς. */
const TRUST_PAGES: [string, string][] = [
  ['/trust', 'Ποιοι είμαστε'],
  ['/privacy', 'Πολιτική απορρήτου'],
  ['/terms', 'Όροι χρήσης'],
];

/**
 * ΤΟ ΑΓΚΙΣΤΡΟ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟΝ ΤΙΤΛΟ, ΟΧΙ ΑΠΟ ΤΗ ΘΕΣΗ. Ηταν «#s14»: αρκούσε μία
 * ενότητα παραπάνω για να δείχνει κάθε παλιός σύνδεσμος σε άλλο κείμενο.
 * «Χρόνος διατήρησης» γίνεται «#chronos-diatirisis» και μένει όπου κι αν πάει.
 */
export const anchorOf = (h: string): string =>
  // Το «ου» ως «ou», όπως το διαβάζει ο Έλληνας: «syllegoume», όχι «syllegoyme».
  transliterate(h.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ου/gi, 'ou'))
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Ενα email μέσα σε κείμενο, με το @ αλλά χωρίς την τελεία που κλείνει την πρόταση. */
const MAIL_IN_TEXT = /[\w.+-]+@(?:[\w-]+\.)+[a-z]{2,}/gi;

/**
 * ΜΙΑ ΔΙΕΥΘΥΝΣΗ ΠΟΥ ΔΕΝ ΠΑΤΙΕΤΑΙ ΔΕΝ ΕΙΝΑΙ ΕΠΙΚΟΙΝΩΝΙΑ. Ο σύνδεσμος ανοίγει νέο
 * μήνυμα. `po-tap-inline`: ο στόχος μεγαλώνει χωρίς να φουσκώνει τη γραμμή.
 *
 * ΚΑΙ ΔΕΝ ΣΠΑΕΙ ΣΤΟ @ (01.10.2026). Εδώ ζούσε `<wbr>` μετά το @, για να μη
 * σπάει η διεύθυνση στη μέση του τομέα. Εσπαγε όμως στο @: «support@» στο
 * τέλος της γραμμής και «properwise.gr» στην επόμενη, που διαβάζεται ως δύο
 * πράγματα και αντιγράφεται μισό (οπτικός έλεγχος στα 360, πίνακας στοιχείων
 * του «Ποιοι είμαστε»). Η διεύθυνση είναι μία λέξη: κατεβαίνει ολόκληρη στην
 * επόμενη γραμμή. Το `break-word` μένει ως δίχτυ για στήλη στενότερη από την
 * ίδια τη διεύθυνση, όπου η εναλλακτική είναι να βγει έξω από την οθόνη.
 */
export function MailLink({ to }: { to: string }) {
  return (
    <a href={`mailto:${to}`} className="lp-link po-tap-inline" style={{ ...LINK_STYLE, overflowWrap: 'break-word', wordBreak: 'normal' }}>
      {to}
    </a>
  );
}

/** Οι τρεις σελίδες με το όνομα που τις λέει το κείμενο, μέσα σε εισαγωγικά. */
const PAGE_BY_NAME: Record<string, string> = Object.fromEntries(TRUST_PAGES.map(([href, label]) => [label, href]));

// ── ΟΙ ΙΔΙΕΣ ΣΕΛΙΔΕΣ ΣΤΑ ΑΓΓΛΙΚΑ ─────────────────────────────────────────────
// Ιδια ονόματα σε εισαγωγικά, ίδια παραπομπή σε ενότητα («section “…”»). Η
// σελίδα που δεν έχει ακόμη αγγλική εκδοχή οδηγεί στην ελληνική της.
const TRUST_PAGES_EN: [string, string][] = TRUST_PAGES.map(([href], i) => [localHref('en', href), LEGAL_UI_EN.pages[i]]);
const PAGE_BY_NAME_EN: Record<string, string> = Object.fromEntries(TRUST_PAGES_EN.map(([href, label]) => [label, href]));
const trustPages = (locale: Locale) => (locale === 'en' ? TRUST_PAGES_EN : TRUST_PAGES);

/**
 * ΚΑΘΕ ΠΑΡΑΠΟΜΠΗ ΠΑΤΙΕΤΑΙ. Τα κείμενα έγραφαν «βλ. ενότητα «Δεδομένα τρίτων
 * που καταχωρείς»» και «στη σελίδα «Ποιοι είμαστε»» ως σκέτο κείμενο: ο
 * αναγνώστης έπρεπε να κυλήσει και να ψάξει τον τίτλο μόνος του. Πιάνονται
 * τρία είδη: email, ενότητα της ίδιας σελίδας (με τον τίτλο της ακριβώς) και
 * μία από τις τρεις σελίδες, όταν το όνομά της είναι σε εισαγωγικά.
 *
 * Ενότητα που δεν υπάρχει μένει κείμενο: ένας σύνδεσμος στο κενό είναι
 * χειρότερος από κανέναν. Το `legal-shell.test.ts` αποδίδει τις δύο σελίδες
 * και κοκκινίζει αν κάποια παραπομπή σε ενότητα έμεινε χωρίς σύνδεσμο.
 */
/**
 * ΟΝΟΜΑΤΑ ΤΕΧΝΟΛΟΓΙΩΝ ΩΣ ΚΩΔΙΚΑΣ (29/10/2026). Η Πολιτική απορρήτου πρέπει να
 * ονομάζει το `localStorage` (άρθρο 5§3 ePrivacy: κάθε αποθήκευση στη συσκευή)·
 * μέσα σε ελληνική πρόταση όμως διαβαζόταν σαν ξεχασμένο αναγνωριστικό. Το
 * κείμενο λέει πρώτα τι είναι στα ελληνικά και ο όρος μπαίνει σε `<code>`, που
 * είναι η σημασιολογική θέση ενός τεχνικού ονόματος.
 */
const TECH_TERMS = ['localStorage'];

const REF_IN_TEXT_EN = new RegExp(
  `(${MAIL_IN_TEXT.source})|(section “)([^“”]+)(”)|“(${Object.keys(PAGE_BY_NAME_EN).join('|')})”|\\b(${TECH_TERMS.join('|')})\\b`,
  'giu',
);
const REF_IN_TEXT = new RegExp(
  `(${MAIL_IN_TEXT.source})|(ενότητα «)([^«»]+)(»)|«(${Object.keys(PAGE_BY_NAME).join('|')})»|\\b(${TECH_TERMS.join('|')})\\b`,
  'giu',
);

/** Τα στοιχεία που χρειάζεται η `withRefs` για να ξέρει πού δείχνει κάθε παραπομπή. */
interface RefContext {
  /** Η διαδρομή της σελίδας: σύνδεσμος στον εαυτό της δεν μπαίνει. */
  self: string;
  /** Τίτλος ενότητας → άγκιστρο. */
  anchors: ReadonlyMap<string, string>;
  /** Η γλώσσα του κειμένου: ποια εισαγωγικά και ποια ονόματα σελίδων. */
  locale?: Locale;
}

const REF_STYLE = LINK_STYLE;

/** Κείμενο με κάθε email και κάθε παραπομπή του σε σύνδεσμο. */
function withRefs(text: string, ctx: RefContext): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  const en = ctx.locale === 'en';
  for (const m of text.matchAll(en ? REF_IN_TEXT_EN : REF_IN_TEXT)) {
    const [whole, mail, secOpen, secTitle, secClose, page, tech] = m;
    const at = m.index;
    const anchor = secTitle ? ctx.anchors.get(secTitle) : undefined;
    const href = page ? (en ? PAGE_BY_NAME_EN : PAGE_BY_NAME)[page] : undefined;
    let node: ReactNode = null;
    if (mail) node = <MailLink key={at} to={mail} />;
    else if (tech) node = <code key={at} className="lg-code">{tech}</code>;
    else if (anchor) node = <span key={at}>{secOpen}<a href={`#${anchor}`} className="lp-link po-tap-inline" style={REF_STYLE}>{secTitle}</a>{secClose}</span>;
    else if (href && href !== ctx.self) node = <span key={at}>{en ? '“' : '«'}<Link href={href} className="lp-link po-tap-inline" style={REF_STYLE}>{page}</Link>{en ? '”' : '»'}</span>;
    if (!node) continue;
    parts.push(text.slice(last, at), node);
    last = at + whole.length;
  }
  return last === 0 ? text : [...parts, text.slice(last)];
}

/**
 * Το άγκιστρο κάθε ενότητας, με τον ίδιο κανόνα που τα γράφει το `LegalLayout`:
 * το ρητό `id`, αλλιώς ο τίτλος· αν δύο τίτλοι δώσουν το ίδιο, ο δεύτερος παίρνει
 * αριθμό. Μία συνάρτηση για τα δύο, ώστε η παραπομπή να μη δείχνει αλλού.
 */
function sectionAnchors(blocks: readonly { h: string; id?: string }[]): string[] {
  const seen = new Set<string>();
  return blocks.map((b, i) => {
    const base = b.id || anchorOf(b.h) || `s${i + 1}`;
    let id = base;
    for (let n = 2; seen.has(id); n++) id = `${base}-${n}`;
    seen.add(id);
    return id;
  });
}

/**
 * Η ΑΡΧΗ ΤΗΣ ΓΡΑΜΜΗΣ ΩΣ ΕΤΙΚΕΤΑ. Οι λίστες των νομικών κειμένων γράφονται
 * «Στοιχεία λογαριασμού: διεύθυνση email…», «Φορητότητα: κατεβάζεις…». Το μάτι
 * που ψάχνει «πόσο κρατάτε τα αρχεία» διαβάζει μόνο τις ετικέτες· χωρίς βάρος
 * έπρεπε να διαβάσει κάθε γραμμή ολόκληρη. Ετικέτα είναι ό,τι προηγείται της
 * πρώτης άνω και κάτω τελείας, μόνο αν είναι σύντομο και δεν κλείνει πρόταση.
 * Ισχύει μόνο σε λίστα που το δηλώνει (`labelled`): σε άλλες, η πρώτη άνω και
 * κάτω τελεία είναι μέση πρότασης και η έντονη γραφή θα έκοβε τη φράση στα δύο.
 */
const LEAD = /^([^:.;·]{2,72}):\s/u;

/**
 * ΜΑΛΑΚΑ ΕΝΩΤΙΚΑ ΜΟΝΟ ΣΤΙΣ ΜΑΚΡΙΕΣ ΛΕΞΕΙΣ (14/11/2026). Στο κινητό το σώμα
 * συλλαβίζεται πια (`hyphens: auto`, globals.css «ΤΥΠΟΓΡΑΦΙΚΟ ΣΥΣΤΗΜΑ») και ο
 * περιηγητής τιμά ΚΑΘΕ μαλακό ενωτικό, όποιο κι αν είναι το όριο του CSS.
 * Μετρημένο στα 375: με τα ενωτικά του `hy()` από έξι γράμματα, 26% των
 * γραμμών τελείωνε σε ενωτικό («ακί-νητο», «δεί-χνουμε»)· από δέκα, 11% στην
 * Πολιτική και 16% στους Όρους. Η πλήρης στοίχιση του υπολογιστή κρατά τα
 * σημεία τομής που μετρούν: οι ελληνικές λέξεις που ανοίγουν κενά είναι οι
 * μακριές.
 */
const LEGAL_MIN_WORD = 10;

function withLead(text: string, ctx: RefContext): ReactNode {
  const m = LEAD.exec(text);
  if (!m) return withRefs(text, ctx);
  // Η ΕΝΤΟΝΗ ΑΡΧΗ ΣΕ ΔΙΚΗ ΤΗΣ ΓΡΑΜΜΗ (14/11/2026). Μέσα στη ροή, η έντονη αρχή
  // και το κείμενό της έκαναν κάθε κουκκίδα πυκνό μπλοκ έξι γραμμών όπου το μάτι
  // δεν έβρισκε από πού ξεκινά το επόμενο θέμα. Η άνω κάτω τελεία μένει στο
  // κείμενο (για αντιγραφή και αναγνώστη οθόνης)· κρύβεται μόνο από το μάτι,
  // γιατί η αλλαγή γραμμής κάνει πια τη δουλειά της. Καμία λέξη δεν αλλάζει.
  return <><strong className="lg-lead">{m[1]}<span className="sr-only">:</span></strong>{' '}{withRefs(text.slice(m[0].length), ctx)}</>;
}

/** Μία ενότητα με ελεύθερο περιεχόμενο, όπως τη θέλει το «Ποιοι είμαστε». */
export interface LegalBlock {
  /**
   * Το ΜΕΡΟΣ στο οποίο ανήκει η ενότητα. Γράφεται μόνο στην ΠΡΩΤΗ ενότητα κάθε
   * μέρους· οι επόμενες το κληρονομούν.
   *
   * ΓΙΑΤΙ ΥΠΑΡΧΕΙ: είκοσι τέσσερις ενότητες στη σειρά δεν είναι ιεραρχία, είναι
   * λίστα. Ο αναγνώστης που ψάχνει «τι γίνεται αν ακυρώσω» δεν ξέρει αν θα το
   * βρει στη 8 ή στη 19 και τις διαβάζει όλες ή καμία. Τα μέρη του λένε από
   * πού να ξεκινήσει. Η ΑΡΙΘΜΗΣΗ ΜΕΝΕΙ ΣΥΝΕΧΟΜΕΝΗ (1 ως N) και όχι ανά μέρος:
   * αλλιώς κάθε παραπομπή «βλ. ενότητα 12» θα άλλαζε νόημα με το που μπει ένα
   * μέρος παραπάνω.
   */
  part?: string;
  /**
   * Σταθερό αναγνωριστικό για σύνδεσμο απ' έξω. Χωρίς αυτό, το άγκιστρο βγαίνει
   * από τον τίτλο (`anchorOf`), οπότε αλλάζει μόνο αν αλλάξει ο τίτλος. Όποια
   * ενότητα τη δείχνει κουμπί μέσα στην εφαρμογή, παίρνει `id`, ώστε ούτε μια
   * διόρθωση τίτλου να μη σπάσει τον σύνδεσμο.
   */
  id?: string;
  h: string;
  body: ReactNode;
}

/**
 * Ο σκελετός: τίτλος, εισαγωγή, καρφωμένο ευρετήριο, αριθμημένες ενότητες.
 *
 * Ο αριθμός της ενότητας βγαίνει από τη σειρά και τυπώνεται ΕΞΩ από τον τίτλο.
 * Ήταν «1. Ορισμοί» μέσα στο ίδιο κείμενο, οπότε ένας τίτλος δύο γραμμών
 * τύλιγε κάτω από τον αριθμό και η δεύτερη σειρά ξεκινούσε από άλλο σημείο.
 */
export function LegalLayout({ eyebrow, title, intro, meta, version, versionId, blocks, closing, self, guideHeads, locale = 'el', notice }: {
  /** Η γλώσσα της σελίδας: κεφαλίδα, υποσέλιδο, «Περιεχόμενα». */
  locale?: Locale;
  /** Μία γραμμή στην κορυφή, πάνω από τον τίτλο (η σημείωση της μετάφρασης). */
  notice?: ReactNode;
  /**
   * ΤΟ «ΠΟΙΟΙ ΕΙΜΑΣΤΕ» ΜΙΛΑ ΤΗ ΓΛΩΣΣΑ ΤΩΝ ΟΔΗΓΩΝ, ΟΧΙ ΤΩΝ ΣΥΜΒΑΣΕΩΝ.
   *
   * Ηταν η μόνη σελίδα της βιτρίνας, μαζί με τα δύο νομικά, με γαλάζια
   * ετικέτα μέρους, αριθμό στο περιθώριο και τίτλο σπρωγμένο τριάντα
   * εικονοστοιχεία μέσα από το κείμενο· και η δεξιά στήλη ξεκινούσε στο μέρος
   * Α, κάτω από την εισαγωγή, με λευκό δίπλα της. Οι οδηγοί, που διαβάζει ο
   * ίδιος επισκέπτης λίγο πριν, έχουν ετικέτα «1. Θέμα» πάνω από τον τίτλο και
   * στήλη που ξεκινά στην κορυφή. Με `guideHeads` η σελίδα παίρνει ακριβώς
   * αυτό το σχήμα (`.gd-layout`, `SectionHead`)· οι Όροι και το Απόρρητο
   * κρατούν την αρίθμηση στο περιθώριο, γιατί παραπέμπουν σε «ενότητα 12».
   */
  guideHeads?: boolean;
  eyebrow: string;
  title: string;
  intro: ReactNode;
  /** Δεξιά της εισαγωγής, στην ίδια γραμμή βάσης: ημερομηνία ή πεδίο ισχύος. */
  meta?: string;
  /** Η έκδοση του κειμένου, κάτω από την εισαγωγή: αυτή γράφεται στην απόδειξη συγκατάθεσης. */
  version?: string;
  /** Η πλήρης έκδοση (π.χ. «2026-11-12.2»), όταν η ορατή γραμμή τη συντομεύει. */
  versionId?: string;
  blocks: LegalBlock[];
  /** Τελευταία σημείωση, κάτω από την τελευταία ενότητα. */
  closing?: ReactNode;
  /**
   * Η ΔΙΑΔΡΟΜΗ ΤΗΣ ΙΔΙΑΣ ΤΗΣ ΣΕΛΙΔΑΣ, ΓΙΑ ΝΑ ΒΓΕΙ ΑΠΟ ΤΗ ΣΕΙΡΑ ΣΤΟ ΤΕΛΟΣ.
   *
   * Και οι τρεις σελίδες τύπωναν και τους τρεις συνδέσμους, δηλαδή ΚΑΘΕ μία
   * έδειχνε και στον εαυτό της: στο «Ποιοι είμαστε» το πρώτο πράγμα κάτω από
   * το κείμενο ήταν ένα «Ποιοι είμαστε» που ξαναφόρτωνε την ίδια σελίδα.
   * Νεκρό χειριστήριο — και χειρότερα: η σειρά διαβαζόταν ως μπάρα πλοήγησης
   * αντί για «οι άλλες δύο». Με τη διαδρομή δηλωμένη, μένουν οι δύο που
   * πραγματικά πάνε κάπου.
   *
   * ΕΙΝΑΙ ΥΠΟΧΡΕΩΤΙΚΗ ΕΠΙΤΗΔΕΣ: με προαιρετική, η επόμενη σελίδα εμπιστοσύνης
   * θα ξαναγεννούσε το ίδιο σφάλμα σιωπηλά. Ετσι το ζητά ο μεταγλωττιστής.
   */
  self: string;
}) {
  // Ενα άγκιστρο ανά ενότητα· αν δύο τίτλοι δώσουν το ίδιο, ο δεύτερος παίρνει αριθμό.
  const ids = sectionAnchors(blocks);
  const contents = locale === 'en' ? LEGAL_UI_EN.contents : 'Περιεχόμενα';
  // ΤΑ ΑΛΜΑΤΑ ΣΕ ΕΝΟΤΗΤΑ ΞΑΝΑΜΠΑΙΝΟΥΝ, ΜΕΣΑ ΣΤΗ ΣΤΗΛΗ ΚΑΙ ΟΧΙ ΣΤΟ ΠΛΑΙ. Χωρίς
  // αυτά, είκοσι οκτώ ενότητες σε δεκαπέντε χιλιάδες εικονοστοιχεία κινητού
  // διαβάζονταν μόνο με κύλιση. Ο ίδιος κατάλογος δύο φορές: ανοιχτός στον
  // υπολογιστή, πτυσσόμενος στο κινητό· το CSS κρύβει τον έναν και από τους
  // αναγνώστες οθόνης.
  const toc = (
    <ol className="lg-toc-list">
      {blocks.map((b, i) => (
        <li key={ids[i]}>
          <a href={`#${ids[i]}`} className="lp-link po-tap-inline">
            <span className="lg-toc-n">{i + 1}<span className="sr-only">. </span></span>{b.h}
          </a>
        </li>
      ))}
    </ol>
  );
  if (guideHeads) {
    // Η ετικέτα πάνω από τον τίτλο: «2. Πού πάνε». Το μέρος κληρονομείται από
    // την πρώτη του ενότητα και κάθε ενότητα παίρνει τη ΔΙΚΗ ΤΗΣ φράση του, με
    // τη σειρά: «Πού πάνε, πώς φυλάσσονται, ποιος τα αγγίζει» για τις ενότητες
    // 2, 3 και 4. Πριν γραφόταν η πρώτη φράση σε όλες: τρεις φορές «Πού πάνε»
    // και «Τι δεν κάνουμε» πάνω από τα δικαιώματά σου (οπτικός έλεγχος, 01.10.2026).
    const partOf = (i: number): string => {
      const at = blocks.slice(0, i + 1).findLastIndex(b => b.part);
      const owner = at >= 0 ? blocks[at] : null;
      if (!owner?.part) return blocks[i].h;
      const phrases = owner.part.replace(/^[Α-Ω]\.\s*/, '').split(',').map(x => x.trim()).filter(Boolean);
      const k = Math.min(i - at, phrases.length - 1);
      const p = phrases[k] ?? phrases[0];
      return p.charAt(0).toLocaleUpperCase('el') + p.slice(1);
    };
    const overs = blocks.map((_, i) => `${i + 1}. ${partOf(i)}`);
    return (
      <div className="pub-root min-h-dvh" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', fontFamily: T.font.sans }}>
        <PublicHeader locale={locale} />
        <main className="pf-read" style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(48px,6vw,80px)` }}>
          <div className="pf-paper" aria-hidden="true" />
          <div className="gd-layout">
            <nav aria-label={contents} className="lg-toc gd-rail">
              <div className="lg-toc-d"><div className="lg-toc-h">{contents}</div>{toc}</div>
              <TocSpy />
            </nav>
            <div className="gd">
              <BackLink locale={locale} />
              <div className="lp-eyebrow">{eyebrow}</div>
              <h1 style={{ fontSize: 'clamp(28px,4.4vw,42px)', fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
                {title}
              </h1>
              {/* Μία γραμμή στοιχείων κάτω από τον τίτλο, όπως η ημερομηνία των
                  οδηγών: η έκδοση την περιέχει ήδη, οπότε δεν γράφεται δεύτερη. */}
              {(version ?? meta) && <p style={{ fontSize: 13, color: 'var(--text-tertiary)', margin: '0 0 18px' }}>{version ?? meta}</p>}
              <nav aria-label={contents} className="lg-toc" style={{ margin: '0 0 clamp(24px,3vw,32px)' }}>
                <details className="lg-toc-m"><summary>{contents} ({blocks.length})</summary>{toc}</details>
                <div className="lg-toc-d"><div className="lg-toc-h">{contents}</div>{toc}</div>
              </nav>
              <p className="lg-p">{hy(intro)}</p>
              {blocks.map((b, i) => (
                <section key={i} id={ids[i]} style={{ scrollMarginTop: 24, marginTop: 'clamp(40px,5vw,60px)' }}>
                  <SectionHead over={overs[i]} title={b.h} />
                  {hy(b.body)}
                </section>
              ))}
              {hy(closing)}
              <div className="lg-siblings" style={{ marginTop: 'clamp(32px,4vw,48px)', paddingTop: 20, borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'baseline' }}>
                {trustPages(locale).filter(([href]) => href !== self).map(([href, label]) => (
                  <Link key={href} href={href} className="lp-link po-tap" style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 600 }}>{label}</Link>
                ))}
              </div>
            </div>
          </div>
        </main>
        <PublicFooter locale={locale} />
      </div>
    );
  }

  return (
    // `pub-root`: η παλέτα της αρχικής και εδώ (globals.css), ώστε το «Ποιοι
    // είμαστε», οι Όροι και το Απόρρητο να μην αλλάζουν χρώμα από την αρχική.
    <div className="pub-root min-h-dvh" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', fontFamily: T.font.sans }}>
      <PublicHeader locale={locale} />

      <main className="pf-read" style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(48px,6vw,80px)` }}>
        <div className="pf-paper" aria-hidden="true" />
        <div className="lg-head">
        <BackLink locale={locale} />
        {notice}
        <div className="lp-eyebrow">{eyebrow}</div>
        <h1 style={{ fontSize: 'clamp(28px,4.4vw,42px)', fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {title}
        </h1>

        {/* Η ΕΙΣΑΓΩΓΗ ΣΤΟ ΜΕΤΡΟ ΤΗΣ, ΜΟΝΗ. Η «Τελευταία ενημέρωση» ήταν εδώ
            δεξιά της, να γεμίζει το λευκό· κατέβηκε στη σειρά των αδελφών
            σελίδων, στο κενό δεξιά της (πιο κάτω, `lg-siblings`), ώστε η πρώτη
            πρόταση που διαβάζει ο επισκέπτης να μην κουβαλά ημερομηνία. */}
        <div className="lg-lede">
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>{hy(intro, true, LEGAL_MIN_WORD)}</p>
        </div>
        {/* Η ΕΚΔΟΣΗ ΚΑΙ ΣΤΗΝ ΚΟΡΥΦΗ. Ζούσε μόνο κάτω από την τελευταία ενότητα,
            δεκαεπτά χιλιάδες εικονοστοιχεία κάτω στο κινητό: όποιος ήθελε να
            δει αν διαβάζει το κείμενο που αποδέχτηκε δεν την έβρισκε ποτέ. */}
        {/* ΚΑΙ ΔΕΝ ΑΦΗΝΕΙ ΤΗ ΧΡΟΝΙΑ ΜΟΝΗ (01.10.2026). Στα 360 έβγαινε
            «…Σεπτέμβριος» και από κάτω «2026». Ο μήνας δένεται με το έτος του και
            το «·» με ό,τι προηγείται, ώστε η γραμμή να σπάει μόνο ανάμεσα στα
            δύο στοιχεία. */}
        {version && <p className="lg-version" data-version={versionId}>{version.replace(/ · /g, '\u00a0· ').replace(/ (?=\d{4}$)/, '\u00a0')}</p>}
        </div>

        {/* ΜΙΑ ΚΕΝΤΡΑΡΙΣΜΕΝΗ ΣΤΗΛΗ. Το πλαϊνό ευρετήριο αφαιρέθηκε: σε στήλη
            260 εικονοστοιχείων κάθε γραμμή είχε τρία με τέσσερα κενά για να
            μοιράσει το υπόλοιπο της στοίχισης, οπότε είτε τέντωνε ορατά είτε
            έσπαγε λέξεις που δεν έπρεπε. Το πρόβλημα ήταν το ΜΕΤΡΟ, όχι η
            ρύθμιση. Η δομή δεν χάθηκε: τα ΜΕΡΗ μένουν μέσα στο κείμενο και
            χωρίζουν τις ενότητες σε ομάδες, με γραμμή από πάνω τους. */}
        <div className="lg-grid">

          {/* Η ΣΤΗΛΗ ΕΙΝΑΙ ΤΟ ΜΕΤΡΟ. Καμία παράγραφος από μέσα δεν βάζει δικό
              της πλάτος: 712 εικονοστοιχεία στα 15 βγάζουν γραμμές ογδόντα
              εννέα χαρακτήρων και κάθε γραμμή τελειώνει εκεί που τελειώνει
              και η προηγούμενη. */}
          {/* ΣΤΗΝ ΜΕΓΑΛΗ ΟΘΟΝΗ ΤΟ ΕΥΡΕΤΗΡΙΟ ΓΙΝΕΤΑΙ ΔΕΞΙΑ ΣΤΗΛΗ. Βγήκε από το
              `lg-body` ώστε το πλέγμα να το στείλει στο πλάι· στο DOM μένει
              πρώτο, για το πληκτρολόγιο και το κινητό (globals.css, `.lg-grid`). */}
          <nav aria-label={contents} className="lg-toc">
            <details className="lg-toc-m"><summary>{contents} ({blocks.length})</summary>{toc}</details>
            <div className="lg-toc-d"><div className="lg-toc-h">{contents}</div>{toc}</div>
            <TocSpy />
          </nav>
          <div className="lg-body">
            {blocks.map((b, i) => (
              <section key={i} id={ids[i]} style={{ scrollMarginTop: 24, marginTop: i === 0 ? 0 : 'clamp(30px,4vw,46px)' }}>
                {/* ΤΑ ΜΕΡΗ ΕΙΝΑΙ ΕΠΙΚΕΦΑΛΙΔΕΣ, ΟΧΙ ΔΙΑΚΟΣΜΗΣΗ. Ηταν `<div>`: ο
                    αναγνώστης οθόνης που πλοηγείται με επικεφαλίδες πηδούσε τις
                    πέντε με έξι ομάδες πάνω στις οποίες στηρίζεται η δομή. Μέρος
                    h2, ενότητα h3· η όψη μένει ίδια. Και ο αριθμός παίρνει τελεία
                    για τον αναγνώστη, αλλιώς το όνομα της ενότητας ακουγόταν
                    «1Υπεύθυνος επεξεργασίας». */}
                {/* ΜΙΑ ΑΡΙΘΜΗΣΗ, ΟΧΙ ΔΥΟ (14/11/2026). Το μέρος έγραφε «Α.» και η
                    ενότητα από κάτω «1»: δύο συστήματα στην ίδια ματιά. Το γράμμα
                    φεύγει από την ΟΨΗ· το κείμενο του μέρους μένει όπως γράφτηκε
                    στη σελίδα. Ο αριθμός της ενότητας παίρνει το μέγεθος του
                    τίτλου, άρα και τη γραμμή βάσης του (`.lg-h`, globals.css). */}
                {b.part && <h2 className={i === 0 ? 'lg-part lg-part-first' : 'lg-part'}>{b.part.replace(/^[Α-ΩA-Z]\.\s+/u, '')}</h2>}
                <h3 className="lg-h" style={{ fontSize: 'clamp(18px,2.2vw,21px)', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.3, margin: '0 0 12px' }}>
                  <span className="lg-h-n">{i + 1}<span className="sr-only">. </span></span>
                  <span style={{ textWrap: 'balance' }}>{b.h}</span>
                </h3>
                {hy(b.body, true, LEGAL_MIN_WORD)}
              </section>
            ))}

            {hy(closing, true, LEGAL_MIN_WORD)}

            {/* Η ΣΕΙΡΑ ΕΧΕΙ ΟΝΟΜΑ, ΓΙΑΤΙ ΤΗΝ ΚΡΙΝΕΙ ΕΛΕΓΧΟΣ. Χωρίς κλάση, ο
                έλεγχος «καμία σελίδα δεν δείχνει στον εαυτό της» έψαχνε τη
                διαδρομή σε ΟΛΟΚΛΗΡΟ το HTML — και την έβρισκε στο υποσέλιδο,
                που δείχνει και στις τρεις. Περνούσε ή έπεφτε για λάθος λόγο. */}
            <div className="lg-siblings" style={{ marginTop: 'clamp(32px,4vw,48px)', paddingTop: 20, borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'baseline' }}>
              {trustPages(locale).filter(([href]) => href !== self).map(([href, label]) => (
                <Link key={href} href={href} className="lp-link po-tap" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>{label}</Link>
              ))}
              {/* Η ΗΜΕΡΟΜΗΝΙΑ ΣΤΟ ΚΕΝΟ ΔΕΞΙΑ ΤΗΣ ΣΕΙΡΑΣ. Οι δύο αδελφοί σύνδεσμοι
                  αφήνουν λευκό το δεξί μισό· το `margin-left:auto` σπρώχνει εκεί την
                  «Τελευταία ενημέρωση», ώστε να μη μένει κενό και να μη φορτώνει την
                  εισαγωγή. Σε στενή οθόνη τυλίγεται στη δική της γραμμή, δεξιά. */}
              {meta && <span className="lg-updated" style={{ marginLeft: 'auto', color: 'var(--text-tertiary)', fontSize: 13, whiteSpace: 'nowrap' }}>{meta}</span>}
            </div>
          </div>
        </div>
      </main>

      <PublicFooter locale={locale} />
    </div>
  );
}

/** Κάθε ενότητα καθαρού κειμένου: παράγραφοι, προαιρετική λίστα, σημείωση. */
export interface LegalSection {
  h: string; p?: string[]; list?: string[]; note?: string; id?: string; part?: string;
  /** Κάθε στοιχείο της λίστας είναι «Ετικέτα: κείμενο» και η ετικέτα γράφεται έντονα. */
  labelled?: boolean;
  /** Παράγραφοι ΜΕΤΑ τη λίστα: η λίστα δεν είναι πάντα το τέλος της ενότητας. */
  after?: string[];
  /** Έντυπο προς αντιγραφή (π.χ. το υπόδειγμα υπαναχώρησης), μετά τα υπόλοιπα. */
  form?: { label: string; lines: readonly string[] };
}

/** Απόρρητο και Όροι: μόνο κείμενο, άρα δηλώνονται ως δεδομένα, όχι ως JSX. */
export function LegalShell({ title, updated, version, intro, sections, disclaimer, self, locale = 'el', notice }: {
  locale?: Locale; notice?: ReactNode;
  title: string; updated: string; intro: string; sections: LegalSection[]; disclaimer?: string;
  /** Η έκδοση που γράφεται στην απόδειξη συγκατάθεσης (`POLICY_VERSION`). */
  version?: string;
  /** Η διαδρομή της σελίδας· βλ. `LegalLayout.self`. */
  self: string;
}) {
  const ids = sectionAnchors(sections);
  const ctx: RefContext = { self, locale, anchors: new Map(sections.map((s, i) => [s.h, ids[i]])) };
  const en = locale === 'en', U = LEGAL_UI_EN;
  const refs = (t: string) => withRefs(t, ctx);
  return (
    <LegalLayout
      self={self}
      locale={locale}
      notice={notice}
      eyebrow={en ? U.eyebrow : 'Νομικά'}
      title={title}
      intro={intro}
      meta={en ? U.updated(updated) : `Τελευταία ενημέρωση: ${updated}`}
      // Η ΕΚΔΟΣΗ ΔΙΑΒΑΖΕΤΑΙ ΩΣ ΗΜΕΡΟΜΗΝΙΑ ΚΑΙ ΑΥΞΟΝ: «12/11/2026 (2)» για τη
      // δεύτερη έκδοση της ίδιας μέρας (lib/legal/identity.ts).
      // Η ΕΚΔΟΣΗ, ΧΩΡΙΣ ΤΟ ΔΕΥΤΕΡΟ ΣΤΟΙΧΕΙΟ (14/11/2026). Η γραμμή έγραφε
      // «Έκδοση 12/11/2026 (2) · Τελευταία ενημέρωση: Νοέμβριος 2026»: δύο
      // ημερομηνίες για το ίδιο πράγμα στην πρώτη οθόνη. Μένει η πλήρης έκδοση,
      // με το αύξον της ίδιας μέρας: αυτή υπόσχεται το κείμενο ότι αλλάζει σε
      // κάθε αλλαγή. Ημερομηνία ισχύος δεν αποθηκεύεται χωριστά, άρα δεν
      // γράφεται. Η «Τελευταία ενημέρωση» μένει στη σειρά των αδελφών σελίδων.
      // Ιδια γραμμή στα αγγλικά (`versionOnly`).
      version={version ? (en ? U.versionOnly(versionDate(version), versionSuffix(version)) : `Έκδοση ${grDate(versionDate(version))}${versionSuffix(version)}`) : undefined}
      versionId={version}
      blocks={sections.map(s => ({
        id: s.id,
        h: s.h,
        part: s.part,
        body: (
          <>
            {(s.p || []).map((para, j) => <p key={j} className="lg-p">{refs(para)}</p>)}
            {s.list && <ul className="lg-ul">{s.list.map((li, j) => <li key={j}>{s.labelled ? withLead(li, ctx) : refs(li)}</li>)}</ul>}
            {(s.after || []).map((para, j) => <p key={`a${j}`} className="lg-p">{refs(para)}</p>)}
            {s.note && <p className="lg-note">{refs(s.note)}</p>}
            {s.form && <LegalForm label={s.form.label} lines={s.form.lines} />}
          </>
        ),
      }))}
      closing={disclaimer ? <p className="lg-note lg-closing">{refs(disclaimer)}</p> : undefined}
    />
  );
}
