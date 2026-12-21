'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΟΔΗΓΟΣ ΔΑΝΕΙΟΥ: ΠΩΣ ΔΟΥΛΕΥΕΙ, ΤΙ ΧΡΕΙΑΖΕΤΑΙ, ΤΙ ΠΡΟΣΕΧΕΙΣ
// ═══════════════════════════════════════════════════════════════════════════
import { fp, fe, fpRate } from '@/lib/core/format'
import { DSTI_LIMIT } from '@/lib/loans/dstiLimit'
import { AADE_HOME } from '@/lib/tax/aade'
import { T, fixedCols, Btn } from '@/components/Theme'
import { greekWhen, seriesPage, ECB_SERIES } from '@/lib/market/ecb'
import { LOAN_TYPES, rateRange, GLOSSARY, EURIBOR_HISTORY, SERVICERS_GUIDE, fmtPct, loanTaxNote } from '../TabLoanData'
import { hy } from '@/components/Hyphen'
import { athensToday } from '@/lib/core/time'
import { SPITI_MOU, SPITI_MOU_FUNDING, spitiMouIncomeLimit, spitiMouOpen, spitiMouClosedLine } from '@/lib/loans/recommend'
import Glossary from '../Glossary'
import { InfoDot, InfoChip } from '../UIComponents'
import { labelStyle } from '../LoanShared'
import { LensPanel, MiniSection, CatRow, InlineLink, LinkCard, EuriborArea } from './Bits'
import type { LoanProps, LoanState } from './useLoan'
import { ANAK_HREF } from '@/lib/accounting/anakainisi2026'
import type { PlanId } from '@/lib/billing/plans'
import ProstasiaEntry from '../prostasia/ProstasiaEntry'
import { useAppEn } from '@/lib/i18n/appEn'

export function LoanGuide({ advType, openCalcDocs, market, profile, plan = 'free', userId }: Pick<LoanProps & LoanState, 'advType' | 'openCalcDocs' | 'market' | 'profile'> & { plan?: PlanId; userId: string }) {
  const LN = useAppEn('loan');
  // Οι δύο γραμμές των ειδικών κατηγοριών έλεγαν «το μισό δάνειο άτοκο» και
  // «+50% επιδότηση επιτοκίου» τέσσερις μήνες μετά το κλείσιμο των αιτήσεων,
  // ενώ τρεις ενότητες πιο πάνω ο ίδιος οδηγός έγραφε ότι το πρόγραμμα έκλεισε.
  const today = athensToday()
  const spitiClosed = LN ? LN.spitiClosedLine : spitiMouClosedLine(today)
  return (
    <LensPanel title={LN ? LN.loanGuide : 'Οδηγός δανείου'} subtitle={LN ? LN.howTheMarketWorks : 'Πώς λειτουργεί η αγορά, τι ζητά η τράπεζα και πού βρίσκεις την πηγή'}>
      <div style={{display:'flex',flexDirection:'column',gap:12}}>
        {/* Ο οδηγός του τύπου δανείου καθόταν ΜΕΣΑ στην ανάλυση, με τίτλο
            «Οδηγός, …» — δηλαδή ένα πάνελ ονόματι «Οδηγός» μέσα σε φακό που
            δεν λεγόταν έτσι, ενώ ο φακός «Οδηγός» υπάρχει. Είναι αναφορά, όχι
            ανάγνωση του σεναρίου σου: τυπικό επιτόκιο αγοράς, ανώτατο δάνειο
            προς αξία, φορολογικά και δικαιολογητικά. Πρώτο εδώ, γιατί είναι
            το μόνο κομμάτι της γνώσης που αλλάζει με τον τύπο του δανείου. */}
        {/* ═══ Ο ΟΔΗΓΟΣ ΤΟΥ ΤΥΠΟΥ ΔΑΝΕΙΟΥ ═══════════════════════════════
            ΤΡΙΑ ΙΔΙΑ ΚΟΥΤΙΑ ΓΙΑ ΤΡΕΙΣ ΔΙΑΦΟΡΕΤΙΚΕΣ ΔΟΥΛΕΙΕΣ. Δύο αριθμοί
            και μια νομική σημείωση φορούσαν το ίδιο ακριβώς πλαίσιο, το
            ίδιο φόντο και την ίδια ακτίνα: η κάρτα διαβαζόταν ως τρία
            όμοια πράγματα, ενώ είναι μια αγορά, ένα όριο και ένας φόρος.
            Τώρα είναι ΜΙΑ κατάσταση στοιχείων — ετικέτα πάνω, τιμή κάτω,
            λεπτή γραμμή ανάμεσα. Το πλαίσιο φεύγει, η ιεραρχία μένει.

            ΚΑΙ Η ΠΑΡΑΠΟΜΠΗ ΗΤΑΝ ΚΕΙΜΕΝΟ. Η τελευταία γραμμή έλεγε πού
            βρίσκονται τα δικαιολογητικά· δεν πήγαινε εκεί. Τώρα ανοίγει
            τον φακό «Πίνακας και έγγραφα» του Υπολογιστή και κυλά ως εκεί
            και ο τίτλος του κουμπιού είναι το όνομα του προορισμού. ═══ */}
        {(()=>{ const info=LOAN_TYPES[advType]; const facts=[
          {k:(LN ? LN.typicalMarketRate : 'Τυπικό επιτόκιο αγοράς'),v:LN ? LN.rateRange(fp(info.rate_from), fp(info.rate_to)) : rateRange(info)},
          {k:(LN ? LN.loanToValueUp : 'Δάνειο προς αξία έως'),  v:fp(info.typical_ltv)},
        ]; return (
          <MiniSection title={LN ? LN.loanTypes[advType] ?? info.label : info.label} meta={<span style={{fontSize:12,color:'var(--text-tertiary)',fontFamily: T.font.sans,whiteSpace:'nowrap' as const}}>{info.docs.length}{LN ? LN.documents : ' δικαιολογητικά'}</span>}>
            <p className="po-prose po-just" lang={LN ? 'el' : undefined} title={LN ? LN.dataGreek : undefined} style={{fontSize: 'var(--fs-base)',color:'var(--text-secondary)',fontFamily: T.font.sans,margin:'0 0 4px'}}>{hy(<>{info.desc}. {info.notes}.</>)}</p>
            {/* Ευέλικτη ροή, όχι πλέγμα auto-fit: σε φαρδιά κάρτα το auto-fit
                θα άνοιγε τρίτη κενή στήλη και η γραμμή θα σταματούσε στη μέση. */}
            <div style={{display:'flex',flexWrap:'wrap'}}>
              {facts.map(f=>(
                <div key={f.k} style={{flex:'1 1 190px',minWidth:0,padding:'13px 22px 13px 0',borderTop:'1px solid var(--border-subtle)'}}>
                  <div style={{...labelStyle,marginBottom:6}}>{f.k}</div>
                  <div style={{fontSize:18,fontWeight:600,color:'var(--text-primary)',fontFamily: T.font.num,fontVariantNumeric:'tabular-nums',letterSpacing:'-0.02em'}}>{f.v}</div>
                </div>
              ))}
              <div style={{flex:'1 1 100%',padding:'13px 0 15px',borderTop:'1px solid var(--border-subtle)'}}>
                <div style={{...labelStyle,marginBottom:6}}>{LN ? LN.taxAndLegal : 'Φορολογικά και νομικά'}</div>
                <p lang={LN ? 'el' : undefined} style={{fontSize: 'var(--fs-base)',color:'var(--text-secondary)',lineHeight:1.55,fontFamily: T.font.sans}}>{loanTaxNote(advType)}</p>
              </div>
            </div>
            <Btn variant="secondary" onClick={openCalcDocs}>
              {LN ? LN.requiredDocuments : 'Απαραίτητα έγγραφα'}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
            </Btn>
          </MiniSection>
        ); })()}
        {/* Ο ΠΑΡΑΓΡΑΦΟΣ ΠΟΥ ΕΔΕΙΧΝΕ ΤΟ ΑΜΕΣΩΣ ΑΠΟ ΚΑΤΩ ΕΦΥΓΕ. Ελεγε «Δες πρώτα
            "Πώς λειτουργεί" και "Γιατί απορρίπτεται μια αίτηση"» — δύο τίτλους
            που ο αναγνώστης είχε ήδη μπροστά του, στη σειρά που τους ανέφερε.
            Και η επιφύλαξη «όχι νομική συμβουλή» γραφόταν ήδη στο τέλος της
            Στρατηγικής. Οδηγίες ανάγνωσης για μια λίστα δέκα σειρών είναι
            θόρυβος· η σειρά των τίτλων είναι η οδηγία. */}
        <MiniSection title={LN ? LN.howAMortgageWorks : 'Πώς λειτουργεί ένα στεγαστικό δάνειο στην Ελλάδα'}>
          {[
            {step:1,title:(LN ? LN.preliminaryCheckAndPreparation : 'Προεπιλογή και προετοιμασία'),time:(LN ? LN.n1To2Weeks : '1 έως 2 εβδομάδες'),desc:(LN ? LN.workOutWhatYou : 'Υπολόγισε πόσο αντέχεις και μάζεψε τα οικονομικά στοιχεία πριν μιλήσεις σε τράπεζα. Το «Σπίτι μου ΙΙ» έκλεισε για νέες αιτήσεις στις 31/05/2026.'),tip:(LN ? LN.startFromTheInstalment : 'Ξεκίνα από τη δόση που αντέχεις, όχι από το ποσό που θέλεις: η τράπεζα κρίνει με τον δείκτη δόσης προς εισόδημα.'),warning:(LN ? LN.debtsToTheTax : 'Οι οφειλές σε ΔΟΥ ή ΕΦΚΑ δεν μπλοκάρουν αυτόματα την έγκριση. Η ενημερότητα ζητείται στο συμβόλαιο, κυρίως από τον πωλητή και εκδίδεται ακόμη και με οφειλές με παρακράτηση από το τίμημα.'),url:null},
            {step:2,title:(LN ? LN.gatheringDocuments : 'Συλλογή εγγράφων'),time:(LN ? LN.n1To3Weeks : '1 έως 3 εβδομάδες'),desc:(LN ? LN.taxAssessments3Months : 'Εκκαθαριστικά, μισθοδοτικές 3 μηνών, Ε9, πιστοποιητικό οικογενειακής κατάστασης. Ελεύθεροι επαγγελματίες: φορολογικές 2 ετών.'),tip:(LN ? LN.askForEveryDocument : 'Ζήτησε κάθε έγγραφο εκ των προτέρων· η τράπεζα συχνά ζητά επιπλέον κατά τη διαδικασία.'),warning:(LN ? LN.downloadE1AndE9 : 'Κατέβασε τα Ε1 και Ε9 από την ΑΑΔΕ και βεβαιώσου ότι είναι ενημερωμένα.'),url:null},
            {step:3,title:(LN ? LN.applicationToTheBank : 'Αίτηση στην τράπεζα'),time:(LN ? LN.n1Day : '1 ημέρα'),desc:(LN ? LN.applyAtTwoOr : 'Κατάθεσε αίτηση σε δύο ή τρεις τράπεζες και σύγκρινε γραπτές προσφορές, όχι προφορικές.'),tip:(LN ? LN.askForTheEuropean : 'Ζήτησε το τυποποιημένο ευρωπαϊκό δελτίο πληροφοριών (ΕΣΔΠ, ESIS) γραπτώς. Ο ν. 4438/2016 προβλέπει προθεσμία μελέτης ανάμεσα στη δεσμευτική προσφορά και την υπογραφή: μη δεσμευτείς αυθημερόν.'),warning:(LN ? LN.donTSignAnything : 'Μην υπογράφεις τίποτα την πρώτη μέρα. Μελέτησε το τυποποιημένο ευρωπαϊκό δελτίο πληροφοριών (ESIS).'),url:'https://www.bankofgreece.gr'},
            {step:4,title:(LN ? LN.propertyValuationAndLegal : 'Εκτίμηση ακινήτου και νομικός έλεγχος'),time:(LN ? LN.n1To3Weeks : '1 έως 3 εβδομάδες'),desc:(LN ? LN.aCertifiedValuerRics : 'Πιστοποιημένος εκτιμητής (RICS ή ΤΕΕ) αξιολογεί το ακίνητο. Νομικός έλεγχος τίτλων στο Κτηματολόγιο.'),tip:(LN ? LN.ifTheValuationIs : 'Αν η εκτίμηση είναι χαμηλότερη από την τιμή αγοράς, το δάνειο προς αξία υπολογίζεται επί αυτής και ίσως χρειαστείς επιπλέον κεφάλαια.'),warning:(LN ? LN.unauthorisedWorksEnclosedSemi : 'Αυθαίρετα (κλεισμένοι ημιυπαίθριοι, αλλαγές χωρίς άδεια) εμποδίζουν τη μεταβίβαση: ο ν. 4495/2017 απαιτεί βεβαίωση μηχανικού επί ποινή ακυρότητας. Δεν είναι οριστικό εμπόδιο: τακτοποιούνται πρώτα. Ζήτησε τεχνικό έλεγχο.'),url:'https://www.ktimatologio.gr'},
            {step:5,title:(LN ? LN.loanApproval : 'Έγκριση δανείου'),time:(LN ? LN.n3To10Working : '3 έως 10 εργάσιμες'),desc:(LN ? LN.theBankAssessesIncome : 'Η τράπεζα αξιολογεί εισόδημα, Τειρεσία, εκτίμηση και νομικά. Η διάρκεια ισχύος της έγκρισης δεν είναι ενιαία· την ορίζει κάθε τράπεζα: ρώτησε την ημέρα που θα την πάρεις.'),tip:(LN ? LN.ifRefusedAskFor : 'Σε απόρριψη ζήτησε γραπτώς τον λόγο. Επανεξέτασε μετά από έξι μήνες ή άλλαξε τράπεζα.'),warning:(LN ? LN.aBouncedChequeNot : 'Σφραγισμένη επιταγή που δεν εξοφλήθηκε μέσα σε 30 ημέρες καταχωρείται στον Τειρεσία, όπως και ανεξόφλητες οφειλές πάνω από 1.000€.'),url:'https://www.tiresias.gr'},
            {step:6,title:(LN ? LN.contractAndDisbursement : 'Συμβόλαιο και εκταμίευση'),time:(LN ? LN.n1To2Weeks : '1 έως 2 εβδομάδες'),desc:(LN ? LN.theSaleContractIs : 'Αγοραπωλητήριο ενώπιον συμβολαιογράφου. Η εκταμίευση γίνεται αφού εγγραφεί η προσημείωση υποθήκης και μεταγραφεί το συμβόλαιο στο Κτηματολόγιο.'),tip:(LN ? LN.newBuildsAnEnergy : 'Νεόδμητα: απαιτείται ΠΕΑ για τη μεταβίβαση.'),warning:(LN ? LN.theTaxClearanceCertificate : 'Η φορολογική ενημερότητα ισχύει δύο μήνες, ή έναν με ρυθμισμένες οφειλές. Η ασφαλιστική ισχύει έξι μήνες, ή δύο με ρύθμιση. Συντόνισε την έκδοση με την ημέρα υπογραφής.'),url:null},
          ].map((step,i,arr)=>(
            <div key={i} style={{display:'flex',gap:16,alignItems:'flex-start',paddingBottom:20,borderBottom:i<arr.length-1?'1px solid var(--border-subtle)':'none',marginBottom:i<arr.length-1?20:0}}>
              <div style={{width:32,height:32,borderRadius: T.radius.pill,background:'var(--bg-surface)',border:'1px solid var(--border-default)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                <span style={{fontSize: 'var(--fs-base)',fontFamily: T.font.sans,fontVariantNumeric:'tabular-nums',color:'var(--text-secondary)',fontWeight:600}}>{step.step}</span>
              </div>
              <div style={{flex:1,minWidth:0}}>
                {/* Η ΣΥΜΒΟΥΛΗ ΗΤΑΝ ΓΡΑΜΜΕΝΗ ΚΑΙ ΔΕΝ ΕΜΠΑΙΝΕ ΠΟΥΘΕΝΑ. Έξι
                    συμβουλές, μία ανά βήμα, καμία στην οθόνη: ο κώδικας τις
                    κουβαλούσε και ο χρήστης δεν τις έβλεπε. Ζουν πίσω από την
                    κουκκίδα του τίτλου, χωρίς να προσθέτουν ύψος στη σειρά. */}
                <div style={{display:'flex',alignItems:'center',gap: 8,marginBottom:6,flexWrap:'wrap'}}>
                  <p style={{fontSize:14,fontWeight:600,fontFamily: T.font.sans,color:'var(--text-primary)',letterSpacing:'-0.01em'}}>{step.title}</p>
                  <span style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',background:'var(--bg-surface)',padding:'2px 8px',borderRadius: T.radius.chip,border:'1px solid var(--border-subtle)',fontFamily: T.font.sans,fontWeight:500,whiteSpace:'nowrap' as const}}>{step.time}</span>
                  <InfoDot text={step.tip}/>
                </div>
                <p className="po-prose po-just" style={{fontSize: 'var(--fs-base)',color:'var(--text-secondary)',fontFamily: T.font.sans}}>{hy(<>{step.desc}</>)}</p>
                {/* Η ΠΡΟΕΙΔΟΠΟΙΗΣΗ ΔΙΑΒΑΖΟΤΑΝ ΣΑΝ ΔΕΥΤΕΡΗ ΠΡΟΤΑΣΗ ΤΗΣ
                    ΠΕΡΙΓΡΑΦΗΣ. Ίδιο γκρι, ίδια στοίχιση, ένα εικονοστοιχείο
                    διαφορά στο μέγεθος: τίποτα δεν έλεγε ότι εδώ μπλοκάρει η
                    αίτηση. Μία λέξη μπροστά κάνει τη διαφορά. */}
                <p style={{fontSize: 'var(--fs-note)',color:'var(--text-tertiary)',lineHeight:1.55,marginTop:6,fontFamily: T.font.sans}}><strong style={{color:'var(--text-secondary)',fontWeight:600}}>{LN ? LN.careful : 'Προσοχή:'}</strong> {step.warning}{step.url&&<> · <InlineLink href={step.url}>{LN ? LN.source2 : 'πηγή'}</InlineLink></>}</p>
              </div>
            </div>
          ))}
        </MiniSection>

        <MiniSection title={LN ? LN.whyAnApplicationIs : 'Γιατί απορρίπτεται μια αίτηση'}>
          <div style={{display:'flex',flexDirection:'column'}}>
            {[
              {title:(LN ? LN.adverseRecordsInTiresias : 'Δυσμενή στοιχεία στον Τειρεσία'),desc:(LN ? LN.theDefaultRegisterRecords : 'Στο αρχείο αθέτησης υποχρεώσεων καταχωρείται σφραγισμένη επιταγή που δεν εξοφλήθηκε μέσα σε 30 ημέρες και ανεξόφλητες οφειλές πάνω από 1.000€. Η καθυστέρηση δόσης δεν καταχωρείται από μόνη της: τα δάνεια περνούν στο αρχείο συγκέντρωσης κινδύνων, που βλέπουν οι τράπεζες ούτως ή άλλως. Τακτοποίησε τις οφειλές πριν την αίτηση.'),url:'https://www.tiresias.gr'},
              {title:(LN ? LN.lowIncomeOrA : 'Χαμηλό εισόδημα ή υψηλός δείκτης δόσης'),desc:(LN ? LN.bankOfGreeceLimits2 : `Όρια της Τράπεζας της Ελλάδος (ΠΕΕ 227/1/2024, ισχύς από 01/01/2025): δόση έως ${fpRate(DSTI_LIMIT.firstTimeBuyer * 100)} του εισοδήματος για όσους δανείζονται για πρώτη φορά, ${fpRate(DSTI_LIMIT.other * 100)} για τους υπόλοιπους.`),url:'https://www.bankofgreece.gr'},
              {title:(LN ? LN.unauthorisedWorksOnThe : 'Αυθαίρετα στο ακίνητο'),desc:(LN ? LN.changesWithoutAPermit : 'Αλλαγές χωρίς άδεια (βεράντα, πατάρι, αλλαγή χρήσης) μπλοκάρουν τη μεταβίβαση ή μειώνουν την εκτίμηση.'),url:'https://www.ktimatologio.gr'},
              {title:(LN ? LN.titleProblems : 'Προβλήματα τίτλων'),desc:(LN ? LN.unclearTitlesPropertyNot : 'Ακαθόριστοι τίτλοι, αδήλωτα σε Ε9, εκκρεμείς κληρονομιές. Ο νομικός έλεγχος διαρκεί εβδομάδες.'),url:null},
              {title:(LN ? LN.debtsToTheTax2 : 'Χρέη σε ΔΟΥ ή ΕΦΚΑ'),desc:(LN ? LN.taxAndSocialSecurity : 'Απαιτείται φορολογική και ασφαλιστική ενημερότητα για υπογραφή συμβολαίου.'),url:AADE_HOME},
              {title:(LN ? LN.loanToValueAbove : 'Δείκτης δανείου προς αξία πάνω από το όριο'),desc:(LN ? LN.bankOfGreeceLimits22 : 'Όρια της Τράπεζας της Ελλάδος: έως 90% της αξίας για όσους δανείζονται για πρώτη φορά, έως 80% για τους υπόλοιπους. Δεν είναι προνόμιο κρατικού προγράμματος: ισχύει σε κάθε στεγαστικό. Χρειάζεσαι ίδια κεφάλαια για τη διαφορά και για τα έξοδα.'),url:'https://www.bankofgreece.gr'},
            ].sort((a,b)=>a.title.localeCompare(b.title,'el')).map((item,i,a)=>(
              <CatRow key={item.title} title={item.title} desc={item.desc} url={item.url} linkLabel={LN ? LN.check : 'έλεγχος'} last={i===a.length-1}/>
            ))}
          </div>
        </MiniSection>

        {/* Ειδικές κατηγορίες δανειοληπτών, σε συμπτυγμένη μορφή */}
        <MiniSection title={LN ? LN.specialGroupsOfBorrowers : 'Ειδικές κατηγορίες δανειοληπτών'}>
          <div style={{display:'flex',flexDirection:'column'}}>
            {[
              {title:(LN ? LN.armedForces : 'Ένοπλες Δυνάμεις'),desc:(LN ? LN.housingSupportForServing : 'Στεγαστική υποστήριξη σε εν ενεργεία στελέχη δίνουν ο Αυτόνομος Οικοδομικός Οργανισμός Αξιωματικών (ΑΟΟΑ) και το Ταμείο Παρακαταθηκών και Δανείων, με δικούς τους όρους. Το σταθερό εισόδημα βοηθά και στην τραπεζική αξιολόγηση.'),url:'https://www.aooa.gr'},
              {title:(LN ? LN.livingAbroad : 'Κάτοικοι εξωτερικού'),desc:(LN ? LN.loanUpTo55 : 'Δάνειο έως 55% ή 70% της αξίας. Επίσημες μεταφράσεις, αποδεικτικό κατοικίας, εισοδήματα ξένης χώρας.'),url:'https://www.nbg.gr/el/idiwtes/daneia/stegastika-daneia'},
              spitiMouOpen(today)
                ? {title:(LN ? LN.youngPeopleAged25(SPITI_MOU.ageMin, SPITI_MOU.ageMax) : 'Νέοι 25 έως 50 ετών'),desc:(LN ? LN.spitiMouIiHalf(fpRate(SPITI_MOU_FUNDING.interestFreeShare * 100), fe(SPITI_MOU.incomeSingle), fe(SPITI_MOU.incomeMarriedBase), fe(SPITI_MOU.incomePerChild), SPITI_MOU.maxSqm) : 'Σπίτι μου ΙΙ: το μισό δάνειο άτοκο. Εισόδημα έως 25.000,00€ για άγαμο και 35.000,00€ για έγγαμους, συν 5.000,00€ ανά τέκνο. Ακίνητο έως 150 τ.μ.'),url:'https://greece20.gov.gr/home-loans/'}
                : {title:(LN ? LN.newBuyers : 'Νέοι αγοραστές'),desc:(LN ? LN.spitiMouIiThe(spitiClosed) : `Σπίτι μου ΙΙ: ${spitiClosed} Τα όρια δόσης προς εισόδημα της Τράπεζας της Ελλάδος είναι ευνοϊκότερα για όποιον δανείζεται για πρώτη φορά.`),url:'https://www.bankofgreece.gr/kyria-themata/epopteia/makroprolithiki-politiki'},
              {title:(LN ? LN.selfEmployed : 'Ελεύθεροι επαγγελματίες'),desc:(LN ? LN.averageIncomeOverTwo : 'Μέσος όρος εισοδήματος διετίας. Δάνειο έως 65–70% της αξίας. Συνέπεια στις δηλώσεις.'),url:AADE_HOME},
              spitiMouOpen(today)
                ? {title:(LN ? LN.largeFamilies : 'Πολύτεκνοι και τρίτεκνοι'),desc:(LN ? LN.n50InterestRateSubsidy(fpRate(SPITI_MOU_FUNDING.largeFamilyRateCut * 100), fe(spitiMouIncomeLimit('married', SPITI_MOU_FUNDING.largeFamilyChildren - 1)), fe(spitiMouIncomeLimit('married', SPITI_MOU_FUNDING.largeFamilyChildren)), SPITI_MOU_FUNDING.largeFamilyChildren) : '+50% επιδότηση επιτοκίου στο Σπίτι μου ΙΙ. Εισόδημα έως 45.000,00€ (2 παιδιά) ή 50.000,00€ (3+).'),url:'https://greece20.gov.gr/home-loans/'}
                : {title:(LN ? LN.largeFamilies : 'Πολύτεκνοι και τρίτεκνοι'),desc:(LN ? LN.theFirstHomeTransfer(spitiClosed) : `Το όριο απαλλαγής από τον φόρο μεταβίβασης πρώτης κατοικίας ανεβαίνει με κάθε εξαρτώμενο τέκνο. Σπίτι μου ΙΙ: ${spitiClosed}`),url:AADE_HOME},
              {title:(LN ? LN.companiesAndCommercial : 'Εταιρείες και επαγγελματικά'),desc:(LN ? LN.balanceSheetsFor3 : 'Ισολογισμοί 3 ετών, απόφαση διοίκησης, προσωπική εγγύηση. Πλήρης έκπτωση τόκων.'),url:'https://www.nbg.gr/el/epixeiriseis'},
            ].sort((a,b)=>a.title.localeCompare(b.title,'el')).map((cat,i,a)=>(
              <CatRow key={cat.title} title={cat.title} desc={cat.desc} url={cat.url} linkLabel={LN ? LN.more2 : 'περισσότερα'} last={i===a.length-1}/>
            ))}
          </div>
        </MiniSection>

        <MiniSection title={LN ? LN.n3MonthEuriborHistory2 : 'Ιστορικό Euribor τριμήνου, 2020 έως σήμερα'} meta={/* Ο ΣΥΝΔΕΣΜΟΣ ΗΤΑΝ 13 ΕΙΚΟΝΟΣΤΟΙΧΕΙΑ ΨΗΛΟΣ. Κείμενο 11 σε γραμμή
                  χωρίς ύψος: στο κινητό ο στόχος αφής ήταν το ένα τρίτο των 44
                  που ζητά ο κανόνας· και δίπλα του κάθεται το βέλος που ανοίγει
                  την ενότητα — δηλαδή η αστοχία δεν ήταν «δεν άνοιξε», ήταν
                  «άνοιξε κάτι άλλο». Το ύψος έρχεται από την κλίμακα, που στο
                  κινητό γίνεται 44 από μόνη της· το κείμενο δεν μετακινείται,
                  γιατί η κεφαλίδα είναι ήδη ψηλότερη. */
                <a href="https://data.ecb.europa.eu" target="_blank" rel="noreferrer" style={{display:'inline-flex',alignItems:'center',minHeight:T.h.md,fontSize: 'var(--fs-xs)',color:'var(--text-secondary)',textDecoration:'underline',textUnderlineOffset:3,textDecorationColor:'var(--border-default)',fontFamily: T.font.sans,fontWeight:500}}>{LN ? LN.sourceEuropeanCentralBank : 'Πηγή: Ευρωπαϊκή Κεντρική Τράπεζα'}</a>}>
          {/* Ο ΑΡΙΘΜΟΣ ΠΡΙΝ ΑΠΟ ΤΟ ΓΡΑΦΗΜΑ (21/12/2026): το τρέχον, το υψηλό και το χαμηλό
              διαβάζονται πρώτα· η γραμμή δείχνει μετά πώς φτάσαμε εδώ. */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 130px), 1fr))',gap:10,marginBottom:14}}>
            {[
              {l:(LN ? LN.current : 'Τρέχον'),v:fmtPct(market.euribor_3m),s:market.provenance.euribor_3m?greekWhen(market.provenance.euribor_3m.asOf,market.provenance.euribor_3m.basis):(LN ? LN.noDate : 'χωρίς ημερομηνία')},
              {l:(LN ? LN.historicLow : 'Ιστορικό χαμηλό'),v:fmtPct(Math.min(...EURIBOR_HISTORY.map(p=>p.val))),s:'2021'},
              {l:(LN ? LN.historicHigh : 'Ιστορικό υψηλό'),v:fmtPct(Math.max(...EURIBOR_HISTORY.map(p=>p.val))),s:(LN ? LN.october2023 : 'Οκτώβριος 2023')},
              {l:(LN ? LN.fallFromThePeak : 'Μείωση από το ανώτατο'),v:`-${fmtPct(Math.max(...EURIBOR_HISTORY.map(p=>p.val))-market.euribor_3m)}`,s:(LN ? LN.since2023 : 'από το 2023')},
            ].map(item=>(
              <div key={item.l} style={{background:'var(--bg-surface)',border:'1px solid var(--border-subtle)',borderRadius:10,padding:'11px 13px'}}>
                <p style={{fontSize: 'var(--fs-base)', lineHeight: 1.3,color:'var(--text-tertiary)',fontWeight:600,fontFamily: T.font.sans,marginBottom:6}}>{item.l}</p>
                <p style={{fontSize:16,fontFamily: T.font.sans,fontVariantNumeric:'tabular-nums',color:'var(--text-primary)',fontWeight:700,lineHeight:1}}>{item.v}</p>
                <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',marginTop:4,fontFamily: T.font.sans}}>{item.s}</p>
              </div>
            ))}
          </div>
          <EuriborArea data={EURIBOR_HISTORY}/>
          <p style={{fontSize: 'var(--fs-note)',color:'var(--text-tertiary)',lineHeight:1.6,fontFamily: T.font.sans,marginTop:14}}>
            {LN ? LN.loansTakenIn2021 : 'Δάνεια που δόθηκαν το 2021 με Euribor −0,55% έχουν σήμερα πραγματικό επιτόκιο περίπου '}{fmtPct(market.euribor_3m+1.5)}{LN ? LN.theEuropeanCentralBank : '. Η Ευρωπαϊκή Κεντρική Τράπεζα μείωσε το επιτόκιο 8 φορές από τον Ιούνιο 2024.'}</p>
        </MiniSection>

        {/* Γλωσσάρι — σωστά ελληνικά, καθαρή λίστα ορισμών, ανάλογα με το προφίλ */}
        {/* ── Διαχειριστές (servicers) & κόκκινα δάνεια ── */}
        <MiniSection title={LN ? LN.loansWithServicersAnd : 'Δάνεια σε διαχειριστές και κόκκινα δάνεια'}>
          {LN && <p lang="en" style={{fontSize: 'var(--fs-note)',color:'var(--text-tertiary)',fontFamily: T.font.sans,marginBottom:8}}>{LN.guideGreek}</p>}
          <p className="po-prose po-just" lang={LN ? 'el' : undefined} style={{fontSize:15,color:'var(--text-primary)',fontFamily: T.font.sans,fontWeight:500,letterSpacing:'-0.01em',marginBottom:8}}>{hy(<>{SERVICERS_GUIDE.lead}</>)}</p>
          <p className="po-prose po-just" lang={LN ? 'el' : undefined} style={{fontSize: 'var(--fs-base)',color:'var(--text-secondary)',lineHeight:1.7,fontFamily: T.font.sans,marginBottom:16}}>{hy(<>{SERVICERS_GUIDE.intro}</>)}</p>
          {/* ΠΡΟΣΤΑΣΙΑ ΙΔΙΟΚΤΗΤΗ: η κύρια είσοδος (προδιαγραφή §4.1). Το εργαλείο
              κατεβαίνει μόνο όταν πατηθεί. */}
          <div style={{marginBottom:T.sp.lg}}><ProstasiaEntry plan={plan} userId={userId}/></div>

          {/* Μαζεμένες σειρές· η επεξήγηση κρύβεται πίσω από ⓘ (όχι κατεβατό). */}
          <p style={{...labelStyle,marginBottom:10}}>{LN ? LN.yourRights : 'Δικαιώματα δανειολήπτη'}</p>
          {/* Τέσσερα δικαιώματα, μία σειρά. Το `auto-fit` έβγαζε τρία και ένα
              σε οθόνη με zoom, γιατί το πλήθος στηλών του το ορίζει το
              διαθέσιμο πλάτος και όχι η λίστα. */}
          {/* ΙΣΟ ΥΨΟΣ, ΟΧΙ ΙΣΟ ΚΕΙΜΕΝΟ. Με στοίχιση στο κάτω άκρο, ένα δικαίωμα
              μιας γραμμής κάθεται χαμηλότερα από το διπλανό του των δύο και
              τα τέσσερα πλακίδια διαβάζονται σαν σκαλοπάτια. Τεντωμένα στο ίδιο
              ύψος, το κείμενο κεντράρεται και η σειρά είναι μία ευθεία. */}
          <div {...fixedCols(4, 8, 'stretch')} lang={LN ? 'el' : undefined} style={{...fixedCols(4, 8, 'stretch').style, marginBottom:T.sp.lg}}>
            {SERVICERS_GUIDE.rights.map(r=>(
              <InfoChip key={r.t} label={r.t} detail={r.d}
                icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>}/>
            ))}
          </div>

          <p style={{...labelStyle,marginBottom:10}}>{LN ? LN.settlementAndProtectionTools : 'Εργαλεία ρύθμισης και προστασίας'}</p>
          {/* Τρία εργαλεία, τρεις στήλες ίδιου ύψους: οι τρεις σύνδεσμοι
              «Επίσημη πηγή» κάθονται στην ίδια γραμμή βάσης, όσο άνισο κι αν
              είναι το κείμενο από πάνω τους. */}
          <div {...fixedCols(3, 12, 'stretch')} lang={LN ? 'el' : undefined} style={{...fixedCols(3, 12, 'stretch').style, marginBottom:T.sp.lg}}>
            {SERVICERS_GUIDE.tools.map(t=>(
              <div key={t.name} style={{background:'var(--bg-surface)',border:'1px solid var(--border-subtle)',borderRadius:T.radius.inner,padding:14,display:'flex',flexDirection:'column'}}>
                {/* Τίτλος κάρτας σε βάρος τίτλου. Στο 500 διαβαζόταν ίδιος με
                    το κείμενο από κάτω και οι τρεις κάρτες έμοιαζαν με τρεις
                    παραγράφους χωρίς επικεφαλίδα. */}
                <p style={{fontSize: 'var(--fs-base)',fontWeight:600,fontFamily: T.font.sans,color:'var(--text-primary)',lineHeight:1.4,marginBottom:6}}>{t.name}</p>
                {/* ΟΡΙΣΜΟΣ ΘΕΣΜΟΥ ΜΕΣΑ ΣΕ ΣΤΗΛΗ, ΜΕ ΡΙΓΜΕΝΗ ΑΚΡΗ. Τρεις στήλες
                    με κενό 12 κι γέμισμα κάρτας 14: στα 1440 το κείμενο πέφτει
                    περίπου στα 335. Ο Εξωδικαστικός γράφει 218 χαρακτήρες στα
                    12 — τέσσερις γραμμές, τρεις ακόμη κι στα 1920. Η στοίχιση
                    κλείνει τη δεξιά άκρη και στις τρεις κάρτες μαζί· το `hy()`
                    μπαίνει εδώ, στην απόδοση, ώστε ο ορισμός στο TabLoanData
                    να μείνει καθαρό κείμενο. */}
                <p className="po-just" style={{fontSize: 'var(--fs-note)',color:'var(--text-secondary)',lineHeight:1.55,fontFamily: T.font.sans,marginBottom:10}}>{hy(t.d)}</p>
                <div style={{display:'flex',flexDirection:'column',gap: 4,marginBottom:10}}>
                  {t.facts.map((f,i)=>(
                    <div key={i} style={{display:'flex',alignItems:'flex-start',gap: 8}}>
                      <span style={{width:5,height:5,borderRadius: T.radius.pill,background:'var(--border-default)',flexShrink:0,marginTop:6}}/>
                      <span style={{fontSize:12,color:'var(--text-secondary)',lineHeight:1.5,fontFamily: T.font.sans}}>{f}</span>
                    </div>
                  ))}
                </div>
                <span style={{marginTop:'auto',fontSize:12,fontFamily: T.font.sans}}><InlineLink href={t.url}>{LN ? LN.officialSource : 'Επίσημη πηγή'}</InlineLink></span>
              </div>
            ))}
          </div>

          <p style={{...labelStyle,marginBottom:10}}>{LN ? LN.watchTheSmallPrint : 'Προσοχή στα ψιλά γράμματα'}</p>
          <div lang={LN ? 'el' : undefined} style={{display:'flex',flexDirection:'column',gap:6,marginBottom:16}}>
            {SERVICERS_GUIDE.redFlags.map((f,i)=>(
              <div key={i} style={{display:'flex',gap:10,padding:'10px 14px',background:'var(--bg-surface)',border:'1px solid var(--border-subtle)',borderLeft:'3px solid var(--border-default)',borderRadius: T.radius.chip}}>
                <svg aria-hidden="true" className="po-lead-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                <p style={{fontSize: 'var(--fs-note)',color:'var(--text-secondary)',lineHeight:1.55,fontFamily: T.font.sans}}>{f}</p>
              </div>
            ))}
          </div>

          {/* ΟΙ ΕΠΙΣΗΜΕΣ ΠΗΓΕΣ ΗΤΑΝ ΣΕ ΔΥΟ ΣΗΜΕΙΑ ΤΗΣ ΙΔΙΑΣ ΟΘΟΝΗΣ: πέντε εδώ,
              δεκαέξι σε δική τους κάρτα λίγο πιο κάτω, με τον ίδιο τίτλο. Ο
              χρήστης δεν ξέρει ποια από τις δύο λίστες είναι «οι πηγές» και
              σε ποια να ψάξει. Μαζεύτηκαν όλες στη μία κάρτα, ταξινομημένες,
              με τη ρύθμιση οφειλών πρώτη ενότητα. */}
          <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',lineHeight:1.6,fontFamily: T.font.sans}}>{LN ? LN.informationBasedOnThe : 'Ενημερωτικές πληροφορίες με βάση το ισχύον πλαίσιο, όχι νομική ή χρηματοοικονομική συμβουλή. Για την περίπτωση συμβουλέψου δικηγόρο ή πιστοποιημένο σύμβουλο αναδιάρθρωσης.'}</p>
        </MiniSection>

        <MiniSection title={LN ? LN.glossary : 'Γλωσσάρι όρων'} meta={<span style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',fontFamily: T.font.sans}}>{profile==='business'?(LN ? LN.full : 'Πλήρες'):(LN ? LN.basicTerms : 'Βασικοί όροι')}</span>}>
          {(g => LN ? <div lang="el"><p lang="en" style={{fontSize: 'var(--fs-note)',color:'var(--text-tertiary)',fontFamily: T.font.sans,marginBottom:8}}>{LN.glossaryGreek}</p>{g}</div> : g)(<Glossary items={[...GLOSSARY.filter(g=>profile==='business'||g.level==='basic')].sort((a,b)=>a.term.localeCompare(b.term,'el'))}/>)}
          {profile!=='business'&&(
            <p style={{fontSize: 'var(--fs-note)',color:'var(--text-tertiary)',marginTop:14,lineHeight:1.55,fontFamily: T.font.sans}}>
              {LN ? LN.moreSpecialisedTermsAppear : 'Περισσότεροι, πιο εξειδικευμένοι όροι εμφανίζονται στη λειτουργία «Επαγγελματίας», που ανοίγει από τον «Λογαριασμό».'}</p>
          )}
        </MiniSection>

        {/* ΜΙΑ ΚΑΡΤΑ ΠΗΓΩΝ, ΜΕ ΣΕΙΡΑ ΠΟΥ ΒΓΑΙΝΕΙ ΑΠΟ ΤΟ ΤΙ ΨΑΧΝΕΙ Ο ΧΡΗΣΤΗΣ.
            Πρώτα ό,τι λύνει πρόβλημα που ΗΔΗ έχει (ρύθμιση οφειλών), μετά ό,τι
            δίνει χρήματα (κρατικά προγράμματα), μετά ό,τι συγκρίνει (τράπεζες
            και επιτόκια), μετά ό,τι ελέγχεται (φορολογικά και τίτλοι) και
            τελευταία τα υπόλοιπα εργαλεία. */}
        <MiniSection title={LN ? LN.officialSources : 'Επίσημες πηγές'}>
          {[
            {category:(LN ? LN.debtSettlementAndServicers : 'Ρύθμιση οφειλών και διαχειριστές'),links:SERVICERS_GUIDE.sources.map(x=>({label:x.label,sub:x.sub,url:x.url}))},
            {category:(LN ? LN.stateProgrammes : 'Κρατικά προγράμματα'),links:[
              {label:(LN ? LN.spitiMouIiOfficial : 'Σπίτι μου ΙΙ · επίσημη σελίδα'),sub:(LN ? LN.programmeCriteriaAndTerms : 'Κριτήρια και όροι του προγράμματος'),url:'https://greece20.gov.gr/home-loans/'},
              {label:(LN ? LN.anavathmizoToSpitiMou : 'Αναβαθμίζω το Σπίτι μου'),sub:(LN ? LN.hellenicDevelopmentBankOfficial : 'Ελληνική Αναπτυξιακή Τράπεζα, επίσημη πλατφόρμα'),url:'https://hdb.gr/anavathmizo-to-spiti-mou/'},
              {label:(LN ? LN.exoikonomo2025 : 'Εξοικονομώ 2025'),sub:(LN ? LN.energyUpgradeSubsidy : 'Επιδότηση ενεργειακής αναβάθμισης'),url:'https://exoikonomo2025.gov.gr/'},
              {label:(LN ? LN.anakainizo2026HomeRenovation : 'Ανακαινίζω 2026 · Ανακαίνιση Κατοικίας'),sub:(LN ? LN.renovationSubsidyForOld : 'Επιδότηση ανακαίνισης παλιών κατοικιών'),url:ANAK_HREF},
              // Η «ΓΕΦΥΡΑ 3» ΕΦΥΓΕ (έλεγχος 10/11/2026): πρωτοβουλία τραπεζών, όχι
              // κρατικό πρόγραμμα, με προθεσμία αιτήσεων 31/07/2023 (TabLoanData.tsx).
            ]},
            {category:(LN ? LN.banksAndRates : 'Τράπεζες και επιτόκια'),links:[
              {label:(LN ? LN.bankOfGreeceRates : 'Τράπεζα Ελλάδος · επιτόκια'),sub:(LN ? LN.officialAverageMarketRates : 'Επίσημα μέσα επιτόκια αγοράς'),url:'https://www.bankofgreece.gr/el/statistiki/nomismatiki-kai-trapeziki-statistiki/epitokia-katatheseon-kai-daneion'},
              // ΔΥΟ ΣΥΓΚΡΙΤΙΚΟΙ ΙΣΤΟΤΟΠΟΙ ΕΦΥΓΑΝ (29.09.2026). Ο ένας περιγραφόταν
              // «πλατφόρμα Τράπεζας Ελλάδος · Επίσημη», που δεν είναι· και οι δύο
              // είναι πηγές που ο έλεγχος επιτοκίων (lib/loans/rateFeed.ts)
              // απορρίπτει ρητά. Επίσημη πηγή εδώ μένει η ίδια η Τράπεζα της
              // Ελλάδος και, για κάθε τράπεζα, το δελτίο της στη σύγκριση.
              {label:(LN ? LN.tiresiasCreditCheck : 'Τειρεσίας · έλεγχος πιστοληπτικής'),sub:(LN ? LN.checkWhetherYouHave : 'Έλεγξε αν έχεις εγγραφές πριν αιτηθείς'),url:'https://www.tiresias.gr'},
            ]},
            {category:(LN ? LN.taxAndTitles : 'Φορολογικά και τίτλοι'),links:[
              {label:(LN ? LN.aadePropertyTaxes : 'ΑΑΔΕ · φορολογικά ακινήτων'),sub:(LN ? LN.transferTaxEnfiaRental : 'Φόρος μεταβίβασης, ΕΝΦΙΑ, εισοδήματα ενοικίων'),url:AADE_HOME},
              {label:(LN ? LN.landRegistryTitleCheck : 'Κτηματολόγιο · έλεγχος τίτλων'),sub:(LN ? LN.onlineDocumentCheck : 'Ηλεκτρονικός έλεγχος εγγράφων'),url:'https://www.ktimatologio.gr'},
              {label:(LN ? LN.spitiMouIiEligibility : 'Επιλεξιμότητα Σπίτι μου ΙΙ · gov.gr'),sub:(LN ? LN.onlineCheckWithTaxisnet : 'Ηλεκτρονικός έλεγχος με κωδικούς Taxisnet'),url:'https://www.gov.gr/ipiresies/periousia-kai-phorologia/akinhta/elegkhos-epile3imotetas-programmatos-spiti-mou-ii'},
            ]},
            {category:(LN ? LN.usefulTools : 'Χρήσιμα εργαλεία'),links:[
              {label:(LN ? LN.hellenicDevelopmentBank : 'Ελληνική Αναπτυξιακή Τράπεζα'),sub:(LN ? LN.managementOfStateLoan : 'Διαχείριση κρατικών προγραμμάτων δανείων'),url:'https://hdb.gr'},
              {label:(LN ? LN.ministryOfEnvironmentAnd : 'Υπουργείο Περιβάλλοντος και Ενέργειας'),sub:(LN ? LN.energyProgrammesExtensionsAnnouncements : 'Ενεργειακά προγράμματα, παρατάσεις, ανακοινώσεις'),url:'https://ypen.gov.gr'},
              {label:(LN ? LN.armyMutualAidFund : 'Ταμείο Αλληλοβοηθείας Στρατού'),sub:(LN ? LN.mortgagesForArmedForces : 'Στεγαστικά για στελέχη Ενόπλων Δυνάμεων'),url:'https://www.tap.gr'},
              /* Ο ΣΥΝΔΕΣΜΟΣ ΕΒΓΑΖΕ ΣΕ ΣΕΙΡΑ ΠΟΥ ΔΕΝ ΤΡΟΦΟΔΟΤΕΙ ΤΙΠΟΤΑ. Ηταν γραμμένο με το
               χέρι το ΠΑΛΙΟ κλειδί («RT0»), το ίδιο που χρησιμοποιούσε η εργασία
               πριν διορθωθεί: ο χρήστης πατούσε «Επίσημα δεδομένα» και έφτανε σε
               άλλη σειρά από αυτήν που δείχνει η οθόνη του. Παράγεται πλέον από
               τον κατάλογο, οπότε δεν μπορεί να αποκλίνει. */
            {label:(LN ? LN.europeanCentralBankEuribor : 'Ευρωπαϊκή Κεντρική Τράπεζα · Euribor'),sub:(LN ? LN.theSeriesThatFeeds : 'Η σειρά που τροφοδοτεί την εφαρμογή'),url:seriesPage(ECB_SERIES.find(x=>x.key==='euribor_3m')!.candidates[0])},
            ]},
          ].map(group=>(
            <div key={group.category} style={{marginBottom:16}}>
              <p style={{...labelStyle,marginBottom:8}}>{group.category}</p>
              {/* ΟΧΙ `auto-fit`: ΟΡΦΑΝΕΥΕ ΤΗΝ ΤΕΛΕΥΤΑΙΑ ΚΑΡΤΑ. Οι ομάδες έχουν
                  πέντε, πέντε, τέσσερις, τρεις και τέσσερις συνδέσμους· με
                  «όσες στήλες χωρέσουν» έβγαινε 4+1 στα φαρδιά και 2+2+1 στα
                  μεσαία, δηλαδή μία κάρτα μόνη της με τρύπα δεξιά της, έξι
                  φορές στη σάρωση. Η `.card-row` είναι η κλάση του έργου
                  ακριβώς γι' αυτό: τρεις στήλες, δύο σε ταμπλέτα, μία σε
                  τηλέφωνο — και το τελευταίο ορφανό απλώνεται σε όλο το
                  πλάτος αντί να αφήσει κενό. */}
              <div className="card-row" style={{gap:8}}>
                {group.links.map(link=>(
                  <LinkCard key={link.url} href={link.url} label={link.label} sub={link.sub}/>
                ))}
              </div>
            </div>
          ))}
          <div style={{padding:'10px 14px',background:'var(--bg-surface)',border:'1px solid var(--border-subtle)',borderRadius: T.radius.chip}}>
            <p style={{fontSize: 'var(--fs-xs)',color:'var(--text-tertiary)',lineHeight:1.6,fontFamily: T.font.sans}}>
              {LN ? LN.informationOnlyNotFinancial : 'Ενημερωτικές πληροφορίες, δεν αποτελούν χρηματοοικονομική, νομική ή φορολογική συμβουλή.'}</p>
          </div>
        </MiniSection>

      </div>
    </LensPanel>
  )
}
