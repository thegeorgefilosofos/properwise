'use client';

// ─────────────────────────────────────────────────────────────────────────────
// ActionMenu — the canonical dropdown for toolbar actions across the app.
//
// Ένα τυποποιημένο, καθαρό μενού: πλάκα-ενεργοποιητής με βέλος που περιστρέφεται,
// and a downward-opening card of icon + label + one-line description rows. Closes
// on outside-click or Esc, with a subtle fade/slide entrance. Uses the design
// tokens and Inter, so every toolbar reads as one system instead of a row of ten
// loose buttons. Reuse this anywhere several related actions crowd a header.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, MoreHorizontal } from 'lucide-react';
import { T, quietFocus } from '@/components/Theme';
import { cssRect, cssViewW, cssViewH } from '@/lib/core/cssZoom';
import { menuPlace, visibleBand } from '@/lib/ui/menuPlace';

export interface ActionMenuItem {
  key: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  busy?: boolean;
  busyLabel?: string;
  danger?: boolean;
}

// Το πλάτος του μενού είναι γνωστό ΠΡΙΝ αποδοθεί, ώστε η στοίχιση να μπορεί να
// υπολογιστεί στο πάτημα και όχι μετά. Το ΑΝΩΤΑΤΟ υπάρχει γιατί το πλάτος ήταν
// ελεύθερο προς τα πάνω: με `minWidth` 258 και `maxWidth` όσο η οθόνη, μια
// περιγραφή 163 χαρακτήρων τέντωνε το μενού σε 1093 εικονοστοιχεία στα 1440.
// Ενα μενού 1093 πλάτους δεν είναι μενού, είναι λωρίδα.
const MENU_WIDTH = 258;
const MENU_MAX = 340;
// Απόσταση από κάθε άκρη της οθόνης και από το κουμπί.
const EDGE = 8;
const GAP = 6;
// Το σήμα-κουμπί δεν έχει δική του όψη: την όψη τη φέρνει το σήμα που τυλίγει.
// ΚΑΙ ΟΥΤΕ ΔΙΚΟ ΤΟΥ ΥΨΟΣ: μπλοκ, όχι flex, ώστε το σήμα να μένει κείμενο στη
// γραμμή όπως πριν. Ως παιδί flex γινόταν κουτί 26px σε γραμμή 21px και κάθε
// κάρτα του Χαρτοφυλακίου ψήλωνε 5px (e2e:vertical, portfolio@375).
const BADGE_TRIGGER: React.CSSProperties = {
  display: 'inline-block', verticalAlign: 'top', padding: 0, margin: 0, borderWidth: 0, background: 'transparent',
  borderRadius: T.radius.badge, cursor: 'pointer', font: 'inherit', lineHeight: 'inherit',
};

export function ActionMenu({
  label,
  icon,
  items,
  align = 'right',
  title,
  iconOnly = false,
  glyph,
  heading,
  size = 'md',
  chip = false,
  badge,
  onOpenChange,
}: {
  label: string;
  icon?: React.ReactNode;
  items: ActionMenuItem[];
  align?: 'left' | 'right';
  title?: string;
  /**
   * Το «⋯» μιας γραμμής: στρογγυλό κουμπί με τρεις τελείες, χωρίς λέξη και
   * χωρίς βέλος. Το `label` γίνεται το όνομά του για τον αναγνώστη οθόνης.
   * Για τις δευτερεύουσες ενέργειες που δεν πρέπει να τραβούν το μάτι.
   */
  iconOnly?: boolean;
  /** Το σχήμα του στρογγυλού κουμπιού αντί για «⋯» (π.χ. αρχικά του λογαριασμού). */
  glyph?: React.ReactNode;
  /** Κείμενο στην κορυφή του μενού, χωρίς πάτημα (π.χ. ποιος είναι συνδεδεμένος). */
  heading?: React.ReactNode;
  /** `lg` όταν κάθεται δίπλα σε πεδίο ή επιλογέα (T.h.lg), για ίσα ύψη στη σειρά. */
  size?: 'md' | 'lg';
  /**
   * Το ήσυχο σήμα «N νέα» (NewsChip, «Πιο απλό, 3»): πιλούλα στο χρώμα του
   * τόνου, χωρίς περίγραμμα και χωρίς βέλος. Ανοίγει την ίδια λίστα.
   */
  chip?: boolean;
  /**
   * ΣΗΜΑ ΠΟΥ ΠΑΤΙΕΤΑΙ (αξιολόγηση περσόνων, εύρημα 16). Ενα σήμα κατάστασης με
   * εξήγηση πίσω του: η εξήγηση ζούσε σε `title`, που στο δάχτυλο δεν ανοίγει
   * ποτέ. Το ίδιο το σήμα γίνεται το κουμπί, χωρίς περίγραμμα και βέλος· η
   * εξήγηση μπαίνει στο `heading` και οι ενέργειες από κάτω της.
   */
  badge?: React.ReactNode;
  /** Ανοιγε ή έκλεισε η λίστα (το σήμα σημειώνει τα νέα ως ειδωμένα). */
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  // ΑΝΟΙΧΤΗΚΕ ΜΕ ΠΟΝΤΙΚΙ; Τότε το Escape που το κλείνει δεν ανάβει δαχτυλίδι
  // στο κουμπί: ο Chrome θεωρεί κάθε πλήκτρο «πλοήγηση με πληκτρολόγιο» και
  // άφηνε το «Καταχώρηση» με μπλε περίγραμμα ώσπου να γίνει κλικ αλλού.
  const byPointer = useRef(false);

  // ══════════════════════════════════════════════════════════════════════════
  // ΤΟ ΜΕΝΟΥ ΕΒΓΑΙΝΕ 111 ΕΙΚΟΝΟΣΤΟΙΧΕΙΑ ΕΞΩ ΑΠΟ ΤΗΝ ΟΘΟΝΗ
  //
  // ΜΕΤΡΗΜΕΝΟ, ΟΧΙ ΕΙΚΑΣΜΕΝΟ: στα 375 και στα 430 το αριστερό άκρο του έβγαινε
  // στο -111. Το μενού είναι 258 πλατύ και ήταν αγκυρωμένο ΔΕΞΙΑ του κουμπιού
  // («right: 0»), οπότε όταν το κουμπί κάθεται κοντά στην αριστερή άκρη, το
  // μενού απλώνεται προς τα έξω. Δεν δημιουργεί κύλιση, άρα δεν το έπιανε
  // κανένας έλεγχος υπερχείλισης: απλώς τέσσερις από τις έξι ενέργειες ήταν
  // αδιάβαστες και μισές από αυτές απάτητες.
  //
  // Η ΘΕΣΗ ΥΠΟΛΟΓΙΖΕΤΑΙ ΣΤΟ ΠΑΤΗΜΑ, δηλαδή σε χειριστή συμβάντος, όπου η
  // μέτρηση του DOM είναι θεμιτή και δεν κοστίζει δεύτερη απόδοση. Και είναι
  // `fixed`: έτσι το μενού δεν κόβεται ούτε από κάρτα με `overflow: hidden`.
  // ΑΓΚΥΡΩΝΕΤΑΙ ΑΠΟ ΤΗΝ ΑΚΡΗ ΠΟΥ ΞΕΡΟΥΜΕ, ΟΧΙ ΑΠΟ ΤΟ ΠΛΑΤΟΣ ΠΟΥ ΜΑΝΤΕΥΟΥΜΕ.
  // Πρώτη προσπάθεια ήταν «λογάριασε το πλάτος και βάλε left»: το πραγματικό
  // πλάτος βγήκε 291 αντί για 258 (το περιεχόμενο ζητά περισσότερα) και το μενού
  // ακούμπησε την ΔΕΞΙΑ άκρη χωρίς περιθώριο. Αγκυρωμένο στη δεξιά άκρη, το
  // περιθώριο είναι εγγυημένο· το `maxWidth` κρατά και την αριστερή μέσα.
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);

  // ══════════════════════════════════════════════════════════════════════════
  // Η ΑΓΚΥΡΑ ΕΙΧΕ ΓΙΝΕΙ ΚΕΛΙ
  //
  // Η προηγούμενη τοποθέτηση κρατούσε μία άκρη καρφωμένη στο κουμπί και άφηνε
  // το πλάτος να προκύψει από την απόσταση ως την απέναντι άκρη της οθόνης.
  // Ετσι το μενού δεν έβγαινε ποτέ έξω, αλλά ΜΕΤΡΗΜΕΝΟ ΣΤΟΝ ΠΑΓΚΟ πλήρωνε το
  // αντίτιμο και από τις δύο μεριές:
  //
  //   στα 390 · Επαφές          139 πλάτος, κάθε περιγραφή σε 3 γραμμές
  //   στα 390 · Απογραφή        183 πλάτος, μία γραμμή σε ΟΚΤΩ σειρές, 182 ψηλή
  //   στα 390 · Λογιστική       227 πλάτος, μενού 604 ψηλό σε οθόνη 844
  //   στα 1440 · Απογραφή      1093 πλάτος
  //
  // Δηλαδή στο κινητό το μενού στριμωχνόταν στον χώρο ΑΡΙΣΤΕΡΑ του κουμπιού και
  // αγνοούσε μισή οθόνη, ενώ στον υπολογιστή απλωνόταν όσο το άφηνε το κείμενο.
  //
  // ΤΩΡΑ ΤΟ ΠΛΑΤΟΣ ΕΙΝΑΙ ΑΠΟΦΑΣΗ ΚΑΙ Η ΘΕΣΗ ΑΚΟΛΟΥΘΕΙ. Διαλέγουμε ένα πλάτος
  // μέσα στη ζώνη 258 ως 340 (ή όσο επιτρέπει η οθόνη, αν είναι στενότερη),
  // στοιχίζουμε την επιθυμητή άκρη στο κουμπί και μετά ΣΠΡΩΧΝΟΥΜΕ όλο το κουτί
  // μέσα στα όρια. Το κουτί δεν παραμορφώνεται ποτέ: ή χωρά όπως θέλει ο
  // σχεδιασμός, ή μετακινείται. Μόνο σε οθόνη στενότερη από 356 μικραίνει.
  //
  // ΚΑΙ ΤΟ ΥΨΟΣ ΕΧΕΙ ΟΡΙΟ. Το μενού της Λογιστικής έβγαινε 40 εικονοστοιχεία
  // κάτω από την οθόνη, δηλαδή οι δύο τελευταίες ενέργειες ήταν απάτητες χωρίς
  // να υπάρχει καμία ένδειξη ότι υπάρχουν. Το ανώτατο ύψος είναι ο χώρος ως την
  // κάτω μπάρα και ό,τι περισσεύει κυλά μέσα στο μενού· αν δεν χωρά κάτω, ανοίγει
  // επάνω (lib/ui/menuPlace.ts).
  const itemCount = items.length;
  const place = useCallback(() => {
    const b = cssRect(btnRef.current);
    if (!b) return;
    const vw = cssViewW();
    const width = Math.min(MENU_MAX, Math.max(0, vw - 2 * EDGE));
    const wanted = align === 'left' ? b.left : b.right - width;
    const left = Math.min(Math.max(EDGE, wanted), vw - EDGE - width);
    // Μέσα σε παράθυρο οι μπάρες της εφαρμογής είναι από πίσω: δεν μετρούν.
    const bare = !!btnRef.current?.closest('[role="dialog"]');
    const bar = (sel: string) => (bare ? null : cssRect(document.querySelector(sel)));
    const band = visibleBand(cssViewH(), { top: bar('.app-topbar'), bottom: bar('.bottom-nav') });
    // Πριν αποδοθεί, το ύψος είναι εκτίμηση· στο επόμενο καρέ μετριέται.
    const height = menuRef.current ? menuRef.current.scrollHeight + 2 : itemCount * 56 + 14;
    const at = menuPlace({ button: b, height, ...band, gap: GAP, edge: EDGE });
    setPos({ top: at.top, left, width, maxHeight: at.maxHeight });
  }, [align, itemCount]);

  // Ο γονέας μαθαίνει κάθε αλλαγή, από όπου κι αν ήρθε (πάτημα, Escape, έξω).
  const openChange = useRef(onOpenChange);
  useEffect(() => { openChange.current = onOpenChange; });
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    openChange.current?.(open);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // rAF and cleanup run outside the effect body, so no synchronous setState here.
    const raf = requestAnimationFrame(() => { place(); setShown(true); });
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      if (byPointer.current && btnRef.current && document.activeElement === btnRef.current) quietFocus(btnRef.current);
    };
    // Ανοιχτό μενού σε συντεταγμένες οθόνης πρέπει να ακολουθεί ό,τι το μετακινεί.
    const onMove = () => place();
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
      setShown(false);
    };
  }, [open, place]);

  return (
    // `po-more`: το «⋯» κρατά το τετράγωνό του σε σειρά ενεργειών που μοιράζει
    // το πλάτος ίσα (globals.css, μπλοκ της αξιολόγησης σχεδίασης 3).
    // Το σήμα κάθεται σε σειρά σημάτων: χωρίς `inline-flex` το μπλοκ έπαιρνε το ύψος
    // της γραμμής κειμένου και κάθε κάρτα ψήλωνε 5px (e2e:vertical).
    <div ref={ref} className={chip ? 'po-news' : iconOnly ? 'po-more' : undefined} style={{ position: 'relative', display: badge ? 'inline-flex' : undefined }}>
      <button
        type="button"
        title={title}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={iconOnly || chip ? label : undefined}
        ref={btnRef}
        onPointerDown={() => { byPointer.current = true; }}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') byPointer.current = false; }}
        onClick={() => { place(); setOpen(o => !o); }}
        className={badge ? 'po-tap-inline' : chip ? 'po-news-chip' : 'po-hov-accent'}
        style={badge ? BADGE_TRIGGER : chip ? undefined : {
          // ΤΟ ΜΕΝΟΥ ΕΙΝΑΙ ΚΟΥΜΠΙ, ΟΧΙ ΚΟΥΜΠΑΚΙ. Με `T.h.sm` έβγαινε 32 ενώ το
          // `Btn` δίπλα του είναι 36: μετρημένο στις Επαφές, «Περισσότερα» και
          // «Σάρωση κάρτας» στην ίδια σειρά με τέσσερα εικονοστοιχεία διαφορά.
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: size === 'lg' ? T.h.lg : T.h.md,
          ...(iconOnly ? { width: size === 'lg' ? T.h.lg : T.h.md, padding: 0, borderRadius: T.radius.pill } : { padding: '0 13px', borderRadius: T.radius.btn }),
          // ΤΟ ΧΡΩΜΑ ΤΟΥ ΠΕΡΙΓΡΑΜΜΑΤΟΣ ΚΑΙ ΤΟΥ ΚΕΙΜΕΝΟΥ ΤΑ ΔΙΝΕΙ Η ΚΛΑΣΗ. Ηταν
          // γραμμένα εδώ ως τριαδικοί πάνω στο `open`· επειδή το ενσωματωμένο
          // στυλ νικά κάθε κανόνα κλάσης, η `po-hov-accent` ΔΕΝ ίσχυε ποτέ: ούτε
          // αιώρηση ούτε εστίαση πληκτρολογίου. Το `aria-expanded` που ήδη
          // υπάρχει λέει στο CSS πότε είναι ανοιχτό — μία πηγή, όχι δύο.
          borderWidth: 1, borderStyle: 'solid', background: 'var(--bg-surface)',
          fontSize: 'var(--fs-base)', fontWeight: 500, cursor: 'pointer',
          fontFamily: T.font.sans, transition: 'background-color 0.13s, border-color 0.13s, color 0.13s, box-shadow 0.13s, transform 0.13s, opacity 0.13s', whiteSpace: 'nowrap',
        }}
      >
        {/* Στο τηλέφωνο το σήμα γράφει μόνο τον αριθμό· η λέξη μένει στο όνομά του. */}
        {badge ? badge : chip ? <>{label.split(' ')[0]}<span className="po-news-word">{label.slice(label.indexOf(' '))}</span></> : iconOnly ? (glyph ?? <MoreHorizontal size={18} aria-hidden="true" />) : <>
          {icon}
          {label}
          <ChevronDown size={14} style={{ transition: `transform ${T.motion.css}`, transform: open ? 'rotate(180deg)' : 'none', opacity: 0.7 }} />
        </>}
      </button>

      {open && pos && (
        <div
          ref={menuRef}
          role="menu"
          style={{
            position: 'fixed', top: pos.top, left: pos.left,
            width: pos.width, minWidth: Math.min(MENU_WIDTH, pos.width),
            maxHeight: pos.maxHeight, overflowY: 'auto', overscrollBehavior: 'contain',
            background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius)',
            boxShadow: 'var(--elev-3)', padding: 6, zIndex: 200,
            opacity: shown ? 1 : 0, transform: shown ? 'translateY(0)' : 'translateY(-4px)',
            transition: `opacity ${T.motion.css}, transform ${T.motion.css}`,
          }}
        >
          {heading && (
            <div style={{ padding: '8px 10px 10px', margin: '0 0 6px', borderBottom: '1px solid var(--border-subtle)', fontFamily: T.font.sans, minWidth: 0, overflowWrap: 'anywhere' }}>
              {heading}
            </div>
          )}
          {items.map(it => {
            const inert = it.disabled || it.busy;
            // ΜΙΑ ΚΑΙ ΜΟΝΗ ΕΝΕΡΓΕΙΑ, ΧΩΡΙΣ ΕΙΚΟΝΙΔΙΟ ΚΑΙ ΠΕΡΙΓΡΑΦΗ, ΔΙΑΒΑΖΕΤΑΙ ΩΣ ΚΟΥΜΠΙ.
            // Στοιχισμένη αριστερά έμενε κολλημένη στη μία άκρη ενός φαρδιού
            // πλαισίου («Αφαίρεση από τη λίστα» στην πύλη λογιστή).
            const lone = items.length === 1 && !heading && !it.icon && !it.description;
            return (
              <button
                key={it.key}
                type="button"
                role="menuitem"
                disabled={inert}
                onClick={() => { if (inert) return; setOpen(false); it.onClick(); }}
                className="po-hov-row"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: lone ? 'center' : undefined, gap: 12, width: '100%', textAlign: lone ? 'center' : 'left', padding: '9px 10px',
                  // Το `background: transparent` το δίνει η `po-hov-row`· γραμμένο εδώ
                  // ακύρωνε το άναμμα της γραμμής σε αιώρηση και σε εστίαση.
                  borderRadius: T.radius.chip, border: 'none', cursor: inert ? 'default' : 'pointer',
                  opacity: it.disabled ? 0.5 : 1, fontFamily: T.font.sans, transition: 'background 0.12s',
                }}
              >
                {it.icon && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: T.radius.chip,
                    background: 'var(--bg-elevated)', color: it.danger ? 'var(--negative)' : 'var(--text-secondary)', flexShrink: 0,
                  }}>{it.icon}</span>
                )}
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: 'block', fontSize: 'var(--fs-base)', fontWeight: 600, color: it.danger ? 'var(--negative)' : 'var(--text-primary)', lineHeight: 1.3 }}>
                    {it.busy ? (it.busyLabel || 'Δημιουργία…') : it.label}
                  </span>
                  {it.description && (
                    <span className="po-subline" style={{ display: 'block', fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.35 }}>
                      {it.description}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
