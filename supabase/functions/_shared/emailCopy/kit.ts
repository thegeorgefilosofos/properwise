// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΚΟΙΝΑ ΕΡΓΑΛΕΙΑ ΤΩΝ ΚΕΙΜΕΝΩΝ: ΣΥΝΔΕΣΜΟΙ, ΔΙΑΦΥΓΗ, ΑΡΙΘΜΟΙ, ΡΗΤΡΕΣ, ΠΡΟΣΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Ό,τι μοιράζονται τα δεκαέξι προγράμματα του καταλόγου (emailCopy.ts): ο
// σύνδεσμος του πίνακα, η διαφυγή κειμένου, ο πληθυντικός, οι ρήτρες
// κλεισίματος, το σχήμα μιας επιστολής και η έκπτωση που θέλει κωδικό.
// ═══════════════════════════════════════════════════════════════════════════
import { p, PACKAGE_NAME, type PackageId, type Personal } from '../emailTemplates.ts'
import { APP_URL } from '../site.ts'

export const app = (c: Personal) => c.appUrl || APP_URL
export const dash = (c: Personal) => `${app(c)}/dashboard`
export const esc = (v: unknown) => String(v ?? '').replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch] || ch))
/** Για τιμή μέσα σε χαρακτηριστικό (href="…"): διαφεύγουν και τα εισαγωγικά. */
export const escAttr = (v: unknown) => esc(v).replace(/"/g, '&quot;').replace(/'/g, '&#39;')
/**
 * Σύνδεσμος ΜΟΝΟ μέσα στην εφαρμογή: διαδρομή `/…` (όχι `//…`) γίνεται
 * διεύθυνση της εφαρμογής, πλήρης διεύθυνση περνά μόνο αν είναι ήδη της
 * εφαρμογής. Οτιδήποτε άλλο δίνει κενό και η γραμμή μένει απλό κείμενο.
 */
export const inAppLink = (c: Personal, href: unknown): string => {
  const h = String(href ?? '').trim()
  if (/^\/(?!\/)/.test(h)) return `${app(c)}${h}`
  return h.startsWith(`${app(c)}/`) ? h : ''
}
export const has = (n: unknown): n is number => typeof n === 'number' && isFinite(n) && n > 0
export const plural = (n: number, one: string, many: string) => `${n.toLocaleString('el-GR')} ${n === 1 ? one : many}`

// Τυποποιημένες, ομοιογενείς ρήτρες κλεισίματος (μία φωνή σε όλο το catalog).
/** Το όνομα του πακέτου αν το πεδίο κρατά ΠΑΚΕΤΟ· τύπος προφίλ δεν αρκεί. */
export const packageName = (v: unknown): string => {
  const k = String(v ?? '');
  return k in PACKAGE_NAME ? PACKAGE_NAME[k as PackageId] : '';
};

export const NOTE = {
  reply: 'Απάντησε σε αυτό το μήνυμα. Το διαβάζουμε.',
  dataOwn: 'Τα δεδομένα σου είναι δικά σου.',
  ahead: 'Ένα λεπτό τώρα σε γλιτώνει από τρέξιμο αργότερα.',
  official: 'Κάθε έγγραφο φέρει αριθμό και κωδικό QR επαλήθευσης.',
  autolog: 'Η καταχώρηση έγινε αυτόματα. Δεν χρειάζεται να κάνεις κάτι.',
  aade: 'Ενημερωτικά, με επίσημες πηγές. Οριστικοποίησε με τον λογιστή σου ή στο myAADE.',
  cancel: 'Ακύρωση όποτε θες, χωρίς δεσμεύσεις.',
  legal: 'Ενημερωτικά. Για την τελική εφαρμογή, επιβεβαίωσε με τον λογιστή ή τον νομικό σου σύμβουλο.',
}

type Out = { subject: string; html: string }
// `null` = «δεν στέλνεται»: μια προσφορά χωρίς έκπτωση που να εφαρμόζεται.
export type CopyFn = (c: Personal) => Out | null

// ── ΕΚΠΤΩΣΗ ΧΩΡΙΣ ΚΩΔΙΚΟ ΔΕΝ ΥΠΑΡΧΕΙ ──────────────────────────────────────
// Οι εποχικές επιστολές μπαίνουν στην ουρά για κάθε χρήστη με παραμέτρους
// {name, plan}, χωρίς ποσοστό. Η επιστολή έπεφτε τότε σε καρφωμένο 40% ή 30%,
// με κουμπί «Κλείσε το 40%» προς το ταμπλό, όπου καμία έκπτωση δεν υπήρχε.
// Τώρα η έκπτωση γράφεται μόνο όταν δοθούν ΚΑΙ ποσοστό ΚΑΙ κωδικός· αλλιώς η
// επιστολή που ζει μόνο για την έκπτωση δεν στέλνεται και όποια έχει κάτι
// άλλο να πει το λέει χωρίς νούμερο.
export const offer = (c: Personal): { pct: number; code: string } | null => {
  const code = String(c.discountCode ?? '').trim()
  return has(c.discountPct) && code ? { pct: c.discountPct, code: esc(code) } : null
}
export const codeLine = (o: { code: string }) => p(`Γράψε τον κωδικό <b>${o.code}</b> στο ταμείο και η έκπτωση εφαρμόζεται στη χρέωση.`)
