'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΕΠΟΜΕΝΟΙ 12 ΜΗΝΕΣ — Η ΚΑΡΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Τα ποσά τα βγάζει το lib/home/forecast12.ts από τις μηχανές που ήδη υπάρχουν·
// εδώ ζει μόνο η εικόνα. Τρία πράγματα, με αυτή τη σειρά:
//
//   1. ΤΟ ΣΥΜΠΕΡΑΣΜΑ ΠΡΩΤΟ. Ο μήνας που σου μένουν τα λιγότερα (ήταν «ο πιο
//      σφιχτός», που ο χρήστης δεν καταλάβαινε· feedback #1), το καθαρό του και οι χρεώσεις
//      που πέφτουν μαζί. Αυτό ήρθε να μάθει ο ιδιοκτήτης· το γράφημα το
//      αποδεικνύει, δεν το αντικαθιστά.
//   2. ΤΟ ΓΡΑΦΗΜΑ. Το κοινό `ColumnChart` (charts/): δύο καθαρές ράβδοι ανά
//      μήνα, έσοδα σε πράσινο και έξοδα σε ουδέτερο, όλες προς τα πάνω από μία
//      βάση. Καμία δεύτερη σειρά πάνω στις ράβδους, κανένα κόκκινο.
//   3. Ο ΜΗΝΑΣ ΑΝΑΛΥΤΙΚΑ. Πάτημα σε στήλη (ή τα δύο κουμπιά των 44, ή τα βέλη):
//      Έσοδα · Έξοδα · Καθαρό και οι μεγαλύτερες κινήσεις σε απλή λίστα. Ο
//      πίνακας των δώδεκα μηνών ένα πάτημα πιο κάτω, για όποιον δεν βλέπει το
//      γράφημα.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { T, Btn, IconBtn, LinkBtn, EmptyState, fe, feWhole } from '@/components/Theme';
import { feSigned, grDate } from '@/lib/core/format';
import { monthNom, monthShort, monthAcc } from '@/lib/core/months';
import { labelledMonths, type Forecast, type ForecastGap, type ForecastLine, type ForecastMonth } from '@/lib/home/forecast12';
import { track, PRODUCT_EVENTS, forecastProps } from '@/lib/analytics/events';
import { InfoHint } from './InfoHint';
import { useAppEn } from '@/lib/i18n/appEn';

/** Πώς μετρά η κάρτα. Ζει πίσω από το ⓘ του τίτλου. */
const FORECAST_NOTE = 'Από μισθώσεις, δόσεις και λογαριασμούς που ήδη υπάρχουν. Δεν ξέρουμε το υπόλοιπο της τράπεζας, οπότε κάθε μήνας μετρά από το μηδέν. Ό,τι έχει ήδη λήξει φαίνεται πιο πάνω.';
import type { createClient } from '@/lib/supabase/client';
import { ColumnChart } from './charts/ColumnChart';

type SupaClient = ReturnType<typeof createClient>;

/** Οθόνη γραφείου (≥1024): εκεί το γράφημα φαίνεται ανοιχτό. Χωρίς ασυμφωνία ενυδάτωσης. */
const WIDE = '(min-width: 1024px)';
const subscribeWide = (cb: () => void) => {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const m = window.matchMedia(WIDE); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb);
};
const wideNow = () => (typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(WIDE).matches);

/** Σήμερα, ως ISO, για τη γραμμή της πηγής. */
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const signed = (l: Pick<ForecastLine, 'amount' | 'dir'>) => (l.dir === 'in' ? `+${fe(l.amount)}` : feSigned(-l.amount));

/** Η λέξη στη θέση του ποσού, για ό,τι δεν ξέρουμε. Ποτέ μηδέν. */
// «ΠΙΘΑΝΟ ΚΕΝΟ», ΟΧΙ «ΚΕΝΟ;». Το «;» είναι το ελληνικό ερωτηματικό, αλλά δίπλα
// σε ποσά διαβαζόταν ως άνω τελεία ή ως τυπογραφικό λάθος· η λέξη λέει την
// αβεβαιότητα χωρίς σημείο στίξης.
const GAP_WORD: Record<ForecastGap['kind'], string> = { vacancy: 'πιθανό κενό', missing: 'λείπει', unrecorded: 'άγνωστο', owed: 'οφείλεται' };

// Οι ροές που θέλουν μήνυμα όταν η πρόβλεψη είναι κενή: πού γράφεται καθεμία.
const EMPTY_STEPS: { tab: string; label: string }[] = [
  { tab: 'tenant', label: 'Νέα μίσθωση' },
  { tab: 'loan', label: 'Νέο δάνειο' },
  { tab: 'accounting', label: 'Ποσό ΕΝΦΙΑ' },
];

export default function ForecastCard({ forecast, propertyId, onNavigate, tabVisible, supabase, notes }: {
  forecast: Forecast;
  /** Για να μετρηθεί μία φορά ανά ακίνητο. */
  propertyId: string;
  onNavigate: (tab: string) => void;
  tabVisible: (id: string) => boolean;
  supabase: SupaClient;
  /** Σημειώσεις της οθόνης: συνιδιοκτησία, βραχυχρόνια, φόρος εισοδήματος. */
  notes: string[];
}) {
  const { months, tightest } = forecast;
  // Η ΑΓΓΛΙΚΗ ΚΑΡΤΑ (lib/i18n/en/app/overview.ts, `forecast`). Στα ελληνικά `undefined`.
  const F = useAppEn('overview')?.forecast;
  const mNom = (i: number) => (F ? F.month(i) : monthNom(i));
  // «Ιουλ.» ΜΕ ΤΕΛΕΙΑ (κύμα 1): η συντομογραφία χωρίς τελεία διαβαζόταν ως λέξη.
  const mShort = (i: number) => (F ? F.monthShort(i) : `${monthShort(i)}.`);
  const monthTitle = (x: ForecastMonth) => `${mNom(x.month - 1)} ${x.year}`;
  // Κλειστό: η γραμμή λέει την απάντηση· το γράφημα ανοίγει με πάτημα.
  // ΣΤΗΝ ΟΘΟΝΗ ΓΡΑΦΕΙΟΥ ΤΟ ΓΡΑΦΗΜΑ ΦΑΙΝΕΤΑΙ ΑΠΟ ΤΗΝ ΑΡΧΗ (κύμα 1). Στα 1440 η
  // κάρτα ήταν μία γραμμή με χώρο για ολόκληρο το γράφημα από κάτω της· στο
  // τηλέφωνο μένει κλειστή, όπου κάθε γραμμή ύψους μετρά. Το πάτημα του
  // χρήστη νικά (`picked`).
  const wide = useSyncExternalStore(subscribeWide, wideNow, () => false);
  const [picked, setPicked] = useState<boolean | null>(null);
  const open = picked ?? wide;
  const setOpen = (f: (o: boolean) => boolean) => setPicked(f(open));
  const bodyId = useId();
  const firstWithLines = Math.max(0, months.findIndex(m => m.lines.length > 0 || m.gaps.length > 0));
  const [sel, setSel] = useState<number>(tightest?.index ?? firstWithLines);
  // Στο τηλέφωνο: κάθε δεύτερος μήνας, πάντα ο κρίσιμος και ο επιλεγμένος.
  const shownMonths = labelledMonths(months.length, tightest?.index, sel);
  const [table, setTable] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  // ── ΜΙΑ ΜΕΤΡΗΣΗ ΟΤΑΝ Η ΚΑΡΤΑ ΦΑΝΕΙ ─────────────────────────────────────
  // Όχι στη φόρτωση: η κάρτα είναι κάτω από το Ταμείο και την ατζέντα και
  // «φορτώθηκε» δεν σημαίνει «την είδε». Μία φορά ανά ακίνητο και άνοιγμα.
  const sent = useRef<string | null>(null);
  const { monthsWithLines, gapCount, empty } = forecast;
  // ΜΕΤΡΙΕΤΑΙ ΟΤΑΝ ΑΝΟΙΞΕΙ (αξιολόγηση «πιο απλό»): κλειστή, η κάρτα είναι μία
  // γραμμή και το γράφημα δεν το είδε κανείς.
  useEffect(() => {
    const el = cardRef.current;
    if (!open || !el || sent.current === propertyId || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting) || sent.current === propertyId) return;
      sent.current = propertyId;
      void track(supabase, PRODUCT_EVENTS.forecast_viewed, forecastProps({
        months: monthsWithLines, gaps: gapCount, state: empty ? 'empty' : 'filled',
      }));
      io.disconnect();
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [open, propertyId, supabase, monthsWithLines, gapCount, empty]);


  // ── ΟΙ ΣΤΗΛΕΣ ──────────────────────────────────────────────────────────
  // Δύο ράβδοι ανά μήνα, δίπλα δίπλα και προς τα πάνω: έσοδα (πράσινο) και
  // έξοδα (ουδέτερο). Η κλίμακα, οι οδηγοί και οι αριθμοί του άξονα βγαίνουν
  // μέσα στο κοινό `ColumnChart` από τα ίδια στρογγυλά σκαλιά (`niceTicks`).
  // ΧΩΡΙΣ ΡΑΒΔΟΥΣ ΚΑΤΩ ΑΠΟ ΤΟ ΜΗΔΕΝ ΚΑΙ ΧΩΡΙΣ ΓΡΑΜΜΗ ΚΑΘΑΡΟΥ (απόφαση ιδιοκτήτη
  // 14/12/2026): οι εκροές κρέμονταν κάτω από τον άξονα και μια τεθλασμένη
  // γραμμή καθαρού περνούσε πάνω από τις ράβδους. Το καθαρό λέγεται με αριθμό:
  // ο μεγάλος πάνω από το γράφημα, του κάθε μήνα στη λεπτομέρεια από κάτω.
  const inOf = (x: ForecastMonth) => x.inActual + x.inExpected;
  const vacancyOf = (x: ForecastMonth) => x.gaps.find(g => g.kind === 'vacancy');

  const m = months[Math.min(Math.max(0, sel), months.length - 1)];
  const tight = tightest ? months[tightest.index] : null;
  // ΧΩΡΙΣ ΙΣΤΟΡΙΚΟ ΔΙΑΜΟΝΩΝ ΔΕΝ ΥΠΑΡΧΕΙ «ΔΥΣΚΟΛΟΤΕΡΟΣ ΜΗΝΑΣ» (κύμα 1): τα
  // έσοδα είναι άγνωστα, οπότε η κάρτα κατατάσσει τις χρεώσεις.
  const byOut = forecast.basis === 'outflows';
  const outOf = (x: ForecastMonth) => x.outActual + x.outExpected;
  const tightVacant = tight ? !!vacancyOf(tight) : false;
  const summary = tight
    ? (byOut
      ? (F ? F.summaryOut(monthTitle(tight), fe(outOf(tight))) : `Οι περισσότερες χρεώσεις πέφτουν τον ${monthAcc(tight.month - 1)} ${tight.year}: ${fe(outOf(tight))}.`)
      : (F ? F.summary(monthTitle(tight), feSigned(tight.net)) : `Ο μήνας με το χαμηλότερο καθαρό είναι ο ${monthAcc(tight.month - 1)} ${tight.year}: ${feSigned(tight.net)}.`))
    : (F ? F.summaryNone : 'Κανένα έξοδο τους επόμενους 12 μήνες.');
  const W = {
    in: F ? F.in : 'Έσοδα',
    out: F ? F.out : 'Έξοδα',
    net: F ? F.netLine : 'Καθαρό',
  };
  // Η ΛΕΠΤΟΜΕΡΕΙΑ ΤΟΥ ΜΗΝΑ: οι δύο ή τρεις μεγαλύτερες κινήσεις, οι υπόλοιπες
  // ένα πάτημα πιο κάτω. Ο αρχάριος θέλει «τι μου τρώει τον μήνα», όχι λίστα.
  const TOP = 3;
  const [allLines, setAllLines] = useState(false);
  const ranked = [...m.lines].sort((a, b) => b.amount - a.amount);
  const shownLines = allLines ? ranked : ranked.slice(0, TOP);
  const moreLines = ranked.length - TOP;

  const steps = EMPTY_STEPS.filter(s => tabVisible(s.tab));
  const isEmpty = forecast.empty || months.length === 0;
  const big = tight ? (byOut ? feSigned(-outOf(tight)) : feSigned(tight.net)) : null;
  return (
    <section ref={cardRef} className="fc" data-open={open || undefined} aria-label={F ? F.region : 'Οι επόμενοι 12 μήνες'}>
      {/* ═══ Η ΚΕΦΑΛΙΔΑ ΖΕΙ ΜΕΣΑ ΣΤΟ return, ΟΧΙ ΣΕ ΜΕΤΑΒΛΗΤΗ ════════════════
          Το styled-jsx βάζει την κλάση εμβέλειας μόνο στα στοιχεία της απόδοσης·
          σε μεταβλητή το `fc-head` έφτανε γυμνό στην παραγωγή. */}
      <div className="fc-head">
        {/* ΜΙΑ ΓΡΑΜΜΗ, ΤΟ ΓΡΑΦΗΜΑ ΜΕ ΠΑΤΗΜΑ (αξιολόγηση «πιο απλό», 29/11/2026).
            Η εξήγηση «πώς μετρά» ζει πίσω από το ⓘ. */}
        <h2 className="fc-title-row">
          <button type="button" className="po-row-btn" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(o => !o)}>
            <span className="po-disclosure-title">{tight ? (byOut ? (F ? F.titleOut : 'Οι επόμενες χρεώσεις') : (F ? F.title : 'Πρόβλεψη: ο μήνας με το χαμηλότερο καθαρό')) : (F ? F.titleNone : 'Οι επόμενοι 12 μήνες')}</span>
            {tight && <span className="po-disclosure-meta">{mShort(tight.month - 1)} {tight.year} · {big}</span>}
            <svg aria-hidden="true" className="po-disclosure-chev" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ transform: open ? 'rotate(90deg)' : undefined }}><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </h2>
      </div>
      <div id={bodyId} hidden={!open}>
      {!isEmpty && <p className="fc-how">{F ? F.how : 'Πώς μετρά'}<InfoHint label={F ? F.how : 'Πώς μετρά'}>{[F ? F.note : FORECAST_NOTE, ...notes].join(' ')}</InfoHint></p>}
      {isEmpty ? (
      <div className="fc-body">
        <EmptyState title={F ? F.emptyTitle : 'Καμία προγραμματισμένη χρέωση ακόμη'}
          hint={F ? F.emptyHint : 'Με τη μίσθωση, το δάνειο και τον ΕΝΦΙΑ, εδώ φαίνεται από τώρα ποιος μήνας αφήνει τα λιγότερα και γιατί.'}
          action={steps.length > 0 ? <div className="fc-empty-acts">{steps.map(s => <Btn key={s.tab} onClick={() => onNavigate(s.tab)}>{F?.steps[s.tab] ?? s.label}</Btn>)}</div> : undefined} />
      </div>
      ) : (
      <div className="fc-body">
        {/* ═══ ΕΝΑΣ ΜΕΓΑΛΟΣ ΑΡΙΘΜΟΣ, ΜΙΑ ΓΡΑΜΜΗ ΕΞΗΓΗΣΗ ═══════════════════════
            Η απάντηση πριν από το γράφημα: ποιος μήνας, πόσο και γιατί με απλά
            λόγια. Το γράφημα την αποδεικνύει, δεν την αντικαθιστά. */}
        <div className="fc-hero">
          <p className="fc-kicker">
            {tight ? (byOut ? (F ? F.kickerOut : 'Ο μήνας με τις περισσότερες χρεώσεις') : (F ? F.kicker : 'Ο μήνας με το χαμηλότερο καθαρό')) : (F ? F.kickerNone : 'Οι επόμενοι μήνες')}
            {tight && <> · <span className="fc-kicker-m">{monthTitle(tight)}</span></>}
          </p>
          {big && <p className="fc-big">{big}</p>}
          {tight ? (
            <p className="fc-why">
              {/* Κάθε χρέωση με το ποσό της κολλητά, σε μία ανάγνωση. */}
              {tightest && tightest.drivers.length > 0 && <>{F ? F.together : 'Πέφτουν μαζί: '}{tightest.drivers.map((d, k, a) => (
                <span key={`${d.kind}-${k}`}>
                  {k > 0 && (k === a.length - 1 ? (F ? F.and : ' και ') : ', ')}
                  {F ? F.lineLabel(d.label) : d.label} <span className="fc-why-amt">{fe(d.amount)}</span>
                </span>
              ))}.</>}
              {tightVacant && (F ? F.vacant : <> Χωρίς ενοίκιο, αν το ακίνητο μείνει κενό μετά τη λήξη της μίσθωσης.</>)}
            </p>
          ) : (
            <p className="fc-why">{F ? F.onlyIn : 'Μόνο έσοδα τους επόμενους 12 μήνες.'}</p>
          )}
        </div>

        {/* ═══ ΤΟ ΓΡΑΦΗΜΑ: ΚΑΘΑΡΕΣ ΡΑΒΔΟΙ, ΜΙΑ ΚΛΙΜΑΚΑ, ΠΑΤΙΟΥΝΤΑΙ ═══════════
            Κάθε μήνας είναι κουμπί: το πάτημα ανοίγει τη λεπτομέρειά του από
            κάτω. Με Tab μπαίνεις στην ομάδα, με τα βέλη αλλάζεις μήνα. Τα δύο
            κουμπιά των 44 κάτω από το γράφημα μένουν για όποιον δεν σημαδεύει
            στήλη των 20 εικονοστοιχείων στα 320. */}
        <ColumnChart chart="forecast" label={`${summary}${F ? F.chartTail : ' Ο πίνακας κάτω από το γράφημα έχει όλους τους μήνες.'}`}
          series={[{ name: W.in, tone: 'pos' }, { name: W.out, tone: 'out' }]}
          columns={months.map((x, i) => ({
            key: x.ym, short: mShort(x.month - 1), sub: (i === 0 || x.month === 1) ? String(x.year) : undefined,
            name: monthTitle(x), values: [inOf(x), outOf(x)],
          }))}
          format={fe} tick={feWhole} height={168} narrowHeight={136}
          selected={sel} onSelect={setSel}
          marker={tightest ? { index: tightest.index, label: F ? F.tightest : 'Ο μήνας με το χαμηλότερο καθαρό' } : undefined}
          quiet={new Set(months.map((_, i) => i).filter(i => !shownMonths.has(i)))} />
        <p className="fc-source">{F ? F.source(grDate(todayIso())) : `Πηγή: μισθώσεις, δόσεις, λογαριασμοί και διαμονές · ενημέρωση ${grDate(todayIso())}`}</p>

        {/* ═══ Ο ΜΗΝΑΣ ΠΟΥ ΠΑΤΗΘΗΚΕ ═══════════════════════════════════════════ */}
        <div className="fc-detail">
          <div className="fc-step">
            <IconBtn label={F ? F.prev : 'Προηγούμενος μήνας'} disabled={sel <= 0} onClick={() => setSel(s => Math.max(0, s - 1))}>
              <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            </IconBtn>
            <span className="fc-step-month" aria-live="polite">{monthTitle(m)}</span>
            <IconBtn label={F ? F.next : 'Επόμενος μήνας'} disabled={sel >= months.length - 1} onClick={() => setSel(s => Math.min(months.length - 1, s + 1))}>
              <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </IconBtn>
          </div>
          {/* ΤΡΙΑ ΠΟΣΑ, Η ΙΔΙΑ ΚΛΙΜΑΚΑ ΜΕ ΤΟ ΓΡΑΦΗΜΑ: έσοδα, έξοδα, καθαρό. */}
          <dl className="fc-figs">
            <div><dt><span className="fc-sw" data-tone="pos" aria-hidden />{W.in}</dt><dd>{fe(inOf(m))}</dd></div>
            <div><dt><span className="fc-sw" data-tone="out" aria-hidden />{W.out}</dt><dd>{fe(outOf(m))}</dd></div>
            <div><dt>{W.net}</dt><dd className="fc-figs-net">{feSigned(m.net)}</dd></div>
          </dl>
          {m.lines.length === 0 && m.gaps.length === 0 ? (
            <p className="fc-none">{F ? F.none : 'Τίποτα προγραμματισμένο αυτόν τον μήνα.'}</p>
          ) : (
            <ul className="fc-lines">
              {shownLines.map((l, k) => (
                <li key={`${l.kind}-${k}`} className="fc-line">
                  <span className="fc-line-body">
                    <span className="fc-line-label">{F ? F.lineLabel(l.label) : l.label}</span>
                    <span className="fc-line-src">
                      {l.date ? `${grDate(l.date)} · ` : ''}{l.source}{l.certainty === 'expected' ? (F ? F.expectedTail : ', αναμενόμενο') : ''}
                    </span>
                  </span>
                  <span className="fc-line-amt" data-dir={l.dir}>{signed(l)}</span>
                </li>
              ))}
              {m.gaps.map((g, k) => (
                <li key={`gap-${k}`} className="fc-line is-gap">
                  <span className="fc-line-body">
                    <span className="fc-line-label">{g.label}</span>
                    <span className="fc-line-src">{g.hint}</span>
                  </span>
                  <span className="fc-line-amt fc-line-word">{F?.gap[g.kind] ?? GAP_WORD[g.kind]}</span>
                </li>
              ))}
            </ul>
          )}
          {moreLines > 0 && (
            <div className="fc-more">
              <LinkBtn onClick={() => setAllLines(a => !a)}>{allLines ? (F ? F.fewerLines : 'Λιγότερες κινήσεις') : (F ? F.moreLines(moreLines) : `Όλες οι κινήσεις του μήνα (+${moreLines})`)}</LinkBtn>
            </div>
          )}
        </div>

        {/* ═══ Ο ΠΙΝΑΚΑΣ ═════════════════════════════════════════════════════ */}
        <div className="fc-foot">
          <LinkBtn onClick={() => setTable(t => !t)}>{table ? (F ? F.hideTable : 'Απόκρυψη πίνακα') : (F ? F.showTable : 'Πίνακας 12 μηνών')}</LinkBtn>
        </div>
        {table && (
          <div className="fc-table-wrap">
            <table className="fc-table">
              <caption className="sr-only">{F ? F.caption : 'Οι επόμενοι 12 μήνες ανά μήνα'}</caption>
              <thead>
                <tr>{(F ? F.cols : ['Μήνας', 'Έσοδα', 'Έξοδα', 'Καθαρό', 'Σωρευτικά']).map(c => <th key={c} scope="col">{c}</th>)}</tr>
              </thead>
              <tbody>
                {months.map(x => (
                  <tr key={x.ym} data-tight={tightest && months[tightest.index] === x ? '' : undefined}>
                    <th scope="row">{mShort(x.month - 1)} {x.year}{x.gaps.length > 0 ? ' *' : ''}</th>
                    <td>{fe(inOf(x))}</td>
                    <td>{fe(outOf(x))}</td>
                    <td>{feSigned(x.net)}</td>
                    <td>{feSigned(x.cumulative)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {forecast.gapCount > 0 && <p className="fc-note">{F ? F.footnote : '* Μήνας με πιθανό κενό, ποσό που λείπει ή ενοίκιο που δεν έχει μπει ακόμη.'}</p>}
          </div>
        )}
      </div>
      )}
      </div>
      {/* Η ΙΔΙΑ ΕΠΙΦΑΝΕΙΑ ΜΕ ΤΗΝ ΑΤΖΕΝΤΑ ΑΠΟ ΠΑΝΩ: ίδιο περίγραμμα, γωνία, φως
          και κεφαλίδα. Δύο κάρτες στη σειρά που διαβάζονται ως μία οικογένεια. */}
      <style jsx>{`
  .fc {
    border: 1px solid var(--border-subtle);
    border-radius: ${T.radius.card}px;
    background: var(--surface-raised);
    box-shadow: var(--highlight-inset), var(--elev-1);
    margin-bottom: 20px;
    overflow: hidden;
  }
  .fc:not([data-open]) .fc-head { border-bottom: none; }
  .fc-head {
    display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap;
    gap: 4px 12px; padding: 14px 18px 12px; border-bottom: 1px solid var(--border-subtle);
  }
  .fc-title-row { margin: 0; width: 100%; font-family: ${T.font.sans}; }
  .fc-how { margin: 0; padding: 12px 18px 0; font-family: ${T.font.sans}; font-size: var(--fs-note); color: var(--text-tertiary); }
  .fc-body { padding: 16px 18px 12px; }
  /* Η συμπαγής EmptyState βάζει τη δράση σε σκέτο div: τρία κουμπιά κολλούσαν. */
  .fc-empty-acts { display: flex; flex-wrap: wrap; gap: 8px; }

  .fc-hero { margin-bottom: 20px; min-width: 0; }
  .fc-kicker {
    margin: 0; font-family: ${T.font.sans}; font-size: var(--fs-base); font-weight: 600; line-height: 1.4; color: var(--text-secondary);
  }
  .fc-kicker-m { color: var(--text-primary); white-space: nowrap; }
  .fc-big {
    margin: 4px 0 0; font-family: ${T.font.num}; font-size: var(--ds-fs-kpi); font-weight: 600;
    letter-spacing: var(--ds-track-num); line-height: 1.1; color: var(--text-primary); white-space: nowrap;
  }
  .fc-why {
    margin: 8px 0 0; font-family: ${T.font.sans}; font-size: var(--fs-base); line-height: 1.5;
    color: var(--text-secondary); text-wrap: pretty; max-width: 72ch;
  }
  .fc-why-amt { font-family: ${T.font.num}; font-weight: 600; color: var(--text-primary); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .fc-source { margin: 8px 0 0; font-family: ${T.font.sans}; font-size: var(--fs-xs); line-height: 1.4; color: var(--text-tertiary); }

  .fc-detail { margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border-subtle); }
  .fc-step { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; }
  /* Μόνο το κοινό δαχτυλίδι του :focus-visible. */
  .fc-step :global(.po-ico:focus:not(:focus-visible)) { outline: none; box-shadow: none; }
  .fc-step-month { text-align: center; font-family: ${T.font.sans}; font-size: var(--fs-base); font-weight: 700; color: var(--text-primary); }
  .fc-figs { margin: 8px 0 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .fc-figs > div { min-width: 0; }
  .fc-figs dt {
    display: flex; align-items: center; gap: 8px; font-family: ${T.font.sans}; font-size: var(--fs-xs); color: var(--text-tertiary);
  }
  .fc-figs dd {
    margin: 2px 0 0; font-family: ${T.font.num}; font-size: var(--fs-base); font-weight: 600; color: var(--text-primary);
    font-variant-numeric: tabular-nums; white-space: nowrap;
  }
  .fc-figs .fc-figs-net { font-weight: 700; }
  .fc-sw { display: inline-block; width: 8px; height: 8px; border-radius: ${T.radius.hair}px; flex-shrink: 0; }
  .fc-sw[data-tone='pos'] { background: var(--series-in); }
  .fc-sw[data-tone='out'] { background: var(--series-out); }

  .fc-lines { list-style: none; margin: 12px 0 0; padding: 0; }
  .fc-line {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: 12px;
    padding: 8px 0; border-top: 1px solid var(--border-subtle);
  }
  .fc-line-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .fc-line-label { font-family: ${T.font.sans}; font-size: var(--ds-fs-body); font-weight: 600; line-height: 1.4; color: var(--text-primary); }
  .fc-line-src { font-family: ${T.font.sans}; font-size: var(--fs-sm); line-height: 1.5; color: var(--text-tertiary); text-wrap: pretty; }
  .fc-line-amt {
    font-family: ${T.font.num}; font-size: var(--ds-fs-body); font-weight: 600; color: var(--text-primary);
    font-variant-numeric: tabular-nums; white-space: nowrap; text-align: right;
  }
  .fc-line-amt[data-dir='in'] { color: var(--positive); }
  .fc-line-word { font-family: ${T.font.sans}; font-weight: 400; font-size: var(--fs-sm); color: var(--text-tertiary); }
  .fc-more { margin-top: 4px; }
  .fc-none { margin: 8px 0 0; font-family: ${T.font.sans}; font-size: var(--fs-base); color: var(--text-tertiary); }

  .fc-foot {
    display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;
    margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border-subtle);
  }
  .fc-note {
    margin: 0; flex: 1 1 320px; min-width: 0; font-family: ${T.font.sans}; font-size: var(--fs-sm);
    line-height: 1.55; color: var(--text-tertiary); text-wrap: pretty;
  }
  .fc-table-wrap { margin-top: 12px; overflow-x: auto; }
  .fc-table { width: 100%; border-collapse: collapse; font-family: ${T.font.sans}; font-size: var(--fs-sm); }
  .fc-table th, .fc-table td { padding: 6px 8px; border-top: 1px solid var(--border-subtle); white-space: nowrap; }
  .fc-table thead th {
    border-top: none; font-size: var(--fs-xs); font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
    color: var(--text-tertiary); text-align: right;
  }
  .fc-table thead th:first-child, .fc-table tbody th { text-align: left; }
  .fc-table tbody th { font-weight: 600; color: var(--text-secondary); }
  .fc-table td { text-align: right; color: var(--text-primary); font-variant-numeric: tabular-nums; font-family: ${T.font.num}; }
  .fc-table tr[data-tight] th, .fc-table tr[data-tight] td { background: var(--bg-elevated); }

  @media (max-width: 620px) {
    .fc-body { padding: 14px 14px 10px; }
    .fc-head { padding: 14px 14px 12px; }
    .fc-hero { margin-bottom: 16px; }
  }
      `}</style>
    </section>
  );
}
