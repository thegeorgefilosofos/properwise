// ═══════════════════════════════════════════════════════════════════════════
// «ΤΙ ΔΗΛΩΝΕΙΣ ΑΥΤΟΝ ΤΟΝ ΜΗΝΑ»: ΜΙΑ ΛΙΣΤΑ, ΚΑΝΕΝΑΣ ΝΕΟΣ ΚΑΝΟΝΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Δύο υποχρεώσεις της βραχυχρόνιας· και οι δύο ζουν ήδη στον κώδικα:
//   · Δήλωση Βραχυχρόνιας Διαμονής ανά αναχώρηση. Η προθεσμία είναι η
//     υποχρέωση `str-registry` του μήνα που ακολουθεί την αναχώρηση
//     (lib/tax/greekTaxCalendar.ts).
//   · Τέλος ανθεκτικότητας για τα στοιχεία που εκδόθηκαν τον προηγούμενο μήνα:
//     όλη η διαμονή στον μήνα της αναχώρησης, εκτός αν οι μήνες της έχουν
//     διαφορετικό ποσό. Βγαίνει από το `levyReceipts` (lib/billing/climateLevyCategories.ts), η προθεσμία
//     από την υποχρέωση `str-climate-fee` του τρέχοντος μήνα.
// Αν αλλάξει ο νόμος, αλλάζουν εκείνα τα αρχεία και η λίστα ακολουθεί.
// ═══════════════════════════════════════════════════════════════════════════
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';
import { levyReceipts } from '@/lib/billing/climateLevyCategories';
import { awaitsDeclaration } from '@/lib/clients/stayAmounts';
import { cents } from '@/lib/core/money';

export interface DeclStay {
  id: string;
  check_in: string | null;
  check_out: string | null;
  declared_at?: string | null;
}

export interface DeclareGroup<S extends DeclStay = DeclStay> {
  /** Η προθεσμία της Δήλωσης Βραχυχρόνιας Διαμονής (ISO), από το ημερολόγιο. */
  deadline: string;
  overdue: boolean;
  stays: S[];
}

export interface LevyDue {
  year: number;
  /** 0 = Ιανουάριος: ο μήνας που εκδόθηκαν τα στοιχεία. */
  month0: number;
  nights: number;
  amount: number;
  /** Η προθεσμία απόδοσης (ISO), από το ημερολόγιο. */
  deadline: string;
}

export interface DeclareMonth<S extends DeclStay = DeclStay> {
  groups: DeclareGroup<S>[];
  count: number;
  levy: LevyDue | null;
}

const next = (y: number, m1: number): [number, number] => (m1 === 12 ? [y + 1, 1] : [y, m1 + 1]);

/** Η ημερομηνία μιας υποχρέωσης του ημερολογίου από το κλειδί της. */
function obligationDate(kind: 'str-registry' | 'str-climate-fee', y: number, m1: number): string | null {
  const id = `${kind}-${y}-${m1}`;
  return greekPropertyTaxObligations(y, 'short_term').find(o => o.id === id)?.date ?? null;
}

export function declareMonth<S extends DeclStay>(
  stays: readonly S[], today: string, meta: { sqm?: number | null; isHouse?: boolean },
): DeclareMonth<S> {
  // ── Οι δηλώσεις ανά προθεσμία ──────────────────────────────────────────
  const byDeadline = new Map<string, S[]>();
  for (const s of stays) {
    const out = (s.check_out || '').slice(0, 10);
    if (!s.check_in || !out || !awaitsDeclaration(s, today)) continue;
    const [y, m1] = next(Number(out.slice(0, 4)), Number(out.slice(5, 7)));
    const d = obligationDate('str-registry', y, m1);
    if (!d) continue;
    byDeadline.set(d, [...(byDeadline.get(d) ?? []), s]);
  }
  const groups = [...byDeadline.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([deadline, list]) => ({
      deadline, overdue: deadline < today,
      stays: [...list].sort((a, b) => (a.check_out || '').localeCompare(b.check_out || '')),
    }));

  // ── Το τέλος του προηγούμενου μήνα ──────────────────────────────────────
  const ty = Number(today.slice(0, 4)), tm1 = Number(today.slice(5, 7));
  const [py, pm1] = tm1 === 1 ? [ty - 1, 12] : [ty, tm1 - 1];
  let nights = 0, amount = 0;
  for (const s of stays) {
    if (!s.check_in || !s.check_out) continue;
    for (const m of levyReceipts(s.check_in.slice(0, 10), s.check_out.slice(0, 10), meta.sqm, meta.isHouse)) {
      if (m.year === py && m.month0 === pm1 - 1) { nights += m.nights; amount += m.levy; }
    }
  }
  const levyDeadline = obligationDate('str-climate-fee', ty, tm1);
  const levy = nights > 0 && levyDeadline
    ? { year: py, month0: pm1 - 1, nights, amount: cents(amount), deadline: levyDeadline }
    : null;

  return { groups, count: groups.reduce((n, g) => n + g.stays.length, 0), levy };
}
