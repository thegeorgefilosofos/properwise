// npx tsx app/og/version.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΡΤΑ ΤΗΣ ΑΡΧΙΚΗΣ ΚΑΙ Η ΕΚΔΟΣΗ ΣΤΗ ΔΙΕΥΘΥΝΣΗ ΚΑΘΕ ΚΑΡΤΑΣ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο σύνδεσμος του properwise.gr στο WhatsApp έδειχνε την παλιά κάρτα, γιατί η
// πλατφόρμα κρατά την εικόνα ανά διεύθυνση και η διεύθυνση δεν άλλαζε ποτέ
// (/og/home). Εδώ: κάθε κάρτα έχει `?v=` από το σχέδιο και το περιεχόμενό της,
// το σχέδιο μετριέται από τα ίδια τα αρχεία και το ποσό της αρχικής βγαίνει
// από τον ζωντανό υπολογισμό της, όχι με το χέρι.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { shareImage } from './share';
import { SHARE_CARDS, shareIndexEntries } from './shareCards';
import { SHARE_INDEX } from './shareIndex';
import { HOME_CARD, HOME_SHARE_IMAGE, homeYear } from './homeShare';
import { ogVersion, ogUrl } from './version';
import { homeWords, homeProof } from './homeFrame';
import { noOrphan } from './frame';
import { axoSvg } from './axo';
import { brotliDecompressSync } from 'node:zlib';
import { AXO_PACKED, AXO_PACKED_VIEWBOX } from './axoPacked';
import { AXO_BODY, AXO_VIEWBOX } from '../HomeAxoSvg';
import { ogFrameFiles, ogFrameHash } from '@/lib/core/ogFrameHash';
import { homeDemo, HOME_DEMO_SPEC } from '@/lib/tools/homeDemo';
import { fmtFor } from '@/lib/core/format';
import { HOME_HERO } from '@/lib/core/site';
import { OG_LIGHT } from '@/lib/core/ogColors';
import { homeCopy } from '../homeCopy';
import { ENFIA_LAW, nb } from '../homeDemoWords';

let passed = 0, failed = 0;
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.error('✗ ' + name); } };
const code = (f: string) => readFileSync(f, 'utf8').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

// ── (α) Η ΕΚΔΟΣΗ ────────────────────────────────────────────────────────────
const slugs = Object.keys(SHARE_CARDS);
ok('κάθε κάρτα έχει `?v=` στη διεύθυνσή της', slugs.every(s => new RegExp(`^/og/${s}\\?v=[0-9a-z]{7}$`).test(shareImage(s).url)));
ok('η έκδοση είναι σταθερή για το ίδιο περιεχόμενο', ogVersion({ a: 1 }) === ogVersion({ a: 1 }));
ok('αλλάζει όταν αλλάζει το περιεχόμενο', ogVersion({ a: 1 }) !== ogVersion({ a: 2 }));
const before = ogVersion({ a: 1 });
process.env.OG_FRAME_HASH = 'allo-sxedio';
ok('αλλάζει όταν αλλάζει το σχέδιο', ogVersion({ a: 1 }) !== before);
delete process.env.OG_FRAME_HASH;
// ΤΟ ΕΥΡΕΤΗΡΙΟ ΤΩΝ ΣΕΛΙΔΩΝ ΛΕΕΙ ΟΣΑ Ο ΚΑΤΑΛΟΓΟΣ (22/12/2026). Οι σελίδες δεν
// διαβάζουν πια τον κατάλογο (app/og/share.ts)· αν το ευρετήριο μείνει πίσω,
// η σελίδα δείχνει παλιά έκδοση ή άλλο alt. Διόρθωση: npx tsx scripts/machine-files.ts
ok('το app/og/shareIndex.ts είναι ίδιο με τον κατάλογο (αλλιώς: npx tsx scripts/machine-files.ts)', JSON.stringify(SHARE_INDEX) === JSON.stringify(shareIndexEntries()));
// Και η διεύθυνση και το alt κάθε σελίδας είναι του καταλόγου, όπως πριν από το ευρετήριο.
const fromCatalog = (s: string) => s === 'home' ? HOME_SHARE_IMAGE : { url: ogUrl(s, SHARE_CARDS[s]), width: 1200, height: 630,
  alt: SHARE_CARDS[s].home ? `PROPERWISE: ${SHARE_CARDS[s].title}` : SHARE_CARDS[s].title };
for (const s of slugs) ok(`${s}: η σελίδα παίρνει την ίδια εικόνα με τον κατάλογο`, JSON.stringify(shareImage(s)) === JSON.stringify(fromCatalog(s)));
ok('η αρχική έχει την ίδια διεύθυνση από τη ρίζα και από τον κατάλογο', shareImage('home').url === HOME_SHARE_IMAGE.url && HOME_SHARE_IMAGE.url === ogUrl('home', SHARE_CARDS['home']));
ok('η αρχική κρατά διαστάσεις 1200×630', HOME_SHARE_IMAGE.width === 1200 && HOME_SHARE_IMAGE.height === 630);
ok('η αγγλική αρχική έχει δικό της alt', shareImage('en-home').alt === `PROPERWISE: ${HOME_HERO.en.h1.join(' ')}`);

// Η κάρτα των οδηγών έγραφε «Ενοίκια, Βραχυχρόνια, Ενοίκια, Βραχυχρόνια» (31/12/2026).
ok('καμία ετικέτα δύο φορές στην ίδια κάρτα', slugs.every(s => new Set(SHARE_CARDS[s].chips).size === SHARE_CARDS[s].chips.length));

// ── (β) ΤΟ ΣΧΕΔΙΟ ΜΕΤΡΙΕΤΑΙ ΑΠΟ ΤΑ ΑΡΧΕΙΑ ΤΟΥ ──────────────────────────────
const files = ogFrameFiles();
for (const f of ['app/og/frame.tsx', 'app/og/homeFrame.tsx', 'app/og/axo.ts', 'app/og/axoPacked.ts', 'lib/core/ogColors.ts',
  'components/BrandMark.tsx', 'app/homeDemoWords.ts', 'lib/tools/homeDemo.ts', 'app/og/fonts/inter-700.ttf']) {
  ok(`το αποτύπωμα του σχεδίου μετρά το ${f}`, files.includes(f));
}
ok('το αποτύπωμα είναι δέκα δεκαεξαδικά και σταθερό', /^[0-9a-f]{10}$/.test(ogFrameHash()) && ogFrameHash() === ogFrameHash());
ok('το next.config.ts το περνά στον κώδικα', /OG_FRAME_HASH:\s*ogFrameHash\(\)/.test(code('next.config.ts')));
ok('η διαδρομή αγνοεί την παράμετρο και μένει στατική', /dynamic = 'force-static'/.test(code('app/og/[slug]/route.tsx')) && !/searchParams|\.url\b/.test(code('app/og/[slug]/route.tsx')));

// ── (γ) Η ΚΑΡΤΑ ΤΗΣ ΑΡΧΙΚΗΣ ─────────────────────────────────────────────────
ok('η χρονιά της κάρτας είναι της Αθήνας', HOME_CARD.year === homeYear() && homeYear('2027-01-01') === 2027);
ok('η αγγλική κάρτα έχει την ίδια χρονιά', SHARE_CARDS['en-home'].year === HOME_CARD.year);
const p = homeProof(HOME_CARD.year!);
const want = homeDemo({ ...HOME_DEMO_SPEC }, p.year).enfia;
ok('ο ΕΝΦΙΑ της κάρτας είναι του ζωντανού υπολογισμού', p.enfia !== null && p.enfia === want);
// Το ποσό δεν μπαίνει στο περιεχόμενο της κάρτας· μετρά μέσω των αρχείων του σχεδίου.
ok('ο υπολογισμός του ΕΝΦΙΑ μετρά στο αποτύπωμα', ['lib/tools/homeDemo.ts', 'lib/tools/enfiaCarry.ts', 'lib/billing/enfia.ts'].every(f => files.includes(f)));
ok('η ρίζα δεν φορτώνει τον υπολογισμό', !/homeDemo/.test(code('app/og/homeShare.ts')));
ok('καμία γενική ετικέτα στην αρχική', SHARE_CARDS['home'].chips.length === 0 && SHARE_CARDS['en-home'].chips.length === 0);
const el = homeWords('el', p), en = homeWords('en', p);
ok('το ποσό γράφεται όπως στη σελίδα', el.amount === fmtFor('el').fe(want!) && en.amount === fmtFor('en').fe(want!));
ok('η πηγή είναι ο ν. 5219/2025', el.source.replace(/\u00A0/g, ' ').endsWith(' · ν. 5219/2025') && en.source.replace(/\u00A0/g, ' ').endsWith(' · Law 5219/2025'));
ok('η ετικέτα γράφει ΕΝΦΙΑ και τη χρονιά', el.label === `ΕΝΦΙΑ ${p.year}` && en.label === `ENFIA ${p.year}`);
ok('ο τίτλος στις δύο γραμμές του hero', el.lines.join(' ') === HOME_HERO.el.h1.join(' ') && en.lines.join(' ') === HOME_HERO.en.h1.join(' '));
ok('κανένα κόμμα πριν από το «και»', ![el.source, ...el.lines].some(s => /,\s*και(?=\s|$)/.test(s)));
// Οι λέξεις από μία πηγή με την αρχική, χωρίς το βαρύ λεξικό της στη διαδρομή.
for (const [loc, w] of [['el', el], ['en', en]] as const) {
  const d = homeCopy(loc).demo;
  ok(`${loc}: ίδια ετικέτα και πηγή με την κάρτα της αρχικής`, w.label === d.enfia(p.year) && w.source.startsWith(`${d.example} `) && w.source.endsWith(nb(ENFIA_LAW[loc])));
}
ok('η κάρτα δεν εισάγει το app/homeCopy.ts (+124 KB στη συνάρτηση)', !files.includes('app/homeCopy.ts'));
// Κανένα ψηφίο ποσού γραμμένο με το χέρι μέσα στο κείμενο της κάρτας.
const jsxText = code('app/og/homeFrame.tsx').match(/>[^<>{}]+</g) ?? [];
ok('κανένας αριθμός με το χέρι στην κάρτα', jsxText.every(t => !/\d/.test(t)));
// Κανένα μπλε: είναι του κουμπιού της σελίδας και η κάρτα δεν έχει κουμπί.
const DRAW = ['app/og/homeFrame.tsx', 'app/og/frame.tsx', 'app/og/paper.tsx'];
ok('κανένα μπλε στις κάρτες', DRAW.every(f => !/c\.accent\b/.test(code(f))));
// Κάθε κάρτα φορά το χαρτί της αρχικής: οι υπολογιστές έμεναν σκούροι (31/12/2026).
ok('κάθε σχέδιο κάρτας περνά από το κοινό χαρτί', DRAW.slice(0, 2).every(f => /\bpaper\(/.test(code(f))) && files.includes('app/og/paper.tsx'));
// Όλα μέσα στο κεντρικό τετράγωνο (απόφαση ιδιοκτήτη 22/12/2026).
ok('το κείμενο μένει στα 560 px του κεντρικού τετραγώνου', /const SQ = 630;/.test(code('app/og/paper.tsx')) && /const TEXT_W = 560;/.test(code('app/og/paper.tsx')));
ok('καμία διαβάθμιση στις κάρτες', DRAW.every(f => !/gradient/i.test(code(f))));

// ── (δ) ΤΟ ΣΧΕΔΙΟ ΤΟΥ HERO, ΧΩΡΙΣ CSS ───────────────────────────────────────
const svg = axoSvg({ ink: OG_LIGHT.ink, surface: OG_LIGHT.surface, width: 560 });
ok('καμία κλάση δεν μένει (ο Resvg δεν ξέρει το .hc-axo)', !/class=/.test(svg));
ok('καμία μεταβλητή CSS ή color-mix', !/var\(|color-mix/.test(svg));
ok('το συμπιεσμένο σχέδιο είναι ακριβώς το σχέδιο του hero (αλλιώς: node scripts/render-hero-axo.mjs)',
  brotliDecompressSync(Buffer.from(AXO_PACKED, 'base64')).toString('utf8') === AXO_BODY && AXO_PACKED_VIEWBOX === AXO_VIEWBOX);
ok('η κάρτα δεν φέρνει το ασυμπίεστο σχέδιο', !files.includes('app/HomeAxoSvg.ts'));
ok('το σχέδιο κρατά τη διαγράμμιση της σκιάς', svg.includes('url(#hcax-hatch)') && svg.includes('<pattern'));

// ── (ε) ΚΑΜΙΑ ΛΕΞΗ ΜΟΝΗ ΣΤΗΝ ΤΕΛΕΥΤΑΙΑ ΓΡΑΜΜΗ ΤΟΥ ΤΙΤΛΟΥ (23/12/2026) ─────────
// Η κάρτα του οδηγού «Σπίτι μου ΙΙΙ» έσπαγε «…και τι / αλλάζει» στη μικρογραφία.
ok('οι δύο τελευταίες λέξεις δένονται', noOrphan('Σπίτι μου ΙΙΙ: τι ίσχυε και τι αλλάζει') === 'Σπίτι μου ΙΙΙ: τι ίσχυε και τι\u00a0αλλάζει');
ok('μία λέξη μένει όπως είναι', noOrphan('Οδηγοί') === 'Οδηγοί');
ok('η κάρτα ζωγραφίζει τον τίτλο χωρίς ορφανή', code('app/og/frame.tsx').includes('{noOrphan(title)}'));

console.log(failed === 0 ? `✓ og/version: ${passed} έλεγχοι πέρασαν` : `✗ og/version: ${failed} απέτυχαν από ${passed + failed}`);
if (failed > 0) process.exit(1);
