'use client';

// ═══════════════════════════════════════════════════════════════════════════
// «ΔΙΟΡΘΩΣΑΜΕ»: Η ΕΙΔΟΠΟΙΗΣΗ ΜΕΣΑ ΣΤΗΝ ΕΦΑΡΜΟΓΗ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Το «σε ειδοποιούμε» της πρότασης ευθύνης (lib/legal/corrections.ts), για όποιον
// ανοίγει την εφαρμογή. Ίδιο σχήμα και ίδια θέση με την ενημέρωση των Όρων
// (PolicyNotice.tsx): ήσυχη γραμμή στη ροή, κάτω από τις εκκρεμότητες, που μένει
// ώσπου να πατηθεί το «Εντάξει». Μία διόρθωση τη φορά, η νεότερη.
//
// ΠΟΙΟΣ ΤΗ ΒΛΕΠΕΙ το κρίνει η βάση (`public.my_corrections()`): όσες τον αφορούν
// από τα δικά του στοιχεία, δημοσιευμένες μετά την εγγραφή του, που δεν έχει
// κλείσει. Το «Εντάξει» γράφει `correction_reads`, ώστε να μη ξαναφανεί σε άλλη
// συσκευή και να μη φύγει email για ό,τι ο χρήστης έχει ήδη δει.
//
// ΧΩΡΙΣ «·» ΑΝΑΜΕΣΑ ΣΤΙΣ ΕΝΕΡΓΕΙΕΣ: πηγή και «Εντάξει» είναι δύο στοιχεία σε
// σειρά με κενό, ώστε η αναδίπλωση στα 320 να μην αφήνει τελεία στην άκρη.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { useAppEn } from '@/lib/i18n/appEn';
import { createClient } from '@/lib/supabase/client';
import { T, LinkBtn } from '@/components/Theme';
import { AREAS, CORRECTION_NOTICE_EL, nextCorrection, type CorrectionRow } from '@/lib/legal/corrections';

/** Τοπικό αντίγραφο του «Εντάξει», αν η εγγραφή στη βάση αργήσει ή αποτύχει. */
const SEEN_KEY = 'pw:corrections-seen';

const readSeen = (): Set<string> => {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch { return new Set(); }
};

export default function CorrectionNotice() {
  const O = useAppEn('overview');
  const W = O ? O.corrections : CORRECTION_NOTICE_EL;
  const [rows, setRows] = useState<CorrectionRow[]>([]);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error } = await createClient().rpc('my_corrections');
        // Χωρίς απάντηση δεν κρίνεται τίποτα: η γραμμή μένει κλειστή και
        // ξαναρωτά στην επόμενη φόρτωση. Το email φτάνει ούτως ή άλλως.
        if (error || !alive || !Array.isArray(data)) return;
        setSeen(readSeen());
        setRows(data as CorrectionRow[]);
      } catch { /* σιωπηλά: χωρίς λογαριασμό δεν υπάρχει ειδοποίηση */ }
    })();
    return () => { alive = false; };
  }, []);

  const row = nextCorrection(rows, seen);
  if (!row) return null;

  const dismiss = () => {
    const next = new Set(seen).add(row.id);
    setSeen(next);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify([...next].slice(-50))); } catch { /* ιδιωτικό παράθυρο */ }
    void (async () => {
      // Δεύτερο «Εντάξει» από άλλη καρτέλα: η γραμμή υπάρχει ήδη (23505), όλα καλά.
      const { error } = await createClient().from('correction_reads').insert({ correction_id: row.id });
      if (error && error.code !== '23505') console.warn('[διορθώσεις] το «Εντάξει» δεν γράφτηκε', error.code);
    })();
  };

  const en = !!O;
  const area = AREAS[row.area][en ? 'en' : 'el'];
  const summary = en ? row.summary_en : row.summary_el;
  const type = { fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5 } as const;

  return (
    <section aria-label={W.aria} className="policy-toast corr-note">
      <p style={{ ...type, margin: 0 }}>
        <strong style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{W.title(area)}</strong>{' '}
        <span lang={en ? 'en' : 'el'}>{summary}</span>
      </p>
      <p className="corr-act" style={type}>
        {row.source_url
          ? <a className="po-tap-inline" href={row.source_url} target="_blank" rel="noreferrer" style={{ color: 'var(--text-primary)', textDecorationLine: 'underline', textUnderlineOffset: 3, textDecorationThickness: 1 }}>{W.source}: {row.source}</a>
          : <span>{W.source}: {row.source}</span>}
        <LinkBtn className="po-tap-inline" onClick={dismiss}>{W.ok}</LinkBtn>
      </p>
    </section>
  );
}
