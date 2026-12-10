#!/usr/bin/env node
// Χτίζει τον πάγκο των κλικ: ολόκληρο τον πίνακα (app/dashboard/page.tsx)
// με τον διπλό της βάσης, για το scripts/e2e-tria-klik.mjs.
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
  entryPoints: [join(here, 'klik.tsx')],
  bundle: true,
  format: 'iife',
  jsx: 'automatic',
  target: 'es2022',
  outfile: join(out, 'klik.js'),
  logLevel: 'error',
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
    // Η σύνδεση myDATA ανοιχτή, όπως στην παραγωγή από 10/12/2026 (lib/mydata/flag.ts).
    'process.env.NEXT_PUBLIC_MYDATA_SYNC': '"1"',
    'process.env': 'BENCH_ENV',
  },
  // Ο ΑΝΑΓΝΩΣΤΗΣ ΤΟΥ Ε9 ΧΩΡΙΣ pdf.js: η πρώτη είσοδος «διαβάζει» το συνθετικό Ε9
  // (myaadeReadFake.ts). Μόνο η εισαγωγή του E9Onboard αλλάζει.
  plugins: [{
    name: 'myaade-read-fake',
    setup(b) {
      b.onResolve({ filter: /^\.\/myaadeRead$/ }, a => /E9Onboard\.tsx$/.test(a.importer) ? { path: join(here, 'myaadeReadFake.ts') } : undefined);
    },
  }],
  inject: [join(here, 'bench-env.js')],
  loader: { '.css': 'text' },
  alias: {
    '@/lib/supabase/client': join(here, '../e2e-money/fakeClient.ts'),
    'next/navigation': join(here, 'next-navigation.ts'),
    '@': root,
  },
});

writeBenchCss(root, out);
const NOW = process.env.BENCH_NOW || '2026-11-24T10:00:00+02:00';
const CLOCK = `(()=>{const R=Date,T0=R.parse(${JSON.stringify(NOW)}),S=R.now();`
  + `const now=()=>T0+(R.now()-S);`
  + `class D extends R{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}`
  + `window.Date=D})();`;
writeFileSync(join(out, 'klik.html'), `<!doctype html><html lang="el" data-mode="light"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Πάγκος κλικ</title>
<link rel="stylesheet" href="./globals.css">
<style>html,body{margin:0;padding:0}</style>
<script>${CLOCK}</script>
</head><body><script src="./klik.js"></script></body></html>`);
console.log('✓ ο πάγκος των κλικ χτίστηκε στο .perf-bench/klik.html');
