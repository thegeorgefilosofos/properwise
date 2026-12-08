// ═══════════════════════════════════════════════════════════════════════════
// Ε2β: ΠΟΤΕ ΦΥΛΑΓΕΤΑΙ ΚΑΙ ΠΟΤΕ ΣΒΗΝΕΤΑΙ ΤΟ ΚΛΕΙΔΙ myDATA (7/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη 7/12/2026 (PR #690): το κλειδί φυλάσσεται κρυπτογραφημένο
// στο Vault (20261207130000) ώστε την «Άντληση από myDATA» να είναι ένα πάτημα. Εδώ ζει μόνο
// η ΑΠΟΦΑΣΗ, χωρίς δίκτυο και χωρίς βάση:
//   · νέο κλειδί φυλάγεται μόνο αφού η ΑΑΔΕ το δεχτεί (απάντησε 200: `keyAccepted`)·
//   · φυλαγμένο κλειδί που η ΑΑΔΕ απορρίπτει σβήνεται αμέσως·
//   · ΑΑΔΕ εκτός λειτουργίας: τίποτα δεν αλλάζει.
// Οι επιστροφές έχουν μόνο κωδικούς· το κλειδί μένει στο `creds`, που δεν
// βγαίνει ποτέ από τη συνάρτηση άκρου.
// ═══════════════════════════════════════════════════════════════════════════
import { KEY_RE, USER_RE, type Credentials, type RunResult } from './mydataEngine.ts'
import { classifyHttp, parseRequestedDoc } from './mydata.ts'

export type CredsSource =
  | { kind: 'body'; creds: Credentials }
  | { kind: 'stored' }
  | { kind: 'bad'; reason: 'bad_user' | 'bad_key_shape' }

/** Από το σώμα της κλήσης: όνομα και κλειδί, ή τίποτα (τότε το φυλαγμένο). */
export function credsFromBody(body: Record<string, unknown>): CredsSource {
  const aadeUserId = String(body.aadeUserId ?? '').trim()
  const k = String(body.key ?? '').trim()
  if (!aadeUserId && !k) return { kind: 'stored' }
  if (!USER_RE.test(aadeUserId)) return { kind: 'bad', reason: 'bad_user' }
  if (!KEY_RE.test(k)) return { kind: 'bad', reason: 'bad_key_shape' }
  return { kind: 'body', creds: { aadeUserId, key: k } }
}

/**
 * Μετά την άντληση: φύλαξε, σβήσε ή άφησε. `reason` για την οθόνη.
 * Νέο κλειδί φυλάγεται ΜΟΝΟ αν η ΑΑΔΕ απάντησε 200 με αυτό (`keyAccepted`). Το
 * `ok` δεν αρκεί: ο κινητήρας το δίνει και σε 429, 5xx ή δίκτυο (ζωντανή δοκιμή
 * 8/12/2026), όπου δεν ξέρουμε αν το κλειδί ισχύει.
 */
export function afterRun(r: Pick<RunResult, 'ok' | 'reason' | 'keyAccepted'>, source: 'body' | 'stored'): { store: boolean; drop: boolean; reason?: string } {
  if (r.reason === 'auth') return source === 'stored' ? { store: false, drop: true, reason: 'key_rejected' } : { store: false, drop: false }
  return { store: source === 'body' && r.ok && r.keyAccepted === true, drop: false }
}

/** Ο έλεγχος σύνδεσης: ισχύει το κλειδί; Μόνο κωδικοί, ποτέ σώμα της ΑΑΔΕ. */
export type ProbeVerdict = { ok: true } | { ok: false; reason: 'auth' | 'rate' | 'down'; retryAt?: string }

/**
 * Η απάντηση της ΑΑΔΕ στο `probeUrl` (ένα αίτημα, ΜΑΡΚ στο ανώτατο, χωρίς ΑΦΜ
 * πελάτη). Ζωντανή δοκιμή 8/12/2026 στο mydataapidev: σωστό κλειδί → 200 με
 * άδειο RequestedDoc· λάθος κλειδί → 403 κενό· λάθος όνομα → 401· όριο → 429
 * με Retry-After. `status` null: δεν απάντησε (δίκτυο, χρόνος).
 */
export function probeVerdict(status: number | null, body: string, retryAfter: string | null, now: Date): ProbeVerdict {
  if (status === null) return { ok: false, reason: 'down' }
  const v = classifyHttp(status, body)
  if (v.code === 'auth') return { ok: false, reason: 'auth' }
  if (v.code === 'rate') {
    const sec = retryAfter !== null && /^\d{1,6}$/.test(retryAfter.trim()) ? Number(retryAfter.trim()) : null
    return sec === null ? { ok: false, reason: 'rate' } : { ok: false, reason: 'rate', retryAt: new Date(now.getTime() + sec * 1000).toISOString() }
  }
  if (v.code === 'ok' && parseRequestedDoc(body).ok) return { ok: true }
  return { ok: false, reason: 'down' }
}

// ── ΤΟ ΔΙΚΟ ΜΑΣ ΟΡΙΟ ΣΤΟΝ ΕΛΕΓΧΟ ΣΥΝΔΕΣΗΣ (απόφαση ιδιοκτήτη 8/12/2026) ──────────
// Η ΑΑΔΕ φρενάρει ανά κλειδί, όχι ανά δικό μας χρήστη: χωρίς όριο εδώ ο έλεγχος
// θα έλεγχε κλεμμένα κλειδιά. Η μέτρηση ζει στη βάση (`mydata_test_gate`,
// 20261208100000)· τα νούμερα ζουν ΜΟΝΟ εδώ και πάνε σε αυτήν ως ορίσματα.
// Μετρά κάθε δοκιμή, ακόμη και την αποτυχημένη· η άρνηση δεν μετρά.
export const TEST_MAX_PER_HOUR = 5
export const TEST_MAX_NAMES_PER_DAY = 3

/**
 * Τι φυλάγεται για το όνομα χρήστη της ΑΑΔΕ: sha256 αλατισμένο με τον χρήστη μας,
 * 64 δεκαεξαδικά. Ποτέ το ίδιο το όνομα, ποτέ το κλειδί.
 */
export async function testNameHash(user: string, aadeUserId: string): Promise<string> {
  const bytes = new TextEncoder().encode(`mydata-test:${user}:${aadeUserId.trim()}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

/** Η απάντηση της πύλης: περνά, ή `rate_local` με την ώρα που ελευθερώνεται θέση. */
export type GateVerdict = { ok: true } | { ok: false; reason: 'rate_local'; retryAt?: string }

export function gateVerdict(data: unknown): GateVerdict {
  const d = (data && typeof data === 'object' ? data : {}) as { allowed?: unknown; retry_at?: unknown }
  if (d.allowed === true) return { ok: true }
  // Ό,τι δεν είναι ρητό «allowed: true» κλείνει: μέτρο ασφαλείας, όχι ευγένεια.
  const t = typeof d.retry_at === 'string' ? new Date(d.retry_at) : null
  return t && Number.isFinite(t.getTime()) ? { ok: false, reason: 'rate_local', retryAt: t.toISOString() } : { ok: false, reason: 'rate_local' }
}
