// ═══════════════════════════════════════════════════════════════════════════
// Ε2β: ΠΟΤΕ ΦΥΛΑΓΕΤΑΙ ΚΑΙ ΠΟΤΕ ΣΒΗΝΕΤΑΙ ΤΟ ΚΛΕΙΔΙ myDATA (7/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη 7/12/2026 (PR #690): το κλειδί φυλάσσεται κρυπτογραφημένο
// στο Vault (20261207130000) ώστε την «Άντληση από myDATA» να είναι ένα πάτημα. Εδώ ζει μόνο
// η ΑΠΟΦΑΣΗ, χωρίς δίκτυο και χωρίς βάση:
//   · νέο κλειδί φυλάγεται μόνο αφού η ΑΑΔΕ το δεχτεί (καμία σύνδεση 401)·
//   · φυλαγμένο κλειδί που η ΑΑΔΕ απορρίπτει σβήνεται αμέσως·
//   · ΑΑΔΕ εκτός λειτουργίας: τίποτα δεν αλλάζει.
// Οι επιστροφές έχουν μόνο κωδικούς· το κλειδί μένει στο `creds`, που δεν
// βγαίνει ποτέ από τη συνάρτηση άκρου.
// ═══════════════════════════════════════════════════════════════════════════
import { KEY_RE, USER_RE, type Credentials, type RunResult } from './mydataEngine.ts'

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

/** Μετά την άντληση: φύλαξε, σβήσε ή άφησε. `reason` για την οθόνη. */
export function afterRun(r: Pick<RunResult, 'ok' | 'reason'>, source: 'body' | 'stored'): { store: boolean; drop: boolean; reason?: string } {
  if (r.reason === 'auth') return source === 'stored' ? { store: false, drop: true, reason: 'key_rejected' } : { store: false, drop: false }
  return { store: source === 'body' && r.ok, drop: false }
}
