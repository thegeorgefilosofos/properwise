// ═══════════════════════════════════════════════════════════════════════════
// «ΔΕΝ ΤΟ ΞΕΡΩ, ΥΠΟΛΟΓΙΣΜΟΣ»: Η ΕΚΤΙΜΗΣΗ ΤΟΥ ΕΝΦΙΑ ΣΤΟΝ ΟΔΗΓΟ ΑΚΙΝΗΤΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Ο οδηγός ζητούσε «ΕΝΦΙΑ τον χρόνο» και όποιος δεν είχε το εκκαθαριστικό
// μπροστά του έμενε σε κενό πεδίο (πάνελ πελατών, εύρημα 12). Η εφαρμογή ήξερε
// ήδη να τον εκτιμά από εμβαδόν και αξία: η Επισκόπηση το κάνει για κάθε
// ακίνητο χωρίς δηλωμένο ποσό (lib/facts/enfia.ts, `enfiaForYear`).
//
// ΚΑΜΙΑ ΔΕΥΤΕΡΗ ΜΗΧΑΝΗ. Εδώ καλείται η ίδια `estimateENFIAFromFacts`, με την
// ίδια επιλογή αξίας (αντικειμενική πριν από την εμπορική) και το ίδιο μερίδιο.
// Ο υπολογισμός ζει στο lib/billing/enfia.ts και δεν αγγίζεται.
// ═══════════════════════════════════════════════════════════════════════════
import { estimateENFIAFromFacts, enfiaTypeBlock } from '@/lib/billing/enfia';
import { roundHalfUp } from '@/lib/core/money';

/** Τα πεδία του οδηγού, όπως τα κρατά η φόρμα (κείμενο). */
export interface EnfiaGuessFacts {
  objValue: string; value: string; sqm: string;
  yearBuilt: string; floor: string; propType: string; ownership: string;
  /** Το έτος του ΕΝΦΙΑ που δείχνει η κάρτα του οδηγού. */
  year: number;
}

const pos = (s: string): number => {
  const v = parseFloat(s.replace(',', '.'));
  return Number.isFinite(v) && v > 0 ? v : 0;
};

/** Υπάρχει εκτίμηση για αυτόν τον τύπο; Οχι για γήπεδο ή οικόπεδο. */
export const enfiaGuessable = (propType: string): boolean => !enfiaTypeBlock(propType);

/** Ο ετήσιος ΕΝΦΙΑ του μεριδίου, σε λεπτά· `null` όταν λείπει εμβαδόν ή αξία. */
export function enfiaGuess(f: EnfiaGuessFacts): number | null {
  const r = estimateENFIAFromFacts({
    value: pos(f.objValue) || pos(f.value), sqm: pos(f.sqm), yearBuilt: f.yearBuilt || null,
    floor: f.floor || null, taxYear: f.year, propType: f.propType, ownershipPct: pos(f.ownership) || 100,
    objective: pos(f.objValue) > 0,
  });
  return r && r.annual > 0 ? roundHalfUp(r.annual, 2) : null;
}
