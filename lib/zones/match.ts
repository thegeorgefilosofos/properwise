// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΤΙΜΕΣ ΖΩΝΗΣ: ΤΙ ΡΩΤΑΜΕ ΤΗ ΒΑΣΗ ΚΑΙ ΠΩΣ ΤΑΙΡΙΑΖΕΙ Ο ΔΡΟΜΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Ο κατάλογος ζει στη Supabase (20261228180000). Η αναζήτηση περιοχής γίνεται εκεί·
// ο δρόμος ταιριάζει εδώ, στη συσκευή, και δεν στέλνεται πουθενά.
// ═══════════════════════════════════════════════════════════════════════════
import { fold } from '@/lib/tax/aadeE2';

export interface ZoneArea { id: number; name: string; municipality: string; community: string; hint: string; zones: number; min_eur: number; max_eur: number }
export interface ZonePrice { code: number; letter: string; is_linear: boolean; eur_per_sqm: number; bounds: string | null }

const words = (s: string): string[] => fold(s).replace(/[^Α-Ω0-9]+/gu, ' ').trim().split(' ').filter(Boolean);

/** «ΧΑΛΑΝΔΡΙ» και «ΧΑΛΑΝΔΡΙΟΥ» συμφωνούν ως την κατάληξη. Οι σύντομες λέξεις μένουν ολόκληρες. */
const stem = (w: string): string => (w.length > 4 ? w.replace(/(ΕΩΣ|ΟΥΣ|ΟΣ|ΟΥ|ΑΣ|ΗΣ|ΕΣ|ΟΙ|ΩΝ|Α|Η|Ο|Ι|Σ)$/u, '') : w.length === 4 ? w.replace(/[ΑΗΟΙΣ]$/u, '') : w);

const SKIP = new Set(['ΔΗΜΟΣ', 'ΔΗΜΟΥ', 'ΟΔΟΣ', 'ΟΔΟΥ', 'ΛΕΩΦΟΡΟΣ', 'ΛΕΩΦ']);

/** Το ερώτημα προς τη zone_search, ή κενό όταν δεν υπάρχει ακόμη κάτι να αναζητηθεί. */
export function areaQuery(typed: string): string {
  const w = words(typed).filter(x => !SKIP.has(x)).slice(0, 5).map(stem);
  return (w[0]?.length ?? 0) >= 2 ? w.join(' ') : '';
}

/** Οι ζώνες που γράφουν τον δρόμο στα όριά τους. Ο αριθμός της διεύθυνσης αγνοείται. */
export function zonesOnStreet(zones: readonly ZonePrice[], street: string): ZonePrice[] {
  const w = words(street).filter(x => !SKIP.has(x) && !/^\d+$/.test(x)).map(stem);
  if (!w.length || w.join('').length < 3) return [];
  // Μέσα στον ίδιο δρόμο: «ΑΓΙΑΣ ΣΟΦΙΑΣ» δεν ταιριάζει με «ΑΓΙΑΣ ΖΩΝΗΣ - ΣΟΦΙΑΣ».
  return zones.filter(z => (z.bounds ?? '').split(/\n| - |\(από | μέχρι |\)/).some(s => {
    const own = words(s);
    return w.every(x => own.some(o => o.startsWith(x)));
  }));
}
