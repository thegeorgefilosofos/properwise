// npx tsx app/dashboard/components/leaseReminders.test.ts
//
// ΟΙ ΔΥΟ ΔΗΛΩΣΕΙΣ ΤΗΣ ΜΙΣΘΩΣΗΣ ΦΤΑΝΟΥΝ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ (27/12/2026).
//
// Η «Δήλωση λύσης μίσθωσης στην ΑΑΔΕ» υπολογιζόταν και φαινόταν μόνο στην
// Επισκόπηση. Το email διαβάζει ΜΟΝΟ το `calendar_events`, οπότε ο ιδιοκτήτης
// που δεν άνοιγε την εφαρμογή δεν το μάθαινε ποτέ. Η δήλωση νέας μίσθωσης
// γραφόταν μόνο ως εκκρεμότητα, άρα και αυτή χωρίς email.
import { syncTenantSchedule } from './TabTenantHelpers'
import { afterTenantLeft, afterTenantDeleted } from './tenantSaved'
import { closeLeaseDeclaration, clearLeaseReminders } from './leaseReminders'
import { computeObligations, closedLeaseDecls } from './obligations'
import { buildAgenda } from '@/lib/home/agenda'
import { doneLabel, markDone } from '@/lib/home/markDone'
import { closableStatesWithError } from '@/lib/data/calendar'
import { athensDatePlus, athensToday } from '@/lib/core/time'
import { closedTaxRefs } from '@/lib/facts/deadlines'
import { deadlineItems } from '@/lib/calendar/deadlines'
import { reminderOccurrences } from '@/lib/calendar/recurrence'

let passed = 0, failed = 0
const fails: string[] = []
const ok = (n: string, c: boolean) => { if (c) passed++; else { failed++; fails.push(n) } }

type Row = Record<string, unknown>
/** Βάση στη μνήμη, ένας πίνακας ανά όνομα, με όσα φίλτρα καλεί το στρώμα δεδομένων. */
function memDb(seed: Record<string, Row[]> = {}) {
  const tables: Record<string, Row[]> = {}
  for (const [k, v] of Object.entries(seed)) tables[k] = v.map(r => ({ ...r }))
  let seq = 0
  const from = (name: string) => {
    const table = (tables[name] ??= [])
    let op: 'select' | 'insert' | 'update' | 'delete' = 'select'
    let payload: unknown = null
    let single = false, max = Infinity
    const f: ((r: Row) => boolean)[] = []
    const run = () => {
      if (op === 'insert') {
        const added = (Array.isArray(payload) ? payload : [payload]).map(r => ({ id: `n${++seq}`, ...(r as Row) }))
        table.push(...added)
        return { data: single ? added[0] : added, error: null }
      }
      const hit = table.filter(r => f.every(x => x(r)))
      if (op === 'update') hit.forEach(r => Object.assign(r, payload))
      if (op === 'delete') hit.forEach(r => table.splice(table.indexOf(r), 1))
      const out = hit.slice(0, max)
      return { data: single ? out[0] ?? null : out, error: null }
    }
    const q: Record<string, unknown> = {
      select: () => q, order: () => q,
      eq: (c: string, v: unknown) => { f.push(r => r[c] === v); return q },
      neq: (c: string, v: unknown) => { f.push(r => r[c] !== v); return q },
      in: (c: string, v: unknown[]) => { f.push(r => v.includes(r[c])); return q },
      like: (c: string, p: string) => { const re = new RegExp('^' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$'); f.push(r => re.test(String(r[c] ?? ''))); return q },
      limit: (n: number) => { max = n; return q },
      insert: (p: unknown) => { op = 'insert'; payload = p; return q },
      update: (p: unknown) => { op = 'update'; payload = p; return q },
      delete: () => { op = 'delete'; return q },
      single: () => { single = true; return q }, maybeSingle: () => { single = true; return q },
      then: (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => Promise.resolve(run()).then(res, rej),
    }
    return q
  }
  return { db: { from } as never, events: (tables.calendar_events ??= []), tasks: (tables.checklist_items ??= []), tables }
}

const day = (plus: number) => new Date(Date.now() + plus * 86_400_000).toISOString().slice(0, 10)
/** Η τελευταία ημέρα του επόμενου μήνα ή η πρώτη εργάσιμη μετά: ποτέ νωρίτερα. */
const endOfNext = (iso: string) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) + 1, 0)).toISOString().slice(0, 10)
const TERM = 'tenant:t1:lease_termination', DECL = 'tenant:t1:lease_decl'
const at = (rows: Row[], s: string) => rows.filter(r => r.source === s)

const leaver = { id: 't1', full_name: 'Μαρία', lease_start: '2025-01-01', lease_end: '2099-12-31', monthly_rent: 600, status: 'past', move_out_date: day(0) }
const starter = { id: 't1', full_name: 'Μαρία', lease_start: day(0), lease_end: '2099-12-31', monthly_rent: 600, status: 'active', move_out_date: null }

async function main() {
  // ── ΑΠΟΧΩΡΗΣΗ ΠΡΙΝ ΑΠΟ ΤΗ ΛΗΞΗ ────────────────────────────────────────────
  {
    const m = memDb()
    await syncTenantSchedule(m.db, leaver as never, 'p1', 'u1', 'save')
    const row = at(m.events, TERM)[0]
    ok('η λύση γράφεται στο ημερολόγιο', at(m.events, TERM).length === 1)
    ok('με τον τίτλο της Επισκόπησης', row?.title === 'Δήλωση λύσης μίσθωσης στην ΑΑΔΕ')
    ok('ανοιχτή, στο σωστό ακίνητο και χρήστη', row?.status === 'pending' && row?.property_id === 'p1' && row?.user_id === 'u1')
    ok('στο τέλος του επόμενου μήνα', String(row?.event_date) >= endOfNext(day(0)))
    // Ο,τι θα διάβαζε το email επτά ημέρες πριν.
    const d = String(row?.event_date ?? '')
    const week = d ? new Date(Date.parse(d) - 7 * 86_400_000).toISOString().slice(0, 10) : ''
    ok('το email των επτά ημερών τη βρίσκει', !!d && reminderOccurrences([row] as never, week, d).upcoming.some(e => e.event_date === d))

    await syncTenantSchedule(m.db, leaver as never, 'p1', 'u1', 'save')
    ok('δεύτερη αποθήκευση δεν διπλασιάζει', at(m.events, TERM).length === 1)

    await syncTenantSchedule(m.db, { ...leaver, move_out_date: day(62) } as never, 'p1', 'u1', 'save')
    ok('άλλη ημερομηνία αποχώρησης μετακινεί την εγγραφή', at(m.events, TERM).length === 1 && String(at(m.events, TERM)[0].event_date) > d)

    await syncTenantSchedule(m.db, { ...leaver, status: 'active', move_out_date: null } as never, 'p1', 'u1', 'save')
    ok('αναίρεση αποχώρησης τη σβήνει', at(m.events, TERM).length === 0)
  }
  {
    const m = memDb()
    await syncTenantSchedule(m.db, { ...leaver, move_out_date: '2025-06-10' } as never, 'p1', 'u1', 'save')
    ok('παλιά αποχώρηση: καμία εγγραφή, καμία υπενθύμιση', at(m.events, TERM).length === 0)
    await syncTenantSchedule(m.db, { ...leaver, lease_end: day(0) } as never, 'p1', 'u1', 'save')
    ok('αποχώρηση στη λήξη δεν είναι λύση', at(m.events, TERM).length === 0)
  }
  // ── ΤΟ ΕΝΟΙΚΙΟ ΤΟΥ ΕΝΟΙΚΙΑΣΤΗ ΠΟΥ ΕΦΥΓΕ ΔΕΝ ΥΠΕΝΘΥΜΙΖΕΤΑΙ ΠΙΑ (27/12/2026) ──
  // Η μηνιαία σειρά έμενε ανοιχτή για πάντα: email κάθε μήνα για άνθρωπο που έφυγε.
  {
    const ev = (id: string, source: string, event_date: string, extra: Row = {}) => ({ id, source, event_date, property_id: 'p1', user_id: 'u1', status: 'pending', recurring: false, ...extra })
    const series = { recurring: true, recurring_interval: 'monthly', recurrence_until: null }
    const seed = () => [
      ev('rent', 'tenant:t1:rent_due', '2026-01-05', series),
      ev('paidDay', 'tenant:t1:rent_due', '2026-08-05', { status: 'paid' }),
      ev('oldDay', 'tenant:t1:rent_due', '2026-05-05'),
      ev('end', 'tenant:t1:lease_end', '2027-12-31'), ev('e60', 'tenant:t1:lease_end_60', '2027-11-01'), ev('e30', 'tenant:t1:lease_end_30', '2027-12-01'),
      ev('cpi', 'tenant:t1:rent_adjust', '2026-03-01', { ...series, recurring_interval: 'annual' }),
      ev('otherCpi', 'tenant:t2:rent_adjust', '2026-03-01', { ...series, recurring_interval: 'annual' }),
      ev('otherTenant', 'tenant:t2:rent_due', '2026-01-05', series),
      ev('otherProp', 'tenant:t1:rent_due', '2026-01-05', { ...series, property_id: 'p2' }),
      ev('manual', 'manual', '2027-12-31', { title: 'Λήξη μίσθωσης' }),
    ]
    const mail = (rows: Row[], from: string, to: string) => reminderOccurrences(rows.filter(r => r.status === 'pending') as never[], from, to) as unknown as { upcoming: Row[]; overdue: Row[] }
    const check = (name: string, rows: Row[]) => {
      const id = (x: string) => rows.find(r => r.id === x)
      const mine = rows.filter(r => r.property_id === 'p1' && String(r.source).startsWith('tenant:t1:') && !String(r.source).endsWith('lease_termination'))
      ok(`${name}: κανένα ενοίκιο και καμία λήξη μετά την αποχώρηση`, mail(mine, '2026-07-16', '2028-12-31').upcoming.length === 0)
      ok(`${name}: τα ενοίκια πριν από την αποχώρηση μένουν στη σειρά`, mail([id('rent') ?? {}], '2026-01-01', '2026-07-15').upcoming.length === 7)
      ok(`${name}: η ανοιχτή ημέρα πριν από την αποχώρηση μένει ανοιχτή`, id('oldDay')?.status === 'pending')
      ok(`${name}: η πληρωμένη ημέρα δεν αγγίζεται`, id('paidDay')?.status === 'paid')
      ok(`${name}: η φετινή αναπροσαρμογή μένει, η επόμενη όχι`, mail([id('cpi') ?? {}], '2026-01-01', '2029-12-31').upcoming.length === 1 && mail([id('otherCpi') ?? {}], '2026-01-01', '2029-12-31').upcoming.length === 4)
      ok(`${name}: άλλος ενοικιαστής, άλλο ακίνητο και χειρόγραφο άθικτα`,
        id('otherTenant')?.recurrence_until === null && id('otherProp')?.recurrence_until === null && !!id('manual'))
    }
    const a = memDb({ calendar_events: seed() })
    await afterTenantLeft(a.db, { id: 't1', lease_end: '2027-12-31' }, '2026-07-15', 'p1', 'u1')
    check('αποχώρηση', a.events)
    const b = memDb({ calendar_events: seed() })
    await afterTenantDeleted(b.db, { id: 't1', move_out_date: '2026-07-15' }, 'p1', 'u1')
    check('διαγραφή', b.events)
    // Η επεξεργασία του παλιού ενοικιαστή δεν ξαναγεννά τις υπενθυμίσεις.
    await syncTenantSchedule(a.db, { ...leaver, lease_end: '2027-12-31', move_out_date: '2026-07-15' } as never, 'p1', 'u1', 'save')
    check('επεξεργασία μετά την αποχώρηση', a.events)
    ok('ούτε νέες εκκρεμότητες για μίσθωση που τελείωσε', a.tasks.length === 0)
    // «ΠΛΗΡΩΣΑ» ΣΤΗ ΒΑΣΗ ΤΗΣ ΣΕΙΡΑΣ, ΜΕΤΑ «ΑΠΟΧΩΡΗΣΕ», ΜΕΤΑ «ΑΝΑΙΡΕΣΗ». Η βάση κλείνει
    // με το δικό της status και η σειρά σωπαίνει· η αναίρεση την ξανάνοιγε ολόκληρη.
    {
      const m = memDb({ calendar_events: [ev('rent', 'tenant:t1:rent_due', '2026-07-05', { ...series, status: 'paid' }), ev('early', 'tenant:t1:rent_adjust', '2026-08-01', { ...series, status: 'paid', recurring_interval: 'annual' })] })
      ok('κλειστή σειρά: κανένα email όσο μένει κλειστή', mail(m.events, '2026-07-01', '2027-12-31').upcoming.length === 0)
      await afterTenantLeft(m.db, { id: 't1', lease_end: '2027-12-31' }, '2026-07-15', 'p1', 'u1')
      ok('η αποχώρηση δεν ξανανοίγει ό,τι πληρώθηκε', m.events.filter(e => e.id === 'rent' || e.id === 'early').every(e => e.status === 'paid'))
      for (const e of m.events) e.status = 'pending'
      const again = mail(m.events.filter(e => e.source !== TERM), '2026-07-01', '2027-12-31').upcoming.map(e => e.event_date)
      ok(`μετά την αναίρεση μένει μόνο ο μήνας πριν από την αποχώρηση: ${again.length}`, again.join() === '2026-07-05')
    }
    // Η ΑΠΟΦΑΣΗ ΑΝΑΝΕΩΣΗΣ ζει στις εκκρεμότητες και βγαίνει στο push.
    {
      const task = (id: string, template_id: string, due_date: string, extra: Row = {}) => ({ id, template_id, due_date, property_id: 'p1', user_id: 'u1', status: 'pending', calendar_event_id: null, ...extra })
      const K = 'tenant:t1:lease_renew'
      const run = async (tasks: Row[], events: Row[] = []) => {
        const m = memDb({ checklist_items: tasks, calendar_events: events })
        await afterTenantLeft(m.db, { id: 't1', lease_end: '2027-12-31' }, '2026-07-15', 'p1', 'u1')
        return m
      }
      const left = (m: { tasks: Row[] }) => m.tasks.map(t => t.id).join()
      ok('η απόφαση ανανέωσης φεύγει· άλλου ενοικιαστή, άλλου ακινήτου και άλλη εκκρεμότητα μένουν',
        left(await run([task('a', K, '2027-11-16'), task('b', 'tenant:t2:lease_renew', '2027-11-16'), task('c', K, '2027-11-16', { property_id: 'p2' }), task('d', '', '2027-11-16')])) === 'b,c,d')
      ok('κλειστή ή ως την αποχώρηση: μένει', left(await run([task('a', K, '2027-11-16', { status: 'done' })])) === 'a' && left(await run([task('a', K, '2026-07-15')])) === 'a')
      const linked = await run([task('a', K, '2027-11-16', { calendar_event_id: 'cal' })], [ev('cal', 'checklist', '2027-11-16'), ev('other', 'checklist', '2027-11-16')])
      ok('μαζί φεύγει το γεγονός που είναι δεμένο πάνω της, κανένα άλλο', !linked.events.some(e => e.id === 'cal') && linked.events.some(e => e.id === 'other'))
    }
    // Η ΕΓΓΥΗΣΗ ΟΦΕΙΛΕΤΑΙ: δεν σβήνεται, μετακινείται στην αποχώρηση.
    {
      const dep = async (out: string, extra: Row = {}, returned = false) => {
        const m = memDb({ calendar_events: [ev('dep', 'tenant:t1:deposit_return', '2099-12-31', extra), ev('dep2', 'tenant:t2:deposit_return', '2099-12-31')] })
        await afterTenantLeft(m.db, { id: 't1', lease_end: '2099-12-31', deposit_returned: returned }, out, 'p1', 'u1')
        ok('η εγγύηση άλλου ενοικιαστή δεν κουνιέται', m.events.find(e => e.id === 'dep2')?.event_date === '2099-12-31')
        return m.events.find(e => e.id === 'dep')?.event_date
      }
      const today = athensToday()
      ok('εγγύηση με αποχώρηση σήμερα: αύριο, ώστε το πρώτο email να μη λέει «ληξιπρόθεσμο»', await dep(today) === athensDatePlus(1))
      ok('εγγύηση με μελλοντική αποχώρηση: στην ημέρα της', await dep('2099-06-10') === '2099-06-10')
      ok('εγγύηση που επιστράφηκε ή έκλεισε: δεν κουνιέται', await dep(today, {}, true) === '2099-12-31' && await dep(today, { status: 'paid' }) === '2099-12-31')
      ok('αποχώρηση στο παρελθόν: αύριο, όχι στην παλιά λήξη', await dep('2025-06-10') === athensDatePlus(1))
      const del = memDb({ calendar_events: [ev('dep', 'tenant:t1:deposit_return', '2099-12-31')] })
      await afterTenantDeleted(del.db, { id: 't1' }, 'p1', 'u1')
      ok('διαγραφή: η εγγύηση μένει', del.events.length === 1)
    }
    // Διαγραφή τρέχοντος: ως σήμερα.
    const c = memDb({ calendar_events: seed() })
    await afterTenantDeleted(c.db, { id: 't1', move_out_date: null }, 'p1', 'u1')
    ok('διαγραφή τρέχοντος: τίποτα από αύριο', mail(c.events.filter(r => r.property_id === 'p1' && String(r.source).startsWith('tenant:t1:')), day(1), '2028-12-31').upcoming.length === 0)
  }
  // ── ΝΕΑ ΜΙΣΘΩΣΗ ───────────────────────────────────────────────────────────
  {
    const m = memDb()
    await syncTenantSchedule(m.db, starter as never, 'p1', 'u1', 'save')
    const row = at(m.events, DECL)[0]
    ok('η δήλωση νέας μίσθωσης γράφεται στο ημερολόγιο', at(m.events, DECL).length === 1)
    ok('με τον τίτλο της Επισκόπησης', row?.title === 'Δήλωση Πληροφοριακών Στοιχείων Μίσθωσης (ΑΑΔΕ)')
    const task = m.tasks.find(t => t.template_id === 'tenant:t1:aade_lease_decl')
    ok('η εκκρεμότητα δένεται με το γεγονός', !!row && task?.calendar_event_id === row.id)
    await syncTenantSchedule(m.db, starter as never, 'p1', 'u1', 'open')
    ok('το άνοιγμα της καρτέλας δεν διπλασιάζει', at(m.events, DECL).length === 1)
    const d2 = memDb({ calendar_events: [...m.events, { id: 'x', property_id: 'p1', source: 'manual' }] })
    await clearLeaseReminders(d2.db, 't1', { propertyId: 'p1', userId: 'u1' })
    ok('η διαγραφή του ενοικιαστή σβήνει την υπενθύμιση και τίποτε άλλο', at(d2.events, DECL).length === 0 && d2.events.length === m.events.length)
    if (row) row.status = 'paid'
    await syncTenantSchedule(m.db, starter as never, 'p1', 'u1', 'save')
    ok('κλειστή μένει κλειστή σε νέα αποθήκευση', at(m.events, DECL)[0]?.status === 'paid')
    // Ανανέωση με τον ίδιο μισθωτή: νέα έναρξη, νέα δήλωση.
    await syncTenantSchedule(m.db, { ...starter, lease_start: day(400) } as never, 'p1', 'u1', 'save')
    ok('η ανανέωση ξανανοίγει τη δήλωση με νέα προθεσμία', at(m.events, DECL).length === 1
      && at(m.events, DECL)[0].status === 'pending' && String(at(m.events, DECL)[0].event_date) >= endOfNext(day(400)))
    await closeLeaseDeclaration(m.db, 't1', { propertyId: 'p1', userId: 'u1' })
    ok('η καταγραφή της δήλωσης κλείνει υπενθύμιση και εκκρεμότητα', at(m.events, DECL)[0]?.status === 'paid'
      && m.tasks.find(t => t.template_id === 'tenant:t1:aade_lease_decl')?.status === 'done')
  }
  {
    const m = memDb({ activity_log: [{ user_id: 'u1', action: 'lease_declaration_submitted', entity_id: 'p1', created_at: new Date().toISOString(), metadata: { tenant_id: 't1', lease_start: day(0) } }] })
    await syncTenantSchedule(m.db, starter as never, 'p1', 'u1', 'open')
    ok('ήδη δηλωμένη μίσθωση: καμία υπενθύμιση', at(m.events, DECL).length === 0)
  }
  {
    const m = memDb()
    await syncTenantSchedule(m.db, { ...starter, lease_start: '2024-01-01' } as never, 'p1', 'u1', 'open')
    ok('παλιά μίσθωση: καμία εγγραφή δήλωσης', at(m.events, DECL).length === 0)
  }

  // ── Η ΑΝΑΓΝΩΣΗ ΤΩΝ ΚΛΕΙΣΤΩΝ ──────────────────────────────────────────────
  {
    const e = (id: string, source: string) => ({ id, source, property_id: 'p1', status: 'paid', event_date: '2026-08-31' })
    const m = memDb({ calendar_events: [e('1', 'tax:e9-2027'), e('2', TERM), e('3', DECL), e('4', 'tenant:t1:rent_due'), e('5', 'manual')] })
    const r = await closableStatesWithError(m.db, 'p1')
    ok('διαβάζει θεσμικές, λύση και δήλωση, όχι ενοίκια', !r.error && r.rows.map(x => x.id).sort().join() === '1,2,3')
    let n = 0
    const broken = { from: () => { const mine = ++n; const q: Record<string, unknown> = {}; for (const k of ['select', 'eq', 'like']) q[k] = () => q; q.then = (res: (v: unknown) => unknown) => Promise.resolve({ data: mine === 2 ? null : [], error: mine === 2 ? { message: 'δίκτυο' } : null }).then(res); return q } }
    ok('αποτυχία ενός ερωτήματος είναι αποτυχία', (await closableStatesWithError(broken as never, 'p1')).error?.message === 'δίκτυο')
  }

  // ── ΤΟ «ΕΓΙΝΕ» ΚΛΕΙΝΕΙ ΜΟΝΙΜΑ ─────────────────────────────────────────────
  {
    const prop = { rental_mode: 'long_term', status_detail: 'rented_long' } as never
    const NOW = new Date(2026, 6, 20)
    const left = { id: 't1', lease_start: '2025-01-01', lease_end: '2027-12-31', move_out_date: '2026-07-15' }
    const agenda = (closed: ReadonlySet<string>) => buildAgenda({
      today: '2026-07-20', obligations: computeObligations(prop, null, [], NOW, 'long_term', { closedTaxRefs: closed }, [left]),
    }).filter(i => i.title === 'Δήλωση λύσης μίσθωσης στην ΑΑΔΕ')
    const item = agenda(new Set())[0]
    ok('η γραμμή έχει το κλειδί του ημερολογίου', item?.key === TERM)
    ok('κλείνει με «Έγινε»', doneLabel(item?.key ?? '') === 'Έγινε')

    const m = memDb({ calendar_events: [{ id: 'e1', property_id: 'p1', source: TERM, status: 'pending', event_date: '2026-08-31' }] })
    const r = await markDone(m.db, { propertyId: 'p1', userId: 'u1' }, { source: item.key, title: item.title, date: item.due })
    ok('κλείνει το ίδιο γεγονός, δεν γράφει δεύτερο', m.events.length === 1 && m.events[0].status === 'paid')
    ok('μετά από επανάνοιγμα η γραμμή λείπει', agenda(closedTaxRefs(m.events as never)).length === 0)
    await r.undo?.()
    ok('η αναίρεση τη φέρνει πίσω', m.events[0].status === 'pending' && agenda(closedTaxRefs(m.events as never)).length === 1)

    // Πριν από τις 27/12/2026 το «Έγινε» έγραφε `tax:lease_termination:<id>`.
    ok('όσοι την είχαν κλείσει με το παλιό κλειδί δεν τη ξαναβλέπουν',
      agenda(closedTaxRefs([{ source: 'tax:lease_termination:t1', status: 'paid' }])).length === 0)

    const fresh = memDb()
    await markDone(fresh.db, { propertyId: 'p1', userId: 'u1' }, { source: item.key, title: 'Lease termination', date: item.due })
    ok('χωρίς γεγονός γράφεται κλειστό, ελληνικά, ως σύμβαση',
      fresh.events[0]?.status === 'paid' && fresh.events[0]?.category === 'contract' && fresh.events[0]?.title === 'Δήλωση λύσης μίσθωσης στην ΑΑΔΕ')
  }

  // ── Η ΔΗΛΩΣΗ ΝΕΑΣ ΜΙΣΘΩΣΗΣ ΠΟΥ ΕΚΛΕΙΣΕ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ ─────────────────────
  {
    const prop = { rental_mode: 'long_term', status_detail: 'rented_long' } as never
    const has = (event_date: string, status = 'paid') => computeObligations(prop, { id: 't1', lease_start: '2026-07-10' }, [], new Date(2026, 6, 20), 'long_term',
      { closedLeaseDecls: closedLeaseDecls([{ source: DECL, status, event_date }]) }).some(o => o.id === 'lease_decl')
    ok('κλειστή στο ημερολόγιο, κλειστή στην Επισκόπηση', !has('2026-08-31'))
    ok('ανοιχτή μένει', has('2026-08-31', 'pending'))
    ok('της προηγούμενης μίσθωσης δεν κλείνει τη νέα', has('2024-03-31'))
  }

  // ── ΜΙΑ ΓΡΑΜΜΗ ΣΤΗΝ ΕΙΔΟΠΟΙΗΣΗ, ΟΧΙ ΔΥΟ ───────────────────────────────────
  {
    const src = {
      properties: [{ id: 'p1' }], bills: [], rent: [], from: '2026-07-01', to: '2026-09-30',
      events: [{ id: 'e1', property_id: 'p1', title: 'Δήλωση', event_date: '2026-08-31', status: 'pending', source: DECL }],
      tasks: [{ id: 'k1', property_id: 'p1', description: 'Δήλωση', due_date: '2026-08-31', calendar_event_id: 'e1' }],
    }
    ok('εκκρεμότητα δεμένη με γεγονός: μία γραμμή', deadlineItems(src).length === 1)
    ok('κλειστό γεγονός: η δεμένη εκκρεμότητα δεν χτυπά', deadlineItems({ ...src, events: [{ ...src.events[0], status: 'paid' }] }).length === 0)
    ok('αδέσμευτη εκκρεμότητα μένει', deadlineItems({ ...src, tasks: [{ ...src.tasks[0], calendar_event_id: null }] }).length === 2)
  }
}

main().then(() => {
  console.log(`leaseReminders.test.ts: ${passed} passed, ${failed} failed`)
  if (failed) { console.log('FAILED:\n' + fails.map(f => '  ✗ ' + f).join('\n')); process.exit(1) }
})
