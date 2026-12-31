// ═══════════════════════════════════════════════════════════════════════════
// «ΔΙΚΑΙΟΥΜΑΙ ΤΟ ΣΠΙΤΙ ΜΟΥ ΙΙΙ;» ΣΕ ΔΙΚΗ ΤΟΥ ΔΙΕΥΘΥΝΣΗ (/spiti-mou-3, 23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΔΕΥΤΕΡΗ ΘΕΣΗ ΓΙΑ ΤΟΝ ΙΔΙΟ ΕΛΕΓΧΟ. Οι αναρτήσεις έστελναν στο
// /ypologismos-stegastikou-daneiou#spiti-mou-3. Το # δεν φτάνει ποτέ στον
// διακομιστή: Facebook, LinkedIn και WhatsApp έδειχναν τον τίτλο και την κάρτα
// του υπολογιστή δόσης κάτω από ανάρτηση που ρωτούσε «Δικαιούμαι;». Εδώ η
// ερώτηση είναι τίτλος, κάρτα και πρώτη οθόνη· η διεύθυνση χωρά σε
// αυτοκόλλητο στόρι. Η ενότητα του υπολογιστή μένει, για όσους συνδέσμους
// κυκλοφορούν ήδη.
//
// ΧΩΡΙΣ ΔΙΚΗ ΤΗΣ ΣΥΝΑΡΤΗΣΗ: από τον διανομέα του /en (next.config.ts,
// `SPITI3_INTERNAL`), όπως το /typos. Τα κριτήρια είναι της `spitiMou3Check`
// (lib/loans/spitiMou3.ts)· κανένα ψηφίο δεν γράφεται εδώ.
// ═══════════════════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import Link from 'next/link';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { athensToday } from '@/lib/core/time';
import { feWhole, fpRate, grDate } from '@/lib/core/format';
import { SPITI_MOU_3 } from '@/lib/loans/recommend';
import { SPITI_MOU_3_KYA, SPITI_MOU_3_TERMS as K, spitiMou3Line } from '@/lib/loans/spitiMou3';
import { organizationNode } from '@/lib/seo/organization';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { TOOLS_HUB } from '@/lib/core/publicTools';
import { PublicHeader, PublicFooter, JsonLd, ToolCta, WRAP, WRAP_PAD } from '../PublicChrome';
import { publicMetadata } from '../publicMetadata';
import { toolAppNode } from '../toolSeo';
import { shareImage } from '../og/share';
import { guideAt } from '../odigos/guides';
import { Spiti3Check } from '../ypologismos-stegastikou-daneiou/Spiti3Check';
import { Spiti3Answers } from './Answers';
import { SPITI3_PATH, SPITI3_LABEL } from './path';

const URL = siteUrl(SPITI3_PATH);
const GUIDE = guideAt('/odigos/spiti-mou-3-ti-allazei');
const CALC = '/ypologismos-stegastikou-daneiou';

// Τίτλος αναζήτησης έως 60 μαζί με το σήμα· η περιγραφή 70 έως 160, με την ΚΥΑ.
const TITLE = `${SPITI3_LABEL} Έλεγχος κριτηρίων`;
const DESC =
  `Δες αν δικαιούσαι το ${SPITI_MOU_3.name}: ηλικία, εισόδημα, αξία, εμβαδόν και έτος κατασκευής, `
  + `με το άρθρο της ΚΥΑ ${SPITI_MOU_3_KYA.number} δίπλα σε κάθε όρο.`;

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('spiti-mou-3') });

/** Οι ερωτήσεις της σελίδας, ίδιες στο FAQPage. Οι απαντήσεις από τους όρους της ΚΥΑ. */
const FAQ = [
  {
    q: 'Ποιο σπίτι μπορώ να αγοράσω με το πρόγραμμα;',
    a: `Κατοικία αξίας έως ${feWhole(K.maxPropertyValue.value)} και έως ${K.maxSqm.value}\u00a0τ.μ. κύριων χώρων, κατασκευής έως ${grDate(K.builtBy.value)}. `
      + `Τα όρια αλλάζουν με περισσότερα από ${K.sqmBonusAboveChildren.value} παιδιά ή με αναπηρία ${fpRate(K.disabilityPct.value)} και άνω (άρθρο 4 της ΚΥΑ).`,
  },
  {
    q: 'Πόσο δάνειο δίνει το πρόγραμμα;',
    a: `Έως ${fpRate(K.maxLtvPct.value)} της αξίας και το πολύ ${feWhole(K.maxAmount.value)}, για κατοικία έως `
      + `${feWhole(K.maxPropertyValue.value)} (${K.maxAmount.ref} της ΚΥΑ). Το υπόλοιπο από ίδια κεφάλαια.`,
  },
  {
    q: 'Αποθηκεύονται τα στοιχεία που γράφω;',
    a: 'Όχι. Ο έλεγχος γίνεται στη συσκευή και τίποτα δεν στέλνεται ούτε αποθηκεύεται. Δεν χρειάζεται ούτε email ούτε εγγραφή.',
  },
] as const;

const PROSE = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0, textWrap: 'pretty' } as const;
const LINK = { color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 } as const;

export default function Page() {
  const today = athensToday();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      toolAppNode({ name: SPITI3_LABEL, url: URL, description: DESC }),
      breadcrumbJsonLd([{ name: TOOLS_HUB.label, path: TOOLS_HUB.href }, { name: SPITI3_LABEL, path: SPITI3_PATH }]),
      { '@type': 'FAQPage', mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  };

  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader entry="guide" />

      <main style={{ ...WRAP, padding: `clamp(24px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        {/* Η ΠΡΩΤΗ ΟΘΟΝΗ ΕΙΝΑΙ Ο ΕΛΕΓΧΟΣ. Τίτλος, μία πρόταση και αμέσως η πρώτη
            ερώτηση: στα 390 φαίνονται ο τίτλος και τα πρώτα πεδία χωρίς κύλιση. */}
        <div className="lp-eyebrow">{`ΚΥΑ ${SPITI_MOU_3_KYA.number}`}</div>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 12px', textWrap: 'balance' }}>
          {SPITI3_LABEL}
        </h1>
        <p style={{ ...PROSE, fontSize: 'clamp(15px,2vw,17px)', lineHeight: 1.6, margin: '0 0 clamp(18px,2.6vw,26px)' }}>
          {`Αφορά όσους είναι ${K.ageMin.value} έως ${K.ageMax.value}\u00a0ετών, με εισόδημα ${feWhole(K.incomeMin.value)} έως ${feWhole(K.incomeSingle.value)} για τον άγαμο και έως `
            + `${feWhole(K.incomeMarriedBase.value)} για το ζευγάρι, συν ${feWhole(K.incomeMarriedPerChild.value)} ανά παιδί. Δες ποια κριτήρια καλύπτεις, με το άρθρο\u00a0τους.`}
        </p>

        <Spiti3Check today={today} cta={
          <ToolCta
            title="Όταν ανοίξουν οι αιτήσεις, το ακίνητο σε μία θέση"
            body="Το PROPERWISE κρατά το δάνειο μαζί με το ακίνητο: τη δόση, το υπόλοιπο, τον ΕΝΦΙΑ και τις προθεσμίες. Δεν εγκρίνει δάνεια και δεν μιλά για λογαριασμό καμίας τράπεζας."
          />
        } />

        <Spiti3Answers name={SPITI_MOU_3.name} article={`${K.incomeSingle.ref}, ${SPITI_MOU_3_KYA.label}`} />

        <section style={{ marginTop: 'clamp(40px,5vw,60px)' }} aria-labelledby="spiti3-next">
          <h2 id="spiti3-next" style={{ fontSize: 'clamp(22px,2.4vw,28px)', fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1.15, margin: '0 0 12px' }}>
            {`Πότε ανοίγουν οι αιτήσεις για το ${SPITI_MOU_3.name};`}
          </h2>
          <p style={{ ...PROSE, marginBottom: 12 }}>{spitiMou3Line()}</p>
          <p style={PROSE}>
            Όλοι οι όροι με το άρθρο τους και η σύγκριση με το Ι και το ΙΙ είναι στον οδηγό{' '}
            <Link href={GUIDE.href} style={LINK}>{GUIDE.title}</Link>. Πόση θα είναι η δόση το δείχνει ο{' '}
            <Link href={CALC} style={LINK}>υπολογιστής στεγαστικού</Link>.
          </p>
        </section>

        <section style={{ marginTop: 'clamp(40px,5vw,60px)' }} aria-labelledby="spiti3-faq">
          <h2 id="spiti3-faq" style={{ fontSize: 'clamp(22px,2.4vw,28px)', fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1.15, margin: '0 0 4px' }}>
            Συχνές ερωτήσεις
          </h2>
          <div style={{ borderBottom: '1px solid var(--border-subtle)' }}>
            {FAQ.map(f => (
              <details key={f.q} className="lp-faq">
                <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '17px 0', fontSize: 15,
                  fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                  {f.q}
                  <span className="lp-plus" aria-hidden="true" style={{ color: 'var(--text-tertiary)', fontSize: 20, fontWeight: 400, lineHeight: 1, flexShrink: 0 }}>+</span>
                </summary>
                <p style={{ ...PROSE, margin: '0 0 18px' }}>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <p style={{ ...PROSE, marginTop: 'clamp(28px,4vw,40px)', fontSize: 13, color: 'var(--text-tertiary)' }}>
          {'Πηγή των κριτηρίων: '}
          <a href={SPITI_MOU_3_KYA.url} rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 }}>{SPITI_MOU_3_KYA.label}</a>
          {'. Την τελική κρίση την κάνει η τράπεζα.'}
        </p>
      </main>

      <PublicFooter entry="guide" />
    </div>
  );
}
