// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΙΝΑΚΑΣ ΠΟΥ ΚΥΛΑ ΠΛΑΓΙΑ ΤΟ ΛΕΕΙ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΕΛΕΙΠΕ (25/12/2026). Ο πίνακας Ι/ΙΙ/ΙΙΙ του «Σπίτι μου» έχει πλάτος 620 μέσα
// σε περιέκτη 348 στα 390: κυλά πλάγια επίτηδες (`.po-scroll-x`), αλλά τίποτα
// δεν το έδειχνε. Στο τηλέφωνο η μπάρα κύλισης δεν φαίνεται πριν από το άγγιγμα
// και η στήλη ΙΙΙ έμενε αόρατη. Με το πληκτρολόγιο ο περιέκτης δεν έπαιρνε
// εστίαση, οπότε δεν κυλούσε καθόλου.
//
// ΤΙ ΚΑΝΕΙ. Για κάθε `.po-scroll-x` που ΟΝΤΩΣ ξεχειλίζει γράφει `data-sx`
// (start, mid, end) και, αν δεν τα έχει ήδη, `tabindex="0"`, `role="region"` και
// όνομα από τη λεζάντα του πίνακα. Την όψη τη δίνει το globals.css: μια επίπεδη
// λωρίδα στη δεξιά ακμή, που φεύγει όταν η κύλιση φτάσει στο τέλος. Οχι
// διαβάθμιση (guard-gradients) και όχι σκιά (κατεύθυνση «Χαρτί»). Πίνακας που
// χωρά δεν παίρνει τίποτα: ούτε λωρίδα ούτε στάση στο Tab.
//
// Η κρίση (`scrollEdge`) είναι καθαρή συνάρτηση, με δοκιμή (scrollCue.test.ts).
// ═══════════════════════════════════════════════════════════════════════════
export type ScrollEdge = 'none' | 'start' | 'mid' | 'end';

/** Πού βρίσκεται η πλάγια κύλιση. `none`: το περιεχόμενο χωρά. Τα 2px ανοχής
 *  σκεπάζουν τη στρογγυλοποίηση του `scrollLeft` σε οθόνες με κλάσμα πυκνότητας. */
export function scrollEdge(scrollLeft: number, clientWidth: number, scrollWidth: number, slack = 2): ScrollEdge {
  const max = scrollWidth - clientWidth;
  if (!(max > slack)) return 'none';
  const x = Math.abs(scrollLeft);
  if (x <= slack) return 'start';
  if (x >= max - slack) return 'end';
  return 'mid';
}

/** Το όνομα της περιοχής για τον αναγνώστη οθόνης, στη γλώσσα της σελίδας. */
export function scrollLabel(caption: string | null | undefined, lang: string | null | undefined): string {
  const en = (lang || '').toLowerCase().startsWith('en');
  const base = en ? 'Table that scrolls sideways' : 'Πίνακας με πλάγια κύλιση';
  const c = (caption || '').replace(/\s+/g, ' ').trim();
  return c ? `${base}: ${c}` : base;
}

const SELECTOR = '.po-scroll-x';
/** Ο,τι γράψαμε εμείς, για να το πάρουμε πίσω όταν ο πίνακας ξαναχωρέσει. */
const OWN = 'data-sx-own';

function mark(el: HTMLElement): void {
  const edge = scrollEdge(el.scrollLeft, el.clientWidth, el.scrollWidth);
  if (edge === 'none') {
    if (!el.hasAttribute('data-sx')) return;
    el.removeAttribute('data-sx');
    for (const a of (el.getAttribute(OWN) || '').split(' ')) if (a) el.removeAttribute(a);
    el.removeAttribute(OWN);
    return;
  }
  if (el.getAttribute('data-sx') !== edge) el.setAttribute('data-sx', edge);
  if (el.hasAttribute(OWN)) return;
  const own: string[] = [];
  if (!el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '0'); own.push('tabindex'); }
  if (!el.hasAttribute('role')) { el.setAttribute('role', 'region'); own.push('role'); }
  if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
    const table = el.querySelector('table');
    const caption = table?.querySelector('caption')?.textContent || table?.getAttribute('aria-label');
    el.setAttribute('aria-label', scrollLabel(caption, el.closest('[lang]')?.getAttribute('lang')));
    own.push('aria-label');
  }
  el.setAttribute(OWN, own.join(' '));
}

/** Ξεκινά την παρακολούθηση σε όλη τη σελίδα· επιστρέφει τη διακοπή της. */
export function start(): () => void {
  if (typeof window === 'undefined' || typeof ResizeObserver === 'undefined') return () => {};
  const seen = new Set<HTMLElement>();
  const onScroll = (e: Event) => mark(e.currentTarget as HTMLElement);
  const sizes = new ResizeObserver(entries => {
    for (const en of entries) {
      const t = en.target as HTMLElement;
      const host = seen.has(t) ? t : t.parentElement;
      if (host && seen.has(host)) mark(host);
    }
  });
  const scan = () => {
    for (const el of document.querySelectorAll<HTMLElement>(SELECTOR)) {
      if (seen.has(el)) continue;
      seen.add(el);
      el.addEventListener('scroll', onScroll, { passive: true });
      sizes.observe(el);
      if (el.firstElementChild) sizes.observe(el.firstElementChild);
      mark(el);
    }
    for (const el of seen) if (!el.isConnected) { el.removeEventListener('scroll', onScroll); sizes.unobserve(el); seen.delete(el); }
  };
  let queued = 0;
  const queue = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; scan(); }); };
  const tree = new MutationObserver(queue);
  tree.observe(document.body, { childList: true, subtree: true });
  scan();
  return () => {
    tree.disconnect(); sizes.disconnect();
    if (queued) cancelAnimationFrame(queued);
    for (const el of seen) el.removeEventListener('scroll', onScroll);
    seen.clear();
  };
}
