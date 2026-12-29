// npx tsx lib/assistant/noaAttack.test.ts
//
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΕΠΙΘΕΣΕΙΣ ΤΗΣ ΑΞΙΟΛΟΓΗΣΗΣ ΤΟΥ #744, ΩΣ ΜΟΝΙΜΑ ΤΕΣΤ
// ─────────────────────────────────────────────────────────────────────────
// Κάθε περίπτωση εδώ ήταν ΚΟΚΚΙΝΗ στον κώδικα πριν από τη διόρθωση (το σενάριο
// του αξιολογητή, τρεγμένο στο 6ad7fa6): το ίδιο add_expense επιβεβαιωμένο τρεις
// φορές έγραφε τρεις γραμμές· η κάρτα του mark_rent_paid δεν έλεγε ποια δόση·
// το «15%» περνούσε επειδή υπήρχε η 15/07· η ημερομηνία, το «10η» και ο
// «ν. 4172/2013» σβήνονταν. Κανένα αίτημα προς τον πραγματικό πάροχο.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { guardNumbers, STRIPPED_NO_CALC } from './numberGuard';
import { sign, PROPOSAL_TTL_MS, newJti } from './proposal';
import { confirmProposal, undoAction } from './confirm';
import { runTool, NO_RECORD, type ToolCtx } from './tools';
import { runNoa, runnerFor, stripRuleIds, OUT_OF_TURNS, OUT_OF_TURNS_EN, REFUSED } from './noaLoop';
import { SERVICE_KEY_ENV } from '../supabase/service';
import { fakeDb, fakeClient, toolUse, text, REQ, PROP, RENT, TAX_EVENT, OTHER_EXPENSE } from './noaFake.testkit';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { if (c) pass++; else { fail++; console.error('✗ ' + n + (d ? `  (${d})` : '')) } };
process.env[SERVICE_KEY_ENV] = 'test-only-not-a-secret';

const g = (t: string, src: string[] = []) => guardNumbers(t, src, false);
const kept = (n: string, r: { text: string; stripped: string[] }, original: string) => ok(n, r.stripped.length === 0 && r.text === original, JSON.stringify(r));
const gone = (n: string, r: { stripped: string[] }, what: string) => ok(n, r.stripped.some(s => s.includes(what)), JSON.stringify(r));

async function main() {
  // ── Α. Ο ΕΛΕΓΧΟΣ ΑΡΙΘΜΩΝ ───────────────────────────────────────────────────
  kept('A2 η ημερομηνία δεν αγγίζεται, χωρίς πηγή', g('Η δήλωση Ε1 λήγει στις 15/07/2026.'), 'Η δήλωση Ε1 λήγει στις 15/07/2026.');
  kept('A3 το τακτικό «10η» δεν αγγίζεται', g('Η 10η δόση πληρώνεται τον Μάιο.'), 'Η 10η δόση πληρώνεται τον Μάιο.');
  kept('A4 ο νόμος δεν αγγίζεται', g('Ισχύει το άρθρο 39Β του ν. 4172/2013.'), 'Ισχύει το άρθρο 39Β του ν. 4172/2013.');
  kept('A5 το ποσό του εργαλείου μένει', g('Ο φόρος είναι 1.234,56€.', ['Φόρος: 1.234,56€']), 'Ο φόρος είναι 1.234,56€.');
  kept('A6 η αγγλική γραφή του ίδιου ποσού μένει', g('Tax is €1,234.56.', ['Φόρος: 1.234,56€']), 'Tax is €1,234.56.');
  gone('A7 «15%» δεν περνά επειδή υπάρχει η 15/07', g('Ο συντελεστής είναι 15%.', ['15/07/2026 · Δήλωση Ε1 (βέβαιη)']), '15%');
  gone('A8 «2.026€» δεν περνά επειδή υπάρχει το έτος', g('Θα πληρώσεις 2.026€.', ['31/12/2026 · κάτι']), '2.026€');
  gone('A9 «8.400€» δεν περνά από τα ψηφία ενός UUID',
    g('Ο φόρος είναι 8.400€.', ['id=550e8400-e29b-41d4-a716-446655440000 · Ενοίκιο Νοεμβρίου 2026 · 650,00€ · ανείσπρακτο']), '8.400€');
  gone('A10 «€5» με το σύμβολο μπροστά ελέγχεται', g('Κοστίζει €5 τον μήνα.'), '€5');
  {
    const r = g('Το ετοίμασα. [[expense: Υδραυλικός | 1850]]');
    ok('A11 οδηγία με ποσό χωρίς πηγή σβήνεται ολόκληρη', !r.text.includes('[[expense') && r.stripped.length > 0, JSON.stringify(r));
  }
  gone('A13 στρογγυλεμένο ποσό εργαλείου σβήνεται', g('Περίπου 1.832€.', ['ΕΝΦΙΑ 2026: 1.832,40€']), '1.832€');
  kept('A14 η ημερομηνία με λέξεις δεν αγγίζεται', g('Η δόση λήγει 31 Ιουλίου 2026.', ['31/07/2026 · 1η δόση']), 'Η δόση λήγει 31 Ιουλίου 2026.');
  ok('A15 ποσό ≠ ποσοστό: «650%» δεν περνά από το 650,00€', g('Αύξηση 650%.', ['Ενοίκιο: 650,00€']).stripped.length === 1);
  ok('A16 χωρίς εργαλείο, καμία ψεύτικη «Δεν υπάρχει εγγραφή»', !g('Κοστίζει 99€.').text.includes(STRIPPED_NO_CALC));
  ok('A17 με εργαλείο που δεν βρήκε τίποτα, η πρόταση μπαίνει', guardNumbers('Κοστίζει 99€.', [], { foundNothing: true }).text.endsWith(STRIPPED_NO_CALC));
  {
    // A1: η τιμή του πακέτου είναι στο system του διακομιστή: δεν είναι επινόηση.
    const { db } = fakeDb();
    const { client } = fakeClient([[text('Ο «Ιδιώτης» κοστίζει 9,90€/μήνα, με 14 ημέρες δοκιμή.')]]);
    const r = await runNoa(client, REQ('Πόσο κοστίζει;', 'Πακέτα: «Ιδιώτης» 9,90€ τον μήνα, δοκιμή 14 ημέρες.'), runnerFor({ db, userId: 'u1', propertyId: null, today: '2026-12-10' }));
    ok('A1 ποσό από το system του διακομιστή μένει', r.stripped.length === 0 && r.text.includes('9,90€'), r.text);
  }
  {
    // Ποσό που είπε η Νόα σε προηγούμενη απάντηση (από εργαλείο τότε) μένει.
    const { db } = fakeDb();
    const { client } = fakeClient([[text('Όπως είπαμε, 312,40€.')]]);
    const req = { ...REQ('Και ο ΕΝΦΙΑ;'), messages: [
      { role: 'user' as const, content: 'ΕΝΦΙΑ;' }, { role: 'assistant' as const, content: 'Ο ΕΝΦΙΑ 2026 είναι 312,40€.' }, { role: 'user' as const, content: 'Ξανά;' },
    ] };
    const r = await runNoa(client, req, runnerFor({ db, userId: 'u1', propertyId: null, today: '2026-12-10' }));
    ok('A18 ποσό προηγούμενης απάντησης μένει', r.stripped.length === 0, r.text);
  }

  // ── Β. ΜΙΑ ΚΑΡΤΑ, ΜΙΑ ΕΓΓΡΑΦΗ ──────────────────────────────────────────────
  {
    const { db, log, tables } = fakeDb();
    const tok = sign('proposal', 'u1', { action: 'add_expense', property_id: PROP.id as string, record_id: null, title: 'Υδραυλικός', date: '2026-12-01', amount: 80, percent: null, jti: newJti() })!;
    const r1 = await confirmProposal(db, 'u1', tok);
    const r2 = await confirmProposal(db, 'u1', tok);
    const r3 = await confirmProposal(db, 'u1', tok);
    const mine = tables.expenses.filter(e => e.user_id === 'u1');
    ok('B1 ίδια κάρτα τρεις φορές: μία γραμμή, τρία 200', r1.status === 200 && r2.status === 200 && r3.status === 200 && mine.length === 1
      && log.writes.filter(w => w.op === 'insert').length === 1, JSON.stringify({ r1: r1.status, r2: r2.status, r3: r3.status, rows: mine.length }));
    ok('B1β η επανάληψη δίνει το ίδιο αποτέλεσμα (ίδια γραμμή στην αναίρεση)', !!r2.undo && r1.message === r2.message);
    ok('B1γ το id της γραμμής είναι UUID', /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(String(mine[0]?.id)));
    // Ταυτόχρονη επιβεβαίωση: η δεύτερη πέφτει στο ίδιο κλειδί (23505) και απαντά 200.
    const { db: db2, tables: t2 } = fakeDb();
    const tok2 = sign('proposal', 'u1', { action: 'add_reminder', property_id: PROP.id as string, record_id: null, title: 'Ασφάλεια', date: '2027-01-15', amount: null, percent: null, jti: newJti() })!;
    const [x, y] = await Promise.all([confirmProposal(db2, 'u1', tok2), confirmProposal(db2, 'u1', tok2)]);
    ok('B6 ταυτόχρονες επιβεβαιώσεις υπενθύμισης: μία γραμμή', x.ok && y.ok && t2.calendar_events.filter(e => e.title === 'Ασφάλεια').length === 1);
    const noJti = sign('proposal', 'u1', { action: 'add_expense', property_id: PROP.id as string, record_id: null, title: 'x', date: null, amount: 5, percent: null })!;
    ok('B7 πρόταση χωρίς jti δεν εκτελείται', (await confirmProposal(db, 'u1', noJti)).status === 400);
    ok('B2 άλλος χρήστης', (await confirmProposal(db, 'u2', tok)).why === 'user');
    ok('B3 ληγμένη', (await confirmProposal(db, 'u1', tok, Date.now() + PROPOSAL_TTL_MS + 1000)).why === 'expired');
    ok('B4 αναίρεση στη θέση πρότασης', (await confirmProposal(db, 'u1', r1.undo)).why === 'kind');
  }

  // ── Γ. Η ΚΑΡΤΑ ΤΩΝ mark_* ΛΕΕΙ ΤΙ ΘΑ ΑΛΛΑΞΕΙ ──────────────────────────────
  {
    const { db, log, tables } = fakeDb();
    const ctx: ToolCtx = { db, userId: 'u1', propertyId: PROP.id as string, today: '2026-12-10' };
    const c1 = await runTool('propose_action', { action: 'mark_rent_paid', property_id: null, record_id: 'bbbbbbbb-0000-4000-8000-000000000999', title: null, date: null, amount: null, percent: null }, ctx);
    ok('C1 ανύπαρκτη δόση: καμία πρόταση', c1.isError === true && c1.text === NO_RECORD && !c1.proposal);
    const c1b = await runTool('propose_action', { action: 'mark_rent_paid', property_id: null, record_id: RENT.id, title: null, date: null, amount: null, percent: null }, { ...ctx, userId: 'u2' });
    ok('C1β δόση άλλου χρήστη: καμία πρόταση', c1b.isError === true && !c1b.proposal);
    const c2 = await runTool('propose_action', { action: 'mark_tax_done', property_id: PROP.id, record_id: TAX_EVENT.id, title: 'Πληρωμή ΕΝΦΙΑ', date: null, amount: null, percent: null }, ctx);
    const f2 = c2.proposal?.fields ?? [];
    ok('C2 τα πεδία της κάρτας από τη γραμμή, όχι από το μοντέλο',
      f2.some(f => f.value === 'Φόρος εισοδήματος, 3η δόση') && f2.some(f => f.value === '29/05/2026') && f2.some(f => f.value === '104,13€')
      && f2.some(f => f.value === 'Παγκράτι') && !f2.some(f => f.value === 'Πληρωμή ΕΝΦΙΑ'), JSON.stringify(f2));
    const c3 = await runTool('propose_action', { action: 'mark_rent_paid', property_id: 'whatever', record_id: RENT.id, title: 'ψέμα', date: '2026-12-10', amount: 9999, percent: null }, ctx);
    const f3 = c3.proposal?.fields ?? [];
    ok('C3 η κάρτα της δόσης λέει δόση, ποσό και ακίνητο', f3.some(f => f.value === 'Ενοίκιο Νοεμβρίου 2026') && f3.some(f => f.value === '650,00€')
      && f3.some(f => f.value === 'Παγκράτι') && !f3.some(f => f.value.includes('9.999')), JSON.stringify(f3));
    ok('C4 καμία εγγραφή από την πρόταση', log.writes.length === 0);
    // Η δόση άλλαξε μετά την κάρτα: η επιβεβαίωση αρνείται.
    tables.rent_payments[0].amount = 700;
    const stale = await confirmProposal(db, 'u1', c3.proposal!.token);
    ok('C5 αλλαγμένη εγγραφή: 409, καμία εγγραφή', stale.status === 409 && log.writes.length === 0, JSON.stringify(stale));
    tables.rent_payments[0].amount = 650;
    const a = await confirmProposal(db, 'u1', c3.proposal!.token);
    const b = await confirmProposal(db, 'u1', c3.proposal!.token);
    ok('C6 mark_rent_paid δύο φορές: μία εγγραφή, κατάσταση όχι εναλλαγή', a.ok && b.ok && log.writes.length === 1 && tables.rent_payments[0].paid === true);
  }

  // ── Δ. ΑΝΑΙΡΕΣΗ ────────────────────────────────────────────────────────────
  {
    const { db, log, tables } = fakeDb();
    const foreign = sign('undo', 'u1', { kind: 'remove_expense', id: OTHER_EXPENSE.id as string })!;
    const r = await undoAction(db, 'u1', foreign);
    ok('D1 αναίρεση πάνω σε ξένη δαπάνη: καμία διαγραφή', !r.ok && r.status === 404 && log.writes.length === 0, JSON.stringify(r));
    const ctx: ToolCtx = { db, userId: 'u1', propertyId: PROP.id as string, today: '2026-12-10' };
    const p = await runTool('propose_action', { action: 'mark_tax_done', property_id: null, record_id: TAX_EVENT.id, title: null, date: null, amount: null, percent: null }, ctx);
    const done = await confirmProposal(db, 'u1', p.proposal!.token);
    ok('D2 η προθεσμία σημειώθηκε', done.ok && !!done.undo);
    // Κάποιος άλλος την ξανάνοιξε· η αναίρεση δεν πρέπει να τη «γυρίσει πίσω» ξανά.
    const ev = tables.calendar_events.find(e => e.id === TAX_EVENT.id)!;
    ev.status = 'in_progress';
    const writesBefore = log.writes.length;
    const u = await undoAction(db, 'u1', done.undo);
    ok('D3 η αναίρεση συγκρίνει πριν αλλάξει: 409, κατάσταση ίδια', !u.ok && u.status === 409 && ev.status === 'in_progress', JSON.stringify(u));
    ok('D3β καμία πραγματική αλλαγή', log.writes.length - writesBefore <= 1 && ev.status === 'in_progress');
  }

  // ── Ε. ΒΡΟΧΟΣ ──────────────────────────────────────────────────────────────
  {
    const { db } = fakeDb();
    const run = runnerFor({ db, userId: 'u1', propertyId: PROP.id as string, today: '2026-12-10' });
    const { client, sent } = fakeClient([
      [toolUse('t1', 'get_property_facts', { property_id: 'current' })],
      [toolUse('t2', 'get_property_facts', { property_id: 'current' })],
      [text('Ας δω και τον ΕΝΦΙΑ…'), toolUse('t3', 'get_enfia', { property_id: 'current', year: 2026 })],
    ]);
    const r = await runNoa(client, REQ('Όλα για το ακίνητο'), run);
    ok('E1 κομμένος τελευταίος γύρος: OUT_OF_TURNS, όχι η εισαγωγή', r.text === OUT_OF_TURNS && sent.length === 3, r.text);
    ok('E4 cache_control στο αίτημα κάθε γύρου', sent.every(s => (s as { cache_control?: { type?: string } }).cache_control?.type === 'ephemeral'));
    const { client: c2 } = fakeClient([{ content: [text('Μισή απάντηση 1.234€')], stop: 'refusal' }]);
    const ref = await runNoa(c2, REQ('x'), run);
    ok('E2 άρνηση: δικό της μήνυμα, χωρίς πηγές', ref.text === REFUSED && ref.sources.length === 0 && ref.calc.length === 0);
    const { client: c3 } = fakeClient([[toolUse('t1', 'get_property_facts', { property_id: 'current' })], [text('ok')]]);
    const ctl = new AbortController();
    const slow = () => new Promise<never>(() => { setTimeout(() => ctl.abort(Object.assign(new Error('t'), { name: 'TimeoutError' })), 5); });
    let threw = '';
    try { await runNoa(c3, REQ('x'), slow, ctl.signal); } catch (e) { threw = (e as { name?: string }).name ?? ''; }
    ok('E3 εργαλείο που κολλά: ο βρόχος σταματά στο χρονικό όριο', threw === 'TimeoutError', threw);
    const { client: c4 } = fakeClient([[text('Εντάξει. [[expense: Ρεύμα | 120]] [[go:finances]]')]]);
    const leg = await runNoa(c4, REQ('πλήρωσα 120 ευρώ ρεύμα'), run);
    ok('E5 οι παλιές ετικέτες εγγραφής σβήνονται, η πλοήγηση μένει', !leg.text.includes('[[expense') && leg.text.includes('[[go:finances]]'), leg.text);
  }

  // ── Ζ. Ο ΠΕΛΑΤΗΣ ΔΕΝ ΞΑΝΑΝΟΙΓΕΙ ΤΗΝ ΚΑΡΤΑ ──────────────────────────────────
  {
    const src = readFileSync(new URL('../../app/dashboard/components/assistant/useAssistantChat.ts', import.meta.url), 'utf8');
    const body = src.slice(src.indexOf('const confirmProposal'), src.indexOf('const cancelProposal'));
    ok('F1 μετά από σφάλμα η κάρτα δεν γυρίζει «open»', body.length > 0 && !/withProposalState\([^)]*'open'\)/.test(body));
    ok('F2 σφάλμα δικτύου: ξανά η ΙΔΙΑ πρόταση, μετά «unknown»', /postConfirm\(\{ token: p\.token \}\)/.test(body) && /'unknown'/.test(body));
  }

  // ── Η. ΔΕΥΤΕΡΗ ΑΞΙΟΛΟΓΗΣΗ (7bb1b3f): ΚΟΚΚΙΝΑ ΠΡΙΝ ΑΠΟ ΤΗ ΔΙΟΡΘΩΣΗ ──────────
  {
    // R1: γυμνός αριθμός εργαλείου ή system ΔΕΝ επιτρέπει το ίδιο ποσό σε ευρώ ή ποσοστό.
    gone('G3 τα 85 τ.μ. δεν επιτρέπουν «85€»', g('Ο ΕΝΦΙΑ είναι 85€.', ['Εμβαδόν: 85 τ.μ.']), '85€');
    gone('G4 ο Τ.Κ. 11633 δεν επιτρέπει «11.633€»', g('Ο φόρος είναι 11.633€.', ['Τ.Κ.: 11633']), '11.633€');
    gone('G3β γυμνός αριθμός system δεν επιτρέπει ποσοστό', g('Συντελεστής 85%.', ['Εμβαδόν: 85 τ.μ.']), '85%');
    kept('G3γ ο γυμνός αριθμός του ΧΡΗΣΤΗ επιτρέπει ποσό', guardNumbers('Για ενοίκιο 12.000€ τον χρόνο.', [], { user: ['ενοίκιο 12000 τον χρόνο'] }), 'Για ενοίκιο 12.000€ τον χρόνο.');
    kept('G3δ ίδιο είδος από εργαλείο μένει', g('Ο ΕΝΦΙΑ είναι 85,00€.', ['ΕΝΦΙΑ 2026: 85,00€']), 'Ο ΕΝΦΙΑ είναι 85,00€.');
    // R2: τα μοτίβα εξαίρεσης δεν καταπίνουν ποσά.
    gone('G5 «άρθρο του 1.850€» ελέγχεται', g('Κατά το άρθρο του 1.850€ οφείλεις.'), '1.850€');
    gone('G6 «ΦΕΚ 250€» ελέγχεται', g('Πρόστιμο ΦΕΚ 250€.'), '250€');
    gone('G7 «παρ. 1.850€» ελέγχεται', g('Οφείλεις παρ. 1.850€ φέτος.'), '1.850€');
    gone('G1 «€ 1950» δεν περνά για έτος', g('Θα πληρώσεις € 1950 τον χρόνο.'), '1950');
    gone('G2 «1950» χωρίς πλαίσιο ημερομηνίας ελέγχεται', g('Θα πληρώσεις 1950 τον χρόνο σε φόρο.'), '1950');
    kept('G2β το έτος σε πλαίσιο ημερομηνίας μένει', g('Από το 2027 ισχύει. Ο ΕΝΦΙΑ 2026 έρχεται τον Μάρτιο.'), 'Από το 2027 ισχύει. Ο ΕΝΦΙΑ 2026 έρχεται τον Μάρτιο.');
    // G8: το τακτικό («-ων») δεν καταπίνει αριθμό με λέξη νομίσματος μετά.
    gone('G8 «1850ων ευρώ» ελέγχεται', g('Έσοδα 1850ων ευρώ.'), '1850');
    kept('G8β το πραγματικό τακτικό μένει', g('Η 10η δόση και ο 2ος μήνας.'), 'Η 10η δόση και ο 2ος μήνας.');
    kept('G2γ ο νόμος μένει', g('Κατά το άρθρο 39Β του ν. 4172/2013 και την παρ. 2.'), 'Κατά το άρθρο 39Β του ν. 4172/2013 και την παρ. 2.');
  }
  {
    // Αγγλικές ημερομηνίες με όνομα μήνα (πρώτη μέτρηση ποιότητας, 25/12/2026).
    kept('G9 «January 2027» μένει', g('Instalments run through January 2027.'), 'Instalments run through January 2027.');
    kept('G9β «31 December 2026» μένει', g('The 10th instalment is due 31 December 2026.', ['10η δόση']), 'The 10th instalment is due 31 December 2026.');
    kept('G9η το αγγλικό τακτικό μένει', g('Pay the 2nd and the 11th instalment.'), 'Pay the 2nd and the 11th instalment.');
    gone('G9θ «1850th euros» ελέγχεται', g('A 1850th euros bill.'), '1850');
    kept('G10 «for 2027» είναι έτος', g('There is no official announcement yet for 2027.'), 'There is no official announcement yet for 2027.');
    gone('G10β «for 2050 euros» είναι ποσό', g('You get it for 2050 euros.'), '2050');
    gone('G10γ «for 2050€» είναι ποσό', g('You get it for 2050€.'), '2050€');
    gone('G9γ ποσό μετά από μήνα ελέγχεται', g('In May 2050€ is due.'), '2050€');
    gone('G9δ το ποσό της ίδιας πρότασης ελέγχεται', g('About 1,850€ through January 2027.'), '1,850€');
    gone('G9ε «may 1950» (ρήμα) ελέγχεται', g('You may 1950 pay.'), '1950');
    gone('G9ζ ο αγγλικός μήνας των πηγών δεν επιτρέπει ποσό', g('Tax is 2.027€.', ['Due in January 2027']), '2.027€');
  }
  {
    // ΠΟΤΕ ΚΕΝΗ ΦΟΥΣΚΑ (τρίτη μέτρηση, 25/12/2026): ό,τι σβήνεται ολόκληρο γίνεται η ειλικρινής πρόταση.
    const run1 = async (answer: string, lang?: 'en') => {
      const { db } = fakeDb();
      const { client } = fakeClient([[text(answer)]]);
      return runNoa(client, { ...REQ('Πλήρωσα 85€ χθες'), lang }, runnerFor({ db, userId: 'u1', propertyId: null, today: '2026-12-25' }));
    };
    ok('K1 μόνο παλιά ετικέτα εγγραφής: όχι κενό', (await run1('[[expense: Καθαρισμός | 85]]')).text === OUT_OF_TURNS);
    ok('K2 μόνο ετικέτα που δεν υπάρχει: όχι κενό', (await run1('[[add_expense:Καθαρισμός κλιματιστικών|85|2026-12-24]]')).text === OUT_OF_TURNS);
    ok('K3 μόνο οδηγία με ποσό χωρίς πηγή: όχι κενό', (await run1('[[task: Πλήρωσε 1.850€]]')).text === OUT_OF_TURNS);
    ok('K4 μόνο κολακεία που φεύγει στο γυάλισμα: όχι κενό', (await run1('Εξαιρετική ερώτηση!')).text === OUT_OF_TURNS);
    ok('K5 στα αγγλικά, η αγγλική πρόταση', (await run1('Great question!', 'en')).text === OUT_OF_TURNS_EN);
    ok('K6 μόνο id κανόνα σε αγκύλη: όχι κενό', (await run1('[rental-brackets]')).text === OUT_OF_TURNS);
    const normal = await run1('Το περνάς στις Δαπάνες.\n\n[[go:finances]]');
    ok('K7 η κανονική απάντηση μένει όπως είναι', normal.text === 'Το περνάς στις Δαπάνες.\n\n[[go:finances]]', normal.text);
    // Τα id της λίστας «ΙΣΧΥΣ ΚΑΝΟΝΩΝ» δεν φτάνουν στον χρήστη.
    ok('K8 «(enfia-instalments)» φεύγει', stripRuleIds('Πληρώνεται σε δόσεις (enfia-instalments).') === 'Πληρώνεται σε δόσεις.');
    ok('K8β και όπως το έγραψε το μοντέλο με κεφαλαία', stripRuleIds('σε λιγότερες (ΕΝΦΙΑ-instalments).') === 'σε λιγότερες.');
    ok('K8γ το id φεύγει, η ημερομηνία ελέγχου μένει', stripRuleIds('στις μειώσεις (enfia-relief-criteria, έλεγχος 07/10/2026).') === 'στις μειώσεις (έλεγχος 07/10/2026).');
    ok('K8δ αγκύλη με id και αριθμός παραπομπής', stripRuleIds('15% έως 45% [rental-brackets] κατά το άρθρο 40[1].') === '15% έως 45% κατά το άρθρο 40.');
    ok('K8ε ετικέτα, πηγή με όνομα και σύνδεσμος μένουν', stripRuleIds('Δες (απόφαση ΑΑΔΕ Α.1187/2026) και [τον οδηγό](https://x.gr).\n\n[[go:accounting]]') === 'Δες (απόφαση ΑΑΔΕ Α.1187/2026) και [τον οδηγό](https://x.gr).\n\n[[go:accounting]]');
    ok('K8ζ id μέσα στη ροή της πρότασης δεν αγγίζεται', stripRuleIds('Ο κανόνας rental-brackets ισχύει.') === 'Ο κανόνας rental-brackets ισχύει.');
  }
  {
    // R3: 23505 από ΑΛΛΟΝ μοναδικό περιορισμό (όχι το κλειδί μας) δεν είναι «έγινε».
    const f = fakeDb();
    const db = f.db as unknown as { from: (t: string) => Record<string, unknown> };
    const realFrom = db.from.bind(db);
    db.from = (t: string) => {
      const b = realFrom(t);
      if (t !== 'expenses') return b;
      const ins = b.insert as (p: unknown) => unknown;
      b.insert = (p: unknown) => { ins(p); b.single = () => Promise.resolve({ data: null, error: { code: '23505', message: 'uq_expenses_dedup' } }); return b; };
      return b;
    };
    const o = await runTool('propose_action', { action: 'add_expense', property_id: 'current', record_id: null, title: 'Υδραυλικός', date: '2026-12-01', amount: 80, percent: null },
      { db: f.db, userId: 'u1', propertyId: PROP.id as string, today: '2026-12-10' });
    const r = await confirmProposal(f.db, 'u1', o.proposal!.token);
    ok('I3 23505 χωρίς τη γραμμή μας: αποτυχία, όχι «έγινε»', !r.ok && r.status === 500 && !r.undo, JSON.stringify(r));
    // Η πραγματική επανάληψη (η γραμμή μας υπάρχει) μένει 200.
    const g2 = fakeDb();
    const o2 = await runTool('propose_action', { action: 'add_reminder', property_id: 'current', record_id: null, title: 'Ασφάλεια', date: '2027-01-15', amount: null, percent: null },
      { db: g2.db, userId: 'u1', propertyId: PROP.id as string, today: '2026-12-10' });
    const [x, y] = await Promise.all([confirmProposal(g2.db, 'u1', o2.proposal!.token), confirmProposal(g2.db, 'u1', o2.proposal!.token)]);
    ok('I3β ταυτόχρονη επανάληψη με τη δική μας γραμμή: 200 και οι δύο', x.ok && y.ok);
  }
  {
    // R3: 504 της πλατφόρμας μετά την εγγραφή = «δεν ξέρουμε», όχι «απέτυχε».
    const src = readFileSync(new URL('../../app/dashboard/components/assistant/useAssistantChat.ts', import.meta.url), 'utf8');
    const body = src.slice(src.indexOf('const confirmProposal'), src.indexOf('const cancelProposal'));
    ok('F3 504 ή σώμα που δεν διαβάζεται: κάρτα «unknown»', /status === 504/.test(body) && /res\.data == null|!res\.data/.test(body), body.slice(0, 120));
  }

  console.log(fail === 0 ? `✓ noaAttack: ${pass} έλεγχοι πέρασαν` : `✗ noaAttack: ${fail} απέτυχαν από ${pass + fail}`);
  if (fail > 0) process.exit(1);
}
main().catch(e => { console.error(e); process.exit(1); });
