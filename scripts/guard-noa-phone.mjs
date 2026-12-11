#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΣΤΟ ΤΗΛΕΦΩΝΟ Η ΝΟΑ ΔΕΝ ΑΙΩΡΕΙΤΑΙ
// ───────────────────────────────────────────────────────────────────────────
// ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ (11/12/2026): «τίποτα πάνω σε τίποτα, ούτε στην κύλιση».
// Το πλωτό κουμπί της Νόας σκέπαζε περιεχόμενο στο τηλέφωνο και η λωρίδα 64
// που δοκιμάστηκε από κάτω του άφηνε άδεια ζώνη πάνω από την πλοήγηση. Η Νόα
// μπήκε πρώτη στο «Μενού» της κάτω μπάρας και μένει στο ⌘K· στην ταμπλέτα και
// στον υπολογιστή το κουμπί μένει όπως ήταν.
//
// Το `scripts/e2e-noa-cover.mjs` το μετρά στον φυλλομετρητή. Το βήμα των
// φυλάκων στο CI δεν έχει φυλλομετρητή, οπότε εδώ ελέγχονται οι πηγές:
//   1. Το PropertyAssistant αποδίδει το `.pa-fab-wrap` μόνο με `!phoneNav`.
//   2. Το `usePhoneNav` ρωτά `(max-width: 768px)`, όσο και το `PHONE_MAX` του
//      e2e: αλλιώς μια ζώνη πλατών θα έμενε χωρίς κουμπί και χωρίς έλεγχο.
//   3. Κανένας κανόνας λωρίδας στο globals.css για την `.app-main` με κάτω
//      πλοήγηση και κουμπί Νόας.
//   4. Το e2e κόβει σε άδεια ζώνη πάνω από 1px και ψάχνει `.pa-fab-wrap`.
//   5. Η Νόα φτάνεται στο τηλέφωνο: το «Μενού» έχει το κουμπί της.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'

const PA = 'app/dashboard/components/PropertyAssistant.tsx'
const HOOK = 'components/usePhoneNav.ts'
const CSS = 'app/globals.css'
const E2E = 'scripts/e2e-noa-cover.mjs'
const PAGE = 'app/dashboard/page.tsx'
const read = (f) => readFileSync(f, 'utf8')
const lineOf = (src, i) => src.slice(0, i).split('\n').length
const provlimata = []
const fail = (arxeio, grammi, ti) => provlimata.push({ arxeio, grammi, ti })

// ── 1. Το κουμπί μόνο εκτός τηλεφώνου ──────────────────────────────────────
const pa = read(PA)
if (!/const phoneNav = usePhoneNav\(\);/.test(pa)) fail(PA, 1, 'λείπει το `const phoneNav = usePhoneNav();`')
for (const m of pa.matchAll(/className="pa-fab-wrap"/g)) {
  const before = pa.slice(Math.max(0, m.index - 400), m.index)
  const cond = before.slice(before.lastIndexOf('{')).replace(/\s+/g, ' ')
  if (!/!phoneNav\b/.test(cond)) fail(PA, lineOf(pa, m.index), 'το `.pa-fab-wrap` αποδίδεται χωρίς `!phoneNav`: πλωτό κουμπί στο τηλέφωνο')
}

// ── 2. Ίδιο όριο στο hook και στο e2e ──────────────────────────────────────
const hook = read(HOOK)
const e2e = read(E2E)
const q = hook.match(/const QUERY = '\(max-width: (\d+)px\)'/)
const phoneMax = e2e.match(/const PHONE_MAX = (\d+)/)
if (!q) fail(HOOK, 1, "λείπει το `const QUERY = '(max-width: Npx)'`")
if (!phoneMax) fail(E2E, 1, 'λείπει το `const PHONE_MAX = N`')
if (q && phoneMax && q[1] !== phoneMax[1]) fail(HOOK, lineOf(hook, q.index), `το τηλέφωνο είναι ως τα ${q[1]}px στο hook και ως τα ${phoneMax[1]}px στο e2e`)
if (q && q[1] !== '768') fail(HOOK, lineOf(hook, q.index), `η κάτω πλοήγηση φαίνεται ως τα 768px· το hook λέει ${q[1]}`)

// ── 3. Καμία λωρίδα ────────────────────────────────────────────────────────
const css = read(CSS)
for (const m of css.matchAll(/:root:has\(\.bottom-nav\):has\(\.pa-fab-wrap\)\s+\.app-main\s*\{[^}]*\}/g)) {
  fail(CSS, lineOf(css, m.index), 'κανόνας λωρίδας για την `.app-main` με κάτω πλοήγηση και κουμπί Νόας')
}

// ── 4. Το e2e κρατά τον αυστηρό κανόνα ─────────────────────────────────────
if (!/document\.querySelector\('\.pa-fab-wrap'\)/.test(e2e) || !/r\.fab\)/.test(e2e)) fail(E2E, 1, 'το e2e δεν ελέγχει ότι λείπει το `.pa-fab-wrap` στο τηλέφωνο')
const gap = e2e.match(/r\.gap > (\d+)\)/)
if (!gap) fail(E2E, 1, 'λείπει ο κανόνας `r.gap > 1` του τηλεφώνου')
else if (gap[1] !== '1') fail(E2E, lineOf(e2e, gap.index), `το e2e δέχεται άδεια ζώνη ${gap[1]}px αντί για 1px`)

// ── 5. Η Νόα φτάνεται από το «Μενού» ───────────────────────────────────────
const page = read(PAGE)
const noa = page.match(/className="sheet-noa"[^>]*onClick=\{[^}]*askAssistant\(\)/)
if (!noa) fail(PAGE, 1, 'το «Μενού» δεν έχει κουμπί Νόας με `askAssistant()`: στο τηλέφωνο η Νόα δεν φτάνεται')

if (provlimata.length) {
  console.error(`\n✗ ${provlimata.length} προβλήματα με τη Νόα στο τηλέφωνο:\n`)
  for (const p of provlimata) console.error(`  ${p.arxeio}:${p.grammi}  ${p.ti}`)
  console.error('\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: στο τηλέφωνο η Νόα ανοίγει από το «Μενού» και το ⌘K, χωρίς')
  console.error('  πλωτό κουμπί και χωρίς λωρίδα· η στήλη φτάνει ώς την κάτω πλοήγηση.\n')
  process.exit(1)
}
console.log('✓ στο τηλέφωνο (ως τα 768px) η Νόα ζει στο «Μενού», χωρίς πλωτό κουμπί και χωρίς λωρίδα')
