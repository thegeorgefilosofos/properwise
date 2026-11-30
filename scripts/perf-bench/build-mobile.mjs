#!/usr/bin/env node
// Χτίζει τον πάγκο κινητού. Ιδιο ψευδώνυμο βάσης με τον perf-bench, αλλά με
// ΟΛΟΚΛΗΡΟ το globals.css — αλλιώς λείπουν .card/.app-content και όλα τα
// media queries, δηλαδή ό,τι ακριβώς κρίνεται σε στενή οθόνη.
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
import { writeBenchCss } from './bench-css.mjs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const out = join(root, '.perf-bench');
mkdirSync(out, { recursive: true });

await build({
  entryPoints: [join(here, 'mobile.tsx')],
  bundle: true,
  format: 'iife',
  jsx: 'automatic',
  target: 'es2022',
  outfile: join(out, 'mobile.js'),
  logLevel: 'error',
  // ΤΟ «process is not defined» ΕΡΙΧΝΕ ΟΛΟΚΛΗΡΗ ΤΗ ΣΚΗΝΗ, ΣΙΩΠΗΛΑ. Οταν μπήκε η
  // καρτέλα ενοικιαστή, ο πάγκος τράβηξε μαζί της modules που διαβάζουν
  // `process.env.NEXT_PUBLIC_SITE_URL` και `NEXT_PUBLIC_SUPABASE_URL`. Στον
  // περιηγητή το `process` δεν υπάρχει, οπότε η απόδοση έσκαγε πριν γράψει
  // τίποτα: η σκηνή έβγαινε ΚΕΝΗ και ο έλεγχος διάταξης «πράσινος», επειδή σε
  // κενή σελίδα δεν υπάρχει τίποτα κομμένο. Δηλώνονται όλες ρητά, με τιμές
  // πάγκου.
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_SITE_URL': '"https://example.invalid"',
    'process.env.NEXT_PUBLIC_SUPABASE_URL': '"https://example.invalid"',
    'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': '"anon"',
    'process.env.NEXT_PUBLIC_SENTRY_DSN': 'undefined',
    'process.env.NEXT_PUBLIC_BUILD_SHA': '"bench"',
    'process.env.NEXT_PUBLIC_INBOUND_DOMAIN': '"example.invalid"',
    'process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY': 'undefined',
    'process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION': 'undefined',
    // Ο,τι διαβάζει `process.env.X` για άγνωστο X, ή ρωτά `typeof process`.
    'process.env': 'BENCH_ENV',
  },
  inject: [join(here, 'bench-env.js')],
  loader: { '.css': 'text' },
  alias: {
    '@/lib/supabase/client': join(here, '../e2e-money/fakeClient.ts'),
    // Ο χώρος του γραφείου πλοηγείται με `useRouter`· ο πάγκος δεν έχει Next.
    'next/navigation': join(here, 'next-navigation.ts'),
    '@': root,
  },
});

// Οι γραμματοσειρές φορτώνουν από τον δίσκο: δες bench-css.mjs.
writeBenchCss(root, out);
// ═══ Ο ΠΑΓΚΟΣ ΕΒΛΕΠΕ ΕΝΑ ΑΠΟ ΤΑ ΕΞΙ ═══════════════════════════════════════
// Η εφαρμογή έχει ΔΥΟ καταστάσεις (light, dark). Ο πάγκος έγραφε
// `data-mode="dark"` καρφωτά, οπότε ΚΑΙ ΟΙ ΟΚΤΩ σαρωτές του ταμπλό — διάταξη,
// αντίθεση, στοίχιση, στόχοι αφής — έβλεπαν πάντα το σκούρο. Το φωτεινό
// θέμα, δηλαδή 39 σκηνές επί 22 συσκευές, δεν σαρώθηκε ποτέ. (Τα τρία
// «θέματα» midnight/obsidian/violet του `data-theme` δεν είχαν ποτέ κανόνα
// CSS και έφυγαν από την εφαρμογή και από εδώ.)
//
// ΓΙΑΤΙ ΜΕΤΡΑΕΙ ΠΕΡΙΣΣΟΤΕΡΟ ΑΠ' ΟΣΟ ΦΑΙΝΕΤΑΙ. Η αντίθεση δεν κληρονομείται
// από θέμα σε θέμα: το `--text-tertiary` πάνω σε `--bg-elevated` είναι άλλος
// λόγος σε κάθε παλέτα. Ενας έλεγχος WCAG που τρέχει σε ΕΝΑ θέμα δεν λέει
// τίποτα για το άλλο — απλώς ακούγεται σαν να λέει.
//
// Η προεπιλογή μένει ό,τι ήταν, ώστε καμία υπάρχουσα μέτρηση να μη μετακινηθεί.
const MODE = process.env.BENCH_MODE || 'dark';

// ═══ ΤΟ «ΣΗΜΕΡΑ» ΤΟΥ ΠΑΓΚΟΥ ΕΙΝΑΙ ΣΤΑΘΕΡΟ ════════════════════════════════════
// ΤΙ ΕΓΙΝΕ (29/11/2026). Το πρώτο κάδρο της Νόας μετρούσε 35571 px² στις 24/11
// και 38201 px² στις 29/11 πάνω στον ΙΔΙΟ κώδικα (b8112f2): σκηνές με
// ημερομηνίες σε σχέση με σήμερα («Πριν από 4 ημέρες», «Ληξιπρόθεσμο»,
// προθεσμίες, τιμολόγηση) άλλαζαν κείμενο και μήκος με το ημερολόγιο και η
// καστάνια κοκκίνιζε σε κάθε κλαδί χωρίς καμία αλλαγή. Μια μέτρηση που
// εξαρτάται από τη μέρα που τρέχει δεν είναι μέτρηση.
//
// ΤΙ ΚΑΝΕΙ. Πριν από οποιονδήποτε κώδικα του πάγκου, το `Date` της σελίδας
// ξεκινά από το `BENCH_NOW` και προχωρά με τον πραγματικό χρόνο που περνά
// (χρονόμετρα, κινήσεις και «πριν από 30″» δουλεύουν όπως πριν). Ημερομηνία
// με όρισμα (`new Date('2026-01-01')`) μένει όπως ήταν. Η προεπιλογή είναι η
// τελευταία μέρα που όλες οι σαρώσεις ήταν πράσινες στο CI· `BENCH_NOW=…`
// αλλάζει τη μέρα για όποιον θέλει να δει μια σκηνή σε άλλη ημερομηνία.
const BENCH_NOW = process.env.BENCH_NOW || '2026-11-24T10:00:00+02:00';
if (!Number.isFinite(Date.parse(BENCH_NOW))) {
  console.error(`✗ BENCH_NOW=${BENCH_NOW}: δεν είναι ημερομηνία ISO`);
  process.exit(2);
}
const CLOCK = `(()=>{const R=Date,T0=R.parse(${JSON.stringify(BENCH_NOW)}),S=R.now();`
  + `const now=()=>T0+(R.now()-S);`
  + `class D extends R{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}`
  + `window.Date=D})();`;

writeFileSync(join(out, 'mobile.html'), `<!doctype html><html lang="el" data-mode="${MODE}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Πάγκος κινητού</title>
<link rel="stylesheet" href="./globals.css">
<style>html,body{margin:0;padding:0}</style>
<script>${CLOCK}</script>
</head><body><script src="./mobile.js"></script></body></html>`);

console.log(`✓ ο πάγκος κινητού χτίστηκε στο .perf-bench/mobile.html · ${MODE} · σήμερα ${BENCH_NOW}`);
