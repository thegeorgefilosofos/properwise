// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΚΟΙΝΑ ΚΟΜΜΑΤΙΑ ΤΩΝ ΔΥΟ ΚΟΜΒΩΝ: /odigos ΚΑΙ /ergaleia (27.10.2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο κόμβος των εργαλείων γεννήθηκε με την ίδια σύνθεση με τον κόμβο των
// οδηγών: τίτλος, εισαγωγή, θέματα με πλήθος, παράγραφο και κάρτες. Γραμμένη
// δύο φορές, η κάρτα θα απέκλινε στην πρώτη διόρθωση (ύψος, επικεφαλίδα,
// όνομα συνδέσμου). Εδώ ζει μία φορά και οι δύο σελίδες δίνουν μόνο το
// περιεχόμενο. Server Components, καμία εξάρτηση από 'use client'.
// ═══════════════════════════════════════════════════════════════════════════
import { bindRefs } from '@/lib/core/hyphenate';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { T } from '@/components/tokens';
import { grUpper } from '@/lib/core/format';
import { SectionHead, READING } from './PublicChrome';

/** Μία κάρτα κόμβου: ετικέτα, τίτλος, περιγραφή και η ένδειξη της ενέργειας. */
export interface HubItem {
  href: string; kicker: string; title: string; desc: string;
  /** Τι δίνει ο υπολογισμός, με την ετικέτα του («Αποτέλεσμα»). Μόνο στον κόμβο των εργαλείων. */
  out?: string; outLabel?: string;
}

/**
 * Ένα θέμα του κόμβου: πλήθος, τίτλος H2, εισαγωγή και οι κάρτες του.
 *
 * Η εισαγωγή ΟΧΙ ως `sub` του SectionHead: εκείνο περνά από το `hy()` και οι
 * κόμβοι δεν έχουν μαλακά ενωτικά (app/odigos/softHyphens.test.ts).
 */
export function HubSection({ id, title, lede, items, cta }: {
  id: string; over?: string; title: string; lede?: ReactNode; items: readonly HubItem[]; cta?: string;
}) {
  return (
    <section aria-labelledby={id} style={{ marginTop: 'clamp(32px,4.4vw,48px)' }}>
      <div id={id}>
        {/* Χωρίς το πλήθος πάνω από τον τίτλο (10/12/2026): το «5 οδηγοί» δεν
            έλεγε κάτι που δεν φαίνεται ήδη από τις κάρτες. */}
        <SectionHead title={title} />
      </div>
      {lede && (
        <p className="po-just" style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--text-secondary)', margin: '-6px 0 clamp(18px,2.4vw,24px)', maxWidth: READING }}>
          {lede}
        </p>
      )}
      <HubCards items={items} cta={cta} />
    </section>
  );
}

/**
 * ΟΙ ΚΑΡΤΕΣ ΕΝΟΣ ΘΕΜΑΤΟΣ.
 *
 * ΚΑΘΕ ΚΑΡΤΑ ΕΧΕΙ ΕΠΙΚΕΦΑΛΙΔΑ ΚΑΙ ΣΥΝΤΟΜΟ ΟΝΟΜΑ ΣΥΝΔΕΣΜΟΥ. Ο τίτλος ήταν
 * `<span>`, οπότε η σελίδα είχε μόνο το H1 στο διάγραμμα επικεφαλίδων και ο
 * σύνδεσμος που τύλιγε όλη την κάρτα ανακοινωνόταν με σαράντα λέξεις. Ο τίτλος
 * (H3, κάτω από το H2 του θέματος) δίνει το όνομα του συνδέσμου· η ενέργεια
 * είναι οπτική ένδειξη στη βάση της κάρτας, στο ίδιο ύψος σε όλη τη σειρά.
 *
 * ΜΟΝΟΣ ΑΡΙΘΜΟΣ ΚΑΡΤΩΝ ΣΕ ΔΥΟ ΣΤΗΛΕΣ ΑΦΗΝΕΙ ΤΗΝ ΤΕΛΕΥΤΑΙΑ ΜΟΝΗ ΤΗΣ, με μισή
 * σειρά άδεια. Τότε η πρώτη του θέματος γίνεται προβεβλημένη, σε όλο το πλάτος,
 * και οι υπόλοιπες κλείνουν σε γεμάτες σειρές.
 */
export function HubCards({ items, cta }: { items: readonly HubItem[]; cta?: string }) {
  return (
    <div className="og-grid">
      {items.map((g, i) => {
        const id = `kartela-${g.href.split('/').filter(Boolean).join('-')}`;
        const featured = i === 0 && items.length % 2 === 1;
        return (
          // ΣΤΟ ΜΕΤΡΟ ΤΗΣ ΑΡΧΙΚΗΣ (10/12/2026): λεπτό περίγραμμα, ετικέτα σε αραιά
          // κεφαλαία στο τρίτο γκρι, ενέργεια στο χρώμα του κειμένου με βέλος. Το
          // μπλε μένει για το κύριο κουμπί της σελίδας· η προβεβλημένη κάρτα
          // ξεχωρίζει με το πλάτος της, όχι με απόχρωση.
          <Link key={g.href} href={g.href} aria-labelledby={id} className={featured ? 'og-card og-featured hub-card lp-link' : 'og-card hub-card lp-link'}
            style={{ padding: featured ? '28px 28px 24px' : '24px 24px 20px', borderRadius: T.radius.card,
              border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)', textDecoration: 'none' }}>
            <h3 id={id} style={{ margin: 0, fontSize: featured ? 22 : 18, fontWeight: 600, letterSpacing: '-0.025em', color: 'var(--text-primary)', lineHeight: 1.25 }}>{g.title}</h3>
            <span style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)', textWrap: 'pretty' }}>{bindRefs(g.desc)}</span>
            {/* Η ΚΑΡΤΑ ΕΙΝΑΙ Ο ΣΥΝΔΕΣΜΟΣ (10/12/2026): χωρίς «Ανάγνωση του οδηγού»
                κάτω από κάθε κάρτα και χωρίς ετικέτα που επαναλαμβάνει την ενότητα.
                Μένει μόνο το βέλος, ως ένδειξη. */}
            {g.out && (
              <span className="hub-card-out">
                <span className="hub-card-k">{grUpper(g.outLabel ?? '')}</span>
                <span className="hub-card-out-v">{g.out}</span>
              </span>
            )}
            {/* Η ΜΙΑ ΕΝΕΡΓΕΙΑ ΤΗΣ ΚΑΡΤΑΣ (16/12/2026): στον κόμβο των εργαλείων
                γράφεται («Υπολόγισε»), στους οδηγούς μένει μόνο το βέλος. */}
            <span aria-hidden="true" className="hub-card-go">{cta}{ARROW}</span>
          </Link>
        );
      })}
    </div>
  );
}

const ARROW = <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

/** Ο σύνδεσμος μέσα σε εισαγωγή κόμβου, ίδιος στους δύο. */
export function HubLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>{children}</Link>;
}
