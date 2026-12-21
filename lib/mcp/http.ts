// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΙΑΚΟΜΙΣΤΗΣ MCP ΣΤΟ HTTP: ΟΡΙΟ ΡΥΘΜΟΥ, CORS ΚΑΙ ΤΟ ΕΠΙΣΗΜΟ SDK
// ─────────────────────────────────────────────────────────────────────────
// Streamable HTTP χωρίς συνεδρία, με το επίσημο SDK (@modelcontextprotocol/
// server). Πέντε εργαλεία μόνο ανάγνωσης (lib/mcp/tools.ts, lib/mcp/server.ts).
// Μία συνάρτηση `Request → Response`, χωρίς τίποτα του Next ή του Deno, ώστε
// να δοκιμάζεται στο Node και να τρέχει αυτούσια στη Supabase Edge Function.
//
// ΓΙΑΤΙ ΟΧΙ ΔΙΑΔΡΟΜΗ ΤΟΥ NEXT (μέτρηση 21/12/2026). Ως app/api/mcp/route.ts το
// χτίσιμο έδωσε 192,3 MB ίχνους ανά ανάπτυξη, με όριο 189,9 MB
// (docs/perf/server.json): η διαδρομή μόνη της ζύγιζε 2,44 MB, ενώ το
// περιθώριο ήταν περίπου 0,07 MB. Το όριο δεν ανεβαίνει. Γι' αυτό ο ίδιος
// κώδικας δεμένος σε ένα αρχείο (scripts/build-mcp-edge.mjs) τρέχει ως
// supabase/functions/mcp και το Vercel απλώς προωθεί το /api/mcp εκεί
// (next.config.ts, `rewrites`): καμία νέα συνάρτηση στο Vercel.
//
// ΔΗΜΟΣΙΑ, ΧΩΡΙΣ ΤΑΥΤΟΤΗΤΑ, ΕΠΙΤΗΔΕΣ. Τον διακομιστή τον καλούν οι διακομιστές
// της Anthropic και της OpenAI, όχι περιηγητής με cookie· δεν υπάρχει χρήστης
// να ταυτοποιηθεί. Γι' αυτό:
//   · δεν διαβάζει cookie, βάση, συνεδρία ή μυστικό· δεν γράφει τίποτα·
//   · όριο ανά διεύθυνση στη μνήμη (lib/erevna/limiter.ts, το ίδιο με την έρευνα)·
//   · σώμα έως 16 KB και κάθε όρισμα με όρια (lib/mcp/server.ts).
// Τα εργαλεία με λογαριασμό (OAuth) έρχονται σε επόμενο PR.
// ═══════════════════════════════════════════════════════════════════════════
// ΠΡΩΤΟ: χωρίς JIT στο zod πριν φτιάξει το SDK τα σχήματά του (lib/mcp/jitless.ts).
import './jitless';
import { createMcpHandler, type McpHttpHandler } from '@modelcontextprotocol/server';
import { createLimiter, clientKey } from '@/lib/erevna/limiter';
import { createMcpServer } from './server';

// Εξήντα κλήσεις το λεπτό ανά διεύθυνση: μια συνομιλία κάνει λίγες, ένα
// σενάριο σε βρόχο όχι. Κάθε στιγμιότυπο έχει τη δική του μνήμη: φρένο, όχι εγγύηση.
const limiter = createLimiter({ limit: 60, windowMs: 60_000, maxKeys: 5_000 });
const MAX_BODY = 16 * 1024;

// Χωρίς cookie και χωρίς διαπιστευτήρια: ο αστερίσκος δεν ανοίγει τίποτα
// ιδιωτικό και αφήνει τον MCP Inspector του περιηγητή να μιλήσει απευθείας.
export const MCP_CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version',
};

let handler: McpHttpHandler | null = null;
// Ενα JSON ανά απάντηση, ποτέ ροή: τα εργαλεία δεν στέλνουν ενδιάμεσα μηνύματα
// και η απάντηση περνά καθαρά από την προώθηση του Vercel.
const mcp = () => (handler ??= createMcpHandler(() => createMcpServer(), {
  legacy: 'stateless', responseMode: 'json', maxRequestBodySize: MAX_BODY, keepAliveMs: 0,
}));

const withCors = (res: Response): Response => {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(MCP_CORS)) headers.set(k, v);
  headers.set('Cache-Control', 'no-store');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
};

/** Ενα αίτημα MCP: preflight, όριο ρυθμού, μετά το SDK. */
export async function handleMcp(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: MCP_CORS });
  if (!limiter.take(clientKey(req.headers))) {
    return withCors(Response.json(
      { jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Too many requests. Try again in a minute.' } },
      { status: 429, headers: { 'Retry-After': '60' } },
    ));
  }
  return withCors(await mcp().fetch(req));
}
