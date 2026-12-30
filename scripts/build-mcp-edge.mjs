#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΙΑΚΟΜΙΣΤΗΣ MCP ΣΕ ΕΝΑ ΑΡΧΕΙΟ, ΓΙΑ ΤΗ SUPABASE EDGE FUNCTION
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Ο διακομιστής MCP δεν χωρά στο Vercel (lib/mcp/http.ts: μία
// διαδρομή ακόμη ξεπερνά το όριο βάρους). Τρέχει ως supabase/functions/mcp.
// Ο κώδικάς του όμως είναι ο κώδικας των δημόσιων υπολογιστών, γραμμένος για
// το Next: εισαγωγές `@/…` χωρίς κατάληξη, που το Deno δεν διαβάζει. Αντί για
// δεύτερο αντίγραφο, το esbuild τον δένει σε ΕΝΑ αρχείο JavaScript
// (supabase/functions/mcp/engine.mjs) μαζί με το SDK και το zod.
//
// ΤΟ ΑΡΧΕΙΟ ΕΙΝΑΙ ΣΤΟ ΑΠΟΘΕΤΗΡΙΟ ΕΠΙΤΗΔΕΣ. Το supabase-deploy.yml ανεβάζει
// συναρτήσεις όταν αλλάζει κάτι κάτω από supabase/functions/**. Μια αλλαγή στο
// lib/billing/** αλλάζει το engine.mjs, άρα ανεβάζει και τη συνάρτηση: ο
// βοηθός AI δεν μένει με την περσινή κλίμακα. Το lib/mcp/edge.test.ts
// κοκκινίζει όταν το αρχείο δεν ταιριάζει με τον κώδικα:
//
//     npm run mcp:edge
//
// Με `--check` δεν γράφει: λέει μόνο αν το αρχείο είναι ενημερωμένο.
// ═══════════════════════════════════════════════════════════════════════════
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const ENGINE = 'supabase/functions/mcp/engine.mjs'

// ── ΟΣΑ ΔΕΝ ΑΝΕΒΑΙΝΟΥΝ (CodeQL στο #836) ─────────────────────────────────
// Δύο αντικαταστάσεις, η καθεμία με τον λόγο της στο αρχείο που μπαίνει:
//   · lib/mcp/edgeShims.ts αντί για τα `_shims` του SDK: φεύγει ο επικυρωτής
//     @cfworker/json-schema με την έκφραση `url` (ReDoS), που δεν καλείται·
//   · lib/mcp/zodDocStub.ts αντί για το `Doc` του zod: φεύγει η κατασκευή
//     κώδικα με `new Function`, που με `jitless` δεν καλείται.
// Το lib/mcp/edge.test.ts ελέγχει ότι δεν ξαναμπαίνουν.
const replace = {
  name: 'mcp-edge-replace',
  setup(b) {
    b.onResolve({ filter: /^@modelcontextprotocol\/server\/_shims$/ }, () => ({ path: `${ROOT}lib/mcp/edgeShims.ts` }))
    b.onResolve({ filter: /^\.\/doc\.js$/ }, a => (/[\\/]zod[\\/]v4[\\/]core$/.test(a.resolveDir)
      ? { path: `${ROOT}lib/mcp/zodDocStub.ts` } : undefined))
  },
}

const BANNER = `// ΠΑΡΑΓΟΜΕΝΟ ΑΡΧΕΙΟ, ΜΗΝ ΤΟ ΑΛΛΑΖΕΙΣ. Πηγή: lib/mcp/http.ts.
// Ξαναγράφεται με: npm run mcp:edge (scripts/build-mcp-edge.mjs).`

/** Το δεμένο αρχείο, ως κείμενο. Ντετερμινιστικό: ίδια πηγή, ίδια έξοδος. */
export async function bundleEngine() {
  const out = await build({
    absWorkingDir: ROOT,
    entryPoints: ['lib/mcp/http.ts'],
    bundle: true,
    write: false,
    format: 'esm',
    // Ουδέτερη πλατφόρμα με τον όρο `workerd`: το SDK διαλέγει τον επικυρωτή
    // χωρίς ajv και χωρίς `node:process`. Ιδιο αρχείο τρέχει σε Deno και Node.
    platform: 'neutral',
    conditions: ['workerd', 'worker', 'import'],
    mainFields: ['module', 'main'],
    target: 'es2022',
    tsconfig: 'tsconfig.json',
    // Η διεύθυνση του site: στο Deno δεν υπάρχει `process`. Χωρίς τιμή, το
    // lib/core/site.ts πέφτει στην κανονική διεύθυνση της παραγωγής.
    define: { 'process.env.NEXT_PUBLIC_SITE_URL': 'undefined' },
    banner: { js: BANNER },
    legalComments: 'eof',
    charset: 'utf8',
    logLevel: 'silent',
    plugins: [replace],
  })
  // ΟΙ ΔΙΑΔΡΟΜΕΣ ΔΕΝ ΕΞΑΡΤΩΝΤΑΙ ΑΠΟ ΤΟΝ ΔΙΣΚΟ (29/12/2026, #911). Σε αντίγραφο εργασίας
  // με το node_modules ως σύνδεσμο, το esbuild γράφει «../άλλος-φάκελος/node_modules/…»:
  // το αρχείο περνούσε τοπικά και κοκκίνιζε στο CI.
  return out.outputFiles[0].text.replace(/(?:\.\.\/)+(?:[^\s"'()/]+\/)*?node_modules\//g, 'node_modules/')
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
  const text = await bundleEngine()
  const path = `${ROOT}${ENGINE}`
  let now = ''
  try { now = readFileSync(path, 'utf8') } catch { /* πρώτη φορά */ }
  if (process.argv.includes('--check')) {
    if (now !== text) { console.error(`✗ Το ${ENGINE} δεν ταιριάζει με τον κώδικα. Τρέξε: npm run mcp:edge`); process.exit(1) }
    console.log(`✓ ${ENGINE} ενημερωμένο`)
  } else {
    writeFileSync(path, text)
    console.log(`✓ ${ENGINE}: ${(text.length / 1024).toFixed(0)} KB`)
  }
}
