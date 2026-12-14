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
// φτάσουν.
//
// ΤΑ ΓΡΑΜΜΑΤΑ ΣΤΟ ΦΥΣΙΚΟ ΤΟΥΣ ΜΕΓΕΘΟΣ (αξιολόγηση 14/12/2026). Ολόκληρη οθόνη
// τηλεφώνου σε πλακίδιο των 235 έβγαζε τα κουμπιά της ΑΑΔΕ στα 4–5 px. Τώρα κάθε
// εικόνα είναι κομμένη γύρω από την κίνηση και φαίνεται ως το `max` της
// (lib/mydata/guide.ts). Δύο στήλες το πολύ: σε τέσσερις, το πλακίδιο ξανάπεφτε
// στα 235. Στο στενό πλάτος το πλαίσιο πιάνει όλη τη στήλη, χωρίς περιθώριο.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState } from 'react';
import { T, TT, Btn, RuntimeImg } from '@/components/Theme';
import { GUIDE_STEPS, GUIDE_TITLE, GUIDE_NO_BUSINESS, type GuideShot } from '@/lib/mydata/guide';
import { MYDATA_REGISTER_URL } from '@/lib/mydata/selfText';

const CAPTION = { ...TT.caption, margin: 0, color: 'var(--text-secondary)' } as const;

// ΔΥΟ Ή ΜΙΑ ΣΤΗΛΗ, ΠΟΤΕ 3+1. Δύο όταν χωρούν δύο των MIN, αλλιώς μία· ο
// πολλαπλασιαστής κάνει το «χωρά;» βήμα μέσα στο CSS.
const MIN = 300;
const GAP = T.sp.xxl;
const COLS = `repeat(auto-fill, minmax(max(calc((100% - ${GAP}px) / 2 - 1px), min(100%, calc((${2 * MIN + GAP}px - 100%) * 999))), 1fr))`;
/** Το γέμισμα της επιφάνειας: 0 όταν η εικόνα πιάνει όλο το πλάτος, αλλιώς σταθερό. */
const stagePad = (max: number) => `clamp(0px, calc((100% - ${max + 2 * T.sp.xl}px) * 999), ${T.sp.xl}px)`;

function Shot({ shot, alt }: { shot: GuideShot; alt: string }) {
  return (
    <div style={{
      display: 'grid', placeItems: 'center', padding: stagePad(shot.max), minWidth: 0,
      borderRadius: T.radius.inner, background: 'var(--surface-sunken)',
    }}>
      <div style={{
        position: 'relative', width: '100%', maxWidth: shot.max,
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
            borderRadius: T.radius.chip, boxShadow: '0 0 0 2px var(--brand-ink), 0 0 0 4px var(--on-media)', pointerEvents: 'none',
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
      {/* Το βελάκι στην ίδια ευθεία με τους αριθμούς των βημάτων: το οριζόντιο
          γέμισμα του κουμπιού βγαίνει προς τα αριστερά (ίδιο με το .sp-cta). */}
      <div style={{ ['--btn-pad' as string]: `9px ${T.sp.md}px`, marginInlineStart: -T.sp.md, justifySelf: 'start' }}>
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
