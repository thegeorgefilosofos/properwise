// npx tsx lib/auth/finishSignup.test.ts
//
// Ο ΣΥΝΔΕΣΜΟΣ ΠΟΥ ΑΝΟΙΞΕ ΑΛΛΟΥ ΔΕΝ ΠΕΡΝΑ ΑΠΟ ΤΗ ΔΙΑΔΡΟΜΗ ΤΟΥ ΔΙΑΚΟΜΙΣΤΗ. Η
// app/auth/callback κάνει δύο πράγματα μόλις υπάρξει συνεδρία: γράφει την
// επιλογή των ενημερωτικών της εγγραφής και μετρά το `signed_up`. Όταν ο
// σύνδεσμος ανοίγει σε άλλο πρόγραμμα δεν υπάρχει συνεδρία εκεί, οπότε η
// επιλογή «όχι ενημερωτικά» δεν γραφόταν ποτέ και η εγγραφή δεν μετρούσε. Η
// πρώτη σύνδεση μετά το «άνοιξε αλλού» τα κάνει τώρα, με την ίδια λογική.
import { finishSignup } from './finishSignup'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

type Call = [string, ...unknown[]]
function fakeDb(meta: Record<string, unknown> | null) {
  const calls: Call[] = []
  const table = (name: string) => ({
    upsert: async (row: unknown) => { calls.push(['upsert', name, row]); return { error: null } },
    update: (row: unknown) => ({ eq: async () => { calls.push(['update', name, row]); return { error: null } } }),
  })
  const db = {
    from: table,
    rpc: async (fn: string, args: Record<string, unknown>) => { calls.push(['rpc', fn, args.p_event]); return { error: null } },
    auth: {
      getUser: async () => ({ data: { user: meta ? { id: 'u1', user_metadata: meta } : null }, error: null }),
      updateUser: async (u: unknown) => { calls.push(['updateUser', u]); return { error: null } },
    },
  }
  return { db: db as unknown as Parameters<typeof finishSignup>[0], calls }
}

async function main() {
{
  const { db, calls } = fakeDb({ consent_news_product: false, consent_news_market: false })
  const err = await finishSignup(db)
  ok('χωρίς σφάλμα', err === null)
  ok('γράφει την επιλογή «όχι» στα ενημερωτικά', calls.some(c => c[0] === 'upsert' && c[1] === 'email_marketing_prefs'))
  ok('σημειώνει ότι γράφτηκε', calls.some(c => c[0] === 'updateUser'))
  ok('μετρά την εγγραφή μία φορά', calls.filter(c => c[0] === 'rpc' && c[1] === 'log_event' && c[2] === 'signed_up').length === 1)
}
{
  const { db, calls } = fakeDb({ consent_news_product: true, consent_news_market: false, consent_news_applied_at: '2026-12-01' })
  await finishSignup(db)
  ok('επιλογή ήδη γραμμένη: δεν ξαναγράφεται', !calls.some(c => c[0] === 'upsert'))
  ok('η μέτρηση γίνεται και τότε (τη φυλάει μοναδικό ευρετήριο)', calls.some(c => c[0] === 'rpc'))
}
{
  const { db, calls } = fakeDb(null)
  ok('χωρίς χρήστη: τίποτα', (await finishSignup(db)) === null && calls.length === 0)
}

}

main().then(() => {
console.log(`${fail ? '✗' : '✓'} εγγραφή που επιβεβαιώθηκε αλλού: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
})
