'use client';

// ═══════════════════════════════════════════════════════════════════════════
// «ΔΙΟΡΘΩΣΗ»: Η ΕΙΔΟΠΟΙΗΣΗ ΜΕΣΑ ΣΤΗΝ ΕΦΑΡΜΟΓΗ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Το «σε ειδοποιούμε» της πρότασης ευθύνης (lib/legal/corrections.ts). Κάθεται
// αμέσως κάτω από το καθαρό της χρονιάς, δίπλα στους αριθμούς που διορθώνει,
// και πριν από το «Σήμερα». Μία διόρθωση τη φορά, η νεότερη.
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΗΣ ΦΟΡΤΩΣΗ. Οι γραμμές (`public.my_corrections()`) έρχονται από
// την ίδια φόρτωση με τους αριθμούς (OverviewTab, `load`): η γραμμή υπάρχει
// από την πρώτη απόδοση της Επισκόπησης και δεν σπρώχνει τίποτα μετά.
//
// ΗΣΥΧΗ ΕΙΔΟΠΟΙΗΣΗ, ΟΧΙ ΣΚΟΡΠΙΟ ΚΕΙΜΕΝΟ. Το σχήμα του InfoBanner σε ουδέτερο
// τόνο (λεπτό περίγραμμα, επιφάνεια, ακτίνα inner), χωρίς μπλε και χωρίς
// κόκκινο: ετικέτα «Διόρθωση · ΕΝΦΙΑ» στο ύφος ετικέτας, η πρόταση και από
// κάτω η πηγή αριστερά, το «Εντάξει» δεξιά. Το «Εντάξει» γράφει
// `correction_reads`, ώστε να μη ξαναφανεί σε άλλη συσκευή και να μη φύγει
// email για ό,τι ο χρήστης έχει ήδη δει.
// ═══════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { useAppEn } from '@/lib/i18n/appEn';
import { createClient } from '@/lib/supabase/client';
import { T, LinkBtn } from '@/components/Theme';
import { AREAS, CORRECTION_NOTICE_EL, nextCorrection, sourceOf, type CorrectionRow } from '@/lib/legal/corrections';

/** Τοπικό αντίγραφο του «Εντάξει», αν η εγγραφή στη βάση αργήσει ή αποτύχει. */
const SEEN_KEY = 'pw:corrections-seen';

const readSeen = (): Set<string> => {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch { return new Set(); }
};

export default function CorrectionNotice({ rows }: { rows: readonly CorrectionRow[] }) {
  const O = useAppEn('overview');
  const W = O ? O.corrections : CORRECTION_NOTICE_EL;
  const [seen, setSeen] = useState<Set<string>>(readSeen);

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

  const lang = O ? 'en' : 'el';
  const source = `${W.source}: ${sourceOf(row, lang)}`;

  return (
    <section aria-labelledby={`corr-${row.id}`} className="corr-note"
      style={{ borderRadius: T.radius.inner, fontFamily: T.font.sans }}>
      <p id={`corr-${row.id}`} className="ds-label" data-muted>{W.label(AREAS[row.area][lang])}</p>
      <p className="corr-text" lang={lang}>{lang === 'en' ? row.summary_en : row.summary_el}</p>
      <div className="corr-act">
        {row.source_url
          ? <a className="po-tap-inline corr-src" href={row.source_url} target="_blank" rel="noreferrer">{source}</a>
          : <span className="corr-src">{source}</span>}
        <LinkBtn className="po-tap-inline" onClick={dismiss}>{W.ok}</LinkBtn>
      </div>
    </section>
  );
}
