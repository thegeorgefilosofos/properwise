// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΙΟ ΑΚΙΝΗΤΟ ΕΙΧΕ ΑΝΟΙΧΤΟ Ο ΧΡΗΣΤΗΣ ΣΕ ΑΥΤΗ ΤΗ ΣΥΣΚΕΥΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ (30/12/2026). Η ανανέωση γύριζε σιωπηλά στο πρώτο ακίνητο: ο
// διαχειριστής με πολλά ακίνητα συνέχιζε να γράφει δαπάνες σε λάθος ακίνητο.
// Το κλειδί είναι ανά χρήστη και σβήνεται στην αποσύνδεση (lib/localPrivacy.ts).
// ═══════════════════════════════════════════════════════════════════════════

export const LAST_PROPERTY_PREFIX = 'po_last_property_';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
// Με κλειστή αποθήκευση πετά και η ίδια η ανάγνωση του `localStorage`: γι' αυτό
// διαβάζεται μέσα στο `try`.
const device = (): Store => localStorage;

export function rememberProperty(userId: string, propertyId: string, store: () => Store = device): void {
  try { store().setItem(LAST_PROPERTY_PREFIX + userId, propertyId); } catch { /* ιδιωτική περιήγηση */ }
}

export function lastProperty(userId: string, store: () => Store = device): string | null {
  try { return store().getItem(LAST_PROPERTY_PREFIX + userId); } catch { return null; }
}

/** Πρώτα ό,τι ζητά η διεύθυνση, μετά το τελευταίο, μετά το πρώτο της λίστας. Οποιο δεν υπάρχει πια, προσπερνιέται. */
export function pickProperty<P extends { id: string }>(
  list: readonly P[], fromUrl: string | null, remembered: string | null,
): P | null {
  const find = (id: string | null) => (id ? list.find(p => p.id === id) : undefined);
  return find(fromUrl) ?? find(remembered) ?? list[0] ?? null;
}
