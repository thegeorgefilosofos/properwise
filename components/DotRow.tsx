// ═══════════════════════════════════════════════════════════════════════════
// ΓΡΑΜΜΗ ΣΤΟΙΧΕΙΩΝ «α · β · γ» ΠΟΥ ΣΠΑΕΙ ΜΟΝΟ ΑΝΑΜΕΣΑ ΣΤΑ ΚΟΜΜΑΤΙΑ ΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΕΣΠΑΓΕ (25/12/2026, στα 390). Δύο γραφές της ίδιας γραμμής, δύο λάθη:
//   · Με αδιάσπαστα κενά γύρω από τη «·» (κεφαλίδα οδηγού) η γραμμή έσπαγε
//     ΜΕΣΑ σε κομμάτι: «Ομάδα PROPERWISE · Τελευταία» και από κάτω
//     «ενημέρωση 22/12/2026 · Πηγές».
//   · Με τη «·» κολλημένη στο προηγούμενο κομμάτι (αρχική του ιδιοκτήτη) η
//     γραμμή έκλεινε με σύμβολο: «Περσινό ποσό ·» και από κάτω η δόση.
//
// ΤΙ ΚΑΝΕΙ. Κάθε κομμάτι είναι αδιαίρετη μονάδα και φέρνει τη «·» ΜΠΡΟΣΤΑ του,
// σε κουτί σταθερού πλάτους. Η γραμμή στέκεται ένα τέτοιο πλάτος αριστερότερα
// και κόβεται στην ακμή του περιεχομένου (`.dot-row`, globals.css): η «·» της
// μονάδας που ανοίγει σειρά πέφτει έξω από το κόψιμο και δεν φαίνεται. Ετσι η
// «·» δεν στέκεται ποτέ ούτε στο τέλος ούτε στην αρχή σειράς, σε κάθε πλάτος,
// χωρίς media query και χωρίς JavaScript. Το κείμενο του DOM μένει «α · β · γ».
// ═══════════════════════════════════════════════════════════════════════════
import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';

export default function DotRow({ children, as: Tag = 'span', className }: {
  children: ReactNode; as?: 'span' | 'p' | 'div'; className?: string;
}) {
  const units = Children.toArray(children).filter(c => c !== '' && c != null && typeof c !== 'boolean');
  return (
    <Tag className={className ? `dot-row ${className}` : 'dot-row'}>
      {units.map((u, i) => (
        <span key={i} className="dot-u">{i > 0 && <span className="dot-s">{' · '}</span>}{u}</span>
      ))}
    </Tag>
  );
}

/** Σπάει έτοιμο κείμενο «α · β · γ» σε μονάδες. Ο,τι δεν είναι κείμενο (σύνδεσμος,
 *  έντονα) μένει στη μονάδα όπου γράφτηκε. */
export function dotUnits(children: ReactNode): ReactNode[] {
  const units: ReactNode[][] = [[]];
  const walk = (node: ReactNode): void => Children.toArray(node).forEach(c => {
    if (isValidElement(c) && c.type === Fragment) return walk((c as ReactElement<{ children?: ReactNode }>).props.children);
    if (typeof c !== 'string') { units[units.length - 1].push(c); return; }
    c.split(/\s+·\s+|^·\s+/).forEach((part, i) => { if (i > 0) units.push([]); if (part) units[units.length - 1].push(part); });
  });
  walk(children);
  return units.filter(u => u.length > 0).map((u, i) => <Fragment key={i}>{u.map((x, k) => <Fragment key={k}>{x}</Fragment>)}</Fragment>);
}

export function Dots({ children }: { children: ReactNode }) {
  return <DotRow>{dotUnits(children)}</DotRow>;
}
