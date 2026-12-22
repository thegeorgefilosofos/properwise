// npx tsx lib/legal/corrections.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΑ ΔΙΟΡΘΩΣΗ ΒΛΕΠΕΙ Ο ΧΡΗΣΤΗΣ ΚΑΙ Η ΒΑΣΗ ΛΕΕΙ ΤΟ ΙΔΙΟ
// ─────────────────────────────────────────────────────────────────────────
// Η βάση αποφασίζει ποιες διορθώσεις αφορούν τον χρήστη (private.correction_concerns,
// δοκιμασμένη σε πραγματικό Postgres στο scripts/db/corrections-probe.sql). Εδώ:
//   · η οθόνη δείχνει μία τη φορά, την πιο πρόσφατη, όχι όσες έκλεισε·
//   · οι περιοχές του κώδικα είναι ακριβώς οι περιοχές του περιορισμού της βάσης·
//   · κάθε περιοχή κρίνεται στη βάση από το στοιχείο που λέει ο κώδικας.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync, readdirSync } from 'node:fs'
import {
  AREAS, LIABILITY_LINE, nextCorrection, captionText, sourceOf, withSourceEn, type CorrectionRow,
} from './corrections'

let pass = 0, fail = 0
const CORRECTION_AREAS = Object.keys(AREAS) as (keyof typeof AREAS)[]
const eq = (name: string, got: unknown, want: unknown) => {
  const g = JSON.stringify(got), w = JSON.stringify(want)
  if (g === w) pass++; else { fail++; console.error(`✗ ${name}\n   got  ${g}\n   want ${w}`) }
}

const row = (id: string, at: string, area: CorrectionRow['area'] = 'enfia'): CorrectionRow => ({
  id, published_at: at, area, summary_el: 'Περίληψη.', summary_en: 'Summary.', source: 'ΦΕΚ', source_en: null, source_url: null,
})

// ── Μία τη φορά, η νεότερη πρώτη ────────────────────────────────────────────
const a = row('a', '2026-12-01T10:00:00Z')
const b = row('b', '2026-12-20T10:00:00Z')
const c = row('c', '2026-12-10T10:00:00Z')
eq('η νεότερη πρώτη, όποια σειρά κι αν φέρει η βάση', nextCorrection([a, b, c], new Set())?.id, 'b')
eq('όσες έκλεισε δεν ξαναφαίνονται', nextCorrection([a, b, c], new Set(['b']))?.id, 'c')
eq('όλες κλειστές: τίποτα', nextCorrection([a, b, c], new Set(['a', 'b', 'c'])), null)
eq('χωρίς διορθώσεις: τίποτα', nextCorrection([], new Set()), null)
eq('γραμμή με άγνωστη περιοχή αγνοείται', nextCorrection([{ ...b, area: 'other' as never }, a], new Set())?.id, 'a')
eq('γραμμή χωρίς περίληψη αγνοείται', nextCorrection([{ ...b, summary_el: '  ' }, a], new Set())?.id, 'a')
eq('σύνδεσμος πηγής μόνο https', nextCorrection([{ ...b, source_url: 'javascript:alert(1)' }], new Set())?.source_url, null)
eq('σύνδεσμος https μένει', nextCorrection([{ ...b, source_url: 'https://www.aade.gr/x' }], new Set())?.source_url, 'https://www.aade.gr/x')

// ── Ετικέτα για κάθε περιοχή, στις δύο γλώσσες ──────────────────────────────
for (const area of CORRECTION_AREAS) {
  eq(`ετικέτα ${area}`, !!AREAS[area].el && !!AREAS[area].en, true)
}
eq('ΕΝΦΙΑ με κεφαλαία', AREAS.enfia.el, 'ΕΝΦΙΑ')

// ── Η πρόταση ευθύνης αυτούσια (απόφαση ιδιοκτήτη) ──────────────────────────
eq('η πρόταση ευθύνης, ελληνικά', LIABILITY_LINE.el,
  'Κάθε ποσό είναι εκτίμηση με την πηγή του. Αν βρεθεί λάθος δικό μας, το διορθώνουμε και σε ειδοποιούμε. Ισχύει πάντα το εκκαθαριστικό της ΑΑΔΕ.')

// ── Η πηγή στα αγγλικά, με επιστροφή στην ελληνική ─────────────────────────
eq('αγγλική πηγή όταν υπάρχει', sourceOf({ ...a, source_en: 'Law 4223/2013' }, 'en'), 'Law 4223/2013')
eq('χωρίς αγγλική: η ελληνική', sourceOf({ ...a, source_en: null }, 'en'), 'ΦΕΚ')
eq('κενή αγγλική: η ελληνική', sourceOf({ ...a, source_en: '  ' }, 'en'), 'ΦΕΚ')
eq('στα ελληνικά πάντα η ελληνική', sourceOf({ ...a, source_en: 'Law' }, 'el'), 'ΦΕΚ')
eq('η αγγλική πηγή από τον πίνακα, ανά γραμμή', withSourceEn([a, b], [{ id: 'b', source_en: 'Law 1/2026' }]).map(r => r.source_en), [null, 'Law 1/2026'])
eq('χωρίς απάντηση του πίνακα: καμία αγγλική πηγή', withSourceEn([a], null).map(r => r.source_en), [null])

// ── Η λεζάντα: «σε ειδοποιούμε» μαζί, καμία μοναχική λέξη στο τέλος ─────────
const capEl = captionText(LIABILITY_LINE.el)
eq('«σε ειδοποιούμε» δεν χωρίζεται', capEl.includes('σε\u00A0ειδοποιούμε'), true)
eq('η τελευταία λέξη δεν μένει μόνη', capEl.endsWith('της\u00A0ΑΑΔΕ.'), true)
eq('κατά τα άλλα ίδια λέξη προς λέξη', capEl.replace(/\u00A0/g, ' '), LIABILITY_LINE.el)
eq('αγγλικά: η τελευταία λέξη μαζί με την προηγούμενη', captionText(LIABILITY_LINE.en).endsWith('always\u00A0prevails.'), true)

// ── Ο κώδικας και η βάση λένε τις ίδιες περιοχές ────────────────────────────
const dir = 'supabase/migrations'
const files = readdirSync(dir).filter(f => f.endsWith('.sql')).sort().reverse()
const latestWith = (text: string): string => {
  const f = files.find(x => readFileSync(`${dir}/${x}`, 'utf8').includes(text))
  if (!f) { fail++; console.error(`✗ καμία μετάβαση δεν περιέχει «${text}»`); return '' }
  return readFileSync(`${dir}/${f}`, 'utf8')
}
const table = latestWith('create table if not exists public.corrections')
const check = /constraint corrections_area_check check \(area in \(([^)]*)\)\)/.exec(table)?.[1] ?? ''
eq('ο περιορισμός της βάσης έχει ακριβώς τις περιοχές του κώδικα',
  check.split(',').map(s => s.trim().replace(/'/g, '')).sort(), [...CORRECTION_AREAS].sort())

const fnHead = 'create or replace function private.correction_concerns'
const fnSql = latestWith(fnHead)
const body = fnSql.slice(fnSql.indexOf(fnHead), fnSql.indexOf('$$;', fnSql.indexOf(fnHead)))
/** Το στοιχείο που ψάχνει η βάση για κάθε είδος ανάγκης. */
const MARK: Record<string, RegExp> = {
  everyone: /then true/,
  property: /public\.user_properties/,
  rental: /public\.tenants/,
  short_term: /'short_term'/,
  loan: /public\.loans/,
}
for (const area of CORRECTION_AREAS) {
  const need = AREAS[area].needs
  // Ο κλάδος της περιοχής: από το `when` που την αναφέρει ως το επόμενο `when` ή `else`.
  const at = body.search(new RegExp(`when[^\\n]*'${area}'`))
  const rest = at < 0 ? '' : body.slice(at)
  const branch = rest.slice(0, Math.max(0, rest.slice(4).search(/\n\s*(when|else)\b/) + 4) || rest.length)
  eq(`${area}: η βάση κρίνει με «${need}»`, at >= 0 && MARK[need].test(branch), true)
}

console.log(`corrections — ${pass} passed, ${fail} failed`)
if (fail) process.exit(1)
