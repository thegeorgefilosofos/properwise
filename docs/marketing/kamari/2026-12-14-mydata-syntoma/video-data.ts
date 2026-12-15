// v4.4 (ιδιοκτήτης): στην ταινία καμία εκπρόθεσμη κατάσταση (κόκκινη ή πορτοκαλί). Τα δεδομένα επίδειξης του πάγκου
// (scripts/perf-bench/data.ts) μένουν ίδια για τις μετρήσεις· εδώ, μόνο για το βίντεο, ό,τι θα είχε λήξει στις
// 14/12/2026 είτε έχει γίνει (δηλωμένες διαμονές, πληρωμένα ενοίκια) είτε έχει προθεσμία λίγο αργότερα. Τα ποσά
// δεν αλλάζουν· ό,τι αριθμό δείχνει η οθόνη τον υπολογίζει η εφαρμογή.
import { portfolio as benchPortfolio } from '../../../../scripts/perf-bench/data';
export * from '../../../../scripts/perf-bench/data';

const NOW = '2026-12-14';
type Row = Record<string, unknown>;
const shiftDays = (d: string, n: number): string => {
  const t = new Date(d.slice(0, 10) + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10) + d.slice(10);
};

export function portfolio(n: number): ReturnType<typeof benchPortfolio> {
  const b = benchPortfolio(n), r = b.rows as Record<string, Row[]>;
  // Διαμονές: όσες έπρεπε να δηλωθούν ως τις 20/11 είναι δηλωμένες.
  for (const s of r.client_stays ?? []) if (String(s.check_out) < '2026-11-01') s.declared_at = '2026-11-18T09:00:00Z';
  // Λογαριασμοί απλήρωτοι με περασμένη προθεσμία: εκδίδονται τον Δεκέμβριο, προθεσμία μέσα στον επόμενο μήνα.
  let k = 0;
  for (const x of r.bills ?? []) if (!x.paid && String(x.due_date) < NOW) {
    x.issue_date = `2026-12-${String(10 + k).padStart(2, '0')}`; x.due_date = k % 2 ? '2027-01-08' : '2026-12-28'; k++;
  }
  // Ενοίκια με περασμένη προθεσμία: πληρωμένα.
  for (const x of r.rent_payments ?? []) if (!x.paid && String(x.due_date) < NOW) x.paid = true;
  // Εκκρεμότητες: η εκπρόθεσμη παίρνει προθεσμία τον Ιανουάριο.
  for (const x of r.checklist_items ?? []) if (!x.completed && String(x.due_date) < NOW) x.due_date = '2027-01-20';
  // Η κουκκίδα του «Περισσότερα» (app/dashboard/components/shell/alerts.ts): καμία κρίσιμη εκκρεμότητα σε αναμονή και
  // καμία εγγύηση που λήγει μέσα σε 90 ημέρες. Η εκκρεμότητα μένει ανοιχτή, με κανονική προτεραιότητα.
  for (const x of r.checklist_items ?? []) if (!x.completed && x.priority === 'critical') x.priority = 'normal';
  // Ο διπλός της βάσης κρατά μόνο τα φίλτρα `eq`· η ολοκληρωμένη εργασία γύριζε ως ανοιχτή με περασμένη προθεσμία.
  for (const x of r.checklist_items ?? []) if (x.completed) x.due_date = null;
  for (const x of r.inventory_items ?? []) if (x.warranty_expiry && String(x.warranty_expiry) < '2027-03-15') x.warranty_expiry = shiftDays(String(x.warranty_expiry), 120);
  // Ημερολόγιο: όλα τα γεγονότα μετά τις 14/12, με την ίδια σειρά και τις ίδιες αποστάσεις.
  for (const x of r.calendar_events ?? []) { x.event_date = shiftDays(String(x.event_date), 118); x.created_at = shiftDays(String(x.created_at), 118); }
  return b;
}
