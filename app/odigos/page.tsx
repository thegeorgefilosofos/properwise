// ═══════════════════════════════════════════════════════════════════════════
// ΚΟΜΒΟΣ ΟΔΗΓΩΝ — /odigos — η μία, ορατή πόρτα για όλους τους οδηγούς
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Οι οδηγοί ζούσαν σε τέσσερις χωριστές διευθύνσεις και ο χρήστης
// τους έβρισκε μόνο (α) μέσα από το αντίστοιχο εργαλείο ή (β) από μηχανή
// αναζήτησης. Καμία σελίδα δεν τους μάζευε σε ένα σημείο που να δείχνει το
// υποσέλιδο. Αυτός ο κόμβος είναι εκείνο το σημείο: ένας σύνδεσμος «Οδηγοί»
// στο υποσέλιδο φτάνει εδώ· εδώ φαίνονται και οι τέσσερις με μια ματιά.
//
// Είναι και SEO κέρδος: CollectionPage/ItemList που δένει τους τέσσερις οδηγούς
// σε μία οικογένεια. Server Component, καμία εξάρτηση από 'use client'.
// ═══════════════════════════════════════════════════════════════════════════
import { GuideNext } from './GuideParts';
import type { Metadata } from 'next';
import { T } from '@/components/tokens';
import { siteUrl } from '@/lib/core/site';
import type { ReactNode } from 'react';
import { PublicHeader, PublicFooter, JsonLd, WRAP, WRAP_PAD } from '../PublicChrome';
import { HubSection, HubLink } from '../HubParts';
import { shareImage } from '../og/share';
import { publicMetadata } from '../publicMetadata';
import { LISTED_GUIDES, GUIDES_UPDATED, GUIDE_GROUPS, guideAt } from './guides';
import { PUBLIC_TOOLS, TOOLS_HUB } from '@/lib/core/publicTools';
import { breadcrumbJsonLd } from '@/lib/seo/breadcrumbs';
import { organizationNode, pageNode } from '@/lib/seo/organization';
import { FEED_PATH } from '@/lib/seo/feed';

// Ο ΚΟΜΒΟΣ ΔΕΝ ΕΙΝΑΙ ΜΟΝΟ ΦΟΡΟΙ (απόφαση ιδιοκτήτη 20/10/2026): έχει πια στεγαστικό,
// μισθώσεις και βραχυχρόνια. 55 χαρακτήρες, ο τίτλος είναι απόλυτος (publicMetadata).
// Ίδιος στο H1, στο CollectionPage και στην κάρτα κοινοποίησης (app/og/share.ts).
const TITLE = 'Οδηγοί για ιδιοκτήτες ακινήτων: φόροι, ενοίκια, στέγαση';
// Ο ορατός τίτλος, σύντομος (10/12/2026), όπως στο /ergaleia.
// ΚΑΙ ΟΙ ΕΝΟΙΚΙΑΣΤΕΣ (27/12/2026): ο κόμβος έχει οδηγούς γι’ αυτούς (επιστροφή ενοικίου,
// «Σπίτι μου») και ο τίτλος μιλούσε μόνο σε ιδιοκτήτες.
const H1 = 'Οδηγοί για ιδιοκτήτες και ενοικιαστές';
// ΕΛΕΓΕ ΤΕΣΣΕΡΑ ΘΕΜΑΤΑ ΕΝΩ ΟΙ ΟΔΗΓΟΙ ΕΙΝΑΙ ΠΕΡΙΣΣΟΤΕΡΟΙ. Η περιγραφή γράφτηκε
// για τους πρώτους τέσσερις και έμεινε ίδια όσο ο κατάλογος μεγάλωνε· στα
// αποτελέσματα αναζήτησης ο κόμβος έκρυβε τους μισούς. Το πλήθος έρχεται από
// τον κατάλογο και τα θέματα λέγονται ως οικογένειες, όχι ως λίστα τίτλων που
// θα ξέφευγε από το μήκος της περιγραφής. Μετρά όσους δείχνει ο κόμβος
// (`LISTED_GUIDES`): ο οδηγός εκτός καταλόγου (`unlisted`, guides.ts) δεν
// μπαίνει ούτε στις κάρτες ούτε στο ItemList.
const DESC =
  `${LISTED_GUIDES.length} οδηγοί για ιδιοκτήτη και ενοικιαστή: φόρος ενοικίων, ΕΝΦΙΑ, μισθωτήριο, βραχυχρόνια, `
  + 'κληρονομιά και στεγαστικό. Με πηγές και παραδείγματα.';
const URL = siteUrl('/odigos');

// ═══ ΟΙ ΟΜΑΔΕΣ ΤΟΥ ΚΟΜΒΟΥ (27.10.2026) ════════════════════════════════════
// Ο ΚΟΜΒΟΣ ΗΤΑΝ ΛΕΠΤΟΣ: μία πρόταση εισαγωγής και κάρτες, περίπου 470 λέξεις
// μαζί με την κεφαλίδα και το υποσέλιδο (έλεγχος 27/10/2026). Ο αναγνώστης
// δεν έβλεπε πώς δένονται οι οδηγοί μεταξύ τους ούτε με ποιον υπολογιστή και
// η μηχανή αναζήτησης έβλεπε σελίδα-πυλώνα χωρίς δικό της περιεχόμενο. Τώρα
// κάθε οδηγός ανήκει σε ένα θέμα (`topic`, guides.ts) και κάθε θέμα έχει μια
// παράγραφο που λέει τι απαντούν οι οδηγοί του και ποιος υπολογιστής κάνει
// τον λογαριασμό στα δικά σου ποσά.
//
// ΚΑΝΕΝΑΣ ΑΡΙΘΜΟΣ ΓΡΑΜΜΕΝΟΣ ΕΔΩ. Συντελεστές, όρια και ημερομηνίες ζουν στους
// οδηγούς, με την πηγή τους· το πλήθος κάθε ομάδας βγαίνει από τον κατάλογο.
// Οι σύνδεσμοι στους υπολογιστές περνούν από τον κατάλογο PUBLIC_TOOLS: διαδρομή
// που δεν υπάρχει εκεί σταματά το build, αντί να γίνει σύνδεσμος στο 404.
const tool = (href: string, text: string) => {
  const t = PUBLIC_TOOLS.find(x => x.href === href);
  if (!t) throw new Error(`Άγνωστος υπολογιστής: ${href}`);
  return <HubLink href={t.href}>{text}</HubLink>;
};

// ΟΜΑΔΕΣ ΜΕ ΒΑΣΗ ΤΗΝ ΚΑΤΑΣΤΑΣΗ ΤΟΥ ΑΝΑΓΝΩΣΤΗ (27/12/2026). Τα ονόματα, η σειρά και οι
// οδηγοί κάθε ομάδας ζουν στο `GUIDE_GROUPS` (guides.ts)· εδώ μόνο η εισαγωγή της
// καθεμιάς, με τον υπολογιστή της. ΜΙΑ ΠΡΟΤΑΣΗ ΑΝΑ ΟΜΑΔΑ (10/12/2026): οι κάρτες
// από κάτω λένε τα υπόλοιπα.
const LEDES: Record<string, ReactNode> = {
  'thema-enoikiastes': <>
    Για ενοικιαστές και φοιτητές, με τον{' '}
    {tool('/ypologismos-stegastikou-daneiou', 'υπολογισμό στεγαστικού δανείου')} για όποιον θέλει να αγοράσει.
  </>,
  'thema-enoikia': <>
    Από τη δήλωση της μίσθωσης ως το καθαρό ποσό, με τον{' '}
    {tool('/ypologismos-forou-enoikion', 'υπολογισμό φόρου ενοικίων')}.
  </>,
  'thema-vraxyxronia': <>
    Πρώτα οι κανόνες και μετά το κόστος, με τη{' '}
    {tool('/vraxyxronia-i-makroxronia', 'σύγκριση βραχυχρόνιας και μακροχρόνιας')}.
  </>,
  'thema-enfia': <>
    Από τη δήλωση στην πληρωμή, με τον{' '}
    {tool('/ypologismos-enfia', 'υπολογισμό ΕΝΦΙΑ')} για ένα συγκεκριμένο ακίνητο.
  </>,
  'thema-agora': <>
    Αγορά, γονική παροχή, κληρονομιά και ιδιοκτήτες στο εξωτερικό, με τα{' '}
    {tool('/exoda-agoras-akinitou', 'έξοδα αγοράς ακινήτου')}.
  </>,
};

/** Οι ομάδες με τους οδηγούς τους, στη σειρά του `GUIDE_GROUPS` (η πληρότητά τους ελέγχεται στο guides.test.ts). */
const GROUPS = GUIDE_GROUPS.map(x => ({ id: x.id, title: x.title, lede: LEDES[x.id], guides: x.guides.map(guideAt) }));
/** Οι οδηγοί με τη σειρά που τους δείχνει ο κόμβος. */
const SHOWN = GROUPS.flatMap(x => x.guides);


const BASE_META = publicMetadata({ title: TITLE, description: DESC, url: URL, image: shareImage('odigos') });
// Η ΡΟΗ RSS ΤΩΝ ΟΔΗΓΩΝ (lib/seo/feed.ts), δηλωμένη στο <head> ώστε ο αναγνώστης
// ροών να τη βρίσκει από τη διεύθυνση του κόμβου.
export const metadata: Metadata = {
  ...BASE_META,
  alternates: { ...BASE_META.alternates, types: { 'application/rss+xml': [{ url: siteUrl(FEED_PATH), title: 'PROPERWISE: Οδηγοί' }] } },
};

// Η διαδρομή «Αρχική › Οδηγοί» μπαίνει στο ίδιο `@graph`, από την κοινή
// συνάρτηση (lib/seo/breadcrumbs.ts) που διαβάζουν και οι οδηγοί του κόμβου.
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    organizationNode(),
    {
      ...pageNode('CollectionPage', URL, 'el'),
      name: TITLE,
      description: DESC,
      dateModified: GUIDES_UPDATED,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: SHOWN.map((g, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: siteUrl(g.href),
          name: g.title,
        })),
      },
    },
    breadcrumbJsonLd([{ name: 'Οδηγοί', path: '/odigos' }]),
  ],
};

export default function Page() {
  return (
    <div className="po-tool-page" data-mode="dark" style={{ background: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: T.font.sans }}>
      <JsonLd data={jsonLd} />
      <PublicHeader current="odigos" />

      {/* `data-nohy`: κανένα μαλακό ενωτικό ούτε από τον στοιχειοθέτη της σελίδας
          (lib/ui/typeset.ts), όπως στους οδηγούς (GuideParts, `GuideMain`). */}
      <main className="pf-read po-grid" data-nohy="" style={{ ...WRAP, padding: `clamp(28px,4vw,44px) ${WRAP_PAD} clamp(56px,7vw,88px)` }}>
        {/* Χωρίς ετικέτα «Οδηγοί» από πάνω: ο τίτλος ξεκινά με την ίδια λέξη και
            η εισαγωγή την έλεγε τρίτη φορά. */}
        <h1 style={{ fontSize: 'clamp(30px,3.6vw,48px)', fontWeight: 600, letterSpacing: '-0.045em',
          lineHeight: 1.1, margin: '0 0 14px', textWrap: 'balance' }}>
          {H1}
        </h1>
        {/* Η ΕΙΣΑΓΩΓΗ: ΣΤΟ ΠΛΑΤΟΣ ΤΩΝ ΚΑΡΤΩΝ. Ενα μέτρο 640 την έκοβε στο μισό
            της σειράς των καρτών (01.10.2026). Από 06.10.2026 το `.po-just`
            στοιχίζεται αριστερά (globals.css, «ΠΕΡΑ ΠΕΡΑ ΜΟΝΟ ΣΤΙΣ ΣΤΗΛΕΣ
            ΑΝΑΓΝΩΣΗΣ») και από 13.10.2026 χωρίς `hy()`: τα μαλακά ενωτικά του
            δεν έκοβαν πια τίποτα, έμεναν μόνο στο κείμενο που αντιγράφεται.

            ΟΙ ΚΑΡΤΕΣ ΟΧΙ. Η περιγραφή κάθε κάρτας είναι τρεις γραμμές σε στήλη
            τριακοσίων: αριστερά, χωρίς `hy()`, με `pretty`. Ο στοιχειοθέτης
            (lib/ui/typeset.ts) δεν μπαίνει πια μέσα σε σύνδεσμο, οπότε δεν τις
            ξαναστοιχίζει («διανυκτέρευ-ση», «απαλλα-γές» στα 1440). */}
        <p className="po-just" style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
          Κάθε κανόνας με τη νομική του βάση, τις πηγές του και παράδειγμα σε ευρώ· οι υπολογισμοί είναι στα{' '}
          <HubLink href={TOOLS_HUB.href}>εργαλεία</HubLink>.
        </p>

        {/* ΚΑΘΕ ΘΕΜΑ ΜΕ ΤΗΝ ΕΙΣΑΓΩΓΗ ΤΟΥ, ΜΕΤΑ ΟΙ ΚΑΡΤΕΣ ΤΟΥ (27.10.2026). Ο τίτλος
            του θέματος είναι H2 και ο τίτλος κάθε κάρτας H3, ώστε το διάγραμμα
            επικεφαλίδων να λέει θέμα και οδηγό. */}
        {GROUPS.map(t => (
          <HubSection key={t.id} id={t.id} title={t.title} lede={t.lede} items={t.guides} />
        ))}
        <div style={{ marginTop: 'clamp(40px,5vw,60px)' }}><GuideNext guide={{ href: '/odigos' }} /></div>
      </main>

      <PublicFooter entry="guide" />
    </div>
  );
}
