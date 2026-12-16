// npx tsx app/dashboard/components/assistant/noaMarkdown.test.ts
//
// Η απάντηση της Νόας διαβάζεται σαν σελίδα: παράγραφοι, λίστες, έντονα και
// μικροί πίνακες. Το μοντέλο γράφει markdown· εδώ γίνεται δομή χωρίς HTML, ώστε
// τίποτα από το κείμενο να μην μπει ποτέ ως σήμανση στη σελίδα.
import { parseAnswer, inlineParts, plainAnswer } from './noaMarkdown'

let pass = 0, fail = 0
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (d ? `  (${d})` : '')) } }
const j = (v: unknown) => JSON.stringify(v)

ok('απλό κείμενο: μία παράγραφος', j(parseAnswer('Γεια σου.')) === j([{ t: 'p', text: 'Γεια σου.' }]))
ok('κενή γραμμή: δύο παράγραφοι', parseAnswer('Α.\n\nΒ.').length === 2)
ok('λίστα με παύλες', j(parseAnswer('- ένα\n- δύο')) === j([{ t: 'ul', items: ['ένα', 'δύο'] }]))
ok('λίστα με κουκκίδες', j(parseAnswer('• ένα\n• δύο')) === j([{ t: 'ul', items: ['ένα', 'δύο'] }]))
ok('αριθμημένη λίστα', j(parseAnswer('1. ένα\n2) δύο')) === j([{ t: 'ol', items: ['ένα', 'δύο'] }]))
ok('παράγραφος και λίστα χωρίς κενή γραμμή', j(parseAnswer('Τρία πράγματα:\n- α\n- β').map(b => b.t)) === j(['p', 'ul']))
ok('επικεφαλίδα', j(parseAnswer('### Τι πληρώνεις')) === j([{ t: 'h', text: 'Τι πληρώνεις' }]))
const tb = parseAnswer('| Δόση | Ποσό |\n|---|---:|\n| 1η | **100€** |\n| 2η | 100€ |')
ok('πίνακας: κεφαλίδα και γραμμές', j(tb) === j([{ t: 'table', head: ['Δόση', 'Ποσό'], rows: [['1η', '**100€**'], ['2η', '100€']] }]), j(tb))
ok('γραμμή με «|» χωρίς διαχωριστικό: παράγραφος', parseAnswer('α | β')[0].t === 'p')
ok('κενό κείμενο: τίποτα', parseAnswer('  \n ').length === 0)

ok('έντονα', j(inlineParts('Ο ΕΝΦΙΑ είναι **312€** φέτος.')) === j(['Ο ΕΝΦΙΑ είναι ', { b: '312€' }, ' φέτος.']))
ok('χωρίς έντονα: ένα κομμάτι', j(inlineParts('απλό')) === j(['απλό']))
ok('μοναχικά αστεράκια μένουν κείμενο', j(inlineParts('2 * 3')) === j(['2 * 3']))

// Για την αντιγραφή: καθαρό κείμενο, χωρίς σύμβολα markdown.
ok('αντιγραφή: χωρίς αστεράκια και διέσεις', plainAnswer('### Τίτλος\nΤο **ποσό**.\n- α') === 'Τίτλος\nΤο ποσό.\n• α')

console.log(fail === 0 ? `✓ noaMarkdown: ${pass} έλεγχοι πέρασαν` : `✗ noaMarkdown: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
