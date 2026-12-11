'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΠΩΣ ΒΓΑΙΝΕΙ ΤΟ ΚΛΕΙΔΙ · 1 ΛΕΠΤΟ»: ΟΚΤΩ ΒΗΜΑΤΑ, ΛΙΓΑ ΛΟΓΙΑ, ΠΡΑΓΜΑΤΙΚΕΣ ΕΙΚΟΝΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Ιδιοκτήτης 11/12/2026: «οδηγίες μέσα στο app με πραγματικές εικόνες και πολύ
// λίγα λόγια». Ανοίγει μέσα στο «Μόνος μου» της σύνδεσης (MydataConnect.tsx),
// όχι σε άλλη σελίδα. Τα βήματα και οι εικόνες ζουν στο lib/mydata/guide.ts.
// Οι εικόνες φορτώνουν μόνο όταν ανοίξει ο οδηγός: πριν από το πρώτο άνοιγμα
// δεν υπάρχει καν στοιχείο που να τις ζητά. Οι κάρτες της ΑΑΔΕ δείχνουν τη διαδρομή
// του μενού ώσπου να μπει στιγμιότυπο (AADE_SHOTS).
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useState } from 'react';
import { T, TT, Btn } from '@/components/Theme';
import { GUIDE_STEPS, GUIDE_TITLE, GUIDE_NO_BUSINESS, type GuideStep } from '@/lib/mydata/guide';

/** Το θέμα όπως το γράφει το <html> (εφαρμογή και πάγκος). */
function useMode(): 'light' | 'dark' {
  const read = () => (typeof document !== 'undefined' && document.documentElement.getAttribute('data-mode') === 'light' ? 'light' : 'dark');
  const [mode, setMode] = useState<'light' | 'dark'>(read);
  useEffect(() => {
    const el = document.documentElement;
    const obs = new MutationObserver(() => setMode(read()));
    obs.observe(el, { attributes: true, attributeFilter: ['data-mode'] });
    return () => obs.disconnect();
  }, []);
  return mode;
}

const CAPTION = { ...TT.caption, margin: 0, color: 'var(--text-tertiary)', letterSpacing: 0.2 } as const;

function Shot({ step, mode }: { step: GuideStep; mode: 'light' | 'dark' }) {
  const frame = { width: '100%', borderRadius: T.radius.inner, overflow: 'hidden', border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)' } as const;
  if (step.shot) {
    const src = typeof step.shot === 'string' ? step.shot : step.shot[mode];
    // ΟΛΟΚΛΗΡΗ Η ΕΙΚΟΝΑ, ΣΤΟ ΔΙΚΟ ΤΗΣ ΣΧΗΜΑ (αξιολόγηση 11/12/2026): το πλαίσιο
    // 16:10 με `cover` έκοβε τα βήματα 6 και 7. Τώρα το πλαίσιο παίρνει τον λόγο
    // πλευρών του αρχείου, οπότε τίποτα δεν κόβεται και τίποτα δεν μετακινείται
    // όταν φορτώσει. Φόντο αντί για <img>: χωρίς σίγαση ESLint (no-img-element).
    const ratio = typeof step.shot === 'string' ? '16 / 10' : `${step.shot.w} / ${step.shot.h}`;
    return (
      <div role="img" aria-label={step.alt} style={{
        ...frame, aspectRatio: ratio, backgroundImage: `url(${src})`, backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat',
      }} />
    );
  }
  // Χωρίς στιγμιότυπο: η διαδρομή του μενού της ΑΑΔΕ, ακριβώς όπως γράφεται εκεί.
  return (
    <div role="img" aria-label={step.alt} style={{ ...frame, display: 'grid', alignContent: 'start', gap: 6, padding: '10px 12px' }}>
      <span style={{ ...CAPTION, justifySelf: 'start' }}>aade.gr</span>
      {step.path.map((p, i) => (
        <span key={p} style={{
          ...TT.bodySm, display: 'block', width: 'fit-content', maxWidth: '100%', padding: '6px 10px', borderRadius: T.radius.inner, overflowWrap: 'anywhere',
          background: i === step.path.length - 1 ? 'var(--bg-elevated)' : 'transparent',
          border: `1px solid ${i === step.path.length - 1 ? 'var(--border-strong, var(--border-subtle))' : 'var(--border-subtle)'}`,
          color: 'var(--text-primary)', fontWeight: i === step.path.length - 1 ? 600 : 400,
        }}>{p}</span>
      ))}
    </div>
  );
}

export default function MydataGuide({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const mode = useMode();
  const id = useId();
  return (
    <div style={{ display: 'grid', gap: T.sp.sm, minWidth: 0 }}>
      <div>
        <Btn variant="ghost" expanded={open} controls={id} onClick={() => setOpen(o => !o)}>
          <span aria-hidden="true" style={{ display: 'inline-block', marginRight: 8, transition: 'transform .15s', transform: open ? 'rotate(90deg)' : 'none' }}>›</span>
          {GUIDE_TITLE}
        </Btn>
      </div>
      {open && (
        <div id={id} style={{ display: 'grid', gap: T.sp.md }}>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: T.sp.md, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))' }}>
            {GUIDE_STEPS.map((s, i) => (
              <li key={s.id} style={{ display: 'grid', gap: 8, alignContent: 'start', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span aria-hidden="true" style={{
                    width: 22, height: 22, flexShrink: 0, borderRadius: T.radius.pill, display: 'inline-grid', placeItems: 'center',
                    ...TT.caption, border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)', fontWeight: 700,
                  }}>{i + 1}</span>
                  <span style={CAPTION}>{s.where === 'aade' ? 'ΑΑΔΕ' : 'PROPERWISE'}</span>
                </div>
                <Shot step={s} mode={mode} />
                {s.shot && (
                  <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-primary)', lineHeight: 1.45 }}>
                    {s.path.map(p => `«${p}»`).join(' › ')}
                  </p>
                )}
                <p style={{ ...TT.caption, margin: 0, color: 'var(--text-secondary)' }}>{s.text}</p>
              </li>
            ))}
          </ol>
          {/* Στο πλάτος του κειμένου και μακριά από τη δεξιά γωνία: εκεί κάθεται το κουμπί της Νόας. */}
          <p style={{ ...TT.caption, margin: 0, color: 'var(--text-secondary)', padding: '10px 12px', borderRadius: T.radius.inner, border: '1px solid var(--border-subtle)', width: 'fit-content', maxWidth: 'min(72ch, calc(100% - 48px))' }}>
            {GUIDE_NO_BUSINESS}
          </p>
        </div>
      )}
    </div>
  );
}
