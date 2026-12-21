// npx tsx lib/mcp/edge.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΙΑΚΟΜΙΣΤΗΣ MCP ΑΠΟ ΤΗΝ ΠΟΡΤΑ ΤΟΥ, ΟΠΩΣ ΑΝΕΒΑΙΝΕΙ (supabase/functions/mcp)
// ─────────────────────────────────────────────────────────────────────────
// Πρώτα: το engine.mjs που ανεβαίνει είναι ο ΣΗΜΕΡΙΝΟΣ κώδικας. Μια αλλαγή
// στον ΕΝΦΙΑ χωρίς `npm run mcp:edge` θα άφηνε τον βοηθό με τον παλιό αριθμό.
// Μετά: ένας πλήρης κύκλος όπως τον κάνει ο Claude ή το ChatGPT (`initialize`,
// `tools/list`, `tools/call`) πάνω ΣΤΟ ΙΔΙΟ ΤΟ ΑΡΧΕΙΟ που ανεβαίνει, χωρίς
// δίκτυο. Και όσα υπόσχεται για τον εαυτό του: όριο ρυθμού, CORS χωρίς
// διαπιστευτήρια, καμία ανάγνωση cookie, βάσης ή μυστικού.
// ═══════════════════════════════════════════════════════════════════════════
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { athensToday } from '@/lib/core/time';
import { ASSISTANT_DISCLAIMER } from '@/lib/legal/assistantDisclaimer';
import { enfiaEstimate, rentTaxEstimate, shortTermEstimate, mortgageEstimate, electricityTariffCompare } from './tools';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

const VERSION = '2025-06-18';
let id = 0;
type Rpc = { result?: Record<string, unknown> & { tools?: Tool[]; structuredContent?: Record<string, unknown>; isError?: boolean }; error?: { code: number } };
type Tool = { name: string; title?: string; description?: string; annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean }; inputSchema: { properties?: Record<string, unknown> } };

type Handle = (req: Request) => Promise<Response>;
let handleMcp: Handle;

async function rpc(method: string, params: unknown, ip = '203.0.113.1'): Promise<{ status: number; body: Rpc | null; res: Response }> {
  const res = await handleMcp(new Request('https://properwise.gr/api/mcp', {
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
  // ── το αρχείο που ανεβαίνει είναι ο σημερινός κώδικας ──────────────────
  // Μεταβλητή διαδρομή: το .mjs δεν έχει τύπους και ο tsc δεν το ψάχνει.
  const script = '../../scripts/build-mcp-edge.mjs';
  const { bundleEngine, ENGINE } = await import(script) as { bundleEngine: () => Promise<string>; ENGINE: string };
  const fresh = await bundleEngine();
  ok(`${ENGINE} ενημερωμένο (αλλιώς: npm run mcp:edge)`, readFileSync(ENGINE, 'utf8') === fresh);
  ({ handleMcp } = await import(pathToFileURL(ENGINE).href) as { handleMcp: Handle });
  // ── ό,τι ΔΕΝ ανεβαίνει (CodeQL στο #836) ─────────────────────────────
  // (α) Ο επικυρωτής JSON Schema του SDK (@cfworker/json-schema) έφερνε τις
  // κανονικές εκφράσεις των μορφών (`url`, ReDoS σε «ftp://0.000…»). Ο
  // διακομιστής δεν τον καλεί ποτέ: μόνο το elicitation και το fromJsonSchema
  // τον χρειάζονται. Στη θέση του μπαίνει το lib/mcp/edgeShims.ts.
  // (β) Ο JIT του zod χτίζει κώδικα με `new Function` από τα κλειδιά του σχήματος.
  // Με `jitless` δεν καλείται και το `Doc` αντικαθίσταται με κέλυφος που αρνείται.
  const engine = readFileSync(ENGINE, 'utf8');
  ok('engine: χωρίς τον επικυρωτή @cfworker και τις εκφράσεις μορφών του', !/cfWorker|@cfworker|var URL_ =/.test(engine));
  ok('engine: χωρίς κατασκευή κώδικα από σχήμα (Doc.compile)', !/new F\(\.\.\.Object\.keys/.test(engine) && !/\bnew Function\(/.test(engine));
  ok('engine: ο zod τρέχει χωρίς JIT', /jitless: true/.test(engine));
  const fn = readFileSync('supabase/functions/mcp/index.ts', 'utf8');
  ok('η συνάρτηση σερβίρει το engine', /from '\.\/engine\.mjs'/.test(fn) && /Deno\.serve\(/.test(fn));
  const cfg = readFileSync('supabase/config.toml', 'utf8');
  ok('config.toml: δημόσια συνάρτηση χωρίς JWT', /\[functions\.mcp\]\s*\nenabled = true\s*\nverify_jwt = false/.test(cfg));
  const next = readFileSync('next.config.ts', 'utf8');
  ok('next.config.ts: το /api/mcp προωθείται στη συνάρτηση', /source: "\/api\/mcp"/.test(next) && next.includes('/functions/v1/mcp'));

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
  const NAMES = ['enfia_estimate', 'rental_tax_estimate', 'short_term_rental_estimate', 'rental_yield_estimate', 'mortgage_estimate',
    'renovation_tax_credit', 'electricity_tariff_compare', 'spiti_mou_3_status', 'tax_deadlines', 'find_guide'];
  ok(`tools/list: τα δέκα εργαλεία (${tools.map(t => t.name).join(', ')})`, NAMES.every(n => tools.some(t => t.name === n)) && tools.length === NAMES.length);
  ok('tools/list: όνομα έως 64 χαρακτήρες, μόνο [a-z0-9_]', tools.every(t => t.name.length <= 64 && /^[a-z0-9_]+$/.test(t.name)));
  ok('tools/list: τίτλος και περιγραφή σε κάθε εργαλείο', tools.every(t => !!t.title && !!t.description && t.description.length <= 400));
  // Δύο παραδείγματα ερώτησης σε κάθε περιγραφή, ένα ελληνικό και ένα αγγλικό: έτσι το μοντέλο διαλέγει σωστά εργαλείο.
  ok('tools/list: παράδειγμα ελληνικής και αγγλικής ερώτησης', tools.every(t => /E\.g\. «[^»]+» or "[^"]+"/.test(t.description ?? '')));
  // Κάθε αριθμός με όρια και κάθε κείμενο με μέγιστο μήκος (και καμία μορφή url/ip/email: δες engine).
  const props = tools.flatMap(t => Object.values(t.inputSchema.properties ?? {})) as { type?: string; maximum?: number; maxLength?: number; enum?: unknown[]; format?: string; items?: { maximum?: number } }[];
  ok('tools/list: όρια σε κάθε αριθμό και κείμενο', props.every(p => (p.type === 'number' || p.type === 'integer') ? p.maximum !== undefined
    : p.type === 'string' ? (p.enum !== undefined || p.maxLength !== undefined) : p.type === 'array' ? p.items?.maximum !== undefined : true));
  ok('tools/list: καμία μορφή url, ip ή email', props.every(p => !p.format));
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

  const str = await rpc('tools/call', { name: 'short_term_rental_estimate', arguments: { nightly_price: 80, occupancy_pct: 60, sqm: 75, monthly_rent: 700, cleaning_per_night_eur: 12 } });
  const strOut = str.body?.result?.structuredContent as { short_term?: { net_eur?: number }; url?: string } | undefined;
  ok('tools/call βραχυχρόνια: ίδια καθαρά με το lib', strOut?.short_term?.net_eur === shortTermEstimate({ nightly_price: 80, occupancy_pct: 60, sqm: 75, monthly_rent: 700, cleaning_per_night: 12 }, today).short_term.net_eur
    && String(strOut?.url).includes('from=assistant'));

  const loanArgs = { loan_amount: 150000, years: 25, rate_type: 'fixed', rate_pct: 3.4, monthly_income: 2000 } as const;
  const loan = (await rpc('tools/call', { name: 'mortgage_estimate', arguments: loanArgs })).body?.result?.structuredContent;
  ok('tools/call δάνειο: ίδια δόση με το lib', loan?.monthly_payment_eur === (mortgageEstimate(loanArgs) as { monthly_payment_eur: number }).monthly_payment_eur);
  const power = (await rpc('tools/call', { name: 'electricity_tariff_compare', arguments: { kwh: 300 } })).body?.result?.structuredContent;
  ok('tools/call ρεύμα: ίδιο φθηνότερο με το lib', JSON.stringify(power?.cheapest) === JSON.stringify(electricityTariffCompare({ kwh: 300 }, today).cheapest));
  const spiti = (await rpc('tools/call', { name: 'spiti_mou_3_status', arguments: {} })).body?.result?.structuredContent;
  ok('tools/call Σπίτι μου ΙΙΙ: κατάσταση και γραμμή «όχι συμβουλή»', !!spiti?.status && spiti?.disclaimer === ASSISTANT_DISCLAIMER);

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
  const pre = await handleMcp(new Request('https://properwise.gr/api/mcp', { method: 'OPTIONS' }));
  ok('OPTIONS: 204 με CORS', pre.status === 204 && pre.headers.get('access-control-allow-methods')?.includes('POST') === true);

  // ── η διαδρομή δεν αγγίζει τίποτα ιδιωτικό ─────────────────────────────
  const src = ['lib/mcp/http.ts', 'lib/mcp/server.ts', 'lib/mcp/tools.ts', 'supabase/functions/mcp/index.ts'].map(f => readFileSync(f, 'utf8')).join('\n');
  ok('χωρίς cookie, βάση, συνεδρία ή μυστικό', !/cookies\(|createClient|createServiceClient|auth\.getUser|process\.env|Deno\.env|@supabase\//.test(src));
  // Η Νόα δεν λέγεται «βοηθός» και δεν διαβάζει το myDATA.
  ok('χωρίς υπόσχεση για myDATA', !/myDATA/i.test(src));

  if (fail) { console.error(`✗ mcp/edge: ${fail} απέτυχαν από ${pass + fail}`); process.exit(1); }
  console.log(`✓ mcp/edge: ${pass} έλεγχοι πέρασαν`);
}

main().catch(e => { console.error(e); process.exit(1); });
