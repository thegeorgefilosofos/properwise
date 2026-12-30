// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΠΡΟΘΕΣΜΙΕΣ ΚΑΘΕ ΙΔΙΟΚΤΗΤΗ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ ΤΟΥ ΚΙΝΗΤΟΥ, ΧΩΡΙΣ ΕΓΓΡΑΦΗ (30/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΕΛΕΙΠΕ. Οι σελίδες των προθεσμιών και του ΕΝΦΙΑ έλεγαν πότε λήγει κάθε δόση
// και ο αναγνώστης έπρεπε να τη θυμάται ή να κάνει λογαριασμό. Η συνδρομή iCal
// υπήρχε μόνο για συνδεδεμένους (app/imerologio/[token]/route.ts).
//
// ΤΙ ΕΧΕΙ ΜΕΣΑ. Ακριβώς το φορολογικό ημερολόγιο (lib/tax/greekTaxCalendar.ts,
// προφίλ `owner`): καμία ημερομηνία γραμμένη εδώ, κανένα ποσό, κανένα στοιχείο
// χρήστη. Η σημείωση κάθε προθεσμίας λέει αν την ορίζει ο νόμος ή αν είναι
// περυσινή. Συνδρομή και όχι αρχείο, ώστε μια αλλαγή ημερομηνίας να φτάνει μόνη της.
// ═══════════════════════════════════════════════════════════════════════════
import { taxObligationsHorizon, taxObligationNotes } from '@/lib/tax/greekTaxCalendar'
import { siteUrl } from '@/lib/core/site'
import { PROTHESMIES_PATH } from '@/lib/seo/prothesmies'
import { buildCalendarFeed, type FeedItem } from './feed'

/** Η λέξη της διεύθυνσης, στη θέση του κουπονιού: δεν είναι δεκαεξαδική, άρα ποτέ κουπόνι. */
export const PUBLIC_FEED = 'prothesmies'
export const PUBLIC_FEED_PATH = `/imerologio/${PUBLIC_FEED}.ics`

export function publicFeedItems(today: string): FeedItem[] {
  return taxObligationsHorizon(today, 'owner')
    .filter(o => o.date >= today)
    .map(o => ({ uid: `${o.id}@properwise.gr`, date: o.date, title: o.title, note: taxObligationNotes(o) }))
}

export const publicFeed = (today: string, now: Date): string =>
  buildCalendarFeed(publicFeedItems(today), { name: 'Προθεσμίες ακινήτων · PROPERWISE', now, link: siteUrl(PROTHESMIES_PATH) })

/** `webcal:` γράφει συνδρομή στο Ημερολόγιο της Apple· η Google παίρνει την ίδια διεύθυνση στο `cid`. */
export const publicFeedLinks = () => {
  const webcal = siteUrl(PUBLIC_FEED_PATH).replace(/^https?:/, 'webcal:')
  return { apple: webcal, google: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}` }
}
