'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΝΦΙΑ ΤΗΣ ΧΡΟΝΙΑΣ ΑΠΟ ΜΙΑ ΔΟΣΗ (απόφαση ιδιοκτήτη, 01/01/2027)
// ─────────────────────────────────────────────────────────────────────────
// Το εκκαθαριστικό θέλει είσοδο στο myAADE· τη δόση τη δείχνει η τράπεζα. Οποιος
// ξέρει μόνο τι πληρώνει τον μήνα γράφει αυτό και η πράξη γίνεται εδώ, με το ίδιο
// `enfiaLastYearAnnual` που διαβάζει και ο πίνακας του ΕΝΦΙΑ. Το πλήθος ξεκινά από
// το ανώτατο του νόμου (`ENFIA_INSTALMENTS`) αλλά ΔΕΝ μένει σιωπηλό: φαίνεται σε δικό
// του πεδίο και ξαναλέγεται στο αποτέλεσμα, πριν γραφτεί οτιδήποτε.
// Το μοιράζονται η πρώτη είσοδος (E9Onboard) και ο οδηγός (AddPropertyWizard).
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react';
import { enfiaLastYearAnnual } from '@/lib/billing/enfia';
import { ENFIA_INSTALMENTS } from '@/lib/tools/enfiaSchedule';
import { fe } from '@/lib/core/format';
import { useAppEn } from '@/lib/i18n/appEn';
import { CustomSelect, NumberInput } from './UIComponents';

const COUNTS = Array.from({ length: ENFIA_INSTALMENTS }, (_, i) => String(ENFIA_INSTALMENTS - i));

export default function EnfiaFromInstalment({ onAnnual }: {
  /** Το ετήσιο που βγαίνει, σε κάθε αλλαγή· 0 όσο λείπει το ποσό. */
  onAnnual: (annual: number) => void;
}) {
  const N = useAppEn('enfia')?.fromOne ?? null;
  const [per, setPer] = useState('');
  const [count, setCount] = useState(String(ENFIA_INSTALMENTS));
  const annual = enfiaLastYearAnnual({ instalment: per, instalments: count });
  const change = (p: string, c: string) => { setPer(p); setCount(c); onAnnual(enfiaLastYearAnnual({ instalment: p, instalments: c })); };
  return (
    <div className="enfia-one">
      <div className="enfia-one-f">
        <NumberInput label={N ? N.amount : 'Ποσό μίας δόσης'} value={per} onChange={v => change(v, count)} suffix="€" />
        <CustomSelect label={N ? N.count : 'Πόσες δόσεις'} value={count} onChange={v => change(per, v)} options={COUNTS.map(c => ({ value: c, label: c }))} />
      </div>
      <p className="enfia-one-r" role="status">
        {annual > 0 && <><span>{N ? N.year : 'Όλος ο χρόνος'}</span><strong>{fe(annual)}</strong></>}
      </p>
    </div>
  );
}
