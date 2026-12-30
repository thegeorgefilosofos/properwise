// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΙΝΑΚΑΣ ΠΟΥ ΑΠΑΝΤΑ ΚΑΤΩ ΑΠΟ ΚΑΘΕ ΥΠΟΛΟΓΙΣΤΗ (30/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΒΡΕΘΗΚΕ. Η φόρμα και το αποτέλεσμα αποδίδονται στον περιηγητή: το HTML του
// διακομιστή έδινε μία πρόταση και, στους μισούς υπολογιστές, κανένα ποσό σε
// πίνακα. Μηχανή που δεν τρέχει JavaScript δεν μπορούσε να απαντήσει «πόσος
// φόρος για 700€ ενοίκιο», παρόλο που ο υπολογιστής το ξέρει.
//
// Μία ερώτηση ως επικεφαλίδα, μία πρόταση με το ποσό και το έτος, ο πίνακας, οι
// παραδοχές. Τα ποσά τα δίνει ο καλών από τη μηχανή της φόρμας· εδώ δεν
// γράφεται κανένας αριθμός. Ίδιος πίνακας με τους οδηγούς: κάτω από τα 480 κάθε
// γραμμή στοιβάζεται με το όνομα της στήλης δίπλα στο ποσό (`data-label`).
// ═══════════════════════════════════════════════════════════════════════════
import type { CSSProperties, ReactNode } from 'react';
import { hy } from '@/components/Hyphen';
import { bindRefs } from '@/lib/core/hyphenate';
import type { Locale } from '@/lib/i18n/locale';
import { SectionHead } from './PublicChrome';

const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' } as const;

type Grid = {
  caption: string;
  head: readonly string[];
  /** Το πρώτο κελί κάθε γραμμής είναι η ετικέτα της. */
  rows: readonly (readonly string[])[];
  /** Κελιά με λόγια αντί για ποσά: στοίχιση αριστερά. */
  text?: boolean;
};

/** Ο πίνακας μόνος του, για τις ενότητες των οδηγών: η επικεφαλίδα τους είναι ήδη η ερώτηση. */
export function AnswerGrid({ caption, head, rows, text = false }: Grid) {
  const num = text ? undefined : 'num';
  return (
    <div className="po-table-box gd-table gd-table-wide" style={{ marginTop: 14 }}>
      <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
        <table className="po-table po-stack po-stack-cmp" style={{ '--tbl-min': `${Math.max(320, head.length * 118)}px` } as CSSProperties}>
          <caption>{caption}</caption>
          <thead><tr>{head.map((h, i) => <th key={h} scope="col" className={i ? num : undefined}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(([label, ...cells]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {cells.map((c, i) => (
                  <td key={head[i + 1]} data-label={head[i + 1]} className={text ? 'po-stack-full' : 'num'}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AnswerTable({ over, q, lead, caption, head, rows, note, locale = 'el', text = false }: Grid & {
  over: string;
  /** Η ερώτηση, όπως την πληκτρολογεί ο κόσμος. */
  q: string;
  /** Η απάντηση σε μία ή δύο προτάσεις που στέκονται χωρίς τον πίνακα. */
  lead: string;
  /** Οι παραδοχές και η πηγή, κάτω από τον πίνακα. */
  note?: ReactNode;
  locale?: Locale;
}) {
  const say = (x: string) => (locale === 'el' ? hy(x) : bindRefs(x));
  const prose = locale === 'el' ? 'po-just' : undefined;
  return (
    <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
      <SectionHead over={over} title={q} />
      <p className={prose} style={{ ...PROSE, marginBottom: 16 }}>{say(lead)}</p>
      <AnswerGrid caption={caption} head={head} rows={rows} text={text} />
      {note && <p className={prose} style={{ ...PROSE, fontSize: 14, marginTop: 14 }}>{typeof note === 'string' ? say(note) : note}</p>}
    </section>
  );
}
