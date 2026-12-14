'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΠΩΣ ΒΡΙΣΚΩ ΤΟ ΚΛΕΙΔΙ · 1 ΛΕΠΤΟ»: ΤΕΣΣΕΡΑ ΒΗΜΑΤΑ ΜΕ ΠΡΑΓΜΑΤΙΚΕΣ ΟΘΟΝΕΣ ΤΗΣ ΑΑΔΕ
// ─────────────────────────────────────────────────────────────────────────
// Ιδιοκτήτης 11/12/2026: «οδηγίες μέσα στο app με πραγματικές εικόνες και πολύ
// λίγα λόγια». Ανοίγει μέσα στη σύνδεση (MydataConnect.tsx), πάνω από τα πεδία
// «Όνομα χρήστη ΑΑΔΕ» και «Κλειδί ΑΑΔΕ», όχι σε άλλη σελίδα· κλειστός, δεν
// προσθέτει πάτημα στον δρόμο του κλειδιού. Βήματα και εικόνες: lib/mydata/guide.ts.
//
// ΤΟ ΣΤΙΓΜΙΟΤΥΠΟ ΜΕΝΕΙ ΑΥΤΟ ΠΟΥ ΕΙΝΑΙ. Καθαρό πλαίσιο με λεπτή γραμμή πάνω σε
// ήσυχη επιφάνεια, χωρίς ψεύτικη συσκευή γύρω του. Το σημείο που πατιέται έχει
// δαχτυλίδι σκούρο με λευκό περίγραμμα: η οθόνη της ΑΑΔΕ είναι πάντα φωτεινή,
// οπότε το δαχτυλίδι φαίνεται ίδιο και στα δύο θέματα. Κανένα μπλε: το μπλε
// ανήκει στο κύριο κουμπί της οθόνης.
//
// ΦΟΡΤΩΣΗ. Οι εικόνες υπάρχουν μόνο όταν ανοίξει ο οδηγός· AVIF με εφεδρεία WebP,
// οκνηρή φόρτωση, πλάτος και ύψος δηλωμένα, οπότε τίποτα δεν μετακινείται όταν
// φτάσουν. Η τηλεφωνική οθόνη δεν πλαταίνει πέρα από το μισό του αρχείου της
// (πυκνότητα 2): μένει ευκρινής και σε οθόνη Retina.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState } from 'react';
import { T, TT, Btn, RuntimeImg } from '@/components/Theme';
import { GUIDE_STEPS, GUIDE_TITLE, GUIDE_NO_BUSINESS, type GuideShot } from '@/lib/mydata/guide';
import { MYDATA_REGISTER_URL } from '@/lib/mydata/selfText';

const CAPTION = { ...TT.caption, margin: 0, color: 'var(--text-secondary)' } as const;

// ΤΕΣΣΕΡΑ, ΔΥΟ Ή ΕΝΑ ΣΕ ΣΕΙΡΑ, ΠΟΤΕ ΤΡΙΑ. Το σκέτο `auto-fill` έβγαζε 3+1 στα
// 834 και στα 1.024 (e2e:layout, ορφανό πλακίδιο). Η στήλη παίρνει το ελάχιστο
// πλάτος του σκαλιού που χωρά: τέσσερις όταν χωρούν τέσσερις των MIN, αλλιώς
// δύο, αλλιώς μία. Ο πολλαπλασιαστής κάνει το «χωρά;» βήμα μέσα στο CSS.
const MIN = 220;
const GAP = T.sp.xxl;
const fit = (n: number) => `${n * MIN + (n - 1) * GAP}px`;
const COLS = `repeat(auto-fill, minmax(max(calc((100% - ${3 * GAP}px) / 4 - 1px), min(max(calc((100% - ${GAP}px) / 2 - 1px), min(100%, calc((${fit(2)} - 100%) * 999))), calc((${fit(4)} - 100%) * 999))), 1fr))`;

function Shot({ shot, alt }: { shot: GuideShot; alt: string }) {
  const tall = shot.h > shot.w;
  return (
    <div style={{
      display: 'grid', placeItems: 'center', padding: T.sp.lg, minWidth: 0,
      borderRadius: T.radius.inner, background: 'var(--surface-sunken)', border: '1px solid var(--border-subtle)',
    }}>
      <div style={{
        position: 'relative', width: '100%', maxWidth: tall ? Math.round(shot.w / 2.5) : Math.round(shot.w / 1.75),
        borderRadius: T.radius.chip, overflow: 'hidden', background: 'var(--qr-paper)',
        border: '1px solid var(--border-default)', boxShadow: 'var(--elev-1)',
      }}>
        <picture>
          <source type="image/avif" srcSet={`${shot.src}.avif`} />
          <RuntimeImg src={`${shot.src}.webp`} alt={alt} width={shot.w} height={shot.h} style={{ display: 'block', width: '100%', height: 'auto' }} />
        </picture>
        {shot.ring && (
          <span aria-hidden="true" style={{
            position: 'absolute', left: `${shot.ring.x}%`, top: `${shot.ring.y}%`, width: `${shot.ring.w}%`, height: `${shot.ring.h}%`,
            borderRadius: T.radius.xs, boxShadow: '0 0 0 2px var(--brand-ink), 0 0 0 4px var(--on-media)', pointerEvents: 'none',
          }} />
        )}
      </div>
    </div>
  );
}

export default function MydataGuide({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div style={{ display: 'grid', gap: T.sp.sm, minWidth: 0 }}>
      <div>
        <Btn variant="ghost" expanded={open} controls={id} onClick={() => setOpen(o => !o)}>
          <span aria-hidden="true" style={{ display: 'inline-block', marginRight: T.sp.sm, transition: 'transform .15s', transform: open ? 'rotate(90deg)' : 'none' }}>›</span>
          {GUIDE_TITLE}
        </Btn>
      </div>
      {open && (
        <div id={id} style={{ display: 'grid', gap: T.sp.md, minWidth: 0 }}>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: GAP, gridTemplateColumns: COLS }}>
            {GUIDE_STEPS.map((s, i) => (
              // Υποπλέγμα: οι κεφαλίδες μιας σειράς παίρνουν κοινό ύψος, οπότε οι
              // εικόνες αρχίζουν στην ίδια γραμμή όσο κι αν διαφέρει το κείμενο.
              <li key={s.id} style={{ display: 'grid', gridTemplateRows: 'subgrid', gridRow: 'span 2', rowGap: T.sp.md, minWidth: 0 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: T.sp.md, rowGap: T.sp.xs, alignItems: 'start', minWidth: 0 }}>
                  <span aria-hidden="true" style={{
                    width: 24, height: 24, borderRadius: T.radius.pill, display: 'inline-grid', placeItems: 'center',
                    ...TT.caption, fontWeight: 700, color: 'var(--text-primary)', border: '1px solid var(--border-default)', background: 'var(--bg-surface)',
                  }}>{i + 1}</span>
                  <div style={{ display: 'grid', gap: T.sp.xs, minWidth: 0 }}>
                    <p style={{ ...TT.bodySm, margin: 0, fontWeight: 600, color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>
                      {s.path.map(p => `«${p}»`).join(' › ')}
                    </p>
                    <p style={CAPTION}>{s.text}</p>
                    {i === 0 && (
                      <p style={CAPTION}>
                        <a className="po-link po-tap-inline" data-tone="quiet" href={MYDATA_REGISTER_URL} target="_blank" rel="noopener noreferrer">myDATA στην ΑΑΔΕ</a>
                      </p>
                    )}
                  </div>
                </div>
                <Shot shot={s.shot} alt={s.alt} />
              </li>
            ))}
          </ol>
          {/* Στο πλάτος του κειμένου και μακριά από τη δεξιά γωνία: εκεί κάθεται το κουμπί της Νόας. */}
          <p style={{ ...CAPTION, padding: '10px 12px', borderRadius: T.radius.inner, border: '1px solid var(--border-subtle)', width: 'fit-content', maxWidth: 'min(72ch, calc(100% - 48px))' }}>
            {GUIDE_NO_BUSINESS}
          </p>
        </div>
      )}
    </div>
  );
}
