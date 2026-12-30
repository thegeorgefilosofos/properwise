'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΕΝΑΛΛΑΓΗ ΕΝΕΡΓΟΥ ΑΚΙΝΗΤΟΥ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΡΟΒΛΗΜΑ ΠΟΥ ΛΥΝΕΙ, ΜΕΤΡΗΜΕΝΟ. Η πλαϊνή μπάρα απέδιδε ΚΑΘΕ ακίνητο ως
// ξεχωριστή γραμμή 46 εικονοστοιχείων. Με τα πακέτα «Επαγγελματίας» (15
// ακίνητα) και «Επαγγελματίας+» (απεριόριστα) αυτό σημαίνει 690 και 908
// εικονοστοιχεία ΠΑΝΩ από την πρώτη γραμμή πλοήγησης: σε οθόνη 900 ο χρήστης
// κυλούσε για να βρει τις «Δαπάνες», σε οθόνη 768 δεν έβλεπε καμία καρτέλα
// χωρίς κύλιση. Το ύψος του μενού εξαρτιόταν από το πλήθος των ακινήτων —
// δηλαδή όσο πιο πολλά πλήρωνε κανείς, τόσο χειρότερα δούλευε η εφαρμογή.
//
// ΓΙΑΤΙ ΕΔΩ ΚΑΙ ΟΧΙ ΣΤΗ ΜΠΑΡΑ. Το ενεργό ακίνητο είχε ΗΔΗ σπίτι: η πάνω μπάρα
// γράφει το όνομά του, την κατάστασή του και τη διεύθυνσή του. Η πλαϊνή μπάρα
// ξανάλεγε το ίδιο πράγμα 250 εικονοστοιχεία αριστερότερα, με άλλη τελεία και
// άλλο μέγεθος. Δύο σπίτια για ένα αντικείμενο· δεν φτιάχνουμε τρίτο, δίνουμε
// στο υπάρχον τη λειτουργία που του έλειπε. Ο τίτλος ήταν νεκρό <span>.
//
// ΓΙΑΤΙ Η ΚΑΤΑΣΤΑΣΗ ΓΡΑΦΕΤΑΙ ΜΕ ΛΕΞΕΙΣ ΚΑΙ ΟΧΙ ΜΕ ΤΕΛΕΙΑ. Οι επτά καταστάσεις
// είναι επτά ΑΠΟΧΡΩΣΕΙΣ ΤΟΥ ΙΔΙΟΥ χρώματος (statusShade 100 ως 40 στο
// page.tsx). Σε λίστα τριών τελειών μπορεί να μαντέψει κανείς· σε λίστα
// δεκαπέντε είναι διακόσμηση. Και η κατάσταση είναι ακριβώς αυτό που ορίζει
// ΠΟΙΕΣ ΚΑΡΤΕΛΕΣ θα βρει ο χρήστης μετά την εναλλαγή, άρα διαβάζεται ΠΡΙΝ την
// επιλογή, όχι μετά.
//
// ΤΟ ΠΛΗΚΤΡΟΛΟΓΙΟ ΕΙΝΑΙ ΕΝΑ ΜΟΤΙΒΟ, ΟΧΙ ΔΥΟ. Ο πειρασμός ήταν «μενού όταν είναι
// λίγα, combobox όταν είναι πολλά». Δύο μοτίβα σημαίνει δύο συμπεριφορές που ο
// χρήστης μαθαίνει χωριστά. Εδώ υπάρχει πάντα ΕΝΑ listbox· η αναζήτηση είναι
// ένα προαιρετικό πεδίο από πάνω του που στέλνει τα ίδια πλήκτρα στον ίδιο
// χειριστή. Το `aria-activedescendant` ζει σε όποιο από τα δύο έχει την εστίαση.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { T } from '@/components/Theme';
import { useAppEn } from '@/lib/i18n/appEn';
import { foldedIncludes } from './shell/commandMatch';

export interface SwitchItem {
  id: string;
  name: string;
  /** Η κατάσταση με λέξεις («Μακροχρόνια μίσθωση»), όχι κωδικός. */
  status: string;
  /** Διεύθυνση, αν υπάρχει. Ξεχωρίζει δύο ακίνητα με το ίδιο όνομα. */
  address?: string | null;
  /** Το ακίνητο έχει εκπρόθεσμη προθεσμία: μικρή κόκκινη κουκκίδα δίπλα στο όνομα. */
  alert?: boolean;
}

/**
 * Πάνω από πόσα ακίνητα εμφανίζεται η αναζήτηση.
 *
 * ΔΕΝ ΤΟ ΕΦΕΥΡΙΣΚΟΥΜΕ ΕΔΩ: το ίδιο κατώφλι το έχει ήδη αποφασίσει το προϊόν
 * στο PropertyPicker. Δύο διαφορετικά κατώφλια για την ίδια ερώτηση («πότε
 * είναι πολλά;») θα ήταν δύο απαντήσεις που κανείς δεν συνέκρινε ποτέ.
 */
export const SEARCH_FROM = 6;

// ═══ ΜΙΑ ΣΕΙΡΑ ΣΤΗ ΜΠΑΡΑ: ΤΟ ΟΝΟΜΑ ΜΕ ΤΗΝ ΚΑΤΑΣΤΑΣΗ ΑΠΟ ΚΑΤΩ (10/12/2026) ══
// Η κατάσταση ήταν δεύτερο κουμπί δίπλα στο όνομα και στο τηλέφωνο έπιανε
// δική της σειρά: μπάρα 113 εικονοστοιχείων για δύο λέξεις. Τώρα είναι ο
// υπότιτλος του επιλογέα και το μενού της ζει μέσα στο ίδιο πάνελ, κάτω από
// τα ακίνητα (`footer`). Ενα κουμπί, μία σειρά, 56 εικονοστοιχεία.
export default function PropertySwitcher({ items, activeId, onSelect, onAdd, canAdd = true, subtitle, footer, alertLabel }: {
  items: SwitchItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  canAdd?: boolean;
  /** Η γραμμή κάτω από το όνομα στο κουμπί (η κατάσταση του ενεργού ακινήτου). */
  subtitle?: string;
  /** Ο,τι μπαίνει στο τέλος του πάνελ (το μενού κατάστασης). Παίρνει το κλείσιμο. */
  footer?: (close: () => void) => React.ReactNode;
  /** Το κείμενο της κουκκίδας για τον αναγνώστη οθόνης. */
  alertLabel?: string;
}) {
  const E = useAppEn('shell');
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const active = items.find(i => i.id === activeId) || null;
  const searchable = items.length > SEARCH_FROM;

  const shown = useMemo(() => {
    // Τόνοι, κεφαλαία και greeklish δεν μετρούν, όπως στη μπάρα εντολών (⌘K).
    if (!q.trim()) return items;
    return items.filter(i => foldedIncludes(`${i.name} ${i.address || ''}`, q));
  }, [items, q]);

  // Το άνοιγμα ξεκινά ΠΑΝΤΑ από το ενεργό: το ↓ μετά το άνοιγμα πάει στο
  // επόμενο ακίνητο, όχι στην κορυφή μιας λίστας που ο χρήστης δεν κοίταξε.
  const openPanel = () => {
    const at = Math.max(0, items.findIndex(i => i.id === activeId));
    setQ('');
    setCursor(at);
    setOpen(true);
  };
  // ΤΟ ΚΑΤΩ ΜΕΡΟΣ (κατάσταση, επεξεργασία, διαγραφή) ΓΥΡΙΖΕΙ ΤΗΝ ΕΣΤΙΑΣΗ ΣΤΟ
  // ΚΟΥΜΠΙ (αξιολόγηση #746). Μέσω κατάστασης και effect: το `footer` καλείται
  // στην απόδοση και δεν επιτρέπεται να κουβαλά ανάγνωση ref.
  const [focusBack, setFocusBack] = useState(0);
  useEffect(() => { if (focusBack) btnRef.current?.focus(); }, [focusBack]);
  const closePanel = (refocus = true) => {
    setOpen(false);
    if (refocus) btnRef.current?.focus();
  };

  // Η εστίαση μπαίνει στο πάνελ μόλις ανοίξει — στο πεδίο αν υπάρχει, αλλιώς
  // στην ίδια τη λίστα. Χωρίς αυτό, το Tab συνεχίζει πίσω από το ανοιχτό πάνελ.
  useEffect(() => {
    if (!open) return;
    (searchable ? inputRef.current : listRef.current)?.focus();
  }, [open, searchable]);

  // Κλείσιμο με κλικ έξω. Το Escape το χειρίζεται ο ίδιος ο διάλογος παρακάτω,
  // ώστε να μη σβήνει ταυτόχρονα και άλλα ανοιχτά πράγματα της σελίδας.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const choose = (id: string) => {
    closePanel();
    if (id !== activeId) onSelect(id);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePanel(); return; }
    // Τα βελάκια ανήκουν στη λίστα· στα κουμπιά του μενού κατάστασης κινεί το Tab.
    const t = e.target as Node;
    if (!(listRef.current?.contains(t) || inputRef.current === t)) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!shown.length) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setCursor(c => (c + step + shown.length) % shown.length);
      return;
    }
    if (e.key === 'Home') { e.preventDefault(); setCursor(0); return; }
    if (e.key === 'End') { e.preventDefault(); setCursor(Math.max(0, shown.length - 1)); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      const pick = shown[Math.min(cursor, shown.length - 1)];
      if (pick) choose(pick.id);
    }
  };

  // Ο δρομέας δεν πρέπει να δείχνει έξω από τη φιλτραρισμένη λίστα.
  const at = shown.length ? Math.min(cursor, shown.length - 1) : -1;
  const activeOptionId = at >= 0 ? `${listId}-${shown[at].id}` : undefined;

  const panel: React.CSSProperties = {
    position: 'absolute', top: 'calc(100% + 8px)', left: 0, zIndex: 100,
    width: 320, maxWidth: 'calc(calc(100vw / var(--zoom, 1)) - 32px)',
    background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
    borderRadius: T.radius.popup, boxShadow: 'var(--shadow-lg)',
    // ΚΑΙ Η ΚΑΤΩ ΜΠΑΡΑ ΑΦΑΙΡΕΙΤΑΙ: στο τηλέφωνο σκέπαζε το «Διαγραφή ακινήτου» και
    // δεν πατιόταν. Χωρίς μπάρα η μεταβλητή δεν υπάρχει και αφαιρείται μηδέν.
    maxHeight: 'calc(100dvh / var(--zoom, 1) - 80px - var(--nav-h, 0px) - env(safe-area-inset-bottom, 0px))', overflowY: 'auto', overscrollBehavior: 'contain',
  };

  return (
    <div ref={rootRef} className="topbar-switch-root" style={{ position: 'relative' }}>
      {/* ΜΕ ΕΝΑ ΑΚΙΝΗΤΟ ΚΑΙ ΓΕΜΑΤΟ ΠΑΚΕΤΟ ΔΕΝ ΕΙΝΑΙ ΚΟΥΜΠΙ, ΕΙΝΑΙ ΤΙΤΛΟΣ.
          Ο συνδρομητής «Ιδιοκτήτης» έχει όριο ένα ακίνητο: δεν υπάρχει τίποτα
          να εναλλάξει και τίποτα να προσθέσει. Ενα βελάκι που ανοίγει μενού με
          μία γραμμή —τη γραμμή στην οποία ήδη βρίσκεσαι— είναι τελετουργία.
          Σε κάθε άλλη περίπτωση το βελάκι ΜΕΝΕΙ ορατό: η αφή δεν έχει
          «πέρασμα από πάνω», οπότε ένα σήμα που εμφανίζεται μόνο στο hover δεν
          εμφανίζεται ΠΟΤΕ σε κινητό — ακριβώς εκεί που δεν υπάρχει πλαϊνή
          μπάρα και η εναλλαγή γίνεται μόνο από εδώ. */}
      {items.length <= 1 && !canAdd && !footer ? (
        <span className="topbar-switch-name po-elide" style={{ display: 'block' }}>{active?.name || (E ? E.noPropertyYet : 'Κανένα ακίνητο ακόμη')}</span>
      ) : (
      <button ref={btnRef} type="button" className="topbar-switch"
        onClick={() => (open ? closePanel(false) : openPanel())}
        aria-haspopup="dialog" aria-expanded={open}
        title={E ? (items.length > 1 ? E.switcher.change : E.switcher.properties) : items.length > 1 ? 'Αλλαγή ακινήτου' : 'Ακίνητα'}>
        <span className="topbar-switch-face">
          <span className="topbar-switch-text">
            <span className="topbar-switch-namerow">
              <span className="topbar-switch-name po-elide">{active?.name || (E ? E.noPropertyYet : 'Κανένα ακίνητο ακόμη')}</span>
              {items.some(i => i.alert) && <span className="topbar-switch-dot" role="img" aria-label={alertLabel || 'Εκπρόθεσμα'} />}
            </span>
            {subtitle && <span className="topbar-switch-sub po-elide">{subtitle}</span>}
          </span>
          <svg className="topbar-switch-caret" width={14} height={14} viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>
      )}

      {open && (
        <div style={panel} onKeyDown={onKeyDown} role="dialog" aria-label={E ? E.switcher.properties : 'Ακίνητα'}>
          {searchable && (
            <div style={{ padding: 8, borderBottom: '1px solid var(--border-subtle)' }}>
              <input ref={inputRef} value={q} onChange={e => { setQ(e.target.value); setCursor(0); }}
                placeholder={E ? E.switcher.filter : 'Όνομα ή διεύθυνση'}
                aria-label={E ? E.switcher.filterLabel : 'Αναζήτηση ακινήτου'}
                aria-controls={listId} aria-activedescendant={activeOptionId}
                style={{
                  width: '100%', height: T.h.md, padding: '0 10px', borderRadius: T.radius.chip,
                  border: '1px solid var(--border-default)', background: 'var(--bg-base)',
                  color: 'var(--text-primary)', fontFamily: T.font.sans, fontSize: 'var(--fs-base)',
                }} />
            </div>
          )}

          <div ref={listRef} id={listId} role="listbox" aria-label={E ? E.switcher.properties : 'Ακίνητα'}
            tabIndex={searchable ? -1 : 0}
            aria-activedescendant={searchable ? undefined : activeOptionId}
            style={{ maxHeight: 'min(340px, calc(calc(100vh / var(--zoom, 1)) - 180px))', overflowY: 'auto', overscrollBehavior: 'contain', padding: 4, outline: 'none' }}>
            {shown.length === 0 ? (
              <p style={{ margin: 0, padding: '14px 12px', fontFamily: T.font.sans, fontSize: 'var(--fs-base)', color: 'var(--text-tertiary)' }}>
                {E ? E.switcher.noMatch : 'Κανένα ακίνητο δεν ταιριάζει.'}
              </p>
            ) : shown.map((it, k) => {
              const isActive = it.id === activeId;
              const isCursor = k === at;
              return (
                <div key={it.id} id={`${listId}-${it.id}`} role="option" aria-selected={isActive}
                  onClick={() => choose(it.id)} onMouseEnter={() => setCursor(k)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, minHeight: 44,
                    padding: '6px 10px', borderRadius: T.radius.chip, cursor: 'pointer',
                    background: isCursor ? 'var(--bg-hover)' : 'transparent',
                  }}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="po-elide" style={{
                      display: 'block', fontFamily: T.font.sans, fontSize: 14,
                      fontWeight: isActive ? 600 : 400, color: 'var(--text-primary)',
                    }}>{it.name}{it.alert && <span className="topbar-switch-dot inline" role="img" aria-label={alertLabel || 'Εκπρόθεσμα'} />}</span>
                    <span className="po-elide po-subline" style={{
                      display: 'block', fontFamily: T.font.sans, fontSize: 12, color: 'var(--text-tertiary)',
                    }}>{[it.status, it.address].filter(Boolean).join(' · ')}</span>
                  </span>
                  {isActive && (
                    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="var(--text-primary)" strokeWidth="2.4"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  )}
                </div>
              );
            })}
          </div>

          {canAdd && (
            <button className="po-hov-fill" type="button" onClick={() => { closePanel(false); onAdd(); }} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 44, padding: '0 14px', border: 'none', borderTop: '1px solid var(--border-subtle)', cursor: 'pointer', textAlign: 'left', fontFamily: T.font.sans, fontSize: 14, color: 'var(--accent)' }} >
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {E ? E.switcher.add : 'Προσθήκη ακινήτου'}
            </button>
          )}
          {footer && <div className="topbar-switch-footer">{footer(() => { setOpen(false); setFocusBack(n => n + 1); })}</div>}
        </div>
      )}
    </div>
  );
}
