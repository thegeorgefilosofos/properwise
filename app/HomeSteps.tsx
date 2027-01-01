import BrandMark from '@/components/BrandMark';
import { T } from '@/components/tokens';
import { fmtFor, grDate } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import { PRODUCT_NAME } from '@/lib/core/site';
import { e9Line, enfiaStep, enfiaValues, reminderStep } from '@/lib/home/stepFigures';
import type { HomeCopy } from './homeCopy';

// ═══════════════════════════════════════════════════════════════════════════
// ΠΩΣ ΔΟΥΛΕΥΕΙ: ΤΡΙΑ ΒΗΜΑΤΑ ΠΟΥ ΔΕΙΧΝΟΥΝ, ΔΕΝ ΠΕΡΙΓΡΑΦΟΥΝ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ήταν τρεις στήλες «01 · τίτλος · παράγραφος», δηλαδή το πιο γενικό μοτίβο
// σελίδας προϊόντος. Τώρα το ίδιο ακίνητο του παραδείγματος περνά από τα τρία,
// πάνω σε μία λωρίδα χαρτιού σχεδίου (το πλέγμα του hero): η γραμμή του Ε9
// γίνεται ακίνητο, ο ΕΝΦΙΑ του βγαίνει από τους συντελεστές του και φτάνει το
// email της επόμενης δόσης. Κάτω από κάθε μικρογραφία ο τίτλος και μία λεζάντα.
//
// HTML, όχι εικόνα: αλλάζει θέμα με τη σελίδα. Ποσά, ημερομηνίες και λέξεις του
// email από το lib/home/stepFigures.ts (με δοκιμή απέναντι στο πραγματικό email).
// Οι μικρογραφίες είναι εικονογράφηση (`aria-hidden`)· ο τίτλος και η λεζάντα
// μένουν κείμενο.
// ═══════════════════════════════════════════════════════════════════════════

const Down = () => (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
);
const House = () => (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 21V4h10v17M15 9h4v12M8 8h2M8 12h2M8 16h2M3 21h18" /></svg>
);

const mono = { fontFamily: T.font.mono } as const;

export function HomeSteps({ c, year, gl }: { c: HomeCopy; year: number; gl: (t: string) => React.ReactNode }) {
  const s = c.steps, a = s.art, m = a.mail, lang = c.locale === 'en' ? 'en' : 'el';
  const { fe } = fmtFor(c.locale);
  const e9 = e9Line();
  // Η ΔΟΣΗ ΚΑΙ Ο ΦΟΡΟΣ ΕΙΝΑΙ ΤΟΥ ΙΔΙΟΥ ΕΤΟΥΣ (02/01/2027). Οι δόσεις Ιανουαρίου και
  // Φεβρουαρίου ανήκουν στον ΕΝΦΙΑ της προηγούμενης χρονιάς: το βήμα 2 έγραφε «ΕΝΦΙΑ
  // 2027» δίπλα στην 11η δόση του 2026.
  const due = reminderStep(athensToday());
  const enfiaYear = due ? Number(due.date.slice(0, 4)) - (Number(due.date.slice(5, 7)) <= 2 ? 1 : 0) : year;
  const enfia = enfiaStep(enfiaYear);
  const ev = enfiaValues(enfia, lang), rl = a.rows;
  const ledger: [string, string, string | null][] = [
    [rl.sqm, ev.sqm, null], [rl.zoneTax, ev.zoneTax, '×'], [rl.floor, ev.floor, '×'], [rl.age, ev.age, '×'], [rl.facade, ev.facade, '×'],
    ...(ev.reduction ? [[rl.reduction, ev.reduction, null] as [string, string, null]] : []),
  ];
  const e9Vals = [e9.postcode, e9.street, e9.floor, e9.sqm, e9.year];

  const art = [
    // 1. Η γραμμή του Ε9 και το ακίνητο που γίνεται.
    <div key="e9" className="hs-e9">
      <div className="hs-doc">
        <div className="hs-doc-h">{a.e9}</div>
        <div className="hs-doc-g">
          {a.cols.map(k => <span key={k} className="hs-doc-k">{k}</span>)}
          {e9Vals.map((v, i) => <span key={i} className="hs-doc-v" style={mono}>{v}</span>)}
        </div>
      </div>
      <span className="hs-down"><Down /></span>
      <div className="hs-card hs-prop">
        <span className="hs-thumb"><House /></span>
        <span className="hs-prop-t"><b>{c.property.name}</b><span>{c.property.factsShort}</span></span>
        <span className="hs-tag">{a.added}</span>
      </div>
    </div>,
    // 2. Ο ΕΝΦΙΑ: πρώτα η ανάλυση με τις ετικέτες του υπολογιστή, το ποσό στο
    //    τέλος. Το πάνελ πιο πάνω δείχνει ήδη το ποσό· εδώ φαίνεται πώς βγαίνει.
    <div key="enfia" className="hs-card hs-enfia">
      <div className="hs-row"><span className="hc-cap">{c.enfia(enfiaYear)}</span><span className="hc-chip">{c.chips.law}</span></div>
      <dl className="hs-ledger">
        {ledger.map(([k, v, op]) => <div key={k}><dt>{k}</dt><dd style={mono}>{op ? <span className="hs-op">{op}</span> : null}{v}</dd></div>)}
      </dl>
      <div className="hs-n">{fe(enfia.annual)}</div>
    </div>,
    // 3. Το email της υπενθύμισης «σε 7 μέρες».
    <div key="mail" className="hs-card hs-mail">
      <div className="hs-from"><span className="hs-mark"><BrandMark size={14} /></span><b>{PRODUCT_NAME}</b></div>
      <div className="hs-subj">{m.subject}</div>
      <div className="hs-body">
        <div className="hs-eyebrow">{m.eyebrow}</div>
        {due && (
          <div className="hs-line">
            <span className="hs-line-t"><b>{due.title[lang]}</b><span>{m.cat} · {grDate(due.date)}</span></span>
            <span className="hs-line-a"><b>{due.amount != null ? fe(due.amount) : m.noAmount}</b><u>{m.paid}</u></span>
          </div>
        )}
        <span className="hs-btn">{m.cta}</span>
      </div>
      {/* Η υποσημείωση του email (footerNote του buildEmail): η «·» δεμένη με
          αδιάσπαστα κενά, ώστε να μη μείνει ποτέ στην άκρη γραμμής. */}
      <div className="hs-foot">{m.footer.replace(' · ', '\u00A0·\u00A0')}</div>
    </div>,
  ];

  return (
    <ol className="hm-steps hs-flow">
      {s.items.map((x, i) => (
        <li key={x.t}>
          <div className="hs-stage" aria-hidden="true">
            <span className="hs-fig" style={mono}>{String(i + 1).padStart(2, '0')}</span>
            {art[i]}
          </div>
          <h3 className="hm-step-t">{gl(x.t)}</h3>
          <p className="hm-step-d">{gl(x.d)}</p>
        </li>
      ))}
    </ol>
  );
}
