// ═══════════════════════════════════════════════════════════════════════════
// Η ΦΩΝΗ ΔΕΝ ΓΡΑΦΕΙ ΤΙΠΟΤΑ ΧΩΡΙΣ ΑΓΓΙΓΜΑ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΓΙΝΟΤΑΝ (έλεγχος, 10/12/2026). Στη φωνή και στα ελεύθερα χέρια η ενέργεια
// της Νόας εκτελούνταν μόλις τελείωνε η εκφώνηση της απάντησης και το κουμπί
// της κρυβόταν. Μια λάθος ακουσμένη φράση έγραφε δαπάνη, σήμαινε ενοίκιο
// πληρωμένο, πρόσθετε εκκρεμότητα, ραντεβού ή επαφή, χωρίς κανένα πάτημα.
//
// ΤΙ ΚΡΙΝΕΤΑΙ. Ενέργεια που γράφει, όταν έρχεται από τη φωνή:
//   · δεν φτάνει στη βάση χωρίς επιβεβαίωση,
//   · κρατά το κουμπί της στο μήνυμα,
//   · λέει τη μία γραμμή «Χρειάζεται επιβεβαίωση στην οθόνη.»,
//   · με «Επιβεβαίωση» γράφεται, με «Ακύρωση» δεν γράφεται.
// Η πλοήγηση ([[go:]]) δεν γράφει τίποτα και μένει αυτόματη.
//
// ΧΩΡΙΣ ΠΕΡΙΗΓΗΤΗ. Το hook αποδίδεται μία φορά με το react-dom/server, ώστε να
// δώσει τους χειριστές του· μετά καλείται το `ask` όπως από την υπαγόρευση. Η
// ενέργεια περνά από το ΠΡΑΓΜΑΤΙΚΟ `runAction` (useAssistantActions) με
// ψεύτικο πελάτη βάσης που καταγράφει κάθε πρόσβαση.
//
// Τρέξε: npx tsx app/dashboard/components/assistant/useAssistantChat.test.ts
// ═══════════════════════════════════════════════════════════════════════════
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { useAssistantChat as buildChat } from './useAssistantChat'
import { useAssistantActions as buildActions } from './useAssistantActions'
import { confirmOnScreen } from '@/lib/assistant/identity'
import type { Msg } from './model'

let passed = 0, failed = 0
const fails: string[] = []
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; fails.push(name) } }

type ChatArgs = Parameters<typeof buildChat>[0]
type ActArgs = Parameters<typeof buildActions>[0]
type Chat = ReturnType<typeof buildChat>

// ── Η φωνή της συσκευής: ό,τι εκφωνείται γράφεται εδώ ──────────────────────
const spoken: string[] = []
class FakeUtterance { text: string; lang = ''; rate = 1; pitch = 1; voice: unknown = null
  onstart?: () => void; onend?: () => void; onerror?: () => void
  constructor(t: string) { this.text = t } }
const g = globalThis as unknown as Record<string, unknown>
g.SpeechSynthesisUtterance = FakeUtterance
g.window = {
  speechSynthesis: {
    speaking: false, onvoiceschanged: null,
    getVoices: () => [], cancel: () => {},
    speak: (u: FakeUtterance) => { spoken.push(u.text); u.onstart?.(); u.onend?.() },
  },
}

/** Ψεύτικος πελάτης βάσης: κάθε ιδιότητα που ζητείται γράφεται στο `touched`. */
function spySupabase(touched: string[]) {
  const chain: unknown = new Proxy(function () { /* κλήση */ }, {
    get(_t, prop) {
      if (prop === 'then') return undefined
      if (prop === 'auth') return { getSession: async () => ({ data: { session: null } }) }
      touched.push(String(prop))
      return chain
    },
    apply() { return chain },
  })
  return chain as ActArgs['supabase']
}

/** Η απάντηση του μοντέλου, όπως τη δίνει το /api/anthropic. */
function modelSays(text: string) {
  g.fetch = async () => new Response(JSON.stringify({ content: [{ type: 'text', text }] }), { status: 200 })
}

function harness() {
  const touched: string[] = []        // ό,τι ζήτησε η ενέργεια από τη βάση
  const chatTouched: string[] = []    // η μέτρηση της ερώτησης, χωριστά
  let msgs: Msg[] = []
  let consumed = new Set<number>()
  const nav: string[] = []
  const setMsgs = ((u: Msg[] | ((m: Msg[]) => Msg[])) => { msgs = typeof u === 'function' ? u(msgs) : u }) as ActArgs['setMsgs']
  const noop = (() => {}) as never
  const actions = buildActions({
    onScan: () => {}, onNavigate: (t: string) => { nav.push(t) }, onAddProperty: () => {},
    setFeedbackOpen: noop, setOpen: noop, clientsLite: [], contactsLite: [], setMsgs,
    pendingDoc: null, busy: false, setBusy: noop, propertyId: 'prop-1', userId: 'u1',
    setReconcile: noop, setPendingDoc: noop, setCtxStr: noop, loadContext: async () => {},
    supabase: spySupabase(touched), openBills: [], openRent: [], setClientsStr: noop,
    prefs: { memory: true, compare: false, formal: false },
  })
  const args = {
    listeningRef: { current: false }, setInput: noop, setOpen: noop, setQuota: noop, busy: false,
    setErr: noop, setErrDetail: noop, setLimitMsg: noop, assistantLocked: false, setMsgs,
    get msgs() { return msgs }, setBusy: noop, supabase: spySupabase(chatTouched),
    prefs: { formal: false, memory: false }, ctxStr: '', allPropsContext: '', insightsStr: '',
    marketStr: '', clientsStr: '', techStr: '', clientsLite: [], contactsLite: [], pricingStr: '',
    memories: [], planBrief: '', canNavigate: undefined, setMemories: noop, userId: 'u1',
    runAction: actions.runAction, answeredRef: { current: 0 }, nudgedRef: { current: true },
    setPendingDoc: noop, askRef: { current: null }, propertyId: 'prop-1',
    setConsumedActions: ((u: Set<number> | ((s: Set<number>) => Set<number>)) => { consumed = typeof u === 'function' ? u(consumed) : u }),
  } as unknown as ChatArgs
  let chat: Chat | null = null
  function Probe() { chat = buildChat(args); return null }
  renderToStaticMarkup(createElement(Probe))
  return { chat: chat! as Chat, touched, nav, msgs: () => msgs, consumed: () => consumed }
}

const settle = () => new Promise(r => setTimeout(r, 30))
const wroteToStore = (t: string[]) => t.includes('from') || t.includes('rpc')

async function main() {
  // ── Δαπάνη από τη φωνή: καμία εγγραφή χωρίς επιβεβαίωση ───────────────────
  {
    spoken.length = 0
    modelSays('Υδραυλικός, 80 €. [[expense: Υδραυλικός | 80]]')
    const h = harness()
    await h.chat.ask('γράψε δαπάνη υδραυλικός 80 ευρώ', true)
    await settle()
    ok(`η δαπάνη από τη φωνή ΔΕΝ φτάνει στη βάση χωρίς επιβεβαίωση (άγγιξε: ${h.touched.slice(0, 4).join(',')})`, !wroteToStore(h.touched))
    const last = h.msgs().at(-1)
    ok('το μήνυμα κρατά το κουμπί της δαπάνης', last?.action?.type === 'expense')
    ok(`η Νόα λέει «${confirmOnScreen()}» (ειπώθηκαν: ${JSON.stringify(spoken)})`, spoken.some(s => s.includes(confirmOnScreen())))
    // Ακύρωση: τίποτα δεν γράφεται.
    if (typeof h.chat.settlePending === 'function') {
      h.chat.settlePending(false)
      await settle()
      ok('με «Ακύρωση» η δαπάνη δεν γράφεται', !wroteToStore(h.touched))
    } else ok('υπάρχει χειριστής επιβεβαίωσης/ακύρωσης', false)
  }

  // ── Επιβεβαίωση: η δαπάνη γράφεται μία φορά και το κουμπί σβήνει ────────
  {
    modelSays('Υδραυλικός, 80 €. [[expense: Υδραυλικός | 80]]')
    const h = harness()
    await h.chat.ask('γράψε δαπάνη υδραυλικός 80 ευρώ', true)
    await settle()
    if (typeof h.chat.settlePending === 'function') {
      h.chat.settlePending(true)
      await settle()
      ok('με «Επιβεβαίωση» η δαπάνη φτάνει στη βάση', wroteToStore(h.touched))
      const idx = h.msgs().findIndex(m => m.action?.type === 'expense')
      ok('με «Επιβεβαίωση» το κουμπί του μηνύματος σβήνει (καμία δεύτερη εγγραφή)', idx >= 0 && h.consumed().has(idx))
    } else ok('υπάρχει χειριστής επιβεβαίωσης/ακύρωσης', false)
  }

  // ── Γραπτή ερώτηση: το κουμπί μένει, τίποτα δεν τρέχει μόνο του ───────────
  {
    modelSays('Υδραυλικός, 80 €. [[expense: Υδραυλικός | 80]]')
    const h = harness()
    await h.chat.ask('γράψε δαπάνη υδραυλικός 80 ευρώ', false)
    await settle()
    ok('γραπτά: η δαπάνη δεν γράφεται χωρίς πάτημα', !wroteToStore(h.touched))
    ok('γραπτά: το κουμπί μένει', h.msgs().at(-1)?.action?.type === 'expense')
  }

  // ── Πλοήγηση από τη φωνή: δεν γράφει, μένει αυτόματη ──────────────────────
  {
    spoken.length = 0
    modelSays('Ανοίγω τα οικονομικά. [[go:finances]]')
    const h = harness()
    await h.chat.ask('άνοιξε τα οικονομικά', true)
    await settle()
    ok('η πλοήγηση από τη φωνή γίνεται αυτόματα', h.nav.join() === 'finances')
    ok('η πλοήγηση δεν ζητά επιβεβαίωση', !spoken.some(s => s.includes(confirmOnScreen())))
    ok('η πλοήγηση δεν αγγίζει τη βάση', !wroteToStore(h.touched))
  }

  console.log(`\nuseAssistantChat (επιβεβαίωση στη φωνή), ${passed} passed, ${failed} failed`)
  if (failed) { console.log('FAILED:\n' + fails.map(f => '  ✗ ' + f).join('\n')); process.exit(1) }
  console.log('όλα πέρασαν')
}

void main()
