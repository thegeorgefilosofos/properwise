// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΡΧΕΙΟ ΠΟΥ ΗΡΘΕ ΜΕ «ΚΟΙΝΟΠΟΙΗΣΗ» ΑΠΟ ΤΟ ΚΙΝΗΤΟ
// ─────────────────────────────────────────────────────────────────────────
// Ο service worker (public/sw.js) το αφήνει σε δική του cache και ανοίγει το
// `/dashboard?action=share`. Εδώ διαβάζεται ΜΙΑ φορά και σβήνεται αμέσως. Μετά από
// ένα τέταρτο δεν δίνεται: στην ίδια συσκευή μπορεί να έχει μπει άλλος. Η έξοδος
// από τον λογαριασμό σβήνει και αυτή την cache (lib/localPrivacy.ts).
// ═══════════════════════════════════════════════════════════════════════════
export const SHARE_CACHE = 'pos-share';
export const SHARE_KEY = '/__shared';
export const SHARE_MAX_AGE_MS = 15 * 60_000;

type Store = Pick<CacheStorage, 'open'>;

/** Το κοινοποιημένο αρχείο ή `null`. Δεν πετά ποτέ. */
export async function takeShared(store: Store | undefined = globalThis.caches, now = Date.now()): Promise<File | null> {
  try {
    if (!store) return null;
    const cache = await store.open(SHARE_CACHE);
    const hit = await cache.match(SHARE_KEY);
    if (!hit) return null;
    await cache.delete(SHARE_KEY);
    const age = now - Number(hit.headers.get('X-At'));
    if (!(age >= 0 && age <= SHARE_MAX_AGE_MS)) return null;
    const blob = await hit.blob();
    if (!blob.size) return null;
    const type = hit.headers.get('Content-Type') ?? blob.type;
    const name = decodeURIComponent(hit.headers.get('X-Name') ?? '');
    return new File([blob], name || (type === 'application/pdf' ? 'eggrafo.pdf' : 'eggrafo.jpg'), { type });
  } catch { return null; }
}
