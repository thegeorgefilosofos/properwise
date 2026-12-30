// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΙΝΑΚΑΣ ΤΟΥ ΚΟΜΒΟΥ: Η ΚΥΡΙΑ ΕΡΩΤΗΣΗ ΤΟΥ ΘΕΜΑΤΟΣ ΜΕ ΠΟΣΑ (30/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Οι κόμβοι είχαν τους αριθμούς τους μόνο στη στήλη «Με μια ματιά», χωρίς
// ερώτηση από πάνω. Εδώ ένα θέμα, μία ερώτηση, ένας πίνακας. Κάθε ποσό από τη
// μηχανή των υπολογιστών. Ο ΕΝΦΙΑ έχει ήδη τον πίνακα των προθεσμιών του.
// ═══════════════════════════════════════════════════════════════════════════
import { fmtFor } from '@/lib/core/format';
import type { Locale } from '@/lib/i18n/locale';
import { RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_NEW_BRACKETS, CLIMATE_LEVY_FROM_2025, rentalIncomeTax } from '@/lib/billing/greekTax';
import { CLIMATE_LEVY_AREA_SQM as SQM } from '@/lib/billing/climateLevyCategories';
import { taxLimitAsOf } from '@/lib/facts/taxLimits';
import { regulated } from '@/lib/legal/validity';
import { rebateAmount } from '@/lib/guides/rentRebate';
import { AnswerGrid } from '../AnswerTable';
import { Section } from './parts';

const P = { fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, maxWidth: 720, textWrap: 'pretty' } as const;

type Copy = { id: string; over: string; q: string; lead: string; caption: string; head: string[]; rows: string[][]; law: string; checked: string | null };

function copyOf(slug: string, locale: Locale): Copy | null {
  const f = fmtFor(locale), en = locale === 'en';
  const day = (iso: string | null) => (iso ? f.date(iso) : null);
  if (slug === 'forologia-enoikion') {
    const top = RENTAL_TAX_BRACKETS_2026[RENTAL_TAX_BRACKETS_2026.length - 1];
    const cap = f.fe(rentalIncomeTax(top.from, RENTAL_TAX_BRACKETS_2026));
    const rate = (r: number) => f.fpRate(r * 100);
    const rows = RENTAL_TAX_BRACKETS_2026.map(b => (b.to === Infinity
      ? [`${en ? 'Above' : 'Πάνω από'} ${f.feWhole(b.from)}`, rate(b.rate), en ? `${cap} plus ${rate(b.rate)} of the rest` : `${cap} συν ${rate(b.rate)} στα υπόλοιπα`]
      : [`${f.feWhole(b.from)} ${en ? 'to' : 'έως'} ${f.feWhole(b.to)}`, rate(b.rate), f.fe(rentalIncomeTax(b.to, RENTAL_TAX_BRACKETS_2026))]));
    return en ? {
      id: 'scale', over: 'Brackets', q: `What are the Greek rental income tax brackets from ${FIRST_YEAR_NEW_BRACKETS}?`,
      lead: `Each rate applies only to its own slice of taxable rent. On ${f.feWhole(top.from)} of taxable rent the tax is ${cap}, with no ${rate(top.rate)} at all.`,
      caption: 'Taxable rent after the standard deduction', head: ['Taxable rent', 'Rate', 'Tax at the top of the bracket'], rows,
      law: 'Article 8, Law 5246/2025', checked: day(taxLimitAsOf('rent').checkedAt),
    } : {
      id: 'klimaka', over: 'Κλίμακα', q: `Ποια είναι η κλίμακα φορολογίας ενοικίων από το ${FIRST_YEAR_NEW_BRACKETS};`,
      lead: `Κάθε συντελεστής ισχύει μόνο για το δικό του κομμάτι. Σε φορολογητέο ενοίκιο ${f.feWhole(top.from)} ο φόρος είναι ${cap}, χωρίς καθόλου ${rate(top.rate)}.`,
      caption: 'Φορολογητέο ενοίκιο μετά την τεκμαρτή έκπτωση', head: ['Φορολογητέο', 'Συντελεστής', 'Φόρος στο όριο'], rows,
      law: 'άρθρο 8 ν. 5246/2025', checked: day(taxLimitAsOf('rent').checkedAt),
    };
  }
  if (slug === 'vraxyxronia-misthosi') {
    const L = CLIMATE_LEVY_FROM_2025;
    const eur = (n: number) => (Number.isInteger(n) ? f.feWhole(n) : f.fe(n));
    return en ? {
      id: 'fee', over: 'Resilience fee', q: 'How much is the resilience fee per night?',
      lead: `A short-term rental apartment pays ${eur(L.small.high)} a night from April to October and ${eur(L.small.low)} from November to March. The guest pays it, and the host pays it over to AADE.`,
      caption: 'Climate crisis resilience fee per night', head: ['Property', 'April to October', 'November to March'],
      rows: [[`Apartment, or house up to ${SQM}\u00a0m²`, eur(L.small.high), eur(L.small.low)], [`House over ${SQM}\u00a0m²`, eur(L.large.high), eur(L.large.low)]],
      law: 'Article 44, Law 5177/2025', checked: day(regulated('climate-levy').checkedAt),
    } : {
      id: 'telos', over: 'Τέλος ανθεκτικότητας', q: 'Πόσο είναι το τέλος ανθεκτικότητας ανά διανυκτέρευση;',
      lead: `Διαμέρισμα βραχυχρόνιας μίσθωσης πληρώνει ${eur(L.small.high)} τη βραδιά από Απρίλιο έως Οκτώβριο και ${eur(L.small.low)} από Νοέμβριο έως Μάρτιο. Το πληρώνει ο επισκέπτης και το αποδίδει ο οικοδεσπότης στην ΑΑΔΕ.`,
      caption: 'Τέλος ανθεκτικότητας στην κλιματική κρίση, τη βραδιά', head: ['Ακίνητο', 'Απρίλιος έως Οκτώβριος', 'Νοέμβριος έως Μάρτιος'],
      rows: [[`Διαμέρισμα ή μονοκατοικία έως ${SQM}\u00a0τ.μ.`, eur(L.small.high), eur(L.small.low)], [`Μονοκατοικία άνω των ${SQM}\u00a0τ.μ.`, eur(L.large.high), eur(L.large.low)]],
      law: 'άρθρο 44 ν. 5177/2025', checked: day(regulated('climate-levy').checkedAt),
    };
  }
  if (slug === 'enoikiastes') {
    const got = (rent: number, children: number) => f.feWhole(rebateAmount({ annualRent: rent * 12, children }));
    const rows = [400, 600, 800, 1_000].map(r => [f.feWhole(r), got(r, 0), got(r, 1), got(r, 2)]);
    return en ? {
      id: 'rebate', over: 'Rent rebate', q: 'How much is the rent rebate in Greece?',
      lead: `For rent of ${f.feWhole(600)} a month on a main home, the rebate is ${got(600, 0)}. It is about one month’s rent, up to a limit that rises with each child.`,
      caption: 'Yearly rebate for a main home let all year', head: ['Monthly rent', 'No children', '1 child', '2 children'], rows,
      law: 'Article 70, Law 5217/2025', checked: day(regulated('rent-rebate').checkedAt),
    } : {
      id: 'epistrofi', over: 'Επιστροφή ενοικίου', q: 'Πόση επιστροφή ενοικίου παίρνω;',
      lead: `Για ενοίκιο ${f.feWhole(600)} τον μήνα σε κύρια κατοικία η επιστροφή είναι ${got(600, 0)}. Είναι περίπου ένα ενοίκιο, έως ένα όριο που ανεβαίνει με κάθε παιδί.`,
      caption: 'Ετήσια επιστροφή για κύρια κατοικία, δώδεκα μήνες μίσθωσης', head: ['Ενοίκιο τον μήνα', 'Χωρίς παιδιά', '1 παιδί', '2 παιδιά'], rows,
      law: 'άρθρο 70 ν. 5217/2025', checked: day(regulated('rent-rebate').checkedAt),
    };
  }
  return null;
}

export function HubTable({ slug, locale = 'el' }: { slug: string; locale?: Locale }) {
  const c = copyOf(slug, locale);
  if (!c) return null;
  return (
    <Section id={c.id} over={c.over} title={c.q}>
      <p style={P}>{c.lead}</p>
      <div style={{ maxWidth: 720 }}><AnswerGrid caption={c.caption} head={c.head} rows={c.rows} /></div>
      <p style={{ ...P, fontSize: 14, marginTop: 14 }}>
        {`${locale === 'en' ? 'Source' : 'Πηγή'}: ${c.law}${c.checked ? `, ${locale === 'en' ? 'checked' : 'έλεγχος'} ${c.checked}` : ''}.`}
      </p>
    </Section>
  );
}
