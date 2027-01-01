// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΣΕΙΡΑ ΤΙΜΟΛΟΓΙΟΥ: ΔΥΟ ΓΡΑΜΜΕΣ, ΤΑ ΥΠΟΛΟΙΠΑ ΜΕ ΠΑΤΗΜΑ (01/01/2027)
// ─────────────────────────────────────────────────────────────────────────
// Κάθε τιμολόγιο έγραφε έως οκτώ γραμμές (τιμή, πάγιο, μήνας, όροι, δέσμευση)
// και η τιμή έπεφτε από κάτω. Στο κινητό χωρούσαν τρία στην οθόνη. Τώρα μένουν
// ο πάροχος, το τιμολόγιο και το ποσό· τα γεγονότα και ο σύνδεσμος του παρόχου
// ανοίγουν με το ίδιο το στοιχείο του περιηγητή, χωρίς JavaScript.
// Τη μοιράζονται η δημόσια σύγκριση και η καρτέλα «Ρεύμα».
// ═══════════════════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';
import { T } from '@/components/tokens';

const num = { fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' } as const;

export function TariffRow({ rank, provider, name, tag, amount, under, facts, link, current, best }: {
  rank: number | null;
  provider: string;
  name: string;
  /** «ΤΡΕΧΟΝ» ή «ΚΑΛΥΤΕΡΟ», δίπλα στο όνομα του τιμολογίου. */
  tag?: string;
  amount: string;
  /** Μία σύντομη λέξη ή ποσό κάτω από την τιμή. */
  under: ReactNode;
  facts: ReactNode[];
  link: { href: string; title: string; text: string };
  current?: boolean;
  best?: boolean;
}) {
  return (
    <details>
      <summary className="tariff-sum">
        <span className="tariff-rank" style={{ ...num, fontSize: 12, color: 'var(--text-tertiary)', textAlign: 'right' }}>{rank ?? ''}</span>
        <span className="tariff-name" style={{ fontSize: 15, lineHeight: '22px', fontWeight: 600, color: 'var(--text-primary)' }}>{provider}</span>
        <span style={{ ...num, fontSize: 16, lineHeight: '22px', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: best ? 700 : 600,
          color: current ? 'var(--accent)' : 'var(--text-primary)' }}>{amount}</span>
        <svg className="tariff-dots" width="16" height="16" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor">
          <circle cx="3.5" cy="9" r="1.5" /><circle cx="9" cy="9" r="1.5" /><circle cx="14.5" cy="9" r="1.5" />
        </svg>
        <span className="tariff-name tariff-sub" style={{ fontSize: 13, lineHeight: '20px', color: 'var(--text-secondary)' }}>
          {tag && <strong style={{ fontSize: 12, marginRight: 8, letterSpacing: '0.05em', color: current ? 'var(--accent)' : 'var(--text-primary)' }}>{tag}</strong>}
          {name}
        </span>
        <span style={{ ...num, fontSize: 12, lineHeight: '20px', textAlign: 'right', whiteSpace: 'nowrap', color: 'var(--text-tertiary)' }}>{under}</span>
      </summary>
      <div className="tariff-more" style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 4 }}>
          {facts.map((f, i) => <li key={i} style={{ textWrap: 'pretty' }}>{f}</li>)}
        </ul>
        <a href={link.href} target="_blank" rel="noopener noreferrer" title={link.title} className="lp-link"
          style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>{link.text}</a>
      </div>
    </details>
  );
}
