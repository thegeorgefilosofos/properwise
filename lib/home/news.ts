// ═══════════════════════════════════════════════════════════════════════════
// «N ΝΕΑ»: ΟΣΑ ΗΡΘΑΝ ΜΟΝΑ ΤΟΥΣ, ΣΕ ΕΝΑ ΗΣΥΧΟ ΣΗΜΑ
// ─────────────────────────────────────────────────────────────────────────
// «Πιο απλό, 3» (30/11/2026, απόφαση ιδιοκτήτη): καμία αλλαγή στο παρασκήνιο
// δεν διακόπτει. Οσα φτάνουν χωρίς να τα ζητήσει ο χρήστης (email προς το
// γραμματοκιβώτιο, παραστατικά από το myDATA, νέα γεγονότα της έρευνας, νέα
// έκδοση της εφαρμογής) μαζεύονται σε ένα σήμα «N νέα» που ανοίγει λίστα.
// Οσα ζήτησε ο ίδιος (αναίρεση, «Κατέβηκε») μένουν μηνύματα, όπως ήταν.
//
// ΤΙ ΕΙΝΑΙ «ΝΕΟ». Ο,τι δεν έχει δει σε αυτόν τον περιηγητή. Την πρώτη φορά
// τίποτα δεν είναι νέο: ό,τι υπάρχει σημειώνεται ως ήδη γνωστό, αλλιώς ο
// χρήστης θα έβλεπε «14 νέα» για πράγματα που είχε ήδη μπροστά του. Το άνοιγμα
// της λίστας τα σημειώνει όλα ως ειδωμένα. Μόνο για ευκολία του θεατή, άρα
// στον περιηγητή· η αλήθεια μένει στις οθόνες τους (Δαπάνες, Λογιστική).
// ═══════════════════════════════════════════════════════════════════════════

export type NewsKind = 'email' | 'mydata' | 'research' | 'update';

export interface NewsItem {
  /** Σταθερό κλειδί: «είδος:id». Από αυτό κρίνεται αν το είδε. */
  key: string;
  kind: NewsKind;
  /** Μία γραμμή, χωρίς ποσά: τι ήρθε. */
  label: string;
  /** Η καρτέλα όπου ζει. */
  tab?: string;
  /** Ενέργεια αντί για καρτέλα (π.χ. «Ανανέωση» της νέας έκδοσης). */
  run?: () => void;
}

/** Πόσα κλειδιά κρατά η μνήμη του περιηγητή. */
export const SEEN_CAP = 400;

/**
 * Τα νέα και η μνήμη που πρέπει να γραφτεί. `seen === null` σημαίνει πρώτη
 * φορά: τίποτα νέο, όλα στη μνήμη. Οσα έρχονται από ενέργεια της εφαρμογής
 * (`kind: 'update'`) δεν αποθηκεύονται ποτέ ως γνωστά από πριν.
 */
export function unseenNews(items: readonly NewsItem[], seen: readonly string[] | null): { fresh: NewsItem[]; seen: string[] } {
  const uniq = [...new Map(items.map(i => [i.key, i])).values()];
  if (seen === null) {
    return { fresh: uniq.filter(i => i.kind === 'update'), seen: capSeen(uniq.filter(i => i.kind !== 'update').map(i => i.key)) };
  }
  const known = new Set(seen);
  return { fresh: uniq.filter(i => !known.has(i.key)), seen: [...seen] };
}

/** Μετά το άνοιγμα: όλα ειδωμένα, τα πιο πρόσφατα κρατιούνται. */
export function markSeen(seen: readonly string[], items: readonly NewsItem[]): string[] {
  const keys = items.filter(i => i.kind !== 'update').map(i => i.key);
  return capSeen([...seen.filter(k => !keys.includes(k)), ...keys]);
}

const capSeen = (keys: string[]) => keys.slice(-SEEN_CAP);

/** «1 νέο», «3 νέα». */
export const newsLabel = (n: number) => `${n} ${n === 1 ? 'νέο' : 'νέα'}`;

// ── Ο ΔΙΑΥΛΟΣ: ό,τι ανακοινώνεται εκτός οθόνης (νέα έκδοση) ─────────────────
// Κρατιέται εδώ, όχι στο σήμα: η νέα έκδοση μπορεί να βρεθεί όσο ο χρήστης
// είναι σε άλλη καρτέλα και το σήμα δεν είναι στημένο.
const pushed = new Map<string, NewsItem>();
const listeners = new Set<() => void>();

export function pushNews(item: NewsItem): void {
  pushed.set(item.key, item);
  listeners.forEach(l => l());
}
export function pushedNews(): NewsItem[] { return [...pushed.values()]; }
export function onNews(l: () => void): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
