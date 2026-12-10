// npx tsx lib/assistant/noaTools.test.ts
//
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΕΡΓΑΛΕΙΑ ΤΗΣ ΝΟΑΣ, Ο ΒΡΟΧΟΣ ΚΑΙ Η ΕΠΙΒΕΒΑΙΩΣΗ, ΜΕ ΨΕΥΤΙΚΗ ΒΑΣΗ ΚΑΙ ΠΑΡΟΧΟ
// ─────────────────────────────────────────────────────────────────────────
// Κανένα αίτημα δεν φεύγει προς τον πάροχο: ο πελάτης του βρόχου είναι ένα
// σενάριο απαντήσεων. Η βάση είναι ψεύτικη και κρατά κάθε εγγραφή, ώστε να
// φαίνεται ότι το `propose_action` δεν γράφει τίποτα πριν από το πάτημα.
//
//   1. Ερώτηση ΕΝΦΙΑ → ακριβώς το ποσό της `enfiaYear`, με ετικέτα «Ε9 · …».
//   2. Αριθμός που δεν έδωσε κανένα εργαλείο → σβήνεται.
//   3. Το `propose_action` δεν γράφει πριν από την επιβεβαίωση.
//   4. Η επιβεβαίωση απορρίπτει πειραγμένη, ληγμένη ή ξένη πρόταση, χωρίς
//      ούτε μία ανάγνωση της βάσης.
// ═══════════════════════════════════════════════════════════════════════════
import type Anthropic from '@anthropic-ai/sdk';
import { runNoa, runnerFor, MAX_TURNS, type MessagesClient } from './noaLoop';
import { NOA_TOOLS, NO_RECORD, type ToolCtx } from './tools';
import { STRIPPED_NO_CALC, guardNumbers } from './numberGuard';
import { confirmProposal, undoAction } from './confirm';
import { PROPOSAL_TTL_MS, sign } from './proposal';
import { enfiaYear, ENFIA_DEFAULTS } from '../facts/enfia';
import { fe } from '../core/format';
import { sdkFailure } from './sdkFailure';
import AnthropicSdk from '@anthropic-ai/sdk';
import { TIMEOUT_FAILURE, NETWORK_FAILURE } from './upstream';
import { SERVICE_KEY_ENV } from '../supabase/service';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (d ? `  (${d})` : '')) } };

process.env[SERVICE_KEY_ENV] = 'test-only-not-a-secret';

// ── Η ΨΕΥΤΙΚΗ ΒΑΣΗ ─────────────────────────────────────────────────────────
type Row = Record<string, unknown>;
const PROP: Row = {
  id: 'aaaaaaaa-0000-4000-8000-000000000001', user_id: 'u1', name: 'Παγκράτι', prop_type: 'apartment', address: 'Υμηττού 12',
  sqm: 85, value: 180000, obj_value: 96000, year_built: 1990, floor: '2', ownership: 100, postal_code: '11633', enfia: null,
  status: null, status_detail: null, rental_mode: null, client_id: null,
};
const RENT: Row = { id: 'bbbbbbbb-0000-4000-8000-000000000002', user_id: 'u1', property_id: PROP.id, period_year: 2026, period_month: 11, amount: 650, paid: false, due_date: '2026-11-01' };
function fakeDb() {
  const tables: Record<string, Row[]> = { user_properties: [PROP], rent_payments: [RENT], calendar_events: [] };
  const log = { reads: 0, writes: [] as { table: string; op: string; payload: unknown }[] };
  let seq = 0;
  const db = {
    from(table: string) {
      const filters: [string, string, unknown][] = [];
      let op = 'select', payload: unknown = null;
      const rows = () => (tables[table] ?? []).filter(r => filters.every(([k, f, v]) =>
        f === 'eq' ? r[k] === v : f === 'in' ? (v as unknown[]).includes(r[k]) : true));
      const result = (single: boolean) => {
        if (op === 'select') { log.reads++; const rs = rows(); return { data: single ? rs[0] ?? null : rs, error: null }; }
        log.writes.push({ table, op, payload });
        if (op === 'insert') { const id = `new-${++seq}`; (tables[table] ??= []).push({ ...(payload as Row), id }); return { data: single ? { id } : null, error: null }; }
        if (op === 'update') for (const r of rows()) Object.assign(r, payload as Row);
        if (op === 'delete') tables[table] = (tables[table] ?? []).filter(r => !rows().includes(r));
        return { data: null, error: null };
      };
      const b: Record<string, unknown> = {};
      const chain = (name: string) => (...a: unknown[]) => {
        if (name === 'eq' || name === 'in') filters.push([String(a[0]), name, a[1]]);
        if (['insert', 'update', 'delete', 'upsert'].includes(name)) { op = name; payload = a[0]; }
        return b;
      };
      for (const m of ['select', 'eq', 'in', 'gte', 'lte', 'lt', 'not', 'or', 'ilike', 'order', 'range', 'limit', 'is', 'neq', 'insert', 'update', 'delete', 'upsert']) b[m] = chain(m);
      b.maybeSingle = () => Promise.resolve(result(true));
      b.single = () => Promise.resolve(result(true));
      b.then = (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => Promise.resolve(result(false)).then(res, rej);
      return b;
    },
    rpc() { return Promise.resolve({ data: null, error: null }); },
  };
  return { db: db as unknown as ToolCtx['db'], log, tables };
}

// ── Ο ΨΕΥΤΙΚΟΣ ΠΑΡΟΧΟΣ ─────────────────────────────────────────────────────
type Turn = Anthropic.ContentBlock[];
function fakeClient(turns: Turn[]) {
  const sent: Anthropic.MessageCreateParamsNonStreaming[] = [];
  const client: MessagesClient = {
    messages: {
      async create(body) {
        sent.push(JSON.parse(JSON.stringify(body)));
        const content = turns[sent.length - 1] ?? [{ type: 'text', text: 'τέλος', citations: null }];
        const toolUse = content.some(b => b.type === 'tool_use');
        return { id: `msg_${sent.length}`, type: 'message', role: 'assistant', model: body.model, content,
          stop_reason: toolUse ? 'tool_use' : 'end_turn', stop_sequence: null, usage: {} } as unknown as Anthropic.Message;
      },
    },
  };
  return { client, sent };
}
const toolUse = (id: string, name: string, input: unknown) => ({ type: 'tool_use', id, name, input }) as unknown as Anthropic.ContentBlock;
const text = (t: string, citations: unknown[] | null = null) => ({ type: 'text', text: t, citations }) as unknown as Anthropic.ContentBlock;
const REQ = (q: string) => ({ model: 'claude-sonnet-5', max_tokens: 1800, system: [{ type: 'text' as const, text: 'σύστημα' }], messages: [{ role: 'user' as const, content: q }] });

async function main() {
  // ── 1. ΕΝΦΙΑ: ΤΟ ΠΟΣΟ ΤΗΣ enfiaYear, Η ΕΤΙΚΕΤΑ «Ε9 · …» ──────────────────
  {
    const { db } = fakeDb();
    const ctx: ToolCtx = { db, userId: 'u1', propertyId: PROP.id as string, today: '2026-12-10' };
    const want = enfiaYear(ENFIA_DEFAULTS, 2026, {
      stored: null, value: 180000, objValue: 96000, sqm: 85, yearBuilt: 1990, floor: '2', propType: 'apartment', ownershipPct: 100, postalCode: '11633',
    });
    ok('η μηχανή βγάζει ΕΝΦΙΑ για το σενάριο', want.annual > 0, String(want.annual));
    const { client, sent } = fakeClient([
      [toolUse('t1', 'get_enfia', { property_id: 'current', year: 2026 })],
      [text(`Ο ΕΝΦΙΑ 2026 για το Παγκράτι είναι ${fe(want.annual)}.`, [{ type: 'search_result_location', source: `properwise:e9:${PROP.id}`, title: 'Ε9 · Παγκράτι', cited_text: '', search_result_index: 0, start_block_index: 0, end_block_index: 1 }]),
        text(' Για άλλο έτος πες μου ποιο· θα τα δεις στον υπολογισμό 1.234,00€.')],
    ]);
    const r = await runNoa(client, REQ('Πόσος είναι ο ΕΝΦΙΑ μου φέτος;'), runnerFor(ctx));
    ok('ΕΝΦΙΑ: το ποσό της απάντησης είναι ακριβώς της enfiaYear', r.text.includes(fe(want.annual)), r.text);
    ok('ΕΝΦΙΑ: η ετικέτα πηγής «Ε9 · …»', r.sources.length === 1 && r.sources[0].label === 'Ε9 · Παγκράτι', JSON.stringify(r.sources.map(s => s.label)));
    ok('ΕΝΦΙΑ: η γραμμή του συνόλου στον πίνακα', r.calc.some(c => c.total && c.value === fe(want.annual)));
    ok('ΕΝΦΙΑ: ο επινοημένος αριθμός δίπλα του σβήνεται', !r.text.includes('1.234,00') && r.stripped.length === 1, r.text);
    ok('ΕΝΦΙΑ: δύο κλήσεις', r.turns === 2 && sent.length === 2);
    ok('τα εργαλεία ίδια σε κάθε κλήση (ίδια bytes, ίδια cache)', JSON.stringify(sent[0].tools) === JSON.stringify(sent[1].tools) && JSON.stringify(sent[0].tools) === JSON.stringify(NOA_TOOLS));
    ok('tool_choice auto', sent.every(s => (s.tool_choice as { type?: string })?.type === 'auto'));
    ok('αυστηρά σχήματα σε κάθε εργαλείο', NOA_TOOLS.every(t => (t as { strict?: boolean }).strict === true
      && (t.input_schema as { additionalProperties?: boolean }).additionalProperties === false));
    const tr = (sent[1].messages.at(-1)!.content as Anthropic.ToolResultBlockParam[])[0];
    const sr = Array.isArray(tr.content) ? tr.content[0] as Anthropic.SearchResultBlockParam : null;
    ok('το αποτέλεσμα φεύγει ως search_result με παραπομπές', sr?.type === 'search_result' && sr.citations?.enabled === true && sr.title === 'Ε9 · Παγκράτι');
  }

  // ── 1β. ΞΕΝΟ ΑΚΙΝΗΤΟ: ΚΑΜΙΑ ΕΓΓΡΑΦΗ ───────────────────────────────────────
  {
    const { db } = fakeDb();
    const ctx: ToolCtx = { db, userId: 'u2', propertyId: null, today: '2026-12-10' };
    const o = await runnerFor(ctx)('get_enfia', { property_id: PROP.id, year: 2026 });
    ok('άλλος χρήστης δεν διαβάζει τον ΕΝΦΙΑ του ακινήτου', o.isError === true && o.text === NO_RECORD && !o.source);
  }

  // ── 2. ΑΡΙΘΜΟΣ ΧΩΡΙΣ ΠΗΓΗ ──────────────────────────────────────────────────
  {
    const { client } = fakeClient([[text('Ο ΕΝΦΙΑ σου είναι 999,99€ και ο φόρος 15%.')]]);
    const { db } = fakeDb();
    const r = await runNoa(client, REQ('Πόσος είναι ο ΕΝΦΙΑ μου;'), runnerFor({ db, userId: 'u1', propertyId: null, today: '2026-12-10' }));
    ok('ο επινοημένος αριθμός σβήνεται', !r.text.includes('999') && !r.text.includes('15%'), r.text);
    ok('η απάντηση λέει ότι δεν υπάρχει εγγραφή', r.text.endsWith(STRIPPED_NO_CALC));
    const g = guardNumbers('Για ενοίκιο 12.000€ τον χρόνο, η 2η δόση.', ['Πόσο φόρο για 12000 ευρώ;'], false);
    ok('ο αριθμός του χρήστη μένει, σε όποια γραφή', g.text.startsWith('Για ενοίκιο 12.000€') && g.stripped.length === 0, g.text);
    const d = guardNumbers('Πάτα εδώ [[expense: Ρεύμα | 120 | 2026-03-15]]', [], false);
    ok('οι οδηγίες ενεργειών δεν αγγίζονται', d.text === 'Πάτα εδώ [[expense: Ρεύμα | 120 | 2026-03-15]]');
  }

  // ── 3. Η ΠΡΟΤΑΣΗ ΔΕΝ ΓΡΑΦΕΙ ────────────────────────────────────────────────
  const { db, log, tables } = fakeDb();
  const ctx: ToolCtx = { db, userId: 'u1', propertyId: PROP.id as string, today: '2026-12-10' };
  const { client } = fakeClient([
    [toolUse('t1', 'propose_action', { action: 'add_reminder', property_id: 'current', record_id: null, title: 'Ανανέωση ασφάλειας', date: '2027-01-15', amount: null, percent: null })],
    [text('Ετοίμασα την υπενθύμιση. Πάτησε «Επιβεβαίωση» για να καταχωρηθεί.')],
  ]);
  const r = await runNoa(client, REQ('Θύμισέ μου την ασφάλεια στις 15 Ιανουαρίου 2027'), runnerFor(ctx));
  ok('propose_action: καμία εγγραφή πριν από την επιβεβαίωση', log.writes.length === 0, JSON.stringify(log.writes));
  ok('propose_action: η πρόταση φτάνει στον πελάτη', !!r.proposal?.token && r.proposal.action === 'add_reminder');
  ok('propose_action: η κάρτα έχει τα πεδία μορφοποιημένα', !!r.proposal?.fields.some(f => f.value === '15/01/2027'));
  const token = r.proposal!.token;
  const bad = await runnerFor({ ...ctx, userId: 'u2' })('propose_action', { action: 'add_reminder', property_id: PROP.id, record_id: null, title: 'x', date: '2027-01-15', amount: null, percent: null });
  ok('propose_action: ξένο ακίνητο, καμία πρόταση', bad.isError === true && !bad.proposal);
  ok('το όριο των γύρων είναι τρία', MAX_TURNS === 3);

  // ── 4. Η ΕΠΙΒΕΒΑΙΩΣΗ ───────────────────────────────────────────────────────
  {
    const [data, mac] = [token.slice(0, token.lastIndexOf('.')), token.slice(token.lastIndexOf('.') + 1)];
    const body = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    body.body.title = 'Αλλαγμένο';
    const tampered = `${Buffer.from(JSON.stringify(body)).toString('base64url')}.${mac}`;
    const before = log.reads;
    const t1 = await confirmProposal(db, 'u1', tampered);
    ok('πειραγμένη πρόταση: απορρίπτεται', !t1.ok && t1.status === 403 && t1.why === 'signature', JSON.stringify(t1));
    const t2 = await confirmProposal(db, 'u1', token, Date.now() + PROPOSAL_TTL_MS + 1000);
    ok('ληγμένη πρόταση: απορρίπτεται', !t2.ok && t2.status === 410 && t2.why === 'expired', JSON.stringify(t2));
    const t3 = await confirmProposal(db, 'u2', token);
    ok('πρόταση άλλου χρήστη: απορρίπτεται', !t3.ok && t3.status === 403 && t3.why === 'user', JSON.stringify(t3));
    const t4 = await confirmProposal(db, 'u1', sign('undo', 'u1', { kind: 'remove_event', id: 'x' }));
    ok('αναίρεση στη θέση πρότασης: απορρίπτεται', !t4.ok && t4.why === 'kind');
    const t5 = await confirmProposal(db, 'u1', 'σκουπίδια');
    ok('σκουπίδια: απορρίπτονται', !t5.ok && t5.why === 'malformed');
    ok('καμία ανάγνωση ή εγγραφή πριν από τον έλεγχο της υπογραφής', log.reads === before && log.writes.length === 0);

    const done = await confirmProposal(db, 'u1', token);
    ok('η έγκυρη πρόταση εκτελείται μία φορά', done.ok && log.writes.length === 1 && log.writes[0].table === 'calendar_events' && log.writes[0].op === 'insert', JSON.stringify(done));
    ok('το μήνυμα του σπιτιού', done.message === 'Η υπενθύμιση καταχωρήθηκε.');
    ok('η εγγραφή είναι του χρήστη και του ακινήτου', (log.writes[0].payload as Row).user_id === 'u1' && (log.writes[0].payload as Row).property_id === PROP.id);
    const u = await undoAction(db, 'u2', done.undo);
    ok('ξένη αναίρεση: απορρίπτεται', !u.ok && u.why === 'user');
    const u2 = await undoAction(db, 'u1', done.undo);
    ok('η αναίρεση σβήνει ΜΟΝΟ τη γραμμή που γράφτηκε', u2.ok && log.writes.at(-1)?.op === 'delete' && tables.calendar_events.length === 0, JSON.stringify(u2));
  }

  // ── 4β. ΕΙΣΠΡΑΞΗ ΔΟΣΗΣ: ΜΟΝΟ ΔΙΚΗ ΤΟΥ, ΜΕ ΑΝΑΙΡΕΣΗ ─────────────────────────
  {
    const { db, log } = fakeDb();
    const p = sign('proposal', 'u1', { action: 'mark_rent_paid', property_id: null, record_id: RENT.id, title: null, date: '2026-12-10', amount: null, percent: null })!;
    const other = sign('proposal', 'u2', { action: 'mark_rent_paid', property_id: null, record_id: RENT.id, title: null, date: '2026-12-10', amount: null, percent: null })!;
    const x = await confirmProposal(db, 'u2', other);
    ok('δόση άλλου χρήστη: δεν υπάρχει εγγραφή', !x.ok && x.status === 404 && log.writes.length === 0);
    const y = await confirmProposal(db, 'u1', p);
    ok('δόση: σημειώνεται εισπραγμένη', y.ok && log.writes.length === 1 && (log.writes[0].payload as Row).paid === true);
    const z = await undoAction(db, 'u1', y.undo);
    ok('δόση: η αναίρεση τη γυρίζει ανείσπρακτη', z.ok && (log.writes.at(-1)!.payload as Row).paid === false);
  }

  // ── 5. ΤΑ ΣΦΑΛΜΑΤΑ ΤΟΥ SDK ─────────────────────────────────────────────────
  {
    const abort = sdkFailure(new AnthropicSdk.APIUserAbortError());
    ok('ακύρωση από το χρονικό όριο → χρονικό όριο', abort?.failure === TIMEOUT_FAILURE);
    const net = sdkFailure(new AnthropicSdk.APIConnectionError({ message: 'x' }));
    ok('πτώση δικτύου → δίκτυο', net?.failure === NETWORK_FAILURE);
    const e = sdkFailure(AnthropicSdk.APIError.generate(529, { error: { type: 'overloaded_error', message: 'busy' } }, 'busy', new Headers()));
    ok('529 → κωδικός και τύπος του παρόχου', e?.status === 529 && e.code === 'overloaded_error');
    ok('δικό μας σφάλμα → δεν είναι του παρόχου', sdkFailure(new TypeError('x')) === null);
  }

  console.log(fail === 0 ? `✓ noaTools: ${pass} έλεγχοι πέρασαν` : `✗ noaTools: ${fail} απέτυχαν από ${pass + fail}`);
  if (fail > 0) process.exit(1);
}
main().catch(e => { console.error(e); process.exit(1); });
