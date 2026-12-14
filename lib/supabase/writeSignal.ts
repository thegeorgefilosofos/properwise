// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΕΓΓΡΑΦΗ ΣΤΑ ΔΕΔΟΜΕΝΑ ΤΟΥ ΚΕΛΥΦΟΥΣ ΣΤΕΛΝΕΙ ΣΗΜΑ
// ───────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ (αξιολόγηση #746, 11/12/2026). Η κουκκίδα εκπρόθεσμου του επιλογέα
// και οι λίστες του ⌘K ξαναφορτώνονταν μόνο όταν ο χρήστης έφευγε από
// συγκεκριμένες καρτέλες. Το «Έγινε» της Επισκόπησης (lib/home/markDone.ts)
// έκλεινε την προθεσμία και η κουκκίδα έμενε κόκκινη. Το ίδιο μια ενέργεια της
// Νόας από οποιαδήποτε καρτέλα.
//
// ΓΙΑΤΙ ΣΤΟ FETCH ΚΑΙ ΟΧΙ ΣΕ ΚΑΘΕ ΣΥΝΑΡΤΗΣΗ. Οι πέντε μονάδες του `lib/data`
// έχουν πάνω από σαράντα συναρτήσεις εγγραφής και οι περισσότερες επιστρέφουν
// τον ίδιο τον builder του Supabase. Ένα σημείο που βλέπει κάθε αίτημα του
// πελάτη του περιηγητή δεν ξεχνά καμία, ούτε τη μελλοντική.
//
// ΤΙ ΜΕΤΡΑ ΩΣ ΕΓΓΡΑΦΗ: POST, PATCH, PUT ή DELETE στο `/rest/v1/<πίνακας>` ενός
// από τους πίνακες που διαβάζει το κέλυφος, με απάντηση 2xx. Οι κλήσεις RPC,
// το auth και οι αναγνώσεις δεν μετρούν. Ο ακροατής δεν μπορεί να χαλάσει
// την εγγραφή: ό,τι πετάξει καταπίνεται και η απάντηση επιστρέφεται όπως ήρθε.
// ═══════════════════════════════════════════════════════════════════════════

type Fetch = typeof fetch;

/** Οι πίνακες από τους οποίους φορτώνουν η κουκκίδα και το ⌘K (shell/commandData.ts). */
export const SHELL_TABLES: ReadonlySet<string> = new Set([
  'calendar_events', 'expenses', 'tenants', 'property_documents', 'contacts',
]);

const WRITES: ReadonlySet<string> = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

/** Το όνομα του συμβάντος στο `window` που ακούει το κέλυφος. */
export const SHELL_WRITE_EVENT = 'pw:shell-write';

/** Ο πίνακας του κελύφους που γράφει το αίτημα ή `null`. */
export function shellTableOf(input: Parameters<Fetch>[0], init?: RequestInit): string | null {
  const isReq = typeof Request !== 'undefined' && input instanceof Request;
  const method = (init?.method ?? (isReq ? input.method : 'GET')).toUpperCase();
  if (!WRITES.has(method)) return null;
  const href = typeof input === 'string' ? input : isReq ? input.url : String(input);
  const m = /\/rest\/v1\/([a-z_]+)(?:[?/]|$)/.exec(href);
  return m && SHELL_TABLES.has(m[1]) ? m[1] : null;
}

/** Τυλίγει ένα fetch ώστε μια πετυχημένη εγγραφή σε πίνακα του κελύφους να καλεί το `notify`. */
export function withWriteSignal(base: Fetch, notify: (table: string) => void): Fetch {
  return async (input, init) => {
    const table = shellTableOf(input, init);
    const res = await base(input, init);
    if (table && res.ok) { try { notify(table); } catch { /* ο ακροατής δεν χαλάει την εγγραφή */ } }
    return res;
  };
}

/** Το σήμα στο `window`, για τον πελάτη του περιηγητή. */
export function announceShellWrite(table: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SHELL_WRITE_EVENT, { detail: { table } }));
}
