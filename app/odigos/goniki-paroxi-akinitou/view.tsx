// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: «ΓΟΝΙΚΗ ΠΑΡΟΧΗ ΑΚΙΝΗΤΟΥ: ΦΟΡΟΣ ΚΑΙ ΔΙΑΔΙΚΑΣΙΑ»
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο γονιός ρωτά πόσο φόρο θα πληρώσει το παιδί και τι πρέπει να
// γίνει ως το συμβόλαιο. Στα κείμενα που κυκλοφορούν ανακατεύονται ακόμη οι
// κλίμακες του παλιού Κώδικα Φορολογίας Κληρονομιών με τον Κώδικα Φορολογίας
// Περιουσίας (ν. 5219/2025), που ισχύει από 18/07/2025.
//
// ΚΑΘΕ ΑΡΙΘΜΟΣ ΑΠΟ ΤΟ lib/guides/inheritanceGift.ts, με το άρθρο του: 88
// (έννοια), 91 (συνυπολογισμός), 96 (πρώτη κατοικία), 98 (φόρος), 100
// (προθεσμίες), 87 με 101 (πληρωμή). Για αλλαγές 2025–2026 διαβάστηκαν οι
// ν. 5246/2025, 5264/2025, 5354/2026 και 5355/2026: κανένας δεν αγγίζει αυτά τα
// άρθρα (σχόλιο στο lib/guides/inheritanceGift.ts).
//
// ΧΩΡΙΣ page.tsx: τον αποδίδει ο διανομέας του /en (app/odigos/GuideDoc.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { fe, feWhole, fn, fpRate } from '@/lib/core/format';
import {
  PARENTAL_A, CASH_GIFT_RATES, FIRST_HOME, DISABILITY_REDUCTION, GIFT_DECL, TAX_PAYMENT, INHERITANCE_SCALES, CATEGORY_NAME, CATEGORY_MEMBERS,
  USUFRUCT_SHARES, usufructPct, parentalGiftTax, scaleTax, cashGiftTax, firstHomeExemption, type TaxCategory,
} from '@/lib/guides/inheritanceGift';
import {
  notaryFee, cadastreFee, NOTARY_FEE_FIXED, NOTARY_FEE_BANDS, NOTARY_FEK, CADASTRE_FEK,
  CADASTRE_GIFT_RATE, CADASTRE_BOOK_RATE, CADASTRE_GIFT_FIXED,
} from '@/lib/accounting/transfer';
import { E9, OBJECTIVE } from '@/lib/guides/propertyRegister';
import { SOURCES, kfpPage } from '@/lib/guides/sources';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import { LINK_STYLE, type GuideFaqItem, type GlanceFact } from '../GuideParts';
import { GuideDoc, EXT, type DocSection } from '../GuideDoc';

const GUIDE = guideAt('/odigos/goniki-paroxi-akinitou');
const H1 = GUIDE.title;

// Η ΠΕΡΙΓΡΑΦΗ ΜΕ ΤΗΝ ΑΠΑΝΤΗΣΗ (22/12/2026): συντελεστής και αφορολόγητο από το lib/guides/inheritanceGift.ts.
const DESC = `Γονική παροχή σε παιδί: φόρος ${fpRate(PARENTAL_A.rate * 100)} μόνο πάνω από ${feWhole(PARENTAL_A.taxFree)}, από τον ίδιο γονιό. `
  + 'Απαλλαγή πρώτης κατοικίας, δωρεά σε εγγόνια και τα βήματα ως το συμβόλαιο.';

export const metadata: Metadata = publicMetadata({
  title: H1, description: DESC, url: siteUrl(GUIDE.href), type: 'article', image: shareImage('odigos-goniki-paroxi-akinitou'),
});

const pct = (r: number) => fpRate(r * 100);
const FREE = feWhole(PARENTAL_A.taxFree);
const RATE = pct(PARENTAL_A.rate);
const STRONG = { color: 'var(--text-primary)' } as const;

/** Τρία παραδείγματα γονικής παροχής στην Α΄ κατηγορία, από τη μηχανή. */
const EXAMPLES = [
  { label: 'Διαμέρισμα, πρώτη παροχή', value: 250000, prior: 0 },
  { label: 'Πολυκατοικία, πρώτη παροχή', value: 900000, prior: 0 },
  { label: 'Δεύτερη παροχή, όταν έχει προηγηθεί παροχή', value: 200000, prior: 700000 },
].map(e => ({ ...e, tax: parentalGiftTax({ value: e.value, prior: e.prior }) }));

/** Η κλίμακα της Β΄ και της Γ΄ κατηγορίας για ακίνητα (άρθρα 79 και 98). */
function scaleRows(c: TaxCategory) {
  let from = 0;
  return INHERITANCE_SCALES[c].map(b => {
    const label = b.width === Infinity ? `πάνω από ${feWhole(from)}` : `${feWhole(from)} έως ${feWhole(from + b.width)}`;
    from += b.width === Infinity ? 0 : b.width;
    return [label, pct(b.rate)] as const;
  });
}

/** Το ακίνητο του παραδείγματος εξόδων. */
const COST_EX = 150_000;
const HOME_MARRIED_2 = firstHomeExemption({ kind: 'home', married: true, children: 2 });

const GLANCE: readonly GlanceFact[] = [
  { k: 'Χωρίς φόρο για παιδί', v: `έως ${FREE}, μία φορά` },
  { k: 'Φόρος πάνω από αυτό', v: RATE },
  { k: 'Δήλωση', v: 'πριν από το συμβόλαιο' },
  { k: 'Έξοδα και χωρίς φόρο', v: 'συμβολαιογράφος, Κτηματολόγιο' },
  { k: 'Ισχύς δήλωσης', v: `${GIFT_DECL.contractWithinMonths}\u00a0μήνες` },
];

const FAQ: GuideFaqItem[] = [
  {
    q: 'Πληρώνω φόρο για γονική παροχή διαμερίσματος;',
    a: `Όχι, αν η αξία του μαζί με όσα σου έχει δώσει ήδη ο ίδιος γονιός δεν ξεπερνά τις ${FREE}. Για διαμέρισμα ${feWhole(EXAMPLES[0].value)} χωρίς προηγούμενες παροχές ο φόρος είναι ${fe(EXAMPLES[0].tax)}. Πάνω από τις ${FREE} πληρώνεις ${RATE} μόνο στη διαφορά. Η δήλωση υποβάλλεται ακόμη κι αν δεν οφείλεται φόρος (άρθρα 98 και 100 ν. 5219/2025).`,
  },
  {
    q: 'Το αφορολόγητο μετρά ξανά σε κάθε παροχή;',
    a: 'Όχι. Μετρά μία φορά για όλες τις παροχές από τον ίδιο γονιό στο ίδιο παιδί. Οι προηγούμενες προστίθενται στη νέα, όσο η ΑΑΔΕ έχει ακόμη δικαίωμα να τις φορολογήσει. Ο φόρος που αναλογούσε σε αυτές αφαιρείται, ώστε να μην πληρώσεις δύο φορές (άρθρα 91 και 98). Από τον άλλο γονιό το παιδί έχει χωριστό αφορολόγητο.',
  },
  {
    q: 'Ισχύει το ίδιο για δωρεά από παππού σε εγγόνι;',
    a: `Ναι. Για εγγόνια, σύζυγο και γονείς ισχύει ο ίδιος κανόνας με τα παιδιά: ${RATE} μόνο πάνω από ${FREE} (άρθρα 78 και 98).`,
  },
  {
    q: 'Η γονική παροχή μετράει αργότερα στην κληρονομιά;',
    // Γ4 (27/12/2026). Ν. 5303/2026 (ΦΕΚ Α΄ 81/22.05.2026), νέα άρθρα ΑΚ 1827, 1830, 1886 και
    // 1890, για θανάτους από 16/09/2026. Η απάντηση έλεγε μόνο τον φόρο.
    a: 'Στον φόρο, όχι: δεν προστίθεται στην κληρονομιά (άρθρο 98 παρ. 1 ν. 5219/2025). Στη μοιρασιά ανάμεσα στα αδέλφια, μπορεί. Χωρίς διαθήκη, η παροχή μετρά στο μερίδιο του παιδιού που την πήρε, εκτός αν ο γονιός όρισε το αντίθετο. Και τα αδέλφια μπορεί να ζητήσουν να υπολογιστεί, αν χάνουν τη νόμιμη μοίρα τους, δηλαδή το μερίδιο που ο νόμος τούς εξασφαλίζει. Για αυτό έχουν τρία χρόνια από τον θάνατο. Ρώτησε συμβολαιογράφο πριν υπογράψεις (Αστικός Κώδικας, άρθρα 1827, 1830, 1886 και 1890, όπως ισχύουν από 16/09/2026).',
    link: { href: '/odigos/klironomia-akinitou', label: 'Ο φόρος κληρονομιάς ακινήτου' },
  },
  {
    q: 'Πόσο ισχύει η δήλωση πριν από το συμβόλαιο;',
    a: `Έως ${GIFT_DECL.contractWithinMonths}\u00a0μήνες. Μετά, το συμβόλαιο γίνεται μόνο αν η περιοχή έχει αντικειμενικές αξίες και δεν άλλαξαν στο μεταξύ (άρθρο 100 παρ. 6).`,
  },
  {
    q: 'Μπορώ να πουλήσω το ακίνητο αν δεν έχω τακτοποιήσει τον φόρο της παροχής;',
    a: 'Ναι, από τον Απρίλιο του 2026. Η δήλωση της παροχής υποβάλλεται μαζί με τη δήλωση φόρου μεταβίβασης. Ο συμβολαιογράφος κρατά από το τίμημα το ποσό που ορίζει ο νόμος και το δίνει στην ΑΑΔΕ. Το ίδιο ισχύει για ακίνητο από δωρεά ή κληρονομιά (άρθρο 103 παρ. 1α ν. 5219/2025, που πρόσθεσε το άρθρο 17 του ν. 5293/2026).',
  },
  {
    q: 'Πρέπει να κρατήσω το ακίνητο πέντε χρόνια;',
    a: `Μόνο αν πήρες την απαλλαγή πρώτης κατοικίας. Αν το πουλήσεις πριν περάσουν ${FIRST_HOME.holdYears}\u00a0χρόνια, πληρώνεις πρώτα τον φόρο που γλίτωσες (άρθρο 76, Ενότητα Ε΄, με το άρθρο 96).`,
  },
];

const SECTIONS: readonly DocSection[] = [
  {
    id: 'ti-einai', over: '1. Ορισμός', title: 'Τι είναι η γονική παροχή;',
    body: <>
      <p className="lg-p">
        {'Γονική παροχή είναι ό,τι δίνει ένας γονιός στο παιδί του όσο ζει, για να το βοηθήσει να σταθεί μόνο του, να κάνει οικογένεια ή να ξεκινήσει επάγγελμα (άρθρο 88, Ενότητα Β΄ ν. 5219/2025 και άρθρο 1509 του Αστικού Κώδικα). Μπορεί να είναι σπίτι, οικόπεδο ή χρήματα. Η δωρεά μοιάζει, αλλά γίνεται σε οποιονδήποτε, όχι μόνο σε παιδί.'}
      </p>
      <p className="lg-p">
        {'Ο φόρος υπολογίζεται στην αντικειμενική αξία, δηλαδή στην αξία που βγάζει το κράτος από την περιοχή, τα τετραγωνικά και την παλαιότητα (άρθρο 4). Ο '}
        <Link href="/odigos/timi-zonis-antikeimeniki-axia" className="lp-link" style={LINK_STYLE}>οδηγός της τιμής ζώνης</Link>
        {' δείχνει πώς τη βρίσκεις.'}
      </p>
    </>,
  },
  {
    id: 'foros', over: '2. Φόρος', title: 'Πόσος είναι ο φόρος;',
    body: <>
      <p className="lg-p">
        {`Μηδέν έως ${FREE} και ${RATE} στη διαφορά πάνω από αυτό το ποσό. Το αφορολόγητο μετρά μία φορά για όλες τις παροχές από τον ίδιο γονιό στο ίδιο παιδί. Ο κανόνας ισχύει για τους πιο κοντινούς συγγενείς, που ο νόμος τους λέει «Α΄ κατηγορία»: ${CATEGORY_MEMBERS.A} (άρθρα 78 και 98 παρ. 1).`}
      </p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table" style={{ '--tbl-min': '320px' } as CSSProperties}>
            <caption>Φόρος γονικής παροχής σε παιδί</caption>
            <thead><tr><th scope="col">Περίπτωση</th><th scope="col" className="num">Αξία</th><th scope="col" className="num">Φόρος</th></tr></thead>
            <tbody>
              {EXAMPLES.map(e => (
                <tr key={e.label}>
                  <th scope="row">{e.prior ? `${e.label} ${feWhole(e.prior)}` : e.label}</th>
                  <td className="num">{feWhole(e.value)}</td><td className="num">{fe(e.tax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>
        {`Για πιο μακρινούς συγγενείς και για ξένους ο φόρος είναι μεγαλύτερος. Στη Β΄ κατηγορία είναι: ${CATEGORY_MEMBERS.B}. Στη Γ΄ κατηγορία: ${CATEGORY_MEMBERS.C}. Καθεμία έχει δική της κλίμακα (άρθρα 79 και 98 παρ. 1):`}
      </p>
      {(['B', 'C'] as const).map(c => (
        <div key={c} className="po-table-box gd-table" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack" style={{ '--tbl-min': '280px' } as CSSProperties}>
              <caption>{`Κλίμακα ${CATEGORY_NAME[c]} κατηγορίας`}</caption>
              <thead><tr><th scope="col">Κλιμάκιο αξίας</th><th scope="col" className="num">Συντελεστής</th></tr></thead>
              <tbody>{scaleRows(c).map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td className="num">{b}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      ))}
      <p className="lg-p" style={{ marginTop: 16 }}>
        {`Παράδειγμα: δωρεά διαμερίσματος ${feWhole(300000)} σε ανιψιό έχει φόρο ${fe(scaleTax('B', 300000))}. Σε παιδί, το ίδιο διαμέρισμα έχει φόρο ${fe(parentalGiftTax({ value: 300000 }))}.`}
      </p>
    </>,
  },
  {
    id: 'proti-katoikia', over: '3. Πρώτη κατοικία', title: 'Υπάρχει απαλλαγή πρώτης κατοικίας;',
    body: <>
      <p className="lg-p">
        {`Ναι, αλλά στο παιδί χρειάζεται μόνο όταν οι παροχές ξεπερνούν τις ${FREE}: κάτω από αυτό ο φόρος είναι ήδη μηδέν. Το παιδί πρέπει να πάρει ολόκληρο το σπίτι ή το οικόπεδο. Δεν πρέπει να έχει ήδη σπίτι που καλύπτει τις ανάγκες του σε οικισμό με πάνω από ${fn(FIRST_HOME.settlementAbove)} κατοίκους (άρθρα 96 και 76).`}
      </p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table" style={{ '--tbl-min': '320px' } as CSSProperties}>
            <caption>Ποσό χωρίς φόρο για πρώτη κατοικία με γονική παροχή</caption>
            <thead><tr><th scope="col">Δικαιούχος</th><th scope="col" className="num">Κατοικία</th><th scope="col" className="num">Οικόπεδο</th></tr></thead>
            <tbody>
              <tr><th scope="row">Ενήλικος άγαμος</th><td className="num">{feWhole(FIRST_HOME.home.unmarried)}</td><td className="num">{feWhole(FIRST_HOME.plot.unmarried)}</td></tr>
              <tr><th scope="row">Έγγαμος, διαζευγμένος, χήρος ή γονέας με την επιμέλεια</th><td className="num">{feWhole(FIRST_HOME.home.married)}</td><td className="num">{feWhole(FIRST_HOME.plot.married)}</td></tr>
              <tr><th scope="row">Για καθένα από τα δύο πρώτα παιδιά</th><td className="num">{`+${feWhole(FIRST_HOME.home.firstTwoChildren)}`}</td><td className="num">{`+${feWhole(FIRST_HOME.plot.firstTwoChildren)}`}</td></tr>
              <tr><th scope="row">Από το τρίτο παιδί, για το καθένα</th><td className="num">{`+${feWhole(FIRST_HOME.home.thirdOnward)}`}</td><td className="num">{`+${feWhole(FIRST_HOME.plot.thirdOnward)}`}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>
        {`Για ζευγάρι με δύο παιδιά, η κατοικία απαλλάσσεται έως ${feWhole(HOME_MARRIED_2)}. Στο ποσό μπαίνουν μία θέση στάθμευσης και μία αποθήκη έως ${FIRST_HOME.annexSqm}\u00a0τ.μ. η καθεμία, στην ίδια οικοδομή. Αν το ακίνητο ανήκει και στους δύο γονείς, η απαλλαγή δίνεται όταν το παιδί το αποκτά ταυτόχρονα με το ίδιο συμβόλαιο.`}
      </p>
      <p className="lg-p">
        {`Οι ανάγκες θεωρούνται καλυμμένες με ${FIRST_HOME.needs.base}\u00a0τ.μ. (${FIRST_HOME.needs.disabled}\u00a0τ.μ. με αναπηρία τουλάχιστον ${fpRate(DISABILITY_REDUCTION.minPct)}), συν ${FIRST_HOME.needs.firstTwoChildren}\u00a0τ.μ. για καθένα από τα δύο πρώτα παιδιά και ${FIRST_HOME.needs.thirdOnward}\u00a0τ.μ. για κάθε επόμενο. Το ακίνητο μένει στην κυριότητα του παιδιού τουλάχιστον ${FIRST_HOME.holdYears}\u00a0χρόνια.`}
      </p>
    </>,
  },
  {
    id: 'vimata', over: '4. Διαδικασία', title: 'Ποια είναι τα βήματα ως το συμβόλαιο;',
    body: <>
      <ol className="lg-ul">
        <li><strong style={STRONG}>{'Ε9 του γονέα. '}</strong>{'Ο γονέας ελέγχει ότι το ακίνητο είναι σωστό στο Ε9, τη δήλωση με τα ακίνητά του στην ΑΑΔΕ (άρθρο 2 παρ. 11). Αν βρει λάθος, ο οδηγός '}<Link href="/odigos/diorthosi-e9" className="lp-link" style={LINK_STYLE}>Διόρθωση Ε9</Link>{' δείχνει τι κάνει.'}</li>
        <li><strong style={STRONG}>{'Δήλωση φόρου. '}</strong>{'Υποβάλλεται πριν από το συμβόλαιο, ακόμη κι αν δεν οφείλεται φόρος. Τη συμπληρώνει ο συμβολαιογράφος με τα στοιχεία που του δίνουν ο γονέας και το παιδί (άρθρα 99 παρ. 3 και 100 παρ. 1).'}</li>
        <li><strong style={STRONG}>{'Αξία. '}</strong>{`Όπου δεν ισχύει το αντικειμενικό σύστημα, η ΑΑΔΕ κάνει προσωρινό προσδιορισμό της αξίας μέσα σε ${OBJECTIVE.provisionalWorkdays}\u00a0εργάσιμες (άρθρο 3 παρ. 2α).`}</li>
        <li><strong style={STRONG}>{'Πληρωμή. '}</strong>{`Ο φόρος, αν υπάρχει, πληρώνεται σε ${TAX_PAYMENT.instalments} διμηνιαίες δόσεις των τουλάχιστον ${feWhole(TAX_PAYMENT.minInstalment)}, ή εφάπαξ με έκπτωση ${pct(TAX_PAYMENT.lumpSumDiscount)} ως την πρώτη δόση (άρθρο 87 με το άρθρο 101 παρ. 2). Αν το παιδί είναι ανήλικο, οι δόσεις διπλασιάζονται σε ${TAX_PAYMENT.instalments * 2}.`}</li>
        <li><strong style={STRONG}>{'Συμβόλαιο. '}</strong>{`Υπογράφεται μέσα σε ${GIFT_DECL.contractWithinMonths}\u00a0μήνες από τη δήλωση (άρθρο 100 παρ. 6).`}</li>
        <li><strong style={STRONG}>{'Ε9 μετά το συμβόλαιο. '}</strong>{`Ο συμβολαιογράφος υποβάλλει τη μεταβολή στο Ε9 μέσα σε ${E9.notaryDays}\u00a0ημέρες, εκτός αν δηλώσεις ότι θα την κάνεις εσύ (άρθρο 2 παρ. 6).`}</li>
      </ol>
    </>,
  },
  {
    id: 'exoda', over: '5. Έξοδα', title: 'Τι πληρώνω όταν ο φόρος είναι μηδέν;',
    body: <>
      <p className="lg-p">
        {`Ακόμη κι όταν ο φόρος είναι μηδέν, πληρώνεις τον συμβολαιογράφο και το Κτηματολόγιο. Ο συμβολαιογράφος παίρνει ${fe(NOTARY_FEE_FIXED)} πάγια και ποσοστό που ξεκινά από ${pct(NOTARY_FEE_BANDS[0].rate)} και μικραίνει όσο ανεβαίνει η αξία, συν ΦΠΑ. Το Κτηματολόγιο παίρνει ${fn((CADASTRE_GIFT_RATE + CADASTRE_BOOK_RATE) * 1000)}\u00a0ευρώ στα 1.000 της αξίας όπου λειτουργεί Κτηματολόγιο, αλλιώς ${fn(CADASTRE_GIFT_RATE * 1000)}\u00a0στα 1.000. Παίρνει και ${fe(CADASTRE_GIFT_FIXED)} πάγια.`}
      </p>
      <p className="lg-p">
        {`Για ακίνητο ${feWhole(COST_EX)} είναι ${fe(notaryFee(COST_EX))} συν ΦΠΑ για τον συμβολαιογράφο και ${fe(cadastreFee(COST_EX, { gift: true }))} για το Κτηματολόγιο. Τα επιπλέον φύλλα, τα αντίγραφα και τα πιστοποιητικά του μηχανικού χρεώνονται χωριστά: ζήτησε προσφορά πριν ξεκινήσεις.`}
      </p>
      <p className="lg-p">
        {'Ο συμβολαιογράφος θα ζητήσει και πιστοποιητικό ΕΝΦΙΑ. Στη γονική παροχή και στη δωρεά, αντίθετα με την πώληση, δεν πρέπει να χρωστάς ληξιπρόθεσμο ΕΝΦΙΑ για το ακίνητο που δίνεις. Για τα υπόλοιπα ακίνητά σου ο ΕΝΦΙΑ πρέπει να είναι πληρωμένος ή σε ρύθμιση (άρθρο 60 παρ. 1 ν. 5104/2024). Πώς εκδίδεται το δείχνει ο οδηγός '}
        <Link href="/odigos/enfia-2026-pliromi-doseis-pistopoiitiko" className="lp-link" style={LINK_STYLE}>Πληρωμή ΕΝΦΙΑ και πιστοποιητικό</Link>{'.'}
      </p>
    </>,
  },
  {
    id: 'epikarpia', over: '6. Επικαρπία', title: 'Μπορεί ο γονιός να δώσει το σπίτι και να συνεχίσει να μένει εκεί;',
    body: <>
      <p className="lg-p">
        {'Ναι. Ο γονιός δίνει το σπίτι και κρατά το δικαίωμα να μένει ή να το νοικιάζει όσο ζει. Αυτό το δικαίωμα λέγεται επικαρπία. Ό,τι παίρνει το παιδί λέγεται ψιλή κυριότητα: γίνεται πλήρης όταν λήξει η επικαρπία. Η αξία της επικαρπίας εξαρτάται από την ηλικία του γονιού:'}
      </p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table" style={{ '--tbl-min': '300px' } as CSSProperties}>
            <caption>Μερίδιο του γονιού και του παιδιού ανάλογα με την ηλικία του γονιού</caption>
            <thead><tr><th scope="col">Ηλικία γονιού</th><th scope="col" className="num">Επικαρπία</th><th scope="col" className="num">Ψιλή κυριότητα</th></tr></thead>
            <tbody>{USUFRUCT_SHARES.filter(s => s.over >= 40).map(s => (
              <tr key={s.over}><th scope="row">{`πάνω από ${s.over}`}</th><td className="num">{fpRate(s.pct)}</td><td className="num">{fpRate(100 - s.pct)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>
        {`Με τα ίδια ποσοστά μοιράζεται και ο ΕΝΦΙΑ: γονιός 65\u00a0ετών με επικαρπία πληρώνει το ${fpRate(usufructPct(65))} και το παιδί το ${fpRate(100 - usufructPct(65))} (άρθρα 9 παρ. 4, 65 και 66 ν. 5219/2025).`}
      </p>
    </>,
  },
  {
    id: 'xrimata', over: '7. Χρήματα', title: 'Τι ισχύει για γονική παροχή χρημάτων;',
    body: <>
      <p className="lg-p">
        {`Κάνε τη μεταφορά από τράπεζα. Τότε τα χρήματα σε παιδί, σύζυγο, εγγόνι ή γονιό έχουν τον ίδιο κανόνα με το ακίνητο: ${RATE} μόνο πάνω από τις ${FREE}, στο ίδιο αφορολόγητο. Αν δώσεις μετρητά, ο φόρος αρχίζει από το πρώτο ευρώ: ${pct(CASH_GIFT_RATES.A)} για τους ίδιους συγγενείς, ${pct(CASH_GIFT_RATES.B)} στη Β΄ κατηγορία και ${pct(CASH_GIFT_RATES.C)} στη Γ΄ (άρθρο 98 παρ. 1 και 2). Παράδειγμα: ${feWhole(10000)} σε μετρητά προς το παιδί σου έχουν φόρο ${fe(cashGiftTax({ category: 'A', amount: 10000 }))}, ενώ με τραπεζική μεταφορά ${fe(parentalGiftTax({ value: 10000 }))}.`}
      </p>
      <p className="lg-p">
        {`Δήλωση χρειάζεται και εδώ. Αφού δεν υπάρχει συμβόλαιο, υποβάλλεται μέσα σε ${GIFT_DECL.noContractMonths}\u00a0μήνες από την ημέρα που δόθηκαν τα χρήματα (άρθρο 100 παρ. 2).`}
      </p>
    </>,
  },
];

const KFP = <a href={kfpPage(3269)} {...EXT} style={LINK_STYLE}>{SOURCES.kfp.cite}</a>;
const SOURCE_LINES = [
  <>{'Φόρος δωρεών και γονικών παροχών: άρθρα 88 έως 101 του Κώδικα Φορολογίας Περιουσίας, '}{KFP}{'. Κλίμακες Β΄ και Γ΄ κατηγορίας: άρθρο 79, σελ. 3263. Κατηγορίες συγγένειας: άρθρο 78.'}</>,
  <>{'Απαλλαγή πρώτης κατοικίας: άρθρο 96, με τους όρους του άρθρου 76 (σελ. 3260–3262). Πληρωμή σε δόσεις: άρθρο 87, που εφαρμόζεται και στις δωρεές με το άρθρο 101 παρ. 2.'}</>,
  <>{'Πώληση ακινήτου από γονική παροχή με παρακράτηση από το τίμημα: άρθρο 17 του '}<a href={SOURCES.law5293.url} {...EXT} style={LINK_STYLE}>{SOURCES.law5293.cite}</a>{'.'}</>,
  <>{'Ενημέρωση του Ε9 πριν από τη δήλωση και υποβολή από τον συμβολαιογράφο: άρθρο 2 παρ. 6 και 11. Αξία: άρθρα 3 και 4.'}</>,
  <>{'Αμοιβή συμβολαιογράφου: κοινή υπουργική απόφαση 111376/2011, '}<a href={NOTARY_FEK} {...EXT} style={LINK_STYLE}>ΦΕΚ Β΄ 13/11.01.2012</a>{', όπως την άλλαξε η 72386/2015 (ΦΕΚ Β΄ 2170/09.10.2015). Τέλη Κτηματολογίου: κοινή υπουργική απόφαση 2/2026, άρθρο 3, '}<a href={CADASTRE_FEK} {...EXT} style={LINK_STYLE}>ΦΕΚ Β΄ 64/13.01.2026</a>{'.'}</>,
  'Νόμιμη μοίρα και συνεισφορά: Αστικός Κώδικας, άρθρα 1827, 1830, 1886 και 1890, όπως τα έγραψε ο ν. 5303/2026 (ΦΕΚ Α΄ 81/22.05.2026). Πιστοποιητικό ΕΝΦΙΑ: άρθρο 60 ν. 5104/2024 (ΦΕΚ Α΄ 58/2024). Επικαρπία: άρθρα 9 παρ. 4, 65 και 66 ν. 5219/2025.',
];

export default function Page() {
  return (
    <GuideDoc description={DESC}
      guide={GUIDE} h1={H1}
      quick={`Η γονική παροχή σε παιδί φορολογείται με ${RATE} μόνο στο μέρος της αξίας πάνω από ${FREE}. Το αφορολόγητο μετρά μία φορά για όλες τις παροχές του ίδιου γονέα στο ίδιο παιδί. Ο ίδιος κανόνας ισχύει για σύζυγο, εγγόνια και γονείς. Πριν από το συμβόλαιο υποβάλλεται δήλωση, ακόμη και χωρίς φόρο (άρθρα 91, 98 και 100 ν. 5219/2025).`}
      intro={<p className="lg-p">{'Ο οδηγός εξηγεί τον φόρο με παραδείγματα σε ευρώ, την απαλλαγή πρώτης κατοικίας, τα έξοδα που μένουν και χωρίς φόρο, την επικαρπία και τα βήματα ως το συμβόλαιο.'}</p>}
      sections={SECTIONS}
      sources={SOURCE_LINES}
      cta={{ title: 'Ο ΕΝΦΙΑ του ακινήτου που περνά στο παιδί', href: '/ypologismos-enfia', action: 'Υπολογισμός του ΕΝΦΙΑ',
        text: 'Ο ΕΝΦΙΑ βαρύνει όποιον έχει το ακίνητο την 1η Ιανουαρίου κάθε χρονιάς (άρθρο 8 ν. 5219/2025). Με τιμή ζώνης, τετραγωνικά, παλαιότητα και όροφο, ο υπολογιστής δείχνει το ετήσιο ποσό.' }}
      faqTitle="Ό,τι ρωτούν για τη γονική παροχή"
      faq={FAQ}
      about="Φόρος γονικής παροχής και δωρεάς ακινήτου (άρθρα 88 έως 101 ν. 5219/2025)"
      glance={GLANCE}
      fine="Ο οδηγός είναι ενημερωτικός. Τον φόρο τον προσδιορίζει η ΑΑΔΕ από τη δήλωση που συντάσσει ο συμβολαιογράφος. Για τη δική σου περίπτωση μίλησε με συμβολαιογράφο ή λογιστή. Ομάδα PROPERWISE."
    />
  );
}
