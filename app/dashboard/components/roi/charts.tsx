'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΤΡΙΑ ΓΡΑΦΗΜΑΤΑ ΤΗΣ ΑΠΟΔΟΣΗΣ: ΑΝΑΤΟΚΙΣΜΟΣ ΑΝΑ ΕΤΟΣ, ΙΣΤΟΡΙΚΗ ΔΙΑΔΡΟΜΗ,
// ΠΡΟΒΟΛΗ ΑΚΙΝΗΤΟΥ ΑΠΕΝΑΝΤΙ ΣΤΗΝ ΚΟΡΥΦΑΙΑ ΕΝΑΛΛΑΚΤΙΚΗ
// ─────────────────────────────────────────────────────────────────────────
// Χειροποίητα SVG, χωρίς βιβλιοθήκη γραφημάτων. Ζούσαν στο TabRentROI.tsx·
// δεν διαβάζουν τίποτα από την καρτέλα πέρα από τα σημεία που τους δίνει.
// ═══════════════════════════════════════════════════════════════════════════
import { fe } from '@/components/Theme';
import { HISTORY_ANCHORS } from '@/lib/market/greekMarket';
import { feC, roiGrow, toolNote } from './Bits';
import { useAppEn } from '@/lib/i18n/appEn';
import { Line } from '../charts/Line';
import { CHART_CSS, toneVar } from '../charts/marks';

export function CompoundBars({ perYear }: { perYear: { year: number; value: number; contributed: number }[] }) {
  const RO = useAppEn('returns');
  if (perYear.length === 0) return <div aria-hidden="true" style={roiGrow} />;
  const max = Math.max(...perYear.map(p => p.value), 1);
  const last = perYear[perYear.length - 1];
  const dot = (bg: string): React.CSSProperties => ({ width: 10, height: 10, background: bg, flexShrink: 0 });
  return (
    /* Η ΛΕΖΑΝΤΑ ΕΙΝΑΙ ΣΤΗ ΡΟΗ ΚΑΙ ΤΟ ΣΧΗΜΑ ΔΕΝ ΣΥΜΠΙΕΖΕΤΑΙ. Με `flex: 1 1 96px` και
       ύψος 96 το σχήμα κρατούσε σταθερό ύψος, οπότε όταν η λεζάντα τύλιγε σε
       τρεις σειρές στα 390 έβγαινε έξω από αυτό και καθόταν πάνω στη γραμμή
       στοιχείων από κάτω. Τώρα το σχήμα μεγαλώνει όσο το περιεχόμενό του
       (`1 0 auto`) και οι στήλες έχουν δικό τους ελάχιστο ύψος. */
    <figure data-chart="compound" style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column', margin: '16px 0 12px' }}
      aria-label={(RO ? RO.valueByYearFrom(fe(perYear[0].value), fe(last.value)) : `Αξία ανά έτος, από ${fe(perYear[0].value)} ως ${fe(last.value)}`)}>
      {/* ΚΕΡΔΟΣ ΣΕ ΠΡΑΣΙΝΟ, ΚΕΦΑΛΑΙΟ ΣΕ ΟΥΔΕΤΕΡΟ: η ίδια ράβδος με κάθε γράφημα
          (charts/marks.ts), δύο κομμάτια με κενό 2 εικονοστοιχείων ανάμεσα. */}
      <div aria-hidden="true" style={{ flex: '1 0 auto', minHeight: 96, display: 'flex', alignItems: 'flex-end', gap: perYear.length > 12 ? 3 : 5, borderBottom: '1px solid var(--chart-axis)' }}>
        {perYear.map((p, i) => {
          const growth = Math.max(0, p.value - p.contributed);
          return (
            <div key={p.year} className="ch-stack" style={{ flex: 1, height: `${(p.value / max) * 100}%`, ['--ch-i' as string]: i }}>
              {growth > 0 && <div className="ch-seg" style={{ flex: growth, ...toneVar('pos') }} />}
              <div className="ch-seg" style={{ flex: p.contributed, ...toneVar('out') }} />
            </div>
          );
        })}
      </div>
      <style>{CHART_CSS}</style>
      <figcaption style={{ display: 'flex', justifyContent: 'space-between', gap: '4px 12px', flexWrap: 'wrap', marginTop: 8, ...toolNote, fontVariantNumeric: 'tabular-nums' }}>
        <span style={{ display: 'inline-flex', gap: '4px 12px', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={dot('var(--chart-out)')} />{RO ? RO.capitalAndContributions : 'Κεφάλαιο και εισφορές'}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={dot('var(--chart-pos)')} />{RO ? RO.compoundGain : 'Κέρδος ανατοκισμού'}</span>
        </span>
        <span>{RO ? RO.year1To : 'Έτος 1 ως '}{last.year}</span>
      </figcaption>
    </figure>
  );
}

// ── Ιστορικό τιμών: δείκτης της ΤτΕ, ένα σημείο το έτος ───────────────────
// Στο κοινό σύστημα (charts/Line), 21/12/2026. Ηταν καμπύλη Catmull-Rom με
// δικό της πλαίσιο υπόδειξης ζωγραφισμένο μέσα στο SVG και πέντε οδηγούς: η
// λεία καμπύλη εφεύρισκε τιμές ανάμεσα στα έτη που δεν μετρήθηκαν ποτέ. Τώρα
// ευθείες ανάμεσα στα μετρημένα σημεία, η κορυφή και ο πυθμένας με τη λέξη
// τους, η κλίμακα γύρω από τις τιμές (ο δείκτης ζει μακριά από το μηδέν).
export function AreaChart({ points }: { points: { year: number; value: number }[] }) {
  const RO = useAppEn('returns');
  const at = (y: number) => points.findIndex(p => p.year === y);
  const peak = at(HISTORY_ANCHORS.peakYear), trough = at(HISTORY_ANCHORS.troughYear);
  const marks = [
    ...(peak >= 0 ? [{ index: peak, text: RO ? RO.peak(HISTORY_ANCHORS.peakYear) : `Κορυφή ${HISTORY_ANCHORS.peakYear}` }] : []),
    ...(trough >= 0 ? [{ index: trough, text: RO ? RO.low(HISTORY_ANCHORS.troughYear) : `Πυθμένας ${HISTORY_ANCHORS.troughYear}` }] : []),
  ];
  return (
    <Line chart="history" area zero={false}
      label={RO ? RO.historicalPathOfValue : 'Ιστορική διαδρομή αξίας'}
      name={RO ? RO.historicalPath : 'Ιστορικό τιμών'}
      points={points.map(p => ({ key: String(p.year), tick: String(p.year), name: `${RO ? RO.year : 'Έτος '}${p.year}`, value: p.value }))}
      format={fe} tick={feC} marks={marks} />
  );
}
