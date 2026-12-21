// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΠΡΟΣΑΡΜΟΓΕΣ ΤΟΥ SDK ΣΤΟ ΔΕΜΕΝΟ ΑΡΧΕΙΟ (supabase/functions/mcp/engine.mjs)
// ─────────────────────────────────────────────────────────────────────────
// Το scripts/build-mcp-edge.mjs βάζει αυτό το αρχείο στη θέση του
// `@modelcontextprotocol/server/_shims`. Το αυθεντικό έφερνε τον επικυρωτή
// JSON Schema (@cfworker/json-schema) με τις κανονικές εκφράσεις των μορφών
// `url`, `hostname` κ.λπ.· το CodeQL βρήκε στην `url` εκθετικό backtracking
// (ReDoS) στο #836. Ο επικυρωτής καλείται ΜΟΝΟ από το elicitation και το
// `fromJsonSchema`, που ο διακομιστής μας δεν χρησιμοποιεί: τα ορίσματα των
// εργαλείων ελέγχονται από το zod (lib/mcp/server.ts). Ο,τι δεν καλείται δεν
// ανεβαίνει· αν κάποτε κληθεί, αρνείται ρητά αντί να δεχτεί ανέλεγκτα.
// ═══════════════════════════════════════════════════════════════════════════

type Result = { valid: false; data: undefined; errorMessage: string };

export class DefaultJsonSchemaValidator {
  getValidator(): (input: unknown) => Result {
    return () => ({ valid: false, data: undefined, errorMessage: 'JSON Schema validation is not available on this server.' });
  }
}

function notSupported(): never {
  throw new Error('StdioServerTransport is not supported here. Use Streamable HTTP.');
}

export const process = {
  get stdin(): never { return notSupported(); },
  get stdout(): never { return notSupported(); },
};
