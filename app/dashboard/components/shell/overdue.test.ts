// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΟΥΚΚΙΔΑ ΤΟΥ ΕΠΙΛΟΓΕΑ ΛΕΕΙ ΜΟΝΟ ΟΣΑ ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΛΕΕΙ «ΛΗΞΙΠΡΟΘΕΣΜΟ»
// ─────────────────────────────────────────────────────────────────────────
// Η πρώτη εκδοχή άναβε για κάθε ανοιχτό γεγονός με περασμένη ημερομηνία: η
// λήξη του ΠΕΑ, μια δόση φόρου εισοδήματος που απλώς πέρασε και ένα γεγονός
// «σε εξέλιξη» έβαφαν το ακίνητο κόκκινο. Ο κανόνας είναι του
// lib/calendar/pastState.ts, ο ίδιος με την κάρτα του Ημερολογίου.
// ═══════════════════════════════════════════════════════════════════════════
import { overdueIdsOf } from './overdue'
import { PEA_SOURCE_PREFIX } from '../../../../lib/calendar/onceOnDay'
import { INCOME_INSTALMENT_SOURCE_PREFIX } from '../../../../lib/calendar/recurrence'

let passed = 0, failed = 0
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.log('  ✗ ' + name) } }

const today = '2026-12-10'
const row = (property_id: string, status: string, event_date: string, source: string | null = null) => ({ property_id, status, event_date, source })

const lit = overdueIdsOf([
  row('pea', 'pending', '2026-11-01', `${PEA_SOURCE_PREFIX}0`),
  row('pea2', 'pending', '2026-11-01', `${PEA_SOURCE_PREFIX}30`),
  row('income', 'pending', '2026-11-30', `${INCOME_INSTALMENT_SOURCE_PREFIX}2026:5`),
  row('progress', 'in_progress', '2026-11-01'),
  row('paid', 'paid', '2026-11-01'),
  row('future', 'pending', '2026-12-20'),
  row('late', 'pending', '2026-12-01', 'enfia:2026:9'),
], today)

ok('η λήξη του ΠΕΑ δεν ανάβει την κουκκίδα', !lit.has('pea') && !lit.has('pea2'))
ok('η δόση φόρου εισοδήματος που πέρασε δεν ανάβει την κουκκίδα', !lit.has('income'))
ok('το γεγονός σε εξέλιξη δεν ανάβει την κουκκίδα', !lit.has('progress'))
ok('το πληρωμένο και το μελλοντικό δεν ανάβουν', !lit.has('paid') && !lit.has('future'))
ok('η ληξιπρόθεσμη δόση ανάβει την κουκκίδα', lit.has('late'))
ok('μόνο ένα ακίνητο αναμμένο', lit.size === 1)

console.log(`shell/overdue: ${passed} ✓ · ${failed} ✗`)
if (failed) process.exit(1)
