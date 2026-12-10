// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΦΑΛΜΑΤΑ ΤΟΥ SDK ΣΤΙΣ ΙΔΙΕΣ ΑΠΟΤΥΧΙΕΣ ΜΕ ΤΟ ΠΑΛΙΟ fetch
// ─────────────────────────────────────────────────────────────────────────
// Ως 10.12.2026 η διαδρομή καλούσε τον πάροχο με σκέτο `fetch` και ξεχώριζε
// μόνη της το χρονικό όριο από την πτώση δικτύου και το σώμα που δεν
// διαβάζεται. Το SDK πετάει δικές του κλάσεις· εδώ γίνονται οι ΙΔΙΕΣ
// αποτυχίες του lib/assistant/upstream.ts, με τα ίδια μηνύματα και την ίδια
// απόφαση για τη δεξαμενή. Ελέγχεται από το πιο ειδικό προς το γενικό: η
// ακύρωση και το χρονικό όριο είναι κι αυτά `APIError` χωρίς κωδικό.
// ═══════════════════════════════════════════════════════════════════════════
import Anthropic from '@anthropic-ai/sdk';
import {
  upstreamFailure, TIMEOUT_FAILURE, NETWORK_FAILURE, UNREADABLE_FAILURE, type UpstreamFailure,
} from './upstream';

export interface SdkFailure {
  failure: UpstreamFailure;
  /** Για τα αρχεία καταγραφής: το είδος, ποτέ το μήνυμα του χρήστη. */
  kind: 'timeout' | 'network' | 'upstream' | 'unreadable';
  /** Ο κωδικός HTTP του παρόχου, όταν υπάρχει. */
  status: number | null;
  /** Ο τύπος σφάλματος του παρόχου (π.χ. `invalid_request_error`), κομμένος. */
  code: string | null;
  /** Το ωμό μήνυμα του παρόχου, ΜΟΝΟ για τα αρχεία καταγραφής. */
  providerMessage: string | undefined;
}

/** `null` όταν το σφάλμα δεν είναι του παρόχου: τότε είναι δικό μας και πετιέται. */
export function sdkFailure(err: unknown): SdkFailure | null {
  // Η ακύρωση έρχεται μόνο από το δικό μας `AbortSignal.timeout`: είναι χρονικό όριο.
  if (err instanceof Anthropic.APIUserAbortError || err instanceof Anthropic.APIConnectionTimeoutError
    || (err as { name?: string } | null)?.name === 'TimeoutError') {
    return { failure: TIMEOUT_FAILURE, kind: 'timeout', status: null, code: 'timeout', providerMessage: undefined };
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return { failure: NETWORK_FAILURE, kind: 'network', status: null, code: 'network', providerMessage: undefined };
  }
  if (err instanceof Anthropic.APIError && typeof err.status === 'number') {
    const body = err.error as { error?: { message?: string; type?: unknown } } | undefined;
    const providerMessage = body?.error?.message ?? err.message;
    const t = body?.error?.type;
    return {
      failure: upstreamFailure(err.status, providerMessage), kind: 'upstream', status: err.status,
      code: typeof t === 'string' ? t.slice(0, 60) : null, providerMessage,
    };
  }
  // Απάντηση 200 που το SDK δεν διάβασε: ο πάροχος χρέωσε, ο χρήστης δεν πήρε τίποτα.
  if (err instanceof Anthropic.AnthropicError || err instanceof SyntaxError) {
    return { failure: UNREADABLE_FAILURE, kind: 'unreadable', status: null, code: null, providerMessage: undefined };
  }
  return null;
}
