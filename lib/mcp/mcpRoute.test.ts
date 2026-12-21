// npx tsx lib/mcp/mcpRoute.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΙΑΚΟΜΙΣΤΗΣ MCP ΑΠΟ ΤΗΝ ΠΟΡΤΑ ΤΟΥ (app/api/mcp/route.ts)
// ─────────────────────────────────────────────────────────────────────────
// Ενας πλήρης κύκλος όπως τον κάνει ο Claude ή το ChatGPT: `initialize`,
// `tools/list`, `tools/call`, πάνω στον χειριστή της διαδρομής, χωρίς δίκτυο.
// Και όσα η διαδρομή υπόσχεται για τον εαυτό της: όριο ρυθμού, CORS χωρίς
// διαπιστευτήρια, καμία ανάγνωση cookie, βάσης ή μυστικού.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { POST, OPTIONS } from '@/app/api/mcp/route';
import { athensToday } from '@/lib/core/time';
import { ASSISTANT_DISCLAIMER } from '@/lib/legal/assistantDisclaimer';
import { enfiaEstimate, rentTaxEstimate } from './tools';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const VERSION = '2025-06-18';
let id = 0;
type Rpc = { result?: Record<string, unknown> & { tools?: Tool[]; structuredContent?: Record<string, unknown>; isError?: boolean }; error?: { code: number } };
type Tool = { name: string; title?: string; description?: string; annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean }; inputSchema: { properties?: Record<string, unknown> } };

async function rpc(method: string, params: unknown, ip = '203.0.113.1'): Promise<{ status: number; body: Rpc | null; res: Response }> {
  const res = await POST(new Request('https://properwise.gr/api/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': VERSION, 'x-forwarded-for': ip },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
  }));
  const text = await res.text();
  // Η απάντηση έρχεται ως JSON ή ως ένα γεγονός SSE: «data: {…}».
  const json = text.trim().startsWith('{') ? text : text.split('\n').find(l => l.startsWith('data:'))?.slice(5) ?? '';
  let body: Rpc | null = null;
  try { body = JSON.parse(json); } catch { /* κενό */ }
  return { status: res.status, body, res };
}

async function main() {
  // ── initialize ─────────────────────────────────────────────────────────
  const init = await rpc('initialize', { protocolVersion: VERSION, capabilities: {}, clientInfo: { name: 'test', version: '1' } });
  ok(`initialize: 200 (${init.status})`, init.status === 200);
  const info = init.body?.result?.serverInfo as { name?: string; title?: string } | undefined;
  ok('initialize: όνομα και τίτλος', info?.name === 'properwise' && info?.title === 'PROPERWISE');
  ok('initialize: δηλώνει εργαλεία', !!(init.body?.result?.capabilities as { tools?: unknown } | undefined)?.tools);
  ok('initialize: CORS χωρίς διαπιστευτήρια', init.res.headers.get('access-control-allow-origin') === '*' && !init.res.headers.get('access-control-allow-credentials'));
  ok('initialize: καμία αποθήκευση στη μνήμη ενδιάμεσων', init.res.headers.get('cache-control') === 'no-store');

  // ── tools/list ─────────────────────────────────────────────────────────
  const list = await rpc('tools/list', {});
  const tools = list.body?.result?.tools ?? [];
  ok(`tools/list: τα τέσσερα εργαλεία (${tools.map(t => t.name).join(', ')})`,
    ['enfia_estimate', 'rental_tax_estimate', 'tax_deadlines', 'find_guide'].every(n => tools.some(t => t.name === n)) && tools.length === 4);
  ok('tools/list: όνομα έως 64 χαρακτήρες, μόνο [a-z_]', tools.every(t => t.name.length <= 64 && /^[a-z_]+$/.test(t.name)));
  ok('tools/list: τίτλος και περιγραφή σε κάθε εργαλείο', tools.every(t => !!t.title && !!t.description && t.description.length <= 300));
  ok('tools/list: μόνο ανάγνωση', tools.every(t => t.annotations?.readOnlyHint === true && t.annotations?.destructiveHint === false));
  // Οι κατάλογοι κόβουν περιγραφές που δίνουν εντολές στο μοντέλο.
  const words = JSON.stringify(tools).toLowerCase();
  ok('tools/list: καμία οδηγία προς το μοντέλο', !/(ignore|always|must|never|you are|system prompt|instead of)/.test(words));
  ok('tools/list: κανένα πεδίο για κωδικούς ή τράπεζα', !/(password|taxisnet|iban|token|credential|username)/.test(words));
  // Ο όροφος και η παλαιότητα από τους πίνακες της μηχανής.
  const enfia = tools.find(t => t.name === 'enfia_estimate');
  ok('enfia_estimate: όροφος και παλαιότητα ως κατάλογος', JSON.stringify(enfia?.inputSchema.properties?.floor).includes('fifth_plus')
    && JSON.stringify(enfia?.inputSchema.properties?.age).includes('y26_plus'));

  // ── tools/call ─────────────────────────────────────────────────────────
  const today = athensToday();
  const args = { sqm: 120, zone_price: 2600, floor: 'fifth_plus', age: 'y0_4', ownership_pct: 50 };
  const call = await rpc('tools/call', { name: 'enfia_estimate', arguments: args });
  const sc = call.body?.result?.structuredContent;
  ok(`tools/call ΕΝΦΙΑ: ίδιο ποσό με το lib (${sc?.annual_eur})`, sc?.annual_eur === (enfiaEstimate(args, today) as { annual_eur: number }).annual_eur);
  ok('tools/call ΕΝΦΙΑ: γραμμή «όχι συμβουλή» και σύνδεσμος', sc?.disclaimer === ASSISTANT_DISCLAIMER && String(sc?.url).includes('from=assistant'));
  const text = (call.body?.result?.content as { type: string; text: string }[] | undefined)?.[0];
  ok('tools/call ΕΝΦΙΑ: και ως κείμενο JSON', text?.type === 'text' && JSON.parse(text.text).annual_eur === sc?.annual_eur);

  const rent = await rpc('tools/call', { name: 'rental_tax_estimate', arguments: { monthly_rent: 900, months: 12 } });
  ok('tools/call ενοίκια: ίδιος φόρος με το lib', rent.body?.result?.structuredContent?.tax_eur === (rentTaxEstimate({ monthly_rent: 900, months: 12 }, today) as { tax_eur: number }).tax_eur);

  const dl = await rpc('tools/call', { name: 'tax_deadlines', arguments: { month: '1999-01' } });
  ok('tools/call προθεσμίες: μήνας εκτός ορίων = σφάλμα με τη γραμμή', dl.body?.result?.isError === true && dl.body?.result?.structuredContent?.disclaimer === ASSISTANT_DISCLAIMER);

  const bad = await rpc('tools/call', { name: 'enfia_estimate', arguments: { sqm: -5, zone_price: 1e9, floor: 'roof', age: 'y0_4' } });
  ok('tools/call: όρια στα ορίσματα', bad.body?.result?.isError === true);
  const huge = await rpc('tools/call', { name: 'find_guide', arguments: { query: 'x'.repeat(20_000) } });
  ok(`σώμα πάνω από 16 KB: απορρίπτεται (${huge.status})`, huge.status === 413);
  const unknown = await rpc('tools/call', { name: 'run_anything', arguments: {} });
  ok('άγνωστο εργαλείο: σφάλμα, όχι εκτέλεση', !!unknown.body?.error || unknown.body?.result?.isError === true);

  // ── όριο ρυθμού ────────────────────────────────────────────────────────
  let last = 0;
  for (let i = 0; i < 61; i++) last = (await rpc('tools/list', {}, '198.51.100.7')).status;
  ok(`όριο ρυθμού: η 61η κλήση του λεπτού παίρνει 429 (${last})`, last === 429);
  ok('όριο ρυθμού: άλλη διεύθυνση περνά', (await rpc('tools/list', {}, '198.51.100.8')).status === 200);

  // ── preflight ──────────────────────────────────────────────────────────
  const pre = OPTIONS();
  ok('OPTIONS: 204 με CORS', pre.status === 204 && pre.headers.get('access-control-allow-methods')?.includes('POST') === true);

  // ── η διαδρομή δεν αγγίζει τίποτα ιδιωτικό ─────────────────────────────
  const src = ['app/api/mcp/route.ts', 'lib/mcp/server.ts', 'lib/mcp/tools.ts'].map(f => readFileSync(f, 'utf8')).join('\n');
  ok('χωρίς cookie, βάση, συνεδρία ή μυστικό', !/cookies\(|createClient|createServiceClient|auth\.getUser|process\.env|supabase/.test(src));
  // Η Νόα δεν λέγεται «βοηθός» και δεν διαβάζει το myDATA.
  ok('χωρίς υπόσχεση για myDATA', !/myDATA/i.test(src));

  if (fail) { console.error(`✗ mcp/route: ${fail} απέτυχαν από ${pass + fail}`); process.exit(1); }
  console.log(`✓ mcp/route: ${pass} έλεγχοι πέρασαν`);
}

main().catch(e => { console.error(e); process.exit(1); });
