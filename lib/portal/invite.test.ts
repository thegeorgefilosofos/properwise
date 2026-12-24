// Τεστ για την πρόσκληση ενοικιαστή: ένα μήνυμα, τρία κανάλια (Viber, SMS, email).
import { inviteText, inviteHrefs, INVITE_CHANNELS } from './invite'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const LINK = 'https://example.invalid/portal/abc123'
const t = inviteText({ url: LINK, place: 'Οδός 2, Αθήνα', withPin: true })
// Ο σύνδεσμος βγαίνει από το μήνυμα και ελέγχεται ΟΛΟΚΛΗΡΟΣ, ως διεύθυνση:
// ίδια προέλευση, ίδια διαδρομή, τίποτα παραπάνω. Ελεγχος «περιέχει» θα περνούσε
// και με «https://evil.invalid/?https://example.invalid/portal/abc123».
const linkLines = t.body.split('\n').filter(l => /^https?:\/\//.test(l))
const sent = linkLines.length === 1 ? new URL(linkLines[0]) : null
ok('το μήνυμα έχει ακριβώς έναν σύνδεσμο, σε δική του γραμμή', linkLines.length === 1 && linkLines[0] === LINK)
ok('ο σύνδεσμος είναι της πύλης, στην ίδια προέλευση', sent?.origin === 'https://example.invalid' && sent?.pathname === '/portal/abc123' && sent?.search === '' && sent?.hash === '')
ok('το μήνυμα λέει πού είναι το σπίτι', t.body.includes('Οδός 2, Αθήνα'))
ok('με PIN: ο κωδικός ΔΕΝ ταξιδεύει μαζί με τον σύνδεσμο', !/\b\d{6}\b/.test(t.body) && t.body.includes('Τον κωδικό θα σας τον δώσω χωριστά'))
ok('χωρίς PIN: καμία αναφορά σε κωδικό', !inviteText({ url: LINK, place: '', withPin: false }).body.includes('κωδικ'))
ok('χωρίς διεύθυνση: «για το σπίτι» χωρίς κενό στη θέση της', inviteText({ url: LINK, place: '  ', withPin: false }).body.includes('για το σπίτι. '))
ok('το θέμα του email', t.subject === 'Ο σύνδεσμος για το σπίτι')
ok('πληθυντικός ευγενείας, όχι «βοηθός»', t.body.includes('βλέπετε') && !/βοηθ/i.test(t.body))

ok('τρία κανάλια, με τη σειρά Viber, SMS, email', INVITE_CHANNELS.join() === 'viber,sms,email')
const h = inviteHrefs(t, { phone: '6912345678', email: 'enoikiastis@example.invalid' })
ok('Viber: προώθηση με το κείμενο', h.viber === `viber://forward?text=${encodeURIComponent(t.body)}`)
ok('SMS: στον αριθμό του ενοικιαστή', h.sms === `sms:+306912345678?&body=${encodeURIComponent(t.body)}`)
ok('email: στη διεύθυνσή του, με θέμα', h.email === `mailto:enoikiastis@example.invalid?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(t.body)}`)
const blank = inviteHrefs(t, {})
ok('χωρίς αριθμό: το SMS ανοίγει με το κείμενο και διαλέγεις παραλήπτη', blank.sms === `sms:?&body=${encodeURIComponent(t.body)}`)
ok('χωρίς email: το email ανοίγει χωρίς παραλήπτη', blank.email === `mailto:?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(t.body)}`)
ok('χαλασμένο email δεν μπαίνει στον παραλήπτη', inviteHrefs(t, { email: 'όχι email' }).email === blank.email)
ok('σταθερό τηλέφωνο δεν μπαίνει στο SMS', inviteHrefs(t, { phone: '2101234567' }).sms === blank.sms)

console.log(`portal/invite.test.ts: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
