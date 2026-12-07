'use client';

import { useEffect } from 'react';
import { fe } from '@/lib/core/format';

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΒΑΘΟΣ ΤΗΣ ΣΚΗΝΗΣ ΚΑΙ ΤΩΝ ΤΗΛΕΦΩΝΩΝ: ΔΕΙΚΤΗΣ ΚΑΙ ΚΥΛΙΣΗ ΣΕ ΤΡΕΙΣ ΜΕΤΑΒΛΗΤΕΣ CSS
// ─────────────────────────────────────────────────────────────────────────
// Κανένα 3D πακέτο. Το τηλέφωνο είναι CSS (`perspective`, `preserve-3d`) και
// αυτό το συστατικό γράφει μόνο τρεις αριθμούς σε κάθε `[data-depth]`:
//   --hm-px, --hm-py   πού είναι ο δείκτης, από −0,5 ως 0,5 (μόνο με ποντίκι)
//   --hm-sy         πού είναι το στοιχείο ως προς το κέντρο της οθόνης
// Το CSS (HomeStyles) τους μετατρέπει σε κλίση. Ενα `requestAnimationFrame`
// ανά καρέ το πολύ, ακροατές `passive`, καμία διάταξη: μόνο `transform`.
//
// Με μειωμένη κίνηση (του συστήματος ή των Ρυθμίσεων, `data-motion`) δεν
// ξεκινά καν: οι μεταβλητές μένουν στο μηδέν και η κλίση μένει η στατική.
// Δεν αποδίδει τίποτα στο DOM.
// ═══════════════════════════════════════════════════════════════════════════
/** Μετρά ένα ποσό από το μηδέν ως την τιμή του, με τον ίδιο μορφοποιητή (fe) ή ως ακέραιο. */
function roll(el: HTMLElement) {
  const final = el.textContent ?? '';
  const money = final.includes('€');
  const m = final.match(/^(\D*)(\d[\d.]*(?:,\d+)?)(.*)$/);
  if (!m) return;
  const [, pre, num, post] = m;
  const value = Number(num.replace(/\./g, '').replace(',', '.'));
  if (!Number.isFinite(value) || value === 0) return;
  if (!money && !Number.isInteger(value)) return;
  const t0 = performance.now(), dur = 900;
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / dur);
    const v = value * (1 - Math.pow(1 - k, 3));
    el.textContent = k < 1 ? (money ? fe(v) : pre + String(Math.round(v)) + post) : final;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export default function HomeDepth() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // ΑΡΙΘΜΟΙ ΠΟΥ ΜΕΤΡΑΝΕ ΩΣ ΤΗΝ ΤΙΜΗ ΤΟΥΣ (v6). Το HTML έχει ήδη το σωστό ποσό
    // από τον διακομιστή· εδώ μόνο ξαναμετριέται από το μηδέν όταν το στοιχείο
    // φανεί, με τα ίδια δεκαδικά και την ίδια ομαδοποίηση. Χωρίς JavaScript ή
    // με μειωμένη κίνηση μένει το τελικό ποσό.
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        roll(e.target as HTMLElement);
      }
    }, { threshold: 0.6 });
    document.querySelectorAll<HTMLElement>('[data-roll]').forEach(el => io.observe(el));
    const els = [...document.querySelectorAll<HTMLElement>('[data-depth]')];
    if (!els.length) return () => io.disconnect();
    let raf = 0, px = 0, py = 0;
    const tick = () => {
      raf = 0;
      const vh = innerHeight;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > 2 * vh) continue;
        const sy = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
        el.style.setProperty('--hm-sy', sy.toFixed(3));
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
      io.disconnect();
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
      removeEventListener('pointermove', move);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
