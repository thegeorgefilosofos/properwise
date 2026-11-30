// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΟ ΕΥΡΗΜΑ ΣΤΟ ΕΠΙΣΗΜΟ ΕΓΓΡΑΦΟ, ΧΩΡΙΣ ΜΟΝΤΕΛΟ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΠΕΡΙΣΤΑΤΙΚΟ (run 46400083216). Η επαλήθευση μέσω ιστού κόστισε 0,5041$ για
// 1 αναζήτηση και 2 ανακτήσεις: τα αποτελέσματα αναζήτησης σε επίσημους τομείς
// κουβαλούν ολόκληρες σελίδες, όποιο κι αν είναι το `max_content_tokens`. Αν το
// εύρημα αναφέρει ΦΕΚ, η διεύθυνση του εγγράφου βγαίνει ΝΤΕΤΕΡΜΙΝΙΣΤΙΚΑ και την
// κατεβάζει ο δρομέας (runnerFetch.ts). Το μοντέλο βλέπει μόνο ένα απόσπασμα.
//
// ΚΑΜΙΑ ΕΙΚΑΣΙΑ ΔΙΕΥΘΥΝΣΗΣ. Το μόνο μοτίβο που χρησιμοποιείται είναι αυτό που
// ήδη γράφει ως πηγή το μητρώο ισχύος, ελεγμένο από άνθρωπο:
//
//     ΦΕΚ Α΄ 198/2025  →  https://api.et.gr/apiFEK/1/2025/198/pdf
//                          (lib/legal/validity.ts, rental-brackets)
//
// Δηλαδή μόνο για το τεύχος Α΄ (νόμοι), όπου «1» είναι το τεύχος. Για άλλα
// τεύχη (Β΄ υπουργικές αποφάσεις κ.λπ.) το μοτίβο δεν είναι τεκμηριωμένο στο
// αποθετήριο και δεν εφευρίσκεται. Η Βουλή (hellenicparliament.gr) και οι
// εγκύκλιοι της ΑΑΔΕ δεν έχουν δημόσιο, σταθερό σχήμα διεύθυνσης ανά νόμο: χρησιμοποιούνται
// μόνο όταν η σάρωση έδωσε ήδη τέτοια επίσημη διεύθυνση.
//
// Ότι το api.et.gr απαντά σε δρομέα του GitHub δεν μπορεί να ελεγχθεί από εδώ
// (ο διακομιστής ανάκτησης του API παίρνει url_not_accessible). Το αρχείο
// καταγραφής κάθε εκτέλεσης γράφει τομέα, bytes ή HTTP status: η πρώτη δοκιμή
// το δείχνει.
// ═══════════════════════════════════════════════════════════════════════════
import { isOfficial } from './context';
import type { Finding } from './schema';

export type FekRef = { issue: string; number: number; year: number };

/** Τα τεύχη με τεκμηριωμένο μοτίβο στο api.et.gr (βλ. κεφαλίδα). */
const API_ISSUE: Record<string, number> = { Α: 1 };

/**
 * «ΦΕΚ Α΄ 188/13.11.2026», «ΦΕΚ Α 198/2025», «ΦΕΚ Β' 5933/05.11.2025». Ο αριθμός
 * νόμου μόνος του («ν. 5355/2026») δεν είναι ΦΕΚ και δεν επιστρέφεται.
 */
export function fekRefs(text: string): FekRef[] {
  const out: FekRef[] = [];
  const re = /ΦΕΚ\s*([ΑΒΓΔA-D])\s*['΄’`]?\s*(\d{1,5})\s*\/\s*(?:\d{1,2}[./-]\d{1,2}[./-])?(\d{4})/g;
  for (const m of text.matchAll(re)) {
    const issue = m[1].replace('A', 'Α').replace('B', 'Β').replace('C', 'Γ').replace('D', 'Δ');
    const ref = { issue, number: Number(m[2]), year: Number(m[3]) };
    if (!out.some((r) => r.issue === ref.issue && r.number === ref.number && r.year === ref.year)) out.push(ref);
  }
  return out;
}

/** Η διεύθυνση του PDF στο api.et.gr, ή `null` όταν το τεύχος δεν έχει τεκμηριωμένο μοτίβο. */
export function fekUrl(r: FekRef): string | null {
  const code = API_ISSUE[r.issue];
  if (!code || r.year < 1900 || r.year > 2100 || r.number <= 0) return null;
  return `https://api.et.gr/apiFEK/${code}/${r.year}/${r.number}/pdf`;
}

/**
 * Οι επίσημες διευθύνσεις που δοκιμάζει ο δρομέας, με σειρά: ΦΕΚ από το κείμενο
 * του ευρήματος, μετά η επίσημη διεύθυνση της σάρωσης. Μόνο https σε επίσημο τομέα.
 */
export function resolveTargets(f: Finding, official: readonly string[]): string[] {
  const out: string[] = [];
  const add = (u: string | null | undefined) => {
    if (!u || out.includes(u)) return;
    try {
      if (new URL(u).protocol === 'https:' && isOfficial(u, official)) out.push(u);
    } catch {
      /* άκυρη διεύθυνση */
    }
  };
  for (const r of fekRefs(`${f.claim} ${f.newValue} ${f.currentValue}`)) add(fekUrl(r));
  add(f.officialUrl);
  add(f.secondUrl);
  return out;
}
