// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: «ΣΠΙΤΙ ΜΟΥ ΙΙΙ: ΤΙ ΙΣΧΥΕ ΣΤΑ ΠΡΟΗΓΟΥΜΕΝΑ ΚΑΙ ΤΙ ΑΛΛΑΖΕΙ»
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Μετά τη ΔΕΘ (05/09/2026) ο κόσμος ψάχνει «Σπίτι μου 3» και
// βρίσκει όρια σε δημοσιεύματα σαν να ήταν κλειδωμένα. Ο οδηγός βάζει δίπλα
// δίπλα τι ίσχυε στο Ι και στο ΙΙ, τι είναι επίσημο για το ΙΙΙ και τι έχει
// μόνο ειπωθεί, σε χωριστό πλαίσιο με την πηγή του.
//
// ΚΑΘΕ ΑΡΙΘΜΟΣ ΑΠΟ ΣΤΑΘΕΡΑ. Ο πίνακας, οι ερωτήσεις και οι γραμμές ζουν στο
// ./content.ts. Το Ι και το ΙΙ διαβάζονται από το lib/loans/recommend.ts, το ΙΙΙ
// από το lib/loans/spitiMou3.ts: οι όροι της ΚΥΑ 214590 ΕΞ 2026 (ΦΕΚ Β΄
// 7749/21.12.2026), ο καθένας με το άρθρο του. Ως τις 22/12/2026 η ενότητα του
// ΙΙΙ έγραφε «Αναμένεται ΚΥΑ» και ένα πλαίσιο «ανακοίνωση, όχι ακόμη ΦΕΚ».
//
// ΣΤΑΤΙΚΗ ΣΕΛΙΔΑ, ΧΩΡΙΣ `revalidate`. Το ΙΙ έχει κλείσει οριστικά (υπογραφές ως
// 31/08/2026) και η κατάσταση του ΙΙΙ αλλάζει μόνο με αλλαγή στο spitiMou3.ts, που
// ξαναχτίζει τη σελίδα. Με `revalidate` θα γινόταν μία ακόμη συνάρτηση διακομιστή
// και το βάρος ανά ανάπτυξη θα περνούσε το όριο του docs/perf/server.json.
// ═══════════════════════════════════════════════════════════════════════════
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { feWhole, fpRate, grDate } from '@/lib/core/format';
import {
  SPITI_MOU, SPITI_MOU_1, SPITI_MOU_2_OUTCOME, SPITI_MOU_3, SPITI_MOU_3_INTEREST, SPITI_MOU_LEGAL,
} from '@/lib/loans/recommend';
import { SPITI_MOU_3_CALL, SPITI_MOU_3_KYA, SPITI_MOU_3_TERMS as K3, spitiMou3Line, spitiMou3TermLines } from '@/lib/loans/spitiMou3';
import { BOG_LIMITS_LAW, BOG_LIMITS_URL } from '@/lib/loans/dstiLimit';
import { programDateLabel } from '@/lib/loans/programStatus';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt } from '../guides';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer,
  RelatedGuides, guideJsonLd, LINK_STYLE,
} from '../GuideParts';
import { COMPARISON, NAME_2, PROGRAM_NAMES, checkedLine, faq, incomeChangeLine, nowSteps, outcomeLine, pendingLines, type Cell } from './content';
import { SPITI3_PATH, SPITI3_LABEL } from '../../spiti-mou-3/path';

const GUIDE = guideAt('/odigos/spiti-mou-3-ti-allazei');
const H1 = `${SPITI_MOU_3.name}: δικαιούχοι, όροι και τι αλλάζει`;
// Τίτλος αναζήτησης 50–60 χαρακτήρων (23/12/2026): το H1 μόνο του ήταν 46.
const TITLE = `${SPITI_MOU_3.name}: δικαιούχοι, όροι, δάνειο και τι αλλάζει`;
// Κάτω από 160 χαρακτήρες.
const DESC = `${SPITI_MOU_3.name} με την ΚΥΑ ${SPITI_MOU_3_KYA.number}: ηλικία έως ${K3.ageMax.value}, δάνειο έως `
  + `${feWhole(K3.maxAmount.value)} για κατοικία έως ${feWhole(K3.maxPropertyValue.value)}, όρια εισοδήματος και τι αλλάζει από το ${NAME_2}.`;
// Η ΣΥΝΤΟΜΗ ΑΠΑΝΤΗΣΗ (22/12/2026), 40 με 60 λέξεις, από τους όρους της ΚΥΑ
// (lib/loans/spitiMou3.ts), ίδιους με τον υπολογιστή και τη Νόα.
const QUICK = `Το «${SPITI_MOU_3.name}» δίνει στεγαστικό με κρατική στήριξη σε όσους είναι ${K3.ageMin.value} έως ${K3.ageMax.value}\u00a0ετών, `
  + `με εισόδημα ${feWhole(K3.incomeMin.value)} έως ${feWhole(K3.incomeSingle.value)} για τον άγαμο (${feWhole(K3.incomeMarriedBase.value)} για ζευγάρι, `
  + `συν ${feWhole(K3.incomeMarriedPerChild.value)} ανά παιδί). Το δάνειο φτάνει έως το ${fpRate(K3.maxLtvPct.value)} της αξίας, το πολύ ${feWhole(K3.maxAmount.value)}, `
  + `για κατοικία αξίας έως ${feWhole(K3.maxPropertyValue.value)} (ΚΥΑ ${SPITI_MOU_3_KYA.number}).`;
const URL = siteUrl(GUIDE.href);
const CALC = { href: '/ypologismos-stegastikou-daneiou', action: 'Υπολογισμός της δόσης του στεγαστικού' } as const;
// Ο ΕΛΕΓΧΟΣ ΚΡΙΤΗΡΙΩΝ ΕΙΝΑΙ Η ΔΡΑΣΗ ΤΟΥ ΟΔΗΓΟΥ (23/12/2026). Ο αναγνώστης ρωτά
// «δικαιούμαι;»· η δόση έρχεται μετά. Η δόση μένει σύνδεσμος στο κείμενο.
const CHECK = { href: SPITI3_PATH, action: 'Έλεγχος κριτηρίων' } as const;

export const metadata: Metadata = publicMetadata({
  title: TITLE, description: DESC, url: URL, type: 'article', image: shareImage('odigos-spiti-mou-3-ti-allazei'),
});

// Πρώτα το ΙΙΙ, γιατί αυτό ψάχνει ο αναγνώστης· η ιστορία του Ι και του ΙΙ στο
// τέλος, για όποιον συγκρίνει (17/12/2026). Τα id μένουν ίδια: σύνδεσμοι προς
// #spiti-mou-1 κ.λπ. δεν σπάνε.
const S = {
  // ΟΙ ΛΕΞΕΙΣ ΤΗΣ ΑΝΑΖΗΤΗΣΗΣ ΣΤΙΣ ΕΠΙΚΕΦΑΛΙΔΕΣ (27/12/2026): «προϋποθέσεις»,
  // «εισοδηματικά κριτήρια», «πότε ξεκινάει», «Σπίτι μου 3» δεν ήταν σε καμία.
  three: { id: 'spiti-mou-3', over: '1. Το νέο', title: `${SPITI_MOU_3.name}: ποιες είναι οι προϋποθέσεις και τα εισοδηματικά κριτήρια;` },
  pending: { id: 'ti-ekkremei', over: '2. Έναρξη', title: 'Πότε ξεκινάει το Σπίτι μου 3;' },
  now: { id: 'apo-simera', over: '3. Από σήμερα', title: 'Τι μπορείς να κάνεις τώρα;' },
  compare: { id: 'sygkrisi', over: '4. Σύγκριση', title: `Σε τι διαφέρει το ${SPITI_MOU_3.name} από το Ι και το ΙΙ;` },
  one: { id: 'spiti-mou-1', over: '5. Το πρώτο', title: `Τι ίσχυε στο ${SPITI_MOU_1.name};` },
  two: { id: 'spiti-mou-2', over: '6. Το δεύτερο', title: `Τι ίσχυε στο ${NAME_2};` },
} as const;

const STRONG = { color: 'var(--text-primary)' } as const;
/** Η παραπομπή κάτω από την τιμή: μικρή, αχνή, χωρίς να ανταγωνίζεται τον αριθμό. */
const REF_STYLE: CSSProperties = {
  display: 'block', marginTop: 4, fontSize: 12, fontWeight: 500, letterSpacing: '0.01em',
  color: 'var(--text-tertiary)', fontVariantNumeric: 'tabular-nums',
};

/** Ένα κελί του πίνακα: τα επίσημα του ΙΙΙ με το άρθρο τους, τα κενά αχνά. */
function CellView({ c }: { c: Cell }) {
  if (c.kind === 'none' || c.kind === 'notfound') return <td style={{ color: 'var(--text-tertiary)' }}>{c.text}</td>;
  return <td>{c.text}{c.ref && <span style={REF_STYLE}>{c.ref}</span>}</td>;
}

/** Ο ορισμός ενός όρου: ετικέτα, τιμή και άρθρο σε μία γραμμή του καταλόγου. */
// Δύο στήλες στο πλατύ, μία στο κινητό: το flex-wrap ρίχνει την τιμή κάτω από
// την ετικέτα όταν δεν χωρούν δίπλα δίπλα, χωρίς media query.
const TERM_ROW: CSSProperties = {
  display: 'flex', flexWrap: 'wrap', columnGap: 24, rowGap: 4,
  padding: '13px 0', borderTop: '1px solid var(--border-subtle)',
};

function ExtLink({ href, children }: { href: string; children: string }) {
  return <a href={href} rel="noopener noreferrer" className="lp-link" style={LINK_STYLE}>{children}</a>;
}

export default function Page() {
  const today = athensToday();
  const FAQ = faq(today);
  const jsonLd = guideJsonLd({
    guide: GUIDE, headline: H1, description: DESC, faq: FAQ,
    about: `Στεγαστικά προγράμματα ${SPITI_MOU_1.name}, ${NAME_2} και ${SPITI_MOU_3.name}`,
  });
  const P1 = SPITI_MOU_1;
  const P3 = SPITI_MOU_3;
  const KYA = SPITI_MOU_3_KYA;

  const SOURCES = [
    <>{`${P1.name}: ${P1.legalBasis}. `}<ExtLink href={P1.sources.portal}>stegasi.gov.gr</ExtLink>{' · '}<ExtLink href={P1.sources.qa}>ερωτήσεις και απαντήσεις της ΕΑΤ</ExtLink>{' · '}<ExtLink href={P1.sources.terms}>ανακοίνωση της ΔΥΠΑ για τους όρους</ExtLink>{' · '}<ExtLink href={P1.sources.opening}>έναρξη αιτήσεων</ExtLink>{' · '}<ExtLink href={P1.sources.closing}>λήξη αιτήσεων</ExtLink>.</>,
    <>{`${NAME_2}: ${SPITI_MOU_LEGAL.kya}, όπως τροποποιήθηκε, τελευταία για το εισόδημα και τις προθεσμίες με την ${SPITI_MOU_LEGAL.incomeAmendment}. `}<ExtLink href={SPITI_MOU_LEGAL.sources.kya}>ΚΥΑ στην ΕΑΤ</ExtLink>{' · '}<ExtLink href={SPITI_MOU_LEGAL.sources.incomeAmendment}>ανακοίνωση των υπουργείων για τη διεύρυνση</ExtLink>{' · '}<ExtLink href={SPITI_MOU_LEGAL.sources.portal}>stegasi.gov.gr</ExtLink>{' · '}<ExtLink href={SPITI_MOU_LEGAL.sources.certificate}>βεβαίωση επιλεξιμότητας στο gov.gr</ExtLink>.</>,
    <>{`${P3.name}, ανακοίνωση: `}<ExtLink href={P3.sources.announcement}>ομιλία του πρωθυπουργού στη ΔΕΘ</ExtLink>{' · '}<ExtLink href={P3.sources.pressConference}>συνέντευξη Τύπου</ExtLink>{' · '}<ExtLink href={P3.sources.hdb}>δελτίο Τύπου της ΕΑΤ</ExtLink>{' · '}<ExtLink href={P3.sources.measures}>εξειδίκευση των μέτρων</ExtLink>.</>,
    <>{`${P3.name}, όροι: ${KYA.label}, «${KYA.title}». `}<ExtLink href={KYA.url}>ΦΕΚ στο Εθνικό Τυπογραφείο</ExtLink>{' · '}<ExtLink href={SPITI_MOU_3_CALL.programUrl}>σελίδα του προγράμματος στην ΕΑΤ</ExtLink>{' · '}<ExtLink href={SPITI_MOU_3_CALL.url}>πρόσκληση της ΕΑΤ προς τις τράπεζες</ExtLink>{`, ${grDate(SPITI_MOU_3_CALL.publishedOn)}.`}</>,
    <>{`${NAME_2}, απολογισμός: `}<ExtLink href={SPITI_MOU_2_OUTCOME.source.url}>{SPITI_MOU_2_OUTCOME.source.label}</ExtLink>{` · έλεγχος στις ${grDate(SPITI_MOU_2_OUTCOME.checkedAt)}.`}</>,
    <>{'Εκδήλωση ενδιαφέροντος: '}{SPITI_MOU_3_INTEREST.banks.map((b, i) => <span key={b.url}>{i > 0 && ' · '}<ExtLink href={b.url}>{`σελίδα της ${b.nameGen}`}</ExtLink></span>)}{` · έλεγχος στις ${grDate(SPITI_MOU_3_INTEREST.checkedAt)}.`}</>,
    <>{'Όριο δόσης στα συνηθισμένα στεγαστικά, από 01/01/2025: '}<ExtLink href={BOG_LIMITS_URL}>{BOG_LIMITS_LAW}</ExtLink>.</>,
  ];

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      <GuideMain rail={{ sections: Object.values(S), cta: CHECK }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        <GuideUpdated guide={GUIDE} />
        <GuideQuickAnswer>{QUICK}</GuideQuickAnswer>
        {/* Από την ανάρτηση στον έλεγχο με ένα πάτημα, στην πρώτη οθόνη του κινητού. */}
        <p style={{ margin: '14px 0 0' }}>
          <Link href={CHECK.href} className="po-noprint" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, padding: '0 18px',
            borderRadius: T.radius.pill, border: '1px solid var(--border-default)', background: 'var(--bg-elevated)',
            color: 'var(--text-primary)', fontSize: 15, fontWeight: 600, textDecoration: 'none',
          }}>
            {/* Μία γραμμή στα 320: η πλήρης ερώτηση έσπαγε στη μέση του ονόματος. */}
            Δικαιούμαι; Έλεγχος κριτηρίων
          </Link>
        </p>
        <GuideToc sections={Object.values(S)} />

        {/* ΔΥΟ ΠΑΡΑΓΡΑΦΟΙ ΑΝΤΙ ΓΙΑ ΤΕΣΣΕΡΙΣ ΚΟΦΤΕΣ (27/12/2026): πρώτα τι είναι, μετά
            πού βρίσκεται. Η πρόταση για το κλείσιμο του «Σπίτι μου ΙΙ» υπάρχει στην
            ενότητα 6 και στις συχνές ερωτήσεις. */}
        <p className="lg-p">
          {`Το «${SPITI_MOU_3.name}» (γράφεται και «Σπίτι μου 3») είναι ο τρίτος κύκλος των στεγαστικών με κρατική στήριξη. Ο οδηγός παραθέτει τους όρους όπως τους ορίζει η ΚΥΑ, με το άρθρο δίπλα σε καθέναν, τι μένει ως την έναρξη και πώς συγκρίνονται με το Ι και το ΙΙ.`}
        </p>
        <p className="lg-p">{spitiMou3Line()}</p>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>{checkedLine()}</div>

        {/* 1. Σπίτι μου ΙΙΙ: οι όροι, ένας ανά γραμμή, από το spitiMou3.ts */}
        <H2 {...S.three} />
        <p className="lg-p">
          {`Η ${KYA.label} ισχύει από τη δημοσίευσή της (άρθρο 15). Οι όροι είναι οι ίδιοι σε όλες τις τράπεζες που θα συμμετέχουν· η τράπεζα κρίνει επιπλέον την πιστοληπτική ικανότητα και την εκτίμηση του ακινήτου.`}
        </p>
        <dl aria-label={`Οι όροι της ΚΥΑ για το ${P3.name}`} style={{ margin: '18px 0 0', borderBottom: '1px solid var(--border-subtle)' }}>
          {spitiMou3TermLines().map(l => (
            <div key={l.label} style={TERM_ROW}>
              <dt style={{ flex: '0 0 10.5rem', fontWeight: 600, color: 'var(--text-primary)', fontSize: 'var(--fs-base)', lineHeight: 1.5 }}>{l.label}</dt>
              <dd style={{ flex: '1 1 18rem', minWidth: 0, margin: 0, color: 'var(--text-secondary)', fontSize: 'var(--fs-base)', lineHeight: 1.55, textWrap: 'pretty' }}>
                {l.text}
                <span style={REF_STYLE}>{l.ref}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="lg-p" style={{ marginTop: 14, fontSize: 'var(--fs-sm)', color: 'var(--text-tertiary)' }}>
          {'Πηγή: '}<ExtLink href={KYA.url}>{`${KYA.label}`}</ExtLink>{`, Εθνικό Τυπογραφείο.`}
        </p>

        {/* 2. Τι μένει ως την έναρξη */}
        <H2 {...S.pending} />
        <p className="lg-p">{'Ως την έναρξη των αιτήσεων μένουν τέσσερα:'}</p>
        <ul className="lg-ul">
          {pendingLines().map(l => <li key={l}>{l}</li>)}
        </ul>

        {/* 3. Από σήμερα: βήματα με σειρά, από το content.ts */}
        <H2 {...S.now} />
        <ol className="lg-ul">
          {nowSteps().map(st => <li key={st.title}><strong style={STRONG}>{st.title}.</strong>{` ${st.body}`}</li>)}
        </ol>
        <p className="lg-p">
          {'Ο '}
          <Link href={CALC.href} className="lp-link" style={LINK_STYLE}>υπολογιστής στεγαστικού</Link>
          {' δείχνει τη δόση με τα σημερινά επιτόκια των τραπεζών. Δόση με το πρόγραμμα θα βγει όταν δημοσιευτούν τα επιτόκια των τραπεζών που συμμετέχουν.'}
        </p>
        <p className="lg-p">
          {'Εκτός από το δάνειο, η αγορά έχει φόρο μεταβίβασης, συμβολαιογράφο και άλλα έξοδα: τα δείχνουν τα '}
          <Link href="/exoda-agoras-akinitou" className="lp-link" style={LINK_STYLE}>έξοδα αγοράς ακινήτου</Link>.
        </p>

        {/* 4. Σύγκριση */}
        <H2 {...S.compare} />
        <p className="lg-p">
          {`Η στήλη του ΙΙΙ είναι από την ${KYA.label}· κάτω από κάθε τιμή γράφεται το άρθρο.`}
        </p>
        <div className="po-table-box" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            {/* Τέσσερις στήλες με κείμενο δεν χωρούν στα 390: ο πίνακας κυλά
                οριζόντια, με καρφωμένη την πρώτη στήλη όπως κάθε .po-table. */}
            {/* 620, ΟΧΙ 680 (21/12/2026): η στήλη του οδηγού στην οθόνη με τη δεξιά
                στήλη είναι 640· με 680 ο πίνακας κυλούσε μέσα της και έκοβε το ΙΙΙ. */}
            <table className="po-table tbl-fixed" style={{ '--tbl-min': '620px' } as CSSProperties}>
              {/* Το όνομα κάθε προγράμματος δεν σπάει σε δύο γραμμές: «Σπίτι μου» / «ΙΙΙ». */}
              <caption>{`${PROGRAM_NAMES.map(n => n.replace(/ /g, '\u00A0')).join(', ')}: τα κριτήρια ένα προς ένα`}</caption>
              {/* Ίσες στήλες για τα τρία προγράμματα: με αυτόματο πλάτος το ΙΙΙ, με
                  τα πιο σύντομα κελιά, στένευε και έσπαγε κάθε δεύτερη λέξη. */}
              <colgroup><col style={{ width: '19%' }} />{PROGRAM_NAMES.map(n => <col key={n} style={{ width: '27%' }} />)}</colgroup>
              <thead>
                <tr>
                  <th scope="col">Κριτήριο</th>
                  {PROGRAM_NAMES.map(n => <th key={n} scope="col">{n}</th>)}
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map(row => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {row.cells.map((c, i) => <CellView key={i} c={c} />)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 5. Σπίτι μου Ι */}
        <H2 {...S.one} />
        <p className="lg-p">
          {`Το πρώτο πρόγραμμα το διαχειριζόταν η ${P1.agency}· νομική βάση: ${P1.legalBasis}. Αιτήσεις έγιναν από ${programDateLabel(P1.applicationsFrom)} έως ${programDateLabel(P1.applicationsTo)}. Ήταν για νέους και ζευγάρια ${P1.ageMin} έως ${P1.ageMax} ετών, για πρώτη κατοικία έως ${feWhole(P1.maxPropertyValue)} και ${P1.maxSqm} τ.μ., σε κτίριο τουλάχιστον ${P1.minBuildingAgeYears} ετών.`}
        </p>
        <p className="lg-p">
          {`Το δάνειο έφτανε τα ${feWhole(P1.maxAmount)}. Το ${fpRate(P1.interestFreeShare * 100)} το έδινε η ${P1.agency} χωρίς τόκο και το υπόλοιπο η τράπεζα με το επιτόκιό της. Πόσα δάνεια υπογράφηκαν τελικά δεν βρέθηκε σε επίσημο απολογισμό.`}
        </p>

        {/* 6. Σπίτι μου ΙΙ */}
        <H2 {...S.two} />
        <p className="lg-p">
          {`Το δεύτερο το διαχειριζόταν η Ελληνική Αναπτυξιακή Τράπεζα με πόρους του Ταμείου Ανάκαμψης· νομική βάση: ${SPITI_MOU_LEGAL.kya}. Ανέβασε την ηλικία στα ${SPITI_MOU.ageMax}, το δάνειο στα ${feWhole(SPITI_MOU.maxAmount)} και την αξία στα ${feWhole(SPITI_MOU.maxPropertyValue)}. Οι αιτήσεις έκλεισαν στις ${programDateLabel(SPITI_MOU.applicationDeadline)} και οι υπογραφές στις ${programDateLabel(SPITI_MOU.contractDeadline)}.`}
        </p>
        <p className="lg-p">{outcomeLine()}</p>
        <p className="lg-p">{incomeChangeLine()}</p>
        <p className="lg-p">
          {'Τα όρια που κυκλοφορούν ακόμη σε παλιά άρθρα είναι συχνά αυτά πριν από την τροποποίηση. Ο πίνακας πιο πάνω γράφει τα τελευταία.'}
        </p>

        <GuideSources over="7. Τεκμηρίωση" sources={SOURCES} guide={GUIDE} />

        <GuideCta title={SPITI3_LABEL} href={CHECK.href} action={CHECK.action}>
          {'Με ηλικία, εισόδημα και τα στοιχεία του ακινήτου, ο έλεγχος δείχνει ποια κριτήρια της ΚΥΑ καλύπτεις, με το άρθρο δίπλα σε καθένα. Χωρίς εγγραφή.'}
        </GuideCta>

        <GuideFaq title={`Ό,τι ρωτούν για το ${P3.name}`} faq={FAQ} />

        <RelatedGuides current={GUIDE} />

        <div className="lg-note lg-note-fine" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          {'Ο οδηγός είναι ενημερωτικός. Την επιλεξιμότητα την ελέγχει η τράπεζα και τη βεβαιώνει το gov.gr· ο οδηγός δεν αντικαθιστά την ΚΥΑ ή τους όρους της τράπεζας. Ομάδα PROPERWISE.'}
        </div>
      </GuideMain>

      <PublicFooter entry="guide" />
    </div>
  );
}
