// Τα έξοδα αγοράς για τέσσερις τιμές, από την `purchaseCosts` με τα πεδία της φόρμας.
import { fmtFor } from '@/lib/core/format';
import type { Locale } from '@/lib/i18n/locale';
import { purchaseCosts, type PurchaseLine } from '@/lib/tools/exodaAgoras';
import { AnswerTable } from '../AnswerTable';
import { SPEC, purchaseInputOf } from './spec';

const PRICES = [100_000, 150_000, 200_000, 300_000] as const;
const EG = 100_000;
const at = (price: number) => purchaseCosts(purchaseInputOf({ ...SPEC, timi: String(price), daneio: '0' }));

export function BuyAnswers({ locale = 'el' }: { locale?: Locale }) {
  const f = fmtFor(locale);
  const line = (price: number, key: PurchaseLine['key']) => f.fe(at(price).lines.find(l => l.key === key)?.amount ?? 0);
  const eg = at(EG);
  const rows = PRICES.map(p => [f.feWhole(p), line(p, 'transferTax'), line(p, 'cadastre'), line(p, 'notary'), f.fe(at(p).total)]);
  if (locale === 'en') {
    return (
      <AnswerTable locale="en" over="Costs by price" q={`How much are the buying costs on a ${f.feWhole(EG)} home?`}
        lead={`A resale home in Greece at ${f.feWhole(EG)} costs ${f.fe(eg.total)} on top of the price: ${line(EG, 'transferTax')} of transfer tax, plus the land registry and the notary.`}
        caption="Buying costs of a resale home, by price"
        head={['Price', 'Transfer tax', 'Land registry', 'Notary with VAT', 'Total']} rows={rows}
        note="Without the first-home exemption, and before the agent and the lawyer, whose fees the law does not set." />
    );
  }
  return (
    <AnswerTable over="Έξοδα ανά τιμή" q={`Πόσα έξοδα έχει η αγορά σπιτιού ${f.feWhole(EG)};`}
      lead={`Μεταχειρισμένο σπίτι ${f.feWhole(EG)} έχει ${f.fe(eg.total)} έξοδα πέρα από το τίμημα: ${line(EG, 'transferTax')} φόρο μεταβίβασης, συν Κτηματολόγιο και συμβολαιογράφο.`}
      caption="Έξοδα αγοράς μεταχειρισμένης κατοικίας, ανά τιμή"
      head={['Τίμημα', 'Φόρος μεταβίβασης', 'Κτηματολόγιο', 'Συμβολαιογράφος', 'Σύνολο']} rows={rows}
      note="Χωρίς απαλλαγή πρώτης κατοικίας και πριν από μεσίτη και δικηγόρο, που δεν έχουν τιμή στον νόμο. Ο συμβολαιογράφος με ΦΠΑ." />
  );
}
