// npx tsx lib/archive/tree.test.ts
// ΜΙΑ ΕΠΙΛΟΓΗ ΔΕΝ ΕΙΝΑΙ ΕΠΙΛΟΓΗ. Ο φάκελος «Μίσθωση» με ένα μόνο είδος
// («Μισθωτήριο») και ένα έτος ζητούσε τρία πατήματα ως το χαρτί. Τα επίπεδα με
// ΕΝΑ παιδί ανοίγουν μόνα τους και το «πίσω» τα προσπερνά.
import { folderTree, descendSingles, ascendSingles } from './tree'

let passed = 0, failed = 0
const eq = (n: string, got: unknown, want: unknown) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) passed++; else { failed++; console.log(`  ✗ ${n}: ${g} αντί ${w}`) } }

const f = (id: string, kind: string, d: string) => ({ id, kind, provider: null, nameDate: d, value: 1 })
const tree = folderTree([
  f('l1', 'Μισθωτήριο', '2026-01-01'),
  f('r1', 'Ρεύμα', '2026-02-01'), f('r2', 'Ρεύμα', '2025-02-01'), f('w1', 'Νερό', '2026-03-01'),
])
const keyOf = (label: string) => tree.find(n => n.label === label)!.key
const lease = keyOf('Μίσθωση'), bills = keyOf('Λογαριασμοί')
const leaseKind = tree.find(n => n.key === lease)!.children[0]
eq('Μίσθωση: ένα είδος, ένα έτος → ως τα αρχεία', descendSingles(tree, [lease]), [lease, leaseKind.key, leaseKind.children[0].key])
eq('Λογαριασμοί: δύο είδη → μένει στον φάκελο', descendSingles(tree, [bills]), [bills])
const water = tree.find(n => n.key === bills)!.children.find(n => n.label === 'Νερό')!
eq('Νερό: ένα έτος → στο έτος', descendSingles(tree, [bills, water.key]), [bills, water.key, water.children[0].key])
eq('ρίζα με δύο φακέλους: μένει στη ρίζα', descendSingles(tree, []), [])
eq('ρίζα με έναν φάκελο: ανοίγει', descendSingles(folderTree([f('l1', 'Μισθωτήριο', '2026-01-01')]), []).length, 3)
eq('πίσω από τα αρχεία της Μίσθωσης: στη ρίζα, όχι σε λίστα ενός', ascendSingles(tree, [lease, leaseKind.key, leaseKind.children[0].key]), [])
eq('πίσω από το έτος του Νερού: στον φάκελο', ascendSingles(tree, [bills, water.key, water.children[0].key]), [bills])
const power = tree.find(n => n.key === bills)!.children.find(n => n.label === 'Ρεύμα')!
eq('πίσω από έτος με αδέλφια: ένα επίπεδο', ascendSingles(tree, [bills, power.key, power.children[0].key]), [bills, power.key])

console.log(`archive/tree: ${passed} ✓ · ${failed} ✗`)
if (failed) process.exit(1)
