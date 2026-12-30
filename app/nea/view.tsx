// ═══════════════════════════════════════════════════════════════════════════
// /nea: ΤΙ ΝΕΟ ΣΤΟ PROPERWISE (21/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΣΕΛΙΔΑ ΚΥΚΛΟΦΟΡΙΑΣ, ΛΙΓΑ ΛΟΓΙΑ (21/12/2026). Η κορυφή: διάγραμμα (Claude, το σήμα μας, ChatGPT), τίτλος, μία
// γραμμή χωρίς κόμμα, ένα κουμπί. Από κάτω ένα παράθυρο συνομιλίας: η ερώτηση του
// ανθρώπου, η απάντηση με το εργαλείο που κλήθηκε, το ποσό, η υπόθεση του παραδείγματος,
// η πηγή και ο σύνδεσμος. Αμέσως κάτω τρία γεγονότα (`PROOF`). Μετά δύο κάρτες με
// subgrid, ώστε εικόνα, σήμα, τίτλος, κείμενο, σημάδια και σύνδεσμος να στοιχίζονται:
// το MCP (η σύνδεση με τα εργαλεία της) και το myDATA (τα Εισερχόμενα όπως στην
// εφαρμογή). Το κείμενο και οι πηγές του: app/nea/entries.ts.
//
// ΟΙ ΑΡΙΘΜΟΙ:
//   · Η απάντηση: το παράδειγμα του δημόσιου υπολογιστή ΕΝΦΙΑ (lib/tools/enfiaSpec.ts),
//     από την ίδια μηχανή που καλεί το `enfia_estimate` (lib/tools/enfiaCarry.ts), με
//     την πηγή και την ημερομηνία ελέγχου του μητρώου (lib/facts/taxLimits.ts). Υπολογίζεται
//     στο χτίσιμο, κανένα ψηφίο με το χέρι.
//   · Τα Εισερχόμενα: το παράδειγμα της εφαρμογής (lib/demo/sample.ts): το ακίνητο
//     `DEMO_PROPERTY`, οι δαπάνες ρεύματος και ύδρευσης του `demoExpenses` με ποσό,
//     περιγραφή (χωρίς την ημερομηνία του δείγματος), η κατηγορία από το `categoryLabel`. Ουδέτεροι εκδότες
//     («Πάροχος …») και κανένα ΑΦΜ, όπως ορίζει εκείνο το αρχείο. «Παράδειγμα» στην οθόνη.
//     Το ποσό του υπολογιστή ρεύματος (lib/tools/revma.ts) δοκιμάστηκε και έφερνε τον
//     κατάλογο τιμολογίων σε κοινό κομμάτι: +101 KB στο βάρος του διακομιστή (21/12/2026).
//
// «ΕΠΙΒΕΒΑΙΩΜΕΝΗ ΠΗΓΗ» ΜΟΝΟ ΟΤΑΝ ΙΣΧΥΕΙ: όταν κάθε ομάδα κανόνων που απαντά το MCP έχει
// ανθρώπινο έλεγχο στο μητρώο ισχύος (`checkedAt`). Αλλιώς «με πηγή».
//
// ΤΑ ΣΗΜΑΤΑ ΤΩΝ CLAUDE ΚΑΙ ChatGPT (απόφαση ιδιοκτήτη 21/12/2026, με αρχεία που έδωσε ο
// ίδιος): στο public/brand/partners/, κομμένα μόνο στο λευκό γύρω τους, χωρίς αλλαγή
// χρώματος ή σχήματος, σε 3× από το μέγεθος της οθόνης, πάνω σε λευκό πλακίδιο ίδιου
// μεγέθους ώστε να διαβάζονται και στο σκούρο. Το επίσημο SVG δεν ήταν προσβάσιμο από
// το δίκτυο της εργασίας. Δίπλα στο σήμα του ChatGPT η λέξη στη δική μας γραμματοσειρά,
// ώστε τα δύο πλακίδια να έχουν το ίδιο βάρος. Κάτω η γραμμή εμπορικών σημάτων και
// πουθενά λέξη για συνεργασία ή έγκριση. TODO(ιδιοκτήτης): όταν εγκριθεί η καταχώρηση
// στον κατάλογο κάθε εταιρείας, το πλακίδιο αλλάζει στο επίσημο σήμα «works with» της,
// κατά τις οδηγίες ταυτότητάς της.
//
// ΚΑΝΕΝΑΣ ΔΙΑΚΟΠΤΗΣ Ή ΚΑΤΑΣΤΑΣΗ ΠΟΥ ΔΕΝ ΙΣΧΥΕΙ: το MCP είναι «Σύντομα», οπότε η
// σύνδεσή του δεν ζωγραφίζεται «ενεργή». Ο σύντροφος της συνομιλίας είναι ουδέτερος
// («AI») και όχι σήμα τρίτου. Κανένα μπλε εκτός από το κύριο κουμπί.
//
// ΚΙΝΗΣΗ. Μόνο οι γραμμές του διαγράμματος «χαράζονται» μία φορά στη φόρτωση και
// μόνο χωρίς μειωμένη κίνηση. Σε ηρεμία η σελίδα είναι ολόκληρη.
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΗΣ ΣΥΝΑΡΤΗΣΗ, όπως το /sygkrisi-excel-myaade: το next.config.ts την
// ξαναγράφει στο `NEA_INTERNAL` του διανομέα του /en.
//
// ΔΥΟ ΓΛΩΣΣΕΣ, ΜΙΑ ΣΥΝΘΕΣΗ (29/12/2026). Η `NeaPage` παίρνει τις λέξεις της από πάνω:
// τα ελληνικά είναι το `WORDS_EL` εδώ, τα αγγλικά το `NEA_EN` (lib/i18n/en/whatsNew.ts)
// που δίνει το app/en/whats-new/view.tsx. Οι κάρτες και στις δύο από το entries.ts.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { T } from '@/components/tokens';
import BrandMark from '@/components/BrandMark';
import { siteUrl, SITE, PRODUCT_NAME } from '@/lib/core/site';
import { fmtFor, grDate } from '@/lib/core/format';
import { localHref } from '@/lib/i18n/paths';
import type { Locale } from '@/lib/i18n/locale';
import { TRY_FREE_CTA } from '@/lib/legal/billingWords';
import { SPEC as ENFIA_EXAMPLE } from '@/lib/tools/enfiaSpec';
import { enfiaInputs, enfiaPublicEstimate } from '@/lib/tools/enfiaCarry';
import { taxLimitAsOf } from '@/lib/facts/taxLimits';
import { DEMO_PROPERTY, demoExpenses } from '@/lib/demo/sample';
import { categoryLabel } from '@/lib/expenses/taxonomy';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { organizationNode, ORG_REF } from '@/lib/seo/organization';
import { PublicHeader, PublicFooter, JsonLd, WRAP, WRAP_PAD } from '../PublicChrome';
import { publicMetadata } from '../publicMetadata';
import { NEA_PATH, NEA_LABEL, NEA_UPDATED } from './path';
import { LAUNCHES, MCP, MYDATA, MCP_TOOLS, MCP_TOOL_LABEL, PROOF, sourceWords, type Launch, type NeaTag } from './entries';

const URL = siteUrl(NEA_PATH);
const ENFIA_PATH = '/ypologismos-enfia';
// Το όνομα μέσα στον τίτλο, οπότε το publicMetadata δεν το ξαναβάζει στο τέλος.
const TITLE = `Τι νέο στο ${PRODUCT_NAME}: MCP και σύνδεση με το myDATA`;
const DESC = `Οι υπολογισμοί για ακίνητα σε Claude και ChatGPT, με ${MCP_TOOLS.length} εργαλεία και πηγή σε κάθε απάντηση. `
  + 'Και απευθείας σύνδεση με το myDATA της ΑΑΔΕ για τα παραστατικά.';
/** Οι ομάδες κανόνων που απαντά το MCP με πηγή από το μητρώο ισχύος (lib/mcp/tools.ts, `provenance`). */
export const VERIFIED = (['enfia', 'rent', 'short', 'yield'] as const).every(g => taxLimitAsOf(g).checkedAt !== null);
/** Η γραμμή των εμπορικών σημάτων (απόφαση ιδιοκτήτη 21/12/2026). */
export const TRADEMARKS = `Τα Claude και ChatGPT είναι εμπορικά σήματα των Anthropic και OpenAI αντίστοιχα. Η σύνδεση δημιουργείται από το ${PRODUCT_NAME}.`;

/**
 * Τα Εισερχόμενα της επίδειξης, από το παράδειγμα της εφαρμογής (lib/demo/sample.ts),
 * τίποτα επινοημένο εδώ. Η μορφή του MydataInbox.tsx: εκδότης, ποσό και περιγραφή, οι δύο επιλογές (Ακίνητο, Κατηγορία) και το κουμπί «Καταχώρηση». Χωρίς
 * ΑΦΜ και ΜΑΡΚ: το sample.ts δεν γράφει ΑΦΜ προμηθευτή, επίτηδες. Χωρίς ημερομηνία:
 * οι ημερομηνίες του δείγματος (Απρίλιος, Μάιος) φαίνονταν παλιές σε σελίδα «Τι νέο».
 */
function inboxExample(w: NeaWords) {
  const year = Number(NEA_UPDATED.slice(0, 4));
  return demoExpenses(year).filter(e => e.category in w.issuer).map(e => ({
    issuer: w.issuer[e.category], what: w.docWhat(e.category, e.description), amount: e.amount, cat: w.category(e.category),
  }));
}

/** Οι ελληνικές λέξεις της σελίδας. Τα αγγλικά έχουν τα ίδια κλειδιά (τύπος `NeaWords`). */
const WORDS_EL = {
  locale: 'el' as Locale,
  path: NEA_PATH as string,
  label: NEA_LABEL as string,
  title: TITLE, desc: DESC,
  listName: `${NEA_LABEL} στο ${PRODUCT_NAME}`,
  h1: 'Τα ακίνητά σου μέσα στο ChatGPT και στο Claude.',
  sub: `Ρωτάς και απαντά το ${PRODUCT_NAME} ${sourceWords(VERIFIED)}.`,
  cta: TRY_FREE_CTA as string,
  trademarks: TRADEMARKS as string,
  tag: (t: NeaTag): string => t,
  toolLabel: MCP_TOOL_LABEL,
  proof: PROOF, proofAria: 'Με μια ματιά',
  example: 'Παράδειγμα',
  // Η συνομιλία του παραδείγματος.
  chatAria: 'Παράδειγμα συνομιλίας', chat: 'Συνομιλία', tool: 'Εκτίμηση ΕΝΦΙΑ', comes: 'Ο ΕΝΦΙΑ σου βγαίνει:', perYear: 'τον χρόνο', compose: 'Γράψε μια ερώτηση',
  sqm: (n: string) => `${n}\u00a0τ.μ.`,
  question: (sqm: string) => `Πόσο ΕΝΦΙΑ θα πληρώσω για διαμέρισμα ${sqm};`,
  assume: (price: string) => `Με τιμή ζώνης ${price}/τ.μ.`,
  what: (sqm: string) => `ΕΝΦΙΑ · ${sqm}`,
  source: (name: string, _url: string | undefined, checked: string | null) => (checked ? `Πηγή: ${name} · ελέγχθηκε ${grDate(checked)}` : `Πηγή: ${name}`),
  // Η σύνδεση MCP.
  server: 'Διακομιστής MCP', tools: (n: number) => `${n} εργαλεία`, toolsAria: 'Τα εργαλεία της σύνδεσης', more: (n: number) => `+${n} ακόμη`,
  answerExample: 'Παράδειγμα απάντησης', everyAnswer: 'Κάθε απάντηση: ποσό, πηγή και σύνδεσμος',
  // Τα Εισερχόμενα.
  issuer: { electricity: 'Πάροχος ενέργειας', water: 'Πάροχος ύδρευσης' } as Readonly<Record<string, string>>,
  docWhat: (_category: string, description: string): string => description,
  category: (slug: string): string => categoryLabel(slug),
  from: 'Από το myDATA', toCheck: (n: number) => `${n} για έλεγχο`, property: 'Ακίνητο', propertyName: DEMO_PROPERTY.name as string, categoryField: 'Κατηγορία',
  record: 'Καταχώρηση', original: 'Το πρωτότυπο μένει στο myDATA',
};
export type NeaWords = typeof WORDS_EL;

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL });

/** Το σήμα: «Διαθέσιμο» γεμάτο μελάνι, «Σύντομα» με διακεκομμένο περίγραμμα. Κανένα μπλε. */
function Tag({ tag, when, w }: { tag: NeaTag; when?: string | null; w: NeaWords }) {
  return (
    <span className="nea-tagline">
      <span className="nea-tag" data-tag={tag === 'Διαθέσιμο' ? 'on' : 'soon'}>{w.tag(tag)}</span>
      {when && <span>{when}</span>}
    </span>
  );
}

const Check = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>
);

/** Το παράδειγμα του υπολογιστή ΕΝΦΙΑ, όπως θα το απαντούσε το `enfia_estimate`. */
function enfiaExample(w: NeaWords) {
  const { fe, fn } = fmtFor(w.locale);
  const i = enfiaInputs(ENFIA_EXAMPLE);
  const r = i ? enfiaPublicEstimate(i) : null;
  if (!r) return null;
  const src = taxLimitAsOf('enfia');
  const sqm = w.sqm(fn(Number(ENFIA_EXAMPLE.tm)));
  return {
    question: w.question(sqm),
    // Η υπόθεση του παραδείγματος, ήσυχα μέσα στην απάντηση: χωρίς τιμή ζώνης το ποσό
    // δεν βγαίνει, άρα λέγεται ποια χρησιμοποιήθηκε.
    assume: w.assume(fe(Number(ENFIA_EXAMPLE.zoni))),
    what: w.what(sqm),
    annual: fe(r.annual),
    source: w.source(src.source, src.url, src.checkedAt),
    checked: !!src.checkedAt,
  };
}

/** Ένα σήμα τρίτου σε λευκό πλακίδιο: εικόνα φόντου, ώστε να μη χρειάζεται `<img>`. */
function Partner({ name, src, w, h, word }: { name: string; src: string; w: number; h: number; word?: string }) {
  return (
    <span className="nea-node" role="img" aria-label={name}>
      <span aria-hidden="true" style={{ display: 'block', flex: 'none', width: w, maxWidth: '82%', height: h, backgroundImage: `url("${src}")`, backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' }} />
      {word && <span aria-hidden="true" className="nea-node-w">{word}</span>}
    </span>
  );
}

/** Το διάγραμμα: Claude — PROPERWISE — ChatGPT, με λεπτές γραμμές μελανιού και τελείες στα άκρα. */
function Diagram() {
  // TODO(ιδιοκτήτης): τα δύο πλακίδια γίνονται τα επίσημα σήματα «works with» μόλις
  // εγκρίνει την καταχώρηση ο κατάλογος κάθε εταιρείας, κατά τις οδηγίες ταυτότητάς της.
  return (
    <div className="nea-dia">
      <Partner name="Claude" src="/brand/partners/claude.png" w={100} h={22} />
      <span className="nea-wire" aria-hidden="true" />
      <span className="nea-hub" role="img" aria-label={PRODUCT_NAME}><BrandMark size={40} /></span>
      <span className="nea-wire" aria-hidden="true" />
      <Partner name="ChatGPT" src="/brand/partners/chatgpt.png" w={24} h={24} word="ChatGPT" />
    </div>
  );
}

/** Το κείμενο μιας ανακοίνωσης στη γλώσσα της σελίδας. */
const copyOf = (l: Launch, locale: Locale) => (locale === 'en' ? l.en : { when: l.when, title: l.title, text: l.text, gains: l.gains, linkLabel: l.link?.label });

/** Μία κάρτα: εικόνα πάνω, από κάτω σήμα, τίτλος, μία πρόταση και τρία σημάδια. */
function Card({ l, visual, w }: { l: Launch; visual: ReactNode; w: NeaWords }) {
  const c = copyOf(l, w.locale);
  // Έξι σειρές που στοιχίζονται με τη διπλανή κάρτα (subgrid): εικόνα, σήμα, τίτλος,
  // πρόταση, σημάδια, σύνδεσμος. Η σειρά του συνδέσμου μένει και όταν λείπει.
  return (
    <article id={l.id} className="nea-card" aria-labelledby={`${l.id}-h`}>
      <div className="nea-card-v po-grid po-grid-stage">{visual}</div>
      <Tag tag={l.tag} when={c.when} w={w} />
      <h2 id={`${l.id}-h`} className="nea-h2">{c.title}</h2>
      <p className="nea-text">{c.text}</p>
      <ul className="nea-gains">
        {c.gains.map(g => <li key={g}><Check />{g}</li>)}
      </ul>
      <div className="nea-card-f">
        {l.link && <Link href={localHref(w.locale, l.link.href)} className="po-link po-tap nea-more">{c.linkLabel}<Arrow /></Link>}
      </div>
    </article>
  );
}

const Arrow = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
);

/** Πόσα εργαλεία χωρούν στο κινητό· τα υπόλοιπα λέγονται ως «+N ακόμη». */
const TOOLS_ON_PHONE = 3;

/**
 * Η σύνδεση όπως θα τη δεις στις ρυθμίσεις του Claude ή του ChatGPT: ο διακομιστής, τα
 * εργαλεία του με ανθρώπινα ονόματα και ένα παράδειγμα απάντησης. Χωρίς διακόπτη
 * «ενεργό»: κυκλοφορεί τον Ιανουάριο. Ουδέτερο πλαίσιο, κανένα σήμα τρίτου.
 */
function Connector({ call, w }: { call: { what: string; value: string } | null; w: NeaWords }) {
  return (
    <div className="nea-mock nea-conn">
      <p className="nea-mock-h">
        <span className="nea-conn-app"><span className="nea-conn-logo" aria-hidden="true"><BrandMark size={18} /></span>
          <span><b>{PRODUCT_NAME}</b><small>{w.server}</small></span></span>
        <span className="nea-ex">{w.tools(MCP_TOOLS.length)}</span>
      </p>
      <ul className="nea-tools" aria-label={w.toolsAria}>
        {MCP_TOOLS.map(id => <li key={id}>{w.toolLabel[id]}</li>)}
        <li className="nea-tools-more">{w.more(MCP_TOOLS.length - TOOLS_ON_PHONE)}</li>
      </ul>
      {call && (
        <div className="nea-call">
          <span><small>{w.answerExample}</small>{call.what}</span>
          <b className="nea-num">{call.value}</b>
        </div>
      )}
      <p className="nea-mock-f"><Check />{w.everyAnswer}</p>
    </div>
  );
}

/** Τα Εισερχόμενα: δύο πλήρεις γραμμές, όπως στο MydataInbox, με την ένδειξη «Παράδειγμα». */
function Inbox({ w }: { w: NeaWords }) {
  const { fe } = fmtFor(w.locale);
  const docs = inboxExample(w);
  const [open, next] = docs;
  if (!open) return null;
  return (
    <div className="nea-mock nea-inbox">
      <p className="nea-mock-h nea-inbox-h"><span><b>{w.from}</b><small>{w.toCheck(docs.length)}</small></span><span className="nea-ex">{w.example}</span></p>
      <div className="nea-doc">
        <p className="nea-doc-top"><b>{open.issuer}</b><b className="nea-num">{fe(open.amount)}</b></p>
        <p className="nea-doc-sub">{open.what}</p>
        <div className="nea-doc-f">
          <span className="nea-field"><small>{w.property}</small>{w.propertyName}</span>
          <span className="nea-field"><small>{w.categoryField}</small>{open.cat}</span>
        </div>
        <span className="nea-doc-b" aria-hidden="true">{w.record}</span>
      </div>
      {next && (
        <div className="nea-doc nea-doc-closed">
          <p className="nea-doc-top"><b>{next.issuer}</b><b className="nea-num">{fe(next.amount)}</b></p>
          <p className="nea-doc-sub">{next.what}</p>
        </div>
      )}
      <p className="nea-mock-f"><Check />{w.original}</p>
    </div>
  );
}

export default function Page() {
  return <NeaPage w={WORDS_EL} />;
}

export function NeaPage({ w }: { w: NeaWords }) {
  const URL = siteUrl(w.path);
  const en = w.locale === 'en';
  const ex = enfiaExample(w);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'WebPage', '@id': `${URL}#webpage`, url: URL, name: w.title, description: w.desc, inLanguage: w.locale,
        isPartOf: { '@id': `${SITE}/#website` }, publisher: ORG_REF, dateModified: NEA_UPDATED,
        mainEntity: { '@id': `${URL}#list` },
      },
      { '@id': `${URL}#breadcrumb`, ...breadcrumbJsonLd([{ name: w.label, path: w.path }], ...(en ? [HOME_CRUMB_EN] : [])) },
      {
        '@type': 'ItemList', '@id': `${URL}#list`, name: w.listName, numberOfItems: LAUNCHES.length,
        itemListElement: LAUNCHES.map((l, i) => ({
          '@type': 'ListItem', position: i + 1, url: `${URL}#${l.id}`,
          item: { '@type': 'CreativeWork', name: copyOf(l, w.locale).title, description: [copyOf(l, w.locale).text, copyOf(l, w.locale).gains.join(' · ')].filter(Boolean).join(' '), inLanguage: w.locale, publisher: ORG_REF },
        })),
      },
    ],
  };

  return (
    <div className="po-tool-page nea" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <NeaStyles />
      <PublicHeader locale={w.locale} entry="guide" />
      <main data-nohy="">
        <section className="po-grid po-grid-band nea-hero" aria-labelledby="nea-h1">
          <div style={{ ...WRAP, padding: `0 ${WRAP_PAD}` }}>
            <Diagram />
            <h1 id="nea-h1" className="nea-h1">{w.h1}</h1>
            <p className="nea-sub">{w.sub}</p>
            <div className="nea-cta">
              <Link href={localHref(w.locale, '/signup?from=nea')} className="lp-cta lp-primary nea-btn">{w.cta}</Link>
            </div>

            {ex && (
              <figure className="nea-chat" aria-label={w.chatAria}>
                <p className="nea-chat-bar"><span>{w.chat}</span><span className="nea-ex">{w.example}</span></p>
                <div className="nea-chat-body">
                  <p className="nea-q">{ex.question}</p>
                  <div className="nea-ans">
                    <span className="nea-ai" aria-hidden="true">AI</span>
                    <div className="nea-ans-b">
                      <p className="nea-tool"><span className="nea-tool-m" aria-hidden="true"><BrandMark size={12} /></span><b>{PRODUCT_NAME}</b><span>{w.tool}</span></p>
                      <p className="nea-ans-l">{w.comes}</p>
                      <p className="nea-ans-v"><span className="nea-num">{ex.annual}</span><span>{w.perYear}</span></p>
                      <p className="nea-ans-a">{ex.assume}</p>
                      <p className="nea-ans-f">
                        <span className="nea-src">{ex.checked && <Check />}{ex.source}</span>
                        <Link href={localHref(w.locale, ENFIA_PATH)} className="nea-open"><span className="nea-mono">properwise.gr<wbr />{localHref(w.locale, ENFIA_PATH)}</span><Arrow /></Link>
                      </p>
                    </div>
                  </div>
                </div>
                <p className="nea-compose" aria-hidden="true"><span>{w.compose}</span><span className="nea-send"><Arrow /></span></p>
              </figure>
            )}

            <ul className="nea-proof" aria-label={w.proofAria}>
              {w.proof.map(p => <li key={p}><Check />{p}</li>)}
            </ul>
          </div>
        </section>

        <div style={{ ...WRAP, padding: `0 ${WRAP_PAD}` }}>
          <section className="nea-cards" aria-label="Οι δύο ανακοινώσεις">
            <Card l={MCP} w={w} visual={<Connector w={w} call={ex && { what: ex.what, value: ex.annual }} />} />
            <Card l={MYDATA} w={w} visual={<Inbox w={w} />} />
          </section>
          <p className="nea-tm">{w.trademarks}</p>
        </div>
      </main>
      <PublicFooter locale={w.locale} entry="guide" />
    </div>
  );
}

// ── ΤΟ ΦΥΛΛΟ ΣΤΥΛ ΤΗΣ ΣΕΛΙΔΑΣ ────────────────────────────────────────────────
// Μόνο tokens, εκτός από το λευκό και το μαύρο των πλακιδίων των τρίτων: τα σήματά
// τους είναι σε λευκό φόντο και δεν βάφονται. Μπλε μόνο στο κύριο κουμπί (`.lp-primary`).
// Μεγέθη από την κλίμακα της βιτρίνας και clamp για τους τίτλους, βάρη 400, 500, 600
// (scripts/e2e-public-scale.mjs). Πλαίσια με λεπτή γραμμή, χωρίς βαριά σκιά.
function NeaStyles() {
  return (
    <style>{`
.nea-hero{padding:clamp(32px,6vw,80px) 0 clamp(32px,4vw,56px);text-align:center}
.nea-dia{display:flex;align-items:center;margin:0 auto;max-width:520px}
.nea-node,.nea-hub{display:inline-flex;align-items:center;justify-content:center;flex:none}
.nea-node{gap:8px;width:148px;height:64px;border-radius:14px;border:1px solid var(--border-default);background:white}
.nea-node-w{font-size:17px;font-weight:600;letter-spacing:-0.02em;color:black}
.nea-hub{width:84px;height:84px;border-radius:22px;background:var(--text-primary);color:var(--bg-base);box-shadow:0 0 0 6px var(--bg-base),0 0 0 7px var(--border-default)}
.nea-wire{position:relative;flex:1;min-width:20px;height:1px;margin:0 12px;background:var(--text-primary);transform-origin:center}
.nea-wire::before,.nea-wire::after{content:'';position:absolute;top:-2px;width:5px;height:5px;border-radius:50%;background:var(--text-primary)}
.nea-wire::before{left:-3px}
.nea-wire::after{right:-3px}
.nea-h1{margin:clamp(24px,4vw,48px) auto 0;max-width:19ch;font-size:clamp(34px,5.6vw,76px);font-weight:600;letter-spacing:-0.05em;line-height:1.02;text-wrap:balance}
.nea-sub{margin:clamp(16px,2vw,24px) auto 0;max-width:22em;font-size:clamp(17px,1.6vw,20px);line-height:1.5;color:var(--text-secondary);text-wrap:balance}
.nea-cta{display:flex;justify-content:center;margin:clamp(24px,3vw,32px) 0 0}
.nea-btn{display:inline-flex;align-items:center;justify-content:center;height:50px;padding:0 32px;border-radius:10px;font-size:16px;font-weight:600;text-decoration:none;white-space:nowrap}
.nea-num{font-variant-numeric:tabular-nums;white-space:nowrap}
.nea-ex{font-size:12px;font-weight:500;color:var(--text-tertiary);white-space:nowrap}
.nea-chat{margin:clamp(40px,5vw,64px) auto 0;max-width:680px;border:1px solid var(--border-default);border-radius:16px;background:var(--bg-elevated);text-align:left;overflow:hidden}
.nea-chat-bar{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:0;height:40px;padding:0 16px;border-bottom:1px solid var(--border-subtle);font-size:13px;font-weight:600;color:var(--text-secondary)}
.nea-chat-body{padding:clamp(16px,3vw,24px)}
.nea-q{margin:0 0 24px auto;width:fit-content;max-width:80%;padding:10px 16px;border-radius:16px 16px 4px 16px;background:var(--bg-surface);border:1px solid var(--border-subtle);font-size:clamp(15px,1.5vw,16px);line-height:1.45;text-wrap:pretty}
.nea-ans{display:grid;grid-template-columns:32px minmax(0,1fr);column-gap:12px;align-items:start}
.nea-ai{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;border:1px solid var(--border-default);background:var(--bg-base);font-size:11px;font-weight:600;letter-spacing:.04em;color:var(--text-secondary)}
.nea-ans-b{min-width:0}
.nea-tool{display:inline-flex;align-items:center;gap:8px;white-space:nowrap;margin:2px 0 0;height:28px;padding:0 12px 0 4px;border-radius:100px;border:1px solid var(--border-subtle);background:var(--bg-base);font-size:12px;color:var(--text-secondary)}
.nea-tool b{font-weight:600;letter-spacing:.04em;color:var(--text-primary)}
.nea-tool-m{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:var(--text-primary);color:var(--bg-base)}
.nea-ans-l{margin:16px 0 0;font-size:16px;line-height:1.5;color:var(--text-primary)}
.nea-ans-v{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 12px;margin:8px 0 0;font-size:clamp(44px,6.2vw,80px);font-weight:600;letter-spacing:-0.05em;line-height:1}
.nea-ans-v span + span{font-size:clamp(16px,1.6vw,18px);font-weight:500;letter-spacing:-0.01em;color:var(--text-secondary)}
.nea-ans-a{margin:8px 0 0;font-size:13px;color:var(--text-tertiary)}
.nea-ans-f{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 16px;margin:16px 0 0;padding-top:16px;border-top:1px solid var(--border-subtle);font-size:13px;line-height:1.4;color:var(--text-secondary)}
.nea-src{display:inline-flex;align-items:center;gap:6px}
.nea-open{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;min-height:32px;padding:0 10px;border-radius:8px;border:1px solid var(--border-default);color:var(--text-primary);text-decoration:none}
.nea-mono{font-family:${T.font.mono};font-size:12px;letter-spacing:0}
.nea-compose{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 clamp(16px,3vw,24px) clamp(16px,3vw,24px);height:44px;padding:0 6px 0 16px;border-radius:12px;border:1px solid var(--border-default);background:var(--bg-base);font-size:14px;color:var(--text-tertiary)}
.nea-send{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:8px;background:var(--bg-surface);color:var(--text-tertiary)}
.nea-proof{list-style:none;margin:24px auto 0;padding:0;max-width:680px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px 24px;font-size:14px;font-weight:500;color:var(--text-primary)}
.nea-proof li{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.nea-cards{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;margin-top:clamp(8px,2vw,24px)}
.nea-card{display:flex;flex-direction:column;align-items:flex-start;border:1px solid var(--border-default);border-radius:16px;background:var(--bg-elevated);overflow:hidden;scroll-margin-top:80px;padding:0 clamp(20px,3vw,32px) clamp(24px,3vw,32px)}
.nea-card-v{align-self:stretch;display:flex;align-items:center;justify-content:center;margin:0 calc(-1 * clamp(20px,3vw,32px)) clamp(24px,3vw,32px);padding:24px clamp(16px,3vw,32px);border-bottom:1px solid var(--border-subtle);background:var(--bg-base)}
.nea-tagline{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--text-tertiary)}
.nea-tag{display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:100px;font-size:12px;font-weight:600;border:1px dashed var(--border-strong);color:var(--text-primary);background:var(--bg-base)}
.nea-tag[data-tag="on"]{border:1px solid var(--text-primary);background:var(--text-primary);color:var(--bg-base)}
.nea-h2{margin:16px 0 0;font-size:clamp(24px,2.3vw,30px);font-weight:600;letter-spacing:-0.035em;line-height:1.15;text-wrap:balance}
.nea-text{margin:8px 0 0;max-width:34em;font-size:16px;line-height:1.55;color:var(--text-secondary);text-wrap:pretty}
.nea-gains{list-style:none;align-self:stretch;margin:24px 0 0;padding:0;display:flex;flex-direction:column;border-top:1px solid var(--border-subtle)}
.nea-gains li{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border-subtle);font-size:15px;font-weight:500;line-height:1.35;color:var(--text-primary);text-wrap:balance}
.nea-gains svg,.nea-src svg,.nea-proof svg{flex:none;color:var(--text-tertiary)}
.nea-card-f:empty{display:none}
.nea-more{display:inline-flex;align-items:center;gap:6px;margin-top:24px;font-size:15px;font-weight:500}
.nea-mock{display:flex;flex-direction:column;width:100%;max-width:400px;border:1px solid var(--border-default);border-radius:14px;background:var(--bg-elevated);text-align:left;overflow:hidden}
.nea-mock-h{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0;padding:12px 16px;border-bottom:1px solid var(--border-subtle)}
.nea-mock-h b{display:block;font-size:14px;font-weight:600;line-height:1.3}
.nea-mock-h small{display:block;font-size:12px;line-height:1.4;color:var(--text-tertiary)}
.nea-conn-app{display:inline-flex;align-items:center;gap:10px}
.nea-conn-logo{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;flex:none;border-radius:8px;background:var(--text-primary);color:var(--bg-base)}
.nea-tools{list-style:none;margin:0;padding:12px 16px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;flex:1;align-content:start}
.nea-tools li{display:flex;align-items:center;gap:8px;min-width:0;height:30px;padding:0 10px;border-radius:8px;border:1px solid var(--border-subtle);background:var(--bg-base);font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nea-tools li::before{content:'';flex:none;width:5px;height:5px;border-radius:50%;background:var(--text-tertiary)}
.nea-tools .nea-tools-more{display:none;border-style:dashed;color:var(--text-secondary)}
.nea-tools .nea-tools-more::before{display:none}
.nea-call{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin:0 16px 12px;padding:10px 12px;border-radius:10px;border:1px solid var(--border-default);background:var(--bg-base);font-size:14px;font-weight:500}
.nea-call small{display:block;font-size:11px;color:var(--text-tertiary)}
.nea-call b{font-size:18px;font-weight:600;letter-spacing:-0.02em}
.nea-mock-f{display:flex;align-items:center;gap:6px;margin:0;padding:10px 16px;border-top:1px solid var(--border-subtle);font-size:12px;color:var(--text-secondary)}
.nea-mock-f svg{flex:none;width:13px;height:13px;color:var(--text-tertiary)}
.nea-doc{display:grid;gap:4px;padding:12px 16px}
.nea-doc + .nea-doc{border-top:1px solid var(--border-subtle)}
.nea-doc p{margin:0}
.nea-doc-top{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:14px;line-height:1.35}
.nea-doc-top b{font-weight:600}
.nea-doc-sub{font-size:13px;color:var(--text-secondary)}
.nea-doc-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
.nea-field{display:flex;flex-direction:column;min-width:0;padding:6px 10px;border-radius:8px;border:1px solid var(--border-default);background:var(--bg-base);font-size:13px;font-weight:500;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nea-field small{font-size:11px;font-weight:500;color:var(--text-tertiary)}
.nea-doc-b{justify-self:start;display:inline-flex;align-items:center;height:32px;margin-top:8px;padding:0 14px;border-radius:8px;background:var(--text-primary);color:var(--bg-base);font-size:13px;font-weight:600}
.nea-doc-closed{flex:1;align-content:start;background:var(--bg-base)}
.nea-mock-f{margin-top:auto}
.nea-tm{margin:24px 0 clamp(40px,8vw,112px);font-size:12px;line-height:1.5;color:var(--text-tertiary);text-align:center;text-wrap:balance}
@media (min-width:640px){.nea-sub{max-width:none;white-space:nowrap}
}
@media (min-width:900px){.nea-cards{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(6,auto);gap:0 24px}
  .nea-card{display:grid;grid-row:span 6;grid-template-rows:subgrid;justify-items:start;align-content:start}
  .nea-card-v{justify-self:stretch;align-items:stretch;padding:32px}
  .nea-h2,.nea-text{align-self:start}
  .nea-gains{align-self:start;justify-self:stretch}
}
@media (max-width:480px){.nea-node{gap:6px;width:104px;height:52px;border-radius:12px}
  .nea-node-w{font-size:14px}
  .nea-hub{width:60px;height:60px;border-radius:16px;box-shadow:0 0 0 4px var(--bg-base),0 0 0 5px var(--border-default)}
  .nea-wire{margin:0 8px}
  .nea-proof{display:grid;width:fit-content;justify-items:start;gap:8px;margin-top:16px;font-size:14px;line-height:1.35}
  .nea-card-v{padding:12px;margin-bottom:20px}
  .nea-doc-f,.nea-doc-closed,.nea-call,.nea-mock-f,.nea-compose{display:none}
  .nea-hero{padding:24px 0}

  .nea-cards{gap:12px}
  .nea-card{padding-bottom:20px}
  .nea-h2{margin-top:12px}
  .nea-tm{margin:16px 0 32px}
  .nea-ans-l{margin-top:12px}
  .nea-h1{margin-top:20px}
  .nea-chat{margin-top:32px}
  .nea-chat-bar{height:36px;padding:0 14px}
  .nea-chat-body{padding:14px}
  .nea-ans-f{flex-wrap:nowrap;margin-top:12px;padding-top:12px}
  .nea-open{flex:none;width:32px;padding:0;justify-content:center}
  .nea-open .nea-mono{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .nea-tools{padding:12px}
  .nea-tools li:nth-child(n+${TOOLS_ON_PHONE + 1}):not(.nea-tools-more){display:none}
  .nea-tools .nea-tools-more{display:flex}
  .nea-tools li{height:28px;padding:0 8px;font-size:12px}
  .nea-q{max-width:88%}
  .nea-ans{grid-template-columns:minmax(0,1fr)}
  .nea-ai{display:none}
  .nea-gains{margin-top:12px;border-top:0;gap:6px}
  .nea-gains li{padding:0;border-bottom:0}
  .nea-more{margin-top:20px}
  .nea-q{margin-bottom:16px}
  .nea-tools li::before{display:none}

}
@media (max-width:360px){.nea-node{width:84px}
  .nea-hub{width:52px;height:52px;border-radius:14px}
  .nea-node-w{font-size:13px}
  .nea-mono{font-size:11px}
  .nea-tools{display:flex;flex-wrap:wrap}
}
@media (prefers-reduced-motion:no-preference){:root:not([data-motion="reduce"]) .nea-wire{animation:nea-draw .7s cubic-bezier(0,0,.2,1) .15s both}
}
@keyframes nea-draw{from{transform:scaleX(0)}
  to{transform:scaleX(1)}
}
`}</style>
  );
}
