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
//   · ΓΡΑΦΗ: μετά τον έλεγχο, το polishAnswer του lib/assistant/voice.ts.
//
// Ο πελάτης του παρόχου περνά ως όρισμα: η διαδρομή δίνει το SDK, τα τεστ ένα
// ψεύτικο. Κανένα τεστ δεν καλεί τον πραγματικό πάροχο.
// ═══════════════════════════════════════════════════════════════════════════
import type Anthropic from '@anthropic-ai/sdk';
import type { NoaSource, NoaCalcRow } from '@/app/dashboard/components/assistant/NoaSources';
import { NOA_TOOLS, NO_RECORD, runTool, toolResultContent, type ToolCtx, type ToolOutcome, type NoaProposal } from './tools';
import { guardNumbers } from './numberGuard';
import { polishAnswer, type ReplyLang } from './voice';
import { REGULATED } from '@/lib/legal/validity';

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
  /** Η γλώσσα της απάντησης, για το τελικό γυάλισμα (voice.ts). Χωρίς τιμή: ελληνικά. */
  lang?: ReplyLang;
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

/** Η απάντηση όταν το μοντέλο αρνήθηκε (stop_reason «refusal»). */
export const REFUSED = 'Σε αυτό δεν μπορώ να βοηθήσω. Ρώτα με για κάτι άλλο στο ακίνητο.';
/** Η ίδια άρνηση όταν η κουβέντα είναι στα αγγλικά. */
export const REFUSED_EN = 'I can’t help with that one. Ask me anything else about your property.';

/** Οι ετικέτες που έγραφαν χωρίς κάρτα (αξιολόγηση #744). Σβήνονται από την απάντηση. */
export const LEGACY_WRITE_TAGS = /\[\[\s*(?:expense|paid|book|client|contact)\s*:[^\]]*\]\]/gi;

const RULE_ID = `(?:${REGULATED.map(r => r.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/enfia/g, '(?:enfia|ΕΝΦΙΑ)')).join('|')})`;
const RULE_ID_RULES: [RegExp, string][] = [
  [new RegExp(`[ \\t]*\\[\\s*${RULE_ID}\\s*\\]`, 'gi'), ''],
  [new RegExp(`[ \\t]*\\(\\s*(?:πηγή|source)?:?\\s*${RULE_ID}\\s*\\)`, 'gi'), ''],
  [new RegExp(`\\(\\s*${RULE_ID}\\s*[,·]\\s*`, 'gi'), '('],
  [new RegExp(`\\s*[,·]\\s*${RULE_ID}\\s*\\)`, 'gi'), ')'],
  // Αριθμός παραπομπής γραμμένος με το χέρι («του άρθρου 40[1]»): οι πηγές φαίνονται μόνες τους.
  [/(?<=[\p{L}\d.,)»])\[\d{1,2}\]/gu, ''],
];
/**
 * Τα id της λίστας «ΙΣΧΥΣ ΚΑΝΟΝΩΝ» είναι για το cite_law, όχι για τον χρήστη. Στις
 * μετρήσεις της 25/12/2026 έβγαιναν στο κείμενο ως «(enfia-instalments)» ή
 * «[rental-brackets]». Φεύγουν μόνο μέσα σε παρένθεση ή αγκύλη, όπου η πρόταση
 * στέκεται και χωρίς αυτά· id γραμμένο μέσα στη ροή της πρότασης μένει.
 */
export function stripRuleIds(text: string): string {
  return RULE_ID_RULES.reduce((t, [re, to]) => t.replace(re, to), text);
}

/** Ό,τι θα δει ο χρήστης: ο πελάτης σβήνει κάθε [[…]] πριν δείξει το κείμενο. */
const visible = (t: string) => t.replace(/\[\[[^\]]*\]\]/g, '').trim();

/** Τρέχει την υπόσχεση ώσπου να λήξει το σήμα· τότε πετά το σφάλμα του σήματος. */
function raceAbort<T>(p: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return p;
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    p.then(v => { signal.removeEventListener('abort', onAbort); resolve(v); },
      e => { signal.removeEventListener('abort', onAbort); reject(e); });
  });
}

/** Η πρόταση όταν οι γύροι τελείωσαν πριν από απάντηση με κείμενο. */
export const OUT_OF_TURNS = 'Δεν βρήκα όλα όσα χρειάζομαι για αυτό. Ρώτα με πιο συγκεκριμένα, για ένα ακίνητο ή ένα έτος.';
export const OUT_OF_TURNS_EN = 'I couldn’t find everything I need for that. Try asking about one property or one year.';

export function runnerFor(ctx: ToolCtx): ToolRunner {
  return (name, input) => runTool(name, input, ctx);
}

/** Το κείμενο των μηνυμάτων ενός ρόλου: οι αριθμοί του επιτρέπονται στην απάντηση. */
function textOf(messages: readonly Anthropic.MessageParam[], role: 'user' | 'assistant'): string[] {
  return messages.filter(m => m.role === role).flatMap(m => typeof m.content === 'string'
    ? [m.content]
    : m.content.flatMap(b => (b.type === 'text' ? [b.text] : [])));
}

export async function runNoa(client: MessagesClient, req: NoaRequest, run: ToolRunner, signal?: AbortSignal): Promise<NoaRun> {
  const messages: Anthropic.MessageParam[] = [...req.messages];
  const outcomes: ToolOutcome[] = [];
  const bySourceUrl = new Map<string, NoaSource>();
  let message: Anthropic.Message | null = null;
  let turns = 0;
  /** Οι γύροι τελείωσαν ενώ το μοντέλο ζητούσε κι άλλο εργαλείο. */
  let cutOff = false;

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
      // Η cache ΚΑΙ των γύρων: το σημάδι πάει στο τελευταίο μπλοκ, οπότε ο
      // δεύτερος και ο τρίτος γύρος διαβάζουν από την cache ό,τι έστειλε ο πρώτος.
      cache_control: { type: 'ephemeral' },
    }, { signal });
    if (message.stop_reason !== 'tool_use') break;
    const uses = message.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use');
    if (!uses.length || turns >= MAX_TURNS) { cutOff = true; break; }
    // Οι αναγνώσεις της βάσης τρέχουν μέσα στο ίδιο χρονικό όριο: αν λήξει, ο
    // βρόχος σταματά αμέσως και η διαδρομή επιστρέφει τη μονάδα.
    const results = await raceAbort(Promise.all(uses.map(u => run(u.name, u.input))), signal);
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
  // ΑΡΝΗΣΗ: καμία πηγή, κανένας πίνακας, καμία πρόταση· μόνο η πρόταση της άρνησης.
  if (final.stop_reason === 'refusal') {
    return { message: final, text: req.lang === 'en' ? REFUSED_EN : REFUSED, sources: [], calc: [], proposal: null, stripped: [], turns };
  }
  const textBlocks = final.content.filter((b): b is Anthropic.TextBlock => b.type === 'text');
  // ΚΟΜΜΕΝΟΣ ΤΕΛΕΥΤΑΙΟΣ ΓΥΡΟΣ: το κείμενό του είναι εισαγωγή σε εργαλείο που δεν
  // έτρεξε («Ας δω τον ΕΝΦΙΑ…»), όχι απάντηση.
  let raw = cutOff ? '' : textBlocks.map(b => b.text).join('').trim();
  if (!raw) raw = req.lang === 'en' ? OUT_OF_TURNS_EN : OUT_OF_TURNS;
  // Οι παλιές ετικέτες εγγραφής δεν περνούν πια: κάθε εγγραφή θέλει κάρτα επιβεβαίωσης.
  raw = stripRuleIds(raw.replace(LEGACY_WRITE_TAGS, '')).replace(/\n{3,}/g, '\n\n').trim();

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

  // ΟΙ ΠΗΓΕΣ ΤΩΝ ΑΡΙΘΜΩΝ: εργαλεία, χρήστης, προηγούμενες απαντήσεις της Νόας
  // και τα μπλοκ system του διακομιστή (γνώση, προσωπικό πλαίσιο, ακίνητα). Η
  // τιμή ενός πακέτου ή μια προθεσμία της γνώσης δεν είναι επινόηση.
  const allowedFrom = [
    ...outcomes.filter(o => !o.isError).map(o => o.text),
    ...(proposal ? proposal.fields.map(f => f.value) : []),
    ...textOf(req.messages, 'assistant'),
    ...req.system.map(b => b.text),
  ];
  const foundNothing = outcomes.some(o => o.text === NO_RECORD || o.text.endsWith(`: ${NO_RECORD}`));
  // Οι αριθμοί του χρήστη χωριστά: μόνο οι δικοί του γυμνοί αριθμοί επιτρέπουν ποσό.
  const guarded = guardNumbers(raw, allowedFrom, { hasCalc: calc.length > 0, foundNothing, user: textOf(req.messages, 'user') });
  // ΤΟ ΓΥΑΛΙΣΜΑ ΜΕΤΑ ΤΟΝ ΕΛΕΓΧΟ: γραφή μόνο (€, ΕΝΦΙΑ, τελικό ς, «;»), κανένα ψηφίο.
  let text = polishAnswer(guarded.text, req.lang ?? 'el');
  // ΠΟΤΕ ΚΕΝΗ ΦΟΥΣΚΑ. Ο έλεγχος «κενό» πιο πάνω γίνεται ΠΡΙΝ από όσα σβήνουν: μια
  // απάντηση που ήταν μόνο ετικέτα εγγραφής, μόνο οδηγία με ποσό χωρίς πηγή, μόνο
  // «Εξαιρετική ερώτηση!» ή μόνο ετικέτα που δεν υπάρχει ([[add_expense:…]]) έφτανε
  // στον χρήστη άδεια. Ό,τι δεν αφήνει ορατό κείμενο γίνεται η ίδια ειλικρινής πρόταση.
  if (!visible(text)) text = req.lang === 'en' ? OUT_OF_TURNS_EN : OUT_OF_TURNS;
  return { message: final, text, sources, calc, proposal, stripped: guarded.stripped, turns };
}
