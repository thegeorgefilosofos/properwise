'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΖΩΝΤΑΝΟΣ ΥΠΟΛΟΓΙΣΜΟΣ ΤΗΣ ΑΡΧΙΚΗΣ (αισθητική, κύμα 2, 22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο επισκέπτης γράφει τρία πεδία και βλέπει αμέσως ΕΝΦΙΑ, φόρο ενοικίων και
// καθαρά τον χρόνο, ο καθένας με τη γραμμή της πηγής του. Οι αριθμοί έρχονται
// από το lib/tools/homeDemo.ts, δηλαδή από τις ίδιες συναρτήσεις με τους τρεις
// δημόσιους υπολογιστές· κάθε γραμμή οδηγεί στον δικό της με τα ίδια πεδία.
//
// ΝΗΣΙΔΑ ΠΕΛΑΤΗ, ΜΙΚΡΗ. Οι λέξεις φτάνουν έτοιμες από τον διακομιστή
// (app/homeCopy.ts), οπότε εδώ δεν εισάγεται κανένα λεξικό, ούτε το
// billingWords. Η πρώτη απόδοση γίνεται στον διακομιστή με το παράδειγμα:
// οι αριθμοί είναι εκεί από το πρώτο paint, χωρίς μετατόπιση.
//
// ΤΟ ΚΟΥΜΠΙ ΤΗΣ ΕΝΟΤΗΤΑΣ ΠΑΙΡΝΕΙ ΤΑ ΠΕΔΙΑ. Όταν ο επισκέπτης αλλάξει τετραγωνικά
// ή ζώνη, το κουμπί εγγραφής οδηγεί στην εγγραφή με τη συνέχεια του
// υπολογιστή ΕΝΦΙΑ (lib/tools/enfiaCarry.ts): το πρώτο ακίνητο ανοίγει με
// αυτά που μόλις έγραψε. Χωρίς αλλαγή μένει η σκέτη εγγραφή, ώστε το
// παράδειγμα να μη γίνει ποτέ το ακίνητο κάποιου.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import { fmtFor } from '@/lib/core/format';
import { homeDemo, homeDemoLinks, HOME_DEMO_SPEC, type HomeDemoValues } from '@/lib/tools/homeDemo';
import { enfiaSignupHref } from '@/lib/tools/enfiaCarry';
import { SPEC as ENFIA_SPEC } from '@/lib/tools/enfiaSpec';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { parseAmount } from '@/lib/core/greek';
import { heroRent, subscribeHeroRent } from './heroRent';

/** Οι λέξεις της κάρτας, έτοιμες για τη χρονιά και τη γλώσσα (app/homeCopy.ts). */
export interface HomeDemoWords {
  title: string;
  example: string;
  reset: string;
  fields: { tm: readonly [string, string]; zoni: readonly [string, string]; enoikio: readonly [string, string] };
  enfia: string;
  enfiaSrc: string;
  tax: string;
  taxSrc: string;
  net: string;
  /** «Ενοίκια {ποσό} μείον φόρος και ΕΝΦΙΑ», σε δύο κομμάτια γύρω από το ποσό. */
  netSrc: readonly [string, string];
  empty: string;
  note: string;
  /** Η περίληψη που ακούει ο αναγνώστης οθόνης μετά από κάθε αλλαγή. */
  live: readonly [string, string, string];
}

// ── Ο ΣΥΝΔΕΣΜΟΣ ΤΟΥ ΚΟΥΜΠΙΟΥ, ΚΟΙΝΟΣ ΜΕ ΤΗΝ ΚΑΡΤΑ ───────────────────────────
let carried: string | null = null;
const subs = new Set<() => void>();
const setCarried = (h: string | null) => { if (h !== carried) { carried = h; subs.forEach(f => f()); } };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** Το κουμπί της ενότητας: η σκέτη εγγραφή ή, μετά από αλλαγή, η εγγραφή με τα πεδία. */
export function DemoCta({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const h = useSyncExternalStore(subscribe, () => carried, () => null);
  return <Link href={h ?? href} className={className}>{children}</Link>;
}

const reduced = () => typeof window !== 'undefined'
  && (window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce');

/** Ο αριθμός κυλά ως τη νέα τιμή σε ~300ms· με μειωμένη κίνηση αλλάζει αμέσως. */
function useTween(target: number | null): number | null {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const a = from.current;
    from.current = target;
    if (target === null || a === null || reduced()) { setShown(target); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 300);
      const e = 1 - (1 - k) ** 3;
      setShown(k === 1 ? target : a + (target - a) * e);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return shown;
}

const KEYS = ['tm', 'zoni', 'enoikio'] as const;
const amount = (s: string): number => Math.max(0, parseAmount(s) ?? 0);

export function HomeDemo({ words: w, year, locale, carry }: { words: HomeDemoWords; year: number; locale: 'el' | 'en'; carry: boolean }) {
  const { fe, fn } = fmtFor(locale);
  // Τα πεδία γράφονται όπως ένα ποσό της σελίδας («1.400», όχι «1400»): στο
  // πρώτο άνοιγμα και όταν φύγει η εστίαση. Ό,τι διαβάζει ο υπολογισμός είναι
  // ο αριθμός (`parseAmount`, ίδιο με τους υπολογιστές), όχι η γραφή.
  const show = (s: string) => { const n = parseAmount(s); return n === null || !s.trim() ? s : fn(n, Number.isInteger(n) ? 0 : 2); };
  const example = (): HomeDemoValues => ({ tm: show(HOME_DEMO_SPEC.tm), zoni: show(HOME_DEMO_SPEC.zoni), enoikio: show(HOME_DEMO_SPEC.enoikio) });
  const [v, setV] = useState<HomeDemoValues>(example);
  const id = useId();
  const d = useMemo(() => homeDemo(v, year), [v, year]);
  const links = useMemo(() => homeDemoLinks(v, year), [v, year]);
  const edited = KEYS.some(k => amount(v[k]) !== amount(HOME_DEMO_SPEC[k]));
  const enfia = useTween(d.enfia), tax = useTween(d.tax), net = useTween(d.net);

  // ΤΟ ΕΝΟΙΚΙΟ ΤΟΥ HERO (app/HeroFirstLook.tsx): όταν ο επισκέπτης το γράψει
  // εκεί, η κάρτα το βρίσκει γραμμένο. Η σελίδα δεν δείχνει δύο ενοίκια.
  // Η αλλαγή διαβάζεται στην απόδοση (όχι σε effect): ένα πέρασμα, χωρίς δεύτερο.
  const hero = useSyncExternalStore(subscribeHeroRent, heroRent, () => null);
  const [seenHero, setSeenHero] = useState<number | null>(null);
  if (hero !== seenHero) {
    setSeenHero(hero);
    // Σβήστηκε στο hero: η κάρτα γυρνά στο παράδειγμα, όχι στο μισό ποσό.
    if (hero !== null) setV(p => ({ ...p, enoikio: fn(hero, Number.isInteger(hero) ? 0 : 2) }));
    else if (seenHero !== null) setV(p => ({ ...p, enoikio: show(HOME_DEMO_SPEC.enoikio) }));
  }

  // Το κουμπί παίρνει τα πεδία του ΕΝΦΙΑ μόνο όταν άλλαξαν (εξήγηση στην κεφαλίδα).
  useEffect(() => {
    if (!carry) return;
    const tm = String(amount(v.tm)), zoni = String(amount(v.zoni));
    setCarried(tm !== ENFIA_SPEC.tm || zoni !== ENFIA_SPEC.zoni ? withSignupEntry(enfiaSignupHref({ ...ENFIA_SPEC, tm, zoni }), 'home') : null);
  }, [carry, v.tm, v.zoni]);

  // Ο αναγνώστης οθόνης ακούει τα τρία ποσά όταν σταματήσει η πληκτρολόγηση.
  const [said, setSaid] = useState('');
  useEffect(() => {
    if (!edited) return;
    const t = setTimeout(() => setSaid(d.enfia === null || d.net === null ? w.empty
      : `${w.live[0]} ${fe(d.enfia)}, ${w.live[1]} ${fe(d.tax ?? 0)}, ${w.live[2]} ${fe(d.net)}.`), 700);
    return () => clearTimeout(t);
  }, [d, edited, fe, w]);

  const money = (n: number | null) => (n === null ? '' : n < 0 ? `−${fe(-n)}` : fe(n));
  const arrow = <svg className="hd-go" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;

  return (
    <div className="hd-card" role="group" aria-labelledby={`${id}-t`} data-nohy="">
      <div className="hd-head">
        <p id={`${id}-t`} className="hd-title">{w.title}</p>
        {edited
          ? <button type="button" className="hd-reset" onClick={() => setV(example())}>{w.reset}</button>
          : <span className="hd-badge">{w.example}</span>}
      </div>
      <form className="hd-fields" onSubmit={e => e.preventDefault()}>
        {KEYS.map(k => (
          <label key={k} className="hd-field" htmlFor={`${id}-${k}`}>
            <span className="hd-label">{w.fields[k][0]}</span>
            <span className="hd-box">
              <input id={`${id}-${k}`} className="hd-input" inputMode="decimal" autoComplete="off" enterKeyHint="done" maxLength={9}
                value={v[k]} onChange={e => { const x = e.target.value; setV(p => ({ ...p, [k]: x })); }}
                onFocus={e => e.currentTarget.select()} onBlur={() => setV(p => ({ ...p, [k]: show(p[k]) }))} />
              <span className="hd-unit" aria-hidden="true">{w.fields[k][1]}</span>
            </span>
          </label>
        ))}
      </form>
      <div className="hd-rows">
        <a className="hd-row" href={links.enfia}>
          <b className="hd-k">{w.enfia}</b><span className="hd-n">{money(enfia)}</span>
          <small className="hd-src">{d.enfia === null ? w.empty : w.enfiaSrc}</small>{arrow}
        </a>
        <a className="hd-row" href={links.tax}>
          <b className="hd-k">{w.tax}</b><span className="hd-n">{money(tax)}</span>
          <small className="hd-src">{w.taxSrc}</small>{arrow}
        </a>
        <a className="hd-row hd-net" href={links.net}>
          <b className="hd-k">{w.net}</b>
          <small className="hd-src">{w.netSrc[0]}<span className="hd-nb">{fe(d.gross)}</span>{w.netSrc[1]}</small>
          <span className="hd-n">{money(net)}</span>{arrow}
        </a>
      </div>
      <p className="hd-note">{w.note}</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{said}</p>
    </div>
  );
}
