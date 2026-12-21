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
import { LAUNCHES, MCP, MYDATA, MCP_TOOLS, PROOF, mcpChain, sourceWords, type Launch, type NeaTag } from './entries';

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

/** Τα Εισερχόμενα της επίδειξης: σταθερά, με την ένδειξη «Παράδειγμα» στην οθόνη. */
const INBOX_EXAMPLE = [
  { issuer: 'Πάροχος ενέργειας', kind: 'Τιμολόγιο', date: '12/12/2026', amount: 124 },
  { issuer: 'Πάροχος νερού', kind: 'Λογαριασμός', date: '05/12/2026', amount: 38.4 },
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
  return {
    question: `Πόσο ΕΝΦΙΑ πληρώνω για ${sqm};`,
    label: `ΕΝΦΙΑ · ${sqm} · Παράδειγμα`,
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
  return (
    <article id={l.id} className="nea-card" aria-labelledby={`${l.id}-h`}>
      <div className="nea-card-v po-grid po-grid-stage">{visual}</div>
      <div className="nea-card-b">
        <Tag tag={l.tag} when={l.when} />
        <h2 id={`${l.id}-h`} className="nea-h2">{l.title}</h2>
        {l.text && <p className="nea-text">{l.text}</p>}
        <ul className="nea-gains">
          {l.gains.map(g => <li key={g}><Check />{g}</li>)}
        </ul>
        {l.link && <Link href={l.link.href} className="po-link po-tap nea-more">{l.link.label}</Link>}
      </div>
    </article>
  );
}

/** Τα Εισερχόμενα: δύο πλήρεις γραμμές, όπως στο MydataInbox, με την ένδειξη «Παράδειγμα». */
function Inbox() {
  return (
    <div className="nea-inbox">
      <p className="nea-inbox-h"><span>Εισερχόμενα · Από το myDATA</span><span className="nea-ex">Παράδειγμα</span></p>
      {INBOX_EXAMPLE.map(d => (
        <div key={d.issuer} className="nea-row">
          <span className="nea-row-i" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h4" />
            </svg>
          </span>
          <span className="nea-row-t">{d.issuer}<small>{`${d.kind} · ${d.date}`}</small></span>
          <span className="nea-row-a">{fe(d.amount)}</span>
          <span className="nea-row-b" aria-hidden="true">Καταχώρηση</span>
        </div>
      ))}
    </div>
  );
}

export default function Page() {
  const trialLine = TRIAL_LINE.many.replace('{n}', String(TRIAL_DAYS));
  const ex = enfiaExample();
  const chain = mcpChain(VERIFIED);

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
            <p className="nea-sub">{`Ρωτάς και απαντά το ${PRODUCT_NAME}, ${sourceWords(VERIFIED)}.`}</p>
            <div className="nea-cta">
              <Link href="/signup?from=nea" className="lp-cta lp-primary nea-btn">{TRY_FREE_CTA}</Link>
              <span className="nea-trial">{trialLine}</span>
            </div>

            {ex && (
              <figure className="nea-chat" aria-label="Παράδειγμα απάντησης">
                <p className="nea-q">{ex.question}</p>
                <div className="nea-ans">
                  <p className="nea-ans-top"><span>{ex.label}</span><span className="nea-via"><BrandMark size={14} />{PRODUCT_NAME}</span></p>
                  <p className="nea-ans-v">{ex.annual}<span>τον χρόνο</span></p>
                  <p className="nea-ans-f">
                    <span className="nea-src">{ex.checked && <Check />}{ex.source}</span>
                    <span className="nea-mono">properwise.gr<wbr />{ENFIA_PATH}</span>
                  </p>
                </div>
              </figure>
            )}
          </div>
        </section>

        <div style={{ ...WRAP, padding: `0 ${WRAP_PAD}` }}>
          <ul className="nea-proof" aria-label="Με μια ματιά">
            {PROOF.map(p => <li key={p}>{p}</li>)}
          </ul>
          <section className="nea-cards" aria-label="Οι δύο ανακοινώσεις">
            <Card l={MCP} visual={(
              <ol className="nea-chain" aria-label="Πώς λειτουργεί η σύνδεση">
                {chain.map((s, i) => <li key={s}><span className="nea-chain-n" aria-hidden="true">{i + 1}</span>{s}</li>)}
              </ol>
            )} />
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
.nea-hero{padding:clamp(40px,6vw,80px) 0 clamp(40px,5vw,64px);text-align:center}
.nea-dia{display:flex;align-items:center;margin:0 auto;max-width:520px}
.nea-node,.nea-hub{display:inline-flex;align-items:center;justify-content:center;flex:none}
.nea-node{gap:8px;width:148px;height:64px;border-radius:14px;border:1px solid var(--border-default);background:white}
.nea-node-w{font-size:17px;font-weight:600;letter-spacing:-0.02em;color:black}
.nea-hub{width:84px;height:84px;border-radius:22px;border:1px solid var(--text-primary);background:var(--bg-elevated);color:var(--text-primary)}
.nea-wire{position:relative;flex:1;min-width:20px;height:1px;margin:0 6px;background:var(--text-primary);transform-origin:center}
.nea-wire::before,.nea-wire::after{content:'';position:absolute;top:-2px;width:5px;height:5px;border-radius:50%;background:var(--text-primary)}
.nea-wire::before{left:-3px}
.nea-wire::after{right:-3px}
.nea-h1{margin:clamp(32px,4vw,48px) auto 0;max-width:19ch;font-size:clamp(34px,5.6vw,76px);font-weight:600;letter-spacing:-0.05em;line-height:1.02;text-wrap:balance}
.nea-sub{margin:20px auto 0;max-width:28em;font-size:clamp(17px,1.6vw,20px);line-height:1.6;color:var(--text-secondary);text-wrap:balance}
.nea-cta{display:flex;flex-direction:column;align-items:center;gap:10px;margin:30px 0 0}
.nea-btn{display:inline-flex;align-items:center;justify-content:center;height:50px;padding:0 30px;border-radius:10px;font-size:16px;font-weight:600;text-decoration:none;white-space:nowrap}
.nea-trial{font-size:13px;color:var(--text-tertiary)}
.nea-chat{margin:clamp(44px,5vw,64px) auto 0;max-width:720px;text-align:left}
.nea-q{margin:0 0 14px auto;width:fit-content;max-width:85%;padding:12px 18px;border-radius:18px 18px 4px 18px;background:var(--bg-surface);border:1px solid var(--border-subtle);font-size:clamp(16px,1.6vw,18px);line-height:1.45}
.nea-ans{padding:clamp(22px,4vw,36px);border:1px solid var(--border-default);border-radius:18px 18px 18px 4px;background:var(--bg-elevated)}
.nea-ans-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 16px;margin:0;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text-tertiary)}
.nea-via{display:inline-flex;align-items:center;gap:6px;letter-spacing:.06em}
.nea-ans-v{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;margin:20px 0 0;font-size:clamp(48px,8vw,112px);font-weight:600;letter-spacing:-0.055em;line-height:.96;font-variant-numeric:tabular-nums}
.nea-ans-v span{font-size:clamp(17px,1.8vw,22px);font-weight:500;letter-spacing:-0.01em;color:var(--text-secondary)}
.nea-ans-f{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 16px;margin:24px 0 0;padding-top:14px;border-top:1px solid var(--border-subtle);font-size:13px;color:var(--text-secondary)}
.nea-src{display:inline-flex;align-items:center;gap:6px}
.nea-mono{font-family:${T.font.mono};font-size:13px;letter-spacing:0;color:var(--text-tertiary)}
.nea-proof{list-style:none;margin:0;padding:18px 0;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);text-align:center;font-size:14px;font-weight:500;color:var(--text-secondary)}
.nea-cards{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;margin-top:clamp(32px,4vw,48px)}
.nea-card{display:flex;flex-direction:column;border:1px solid var(--border-default);border-radius:18px;background:var(--bg-elevated);overflow:hidden;scroll-margin-top:80px}
.nea-card-v{display:flex;align-items:center;justify-content:center;min-height:clamp(220px,20vw,260px);padding:28px 20px;border-bottom:1px solid var(--border-subtle);background:var(--bg-base)}
.nea-card-b{display:flex;flex-direction:column;align-items:flex-start;padding:clamp(24px,3vw,36px);flex:1}
.nea-tagline{display:inline-flex;align-items:center;gap:10px;font-size:13px;color:var(--text-tertiary)}
.nea-tag{display:inline-flex;align-items:center;height:26px;padding:0 12px;border-radius:100px;font-size:12px;font-weight:600;border:1px dashed var(--border-strong);color:var(--text-primary);background:var(--bg-base)}
.nea-tag[data-tag="on"]{border:1px solid var(--text-primary);background:var(--text-primary);color:var(--bg-base)}
.nea-h2{margin:16px 0 0;font-size:clamp(24px,2.4vw,30px);font-weight:600;letter-spacing:-0.035em;line-height:1.15;text-wrap:balance}
.nea-text{margin:10px 0 0;font-size:16px;line-height:1.6;color:var(--text-secondary);text-wrap:pretty}
.nea-gains{list-style:none;margin:18px 0 0;padding:0;display:flex;flex-direction:column;gap:10px}
.nea-gains li{display:inline-flex;align-items:center;gap:8px;font-size:15px;font-weight:500;color:var(--text-primary)}
.nea-gains svg,.nea-src svg{flex:none;color:var(--text-tertiary)}
.nea-more{margin-top:auto;padding-top:20px;font-size:15px}
.nea-chain{list-style:none;margin:0;padding:0;width:100%;display:flex;flex-direction:column;align-items:center}
.nea-chain li{position:relative;display:flex;align-items:center;gap:10px;width:340px;max-width:100%;padding:10px 16px 10px 10px;border:1px solid var(--border-default);border-radius:100px;background:var(--bg-elevated);font-size:15px;font-weight:500;line-height:1.3}
.nea-chain li + li{margin-top:22px}
.nea-chain li + li::before{content:'';position:absolute;left:50%;top:-23px;width:1px;height:22px;background:var(--text-primary)}
.nea-chain-n{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;flex:none;border-radius:50%;background:var(--text-primary);color:var(--bg-base);font-size:12px;font-weight:600}
.nea-inbox{width:100%;max-width:420px;border:1px solid var(--border-default);border-radius:14px;background:var(--bg-elevated);overflow:hidden;text-align:left}
.nea-inbox-h{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0;padding:12px 16px;border-bottom:1px solid var(--border-subtle);font-size:13px;font-weight:600}
.nea-ex{font-size:12px;font-weight:500;color:var(--text-tertiary)}
.nea-row{display:grid;grid-template-columns:36px minmax(0,1fr) auto;align-items:center;column-gap:12px;row-gap:10px;padding:14px 16px}
.nea-row + .nea-row{border-top:1px solid var(--border-subtle)}
.nea-row-i{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:10px;border:1px solid var(--border-subtle);color:var(--text-secondary)}
.nea-row-t{font-size:15px;font-weight:500;line-height:1.3}
.nea-row-t small{display:block;margin-top:2px;font-size:13px;font-weight:400;color:var(--text-tertiary)}
.nea-row-a{font-size:16px;font-weight:600;font-variant-numeric:tabular-nums}
.nea-row-b{grid-column:2 / -1;justify-self:start;display:inline-flex;align-items:center;height:32px;padding:0 12px;border-radius:10px;border:1px solid var(--text-primary);font-size:13px;font-weight:500}
.nea-tm{margin:24px 0 clamp(64px,8vw,112px);font-size:12px;line-height:1.5;color:var(--text-tertiary);text-align:center;text-wrap:balance}
@media (min-width:720px){.nea-proof{grid-template-columns:repeat(3,minmax(0,1fr));gap:0}
  .nea-proof li + li{border-left:1px solid var(--border-subtle)}
}
@media (min-width:900px){.nea-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
}
@media (max-width:480px){.nea-node{gap:6px;width:104px;height:52px;border-radius:12px}
  .nea-node-w{font-size:14px}
  .nea-hub{width:64px;height:64px;border-radius:18px}
}
@media (max-width:360px){.nea-node{width:92px}
  .nea-node-w{font-size:13px}
  .nea-chain li{font-size:14px}
}
@media (prefers-reduced-motion:no-preference){:root:not([data-motion="reduce"]) .nea-wire{animation:nea-draw .7s cubic-bezier(0,0,.2,1) .15s both}
}
@keyframes nea-draw{from{transform:scaleX(0)}
  to{transform:scaleX(1)}
}
`}</style>
  );
}
