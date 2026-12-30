# LinkedIn: η σελίδα της εταιρείας, πεδίο προς πεδίο

Η σελίδα υπάρχει ήδη: https://www.linkedin.com/company/properwisegr
(`LINKEDIN_URL` στο `lib/core/site.ts`). Εδώ είναι το κείμενο για να γίνει ίδια
με όσα λέει ο ιστότοπος, ώστε μοντέλο και μηχανή αναζήτησης να βλέπουν την ίδια
περιγραφή παντού. Επεξεργασία από: Admin view → Edit page.

Όρια του LinkedIn για σελίδες εταιρειών: Tagline έως 120, Overview έως 2.000,
Specialties έως 20 φράσεις. Επιβεβαίωσέ τα στη φόρμα.

## Page info

| Πεδίο | Τιμή |
|---|---|
| Name | PROPERWISE |
| Public URL | linkedin.com/company/properwisegr (μένει όπως είναι) |
| Website | https://properwise.gr |
| Industry | Software Development |
| Organization size | ο ιδιοκτήτης το επιλέγει |
| Organization type | ο ιδιοκτήτης το επιλέγει, ανάλογα με τη μορφή του φορέα (`IDENTITY.kind`) |
| Logo | `public/brand/properwise-eikonidio-lefko-fonto.png` |
| Location | Ελλάδα· διεύθυνση μόνο όταν δημοσιευθεί στο `lib/legal/identity.ts` |

## Tagline (έως 120)

Ελληνικά (μήκος 94):

> Ενοίκια, δαπάνες, Ε2 και ΕΝΦΙΑ για κάθε ακίνητο στην Ελλάδα, με την πηγή δίπλα σε κάθε αριθμό.

English, αν η σελίδα έχει δεύτερη γλώσσα (μήκος 95):

> Rent, expenses, form E2 and ENFIA for every property in Greece, with the source of each number.

## Overview (έως 2.000)

Ελληνικά (μήκος 965):

> Το PROPERWISE είναι ελληνική διαδικτυακή εφαρμογή διαχείρισης ακινήτων για ιδιοκτήτες, διαχειριστές και λογιστές. Κρατά ενοίκια, δαπάνες, ενοικιαστές, προθεσμίες, φόρο ενοικίων, Ε2 και ΕΝΦΙΑ για κάθε ακίνητο στην Ελλάδα, στο properwise.gr.
>
> Κάθε συντελεστής, όριο και προθεσμία βγαίνει από ένα σημείο του κώδικα, με την επίσημη πηγή του (ΦΕΚ, νόμος ή απόφαση της ΑΑΔΕ) και την ημέρα ελέγχου γραμμένες δίπλα.
>
> Οι υπολογιστές και οι οδηγοί είναι ανοιχτοί σε όλους χωρίς εγγραφή: ΕΝΦΙΑ, φόρος ενοικίων, καθαρή απόδοση, στεγαστικό, έξοδα αγοράς, βραχυχρόνια ή μακροχρόνια μίσθωση και τιμολόγια ρεύματος. Μέσα στην εφαρμογή η Νόα, η τεχνητή νοημοσύνη του PROPERWISE, απαντά για τα ακίνητα, τα ποσά και τις προθεσμίες του χρήστη. Ο λογιστής παίρνει έναν σύνδεσμο με ενοίκια, δαπάνες και Ε2 ανά ΑΦΜ και τα εξάγει σε Excel. Ο ενοικιαστής βλέπει τι οφείλει και στέλνει αίτημα για βλάβη από τον σύνδεσμο του ιδιοκτήτη.
>
> Στοιχεία για τον Τύπο και λογότυπα: properwise.gr/typos

English (μήκος 924):

> PROPERWISE is a web app for managing property in Greece, built for owners, property managers and accountants. It keeps rent, expenses, tenants, deadlines, rental income tax, form E2 and ENFIA for every property, at properwise.gr.
>
> Every rate, threshold and deadline comes from one place in the code, with its official source (Government Gazette, law or AADE decision) and the date it was checked written next to it.
>
> The calculators and guides are open to everyone without sign-up: ENFIA, rental income tax, net yield, mortgage, purchase costs, short-term versus long-term letting and electricity tariffs. Inside the app, Noa, the AI of PROPERWISE, answers questions about the user's properties, amounts and deadlines. Accountants receive one link with rent, expenses and E2 per tax number and export it to Excel. Tenants see what is due and report repairs from the owner's link.
>
> Press kit and logos: properwise.gr/en/press

## Specialties (έως 20)

Διαχείριση ακινήτων · Φορολογία ενοικίων · ΕΝΦΙΑ · Έντυπο Ε2 · Βραχυχρόνια
μίσθωση · Λογιστές · Ενοικιαστές · Φορολογικές προθεσμίες · Στεγαστικό δάνειο ·
PropTech · Property management · Greek property tax

## Τι δεν γράφεται

- Πλήθος χρηστών, ακινήτων ή «χιλιάδες ιδιοκτήτες»: δεν υπάρχει μέτρηση που να
  δημοσιεύεται.
- «Δωρεάν» δίπλα σε πακέτο ή τιμή (`lib/legal/billingWords.ts`)· για τους
  υπολογιστές λέμε «χωρίς εγγραφή».
- Η Νόα δεν λέγεται «βοηθός» ή «assistant».
- Η θέση του MCP μόνο με «απ' όσο γνωρίζουμε» (`lib/mcp/claim.ts`).
