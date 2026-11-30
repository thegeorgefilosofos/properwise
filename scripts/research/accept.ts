// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΡΙΣΗ ΤΟΥ ΚΩΔΙΚΑ ΜΕΤΑ ΤΗΝ ΚΡΙΣΗ ΤΟΥ ΜΟΝΤΕΛΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Το «confirmed» του ελεγκτή δεν αρκεί. Ενα εύρημα γίνεται ζήτημα μόνο αν:
//
//   1. η διεύθυνση είναι σε επίσημο τομέα (όχι ειδήσεις, όχι λογιστικά site)
//   2. η σελίδα ΟΝΤΩΣ ανακτήθηκε σε αυτή την επαλήθευση
//   3. το απόσπασμα υπάρχει μέσα στο κείμενο που ανακτήθηκε (όπου είναι κείμενο·
//      για PDF το API δεν δίνει κείμενο και ο έλεγχος αυτός δεν γίνεται)
//   4. η βεβαιότητα φτάνει το κατώτατο όριο
//
// Κάθε απόρριψη λέει γιατί, για να φαίνεται στο αρχείο καταγραφής.
// ═══════════════════════════════════════════════════════════════════════════
import { MIN_CONFIDENCE } from './config';
import { isOfficial } from './context';
import type { Verdict } from './schema';

export function normUrl(u: string): string {
  try {
    const x = new URL(u);
    x.hash = '';
    return `${x.hostname.replace(/^www\./, '')}${decodeURI(x.pathname).replace(/\/+$/, '')}${x.search}`.toLowerCase();
  } catch {
    return u.trim().toLowerCase();
  }
}

export function squash(s: string): string {
  return s.normalize('NFC').toLowerCase().replace(/[«»"“”„'’]/g, '').replace(/\s+/g, ' ').trim();
}

/** Πόσοι χαρακτήρες του αποσπάσματος πρέπει να βρεθούν αυτούσιοι. */
export const QUOTE_EXCERPT = 60;

/**
 * Το απόσπασμα υπάρχει στη σελίδα αν ένα αυτούσιο κομμάτι του, τουλάχιστον
 * 60 χαρακτήρων (ή όλο, αν είναι μικρότερο), βρίσκεται στο κείμενό της. Σε PDF
 * και ΦΕΚ το κείμενο έχει συλλαβισμούς στο τέλος γραμμής και κεφαλίδες σελίδας
 * που το μοντέλο δεν αντιγράφει· ένα ολόκληρο απόσπασμα 300 χαρακτήρων δεν
 * ταιριάζει ποτέ αυτολεξεί. Ενα αυτούσιο κομμάτι 60 χαρακτήρων από επίσημη
 * σελίδα δεν προκύπτει κατά τύχη.
 */
export function quoteIn(quote: string, text: string): boolean {
  const hay = squash(text);
  const parts = squash(quote)
    .split(/…|\.\.\./)
    .map((p) => p.trim())
    .filter((p) => p.length >= 15);
  for (const p of parts) {
    if (p.length <= QUOTE_EXCERPT) {
      if (hay.includes(p)) return true;
      continue;
    }
    for (let i = 0; i + QUOTE_EXCERPT <= p.length; i += 10) if (hay.includes(p.slice(i, i + QUOTE_EXCERPT))) return true;
  }
  return false;
}

/** `missing`: η επίσημη σελίδα δεν ανακτήθηκε. Δεν είναι κρίση περιεχομένου· είναι «αβέβαιο». */
export type Decision = { ok: true; officialUrl: string } | { ok: false; why: string; missing?: true };

export function decide(v: Verdict, official: readonly string[], fetched: Map<string, string | null>): Decision {
  if (v.verdict !== 'confirmed') return { ok: false, why: `ο ελεγκτής: ${v.verdict}` };
  if (v.confidence < MIN_CONFIDENCE) return { ok: false, why: `βεβαιότητα ${v.confidence} < ${MIN_CONFIDENCE}` };
  if (!isOfficial(v.officialUrl, official)) return { ok: false, why: `όχι επίσημη πηγή: ${v.officialUrl}` };

  const want = normUrl(v.officialUrl);
  let page: [string, string | null] | undefined = [...fetched].find(([u]) => normUrl(u) === want);
  if (!page) {
    // Ανακατεύθυνση: δεκτό μόνο αν ανακτήθηκε σελίδα του ΙΔΙΟΥ επίσημου τομέα.
    const host = new URL(v.officialUrl).hostname.replace(/^www\./, '');
    page = [...fetched].find(([u]) => isOfficial(u, official) && new URL(u).hostname.replace(/^www\./, '') === host);
  }
  if (!page) return { ok: false, why: 'η επίσημη σελίδα δεν ανακτήθηκε στην επαλήθευση', missing: true };
  const [url, text] = page;
  if (text !== null && !quoteIn(v.quote, text)) return { ok: false, why: 'το απόσπασμα δεν βρέθηκε στη σελίδα που ανακτήθηκε' };
  return { ok: true, officialUrl: url };
}
