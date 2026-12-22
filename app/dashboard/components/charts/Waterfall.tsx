'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΟ ΕΝΟΙΚΙΟ ΣΤΟ ΚΑΘΑΡΟ: Ο ΚΑΤΑΡΡΑΚΤΗΣ ΤΗΣ ΚΟΡΥΦΗΣ (αισθητική, κύμα 2)
// ─────────────────────────────────────────────────────────────────────────
// Τα μέρη του καθαρού κάτω από τον μεγάλο αριθμό ήταν λίστα: ετικέτα, ποσό με
// πρόσημο. Τώρα κάθε γραμμή έχει και τη ράβδο της, που κρέμεται από εκεί που
// σταμάτησε η προηγούμενη (lib/home/waterfall.ts): τα έσοδα από το μηδέν, κάθε
// αφαίρεση προς τα αριστερά, το καθαρό ξανά από το μηδέν. Η αναλογία διαβάζεται
// χωρίς διαίρεση.
//
//   · ΤΑ ΠΟΣΑ ΕΙΝΑΙ ΤΟΥ ΚΑΛΟΥΝΤΑ. Κανένας υπολογισμός εδώ· ο ίδιος πίνακας
//     μερών με το `netAfterTax` του OverviewTab.
//   · ΤΟΝΟΙ ΑΠΟ ΤΟ ΣΥΣΤΗΜΑ (charts/marks.ts): έσοδο πράσινο, αφαίρεση
//     ουδέτερη, καθαρό μελάνι. Κανένα μπλε, κανένα κόκκινο. Η διαβάθμιση
//     είναι αυτή του `.ch-hbar`, μέσα στο σημάδι και πουθενά αλλού.
//   · ΔΥΟ ΣΧΗΜΑΤΑ ΑΠΟ ΤΟ ΠΛΑΤΟΣ ΤΟΥ ΓΡΑΦΗΜΑΤΟΣ (container query): στενό,
//     ετικέτα και ποσό σε μία γραμμή και η ράβδος από κάτω· φαρδύ, ετικέτα,
//     ράβδος και ποσό στην ίδια γραμμή, με στήλες κοινές σε όλες (subgrid).
//     Το ποσό δεν σπάει ποτέ και καμία ετικέτα δεν πέφτει πάνω σε άλλη.
//   · ΓΙΑ ΤΟΝ ΑΝΑΓΝΩΣΤΗ ΟΘΟΝΗΣ ΜΙΑ ΠΡΟΤΑΣΗ: «Από το ενοίκιο στο καθαρό:
//     έσοδα …, μείον δαπάνες …, …, καθαρό …». Η οπτική λίστα σωπαίνει, ώστε
//     τα ποσά να μην ακούγονται δύο φορές.
// ═══════════════════════════════════════════════════════════════════════════
import type { CSSProperties } from 'react';
import { T } from '@/components/tokens';
import { useAppEn } from '@/lib/i18n/appEn';
import { waterfall, stack } from '@/lib/home/waterfall';
import { CHART_CSS, toneVar, type ChartTone } from './marks';

export interface WaterfallPart {
  label: string;
  /** Η πλήρης ετικέτα, όταν η ορατή είναι σύντομη. */
  full?: string;
  /** Θετικό ποσό που αφαιρείται. */
  amount: number;
}

const EL = { title: 'Από το ενοίκιο στο καθαρό', minus: 'μείον' };

/** Οι αφαιρέσεις στη μία ράβδο του τηλεφώνου: ο ουδέτερος τόνος, όλο και πιο
 *  ήπιος προς το χαρτί, ώστε γειτονικά κομμάτια να ξεχωρίζουν χωρίς νέο χρώμα. */
const CUT_MIX = [100, 80, 62, 46];
const cutColor = (i: number) => `color-mix(in srgb, var(--chart-out) ${CUT_MIX[i % CUT_MIX.length]}%, var(--bg-surface))`;

export function NetWaterfall({ income, parts, net, format, className, caption }: {
  income: { label: string; amount: number };
  parts: readonly WaterfallPart[];
  net: { label: string; amount: number };
  format: (n: number) => string;
  className?: string;
  /** Μία γραμμή κάτω από το γράφημα, στα δύο σχήματα (π.χ. η πρόταση ευθύνης). */
  caption?: string;
}) {
  const EO = useAppEn('overview');
  const W = EO ? EO.hero.flow : EL;
  const g = waterfall(income.amount, parts.map(p => p.amount), net.amount);
  const signed = (v: number) => (v > 0 ? `\u2212${format(v)}` : format(0));
  const netText = net.amount < 0 ? `\u2212${format(-net.amount)}` : format(net.amount);
  const rows: { key: string; label: string; full?: string; text: string; tone: ChartTone }[] = [
    { key: 'start', label: income.label, text: format(income.amount), tone: 'pos' },
    ...parts.map((p, i) => ({ key: `m${i}`, label: p.label, full: p.full, text: signed(p.amount), tone: 'out' as ChartTone })),
    { key: 'total', label: net.label, text: netText, tone: net.amount < 0 ? 'out' : 'ink' },
  ];
  const st = stack(income.amount, parts.map(p => p.amount), net.amount);
  const lower = (s: string) => (EO ? s.toLowerCase() : s.toLocaleLowerCase('el'));
  const summary = `${W.title}: ${lower(income.label)} ${format(income.amount)}, `
    + parts.map(p => `${W.minus} ${lower(p.full ?? p.label)} ${format(Math.max(0, p.amount))}`).join(', ')
    + `, ${lower(net.label)} ${netText}.`;

  return (
    <figure className={`chw${className ? ` ${className}` : ''}`} data-chart="waterfall" aria-label={W.title}>
      <p className="sr-only">{summary}</p>
      <ul className="chw-rows" aria-hidden="true">
        {rows.map((r, i) => {
          const s = g.steps[i];
          const lastCut = s.kind === 'minus' && i === rows.length - 2;
          return (
            <li key={r.key} className="chw-row" data-k={s.kind} data-last={lastCut ? '' : undefined}
              style={{ ['--chw-end' as string]: s.end } as CSSProperties}>
              <span className="chw-l" title={r.full}>{r.label}</span>
              <span className="chw-a">{r.text}</span>
              <span className="chw-track">
                {g.zero > 0 && <span className="chw-zero" style={{ left: `${g.zero}%` }} />}
                <span className="ch-hbar chw-bar" style={{ ...toneVar(r.tone), left: `${s.left}%`, width: `${s.width}%`, ['--ch-i' as string]: i }} />
              </span>
            </li>
          );
        })}
      </ul>
      {/* ΚΑΤΩ ΑΠΟ ΤΑ 480: ΜΙΑ ΡΑΒΔΟΣ ΚΑΙ ΥΠΟΜΝΗΜΑ (κύμα 2, γύρος 2). Η σκάλα των έξι
          γραμμών ψήλωνε την κορυφή κατά ~190 στα 390 και το «Σήμερα» έπεφτε κάτω
          από την πρώτη οθόνη. Εδώ: τα έσοδα σε μία γραμμή, η ράβδος τους χωρισμένη
          σε αφαιρέσεις και καθαρό, από κάτω ετικέτα και ποσό κάθε κομματιού. */}
      <div className="chw-stack" aria-hidden="true">
        <p className="chw-srow chw-shead"><span className="chw-l">{income.label}</span><span className="chw-a">{format(income.amount)}</span></p>
        <span className="chw-sbar">
          {parts.map((p, i) => st.cuts[i] > 0 && <span key={p.label} className="chw-seg" style={{ width: `${st.cuts[i]}%`, background: cutColor(i) }} />)}
          {st.net > 0 && <span className="chw-seg" style={{ width: `${st.net}%`, background: 'var(--chart-ink)' }} />}
        </span>
        <ul className="chw-legend">
          {parts.map((p, i) => (
            <li key={p.label} className="chw-srow">
              <span className="chw-key"><span className="ch-sw" style={{ ['--ch-c' as string]: cutColor(i) }} /><span className="chw-l" title={p.full}>{p.label}</span></span>
              <span className="chw-a">{signed(p.amount)}</span>
            </li>
          ))}
          <li className="chw-srow" data-k="total">
            <span className="chw-key"><span className="ch-sw" style={toneVar(net.amount < 0 ? 'out' : 'ink')} /><span className="chw-l">{net.label}</span></span>
            <span className="chw-a">{netText}</span>
          </li>
        </ul>
      </div>
      {caption && <figcaption className="chw-cap">{caption}</figcaption>}
      <style>{CHART_CSS}</style>
      <style>{WATERFALL_CSS}</style>
    </figure>
  );
}

// Το κενό από τη ράβδο μιας γραμμής ως τη ράβδο της επόμενης, για τη λεπτή
// γραμμή που τις ενώνει (μόνο στο φαρδύ σχήμα): μισό ύψος γραμμής πάνω και
// κάτω από τη ράβδο + κενό (8) = 18. Πριν από το καθαρό προστίθενται ο
// κανόνας (1) και το περιθώριό του (8).
const WATERFALL_CSS = `
  .chw { margin: 0; min-width: 0; container-type: inline-size; }
  .chw-rows {
    list-style: none; margin: 0; padding: 0; display: grid; gap: 12px;
    font-size: var(--fs-sm); line-height: 20px; font-variant-numeric: tabular-nums;
  }
  .chw-row {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "l a" "t t";
    column-gap: 12px; row-gap: 4px; align-items: baseline; min-width: 0;
  }
  .chw-l { grid-area: l; min-width: 0; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .chw-a { grid-area: a; font-family: ${T.font.num}; white-space: nowrap; text-align: right; color: var(--text-primary); }
  .chw-track { grid-area: t; position: relative; display: block; height: 6px; }
  .chw-zero { position: absolute; top: -2px; bottom: -2px; width: 0; border-left: 1px solid var(--chart-axis); }
  [data-chart] .chw-bar { top: 0; bottom: 0; border-radius: ${T.radius.hair}px; }
  .chw-row[data-k='minus'] .chw-bar { transform-origin: 100% 50%; }
  .chw-row[data-k='total'] { padding-top: 8px; border-top: 1px solid var(--hairline); }
  .chw-row[data-k='total'] .chw-l, .chw-row[data-k='total'] .chw-a { color: var(--text-primary); font-weight: 600; }
  @container (min-width: 380px) {
    .chw-rows { grid-template-columns: max-content minmax(0, 1fr) max-content; gap: 8px; }
    /* 8 + 8 = 16 ως την ετικέτα και το ποσό, χωρίς νέο βήμα στην κλίμακα κενών. */
    .chw-track { height: 10px; margin-inline: 8px; }
    .chw-row {
      grid-column: 1 / -1; grid-template-columns: subgrid; grid-template-areas: "l t a";
      gap: normal; align-items: center;
    }
    /* Η ΓΡΑΜΜΗ ΠΟΥ ΕΝΩΝΕΙ, ΜΟΝΟ ΕΔΩ: από το τέλος μιας ράβδου ως την αρχή της
       επόμενης. Στο στενό σχήμα θα περνούσε μέσα από τη γραμμή ετικέτας και
       ποσού της επόμενης (στα 390 έκοβε το «€» των δαπανών). */
    .chw-row:not([data-k='total']) .chw-track::after {
      content: ''; position: absolute; top: 100%; left: calc(var(--chw-end, 0) * 1%); height: 18px;
      border-left: 1px dashed var(--chart-soft); pointer-events: none;
    }
    .chw-row[data-last] .chw-track::after { height: 27px; }
  }
  .chw-stack { display: none; }
  /* Η ΠΡΟΤΑΣΗ ΕΥΘΥΝΗΣ ΚΑΤΩ ΑΠΟ ΤΟ ΚΑΘΑΡΟ (22/12/2026): σημείωση, όχι ενότητα. Το
     «pretty» κρατά τη μοναχική λέξη μακριά από την τελευταία γραμμή. */
  .chw-cap {
    margin: 12px 0 0; font-size: var(--fs-note); line-height: 1.5; color: var(--text-tertiary);
    text-wrap: pretty; max-width: 72ch;
  }
  @media (max-width: 479px) {
    .chw-rows { display: none; }
    .chw-stack { display: grid; gap: 8px; font-size: var(--fs-sm); line-height: 20px; font-variant-numeric: tabular-nums; }
    .chw-srow { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-width: 0; margin: 0; }
    .chw-sbar { display: flex; gap: 2px; height: 10px; overflow: hidden; border-radius: ${T.radius.hair}px; }
    .chw-seg { display: block; flex: none; min-width: 2px; height: 100%; }
    .chw-legend { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
    .chw-key { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .chw-srow[data-k='total'] .chw-l, .chw-srow[data-k='total'] .chw-a { color: var(--text-primary); font-weight: 600; }
  }
  @media (forced-colors: active) { .chw-row:not([data-k='total']) .chw-track::after { border-color: CanvasText; } }
  @media (forced-colors: active) { .chw-seg { background: CanvasText !important; } }
`;
