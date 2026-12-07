# Αρχική: τι κρατήσαμε από τις καλύτερες σελίδες (07/12/2026)

Σημειώσεις για το PR #689. Ο περιηγητής του περιβάλλοντος δεν φτάνει απευθείας
στα linear.app, mercury.com, baselane.com, turbotenant.com (το δίκτυο τα κόβει),
οπότε η έρευνα έγινε από αναλύσεις και καταλόγους που τα περιγράφουν. Οι πηγές
είναι στο τέλος· όπου ένας αριθμός έρχεται από εμπορικό ιστολόγιο, το λέμε.

## Τι κάνουν οι καλύτερες

| Σελίδα | Μοτίβο | Τι πήραμε |
|---|---|---|
| Linear | πραγματικές οθόνες του προϊόντος κάνουν τη δουλειά, μεταβάσεις στην κύλιση | οθόνες της εφαρμογής σε HTML, όχι εικονογράφηση |
| Stripe | αργή, ξεθωριασμένη κίνηση· η κίνηση επιβεβαιώνει, δεν διακοσμεί | μόνο transform, σβήνει με μειωμένη κίνηση |
| Revolut | μεγάλα 3D στοιχεία που πλησιάζουν και απομακρύνονται | τηλέφωνο με βάθος και ισομετρική στοίβα που δένει στην κύλιση |
| Ramp, Mercury | απόδειξη στην πρώτη οθόνη, ένα κουμπί | δύο εγγυήσεις κάτω από το «Ξεκίνα» (ΕΕ, χωρίς δέσμευση) |
| Baselane, Landlord Studio | «λογιστική πρώτα»: τράπεζα, αποδείξεις, φορολογική αναφορά | ο φάκελος λογιστή και το Ε2 ως ενότητα, όχι υποσημείωση |
| TurboTenant | ο κύκλος του ενοικιαστή: αγγελία, αίτηση, πληρωμή, βλάβη | επιλογέας Ιδιοκτήτης / Ενοικιαστής / Διαχειριστής |
| Αναλύσεις 287 hero (SaaSFrame) | 53% δείχνουν το προϊόν· τίτλος, μία πρόταση, ένα ή δύο κουμπιά | το ίδιο σχήμα |
| r/SaaS, Indie Hackers | τι κάνεις, για ποιον, τι πατάω, μέσα στην πρώτη οθόνη· ένα κύριο κουμπί | ο επιλογέας απαντά στο «για ποιον» |
| NN/g (όπως παρατίθεται) | ~57% του χρόνου πάνω από την πρώτη οθόνη, ~74% στις δύο πρώτες | η πρώτη οθόνη έχει το τηλέφωνο και στο κινητό |

## Κανόνες που μπήκαν στη σελίδα

- Πλέγμα 8: κενά 8, 16, 24, 32, 48, 64, 72· γεμίσματα καρτών 16 ή 24.
- Μία κλίμακα: τίτλος ως 54, ενότητα ως 40, κάρτα 16, σώμα 16 ως 18, λεπτά 14, ετικέτες 12. Βάρη 400 ως 700.
- Πλάτος 1140 για όλη τη σελίδα, 480 για λίστες, 34em για παραγράφους.
- Ό,τι λέγεται «τρέχει» αντιστοιχεί σε κώδικα (λίστα στο `app/landingContent.ts`)· ό,τι δεν έχει ανοίξει λέει «Έρχεται».

## Πηγές

- SaaSFrame, SaaS landing pages 2026, 288 προϊόντα: https://www.saasframe.io/blog/saas-landing-page-statistics
- SaaSFrame, μοτίβο hero: https://www.saasframe.io/patterns/hero-section
- Indie Hackers, κοινά μοτίβα επιτυχημένων σελίδων: https://www.indiehackers.com/post/common-design-patterns-used-by-successful-saas-landing-pages-3ac5ce41c6
- Discury, συμπεράσματα από νήματα του r/SaaS: https://discury.io/playbook-saas-landing-page-conversion-tips-from-9-rsaas-threads-1179
- Lee Robinson, πώς σχεδιάζει η Stripe: https://archive.leerob.io/blog/how-stripe-designs-beautiful-websites
- Webstacks, 3D σε σελίδες SaaS: https://www.webstacks.com/blog/saas-3d-designs-illustrations-graphics
- Landlord Studio, σύγκριση με Baselane: https://www.landlordstudio.com/comparisons/baselane-vs-landlord-studio
- TurboTenant, λογισμικό για μικρούς ιδιοκτήτες: https://www.turbotenant.com/property-management-software/best-property-management-software-for-small-landlords/
- GitHub, awesome-landing-page: https://www.context-awesome.com/list/nordicgiant2/awesome-landing-page
