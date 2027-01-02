// ═══════════════════════════════════════════════════════════════════════════
// ΒΡΑΧΥΧΡΟΝΙΑ Ή ΜΑΚΡΟΧΡΟΝΙΑ — η δημόσια σελίδα
// ─────────────────────────────────────────────────────────────────────────
// ΤΡΙΤΟ ΔΩΡΕΑΝ ΕΡΓΑΛΕΙΟ ΚΑΙ ΤΟ ΠΙΟ ΑΚΡΙΒΟ ΣΕ ΣΥΝΕΠΕΙΕΣ. Οι δύο πρώτοι
// υπολογιστές απαντούν σε ερώτηση πληροφορίας («πόσο φόρο», «πόσο ΕΝΦΙΑ»).
// Αυτός απαντά σε ερώτηση ΑΠΟΦΑΣΗΣ: κάποιος θα βγάλει ή θα βάλει ενοικιαστή με
// βάση το νούμερο. Γι' αυτό η λογική ζει σε δικό της αρχείο με 36 δοκιμές
// (lib/tools/shortVsLong.ts) και η σελίδα γράφει ρητά κάθε παραδοχή.
//
// ΓΙΑΤΙ ΦΕΡΝΕΙ ΕΠΙΣΚΕΨΕΙΣ. Είναι η πιο συζητημένη ερώτηση της ελληνικής αγοράς
// ακινήτων και δεν την απαντά σωστά κανείς: τα εργαλεία που κυκλοφορούν
// πολλαπλασιάζουν τιμή επί νύχτες. Η διαφορά μας δεν είναι το σχέδιο, είναι ότι
// μετράμε το τέλος ανθεκτικότητας, την προμήθεια που δεν εκπίπτει και το
// ανέβασμα κλιμακίου — δηλαδή ακριβώς τα τέσσερα που κάνουν τη σύγκριση να
// γυρίσει ανάποδα.
//
// Κόστος λειτουργίας: μηδέν. Υπολογισμός στη συσκευή, καμία εγγραφή.
// ═══════════════════════════════════════════════════════════════════════════
import { STR_FEE_EXEMPTION_FAQ_ONLY } from '../odigos/strText';
import { STR_DAY_CAP_TEXT, STR_FREEZE_WHERE } from '../odigos/strRules';
import { VACANT_TERMS, VACANT_WINDOW } from '@/lib/accounting/updates2026';
import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { PublicHeader, PublicFooter, JsonLd, SectionHead, ToolLede, ToolSources, ToolCta, TOOL_PRIVACY_FAQ, WRAP, WRAP_PAD } from '../PublicChrome';
import { ToolGuides } from '../odigos/ToolGuides';
import { hy } from '@/components/Hyphen';
import { shareImage } from '../og/share';
import { publicMetadata } from '../publicMetadata';
import { toolAppNode, toolBreadcrumb } from '../toolSeo';
import { organizationNode } from '@/lib/seo/organization';
import { ShortVsLongCalculator } from './ShortVsLongCalculator';
import { ShortAnswers } from './Answers';
import { REGULATORY_UPDATES_2026 } from '@/lib/accounting/updates2026';

// Ο κανόνας ΑΜΑ διαβάζεται εδώ στον server και περνά στον υπολογιστή ως δεδομένα.
const AMA_RULE = REGULATORY_UPDATES_2026.find(u => u.id === 'ama-red-zones');
import { PAGE_UPDATED, limitsChecked } from '../pageUpdated';
import { ToolRead } from '../ToolRead';
import type { GlanceFact } from '../Glance';
import { guideAt } from '../odigos/guides';
import { compareShortVsLong, shortVsLongInput } from '@/lib/tools/shortVsLong';
import { fe, feWhole, fpWhole } from '@/lib/core/format';
import { SPEC } from './spec';

// Η ΑΠΑΝΤΗΣΗ ΣΤΗΝ ΑΡΧΗ ΤΟΥ ΚΕΙΜΕΝΟΥ (22/12/2026): το παράδειγμα που ανοίγει η
// φόρμα, από τη μηχανή της (lib/tools/shortVsLong.ts), όχι γραμμένο στο χέρι.
const EX_IN = shortVsLongInput(SPEC);
const EX = compareShortVsLong(EX_IN);
const GUIDE = guideAt('/odigos/airbnb-takk-2026');
const QUICK = {
  q: 'Συμφέρει η βραχυχρόνια ή η μακροχρόνια μίσθωση;',
  a: 'Η βραχυχρόνια συμφέρει πάνω από την πληρότητα ισορροπίας, μετά από φόρο και έξοδα. '
   + `Με ${feWhole(EX_IN.monthlyRent)} τον μήνα η μακροχρόνια αφήνει ${fe(EX.long.net)}· με `
   + `${feWhole(EX_IN.nightlyPrice)} τη βραδιά η βραχυχρόνια την περνά `
   + (EX.breakEvenPct === null ? 'σε καμία πληρότητα.' : `από ${fpWhole(Math.ceil(EX.breakEvenPct))} πληρότητα.`)
   + ' Με άλλα ποσά το όριο αλλάζει.',
};

// Τίτλος ≤60 και περιγραφή ≤160 χαρακτήρες: ό,τι περισσεύει κόβεται στα
// αποτελέσματα αναζήτησης (ήταν 63 και 263).
const TITLE = 'Βραχυχρόνια ή μακροχρόνια μίσθωση: ποια συμφέρει';
const DESC =
  'Σύγκρινε τι αφήνει η βραχυχρόνια και η μακροχρόνια μίσθωση μετά από φόρους '
  + 'και προμήθειες. Δες με ποια πληρότητα συμφέρει καθεμία.';
// Τα ίδια τρία νούμερα με την αγγλική σελίδα, από το παράδειγμα της φόρμας.
const GLANCE: readonly GlanceFact[] = [
  { k: 'Μακροχρόνια, καθαρό', v: fe(EX.long.net) },
  { k: `Βραχυχρόνια στο ${fpWhole(EX_IN.occupancyPct)}`, v: fe(EX.short.net) },
  ...(EX.breakEvenPct === null ? [] : [{ k: 'Πληρότητα ισορροπίας', v: fpWhole(Math.ceil(EX.breakEvenPct)) }]),
];

const URL = siteUrl('/vraxyxronia-i-makroxronia');

// Ο τίτλος είναι απόλυτος και η εικόνα κοινοποίησης μπαίνει πάντα (publicMetadata).
export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('vraxyxronia-i-makroxronia') });

// Οι ερωτήσεις που κάνει πραγματικά ο ιδιοκτήτης πριν αποφασίσει. Ίδια πηγή για
// τη σελίδα και για το δομημένο σχήμα, ώστε να μη διαφωνήσουν ποτέ.
const FAQ: { q: string; a: string }[] = [
  {
    q: 'Τι είναι το τέλος ανθεκτικότητας (ΤΑΚΚ) και ποιος το πληρώνει;',
    a: 'Είναι τέλος ανά διανυκτέρευση, πάνω από την τιμή του καταλύματος: ο οικοδεσπότης το εισπράττει από τον '
     + 'επισκέπτη και το αποδίδει στο κράτος. Δεν είναι έσοδό του και δεν μειώνει τα καθαρά του, '
     + 'αυξάνει όμως το τι πληρώνει ο επισκέπτης, άρα και το πόσο ανταγωνιστικό είναι το ακίνητο. '
     + 'Είναι υψηλότερο στην υψηλή περίοδο (Απρίλιος έως Οκτώβριος) και εξαρτάται από '
     + 'τον τύπο και το μέγεθος του ακινήτου.',
  },
  {
    q: 'Η προμήθεια της πλατφόρμας εκπίπτει;',
    a: 'Για φυσικό πρόσωπο που δηλώνει εισόδημα από ακίνητη περιουσία, όχι: ο φόρος υπολογίζεται '
     + 'στο ακαθάριστο με την τεκμαρτή έκπτωση 5%, ανεξάρτητα από το τι κράτησε η πλατφόρμα. '
     + 'Πρακτικά φορολογείται και ποσό που δεν εισπράχθηκε ποτέ και γι’ αυτό η προμήθεια '
     + 'μετράει διπλά στη σύγκριση.',
  },
  {
    q: 'Γιατί το αποτέλεσμα διαφέρει από το «τιμή επί 365»;',
    a: 'Επειδή από εκείνο τον πολλαπλασιασμό λείπουν πέντε πράγματα: η πληρότητα, το τέλος '
     + 'ανθεκτικότητας, η προμήθεια της πλατφόρμας, τα λειτουργικά (καθαριότητα, αναλώσιμα, ρεύμα, '
     + 'νερό, ίντερνετ) και το ανέβασμα φορολογικού κλιμακίου. Στη μακροχρόνια τα λειτουργικά τα '
     + 'πληρώνει ο ενοικιαστής.',
  },
  {
    q: 'Υπάρχει όριο ημερών τον χρόνο;',
    a: 'Γενικό όχι. Βραχυχρόνια είναι μίσθωση έως 59 ημερών χωρίς υπηρεσίες πέρα από τα κλινοσκεπάσματα· το όριο '
     + `αφορά κάθε μίσθωση χωριστά, όχι το σύνολο του έτους. ${STR_DAY_CAP_TEXT}`,
  },
  {
    q: 'Τι κερδίζω αν γυρίσω από βραχυχρόνια σε μακροχρόνια;',
    a: `Ενοίκιο χωρίς φόρο για ${VACANT_TERMS.months} μήνες, αν το σπίτι είναι έως ${VACANT_TERMS.maxSqm} τ.μ., την προηγούμενη χρονιά δόθηκε μόνο για βραχυχρόνια `
     + `και το νέο συμβόλαιο είναι τουλάχιστον ${VACANT_TERMS.minLeaseYears} ετών. Το συμβόλαιο υπογράφεται έως τις ${VACANT_WINDOW.split('–')[1]} και οι παλιές βραχυχρόνιες `
     + 'μισθώσεις πρέπει να έχουν δηλωθεί. Αν γυρίσεις σε βραχυχρόνια, η απαλλαγή σταματά (άρθρο 72 παρ. 91 ΚΦΕ, άρθρο 13 ν. 5355/2026).',
  },
  {
    q: 'Τι αλλάζει από τα τρία ακίνητα και πάνω;',
    a: 'Αλλάζει το καθεστώς, όχι μόνο ο συντελεστής. Με τρία ή περισσότερα ακίνητα σε βραχυχρόνια '
     + 'μίσθωση, το φυσικό πρόσωπο κάνει έναρξη επιχειρηματικής δραστηριότητας: φορολογείται με '
     + 'την κλίμακα της επιχειρηματικής δραστηριότητας και όχι με αυτήν των ενοικίων, χάνει την '
     + 'τεκμαρτή έκπτωση 5%, οφείλει τέλος παρεπιδημούντων 0,5%, υποβάλλει ΦΠΑ 13% επί του '
     + 'μισθώματος και του τέλους παρεπιδημούντων και τηρεί βιβλία κατά τα ΕΛΠ. Ο υπολογιστής '
     + `εδώ αφορά φυσικό πρόσωπο με έως δύο ακίνητα. ${STR_FEE_EXEMPTION_FAQ_ONLY}`,
  },
  {
    q: 'Επιτρέπεται η βραχυχρόνια παντού;',
    a: `Όχι παντού. ${STR_FREEZE_WHERE} Έλεγξε τη ζώνη πριν αποφασίσεις.`,
  },
  TOOL_PRIVACY_FAQ,
];

export default function Page() {
  const jsonLd = {
    '@context': 'https://schema.org',
    // Ο ΟΡΓΑΝΙΣΜΟΣ ΚΑΙ ΕΔΩ (έλεγχος SEO 14/12/2026), όπως στο toolJsonLd: οι
    // άλλοι υπολογιστές δήλωναν συντάκτη και εκδότη, αυτός κανέναν.
    '@graph': [
      organizationNode(),
      toolAppNode({ name: 'Βραχυχρόνια ή μακροχρόνια μίσθωση', url: URL, description: DESC }),
      toolBreadcrumb('/vraxyxronia-i-makroxronia'),
      {
        '@type': 'FAQPage',
        mainEntity: FAQ.map(f => ({
          '@type': 'Question', name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />

      <PublicHeader current="ergaleia" entry="calculator" />

      <main style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          Βραχυχρόνια ή μακροχρόνια μίσθωση: ποια συμφέρει
        </h1>
        {/* Ίδια δομή με τους δύο αδελφούς υπολογιστές: η υπόσχεση κλείνει με την
            άνω τελεία της, η εγγύηση απορρήτου πιάνει δική της σειρά και η
            υποσημείωση ακολουθεί σε δική της σειρά. */}
        <ToolLede>Με το τέλος ανθεκτικότητας (ΤΑΚΚ), την προμήθεια, τα λειτουργικά και τον φόρο ενοικίων.</ToolLede>

        {/* Ο υπολογιστής διαβάζει τη διεύθυνση, άρα θέλει όριο αναμονής: χωρίς
            αυτό, ολόκληρη η σελίδα θα έβγαινε από τη στατική απόδοση και θα
            έχανε το SEO για το οποίο υπάρχει. */}
        <Suspense fallback={<div style={{ minHeight: 480 }} aria-hidden/>}>
          <ShortVsLongCalculator today={athensToday()} amaRule={AMA_RULE} cta={
            <ToolCta tool="/vraxyxronia-i-makroxronia"
              title="Με όποια μίσθωση, τα έξοδα σε τάξη"
              body="Το ενοίκιο που έγραψες περνά στο πρώτο ακίνητο και τα στοιχεία του Ε2 ετοιμάζονται για τον λογιστή."
            />
          }/>
        </Suspense>

        <ToolSources kind="short" checked={limitsChecked('/vraxyxronia-i-makroxronia')} updated={PAGE_UPDATED['/vraxyxronia-i-makroxronia']} />

        <ToolRead quick={QUICK} glance={GLANCE} link={{ href: GUIDE.href, label: GUIDE.title }}>

          <ShortAnswers />

        <section className="po-tool-more" style={{ marginTop: 'clamp(44px,6vw,72px)' }}>
          <SectionHead over="Συχνές ερωτήσεις" title="Ό,τι ρωτούν πριν αποφασίσουν" />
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
                  {hy(f.a)}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Ο ΟΔΗΓΟΣ ΕΙΝΑΙ Η ΕΠΟΜΕΝΗ ΑΝΑΓΝΩΣΗ, ΟΧΙ ΥΠΟΣΗΜΕΙΩΣΗ. Η σύγκριση δίνει
            το ποιο συμφέρει· όποιος διάλεξε βραχυχρόνια έχει έναν αναλυτικό
            οδηγό για το τέλος και τον φόρο της, με πηγές και παραδείγματα. Ο
            σύνδεσμος στέκει εδώ ώστε να τον βρίσκει τη στιγμή της ερώτησης. */}
        <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          <SectionHead over="Ο αναλυτικός οδηγός" title="Το τέλος και ο φόρος της βραχυχρόνιας" />
          <p className="po-just" style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>{hy(<>
            Η σύγκριση δείχνει ποιο συμφέρει· ο οδηγός{' '}
            <Link href="/odigos/airbnb-takk-2026" className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              Φορολογία Airbnb 2027
            </Link>{' '}εξηγεί το τέλος ανά διανυκτέρευση, τον φόρο της βραχυχρόνιας μίσθωσης και το τέλος παρεπιδημούντων, με παραδείγματα σε ευρώ.
          </>)}</p>
        </section>

        {/* ΤΑ ΤΡΙΑ ΕΡΓΑΛΕΙΑ ΕΙΝΑΙ ΜΙΑ ΑΛΥΣΙΔΑ, ΟΧΙ ΤΡΕΙΣ ΣΕΛΙΔΕΣ. Όποιος
            αποφάσισε τρόπο εκμετάλλευσης έχει αμέσως δύο ακόμη ερωτήσεις και
            τις απαντούν οι διπλανές σελίδες. */}
        <section className="po-tool-more" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          <SectionHead over="Και μετά" title="Ο φόρος και ο ΕΝΦΙΑ υπολογίζονται χωριστά" />
          <p className="po-just" style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>{hy(<>
            Η σύγκριση δείχνει τι αφήνει κάθε επιλογή. Τον ίδιο τον φόρο των ενοικίων τον δίνει ο{' '}
            <Link href="/ypologismos-forou-enoikion" className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              υπολογισμός φόρου ενοικίων
            </Link> και τον φόρο κατοχής, που οφείλεται με κάθε επιλογή, ο{' '}
            <Link href="/ypologismos-enfia" className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              υπολογισμός ΕΝΦΙΑ
            </Link>. Και για το τι μένει στο τέλος ως ποσοστό της αξίας του ακινήτου, η{' '}
            <Link href="/kathari-apodosi" className="lp-link" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              καθαρή απόδοση
            </Link>.
          </>)}</p>
        </section>
        <ToolGuides tool="/vraxyxronia-i-makroxronia" />
        </ToolRead>
      </main>

      <PublicFooter entry="calculator" />
    </div>
  );
}
