// Το ακίνητο που ανοίγει μετά την ανανέωση (lib/property/lastSelected.ts).
import { LAST_PROPERTY_PREFIX, lastProperty, pickProperty, rememberProperty } from './lastSelected'
import { PERSONAL_KEY_PREFIXES } from '../localPrivacy'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
ok('χωρίς τίποτα: το πρώτο', pickProperty(list, null, null)?.id === 'a')
ok('το τελευταίο που είχε ανοιχτό', pickProperty(list, null, 'c')?.id === 'c')
ok('η διεύθυνση νικά', pickProperty(list, 'b', 'c')?.id === 'b')
ok('άγνωστο στη διεύθυνση: το τελευταίο', pickProperty(list, 'x', 'c')?.id === 'c')
ok('σβησμένο ακίνητο: το πρώτο', pickProperty(list, null, 'x')?.id === 'a')
ok('άδεια λίστα: κανένα', pickProperty([], 'a', 'a') === null)

const map = new Map<string, string>()
const store = () => ({ getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v) } })
rememberProperty('u1', 'b', store)
ok('θυμάται ανά χρήστη', lastProperty('u1', store) === 'b' && lastProperty('u2', store) === null)

const closed = () => { throw new Error('SecurityError') }
rememberProperty('u1', 'b', closed)
ok('κλειστή αποθήκευση: δεν πετά', lastProperty('u1', closed) === null)
ok('σβήνεται στην αποσύνδεση', (PERSONAL_KEY_PREFIXES as readonly string[]).includes(LAST_PROPERTY_PREFIX))

console.log(`property/lastSelected.test.ts: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
