'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΤΡΕΙΣ ΕΝΟΤΗΤΕΣ ΑΓΟΡΑΣ ΤΗΣ ΑΠΟΔΟΣΗΣ: Η ΠΕΡΙΟΧΗ ΣΟΥ, ΙΣΤΟΡΙΚΗ ΔΙΑΔΡΟΜΗ,
// ΣΥΓΚΡΙΣΗ ΜΕ ΕΝΑΛΛΑΚΤΙΚΕΣ ΕΠΕΝΔΥΣΕΙΣ
// ─────────────────────────────────────────────────────────────────────────
// Ζούσαν μέσα στο σώμα του TabRentROI. Δεν κρατούν δική τους κατάσταση: κάθε
// αριθμός και κάθε setter έρχεται από την καρτέλα, ώστε ο ορίζοντας που
// διαλέγεις εδώ να είναι ο ίδιος που διαβάζουν η αναφορά και η επενδυτική
// ανάλυση.
// ═══════════════════════════════════════════════════════════════════════════
import { T, fe, fp, ABSENT_SHORT, Stat, Btn } from '@/components/Theme';
import { NumberInput, fieldLabelStyle, SegmentControl, FIELD_HEIGHT, FIELD_RADIUS } from '../UIComponents';
import { fpRate } from '@/lib/core/format';
import type { ComparisonRow, YieldBreakdown } from '@/lib/market/returns';
import {
  BENCHMARK_SOURCES, benchmarkPeriod, HISTORY_ANCHORS, GREECE_AVG_GROSS_YIELD, ATHENS_AVG_GROSS_YIELD, MARKET_DATA_ASOF,
  type RegionYield, type ShortTermStat,
} from '@/lib/market/greekMarket';
import { hy } from '@/components/Hyphen';
import { useGlossary } from './useGlossary';
import { InfoHint } from '../InfoHint';
import { SANS, feC, Section, BarRow, TermInfo, yearOpts, SOURCE_LINK, type SetState } from './Bits';
import { AreaChart } from './charts';
import { INK } from '../charts/fills';
import { useAppEn } from '@/lib/i18n/appEn';
import { GlueTail } from '@/components/TextGlue';

type CagrRef = { pct: number; fromYear: number; toYear: number; years: number };

// 1) Η περιοχή σου
export function AreaSection({ term, y, stRef, reg, stBasis, verdictLabel, stExact, commStat }: {
  term: 'long' | 'short'; y: YieldBreakdown; stRef: ShortTermStat; reg: RegionYield | undefined;
  stBasis: 'bookings' | 'area' | 'own'; verdictLabel: string; stExact: ShortTermStat | undefined;
  commStat: { postal: string; count: number; median: number; p25: number; p75: number } | null;
}) {
  const RO = useAppEn('returns');
  const G = useGlossary();
  return (
    <Section title={RO ? RO.yourArea : 'Περιοχή'} sub={(RO ? RO.comparedWithMarketData(MARKET_DATA_ASOF) : `Αγορά, ${MARKET_DATA_ASOF}`)}>
      {term === 'short' ? (() => {
        const m = Math.max(y.grossYield, stRef.grossYield, reg?.grossYield || 5) * 1.1;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Όταν η πληρότητα και η τιμή είναι της περιοχής, η μπάρα δεν
                λέγεται «Το ακίνητό σου»: είναι η περιοχή με την αξία του. */}
            <BarRow label={stBasis === 'area' ? (RO ? RO.withTheAreaData : 'Με τα δεδομένα περιοχής') : (RO ? RO.yourProperty : 'Το ακίνητο')} value={y.grossYield} max={m} valueLabel={fp(y.grossYield)} tone="accent" hint={RO ? RO.shortTermGrossYield : 'Μεικτή απόδοση βραχυχρόνιας'} />
            <BarRow label={RO ? RO.typicalShortTerm : 'Τυπική βραχυχρόνια'} value={stRef.grossYield} max={m} valueLabel={fp(stRef.grossYield)} tone="neutral" hint={stRef.note} />
            <BarRow label={RO ? RO.longTermInThe : 'Μακροχρόνια στην ίδια περιοχή'} value={reg?.grossYield || 0} max={m} valueLabel={fp(reg?.grossYield || 0)} tone="muted" hint={reg?.note} />
          </div>
        );
      })() : (() => {
        const m = Math.max(y.grossYield, reg?.grossYield || 5, ATHENS_AVG_GROSS_YIELD) * 1.1;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <BarRow label={RO ? RO.yourProperty : 'Το ακίνητο'} value={y.grossYield} max={m} valueLabel={fp(y.grossYield)} tone="accent" />
            <BarRow label={reg?.label || (RO ? RO.area2 : 'Περιοχή')} value={reg?.grossYield || 0} max={m} valueLabel={fp(reg?.grossYield || 0)} tone="neutral" hint={reg?.note} />
            <BarRow label={RO ? RO.athensAverage : 'Μέσος όρος Αθήνας'} value={ATHENS_AVG_GROSS_YIELD} max={m} valueLabel={fp(ATHENS_AVG_GROSS_YIELD)} tone="muted" />
            <BarRow label={RO ? RO.nationalAverage : 'Εθνικός μέσος όρος'} value={GREECE_AVG_GROSS_YIELD} max={m} valueLabel={fp(GREECE_AVG_GROSS_YIELD)} tone="muted" />
          </div>
        );
      })()}
      <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
        <p style={{ margin: 0, fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: SANS, fontWeight: 600 }}>{verdictLabel}</p>
        {/* ΤΗΣ ΒΡΑΧΥΧΡΟΝΙΑΣ Η ΣΗΜΕΙΩΣΗ ΤΗΣ ΒΡΑΧΥΧΡΟΝΙΑΣ. Κάτω από «Κοντά στην
            τυπική βραχυχρόνια» καθόταν η σημείωση της μακροχρόνιας («Κυψέλη
            5,4% έως 7,3%…»), δίπλα σε «Τυπική βραχυχρόνια 8,00%». */}
        {(() => {
          const note = term === 'short'
            ? (stExact?.note ?? (reg ? `Μακροχρόνια μίσθωση: ${reg.note}` : null))
            : reg?.note ?? null;
          return note ? <p lang={RO ? 'el' : undefined} style={{ margin: '4px 0 0', fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', fontFamily: SANS, lineHeight: 1.5 }}>{note}</p> : null;
        })()}
      </div>
      {commStat && (
        <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
          <p style={{ margin: 0, fontSize: 'var(--fs-note)', color: 'var(--text-primary)', fontFamily: SANS, fontWeight: 600 }}><GlueTail text={RO ? RO.properwiseCommunityData : 'Δεδομένα κοινότητας PROPERWISE'}><TermInfo term={RO ? RO.communityData : 'Δεδομένα κοινότητας'} text={G.community} /></GlueTail></p>
          <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', fontFamily: SANS, lineHeight: 1.5 }}>{RO ? RO.postcode : 'Ταχυδρομικός κώδικας '}{commStat.postal}{RO ? RO.medianGrossYield : ': διάμεση μεικτή απόδοση '}<strong style={{ color: 'var(--text-secondary)' }}>{fp(commStat.median)}</strong>{RO ? RO.range : ' (εύρος '}{fp(commStat.p25)}{RO ? RO.to : ' έως '}{fp(commStat.p75)}{RO ? RO.from : '), από '}{commStat.count}{RO ? RO.realUserPropertiesAnonymous : ' πραγματικά ακίνητα χρηστών. Ανώνυμα και συγκεντρωτικά.'}</p>
        </div>
      )}
      {term === 'short' && (
        <div style={{ marginTop: 10, fontSize: 12, color: 'var(--text-secondary)', fontFamily: SANS, lineHeight: 1.55 }}>
          {/* ΟΙ ΔΥΟ ΑΠΟΔΟΣΕΙΣ ΗΤΑΝ ΗΔΗ ΣΤΙΣ ΜΠΑΡΕΣ ΑΠΟ ΠΑΝΩ. Η παράγραφος τις
              ξαναέγραφε («μεικτή 8,00% έναντι 5,00% στη μακροχρόνια»), δηλαδή
              έλεγε με λέξεις ό,τι μόλις είχε δείξει με σχήμα. Μένει ό,τι οι
              μπάρες ΔΕΝ λένε: πληρότητα, τιμή νύχτας και πόσο τρώνε τα έξοδα. */}
          {stExact
            // Η κόκκινη ζώνη δεν ξαναγράφεται εδώ ως γενική απαγόρευση: ισχύει
            // σε συγκεκριμένα δημοτικά διαμερίσματα και το λέει η σημείωση
            // της περιοχής από πάνω, από την ίδια πηγή δεδομένων.
            ? <>{RO ? RO.areaReferenceDataOccupancy : 'Περιοχή: πληρότητα περίπου '}{fpRate(stExact.occupancy)}{RO ? RO.averagePrice : ', μέση τιμή '}{fe(stExact.adr)}{RO ? RO.perNight : ' ανά νύχτα. '}</>
            : <>{RO ? RO.inShortTermRental : 'Στη βραχυχρόνια τα μεικτά έσοδα είναι συνήθως υψηλότερα, με έντονη όμως εποχικότητα. '}</>}
          {/* Η ΠΑΡΕΝΘΕΣΗ ΜΕ ΤΑ ΤΕΣΣΕΡΑ ΠΑΡΑΔΕΙΓΜΑΤΑ ΕΦΥΓΕ. Τρεις σειρές για μια
              πρόταση· τα «καθαρισμοί, διαχείριση, τέλος ανθεκτικότητας,
              κενές νύχτες» δεν αλλάζουν τίποτα στην απόφαση: ο αριθμός είναι
              το 40 έως 60%. */}{RO ? RO.theNetReturnIs : 'Τα λειτουργικά έξοδα απορροφούν 40 έως 60% των εσόδων.'}</div>
      )}
    </Section>
  );
}

// 2) Ιστορική διαδρομή
/* ═══ ΤΕΣΣΕΡΙΣ ΕΠΙΛΟΓΕΙΣ ΟΡΙΖΟΝΤΑ ΣΕ ΜΙΑ ΟΘΟΝΗ, ΚΑΝΕΝΑΣ ΜΕ ΟΝΟΜΑ ══════
    Η καρτέλα έχει τέσσερα χειριστήρια ετών: το παράθυρο του ιστορικού,
    τον ορίζοντα της σύγκρισης, τον ορίζοντα του ανατοκισμού και τον
    ορίζοντα κατοχής. Τα δύο τελευταία έχουν ετικέτα· τα δύο πρώτα
    κάθονταν γυμνά και το ΜΟΝΟ ίχνος του τι κυβερνούν ήταν η τιμή τους
    ξαναγραμμένη μέσα στον τίτλο («Ιστορική διαδρομή 10ετίας», «πραγματικές
    αποδόσεις 10ετίας»), δέκα εικονοστοιχεία πιο πάνω από τον ίδιο τον
    διακόπτη. Δηλαδή ο τίτλος έκανε τη δουλειά της ετικέτας, λέγοντας
    δύο φορές το ίδιο νούμερο.

    Η ετικέτα του πρώτου διαβάζεται μαζί με την επιλογή του, «Τελευταία
    10 έτη»: μετρήθηκε ότι το «Παράθυρο γραφήματος» έσπαγε σε δύο σειρές
    στα 320 και στα 375 εικονοστοιχεία.

    Τώρα κάθε επιλογέας λέει ΤΙ ΚΥΒΕΡΝΑ, με τη δική του ετικέτα· ο
    τίτλος λέει τι είναι η ενότητα. Η τιμή γράφεται μία φορά, στον
    διακόπτη. */
export function HistorySection({ histYears, setHistYears, hist, histStart, histEnd }: {
  histYears: '10' | '20'; setHistYears: SetState<'10' | '20'>; hist: { year: number; value: number }[];
  histStart: number; histEnd: number;
}) {
  const RO = useAppEn('returns');
  const G = useGlossary();
  return (
    <Section title={RO ? RO.historicalPath : 'Ιστορικό τιμών'} sub={RO ? RO.howTheValueOf : 'Δείκτης Τράπεζας της Ελλάδος'} info={G.hist_index}>
      {/* ΙΔΙΟ ΣΧΗΜΑ ΜΕ ΤΟΝ «Ορίζοντα σύγκρισης» ΠΙΟ ΚΑΤΩ: ετικέτα από πάνω και
          επιλογέας με το πλάτος των δύο επιλογών του. Στα 1440 ο επιλογέας
          τεντωνόταν σε όλη την κάρτα, 1.000 εικονοστοιχεία για δύο λέξεις. */}
      <div style={{ maxWidth: 260, marginBottom: 10 }}>
        <span style={fieldLabelStyle}>{RO ? RO.last : 'Τελευταία'}</span>
        <SegmentControl ariaLabel={RO ? RO.historicalHorizon : 'Ορίζοντας ιστορικής διαδρομής'} value={histYears} onChange={v => setHistYears(v as typeof histYears)} options={RO ? yearOpts(10, 20).map(o => ({ ...o, label: RO.yearsN(Number(o.value)) })) : yearOpts(10, 20)} />
      </div>
      <AreaChart points={hist} />
      {/* ═══ ΛΕΖΑΝΤΑ ΜΟΝΟ ΓΙΑ ΣΗΜΑΔΙΑ ΠΟΥ ΥΠΑΡΧΟΥΝ ═══════════════════════
          Ηταν σταθερή τριάδα «Σήμερα · Κορυφή 2008 · Πυθμένας 2017». Στην
          προβολή δεκαετίας η καμπύλη ξεκινά το 2016, οπότε το `marks` του
          γραφήματος δεν βρίσκει το 2008 και δεν ζωγραφίζει κουκκίδα: η
          λεζάντα εξηγούσε σημάδι που δεν υπήρχε. Οι χρονιές έρχονται τώρα
          από τα HISTORY_ANCHORS, όχι γραμμένες στο χέρι δίπλα τους. */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
        {([[(RO ? RO.today : 'Σήμερα'), INK] as [string, string]]
          .concat(hist.some(p => p.year === HISTORY_ANCHORS.peakYear) ? [[(RO ? RO.peak(HISTORY_ANCHORS.peakYear) : `Κορυφή ${HISTORY_ANCHORS.peakYear}`), 'var(--text-tertiary)']] : [])
          .concat(hist.some(p => p.year === HISTORY_ANCHORS.troughYear) ? [[(RO ? RO.low(HISTORY_ANCHORS.troughYear) : `Πυθμένας ${HISTORY_ANCHORS.troughYear}`), 'var(--text-tertiary)']] : [])
        ).map(([l, c]) => (
          <span key={l} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: SANS }}><span style={{ width: 7, height: 7, borderRadius: T.radius.pill, background: c }} />{l}</span>
        ))}
      </div>
      {/* ΤΡΙΤΗ ΓΡΑΦΗ ΤΗΣ ΙΔΙΑΣ ΓΡΑΜΜΗΣ, ΜΕ ΤΕΤΑΡΤΟ ΜΕΓΕΘΟΣ. Ετικέτα 11 με
          0,4px γράμμα και νούμερο σταθερά 15, ενώ δύο ενότητες πιο κάτω η
          ίδια πληροφορία γράφεται στα 16 και αλλού στα 24. Το `Stat` δίνει
          ένα μέγεθος ανά σειρά, από το μακρύτερο νούμερο. */}
      {/* ΕΝΑΣ ΑΡΙΘΜΟΣ ΚΑΤΩ ΑΠΟ ΤΟ ΓΡΑΦΗΜΑ, Η ΜΕΤΑΒΟΛΗ. Ήταν τρεις στη σειρά
          («2016», «Σήμερα», «Μεταβολή») και ο «Σήμερα» ήταν η αξία του
          ακινήτου, που γράφεται ήδη στα Στοιχεία· το ποσό κάθε χρονιάς το
          δίνει το γράφημα στο άγγιγμα. Η λεζάντα του σημαδιού «Σήμερα» έχει
          πλέον το χρώμα του σημαδιού (μελάνι), όχι μπλε. */}
      {(() => { const chg = histStart > 0 ? `${histEnd >= histStart ? '+' : ''}${fp(((histEnd - histStart) / histStart) * 100)}` : (RO ? RO.pending : ABSENT_SHORT)
        const span = hist.length > 1 ? `${hist[0].year}–${hist[hist.length - 1].year}` : ''
        return (
          <div style={{ marginTop: 12 }}>
            <Stat label={`${RO ? RO.change : 'Μεταβολή'} ${span}`.trim()} value={chg} />
          </div>
        ) })()}
      {/* Η μακρά ιστορία λέγεται μόνο όταν φαίνεται. Κάτω από γράφημα που
          ξεκινά το 2016, μια πρόταση για την κορυφή του 2008 ζητά από τον
          αναγνώστη να πιστέψει κάτι που δεν μπορεί να δει. */}
      {/* Η ΕΠΙΦΥΛΑΞΗ ΛΕΓΕΤΑΙ ΜΙΑ ΦΟΡΑ, ΣΤΗΝ ΚΑΡΤΑ ΤΩΝ ΠΗΓΩΝ. Ήταν γραμμένη
          εδώ με έντονα, στη σύγκριση εναλλακτικών και μέσα στο
          MARKET_DISCLAIMER: τρία αντίγραφα της ίδιας πρότασης σε μία
          καρτέλα. Όσο πιο συχνά γράφεται μια επιφύλαξη, τόσο λιγότερο
          διαβάζεται. Εδώ μένει το ιστορικό, που είναι μέτρηση. */}
      {/* ΜΑΚΡΙΑ ΓΡΑΜΜΗ ΘΕΛΕΙ ΑΕΡΑ. Στα 20 έτη η υποσημείωση παίρνει και τις
          δύο προτάσεις (κύκλος 2008 ως 2017 συν πρόσφατα), δηλαδή 115
          χαρακτήρες ανά γραμμή με ύψος γραμμής 1,5: το μάτι χάνει τη σειρά
          γυρίζοντας αριστερά. Ο σαρωτής το έπιασε σε δέκα οθόνες, μόλις ο
          κοινός επιλογέας ετών του επέτρεψε να φτάσει ως εκείνη την
          κατάσταση — με τον προηγούμενο, χειρόγραφο, δεν την είχε δει ποτέ. */}
      <p lang={RO ? 'el' : undefined} style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', margin: '12px 0 0', fontFamily: SANS, lineHeight: 1.7 }}>{hist.some(p => p.year === HISTORY_ANCHORS.peakYear) ? `${HISTORY_ANCHORS.long} ${HISTORY_ANCHORS.recent}` : HISTORY_ANCHORS.recent}</p>
    </Section>
  );
}

// 3) Σύγκριση με εναλλακτικές
export function CompareSection({
  nVal, apprId, apprShown, setAppreciation, setApprTouched, apprTouched, apprRef, cmpYears, setCmpYears,
  longIsOther, apprLong, compare, compMax,
}: {
  nVal: number; apprId: string; apprShown: string; setAppreciation: SetState<string>; setApprTouched: SetState<boolean>;
  apprTouched: boolean; apprRef: CagrRef; cmpYears: '10' | '20'; setCmpYears: SetState<'10' | '20'>;
  longIsOther: boolean; apprLong: CagrRef;
  compare: ComparisonRow[]; compMax: number;
}) {
  const RO = useAppEn('returns');
  // Η λέξη «Sources» υπάρχει ήδη στα αγγλικά του Δανείου.
  const LNS = useAppEn('loan');
  const G = useGlossary();
  const period = benchmarkPeriod(parseInt(cmpYears));
  return (
    <Section title={RO ? RO.comparedWithAlternativeInvestments : 'Σύγκριση επενδύσεων'} sub={(RO ? RO.theSameAmountAt(fe(nVal)) : `Ίδιο ποσό: ${fe(nVal)}`)} info={G.total_return}>
      {/* ═══ ΔΥΟ ΠΕΔΙΑ ΜΕ ΤΗΝ ΙΔΙΑ ΓΕΩΜΕΤΡΙΑ (16/12/2026) ══════════════════════
          Φωτογραφημένο στην παραγωγή: η πρώτη ομάδα είχε την ετικέτα ΔΙΠΛΑ στο
          πεδίο, η δεύτερη ΠΑΝΩ από τον επιλογέα, με μια κάθετη τρίχα ανάμεσα
          που δεν ευθυγραμμιζόταν με τίποτα. Και το σήμα «ΔΕΙΚΤΗΣ ΤΤΕ» ήταν
          κεφαλαία 24 ύψους δίπλα σε πεδίο 40, με άλλη γραμμή βάσης, ενώ η
          σημείωση από κάτω έγραφε «ΤτΕ».

          Τώρα δύο πεδία όπως σε κάθε φόρμα της εφαρμογής: ετικέτα από πάνω,
          χειριστήριο από κάτω, όλα στο ύψος του πεδίου (`FIELD_HEIGHT`) και
          στοιχισμένα στο κάτω άκρο. Το σήμα γράφεται με πεζά, όπως η σημείωση. */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px 32px', flexWrap: 'wrap', marginBottom: 12 }}>
        <div style={{ minWidth: 0 }}>
          <label htmlFor={apprId} style={fieldLabelStyle}>{RO ? RO.annualPropertyAppreciation : 'Ετήσια ανατίμηση ακινήτου'}</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* 120: το «%» παίρνει 33 και το γέμισμα 30· μένουν 52 για το «10,5». */}
            <div style={{ width: 120 }}><NumberInput id={apprId} value={apprShown} onChange={v => { setAppreciation(v); setApprTouched(true); }} suffix="%" max={20} /></div>
            <span style={{ display: 'inline-flex', alignItems: 'center', height: FIELD_HEIGHT, boxSizing: 'border-box', padding: '0 12px', borderRadius: FIELD_RADIUS, border: '1px solid var(--border-subtle)', background: 'transparent', fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--text-secondary)', fontFamily: SANS, whiteSpace: 'nowrap' }}>{sentence(apprTouched ? (RO ? RO.yourOwnAssumption2 : 'καταχωρημένη τιμή') : (RO ? RO.bankOfGreeceIndex2 : 'Δείκτης ΤτΕ'))}</span>
            {apprTouched && (
              <Btn variant="secondary" size="lg" onClick={() => { setAppreciation(''); setApprTouched(false); }}>{RO ? RO.backToTheDocumented : 'Επαναφορά στο τεκμηριωμένο ('}{fp(apprRef.pct)})
              </Btn>
            )}
          </div>
        </div>
        <div style={{ flex: '0 1 260px', minWidth: 200 }}>
          <span style={fieldLabelStyle}>{RO ? RO.comparisonHorizon : 'Ορίζοντας σύγκρισης'}</span>
          <SegmentControl ariaLabel={RO ? RO.comparisonHorizon : 'Ορίζοντας σύγκρισης'} value={cmpYears} onChange={v => setCmpYears(v as typeof cmpYears)} options={RO ? yearOpts(10, 20).map(o => ({ ...o, label: RO.yearsN(Number(o.value)) })) : yearOpts(10, 20)} />
        </div>
      </div>
      {/* ═══ ΑΠΟ ΠΟΥ ΒΓΑΙΝΕΙ Η ΠΡΟΕΠΙΛΟΓΗ ΚΑΙ ΔΥΟ ΨΕΜΑΤΑ ΠΟΥ ΕΦΥΓΑΝ ══════
          Ηταν «3%» χωρίς πηγή, δηλαδή ο αριθμός που αποφάσιζε μόνος του το
          συμπέρασμα της σύγκρισης. Μετρήθηκε. Η πρόταση όμως που τον
          εξηγούσε έλεγε δύο πράγματα που δεν ίσχυαν πάντα:

          1. «ΓΙΑ ΣΥΓΚΡΙΣΗ, Η ΜΑΚΡΑ ΠΕΡΙΟΔΟΣ…» ΗΤΑΝ Η ΙΔΙΑ ΠΕΡΙΟΔΟΣ. Στα
             «20 έτη» το `apprRef` και το `apprLong` είναι κυριολεκτικά η
             ίδια κλήση `historyPriceCagr(20)`. Ο δείκτης ΤτΕ ξεκινά το
             2007, οπότε και τα δύο μετρούν 2007 ως 2026. Η οθόνη τύπωνε
             ίδιο ζεύγος χρονιών και ίδιο ποσοστό δύο φορές και εισήγαγε το
             δεύτερο ως αντίλογο του πρώτου.

          2. «Ο ΙΔΙΟΣ ΟΡΙΖΟΝΤΑΣ ΜΕ ΤΙΣ ΕΝΑΛΛΑΚΤΙΚΕΣ» ΔΕΝ ΕΙΝΑΙ Ο ΙΔΙΟΣ.
             Ζητώντας 20 έτη ο δείκτης δίνει 19 (2007 ως 2026), ενώ οι
             εναλλακτικές τρέχουν με πραγματική 20ετία. Ο ισχυρισμός
             γράφεται πλέον μόνο όταν τα δύο νούμερα συμπίπτουν. */}
      <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', margin: '0 0 12px', fontFamily: SANS, lineHeight: 1.55 }}>
        {/* Μένει Η ΠΗΓΗ του νούμερου, που είναι ο λόγος να το εμπιστευτείς.
            Τα υπόλοιπα τετρακόσια είναι επιχειρηματολογία: γιατί άλλη
            περίοδος δίνει άλλο νούμερο και τι σημαίνει αν το αλλάξεις. */}{RO ? RO.default : 'Προεπιλογή '}<strong style={{ color: 'var(--text-secondary)' }}>{fp(apprRef.pct)}</strong>{RO ? RO.theAverageAnnualChange : ': μέση ετήσια μεταβολή του δείκτη ΤτΕ, '}{apprRef.fromYear}{RO ? RO.to : ' ως '}{apprRef.toYear}.{' '}
        <InfoHint label={RO ? RO.whereTheDefaultAppreciation : 'Από πού βγαίνει η προεπιλογή ανατίμησης'}>
          <span style={{ display: 'block' }}>{RO ? RO.itCovers : 'Είναι '}{apprRef.years}{RO ? RO.years3 : ' έτη'}{apprRef.years === parseInt(cmpYears) ? (RO ? RO.theSameHorizonAs : ', ο ίδιος ορίζοντας με τις εναλλακτικές παρακάτω') : ''}.{longIsOther ? (RO ? RO.forComparisonTheLong(apprLong.fromYear, apprLong.toYear, fp(apprLong.pct)) : ` Για σύγκριση, η μακρά περίοδος από το ${apprLong.fromYear} ως το ${apprLong.toYear} δίνει ${fp(apprLong.pct)}, επειδή περιλαμβάνει την κρίση.`) : ''}</span>
          <span style={{ display: 'block', marginTop: 8 }}>{longIsOther ? (RO ? RO.neitherOfTheTwo : 'Καμία από τις δύο δεν είναι πρόβλεψη') : (RO ? RO.itIsnTA : 'Δεν είναι πρόβλεψη')}{RO ? RO.ifYouEnterAnother : '· άλλο νούμερο είναι υπόθεση του χρήστη και βαραίνει όσο και η υπόλοιπη σελίδα.'}</span>
        </InfoHint>
      </p>
      {/* ΕΝΑ ΓΡΑΦΗΜΑ, ΟΧΙ ΔΥΟ. Πάνω από τις μπάρες καθόταν γράφημα γραμμών με το
          ακίνητο και την κορυφαία εναλλακτική στον ορίζοντα: τα δύο σημεία του
          τέλους ήταν ακριβώς δύο από τις έξι μπάρες από κάτω. Οι μπάρες λένε
          και τα έξι, με τιμή και ετήσια απόδοση. */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {compare.map(c => (
          (() => {
            const m = /^(.*?)\s*\((.*)\)$/.exec(c.label);
            const name = m ? m[1] : c.label;
            // Στα αγγλικά το όνομα και η διευκρίνιση από το κλειδί· το ακίνητο έχει ήδη αγγλική ετικέτα.
            return <BarRow key={c.key} label={RO ? RO.bench[c.key] ?? name : name} sub={RO ? RO.benchSub[c.key] ?? (RO.bench[c.key] ? undefined : m?.[2]) : m?.[2]} valueSub={(RO ? RO.aYear3(fp(c.annualReturnPct)) : `${fp(c.annualReturnPct)} τον χρόνο`)} value={c.futureValue} max={compMax} valueLabel={feC(c.futureValue)} tone={c.key === 'property' ? 'accent' : 'neutral'} hint={(RO ? RO.aYearInTotal(fp(c.annualReturnPct), c.totalReturnPct >= 0 ? '+' : '', fp(c.totalReturnPct)) : `${fp(c.annualReturnPct)} ετησίως · ${c.totalReturnPct >= 0 ? '+' : ''}${fp(c.totalReturnPct)} συνολικά`)} />;
          })()

        ))}
      </div>
      {/* ═══ ΕΝΝΙΑΚΟΣΙΟΙ ΧΑΡΑΚΤΗΡΕΣ ΚΑΤΩ ΑΠΟ ΤΕΣΣΕΡΙΣ ΜΠΑΡΕΣ ══════════════════
          Η παράγραφος ήταν μονίμως ορατή και έλεγε πέντε πράγματα μαζί: τι
          δείχνουν οι μπάρες, τι έγινε στην κρίση, γιατί το ακίνητο δεν είναι
          ρευστό, πόσο κοστίζει η αγοραπωλησία και μια νομική επιφύλαξη.
          Μετρημένο στον πάγκο, στα 1440: έπιανε 537 εικονοστοιχεία μέσα σε
          κάρτα 1.392 και άφηνε 855 κενά δεξιά της.

          ΟΡΑΤΟ ΜΕΝΕΙ ΤΟ ΤΙ ΔΕΙΧΝΟΥΝ ΟΙ ΜΠΑΡΕΣ, γιατί χωρίς αυτό οι μπάρες
          δεν διαβάζονται. Ολα τα υπόλοιπα είναι απάντηση στο «γιατί όχι
          απλώς να πουλήσω και να τα βάλω αλλού», δηλαδή δεύτερη ερώτηση. Πάνε
          πίσω από το κυκλάκι αυτούσια, χωρίς να χαθεί ούτε ένα νούμερο.

          Η ΕΠΙΦΥΛΑΞΗ ΔΕΝ ΚΡΥΒΕΤΑΙ, ΦΕΥΓΕΙ ΩΣ ΔΙΠΛΟΤΥΠΙΑ. Το «Παρελθούσες
          αποδόσεις δεν εγγυώνται μελλοντικές» γραφόταν ΤΡΕΙΣ φορές στην ίδια
          καρτέλα: εδώ, στο ιστορικό των τιμών πιο πάνω και στο MARKET_DISCLAIMER
          της κάρτας πηγών στο τέλος. Μένει στην κάρτα πηγών, που είναι το
          σημείο της και είναι ορατή χωρίς πάτημα.

          ΚΑΙ Η ΚΡΙΣΗ ΑΝΑΦΕΡΕΤΑΙ ΜΟΝΟ ΟΤΑΝ ΕΙΝΑΙ ΜΕΣΑ ΣΤΟΝ ΟΡΙΖΟΝΤΑ. Η
          πρόταση για τη 20ετία γραφόταν και με επιλεγμένη τη 10ετία, δηλαδή
          περιέγραφε γράφημα που ο χρήστης δεν έβλεπε. */}
      <p className="po-prose po-just" style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', margin: '12px 0 0', fontFamily: SANS }}>
        {hy(<>{RO ? RO.theAlternativesRunAt : 'Εναλλακτικές: '}<strong style={{ color: 'var(--text-secondary)' }}>{RO ? RO.averageAnnualNominalReturn : 'μέση ετήσια ονομαστική απόδοση '}{cmpYears}{RO ? RO.years4 : 'ετίας'}</strong>{RO ? RO.asATotalReturn : ', σε ευρώ ('}{period.fromYear}{RO ? RO.to : ' ως '}{period.toYear}{RO ? RO.thePropertyRunsAt : '). Ακίνητο: καθαρή απόδοση συν ανατίμηση. Όλα προ φόρου.'}{' '}
        <InfoHint label={RO ? RO.whatTheComparisonDoesn : 'Τι δεν δείχνει η σύγκριση'}>
          <span style={{ display: 'block' }}>{RO ? RO.theNumbersAreMeasured : 'Τα νούμερα είναι μετρημένα, όχι εξομαλυμένες υποθέσεις. Ονομαστικά και τα δύο σκέλη, χωρίς αφαίρεση πληθωρισμού: γι’ αυτό ο πληθωρισμός στέκει ως δική του γραμμή αναφοράς παραπάνω.'}{cmpYears === '20' ? (RO ? RO.theLongPeriodIncludes : ' Η 20ετία περιλαμβάνει την κρίση: το Χρηματιστήριο Αθηνών και το ομόλογο είναι σχεδόν μηδενικά.') : ''}</span>
          <span style={{ display: 'block', marginTop: 8 }}>{RO ? RO.theAlternativesAre : 'Οι εναλλακτικές είναι '}<strong>{RO ? RO.passiveAndLiquid : 'παθητικές και ρευστές'}</strong>{RO ? RO.whileThePropertyTakes : ', ενώ το ακίνητο απαιτεί χρόνο, συγκεντρώνει τον κίνδυνο σε ένα περιουσιακό στοιχείο και κοστίζει για να μπεις και να βγεις: μια πλήρης διαδρομή αγοράς και πώλησης είναι τυπικά 4 έως 10% της αξίας, δηλαδή φόρος μεταβίβασης 3% και συμβολαιογραφικά στην αγορά, μεσιτική αμοιβή και νομικός έλεγχος στην πώληση.'}</span>
          <span style={{ display: 'block', marginTop: 8 }}>{RO ? RO.inTheInvestmentAnalysis : 'Στην ενότητα «Επενδυτική ανάλυση» παρακάτω μπαίνει μόνο το σκέλος του '}<strong>{RO ? RO.sellerS : 'πωλητή'}</strong>{RO ? RO.shareGoesInAnd : ' και το βλέπεις και το αλλάζεις.'}</span>
        </InfoHint></>)}
      </p>
      {/* ΟΙ ΑΠΟΔΟΣΕΙΣ ΛΕΝΕ ΑΠΟ ΠΟΥ ΕΡΧΟΝΤΑΙ. Το «17,00% τον χρόνο» του
          Χρηματιστηρίου δεν είχε πηγή στην οθόνη· τώρα η γραμμή πηγών κάθεται
          κάτω από τις μπάρες που τεκμηριώνει. Χωρίς τελείες ανάμεσα: σε στενή
          οθόνη ο διαχωριστής θα έμενε στην άκρη της γραμμής. */}
      <p style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, margin: '6px 0 0', lineHeight: 1.5, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: SANS }}>
        <span>{LNS ? LNS.detailsFromOfficialSources : 'Πηγές'}:</span>
        {BENCHMARK_SOURCES.map(src => <a key={src.href} lang={RO ? 'el' : undefined} href={src.href} target="_blank" rel="noreferrer" className="po-tap-inline" style={SOURCE_LINK}>{src.label}</a>)}
      </p>
    </Section>
  );
}

/** Πρώτο γράμμα κεφαλαίο, τα υπόλοιπα όπως είναι: σήμα, όχι τίτλος. */
const sentence = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
