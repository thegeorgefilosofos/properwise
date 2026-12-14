// ═══════════════════════════════════════════════════════════════════════════
// ΟΡΙΟ ΡΥΘΜΟΥ ΓΙΑ ΤΗ ΔΗΜΟΣΙΑ ΦΟΡΜΑ ΤΗΣ ΕΡΕΥΝΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Η έρευνα δεν ζητά σύνδεση, άρα το όριο δεν μπορεί να είναι ανά χρήστη.
// Δύο φράγματα, γιατί κανένα μόνο του δεν αρκεί:
//   1. εδώ, ανά διεύθυνση, στη μνήμη της συνάρτησης: κόβει τον ένα που πατά
//      επανάληψη. Κάθε στιγμιότυπο έχει τη δική του μνήμη, οπότε είναι φρένο,
//      όχι εγγύηση·
//   2. στη βάση, συνολικό ταβάνι ανά δέκα λεπτά (`survey_submit`): αυτό κρατά
//      και όταν τα αιτήματα μοιράζονται σε πολλά στιγμιότυπα.
// ΓΙΑΤΙ ΟΧΙ ΔΙΕΥΘΥΝΣΗ ΣΤΗ ΒΑΣΗ: η έρευνα υπόσχεται ότι κρατά μόνο απαντήσεις
// και email. Η διεύθυνση ζει μόνο εδώ, στη μνήμη, για ένα λεπτό.
// ═══════════════════════════════════════════════════════════════════════════

export interface Limiter {
  /** Χωρά ακόμη ένα αίτημα για αυτό το κλειδί; Αν ναι, το μετρά. */
  take(key: string, now?: number): boolean;
  /** Πόσα κλειδιά κρατά τώρα στη μνήμη. */
  size(): number;
}

export function createLimiter(o: { limit: number; windowMs: number; maxKeys: number }): Limiter {
  const hits = new Map<string, number[]>();
  return {
    take(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter(t => now - t < o.windowMs);
      if (recent.length >= o.limit) { hits.set(key, recent); return false; }
      recent.push(now);
      hits.delete(key);
      hits.set(key, recent);
      // Ο χάρτης κρατά τη σειρά εισαγωγής: φεύγουν πρώτα τα παλαιότερα κλειδιά.
      while (hits.size > o.maxKeys) {
        const oldest = hits.keys().next().value;
        if (oldest === undefined) break;
        hits.delete(oldest);
      }
      return true;
    },
    size: () => hits.size,
  };
}

type Headers = { get(name: string): string | null };

/** Η διεύθυνση του επισκέπτη όπως τη δίνει ο διαμεσολαβητής της πλατφόρμας. */
export function clientKey(h: Headers): string {
  const first = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || (h.get('x-real-ip') ?? '').trim();
  return first ? first.slice(0, 64) : 'unknown';
}
