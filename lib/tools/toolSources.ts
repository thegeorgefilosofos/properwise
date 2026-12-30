// ═══════════════════════════════════════════════════════════════════════════
// Η ΛΕΞΗ ΚΑΘΕ ΔΗΜΟΣΙΟΥ ΥΠΟΛΟΓΙΣΤΗ, ΓΙΑ ΤΗ ΜΕΤΡΗΣΗ (26/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Μικρό αρχείο χωρίς εξαρτήσεις: το διαβάζουν η μέτρηση (lib/analytics/
// events.ts), η συνέχεια της εισόδου (lib/auth/continuation.ts) και ο
// μηχανισμός που γράφει την πηγή στον σύνδεσμο (lib/tools/toolCarry.ts).
// ═══════════════════════════════════════════════════════════════════════════

/** Το κλειδί της πηγής μέσα στη διαδρομή του πίνακα. */
export const TOOL_SRC_KEY = 'src'

/** Η λέξη κάθε δημόσιου υπολογιστή. Πεζά λατινικά: γράφονται σε διεύθυνση και σε γεγονός. */
export const TOOL_SOURCES = {
  '/ypologismos-enfia': 'enfia',
  '/ypologismos-ekptosis-anakainisis': 'anakainisi',
  '/ypologismos-forou-enoikion': 'foros_enoikion',
  '/kathari-apodosi': 'apodosi',
  '/vraxyxronia-i-makroxronia': 'vraxyxronia',
  '/anaprosarmogi-enoikiou': 'anaprosarmogi',
  '/symplirosi-e2': 'e2',
  '/exoda-agoras-akinitou': 'agora',
  '/ypologismos-stegastikou-daneiou': 'daneio',
  '/sygkrisi-timologion-revmatos': 'revma',
} as const

export type ToolPath = keyof typeof TOOL_SOURCES
export type ToolSource = typeof TOOL_SOURCES[ToolPath]

const WORDS: readonly string[] = Object.values(TOOL_SOURCES)

/** Η λέξη της πηγής αν είναι του καταλόγου, αλλιώς `null`. */
export function toolSource(raw: unknown): ToolSource | null {
  return typeof raw === 'string' && WORDS.includes(raw) ? (raw as ToolSource) : null
}
