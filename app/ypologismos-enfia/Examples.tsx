import Link from 'next/link';
import { fe, fn, fpRate, feRate, feSigned, feWhole } from '@/lib/core/format';
import { SectionHead } from '../PublicChrome';
import { ToolLedger } from '../ToolParts';
import { enfiaExamples } from './seo';

// ── ΔΥΟ ΠΑΡΑΔΕΙΓΜΑΤΑ ΑΠΟ ΤΟΝ ΥΠΟΛΟΓΙΣΤΗ (13.10.2026) ──────────────────────
// Τα ποσά βγαίνουν από την ίδια κλήση της μηχανής με τη φόρμα (seo.ts) και
// γράφονται με την ίδια ανάλυση (`ToolLedger`): ο σύνδεσμος κάτω από κάθε
// παράδειγμα ανοίγει τη φόρμα με τα ίδια στοιχεία και το ίδιο ποσό. Το δεύτερο
// είναι το κτίριο του 1925, με τον συντελεστή 0,60 των κτιρίων άνω των 100 ετών.
// Από 10/12/2026 ζουν στον οδηγό «Πώς υπολογίζεται ο ΕΝΦΙΑ», όχι στον υπολογιστή.
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 } as const;
const EG = { margin: 'clamp(24px,3vw,32px) 0 10px', fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' } as const;

/**
 * `first`: ο αριθμός του πρώτου παραδείγματος. Ο οδηγός τα βάζει μέσα στην ενότητα
 * των παραδειγμάτων του, μετά τα δικά του τρία. Εκεί αριθμούνται 4 και 5 (27/12/2026):
 * ως χωριστή ενότητα έβγαζαν δεύτερο «Παράδειγμα 1» και «Παράδειγμα 2» στην ίδια
 * σελίδα. Με `first` η δική τους επικεφαλίδα δεν γράφεται.
 */
export function EnfiaExamples({ year, first }: { year: number; first?: number }) {
  const examples = enfiaExamples(year);
  const n0 = first ?? 1;
  const lede = 'Με πλήρη ιδιοκτησία και χωρίς βοηθητικούς χώρους. Η φορολογητέα αξία βγαίνει όπως στον υπολογιστή: τετραγωνικά επί την τιμή ζώνης, διορθωμένα για τον όροφο, το μέγεθος και την ηλικία.';
  return (
    <section className={first ? undefined : 'po-tool-more'} style={{ marginTop: first ? 'clamp(24px,3vw,32px)' : 'clamp(44px,6vw,72px)' }}>
      {!first && <SectionHead over={`Παραδείγματα ΕΝΦΙΑ ${year}`} title="Δύο ακίνητα, βήμα βήμα" />}
      <p style={PROSE}>
        {first ? `Δύο ακόμη ακίνητα, με τα ποσά του υπολογιστή. ${lede}` : lede}</p>
      {examples.map((e, i) => (
        <div key={e.built}>
          <h3 style={EG}>{`Παράδειγμα ${i + n0}: ${e.name} του ${e.built}`}</h3>
          <ToolLedger rows={[
            { k: 'Τετραγωνικά', v: `${fn(e.sqm)} τ.μ.`, kind: 'param' },
            { k: 'Τιμή ζώνης', v: `${fe(e.zonePrice)}/τ.μ.`, kind: 'param' },
            { k: 'Όροφος', v: e.floorLabel, kind: 'param' },
            { k: 'Παλαιότητα', v: e.ageLabel, kind: 'param' },
            { k: 'Φορολογητέα αξία (εκτίμηση)', v: fe(e.value) },
            { k: 'Βασικός φόρος ζώνης', v: `${feRate(e.zoneTax)}/τ.μ.`, kind: 'param' },
            { k: 'Συντελεστής ορόφου', v: fn(e.floorCoef, 2), kind: 'param' },
            { k: 'Συντελεστής παλαιότητας', v: fn(e.ageCoef, 2), kind: 'param' },
            { k: 'Συντελεστής πρόσοψης (μία)', v: fn(e.facadeCoef, 2), kind: 'param' },
            { k: 'Κύριος φόρος κτίσματος', v: fe(e.ledger.basic) },
            e.reductionPct > 0 && {
              k: `Αυτόματη μείωση ${fpRate(e.reductionPct)}${e.bracket ? ` (περιουσία έως ${feWhole(e.bracket)})` : ''}`,
              v: feSigned(-e.ledger.reduction),
            },
            { k: 'ΕΝΦΙΑ ετησίως', v: fe(e.annual), kind: 'total' },
          ]}/>
          <p style={{ margin: '10px 0 0', fontSize: 14 }}>
            {/* Αυτοτελής σύνδεσμος, όχι λέξη σε πρόταση: 44 στην αφή (`.po-tap`).
                Το e2e:rendered του PR 401 τον έπιασε στα 17. */}
            <Link href={e.href} className="lp-link po-tap" style={LINK}>{`Το παράδειγμα ${i + n0} στον υπολογιστή`}</Link>
          </p>
        </div>
      ))}
    </section>
  );
}
