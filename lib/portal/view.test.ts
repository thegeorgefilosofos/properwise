// npx tsx lib/portal/view.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Η πύλη ενοικιαστή λέει πρώτα ποιο σπίτι είναι, μετά πόσα
// χρωστά ΜΑΖΙ με το πώς πληρώνει, μετά το αίτημα. Ο σύνδεσμος πληρωμής δεν
// γίνεται κουμπί αν δεν είναι https. Μετά από ένα αίτημα ο ενοικιαστής μπορεί
// να στείλει δεύτερο χωρίς να ξαναφορτώσει τη σελίδα (και να ξαναγράψει τον
// κωδικό). Τα αγγλικά έχουν κάθε λέξη που χρησιμοποιεί η σελίδα.
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { payLink, groupIban, hasDue, splitAmount, dueState, overallState, amountsOf, dueHeadline, payTarget, payWay, ibanGroups, declaredParts } from './view'
import { PORTAL_EN } from '../i18n/en/recipients'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')
const src = readFileSync(join(ROOT, 'app/portal/[token]/page.tsx'), 'utf8')

// ── 1. Ο ΣΥΝΔΕΣΜΟΣ ΠΛΗΡΩΜΗΣ ─────────────────────────────────────────────────
ok('https: κουμπί', payLink('https://pay.example.com/x') === 'https://pay.example.com/x')
ok('http: όχι', payLink('http://pay.example.com') === null)
ok('javascript: όχι', payLink('javascript:alert(1)') === null)
ok('κενό: όχι', payLink('') === null && payLink(null) === null && payLink(42) === null)

// ── 2. Ο IBAN ──────────────────────────────────────────────────────────────
ok('τετράδες', groupIban('GR1601101250000000012300695') === 'GR16 0110 1250 0000 0001 2300 695')
ok('χωρίς κενό στο τέλος', groupIban('GR160110') === 'GR16 0110')
ok('ήδη με κενά: ίδιο αποτέλεσμα', groupIban('GR16 0110 1250') === 'GR16 0110 1250')
ok('η σελίδα αντιγράφει την αρχική τιμή, όχι τις τετράδες', /copyIban\(iban\)/.test(src))
ok('η σελίδα δείχνει τις τετράδες', /ibanShown\(/.test(src))

// ── 3. Η ΟΦΕΙΛΗ ────────────────────────────────────────────────────────────
ok('ποσό και μήνες: οφειλή', hasDue({ total_due: 650, due: [{}] }))
ok('μηδέν: όχι', !hasDue({ total_due: 0, due: [{}] }))
ok('χωρίς μήνες: όχι', !hasDue({ total_due: 650, due: [] }))

// ── 3β. ΤΟ ΠΟΣΟ ΚΑΙ Η ΜΟΝΑΔΑ ─────────────────────────────────────────────
// Το ψηφίο μεγάλο, το «€» μικρότερο και πιο ανοιχτό, όπως στην αρχική. Το
// κείμενο έρχεται πάντα από τον μορφοποιητή (feAuto, fmtFor('en').fe).
{
  const el = splitAmount('1.300,00€')
  ok('ελληνικά: μονάδα δεξιά', el.figure === '1.300,00' && el.unit === '€' && el.before === false)
  const en = splitAmount('€1,300.00')
  ok('αγγλικά: μονάδα αριστερά', en.figure === '1,300.00' && en.unit === '€' && en.before === true)
  const sp = splitAmount('922,30 €')
  ok('με κενό: χωρίς κενό στο ψηφίο', sp.figure === '922,30' && sp.unit === '€')
  const no = splitAmount('Χωρίς ποσό')
  ok('χωρίς μονάδα: όλο ψηφίο', no.figure === 'Χωρίς ποσό' && no.unit === '')
}

// ── 3γ. Η ΚΑΤΑΣΤΑΣΗ ΚΑΘΕ ΔΟΣΗΣ ΚΑΙ ΟΛΗΣ ΤΗΣ ΟΦΕΙΛΗΣ ─────────────────────────
{
  const T0 = '2026-12-11'
  ok('δηλωμένη: declared', dueState({ declared: true, due_date: '2026-11-01' }, T0) === 'declared')
  ok('πέρασε η προθεσμία: late', dueState({ declared: false, due_date: '2026-12-10' }, T0) === 'late')
  ok('σήμερα λήγει: ακόμη due', dueState({ declared: false, due_date: T0 }, T0) === 'due')
  ok('χωρίς ημερομηνία: due', dueState({ declared: false, due_date: null }, T0) === 'due')
  ok('μία καθυστερεί: όλη late', overallState([{ declared: false, due_date: '2026-11-01' }, { declared: false, due_date: '2026-12-21' }], T0) === 'late')
  ok('όλες δηλωμένες: declared', overallState([{ declared: true, due_date: '2026-11-01' }, { declared: true, due_date: null }], T0) === 'declared')
  ok('καμία δόση: null', overallState([], T0) === null)
}

// ── 4. Η ΣΕΙΡΑ ΣΤΗ ΣΕΛΙΔΑ ───────────────────────────────────────────────────
// Ποιο σπίτι, πόσα με το «Πλήρωσα», πώς πληρώνεται, αίτημα· η μίσθωση για
// αναφορά τελευταία. Οι κάρτες ορίζονται με αυτή τη σειρά και το `order` τους
// κρατά την ίδια σειρά στο κινητό, όπου οι στήλες γίνονται `contents`.
const CARD_ORDER = ['money', 'pay', 'request', 'lease']
const at = (id: string) => src.indexOf(`data-section="${id}"`)
const marks = CARD_ORDER.map(at)
ok('κάθε ενότητα σημαδεμένη στη σελίδα', marks.every(i => i > 0) && at('place') > 0)
ok('οι κάρτες ορίζονται με τη σειρά', marks.every((v, i) => i === 0 || v > marks[i - 1]))
// Φάση 2 (20261211160000): πληρωμές και μηνύματα μετά την πληρωμή, αιτήματα
// και έγγραφα μετά τη φόρμα, η μίσθωση πάντα τελευταία.
const MOBILE = ['money', 'pay', 'history', 'messages', 'request', 'requests', 'documents', 'lease']
const orderOf = (id: string): number => {
  const card = src.match(new RegExp(`data-section="${id}"[^>]*order: (\\d+)`))
  const part = src.match(new RegExp(`key="${id}" order=\\{(\\d+)\\}`))
  return Number((card ?? part)?.[1] ?? NaN)
}
ok('η σειρά του κινητού από το order', MOBILE.every((id, i) => orderOf(id) === i + 1))
ok('το σπίτι πριν από το πλέγμα', at('place') < src.indexOf('className="tp-grid"'))
// ΤΟ «ΠΛΗΡΩΣΑ» ΔΕΝ ΘΑΒΕΤΑΙ ΚΑΤΩ ΑΠΟ QR ΚΑΙ ΤΕΣΣΕΡΙΣ ΓΡΑΜΜΕΣ ΑΝΤΙΓΡΑΦΗΣ
// (αξιολόγηση σχεδίασης, 11/12/2026). Ζει στην κάρτα της οφειλής, κάτω από
// το ποσό· τα στοιχεία πληρωμής είναι η επόμενη κάρτα, ένα πάτημα μακριά.
const moneyCard = src.slice(at('money'), at('pay'))
ok('το «Πλήρωσα» στην κάρτα της οφειλής', src.indexOf("'Πλήρωσα'") < at('pay') && /actions\(only, true\)/.test(moneyCard) && /actions\(item, /.test(moneyCard))
ok('το «Πληρωμή τώρα» δίπλα στο ποσό, πριν από την κάρτα πληρωμής', src.indexOf("'Πληρωμή τώρα'") > 0 && src.indexOf("'Πληρωμή τώρα'") < at('money'))
ok('το «Πλήρωσε ενοίκιο» στην κάρτα πληρωμής', src.indexOf('<PayRent') > at('pay') && src.indexOf('<PayRent') < at('request'))
// ΠΡΩΤΑ Η ΠΛΗΡΩΜΗ, ΜΕΤΑ ΤΟ «ΠΛΗΡΩΣΑ» (29/12/2026). Τα κουμπιά δεν αλλάζουν θέση
// μετά την αντιγραφή: ένα διπλό πάτημα θα δήλωνε πληρωμή που δεν έγινε.
ok('το κουμπί της πληρωμής πριν από το «Πλήρωσα», στην ίδια σειρά', src.indexOf("'Πληρωμή με IRIS'") > 0 && src.indexOf("'Πληρωμή με IRIS'") < src.indexOf("'Πλήρωσα')"))
ok('μετά το πρώτο πάτημα κύριο γίνεται το «Πλήρωσα»', /const paidTone = started \|\| \(lead && !way\) \? 'primary'/.test(src) && /const payTone = lead && !started \? 'primary'/.test(src))
ok('το επόμενο βήμα ανακοινώνεται', /role="status" className="tp-next"/.test(src))
ok('αν ο περιηγητής αρνηθεί την αντιγραφή, φαίνονται τα στοιχεία', /if \(await copyText\(way, value\)\) \{ setStartedId\(id\); return; \}\s*const el = document\.getElementById\('portal-pay'\)/.test(src))
{
  const w = { link: null, iris: '6941234567', iban: 'GR16', amount: 650 }
  ok('IRIS όταν υπάρχει κινητό και χωρά το ποσό', payWay(w) === 'iris')
  ok('πάνω από το ημερήσιο όριο: IBAN', payWay({ ...w, amount: 1000.01 }) === 'iban')
  ok('ακριβώς στο όριο: IRIS', payWay({ ...w, amount: 1000 }) === 'iris')
  ok('σύνδεσμος του ιδιοκτήτη πρώτος', payWay({ ...w, link: 'https://x.gr' }) === 'link')
  ok('χωρίς κινητό: IBAN', payWay({ ...w, iris: null }) === 'iban')
  ok('σταθερό αντί για κινητό: IBAN', payWay({ ...w, iris: '2101234567' }) === 'iban')
  ok('χωρίς κανέναν τρόπο: τίποτα', payWay({ link: null, iris: null, iban: null, amount: 650 }) === null)
  ok('μηδενικό ποσό: τίποτα', payWay({ ...w, amount: 0 }) === null)
}
ok('χωρίς οφειλή γράφεται «Καμία οφειλή» και το μηδέν', /'Καμία οφειλή'/.test(src) && /bigAmount\(due \? head\.amount : 0\)/.test(src))
ok('ένας τρόπος πληρωμής, όχι δύο αντίγραφα', (src.match(/payNowNote/g) || []).length === 1)

// ── 5. ΔΕΥΤΕΡΟ ΑΙΤΗΜΑ ──────────────────────────────────────────────────────
ok('μετά την αποστολή: «Νέο αίτημα»', /'Νέο αίτημα'/.test(src) && /E\.newRequest/.test(src))
ok('το «Νέο αίτημα» ξανανοίγει τη φόρμα', /const newRequest = \(\) => \{[^}]*setSent\(false\)/.test(src))
ok('η επιβεβαίωση ανακοινώνεται', /role="status"/.test(src))

// ── 6. ΤΟ ΤΗΛΕΦΩΝΟ ─────────────────────────────────────────────────────────
const phone = src.match(/<input id="portal-contact"[\s\S]*?\/>/)?.[0] ?? ''
ok('πληκτρολόγιο τηλεφώνου', /type="tel"/.test(phone) && /autoComplete="tel"/.test(phone))

// ── 7. ΤΑ ΑΓΓΛΙΚΑ ──────────────────────────────────────────────────────────
const used = new Set([...src.matchAll(/\bE\??\.(\w+)/g)].map(m => m[1]))
const missing = [...used].filter(k => !(k in PORTAL_EN))
ok(`κάθε E.x υπάρχει στο PORTAL_EN (λείπουν: ${missing.join(', ')})`, missing.length === 0)
const unused = Object.keys(PORTAL_EN).filter(k => !used.has(k))
ok(`καμία νεκρή λέξη στο PORTAL_EN (περισσεύουν: ${unused.join(', ')})`, unused.length === 0)

// ── 7β. Η ΟΦΕΙΛΗ ΔΕΝ ΜΕΤΡΑ ΟΣΑ ΔΗΛΩΘΗΚΑΝ ────────────────────────────────────
// Η κορυφή έγραφε το `total_due` της βάσης: 1.950€ με τον Νοέμβριο ήδη
// «Δηλώθηκε». Ο ενοικιαστής διάβαζε ότι χρωστά χρήματα που μόλις πλήρωσε.
{
  const three = [
    { amount: 650, declared: false },
    { amount: 650, declared: true },
    { amount: 650, declared: false },
  ]
  const a = amountsOf(three)
  ok(`τρεις μήνες, ένας δηλωμένος: 1300 προς πληρωμή (${a.toPay})`, a.toPay === 1300)
  ok(`τρεις μήνες, ένας δηλωμένος: 650 στον ιδιοκτήτη (${a.awaiting})`, a.awaiting === 650)
  const none = amountsOf([])
  ok('χωρίς δόσεις: μηδέν και μηδέν', none.toPay === 0 && none.awaiting === 0)
  const cents = amountsOf([{ amount: 0.1, declared: false }, { amount: 0.2, declared: false }])
  ok(`λεπτά χωρίς σφάλμα κινητής υποδιαστολής (${cents.toPay})`, cents.toPay === 0.3)

  // Η ΓΡΑΜΜΗ ΚΑΤΩ ΑΠΟ ΤΗΝ ΚΟΡΥΦΗ: ποσό «δηλώθηκε · περιμένει επιβεβαίωση».
  // Με έναν μόνο μήνα, δηλωμένο, μπαίνει και ο μήνας στην ίδια γραμμή (χωρίς
  // λήξη)· με πολλούς, η ετικέτα «Δηλώθηκε» κάθε γραμμής λέει ποιος.
  const nov = { amount: 650, declared: true, month: 11, year: 2026 }
  const one = dueHeadline([nov])
  ok(`ένας δηλωμένος: κορυφή μηδέν (${one.amount})`, one.amount === 0)
  ok(`ένας δηλωμένος: 650 με τον μήνα (${JSON.stringify(one.declared)})`,
    one.declared?.amount === 650 && one.declared.month?.month === 11 && one.declared.month.year === 2026)
  const all = dueHeadline([{ ...nov, month: 10 }, nov, { ...nov, month: 12 }])
  ok(`όλοι δηλωμένοι: κορυφή μηδέν (${all.amount})`, all.amount === 0)
  ok(`όλοι δηλωμένοι: 1950, χωρίς μήνα (${JSON.stringify(all.declared)})`, all.declared?.amount === 1950 && all.declared.month === null)
  const mixed = dueHeadline([{ ...nov, month: 10, declared: false }, nov, { ...nov, month: 12, declared: false }])
  ok(`ένας από τρεις: 1300 στην κορυφή, 650 δηλωμένα (${mixed.amount}/${mixed.declared?.amount})`,
    mixed.amount === 1300 && mixed.declared?.amount === 650 && mixed.declared.month === null)
  const open = dueHeadline([{ ...nov, declared: false }])
  ok(`χωρίς δήλωση: καμία γραμμή (${JSON.stringify(open.declared)})`, open.amount === 650 && open.declared === null)
}


// ── 7γ. ΤΑ ΣΤΟΙΧΕΙΑ ΠΛΗΡΩΜΗΣ ΔΕΙΧΝΟΥΝ ΜΟΝΟ ΜΗΝΑ ΠΟΥ ΜΕΝΕΙ ΝΑ ΠΛΗΡΩΘΕΙ ────────
// Με όλους τους μήνες δηλωμένους η κάρτα έδειχνε QR 650€ κάτω από κορυφή 0,00€.
// Και μετά το «Πλήρωσα» το επιλεγμένο `payId` κρατούσε το QR του μήνα που μόλις δηλώθηκε.
{
  const rows = [
    { id: 'a', declared: false }, { id: 'b', declared: true }, { id: 'c', declared: false },
  ]
  ok('χωρίς επιλογή: ο πρώτος αδήλωτος', payTarget(rows, null)?.id === 'a')
  ok('επιλογή αδήλωτου: αυτός', payTarget(rows, 'c')?.id === 'c')
  ok('επιλογή που μόλις δηλώθηκε: ο πρώτος αδήλωτος', payTarget(rows, 'b')?.id === 'a')
  ok('όλοι δηλωμένοι: κανένας', payTarget(rows.map(r => ({ ...r, declared: true })), 'a') === null)
  ok('χωρίς δόσεις: κανένας', payTarget([], null) === null)
}


// ── 7δ. Η ΣΥΝΔΕΣΗ ΣΤΗ ΣΕΛΙΔΑ ────────────────────────────────────────────────
// Οι συναρτήσεις από πάνω δεν λένε τίποτα αν η σελίδα δεν τις καλεί. Κάθε
// έλεγχος εδώ κοκκίνισε με τη γραμμή της σελίδας γυρισμένη πίσω.
ok('η κάρτα πληρωμής από το payTarget', /payTarget\(data\.due, payId\)/.test(src))
ok('ο σύνδεσμος παρόχου μόνο σε δόση που δεν δηλώθηκε', src.indexOf('if (item.declared) return null') > 0 && src.indexOf('if (item.declared) return null') < src.indexOf("way === 'link' && link"))
ok('χωρίς μήνα προς πληρωμή: μόνο δικαιούχος και IBAN', /\{iban && !payItem && \(/.test(src))
ok('η γραμμή «δηλώθηκε» από το dueHeadline', /head\.declared && \(/.test(src))
ok('καμία σημείωση «Περιμένει» ανά μήνα: η ετικέτα λέει ποιος', !/E\.declared\b/.test(src) && !/'Περιμένει τον ιδιοκτήτη\.'/.test(src))
const payRent = readFileSync(join(ROOT, 'app/portal/[token]/PayRent.tsx'), 'utf8')
ok('IBAN σε τετράδες που δεν σπάνε: σελίδα', /ibanShown\(iban\)/.test(src))
ok('IBAN σε τετράδες που δεν σπάνε: PayRent', /ibanGroups\(/.test(payRent))

// ── 7ε. Ο IBAN ΣΠΑΕΙ ΜΟΝΟ ΑΝΑΜΕΣΑ ΣΤΙΣ ΤΕΤΡΑΔΕΣ ─────────────────────────────
ok('τετράδες ως λίστα', JSON.stringify(ibanGroups('GR1601101250000000012300695')) === JSON.stringify(['GR16', '0110', '1250', '0000', '0001', '2300', '695']))
ok('με κενά και πεζά: ίδιες τετράδες', ibanGroups('gr16 0110 1250').join(' ') === 'GR16 0110 1250')


// ── 7στ. Η ΓΡΑΜΜΗ «ΔΗΛΩΘΗΚΕ» ΣΕ ΚΟΜΜΑΤΙΑ ΠΟΥ ΔΕΝ ΣΠΑΝΕ ───────────────────────
// Κάθε κομμάτι μένει ολόκληρο· η τελεία ανάμεσά τους δεν μένει ποτέ στην άκρη
// της γραμμής (κόβεται από το .tp-dots). Ιδιο νόημα στις δύο γλώσσες.
{
  const eur = (n: number) => n.toFixed(2).replace('.', ',') + '€'
  const mon = (m: number, y: number) => (m === 11 ? 'Νοέμβριος' : String(m)) + ' ' + y
  const el = '{x} δηλώθηκε · περιμένει επιβεβαίωση'
  ok('ένας μήνας: τρία κομμάτια', JSON.stringify(declaredParts({ amount: 650, month: { month: 11, year: 2026 } }, eur, mon, el))
    === JSON.stringify(['Νοέμβριος 2026', '650,00€ δηλώθηκε', 'περιμένει επιβεβαίωση']))
  ok('πολλοί μήνες: δύο κομμάτια', JSON.stringify(declaredParts({ amount: 1950, month: null }, eur, mon, el))
    === JSON.stringify(['1950,00€ δηλώθηκε', 'περιμένει επιβεβαίωση']))
  ok('αγγλικά, ίδιο νόημα και ίδια κομμάτια', PORTAL_EN.awaitingOwner === '{x} declared · awaiting confirmation'
    && declaredParts({ amount: 650, month: null }, n => '€' + n, mon, PORTAL_EN.awaitingOwner).length === 2)
  ok('η σελίδα: κομμάτια μέσα στο .tp-dots', /className="[^"]*tp-dots"[\s\S]{0,200}declaredParts\(head\.declared/.test(src))
  ok('αγγλικά: η ετικέτα λέει «Declared», όπως το «Δηλώθηκε»', PORTAL_EN.statusDeclared === 'Declared')
ok('τα κομμάτια τυλίγουν αν χρειαστεί (μεγάλο κείμενο 200%): χωρίς nowrap', !/\.tp-dots > span > span \{[^}]*nowrap/.test(src))
ok('τελεία και σε περιηγητή χωρίς εναλλακτικό κείμενο', /content: '·'; content: '·' \/ '';/.test(src))
ok('η τελεία κόβεται στην αρχή της γραμμής', /\.tp-dots\s*\{[^}]*overflow:\s*hidden/.test(src) && /column-gap:\s*1\.1em/.test(src) && /right:\s*100%/.test(src) && /content:\s*'·'\s*\/\s*''/.test(src))
}

// ── 8. ΤΑ ΑΜΕΤΑΚΙΝΗΤΑ ───────────────────────────────────────────────────────
const layout = readFileSync(join(ROOT, 'app/portal/[token]/layout.tsx'), 'utf8')
ok('noindex μένει', /NOINDEX as metadata/.test(layout))
ok('ο κωδικός ταξιδεύει σε κάθε εγγραφή', (src.match(/okPin\)/g) || []).length >= 2 && /pin: okPin/.test(src))

console.log(`view: ${pass} ✓, ${fail} ✗`)
if (fail) process.exit(1)
