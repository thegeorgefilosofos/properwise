// ═══════════════════════════════════════════════════════════════════════════
// ΛΗΨΗ ΕΝΟΣ ΕΓΓΡΑΦΟΥ ΠΟΥ Ο ΙΔΙΟΚΤΗΤΗΣ ΚΟΙΝΟΠΟΙΗΣΕ ΣΤΟΝ ΕΝΟΙΚΙΑΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο ενοικιαστής δεν έχει λογαριασμό: η ταυτότητά του είναι το κουπόνι και,
// όταν υπάρχει, ο κωδικός. Τα δύο, την κοινοποίηση και το ταβάνι των εξήντα
// λήψεων την ώρα τα κρίνει η βάση (`portal_document_path`, 20261211160000).
// Μόνο μετά ο ρόλος υπηρεσίας υπογράφει διεύθυνση ΑΝΑΓΝΩΣΗΣ για ΕΚΕΙΝΗ τη
// διαδρομή, με λήξη 60 δευτερολέπτων. Η διαδρομή του κάδου δεν φτάνει ποτέ στη
// σελίδα· μόνο η υπογεγραμμένη διεύθυνση, που πεθαίνει σε ένα λεπτό.
//
// ΓΙΑΤΙ ΣΤΗΝ ΙΔΙΑ ΔΙΑΔΡΟΜΗ ΜΕ ΤΙΣ ΦΩΤΟΓΡΑΦΙΕΣ (/api/portal/upload-url, `op:
// 'file'`). Κάθε νέα διαδρομή API ανεβαίνει ως χωριστή συνάρτηση με ολόκληρο
// το ίχνος του Next (περίπου 2 MB ανά ανάπτυξη) και το περιθώριο του
// docs/perf/server.json είναι μικρότερο. Η πύλη έχει ήδη τη διαδρομή της.
//
// Η ΛΟΓΙΚΗ ΖΕΙ ΕΔΩ ΚΑΙ ΟΧΙ ΣΤΗ route.ts ώστε να δοκιμάζεται με ψεύτικο
// πελάτη, χωρίς Next και χωρίς δίκτυο (lib/portal/fileGrant.test.ts).
// ═══════════════════════════════════════════════════════════════════════════

/** Ο ιδιωτικός κάδος των εγγράφων του ακινήτου. */
export const FILE_BUCKET = 'property-files';

/** Πόσο ζει η υπογεγραμμένη διεύθυνση: όσο να ξεκινήσει η λήψη. */
export const FILE_URL_SECONDS = 60;

const TOKEN_SHAPE = /^[A-Za-z0-9_-]{16,128}$/;
const UUID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Ο,τι ζητά η σελίδα για ένα έγγραφο. */
export interface FileAsk { token: string; pin: string | null; doc: string }

/** Είναι αίτημα λήψης εγγράφου και όχι ανεβάσματος φωτογραφίας; */
export const isFileAsk = (body: unknown): boolean =>
  !!body && typeof body === 'object' && (body as { op?: unknown }).op === 'file';

/** Διαβάζει το σώμα. Επιστρέφει κείμενο λάθους όταν δεν στέκει. */
export function readFileAsk(body: unknown): FileAsk | { error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const token = typeof b.token === 'string' ? b.token : '';
  if (!TOKEN_SHAPE.test(token)) return { error: 'Ο σύνδεσμος της πύλης δεν είναι έγκυρος.' };
  const doc = typeof b.doc === 'string' ? b.doc.toLowerCase() : '';
  if (!UUID_SHAPE.test(doc)) return { error: 'Το έγγραφο δεν βρέθηκε.' };
  const pin = typeof b.pin === 'string' && b.pin !== '' ? b.pin.slice(0, 64) : null;
  return { token, pin, doc };
}

/** Ο,τι χρειάζεται από τον πελάτη υπηρεσίας. */
export interface FileClient {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>;
  storage: {
    from(bucket: string): {
      createSignedUrl(path: string, expiresIn: number, options?: { download?: string | boolean }): Promise<
        { data: { signedUrl: string }; error: null } | { data: null; error: { message: string } }
      >;
    };
  };
}

export interface FileReply { status: number; body: Record<string, unknown> }

const REFUSAL: Record<string, number> = { notfound: 404, pin: 403, locked: 429, rate_limited: 429 };

/** Το όνομα με το οποίο κατεβαίνει: το αποθηκευμένο, αλλιώς το τέλος της διαδρομής. */
const downloadName = (name: unknown, path: string): string => {
  const n = typeof name === 'string' ? name.trim() : '';
  return n || path.split('/').pop() || 'document';
};

/**
 * Βάση πρώτα, υπογραφή μετά. Το όνομα είναι και η απόδειξη ταυτότητας της
 * διαδρομής για τον scripts/guard-api-auth.mjs.
 */
export async function grantPortalFile(client: FileClient, ask: FileAsk): Promise<FileReply> {
  const { data, error } = await client.rpc('portal_document_path', { p_token: ask.token, p_pin: ask.pin, p_doc_id: ask.doc });
  if (error) {
    console.info('[portal/file] η άδεια δεν ρωτήθηκε:', error.code || '', error.message);
    return { status: 503, body: { error: 'Η λήψη εγγράφων δεν είναι διαθέσιμη αυτή τη στιγμή.' } };
  }
  const slot = (data ?? {}) as { ok?: boolean; reason?: string; path?: unknown; name?: unknown };
  if (slot.ok !== true) {
    const reason = slot.reason && slot.reason in REFUSAL ? slot.reason : 'notfound';
    return { status: REFUSAL[reason], body: { reason } };
  }
  const path = typeof slot.path === 'string' ? slot.path : '';
  if (!path) return { status: 404, body: { reason: 'notfound' } };

  const signed = await client.storage.from(FILE_BUCKET)
    .createSignedUrl(path, FILE_URL_SECONDS, { download: downloadName(slot.name, path) });
  if (signed.error || !signed.data?.signedUrl) {
    console.info('[portal/file] η υπογραφή απέτυχε:', signed.error?.message);
    return { status: 502, body: { error: 'Το έγγραφο δεν άνοιξε. Νέα προσπάθεια σε λίγο.' } };
  }
  return { status: 200, body: { url: signed.data.signedUrl } };
}
