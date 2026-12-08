// ═══════════════════════════════════════════════════════════════════════════
// «ΤΕΛΕΥΤΑΙΑ ΕΝΗΜΕΡΩΣΗ · ΠΗΓΗ», ΜΙΑ ΓΡΑΜΜΗ, ΙΔΙΑ ΠΑΝΤΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Το κείμενο βγαίνει από το `asOfLine` του καταλόγου τιμών (lib/facts/prices.ts)·
// εδώ μόνο το σχήμα: μικρά γράμματα, χωρίς πλαίσιο, η πηγή σύνδεσμος όταν έχει
// διεύθυνση. Καθαρό στοιχείο χωρίς κατάσταση, για δημόσιες σελίδες και οθόνες.
// ═══════════════════════════════════════════════════════════════════════════
import { Fragment, type CSSProperties } from 'react';
import { asOfLine, AS_OF_EL, type AsOf, type AsOfCopy } from '@/lib/facts/prices';

const LINK: CSSProperties = { color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 };

/**
 * @param pending Νόμος ή απόφαση που εκκρεμεί για τους ίδιους κανόνες
 *   (`taxLimitPending`, lib/facts/taxLimits). Γράφεται σε δεύτερη γραμμή,
 *   ώστε το «ελεγμένοι» να μη διαβάζεται σαν «τίποτα δεν αλλάζει».
 * @param copy Οι λέξεις σε άλλη γλώσσα (η αγγλική εφαρμογή, `asOf` του
 *   λεξικού shell). Χωρίς αυτό, ελληνικά, ίδια ως το τελευταίο byte.
 */
export function AsOfNote({ fact, style, pending, copy }: { fact: AsOf; style?: CSSProperties; pending?: readonly { title: string; href: string; id?: string }[]; copy?: AsOfCopy | null }) {
  const c = copy ?? AS_OF_EL;
  const line = asOfLine(fact, c);
  const name = c.sourceName(fact);
  const cut = line.lastIndexOf(c.source);
  const head = cut >= 0 ? line.slice(0, cut + c.source.length) : line;
  // Οι πηγές είναι ελληνικές σελίδες (ΦΕΚ, ΑΑΔΕ): στα αγγλικά το λέει ο σύνδεσμος.
  const lang = copy ? 'el' : undefined;
  return (
    <p className="po-asof" style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', lineHeight: 1.5, margin: '8px 0 0', ...style }}>
      {head}
      {cut >= 0 && (fact.url
        ? <a href={fact.url} hrefLang={lang} target="_blank" rel="noopener noreferrer" style={LINK}>{name}</a>
        : name)}
      {pending && pending.length > 0 && (
        // Οι σύνδεσμοι κάθονται απευθείας μέσα στην πρόταση, χωρίς δικό τους
        // περιτύλιγμα: είναι σύνδεσμοι κειμένου και κρίνονται ως τέτοιοι.
        <span style={{ display: 'block', marginTop: 2 }}>
          {c.pending(pending.length)}
          {pending.map((p, i) => (
            <Fragment key={p.title}>{i > 0 && ' · '}<a href={p.href} hrefLang={lang} target="_blank" rel="noopener noreferrer" style={LINK}>{c.pendingTitle(p)}</a></Fragment>
          ))}
        </span>
      )}
    </p>
  );
}
