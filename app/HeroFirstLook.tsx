'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΡΩΤΗ ΜΑΤΙΑ ΣΤΟ HERO (πρώτη επαφή, 23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΔΙΟΡΘΩΝΕΙ. Το κουμπί του hero οδηγούσε στην εγγραφή πριν ο επισκέπτης δει
// οτιδήποτε δικό του. Τώρα γράφει ένα πράγμα, πόσο ενοίκιο παίρνει τον μήνα,
// και βλέπει αμέσως, για το δικό του σπίτι:
//   · τον φόρο ενοικίων της χρονιάς (lib/home/firstLook.ts, η μηχανή του
//     υπολογιστή φόρου ενοικίων)·
//   · την επόμενη προθεσμία με τις ημέρες που μένουν (lib/tax/greekTaxCalendar.ts)·
//   · πόσο έτοιμος είναι ο φάκελος για τον λογιστή (lib/facts/completeness.ts).
// Από κάτω ΕΝΑ κύριο κουμπί, «Αποθήκευση υπολογισμού», που
// κουβαλά το ενοίκιο στο πρώτο ακίνητο (lib/tools/rentCarry.ts). Το Ε9 μένει
// δεύτερος δρόμος, ως σύνδεσμος.
//
// ΝΗΣΙΔΑ ΠΕΛΑΤΗ, ΜΙΚΡΗ. Λέξεις, προθεσμία και φάκελος έρχονται έτοιμα από τον
// διακομιστή. Εδώ τρέχει μόνο ο φόρος, από τη μηχανή που φορτώνει ήδη η κάρτα
// της αρχικής (app/HomeDemo.tsx): κοινό κομμάτι, κανένα νέο βάρος.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import { fmtFor } from '@/lib/core/format';
import { parseAmount } from '@/lib/core/greek';
import { firstLookTax, type FirstLookFacts } from '@/lib/home/firstLook';
import type { FirstLookWords } from './firstLookWords';
import { rentSignupHref, rentValue } from '@/lib/tools/rentCarry';
import { withSignupEntry } from '@/lib/analytics/signupEntry';
import { setHeroRent, subscribeHeroRent, heroRent } from './heroRent';

/** Το ενοίκιο που γράφτηκε, ως αριθμός που αξίζει να ταξιδέψει, ή `null`. */
const monthlyOf = (s: string): number | null => rentValue(parseAmount(s));

/** Ο σύνδεσμος του κύριου κουμπιού: η εγγραφή στη γλώσσα της σελίδας, με το ενοίκιο. */
const ctaHref = (signup: string, monthly: number | null) =>
  withSignupEntry(rentSignupHref(monthly).replace(/^\/signup/, signup), 'home');

/**
 * Το ίδιο κουμπί αλλού στη σελίδα (το κολλημένο του κινητού): οδηγεί στην
 * εγγραφή με το ενοίκιο που γράφτηκε στο hero, αν γράφτηκε.
 */
export function FirstLookCta({ signup, className, saved, plain, children }: {
  signup: string; className: string;
  /** Η λέξη όταν γράφτηκε ενοίκιο («Αποθήκευση υπολογισμού») και η λέξη χωρίς αυτό. */
  saved: string; plain: string; children: ReactNode;
}) {
  const rent = useSyncExternalStore(subscribeHeroRent, heroRent, () => null);
  return <Link href={ctaHref(signup, rent)} className={className}>{rent === null ? plain : saved}{children}</Link>;
}

export function HeroFirstLook({ w, facts, locale, signup }: {
  w: FirstLookWords;
  facts: FirstLookFacts; locale: 'el' | 'en';
  /** Η διαδρομή της εγγραφής στη γλώσσα της σελίδας («/signup» ή «/en/signup»). */
  signup: string;
}) {
  const { fe, fn } = fmtFor(locale);
  const id = useId();
  const [raw, setRaw] = useState('');
  // ΟΣΑ ΓΡΑΦΤΗΚΑΝ ΠΡΙΝ ΖΩΝΤΑΝΕΨΕΙ Η ΣΕΛΙΔΑ ΔΕΝ ΧΑΝΟΝΤΑΙ. Στο αργό κινητό ο
  // επισκέπτης προλαβαίνει να γράψει πριν φτάσει η JavaScript· το πεδίο έχει
  // ήδη το ποσό και η κατάσταση το παίρνει από εκεί, μία φορά.
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => { const v = input.current?.value ?? ''; if (v.trim()) setRaw(r => r || v); });
    return () => cancelAnimationFrame(id);
  }, []);
  const monthly = monthlyOf(raw);
  const tax = monthly === null ? null : firstLookTax(monthly, facts.year);
  const k = monthly === null ? 0 : 1;
  const folder = monthly === null ? facts.folder.empty : facts.folder.withRent;

  // Το κολλημένο κουμπί και η κάρτα πιο κάτω ακούν το ίδιο ενοίκιο.
  useEffect(() => { setHeroRent(monthly); }, [monthly]);
  // Το ποσό ζει όσο η σελίδα: μετά από πλοήγηση μέσα στην εφαρμογή δεν μένει.
  useEffect(() => () => setHeroRent(null), []);

  // Ο αναγνώστης οθόνης ακούει τη σύνοψη όταν σταματήσει η πληκτρολόγηση.
  const [said, setSaid] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setSaid(tax === null ? '' : w.liveTail.replace('{tax}', fe(tax))), tax === null ? 0 : 700);
    return () => clearTimeout(t);
  }, [tax, fe, w.liveTail]);

  // Γράφεται όπως ένα ποσό της σελίδας («1.200», όχι «1200») μόλις φύγει η εστίαση.
  const tidy = () => setRaw(s => { const n = parseAmount(s); return n === null || !s.trim() ? s : fn(n, Number.isInteger(n) ? 0 : 2); });
  const arrow = <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

  return (
    <div className="fl-card" role="group" aria-labelledby={`${id}-l`} data-nohy="">
      <form className="fl-ask" onSubmit={e => { e.preventDefault(); (e.currentTarget.querySelector('input') as HTMLInputElement | null)?.blur(); }}>
        <label id={`${id}-l`} className="fl-label" htmlFor="fl-rent">{w.label}</label>
        <span className="fl-box">
          <input ref={input} id="fl-rent" className="fl-input" inputMode="decimal" autoComplete="off" enterKeyHint="done" maxLength={9}
            placeholder={w.placeholder} value={raw} aria-describedby={`${id}-n`}
            onChange={e => setRaw(e.target.value)} onFocus={e => e.currentTarget.select()} onBlur={tidy} />
          <span className="fl-unit" aria-hidden="true">{w.unit}</span>
        </span>
      </form>

      <dl className="fl-rows" data-on={k ? '' : undefined}>
        <div className="fl-row">
          <dt className="fl-k">{w.tax}</dt>
          <dd className="fl-n">{tax === null ? <span className="fl-wait">{raw.trim() ? w.taxBad : w.taxEmpty}</span> : fe(tax)}</dd>
          <dd className="fl-src">{w.taxSrc}</dd>
        </div>
        {facts.deadline && (
          <div className="fl-row">
            <dt className="fl-k">{w.next}</dt>
            <dd className="fl-n">{w.nextWhen}</dd>
            <dd className="fl-src">{w.nextTitle}</dd>
          </div>
        )}
        <div className="fl-row">
          <dt className="fl-k">{w.folder}</dt>
          <dd className="fl-n">{k ? w.folderOf[1] : <span className="fl-wait">{w.folderOf[0]}</span>}</dd>
          <dd className="fl-src">
            <span className="fl-bar" aria-hidden="true">
              {Array.from({ length: folder.total }, (_, i) => <i key={i} data-done={i < folder.done ? '' : undefined} />)}
            </span>
            {w.folderNote[k]}
          </dd>
        </div>
      </dl>

      <div className="fl-go">
        <Link href={ctaHref(signup, monthly)} className="hm-cta fl-cta"><span className="fl-cta-t">{monthly === null ? w.ctaPlain : w.cta}</span>{arrow}</Link>
      </div>
      <p id={`${id}-n`} className="fl-note"><span>{w.note[0]}</span>{' '}<span>{w.note[1]}</span></p>
      {/* ΟΙ ΑΛΛΕΣ ΔΥΟ ΠΟΡΤΕΣ (26/12/2026). Η κάρτα ρωτά μόνο όποιον εισπράττει ενοίκιο.
          Όποιος μένει στο σπίτι του ή νοικιάζει έβλεπε μια ερώτηση που δεν τον αφορά
          και κανέναν δρόμο. Στη θέση του «Έχεις το Ε9;», που άνοιγε την ίδια εγγραφή
          με το κουμπί από πάνω του. */}
      <ul className="fl-others">
        {w.others.map(([q, href, label]) => <li key={href}>{q}{' '}<Link href={href} className="fl-e9">{label}</Link></li>)}
      </ul>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{said}</p>
    </div>
  );
}
