'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΠΩΣ ΒΡΙΣΚΩ ΤΟ ΚΛΕΙΔΙ · 1 ΛΕΠΤΟ»: ΕΝΑ ΒΗΜΑ ΤΗ ΦΟΡΑ, ΜΕ ΑΠΕΙΚΟΝΙΣΕΙΣ ΤΗΣ ΑΑΔΕ
// ─────────────────────────────────────────────────────────────────────────
// Ιδιοκτήτης 14/12/2026: μία μεγάλη απεικόνιση, τίτλος, μία γραμμή, «1/3», «Πίσω» και
// «Επόμενο». Το πρώτο βήμα δείχνει το «Κλειδί στην ΑΑΔΕ» από πάνω, τον ΜΟΝΟ
// σύνδεσμο προς την ΑΑΔΕ (ο οδηγός δεν έχει δικό του)·
// το τελευταίο, με «Συμπλήρωση στοιχείων», κλείνει τον οδηγό και πάει στο
// «Όνομα χρήστη ΑΑΔΕ» από κάτω. Κλειστός στην αρχή: ο δρόμος του κλειδιού δεν
// παίρνει πάτημα. Βήματα και εικόνες: lib/mydata/guide.ts.
//
// ΚΑΝΕΝΑ ΑΛΜΑ ΥΨΟΥΣ. Ολες οι απεικονίσεις (MydataGuideArt.tsx), όπως και όλα
// τα κείμενα, κάθονται στο ίδιο κελί του πλέγματος· φαίνεται μόνο το τρέχον. Ετσι
// το ύψος είναι του μεγαλύτερου και δεν αλλάζει ανά βήμα.
//
// ΧΩΡΙΣ ΜΠΛΕ. Κύριο κουμπί της οθόνης είναι η «Σύνδεση»· τα κουμπιά του οδηγού
// είναι δευτερεύοντα.
//
// ΠΛΗΚΤΡΟΛΟΓΙΟ ΚΑΙ ΑΝΑΓΝΩΣΤΗΣ ΟΘΟΝΗΣ. ← και → αλλάζουν βήμα μέσα στον οδηγό· η
// εστίαση μένει στο κουμπί που πατήθηκε (το «Επόμενο» και η «Συμπλήρωση» είναι το
// ίδιο κουμπί). Ο αριθμός του βήματος ανακοινώνεται (aria-live). Η εναλλαγή είναι
// σβήσιμο του `--motion`, που το `prefers-reduced-motion` μηδενίζει.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { T, TT, Btn } from '@/components/Theme';
import { GUIDE_STEPS, GUIDE_TITLE, GUIDE_NO_BUSINESS, GUIDE_FILL, ART_NOTE } from '@/lib/mydata/guide';
import MydataGuideArt, { type ArtId } from './MydataGuideArt';

const CAPTION = { ...TT.caption, margin: 0, color: 'var(--text-secondary)' } as const;
const N = GUIDE_STEPS.length;

/**
 * Ολα τα στοιχεία στο ίδιο κελί· φαίνεται μόνο το τρέχον. Το `visibility` γυρίζει
 * σε ορατό ΑΜΕΣΩΣ (αλλιώς η εστίαση στο κουμπί που εμφανίζεται αποτυγχάνει) και σε
 * κρυφό μόλις σβήσει η αδιαφάνεια.
 */
const layer = (on: boolean) => ({
  gridArea: '1 / 1', minWidth: 0, opacity: on ? 1 : 0, visibility: on ? 'visible' : 'hidden',
  transition: on ? `opacity ${T.motion.css}` : `opacity ${T.motion.css}, visibility 0s linear ${T.motion.dur}`,
} as const);

export default function MydataGuide({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [at, setAt] = useState(0);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const fillBtn = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  /** Πού πάει η εστίαση μετά την αλλαγή βήματος, όταν το κουμπί της σβήνει. */
  const refocus = useRef<'next' | 'fill' | null>(null);

  // Μόλις ανοίξει (όχι στην πρώτη απόδοση), η εστίαση πάει στον οδηγό: τα ← και →
  // δουλεύουν αμέσως και ο αναγνώστης οθόνης ακούει πού βρίσκεται.
  useEffect(() => {
    if (open && opened.current) panel.current?.focus();
    opened.current = true;
  }, [open]);

  // Η εστίαση δεν χάνεται ποτέ. Στο πρώτο βήμα το «Πίσω» σβήνει και η εστίαση πάει
  // στο «Επόμενο». Το «Επόμενο» και η «Συμπλήρωση στοιχείων» κάθονται στο ίδιο κελί
  // (ίδιο πλάτος σειράς σε κάθε βήμα)· όποιο κρύβεται παραδίδει την εστίαση στο άλλο.
  useEffect(() => {
    const want = refocus.current;
    refocus.current = null;
    if (want === 'next') next.current?.focus();
    if (want === 'fill') fillBtn.current?.focus();
  }, [at]);
  const go = (to: number) => {
    const k = Math.max(0, Math.min(N - 1, to));
    const el = document.activeElement;
    if (k === N - 1 && el === next.current) refocus.current = 'fill';
    else if (k < N - 1 && el === fillBtn.current) refocus.current = 'next';
    else if (k === 0 && el !== panel.current) refocus.current = 'next';
    setAt(k);
  };
  const fill = () => {
    setOpen(false);
    setAt(0);
    const field = root.current?.closest('section')?.querySelector<HTMLInputElement>('input[name="username"]');
    field?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
  };

  const last = at === N - 1;
  return (
    <div ref={root} style={{ display: 'grid', gap: T.sp.sm, minWidth: 0 }}>
      {/* Το βελάκι στην ίδια ευθεία με το περιεχόμενο: το οριζόντιο γέμισμα του
          κουμπιού βγαίνει προς τα αριστερά (ίδιο με το .sp-cta). */}
      <div style={{ ['--btn-pad' as string]: `9px ${T.sp.md}px`, marginInlineStart: -T.sp.md, justifySelf: 'start' }}>
        <Btn variant="ghost" expanded={open} controls={id} onClick={() => setOpen(o => !o)}>
          <span aria-hidden="true" style={{ display: 'inline-block', marginRight: T.sp.sm, transition: `transform ${T.motion.css}`, transform: open ? 'rotate(90deg)' : 'none' }}>›</span>
          {GUIDE_TITLE}
        </Btn>
      </div>
      {open && (
        <div id={id} style={{ display: 'grid', gap: T.sp.md, minWidth: 0 }}>
          <div ref={panel} role="group" aria-roledescription="οδηγός" aria-label={GUIDE_TITLE} tabIndex={-1} onKeyDown={onKey}
            // Το ορατό δαχτυλίδι εστίασης έρχεται από το :focus-visible του globals.css.
            style={{ display: 'grid', gap: T.sp.md, minWidth: 0, borderRadius: T.radius.inner }}>
            {/* Η ΑΠΕΙΚΟΝΙΣΗ: όλες στο ίδιο κελί, οπότε το ύψος είναι της ψηλότερης και δεν αλλάζει. */}
            <figure style={{ margin: 0, display: 'grid', gap: T.sp.sm, minWidth: 0 }}>
              <div style={{ display: 'grid', alignItems: 'center', padding: T.sp.lg, borderRadius: T.radius.inner, background: 'var(--surface-sunken)', border: '1px solid var(--border-subtle)', minWidth: 0 }}>
                {GUIDE_STEPS.map((s, i) => (
                  <div key={s.id} aria-hidden={i !== at} style={layer(i === at)}><MydataGuideArt id={s.id as ArtId} alt={s.alt} /></div>
                ))}
              </div>
              <figcaption style={{ ...TT.caption, margin: 0, color: 'var(--text-tertiary)' }}>{ART_NOTE}</figcaption>
            </figure>

            {/* ΤΙΤΛΟΣ ΚΑΙ ΜΙΑ ΓΡΑΜΜΗ: όλα στο ίδιο κελί, ώστε το ύψος να μη χοροπηδά. */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', columnGap: T.sp.md, alignItems: 'start', minWidth: 0 }}>
              <div style={{ display: 'grid', minWidth: 0 }}>
                {GUIDE_STEPS.map((s, i) => (
                  <div key={s.id} aria-hidden={i !== at} style={{ ...layer(i === at), display: 'grid', gap: T.sp.xs, alignContent: 'start' }}>
                    <p style={{ ...TT.bodySm, margin: 0, fontWeight: 600, color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>{s.title}</p>
                    <p style={CAPTION}>{s.text}</p>
                  </div>
                ))}
              </div>
              <p aria-live="polite" aria-atomic="true" style={{ ...TT.caption, margin: 0, color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                <span className="sr-only">Βήμα </span>{at + 1}/{N}<span className="sr-only">: {GUIDE_STEPS[at].title}</span>
              </p>
            </div>

            <div className="act-row" style={{ display: 'flex', alignItems: 'center', gap: T.sp.sm, flexWrap: 'wrap' }}>
              {/* Στο πρώτο βήμα κρυφό, με τη θέση του: τίποτα δεν μετακινείται. */}
              <span style={{ visibility: at === 0 ? 'hidden' : 'visible' }}><Btn variant="ghost" onClick={() => go(at - 1)} disabled={at === 0}>Πίσω</Btn></span>
              <span style={{ flex: 1 }} />
              <span style={{ display: 'grid', justifyItems: 'end' }}>
                <span aria-hidden={last} style={layer(!last)}><Btn ref={next} variant="secondary" onClick={() => go(at + 1)} disabled={last}>Επόμενο</Btn></span>
                <span aria-hidden={!last} style={layer(last)}><Btn ref={fillBtn} variant="secondary" onClick={fill} disabled={!last}>{GUIDE_FILL}</Btn></span>
              </span>
            </div>
          </div>
          {/* Στο πλάτος του κειμένου και μακριά από τη δεξιά γωνία: εκεί κάθεται το κουμπί της Νόας. */}
          <p style={{ ...CAPTION, padding: '10px 12px', borderRadius: T.radius.inner, border: '1px solid var(--border-subtle)', width: 'fit-content', maxWidth: 'min(72ch, calc(100% - 48px))' }}>
            {GUIDE_NO_BUSINESS}
          </p>
        </div>
      )}
    </div>
  );
}
