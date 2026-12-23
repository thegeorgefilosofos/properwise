// npx tsx lib/accountant/inviteFirm.test.ts
//
// ΠΟΙΟ ΓΡΑΦΕΙΟ ΠΡΟΣΚΑΛΕΙ. Η σελίδα /logistis/<κωδικός> γράφει το όνομα του
// γραφείου ΜΟΝΟ όταν ο κωδικός ανήκει σε ενεργό μέλος γραφείου που έχει
// αποδεχτεί τους όρους. Κωδικός ιδιοκτήτη, μέλος που αποχώρησε ή γραφείο χωρίς
// όρους: κανένα όνομα, κανένα «ο λογιστής σου». Η βάση που δεν απαντά δεν
// γίνεται 500: η σελίδα δείχνει την ουδέτερη πρόσκληση.
import { inviteFirmFrom, type InviteFirmDb } from './inviteFirm'
import { FIRM_TERMS_VERSION as V } from '@/lib/legal/firms'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

type Row = Record<string, unknown>
/** Μια ψεύτικη βάση με τα τρία ερωτήματα της σελίδας και ό,τι φίλτρο της ζητήθηκε. */
function fakeDb(tables: Record<string, Row[]>, opts: { fail?: string } = {}): InviteFirmDb & { asked: string[] } {
  const asked: string[] = []
  return {
    asked,
    from(table: string) {
      const filters: [string, unknown][] = []
      const q = {
        select(cols: string) { asked.push(`${table}:${cols}`); return q },
        eq(col: string, v: unknown) { filters.push([col, v]); return q },
        not(col: string, _op: string, v: unknown) { filters.push([`!${col}`, v]); return q },
        limit() { return q },
        async maybeSingle() {
          if (opts.fail === table) return { data: null, error: { message: 'down' } }
          const rows = (tables[table] ?? []).filter(r => filters.every(([c, v]) => (c.startsWith('!') ? r[c.slice(1)] != null : r[c] === v)))
          return { data: rows[0] ?? null, error: null }
        },
      }
      return q
    },
  }
}

const CODE = 'PO0ABCDEF'
const base = {
  referral_codes: [{ code: CODE, user_id: 'u1' }, { code: 'PO0OWNER1', user_id: 'owner' }],
  firm_members: [{ user_id: 'u1', firm_id: 'f1', status: 'active', terms_version: V }, { user_id: 'gone', firm_id: 'f1', status: 'removed', terms_version: V }, { user_id: 'old', firm_id: 'f1', status: 'active', terms_version: '2026-01' }],
  firms: [{ id: 'f1', name: '  Λογιστικό Γραφείο Παράδειγμα  ', terms_version: V }],
}

const run = async () => {
  ok('μέλος γραφείου με όρους: το όνομα, καθαρό', JSON.stringify(await inviteFirmFrom(fakeDb(base), CODE)) === JSON.stringify({ kind: 'firm', name: 'Λογιστικό Γραφείο Παράδειγμα' }))
  ok('κωδικός ιδιοκτήτη: κανένα γραφείο', (await inviteFirmFrom(fakeDb(base), 'PO0OWNER1')).kind === 'none')
  ok('άγνωστος κωδικός: κανένα γραφείο', (await inviteFirmFrom(fakeDb(base), 'PO0ZZZZZZ')).kind === 'none')
  ok('κωδικός χωρίς τη μορφή της γεννήτριας: ούτε ερώτημα στη βάση', await (async () => {
    const db = fakeDb(base); const r = await inviteFirmFrom(db, "PO' or 1=1"); return r.kind === 'none' && db.asked.length === 0
  })())
  ok('μέλος που αποχώρησε: κανένα γραφείο', (await inviteFirmFrom(fakeDb({ ...base, referral_codes: [{ code: CODE, user_id: 'gone' }] }), CODE)).kind === 'none')
  ok('γραφείο χωρίς αποδεκτούς όρους: κανένα όνομα', (await inviteFirmFrom(fakeDb({ ...base, firms: [{ id: 'f1', name: 'Χ', terms_version: null }] }), CODE)).kind === 'none')
  ok('γραφείο με παλιούς όρους: κανένα όνομα', (await inviteFirmFrom(fakeDb({ ...base, firms: [{ id: 'f1', name: 'Χ', terms_version: '2026-01' }] }), CODE)).kind === 'none')
  ok('μέλος χωρίς τους τρέχοντες όρους: κανένα όνομα', (await inviteFirmFrom(fakeDb({ ...base, referral_codes: [{ code: CODE, user_id: 'old' }] }), CODE)).kind === 'none')
  ok('κενό όνομα: κανένα γραφείο', (await inviteFirmFrom(fakeDb({ ...base, firms: [{ id: 'f1', name: '   ', terms_version: V }] }), CODE)).kind === 'none')
  for (const t of ['referral_codes', 'firm_members', 'firms']) {
    ok(`η βάση δεν απαντά στο ${t}: «error», όχι εξαίρεση`, (await inviteFirmFrom(fakeDb(base, { fail: t }), CODE)).kind === 'error')
  }
  ok('μόνο οι στήλες που χρειάζονται, ποτέ ΑΦΜ, τηλέφωνο ή διεύθυνση', await (async () => {
    const db = fakeDb(base); await inviteFirmFrom(db, CODE)
    return db.asked.every(a => !/afm|phone|address|email|\*/.test(a))
  })())
  ok('όνομα πάνω από 160 χαρακτήρες κόβεται στο όριο της βάσης', await (async () => {
    const r = await inviteFirmFrom(fakeDb({ ...base, firms: [{ id: 'f1', name: 'Α'.repeat(300), terms_version: V }] }), CODE)
    return r.kind === 'firm' && r.name.length === 160
  })())

  console.log(`${fail ? '✗' : '✓'} γραφείο της πρόσκλησης: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
  if (fail) process.exit(1)
}
void run()
