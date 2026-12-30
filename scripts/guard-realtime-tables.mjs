#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΙΝΑΚΑΣ ΠΟΥ ΑΚΟΥΕΙ Η ΟΘΟΝΗ ΥΠΑΡΧΕΙ ΣΤΗ ΔΗΜΟΣΙΕΥΣΗ ΤΗΣ ΒΑΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ, ΜΕΤΡΗΜΕΝΟ (30/12/2026). Η Επισκόπηση άκουγε έντεκα πίνακες και οι
// πέντε έλειπαν από το `supabase_realtime`. Ένας αρκεί: η συνδρομή απορρίπτεται
// ολόκληρη χωρίς σφάλμα στην οθόνη. Τα ποσά έμεναν παλιά ώσπου να ανανεωθεί η σελίδα.
//
// ΤΙ ΕΛΕΓΧΕΤΑΙ, ΑΚΡΙΒΩΣ. Κάθε `table: '…'` σε γραμμή με `postgres_changes`, στον
// κώδικα της εφαρμογής, υπάρχει σε μετάπτωση που γράφει για το `supabase_realtime`
// (ADD TABLE ή πίνακας ονομάτων στο ίδιο αρχείο).
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'

const published = new Set()
for (const f of projectFiles("'supabase/migrations/*.sql'")) {
  const sql = readFileSync(f, 'utf8').replace(/--.*$/gm, '')
  if (!sql.includes('supabase_realtime')) continue
  for (const m of sql.matchAll(/add table (?:only )?"?public"?\."?([a-z_]+)"?/gi)) published.add(m[1])
  if (/add table public\.%I/.test(sql)) for (const a of sql.matchAll(/array\[([^\]]*)\]/g)) for (const m of a[1].matchAll(/'([a-z_]+)'/g)) published.add(m[1])
}
const provlimata = []
let n = 0
for (const f of projectFiles("'app/**/*.ts' 'app/**/*.tsx' 'components/**/*.tsx' 'lib/**/*.ts' 'lib/**/*.tsx'")) {
  if (f.includes('.test.')) continue
  readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
    if (!l.includes('postgres_changes')) return
    const t = /table: ?['"]([a-z_]+)['"]/.exec(l)?.[1]
    if (!t) return
    n++
    if (!published.has(t)) provlimata.push(`${f}:${i + 1}  «${t}»`)
  })
}
if (provlimata.length || n === 0) {
  console.error(`\n✗ ${provlimata.length} συνδρομές σε πίνακα που η βάση δεν δημοσιεύει:\n`)
  for (const p of provlimata.slice(0, 30)) console.error('  ' + p)
  console.error('\n  ΤΙ ΝΑ ΚΑΝΕΙΣ: νέα μετάπτωση με «alter publication supabase_realtime add table»,\n  όπως στην 20261230239500. Χωρίς αυτήν απορρίπτεται ολόκληρο το κανάλι.\n')
  process.exit(1)
}
console.log(`✓ ${n} ζωντανές συνδρομές, όλες σε πίνακα που δημοσιεύεται`)
