'use client';

// ═══════════════════════════════════════════════════════════════════════════
// PROPERWISE, Theme.tsx (Κοινά Components Σχεδίασης v1.0)
// ─────────────────────────────────────────────────────────────────────────
// Τα δομικά στοιχεία που ήδη χρησιμοποιούν τα Bills tabs, εξαγμένα σε ΕΝΑ
// αρχείο ώστε ΟΛΑ τα tabs (Επισκόπηση, Δαπάνες, Ημερολόγιο, Ενοικιαστής,
// Αποδόσεις, Δάνειο, Απογραφή, Checklist, Επαφές) να τα εισάγουν από εδώ.
//
// Χρήση σε οποιοδήποτε tab:
//   import { T, fe, Card, SecHdr, KPIGrid, Badge, InfoBanner } from '@/components/Theme';
//
// Πηγή αλήθειας για τα tokens (χρώματα/κενά/ακτίνες) είναι το app/globals.css
// (Google Material Design 3). Εδώ δεν ορίζουμε χρώματα, μόνο τα καταναλώνουμε
// μέσω των σημασιολογικών μεταβλητών (--accent, --info, --positive, --warning,
// --negative, --bg-*, --text-*, --border-*).
// ═══════════════════════════════════════════════════════════════════════════

import { ReactNode, CSSProperties, type MouseEvent, useState, useEffect, useId, useContext } from 'react';

// Τα tokens ζουν σε module ΧΩΡΙΣ React (components/tokens.ts) ώστε να μπορεί να
// τα εισάγει και Server Component. Εδώ ξανα-εξάγονται αυτούσια, ώστε τα ~600
// σημεία που γράφουν `from '@/components/Theme'` να μη χρειαστεί να αλλάξουν.
export { T, TT, formGrid, fieldRow, fixedCols, tileGrid, tileRow, fe, feAuto, feRate, feCompact, feWhole, fp, feOr, fpOr, DASH, fn, fd, fdOr, fdLong, localDay, histInputStyle, ABSENT, ABSENT_DATE, ABSENT_SHORT, grUpper } from './tokens';
export type { Tone } from './tokens';
import { T, TT, isBlankMetric, type Tone } from './tokens';
import { hy } from './Hyphen';
import { GlueTail } from './TextGlue';

// Τα στοιχεία του κρίσιμου μονοπατιού ζουν στο ThemeCore.tsx (δες εκεί γιατί)
// και ξαναεξάγονται εδώ αυτούσια.
export { quietFocus, OVERLAY_BASE_Z, ABOVE_ASSISTANT_Z, isOverlayOpen, lockScroll, useOverlayShell, CloseButton, MODAL_WIDTH, Modal, pressable, Btn, IconBtn, ChipToggle, Segmented, LinkBtn } from './ThemeCore';
export type { ModalSize } from './ThemeCore';
import { useOverlayShell, CloseButton, MODAL_WIDTH, Btn, InSurface, FlatCards, type ModalSize } from './ThemeCore';

// ═══ RuntimeImg, η εικόνα που ΔΕΝ υπάρχει τη στιγμή του build ════════════
//
// ΤΙ ΖΗΤΑΕΙ Ο ΚΑΝΟΝΑΣ ΚΑΙ ΤΙ ΕΙΝΑΙ ΣΩΣΤΟ. Το `@next/next/no-img-element` έβγαζε
// δεκαεννιά προειδοποιήσεις και προτείνει το `next/image`. Ο λόγος του είναι
// πραγματικός: μια ασυμπίεστη εικόνα κοστίζει LCP και δεδομένα κινητού. Η
// πρότασή του όμως δεν εφαρμόζεται εδώ, γιατί καμία από τις δεκαεννιά δεν
// υπάρχει τη στιγμή του build:
//
//   · σαρωμένο έγγραφο και προεπισκόπηση φωτογραφίας — `data:` URL από την
//     κάμερα του χρήστη. Ο βελτιστοποιητής του Next ΠΕΤΑΕΙ σε `data:`.
//   · λογότυπο επιχείρησης, άβαταρ επαφής, φωτογραφία αντικειμένου, φωτογραφία
//     βλάβης — υπογεγραμμένα URL του Supabase Storage, με υποδοχέα που αλλάζει
//     ανά εγκατάσταση. Θα ζητούσαν `remotePatterns` για κάθε έργο ξεχωριστά.
//   · κωδικός QR — φτιάχνεται στον περιηγητή ως `data:` — είναι ήδη το
//     μικρότερο δυνατό αρχείο. Βελτιστοποίηση δεν έχει τι να αφαιρέσει.
//
// ΤΟ ΣΥΣΤΑΤΙΚΟ ΔΕΝ ΣΩΠΑΙΝΕΙ ΤΟΝ ΚΑΝΟΝΑ, ΤΟΝ ΕΚΤΕΛΕΙ. Ο,τι από το `next/image`
// ΙΣΧΥΕΙ για εικόνα χρόνου εκτέλεσης μπαίνει εδώ, μία φορά, για όλες: οκνηρή
// φόρτωση (καμία εικόνα εκτός οθόνης δεν κατεβαίνει), ασύγχρονη αποκωδικοποίηση
// (η αποκωδικοποίηση δεν μπλοκάρει το νήμα που ζωγραφίζει) και `alt` που ΔΕΝ
// έχει προεπιλογή, ώστε η κενή περίπτωση να γράφεται ρητά ως διακοσμητική.
// Πριν, καμία από τις δεκαεννιά δεν είχε τίποτα από τα τρία.
//
// Και μένει ΕΝΑ σημείο: αν αύριο μπει πάροχος εικόνας ή placeholder θολώματος,
// μπαίνει εδώ και τον παίρνουν και οι δεκαεννιά. Ο κανόνας μένει αναμμένος για
// κάθε ΝΕΟ σκέτο `<img>` που θα γραφτεί κατά λάθος.
export function RuntimeImg(
  { src, alt, className, style, width, height, onClick, title }:
  { src: string; alt: string; className?: string; style?: CSSProperties; width?: number; height?: number; onClick?: (e: MouseEvent<HTMLImageElement>) => void; title?: string },
) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- δες την εξήγηση από πάνω: εικόνα χρόνου εκτέλεσης, `data:`/Storage, που το next/image δεν μπορεί να επεξεργαστεί
    <img src={src} alt={alt} className={className} style={style} width={width} height={height}
      onClick={onClick} title={title} loading="lazy" decoding="async" />
  );
}

// ═══ Skeleton, placeholder φόρτωσης (αντικαθιστά τα «Φόρτωση…») ══════════
//
// ΚΑΙ ΓΙΑ ΟΛΟΚΛΗΡΗ ΕΝΟΤΗΤΑ («Πιο απλό, 3», 30/11/2026). Με `rows` γίνεται
// στοίβα από γραμμές στο ύψος `h`, με `role="status"` και όνομα για τον
// αναγνώστη οθόνης: η θέση των «Φόρτωση…» και των κύκλων που γύριζαν στις
// κύριες οθόνες. Ενα σχήμα φόρτωσης σε όλη την εφαρμογή.
export function Skeleton({ w = '100%', h = 14, r = 8, style, rows, label = 'Φόρτωση' }: {
  w?: number | string; h?: number | string; r?: number; style?: CSSProperties;
  /** Πόσες γραμμές, για ενότητα που φορτώνει ολόκληρη. */
  rows?: number;
  /** Το όνομα της στοίβας για τον αναγνώστη οθόνης. */
  label?: string;
}) {
  if (rows) return (
    <div role="status" aria-label={label} style={{ display: 'grid', gap: T.sp.sm, ...style }}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton" style={{ width: i === rows - 1 && rows > 1 ? '60%' : w, height: h, borderRadius: r }} />
      ))}
    </div>
  );
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: r, ...style }} />;
}

// ═══ SkeletonKPIs, σειρά από skeleton κάρτες μετρικών ═════════════════════
// ΙΔΙΟ ΠΛΕΓΜΑ ΜΕ ΤΗΝ ΠΡΑΓΜΑΤΙΚΗ ΣΕΙΡΑ, ΟΧΙ ΔΕΥΤΕΡΟ. Ο σκελετός είχε δικό του
// `auto-fit`: στα 430 έβγαζε τρία πλακίδια ως 2+1, με το τρίτο μισό και τρύπα
// δεξιά του, ενώ η σειρά που αντικαθιστά βγάζει το τελευταίο σε ΟΛΟ το πλάτος
// (ο κανόνας `.kpi-row > :last-child:nth-child(odd)`). Δηλαδή η οθόνη άλλαζε
// σχήμα τη στιγμή που έφταναν τα δεδομένα. Με την ίδια κλάση, ο σκελετός είναι
// το περίγραμμα εκείνου που έρχεται και όχι μια δεύτερη διάταξη.
// ΚΑΙ ΤΟ ΠΛΗΘΟΣ ΣΤΗΛΩΝ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟΝ ΙΔΙΟ ΚΑΝΟΝΑ. Με το `auto-fit` στο inline,
// ο σκελετός ξαναέβρισκε τρόπο να διαφέρει: πάνω από τα 1.280 η πραγματική σειρά
// βάζει ΟΛΑ τα πλακίδια σε μία γραμμή και ο σκελετός έβγαζε όσα χωρούσαν σε 150.
// Τα ίδια τέσσερα σκαλιά, από την ίδια συνάρτηση, για τα δύο.
export function SkeletonKPIs({ n = 4 }: { n?: number }) {
  const step = (cap: number) => {
    for (let d = Math.min(n, cap); d >= 2; d--) if (n % d === 0) return d;
    for (let d = Math.min(n, cap); d >= 2; d--) if (n % d !== 1) return d;
    return 1;
  };
  return (
    <div className="kpi-row kpi-grid" style={{ display: 'grid', gap: 10, marginBottom: 16, '--kpi-xl': n, '--kpi-lg': step(5), '--kpi-md': step(3), '--kpi-sm': Math.min(n, 2) } as CSSProperties}>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="kpi-card" style={{ pointerEvents: 'none' }}>
          <Skeleton w={70} h={9} style={{ marginBottom: 12 }} />
          <Skeleton w={90} h={20} />
        </div>
      ))}
    </div>
  );
}

// ═══ Spinner, κυκλικός δείκτης φόρτωσης (Google style) ════════════════════
export function Spinner({ size = 22, label }: { size?: number; label?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: 40 }}>
      <div style={{ width: size, height: size, borderRadius: T.radius.pill, border: `${Math.max(2, size / 12)}px solid var(--border-subtle)`, borderTopColor: 'var(--text-secondary)', animation: 'spin 0.7s linear infinite' }} />
      {label && <span style={{ ...TT.bodySm, color: 'var(--text-tertiary)' }}>{label}</span>}
    </div>
  );
}

// ── Σημασιολογικοί τόνοι, ρόλοι, όχι αυθαίρετα χρώματα ────────────────────
const toneVars = (tone: Tone) => {
  if (tone === 'neutral')
    return { color: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-subtle)' };
  // ΤΟ «accent» ΣΕ ΣΗΜΑ ΕΙΝΑΙ ΕΜΦΑΣΗ, ΟΧΙ ΜΠΛΕ (αισθητική 95, 21/12/2026). Το
  // μπλε ανήκει μόνο στην κύρια ενέργεια της οθόνης· ένα μπλε σήμα δίπλα της
  // διεκδικούσε το ίδιο βλέμμα. Μένει ξεχωριστό από το ουδέτερο με το μελάνι
  // του κειμένου και ένα σκαλί πιο ορατό περίγραμμα.
  if (tone === 'accent')
    return { color: 'var(--text-primary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' };
  // Το μελάνι ΔΕΝ είναι ο τόνος. Το χαρτί του σήματος είναι tint του ίδιου
  // τόνου, οπότε μελάνι και χαρτί έλκονταν μεταξύ τους και η αντίθεση έπεφτε
  // κάτω από το όριο σε κάθε τόνο. Το `-on-container` είναι ο ίδιος τόνος
  // μετακινημένος όσο χρειάζεται — βλ. app/globals.css.
  return { color: `var(--${tone}-on-container)`, bg: `var(--${tone}-soft)`, border: `var(--${tone}-border)` };
};

// ═══ Card, η βασική επιφάνεια κάθε ενότητας ═══════════════════════════════
//
// ΓΙΑΤΙ ΕΧΕΙ PROPS ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΜΙΑ ΣΤΑΘΕΡΗ ΕΠΙΦΑΝΕΙΑ: μετρήθηκαν 13 χειρόγραφα
// αντίγραφα της «κάρτας ενότητας» στην εφαρμογή, με 5 διαφορετικά paddings και
// δύο επιφάνειες που ΕΠΙΤΗΔΕΣ δεν έχουν ορατή περίμετρο (καρτέλα Λογιστικής).
// Η αιτία δεν ήταν αμέλεια: το primitive δεν κάλυπτε αυτές τις πραγματικές
// ανάγκες, οπότε όποιος τις είχε έγραφε δικό του αντικείμενο από την αρχή.
// Οι προεπιλογές μένουν ΑΚΡΙΒΩΣ όπως πριν, ώστε καμία υπάρχουσα χρήση να μην
// αλλάξει όψη.
const CARD_PAD = { sm: T.sp.lg, md: 18, lg: T.sp.xl } as const;

// ΚΑΡΤΑ ΜΕΣΑ ΣΕ ΚΑΡΤΑ («Πιο απλό, 3»). Η εσωτερική δεν ζωγραφίζει δεύτερο
// πλαίσιο: μένει ομάδα χωρίς περίγραμμα, σκιά και φόντο, εκτός αν ο καλών
// δίνει ρητά δικό του (π.χ. περίγραμμα προειδοποίησης). Ο κανόνας `.card
// .card` του globals.css κάνει το ίδιο για τις κάρτες που γράφονται ως κλάση.
// Το σήμα (`InSurface`) ζει στο ThemeCore: το Modal το μηδενίζει.

export function Card({ children, style, className, pad = 'sm', gap = true, elevation = 'raised', tabIndex }: {
  children: ReactNode; style?: CSSProperties; className?: string;
  /** Εστιάσιμη κάρτα: το tap σε κινητό αποκαλύπτει ό,τι το hover σε desktop (focus-within). */
  tabIndex?: number;
  /** Εσωτερικό περιθώριο: sm=16 (προεπιλογή), md=18, lg=20. */
  pad?: 'sm' | 'md' | 'lg';
  /** false = χωρίς κάτω περιθώριο, όταν η κάρτα ζει μέσα σε flex/grid με δικό του gap. */
  gap?: boolean;
  /** 'flat' = καμία ορατή περίμετρος, μόνο βάθος (η γλώσσα της καρτέλας Λογιστικής). */
  elevation?: 'raised' | 'flat';
}) {
  const flat = elevation === 'flat';
  const nested = useContext(InSurface);
  const flatCards = useContext(FlatCards);
  if (nested) return (
    <div className={className} tabIndex={tabIndex} style={{ marginBottom: gap ? T.sp.lg : 0, background: 'transparent', border: 'none', boxShadow: 'none', padding: 0, ...style }}>
      {children}
    </div>
  );
  return (
    <div className={flatCards ? (className ? `${className} ds-flat` : 'ds-flat') : className} tabIndex={tabIndex} style={{
      background: 'var(--surface-raised)',
      border: flat ? 'none' : '1px solid var(--border-raised)',
      borderRadius: 'var(--radius)', padding: CARD_PAD[pad], marginBottom: gap ? T.sp.lg : 0,
      boxShadow: flat ? 'var(--elev-1)' : 'var(--shadow)', ...style,
    }}>
      <InSurface.Provider value>{children}</InSurface.Provider>
    </div>
  );
}

// ═══ SideSheet, ΜΙΑ επιφάνεια για κάθε ντοσιέ ═════════════════════════════
// ΤΟ ΠΡΟΒΛΗΜΑ, ΜΕΤΡΗΜΕΝΟ. Τρία πλαϊνά ντοσιέ — επαφής, επισκέπτη, ενοικιαστή —
// γραμμένα ξεχωριστά, με:
//     πλάτος   460 / 720 / 980
//     φόντο    --bg-base / --bg-surface / --bg-surface
//     σκιά     -24px 0 80px rgba(...) / var(--elev-3) / var(--elev-3)
//     κλείσιμο «×» πάνω δεξιά / «‹» πάνω αριστερά / κλικ στο φόντο μόνο
// Τρία ίδια πράγματα που έμοιαζαν με τρεις διαφορετικές εφαρμογές — και μόνο
// το ένα κλείδωνε την κύλιση του φόντου, μόνο το ένα άκουγε Escape.
//
// ΓΙΑΤΙ ΞΕΧΩΡΙΣΤΟ ΑΠΟ ΤΟ Modal: το ντοσιέ ΔΕΝ είναι παράθυρο. Είναι δεύτερη
// στήλη με πλήρες ύψος, που ανοίγει δίπλα στη λίστα και κρατά το πλαίσιο του
// «πού είμαι». Ένα κεντραρισμένο παράθυρο θα έκρυβε τη λίστα από την οποία
// ήρθε ο χρήστης. Ίδια συμπεριφορά (useOverlayShell), άλλη γεωμετρία.

export function SideSheet({ open, onClose, ariaLabel, size = 'md', header, footer, children }: {
  open: boolean; onClose: () => void;
  /** Υποχρεωτικό: ο αναγνώστης οθόνης δεν βλέπει την κεφαλίδα σου. */
  ariaLabel: string;
  /** Το ίδιο μέτρο πλάτους με το Modal. Βλέπε MODAL_WIDTH. */
  size?: ModalSize;
  /** Η κεφαλίδα του ντοσιέ. Το κουμπί κλεισίματος μπαίνει από το ίδιο το SideSheet. */
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { panelRef, z, backdrop } = useOverlayShell(open, onClose);
  if (!open) return null;
  return (
    <div {...backdrop} role="dialog" aria-modal="true" aria-label={ariaLabel}
      style={{ position: 'fixed', inset: 0, background: T.scrim, display: 'flex', justifyContent: 'flex-end', zIndex: z, overscrollBehavior: 'contain' }}>
      <div ref={panelRef} tabIndex={-1} onClick={e => e.stopPropagation()}
        style={{ width: `min(${MODAL_WIDTH[size]}px, 100%)`, height: '100%', background: 'var(--bg-surface)', borderLeft: '1px solid var(--border-subtle)', boxShadow: 'var(--elev-3)', display: 'flex', flexDirection: 'column', overflow: 'hidden', outline: 'none', overscrollBehavior: 'contain', animation: `sheetIn ${T.motion.css} both` }}>
        <style>{`@keyframes sheetIn{from{transform:translateX(28px);opacity:0}to{transform:none;opacity:1}}
          @media (prefers-reduced-motion: reduce){@keyframes sheetIn{from{opacity:1}to{opacity:1}}}`}</style>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '18px 24px', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
          <div style={{ flex: 1, minWidth: 0 }}>{header}</div>
          <CloseButton onClose={onClose} style={{ margin: -6 }} />
        </div>

        <div style={{ flex: 1, padding: T.sp.xxl, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: T.sp.xl }}>
          <InSurface.Provider value={false}>{children}</InSurface.Provider>
        </div>

        {footer && (
          <div className="act-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: T.sp.sm, padding: '14px 24px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0, flexWrap: 'wrap' }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// ═══ SecHdr, επικεφαλίδα ενότητας (η τελεία + ετικέτα των Bills) ══
export function SecHdr({ label, sub, info, right }: { label: string; sub?: string; info?: ReactNode; right?: ReactNode }) {
  return (
    // ═══ Η ΕΝΕΡΓΕΙΑ ΠΕΦΤΕΙ ΚΑΤΩ ΑΝΤΙ ΝΑ ΣΤΥΨΕΙ ΤΟΝ ΤΙΤΛΟ ═══════════════════
    // ΜΕΤΡΗΜΕΝΟ ΣΕ Galaxy A, 360×800, στην Αξιοποίηση: το «Δείξε προηγούμενους
    // μήνες (2)» κρατούσε ό,τι πλάτος ήθελε και άφηνε 88 στον τίτλο, που
    // ζητούσε 90· το «ΗΜΕΡΟΛΟΓΙΟ ΤΙΜΩΝ» έβγαινε πάνω στο κουμπί.
    //
    // Η κεφαλίδα χρησιμοποιείται σε δεκάδες σημεία, οπότε ο κανόνας γράφεται
    // εδώ μία φορά: όταν τα δύο δεν χωρούν στην ίδια σειρά, η ενέργεια παίρνει
    // δική της από κάτω. Σε φαρδιά οθόνη δεν αλλάζει τίποτα, γιατί χωρούν.
    <div className="sec-hdr" style={{ display: 'flex', alignItems: 'center', gap: 10, rowGap: 8, flexWrap: 'wrap', marginBottom: 16, paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
      {/* ΤΟ `info` ΕΙΝΑΙ Η ΘΕΣΗ ΤΟΥ ΥΠΟΤΙΤΛΟΥ ΠΟΥ ΔΕΝ ΑΞΙΖΕΙ ΓΡΑΜΜΗ. Μια ενότητα
          έχει συχνά μία διευκρίνιση («μόνο όσα φεύγουν από τον λογαριασμό
          σου») που είναι σωστή, χρήσιμη και διαβάζεται ΜΙΑ φορά στη ζωή του
          χρήστη. Ως `sub` κρατούσε δική της σειρά για πάντα· ως κυκλάκι δίπλα
          στον τίτλο κρατά δεκατέσσερα εικονοστοιχεία και λέει τα ίδια. Τα δύο
          δεν αποκλείονται: όποια κεφαλίδα χρειάζεται ΚΑΙ τα δύο, τα έχει. */}
      <div className="sec-hdr-main" style={{ flex: '1 1 200px', minWidth: 0 }}>
        {/* ΤΙΤΛΟΣ ΔΕΥΤΕΡΟΥ ΕΠΙΠΕΔΟΥ, ΜΕ ΤΗΝ ΙΔΙΑ ΕΜΦΑΝΙΣΗ. Ως <div>, η πλοήγηση
            ανά επικεφαλίδα του αναγνώστη οθόνης δεν έβρισκε τίποτα κάτω από το
            h1 της καρτέλας. */}
        <h2 style={{ ...TT.label, fontSize: 'var(--fs-xs)', margin: 0 }}><GlueTail text={label}>{info}</GlueTail></h2>
        {sub && <div className="sec-hdr-sub" style={{ ...TT.caption, fontSize: 'var(--fs-xs)', marginTop: 2 }}>{sub}</div>}
      </div>
      {right}
    </div>
  );
}

// ═══ Disclosure, η μία ανοιγόμενη γραμμή ═══════════════════════════════════
//
// ΕΠΤΑ ΥΛΟΠΟΙΗΣΕΙΣ ΤΟΥ ΙΔΙΟΥ ΠΡΑΓΜΑΤΟΣ (αξιολόγηση «πιο απλό», 29/11/2026):
// `Fold`, `Section`, `MiniSection`, `CollapsibleSection`, η καθεμιά με δικό της
// βέλος, δική της θέση βέλους και δικό της ύψος. Εδώ γράφεται μία φορά: τίτλος
// αριστερά, προαιρετική τιμή δεξιά (ένα ποσό διαβάζεται χωρίς άνοιγμα), βέλος
// στη δεξιά άκρη που γυρίζει κάτω όταν ανοίξει.
//
// ΓΙΑΤΙ ΚΟΥΜΠΙ ΜΕ `hidden` ΚΑΙ ΟΧΙ <details>. Το περιεχόμενο μένει ΠΡΟΣΑΡΤΗΜΕΝΟ
// όσο είναι κλειστό: μια ουρά που μετρά τα νέα της (τα Εισερχόμενα) μετρά και
// πριν ανοίξει. Στο κλειστό <details> όμως ο Chromium δίνει ακόμη διαστάσεις
// στο κρυμμένο κείμενο και κάθε σαρωτής του πάγκου (διάταξη, λέξεις, στόχοι
// αφής) το μετρούσε σαν ορατό. Το `hidden` είναι `display: none`: τίποτα δεν
// μετριέται, τίποτα δεν εστιάζεται. Τίποτα δεν ανοίγει μόνο του.
export function Disclosure({ summary, meta, children, onToggle, className, defaultOpen = false, lazy = false, open: openProp, heading, style }: {
  summary: ReactNode;
  /** Ορατό και κλειστό: ένα ποσό ή ένα πλήθος δίπλα στο βέλος. */
  meta?: ReactNode;
  children: ReactNode;
  onToggle?: (open: boolean) => void;
  className?: string;
  /** Μόνο για ό,τι άνοιξε ο ίδιος ο χρήστης πριν, π.χ. από σύνδεσμο. */
  defaultOpen?: boolean;
  /**
   * Το περιεχόμενο στήνεται μόνο όσο είναι ανοιχτό. Για ενότητες που φέρνουν
   * δικά τους δεδομένα (Ρυθμίσεις: ομάδα, ιστορικό, ασφάλεια): κλειστές δεν
   * ρωτούν τη βάση. Οχι για ουρές που μετρούν τα νέα τους πριν ανοίξουν.
   */
  lazy?: boolean;
  /**
   * Ελεγχόμενο: το άνοιγμα ανήκει στον γονέα (θυμάται τις ενότητες, ή τις
   * ανοίγει από αλλού). Χωρίς αυτό, η γραμμή κρατά μόνη της την κατάστασή της.
   */
  open?: boolean;
  /** Η κεφαλίδα ως επικεφαλίδα εγγράφου (h2/h3), για ενότητες σελίδας. */
  heading?: 2 | 3;
  /** Το πλαίσιο γύρω από τη γραμμή (κάρτα), όταν το δίνει η ίδια η ενότητα. */
  style?: CSSProperties;
}) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const id = useId();
  const btn = (
    <button type="button" className="po-row-btn" aria-expanded={open} aria-controls={id}
      onClick={() => { if (openProp === undefined) setOwn(!open); onToggle?.(!open); }}>
      <span className="po-disclosure-title">{summary}</span>
      {meta != null && meta !== false && <span className="po-disclosure-meta">{meta}</span>}
      <svg aria-hidden="true" className="po-disclosure-chev" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
    </button>
  );
  return (
    <div className={className ? `po-disc ${className}` : 'po-disc'} data-open={open || undefined} style={style}>
      {heading === 2 ? <h2 className="po-disc-h">{btn}</h2> : heading === 3 ? <h3 className="po-disc-h">{btn}</h3> : btn}
      <div id={id} className="po-disclosure-body" hidden={!open}>{lazy && !open ? null : children}</div>
    </div>
  );
}

/**
 * Η ΙΔΙΑ ΓΡΑΜΜΗ ΜΕ ΤΟ Disclosure, ΩΣ ΚΟΥΜΠΙ. Για ό,τι ανοίγει φύλλο ή οδηγεί
 * σε άλλη οθόνη: τίτλος, τιμή, βέλος. Ένα σχήμα για «υπάρχει κάτι πίσω από
 * αυτό», όπως οι γραμμές των Ρυθμίσεων του κινητού.
 */
export function RowButton({ label, meta, onClick, haspopup, disabled, className }: {
  label: ReactNode; meta?: ReactNode; onClick: () => void;
  /** «dialog» όταν ανοίγει φύλλο: ο αναγνώστης οθόνης το προαναγγέλλει. */
  haspopup?: 'dialog' | 'menu';
  disabled?: boolean; className?: string;
}) {
  return (
    <button type="button" className={className ? `po-row-btn ${className}` : 'po-row-btn'} onClick={onClick} aria-haspopup={haspopup} disabled={disabled}>
      <span className="po-disclosure-title">{label}</span>
      {meta != null && meta !== false && <span className="po-disclosure-meta">{meta}</span>}
      <svg aria-hidden="true" className="po-disclosure-chev" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
    </button>
  );
}

// ═══ PageTitle, τίτλος σελίδας/tab ════════════════════════════════════════
//
// ΤΟ `over` ΜΠΗΚΕ ΓΙΑ ΝΑ ΠΑΨΟΥΝ ΔΥΟ ΚΑΡΤΕΛΕΣ ΝΑ ΓΡΑΦΟΥΝ ΔΙΚΗ ΤΟΥΣ ΚΕΦΑΛΙΔΑ.
// Δέκα καρτέλες χρησιμοποιούν αυτό το component. Η Αξιοποίηση και η Πρόσκληση
// έστηναν στο χέρι το ίδιο ακριβώς σχήμα (ετικέτα από πάνω, μεγάλος τίτλος,
// κείμενο από κάτω), με δικά τους περιθώρια — δηλαδή δώδεκα καρτέλες με το ίδιο
// νόημα και τρεις διαφορετικές αποστάσεις. Ο τίτλος τους δεν είναι όνομα
// σελίδας αλλά πρόταση και χρειάζονταν μια γραμμή από πάνω που να λέει «πού
// είσαι». Αυτή είναι η γραμμή.
export function PageTitle({ over, title, sub, lede, right, titleHint }: { over?: string; title: string; sub?: string; lede?: string; right?: ReactNode; titleHint?: string }) {
  return (
    // ΟΙ ΕΝΕΡΓΕΙΕΣ ΣΤΟ ΚΕΝΤΡΟ ΤΗΣ ΚΕΦΑΛΙΔΑΣ, ΟΧΙ ΣΤΟ ΚΑΤΩ ΑΚΡΟ ΤΗΣ. Με
    // `flex-end` το «Περισσότερα» καθόταν 20 εικονοστοιχεία χαμηλότερα από τον
    // τίτλο, στο ύψος του υπότιτλου (φωτογραφημένο, 25.09.2026). Με εισαγωγή
    // (`lede`) οι ενέργειες μένουν πάνω, στο ύψος του τίτλου: δίπλα σε
    // παράγραφο τριών γραμμών το κέντρο θα τις έριχνε στη μέση του κειμένου.
    // ΜΙΑ ΛΕΞΗ-ΣΥΝΔΕΣΜΟΣ ΜΕΝΕΙ ΣΤΗ ΣΕΙΡΑ ΤΟΥ ΤΙΤΛΟΥ (02/11/2026). Στο τηλέφωνο
    // ο υπότιτλος έσπρωχνε το «Εκκρεμότητες 3» του Ημερολογίου σε δική του
    // σειρά, με ύψος αφής 44 και κενό 16 πάνω του: μια λέξη να αιωρείται
    // ανάμεσα σε δύο κενά. Οι κλάσεις αφήνουν το `.page-head` του globals.css
    // να το βάλει δεξιά του τίτλου, με τον υπότιτλο σε όλο το πλάτος από κάτω.
    // ΤΟ ΧΑΡΤΙ ΣΧΕΔΙΟΥ ΠΙΣΩ ΑΠΟ ΤΗΝ ΚΕΦΑΛΙΔΑ (`.po-grid-band`, app/globals.css «ΤΟ
    // ΠΛΕΓΜΑ»): η ίδια υφή με τον ιστότοπο, ως λωρίδα σε όλο το πλάτος που
    // σβήνει προς τα πλάγια και κάτω, πριν από τους αριθμούς της σελίδας.
    // Ψευδοστοιχείο, όχι στοιχείο: καμία προσθήκη στο DOM των καρτελών με πίνακες.
    <div className="page-head po-grid po-grid-band" style={{ display: 'flex', alignItems: lede ? 'flex-start' : 'center', justifyContent: 'space-between', gap: 16, marginBottom: T.sp.xxl, flexWrap: 'wrap' as const }}>
      <div className="page-head-main" style={{ minWidth: 0 }}>
        {over && <div className="page-over" style={{ ...TT.label, color: 'var(--text-tertiary)', marginBottom: 8 }}>{over}</div>}
        {/* Η ΚΛΑΣΗ ΥΠΑΡΧΕΙ ΓΙΑ ΝΑ ΜΙΚΡΑΙΝΕΙ Ο ΤΙΤΛΟΣ ΣΤΟ ΤΗΛΕΦΩΝΟ. Τα 28 είναι
            σωστά σε οθόνη υπολογιστή, όπου δίνουν στη σελίδα παρουσία. Σε
            Galaxy A μετρήθηκε ότι ο τίτλος, ο υπότιτλος και τα κουμπιά μαζί
            πιάνουν 150 από τα 800· το ΠΕΡΙΕΧΟΜΕΝΟ για το οποίο μπήκε ο
            χρήστης αρχίζει μετά την πρώτη οθόνη. Το μέγεθος ζει στο CSS, όχι σε
            δεύτερη σταθερά: μία κλίμακα, ένα σπάσιμο. */}
        <h1 className="page-title" title={titleHint} style={{ ...TT.display, margin: 0 }}>{title}</h1>
        {/* Ο υπότιτλος στα 14, όχι στα 12: κάτω από τίτλο 28 τα 12 διαβάζονταν
            ως υποσημείωση, όχι ως η δεύτερη γραμμή του ίδιου τίτλου. */}
        {sub && <div className="page-sub" style={{ ...TT.caption, fontSize: 'var(--fs-md)', color: 'var(--text-secondary)', marginTop: 6 }}>{sub}</div>}
        {/* Η εισαγωγή είναι κείμενο σώματος, όχι λεζάντα: το `sub` των δέκα
            καρτελών είναι 12 εικονοστοιχεία και μια παράγραφος τριών σειρών σε
            αυτό το μέγεθος διαβάζεται ως ψιλά γράμματα.

            ΤΟ ΜΕΤΡΟ ΤΟ ΟΡΙΖΕΙ Η ΣΤΗΛΗ ΤΗΣ ΟΘΟΝΗΣ, ΟΧΙ ΑΥΤΟ ΤΟ ΑΡΧΕΙΟ. Ήταν
            καρφωμένο στα 640 εικονοστοιχεία, ενώ κάθε καρτέλα ορίζει ήδη το δικό
            της πλάτος (η Αξιοποίηση στα 900): η εισαγωγή έκοβε στα δύο τρίτα και
            άφηνε τριακόσια κενά δεξιά, με ΟΛΟ το υπόλοιπο περιεχόμενο από κάτω να
            φτάνει ως την άκρη. Δύο διαφορετικά δεξιά περιθώρια στην ίδια οθόνη
            και το πάνω πάνω. */}
        {/* ΤΟ ΥΨΟΣ ΓΡΑΜΜΗΣ ΕΙΝΑΙ 1,7 ΚΑΙ ΟΧΙ ΤΟ 1,55 ΤΟΥ ΣΩΜΑΤΟΣ. Το lede πιάνει
            όλο το μέτρο της οθόνης: μετρημένο στα 1.024, η γραμμή του φτάνει
            τους 111 χαρακτήρες. Οσο πιο μακριά η γραμμή, τόσο περισσότερο αέρα
            θέλει το μάτι για να βρει την επόμενη.

            ΤΟ ΝΟΥΜΕΡΟ ΔΕΝ ΓΡΑΦΕΤΑΙ ΕΔΩ. Ηταν καρφωμένο σε αυτό το αρχείο και σε
            δεκαεπτά ακόμη· ζει πλέον στην `.po-prose`, μία φορά. */}
        {lede && <p className="po-prose po-just" style={{ ...TT.body, lineHeight: undefined, color: 'var(--text-secondary)', margin: '10px 0 0' }}>{hy(lede)}</p>}
      </div>
      {/* ΙΣΑ ΥΨΗ ΚΑΙ ΟΤΑΝ Η ΜΙΑ ΕΤΙΚΕΤΑ ΤΥΛΙΓΕΙ. Σε Galaxy A το «Καταστάσεις
          ιδιοκτήτη» έσπαγε στα δύο και γινόταν 62 εικονοστοιχεία ψηλό, δίπλα
          στο «Εξαγωγή Excel» των 44: δύο κουμπιά της ίδιας σειράς, με άλλο
          μέγεθος. Το `stretch` δίνει και στα δύο το ύψος του ψηλότερου, οπότε
          η σειρά διαβάζεται ως ΜΙΑ σειρά. */}
      {/* ═══ ΣΕ ΤΗΛΕΦΩΝΟ ΟΙ ΕΝΕΡΓΕΙΕΣ ΚΛΕΙΝΟΥΝ ΤΗ ΓΡΑΜΜΗ ΤΟΥΣ ══════════════════
          ΜΕΤΡΗΜΕΝΟ ΣΕ Galaxy A, 360×800, στις Εκκρεμότητες: «Πρότυπα» 196,
          «Εξαγωγή» 262 και «Νέα εκκρεμότητα» 308 στοιχίζονταν αριστερά και
          τύλιγαν όπου έβρισκαν. Τρεις σειρές, τρία διαφορετικά πλάτη, δεξιά
          άκρη σε σκάλα. Δεν σπάει τίποτα· απλώς δεν φαίνεται ότι το είδε
          κανείς.

          Σε στενή οθόνη γίνεται πλέγμα δύο στηλών: δύο ίσα κουμπιά ανά σειρά
          και το μονό τελευταίο σε πλήρες πλάτος. Ο κανόνας ζει στην `.act-row`
          του globals.css, γιατί τον θέλει κάθε σειρά ενεργειών. Η δεξιά άκρη γίνεται μία
          γραμμή. ΓΙΑΤΙ ΟΧΙ ΣΚΕΤΟ `flex: 1`: με ελεύθερη βάση, «Πρότυπα» 196 και
          «Εξαγωγή» 262 δεν χωρούν μαζί στα 340, οπότε το τύλιγμα τα έριχνε ένα
          ανά σειρά και οι τρεις ενέργειες έπιαναν τρεις σειρές αντί για δύο.
          Σε ταμπλέτα και υπολογιστή δεν αλλάζει τίποτα. */}
      {right && <div className="act-row" style={{ display: 'flex', gap: 8, alignItems: 'stretch', flexWrap: 'wrap' }}>{right}</div>}
    </div>
  );
}

// ═══ KPIGrid, η σειρά μετρικών στην κορυφή κάθε tab ═══════════════════════
export interface KPIItem {
  label: string; value: string; sub?: string; tone?: Tone;
  /** Εξήγηση στο hover/long-press. Χωρίς αυτό, η Επισκόπηση αναγκαζόταν να
   *  γράψει δικά της πλακίδια για να κρατήσει τις επεξηγήσεις της — και έτσι
   *  απέκτησε δεύτερο, παράλληλο σύστημα καρτών. */
  title?: string;
  /** Εξήγηση πίσω από ⓘ δίπλα στην ετικέτα, όπου η γραμμή τη ζητά. */
  hint?: string;
  /** Χρώμα για τη γραμμή `sub` (π.χ. μεταβολή vs πέρσι). */
  subTone?: Tone;
  /**
   * ΤΟ ΟΝΟΜΑ ΤΟΥ ΜΕΓΕΘΟΥΣ ΓΙΑ ΤΟΝ ΕΛΕΓΧΟ «ΙΔΙΟΣ ΑΡΙΘΜΟΣ ΣΕ ΚΑΘΕ ΟΘΟΝΗ»
   * (scripts/e2e-same-number.mjs, ενότητα πίνακα ελέγχου). Γράφεται ως
   * `data-fact`, με την τιμή όπως φαίνεται στο `data-fact-value`. Δεν αλλάζει
   * τίποτα στην εμφάνιση.
   */
  fact?: string;
  /** Άλλα μεγέθη που γράφονται μέσα στο πλακίδιο (π.χ. στον υπότιτλο), όνομα → κείμενο. */
  facts?: Record<string, string>;
}

const TONE_COLOR: Record<string, string> = {
  positive: 'var(--positive)', negative: 'var(--negative)',
  warning: 'var(--warning)', info: 'var(--info)', accent: 'var(--accent)',
};

/**
 * ΤΟ ΝΟΥΜΕΡΟ ΓΡΑΦΕΤΑΙ ΑΠΟ ΕΝΑ ΣΗΜΕΙΟ, ΟΣΕΣ ΟΘΟΝΕΣ ΚΙ ΑΝ ΤΟ ΔΕΙΧΝΟΥΝ.
 *
 * ΤΟ ΜΗΚΟΣ ΤΟΥ ΑΡΙΘΜΟΥ ΤΑΞΙΔΕΥΕΙ ΜΑΖΙ ΤΟΥ. Το φύλλο στυλ ξέρει πόσο φαρδύ είναι
 * το πλαίσιο, δεν ξέρει πόσα ψηφία του ζητήθηκε να χωρέσει· ο κανόνας και η
 * μέτρηση είναι γραμμένα στο globals.css, πάνω από το `.kpi-value`. Τα τέσσερα
 * είναι κατώφλι, ώστε ένα «7» να μη ζητήσει γραμματοσειρά μισής οθόνης.
 *
 * ΤΟ `cqi` ΘΕΛΕΙ ΔΟΧΕΙΟ. Μέσα σε πλακίδιο KPI το δίνει η `.kpi-card`. Οπου ο
 * αριθμός στέκει χωρίς πλακίδιο, το δοχείο το δηλώνει η `.kpi-plain`.
 */
export function KpiValue({ value, tone, chars, half }: { value: string; tone?: Tone;
  /**
   * ΤΟ ΠΛΑΚΙΔΙΟ ΠΟΥ ΑΠΛΩΝΕΤΑΙ ΣΕ ΟΛΟ ΤΟ ΠΛΑΤΟΣ ΔΕΝ ΕΙΝΑΙ ΚΑΙ ΠΙΟ ΣΗΜΑΝΤΙΚΟ.
   *
   * Σε κινητό, το τελευταίο μονό πλακίδιο πιάνει ολόκληρη τη σειρά ώστε να μην
   * αφήσει τρύπα δίπλα του. Το `cqi` όμως μετράει το πλάτος ΤΟΥ, οπότε ο
   * αριθμός του έβγαινε 24 ενώ οι τέσσερις διπλανοί του 18: το πλατύτερο κουτί
   * γινόταν, χωρίς να το θέλει κανείς, το μεγαλύτερο νούμερο της οθόνης.
   *
   * Ο ΣΥΝΤΕΛΕΣΤΗΣ ΒΓΑΙΝΕΙ ΑΠΟ ΤΗ ΓΕΩΜΕΤΡΙΑ, ΟΧΙ ΑΠΟ ΤΟ ΜΑΤΙ. Δύο μισά πλακίδια
   * με κενό 12 και περιθώριο 16 δεξιά-αριστερά δίνουν εσωτερικό πλάτος
   * (Π − 12) ÷ 2 − 32, όπου Π το εξωτερικό πλάτος της σειράς· το πλατύ πλακίδιο
   * έχει εσωτερικό Π − 32. Λύνοντας, το ισοδύναμο μισό είναι «μισό του δικού
   * του εσωτερικού, μείον 22». Επαληθεύτηκε στα 360: πλατύ 306, μισά 130· και
   * πράγματι 306 ÷ 2 − 22 = 131.
   *
   * Δίνεται ως δεύτερη μεταβλητή και το φύλλο στυλ διαλέγει: μόνο κάτω από τα
   * 650, όπου το πλακίδιο είναι πράγματι πλατύ.
   */
  half?: boolean;
  /**
   * ΤΟ ΜΗΚΟΣ ΠΟΥ ΜΕΤΡΑΕΙ ΔΕΝ ΕΙΝΑΙ ΠΑΝΤΑ ΤΟ ΔΙΚΟ ΜΟΥ.
   *
   * ΜΙΑ ΣΕΙΡΑ ΠΛΑΚΙΔΙΩΝ ΕΙΝΑΙ ΕΝΑ ΠΡΑΓΜΑ, ΟΧΙ ΠΕΝΤΕ. Με το μήκος του καθενός,
   * το «6» έπαιρνε 24, το «19,50%» 24 και το «14 · 756,00€» 17,5: τρία
   * μεγέθη στην ίδια σειρά, μετρημένα σε Galaxy A. Το μάτι διαβάζει τη διαφορά
   * μεγέθους ως διαφορά σημασίας, οπότε το μικρότερο νούμερο έμοιαζε
   * λιγότερο σημαντικό επειδή ήταν απλώς μακρύτερο.
   *
   * Ο ΚΑΝΟΝΑΣ: όλη η σειρά παίρνει το μέγεθος που χωράει το ΜΑΚΡΥΤΕΡΟ. Ισα
   * μεταξύ τους και κανένα κομμένο. Οποιος αριθμός στέκει μόνος του δίνει το
   * δικό του μήκος και δεν αλλάζει τίποτα.
   */
  chars?: number }) {
  const n = Math.max(4, chars ?? value.length);
  return (
    <div className="kpi-value" style={{ marginBottom: 0,
      '--kpi-fit': `calc(100cqi / ${n} * 1.52)`,
      ...(half ? { '--kpi-fit-half': `calc((100cqi / 2 - 22px) / ${n} * 1.52)` } : null),
    } as React.CSSProperties} data-tone={tone}>{value}</div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΛΑΚΙΔΙΟ, ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// ΗΤΑΝ ΤΡΙΑ, ΟΧΙ ΕΝΑ. Το `KPIGrid` εδώ, το `KPI` του Δανείου και ένα τρίτο,
// τοπικό, μέσα στην Αξιοποίηση. Και τα τρία ζωγράφιζαν το ίδιο πράγμα:
// ετικέτα από πάνω, αριθμός από κάτω, κουτί γύρω. Τι απέκλιναν, μετρημένο:
//
//  · ΤΟ ΚΟΥΤΙ. Δύο χρησιμοποιούσαν την `.kpi-card` του φύλλου στυλ· το τρίτο
//    είχε δική του βαθμίδα, δικό του περίγραμμα και δική του σκιά, γραμμένα
//    inline.
//  · Η ΑΝΥΨΩΣΗ. Το τρίτο την έκανε με κατάσταση React και δύο ακροατές
//    ποντικιού, δηλαδή μια απόδοση σε κάθε κίνηση πάνω από κάθε πλακίδιο —
//    ακριβώς το λάθος που το Δάνειο είχε ΗΔΗ διορθώσει στο δικό του.
//  · ΤΟ ΜΕΓΕΘΟΣ ΤΟΥ ΑΡΙΘΜΟΥ. Εδώ κλιμακώνεται με το πλάτος της κάρτας ΚΑΙ το
//    μήκος του αριθμού (`--kpi-fit`)· το Δάνειο είχε δικό του ταβάνι 18 και η
//    Αξιοποίηση σταθερά 24, που κοβόταν σε στενή στήλη.
//  · Η ΣΗΜΕΙΩΣΗ. Αλλού από κάτω, αλλού δίπλα στην τιμή.
//
// ── Η ΣΗΜΕΙΩΣΗ ΠΑΕΙ ΠΑΝΤΑ ΑΠΟ ΚΑΤΩ ΚΑΙ ΤΟ ΕΜΑΘΑ ΑΠΟ ΛΑΘΟΣ ────────────────
// ΠΡΩΤΗ ΓΡΑΦΗ ΤΗΝ ΑΦΗΝΕ ΣΤΗ ΔΙΑΤΑΞΗ: στη γραμμή βάσης της τιμής, με τύλιγμα,
// ώστε η σύντομη («σε 5 έτη») να κάθεται δίπλα και η μακριά να πέφτει από κάτω.
// Στα χαρτιά ήταν κομψό. Στην οθόνη, μια σειρά τεσσάρων πλακιδίων έβγαζε δύο
// σημειώσεις δίπλα στο νούμερο και δύο από κάτω του — ο χρήστης το φωτογράφισε
// σε δύο διαφορετικές καρτέλες. Το μάτι διαβάζει τη διαφορά θέσης ως διαφορά
// είδους, οπότε η ίδια πληροφορία φαινόταν δύο διαφορετικά πράγματα.
//
// Μία θέση, πάντα η ίδια. Η σειρά είναι ζυγισμένη όταν κάθε πλακίδιο έχει την
// ΙΔΙΑ δομή, όχι όταν κάθε πλακίδιο βρίσκει μόνο του την καλύτερη δική του.
// ═══════════════════════════════════════════════════════════════════════════
/**
 * ΤΟ ΜΗΚΟΣ ΤΟΥ ΜΑΚΡΥΤΕΡΟΥ ΑΡΙΘΜΟΥ ΜΙΑΣ ΣΕΙΡΑΣ.
 *
 * Οποιος στήνει δικό του πλέγμα πλακιδίων το χρειάζεται: χωρίς αυτό κάθε
 * πλακίδιο μετράει ΜΟΝΟ τον δικό του αριθμό και η σειρά βγαίνει με δύο και
 * τρία μεγέθη. Μετρημένο στον σύμβουλο δανείου στα 360: «6» στα 21,3 δίπλα σε
 * «1.234,00€» στα 15, δηλαδή το μικρότερο νούμερο έμοιαζε το σημαντικότερο
 * επειδή ήταν απλώς κοντύτερο. Το `KPIGrid` το κάνει μόνο του· εδώ δίνεται σε
 * όποιον έχει λόγο να μη χρησιμοποιεί το `KPIGrid`.
 */
export const widestOf = (...values: string[]): number =>
  values.reduce((m, v) => Math.max(m, v.length), 0);

export function Tile({ label, value, sub, subTone, tone, title, info, chars, half, nested, compact, fact, facts }: KPIItem & {
  /** Το ⓘ δίπλα στην ετικέτα. Δίνεται ως κόμβος από τον καλούντα: το `InfoHint`
   *  ζει στον πίνακα ελέγχου και διαβάζει από εδώ, οπότε δεν μπορεί να εισαχθεί. */
  info?: ReactNode;
  chars?: number; half?: boolean; nested?: boolean;
  /** Πέντε σε μία σειρά, μέσα σε κάρτα: πιο σφιχτό κουτί, χαμηλότερο ταβάνι αριθμού. */
  compact?: boolean;
}) {
  const toned = !!(tone && tone !== 'neutral');
  return (
    // Οι κάρτες με τόνο γίνονται εστιάσιμες, ώστε το tap σε κινητό να
    // αποκαλύπτει το χρώμα όπως ο κέρσορας (focus-within). Οι ουδέτερες όχι,
    // για να μη γεμίζει το tab order.
    // ΤΟ `nested` ΕΙΝΑΙ ΠΡΟΠΟΝΗΣΗ ΤΟΥ ΙΔΙΟΥ ΠΛΑΚΙΔΙΟΥ, ΟΧΙ ΔΕΥΤΕΡΟ ΠΛΑΚΙΔΙΟ.
    // Μέσα σε κάρτα που έχει ήδη περίγραμμα, η κανονική `.kpi-card` βάζει
    // δεύτερη κορνίζα σε απόσταση δεκαέξι εικονοστοιχείων και το μάτι πιάνει
    // τη γραμμή πριν τον αριθμό. Η ένθετη εκδοχή δίνει το βάθος με σκιά.
    <div className={['kpi-card', nested && 'nested', compact && 'compact'].filter(Boolean).join(' ')} title={title} tabIndex={toned ? 0 : undefined}
      // ΤΟ ΜΗΚΟΣ ΤΗΣ ΕΤΙΚΕΤΑΣ ΤΟ ΞΕΡΕΙ ΜΟΝΟ ΟΠΟΙΟΣ ΤΗΝ ΤΥΠΩΝΕΙ. Το φύλλο στυλ
      // βλέπει πλάτος, όχι κείμενο: με μόνο κριτήριο το πλάτος, ή κρατούσε κενή
      // γραμμή σε κάθε στενό πλακίδιο, ή έχανε τη στοίχιση εκεί που η ετικέτα
      // πράγματι τυλίγει. Ο λόγος και οι δύο μετρήσεις ζουν πάνω από τον κανόνα
      // `[data-long]` στο globals.css.
      data-long={label.length > 17 || undefined}
      data-fact={fact} data-fact-value={fact ? value : undefined}
      style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {facts && Object.entries(facts).map(([k, v]) => <span key={k} hidden data-fact={k} data-fact-value={v} />)}
      {/* Το ύψος γραμμής είναι 16 γιατί 16 είναι και το εικονίδιο.

          ΤΟ ⓘ ΑΚΟΛΟΥΘΕΙ ΤΗΝ ΤΕΛΕΥΤΑΙΑ ΛΕΞΗ (29/10/2026). Η ετικέτα ήταν flex:
          το κείμενο γινόταν ανώνυμο στοιχείο που, μόλις τύλιγε, έπιανε όλο το
          πλάτος και το ⓘ έφευγε στη δεξιά ακμή του πλακιδίου. Στην Απόδοση,
          στα 1.024, τρία πλακίδια είχαν το ⓘ δίπλα στη λέξη και το τέταρτο
          («Εκτιμώμενη καθαρή απόδοση») στη γωνία. Τώρα είναι κείμενο σε ροή:
          το ⓘ κάθεται στο τέλος της τελευταίας γραμμής, δεμένο με την
          τελευταία λέξη ώστε να μην πέσει μόνο του σε νέα γραμμή. */}
      <div className="kpi-label" style={info ? { lineHeight: '16px' } : undefined}>
        <GlueTail text={label}>{info}</GlueTail>
      </div>
      {/* Ουδέτερο by default· ο σημασιολογικός τόνος αποκαλύπτεται στο hover ή
          στο άγγιγμα (data-tone + globals.css), για χαμηλού θορύβου look. */}
      <KpiValue value={value} chars={chars} half={half} tone={toned ? tone : undefined} />
      {sub && <div style={{ fontSize: 'var(--fs-xs)', lineHeight: 1.4, fontWeight: subTone ? 600 : 400, color: (subTone && TONE_COLOR[subTone]) || 'var(--text-tertiary)', fontFamily: T.font.sans }}>{sub}</div>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Η ΓΡΑΜΜΗ ΣΤΟΙΧΕΙΩΝ: ΑΡΙΘΜΟΣ ΧΩΡΙΣ ΠΛΑΚΙΔΙΟ, ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// ΗΤΑΝ ΤΡΕΙΣ ΓΡΑΦΕΣ ΤΟΥ ΙΔΙΟΥ ΠΡΑΓΜΑΤΟΣ, σε Χαρτοφυλάκιο, Δαπάνες και
// Επισκόπηση δείγματος: ετικέτα, αριθμός, σημείωση, μέσα σε κάρτα που έχει ήδη
// δικό της περίγραμμα — οπότε δεύτερο κουτί θα ήταν κουτί μέσα σε κουτί.
//
// Τα τρία είχαν ήδη κοινό τον αριθμό (`KpiValue`) και την ετικέτα
// (`.kpi-label`)· αυτό που απέκλινε ήταν τα κενά, δηλαδή ακριβώς ό,τι φαίνεται
// όταν δύο τέτοιες γραμμές κάθονται δίπλα δίπλα: 8 εικονοστοιχεία κάτω από την
// ετικέτα στο ένα, 6 πάνω από τον αριθμό στο άλλο, τίποτα στο τρίτο.
//
// ΤΟ `null` ΔΕΝ ΕΙΝΑΙ ΚΕΝΟ ΚΕΙΜΕΝΟ. Οταν η τιμή δεν έχει έρθει ακόμη, η γραμμή
// δείχνει σκαλωσιά στο ύψος του αριθμού· ένα κενό στη θέση του θα διαβαζόταν
// ως «μηδέν» και θα πηδούσε η διάταξη μόλις έφτανε.
// ═══════════════════════════════════════════════════════════════════════════
export function Stat({ label, value, sub, chars }: {
  label: string;
  /** `null` όσο φορτώνει: σκαλωσιά, όχι κενό. */
  value: string | null;
  sub?: ReactNode;
  chars?: number;
}) {
  return (
    <div className="kpi-plain" style={{ minWidth: 0 }}>
      <div className="kpi-label" style={{ marginBottom: 6 }}>{label}</div>
      {value === null ? <Skeleton w={78} h={18} /> : <KpiValue value={value} chars={chars} />}
      {sub != null && sub !== '' && <div style={{ ...TT.caption, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Η ΛΩΡΙΔΑ ΣΤΟΙΧΕΙΩΝ ΤΗΣ ΚΑΡΤΑΣ, ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// ΗΤΑΝ ΔΥΟ ΓΡΑΦΕΣ ΤΟΥ ΙΔΙΟΥ ΠΡΑΓΜΑΤΟΣ: το βυθισμένο κουτί με τρία ή τέσσερα
// μεγέθη, στην κάρτα πελάτη και στην κάρτα ενοικιαστή. Και οι δύο έδιναν στην
// ετικέτα `whiteSpace: nowrap` με αποσιωπητικά — δηλαδή έλυναν το «δεν χωράει»
// κόβοντας τη λέξη. Ο χρήστης διάβαζε «ΑΚΑΘΑ…» και «ΜΕΣΗ …».
//
// ΜΙΑ ΕΤΙΚΕΤΑ ΠΟΥ ΔΕΝ ΔΙΑΒΑΖΕΤΑΙ ΔΕΝ ΕΙΝΑΙ ΕΤΙΚΕΤΑ. Το βιβλίο έχει ΗΔΗ την
// απάντηση, γραμμένη πάνω από το `.kpi-label`: όταν το πλακίδιο στενεύει, η
// ετικέτα κρατά δύο γραμμές. Εδώ η λωρίδα κάνει το αντίστοιχο ένα σκαλί πιο
// πάνω — κρατά λιγότερες ΣΤΗΛΕΣ — γιατί «ΑΚΑΘΑΡΙΣΤΑ» είναι ΜΙΑ λέξη: δεν
// τυλίγεται πουθενά, όσες γραμμές κι αν της δώσεις. Χρειάζεται πλάτος.
//
// ΤΟ ΠΛΗΘΟΣ ΤΩΝ ΣΤΗΛΩΝ ΤΟ ΔΙΝΕΙ ΤΟ COMPONENT, ΟΠΩΣ ΚΑΙ ΣΤΟ `KPIGrid`. Μια
// λωρίδα τριών μεγεθών σε πλέγμα τεσσάρων στηλών αφήνει τρύπα δεξιά· τα
// `--sc-*` είναι το πλήθος ΚΑΨΑΛΙΣΜΕΝΟ στα μεγέθη που όντως υπάρχουν.
// ═══════════════════════════════════════════════════════════════════════════
export type StatCell = {
  label: string;
  value: string;
  /** Το μέγεθος που κουβαλά την απάντηση: γράφεται με το κύριο χρώμα κειμένου. */
  strong?: boolean;
  /**
   * ΕΔΩ Ο ΤΟΝΟΣ ΦΑΙΝΕΤΑΙ ΠΑΝΤΑ ΚΑΙ ΔΙΑΦΕΡΕΙ ΑΠΟ ΤΟ ΠΛΑΚΙΔΙΟ ΕΠΙΤΗΔΕΣ. Στο
   * `Tile` ο τόνος αποκαλύπτεται στο hover, για ήσυχη οθόνη γεμάτη δείκτες.
   * Στην κάρτα εγγραφής το κόκκινο ΕΙΝΑΙ το μήνυμα — «ληξιπρόθεσμη οφειλή»
   * σε κάρτα ενοικιαστή που ο χρήστης σαρώνει με το μάτι, χωρίς να ακουμπήσει
   * καμία. Ενα προειδοποιητικό χρώμα που θέλει κέρσορα για να εμφανιστεί δεν
   * προειδοποιεί κανέναν σε κινητό.
   */
  tone?: Tone;
  title?: string;
};

/**
 * ΤΟ ΠΛΗΘΟΣ ΣΤΗΛΩΝ ΠΟΥ ΔΕΝ ΑΦΗΝΕΙ ΟΡΦΑΝΟ — Ο ΚΑΝΟΝΑΣ ΤΟΥ `KPIGrid`, ΜΙΑ ΦΟΡΑ.
 *
 * Ο μεγαλύτερος διαιρέτης του πλήθους που χωρά στο ταβάνι· αλλιώς το μεγαλύτερο
 * πλήθος που δεν αφήνει υπόλοιπο ένα· αλλιώς μία στήλη. Τέσσερα γίνονται 2+2,
 * πέντε 3+2, έξι 3+3. Ηταν γραμμένος μέσα στο `KPIGrid` και τον χρειάζεται και
 * η λωρίδα της κάρτας: μετρημένο στα 1.280, τέσσερα μεγέθη έβγαιναν 3+1 με το
 * «Μέση νύχτα» μόνο του και δύο τρύπες δίπλα του.
 */
export const balancedCols = (n: number, cap: number): number => {
  for (let d = Math.min(n, cap); d >= 2; d--) if (n % d === 0) return d;
  for (let d = Math.min(n, cap); d >= 2; d--) if (n % d !== 1) return d;
  return 1;
};

export function StatStrip({ items }: { items: StatCell[] }) {
  const n = items.length;
  // ΛΕΞΗ ΠΟΥ ΔΕΝ ΤΥΛΙΓΕΙ (αισθητική 95, 21/12/2026): από 12 γράμματα («Ληξιπρόθεσμα»)
  // η λωρίδα περιμένει τα 27em για τρεις στήλες (globals.css, `.stat-cells`).
  const longWord = items.some(m => typeof m.label === 'string' && m.label.split(/\s+/).some(w => w.length >= 12));
  return (
    <div className="stat-strip" data-longword={longWord || undefined}>
      {/* Στο στενό σκαλί δύο στήλες ΧΩΡΙΣ διαιρέτη, όπως και στο `KPIGrid`: το
          ορφανό το απλώνει το CSS σε όλο το πλάτος (`:last-child:nth-child(odd)`). */}
      <div className="stat-cells" style={{
        '--sc-2': Math.min(n, 2), '--sc-3': balancedCols(n, 3), '--sc-4': balancedCols(n, 4),
      } as CSSProperties}>
        {items.map((m, i) => (
          // ΧΩΡΙΣ `.kpi-plain` ΚΑΙ ΕΧΕΙ ΛΟΓΟ. Το κελί είναι subgrid (globals.css,
          // `.stat-cells > *`) και ο περιορισμός μεγέθους του `container-type`
          // ακυρώνει το subgrid: μετρημένο, τα κελιά έστηναν δικές τους γραμμές
          // και οι αριθμοί μιας σειράς έπεφταν σε δύο ύψη. Το `cqi` του αριθμού
          // μετρά τότε το δοχείο της λωρίδας και δεν πειράζει: το ταβάνι των 15
          // (`--kpi-max`) κόβει πριν προλάβει να μετρήσει οτιδήποτε.
          <div key={i} title={m.title} data-strong={m.strong || undefined}>
            <div className="kpi-label">{m.label}</div>
            <KpiValue value={m.value} tone={m.tone} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΡΤΑ ΕΓΓΡΑΦΗΣ: ΤΟ ΤΕΤΑΡΤΟ ΣΥΣΤΑΤΙΚΟ ΤΟΥ ΒΙΒΛΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Το πλακίδιο έχει όνομα, η γραμμή στοιχείων έχει, η μπάρα απέκτησε. Η κάρτα
// ενότητας (`Card`) υπήρχε ήδη· η ΚΑΡΤΑ ΕΓΓΡΑΦΗΣ — μια εγγραφή μέσα σε πλέγμα,
// που πατιέται και ανοίγει το ντοσιέ της — ήταν γραμμένη δύο φορές και οι επτά
// διαφορές των δύο γραφών είναι μετρημένες πάνω από την `.record-card` στο
// globals.css. Καμία δεν την είχε αποφασίσει κανείς.
//
// ── ΤΟ ΟΝΟΜΑ ΤΟΥ ΑΝΘΡΩΠΟΥ ΕΙΧΕ ΠΛΑΤΟΣ ΜΗΔΕΝ ─────────────────────────────────
// ΜΕΤΡΗΜΕΝΟ, ΣΕ ΚΑΘΕ ΠΛΑΤΟΣ ΑΠΟ 360 ΩΣ 1280: η στήλη του ονόματος έβγαινε 0
// έως 1 εικονοστοιχείο και η κάρτα έδειχνε αρχικά σε τετράγωνο, «τελ. επίσκεψη»
// σε τέσσερις γραμμές και κανένα όνομα. Η αιτία είναι κανόνας του flexbox, όχι
// στενή οθόνη: η στήλη του ονόματος είχε `flex: 1` (βάση ΜΗΔΕΝ) και η στήλη των
// σημάτων βάση `auto`, δηλαδή το μέγιστο περιεχόμενό της — και το σήμα «Ποσό
// προς επιβεβαίωση» είναι `nowrap`. Οποτε τα σήματα έπαιρναν όσο ήθελαν και το
// όνομα έπαιρνε ό,τι περίσσευε: τίποτα.
//
// ΤΑ ΣΗΜΑΤΑ ΠΗΓΑΝ ΚΑΤΩ ΑΠΟ ΤΟ ΟΝΟΜΑ, ΣΤΗΝ ΙΔΙΑ ΣΤΗΛΗ. Κάθονταν δίπλα του με
// τύλιγμα και στοίχιση δεξιά: όταν δεν χωρούσαν, έπεφταν σε δική τους σειρά
// που ξεκινούσε στη μέση της κάρτας (x≈133 έναντι 41 για όλα τα άλλα), ενώ
// ό,τι άλλο στην κάρτα στοιχίζεται αριστερά. Κάτω από το όνομα, το όνομα έχει
// όλο το πλάτος και τα σήματα μία σταθερή θέση σε κάθε κάρτα.
//
// ── ΕΝΑ ΚΟΥΜΠΙ ΑΝΟΙΓΜΑΤΟΣ, ΟΧΙ ΚΟΥΜΠΙ ΜΕ ΚΟΥΜΠΙΑ ΜΕΣΑ ────────────────────────
// Η κάρτα ήταν ολόκληρη `role="button"` με `aria-label`: ο αναγνώστης οθόνης
// άκουγε μόνο «Άνοιγμα καρτέλας: …» και όχι την οφειλή ή τη λήξη. Μέσα στο
// «κουμπί» ζούσαν άλλα κουμπιά (Διαγραφή) και σύνδεσμοι, που ο ρόλος δεν
// επιτρέπει. Τώρα το άνοιγμα είναι ΑΔΕΛΦΟ κουμπί, απλωμένο κάτω από όλη την
// κάρτα (`.record-card-open`, globals.css): το πάτημα οπουδήποτε ανοίγει το
// ντοσιέ, το περιεχόμενο διαβάζεται ως περιεχόμενο και οι σύνδεσμοι και οι
// ενέργειες κάθονται από πάνω του. Το δαχτυλίδι εστίασης ζωγραφίζεται σε όλη
// την κάρτα.
// ═══════════════════════════════════════════════════════════════════════════
export function RecordCard({ lead, title, sub, badges, actions, tone, onOpen, openLabel, children }: {
  /** Αρχικό/εικονίδιο αριστερά του ονόματος. */
  lead?: ReactNode;
  /** Το όνομα της εγγραφής. Κείμενο ΑΓΝΩΣΤΟΥ μήκους: κόβεται με αποσιωπητικά (.po-elide). */
  title: string;
  /** Η γραμμή κάτω από το όνομα (ημερομηνίες, ΑΦΜ, περίοδος). */
  sub?: ReactNode;
  /** Σήματα κατάστασης, κάτω από το όνομα, στοιχισμένα μαζί του. */
  badges?: ReactNode;
  /** Ενέργειες που αποκαλύπτονται στο hover (και είναι πάντα ορατές στο δάχτυλο). */
  actions?: ReactNode;
  /** Αλλάζει ΜΟΝΟ το περίγραμμα — π.χ. ληξιπρόθεσμη οφειλή. */
  tone?: 'negative' | 'warning';
  onOpen: () => void;
  /** Το όνομα του κουμπιού ανοίγματος. Χωρίς αυτό, «Άνοιγμα: <όνομα>». */
  openLabel?: string;
  children?: ReactNode;
}) {
  return (
    <div className="record-card" data-tone={tone}
      style={{ position: 'relative', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <button type="button" className="record-card-open" aria-label={openLabel ?? `Άνοιγμα: ${title}`} onClick={onOpen} />
      {/* ΟΙ ΕΝΕΡΓΕΙΕΣ ΕΙΝΑΙ ΕΚΤΟΣ ΡΟΗΣ. Ζούσαν κάτω από τα σήματα, στην ίδια
          στήλη: αόρατες μέχρι το hover αλλά ΠΑΡΟΥΣΕΣ στη διάταξη, δηλαδή 32
          εικονοστοιχεία κενού κάτω από κάθε σειρά σημάτων που τύλιγε. Το ×
          κάθεται στη γωνία, όπου το περιμένει το χέρι και δεν σπρώχνει τίποτα. */}
      {actions && <div className="record-card-act" style={{ position: 'absolute', top: 12, right: 12, zIndex: 1 }}>{actions}</div>}
      {/* ΚΕΦΑΛΙΔΑ: σήμα και όνομα, κεντραρισμένα στον ίδιο άξονα. */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', paddingRight: actions ? 36 : 0 }}>
        {lead && <div style={{ flexShrink: 0 }}>{lead}</div>}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="po-elide" title={title}
            style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.sans }}>{title}</div>
          {sub && <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>{sub}</div>}
        </div>
      </div>
      {/* ΤΑ ΣΗΜΑΤΑ ΞΕΚΙΝΟΥΝ ΑΠΟ ΤΗΝ ΑΚΡΗ ΤΗΣ ΚΑΡΤΑΣ (26.09.2026). Ζούσαν μέσα
          στη στήλη του ονόματος, 54px δεξιότερα από τη λωρίδα στατιστικών και
          τις επαφές από κάτω τους: τρία μπλοκ της ίδιας κάρτας με δύο αριστερές
          άκρες. Τώρα ό,τι είναι κάτω από την κεφαλίδα ξεκινά στην ίδια γραμμή. */}
      {badges && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{badges}</div>}
      {children}
    </div>
  );
}

export function KPIGrid({ items, columns, nested }: { items: KPIItem[]; columns?: number; nested?: boolean }) {
  // ── ΜΙΑ ΣΕΙΡΑ ΜΗΔΕΝΙΚΑ ΔΕΝ ΕΙΝΑΙ ΣΥΝΟΨΗ ────────────────────────────────
  // Σε άδεια οθόνη το Αρχείο τύπωνε «ΣΥΝΟΛΟ ΑΡΧΕΙΩΝ 0 · ΕΓΓΡΑΦΑ 0 ·
  // ΦΩΤΟΓΡΑΦΙΕΣ 0 · ΚΑΤΗΓΟΡΙΕΣ 0» και από κάτω, με εικονίδιο και κουμπί,
  // «Δεν έχεις ακόμη κανένα χαρτί εδώ». Η ίδια πληροφορία τέσσερις φορές με
  // αριθμούς και μία με λόγια — και τα τέσσερα πλακίδια δεν μετρούσαν τίποτα.
  //
  // Ο κανόνας ΥΠΗΡΧΕ ήδη, γραμμένος στο χέρι σε δύο οθόνες (`items.length > 0 &&
  // <KPIGrid…>` σε Checklist και Επαφές) και παραλειμμένος στις υπόλοιπες
  // δώδεκα. Εδώ γράφεται ΜΙΑ φορά, στο primitive, οπότε ισχύει παντού.
  //
  // ΜΟΝΟ όταν ΚΑΝΕΝΑ πλακίδιο δεν μετράει κάτι. Ένα μηδενικό δίπλα σε νούμερο
  // είναι απάντηση («εκκρεμότητες: 0») και μένει.
  if (!items.length || items.every(k => isBlankMetric(k.value))) return null;

  // Ρευστό πλέγμα: γεμίζει όσες στήλες χωράνε (min 150px) και «σπάει» μόνο του
  // σε 2 ή 1 στήλες σε tablet/κινητό, χωρίς media queries, δουλεύει παντού.
  const cols = columns ?? items.length;
  // ═══ ΤΟ ΡΕΥΣΤΟ ΠΛΕΓΜΑ ΑΦΗΝΕΙ ΕΝΑ ΠΛΑΚΙΔΙΟ ΜΟΝΟ ΤΟΥ ═══════════════════════
  // ΠΙΑΣΜΕΝΟ ΣΕ ΤΑΜΠΛΕΤΑ. Το `auto-fit` δίνει όσες στήλες ΧΩΡΑΝΕ, όχι όσες
  // βγαίνουν σε γεμάτες σειρές: πέντε δείκτες στα 820 έβγαζαν 4+1, με τον
  // πέμπτο μόνο του και τρύπα δεξιά. Στην οθόνη υπολογιστή δεν φαίνεται ποτέ,
  // γιατί χωρούν και οι πέντε.
  //
  // ΤΟ ΠΛΗΘΟΣ ΣΤΗΛΕΩΝ ΓΡΑΦΕΤΑΙ ΡΗΤΑ ΣΤΑ ΣΤΕΝΑ ΠΛΑΤΗ, με τον ίδιο κανόνα που
  // ισχύει ήδη στο `fixedCols`: ο μεγαλύτερος διαιρέτης του πλήθους που
  // χωράει. Τέσσερα γίνονται 2+2, έξι γίνονται 3+3, πέντε μένουν 3+2 που δεν
  // είναι ορφανό. Οι μεταβλητές ζουν εδώ και τα σπασίματα στο globals.css.
  //
  // ΚΑΙ Η ΖΩΝΗ 821 ΩΣ 1023 ΕΙΧΕ ΜΕΙΝΕΙ ΕΞΩ, ΠΟΥ ΕΙΝΑΙ ΑΚΡΙΒΩΣ Η ΤΑΜΠΛΕΤΑ ΣΕ
  // ΟΡΙΖΟΝΤΙΑ ΘΕΣΗ. Μετρημένο στον πάγκο: τέσσερα πλακίδια έβγαιναν 3+1 στα 900
  // και στα 1.000, ενώ στα 820 έβγαιναν σωστά 2+2 και στα 1.024 σωστά 4. Ο
  // χρήστης το φωτογράφισε στον υπολογιστή δανείου. Μπαίνει τρίτο σκαλί με
  // ταβάνι τέσσερα.
  //
  // ΚΑΙ Ο ΚΑΝΟΝΑΣ ΕΓΙΝΕ ΑΥΣΤΗΡΟΤΕΡΟΣ. Οταν δεν υπάρχει διαιρέτης, δεν αρκεί
  // «πάρε το ταβάνι»: πέντε πλακίδια σε τέσσερις στήλες δίνουν 4+1, δηλαδή
  // ακριβώς το ορφανό που αποφεύγουμε. Δεύτερο πέρασμα διαλέγει το μεγαλύτερο
  // πλήθος στηλών που ΔΕΝ αφήνει υπόλοιπο ένα.
  //
  // ΚΑΙ ΤΟ ΤΑΒΑΝΙ ΤΟΥ ΠΛΑΤΙΟΥ ΣΚΑΛΙΟΥ ΕΓΙΝΕ ΠΕΝΤΕ, ΟΧΙ ΤΕΣΣΕΡΑ. Με ταβάνι
  // τέσσερα, πέντε δείκτες δεν βρίσκουν διαιρέτη και πέφτουν στους ΤΡΕΙΣ: «3+2»
  // με μια τρύπα ολόκληρου πλακιδίου στη δεύτερη σειρά. Ο χρήστης το
  // φωτογράφισε στο Χαρτοφυλάκιο και αναπαράχθηκε στα 1.100, στα 1.200 και στα
  // 1.279 — παντού κάτω από το πλατύ σκαλί.
  //
  // ΓΙΑΤΙ ΧΩΡΑΝΕ ΤΑ ΠΕΝΤΕ: μετρημένο στα 1.279, η σειρά είναι 1.231 φαρδιά, που
  // δίνει πλακίδιο 238 — περισσότερο από τα 185 που θέλει το μακρύτερο ποσό.
  // Μετρημένο και στα 1.100: πλακίδιο 200. Το ταβάνι υπάρχει για να μη βγουν
  // εννιά πλακίδια σε σειρά, όχι για να σπάσει μια σειρά που χωράει.
  // Ο κανόνας ζει στο `balancedCols`, γιατί τον χρειάζεται και η λωρίδα της
  // κάρτας (`StatStrip`). Ιδιο σκεπτικό με το `fixedCols`: με ταβάνι δύο, το
  // ορφανό πιάνει μισό πλάτος και δίπλα του χάσκει τρύπα ίδιου μεγέθους.
  const step = (cap: number) => balancedCols(cols, cap);
  // ═══ ΣΤΟ ΤΗΛΕΦΩΝΟ ΔΥΟ ΣΤΗΛΕΣ, ΓΙΑΤΙ ΤΟ ΟΡΦΑΝΟ ΤΟ ΛΥΝΕΙ ΗΔΗ ΤΟ CSS ═════════
  // ΤΙ ΜΕΤΡΗΘΗΚΕ ΣΕ Galaxy A, 360×800. Το Χαρτοφυλάκιο έχει ΠΕΝΤΕ δείκτες. Ο
  // κανόνας των διαιρετών, με ταβάνι δύο, δεν βρίσκει διαιρέτη (5 % 2 = 1) και
  // υποχωρεί σε ΜΙΑ στήλη: πέντε κάρτες η μία κάτω από την άλλη, γύρω στα 900
  // εικονοστοιχεία, δηλαδή μιάμιση οθόνη για πέντε αριθμούς.
  //
  // ΟΜΩΣ ΤΟ ΟΡΦΑΝΟ ΕΧΕΙ ΗΔΗ ΛΥΘΕΙ, ΑΛΛΟΥ. Στο globals.css, κάτω από τα 650:
  // «.kpi-row > .kpi-card:last-child:nth-child(odd) { grid-column: 1 / -1 }».
  // Το τελευταίο μονό πλακίδιο απλώνεται σε ΟΛΟ το πλάτος, οπότε δεν υπάρχει
  // ούτε ορφανό ούτε τρύπα: πέντε δείκτες γίνονται 2+2+1 με το ένα πλατύ.
  //
  // Δύο προστασίες για το ίδιο πράγμα· η μία ακύρωνε την άλλη. Στο στενό
  // ταβάνι μετράει μόνο πόσα ΧΩΡΑΝΕ· τη συμμετρία την κρατά το CSS.
  const sm = Math.min(cols, 2);
  // Το μήκος του μακρύτερου νούμερου της σειράς· ο λόγος είναι γραμμένος στο
  // `KpiValue`. Μετριέται σε χαρακτήρες, γιατί ο αριθμός γράφεται με
  // `tabular-nums` και εκεί κάθε χαρακτήρας πιάνει το ίδιο πλάτος.
  const widest = items.reduce((m, k) => Math.max(m, k.value.length), 0);
  // ΤΟ `auto-fit` ΕΦΥΓΕ ΑΠΟ ΤΟ INLINE ΚΑΙ ΜΑΖΙ ΤΟΥ Η ΤΥΦΛΗ ΖΩΝΗ. Οσο το πλήθος
  // στηλών γραφόταν εδώ ως «όσες χωράνε», ο κανόνας των διαιρετών ίσχυε μόνο
  // κάτω από τα 1.023, δηλαδή παντού ΕΚΤΟΣ από την οθόνη του φορητού. Πλέον το
  // πλήθος το ορίζουν και στα τέσσερα σκαλιά οι μεταβλητές, το φύλλο στυλ τις
  // διαβάζει, ενώ το inline κρατά μόνο ό,τι δεν είναι διάταξη.
  return (
    <div className="kpi-row kpi-grid" style={{ display: 'grid', gap: 12, marginBottom: 16, '--kpi-xl': cols, '--kpi-lg': step(5), '--kpi-md': step(3), '--kpi-sm': sm } as React.CSSProperties}>
      {/* Η σειρά κρατά ό,τι είναι σειρά — πλήθος στηλών, κοινό μήκος αριθμού,
          το πλατύ τελευταίο πλακίδιο. Το ίδιο το πλακίδιο το ζωγραφίζει το
          `Tile`, που το ζωγραφίζει και για όποιον στήνει δικό του πλέγμα. */}
      {items.map((k, i) => (
        <Tile key={i} {...k} chars={widest} half={i === items.length - 1 && items.length % 2 === 1} nested={nested} />
      ))}
    </div>
  );
}

// ═══ Badge, μικρή ετικέτα κατάστασης (Πληρώθηκε, Ενεργό…) ════════════════
//
// ΤΑ ΕΝΝΕΑ ΕΙΚΟΝΟΣΤΟΙΧΕΙΑ ΗΤΑΝ ΚΕΦΑΛΑΙΑ ΕΛΛΗΝΙΚΑ. Το Badge γράφει με
// `text-transform: uppercase` και letter-spacing, δηλαδή στο πιο δύσκολο
// σχήμα για μικρό μέγεθος: χωρίς κάτω ουρές και χωρίς ψηλά γράμματα, το μάτι
// δεν έχει σε τι να πιαστεί και διαβάζει σχήμα αντί για λέξη. Έντεκα
// εικονοστοιχεία σε Badge και Chip, ένα μέγεθος και για τα δύο.
// ═══════════════════════════════════════════════════════════════════════════
// Η ΜΠΑΡΑ — ΤΟ ΤΕΤΑΡΤΟ ΣΥΣΤΑΤΙΚΟ ΤΟΥ ΒΙΒΛΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΛΑΚΙΔΙΟ ΕΙΧΕ ΟΝΟΜΑ (`KPIGrid`), Η ΚΑΡΤΑ ΕΙΧΕ (`Card`), Η ΜΠΑΡΑ ΟΧΙ. Το
// ίδιο σχήμα ήταν γραμμένο με το χέρι σε τριάντα σημεία, μέσα σε είκοσι αρχεία:
// μια αυλακιά, ένα γέμισμα σε ποσοστό, μια στρογγυλή γωνία, μια μετάβαση.
//
// ΤΙ ΚΟΣΤΙΣΕ Η ΑΠΟΥΣΙΑ ΤΟΥ, ΜΕΤΡΗΜΕΝΟ ΣΤΑ ΙΔΙΑ ΤΡΙΑΝΤΑ ΣΗΜΕΙΑ:
//
//  · ΥΨΗ 2, 3, 4, 6, 11 ΚΑΙ 12 ΓΙΑ ΤΟ ΙΔΙΟ ΠΡΑΓΜΑ. Καμία απόφαση δεν τα διάλεξε·
//    το καθένα γράφτηκε τη μέρα του.
//  · ΑΛΛΟΣ ΚΑΝΕΙ ΣΥΓΚΡΑΤΗΣΗ, ΑΛΛΟΣ ΟΧΙ. Δεκατρία σημεία γράφουν σκέτο
//    `width: ${pct}%`. Οταν το ποσοστό ξεπεράσει το εκατό — υπέρβαση
//    προϋπολογισμού, δόση πάνω από το εισόδημα — το γέμισμα βγαίνει ΕΞΩ από την
//    αυλακιά του. Δεν είναι θέμα γούστου: η μπάρα δείχνει τότε ψέματα, γιατί
//    «γεμάτη» και «διπλάσια από γεμάτη» φαίνονται ίδιες.
//  · ΤΟ ΠΟΣΟΣΤΟ ΔΕΝ ΕΦΤΑΝΕ ΠΟΤΕ ΣΕ ΑΝΑΓΝΩΣΤΗ ΟΘΟΝΗΣ. Μια χρωματιστή λωρίδα
//    χωρίς κείμενο είναι, για όποιον δεν τη βλέπει, τίποτα.
//
// ΜΕΛΑΝΙ, ΟΧΙ ΜΠΛΕ (21/12/2026). Το γέμισμα ήταν στο --accent, το χρώμα της
// κύριας ενέργειας: δίπλα σε κουμπί, μια μπάρα προόδου έμοιαζε κι αυτή κουμπί.
// Τώρα μελάνι πάνω στη γραμμή-χάρακα, όπως κάθε μετρητής του συστήματος
// γραφημάτων (app/dashboard/components/charts).
//
// Εδώ γράφεται μία φορά, με συγκράτηση στο μηδέν και στο εκατό και με ρόλο
// `meter` όταν υπάρχει ένα γέμισμα. Πολλά κομμάτια δίπλα δίπλα (σύνθεση δόσης,
// άτοκο σκέλος, έσοδα και έξοδα) είναι το ΙΔΙΟ συστατικό με πολλά μέρη, όχι
// δεύτερο συστατικό.
// ═══════════════════════════════════════════════════════════════════════════

/** Ενα κομμάτι της μπάρας: πόσο πιάνει, με τι χρώμα και τι λέει. */
export interface BarPart {
  /** Ποσοστό του πλάτους, 0 ως 100. Συγκρατείται. */
  pct: number;
  /** Χρώμα γεμίσματος. Προεπιλογή ο τόνος της εφαρμογής. */
  tone?: string;
  /** Τι είναι αυτό το κομμάτι, για το ποντίκι και για τον αναγνώστη οθόνης. */
  title?: string;
}

/**
 * Μία αυλακιά με ένα ή περισσότερα γεμίσματα.
 *
 * @param pct   ένα γέμισμα, σε ποσοστό. Αγνοείται αν δοθούν `parts`.
 * @param parts πολλά γεμίσματα, το ένα δίπλα στο άλλο.
 * @param label τι μετρά η μπάρα. Φτάνει σε αναγνώστη οθόνης, όχι στο μάτι:
 *   δίπλα της υπάρχει ήδη γραμμένος ο αριθμός σε κάθε οθόνη που τη δείχνει.
 */
export function Bar({
  pct, parts, height = 6, tone = 'var(--text-primary)', track = 'var(--hairline)',
  label, title, animate = true, grow = false, style,
}: {
  pct?: number; parts?: readonly BarPart[]; height?: number;
  tone?: string; track?: string; label?: string; title?: string;
  animate?: boolean;
  /**
   * Γεμίζει από το μηδέν στην πρώτη εμφάνιση, αντί να είναι ήδη γεμάτη.
   *
   * ΖΕΙ ΕΔΩ ΚΑΙ ΟΧΙ ΣΤΟΝ ΚΑΛΟΥΝΤΑ. Ηταν δικό του component στις Συστάσεις, με
   * `useState` και `requestAnimationFrame` — και με σωστό χειρισμό της σβηστής
   * κίνησης, που ο επόμενος που θα το αντέγραφε δεν θα κουβαλούσε.
   */
  grow?: boolean;
  style?: CSSProperties;
}) {
  const clamp = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));
  // Με σβηστή την κίνηση ξεκινά γεμάτη: καμία δεύτερη απόδοση, κανένα τρεμόπαιγμα.
  // ΙΔΙΑ ΠΡΩΤΗ ΑΠΟΔΟΣΗ ΣΕ ΔΙΑΚΟΜΙΣΤΗ ΚΑΙ ΠΕΡΙΗΓΗΤΗ. Ο αρχικοποιητής διάβαζε
  // την προτίμηση κίνησης από το `document`: ο διακομιστής έβγαζε άδεια μπάρα,
  // ο περιηγητής γεμάτη· η React το έβλεπε ως ασυμφωνία ενυδάτωσης. Τώρα
  // η μπάρα γεμίζει πάντα στο επόμενο καρέ· με λιγότερη κίνηση (συσκευής ή
  // Ρυθμίσεων) το CSS μηδενίζει τη μετάβαση και το γέμισμα είναι ακαριαίο.
  const [grown, setGrown] = useState(() => !grow);
  useEffect(() => {
    if (!grow) return;
    const id = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(id);
  }, [grow, pct, parts]);
  const scale = grown ? 1 : 0;
  const list: BarPart[] = parts
    ? parts.map(p => ({ ...p, pct: clamp(p.pct) * scale }))
    : [{ pct: clamp(pct ?? 0) * scale, tone }];
  // Ως 12 ψηλή η μπάρα είναι πίλλα: το μισό του ύψους. Γράφεται ως `pill`
  // (ο περιηγητής κόβει την ακτίνα στο μισό της μικρής πλευράς), ώστε η ΙΔΙΑ
  // απόφαση να μη μετριέται ως πέντε διαφορετικές ακτίνες (1,5 · 2 · 3 · 4 · 6)
  // ανάλογα με το ύψος. Οπτική διαφορά μηδέν.
  const r = height <= 12 ? T.radius.pill : 6;
  // Ο ρόλος `meter` έχει νόημα μόνο για ΜΙΑ ποσότητα. Με πολλά κομμάτια, η
  // μπάρα είναι σύνθεση και ο αριθμός που θα ανακοίνωνε δεν θα ήταν κανενός.
  const single = list.length === 1 && !!label;
  return (
    <div
      title={title}
      role={single ? 'meter' : undefined}
      aria-label={single ? label : undefined}
      aria-valuenow={single ? Math.round(clamp(pct ?? 0)) : undefined}
      aria-valuemin={single ? 0 : undefined}
      aria-valuemax={single ? 100 : undefined}
      style={{ display: 'flex', height, background: track, borderRadius: r, overflow: 'hidden', ...style }}
    >
      {list.map((p, i) => (
        <div key={i} title={p.title} style={{
          width: `${p.pct}%`, background: p.tone || tone,
          transition: animate ? `width .45s ${T.ease.emphasized}` : undefined,
        }}/>
      ))}
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: Tone }) {
  const tv = toneVars(tone);
  return (
    <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '3px 9px', borderRadius: T.radius.badge, background: tv.bg, border: `1px solid ${tv.border}`, color: tv.color, fontFamily: T.font.sans, whiteSpace: 'nowrap' as const }}>
      {children}
    </span>
  );
}

// ═══ Chip, κανονική «pill» ετικέτα (mixed-case, όπως και το Badge)
// Ένα ενιαίο primitive για όλα τα chips των Ρυθμίσεων: ίδια γεωμετρία παντού
// (padding/radius/μέγεθος/βάρος). Το gap:6 αφήνει μικρή τελεία/εικονίδιο να
// καθίσει μέσα (π.χ. ο παλλόμενος live-dot). Το title περνά για tooltip.
//
// ΤΟ ΟΝΟΜΑ ΔΕΝ ΒΓΑΙΝΕΙ ΠΟΤΕ ΕΞΩ ΑΠΟ ΤΟ ΚΟΥΤΙ ΤΟΥ. Το `nowrap` έλεγε στο chip να
// αγνοήσει το πλάτος του γονέα του: όποιο όνομα δεν χωρούσε, απλώς έβγαινε έξω.
// Μετρημένο στον πάγκο, στο πλέγμα των μικρογραφιών του Αρχείου: το «από
// «Έπιπλα και εξοπλισμός»» έπιανε 209 εικονοστοιχεία μέσα σε κάρτα των 192.
//
// Το `normal` με `maxWidth: 100%` το κάνει να σπάει σε δεύτερη γραμμή αντί να
// ξεφεύγει. Δεν κρύβει τίποτα (καμία αποσιώπηση, κανένα tooltip που δεν ανοίγει
// σε αφή) και δεν αλλάζει τίποτα στα chips μίας λέξης: το σπάσιμο ενεργοποιείται
// ΜΟΝΟ εκεί που σήμερα υπάρχει υπερχείλιση. Το `wrap-word` πιάνει και τη μία
// λέξη που από μόνη της είναι φαρδύτερη από την κάρτα.
export function Chip({ children, tone = 'neutral', title }: { children: ReactNode; tone?: Tone; title?: string }) {
  const tv = toneVars(tone);
  return (
    <span title={title} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 'var(--fs-xs)', fontWeight: 700, padding: '3px 9px', borderRadius: T.radius.pill, background: tv.bg, border: `1px solid ${tv.border}`, color: tv.color, fontFamily: T.font.sans, maxWidth: '100%', whiteSpace: 'normal' as const, overflowWrap: 'anywhere' as const, letterSpacing: '0.01em', lineHeight: 1.4 }}>
      {children}
    </span>
  );
}

// ═══ ΤΟ TierBadge ΕΦΥΓΕ ═══════════════════════════════════════════════════
// Ηταν ένα «χτυπημένο νόμισμα» — ακτινική μεταλλική διαβάθμιση, ανάγλυφη
// στεφάνη, εσωτερικό αυλάκι, γυαλάδα που έτρεχε στο hover — με ένα σπιτάκι
// μέσα, για να πει στον χρήστη ότι είναι ιδιώτης. Κάτι που ήδη ξέρει.
//
// Δεν πατιόταν, δεν άλλαζε, δεν προειδοποιούσε και καθόταν στην πιο ακριβή
// θέση της εφαρμογής: δίπλα στο όνομα του ακινήτου, στην κορυφή κάθε οθόνης.
// Στις άλλες τρεις θέσεις του ήταν επανάληψη — το πακέτο γράφεται δίπλα του με
// το όνομά του. Ο ίδιος του ο κώδικας το είχε ήδη παραδεχτεί μία φορά, όταν
// αφαιρέθηκε το κείμενο «ΙΔΙΟΤΗΤΑ · Επαγγελματίας» που το συνόδευε.
//
// Και το σκεύωμα δεν ταίριαζε πουθενά: η υπόλοιπη διεπαφή είναι επίπεδη και
// ήσυχη, με μία σκιά ανά επίπεδο. Ενα μετάλλιο με τέσσερις inset σκιές είναι
// άλλη γλώσσα.
// ═══════════════════════════════════════════════════════════════════════════

// ═══ InfoBanner, η γραμμή ειδοποίησης με την τελεία (dot) των Bills ═══════
// ΤΟ `className` ΠΑΕΙ ΣΤΟ ΚΕΙΜΕΝΟ, ΟΧΙ ΣΤΟ ΠΛΑΙΣΙΟ. Το πλαίσιο —χρώμα τόνου,
// κουκκίδα, γέμισμα— είναι η ταυτότητα του στοιχείου και δεν παραμετροποιείται.
// Αυτό που αλλάζει κατά περίπτωση είναι το ΜΕΤΡΟ του κειμένου: μια επεξήγηση
// τριών γραμμών μέσα σε στήλη 361 εικονοστοιχείων θέλει `po-just`, ενώ μια
// προειδοποίηση μιας γραμμής δεν έχει τι να στοιχίσει. Χωρίς αυτή την υποδοχή
// το μόνο που έμενε ήταν να βγει το κείμενο έξω από το InfoBanner — δηλαδή να
// χαθεί ο τόνος για χάρη της στοίχισης.
export function InfoBanner({ children, tone = 'info', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  const tv = toneVars(tone);
  return (
    <div style={{ background: tv.bg, border: `1px solid ${tv.border}`, borderRadius: T.radius.inner, padding: '10px 16px', marginBottom: 10, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
      <div style={{ width: 6, height: 6, borderRadius: T.radius.pill, background: tv.color, flexShrink: 0, marginTop: 6 }}/>
      <div className={className} style={{ flex: 1, fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.6 }}>{children}</div>
    </div>
  );
}

// ═══ ExportButton, κοινό κουμπί εξαγωγής Excel (ίδιο σε όλα τα tabs) ═══════
//
// ΕΙΧΕ ΔΕΥΤΕΡΟ ΚΟΥΜΠΙ ΠΟΥ ΖΗΤΟΥΣΕ ΑΠΟ ΤΟΝ ΧΡΗΣΤΗ ΝΑ ΔΙΑΛΕΞΕΙ:
//
//     «Μορφοποιημένο»           Έτοιμο για εκτύπωση, ελληνικό «1.234,56€»
//     «Επεξεργάσιμο (δεδομένα)» Ζωντανά αριθμητικά κελιά + άθροισμα SUM
//
// Δηλαδή ζητούσε να διαλέξει αν το αρχείο του θα αθροίζεται. Η πρώτη επιλογή —
// η ΠΡΟΕΠΙΛΟΓΗ — έγραφε τα ποσά ως κείμενο: ο λογιστής επέλεγε τη στήλη και το
// Excel έδειχνε «Άθροισμα: 0», με το πράσινο τριγωνάκι «αριθμός αποθηκευμένος
// ως κείμενο» σε κάθε γραμμή. Δεν είναι επιλογή του χρήστη το αν το αρχείο του
// είναι σωστό. Έμεινε ένα κουμπί και ένα αρχείο που κάνει και τα δύο: φαίνεται
// ελληνικά (από τη μορφή του κελιού) ΚΑΙ αθροίζεται.
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΛΑΙΣΙΟ ΕΠΙΛΟΓΗΣ, ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// ΗΤΑΝ ΓΡΑΜΜΕΝΟ ΠΕΝΤΕ ΦΟΡΕΣ, ΜΕ ΠΕΝΤΕ ΣΧΗΜΑΤΑ. Το ίδιο χειριστήριο, στην ίδια
// εφαρμογή, με διαφορετική γεωμετρία σε κάθε καρτέλα:
//
//   Χαρτοφυλάκιο   18px, ακτίνα 6, περίγραμμα 2px, διάφανο φόντο
//   Αρχείο         18px, ακτίνα 6, περίγραμμα 1,5px, φόντο ανασηκωμένο
//   Επαφές         19px, ακτίνα 6, περίγραμμα 1,5px, δαχτυλίδι εστίασης
//   Απογραφή       18px, ακτίνα 3, περίγραμμα 2px σε χρώμα κειμένου
//   Φάκελος        18px, ακτίνα 6, περίγραμμα 1,5px, φόντο επιφάνειας
//
// ΚΑΙ Η ΔΙΑΦΟΡΑ ΔΕΝ ΗΤΑΝ ΜΟΝΟ ΑΙΣΘΗΤΙΚΗ. Δύο από τα πέντε ήταν <span> με
// role="checkbox": ο κανόνας του δαπέδου αφής πιάνει μόνο <button>, <select>
// και <input>, οπότε εκείνα έμεναν στόχος 18 εικονοστοιχείων στο δάχτυλο.
// Ενα ακόμη ήταν <button> ΧΩΡΙΣ την κλάση `po-box`, δηλαδή έπεφτε μέσα στο
// δάπεδο και τεντωνόταν σε 18 × 44: φτιαγμένος στόχος, χαλασμένο σχήμα.
//
// Η κλάση `po-box` λύνει και τα δύο (app/globals.css): το σχήμα μένει 18 × 18
// και ένα αόρατο ψευδοστοιχείο απλώνει την περιοχή αφής στα 44 × 44, χωρίς να
// κουνηθεί η διάταξη ούτε ένα εικονοστοιχείο.
//
// ΓΙΑΤΙ <button role="checkbox"> ΚΑΙ ΟΧΙ <span>: το κουμπί ενεργοποιείται με
// κενό και Enter από μόνο του, χωρίς χειρόγραφο onKeyDown σε κάθε αντίγραφο.
// Το `aria-checked` λέει την κατάσταση, το «mixed» τη μερική επιλογή.
// ═══════════════════════════════════════════════════════════════════════════
export function SelectBox({ checked, indeterminate, onChange, label }: {
  checked: boolean; indeterminate?: boolean; onChange: () => void; label: string;
}) {
  const on = checked || indeterminate;
  return (
    <button
      type="button" className="po-box" role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked} aria-label={label}
      // Η γραμμή από κάτω είναι συχνά κι αυτή πατήσιμη (άνοιγμα εγγραφής): το
      // πάτημα στο πλαίσιο επιλέγει, δεν ανοίγει.
      onClick={e => { e.stopPropagation(); onChange(); }}
      // ΣΤΟΧΟΣ 24, ΠΛΑΙΣΙΟ 18. Το axe μετρούσε 18 × 18 στο Χαρτοφυλάκιο στα 375,
      // κάτω από το 24 του WCAG 2.5.8. Το κουμπί μεγαλώνει διάφανο και το
      // αρνητικό περιθώριο (2, στο πλέγμα αποστάσεων) κρατά τη διάταξη σχεδόν όπως ήταν· το ορατό πλαίσιο μένει 18.
      style={{
        width: 24, height: 24, margin: -2, flexShrink: 0, padding: 0, border: 0, background: 'transparent',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
      }}>
      <span style={{
        width: 18, height: 18, borderRadius: T.radius.xs,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        // ΜΕΛΑΝΙ, ΟΧΙ ΜΠΛΕ (benchmark αισθητικής, κύμα 1, 21/12/2026): το μπλε μένει
        // στην κύρια ενέργεια της οθόνης· ένα επιλεγμένο κουτάκι δεν είναι ενέργεια.
        border: `1.5px solid ${on ? 'var(--text-primary)' : 'var(--border-control)'}`,
        background: on ? 'var(--text-primary)' : 'var(--bg-elevated)',
        color: 'var(--bg-surface)',
        transition: `background 0.14s ${T.ease.standard}, border-color 0.14s ${T.ease.standard}`,
      }}>
      {checked
        ? <svg width={11} height={11} viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6.3l2.2 2.2L9.5 3.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
        : indeterminate ? <span style={{ width: 8, height: 2, borderRadius: 3, background: 'currentColor' }} /> : null}
      </span>
    </button>
  );
}

export function ExportButton({ onClick, label = 'Εξαγωγή Excel', title = 'Εξαγωγή σε Excel (.xlsx)', disabled }: { onClick: () => void; label?: string; title?: string; disabled?: boolean }) {
  const icon = <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>;
  // ΤΟ ΙΔΙΟ ΚΟΥΜΠΙ ΠΟΥ ΕΙΝΑΙ ΚΑΙ ΤΟ «ΑΚΥΡΩΣΗ» ΔΙΠΛΑ ΤΟΥ. Το τοπικό `base`
  // απαριθμούσε διάφανο φόντο, περίγραμμα `--border-default` και κείμενο
  // `--text-secondary`: γράμμα προς γράμμα ό,τι λέει ήδη το
  // `.po-btn[data-variant="secondary"]`. Οι δύο διαφορές του — γέμισμα 14 αντί
  // 18 και ακτίνα χαπιού αντί για 10 — δεν ήταν απόφαση· ήταν το ότι γράφτηκε
  // χωριστά. Ενα κουμπί εξαγωγής δεν έχει λόγο να είναι στρογγυλότερο από το
  // κουμπί δίπλα του. Ο τίτλος μένει, γιατί ΠΡΟΣΘΕΤΕΙ την επέκταση του αρχείου
  // που το λεκτικό δεν λέει.
  return (
    <Btn variant="secondary" onClick={onClick} disabled={disabled} title={title}>
      {icon}{label}
    </Btn>
  );
}

// ═══ EmptyState, κενή κατάσταση με πρόσκληση σε δράση (όχι σκέτο «κενό») ══
//
// ΤΟ `icon` ΔΕΝ ΕΙΝΑΙ ΚΑΛΛΩΠΙΣΜΟΣ. Μετρήθηκε ότι το 86% των κενών καταστάσεων
// της εφαρμογής είναι χειρόγραφες, με 7 διαφορετικά αρχέτυπα, 20 paddings και
// 6 μεγέθη τίτλου — και η δομική αιτία ήταν ακριβώς αυτή η παράλειψη: όποιος
// ήθελε εικονίδιο δεν μπορούσε να χρησιμοποιήσει το primitive, οπότε έγραφε
// δικό του από την αρχή. Ένα primitive που δεν καλύπτει τη συνηθισμένη ανάγκη
// δεν αγνοείται από αμέλεια· παρακάμπτεται από ανάγκη.
// ═══ EmptyState ═══════════════════════════════════════════════════════════
// ΤΟ ΚΕΝΟ ΔΕΝ ΕΠΙΤΡΕΠΕΤΑΙ ΝΑ ΠΙΑΝΕΙ ΠΕΡΙΣΣΟΤΕΡΟ ΧΩΡΟ ΑΠΟ ΤΟ ΠΕΡΙΕΧΟΜΕΝΟ.
//
// Μια οθόνη σαν την Απογραφή ή τον Ενοικιαστή έχει έξι ως οκτώ κενές
// καταστάσεις. Με την προηγούμενη διάταξη κάθε μία έπιανε ~258px, δηλαδή πάνω
// από δύο ολόκληρες οθόνες κύλισης για να πει «δεν υπάρχει τίποτα ακόμη».
//
// ΤΙ ΜΕΤΡΗΘΗΚΕ (τρεις πραγματικές κενές καταστάσεις, οθόνη 1280px):
//   πριν  · εικονίδιο 44px από πάνω, υπόδειξη σε 380px, περιθώριο 40px → 775px, 8 γραμμές
//   μετά  · εικονίδιο 18px πλάι στον τίτλο, υπόδειξη σε 620px, περιθώριο 26px → 474px, 5 γραμμές
//
// Το κέρδος δεν είναι το περιθώριο· είναι το ΠΛΑΤΟΣ. Στα 380px και μέγεθος 11
// μια πρόταση 150 χαρακτήρων σπάει σε τρεις γραμμές. Στα 620px χωρά σε δύο και
// διαβάζεται σαν πρόταση αντί για στήλη. Το εικονίδιο δεν χάθηκε — μετακόμισε
// δίπλα στον τίτλο, όπου κάνει την ίδια δουλειά με το ένα τρίτο του ύψους.
// ═══ Η ΚΕΝΗ ΚΑΤΑΣΤΑΣΗ ΔΕΝ ΚΕΝΤΡΑΡΕΤΑΙ ═══════════════════════════════════════
// ΤΟ ΚΕΝΤΡΑΡΙΣΜΑ ΣΠΑΕΙ ΤΟ ΚΕΙΜΕΝΟ ΣΕ ΣΚΑΛΟΠΑΤΙΑ. Μετρημένο στην κάρτα των
// λογαριασμών: ο τίτλος έπεφτε σε δύο γραμμές («Κανένας λογαριασμός / ακόμη»)
// και η υπόδειξη σε τρεις, με ΚΑΘΕ γραμμή να ξεκινά και να τελειώνει αλλού.
// Καμία κάθετη ακμή, τέσσερα διαφορετικά αριστερά άκρα, το εικονίδιο να
// κολυμπά κάπου στη μέση. Το ίδιο κείμενο στοιχισμένο αριστερά είναι δύο
// ευθείες γραμμές που πιάνουν όλο το πλάτος της κάρτας.
//
// ΚΑΙ ΤΟ ΚΕΝΤΡΟ ΔΕΝ ΕΙΝΑΙ ΟΥΔΕΤΕΡΗ ΕΠΙΛΟΓΗ. Είναι το σχήμα «δεν υπάρχει τίποτα
// εδώ, λυπάμαι» — αφίσα, όχι διεπαφή. Οι κορυφαίες εφαρμογές πληρωμών γράφουν
// την κενή κατάσταση σαν κάθε άλλη σειρά της οθόνης: αριστερά, πέρα πέρα, με
// την πράξη ακριβώς από κάτω. Η κενή κατάσταση δεν είναι λιγότερο οθόνη.
// ═══ Η ΚΕΝΗ ΣΕΛΙΔΑ ΔΕΝ ΕΙΝΑΙ ΚΕΝΗ ΚΑΡΤΑ ═════════════════════════════════════
// Τα παραπάνω ισχύουν για κενή κατάσταση ΜΕΣΑ σε κάρτα ή λίστα. Οταν όμως
// είναι ΟΛΟ το περιεχόμενο της σελίδας (η Απογραφή σε ακίνητο χωρίς επίπλωση),
// η ίδια μικρή γραμμή στη γωνία μιας οθόνης 1920 διαβαζόταν ως σπασμένη
// σελίδα («τι χάλι είναι αυτό», 25.09.2026). Το `page` τη γράφει ως πλαίσιο
// της σελίδας: εικονίδιο σε πλακίδιο, τίτλος σε μέγεθος ενότητας, η εξήγηση,
// ΤΙ θα βρεις εδώ όταν ανοίξει (`points`) και οι ενέργειες. Στοιχισμένο
// αριστερά, στο πλάτος της σελίδας, όπως κάθε άλλη κάρτα.
export function EmptyState({ title, hint, action, icon, page, points }: { title: string; hint?: string; action?: ReactNode; icon?: ReactNode; page?: boolean; points?: readonly string[] }) {
  // ΤΟ ΠΛΕΓΜΑ ΠΙΣΩ ΑΠΟ ΕΙΚΟΝΙΔΙΟ ΚΑΙ ΤΙΤΛΟ, ΜΟΝΟ ΣΤΗΝ ΚΕΝΗ ΣΕΛΙΔΑ (21/12/2026).
  // Μια σελίδα χωρίς περιεχόμενο είναι η οθόνη που «αναπνέει»: εκεί το χαρτί
  // σχεδίου του ιστοτόπου λέει «εδώ θα μπει κάτι». Η λωρίδα 128 εικ. στην
  // κορυφή της κάρτας, μηδέν στις πλαϊνές ακμές (καμία γωνία δεν κόβεται) και
  // σβηστή πριν από τα σημεία και τις ενέργειες. Η κενή
  // γραμμή ΜΕΣΑ σε κάρτα (παρακάτω) δεν το παίρνει: κάθεται δίπλα σε πίνακες
  // και λίστες, όπου θα ήταν θόρυβος.
  if (page) return (
    <div className="po-grid po-grid-band" style={{ ['--grid-h' as string]: '128px', padding: `${T.sp.xxl}px`, background: 'var(--surface-raised)', border: '1px solid var(--border-raised)', borderRadius: T.radius.card, boxShadow: 'var(--highlight-inset), var(--elev-1)', fontFamily: T.font.sans }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: T.sp.lg }}>
        {icon && <span aria-hidden style={{ width: T.h.lg, height: T.h.lg, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: T.radius.inner, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>{icon}</span>}
        <div style={{ minWidth: 0, flex: 1 }}>
          <h2 style={{ ...TT.h2, fontSize: 18, margin: 0, color: 'var(--text-primary)', textWrap: 'balance' as const }}>{title}</h2>
          {hint && <p style={{ margin: '6px 0 0', fontSize: 'var(--fs-md)', lineHeight: 1.6, color: 'var(--text-secondary)', textWrap: 'pretty' as const }}>{hint}</p>}
        </div>
      </div>
      {points && points.length > 0 && (
        <ul style={{ listStyle: 'none', margin: `${T.sp.xl}px 0 0`, padding: `${T.sp.lg}px 0 0`, borderTop: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: `${T.sp.md}px ${T.sp.xl}px` }}>
          {points.map(pt => (
            <li key={pt} style={{ display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 'var(--fs-base)', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
              {/* Κουκκίδα λίστας, όχι κατάσταση: ουδέτερη. Το μπλε της οθόνης ανήκει στην ενέργεια. */}
              <span aria-hidden style={{ width: 6, height: 6, flexShrink: 0, borderRadius: T.radius.pill, background: 'var(--text-tertiary)', transform: 'translateY(-2px)' }} />
              {pt}
            </li>
          ))}
        </ul>
      )}
      {action && <div className="act-row" style={{ marginTop: T.sp.xl, display: 'flex', gap: 10, flexWrap: 'wrap' }}>{action}</div>}
    </div>
  );
  return (
    <div style={{ padding: '22px 2px', color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        {icon && <span aria-hidden style={{ display: 'inline-flex', alignItems: 'center', color: 'var(--text-tertiary)', flexShrink: 0 }}>{icon}</span>}
        <span style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-secondary)' }}>{title}</span>
      </div>
      {hint && <div style={{ fontSize: 12, lineHeight: 1.6, textWrap: 'pretty' as const }}>{hint}</div>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  );
}

// ═══ Grid helpers, τα g2/g3/g4 των Bills, μία φορά για όλους ══════════════
// Ρευστά πλέγματα: «auto-fit + minmax(min(100%, Xpx))» ώστε σε στενές οθόνες
// (κινητό/tablet) να πέφτουν αυτόματα σε λιγότερες στήλες ή μία, ενώ σε desktop
// κρατούν την επιθυμητή διάταξη. Το «min(100%, …)» εγγυάται ότι ποτέ δεν
// ξεπερνούν το πλάτος του γονέα (μηδενική οριζόντια κύλιση).
/**
 * ΤΟ ΚΑΔΡΟ ΤΗΣ ΚΑΡΤΕΛΑΣ — ΕΝΑ, ΓΙΑ ΝΑ ΜΗ ΜΕΤΑΚΙΝΕΙΤΑΙ Η ΑΚΡΗ.
 *
 * ΤΟ ΣΦΑΛΜΑ, ΜΕΤΡΗΜΕΝΟ. Πέντε καρτέλες έστηναν δικό τους κέλυφος πάνω από το
 * κοινό `.app-content`, με πέντε διαφορετικές αποφάσεις: 880 κεντραρισμένο,
 * 920 ΚΑΡΦΩΜΕΝΟ ΑΡΙΣΤΕΡΑ, 900 καρφωμένο αριστερά, 1080 κεντραρισμένο, 1100
 * κεντραρισμένο — και δύο από αυτές πρόσθεταν και δεύτερο περιθώριο 28/24 πάνω
 * στο 24 που δίνει ήδη το κέλυφος. Οι υπόλοιπες δώδεκα δεν έβαζαν τίποτα.
 *
 * Σε οθόνη 1600 εικονοστοιχείων, η δεξιά άκρη του περιεχομένου κουνιόταν σε
 * ΚΑΘΕ αλλαγή καρτέλας και σε δύο από αυτές το περιεχόμενο κατέβαινε κιόλας.
 * Κανένα από αυτά δεν είναι σφάλμα που σπάει κάτι· όλα μαζί είναι ο λόγος που
 * το προϊόν διαβάζεται σαν δώδεκα προϊόντα.
 *
 * ΔΥΟ ΜΕΤΡΑ, ΟΝΟΜΑΣΜΕΝΑ, ΣΕ ΕΝΑ ΣΗΜΕΙΟ (02.11.2026). Ακόμη και με κοινό
 * κέλυφος, κάθε καρτέλα έδινε δικό της αριθμό: Επαφές 1080, Σχέδιο 920,
 * Πρόσκληση 900, Ρυθμίσεις 880 και οι υπόλοιπες ολόκληρο το πλάτος. Τέσσερα
 * πλάτη για δύο είδη σελίδας. Τώρα:
 *
 *   · `wide`: καρτέλες δεδομένων (λίστες, πίνακες, πλακίδια). Ολο το πλάτος
 *     του κελύφους, όπως κάθε άλλη καρτέλα δεδομένων.
 *   · `form`: ρυθμίσεις, φόρμες και κείμενο προς ανάγνωση. Στενή στήλη, ώστε
 *     η γραμμή να διαβάζεται και τα πεδία να μην τεντώνονται σε ένα μέτρο.
 *
 * Η ΑΡΙΣΤΕΡΗ ΑΚΡΗ ΔΕΝ ΜΕΤΑΚΙΝΕΙΤΑΙ ΠΟΤΕ. Με κεντράρισμα, το 880 στα 1280
 * ξεκινούσε πενήντα εικονοστοιχεία πιο μέσα από τον τίτλο της διπλανής
 * καρτέλας· κάθε αλλαγή καρτέλας έκανε τον τίτλο να πηδά. Η στενή στήλη
 * ξεκινά στο ΙΔΙΟ x με τις καρτέλες πλήρους πλάτους και απλώς σταματά νωρίτερα·
 * το μάτι βρίσκει τον τίτλο εκεί που τον άφησε.
 */
// ΤΟ ΜΕΤΡΟ ΤΗΣ ΦΟΡΜΑΣ ΕΙΝΑΙ ΜΕΤΑΒΛΗΤΗ ΤΟΥ ΚΕΛΥΦΟΥΣ (10/12/2026): `--content-form`
// μέσα στη στήλη `--content-max` (app/globals.css). Ο αριθμός ζει σε ένα σημείο.
export const PAGE_MEASURE = { wide: undefined, form: 'var(--content-form)' } as const;
export type PageMeasure = keyof typeof PAGE_MEASURE;
/** Αριθμός: μεταβατικό, για κλήσεις που δεν έχουν περάσει ακόμη σε όνομα. */
export const pageShell = (measure: PageMeasure | number = 'wide'): CSSProperties => ({
  fontFamily: T.font.sans,
  maxWidth: typeof measure === 'number' ? measure : PAGE_MEASURE[measure],
});

// ── Κοινό πεδίο εισόδου Ρυθμίσεων ─────────────────────────────────────────
// Μία γεωμετρία (ύψος/ακτίνα/border/χρώματα) για όλα τα «χειροποίητα» inputs των
// Ρυθμίσεων, ώστε να μη διαφέρουν μεταξύ τους. Το focus ring μπαίνει με την κλάση
// `po-field` (globals.css), χωρίς ανά-input JS handlers.
export const settingsField: CSSProperties = {
  width: '100%', height: T.h.lg, padding: '0 14px', borderRadius: T.radius.inner,
  border: '1px solid var(--border-control)', background: 'var(--bg-surface)',
  color: 'var(--text-primary)', fontSize: 14, fontFamily: T.font.sans, outline: 'none', boxSizing: 'border-box',
};

export const g2: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 14, marginBottom: 14 };
export const g3: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: 14, marginBottom: 14 };
export const g4: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 120px), 1fr))', gap: 14, marginBottom: 14 };
