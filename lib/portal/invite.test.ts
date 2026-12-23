// Τεστ για την πρόσκληση ενοικιαστή: ένα μήνυμα, τρία κανάλια (Viber, SMS, email).
import { inviteText, inviteHrefs, INVITE_CHANNELS } from './invite'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const URL = 'https://example.invalid/portal/abc123'
const t = inviteText({ url: URL, place: 'Οδός 2, Αθήνα', withPin: true })
ok('το μήνυμα έχει τον σύνδεσμο σε δική του γραμμή', t.body.split('\n').includes(URL))
ok('το μήνυμα λέει πού είναι το σπίτι', t.body.includes('Οδός 2, Αθήνα'))
ok('με PIN: ο κωδικός ΔΕΝ ταξιδεύει μαζί με τον σύνδεσμο', !/\b\d{6}\b/.test(t.body) && t.body.includes('Τον κωδικό θα σας τον δώσω χωριστά'))
ok('χωρίς PIN: καμία αναφορά σε κωδικό', !inviteText({ url: URL, place: '', withPin: false }).body.includes('κωδικ'))
ok('χωρίς διεύθυνση: «για το σπίτι» χωρίς κενό στη θέση της', inviteText({ url: URL, place: '  ', withPin: false }).body.includes('για το σπίτι. '))
ok('το θέμα του email', t.subject === 'Ο σύνδεσμος για το σπίτι')
ok('πληθυντικός ευγενείας, όχι «βοηθός»', t.body.includes('βλέπετε') && !/βοηθ/i.test(t.body))

ok('τρία κανάλια, με τη σειρά Viber, SMS, email', INVITE_CHANNELS.join() === 'viber,sms,email')
const h = inviteHrefs(t, { phone: '6912345678', email: 'enoikiastis@example.invalid' })
ok('Viber: προώθηση με το κείμενο', h.viber === `viber://forward?text=${encodeURIComponent(t.body)}`)
ok('SMS: στον αριθμό του ενοικιαστή', h.sms === `sms:+306912345678?&body=${encodeURIComponent(t.body)}`)
ok('email: στη διεύθυνσή του, με θέμα', h.email === `mailto:enoikiastis@example.invalid?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(t.body)}`)
const blank = inviteHrefs(t, {})
ok('χωρίς αριθμό: το SMS ανοίγει με το κείμενο και διαλέγεις παραλήπτη', blank.sms === `sms:?&body=${encodeURIComponent(t.body)}`)
ok('χωρίς email: το email ανοίγει χωρίς παραλήπτη', blank.email.startsWith('mailto:?subject='))
ok('χαλασμένο email δεν μπαίνει στον παραλήπτη', inviteHrefs(t, { email: 'όχι email' }).email.startsWith('mailto:?subject='))
ok('σταθερό τηλέφωνο δεν μπαίνει στο SMS', inviteHrefs(t, { phone: '2101234567' }).sms.startsWith('sms:?&body='))

console.log(`portal/invite.test.ts: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
