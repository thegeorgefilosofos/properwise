// Τα κείμενα των τεσσάρων stories της «Δύο προσφορές». Ποσά από το work/facts.json (mortgagePlan του
// lib/tools/stegastiko.ts), όπως η ταινία. Η λέξη ανάμεσα σε * τονίζεται. Ελεγχος: qa-stories.ts (copyFails).
// Δουλεύουν χωρίς αυτοκόλλητα: η ερώτηση απαντιέται στο επόμενο story, η διεύθυνση γράφεται στο τελευταίο.
(function (root) {
  const STORIES = (f) => [
    { // 1 · Η ερώτηση: ο θεατής μαντεύει πριν δει την απάντηση.
      kicker: `Στεγαστικό ${f.amount.replace(',00', '')} · ${f.years} χρόνια`,
      title: 'Δύο προσφορές.\nΜόλις *' + f.gap + '%* διαφορά.',
      offers: [['Επιτόκιο Α', f.rateA], ['Επιτόκιο Β', f.rateB]],
      ask: 'Πόσους επιπλέον τόκους\nθα πληρώσεις;',
      hint: 'Μάντεψε. Η απάντηση στο επόμενο.',
    },
    { // 2 · Η απάντηση.
      kicker: `Η απάντηση · σε ${f.years} χρόνια`,
      number: f.interestDiff,
      numberLine: 'επιπλέον τόκοι.',
      barsTitle: 'Σύνολο τόκων',
      bars: [['Προσφορά Α · ' + f.rateA, f.interestA], ['Προσφορά Β · ' + f.rateB, f.interestB]],
      extra: '+' + f.interestDiff,
      foot: `Η δόση διαφέρει μόνο *${f.monthlyDiff}* τον μήνα.`,
    },
    { // 3 · Πώς το βλέπεις για τις δικές σου προσφορές.
      kicker: 'Για τις δικές σου προσφορές',
      title: 'Μην κοιτάς μόνο\nτη δόση.',
      url: 'properwise.gr/ypologismos-stegastikou-daneiou',
      steps: ['Βάλε ποσό και διάρκεια.', 'Συμπλήρωσε το επιτόκιο *κάθε προσφοράς*.', 'Δες τη διαφορά *σε τόκους*.'],
      foot: 'Ο υπολογιστής ανοίγει *χωρίς εγγραφή*.',
    },
    { // 4 · Η προτροπή και η ευχή.
      title: 'Σύγκρινε τις προσφορές σου\nπριν υπογράψεις.',
      sub: 'Ο υπολογιστής στεγαστικού του *PROPERWISE*.',
      cta: 'properwise.gr',
      ctaLine: 'Χωρίς εγγραφή.',
      wishT: 'Καλές Γιορτές',
      wishS: 'σε εσένα και τους αγαπημένους σου.',
      wishW: 'Χρόνια Πολλά',
    },
  ];
  STORIES.demo = 'Δεδομένα επίδειξης';
  if (typeof module !== 'undefined') module.exports = STORIES; else root.STORIES = STORIES;
})(this);
