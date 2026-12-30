import Link from 'next/link';
import { fmtFor } from '@/lib/core/format';
import { ENFIA_FLOOR_SHORT_EN, enfiaAgeChoicesEn } from '@/lib/i18n/en/tools/enfia';
import { ToolLedger } from '../../../ToolParts';
import { enfiaExamples } from '../../../ypologismos-enfia/seo';

// Τα παραδείγματα 4 και 5 του ελληνικού οδηγού στα αγγλικά (30/12/2026): ίδια
// ακίνητα, ίδια κλήση της μηχανής (`enfiaExamples`), ο σύνδεσμος ανοίγει τον
// αγγλικό υπολογιστή με τα ίδια στοιχεία.
const f = fmtFor('en');
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const H3 = { fontSize: 18, fontWeight: 600, margin: '28px 0 8px', letterSpacing: '-0.01em' } as const;
const NAMES = ['an apartment', 'the ground floor of a building'];

export function EnfiaExamplesEn({ year, first }: { year: number; first: number }) {
  const ages = enfiaAgeChoicesEn(year);
  return (
    <>
      <p className="lg-p" style={{ marginTop: 28 }}>Two more properties, with the amounts from the calculator. They have full ownership and no storage or parking. The taxable value is worked out as in the calculator: floor area times zone price, adjusted for the floor, size and age.</p>
      {enfiaExamples(year).map((e, i) => (
        <div key={e.built}>
          <h3 style={H3}>{`Example ${i + first}: ${NAMES[i]} from ${e.built}`}</h3>
          <ToolLedger rows={[
            { k: 'Floor area', v: `${f.fn(e.sqm)} m²`, kind: 'param' },
            { k: 'Zone price', v: `${f.feWhole(e.zonePrice)}/m²`, kind: 'param' },
            { k: 'Floor', v: ENFIA_FLOOR_SHORT_EN[e.floor], kind: 'param' },
            { k: 'Age', v: ages.find(a => a.key === e.age)?.label ?? e.age, kind: 'param' },
            { k: 'Taxable value (estimate)', v: f.fe(e.value) },
            { k: 'Base zone tax', v: `${f.feRate(e.zoneTax)}/m²`, kind: 'param' },
            { k: 'Floor coefficient', v: f.fn(e.floorCoef, 2), kind: 'param' },
            { k: 'Age coefficient', v: f.fn(e.ageCoef, 2), kind: 'param' },
            { k: 'Frontage coefficient (one)', v: f.fn(e.facadeCoef, 2), kind: 'param' },
            { k: 'Main building tax', v: f.fe(e.ledger.basic) },
            e.reductionPct > 0 && {
              k: `Automatic reduction ${f.fpRate(e.reductionPct)}${e.bracket ? ` (property up to ${f.feWhole(e.bracket)})` : ''}`,
              v: `−${f.fe(e.ledger.reduction)}`,
            },
            { k: 'ENFIA per year', v: f.fe(e.annual), kind: 'total' },
          ]} />
          <p style={{ margin: '10px 0 0', fontSize: 14 }}>
            <Link href={e.href.replace(/^[^?]*/, '/en/enfia-calculator')} className="lp-link po-tap" style={LINK}>{`Example ${i + first} in the calculator`}</Link>
          </p>
        </div>
      ))}
    </>
  );
}
