// Παράγεται από το scripts/machine-files.ts (app/og/shareCards.ts). Μην το γράφεις με το χέρι.
// Το ελέγχει το app/og/version.test.ts· για κάθε κάρτα το αποτύπωμα του περιεχομένου και το alt.
import type { ShareCard } from './shareCards';

export const SHARE_INDEX: Record<string, { d?: string; c?: Omit<ShareCard, 'year'>; alt: string }> = {
  "anaprosarmogi-enoikiou": {
    "d": "13ydhfs",
    "alt": "Πόσο γίνεται το ενοίκιο με την αναπροσαρμογή"
  },
  "en-electricity-tariffs": {
    "d": "1a88jz4",
    "alt": "Electricity tariffs in Greece, for your usage"
  },
  "en-enfia-calculator": {
    "d": "0q4357s",
    "alt": "Estimate ENFIA on your Greek property"
  },
  "en-excel-myaade-comparison": {
    "d": "0n9ahoy",
    "alt": "Excel, myAADE or PROPERWISE"
  },
  "en-for-accountants": {
    "d": "1yvx9yh",
    "alt": "Your clients’ rent and form E2, in Excel"
  },
  "en-form-e2-guide": {
    "d": "12wsw86",
    "alt": "Greek form E2, column by column"
  },
  "en-guide-airbnb-tax": {
    "d": "18rn0ov",
    "alt": "Airbnb tax in Greece in 2027"
  },
  "en-guide-building-charges": {
    "d": "04eww7w",
    "alt": "Building charges in Greece: who pays what"
  },
  "en-guide-deposit": {
    "d": "1kyskgq",
    "alt": "Rental deposit in Greece"
  },
  "en-guide-e9": {
    "d": "0a4f7qf",
    "alt": "Form E9: Greece’s property register for tax"
  },
  "en-guide-e9-correction": {
    "d": "1j1berk",
    "alt": "Correcting form E9: wrong floor area and past years"
  },
  "en-guide-enfia": {
    "d": "1m34lnl",
    "alt": "How ENFIA is calculated"
  },
  "en-guide-enfia-finalization": {
    "d": "1siizn5",
    "alt": "Finalizing the ENFIA certificate"
  },
  "en-guide-enfia-payment": {
    "d": "1n7yjw6",
    "alt": "ENFIA 2026: payment and installments"
  },
  "en-guide-handover-report": {
    "d": "0j8sbvy",
    "alt": "Handover report for a rental in Greece, with a template"
  },
  "en-guide-inheritance": {
    "d": "07hnvr2",
    "alt": "Inheriting property in Greece: tax, acceptance and deadlines"
  },
  "en-guide-lease-declaration": {
    "d": "0n1y3pn",
    "alt": "Declaring a lease in Greece on myAADE"
  },
  "en-guide-listing-to-lease": {
    "d": "1oi7bbx",
    "alt": "From listing to lease in Greece"
  },
  "en-guide-local-charge": {
    "d": "1u2am5x",
    "alt": "Greece’s Local Development Charge from 2027"
  },
  "en-guide-net-yield": {
    "d": "0f1vftw",
    "alt": "Net rental yield in Greece"
  },
  "en-guide-non-eu-transfer-tax": {
    "d": "08lhub6",
    "alt": "Higher transfer tax for buyers resident outside the EU/EEA"
  },
  "en-guide-owning-from-abroad": {
    "d": "00y2ox1",
    "alt": "Owning property in Greece from abroad"
  },
  "en-guide-parental-gift": {
    "d": "1dci3s6",
    "alt": "Gifting property to your children in Greece"
  },
  "en-guide-renovation-credit": {
    "d": "197jvnc",
    "alt": "Greek renovation tax credit"
  },
  "en-guide-rent-bank": {
    "d": "0mo3w6s",
    "alt": "Rent through a bank in Greece"
  },
  "en-guide-rent-cap": {
    "d": "0k7xmi9",
    "alt": "The cap on commercial rent increases"
  },
  "en-guide-rent-rebate": {
    "d": "1cnmbip",
    "alt": "Greece’s annual rent rebate for tenants"
  },
  "en-guide-rent-receipt": {
    "d": "05rl808",
    "alt": "Rent receipts in Greece, with a template"
  },
  "en-guide-rental-income-tax": {
    "d": "05kfv4s",
    "alt": "Greek rental income tax in 2026"
  },
  "en-guide-repairs": {
    "d": "0rxd32k",
    "alt": "Something broke in your rental in Greece: who pays?"
  },
  "en-guide-spiti-mou-3": {
    "d": "0ppnp1c",
    "alt": "Spiti mou III: what changes"
  },
  "en-guide-str-registry": {
    "d": "1imzypk",
    "alt": "Short-term rental registry (AMA) in Greece"
  },
  "en-guide-tax-calendar": {
    "d": "1u5rski",
    "alt": "Greek property tax calendar"
  },
  "en-guide-tenant-not-paying": {
    "d": "0o06hsq",
    "alt": "Your tenant in Greece is not paying: step by step"
  },
  "en-guide-zone-price": {
    "d": "1msj49w",
    "alt": "Zone price and objective value in Greece"
  },
  "en-guides": {
    "d": "0kpulo2",
    "alt": "Greek property tax and costs, in plain English"
  },
  "en-home": {
    "c": {
      "kind": "page",
      "over": "",
      "title": "Property paperwork, taxes and rent, kept in order.",
      "chips": [],
      "path": "/en",
      "home": "en"
    },
    "alt": "PROPERWISE: Property paperwork, taxes and rent, kept in order."
  },
  "en-methodology": {
    "d": "147fq6h",
    "alt": "Where every number on PROPERWISE comes from"
  },
  "en-mortgage-calculator": {
    "d": "0dznavg",
    "alt": "Mortgage payment and how much you can borrow"
  },
  "en-pricing": {
    "d": "1wal9zc",
    "alt": "What each plan includes"
  },
  "en-property-purchase-costs": {
    "d": "1icr99h",
    "alt": "What it costs to buy a property in Greece"
  },
  "en-renovation-tax-credit-calculator": {
    "d": "09pye0z",
    "alt": "Greek tax credit for renovation"
  },
  "en-rent-increase-calculator": {
    "d": "04pj73y",
    "alt": "Rent increase in Greece, by the lease clause"
  },
  "en-rental-income-tax-calculator": {
    "d": "0ncaxi9",
    "alt": "Tax on your rental income in Greece"
  },
  "en-rental-yield-calculator": {
    "d": "1fqxcm4",
    "alt": "Net rental yield on a Greek property"
  },
  "en-short-term-vs-long-term-rental": {
    "d": "1g913a7",
    "alt": "Short-term or long-term rental in Greece"
  },
  "en-spiti-mou-3": {
    "d": "0voj3xa",
    "alt": "Do I qualify for Spiti mou III?"
  },
  "en-tax-deadlines": {
    "d": "0ll4j9y",
    "alt": "Tax deadlines for property owners in Greece"
  },
  "en-tools": {
    "d": "0t6plpa",
    "alt": "Calculators for property owners in Greece"
  },
  "en-topic-enfia-property-tax": {
    "d": "09mbkqp",
    "alt": "ENFIA in Greece: calculation, installments and deadlines"
  },
  "en-topic-greek-rental-income-tax": {
    "d": "0ils1iw",
    "alt": "Tax on rent in Greece 2026: rates, deduction and form E2"
  },
  "en-topic-renting-a-home-in-greece": {
    "d": "16mfw5p",
    "alt": "Renting a home in Greece: increases, rebate and electricity"
  },
  "en-topic-short-term-rental-greece": {
    "d": "0sks4k8",
    "alt": "Short-term rental in Greece: AMA number, fees and tax"
  },
  "en-trust": {
    "d": "07gaoar",
    "alt": "Who we are and where your data goes"
  },
  "ergaleia": {
    "d": "1fxywkg",
    "alt": "Υπολογισμοί για ιδιοκτήτες ακινήτων, χωρίς εγγραφή"
  },
  "exoda-agoras-akinitou": {
    "d": "128i42i",
    "alt": "Το κόστος πάνω από την τιμή του ακινήτου"
  },
  "kathari-apodosi": {
    "d": "0ju6sfr",
    "alt": "Πόσο αποδίδει πραγματικά ένα ακίνητο"
  },
  "logistes": {
    "d": "0yd9rms",
    "alt": "Ενοίκια και Ε2 των πελατών σε Excel"
  },
  "methodologia": {
    "d": "1c2jb2w",
    "alt": "Από πού βγαίνει κάθε αριθμός του PROPERWISE"
  },
  "odigos": {
    "d": "1cqread",
    "alt": "Οδηγοί για ιδιοκτήτες ακινήτων: φόροι, ενοίκια, στέγαση"
  },
  "odigos-airbnb-takk-2026": {
    "d": "1vpboxy",
    "alt": "Φορολογία Airbnb 2027"
  },
  "odigos-akinito-stin-ellada-apo-to-exoteriko": {
    "d": "0qab6pk",
    "alt": "Κάτοικος εξωτερικού με ακίνητο στην Ελλάδα"
  },
  "odigos-apo-tin-aggelia-sto-misthotirio": {
    "d": "1thtit7",
    "alt": "Από την αγγελία στο μισθωτήριο: τα βήματα με τη σειρά"
  },
  "odigos-apodeixi-enoikiou": {
    "d": "0rfmw7c",
    "alt": "Απόδειξη ενοικίου: πότε χρειάζεται, τι γράφει και υπόδειγμα"
  },
  "odigos-dilosi-misthosis-taxisnet": {
    "d": "10di0zl",
    "alt": "Δήλωση μίσθωσης στο myAADE (Taxisnet): προθεσμία, αλλαγή και λύση"
  },
  "odigos-diorthosi-e9": {
    "d": "1tl1m85",
    "alt": "Διόρθωση Ε9: λάθος τετραγωνικά, ΕΝΦΙΑ και έτη 2014–2026 χωρίς πρόστιμα"
  },
  "odigos-e9-dilosi-stoixeion-akiniton": {
    "d": "1fmr1lb",
    "alt": "Ε9: τι είναι, πότε υποβάλλεται και πώς διορθώνεται"
  },
  "odigos-eggyisi-enoikiou": {
    "d": "1wnq66p",
    "alt": "Εγγύηση ενοικίου: πόση είναι και πότε επιστρέφεται"
  },
  "odigos-ekptosi-forou-anakainisis": {
    "d": "0yplb01",
    "alt": "Έκπτωση φόρου για ανακαίνιση"
  },
  "odigos-enfia-2026-pliromi-doseis-pistopoiitiko": {
    "d": "1lm67ci",
    "alt": "ΕΝΦΙΑ 2026: πληρωμή, δόσεις και πιστοποιητικό"
  },
  "odigos-enoikio-meso-trapezas": {
    "d": "0vriamv",
    "alt": "Ενοίκιο μέσω τράπεζας"
  },
  "odigos-epistrofi-enoikiou": {
    "d": "0q8u7xo",
    "alt": "Επιστροφή ενοικίου: ποιος τη δικαιούται, πότε και πόση"
  },
  "odigos-forologia-enoikion-2026": {
    "d": "19jsiig",
    "alt": "Φορολογία ενοικίων 2026"
  },
  "odigos-forologikes-prothesmies-idioktiton": {
    "d": "0dffh5p",
    "alt": "Φορολογικές προθεσμίες ιδιοκτήτη"
  },
  "odigos-foros-metavivasis-agorastes-ektos-ee-2027": {
    "d": "0u16etf",
    "alt": "Φόρος μεταβίβασης για αγοραστές εκτός ΕΕ"
  },
  "odigos-goniki-paroxi-akinitou": {
    "d": "1l9vuwi",
    "alt": "Γονική παροχή ακινήτου: φόρος, αφορολόγητο και διαδικασία"
  },
  "odigos-kathari-apodosi-akinitou": {
    "d": "0y2fmbn",
    "alt": "Καθαρή απόδοση ακινήτου"
  },
  "odigos-klironomia-akinitou": {
    "d": "0tbu4v8",
    "alt": "Κληρονομιά ακινήτου: φόρος, αποδοχή και προθεσμίες"
  },
  "odigos-koinoxrista-polykatoikias": {
    "d": "1objlas",
    "alt": "Κοινόχρηστα: ποιος πληρώνει τι"
  },
  "odigos-o-enoikiastis-den-plironei": {
    "d": "140we0l",
    "alt": "Ο ενοικιαστής δεν πληρώνει: τι κάνεις βήμα βήμα"
  },
  "odigos-oristikopoiisi-enfia": {
    "d": "1e0p1d4",
    "alt": "Οριστικοποίηση ΕΝΦΙΑ: τι είναι, ποιος την κάνει και πότε"
  },
  "odigos-plafon-3-emporikes-misthoseis-2026": {
    "d": "0est8x7",
    "alt": "Πλαφόν 3% στις επαγγελματικές μισθώσεις 2026 και 2027"
  },
  "odigos-poios-plironei-episkevi": {
    "d": "12scsz7",
    "alt": "Χάλασε κάτι στο ενοικιαζόμενο. Ποιος πληρώνει;"
  },
  "odigos-pos-ypologizetai-o-enfia": {
    "d": "12eeyz9",
    "alt": "Πώς υπολογίζεται ο ΕΝΦΙΑ"
  },
  "odigos-protokollo-paradosis-paralavis-misthiou": {
    "d": "0vue06u",
    "alt": "Πρωτόκολλο παράδοσης και παραλαβής μισθίου, με υπόδειγμα"
  },
  "odigos-spiti-mou-3-ti-allazei": {
    "d": "03cmmfd",
    "alt": "Σπίτι μου ΙΙΙ: τι ίσχυε και τι αλλάζει"
  },
  "odigos-telos-topikis-anaptyxis": {
    "d": "02ok43j",
    "alt": "Τέλος Τοπικής Ανάπτυξης: ποιος το πληρώνει και πόσο"
  },
  "odigos-timi-zonis-antikeimeniki-axia": {
    "d": "1as5fyw",
    "alt": "Τιμή ζώνης και αντικειμενική αξία: πώς τη βρίσκω"
  },
  "odigos-vraxyxronia-ama-prodiagrafes-2026": {
    "d": "05t6ccf",
    "alt": "Βραχυχρόνια μίσθωση 2027: ΑΜΑ, αναστολή και προδιαγραφές"
  },
  "paketa": {
    "d": "1cte3qs",
    "alt": "Τι περιλαμβάνει κάθε πακέτο"
  },
  "prothesmies": {
    "d": "0folx2h",
    "alt": "Οι προθεσμίες του ιδιοκτήτη, μήνα μήνα"
  },
  "spiti-mou-3": {
    "d": "115z3kz",
    "alt": "Δικαιούμαι το Σπίτι μου ΙΙΙ;"
  },
  "sygkrisi-excel-myaade": {
    "d": "0c4jgwf",
    "alt": "Excel, myAADE ή PROPERWISE"
  },
  "sygkrisi-timologion-revmatos": {
    "d": "1xoienq",
    "alt": "Τι θα πλήρωνες με κάθε τιμολόγιο ρεύματος"
  },
  "symplirosi-e2": {
    "d": "025d0nj",
    "alt": "Ε2: τι γράφεται σε κάθε στήλη"
  },
  "thema-enfia": {
    "d": "0et342b",
    "alt": "ΕΝΦΙΑ: υπολογισμός, δόσεις, πιστοποιητικό, προθεσμίες"
  },
  "thema-enoikiastes": {
    "d": "0xgiwan",
    "alt": "Για ενοικιαστές: αύξηση ενοικίου, επιστροφή, ρεύμα"
  },
  "thema-forologia-enoikion": {
    "d": "1vwcfla",
    "alt": "Φορολογία ενοικίων 2026: κλίμακα, έκπτωση και Ε2"
  },
  "thema-vraxyxronia-misthosi": {
    "d": "1h7kknx",
    "alt": "Βραχυχρόνια μίσθωση: ΑΜΑ, τέλος ανθεκτικότητας, φόρος"
  },
  "trust": {
    "d": "0ap5f8p",
    "alt": "Ποιοι είμαστε και τι γίνεται με τα δεδομένα"
  },
  "vraxyxronia-i-makroxronia": {
    "d": "0hf4v76",
    "alt": "Βραχυχρόνια ή μακροχρόνια;"
  },
  "ypologismos-ekptosis-anakainisis": {
    "d": "1vk93s2",
    "alt": "Πόσο μειώνεται ο φόρος για ανακαίνιση"
  },
  "ypologismos-enfia": {
    "d": "01dqke6",
    "alt": "Υπολογισμός του ΕΝΦΙΑ ανά ακίνητο"
  },
  "ypologismos-forou-enoikion": {
    "d": "1jmijir",
    "alt": "Ο φόρος των ενοικίων, κλιμάκιο προς κλιμάκιο"
  },
  "ypologismos-stegastikou-daneiou": {
    "d": "14iguh0",
    "alt": "Πόση δόση και πόσο στεγαστικό δάνειο"
  }
};
