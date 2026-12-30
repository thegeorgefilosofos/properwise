// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΕΛΑΤΗΣ ΠΟΥ ΕΙΧΕ ΜΠΡΟΣΤΑ ΤΟΥ Ο ΛΟΓΙΣΤΗΣ, ΩΣ ΤΟΝ ΧΩΡΟ ΤΟΥ (30/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Ο λογιστής ανοίγει τον σύνδεσμο ενός πελάτη χωρίς λογαριασμό. Αν ανοίξει
// λογαριασμό γραφείου από εκεί, ο χώρος του ξεκινούσε άδειος και έπρεπε να
// ξαναβρεί τον σύνδεσμο στα μηνύματά του. Εδώ ο σύνδεσμος μένει στον δικό του
// περιηγητή ώσπου να ανοίξει ο χώρος, που τον βάζει έτοιμο στο πεδίο. Την
// προσθήκη την πατά ο ίδιος.
//
// ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ ΚΑΙ ΟΧΙ ΣΤΗ ΔΙΕΥΘΥΝΣΗ: ο σύνδεσμος ανοίγει στοιχεία πελάτη
// και δεν γράφεται σε ιστορικό εγγραφής, επισκεψιμότητα ή email επιβεβαίωσης.
// Σβήνει μόλις διαβαστεί και δεν ισχύει μετά από επτά ημέρες.
// ═══════════════════════════════════════════════════════════════════════════
const KEY = 'properwise.accountant.pendingClient';
const KEEP_MS = 7 * 86_400_000;
const TOKEN = /^[A-Za-z0-9_-]{8,128}$/;

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function keepPendingClient(store: Store, token: string, now = Date.now()): void {
  if (!TOKEN.test(token)) return;
  try { store.setItem(KEY, JSON.stringify({ token, at: now })); } catch { /* ιδιωτική περιήγηση */ }
}

/** Διαβάζει μία φορά και σβήνει. `''` όταν δεν υπάρχει, έληξε ή δεν διαβάζεται. */
export function takePendingClient(store: Store, now = Date.now()): string {
  try {
    const raw = store.getItem(KEY);
    if (!raw) return '';
    store.removeItem(KEY);
    const v = JSON.parse(raw) as { token?: unknown; at?: unknown };
    const fresh = typeof v.at === 'number' && now - v.at >= 0 && now - v.at < KEEP_MS;
    return fresh && typeof v.token === 'string' && TOKEN.test(v.token) ? v.token : '';
  } catch { return ''; }
}
