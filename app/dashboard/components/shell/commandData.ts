'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΔΕΔΟΜΕΝΑ ΤΗΣ ΑΝΑΖΗΤΗΣΗΣ (⌘K) ΚΑΙ ΟΙ ΚΟΥΚΚΙΔΕΣ ΤΟΥ ΕΠΙΛΟΓΕΑ
// ─────────────────────────────────────────────────────────────────────────
// Η αναζήτηση έβρισκε μόνο καρτέλες και ακίνητα: ο ιδιοκτήτης που ήξερε
// «κάτι πλήρωσα στη ΔΕΗ» ή «ο κ. Παπαδόπουλος» έπρεπε να μαντέψει σε ποιο
// ακίνητο και σε ποια καρτέλα ζει. Τώρα ψάχνει μισθωτές, δαπάνες 90 ημερών,
// έγγραφα, προθεσμίες και επαφές ΟΛΩΝ των ακινήτων.
//
// ΦΟΡΤΩΝΕΙ ΣΤΟ ΠΡΩΤΟ ΑΝΟΙΓΜΑ ΚΑΙ ΜΕ ΟΡΙΟ. Κάθε λίστα έχει ταβάνι: η αναζήτηση
// δεν είναι αρχείο, ό,τι δεν χωρά ζει στην καρτέλα του. Μια λίστα που απέτυχε
// δεν γίνεται «καμία»: το `complete: false` λέει στην παλέτα να ξαναρωτήσει.
//
// ΟΙ ΚΟΥΚΚΙΔΕΣ ΔΕΝ ΕΦΕΥΡΙΣΚΟΥΝ ΜΕΓΕΘΟΣ: ανάβουν μόνο για ό,τι το Ημερολόγιο
// γράφει «Ληξιπρόθεσμο» (shell/overdue.ts, lib/calendar/pastState.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { createClient } from '@/lib/supabase/client'
import * as tenants from '@/lib/data/tenants'
import * as expenses from '@/lib/data/expenses'
import * as documents from '@/lib/data/documents'
import * as calendar from '@/lib/data/calendar'
import * as contacts from '@/lib/data/contacts'
import { athensDatePlus, athensToday } from '@/lib/core/time'
import { overdueIdsOf, type PastRow } from './overdue'

type Db = ReturnType<typeof createClient>

export interface CmdTenant { id: string; full_name: string | null; property_id: string | null }
export interface CmdExpense { id: string; amount: number | null; date: string | null; description: string | null; store_vendor: string | null; property_id: string | null }
export interface CmdDocument { id: string; title: string | null; file_name: string | null; kind: string | null; property_id: string | null }
export interface CmdDeadline { id: string; title: string; event_date: string; status: string | null; source: string | null; property_id: string }
export interface CmdContact { id: string; full_name: string; role: string | null; property_id: string | null }

export interface CommandEntities {
  tenants: CmdTenant[]
  expenses: CmdExpense[]
  documents: CmdDocument[]
  deadlines: CmdDeadline[]
  contacts: CmdContact[]
  /** Ψευδές όταν κάποια λίστα δεν διαβάστηκε: η παλέτα ξαναρωτά στο επόμενο άνοιγμα. */
  complete: boolean
}

const LIMIT = { tenants: 300, expenses: 500, documents: 300, past: 200, upcoming: 300, contacts: 500 }
const DEADLINE_COLS = 'id,title,event_date,status,source,property_id'

/** Οι πέντε λίστες της αναζήτησης, μαζί. Μια αποτυχία αδειάζει μόνο τη δική της. */
export async function loadCommandEntities(userId: string): Promise<CommandEntities> {
  const db: Db = createClient()
  const today = athensToday()
  let complete = true
  const safe = async <T,>(p: Promise<{ rows: T[]; error: unknown }>): Promise<T[]> => {
    try { const r = await p; if (r.error) complete = false; return r.rows } catch { complete = false; return [] }
  }
  const plain = async <T,>(p: Promise<T[]>): Promise<T[]> => { try { return await p } catch { complete = false; return [] } }
  const [t, x, d, past, next, c] = await Promise.all([
    safe(tenants.ofUserWithError<CmdTenant>(db, userId, 'id,full_name,property_id', LIMIT.tenants)),
    safe(expenses.recentOfUserWithError<CmdExpense>(db, userId, athensDatePlus(-90), 'id,amount,date,description,store_vendor,property_id', LIMIT.expenses)),
    plain(documents.ofUser<CmdDocument>(db, userId, 'id,title,file_name,kind,property_id', LIMIT.documents)),
    // Οι ανοιχτές που πέρασαν, πιο πρόσφατη πρώτη· και οι επόμενες, πιο κοντινή πρώτη.
    safe(calendar.ofUserNearWithError<CmdDeadline>(db, userId, athensDatePlus(-365), athensDatePlus(-1), DEADLINE_COLS, { ascending: false, limit: LIMIT.past, status: 'pending' })),
    safe(calendar.ofUserNearWithError<CmdDeadline>(db, userId, today, athensDatePlus(365), DEADLINE_COLS, { ascending: true, limit: LIMIT.upcoming, status: 'pendingOrNone' })),
    plain(contacts.ofUser<CmdContact>(db, userId, 'id,full_name,role,property_id', { limit: LIMIT.contacts })),
  ])
  const overdue = (r: CmdDeadline) => overdueIdsOf([r], today).size > 0
  return {
    tenants: t.filter(r => (r.full_name || '').trim()),
    expenses: x,
    documents: d,
    // Από τα περασμένα μόνο τα ληξιπρόθεσμα· τα επόμενα όσα δεν έκλεισαν.
    deadlines: [...past.filter(overdue), ...next.filter(r => r.status == null || r.status === 'pending')],
    contacts: c.filter(r => (r.full_name || '').trim()),
    complete,
  }
}

/** Τα ακίνητα με ληξιπρόθεσμο στο Ημερολόγιο (τελευταίο έτος). */
export async function loadOverdueProperties(userId: string): Promise<Set<string>> {
  const db: Db = createClient()
  const { rows, error } = await calendar.ofUserNearWithError<PastRow>(
    db, userId, athensDatePlus(-365), athensDatePlus(-1), 'property_id,status,source,event_date', { ascending: false, limit: 1000, status: 'pending' })
  if (error) return new Set()
  return overdueIdsOf(rows, athensToday())
}
