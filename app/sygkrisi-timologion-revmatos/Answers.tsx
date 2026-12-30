// Το χαμηλότερο ποσό κάθε χρώματος για τρεις καταναλώσεις, από την `comparePower`
// της φόρμας. Όταν ο κατάλογος παλιώσει, η μηχανή δεν κατατάσσει και ο πίνακας
// δεν αποδίδεται: παλιά τιμή δεν γίνεται απάντηση.
import { fmtFor } from '@/lib/core/format';
import type { Locale } from '@/lib/i18n/locale';
import { CATALOGUE_MONTH_GEN, TARIFFS_VERIFIED } from '@/lib/energy/catalogue';
import { comparePower, powerInput, POWER_COLOURS, type PowerColour } from '@/lib/tools/revma';
import { AnswerTable } from '../AnswerTable';
import { SPEC } from './spec';

const KWH = [200, 300, 500] as const;
const EG = 300;
const COLOURS = POWER_COLOURS.filter(c => ['mple', 'prasino', 'kitrino'].includes(c.value));

export function PowerAnswers({ today, locale = 'el', en }: {
  today: string; locale?: Locale;
  /** Οι αγγλικές λέξεις, από τη σελίδα του /en: εδώ δεν εισάγεται αγγλικό λεξικό. */
  en?: { month: string; colour: (c: PowerColour) => string };
}) {
  const f = fmtFor(locale);
  const day = new Date(`${today}T12:00:00`);
  const low = (xroma: string, kwh: number) => comparePower(powerInput({ ...SPEC, xroma, kwh: String(kwh) }), day).cheapest;
  const best = low('ola', EG);
  if (!best || best.monthly === null) return null;
  const cell = (xroma: string, kwh: number) => { const m = low(xroma, kwh)?.monthly; return m == null ? '' : f.fe(m); };
  const rows = COLOURS.map(c => [en ? en.colour(c.value) : c.label, ...KWH.map(k => cell(c.value, k))]).filter(r => r.slice(1).every(Boolean));
  if (!rows.length) return null;
  const colour = POWER_COLOURS.find(c => c.badge === best.t.badge);
  if (en) {
    return (
      <AnswerTable locale="en" over={`Prices for ${en.month}`} q="How much does electricity cost per month in Greece?"
        lead={`At ${f.fn(EG)}\u00a0kWh a month, the lowest supply cost with ${en.month} prices is ${f.fe(best.monthly)} a month${colour ? `, on a tariff of the type “${en.colour(colour.value)}”` : ''}.`}
        caption={`Lowest monthly supply cost by tariff type, ${en.month}`}
        head={['Tariff type', ...KWH.map(k => `${f.fn(k)}\u00a0kWh`)]} rows={rows}
        note={`Standing charge, energy, the ETMEAR levy and VAT are included. Network charges and municipal fees are not. Source: RAAEY, energycost.gr, checked ${f.date(TARIFFS_VERIFIED)}.`} />
    );
  }
  return (
    <AnswerTable over={`Τιμές ${CATALOGUE_MONTH_GEN}`} q="Πόσο κοστίζει το ρεύμα τον μήνα με κάθε χρώμα;"
      lead={`Στις ${f.fn(EG)}\u00a0κιλοβατώρες τον μήνα, το χαμηλότερο κόστος με τιμές ${CATALOGUE_MONTH_GEN} είναι ${f.fe(best.monthly)}${colour ? `, στα τιμολόγια «${colour.label}»` : ''}.`}
      caption={`Το χαμηλότερο κόστος κάθε χρώματος τον μήνα, τιμές ${CATALOGUE_MONTH_GEN}`}
      head={['Τιμολόγιο', ...KWH.map(k => `${f.fn(k)}\u00a0kWh`)]} rows={rows}
      note={`Με πάγιο, ενέργεια, ΕΤΜΕΑΡ και ΦΠΑ, χωρίς χρεώσεις δικτύου και δημοτικά τέλη. Πηγή: ΡΑΑΕΥ, energycost.gr, έλεγχος ${f.date(TARIFFS_VERIFIED)}.`} />
  );
}
