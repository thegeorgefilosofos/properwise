// npx tsx lib/seo/llms.test.ts
import { llmsText } from './llms'
import { PUBLIC_TOOLS } from '../core/publicTools'
import { GUIDES, LISTED_GUIDES } from '../../app/odigos/guides'
import { PLANS, PLAN_ORDER } from '../billing/plans'
import { siteUrl } from '../core/site'
import { BRAND_ABOUT, BRAND_ALT_NAMES } from './organization'
import { MCP_TOOLS } from '../../app/nea/entries'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.error('✗ ' + name) } }

const t = llmsText()
ok('αρχίζει με τον τίτλο της σύμβασης', t.startsWith('# PROPERWISE\n'))
ok('έχει περίληψη σε blockquote', /\n> .+\n/.test(t))
for (const tool of PUBLIC_TOOLS) ok(`εργαλείο ${tool.href}`, t.includes(`(${siteUrl(tool.href)})`))
for (const g of LISTED_GUIDES) ok(`οδηγός ${g.href}`, t.includes(`[${g.title}](${siteUrl(g.href)})`))
// Ο οδηγός εκτός καταλόγου (`unlisted`, app/odigos/guides.ts) δεν παίρνει σύνδεσμο ούτε εδώ.
for (const g of GUIDES.filter(x => x.unlisted)) ok(`χωρίς τον οδηγό εκτός καταλόγου ${g.href}`, !t.includes(siteUrl(g.href)))
for (const id of PLAN_ORDER) ok(`πακέτο ${id}`, t.includes(`- ${PLANS[id].name}:`))
// ΟΧΙ «ΔΩΡΕΑΝ» ΔΙΠΛΑ ΣΕ ΤΙΜΗ ΠΑΚΕΤΟΥ (12/11/2026): η γραμμή του πακέτου
// χωρίς τιμή λέει ό,τι η αρχική, «0€ τον μήνα, χωρίς συνδρομή».
const planLines = t.split('\n').filter(l => PLAN_ORDER.some(id => l.startsWith(`- ${PLANS[id].name}:`)))
ok('καμία γραμμή πακέτου δεν γράφει «δωρεάν»', planLines.length === PLAN_ORDER.length && planLines.every(l => !/δωρεάν/i.test(l)))
ok('το πακέτο χωρίς τιμή: «0€ τον μήνα, χωρίς συνδρομή»', t.includes(`- ${PLANS.free.name}: 0€ τον μήνα, χωρίς συνδρομή,`))
ok('η σελίδα των λογιστών', t.includes(siteUrl('/logistes')))
ok('χωρίς «βοηθό» για τη Νόα', !/βοηθ/i.test(t))
ok('χωρίς «&» ή «→»', !/[&→]/.test(t))
ok('χωρίς κόμμα πριν από «και»', !/,\s*(και|κι)(?!\p{L})/u.test(t))
// ΟΙ ΓΡΑΦΕΣ ΤΟΥ ΟΝΟΜΑΤΟΣ από την ίδια λίστα με το `alternateName` του σχήματος.
ok('οι γραφές του ονόματος, όλες', BRAND_ALT_NAMES.every(n => t.includes(n)))

// ΓΙΑ ΕΜΑΣ ΚΑΙ MCP (22/12/2026): η οντότητα και ο διακομιστής, με την επιφύλαξη.
ok('η ενότητα «Για εμάς» με την πρόταση ταυτότητας', t.includes('## Για εμάς\n') && t.includes(`- ${BRAND_ABOUT.el}`))
ok('η σελίδα για τον Τύπο', t.includes(siteUrl('/typos')))
const mcp = t.slice(t.indexOf('## MCP'), t.indexOf('\n## ', t.indexOf('## MCP') + 1))
ok('η ενότητα του MCP με τη διεύθυνση', mcp.includes(siteUrl('/api/mcp')))
ok('το MCP «μόνο ανάγνωσης» και «χωρίς λογαριασμό»', /μόνο ανάγνωσης/.test(mcp) && /χωρίς λογαριασμό/.test(mcp))
ok(`το MCP με τα ${MCP_TOOLS.length} εργαλεία`, mcp.includes(`- ${MCP_TOOLS.length} εργαλεία`))
ok('το «πρώτο» μόνο με «απ’ όσο γνωρίζουμε»', /πρώτ/.test(mcp) && mcp.split('\n').filter(l => /πρώτ/.test(l)).every(l => /απ’ όσο γνωρίζουμε/.test(l)))
ok('κάθε «πρώτ» του αρχείου έχει την επιφύλαξη', t.split('\n').filter(l => /πρώτη ελληνική|first Greek/i.test(l)).every(l => /όσο γνωρίζουμε|as far as we know/.test(l)))

console.log(fail ? `✗ llms: ${fail} απέτυχαν από ${pass + fail}` : `✓ llms: ${pass} έλεγχοι πέρασαν`)
if (fail) process.exit(1)
