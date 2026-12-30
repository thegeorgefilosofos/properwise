// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΒΙΒΛΙΟ ΤΗΣ ΧΡΗΣΗΣ, ΜΙΑ ΦΟΡΑ: ΓΙΑ ΤΗ ΛΟΓΙΣΤΙΚΗ ΚΑΙ ΓΙΑ ΤΟ ΠΑΚΕΤΟ
// ─────────────────────────────────────────────────────────────────────────
// Ζούσε μέσα στο useAccounting (το «Αρχείο για τον λογιστή» της Λογιστικής).
// Από εδώ το παίρνει και ο φάκελος ανά ΑΦΜ (meetingPackExport.ts), ώστε ο
// λογιστής να βρίσκει το αρχείο της χρονιάς μέσα στο πακέτο, στη μορφή που
// διάλεξε, χωρίς να το κατεβάσει και να το στείλει ο ιδιοκτήτης.
//
// ΕΝΑΣ ΚΑΝΟΝΑΣ, ΟΧΙ ΔΥΟ. Ταμειακό βιβλίο (lib/data/rent `bookDate`): η δόση
// μπαίνει με την ημερομηνία είσπραξης· η κράτηση με το ακαθάριστο
// (`declarableGrossOrTotal`) και η προμήθεια χωριστά ως δαπάνη· η προμήθεια
// που έγραψε ο ίδιος τον μήνα της υπερισχύει (`derivedPlatformFees`).
//
// ΚΑΜΙΑ ΣΤΗΛΗ ΔΕΝ ΕΠΙΝΟΕΙΤΑΙ. Ο αριθμός παραστατικού της δαπάνης μένει κενός
// (lib/accounting/exportFormats `movementsFromBook`): η εφαρμογή δεν τον κρατά.
// ═══════════════════════════════════════════════════════════════════════════
import { bookDate, type BookableRent } from '@/lib/data/rent';
import { MONTHS_SHORT } from '@/lib/core/months';
import { declarableGrossOrTotal, type StayAmountLike } from '@/lib/clients/stayAmounts';
import { derivedPlatformFees, monthsWithOwnPlatformFee, type DerivedExpense, type TaxStay } from '@/lib/tax/shortTermTax';
import { buildLedger, type LedgerInput, type LedgerEntry } from './ledger';
import { buildExport, movementsFromBook, type ExportFile } from './exportFormats';
import { ownerShareOf, ownerShareOfAmount } from '@/lib/expenses/sharing';
import { roundHalfUp } from '@/lib/core/money';

export type BookRent = BookableRent & { tenant_id?: string | null };
/** Όνομα και ΑΦΜ ανά ενοικιαστή, για τον αντισυμβαλλόμενο της δόσης. */
export type BookTenants = ReadonlyMap<string, { full_name?: string | null; afm?: string | null }>;
export type BookStay = StayAmountLike & { channel?: string | null };
export interface BookExpense {
  date: string | null;
  amount: number | null;
  category: string | null;
  description?: string | null;
  supplier_country?: string | null;
  supply?: string | null;
  supplier_afm?: string | null;
  store_vendor?: string | null;
  vat_amount?: number | null;
  paid_by?: string | null;
  share_percent?: number | null;
}

/**
 * Οι εγγραφές του βιβλίου, όλων των ετών. Η χρήση κόβεται μετά, με την ημερομηνία.
 *
 * ΣΤΟ ΜΕΡΙΔΙΟ ΤΟΥ ΥΠΟΧΡΕΟΥ (30/12/2026). Σε ακίνητο 50% το Ε2 και η Κατάσταση
 * αποτελεσμάτων έγραφαν 2.340,25€ και οι «Κινήσεις» του ίδιου φακέλου 4.680,50€. Το
 * μερίδιο της δαπάνης με τον κανόνα της Λογιστικής (lib/expenses/sharing.ts).
 */
export function bookEntries(o: {
  rent: readonly BookRent[]; stays: readonly BookStay[]; expenses: readonly BookExpense[]; platformFees: readonly DerivedExpense[];
  ownershipPct?: number | null; tenants?: BookTenants;
}): LedgerInput[] {
  const share = (full: number) => {
    const amount = roundHalfUp(ownerShareOfAmount(full, o.ownershipPct), 2);
    return amount === full ? { amount } : { amount, full };
  };
  const out: LedgerInput[] = [];
  for (const p of o.rent) {
    if (p.paid && (p.amount || 0) > 0) {
      const t = p.tenant_id ? o.tenants?.get(p.tenant_id) : undefined;
      out.push({ date: bookDate(p), type: 'income', category: 'Ενοίκιο', description: `Ενοίκιο ${MONTHS_SHORT[(p.period_month || 1) - 1]} ${p.period_year}`, ...share(p.amount as number), source: 'rent', ...(t ? { party: t.full_name ?? null, party_afm: t.afm ?? null } : {}) });
    }
  }
  for (const s of o.stays) {
    const g = declarableGrossOrTotal(s);
    if (g > 0 && s.check_in) out.push({ date: s.check_in, type: 'income', category: 'Βραχυχρόνια', description: `Κράτηση ${s.channel || ''}`.trim(), ...share(g), source: 'stay' });
  }
  for (const e of o.expenses) {
    const full = e.amount || 0;
    const mine = roundHalfUp(ownerShareOf({ amount: full, paid_by: e.paid_by ?? null, share_percent: e.share_percent }, o.ownershipPct), 2);
    if (mine > 0 && e.date) {
      out.push({
        date: e.date, type: 'expense', category: e.category || 'Δαπάνες', description: e.description || 'Δαπάνη', amount: mine, ...(mine === full ? {} : { full }), source: 'expense',
        supplier_country: e.supplier_country, supply: e.supply, supplier_afm: e.supplier_afm, vendor: e.store_vendor, vat: e.vat_amount == null || mine === full ? e.vat_amount : roundHalfUp(e.vat_amount * mine / full, 2),
      });
    }
  }
  // Η προμήθεια της κάθε κράτησης, δίπλα στο έσοδο της ίδιας κράτησης.
  for (const f of o.platformFees) out.push({ date: f.date, type: 'expense', category: f.category, description: f.description, ...share(f.amount), source: 'expense' });
  return out;
}

export interface PropertyBookInput { rent: readonly BookRent[]; stays: readonly BookStay[]; expenses: readonly BookExpense[]; ownershipPct?: number | null; tenants?: BookTenants }

/**
 * Το βιβλίο ΕΝΟΣ ακινήτου για τη χρήση, όπως στη Λογιστική. Οι προμήθειες
 * βγαίνουν ανά ακίνητο: η δική του προμήθεια σε ένα ακίνητο δεν σβήνει την
 * προμήθεια άλλου ακινήτου τον ίδιο μήνα.
 */
export function propertyBook(p: PropertyBookInput, year: number): LedgerEntry[] {
  const y = String(year);
  const expensesYear = p.expenses.filter(e => (e.date || '').slice(0, 4) === y && (e.amount || 0) > 0);
  const fees = derivedPlatformFees(p.stays as TaxStay[], year, monthsWithOwnPlatformFee(expensesYear.map(e => ({ date: e.date, category: e.category }))));
  return buildLedger(bookEntries({ ...p, platformFees: fees }).filter(e => e.date.slice(0, 4) === y));
}

/**
 * Το αρχείο της χρονιάς για τον λογιστή, για όσα ακίνητα δοθούν (ένα ΑΦΜ), στη
 * μορφή που διάλεξε ο λογιστής (`formatId`, ή ουδέτερο CSV). `null` όταν η
 * χρονιά δεν έχει καμία κίνηση: άδειο αρχείο δεν στέλνεται.
 */
export function accountantYearFile(o: {
  year: number; owner: string; formatId: string | null; properties: readonly PropertyBookInput[];
}): ExportFile | null {
  const book = buildLedger(o.properties.flatMap(p => propertyBook(p, o.year)));
  if (!book.length) return null;
  return buildExport(o.formatId, { year: o.year, owner: o.owner, movements: movementsFromBook(book, { owner: o.owner }) });
}
