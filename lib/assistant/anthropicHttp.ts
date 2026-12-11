// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΕΛΑΤΗΣ ΤΟΥ MESSAGES API ΧΩΡΙΣ ΤΟ SDK: ΕΝΑ fetch, ΤΑ ΙΔΙΑ ΣΦΑΛΜΑΤΑ
// ─────────────────────────────────────────────────────────────────────────
// Το @anthropic-ai/sdk ζύγιζε ~0,49 MB μέσα στη συνάρτηση του /api/anthropic και
// άφηνε 0,04 MB περιθώριο στο scripts/server-weight.mjs (αξιολόγηση #744). Η
// διαδρομή χρειάζεται μόνο το `messages.create` χωρίς ροή, οπότε εδώ γίνεται με
// ένα `fetch`. Οι ΤΥΠΟΙ έρχονται από το SDK (`import type`, μηδέν bytes στη
// συνάρτηση), άρα τα σώματα των αιτημάτων ελέγχονται από τον μεταγλωττιστή.
//
// ΤΑ ΣΦΑΛΜΑΤΑ: τρεις κλάσεις, που τις αντιστοιχίζει το lib/assistant/sdkFailure.ts
// στις αποτυχίες του upstream.ts όπως πριν: κωδικός του παρόχου, δίκτυο, σώμα
// που δεν διαβάζεται. Το χρονικό όριο είναι το `AbortSignal` του καλούντος
// (DOMException `TimeoutError`). Καμία επανάληψη: θα έτρωγε το περιθώριο.
// ═══════════════════════════════════════════════════════════════════════════
import type Anthropic from '@anthropic-ai/sdk';
import type { MessagesClient } from './noaLoop';

export const MESSAGES_URL = 'https://api.anthropic.com/v1/messages';
/** Η έκδοση που έστελνε η διαδρομή πριν από τα εργαλεία· τη δέχονται όλα όσα στέλνουμε. */
export const ANTHROPIC_VERSION = '2023-06-01';

/** Απάντηση του παρόχου με κωδικό σφάλματος. `body`: το JSON του, αν διαβάστηκε. */
export class ProviderHttpError extends Error {
  constructor(readonly status: number, readonly body: { error?: { type?: unknown; message?: string } } | null) {
    super(`provider ${status}`);
  }
}
/** Το αίτημα δεν έφυγε ή δεν έφτασε. */
export class ProviderNetworkError extends Error {}
/** Απάντηση 200 που δεν είναι JSON: ο πάροχος χρέωσε, ο χρήστης δεν πήρε τίποτα. */
export class ProviderUnreadableError extends Error {}

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export function messagesClient(apiKey: string, fetchImpl: FetchLike = (u, i) => fetch(u, i)): MessagesClient {
  return {
    messages: {
      async create(body: Anthropic.MessageCreateParamsNonStreaming, opts?: { signal?: AbortSignal }): Promise<Anthropic.Message> {
        let res: Response;
        try {
          res = await fetchImpl(MESSAGES_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': ANTHROPIC_VERSION },
            body: JSON.stringify(body),
            signal: opts?.signal,
          });
        } catch (err) {
          // Το χρονικό όριο περνά αυτούσιο (το ξεχωρίζει το sdkFailure από το όνομά του).
          if ((err as { name?: string } | null)?.name === 'TimeoutError' || (err as { name?: string } | null)?.name === 'AbortError') throw err;
          throw new ProviderNetworkError('network');
        }
        // ΤΟ ΣΩΜΑ ΩΣ ΚΕΙΜΕΝΟ ΠΡΩΤΑ: μια πύλη που απαντά HTML δεν γίνεται «δικό μας σφάλμα».
        const text = await res.text().catch(() => '');
        let data: unknown = null;
        try { data = text ? JSON.parse(text) : null; } catch { data = null; }
        if (!res.ok) throw new ProviderHttpError(res.status, data as ProviderHttpError['body']);
        if (data === null || typeof data !== 'object') throw new ProviderUnreadableError('unreadable');
        return data as Anthropic.Message;
      },
    },
  };
}
