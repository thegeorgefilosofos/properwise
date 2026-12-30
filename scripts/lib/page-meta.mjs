// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΜΕΤΑΔΕΔΟΜΕΝΑ ΚΑΘΕ ΣΕΛΙΔΑΣ ΤΟΥ ΧΑΡΤΗ, ΟΠΩΣ ΒΓΑΙΝΟΥΝ
// ─────────────────────────────────────────────────────────────────────────
// Τα διαβάζουν ο guard-meta-description (μήκος) και ο guard-serp-width
// (πλάτος): μία ανάγνωση, ώστε οι δύο φύλακες να κρίνουν το ίδιο κείμενο.
//
// Για κάθε διεύθυνση του app/sitemap.ts φορτώνεται το app<διαδρομή>/page.tsx (ή
// layout.tsx, view.tsx, frame.tsx) και διαβάζεται το `metadata` ή καλείται το
// `generateMetadata`, όπως ο Next. Μέσω tsx και όχι με regex: οι τίτλοι και οι
// περιγραφές χτίζονται από σταθερές και μια regex θα μετρούσε το `${…}`.
// ═══════════════════════════════════════════════════════════════════════════
import { writeFileSync, unlinkSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const probe = String.raw`
// Το ρολόι αλλάζει ΠΡΙΝ φορτωθεί οποιαδήποτε σελίδα: τίτλοι με το έτος
// υπολογίζονται και κατά τη φόρτωση.
const DAY = process.env.PAGE_META_TODAY
if (DAY) {
  const Real = Date
  const shift = new Real(DAY + 'T10:00:00Z').getTime() - Real.now()
  globalThis.Date = class extends Real {
    constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(Real.now() + shift) }
    static now() { return Real.now() + shift }
  } as any
}
const { existsSync, readdirSync } = await import('node:fs')
const sm: any = await import('../app/sitemap')
const { SITE } = await import('../lib/core/site')
const { monthViewEn }: any = await import('../app/en/tax-deadlines/months')
const sitemap = (sm.default?.default ?? sm.default) as () => { url: string }[]
const text = (t: any): string | null => typeof t === 'string' ? t : typeof t?.absolute === 'string' ? t.absolute : typeof t?.default === 'string' ? t.default : null
const out: any[] = []
for (const row of sitemap()) {
  const path = row.url.slice(SITE.length) || '/'
  let dir = path === '/' ? 'app' : 'app' + path
  // ΔΥΝΑΜΙΚΗ ΔΙΑΔΡΟΜΗ (29/10/2026): /prothesmies/2026-10 ζει στο
  // app/prothesmies/[mina]/. Η περιγραφή βγαίνει με την παράμετρο της σελίδας.
  let params: Record<string, string> = {}
  if (!existsSync(dir)) {
    const parent = dir.slice(0, dir.lastIndexOf('/'))
    const dyn = existsSync(parent) ? readdirSync(parent).find(n => /^\[[a-z]+\]$/.test(n)) : undefined
    if (dyn) { params = { [dyn.slice(1, -1)]: dir.slice(dir.lastIndexOf('/') + 1) }; dir = parent + '/' + dyn }
  }
  let file: string | null = null
  let desc: string | null = null, title: string | null = null, ogTitle: string | null = null, ogDesc: string | null = null
  // Οι αγγλικές σελίδες: view.tsx και frame.tsx (app/en/[[...slug]]/page.tsx).
  for (const f of [dir + '/page.tsx', dir + '/layout.tsx', dir + '/view.tsx', dir + '/frame.tsx']) {
    if (!existsSync(f)) continue
    const m = await import('../' + f)
    const md = m.metadata ?? (typeof m.generateMetadata === 'function'
      ? await m.generateMetadata({ params: Promise.resolve(params), searchParams: Promise.resolve({}) })
      : null)
    if (md && typeof md.description === 'string') {
      file = f; desc = md.description; title = text(md.title)
      ogTitle = text(md.openGraph?.title); ogDesc = md.openGraph?.description ?? null
      break
    }
  }
  // Οι αγγλικοί μήνες δεν έχουν φάκελο: τους βγάζει ο κανόνας του app/en/tax-deadlines/months.tsx.
  const month = desc === null ? monthViewEn(path) : undefined
  if (month) {
    const md = month.generateMetadata()
    file = 'app/en/tax-deadlines/months.tsx'; desc = md.description; title = text(md.title)
    ogTitle = text(md.openGraph?.title); ogDesc = md.openGraph?.description ?? null
  }
  out.push({ path, file, title, desc, ogTitle, ogDesc })
}
process.stdout.write(JSON.stringify(out))
`

/**
 * Οι γραμμές { path, file, title, desc, ogTitle, ogDesc } του χάρτη. Με `today`
 * (ΕΕΕΕ-ΜΜ-ΗΗ) όπως θα βγουν εκείνη την ημέρα. Σε αποτυχία ή άδειο χάρτη ο
 * φύλακας κοκκινίζει: δεν έλεγξε τίποτα.
 */
export function readPageMeta(today = '') {
  const tmp = `scripts/__page-meta-probe-${process.pid}.mts`
  let rows, sfalma = null
  try {
    writeFileSync(tmp, probe)
    rows = JSON.parse(execFileSync('npx', ['--yes', 'tsx', tmp], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024,
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', PAGE_META_TODAY: today },
    }))
  } catch (e) { sfalma = e }
  // Εξω από το `finally`: το process.exit μέσα στο `catch` θα το προσπερνούσε και το αρχείο θα έμενε.
  try { unlinkSync(tmp) } catch {}
  if (sfalma) {
    console.error('✗ τα μεταδεδομένα των σελίδων δεν διαβάζονται:\n' + (sfalma.stderr || sfalma.message))
    process.exit(1)
  }
  if (!Array.isArray(rows) || rows.length < 10) {
    console.error(`✗ ο χάρτης έδωσε ${rows?.length ?? 0} σελίδες· ο φύλακας δεν έχει τι να μετρήσει`)
    process.exit(1)
  }
  return rows
}

/** Η γραμμή του πεδίου στην πηγή, για να πάει κανείς κατευθείαν εκεί. */
export function lineOf(file, field = 'description') {
  if (!file) return 1
  const own = field === 'title' ? /\b(?:title\s*:|TITLE\b.*=|titleOf\b.*=)/ : /\bdescription\s*:|\bconst DESC\b/
  const i = readFileSync(file, 'utf8').split('\n').findIndex(l => own.test(l))
  return i < 0 ? 1 : i + 1
}
