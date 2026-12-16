'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΕΤΗΣΙΟ ΣΤΗ ΒΑΣΗ ΤΗΣ ΟΘΟΝΗΣ, ΟΣΟ ΣΥΜΠΛΗΡΩΝΕΤΑΙ Η ΦΟΡΜΑ (16/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Στο τηλέφωνο τα έξι πεδία πιάνουν όλη την οθόνη και η κάρτα του αποτελέσματος
// πέφτει από κάτω τους: ο επισκέπτης άλλαζε τον όροφο και δεν έβλεπε τι άλλαξε.
// Το ταμπλό δείχνει το ίδιο ποσό με την κορυφή της κάρτας και με ένα πάτημα
// κατεβάζει στην ανάλυση.
//
// ΜΟΝΟ ΑΦΟΥ ΑΓΓΙΧΤΕΙ ΠΕΔΙΟ. Στο πρώτο άνοιγμα δεν υπάρχει τίποτα να
// παρακολουθήσει και ένα πλωτό στη βάση θα σκέπαζε τα πεδία της
// (scripts/e2e-float-cover.mjs). Κρύβεται μόλις φανεί η ίδια η κάρτα ή μόλις
// η φόρμα βγει από την οθόνη. Από τα 1024 δεν εμφανίζεται: εκεί η κάρτα στέκει
// δίπλα στη φόρμα (`.enfia-split`, app/globals.css).
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useState, type RefObject } from 'react';
import { grUpper } from '@/lib/core/format';

export function ResultDock({ form, result, label, value, go }: {
  form: RefObject<HTMLDivElement | null>; result: RefObject<HTMLDivElement | null>;
  label: string; value: string; go: string;
}) {
  const [touched, setTouched] = useState(false);
  const [formIn, setFormIn] = useState(false);
  const [resultIn, setResultIn] = useState(true);

  useEffect(() => {
    const f = form.current, r = result.current;
    if (!f || !r || typeof IntersectionObserver === 'undefined') return;
    const touch = () => setTouched(true);
    f.addEventListener('focusin', touch);
    f.addEventListener('input', touch);
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.target === f) setFormIn(e.isIntersecting);
        if (e.target === r) setResultIn(e.isIntersecting);
      }
    }, { rootMargin: '0px 0px -72px 0px' });
    io.observe(f); io.observe(r);
    return () => { io.disconnect(); f.removeEventListener('focusin', touch); f.removeEventListener('input', touch); };
  }, [form, result]);

  const on = touched && formIn && !resultIn;
  return (
    <button type="button" className="enfia-dock" data-on={on ? '' : undefined} tabIndex={on ? 0 : -1}
      onClick={() => result.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
      <span className="enfia-dock-txt">
        <span className="enfia-dock-k">{grUpper(label)}</span>
        <span className="enfia-dock-v">{value}</span>
      </span>
      <span className="enfia-dock-go">
        {go}
        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>
      </span>
    </button>
  );
}
