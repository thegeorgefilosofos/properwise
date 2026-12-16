// npx tsx app/dashboard/components/assistant/noaReply.test.ts
//
// Τα πρόσθετα πεδία της απάντησης φτάνουν στο μήνυμα (και άρα στο NoaSources)·
// μια παλιά απάντηση χωρίς αυτά δίνει απλώς κείμενο, όπως πριν.
import { readReply, attachExtras, withProposalState } from './noaReply'
import type { Msg } from './model'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

ok('παλιό σχήμα: τίποτα πρόσθετο', readReply({ content: [{ type: 'text', text: 'γεια' }] }) === null)
ok('σκουπίδια: τίποτα', readReply('x') === null && readReply(null) === null)
const x = readReply({
  content: [{ type: 'text', text: 'ΕΝΦΙΑ' }],
  sources: [{ id: 'e9:p1', kind: 'record', label: 'Ε9 · Παγκράτι', fields: [{ label: 'Εμβαδόν', value: '85 τ.μ.' }, { bad: 1 }], open: { tab: 'accounting', label: 'Άνοιγμα' } }, { id: 1 }],
  calc: [{ label: 'ΕΝΦΙΑ 2026', value: '312,40€', total: true }, { label: 3 }],
  proposal: { token: 't', summary: 'Νέα υπενθύμιση', fields: [{ label: 'Ημερομηνία', value: '15/01/2027' }] },
})
ok('πηγές: μόνο οι έγκυρες', x?.sources?.length === 1 && x.sources[0].fields?.length === 1 && x.sources[0].open?.tab === 'accounting')
ok('υπολογισμός: μόνο οι έγκυρες γραμμές, με το σύνολο', x?.calc?.length === 1 && x.calc[0].total === true)
ok('πρόταση: ανοιχτή κάρτα', x?.proposal?.state === 'open' && x.proposal.token === 't')
const msgs: Msg[] = [{ role: 'user', text: 'q' }, { role: 'assistant', text: 'a' }]
const out = attachExtras(msgs, x!)
ok('κολλά στην τελευταία απάντηση', out[1].sources?.length === 1 && out[1].calc?.length === 1 && !!out[1].proposal && msgs[1].sources === undefined)
const busy = withProposalState(out, 1, 'busy')
ok('η κάρτα αλλάζει κατάσταση χωρίς να αγγίζει το παλιό', busy[1].proposal?.state === 'busy' && out[1].proposal?.state === 'open')

// Ο σύνδεσμος του νόμου περνά μόνο ως https· οτιδήποτε άλλο πετιέται.
const lw = readReply({ content: [], sources: [
  { id: 'law:a', kind: 'law', label: 'Α', href: 'https://www.aade.gr/polites/enfia' },
  { id: 'law:b', kind: 'law', label: 'Β', href: 'javascript:alert(1)' },
] })
ok('πηγή νόμου: ο https σύνδεσμος περνά', lw?.sources?.[0].href === 'https://www.aade.gr/polites/enfia')
ok('πηγή νόμου: ο ύποπτος σύνδεσμος πετιέται', lw?.sources?.[1].href === undefined && lw?.sources?.[1].label === 'Β')

console.log(fail === 0 ? `✓ noaReply: ${pass} έλεγχοι πέρασαν` : `✗ noaReply: ${fail} απέτυχαν από ${pass + fail}`)
if (fail > 0) process.exit(1)
