// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΛΟΠΟΙΗΜΕΝΕΣ ΑΠΕΙΚΟΝΙΣΕΙΣ ΤΩΝ ΟΘΟΝΩΝ ΤΗΣ ΑΑΔΕ, ΓΙΑ ΤΟΝ ΟΔΗΓΟ ΤΟΥ ΚΛΕΙΔΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Ιδιοκτήτης 14/12/2026: τα στιγμιότυπα ήταν χαμηλής ανάλυσης και θόλωναν.
// Εδώ κάθε οθόνη είναι σχέδιο από στοιχεία της σελίδας: ευκρινές σε κάθε πλάτος,
// με τα δικά μας χρώματα στα δύο θέματα, χωρίς λογότυπα ή χρώματα της ΑΑΔΕ. Δείχνει
// μόνο ό,τι χρειάζεται το βήμα, με τα λεκτικά ακριβώς της ΑΑΔΕ (AADE_MENU).
// Η διάταξη ακολουθεί την ίδια την οθόνη (εγγραφή του ιδιοκτήτη 13/12/2026 και
// «myDATA REST API, Τεκμηρίωση για χρήστες ERP» v2.0.2, σελ. 8–9).
//
// Τα κουμπιά του σχεδίου δεν πατιούνται: όλο το σχέδιο είναι μία εικόνα για τον
// αναγνώστη οθόνης (role="img" με την περιγραφή του βήματος). Τα μικρότερα
// γράμματα είναι στο `TT.caption` (11 px και πάνω), σε κάθε πλάτος από τα 320.
// ═══════════════════════════════════════════════════════════════════════════
import type { CSSProperties, ReactNode } from 'react';
// Από το tokens.ts, όχι από το Theme ('use client'): το σχέδιο αποδίδεται και στον
// διακομιστή (scripts/check-server-imports.mjs).
import { T, TT } from '@/components/tokens';
import { AADE_MENU } from '@/lib/mydata/selfText';
import { ART_USER, ART_KEY } from '@/lib/mydata/guide';

const SMALL = { ...TT.caption, margin: 0, color: 'var(--text-secondary)' } as const;
const STRONG = { ...TT.bodySm, margin: 0, fontWeight: 600, color: 'var(--text-primary)', textAlign: 'center' } as const;
const HAIR = '1px solid var(--border-subtle)';

/** Το δαχτυλίδι στο σημείο που πατιέται, ίδιο σε όλα τα βήματα: γραμμή στο χρώμα του κειμένου, με αέρα γύρω. */
const RING: CSSProperties = { outline: '2px solid var(--text-primary)', outlineOffset: 3 };

/** Κουμπί του σχεδίου: ουδέτερο, με λεπτή γραμμή, χωρίς τα χρώματα της ΑΑΔΕ. */
function Key({ children, ring = false }: { children: ReactNode; ring?: boolean }) {
  return (
    <span style={{
      ...SMALL, fontWeight: 600, color: 'var(--text-primary)', display: 'inline-block', textAlign: 'center', whiteSpace: 'nowrap',
      padding: `${T.sp.xs}px ${T.sp.md}px`, borderRadius: T.radius.chip, border: '1px solid var(--border-strong)', background: 'var(--bg-surface)',
      ...(ring ? RING : null),
    }}>{children}</span>
  );
}

/** Το «παράθυρο» της σελίδας: επιφάνεια με λεπτή γραμμή. */
function Pane({ children }: { children: ReactNode }) {
  return (
    <div style={{
      display: 'grid', gap: T.sp.md, alignContent: 'start', width: '100%', maxWidth: 440, minWidth: 0,
      padding: T.sp.lg, borderRadius: T.radius.inner, border: '1px solid var(--border-default)', background: 'var(--bg-surface)',
    }}>{children}</div>
  );
}

/** 1. Η σελίδα «Εγγραφή στο myDATA REST API», χωρίς χρήστες ακόμη. */
function Register() {
  return (
    <Pane>
      <p style={{ ...STRONG, paddingBottom: T.sp.sm, borderBottom: HAIR }}>{AADE_MENU.register}</p>
      <p style={{ ...STRONG, fontWeight: 400 }}>{AADE_MENU.users}</p>
      <p style={{ ...SMALL, textAlign: 'center' }}>Δεν βρέθηκαν χρήστες</p>
      <div style={{ display: 'grid', justifyItems: 'center', paddingBlock: T.sp.xs }}><Key ring>{AADE_MENU.newUser}</Key></div>
    </Pane>
  );
}

/** 2. Το παράθυρο «Νέα εγγραφή χρήστη»: ένα πεδίο και δύο κουμπιά. */
function NewUser() {
  return (
    <Pane>
      <p style={STRONG}>{AADE_MENU.newUser}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: T.sp.sm }}>
        <span style={{ ...SMALL, fontWeight: 600, color: 'var(--text-primary)' }}>{AADE_MENU.userName}</span>
        <span style={{ ...SMALL, flex: '1 1 120px', minWidth: 0, padding: `${T.sp.xs}px ${T.sp.sm}px`, borderBottom: '1px solid var(--border-strong)' }}>{ART_USER}</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: T.sp.sm, paddingBlock: T.sp.xs }}>
        <Key ring>{AADE_MENU.addUser}</Key>
        <Key>Κλείσιμο</Key>
      </div>
    </Pane>
  );
}

/** 3. Η λίστα «Χρήστες»: το κλειδί μόνο με τελείες, το όνομα ενδεικτικό. */
function Users() {
  const cell: CSSProperties = { ...SMALL, padding: `${T.sp.sm}px ${T.sp.sm}px`, minWidth: 0, overflowWrap: 'anywhere' };
  return (
    <Pane>
      <p style={{ ...STRONG, fontWeight: 400 }}>{AADE_MENU.users}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', borderRadius: T.radius.chip, border: HAIR }}>
        <span style={{ ...cell, overflowWrap: 'normal', fontWeight: 600, color: 'var(--text-primary)', background: 'var(--bg-elevated)', borderBottom: HAIR }}>{AADE_MENU.key}</span>
        <span style={{ ...cell, overflowWrap: 'normal', fontWeight: 600, color: 'var(--text-primary)', background: 'var(--bg-elevated)', borderBottom: HAIR, borderLeft: HAIR }}>{AADE_MENU.userName}</span>
        {/* Η γραμμή του χρήστη, τονισμένη: από εδώ αντιγράφονται τα δύο. */}
        <span style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'subgrid', borderRadius: T.radius.xs, ...RING, outlineOffset: -2 }}>
          <span style={{ ...cell, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', overflowWrap: 'normal' }}>{ART_KEY}</span>
          <span style={{ ...cell, color: 'var(--text-primary)', borderLeft: HAIR }}>{ART_USER}</span>
        </span>
      </div>
    </Pane>
  );
}

const SCENES = { register: Register, newUser: NewUser, users: Users } as const;
export type ArtId = keyof typeof SCENES;

/** Η απεικόνιση ενός βήματος, ως μία εικόνα για τον αναγνώστη οθόνης. */
export default function MydataGuideArt({ id, alt }: { id: ArtId; alt: string }) {
  const Scene = SCENES[id];
  return (
    <div role="img" aria-label={alt} style={{ display: 'grid', justifyItems: 'center', width: '100%', minWidth: 0 }}>
      <div aria-hidden="true" style={{ display: 'contents' }}><Scene /></div>
    </div>
  );
}
