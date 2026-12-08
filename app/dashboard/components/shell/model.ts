'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΤΥΠΟΙ ΤΟΥ ΠΙΝΑΚΑ: ΑΚΙΝΗΤΟ, ΔΑΠΑΝΗ, ΛΟΓΑΡΙΑΣΜΟΣ, ΜΙΣΘΩΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Ό,τι διαβάζουν μαζί το κέλυφος του πίνακα (page.tsx) και η Επισκόπηση.
// ═══════════════════════════════════════════════════════════════════════════

export interface Property {
  id: string; user_id: string; name: string; prop_type: string | null;
  address: string | null; postal_code: string | null; sqm: number | null; ownership: string | null;
  value: number | null; obj_value: number | null; purchase_price: number | null;
  purchase_date: string | null; target_rent: number | null; enfia: number | null;
  insurance_amount: number | null; insurance_company: string | null;
  insurance_expiry: string | null; pea_class: string | null; year_built: number | null;
  atak: string | null; floor: number | string | null; heating: string | null;
  parking_spaces: number | null; storage_sqm: number | null; bedrooms: number | null;
  rental_mode: string | null; client_id: string | null;
  /** jsonb [{name, afm, pct, address}]· διαβάζεται με το `readCoOwners` (lib/property/coOwners.ts). */
  co_owners: unknown; power_supply_no: string | null;
  /** Τα στοιχεία του ΠΕΑ (lib/property/peaExpiry.ts). */
  pea_number: string | null; pea_issued: string | null; pea_expiry: string | null;
  notes: string | null; status_detail: string | null; created_at: string;
}
// ΤΑ ΠΕΔΙΑ ΠΟΥ ΛΕΙΠΑΝ. Οι δύο τύποι περιέγραφαν λιγότερα από όσα διαβάζει η
// οθόνη, οπότε κάθε χρήση των υπολοίπων περνούσε από `as any` — δεκατέσσερα
// σημεία, το καθένα μια θέση όπου ένα λάθος όνομα στήλης δεν θα το έπιανε
// τίποτα. Ό,τι ζητά το ερώτημα, δηλώνεται εδώ.
export interface Expense  { id:string; amount:number; date:string; category:string; description:string;
                     paid?:boolean|null; expense_group?:string|null; payment_method?:string|null; }
// Το `avg_amount` έφυγε: ΔΕΝ είναι στήλη κανενός πίνακα. Επειδή το ερώτημα
// κάνει `select('*')`, καμία 42703 δεν έσκαγε — απλώς ήταν πάντα undefined και
// το `b.avg_amount || b.amount` έδειχνε το ποσό του ΤΕΛΕΥΤΑΙΟΥ λογαριασμού κάτω
// από τον τίτλο «Μέσοι λογαριασμοί». Ο ιδιοκτήτης έβλεπε τον Ιανουάριο του
// ρεύματος, με τη θέρμανση μέσα και έχτιζε πάνω του ετήσιο προϋπολογισμό.
export interface Bill     { id:string; type:string; amount:number; paid:boolean;
                     due_date?:string|null; name?:string|null; category?:string|null; }
export interface Task     { id:string; title:string; due_date:string|null; priority:string; completed:boolean; }
export interface Tenant   { monthly_rent:number|null; lease_end:string|null; }
/** Το ενοίκιο και ο τρόπος είσπραξης, ανά ακίνητο του χαρτοφυλακίου. */
export interface TenRow { property_id: string; monthly_rent: number | null; e_payment: boolean | null }
/** Ό,τι θέλει η Επισκόπηση από τον τρέχοντα μισθωτή, πέρα από το ενοίκιο. */
export interface TenantFull { id?:string; lease_start:string|null; lease_end:string|null; e_payment?:boolean|null; payment_frequency?:string|null; rent_due_day?:number|null }

// ── Η ΡΑΜΠΑ ΤΗΣ ΚΑΤΑΣΤΑΣΗΣ ΕΦΥΓΕ ───────────────────────────────────────────
// Επτά αποχρώσεις του accent έβαφαν μια κουκκίδα δίπλα σε κάθε κατάσταση, στη
// μπάρα και στο μενού της. Η ετικέτα ήδη έλεγε τη λέξη· κανείς δεν θυμάται ότι
// το «60%» είναι «Ανακαίνιση». Το μενού δείχνει πλέον την τρέχουσα κατάσταση με
// σημάδι, όχι με χρώμα (app/dashboard/page.tsx).
