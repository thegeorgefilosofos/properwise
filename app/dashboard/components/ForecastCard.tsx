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
//   2. ΤΟ ΓΡΑΦΗΜΑ. Δώδεκα στήλες σε κοινή κλίμακα, ο άξονας του μηδενός εκεί που
//      χωρίζονται εισροές και εκροές. Βέβαιο συμπαγές, αναμενόμενο διακεκομμένο,
//      η λήξη μίσθωσης ως άδειο πλαίσιο. Καμία χρωματική ετυμηγορία: μία
//      οικογένεια, δύο εντάσεις (`--series-in`, `--series-out`).
//   3. Ο ΜΗΝΑΣ ΑΝΑΛΥΤΙΚΑ. Κάθε γραμμή με την πηγή της· ο πίνακας των δώδεκα
//      μηνών ένα πάτημα πιο κάτω, για όποιον δεν βλέπει το γράφημα.
//
// ΓΙΑΤΙ ΟΙ ΣΤΗΛΕΣ ΔΕΝ ΠΑΤΙΟΥΝΤΑΙ. Στα 390 κάθε στήλη είναι 26 εικονοστοιχεία·
// ο κανόνας αφής θέλει 44 × 44 και θα έσπαγε το πλάτος. Ο μήνας αλλάζει με δύο
// κουμπιά των 44 κάτω από το γράφημα και η στήλη του φωτίζεται.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { T, Btn, IconBtn, LinkBtn, EmptyState, fe, feWhole } from '@/components/Theme';
import { feSigned, grDate } from '@/lib/core/format';
import { monthNom, monthShort, monthAcc } from '@/lib/core/months';
import type { Forecast, ForecastGap, ForecastLine, ForecastMonth } from '@/lib/home/forecast12';
import { track, PRODUCT_EVENTS, forecastProps } from '@/lib/analytics/events';
import { InfoHint } from './InfoHint';
import { useAppEn } from '@/lib/i18n/appEn';

/** Πώς μετρά η κάρτα. Ζει πίσω από το ⓘ του τίτλου. */
const FORECAST_NOTE = 'Από μισθώσεις, δόσεις και λογαριασμούς που ήδη υπάρχουν. Δεν ξέρουμε το υπόλοιπο της τράπεζας, οπότε κάθε μήνας μετρά από το μηδέν. Ό,τι έχει ήδη λήξει φαίνεται πιο πάνω.';
import type { createClient } from '@/lib/supabase/client';
import { niceTicks } from './LoanShared';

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
  { tab: 'tenant', label: 'Πρόσθεσε μίσθωση' },
  { tab: 'loan', label: 'Πρόσθεσε δάνειο' },
  { tab: 'accounting', label: 'Γράψε τον ΕΝΦΙΑ' },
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


  // ── Η ΚΟΙΝΗ ΚΛΙΜΑΚΑ ─────────────────────────────────────────────────────
  // Το ύψος της εισροής και της εκροής μετριέται με τον ίδιο χάρακα: η πάνω
  // ζώνη παίρνει όσο ύψος χρειάζεται ο μεγαλύτερος μήνας εισροών, η κάτω όσο ο
  // μεγαλύτερος μήνας εκροών. Το «πιθανό κενό» δεν μετράει: δεν έχει ποσό.
  // Το ύψος του άδειου πλαισίου είναι ΕΝΑ μίσθωμα (`level` από τη μηχανή), όχι η
  // μεγαλύτερη γραμμή ενοικίου: μια τριμηνιαία δόση θα το έκανε τριπλάσιο.
  const vacancyOf = (m: ForecastMonth) => m.gaps.find(g => g.kind === 'vacancy');
  // ΤΟ «ΚΕΝΟ;» ΔΕΝ ΜΠΑΙΝΕΙ ΠΙΑ ΣΤΗΝ ΚΛΙΜΑΚΑ (21/10/2026). Ζωγραφιζόταν ως
  // διακεκομμένο κουτί στο ύψος ενός μισθώματος και από τον Μάρτιο ως τον
  // Σεπτέμβριο γέμιζε όλη την πάνω ζώνη χωρίς κανένα ποσό: διαβαζόταν ως
  // «αναμενόμενο». Είναι ΑΓΝΩΣΤΟ, όχι ποσό, οπότε γίνεται μικρό σημάδι στη
  // βάση και η κλίμακα μετρά μόνο ό,τι έχει τιμή.
  // ΣΤΡΟΓΓΥΛΑ ΑΚΡΑ ΣΤΗΝ ΚΛΙΜΑΚΑ. Ο άξονας έγραφε το ίδιο το μέγιστο,
  // «−1.189€»: αριθμός που δεν είναι σκαλί και δεν βοηθά να διαβαστεί καμία
  // άλλη στήλη. Κάθε ζώνη ανεβαίνει ως το πρώτο στρογγυλό σκαλί της σειράς
  // 1-2-5 (`niceTicks`, ίδιο με τα γραφήματα του δανείου): «1.500€ · 0€ · −1.500€».
  const dataUp = Math.max(0, ...months.map(m => m.inActual + m.inExpected));
  const dataDown = Math.max(0, ...months.map(m => m.outActual + m.outExpected));
  const upTicks = dataUp > 0 ? niceTicks(dataUp) : null;
  const downTicks = dataDown > 0 ? niceTicks(dataDown) : null;
  const maxUp = upTicks?.hi ?? 0;
  const maxDown = downTicks?.hi ?? 0;
  const anyVac = months.some(x => vacancyOf(x));
  // Η πάνω ζώνη κρατά λίγο ύψος για το σημάδι του κενού ακόμη κι αν δεν υπάρχει εισροή.
  const upRoom = maxUp > 0 ? maxUp : anyVac ? (maxDown || 1) * 0.12 : 0;
  const span = upRoom + maxDown || 1;
  // Οι γραμμές της κλίμακας: κάθε σκαλί πάνω και κάτω από το μηδέν, ως κλάσμα
  // του ύψους. Η ετικέτα παραλείπεται όταν θα ακουμπούσε την προηγούμενη (το
  // στενό ύψος είναι 148: κάτω από 14 εικονοστοιχεία οι δύο αριθμοί κολλούν).
  const zeroAt = upRoom / span;
  const scaleLines = [
    ...(upTicks?.ticks ?? []).filter(v => v > 0).map(v => ({ v, at: (upRoom - v) / span, label: feWhole(v) })),
    ...(downTicks?.ticks ?? []).filter(v => v > 0).map(v => ({ v: -v, at: (upRoom + v) / span, label: `−${feWhole(v)}` })),
  ].sort((a, b) => a.at - b.at);
  const MIN_GAP = 14 / 148;
  const labelled = new Set<number>();
  {
    const taken = [zeroAt];
    // Πρώτα τα άκρα (μέγιστη εισροή και εκροή), μετά τα ενδιάμεσα.
    const order = [...scaleLines].sort((a, b) => Math.abs(b.at - zeroAt) - Math.abs(a.at - zeroAt));
    for (const l of order) if (taken.every(t => Math.abs(t - l.at) >= MIN_GAP)) { taken.push(l.at); labelled.add(l.v); }
  }
  const [hov, setHov] = useState<number | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const hoverAt = (clientX: number) => {
    const el = plotRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const i = Math.floor(((clientX - r.left) / Math.max(1, r.width)) * months.length);
    setHov(i >= 0 && i < months.length ? i : null);
  };
  // ΚΛΑΣΜΑ, ΟΧΙ ΠΟΣΟΣΤΟ ΣΕ ΚΕΙΜΕΝΟ. Το ύψος περνά ως μεταβλητή (`--fc-share`, 0 ως 1) και
  // το CSS το κάνει μήκος· έτσι κανένα «%» δεν γράφεται με το χέρι στο JSX.
  const frac = (v: number, of: number): CSSProperties => ({ ['--fc-share' as string]: of > 0 ? Math.max(0, Math.min(1, v / of)) : 0 });

  const m = months[Math.min(Math.max(0, sel), months.length - 1)];
  const tight = tightest ? months[tightest.index] : null;
  // ΧΩΡΙΣ ΙΣΤΟΡΙΚΟ ΔΙΑΜΟΝΩΝ ΔΕΝ ΥΠΑΡΧΕΙ «ΔΥΣΚΟΛΟΤΕΡΟΣ ΜΗΝΑΣ» (κύμα 1): οι
  // εισροές είναι άγνωστες, οπότε η κάρτα κατατάσσει τις χρεώσεις.
  const byOut = forecast.basis === 'outflows';
  const outOf = (x: ForecastMonth) => x.outActual + x.outExpected;
  const tightVacant = tight ? !!vacancyOf(tight) : false;
  const summary = tight
    ? (byOut
      ? (F ? F.summaryOut(monthTitle(tight), fe(outOf(tight))) : `Οι περισσότερες χρεώσεις πέφτουν τον ${monthAcc(tight.month - 1)} ${tight.year}: ${fe(outOf(tight))}.`)
      : (F ? F.summary(monthTitle(tight), feSigned(tight.net)) : `Ο μήνας που μένουν τα λιγότερα είναι ο ${monthAcc(tight.month - 1)} ${tight.year}, με καθαρό ${feSigned(tight.net)}.`))
    : (F ? F.summaryNone : 'Καμία εκροή μέσα στους επόμενους 12 μήνες.');
  /** Η θέση ενός ποσού στον κάθετο άξονα, 0 πάνω ως 1 κάτω (το μηδέν στο `zeroAt`). */
  const yOf = (v: number) => Math.max(0, Math.min(1, (upRoom - v) / span));
  // Η ΣΗΜΕΡΙΝΗ ΗΜΕΡΑ ΜΕΣΑ ΣΤΗΝ ΠΡΩΤΗ ΣΤΗΛΗ: ο τρέχων μήνας μετρά μόνο από σήμερα.
  const todayX = (() => {
    const d = new Date(); const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return ((d.getDate() - 0.5) / dim) / Math.max(1, months.length);
  })();

  const steps = EMPTY_STEPS.filter(s => tabVisible(s.tab));
  const isEmpty = forecast.empty || months.length === 0;
  return (
    <section ref={cardRef} className="fc" data-open={open || undefined} aria-label={F ? F.region : 'Οι επόμενοι 12 μήνες'}>
      {/* ═══ Η ΚΕΦΑΛΙΔΑ ΖΕΙ ΜΕΣΑ ΣΤΟ return, ΟΧΙ ΣΕ ΜΕΤΑΒΛΗΤΗ ════════════════
          Ηταν `const head = (<div className="fc-head">…)`. Το styled-jsx βάζει
          την κλάση εμβέλειας μόνο στα στοιχεία της απόδοσης· στη μεταβλητή το
          `fc-head` έφτανε γυμνό, οπότε στην παραγωγή η κεφαλίδα δεν έπαιρνε
          ούτε περιθώριο ούτε γραμματοσειρά και κολλούσε στην αριστερή άκρη. Ο
          πάγκος δεν το έβλεπε: εκεί το <style jsx> αποδίδεται καθολικό. */}
      <div className="fc-head">
        {/* ΧΩΡΙΣ ΥΠΟΤΙΤΛΟ ΚΑΙ ΧΩΡΙΣ ΥΠΟΣΗΜΕΙΩΣΗ (αξιολόγηση σχεδίασης 3). Το «από
            μισθώσεις, δόσεις και λογαριασμούς» και η πρόταση για το υπόλοιπο
            της τράπεζας κάτω από τις μπάρες ήταν η ίδια εξήγηση: πώς μετρά η
            κάρτα. Διαβάζεται μία φορά, πίσω από το ⓘ του τίτλου. */}
        {/* ΜΙΑ ΓΡΑΜΜΗ, ΤΟ ΓΡΑΦΗΜΑ ΜΕ ΠΑΤΗΜΑ (αξιολόγηση «πιο απλό», 29/11/2026).
            Γράφημα, λεζάντα και λίστα πέντε γραμμών σε κάθε άνοιγμα της πρώτης
            οθόνης. Μένει η απάντηση (ο δυσκολότερος μήνας και το καθαρό του,
            από το ίδιο `tightest`) και όλα τα άλλα ανοίγουν από εδώ. */}
        <h2 className="fc-title-row">
          <button type="button" className="po-row-btn" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(o => !o)}>
            <span className="po-disclosure-title">{tight ? (byOut ? (F ? F.titleOut : 'Οι επόμενες χρεώσεις') : (F ? F.title : 'Δυσκολότερος μήνας')) : (F ? F.titleNone : 'Οι επόμενοι 12 μήνες')}</span>
            {tight && <span className="po-disclosure-meta">{mShort(tight.month - 1)} {tight.year} · {byOut ? feSigned(-outOf(tight)) : feSigned(tight.net)}</span>}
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
        {/* ═══ ΤΟ ΣΥΜΠΕΡΑΣΜΑ ═══════════════════════════════════════════════ */}
        <div className="fc-top">
          <div className="fc-lead">
            <span className="fc-kicker">{tight ? (byOut ? (F ? F.kickerOut : 'Ο μήνας με τις περισσότερες χρεώσεις') : (F ? F.kicker : 'Ο μήνας που μένουν τα λιγότερα')) : (F ? F.kickerNone : 'Οι επόμενοι μήνες')}</span>
            {tight ? (
              <>
                <div className="fc-lead-row">
                  <span className="fc-month">{monthTitle(tight)}</span>
                  <span className="fc-net">{byOut ? feSigned(-outOf(tight)) : feSigned(tight.net)}</span>
                </div>
                <p className="fc-why">
                  {/* Κάθε χρέωση με το ποσό της κολλητά, σε μία ανάγνωση: στη
                      γραμμή που σπάει, το «1/8» και το «132,14€» διαβάζονταν
                      ως δύο αριθμοί χωρίς σχέση. */}
                  {tightest && tightest.drivers.length > 0 && <>{F ? F.together : 'Πέφτουν μαζί: '}{tightest.drivers.map((d, k, a) => (
                    <span key={`${d.kind}-${k}`}>
                      {k > 0 && (k === a.length - 1 ? (F ? F.and : ' και ') : ', ')}
                      {F ? F.lineLabel(d.label) : d.label} <span className="fc-why-amt">{fe(d.amount)}</span>
                    </span>
                  ))}.</>}
                  {tightVacant && (F ? F.vacant : <> Χωρίς ενοίκιο, αν το ακίνητο μείνει κενό μετά τη λήξη της μίσθωσης.</>)}
                </p>
              </>
            ) : (
              <p className="fc-why">{F ? F.onlyIn : 'Μόνο εισροές μέσα στους επόμενους 12 μήνες.'}</p>
            )}
          </div>
          <ul className="fc-legend" aria-label={F ? F.legend : 'Υπόμνημα'}>
            <li><span className="sw sw-in" aria-hidden />{F ? F.in : 'Εισροές'}</li>
            <li><span className="sw sw-out" aria-hidden />{F ? F.out : 'Εκροές'}</li>
            <li><span className="sw sw-exp" aria-hidden />{F ? F.expected : 'Αναμενόμενο'}</li>
            {anyVac && <li><span className="sw sw-vac" aria-hidden />{F ? F.vacancy : 'Πιθανό κενό μετά τη λήξη'}</li>}
            <li><span className="sw-net" aria-hidden />{F ? F.netLine : 'Καθαρό'}</li>
            {/* Το σημάδι του «λείπει» κάτω από τις εκροές μοιάζει με αναμενόμενο ποσό·
                χωρίς δική του γραμμή στο υπόμνημα διαβαζόταν ως τέτοιο. */}
            {months.some(x => x.gaps.some(g => g.kind === 'missing' && g.flow !== 'rent')) && <li><span className="sw sw-miss" aria-hidden />{F ? F.missing : 'Λείπει ποσό'}</li>}
          </ul>
        </div>

        {/* ═══ ΤΟ ΓΡΑΦΗΜΑ ═══════════════════════════════════════════════════
            ΜΙΑ ΕΠΙΛΟΓΗ, ΜΙΑ ΚΛΙΜΑΚΑ (21/10/2026). Εδειχνε δύο «επιλεγμένους»
            μήνες μαζί: περίγραμμα στον πιο σφιχτό και γκρίζο φόντο στον
            επιλεγμένο. Τώρα η επιλογή είναι μία (φόντο και λεπτό περίγραμμα) και
            ο πιο σφιχτός μήνας λέγεται με κουκκίδα κάτω από το όνομά του. Η
            κλίμακα γράφεται αριστερά: πάνω η μεγαλύτερη εισροή, κάτω η μεγαλύτερη
            εκροή, στη μέση το μηδέν. */}
        <figure className="fc-chart" role="img" aria-label={`${summary}${F ? F.chartTail : ' Ο πίνακας κάτω από το γράφημα έχει όλους τους μήνες.'}`}>
          {/* ═══ Η ΛΩΡΙΔΑ ΤΩΝ ΕΤΙΚΕΤΩΝ, ΠΑΝΩ ΑΠΟ ΤΟ ΓΡΑΦΗΜΑ (κύμα 1) ═════════════
              Ο κρίσιμος μήνας και το σήμερα γράφονται ΠΑΝΩ από τις στήλες, σε
              δική τους λωρίδα: μέσα στο γράφημα θα έπεφταν σε στήλες ή στη
              γραμμή του καθαρού. Όταν οι δύο ετικέτες θα ακουμπούσαν, μένει η
              ετικέτα του μήνα· το σήμερα το λέει ήδη η κάθετη γραμμή. */}
          <span aria-hidden />
          <div className="fc-lane" aria-hidden>
            {(!tightest || Math.abs((tightest.index + 0.5) / months.length - todayX) > 0.22) && (
              <span className="fc-lane-lab fc-lane-today" style={{ ['--fc-x' as string]: todayX }}>{F ? F.today : 'Σήμερα'}</span>
            )}
            {tight && tightest && (
              <span className="fc-lane-lab fc-lane-tight" style={{ ['--fc-x' as string]: (tightest.index + 0.5) / months.length }}
                data-edge={tightest.index >= months.length - 2 ? 'end' : tightest.index <= 1 ? 'start' : undefined}>
                {mShort(tight.month - 1)} {byOut ? feSigned(-outOf(tight)) : feSigned(tight.net)}
              </span>
            )}
          </div>
          <div className="fc-scale" aria-hidden>
            {scaleLines.filter(l => labelled.has(l.v)).map(l => (
              <span key={l.v} className="fc-tick" style={{ ['--fc-share' as string]: l.at }}>{l.label}</span>
            ))}
            <span className="fc-tick" style={frac(upRoom, span)}>{feWhole(0)}</span>
          </div>
          <div className="fc-plot" ref={plotRef} onMouseMove={e => hoverAt(e.clientX)} onMouseLeave={() => setHov(null)}>
            {scaleLines.map(l => <span key={l.v} className="fc-grid" style={{ ['--fc-share' as string]: l.at }} aria-hidden />)}
            <span className="fc-axis" style={frac(upRoom, span)} aria-hidden />
            {months.map((x, i) => {
              const vac = vacancyOf(x);
              const missing = x.gaps.some(g => g.kind === 'missing' && g.flow !== 'rent');
              const noIn = x.inActual + x.inExpected === 0;
              return (
                <div key={x.ym} className="fc-col" data-tight={tightest?.index === i ? '' : undefined} data-sel={i === sel ? '' : undefined} data-hov={i === hov && i !== sel ? '' : undefined}>
                  <div className="fc-up" style={frac(upRoom, span)}>
                    {x.inActual > 0 && <span className="fc-bar in" style={frac(x.inActual, upRoom)} />}
                    {x.inExpected > 0 && <span className="fc-bar in exp" style={frac(x.inExpected, upRoom)} />}
                    {vac && noIn && <span className="fc-vac" />}
                  </div>
                  <div className="fc-down" style={frac(maxDown, span)}>
                    {x.outActual > 0 && <span className="fc-bar out" style={frac(x.outActual, maxDown)} />}
                    {x.outExpected > 0 && <span className="fc-bar out exp" style={frac(x.outExpected, maxDown)} />}
                    {missing && <span className="fc-miss" />}
                  </div>
                </div>
              );
            })}
            {/* ═══ Η ΓΡΑΜΜΗ ΤΟΥ ΚΑΘΑΡΟΥ, Η ΣΗΜΕΡΙΝΗ ΗΜΕΡΑ, Ο ΜΗΝΑΣ ΣΤΗ ΘΕΣΗ ΤΟΥ (κύμα 1) ═══
                Οι στήλες έλεγαν εισροές και εκροές· το αποτέλεσμα (καθαρό) έπρεπε
                να το αφαιρέσει το μάτι. Τώρα μια γραμμή το ενώνει μήνα με μήνα, μια
                κάθετη λέει πού είναι το σήμερα και ο κρίσιμος μήνας γράφεται πάνω
                στη στήλη του, όχι μόνο στην κεφαλίδα. */}
            <svg className="fc-netline" viewBox={`0 0 ${months.length * 100} 1000`} preserveAspectRatio="none" aria-hidden>
              <polyline points={months.map((x, i) => `${i * 100 + 50},${Math.round(yOf(x.net) * 1000)}`).join(' ')} />
            </svg>
            {months.map((x, i) => <span key={`n-${x.ym}`} className="fc-netdot" aria-hidden style={{ ['--fc-x' as string]: (i + 0.5) / months.length, ['--fc-y' as string]: yOf(x.net) }} />)}
            <span className="fc-today" aria-hidden style={{ ['--fc-x' as string]: todayX }} />
            {/* Η ΤΙΜΗ ΣΤΟ ΠΕΡΑΣΜΑ ΤΟΥ ΔΕΙΚΤΗ. Ο,τι λέει εδώ το λέει και η
                γραμμή του επιλεγμένου μήνα από κάτω, με πλήκτρα και αφή. */}
            {hov != null && months[hov] && (
              <span className="fc-tip" aria-hidden style={{ ['--fc-share' as string]: Math.min(0.88, Math.max(0.12, (hov + 0.5) / months.length)) }}>
                <span className="fc-tip-m">{monthTitle(months[hov])}</span>
                <span className="fc-tip-v">{F ? F.net(feSigned(months[hov].net)) : `καθαρό ${feSigned(months[hov].net)}`}</span>
              </span>
            )}
          </div>
          <span aria-hidden />
          <div className="fc-labels" aria-hidden>
            {months.map((x, i) => (
              <span key={x.ym} className="fc-lab" data-sel={i === sel ? '' : undefined} data-odd={i % 2 ? '' : undefined}>
                <span className="fc-lab-m">{mShort(x.month - 1)}</span>
                <span className="fc-year">{(i === 0 || x.month === 1) ? x.year : '\u00a0'}</span>
              </span>
            ))}
          </div>
        </figure>
        <p className="fc-source">{F ? F.source(grDate(todayIso())) : `Πηγή: μισθώσεις, δόσεις, λογαριασμοί και διαμονές · ενημέρωση ${grDate(todayIso())}`}</p>

        {/* ═══ Ο ΜΗΝΑΣ ═══════════════════════════════════════════════════════ */}
        <div className="fc-step">
          <IconBtn label={F ? F.prev : 'Προηγούμενος μήνας'} disabled={sel <= 0} onClick={() => setSel(s => Math.max(0, s - 1))}>
            <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </IconBtn>
          <div className="fc-step-mid" aria-live="polite">
            <span className="fc-step-month">{monthTitle(m)}</span>
            {/* ΤΑ ΠΟΣΑ ΤΗΣ ΣΤΗΛΗΣ, ΟΧΙ ΜΟΝΟ ΤΟ ΥΨΟΣ ΤΗΣ. Οι στήλες δεν έγραφαν
                πουθενά τιμή: το διακεκομμένο κουτί ενός κενού μήνα έφτανε ως
                πάνω και διαβαζόταν ως «αναμενόμενο» χωρίς ποσό. Ο επιλεγμένος
                μήνας λέει εισροές και εκροές με την ίδια κλίμακα που ζωγραφίζει. */}
            <span className="fc-step-net">{F ? F.inOut(fe(m.inActual + m.inExpected), fe(m.outActual + m.outExpected)) : `εισροές ${fe(m.inActual + m.inExpected)} · εκροές ${fe(m.outActual + m.outExpected)}`}</span>
            <span className="fc-step-net">{F ? F.net(feSigned(m.net)) : `καθαρό ${feSigned(m.net)}`}</span>
          </div>
          <IconBtn label={F ? F.next : 'Επόμενος μήνας'} disabled={sel >= months.length - 1} onClick={() => setSel(s => Math.min(months.length - 1, s + 1))}>
            <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          </IconBtn>
        </div>
        {m.lines.length === 0 && m.gaps.length === 0 ? (
          <p className="fc-none">{F ? F.none : 'Τίποτα προγραμματισμένο αυτόν τον μήνα.'}</p>
        ) : (
          <ul className="fc-lines">
            {m.lines.map((l, k) => (
              <li key={`${l.kind}-${k}`} className="fc-line">
                <span className={`sw ${l.dir === 'in' ? 'sw-in' : 'sw-out'}${l.certainty === 'expected' ? ' sw-exp-of' : ''}`} aria-hidden />
                <span className="fc-line-body">
                  <span className="fc-line-label">{F ? F.lineLabel(l.label) : l.label}</span>
                  <span className="fc-line-src">
                    {l.date ? `${grDate(l.date)} · ` : ''}{l.source}{l.certainty === 'expected' ? (F ? F.expectedTail : ', αναμενόμενο') : ''}
                  </span>
                </span>
                <span className="fc-line-amt">{signed(l)}</span>
              </li>
            ))}
            {m.gaps.map((g, k) => (
              <li key={`gap-${k}`} className="fc-line is-gap">
                <span className="sw sw-vac" aria-hidden />
                <span className="fc-line-body">
                  <span className="fc-line-label">{g.label}</span>
                  <span className="fc-line-src">{g.hint}</span>
                </span>
                <span className="fc-line-amt fc-line-word">{F?.gap[g.kind] ?? GAP_WORD[g.kind]}</span>
              </li>
            ))}
          </ul>
        )}

        {/* ═══ ΤΙ ΣΗΜΑΙΝΕΙ ΚΑΙ Ο ΠΙΝΑΚΑΣ ═════════════════════════════════ */}
        <div className="fc-foot">
          <LinkBtn onClick={() => setTable(t => !t)}>{table ? (F ? F.hideTable : 'Κρύψε τον πίνακα') : (F ? F.showTable : 'Δες τον πίνακα')}</LinkBtn>
        </div>
        {table && (
          <div className="fc-table-wrap">
            <table className="fc-table">
              <caption className="sr-only">{F ? F.caption : 'Οι επόμενοι 12 μήνες ανά μήνα'}</caption>
              <thead>
                <tr>{(F ? F.cols : ['Μήνας', 'Εισροές', 'Εκροές', 'Καθαρό', 'Σωρευτικά']).map(c => <th key={c} scope="col">{c}</th>)}</tr>
              </thead>
              <tbody>
                {months.map(x => (
                  <tr key={x.ym} data-tight={tightest && months[tightest.index] === x ? '' : undefined}>
                    <th scope="row">{mShort(x.month - 1)} {x.year}{x.gaps.length > 0 ? ' *' : ''}</th>
                    <td>{fe(x.inActual + x.inExpected)}</td>
                    <td>{fe(x.outActual + x.outExpected)}</td>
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
  .fc-title {
    margin: 0; display: inline-flex; align-items: center; gap: 8px; font-family: ${T.font.sans}; font-size: var(--fs-base); font-weight: 600; line-height: 1.3; color: var(--text-secondary);
  }
  .fc-body { padding: 16px 18px 12px; }
  /* Η συμπαγής EmptyState βάζει τη δράση σε σκέτο div: τρία κουμπιά κολλούσαν. */
  .fc-empty-acts { display: flex; flex-wrap: wrap; gap: 8px; }

  .fc-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .fc-lead { min-width: 0; flex: 1 1 320px; }
  .fc-kicker {
    display: block; font-family: ${T.font.sans}; font-size: var(--fs-base); font-weight: 600; line-height: 1.3; color: var(--text-tertiary); margin-bottom: 4px;
  }
  .fc-lead-row { display: flex; align-items: baseline; gap: 4px 12px; flex-wrap: wrap; }
  .fc-month {
    font-family: ${T.font.sans}; font-size: 20px; font-weight: 700; letter-spacing: -0.01em;
    line-height: 1.25; color: var(--text-primary);
  }
  .fc-net {
    font-family: ${T.font.num}; font-size: 20px; font-weight: 600; letter-spacing: -0.01em;
    line-height: 1.25; color: var(--text-primary); font-variant-numeric: tabular-nums; white-space: nowrap;
  }
  .fc-why {
    margin: 6px 0 0; font-family: ${T.font.sans}; font-size: 13px; line-height: 1.55;
    color: var(--text-secondary); text-wrap: pretty; max-width: 62ch;
  }
  .fc-why-amt { font-family: ${T.font.num}; font-weight: 600; color: var(--text-primary); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .fc-legend {
    list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 16px;
    font-family: ${T.font.sans}; font-size: 12px; color: var(--text-secondary);
    flex: 0 1 auto; justify-content: flex-end;
  }
  .fc-legend li { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }

  .sw { display: inline-block; width: 10px; height: 10px; border-radius: ${T.radius.hair}px; flex-shrink: 0; }
  .sw-in { background: color-mix(in srgb, var(--text-primary) 22%, transparent); }
  .sw-out { background: color-mix(in srgb, var(--text-primary) 48%, transparent); }
  /* ΤΟ ΑΝΑΜΕΝΟΜΕΝΟ ΕΙΝΑΙ Η ΙΔΙΑ ΤΙΜΗ, ΠΙΟ ΕΛΑΦΡΙΑ. Διαγράμμιση στο χρώμα της
     σειράς του, όχι διακεκομμένο άδειο κουτί. */
  .sw-exp {
    background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--text-secondary) 55%, transparent) 0 2px, transparent 2px 4px);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-secondary) 45%, transparent);
  }
  .sw-vac, .fc-vac {
    background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--text-tertiary) 40%, transparent) 0 1px, transparent 1px 4px);
    box-shadow: inset 0 0 0 1px var(--text-tertiary);
  }
  .sw-miss { background: transparent; border: 1px dashed var(--text-tertiary); border-top: none; border-radius: ${T.radius.hair}px; }
  .sw-in.sw-exp-of, .sw-out.sw-exp-of { box-shadow: none; }
  .sw-in.sw-exp-of { background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--text-primary) 30%, transparent) 0 1px, transparent 1px 4px); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-primary) 30%, transparent); }
  .sw-out.sw-exp-of { background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--text-primary) 55%, transparent) 0 1px, transparent 1px 4px); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-primary) 45%, transparent); }
  .sw-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); flex-shrink: 0; }
  .sw-net { display: inline-block; width: 14px; height: 2px; border-radius: 1px; background: var(--text-primary); flex-shrink: 0; }
  .fc-netline { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 1; }
  .fc-netline polyline { fill: none; stroke: var(--text-primary); stroke-width: 1.5px; vector-effect: non-scaling-stroke; stroke-linejoin: round; opacity: .85; }
  .fc-netdot {
    position: absolute; z-index: 2; width: 6px; height: 6px; border-radius: 50%; pointer-events: none;
    left: calc(var(--fc-x, 0) * 100%); top: calc(var(--fc-y, 0) * 100%); transform: translate(-50%, -50%);
    background: var(--surface-raised, var(--bg-surface)); box-shadow: inset 0 0 0 1.5px var(--text-primary);
  }
  .fc-today {
    position: absolute; top: 0; bottom: 0; z-index: 1; width: 0; pointer-events: none;
    left: calc(var(--fc-x, 0) * 100%); border-left: 1px dashed var(--accent); opacity: .7;
  }

  .fc-chart {
    margin: 20px 0 0; display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 8px;
  }
  .fc-scale { position: relative; height: 176px; min-width: 40px; }
  .fc-tick {
    position: absolute; right: 0; font-family: ${T.font.num}; font-size: 11px; line-height: 1;
    color: var(--text-tertiary); font-variant-numeric: tabular-nums; white-space: nowrap;
    top: calc(var(--fc-share, 0) * 100%); transform: translateY(-50%);
  }
  .fc-plot {
    position: relative; height: 176px;
    display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 4px;
  }
  .fc-grid { position: absolute; left: 0; right: 0; top: calc(var(--fc-share, 0) * 100%); height: 0; border-top: 1px dotted var(--border-subtle); pointer-events: none; }
  .fc-axis { position: absolute; left: 0; right: 0; top: calc(var(--fc-share, 0) * 100%); height: 1px; background: var(--series-axis); pointer-events: none; }
  .fc-col {
    position: relative; display: flex; flex-direction: column; min-width: 0;
    border-radius: ${T.radius.xs}px; transition: background .16s ${T.ease.standard};
  }
  .fc-col[data-hov] { background: color-mix(in srgb, var(--bg-hover) 60%, transparent); }
  .fc-col[data-sel] { background: var(--bg-hover); box-shadow: inset 0 0 0 1px var(--border-default); }
  .fc-up { height: calc(var(--fc-share, 0) * 100%); display: flex; flex-direction: column-reverse; align-items: center; min-height: 0; }
  .fc-down { height: calc(var(--fc-share, 0) * 100%); display: flex; flex-direction: column; align-items: center; min-height: 0; }
  .fc-bar { display: block; height: calc(var(--fc-share, 0) * 100%); width: min(60%, 24px); flex-shrink: 0; min-height: 2px; }
  /* ΕΝΑ ΣΥΣΤΗΜΑ ΓΡΑΦΗΜΑΤΩΝ (κύμα 1, οδηγίες σχεδίασης): επίπεδα ουδέτερα
     γεμίσματα για το πλαίσιο, το χρώμα μόνο στον μήνα που κρίνεται. */
  .fc-bar.in { background: color-mix(in srgb, var(--text-primary) 22%, transparent); }
  .fc-bar.out { background: color-mix(in srgb, var(--text-primary) 48%, transparent); }
  .fc-col[data-tight] .fc-bar.out { background: var(--accent); }

  /* Το αναμενόμενο: η ίδια τιμή με λεπτή διαγράμμιση, όπως στη σελίδα υποδοχής. */
  .fc-bar.in.exp { background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--text-primary) 30%, transparent) 0 1px, transparent 1px 4px); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-primary) 30%, transparent); }
  .fc-bar.out.exp { background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--text-primary) 55%, transparent) 0 1px, transparent 1px 4px); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-primary) 45%, transparent); }
  .fc-col[data-tight] .fc-bar.out.exp { background: repeating-linear-gradient(135deg, var(--accent) 0 1px, transparent 1px 4px); box-shadow: inset 0 0 0 1px var(--accent); }
  .fc-lane { position: relative; height: 18px; margin-bottom: 4px; }
  .fc-lane-lab {
    position: absolute; bottom: 0; left: calc(var(--fc-x, 0) * 100%); transform: translateX(-50%);
    white-space: nowrap; font-family: ${T.font.num}; font-size: 11px; line-height: 16px;
    font-variant-numeric: tabular-nums; color: var(--text-tertiary);
  }
  .fc-lane-tight { font-weight: 700; color: var(--text-primary); }
  .fc-lane-tight[data-edge='end'] { transform: translateX(calc(-100% + 12px)); }
  .fc-lane-tight[data-edge='start'] { transform: translateX(-12px); }
  .fc-lane-today { font-family: ${T.font.sans}; font-weight: 600; color: var(--accent); transform: translateX(-4px); }
  .fc-source { margin: 8px 0 0; font-family: ${T.font.sans}; font-size: 11px; line-height: 1.4; color: var(--text-tertiary); }
  .fc-vac { display: block; height: 10px; width: min(60%, 24px); flex-shrink: 0; border-radius: ${T.radius.hair}px; }
  .fc-miss {
    display: block; width: min(60%, 24px); height: 10px; margin-top: 2px; flex-shrink: 0;
    border: 1px dashed var(--text-tertiary); border-top: none; border-radius: ${T.radius.hair}px;
  }
  .fc-tip {
    position: absolute; top: 0; left: calc(var(--fc-share, 0.5) * 100%);
    transform: translate(-50%, calc(-100% - 6px)); pointer-events: none;
    display: flex; flex-direction: column; align-items: center; gap: 2px; white-space: nowrap;
    padding: 6px 10px; border-radius: ${T.radius.chip}px; border: 1px solid var(--border-default);
    background: var(--bg-surface); box-shadow: var(--elev-1);
    font-family: ${T.font.sans}; font-size: 11px; color: var(--text-secondary);
  }
  .fc-tip-m { font-weight: 700; color: var(--text-primary); }
  .fc-tip-v { font-family: ${T.font.num}; font-variant-numeric: tabular-nums; }
  .fc-labels {
    display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 4px; margin-top: 8px;
  }
  .fc-lab {
    display: flex; flex-direction: column; align-items: center; min-width: 0;
    font-family: ${T.font.sans}; font-size: 11px; line-height: 1.3; color: var(--text-tertiary);
  }
  .fc-lab[data-sel] { color: var(--text-primary); font-weight: 700; }
  .fc-year { font-size: 11px; color: var(--text-tertiary); font-weight: 400; }
  .fc-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); margin-top: 2px; }

  .fc-step {
    display: grid; grid-template-columns: auto minmax(0, 240px) auto; justify-content: center; align-items: center; gap: 8px;
    margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border-subtle);
  }
  /* Μόνο το κοινό δαχτυλίδι του :focus-visible. Μετά από πάτημα με το ποντίκι
     ή το δάχτυλο δεν μένει κουτί γύρω από το «›». */
  .fc-step :global(.po-ico:focus:not(:focus-visible)) { outline: none; box-shadow: none; }
  .fc-step-mid { display: flex; flex-direction: column; align-items: center; text-align: center; min-width: 0; }
  .fc-step-month { font-family: ${T.font.sans}; font-size: 14px; font-weight: 700; color: var(--text-primary); }
  .fc-step-net { font-family: ${T.font.num}; font-size: 12px; color: var(--text-secondary); font-variant-numeric: tabular-nums; }

  .fc-lines { list-style: none; margin: 8px 0 0; padding: 0; }
  .fc-line {
    display: grid; grid-template-columns: 10px minmax(0, 1fr) auto; align-items: baseline; gap: 12px;
    padding: 8px 0; border-top: 1px solid var(--border-subtle);
  }
  .fc-line:first-child { border-top: none; }
  .fc-line .sw { transform: translateY(1px); }
  .fc-line-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .fc-line-label { font-family: ${T.font.sans}; font-size: 14px; font-weight: 600; line-height: 1.4; color: var(--text-primary); }
  .fc-line-src { font-family: ${T.font.sans}; font-size: 12px; line-height: 1.5; color: var(--text-tertiary); text-wrap: pretty; }
  .fc-line-amt {
    font-family: ${T.font.num}; font-size: 14px; font-weight: 600; color: var(--text-primary);
    font-variant-numeric: tabular-nums; white-space: nowrap; text-align: right;
  }
  .fc-line-word { font-family: ${T.font.sans}; font-weight: 400; font-size: 12px; color: var(--text-tertiary); }
  /* ΣΤΟ ΤΗΛΕΦΩΝΟ Η ΠΗΓΗ ΠΑΙΡΝΕΙ ΟΛΟ ΤΟ ΠΛΑΤΟΣ. Η στήλη του ποσού κρατούσε
     ~90 εικονοστοιχεία σε όλο το ύψος της γραμμής και η πηγή («28/07/2027 ·
     εκτίμηση από τους τελευταίους λογαριασμούς…») έσπαγε σε τρεις σειρές.
     Τίτλος και ποσό στην ίδια σειρά, η πηγή από κάτω ώς τη δεξιά άκρη. */
  @media (max-width: 560px) {
    .fc-line { grid-template-areas: "sw label amt" ". src src"; row-gap: 2px; }
    .fc-line-body { display: contents; }
    .fc-line .sw { grid-area: sw; }
    .fc-line-label { grid-area: label; min-width: 0; }
    .fc-line-src { grid-area: src; }
    .fc-line-amt { grid-area: amt; }
  }
  .fc-none { margin: 8px 0 0; font-family: ${T.font.sans}; font-size: 13px; color: var(--text-tertiary); }

  .fc-foot {
    display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;
    margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border-subtle);
  }
  .fc-note {
    margin: 0; flex: 1 1 320px; min-width: 0; font-family: ${T.font.sans}; font-size: 12px;
    line-height: 1.55; color: var(--text-tertiary); text-wrap: pretty;
  }
  .fc-table-wrap { margin-top: 12px; overflow-x: auto; }
  .fc-table { width: 100%; border-collapse: collapse; font-family: ${T.font.sans}; font-size: 12px; }
  .fc-table th, .fc-table td { padding: 6px 8px; border-top: 1px solid var(--border-subtle); white-space: nowrap; }
  .fc-table thead th {
    border-top: none; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
    color: var(--text-tertiary); text-align: right;
  }
  .fc-table thead th:first-child, .fc-table tbody th { text-align: left; }
  .fc-table tbody th { font-weight: 600; color: var(--text-secondary); }
  .fc-table td { text-align: right; color: var(--text-primary); font-variant-numeric: tabular-nums; font-family: ${T.font.num}; }
  .fc-table tr[data-tight] th, .fc-table tr[data-tight] td { background: var(--accent-soft); }

  @media (prefers-reduced-motion: reduce) { .fc-col { transition: none; } }
  @media (max-width: 620px) {
    .fc-body { padding: 14px 14px 10px; }
    .fc-head { padding: 14px 14px 12px; }
    .fc-plot, .fc-scale { height: 148px; }
    .fc-plot { column-gap: 2px; }
    .fc-chart { column-gap: 6px; }
    .fc-labels { column-gap: 2px; }
    .fc-month, .fc-net { font-size: 18px; }
    .fc-legend { justify-content: flex-start; gap: 4px 12px; }
  }
  /* ΣΤΑ 320 ΔΩΔΕΚΑ ΕΤΙΚΕΤΕΣ ΔΕΝ ΧΩΡΑΝΕ. Κάθε στήλη είναι 20 εικονοστοιχεία και
     «Μαΐ Ιουν Ιουλ» κολλούσαν σε μία λέξη. Μένει κάθε δεύτερος μήνας, ο
     επιλεγμένος πάντα (με κρυμμένους τους γείτονές του, γιατί είναι έντονος) και
     το έτος όπου αλλάζει. */
  /* Με τη στήλη της κλίμακας αριστερά οι δώδεκα ετικέτες κολλούσαν ήδη στα 390. */
  @media (max-width: 420px) {
    .fc-lab[data-odd]:not([data-sel]) .fc-lab-m { visibility: hidden; }
    .fc-lab[data-sel] + .fc-lab .fc-lab-m, .fc-lab:has(+ .fc-lab[data-sel]) .fc-lab-m { visibility: hidden; }
  }
      `}</style>
    </section>
  );
}
