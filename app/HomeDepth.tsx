'use client';

import { useEffect } from 'react';

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΒΑΘΟΣ ΤΩΝ ΤΗΛΕΦΩΝΩΝ: ΔΕΙΚΤΗΣ ΚΑΙ ΚΥΛΙΣΗ ΣΕ ΤΡΕΙΣ ΜΕΤΑΒΛΗΤΕΣ CSS
// ─────────────────────────────────────────────────────────────────────────
// Κανένα 3D πακέτο. Το τηλέφωνο είναι CSS (`perspective`, `preserve-3d`) και
// αυτό το συστατικό γράφει μόνο τρεις αριθμούς σε κάθε `[data-depth]`:
//   --hm-px, --hm-py   πού είναι ο δείκτης, από −0,5 ως 0,5 (μόνο με ποντίκι)
//   --hm-sy         πού είναι το στοιχείο ως προς το κέντρο της οθόνης
//   --hm-open       1 στο κέντρο της οθόνης, 0 μακριά του
//   --hm-p          πρόοδος της στοίβας στην κύλιση, 0 ως 1 (μόνο `data-depth="stack"`)
// Το CSS (HomeStyles) τους μετατρέπει σε κλίση. Ενα `requestAnimationFrame`
// ανά καρέ το πολύ, ακροατές `passive`, καμία διάταξη: μόνο `transform`.
//
// Με μειωμένη κίνηση (του συστήματος ή των Ρυθμίσεων, `data-motion`) δεν
// ξεκινά καν: οι μεταβλητές μένουν στο μηδέν και η κλίση μένει η στατική.
// Δεν αποδίδει τίποτα στο DOM.
// ═══════════════════════════════════════════════════════════════════════════
export default function HomeDepth() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = [...document.querySelectorAll<HTMLElement>('[data-depth]')];
    if (!els.length) return;
    let raf = 0, px = 0, py = 0;
    const tick = () => {
      raf = 0;
      const vh = innerHeight;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > 2 * vh) continue;
        const sy = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
        el.style.setProperty('--hm-sy', sy.toFixed(3));
        // Πόσο «δεμένη» είναι η στοίβα: 1 στο κέντρο της οθόνης, 0 μακριά του.
        el.style.setProperty('--hm-open', Math.max(0, Math.min(1, 1 - Math.abs(sy) * 1.6)).toFixed(3));
        // Η ΣΤΟΙΒΑ ΧΤΙΖΕΤΑΙ ΣΤΗΝ ΚΥΛΙΣΗ (v3, 07/12/2026): πρόοδος από 0 (η ενότητα
        // μόλις μπαίνει από κάτω) ως 1 (η κορυφή της στο 15% της οθόνης). Το CSS
        // κατεβάζει κάθε επίπεδο στη θέση του με τη σειρά· το `data-step` λέει
        // ποιο βήμα της λίστας φωτίζεται.
        if (el.dataset.depth === 'stack') {
          const p = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.85)));
          el.style.setProperty('--hm-p', p.toFixed(3));
          el.dataset.step = String(Math.min(3, Math.floor(p * 4.2)));
        }
        el.style.setProperty('--hm-px', px.toFixed(3));
        el.style.setProperty('--hm-py', py.toFixed(3));
      }
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX / innerWidth - 0.5;
      py = e.clientY / innerHeight - 0.5;
      ask();
    };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask, { passive: true });
    addEventListener('pointermove', move, { passive: true });
    ask();
    return () => {
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
      removeEventListener('pointermove', move);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
