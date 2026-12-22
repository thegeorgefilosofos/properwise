// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΔΙΟΡΘΩΣΕΙΣ: ΑΝ ΒΡΕΘΕΙ ΛΑΘΟΣ ΔΙΚΟ ΜΑΣ, ΤΟ ΔΙΟΡΘΩΝΟΥΜΕ ΚΑΙ ΣΕ ΕΙΔΟΠΟΙΟΥΜΕ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΚΕΝΟ (22/12/2026). Ο ιδιοκτήτης διάλεξε μια πρόταση ευθύνης για κάθε ποσό:
// «Αν βρεθεί λάθος δικό μας, το διορθώνουμε και σε ειδοποιούμε». Ως τότε
// κανένας μηχανισμός δεν ειδοποιούσε κανέναν: η διόρθωση ενός κανόνα έμπαινε
// στον κώδικα και ο χρήστης έβλεπε άλλο ποσό χωρίς να μάθει γιατί. Η ενημέρωση
// των Όρων (policyNotice.ts) αφορά μόνο εκδόσεις Όρων και Πολιτικής απορρήτου.
//
// ΠΩΣ ΓΙΝΕΤΑΙ ΑΛΗΘΙΝΗ. Κάθε διόρθωση γράφεται μία φορά, ως γραμμή του
// `public.corrections` από μετάβαση (μόνο ο ρόλος υπηρεσίας γράφει). Από εκεί:
//   · ΣΤΗΝ ΕΦΑΡΜΟΓΗ: η `public.my_corrections()` δίνει στον συνδεδεμένο όσες
//     δεν έχει κλείσει και τον αφορούν· το «Εντάξει» γράφει `correction_reads`
//     (CorrectionNotice.tsx, στη θέση της ενημέρωσης των Όρων).
//   · ΜΕ EMAIL: η `public.correction_notice_enqueue()` βάζει στην ουρά ένα
//     υπηρεσιακό μήνυμα (`correction_notice`) ανά διόρθωση και χρήστη, με
//     κλειδί `correction_notice:<διόρθωση>:<χρήστης>`: δεύτερο δεν φεύγει ποτέ.
//
// ΠΟΙΟΝ ΑΦΟΡΑ. Η βάση το κρίνει (private.correction_concerns), μία φορά, για
// την οθόνη και για το email μαζί. Το `needs` του `AREAS` λέει το ίδιο σε
// λέξεις· η δοκιμή corrections.test.ts κοκκινίζει αν οι δύο αποκλίνουν.
//
// ΓΙΑ ΤΟΝ ΕΠΙΣΚΕΠΤΗ ΧΩΡΙΣ ΛΟΓΑΡΙΑΣΜΟ Η ΠΡΟΤΑΣΗ ΔΕΝ ΙΣΧΥΕΙ ΟΛΟΚΛΗΡΗ: δεν
// έχουμε πού να τον ειδοποιήσουμε. Γι' αυτό η κάρτα της αρχικής (app/homeCopy.ts)
// κρατά τη σύντομη εκδοχή, χωρίς το «σε ειδοποιούμε».
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Η πρόταση ευθύνης, αυτούσια όπως την επέλεξε ο ιδιοκτήτης (22/12/2026).
 * Ισχύει για λογαριασμό: εκεί υπάρχει η ειδοποίηση που υπόσχεται.
 */
export const LIABILITY_LINE = {
  el: 'Κάθε ποσό είναι εκτίμηση με την πηγή του. Αν βρεθεί λάθος δικό μας, το διορθώνουμε και σε ειδοποιούμε. Ισχύει πάντα το εκκαθαριστικό της ΑΑΔΕ.',
  en: 'Every amount is an estimate with its source. If we find an error on our side, we correct it and let you know. The AADE tax notice always prevails.',
} as const

/**
 * Οι περιοχές κανόνων, όπως ομαδοποιούνται στον κώδικα και στο μητρώο ισχύος
 * (lib/legal/validity.ts): ΕΝΦΙΑ (lib/billing/enfia.ts), φόρος ενοικίων και
 * εισοδήματος (lib/billing/greekTax.ts), βραχυχρόνια (lib/tax/shortTermTax.ts),
 * προθεσμίες (lib/tax/greekTaxCalendar.ts), δάνεια (lib/loans), ΦΠΑ και
 * μεταβίβαση (lib/accounting/transfer.ts). Ίδια λίστα με τον περιορισμό
 * `corrections_area_check` της βάσης.
 *
 * `needs`: τι πρέπει να έχει ο χρήστης για να τον αφορά η περιοχή.
 *   everyone    ο φόρος εισοδήματος, οι προθεσμίες, ο ΦΠΑ και η μεταβίβαση: τα
 *               υπολογίζει όποιος έχει λογαριασμό, χωρίς στοιχείο που να το δείχνει
 *   property    έχει ακίνητο
 *   rental      έχει ενοικιαστή ή ακίνητο που νοικιάζεται (μακροχρόνια ή βραχυχρόνια)
 *   short_term  έχει ακίνητο σε βραχυχρόνια μίσθωση
 *   loan        έχει δάνειο
 */
export const AREAS = {
  enfia:        { needs: 'property',   el: 'ΕΝΦΙΑ',               en: 'ENFIA' },
  rent_tax:     { needs: 'rental',     el: 'Φόρος ενοικίων',      en: 'Rental income tax' },
  income_tax:   { needs: 'everyone',   el: 'Φόρος εισοδήματος',   en: 'Income tax' },
  short_term:   { needs: 'short_term', el: 'Βραχυχρόνια μίσθωση', en: 'Short-term rental' },
  deadlines:    { needs: 'everyone',   el: 'Προθεσμίες',          en: 'Deadlines' },
  loans:        { needs: 'loan',       el: 'Δάνεια',              en: 'Loans' },
  vat:          { needs: 'everyone',   el: 'ΦΠΑ',                 en: 'VAT' },
  transfer_tax: { needs: 'everyone',   el: 'Φόρος μεταβίβασης',   en: 'Transfer tax' },
} as const satisfies Record<string, { needs: 'everyone' | 'property' | 'rental' | 'short_term' | 'loan'; el: string; en: string }>
export type CorrectionArea = keyof typeof AREAS

/** Μία γραμμή της `public.my_corrections()`, με την αγγλική πηγή από τον πίνακα. */
export interface CorrectionRow {
  id: string
  published_at: string
  area: CorrectionArea
  summary_el: string
  summary_en: string
  source: string
  /** Η πηγή στα αγγλικά, προαιρετική· χωρίς αυτήν δείχνεται η `source`. */
  source_en: string | null
  source_url: string | null
}

/** Οι λέξεις της γραμμής στα ελληνικά· τα αγγλικά στο lib/i18n/en/app/overview.ts. */
export const CORRECTION_NOTICE_EL = {
  /** «Διόρθωση · ΕΝΦΙΑ», με αδιάσπαστα κενά: η τελεία δεν μένει ποτέ στην άκρη. */
  label: (area: string) => `Διόρθωση\u00A0·\u00A0${area}`,
  source: 'Πηγή',
  ok: 'Εντάξει',
} as const

export const isArea = (v: unknown): v is CorrectionArea => typeof v === 'string' && Object.prototype.hasOwnProperty.call(AREAS, v)

/**
 * Η επόμενη διόρθωση που δείχνει η οθόνη: μία τη φορά, η νεότερη, όχι όσες
 * έκλεισε ο χρήστης σε αυτή τη φόρτωση (το «Εντάξει» γράφει και στη βάση, αλλά
 * η γραμμή δεν περιμένει την απάντηση). Γραμμή χωρίς γνωστή περιοχή ή χωρίς
 * περίληψη δεν δείχνεται· σύνδεσμος πηγής μόνο με https.
 */
export function nextCorrection(rows: readonly CorrectionRow[], dismissed: ReadonlySet<string>): CorrectionRow | null {
  const ok = rows.filter(r => r && !dismissed.has(r.id) && isArea(r.area) && r.summary_el?.trim() && r.summary_en?.trim())
  if (!ok.length) return null
  const top = ok.reduce((a, b) => (Date.parse(b.published_at) > Date.parse(a.published_at) ? b : a))
  const url = typeof top.source_url === 'string' && /^https:\/\/\S+$/.test(top.source_url) ? top.source_url : null
  return { ...top, source_url: url }
}

/**
 * Η αγγλική πηγή κάθε γραμμής, από τον πίνακα `corrections` (20261222140000):
 * η `my_corrections()` κρατά το σχήμα της πρώτης μετάβασης. Χωρίς απάντηση,
 * καμία αγγλική πηγή· η οθόνη δείχνει τότε τη `source`.
 */
export function withSourceEn(rows: readonly CorrectionRow[], en: unknown): CorrectionRow[] {
  const byId = new Map<string, string>()
  if (Array.isArray(en)) for (const r of en as { id?: unknown; source_en?: unknown }[]) {
    if (typeof r?.id === 'string' && typeof r.source_en === 'string') byId.set(r.id, r.source_en)
  }
  return rows.map(r => ({ ...r, source_en: byId.get(r.id) ?? null }))
}

/** Η πηγή στη γλώσσα της οθόνης: η αγγλική όταν υπάρχει, αλλιώς η ελληνική. */
export function sourceOf(row: Pick<CorrectionRow, 'source' | 'source_en'>, lang: 'el' | 'en'): string {
  const en = lang === 'en' && typeof row.source_en === 'string' ? row.source_en.trim() : ''
  return en || row.source
}

/**
 * Το κείμενο της λεζάντας χωρίς κακές αλλαγές γραμμής: το «σε ειδοποιούμε» δεν
 * χωρίζεται (το «σε» μόνο του στο τέλος γραμμής διαβάζεται ως λάθος) και η
 * τελευταία λέξη πηγαίνει μαζί με την προηγούμενη, ώστε να μη μείνει μόνη.
 * Τα κενά γίνονται αδιάσπαστα (U+00A0)· οι λέξεις μένουν αυτούσιες.
 */
export function captionText(text: string): string {
  const glued = text.replace(/ σε ειδοποιούμε/g, ' σε\u00A0ειδοποιούμε')
  const last = glued.lastIndexOf(' ')
  return last < 0 ? glued : `${glued.slice(0, last)}\u00A0${glued.slice(last + 1)}`
}
