import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { GUIDES_HUB_EN as D, enGuides } from '@/lib/i18n/en/guides';
import { TOPIC_EN } from '@/lib/i18n/en/tools';
import { PublicHeader, PublicFooter, JsonLd, WRAP, WRAP_PAD } from '../../PublicChrome';
import { breadcrumbJsonLd, HOME_CRUMB_EN } from '@/lib/seo/breadcrumbs';
import { publicMetadata } from '../../publicMetadata';
import { shareImage } from '../../og/share';
import { LocaleLink } from '../../LangSwitcher';
import { LISTED_GUIDES } from '../../odigos/guides';
import { ABROAD_EN_PATH } from '../../akinito-apo-to-exoteriko/path';
import { COPY as ABROAD } from '../../akinito-apo-to-exoteriko/AbroadHub';

// Ο κόμβος των αγγλικών οδηγών: μόνο οδηγοί με αγγλική σελίδα, με το θέμα τους.
const PATH = '/en/guides';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: D.title, description: D.description, url: siteUrl(PATH), image: shareImage('en-guides') });
}

export default function Page() {
  const guides = enGuides();
  // ΤΟ ΣΧΗΜΑ ΤΟΥ ΚΟΜΒΟΥ (έλεγχος SEO 14/12/2026). Ο ελληνικός κόμβος /odigos
  // δήλωνε CollectionPage, ItemList και διαδρομή· ο αγγλικός τίποτα. Οι ίδιοι
  // οδηγοί με τις κάρτες, από το enGuides().
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', name: D.title, description: D.description, url: siteUrl(PATH), inLanguage: 'en',
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: guides.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: siteUrl(g.href), name: g.title })),
        },
      },
      breadcrumbJsonLd([{ name: 'Guides', path: PATH }], HOME_CRUMB_EN),
    ],
  };
  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader locale="en" current="odigos" />
      <main className="pf-read" style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        <div className="pf-paper" aria-hidden="true" />
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>{D.h1}</h1>
        <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: 'var(--text-secondary)', maxWidth: 640, textWrap: 'pretty' }}>{D.lede}</p>
        {/* Ο ΚΟΜΒΟΣ ΓΙΑ ΙΔΙΟΚΤΗΤΕΣ ΣΤΟ ΕΞΩΤΕΡΙΚΟ (20/12/2026): η αφετηρία για όποιον ζει εκτός Ελλάδας, πάνω από τους οδηγούς. */}
        <a href={ABROAD_EN_PATH} className="lp-link" style={{ display: 'block', margin: 'clamp(28px,4vw,40px) 0 0', padding: 'clamp(16px,3vw,22px)', borderRadius: T.radius.card,
          background: 'var(--surface-raised)', border: '1px solid var(--accent)', textDecoration: 'none' }}>
          <span style={{ display: 'block', fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--accent)' }}>{D.abroadOver}</span>
          <span style={{ display: 'block', marginTop: 6, fontSize: 18, fontWeight: T.weight.emphasis, color: 'var(--text-primary)' }}>{ABROAD.en.h1}</span>
          <span style={{ display: 'block', marginTop: 6, fontSize: 15, lineHeight: 1.6, color: 'var(--text-secondary)' }}>{D.abroadDesc}</span>
        </a>
        <ul style={{ listStyle: 'none', margin: `${T.sp.lg}px 0 0`, padding: 0, display: 'grid', gap: T.sp.lg }}>
          {guides.map(g => (
            <li key={g.href} style={{ padding: 'clamp(16px,3vw,22px)', borderRadius: T.radius.card, background: 'var(--surface-raised)', border: '1px solid var(--border-raised)' }}>
              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)' }}>{TOPIC_EN[g.topic]}</div>
              <a href={g.href} className="lp-link" style={{ display: 'block', marginTop: 6, fontSize: 18, fontWeight: T.weight.emphasis, color: 'var(--text-primary)', textDecoration: 'none' }}>{g.title}</a>
              <p style={{ margin: '6px 0 0', fontSize: 15, lineHeight: 1.6, color: 'var(--text-secondary)' }}>{g.desc}</p>
            </li>
          ))}
        </ul>
        <p style={{ margin: 'clamp(28px,4vw,40px) 0 0', fontSize: 14, color: 'var(--text-tertiary)' }}>
          {guides.length < LISTED_GUIDES.length ? D.more : D.allInGreek}{' '}<LocaleLink to="el" href="/odigos" className="lp-link">{D.greekHub}</LocaleLink>
        </p>
      </main>
      <PublicFooter locale="en" />
    </div>
  );
}
