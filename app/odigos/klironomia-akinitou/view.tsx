// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: «ΚΛΗΡΟΝΟΜΙΑ ΑΚΙΝΗΤΟΥ: ΦΟΡΟΣ, ΑΠΟΔΟΧΗ ΚΑΙ ΠΡΟΘΕΣΜΙΕΣ»
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Σε μια κληρονομιά τρέχουν μαζί τρεις προθεσμίες με
// διαφορετική αφετηρία (αποποίηση, δήλωση φόρου, Ε9) και ο κληρονόμος συνήθως
// μαθαίνει για την καθεμία όταν έχει περάσει. Ο οδηγός τις βάζει σε έναν
// πίνακα, με τον φόρο ανά κατηγορία συγγένειας και ένα παράδειγμα σε ευρώ.
//
// ΠΗΓΕΣ. Κώδικας Φορολογίας Περιουσίας (ν. 5219/2025): άρθρα 76–79 (φόρος και
// πρώτη κατοικία), 84–87 (δήλωση, προθεσμίες, πληρωμή), 102 και 106
// (πιστοποιητικό, συμβολαιογράφος), 2 (Ε9). Αστικός Κώδικας: 1193, 1198–1199
// (μεταγραφή), 1846–1850 (αποδοχή, αποποίηση). Αριθμοί από το
// lib/guides/inheritanceGift.ts και το lib/guides/propertyRegister.ts.
//
// ΧΩΡΙΣ page.tsx: τον αποδίδει ο διανομέας του /en (app/odigos/GuideDoc.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { fe, feWhole, fn, fpRate } from '@/lib/core/format';
import { monthGen } from '@/lib/core/months';
import {
  INHERITANCE_SCALES, CATEGORY_NAME, CATEGORY_MEMBERS, FIRST_HOME, INHERITANCE_DEADLINES, RENUNCIATION, TAX_PAYMENT,
  DISABILITY_REDUCTION, inheritanceTax, firstHomeExemption, type TaxCategory,
} from '@/lib/guides/inheritanceGift';
import { E9 } from '@/lib/guides/propertyRegister';
import { SOURCES, kfpPage } from '@/lib/guides/sources';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import { LINK_STYLE, type GuideFaqItem, type GlanceFact } from '../GuideParts';
import { GuideDoc, EXT, type DocSection } from '../GuideDoc';

const GUIDE = guideAt('/odigos/klironomia-akinitou');
const H1 = GUIDE.title;

// Η ΠΕΡΙΓΡΑΦΗ ΜΕ ΤΗΝ ΑΠΑΝΤΗΣΗ (22/12/2026): αφορολόγητο και προθεσμία από το lib/guides/inheritanceGift.ts.
const DESC = `Φόρος κληρονομιάς ανά κατηγορία, αφορολόγητο ${feWhole(INHERITANCE_SCALES.A[0].width)} για σύζυγο και παιδιά, `
  + `απαλλαγή πρώτης κατοικίας, αποποίηση σε ${RENUNCIATION.months}\u00a0μήνες και οι προθεσμίες.`;

export const metadata: Metadata = publicMetadata({
  title: H1, description: DESC, url: siteUrl(GUIDE.href), type: 'article', image: shareImage('odigos-klironomia-akinitou'),
});

const pct = (r: number) => fpRate(r * 100);
const A_FREE = feWhole(INHERITANCE_SCALES.A[0].width);
const months = (n: number) => (n === 12 ? 'ένα έτος' : `${n}\u00a0μήνες`);
const E9_BY = `${E9.changeBy.day} ${monthGen(E9.changeBy.month - 1)}`;
const STRONG = { color: 'var(--text-primary)' } as const;

/** Οι γραμμές μιας κλίμακας του άρθρου 79. */
function scaleRows(c: TaxCategory) {
  let from = 0;
  return INHERITANCE_SCALES[c].map(b => {
    const label = b.width === Infinity ? `πάνω από ${feWhole(from)}` : `${feWhole(from)} έως ${feWhole(from + b.width)}`;
    if (b.width !== Infinity) from += b.width;
    return [label, pct(b.rate)] as const;
  });
}

// ── Το παράδειγμα: ένα παιδί, άγαμο, μερίδα με διαμέρισμα και άλλα ─────────
const EX = { share: 400000, home: 180000 } as const;
const EX_HOME_LIMIT = firstHomeExemption({ kind: 'home', married: false, children: 0 });
const EX_EXEMPT = Math.min(EX.home, EX_HOME_LIMIT);
const EX_TAX_NO = inheritanceTax({ category: 'A', taxable: EX.share });
const EX_TAX_YES = inheritanceTax({ category: 'A', taxable: EX.share - EX_EXEMPT });
const EX_B = { share: 100000 } as const;
const EX_B_TAX = inheritanceTax({ category: 'B', taxable: EX_B.share });

const GLANCE: readonly GlanceFact[] = [
  { k: 'Αποποίηση', v: `${months(RENUNCIATION.months)}` },
  { k: 'Δήλωση φόρου', v: `${months(INHERITANCE_DEADLINES.domesticMonths)} από τον θάνατο` },
  { k: 'Αφορολόγητο Α΄ κατηγορίας', v: A_FREE },
  { k: 'Δόσεις', v: `${TAX_PAYMENT.instalments} διμηνιαίες` },
];

const FAQ: GuideFaqItem[] = [
  {
    q: 'Πόσος είναι ο φόρος κληρονομιάς για παιδιά και σύζυγο;',
    a: `Είναι στην Α΄ κατηγορία: τα πρώτα ${A_FREE} της μερίδας κάθε κληρονόμου δεν φορολογούνται και το υπόλοιπο φορολογείται κλιμακωτά με ${INHERITANCE_SCALES.A.slice(1).map(b => pct(b.rate)).join(', ')} (άρθρο 79 ν. 5219/2025).`,
  },
  {
    q: 'Τι γίνεται αν δεν κάνω τίποτα;',
    a: `Η κληρονομιά αποκτάται αυτόματα με τον θάνατο. Αν περάσει η προθεσμία αποποίησης, θεωρείται ότι την αποδέχθηκες (ΑΚ 1846 και 1850). Για να περάσει όμως το ακίνητο στο όνομά σου, η αποδοχή πρέπει να μεταγραφεί (ΑΚ 1193 και 1198).`,
  },
  {
    q: 'Πώς αποποιούμαι μια κληρονομιά με χρέη;',
    a: `Με δήλωση στη γραμματεία του δικαστηρίου της κληρονομίας, μέσα σε ${months(RENUNCIATION.months)} από τότε που έμαθες ότι κληρονομείς και με ποιον τρόπο, ή ${months(RENUNCIATION.abroadMonths)} αν ο θανών ζούσε στο εξωτερικό ή αν το έμαθες εκεί. Η αποποίηση είναι άκυρη αν έχεις ήδη δηλώσει ρητά ή σιωπηρά ότι δέχεσαι (ΑΚ 1847 έως 1849).`,
  },
  {
    q: 'Μπορώ να πληρώσω τον φόρο σε δόσεις;',
    a: `Ναι, σε ${TAX_PAYMENT.instalments} ισόποσες διμηνιαίες δόσεις, καθεμία τουλάχιστον ${feWhole(TAX_PAYMENT.minInstalment)} εκτός από την τελευταία. Για ανήλικο οι δόσεις διπλασιάζονται. Με εξόφληση ως την πρώτη δόση η έκπτωση είναι ${pct(TAX_PAYMENT.lumpSumDiscount)} (άρθρο 87 παρ. 1 έως 3).`,
  },
  {
    q: 'Μπορώ να πουλήσω το ακίνητο πριν εξοφλήσω τον φόρο;',
    a: 'Σε πώληση ο συμβολαιογράφος δεν χρειάζεται το πιστοποιητικό της ΑΑΔΕ, αλλά αναφέρει στο συμβόλαιο τη δήλωση φόρου κληρονομιάς. Για να το δωρίσεις ή να το δώσεις ως γονική παροχή, πρέπει πρώτα να πληρωθεί όλος ο φόρος που του αναλογεί (άρθρα 87 παρ. 6 και 106 παρ. 1).',
  },
  {
    q: 'Πότε δηλώνω το ακίνητο στο Ε9;',
    a: `Έως τις ${E9_BY} του επόμενου έτους. Αν ως τότε δεν έχει λήξει η προθεσμία αποποίησης, έως την τελευταία εργάσιμη του επόμενου μήνα από τη λήξη της (άρθρο 2 παρ. 8).`,
    link: { href: '/odigos/e9-dilosi-stoixeion-akiniton', label: 'Ο οδηγός του Ε9' },
  },
];

const SECTIONS: readonly DocSection[] = [
  {
    id: 'apodoxi', over: '1. Αποδοχή', title: 'Πώς αποδέχομαι ή αποποιούμαι την κληρονομιά, με διαθήκη ή χωρίς;',
    body: <>
      <p className="lg-p">
        {'Ο κληρονόμος αποκτά την κληρονομιά αυτόματα, μόλις κληθεί να κληρονομήσει (ΑΚ 1846). Δεν χρειάζεται αίτηση για να γίνει κληρονόμος. Χρειάζεται να κάνει κάτι μόνο αν δεν τη θέλει.'}
      </p>
      <ul className="lg-ul">
        <li><strong style={STRONG}>{'Αποποίηση. '}</strong>{`Η προθεσμία είναι ${months(RENUNCIATION.months)} από τότε που ο κληρονόμος έμαθε ότι κληρονομεί και με ποιον τρόπο (με διαθήκη ή χωρίς). Σε διαθήκη, η προθεσμία δεν αρχίζει πριν από τη δημοσίευσή της. Αν ο θανών είχε την τελευταία κατοικία του στο εξωτερικό ή ο κληρονόμος το έμαθε όσο ζούσε εκεί, η προθεσμία είναι ${months(RENUNCIATION.abroadMonths)} (ΑΚ 1847). Γίνεται με δήλωση στη γραμματεία του δικαστηρίου της κληρονομίας (ΑΚ 1848).`}</li>
        <li><strong style={STRONG}>{'Αποδοχή. '}</strong>{'Αν περάσει η προθεσμία χωρίς αποποίηση, η κληρονομιά θεωρείται ότι έγινε αποδεκτή (ΑΚ 1850).'}</li>
        <li><strong style={STRONG}>{'Μεταγραφή. '}</strong>{'Για ακίνητο, η αποδοχή μεταγράφεται. Χωρίς μεταγραφή η κυριότητα δεν περνά. Με τη μεταγραφή θεωρείται ότι πέρασε από την ημέρα του θανάτου (ΑΚ 1193, 1198 και 1199).'}</li>
      </ul>
      <p className="lg-p" style={{ marginTop: 16 }}>
        {'Στο συμβόλαιο αποδοχής επισυνάπτεται αντίγραφο της δήλωσης φόρου κληρονομιάς (άρθρο 106 παρ. 2 ν. 5219/2025). Τη δήλωση τη συμπληρώνει ο συμβολαιογράφος που συντάσσει την πράξη, με τα στοιχεία που του δίνουν οι κληρονόμοι (άρθρο 84 παρ. 9).'}
      </p>
      <p className="lg-p">
        {'Το πιστοποιητικό ΕΝΦΙΑ για την αποδοχή μπορεί να το εκδώσει ψηφιακά ο συμβολαιογράφος, με εξουσιοδότηση του κληρονόμου. Το εξηγεί η ενότητα για το '}
        <Link href="/odigos/enfia-2026-pliromi-doseis-pistopoiitiko#pistopoiitiko" className="lp-link" style={LINK_STYLE}>πιστοποιητικό ΕΝΦΙΑ</Link>.
      </p>
    </>,
  },
  {
    id: 'foros', over: '2. Φόρος', title: 'Πόσος είναι ο φόρος κληρονομιάς;',
    body: <>
      <p className="lg-p">
        {'Ο φόρος υπολογίζεται χωριστά για τη μερίδα κάθε κληρονόμου, μετά τις εκπτώσεις χρεών, βαρών και κληροδοτημάτων και την απαλλαγή πρώτης κατοικίας (άρθρο 77). Η κλίμακα εξαρτάται από τη συγγένεια με τον θανόντα (άρθρο 78):'}
      </p>
      <ul className="lg-ul">
        {(['A', 'B', 'C'] as const).map(c => <li key={c}><strong style={STRONG}>{`${CATEGORY_NAME[c]} κατηγορία. `}</strong>{`${CATEGORY_MEMBERS[c][0].toUpperCase()}${CATEGORY_MEMBERS[c].slice(1)}.`}</li>)}
      </ul>
      {(['A', 'B', 'C'] as const).map(c => (
        <div key={c} className="po-table-box gd-table" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table po-stack" style={{ '--tbl-min': '280px' } as CSSProperties}>
              <caption>{`Κλίμακα ${CATEGORY_NAME[c]} κατηγορίας`}</caption>
              <thead><tr><th scope="col">Κλιμάκιο μερίδας</th><th scope="col" className="num">Συντελεστής</th></tr></thead>
              <tbody>{scaleRows(c).map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td className="num">{b}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      ))}
      <p className="lg-p" style={{ marginTop: 16 }}>
        {`Αν ο κληρονόμος έχει αναπηρία τουλάχιστον ${fpRate(DISABILITY_REDUCTION.minPct)}, ο φόρος μειώνεται κατά ${pct(DISABILITY_REDUCTION.cut)} (άρθρο 79 παρ. 2). Για ανιψιό (Β΄ κατηγορία) με μερίδα ${feWhole(EX_B.share)} ο φόρος είναι ${fe(EX_B_TAX)}.`}
      </p>
      <p className="lg-p">
        {'Η αξία του ακινήτου είναι η αντικειμενική, όπου ισχύει το αντικειμενικό σύστημα. Ο '}
        <Link href="/odigos/timi-zonis-antikeimeniki-axia" className="lp-link" style={LINK_STYLE}>οδηγός της τιμής ζώνης</Link>
        {' δείχνει πώς τη βρίσκεις.'}
      </p>
    </>,
  },
  {
    id: 'proti-katoikia', over: '3. Πρώτη κατοικία', title: 'Πότε η κατοικία κληρονομείται χωρίς φόρο;',
    body: <>
      <p className="lg-p">
        {`Ο σύζυγος (ή το μέρος συμφώνου συμβίωσης) και τα παιδιά του θανόντος δεν πληρώνουν φόρο για κατοικία αξίας έως ${feWhole(FIRST_HOME.home.unmarried)} αν είναι ανήλικοι ή άγαμοι, ή έως ${feWhole(FIRST_HOME.home.married)} αν είναι έγγαμοι, διαζευγμένοι, χήροι ή άγαμοι γονείς με την επιμέλεια παιδιών. Το ποσό ανεβαίνει κατά ${feWhole(FIRST_HOME.home.firstTwoChildren)} για καθένα από τα δύο πρώτα παιδιά και κατά ${feWhole(FIRST_HOME.home.thirdOnward)} για κάθε επόμενο, όταν η κατοικία περνά ολόκληρη και σε πλήρη κυριότητα. Για οικόπεδο τα ποσά είναι ${feWhole(FIRST_HOME.plot.unmarried)} και ${feWhole(FIRST_HOME.plot.married)} (άρθρο 76, Ενότητα Β΄).`}
      </p>
      <p className="lg-p">
        {`Προϋπόθεση είναι ο κληρονόμος, ο σύζυγός του και τα ανήλικα παιδιά του να μην έχουν άλλη κατοικία που καλύπτει τις ανάγκες τους σε οικισμό με πάνω από ${fn(FIRST_HOME.settlementAbove)} κατοίκους. Η απαλλαγή ζητείται ρητά στην εμπρόθεσμη δήλωση, δίνεται μία φορά και το ακίνητο μένει στον κληρονόμο τουλάχιστον ${FIRST_HOME.holdYears}\u00a0χρόνια (άρθρο 76, Ενότητες Α΄, Δ΄ και Ε΄).`}
      </p>
      <p className="lg-p">
        <strong style={STRONG}>{'Παράδειγμα. '}</strong>
        {`Άγαμο παιδί κληρονομεί μερίδα ${feWhole(EX.share)}, με διαμέρισμα αξίας ${feWhole(EX.home)}. Χωρίς την απαλλαγή ο φόρος είναι ${fe(EX_TAX_NO)}. Με την απαλλαγή το διαμέρισμα αφαιρείται από τη μερίδα και ο φόρος μειώνεται στα ${fe(EX_TAX_YES)}.`}
      </p>
    </>,
  },
  {
    id: 'prothesmies', over: '4. Προθεσμίες', title: 'Ποιες είναι οι προθεσμίες;',
    body: <>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack tbl-fixed" style={{ '--tbl-min': '300px' } as CSSProperties}>
            <caption>Οι προθεσμίες μιας κληρονομιάς</caption>
            <colgroup><col style={{ width: '30%' }} /><col /></colgroup>
            <thead><tr><th scope="col">Τι</th><th scope="col">Πότε</th></tr></thead>
            <tbody>
              <tr><th scope="row">Αποποίηση</th><td>{`${months(RENUNCIATION.months)} από τότε που το έμαθε ο κληρονόμος· ${months(RENUNCIATION.abroadMonths)} αν ο θανών ζούσε στο εξωτερικό ή ο κληρονόμος το έμαθε εκεί (ΑΚ 1847)`}</td></tr>
              <tr><th scope="row">Δήλωση φόρου</th><td>{`${months(INHERITANCE_DEADLINES.domesticMonths)}, ${months(INHERITANCE_DEADLINES.abroadMonths)} αν ο θάνατος έγινε ή ο κληρονόμος ζούσε στο εξωτερικό (άρθρο 85)`}</td></tr>
              <tr><th scope="row">Ε9</th><td>{`έως ${E9_BY} του επόμενου έτους ή, αν η αποποίηση λήγει αργότερα, έως την τελευταία εργάσιμη του επόμενου μήνα από τη λήξη της (άρθρο 2 παρ. 8)`}</td></tr>
              <tr><th scope="row">Πρώτη δόση</th><td>την τελευταία εργάσιμη του επόμενου μήνα από τον προσδιορισμό του φόρου (άρθρο 87)</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>
        {'Η προθεσμία της δήλωσης φόρου αρχίζει από τον θάνατο για όσους κληρονομούν χωρίς διαθήκη και από τη δημοσίευση της διαθήκης για όσους κληρονομούν με διαθήκη (άρθρο 86 παρ. 2).'}
      </p>
    </>,
  },
  {
    id: 'plirwmi', over: '5. Πληρωμή', title: 'Πώς πληρώνεται ο φόρος;',
    body: <>
      <p className="lg-p">
        {`Ο φόρος πληρώνεται σε ${TAX_PAYMENT.instalments} ισόποσες διμηνιαίες δόσεις, καθεμία τουλάχιστον ${feWhole(TAX_PAYMENT.minInstalment)} εκτός από την τελευταία. Για ανήλικο κληρονόμο οι δόσεις διπλασιάζονται. Αν ο φόρος εξοφληθεί ως την πρώτη δόση, η έκπτωση είναι ${pct(TAX_PAYMENT.lumpSumDiscount)} (άρθρο 87 παρ. 1 έως 3). Στο παράδειγμα της ενότητας 3, η εφάπαξ εξόφληση των ${fe(EX_TAX_NO)} θα ήταν ${fe(EX_TAX_NO * (1 - TAX_PAYMENT.lumpSumDiscount))}.`}
      </p>
      <p className="lg-p">
        {'Για ακίνητο οι δόσεις ισχύουν όσο το ακίνητο μένει στον κληρονόμο. Για να το δωρίσει ή να το δώσει ως γονική παροχή, πληρώνει πρώτα όλο τον φόρο που του αναλογεί (άρθρο 87 παρ. 6). Το πιστοποιητικό της ΑΑΔΕ για τη δήλωση και την πληρωμή ισχύει ένα έτος (άρθρο 102).'}
      </p>
    </>,
  },
];

const KFP = <a href={kfpPage(3263)} {...EXT} style={LINK_STYLE}>{SOURCES.kfp.cite}</a>;
const SOURCE_LINES = [
  <>{'Φόρος κληρονομιάς: άρθρα 53 έως 87 του Κώδικα Φορολογίας Περιουσίας, '}{KFP}{'. Κλίμακες: άρθρο 79 (σελ. 3263). Κατηγορίες: άρθρο 78. Πρώτη κατοικία: άρθρο 76. Δήλωση, προθεσμίες και πληρωμή: άρθρα 84 έως 87.'}</>,
  <>{'Πιστοποιητικό και υποχρεώσεις του συμβολαιογράφου: άρθρα 102 και 106. Ε9 των κληρονόμων: άρθρο 2 παρ. 8.'}</>,
  <>{'Αποδοχή και αποποίηση (άρθρα 1846 έως 1850) και μεταγραφή (άρθρα 1193, 1198 και 1199): '}<a href={`${SOURCES.civil.url}#page=99`} {...EXT} style={LINK_STYLE}>{SOURCES.civil.cite}</a>{', κείμενο όπως δημοσιεύθηκε.'}</>,
  'Αλλαγές 2025–2026: διαβάστηκαν οι ν. 5246/2025, 5264/2025, 5354/2026 και 5355/2026, που τροποποίησαν τον Κώδικα μετά τη δημοσίευσή του. Κανένας δεν αλλάζει τα άρθρα 76 έως 79 ή 84 έως 87.',
];

export default function Page() {
  return (
    <GuideDoc description={DESC}
      guide={GUIDE} h1={H1}
      quick={`Η κληρονομιά αποκτάται αυτόματα με τον θάνατο και αποποιείται μέσα σε ${months(RENUNCIATION.months)} από τότε που την έμαθε ο κληρονόμος (ΑΚ 1846–1847). Η δήλωση φόρου υποβάλλεται μέσα σε ${months(INHERITANCE_DEADLINES.domesticMonths)}. Για σύζυγο, παιδιά, εγγόνια και γονείς τα πρώτα ${A_FREE} κάθε μερίδας δεν φορολογούνται (άρθρα 79 και 85 ν. 5219/2025). Το ακίνητο γίνεται του κληρονόμου όταν μεταγραφεί η αποδοχή.`}
      intro={<p className="lg-p">{'Ο οδηγός παρουσιάζει τα βήματα με τη σειρά που συμβαίνουν: αποδοχή ή αποποίηση, φόρος ανά κατηγορία συγγένειας, απαλλαγή πρώτης κατοικίας, προθεσμίες και πληρωμή.'}</p>}
      sections={SECTIONS}
      sources={SOURCE_LINES}
      cta={{ title: 'Ο ΕΝΦΙΑ του ακινήτου που κληρονομείς', href: '/ypologismos-enfia', action: 'Υπολογισμός του ΕΝΦΙΑ',
        text: 'Ο ΕΝΦΙΑ βαρύνει όποιον έχει το ακίνητο την 1η Ιανουαρίου κάθε χρονιάς (άρθρο 8 ν. 5219/2025). Με τιμή ζώνης, τετραγωνικά, παλαιότητα και όροφο, ο υπολογιστής δείχνει το ετήσιο ποσό.' }}
      faqTitle="Ό,τι ρωτούν για την κληρονομιά ακινήτου"
      faq={FAQ}
      about="Φόρος κληρονομιάς ακινήτου, αποδοχή και αποποίηση (ν. 5219/2025 και Αστικός Κώδικας)"
      glance={GLANCE}
      fine="Ο οδηγός είναι ενημερωτικός. Η κληρονομιά έχει νομικές συνέπειες που δεν φαίνονται στους αριθμούς, όπως τα χρέη του θανόντος. Για τη δική σου περίπτωση μίλησε με δικηγόρο ή συμβολαιογράφο. Ομάδα PROPERWISE."
    />
  );
}
