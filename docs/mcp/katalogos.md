# Ο διακομιστής MCP στους καταλόγους της Anthropic και της OpenAI

Το υλικό της υποβολής, έτοιμο για τον ιδιοκτήτη. **Δεν έχει υποβληθεί τίποτα.**
Η υποβολή και η προσθήκη των connectors γίνονται από τον ιδιοκτήτη, όταν
αποφασίσει (εκκρεμότητα).

- Διεύθυνση: `https://properwise.gr/api/mcp` (Streamable HTTP, χωρίς πιστοποίηση)
- Εργαλεία: δέκα, μόνο ανάγνωσης (`lib/mcp/server.ts`)
- Αρχιτεκτονική και έλεγχοι: η περιγραφή του PR #836

## Τι δεν γράφεται

Ούτε «η πρώτη ελληνική πλατφόρμα με MCP» ούτε επιφύλαξη δίπλα της (απόφαση
ιδιοκτήτη, 30/12/2026). Το «πρώτη» ζητά απόδειξη. Η υποβολή λέει τι κάνει ο
διακομιστής. Εξαίρεση μόνο η σελίδα `/nea` (`app/nea/entries.ts`).

## Σύντομη περιγραφή

**Ελληνικά (έως 80 χαρακτήρες):**
ΕΝΦΙΑ, φόρος ενοικίων, δάνειο και ρεύμα για ελληνικά ακίνητα, με πηγή.

**English (up to 80 characters):**
Greek property numbers: ENFIA, rental tax, mortgages and power, with sources.

## Μεγάλη περιγραφή

**Ελληνικά:**
Το PROPERWISE δίνει στον Claude και στο ChatGPT τους υπολογισμούς των δημόσιων
εργαλείων του properwise.gr: ΕΝΦΙΑ, φόρο ενοικίων, βραχυχρόνια μίσθωση (Airbnb)
απέναντι σε μακροχρόνια, καθαρή απόδοση ακινήτου, δόση και δανειοληπτική
ικανότητα στεγαστικού, μείωση φόρου για ανακαίνιση, φθηνότερα τιμολόγια ρεύματος,
την κατάσταση του «Σπίτι μου ΙΙΙ», τις φορολογικές προθεσμίες του ιδιοκτήτη και
τους οδηγούς μας. Κάθε απάντηση βγαίνει από τον ίδιο κώδικα με τη σελίδα, γράφει
τη νομική βάση ή την πηγή με την ημερομηνία ελέγχου και δίνει σύνδεσμο που
ανοίγει το ίδιο αποτέλεσμα στο properwise.gr. Δεν χρειάζεται λογαριασμός. Δεν
ζητά και δεν κρατά κανένα προσωπικό στοιχείο, κωδικό TAXISnet ή τράπεζας.
Γενική πληροφόρηση, όχι φορολογική συμβουλή.

**English:**
PROPERWISE brings the public calculators of properwise.gr to Claude and ChatGPT:
ENFIA property tax, rental income tax, short-term (Airbnb) versus long-term
letting, net rental yield, mortgage payment and borrowing capacity, the
renovation tax credit, the cheapest electricity tariffs, the status of the
«Σπίτι μου ΙΙΙ» home-loan programme, owner tax deadlines and our guides. Every
answer comes from the same code as the website, states its legal basis or
source and the date it was checked, and links to the same result on
properwise.gr. No account needed. It never asks for or stores personal data,
TAXISnet or bank credentials. General information, not tax advice.

## Παραδείγματα ερωτήσεων

Ελληνικά:
1. «Πόσο ΕΝΦΙΑ πληρώνω για διαμέρισμα 85 τ.μ. στον δεύτερο όροφο με τιμή ζώνης 1.400€;»
2. «Νοικιάζω 600€ τον μήνα. Πόσο φόρο θα πληρώσω και τι μου μένει;»
3. «Ποιο είναι το φθηνότερο τιμολόγιο ρεύματος για 300 κιλοβατώρες τον μήνα;»

English:
1. "Is Airbnb worth it for my 75 m² flat in Greece at 80 EUR a night instead of 700 EUR monthly rent?"
2. "What would the monthly payment be on a 150,000 EUR mortgage over 25 years at 3.4%, and can I afford it on 2,000 EUR a month?"
3. "What are the eligibility terms of the Greek «Σπίτι μου ΙΙΙ» home-loan programme?"

## Σύνδεσμοι και επικοινωνία

- Πολιτική απορρήτου: `https://properwise.gr/privacy`
- Όροι χρήσης: `https://properwise.gr/terms`
- Email υποστήριξης: `<<ΣΥΜΠΛΗΡΩΝΕΙ Ο ΙΔΙΟΚΤΗΤΗΣ>>` (η εφαρμογή γράφει ήδη το `supportEmail` του `lib/legal/identity.ts`· επιβεβαίωσε ότι αυτό θέλεις στον κατάλογο)
- Ιστότοπος: `https://properwise.gr`

## Λογότυπο

- Τετράγωνο εικονίδιο: `public/brand/properwise-eikonidio-lefko-fonto.png` (512 × 512, PNG). Για σκούρο φόντο: `public/brand/properwise-eikonidio-skouro-fonto.png`. Υπάρχουν και σε SVG.
- Οριζόντιο λογότυπο, όπου ζητείται: `public/brand/properwise-logotypo-lefko.png` (2400 × 384).
- Οι κατάλογοι ζητούν συνήθως τετράγωνο εικονίδιο, ευανάγνωστο σε μικρό μέγεθος, χωρίς διαφανές περιθώριο γύρω του. Αν η φόρμα ζητήσει άλλη διάσταση, βγαίνει από το SVG χωρίς απώλεια.

## Τα βήματα: Anthropic, κατάλογος connectors του Claude

Οι απαιτήσεις αλλάζουν· έλεγξε τη σελίδα υποβολής της Anthropic πριν στείλεις.

1. Δοκίμασε πρώτα ως custom connector: Claude → Settings → Connectors → Add custom connector → `https://properwise.gr/api/mcp`. Ρώτα τις έξι ερωτήσεις πιο πάνω.
2. Άνοιξε τη φόρμα υποβολής remote MCP server της Anthropic.
3. Συμπλήρωσε: όνομα «PROPERWISE», διεύθυνση, σύντομη και μεγάλη περιγραφή (αγγλικά), εικονίδιο, πολιτική απορρήτου, email υποστήριξης, παραδείγματα ερωτήσεων.
4. Πιστοποίηση: «καμία». Δεν χρειάζεται λογαριασμός δοκιμών.
5. Δήλωσε ότι όλα τα εργαλεία είναι μόνο ανάγνωσης (έχουν ήδη `readOnlyHint`).
6. Περίμενε έλεγχο. Οτι αλλάξει στα εργαλεία μετά την έγκριση αλλάζει και τον κατάλογο: ενημέρωσε πρώτα αυτό το αρχείο.

## Τα βήματα: OpenAI, κατάλογος apps του ChatGPT

Οι απαιτήσεις αλλάζουν· έλεγξε τη σελίδα υποβολής του OpenAI Platform πριν στείλεις.

1. Δοκίμασε πρώτα σε Developer mode: ChatGPT → Settings → Apps & Connectors → Advanced settings → Developer mode → Create, με τη διεύθυνση και «No authentication».
2. Επαλήθευσε τον οργανισμό ή την ταυτότητα προγραμματιστή στο OpenAI Platform.
3. Υποβολή app από τον πίνακα του Platform: όνομα, εικονίδιο, περιγραφές, πολιτική απορρήτου, επικοινωνία υποστήριξης, ερωτήσεις δοκιμής με τις αναμενόμενες απαντήσεις (οι έξι πιο πάνω, με όσα δίνει σήμερα ο διακομιστής).
4. Περίμενε έγκριση. Ως τότε λειτουργεί μόνο σε Developer mode.

## Η γραμμή «όχι συμβουλή»

Ζει στο `lib/legal/assistantDisclaimer.ts` και μπαίνει σε κάθε απάντηση. Η
διατύπωση περιμένει έγκριση ιδιοκτήτη· όποια αλλαγή, μετά `npm run mcp:edge`.
