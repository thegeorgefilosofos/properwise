# Crunchbase: το προφίλ του PROPERWISE, πεδίο προς πεδίο

Υλικό για τον ιδιοκτήτη. **Δεν έχει υποβληθεί τίποτα.** Το Crunchbase δέχεται
προφίλ από χρήστη με επαληθευμένο email στον τομέα της εταιρείας
(`…@properwise.gr`). Κάθε πεδίο εδώ βγαίνει από τον κώδικα ή από τη σελίδα
https://properwise.gr/typos· ό,τι δεν έχει δημοσιευθεί μένει κενό.

Τα όρια χαρακτήρων αλλάζουν· **επιβεβαίωσε το όριο στη φόρμα**. Δίπλα σε κάθε
κείμενο γράφεται το μήκος του, μετρημένο.

## Ταυτότητα

| Πεδίο | Τιμή | Πηγή |
|---|---|---|
| Organization Name | PROPERWISE | `IDENTITY.tradeName` |
| Also Known As | Properwise, Proper Wise | `BRAND_ALT_NAMES` |
| Website | https://properwise.gr | `SITE` |
| LinkedIn | https://www.linkedin.com/company/properwisegr | `LINKEDIN_URL` |
| Facebook | https://www.facebook.com/properwise.gr | `FACEBOOK_URL` |
| Contact Email | support@properwise.gr | `IDENTITY.supportEmail` |
| Operating Status | Active | |
| Company Type | For Profit | |
| Headquarters Location | Greece (χωρίς πόλη ώσπου να δημοσιευθεί διεύθυνση) | `IDENTITY.address` είναι `null` |
| Founded Date | **κενό** | καμία ημερομηνία στο αποθετήριο |
| Founders | **κενό** | `IDENTITY.legalName` είναι `null` |
| Number of Employees | ο ιδιοκτήτης το συμπληρώνει | |
| Funding | **κενό** | καμία χρηματοδότηση δεν έχει ανακοινωθεί |

## Short Description (Crunchbase: συνήθως έως 140)

> Greek web app for property owners and accountants: rent, expenses, deadlines, rental tax, form E2 and ENFIA, with sources.

Μήκος: 122.

## Full Description (Crunchbase: συνήθως έως 4.000)

> PROPERWISE is a web app for managing property in Greece, built for owners, property managers and accountants. It keeps rent, expenses, tenants, deadlines, rental income tax, form E2 and ENFIA for every property.
>
> Every rate, threshold and deadline comes from one place in the code, with its official source (Government Gazette, law or AADE decision) and the date it was checked.
>
> The public calculators and guides are open to everyone without sign-up: ENFIA, rental income tax, net yield, mortgage, purchase costs, short-term versus long-term letting and electricity tariffs. Inside the app, Noa, the app's AI, answers questions about the user's properties, amounts and deadlines. Accountants receive one link with rent, expenses and E2 per tax number and export it to Excel. Tenants see what is due and report repairs from the owner's link.
>
> An MCP server brings the public calculations into Claude and ChatGPT, read-only and without an account.

Μήκος: 946.

## Industries (κατηγορίες)

Real Estate · Property Management · PropTech · Software · Tax Preparation

Όχι «FinTech» ή «Artificial Intelligence» ως πρώτη κατηγορία: το προϊόν είναι
διαχείριση ακινήτων και αυτό πρέπει να βλέπει πρώτο ο αναγνώστης.

## Λογότυπο

`public/brand/properwise-eikonidio-lefko-fonto.png` (512 × 512). Το Crunchbase
κόβει σε τετράγωνο.

## Μετά την υποβολή

Πρόσθεσε τη διεύθυνση του προφίλ στο `SOCIAL_PROFILES` του `lib/core/site.ts`,
ώστε να μπει στο `sameAs` του σχήματος και στη σελίδα `/typos`.
