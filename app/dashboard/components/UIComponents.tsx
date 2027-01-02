'use client';

import { useState, useRef, useEffect, useLayoutEffect, useId, useCallback, useContext, ReactNode, Fragment, type KeyboardEvent } from 'react';
import { LocaleOverrideContext } from '@/lib/i18n/useLocale';

// ΣΤΗΝ ΑΓΓΛΙΚΗ ΕΦΑΡΜΟΓΗ ΟΙ ΠΡΟΕΠΙΛΟΓΕΣ ΤΩΝ ΚΟΙΝΩΝ ΠΕΔΙΩΝ ΕΙΝΑΙ ΑΓΓΛΙΚΕΣ. Μόνο ο
// πάροχος της εφαρμογής (lib/i18n/appEn.tsx) λέει «en»· χωρίς αυτόν όλα μένουν
// ελληνικά, ίδια ως το byte.
const useAppIsEn = () => useContext(LocaleOverrideContext) === 'en';
import { createPortal } from 'react-dom';
import { Btn, IconBtn, Segmented } from '@/components/ThemeCore';
import { T, localDay } from '@/components/tokens';
import { Z } from '@/components/tokens';
import { acceptNumeric, forDisplay, type NumKind, selectOnFocus } from '@/lib/core/numInput';
import { athensToday, isoYear, isoMonth } from '@/lib/core/time';
import { MONTHS_SHORT, DAY_NAMES_MIN } from '@/lib/core/months';
import { fn } from '@/lib/core/format';
import { hy } from '@/components/Hyphen';
import { GlueTail } from '@/components/TextGlue';
import { useMicField, type MicField } from '@/components/dictation/MicButton';
import { cssRect, cssViewW, cssViewH } from '@/lib/core/cssZoom';

// ── ΕΝΙΑΙΟ σύστημα πεδίων (ένα μέγεθος/σχήμα/focus παντού) ───────────────────
// Γωνία 10, 1px border + accent focus-ring (χωρίς μετατόπιση layout — δεν
// αλλάζει πάχος border/padding στο focus).
//
// Το ύψος ΔΕΝ είναι πια αριθμός: είναι το `T.h.lg` της κοινής κλίμακας, δηλαδή
// 40 στο ποντίκι και 44 στο δάχτυλο. Ήταν σταθερό 40, δηλαδή κάθε πεδίο φόρμας
// της εφαρμογής έπεφτε κάτω από το ελάχιστο μέγεθος αφής. Δεύτερη σταθερά με
// δεύτερη τιμή θα ήταν δεύτερη κλίμακα.
export const FIELD_HEIGHT = T.h.lg;
// Ακτίνα πεδίων: ίδια με τα κουμπιά και το inner token (T.radius.inner = 10),
// ώστε πεδία και κουμπιά να έχουν την ίδια γεωμετρία παντού.
export const FIELD_RADIUS = T.radius.inner;
export const fieldBorderColor = (active: boolean) => (active ? 'var(--accent)' : 'var(--border-control)');
export const fieldRing = (active: boolean) => (active ? '0 0 0 3px var(--accent-dim)' : 'none');

/**
 * ΤΟ ΚΟΥΜΠΙ ΠΟΥ ΣΤΕΚΕΤΑΙ ΔΙΠΛΑ ΣΕ ΠΕΔΙΑ, ΟΧΙ ΚΑΤΩ ΑΠΟ ΑΥΤΑ.
 *
 * Οι σειρές «τρία πεδία και μια προσθήκη» είχαν το κουμπί κρεμασμένο σε δική
 * του γραμμή, δεξιά. Δύο γραμμές για ένα βήμα και η ενέργεια μακριά από τα
 * πεδία που την τροφοδοτούν. Μέσα στη σειρά, το κουμπί πρέπει να έχει ΑΚΡΙΒΩΣ
 * τη γεωμετρία του πεδίου δίπλα του — ίδιο ύψος, ίδια ακτίνα — αλλιώς η ευθεία
 * σπάει οπτικά ακόμη κι όταν το πλέγμα είναι σωστό.
 *
 * ΚΑΙ ΔΕΝ ΦΑΙΝΕΤΑΙ ΠΑΤΗΣΙΜΟ ΟΤΑΝ ΔΕΝ ΕΙΝΑΙ. Ήταν πάντα στο χρώμα της ενέργειας
 * και, με άδεια πεδία, το πάτημα δεν έκανε τίποτε: ο χρήστης δεν μάθαινε ποτέ
 * ότι κάτι έλειπε. Η ανενεργή μορφή το λέει πριν το πατήσει.
 */
/**
 * ΔΙΑΚΟΠΤΗΣ ΠΟΥ ΣΤΕΚΕΤΑΙ ΣΕ ΣΕΙΡΑ ΠΕΔΙΩΝ.
 *
 * Ο σκέτος `Toggle` δεν έχει ετικέτα από πάνω, οπότε μέσα σε μια σειρά πεδίων
 * καθόταν ψηλότερα από τα διπλανά του και έσπαγε τη γραμμή βάσης. Εδώ παίρνει
 * την ίδια γεωμετρία με ένα πεδίο: ετικέτα από πάνω, κουτί ύψους πεδίου.
 */
export function ToggleField({ label, labelInfo, on, onChange }: { label: string; labelInfo?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div>
      {/* ΚΑΙ Η ΕΞΗΓΗΣΗ ΜΠΑΙΝΕΙ ΕΔΩ, ΟΠΩΣ ΣΕ ΚΑΘΕ ΑΛΛΟ ΠΕΔΙΟ. Χωρίς `labelInfo`,
          όποιος διακόπτης χρειαζόταν εξήγηση δεν μπορούσε να τη δώσει μέσα από
          αυτό το component: η φόρμα ενοικιαστή έστηνε τέσσερις φορές τον
          διακόπτη με το χέρι, με ΚΕΦΑΛΑΙΑ ετικέτα, δίπλα σε πεδία με πεζή. */}
      <label style={fieldLabelStyle}><span>{labelWithInfo(label, labelInfo)}</span></label>
      {/* ΧΩΡΙΣ ΚΟΥΤΙ. Το πλαίσιο ενός πεδίου σημαίνει «εδώ γράφεις»· γύρω από
          διακόπτη είναι άδειο περίγραμμα που περικλείει ένα αντικείμενο μισού
          πλάτους και το κάνει να μοιάζει με πεδίο που δεν γέμισε κανείς. Μένει
          μόνο το ΥΨΟΣ, ώστε ο διακόπτης να κάθεται στην ίδια γραμμή βάσης με τα
          κουτιά δίπλα του. */}
      {/* ══ ΤΟ ΕΛΑΤΗΡΙΟ ΗΤΑΝ ΤΟ ΒΑΡΥΤΕΡΟ ΠΡΑΓΜΑ ΤΗΣ ΣΕΙΡΑΣ ══════════════════
          Μετρημένο στη φόρμα ενοικιαστή: τα πεδία δίπλα του είναι κουτιά 40
          εικονοστοιχείων με γραμμή ενός· ο διακόπτης ήταν γεμάτο ελατήριο 52×32.
          Σε μια σειρά «Μηνιαίο μίσθωμα · Ημέρα πληρωμής · Εισπράττεται μέσω
          τραπέζης» το μάτι πήγαινε στο τρίτο, που είναι και το λιγότερο
          σημαντικό. Το μικρό μέγεθος (36×20) ζυγίζει σωστά δίπλα σε πεδίο.

          Ο ΣΤΟΧΟΣ ΑΦΗΣ ΔΕΝ ΜΙΚΡΑΙΝΕΙ: το `Toggle` ζωγραφίζει το ελατήριο μέσα σε
          κουμπί 44×44 με αρνητικό περιθώριο, οπότε αλλάζει η όψη, όχι η περιοχή
          που δέχεται το δάχτυλο. */}
      <div style={{ height: FIELD_HEIGHT, display: 'flex', alignItems: 'center', boxSizing: 'border-box' }}>
        <Toggle on={on} onChange={onChange} ariaLabel={label}/>
      </div>
    </div>
  );
}

// ΤΟ `addBtn` ΕΦΥΓΕ. Ηταν το «κύριο κουμπί σε κελί φόρμας» γραμμένο δεύτερη
// φορά: ύψος πεδίου, πλήρες πλάτος, φόντο `--accent`, 700 — δηλαδή ό,τι δίνει
// το `<Btn variant="primary" field>`, με τη διαφορά ότι εδώ η αιώρηση δεν
// υπήρχε καθόλου. Ολες οι χρήσεις του πέρασαν στο πρωτογενές· ένα εξαγόμενο
// αντικείμενο στυλ που δεν το καλεί κανείς διαβάζεται ως κανόνας της
// εφαρμογής χωρίς να είναι.

const mdInputBase: React.CSSProperties = {
  width: '100%',
  background: 'var(--bg-surface)',
  border: '1px solid var(--border-control)',
  borderRadius: FIELD_RADIUS,
  padding: '10px 16px',
  color: 'var(--text-primary)',
  fontSize: 14,
  fontFamily: T.font.sans,
  letterSpacing: 0,
  // ΤΟ ΔΑΧΤΥΛΙΔΙ ΕΣΤΙΑΣΗΣ ΜΕΝΕΙ. Ηταν `outline: 'none'` — inline, άρα νικούσε
  // τον κανόνα :focus-visible του globals.css σε ΚΑΘΕ πεδίο που χτίζεται πάνω
  // σε αυτή τη βάση. Οσα components ζωγραφίζουν και δικό τους σημάδι εστίασης
  // (CustomSelect) κρατούν και τα δύο: το δικό τους δηλώνει κατάσταση, το
  // δαχτυλίδι δηλώνει «εδώ είναι ο δείκτης του πληκτρολογίου» και μόνο το
  // δεύτερο είναι εγγύηση προσβασιμότητας.
  boxSizing: 'border-box' as const,
  height: FIELD_HEIGHT,
  transition: 'border-color 0.15s, box-shadow 0.15s',
};

// ═══ Η ΕΤΙΚΕΤΑ ΠΟΥ ΤΣΑΚΙΖΕΙ ΚΑΤΕΒΑΖΕΙ ΜΟΝΟ ΤΟ ΔΙΚΟ ΤΗΣ ΠΕΔΙΟ ══════════════
// Σε σειρά με πέντε πεδία, μία ετικέτα δύο λέξεων τσακίζει σε δεύτερη γραμμή
// και το πλαίσιό της κατεβαίνει δεκαοκτώ εικονοστοιχεία χαμηλότερα από τα
// υπόλοιπα τέσσερα. Η σειρά παύει να είναι σειρά και το μάτι το βλέπει αμέσως
// χωρίς να ξέρει γιατί.
//
// Η λύση δεν είναι να κονταίνουν όλες οι ετικέτες: είναι να κρατούν την ίδια
// ΘΕΣΗ βάσης. Δύο γραμμές ύψους, στοιχισμένες στο κάτω μέρος, ώστε είτε μία
// είτε δύο λέξεις, το πεδίο ξεκινά πάντα από το ίδιο σημείο.
/**
 * Η ετικέτα ΠΕΔΙΟΥ, εξαγόμενη.
 *
 * Οθόνες που χτίζουν δικό τους «σαν πεδίο» κελί (ένα υπολογισμένο ποσό, έναν
 * διακόπτη) έγραφαν την ετικέτα με το `TT.label` — που είναι ετικέτα ΕΝΟΤΗΤΑΣ:
 * δέκα εικονοστοιχεία, βάρος επτακόσια, ΚΕΦΑΛΑΙΑ. Δίπλα σε «Τύπος ακινήτου»
 * γραμμένο κανονικά, το «ΤΙΜΗ ΑΝΑ Τ.Μ.» διαβαζόταν ως άλλο είδος πράγματος.
 * Ίδια ετικέτα, ίδια γραμμή βάσης, μία δήλωση.
 */
// ═══ ΚΑΙ ΤΟ ΚΥΚΛΑΚΙ ΑΚΟΛΟΥΘΕΙ ΤΗΝ ΤΕΛΕΥΤΑΙΑ ΛΕΞΗ, ΟΧΙ ΤΟ ΔΕΞΙ ΑΚΡΟ ═══════════
// Η ετικέτα είναι flex και τα δύο περιεχόμενά της — το κείμενο και το ⓘ — ήταν
// ΑΔΕΛΦΙΑ στοιχεία της. Το κείμενο παίρνει όσο πλάτος του δώσει η στήλη· όταν
// τσακίζει σε δεύτερη γραμμή, το κουτί του ΠΑΡΑΜΕΝΕΙ όλο το πλάτος, οπότε το ⓘ
// κάθεται στο δεξί άκρο της στήλης, δεκάδες εικονοστοιχεία μακριά από τη λέξη
// που εξηγεί. Μετρημένο στο «Ημερομηνία καταβολής εγγύησης»: το κείμενο έκλεινε
// στα 610 και το κυκλάκι του καθόταν στα 697.
//
// Το κείμενο και το ⓘ μπαίνουν σε ΕΝΑ `span`. Ο flex βλέπει ένα στοιχείο, μέσα
// του η ροή είναι κανονική ενσωματωμένη ροή· το ⓘ πάει εκεί που ανήκει:
// αμέσως μετά την τελευταία λέξη, σε όποια γραμμή κι αν πέσει αυτή. Η στοίχιση
// στο κάτω μέρος δεν αλλάζει: το `span` είναι που στοιχίζεται, με ό,τι έχει μέσα.
// ══ ΤΟ minHeight ΗΤΑΝ 32, ΔΗΛΑΔΗ ΔΥΟ ΓΡΑΜΜΕΣ, ΓΙΑ ΕΤΙΚΕΤΕΣ ΜΙΑΣ ═══════════
// Κάθε ετικέτα κρατούσε χώρο για δεύτερη γραμμή που σχεδόν ποτέ δεν έρχεται:
// δεκαέξι εικονοστοιχεία νεκρού χώρου πάνω από ΚΑΘΕ πεδίο. Στη φόρμα ενοικιαστή,
// με οκτώ ορατά πεδία, εκατόν είκοσι οκτώ· σε ολόκληρη τη φόρμα, με είκοσι
// πεδία, πάνω από τριακόσια. Ο λόγος ύπαρξής του ήταν η στοίχιση: αν η μία
// ετικέτα μιας σειράς τυλιγόταν, το πεδίο της έπεφτε χαμηλότερα από τα διπλανά.
//
// Η ΣΤΟΙΧΙΣΗ ΛΥΝΕΤΑΙ ΣΤΟ ΠΛΕΓΜΑ, ΟΧΙ ΜΕ ΓΕΜΙΣΜΑ. Η `.form-row` στοιχίζει πλέον
// τα κελιά της στο ΚΑΤΩ άκρο και όλα τα χειριστήρια έχουν το ίδιο ύψος (40),
// οπότε τα κουτιά πέφτουν πάντα στην ίδια γραμμή όσες γραμμές κι αν πιάσει η
// ετικέτα από πάνω τους. Το γέμισμα δεν χρειάζεται πια για να το πετύχει.
export const fieldLabelStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-end',
  minHeight: 20,
  lineHeight: 1.3,
  fontFamily: T.font.sans,
  fontSize: 12,
  fontWeight: 500,
  letterSpacing: '0.5px',
  color: 'var(--text-secondary)',
  marginBottom: 6,
};

/**
 * ΤΟ ΥΨΟΣ ΠΟΥ ΠΙΑΝΕΙ Η ΕΤΙΚΕΤΑ, ΓΙΑ ΟΠΟΙΟΝ ΔΕΝ ΕΧΕΙ ΕΤΙΚΕΤΑ.
 *
 * Οποιο κελί μιας φόρμας δεν είναι πεδίο — ένα κουμπί αποθήκευσης στο τελευταίο
 * κελί της σειράς — πρέπει να ξεκινά εκεί που ξεκινούν τα πεδία δίπλα του και
 * όχι εκεί που ξεκινούν οι ετικέτες τους. Ο αριθμός βγαίνει από την ίδια την
 * ετικέτα, ώστε να μη γίνουν ποτέ δύο.
 */
export const FIELD_LABEL_ROW = (fieldLabelStyle.minHeight as number) + (fieldLabelStyle.marginBottom as number);

// ── InfoDot: διακριτικό εικονίδιο «i» με tooltip στο πέρασμα του κέρσορα/δαχτύλου.
// Κρύβει επεξηγήσεις/σημειώσεις πίσω από σύμβολο, ώστε τα πεδία να μένουν καθαρά
// και μαζεμένα (όχι «σούπερ μάρκετ» με μόνιμα κατεβατά). Portal → δεν κόβεται.
// ═══ ΕΝΑ ⓘ ΣΕ ΟΛΗ ΤΗΝ ΕΦΑΡΜΟΓΗ ════════════════════════════════════════════
// Το ίδιο σημάδι ζωγραφιζόταν σε δύο αρχεία με δύο σχέδια: εδώ κουκκίδα 15 με
// περίγραμμα `--border-default` και «i» 9 μέσα, στο InfoHint κύκλος 14 με
// μολύβι `currentColor` και άλλο popover (`--bg-elevated`, `--border-default`).
// Δύο επεξηγήσεις στην ίδια οθόνη διαβάζονταν σαν δύο διαφορετικά πράγματα.
// Το πρότυπο είναι αυτό εδώ· το σχήμα και το κουτί της επεξήγησης εξάγονται
// ώστε κάθε ⓘ να τα ΧΡΗΣΙΜΟΠΟΙΕΙ και όχι να τα αντιγράφει.
export const INFO_GLYPH = 15;
export function InfoGlyph() {
  return (
    <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: INFO_GLYPH, height: INFO_GLYPH, borderRadius: T.radius.pill, border: '1px solid var(--border-default)', color: 'var(--text-tertiary)', flexShrink: 0, boxSizing: 'border-box' }}>
      <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6.5 3.6h.01M6.5 6.1v3.6" /></svg>
    </span>
  );
}
/** Το κουτί της επεξήγησης: φόντο, περίγραμμα, ακτίνα, εσωτερικό και σκιά. */
export const INFO_TOOLTIP_STYLE: React.CSSProperties = {
  background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner,
  padding: '12px 14px', boxShadow: 'var(--elev-3)', fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)',
  fontFamily: T.font.sans, lineHeight: 1.6,
};

/**
 * `label`: το όνομα του όρου που εξηγείται. Χωρίς αυτό ο αναγνώστης οθόνης
 * άκουγε «Επεξήγηση, κουμπί» σε κάθε κουκκίδα της οθόνης, χωρίς να ξέρει ΤΙ
 * εξηγείται· με αυτό ακούει «Τι σημαίνει: Αντικειμενική αξία».
 */
export function InfoDot({ text, label }: { text: string; label?: string }) {
  const en = useAppIsEn();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; up: boolean }>({ top: 0, left: 0, up: false });
  const show = () => {
    const r = cssRect(ref.current);
    if (!r || typeof window === 'undefined') return;
    // Το πλάτος του κουτιού είναι 280 και η δεξιά άκρη μετριέται χωρίς τη
    // γραμμή κύλισης: το `innerWidth` τη μετρά μέσα, οπότε η σημείωση έμπαινε
    // κάτω από αυτή και κοβόταν στην άκρη της οθόνης.
    const vw = document.documentElement.clientWidth;
    const W = Math.min(280, vw - 16);
    const left = Math.min(Math.max(8, r.left - 2), vw - W - 8);
    const up = r.bottom + 120 > cssViewH();
    setPos({ top: up ? r.top - 8 : r.bottom + 8, left, up });
    setOpen(true);
  };
  const hide = () => setOpen(false);
  return (
    <>
      {/* Ορατή κουκκίδα 15px, αλλά περιοχή αφής ~32px (αρνητικά margins ώστε να μη μεγαλώνει η σειρά). */}
      {/* ═══ ΣΤΟ ΔΑΧΤΥΛΟ ΑΝΟΙΓΕ ΚΑΙ ΕΚΛΕΙΝΕ ΣΤΟ ΙΔΙΟ ΠΑΤΗΜΑ ═══════════════════
          Σε αφή ο περιηγητής στέλνει pointerdown, mouseenter, focus και ΜΕΤΑ
          click. Το mouseenter και το focus καλούσαν `show()` και το click
          έβρισκε το κουτί ανοιχτό και το έκλεινε: στο κινητό η επεξήγηση δεν
          φαινόταν ποτέ. Το ίδιο είχε μετρηθεί και διορθωθεί στο InfoHint· εδώ
          η ίδια λύση: αιώρηση μόνο για ποντίκι, εστίαση μόνο από πληκτρολόγιο
          (`:focus-visible`), το πάτημα ανοίγει και κλείνει για όλους. */}
      <button ref={ref} type="button" aria-label={en ? (label ? `What this means: ${label}` : 'Explanation') : label ? `Τι σημαίνει: ${label}` : 'Επεξήγηση'}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') show() }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') hide() }}
        onFocus={(e) => { if (e.target.matches(':focus-visible')) show() }} onBlur={hide}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (open) { hide() } else { show() } }}
        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', verticalAlign: 'middle', marginLeft: 0, marginTop: -8, marginBottom: -8, padding: 0, width: T.h.sm, height: T.h.sm, borderRadius: T.radius.pill, border: 'none', background: 'transparent', color: 'var(--text-tertiary)', cursor: 'help', flexShrink: 0 }}>
        <InfoGlyph />
      </button>
      {open && typeof document !== 'undefined' && createPortal(
        /* Ιδιο μέτρο και ίδια στοίχιση με το ⓘ του InfoHint: δύο επεξηγήσεις
           δίπλα δίπλα δεν επιτρέπεται να διαβάζονται αλλιώς επειδή τις γράφουν
           δύο αρχεία. Πλάτος 280, πλήρης στοίχιση, συλλαβισμός στην απόδοση. */
        <div role="tooltip" style={{ position: 'fixed', top: pos.top, left: pos.left, transform: pos.up ? 'translateY(-100%)' : 'none', width: 280, maxWidth: 'calc(calc(100vw / var(--zoom, 1)) - 16px)', ...INFO_TOOLTIP_STYLE, zIndex: Z.tooltip, pointerEvents: 'none' }}>
          <p className="po-just" style={{ margin: 0, fontSize: 'inherit', color: 'inherit', fontFamily: 'inherit', lineHeight: 'inherit' }}>{hy(text)}</p>
        </div>,
        document.body,
      )}
    </>
  );
}

/**
 * ΠΛΑΚΙΔΙΟ «ΕΤΙΚΕΤΑ ΚΑΙ ΕΠΕΞΗΓΗΣΗ» — ΜΙΑ ΦΟΡΑ, ΓΙΑ ΤΡΕΙΣ ΟΘΟΝΕΣ.
 *
 * Το ίδιο ακριβώς στοιχείο ήταν γραμμένο τρεις φορές και τις τρεις αλλιώς: τα
 * κριτήρια έγκρισης, οι επισημάνσεις της προσφοράς και τα δικαιώματα απέναντι
 * σε servicer. Τρία padding, τρία μεγέθη γράμματος, τρεις στοιχίσεις — και,
 * κυρίως, ΑΛΛΗ ΣΥΜΠΕΡΙΦΟΡΑ ΣΤΟ ΜΑΚΡΥ ΚΕΙΜΕΝΟ: το ένα τύλιγε, το άλλο έκοβε με
 * αποσιωπητικά. Δηλαδή στην ίδια οθόνη, η ίδια πληροφορία άλλοτε φαινόταν
 * ολόκληρη και άλλοτε γινόταν «Ακριβότερο από την αγο…».
 *
 * ΤΟ ΚΕΙΜΕΝΟ ΔΕΝ ΚΟΒΕΤΑΙ ΠΟΤΕ. Μια ετικέτα που δεν χωρά δεν γίνεται μισή,
 * γίνεται δύο γραμμές· έτσι το πλήθος στηλών είναι απόφαση διάταξης και όχι
 * απόφαση για το τι θα διαβάσει ο χρήστης.
 */
export function InfoChip({ label, detail, icon, tone = 'default' }: {
  label: string; detail?: string; icon?: ReactNode;
  /**
   * ΤΟ ΚΟΚΚΙΝΟ ΕΙΝΑΙ ΓΙΑ ΤΟ ΛΑΘΟΣ, ΟΧΙ ΓΙΑ ΤΗ ΓΝΩΜΗ. Η σάρωση ΣΕΠΠΕ έβαφε
   * κόκκινο το «Ακριβότερο της αγοράς»: μια σύγκριση με τον δείκτη αγοράς, όχι
   * σφάλμα του χρήστη ούτε κίνδυνος. Δίπλα σε τρία ουδέτερα σήματα, το κόκκινο
   * διάβαζε «κάτι χάλασε». Ο τόνος «warning» λέει «πρόσεξέ το» χωρίς να
   * τρομάζει και το «negative» μένει για ό,τι είναι πράγματι αρνητικό.
   */
  tone?: 'default' | 'negative' | 'warning';
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
      background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
      borderRadius: T.radius.inner, height: '100%',
    }}>
      {icon && <span style={{ flexShrink: 0, display: 'inline-flex' }} aria-hidden="true">{icon}</span>}
      <span style={{
        flex: 1, minWidth: 0, fontSize: 'var(--fs-base)', fontWeight: 600, fontFamily: T.font.sans,
        color: tone === 'negative' ? 'var(--negative)' : tone === 'warning' ? 'var(--warning)' : 'var(--text-primary)', lineHeight: 1.4,
      }}>{label}</span>
      {detail && <InfoDot text={detail} label={label} />}
    </div>
  );
}

// ── ΤΟ labelInfo ΠΟΥ ΕΓΙΝΕ ΠΑΡΑΓΡΑΦΟΣ ΜΕΣΑ ΣΤΗΝ ΕΤΙΚΕΤΑ ────────────────────
// Ο τύπος είναι ReactNode, οπότε μια συμβολοσειρά περνά τον μεταγλωττιστή και
// ΤΥΠΩΝΕΤΑΙ κολλητά στην ετικέτα. Το αποτέλεσμα στην οθόνη ήταν
// «Πλήρωσε ο επισκέπτηςΤο ΣΥΝΟΛΟ που πλήρωσε ο επισκέπτης, πριν αφαιρεθεί
// προμήθεια…» — τρεις παράγραφοι στη θέση τριών ετικετών, χωρίς κενό, χωρίς
// τελεία, με τη φόρμα να τριπλασιάζεται σε ύψος.
//
// Η διόρθωση δεν είναι να θυμάται ο καλών να τυλίγει: είναι να μη ΜΠΟΡΕΙ να
// ξεχάσει. Κείμενο σημαίνει επεξήγηση και η επεξήγηση ζει πίσω από την κουκκίδα.
const infoNode = (info: ReactNode, label?: string): ReactNode =>
  typeof info === 'string' ? <LabelDot text={info} label={label} /> : info;

// ── Η ΚΟΥΚΚΙΔΑ ΤΗΣ ΕΤΙΚΕΤΑΣ ΔΕΝ ΨΗΛΩΝΕΙ ΤΗ ΓΡΑΜΜΗ ───────────────────────────
// Το κουμπί της κουκκίδας είναι 32 (44 στην αφή) με περιθώρια −8, δηλαδή
// κουτί 16 ή 28 μέσα σε γραμμή 15,6. Η ετικέτα με κουκκίδα ψήλωνε και το
// κείμενό της καθόταν 1,1 εικονοστοιχείο χαμηλότερα από τη διπλανή στο
// ποντίκι, πολύ περισσότερο στην αφή. Μέσα σε θήκη μηδενικού ύψους, στη μέση
// της γραμμής, το κουμπί κρατά ολόκληρο τον στόχο του αλλά η γραμμή μένει όση
// είναι το κείμενο.
const DOT_SLOT: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', height: 0, verticalAlign: 'middle' };
/** Η κουκκίδα επεξήγησης μέσα σε ετικέτα πεδίου. */
export function LabelDot({ text, label }: { text: string; label?: string }) {
  return <span style={DOT_SLOT}><InfoDot text={text} label={label} /></span>;
}

// ── ΚΑΙ ΔΕΝ ΜΕΝΕΙ ΜΟΝΗ ΤΗΣ ΣΤΗ ΓΡΑΜΜΗ ──────────────────────────────────────
// Στα 390 το «ⓘ» της «Αντικειμενικής αξίας» έπεφτε σε δική του γραμμή και η
// ετικέτα έπιανε 44 εικονοστοιχεία αντί για 20. Η ένδειξη (κουκκίδα, «λείπει»)
// κολλά στην τελευταία λέξη. Ανεπαίσθητο κουτί, όχι flex: το κενό πριν από το
// «λείπει» είναι χαρακτήρας και ένα flex θα το έσβηνε.
function labelWithInfo(label: string | undefined, info: ReactNode): ReactNode {
  const node = infoNode(info, label);
  if (!label || node == null || node === false) return <>{label}{node}</>;
  return <GlueTail text={label}>{node}</GlueTail>;
}

// ─── Number Input ─────────────────────────────────────────────────────────────
interface NumberInputProps {
  label?: string;
  /**
   * Το όνομα του πεδίου όταν η ετικέτα δεν μπαίνει μέσα στο component — επειδή
   * τη γράφει ο γονιός (πλέγμα με δύο πεδία, ετικέτα δίπλα και όχι από πάνω).
   * Χωρίς αυτό ο αναγνώστης οθόνης λέει σκέτο «πλαίσιο κειμένου»: το πεδίο
   * υπάρχει, αλλά δεν λέγεται τίποτα.
   */
  ariaLabel?: string;
  /**
   * Όταν την ετικέτα τη γράφει ο γονιός σε δικό του <label>, δίνει εδώ το ίδιο
   * `id` και εκεί `htmlFor`. Τότε η ετικέτα δεν είναι απλώς διπλανό κείμενο:
   * κάνει και εστίαση με το κλικ, όπως σε κάθε άλλο πεδίο της εφαρμογής.
   */
  id?: string;
  labelInfo?: ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  suffix?: string;
  prefix?: string;
  min?: number;
  max?: number;
  /**
   * ΤΟ ΚΕΝΟ ΣΗΜΑΙΝΕΙ «ΔΕΝ ΞΕΡΩ», ΟΧΙ ΜΗΔΕΝ. Χωρίς αυτό, ένα πεδίο που ο χρήστης
   * άδειασε γίνεται `min` (συνήθως «0») στο blur. Σε πεδία όπου το άγνωστο
   * είναι νόμιμη απάντηση (ΕΝΦΙΑ, ασφάλιστρο στο Σχέδιο) το «0» θα ήταν λάθος
   * απάντηση: με `optional` το άδειασμα στέλνει `''`.
   */
  optional?: boolean;
  // ΤΟ `step` ΕΦΥΓΕ. Το πεδίο είναι `type="text"` με `inputMode="decimal"` —
  // επιλογή συνειδητή, γιατί ο Έλληνας γράφει «12,5» και ο αριθμητικός τύπος
  // απορρίπτει το κόμμα. Σε πεδίο κειμένου το `step` δεν κάνει ΤΙΠΟΤΑ: ήταν
  // δηλωμένο σε 75 κλήσεις («step={0,5}», «step={10}») που όλες πίστευαν ότι
  // ορίζουν βήμα. Ιδιότητα που δεν ισχύει είναι χειρότερη από ιδιότητα που
  // λείπει: η δεύτερη ρωτιέται, η πρώτη θεωρείται δεδομένη.
  disabled?: boolean;
  className?: string;
}

/**
 * ΤΟ ΚΕΝΟ ΠΕΔΙΟ ΕΛΕΓΕ «ΜΗΔΕΝ» ΚΑΙ ΤΟ ΕΛΕΓΕ 108 ΦΟΡΕΣ.
 *
 * Η προεπιλογή του placeholder ήταν `'0'`. Από τις 127 χρήσεις του component,
 * μόνο 19 περνούν δικό τους — άρα σε 108 πεδία ο χρήστης έβλεπε έναν αριθμό που
 * δεν είχε γράψει ποτέ. Ένα κενό πεδίο ΕΝΦΙΑ που γράφει «0» δεν διαβάζεται
 * «συμπλήρωσε»· διαβάζεται «ο ΕΝΦΙΑ σου είναι μηδέν».
 *
 * Είναι το ίδιο σφάλμα που είχε ήδη βρεθεί δύο φορές μεμονωμένα — στο δωδεκάμηνο
 * ιστορικό κατανάλωσης, όπου δώδεκα κουτιά διάβαζαν «μηδέν κιλοβατώρες κάθε
 * μήνα» και στα τέσσερα πεδία κόστους της Αξιοποίησης. Και τις δύο φορές
 * διορθώθηκε τοπικά, ενώ η αιτία ζούσε εδώ. Τώρα διορθώνεται στη ρίζα: το
 * άγνωστο δεν γράφεται μηδέν, πουθενά.
 *
 * Όποιο πεδίο χρειάζεται πραγματικά υπόδειξη μορφής («3.5», «€ ανά μήνα») τη
 * δηλώνει ρητά — και τότε είναι υπόδειξη, όχι τιμή.
 */
export function NumberInput({
  label, ariaLabel, id, labelInfo, value, onChange, placeholder = '', suffix, prefix,
  min = 0, max, disabled, className, optional,
}: NumberInputProps) {
  const [focused, setFocused] = useState(false);
  // Χιλιάδες υπάρχουν σε ποσά και μεγέθη, όχι σε ποσοστά (lib/core/numInput.ts).
  const kind: NumKind = suffix === '%' || suffix === '‰' || (max !== undefined && max <= 100) ? 'rate'
    : !suffix || suffix.startsWith('€') || prefix === '€' ? 'money' : 'number';
  // ═══ ΤΟ ΠΡΟΧΕΙΡΟ ΥΠΑΡΧΕΙ ΜΟΝΟ ΟΣΟ ΓΡΑΦΕΙ Ο ΧΡΗΣΤΗΣ ══════════════════════
  // ΤΙ ΗΤΑΝ: μια δεύτερη κατάσταση που κρατούσε αντίγραφο της τιμής του γονέα,
  // και ένα effect που τα ξανασυγχρόνιζε μετά από κάθε απόδοση. Δηλαδή σε ΚΑΘΕ
  // αλλαγή της τιμής, το πεδίο αποδιδόταν, το effect έτρεχε, έγραφε κατάσταση,
  // και το πεδίο αποδιδόταν ΞΑΝΑ: δύο περάσματα για μία αλλαγή, στο πιο
  // πολυχρησιμοποιημένο πεδίο ολόκληρης της εφαρμογής.
  //
  // ΤΩΡΑ ΥΠΟΛΟΓΙΖΕΤΑΙ ΚΑΤΑ ΤΗΝ ΑΠΟΔΟΣΗ. Το πρόχειρο είναι `null` όσο δεν
  // πληκτρολογεί κανείς, οπότε δείχνεται η τιμή του γονέα χωρίς αντιγραφή· με
  // το πρώτο πλήκτρο γεννιέται και ζει ώσπου να φύγει η εστίαση. Καμία διπλή
  // απόδοση και καμία στιγμή όπου το αντίγραφο διαφωνεί με το πρωτότυπο.
  //
  // ΓΙΑΤΙ ΔΕΝ ΑΡΚΕΙ ΤΟ `focused`: ανάμεσα στο πάτημα και στο πρώτο πλήκτρο, το
  // πεδίο πρέπει να δείχνει την τιμή που ήδη υπάρχει. Το `null` λέει ακριβώς
  // «δεν έχει γραφτεί τίποτα ακόμη», που το σκέτο `focused` δεν το ξέρει.
  const [draft, setDraft] = useState<string | null>(null);
  const local = draft ?? String(value ?? '');
  const setLocal = setDraft;
  const autoId = useId();
  const inputId = id ?? autoId;

  const handleChange = (raw: string) => {
    // Ο ΓΡΑΜΜΑΤΙΚΟΣ ΕΛΕΓΧΟΣ ΖΕΙ ΣΕ ΕΝΑ ΣΗΜΕΙΟ. Ήταν γραμμένος εδώ και ΠΟΥΘΕΝΑ
    // αλλού: τα χειροποίητα πεδία ποσού των παραθύρων (μισθωτήριο,
    // αναπροσαρμογή, κατανομή) δέχονταν πλην και γράμματα. Τώρα και τα δύο
    // περνούν από την ίδια `acceptNumeric` (lib/core/numInput.ts), οπότε μια
    // διόρθωση εδώ φτάνει παντού.
    const normalized = acceptNumeric(raw, max, kind);
    if (normalized === null) return;
    // Η οθόνη κρατά ό,τι γράφτηκε («1.200»), ο γονέας παίρνει τον αριθμό (1200). Στα
    // ποσοστά η τελεία γίνεται κόμμα αμέσως: εκεί δεν υπάρχουν χιλιάδες.
    const typed = kind === 'rate' ? forDisplay(normalized) : raw;
    if (normalized === '' || normalized === '.') { setLocal(typed); return; }
    const n = parseFloat(normalized);
    // ΤΟ ΚΑΤΩΤΑΤΟ ΟΡΙΟ ΔΕΝ ΚΡΙΝΕΤΑΙ ΣΤΟ ΚΑΘΕ ΠΛΗΚΤΡΟ. Όποιος γράφει «2026» περνά
    // πρώτα από το «2», το «20» και το «202» — και τα τρία είναι μικρότερα από το
    // 2000. Με έλεγχο εδώ, κάθε ενδιάμεσο πάτημα απορριπτόταν και το πεδίο δεν
    // άλλαζε ΠΟΤΕ: το «Έτος» της πληρωμής ενοικίου (min 2000) ήταν αδύνατο να
    // διορθωθεί και στη διάρκεια δανείου (min 3) δεν γράφονταν τα 10, 15, 20, 25.
    // Το `min` ζει στο `handleBlur`, που κάνει clamp μία φορά, στο τέλος. Το
    // αρνητικό δεν χρειάζεται όριο: δεν είναι καν έγκυρος χαρακτήρας πια.
    setLocal(typed);
    if (!isNaN(n)) onChange(normalized);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(true);
    if (local === '0') setLocal('');
    // ΤΟ ΠΡΩΤΟ ΨΗΦΙΟ ΧΑΝΟΤΑΝ (30/12/2026). Σε αργή συσκευή η επιλογή ερχόταν μετά το πρώτο
    // πλήκτρο, το διάλεγε και το δεύτερο το έσβηνε: «1.234,56» γινόταν «234,56».
    const el = e.target, before = el.value;
    setTimeout(() => { if (selectOnFocus(before, el.value)) el.select(); }, 0);
  };

  const handleBlur = () => {
    setFocused(false);
    // ΧΩΡΙΣ ΠΛΗΚΤΡΟ, ΧΩΡΙΣ ΑΛΛΑΓΗ. Ενα πέρασμα με Tab από το πεδίο έστελνε
    // `onChange` στον γονέα με την ίδια τιμή, ή με το `min` σε κενό πεδίο:
    // η φόρμα σημειωνόταν «αλλαγμένη» και το προαιρετικό κενό γινόταν «0».
    if (draft === null) return;
    const n = parseFloat(acceptNumeric(local, undefined, kind) ?? '');
    // Το πρόχειρο ΣΒΗΝΕΙ και στις δύο διαδρομές: η τιμή που μένει είναι αυτή
    // που μόλις στάλθηκε στον γονέα και από εκεί θα ξαναδιαβαστεί. Αν έμενε,
    // το πεδίο θα κρατούσε τη δική του εκδοχή ακόμη κι όταν ο γονέας άλλαζε
    // την τιμή από αλλού (φόρτωση, επαναφορά, άλλο ακίνητο).
    if (isNaN(n) || local === '' || local === '.') {
      const fallback = optional ? '' : String(min ?? 0);
      setDraft(null); onChange(fallback);
    } else {
      const clamped = min !== undefined && n < min ? min : max !== undefined && n > max ? max : n;
      setDraft(null); onChange(String(clamped));
    }
  };

  // ΤΑ ΠΟΣΑ ΣΕ ΕΥΡΩ ΓΡΑΦΟΝΤΑΙ ΩΣ ΠΟΣΑ ΚΑΙ ΟΤΑΝ ΕΙΝΑΙ ΠΕΔΙΟ.
  //
  // Το πεδίο έδειχνε ό,τι του έδινε ο κώδικας: «3.9» εκεί που ολόκληρη η
  // εφαρμογή γράφει «3,90€» και «1112» εκεί που γράφει «1.112,00€». Δεν
  // ήταν αθώο: το ίδιο ποσό εμφανιζόταν με δύο μορφές στην ίδια οθόνη και η
  // τελεία διαβάζεται από Έλληνα ως διαχωριστικό χιλιάδων.
  //
  // ΜΟΝΟ ΟΣΟ ΔΕΝ ΓΡΑΦΕΙ Ο ΧΡΗΣΤΗΣ. Με την εστίαση επιστρέφει ο γυμνός αριθμός,
  // αλλιώς θα πάλευε με κόμματα και τελείες που βάζει άλλος. Και μόνο στα ευρώ:
  // το «Έτος 2026» δεν είναι ποσό και δεν γίνεται «2.026,00».
  // ═══ ΚΑΙ ΤΑ ΠΟΣΟΣΤΑ ΕΧΟΥΝ ΔΥΟ ΔΕΚΑΔΙΚΑ ═══════════════════════════════════
  // ΜΕΤΡΗΜΕΝΟ ΣΤΗΝ ΑΞΙΟΠΟΙΗΣΗ, 360×800: τέσσερα πεδία στην ίδια σειρά έγραφαν
  // «91,00», «55,00», «200,00» και «18». Το τέταρτο είναι η προσαύξηση
  // σαββατοκύριακου, δηλαδή ποσοστό· ήταν το μοναδικό νούμερο της σειράς
  // χωρίς υποδιαστολή. Ο κανόνας των δύο δεκαδικών ισχύει για ποσά ΚΑΙ για
  // ποσοστά σε όλη την εφαρμογή· τα πεδία είχαν μείνει έξω.
  //
  // ΜΟΝΟ ΓΙΑ ΕΥΡΩ ΚΑΙ ΠΟΣΟΣΤΟ ΚΑΙ ΕΧΕΙ ΛΟΓΟ. Το «Εμβαδόν» με μονάδα «τ.μ.», η
  // «Ελάχιστη διαμονή» με «νύχτα» και το «Έτος» δεν είναι μεγέθη που
  // στοιχίζονται σε στήλη: «80,00 τ.μ.» και «2.026,00» θα ήταν χειρότερα.
  const scaled = suffix === '€' || suffix === '%';
  // Ο,τι κρατά το πρόχειρο είναι γραμμένο για την οθόνη (με κόμμα): για να
  // διαβαστεί ως αριθμός περνά πρώτα στην κανονική μορφή.
  const parsed = parseFloat(local.replace(',', '.'));

  // ═══ Η ΤΕΛΕΙΑ ΔΕΝ ΕΠΙΤΡΕΠΕΤΑΙ ΟΥΤΕ ΓΙΑ ΜΙΑ ΣΤΙΓΜΗ ══════════════════════════
  // ΤΙ ΜΕΤΡΗΘΗΚΕ. Ο παλιός κανόνας μορφοποιούσε ΜΟΝΟ όσο το πεδίο ήταν
  // ανεστίαστο ΚΑΙ μόνο αν το επίθεμα ήταν «€». Δηλαδή:
  //
  //   · Πατώντας ένα ποσό, το «84,50» γινόταν «84.5» — τελεία και χαμένο το
  //     δεύτερο δεκαδικό. Μετρημένο σε πραγματικό Chromium: «87,45» → «87.45»,
  //     «84,50» → «84.5», «97,50» → «97.5».
  //   · Στα 26 πεδία ποσοστού και σε όσα μετρούν τ.μ., kWh ή ‰, η τελεία δεν
  //     έφευγε ΠΟΤΕ: το `fn` δεν έτρεχε καθόλου εκεί.
  //
  // Το ίδιο αρχείο lib/core/numInput.ts το γράφει: «η τελεία διαβάζεται από
  // Έλληνα ως διαχωριστικό χιλιάδων». Ενα «84.5» σε πεδίο ευρώ δεν είναι απλώς
  // ασυνεπές, είναι διφορούμενο.
  //
  // Ο ΔΙΑΧΩΡΙΣΜΟΣ ΠΟΥ ΜΕΝΕΙ. Η ομαδοποίηση χιλιάδων φεύγει με την εστίαση και
  // σωστά: το «1.112,00» δεν επεξεργάζεται, γιατί η `acceptNumeric` απορρίπτει
  // τη δεύτερη τελεία και το πλήκτρο θα αγνοούνταν. Η ΥΠΟΔΙΑΣΤΟΛΗ όμως μένει
  // κόμμα και στις δύο καταστάσεις — «1112,00» γράφεται μια χαρά.
  // ΓΥΜΝΟΣ ΑΡΙΘΜΟΣ, ΜΕ ΕΛΛΗΝΙΚΗ ΥΠΟΔΙΑΣΤΟΛΗ. Οχι `toFixed(2)`: το ζητούμενο δεν
  // ήταν να αποκτήσει το πεδίο δεκαδικά που δεν έχει, αλλά να πάψει να δείχνει
  // τελεία. Το «250» μένει «250» και γράφεται όπως πριν· το «84.5» γίνεται
  // «84,5». Η ομαδοποίηση χιλιάδων φεύγει έτσι κι αλλιώς με την εστίαση, γιατί
  // το «1.112,00» δεν επεξεργάζεται.
  const bare = (n: number) => String(n).replace('.', ',');
  const shown =
    // Οσο γράφει ο χρήστης, η οθόνη είναι δική του: το πρόχειρο περνά αυτούσιο.
    draft !== null ? local
    : local === '' || isNaN(parsed) ? local
    // Εστιασμένο: επεξεργάσιμο, χωρίς χιλιάδες, με ελληνικό κόμμα.
    : focused ? bare(parsed)
    // Ανεστίαστο: ποσό σε πλήρη μορφή, οτιδήποτε άλλο με σκέτο κόμμα.
    : scaled ? fn(parsed, 2) : bare(parsed);

  // FIX: calculate suffix padding based on string length
  // Short suffixes (€, %, η, ω) → 12px each side
  // Medium (kWh, τ.μ., Mbps) → 10px each side, slightly more space
  // Long (άτομα, kWp, τεμ.) → 8px each side, ensure min content fits
  const getSuffixPadding = (s: string) => {
    const len = s.length;
    if (len <= 2) return '0 12px';
    if (len <= 4) return '0 10px';
    return '0 8px';
  };

  return (
    <div className={className}>
      {label && <label htmlFor={inputId} style={fieldLabelStyle}><span>{labelWithInfo(label, labelInfo)}</span></label>}
      <div style={{
        width: '100%',
        background: 'var(--bg-surface)',
        border: `1px solid ${fieldBorderColor(focused)}`,
        boxShadow: fieldRing(focused),
        borderRadius: FIELD_RADIUS,
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        transition: 'border-color 0.15s, box-shadow 0.15s',
        opacity: disabled ? 0.5 : 1,
        height: FIELD_HEIGHT,
      }}>
        {prefix && (
          <span style={{
            padding: '0 12px',
            fontFamily: T.font.sans,
            fontSize: 'var(--fs-md)',
            color: 'var(--text-secondary)',
            background: 'var(--bg-elevated)',
            alignSelf: 'stretch',
            display: 'flex',
            alignItems: 'center',
            borderRight: `1px solid var(--border-subtle)`,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}>{prefix}</span>
        )}
        {/* ΤΟ ΥΨΟΣ ΤΟ ΟΡΙΖΕΙ ΤΟ ΠΛΑΙΣΙΟ, ΟΧΙ ΤΟ ΠΕΔΙΟ. Το περίβλημα είναι ήδη
            T.h.lg, δηλαδή 44 στο δάχτυλο και κόβει το ξεχείλισμα ώστε το «€»
            να κάθεται κολλητά στην άκρη. Οταν το δάπεδο αφής ανέβασε ΚΑΙ το
            πεδίο στα 44, το πεδίο έγινε ψηλότερο από το κουτί που το κρατά:
            μετρημένο κόψιμο ενός εικονοστοιχείου πάνω και κάτω, σε κάθε ποσό
            της εφαρμογής. Η κλάση το εξαιρεί.

            ΤΟ ΑΚΡΙΒΕΣ ΝΟΥΜΕΡΟ ΕΙΝΑΙ 42, ΟΧΙ 44. Το περίβλημα μετρά 44, αλλά η
            τρίχα του περιγράμματος δεν εστιάζει το πεδίο: με elementFromPoint
            σε 390, 430 και 768, το πάτημα πιάνει 42 ως 43. Η διαφορά είναι δύο
            εικονοστοιχεία στην ίδια την άκρη της γραμμής και ο περιηγητής τα
            καλύπτει με τη δική του προσαρμογή αφής. Καταγράφεται όπως
            μετρήθηκε, ώστε να μη λέει ο κώδικας 44 εκεί που το δάχτυλο βρίσκει
            42. */}
        {/* ═══ ΤΟ `size={1}` ΕΙΝΑΙ Ο ΛΟΓΟΣ ΠΟΥ ΤΟ ΠΕΔΙΟ ΧΩΡΑΕΙ ΣΕ ΟΘΟΝΗ 320 ══════
            Το <input> ΔΕΝ είναι κενό κουτί για τον περιηγητή: χωρίς `size` έχει
            εγγενές πλάτος είκοσι χαρακτήρων, δηλαδή 238 εικονοστοιχεία στη
            γραμματοσειρά μας. Το `flex: 1` και το `min-width: 0` δεν το
            σβήνουν — υπολογίζουν πώς μοιράζεται ο ΔΙΑΘΕΣΙΜΟΣ χώρος, όχι πόσο
            χώρο ΖΗΤΑΕΙ το πεδίο όταν ρωτηθεί για το ελάχιστό του.

            ΜΕΤΡΗΜΕΝΟ ΣΕ 320 (One UI με μεγάλη γραμματοσειρά), στα Εισερχόμενα:
            η κάρτα δίνει 264 και η γραμμή ζητούσε 288, με το «€» να κάθεται
            πάνω από το δεξί περίγραμμα. Κρύβοντας ένα ένα τα πεδία, ο δράστης
            βγήκε το «Ποσό»: μόνο του ανέβαζε τη γραμμή στα 288.

            Με έναν χαρακτήρα, το εγγενές πλάτος γίνεται αμελητέο και το πεδίο
            παίρνει ό,τι του δίνει το πλέγμα, όπως κάθε άλλο στοιχείο. Σε καμία
            πλατιά οθόνη δεν αλλάζει τίποτα: εκεί το `flex: 1` το απλώνει. */}
        <input
          className="po-field-inner"
          id={inputId}
          aria-label={label ? undefined : ariaLabel}
          type="text"
          size={1}
          inputMode="decimal"
          value={shown}
          onChange={e => handleChange(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          style={{
            flex: 1,
            // Το πεδίο ΓΕΜΙΖΕΙ το πλαίσιο κάθετα. Με «align-items: center» στο
            // περίβλημα έμενε στο ύψος του κειμένου του, 39 εικονοστοιχεία μέσα
            // σε κουτί 44: το δάχτυλο που πατούσε λίγο πιο πάνω ή πιο κάτω από
            // τη μέση δεν έπιανε τίποτα, παρότι το πλαίσιο φαινόταν πατημένο.
            alignSelf: 'stretch',
            // ═══ ΤΟ ΔΑΠΕΔΟ ΠΟΥ ΛΕΙΠΕ ΔΙΠΛΑ ΣΤΟ `size={1}` ══════════════════
            // ΤΟ `size={1}` ΛΥΝΕΙ ΤΗ ΜΙΑ ΜΙΣΗ ΤΟΥ ΠΡΟΒΛΗΜΑΤΟΣ. Λέει στο πεδίο
            // «μη ζητάς εγγενές πλάτος» και έτσι η γραμμή χωράει στα 320. Αλλά
            // δεν λέει πουθενά πόσο ΤΟ ΛΙΓΟΤΕΡΟ χρειάζεται για να διαβαστεί ό,τι
            // γράφει, οπότε το πεδίο συρρικνώνεται όσο του ζητήσει το πλέγμα.
            //
            // ΤΙ ΜΕΤΡΗΘΗΚΕ. Το job του Safari, στα 320: το «250» ζητούσε 31
            // εικονοστοιχεία και το πεδίο του άφηνε 17. Ο χρήστης διόρθωνε ποσό
            // που δεν έβλεπε. Ο Chromium μετρούσε 21 σε 17 — ΑΚΡΙΒΩΣ πάνω στο
            // κατώφλι των τεσσάρων, οριακά κάτω από την αναφορά, γι' αυτό δεν
            // είχε βγει ποτέ στα είκοσι δύο πλάτη. Σπασμένο και στις δύο
            // μηχανές· η μία απλώς σιωπούσε.
            //
            // ΓΙΑΤΙ `ch` ΚΑΙ ΟΧΙ ΕΙΚΟΝΟΣΤΟΙΧΕΙΑ. Το ζητούμενο είναι «να χωράνε
            // έξι ψηφία», όχι «σαράντα δύο εικονοστοιχεία». Με `tabular-nums`
            // κάθε ψηφίο έχει ίδιο πλάτος, οπότε το `ch` ΕΙΝΑΙ η μονάδα του
            // προβλήματος: αν αλλάξει κάποτε το μέγεθος του κειμένου, το δάπεδο
            // ακολουθεί μόνο του. Εξι ψηφία καλύπτουν ποσά ως 999.999.
            minWidth: '6ch',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            padding: '0 14px',
            color: 'var(--text-primary)',
            fontSize: 14,
            // ═══ ΜΙΑ ΓΡΑΜΜΑΤΟΣΕΙΡΑ ΓΙΑ ΤΟΥΣ ΑΡΙΘΜΟΥΣ ΚΑΙ ΜΕΣΑ ΣΤΑ ΠΕΔΙΑ ══════
            // Το ίδιο ποσό φαινόταν δύο διαφορετικά πράγματα σε απόσταση δέκα
            // εικονοστοιχείων: «84,50» μέσα στο πεδίο σε Roboto Mono, με σταθερό
            // βήμα και τελεία-κουκκίδα· το «€» ακριβώς δίπλα του σε Inter. Στην
            // ίδια κάρτα, το σύνολο «1.152,00€» έβγαινε πάλι σε Inter. Ο κανόνας
            // «μία γραμματοσειρά για τους αριθμούς» είχε ήδη γραφτεί για τον
            // πίνακα του Χαρτοφυλακίου· τα πεδία είχαν μείνει έξω.
            //
            // Η ΣΤΟΙΧΙΣΗ ΔΕΝ ΧΑΝΕΤΑΙ. Το `tabular-nums` δίνει ίσο πλάτος σε κάθε
            // ψηφίο, που είναι ο πραγματικός λόγος που ήθελε κανείς monospace σε
            // πεδίο ποσού· η μονοδιάστημη γραμματοσειρά έδινε ίσο πλάτος και στα
            // ΓΡΑΜΜΑΤΑ, πράγμα που κανείς δεν ζήτησε.
            fontFamily: T.font.num,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: 0,
            // Το δάπεδο των έξι ψηφίων μπαίνει παραπάνω, μαζί με το «size={1}»
          }}
        />
        {suffix && (
          <span style={{
            // FIX: dynamic padding + never shrink below content width
            padding: getSuffixPadding(suffix),
            fontFamily: T.font.sans,
            fontSize: suffix.length > 4 ? 'var(--fs-sm)' : 'var(--fs-md)',
            color: 'var(--text-secondary)',
            background: 'var(--bg-elevated)',
            alignSelf: 'stretch',
            display: 'flex',
            alignItems: 'center',
            borderLeft: `1px solid var(--border-subtle)`,
            whiteSpace: 'nowrap',
            flexShrink: 0,
            // FIX: ensure enough width for the content
            minWidth: 'max-content',
          }}>{suffix}</span>
        )}
      </div>
    </div>
  );
}

// ─── Custom Select Dropdown ───────────────────────────────────────────────────
interface SelectOption {
  value: string;
  label: string;
  description?: string;
  color?: string;
  dot?: string;
  header?: string; // προαιρετική επικεφαλίδα ομάδας (εμφανίζεται πριν από αυτή την επιλογή)
}

/**
 * ── ΚΑΘΕ ΕΠΙΛΟΓΕΑΣ ΕΧΕΙ ΟΝΟΜΑ ΚΑΙ ΤΟ ΟΝΟΜΑ ΔΕΝ ΕΙΝΑΙ Η ΤΙΜΗ ΤΟΥ ────────────
 *
 * ΤΙ ΕΚΑΝΕ ΠΡΙΝ. Χωρίς ορατή ετικέτα, ο επιλογέας έπαιρνε `aria-label` από την
 * επιλεγμένη τιμή ή από το placeholder. Ο αναγνώστης οθόνης άκουγε «Όλες οι
 * κατηγορίες, σύνθετο πλαίσιο, Όλες οι κατηγορίες»: την ΤΙΜΗ δύο φορές και την
 * ερώτηση («ποια κατηγορία;») ΠΟΤΕ. Και το όνομα άλλαζε σε κάθε επιλογή, οπότε
 * ο ίδιος επιλογέας λεγόταν κάθε φορά αλλιώς.
 *
 * ΤΟ ΟΝΟΜΑ ΕΙΝΑΙ ΠΛΕΟΝ ΥΠΟΧΡΕΩΤΙΚΟ ΣΤΟΝ ΤΥΠΟ. Ο τύπος δέχεται ΕΙΤΕ ορατή
 * `label` ΕΙΤΕ `ariaLabel`: μια κλήση χωρίς κανένα από τα δύο δεν μεταγλωττίζει.
 * Ενας κανόνας που ελέγχεται στη μεταγλώττιση δεν ξεχνιέται ποτέ, σε αντίθεση
 * με έναν κανόνα που ζει σε σχόλιο.
 */
type SelectNaming =
  | { label: string; ariaLabel?: string }
  | { label?: undefined; ariaLabel: string };

type CustomSelectProps = SelectNaming & {
  labelInfo?: ReactNode;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  /**
   * «tool»: ο επιλογέας των δημόσιων υπολογιστών, δίπλα στα πεδία του
   * `TOOL_FIELD` (app/ToolParts.tsx). Στην ίδια σειρά ο επιλογέας είχε άλλο
   * περίγραμμα (rgb(104,123,149) έναντι rgba(255,255,255,.12)), άλλο γέμισμα
   * και κείμενο 14 δίπλα σε 16: το μάτι έβλεπε δύο είδη κουτιού στη σειρά των
   * τεσσάρων. Η παραλλαγή παίρνει τα μέτρα του πεδίου, τίποτα άλλο.
   */
  variant?: 'tool';
}

export function CustomSelect({
  label, ariaLabel, labelInfo, value, onChange, options, placeholder: givenPlaceholder, disabled, variant,
}: CustomSelectProps) {
  const appEn = useAppIsEn();
  const placeholder = givenPlaceholder ?? (appEn ? 'Choose…' : 'Επιλογή…');
  const tool = variant === 'tool';
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  // Το μενού ζωγραφίζεται σε portal (fixed) ώστε να μην «κόβεται» ποτέ από modal ή
  // scroll container. Ανοίγει προς τα κάτω· γυρίζει προς τα πάνω μόνο αν πραγματικά
  // δεν χωράει, με ύψος που προσαρμόζεται στον διαθέσιμο χώρο (εσωτερικό scroll).
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; minWidth: number; maxW: number; maxH: number; up: boolean }>({ top: 0, left: 0, minWidth: 0, maxW: 340, maxH: 264, up: false });
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optRefs = useRef<(HTMLDivElement | null)[]>([]);
  // useId(): σταθερό αναγνωριστικό σε server και client (χωρίς hydration mismatch).
  const baseId = useId();
  // ΨΕΥΤΙΚΟ REF. Ήταν `const idRef = { current: baseId }` — αντικείμενο που
  // ξαναφτιαχνόταν σε κάθε απόδοση και του οποίου το `.current` ήταν ΠΑΝΤΑ το
  // `baseId`. Δεν έκανε τίποτα, αλλά ο μεταγλωττιστής της React το διάβαζε ως
  // πρόσβαση σε ref κατά την απόδοση και το σημείωνε τρεις φορές.
  const listId = `${baseId}-list`;
  const labelId = `${baseId}-label`;
  const selected = options.find(o => o.value === value);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const t = e.target as Node;
      if (ref.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Κράτα ορατή την επιλογή που «φωτίζεται» με το πληκτρολόγιο.
  useEffect(() => {
    if (open && activeIndex >= 0) optRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  // Θέση μενού: προτίμηση προς τα κάτω· γύρισμα προς τα πάνω μόνο αν από κάτω δεν
  // χωράει εύλογο μενού. Το ύψος προσαρμόζεται στον διαθέσιμο χώρο (εσωτερικό scroll),
  // ώστε ποτέ να μη «κόβεται» ή να βγαίνει εκτός οθόνης.
  const reposition = () => {
    const el = triggerRef.current; if (!el) return;
    const r = cssRect(el);
    const GAP = 4, MARGIN = 8, DESIRED = 264;
    const below = cssViewH() - r.bottom - MARGIN;
    const above = r.top - MARGIN;
    // Προτίμηση ΠΡΟΣ ΤΑ ΚΑΤΩ: το μενού κάνει εσωτερικό scroll, οπότε ανοίγει κάτω
    // ακόμη κι όταν ο χώρος είναι περιορισμένος. Γυρίζει πάνω ΜΟΝΟ όταν ο χώρος
    // κάτω είναι πραγματικά ελάχιστος (και υπάρχει σαφώς περισσότερος πάνω).
    const up = below < 132 && above > below + 24;
    const maxH = Math.min(DESIRED, Math.max(112, (up ? above : below) - GAP));
    // ΤΟ ΠΑΝΕΛ ΕΒΓΑΙΝΕ ΕΞΩ ΑΠΟ ΤΗΝ ΟΘΟΝΗ, ΓΙΑΤΙ Η ΣΤΟΙΧΙΣΗ ΚΟΙΤΟΥΣΕ ΛΑΘΟΣ ΠΛΑΤΟΣ.
    // Ο περιορισμός γραφόταν με το πλάτος του ΚΟΥΜΠΙΟΥ (`r.width`), αλλά το πάνελ
    // είναι `minWidth: r.width` ΚΑΙ `maxWidth: min(340px, 86vw)`: όταν το κουμπί
    // είναι στενότερο από 340, το πάνελ μεγαλώνει και βγαίνει έξω δεξιά. Στο
    // κινητό αυτό σήμαινε ότι η δεύτερη γραμμή κάθε επιλογής («Ανταγωνιστικοί
    // όροι · Χωρίς έξοδα εξέτασης») κοβόταν στη μέση της λέξης και ο χρήστης
    // διάβαζε μισή πρόταση χωρίς να υπάρχει τρόπος να δει την υπόλοιπη.
    //
    // Το ΠΡΑΓΜΑΤΙΚΟ πλάτος είναι το μεγαλύτερο από τα δύο, γιατί στο CSS το
    // `min-width` κερδίζει το `max-width`. Ο περιορισμός γράφεται με αυτό.
    //
    // ΜΕΣΑ ΣΕ ΠΑΡΑΘΥΡΟ, ΤΟ ΠΑΡΑΘΥΡΟ ΕΙΝΑΙ ΤΟ ΟΡΙΟ. Στα 390 η λίστα του «Τύπου»
    // άνοιγε 335 πλατιά κάτω από κουμπί 308: ξεπερνούσε το περίγραμμα του
    // παραθύρου και η δεξιά της άκρη δεν στοιχιζόταν με τίποτα. Το ταβάνι είναι
    // πλέον και το πλάτος περιεχομένου της κάρτας (χωρίς το γέμισμα του
    // σώματός της), οπότε κουμπί που πιάνει όλο το πλάτος ανοίγει λίστα ίδιου
    // πλάτους, στοιχισμένη και στις δύο άκρες.
    const vw = document.documentElement.clientWidth;
    const frameEl = el.closest('[role="dialog"] > div');
    const frame = cssRect(frameEl);
    const lo = frame ? frame.left + MARGIN : MARGIN;
    const hi = frame ? frame.right - MARGIN : vw - MARGIN;
    // `clientWidth`: χωρίς το περίγραμμα της κάρτας, όπως το πλάτος των πεδίων της.
    const room = frameEl ? frameEl.clientWidth - 2 * T.sp.xxl : cssViewW() * 0.86;
    // ΤΑΒΑΝΙ 400 ΑΝΤΙ ΓΙΑ 340 ΚΑΙ ΤΟ ΚΕΙΜΕΝΟ ΤΥΛΙΓΕΙ (09/11/2026). Μια επιλογή
    // «όνομα · ρόλος» στη μαζική ανάθεση της πύλης ξεπερνούσε τα 340: η γραμμή
    // ήταν `nowrap`, κοβόταν στο «Υπεύθυνος γραφ…» και η λίστα αποκτούσε οριζόντια
    // κύλιση. Τώρα η λίστα μεγαλώνει ως το περιεχόμενο και, πέρα από το ταβάνι,
    // η επιλογή σπάει σε δεύτερη γραμμή αντί να κόβεται.
    const maxW = Math.max(r.width, Math.min(400, cssViewW() * 0.86, room));
    const left = Math.max(lo, Math.min(r.left, hi - maxW));
    setMenuPos({ top: up ? r.top - GAP : r.bottom + GAP, left, minWidth: r.width, maxW, maxH, up });
  };
  useEffect(() => {
    if (!open) return;
    reposition();
    const onScroll = () => reposition();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll, true); window.removeEventListener('resize', onScroll); };
  }, [open, options.length]);

  const openList = (to?: number) => {
    setOpen(true);
    setActiveIndex(to ?? Math.max(0, options.findIndex(o => o.value === value)));
  };
  const close = () => { setOpen(false); triggerRef.current?.focus(); };
  const selectAt = (i: number) => {
    const opt = options[i];
    if (!opt) return;
    onChange(opt.value); setOpen(false); triggerRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    switch (e.key) {
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (!open) openList(); else if (activeIndex >= 0) selectAt(activeIndex);
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (!open) openList();
        else setActiveIndex(i => Math.min(options.length - 1, i + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (!open) openList(options.length - 1);
        else setActiveIndex(i => Math.max(0, i - 1));
        break;
      case 'Home':
        if (open) { e.preventDefault(); setActiveIndex(0); }
        break;
      case 'End':
        if (open) { e.preventDefault(); setActiveIndex(options.length - 1); }
        break;
      case 'Escape':
        // ΤΟ stopPropagation ΔΕΝ ΕΙΝΑΙ ΠΡΟΦΥΛΑΞΗ, ΚΛΕΙΝΕΙ ΣΦΑΛΜΑ.
        // Το Escape ανέβαινε μέχρι το `document`, όπου το ακούει κάθε ανοιχτό
        // παράθυρο. Ο χρήστης άνοιγε τη λίστα «Όροφος» μέσα στον οδηγό
        // προσθήκης ακινήτου, πατούσε Escape για να την κλείσει — και έχανε
        // ΟΛΟΚΛΗΡΟ τον οδηγό με τα πέντε βήματα συμπληρωμένα. Ένα Escape
        // κλείνει ΕΝΑ επίπεδο: πρώτα τη λίστα, μετά το παράθυρο.
        if (open) { e.preventDefault(); e.stopPropagation(); close(); }
        break;
      case 'Tab':
        if (open) setOpen(false);
        break;
    }
  };

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {label && <label style={fieldLabelStyle} id={labelId}><span>{labelWithInfo(label, labelInfo)}</span></label>}
      <div
        ref={triggerRef}
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-haspopup="listbox"
        aria-expanded={open}
        // Η ΑΝΑΦΟΡΑ ΑΚΟΛΟΥΘΕΙ ΤΗΝ ΥΠΑΡΞΗ ΤΟΥ ΣΤΟΧΟΥ. Η λίστα αποδίδεται σε
        // portal μόνο όταν είναι ανοιχτή· όσο ήταν κλειστή, το aria-controls
        // έδειχνε σε id που δεν υπήρχε πουθενά στη σελίδα.
        aria-controls={open ? listId : undefined}
        aria-disabled={disabled || undefined}
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : ariaLabel}
        aria-activedescendant={open && activeIndex >= 0 ? `${baseId}-opt-${activeIndex}` : undefined}
        onClick={() => !disabled && (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          ...mdInputBase,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          border: `1px solid ${tool && !(open || focused) ? 'var(--border-default)' : fieldBorderColor(open || focused)}`,
          boxShadow: fieldRing(open || focused),
          padding: tool ? '0 14px' : '10px 16px',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
          {selected?.dot && <div style={{ width: 8, height: 8, borderRadius: T.radius.pill, background: selected.dot, flexShrink: 0 }}/>}
          {selected?.color && <div style={{ width: 10, height: 10, borderRadius: 3, background: selected.color, flexShrink: 0 }}/>}
          {/* `po-field-value`: 16 στην αφή, όπως κάθε <input> δίπλα του (globals.css). */}
          <span className="po-elide po-field-value" data-empty={selected ? undefined : ''} style={{
            fontFamily: T.font.sans,
            fontSize: tool ? 16 : 14,
            letterSpacing: tool ? 0 : '0.25px',
            color: selected ? 'var(--text-primary)' : 'var(--text-tertiary)',
          }}>
            {selected?.label || placeholder}
          </span>
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--text-secondary)" style={{ transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'none', flexShrink: 0 }} aria-hidden="true">
          <path d="M7 10l5 5 5-5z"/>
        </svg>
      </div>
      {open && createPortal(
        <div ref={menuRef} role="listbox" id={listId} aria-labelledby={label ? labelId : undefined} style={{
          // Portal + fixed: το μενού δεν «κόβεται» ποτέ από modal/scroll container.
          position: 'fixed',
          top: menuPos.top,
          left: menuPos.left,
          transform: menuPos.up ? 'translateY(-100%)' : 'none',
          // Πλάτος στο περιεχόμενο, ποτέ στενότερο από το πεδίο, με ανώτατο όριο.
          minWidth: menuPos.minWidth,
          width: 'max-content',
          maxWidth: menuPos.maxW,
          background: 'var(--bg-surface)',
          borderRadius: T.radius.inner,
          zIndex: 2000,
          boxShadow: 'var(--elev-3)',
          border: '1px solid var(--border-default)',
          maxHeight: menuPos.maxH,
          overflowY: 'auto',
          overflowX: 'hidden',
          padding: '6px',
        }}>
          {options.map((opt, i) => (
            <Fragment key={opt.value}>
            {opt.header && (
              <div style={{
                padding: '10px 12px 5px', fontFamily: T.font.sans, fontSize: 'var(--fs-base)',
                fontWeight: 600, lineHeight: 1.3,
                color: 'var(--text-tertiary)', userSelect: 'none', pointerEvents: 'none',
              }}>{opt.header}</div>
            )}
            <div
              ref={el => { optRefs.current[i] = el; }}
              id={`${baseId}-opt-${i}`}
              role="option"
              aria-selected={opt.value === value}
              onMouseEnter={() => { setHovered(opt.value); setActiveIndex(i); }}
              onMouseLeave={() => setHovered(null)}
              onClick={() => { onChange(opt.value); setOpen(false); triggerRef.current?.focus(); }}
              style={{
                padding: '9px 12px',
                borderRadius: T.radius.chip,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                cursor: 'pointer',
                fontFamily: T.font.sans,
                fontSize: 14,
                letterSpacing: 0,
                color: opt.value === value ? 'var(--accent)' : 'var(--text-primary)',
                background: opt.value === value ? 'var(--accent-dim)' : (hovered === opt.value || activeIndex === i) ? 'var(--bg-hover)' : 'transparent',
                outline: activeIndex === i && opt.value !== value ? '1px solid var(--border-accent)' : 'none',
                transition: 'background 0.1s',
              }}
            >
              {opt.dot && <div style={{ width: 8, height: 8, borderRadius: T.radius.pill, background: opt.dot, flexShrink: 0 }}/>}
              {opt.color && <div style={{ width: 10, height: 10, borderRadius: 3, background: opt.color, flexShrink: 0 }}/>}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ overflowWrap: 'anywhere', textWrap: 'balance' }}>{opt.label}</div>
                {/* Η περιγραφή επιλογής είναι λεζάντα μίας δύο γραμμών, όχι παράγραφος:
                    ζυγίζεται («…ελληνικά δεκαδικά, / UTF-8.» έμενε μόνο του). */}
                {opt.description && (
                  <div className="po-subline" style={{ fontFamily: T.font.sans, fontSize: 12, color: 'var(--text-secondary)', letterSpacing: '0.4px', textWrapStyle: 'balance', overflowWrap: 'anywhere' }}>{opt.description}</div>
                )}
              </div>
              {opt.value === value && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--accent)" aria-hidden="true"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
              )}
            </div>
            </Fragment>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}

// ─── Date Picker ─────────────────────────────────────────────────────────────
/**
 * ΟΙ ΗΜΕΡΕΣ ΤΗΣ ΕΒΔΟΜΑΔΑΣ ΣΕ ΔΥΟ ΓΡΑΜΜΑΤΑ, ΜΙΑ ΦΟΡΑ. Ηταν γραμμένες ξεχωριστά
 * εδώ και στη Βραχυχρόνια· εδώ το Σάββατο είχε τόνο («Σά») ενώ καμία άλλη
 * δισύλλαβη συντομογραφία δεν έχει: δύο ημερολόγια, δύο ορθογραφίες. Ξεκινά
 * από Δευτέρα, όπως κάθε ελληνικό ημερολόγιο.
 */
export const WEEKDAYS_SHORT = DAY_NAMES_MIN;

interface DatePickerProps {
  /**
   * Η επεξήγηση, πίσω από την κουκκίδα της ετικέτας.
   *
   * ΥΠΗΡΧΕ ΜΟΝΟ ΣΕ ΔΥΟ ΑΠΟ ΤΑ ΠΕΝΤΕ ΠΕΔΙΑ και το αποτέλεσμα φαινόταν στις
   * φόρμες: όποιο πεδίο δεν μπορούσε να κρύψει την εξήγησή του, την τύπωνε ως
   * μόνιμη παράγραφο από κάτω. Δύο ιδιώματα για το ίδιο πράγμα, δίπλα δίπλα.
   */
  labelInfo?: ReactNode;
  label?: string;
  /**
   * Χωρίς ετικέτα, το ημερολόγιο ονομαζόταν από την τιμή του και όσο η τιμή
   * είναι κενή, από το placeholder: δύο ημερολόγια στον οδηγό ακινήτου έλεγαν
   * και τα δύο «Επιλογή ημερομηνίας». Το `ariaLabel` δίνει σταθερό όνομα που
   * λέει ΤΙ ρυθμίζει, όχι τι δείχνει. Ιδιο συμβόλαιο με το CustomSelect.
   */
  ariaLabel?: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

// ══ Η ΧΡΟΝΙΑ ΑΛΛΑΖΕΙ ΑΠΟ ΤΗΝ ΚΕΦΑΛΙΔΑ (feedback χρήστη, 23/11/2026) ══════════
// Η ημερομηνία αγοράς ενός σπιτιού του 2015 ήθελε 130 πατήματα «προηγούμενος
// μήνας». Η κεφαλίδα «Σεπ 2026» είναι πλέον κουμπί: ανοίγει δώδεκα χρονιές,
// η χρονιά ανοίγει τους μήνες της και ο μήνας τις μέρες του. Τέσσερα πατήματα
// για όποια ημερομηνία της δεκαετίας. Τα βέλη μένουν όπως ήταν: ένας μήνας τη
// φορά στις μέρες, μία χρονιά στους μήνες, δώδεκα χρονιές στις χρονιές.
//
// Χωρίς ντόπιο <select> για μήνα και χρονιά: ο φύλακας των ντόπιων πεδίων τα
// απαγορεύει, γιατί το άνοιγμά τους το ζωγραφίζει το λειτουργικό, με άλλα
// χρώματα και, στη χρονιά, με λίστα εκατό γραμμών.
export type DpView = 'days' | 'months' | 'years';
export interface DpState { view: DpView; year: number; month: number }

/** Οι δώδεκα χρονιές της σελίδας: οκτώ πίσω, τρεις μπροστά. Οι ημερομηνίες ενός ακινήτου είναι συνήθως παλιές. */
export const yearPage = (anchor: number): number[] => Array.from({ length: 12 }, (_, i) => anchor - 8 + i);
export const dpTitle = (s: DpState): DpState => ({ ...s, view: s.view === 'days' ? 'years' : s.view === 'months' ? 'years' : 'days' });
const dpStep = (s: DpState, dir: 1 | -1): DpState => {
  if (s.view === 'years') return { ...s, year: s.year + 12 * dir };
  if (s.view === 'months') return { ...s, year: s.year + dir };
  const m = s.month + dir;
  return m < 0 ? { ...s, year: s.year - 1, month: 11 } : m > 11 ? { ...s, year: s.year + 1, month: 0 } : { ...s, month: m };
};
export const dpPrev = (s: DpState) => dpStep(s, -1);
export const dpNext = (s: DpState) => dpStep(s, 1);
export const dpPickYear = (s: DpState, year: number): DpState => ({ ...s, view: 'months', year });
export const dpPickMonth = (s: DpState, month: number): DpState => ({ ...s, view: 'days', month });

const DP_STEP_LABEL: Record<DpView, { prev: [string, string]; next: [string, string] }> = {
  days:   { prev: ['Προηγούμενος μήνας', 'Previous month'], next: ['Επόμενος μήνας', 'Next month'] },
  months: { prev: ['Προηγούμενο έτος', 'Previous year'], next: ['Επόμενο έτος', 'Next year'] },
  years:  { prev: ['Προηγούμενες χρονιές', 'Earlier years'], next: ['Επόμενες χρονιές', 'Later years'] },
};

/** Το περιεχόμενο του ημερολογίου: κεφαλίδα, πλέγμα της όψης και τα δύο κουμπιά. */
export function DatePickerPanel({ value, today, initialView = 'days', onPick, onClear, onToday }: {
  value: string; today: string; initialView?: DpView;
  onPick: (iso: string) => void; onClear: () => void; onToday: () => void;
}) {
  const appEn = useAppIsEn();
  const L = (pair: [string, string]) => (appEn ? pair[1] : pair[0]);
  // ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΑΝΟΙΓΕ ΣΕ ΛΑΘΟΣ ΜΗΝΑ. Εδώ γραφόταν `new Date(value).getMonth()`:
  // η αποθηκευμένη τιμή «2026-01-15» διαβάζεται σε UTC και ρωτιέται σε τοπική
  // ώρα. Για τιμή της 1ης του μήνα, σε ζώνη με αρνητική απόκλιση, ο επιλογέας
  // άνοιγε στον ΠΡΟΗΓΟΥΜΕΝΟ μήνα. Το `new Date()` χωρίς όρισμα μένει: εκεί
  // κατασκευή και ανάγνωση είναι και οι δύο τοπικές, άρα συμφωνούν.
  const [s, setS] = useState<DpState>(() => ({
    view: initialView,
    year: isoYear(value) ?? new Date().getFullYear(),
    month: (isoMonth(value) ?? new Date().getMonth() + 1) - 1,
  }));
  const { view, year, month } = s;
  const selYear = isoYear(value);
  const selMonth = isoMonth(value);
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const page = yearPage(year);
  const title = view === 'days' ? `${MONTHS_SHORT[month]} ${year}` : view === 'months' ? String(year) : `${page[0]}-${page[page.length - 1]}`;
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <IconBtn label={L(DP_STEP_LABEL[view].prev)} onClick={() => setS(dpPrev)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.41 16.59L10.83 12l4.58-4.59L14 6l-6 6 6 6z"/></svg>
        </IconBtn>
        {/* Η κεφαλίδα δείχνει πού είσαι και πατιέται για να πας πιο πάνω. */}
        <button type="button" className="dp-title" onClick={() => setS(dpTitle)}
          aria-label={view === 'days' ? L(['Αλλαγή μήνα και έτους', 'Change month and year']) : view === 'months' ? L(['Αλλαγή έτους', 'Change year']) : L(['Πίσω στις μέρες', 'Back to days'])}>
          {title}
        </button>
        <IconBtn label={L(DP_STEP_LABEL[view].next)} onClick={() => setS(dpNext)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>
        </IconBtn>
      </div>
      {view === 'years' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4 }}>
          {page.map(y => (
            <button key={y} type="button" className="dp-cell" aria-pressed={y === selYear} onClick={() => setS(st => dpPickYear(st, y))}
              data-now={String(y) === today.slice(0, 4) || undefined}>{y}</button>
          ))}
        </div>
      )}
      {view === 'months' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4 }}>
          {MONTHS_SHORT.map((m, i) => {
            const on = year === selYear && i + 1 === selMonth;
            return (
              <button key={m} type="button" className="dp-cell" aria-pressed={on} onClick={() => setS(st => dpPickMonth(st, i))}
                data-now={`${year}-${String(i + 1).padStart(2, '0')}` === today.slice(0, 7) || undefined}>{m}</button>
            );
          })}
        </div>
      )}
      {view === 'days' && (<>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 0, marginBottom: 4 }}>
          {WEEKDAYS_SHORT.map(d => (
            <div key={d} style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--text-secondary)', textAlign: 'center', padding: '4px 0', letterSpacing: '0.5px' }}>{d}</div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 0 }}>
          {Array(firstDay).fill(null).map((_,i) => <div key={`b${i}`}/>)}
          {Array(daysInMonth).fill(null).map((_,i) => {
            const day = i + 1;
            const iso = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
            const isSelected = value === iso;
            const isToday = today === iso;
            return (
              /* ═══ ΤΟ ΚΕΛΙ ΗΜΕΡΑΣ ΗΤΑΝ 35 ΕΠΙ 35 ΣΕ ΔΑΧΤΥΛΟ ═══════════════
                 Το αναδυόμενο είναι 280 πλατύ με περιθώριο 16: μένουν 248 για
                 επτά στήλες, δηλαδή 35,4 η καθεμιά· και το `aspect-ratio: 1`
                 τα κάνει και 35 ψηλά. Η κλάση δίνει στο φύλλο στυλ τη λαβή να
                 το διορθώσει μόνο όπου ο δείκτης είναι δάχτυλο. */
              <button
                key={day}
                className="dp-day"
                onClick={() => onPick(iso)}
                aria-label={localDay(iso).toLocaleDateString(appEn ? 'en-GB' : 'el-GR', { day: 'numeric', month: 'long', year: 'numeric' })}
                aria-current={isToday ? 'date' : undefined}
                aria-pressed={isSelected}
                style={{
                  width: '100%', aspectRatio: '1',
                  borderRadius: T.radius.pill,
                  border: 'none',
                  background: isSelected ? 'var(--accent)' : 'transparent',
                  color: isSelected ? 'var(--accent-text)' : isToday ? 'var(--accent)' : 'var(--text-primary)',
                  fontFamily: T.font.sans,
                  fontSize: 'var(--fs-base)',
                  fontWeight: isToday ? 700 : 400,
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'background 0.1s',
                }}
              >
                {day}
                {isToday && !isSelected && (
                  <div style={{ position: 'absolute', bottom: 2, left: '50%', transform: 'translateX(-50%)', width: 4, height: 4, borderRadius: T.radius.pill, background: 'var(--accent)' }}/>
                )}
              </button>
            );
          })}
        </div>
      </>)}
      <div style={{ borderTop: '1px solid var(--border-subtle)', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
        {/* ghost και όχι secondary: η εκκαθάριση ήταν χωρίς φόντο και χωρίς
            περίγραμμα δίπλα στο γεμάτο «Σήμερα». Το accent μελάνι της γίνεται
            text-secondary, που είναι ακριβώς η ιεραρχία της δευτερεύουσας εξόδου. */}
        <Btn variant="ghost" onClick={onClear}>{appEn ? 'Clear' : 'Εκκαθάριση'}</Btn>
        <Btn variant="primary" onClick={onToday}>{appEn ? 'Today' : 'Σήμερα'}</Btn>
      </div>
    </>
  );
}

// ══ ΤΟ ΠΡΟΕΠΙΛΕΓΜΕΝΟ ΚΕΙΜΕΝΟ ΗΤΑΝ ΜΑΚΡΥΤΕΡΟ ΑΠΟ ΤΗ ΣΤΗΛΗ ΤΟΥ ════════════════
// Το «Επιλογή ημερομηνίας» θέλει 140 εικονοστοιχεία. Σε σειρά τεσσάρων πεδίων
// μέσα σε παράθυρο η στήλη είναι 169 και το ωφέλιμο, μετά το εικονίδιο και τα
// περιθώρια, 115: το κείμενο τσάκιζε σε δύο γραμμές και το πεδίο ψήλωνε πάνω
// από τα διπλανά του. Μετρημένο στη μίσθωση του ενοικιαστή, όπου δύο
// ημερομηνίες κάθονται δίπλα σε δύο λίστες.
//
// Ειχε ήδη παρακαμφθεί ΜΙΑ φορά, με τοπικό `placeholder` στα ασφάλιστρα. Η
// δεύτερη φορά είναι σημάδι ότι η προεπιλογή είναι το λάθος, όχι το σημείο
// κλήσης: η ετικέτα από πάνω λέει ΗΔΗ ποια ημερομηνία είναι, οπότε το κενό
// πεδίο χρειάζεται να πει μόνο «δεν διάλεξες ακόμη».
//
// ΓΙΑΤΙ ΤΟ ΙΔΙΟ ΜΕ ΤΙΣ ΛΙΣΤΕΣ. Το `SelectField` γράφει «Επιλογή…» για το ίδιο
// ακριβώς νόημα και στην ίδια σειρά κάθονται και τα δύο. Μία διατύπωση για μία
// κατάσταση. Και δεν μπαίνει μορφότυπος («ηη/μμ/εεεε»): εδώ δεν πληκτρολογείς,
// ανοίγει ημερολόγιο, οπότε θα υποσχόταν κάτι που δεν γίνεται.
export function DatePicker({ label, labelInfo, ariaLabel, value, onChange, disabled, placeholder: givenPlaceholder }: DatePickerProps) {
  const appEn = useAppIsEn();
  const placeholder = givenPlaceholder ?? (appEn ? 'Choose…' : 'Επιλογή…');
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  // Το ημερολόγιο ζωγραφίζεται μέσω portal στο body ώστε να μην «κόβεται» από modal
  // ή scroll container (overflow) — σταθερές συντεταγμένες από το κουμπί ενεργοποίησης.
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const reposition = () => {
    if (!ref.current) return;
    const r = cssRect(ref.current);
    const GAP = 4, MARGIN = 8;
    // ΤΟ ΠΛΑΤΟΣ ΜΕΤΡΙΕΤΑΙ, ΔΕΝ ΥΠΟΤΙΘΕΤΑΙ. Εδώ ήταν σταθερά 280, όσο λέει το
    // ενσωματωμένο στυλ. Σε οθόνη αφής όμως το φύλλο στυλ ανοίγει το ημερολόγιο
    // στα 340 για να χωρέσουν στόχοι 44 εικονοστοιχείων· ο περιορισμός κρατούσε
    // μέσα στην οθόνη ένα πλάτος που δεν υπήρχε και το ημερολόγιο έβγαινε ως και
    // πενήντα δύο εικονοστοιχεία έξω από τη δεξιά άκρη, χωρίς η σελίδα να κυλά
    // για να το φτάσει το δάχτυλο. Μετρημένο: 375 → 9 έξω, 320 → 12, 820 → 52.
    const panelW = popupRef.current?.offsetWidth || 280;
    // Πραγματικό ύψος πίνακα (μεταβλητό: 5–6 εβδομάδες) — με fallback πριν ζωγραφιστεί.
    const panelH = popupRef.current?.offsetHeight || 344;
    const left = Math.max(MARGIN, Math.min(r.left, document.documentElement.clientWidth - panelW - MARGIN));
    const below = cssViewH() - r.bottom - MARGIN;
    // Προτίμηση προς τα κάτω· αν δεν χωράει ολόκληρο, γύρισμα προς τα πάνω, αλλιώς
    // clamp ώστε ο πίνακας να μένει πάντα πλήρως ορατός στην οθόνη.
    let top: number;
    if (below >= panelH) top = r.bottom + GAP;
    else if (r.top - MARGIN > below) top = Math.max(MARGIN, r.top - GAP - panelH);
    else top = Math.max(MARGIN, cssViewH() - panelH - MARGIN);
    setCoords({ top, left });
  };

  useEffect(() => {
    if (!open) return;
    reposition();
    const handler = (e: MouseEvent) => {
      const t = e.target as Node;
      if (ref.current && !ref.current.contains(t) && popupRef.current && !popupRef.current.contains(t)) setOpen(false);
    };
    const onScroll = () => reposition();
    document.addEventListener('mousedown', handler);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    // Οι όψεις χρονιών και μηνών είναι πιο κοντές από τις μέρες: όταν το
    // ημερολόγιο ανοίγει προς τα πάνω, η κάτω του άκρη μένει δίπλα στο πεδίο.
    // Ξαναμετρά μόνο θέση, ποτέ μέγεθος, οπότε δεν γεννά δεύτερη μέτρηση.
    const ro = typeof ResizeObserver !== 'undefined' && popupRef.current ? new ResizeObserver(onScroll) : null;
    if (ro && popupRef.current) ro.observe(popupRef.current);
    return () => {
      document.removeEventListener('mousedown', handler);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      ro?.disconnect();
    };
  }, [open]);

  const fmtDisplay = (d: string) => {
    if (!d) return '';
    return localDay(d).toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const today = athensToday();

  // Ποιος γράφει το όνομα: η ρητή ετικέτα του γονιού, αλλιώς η δική μας. Η τιμή
  // μπαίνει πάντα από πίσω, ώστε το όνομα να λέει και τι ρυθμίζει και τι δείχνει.
  const naming = ariaLabel || label;

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {label && <label style={fieldLabelStyle}><span>{labelWithInfo(label, labelInfo)}</span></label>}
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-disabled={disabled || undefined}
        aria-label={`${naming ? naming + ': ' : ''}${value ? fmtDisplay(value) : placeholder}`}
        onClick={() => !disabled && setOpen(v => !v)}
        onKeyDown={e => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(v => !v); }
          // Ίδιος λόγος με το CustomSelect: το Escape πάνω σε ανοιχτό
          // ημερολόγιο έκλεινε ΚΑΙ το παράθυρο που το φιλοξενεί.
          else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          ...mdInputBase,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          border: `1px solid ${fieldBorderColor(open || focused)}`,
          boxShadow: fieldRing(open || focused),
          padding: '10px 14px',
          // ΤΟ ΔΑΠΕΔΟ ΑΦΗΣ ΚΑΙ ΣΤΗΝ ΗΜΕΡΟΜΗΝΙΑ (29/10/2026). Ο κανόνας του
          // globals.css τεντώνει `input`, `select` και `button`· αυτό είναι `div`
          // με ρόλο κουμπιού και έμενε στο ύψος του γεμίσματος. Το ίδιο ύψος με
          // τα διπλανά πεδία: 36 με ποντίκι, 44 με δάχτυλο.
          minHeight: 'var(--h-md, 36px)',
          userSelect: 'none',
        }}
      >
        <span className="po-field-value" style={{ fontFamily: T.font.sans, fontSize: 14, letterSpacing: 0, color: value ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
          {value ? fmtDisplay(value) : placeholder}
        </span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="var(--text-secondary)" aria-hidden="true">
          <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"/>
        </svg>
      </div>
      {/* ═══ Ο ΡΟΛΟΣ ΠΟΥ ΕΛΕΙΠΕ ΚΑΙ ΤΟΝ ΥΠΟΣΧΟΤΑΝ ΤΟ ΙΔΙΟ ΤΟ ΚΟΥΜΠΙ ══════════
          Το χειριστήριο από πάνω δηλώνει «aria-haspopup="dialog"», δηλαδή
          υπόσχεται στον αναγνώστη οθόνης ότι θα ανοίξει διάλογος. Το αναδυόμενο
          όμως ήταν ΓΥΜΝΟ <div> σε portal: χωρίς ρόλο, χωρίς όνομα. Ο χρήστης
          πατούσε Enter, η οθόνη άλλαζε και δεν ακουγόταν τίποτα — ούτε ότι
          άνοιξε κάτι, ούτε τι είναι.

          `aria-modal="false"` επίτηδες: το ημερολόγιο ΔΕΝ παγιδεύει την εστίαση
          και δεν σκεπάζει τη σελίδα. Δηλώνοντας το αντίθετο θα λέγαμε στον
          αναγνώστη οθόνης να κρύψει ό,τι υπάρχει απ' έξω, ενώ το Tab
          εξακολουθεί να βγαίνει: ψέμα προς την τεχνολογία υποβοήθησης. */}
      {open && createPortal(
        <div ref={popupRef} role="dialog" aria-modal="false" aria-label={appEn ? `Calendar${naming ? ': ' + naming : ''}` : `Ημερολόγιο${naming ? ': ' + naming : ''}`} style={{
          position: 'fixed',
          top: coords.top,
          left: coords.left,
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 10,
          padding: 16,
          zIndex: 2000,
          width: 280,
          boxShadow: 'var(--shadow-lg)',
        }} className="dp-pop">
          <DatePickerPanel value={value} today={today}
            onPick={d => { onChange(d); setOpen(false); }}
            onClear={() => { onChange(''); setOpen(false); }}
            onToday={() => { onChange(today); setOpen(false); }} />
        </div>,
        document.body
      )}
    </div>
  );
}

// ─── Toggle, Google MD3 Switch ───────────────────────────────────────────────
/**
 * Ο ΔΙΑΚΟΠΤΗΣ ΑΛΛΑΖΕ ΤΟ ΙΔΙΟ ΤΟΥ ΤΟ ΟΝΟΜΑ ΚΑΙ ΓΙ᾽ ΑΥΤΟ ΟΙ ΦΟΡΜΕΣ ΦΩΝΑΖΑΝ
 * «ΧΩΡΙΣ».
 *
 * Υπήρχε `labelOff`: το κείμενο δίπλα στον διακόπτη άλλαζε ανάλογα με την
 * κατάσταση. Τρεις κλειστοί διακόπτες στη σειρά διάβαζαν «Χωρίς τηλεχειρισμό ·
 * Χωρίς κάμερες · Χωρίς αυτόματη πόρτα», δηλαδή μια οθόνη που απαριθμεί όσα
 * ΔΕΝ έχει ο χρήστης. Και σε δεκατέσσερα σημεία το κείμενο ήταν σκέτο
 * «Ναι»/«Όχι», δηλαδή έλεγε με λέξεις ακριβώς ό,τι δείχνει ήδη ο δείκτης με τη
 * θέση και το χρώμα του.
 *
 * Υπήρχε και τρίτο, σοβαρότερο: το προσβάσιμο όνομα του διακόπτη ήταν το ίδιο
 * κείμενο, άρα ΑΛΛΑΖΕ με την τιμή. Ένας αναγνώστης οθόνης άκουγε το χειριστήριο
 * να μετονομάζεται κάθε φορά που το πατούσες. Το όνομα ενός χειριστηρίου είναι
 * σταθερό· η κατάσταση λέγεται από το `aria-checked`.
 *
 * Τώρα: το κείμενο είναι το ΟΝΟΜΑ του πράγματος και δεν αλλάζει ποτέ. Όπου το
 * όνομα το γράφει ήδη η ετικέτα από πάνω, ο διακόπτης μένει χωρίς κείμενο και
 * παίρνει `ariaLabel`.
 */
// ΤΟ ΟΝΟΜΑ ΕΙΝΑΙ ΥΠΟΧΡΕΩΤΙΚΟ. Υπήρχε εφεδρικό «Εναλλαγή»: κάθε διακόπτης χωρίς
// `label`/`ariaLabel` ανακοινωνόταν με την ίδια λέξη, δηλαδή δέκα διακόπτες στη
// σειρά ακούγονταν «Εναλλαγή, διακόπτης» δέκα φορές. Ο τύπος ζητά πλέον το ένα
// από τα δύο, ώστε η παράλειψη να είναι σφάλμα μεταγλώττισης, όχι σιωπή.
type ToggleProps = {
  on: boolean;
  onChange: (v: boolean) => void;
} & (
  /** Το όνομα του πράγματος. Σταθερό, ό,τι κι αν είναι η κατάσταση. */
  | { label: string; ariaLabel?: string }
  /** Το όνομα όταν δεν υπάρχει ορατό κείμενο, γιατί το λέει η ετικέτα από πάνω. */
  | { label?: undefined; ariaLabel: string }
);

// ═══ Η ΜΠΑΡΑ ΜΑΖΙΚΩΝ ΕΝΕΡΓΕΙΩΝ ════════════════════════════════════════════
//
// ΗΤΑΝ ΓΡΑΜΜΕΝΗ ΔΥΟ ΦΟΡΕΣ ΣΤΟ ΧΕΡΙ, στις Εκκρεμότητες και στο Χαρτοφυλάκιο και
// είχε ΗΔΗ αποκλίνει σε πέντε σημεία: το σήμα του πλήθους με `borderRadius: T.radius.xs`
// εδώ και `T.radius.pill` εκεί, βάρος 800 έναντι 700, γραμματοσειρά `mono`
// έναντι `num`, εσωτερική απόσταση κουμπιού 4 έναντι 6 και το κλείσιμο άλλοτε
// εικονίδιο και άλλοτε ο χαρακτήρας «✕».
//
// Καμία από αυτές τις διαφορές δεν αποφασίστηκε ποτέ: προέκυψαν επειδή το ίδιο
// πράγμα γράφτηκε δεύτερη φορά. Ο χρήστης που επιλέγει πολλαπλά στη μία οθόνη
// και μετά στην άλλη βλέπει δύο παραλλαγές του ίδιου εργαλείου.
//
// ΤΙ ΚΡΑΤΗΘΗΚΕ ΑΠΟ ΠΟΙΑ. Οι τιμές που βγαίνουν από τα tokens (pill, `num`,
// βάρος 700) και το εικονίδιο αντί για χαρακτήρα, που είναι το μόνο από τα δύο
// που παραμένει σωστό σε κάθε γραμματοσειρά.
export interface BulkAction {
  label: string;
  onClick: () => void;
  /** «accent» για τη δημιουργική ενέργεια, «strong» για την κύρια. */
  tone?: 'default' | 'strong' | 'accent';
}

export function BulkActionBar({ count, countLabel, actions, onClear, minWidth = 480 }: {
  count: number;
  /** Τι μετρήθηκε, ήδη στον σωστό αριθμό: «επιλεγμένα», «όλα επιλεγμένα». */
  countLabel: string;
  actions: BulkAction[];
  onClear: () => void;
  minWidth?: number;
}) {
  const appEn = useAppIsEn();
  const ink = (t: BulkAction['tone']) =>
    t === 'accent' ? 'var(--accent)' : t === 'strong' ? 'var(--text-primary)' : 'var(--text-secondary)';
  const hover = (t: BulkAction['tone']) => (t === 'accent' ? 'var(--accent-soft)' : 'var(--bg-surface)');
  return (
    // `po-bulk`: στο κινητό οι ενέργειες παίρνουν δική τους σειρά και το ✕ μένει δίπλα στο
    // πλήθος (globals.css). Με τρίτη ενέργεια έβγαιναν εκτός οθόνης στα 390.
    <div className="po-bulk" style={{ position: 'fixed', bottom: 'var(--float-bottom)', left: '50%', transform: 'translateX(-50%)', zIndex: 'var(--float-z)', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0, background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: T.radius.modal, boxShadow: 'var(--elev-3)', overflow: 'hidden', minWidth: `min(${minWidth}px, calc(calc(100vw / var(--zoom, 1)) - 24px))`, maxWidth: 'calc(calc(100vw / var(--zoom, 1)) - 24px)' }}>
      <div style={{ padding: '12px 18px', borderRight: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <div style={{ minWidth: 24, height: 26, padding: '0 6px', borderRadius: T.radius.pill, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'var(--accent-text)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{count}</div>
        <span style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', fontFamily: T.font.sans }}>{countLabel}</span>
      </div>
      <div className="po-bulk-acts" style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
        {actions.map((a, i, arr) => (
          <button key={a.label} type="button" onClick={a.onClick}
            style={{ flex: 1, padding: '12px 6px', border: 'none', borderRight: i < arr.length - 1 ? '1px solid var(--border-subtle)' : 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: ink(a.tone), fontWeight: 600, fontSize: 'var(--fs-base)', transition: 'background 0.15s', fontFamily: T.font.sans, whiteSpace: 'nowrap' }}
            onMouseEnter={e => { e.currentTarget.style.background = hover(a.tone); }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
            {a.label}
          </button>
        ))}
      </div>
      {/* Το διαχωριστικό ήταν γραμμένο πάνω στο κουμπί. Μετακόμισε στο περιτύλιγμα,
          ώστε το κουμπί να μείνει το τετράγωνο του IconBtn — δηλαδή στόχος αφής. */}
      <div className="po-bulk-x" style={{ borderLeft: '1px solid var(--border-subtle)', padding: '0 10px', display: 'flex', alignItems: 'center', alignSelf: 'stretch', flexShrink: 0 }}>
        <IconBtn label={appEn ? 'Clear selection' : 'Ακύρωση επιλογής'} onClick={onClear}>
          <svg aria-hidden="true" width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </IconBtn>
      </div>
    </div>
  );
}

/**
 * ΜΟΝΟ Η ΟΨΗ ΤΟΥ ΔΙΑΚΟΠΤΗ, ΧΩΡΙΣ ΚΟΥΜΠΙ.
 *
 * ΓΙΑΤΙ ΞΕΧΩΡΙΣΤΑ. Το `BillsBudget` έχει ρυθμίσεις όπου ΟΛΟΚΛΗΡΗ η κάρτα είναι
 * ο διακόπτης: το `<button>` υπάρχει ήδη και `<button>` μέσα σε `<button>` δεν
 * είναι έγκυρο HTML. Το σχόλιο εκεί το είχε εντοπίσει σωστά και η απάντηση
 * ήταν να ξαναζωγραφιστεί το ελατήριο στο χέρι — δηλαδή δεύτερη εμφάνιση για το
 * ίδιο πράγμα, που αποκλίνει στην πρώτη αλλαγή. Ηδη είχε αποκλίνει: `borderRadius: 20`
 * αντί για το ύψος και δικό της `transition`.
 *
 * Τώρα η όψη ζει ΜΙΑ φορά, εδώ και τη χρησιμοποιούν και οι δύο: το `Toggle`
 * τυλίγοντάς τη σε κουμπί και η κάρτα-διακόπτης σκέτη.
 */
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΔΙΑΣΤΑΣΕΙΣ ΤΟΥ ΔΙΑΚΟΠΤΗ, ΣΕ ΕΝΑ ΣΗΜΕΙΟ
// ─────────────────────────────────────────────────────────────────────────
// Ηταν γραμμένες ΔΥΟ φορές, στο `ToggleTrack` και στο `Toggle`, με τα ίδια
// νούμερα αντιγραμμένα. Οποιος άλλαζε το ένα άφηνε το άλλο πίσω και ο στόχος
// αφής έπαυε να ταιριάζει με το σχήμα που ζωγραφίζεται μέσα του.
//
// ── ΓΙΑΤΙ ΜΕΓΑΛΩΣΕ ────────────────────────────────────────────────────────
// Το μικρό ήταν 36×20. Δίπλα σε πεδία των 40 ζύγιζε σωστά στο χαρτί, αλλά στη
// συσκευή διαβαζόταν σαν διακοσμητικό: ο χρήστης το ανέφερε ρητά. Στα 44×26 ο
// διακόπτης έχει το βάρος μιας πραγματικής επιλογής χωρίς να γίνεται το
// βαρύτερο πράγμα της σειράς.
//
// ── ΓΙΑΤΙ Ο ΔΕΙΚΤΗΣ ΔΕΝ ΑΛΛΑΖΕΙ ΜΕΓΕΘΟΣ ──────────────────────────────────
// Ο δείκτης ΜΙΚΡΑΙΝΕ όταν ο διακόπτης έκλεινε: 16 ανοιχτός, 12 κλειστός. Στο
// ανοιχτό γέμιζε ολόκληρο το ύψος και ακουμπούσε το περίγραμμα· στο κλειστό
// άφηνε κενό. Δηλαδή το ίδιο αντικείμενο φαινόταν κεντραρισμένο στη μία
// κατάσταση και στριμωγμένο στην άλλη — αυτό είναι το «δεν είναι
// κεντραρισμένο» που φάνηκε στην οθόνη.
//
// Ενα μέγεθος, ίδιο κενό δύο εικονοστοιχείων γύρω γύρω· και στις δύο
// καταστάσεις. Αλλάζει μόνο η ΘΕΣΗ, όπως σε κάθε σοβαρό διακόπτη.
// ═══════════════════════════════════════════════════════════════════════════
// ── ΕΝΑ ΜΕΓΕΘΟΣ, ΧΩΡΙΣ ΕΠΙΛΟΓΗ ────────────────────────────────────────────
// Υπήρχαν δύο, «sm» και «md»· η επιλογή γινόταν σε κάθε κλήση ξεχωριστά:
// είκοσι τρία σημεία έγραφαν το ένα, εικοσιένα το άλλο. Δύο διαφορετικοί
// διακόπτες στην ίδια εφαρμογή, χωρίς κανόνα για το πότε ισχύει ποιος —
// δηλαδή το μέγεθος το αποφάσιζε όποιος έγραφε τη γραμμή εκείνη τη μέρα.
//
// Ενα μέγεθος παντού. Η ΠΡΟΠΑΙΔΕΙΑ ΤΟΥ ΤΥΠΟΥ ΕΙΝΑΙ Ο ΦΥΛΑΚΑΣ: η ιδιότητα
// `size` δεν υπάρχει πια, οπότε κανείς δεν μπορεί να ζητήσει άλλο.
export const TOGGLE = { w: 52, h: 30, thumb: 22 } as const;

// ═══ Ο ΔΕΙΚΤΗΣ ΧΑΝΟΤΑΝ ΣΤΙΣ ΟΘΟΝΕΣ ΧΡΗΜΑΤΩΝ (16/12/2026) ══════════════════
// Φωτογραφημένο στην παραγωγή, στο «Αμοιβή μεσίτη» του Δανείου: άδεια πίλλα
// και μια γκρι γραμμή στην κορυφή της. Ο δείκτης είχε `box-shadow:
// var(--elev-1)` στο ενσωματωμένο στυλ και το `.ds-money` του globals.css
// ισιώνει ΚΑΘΕ στοιχείο με `[style*="var(--elev-1)"]` σε ενότητα: `background:
// none !important`, χωρίς σκιά, με κανόνα μελανιού από πάνω. Ο δείκτης
// διαβαζόταν ως κάρτα· έμενε διάφανος και η «γραμμή» ήταν ο κανόνας της
// ενότητας. Ετσι έσβηνε σε κάθε οθόνη χρημάτων (Δάνειο, Προϋπολογισμός).
//
// Ο δείκτης δεν έχει πια σκιά: το χρώμα του και το περίγραμμα της ράγας τον
// ξεχωρίζουν και στα δύο θέματα. Και κάθεται με flex μέσα στη ράγα, χωρίς
// `top: 50%` και μετατόπιση, ώστε η θέση του να μην εξαρτάται από τίποτα
// άλλο. Ο φύλακας είναι το `scripts/e2e-control-align.mjs`: κάθε
// `role="switch"` πρέπει να έχει ορατό, γεμάτο δείκτη.
export function ToggleTrack({ on }: { on: boolean }) {
  const { w, h, thumb } = TOGGLE;
  // Η διαδρομή του δείκτη: η ράγα μείον το περίγραμμα (2+2), το κενό (2+2)
  // και ο ίδιος ο δείκτης.
  const travel = w - 8 - thumb;
  return (
    <span data-switch-track style={{
      display: 'flex', alignItems: 'center',
      width: w, height: h, borderRadius: h, padding: 2,
      // Μελάνι, όχι μπλε: ο διακόπτης δεν είναι η κύρια ενέργεια (κύμα 1, 21/12/2026).
      background: on ? 'var(--text-primary)' : 'transparent',
      border: `2px solid ${on ? 'var(--text-primary)' : 'var(--border-control)'}`,
      boxSizing: 'border-box', flexShrink: 0,
      transition: 'background-color 0.2s, border-color 0.2s',
    }}>
      <span data-switch-knob style={{
        display: 'block', flex: 'none',
        width: thumb, height: thumb,
        borderRadius: T.radius.pill,
        backgroundColor: on ? 'var(--bg-surface)' : 'var(--text-secondary)',
        transform: `translateX(${on ? travel : 0}px)`,
        transition: 'background-color 0.2s cubic-bezier(0.2,0,0,1), transform 0.2s cubic-bezier(0.2,0,0,1)',
      }}/>
    </span>
  );
}

export function Toggle({ on, onChange, label, ariaLabel }: ToggleProps) {
  const { w, h } = TOGGLE;
  // ═══ Ο ΣΤΟΧΟΣ ΑΦΗΣ ΕΙΝΑΙ 44, Η ΟΨΗ ΜΕΝΕΙ ΟΠΩΣ ΗΤΑΝ ══════════════════════
  //
  // Το κουμπί ΗΤΑΝ το ίδιο το ορατό ελατήριο: 52×32 στο κανονικό μέγεθος και
  // 36×20 στο μικρό. Δηλαδή ο στόχος αφής ήταν 32 και 20 εικονοστοιχεία σε ύψος,
  // ενώ το ελάχιστο αξιόπιστο με δάχτυλο είναι 44. Το μικρό μέγεθος ζει ακριβώς
  // εκεί που πονάει: στη στήλη των ειδοποιήσεων, όπου δέκα διακόπτες στοιβάζονται
  // ο ένας κάτω από τον άλλο και η αστοχία πατά τον διπλανό.
  //
  // Η περιοχή που δέχεται το δάχτυλο μεγαλώνει, η εικόνα όχι.
  // ═══ ΤΟ ΚΟΥΜΠΙ ΕΧΕΙ ΤΟ ΣΧΗΜΑ ΤΟΥ ΕΛΑΤΗΡΙΟΥ (21/10/2026) ═══════════════
  // Ηταν κουτί 44×44 με το ελατήριο ζωγραφισμένο μέσα του, οπότε το δαχτυλίδι
  // εστίασης έβγαινε τετράγωνο γύρω από στρογγυλό διακόπτη. Τώρα το κουμπί
  // είναι όσο το ελατήριο με την ακτίνα του· τα 44 της αφής τα δίνει το
  // ψευδοστοιχείο του `.po-box`, όπως σε κάθε άλλο σχήμα της εφαρμογής. Το
  // δαχτυλίδι είναι το κοινό του `.po-box:focus-visible` και ακολουθεί την
  // ακτίνα· μετά από πάτημα με ποντίκι ή δάχτυλο δεν μένει τίποτα.
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, userSelect: 'none' }}>
      <button
        type="button"
        role="switch"
        className="po-box"
        aria-checked={on}
        aria-label={label || ariaLabel}
        onClick={() => onChange(!on)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange(!on); } }}
        style={{
          width: w, height: h, borderRadius: h,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          background: 'transparent', border: 'none', padding: 0,
          flexShrink: 0, cursor: 'pointer',
        }}
      >
        <ToggleTrack on={on} />
      </button>
      {/* ΤΟ ΑΝΟΙΧΤΟ ΔΕΝ ΕΙΝΑΙ ΠΡΑΣΙΝΟ. Το ίδιο το primitive έβαφε το «Ναι» με το
          σημασιολογικό πράσινο — μέσα στο κοινό component, δηλαδή σε κάθε
          διακόπτη της εφαρμογής. Το «εισπράττεται μέσω τράπεζας» δεν είναι
          επιτυχία και το «όχι, μετρητά» δεν είναι αποτυχία· είναι δύο νόμιμες
          επιλογές. Η κατάσταση φαίνεται ήδη από τη ΘΕΣΗ του δείκτη· η ένταση
          του κειμένου αρκεί για να ξεχωρίσει το ενεργό. */}
      {label && (
        // ΤΟ ΒΑΡΟΣ ΜΕΝΕΙ ΣΤΑΘΕΡΟ (21/10/2026). Με 600 στο ανοιχτό η ετικέτα
        // φάρδαινε και ό,τι ακολουθούσε στη σειρά μετακινούνταν σε κάθε πάτημα.
        // Την κατάσταση τη λέει ο διακόπτης· το κείμενο αλλάζει μόνο χρώμα.
        <span style={{ fontFamily: T.font.sans, fontSize: 14, color: on ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: 500, letterSpacing: '0.25px', transition: 'color 0.15s' }}>
          {label}
        </span>
      )}
    </span>
  );
}

// ─── Text Input ───────────────────────────────────────────────────────────────
interface TextInputProps {
  /**
   * Η επεξήγηση, πίσω από την κουκκίδα της ετικέτας.
   *
   * ΥΠΗΡΧΕ ΜΟΝΟ ΣΕ ΔΥΟ ΑΠΟ ΤΑ ΠΕΝΤΕ ΠΕΔΙΑ και το αποτέλεσμα φαινόταν στις
   * φόρμες: όποιο πεδίο δεν μπορούσε να κρύψει την εξήγησή του, την τύπωνε ως
   * μόνιμη παράγραφο από κάτω. Δύο ιδιώματα για το ίδιο πράγμα, δίπλα δίπλα.
   */
  labelInfo?: ReactNode;
  label?: string;
  // Όπως στο NumberInput: `ariaLabel` όταν δεν υπάρχει ορατή ετικέτα, `id`
  // όταν την ετικέτα τη γράφει ο γονιός και θέλει να συνδεθεί με `htmlFor`.
  ariaLabel?: string;
  id?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /**
   * Ο τύπος του πεδίου, ΧΩΡΙΣ 'date'.
   *
   * Ηταν `string`. Ενα `type="date"` που θα περνούσε από εδώ θα απέδιδε το
   * ημερολόγιο του ΠΕΡΙΗΓΗΤΗ: αγγλικά ονόματα ημερών και, το σοβαρό, σειρά
   * ημέρας και μήνα που ορίζει η γλώσσα του και όχι η εφαρμογή. Η γραμμή
   * «08/09/2026» δεν λέει καν αν εννοεί 8 Σεπτεμβρίου ή 9 Αυγούστου.
   *
   * Ο τύπος το κάνει ΑΔΥΝΑΤΟ, αντί να το απαγορεύει φύλακας εκ των υστέρων. Οι
   * ημερομηνίες περνούν από τον DatePicker αυτού του αρχείου.
   */
  type?: 'text' | 'email' | 'tel' | 'url' | 'search' | 'number' | 'password';
  disabled?: boolean;
  prefix?: ReactNode;
  suffix?: ReactNode;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  /**
   * ΚΩΔΙΚΟΣ ΠΟΥ ΔΙΑΒΑΖΕΤΑΙ ΧΑΡΑΚΤΗΡΑ ΧΑΡΑΚΤΗΡΑ: ΑΦΜ, ΑΤΑΚ, ΑΜΑ, αριθμός
   * παροχής ή συμβολαίου. Η ίδια γραμματοσειρά με το `TT.mono`, ποτέ για ποσά:
   * τα ποσά γράφονται στο NumberInput, σε Inter με ψηφία ίσου πλάτους.
   */
  mono?: boolean;
  /**
   * ΚΩΔΙΚΟΣ ΠΟΥ ΠΡΕΠΕΙ ΝΑ ΧΩΡΑ ΟΛΟΚΛΗΡΟΣ (μόνο με `mono`): τόσοι χαρακτήρες
   * φαίνονται χωρίς κόψιμο σε κάθε πλάτος. Η γραμματοσειρά ΔΕΝ μικραίνει: σε
   * συσκευή αφής τα πεδία μένουν 16px (globals.css, αλλιώς το iOS ζουμάρει στην
   * εστίαση). Αντί γι' αυτό το πεδίο γίνεται φαρδύτερο και σμικρύνεται οπτικά
   * (`scale`) ώσπου να χωρά στο κουτί του. Πρώτη χρήση: το κλειδί ΑΑΔΕ των 32
   * χαρακτήρων στα 320 (MydataConnect, αξιολόγηση 11/12/2026).
   */
  fitChars?: number;
  /** Το πληκτρολόγιο της αφής: «numeric» για κωδικούς που είναι μόνο ψηφία. */
  inputMode?: 'text' | 'numeric' | 'decimal' | 'tel' | 'email' | 'url' | 'search';
  /**
   * ΜΙΚΡΟΦΩΝΟ ΜΕΣΑ ΣΤΟ ΠΕΔΙΟ, για ελεύθερο κείμενο που λέγεται φυσικά:
   * περιγραφές, σημειώσεις, αναζητήσεις. Ποτέ σε ποσά, ημερομηνίες, ΑΦΜ ή
   * ΑΤΑΚ: εκεί ένα ψηφίο που ακούστηκε λάθος είναι λάθος δήλωση.
   */
  dictation?: boolean;
  /**
   * Για τον διαχειριστή κωδικών του φυλλομετρητή (π.χ. «username»,
   * «current-password»). Ο χρήστης αποφασίζει αν θα θυμάται· εμείς δεν
   * αποθηκεύουμε τίποτα (myDATA, Ε2).
   */
  autoComplete?: string;
  name?: string;
}

// ΤΑ HOOKS ΤΗΣ ΥΠΑΓΟΡΕΥΣΗΣ ΤΡΕΧΟΥΝ ΜΟΝΟ ΟΠΟΥ ΖΗΤΗΘΗΚΕ. Τα περισσότερα πεδία
// της εφαρμογής δεν έχουν μικρόφωνο· δεν πληρώνουν ακροατή, κατάσταση ζωντανής
// περιοχής και effect ανά πεδίο για κάτι που δεν δείχνουν.
/** Η εσωτερική απόσταση του πεδίου με `fitChars`: λίγο στενότερη, για να χωρά ο κωδικός. */
const FIT_PAD = 10;

export function TextInput(props: TextInputProps) {
  return props.dictation ? <DictatedTextInput {...props} /> : <TextInputView {...props} />;
}

function DictatedTextInput(props: TextInputProps) {
  const fieldRef = useRef<HTMLInputElement | null>(null);
  const getField = useCallback(() => fieldRef.current, []);
  const mic = useMicField({ value: props.value, onChange: props.onChange, getField, enabled: !props.disabled });
  return <TextInputView {...props} fieldRef={fieldRef} mic={mic} />;
}

function TextInputView({ label, labelInfo, ariaLabel, id, value, onChange, placeholder, type='text', disabled, prefix, suffix, onKeyDown, mono, fitChars, inputMode, autoComplete, name, fieldRef, mic }: TextInputProps & { fieldRef?: React.Ref<HTMLInputElement>; mic?: MicField }) {
  const [focused, setFocused] = useState(false);
  const autoId = useId();
  const inputId = id ?? autoId;
  const fit = mono && fitChars && !prefix && !suffix && !mic?.button ? fitChars : 0;
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState(1);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const input = box?.querySelector('input');
    if (!fit || !box || !input) return;
    // Ισοπλατής γραμματοσειρά: κάθε χαρακτήρας (και κάθε τελεία κωδικού) 0,6em.
    const measure = () => {
      const fs = parseFloat(getComputedStyle(input).fontSize) || 14;
      const need = fit * 0.61 * fs + 2 * FIT_PAD + 2;
      setFitScale(Math.min(1, Math.floor((box.clientWidth / need) * 100) / 100));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [fit]);
  return (
    <div>
      {label && <label htmlFor={inputId} style={fieldLabelStyle}><span>{labelWithInfo(label, labelInfo)}</span></label>}
      <div ref={boxRef} className="po-field-box" style={{
        display: 'flex', alignItems: 'center',
        background: 'var(--bg-surface)',
        border: `1px solid ${fieldBorderColor(focused)}`,
        boxShadow: fieldRing(focused),
        borderRadius: FIELD_RADIUS,
        // ΤΟ ΜΙΚΡΟΦΩΝΟ ΔΕΝ ΚΟΒΕΤΑΙ. Ο στόχος του είναι 44 και το κουτί 44 με
        // περίγραμμα (40 με ποντίκι): το `overflow: hidden` έκοβε 1 ως 3
        // εικονοστοιχεία πάνω και κάτω (e2e-rendered). Το κόψιμο υπάρχει μόνο για
        // τις γωνίες του προθέματος και του επιθέματος· χωρίς αυτά δεν χρειάζεται,
        // και ο ορατός κύκλος των 32 μένει έτσι κι αλλιώς μέσα στο κουτί.
        overflow: mic?.button && !prefix && !suffix ? 'visible' : 'hidden',
        transition: 'border-color 0.15s, box-shadow 0.15s',
        opacity: disabled ? 0.5 : 1,
        height: FIELD_HEIGHT,
      }}>
        {prefix && (
          <div style={{ padding: '0 12px', color: 'var(--text-secondary)', fontFamily: T.font.sans, fontSize: 14, background: 'var(--bg-elevated)', alignSelf: 'stretch', display: 'flex', alignItems: 'center', borderRight: '1px solid var(--border-subtle)', flexShrink: 0 }}>
            {prefix}
          </div>
        )}
        {/* ΤΟ ΔΑΠΕΔΟ ΑΦΗΣ ΤΩΝ 44 ΕΦΑΡΜΟΖΟΤΑΝ ΔΥΟ ΦΟΡΕΣ ΚΑΙ Η ΔΕΥΤΕΡΗ ΕΚΟΒΕ.
            Το περίβλημα είναι ΗΔΗ 44 ψηλό με `box-sizing: border-box`, οπότε
            μέσα του μένουν 42. Ο καθολικός κανόνας του globals.css έδινε στο
            ίδιο το `input` κι άλλα 44: δύο εικονοστοιχεία παραπάνω, που το
            `overflow: hidden` του περιβλήματος έκοβε — ένα πάνω, ένα κάτω.
            Ο σαρωτής το ανέφερε σε τρία πλάτη ως «κόβεται 1px».

            Η κλάση `po-field-inner` υπάρχει ακριβώς γι' αυτό: εξαιρεί από το
            δάπεδο τα πεδία που ζουν μέσα σε στόχο ο οποίος το τηρεί ήδη.
            Ο στόχος αφής ΔΕΝ μικραίνει: μένει το περίβλημα των 44. */}
        <input
          ref={fieldRef}
          className="po-field-inner"
          id={inputId}
          aria-label={label ? undefined : ariaLabel}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          name={name}
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            padding: fit ? `10px ${FIT_PAD}px` : '10px 14px',
            color: 'var(--text-primary)',
            fontFamily: mono ? T.font.mono : T.font.sans,
            fontSize: 14,
            ...(fit && fitScale < 1 ? { flex: 'none', width: `${100 / fitScale}%`, transform: `scale(${fitScale})`, transformOrigin: 'left center' } : {}),
            letterSpacing: 0,
            minWidth: 0,
          }}
        />
        {mic?.button}
        {suffix && (
          <div style={{ padding: '0 12px', color: 'var(--text-secondary)', fontFamily: T.font.sans, fontSize: 14, background: 'var(--bg-elevated)', alignSelf: 'stretch', display: 'flex', alignItems: 'center', borderLeft: '1px solid var(--border-subtle)', flexShrink: 0 }}>
            {suffix}
          </div>
        )}
      </div>
      {mic?.note}
    </div>
  );
}

// ─── Textarea ─────────────────────────────────────────────────────────────────
// Ενα ύψος γραμμής κειμένου του πεδίου· από εδώ βγαίνει και το ελάχιστο ύψος
// της αυτόματης ανάπτυξης, ώστε «δύο γραμμές» να σημαίνει δύο γραμμές.
const TEXTAREA_LINE = 20;
const TEXTAREA_CHROME = 22; // γέμισμα 10+10 και περίγραμμα 1+1

type TextareaProps = {
  label?: string; labelInfo?: ReactNode; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number;
  /** Μικρόφωνο πάνω δεξιά μέσα στο πεδίο (δες το `TextInput`). */
  dictation?: boolean;
  /**
   * ΤΟ ΠΕΔΙΟ ΜΕΓΑΛΩΝΕΙ ΜΕ ΤΟ ΚΕΙΜΕΝΟ ΤΟΥ. Ξεκινά από `rows` γραμμές και
   * ψηλώνει ως 200, μετά κυλά. Μια σημείωση που διάβασε η σάρωση φαίνεται
   * ολόκληρη αντί να κόβεται σε μονόγραμμο πεδίο. Οπου ο περιηγητής δεν ξέρει
   * το `field-sizing`, μένει το σταθερό ύψος των `rows` με λαβή αλλαγής ύψους.
   */
  autoGrow?: boolean;
};

export function Textarea(props: TextareaProps) {
  return props.dictation ? <DictatedTextarea {...props} /> : <TextareaView {...props} />;
}

function DictatedTextarea(props: TextareaProps) {
  const fieldRef = useRef<HTMLTextAreaElement | null>(null);
  const getField = useCallback(() => fieldRef.current, []);
  const mic = useMicField({ value: props.value, onChange: props.onChange, multiline: true, getField });
  return <TextareaView {...props} fieldRef={fieldRef} mic={mic} />;
}

function TextareaView({ label, labelInfo, value, onChange, placeholder, rows = 3, autoGrow, fieldRef, mic }: TextareaProps & { fieldRef?: React.Ref<HTMLTextAreaElement>; mic?: MicField }) {
  const [focused, setFocused] = useState(false);
  const inputId = useId();
  // Η ανάπτυξη ζει στην κλάση `.po-autogrow` (globals.css), γιατί μόνο εκεί
  // υπάρχει `@supports`: η λαβή αλλαγής ύψους μένει μόνο όπου δεν ψηλώνει μόνο του.
  const grow: React.CSSProperties = autoGrow
    ? { minHeight: rows * TEXTAREA_LINE + TEXTAREA_CHROME }
    : { minHeight: 80, resize: 'vertical' };
  return (
    <div>
      {label && <label htmlFor={inputId} style={fieldLabelStyle}><span>{labelWithInfo(label, labelInfo)}</span></label>}
      <div className="po-dictate" data-mic={mic?.supported ? 'multi' : undefined}>
      <textarea
        ref={fieldRef}
        id={inputId}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className={autoGrow ? 'po-autogrow' : undefined}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: '100%',
          background: 'var(--bg-surface)',
          border: `1px solid ${fieldBorderColor(focused)}`,
          boxShadow: fieldRing(focused),
          borderRadius: FIELD_RADIUS,
          padding: '10px 14px',
          color: 'var(--text-primary)',
          fontFamily: T.font.sans,
          fontSize: 14,
          letterSpacing: 0,
          boxSizing: 'border-box',
          outline: 'none',
          ...grow,
          transition: 'border-color 0.15s, box-shadow 0.15s',
          lineHeight: `${TEXTAREA_LINE}px`,
        }}
      />
      {mic?.button}
      </div>
      {mic?.note}
    </div>
  );
}

// ─── Service By Selector ──────────────────────────────────────────────────────
type ServiceBy = 'owner' | 'tenant' | 'split';
const SB_LABELS: Record<ServiceBy, string> = { owner: 'Ιδιοκτήτης', tenant: 'Ενοικιαστής', split: 'Μισά-μισά' };
const SB_COLORS: Record<ServiceBy, string> = { owner: 'var(--warning)', tenant: 'var(--positive)', split: 'var(--accent)' };

export function ServiceBySelect({ label, value, onChange, labels }: { label: string; value: ServiceBy; onChange: (v: ServiceBy) => void;
  /** Τα ονόματα των τριών επιλογών σε άλλη γλώσσα· χωρίς αυτά, τα ελληνικά. */
  labels?: Record<string, string> }) {
  return (
    <div>
      <label style={fieldLabelStyle}>{label}</label>
      <div style={{ display: 'flex', gap: 4 }}>
        {(['owner', 'tenant', 'split'] as ServiceBy[]).map(v => (
          <button
            key={v}
            onClick={() => onChange(v)}
            style={{
              flex: 1,
              height: T.h.md,
              fontFamily: T.font.sans,
              fontSize: 'var(--fs-base)',
              fontWeight: 500,
              letterSpacing: '0.1px',
              cursor: 'pointer',
              borderRadius: T.radius.pill,
              border: `1px solid ${value === v ? SB_COLORS[v] : 'var(--border-default)'}`,
              background: value === v ? `var(--accent-dim)` : 'transparent',
              color: value === v ? SB_COLORS[v] : 'var(--text-secondary)',
              transition: 'background-color 0.15s, border-color 0.15s, color 0.15s, box-shadow 0.15s, transform 0.15s, opacity 0.15s',
            }}
          >
            {labels?.[v] ?? SB_LABELS[v]}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Frequency Select ─────────────────────────────────────────────────────────
export const FREQ_OPTIONS = [
  { value: '', label: 'Χωρίς' },
  { value: 'monthly', label: 'Μηνιαία' },
  { value: 'quarterly', label: 'Τριμηνιαία' },
  { value: 'biannual', label: 'Εξαμηνιαία' },
  { value: 'annual', label: 'Ετήσια' },
];

// ─── Segment Control, Google Tabs style ─────────────────────────────────────
interface SegmentOption { value: string; label: string; }

/**
 * ═══ Ο ΤΜΗΜΑΤΙΚΟΣ ΕΠΙΛΟΓΕΑΣ ΛΕΕΙ ΠΟΙΟ ΤΜΗΜΑ ΕΙΝΑΙ ΕΝΕΡΓΟ ═══════════════════
 * ΤΙ ΕΛΕΙΠΕ. Η επιλεγμένη κατάσταση φαινόταν ΜΟΝΟ με χρώμα: κανένα
 * `aria-pressed`, κανένα `aria-selected`, κανένας ρόλος ομάδας. Ο χρήστης
 * αναγνώστη οθόνης άκουγε δύο κουμπιά, «Μήνας» και «Έτος» και δεν είχε κανέναν
 * τρόπο να μάθει ποιο από τα δύο ισχύει — ούτε καν ότι είναι εναλλακτικά.
 *
 * ΓΙΑΤΙ `aria-pressed` ΚΑΙ ΟΧΙ `role="radio"`. Το radiogroup φέρνει μαζί του
 * σύμβαση πλοήγησης με βέλη και ΜΙΑ στάση Tab για όλη την ομάδα· τα δύο άλλα
 * τμηματικά χειριστήρια του προϊόντος (εποχικότητα, κύκλος χρέωσης) είναι ήδη
 * κουμπιά με `aria-pressed` και μία διεπαφή με δύο συμβάσεις για το ίδιο
 * σχήμα είναι χειρότερη από μία ατελή. Ένα ιδίωμα ανά στοιχείο.
 */
export function SegmentControl({ options, value, onChange, ariaLabel }: { options: SegmentOption[]; value: string; onChange: (v: string) => void; ariaLabel?: string }) {
  // ══ ΛΕΠΤΟ ΠΕΡΙΤΥΛΙΓΜΑ ΤΟΥ `Segmented` (αξιολόγηση σχεδίασης 3, 23/11/2026) ══
  // Ηταν δεύτερη υλοποίηση της ίδιας ράγας, με δική της επιφάνεια και δικό της
  // γέμισμα: η Συνδρομή έδειχνε άλλο σχήμα από το Ημερολόγιο δίπλα. Η όψη ζει
  // πια σε ένα σημείο (`.po-segmented`), με τη ράγα βυθισμένη και το ενεργό
  // σηκωμένο, όπως το είχε ήδη η μπάρα φακών του δανείου. Εδώ μένει μόνο το
  // συμβόλαιο που ξέρουν οι καλούντες.
  return <Segmented fill label={ariaLabel ?? ''} value={value} onChange={onChange} options={options} />;
}
