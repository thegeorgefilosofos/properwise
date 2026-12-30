// npx tsx lib/auth/emailCheck.test.ts
//
// ΤΟ EMAIL ΤΗΣ ΕΓΓΡΑΦΗΣ. Ο έλεγχος δεν απορρίπτει πραγματική διεύθυνση, πιάνει
// το προφανές λάθος και προτείνει τον πάροχο μόνο όταν το τυπογραφικό είναι
// σαφές. Και η σειρά της φόρμας μέσα σε εφαρμογή: πρώτα το email.
import { emailProblem, suggestEmail, normalizeEmail, EMAIL_MSG } from './emailCheck'
import { inAppBrowser, emailFirst } from '../core/inAppBrowser'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

ok('κενό', emailProblem('') === 'empty' && emailProblem('   ') === 'empty')
ok('χωρίς @: λέγεται το @', emailProblem('onoma.gmail.com') === 'no_at')
ok('χωρίς κατάληξη: λέγεται η κατάληξη', emailProblem('onoma@gmail') === 'no_tld')
ok('με κενό μέσα: λέγεται το κενό', emailProblem('ono ma@gmail.com') === 'space')
ok('δύο @', emailProblem('a@b@c.gr') === 'invalid')
ok('τελεία στο τέλος χωρίς κατάληξη', emailProblem('onoma@gmail.') === 'no_tld')
ok('απλό σωστό', emailProblem('onoma@gmail.com') === null)
ok('κενά γύρω δεν μετρούν', emailProblem('  onoma@gmail.com ') === null)
ok('υποτομέας και συν', emailProblem('a.b+tag@mail.example.co.uk') === null)
ok('ελληνικός τομέας', emailProblem('grafeio@otenet.gr') === null)

// ── ΣΥΓΧΩΡΕΙ ΟΤΙ ΕΧΕΙ ΜΙΑ ΜΟΝΟ ΑΝΑΓΝΩΣΗ (23/12/2026) ───────────────────────────
// Το χωνί: κινητό, ένα «invalid» και καμία δεύτερη προσπάθεια. Ο,τι ο άνθρωπος
// προφανώς εννοεί διορθώνεται σιωπηλά· ό,τι δεν έχει μία ανάγνωση λέγεται.
ok('κεφαλαία γίνονται πεζά', normalizeEmail('Maria.Papa@Gmail.COM') === 'maria.papa@gmail.com')
ok('κενά γύρω φεύγουν', normalizeEmail('  maria@gmail.com ') === 'maria@gmail.com')
ok('κενό δίπλα στο @ ή στην τελεία φεύγει', normalizeEmail('maria @gmail. com') === 'maria@gmail.com')
ok('αόρατοι χαρακτήρες της επικόλλησης φεύγουν', normalizeEmail('\u200bmaria@gmail.com\u00a0') === 'maria@gmail.com')
ok('τελεία στο τέλος φεύγει', normalizeEmail('maria@gmail.com.') === 'maria@gmail.com')
ok('κόμμα στον τομέα γίνεται τελεία', normalizeEmail('maria@gmail,com') === 'maria@gmail.com')
ok('κενό μέσα στο όνομα ΔΕΝ σβήνεται: δεν έχει μία ανάγνωση', normalizeEmail('maria papa@gmail.com') === 'maria papa@gmail.com')
ok('τελεία στο τέλος: περνά', emailProblem('maria@gmail.com.') === null)
ok('κόμμα αντί για τελεία: περνά', emailProblem('maria@gmail,com') === null)
ok('κενό δίπλα στο @: περνά', emailProblem('maria @gmail.com') === null)
ok('ελληνικό πληκτρολόγιο: λέγεται', emailProblem('μαρια@γμαιλ.ψομ') === 'greek')
ok('ελληνικό γράμμα μόνο στο όνομα: λέγεται', emailProblem('mαria@gmail.com') === 'greek')
ok('gmail χωρίς κατάληξη → gmail.com', suggestEmail('maria@gmail') === 'maria@gmail.com')
ok('gmail.gr → gmail.com', suggestEmail('maria@gmail.gr') === 'maria@gmail.com')
ok('η πρόταση ρωτά «Μήπως εννοείς»', EMAIL_MSG.suggest === 'Μήπως εννοείς')
ok('κάθε πρόβλημα έχει δικό του ελληνικό μήνυμα',
  (['empty', 'invalid', 'greek', 'space', 'no_at', 'no_tld'] as const).every(k => typeof EMAIL_MSG[k] === 'string' && EMAIL_MSG[k].length > 0))

ok('gmail.con → gmail.com', suggestEmail('onoma@gmail.con') === 'onoma@gmail.com')
ok('gmial.com → gmail.com', suggestEmail('onoma@gmial.com') === 'onoma@gmail.com')
ok('hotmial.com → hotmail.com', suggestEmail('onoma@hotmial.com') === 'onoma@hotmail.com')
ok('yaho.gr → yahoo.gr', suggestEmail('onoma@yaho.gr') === 'onoma@yahoo.gr')
ok('το τοπικό μέρος μένει όπως γράφτηκε', suggestEmail('Onoma.X@gmail.con') === 'Onoma.X@gmail.com')
ok('σωστός πάροχος: τίποτα', suggestEmail('onoma@gmail.com') === null)
ok('άγνωστος τομέας: τίποτα', suggestEmail('grafeio@properwise.gr') === null)
ok('μικρός τομέας με δύο αλλαγές: τίποτα', suggestEmail('a@aol.com') === null)
ok('χωρίς @: τίποτα', suggestEmail('onoma') === null)
ok('mail.com είναι πάροχος: τίποτα', suggestEmail('onoma@mail.com') === null)
ok('ymail.com είναι πάροχος: τίποτα', suggestEmail('onoma@ymail.com') === null)
ok('gmail.con → gmail.com και με mail.com στη λίστα', suggestEmail('onoma@gmail.con') === 'onoma@gmail.com')

ok('ελληνικά μηνύματα χωρίς παύλα', Object.values(EMAIL_MSG).every(m => !/[—–]/.test(m)))

const IG = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.30.94'
const FB_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Chrome/128 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/470.0.0.0;]'
const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
ok('Instagram σε iOS 18 (με κουμπί Safari): email πρώτο', emailFirst(inAppBrowser(IG)))
ok('Facebook σε Android (με κουμπί Chrome): email πρώτο', emailFirst(inAppBrowser(FB_ANDROID)))
ok('κανονικός Safari: Google πρώτη', !emailFirst(inAppBrowser(SAFARI)))

console.log(`${fail ? '✗' : '✓'} email εγγραφής: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
