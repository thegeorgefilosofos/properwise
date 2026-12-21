// ═══════════════════════════════════════════════════════════════════════════
// /nea: ΤΙ ΝΕΟ ΣΤΟ PROPERWISE (21/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΣΕΛΙΔΑ ΚΥΚΛΟΦΟΡΙΑΣ, ΛΙΓΑ ΛΟΓΙΑ (ιδιοκτήτης 21/12/2026: «προσεγμένα, λίγα λόγια, πιο
// πολύ σχεδιαστικό»). Η κορυφή: διάγραμμα, τίτλος, μία γραμμή, ένα κουμπί και η
// απάντηση σε μεγάλη κλίμακα. Μετά μία λωρίδα απόδειξης και δύο κάρτες: το MCP σε
// Claude και ChatGPT και η απευθείας σύνδεση με το myDATA της ΑΑΔΕ. Το κείμενο και
// οι πηγές του: app/nea/entries.ts.
//
// ΟΙ ΑΡΙΘΜΟΙ:
//   · Η απάντηση: το παράδειγμα του δημόσιου υπολογιστή ΕΝΦΙΑ (lib/tools/enfiaSpec.ts),
//     από την ίδια μηχανή που καλεί το `enfia_estimate` (lib/tools/enfiaCarry.ts), με
//     την πηγή και την ημερομηνία ελέγχου του μητρώου (lib/facts/taxLimits.ts). Υπολογίζεται
//     στο χτίσιμο, κανένα ψηφίο με το χέρι.
//   · Τα Εισερχόμενα: σταθερά δεδομένα επίδειξης (`INBOX_EXAMPLE`), με ουδέτερους
//     εκδότες όπως στην ταινία του myDATA και την ένδειξη «Παράδειγμα» στην οθόνη.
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
// ΚΙΝΗΣΗ. Μόνο οι γραμμές του διαγράμματος «χαράζονται» μία φορά στη φόρτωση και
// μόνο χωρίς μειωμένη κίνηση. Σε ηρεμία η σελίδα είναι ολόκληρη.
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΗΣ ΣΥΝΑΡΤΗΣΗ, όπως το /sygkrisi-excel-myaade: το next.config.ts την
// ξαναγράφει στο `NEA_INTERNAL` του διανομέα του /en. ΜΟΝΟ ΕΛΛΗΝΙΚΑ: αγγλική εκδοχή
// θα ήθελε δίδυμο για κάθε φράση του billingWords· αν χρειαστεί, `view.tsx` στο
// app/en/whats-new και ζεύγος στο PAGE_PAIRS.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { T } from '@/components/tokens';
import BrandMark from '@/components/BrandMark';
import { siteUrl, SITE, PRODUCT_NAME } from '@/lib/core/site';
import { fe, fn, grDate } from '@/lib/core/format';
import { TRIAL_DAYS } from '@/lib/billing/plans';
import { TRIAL_LINE, TRY_FREE_CTA } from '@/lib/legal/billingWords';
import { SPEC as ENFIA_EXAMPLE } from '@/lib/tools/enfiaSpec';
import { enfiaInputs, enfiaPublicEstimate } from '@/lib/tools/enfiaCarry';
import { taxLimitAsOf } from '@/lib/facts/taxLimits';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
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
const H1 = 'Τα ακίνητά σου, μέσα στο ChatGPT και στο Claude.';
/** Οι ομάδες κανόνων που απαντά το MCP με πηγή από το μητρώο ισχύος (lib/mcp/tools.ts, `provenance`). */
export const VERIFIED = (['enfia', 'rent', 'short', 'yield'] as const).every(g => taxLimitAsOf(g).checkedAt !== null);
/** Η γραμμή των εμπορικών σημάτων (απόφαση ιδιοκτήτη 21/12/2026). */
export const TRADEMARKS = `Τα Claude και ChatGPT είναι εμπορικά σήματα των Anthropic και OpenAI αντίστοιχα. Η σύνδεση δημιουργείται από το ${PRODUCT_NAME}.`;

/**
 * Τα Εισερχόμενα της επίδειξης: σταθερά, με την ένδειξη «Παράδειγμα» στην οθόνη. Η
 * μορφή του MydataInbox.tsx: όνομα και ποσό, «τίτλος · ημερομηνία», ΑΦΜ και ΜΑΡΚ, οι
 * δύο επιλογές (Ακίνητο, Κατηγορία) και το κουμπί «Καταχώρηση». Το ΑΦΜ και το ΜΑΡΚ
 * κρυμμένα, ώστε να μη μοιάζουν με πραγματικό παραστατικό. Η κατηγορία με τη λέξη
 * του lib/expenses/taxonomy.ts (δεν εισάγεται: 25 KB στον διακομιστή για δύο λέξεις).
 */
const INBOX_EXAMPLE = [
  { issuer: 'Πάροχος ενέργειας', kind: 'Τιμολόγιο', date: '12 Δεκ', afm: '09••••••3', mark: '4000••••••12', amount: 124, place: 'Κυψέλη, 2ος', cat: 'Ρεύμα' },
  { issuer: 'Πάροχος ύδρευσης', kind: 'Λογαριασμός', date: '5 Δεκ', afm: '', mark: '', amount: 38.4, place: '', cat: '' },
] as const;

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL });

/** Το σήμα: «Διαθέσιμο» γεμάτο μελάνι, «Σύντομα» με διακεκομμένο περίγραμμα. Κανένα μπλε. */
function Tag({ tag, when }: { tag: NeaTag; when?: string | null }) {
  return (
    <span className="nea-tagline">
      <span className="nea-tag" data-tag={tag === 'Διαθέσιμο' ? 'on' : 'soon'}>{tag}</span>
      {when && <span>{when}</span>}
    </span>
  );
}

const Check = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>
);

/** Το παράδειγμα του υπολογιστή ΕΝΦΙΑ, όπως θα το απαντούσε το `enfia_estimate`. */
function enfiaExample() {
  const i = enfiaInputs(ENFIA_EXAMPLE);
  const r = i ? enfiaPublicEstimate(i) : null;
  if (!r) return null;
  const src = taxLimitAsOf('enfia');
  const sqm = `${fn(Number(ENFIA_EXAMPLE.tm))}\u00a0τ.μ.`;
  const zone = `${fe(Number(ENFIA_EXAMPLE.zoni))}/τ.μ.`;
  return {
    question: `Πόσο ΕΝΦΙΑ πληρώνω για ${sqm} με τιμή ζώνης ${zone};`,
    what: `ΕΝΦΙΑ · ${sqm}`,
    annual: fe(r.annual),
    source: src.checkedAt ? `Πηγή: ${src.source} · ελέγχθηκε ${grDate(src.checkedAt)}` : `Πηγή: ${src.source}`,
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

/** Μία κάρτα: εικόνα πάνω, από κάτω σήμα, τίτλος, μία πρόταση και τρία σημάδια. */
function Card({ l, visual }: { l: Launch; visual: ReactNode }) {
  // Πέντε σειρές που στοιχίζονται με τη διπλανή κάρτα (subgrid): εικόνα, σήμα, τίτλος,
  // πρόταση και σημάδια, σύνδεσμος. Η σειρά του συνδέσμου μένει και όταν λείπει.
  return (
    <article id={l.id} className="nea-card" aria-labelledby={`${l.id}-h`}>
      <div className="nea-card-v po-grid po-grid-stage">{visual}</div>
      <Tag tag={l.tag} when={l.when} />
      <h2 id={`${l.id}-h`} className="nea-h2">{l.title}</h2>
      <div className="nea-card-t">
        {l.text && <p className="nea-text">{l.text}</p>}
        <ul className="nea-gains">
          {l.gains.map(g => <li key={g}><Check />{g}</li>)}
        </ul>
      </div>
      <div className="nea-card-f">
        {l.link && <Link href={l.link.href} className="po-link po-tap nea-more">{l.link.label}<Arrow /></Link>}
      </div>
    </article>
  );
}

const Arrow = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
);

/**
 * Η σύνδεση όπως τη βλέπεις στις ρυθμίσεις του Claude ή του ChatGPT: το PROPERWISE
 * ενεργό και τα εργαλεία του με ανθρώπινα ονόματα. Ουδέτερο πλαίσιο, κανένα σήμα τρίτου.
 */
/** Πόσα εργαλεία χωρούν στο κινητό· τα υπόλοιπα λέγονται ως «+N ακόμη». */
const TOOLS_ON_PHONE = 5;

function Connector({ call }: { call: { what: string; value: string } | null }) {
  return (
    <div className="nea-mock nea-conn">
      <p className="nea-mock-h">
        <span className="nea-conn-app"><span className="nea-conn-logo" aria-hidden="true"><BrandMark size={18} /></span>
          <span><b>{PRODUCT_NAME}</b><small>{`MCP · ${MCP_TOOLS.length} εργαλεία`}</small></span></span>
        <span className="nea-switch" role="img" aria-label="Ενεργή σύνδεση"><span /></span>
      </p>
      <ul className="nea-tools" aria-label="Τα εργαλεία της σύνδεσης">
        {MCP_TOOLS.map(id => <li key={id}>{MCP_TOOL_LABEL[id]}</li>)}
        <li className="nea-tools-more">{`+${MCP_TOOLS.length - TOOLS_ON_PHONE} ακόμη`}</li>
      </ul>
      {call && (
        <div className="nea-call">
          <span><small>Παράδειγμα απάντησης</small>{call.what}</span>
          <b className="nea-num">{call.value}</b>
        </div>
      )}
      <p className="nea-mock-f"><Check />Κάθε απάντηση: ποσό, πηγή και σύνδεσμος</p>
    </div>
  );
}

/** Τα Εισερχόμενα: δύο πλήρεις γραμμές, όπως στο MydataInbox, με την ένδειξη «Παράδειγμα». */
function Inbox() {
  const [open, next] = INBOX_EXAMPLE;
  return (
    <div className="nea-mock nea-inbox">
      <p className="nea-mock-h nea-inbox-h"><span><b>Από το myDATA</b><small>{`${INBOX_EXAMPLE.length} για έλεγχο`}</small></span><span className="nea-ex">Παράδειγμα</span></p>
      <div className="nea-doc">
        <p className="nea-doc-top"><b>{open.issuer}</b><b className="nea-num">{fe(open.amount)}</b></p>
        <p className="nea-doc-sub">{`${open.kind} · ${open.date}`}</p>
        <p className="nea-doc-meta">{`ΑΦΜ ${open.afm} · ΜΑΡΚ ${open.mark}`}</p>
        <div className="nea-doc-f">
          <span className="nea-field"><small>Ακίνητο</small>{open.place}</span>
          <span className="nea-field"><small>Κατηγορία</small>{open.cat}</span>
        </div>
        <span className="nea-doc-b" aria-hidden="true">Καταχώρηση</span>
      </div>
      <div className="nea-doc nea-doc-closed">
        <p className="nea-doc-top"><b>{next.issuer}</b><b className="nea-num">{fe(next.amount)}</b></p>
        <p className="nea-doc-sub">{`${next.kind} · ${next.date}`}</p>
      </div>
    </div>
  );
}

export default function Page() {
  const trialLine = TRIAL_LINE.many.replace('{n}', String(TRIAL_DAYS));
  const ex = enfiaExample();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'WebPage', '@id': `${URL}#webpage`, url: URL, name: TITLE, description: DESC, inLanguage: 'el',
        isPartOf: { '@id': `${SITE}/#website` }, publisher: ORG_REF, dateModified: NEA_UPDATED,
        mainEntity: { '@id': `${URL}#list` },
      },
      { '@id': `${URL}#breadcrumb`, ...breadcrumbJsonLd([{ name: NEA_LABEL, path: NEA_PATH }]) },
      {
        '@type': 'ItemList', '@id': `${URL}#list`, name: `${NEA_LABEL} στο ${PRODUCT_NAME}`, numberOfItems: LAUNCHES.length,
        itemListElement: LAUNCHES.map((l, i) => ({
          '@type': 'ListItem', position: i + 1, url: `${URL}#${l.id}`,
          item: { '@type': 'CreativeWork', name: l.title, description: [l.text, l.gains.join(' · ')].filter(Boolean).join(' '), inLanguage: 'el', publisher: ORG_REF },
        })),
      },
    ],
  };

  return (
    <div className="po-tool-page nea" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <NeaStyles />
      <PublicHeader />
      <main data-nohy="">
        <section className="po-grid po-grid-band nea-hero" aria-labelledby="nea-h1">
          <div style={{ ...WRAP, padding: `0 ${WRAP_PAD}` }}>
            <Diagram />
            <h1 id="nea-h1" className="nea-h1">{H1}</h1>
            <p className="nea-sub">{`Ρωτάς και απαντά το ${PRODUCT_NAME} ${sourceWords(VERIFIED)}.`}</p>
            <div className="nea-cta">
              <Link href="/signup?from=nea" className="lp-cta lp-primary nea-btn">{TRY_FREE_CTA}</Link>
              <span className="nea-trial">{trialLine}</span>
            </div>

            {ex && (
              <figure className="nea-chat" aria-label="Παράδειγμα συνομιλίας">
                <p className="nea-q">{ex.question}</p>
                <div className="nea-ans">
                  <div className="nea-tool-row">
                  <p className="nea-tool"><span className="nea-tool-m" aria-hidden="true"><BrandMark size={14} /></span><b>{PRODUCT_NAME}</b><span>Εκτίμηση ΕΝΦΙΑ</span></p>
                  <span className="nea-ex">Παράδειγμα</span>
                  </div>
                  <p className="nea-ans-l">Ο ΕΝΦΙΑ για το διαμέρισμα:</p>
                  <p className="nea-ans-v"><span className="nea-num">{ex.annual}</span><span>τον χρόνο</span></p>
                  <p className="nea-ans-f">
                    <span className="nea-src">{ex.checked && <Check />}{ex.source}</span>
                    <Link href={ENFIA_PATH} className="nea-open"><span className="nea-mono">properwise.gr<wbr />{ENFIA_PATH}</span><Arrow /></Link>
                  </p>
                </div>
              </figure>
            )}

            <ul className="nea-proof" aria-label="Με μια ματιά">
              {PROOF.map(p => <li key={p}><Check />{p}</li>)}
            </ul>
          </div>
        </section>

        <div style={{ ...WRAP, padding: `0 ${WRAP_PAD}` }}>
          <section className="nea-cards" aria-label="Οι δύο ανακοινώσεις">
            <Card l={MCP} visual={<Connector call={ex && { what: ex.what, value: ex.annual }} />} />
            <Card l={MYDATA} visual={<Inbox />} />
          </section>
          <p className="nea-tm">{TRADEMARKS}</p>
        </div>
      </main>
      <PublicFooter />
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
.nea-hero{padding:clamp(28px,6vw,80px) 0 clamp(28px,4vw,56px);text-align:center}
.nea-dia{display:flex;align-items:center;margin:0 auto;max-width:520px}
.nea-node,.nea-hub{display:inline-flex;align-items:center;justify-content:center;flex:none}
.nea-node{gap:8px;width:148px;height:64px;border-radius:14px;border:1px solid var(--border-default);background:white}
.nea-node-w{font-size:17px;font-weight:600;letter-spacing:-0.02em;color:black}
.nea-hub{width:84px;height:84px;border-radius:22px;border:1px solid var(--text-primary);background:var(--bg-elevated);color:var(--text-primary)}
.nea-wire{position:relative;flex:1;min-width:20px;height:1px;margin:0 6px;background:var(--text-primary);transform-origin:center}
.nea-wire::before,.nea-wire::after{content:'';position:absolute;top:-2px;width:5px;height:5px;border-radius:50%;background:var(--text-primary)}
.nea-wire::before{left:-3px}
.nea-wire::after{right:-3px}
.nea-h1{margin:clamp(22px,4vw,48px) auto 0;max-width:19ch;font-size:clamp(34px,5.6vw,76px);font-weight:600;letter-spacing:-0.05em;line-height:1.02;text-wrap:balance}
.nea-sub{margin:clamp(14px,2vw,20px) auto 0;max-width:22em;font-size:clamp(17px,1.6vw,20px);line-height:1.5;color:var(--text-secondary);text-wrap:balance}
.nea-cta{display:flex;flex-direction:column;align-items:center;gap:10px;margin:clamp(20px,3vw,28px) 0 0}
.nea-btn{display:inline-flex;align-items:center;justify-content:center;height:50px;padding:0 30px;border-radius:10px;font-size:16px;font-weight:600;text-decoration:none;white-space:nowrap}
.nea-trial{font-size:13px;color:var(--text-tertiary)}
.nea-num{font-variant-numeric:tabular-nums;white-space:nowrap}
.nea-ex{font-size:12px;font-weight:500;color:var(--text-tertiary)}
.nea-chat{margin:clamp(32px,5vw,64px) auto 0;max-width:680px;padding:clamp(14px,3vw,24px);border:1px solid var(--border-default);border-radius:20px;background:var(--bg-elevated);text-align:left}
.nea-tool-row{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 12px}
.nea-q{margin:0 0 16px auto;width:fit-content;max-width:88%;padding:11px 16px;border-radius:18px 18px 4px 18px;background:var(--bg-surface);border:1px solid var(--border-subtle);font-size:clamp(15px,1.5vw,17px);line-height:1.45;text-wrap:pretty}
.nea-ans{padding:0 4px}
.nea-tool{display:inline-flex;white-space:nowrap;align-items:center;gap:8px;margin:0;height:30px;padding:0 12px 0 4px;border-radius:100px;border:1px solid var(--border-subtle);background:var(--bg-base);font-size:13px;color:var(--text-secondary)}
.nea-tool b{font-weight:600;letter-spacing:.04em;color:var(--text-primary)}
.nea-tool-m{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:var(--text-primary);color:var(--bg-base)}
.nea-ans-l{margin:14px 0 0;font-size:16px;line-height:1.5;color:var(--text-primary)}
.nea-ans-v{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;margin:6px 0 0;font-size:clamp(46px,7vw,84px);font-weight:600;letter-spacing:-0.05em;line-height:1}
.nea-ans-v span + span{font-size:clamp(16px,1.6vw,19px);font-weight:500;letter-spacing:-0.01em;color:var(--text-secondary)}
.nea-ans-f{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 16px;margin:18px 0 0;padding-top:14px;border-top:1px solid var(--border-subtle);font-size:13px;line-height:1.4;color:var(--text-secondary)}
.nea-src{display:inline-flex;align-items:center;gap:6px}
.nea-open{display:inline-flex;white-space:nowrap;align-items:center;gap:6px;min-height:32px;padding:0 10px;border-radius:8px;border:1px solid var(--border-default);color:var(--text-primary);text-decoration:none}
.nea-mono{font-family:${T.font.mono};font-size:12px;letter-spacing:0}
.nea-proof{list-style:none;margin:clamp(16px,2vw,22px) auto 0;padding:0;max-width:680px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px 22px;font-size:14px;font-weight:500;color:var(--text-primary)}
.nea-proof li{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.nea-cards{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;margin-top:clamp(8px,2vw,24px)}
.nea-card{display:flex;flex-direction:column;align-items:flex-start;border:1px solid var(--border-default);border-radius:18px;background:var(--bg-elevated);overflow:hidden;scroll-margin-top:80px;padding:0 clamp(20px,3vw,36px) clamp(22px,3vw,32px)}
.nea-card-v{align-self:stretch;display:flex;align-items:center;justify-content:center;margin:0 calc(-1 * clamp(20px,3vw,36px)) clamp(20px,2.5vw,28px);padding:24px clamp(14px,3vw,28px);border-bottom:1px solid var(--border-subtle);background:var(--bg-base)}
.nea-tagline{display:inline-flex;align-items:center;gap:10px;font-size:13px;color:var(--text-tertiary)}
.nea-tag{display:inline-flex;align-items:center;height:26px;padding:0 12px;border-radius:100px;font-size:12px;font-weight:600;border:1px dashed var(--border-strong);color:var(--text-primary);background:var(--bg-base)}
.nea-tag[data-tag="on"]{border:1px solid var(--text-primary);background:var(--text-primary);color:var(--bg-base)}
.nea-h2{margin:14px 0 0;font-size:clamp(23px,2.4vw,30px);font-weight:600;letter-spacing:-0.035em;line-height:1.15;text-wrap:balance}
.nea-text{margin:10px 0 0;font-size:16px;line-height:1.55;color:var(--text-secondary);text-wrap:pretty}
.nea-gains{list-style:none;margin:16px 0 0;padding:0;display:flex;flex-direction:column;gap:8px}
.nea-gains li{display:flex;align-items:center;text-wrap:balance;gap:8px;font-size:15px;font-weight:500;color:var(--text-primary)}
.nea-gains svg,.nea-src svg,.nea-proof svg{flex:none;color:var(--text-tertiary)}
.nea-card-f:empty{display:none}
.nea-more{display:inline-flex;align-items:center;gap:6px;margin-top:18px;font-size:15px}
.nea-mock{display:flex;flex-direction:column;width:100%;max-width:400px;border:1px solid var(--border-default);border-radius:14px;background:var(--bg-elevated);text-align:left;overflow:hidden}
.nea-mock-h{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0;padding:12px 14px;border-bottom:1px solid var(--border-subtle)}
.nea-mock-h b{display:block;font-size:14px;font-weight:600;line-height:1.3}
.nea-mock-h small{display:block;font-size:12px;line-height:1.4;color:var(--text-tertiary)}
.nea-conn-app{display:inline-flex;align-items:center;gap:10px}
.nea-conn-logo{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;flex:none;border-radius:9px;border:1px solid var(--border-default);background:var(--bg-base);color:var(--text-primary)}
.nea-switch{position:relative;flex:none;width:34px;height:20px;border-radius:100px;background:var(--text-primary)}
.nea-switch span{position:absolute;top:3px;right:3px;width:14px;height:14px;border-radius:50%;background:var(--bg-elevated)}
.nea-tools{list-style:none;margin:0;padding:14px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:6px;flex:1}
.nea-tools li{display:inline-flex;align-items:center;height:30px;padding:0 10px;border-radius:8px;border:1px solid var(--border-subtle);background:var(--bg-base);font-size:13px;font-weight:500;white-space:nowrap}
.nea-mock-f{display:flex;align-items:center;gap:6px;margin:0;padding:10px 14px;border-top:1px solid var(--border-subtle);font-size:12px;color:var(--text-secondary)}
.nea-mock-f svg{flex:none;width:13px;height:13px;color:var(--text-tertiary)}
.nea-doc{display:grid;gap:4px;padding:12px 14px}
.nea-doc + .nea-doc{border-top:1px solid var(--border-subtle)}
.nea-doc p{margin:0}
.nea-doc-top{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:14px;line-height:1.35}
.nea-doc-top b{font-weight:600}
.nea-doc-sub{font-size:13px;color:var(--text-secondary)}
.nea-doc-meta{font-size:12px;color:var(--text-tertiary);font-variant-numeric:tabular-nums}
.nea-doc-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
.nea-field{display:flex;flex-direction:column;min-width:0;padding:6px 10px;border-radius:8px;border:1px solid var(--border-default);background:var(--bg-base);font-size:13px;font-weight:500;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nea-field small{font-size:11px;font-weight:500;color:var(--text-tertiary)}
.nea-doc-b{justify-self:start;display:inline-flex;align-items:center;height:32px;margin-top:8px;padding:0 14px;border-radius:9px;background:var(--text-primary);color:var(--bg-base);font-size:13px;font-weight:600}
.nea-doc-closed{flex:1;align-content:start;background:var(--bg-base)}
.nea-call{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin:0 14px 14px;padding:10px 12px;border-radius:10px;border:1px solid var(--border-default);background:var(--bg-base);font-size:14px;font-weight:500}
.nea-call small{display:block;font-size:11px;color:var(--text-tertiary)}
.nea-call b{font-size:18px;font-weight:600;letter-spacing:-0.02em}
.nea-tools .nea-tools-more{display:none;border-style:dashed;color:var(--text-secondary)}
.nea-tm{margin:20px 0 clamp(40px,8vw,112px);font-size:12px;line-height:1.5;color:var(--text-tertiary);text-align:center;text-wrap:balance}
@media (min-width:640px){.nea-sub{max-width:none;white-space:nowrap}
}
@media (min-width:900px){.nea-cards{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(5,auto);gap:0 24px}
  .nea-card{display:grid;grid-row:span 5;grid-template-rows:subgrid;justify-items:start;align-content:start}
  .nea-card-v{justify-self:stretch;align-items:stretch;padding:28px}
  .nea-h2{align-self:start}
}
@media (max-width:480px){.nea-node{gap:6px;width:104px;height:52px;border-radius:12px}
  .nea-node-w{font-size:14px}
  .nea-hub{width:64px;height:64px;border-radius:18px}
  .nea-proof{gap:6px 16px;font-size:13px}
  .nea-card-v{padding:14px 12px;margin-bottom:18px}
  .nea-doc-f,.nea-doc-closed,.nea-call,.nea-conn .nea-mock-f{display:none}
  .nea-tool{font-size:12px;gap:6px;padding-right:10px}
  .nea-tool-row{flex-wrap:nowrap}
  .nea-tool-row .nea-ex{white-space:nowrap}
  .nea-tools li:nth-child(n+${TOOLS_ON_PHONE + 1}):not(.nea-tools-more){display:none}
  .nea-tools .nea-tools-more{display:inline-flex}
  .nea-gains{gap:6px}
  .nea-tools{padding:12px}
  .nea-tools li{height:28px;padding:0 8px;font-size:12px}
  .nea-ans-f{margin-top:14px;padding-top:12px}
}
@media (max-width:360px){.nea-node{width:84px}
  .nea-hub{width:56px;height:56px;border-radius:16px}
  .nea-node-w{font-size:13px}
  .nea-tools li{font-size:12px;padding:0 6px}
  .nea-tool-row{flex-wrap:wrap}
  .nea-mono{font-size:11px}
}
@media (prefers-reduced-motion:no-preference){:root:not([data-motion="reduce"]) .nea-wire{animation:nea-draw .7s cubic-bezier(0,0,.2,1) .15s both}
}
@keyframes nea-draw{from{transform:scaleX(0)}
  to{transform:scaleX(1)}
}
`}</style>
  );
}
