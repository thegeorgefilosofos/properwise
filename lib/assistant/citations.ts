// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΠΗΓΕΣ ΜΙΑΣ ΑΠΑΝΤΗΣΗΣ, ΑΡΙΘΜΗΜΕΝΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο διακομιστής στέλνει τις πηγές που χρησιμοποίησε η Νόα (lib/assistant/tools.ts,
// noaLoop.ts). Εδώ γίνονται ετικέτες [1], [2] … με τη σειρά που ήρθαν, χωρίς
// διπλές. Ο νόμος ανοίγει την επίσημη πηγή του μητρώου ισχύος (το `href` που
// έβαλε το cite_law)· η εγγραφή του χρήστη ανοίγει το φύλλο της· όπου υπάρχει,
// ο οδηγός ή ο υπολογιστής του properwise.gr για το ίδιο θέμα.
//
// ΚΑΝΕΝΑΣ ΣΥΝΔΕΣΜΟΣ ΧΩΡΙΣ ΕΛΕΓΧΟ. Μόνο https ή εσωτερική διαδρομή· τίποτα άλλο
// δεν αποδίδεται ως σύνδεσμος, ούτε αν έρθει από τον διακομιστή.
//
// Ελαφρύ σκόπιμα: το διαβάζει η οθόνη, οπότε δεν φέρνει το μητρώο ισχύος.
// ═══════════════════════════════════════════════════════════════════════════
import type { NoaSource } from '@/app/dashboard/components/assistant/NoaSources'

export interface Citation {
  /** Ο αριθμός της ετικέτας, από το 1. */
  n: number
  source: NoaSource
  /** Πού ανοίγει η ετικέτα· `null` όταν ανοίγει φύλλο ή τίποτα. */
  href: string | null
  /** Εξω από το properwise.gr: νέα καρτέλα. */
  external: boolean
  /** Ο οδηγός ή ο υπολογιστής του properwise.gr για το ίδιο θέμα. */
  guide: string | null
  /** Εγγραφή του χρήστη με πεδία: ανοίγει το φύλλο της. */
  sheet: boolean
}

/** Ο κανόνας του μητρώου ισχύος → ο οδηγός του properwise.gr που τον εξηγεί. */
export const LAW_GUIDE: Readonly<Record<string, string>> = {
  'rental-brackets': '/odigos/forologia-enoikion-2026',
  'income-tax-instalments': '/odigos/forologikes-prothesmies-idioktiton',
  'enfia-coefficients': '/odigos/pos-ypologizetai-o-enfia',
  'enfia-thresholds': '/odigos/pos-ypologizetai-o-enfia',
  'enfia-relief-criteria': '/odigos/pos-ypologizetai-o-enfia',
  'enfia-instalments': '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko',
  'climate-levy': '/odigos/airbnb-takk-2026',
  'str-registry': '/odigos/vraxyxronia-ama-prodiagrafes-2026',
  'str-freeze': '/odigos/vraxyxronia-ama-prodiagrafes-2026',
  'rent-adjustment-cap': '/odigos/plafon-3-emporikes-misthoseis-2026',
  'renovation-39b': '/odigos/ekptosi-forou-anakainisis',
  'spiti-mou-3': '/odigos/spiti-mou-3-ti-allazei',
  'lease-return-order': '/odigos/o-enoikiastis-den-plironei',
  'civil-lease': '/odigos/eggyisi-enoikiou',
  'building-charges': '/odigos/koinoxrista-polykatoikias',
  'rent-rebate': '/odigos/epistrofi-enoikiou',
  'local-development-levy': '/odigos/telos-topikis-anaptyxis',
  'guide-lease-pol1162': '/odigos/dilosi-misthosis-taxisnet',
  'lease-declaration': '/odigos/dilosi-misthosis-taxisnet',
  'info-declaration-fine': '/odigos/dilosi-misthosis-taxisnet',
  'property-register-e9': '/odigos/e9-dilosi-stoixeion-akiniton',
  'e9-corrections-2014-2026': '/odigos/diorthosi-e9',
  'zone-prices': '/odigos/timi-zonis-antikeimeniki-axia',
  'inheritance-gift-tax': '/odigos/klironomia-akinitou',
  'inheritance-renunciation': '/odigos/klironomia-akinitou',
  'transfer-tax': '/odigos/foros-metavivasis-agorastes-ektos-ee-2027',
  'presumptive-deduction': '/odigos/enoikio-meso-trapezas',
}

/** Το είδος της εγγραφής (πρόθεμα του id) → ο υπολογιστής ή η σελίδα του. */
const RECORD_GUIDE: Readonly<Record<string, string>> = {
  e9: '/ypologismos-enfia',
  renttax: '/ypologismos-forou-enoikion',
  deadlines: '/prothesmies',
  tax: '/prothesmies',
}

/** Μόνο https ή εσωτερική διαδρομή (όχι «//host»)· αλλιώς `null`. */
export function safeHref(v: unknown): string | null {
  if (typeof v !== 'string') return null
  if (/^https:\/\/[^\s/]+\.[^\s]+$/i.test(v)) return v
  if (/^\/(?!\/)[^\s]*$/.test(v)) return v
  return null
}

export const lawGuide = (id: string): string | null => LAW_GUIDE[id] ?? null
export const recordGuide = (id: string): string | null => RECORD_GUIDE[id.split(':')[0]] ?? null

/** Ο οδηγός της απάντησης: του πρώτου νόμου που έχει. Ένας, γιατί δύο ίδιες ετικέτες δίπλα δίπλα δεν λένε ποιος είναι ποιος. */
export function answerGuide(sources: readonly NoaSource[]): string | null {
  for (const s of sources) {
    const guide = s.kind === 'law' ? lawGuide(s.id.replace(/^law:/, '')) : null
    if (guide) return guide
  }
  return null
}

/** Οι πηγές ως αριθμημένες ετικέτες, με τη σειρά τους και χωρίς διπλές. */
export function numberCitations(sources: readonly NoaSource[]): Citation[] {
  const seen = new Set<string>()
  const out: Citation[] = []
  for (const s of sources) {
    if (seen.has(s.id)) continue
    seen.add(s.id)
    const law = s.kind === 'law'
    const guide = law ? lawGuide(s.id.replace(/^law:/, '')) : recordGuide(s.id)
    const sheet = !law && !!s.fields?.length
    const href = law ? safeHref(s.href) : sheet ? null : guide
    out.push({ n: out.length + 1, source: s, href, external: !!href && href.startsWith('https://'), guide, sheet })
  }
  return out
}
