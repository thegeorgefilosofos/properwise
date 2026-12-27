// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΥΠΟΛΟΓΙΣΤΗΣ ΠΑΡΑΔΙΔΕΙ ΣΤΗΝ ΕΓΓΡΑΦΗ Ο,ΤΙ ΕΓΡΑΨΕ Ο ΕΠΙΣΚΕΠΤΗΣ ΚΑΙ ΤΗΝ ΠΗΓΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (έλεγχος χωνιού, 26/12/2026). Εννέα από τους δέκα δημόσιους
// υπολογιστές έστελναν τον επισκέπτη σε κενή εγγραφή και το χωνί έγραφε μόνο
// «calculator». Εδώ κρίνεται ότι: κάθε υπολογιστής του καταλόγου έχει λέξη
// πηγής· η λέξη και το ενοίκιο περνούν εγγραφή, σύνδεση και Google και φτάνουν
// στον πίνακα· το παράδειγμα της σελίδας δεν γίνεται ακίνητο κανενός· και κάθε
// σελίδα υπολογιστή δίνει πράγματι την πηγή της.
//
// Τρέξε: npx tsx lib/tools/toolCarry.test.ts
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs'
import {
  TOOL_SOURCES, TOOL_SRC_KEY, toolSource, withToolSource, toolRentSignupHref, toolRentHref, readToolSource,
  type ToolPath,
} from './toolCarry'
import { enfiaSignupHref } from './enfiaCarry'
import { SPEC as ENFIA_SPEC } from './enfiaSpec'
import { PUBLIC_TOOLS } from '../core/publicTools'
import { continuation, carried, loginSearch } from '../auth/continuation'
import { readLaunchShortcut } from '../nav/history'
import { withSignupEntry, signupEntry } from '../analytics/signupEntry'
import { toolArrivedProps, PRODUCT_EVENTS } from '../analytics/events'
import { localHref, enPathFor } from '../i18n/paths'

let passed = 0, failed = 0
const fails: string[] = []
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; fails.push(name) } }
const P = (s: string) => new URLSearchParams(s)
const Q = (href: string) => new URL(href, 'https://properwise.gr').searchParams
const known = ['overview', 'finances']

// ── Ο ΚΑΤΑΛΟΓΟΣ ─────────────────────────────────────────────────────────────
const paths = Object.keys(TOOL_SOURCES) as ToolPath[]
ok('κάθε δημόσιος υπολογιστής έχει λέξη πηγής', PUBLIC_TOOLS.every(t => t.href in TOOL_SOURCES))
ok('καμία λέξη για υπολογιστή που δεν υπάρχει', paths.every(p => PUBLIC_TOOLS.some(t => t.href === p)))
ok('οι λέξεις είναι μοναδικές', new Set(Object.values(TOOL_SOURCES)).size === paths.length)
ok('οι λέξεις είναι πεζά λατινικά, χωρίς ποσό ή διεύθυνση', Object.values(TOOL_SOURCES).every(w => /^[a-z][a-z0-9_]{1,23}$/.test(w)))
ok('άγνωστη λέξη δεν είναι πηγή', toolSource('kako') === null && toolSource('') === null && toolSource(null) === null && toolSource('apodosi') === 'apodosi')
ok('το γεγονός έχει όνομα που δέχεται η βάση', /^[a-z0-9_]{3,48}$/.test(PRODUCT_EVENTS.tool_arrived))

// Υπολογιστής χωρίς πεδίο ενοικίου δεν κουβαλά ποσό, ό,τι κι αν του δοθεί.
ok('δάνειο, αγορά, ανακαίνιση και ρεύμα κουβαλούν μόνο την πηγή', (['/ypologismos-stegastikou-daneiou', '/exoda-agoras-akinitou', '/ypologismos-ekptosis-anakainisis', '/sygkrisi-timologion-revmatos', '/ypologismos-enfia'] as ToolPath[])
  .every(p => !continuation(Q(toolRentSignupHref(p, 750))).includes('enoikio')))

// ── Η ΔΙΕΥΘΥΝΣΗ ΠΡΟΣ ΤΑ ΕΞΩ ─────────────────────────────────────────────────
{
  const href = withToolSource('/signup', '/ypologismos-stegastikou-daneiou')
  ok('χωρίς πεδία: η συνέχεια είναι ο πίνακας με την πηγή', continuation(Q(href)) === '/dashboard?src=daneio')
  const tagged = withSignupEntry(href, 'calculator')
  ok('το σημείο εισόδου δεν χαλά την πηγή', signupEntry(tagged.slice(tagged.indexOf('?'))) === 'calculator' && continuation(Q(tagged)) === '/dashboard?src=daneio')
  ok('σύνδεση ↔ εγγραφή και Google κρατούν την πηγή', P(carried(Q(tagged)).slice(1)).get('next') === '/dashboard?src=daneio')
  const en = localHref('en', tagged)
  ok('η αγγλική εγγραφή κρατά την ίδια συνέχεια', en.startsWith('/en/signup?') && continuation(Q(en)) === '/dashboard?src=daneio')
  ok('ό,τι άλλο έχει ο σύνδεσμος μένει', Q(withToolSource('/signup?from=calculator', '/kathari-apodosi')).get('from') === 'calculator')
}
{
  const href = toolRentSignupHref('/ypologismos-forou-enoikion', 750)
  ok('με ενοίκιο: action, ποσό και πηγή στη συνέχεια', continuation(Q(href)) === '/dashboard?action=rent&enoikio=750&src=foros_enoikion')
  ok('χωρίς ενοίκιο: μόνο η πηγή', continuation(Q(toolRentSignupHref('/kathari-apodosi', null))) === '/dashboard?src=apodosi')
}
// Το παράδειγμα της σελίδας δεν είναι ακίνητο κανενός.
ok('το παράδειγμα δεν ταξιδεύει', continuation(Q(toolRentHref('/kathari-apodosi', '700', '700'))) === '/dashboard?src=apodosi')
ok('ό,τι έγραψε ο επισκέπτης ταξιδεύει', continuation(Q(toolRentHref('/kathari-apodosi', '1.250,50', '700'))) === '/dashboard?action=rent&enoikio=1250.5&src=apodosi')
for (const bad of ['', '   ', 'abc', '-5', '0', '1e9'])
  ok(`άκυρο ενοίκιο «${bad}»: μόνο η πηγή`, continuation(Q(toolRentHref('/anaprosarmogi-enoikiou', bad, '800'))) === '/dashboard?src=anaprosarmogi')
ok('κενό πεδίο ή ακίνητο που δεν μισθώνεται (null): μόνο η πηγή', continuation(Q(toolRentHref('/symplirosi-e2', null, '600'))) === '/dashboard?src=e2')

// Ο ΕΝΦΙΑ κρατά τα πεδία του και παίρνει την πηγή.
{
  const plain = withToolSource(enfiaSignupHref(ENFIA_SPEC), '/ypologismos-enfia')
  ok('ΕΝΦΙΑ με το παράδειγμα: μόνο η πηγή', continuation(Q(plain)) === '/dashboard?src=enfia')
  const typed = withToolSource(enfiaSignupHref({ ...ENFIA_SPEC, tm: '92' }), '/ypologismos-enfia')
  const next = continuation(Q(typed))
  ok('ΕΝΦΙΑ με δικά του πεδία: action, πεδίο και πηγή', next.startsWith('/dashboard?action=enfia&') && next.includes('tm=92') && next.endsWith('src=enfia'))
  const s = readLaunchShortcut(next.slice(next.indexOf('?')), '', known)
  ok('ο πίνακας διαβάζει την εκτίμηση ΕΝΦΙΑ και την πηγή', s.enfia !== null && s.enfia.inputs.sqm === 92 && s.src === 'enfia' && s.search === '')
}

// Ο διαμεσολαβητής που κλείνει την πόρτα προς τον πίνακα δεν πετά την πηγή.
ok('loginSearch κρατά την πηγή', P(loginSearch('/dashboard', '?src=revma&code=x').slice(1)).get('next') === '/dashboard?src=revma')

// ── Η ΔΙΕΥΘΥΝΣΗ ΠΡΟΣ ΤΑ ΜΕΣΑ ────────────────────────────────────────────────
ok('διαβάζεται μόνο λέξη του καταλόγου', readToolSource(P('src=apodosi')) === 'apodosi' && readToolSource(P('src=https://kako.gr')) === null && readToolSource(P('')) === null)
{
  const s = readLaunchShortcut('?action=rent&enoikio=750&src=foros_enoikion&utm_source=x', '', known)
  ok('ο πίνακας παίρνει ενοίκιο και πηγή', s.rent === 750 && s.src === 'foros_enoikion')
  ok('…και καθαρίζει τη διεύθυνση, κρατώντας τα ξένα', s.consumed && s.search === '?utm_source=x')
  const only = readLaunchShortcut('?src=agora', '', known)
  ok('σκέτη πηγή: διαβάζεται και καταναλώνεται', only.src === 'agora' && only.consumed && only.search === '' && only.rent === null && only.enfia === null && !only.scan)
  const bad = readLaunchShortcut('?src=%3Cscript%3E', '', known)
  ok('άγνωστη πηγή: δεν διαβάζεται και φεύγει από τη διεύθυνση', bad.src === null && bad.consumed && bad.search === '')
  const none = readLaunchShortcut('?utm_source=x', '', known)
  ok('χωρίς πηγή η διεύθυνση δεν αγγίζεται', none.src === null && !none.consumed)
}

// ── ΤΟ ΓΕΓΟΝΟΣ: ΜΟΝΟ ΛΕΞΕΙΣ ─────────────────────────────────────────────────
{
  const p = toolArrivedProps({ tool: 'apodosi', carried: 'rent', first: true })
  ok('το φορτίο: υπολογιστής, τι κουβάλησε, πρώτος λογαριασμός', JSON.stringify(p) === JSON.stringify({ tool: 'apodosi', carried: 'rent', first: true }))
  const q = toolArrivedProps({ tool: '600 ευρώ, Υμηττού 12', carried: 'x' as 'none', first: 1 as unknown as boolean })
  ok('ό,τι δεν είναι λέξη του καταλόγου δεν γράφεται', q.tool === 'other' && q.carried === 'none' && q.first === false)
}

// ── ΚΑΘΕ ΣΕΛΙΔΑ ΥΠΟΛΟΓΙΣΤΗ ΔΙΝΕΙ ΤΗΝ ΠΗΓΗ ΤΗΣ ────────────────────────────────
// Ο κώδικας των σελίδων διαβάζεται ως κείμενο: υπολογιστής που προστίθεται
// χωρίς πηγή ή χωρίς σημείο εισόδου κοκκινίζει εδώ.
const CALC: Record<string, string> = {
  '/ypologismos-forou-enoikion': 'RentTaxCalculator', '/kathari-apodosi': 'ApodosiCalculator',
  '/vraxyxronia-i-makroxronia': 'ShortVsLongCalculator', '/anaprosarmogi-enoikiou': 'AdjustCalculator', '/symplirosi-e2': 'E2Calculator',
}
for (const p of paths) {
  const page = readFileSync(`app${p}/page.tsx`, 'utf8')
  ok(`${p}: η πρόσκληση δηλώνει τον υπολογιστή της`, page.includes(`<ToolCta tool="${p}"`))
  ok(`${p}: το «Ξεκίνα» της κεφαλίδας γράφει από πού ήρθε`, page.includes('<PublicHeader current="ergaleia" entry="calculator" />'))
  ok(`${p}: και του υποσέλιδου`, page.includes('<PublicFooter entry="calculator" />'))
  const en = enPathFor(p)
  if (en) ok(`${en}: η αγγλική πρόσκληση δηλώνει τον ίδιο υπολογιστή`, readFileSync(`app${en}/view.tsx`, 'utf8').includes(`<ToolCta locale="en" tool="${p}"`))
  if (CALC[p]) {
    const src = readFileSync(`app${p}/${CALC[p]}.tsx`, 'utf8')
    ok(`${p}: ο υπολογιστής περνά το ενοίκιό του στο «Ξεκίνα»`, /<ToolCtaHref\.Provider value=\{localHref\(locale, toolRentHref\(PATH, [^)]*enoikio[^)]*, SPEC\.enoikio\)\)\}>\{cta\}<\/ToolCtaHref\.Provider>/.test(src))
  }
}
ok('ο ΕΝΦΙΑ περνά πεδία και πηγή', readFileSync('app/ypologismos-enfia/EnfiaCalculator.tsx', 'utf8').includes('withToolSource(enfiaSignupHref(v), PATH)'))
ok('η αγγλική σελίδα υπολογιστή γράφει το σημείο εισόδου', readFileSync('app/en/ToolPageEn.tsx', 'utf8').includes('entry="calculator"'))
ok('η συνέχεια επιτρέπει το κλειδί της πηγής', readFileSync('lib/auth/continuation.ts', 'utf8').includes(`RENT_KEY, TOOL_SRC_KEY]`) && TOOL_SRC_KEY === 'src')

console.log(`toolCarry: ${passed} passed, ${failed} failed`)
if (failed) { for (const f of fails) console.error('✗ ' + f); process.exit(1) }
