#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΝΕΝΑ ΝΕΟ `<style jsx>`
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ, ΟΠΩΣ ΤΟ ΕΙΔΕ Ο ΙΔΙΟΚΤΗΤΗΣ (24/12/2026). Στην αρχική του
// ιδιοκτήτη, το «Επόμενο βήμα» έγραφε στην παραγωγή
// «ΕΝΦΙΑ, 10η δόσηΣε 7 ημέρες·χωρίς ποσό✓Πληρώθηκε»: τίτλος, προθεσμία, τελεία
// και κουμπί κολλητά, χωρίς ένα κενό. Το TodayPanel.tsx είχε φύλλο
// `<style jsx>` και έχτιζε τις γραμμές σε βοηθητική συνάρτηση (`row`). Το
// styled-jsx δίνει την κλάση εμβέλειας ΜΟΝΟ στα στοιχεία που γράφονται μέσα
// στο ίδιο το `return` του component· όσα έρχονται από μεταβλητή ή συνάρτηση
// μένουν γυμνά και κανένας κανόνας δεν τα πιάνει. Το ForecastCard.tsx είχε
// πάθει το ίδιο νωρίτερα (σχόλιο «Η ΚΕΦΑΛΙΔΑ ΖΕΙ ΜΕΣΑ ΣΤΟ return»).
//
// ΚΑΙ ΚΑΝΕΝΑΣ ΣΑΡΩΤΗΣ ΔΕΝ ΤΟ ΒΛΕΠΕΙ. Ο πάγκος (scripts/perf-bench) χτίζεται με
// esbuild, χωρίς τον μεταγλωττιστή του Next: εκεί το `<style jsx>` είναι απλό
// καθολικό φύλλο και όλα δείχνουν σωστά. Η διαφορά υπάρχει μόνο στην
// παραγωγή.
//
// Ο ΚΑΝΟΝΑΣ. Το φύλλο ενός component είναι καθολικό `<style>` με πρόθεμα
// κλάσης (όπως `pa-` της Νόας, `today-` του «Σήμερα») ή κανόνας στο
// app/globals.css. Τα δύο αρχεία που το έχουν ακόμη αποδίδουν όλα τα στοιχεία
// τους μέσα στο `return` και μένουν στη λίστα· η λίστα μόνο μικραίνει.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import { projectFiles } from './lib/git-files.mjs'

const ALLOWED = new Set([
  'app/dashboard/components/AgendaPanel.tsx',
  'app/dashboard/components/ForecastCard.tsx',
])

const found = []
for (const f of projectFiles()) {
  if (!/^(app|components)\/.*\.tsx$/.test(f) || /\.test\./.test(f)) continue
  const src = readFileSync(f, 'utf8')
  const lines = src.split('\n')
  lines.forEach((l, i) => { if (/(?<!`)<style\s+jsx\b/.test(l) && !ALLOWED.has(f)) found.push(`  ${f}:${i + 1}  ${l.trim().slice(0, 60)}`) })
}
const gone = [...ALLOWED].filter(f => { try { return !/(?<!`)<style\s+jsx\b/.test(readFileSync(f, 'utf8')) } catch { return true } })

if (found.length || gone.length) {
  if (found.length) {
    console.error(`✗ ${found.length} νέο \`<style jsx>\`:\n\n${found.join('\n')}\n`)
    console.error('  Το styled-jsx δεν δίνει κλάση σε στοιχεία που χτίζονται έξω από το `return`·')
    console.error('  στην παραγωγή μένουν χωρίς στυλ και ο πάγκος δεν το δείχνει. Γράψε καθολικό')
    console.error('  `<style>` με πρόθεμα κλάσης, ή κανόνα στο app/globals.css.')
  }
  if (gone.length) console.error(`✗ Δεν έχει πια \`<style jsx>\`: ${gone.join(', ')}. Βγάλ' το από τη λίστα ALLOWED.`)
  process.exit(1)
}
console.log(`✓ styled-jsx: κανένα νέο \`<style jsx>\` (${ALLOWED.size} παλιά στη λίστα)`)
