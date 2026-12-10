// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΓΥΡΟΙ ΤΗΣ ΝΟΑΣ: ΕΡΩΤΗΣΗ, ΕΡΓΑΛΕΙΑ, ΑΠΑΝΤΗΣΗ (ΤΟ ΠΟΛΥ ΤΡΕΙΣ ΚΛΗΣΕΙΣ)
// ─────────────────────────────────────────────────────────────────────────
// Χειροκίνητος βρόχος πάνω στο Messages API, χωρίς το beta tool runner: το
// `propose_action` δεν εκτελείται ποτέ εδώ, η πρόταση φεύγει προς τον άνθρωπο.
//
//   · ΤΟ ΠΟΛΥ `MAX_TURNS` ΚΛΗΣΕΙΣ ανά ερώτηση. Η ερώτηση χρεώνεται ΜΙΑ μονάδα
//     (take_ai_unit στη διαδρομή), όσοι γύροι κι αν χρειαστούν.
//   · ΕΝΑ ΧΡΟΝΙΚΟ ΟΡΙΟ για όλους τους γύρους μαζί (`signal`), ώστε η συνάρτηση
//     να προλαβαίνει να επιστρέψει τη μονάδα αν ο πάροχος αργήσει.
//   · ΟΛΑ ΤΑ tool_result ΣΕ ΕΝΑ ΜΗΝΥΜΑ, όπως θέλει η παράλληλη κλήση εργαλείων.
//   · ΠΗΓΕΣ: οι παραπομπές (citations) της απάντησης προς τα search_result των
//     εργαλείων· χωρίς παραπομπές, οι πηγές όσων εργαλείων κλήθηκαν.
//   · ΑΡΙΘΜΟΙ: ο έλεγχος του lib/assistant/numberGuard.ts πάνω στο τελικό κείμενο.
//
// Ο πελάτης του παρόχου περνά ως όρισμα: η διαδρομή δίνει το SDK, τα τεστ ένα
// ψεύτικο. Κανένα τεστ δεν καλεί τον πραγματικό πάροχο.
// ═══════════════════════════════════════════════════════════════════════════
import type Anthropic from '@anthropic-ai/sdk';
import type { NoaSource, NoaCalcRow } from '@/app/dashboard/components/assistant/NoaSources';
import { NOA_TOOLS, runTool, toolResultContent, type ToolCtx, type ToolOutcome, type NoaProposal } from './tools';
import { guardNumbers } from './numberGuard';

export const MAX_TURNS = 3;

/** Ό,τι χρειάζεται ο βρόχος από τον πελάτη του παρόχου. */
export interface MessagesClient {
  messages: { create(body: Anthropic.MessageCreateParamsNonStreaming, opts?: { signal?: AbortSignal }): PromiseLike<Anthropic.Message> };
}

export interface NoaRequest {
  model: string;
  max_tokens: number;
  system: Anthropic.TextBlockParam[];
  messages: Anthropic.MessageParam[];
}

/** Ο βρόχος χωρίς Supabase: τα τεστ δίνουν δικό τους εκτελεστή. */
export type ToolRunner = (name: string, input: unknown) => Promise<ToolOutcome>;

export interface NoaRun {
  /** Η τελευταία απάντηση του παρόχου (id, model, usage για τα αρχεία). */
  message: Anthropic.Message;
  text: string;
  sources: NoaSource[];
  calc: NoaCalcRow[];
  proposal: NoaProposal | null;
  /** Οι αριθμοί που αφαιρέθηκαν από τον έλεγχο. */
  stripped: string[];
  turns: number;
}

/** Η πρόταση όταν οι γύροι τελείωσαν πριν από απάντηση με κείμενο. */
export const OUT_OF_TURNS = 'Δεν βρήκα όλα όσα χρειάζομαι για αυτό. Ρώτα με πιο συγκεκριμένα, για ένα ακίνητο ή ένα έτος.';

export function runnerFor(ctx: ToolCtx): ToolRunner {
  return (name, input) => runTool(name, input, ctx);
}

/** Το κείμενο των μηνυμάτων του χρήστη: οι αριθμοί του επιτρέπονται στην απάντηση. */
function userText(messages: readonly Anthropic.MessageParam[]): string[] {
  return messages.filter(m => m.role === 'user').flatMap(m => typeof m.content === 'string'
    ? [m.content]
    : m.content.flatMap(b => (b.type === 'text' ? [b.text] : [])));
}

export async function runNoa(client: MessagesClient, req: NoaRequest, run: ToolRunner, signal?: AbortSignal): Promise<NoaRun> {
  const messages: Anthropic.MessageParam[] = [...req.messages];
  const outcomes: ToolOutcome[] = [];
  const bySourceUrl = new Map<string, NoaSource>();
  let message: Anthropic.Message | null = null;
  let turns = 0;

  while (turns < MAX_TURNS) {
    turns++;
    message = await client.messages.create({
      model: req.model,
      max_tokens: req.max_tokens,
      // Τα εργαλεία πρώτα στο αίτημα, άρα μέσα στο πρόθεμα της cache: ίδιο
      // πίνακα σε κάθε κλήση, ίδια bytes.
      tools: NOA_TOOLS as Anthropic.Tool[],
      tool_choice: { type: 'auto' },
      system: req.system,
      messages,
    }, { signal });
    if (message.stop_reason !== 'tool_use') break;
    const uses = message.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use');
    if (!uses.length || turns >= MAX_TURNS) break;
    const results = await Promise.all(uses.map(u => run(u.name, u.input)));
    messages.push({ role: 'assistant', content: message.content });
    messages.push({
      role: 'user',
      content: uses.map((u, i): Anthropic.ToolResultBlockParam => ({
        type: 'tool_result', tool_use_id: u.id, content: toolResultContent(results[i]),
        ...(results[i].isError ? { is_error: true } : {}),
      })),
    });
    for (const o of results) {
      outcomes.push(o);
      if (o.source && !o.isError) bySourceUrl.set(`properwise:${o.source.id}`, o.source);
    }
  }

  const final = message!;
  const textBlocks = final.content.filter((b): b is Anthropic.TextBlock => b.type === 'text');
  let raw = textBlocks.map(b => b.text).join('').trim();
  if (!raw) raw = OUT_OF_TURNS;

  // ΟΙ ΠΗΓΕΣ: ό,τι παρέθεσε η απάντηση, αλλιώς ό,τι διαβάστηκε.
  const cited: NoaSource[] = [];
  for (const b of textBlocks) for (const c of b.citations ?? []) {
    if (c.type !== 'search_result_location') continue;
    const s = bySourceUrl.get(c.source);
    if (s && !cited.includes(s)) cited.push(s);
  }
  const sources = cited.length ? cited : [...new Map([...bySourceUrl.values()].map(s => [s.id, s])).values()];
  const calc = outcomes.flatMap(o => o.calc ?? []);
  const proposal = [...outcomes].reverse().find(o => o.proposal)?.proposal ?? null;

  const allowedFrom = [...outcomes.filter(o => !o.isError).map(o => o.text), ...(proposal ? proposal.fields.map(f => f.value) : []), ...userText(req.messages)];
  const guarded = guardNumbers(raw, allowedFrom, calc.length > 0);
  return { message: final, text: guarded.text, sources, calc, proposal, stripped: guarded.stripped, turns };
}
