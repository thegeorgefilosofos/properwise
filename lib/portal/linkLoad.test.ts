// npx tsx lib/portal/linkLoad.test.ts
//
// ΤΙ ΦΥΛΑΓΕΤΑΙ. Οι τρεις σελίδες με κουπόνι (πύλη ενοικιαστή, στοιχεία
// διαμονής, πύλη λογιστή) ξεχωρίζουν «δεν βρέθηκε» από «δεν απάντησε» και
// στο δεύτερο δεν βεβαιώνουν τίποτα για τον σύνδεσμο. Ελέγχει και ότι κάθε
// σελίδα χρησιμοποιεί τα κοινά λόγια και έχει κουμπί που ξαναρωτά (στα
// αγγλικά, με το ίδιο κουμπί: `L ? L.retry : LINK_SAY.retry`).
import { readFileSync } from 'node:fs'
import { linkLoad, LINK_SAY, isRateLimited } from './linkLoad'

let pass = 0, fail = 0
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n) } }

// ── 1. Η ΑΠΑΝΤΗΣΗ ───────────────────────────────────────────────────────────
ok('δεδομένα: ισχύει', linkLoad({ data: { property: {} }, error: null }) === 'ok')
ok('κενό: δεν βρέθηκε', linkLoad({ data: null, error: null }) === 'notfound')
ok('σφάλμα: δεν ξέρουμε', linkLoad({ data: null, error: { message: 'TypeError: Failed to fetch' } }) === 'offline')
ok('σφάλμα με δεδομένα: πάλι δεν ξέρουμε', linkLoad({ data: { x: 1 }, error: { message: 'x' } }) === 'offline')
const metaFound = (d: unknown) => !!(d as { found?: boolean } | null)?.found
ok('portal_meta found:false: δεν βρέθηκε', linkLoad({ data: { found: false }, error: null }, metaFound) === 'notfound')
ok('portal_meta found:true: ισχύει', linkLoad({ data: { found: true }, error: null }, metaFound) === 'ok')

// ── 2. ΤΑ ΛΟΓΙΑ ─────────────────────────────────────────────────────────────
const words = Object.values(LINK_SAY).join(' ')
ok('καμία διαβεβαίωση ότι ο σύνδεσμος είναι εντάξει', !/εντάξει|δεν έχει πρόβλημα|είναι μια χαρά/u.test(words))
ok('το σφάλμα δεν ζητά νέο σύνδεσμο', !/νέο σύνδεσμο|ενημερωμένο/u.test(LINK_SAY.offlineBody))
for (const [k, v] of Object.entries(LINK_SAY)) {
  ok(`${k}: χωρίς «&», «→» ή κόμμα πριν από «και»`, !/[&→]|,\s*(και|κι)(?!\p{L})/u.test(v))
}

// ── 3. ΟΙ ΤΡΕΙΣ ΣΕΛΙΔΕΣ ─────────────────────────────────────────────────────
for (const page of ['app/portal/[token]/page.tsx', 'app/checkin/[token]/page.tsx', 'app/accountant/[token]/page.tsx']) {
  const src = readFileSync(page, 'utf8')
  ok(`${page}: δεν λέει ότι ο σύνδεσμος είναι εντάξει`, !/σύνδεσμός σου είναι εντάξει|σύνδεσμος δεν έχει πρόβλημα/u.test(src))
  ok(`${page}: κοινά λόγια σφάλματος`, src.includes('LINK_SAY.offlineBody') && src.includes('LINK_SAY.notFoundTitle'))
  ok(`${page}: κουμπί που ξαναρωτά`, /onClick=\{\(\) => setTries\(t => t \+ 1\)\}>\{(?:L \? L\.retry : )?LINK_SAY\.retry\}/.test(src))
}

// ── 4. ΤΟ ΟΡΙΟ ΡΥΘΜΟΥ ΤΗΣ ΠΥΛΗΣ ΛΟΓΙΣΤΗ (20261211100000) ─────────────────────
// Η `get_accountant_data` απαντά `{ rate_limited: true }` όταν ο σύνδεσμος
// ανοίχτηκε πολλές φορές σε λίγο χρόνο. Δεν είναι δεδομένα: χωρίς αυτόν τον
// έλεγχο η σελίδα θα το διάβαζε ως κατάσταση χωρίς ακίνητα και θα έδειχνε
// μηδενικά έσοδα αντί για «ξανά σε λίγο».
ok('όριο: αναγνωρίζεται', isRateLimited({ rate_limited: true }))
ok('όριο: δεδομένα δεν είναι όριο', !isRateLimited({ owner: 'Α', year: 2025, properties: [] }))
ok('όριο: κενό δεν είναι όριο', !isRateLimited(null))
ok('όριο: rate_limited:false δεν είναι όριο', !isRateLimited({ rate_limited: false }))
ok('όριο: η φράση δεν λέει ότι ο σύνδεσμος ανακλήθηκε', !/ανακλ|έληξε|λήξει/u.test(LINK_SAY.limitedTitle + ' ' + LINK_SAY.limitedBody))
ok('όριο: ουδέτερη φωνή, χωρίς σου ή μου', !/(?<!\p{L})(σου|μου|σας)(?!\p{L})/u.test(LINK_SAY.limitedTitle + ' ' + LINK_SAY.limitedBody))
{
  const src = readFileSync('app/accountant/[token]/page.tsx', 'utf8')
  ok('πύλη λογιστή: ελέγχει το όριο πριν διαβάσει δεδομένα', /isRateLimited\(res\.data\)/.test(src))
  ok('πύλη λογιστή: δείχνει τα λόγια του ορίου', src.includes('LINK_SAY.limitedTitle') && src.includes('LINK_SAY.limitedBody'))
}

console.log(`linkLoad: ✓ ${pass} · ✗ ${fail}`)
if (fail) process.exit(1)
