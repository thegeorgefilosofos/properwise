// Ολα τα ορατά κείμενα της ταινίας «Δύο προσφορές» (v5). Ποσά από το work/facts.json (facts.ts → mortgagePlan του
// lib/tools/stegastiko.ts)· η τιμή του πακέτου χωρίς συνδρομή από το freePlanPrice του lib/legal/billingWords.ts.
// Η λέξη ανάμεσα σε * τονίζεται. Ο έλεγχος: qa-copy.ts (copyFails).
// Κοινό για τον περιηγητή (window.COPY) και για το Node (module.exports).
(function (root) {
  const COPY = (f) => ({
    // Αγκίστρι: ο αριθμός πρώτα, πριν από κάθε οθόνη.
    hookA: `Δύο προσφορές στεγαστικού με ${f.gap} μονάδες διαφορά.`,
    hookN: f.interestDiff,
    hookB: `περισσότεροι τόκοι σε ${f.years} χρόνια.`,
    caps: {
      c1: `Η τράπεζα σου δείχνει τη δόση. Μόνο *${f.monthlyDiff}* τον μήνα;`,
      c2: 'Βάζεις το επιτόκιο *κάθε προσφοράς*.',
      c3: `Σε ${f.years} χρόνια: *${f.interestDiff}* περισσότεροι τόκοι.`,
      c4: 'Ο υπολογιστής ανοίγει *χωρίς εγγραφή*.',
    },
    offerA: 'Α', offerB: 'Β',
    offer: 'Προσφορά',
    // Τα έγγραφα των προσφορών: ουδέτερη τράπεζα, μόνο οι αριθμοί του facts.json.
    docTitle: 'Προσφορά στεγαστικού δανείου',
    docBank: 'Τράπεζα',
    docDept: 'Στεγαστική πίστη',
    docIntro: 'Σε συνέχεια της αίτησής σου σού στέλνουμε την ενδεικτική προσφορά για τη χρηματοδότηση της κατοικίας.',
    docRows: (rate) => [['Ποσό δανείου', f.amount], ['Διάρκεια', `${f.years} έτη`], ['Σταθερό επιτόκιο', rate], ['Δόσεις', 'Μηνιαίες, χρεολυτικές']],
    docMonthly: 'Μηνιαία δόση',
    docSign: 'Υπογραφή πελάτη',
    docSignBank: 'Για την τράπεζα',
    docValid: 'Η προσφορά ισχύει για περιορισμένο διάστημα. Για απορίες επικοινώνησε με το κατάστημά σου.',
    docFoot: 'Ενδεικτική προσφορά επίδειξης. Οχι πραγματική τράπεζα.',
    docFine: 'Η παρούσα προσφορά δεν αποτελεί έγκριση δανείου. Οι όροι οριστικοποιούνται με την υπογραφή της σύμβασης και την αξιολόγηση του φακέλου.',
    // Ο φυλλομετρητής: η δημόσια σελίδα, ο τίτλος της όπως τον δίνει η ίδια.
    urlSite: 'properwise.gr/ypologismos-stegastikou-daneiou',
    tabSite: 'Υπολογισμός στεγαστικού δανείου',
    // Η κάρτα της σύγκρισης.
    cmpTitle: `Σύνολο τόκων σε ${f.years} χρόνια`,
    cmpA: `Προσφορά Α · ${f.rateA}`, cmpB: `Προσφορά Β · ${f.rateB}`,
    cmpValA: f.interestA, cmpValB: f.interestB,
    cmpDiff: 'Διαφορά', cmpDiffVal: f.interestDiff,
    // Η κάρτα του κόστους: όνομα και τιμή του πακέτου από τον κώδικα χρέωσης.
    costTool: 'Υπολογιστής στεγαστικού',
    costToolLine: 'Χωρίς εγγραφή',
    costPlanLead: 'Για να κρατάς τις προσφορές σου',
    costPlan: f.freePlan ? `Πακέτο «${f.freePlan}»` : '',
    costPrice: f.freePrice ? f.freePrice.price : '',
    costLine: f.freePrice ? f.freePrice.line : '',
    demoRates: 'Παράδειγμα, όχι τιμές αγοράς',
    endTitle: 'Μέτρα πριν υπογράψεις.',
    endSub: 'Υπολογισμός στεγαστικού στο *properwise.gr*',
    cta: 'properwise.gr',
    endWish: 'Καλές Γιορτές',
  });
  if (typeof module !== 'undefined') module.exports = COPY; else root.COPY = COPY;
})(this);
