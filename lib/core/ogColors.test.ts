// npx tsx lib/core/ogColors.test.ts
//
// ΤΑ ΧΡΩΜΑΤΑ ΤΗΣ ΚΑΡΤΑΣ ΚΟΙΝΟΠΟΙΗΣΗΣ ΧΩΡΙΣ ΤΟ app/globals.css ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ.
// Το app/og/frame.tsx διάβαζε με readFileSync ολόκληρο το app/globals.css
// (811 KB) για επτά χρώματα, οπότε το αρχείο ανέβαινε με τη συνάρτηση
// /og/[slug] σε κάθε ανάπτυξη (npm run perf:server). Τα χρώματα είναι πλέον
// κυριολεκτικά στο lib/core/ogColors.ts (όπως το lib/core/themeColor.ts) και
// αυτός ο έλεγχος κρατά τα δύο ίδια με την πηγή.
import { readFileSync } from 'node:fs'
import * as og from './ogColors'

let pass = 0, fail = 0
function ok(name: string, cond: boolean, detail = '') {
  if (cond) pass++; else { fail++; console.error('✗ ' + name + (detail ? `  (${detail})` : '')) }
}

const css = readFileSync('app/globals.css', 'utf8')
// Ο ίδιος κανόνας με τον παλιό αναγνώστη του frame.tsx: η πρώτη δήλωση.
const token = (name: string) => css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1]
const OG = (og as unknown as { OG_COLORS?: Record<string, string> }).OG_COLORS
const WANT: Record<string, string> = {
  bg: '--mkt-bg-base', mid: '--mkt-space-mid', elevated: '--mkt-bg-elevated',
  text: '--mkt-text-primary', muted: '--mkt-text-secondary', faint: '--mkt-text-tertiary', accent: '--mkt-accent',
}
ok('υπάρχουν τα χρώματα της κάρτας', !!OG)
for (const [k, name] of Object.entries(WANT)) {
  const src = token(name)
  ok(`${k}: το ${name} υπάρχει στο app/globals.css`, !!src)
  ok(`${k}: ίδιο με το ${name} (${src})`, OG?.[k] === src, OG?.[k])
}
// Το φωτεινό χαρτί της αρχικής (OG_LIGHT): τα tokens του φωτεινού θέματος. Το
// όνομα ταιριάζει ολόκληρο, ώστε το «--accent» να μη βρει το «--mkt-accent».
const light = (name: string) => css.match(new RegExp(`(?<![\\w-])${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1]
const LIGHT = (og as unknown as { OG_LIGHT?: Record<string, string> }).OG_LIGHT
const WANT_LIGHT: Record<string, string> = {
  paper: '--bg-base', surface: '--bg-surface', ink: '--text-primary', muted: '--text-secondary',
  faint: '--text-tertiary', border: '--border-default', accent: '--accent', onAccent: '--on-tone',
}
ok('υπάρχει το φωτεινό χαρτί της αρχικής', !!LIGHT)
for (const [k, name] of Object.entries(WANT_LIGHT)) {
  const src = light(name)
  ok(`${k}: το ${name} υπάρχει στο app/globals.css`, !!src)
  ok(`${k}: ίδιο με το ${name} (${src})`, LIGHT?.[k] === src, LIGHT?.[k])
}
const FRAME = readFileSync('app/og/frame.tsx', 'utf8')
ok('η κάρτα δεν διαβάζει το app/globals.css', !/globals\.css/.test(FRAME.split('\n').filter(l => !l.trim().startsWith('//')).join('\n')))

console.log(fail === 0 ? `✓ ogColors: ${pass} έλεγχοι πέρασαν` : `✗ ogColors: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
