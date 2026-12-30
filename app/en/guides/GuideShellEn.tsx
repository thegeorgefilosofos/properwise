import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { organizationNode, ORG_REF, WEBSITE_ID } from '@/lib/seo/organization';
import { fmtFor } from '@/lib/core/format';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { GUIDE_SHELL_EN as S, enGuides } from '@/lib/i18n/en/guides';
import { PublicHeader, PublicFooter, JsonLd, SectionHead, WRAP, WRAP_PAD } from '../../PublicChrome';
import { BackLink } from '../../BackLink';
import { LocaleLink } from '../../LangSwitcher';
import { guideAt, relatedGuides, LISTED_GUIDES } from '../../odigos/guides';
import { hubsOfGuide } from '../../thema/hubs';
import { topicEn } from '@/lib/i18n/en/topics';
import { ruleRows, distinctSources } from '../../thema/rules';
import { ruleSourceEn } from '@/lib/i18n/en/rules';
import { shareImage, type ShareSlug } from '../../og/share';
import { GuideCta, GuideH2, ReadingRail, type GlanceFact } from '../../odigos/GuideParts';
import { refsOnly } from '@/components/Hyphen';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΟΙΝΗ ΣΕΛΙΔΑ ΤΩΝ ΑΓΓΛΙΚΩΝ ΟΔΗΓΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Ιδια διάταξη με τους ελληνικούς (στήλη `.gd`, ευρετήριο, ενότητες, πηγές,
// υπολογισμός, ερωτήσεις, σχετικοί). Οι ημερομηνίες είναι του ελληνικού οδηγού.
// ═══════════════════════════════════════════════════════════════════════════
export type EnSection = { id: string; over: string; title: string; body: ReactNode };
export type EnFaq = { q: string; a: string };

/** «tax-free» σε μία γραμμή: ο συνδέτης λέξεων (U+2060) μετά το ενωτικό, όπως στο ToolPageEn. */
const whole = (s: string) => s.replace(/(?<=\p{L})-(?=\p{L})/gu, '-\u2060');
const META = { color: 'var(--text-secondary)', fontWeight: 500 } as const;
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
/** Όσοι και στο ελληνικό «Διάβασε ακόμη» (GuideParts, `RELATED_MAX`). */
const RELATED_MAX = 4;

export function GuideShellEn({ el, path, share, h1, description, about, intro, sections, sources, faq, faqTitle, cta, early = true, quick, glance }: {
  el: string; path: string;
  /** The page's share card (the same one its `openGraph` uses), also the Article `image`. */
  share: ShareSlug;
  h1: string; description: string; about: string;
  intro: ReactNode; sections: readonly EnSection[]; sources: readonly ReactNode[];
  faq: readonly EnFaq[]; faqTitle: string;
  cta: { title: string; href: string; action: string; body: ReactNode; over?: string };
  /** Ο υπολογισμός απαντά στην ίδια ερώτηση με τον οδηγό; Αλλιώς ο σύνδεσμός του δεν μπαίνει πριν από το κείμενο. */
  early?: boolean;
  /** The answer-first summary (40 to 60 words), numbers from code, as in the Greek guides. */
  quick?: string;
  /** «At a glance» in the right rail from 1100px, numbers from code. */
  glance?: readonly GlanceFact[];
}) {
  const guide = guideAt(el);
  const f = fmtFor('en');
  // Το θέμα του οδηγού, ο ίδιος πρώτος κόμβος με τον ελληνικό (`GuideBasis`).
  const hub = hubsOfGuide(el)[0];
  const topic = hub && topicEn(hub.slug);
  const toc = [...sections, { id: 'sources', title: S.sourcesTitle }];
  // ΤΕΣΣΕΡΙΣ ΣΧΕΤΙΚΟΙ, ΟΧΙ ΟΛΟΙ (27/12/2026). Το «Read next» έδειχνε και τους δώδεκα
  // άλλους αγγλικούς οδηγούς σε κάθε σελίδα: δώδεκα ίδιοι σύνδεσμοι δεν λένε ποιος
  // είναι ο σχετικός. Ίδια σειρά με το ελληνικό κέλυφος (`relatedGuides`, guides.ts:
  // πρώτα όσοι μοιράζονται εργαλείο ή θέμα, μετά κυκλικά), κομμένη στους οδηγούς
  // που έχουν αγγλική σελίδα.
  const en = enGuides();
  const related = relatedGuides(guide, LISTED_GUIDES.length)
    .flatMap(g => en.filter(x => x.el === g.href))
    .slice(0, RELATED_MAX);
  // ΤΟ ΕΠΟΜΕΝΟ ΒΗΜΑ ΜΕΤΑ ΤΗΝ ΠΡΩΤΗ ΑΠΑΝΤΗΣΗ (22/12/2026). Στα αγγλικά το 82%
  // έφευγε από την πρώτη σελίδα και ο υπολογισμός ήταν μόνο στο τέλος (στο
  // κινητό) ή στη στήλη (από τα 1100). Ενας σύνδεσμος κειμένου προς τον ίδιο
  // υπολογισμό, αμέσως μετά τη σύντομη απάντηση ή την εισαγωγή: όχι δεύτερο
  // μπλε κουμπί, όχι νέο στυλ. Στατικό στο HTML, οπότε δεν μετακινεί τίποτα.
  const next = <p className="lg-p"><a href={cta.href} className="lp-link po-tap" style={LINK}>{cta.action}</a></p>;
  const list = (
    <ol className="lg-toc-list">
      {toc.map((s, i) => <li key={s.id}><a href={`#${s.id}`}><span className="lg-toc-n">{i + 1}</span>{s.title}</a></li>)}
    </ol>
  );
  // Οι επίσημες πηγές των κανόνων του οδηγού, όπως η γραμμή `GuideBasis` των ελληνικών.
  const basis = distinctSources(ruleRows(guide.rules));
  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          organizationNode(),
          {
            // Ταυτότητα του άρθρου, όπως στους ελληνικούς οδηγούς (app/jsonLdNodes.test.ts).
            '@type': 'Article', '@id': `${siteUrl(path)}#article`, url: siteUrl(path), headline: h1, description, inLanguage: 'en', image: siteUrl(shareImage(share).url),
            datePublished: guide.published, dateModified: guide.updated, mainEntityOfPage: siteUrl(path),
            isPartOf: { '@id': WEBSITE_ID }, author: ORG_REF, publisher: ORG_REF,
            about: { '@type': 'Thing', name: about },
            // Οι επίσημες πηγές των κανόνων του οδηγού (μητρώο ισχύος), όπως στο ελληνικό
            // κέλυφος (`guideJsonLd`): το αγγλικό άρθρο δεν δήλωνε καμία πηγή.
            citation: distinctSources(ruleRows(guide.rules)).map(x => x.href),
          },
          breadcrumbJsonLd([{ name: 'Guides', path: '/en/guides' }, { name: h1, path }], HOME_CRUMB_EN),
          { '@type': 'FAQPage', inLanguage: 'en', mainEntity: faq.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
        ],
      }} />
      <PublicHeader locale="en" current="odigos" />
      <main className="pf-read po-grid" style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        {/* ΙΔΙΑ ΣΤΗΛΗ ΜΕ ΤΟΥΣ ΕΛΛΗΝΙΚΟΥΣ ΟΔΗΓΟΥΣ (21/12/2026): από τα 1100 το κείμενο
            στο μέτρο του και δεξιά τα περιεχόμενα, το «At a glance» και ο υπολογισμός. */}
        <div className="gd-layout">
        <div className="gd">
          <BackLink locale="en" parent={{ href: '/en/guides', label: 'Guides' }} />
          <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
            lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
            {h1}
          </h1>
          {/* Ήσυχη γραμμή, όπως η κεφαλίδα των ελληνικών οδηγών (`.gd-meta`). */}
          <div className="gd-meta">
            <p>
              {S.updated} <time dateTime={guide.updated}>{f.date(guide.updated)}</time>{'\u00a0·\u00a0'}
              <a href="#sources" className="lp-link">{S.sources}</a>{'\u00a0·\u00a0'}
              {S.translated}{' '}<LocaleLink to="el" href={el} className="lp-link">{S.readGreek}</LocaleLink>
            </p>
          </div>
          {/* Η ΑΠΑΝΤΗΣΗ ΠΡΙΝ ΑΠΟ ΤΑ ΠΕΡΙΕΧΟΜΕΝΑ (27/12/2026), όπως στους ελληνικούς
              οδηγούς: ο αναγνώστης και η μηχανή συναντούσαν πρώτα τον κατάλογο. */}
          {quick && (
            <section aria-label={S.quick} className="gd-quick">
              <div className="gd-quick-k">{S.quick}</div>
              <p className="gd-quick-p">{refsOnly(quick)}</p>
            </section>
          )}
          {quick && early && next}
          <nav aria-label={S.toc} className="lg-toc" style={{ marginTop: 'clamp(24px,3vw,32px)' }}>
            {/* Πτυσσόμενα στο κινητό, ανοιχτά πάνω από τα 640, όπως το `GuideToc` των ελληνικών (30/12/2026). */}
            <details className="lg-toc-m"><summary>{S.toc}</summary>{list}</details>
            <div className="lg-toc-d"><div className="lg-toc-h">{S.toc}</div>{list}</div>
          </nav>
          {/* Οι παραπομπές, οι μονάδες και η «·» δεν σπάνε στη γραμμή (`bindRefs`),
              όπως στους ελληνικούς οδηγούς (`GuideMain`). Χωρίς ενωτικά. */}
          {refsOnly(intro)}
          {!quick && early && next}
          {sections.map(s => (
            <section key={s.id}>
              <GuideH2 id={s.id} over={s.over} title={whole(s.title)} />
              {refsOnly(s.body)}
            </section>
          ))}
          <GuideH2 id="sources" over={`${sections.length + 1}. ${S.sources}`} title={S.sourcesTitle} />
          <div className="gd-meta gd-basis">
            <p>
              {S.basis}{': '}
              {basis.map((x, i) => (
                <Fragment key={x.source}>{i > 0 && ', '}<a href={x.href} target="_blank" rel="noopener noreferrer" hrefLang="el" className="lp-link" style={META}>{ruleSourceEn(x.href)}</a></Fragment>
              ))}
              {'\u00a0·\u00a0'}<Link href="/en/methodology" className="lp-link" style={META}>{S.method}</Link>
            </p>
          </div>
          <div className="po-tool-sources" style={{ display: 'block' }}>
            <ul className="lg-ul">
              {sources.map((s, i) => <li key={i}>{refsOnly(s)}</li>)}
              {topic && <li>{S.topic}{': '}<a href={topic.href} className="lp-link" style={LINK}>{topic.title}</a>.</li>}
            </ul>
          </div>
          {/* `gd-end-cta`: από τα 1100 το κουμπί της στήλης οδηγεί ήδη στον ίδιο υπολογισμό. */}
          <GuideCta over={cta.over ?? S.calcOver} note={S.calcNote} title={cta.title} href={cta.href} action={cta.action}>{refsOnly(cta.body)}</GuideCta>
          <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
            <SectionHead over={S.faqOver} title={faqTitle} />
            <div style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              {faq.map(x => (
                <details key={x.q} className="lp-faq">
                  <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '17px 0', fontSize: 15,
                    fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                    {x.q}
                    <span className="lp-plus" style={{ color: 'var(--accent)', fontSize: 20, fontWeight: T.weight.body,
                      lineHeight: 1, transition: 'transform .2s', flexShrink: 0 }}>+</span>
                  </summary>
                  <p style={{ margin: '0 0 18px', fontSize: 15, lineHeight: 1.65, color: 'var(--text-secondary)', textWrap: 'pretty' }}>{refsOnly(x.a)}</p>
                </details>
              ))}
            </div>
          </section>
          {related.length > 0 && (
            <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
              <SectionHead over={S.related} title="Read next" />
              <ul className="lg-ul">
                {related.map(g => <li key={g.href}><a href={g.href} className="lp-link" style={LINK}>{g.title}</a>: {g.desc}</li>)}
              </ul>
            </section>
          )}
          <div className="lg-note lg-note-fine" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>{S.disclaimer}</div>
        </div>
        <ReadingRail items={toc} cta={{ href: cta.href, action: cta.action }} glance={glance}
          words={{ toc: S.toc, glance: S.glance, note: S.calcNote, sources: S.glanceFoot }} />
        </div>
      </main>
      <PublicFooter locale="en" entry="guide" />
    </div>
  );
}
