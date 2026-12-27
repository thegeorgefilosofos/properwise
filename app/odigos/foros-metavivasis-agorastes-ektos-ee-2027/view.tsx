// ═══════════════════════════════════════════════════════════════════════════
// ΟΔΗΓΟΣ: ΦΟΡΟΣ ΜΕΤΑΒΙΒΑΣΗΣ ΓΙΑ ΑΓΟΡΑΣΤΕΣ ΕΚΤΟΣ ΕΕ/ΕΟΧ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο κανόνας του άρθρου 27 παρ. 1Α ΚΦΠερ ζούσε μόνο στη
// Λογιστική. Τον ψάχνουν ο Έλληνας του εξωτερικού που αγοράζει εξοχικό, ο
// λογιστής και ο συμβολαιογράφος του. Τα ξένα μέσα γράφουν άλλη ημερομηνία
// έναρξης. Ο οδηγός λέει ό,τι γράφει το ΦΕΚ, με τα ποσά από τη μηχανή του
// υπολογιστή (./numbers.ts).
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΟΥ ΣΥΝΑΡΤΗΣΗ. Δεν έχει `page.tsx`: το next.config.ts ξαναγράφει
// τη διεύθυνση στον διανομέα του /en (../exoteriko.ts). Server Component.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import Link from 'next/link';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { fe, feWhole, fn, fpRate, grDate } from '@/lib/core/format';
import { PublicHeader, PublicFooter, JsonLd } from '../../PublicChrome';
import { shareImage } from '../../og/share';
import { publicMetadata } from '../../publicMetadata';
import { guideAt, guideSlug } from '../guides';
import { NON_EU_GUIDE, ABROAD_GUIDE } from '../exoteriko';
import {
  GuideMain, GuideUpdated, GuideH2 as H2, GuideToc, GuideSources, GuideCta, GuideFaq, GuideQuickAnswer,
  RelatedGuides, guideJsonLd, LINK_STYLE, type GuideFaqItem,
} from '../GuideParts';
import { FROM, LAST_OLD_DAY, RATES, EXAMPLES, SOURCE_URL, TOOL_READ, HUMAN_CHECKED, CALC_QUERY } from './numbers';

const GUIDE = guideAt(NON_EU_GUIDE);
const CALC = `/exoda-agoras-akinitou${CALC_QUERY}`;
const pct = (r: number) => fpRate(r * 100);
const ON = grDate(FROM);
const MAIN = pct(RATES.main), USUAL = pct(RATES.usual), MUNI = pct(RATES.municipal);
const TOTAL = pct(RATES.total), USUAL_TOTAL = pct(RATES.usualTotal);
const EX = EXAMPLES[1];
const CHECK = HUMAN_CHECKED ? `έλεγχος ${grDate(HUMAN_CHECKED)}` : TOOL_READ ? `χωρίς ανθρώπινο έλεγχο · ανάγνωση εργαλείου ${grDate(TOOL_READ)}` : 'χωρίς ανθρώπινο έλεγχο';

const H1 = 'Φόρος μεταβίβασης για αγοραστές εκτός ΕΕ: τι αλλάζει';
const DESC = `Από ${ON} η κατοικία που αγοράζει φορολογικός κάτοικος εκτός ΕΕ/ΕΟΧ φορολογείται με ${MAIN} αντί για ${USUAL}. Ποιους αφορά, εξαιρέσεις και παραδείγματα.`;

export function generateMetadata(): Metadata {
  return publicMetadata({ title: H1, description: DESC, url: siteUrl(GUIDE.href), type: 'article', image: shareImage(guideSlug(GUIDE)) });
}

const STRONG = { color: 'var(--text-primary)' } as const;
/** Ποσό σε μία γραμμή: «250.000€», ποτέ «250.0 / 00€». */
const NOWRAP = { whiteSpace: 'nowrap' } as const;
const EXT = { target: '_blank', rel: 'noopener noreferrer', className: 'lp-link', style: LINK_STYLE } as const;

const FAQ: GuideFaqItem[] = [
  {
    q: 'Μετρά η υπηκοότητα;',
    a: `Όχι. Ο νόμος εξετάζει τη φορολογική κατοικία κατά τον χρόνο γένεσης της φορολογικής υποχρέωσης, όχι το διαβατήριο. Έλληνας ή πολίτης ΕΕ με φορολογική κατοικία εκτός ΕΕ/ΕΟΧ πληρώνει ${MAIN}, εκτός αν τον καλύπτει το άρθρο 42· πολίτης τρίτης χώρας με φορολογική κατοικία στην Ελλάδα πληρώνει το κανονικό ${USUAL}.`,
  },
  {
    q: 'Υπέγραψα προσύμφωνο πριν από την έναρξη. Ποιος συντελεστής ισχύει;',
    a: `Ο νόμος συνδέει τον συντελεστή με την ημερομηνία του οριστικού συμβολαίου (άρθρο 53 παρ. 8 ν. 5355/2026). Οριστικό έως ${grDate(LAST_OLD_DAY)}: ${USUAL}. Οριστικό από ${ON}: ${MAIN}, όποτε κι αν έγινε το προσύμφωνο ή δόθηκε η προκαταβολή.`,
  },
  {
    q: 'Ισχύει για οικόπεδο ή επαγγελματικό ακίνητο;',
    a: `Η νέα παράγραφος μιλά για αγορά κατοικίας από φυσικό πρόσωπο. Οικόπεδα, επαγγελματικοί χώροι και αγορές από εταιρείες δεν είναι στο κείμενό της και μένουν στο ${USUAL}.`,
  },
  {
    q: `Μπαίνει και ο φόρος υπέρ Δήμων πάνω στο ${MAIN};`,
    a: `Οι υπολογιστές μας τον προσθέτουν: η παρ. 5 του ίδιου άρθρου 27 επιβάλλει ${MUNI} «επί του οφειλόμενου φόρου με βάση το παρόν άρθρο» και η παρ. 1Α είναι μέρος του, άρα ${MAIN} × ${fn(1 + RATES.municipal, 2)} = ${TOTAL}. Ο νόμος δεν το λέει ρητά για την παρ. 1Α· το τελικό ποσό το επιβεβαιώνει ο συμβολαιογράφος.`,
  },
];

const S = {
  rule: { id: 'ti-allazei', over: '1. Ο κανόνας', title: `Τι αλλάζει από ${ON};` },
  when: { id: 'apo-pote', over: '2. Έναρξη', title: 'Από πότε ισχύει;' },
  who: { id: 'poion-afora', over: '3. Ποιον αφορά', title: 'Ποιος θεωρείται αγοραστής εκτός ΕΕ/ΕΟΧ;' },
  examples: { id: 'paradeigmata', over: '4. Παραδείγματα', title: 'Πόσο περισσότερο πληρώνει;' },
  todo: { id: 'ti-kaneis', over: '5. Στην πράξη', title: 'Τι κάνει ο αγοραστής πριν υπογράψει;' },
} as const;

export default function Page() {
  const jsonLd = guideJsonLd({ guide: GUIDE, headline: H1, description: DESC, faq: FAQ,
    about: 'Φόρος μεταβίβασης κατοικίας για αγοραστές φορολογικούς κατοίκους εκτός ΕΕ/ΕΟΧ' });

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      <GuideMain rail={{ sections: Object.values(S), cta: { href: CALC, action: 'Υπολογισμός εξόδων αγοράς' }, glance: [
        { k: 'Νέος συντελεστής', v: `${MAIN} (${TOTAL} με τους Δήμους)` },
        { k: 'Κανονικός', v: `${USUAL} (${USUAL_TOTAL})` },
        { k: 'Οριστικά συμβόλαια από', v: ON },
        { k: `Σε ${feWhole(EX.price)}`, v: `${fe(EX.extra)} περισσότερα` },
      ] }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        <GuideUpdated guide={GUIDE} />
        {/* Η ΑΠΑΝΤΗΣΗ ΠΡΙΝ ΑΠΟ ΤΑ ΠΕΡΙΕΧΟΜΕΝΑ (27/12/2026), όπως στους υπόλοιπους οδηγούς. */}
        <GuideQuickAnswer>
          {`Από ${ON} η κατοικία που αγοράζει φορολογικός κάτοικος εκτός ΕΕ/\u2060ΕΟΧ πληρώνει φόρο μεταβίβασης ${MAIN} αντί για ${USUAL} (${TOTAL} με τον φόρο υπέρ Δήμων). Οι φορολογικοί κάτοικοι Ελλάδας, ΕΕ ή ΕΟΧ δεν επηρεάζονται. Οι αγοραστές εκτός ΕΕ/\u2060ΕΟΧ που υπάγονται στην εξαίρεση του άρθρου\u00a042 μένουν στο ${USUAL} (άρθρο\u00a016 ν.\u00a05355/2026).`}
        </GuideQuickAnswer>
        <p className="lg-p">
          <Link href={CALC} className="lp-link po-tap" style={LINK_STYLE}>Υπολόγισε τα έξοδα μιας αγοράς με αγοραστή εκτός ΕΕ/ΕΟΧ</Link>
        </p>
        <GuideToc sections={Object.values(S)} />

        <H2 {...S.rule} />
        <p className="lg-p">{`Για οριστικό συμβόλαιο από ${ON} και μετά, η κατοικία που αγοράζει φυσικό πρόσωπο με φορολογική κατοικία εκτός Ευρωπαϊκής Ένωσης και Ευρωπαϊκού Οικονομικού Χώρου φορολογείται με ${MAIN} επί της φορολογητέας αξίας, αντί για ${USUAL}. Η φορολογητέα αξία μένει η μεγαλύτερη από το τίμημα και την αντικειμενική.`}</p>
        <p className="lg-p">{`Με το ${MUNI} του φόρου υπέρ Δήμων το σύνολο είναι ${TOTAL} της αξίας αντί για ${USUAL_TOTAL}. Ο κανόνας είναι νέα παρ. 1Α στο άρθρο 27 του Κώδικα Φορολογίας Περιουσίας, από το άρθρο 16 του ν. 5355/2026.`}</p>

        <H2 {...S.when} />
        <p className="lg-p">{`Ισχύει για οριστικά συμβόλαια που καταρτίζονται από ${ON} και μετά (άρθρο 53 παρ. 8 ν. 5355/2026). Μετρά η ημερομηνία του οριστικού συμβολαίου, όχι του προσυμφώνου ή της προκαταβολής. Έως ${grDate(LAST_OLD_DAY)} κάθε αγοραστής πληρώνει το κανονικό ${USUAL_TOTAL}.`}</p>
        <div className="lg-note lg-note-tip" style={{ marginTop: 16 }}>{`Ξένα μέσα γράφουν και άλλη ημερομηνία έναρξης, όπως τον Ιανουάριο του ${FROM.slice(0, 4)}. Η ημερομηνία εδώ είναι του ΦΕΚ Α΄ 188/2026, άρθρο 53 παρ. 8.`}</div>

        <H2 {...S.who} />
        <p className="lg-p">{'Είναι το φυσικό πρόσωπο που, τη στιγμή που δημιουργείται η φορολογική υποχρέωση, έχει φορολογική κατοικία σε χώρα εκτός των κρατών μελών της ΕΕ, της Ισλανδίας, του Λιχτενστάιν και της Νορβηγίας. Το Ηνωμένο Βασίλειο, η Ελβετία, οι ΗΠΑ και η Αυστραλία είναι εκτός. Μετρά η φορολογική κατοικία, όχι η υπηκοότητα.'}</p>
        <p className="lg-p"><strong style={STRONG}>{'Ποιοι εξαιρούνται.'}</strong>{` Οι φορολογικοί κάτοικοι Ελλάδας, ΕΕ ή ΕΟΧ δεν πληρώνουν ποτέ το ${MAIN}. Ο αγοραστής με φορολογική κατοικία εκτός ΕΕ/ΕΟΧ το αποφεύγει αν είναι δικαιούχος του άρθρου 42 του Κώδικα: Έλληνες, ομογενείς από Αλβανία, Τουρκία και την πρώην ΕΣΣΔ, πολίτες ΕΕ/ΕΟΧ, αναγνωρισμένοι πρόσφυγες και επί μακρόν διαμένοντες, εφόσον κατοικούν μόνιμα στην Ελλάδα ή προτίθενται να εγκατασταθούν. Ο νόμος δεν λέει αν πρέπει να ζητήσουν και την απαλλαγή πρώτης κατοικίας· την εφαρμογή την κάνει ο συμβολαιογράφος σε κάθε συμβόλαιο.`}</p>
        <p className="lg-p">{`Ο Έλληνας της Νέας Υόρκης που αγοράζει εξοχικό στην Ελλάδα χωρίς να σκοπεύει να επιστρέψει πληρώνει ${MAIN}. Ο ίδιος, αν εγκαθίσταται στην Ελλάδα, καλύπτεται από το άρθρο 42 και πληρώνει ${USUAL}.`}</p>

        <H2 {...S.examples} />
        <p className="lg-p">{'Μεταχειρισμένη κατοικία, αγοραστής φορολογικός κάτοικος εκτός ΕΕ/ΕΟΧ, αντικειμενική όχι μεγαλύτερη από το τίμημα. Τα ποσά βγαίνουν από τον ίδιο υπολογισμό με τα έξοδα αγοράς.'}</p>
        <div className="po-table-box gd-table gd-table-wide" style={{ marginTop: 14 }}>
          <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            <table className="po-table" style={{ ['--tbl-min' as string]: '320px' }}>
              <caption>{`Φόρος μεταβίβασης, συμβόλαιο πριν και από ${ON}`}</caption>
              <thead><tr><th scope="col">{'Τίμημα'}</th><th scope="col">{`Έως ${grDate(LAST_OLD_DAY)}`}</th><th scope="col">{`Από ${ON}`}</th><th scope="col">{'Διαφορά'}</th></tr></thead>
              <tbody>
                {EXAMPLES.map(x => (
                  <tr key={x.price}>
                    <th scope="row" style={NOWRAP}>{feWhole(x.price)}</th>
                    <td style={NOWRAP}>{feWhole(x.before)}</td><td style={NOWRAP}>{feWhole(x.after)}</td><td style={NOWRAP}>{feWhole(x.extra)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="lg-p">{`Για ${feWhole(EX.price)}: ${feWhole(EX.price)} × ${MAIN} = ${fe(EX.price * RATES.main)}, συν ${MUNI} αυτού υπέρ Δήμων, σύνολο ${fe(EX.after)}, ενώ μία ημέρα νωρίτερα θα ήταν ${fe(EX.before)}.`}</p>

        <H2 {...S.todo} />
        <ul className="lg-ul">
          <li>{'Έλεγξε ποια είναι η φορολογική σου κατοικία την ημέρα του οριστικού συμβολαίου, με τον λογιστή αν το έτος μοιράζεται σε δύο χώρες.'}</li>
          <li>{'Αν ζεις ή έρχεσαι στην Ελλάδα και σε καλύπτει το άρθρο 42, πες το στον συμβολαιογράφο πριν από το συμβόλαιο.'}</li>
          <li>{'Βάλε τον σωστό συντελεστή στον προϋπολογισμό: ο '}<Link href={CALC} className="lp-link" style={LINK_STYLE}>{'υπολογισμός εξόδων αγοράς'}</Link>{' ανοίγει με αγοραστή εκτός ΕΕ/ΕΟΧ και δείχνει κάθε γραμμή με την πηγή της.'}</li>
        </ul>
        <p className="lg-p">{'Μετά την αγορά, ΕΝΦΙΑ, φόρος ενοικίων και προθεσμίες είναι ίδια για κάθε ιδιοκτήτη: τα συγκεντρώνει ο οδηγός '}<Link href={ABROAD_GUIDE} className="lp-link" style={LINK_STYLE}>{'Κάτοικος εξωτερικού με ακίνητο στην Ελλάδα'}</Link>{'.'}</p>

        <GuideSources over="6. Τεκμηρίωση" guide={GUIDE} sources={[
          <><a href={SOURCE_URL} {...EXT}>{'Άρθρο 16 ν. 5355/2026'}</a>{` (ΦΕΚ Α΄ 188/13.11.2026, σελ. 8908): νέα παρ. 1Α στο άρθρο 27 ΚΦΠερ, ${MAIN} σε αγορά κατοικίας από φορολογικό κάτοικο εκτός ΕΕ/ΕΟΧ, εκτός από τους δικαιούχους του άρθρου 42. Έναρξη: άρθρο 53 παρ. 8, οριστικά συμβόλαια από ${ON}. ${CHECK}.`}</>,
          `Κανονικός συντελεστής ${USUAL} και ${MUNI} υπέρ Δήμων επί του φόρου: άρθρο 27 παρ. 1 και 5 ΚΦΠερ, ν. 5219/2025 (ΦΕΚ Α΄ 130/2025). Δικαιούχοι του άρθρου 42: ο ίδιος Κώδικας.`,
        ]} />

        <GuideCta title="Τα έξοδα μιας συγκεκριμένης αγοράς" href={CALC} action="Υπολογισμός εξόδων αγοράς">
          {`Ο υπολογισμός ανοίγει με αγοραστή εκτός ΕΕ/ΕΟΧ και συμβόλαιο από ${ON}. Αλλάζεις οποιοδήποτε από τα δύο και κάθε γραμμή ξαναϋπολογίζεται, με την πηγή της.`}
        </GuideCta>

        <GuideFaq title="Ό,τι ρωτούν οι αγοραστές" faq={FAQ} />
        <RelatedGuides current={GUIDE} />

        <div className="lg-note lg-note-fine" style={{ marginTop: 'clamp(40px,5vw,60px)' }}>
          {'Ο οδηγός είναι ενημερωτικός. Η φορολογική κατοικία και η υπαγωγή στο άρθρο 42 κρίνονται ανά περίπτωση· δεν αποτελεί νομική ή φορολογική συμβουλή ούτε υποκαθιστά συμβολαιογράφο, δικηγόρο ή λογιστή.'}
        </div>
      </GuideMain>

      <PublicFooter entry="guide" />
    </div>
  );
}
