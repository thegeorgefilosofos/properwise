// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΚΕΙΜΕΝΟ ΚΑΤΩ ΑΠΟ ΤΟΝ ΥΠΟΛΟΓΙΣΤΗ: ΜΕΤΡΟ ΚΑΙ ΣΤΗΛΗ (21/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Η φόρμα και το αποτέλεσμα πιάνουν όλο το πλάτος· το κείμενο από κάτω τους
// (ερωτήσεις, «Και μετά», οδηγοί) το έπιανε κι αυτό: στα 1440, ~170 χαρακτήρες
// τη γραμμή. Από τα 1100 το κείμενο κρατά το μέτρο των οδηγών (`--rd-col`) και
// δεξιά, καρφωμένα, το «Με μια ματιά» και ο οδηγός του υπολογιστή. Πιο στενά
// τίποτα δεν αλλάζει: η στήλη κρύβεται (globals.css, «ΣΕΛΙΔΑ ΑΝΑΓΝΩΣΗΣ ΜΕ ΣΤΗΛΗ»).
//
// Η ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (`quick`) είναι η πρώτη πρόταση του κειμένου, σε κάθε
// πλάτος: η ερώτηση της σελίδας ως επικεφαλίδα και 40 με 60 λέξεις που
// στέκονται μόνες τους, με τα νούμερα από τον κώδικα. Αυτή παραθέτει ένα
// μοντέλο ή μια AI Overview.
//
// Server Component· κανένα 'use client'.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Glance, type GlanceFact } from './Glance';

export type ToolReadWords = { glance: string };
const WORDS_EL: ToolReadWords = { glance: 'Με μια ματιά' };

export function ToolRead({ children, quick, glance, foot, link, words = WORDS_EL }: {
  children: ReactNode;
  /** Η ερώτηση της σελίδας και η απάντησή της, σε 40 με 60 λέξεις. */
  quick?: { q: string; a: string };
  glance?: readonly GlanceFact[];
  /** Από πού και πότε, κάτω από το «Με μια ματιά». */
  foot?: string;
  /** Ο οδηγός του υπολογιστή, δευτερεύων σύνδεσμος: η μπλε δράση μένει μία (ToolCta). */
  link?: { href: string; label: string };
  words?: ToolReadWords;
}) {
  const answer = quick && (
    <section aria-labelledby="syntomi-apantisi" className="gd-quick" style={{ marginTop: 'clamp(32px,4vw,48px)' }}>
      <h2 id="syntomi-apantisi" className="gd-quick-k">{quick.q}</h2>
      <p className="gd-quick-p">{quick.a}</p>
    </section>
  );
  const hasAside = (glance && glance.length > 0) || link;
  if (!hasAside) return <>{answer}{children}</>;
  return (
    <div className="rd-layout">
      <div className="rd-main">
        {answer}
        {children}
      </div>
      <aside className="rd-aside" aria-label={words.glance}>
        {glance && glance.length > 0 && <Glance facts={glance} title={words.glance} foot={foot} />}
        {link && <Link href={link.href} className="rd-link">{link.label}</Link>}
      </aside>
    </div>
  );
}
