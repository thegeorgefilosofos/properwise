// ═══════════════════════════════════════════════════════════════════════════
// ΜΑΖΙΚΟ Ή ΑΥΤΟΜΑΤΟ ΜΗΝΥΜΑ ΔΕΝ ΕΙΝΑΙ ΑΙΤΗΜΑ ΥΠΟΣΤΗΡΙΞΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Το support@ παίρνει ενημερωτικά δελτία, ειδοποιήσεις και επιστροφές. Ο
// αποστολέας μόνος του δεν αρκεί: ένα ενημερωτικό έρχεται συχνά από διεύθυνση
// που μοιάζει ανθρώπινη (team@, hello@) και περνούσε ως αίτημα προς τον ιδιοκτήτη.
//
// Η κρίση στηρίζεται στις τυποποιημένες κεφαλίδες που βάζει κάθε σοβαρός
// αποστολέας μαζικής αλληλογραφίας:
//   List-Unsubscribe, List-Id (RFC 2369, 2919) · Precedence: bulk|list|junk ·
//   Auto-Submitted ≠ no (RFC 3834) · X-Auto-Response-Suppress · Feedback-ID ·
//   multipart/report (RFC 6522, επιστροφές και αναφορές παράδοσης)
// και στο τοπικό μέρος του αποστολέα (no-reply, mailer-daemon, newsletter …).
//
// Το μήνυμα ΔΕΝ πετιέται: γράφεται με είδος `automated`, χωρίς προώθηση και
// χωρίς αυτόματη απάντηση. Καθαρές συναρτήσεις, χωρίς βάση και δίκτυο.
// ═══════════════════════════════════════════════════════════════════════════

import { isAutomatedSender } from '@/lib/inbound/support';

/** Το είδος της γραμμής στο support_inbox για αυτόματα και μαζικά μηνύματα. */
export const AUTOMATED_KIND = 'automated';

/** Ποιο σήμα έκρινε το μήνυμα αυτόματο. Ονομα κεφαλίδας ή κατηγορία, ποτέ τιμή. */
export type AutomatedSignal =
  | 'sender' | 'list-unsubscribe' | 'list-id' | 'precedence' | 'auto-submitted'
  | 'x-auto-response-suppress' | 'feedback-id' | 'report';

type Headers = Map<string, unknown>;

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * Οι κεφαλίδες με ονόματα σε πεζά. Δέχεται αντικείμενο `{όνομα: τιμή}` (όπως τις
 * δίνει ο πάροχος) ή λίστα `{name, value}`. Ο,τι άλλο, άδειο.
 */
function normalize(raw: unknown): Headers {
  const out: Headers = new Map();
  if (Array.isArray(raw)) {
    for (const h of raw) {
      if (isObj(h) && typeof h.name === 'string') out.set(h.name.trim().toLowerCase(), h.value);
    }
  } else if (isObj(raw)) {
    for (const [k, v] of Object.entries(raw)) out.set(k.trim().toLowerCase(), v);
  }
  return out;
}

/** Η τιμή ως κείμενο: συμβολοσειρά, πρώτο στοιχείο λίστας ή `value` αντικειμένου. */
function text(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(text).find(Boolean) ?? '';
  if (isObj(v) && 'value' in v) return text(v.value);
  return '';
}

/** Υπάρχει η κεφαλίδα με τιμή που δεν είναι κενή; */
function present(v: unknown): boolean {
  if (v === null || v === undefined) return false;
  if (typeof v === 'string') return v.trim() !== '';
  if (Array.isArray(v)) return v.some(present);
  if (isObj(v)) return Object.values(v).some(present);
  return true;
}

/** Τοπικά μέρη που δεν τα καλύπτει το `isAutomatedSender` (εκείνο φρενάρει και την επιβεβαίωση). */
const BULK_LOCAL = /^newsletters?$/i;

/**
 * Το πρώτο σήμα αυτόματου ή μαζικού μηνύματος, ή `null` για μήνυμα ανθρώπου.
 *
 * @param headers Οι κεφαλίδες όπως ήρθαν από τον πάροχο, ή `null` όταν δεν
 *                ήρθαν· τότε κρίνει μόνο ο αποστολέας.
 */
export function automatedSignal(msg: { from: string; headers: unknown }): AutomatedSignal | null {
  const local = (/<([^<>]+)>/.exec(msg.from || '')?.[1] ?? msg.from ?? '').trim().split('@')[0];
  if (isAutomatedSender(msg.from) || BULK_LOCAL.test(local)) return 'sender';

  const h = normalize(msg.headers);
  // Ο πάροχος μαζεύει τις List-* σε ένα αντικείμενο `list` ({unsubscribe, id, …}).
  const list = isObj(h.get('list')) ? h.get('list') as Record<string, unknown> : {};

  if (present(h.get('list-unsubscribe')) || present(list.unsubscribe)) return 'list-unsubscribe';
  if (present(h.get('list-id')) || present(list.id)) return 'list-id';
  if (/^(bulk|list|junk)$/i.test(text(h.get('precedence')))) return 'precedence';
  const auto = text(h.get('auto-submitted')).split(';')[0].trim().toLowerCase();
  if (auto && auto !== 'no') return 'auto-submitted';
  if (present(h.get('x-auto-response-suppress'))) return 'x-auto-response-suppress';
  if (present(h.get('feedback-id'))) return 'feedback-id';
  if (/^multipart\/report\b/i.test(text(h.get('content-type')))) return 'report';
  return null;
}

/** Τι γίνεται με ένα μήνυμα προς δημόσια διεύθυνσή μας. */
export interface SupportDisposition {
  /** Το είδος της γραμμής: το είδος της διεύθυνσης ή `automated`. */
  kind: string;
  /** Προώθηση στον ιδιοκτήτη. */
  forward: boolean;
  /** Αυτόματη επιβεβαίωση στον αποστολέα. */
  ack: boolean;
}

/** Αυτόματο μήνυμα: γράφεται, δεν προωθείται, δεν απαντιέται. Αλλιώς όπως πριν. */
export function supportDisposition(kind: string, signal: AutomatedSignal | null): SupportDisposition {
  return signal
    ? { kind: AUTOMATED_KIND, forward: false, ack: false }
    : { kind, forward: true, ack: true };
}
