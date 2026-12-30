// ═══════════════════════════════════════════════════════════════════════════
// ΔΩΡΕΑΝ ΥΠΟΛΟΓΙΣΤΗΣ ΚΑΘΑΡΗΣ ΑΠΟΔΟΣΗΣ — η δημόσια σελίδα
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΤΕΤΑΡΤΟ ΕΡΓΑΛΕΙΟ, ΩΣ ΑΠΟΦΑΣΗ ΠΡΟΪΟΝΤΟΣ
// Τα τρία που υπήρχαν μιλούν σε όποιον ΕΧΕΙ ήδη ακίνητο και ρωτά τι θα
// πληρώσει: ΕΝΦΙΑ, φόρο ενοικίων, βραχυχρόνια ή μακροχρόνια. Κανένα δεν απαντά
// στην ερώτηση που προηγείται όλων και επαναλαμβάνεται κάθε χρόνο: «αξίζει;»
//
// Και είναι η ερώτηση όπου το διαδίκτυο απαντά συστηματικά λάθος. Κάθε αγγελία
// γράφει μεικτή απόδοση — ενοίκιο επί δώδεκα διά την αξία — και ο ιδιοκτήτης τη
// συγκρίνει με μια κατάθεση, όπου το ποσοστό είναι καθαρό. Η διαφορά είναι
// συνήθως ένα τέταρτο ως ένα τρίτο του νούμερου.
//
// ΤΟ ΤΕΤΑΡΤΟ ΕΡΓΑΛΕΙΟ ΚΑΤΑΝΑΛΩΝΕΙ ΤΑ ΤΡΙΑ, ΔΕΝ ΤΑ ΕΠΑΝΑΛΑΜΒΑΝΕΙ. Ο φόρος
// έρχεται από την ίδια φορολογική λογική με τον υπολογιστή ενοικίων, ο ΕΝΦΙΑ
// είναι πεδίο με σύνδεσμο προς τον δικό του υπολογιστή και η βραχυχρόνια μένει
// έξω με ρητή αναφορά. Καμία γραμμή νομοθεσίας δεν ξαναγράφεται εδώ.
//
// ΚΟΣΤΟΣ: μηδέν. Στατική απόδοση, ο υπολογισμός γίνεται στη συσκευή, κανένα
// αίτημα σε βάση, κανένα AI, καμία εξωτερική υπηρεσία.
// ═══════════════════════════════════════════════════════════════════════════
import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { athensParts, athensToday } from '@/lib/core/time';
import { PublicHeader, PublicFooter, JsonLd, SectionHead, ToolLede, ToolSources, ToolCta, TOOL_PRIVACY_FAQ, WRAP, WRAP_PAD } from '../PublicChrome';
import { ToolGuides } from '../odigos/ToolGuides';
import { hy } from '@/components/Hyphen';
import { shareImage } from '../og/share';
import { publicMetadata } from '../publicMetadata';
import { toolAppNode, toolBreadcrumb } from '../toolSeo';
import { organizationNode } from '@/lib/seo/organization';
import { ApodosiCalculator } from './ApodosiCalculator';
import { YieldAnswers } from './Answers';
import { rentalIncomeTax } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/accounting/statement';
import { feWhole } from '@/lib/core/format';
import { ratePct } from '../odigos/taxText';
import { PAGE_UPDATED, limitsChecked } from '../pageUpdated';
import { ToolRead } from '../ToolRead';
import type { GlanceFact } from '../Glance';
import { guideAt } from '../odigos/guides';

// ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΤΗΣ ΑΠΑΝΤΗΣΗΣ ΒΓΑΙΝΕΙ ΑΠΟ ΤΗ ΜΗΧΑΝΗ, ΟΧΙ ΑΠΟ ΤΟ ΧΕΡΙ. Τα 1.197€,
// 2.293€ και 1.096€ ήταν γραμμένα στο κείμενο: την επόμενη αλλαγή κλίμακας ή
// τεκμαρτής έκπτωσης θα έλεγαν άλλα από τον υπολογιστή της ίδιας σελίδας.
const EX_RENT = 8400;
const EX_OTHER = 20000;
const exTaxable = (gross: number) => gross * (1 - PRESUMPTIVE_DEDUCTION_RATE);
const EX_ALONE = rentalIncomeTax(exTaxable(EX_RENT));
const EX_ON_TOP = rentalIncomeTax(exTaxable(EX_RENT + EX_OTHER)) - rentalIncomeTax(exTaxable(EX_OTHER));

// Το ερώτημα μπροστά (έλεγχος SEO 14/12/2026): «υπολογισμός απόδοσης ακινήτου».
const TITLE = 'Καθαρή απόδοση ακινήτου: υπολογισμός με φόρο και ΕΝΦΙΑ';
// Ως 155 χαρακτήρες, όσα δείχνει το αποτέλεσμα αναζήτησης: τα 230 της πρώτης
// γραφής κόβονταν πάνω στο «δικό σου κλιμάκιο», δηλαδή στο διαφοροποιό.
const DESC =
  'Υπολόγισε πόσο αποδίδει το ακίνητό σου μετά τον φόρο, τον ΕΝΦΙΑ και τις δαπάνες. '
  + 'Βλέπεις μεικτή και καθαρή απόδοση, με το δικό σου κλιμάκιο.';
const URL = siteUrl('/kathari-apodosi');

// Ο τίτλος είναι απόλυτος και η εικόνα κοινοποίησης μπαίνει πάντα (publicMetadata).
export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('kathari-apodosi') });

// Οι ερωτήσεις που κάνει πραγματικά ο ιδιοκτήτης, με απαντήσεις που στέκουν. Το
// ίδιο περιεχόμενο τροφοδοτεί και το δομημένο σχήμα παρακάτω — μία πηγή, ώστε να
// μη διαφωνήσουν ποτέ η σελίδα και ό,τι διαβάζει η μηχανή αναζήτησης.
const FAQ: { q: string; a: string; link?: { text: string; href: string } }[] = [
  {
    q: 'Γιατί ο φόρος εξαρτάται από τα άλλα ενοίκια;',
    a: 'Επειδή η κλίμακα των ενοικίων είναι προοδευτική στο σύνολο του εισοδήματος '
     + `από ακίνητα, όχι ανά ακίνητο. Ένα διαμέρισμα με ${feWhole(EX_RENT)} ενοίκια τον χρόνο κοστίζει `
     + `${feWhole(EX_ALONE)} φόρο αν είναι το μοναδικό και ${feWhole(EX_ON_TOP)} αν δηλώνονται ήδη άλλα `
     + `${feWhole(EX_OTHER)}. Ίδιο ακίνητο, διαφορά ${feWhole(EX_ON_TOP - EX_ALONE)} τον χρόνο. Γι’ αυτό ο υπολογιστής `
     + 'ρωτά τι άλλο δηλώνεται.',
  },
  {
    q: 'Ποιες δαπάνες αφαιρούνται στην καθαρή απόδοση;',
    a: 'Συντήρηση και επισκευές, ασφάλιση, τα κοινόχρηστα που βαρύνουν τον ιδιοκτήτη '
     + `και τυχόν αμοιβή διαχείρισης. Μετρούν τα πραγματικά ποσά. Η τεκμαρτή έκπτωση ${ratePct(PRESUMPTIVE_DEDUCTION_RATE)} του νόμου `
     + 'μειώνει τον φόρο και δεν αντιστοιχεί σε όσα πραγματικά ξοδεύονται. Ο υπολογιστής την εφαρμόζει ήδη.',
  },
  {
    q: 'Περιλαμβάνεται η άνοδος της αξίας του ακινήτου;',
    a: 'Όχι. Ο υπολογισμός αφορά μόνο την ταμειακή απόδοση της χρονιάς. Η μεταβολή '
     + 'της αξίας δεν είναι εισόδημα μέχρι να πουληθεί το ακίνητο, δεν είναι '
     + 'προβλέψιμη και δεν την επινοούμε.',
  },
  {
    q: 'Πού αναγράφεται ο ΕΝΦΙΑ του ακινήτου;',
    a: 'Είναι γραμμένος στο εκκαθαριστικό της ΑΑΔΕ. Χωρίς αυτό πρόχειρο, ο '
     + 'υπολογιστής ΕΝΦΙΑ τον εκτιμά από τα τετραγωνικά και την τιμή ζώνης.',
    // Ο υπολογιστής ΕΝΦΙΑ είναι ΑΛΛΗ σελίδα· η απάντηση έλεγε «της ίδιας σελίδας»
    // και δεν έδειχνε πού. Στη σελίδα η φράση γίνεται σύνδεσμος· στο δομημένο
    // σχήμα μένει κείμενο.
    link: { text: 'υπολογιστής ΕΝΦΙΑ', href: '/ypologismos-enfia' },
  },
  {
    q: 'Ο υπολογισμός ισχύει και για βραχυχρόνια μίσθωση;',
    a: 'Όχι. Η βραχυχρόνια έχει τέλος ανθεκτικότητας ανά διανυκτέρευση, προμήθεια '
     + 'πλατφόρμας που δεν εκπίπτει για το φυσικό πρόσωπο, λειτουργικά έξοδα ανά διανυκτέρευση και '
     + 'δικά της όρια πριν θεωρηθεί επιχειρηματική δραστηριότητα. Τη συγκρίνει '
     + 'χωριστά ο υπολογιστής «Βραχυχρόνια ή μακροχρόνια».',
  },
  TOOL_PRIVACY_FAQ,
];

// Η ΑΠΑΝΤΗΣΗ ΣΤΗΝ ΑΡΧΗ ΤΟΥ ΚΕΙΜΕΝΟΥ (22/12/2026), με το ίδιο παράδειγμα της
// μηχανής με τις συχνές ερωτήσεις (app/ToolRead.tsx).
const GUIDE = guideAt('/odigos/kathari-apodosi-akinitou');
const QUICK = {
  q: 'Πώς υπολογίζεται η καθαρή απόδοση ακινήτου;',
  a: 'Καθαρή απόδοση είναι το ετήσιο ενοίκιο μείον φόρο, ΕΝΦΙΑ και δαπάνες, διά την αξία του ακινήτου· η μεικτή είναι '
   + `ενοίκιο διά αξία. Ο φόρος μετρά στο δικό σου κλιμάκιο: ${feWhole(EX_RENT)} ενοίκια τον χρόνο πληρώνουν ${feWhole(EX_ALONE)} `
   + `μόνα τους και ${feWhole(EX_ON_TOP)} πάνω σε άλλα ${feWhole(EX_OTHER)}.`,
};
const GLANCE: readonly GlanceFact[] = [
  { k: 'Τεκμαρτή έκπτωση', v: ratePct(PRESUMPTIVE_DEDUCTION_RATE) },
  { k: `Φόρος για ${feWhole(EX_RENT)}`, v: `${feWhole(EX_ALONE)} ως ${feWhole(EX_ON_TOP)}` },
];

export default function Page() {
  const { year } = athensParts();
  const jsonLd = {
    '@context': 'https://schema.org',
    // Ο ΟΡΓΑΝΙΣΜΟΣ ΚΑΙ ΕΔΩ (έλεγχος SEO 14/12/2026), όπως στο toolJsonLd: οι
    // άλλοι υπολογιστές δήλωναν συντάκτη και εκδότη, αυτός κανέναν.
    '@graph': [
      organizationNode(),
      toolAppNode({ name: 'Υπολογισμός καθαρής απόδοσης ακινήτου', url: URL, description: DESC }),
      toolBreadcrumb('/kathari-apodosi'),
      {
        '@type': 'FAQPage',
        mainEntity: FAQ.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      {/* Το δομημένο σχήμα παράγεται από τον ΙΔΙΟ πίνακα FAQ που αποδίδεται
          παρακάτω, ώστε να μην μπορεί να πει άλλα η σελίδα και άλλα το σχήμα. */}
      <JsonLd data={jsonLd} />

      <PublicHeader current="ergaleia" entry="calculator" />

      <main style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          Καθαρή απόδοση ακινήτου: πόσο αποδίδει πραγματικά
        </h1>
        <ToolLede>Μεικτή και καθαρή απόδοση δίπλα δίπλα, με τον φόρο στο πραγματικό κλιμάκιο.</ToolLede>

        {/* Ο υπολογιστής διαβάζει τη διεύθυνση, άρα θέλει όριο αναμονής: χωρίς
            αυτό ολόκληρη η σελίδα βγαίνει από τη στατική απόδοση και χάνει το
            SEO για το οποίο υπάρχει. Η εφεδρεία έχει το ίδιο ύψος με τη φόρμα,
            ώστε το κείμενο από κάτω να μην αναπηδήσει μόλις φορτώσει. */}
        <Suspense fallback={<div style={{ minHeight: 460 }} aria-hidden/>}>
          <ApodosiCalculator year={year} today={athensToday()} cta={
            <ToolCta tool="/kathari-apodosi"
              title="Η απόδοση με τα πραγματικά σου έξοδα"
              body="Το ενοίκιο που έγραψες περνά στο πρώτο ακίνητο και κάθε νέα δαπάνη αλλάζει την απόδοση."
            />
          }/>
        </Suspense>

        <ToolSources kind="yield" checked={limitsChecked('/kathari-apodosi')} updated={PAGE_UPDATED['/kathari-apodosi']} />

        <ToolRead quick={QUICK} glance={GLANCE} link={{ href: GUIDE.href, label: `Ο οδηγός: ${GUIDE.title}` }}>

          <YieldAnswers year={year} />

        <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
          <SectionHead over="Συχνές ερωτήσεις" title="Ό,τι ρωτούν πριν αγοράσουν" />
          <div style={{ borderBottom: '1px solid var(--border-subtle)' }}>
            {FAQ.map(f => (
              <details key={f.q} className="lp-faq">
                <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '17px 0', fontSize: 15,
                  fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                  {f.q}
                  <span className="lp-plus" style={{ color: 'var(--accent)', fontSize: 20, fontWeight: 450,
                    lineHeight: 1, transition: 'transform .2s', flexShrink: 0 }}>+</span>
                </summary>
                <p className="po-just" style={{ margin: '0 0 18px', fontSize: 15, lineHeight: 1.65, color: 'var(--text-secondary)' }}>
                  {f.link && f.a.includes(f.link.text) ? <>
                    {hy(f.a.slice(0, f.a.indexOf(f.link.text)))}
                    <Link href={f.link.href} className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
                      {f.link.text}
                    </Link>
                    {hy(f.a.slice(f.a.indexOf(f.link.text) + f.link.text.length))}
                  </> : hy(f.a)}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Τα τέσσερα εργαλεία είναι μια αλυσίδα, όχι τέσσερις άσχετες σελίδες
            που τυχαίνει να ζουν στο ίδιο domain. */}
        <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          <SectionHead over="Και μετά" title="Τα δύο ποσά που χρειάζεται ο υπολογισμός" />
          <p className="po-just" style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>{hy(<>
            Ο{' '}
            <Link href="/ypologismos-enfia" className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              ΕΝΦΙΑ
            </Link>{' '}βγαίνει από τα τετραγωνικά και την τιμή ζώνης και ο{' '}
            <Link href="/ypologismos-forou-enoikion" className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              φόρος ενοικίων
            </Link>{' '}αναλυτικά, κλιμάκιο προς κλιμάκιο. Για διάθεση σε
            βραχυχρόνια μίσθωση, η{' '}
            <Link href="/vraxyxronia-i-makroxronia" className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              σύγκριση βραχυχρόνιας και μακροχρόνιας
            </Link>{' '}δείχνει από ποια πληρότητα και πάνω συμφέρει. Η απόδοση εδώ δεν
            αφαιρεί δάνειο· για αγορά με στεγαστικό, ο{' '}
            <Link href="/ypologismos-stegastikou-daneiou" className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              υπολογισμός δόσης
            </Link>{' '}δείχνει τη μηνιαία δόση.
          </>)}</p>
        </section>
        <ToolGuides tool="/kathari-apodosi" />
        </ToolRead>
      </main>

      <PublicFooter entry="calculator" />
    </div>
  );
}
