// ═══════════════════════════════════════════════════════════════════════════
// Ο JIT ΤΟΥ zod ΕΚΤΟΣ ΤΟΥ ΔΕΜΕΝΟΥ ΑΡΧΕΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Το `Doc` του zod (zod/v4/core/doc.js) χτίζει συνάρτηση με `new Function` από
// τα κλειδιά ενός σχήματος αντικειμένου (fast path). Τα κλειδιά μας είναι
// σταθερά, όχι είσοδος χρήστη, αλλά το CodeQL το σημείωσε στο #836 ως κατασκευή
// κώδικα. Ο διακομιστής τρέχει με `z.config({ jitless: true })`
// (lib/mcp/http.ts), οπότε το `Doc` δεν καλείται· το scripts/build-mcp-edge.mjs
// βάζει αυτό το κέλυφος στη θέση του, ώστε ο κώδικας να μην ανεβαίνει καν.
// ═══════════════════════════════════════════════════════════════════════════

export class Doc {
  constructor(..._args: unknown[]) { /* τίποτα να κρατηθεί */ }
  indented(): void { this.refuse(); }
  write(): void { this.refuse(); }
  compile(): never { return this.refuse(); }
  private refuse(): never {
    throw new Error('zod code generation is disabled on this server (jitless).');
  }
}
