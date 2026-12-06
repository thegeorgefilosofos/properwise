# Επέκταση 2027: έρευνα και σχέδιο

Έρευνα 06/12/2026. Συνέχεια του `docs/product/axia.md` (κλαδί `claude/elegxos-periexomenou`). Ποσά φόρου, τέλη και προθεσμίες δεν γράφονται εδώ: ζουν στο `lib/tax/**` και στο `lib/facts/deadlines.ts`. Κάθε ισχυρισμός έχει πηγή [n] στο τέλος. Ό,τι δεν βρήκαμε σε πηγή λέγεται ρητά.

**Πρώτα η αλήθεια για τη χρήση.** Η παραγωγή έχει 7 ιδιοκτήτες με 11 ακίνητα, 8 διαμονές βραχυχρόνιας και 2 συνδέσμους πύλης ενοικιαστή (μέτρηση στη βάση, 06/12/2026). Το Vercel Web Analytics δεν είναι ενεργό στο έργο (το API απαντά «Web Analytics not found») και ο πίνακας `product_events` καταγράφει μόνο 12 είδη συμβάντων. Δεν μπορούμε λοιπόν να πούμε από δεδομένα τι «δεν χρησιμοποιείται». Οι προτάσεις αφαίρεσης (§5) στηρίζονται σε ζήτηση και κόστος συντήρησης, όχι σε χρήση.

## 1. Βραχυχρόνια: τι αυτοματοποιείται σήμερα

| Δρόμος | Τι δίνει | Μπορεί μικρή εταιρεία; | Απόφαση |
|---|---|---|---|
| Airbnb API | Κρατήσεις, ποσά, μηνύματα | **Όχι.** Το Airbnb δεν δέχεται νέα αιτήματα πρόσβασης· οι συνεργάτες προσκαλούνται και περνούν έλεγχο ασφάλειας [1][2] | Ξεχνάμε |
| Booking.com Connectivity | Πλήρης διασύνδεση | Με προϋποθέσεις ένταξης που δεν δημοσιεύονται ανοιχτά και υποχρέωση να ακολουθείς κάθε αλλαγή του API [3] | Όχι πριν από 2028 |
| Channel manager (Smoobu, Beds24, Guesty, Hostaway) | Κρατήσεις **με ποσά** μέσω του δικού τους API, με κλειδί που δίνει ο ιδιοκτήτης | **Ναι.** Smoobu: API μέσα στη συνδρομή του ιδιοκτήτη [4]. Beds24: κωδικός πρόσκλησης ανά λογαριασμό [5]. Guesty: OAuth client credentials [6]. Hostaway: δημόσιο API, τιμές μόνο με προσφορά [7][8] | **Next**, ξεκινώντας από Smoobu και Beds24 (αυτοεξυπηρέτηση) |
| iCal (υπάρχει: `lib/clients/ical.ts`) | Μόνο ημερομηνίες· όχι τιμή, όχι όνομα επισκέπτη, με καθυστέρηση και όρια συχνότητας [9][10][11] | Ναι | Μένει ως βάση |
| CSV του Airbnb | Ακαθάριστο, προμήθεια, καθαριότητα, φόροι ανά συναλλαγή, για όποια περίοδο ζητήσει ο ιδιοκτήτης [12] | Ναι, χωρίς άδεια κανενός | **Now** |

**Κράτος.** Κάθε ακίνητο θέλει ΑΜΑ στο Μητρώο Βραχυχρόνιας Διαμονής και Δήλωση Βραχυχρόνιας Διαμονής ανά διαμονή [13][14]. Η ΑΑΔΕ δίνει συνεχώς παρατάσεις «λόγω τεχνικών δυσκολιών» στην ψηφιακή υποβολή [15][16]: ο πόνος υπάρχει. Δεν βρήκαμε δημόσιο API της ΑΑΔΕ για υποβολή από τρίτους· υποβάλλει ο ιδιοκτήτης με τους κωδικούς του. Οι πλατφόρμες στέλνουν στην ΑΑΔΕ διανυκτερεύσεις ανά καταχώρηση [17] και η ΑΑΔΕ διασταυρώνει [18]. Το τέλος ανθεκτικότητας (ν.5073/2023 άρθρο 30 [19]) αποδίδεται με δική του δήλωση στο myAADE [20]· τα ποσά είναι στο `lib/tax/aade.ts` και `lib/tax/shortTermTax.ts`. Ο φόρος εισοδήματος ακολουθεί άρθρο 111 ν.4446/2016 και άρθρο 39Α ΚΦΕ [14][21]. Αγορά: 203.122 ακίνητα με ολοκληρωμένη εγγραφή τον Μάρτιο 2026 (ΤτΕ, Έκθεση Χρηματοπιστωτικής Σταθερότητας) [22].

**Το «αυτόματο» για τον ιδιοκτήτη, ρεαλιστικά:** (α) iCal φέρνει τη διαμονή· (β) το CSV του Airbnb ή το API του channel manager γεμίζει ακαθάριστο, προμήθεια και καθαρό· (γ) το PROPERWISE βγάζει κάθε μήνα **έτοιμη λίστα υποβολής**: ποιες διαμονές θέλουν δήλωση, πόσο τέλος, πόσες νύχτες, με αντιγραφή πεδίων και βαθύ σύνδεσμο στη σωστή οθόνη· (δ) ο ιδιοκτήτης πατά «υπέβαλα» και η εκκρεμότητα κλείνει· (ε) στο τέλος του έτους πάει στον λογιστή το πακέτο. Δεν υποβάλλουμε εμείς: χωρίς API, η υποβολή με κωδικούς του ιδιοκτήτη δεν είναι δρόμος. **Κόστος:** CSV ~1 εβδομάδα· Smoobu/Beds24 ~2-3 εβδομάδες το καθένα.

## 2. Ενοίκιο χωρίς να κρατάμε χρήματα

**Γιατί τώρα.** Το άρθρο 210 ν.5222/2025 («Πληρωμή μισθωμάτων μέσω τραπεζικού λογαριασμού», προσθέτει περ. ιζ' στο άρθρο 23 και παρ. 5 στο άρθρο 39 ΚΦΕ) [23] αρχίζει **1/7/2027**, μετά την Α.1187/2026 (ΦΕΚ Β' 5590/17-9-2026) [24][25]. Ο ενοικιαστής πληρώνει στον δηλωμένο λογαριασμό του εκμισθωτή [26]· η μη τήρηση μπορεί να κοστίσει στον ενοικιαστή την επιστροφή ενοικίου και στεγαστικές ενισχύσεις [27]. Η συνέπεια για τον εκμισθωτή ήδη εμφανίζεται στο `TabAccounting.tsx`. Για εμάς: **κάθε πληρωμή χρειάζεται απόδειξη τράπεζας και αντιστοίχιση**. Αυτό είναι το προϊόν.

| Επιλογή | Ποιος κρατά χρήματα | Άδεια για εμάς | Κόστος για χρήστη | Σημείωση |
|---|---|---|---|---|
| IBAN + αναφορά + QR (υπάρχει: `lib/myaade/rf.ts`, QR στο `TabTenantMoney.tsx`) | Η τράπεζα | Καμία | Συνήθως μηδέν | Ενοικιαστής πληρώνει από e-banking |
| IRIS P2P με κινητό | Η τράπεζα | Καμία | Χωρίς χρέωση για τον πελάτη [28] | Ημερήσιο όριο ιδιώτη [28]· ταιριάζει σε ιδιώτη εκμισθωτή |
| IRIS Commerce / Online Payments | Τράπεζα / acquirer | Καμία (ο εκμισθωτής είναι ο έμπορος) | Προμήθεια εμπόρου κατά acquirer [29][30] | Υποχρεωτική αποδοχή σε κάθε POS και e-shop από 1/12/2025 [31]· IRIS Commerce για νομικά πρόσωπα, P2Pro για ελεύθερους επαγγελματίες [30] |
| Viva ISV Partner | Η Viva, σε λογαριασμό του εκμισθωτή | Καμία, αν δεν περνούν χρήματα από εμάς | Τιμολόγιο Viva [32][33] | Ο εκμισθωτής ανοίγει «connected account» από το API μας [34] |
| Αντιστοίχιση με AIS (open banking) | Κανείς | Εγγραφή ως AISP στην ΤτΕ (ν.4537/2018, ΠΕΕ 164/2/2019) [35] **ή** χρήση αδειοδοτημένου παρόχου | Συνδρομή παρόχου | GoCardless Bank Account Data καλύπτει ΕΤΕ, Πειραιώς, Eurobank [36]· όριο έως 4 κλήσεις/ημέρα ανά λογαριασμό από τράπεζες [37] |

**Άδεια.** Η PSD2 εξαιρεί τον τεχνικό πάροχο μόνο όσο **δεν περιέρχονται ποτέ στην κατοχή του τα χρήματα** (άρθρο 3 στ. ι) [38]· η εξαίρεση εμπορικού αντιπροσώπου ισχύει μόνο αν ενεργεί για τη μία πλευρά [38][39]. Άρα: ποτέ λογαριασμός συλλογής, ποτέ «πορτοφόλι», ποτέ συμψηφισμός. Με αυτό το σχήμα δεν χρειαζόμαστε άδεια ιδρύματος πληρωμών ή ηλεκτρονικού χρήματος. Για AIS μόνοι μας θα χρειαζόταν εγγραφή AISP· με πάροχο (GoCardless, Tink, Salt Edge) μένουμε τεχνικός πελάτης του. Πριν από την κυκλοφορία: γνώμη δικηγόρου με αντικείμενο PSD2.

**MVP:** (1) σελίδα πληρωμής στην πύλη με IBAN, αιτιολογία, QR και κουμπί IRIS· (2) ανέβασμα αντιγράφου κίνησης (CSV/PDF) από τον ιδιοκτήτη και αυτόματη αντιστοίχιση ποσού, ημερομηνίας και αιτιολογίας· (3) «Απόδειξη πληρωμής μέσω τράπεζας» για ιδιοκτήτη και ενοικιαστή. Open banking αργότερα, μόνο αν το (2) χρησιμοποιηθεί. Viva ISV μόνο για επαγγελματίες με πολλά ακίνητα. **Κόστος:** ~3 εβδομάδες.

## 3. Προνόμια φοιτητών: ειλικρινά

- **Affiliate:** Η Linkwise είναι το μεγαλύτερο δίκτυο στην Ελλάδα [40]· ο Κωτσόβολος έχει πρόγραμμα εκεί [41]. Για Πλαίσιο δεν βρήκαμε δημόσιο πρόγραμμα. Οι προσφορές ΙΚΕΑ τρέχουν μέσα από προγράμματα τραπεζών (Eurobank, Πειραιώς yellows, ΕΤΕ go4more) [42][43][44]· σε αυτά δεν μπαίνει νεοφυής εταιρεία χωρίς τράπεζα-εταίρο.
- **Cashback στο ενοίκιο:** για να το πληρώσουμε πρέπει να κρατάμε χρήματα, που ακυρώνει το σχήμα της §2 [38]. Πρέπει επίσης να ελεγχθεί από φοροτεχνικό αν μειώνει το «καταβληθέν μίσθωμα» της επιστροφής ενοικίου. Δεν βρήκαμε πηγή γι' αυτό.
- **Τι αξίζει πραγματικά στον φοιτητή:** χρήματα που ήδη δικαιούται. Η επιστροφή ενοικίου καλύπτει και φοιτητική κατοικία και θέλει δηλωμένη μίσθωση στο Ε1 [45]. Το φοιτητικό στεγαστικό επίδομα ζητείται με αίτηση στο stegastiko.minedu.gov.gr [46]. Ένας έλεγχος «μην το χάσεις» (μίσθωση δηλωμένη; πληρωμή μέσω τράπεζας; αίτηση;) είναι μικρή δουλειά με πραγματική αξία.
- **Απόφαση:** κουπόνια και cashback **όχι** πριν από 1.000 ενεργούς ενοικιαστές. Με 2 συνδέσμους πύλης σήμερα, κανένας λιανέμπορος δεν θα υπογράψει και το κόστος υποστήριξης ξεπερνά την αξία.

## 4. Ιδιοκατοίκηση: οι δουλειές με ζήτηση

Το Google Trends και το autocomplete δεν ήταν προσβάσιμα από το περιβάλλον της έρευνας (μπλοκάρισμα δικτύου). Χρησιμοποιήσαμε δημοσιευμένα σήματα και επίσημα στοιχεία συμμετοχής.

| Δουλειά | Σήμα ζήτησης | Τι χτίζουμε |
|---|---|---|
| ΕΝΦΙΑ: πόσο, πότε, δόσεις | «ΕΝΦΙΑ 2025» 4η γενική αναζήτηση της χρονιάς στην Ελλάδα, στο Google Year in Search [47][48] | Υπάρχει (`EnfiaPanel.tsx`, εργαλείο `/ypologismos-enfia`). Ειδοποίηση την ημέρα ανάρτησης |
| Έκπτωση ΕΝΦΙΑ με ασφάλιση | 428.147 δικαιούχοι έναντι 6.171.359 φορολογουμένων με ΕΝΦΙΑ [49]· θέλει νέα αίτηση στο myPROPERTY κάθε χρόνο [50] | **Υπενθύμιση αίτησης** και έλεγχος αν η κάλυψη πληροί τους όρους. Η μεγαλύτερη αχρησιμοποίητη αξία |
| Ανακαινίζω 2026 | Νέο πρόγραμμα για κατοικίες πριν από το 1990, πλατφόρμα επιλεξιμότητας από το 2026 [51] | Υπάρχει κατάσταση στο `lib/loans/programStatus.ts`· προσθήκη «είσαι επιλέξιμος;» |
| Σπίτι μου ΙΙ | **Έκλεισε** 31/8/2026, 14.114 συμβάσεις [52] | Αφαίρεση (§5) |
| Ταυτότητα Κτιρίου / αυθαίρετα | Δεμένα με μεταβιβάσεις και τακτοποίηση (ν.5306/2026 άρθρο 344) [53]· δεν βρήκαμε υποχρέωση για μίσθωση | Μόνο λίστα εγγράφων για πώληση. Χαμηλή προτεραιότητα |

Για πραγματικούς όγκους αναζήτησης: ο ιδιοκτήτης ανοίγει Google Trends (γεωγραφία Ελλάδα) και Search Console του properwise.gr και συγκρίνει «έκπτωση ΕΝΦΙΑ ασφάλιση», «ανακαινίζω», «επιστροφή ενοικίου», «δήλωση βραχυχρόνιας διαμονής».

## 5. Τι αφαιρούμε (υποψήφια)

| Λειτουργία | Τεκμήριο | Πρόταση |
|---|---|---|
| `SpitiMouPanel.tsx` και το σκέλος «Σπίτι μου ΙΙ» σε υπολογιστές δανείου | Πρόγραμμα κλειστό [52]· ο φύλακας `guard-spiti-closed.mjs` υπάρχει μόνο για να μη λέμε ψέματα | Αφαίρεση |
| Κλήρωση αξιολόγησης `/doro` | 0 γραμμές στο `feedback_prize_offers` | Αφαίρεση |
| Σύνδεση myDATA | 0 γραμμές σε όλους τους πίνακες `mydata_*` | Πάγωμα, έξω από το μενού |
| Πολυχρηστικό λογιστικό γραφείο (`firm_*`) | 0 γραμμές σε ανάθεση και ιστορικό πρόσβασης | Κρατάμε μόνο τον απλό σύνδεσμο λογιστή |
| Σύστημα παραπομπών με κλιμάκια (`TabReferral.tsx`) | 4 κωδικοί· πολλοί κανόνες ανταμοιβής | Ένας κανόνας: «φέρε έναν, πάρετε έναν μήνα» |
| Εργαλεία επενδυτή (`TabRentROI.tsx`, `TabComparison.tsx`, ανάλυση ESIS) | Εκτός πυρήνα κατά το `axia.md`· κανένα συμβάν στο `product_events` | Ένα κλικ πιο βαθιά, όχι στην αρχική |

Κανόνας: ενεργοποίηση Web Analytics και συμβάντων ανά καρτέλα **πριν** από κάθε διαγραφή που δεν είναι προφανής, με απόφαση στις 60 ημέρες.

## Οδικός χάρτης

| Πότε | Τι |
|---|---|
| **Now** (Ιαν-Μαρ 2027) | Πληρωμή ενοικίου με απόδειξη τράπεζας και αντιστοίχιση (§2)· εισαγωγή CSV Airbnb και μηνιαία λίστα υποβολής (§1)· υπενθύμιση έκπτωσης ΕΝΦΙΑ (§4)· μέτρηση χρήσης· αφαιρέσεις §5 |
| **Next** (Απρ-Ιούν 2027, πριν από 1/7/2027) | Smoobu και Beds24 API· open banking μέσω αδειοδοτημένου παρόχου, αν το ανέβασμα κίνησης χρησιμοποιείται· «μην χάσεις επιστροφή ενοικίου» για ενοικιαστή και φοιτητή |
| **Later** (2ο εξάμηνο 2027) | Viva ISV για επαγγελματίες· Guesty και Hostaway· affiliate για ενοικιαστές μόνο με πραγματικό κοινό |

**Τα 3 πρώτα:** (1) **Πληρωμή ενοικίου με απόδειξη**: IBAN, QR και IRIS στην πύλη, ανέβασμα κίνησης, αντιστοίχιση. Η υποχρέωση της 1/7/2027 είναι ο λόγος να μας ανοίξει ο ενοικιαστής. (2) **CSV Airbnb και μηνιαία λίστα δηλώσεων και τέλους**: κλείνει το κενό που το `axia.md` λέει ανοιχτά («τα ποσά δεν έρχονται»). (3) **Υπενθύμιση έκπτωσης ΕΝΦΙΑ με ασφάλιση**: τα στοιχεία της ΑΑΔΕ δείχνουν ότι λίγοι δικαιούχοι τη ζητούν, και ο ιδιοκατοικών αποκτά λόγο να ανοίγει την εφαρμογή.

## Πηγές

1. https://hospitable.com/airbnb-partnerships
2. https://community.withairbnb.com/t5/Help-with-your-business/API-access/m-p/2279029
3. https://developers.booking.com/connectivity/docs
4. https://support.smoobu.com/hc/en-us/articles/360003170680 · https://docs.smoobu.com/
5. https://wiki.beds24.com/index.php/API_V2.0
6. https://open-api-docs.guesty.com/docs/getting-started
7. https://www.hostaway.com/hostaway-api-is-launched
8. https://www.xpay.sh/saas-pricing/hostaway/ (δευτερογενής)
9. https://myfrontdesk.cloudbeds.com/hc/en-us/articles/360013644533-Calendar-channels-ical-connection-Everything-you-need-to-know
10. https://wiki.beds24.com/index.php/AirBnB.com
11. https://community.withairbnb.com/t5/Help/How-often-does-the-airbnb-sync-with-other-calendars/td-p/940856
12. https://www.airbnb.com/help/article/418
13. https://www.aade.gr/sites/default/files/2025-07/FAQs_vraxyxronias_diamonis.pdf
14. https://aade.gr/sites/default/files/2017-12/pol.1187.pdf
15. https://aade.gr/egkyklioi-kai-apofaseis/1227-26-10-2026
16. https://www.aade.gr/egkyklioi-kai-apofaseis/1149-22-07-2026
17. https://www.powergame.gr/forologia/512208/mnimonio-aade-me-airbnb-booking-kai-vrbo-oi-5-allages/
18. https://www.protothema.gr/economy/article/1851669/diplo-safari-tis-aade-sta-airbnb-sto-stohastro-aggelies-eisodimata-kai-to-kolpo-me-tis-kratiseis-sto-heri/
19. https://www.hellenicparliament.gr/UserFiles/67715b2c-ec81-4f0c-ad6a-476a34d732bd/12761522.pdf
20. https://www.aade.gr/sites/default/files/2026-02/FAQs_el_telos_anthektikotitas_stin_klimatiki_krisi_02_02_2026.pdf
21. https://www.taxheaven.gr/law/4172/2013/arthro/40
22. https://en.protothema.gr/2026/10/23/airbnb-listings-in-greece-fall-by-thousands-as-restrictions-deter-property-owners/
23. https://www.taxheaven.gr/law/5222/2025/arthro/210
24. https://www.e-nomothesia.gr/kat-oikonomia/apophase-aade-1187-2026.html
25. https://www.aade.gr/deltia-typoy-anakoinoseis/deltio-typoy-17092026
26. https://www.lawspot.gr/nomika-nea/apo-172027-e-upokhreotike-elektronike-plerome-enoikion/
27. https://www.powergame.gr/akinita/1420032/enoikia-mechri-pote-parateinontai-oi-ilektronikes-pliromes/
28. https://www.cnn.gr/ellada/story/481208/pierakakis-diplasiazetai-apo-500-sta-1-000-evro-to-imerisio-orio-synallagon-iris
29. https://nbgpay.globalpayments.com/en-gr/iris
30. https://www.dias.com.gr/en/about-us/
31. https://www.dias.com.gr/en/news-center/press-releases/dias-iris-everywhere-greece-becomes-the-first-country-in-europe-with-universal-acceptance-of-instant-payments-across-all-points-of-sale/
32. https://www.viva.com/el-gr/isv-partners
33. https://viva.com/en-gr/pricing
34. https://developer.viva.com/isv-partner-program/ · https://developer.viva.com/tutorials/marketplace/create-a-connected-account/
35. https://www.taxheaven.gr/circulars/32159/164-2-2019 · https://www.taxheaven.gr/law/4537/2018/arthro/14
36. https://openbankingtracker.com/gocardless/national-bank-of-greece · https://openbankingtracker.com/gocardless/piraeus-bank · https://openbankingtracker.com/gocardless/eurobank-ergasias
37. https://developer.gocardless.com/bank-account-data/overview
38. https://www.dnb.nl/en/sector-information/open-book-supervision/open-book-supervision-sectors/payment-institutions/licensing-requirement-for-payment-service-providers-overview/payment-services-not-requiring-authorisation/ · https://eur-lex.europa.eu/eli/dir/2015/2366/2025-01-17/eng/pdf
39. https://eba.europa.eu/single-rule-book-qa/qna/view/publicId/2020_5355
40. https://linkwi.se/global-en/about/company-profile
41. https://www.affilitizer.com/programs/kotsovolos.gr
42. https://www.ikea.gr/en/offers/eurobank
43. https://www.ikea.gr/en/offers/piraeus-yellows
44. https://nbg.gr/en/go4more/partners/cooperating-companies/ikea-1495879
45. https://www.protothema.gr/economy/article/1716960/mehri-800-euro-i-epistrofi-enoikiou-oi-dikaiouhoi-kai-ta-kritiria/ · https://www.cnn.gr/oikonomia/chrima/story/495449/poioi-tha-xasoun-tin-epistrofi-enoikiou-ton-noemvrio-aparaititos-o-kodikos-081
46. https://mitos.gov.gr/index.php/ΔΔ:Στεγαστικό_επίδομα_σε_φοιτητές
47. https://www.parapolitika.gr/viral/article/1648228/google-auta-epsaxan-oi-ellines-to-2025-oi-top-anazitiseis/
48. https://www.protothema.gr/greece/article/1737518/google-gia-seismous-ellinikes-omades-celebrities-kai-enfia-epsaxan-perissotero-oi-ellines-to-2025/
49. https://www.aade.gr/sites/default/files/2026-03/dt_15.03.2026.pdf
50. https://www.aftodioikisi.gr/oikonomia/odigies-aade-gia-ekptosi-enfia-aitiseis-mechri-16-02/
51. https://www.powergame.gr/akinita/1370770/anoixe-i-platforma-gia-to-neo-anakainizo-ta-kritiria-kai-oi-dikaiouchoi/
52. https://www.lawspot.gr/nomika-nea/oloklerotheke-to-programma-spiti-mou-ii-sunolika-upographekan-14114-daneiakes-sumbaseis-upsous-154-dis-euro/
53. https://www.taxheaven.gr/law/5306/2026/arthro/344
