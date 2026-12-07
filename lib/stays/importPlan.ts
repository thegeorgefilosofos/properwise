// ═══════════════════════════════════════════════════════════════════════════
// ΑΠΟ ΤΟ ΦΥΛΛΟ ΣΤΗ ΒΑΣΗ: ΕΝΗΜΕΡΩΣΗ Η ΝΕΑ ΓΡΑΜΜΗ, ΠΟΤΕ ΔΙΠΛΗ
// ─────────────────────────────────────────────────────────────────────────
// Το iCal φέρνει συνήθως τη διαμονή πρώτο, χωρίς ποσά. Ίδιο ακίνητο, ίδια
// άφιξη και αναχώρηση = η ίδια διαμονή: παίρνει τα ποσά. Αλλιώς νέα γραμμή.
// Τα ποσά γράφονται με το μοντέλο του lib/clients/stayAmounts.ts: ακαθάριστο
// στο `gross_guest_paid`, προμήθεια στο `platform_fee`, `amount_basis` =
// 'gross' και το καθαρό στο `total`. Οι φόροι που κράτησε η πλατφόρμα δεν
// γράφονται ως τέλος ανθεκτικότητας: δεν τους εισέπραξε ο ιδιοκτήτης.
// ═══════════════════════════════════════════════════════════════════════════
import { stayKey } from '@/lib/clients/ical';
import type { PlatformStay } from './platformCsv';

export interface ExistingStay { id: string; property_id: string | null; check_in: string | null; check_out: string | null }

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

export function planImport(
  stays: readonly PlatformStay[], assignments: Readonly<Record<string, string | null>>,
  existing: readonly ExistingStay[],
): ImportPlan {
  const byKey = new Map(existing.map(e => [stayKey(e.property_id || '', (e.check_in || '').slice(0, 10), (e.check_out || '').slice(0, 10)), e.id]));
  const inserted = new Set<string>();
  const plan: ImportPlan = { updates: [], inserts: [], unassigned: 0 };
  for (const s of stays) {
    const propertyId = assignments[s.listing];
    if (!propertyId) { plan.unassigned++; continue; }
    const amounts = { gross_guest_paid: s.gross, platform_fee: s.fee, amount_basis: 'gross' as const, total: s.net };
    const key = stayKey(propertyId, s.checkIn, s.checkOut);
    if (inserted.has(key)) continue;
    const id = byKey.get(key);
    if (id) plan.updates.push({ id, patch: { ...amounts, nights: s.nights, channel: s.channel } });
    else {
      plan.inserts.push({
        property_id: propertyId, check_in: s.checkIn, check_out: s.checkOut, nights: s.nights, channel: s.channel,
        ...amounts, notes: `Εισαγωγή CSV ${CHANNEL_NAME[s.channel]} · ${s.code}`,
      });
      inserted.add(key);
    }
  }
  return plan;
}
