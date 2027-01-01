// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: «ΕΠΙΣΤΡΟΦΗ ΕΝΟΙΚΙΟΥ: ΠΟΙΟΣ ΤΗ ΔΙΚΑΙΟΥΤΑΙ, ΠΟΤΕ ΚΑΙ ΠΟΣΗ»
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο ενοικιαστής ρωτά αν τη δικαιούται και πότε θα πληρωθεί· ο
// ιδιοκτήτης ρωτά τι πρέπει να κάνει ο ίδιος. Η απάντηση και στα δύο κρέμεται
// από τη δήλωση μίσθωσης, που την κάνει ο ιδιοκτήτης.
//
// ΚΑΘΕ ΑΡΙΘΜΟΣ ΑΠΟ ΤΟ lib/guides/rentRebate.ts, με το άρθρο δίπλα του: άρθρο 70
// ν. 5217/2025, όρια του άρθρου 3 ν. 5313/2026, άρθρο 70Α. Η ημέρα πληρωμής
// κάθε χρονιάς είναι ανακοίνωση του Υπουργείου και της ΑΑΔΕ, όχι νόμος· η
// σελίδα το λέει με αυτά τα λόγια.
//
// ΧΩΡΙΣ page.tsx: τον αποδίδει ο διανομέας του /en (app/odigos/GuideDoc.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/core/site';
import { fe, feWhole, grDate, grDateOf } from '@/lib/core/format';
import { FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { monthGen } from '@/lib/core/months';
import {
  REBATE, REBATE_2026_LATE, REBATE_INCOME, REBATE_PROPERTY, REGIONAL_REBATE, rebateAmount, rebateIncomeLimit, rebateEligible,
} from '@/lib/guides/rentRebate';
import { SOURCES } from '@/lib/guides/sources';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import { LINK_STYLE, type GuideFaqItem, type GlanceFact } from '../GuideParts';
import { GuideDoc, EXT, type DocSection } from '../GuideDoc';
import { athensToday } from '@/lib/core/time';
import { LateRebateNote } from './LateRebateNote';

const GUIDE = guideAt('/odigos/epistrofi-enoikiou');
const H1 = GUIDE.title;

// Η ΠΕΡΙΓΡΑΦΗ ΜΕ ΤΗΝ ΑΠΑΝΤΗΣΗ (22/12/2026): ποσά και όρια από το lib/guides/rentRebate.ts.
const DESC =
  `Η επιστροφή ενοικίου είναι ${REBATE.shareText} του ενοικίου, έως ${feWhole(REBATE.cap)} συν ${feWhole(REBATE.capPerChild)} `
  + 'ανά παιδί, χωρίς αίτηση. Δες όρια εισοδήματος και πότε πληρώνεται.';

export const metadata: Metadata = publicMetadata({
  title: 'Επιστροφή ενοικίου: δικαιούχοι, ποσό και πότε πληρώνεται', description: DESC, url: siteUrl(GUIDE.href), type: 'article', image: shareImage('odigos-epistrofi-enoikiou'),
});

// ── Οι αριθμοί, μία φορά ────────────────────────────────────────────────────
const CAP = feWhole(REBATE.cap);
const PER_CHILD = feWhole(REBATE.capPerChild);
// Από πότε το ενοίκιο με μετρητά κόβει τις ενισχύσεις (άρθρο 210 παρ. 3 ν. 5222/2025, Α.1187/2026).
const BANK_FROM = grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT);
/** Η επόμενη επιστροφή: μετρούν τα ενοίκια της προηγούμενης χρονιάς. */
const NEXT_YEAR = REBATE_2026_LATE.year + 1;
const NOV = monthGen(REBATE.paidByMonth - 1);
const SEP = monthGen(REBATE.incomeReturnAsOfMonth - 1);
const DECL_BY = `${REBATE.leaseDeclBy.day} ${monthGen(REBATE.leaseDeclBy.month - 1)}`;
// Η επιστροφή του 2026 για δηλώσεις που διορθώθηκαν αργά, σε μία πρόταση (κοινή απόφαση Α.1293/2026, άρθρο 1).
const LATE_2026 = `Για την επιστροφή του ${REBATE_2026_LATE.year}: αν η δήλωση εισοδήματος του ενοικιαστή για το φορολογικό έτος ${REBATE_2026_LATE.taxYear} `
  + `υποβλήθηκε ή τροποποιήθηκε από ${grDate(REBATE_2026_LATE.from)} έως ${grDate(REBATE_2026_LATE.to)}, το ποσό υπολογίζεται ξανά και το ποσό που δικαιούται, `
  + `ή η θετική διαφορά από όσα έχει ήδη πάρει, πληρώνεται έως ${grDate(REBATE_2026_LATE.paidBy)} (κοινή απόφαση Α.1293/2026, ΦΕΚ Β΄ 7753/21.12.2026).`;
const INC = {
  single: feWhole(REBATE_INCOME.single), married: feWhole(REBATE_INCOME.married),
  perChild: feWhole(REBATE_INCOME.perChild), parent: feWhole(REBATE_INCOME.singleParent),
  parentExtra: feWhole(REBATE_INCOME.singleParentPerExtraChild),
};
const PROP = { single: feWhole(REBATE_PROPERTY.single), step: feWhole(REBATE_PROPERTY.step) };

// ── Το παράδειγμα: ζευγάρι με δύο παιδιά ───────────────────────────────────
const FAMILY = { status: 'married', children: 2, income: 38000, propertyValue: 0, monthlyRent: 750 } as const;
const FAMILY_LIMIT = rebateIncomeLimit(FAMILY);
const FAMILY_OK = rebateEligible(FAMILY).eligible;
const FAMILY_REBATE = rebateAmount({ annualRent: FAMILY.monthlyRent * 12, children: FAMILY.children });

/** Τρία ενοίκια, με και χωρίς παιδιά: πού πιάνει το πλαφόν. */
const AMOUNTS = [
  { rent: 500, children: 0 }, { rent: 1000, children: 0 }, { rent: 1000, children: 2 }, { rent: 1200, children: 2 },
].map(r => ({ ...r, got: rebateAmount({ annualRent: r.rent * 12, children: r.children }) }));

const kids = (n: number) => (n === 0 ? 'χωρίς παιδιά' : n === 1 ? 'ένα παιδί' : `${n} παιδιά`);
const STRONG = { color: 'var(--text-primary)' } as const;

const GLANCE: readonly GlanceFact[] = [
  { k: 'Ποσό', v: `${REBATE.shareText} του ετήσιου ενοικίου` },
  { k: 'Πλαφόν', v: `${CAP} + ${PER_CHILD} ανά παιδί` },
  { k: 'Εισόδημα άγαμου', v: `έως ${INC.single}` },
  { k: 'Πληρωμή', v: `έως τέλος ${NOV}` },
];

const FAQ: GuideFaqItem[] = [
  {
    q: 'Χρειάζεται αίτηση για την επιστροφή ενοικίου;',
    a: `Όχι. Υπολογίζεται χωρίς αίτηση από τη δήλωση φορολογίας εισοδήματος του ενοικιαστή, όπως είναι την τελευταία εργάσιμη του ${SEP}. Πιστώνεται στον λογαριασμό που έχει δηλώσει στην ΑΑΔΕ (άρθρο 70 παρ. 2 και 5 ν. 5217/2025).`,
  },
  {
    q: `Υπέβαλα αργά τη δήλωσή μου το ${REBATE_2026_LATE.year}. Θα πάρω την επιστροφή ενοικίου;`,
    a: `Ναι, αν πληροίς τα κριτήρια και η δήλωση υποβλήθηκε έως ${grDate(REBATE_2026_LATE.to)}. ${LATE_2026} Δεν χρειάζεται αίτηση.`,
  },
  {
    q: 'Τι γίνεται αν ο ιδιοκτήτης δεν έκανε δήλωση μίσθωσης;',
    a: `Κατά κανόνα η επιστροφή δεν δίνεται. Η δήλωση μίσθωσης πρέπει να έχει υποβληθεί, έστω και εκπρόθεσμα, έως τις ${DECL_BY} της χρονιάς πληρωμής και ο αριθμός της να είναι γραμμένος στη δήλωση εισοδήματος του ενοικιαστή (παρ. 6). Εξαιρέσεις μπορεί να ορίσει απόφαση του Υπουργού Οικονομικών (παρ. 10).`,
    link: { href: '/odigos/dilosi-misthosis-taxisnet', label: 'Η δήλωση μίσθωσης βήμα βήμα' },
  },
  {
    q: 'Μένω με συγκατοίκους. Πόσα παίρνει ο καθένας;',
    a: 'Καθένας παίρνει κατά το ποσοστό του στο ενοίκιο, όπως φαίνεται στη φορολογική του δήλωση και στη δήλωση μίσθωσης. Τη δικαιούται και ο υπενοικιαστής (άρθρο 3 της Α.1132/2025).',
  },
  {
    q: 'Τι γίνεται αν ο ιδιοκτήτης δήλωσε μικρότερο ενοίκιο;',
    a: `Η επιστροφή δεν ξεπερνά ${REBATE.shareText} του μεγαλύτερου από δύο ποσά: το ενοίκιο της δήλωσης μίσθωσης και το ενοίκιο που έγραψε ο ιδιοκτήτης στο Ε2. Αν ο ιδιοκτήτης δήλωσε απλήρωτα ενοίκια, μετρά μόνο το Ε2 του (άρθρο 6 παρ. 3 της Α.1132/2025).`,
  },
  {
    q: 'Φορολογείται ή κατάσχεται η επιστροφή;',
    a: 'Όχι. Είναι αφορολόγητη, ανεκχώρητη και ακατάσχετη και δεν συμψηφίζεται με χρέη προς τη φορολογική διοίκηση, το Δημόσιο ή τον e-ΕΦΚΑ (παρ. 8).',
  },
  {
    q: 'Ισχύει για φοιτητική κατοικία;',
    a: `Ναι, η επιστροφή φτάνει έως ${feWhole(REBATE.studentCap)} τον χρόνο για κάθε φοιτητή. Μετρά μόνο το κριτήριο του εισοδήματος (παρ. 3β και 4). Αν ο φοιτητής έως 25\u00a0ετών κάνει δική του δήλωση εισοδήματος και έχει νοικιάσει ο ίδιος την κύρια κατοικία του, ισχύουν τα ποσά της κύριας κατοικίας.`,
  },
  {
    q: 'Τι γίνεται αν άλλαξα σπίτι μέσα στη χρονιά;',
    a: 'Τα ενοίκια των διαδοχικών μισθώσεων της χρονιάς αθροίζονται και η επιστροφή υπολογίζεται στο σύνολο (παρ. 1).',
  },
  {
    q: 'Τι γίνεται αν η επιστροφή δόθηκε με λάθος στοιχεία;',
    a: `Αν τα στοιχεία της δήλωσης ήταν ανακριβή, το ποσό επιστρέφεται στο Δημόσιο με τόκο και ο δικαιούχος αποκλείεται για τα επόμενα ${REBATE.exclusionYears}\u00a0έτη (παρ. 7).`,
  },
];

const ART70 = <a href={`${SOURCES.law5217.url}#page=47`} {...EXT} style={LINK_STYLE}>{SOURCES.law5217.cite}</a>;
const ART3 = <a href={`${SOURCES.law5313.url}#page=7`} {...EXT} style={LINK_STYLE}>{SOURCES.law5313.cite}</a>;

const SECTIONS: readonly DocSection[] = [
  {
    id: 'poios-dikaioutai', over: '1. Δικαιούχοι', title: 'Ποιος δικαιούται την επιστροφή ενοικίου; Εισοδηματικά κριτήρια',
    body: <>
      <p className="lg-p">
        {'Τη δικαιούται ο ενοικιαστής κύριας κατοικίας ή φοιτητικής κατοικίας, φυσικό πρόσωπο, που καλύπτει και τα δύο κριτήρια: εισόδημα και ακίνητη περιουσία. Το εισόδημα είναι το οικογενειακό, δηλαδή του ίδιου, του ή της συζύγου (ή του μέρους συμφώνου συμβίωσης) και των εξαρτώμενων παιδιών. Μετρούν όλα τα εισοδήματα, ακόμη κι όσα δεν φορολογούνται. Μετρούν και τα τεκμαρτά, δηλαδή όσα υπολογίζει η εφορία από το σπίτι ή το αυτοκίνητο.'}
      </p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack tbl-fixed" style={{ '--tbl-min': '300px' } as CSSProperties}>
            <caption>Ανώτατο οικογενειακό εισόδημα, από τις επιστροφές του {REBATE_INCOME.fromYear}</caption>
            <colgroup><col style={{ width: '42%' }} /><col /></colgroup>
            <thead><tr><th scope="col">Οικογένεια</th><th scope="col">Εισόδημα έως</th></tr></thead>
            <tbody>
              <tr><th scope="row">Άγαμος</th><td className="po-stack-full">{INC.single}</td></tr>
              <tr><th scope="row">Ζευγάρι, έγγαμο ή με σύμφωνο</th><td className="po-stack-full">{`${INC.married} + ${INC.perChild} ανά παιδί`}</td></tr>
              <tr><th scope="row">Μονογονεϊκή οικογένεια</th><td className="po-stack-full">{`${INC.parent} + ${INC.parentExtra} ανά παιδί πέρα από το πρώτο`}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>
        {`Η ακίνητη περιουσία μετριέται με την πράξη ΕΝΦΙΑ της χρονιάς πληρωμής και δεν πρέπει να ξεπερνά τα ${PROP.single} για τον άγαμο. Το όριο προσαυξάνεται κατά ${PROP.step} για τον ή τη σύζυγο και για κάθε επιπλέον εξαρτώμενο παιδί (παρ. 4β).`}
      </p>
      <p className="lg-p">
        <strong style={STRONG}>{'Παράδειγμα. '}</strong>
        {`Ζευγάρι με ${kids(FAMILY.children)} και οικογενειακό εισόδημα ${feWhole(FAMILY.income)}: το όριο είναι ${feWhole(FAMILY_LIMIT)}, άρα ${FAMILY_OK ? 'το κριτήριο του εισοδήματος καλύπτεται' : 'το κριτήριο του εισοδήματος δεν καλύπτεται'}. Με ενοίκιο ${feWhole(FAMILY.monthlyRent)} τον μήνα και χωρίς ακίνητα, η επιστροφή είναι ${fe(FAMILY_REBATE)}.`}
      </p>
      <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>
        {`Τα όρια του πίνακα ισχύουν για τις επιστροφές από το ${REBATE_INCOME.fromYear}, δηλαδή για ενοίκια που πληρώθηκαν από το ${REBATE_INCOME.fromYear - 1} και μετά (άρθρο 3 ν. 5313/2026).`}
      </div>
    </>,
  },
  {
    id: 'poso', over: '2. Ποσό', title: 'Πόση είναι η επιστροφή;',
    body: <>
      <p className="lg-p">
        {`Είναι το ${REBATE.shareText} του ενοικίου κύριας κατοικίας που πληρώθηκε την προηγούμενη χρονιά, δηλαδή περίπου ένα μηνιαίο ενοίκιο. Το ανώτατο είναι ${CAP} τον χρόνο, συν ${PER_CHILD} για κάθε εξαρτώμενο παιδί. Αν οι γονείς έχουν χωρίσει, τα ${PER_CHILD} για κάθε παιδί τα παίρνει ο καθένας στη δική του επιστροφή (παρ. 3α).`}
      </p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table" style={{ '--tbl-min': '300px' } as CSSProperties}>
            <caption>Ενδεικτικά ποσά επιστροφής για κύρια κατοικία</caption>
            <thead><tr><th scope="col">Ενοίκιο τον μήνα</th><th scope="col">Παιδιά</th><th scope="col" className="num">Επιστροφή</th></tr></thead>
            <tbody>
              {AMOUNTS.map(r => (
                <tr key={`${r.rent}-${r.children}`}>
                  <th scope="row">{feWhole(r.rent)}</th><td>{kids(r.children)}</td><td className="num">{fe(r.got)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="lg-p" style={{ marginTop: 16 }}>
        {'Αν μέσα στη χρονιά άλλαξες σπίτι, τα ενοίκια των διαδοχικών μισθώσεων αθροίζονται.'}
      </p>
    </>,
  },
  // Η ΦΟΙΤΗΤΙΚΗ ΚΑΤΟΙΚΙΑ ΣΕ ΔΙΚΗ ΤΗΣ ΕΝΟΤΗΤΑ (27/12/2026). Ήταν τρεις προτάσεις σε τρία
  // σημεία (δικαιούχοι, ποσό, συχνές ερωτήσεις)· ο φοιτητής δεν έβρισκε επικεφαλίδα.
  // Οι ίδιες προτάσεις, με τις ίδιες παραγράφους του άρθρου 70.
  {
    id: 'foititiki-katoikia', over: '3. Φοιτητές', title: 'Τι ισχύει για τη φοιτητική κατοικία;',
    body: <>
      <p className="lg-p">
        {`Η επιστροφή δίνεται και για φοιτητική κατοικία. Το ανώτατο είναι ${feWhole(REBATE.studentCap)} τον χρόνο για κάθε φοιτητή (παρ. 3β). Για τη φοιτητική κατοικία μετρά μόνο το κριτήριο του εισοδήματος (παρ. 4).`}
      </p>
      <ul className="lg-ul">
        <li>{'Ο φοιτητής δεν κάνει δική του δήλωση: την επιστροφή την παίρνει όποιος πληρώνει το ενοίκιο.'}</li>
        <li>{'Ο φοιτητής έως 25 ετών κάνει δική του δήλωση και έχει νοικιάσει ο ίδιος την κύρια κατοικία του: ισχύουν τα ποσά της κύριας κατοικίας.'}</li>
        <li>{'Δύο αδέλφια φοιτητές στο ίδιο σπίτι: η επιστροφή δίνεται μία φορά.'}</li>
      </ul>
      <p className="lg-p">{'Και στις τρεις περιπτώσεις μετρά μόνο το κριτήριο του εισοδήματος (άρθρα 2 και 3 της Α.1132/2025).'}</p>
    </>,
  },
  {
    id: 'pote', over: '4. Πληρωμή', title: 'Πότε μπαίνει η επιστροφή ενοικίου και πώς πληρώνεται;',
    body: <>
      <p className="lg-p">
        {`Η επιστροφή πληρώνεται χωρίς αίτηση, μία φορά τον χρόνο, έως το τέλος ${NOV}, στον τραπεζικό λογαριασμό (IBAN) που έχει δηλωθεί στην ΑΑΔΕ (παρ. 2). Το ποσό βγαίνει από τη δήλωση εισοδήματος του ενοικιαστή για την προηγούμενη χρονιά, όπως είναι την τελευταία εργάσιμη του ${SEP} (παρ. 5).`}
      </p>
      <p className="lg-p">{LATE_2026}{' Το ίδιο ισχύει για την ενίσχυση του άρθρου 70Α.'}</p>
      <p className="lg-p">{'Χρειάζονται δύο προϋποθέσεις (παρ. 6):'}</p>
      <ol className="lg-ul">
        <li>{`Ο ιδιοκτήτης να έχει υποβάλει τη δήλωση πληροφοριακών στοιχείων μίσθωσης, έστω και εκπρόθεσμα, έως τις ${DECL_BY} της χρονιάς πληρωμής.`}</li>
        <li>{'Ο ενοικιαστής να έχει γράψει τον αριθμό αυτής της δήλωσης στη δήλωση εισοδήματός του.'}</li>
      </ol>
      <p className="lg-p">
        {`Από ${BANK_FROM} χρειάζεται και τρίτο: το ενοίκιο να μπαίνει σε τραπεζικό λογαριασμό του ιδιοκτήτη. Με μετρητά ο ενοικιαστής χάνει τις κρατικές ενισχύσεις για τη μίσθωση αυτή (άρθρο 210 παρ. 3 ν. 5222/2025). Ο οδηγός `}
        <Link href="/odigos/enoikio-meso-trapezas" className="lp-link" style={LINK_STYLE}>Ενοίκιο μέσω τράπεζας</Link>
        {' το εξηγεί.'}
      </p>
      <div className="po-table-box gd-table" style={{ marginTop: 14 }}>
        <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
          <table className="po-table po-stack" style={{ '--tbl-min': '300px' } as CSSProperties}>
            <caption>{`Οι ημερομηνίες για την επιστροφή του ${NEXT_YEAR}`}</caption>
            <thead><tr><th scope="col">Τι μετρά</th><th scope="col">Ποια χρονιά ή ημέρα</th></tr></thead>
            <tbody>
              <tr><th scope="row">Ενοίκια που πληρώθηκαν</th><td className="po-stack-full">{`μέσα στο ${NEXT_YEAR - 1}`}</td></tr>
              <tr><th scope="row">Δήλωση μίσθωσης από τον ιδιοκτήτη</th><td className="po-stack-full">{`έως ${DECL_BY} ${NEXT_YEAR}`}</td></tr>
              <tr><th scope="row">Φορολογική δήλωση ενοικιαστή</th><td className="po-stack-full">{`όπως είναι στο τέλος ${SEP} ${NEXT_YEAR}`}</td></tr>
              <tr><th scope="row">Αξία ακινήτων</th><td className="po-stack-full">{`από την πράξη ΕΝΦΙΑ του ${NEXT_YEAR}`}</td></tr>
              <tr><th scope="row">Πληρωμή</th><td className="po-stack-full">{`έως το τέλος ${NOV} ${NEXT_YEAR}`}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>
        {`Ανακοίνωση, όχι νόμος: την ακριβή ημέρα πίστωσης κάθε χρονιάς την ανακοινώνουν το Υπουργείο Οικονομικών και η ΑΑΔΕ. Ο νόμος ορίζει μόνο ότι η πληρωμή γίνεται έως το τέλος ${NOV}.`}
      </div>
    </>,
  },
  {
    id: 'dyo-enoikia', over: '5. Εκπαιδευτικοί και γιατροί', title: 'Δύο ενοίκια για εκπαιδευτικούς και γιατρούς στην περιφέρεια: ποιοι τα παίρνουν;',
    body: <>
      <p className="lg-p">
        {`Το άρθρο 70Α δίνει ${REGIONAL_REBATE.shareText} του ετήσιου ενοικίου σε εκπαιδευτικούς δημόσιων σχολείων (μόνιμους, αναπληρωτές, ΕΕΠ και ΕΒΠ) και σε γιατρούς, νοσηλευτές και υγειονομικό προσωπικό του Δημοσίου που υπηρετούν εκτός Αττικής και εκτός της Περιφερειακής Ενότητας Θεσσαλονίκης. Τα νησιά της Αττικής (Περιφερειακή Ενότητα Νήσων) μετρούν ως περιφέρεια. Το άρθρο δεν θέτει δικά του όρια εισοδήματος ή περιουσίας.`}
      </p>
      <p className="lg-p">
        {`Αφορά την κύρια ή τη δευτερεύουσα κατοικία που νοικιάζουν στην περιοχή όπου υπηρετούν. Αρκεί υπηρεσία για οποιοδήποτε διάστημα μέσα στη χρονιά. Όποιος παίρνει ήδη την επιστροφή του άρθρου 70 για την κύρια κατοικία του, παίρνει από το άρθρο 70Α ένα ακόμη δωδέκατο, είτε για το ίδιο σπίτι είτε για τη δευτερεύουσα κατοικία στην περιφέρεια. Το σύνολο και των δύο δεν ξεπερνά τα ${feWhole(REGIONAL_REBATE.totalCap)} τον χρόνο, συν ${feWhole(REGIONAL_REBATE.totalCapPerChild)} για κάθε εξαρτώμενο παιδί (παρ. 4).`}
      </p>
    </>,
  },
  {
    id: 'idioktitis', over: '6. Ο ιδιοκτήτης', title: 'Τι πρέπει να κάνει ο ιδιοκτήτης;',
    body: <>
      <p className="lg-p">
        {'Η επιστροφή πηγαίνει στον ενοικιαστή, αλλά εξαρτάται από τη δήλωση μίσθωσης του ιδιοκτήτη. Χωρίς αυτήν, ή με λάθος ποσό ενοικίου, ο ενοικιαστής δεν παίρνει τίποτα ή παίρνει λιγότερα.'}
      </p>
      <p className="lg-p">
        {'Η δήλωση γίνεται έως το τέλος του επόμενου μήνα από την έναρξη της μίσθωσης. Με την ίδια προθεσμία δηλώνονται κάθε τροποποίηση και η λύση. Ο '}
        <Link href="/odigos/dilosi-misthosis-taxisnet" className="lp-link" style={LINK_STYLE}>οδηγός της δήλωσης μίσθωσης</Link>
        {' τη δείχνει βήμα βήμα. Σε ποια στήλη γράφεται μετά το ενοίκιο το δείχνει η '}
        <Link href="/symplirosi-e2" className="lp-link" style={LINK_STYLE}>συμπλήρωση του Ε2</Link>.
      </p>
    </>,
  },
];

const SOURCE_LINES = [
  <>{'Επιστροφή ενοικίου (ποσό, πλαφόν, πληρωμή, προϋποθέσεις): άρθρο 70 '}{ART70}{', σελ. 2847–2848.'}</>,
  <>{'Όρια εισοδήματος από το '}{`${REBATE_INCOME.fromYear}`}{' και άρθρο 70Α (δύο ενοίκια στην περιφέρεια): άρθρα 3 και 4 '}{ART3}{'.'}</>,
  <>{`Επιστροφή του ${REBATE_2026_LATE.year} για δηλώσεις εισοδήματος που υποβλήθηκαν ή τροποποιήθηκαν από ${grDate(REBATE_2026_LATE.from)} έως ${grDate(REBATE_2026_LATE.to)}: άρθρο 1 `}<a href={SOURCES.a1293.url} {...EXT} style={LINK_STYLE}>{SOURCES.a1293.cite}</a>{', σελ. 83890–83891.'}</>,
  <>{'Επέκταση προθεσμίας για την ενημέρωση των στοιχείων: άρθρο 92 '}<a href={SOURCES.law5264.url} {...EXT} style={LINK_STYLE}>{SOURCES.law5264.cite}</a>{'.'}</>,
  <>{'Η δήλωση μίσθωσης: '}<a href={SOURCES.pol1162.url} {...EXT} style={LINK_STYLE}>{SOURCES.pol1162.cite}</a>{', όπως τροποποιήθηκε με την '}<a href={SOURCES.a1139.url} {...EXT} style={LINK_STYLE}>{SOURCES.a1139.cite}</a>{'.'}</>,
  <>{'Συγκάτοικοι, φοιτητές και ανώτατο ποσό από τη δήλωση του ιδιοκτήτη: άρθρα 2, 3 και 6 '}<a href={SOURCES.a1132.url} {...EXT} style={LINK_STYLE}>{SOURCES.a1132.cite}</a>{', σελ. 64778–64779.'}</>,
  <>{'Ενοίκιο με μετρητά: άρθρο 210 παρ. 3 '}<a href={SOURCES.law5222.url} {...EXT} style={LINK_STYLE}>{SOURCES.law5222.cite}</a>{`, σελ. 3572. Έναρξη ${BANK_FROM}: `}<a href={SOURCES.a1187.url} {...EXT} style={LINK_STYLE}>{SOURCES.a1187.cite}</a>{'.'}</>,
  'Το άρθρο 70 έχει αλλάξει δύο φορές: με τον ν. 5264/2025 (άρθρο 92) και με τον ν. 5313/2026 (άρθρα 3 και 4). Τα αρχικά όρια εισοδήματος ίσχυσαν μόνο για την επιστροφή του 2025.',
];

export default function Page() {
  return (
    <GuideDoc description={DESC}
      guide={GUIDE} h1={H1}
      notice={<LateRebateNote today={athensToday()} />}
      quick={`Η επιστροφή ενοικίου είναι το ${REBATE.shareText} του περσινού ενοικίου κύριας κατοικίας, έως ${CAP} συν ${PER_CHILD} για κάθε παιδί. Δίνεται χωρίς αίτηση, έως το τέλος ${NOV}. Τη δικαιούται όποιος έχει οικογενειακό εισόδημα έως ${INC.single} (άγαμος) ή ${INC.married} (ζευγάρι, συν ${INC.perChild} ανά παιδί), ακίνητα αξίας έως ${PROP.single} για τον άγαμο και δηλωμένη μίσθωση (άρθρο 70 ν. 5217/2025).`}
      intro={<p className="lg-p">{'Ο οδηγός παραθέτει τα εισοδηματικά κριτήρια όπως τα ορίζει ο νόμος, πόσα επιστρέφονται σε ευρώ, πότε μπαίνει η επιστροφή, τι ισχύει για τους φοιτητές και τι πρέπει να έχει κάνει ο ιδιοκτήτης.'}</p>}
      sections={SECTIONS}
      sources={SOURCE_LINES}
      // Η ΔΡΑΣΗ ΤΟΥ ΟΔΗΓΟΥ ΔΕΝ ΕΙΝΑΙ Η ΑΝΑΠΡΟΣΑΡΜΟΓΗ (27/12/2026): ο ενοικιαστής που
      // ρωτά για την επιστροφή δεν ψάχνει την αύξηση του ενοικίου του. Ώσπου να
      // υπάρξει υπολογιστής επιστροφής, η δράση δείχνει την προϋπόθεσή της.
      cta={{ over: 'Επόμενο βήμα', note: 'Οδηγός με τα βήματα και τις πηγές του.',
        title: 'Η δήλωση μίσθωσης, προϋπόθεση της επιστροφής', href: '/odigos/dilosi-misthosis-taxisnet', action: 'Η δήλωση μίσθωσης βήμα βήμα',
        text: 'Χωρίς δήλωση μίσθωσης από τον ιδιοκτήτη η επιστροφή δεν δίνεται. Ο οδηγός δείχνει ποιος την κάνει, ως πότε και πώς την αποδέχεται ο ενοικιαστής.' }}
      faqTitle="Ό,τι ρωτούν για την επιστροφή ενοικίου"
      faq={FAQ}
      about="Επιστροφή ενοικίου κύριας και φοιτητικής κατοικίας (άρθρα 70 και 70Α ν. 5217/2025)"
      glance={GLANCE}
      fine="Ο οδηγός είναι ενημερωτικός. Το αν δικαιούσαι την επιστροφή και πόση είναι το υπολογίζει η ΑΑΔΕ από τη δήλωσή σου. Ο οδηγός δεν την αντικαθιστά. Ομάδα PROPERWISE."
    />
  );
}
