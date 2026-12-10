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
    <section aria-labelledby="billing-facts-t" style={{ margin: 'clamp(32px,4vw,48px) 0 0', maxWidth: '65ch' }}>
      <h2 id="billing-facts-t" style={{ fontSize: 'var(--fs-base)', fontWeight: 700, letterSpacing: '-0.01em', margin: '0 0 12px', color: 'var(--text-primary)' }}>{title}</h2>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
        {items.map((item, i) => (
          <li key={i} style={{ fontSize: 'var(--fs-sm)', lineHeight: 1.65, color: 'var(--text-secondary)', paddingLeft: 14, position: 'relative', textWrap: 'pretty' }}>
            <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: '0.75em', width: 4, height: 4, borderRadius: 2, background: 'var(--text-tertiary)' }} />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
