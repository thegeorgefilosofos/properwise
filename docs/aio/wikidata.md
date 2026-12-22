# Wikidata: προτεινόμενο αντικείμενο για το PROPERWISE

Υλικό για τον ιδιοκτήτη. **Δεν έχει δημιουργηθεί τίποτα στο Wikidata.** Κάθε
στοιχείο εδώ βγαίνει από τον κώδικα ή από σελίδα του ιστότοπου και έχει δίπλα
τη διεύθυνση που το αποδεικνύει. Ό,τι δεν είναι γραμμένο στο αποθετήριο λείπει
επίτηδες.

## Πρώτα η σημαντικότητα (διάβασέ το πριν από οτιδήποτε)

Το Wikidata δέχεται αντικείμενο μόνο αν πληροί ένα από τα τρία κριτήρια της
πολιτικής [Wikidata:Notability](https://www.wikidata.org/wiki/Wikidata:Notability):

1. έχει σύνδεσμο σε σελίδα άλλου έργου της Wikimedia (π.χ. άρθρο στη Βικιπαίδεια)·
2. είναι σαφώς αναγνωρίσιμη οντότητα που περιγράφεται από **σοβαρές και δημόσια
   διαθέσιμες πηγές**·
3. χρειάζεται για να δομηθεί άλλο αντικείμενο.

Σήμερα το PROPERWISE δεν πληροί το (1) ούτε το (3). Για το (2) η μόνη πηγή είναι
ο δικός μας ιστότοπος, που οι επιμελητές συνήθως δεν τον μετρούν ως ανεξάρτητη
πηγή. **Ειλικρινής εκτίμηση: αντικείμενο που δημιουργείται σήμερα έχει σοβαρή
πιθανότητα να προταθεί για διαγραφή.** Η διαγραφή αφήνει ίχνος στο ιστορικό και
δυσκολεύει τη δεύτερη προσπάθεια.

**Πρόταση:** δημιούργησε το αντικείμενο όταν υπάρχει τουλάχιστον μία ανεξάρτητη
δημοσίευση (άρθρο σε ελληνικό μέσο, π.χ. από το `pr-pitch-spiti3.md`, ή καταχώρηση
σε κατάλογο MCP της Anthropic ή της OpenAI). Τότε βάλε αυτή τη δημοσίευση ως
αναφορά στο P31 και στο P856. Ως τότε, το έτοιμο υλικό μένει εδώ.

Δεύτερο όριο: **μην το δημιουργήσεις ο ίδιος με λογαριασμό που φέρει το όνομα της
μάρκας** και δήλωσε τη σύγκρουση συμφέροντος στη σελίδα χρήστη σου, όπως ζητά η
οδηγία [Wikidata:Conflict of interest](https://www.wikidata.org/wiki/Wikidata:Conflict_of_interest).

## Ετικέτα, περιγραφή, ψευδώνυμα

| Γλώσσα | Ετικέτα (label) | Περιγραφή (description) |
|---|---|---|
| el | PROPERWISE | ελληνική διαδικτυακή εφαρμογή διαχείρισης ακινήτων |
| en | PROPERWISE | Greek web application for property management |

Η περιγραφή του Wikidata γράφεται με μικρό αρχικό και χωρίς τελεία, χωρίς
διαφημιστικές λέξεις.

**Ψευδώνυμα (aliases), ίδια και στις δύο γλώσσες:** Properwise, ProperWise,
Proper Wise, Προπεργουάιζ, Προπερουάιζ, properwise.gr

Πηγή: `BRAND_ALT_NAMES` στο `lib/seo/organization.ts` (οι ίδιες γραφές με το
`alternateName` του σχήματος). Τα λάθη πληκτρολόγησης (properwize κ.λπ.) δεν
μπαίνουν, για τον ίδιο λόγο που δεν μπαίνουν στο σχήμα (skill `seo-onoma`).

## Δηλώσεις (statements)

Αναφορά σε κάθε δήλωση: **P854 (reference URL)** τη διεύθυνση της στήλης «Αναφορά»
και **P813 (retrieved)** την ημέρα που την άνοιξες. Τα αναγνωριστικά Q/P είναι
αυτά που ξέρουμε· **επιβεβαίωσε το καθένα στη φόρμα πριν το αποθηκεύσεις**,
γιατί το Wikidata ενίοτε συγχωνεύει ή μετονομάζει αντικείμενα.

| Ιδιότητα | Τιμή | Αναφορά | Από πού στον κώδικα |
|---|---|---|---|
| P31 instance of | web application (Q189210) | https://properwise.gr/typos | `appNode()`, `applicationCategory`, `operatingSystem: 'Web'` |
| P17 country | Greece (Q41) | https://properwise.gr/typos | `areaServed: 'GR'` στο `organizationNode()` |
| P856 official website | https://properwise.gr | https://properwise.gr | `SITE` στο `lib/core/site.ts` |
| P407 language of work or name | Greek (Q9129) | https://properwise.gr | ελληνικές σελίδες |
| P407 language of work or name | English (Q1860) | https://properwise.gr/en | `PAGE_PAIRS` στο `lib/i18n/paths.ts` |
| P1448 official name | PROPERWISE (γλώσσα: el) | https://properwise.gr/typos | `IDENTITY.tradeName` |
| P4264 LinkedIn company ID | properwisegr | https://www.linkedin.com/company/properwisegr | `LINKEDIN_URL` |
| P2003 Instagram username | properwisegr | https://www.instagram.com/properwisegr | `INSTAGRAM_URL` |
| P2013 Facebook username | properwise.gr | https://www.facebook.com/properwise.gr | `FACEBOOK_URL` |
| P11245 YouTube handle | properwisegr | https://www.youtube.com/@properwisegr | `YOUTUBE_URL` |
| P154 logo image | (μόνο αφού ανέβει στο Commons, βλ. πιο κάτω) | https://properwise.gr/typos#logotypo | `public/brand/properwise-logotypo-skouro.svg` |

### Τι λείπει επίτηδες

| Ιδιότητα | Γιατί δεν μπαίνει |
|---|---|
| P571 inception (έναρξη) | Καμία ημερομηνία ίδρυσης ή κυκλοφορίας δεν είναι γραμμένη στο αποθετήριο. Μπαίνει μόνο αν τη δημοσιεύσεις πρώτα σε σελίδα του ιστότοπου. |
| P178 developer, P112 founded by, P159 headquarters | Το `IDENTITY` στο `lib/legal/identity.ts` έχει `legalName`, `address` και `afm` ακόμη `null`. Ό,τι δεν έχει δημοσιευθεί στον ιστότοπο δεν μπαίνει ούτε στο Wikidata. |
| P277 programmed in, P3966 programming paradigm | Δεν βοηθά στην αναγνώριση της μάρκας και δεν το ζητά κανείς που ψάχνει την υπηρεσία. Αν μπει, TypeScript (Q978185). |
| P1324 source code repository | Το αποθετήριο δεν είναι δημόσιο προϊόν. |
| P8687 social media followers, αριθμός χρηστών | Κανένα πλήθος δεν δημοσιεύεται (σελίδα `/typos`, «Χωρίς πλήθη χρηστών»). |
| P2002 X username | Δεν υπάρχει λογαριασμός στο `SOCIAL_PROFILES`. |

## Το λογότυπο στο Commons

Το P154 δέχεται μόνο αρχείο του Wikimedia Commons. Το λογότυπο είναι λέξη σε
γραμματοσειρά Inter με απλό γεωμετρικό σήμα· ίσως κριθεί κάτω από το κατώφλι
πρωτοτυπίας (`{{PD-textlogo}}`), ίσως όχι. Είναι νομική απόφαση του ιδιοκτήτη:

- αν ανέβει με ελεύθερη άδεια, ο καθένας μπορεί να το χρησιμοποιήσει και
  εμπορικά·
- αν δεν θέλεις αυτό, άφησε το P154 κενό. Η μάρκα αναγνωρίζεται και χωρίς αυτό.

Αρχείο για ανέβασμα, αν αποφασίσεις: `public/brand/properwise-logotypo-skouro.svg`.

## QuickStatements (έτοιμο για όταν πληρούται η σημαντικότητα)

Επικόλλησε στο [QuickStatements](https://quickstatements.toolforge.org/) (μορφή V1).
Πρόσθεσε πρώτα την ανεξάρτητη πηγή ως δεύτερη αναφορά στο P31.

```
CREATE
LAST	Lel	"PROPERWISE"
LAST	Len	"PROPERWISE"
LAST	Del	"ελληνική διαδικτυακή εφαρμογή διαχείρισης ακινήτων"
LAST	Den	"Greek web application for property management"
LAST	Ael	"Properwise"
LAST	Ael	"ProperWise"
LAST	Ael	"Proper Wise"
LAST	Ael	"Προπεργουάιζ"
LAST	Ael	"Προπερουάιζ"
LAST	Aen	"Properwise"
LAST	Aen	"ProperWise"
LAST	Aen	"Proper Wise"
LAST	P31	Q189210	S854	"https://properwise.gr/typos"
LAST	P17	Q41	S854	"https://properwise.gr/typos"
LAST	P856	"https://properwise.gr"	S854	"https://properwise.gr"
LAST	P407	Q9129	S854	"https://properwise.gr"
LAST	P407	Q1860	S854	"https://properwise.gr/en"
LAST	P1448	el:"PROPERWISE"	S854	"https://properwise.gr/typos"
LAST	P4264	"properwisegr"	S854	"https://www.linkedin.com/company/properwisegr"
LAST	P2003	"properwisegr"	S854	"https://www.instagram.com/properwisegr"
LAST	P2013	"properwise.gr"	S854	"https://www.facebook.com/properwise.gr"
LAST	P11245	"properwisegr"	S854	"https://www.youtube.com/@properwisegr"
```

## Μετά τη δημιουργία

1. Πρόσθεσε το Q-id στο `sameAs` του οργανισμού: μία γραμμή στο `SOCIAL_PROFILES`
   του `lib/core/site.ts` (`https://www.wikidata.org/wiki/Q…`). Από εκεί το παίρνουν
   το `sameAs` του σχήματος και η σελίδα `/typos`.
2. Ελέγχεις μετά από λίγες εβδομάδες: το Google Knowledge Graph Search ή το
   «Πληροφορίες» δίπλα στο αποτέλεσμα του `properwise`.
