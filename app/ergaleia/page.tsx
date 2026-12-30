// ═══════════════════════════════════════════════════════════════════════════
// ΚΟΜΒΟΣ ΕΡΓΑΛΕΙΩΝ — /ergaleia — όλοι οι δωρεάν υπολογισμοί σε μία σελίδα
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ (27.10.2026). Οι υπολογιστές ζούσαν μόνο στη στήλη του
// υποσέλιδου και στο μενού. Δεν υπήρχε σελίδα που να τους μαζεύει, οπότε η
// διαδρομή (BreadcrumbList) κάθε υπολογιστή είχε δύο κρίκους αντί για τρεις
// και η μηχανή αναζήτησης δεν έβλεπε τους υπολογιστές ως οικογένεια, όπως
// βλέπει τους οδηγούς στο /odigos.
//
// ΚΑΝΕΝΑΣ ΚΑΤΑΛΟΓΟΣ ΓΡΑΜΜΕΝΟΣ ΕΔΩ. Οι κάρτες, το πλήθος και το ItemList
// βγαίνουν από το PUBLIC_TOOLS (lib/core/publicTools.ts), τον ίδιο κατάλογο με
// το υποσέλιδο και το /llms.txt. Νέος υπολογιστής που μπαίνει εκεί εμφανίζεται
// εδώ μόνος του: στο θέμα του αν δηλώνει `topic`, αλλιώς στους «Άλλους
// υπολογισμούς». Τα θέματα και η σειρά τους είναι κοινά με τον κόμβο των
// οδηγών (lib/core/topics.ts) και η σύνθεση κοινή (app/HubParts.tsx).
// ═══════════════════════════════════════════════════════════════════════════
import { GuideNext } from '../odigos/GuideParts';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import { PUBLIC_TOOLS, TOOLS_HUB, type PublicTool } from '@/lib/core/publicTools';
import { TOPICS, topicAnchor, type TopicId } from '@/lib/core/topics';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { organizationNode, pageNode } from '@/lib/seo/organization';
import { PublicHeader, PublicFooter, JsonLd, WRAP, WRAP_PAD } from '../PublicChrome';
import { HubSection, HubLink, type HubItem } from '../HubParts';
import { SPITI3_LABEL, SPITI3_PATH } from '../spiti-mou-3/path';
import { shareImage } from '../og/share';
import { publicMetadata } from '../publicMetadata';

const TITLE = 'Υπολογισμοί για ιδιοκτήτες ακινήτων: φόρος, ΕΝΦΙΑ, δόση';
// Ο ορατός τίτλος, σύντομος (10/12/2026). Ο τίτλος της αναζήτησης κρατά τις
// λέξεις-κλειδιά· στο H1 διαβάζονταν σαν λίστα λέξεων.
const H1 = 'Υπολογισμοί για ιδιοκτήτες';
// Το πλήθος από τον κατάλογο· τα θέματα ως οικογένειες, όχι ως λίστα ονομάτων
// που θα έμενε πίσω με τον επόμενο υπολογιστή.
const DESC =
  `${PUBLIC_TOOLS.length} υπολογισμοί για ιδιοκτήτες ακινήτων, χωρίς εγγραφή: φόρος ενοικίων, ΕΝΦΙΑ, `
  + 'έξοδα αγοράς, δόση στεγαστικού, απόδοση και τιμές ρεύματος.';
const URL = siteUrl(TOOLS_HUB.href);

export const metadata: Metadata = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('ergaleia') });

/** Ο σύνδεσμος στο ίδιο θέμα του κόμβου των οδηγών. */
const guides = (id: TopicId, text: string) => <HubLink href={`/odigos#${topicAnchor(id)}`}>{text}</HubLink>;

// Η εισαγωγή κάθε θέματος για τα εργαλεία· οι οδηγοί του ίδιου θέματος εξηγούν
// τους κανόνες πίσω από τα ποσά.
const LEDES: Record<TopicId, ReactNode> = {
  // ΜΙΑ ΠΡΟΤΑΣΗ ΑΝΑ ΘΕΜΑ (10/12/2026), με τον σύνδεσμο στους οδηγούς του.
  enoikia: <>
    Ο φόρος του ενοικίου και τα καθαρά της βραχυχρόνιας δίπλα στη μακροχρόνια, με τους κανόνες στους{' '}
    {guides('enoikia', 'οδηγούς για τα ενοίκια')}.
  </>,
  enfia: <>
    Ο ΕΝΦΙΑ ως ενδεικτικό ποσό, με τον τύπο και τις δόσεις στους{' '}
    {guides('enfia', 'οδηγούς για τον ΕΝΦΙΑ')}.
  </>,
  agora: <>
    Δόση, καθαρή απόδοση και κόστος ρεύματος, με τον έλεγχο{' '}
    <HubLink href={SPITI3_PATH}>«{SPITI3_LABEL}»</HubLink> και τους{' '}
    {guides('agora', 'οδηγούς για την αγορά')}.
  </>,
};

// ΚΑΘΕ ΚΑΡΤΑ ΛΕΕΙ ΤΙ ΒΓΑΖΕΙ ΚΑΙ ΕΧΕΙ ΜΙΑ ΕΝΕΡΓΕΙΑ (16/12/2026): το αποτέλεσμα από
// τον κατάλογο (`gives`) και το «Υπολόγισε» στη βάση, στο ίδιο ύψος σε όλη τη σειρά.
const item = (t: PublicTool): HubItem => ({ href: t.href, kicker: 'Υπολογισμός', title: t.label, desc: t.desc, out: t.gives, outLabel: 'Αποτέλεσμα' });


// Τα θέματα με τη σειρά τους και στο τέλος όσοι υπολογιστές δεν δηλώνουν θέμα.
// Ομάδα χωρίς υπολογιστή δεν εμφανίζεται.
const GROUPS = [
  ...TOPICS.map(t => ({ id: topicAnchor(t.id), title: t.title as string, lede: LEDES[t.id] as ReactNode,
    tools: PUBLIC_TOOLS.filter(x => x.topic === t.id) })),
  { id: 'thema-alla', title: 'Άλλοι υπολογισμοί', lede: undefined, tools: PUBLIC_TOOLS.filter(x => !x.topic) },
].filter(g => g.tools.length > 0);

// Η σειρά του ItemList είναι η σειρά της σελίδας.
const ORDERED = GROUPS.flatMap(g => g.tools);

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    organizationNode(),
    {
      ...pageNode('CollectionPage', URL, 'el'),
      name: TITLE,
      description: DESC,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: ORDERED.map((t, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: siteUrl(t.href),
          name: t.label,
        })),
      },
    },
    breadcrumbJsonLd([{ name: TOOLS_HUB.label, path: TOOLS_HUB.href }]),
  ],
};

export default function Page() {
  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="ergaleia" entry="calculator" />

      {/* `data-nohy`: χωρίς μαλακά ενωτικά, όπως ο κόμβος των οδηγών. */}
      <main data-nohy="" style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        <p className="po-just" style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
          Ενδεικτικοί υπολογισμοί με βάση τον νόμο, στη συσκευή, χωρίς εγγραφή.
        </p>

        {GROUPS.map(g => (
          <HubSection key={g.id} id={g.id} title={g.title} lede={g.lede} items={g.tools.map(item)} cta="Υπολόγισε" />
        ))}
        <div style={{ marginTop: 'clamp(40px,5vw,60px)' }}><GuideNext guide={{ href: '/ergaleia' }} entry="calculator" /></div>
      </main>

      <PublicFooter entry="calculator" />
    </div>
  );
}
