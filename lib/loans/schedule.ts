// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΔΟΣΕΙΣ ΤΟΥ ΔΑΝΕΙΟΥ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ: ΚΛΕΙΔΙ ΚΑΙ ΗΜΕΡΟΜΗΝΙΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Οι δόσεις γράφονταν από την έναρξη του δανείου: ένα δάνειο του 2019 γέμιζε το
// ημερολόγιο με 60 «εκπρόθεσμες» δόσεις που είχαν πληρωθεί χρόνια πριν.
// Γράφεται μόνο ό,τι έρχεται, όπως κάνει και το παράγωγο ημερολόγιο
// (`derivedDeadlines`, lib/home/agenda.ts).
// ═══════════════════════════════════════════════════════════════════════════
import { instalmentDates } from '@/lib/core/monthStep'

/** Παλιές γραμμές έχουν αυτή τη φράση στη στήλη της τράπεζας αντί για κενό. */
const UNSET_BANK = 'Μη καθορισμένη'

/** Το κλειδί πηγής των δόσεων. Ίδιο με του `lib/home/agenda.ts`. */
export function loanScheduleSource(bank: string | null | undefined): string {
  const b = (bank ?? '').trim()
  return 'loan_schedule:' + ((b === UNSET_BANK ? '' : b) || 'γενικό').toLowerCase().replace(/\s+/g, '_').slice(0, 40)
}

/** Οι επόμενες δόσεις από σήμερα και μετά, το πολύ `max`. Κενό αν το δάνειο έληξε. */
export function upcomingInstalments(startIso: string, years: number, today: string, max = 60): string[] {
  return instalmentDates(startIso, Math.round(years * 12)).filter(d => d >= today).slice(0, max)
}
