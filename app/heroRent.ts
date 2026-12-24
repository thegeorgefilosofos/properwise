// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΕΝΟΙΚΙΟ ΤΟΥ HERO, ΚΟΙΝΟ ΣΤΗ ΣΕΛΙΔΑ
// ─────────────────────────────────────────────────────────────────────────
// Ο επισκέπτης το γράφει μία φορά, στο hero (app/HeroFirstLook.tsx). Το ίδιο
// ποσό κουβαλά το κολλημένο κουμπί του κινητού και το βρίσκει γραμμένο η
// κάρτα «Δοκίμασε με το δικό σου ακίνητο» (app/HomeDemo.tsx): η σελίδα δεν
// δείχνει ποτέ δύο διαφορετικά ενοίκια για το ίδιο σπίτι.
// ═══════════════════════════════════════════════════════════════════════════
let rent: number | null = null;
const subs = new Set<() => void>();

export const heroRent = (): number | null => rent;
export function setHeroRent(n: number | null): void {
  if (n === rent) return;
  rent = n;
  subs.forEach(f => f());
}
export function subscribeHeroRent(f: () => void): () => void {
  subs.add(f);
  return () => { subs.delete(f); };
}
