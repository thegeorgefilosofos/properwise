// ═══════════════════════════════════════════════════════════════════════════
// /sygkrisi-excel-myaade: ΓΙΑΤΙ ΟΧΙ ΑΠΛΩΣ EXCEL Ή ΤΟ myAADE (14/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ (απόφαση ιδιοκτήτη 14/12/2026). Η ερώτηση που κάνει ο
// ιδιοκτήτης πριν από τα πακέτα. Η θέση: το myAADE
// δίνει το Ε2 προσυμπληρωμένο· το PROPERWISE είναι η ανεξάρτητη απόδειξη που το
// ελέγχει. Το Excel κρατά ό,τι του γραφτεί αλλά δεν ξέρει κανόνα.
//
// ΚΑΝΟΝΑΣ ΣΥΝΤΑΞΗΣ, ΟΠΩΣ ΣΤΟ /logistes. Κάθε πρόταση για το προϊόν αντιστοιχεί
// σε κάτι που κάνει ήδη ο κώδικας:
//   · σύγκριση με το προσυμπληρωμένο: app/dashboard/components/E2ReconcileCard.tsx
//   · Ε2 σε Excel ανά ΑΦΜ: app/api/e2/export (`e2_export`, από το δωρεάν πακέτο)
//   · έλεγχος δήλωσης μίσθωσης (ΑΦΜ, ΑΤΑΚ, προθεσμία): lib/tax/leaseDeclaration.ts
//   · ΕΝΦΙΑ με τις εκπτώσεις του νόμου: lib/billing/enfia.ts
//   · προθεσμίες ανά ακίνητο και email: obligations.ts, send-reminders
//   · ενοικιαστής και εισπράξεις: `rent_collection`, από το δωρεάν πακέτο
// Ονομα πακέτου, ακίνητα και σαρώσεις από το PLANS· κάθε λέξη τιμής από το
// lib/legal/billingWords.ts. Καμία εταιρεία δεν ονομάζεται: το Excel και το
// myAADE είναι εργαλεία που έχει ήδη ο ιδιοκτήτης. Ούτε η σύνδεση myDATA (πίσω
// από κλειστή σημαία) ούτε εφαρμογή κινητού: ό,τι δεν υπάρχει δεν γράφεται.
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΗΣ ΣΥΝΑΡΤΗΣΗ, όπως το /methodologia: το next.config.ts την
// ξαναγράφει στο `SYGKRISI_INTERNAL` του διανομέα του /en.
//
// ΧΩΡΙΣ ΟΡΑΤΗ ΗΜΕΡΟΜΗΝΙΑ, όπως το /logistes: η ημερομηνία του χάρτη ζει με το
// χέρι στο app/pageUpdated.ts και αλλάζει μαζί με το κείμενο.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { T } from '@/components/tokens';
import { siteUrl, SITE, PRODUCT_NAME } from '@/lib/core/site';
import { PLANS, SOLD_PAID_PLANS, FREE_SCANS_PER_MONTH } from '@/lib/billing/plans';
import { PLAN_FEATURES } from '@/lib/billing/planFeatures';
import { freePlanPrice, priceFrom, pricingFromLine } from '@/lib/legal/billingWords';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { organizationNode, ORG_REF } from '@/lib/seo/organization';
import { PublicHeader, PublicFooter, JsonLd, ToolCta, WRAP, WRAP_PAD } from '../PublicChrome';
import { HubLink } from '../HubParts';
import { TRUST_LINE } from '../trustLine';
import { publicMetadata } from '../publicMetadata';
import { shareImage } from '../og/share';
import { Crumbs, Section, TwoCol, FactCard, LinkBox, FaqGrid, type FaqItem } from '../thema/parts';
import { METHOD_PATH, METHOD_LABEL } from '../thema/hubs';
import { SYGKRISI_PATH, SYGKRISI_LABEL } from './path';

const URL = siteUrl(SYGKRISI_PATH);
// Κάτω από 52 χαρακτήρες, ώστε να χωρά και το « · PROPERWISE» (TITLE_MAX).
const TITLE = 'Excel ή myAADE για τα ακίνητα: τι κάνει το καθένα';
const DESC = 'Το myAADE δίνει το Ε2 προσυμπληρωμένο και το Excel κρατά ό,τι γραφτεί. '
  + 'Τι μένει απέξω: ο έλεγχος του Ε2, ο ΕΝΦΙΑ, οι προθεσμίες και το αρχείο του λογιστή.';

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('sygkrisi-excel-myaade') });

const FREE = PLANS.free;
/** «ένα ακίνητο», «3 ακίνητα»: το όριο του πακέτου από το PLANS. */
const propertiesWord = (n: number) => (n === 1 ? 'ένα ακίνητο' : `${n} ακίνητα`);
/** Η φθηνότερη μηνιαία τιμή από τα πακέτα που πωλούνται (όχι το `solo`), για τη γραμμή «από … τον μήνα» του billingWords. */
export const PAID_FROM = Math.min(...SOLD_PAID_PLANS.map(id => PLANS[id].priceMonthly));

const P = { fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: `0 0 ${T.sp.lg}px`, textWrap: 'pretty' } as const;
const STRONG = { color: 'var(--text-primary)', fontWeight: 600 } as const;

/** Μία γραμμή του πίνακα: τι κάνει το καθένα για το ίδιο θέμα. */
interface Row { topic: string; aade: string; excel: string; app: string }

const ROWS: readonly Row[] = [
  {
    topic: 'Ε2 των ενοικίων',
    aade: 'Δίνει το έντυπο προσυμπληρωμένο, από τα στοιχεία της ΑΑΔΕ.',
    excel: 'Δεν ξέρει το έντυπο. Οι στήλες στήνονται με το χέρι.',
    app: 'Συγκρίνει το προσυμπληρωμένο μίσθωση προς μίσθωση με το αρχείο του ιδιοκτήτη και γράφει κάθε διαφορά.',
  },
  {
    topic: 'Ενοίκια, δαπάνες, ενοικιαστές',
    aade: 'Δείχνει ό,τι έχει δηλωθεί στην ΑΑΔΕ.',
    excel: 'Κρατά ό,τι γραφτεί με το χέρι, χωρίς έλεγχο.',
    app: 'Ενοίκια, εισπράξεις, δαπάνες και ενοικιαστής ανά ακίνητο, όλη τη χρονιά.',
  },
  {
    topic: 'Δήλωση μίσθωσης',
    aade: 'Εκεί υποβάλλεται.',
    excel: 'Δεν την ελέγχει.',
    app: 'Ελέγχει ΑΦΜ, ΑΤΑΚ και ημερομηνίες πριν από την υποβολή και δείχνει την προθεσμία της.',
  },
  {
    topic: 'ΕΝΦΙΑ',
    aade: 'Το εκκαθαριστικό, όταν εκδοθεί.',
    excel: 'Μόνο με τύπους που γράφει και ενημερώνει ο ίδιος ο χρήστης.',
    app: 'Υπολογισμός ανά ακίνητο με τους συντελεστές και τις εκπτώσεις του νόμου.',
  },
  {
    topic: 'Προθεσμίες',
    aade: 'Ο χώρος όπου γίνονται οι υποβολές.',
    excel: 'Δεν ξέρει καμία προθεσμία.',
    app: 'Ημερολόγιο ανά ακίνητο, με email πριν από κάθε προθεσμία.',
  },
  {
    topic: 'Για τον λογιστή',
    aade: 'Το έντυπο, όπως το ετοίμασε η ΑΑΔΕ.',
    excel: 'Ένα αρχείο στη μορφή που του έδωσε ο καθένας.',
    app: 'Ε2 σε Excel με τις στήλες του εντύπου, ένα φύλλο ανά ΑΦΜ.',
  },
  {
    topic: 'Κωδικοί TAXISnet',
    aade: 'Χρειάζονται για την είσοδο.',
    excel: 'Δεν χρειάζονται.',
    app: TRUST_LINE.el[0],
  },
];

export default function Page() {
  const free = freePlanPrice('el');
  const priceLine = free ? free.line : priceFrom(FREE.priceMonthly);
  const forWhat = `για ${propertiesWord(FREE.maxProperties)}`;

  const FAQ: readonly FaqItem[] = [
    {
      q: 'Χρειάζονται οι κωδικοί TAXISnet;',
      a: `${TRUST_LINE.el[0]} Το προσυμπληρωμένο Ε2 κατεβαίνει από το myAADE και ανεβαίνει από τον ίδιο τον ιδιοκτήτη, ως PDF, με επικόλληση ή με το χέρι.`,
    },
    {
      q: `Υποβάλλει το ${PRODUCT_NAME} τη δήλωση;`,
      a: 'Όχι. Ελέγχει πριν από την υποβολή και δίνει τα στοιχεία στη σειρά της φόρμας. Η υποβολή γίνεται στο myAADE, από τον ιδιοκτήτη ή από τον λογιστή.',
    },
    {
      q: 'Τι γίνεται όταν το προσυμπληρωμένο διαφωνεί με το αρχείο;',
      a: 'Κάθε διαφορά γράφει τα δύο ποσά και πού διορθώνεται. Όπου τα στοιχεία δεν αρκούν για να κριθεί ποιο είναι σωστό, η ενέργεια είναι «Έλεγξε με τον λογιστή».',
    },
    {
      q: 'Πόσο κοστίζει για ένα ακίνητο;',
      a: `Το πακέτο «${FREE.name}» είναι ${priceLine.toLocaleLowerCase('el')} ${forWhat}, με Ε2 για τον λογιστή, ΕΝΦΙΑ και έλεγχο της δήλωσης μίσθωσης. ${pricingFromLine(PAID_FROM)}`,
      link: { href: '/paketa', label: 'Όλα τα πακέτα' },
    },
    {
      q: 'Πού φυλάσσονται τα δεδομένα;',
      a: `${TRUST_LINE.el[1]} Κάθε λογαριασμός είναι απομονωμένος και ο λογιστής βλέπει μόνο ό,τι του ανοίγει ο ιδιοκτήτης με σύνδεσμο.`,
      link: { href: '/trust', label: 'Ποιοι είμαστε' },
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'WebPage', '@id': `${URL}#webpage`, url: URL, name: TITLE, description: DESC, inLanguage: 'el',
        isPartOf: { '@id': `${SITE}/#website` }, publisher: ORG_REF,
        about: { '@type': 'Thing', name: 'Αρχείο ακινήτων, έντυπο Ε2 και ΕΝΦΙΑ: Excel, myAADE και εφαρμογή' },
      },
      { '@id': `${URL}#breadcrumb`, ...breadcrumbJsonLd([{ name: SYGKRISI_LABEL, path: SYGKRISI_PATH }]) },
      { '@type': 'FAQPage', mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  };

  const aside = <>
    <FactCard title={`Το πακέτο «${FREE.name}»`} facts={[
      { k: 'Τιμή', v: priceLine },
      { k: 'Ακίνητα', v: String(FREE.maxProperties) },
      { k: 'Σαρώσεις τον μήνα', v: String(FREE_SCANS_PER_MONTH) },
      { k: 'Κωδικοί TAXISnet', v: 'Δεν ζητούνται' },
    ]} note={TRUST_LINE.el[1]} />
    <LinkBox title="Τα ίδια θέματα, χωρίς λογαριασμό" links={[
      { href: '/symplirosi-e2', label: 'Ε2: τι γράφεται σε κάθε στήλη' },
      { href: '/ypologismos-enfia', label: 'Υπολογισμός ΕΝΦΙΑ' },
      { href: '/prothesmies', label: 'Οι προθεσμίες του ιδιοκτήτη' },
      { href: '/logistes', label: 'Για λογιστές' },
      { href: METHOD_PATH, label: METHOD_LABEL },
    ]} />
  </>;

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader entry="guide" />
      <main data-nohy="" style={{ ...WRAP, padding: `clamp(24px,3.4vw,40px) ${WRAP_PAD} clamp(48px,6vw,80px)` }}>
        <Crumbs trail={[]} current={SYGKRISI_LABEL} />
        <TwoCol asideLabel={`Το πακέτο «${FREE.name}»`} aside={aside} main={<>
          <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
            lineHeight: 1.1, margin: `0 0 ${T.sp.xl}px`, textWrap: 'balance' }}>
            {TITLE}
          </h1>
          <p style={{ ...P, fontSize: 18, color: 'var(--text-primary)' }}>
            {`Το myAADE δίνει το Ε2 προσυμπληρωμένο. Το Excel κρατά ό,τι του γραφτεί. Το ${PRODUCT_NAME} κρατά ενοίκια, δαπάνες και ενοικιαστές όλη τη χρονιά, ελέγχει το προσυμπληρωμένο με αυτά και δίνει στον λογιστή έτοιμο αρχείο.`}
          </p>
          <p style={{ ...P, margin: 0 }}>
            Κανένα από τα τρία δεν αντικαθιστά το άλλο. Η δήλωση υποβάλλεται στο myAADE και το αρχείο για τον λογιστή
            είναι πάλι Excel. Η διαφορά είναι ποιος κρατά το αρχείο της χρονιάς και ποιος το ελέγχει.
          </p>
        </>} />

        <Section id="pinakas" over="Η σύγκριση" title="Τι κάνει το καθένα"
          lede="Το ίδιο θέμα σε κάθε γραμμή, με ό,τι κάνει σήμερα το καθένα.">
          <div className="po-table-box" style={{ marginTop: 14 }}>
            <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
              <table className="po-table po-stack po-stack-cmp tbl-fixed" style={{ '--tbl-min': '680px' } as CSSProperties}>
                <caption>{`myAADE, Excel και ${PRODUCT_NAME}: θέμα προς θέμα`}</caption>
                <colgroup><col style={{ width: '19%' }} /><col style={{ width: '25%' }} /><col style={{ width: '25%' }} /><col style={{ width: '31%' }} /></colgroup>
                <thead>
                  <tr>
                    <th scope="col">Θέμα</th>
                    <th scope="col">myAADE</th>
                    <th scope="col">Excel</th>
                    <th scope="col">{PRODUCT_NAME}</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(r => (
                    <tr key={r.topic}>
                      <th scope="row">{r.topic}</th>
                      <td className="po-stack-full" data-label="myAADE">{r.aade}</td>
                      <td className="po-stack-full" data-label="Excel">{r.excel}</td>
                      <td className="po-stack-full" data-label={PRODUCT_NAME}>{r.app}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Section>

        <div className="th-split">
          <Section id="myaade" over="Το myAADE" title="Η πρώτη πηγή, όχι ο έλεγχός της">
            <p style={P}>
              Το προσυμπληρωμένο Ε2 βγαίνει από τα στοιχεία που έχει η ΑΑΔΕ και ο φορολογούμενος μπορεί να το
              διορθώσει. Για να ξέρει αν χρειάζεται διόρθωση, θέλει δικό του αρχείο: τι ενοίκιο συμφωνήθηκε, τι
              εισπράχθηκε και για ποιους μήνες.
            </p>
            <p style={{ ...P, margin: 0 }}>
              {`Στο ${PRODUCT_NAME} το προσυμπληρωμένο ανεβαίνει μία φορά και συγκρίνεται με το αρχείο της χρονιάς, μίσθωση προς μίσθωση. Κάθε διαφορά γράφει τα δύο ποσά και πού διορθώνεται. Το ίδιο προσυμπληρωμένο μπορεί να το ανεβάσει και ο λογιστής από τον δικό του χώρο.`}
            </p>
          </Section>

          <Section id="excel" over="Το Excel" title="Κρατά αριθμούς, όχι κανόνες">
            <p style={P}>
              Ένα φύλλο κρατά ό,τι του γραφτεί. Δεν ξέρει την κλίμακα του φόρου των ενοικίων, τους συντελεστές του
              ΕΝΦΙΑ ή την προθεσμία της δήλωσης μίσθωσης. Όταν αλλάζει ο νόμος, οι τύποι μένουν ίδιοι ώσπου να τους
              αλλάξει κάποιος.
            </p>
            <p style={{ ...P, margin: 0 }}>
              {'Στο '}{PRODUCT_NAME}{' κάθε συντελεστής, όριο και προθεσμία ζει μία φορά στη μηχανή, με την επίσημη πηγή του. Πώς γίνεται αυτό: '}
              <HubLink href={METHOD_PATH}>{METHOD_LABEL}</HubLink>.
            </p>
          </Section>
        </div>

        <Section id="paketo" over="Το πακέτο" title={`Τι περιλαμβάνει ο «${FREE.name}»`}
          lede={`${priceLine} ${forWhat}. Ό,τι γράφει ο πίνακας για το ${PRODUCT_NAME} υπάρχει σε αυτό το πακέτο.`}>
          <ul className="lg-ul" style={{ margin: 0 }}>
            {PLAN_FEATURES.free.map(f => <li key={f} style={{ ...P, margin: `0 0 ${T.sp.sm}px` }}><span style={STRONG}>{f}</span></li>)}
          </ul>
          <ToolCta href="/signup" title={`Το πρώτο ακίνητο στο ${PRODUCT_NAME}`}
            body="Το Ε9 ή η πράξη ΕΝΦΙΑ ανεβαίνει από το myAADE και κάθε ακίνητο που περιέχει εντοπίζεται μόνο του." />
        </Section>

        <FaqGrid id="erotiseis" title="Ό,τι ρωτούν οι ιδιοκτήτες" faq={FAQ} />

        <p style={{ margin: `${T.sp.xl}px 0 0`, fontSize: 13, lineHeight: 1.6, color: 'var(--text-tertiary)', maxWidth: 720 }}>
          Τα ποσά της εφαρμογής είναι ενδεικτικά. Επίσημο έγγραφο είναι το εκκαθαριστικό της ΑΑΔΕ και τη δήλωση την
          ελέγχει και την υποβάλλει ο λογιστής ή ο ίδιος ο φορολογούμενος.
        </p>
      </main>
      <PublicFooter entry="guide" />
    </div>
  );
}
