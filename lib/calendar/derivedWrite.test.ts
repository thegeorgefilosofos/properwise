// npx tsx lib/calendar/derivedWrite.test.ts
//
// ΤΟ ΠΑΡΑΓΩΓΟ ΓΕΓΟΝΟΣ ΓΡΑΦΕΤΑΙ ΜΕ ΤΟ ΑΠΟΤΥΠΩΜΑ ΤΟΥ ΣΥΓΧΡΟΝΙΣΜΟΥ (αξιολόγηση #747).
// Χωρίς αυτό, ο συγχρονισμός των φορολογικών έβλεπε γραμμή «του παλιού
// συγχρονισμού» και ξανάγραφε το περιεχόμενό της: ο τίτλος που άλλαξε ο χρήστης
// στο Ημερολόγιο γύριζε πίσω το επόμενο πρωί.
import { derivedRow } from './derivedWrite'
import { planTaxSync, type TaxRow } from './taxSync'
import { derivedDeadlines } from '@/lib/home/agenda'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const T = '2026-11-24'
const d = derivedDeadlines({ today: T, profile: 'long_term' }).find(x => x.source === 'tax:enfia-instalment-2026-9')!
function asRow(r: ReturnType<typeof derivedRow>): TaxRow {
  const row: unknown = { ...r, id: 'r1', property_id: 'p1' }
  return row as TaxRow
}

{
  const edited = derivedRow(d, { title: 'ΕΝΦΙΑ, 9η δόση (πάγια εντολή)' })
  const plan = planTaxSync(T, 'long_term', [asRow(edited)])
  ok('αλλαγμένος τίτλος: ο συγχρονισμός δεν τον γυρίζει πίσω', !plan.update.some(u => u.id === 'r1' && 'title' in u.patch))
  ok('αλλαγμένος τίτλος: δεν διπλογράφεται', !plan.insert.some(x => x.source === d.source))
}
{
  const paid = derivedRow(d, { status: 'paid' })
  const plan = planTaxSync(T, 'long_term', [asRow(paid)])
  ok('πληρωμένη δόση: ο συγχρονισμός δεν την ξανανοίγει', !plan.update.some(u => u.id === 'r1' && 'status' in u.patch))
}
{
  const plain = derivedRow(d, {})
  ok('το κλειδί της πηγής μένει', plain.source === d.source)
  ok('μη φορολογικό γεγονός: χωρίς αποτύπωμα', derivedRow({ ...d, source: 'bill:b1', tag: 'bill' }, {}).auto_hash == null)
}

console.log(fail === 0 ? `✓ derivedWrite: ${pass} έλεγχοι πέρασαν` : `✗ derivedWrite: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
