'use client';

import { useEffect } from 'react';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΛΙΣΗ ΤΟΥ ΤΟΠΟΓΡΑΦΙΚΟΥ ΑΠΟ ΤΟΝ ΔΕΙΚΤΗ (v7, 08/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Μόνο δείκτης, καμία κύλιση: η κίνηση στην κύλιση ζει στο CSS με
// `animation-timeline: view()` και ο ακροατής κύλισης της v6 έφυγε.
//
// Ο δείκτης μετριέται ως προς το ορθογώνιο του hero, από −0,5 ως 0,5. Ένα
// ελατήριο κρίσιμης απόσβεσης (ω = 14) τον ακολουθεί και γράφει transform
// κατευθείαν στα επίπεδα του `.hm-survey`: η σκηνή γέρνει ως ±3° και κάθε
// επίπεδο (`data-layer` 0, 1, 2: μακέτα, γραμμές, κάρτες) μετακινείται λίγο
// περισσότερο από το από κάτω του, γι' αυτό υπάρχει παράλλαξη. Κανένα CSS
// transition σε αυτά τα transform: το ελατήριο είναι η μόνη πηγή κίνησης.
// Ο βρόχος σταματά όταν η σκηνή ησυχάσει.
//
// Δεν ξεκινά σε οθόνες έως 640, χωρίς ποντίκι ή με μειωμένη κίνηση: εκεί το
// τοπογραφικό μένει επίπεδο.
// ═══════════════════════════════════════════════════════════════════════════
const TILT = 3;                 // μοίρες, στο άκρο του hero
const SHIFT = [0, 4, 10];       // εικονοστοιχεία ανά επίπεδο, στο άκρο
const W0 = 14;                  // φυσική συχνότητα του ελατηρίου (rad/s)

export default function HomeDepth() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.motion === 'reduce') return;
    const mq = matchMedia('(min-width: 641px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    if (!mq.matches) return;
    const hero = document.querySelector<HTMLElement>('.hm-hero');
    const tilt = document.querySelector<HTMLElement>('.hm-sv-tilt');
    if (!hero || !tilt) return;
    const layers = [...tilt.querySelectorAll<HTMLElement>('[data-layer]')];

    const s = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
    let raf = 0, last = 0;
    const paint = () => {
      tilt.style.transform = `rotateX(${(-s.y * 2 * TILT).toFixed(3)}deg) rotateY(${(s.x * 2 * TILT).toFixed(3)}deg)`;
      for (const el of layers) {
        const d = SHIFT[Number(el.dataset.layer) || 0] * 2;
        el.style.transform = `translate3d(${(s.x * d).toFixed(2)}px, ${(s.y * d).toFixed(2)}px, 0)`;
      }
    };
    const step = (t: number) => {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60);
      last = t;
      // x'' = −ω²(x − x*) − 2ωx'  (κρίσιμη απόσβεση: χωρίς υπερακόντιση)
      for (const k of ['x', 'y'] as const) {
        const v = k === 'x' ? 'vx' : 'vy', target = k === 'x' ? s.tx : s.ty;
        const a = -W0 * W0 * (s[k] - target) - 2 * W0 * s[v];
        s[v] += a * dt;
        s[k] += s[v] * dt;
      }
      paint();
      const calm = Math.abs(s.x - s.tx) + Math.abs(s.y - s.ty) + Math.abs(s.vx) + Math.abs(s.vy) < 1e-4;
      raf = calm ? 0 : requestAnimationFrame(step);
      if (calm) last = 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      s.tx = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
      s.ty = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
      kick();
    };
    const leave = () => { s.tx = 0; s.ty = 0; kick(); };
    hero.addEventListener('pointermove', move, { passive: true });
    hero.addEventListener('pointerleave', leave, { passive: true });
    return () => {
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', leave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
