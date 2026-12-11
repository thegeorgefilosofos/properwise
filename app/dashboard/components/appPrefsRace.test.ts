// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΑΝΑΓΝΩΣΗ ΣΕ ΠΤΗΣΗ ΔΕΝ ΣΚΕΠΑΖΕΙ ΝΕΟΤΕΡΗ ΑΠΟΘΗΚΕΥΣΗ (useAppPreferences.ts)
// ─────────────────────────────────────────────────────────────────────────
// Η Επισκόπηση ζητά τις προτιμήσεις του λογαριασμού· όσο η απάντηση ταξιδεύει,
// ο χρήστης αλλάζει τον ορίζοντα στις Ρυθμίσεις. Η παλιά απάντηση έφτανε
// ΜΕΤΑ και έγραφε από πάνω την κρυφή μνήμη (και, στην πρώτη μεταφορά από το
// ακίνητο, τον λογαριασμό) με την παλιά τιμή.
// ═══════════════════════════════════════════════════════════════════════════
import { readAccountPrefs, saveAccountPrefs, resetAccountPrefs, DEFAULT_PREFERENCES } from './useAppPreferences'

let passed = 0, failed = 0
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; console.log('  ✗ ' + name) } }

function fakeClient(meta: Record<string, unknown> | null) {
  let release: () => void = () => {}
  const gate = new Promise<void>(r => { release = r })
  const writes: unknown[] = []
  const db = {
    auth: {
      getUser: async () => { await gate; return { data: { user: { id: 'u1', user_metadata: meta ? { app_prefs: meta } : {} } }, error: null } },
      updateUser: async (u: { data: { app_prefs: unknown } }) => { writes.push(u.data.app_prefs); return { data: {}, error: null } },
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
  }
  return { db: db as never, release, writes }
}

async function main() {
  // 1. Ανάγνωση σε πτήση, αποθήκευση 30, η ανάγνωση φέρνει 90: μένει το 30.
  resetAccountPrefs()
  {
    const { db, release, writes } = fakeClient({ agendaHorizonDays: 90, confirmBeforeDelete: true })
    const reading = readAccountPrefs(db, null)
    await saveAccountPrefs(db, { ...DEFAULT_PREFERENCES, agendaHorizonDays: 30 })
    release()
    const got = await reading
    ok('η παλιά ανάγνωση δεν σκεπάζει τη νέα αποθήκευση', got.agendaHorizonDays === 30)
    const again = await readAccountPrefs(db, null)
    ok('η κρυφή μνήμη κρατά τη νέα τιμή', again.agendaHorizonDays === 30)
    ok('γράφτηκε μόνο η αποθήκευση', writes.length === 1)
  }
  // 2. Η αποσύνδεση αδειάζει την κρυφή μνήμη: ο επόμενος λογαριασμός δεν βλέπει του προηγούμενου.
  resetAccountPrefs()
  {
    const { db, release } = fakeClient({ agendaHorizonDays: 180, confirmBeforeDelete: false })
    release()
    ok('πρώτος λογαριασμός: 180', (await readAccountPrefs(db, null)).agendaHorizonDays === 180)
    resetAccountPrefs()
    const other = fakeClient({ agendaHorizonDays: 60, confirmBeforeDelete: true }); other.release()
    ok('μετά την αποσύνδεση ο άλλος λογαριασμός: 60', (await readAccountPrefs(other.db, null)).agendaHorizonDays === 60)
  }
  console.log(`appPrefsRace: ${passed} ✓ · ${failed} ✗`)
  if (failed) process.exit(1)
}
void main()
