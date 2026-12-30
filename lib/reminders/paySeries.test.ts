// npx tsx lib/reminders/paySeries.test.ts
//
// «ΠΛΗΡΩΣΑ» ΣΕ ΣΕΙΡΑ ΚΛΕΙΝΕΙ ΕΝΑΝ ΜΗΝΑ, ΟΧΙ ΤΗ ΣΕΙΡΑ (27/12/2026).
//
// Μια σειρά είναι ΜΙΑ γραμμή. Το «Πλήρωσα» του email και το Ημερολόγιο έκλειναν
// τη γραμμή, άρα και κάθε επόμενο μήνα: καμία υπενθύμιση ενοικίου ξανά, σιωπηλά.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import { newPayToken, payTokenExpiry, payDedupHash } from './payLink';
import { redeemPayToken, undoPayToken, peekPayToken } from './payRedeem';
import { reminderOccurrences } from '@/lib/calendar/recurrence';
import * as calendar from '@/lib/data/calendar';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
type Row = Record<string, unknown>;

/** Βάση στη μνήμη με πρωτεύον κλειδί: δεύτερη εγγραφή με ίδιο `id` δίνει 23505. */
function memDb(tables: Record<string, Row[]>, failOn: { table?: string; op?: string } = {}) {
  let seq = 0;
  const from = (t: string) => {
    const rows = (tables[t] ??= []);
    let op = 'select', payload: unknown, dedup = false, max = Infinity;
    const orders: [string, boolean][] = [];
    const f: ((r: Row) => boolean)[] = [];
    const run = (single: boolean) => {
      if (failOn.table === t && failOn.op === op) return { data: null, error: { code: 'X', message: 'δίκτυο' } };
      if (op === 'insert') {
        const out: Row[] = [];
        for (const raw of (Array.isArray(payload) ? payload : [payload]) as Row[]) {
          if (raw.dedup_hash && rows.some(r => r.dedup_hash === raw.dedup_hash)) { if (dedup) continue; return { data: null, error: { code: '23505' } }; }
          if (raw.id && rows.some(r => r.id === raw.id)) return { data: null, error: { code: '23505' } };
          const r = { id: `n${++seq}`, ...raw }; rows.push(r); out.push(r);
        }
        return { data: single ? out[0] ?? null : out, error: null };
      }
      let hit = rows.filter(r => f.every(x => x(r)));
      for (const [c, asc] of [...orders].reverse()) hit = [...hit].sort((a, b) => (asc ? 1 : -1) * (Number(a[c] ?? 0) - Number(b[c] ?? 0) || 0));
      hit = hit.slice(0, max);
      if (op === 'update') hit.forEach(r => Object.assign(r, payload));
      if (op === 'delete') hit.forEach(r => rows.splice(rows.indexOf(r), 1));
      if (single && hit.length > 1) return { data: null, error: { code: 'PGRST116', message: 'πολλές γραμμές' } };
      return { data: single ? hit[0] ?? null : hit, error: null };
    };
    const q: Record<string, unknown> = {
      select: () => q, order: (c: string, o?: { ascending?: boolean }) => { orders.push([c, o?.ascending !== false]); return q; }, limit: (n: number) => { max = n; return q; },
      eq: (c: string, v: unknown) => { f.push(r => r[c] === v); return q; }, is: (c: string, v: unknown) => { f.push(r => (r[c] ?? null) === v); return q; },
      in: (c: string, v: unknown[]) => { f.push(r => v.includes(r[c])); return q; }, gt: (c: string, v: string) => { f.push(r => String(r[c]) > v); return q; },
      gte: (c: string, v: string) => { f.push(r => String(r[c]) >= v); return q; }, lte: (c: string, v: string) => { f.push(r => String(r[c]) <= v); return q; },
      like: (c: string, v: string) => { f.push(r => String(r[c] ?? '').startsWith(v.replace(/%$/, ''))); return q; },
      insert: (p: unknown) => { op = 'insert'; payload = p; return q; }, upsert: (p: unknown) => { op = 'insert'; payload = p; dedup = true; return q; },
      update: (p: unknown) => { op = 'update'; payload = p; return q; }, delete: () => { op = 'delete'; return q; },
      single: async () => run(true), maybeSingle: async () => run(true),
      then: (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => Promise.resolve(run(false)).then(res, rej),
    };
    return q;
  };
  return { from, rpc: async () => ({ data: null, error: null }) } as unknown as SupabaseClient;
}

const NOW = new Date('2027-01-02T08:00:00Z');
const series = (o: Row = {}): Row => ({
  id: '11111111-1111-4111-8111-111111111111', user_id: 'u1', property_id: 'p1', title: 'Λήξη πληρωμής ενοικίου, Μαρία', category: 'financial', priority: 'medium',
  event_date: '2027-01-05', amount: 600, status: 'pending', source: 'tenant:t1:rent_due', recurring: true, recurring_interval: 'monthly',
  recurrence_until: null, recurrence_count: null, recurrence_exdates: [], notes: 'σημείωση', ...o,
});
let tn = 0;
async function setup(ev: Row, more: Record<string, Row[]> = {}, failOn = {}) {
  const tables: Record<string, Row[]> = { calendar_events: [ev], expenses: [], reminder_pay_tokens: [], ...more };
  const mint = async (now = NOW) => { const t = await newPayToken(); tables.reminder_pay_tokens.push({ id: `t${++tn}`, user_id: 'u1', event_id: ev.id, token_hash: t.hash, used_at: null, undone_at: null, expires_at: payTokenExpiry(now) }); return t.token; };
  return { tables, db: memDb(tables, failOn), mint };
}
/** Ό,τι θα υπενθύμιζε το email: μόνο ανοιχτές γραμμές (send-reminders). */
const mail = (t: Record<string, Row[]>, to = '2027-04-30') => reminderOccurrences(t.calendar_events.filter(r => r.status === 'pending') as never[], '2027-01-01', to)
  .upcoming.map(e => (e as unknown as Row).event_date).sort().join();

async function main() {
  // ── Η ΠΡΩΤΗ ΕΜΦΑΝΙΣΗ, ΑΠΟ ΤΟ EMAIL ────────────────────────────────────────
  {
    const s = await setup(series()); const [a, b] = [await s.mint(), await s.mint()];
    ok((await redeemPayToken(s.db, a, NOW, '2027-01-02', false)).ok, 'email: το «Πλήρωσα» πετυχαίνει');
    ok(mail(s.tables) === '2027-02-05,2027-03-05,2027-04-05', `email: η σειρά συνεχίζει από τον επόμενο μήνα (${mail(s.tables)})`);
    const day = s.tables.calendar_events.find(r => r.event_date === '2027-01-05' && !r.recurring);
    ok(day?.status === 'paid' && day?.source === 'tenant:t1:rent_due' && day?.amount === 600 && day?.notes === 'σημείωση' && day?.user_id === 'u1' && day?.property_id === 'p1',
      'email: η ημέρα γράφεται χωριστά, πληρωμένη, με τα στοιχεία της σειράς');
    // Κάθε email (7, 3, 1 ημέρα πριν) φέρνει δικό του σύνδεσμο για την ίδια ημέρα.
    const pk = await peekPayToken(s.db, b, NOW);
    ok(pk.ok && pk.used, 'δεύτερος σύνδεσμος της ίδιας ημέρας: «έχει ήδη σημειωθεί»');
    const again = await redeemPayToken(s.db, b, NOW, '2027-01-02', false);
    ok(!again.ok && again.kind === 'used' && s.tables.calendar_events.length === 2, 'και δεν γράφει δεύτερη γραμμή');
    ok((await undoPayToken(s.db, a, NOW)).ok && mail(s.tables, '2027-02-28') === '2027-01-05,2027-02-05' && s.tables.calendar_events.length === 1,
      'η αναίρεση ξανανοίγει μόνο εκείνη την ημέρα');
  }
  // ── ΔΥΟ ΣΥΝΔΕΣΜΟΙ ΤΑΥΤΟΧΡΟΝΑ ─────────────────────────────────────────────
  {
    const s = await setup(series()); const [a, b] = [await s.mint(), await s.mint()];
    await Promise.all([redeemPayToken(s.db, a, NOW, '2027-01-02', false), redeemPayToken(s.db, b, NOW, '2027-01-02', false)]);
    ok(s.tables.calendar_events.length === 2, `ταυτόχρονα πατήματα: μία γραμμή πληρωμής (${s.tables.calendar_events.length - 1})`);
  }
  // ── ΕΠΟΜΕΝΟΣ ΜΗΝΑΣ: η βάση έχει προχωρήσει (αποθήκευση ενοικιαστή) ─────────
  {
    const feb = new Date('2027-02-02T08:00:00Z');
    const enfia = { source: 'tax:enfia-instalment-2027-1', title: 'ΕΝΦΙΑ', amount: 20 };
    const s = await setup(series(enfia));
    const r1 = await redeemPayToken(s.db, await s.mint(), NOW, '2027-01-02', true);
    Object.assign(s.tables.calendar_events[0], { event_date: '2027-02-05' });
    const t2 = await s.mint(feb);
    const r2 = await redeemPayToken(s.db, t2, feb, '2027-02-02', true);
    ok(r1.ok && r1.expense && r2.ok && r2.expense && s.tables.expenses.length === 2, `δεύτερος μήνας: δική του δαπάνη, όχι «διπλή» (${s.tables.expenses.length})`);
    ok(new Set(s.tables.expenses.map(e => e.date)).size === 2 && s.tables.expenses.every(e => e.amount === 20), 'με τη δική της ημέρα και το ποσό');
    ok(s.tables.expenses.every(e => s.tables.calendar_events.some(c => !c.recurring && e.dedup_hash === payDedupHash(String(c.id)))), 'το αποτύπωμα δείχνει στη γραμμή της ημέρας, όπως το περιμένει το Ημερολόγιο');
    const u = await undoPayToken(s.db, t2, feb);
    ok(u.ok && u.expense && s.tables.expenses.length === 1 && s.tables.expenses[0].date === '2027-01-02', 'η αναίρεση του δεύτερου σβήνει μόνο τη δική του δαπάνη');
    ok(s.tables.calendar_events.filter(c => c.status === 'paid').map(c => c.event_date).join() === '2027-01-05', 'και αφήνει τον πρώτο μήνα πληρωμένο');
  }
  // ── ΠΑΛΙΟΣ ΣΥΝΔΕΣΜΟΣ, ΒΑΣΗ ΠΟΥ ΜΕΤΑΚΙΝΗΘΗΚΕ: ποτέ λάθος μήνας ──────────────
  {
    const s = await setup(series()); const t = await s.mint();
    Object.assign(s.tables.calendar_events[0], { event_date: '2027-02-05' });
    const r = await redeemPayToken(s.db, t, new Date('2027-01-08T08:00:00Z'), '2027-01-08', false);
    ok(!r.ok && s.tables.calendar_events.length === 1 && s.tables.calendar_events[0].status === 'pending', 'ο σύνδεσμος του Ιανουαρίου δεν κλείνει τον Φεβρουάριο');
    ok(s.tables.reminder_pay_tokens[0].used_at === null, 'και δεν χάνεται');
  }
  {
    const s = await setup(series()); const t = await s.mint();
    await redeemPayToken(s.db, t, NOW, '2027-01-02', false);
    Object.assign(s.tables.calendar_events[0], { event_date: '2027-02-05' });
    ok((await undoPayToken(s.db, t, NOW)).ok && !s.tables.calendar_events.some(c => c.status === 'paid') && s.tables.calendar_events.some(c => c.event_date === '2027-01-05' && c.status === 'pending'),
      'αναίρεση αφού η βάση μετακινήθηκε: ανοίγει ο Ιανουάριος, δεν χάνεται');
  }
  // ── ΔΙΚΟ ΤΟΥ ΓΕΓΟΝΟΣ ΤΗΝ ΙΔΙΑ ΗΜΕΡΑ, ΜΕ ΤΟΝ ΙΔΙΟ ΤΙΤΛΟ ──────────────────────
  {
    const s = await setup(series({ source: 'manual' }));
    s.tables.calendar_events.push(series({ id: 'own', source: 'manual', recurring: false, recurring_interval: null }));
    await redeemPayToken(s.db, await s.mint(), NOW, '2027-01-02', false);
    ok(s.tables.calendar_events.find(r => r.id === 'own')?.status === 'pending' && s.tables.calendar_events.length === 3, 'ανεξάρτητο γεγονός δεν κλείνει στη θέση της ημέρας');
  }
  // ── ΗΜΕΡΑ ΠΟΥ ΕΙΧΕ ΧΩΡΙΣΕΙ ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΠΡΙΝ ΑΠΟ ΤΗΝ ΑΛΛΑΓΗ (τυχαίο id) ────
  {
    const s = await setup(series({ recurrence_exdates: ['2027-01-05'] }));
    s.tables.calendar_events.push(series({ id: 'old', recurring: false, recurring_interval: null, status: 'paid' }));
    const r = await redeemPayToken(s.db, await s.mint(), NOW, '2027-01-02', false);
    ok(!r.ok && r.kind === 'used' && s.tables.calendar_events.length === 2, 'παλιά χωριστή ημέρα: αναγνωρίζεται, όχι δεύτερη γραμμή');
  }
  // ── ΣΦΑΛΜΑΤΑ ΣΤΗ ΜΕΣΗ ─────────────────────────────────────────────────────
  {
    const s = await setup(series(), {}, { table: 'calendar_events', op: 'update' }); const t = await s.mint();
    const r = await redeemPayToken(s.db, t, NOW, '2027-01-02', false);
    ok(!r.ok && r.kind === 'error' && s.tables.calendar_events.length === 1 && s.tables.reminder_pay_tokens[0].used_at === null, 'η εξαίρεση δεν γράφτηκε: καμία μισή πληρωμή, ο σύνδεσμος ξαναδουλεύει');
    const e = await setup(series({ source: 'tax:enfia-instalment-2027-1' }), {}, { table: 'expenses', op: 'insert' });
    const r2 = await redeemPayToken(e.db, await e.mint(), NOW, '2027-01-02', true);
    ok(!r2.ok && mail(e.tables, '2027-01-31') === '2027-01-05' && e.tables.calendar_events.length === 1, 'η δαπάνη δεν γράφτηκε: η ημέρα ξανανοίγει');
  }
  // ── ΑΝΟΙΓΜΕΝΗ ΞΑΝΑ ΑΠΟ ΤΟ ΗΜΕΡΟΛΟΓΙΟ, ΜΕΤΑ ΝΕΟΣ ΣΥΝΔΕΣΜΟΣ ──────────────────
  {
    const s = await setup(series()); await redeemPayToken(s.db, await s.mint(), NOW, '2027-01-02', false);
    const day = s.tables.calendar_events.find(r => !r.recurring); if (day) day.status = 'pending';
    ok((await redeemPayToken(s.db, await s.mint(), NOW, '2027-01-02', false)).ok && day?.status === 'paid' && s.tables.calendar_events.length === 2, 'κλείνει την ίδια γραμμή, δεν γράφει δεύτερη');
  }
  // ── ΜΕΜΟΝΩΜΕΝΟ ΓΕΓΟΝΟΣ ΚΑΙ ΗΔΗ ΚΛΕΙΣΤΗ ΣΕΙΡΑ: όπως πριν ─────────────────────
  {
    const s = await setup(series({ recurring: false, recurring_interval: null })); const t = await s.mint();
    ok((await redeemPayToken(s.db, t, NOW, '2027-01-02', false)).ok && s.tables.calendar_events.length === 1 && s.tables.calendar_events[0].status === 'paid', 'μεμονωμένο: κλείνει το ίδιο');
    const c = await setup(series({ status: 'paid' })); const tk = await c.mint(); c.tables.reminder_pay_tokens[0].used_at = NOW.toISOString();
    ok((await undoPayToken(c.db, tk, NOW)).ok && c.tables.calendar_events[0].status === 'pending', 'σειρά που έκλεισε με τον παλιό κώδικα: η αναίρεση την ανοίγει');
  }
  // ── Η ΧΩΡΙΣΤΗ ΗΜΕΡΑ ΜΟΙΡΑΖΕΤΑΙ ΤΗΝ ΠΗΓΗ ΤΗΣ ΣΕΙΡΑΣ: οι αναγνώσεις βρίσκουν τη σειρά ──
  {
    const base = series({ id: 'base' }), day = series({ id: 'day', recurring: false, recurring_interval: null, status: 'paid' });
    for (const order of [[base, day], [day, base]]) {
      const t = { calendar_events: order.map(r => ({ ...r })) }, db = memDb(t);
      ok((await calendar.bySource(db, 'p1', 'tenant:t1:rent_due', 'id'))?.id === 'base', 'bySource: η σειρά, όχι η πληρωμένη ημέρα');
      await calendar.upsertBySource(db, { propertyId: 'p1', userId: 'u1' }, 'tenant:t1:', [{ source: 'tenant:t1:rent_due', category: 'financial', title: 'Χ', event_date: '2027-02-05', recurring: true }], { refresh: true });
      ok(t.calendar_events.find(r => r.id === 'day')?.event_date === '2027-01-05' && t.calendar_events.find(r => r.id === 'base')?.event_date === '2027-02-05', 'αποθήκευση ενοικιαστή: μετακινείται η σειρά, όχι η πληρωμένη ημέρα');
    }
  }
  // ── ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΠΕΡΝΑ ΑΠΟ ΤΟΝ ΙΔΙΟ ΔΡΟΜΟ ─────────────────────────────────
  {
    const src = readFileSync(join(process.cwd(), 'app/dashboard/components/TabCalendar.tsx'), 'utf8');
    const toggle = src.slice(src.indexOf('async function toggleStatus'), src.indexOf('async function deleteEvent'));
    const bulk = src.slice(src.indexOf('async function bulkMarkPaid'), src.indexOf('async function bulkDelete'));
    ok(/isSeries\(/.test(toggle) && /payOccurrence\(/.test(toggle), 'Ημερολόγιο: η πρώτη ημέρα κλείνει μόνη της');
    ok(/isSeries\(/.test(bulk) && /payOccurrence\(/.test(bulk), 'μαζική σήμανση: το ίδιο');
  }
  console.log(`paySeries: ${pass} ✓ · ${fail} ✗`);
  if (fail) process.exit(1);
}
void main();
