'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΔΕΔΟΜΕΝΑ ΤΗΣ ΑΝΑΖΗΤΗΣΗΣ (⌘K) ΚΑΙ ΟΙ ΚΟΥΚΚΙΔΕΣ ΤΟΥ ΕΠΙΛΟΓΕΑ
// ─────────────────────────────────────────────────────────────────────────
// Η αναζήτηση έβρισκε μόνο καρτέλες και ακίνητα: ο ιδιοκτήτης που ήξερε
// «κάτι πλήρωσα στη ΔΕΗ» ή «ο κ. Παπαδόπουλος» έπρεπε να μαντέψει σε ποιο
// ακίνητο και σε ποια καρτέλα ζει. Τώρα ψάχνει μισθωτές, δαπάνες 90 ημερών,
// έγγραφα, προθεσμίες και επαφές ΟΛΩΝ των ακινήτων.
//
// ΦΟΡΤΩΝΕΙ ΜΟΝΟ ΣΤΟ ΠΡΩΤΟ ΑΝΟΙΓΜΑ. Πέντε αναγνώσεις σε κάθε φόρτωση του
// πίνακα για ένα παράθυρο που πολλοί δεν ανοίγουν ποτέ θα ήταν κόστος χωρίς
// αντίκρισμα. Ολες περνούν από τα στρώματα του lib/data.
//
// ΟΙ ΚΟΥΚΚΙΔΕΣ ΔΕΝ ΕΦΕΥΡΙΣΚΟΥΝ ΜΕΓΕΘΟΣ. «Εκπρόθεσμο» είναι ό,τι λέει ήδη το
// Ημερολόγιο: γεγονός με ημερομηνία πριν από σήμερα που δεν έκλεισε
// (κατάσταση `pending` ή `in_progress`, lib/data/calendar.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { createClient } from '@/lib/supabase/client'
import * as tenants from '@/lib/data/tenants'
import * as expenses from '@/lib/data/expenses'
import * as documents from '@/lib/data/documents'
import * as calendar from '@/lib/data/calendar'
import * as contacts from '@/lib/data/contacts'
import { athensDatePlus } from '@/lib/core/time'

type Db = ReturnType<typeof createClient>

export interface CmdTenant { id: string; full_name: string | null; property_id: string | null }
export interface CmdExpense { id: string; amount: number | null; date: string | null; description: string | null; store_vendor: string | null; property_id: string | null }
export interface CmdDocument { id: string; title: string | null; file_name: string | null; kind: string | null; property_id: string | null }
export interface CmdDeadline { id: string; title: string; event_date: string; status: string | null; property_id: string }
export interface CmdContact { id: string; full_name: string; role: string | null; property_id: string | null }

export interface CommandEntities {
  tenants: CmdTenant[]
  expenses: CmdExpense[]
  documents: CmdDocument[]
  deadlines: CmdDeadline[]
  contacts: CmdContact[]
}

/** Οι ανοιχτές καταστάσεις του Ημερολογίου: ό,τι δεν πληρώθηκε και δεν ακυρώθηκε. */
const isOpen = (s: string | null) => s == null || s === 'pending' || s === 'in_progress'

/** Οι πέντε λίστες της αναζήτησης, μαζί. Μια αποτυχία αδειάζει μόνο τη δική της. */
export async function loadCommandEntities(userId: string): Promise<CommandEntities> {
  const db: Db = createClient()
  const [t, x, d, c, k] = await Promise.all([
    tenants.ofUser<CmdTenant>(db, userId, 'id,full_name,property_id').catch(() => []),
    expenses.ledgerOfUser<CmdExpense>(db, userId, athensDatePlus(-90), 'id,amount,date,description,store_vendor,property_id').catch(() => []),
    documents.ofUser<CmdDocument>(db, userId, 'id,title,file_name,kind,property_id').catch(() => []),
    calendar.ofUserInRangeWithError<CmdDeadline>(db, userId, athensDatePlus(-90), athensDatePlus(365), 'id,title,event_date,status,property_id')
      .then(r => r.rows).catch(() => []),
    contacts.ofUser<CmdContact>(db, userId, 'id,full_name,role,property_id', { limit: 500 }).catch(() => []),
  ])
  return {
    tenants: t.filter(r => (r.full_name || '').trim()),
    expenses: x.sort((a, b) => String(b.date).localeCompare(String(a.date))),
    documents: d,
    // Οι κλειστές προθεσμίες δεν ψάχνονται· οι περασμένες ανοιχτές μένουν, γιατί
    // αυτές ακριβώς ψάχνει όποιος θυμήθηκε κάτι που ξέχασε.
    deadlines: c.filter(r => isOpen(r.status)),
    contacts: k.filter(r => (r.full_name || '').trim()),
  }
}

/** Τα ακίνητα με εκπρόθεσμη προθεσμία στο Ημερολόγιο (τελευταίο έτος). */
export async function loadOverdueProperties(userId: string): Promise<Set<string>> {
  const db: Db = createClient()
  const { rows, error } = await calendar.ofUserInRangeWithError<{ property_id: string; status: string | null }>(
    db, userId, athensDatePlus(-365), athensDatePlus(-1), 'property_id,status')
  if (error) return new Set()
  return new Set(rows.filter(r => isOpen(r.status) && r.property_id).map(r => r.property_id))
}
