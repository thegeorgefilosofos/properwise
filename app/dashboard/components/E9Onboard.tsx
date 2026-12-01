'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ: ΑΝΕΒΑΣΕ ΤΟ Ε9, ΤΑ ΥΠΟΛΟΙΠΑ ΑΠΟ ΕΜΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο χρήστης χωρίς ακίνητο βλέπει μία οθόνη: το έντυπο, τίτλο, ένα κουμπί και
// δύο ήσυχα κουμπιά κειμένου. Τέσσερα βήματα, στην ίδια θέση της σελίδας:
//   1. «Βγάλε φωτογραφία ή διάλεξε αρχείο» → διάβασμα (myaadeRead.ts, το ίδιο
//      με το παράθυρο της εισαγωγής).
//   2. Ανάγνωση: το έντυπο με μια ήρεμη σάρωση και τρία σημεία που τσεκάρονται
//      ΜΟΝΟ με ό,τι βρέθηκε στο έγγραφο.
//   3. «Τι κάνει το καθένα;» → τέσσερις επιλογές ανά ακίνητο (lib/myaade/onboard.ts).
//      Πραγματικά κουμπιά με `aria-pressed` (Segmented). ΤΙΠΟΤΑ ΔΕΝ ΓΡΑΦΕΤΑΙ
//      ΠΡΙΝ ΑΠΟ ΤΟ «Συνέχεια».
//   4. Καταχώρηση με το `commitImport` (lib/myaade/commit.ts), ένα «Έτοιμα.»
//      κάτω από το δευτερόλεπτο (παραλείπεται με πάτημα) και η Επισκόπηση του
//      πρώτου ακινήτου.
// «Χωρίς Ε9» ανοίγει τον υπάρχοντα οδηγό. Το όριο του πακέτου ισχύει όπως στη
// μαζική εισαγωγή: όσα δεν χωρούν δεν μπαίνουν και το λέμε σε μία γραμμή.
//
// ΛΙΓΕΣ ΛΕΞΕΙΣ (απόφαση ιδιοκτήτη 01/12/2026). Καμία παράγραφος εξήγησης.
//
// ΟΙ ΔΙΕΥΘΥΝΣΕΙΣ ΜΕΝΟΥΝ ΣΕ ΚΕΦΑΛΑΙΑ, όπως τις τυπώνει η ΑΑΔΕ. Τα πεζά θέλουν
// τόνο που δεν βγαίνει από τα κεφαλαία χωρίς λεξικό («Παραδειγματος» θα ήταν
// ορθογραφικό λάθος): ο ίδιος κανόνας με το `suggestName` (lib/myaade/review.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, Segmented, Card } from '@/components/Theme';
import { notifyError } from '@/components/Toast';
import { useAppEn } from '@/lib/i18n/appEn';
import { MYAADE_ACCEPT, isPhotoFile } from '@/lib/myaade/accept';
import { freeSlots } from '@/lib/myaade/planLimit';
import { ONBOARD_CHOICES, missingPicks, onboardRows, type OnboardPicks, type OnboardChoice } from '@/lib/myaade/onboard';
import type { Draft } from '@/lib/myaade/review';
import { plural } from '@/lib/core/greek';
import { athensToday } from '@/lib/core/time';
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import { MyaadeSteps, Note, MYAADE_CSS } from './MyaadeSteps';
import { InfoDot } from './UIComponents';
import type { Failure } from './myaadeRead';
import type { MyAadeImport } from '@/lib/myaade/types';

const CHOICE_EL: Record<OnboardChoice, string> = { rent_long: 'Το νοικιάζω', rent_short: 'Airbnb', vacant: 'Άδειο', own_use: 'Μένω εγώ' };
/** Τα τρία σημεία της ανάγνωσης. Όχι «ΕΝΦΙΑ»: το Ε9 δεν έχει ποσό ΕΝΦΙΑ και το τσεκάρισμα θα έλεγε ψέματα. */
const FOUND_EL = ['Ακίνητα', 'Τ.μ.', 'Όροφοι'] as const;

/** Πόσο μένει το «Έτοιμα.» πριν από την Επισκόπηση. Κάτω από ένα δευτερόλεπτο. */
const DONE_MS = 800;
/** Το κενό ανάμεσα σε δύο τσεκαρίσματα της ανάγνωσης. */
const TICK_MS = 180;

type Step = 'start' | 'reading' | 'choose' | 'saving' | 'done';

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Το έντυπο: δύο φύλλα από τα tokens της εφαρμογής, χωρίς εικονίδιο. Η σάρωση μόνο στην ανάγνωση. */
function E9Sheet({ scanning }: { scanning?: boolean }) {
  return (
    <div aria-hidden className={scanning ? 'e9o-sheet e9o-scan' : 'e9o-sheet'}>
      <div className="e9o-sheet-back" />
      <div className="e9o-sheet-front">
        <div className="e9o-sheet-tag" />
        <div className="e9o-sheet-lines"><i style={{ width: '78%' }} /><i style={{ width: '56%' }} /></div>
        <div className="e9o-sheet-grid">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
        {scanning && <div className="e9o-sheet-beam" />}
      </div>
    </div>
  );
}

export default function E9Onboard({ userId, limit, onManual, onUpgrade, onDone }: {
  userId: string;
  /** Το όριο ακινήτων του πακέτου (`propertyLimit`). */
  limit: number;
  /** «Χωρίς Ε9»: ο υπάρχων οδηγός. */
  onManual: () => void;
  /** Το υπάρχον παράθυρο αναβάθμισης. */
  onUpgrade: () => void;
  /** Μετά την καταχώρηση: το πρώτο νέο ακίνητο, για την Επισκόπησή του. */
  onDone: (firstId: string) => void | Promise<void>;
}) {
  const E = useAppEn('shell');
  const W = E?.empty.e9 ?? null;
  const supabase = useMemo(() => createClient(), []);
  const inputId = useId();
  const stepsId = useId();
  const reasonId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [step, setStep] = useState<Step>('start');
  const [showSteps, setShowSteps] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [found, setFound] = useState<(boolean | null)[]>([null, null, null]);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [doc, setDoc] = useState<MyAadeImport | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [picks, setPicks] = useState<OnboardPicks>({});
  const [tried, setTried] = useState(false);
  const firstId = useRef<string | null>(null);

  const pickFile = () => document.getElementById(inputId)?.click();

  // ΤΟ ΚΕΝΟ ΤΗΣ ΛΙΣΤΑΣ ΕΙΝΑΙ ΜΕΤΡΗΜΕΝΟ: η οθόνη φαίνεται μόνο όταν τα ακίνητα
  // φόρτωσαν άδεια (page.tsx), οπότε κάθε ακίνητο του εγγράφου είναι νέο.
  const readFile = async (f: File | undefined) => {
    if (!f) return;
    setFailure(null); setPhoto(isPhotoFile(f)); setFound([null, null, null]); setShowSteps(false); setStep('reading');
    // Ο αναλυτής και ο αναγνώστης PDF κατεβαίνουν μόνο τώρα: η κενή οθόνη μένει ελαφριά.
    const [{ readMyaadeFile }, { buildDrafts }] = await Promise.all([import('./myaadeRead'), import('@/lib/myaade/review')]);
    const res = await readMyaadeFile(f, () => {});
    if (!res.ok) { setFailure(res.failure); setStep('start'); return; }
    const rows = buildDrafts(res.doc, [], freeSlots(limit, 0));
    if (!rows.some(r => r.include)) { setFailure({ title: 'Δεν βρήκαμε ακίνητα', hint: 'Ανέβασε το Ε9 από το myAADE.' }); setStep('start'); return; }
    // ΤΑ ΤΣΕΚ ΕΙΝΑΙ ΑΠΟ ΤΟ ΕΓΓΡΑΦΟ: ό,τι δεν βρέθηκε μένει παύλα, ποτέ τσεκ.
    const marks = [true, rows.some(r => r.sqm.trim() !== ''), rows.some(r => r.floor.trim() !== '')];
    if (reducedMotion()) { setFound(marks); await wait(300); }
    else for (let i = 0; i < marks.length; i++) { setFound(m => m.map((v, j) => (j === i ? marks[i] : v))); await wait(TICK_MS); }
    await wait(reducedMotion() ? 0 : 220);
    setDoc(res.doc); setDrafts(rows); setPicks({}); setTried(false); setStep('choose');
  };

  const shown = drafts.filter(d => d.include);
  const leftOut = drafts.filter(d => !d.include && d.overPlan).length;
  const missing = missingPicks(drafts, picks);
  const answered = shown.length - missing.length;

  const save = async () => {
    if (step !== 'choose' || !doc) return;
    if (missing.length) {
      // Το κουμπί φαίνεται ανενεργό· με πληκτρολόγιο ή αναγνώστη οθόνης το
      // πάτημα λέει τι λείπει και πηγαίνει στο πρώτο που θέλει απάντηση.
      setTried(true);
      listRef.current?.querySelector<HTMLElement>(`[data-key="${missing[0]}"] button`)?.focus();
      return;
    }
    setStep('saving');
    const { commitImport } = await import('@/lib/myaade/commit');
    const rows = onboardRows(drafts, picks);
    const act = doc.kind === 'enfia_act' && doc.year && doc.total && doc.total > 0;
    const res = await commitImport(supabase, {
      userId, kind: doc.kind, year: doc.year, total: act ? doc.total : null, foundCount: drafts.length,
      rows, known: [], docDate: doc.issueDate ?? athensToday(),
    });
    if (!res.ok || !res.created.length) {
      setStep('choose');
      notifyError(!res.ok && res.reason === 'daily_limit' ? (W ? W.dailyLimit : 'Πολλές εισαγωγές σήμερα. Δοκίμασε αργότερα.') : (W ? W.failed : 'Δεν αποθηκεύτηκε τίποτα. Δοκίμασε ξανά.'));
      return;
    }
    for (const f of res.failures) notifyError(f);
    void track(supabase, res.created.length >= 2 ? PRODUCT_EVENTS.second_property_added : PRODUCT_EVENTS.property_added, { count: res.created.length });
    firstId.current = res.created[0];
    setStep('done');
  };

  // ── «Έτοιμα.»: κάτω από ένα δευτερόλεπτο, ένα πάτημα το προσπερνά ────────
  const finished = useRef(false);
  const finish = () => {
    if (finished.current || !firstId.current) return;
    finished.current = true;
    void onDone(firstId.current);
  };
  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; });
  useEffect(() => {
    if (step !== 'done') return;
    const t = setTimeout(() => finishRef.current(), DONE_MS);
    return () => clearTimeout(t);
  }, [step]);

  const input = (
    <input id={inputId} type="file" accept={MYAADE_ACCEPT} className="sr-only" tabIndex={-1}
      aria-label={W ? W.fileLabel : 'Το Ε9, σε PDF ή φωτογραφία'}
      onChange={e => { void readFile(e.target.files?.[0]); e.currentTarget.value = ''; }} />
  );
  // Μόνο οι κανόνες: τα σχόλια του MYAADE_CSS είναι ελληνικά και δεν χρειάζεται να φτάσουν στη σελίδα.
  const css = <style>{MYAADE_CSS.replace(/\/\*[\s\S]*?\*\//g, '') + E9O_CSS}</style>;

  // ── 4. «Έτοιμα.» ─────────────────────────────────────────────────────────
  if (step === 'done') {
    return (
      <div className="e9o e9o-center">
        <button type="button" className="e9o-done" onClick={finish}>
          <span className="e9o-done-mark" aria-hidden>
            <svg className="e9o-ic28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path className="e9o-done-path" d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
          <span role="status" style={{ ...TT.h1 }}>{W ? W.done : 'Έτοιμα.'}</span>
        </button>
        {css}
      </div>
    );
  }

  // ── 3. «Τι κάνει το καθένα;» ─────────────────────────────────────────────
  if (step === 'choose' || step === 'saving') {
    const options = ONBOARD_CHOICES.map(k => ({ value: k, label: W ? W.choices[k] : CHOICE_EL[k] }));
    const ready = missing.length === 0;
    return (
      <div className="e9o e9o-choose">
        <div className="e9o-head">
          <h1 className="e9o-title">{W ? W.ask : 'Τι κάνει το καθένα;'}</h1>
          <span aria-live="polite" className="e9o-count">{W ? W.count(answered, shown.length) : `${answered} από ${shown.length}`}</span>
        </div>
        <Card pad="sm" gap={false} style={{ padding: 0, overflow: 'hidden' }}>
          <ul ref={listRef} className="e9o-list">
            {shown.map((d, i) => {
              const title = d.address || (W ? W.untitled(i + 1) : `Ακίνητο ${i + 1}`);
              const meta = W ? W.meta(d.sqm || null, d.floor.trim() || null)
                : [d.sqm ? `${d.sqm} τ.μ.` : null, d.floor.trim() ? `όροφος ${d.floor.trim()}` : null].filter(Boolean).join(' · ');
              return (
                <li key={d.key} data-key={d.key} className="e9o-row">
                  <div className="e9o-row-text">
                    <div className="e9o-addr">{title}</div>
                    {meta && <div className="e9o-meta">{meta}</div>}
                  </div>
                  <Segmented label={title} fill wrap disabled={step === 'saving'} className="e9o-seg"
                    options={options} value={(picks[d.key] ?? '') as OnboardChoice}
                    onChange={v => setPicks(p => ({ ...p, [d.key]: v }))} />
                </li>
              );
            })}
          </ul>
        </Card>
        {leftOut > 0 && Number.isFinite(limit) && (
          <div style={{ marginTop: T.sp.lg }}>
            <Note tone="info" action={{ label: W ? W.plans : 'Δες τα πακέτα', onClick: onUpgrade }}>
              {W ? W.notFit(leftOut) : `${leftOut} ${plural(leftOut, 'δεν χωρά', 'δεν χωρούν')} στο πακέτο σου.`}
            </Note>
          </div>
        )}
        <div className="e9o-actions">
          <span className={ready ? 'e9o-cta' : 'e9o-cta e9o-wait'}>
            <Btn variant="primary" field onClick={() => void save()} disabled={step === 'saving'} describedBy={ready ? undefined : reasonId}>
              {step === 'saving' ? (W ? W.saving : 'Αποθήκευση…') : (W ? W.go : 'Συνέχεια')}
            </Btn>
          </span>
          <p id={reasonId} role="status" aria-live="polite" className={tried && !ready ? 'e9o-reason' : 'sr-only'}>{ready ? '' : (W ? W.missing : 'Διάλεξε για όλα.')}</p>
        </div>
        {css}
      </div>
    );
  }

  // ── 2. Διαβάζεται: το έντυπο, ο τίτλος, τρία σημεία ────────────────────
  if (step === 'reading') {
    const labels = W ? W.found : FOUND_EL;
    return (
      <div className="e9o e9o-center" role="status" aria-live="polite">
        <E9Sheet scanning />
        <h1 className="e9o-title e9o-title-sm">{photo ? (W ? W.readingPhoto : 'Διαβάζω τη φωτογραφία…') : (W ? W.reading : 'Διαβάζω το Ε9…')}</h1>
        <ul className="e9o-found">
          {labels.map((l, i) => (
            <li key={l} data-state={found[i] === null ? 'wait' : found[i] ? 'yes' : 'no'}>
              <span className="e9o-tick" aria-hidden>
                {found[i] === true && <svg className="e9o-ic12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
              </span>
              {l}
            </li>
          ))}
        </ul>
        {css}
      </div>
    );
  }

  // ── 1. Η κενή οθόνη (και η αποτυχία, στο ίδιο σχήμα) ───────────────────
  return (
    <div className="e9o e9o-start">
      {input}
      <E9Sheet />
      {failure ? (
        <>
          <h1 className="e9o-title">
            {W ? W.failTitle : failure.title}
            {!W && failure.info && <InfoDot text={failure.info} />}
          </h1>
          <p className="e9o-sub">{W ? W.failHint : failure.hint}</p>
        </>
      ) : (
        // ΔΥΟ ΠΡΟΤΑΣΕΙΣ, ΔΥΟ ΓΡΑΜΜΕΣ: το `balance` έσπαγε μετά το «Τα» και άφηνε
        // την αρχή της δεύτερης πρότασης στο τέλος της πρώτης γραμμής.
        <h1 className="e9o-title">{(W ? W.title : 'Ανέβασε το Ε9. Τα υπόλοιπα από εμάς.').split(/(?<=\.) /).map(l => <span key={l} className="e9o-line">{l}</span>)}</h1>
      )}
      {showSteps && (
        <div id={stepsId} style={{ marginTop: T.sp.xxl }}>
          <Card pad="sm" gap={false}>
            <MyaadeSteps en={W ? { label: W.stepsLabel, login: W.stepLogin, save: W.stepSave } : undefined} />
          </Card>
        </div>
      )}
      <div className="e9o-actions">
        <span className="e9o-cta">
          <Btn variant="primary" field onClick={pickFile}>{failure ? (W ? W.retry : 'Δοκίμασε άλλο αρχείο') : (W ? W.pick : 'Βγάλε φωτογραφία ή διάλεξε αρχείο')}</Btn>
        </span>
        <div className="e9o-quiet">
          <Btn variant="ghost" onClick={() => setShowSteps(s => !s)} expanded={showSteps} controls={stepsId}>{W ? W.where : 'Πού βρίσκω το Ε9;'}</Btn>
          <Btn variant="ghost" onClick={onManual}>{W ? W.manual : 'Χωρίς Ε9'}</Btn>
        </div>
      </div>
      {css}
    </div>
  );
}

// ═══ ΟΙ ΚΑΝΟΝΕΣ ΤΗΣ ΟΘΟΝΗΣ, ΜΟΝΟ ΜΕ TOKENS ═══════════════════════════════
// Πλέγμα 8: κενά 8/16/24/32/48, πλαϊνό περιθώριο 24 στο τηλέφωνο (16 του
// .app-content και 8 εδώ). Στο τηλέφωνο οι ενέργειες κάθονται στη ζώνη του
// αντίχειρα, καρφωμένες κάτω με το περιθώριο της ασφαλούς περιοχής· στον
// υπολογιστή μένουν στη ροή, κάτω από τον τίτλο.
// Η επιλογή είναι γεμάτο accent με γράμματα on-accent (ίδια ζευγάρια με το
// κύριο κουμπί, που περνούν AA και στα δύο θέματα). Το «ανενεργό» Συνέχεια δεν
// σβήνει με αδιαφάνεια: γίνεται βυθισμένη επιφάνεια με --text-secondary, που
// διαβάζεται (το 50% του κύριου κουμπιού έπεφτε κάτω από 3:1).
// Η σάρωση και τα τσεκ σβήνουν με prefers-reduced-motion.
const E9O_CSS = `
.e9o{width:100%;max-width:440px;margin:0 auto;text-align:left;box-sizing:border-box}
.e9o-choose{max-width:560px}
.e9o-center{display:flex;flex-direction:column;align-items:center;text-align:center}
.e9o-title{font-family:${T.font.sans};font-size:32px;line-height:1.15;font-weight:700;letter-spacing:-0.025em;color:var(--text-primary);margin:0;text-wrap:balance}
.e9o-line{display:block}
.e9o-ic28{inline-size:28px;block-size:28px}
.e9o-ic12{width:12px;height:12px}
.e9o-title-sm{font-size:20px;line-height:1.3;letter-spacing:-0.01em;margin-top:32px}
.e9o-sub{font-family:${T.font.sans};font-size:var(--fs-base);line-height:1.5;color:var(--text-secondary);margin:8px 0 0;text-wrap:balance}
.e9o-actions{margin-top:32px;display:flex;flex-direction:column;gap:8px}
.e9o-cta{display:block;--btn-radius:999px;--btn-h:52px;--btn-fs:15px}
.e9o-quiet{display:flex;justify-content:flex-start;gap:8px;margin-left:-18px}
.e9o-quiet > .po-btn{--btn-fs:14px;min-height:${T.h.lg};font-weight:600 !important}
.e9o-cta.e9o-wait > .po-btn{background:var(--surface-sunken) !important;color:var(--text-secondary) !important;border-color:var(--border-default) !important;opacity:1 !important}
.e9o-reason{margin:0;text-align:center;font-family:${T.font.sans};font-size:var(--fs-xs);color:var(--text-secondary)}
.e9o-head{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:24px}
.e9o-count{flex-shrink:0;font-family:${T.font.sans};font-size:var(--fs-xs);color:var(--text-tertiary);font-variant-numeric:tabular-nums}
.e9o-list{list-style:none;margin:0;padding:0}
.e9o-row{padding:16px;display:flex;flex-direction:column;gap:16px}
.e9o-row + .e9o-row{border-top:1px solid var(--border-subtle)}
.e9o-row-text{display:flex;flex-direction:column;gap:4px;min-width:0}
.e9o-addr{font-family:${T.font.sans};font-size:15px;line-height:20px;font-weight:600;letter-spacing:0.01em;color:var(--text-primary);overflow-wrap:anywhere}
.e9o-meta{font-family:${T.font.sans};font-size:12px;line-height:16px;color:var(--text-tertiary);font-variant-numeric:tabular-nums}
.po-segmented.e9o-seg > .po-chip[aria-pressed="true"]{background:var(--accent);color:var(--accent-text);box-shadow:none}
@media (hover:hover){.po-segmented.e9o-seg > .po-chip[aria-pressed="true"]:hover:not(:disabled){color:var(--accent-text)}}
.e9o-found{list-style:none;margin:16px 0 0;padding:0;display:flex;gap:24px;justify-content:center;font-family:${T.font.sans};font-size:var(--fs-note);color:var(--text-secondary)}
.e9o-found > li{display:inline-flex;align-items:center;gap:8px;transition:color .2s}
.e9o-found > li[data-state="yes"]{color:var(--text-primary)}
.e9o-tick{width:18px;height:18px;border-radius:999px;box-sizing:border-box;border:1.5px solid var(--border-default);display:inline-flex;align-items:center;justify-content:center;transition:background-color .2s,border-color .2s,transform .2s}
.e9o-found > li[data-state="yes"] .e9o-tick{background:var(--accent);border-color:var(--accent);color:var(--accent-text);transform:scale(1)}
.e9o-found > li[data-state="no"] .e9o-tick{border-style:dashed}
.e9o-sheet{position:relative;width:112px;height:136px;margin:0 0 32px 8px}
.e9o-center .e9o-sheet{margin:0 auto}
.e9o-sheet-back,.e9o-sheet-front{position:absolute;inset:0;border-radius:12px;box-sizing:border-box}
.e9o-sheet-back{background:var(--surface-sunken);border:1px solid var(--border-subtle);transform:rotate(7deg) translate(10px,4px)}
.e9o-sheet-front{background:var(--surface-raised);border:1px solid var(--border-raised);box-shadow:var(--elev-2);transform:rotate(-4deg);padding:16px 14px;overflow:hidden;display:flex;flex-direction:column;gap:12px}
.e9o-sheet-tag{align-self:flex-start;padding:2px 8px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font:700 12px/16px ${T.font.sans};letter-spacing:0.02em}
.e9o-sheet-tag::after{content:"E9"}
.e9o-sheet-lines{display:flex;flex-direction:column;gap:6px}
.e9o-sheet-lines > i,.e9o-sheet-grid > i{display:block;height:6px;border-radius:999px;background:var(--border-subtle)}
.e9o-sheet-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px 8px;margin-top:auto}
.e9o-sheet-grid > i{height:8px;border-radius:3px}
.e9o-sheet-beam{position:absolute;left:0;right:0;top:-40%;block-size:40%;background:linear-gradient(to bottom,transparent,color-mix(in srgb,var(--accent) 16%,transparent) 70%,color-mix(in srgb,var(--accent) 45%,transparent));border-bottom:1.5px solid var(--accent);animation:e9o-beam 1.8s cubic-bezier(.45,0,.55,1) infinite}
@keyframes e9o-beam{from{transform:translateY(0)}to{transform:translateY(350%)}}
.e9o-done{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:16px;padding:24px;border-radius:14px}
.e9o-done:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.e9o-done-mark{width:64px;height:64px;border-radius:999px;background:var(--accent);color:var(--accent-text);display:flex;align-items:center;justify-content:center;animation:e9o-pop .32s cubic-bezier(.2,.9,.3,1.2) both}
.e9o-done-path{stroke-dasharray:24;stroke-dashoffset:24;animation:e9o-draw .3s .12s ease-out forwards}
@keyframes e9o-pop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes e9o-draw{to{stroke-dashoffset:0}}
@media (prefers-reduced-motion: reduce){
  .e9o-sheet-beam{animation:none;top:auto;bottom:0;block-size:30%}
  .e9o-done-mark{animation:none}
  .e9o-done-path{animation:none;stroke-dashoffset:0}
  .e9o-found > li,.e9o-tick{transition:none}
}
@media (max-width:640px){
  .e9o{padding:0 8px}
  .e9o-start{display:flex;flex-direction:column;justify-content:flex-end;min-height:calc(100dvh - 160px);padding-top:48px;padding-bottom:168px}
  .e9o-quiet{justify-content:center;margin-left:0}
  .e9o-choose{padding-top:8px;padding-bottom:128px}
  .e9o-title{font-size:30px}
.e9o-title-sm{font-size:20px}
  .e9o-start .e9o-actions,.e9o-choose .e9o-actions{position:fixed;left:0;right:0;bottom:0;z-index:5;margin:0;padding:16px 24px calc(8px + env(safe-area-inset-bottom,0px));background:linear-gradient(to bottom,color-mix(in srgb,var(--bg-base) 0%,transparent),var(--bg-base) 16px)}
  .e9o-choose .e9o-actions{padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))}
}
`;
