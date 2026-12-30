# G2 και Capterra: η καταχώρηση του PROPERWISE

Υλικό για τον ιδιοκτήτη. **Δεν έχει υποβληθεί τίποτα.** Και οι δύο κατάλογοι
θέλουν λογαριασμό προμηθευτή με email στον τομέα της εταιρείας
(`support@properwise.gr` ή άλλο `…@properwise.gr`) και ζητούν συνήθως
δημοσιευμένη εταιρική ταυτότητα: **καλύτερα μετά τη δημοσίευση της επωνυμίας,
της διεύθυνσης και του ΑΦΜ στο `lib/legal/identity.ts`** (βλ.
`docs/EKKREMOTHTES-IDIOKTITI.md`).

Τα όρια χαρακτήρων αλλάζουν· επιβεβαίωσέ τα στη φόρμα. Δίπλα σε κάθε κείμενο
γράφεται το μήκος του, μετρημένο.

## Κοινά στοιχεία

| Πεδίο | Τιμή | Πηγή |
|---|---|---|
| Product name | PROPERWISE | `IDENTITY.tradeName` |
| Vendor / company | PROPERWISE (η επωνυμία μόλις δημοσιευθεί) | `IDENTITY.legalName` είναι `null` |
| Website | https://properwise.gr | `SITE` |
| Pricing page | https://properwise.gr/paketa (αγγλικά: https://properwise.gr/en/pricing) | `PLANS` στο `lib/billing/plans.ts` |
| Support email | support@properwise.gr | `IDENTITY.supportEmail` |
| Languages | Greek, English | `PAGE_PAIRS` |
| Countries served | Greece | `areaServed: 'GR'` |
| Deployment | Cloud, web (browser); εγκαθίσταται και ως εφαρμογή ιστού (PWA) | `app/manifest.ts` |
| Logo | `public/brand/properwise-eikonidio-lefko-fonto.png` (512 × 512) | |

**Τιμές:** γράψε στη φόρμα ό,τι δείχνει το `/paketa` τη μέρα της υποβολής, όχι
αριθμό από αυτό το αρχείο. Οι τιμές ζουν στο `lib/billing/plans.ts` και αλλάζουν.
Για το πακέτο χωρίς συνδρομή διάλεξε την επιλογή που λέει ότι υπάρχει πακέτο
χωρίς χρέωση, χωρίς να το ονομάσεις «δωρεάν» στο κείμενο (`lib/legal/billingWords.ts`).

## Κατηγορίες

- G2: Property Management Software (κύρια). Δευτερεύουσες μόνο αν ταιριάζουν
  αυτούσιες: Rental Property Management Software, Tax Compliance Software.
- Capterra: Property Management Software (κύρια). Δευτερεύουσα: Rental Property
  Management Software.

## Σύντομη περιγραφή (G2 «tagline», Capterra «short description»· κράτα κάτω από 150)

> Property management for Greece: rent, expenses, tenants, form E2 and ENFIA, with the legal source of every number.

Μήκος: 114.

## Πλήρης περιγραφή (κράτα κάτω από 1.000)

> PROPERWISE is a web app for managing property in Greece, built for owners, property managers and accountants. It keeps rent, expenses, tenants, deadlines, rental income tax, form E2 and ENFIA for every property. Every rate, threshold and deadline comes from one place in the code, with its official source and the date it was checked. Owners photograph leases and bills and the app files them per property. Noa, the app's AI, answers questions about the user's properties, amounts and deadlines. Accountants receive one link with rent, expenses and E2 per tax number and export it to Excel or Epsilon Net Fast Import. Tenants see what is due and report repairs from the owner's link. Public calculators for ENFIA, rental income tax, yield, mortgage and purchase costs are open without sign-up.

Μήκος: 793.

## Λειτουργίες (μόνο όσες υπάρχουν στον κώδικα σήμερα)

| Λειτουργία στη φόρμα | Ναι/Όχι | Πού στον κώδικα |
|---|---|---|
| Rent / payment tracking | Ναι | ενοίκια ανά ακίνητο, «Πλήρωσα» στο email υπενθύμισης (`lib/reminders/payLink.ts`) |
| Tenant portal | Ναι | `lib/portal/view.ts`: οφειλή, τρόπος πληρωμής, αίτημα βλάβης |
| Maintenance requests | Ναι | αίτημα βλάβης από την πύλη ενοικιαστή |
| Expense tracking | Ναι | δαπάνες ανά ακίνητο |
| Document management | Ναι | σάρωση μισθωτηρίων και λογαριασμών, φάκελος ακινήτου |
| Accounting / tax reports | Ναι | Ε2 ανά ΑΦΜ, εξαγωγή σε Excel, Epsilon Net Fast Import, CSV |
| Short-term rental sync | Ναι | κρατήσεις Airbnb και Booking από iCal (`supabase/functions/ical-sync`) |
| Online rent collection (επεξεργασία πληρωμών) | **Όχι** | η πύλη δείχνει IBAN ή σύνδεσμο πληρωμής του ιδιοκτήτη, δεν εισπράττει |
| Bank feeds | **Όχι ακόμη** | `BACKLOG.md`, P1 |
| Tenant screening | **Όχι** | |
| Mobile app (iOS/Android store) | **Όχι** | εφαρμογή ιστού με εγκατάσταση (PWA) |

## Κριτικές

**Καμία κριτική από τον ιδιοκτήτη, φίλους ή συνεργάτες και καμία ανταμοιβή για
κριτική.** Και οι δύο κατάλογοι τις αφαιρούν και ο G2 μπορεί να επισημάνει το
προφίλ. Μόνο πρόσκληση σε πραγματικούς χρήστες, με τον σύνδεσμο που δίνει ο
κατάλογος, χωρίς αντάλλαγμα.

## Μετά την έγκριση

Πρόσθεσε τη διεύθυνση του προφίλ στο `SOCIAL_PROFILES` του `lib/core/site.ts`
μόνο αν το προφίλ είναι ενεργό και ελεγμένο. Ποτέ `aggregateRating` στο σχήμα από
κριτικές τρίτου ιστότοπου (skill `seo-onoma`).
