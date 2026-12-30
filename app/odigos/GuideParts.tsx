// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΚΟΙΝΑ ΚΟΜΜΑΤΙΑ ΤΩΝ ΤΕΣΣΑΡΩΝ ΟΔΗΓΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Κάθε οδηγός έγραφε με το χέρι τη στήλη, την ημερομηνία, τις πηγές, τις
// συχνές ερωτήσεις και το δομημένο σχήμα, τέσσερις φορές. Οι διορθώσεις
// έπρεπε να γίνουν τέσσερις φορές και η πρώτη που ξεχνιόταν άφηνε έναν οδηγό
// διαφορετικό από τους άλλους: π.χ. το «+» των ερωτήσεων που διάβαζε ο
// αναγνώστης οθόνης ως «συν», ή ο οδηγός απόδοσης χωρίς ημερομηνία.
//
// Server Components, καμία εξάρτηση από 'use client' (εκτός του BackLink).
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { siteUrl, TEAM_NAME } from '@/lib/core/site';
import { organizationNode, ORG_REF, WEBSITE_ID, shareImageNode } from '@/lib/seo/organization';
import { grDate } from '@/lib/core/format';
import { monthGen, monthShort } from '@/lib/core/months';
import { T } from '@/components/tokens';
import DotRow from '@/components/DotRow';
import { SectionHead, WRAP, WRAP_PAD } from '../PublicChrome';
import { LINK_STYLE } from '../linkStyle';
import { BackLink } from '../BackLink';
import { TocSpy } from '../TocSpy';
import { Glance, type GlanceFact } from '../Glance';

export type { GlanceFact };
import { FaqPlus } from '../FaqPlus';
import { refsOnly } from '@/components/Hyphen';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { signupCta, signupCtaEn } from '@/lib/billing/trialOffer';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { localHref } from '@/lib/i18n/paths';
import type { Locale } from '@/lib/i18n/locale';
import { PRODUCT_NAME } from '@/lib/core/site';
import { GUIDE_NEXT } from './guideNext';
import { LISTED_GUIDES, guideShareImageUrl, relatedGuides, type Guide } from './guides';
import { ruleRows, oldestCheck, distinctSources } from '../thema/rules';
import { hubsOfGuide, hubPath, METHOD_PATH, METHOD_LABEL } from '../thema/hubs';

const HUB = { href: '/odigos', label: 'Οδηγοί' } as const;

/** Η υπογραφή των οδηγών, η ίδια με των υπολογιστών (app/toolSeo.tsx). */

/** Μια ερώτηση με προαιρετικό σύνδεσμο κάτω από την απάντηση (όχι στο σχήμα). */
export type GuideFaqItem = { q: string; a: string; link?: { href: string; label: string } };

/** Το στυλ του συνδέσμου μέσα στο κείμενο ζει στο PublicChrome, κοινό με το «Ποιοι είμαστε». */
export { LINK_STYLE };

/**
 * Η ΣΤΗΛΗ ΤΟΥ ΟΔΗΓΟΥ ΕΧΕΙ ΜΕΤΡΟ ΑΝΑΓΝΩΣΗΣ. Στα 1440 το κείμενο έπιανε όλο το
 * 1044 του WRAP, περίπου 150 χαρακτήρες ανά γραμμή. Η σελίδα κρατά το WRAP,
 * ώστε η επιστροφή να στέκεται κάτω από το λογότυπο. Η στήλη `.gd` είναι το
 * μέτρο (720, ή από τα 1100 το `--rd-col` δίπλα στη στήλη) και ό,τι είναι μέσα
 * της κλείνει στην ίδια δεξιά άκρη (globals.css, «ΣΕΛΙΔΑ ΑΝΑΓΝΩΣΗΣ ΜΕ ΣΤΗΛΗ»).
 */
export function GuideMain({ children, rail }: { children: ReactNode; rail?: GuideRailProps }) {
  return (
    // ΚΑΝΕΝΑ ΜΑΛΑΚΟ ΕΝΩΤΙΚΟ ΣΤΟ ΚΕΙΜΕΝΟ ΤΟΥ ΟΔΗΓΟΥ, ΟΥΤΕ ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ (13.10.2026).
    // Το `data-nohy` κρατά έξω τον στοιχειοθέτη της σελίδας (lib/ui/typeset.ts,
    // από το components/JustifyPolish.tsx), που αλλιώς τα ξανάβαζε στο DOM μετά
    // τη φόρτωση. Τον συλλαβισμό, όπου υπάρχει λεξικό, τον κάνει ο περιηγητής
    // (globals.css, «ΟΙ ΟΔΗΓΟΙ ΣΤΟΙΧΙΖΟΝΤΑΙ ΑΡΙΣΤΕΡΑ»).
    <main className="pf-read po-grid" data-nohy="" style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
      <div className="gd-layout">
        <div className="gd">
          <BackLink parent={HUB} />
          {/* ΟΛΟ ΤΟ ΣΩΜΑ ΠΕΡΝΑ ΑΠΟ ΤΟ `refsOnly()` ΕΔΩ, ΜΙΑ ΦΟΡΑ: κρατά τις
              παραπομπές αδιάσπαστες (`bindRefs`) και ΔΕΝ βάζει μαλακά ενωτικά.
              Ως 13.10.2026 εδώ ήταν το `hy()`· με την αριστερή στοίχιση και το
              `hyphens: none` (07.10.2026) τα ενωτικά του δεν έκοβαν τίποτα,
              αλλά έμεναν στο κείμενο και χάλαγαν την αντιγραφή και την
              αναζήτηση. Επικεφαλίδες, κουμπιά και πίνακες μένουν ακέραια
              (components/Hyphen.tsx, NO_HY). */}
          {refsOnly(children)}
        </div>
        {/* Η ΣΤΗΛΗ ΜΕΤΑ ΤΟ ΚΕΙΜΕΝΟ ΣΤΟ DOM (21/12/2026): ο αναγνώστης οθόνης και η
            μηχανή διαβάζουν πρώτα τον τίτλο και την απάντηση· το πλέγμα τη βάζει
            δεξιά. */}
        {rail && <GuideRail {...rail} />}
      </div>
    </main>
  );
}

type GuideRailProps = {
  sections: readonly GuideSection[];
  /**
   * Ο υπολογισμός του οδηγού, ο ίδιος με το `GuideCta` πιο κάτω. Με `note` η γραμμή
   * κάτω από το κουμπί αλλάζει: όταν η δράση δεν είναι υπολογισμός αλλά άλλος οδηγός,
   * το «Στη συσκευή, χωρίς εγγραφή» δεν περιγράφει αυτό που ανοίγει.
   */
  cta: { href: string; action: string; note?: string };
  /**
   * «Με μια ματιά»: τα τρία ως πέντε νούμερα που ψάχνει όποιος ανοίγει τον
   * οδηγό, ΑΠΟ ΤΟΝ ΚΩΔΙΚΑ (lib/tax/**, lib/billing/**), ποτέ γραμμένα στο χέρι.
   */
  glance?: readonly GlanceFact[];
  /** Ο οδηγός: από τους κανόνες του (`rules`) βγαίνουν η πηγή και ο έλεγχος κάτω από το «Με μια ματιά». */
  guide?: Guide;
};

/** Οι λέξεις της στήλης, ώστε η ίδια στήλη να υπηρετεί και τους αγγλικούς οδηγούς. */
export type RailWords = { toc: string; glance: string; note: string; sources: string };
/** Η φράση κάτω από κάθε δράση υπολογισμού των οδηγών, ουδέτερη (docs/org/fonitiko-yfos.md). */
const CALC_NOTE = 'Στη συσκευή, χωρίς εγγραφή.';
const RAIL_EL: RailWords = { toc: 'Σε αυτόν τον οδηγό', glance: 'Με μια ματιά', note: CALC_NOTE, sources: 'Πηγές και ημερομηνίες στο τέλος του οδηγού.' };

/**
 * Η ΔΕΞΙΑ ΣΤΗΛΗ ΤΗΣ ΜΕΓΑΛΗΣ ΟΘΟΝΗΣ (από τα 1100, globals.css «ΣΕΛΙΔΑ ΑΝΑΓΝΩΣΗΣ
 * ΜΕ ΣΤΗΛΗ»). Ως 21/12/2026 είχε μόνο τα περιεχόμενα και ένα κουμπί και
 * ξεκινούσε 370 εικ. δεξιότερα από το τέλος των παραγράφων. Τώρα τελειώνει στη
 * δεξιά άκρη της κεφαλίδας και κρατά: τα περιεχόμενα, καρφωμένα όσο κυλάς με
 * την ενότητα που διαβάζεις σημειωμένη, το «Με μια ματιά» και τον υπολογισμό.
 * Το μέτρο του κειμένου δεν αλλάζει. Κάτω από τα 1100 η στήλη κρύβεται και μένει
 * το ευρετήριο μέσα στο κείμενο (`GuideToc`) και η κάρτα στο τέλος (`GuideCta`).
 */
export function ReadingRail({ items, cta, glance, words, foot }: {
  items: readonly { id: string; title: string }[];
  cta: { href: string; action: string };
  glance?: readonly GlanceFact[];
  words: RailWords;
  /** Η γραμμή κάτω από το «Με μια ματιά»· χωρίς αυτήν, η γενική των λέξεων. */
  foot?: string;
}) {
  return (
    <aside className="gd-rail" aria-label={words.toc}>
      <nav aria-label={words.toc} className="lg-toc">
        <div className="lg-toc-d">
          <div className="lg-toc-h">{words.toc}</div>
          <ol className="lg-toc-list">
            {items.map((s, i) => (
              <li key={s.id}><a href={`#${s.id}`}><span className="lg-toc-n">{i + 1}</span>{s.title}</a></li>
            ))}
          </ol>
        </div>
        <TocSpy />
      </nav>
      {glance && glance.length > 0 && <Glance facts={glance} title={words.glance} foot={foot ?? words.sources} />}
      <div className="rd-act">
        <Link href={cta.href} className="lp-cta lp-primary lp-press gd-rail-cta">{cta.action}</Link>
        <p className="rd-act-note">{words.note}</p>
      </div>
    </aside>
  );
}

function GuideRail({ sections, cta, glance, guide }: GuideRailProps) {
  return <ReadingRail items={[...sections, SOURCES_SECTION]} cta={cta} glance={glance} words={cta.note ? { ...RAIL_EL, note: cta.note } : RAIL_EL}
    foot={guide ? glanceFoot(guide) : undefined} />;
}

/**
 * Η ΓΡΑΜΜΗ ΚΑΤΩ ΑΠΟ ΤΟ «ΜΕ ΜΙΑ ΜΑΤΙΑ»: από πού και πότε. Οι πηγές και ο
 * παλαιότερος ανθρώπινος έλεγχος των κανόνων του οδηγού, από το μητρώο ισχύος
 * (lib/legal/validity.ts, μόνο ανάγνωση), όπως τα γράφει και η «Τεκμηρίωση».
 */
function glanceFoot(guide: Guide): string {
  const rows = ruleRows(guide.rules);
  const names = distinctSources(rows).map(x => x.source);
  const checked = oldestCheck(rows);
  return [
    names.length > 0 && `${names.length > 1 ? 'Πηγές' : 'Πηγή'}: ${names.join(', ')}`,
    checked && `έλεγχος κανόνων ${grDate(checked)}`,
  ].filter(Boolean).join('\u00a0·\u00a0') || RAIL_EL.sources;
}

/**
 * Η ΑΚΡΙΒΗΣ ΗΜΕΡΟΜΗΝΙΑ ΚΑΙ ΤΟ ΠΟΥ ΣΤΗΡΙΖΕΤΑΙ Ο ΟΔΗΓΟΣ. Το «όπως ισχύει τον
 * Σεπτέμβριο» δεν έλεγε ποια μέρα και ο οδηγός απόδοσης δεν είχε καθόλου
 * ημερομηνία. Ο σύνδεσμος πάει στις πηγές του ίδιου του οδηγού.
 *
 * ΙΔΙΑ ΓΡΑΦΗ ΜΕ ΤΑ ΕΡΓΑΛΕΙΑ. Εγραφε «27 Σεπτεμβρίου 2026» ενώ η ίδια γραμμή
 * στους υπολογιστές (`ToolSources`) και στις τιμές (`asOfLine`) γράφει
 * «05/10/2026»: η «Τελευταία ενημέρωση» είχε δύο μορφές στον ίδιο ιστότοπο.
 */
export function GuideUpdated({ guide }: { guide: Guide }) {
  return (
    // ΔΥΟ ΗΣΥΧΕΣ ΓΡΑΜΜΕΣ, ΟΧΙ ΤΡΕΙΣ (10/12/2026). Η υπογραφή «Κείμενο: …» δεν
    // έλεγε κάτι που δεν λέει ήδη το `author` του σχήματος (`guideJsonLd`) και
    // πρόσθετε μία γραμμή πριν από την απάντηση. Οι σύνδεσμοι είναι στο χρώμα
    // του κειμένου, όχι μπλε έντονοι: η κεφαλίδα δεν ανταγωνίζεται τον τίτλο.
    // Δεν λέει ότι έλεγξε δικηγόρος ή λογιστής: δεν έχει γίνει τέτοιος έλεγχος.
    // ΜΙΑ ΓΡΑΜΜΗ (κριτική σχεδίασης, 10/12/2026): υπογραφή, ημερομηνία, πηγές.
    // Η νομική βάση και ο έλεγχος των κανόνων κατέβηκαν στην «Τεκμηρίωση».
    <div className="gd-meta">
      {/* ΚΑΘΕ ΚΟΜΜΑΤΙ ΟΛΟΚΛΗΡΟ ΣΤΗ ΣΕΙΡΑ ΤΟΥ (25/12/2026). Με αδιάσπαστα κενά γύρω
          από τη «·» η γραμμή έσπαγε στα 390 μέσα στο «Τελευταία / ενημέρωση».
          Η `DotRow` σπάει μόνο ανάμεσα στα κομμάτια και κρύβει τη «·» της
          αλλαγής σειράς: ούτε στο τέλος ούτε στην αρχή της. */}
      <p>
        <DotRow>
          {GUIDE_AUTHOR}
          <>Τελευταία ενημέρωση{'\u00a0'}<time dateTime={guide.updated}>{grDate(guide.updated)}</time></>
          {/* Η ημέρα ελέγχου των πηγών, μόνο όταν ο οδηγός τη δηλώνει. */}
          {guide.checkedAt && <>Έλεγχος πηγών{'\u00a0'}<time dateTime={guide.checkedAt}>{grDate(guide.checkedAt)}</time></>}
          <a href={`#${SOURCES_SECTION.id}`} className="lp-link" style={META_LINK}>Πηγές</a>
        </DotRow>
      </p>
    </div>
  );
}

/** Η υπογραφή, με τη γραφή της μάρκας. */
const GUIDE_AUTHOR = TEAM_NAME;

/** Οι σύνδεσμοι της κεφαλίδας του οδηγού: στο χρώμα του κειμένου, με λεπτή υπογράμμιση. */
const META_LINK: CSSProperties = { color: 'var(--text-secondary)', fontWeight: 500, whiteSpace: 'nowrap' };
/** Ο ίδιος, όταν η «·» πριν από αυτόν είναι αδιάσπαστη: σπάει μέσα του. */
const META_LINK_WRAP: CSSProperties = { ...META_LINK, whiteSpace: 'normal' };

/**
 * Η ΝΟΜΙΚΗ ΒΑΣΗ ΚΑΙ Ο ΕΛΕΓΧΟΣ ΤΗΣ, ΣΤΗΝ ΚΕΦΑΛΙΔΑ (17/11/2026). Οι πηγές ζούσαν
 * μόνο στο τέλος του οδηγού και κανένα σημείο δεν έλεγε πότε κοίταξε άνθρωπος
 * τους κανόνες του. Τώρα η κεφαλίδα γράφει τις επίσημες πηγές των κανόνων του
 * (`rules`, guides.ts) και τον ΠΑΛΑΙΟΤΕΡΟ ανθρώπινο έλεγχό τους στο μητρώο
 * ισχύος: τόσο φρέσκος είναι ο οδηγός όσο ο πιο παλιός του κανόνας. Χωρίς
 * ανθρώπινο έλεγχο δεν γράφεται ημερομηνία. Μετά, το θέμα του και η μεθοδολογία.
 */
function GuideBasis({ guide }: { guide: Guide }) {
  const rows = ruleRows(guide.rules);
  const sources = distinctSources(rows);
  const checked = oldestCheck(rows);
  const hub = hubsOfGuide(guide.href)[0];
  // Αδιάσπαστα γύρω από τη «·» (lib/ui/metaLine.ts): δεν μένει στην άκρη της σειράς.
  const dot = '\u00a0·\u00a0';
  return (
    <p>
      {sources.length > 0 && <>
        {'Νομική βάση: '}
        {sources.map((x, i) => (
          <span key={x.source}>
            {i > 0 && ', '}
            <a href={x.href} target="_blank" rel="noopener noreferrer" className="lp-link" style={META_LINK}>{x.source}</a>
          </span>
        ))}
      </>}
      {/* Τα κομμάτια σπάνε μέσα τους: με αδιάσπαστες «·» και συνδέσμους nowrap η
          ουρά γινόταν μία λέξη πλατύτερη από τα 320. */}
      {checked && <>{dot}Έλεγχος κανόνων{'\u00a0'}<time dateTime={checked}>{grDate(checked)}</time></>}
      {hub && <>{dot}<Link href={hubPath(hub)} className="lp-link" style={META_LINK_WRAP}>{hub.label}</Link></>}
      {dot}
      <Link href={METHOD_PATH} className="lp-link" style={META_LINK_WRAP}>{METHOD_LABEL}</Link>
    </p>
  );
}

/**
 * Η ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ ΚΑΤΩ ΑΠΟ ΤΗΝ ΕΠΙΚΕΦΑΛΙΔΑ (13/11/2026). Ο αναγνώστης που
 * έρχεται από την αναζήτηση ρωτά ένα πράγμα («πώς υπολογίζεται ο ΕΝΦΙΑ», «πότε
 * πληρώνεται») και η απάντηση βρισκόταν δύο ενότητες πιο κάτω. Δύο ή τρεις
 * προτάσεις, με τους αριθμούς από τη μηχανή όπως και το υπόλοιπο σώμα. Μόνο
 * σύμβολα σχεδίασης: απόσταση και γωνίες από το `T`, χρώματα από μεταβλητές.
 */
export function GuideQuickAnswer({ children, label = 'Σύντομη απάντηση' }: { children: ReactNode; label?: string }) {
  // ΤΜΗΜΑ ΜΕ ΓΡΑΜΜΗ, ΟΧΙ ΚΟΥΤΙ (10/12/2026). Ήταν κάρτα με μπλε πλευρά σε
  // χρωματιστό φόντο· στη γλώσσα της αρχικής C είναι λεπτή γραμμή από πάνω,
  // ετικέτα σε αραιά κεφαλαία και η απάντηση λίγο μεγαλύτερη από το σώμα
  // (globals.css, `.gd-quick*`).
  return (
    <section aria-label={label} className="gd-quick">
      <div className="gd-quick-k">{label}</div>
      <p className="gd-quick-p">{children}</p>
    </section>
  );
}

/**
 * ΤΟ ΕΠΟΜΕΝΟ ΒΗΜΑ, ΑΜΕΣΩΣ ΜΕΤΑ ΤΗ ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (30/12/2026). Τι κάνει το
 * PROPERWISE για το θέμα του οδηγού, το κουμπί της εγγραφής και δίπλα ο
 * υπολογισμός ή το υπόδειγμα. Οι λέξεις στο `guideNext.ts`, η μέτρηση εκεί.
 */
export function GuideNext({ guide, tool, locale = 'el', entry = 'guide' }: {
  guide: Pick<Guide, 'href'>;
  /** Ο υπολογισμός του οδηγού, ο ίδιος με το `GuideCta`. Το `jump` του οδηγού προηγείται. */
  tool?: { href: string; action: string };
  locale?: Locale;
  /** Το σημείο εισόδου της μέτρησης· `calculator` στον κόμβο των υπολογισμών. */
  entry?: 'guide' | 'calculator';
}) {
  const step = GUIDE_NEXT[guide.href]?.[locale];
  if (!step) return null;
  const second = step.jump ? { href: `#${step.jump.id}`, action: step.jump.label }
    : tool && !tool.href.includes('/signup') ? tool : null;
  const en = locale === 'en';
  return (
    <aside aria-label={PRODUCT_NAME} className="gd-next po-noprint">
      <div className="gd-quick-k">{en ? `With ${PRODUCT_NAME}` : `Στο ${PRODUCT_NAME}`}</div>
      <p className="gd-next-p">{step.line}</p>
      <div className="gd-next-row">
        <Link href={localHref(locale, withSignupEntry('/signup', entry))} className="lp-cta lp-primary lp-press gd-next-cta">{en ? signupCtaEn() : signupCta()}</Link>
        {second && <Link href={second.href} className="lp-link po-tap gd-next-alt">{second.action}</Link>}
      </div>
    </aside>
  );
}

// ── ΗΜΕΡΟΜΗΝΙΕΣ ΣΤΟ ΚΕΙΜΕΝΟ ΚΑΙ ΣΤΟΥΣ ΠΙΝΑΚΕΣ ΤΩΝ ΟΔΗΓΩΝ ─────────────────────
// Ήταν γραμμένες δύο φορές, ίδιες, στον οδηγό ΕΝΦΙΑ 2026 και στον οδηγό
// προθεσμιών (07/10/2026). Η πρώτη διόρθωση στη μία θα άφηνε την άλλη πίσω και
// οι δύο σελίδες θα έγραφαν την ίδια δόση διαφορετικά.

/** «31 Μαρτίου 2027» από ISO ημερομηνία. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${monthGen(m - 1)} ${y}`;
}

/** «15 Απριλίου» από ISO ημερομηνία: για κανόνες που επαναλαμβάνονται κάθε χρόνο. */
export function dayMonth(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${monthGen(m - 1)}`;
}

/**
 * Ημέρα, μήνας, έτος σε τρεις κάθετες για τη στήλη ημερομηνιών («26 Φεβ 2027»).
 * Με ολόκληρο τον μήνα η στήλη έπιανε τα μισά 390 του κινητού και οι τίτλοι
 * έσπαγαν σε τέσσερις σειρές. Η μέρα γεμίζει με διάστημα ψηφίου (U+2007), ώστε
 * το «5» και το «30» να στοιχίζονται.
 */
export function dateCells(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return <>
    <span>{String(d).padStart(2, '\u2007')}</span>{' '}
    <span className="gd-date-m">{monthShort(m - 1)}</span>{' '}
    <span>{y}</span>
  </>;
}

/** Μια αριθμημένη ενότητα του οδηγού: η άγκυρα, το «πάνω» και ο τίτλος της. */
export type GuideSection = { id: string; over: string; title: string };

/** Η ενότητα των πηγών, ίδια σε κάθε οδηγό· τα περιεχόμενα την προσθέτουν μόνα τους. */
const SOURCES_SECTION = { id: 'piges', title: 'Νομική βάση και πηγές' } as const;

/** Κεφαλίδα ενότητας μέσα στον οδηγό. */
export function GuideH2({ over, title, id }: { over: string; title: string; id?: string }) {
  return <div id={id} style={{ marginTop: 'clamp(40px,5vw,60px)', marginBottom: 16 }}><SectionHead over={over} title={title} /></div>;
}

/**
 * ΤΑ ΠΕΡΙΕΧΟΜΕΝΑ ΤΟΥ ΟΔΗΓΟΥ, ΟΠΩΣ ΣΤΙΣ ΝΟΜΙΚΕΣ ΣΕΛΙΔΕΣ. Ο οδηγός ΕΝΦΙΑ είναι
 * 5.500 εικονοστοιχεία με έξι ενότητες και ο αναγνώστης που ήθελε μόνο τις
 * απαλλαγές κυλούσε στα τυφλά. Ίδιες κλάσεις με το legal-shell: κουτί δύο
 * στηλών στον υπολογιστή, πτυσσόμενο στο κινητό. Οι τίτλοι έρχονται από τον
 * ίδιο πίνακα που τροφοδοτεί τις κεφαλίδες, οπότε δεν ξεφεύγουν.
 */
/** Ο κατάλογος των ενοτήτων, ίδιος στο κείμενο και στη δεξιά στήλη. */
function TocList({ sections }: { sections: readonly GuideSection[] }) {
  return (
    <ol className="lg-toc-list">
      {[...sections, SOURCES_SECTION].map((s, i) => (
        <li key={s.id}>
          <a href={`#${s.id}`}><span className="lg-toc-n">{i + 1}</span>{s.title}</a>
        </li>
      ))}
    </ol>
  );
}

export function GuideToc({ sections }: { sections: readonly GuideSection[] }) {
  const list = <TocList sections={sections} />;
  return (
    <nav aria-label="Σε αυτόν τον οδηγό" className="lg-toc" style={{ marginTop: 'clamp(24px,3vw,32px)' }}>
      <details className="lg-toc-m"><summary>Σε αυτόν τον οδηγό</summary>{list}</details>
      <div className="lg-toc-d"><div className="lg-toc-h">Σε αυτόν τον οδηγό</div>{list}</div>
    </nav>
  );
}

/**
 * Η ενότητα «Νομική βάση και πηγές», όπου δείχνει η γραμμή της ημερομηνίας.
 * Χωρίς το σήμα «Νομική βάση»: ακριβώς από πάνω του στεκόταν ο τίτλος με τις
 * ίδιες λέξεις.
 */
export function GuideSources({ over, sources, guide }: { over: string; sources: ReactNode[]; guide?: Guide }) {
  return (
    <>
      <GuideH2 id={SOURCES_SECTION.id} over={over} title={SOURCES_SECTION.title} />
      {/* Η νομική βάση και ο έλεγχός της, από την κεφαλίδα του οδηγού (10/12/2026). */}
      {guide && <div className="gd-meta gd-basis"><GuideBasis guide={guide} /></div>}
      <div className="po-tool-sources" aria-label={SOURCES_SECTION.title} style={{ display: 'block' }}>
        <ul className="lg-ul">
          {sources.map((s, i) => <li key={i}>{refsOnly(s)}</li>)}
        </ul>
      </div>
    </>
  );
}

/**
 * ΠΙΝΑΚΑΣ ΔΥΟ ΣΤΗΛΩΝ: ΕΤΙΚΕΤΑ ΚΑΙ ΤΙΜΗ. Απλωμένος στα 720 της στήλης άφηνε
 * ~550 εικονοστοιχεία ανάμεσα στο «έως 750€» και στο «2,00€» και το μάτι
 * έχανε τη γραμμή. Η `.gd-table` τον κρατά στενό, με εναλλασσόμενο φόντο.
 */
export function GuideTable({ caption, head, rows, min }: {
  caption: string; head: [string, string]; rows: readonly (readonly [string, string])[]; min: string;
}) {
  return (
    <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
      <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
        {/* `po-stack`: κάτω από τα 480 ετικέτα και τιμή στην ίδια λωρίδα (globals.css). */}
        <table className="po-table po-stack" style={{ '--tbl-min': min } as CSSProperties}>
          <caption>{caption}</caption>
          <thead>
            <tr><th scope="col">{head[0]}</th><th scope="col" className="num">{head[1]}</th></tr>
          </thead>
          <tbody>
            {rows.map(([a, b]) => (
              <tr key={a}><th scope="row">{a}</th><td className="num">{b}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Η ΕΠΟΜΕΝΗ ΚΙΝΗΣΗ ΤΟΥ ΑΝΑΓΝΩΣΤΗ ΕΙΝΑΙ ΚΟΥΜΠΙ, ΟΧΙ ΣΥΝΔΕΣΜΟΣ ΣΕ ΠΑΡΑΓΡΑΦΟ.
 * Ο υπολογισμός και οι άλλοι οδηγοί στέκονταν ως τρεις ισοβαρείς σύνδεσμοι
 * στην ίδια πρόταση και η κύρια ενέργεια δεν ξεχώριζε. Οι οδηγοί πάνε στο
 * «Διάβασε ακόμη»· εδώ μένει ο υπολογισμός, με τη σταθερή φράση των δημόσιων
 * υπολογισμών κάτω από το κουμπί.
 */

export function GuideCta({ title, href, action, children, over = 'Υπολογισμός', note = CALC_NOTE }: {
  title: string; href: string; action: string; children: ReactNode;
  /** Η ετικέτα πάνω από τον τίτλο και η γραμμή κάτω από το κουμπί, όταν η δράση δεν είναι υπολογισμός. */
  over?: string; note?: string;
}) {
  return (
    // `gd-end-cta`: στην οθόνη με τη στήλη το κουμπί της στήλης οδηγεί ήδη στον
    // ίδιο υπολογισμό· η κάρτα μένει για το κινητό (globals.css).
    <section className="po-tool-more gd-end-cta" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
      <SectionHead over={over} title={title} />
      <div style={{
        padding: 'clamp(16px, 4vw, 22px)', borderRadius: T.radius.card,
        border: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)',
      }}>
        <p style={{ margin: '0 0 16px', fontSize: 15, lineHeight: 1.65, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
          {children}
        </p>
        <Link href={href} className="lp-cta lp-primary lp-press" style={{
          // ΣΤΟ ΚΙΝΗΤΟ Η ΦΡΑΣΗ ΜΠΟΡΕΙ ΝΑ ΜΗ ΧΩΡΑ ΣΕ ΜΙΑ ΓΡΑΜΜΗ. Με σταθερό ύψος το
          // «Υπολόγισε τον φόρο των ενοικίων σου» έσπαγε σε δύο γραμμές, το «σου»
          // έμενε μόνο του και ακουμπούσε το κάτω χείλος (έλεγχος 6/10, 390px).
          // Ελάχιστο ύψος αντί για σταθερό, ισορροπημένη αλλαγή γραμμής.
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: T.h.lg,
          padding: '10px 24px', maxWidth: '100%', textAlign: 'center', lineHeight: 1.3, textWrap: 'balance',
          borderRadius: T.radius.pill, fontSize: 14, fontWeight: 700, textDecoration: 'none',
        }}>
          {action}
        </Link>
        <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-tertiary)' }}>
          {note}
        </p>
      </div>
    </section>
  );
}


/**
 * ΟΙ ΣΥΧΝΕΣ ΕΡΩΤΗΣΕΙΣ. Το «+» είναι διακόσμηση και κρύβεται από τον αναγνώστη
 * οθόνης, που αλλιώς διάβαζε «...ανά διανυκτέρευση; συν». Όπου η απάντηση
 * παραπέμπει σε άλλη σελίδα, ο σύνδεσμος μπαίνει κάτω της.
 */
export function GuideFaq({ title, faq }: { title: string; faq: GuideFaqItem[] }) {
  return (
    <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
      <SectionHead over="Συχνές ερωτήσεις" title={title} />
      <div style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        {faq.map(f => (
          <details key={f.q} className="lp-faq">
            <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '17px 0', fontSize: 15,
              fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              {f.q}
              <FaqPlus style={{ color: 'var(--accent)' }} />
            </summary>
            <p style={{ margin: '0 0 18px', fontSize: 15, lineHeight: 1.65, color: 'var(--text-secondary)' }}>
              {refsOnly(f.a)}
            </p>
            {f.link && (
              <p style={{ margin: '-6px 0 18px', fontSize: 14 }}>
                <Link href={f.link.href} className="lp-link" style={LINK_STYLE}>{f.link.label}</Link>
              </p>
            )}
          </details>
        ))}
      </div>
    </section>
  );
}

/**
 * Οι άλλοι οδηγοί, ώστε κανένας να μη μένει αδιέξοδο.
 *
 * ΤΕΣΣΕΡΙΣ, ΟΧΙ ΟΛΟΙ. Με τέσσερις οδηγούς η λίστα «όλοι οι άλλοι» ήταν τρεις
 * γραμμές· με εννέα έγινε οκτώ παράγραφοι στο τέλος κάθε σελίδας. Η σειρά
 * ζει στο `relatedGuides` (guides.ts): πρώτα έως δύο του ίδιου εργαλείου ή
 * θέματος, μετά κυκλικά· ο κόμβος /odigos κρατά ολόκληρη τη λίστα.
 */
const RELATED_MAX = 4;
/**
 * Το `exclude` κρατά έξω οδηγούς που η σελίδα δεν πρέπει να προτείνει, π.χ.
 * οδηγό με ανοιχτό σφάλμα (δες `relatedGuides`). Η σελίδα γράφει δίπλα του γιατί.
 */
export function RelatedGuides({ current, exclude }: { current: Guide; exclude?: readonly string[] }) {
  const related = relatedGuides(current, RELATED_MAX, exclude);
  return (
    <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
      <SectionHead over="Σχετικοί οδηγοί" title="Διάβασε ακόμη" />
      {/* ΚΑΡΤΕΣ, ΟΧΙ ΠΑΡΑΓΡΑΦΟΙ. Τέσσερις κουκκίδες με σύνδεσμο και ολόκληρη
          περιγραφή σε πλήρη στοίχιση διαβάζονταν ως άλλη μία ενότητα κειμένου.
          Μικρές κάρτες, όπως στον κόμβο /odigos: θέμα, τίτλος, μία γραμμή. */}
      <ul className="gd-related">
        {related.map(g => (
          <li key={g.href}>
            <Link href={g.href} className="og-card gd-related-card">
              <span className="gd-related-k">{g.kicker}</span>
              <span className="gd-related-t">{g.title}</span>
              <span className="gd-related-d">{g.desc}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="lg-p" style={{ marginTop: 12 }}>
        <Link href={HUB.href} className="lp-link po-tap" style={LINK_STYLE}>{`Όλοι οι οδηγοί (${LISTED_GUIDES.length})`}</Link>
      </p>
    </section>
  );
}

/**
 * Το δομημένο σχήμα του οδηγού: άρθρο με την εικόνα του οδηγού και δύο
 * ημερομηνίες, διαδρομή Αρχική · Οδηγοί · οδηγός και οι συχνές ερωτήσεις.
 *
 * ΕΝΑ ΟΝΟΜΑ ΑΝΑ ΟΔΗΓΟ. Ο τίτλος του άρθρου είναι η επικεφαλίδα της σελίδας
 * (`headline`) και η διαδρομή κρατά το σύντομο όνομα του καταλόγου, που είναι
 * η αρχή της ίδιας επικεφαλίδας. Ο εκδότης δηλώνεται μία φορά με `@id` και
 * λογότυπο, όπως τον ζητά η Google για άρθρα.
 */
export function guideJsonLd({ guide, headline, description, about, faq }: {
  guide: Guide; headline: string; description: string; about: string; faq: GuideFaqItem[];
}) {
  const url = siteUrl(guide.href);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      // Ο ένας κόμβος του οργανισμού (lib/seo/organization.ts): ένας εκδότης
      // και συγγραφέας, ο ίδιος με την αρχική.
      organizationNode(),
      {
        '@type': 'Article',
        // ΤΑΥΤΟΤΗΤΑ ΤΟΥ ΑΡΘΡΟΥ (έλεγχος SEO, AEO και AIO 23/12/2026): ο μόνος κόμβος
        // του οδηγού χωρίς `@id` και `url`. Με αυτά μια μηχανή ταυτίζει το άρθρο με τη
        // διεύθυνση που παραθέτει και άλλη σελίδα μπορεί να το αναφέρει.
        '@id': `${url}#article`,
        url,
        headline,
        description,
        inLanguage: 'el',
        image: shareImageNode(siteUrl(guideShareImageUrl(guide))),
        datePublished: guide.published,
        dateModified: guide.updated,
        mainEntityOfPage: url,
        // ΜΕΡΟΣ ΤΟΥ ΙΣΤΟΤΟΠΟΥ (έλεγχος SEO 22/12/2026), όπως οι υπολογιστές και το /nea.
        isPartOf: { '@id': WEBSITE_ID },
        author: ORG_REF,
        publisher: ORG_REF,
        about: { '@type': 'Thing', name: about },
        // Οι επίσημες πηγές των κανόνων του (μητρώο ισχύος), όπως τις γράφει η κεφαλίδα.
        citation: distinctSources(ruleRows(guide.rules)).map(x => x.href),
      },
      // Η διαδρομή από την κοινή συνάρτηση (lib/seo/breadcrumbs.ts), όπως στους
      // υπολογιστές και στο /logistes.
      breadcrumbJsonLd([{ name: HUB.label, path: HUB.href }, { name: guide.title, path: guide.href }]),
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
