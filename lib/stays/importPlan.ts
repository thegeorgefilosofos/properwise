// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΟ ΦΥΛΛΟ ΣΤΗ ΒΑΣΗ: ΕΝΗΜΕΡΩΣΗ Η ΝΕΑ ΓΡΑΜΜΗ, ΠΟΤΕ ΔΙΠΛΗ
// ─────────────────────────────────────────────────────────────────────────
// Το iCal φέρνει συνήθως τη διαμονή πρώτο, χωρίς ποσά. Ίδιο ακίνητο, ίδια
// άφιξη και αναχώρηση = η ίδια διαμονή: παίρνει τα ποσά. Αλλιώς νέα γραμμή.
// Ξανανέβασμα: η γραμμή που έγραψε η προηγούμενη εισαγωγή βρίσκεται από τον
// κωδικό κράτησης στο `notes`, πριν από τις ημερομηνίες. Έτσι δύο κρατήσεις
// με τις ίδιες ημερομηνίες στο ίδιο ακίνητο (δύο δωμάτια) μένουν δύο γραμμές
// και η δεύτερη δεν σβήνει τα ποσά της πρώτης.
// Τα ποσά γράφονται με το μοντέλο του lib/clients/stayAmounts.ts: ακαθάριστο
// στο `gross_guest_paid`, προμήθεια στο `platform_fee`, `amount_basis` =
// 'gross' και το καθαρό στο `total`. Οι φόροι που κράτησε η πλατφόρμα δεν
// γράφονται ως τέλος ανθεκτικότητας: δεν τους εισέπραξε ο ιδιοκτήτης.
// ═══════════════════════════════════════════════════════════════════════════
import { stayKey } from '@/lib/clients/ical';
import type { PlatformStay } from './platformCsv';

export interface ExistingStay {
  id: string; property_id: string | null; check_in: string | null; check_out: string | null;
  notes?: string | null;
}

export interface StayAmountsPatch {
  gross_guest_paid: number; platform_fee: number; amount_basis: 'gross'; total: number;
  nights: number; channel: PlatformStay['channel'];
}
export interface StayInsert extends StayAmountsPatch {
  property_id: string; check_in: string; check_out: string; notes: string;
}

export interface ImportPlan {
  updates: { id: string; patch: StayAmountsPatch }[];
  inserts: StayInsert[];
  unassigned: number;
}

const CHANNEL_NAME: Record<PlatformStay['channel'], string> = { airbnb: 'Airbnb', booking: 'Booking.com' };

/** Η σημείωση της γραμμής που γράφει η εισαγωγή· ο κωδικός είναι το τελευταίο της κομμάτι. */
export const importNote = (s: Pick<PlatformStay, 'channel' | 'code'>): string => `Εισαγωγή CSV ${CHANNEL_NAME[s.channel]} · ${s.code}`;
const codeOfNote = (notes: string | null | undefined): string | null => /^Εισαγωγή CSV .+ · (\S+)$/.exec((notes || '').trim())?.[1] ?? null;

export function planImport(
  stays: readonly PlatformStay[], assignments: Readonly<Record<string, string | null>>,
  existing: readonly ExistingStay[],
): ImportPlan {
  const day = (v: string | null) => (v || '').slice(0, 10);
  const byCode = new Map<string, string>();
  const byKey = new Map<string, string[]>();
  for (const e of existing) {
    const code = codeOfNote(e.notes);
    if (code) byCode.set(`${e.property_id}|${code}`, e.id);
    const k = stayKey(e.property_id || '', day(e.check_in), day(e.check_out));
    byKey.set(k, [...(byKey.get(k) ?? []), e.id]);
  }
  const claimed = new Set<string>();
  const plan: ImportPlan = { updates: [], inserts: [], unassigned: 0 };
  for (const s of stays) {
    const propertyId = assignments[s.listing];
    if (!propertyId) { plan.unassigned++; continue; }
    const amounts = { gross_guest_paid: s.gross, platform_fee: s.fee, amount_basis: 'gross' as const, total: s.net };
    // (1) η γραμμή αυτής της κράτησης· (2) μια αδιεκδίκητη γραμμή με τις ίδιες
    // ημερομηνίες (iCal)· (3) νέα γραμμή.
    const mine = byCode.get(`${propertyId}|${s.code}`);
    const id = mine && !claimed.has(mine) ? mine
      : (byKey.get(stayKey(propertyId, s.checkIn, s.checkOut)) ?? []).find(x => !claimed.has(x) && ![...byCode.values()].includes(x));
    if (id) {
      claimed.add(id);
      plan.updates.push({ id, patch: { ...amounts, nights: s.nights, channel: s.channel } });
    } else {
      plan.inserts.push({
        property_id: propertyId, check_in: s.checkIn, check_out: s.checkOut, nights: s.nights, channel: s.channel,
        ...amounts, notes: importNote(s),
      });
    }
  }
  return plan;
}
