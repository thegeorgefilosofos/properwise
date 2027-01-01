// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΑΚΙΝΗΤΟ ΑΠΟ ΕΝΑ ΧΑΡΤΙ ΠΟΥ ΕΧΕΙΣ ΗΔΗ: ΛΟΓΑΡΙΑΣΜΟΣ ΡΕΥΜΑΤΟΣ Ή ΜΙΣΘΩΤΗΡΙΟ
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη (01/01/2027): όποιος φεύγει στο myAADE για να βρει το Ε9 δεν
// γυρίζει. Ο λογαριασμός ρεύματος γράφει τη διεύθυνση του ακινήτου και, στα
// δημοτικά τέλη, τα τετραγωνικά του. Η πρώτη είσοδος τον διαβάζει με AI, όπως
// κάθε σάρωση (σκοπός `property_paper`) και γεμίζει τη μικρή φόρμα της
// διεύθυνσης. ΤΙΠΟΤΑ ΔΕΝ ΓΡΑΦΕΤΑΙ ΧΩΡΙΣ ΤΟ ΠΑΤΗΜΑ ΤΟΥ ΧΡΗΣΤΗ.
//
// Ο ΛΟΓΑΡΙΑΣΜΟΣ ΕΧΕΙ ΔΥΟ ΔΙΕΥΘΥΝΣΕΙΣ: του ακινήτου και της αποστολής. Κρατιέται
// μόνο του ακινήτου. Ο,τι δεν στέκει γίνεται `null`, ποτέ μαντεψιά.
//
// ΤΙ ΔΕΝ ΔΙΑΒΑΖΕΤΑΙ: ονόματα, ΑΦΜ, αριθμός παροχής, κωδικοί πληρωμής, ποσά.
// Το Ε9 και η πράξη ΕΝΦΙΑ από φωτογραφία περνούν στον δικό τους έλεγχο (photo.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { isAtak, atakDigits } from '@/lib/property/atak';
import { parsePhotoReply } from './photo';
import { manualDraft } from './onboard';
import type { Draft } from './review';
import type { MyAadeImport, MyAadeParse } from './types';

export type PaperKind = 'bill' | 'lease';

/** Ό,τι κρατιέται από το χαρτί, ελεγμένο πεδίο προς πεδίο. */
export interface PaperProperty {
  kind: PaperKind;
  address: string;
  postcode: string | null;
  sqm: number | null;
  floor: string | null;
  atak: string | null;
}

export type PaperParse =
  | { status: 'paper'; paper: PaperProperty }
  | { status: 'doc'; doc: MyAadeImport }
  | Extract<MyAadeParse, { status: 'unrecognized' }>;

/** Η οδηγία που συνοδεύει το αρχείο (μία, σύντομη: lib/assistant/scanShape.ts). */
export const PAPER_ASK = 'Διάβασε το ακίνητο αυτού του εγγράφου.';

const str = (v: unknown, max: number): string =>
  (typeof v === 'string' || typeof v === 'number' ? String(v) : '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** Τετραγωνικά σε λογικά όρια ενός ακινήτου· αλλιώς `null`. */
function sqmOf(v: unknown): number | null {
  const s = str(v, 12).replace(/\s*(τ\.?μ\.?|m²)$/iu, '');
  const n = Number(/,\d+$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s);
  return s !== '' && Number.isFinite(n) && n >= 5 && n <= 10_000 ? Math.round(n * 100) / 100 : null;
}

/** Η απάντηση της ανάγνωσης. Καθαρή συνάρτηση. */
export function parsePaperReply(raw: unknown, currentYear: number): PaperParse {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  if (o.doc !== 'bill' && o.doc !== 'lease') {
    const r = parsePhotoReply(raw, currentYear);
    return r.status === 'ok' ? { status: 'doc', doc: r.doc } : r;
  }
  const p = o.place && typeof o.place === 'object' && !Array.isArray(o.place) ? (o.place as Record<string, unknown>) : {};
  const street = [str(p.street, 80), str(p.no, 8)].filter(Boolean).join(' ');
  const address = [street, str(p.area, 60)].filter(Boolean).join(', ');
  // Μόνο δήμος δεν είναι διεύθυνση: χωρίς οδό δεν ξέρουμε ποιο ακίνητο είναι.
  if (!str(p.street, 80) || !/\p{L}{2,}/u.test(street)) {
    return { status: 'unrecognized', kind: 'unknown', reason: 'Δεν διαβάστηκε η διεύθυνση του ακινήτου.' };
  }
  const tk = str(p.tk, 10).replace(/\s/g, '');
  const floor = str(p.floor, 6);
  const atak = str(p.atak, 30);
  return {
    status: 'paper',
    paper: {
      kind: o.doc, address,
      postcode: /^\d{5}$/.test(tk) ? tk : null,
      sqm: sqmOf(p.sqm),
      floor: /^-?\d{1,2}$/.test(floor) ? floor : null,
      atak: isAtak(atak) ? atakDigits(atak) : null,
    },
  };
}

/**
 * Η γραμμή του νέου ακινήτου από τη μικρή φόρμα. Αν ο χρήστης άλλαξε τη διεύθυνση
 * που διαβάστηκε, ο Τ.Κ., ο όροφος και ο ΑΤΑΚ του χαρτιού ανήκουν σε άλλο ακίνητο
 * και δεν γράφονται. Το `floor` είναι ο όροφος που δείχνει η φόρμα, όταν τον δείχνει.
 */
export function addressDraft(address: string, sqm: string, paper: PaperProperty | null, floor?: string): Draft {
  const d: Draft = { ...manualDraft(address), sqm: sqm.trim(), floor: floor ?? '' };
  if (!paper || manualDraft(paper.address).address !== d.address) return d;
  return { ...d, postcode: paper.postcode ?? '', floor: floor ?? paper.floor ?? '', atak: paper.atak ?? '' };
}
