'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΡΕΥΝΑ, ΜΙΑ ΕΡΩΤΗΣΗ ΑΝΑ ΟΘΟΝΗ
// ─────────────────────────────────────────────────────────────────────────
// Εισαγωγή, έξι ερωτήσεις, ευχαριστώ. Οι επιλογές είναι πραγματικά πεδία
// (radio, checkbox) μέσα σε ετικέτες: Tab, βέλη και κενό δουλεύουν χωρίς
// δικό μας κώδικα και ο αναγνώστης οθόνης τα ανακοινώνει σωστά. Στον
// υπολογιστή, τα ψηφία 1 έως 6 διαλέγουν και το Enter προχωρά.
//
// Η μονή επιλογή προχωρά μόνη της μετά από ένα σύντομο διάστημα, ώστε να
// φανεί τι πατήθηκε. Η πολλαπλή περιμένει το «Συνέχεια».
//
// Με κάθε αλλαγή οθόνης η εστίαση πηγαίνει στον τίτλο της ερώτησης, ώστε ο
// αναγνώστης οθόνης να ξεκινά από την ερώτηση και όχι από το τέλος της σελίδας.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandMark';
import {
  PROPERTY_COUNTS, USES, TIME_SINKS, MAX_TIME_SINKS, WISH_MAX, QUESTION_COUNT,
  checkSurveyAnswers, type Option,
} from '@/lib/erevna/answers';

export interface SurveyWords { gift: string; emailAsk: string; done: string; cta: string; once: string }

type Draft = {
  properties: string | null;
  uses: string[];
  timeSinks: string[];
  accountant: boolean | null;
  wish: string;
  email: string;
};

const EMPTY: Draft = { properties: null, uses: [], timeSinks: [], accountant: null, wish: '', email: '' };
const ACCOUNTANT: readonly Option[] = [{ id: 'yes', label: 'Ναι' }, { id: 'no', label: 'Όχι' }];
const ADVANCE_MS = 260;

type Done = { link: string | null; mailed: boolean; email: string };

export function Survey({ words }: { words: SurveyWords }) {
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(EMPTY);
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Done | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step, done]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const go = useCallback((to: number) => { setError(''); setStep(to); }, []);
  const later = (to: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => go(to), ADVANCE_MS);
  };

  const canNext = [
    true,
    d.properties !== null,
    d.uses.length > 0,
    d.timeSinks.length > 0,
    d.accountant !== null,
    true,
    true,
  ][step] ?? false;

  async function submit() {
    if (busy) return;
    const payload = { properties: d.properties, uses: d.uses, timeSinks: d.timeSinks, accountant: d.accountant, wish: d.wish, email: d.email, hp };
    const checked = checkSurveyAnswers(payload);
    if (!checked.ok) { setError(checked.error); return; }
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/erevna', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const out = await res.json().catch(() => null) as { ok?: boolean; link?: string | null; mailed?: boolean; error?: string } | null;
      if (!res.ok || !out?.ok) { setError(out?.error || 'Οι απαντήσεις δεν στάλθηκαν. Δοκίμασε ξανά σε λίγο.'); return; }
      setDone({ link: out.link ?? null, mailed: !!out.mailed, email: checked.value.email ?? '' });
    } catch {
      setError('Δεν υπάρχει σύνδεση. Οι απαντήσεις σου είναι ακόμη εδώ· δοκίμασε ξανά.');
    } finally {
      setBusy(false);
    }
  }

  const next = () => { if (!canNext) return; if (step === QUESTION_COUNT) void submit(); else go(step + 1); };

  const toggle = (list: string[], id: string, max = Infinity) =>
    list.includes(id) ? list.filter(x => x !== id) : list.length >= max ? list : [...list, id];

  const pick = (id: string) => {
    if (step === 1) { setD(v => ({ ...v, properties: id })); later(2); }
    else if (step === 2) setD(v => ({ ...v, uses: toggle(v.uses, id) }));
    else if (step === 3) setD(v => ({ ...v, timeSinks: toggle(v.timeSinks, id, MAX_TIME_SINKS) }));
    else if (step === 4) { setD(v => ({ ...v, accountant: id === 'yes' })); later(5); }
  };

  // Πληκτρολόγιο: ψηφία για επιλογή, Enter για συνέχεια. Οχι μέσα σε πεδίο
  // κειμένου. Ξαναδένεται σε κάθε απόδοση, ώστε να βλέπει την τρέχουσα οθόνη.
  const options = step === 1 ? PROPERTY_COUNTS : step === 2 ? USES : step === 3 ? TIME_SINKS : step === 4 ? ACCOUNTANT : null;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      const typing = t?.tagName === 'TEXTAREA' || (t?.tagName === 'INPUT' && (t as HTMLInputElement).type !== 'radio' && (t as HTMLInputElement).type !== 'checkbox');
      if (e.key === 'Enter' && !typing && step > 0 && t?.tagName !== 'BUTTON' && t?.tagName !== 'A') { e.preventDefault(); next(); return; }
      if (typing || !options) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= options.length) { e.preventDefault(); pick(options[n - 1].id); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const progress = done ? 1 : step / (QUESTION_COUNT + 1);

  return (
    <div className="ev">
      <style>{CSS}</style>
      <header className="ev-top">
        <div className="ev-top-in">
          <Link href="/" className="lp-link" aria-label="PROPERWISE, αρχική" style={{ display: 'flex', textDecoration: 'none', color: 'var(--text-primary)' }}>
            <BrandLogo />
          </Link>
          {step > 0 && !done && <span className="ev-count" aria-hidden="true">{step} / {QUESTION_COUNT}</span>}
        </div>
        <div className="ev-bar" role="progressbar" aria-label="Πρόοδος της έρευνας" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <span style={{ width: `${progress * 100}%` }} />
        </div>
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
        ) : step === 0 ? (
          <section className="ev-card" key="intro">
            <p className="ev-eyebrow">Έρευνα ιδιοκτητών · 2 λεπτά</p>
            <h1 className="ev-q ev-hero" tabIndex={-1} ref={heading}>Πες μας τι σε δυσκολεύει με τα ακίνητά σου.</h1>
            <p className="ev-lede">Έξι σύντομες ερωτήσεις. Οι απαντήσεις σου αποφασίζουν τι θα φτιάξουμε στη συνέχεια.</p>
            <div className="ev-gift">
              <Gift />
              <span>{words.gift}</span>
            </div>
            <button type="button" className="ev-btn ev-btn-wide" onClick={() => go(1)}>Ξεκίνα<Arrow /></button>
            <p className="ev-fine" style={{ marginTop: 14 }}>Χωρίς λογαριασμό. Το email στο τέλος είναι προαιρετικό.</p>
          </section>
        ) : (
          <section className="ev-card" key={step}>
            <p className="ev-step">Ερώτηση {step} από {QUESTION_COUNT}</p>
            {step === 1 && <Choice title="Πόσα ακίνητα έχεις;" name="properties" options={PROPERTY_COUNTS} type="radio" selected={d.properties ? [d.properties] : []} onPick={pick} heading={heading} />}
            {step === 2 && <Choice title="Τι κάνεις με αυτά;" hint="Διάλεξε όσα ισχύουν." name="uses" options={USES} type="checkbox" selected={d.uses} onPick={pick} heading={heading} />}
            {step === 3 && <Choice title="Τι σου τρώει τον περισσότερο χρόνο;" hint={`Διάλεξε έως ${MAX_TIME_SINKS}.`} name="timeSinks" options={TIME_SINKS} type="checkbox" max={MAX_TIME_SINKS} selected={d.timeSinks} onPick={pick} heading={heading} />}
            {step === 4 && <Choice title="Έχεις λογιστή για τα ακίνητα;" name="accountant" options={ACCOUNTANT} type="radio" selected={d.accountant === null ? [] : [d.accountant ? 'yes' : 'no']} onPick={pick} heading={heading} />}
            {step === 5 && <>
              <h1 className="ev-q" tabIndex={-1} ref={heading}><label htmlFor="ev-wish">Τι θα ήθελες να γίνεται μόνο του;</label></h1>
              <p className="ev-hint" id="ev-wish-hint">Προαιρετικό. Μία πρόταση αρκεί.</p>
              <textarea id="ev-wish" className="ev-field ev-area" aria-describedby="ev-wish-hint" maxLength={WISH_MAX} value={d.wish}
                placeholder="π.χ. να μου θυμίζει πότε λήγει κάθε μίσθωση"
                onChange={e => setD(v => ({ ...v, wish: e.target.value }))} />
              {d.wish.length > WISH_MAX * 0.8 && <p className="ev-fine" aria-live="polite">{WISH_MAX - d.wish.length} χαρακτήρες ακόμη</p>}
            </>}
            {step === 6 && <form onSubmit={e => { e.preventDefault(); next(); }} noValidate>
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

            {error && <p className="ev-error" role="alert">{error}</p>}

            <div className="ev-actions">
              <button type="button" className="ev-ghost" onClick={() => go(step - 1)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Πίσω
              </button>
              {step === QUESTION_COUNT ? (
                <button type="button" className="ev-btn" onClick={next} disabled={busy} aria-busy={busy}>
                  {busy ? 'Αποστολή…' : d.email.trim() ? 'Αποστολή' : 'Αποστολή χωρίς email'}
                </button>
              ) : (
                <button type="button" className="ev-btn" onClick={next} disabled={!canNext}>
                  {step === 5 && !d.wish.trim() ? 'Παράλειψη' : 'Συνέχεια'}<Arrow />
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

function Choice({ title, hint, name, options, type, selected, max, onPick, heading }: {
  title: string; hint?: string; name: string; options: readonly Option[]; type: 'radio' | 'checkbox';
  selected: string[]; max?: number; onPick: (id: string) => void; heading: React.RefObject<HTMLHeadingElement | null>;
}) {
  const full = max !== undefined && selected.length >= max;
  const hintId = `ev-${name}-hint`;
  return (
    <fieldset className="ev-set" aria-describedby={hint ? hintId : undefined}>
      <legend className="sr-only">{title}</legend>
      <h1 className="ev-q" tabIndex={-1} ref={heading} aria-hidden="true">{title}</h1>
      {/* Με όριο, η γραμμή μετρά: «Διάλεξες 1 από 2.» μόλις διαλέξει κάτι. */}
      {hint ? <p className="ev-hint" id={hintId} aria-live="polite">{max !== undefined && selected.length > 0 ? `Διάλεξες ${selected.length} από ${max}.` : hint}</p> : <div style={{ height: 16 }} />}
      <div className="ev-opts">
        {options.map((o, i) => {
          const on = selected.includes(o.id);
          const off = full && !on;
          return (
            <label key={o.id} className={`ev-opt${on ? ' is-on' : ''}${off ? ' is-off' : ''}`}>
              <input className="sr-only" type={type} name={name} value={o.id} checked={on} disabled={off}
                onChange={() => onPick(o.id)} />
              <span className={`ev-mark ev-mark-${type}`} aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span className="ev-opt-label">{o.label}</span>
              <kbd className="ev-key" aria-hidden="true">{i + 1}</kbd>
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
.ev-top { position: sticky; top: 0; z-index: 2; background: var(--bg-base); }
.ev-top-in { max-width: 640px; margin: 0 auto; height: 60px; padding: 0 var(--pub-gutter, 16px); display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.ev-count { font-size: 13px; font-weight: 500; color: var(--text-tertiary); font-variant-numeric: tabular-nums; }
.ev-bar { height: 3px; background: var(--border-subtle); }
.ev-bar > span { display: block; height: 100%; background: var(--accent); border-radius: 0 2px 2px 0; transition: width 420ms cubic-bezier(0.2, 0, 0, 1); }
.ev-main { flex: 1; display: flex; justify-content: center; padding: clamp(28px, 9vh, 88px) var(--pub-gutter, 16px) 32px; }
.ev-card { width: 100%; max-width: 560px; animation: ev-in 360ms cubic-bezier(0.2, 0, 0, 1) both; }
@keyframes ev-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.ev-eyebrow, .ev-step { margin: 0 0 14px; font-size: 13px; font-weight: 600; color: var(--accent); font-variant-numeric: tabular-nums; }
.ev-q { margin: 0 0 10px; font-size: 26px; line-height: 1.2; font-weight: 700; letter-spacing: -0.02em; text-wrap: balance; outline: none; }
.ev-q label { cursor: text; }
.ev-hero { font-size: clamp(30px, 6.4vw, 44px); line-height: 1.1; letter-spacing: -0.03em; margin-bottom: 16px; }
.ev-lede { margin: 0 0 24px; font-size: 17px; line-height: 1.6; color: var(--text-secondary); text-wrap: pretty; }
.ev-hint { margin: 0 0 20px; font-size: 15px; line-height: 1.5; color: var(--text-secondary); }
.ev-set { margin: 0; padding: 0; border: 0; min-width: 0; }
.ev-opts { display: grid; gap: 10px; }
.ev-opt { position: relative; display: flex; align-items: center; gap: 14px; min-height: 58px; padding: 14px 16px; box-sizing: border-box;
  border: 1px solid var(--border-default); border-radius: 14px; background: var(--bg-surface); cursor: pointer;
  font-size: 16px; font-weight: 500; line-height: 1.35; color: var(--text-primary);
  transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease, transform 160ms ease, opacity 160ms ease; }
.ev-opt:hover { border-color: var(--accent-border); }
.ev-opt:active { transform: scale(0.99); }
.ev-opt.is-on { border-color: var(--accent); background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); }
.ev-opt.is-off { opacity: 0.45; cursor: not-allowed; }
.ev-opt.is-off:hover { border-color: var(--border-default); }
.ev-opt:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
.ev-opt-label { flex: 1; }
.ev-mark { flex: none; width: 22px; height: 22px; box-sizing: border-box; display: grid; place-items: center; border: 1.5px solid var(--border-strong); background: var(--bg-surface); color: transparent; transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease; }
.ev-mark-radio { border-radius: 50%; }
.ev-mark-checkbox { border-radius: 6px; }
.ev-opt.is-on .ev-mark { background: var(--accent); border-color: var(--accent); color: var(--accent-text); }
.ev-key { flex: none; min-width: 22px; padding: 2px 6px; box-sizing: border-box; text-align: center; font: inherit; font-size: 12px; font-weight: 500; color: var(--text-tertiary); border: 1px solid var(--border-subtle); border-radius: 6px; font-variant-numeric: tabular-nums; }
.ev-field { display: block; width: 100%; box-sizing: border-box; padding: 14px 16px; border: 1px solid var(--border-default); border-radius: 14px; background: var(--bg-surface);
  font: inherit; font-size: 16px; line-height: 1.5; color: var(--text-primary); transition: border-color 160ms ease, box-shadow 160ms ease; }
.ev-field::placeholder { color: var(--text-tertiary); }
.ev-field:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.ev-area { min-height: 132px; resize: vertical; }
.ev-hp { position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden; }
.ev-gift { display: flex; gap: 12px; align-items: flex-start; margin: 0 0 28px; padding: 14px 16px; border-radius: 14px; background: var(--accent-soft); border: 1px solid var(--accent-border); font-size: 15px; line-height: 1.5; font-weight: 500; }
.ev-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 28px; }
.ev-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 50px; padding: 0 24px; box-sizing: border-box; border: 0; border-radius: 12px;
  background: var(--accent); color: var(--accent-text); font: inherit; font-size: 16px; font-weight: 600; text-decoration: none; cursor: pointer;
  transition: background-color 160ms ease, transform 160ms ease, opacity 160ms ease; }
.ev-btn:hover { background: var(--accent-hover); }
.ev-btn:active { transform: scale(0.98); }
.ev-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
.ev-btn:disabled:hover { background: var(--accent); }
.ev-btn-wide { width: 100%; }
.ev-ghost { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 6px 0 0; border: 0; background: none; font: inherit; font-size: 15px; font-weight: 500; color: var(--text-secondary); cursor: pointer; }
.ev-ghost:hover { color: var(--text-primary); }
.ev-fine { margin: 0; font-size: 13px; line-height: 1.6; color: var(--text-tertiary); text-wrap: pretty; }
.ev-fine strong { color: var(--text-secondary); font-weight: 600; }
.ev-link { color: inherit; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; }
.ev-link:hover { color: var(--text-primary); }
.ev-error { margin: 16px 0 0; padding: 12px 14px; border-radius: 12px; font-size: 14px; line-height: 1.5; color: var(--negative); background: color-mix(in srgb, var(--negative) 9%, transparent); }
.ev-tick { width: 52px; height: 52px; display: grid; place-items: center; margin: 0 0 20px; border-radius: 50%; background: var(--accent-soft); color: var(--accent); }
.ev-foot { padding: 20px var(--pub-gutter, 16px) 28px; text-align: center; font-size: 13px; color: var(--text-tertiary); }
@media (pointer: coarse) { .ev-key { display: none; } }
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
