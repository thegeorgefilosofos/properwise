// npx tsx app/logistis/inviteView.test.ts
//
// Η ΣΕΛΙΔΑ ΠΟΥ ΑΝΟΙΓΕΙ Ο ΠΕΛΑΤΗΣ ΤΟΥ ΛΟΓΙΣΤΗ. Το «ο λογιστής σου» και το όνομα
// του γραφείου ΜΟΝΟ με επιβεβαιωμένο γραφείο· η εγγραφή με τον κωδικό· η τιμή
// από το billingWords· η διάρκεια του συνδέσμου από τον κώδικα· noindex· το
// στιγμιότυπο στο /logistes χωρίς επικεφαλίδα και χωρίς συνδέσμους.
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { InviteHero, INVITE_PAGE, type InviteCopy } from './InviteView'
import { INVITE_STEPS, INVITE_STEPS_FIRM, INVITE_GUARDS } from './inviteWords'
import { OWNER_INVITE_FREE } from '@/lib/legal/billingWords'
import { ACCOUNTANT_LINK_DAYS } from '@/lib/data/accountantLink'
import { ACCOUNTANT_COPY_LABEL } from '@/app/dashboard/components/accountantSend'
import { clientSignupHref, clientLoginHref } from '@/lib/accountant/clientInvite'
import { TRUST_LINE } from '../trustLine'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

const CODE = 'PO0ABCDEF'
const base: InviteCopy = { firm: null, signup: clientSignupHref(CODE), login: clientLoginHref(), cta: 'Ξεκίνα χωρίς συνδρομή', free: OWNER_INVITE_FREE }
const html = (c: InviteCopy, demo = false) => renderToStaticMarkup(createElement(InviteHero, { c, demo }))

const withFirm = html({ ...base, firm: 'Γραφείο <b>Χ</b>' })
const neutral = html(base)
ok('με γραφείο: «Ο λογιστής σου σε προσκαλεί» στο <h1>', withFirm.includes(`<h1 class="ac-h1 iv-h1">${INVITE_PAGE.hFirm}</h1>`))
ok('με γραφείο: το όνομα, με διαφυγή', withFirm.includes('Γραφείο &lt;b&gt;Χ&lt;/b&gt;') && !withFirm.includes('<b>Χ</b>'))
ok('με γραφείο: λέει ότι δεν βλέπει τίποτα πριν από την πρόσβαση', withFirm.includes(INVITE_PAGE.fromNote))
ok('χωρίς γραφείο: πουθενά «λογιστής σου σε προσκαλεί», κανένα «Από»', !neutral.includes('σε προσκαλεί') && !neutral.includes('iv-from'))
ok('η εγγραφή με τον κωδικό του γραφείου', withFirm.includes(`href="/signup?ref=${CODE}"`))
ok('η σύνδεση συνεχίζει στη Λογιστική', withFirm.includes('href="/login?next=%2Fdashboard%3Ftab%3Daccounting"'))
ok('η τιμή του billingWords και η γραμμή εμπιστοσύνης', OWNER_INVITE_FREE !== null && withFirm.includes(OWNER_INVITE_FREE!) && TRUST_LINE.el.every(t => withFirm.includes(t)))
ok('χωρίς φράση τιμής: καμία τιμή', !html({ ...base, free: null }).includes('συνδρομή ούτε'))

const demo = html({ ...base, firm: 'Γραφείο' }, true)
ok('στιγμιότυπο: χωρίς <h1>', !demo.includes('<h1'))
ok('στιγμιότυπο: χωρίς συνδέσμους', !demo.includes('<a '))

// ── Βήματα και εγγυήσεις από τις πηγές ─────────────────────────────────────
ok('το τρίτο βήμα λέει το κουμπί της Λογιστικής όπως είναι', INVITE_STEPS[2].d.includes(`«${ACCOUNTANT_COPY_LABEL}»`))
ok('η διάρκεια του συνδέσμου από τον κώδικα', INVITE_GUARDS.some(g => g.d.includes(`${ACCOUNTANT_LINK_DAYS}\u00A0ημέρες`)))
ok('με γραφείο: όποιος έχει ήδη λογαριασμό μαθαίνει τον δικό του δρόμο', /ήδη λογαριασμό.*σύνδεσμο από τη Λογιστική/.test(INVITE_STEPS_FIRM[2].d))
ok('με γραφείο: ένα πάτημα', INVITE_STEPS_FIRM[2].d.includes('«Αποδοχή»'))
const words = JSON.stringify([INVITE_PAGE, INVITE_STEPS, INVITE_STEPS_FIRM, INVITE_GUARDS])
ok('κανένα κόμμα πριν από «και»', !/,\s+κα[ιί][\s,.]/.test(words))
ok('καμία μεγάλη παύλα', !words.includes('\u2014'))
ok('ψηφία μόνο από τον κώδικα (τα ονόματα των εντύπων εξαιρούνται)', !/\d/.test(JSON.stringify([INVITE_PAGE, INVITE_STEPS]).replace(/Ε\d/g, '')))

// ── Η διαδρομή ────────────────────────────────────────────────────────────
const page = readFileSync('app/logistis/[code]/page.tsx', 'utf8')
ok('άκυρος κωδικός: 404', /if \(!isReferralCode\(code\)\) notFound\(\);/.test(page))
ok('η τιμή από το billingWords, όχι γραμμένη', page.includes('free: OWNER_INVITE_FREE') && page.includes('billingWords().afterTrialShort'))
ok('noindex από το κοινό αντικείμενο', readFileSync('app/logistis/[code]/layout.tsx', 'utf8').includes("export { NOINDEX as metadata } from '@/lib/seo/noindex'"))

console.log(`${fail ? '✗' : '✓'} σελίδα πρόσκλησης πελάτη: ${pass} περνούν${fail ? `, ${fail} αποτυγχάνουν` : ''}`)
if (fail) process.exit(1)
