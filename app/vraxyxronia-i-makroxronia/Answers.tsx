// Από ποια πληρότητα συμφέρει η βραχυχρόνια, ανά ενοίκιο και τιμή βραδιάς, από τη
// μηχανή της φόρμας και τις προεπιλογές της (spec.ts). Ο πίνακας της φόρμας δείχνει
// τα καθαρά ανά πληρότητα για ένα ακίνητο· αυτός δείχνει το όριο για δώδεκα.
import { fmtFor } from '@/lib/core/format';
import type { Locale } from '@/lib/i18n/locale';
import { breakEvenOccupancy, longTermSide, shortVsLongInput } from '@/lib/tools/shortVsLong';
import { AnswerTable } from '../AnswerTable';
import { SPEC } from './spec';

const RENTS = [500, 700, 900] as const;
const NIGHTLY = [60, 80, 100, 120] as const;
const EG = { rent: 700, night: 80 } as const;
const IN = shortVsLongInput(SPEC);

export function ShortAnswers({ locale = 'el' }: { locale?: Locale }) {
  const f = fmtFor(locale);
  const at = (rent: number, nightlyPrice: number) => {
    const pct = breakEvenOccupancy({ ...IN, nightlyPrice }, longTermSide(rent).net);
    return pct === null ? null : f.fpRate(Math.ceil(pct));
  };
  const never = locale === 'el' ? 'ποτέ' : 'never';
  const rows = RENTS.map(r => [f.feWhole(r), ...NIGHTLY.map(n => at(r, n) ?? never)]);
  const eg = at(EG.rent, EG.night) ?? never;
  if (locale === 'en') {
    return (
      <AnswerTable locale="en" over="Break-even occupancy" q="At what occupancy does short-term letting pay off in Greece?"
        lead={`A home that rents for ${f.feWhole(EG.rent)} a month needs ${eg} occupancy at ${f.feWhole(EG.night)} a night for short-term letting to leave more, after tax and costs.`}
        caption="Occupancy above which short-term letting leaves more"
        head={['Monthly rent', ...NIGHTLY.map(n => `${f.feWhole(n)} a night`)]} rows={rows}
        note={`For an apartment of ${f.fn(IN.sqm)}\u00a0m² with a ${f.fpRate(IN.platformFeePct)} platform fee, ${f.feWhole(IN.costPerNight)} of costs a night and ${f.feWhole(IN.fixedPerMonth)} of bills a month, owned by an individual with up to two short-term lets.`} />
    );
  }
  return (
    <AnswerTable over="Πληρότητα ισορροπίας" q="Από ποια πληρότητα συμφέρει η βραχυχρόνια;"
      lead={`Σπίτι που νοικιάζεται ${f.feWhole(EG.rent)} τον μήνα θέλει πληρότητα ${eg} με ${f.feWhole(EG.night)} τη βραδιά, για να αφήσει περισσότερα η βραχυχρόνια μετά από φόρο και έξοδα.`}
      caption="Πληρότητα πάνω από την οποία συμφέρει η βραχυχρόνια"
      head={['Ενοίκιο τον μήνα', ...NIGHTLY.map(n => `${f.feWhole(n)} τη βραδιά`)]} rows={rows}
      note={`Για διαμέρισμα ${f.fn(IN.sqm)}\u00a0τ.μ. με προμήθεια ${f.fpRate(IN.platformFeePct)}, ${f.feWhole(IN.costPerNight)} έξοδα ανά νύχτα και ${f.feWhole(IN.fixedPerMonth)} πάγια τον μήνα, για φυσικό πρόσωπο με έως δύο ακίνητα βραχυχρόνιας.`} />
  );
}
