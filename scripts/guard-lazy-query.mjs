#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΕΡΩΤΗΜΑ ΣΤΗ ΒΑΣΗ ΧΩΡΙΣ await Ή .then ΔΕΝ ΦΕΥΓΕΙ ΠΟΤΕ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (30/12/2026). Η σελίδα του πελάτη έγραφε
//
//   void supabase.rpc('firm_open_client', { p_owner: ownerId })
//
// και το «ποιος άνοιξε τον φάκελο» δεν γράφτηκε ούτε μία φορά: μηδέν γραμμές σε
// δώδεκα εικονικά γραφεία. Το supabase-js χτίζει το αίτημα και το στέλνει μόνο όταν
// κάποιος καλέσει το `.then` (το `await` το καλεί). Το σκέτο `void` το πετά, χωρίς
// σφάλμα και χωρίς γραμμή στο δίκτυο.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ. Κάθε αρχείο TypeScript σε app, components, lib και
// supabase/functions, στο συντακτικό δέντρο και όχι σε κείμενο (οι αλυσίδες
// απλώνονται σε πολλές γραμμές): κλήση `.rpc(…)` ή `.from(…).select/insert/
// update/upsert/delete(…)` που στέκεται μόνη της, ως πρόταση ή πίσω από `void`.
// Αν κάπου στην αλυσίδα υπάρχει `.then`, `.catch` ή `.finally`, το αίτημα φεύγει.
// Τα τεστ εξαιρούνται: μιμούνται τη βάση.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { projectFiles } from './lib/git-files.mjs'

const files = projectFiles("'app/**/*.ts' 'app/**/*.tsx' 'components/**/*.ts' 'components/**/*.tsx' 'lib/**/*.ts' 'lib/**/*.tsx' 'supabase/functions/**/*.ts'")
  .filter(f => !/\.test\.tsx?$/.test(f))
const VERBS = new Set(['select', 'insert', 'update', 'upsert', 'delete'])
const SENDS = new Set(['then', 'catch', 'finally'])

/** Τα ονόματα των κλήσεων της αλυσίδας, από την τελευταία προς την πρώτη. */
function chain(node) {
  const names = []
  let n = node
  for (;;) {
    if (ts.isParenthesizedExpression(n) || ts.isNonNullExpression(n) || ts.isAsExpression(n)) { n = n.expression; continue }
    if (!ts.isCallExpression(n) || !ts.isPropertyAccessExpression(n.expression)) return names
    names.push(n.expression.name.text)
    n = n.expression.expression
  }
}
const lost = expr => {
  const c = chain(expr)
  if (c.some(x => SENDS.has(x))) return false
  return c.includes('rpc') || (c.includes('from') && c.some(x => VERBS.has(x)))
}

const provlimata = []
for (const f of files) {
  const text = readFileSync(f, 'utf8')
  if (!/\.(rpc|from)\s*\(/.test(text)) continue
  const src = ts.createSourceFile(f, text, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const visit = node => {
    const expr = ts.isVoidExpression(node) ? node.expression : ts.isExpressionStatement(node) ? node.expression : null
    if (expr && lost(expr)) {
      const at = src.getLineAndCharacterOfPosition(expr.getStart(src)).line + 1
      provlimata.push(`${f}:${at}  «${expr.getText(src).replace(/\s+/g, ' ').slice(0, 90)}»`)
    }
    ts.forEachChild(node, visit)
  }
  visit(src)
}

if (provlimata.length) {
  console.error(`\n✗ ${provlimata.length} ερωτήματα στη βάση που δεν φεύγουν ποτέ:\n`)
  for (const p of provlimata.slice(0, 30)) console.error(`  ${p}`)
  if (provlimata.length > 30) console.error(`  … και άλλα ${provlimata.length - 30}`)
  console.error('\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: `await`, ή `.then(…)` όταν η οθόνη δεν περιμένει την απάντηση.\n')
  process.exit(1)
}
console.log(`✓ κάθε ερώτημα στη βάση φεύγει (await ή .then), σε ${files.length} αρχεία`)
