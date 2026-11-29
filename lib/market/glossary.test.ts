// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΛΙΜΑΚΑ ΤΟΥ ⓘ «ΜΕΤΑ ΤΟΝ ΦΟΡΟ» ΒΓΑΙΝΕΙ ΑΠΟ ΤΑ ΚΛΙΜΑΚΙΑ, ΟΧΙ ΑΠΟ ΤΟ ΧΕΡΙ
// ─────────────────────────────────────────────────────────────────────────
// Το `after_tax_yield` έγραφε «15% έως 12.000€, 25% στα 12.000–24.000€…» με το
// χέρι (αξιολόγηση «πιο απλό», 29/11/2026, εύρημα ψηφίου). Την πρώτη φορά που
// αλλάζει ο νόμος, τα κλιμάκια του lib/billing/greekTax θα άλλαζαν και η
// εξήγηση της Απόδοσης θα έμενε στην παλιά κλίμακα. Εδώ κλειδώνεται ότι το
// κείμενο περιέχει ΑΚΡΙΒΩΣ την πρόταση της `bracketsSentence` και κανένα
// χειρόγραφο κλιμάκιο.
// ═══════════════════════════════════════════════════════════════════════════
import { GLOSSARY } from './glossary'
import { bracketsSentence } from '@/lib/facts/taxLimits'
import { RENTAL_TAX_BRACKETS_2026 } from '@/lib/billing/greekTax'

let passed = 0, failed = 0
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

const text = GLOSSARY.after_tax_yield
const sentence = bracketsSentence(RENTAL_TAX_BRACKETS_2026)

ok('το ⓘ «Μετά τον φόρο» περιέχει την κλίμακα όπως τη γράφει η bracketsSentence', text.includes(`με κλίμακα ${sentence}.`))
ok('κανένα χειρόγραφο διάστημα «12.000–24.000€»', !/\d\.\d{3}\s*[–-]\s*\d/.test(text))
// Η πρόταση δεν είναι κενή και λέει κάθε συντελεστή της κλίμακας.
ok('η κλίμακα έχει όλα τα κλιμάκια', RENTAL_TAX_BRACKETS_2026.every(b => sentence.includes(`${Math.round(b.rate * 100)}`)))

console.log(`market/glossary.test.ts: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
