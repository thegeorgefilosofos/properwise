// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΦΑΛΜΑΤΑ ΤΟΥ ΠΑΡΟΧΟΥ ΣΤΙΣ ΙΔΙΕΣ ΑΠΟΤΥΧΙΕΣ ΜΕ ΤΟ ΠΑΛΙΟ fetch
// ─────────────────────────────────────────────────────────────────────────
// Ο πελάτης (lib/assistant/anthropicHttp.ts) πετάει τρεις κλάσεις· εδώ γίνονται
// οι ΙΔΙΕΣ αποτυχίες του lib/assistant/upstream.ts, με τα ίδια μηνύματα και την
// ίδια απόφαση για τη δεξαμενή. Το χρονικό όριο (`AbortSignal.timeout`) φτάνει
// ως DOMException με όνομα `TimeoutError`, είτε στο fetch είτε στις αναγνώσεις
// της βάσης που τρέχουν μέσα στο ίδιο όριο (noaLoop.ts).
// ═══════════════════════════════════════════════════════════════════════════
import {
  upstreamFailure, TIMEOUT_FAILURE, NETWORK_FAILURE, UNREADABLE_FAILURE, type UpstreamFailure,
} from './upstream';
import { ProviderHttpError, ProviderNetworkError, ProviderUnreadableError } from './anthropicHttp';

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
  const name = (err as { name?: string } | null)?.name;
  if (name === 'TimeoutError' || name === 'AbortError') {
    return { failure: TIMEOUT_FAILURE, kind: 'timeout', status: null, code: 'timeout', providerMessage: undefined };
  }
  if (err instanceof ProviderNetworkError) {
    return { failure: NETWORK_FAILURE, kind: 'network', status: null, code: 'network', providerMessage: undefined };
  }
  if (err instanceof ProviderHttpError) {
    const providerMessage = err.body?.error?.message;
    const t = err.body?.error?.type;
    return {
      failure: upstreamFailure(err.status, providerMessage), kind: 'upstream', status: err.status,
      code: typeof t === 'string' ? t.slice(0, 60) : null, providerMessage,
    };
  }
  if (err instanceof ProviderUnreadableError) {
    return { failure: UNREADABLE_FAILURE, kind: 'unreadable', status: null, code: null, providerMessage: undefined };
  }
  return null;
}
