'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΡΧΙΚΗ ΤΟΥ ΙΔΙΟΚΤΗΤΗ: ΤΑ ΤΕΣΣΕΡΑ ΠΟΥ ΜΕΤΡΑΝΕ, ΜΕΤΑ ΕΝΑ ΒΗΜΑ
// ─────────────────────────────────────────────────────────────────────────
// Στον απλό χώρο (lib/nav/workspace.ts) η Επισκόπηση ανοίγει με ό,τι ρωτά ο
// ιδιοκτήτης ενός σπιτιού: ΕΝΦΙΑ, φόρος ενοικίων, ενοίκια που μπήκαν και ο
// φάκελος για τον λογιστή με το κουμπί της αποστολής. Από κάτω το ΕΝΑ επόμενο
// βήμα. Ολη η υπόλοιπη εικόνα (καθαρό, ταμείο, πρόβλεψη 12 μηνών, myDATA) μένει
// ένα πάτημα πιο κάτω, στο «Όλη η εικόνα του ακινήτου» της Επισκόπησης.
//
// ΤΙ ΔΕΝ ΚΑΝΕΙ. Δεν υπολογίζει τίποτα: τα κείμενα και τα ποσά έρχονται έτοιμα
// από το lib/home/ownerFour.ts, με τις ίδιες μηχανές που τροφοδοτούν την
// υπόλοιπη οθόνη. Ενα μόνο μπλε κουμπί, η αποστολή στον λογιστή.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, type ReactNode } from 'react';
import DotRow from '@/components/DotRow';
import { dotParts } from '@/lib/ui/metaLine';
import { Btn } from '@/components/Theme';
import { useRememberedFlag } from '@/components/useRememberedFlag';
import type { FourText } from '@/lib/home/ownerFour';

export type FourCellKey = 'enfia' | 'tax' | 'rent';

/**
 * Η ΣΗΜΕΙΩΣΗ ΣΠΑΕΙ ΜΟΝΟ ΑΝΑΜΕΣΑ ΣΤΑ ΚΟΜΜΑΤΙΑ ΤΗΣ, ΧΩΡΙΣ «·» ΣΤΗΝ ΑΚΡΗ. «Εκτίμηση ·
 * 9η δόση 30/11/2026 · 10,79€» στα 390 έριχνε πρώτα το «· 10,79€» μόνο του στη
 * δεύτερη σειρά· μετά, με την τελεία κολλημένη στο προηγούμενο κομμάτι, η πρώτη
 * σειρά έκλεινε με σύμβολο («Περσινό ποσό ·»). Η `DotRow` κρατά κάθε κομμάτι
 * ενωμένο και κρύβει την τελεία της αλλαγής σειράς (25/12/2026).
 */
function noteParts(note: string): ReactNode {
  const parts = dotParts(note);
  if (parts.length < 2) return note;
  return <DotRow>{parts}</DotRow>;
}

const Chev = () => (
  <svg aria-hidden="true" className="oh-chev" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);

export default function OwnerHome({ title, text, rents, share, onOpen, meter, sendLabel, onSend, next, extra, actions, nextTitle, meterLabel, rentAction }: {
  /**
   * Η δόση του μήνα με το «Πληρώθηκε» της (RentTap), μέσα στο κελί των ενοικίων:
   * εκεί κοιτάζει όποιος θέλει να γράψει ότι μπήκε το ενοίκιο. Με αυτήν το κελί
   * δεν είναι κουμπί (κουμπί μέσα σε κουμπί δεν πατιέται σωστά).
   */
  rentAction?: ReactNode;
  /** «Η χρονιά σου, 2026». */
  title: string;
  text: FourText;
  /**
   * Έχει ή είχε φέτος ενοίκια (`rentCells`). Αλλιώς φόρος ενοικίων και ενοίκια δεν φαίνονται:
   * όποιος μένει στο σπίτι του έβλεπε δύο «0,00€» που δεν τον αφορούν (01/01/2027, ιδιοκτήτης).
   */
  rents: boolean;
  /** Πόσο από το αναμενόμενο ενοίκιο μπήκε (0–1), για τη λεπτή μπάρα. `null` χωρίς μίσθωμα. */
  share: number | null;
  /** Πού οδηγεί κάθε κελί· `null` όταν δεν υπάρχει πού. */
  onOpen: (key: FourCellKey) => (() => void) | null;
  /** Ο μετρητής του φακέλου (HomeYearReady): τι λείπει ως τον λογιστή. */
  meter: ReactNode;
  sendLabel: string;
  onSend: () => void;
  /** Το ένα επόμενο βήμα (TodayPanel με μία γραμμή). */
  next: ReactNode;
  nextTitle: string;
  meterLabel: string;
  /** Ό,τι συνοδεύει το βήμα: η πρόσκληση του ενοικιαστή. */
  extra?: ReactNode;
  /** Οι ενέργειες της κεφαλίδας (σάρωση, «⋯»). */
  actions?: ReactNode;
}) {
  const cells: { key: FourCellKey; c: FourText[FourCellKey] }[] = [
    // ΠΡΩΤΑ ΤΑ ΧΡΗΜΑΤΑ ΠΟΥ ΜΠΑΙΝΟΥΝ ΚΑΘΕ ΜΗΝΑ, μετά όσα φεύγουν μία φορά τον χρόνο.
    ...(rents ? [{ key: 'rent' as const, c: text.rent }] : []),
    { key: 'enfia', c: text.enfia },
    ...(rents ? [{ key: 'tax' as const, c: text.tax }] : []),
  ];
  return (
    <>
      <section className="oh po-grid po-grid-band" aria-labelledby="oh-h">
        <div className="oh-head">
          <h2 id="oh-h" className="oh-h">{title}</h2>
          {actions && <div className="oh-actions">{actions}</div>}
        </div>
        <ul className="oh-cells" data-one={cells.length === 1 ? 'true' : undefined}>
          {cells.map(({ key, c }) => {
            const action = key === 'rent' ? rentAction : null;
            const go = action ? null : onOpen(key);
            const body = (
              <>
                <span className="oh-t">{c.title}</span>
                <span className="oh-v">{c.value}</span>
                <span className="oh-n">{noteParts(c.note)}</span>
                {key === 'rent' && share != null && (
                  // Μία κλίμακα: από το μηδέν ως το ενοίκιο της χρονιάς. Ο αριθμός
                  // λέγεται ήδη στο κελί· η μπάρα είναι μόνο η εικόνα του.
                  <span className="oh-bar" aria-hidden="true"><span className="oh-bar-fill" style={{ width: `${Math.round(share * 1000) / 10}%` }} /></span>
                )}
                {action && <span className="oh-act">{action}</span>}
                {go && <Chev />}
              </>
            );
            return (
              <li key={key} className="oh-cell" data-cell={key}>
                {go ? <button type="button" className="oh-hit" onClick={go}>{body}</button> : <div className="oh-hit">{body}</div>}
              </li>
            );
          })}
        </ul>
      </section>
      <section className="oh-next" aria-label={nextTitle}>
        {next}
        {extra && <div className="oh-extra">{extra}</div>}
      </section>
      <div className="oh-acct">
        <div className="oh-acct-meter" aria-label={meterLabel} role="group">{meter}</div>
        <Btn variant="primary" className="oh-send" onClick={onSend}>{sendLabel}</Btn>
      </div>
    </>
  );
}

/**
 * «ΟΛΗ Η ΕΙΚΟΝΑ ΤΟΥ ΑΚΙΝΗΤΟΥ»: ό,τι έδειχνε πάντα η Επισκόπηση, ακέραιο, ένα
 * πάτημα κάτω από τα τέσσερα. Εκτός απλού χώρου δεν προσθέτει ούτε ένα στοιχείο
 * στο DOM. Ανοιχτό ή κλειστό το θυμάται η συσκευή, όπως κάθε άλλη πτυσσόμενη
 * ενότητα της εφαρμογής· τίποτα δεν χάνεται αν δεν το θυμηθεί.
 */
export function OverviewMore({ simple, label, hint, children }: { simple: boolean; label: string; hint: string; children: ReactNode }) {
  const [open, setOpen] = useRememberedFlag('pw:overview-more');
  const id = useId();
  if (!simple) return <>{children}</>;
  return (
    <section className="oh-more">
      <button type="button" className="oh-more-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span className="oh-more-txt">
          <span className="oh-more-t">{label}</span>
          <span className="oh-more-n">{hint}</span>
        </span>
        <svg aria-hidden="true" className="oh-more-chev" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <div id={id} hidden={!open} className="oh-more-body">{open && children}</div>
    </section>
  );
}
