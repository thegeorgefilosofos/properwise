// npx tsx lib/accountant/clientInvite.test.ts
//
// Ο ΠΡΟΣΩΠΙΚΟΣ ΣΥΝΔΕΣΜΟΣ ΤΟΥ ΛΟΓΙΣΤΗ ΓΙΑ ΤΟΥΣ ΠΕΛΑΤΕΣ ΤΟΥ. Ελέγχεται ότι ο
// σύνδεσμος βγαίνει μόνο από κωδικό με τη μορφή της γεννήτριας, ότι η εγγραφή
// κουβαλά ΜΟΝΟ τον κωδικό σύστασης (την υπάρχουσα απόδοση), ότι το έτοιμο
// μήνυμα λέει την τιμή από το billingWords και όχι γραμμένη εδώ, ότι κάθε
// κανάλι ανοίγει την εφαρμογή του λογιστή χωρίς αποστολή από εμάς και ότι το
// άθροισμα των προσκλήσεων μετρά κάθε κατάσταση μία φορά.
import { readFileSync } from 'node:fs'
import {
  CLIENT_INVITE_PATH, clientInvitePath, clientInviteUrl, clientSignupHref, clientLoginHref,
  inviteMessage, inviteSubject, shareHrefs, inviteTally, INVITE_CHANNELS, linkParts,
} from './clientInvite'
import { referralCode, isReferralCode } from '@/lib/referral/code'
import { OWNER_INVITE_FREE } from '@/lib/legal/billingWords'
import { TRUST_LINE } from '@/app/trustLine'
import { siteUrl, PRODUCT_NAME } from '@/lib/core/site'
import { continuation } from '@/lib/auth/continuation'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const code = referralCode('00000000-0000-4000-8000-000000000001')
ok('ο κωδικός του παραδείγματος έχει τη μορφή της γεννήτριας', isReferralCode(code))

// ── Η διαδρομή ─────────────────────────────────────────────────────────────
ok('η διαδρομή είναι /logistis/<κωδικός>', clientInvitePath(code) === `${CLIENT_INVITE_PATH}/${code}` && CLIENT_INVITE_PATH === '/logistis')
ok('άκυρος κωδικός: καμία διαδρομή', clientInvitePath('<script>') === null && clientInvitePath('') === null && clientInvitePath(null) === null)
ok('ο κωδικός με κενά γύρω του καθαρίζει', clientInvitePath(`  ${code} `) === `/logistis/${code}`)

// ── Η διεύθυνση ανά κανάλι: μόνο utm, τίποτε άλλο ───────────────────────────
for (const ch of INVITE_CHANNELS) {
  const u = new URL(clientInviteUrl(code, ch)!)
  ok(`${ch}: ο ιστότοπός μας και η διαδρομή του κωδικού`, u.origin + u.pathname === siteUrl(`/logistis/${code}`))
  ok(`${ch}: μόνο utm_source και utm_medium`, [...u.searchParams.keys()].sort().join() === 'utm_medium,utm_source'
    && u.searchParams.get('utm_source') === ch && u.searchParams.get('utm_medium') === 'logistis')
}
ok('χωρίς κανάλι: καθαρή διεύθυνση', clientInviteUrl(code) === siteUrl(`/logistis/${code}`))
ok('άκυρος κωδικός: καμία διεύθυνση', clientInviteUrl('nope', 'viber') === null)

// ── Ο σύνδεσμος στην οθόνη: βάση και κωδικός, ο κωδικός ποτέ σπασμένος ─────
{
  const p = linkParts(clientInviteUrl(code))!
  ok('βάση χωρίς πρωτόκολλο, με την κάθετο στο τέλος', p.base === `${new URL(siteUrl('/')).host}/logistis/`)
  ok('ο κωδικός ακέραιος, χωριστά', p.code === code)
  ok('βάση και κωδικός ξαναφτιάχνουν τη διεύθυνση', `https://${p.base}${p.code}` === clientInviteUrl(code)!.replace(/^http:/, 'https:'))
  ok('με utm: ο κωδικός μένει καθαρός', linkParts(clientInviteUrl(code, 'qr'))?.code === code)
  ok('άκυρη διεύθυνση: τίποτα', linkParts('not a url') === null && linkParts(null) === null && linkParts(siteUrl('/logistis/nope')) === null)
}

// ── Η εγγραφή κουβαλά μόνο τον κωδικό σύστασης ──────────────────────────────
ok('εγγραφή με ?ref=<κωδικός>', clientSignupHref(code) === `/signup?ref=${code}`)
ok('άκυρος κωδικός: σκέτη εγγραφή, ο κωδικός δεν περνά', clientSignupHref('x"><img') === '/signup')
// Όποιος έχει ήδη λογαριασμό μπαίνει και συνεχίζει στη Λογιστική, με το ίδιο «next» που δέχεται η σύνδεση.
const login = clientLoginHref()
ok('σύνδεση με επιστροφή στη Λογιστική', login === '/login?next=%2Fdashboard%3Ftab%3Daccounting')
ok('το «next» το δέχεται η συνέχεια της σύνδεσης', continuation(new URL(login, 'http://x').searchParams) === '/dashboard?tab=accounting')

// ── Το έτοιμο μήνυμα ───────────────────────────────────────────────────────
const url = clientInviteUrl(code)!
const morning = new Date('2026-12-23T07:00:00Z') // 09:00 Αθήνα
const evening = new Date('2026-12-23T16:00:00Z') // 18:00 Αθήνα
const free = OWNER_INVITE_FREE
const m = inviteMessage({ url, firm: 'Γραφείο Παράδειγμα', free, now: morning })
ok('ξεκινά με τον χαιρετισμό της ώρας', m.startsWith('Καλημέρα,\n') && inviteMessage({ url, now: evening }).startsWith('Καλησπέρα,\n'))
ok('λέει το προϊόν', m.includes(PRODUCT_NAME))
ok('με γραφείο που δέχτηκε τους όρους: «Αποδοχή», όχι σύνδεσμος πίσω', inviteMessage({ url, now: morning, oneTap: true }).includes('«Αποδοχή»') && !inviteMessage({ url, now: morning, oneTap: true }).includes('μου στέλνετε') && m.includes('μου στέλνετε'))
ok('η τιμή από το billingWords, αυτούσια', free !== null && m.includes(free!))
ok('χωρίς φράση τιμής: καμία τιμή γραμμένη εδώ', !/συνδρομ|κάρτα|δωρε/.test(inviteMessage({ url, free: null, now: morning })))
ok('το αρχείο δεν εισάγει το billingWords: η φράση έρχεται ως όρισμα', !readFileSync('lib/accountant/clientInvite.ts', 'utf8').includes("from '@/lib/legal/billingWords'"))
ok('χωρίς κωδικούς TAXISnet, από τη γραμμή εμπιστοσύνης', m.includes(TRUST_LINE.el[0]))
ok('ο σύνδεσμος σε δική του γραμμή', m.split('\n').includes(url))
ok('υπογραφή με το όνομα του γραφείου, στο τέλος', m.endsWith('\n\nΓραφείο Παράδειγμα'))
ok('χωρίς γραφείο: καμία κενή υπογραφή', !inviteMessage({ url, firm: '  ', now: morning }).endsWith('\n'))
ok('κανένα κόμμα πριν από «και»', !/,\s+κα[ιί](?![\p{L}\p{N}])/u.test(m))
ok('καμία μεγάλη παύλα', !m.includes('\u2014'))
ok('κανένα ψηφίο γραμμένο με το χέρι εκτός από τον σύνδεσμο', !/\d/.test(m.replace(url, '')))
ok('το θέμα του email λέει τη δήλωση και το προϊόν', inviteSubject().includes(PRODUCT_NAME) && /δήλωση/.test(inviteSubject()))

// ── Τα κανάλια: σύνδεσμοι που ανοίγουν την εφαρμογή του λογιστή ──────────────
const h = shareHrefs({ code, firm: 'Γραφείο Παράδειγμα', free, now: morning })!
const clean = clientInviteUrl(code)!
ok('WhatsApp χωρίς παραλήπτη, με το μήνυμα', h.whatsapp.startsWith('https://wa.me/?text=')
  && decodeURIComponent(h.whatsapp.split('text=')[1]) === m)
ok('Viber με το ίδιο μήνυμα', h.viber.startsWith('viber://forward?text=') && decodeURIComponent(h.viber.split('text=')[1]) === m)
ok('email χωρίς παραλήπτη: θέμα και το ίδιο μήνυμα', h.email.startsWith('mailto:?subject=')
  && decodeURIComponent(h.email.split('subject=')[1].split('&body=')[0]) === inviteSubject()
  && decodeURIComponent(h.email.split('body=')[1]) === m)
ok('στο μήνυμα ο σύνδεσμος φεύγει καθαρός, χωρίς utm', m.includes(clean) && !m.includes('utm_'))
ok('η αντιγραφή καθαρή, μόνο το QR με utm', h.link === clean && h.qr === clientInviteUrl(code, 'qr'))
ok('άκυρος κωδικός: κανένα κανάλι', shareHrefs({ code: 'x', firm: null }) === null)

// ── Το άθροισμα των προσκλήσεων με email ────────────────────────────────────
const t = inviteTally([
  { status: 'sent' }, { status: 'sent' }, { status: 'accepted' }, { status: 'declined' }, { status: 'withdrawn' }, { status: 'accepted' },
])
ok('κάθε κατάσταση μία φορά', t.sent === 6 && t.waiting === 2 && t.accepted === 2 && t.declined === 1 && t.withdrawn === 1)
ok('κενή λίστα: όλα μηδέν', Object.values(inviteTally([])).every(v => v === 0))

// ── Η διαδρομή ανοίγει χωρίς σύνδεση (proxy.ts) ────────────────────────────
ok('το proxy αφήνει το /logistis/ χωρίς σύνδεση', readFileSync('proxy.ts', 'utf8').includes('pathname.startsWith("/logistis/")'))

console.log(`${fail ? '✗' : '✓'} σύνδεσμος πρόσκλησης λογιστή: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
