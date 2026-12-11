// npx tsx lib/portal/fileGrant.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Η λήψη ενός εγγράφου που ο ιδιοκτήτης κοινοποίησε στον
// ενοικιαστή. Η διαδρομή του αρχείου βγαίνει ΜΟΝΟ από τη βάση
// (`portal_document_path`), που κρίνει κουπόνι, κωδικό, κοινοποίηση και
// ταβάνι. Ο διακομιστής υπογράφει μετά για 60 δευτερόλεπτα, ποτέ πριν.
// Ψεύτικος πελάτης: καταγράφει ΤΙ ζητήθηκε και με ΠΟΙΑ σειρά.
import { grantPortalFile, readFileAsk, FILE_BUCKET, FILE_URL_SECONDS, type FileClient, type FileAsk } from './fileGrant'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const TOKEN = 'a1b2c3d4e5f60718293a4b5c6d7e8f90'
const DOC = '3f2b7c1e-9a4d-4e8f-b6a1-0c2d3e4f5a6b'
const isErr = (x: unknown) => !!x && typeof x === 'object' && 'error' in x

// ── 1. ΤΟ ΣΩΜΑ ──────────────────────────────────────────────────────────────
ok('δεκτό αίτημα', !isErr(readFileAsk({ op: 'file', token: TOKEN, pin: '1234', doc: DOC })))
ok('χωρίς σώμα: άρνηση', isErr(readFileAsk(null)))
ok('κουπόνι με «/»: άρνηση', isErr(readFileAsk({ op: 'file', token: `${TOKEN}/x`, doc: DOC })))
ok('έγγραφο που δεν είναι uuid: άρνηση', isErr(readFileAsk({ op: 'file', token: TOKEN, doc: '../etc/passwd' })))
ok('έγγραφο κενό: άρνηση', isErr(readFileAsk({ op: 'file', token: TOKEN, doc: '' })))
{
  const a = readFileAsk({ op: 'file', token: TOKEN, pin: '', doc: DOC.toUpperCase() }) as FileAsk
  ok('κενός κωδικός γίνεται null', a.pin === null)
  ok('το uuid σε πεζά', a.doc === DOC)
}

// ── 2. Η ΣΕΙΡΑ: ΒΑΣΗ ΠΡΩΤΑ, ΥΠΟΓΡΑΦΗ ΜΕΤΑ ──────────────────────────────────
function fake(rpcData: unknown, rpcError: { message: string } | null = null, signError: { message: string } | null = null) {
  const calls: string[] = []
  let signed: { bucket: string; path: string; secs: number; opts: unknown } | null = null
  const client: FileClient = {
    rpc(fn, args) {
      calls.push(`rpc:${fn}:${JSON.stringify(args)}`)
      return Promise.resolve({ data: rpcData, error: rpcError })
    },
    storage: {
      from(bucket) {
        return {
          createSignedUrl(path, secs, opts) {
            calls.push('sign')
            signed = { bucket, path, secs, opts }
            return Promise.resolve(signError ? { data: null, error: signError } : { data: { signedUrl: `https://x.test/${path}?t=1` }, error: null })
          },
        }
      },
    },
  }
  return { client, calls, signed: () => signed }
}
const ask: FileAsk = { token: TOKEN, pin: '1234', doc: DOC }

;(async () => {
  {
    const f = fake({ ok: true, path: 'u1/p1/lease.pdf', name: 'Μισθωτήριο.pdf', mime: 'application/pdf' })
    const r = await grantPortalFile(f.client, ask)
    ok('επιτυχία: 200', r.status === 200)
    ok('επιτυχία: δίνει τη διεύθυνση', r.body.url === 'https://x.test/u1/p1/lease.pdf?t=1')
    ok('πρώτα η βάση, μετά η υπογραφή', f.calls.length === 2 && f.calls[0].startsWith('rpc:portal_document_path') && f.calls[1] === 'sign')
    ok('η βάση παίρνει κουπόνι, κωδικό και έγγραφο', f.calls[0].includes(`"p_token":"${TOKEN}"`) && f.calls[0].includes('"p_pin":"1234"') && f.calls[0].includes(`"p_doc_id":"${DOC}"`))
    const s = f.signed()
    ok('υπογραφή στον κάδο των εγγράφων', s?.bucket === FILE_BUCKET && FILE_BUCKET === 'property-files')
    ok('λήξη 60 δευτερολέπτων', s?.secs === FILE_URL_SECONDS && FILE_URL_SECONDS === 60)
    ok('κατεβαίνει με το όνομά του', JSON.stringify(s?.opts) === JSON.stringify({ download: 'Μισθωτήριο.pdf' }))
    ok('η απάντηση δεν φέρνει τη διαδρομή του κάδου', !('path' in r.body))
  }
  for (const reason of ['notfound', 'pin', 'locked', 'rate_limited']) {
    const f = fake({ ok: false, reason })
    const r = await grantPortalFile(f.client, ask)
    ok(`${reason}: καμία υπογραφή`, !f.calls.includes('sign'))
    ok(`${reason}: ο λόγος φτάνει στη σελίδα`, r.body.reason === reason)
  }
  {
    const f = fake({ ok: false, reason: 'notfound' })
    ok('notfound: 404', (await grantPortalFile(f.client, ask)).status === 404)
    const g = fake({ ok: false, reason: 'pin' })
    ok('pin: 403', (await grantPortalFile(g.client, ask)).status === 403)
    const h = fake({ ok: false, reason: 'άγνωστο' })
    const r = await grantPortalFile(h.client, ask)
    ok('άγνωστος λόγος: notfound, όχι υπογραφή', r.status === 404 && !h.calls.includes('sign'))
  }
  {
    const f = fake(null, { message: 'down' })
    const r = await grantPortalFile(f.client, ask)
    ok('η βάση δεν απάντησε: 503 χωρίς υπογραφή', r.status === 503 && !f.calls.includes('sign'))
  }
  {
    const f = fake({ ok: true, path: '', name: 'x.pdf' })
    const r = await grantPortalFile(f.client, ask)
    ok('κενή διαδρομή: καμία υπογραφή', r.status === 404 && !f.calls.includes('sign'))
  }
  {
    const f = fake({ ok: true, path: 'u1/a.pdf', name: null }, null, { message: 'nope' })
    const r = await grantPortalFile(f.client, ask)
    ok('η υπογραφή απέτυχε: 502', r.status === 502 && !r.body.url)
  }
  {
    const f = fake({ ok: true, path: 'u1/p1/scan 01.pdf', name: null })
    await grantPortalFile(f.client, ask)
    ok('χωρίς όνομα: το όνομα του αρχείου', JSON.stringify(f.signed()?.opts) === JSON.stringify({ download: 'scan 01.pdf' }))
  }

  console.log(`fileGrant: ${pass} ✓, ${fail} ✗`)
  if (fail) process.exit(1)
})()
