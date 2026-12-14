// npx tsx lib/assistant/orbState.test.ts
import { noaStateOf } from './orbState'

let pass = 0, fail = 0
const eq = (name: string, got: unknown, want: unknown) => {
  if (got === want) pass++
  else { fail++; console.error(`✗ ${name}: ${String(got)} αντί για ${String(want)}`) }
}
const st0 = { listening: false, busy: false, speaking: false, answering: false }
eq('τίποτα → αναμονή', noaStateOf(st0), 'idle')
eq('φωνή → ακούει, ακόμη κι αν τρέχει ερώτηση', noaStateOf({ ...st0, listening: true, busy: true }), 'listening')
eq('ερώτηση σε εξέλιξη → σκέφτεται', noaStateOf({ ...st0, busy: true }), 'thinking')
eq('ερώτηση σε εξέλιξη υπερισχύει της παλιάς απάντησης', noaStateOf({ ...st0, busy: true, answering: true }), 'thinking')
eq('απάντηση που ήρθε → απαντά', noaStateOf({ ...st0, answering: true }), 'responding')
eq('εκφώνηση → απαντά', noaStateOf({ ...st0, speaking: true }), 'responding')
console.log(`σφαίρα της Νόας: ${pass} πέρασαν, ${fail} απέτυχαν`)
if (fail) process.exit(1)
