// ═══════════════════════════════════════════════════════════════════════════
// Ο ΣΚΕΛΕΤΟΣ ΤΩΝ ΟΔΗΓΩΝ ΠΟΥ ΑΠΟΔΙΔΕΙ Ο ΔΙΑΝΟΜΕΑΣ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Κανένας οδηγός δεν έχει πια δικό του `page.tsx` (22/12/2026). Το
// next.config.ts ξαναγράφει το /odigos/<slug> στο `GUIDE_INTERNAL` του
// διανομέα του /en (app/en/[[...slug]]/page.tsx), όπως το /xartis και τους
// κόμβους θέματος: δεκαεπτά σελίδες, μία συνάρτηση στον διακομιστή. Οι έντεκα
// παλαιότεροι οδηγοί κρατούν τη δική τους σύνθεση (`view.tsx` στον φάκελό τους)·
// οι έξι του Δεκεμβρίου 2026 (επιστροφή ενοικίου, δήλωση μίσθωσης, τιμή ζώνης,
// Ε9, γονική παροχή, κληρονομιά) χτίζονται με τον σκελετό που ακολουθεί.
//
// Ίδια σειρά με τους υπόλοιπους οδηγούς, από τα ίδια κομμάτια (GuideParts):
// τίτλος, ημερομηνία, σύντομη απάντηση, περιεχόμενα, ενότητες με ερώτηση στον
// τίτλο, «Νομική βάση και πηγές», υπολογισμός, συχνές ερωτήσεις, σχετικοί
// οδηγοί. Ο σκελετός δεν γράφει κανένα κείμενο ή αριθμό· τα δίνει ο οδηγός.
// ═══════════════════════════════════════════════════════════════════════════
import { Fragment, type ReactNode } from 'react';
import { T } from '@/components/tokens';
import { PublicHeader, PublicFooter, JsonLd } from '../PublicChrome';
import type { Guide } from './guides';
import {
  GuideMain, GuideUpdated, GuideH2, GuideToc, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer, GuideNext,
  RelatedGuides, guideJsonLd, type GuideFaqItem, type GlanceFact, type GuideSection,
} from './GuideParts';

/** Η εσωτερική ρίζα όπου ξαναγράφει τους οδηγούς χωρίς `page.tsx` το next.config.ts. */
export const GUIDE_INTERNAL = '/en/_odigos';

/** Μια ενότητα με το σώμα της. */
export type DocSection = GuideSection & { body: ReactNode };

export function GuideDoc({ guide, h1, description, notice, quick, intro, sections, sources, cta, faqTitle, faq, about, glance, fine }: {
  guide: Guide;
  h1: string;
  /**
   * Η περιγραφή της σελίδας με την απάντηση και τα ποσά (22/12/2026). Ο κατάλογος
   * (`guide.desc`) μένει χωρίς αριθμούς επίτηδες, για να μη φορτώνει το lib/guides
   * σε κάθε εργαλείο· η σελίδα τη γράφει από τις σταθερές της. Ιδια με το `metadata`.
   */
  description?: string;
  /** Προθεσμία που τρέχει τώρα, πριν από την απάντηση. Μόνο όσο αφορά κάποιον. */
  notice?: ReactNode;
  /** Η απάντηση στην ερώτηση της αναζήτησης, δύο ή τρεις προτάσεις. */
  quick: string;
  /** Μία ή δύο παράγραφοι πριν από την πρώτη ενότητα. */
  intro: ReactNode;
  sections: readonly DocSection[];
  sources: ReactNode[];
  /** `over` και `note`: μόνο όταν η δράση του οδηγού δεν είναι υπολογισμός (δες `GuideCta`). */
  cta: { title: string; href: string; action: string; text: string; over?: string; note?: string };
  faqTitle: string;
  faq: GuideFaqItem[];
  /** Το θέμα του άρθρου στο δομημένο σχήμα. */
  about: string;
  glance: readonly GlanceFact[];
  /** Η επιφύλαξη στο τέλος. */
  fine: string;
}) {
  const heads = sections.map(({ id, over, title }) => ({ id, over, title }));
  const jsonLd = guideJsonLd({ guide, headline: h1, description: description ?? guide.desc, faq, about });
  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      <GuideMain rail={{ sections: heads, cta: { href: cta.href, action: cta.action, note: cta.note }, glance, guide }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {h1}
        </h1>
        <GuideUpdated guide={guide} />
        {notice}
        <GuideQuickAnswer>{quick}</GuideQuickAnswer>
        <GuideNext guide={guide} tool={cta} />
        <GuideToc sections={heads} />
        {intro}

        {sections.map(s => (
          <Fragment key={s.id}>
            <GuideH2 id={s.id} over={s.over} title={s.title} />
            {s.body}
          </Fragment>
        ))}

        <GuideSources over={`${sections.length + 1}. Τεκμηρίωση`} sources={sources} guide={guide} />

        <GuideCta title={cta.title} href={cta.href} action={cta.action} over={cta.over} note={cta.note}>{cta.text}</GuideCta>

        <GuideFaq title={faqTitle} faq={faq} />

        <RelatedGuides current={guide} />

        <div className="lg-note lg-note-fine" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          {fine}
        </div>
      </GuideMain>

      <PublicFooter entry="guide" />
    </div>
  );
}

/** Ο εξωτερικός σύνδεσμος των πηγών, ίδιος σε όλους τους οδηγούς. */
export const EXT = { target: '_blank', rel: 'noopener noreferrer', className: 'lp-link' } as const;
