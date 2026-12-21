// ═══════════════════════════════════════════════════════════════════════════
// /api/mcp: Ο ΔΙΑΚΟΜΙΣΤΗΣ MCP ΓΙΑ ΤΟΝ CLAUDE, ΤΟ ChatGPT ΚΑΙ ΚΑΘΕ ΒΟΗΘΟ AI
// ─────────────────────────────────────────────────────────────────────────
// Streamable HTTP χωρίς συνεδρία, με το επίσημο SDK (@modelcontextprotocol/
// server). Τέσσερα εργαλεία μόνο ανάγνωσης: ΕΝΦΙΑ, φόρος ενοικίων, προθεσμίες
// και οδηγοί (lib/mcp/tools.ts). Η τεκμηρίωση για τους καταλόγους είναι στο /mcp.
//
// ΔΗΜΟΣΙΑ, ΧΩΡΙΣ ΤΑΥΤΟΤΗΤΑ, ΕΠΙΤΗΔΕΣ (guard-api-auth: `serveMcp(`). Τον
// διακομιστή τον καλούν οι διακομιστές της Anthropic και της OpenAI, όχι
// περιηγητής με cookie· δεν υπάρχει χρήστης να ταυτοποιηθεί. Γι' αυτό:
//   · δεν διαβάζει cookie, βάση, συνεδρία ή μυστικό· δεν γράφει τίποτα·
//   · όριο ανά διεύθυνση στη μνήμη (lib/erevna/limiter.ts, το ίδιο με την έρευνα)·
//   · σώμα έως 16 KB και κάθε όρισμα με όρια (lib/mcp/server.ts).
// Τα εργαλεία με λογαριασμό (OAuth) έρχονται σε επόμενο PR.
//
// Ο ΚΩΔΙΚΑΣ ΦΟΡΤΩΝΕΤΑΙ ΜΕ `import()` στο πρώτο αίτημα: το SDK και οι
// υπολογιστές μένουν σε αυτή τη συνάρτηση (scripts/server-weight.mjs).
// ═══════════════════════════════════════════════════════════════════════════
import type { McpHttpHandler } from '@modelcontextprotocol/server';
import { createLimiter, clientKey } from '@/lib/erevna/limiter';

// Εξήντα κλήσεις το λεπτό ανά διεύθυνση: μια συνομιλία κάνει λίγες, ένα
// σενάριο σε βρόχο όχι. Κάθε στιγμιότυπο έχει τη δική του μνήμη: φρένο, όχι εγγύηση.
const limiter = createLimiter({ limit: 60, windowMs: 60_000, maxKeys: 5_000 });
const MAX_BODY = 16 * 1024;

// Χωρίς cookie και χωρίς διαπιστευτήρια: ο αστερίσκος δεν ανοίγει τίποτα
// ιδιωτικό και αφήνει τον MCP Inspector του περιηγητή να μιλήσει απευθείας.
const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version',
};

let handler: Promise<McpHttpHandler> | null = null;
const loadHandler = () => (handler ??= Promise.all([import('@modelcontextprotocol/server'), import('@/lib/mcp/server')])
  .then(([sdk, mcp]) => sdk.createMcpHandler(() => mcp.createMcpServer(), {
    legacy: 'stateless', maxRequestBodySize: MAX_BODY, keepAliveMs: 0,
  })));

const withCors = (res: Response): Response => {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  headers.set('Cache-Control', 'no-store');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
};

/** Ενα αίτημα MCP: όριο ρυθμού, μετά το SDK. */
async function serveMcp(req: Request): Promise<Response> {
  if (!limiter.take(clientKey(req.headers))) {
    return withCors(Response.json(
      { jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Too many requests. Try again in a minute.' } },
      { status: 429, headers: { 'Retry-After': '60' } },
    ));
  }
  return withCors(await (await loadHandler()).fetch(req));
}

export async function POST(req: Request) { return serveMcp(req); }
export async function GET(req: Request) { return serveMcp(req); }
export async function DELETE(req: Request) { return serveMcp(req); }
export function OPTIONS() { return new Response(null, { status: 204, headers: CORS }); }
