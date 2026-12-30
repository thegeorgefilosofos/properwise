// ═══════════════════════════════════════════════════════════════════════════
// ΔΟΚΙΜΗ ΚΑΙ ΧΡΕΩΣΗ: ΤΑ ΨΙΛΑ ΤΗΣ ΣΕΛΙΔΑΣ ΤΙΜΩΝ ΣΕ ΣΥΝΤΟΜΕΣ ΓΡΑΜΜΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Ήταν μία παράγραφος πέντε προτάσεων σε μικρό γκρι κείμενο κάτω από τον
// υπολογιστή (απόφαση ιδιοκτήτη 10/12/2026: «πολύ πυκνά»). Τώρα τίτλος και
// μία γραμμή ανά θέμα. Το κείμενο δεν γράφεται εδώ: κάθε γραμμή έρχεται από
// το lib/legal/billingWords.ts και το lib/billing/trialOffer.ts, όπως πριν.
// ═══════════════════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';

export function BillingFacts({ title, items }: { title: string; items: readonly ReactNode[] }) {
  return (
    <section aria-labelledby="billing-facts-t" className="pp-facts-box">
      <h2 id="billing-facts-t" className="pp-h2" style={{ margin: '0 0 16px' }}>{title}</h2>
      <ul className="pp-facts" style={{ padding: '0 0 0 18px', margin: 0, display: 'grid', gap: 10 }}>
        {items.map((item, i) => (
          <li key={i} style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)', textWrap: 'pretty', maxWidth: '65ch' }}>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
