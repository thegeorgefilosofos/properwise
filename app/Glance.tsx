// ═══════════════════════════════════════════════════════════════════════════
// «ΜΕ ΜΙΑ ΜΑΤΙΑ»: ΤΑ ΒΑΣΙΚΑ ΝΟΥΜΕΡΑ ΣΤΗ ΔΕΞΙΑ ΣΤΗΛΗ (21/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Κοινό στους οδηγούς (app/odigos/GuideParts.tsx) και στο κείμενο των
// υπολογιστών (app/ToolRead.tsx). Δικό του αρχείο, ώστε ο υπολογιστής να μη
// φέρνει μαζί του τα κομμάτια των οδηγών. Οι τιμές έρχονται από τον κώδικα
// (lib/tax/**, lib/billing/**): το συστατικό δεν γράφει κανένα νούμερο.
// Server Component.
// ═══════════════════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';

/** Μία γραμμή του «Με μια ματιά»: ετικέτα και τιμή. */
export type GlanceFact = { k: string; v: string };

export function Glance({ facts, title, foot }: { facts: readonly GlanceFact[]; title: string; foot?: ReactNode }) {
  return (
    <section className="rd-glance" aria-label={title}>
      <div className="rd-glance-h">{title}</div>
      <dl>
        {facts.map(f => (
          <div key={f.k} className="rd-glance-row"><dt>{f.k}</dt><dd>{f.v}</dd></div>
        ))}
      </dl>
      {foot && <p className="rd-glance-src">{foot}</p>}
    </section>
  );
}
