#!/usr/bin/env node
// Χτίζει τον πάγκο της σύνδεσης (login-bench.tsx) στο .perf-bench/login.html, με τα ίδια ψευδώνυμα με τον πάγκο klik.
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
  entryPoints: [join(here, 'login-bench.tsx')], bundle: true, format: 'iife', jsx: 'automatic', target: 'es2022',
  outfile: join(out, 'login.js'), logLevel: 'error',
  define: {
    'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_SITE_URL': '"https://example.invalid"',
    'process.env.NEXT_PUBLIC_SUPABASE_URL': '"https://example.invalid"', 'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': '"anon"',
    'process.env.NEXT_PUBLIC_SENTRY_DSN': 'undefined', 'process.env.NEXT_PUBLIC_BUILD_SHA': '"bench"', 'process.env': 'BENCH_ENV',
  },
  inject: [join(pb, 'bench-env.js')], loader: { '.css': 'text' },
  plugins: [{ name: 'node-stub', setup(b) { b.onResolve({ filter: /^node:/ }, () => ({ path: join(here, 'node-stub.js') })); } }],
  alias: { '@/lib/supabase/lazy': join(here, 'auth-stub.ts'), '@/lib/supabase/client': join(pb, '../e2e-money/fakeClient.ts'), 'next/navigation': join(pb, 'next-navigation.ts'), 'next/link': join(here, 'next-link.tsx'), '@': root },
});
writeBenchCss(root, out);
writeFileSync(join(out, 'login.html'), `<!doctype html><html lang="el" data-mode="light"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Πάγκος σύνδεσης</title><link rel="stylesheet" href="./globals.css"><style>html,body{margin:0;padding:0}</style>
</head><body><script src="./login.js"></script></body></html>`);
console.log('✓ ο πάγκος της σύνδεσης χτίστηκε στο .perf-bench/login.html');
