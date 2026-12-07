'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΡΕΥΝΑ, ΜΙΑ ΕΡΩΤΗΣΗ ΑΝΑ ΟΘΟΝΗ
// ─────────────────────────────────────────────────────────────────────────
// Εισαγωγή, έως δέκα οθόνες, ευχαριστώ. Η πρώτη ερώτηση χωρίζει τον
// επισκέπτη σε ομάδα και η διαδρομή (`pathFor` στο lib/erevna/answers.ts)
// αλλάζει ανάλογα: ο ενοικιαστής βλέπει έξι οθόνες, όποιος απαντά «τίποτα
// τον τελευταίο χρόνο» δύο λιγότερες. Η γραμμή προόδου έχει ένα κομμάτι ανά
// οθόνη της ΤΡΕΧΟΥΣΑΣ διαδρομής, οπότε μικραίνει μαζί της.
//
// Οι επιλογές είναι πραγματικά πεδία (radio, checkbox) μέσα σε ετικέτες: Tab,
// βέλη και κενό δουλεύουν χωρίς δικό μας κώδικα και ο αναγνώστης οθόνης τα
// ανακοινώνει σωστά. Στον υπολογιστή, τα ψηφία 1 έως 9 διαλέγουν και το Enter
// προχωρά. Η μονή επιλογή προχωρά μόνη της μετά από ένα σύντομο διάστημα,
// ώστε να φανεί τι πατήθηκε· η πολλαπλή περιμένει το «Συνέχεια».
//
// Με κάθε αλλαγή οθόνης η εστίαση πηγαίνει στον τίτλο της ερώτησης, ώστε ο
// αναγνώστης οθόνης να ξεκινά από την ερώτηση και όχι από το τέλος της σελίδας.
//
// ΤΑ ΠΟΣΑ (έξοδα, «πόσα θα έδινες») έρχονται έτοιμα από τον διακομιστή
// (lib/erevna/money.ts, από το PLANS)· εδώ δεν γράφεται κανένα.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { submitErevna } from './actions';
import { BrandLogo } from '@/components/BrandMark';
import {
  SEGMENTS, FRICTIONS, PROFILE_BY, TASK_BY, TOOLS_BY, HOURS_BY, NONE, STORY_MAX, MAX_QUESTIONS,
  pathFor, textFor, checkSurveyAnswers, isSmallOwner, type Option, type Segment, type Step,
} from '@/lib/erevna/answers';

export interface SurveyWords { gift: string; emailAsk: string; done: string; cta: string; once: string }
export interface SurveyMoney { spend: Option[]; wtp: Option[]; wtpSmall: Option[] }

type Draft = {
  segment: Segment | null;
  profile: string | null;
  lastTask: string | null;
  friction: string | null;
  story: string;
  tools: string[];
  hours: string | null;
  spend: string | null;
  wtp: string | null;
  email: string;
};

const EMPTY: Draft = { segment: null, profile: null, lastTask: null, friction: null, story: '', tools: [], hours: null, spend: null, wtp: null, email: '' };
const ADVANCE_MS = 260;
type Single = 'segment' | 'profile' | 'lastTask' | 'friction' | 'hours' | 'spend' | 'wtp';

type Done = { link: string | null; mailed: boolean; email: string };

export function Survey({ words, money }: { words: SurveyWords; money: SurveyMoney }) {
  // -1 είναι η εισαγωγή· 0 και πάνω, η θέση στην τρέχουσα διαδρομή.
  const [at, setAt] = useState(-1);
  const [d, setD] = useState<Draft>(EMPTY);
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Done | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const first = useRef(true);

  const path = pathFor(d.segment, d.lastTask);
  const step: Step | null = at >= 0 ? path[at] ?? null : null;
  const seg: Segment = d.segment ?? 'long';
  const ownerSeg = seg === 'tenant' ? 'long' : seg;

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [at, done]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const go = useCallback((to: number) => { setError(''); setAt(to); }, []);
  const later = (to: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => go(to), ADVANCE_MS);
  };

  const optionsFor = (s: Step | null): readonly Option[] | null => {
    switch (s) {
      case 'segment': return SEGMENTS;
      case 'profile': return PROFILE_BY[seg];
      case 'lastTask': return TASK_BY[seg];
      case 'friction': return FRICTIONS;
      case 'tools': return TOOLS_BY[ownerSeg];
      case 'hours': return HOURS_BY[ownerSeg];
      case 'spend': return money.spend;
      case 'wtp': return d.segment && d.profile && isSmallOwner(d.segment, d.profile) ? money.wtpSmall : money.wtp;
      default: return null;
    }
  };

  const answered = (s: Step | null): boolean => {
    if (s === null) return false;
    if (s === 'story' || s === 'email') return true;
    if (s === 'tools') return d.tools.length > 0;
    return d[s] !== null;
  };

  async function submit() {
    if (busy) return;
    const on = new Set(path);
    const payload = {
      segment: d.segment, profile: d.profile, lastTask: d.lastTask,
      friction: on.has('friction') ? d.friction : null,
      story: on.has('story') ? d.story : null,
      tools: on.has('tools') ? d.tools : null,
      hours: on.has('hours') ? d.hours : null,
      spend: on.has('spend') ? d.spend : null,
      wtp: on.has('wtp') ? d.wtp : null,
      email: d.email, hp,
    };
    const checked = checkSurveyAnswers(payload);
    if (!checked.ok) { setError(checked.error); return; }
    setBusy(true); setError('');
    try {
      const out = await submitErevna(payload);
      if (!out.ok) { setError(out.error || 'Οι απαντήσεις δεν στάλθηκαν. Δοκίμασε ξανά σε λίγο.'); return; }
      setDone({ link: out.link ?? null, mailed: !!out.mailed, email: checked.value.email ?? '' });
    } catch {
      setError('Δεν υπάρχει σύνδεση. Οι απαντήσεις σου είναι ακόμη εδώ· δοκίμασε ξανά.');
    } finally {
      setBusy(false);
    }
  }

  const canNext = answered(step);
  const last = at === path.length - 1;
  const next = () => { if (!canNext) return; if (last) void submit(); else go(at + 1); };

  const pick = (id: string) => {
    if (!step) return;
    if (step === 'tools') {
      setD(v => ({ ...v, tools: v.tools.includes(id) ? v.tools.filter(x => x !== id) : [...v.tools, id] }));
      return;
    }
    const key = step as Single;
    setD(v => {
      const n = { ...v, [key]: id };
      // Αλλαγή ομάδας: οι επιλογές των επόμενων ερωτήσεων είναι άλλες.
      if (key === 'segment' && v.segment !== id) Object.assign(n, { profile: null, lastTask: null, friction: null, story: '', tools: [], hours: null, wtp: null });
      // Αλλαγή πλήθους ακινήτων: η λίστα του «πόσα θα έδινες» μπορεί να είναι άλλη.
      if (key === 'profile' && v.profile !== id) n.wtp = null;
      // «Τίποτα τον τελευταίο χρόνο»: δεν υπάρχει «εκείνη η φορά».
      if (key === 'lastTask' && id === NONE) Object.assign(n, { friction: null, story: '' });
      return n;
    });
    later(at + 1);
  };

  // Πληκτρολόγιο: ψηφία για επιλογή, Enter για συνέχεια. Οχι μέσα σε πεδίο
  // κειμένου. Ξαναδένεται σε κάθε απόδοση, ώστε να βλέπει την τρέχουσα οθόνη.
  const options = optionsFor(step);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      const typing = t?.tagName === 'TEXTAREA' || (t?.tagName === 'INPUT' && (t as HTMLInputElement).type !== 'radio' && (t as HTMLInputElement).type !== 'checkbox');
      if (e.key === 'Enter' && !typing && at >= 0 && t?.tagName !== 'BUTTON' && t?.tagName !== 'A') { e.preventDefault(); next(); return; }
      if (typing || !options) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= options.length) { e.preventDefault(); pick(options[n - 1].id); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const total = path.length;
  const filled = done ? total : Math.max(0, at);
  const q = step && step !== 'email' ? textFor(step, seg) : null;
  const selected = (s: Step): string[] => (s === 'tools' ? d.tools : s === 'story' || s === 'email' ? [] : d[s] ? [d[s] as string] : []);

  return (
    <div className="ev">
      <style>{CSS}</style>
      <header className="ev-top">
        <div className="ev-top-in">
          <Link href="/" className="lp-link" aria-label="PROPERWISE, αρχική" style={{ display: 'flex', textDecoration: 'none', color: 'var(--text-primary)' }}>
            <BrandLogo />
          </Link>
          {at >= 0 && !done && <span className="ev-count" aria-hidden="true">{at + 1} / {total}</span>}
        </div>
        {at >= 0 && (
          <div className="ev-bar" role="progressbar" aria-label="Πρόοδος της έρευνας" aria-valuemin={0} aria-valuemax={total} aria-valuenow={filled}
            aria-valuetext={done ? 'Ολοκληρώθηκε' : `Ερώτηση ${at + 1} από ${total}`}>
            {path.map((s, i) => <span key={`${s}-${i}`} className={i < filled ? 'is-done' : i === at && !done ? 'is-now' : ''} />)}
          </div>
        )}
      </header>

      <main className="ev-main" id="main">
        {done ? (
          <section className="ev-card" key="done">
            <div className="ev-tick" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            <h1 className="ev-q" tabIndex={-1} ref={heading}>Ευχαριστούμε.</h1>
            <p className="ev-lede">Οι απαντήσεις σου καταγράφηκαν. Τις διαβάζουμε μία μία πριν αποφασίσουμε τι θα φτιάξουμε.</p>
            {done.link && <>
              <p className="ev-lede">{words.done}</p>
              <a className="ev-btn ev-btn-wide" href={done.link}>{words.cta}<Arrow /></a>
              <p className="ev-fine" style={{ marginTop: 14 }}>
                {words.once}
                {done.mailed && <> Σου στείλαμε τον σύνδεσμο και στο <strong>{done.email}</strong>.</>}
              </p>
            </>}
            <p className="ev-fine" style={{ marginTop: 28 }}><Link href="/" className="ev-link">Πίσω στην αρχική</Link></p>
          </section>
        ) : at < 0 ? (
          <section className="ev-card" key="intro">
            <p className="ev-eyebrow">Έρευνα ιδιοκτητών · 3&nbsp;λεπτά</p>
            <h1 className="ev-q ev-hero" tabIndex={-1} ref={heading}>Πες μας τι σε δυσκολεύει με τα ακίνητά σου.</h1>
            <p className="ev-lede">Ρωτάμε τι έγινε, όχι τι θα ήθελες. Έως {MAX_QUESTIONS} σύντομες ερωτήσεις. Από τις απαντήσεις αποφασίζουμε τι θα φτιάξουμε.</p>
            <div className="ev-gift">
              <Gift />
              <span>{words.gift}</span>
            </div>
            <button type="button" className="ev-btn ev-btn-wide" onClick={() => go(0)}>Ξεκίνα<Arrow /></button>
            <p className="ev-fine" style={{ marginTop: 14 }}>Χωρίς λογαριασμό. Το email στο τέλος είναι προαιρετικό.</p>
          </section>
        ) : (
          <section className="ev-card" key={`${step}-${at}`}>
            {step === 'story' && q && <>
              <h1 className="ev-q" tabIndex={-1} ref={heading}><label htmlFor="ev-story">{q.title}</label></h1>
              <p className="ev-hint" id="ev-story-hint">{q.hint}</p>
              <textarea id="ev-story" className="ev-field ev-area" aria-describedby="ev-story-hint" maxLength={STORY_MAX} value={d.story}
                onChange={e => setD(v => ({ ...v, story: e.target.value }))} />
              {d.story.length > STORY_MAX * 0.8 && <p className="ev-fine" aria-live="polite">{STORY_MAX - d.story.length} χαρακτήρες ακόμη</p>}
            </>}
            {step === 'email' && <form onSubmit={e => { e.preventDefault(); next(); }} noValidate>
              <h1 className="ev-q" tabIndex={-1} ref={heading}><label htmlFor="ev-email">{words.emailAsk}</label></h1>
              <p className="ev-hint" id="ev-email-hint">Προαιρετικό. Θα σου στείλουμε μόνο τον σύνδεσμο, μία φορά.</p>
              <input id="ev-email" className="ev-field" type="email" inputMode="email" autoComplete="email" spellCheck={false}
                aria-describedby="ev-email-hint ev-consent" placeholder="το email σου" value={d.email}
                onChange={e => setD(v => ({ ...v, email: e.target.value }))} />
              {/* Παγίδα για ρομπότ: άνθρωπος δεν τη βλέπει, ούτε τη φτάνει με Tab. */}
              <div className="ev-hp" aria-hidden="true">
                <label>Ιστότοπος<input tabIndex={-1} autoComplete="off" value={hp} onChange={e => setHp(e.target.value)} /></label>
              </div>
              <p className="ev-fine" id="ev-consent" style={{ marginTop: 14 }}>
                Κρατάμε μόνο τις απαντήσεις σου. Το email το χρησιμοποιούμε μία φορά για να σου στείλουμε τον σύνδεσμο και δεν το αποθηκεύουμε.
                {' '}Περισσότερα στην <Link href="/privacy" className="ev-link" target="_blank" rel="noopener noreferrer">Πολιτική απορρήτου</Link>.
              </p>
              <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
            </form>}
            {step && q && options && (
              <Choice title={q.title} hint={q.hint} name={step} options={options} type={step === 'tools' ? 'checkbox' : 'radio'}
                selected={selected(step)} onPick={pick} heading={heading} />
            )}

            {error && <p className="ev-error" role="alert">{error}</p>}

            <div className="ev-actions">
              <button type="button" className="ev-ghost" onClick={() => go(at - 1)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Πίσω
              </button>
              {last ? (
                <button type="button" className="ev-btn" onClick={next} disabled={busy} aria-busy={busy}>
                  {busy ? 'Αποστολή…' : d.email.trim() ? 'Αποστολή' : 'Αποστολή χωρίς email'}
                </button>
              ) : (
                <button type="button" className="ev-btn" onClick={next} disabled={!canNext}>
                  {step === 'story' && !d.story.trim() ? 'Παράλειψη' : 'Συνέχεια'}<Arrow />
                </button>
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="ev-foot">
        PROPERWISE · <Link href="/privacy" className="ev-link">Απόρρητο</Link>
      </footer>
    </div>
  );
}

function Choice({ title, hint, name, options, type, selected, onPick, heading }: {
  title: string; hint?: string; name: string; options: readonly Option[]; type: 'radio' | 'checkbox';
  selected: string[]; onPick: (id: string) => void; heading: React.RefObject<HTMLHeadingElement | null>;
}) {
  const hintId = `ev-${name}-hint`;
  return (
    <fieldset className="ev-set" aria-describedby={hint ? hintId : undefined}>
      <legend className="sr-only">{title}</legend>
      <h1 className="ev-q" tabIndex={-1} ref={heading} aria-hidden="true">{title}</h1>
      {hint ? <p className="ev-hint" id={hintId}>{hint}</p> : <div style={{ height: 16 }} />}
      <div className="ev-opts">
        {options.map((o, i) => {
          const on = selected.includes(o.id);
          return (
            <label key={o.id} className={`ev-opt${on ? ' is-on' : ''}`}>
              <input className="sr-only" type={type} name={name} value={o.id} checked={on} onChange={() => onPick(o.id)} />
              <span className={`ev-mark ev-mark-${type}`} aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span className="ev-opt-label">
                {o.label}
                {o.note && <span className="ev-opt-note">{o.note}</span>}
              </span>
              {i < 9 && <kbd className="ev-key" aria-hidden="true">{i + 1}</kbd>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const Arrow = (): ReactNode => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

const Gift = (): ReactNode => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flex: 'none', color: 'var(--accent)' }}>
    <path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8M2 8h20v4H2zM12 21V8M12 8H7.5a2.5 2.5 0 1 1 0-5C11 3 12 8 12 8zM12 8h4.5a2.5 2.5 0 1 0 0-5C13 3 12 8 12 8z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Ενα φύλλο στυλ για όλη τη σελίδα, μόνο με τα χρώματα του globals.css: φωτεινό
// και σκοτεινό θέμα από τις ίδιες μεταβλητές. Χωρίς ετικέτες μέσα (guard-style-tags).
const CSS = `
.ev { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; background: var(--bg-base); color: var(--text-primary); }
.ev-top { position: sticky; top: 0; z-index: 2; background: var(--bg-base); padding-bottom: 2px; }
.ev-top-in { max-width: 640px; margin: 0 auto; height: 60px; padding: 0 var(--pub-gutter, 16px); display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.ev-count { font-size: 13px; font-weight: 500; color: var(--text-tertiary); font-variant-numeric: tabular-nums; }
.ev-bar { display: flex; gap: 4px; max-width: 560px; margin: 0 auto; padding: 0 var(--pub-gutter, 16px); }
.ev-bar > span { flex: 1; height: 3px; border-radius: 2px; background: var(--border-subtle); transition: background-color 320ms cubic-bezier(0.2, 0, 0, 1); }
.ev-bar > span.is-done { background: var(--accent); }
.ev-bar > span.is-now { background: var(--accent-border); }
.ev-main { flex: 1; display: flex; justify-content: center; padding: clamp(28px, 7vh, 72px) var(--pub-gutter, 16px) 32px; }
.ev-card { width: 100%; max-width: 560px; animation: ev-in 360ms cubic-bezier(0.2, 0, 0, 1) both; }
@keyframes ev-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.ev-eyebrow { margin: 0 0 14px; font-size: 13px; font-weight: 600; color: var(--accent); font-variant-numeric: tabular-nums; }
.ev-q { margin: 0 0 10px; font-size: 26px; line-height: 1.2; font-weight: 700; letter-spacing: -0.02em; text-wrap: balance; outline: none; }
.ev-q label { cursor: text; }
.ev-hero { font-size: clamp(30px, 6.4vw, 44px); line-height: 1.1; letter-spacing: -0.03em; margin-bottom: 16px; }
.ev-lede { margin: 0 0 24px; font-size: 17px; line-height: 1.6; color: var(--text-secondary); text-wrap: pretty; }
.ev-hint { margin: 0 0 20px; font-size: 15px; line-height: 1.5; color: var(--text-secondary); }
.ev-set { margin: 0; padding: 0; border: 0; min-width: 0; }
.ev-opts { display: grid; gap: 8px; }
.ev-opt { position: relative; display: flex; align-items: center; gap: 14px; min-height: 56px; padding: 14px 16px; box-sizing: border-box;
  border: 1px solid var(--border-default); border-radius: 14px; background: var(--bg-surface); cursor: pointer;
  font-size: 16px; font-weight: 500; line-height: 1.35; color: var(--text-primary);
  transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease, transform 160ms ease; }
.ev-opt:active { transform: scale(0.99); }
.ev-opt.is-on { border-color: var(--accent); background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); }
.ev-opt:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
.ev-opt-label { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.ev-opt-note { font-size: 14px; font-weight: 400; line-height: 1.4; color: var(--text-secondary); }
.ev-mark { flex: none; width: 22px; height: 22px; box-sizing: border-box; display: grid; place-items: center; border: 1.5px solid var(--border-strong); background: var(--bg-surface); color: transparent; transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease; }
.ev-mark-radio { border-radius: 50%; }
.ev-mark-checkbox { border-radius: 6px; }
.ev-opt.is-on .ev-mark { background: var(--accent); border-color: var(--accent); color: var(--accent-text); }
.ev-key { flex: none; min-width: 22px; padding: 2px 6px; box-sizing: border-box; text-align: center; font: inherit; font-size: 12px; font-weight: 500; color: var(--text-tertiary); border: 1px solid var(--border-subtle); border-radius: 6px; font-variant-numeric: tabular-nums; }
.ev-field { display: block; width: 100%; box-sizing: border-box; padding: 14px 16px; border: 1px solid var(--border-default); border-radius: 14px; background: var(--bg-surface);
  font: inherit; font-size: 16px; line-height: 1.5; color: var(--text-primary); transition: border-color 160ms ease, box-shadow 160ms ease; }
.ev-field::placeholder { color: var(--text-tertiary); }
.ev-field:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.ev-area { min-height: 160px; resize: vertical; }
.ev-hp { position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden; }
.ev-gift { display: flex; gap: 12px; align-items: flex-start; margin: 0 0 28px; padding: 14px 16px; border-radius: 14px; background: var(--accent-soft); border: 1px solid var(--accent-border); font-size: 15px; line-height: 1.5; font-weight: 500; }
.ev-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 28px; }
.ev-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 50px; padding: 0 24px; box-sizing: border-box; border: 0; border-radius: 12px;
  background: var(--accent); color: var(--accent-text); font: inherit; font-size: 16px; font-weight: 600; text-decoration: none; cursor: pointer;
  transition: background-color 160ms ease, transform 160ms ease, opacity 160ms ease; }
.ev-btn:active { transform: scale(0.98); }
.ev-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
.ev-btn-wide { width: 100%; }
.ev-ghost { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 6px 0 0; border: 0; background: none; font: inherit; font-size: 15px; font-weight: 500; color: var(--text-secondary); cursor: pointer; }
.ev-fine { margin: 0; font-size: 13px; line-height: 1.6; color: var(--text-tertiary); text-wrap: pretty; }
.ev-fine strong { color: var(--text-secondary); font-weight: 600; }
.ev-link { color: inherit; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; }
.ev-error { margin: 16px 0 0; padding: 12px 14px; border-radius: 12px; font-size: 14px; line-height: 1.5; color: var(--negative); background: color-mix(in srgb, var(--negative) 9%, transparent); }
.ev-tick { width: 52px; height: 52px; display: grid; place-items: center; margin: 0 0 20px; border-radius: 50%; background: var(--accent-soft); color: var(--accent); }
.ev-foot { padding: 20px var(--pub-gutter, 16px) 28px; text-align: center; font-size: 13px; color: var(--text-tertiary); }
@media (pointer: coarse) { .ev-key { display: none; } }
/* Μόνο με ποντίκι: στην αφή το :hover μένει κολλημένο στην επιλογή που πατήθηκε. */
@media (hover: hover) {
  .ev-opt:hover { border-color: var(--accent-border); }
  .ev-opt.is-on:hover { border-color: var(--accent); }
  .ev-btn:hover { background: var(--accent-hover); }
  .ev-btn:disabled:hover { background: var(--accent); }
  .ev-ghost:hover, .ev-link:hover { color: var(--text-primary); }
}
@media (max-width: 520px) {
  .ev-q { font-size: 23px; }
  .ev-actions { position: sticky; bottom: 0; margin: 20px calc(-1 * var(--pub-gutter, 16px)) 0; padding: 14px var(--pub-gutter, 16px) calc(14px + env(safe-area-inset-bottom)); background: linear-gradient(to top, var(--bg-base) 72%, transparent); }
  .ev-actions .ev-btn { flex: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .ev-card { animation: none; }
  .ev-bar > span, .ev-opt, .ev-btn, .ev-mark { transition: none; }
}
`;
