'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΣΤΙΑΣΗ ΜΕΝΕΙ ΜΕΣΑ ΣΤΟ ΠΑΡΑΘΥΡΟ ΚΑΙ ΓΥΡΙΖΕΙ ΣΤΟΝ ΠΡΟΣΚΑΛΕΣΑΝΤΑ
// ───────────────────────────────────────────────────────────────────────────
// Για το φύλλο πλοήγησης του τηλεφώνου και το ⌘K (αξιολόγηση #746,
// 11/12/2026). Όσο είναι ενεργό:
//   · το Tab και το Shift+Tab κυκλοφορούν μόνο ανάμεσα στα στοιχεία του·
//   · ό,τι δηλωθεί στο `inertSelector` παίρνει `inert`, οπότε ούτε δείκτης
//     ούτε αναγνώστης οθόνης φτάνει στο φόντο.
// Στο κλείσιμο η εστίαση γυρίζει στο στοιχείο που την είχε πριν, ΜΟΝΟ αν δεν
// πήγε ήδη κάπου αλλού: μια εντολή του ⌘K που ανοίγει δικό της παράθυρο
// κρατά την εστίασή της.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, type RefObject } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.getClientRects().length > 0 && !el.closest('[inert]'));
}

export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean, inertSelector?: string): void {
  useEffect(() => {
    if (!active) return;
    const node = ref.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const inerted: HTMLElement[] = [];
    if (inertSelector) {
      for (const el of document.querySelectorAll<HTMLElement>(inertSelector)) {
        if (node && (el.contains(node) || node.contains(el))) continue;
        if (!el.hasAttribute('inert')) { el.setAttribute('inert', ''); inerted.push(el); }
      }
    }
    const onKey = (e: KeyboardEvent) => {
      const root = node;
      if (e.key !== 'Tab' || !root) return;
      const list = focusables(root);
      if (!list.length) { e.preventDefault(); return; }
      const first = list[0], last = list[list.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || !root.contains(at))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !root.contains(at))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      for (const el of inerted) el.removeAttribute('inert');
      const at = document.activeElement;
      const lost = !at || at === document.body || !document.contains(at) || (node?.contains(at) ?? false);
      if (lost && opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [ref, active, inertSelector]);
}
