import type { ReactNode } from 'react';
import { bindRefs } from '@/lib/core/hyphenate';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { organizationNode, ORG_REF, WEBSITE_ID } from '@/lib/seo/organization';
import { elPathFor } from '@/lib/i18n/paths';
import { PAGE_UPDATED } from '../pageUpdated';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { TOOL_SHELL_EN } from '@/lib/i18n/en/tools/shell';
import { PublicHeader, PublicFooter, JsonLd, SectionHead, ToolLede, ToolSources, WRAP, WRAP_PAD } from '../PublicChrome';
import { ToolRead } from '../ToolRead';
import { ToolGuidesEn } from './ToolGuidesEn';
import type { GlanceFact } from '../Glance';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΟΙΝΗ ΣΕΛΙΔΑ ΤΩΝ ΑΓΓΛΙΚΩΝ ΥΠΟΛΟΓΙΣΤΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Ιδια σειρά με τις ελληνικές (κεφαλίδα, τίτλος, εισαγωγή, υπολογιστής,
// πηγές, συχνές ερωτήσεις), ίδια συστατικά με `locale="en"`. Κάθε αγγλικός
// υπολογιστής δίνει μόνο τα δικά του: τίτλο, εισαγωγή, πηγές, ερωτήσεις.
// ═══════════════════════════════════════════════════════════════════════════
/** «Short-term» και «break-even» σε μία γραμμή: ο συνδέτης λέξεων (U+2060) μετά το ενωτικό. Μόνο στους τίτλους. */
const whole = (s: string) => s.replace(/(?<=\p{L})-(?=\p{L})/gu, '-\u2060');

type SourcesKind = Parameters<typeof ToolSources>[0]['kind'];

export function ToolPageEn({ path, name, label, description, h1, lede, lawYear, sources, faq, children, answers, after, quick, glance, foot, guide }: {
  path: string; name: string; label: string; description: string; h1: string; lede: ReactNode;
  lawYear?: number;
  sources: { kind: SourcesKind; checked: string | null; updated?: string | null };
  faq: readonly { q: string; a: string }[];
  children: ReactNode;
  /** The answer table under the short answer (app/AnswerTable.tsx). */
  answers?: ReactNode;
  after?: ReactNode;
  /** The page's question and a 40 to 60 word answer, numbers from code (app/ToolRead.tsx). */
  quick?: { q: string; a: string };
  /** «At a glance» in the right rail from 1100px. */
  glance?: readonly GlanceFact[];
  foot?: string;
  /** The guide for this calculator, a secondary link in the rail. */
  guide?: { href: string; label: string };
}) {
  const url = siteUrl(path);
  const allFaq = [...faq, TOOL_SHELL_EN.privacy];
  // Η ΗΜΕΡΟΜΗΝΙΑ ΤΗΣ ΕΛΛΗΝΙΚΗΣ ΣΕΛΙΔΑΣ (έλεγχος SEO 22/12/2026), όπως το
  // «Last updated» των πηγών: η αγγλική ακολουθεί το ίδιο περιεχόμενο και την
  // ίδια μηχανή. Το `@id` και το `isPartOf` όπως στο toolAppNode (app/toolSeo.tsx).
  const el = elPathFor(path) ?? '';
  const updated = (PAGE_UPDATED as Record<string, string>)[el];
  if (!updated) throw new Error(`Calculator without a PAGE_UPDATED date: ${path}`);
  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          organizationNode(),
          {
            '@type': 'WebApplication', '@id': `${url}#app`, name, url, isPartOf: { '@id': WEBSITE_ID },
            applicationCategory: 'FinanceApplication', operatingSystem: 'Web',
            inLanguage: 'en', description, dateModified: updated, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
            author: ORG_REF, publisher: ORG_REF,
          },
          breadcrumbJsonLd([{ name: 'Tools', path: '/en/tools' }, { name: label, path }], HOME_CRUMB_EN),
          { '@type': 'FAQPage', inLanguage: 'en', mainEntity: allFaq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
        ],
      }} />
      <PublicHeader locale="en" current="ergaleia" entry="calculator" />
      <main style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {whole(h1)}
        </h1>
        <ToolLede locale="en" lawYear={lawYear}>{lede}</ToolLede>
        {children}
        <ToolSources locale="en" {...sources} />
        <ToolRead quick={quick && { q: whole(quick.q), a: bindRefs(quick.a) }} glance={glance} foot={foot} link={guide} words={{ glance: 'At a glance' }}>
        {answers}
        {after}
        <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
          <SectionHead over={TOOL_SHELL_EN.faqOver} title={TOOL_SHELL_EN.faqTitle} />
          <div style={{ borderBottom: '1px solid var(--border-subtle)' }}>
            {allFaq.map(f => (
              <details key={f.q} className="lp-faq">
                <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '17px 0', fontSize: 15,
                  fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                  {f.q}
                  <span className="lp-plus" style={{ color: 'var(--accent)', fontSize: 20, fontWeight: T.weight.body,
                    lineHeight: 1, transition: 'transform .2s', flexShrink: 0 }}>+</span>
                </summary>
                <p style={{ margin: '0 0 18px', fontSize: 15, lineHeight: 1.65, color: 'var(--text-secondary)', textWrap: 'pretty' }}>{bindRefs(f.a)}</p>
              </details>
            ))}
          </div>
        </section>
        <ToolGuidesEn tool={el} />
        <p style={{ margin: 'clamp(28px,4vw,40px) 0 0', fontSize: 13, lineHeight: 1.6, color: 'var(--text-tertiary)' }}>{TOOL_SHELL_EN.byline}</p>
        </ToolRead>
      </main>
      <PublicFooter locale="en" entry="calculator" />
    </div>
  );
}
