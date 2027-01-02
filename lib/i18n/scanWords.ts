// ═══════════════════════════════════════════════════════════════════════════
// Η ΦΟΡΜΑ ΤΗΣ ΣΑΡΩΣΗΣ ΣΤΑ ΑΓΓΛΙΚΑ
// ─────────────────────────────────────────────────────────────────────────
// Το σχήμα της φόρμας ζει στα ελληνικά (lib/billing/documents.ts: είδη, πεδία,
// κατηγορίες, σημειώσεις), όπως και οι ερωτήσεις πριν από την καταχώρηση
// (scanDoc.ts, parse.ts, duplicates.ts). Η αγγλική εφαρμογή έδειχνε το κουμπί
// στα αγγλικά και όλα τα πεδία στα ελληνικά (βρέθηκε 02/01/2027).
//
// Εδώ «ελληνική φράση → αγγλική». Ό,τι δεν ξέρει το λεξικό μένει όπως είναι:
// όνομα παρόχου, σημείωση, τιμή που έγραψε ο χρήστης. Η δοκιμή
// (scanWords.test.ts) περνά κάθε είδος εγγράφου και κάθε πεδίο από εδώ.
// Όροι από το docs/i18n/GLOSSARY-EN.md.
// ═══════════════════════════════════════════════════════════════════════════
const WORDS: Record<string, string> = {
  // ── Είδη (DOC_KINDS) ──
  'Λογαριασμοί και πληρωμές': 'Bills and payments',
  'Λογαριασμός ή τιμολόγιο': 'Bill or invoice',
  'Λογαριασμός': 'Bill',
  'Ρεύμα, νερό, αέριο, ίντερνετ, κοινόχρηστα, συντήρηση': 'Electricity, water, gas, internet, building charges, maintenance',
  'Απόδειξη πληρωμής': 'Payment receipt',
  'Εξόφληση λογαριασμού ή δαπάνης': 'A bill or expense that was paid',
  'Μίσθωση': 'Lease',
  'Μισθωτήριο': 'Lease',
  'Συμφωνητικό μίσθωσης': 'Rental agreement',
  'Είσπραξη ενοικίου': 'Rent received',
  'Κατάθεση ή απόδειξη από τον ενοικιαστή': 'A deposit or receipt from the tenant',
  'Ακίνητο': 'Property',
  'Τίτλος ιδιοκτησίας': 'Title deed',
  'Συμβόλαιο αγοράς, γονική παροχή, κληρονομιά': 'Purchase, parental gift or inheritance deed',
  'Ασφαλιστήριο': 'Insurance policy',
  'Ασφάλεια του ακινήτου': 'Insurance for the property',
  'ΠΕΑ': 'Energy certificate (PEA)',
  'Πιστοποιητικό ενεργειακής απόδοσης': 'Energy performance certificate',
  'Βεβαίωση ΑΜΑ': 'AMA certificate',
  'ΑΜΑ': 'AMA',
  'Μητρώο βραχυχρόνιας διαμονής': 'Short-term rental registry',
  'Φορολογικά': 'Tax',
  'Εκκαθαριστικό ΕΝΦΙΑ': 'ENFIA assessment',
  'ΕΝΦΙΑ': 'ENFIA',
  'Ε9': 'E9', 'Ε1': 'E1', 'Ε2': 'E2', 'Ε3': 'E3',
  'Δήλωση στοιχείων ακινήτων': 'Property declaration',
  'Δήλωση φορολογίας εισοδήματος': 'Income tax return',
  'Αναλυτική κατάσταση μισθωμάτων': 'Rental income statement',
  'Οικονομικά στοιχεία επιχείρησης': 'Business financial statement',
  'Εκκαθαριστικό φόρου εισοδήματος': 'Income tax assessment',
  'Φόρος εισοδήματος': 'Income tax',
  'Άλλο φορολογικό': 'Other tax document',
  'Φορολογικό': 'Tax document',
  'Βεβαίωση οφειλής, τέλη': 'Notice of debt, fees',
  'Άλλα': 'Other',
  'Κρατικό έγγραφο': 'Public document',
  'Πολεοδομία, άδειες, βεβαιώσεις': 'Planning office, permits, certificates',
  'Άλλο έγγραφο': 'Other document',
  'Έγγραφο': 'Document',
  // ── Ομάδες και πεδία (KIND_FORMS, DOC_FIELD_LABELS) ──
  'Τύπος εγγράφου': 'Document type',
  'Εκδότης': 'Issuer',
  'Πάροχος': 'Provider',
  'ΑΦΜ παρόχου': 'Provider’s AFM',
  'Ημερομηνία έκδοσης': 'Issue date',
  'Χρέωση': 'Charge',
  'Ποσό': 'Amount',
  'Λήξη πληρωμής': 'Due date',
  'Περίοδος από': 'Period from',
  'Περίοδος έως': 'Period to',
  'Κατηγορία': 'Category',
  'Χιλιοστά': 'Share of building costs',
  'Επανάληψη': 'Repeats',
  'Χώρα εκδότη': 'Issuer’s country',
  'ΑΦΜ ΦΠΑ εκδότη': 'Issuer’s VAT number',
  'Αριθμός παροχής': 'Supply number',
  'Κατανάλωση': 'Consumption',
  'Δικαιούχος': 'Paid to',
  'Ημερομηνία πληρωμής': 'Payment date',
  'ΑΦΜ δικαιούχου': 'Payee’s AFM',
  'Αφορά από': 'Covers from',
  'Αφορά έως': 'Covers to',
  'Ενοικιαστής': 'Tenant',
  'Ονοματεπώνυμο': 'Full name',
  'ΑΦΜ ενοικιαστή': 'Tenant’s AFM',
  'Ημέρα πληρωμής': 'Payment day',
  'Όροι μίσθωσης': 'Lease terms',
  'Μηνιαίο μίσθωμα': 'Monthly rent',
  'Εγγύηση': 'Deposit',
  'Έναρξη': 'Start',
  'Λήξη': 'End',
  'Ημερομηνία είσπραξης': 'Date received',
  'Αγορά': 'Purchase',
  'Ημερομηνία αγοράς': 'Purchase date',
  'Τίμημα': 'Purchase price',
  'Συμβολαιογράφος': 'Notary',
  'Αντικειμενική αξία': 'Objective value',
  'Η αξία ολόκληρου του ακινήτου, όχι του μεριδίου.': 'The value of the whole property, not of your share.',
  'ΑΤΑΚ': 'ATAK',
  'Τετραγωνικά': 'Square meters',
  'Έτος κατασκευής': 'Year built',
  'Ασφαλιστική': 'Insurance company',
  'Αριθμός συμβολαίου': 'Policy number',
  'Λήξη ασφάλισης': 'Insurance end date',
  'Ετήσιο ασφάλιστρο': 'Yearly premium',
  'Ενεργειακή κατηγορία': 'Energy class',
  'Αριθμός ΠΕΑ': 'Certificate number (PEA)',
  'Ακίνητο στο εκκαθαριστικό': 'Property on the assessment',
  'Ακίνητο στο Ε9': 'Property on form E9',
  'Έτος': 'Year',
  'Ποσό για αυτό το ακίνητο': 'Amount for this property',
  'Λήξη 1ης δόσης': '1st installment due',
  'Τ.μ. κύριων χώρων': 'Main area, m²',
  'Τ.μ. βοηθητικών': 'Auxiliary area, m²',
  'Όροφος': 'Floor',
  'Ημερομηνία υποβολής': 'Filing date',
  'Φορέας': 'Authority',
  'Τίτλος': 'Title',
  'Ημερομηνία': 'Date',
  'Σχετικό με': 'About',
  // ── Κατηγορίες λογαριασμού (BILL_CATEGORIES) και επανάληψη (PERIOD_LABEL) ──
  'Πάγια': 'Regular',
  'Ρεύμα': 'Electricity',
  'Νερό': 'Water',
  'Φυσικό αέριο': 'Natural gas',
  'Ίντερνετ και τηλεφωνία': 'Internet and phone',
  'Streaming και συνδρομές': 'Streaming and subscriptions',
  'Ασφάλεια': 'Insurance',
  'ΕΝΦΙΑ και φόροι': 'ENFIA and taxes',
  'Δημοτικά τέλη': 'Municipal fees',
  'Συναγερμός': 'Alarm',
  'Κοινόχρηστα': 'Building charges',
  'Συντήρηση': 'Maintenance',
  'Γενική συντήρηση': 'General maintenance',
  'Συντήρηση ανελκυστήρα': 'Elevator maintenance',
  'Καθαρισμός πισίνας': 'Pool cleaning',
  'Κηπουρός': 'Gardener',
  'Καθαριότητα': 'Cleaning',
  'Υδραυλικός': 'Plumber',
  'Ηλεκτρολόγος': 'Electrician',
  'Άλλο': 'Other',
  'Άλλη δαπάνη': 'Other expense',
  'Μηνιαία': 'Monthly',
  'Ανά δίμηνο': 'Every 2 months',
  'Ανά τρίμηνο': 'Every 3 months',
  'Ανά εξάμηνο': 'Every 6 months',
  'Ετήσια': 'Yearly',
  'Εφάπαξ': 'One-off',
  // ── Ράφια και φάκελοι (lib/archive/shelves.ts) ──
  'Φορολογικά έγγραφα': 'Tax documents',
  'Φόροι': 'Taxes',
  'Ασφάλιση': 'Insurance',
  'Εγγυήσεις': 'Warranties',
  'Φωτογραφίες': 'Photos',
  'Μισθωτήριο ή συμβόλαιο': 'Lease or contract',
  'Τεχνική έκθεση': 'Technical report',
  'Λογαριασμός ρεύματος': 'Electricity bill',
  'Λογαριασμός φυσικού αερίου': 'Natural gas bill',
  'Λογαριασμός νερού': 'Water bill',
  'Τηλέφωνο και ίντερνετ': 'Phone and internet',
  'Απεντόμωση και μυοκτονία': 'Pest control',
  'Καθαρισμός': 'Cleaning',
  'Συντήρηση πισίνας': 'Pool maintenance',
  'Εταιρεία ασφαλείας': 'Security company',
  // ── Πού μπαίνει (docTargets, scanDoc) ──
  'Λογαριασμοί': 'Bills',
  'Δαπάνες': 'Expenses',
  'Ημερολόγιο': 'Calendar',
  'Φάκελος ακινήτου': 'Property File',
  'Φάκελος': 'Folder',
  'Ενοικιαστές': 'Tenants',
  'Δόσεις ενοικίου': 'Rent installments',
  'Στοιχεία ακινήτου': 'Property details',
  'Στοιχεία ακινήτου (μόνο κενά)': 'Property details (empty fields only)',
  'Ημερολόγιο (1η δόση, αν το ακίνητο δεν νοικιάζεται)': 'Calendar (1st installment, if the property is not rented)',
  'Καταχώρηση σε:': 'Goes to:',
  'Λεπτομέρειες': 'Details',
  // ── Σημειώσεις, ενδείξεις, μηνύματα ──
  'Σημείωσε την είσπραξη στην καρτέλα Ενοικιαστές.': 'Mark the rent as received in Tenants.',
  'Συμπληρώνει μόνο ό,τι λείπει από το ακίνητο· δεν αλλάζει ό,τι έχεις γράψει.': 'It fills in only what is missing from the property. What you have written stays as it is.',
  'Το εκκαθαριστικό ΕΝΦΙΑ αφορά όλα τα ακίνητα του ΑΦΜ. Γράψε το ποσό που αναλογεί σε αυτό· το σύνολο μένει στο έγγραφο.': 'An ENFIA assessment covers every property of the AFM. Enter the amount for this one; the total stays on the document.',
  'Για σύγκριση με τα μισθώματα της εφαρμογής, το Ε2 ανεβαίνει και στη Λογιστική· μετά την καταχώρηση ανοίγει από εδώ με ένα πάτημα.': 'To compare it with the rents in the app, form E2 also goes to Accounting. It opens from here with one tap once filed.',
  'λείπει': 'missing',
  'άκυρο': 'not valid',
  'Διάλεξε τύπο': 'Choose a type',
  'Διάλεξε γραμμή': 'Choose a line',
  'Κανένα από αυτά': 'None of these',
  'Το ΑΦΜ δεν είναι σωστό. Έλεγξε τα ψηφία.': 'The AFM isn’t right. Check the digits.',
  'Ο ΑΤΑΚ δεν είναι σωστός. Έλεγξε τα ψηφία.': 'The ATAK isn’t right. Check the digits.',
  'Ο ΑΜΑ δεν είναι σωστός. Έλεγξε τα ψηφία.': 'The AMA isn’t right. Check the digits.',
  'Η περίοδος είναι ανάποδη: το «από» είναι μετά το «έως».': 'The period is reversed: “from” is after “to”.',
  'Διόρθωσέ τα ή άφησέ τα κενά· δεν θα αποθηκευτούν.': 'Correct them or leave them empty; they won’t be saved as they are.',
  'Διόρθωσέ το ή άφησέ το κενό· δεν θα αποθηκευτεί.': 'Correct it or leave it empty; it won’t be saved as it is.',
  'Απάντησε στην ερώτηση παραπάνω': 'Answer the question above',
  'Διαβάζω το έγγραφο…': 'Reading the document…',
  'Σημειώσεις': 'Notes',
  'Ό,τι άλλο γράφει το έγγραφο': 'Anything else on the document',
  'Όνομα πεδίου': 'Field name',
  'π.χ. αριθμός πρωτοκόλλου': 'e.g. reference number',
  'Τιμή': 'Value',
  'Αφαίρεση πεδίου': 'Remove field',
  'Πρόσθεσε πεδίο': 'Add a field',
  '/μήνα': '/month',
  'Πίσω στις επιλογές': 'Back to the options',
  'Στο ακίνητο': 'To property',
  'Καταχωρήθηκε 1 δαπάνη': '1 expense added',
  'Τις βλέπεις στις Δαπάνες και στον Προϋπολογισμό, στον μήνα της ημερομηνίας τους.': 'You will find them in Expenses and in the budget, in the month of their date.',
  'Εισαγωγή άλλου αρχείου': 'Import another file',
  // ── Μαζική από Ε9 ή ΕΝΦΙΑ (lib/myaade/route.ts) ──
  'Μαζική καταχώρηση': 'Add in bulk',
  'Καταχώρησε όλα': 'Add them all',
  'Το έγγραφο έχει τα ακίνητά σου': 'The document has your properties',
  'Βρέθηκε 1 ακίνητο': '1 property found',
  'Η μαζική καταχώρηση τα παίρνει όλα από το ίδιο αρχείο. Όσα έχεις ήδη τα ψάχνουμε με τον ΑΤΑΚ ή τη διεύθυνση και πριν γραφτεί κάτι τα βλέπεις σε λίστα.': 'They all come in from the same file. We look for the ones you already have by ATAK or address, and you see the list before anything is saved.',
  'Κράτα αντίγραφο στον Φάκελο': 'Keep a copy in the Property File',
  'Το αντίγραφο δεν αποθηκεύτηκε. Δοκίμασε ξανά ή κλείσε τον διακόπτη.': 'The copy wasn’t saved. Try again or turn the switch off.',
  'Αποθήκευση…': 'Saving…',
  // ── Ερωτήσεις πριν από την καταχώρηση ──
  'Μήπως το έχεις ήδη καταχωρήσει;': 'Have you already filed this?',
  'Καταχώρηση ούτως ή άλλως': 'File it anyway',
  'Ακύρωση': 'Cancel',
  'Ποιον λογαριασμό εξοφλεί αυτή η απόδειξη;': 'Which bill does this receipt pay?',
  'Ο λογαριασμός που βρήκα ταιριάζει μόνο στο ποσό. Να τον σημειώσω εξοφλημένο;': 'The bill I found matches only by amount. Should I mark it paid?',
  'Δεν επιλέγεται αυτόματα: αν εξοφληθεί ο λάθος, θα δεις πληρωμένο κάτι που χρωστάς.': 'It isn’t chosen automatically: with the wrong one, something you owe would show as paid.',
  'Κανέναν από αυτούς': 'None of these',
  'Θα καταχωρηθεί ως νέα, ξεχωριστή εγγραφή': 'It will be filed as a new, separate entry',
  'Το μισθωτήριο δεν ταιριάζει με τρέχοντα ενοικιαστή. Είναι κάποιος από αυτούς;': 'The lease doesn’t match a current tenant. Is it one of these?',
  'Δεν επιλέγεται αυτόματα: ένας δεύτερος ενοικιαστής κατά λάθος διπλασιάζει τις δόσεις κάθε μήνα.': 'It isn’t chosen automatically: a second tenant by mistake doubles the installments every month.',
  'Ενοικιαστής χωρίς όνομα': 'Tenant without a name',
  'Νέος ενοικιαστής': 'New tenant',
  'Θα προστεθεί χωρίς να κλείσει καμία τρέχουσα μίσθωση. Αν ο προηγούμενος έφυγε, σημείωσε την αποχώρησή του στους Ενοικιαστές.': 'Added without closing any current lease. If the previous tenant has left, record the move-out in Tenants.',
  'Το μισθωτήριο είναι νεότερο από αυτό που ισχύει. Να αλλάξουν οι όροι της μίσθωσης;': 'This lease is newer than the current one. Should the lease terms change?',
  'Δεν αλλάζουν αυτόματα: από το ενοίκιο και την έναρξη γεννιούνται οι δόσεις κάθε μήνα.': 'They don’t change automatically: the monthly installments come from the rent and the start date.',
  'Ναι, ισχύουν οι όροι του νέου μισθωτηρίου': 'Yes, the terms of the new lease apply',
  'Όχι, μένουν οι τρέχοντες όροι': 'No, the current terms stay',
  'Το μισθωτήριο μπαίνει στον Φάκελο και συμπληρώνει μόνο ό,τι λείπει.': 'The lease goes to the Property File and fills in only what is missing.',
  'Ίδια κατηγορία': 'Same category',
  'Ημερομηνία σε 5 ημέρες': 'Date within 5 days',
  'Ημερομηνία σε 25 ημέρες': 'Date within 25 days',
};

const day = (n: string) => `${n} ${n === '1' ? 'day' : 'days'}`;

/** Οι φράσεις με όνομα, ποσό ή πλήθος μέσα. */
const PHRASES: [RegExp, (...m: string[]) => string][] = [
  [/^Βρέθηκαν τουλάχιστον (\d+) ακίνητα$/, n => `At least ${n} properties found`],
  [/^Βρέθηκαν (\d+) ακίνητα$/, n => `${n} properties found`],
  [/^Καταχωρήθηκαν (\d+) δαπάνες$/, n => `${n} expenses added`],
  [/^Γραμμή (\d+)$/, n => `Line ${n}`],
  [/^ΑΤΑΚ (.+)$/, x => `ATAK ${x}`],
  [/^Βρήκα (\d+) εκκρεμείς λογαριασμούς (.+) που ταιριάζουν εξίσου\. Ποιον εξοφλεί αυτή η απόδειξη;$/, (n, a) => `I found ${n} open bills of ${a} that match equally. Which one does this receipt pay?`],
  [/^Το μισθωτήριο αφορά «(.+)»\. Είναι κάποιος από τους τρέχοντες ενοικιαστές;$/, w => `The lease is for “${w}”. Is that one of your current tenants?`],
  [/^Το μισθωτήριο του ενοικιαστή «(.+)» είναι νεότερο από αυτό που ισχύει\. Να αλλάξουν οι όροι της μίσθωσης;$/, w => `The lease of “${w}” is newer than the current one. Should the lease terms change?`],
  [/^(Ενοίκιο|Έναρξη) από (.*) σε (.*)$/, (k, a, b) => `${k === 'Ενοίκιο' ? 'Rent' : 'Start'} from ${a} to ${b}`],
  [/^(.+) τον μήνα$/, a => `${a} a month`],
  [/^από (\d.*)$/, d => `from ${d}`],
  [/^ΑΦΜ (.+)$/, x => `AFM ${x}`],
  [/^Ίδιο ποσό (.+)$/, a => `Same amount ${a}`],
  [/^Ποσό (.+) έναντι (.+) \(εντός ανοχής\)$/, (a, b) => `Amount ${a} against ${b} (within tolerance)`],
  [/^Ίδιο ΑΦΜ παρόχου (.+)$/, x => `Same provider AFM ${x}`],
  [/^Ίδιος πάροχος: (.+)$/, x => `Same provider: ${x}`],
  [/^Ίδια περίοδος (.+) έως (.+)$/, (a, b) => `Same period ${a} to ${b}`],
  [/^Επικάλυψη περιόδου (.+) έως (.+)$/, (a, b) => `Overlapping period ${a} to ${b}`],
];

/** Η ειδοποίηση διπλοεγγραφής (lib/expenses/duplicates.ts, duplicateNotice), που έρχεται ως ένα κείμενο. */
const DUPLICATE = /^(Υπάρχει ήδη|Μοιάζει με) (?:«(.+)»|δαπάνη) (?:που καταχωρήθηκε )?στις (.+?): (.+?)\.(?: Υπάρχουν ακόμη (\d+) παρόμοιες\.)? Αν είναι η ίδια δαπάνη, μην την καταχωρήσεις δεύτερη φορά\.$/;
const DUPLICATE_WHY: [RegExp, string][] = [
  [/Ο ίδιος λογαριασμός έχει ήδη εξοφληθεί/, 'the same bill has already been paid'],
  [/ίδιο ποσό/, 'same amount'], [/ίδια ημερομηνία/, 'same date'], [/ίδιος πάροχος/, 'same provider'],
  [/ίδια περιγραφή/, 'same description'], [/ίδια κατηγορία/, 'same category'],
];
const duplicateEn = (sure: string, what: string | undefined, date: string, why: string, more: string | undefined) => {
  const name = what ? `“${what}”` : 'an expense';
  const head = sure === 'Υπάρχει ήδη' ? `There is already ${name} on ${date}` : `It looks like ${name} filed on ${date}`;
  const reasons = DUPLICATE_WHY.reduce((s, [re, en]) => s.replace(re, en), why)
    .replace(/(\d+) ημέρ(?:α|ες) διαφορά/, (_, n: string) => `${day(n)} apart`);
  return `${head}: ${reasons}.${more ? ` ${more === '1' ? 'There is 1 more like it.' : `There are ${more} more like it.`}` : ''} If it is the same expense, don’t file it twice.`;
};

/** Μία φράση της φόρμας στα αγγλικά. Άγνωστη φράση μένει όπως είναι. */
export function scanWord(s: string): string {
  if (WORDS[s]) return WORDS[s];
  for (const [re, en] of PHRASES) {
    const m = re.exec(s);
    if (m) return en(...m.slice(1));
  }
  const d = DUPLICATE.exec(s);
  if (d) return duplicateEn(d[1], d[2], d[3], d[4], d[5]);
  // «ΑΤΑΚ 012… · 80 m²», «Όροφος 2 · 1998»: κομμάτι κομμάτι.
  if (s.includes(' · ')) return s.split(' · ').map(x => scanWord(x)).join(' · ');
  const floor = /^Όροφος (.+)$/.exec(s);
  if (floor) return `Floor ${floor[1]}`;
  const due = /^λήξη (.+)$/.exec(s);
  return due ? `due ${due[1]}` : s;
}

/** Μια επιλογή λίστας (είδος, κατηγορία, ράφι, γραμμή) με την ετικέτα, την ομάδα και την περιγραφή της. */
export const scanChoice = <C extends { label: string; header?: string; description?: string }>(c: C): C => ({
  ...c, label: scanWord(c.label),
  ...(c.header ? { header: scanWord(c.header) } : {}),
  ...(c.description ? { description: scanWord(c.description) } : {}),
});
