#!/usr/bin/env node
// v4.4: ο πάγκος klik για την ταινία, ίδιος με το scripts/perf-bench/build-klik.mjs εκτός από τα δεδομένα
// (video-data.ts: καμία εκπρόθεσμη κατάσταση). Γράφει .perf-bench/klik-video.html· ο πάγκος των μετρήσεων δεν αλλάζει.
//   BENCH_NOW=2026-12-14T10:00:00+02:00 node docs/marketing/kamari/2026-12-14-mydata-syntoma/build-klik-video.mjs
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeBenchCss } from '../../../../scripts/perf-bench/bench-css.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const pb = join(root, 'scripts/perf-bench');
const out = join(root, '.perf-bench');
mkdirSync(out, { recursive: true });
await build({
  entryPoints: [join(pb, 'klik.tsx')], bundle: true, format: 'iife', jsx: 'automatic', target: 'es2022',
  outfile: join(out, 'klik-video.js'), logLevel: 'error',
  define: {
    'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_SITE_URL': '"https://example.invalid"',
    'process.env.NEXT_PUBLIC_SUPABASE_URL': '"https://example.invalid"', 'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': '"anon"',
    'process.env.NEXT_PUBLIC_SENTRY_DSN': 'undefined', 'process.env.NEXT_PUBLIC_BUILD_SHA': '"bench"',
    'process.env.NEXT_PUBLIC_INBOUND_DOMAIN': '"example.invalid"', 'process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY': 'undefined',
    'process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION': 'undefined', 'process.env.NEXT_PUBLIC_MYDATA_SYNC': '"1"', 'process.env': 'BENCH_ENV',
  },
  plugins: [{
    name: 'video-data',
    setup(b) {
      b.onResolve({ filter: /^\.\/myaadeRead$/ }, (a) => /E9Onboard\.tsx$/.test(a.importer) ? { path: join(pb, 'myaadeReadFake.ts') } : undefined);
      b.onResolve({ filter: /^\.\/data$/ }, (a) => /perf-bench[\\/]klik\.tsx$/.test(a.importer) ? { path: join(here, 'video-data.ts') } : undefined);
    },
  }],
  inject: [join(pb, 'bench-env.js')], loader: { '.css': 'text' },
  alias: { '@/lib/supabase/client': join(pb, '../e2e-money/fakeClient.ts'), 'next/navigation': join(pb, 'next-navigation.ts'), '@': root },
});
writeBenchCss(root, out);
const NOW = process.env.BENCH_NOW || '2026-12-14T10:00:00+02:00';
const CLOCK = `(()=>{const R=Date,T0=R.parse(${JSON.stringify(NOW)}),S=R.now();`
  + `const now=()=>T0+(R.now()-S);`
  + `class D extends R{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}`
  + `window.Date=D})();`;
writeFileSync(join(out, 'klik-video.html'), `<!doctype html><html lang="el" data-mode="light"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Πάγκος κλικ (ταινία)</title>
<link rel="stylesheet" href="./globals.css">
<style>html,body{margin:0;padding:0}</style>
<script>${CLOCK}</script>
</head><body><script src="./klik-video.js"></script></body></html>`);
console.log('✓ ο πάγκος της ταινίας χτίστηκε στο .perf-bench/klik-video.html');
