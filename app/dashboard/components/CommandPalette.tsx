'use client';

// ═══════════════════════════════════════════════════════════════════════════
// CommandPalette: η μπάρα εντολών του πίνακα (⌘K / Ctrl+K).
// ─────────────────────────────────────────────────────────────────────────
// ΑΠΟ ΛΙΣΤΑ ΚΑΡΤΕΛΩΝ ΣΕ ΜΠΑΡΑ ΕΝΤΟΛΩΝ (10/12/2026). Εβρισκε μόνο καρτέλες και
// ακίνητα, με «περιέχει» πάνω σε όλο το κείμενο: το «ε» έφερνε τα πάντα. Τώρα:
//
//   · ΟΜΑΔΕΣ ΜΕ ΣΕΙΡΑ: Ενέργειες, Ακίνητα, Ενοικιαστές, Δαπάνες, Έγγραφα,
//     Προθεσμίες, Επαφές, Πλοήγηση. Κάθε οντότητα λέει δεξιά σε ποιο ακίνητο
//     ανήκει, γιατί το ίδιο όνομα επαφής μπορεί να υπάρχει σε δύο.
//   · ΤΑΙΡΙΑΣΜΑ ΜΕ ΑΡΧΗ ΛΕΞΗΣ, χωρίς τόνους: κάθε λέξη της αναζήτησης πρέπει να
//     είναι η αρχή κάποιας λέξης του αποτελέσματος. Το «δε» βρίσκει «ΔΕΗ» και
//     «Δεκέμβριος», όχι το «ιδεώδες».
//   · ΛΑΤΙΝΙΚΑ ΓΙΑ ΟΣΑ ΓΡΑΦΟΝΤΑΙ ΕΤΣΙ: «enfia», «e9», «misthoma», «enoikio».
//   · ΟΙ ΛΙΣΤΕΣ ΦΟΡΤΩΝΟΥΝ ΣΤΟ ΠΡΩΤΟ ΑΝΟΙΓΜΑ (`load`), όχι με τον πίνακα.
//   · ΤΡΙΑ ΠΡΟΣΦΑΤΑ (localStorage), πρώτα στην κενή αναζήτηση.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFocusTrap } from './shell/useFocusTrap';
import { T } from '@/components/Theme';
import { useAppEn } from '@/lib/i18n/appEn';
import { Dictation } from '@/components/dictation/MicButton';
import { queryAlternatives, matchScore } from './shell/commandMatch';

export interface CommandItem {
  id: string;
  label: string;
  hint?: string;       // δευτερεύον κείμενο δεξιά (η ημερομηνία, η κατάσταση)
  /** Το ακίνητο της γραμμής: το όνομά του μπαίνει στην υπόδειξη τη στιγμή που
   *  ζωγραφίζεται, ώστε μια μετονομασία να φαίνεται χωρίς νέα φόρτωση. */
  propertyId?: string | null;
  group?: string;      // η ομάδα όπου εμφανίζεται (βλ. `order`)
  icon?: React.ReactNode;
  keywords?: string;   // επιπλέον όροι αναζήτησης (π.χ. λατινικά)
  /** Ενέργεια, ή… */
  action?: () => void;
  /** …προορισμός: ακίνητο και καρτέλα. Τον εκτελεί ο καλών τη στιγμή του
   *  πατήματος (`onTarget`), ώστε οι λίστες που φόρτωσαν μία φορά να ξέρουν
   *  πάντα το τρέχον ακίνητο. */
  target?: CommandTarget;
}
export interface CommandTarget { propertyId: string | null; tab: string; date?: string }

// Το ταίριασμα (αρχή λέξης, χωρίς τόνους, greeklish) ζει στο shell/commandMatch.ts.

const RECENT_KEY = 'po_cmdk_recent';
const RECENT_MAX = 3;    // πρόσφατες: το πολύ 3
const PER_GROUP = 6;     // ανά ομάδα στην αναζήτηση: ό,τι περισσεύει θέλει περισσότερα γράμματα

function loadRecent(): string[] {
  try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
function pushRecent(id: string) {
  try {
    const r = loadRecent().filter(x => x !== id);
    r.unshift(id);
    localStorage.setItem(RECENT_KEY, JSON.stringify(r.slice(0, RECENT_MAX)));
  } catch { /* ιδιωτική περιήγηση */ }
}

export function CommandPalette({ open, onClose, items, load, loadKey = '', propertyName, order = [], emptyGroups = [], onTarget }: {
  open: boolean; onClose: () => void; items: CommandItem[];
  /** Οταν αλλάζει (σάρωση, νέα δαπάνη, αλλαγή ακινήτων), οι λίστες ξαναφορτώνουν στο επόμενο άνοιγμα. */
  loadKey?: string;
  /** Το τρέχον όνομα ενός ακινήτου, για την υπόδειξη κάθε γραμμής. */
  propertyName?: (id: string) => string;
  /** Η μετάβαση σε προορισμό (`target`) μιας γραμμής. */
  onTarget?: (t: CommandTarget) => void;
  /** Οι λίστες που φορτώνουν στο πρώτο άνοιγμα (μισθωτές, δαπάνες, έγγραφα…). */
  load?: () => Promise<{ items: CommandItem[]; complete: boolean }>;
  /** Η σειρά των ομάδων. Ομάδα που δεν αναφέρεται πηγαίνει στο τέλος. */
  order?: string[];
  /** Οι ομάδες που φαίνονται και χωρίς αναζήτηση (κάτω από τα πρόσφατα). */
  emptyGroups?: string[];
}) {
  const E = useAppEn('shell');
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<CommandItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  // Η υπόδειξη με το ΤΡΕΧΟΝ όνομα του ακινήτου, την ώρα της απόδοσης.
  const all = useMemo(() => (loaded ? [...items, ...loaded] : items).map(it => {
    const pn = it.propertyId && propertyName ? propertyName(it.propertyId) : '';
    return pn ? { ...it, hint: [it.hint, pn].filter(Boolean).join(' · ') } : it;
  }), [items, loaded, propertyName]);
  // Οι δύο λίστες ομάδων ως κλειδιά: νέος πίνακας σε κάθε απόδοση δεν σημαίνει νέα σειρά.
  const orderKey = order.join('\u0001');
  const emptyKey = emptyGroups.join('\u0001');

  const { rows, groups } = useMemo(() => {
    const orderList = orderKey ? orderKey.split('\u0001') : [];
    const emptyList = emptyKey ? emptyKey.split('\u0001') : [];
    const rank = (g: string) => { const i = orderList.indexOf(g); return i < 0 ? orderList.length : i; };
    const alts = queryAlternatives(q);
    const gs: { label: string; items: CommandItem[] }[] = [];
    if (alts.length) {
      const byGroup = new Map<string, { it: CommandItem; s: number }[]>();
      all.forEach(it => {
        const s = matchScore(it, alts);
        if (!s) return;
        const g = it.group || '';
        if (!byGroup.has(g)) byGroup.set(g, []);
        byGroup.get(g)!.push({ it, s });
      });
      [...byGroup.entries()].sort((a, b) => rank(a[0]) - rank(b[0])).forEach(([label, list]) => {
        // Σταθερή ταξινόμηση: ίδιο σκορ, ίδια σειρά με την πηγή (νεότερο πρώτο).
        gs.push({ label, items: list.sort((a, b) => b.s - a.s).slice(0, PER_GROUP).map(x => x.it) });
      });
    } else {
      const recent = (recentIds.map(id => all.find(it => it.id === id)).filter(Boolean) as CommandItem[]).slice(0, RECENT_MAX);
      const seen = new Set(recent.map(it => it.id));
      if (recent.length) gs.push({ label: E ? E.cmdk.recent : 'Πρόσφατα', items: recent });
      emptyList.forEach(g => {
        const list = all.filter(it => it.group === g && !seen.has(it.id));
        if (list.length) gs.push({ label: g, items: list });
      });
    }
    return { rows: gs.flatMap(g => g.items), groups: gs };
  }, [q, all, recentIds, E, orderKey, emptyKey]);

  // ΤΟ ΑΝΟΙΓΜΑ ΚΑΘΑΡΙΖΕΙ ΤΗΝ ΠΑΛΕΤΑ ΚΑΤΑ ΤΗΝ ΑΠΟΔΟΣΗ. Ηταν effect: η παλέτα
  // ζωγραφιζόταν ΜΙΑ φορά με το ερώτημα της προηγούμενης φοράς και μετά άδεια.
  const [openSeen, setOpenSeen] = useState(open);
  if (open !== openSeen) {
    setOpenSeen(open);
    if (open) { setQ(''); setActive(0); setRecentIds(loadRecent()); }
  }
  // Οι λίστες ζητούνται σε ΚΑΘΕ άνοιγμα (αξιολόγηση #746, 11/12/2026) και όταν
  // αλλάξει το `loadKey`. Ως τότε φαίνεται η προηγούμενη λίστα, όχι «Φόρτωση».
  // Μια αποτυχημένη ή μισή φόρτωση ξαναδοκιμάζεται στο επόμενο άνοιγμα.
  const [keySeen, setKeySeen] = useState(loadKey);
  if (loadKey !== keySeen) { setKeySeen(loadKey); setLoaded(null); }
  useEffect(() => { asked.current = false; }, [loadKey, open]);
  // ΤΟ `load` ΣΕ REF (αξιολόγηση #746): ο πίνακας το ξαναφτιάχνει σε κάθε απόδοση,
  // οπότε ως εξάρτηση μια μισή φόρτωση ξαναζητιόταν σε κάθε απόδοση και όχι στο
  // επόμενο άνοιγμα. Το αίτημα ξεκινά μόνο με άνοιγμα ή με νέο `loadKey`.
  const loadRef = useRef(load);
  useEffect(() => { loadRef.current = load; }, [load]);
  useEffect(() => {
    const run = loadRef.current;
    if (!open || !run || asked.current) return;
    asked.current = true;
    setLoading(true);
    run()
      .then(r => { setLoaded(r.items); if (!r.complete) asked.current = false; })
      .catch(() => { asked.current = false; })
      .finally(() => setLoading(false));
  }, [open, loadKey]);
  // Η εστίαση μένει μέσα στο παράθυρο και στο κλείσιμο γυρίζει σε όποιον το άνοιξε.
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, open, '.app-shell > :not(.cmdk-scrim):not([role="status"])');
  // Το focus είναι παρενέργεια στο DOM, όχι κατάσταση: μένει σε effect.
  useEffect(() => { if (open) { const t = setTimeout(() => inputRef.current?.focus(), 20); return () => clearTimeout(t); } }, [open]);
  const [lastQ, setLastQ] = useState(q);
  if (q !== lastQ) { setLastQ(q); setActive(0); }

  const run = (it: CommandItem) => {
    pushRecent(it.id); onClose();
    if (it.target) onTarget?.(it.target); else it.action?.();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, rows.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
      else if (e.key === 'Enter') { e.preventDefault(); const it = rows[active]; if (it) run(it); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, rows, active, onClose]);

  // Κράτα το ενεργό στοιχείο ορατό
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const listId = 'cmdk-list';
  let idx = -1;
  return (
    <div className="cmdk-scrim" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cmdk" ref={dialogRef} role="dialog" aria-modal="true" aria-label={E ? E.cmdk.dialog : 'Αναζήτηση και εντολές'}>
        <Dictation value={q} onChange={setQ}>
          <input
            ref={inputRef}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={rows.length ? `cmdk-opt-${active}` : undefined}
            aria-label={E ? E.cmdk.input : 'Αναζήτηση ή εντολή'}
            className="cmdk-input"
            placeholder={E ? E.cmdk.placeholder : 'Αναζήτηση ή εντολή'}
            value={q}
            onChange={e => setQ(e.target.value)}
          />
        </Dictation>
        <div className="cmdk-list" ref={listRef} id={listId} role="listbox" aria-label={E ? E.cmdk.results : 'Αποτελέσματα'} aria-busy={loading || undefined}>
          {rows.length === 0 ? (
            <div className="cmdk-empty">{loading ? (E ? E.cmdk.loading : 'Φόρτωση…') : E ? E.cmdk.none(q) : <>Κανένα αποτέλεσμα για «{q}»</>}</div>
          ) : (
            groups.map((g, gi) => (
              <div key={gi} role="group" aria-label={g.label || undefined}>
                {g.label && <div className="cmdk-group" aria-hidden="true">{g.label}</div>}
                {g.items.map(it => {
                  idx++;
                  const i = idx;
                  return (
                    <div
                      key={it.id}
                      id={`cmdk-opt-${i}`}
                      role="option"
                      aria-selected={i === active}
                      data-idx={i}
                      className={`cmdk-item ${i === active ? 'active' : ''}`}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => run(it)}
                    >
                      {it.icon && <span className="cmdk-item-icon" aria-hidden="true">{it.icon}</span>}
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, fontFamily: T.font.sans }}>{it.label}</span>
                      {it.hint && <span className="cmdk-item-hint">{it.hint}</span>}
                    </div>
                  );
                })}
              </div>
            ))
          )}
          {loading && rows.length > 0 && <div className="cmdk-loading">{E ? E.cmdk.loading : 'Φόρτωση…'}</div>}
        </div>
      </div>
    </div>
  );
}
