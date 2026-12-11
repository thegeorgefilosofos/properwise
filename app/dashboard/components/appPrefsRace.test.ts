// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΑΝΑΓΝΩΣΗ ΣΕ ΠΤΗΣΗ ΔΕΝ ΣΚΕΠΑΖΕΙ ΝΕΟΤΕΡΗ ΑΠΟΘΗΚΕΥΣΗ (useAppPreferences.ts)
// ─────────────────────────────────────────────────────────────────────────
// Η Επισκόπηση ζητά τις προτιμήσεις του λογαριασμού· όσο η απάντηση ταξιδεύει,
// ο χρήστης αλλάζει τον ορίζοντα στις Ρυθμίσεις. Η παλιά απάντηση έφτανε
// ΜΕΤΑ και έγραφε από πάνω την κρυφή μνήμη (και, στην πρώτη μεταφορά από το
// ακίνητο, τον λογαριασμό) με την παλιά τιμή.
// ═══════════════════════════════════════════════════════════════════════════
import { readAccountPrefs, saveAccountPrefs, resetAccountPrefs, onAccountPrefs, DEFAULT_PREFERENCES, type AppPreferences } from './useAppPreferences'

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

// Πελάτης με ελεγχόμενες εγγραφές: κάθε updateUser περιμένει το δικό του «άφες»,
// μπορεί να αποτύχει και μετρά πόσες τρέχουν ταυτόχρονα. Με `old` η ενότητα
// του ακινήτου υπάρχει (πρώτη μεταφορά στον λογαριασμό).
function gatedClient(meta: Record<string, unknown> | null, opts: { fail?: boolean; old?: Record<string, unknown> } = {}) {
  const writes: unknown[] = []
  const pending: Array<() => void> = []
  let running = 0, maxRunning = 0
  const row = { select: () => row, eq: () => row, maybeSingle: async () => ({ data: opts.old ? { data: opts.old } : null, error: null }) }
  const db = {
    from: () => row,
    auth: {
      getUser: async () => ({ data: { user: { id: 'u1', user_metadata: meta ? { app_prefs: meta } : {} } }, error: null }),
      updateUser: async (u: { data: { app_prefs: unknown } }) => {
        running++; maxRunning = Math.max(maxRunning, running)
        await new Promise<void>(r => pending.push(r))
        running--
        writes.push(u.data.app_prefs)
        return opts.fail ? { data: {}, error: { message: 'δίκτυο' } } : { data: {}, error: null }
      },
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
  }
  const tick = () => new Promise(r => setTimeout(r, 0))
  // Αφήνει την παλαιότερη εγγραφή σε αναμονή, αφού δώσει χρόνο να ξεκινήσει.
  const releaseNext = async () => { for (let i = 0; i < 20 && !pending.length; i++) await tick(); pending.shift()?.(); await tick() }
  return { db: db as never, writes, releaseNext, max: () => maxRunning, waiting: () => pending.length }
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
  // 3. Αποτυχημένη εγγραφή: κρυφή μνήμη και ακροατές γυρίζουν στην τελευταία
  //    τιμή που γράφτηκε (αξιολόγηση #746, 11/12/2026).
  resetAccountPrefs()
  {
    const c = gatedClient({ agendaHorizonDays: 90, confirmBeforeDelete: true }, { fail: true })
    await readAccountPrefs(c.db, null)
    const heard: number[] = []
    const off = onAccountPrefs((p: AppPreferences) => heard.push(p.agendaHorizonDays))
    const saving = saveAccountPrefs(c.db, { ...DEFAULT_PREFERENCES, agendaHorizonDays: 30 })
    await c.releaseNext()
    ok('η αποτυχία επιστρέφει false', (await saving) === false)
    ok('η κρυφή μνήμη γυρίζει στο 90', (await readAccountPrefs(c.db, null)).agendaHorizonDays === 90)
    ok('οι ακροατές άκουσαν 30 και μετά 90', heard.join() === '30,90')
    off()
  }
  // 4. Δύο αποθηκεύσεις: ποτέ δύο εγγραφές μαζί, η τελευταία γράφεται τελευταία.
  resetAccountPrefs()
  {
    const c = gatedClient({ agendaHorizonDays: 90, confirmBeforeDelete: true })
    await readAccountPrefs(c.db, null)
    const a = saveAccountPrefs(c.db, { ...DEFAULT_PREFERENCES, agendaHorizonDays: 30 })
    const b = saveAccountPrefs(c.db, { ...DEFAULT_PREFERENCES, agendaHorizonDays: 180 })
    await c.releaseNext(); await c.releaseNext()
    await Promise.all([a, b])
    ok('ποτέ δύο εγγραφές ταυτόχρονα', c.max() === 1)
    ok('η τελευταία εγγραφή είναι η νεότερη τιμή', (c.writes[c.writes.length - 1] as AppPreferences).agendaHorizonDays === 180)
  }
  // 5. Η μεταφορά από το ακίνητο και μια αποθήκευση την ίδια στιγμή: η
  //    αποθήκευση γράφεται τελευταία, όχι η παλιά τιμή του ακινήτου.
  resetAccountPrefs()
  {
    const c = gatedClient(null, { old: { agendaHorizonDays: 60, confirmBeforeDelete: true } })
    const reading = readAccountPrefs(c.db, 'p1')
    for (let i = 0; i < 20 && !c.waiting(); i++) await new Promise(r => setTimeout(r, 0))
    const saving = saveAccountPrefs(c.db, { ...DEFAULT_PREFERENCES, agendaHorizonDays: 365 })
    await c.releaseNext(); await c.releaseNext()
    await Promise.all([reading, saving])
    ok('ποτέ δύο εγγραφές ταυτόχρονα (μεταφορά και αποθήκευση)', c.max() === 1)
    ok('τελευταία γράφεται η αποθήκευση', (c.writes[c.writes.length - 1] as AppPreferences).agendaHorizonDays === 365)
    ok('η κρυφή μνήμη κρατά την αποθήκευση', (await readAccountPrefs(c.db, 'p1')).agendaHorizonDays === 365)
  }
  console.log(`appPrefsRace: ${passed} ✓ · ${failed} ✗`)
  if (failed) process.exit(1)
}
void main()
