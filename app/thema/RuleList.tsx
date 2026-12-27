// ═══════════════════════════════════════════════════════════════════════════
// Η ΝΟΜΙΚΗ ΒΑΣΗ: ΚΑΝΟΝΑΣ, ΠΗΓΗ, ΕΛΕΓΧΟΣ (17/11/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο κανόνας με την πηγή του από κάτω και δίπλα η ημέρα που διαβάστηκε. Ήταν
// πίνακας μιας στήλης στα 720, με κάθε κανόνα σε τρεις γραμμές: έξι κανόνες
// έπιαναν μισή οθόνη ύψος. Τώρα λίστα σε δύο στήλες από τα 720 (`.th-rules`),
// μία στο κινητό. Τα στοιχεία από το μητρώο ισχύος (app/thema/rules.ts),
// τίποτα με το χέρι. Server Component.
// ═══════════════════════════════════════════════════════════════════════════
import { grDate } from '@/lib/core/format';
import type { RuleRow } from './rules';

/**
 * Η ημέρα που διαβάστηκε η επίσημη πηγή. Μία διατύπωση για κάθε κανόνα: η σελίδα
 * δεν λέει ποιος τη διάβασε ούτε ότι την έλεγξε δικηγόρος (27/12/2026).
 */
function ReadOn({ r }: { r: RuleRow }) {
  const day = r.checkedAt ?? r.toolReadAt;
  return day ? <>{' · '}<span style={{ whiteSpace: 'nowrap' }}>{'Πηγή διαβασμένη στις '}<time dateTime={day}>{grDate(day)}</time></span></> : null;
}

export function RuleList({ label, rows }: { label: string; rows: readonly RuleRow[] }) {
  return (
    <ul className="th-rules" aria-label={label}>
      {rows.map(r => (
        <li key={r.id}>
          <span style={{ display: 'block', fontSize: 14, lineHeight: 1.4, color: 'var(--text-primary)', fontWeight: 600, textWrap: 'pretty' }}>{r.label}</span>
          <span style={{ display: 'block', marginTop: 4, fontSize: 13, lineHeight: 1.5, color: 'var(--text-tertiary)' }}>
            <a href={r.href} target="_blank" rel="noopener noreferrer" className="lp-link po-tap-inline"
              style={{ color: 'var(--accent)', textDecoration: 'none' }}>{r.source}</a>
            <ReadOn r={r} />
          </span>
        </li>
      ))}
    </ul>
  );
}
