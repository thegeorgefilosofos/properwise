'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΓΡΑΦΗΜΑ ΣΤΗΛΩΝ ΤΗΣ ΕΦΑΡΜΟΓΗΣ, ΓΡΑΜΜΕΝΟ ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Τρία γραφήματα δώδεκα μηνών (πρόβλεψη, επισκέπτες, ιστορικό δαπανών) είχαν
// τρεις γραφές με τρεις κλίμακες, τρεις εστιάσεις και τρία χρώματα. Ο
// ιδιοκτήτης απέρριψε την πρόβλεψη (14/12/2026): ράβδοι που κρέμονταν κάτω από
// το μηδέν, μια τεθλασμένη γραμμή καθαρού πάνω στις ράβδους και λέξεις που δεν
// λέει κανείς. Εδώ ζει ένα σχήμα για όλα:
//
//   · ΜΙΑ ΒΑΣΗ, ΟΛΑ ΠΡΟΣ ΤΑ ΠΑΝΩ. Καμία ράβδος κάτω από το μηδέν. Δύο σειρές
//     (έσοδα, έξοδα) στέκονται δίπλα δίπλα, όχι η μία πάνω στην άλλη·
//     καμία δεύτερη σειρά δεν ζωγραφίζεται πάνω στις ράβδους.
//   · ΜΙΑ ΚΛΙΜΑΚΑ. Οι αχνοί οδηγοί και οι αριθμοί του άξονα βγαίνουν από τα
//     ίδια στρογγυλά σκαλιά (`niceTicks`) με το ύψος των ράβδων.
//   · ΠΑΤΙΕΤΑΙ. Με `onSelect` κάθε στήλη είναι κουμπί: πάτημα ή κλικ, Tab και
//     βέλη, Home/End. Χωρίς `onSelect` η στήλη εστιάζεται και λέει την τιμή της.
//   · ΕΝΑ ΟΝΟΜΑ ΓΙΑ ΤΟΝ ΑΝΑΓΝΩΣΤΗ ΟΘΟΝΗΣ ανά στήλη, με όλα τα ποσά της.
// ═══════════════════════════════════════════════════════════════════════════
import { useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { T } from '@/components/tokens';
import { niceTicks } from '../LoanShared';
import { labelledMonths } from '@/lib/home/forecast12';
import { CHART_CSS, toneVar, type ChartTone } from './marks';

export interface ColumnSeries { name: string; tone: ChartTone }
export interface ChartColumn {
  key: string;
  /** Η ετικέτα κάτω από τη στήλη, π.χ. «Μαρ.». */
  short: string;
  /** Το έτος της στήλης. Γράφεται κάτω από την πρώτη ΟΡΑΤΗ ετικέτα κάθε έτους. */
  year?: string;
  /** Το πλήρες όνομα για τον αναγνώστη οθόνης, π.χ. «Μάρτιος 2027». */
  name: string;
  /** Μία τιμή ανά σειρά, με τη σειρά του `series`. Ποτέ αρνητική. */
  values: readonly number[];
  /** Αλλάζει τον τόνο της στήλης (π.χ. ο τρέχων μήνας σε μελάνι). */
  tones?: readonly ChartTone[];
}

const LABEL_H = 16;
/** Συσκευή με πραγματική αιώρηση. Στο τηλέφωνο ο περιηγητής στέλνει «ποντίκι»
 *  και μετά από πάτημα ή κύλιση· εκεί το πέρασμα δεν ανάβει στήλη. */
const canHover = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export function ColumnChart({
  series, columns, format, tick, label, height = 160, narrowHeight,
  selected = null, onSelect, onActive, marker, note, valueAt, reference, legend, chart = 'columns', tapAlt,
}: {
  series: readonly ColumnSeries[];
  columns: readonly ChartColumn[];
  /** Ποσό σε κείμενο, για τον αναγνώστη οθόνης και τις ετικέτες τιμής. */
  format: (n: number) => string;
  /** Ποσό του άξονα (στρογγυλό). */
  tick: (n: number) => string;
  /** Το όνομα του γραφήματος. */
  label: string;
  height?: number;
  /** Ύψος σχεδίασης στα ≤620. */
  narrowHeight?: number;
  selected?: number | null;
  onSelect?: (i: number) => void;
  /** Η στήλη κάτω από τον δείκτη ή την εστίαση, για γραμμή ανάγνωσης. */
  onActive?: (i: number | null) => void;
  /** Μια στήλη με όνομα για τον αναγνώστη οθόνης (π.χ. ο κρίσιμος μήνας). Χωρίς
   *  σημάδι στην οθόνη: μια τελεία χωρίς λεζάντα δεν εξηγεί τίποτα. */
  marker?: { index: number; label: string };
  /** Ποσά που γράφονται πάνω από τη στήλη τους (λίγα, ποτέ όλα). */
  valueAt?: readonly { index: number; text: string; strong?: boolean }[];
  /** Γραμμή αναφοράς (μέσος όρος): διακεκομμένη, στο ύψος της τιμής. */
  reference?: number;
  /** Μικρή σημείωση κάτω από την ετικέτα μιας στήλης, π.χ. «από σήμερα». */
  note?: { index: number; text: string };
  /** Υπόμνημα: προεπιλογή όταν υπάρχουν δύο σειρές ή περισσότερες. */
  legend?: boolean;
  /** Το όνομα του γραφήματος για τις λήψεις και τα τεστ (`data-chart`). */
  chart?: string;
  /** Το id των κουμπιών 44 × 44 που κάνουν την ίδια επιλογή μήνα (WCAG 2.5.8,
   *  «ισοδύναμο»). Στα 320 μια στήλη είναι ~21 εικονοστοιχεία. */
  tapAlt?: string;
}) {
  const [act, setAct] = useState<number | null>(null);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const n = columns.length;
  const top = Math.max(0, reference ?? 0, ...columns.flatMap(c => c.values));
  const scale = niceTicks(top > 0 ? top : 1);
  const hi = scale.hi || 1;
  const share = (v: number) => Math.max(0, Math.min(1, v / hi));
  const grid = scale.ticks.filter(v => v > 0);
  const showLegend = legend ?? series.length > 1;
  const selectable = !!onSelect;
  const hasYear = columns.some(c => c.year);
  // ΟΙ ΕΤΙΚΕΤΕΣ ΠΟΥ ΣΩΠΑΙΝΟΥΝ ΟΤΑΝ ΣΤΕΝΕΨΕΙ: κάθε δεύτερη, σε ίσα διαστήματα,
  // με άγκυρα τη στήλη που επιλέχθηκε ή που δείχνει ο χρήστης· η δική της
  // ετικέτα δεν κρύβεται ποτέ (`labelledMonths`). Κρίνεται από το πλάτος του
  // ΓΡΑΦΗΜΑΤΟΣ (container query), όχι της οθόνης.
  // Η ΑΓΚΥΡΑ ΕΙΝΑΙ Η ΕΠΙΛΟΓΗ, ΟΧΙ ΤΟ ΠΕΡΑΣΜΑ: ένας δείκτης που περνά δεν κρύβει
  // ποτέ την ετικέτα του μήνα που πατήθηκε. Χωρίς επιλογή, η στήλη που διαβάζεται.
  const shown = labelledMonths(n, selected ?? act, note?.index);
  // ΤΟ ΕΤΟΣ ΚΑΘΕΤΑΙ ΣΤΗΝ ΠΡΩΤΗ ΕΤΙΚΕΤΑ ΠΟΥ ΦΑΙΝΕΤΑΙ (αξιολόγηση 14/12/2026). Με
  // όλες τις ετικέτες (φαρδύ γράφημα) αυτή είναι η πρώτη στήλη και ο Ιανουάριος·
  // στο στενό, η πρώτη ΟΡΑΤΗ του κάθε έτους («Δεκ. 2026», «Φεβ. 2027»). Αλλιώς
  // ένα «2027» έμενε να αιωρείται κάτω από μήνα χωρίς όνομα.
  const yearWide = new Set(columns.map((c, i) => (c.year && (i === 0 || columns[i - 1].year !== c.year) ? i : -1)).filter(i => i >= 0));
  const yearNarrow = new Set<number>();
  { let last: string | undefined; columns.forEach((c, i) => { if (shown.has(i) && c.year && c.year !== last) { yearNarrow.add(i); last = c.year; } }); }

  // Δύο διπλανές ετικέτες τιμής σε κοντινό ύψος θα πατούσαν η μία την άλλη:
  // η ψηλότερη ανεβαίνει όσο χρειάζεται.
  const labels = (valueAt ?? []).filter(v => v.index >= 0 && v.index < n);
  const peakOf = (i: number) => Math.max(0, ...columns[i].values);
  const lift = new Map<number, number>();
  const sorted = [...labels].sort((a, b) => a.index - b.index);
  for (let k = 1; k < sorted.length; k++) {
    const a = sorted[k - 1].index, b = sorted[k].index;
    if (b - a !== 1) continue;
    const [up, low] = peakOf(a) >= peakOf(b) ? [a, b] : [b, a];
    const gap = (share(peakOf(up)) - share(peakOf(low))) * height;
    if (gap < LABEL_H) lift.set(up, LABEL_H - gap);
  }
  const headRoom = labels.length ? LABEL_H + 4 + Math.max(0, ...lift.values()) : 0;

  const say = (c: ChartColumn) =>
    `${c.name}: ${series.map((s, k) => `${series.length > 1 ? `${s.name} ` : ''}${format(c.values[k] ?? 0)}`).join(', ')}${marker?.label && columns[marker.index] === c ? `. ${marker.label}` : ''}${note && columns[note.index] === c ? `, ${note.text}` : ''}`;

  const activate = (i: number | null) => { setAct(i); onActive?.(i); };
  const onKey = (e: KeyboardEvent<HTMLElement>, i: number) => {
    const next = e.key === 'ArrowRight' ? Math.min(n - 1, i + 1)
      : e.key === 'ArrowLeft' ? Math.max(0, i - 1)
      : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (next == null) return;
    e.preventDefault();
    if (selectable) onSelect!(next);
    activate(next);
    refs.current[next]?.focus();
  };
  // Με επιλογή, ΜΙΑ στήλη είναι στη σειρά του Tab (η επιλεγμένη) και τα βέλη
  // κινούνται μέσα στην ομάδα· χωρίς, κάθε στήλη εστιάζεται μόνη της.
  const tabStop = selectable ? (selected ?? 0) : null;

  const vars = {
    ['--ch-h' as string]: `${height}px`,
    ['--ch-hn' as string]: `${narrowHeight ?? height}px`,
    ['--ch-head' as string]: `${headRoom}px`,
    ['--ch-n' as string]: n,
    // Το πλάτος του άξονα από τη μακρύτερη ετικέτα του: οι ετικέτες κάθονται
    // απόλυτα και δεν δίνουν πλάτος στη στήλη τους.
    ['--ch-gut' as string]: Math.max(...[0, ...grid].map(v => tick(v).length)),
  } as CSSProperties;

  return (
    <div className="chc" data-chart={chart} data-tap-alt={tapAlt} style={vars} data-has-sel={selected != null ? '' : undefined}>
      {showLegend && (
        <ul className="ch-legend chc-legend" aria-hidden="true">
          {series.map(s => <li key={s.name}><span className="ch-sw" style={toneVar(s.tone)} />{s.name}</li>)}
        </ul>
      )}
      <div className="chc-frame">
        <div className="chc-axis" aria-hidden="true">
          {grid.map(v => <span key={v} className="chc-tick" style={{ ['--ch-at' as string]: share(v) }}>{tick(v)}</span>)}
          <span className="chc-tick" style={{ ['--ch-at' as string]: 0 }}>{tick(0)}</span>
        </div>
        <div className="chc-plot" role={selectable ? 'group' : undefined} aria-label={selectable ? label : undefined}
          onPointerLeave={e => { if (e.pointerType === 'mouse') activate(null); }}>
          {grid.map(v => <span key={v} className="chc-grid" aria-hidden="true" style={{ ['--ch-at' as string]: share(v) }} />)}
          <span className="chc-grid chc-base" aria-hidden="true" style={{ ['--ch-at' as string]: 0 }} />
          {reference != null && reference > 0 && (
            <span className="chc-ref" aria-hidden="true" style={{ ['--ch-at' as string]: share(reference) }} />
          )}
          {columns.map((c, i) => {
            const isSel = selected === i;
            const lab = labels.find(l => l.index === i);
            const body = (
              <>
                <span className="chc-bars" aria-hidden="true" data-pair={series.length > 1 ? '' : undefined}>
                  {series.map((s, k) => {
                    const v = c.values[k] ?? 0;
                    const tone = c.tones?.[k] ?? s.tone;
                    return v > 0
                      ? <span key={s.name} className="ch-bar" style={{ ...toneVar(tone), height: `${share(v) * 100}%`, ['--ch-i' as string]: i }} />
                      : <span key={s.name} className="chc-none" />;
                  })}
                  {lab && (
                    <span className="chc-val" data-strong={lab.strong ? '' : undefined}
                      data-edge={i === 0 ? 'start' : i === n - 1 ? 'end' : undefined}
                      style={{ ['--ch-at' as string]: share(peakOf(i)), ['--ch-lift' as string]: `${lift.get(i) ?? 0}px` }}>{lab.text}</span>
                  )}
                </span>
                <span className="chc-lab" aria-hidden="true" data-quiet={shown.has(i) ? undefined : ''}>
                  <span className="chc-lab-m">{c.short}</span>
                  {hasYear && (
                    <span className="chc-lab-y" data-wide={yearWide.has(i) ? '' : undefined} data-narrow={yearNarrow.has(i) ? '' : undefined}>
                      {yearWide.has(i) || yearNarrow.has(i) ? c.year : '\u00a0'}
                    </span>
                  )}
                  {/* Αν η ετικέτα του μήνα σωπαίνει (ο επιλεγμένος είναι γείτονάς
                      του), η σημείωση λέει μόνη της το όνομα: «Νοε. από σήμερα». */}
                  {note?.index === i && <span className="chc-note"><span className="chc-note-m">{c.short} </span>{note.text}</span>}
                </span>
              </>
            );
            const common = {
              key: c.key,
              className: 'chc-col',
              'data-sel': isSel ? '' : undefined,
              'data-act': act === i && !isSel ? '' : undefined,
              // ΜΟΝΟ ΠΟΝΤΙΚΙ ΚΑΙ ΠΛΗΚΤΡΟΛΟΓΙΟ ΑΝΑΒΟΥΝ ΣΤΗΛΗ (αξιολόγηση 14/12/2026).
              // Στην αφή το «πέρασμα» έμενε κολλημένο μετά το πάτημα και στα 390
              // φαίνονταν δύο μήνες αναμμένοι μαζί. Στο πατήσιμο γράφημα η εστίαση
              // από πάτημα δεν ανάβει τίποτα (μόνο το :focus-visible)· στο απλό, το
              // πάτημα είναι ο μόνος τρόπος να διαβαστεί μια στήλη στο κινητό.
              onPointerEnter: (e: PointerEvent<HTMLElement>) => { if (e.pointerType === 'mouse' && canHover()) activate(i); },
              onPointerLeave: (e: PointerEvent<HTMLElement>) => { if (e.pointerType === 'mouse') activate(null); },
              onFocus: (e: FocusEvent<HTMLElement>) => { if (!selectable || e.currentTarget.matches(':focus-visible')) activate(i); },
              onBlur: () => activate(null),
              onKeyDown: (e: KeyboardEvent<HTMLElement>) => onKey(e, i),
            };
            return selectable ? (
              <button type="button" {...common} ref={el => { refs.current[i] = el; }}
                aria-pressed={isSel} aria-label={say(c)} tabIndex={tabStop === i ? 0 : -1}
                onClick={() => onSelect!(i)}>{body}</button>
            ) : (
              <div {...common} ref={el => { refs.current[i] = el; }} role="img" aria-label={say(c)} tabIndex={0}>{body}</div>
            );
          })}
        </div>
      </div>
      <style>{CHART_CSS}</style>
      <style>{COLUMN_CSS}</style>
    </div>
  );
}

const COLUMN_CSS = `
  .chc { display: grid; gap: 12px; min-width: 0; container-type: inline-size; }
  .chc-legend { justify-content: flex-start; }
  .chc-frame { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 8px; }
  .chc-axis { position: relative; height: var(--ch-h); margin-top: var(--ch-head); width: calc(var(--ch-gut, 4) * 0.62em); font-size: var(--fs-xs); }
  .chc-tick {
    position: absolute; right: 0; bottom: calc(var(--ch-at, 0) * 100%); transform: translateY(50%);
    font-family: ${T.font.num}; font-size: var(--fs-xs); line-height: 1; color: var(--text-tertiary);
    font-variant-numeric: tabular-nums; white-space: nowrap;
  }
  .chc-plot {
    position: relative; display: grid; grid-template-columns: repeat(var(--ch-n), minmax(0, 1fr));
    column-gap: 4px;
  }
  .chc-grid, .chc-ref {
    position: absolute; left: 0; right: 0; height: 0; pointer-events: none;
    top: calc(var(--ch-head) + (1 - var(--ch-at, 0)) * var(--ch-h));
  }
  .chc-grid { border-top: 1px solid var(--chart-grid); }
  .chc-grid.chc-base { border-top-color: var(--chart-axis); z-index: 1; }
  .chc-ref { border-top: 1.5px dashed var(--text-secondary); z-index: 1; }
  .chc-col {
    all: unset; box-sizing: border-box; position: relative; display: flex; flex-direction: column; align-items: stretch;
    min-width: 0; cursor: default; border-radius: ${T.radius.chip}px; padding-top: var(--ch-head);
    transition: background .2s ${T.ease.standard};
    -webkit-tap-highlight-color: transparent;
  }
  button.chc-col { cursor: pointer; }
  /* ═══ Η ΣΤΗΛΗ ΚΡΑΤΑ ΤΟ ΠΛΑΤΟΣ ΤΗΣ ΘΕΣΗΣ ΤΗΣ (σφάλμα παραγωγής, 14/12/2026) ═══
     Το δάπεδο αφής του globals.css («min-width: 44px» σε κάθε κουμπί του
     .app-content) νικούσε το «min-width: 0» της στήλης: στα 390 δώδεκα μήνες
     των ~24 έγιναν δώδεκα των 44 και ο τελευταίος βγήκε ~20 εικονοστοιχεία
     έξω από την κάρτα. Η στήλη δεν είναι κουμπί λεκτικού· είναι μία θέση από
     δώδεκα σε κοινό πλέγμα. Παίρνει το πλάτος της θέσης της, με ύψος όσο η
     περιοχή σχεδίασης (πάνω από 44)· η περιοχή πατήματος (::after)
     καλύπτει και το κενό ως τη διπλανή: κάθε σημείο του γραφήματος ανήκει σε
     έναν μήνα, χωρίς επικάλυψη. Τον στόχο 44 × 44 τον δίνουν τα δύο κουμπιά
     του μήνα κάτω από το γράφημα, που κάνουν την ίδια δουλειά (WCAG 2.5.8,
     «ισοδύναμο»). */
  .chc .chc-plot > button.chc-col:not(.po-box):not(.po-tap-inline) { min-width: 0; }
  button.chc-col::after { content: ''; position: absolute; top: 0; bottom: 0; left: -2px; right: -2px; }
  .chc-col:focus-visible { outline: 2px solid var(--text-primary); outline-offset: 2px; }
  .chc-col[data-sel] { background: color-mix(in srgb, var(--text-primary) 6%, transparent); }
  @media (hover: hover) { button.chc-col:hover:not([data-sel]) { background: color-mix(in srgb, var(--text-primary) 4%, transparent); } }
  .chc-bars {
    position: relative; height: var(--ch-h); display: flex; align-items: flex-end; justify-content: center; gap: 2px;
  }
  /* Η ΡΑΒΔΟΣ ΜΕΓΑΛΩΝΕΙ ΜΕ ΤΗ ΘΕΣΗ ΤΗΣ (αξιολόγηση 14/12/2026): στα 1024–1440
     οι δώδεκα δυάδες των 12 εικονοστοιχείων χάνονταν σε μια στήλη των 80. */
  .chc-bars > .ch-bar, .chc-bars > .chc-none { width: clamp(12px, 45%, 40px); }
  .chc-bars[data-pair] > .ch-bar, .chc-bars[data-pair] > .chc-none { width: clamp(8px, 26%, 28px); }
  .chc-none { display: block; height: 0; }
  .chc[data-has-sel] .chc-col:not([data-sel]):not([data-act]) .ch-bar { opacity: .6; }
  .chc-val {
    position: absolute; left: 50%; transform: translateX(-50%);
    bottom: calc(var(--ch-at, 0) * 100% + 4px + var(--ch-lift, 0px));
    font-family: ${T.font.num}; font-size: var(--fs-xs); line-height: 14px; font-weight: 600;
    font-variant-numeric: tabular-nums; color: var(--text-secondary); white-space: nowrap; pointer-events: none;
  }
  .chc-val[data-strong] { color: var(--text-primary); font-weight: 700; }
  .chc-val[data-edge='start'] { left: 0; transform: none; }
  .chc-val[data-edge='end'] { left: auto; right: 0; transform: none; }
  .chc-lab {
    display: flex; flex-direction: column; align-items: center; min-width: 0; padding: 6px 0 4px;
    font-family: ${T.font.sans}; font-size: var(--fs-xs); line-height: 1.3; color: var(--text-tertiary);
  }
  .chc-col[data-sel] .chc-lab, .chc-col[data-act] .chc-lab { color: var(--text-primary); font-weight: 700; }
  .chc-lab-y { font-weight: 400; color: var(--text-tertiary); visibility: hidden; }
  .chc-lab-y[data-wide] { visibility: visible; }
  /* Η σημείωση κεντράρεται κάτω από τη στήλη της· όταν είναι φαρδύτερη, απλώνει
     εξίσου και στις δύο πλευρές, σε γραμμή που καμία άλλη στήλη δεν γράφει. */
  .chc-note {
    align-self: center; text-align: center; white-space: nowrap; font-size: var(--fs-xs); font-weight: 400;
    color: var(--text-tertiary); line-height: 1.3;
  }
  .chc-note-m { display: none; }
  @media (max-width: 620px) { .chc { --ch-h: var(--ch-hn); } }
  @container (max-width: 560px) {
    .chc-plot { column-gap: 2px; }
    button.chc-col::after { left: -1px; right: -1px; }
    /* Η τελευταία ετικέτα στοιχίζεται στη δεξιά άκρη της στήλης της: στα 320
       το «Οκτ.» είναι φαρδύτερο από τη στήλη και κεντραρισμένο έβγαινε από την κάρτα. */
    .chc-plot > .chc-col:last-of-type .chc-lab { align-items: flex-end; }
    .chc-frame { column-gap: 6px; }
    /* Η σιωπηλή στήλη κρύβει ΟΛΗ την ετικέτα της· το έτος πάει στην πρώτη ορατή. */
    .chc-lab[data-quiet] .chc-lab-m { visibility: hidden; }
    .chc-lab-y[data-wide] { visibility: hidden; }
    .chc-lab-y[data-narrow] { visibility: visible; }
    .chc-lab[data-quiet] .chc-note-m { display: inline; }
  }
  @media (prefers-reduced-motion: reduce) { .chc-col { transition: none; } }
`;
