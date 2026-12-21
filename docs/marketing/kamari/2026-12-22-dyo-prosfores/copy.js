// Ολα τα ορατά κείμενα της ταινίας «Δύο προσφορές». Ποσά από το work/facts.json (facts.ts → mortgagePlan του
// lib/tools/stegastiko.ts). Η λέξη ανάμεσα σε * τονίζεται. Ο έλεγχος: qa-copy.ts (copyFails).
// Κοινό για τον περιηγητή (window.COPY) και για το Node (module.exports).
(function (root) {
  const COPY = (f) => ({
    caps: {
      c1: 'Δύο προσφορές στεγαστικού. *Σχεδόν* ίδιες;',
      c2: 'Ψάχνεις τι θα πληρώσεις *στην πράξη*.',
      c2b: 'Συνδέεσαι με τον λογαριασμό σου *Google*.',
      c4: `Η δόση διαφέρει μόνο *${f.monthlyDiff}* τον μήνα.`,
      c5: `Σε ${f.years} χρόνια όμως πληρώνεις *${f.interestDiff}* περισσότερους τόκους.`,
      c6: 'Δείξ’ το σε έναν φίλο. Κερδίζεις *μία θέση ακινήτου* για έναν μήνα.',
    },
    offer: 'Προσφορά',
    offerA: 'Α', offerB: 'Β',
    offerSub: `${f.amount} · ${f.years} χρόνια`,
    // Τα έγγραφα των προσφορών: ουδέτερη τράπεζα, μόνο οι αριθμοί του facts.json.
    docTitle: 'Προσφορά στεγαστικού δανείου',
    docBank: 'Τράπεζα',
    docRows: [['Ποσό δανείου', f.amount], ['Διάρκεια', `${f.years} έτη`], ['Τύπος επιτοκίου', 'Σταθερό']],
    docRate: 'Ονομαστικό επιτόκιο',
    docSign: 'Υπογραφή πελάτη',
    docFine: 'Η παρούσα προσφορά δεν αποτελεί έγκριση δανείου. Οι όροι οριστικοποιούνται με την υπογραφή της σύμβασης και την αξιολόγηση του φακέλου.',
    tabSearch: 'Νέα καρτέλα',
    urlSite: 'properwise.gr/ypologismos-stegastikou-daneiou',
    urlLogin: 'properwise.gr/login',
    urlApp: 'properwise.gr/dashboard',
    tabSite: 'Υπολογισμός στεγαστικού δανείου',
    tabLogin: 'Σύνδεση · PROPERWISE',
    tabApp: 'Δάνειο · PROPERWISE',
    suggest: 'Αναζήτηση',
    demoRates: 'Παράδειγμα, όχι τιμές αγοράς',
    demo: 'Δεδομένα επίδειξης',
    query: 'σύγκριση στεγαστικών δανείων',
    // Το αποτέλεσμα της αναζήτησης: ο τίτλος και η περιγραφή της ίδιας της σελίδας (publicMetadata του
    // /ypologismos-stegastikou-daneiou). Η μηχανή αναζήτησης είναι ουδέτερη, χωρίς σήμα.
    resUrl: 'properwise.gr › ypologismos-stegastikou-daneiou',
    resTitle: 'Υπολογισμός στεγαστικού δανείου 2026: δόση και τόκοι · PROPERWISE',
    resDesc: 'Δες αμέσως τη μηνιαία δόση με σταθερό ή κυμαινόμενο επιτόκιο, τους τόκους ανά έτος και πόσο δάνειο μπορείς να πάρεις με το εισόδημά σου. Χωρίς εγγραφή.',
    endTitle: 'Καλές Γιορτές.',
    endSub: 'Ανακάλυψε όλα όσα κάνει το PROPERWISE για το *ακίνητό* σου.',
    cta: 'properwise.gr',
  });
  if (typeof module !== 'undefined') module.exports = COPY; else root.COPY = COPY;
})(this);
