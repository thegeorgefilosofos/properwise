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
import { LEASE_ARREARS } from '@/lib/guides/leaseArrears';
import { feWhole } from '@/lib/core/format';
import type Anthropic from '@anthropic-ai/sdk';
import { runNoa, runnerFor, MAX_TURNS } from './noaLoop';
import { fakeDb, fakeClient, toolUse, text, REQ, PROP, RENT } from './noaFake.testkit';
import { NOA_TOOLS, NO_RECORD, type ToolCtx } from './tools';
import { STRIPPED_NO_CALC, guardNumbers } from './numberGuard';
import { confirmProposal, undoAction } from './confirm';
import { PROPOSAL_TTL_MS, sign } from './proposal';
import { enfiaYear, ENFIA_DEFAULTS } from '../facts/enfia';
import { fe } from '../core/format';
import { sdkFailure } from './sdkFailure';
import { ProviderHttpError, ProviderNetworkError, ProviderUnreadableError, messagesClient } from './anthropicHttp';
import { TIMEOUT_FAILURE, NETWORK_FAILURE, UNREADABLE_FAILURE } from './upstream';
import { SERVICE_KEY_ENV } from '../supabase/service';
import { regulated } from '../legal/validity';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (d ? `  (${d})` : '')) } };

process.env[SERVICE_KEY_ENV] = 'test-only-not-a-secret';

type Row = Record<string, unknown>;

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
    ok('χωρίς εργαλείο, καμία ψεύτικη «Δεν υπάρχει εγγραφή»', !r.text.includes(STRIPPED_NO_CALC), r.text);
    const g = guardNumbers('Για ενοίκιο 12.000€ τον χρόνο, η 2η δόση.', ['Πόσο φόρο για 12000 ευρώ;'], false);
    ok('ο αριθμός του χρήστη μένει, σε όποια γραφή', g.text.startsWith('Για ενοίκιο 12.000€') && g.stripped.length === 0, g.text);
    const d = guardNumbers('Πάτα εδώ [[task: Ρεύμα | Οικονομικά | 2026-03-15 | 120]]', ['πλήρωσα 120 ευρώ ρεύμα'], false);
    ok('οδηγία με ποσό που είπε ο χρήστης μένει', d.text === 'Πάτα εδώ [[task: Ρεύμα | Οικονομικά | 2026-03-15 | 120]]', d.text);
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
    ok('η αναίρεση σβήνει ΜΟΝΟ τη γραμμή που γράφτηκε', u2.ok && log.writes.at(-1)?.op === 'delete' && !tables.calendar_events.some(e => e.title === 'Ανανέωση ασφάλειας'), JSON.stringify(u2));
  }

  // ── 4β. ΕΙΣΠΡΑΞΗ ΔΟΣΗΣ: ΜΟΝΟ ΔΙΚΗ ΤΟΥ, ΜΕ ΑΝΑΙΡΕΣΗ ─────────────────────────
  {
    const { db, log } = fakeDb();
    const ctx: ToolCtx = { db, userId: 'u1', propertyId: PROP.id as string, today: '2026-12-10' };
    const other = await runnerFor({ ...ctx, userId: 'u2' })('propose_action', { action: 'mark_rent_paid', property_id: null, record_id: RENT.id, title: null, date: '2026-12-10', amount: null, percent: null });
    ok('δόση άλλου χρήστη: καμία πρόταση', other.isError === true && !other.proposal && log.writes.length === 0);
    const prop = await runnerFor(ctx)('propose_action', { action: 'mark_rent_paid', property_id: null, record_id: RENT.id, title: null, date: '2026-12-10', amount: null, percent: null });
    const y = await confirmProposal(db, 'u1', prop.proposal!.token);
    ok('δόση: σημειώνεται εισπραγμένη', y.ok && log.writes.length === 1 && (log.writes[0].payload as Row).paid === true);
    const z = await undoAction(db, 'u1', y.undo);
    ok('δόση: η αναίρεση τη γυρίζει ανείσπρακτη', z.ok && (log.writes.at(-1)!.payload as Row).paid === false);
  }

  // ── 5. ΤΑ ΣΦΑΛΜΑΤΑ ΤΟΥ ΠΑΡΟΧΟΥ (fetch, χωρίς SDK) ─────────────────────────
  {
    const timeout = Object.assign(new Error('t'), { name: 'TimeoutError' });
    ok('χρονικό όριο → χρονικό όριο', sdkFailure(timeout)?.failure === TIMEOUT_FAILURE);
    ok('πτώση δικτύου → δίκτυο', sdkFailure(new ProviderNetworkError('x'))?.failure === NETWORK_FAILURE);
    const e = sdkFailure(new ProviderHttpError(529, { error: { type: 'overloaded_error', message: 'busy' } }));
    ok('529 → κωδικός και τύπος του παρόχου', e?.status === 529 && e.code === 'overloaded_error');
    ok('200 που δεν διαβάζεται → μη αναγνώσιμο', sdkFailure(new ProviderUnreadableError('x'))?.failure === UNREADABLE_FAILURE);
    ok('δικό μας σφάλμα → δεν είναι του παρόχου', sdkFailure(new TypeError('x')) === null);
    // Ο πελάτης: σώμα HTML πύλης με 502 → κωδικός· 200 με HTML → μη αναγνώσιμο· πτώση → δίκτυο.
    const mk = (status: number, body: string) => messagesClient('k', async () => new Response(body, { status }));
    const caught = async (c: ReturnType<typeof messagesClient>) => { try { await c.messages.create({ model: 'm', max_tokens: 1, messages: [] }); return null; } catch (x) { return x; } };
    ok('502 με HTML → σφάλμα κωδικού', (await caught(mk(502, '<html>bad gateway</html>'))) instanceof ProviderHttpError);
    ok('200 με HTML → μη αναγνώσιμο', (await caught(mk(200, '<html>'))) instanceof ProviderUnreadableError);
    ok('πτώση δικτύου → δίκτυο', (await caught(messagesClient('k', async () => { throw new TypeError('fetch failed'); }))) instanceof ProviderNetworkError);
    let sentHeaders: Headers | null = null;
    await messagesClient('test-key', async (_u, init) => { sentHeaders = new Headers(init.headers); return new Response('{"content":[]}', { status: 200 }); })
      .messages.create({ model: 'm', max_tokens: 1, messages: [] });
    ok('το κλειδί και η έκδοση στις κεφαλίδες', (sentHeaders as Headers | null)?.get('x-api-key') === 'test-key' && !!(sentHeaders as Headers | null)?.get('anthropic-version'));
  }

  // ── ΝΟΜΟΣ: Η ΕΤΙΚΕΤΑ ΑΝΟΙΓΕΙ ΤΗΝ ΕΠΙΣΗΜΗ ΠΗΓΗ (16/12/2026) ─────────────────
  {
    const { db } = fakeDb();
    const ctx: ToolCtx = { db, userId: 'u1', propertyId: null, today: '2026-12-16' };
    const law = await runnerFor(ctx)('cite_law', { id: 'rental-brackets' });
    ok('cite_law: η πηγή φέρει τον σύνδεσμο του μητρώου ισχύος', law.source?.href === regulated('rental-brackets').source, String(law.source?.href));

    // ── ΤΙ ΛΕΕΙ Ο ΚΑΝΟΝΑΣ, ΟΧΙ ΜΟΝΟ ΠΟΥ ΕΙΝΑΙ ΓΡΑΜΜΕΝΟΣ (01/01/2027) ─────────
    const ask = async (id: string, answer: string) => {
      const { client } = fakeClient([[toolUse('t1', 'cite_law', { id })], [text(answer)]]);
      return runNoa(client, REQ('Δεν πληρώνει ο ενοικιαστής μου. Τι κάνω;'), runnerFor(ctx));
    };
    const good = await ask('lease-return-order', `Στέλνεις εξώδικο. Η αμοιβή για τη διαταγή είναι ${feWhole(LEASE_ARREARS.orderFee)}.`);
    ok('cite_law: το ποσό του κανόνα περνά τον έλεγχο αριθμών', good.text.includes(feWhole(LEASE_ARREARS.orderFee)) && good.stripped.length === 0, good.text);
    ok('cite_law: η απάντηση έχει την πηγή του νόμου', good.sources.some(s => s.id === 'law:lease-return-order'));
    const made = await ask('lease-return-order', 'Η αμοιβή για τη διαταγή είναι 777€.');
    ok('cite_law: επινοημένη αμοιβή σβήνεται', !made.text.includes('777'), made.text);
  }

  console.log(fail === 0 ? `✓ noaTools: ${pass} έλεγχοι πέρασαν` : `✗ noaTools: ${fail} απέτυχαν από ${pass + fail}`);
  if (fail > 0) process.exit(1);
}
main().catch(e => { console.error(e); process.exit(1); });
