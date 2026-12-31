// ═══════════════════════════════════════════════════════════════════════════
// ΕΞΟΔΑ ΑΓΟΡΑΣ ΑΚΙΝΗΤΟΥ: η δημόσια σελίδα
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Πριν από τη δόση ο αγοραστής ρωτά «πόσα θα δώσω πάνω από την
// τιμή». Η εφαρμογή το απαντούσε μόνο μέσα στην καρτέλα Δάνειο, με κλίμακες και
// πάγια που η ίδια σημειώνει «ενδεικτικά». Εδώ η απάντηση είναι δημόσια και
// κάθε ποσό λέει την πηγή του: ό,τι δεν έχει επαληθευμένη επίσημη πηγή δεν
// γράφεται ως αριθμός, γράφεται από τον χρήστη.
//
// ΟΙ ΠΗΓΕΣ, ΕΛΕΓΜΕΝΕΣ ΣΤΙΣ 27/10/2026:
//   · φόρος μεταβίβασης 3% και 3% υπέρ Δήμων, βάση η μεγαλύτερη αξία, απαλλαγή
//     πρώτης κατοικίας: ν. 5219/2025 (ΦΕΚ Α΄ 130/2025), άρθρα 24, 25, 27, 40 έως 44·
//   · ΦΠΑ 24% στο τίμημα του νεόδμητου και αναστολή με αίτηση του κατασκευαστή:
//     Κώδικας ΦΠΑ (ΦΕΚ Α΄ 162/2024), άρθρα 24, 26, 70· προθεσμία από το άρθρο
//     17 ν. 5355/2026 (ΦΕΚ Α΄ 188/13.11.2026), που διαδέχθηκε το άρθρο 12
//     ν. 5246/2025· και το μητρώο ισχύος (`new-build-vat-suspension`)·
//   · τέλη Κτηματολογίου: ΚΥΑ 2/2026, άρθρο 3 (ΦΕΚ Β΄ 64/13.01.2026)·
//   · αμοιβή συμβολαιογράφου: ΚΥΑ 111376/2011 (ΦΕΚ Β΄ 13/2012) και 72386/2015
//     (ΦΕΚ Β΄ 2170/2015). Διαβάστηκαν στα ΦΕΚ στις 27/12/2026.
//
// Η σελίδα είναι Server Component (για SEO και ταχύτητα)· μόνο ο υπολογιστής
// είναι πελάτης και ο υπολογισμός γίνεται στη συσκευή.
// ═══════════════════════════════════════════════════════════════════════════
import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { fe, feWhole, fpRate, grDate } from '@/lib/core/format';
import {
  TRANSFER_TAX_RATE, NEW_BUILD_VAT_SUSPENDED_UNTIL, firstHomeExemption, cadastreFee, notaryFee,
  CAPITAL_GAINS_RATE, CADASTRE_FIXED, NOTARY_FEE_FIXED, NOTARY_FEE_BANDS, SERVICES_VAT_RATE,
} from '@/lib/accounting/transfer';
import { regulated } from '@/lib/legal/validity';
import { FIRST_HOME } from '@/lib/guides/inheritanceGift';
import { purchaseCosts } from '@/lib/tools/exodaAgoras';
import { PublicHeader, PublicFooter, JsonLd, SectionHead, ToolLede, ToolSources, ToolCta, TOOL_PRIVACY_FAQ, WRAP, WRAP_PAD } from '../PublicChrome';
import { ToolGuides } from '../odigos/ToolGuides';
import { hy } from '@/components/Hyphen';
import { shareImage } from '../og/share';
import { publicMetadata } from '../publicMetadata';
import { PAGE_UPDATED } from '../pageUpdated';
import { ToolLedger } from '../ToolParts';
import { toolJsonLd, ToolByline } from '../toolSeo';
import { ToolRead } from '../ToolRead';
import { PurchaseCostsCalculator } from './PurchaseCostsCalculator';
import { BuyAnswers } from './Answers';
import { SPEC, PATH, purchaseInputOf } from './spec';
import { ledgerRows, MAIN_PCT, MUNICIPAL_PCT, VAT_PCT, CADASTRE_PM, CADASTRE_BOOK_PM, NOTARY_TOP_PCT } from './lines';

const URL = siteUrl(PATH);
const TOTAL_PCT = fpRate(TRANSFER_TAX_RATE * 100);
const TITLE = 'Έξοδα αγοράς ακινήτου: υπολογισμός φόρου μεταβίβασης';
const DESC =
  `Υπολόγισε πόσα πληρώνεις πάνω από την τιμή: φόρο μεταβίβασης ${TOTAL_PCT}, τέλη και αμοιβές. `
  + 'Δες και πόσα μετρητά θέλει η αγορά με δάνειο.';

export function generateMetadata(): Metadata {
  return publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('exoda-agoras-akinitou') });
}

const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;
const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 } as const;

// ΤΑ ΟΡΙΑ ΤΗΣ ΑΠΑΛΛΑΓΗΣ ΑΠΟ ΤΗ ΣΥΝΑΡΤΗΣΗ ΠΟΥ ΤΑ ΕΦΑΡΜΟΖΕΙ, ΟΧΙ ΓΡΑΜΜΕΝΑ ΕΔΩ.
const SINGLE = firstHomeExemption({ married: false });
const MARRIED = firstHomeExemption({ married: true });
const KID = firstHomeExemption({ married: false, children: 1 }) - SINGLE;
/** Τα ποσά του οικοπέδου: άρθρο 41 παρ. 1β, ίδια με του άρθρου 76 για κληρονομιά και γονική παροχή. */
const PLOT = FIRST_HOME.plot;
const THIRD_KID = firstHomeExemption({ married: false, children: 3 }) - firstHomeExemption({ married: false, children: 2 });

// ΤΟ ΛΥΜΕΝΟ ΠΑΡΑΔΕΙΓΜΑ ΕΙΝΑΙ Η ΠΡΟΕΠΙΛΟΓΗ ΤΗΣ ΦΟΡΜΑΣ, ΑΠΟ ΤΗΝ ΙΔΙΑ ΜΗΧΑΝΗ.
const EX = purchaseCosts(purchaseInputOf(SPEC));

// Η ΑΠΑΝΤΗΣΗ ΣΤΗΝ ΑΡΧΗ ΤΟΥ ΚΕΙΜΕΝΟΥ (22/12/2026), από τις ίδιες σταθερές και το ίδιο
// λυμένο παράδειγμα με τις συχνές ερωτήσεις (app/ToolRead.tsx).
const QUICK = {
  q: 'Πόσα είναι τα έξοδα αγοράς ακινήτου;',
  a: `Για σπίτι ${feWhole(EX.price)} τα έξοδα είναι ${fe(EX.total)}, πριν από μεσίτη και δικηγόρο. Με δάνειο ${feWhole(EX.loan)} χρειάζεσαι `
   + `${fe(EX.cashNeeded)} μετρητά. Το μεγαλύτερο έξοδο είναι ο φόρος μεταβίβασης, ${TOTAL_PCT} της αξίας. Στην πρώτη κατοικία `
   + `απαλλάσσεται ο άγαμος έως ${feWhole(SINGLE)}. Στο νεόδμητο μπαίνει ΦΠΑ ${VAT_PCT}, εκτός αν έχει ανασταλεί.`,
};

const GAINS_UNTIL = grDate(regulated('capital-gains-suspension').validTo);

function faq(vatUntil: string): { q: string; a: string }[] {
  return [
    {
      q: 'Πόσος είναι ο φόρος μεταβίβασης ακινήτου;',
      a: `Συνολικά ${TOTAL_PCT}: ${MAIN_PCT} στη μεγαλύτερη από το τίμημα και την αντικειμενική αξία, συν ${MUNICIPAL_PCT} του φόρου για τους Δήμους. `
       + `Τον πληρώνει ο αγοραστής, ολόκληρο πριν από την υπογραφή (ν. 5219/2025, άρθρα 24 έως 29). `
       + 'Προσύμφωνο σε συμβολαιογράφο κρατά τον συντελεστή της ημέρας του, αν το οριστικό γίνει μέσα σε δύο χρόνια (άρθρο 26). '
       + 'Για αγοραστή εκτός ΕΕ/ΕΟΧ αυτό δεν είναι ξεκάθαρο: δες τον οδηγό του 15%. Χαρτόσημο δεν πληρώνεις.',
    },
    {
      q: 'Ποια είναι τα όρια της απαλλαγής πρώτης κατοικίας;',
      a: `Σπίτι: ${feWhole(SINGLE)} για άγαμο, ${feWhole(MARRIED)} για έγγαμο ή με σύμφωνο συμβίωσης. Κάθε παιδί προσθέτει `
       + `${feWhole(KID)}, από το τρίτο ${feWhole(THIRD_KID)}. Οικόπεδο: ${feWhole(PLOT.unmarried)} ή ${feWhole(PLOT.married)}, συν `
       + `${feWhole(PLOT.firstTwoChildren)} ή ${feWhole(PLOT.thirdOnward)} ανά παιδί. Φόρο πληρώνεις μόνο στη διαφορά. Δίνεται μία φορά, `
       + 'αν δεν έχεις σπίτι που καλύπτει την οικογένεια και δεν αγοράζεις από γονιό, παιδί ή σύζυγο. '
       + 'Δεν πουλάς για πέντε χρόνια. Αν ζεις στο εξωτερικό, εγκαθίστασαι στην Ελλάδα μέσα σε δύο (άρθρα 40 έως 44).',
    },
    {
      q: 'Οφείλεται ΦΠΑ σε νεόδμητο;',
      a: `Από κατασκευαστή ο ΦΠΑ είναι ${VAT_PCT} στο τίμημα (Κώδικας ΦΠΑ, άρθρα 24 και 26). Αν ο κατασκευαστής έχει ζητήσει `
       + `αναστολή, έως ${vatUntil} οφείλεται φόρος μεταβίβασης αντί για ΦΠΑ (άρθρο 70, μετά το άρθρο 17 του ν. 5355/2026). `
       + 'Ρώτησέ τον και ζήτα να γραφτεί στο συμβόλαιο.',
    },
    {
      q: 'Πόσα είναι τα τέλη του Κτηματολογίου;',
      a: `${CADASTRE_BOOK_PM} της αξίας όπου λειτουργεί Κτηματολόγιο, ${CADASTRE_PM} όπου λειτουργεί υποθηκοφυλακείο και ${fe(CADASTRE_FIXED)} πάγια. `
       + `Για σπίτι ${feWhole(EX.price)}: ${fe(cadastreFee(EX.price))} ή ${fe(cadastreFee(EX.price, { operates: false }))} (ΦΕΚ Β΄ 64/2026).`,
    },
    {
      q: 'Πόσο κοστίζουν συμβολαιογράφος, μεσίτης και δικηγόρος;',
      a: `Ο συμβολαιογράφος έχει κλίμακα: ${fe(NOTARY_FEE_FIXED)} πάγια και ποσοστό που μικραίνει όσο ανεβαίνει η αξία, ${NOTARY_TOP_PCT} για τις `
       + `πρώτες ${feWhole(NOTARY_FEE_BANDS[0].upTo)}. Για σπίτι ${feWhole(EX.price)} είναι ${fe(notaryFee(EX.price) * (1 + SERVICES_VAT_RATE))} με ΦΠΑ `
       + '(ΦΕΚ Β΄ 13/2012 και 2170/2015), χωρίς τα επιπλέον φύλλα και τα αντίγραφα. '
       + 'Μεσίτης και δικηγόρος δεν έχουν τιμή στον νόμο.',
    },
    {
      q: 'Πληρώνει φόρο υπεραξίας όποιος πουλά ακίνητο;',
      a: `Όχι έως ${GAINS_UNTIL}, αν πουλά ως ιδιώτης. Ο φόρος υπεραξίας ${fpRate(CAPITAL_GAINS_RATE * 100)} έχει ανασταλεί `
       + '(άρθρο 72 παρ. 33 ΚΦΕ, άρθρο 13 παρ. 1 ν. 5355/2026, ΦΕΚ Α΄ 188/13.11.2026).',
    },
    TOOL_PRIVACY_FAQ,
  ];
}

export default function Page() {
  const today = athensToday();
  const FAQ = faq(NEW_BUILD_VAT_SUSPENDED_UNTIL);
  const jsonLd = toolJsonLd({ name: 'Έξοδα αγοράς ακινήτου', url: URL, description: DESC, faq: FAQ });

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />

      <PublicHeader current="ergaleia" entry="calculator" />

      <main style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {TITLE}
        </h1>
        <ToolLede>Ο φόρος μεταβίβασης, τα τέλη και οι αμοιβές της αγοράς, γραμμή γραμμή με την πηγή τους. Μαζί, πόσα μετρητά χρειάζονται εκτός δανείου.</ToolLede>

        {/* Ο υπολογιστής διαβάζει τη διεύθυνση, άρα θέλει όριο αναμονής: χωρίς
            αυτό ολόκληρη η σελίδα βγαίνει από τη στατική απόδοση. */}
        <Suspense fallback={<div style={{ minHeight: 900 }} aria-hidden/>}>
          <PurchaseCostsCalculator today={today} vatUntil={NEW_BUILD_VAT_SUSPENDED_UNTIL} cta={
            <ToolCta tool="/exoda-agoras-akinitou"
              title="Τα έξοδα, το δάνειο και το ακίνητο μαζί"
              body="Το PROPERWISE κρατά τα έξοδα της αγοράς, το δάνειο και τα παραστατικά του ακινήτου σε ένα σημείο, έτοιμα για τον λογιστή."
            />
          }/>
        </Suspense>

        <ToolSources kind="buy" checked={null} updated={PAGE_UPDATED[PATH]} />

        <ToolRead quick={QUICK}>

          <BuyAnswers />

        {/* ── ΛΥΜΕΝΟ ΠΑΡΑΔΕΙΓΜΑ ─────────────────────────────────────────────
            Η προεπιλογή της φόρμας, από την ίδια μηχανή και την ίδια ανάλυση
            (`ledgerRows`): ό,τι διαβάζεται εδώ είναι ό,τι δείχνει η φόρμα. */}
        <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
          <SectionHead over="Λυμένο παράδειγμα" title={`${fe(EX.price)} τίμημα, ${fe(EX.total)} έξοδα αγοράς`} />
          <p className="po-just" style={{ ...PROSE, marginBottom: 16 }}>{hy(
            'Μεταχειρισμένη κατοικία με αντικειμενική αξία έως το τίμημα, χωρίς απαλλαγή πρώτης κατοικίας.')}</p>
          <ToolLedger rows={ledgerRows(EX, 0)}/>
          <p className="po-just" style={{ ...PROSE, marginTop: 16 }}>{hy(<>
            Με δάνειο {fe(EX.loan)} χρειάζονται {fe(EX.cashNeeded)} σε μετρητά. Δες τη{' '}
            <Link href={`/ypologismos-stegastikou-daneiou?poso=${EX.loan}`} className="lp-link" style={LINK}>δόση του δανείου</Link>.
          </>)}</p>
        </section>

        <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
          <SectionHead over="Συχνές ερωτήσεις" title="Ό,τι ρωτούν πριν υπογράψουν" />
          <div style={{ borderBottom: '1px solid var(--border-subtle)' }}>
            {FAQ.map(f => (
              <details key={f.q} className="lp-faq">
                <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '17px 0', fontSize: 15,
                  fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                  {f.q}
                  <span className="lp-plus" style={{ color: 'var(--accent)', fontSize: 20, fontWeight: T.weight.body,
                    lineHeight: 1, transition: 'transform .2s', flexShrink: 0 }}>+</span>
                </summary>
                <p className="po-just" style={{ margin: '0 0 18px', fontSize: 15, lineHeight: 1.65, color: 'var(--text-secondary)' }}>
                  {hy(f.a)}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          <SectionHead over="Και μετά" title="Μετά την αγορά: δόση, ΕΝΦΙΑ και απόδοση" />
          <p className="po-just" style={PROSE}>{hy(<>
            Τη δόση και το δάνειο που επιτρέπει το εισόδημα δείχνει ο{' '}
            <Link href="/ypologismos-stegastikou-daneiou" className="lp-link" style={LINK}>υπολογισμός στεγαστικού δανείου</Link>.
            Κάθε χρόνο οφείλεται{' '}
            <Link href="/ypologismos-enfia" className="lp-link" style={LINK}>ΕΝΦΙΑ</Link>. Αν νοικιαστεί, η{' '}
            <Link href="/kathari-apodosi" className="lp-link" style={LINK}>καθαρή απόδοση</Link>
            {' '}δείχνει τι μένει μετά τον φόρο και τα έξοδα.
          </>)}</p>
        </section>
        <ToolByline />
        <ToolGuides tool="/exoda-agoras-akinitou" />
        </ToolRead>
      </main>

      <PublicFooter entry="calculator" />
    </div>
  );
}
