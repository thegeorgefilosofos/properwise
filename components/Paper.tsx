'use client';
// ═══════════════════════════════════════════════════════════════════════════
// PROPERWISE — Paper.tsx: τα primitives του σχεδιαστικού συστήματος «Χαρτί»
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο ιδιοκτήτης απέρριψε τις οθόνες της εφαρμογής (10/12/2026):
// κάρτες ίδιου βάρους η μία δίπλα στην άλλη, γκρι πάνω σε γκρι, κάθε οθόνη με
// δικά της μεγέθη και κενά. Διάλεξε την κατεύθυνση A «Χαρτί» (11/12/2026) με
// τα δικά μας χρώματα: ενότητες χωρίς κάρτες, ένας κανόνας μελανιού από πάνω,
// ετικέτες σε μικρά αραιά κεφαλαία, ο αριθμός ως τίτλος, μία γραμμή λίστας.
//
// ΕΝΑ ΣΧΗΜΑ ΓΙΑ ΚΑΘΕ ΡΟΛΟ, ΓΡΑΜΜΕΝΟ ΜΙΑ ΦΟΡΑ. Η όψη ζει στις κλάσεις `.ds-*`
// του app/globals.css και οι αριθμοί στο `DS` του components/tokens.ts. Εδώ
// δεν γράφεται κανένα μέγεθος, κενό ή χρώμα: μόνο σημασιολογία (h1/h2,
// section, ul/li, figure) και κλάσεις. Μια οθόνη που περνά στο σύστημα
// συνθέτει αυτά τα κομμάτια και δεν γράφει δικά της μεγέθη· το κρατά ο
// scripts/guard-paper-screens.mjs.
//
//   <Paper>                    το ένα πλάτος και ο ένας ρυθμός ανάμεσα σε ενότητες
//   <PaperHead>                τίτλος σελίδας αριστερά, ενέργειες δεξιά
//   <Section label=…>          κανόνας μελανιού, ετικέτα, προαιρετικό πλήθος/ενέργεια
//   <Label>                    μικρά αραιά κεφαλαία, 11px
//   <Figures>/<Figure>         ετικέτα, μεγάλος αριθμός, μία γραμμή εξήγησης
//   <BigNumber>                ο αριθμός με τη μονάδα μικρότερη δίπλα του
//   <RowList>/<Row>            ετικέτα αριστερά, τιμή δεξιά· όλη η γραμμή πατιέται
//   .ds-objects               το πλέγμα των αντικειμένων: η μόνη κάρτα, ΕΝΑ αντικείμενο που πατιέται
//   <ChartFrame>/<SourceLine>  role="img", περίληψη, πηγή, πίνακας «Δεδομένα»
// ═══════════════════════════════════════════════════════════════════════════
import { Dots } from '@/components/DotRow';
import { useId, type ReactNode } from 'react';
import { Disclosure } from './Theme';
import { FlatCards } from './ThemeCore';
import { DS } from './tokens';

/** Το δοχείο της οθόνης: ένα μέγιστο πλάτος, ίδιο κενό ανάμεσα σε κάθε παιδί. */
export function Paper({ children, className, measure, flatCards }: {
  children: ReactNode; className?: string;
  /** Οθόνη χρημάτων: οι κάρτες των υπο-components γίνονται ενότητες (`.ds-money`). */
  flatCards?: boolean;
  /** «form»: ίδιο αριστερό x με τις σελίδες πλήρους πλάτους, πιο στενό τέλος (Λογαριασμός). */
  measure?: 'form';
}) {
  const cls = ['ds-paper', flatCards && 'ds-money', className].filter(Boolean).join(' ');
  const body = <div className={cls} data-measure={measure}>{children}</div>;
  return flatCards ? <FlatCards.Provider value>{body}</FlatCards.Provider> : body;
}

/** Η κεφαλίδα της σελίδας. Ο τίτλος είναι το h1 της καρτέλας. */
export function PaperHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    // <div>, ΟΧΙ <header>: το δημόσιο πλαίσιο έχει κανόνα `header > div` που στα
    // στενά δίνει 14px εσοχή. Ο τίτλος έφευγε έτσι από την άκρη της σελίδας.
    <div className="ds-head page-head">
      <div className="ds-head-main">
        <h1 className="ds-title page-title">{title}</h1>
        {sub != null && sub !== false && <p className="ds-sub">{sub}</p>}
      </div>
      {actions && <div className="ds-actions">{actions}</div>}
    </div>
  );
}

/** Ετικέτα ενότητας: μικρά αραιά κεφαλαία. Ως επικεφαλίδα, για την πλοήγηση του αναγνώστη οθόνης. */
export function Label({ children, as: As = 'h2', muted, id }: { children: ReactNode; as?: 'h2' | 'h3' | 'span' | 'div'; muted?: boolean; id?: string }) {
  return <As id={id} className="ds-label" data-muted={muted || undefined}>{children}</As>;
}

/**
 * Μία ενότητα: κανόνας μελανιού από πάνω, χωρίς κουτί.
 *
 * `quiet`: ο κανόνας σε hairline αντί για μελάνι, για ενότητα δεύτερου
 * επιπέδου μέσα σε σελίδα με πολλές (π.χ. οι ομάδες μιας λίστας).
 */
export function Section({ label, count, aside, hint, quiet, children, className, id }: {
  label?: ReactNode;
  /** Πλήθος δίπλα στην ετικέτα, σε tabular ψηφία. */
  count?: number | string;
  /** Μία ενέργεια ή μία τιμή δεξιά της ετικέτας, στην ίδια γραμμή βάσης. */
  aside?: ReactNode;
  /** Μία γραμμή εξήγησης κάτω από την ετικέτα. */
  hint?: ReactNode;
  quiet?: boolean;
  children?: ReactNode;
  className?: string;
  id?: string;
}) {
  const auto = useId();
  const labelId = label != null ? `${id ?? auto}-l` : undefined;
  return (
    <section id={id} className={className ? `ds-sec ${className}` : 'ds-sec'} data-quiet={quiet || undefined} aria-labelledby={labelId}>
      {(label != null || aside) && (
        <div className="ds-sec-head">
          {label != null && (
            <Label id={labelId}>
              {label}
              {count != null && <> <span className="ds-count">{count}</span></>}
            </Label>
          )}
          {aside && <div className="ds-sec-aside">{aside}</div>}
          {hint && <p className="ds-sec-hint">{hint}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

/** Ο μεγάλος αριθμός. Η μονάδα («/μήνα», «αντικείμενα») μικρότερη και πιο ανοιχτή. */
export function BigNumber({ value, unit, size = 'kpi' }: { value: ReactNode; unit?: ReactNode; size?: 'kpi' | 'hero' }) {
  return (
    <span className="ds-big" data-size={size === 'hero' ? 'hero' : undefined}>
      {value}{unit != null && <span className="ds-big-unit">{unit}</span>}
    </span>
  );
}

/** Σειρά αριθμών με ίσες στήλες: κάθε στήλη έχει την ίδια αριστερή άκρη και γραμμή βάσης. */
export function Figures({ children, label }: { children: ReactNode; label?: string }) {
  return <div className="ds-figs" role="group" aria-label={label}>{children}</div>;
}

/** Ένας αριθμός με την ετικέτα του από πάνω και μία γραμμή εξήγησης από κάτω. */
export function Figure({ label, value, unit, meta }: { label: string; value: ReactNode; unit?: ReactNode; meta?: ReactNode }) {
  return (
    <div className="ds-fig">
      <Label as="div" muted>{label}</Label>
      <BigNumber value={value} unit={unit} />
      {meta != null && meta !== false && <span className="ds-fig-meta">{meta}</span>}
    </div>
  );
}

/** Η λίστα. Κάθε παιδί είναι ένα <Row>. */
export function RowList({ children, label }: { children: ReactNode; label?: string }) {
  return <ul className="ds-rows" aria-label={label}>{children}</ul>;
}

const Chevron = () => (
  <svg aria-hidden="true" className="ds-row-chev" width={DS.space.s2} height={DS.space.s2} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);

/**
 * Μία γραμμή: ετικέτα αριστερά (με προαιρετική δεύτερη γραμμή), τιμή δεξιά.
 *
 * Με `onClick` ή `href` ΟΛΗ η γραμμή είναι το στοιχείο που πατιέται και παίρνει
 * βέλος στο τέλος. Τα `end` (π.χ. ένα δεύτερο κουμπί) μπαίνουν δεξιά της τιμής
 * και ΔΕΝ πρέπει να είναι κουμπιά όταν η γραμμή είναι ήδη κουμπί: κουμπί μέσα
 * σε κουμπί δεν είναι έγκυρο HTML. Γι' αυτό τότε η γραμμή μένει <div>.
 */
export function Row({ label, meta, value, tone, lead, strong, onClick, href, end, ariaLabel, chevron }: {
  label: ReactNode;
  meta?: ReactNode;
  value?: ReactNode;
  tone?: 'negative' | 'positive' | 'muted';
  /** Μικρό σύμβολο αριστερά (εικονίδιο, αρχικά), κεντραρισμένο με τον τίτλο. */
  lead?: ReactNode;
  strong?: boolean;
  onClick?: () => void;
  href?: string;
  /** Χειριστήρια δεξιά (διακόπτης, κουμπί). Η γραμμή μένει μη πατήσιμη. */
  end?: ReactNode;
  ariaLabel?: string;
  /** Βέλος στο τέλος. Προεπιλογή: όταν η γραμμή πατιέται. */
  chevron?: boolean;
}) {
  const press = !end && (onClick || href);
  const showChev = chevron ?? !!press;
  const body = (
    <>
      {lead != null && <span className="ds-row-lead" aria-hidden="true">{lead}</span>}
      <span className="ds-row-main">
        <span className="ds-row-label" data-strong={strong || undefined}>{label}</span>
        {meta != null && meta !== false && meta !== '' && <span className="ds-row-meta"><Dots>{meta}</Dots></span>}
      </span>
      {(value != null || end || showChev) && (
        <span className="ds-row-end">
          {value != null && <span className="ds-row-value" data-tone={tone}>{value}</span>}
          {end}
          {showChev && <Chevron />}
        </span>
      )}
    </>
  );
  const lp = lead != null || undefined;
  if (press && href) return <li><a className="ds-row" data-lead={lp} href={href} aria-label={ariaLabel}>{body}</a></li>;
  if (press && onClick) return <li><button type="button" className="ds-row" data-lead={lp} onClick={onClick} aria-label={ariaLabel}>{body}</button></li>;
  return <li><div className="ds-row" data-lead={lp}>{body}</div></li>;
}

/** Η γραμμή πηγής κάτω από κάθε διάγραμμα: από πού και πότε. */
export function SourceLine({ children }: { children: ReactNode }) {
  return <p className="ds-source">{children}</p>;
}

/**
 * Το πλαίσιο ενός διαγράμματος: role="img" με περίληψη των τιμών, η πηγή από
 * κάτω και ο πίνακας «Δεδομένα» για όποιον δεν βλέπει ή θέλει τους αριθμούς.
 */
export function ChartFrame({ summary, source, data, dataLabel = 'Δεδομένα', children }: {
  /** Η περίληψη για τον αναγνώστη οθόνης: οι τιμές, όχι η περιγραφή του σχήματος. */
  summary: string;
  source?: ReactNode;
  /** Οι γραμμές του πίνακα: [ετικέτα, τιμή]. */
  data?: readonly (readonly [ReactNode, ReactNode])[];
  dataLabel?: string;
  children: ReactNode;
}) {
  return (
    <figure className="ds-chart">
      <div role="img" aria-label={summary}>{children}</div>
      {source && <SourceLine>{source}</SourceLine>}
      {data && data.length > 0 && (
        <Disclosure summary={dataLabel}>
          <table className="ds-data">
            <tbody>
              {data.map(([k, v], i) => <tr key={i}><th scope="row">{k}</th><td>{v}</td></tr>)}
            </tbody>
          </table>
        </Disclosure>
      )}
    </figure>
  );
}
