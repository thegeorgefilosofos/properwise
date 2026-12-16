'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΜΗΝΕΣ ΤΟΥ ΦΑΚΕΛΟΥ: ΑΡΧΕΙΑ ΣΤΟΝ ΡΥΘΜΟ, ΟΣΑ ΛΕΙΠΟΥΝ ΣΤΟ ΤΕΛΟΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΜΕΤΡΗΘΗΚΕ (04/09/2026, 390×844, είκοσι έγγραφα). Με ΚΑΘΕ μήνα ανοιχτό η
// καρτέλα έβγαινε 11,2 οθόνες και 32 λέξεις ανά οθόνη. Ανοιχτοί μένουν οι ΔΥΟ
// πρώτοι μήνες, το σύνολο εργασίας· οι παλιότεροι διπλώνουν και ο αριθμός
// αρχείων μένει στην κεφαλίδα τους.
//
// ΜΗΝΑΣ ΕΙΝΑΙ ΟΠΟΥ ΥΠΑΡΧΕΙ ΧΑΡΤΙ. Οι λογαριασμοί και ο εξοπλισμός χωρίς χαρτί
// έπιαναν τους ανοιχτούς μήνες: η οθόνη άνοιγε σε δέκα «Λείπει το χαρτί» πριν
// από το πρώτο αρχείο. Τώρα οι μήνες έχουν μόνο αρχεία και οι εγγραφές που
// περιμένουν χαρτί μαζεύονται σε ΜΙΑ κλειστή ομάδα στο τέλος, με τον αριθμό
// τους. Ο ρυθμός της σελίδας είναι τα αρχεία· η εκκρεμότητα είναι μία γραμμή.
//
// ΓΙΑΤΙ `acc-toggle`. Είναι η σύμβαση του Σχεδίου και του Καθολικού (ίδια
// εστίαση, ίδιο aria-expanded) και ο σαρωτής διάταξης ανοίγει ό,τι τη φοράει
// πριν μετρήσει: οι καστάνιες μετρούν ολόκληρο το αρχείο.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState, type ReactNode } from 'react';
import { T, Btn, fd, fe } from '@/components/Theme';
import { useAppEn } from '@/lib/i18n/appEn';

/** Πόσοι μήνες ανοίγουν μόνοι τους. */
export const OPEN_MONTHS = 2;
const MISSING_KEY = 'missing';

/** Μια εγγραφή που περιμένει το χαρτί της (λογαριασμός, εξοπλισμός). */
export interface MissingEntry {
  id: string;
  /** Το όνομα ΧΩΡΙΣ τον μήνα: η ημερομηνία γράφεται ήδη δίπλα. */
  name: string;
  value: number | null;
  date: string | null;
}

interface Props<T> {
  /** Μήνες με αρχεία, πιο πρόσφατος πρώτος (lib/archive/facets.ts groupByMonth). */
  groups: readonly { key: string; label: string; items: T[] }[];
  /** Οι εγγραφές χωρίς χαρτί· κενό όταν η ομάδα δεν φαίνεται (φίλτρα). */
  missing: readonly MissingEntry[];
  renderFiles: (items: T[]) => ReactNode;
  onUpload: (id: string) => void;
  /** Σάρωση σε εξέλιξη: το «Ανέβασμα» περιμένει να τελειώσει. */
  busy?: boolean;
}

export function MonthGroups<T>({ groups, missing, renderFiles, onUpload, busy = false }: Props<T>) {
  const AR = useAppEn('archive');
  // Κάθε κεφαλίδα δείχνει το τμήμα που ανοίγει (aria-controls → id).
  const uid = useId();
  const panel = (key: string) => `${uid}-${key}`;
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const isShut = (key: string, i: number) => shut[key] ?? (key === MISSING_KEY || i >= OPEN_MONTHS);
  const flip = (key: string, closed: boolean) => setShut(prev => ({ ...prev, [key]: !closed }));
  const missLabel = AR ? AR.missingPaper : 'Λείπει το χαρτί';
  const missClosed = isShut(MISSING_KEY, groups.length);
  return (
    // `data-list`: οι μήνες είναι εγγραφές του χρήστη, όχι πλακίδια που όρισε ο
    // σχεδιαστής (δες τον έλεγχο ορφανών στο e2e-layout).
    <div className="card ad-months" data-list style={{ display: 'flex', flexDirection: 'column', rowGap: T.sp.xs }}>
      {groups.map(({ key: m, label, items }, i) => {
        const closed = isShut(m, i);
        const name = AR ? AR.group(m) : label;
        return (
          <section key={m} style={{ minWidth: 0 }}>
            <button type="button" className="acc-toggle acc-month" data-open={!closed} aria-expanded={!closed} aria-controls={panel(m)}
              aria-label={AR ? AR.monthAria(name, items.length) : `${name}, ${items.length} ${items.length === 1 ? 'αρχείο' : 'αρχεία'}`}
              onClick={() => flip(m, closed)}>
              <span className="acc-month-dot"/>
              <span className="acc-month-label">{name}</span>
              {/* Μόνο ο αριθμός· η λέξη μένει στο όνομα της γραμμής για τον αναγνώστη οθόνης. */}
              <span className="acc-month-count">{items.length}</span>
              <Chevron/>
            </button>
            {!closed && <div id={panel(m)} style={{ paddingBottom: T.sp.md }}>{renderFiles(items)}</div>}
          </section>
        );
      })}
      {missing.length > 0 && (
        <section key={MISSING_KEY} className="ad-missing" style={{ minWidth: 0 }}>
          <button type="button" className="acc-toggle acc-month" data-open={!missClosed} aria-expanded={!missClosed} aria-controls={panel(MISSING_KEY)}
            aria-label={AR ? AR.missingAria(missing.length) : `${missLabel}, ${missing.length} ${missing.length === 1 ? 'εγγραφή' : 'εγγραφές'}`}
            onClick={() => flip(MISSING_KEY, missClosed)}>
            <span className="acc-month-dot"/>
            <span className="acc-month-label">{missLabel}</span>
            <span className="acc-month-count">{missing.length}</span>
            <Chevron/>
          </button>
          {!missClosed && (
            <div id={panel(MISSING_KEY)} className="ad-missing-list" data-list>
              {missing.map(e => <MissingRow key={e.id} e={e} busy={busy} onUpload={() => onUpload(e.id)}/>)}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

const Chevron = () => (
  <svg aria-hidden="true" className="acc-month-chevron" width={16} height={16} viewBox="0 0 24 24" fill="none"
    stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
);

/**
 * Κομμάτια πληροφορίας με τελεία ανάμεσα. Κάθε κομμάτι δεν σπάει και η τελεία
 * ταξιδεύει με το κομμάτι που ακολουθεί: στα 320 η γραμμή σπάει μόνο ΠΡΙΝ από
 * τελεία, οπότε ποτέ δεν μένει «·» στο τέλος ούτε αρχίζει γραμμή με κομμάτι λέξης.
 */
export function Segs({ parts }: { parts: readonly (string | null | undefined | false)[] }) {
  const xs = parts.filter((x): x is string => !!x);
  return <>{xs.map((p, k) => <span key={k}>{k > 0 && ' '}<Seg text={p} lead={k > 0 ? '· ' : ''}/></span>)}</>;
}
/** Σύντομο κομμάτι («176 KB», «28/10/2026»): ολόκληρο μαζί. Μακρύ («Αρχικό: …»):
 *  μόνο η τελεία με την πρώτη λέξη· το υπόλοιπο σπάει κανονικά και δεν ξεχειλίζει. */
const SHORT = 18;
function Seg({ text, lead }: { text: string; lead: string }) {
  if (text.length <= SHORT) return <span className="ad-seg">{lead}{text}</span>;
  const [first, ...rest] = text.split(' ');
  return <><span className="ad-seg">{lead}{first}</span>{rest.length > 0 && ` ${rest.join(' ')}`}</>;
}

/**
 * Εγγραφή χωρίς χαρτί: όνομα, ποσό και ημερομηνία σε μία ήσυχη γραμμή με το
 * «Ανέβασμα» δίπλα. Η δεύτερη γραμμή υπάρχει πάντα (ακόμη κι όταν είναι κενή) ώστε όλες οι
 * γραμμές να έχουν τον ίδιο ρυθμό.
 */
export function MissingRow({ e, onUpload, busy = false }: { e: MissingEntry; onUpload: () => void; busy?: boolean }) {
  const AR = useAppEn('archive');
  const parts = [e.value != null && e.value > 0 ? fe(e.value) : null, e.date ? fd(e.date) : null];
  const empty = !parts.some(Boolean);
  const when = e.date ? fd(e.date) : null;
  return (
    <div className="ad-missing-row">
      <div className="ad-missing-text">
        <span className="po-elide ad-missing-name" title={e.name}>{e.name}</span>
        {empty
          ? <span className="ad-missing-meta" aria-hidden="true">{'\u00a0'}</span>
          : <span className="ad-missing-meta"><Segs parts={parts}/></span>}
      </div>
      <Btn variant="ghost" className="ad-missing-btn" onClick={onUpload} disabled={busy}
        label={AR ? AR.uploadPaperFor(e.name, when) : `Ανέβασμα: ${e.name}${when ? `, ${when}` : ''}`}>{AR ? AR.upload : 'Ανέβασμα'}</Btn>
    </div>
  );
}
