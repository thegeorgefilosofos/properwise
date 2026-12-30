'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΤΡΕΙΣ ΕΝΟΤΗΤΕΣ ΤΟΥ ΠΑΚΕΤΟΥ «ΕΠΑΓΓΕΛΜΑΤΙΑΣ»: ΕΠΑΝΕΠΕΝΔΥΣΗ ΚΑΙ ΜΟΧΛΕΥΣΗ,
// ΕΠΕΝΔΥΤΙΚΗ ΑΝΑΛΥΣΗ (IRR/NPV/DSCR), ΑΝΑΛΥΣΗ ΕΥΑΙΣΘΗΣΙΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Η κλειδαριά (`canInvest`) μένει στην καρτέλα· εδώ φτάνουν μόνο όταν ο
// χρήστης έχει και το πακέτο και το επιχειρηματικό προφίλ. Οι υπολογισμοί
// (μόχλευση, συναλλαγή, σενάρια) γίνονται επίσης στην καρτέλα, μία φορά, γιατί
// τους διαβάζουν και τα πλακίδια και οι δύο αναφορές.
// ═══════════════════════════════════════════════════════════════════════════
import { Dots } from '@/components/DotRow';
import { T, fe, fp, fn, fixedCols, Tile, widestOf, Btn } from '@/components/Theme';
import { NumberInput, fieldLabelStyle, SegmentControl } from '../UIComponents';
import type { CompoundResult, DealResult, LeverageResult } from '@/lib/market/returns';
import { useGlossary } from './useGlossary';
import { SENSITIVITY_DEFS } from './model';
import { fpSigned, feSigned } from '@/lib/core/format';
import type { ReturnsEn } from '@/lib/i18n/en/app/returns';
import { InfoHint } from '../InfoHint';
import type { SensitivityRow } from './model';
import {
  SANS, titleStyle, toolCard, toolNote, roiFoot, roiGrow, roiHead, roiFootLabel, roiFootValue,
  Section, TermInfo, Figure, yearOpts, type SetState,
} from './Bits';
import { CompoundBars } from './charts';
import { useAppEn } from '@/lib/i18n/appEn';
import { GlueTail } from '@/components/TextGlue';

// 4) Εργαλεία & μοχλοί
// Η σημείωση του σεναρίου στα αγγλικά, από τις ίδιες μεταβολές με τα ελληνικά (SENSITIVITY_DEFS).
const sensNoteEn = (RO: ReturnsEn, key: string): string | undefined => {
  const d = SENSITIVITY_DEFS.find(x => x.key === key);
  if (!d) return undefined;
  return d.rate === 0 && d.appr === 0 ? RO.sensBase : RO.sensShift(fpSigned(d.rate), fpSigned(d.appr));
};

export function ToolsSection({
  compRate, setCompRate, compYears, setCompYears, comp, grossAnnual, effOpex, annualTax, savedLoan, value,
  setLtv, setLoanRate, setIfree, ltv, loanRate, loanYears, setLoanYears, ifree, lev, opexPctOfRent,
}: {
  compRate: string; setCompRate: SetState<string>; compYears: '10' | '20'; setCompYears: SetState<'10' | '20'>;
  comp: CompoundResult; grossAnnual: number; effOpex: number; annualTax: number;
  savedLoan: { amount: number; rate: number; property_value: number; loan_type: string } | null; value: string;
  setLtv: SetState<string>; setLoanRate: SetState<string>; setIfree: SetState<string>;
  ltv: string; loanRate: string; loanYears: string; setLoanYears: SetState<string>; ifree: string;
  lev: LeverageResult; opexPctOfRent: number;
}) {
  const RO = useAppEn('returns');
  const G = useGlossary();
  return (
    <Section title={RO ? RO.reinvestmentAndLeverage : 'Επανεπένδυση και μόχλευση'} >
      {/* ΔΥΟ ΚΑΡΤΕΣ, ΙΔΙΑ ΓΕΩΜΕΤΡΙΑ, ΙΔΙΟ ΥΨΟΣ.
          Η αριστερή είχε τα πεδία της σε flex με χειρόγραφο πλάτος 150 και
          ετικέτα που τύλιγε σε δύο σειρές δίπλα σε μία σειρά, άρα τα δύο
          κουτιά κάθονταν σε άλλη γραμμή βάσης. Η δεξιά είχε τέσσερα πεδία
          σε στήλη, το ένα κάτω από το άλλο. Και οι δύο άφηναν τα νούμερά
          τους σε flex-wrap, δηλαδή σε άλλη κατακόρυφο η καθεμία.

          Τώρα: πεδία σε δύο στήλες, νούμερα σε δικό τους πλέγμα, σημείωση
          στο κάτω άκρο. Ό,τι διαβάζεις αριστερά το βρίσκεις δεξιά. */}
      {/* ══ ΣΤΗΝ ΤΑΜΠΛΕΤΑ ΟΙ ΔΥΟ ΚΑΡΤΕΣ ΕΠΑΙΡΝΑΝ ΛΙΓΟΤΕΡΟ ΠΛΑΤΟΣ ΑΠΟ ΤΟ ΤΗΛΕΦΩΝΟ
          Μετρημένο στον πάγκο, σκηνή «roi-pro», με ανοιχτά τα «Εργαλεία
          απόδοσης»: στα 430 η κάρτα παίρνει 364 εικονοστοιχεία και κάθε
          πεδίο της 334. Στα 481 πέφτει στα 199,5 με πεδίο 78,8· στα 600
          στα 259 με πεδίο 108,5· στα 768 στα 331 με πεδίο 144,5. Η
          μεγαλύτερη οθόνη έδινε ΛΙΓΟΤΕΡΟ πλάτος ανά κάρτα από το τηλέφωνο,
          επειδή το `fixed-cols` κρατά δύο στήλες σε κάθε πλάτος πάνω από
          τα 480 ενώ κάθε κάρτα κουβαλά μέσα της φωλιασμένο πλέγμα πεδίων.
          Και κοβόταν: ο επιλογέας «10 έτη · 20 έτη» ζητά 159 εικονοστοιχεία
          και έπαιρνε 78,8 στα 481, 108,5 στα 600, 144,5 στα 768. Στα 481
          κόβονταν μαζί του το «335.343,55€» (106 σε 76,8) · το «έτη»
          (99 σε 78,8) · το «%» (92 σε 78,8).

          ΤΟ ΚΑΤΩΦΛΙ ΕΙΝΑΙ ΟΣΟ ΔΙΝΕΙ ΤΟ ΤΗΛΕΦΩΝΟ. Δύο κάρτες δίπλα δίπλα
          μόνο όταν η καθεμία παίρνει τα 364 που δίνει η οθόνη των 430. Με
          η κοινή `.po-panelrow` βγάζει το σπάσιμο χωρίς media query: κάτω από 744 διαθέσιμα εικονοστοιχεία —
          δύο φορές 364 συν το κενό 16 — οι κάρτες στοιβάζονται.

          ΔΟΚΙΜΑΣΤΗΚΕ ΠΡΩΤΑ ΜΕ `.field-row` ΚΑΙ ΗΤΑΝ ΛΑΘΟΣ ΚΛΑΣΗ. Η
          `.field-row` δηλώνει ΣΕΙΡΑ ΠΕΔΙΩΝ· ο σαρωτής διάταξης απαιτεί
          σωστά τα κουτιά γραφής της να ξεκινούν στην ίδια γραμμή. Εδώ
          μέσα κάθονται ΔΥΟ ΟΛΟΚΛΗΡΕΣ ΚΑΡΤΕΣ με δικά τους φωλιασμένα πεδία,
          οπότε ο έλεγχος έβρισκε τα πεδία της μιας 7 ως 44 εικονοστοιχεία
          πιο ψηλά από της άλλης: 12 ευρήματα σε 834, 1.180, 1.280, 1.366
          και 1.440. Το πλέγμα λέει το ίδιο πράγμα χωρίς να υπόσχεται
          στοίχιση πεδίων που δεν ανήκουν στην ίδια σειρά.

          Μετρημένο ξανά:
          από τα 481 ως τα 833 μία στήλη χωρίς τίποτα κομμένο, με πεδίο
          186,5 ως 350,5· από τα 834 δύο στήλες των 364 όπως πριν· στα 1024
          δύο των 459· στα 1280 δύο των 587. Στα 430 τίποτα δεν αλλάζει.

          ΤΟ ΤΙΜΗΜΑ ΕΙΝΑΙ ΥΨΟΣ ΣΤΗ ΖΩΝΗ 481 ΩΣ 833: η ενότητα ψηλώνει από
          593,4 σε 730,8 στα 768 · από 675,4 σε 828,2 στα 481. ══ */}
      <div className="po-panelrow" style={{ '--panel-min': '364px' } as React.CSSProperties}>
        {/* Ανατοκισμός */}
        <div className="po-fig-card" tabIndex={0} style={toolCard}>
          <div style={roiHead}>
            <p style={{ ...titleStyle, margin: 0 }}><GlueTail text={RO ? RO.compoundReinvestment : 'Ανατοκισμός επανεπένδυσης'}><TermInfo term={RO ? RO.compoundReinvestment : 'Ανατοκισμός επανεπένδυσης'} text={G.compound} /></GlueTail></p>
          </div>
          <div {...fixedCols(2, 12)}>
            <NumberInput label={RO ? RO.reinvestmentReturn : 'Απόδοση επανεπένδυσης'} value={compRate} onChange={setCompRate} suffix="%" />
            <div><label style={fieldLabelStyle}>{RO ? RO.compoundingHorizon : 'Ορίζοντας ανατοκισμού'}</label><SegmentControl ariaLabel={RO ? RO.compoundingHorizon : 'Ορίζοντας ανατοκισμού'} value={compYears} onChange={v => setCompYears(v as typeof compYears)} options={RO ? yearOpts(10, 20).map(o => ({ ...o, label: RO.yearsN(Number(o.value)) })) : yearOpts(10, 20)} /></div>
          </div>
          {/* Ενα μέγεθος για τη σειρά, από το μακρύτερο νούμερο: αλλιώς
              το «335.343,55€» και το «123.313,55€» βγαίνουν σε δύο
              μεγέθη δίπλα δίπλα και το μάτι το διαβάζει ως σημασία. */}
          {/* Ένας αριθμός, η τελική αξία· το κέρδος το δείχνει το πράσινο
              κομμάτι των στηλών και γράφεται στη γραμμή στοιχείων. */}
          <div style={{ marginTop: 14 }}>
            <Figure label={RO ? RO.finalValue : 'Τελική αξία'} value={fe(comp.futureValue)} />
          </div>
          {/* Ητανε 84 χαρακτήρες και τσάκιζε σε δεύτερη γραμμή μέσα στη
              στήλη του εργαλείου. Η ίδια πρόταση χωρίς τα γεμίσματα: το
              «ετήσια» το λέει το «τον χρόνο» στο τέλος και η «καθαρή
              ταμειακή ροή» είναι ό,τι ακριβώς δείχνει το ποσό δίπλα της. */}
          {/* ΤΟ ΙΔΙΟ ΚΑΤΩ ΑΚΡΟ ΜΕ ΤΗ ΔΙΠΛΑΝΗ ΚΑΡΤΑ. Η πρόταση «Αρχική αξία
              συν επανεπένδυση…» έκλεινε την κάρτα στη μέση του ύψους της
              και άφηνε από κάτω άδειο χώρο, ενώ η μόχλευση δίπλα κατέβαινε
              ως κάτω. Τώρα και οι δύο κλείνουν με τις παραδοχές τους, στην
              ίδια γραμμή, κολλημένες στη βάση της κάρτας. */}
          {/* Η ΑΞΙΑ ΑΝΑ ΕΤΟΣ, ΟΧΙ ΚΕΝΟΣ ΧΩΡΟΣ. Η κάρτα είναι όσο ψηλή η
              μόχλευση δίπλα της· ο χώρος που περίσσευε δείχνει τώρα πώς
              χτίζεται η τελική αξία: κεφάλαιο και εισφορές από κάτω, κέρδος
              ανατοκισμού από πάνω, μία στήλη ανά έτος. Το διάγραμμα παίρνει
              όσο ύψος μένει, με ελάχιστο 96. */}
          <CompoundBars perYear={comp.perYear} />
          <div style={roiFoot}>
            <div>
              <p style={roiFootLabel}>{RO ? RO.compoundGain2 : 'Κέρδος ανατοκισμού'}</p>
              <p style={roiFootValue}>{fe(comp.totalGrowth)}</p>
            </div>
            <div>
              <p style={roiFootLabel}>{RO ? RO.cashFlowReinvested : 'Επανεπένδυση ροής'}</p>
              <p style={roiFootValue}>{fe(Math.max(0, grossAnnual - effOpex - annualTax))}{RO ? RO.aYear : ' τον χρόνο'}</p>
            </div>
          </div>
        </div>
        {/* Μόχλευση */}
        <div className="po-fig-card" tabIndex={0} style={toolCard}>
          <div style={roiHead}>
            <p style={{ ...titleStyle, margin: 0 }}><GlueTail text={RO ? RO.leverageBorrowing : 'Μόχλευση (δανεισμός)'}><TermInfo term={RO ? RO.leverage : 'Μόχλευση'} text={G.leverage} /></GlueTail></p>
            {savedLoan && savedLoan.amount > 0 && (
              <Btn variant="secondary"
                onClick={() => {
                  const base = (savedLoan.property_value || parseFloat(value) || 0);
                  if (base > 0) setLtv(String(Math.min(100, Math.round((savedLoan.amount / base) * 100))));
                  setLoanRate(String(savedLoan.rate));
                  // «Πρώτη κατοικία» ΔΕΝ σημαίνει «Σπίτι μου ΙΙ». Εδώ έμπαινε 50%
                  // άτοκο σε κάθε αποθηκευμένο δάνειο πρώτης κατοικίας, δηλαδή
                  // μισός τόκος και φουσκωμένη απόδοση για δάνειο με κανονικό
                  // επιτόκιο, σε πρόγραμμα κλειστό για αιτήσεις. Το άτοκο σκέλος
                  // το δηλώνει ο χρήστης, αν το έχει.
                  setIfree('0');
                }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 12a9 9 0 11-6.2-8.5"/><polyline points="21 3 21 9 15 9"/></svg>{RO ? RO.useMyActualLoan : 'Πραγματικό δάνειο'}</Btn>
            )}
          </div>
          <div {...fixedCols(2, 12)}>
            <NumberInput label={RO ? RO.loanOfValue : 'Δάνειο (% αξίας)'} value={ltv} onChange={setLtv} suffix="%" max={100} />
            <NumberInput label={RO ? RO.interestRate : 'Επιτόκιο'} value={loanRate} onChange={setLoanRate} suffix="%" />
            {/* Η διάρκεια ήταν καρφωμένη στα 25 έτη μέσα στη κλήση της
                μηχανής: καθόριζε δόση, ταμειακή ροή, DSCR και IRR χωρίς να
                φαίνεται πουθενά. Τώρα είναι πεδίο, με την προεπιλογή ρητή. */}
            <NumberInput label={RO ? RO.loanTerm : 'Διάρκεια δανείου'} value={loanYears} onChange={setLoanYears} suffix={RO ? RO.years : 'έτη'} max={40} />
            {/* Η παρένθεση «(Σπίτι μου ΙΙ)» έκανε την ετικέτα 27 χαρακτήρες και σε
                μισή κάρτα τσάκιζε σε δεύτερη γραμμή, ενώ η «Διάρκεια δανείου»
                δίπλα της έμενε σε μία. Δεν είναι μέρος του ονόματος: είναι ο
                λόγος που υπάρχει το πεδίο, δηλαδή επεξήγηση. */}
            <NumberInput label={RO ? RO.interestFreePart : 'Άτοκο μέρος'} labelInfo={RO ? RO.theShareOfThe : 'Το ποσοστό του δανείου που δεν τοκίζεται, αν το δάνειο έχει τέτοιο σκέλος. Αλλιώς άφησε 0.'} value={ifree} onChange={setIfree} suffix="%" max={100} />
          </div>
          {/* ΣΤΑ 768 Η ΚΑΡΤΑ ΕΙΝΑΙ ΜΙΣΗ ΚΑΙ ΟΙ ΤΡΕΙΣ ΣΤΗΛΕΣ ΔΙΝΟΥΝ 100. Η
              ετικέτα «Απόδοση ιδίων» θέλει 105 στα 11 με την αραίωσή της,
              οπότε τσάκιζε σε δεύτερη γραμμή ενώ οι διπλανές της έμεναν σε
              μία: η τιμή από κάτω της έπεφτε δεκαοκτώ εικονοστοιχεία πιο
              χαμηλά. Κάτω από τα 820 τα τρία μεγέθη πάνε το ένα κάτω από
              το άλλο, όπου η ετικέτα έχει όλο το πλάτος της κάρτας. */}
          {/* ΕΝΑΣ ΑΡΙΘΜΟΣ ΣΤΗΝ ΚΑΡΤΑ, Η ΑΠΟΔΟΣΗ ΙΔΙΩΝ. Ήταν τρεις στο ίδιο μέγεθος
              (ίδια κεφάλαια, απόδοση, ροή) και στο τηλέφωνο έπιαναν 330
              εικονοστοιχεία ο ένας κάτω από τον άλλο. Τα κεφάλαια και η ροή
              πάνε στη γραμμή στοιχείων του τέλους, δίπλα στις παραδοχές. */}
          <div style={{ marginTop: 14 }}>
            <Figure label={RO ? RO.returnOnEquity2 : 'Απόδοση ιδίων'} value={fpSigned(lev.cashOnCash)} />
          </div>
          {/* ══ ΔΥΟ ΓΚΡΙΖΕΣ ΠΑΡΑΓΡΑΦΟΙ ΓΙΑ ΜΙΑ ΕΤΥΜΗΓΟΡΙΑ ΚΑΙ ΤΕΣΣΕΡΑ ΜΕΓΕΘΗ
              Το κουτί έκλεινε με δύο μπλοκ κειμένου στο ίδιο μέγεθος και
              σχεδόν στο ίδιο χρώμα, που τύλιγαν σε τρεις και τέσσερις
              σειρές. Μέσα τους κρύβονταν πράγματα διαφορετικού είδους: μία
              ΚΡΙΣΗ («αρνητική μόχλευση»), δύο ΜΕΓΕΘΗ που τη στηρίζουν
              (κόστος δανείου έναντι καθαρής απόδοσης) και δύο ΠΑΡΑΔΟΧΕΣ
              (λειτουργικά έξοδα, διάρκεια). Ο αναγνώστης έπρεπε να τα
              ξεχωρίσει μόνος του μέσα από τη σύνταξη.

              Τώρα: η ετυμηγορία με λέξεις, τα δύο μεγέθη που τη βγάζουν
              δίπλα της, οι παραδοχές σε ήσυχη γραμμή στοιχείων από κάτω.
              Ιδιο ιδίωμα με την κάρτα δανείου: όνομα πάνω, μέγεθος κάτω. */}
          {/* Η ΕΤΥΜΗΓΟΡΙΑ ΩΣ ΣΥΓΚΡΙΣΗ, ΟΧΙ ΩΣ ΣΕΙΡΑ ΛΕΞΕΩΝ. Τρία κομμάτια σε
              flex-wrap τύλιγαν όπου έβρισκαν και τα δύο ποσοστά κάθονταν σε
              άλλη κατακόρυφο το καθένα. Τώρα: η κρίση πάνω, από κάτω οι δύο
              αριθμοί που τη βγάζουν, ετικέτα αριστερά και τιμή δεξιά, στην
              ίδια στήλη ώστε να συγκρίνονται με μια ματιά. */}
          <div style={{ marginTop: 14, padding: '10px 12px', borderRadius: T.radius.popup, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
            <p style={{ margin: 0, fontSize: 'var(--fs-base)', fontWeight: 700, fontFamily: SANS, color: 'var(--text-primary)' }}>
              {lev.positiveCarry ? (RO ? RO.positiveLeverage2 : 'Θετική μόχλευση') : (RO ? RO.negativeLeverage2 : 'Αρνητική μόχλευση')}
            </p>
            <dl style={{ margin: '6px 0 0', display: 'grid', gridTemplateColumns: '1fr auto', rowGap: 2, columnGap: 16, fontSize: 12, fontFamily: SANS, fontVariantNumeric: 'tabular-nums' }}>
              {/* ΑΛΛΗ ΒΑΣΗ, ΑΛΛΟ ΟΝΟΜΑ. Η καθαρή της κορυφής είναι καθαρό προ
                  δόσης / αξία· εδώ το ίδιο καθαρό / (αξία + έξοδα αγοράς), όπως
                  το μετρά η `leverage()` για να το συγκρίνει με το κόστος του
                  δανείου. Λεγόταν «Καθαρή απόδοση ακινήτου» και έγραφε 1,30%
                  δίπλα στο 1,37% της κορυφής: δύο αριθμοί με το ίδιο όνομα.
                  Δύο σημάδια `data-fact`, ένα για κάθε μέγεθος. */}
              <dt style={{ color: 'var(--text-secondary)' }}>{RO ? RO.netPropertyReturn : 'Καθαρή επί συνολικού κόστους'}</dt>
              <dd data-fact="yield-net-total-cost" data-fact-value={fp(lev.unleveredYield)} style={{ margin: 0, textAlign: 'right', color: 'var(--text-primary)', fontWeight: 600 }}>{fp(lev.unleveredYield)}</dd>
              <dt style={{ color: 'var(--text-secondary)' }}>{RO ? RO.costOfTheLoan : 'Κόστος δανείου'}</dt>
              <dd style={{ margin: 0, textAlign: 'right', color: 'var(--text-primary)', fontWeight: 600 }}>{fp(lev.effectiveLoanRate)}</dd>
            </dl>
          </div>
          {lev.positiveCarry && (
            <p style={{ ...toolNote, marginTop: 6 }}>{RO ? RO.theAnnualCashFlow : 'Η ετήσια ροή μπορεί να είναι αρνητική λόγω χρεολυσίου, αυξάνεις όμως τα ίδια κεφάλαια.'}</p>
          )}
          {/* Το ποσοστό λειτουργικών εξόδων έμπαινε στη μηχανή σιωπηλά (με
              εφεδρικό 20% όταν έλειπαν έσοδα). Δεν είναι υπόθεση: βγαίνει από
              τα «Ετήσια έξοδα» που έγραψε ο χρήστης. Άρα λέγεται. */}
          <div aria-hidden="true" style={roiGrow} />
          <div style={roiFoot}>
            <div>
              <p style={roiFootLabel}>{RO ? RO.equity : 'Ίδια κεφάλαια'}</p>
              <p style={roiFootValue}>{fe(lev.equity)}</p>
            </div>
            <div>
              <p style={roiFootLabel}>{RO ? RO.annualCashFlow : 'Ετήσια ροή'}</p>
              <p style={roiFootValue}>{feSigned(lev.cashFlow)}</p>
            </div>
            <div>
              <p style={roiFootLabel}>{RO ? RO.operatingExpenses : 'Λειτουργικά έξοδα'}</p>
              {/* Το ποσοστό μόνο: τα ποσά είναι τα «Ετήσια έξοδα» των Στοιχείων
                  και η διάρκεια είναι το πεδίο από πάνω, δεν ξαναγράφονται. */}
              <p style={roiFootValue}>{fp(opexPctOfRent)}{RO ? RO.ofIncome : ' των εσόδων'}</p>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}

// Επενδυτική ανάλυση IRR/NPV/DSCR
export function DealSection({
  holdYears, setHoldYears, rentGrowth, setRentGrowth, discountRate, setDiscountRate, sellCosts, setSellCosts,
  deal, nAppr, apprTouched, apprRef, opexPctOfRent, ltv, loanRate, nLoanYears, nSellCosts,
}: {
  holdYears: '5' | '10' | '20'; setHoldYears: SetState<'5' | '10' | '20'>;
  rentGrowth: string; setRentGrowth: SetState<string>; discountRate: string; setDiscountRate: SetState<string>;
  sellCosts: string; setSellCosts: SetState<string>; deal: DealResult; nAppr: number; apprTouched: boolean;
  apprRef: { pct: number; fromYear: number; toYear: number; years: number };
  opexPctOfRent: number; ltv: string; loanRate: string; nLoanYears: number; nSellCosts: number;
}) {
  const RO = useAppEn('returns');
  const G = useGlossary();
  return (
    <Section title={RO ? RO.investmentAnalysis : 'Επενδυτική ανάλυση'} sub={RO ? RO.irrNpvDscrBuying : 'IRR\u00a0·\u00a0NPV\u00a0·\u00a0DSCR'}>
      {/* ΤΕΣΣΕΡΑ ΧΕΙΡΙΣΤΗΡΙΑ ΜΕ ΤΡΙΑ ΧΕΙΡΟΓΡΑΦΑ ΠΛΑΤΗ (128, 158, 148) ΚΑΙ
          ΕΝΑ ΧΩΡΙΣ. Η ετικέτα «Επιτόκιο προεξόφλησης» δεν χωρούσε στα 158
          και τύλιγε σε δύο σειρές, οπότε το πεδίο της κατέβαινε και έσπαγε
          τη γραμμή. Τέσσερις ίσες στήλες, μία γραμμή βάσης. */}
      <div {...fixedCols(4, 12)} style={{ ...fixedCols(4, 12).style, marginBottom: 14 }}>
        <div><label style={fieldLabelStyle}>{RO ? RO.holdingHorizon : 'Ορίζοντας κατοχής'}</label><SegmentControl ariaLabel={RO ? RO.holdingHorizon : 'Ορίζοντας κατοχής'} value={holdYears} onChange={v => setHoldYears(v as typeof holdYears)} options={RO ? yearOpts(5, 10, 20).map(o => ({ ...o, label: RO.yearsN(Number(o.value)) })) : yearOpts(5, 10, 20)} /></div>
        <NumberInput label={RO ? RO.rentGrowth : 'Αύξηση ενοικίου'} value={rentGrowth} onChange={setRentGrowth} suffix="%" />
        <NumberInput label={RO ? RO.discountRate : 'Επιτόκιο προεξόφλησης'} value={discountRate} onChange={setDiscountRate} suffix="%" labelInfo={<TermInfo term={RO ? RO.discountRate : 'Επιτόκιο προεξόφλησης'} text={G.npv} />} />
        {/* Τα κόστη πώλησης ήταν σταθερά 3% μέσα στην κλήση: αφαιρούνταν από
            το προϊόν της πώλησης και άρα από το IRR, χωρίς να φαίνονται. */}
        <NumberInput label={RO ? RO.sellingCosts : 'Κόστη πώλησης'} value={sellCosts} onChange={setSellCosts} suffix="%" max={15}
          labelInfo={<TermInfo term={RO ? RO.sellingCosts : 'Κόστη πώλησης'} text={RO ? RO.costsTheSellerBears : 'Κόστη που βαρύνουν τον πωλητή στην έξοδο: μεσιτική αμοιβή, τυπικά περίπου 2% συν ΦΠΑ, νομικός και συμβολαιογραφικός έλεγχος, τεχνικά πιστοποιητικά. Ο φόρος μεταβίβασης 3% βαρύνει τον αγοραστή, γι’ αυτό δεν περιλαμβάνεται εδώ. Προεπιλογή 3%· αλλάζει αν τα κόστη είναι γνωστά.'} />} />
      </div>
      {/* Τέσσερις δείκτες με πολύ διαφορετικό μήκος — ποσοστό, ποσό, λόγος
          και πολλαπλασιαστής. Ενα μέγεθος για όλη τη σειρά, από το
          μακρύτερο: αλλιώς το «1,35» θα γραφόταν μεγαλύτερο από την
          καθαρή παρούσα αξία επειδή είναι απλώς κοντύτερο. */}
      {(()=>{ const irr=Number.isFinite(deal.irrPct) ? fpSigned(deal.irrPct) : fp(0), npv=feSigned(deal.npv),
                    dscr=Number.isFinite(deal.dscr) ? fn(deal.dscr, 2) : '∞', em=`${fn(deal.equityMultiple, 2)}×`,
                    w=widestOf(irr, npv, dscr, em); return (
      <div {...fixedCols(4, 12, 'stretch')}>
        <Tile nested label="IRR" value={irr} chars={w} info={<TermInfo term="IRR" text={G.irr} />} />
        <Tile nested label={RO ? RO.netPresentValue : 'Καθαρή παρούσα αξία'} value={npv} chars={w} info={<TermInfo term={RO ? RO.netPresentValue : 'Καθαρή παρούσα αξία'} text={G.npv} />} />
        <Tile nested label="DSCR" value={dscr} chars={w} info={<TermInfo term="DSCR" text={G.dscr} />} />
        <Tile nested label={RO ? RO.equityMultiple : 'Πολλαπλασιαστής ιδίων'} value={em} chars={w} info={<TermInfo term={RO ? RO.equityMultiple : 'Πολλαπλασιαστής ιδίων'} text={G.equity_multiple} />} />
      </div>) })()}
      {/* ΜΙΑ ΠΑΡΑΓΡΑΦΟΣ ΠΟΥ ΕΚΡΥΒΕ ΕΝΑΝ ΠΙΝΑΚΑ. Οι έξι παραδοχές ήταν σε
          τρέχον κείμενο, χωρισμένες με κόμματα, ανάμεσα σε δύο εξηγήσεις:
          για να βρεις με ποιο επιτόκιο υπολογίστηκε η NPV έπρεπε να
          διαβάσεις πενήντα λέξεις. Ό,τι είναι ζευγάρι «όνομα, τιμή» δεν
          είναι πρόταση, είναι γραμμή. */}
      <div style={{ marginTop: 14, padding: '12px 14px', borderRadius: T.radius.popup, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
        <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-secondary)', fontFamily: SANS, margin: '0 0 10px' }}>{RO ? RO.theAssumptionsOfThe : 'Οι παραδοχές του υπολογισμού'}</p>
        <div {...fixedCols(3, 14, 'start')}>
          {[
            [(RO ? RO.propertyAppreciation : 'Ανατίμηση ακινήτου'), fp(nAppr), apprTouched ? (RO ? RO.yourOwnAssumption : 'καταχωρημένη τιμή') : (RO ? RO.bankOfGreeceIndex(apprRef.fromYear, apprRef.toYear) : `δείκτης ΤτΕ ${apprRef.fromYear} ως ${apprRef.toYear}`)],
            [(RO ? RO.rentGrowth : 'Αύξηση ενοικίου'), fp(parseFloat(rentGrowth) || 0), (RO ? RO.aYear2 : 'τον χρόνο')],
            [(RO ? RO.operatingExpenses : 'Λειτουργικά έξοδα'), fp(opexPctOfRent), (RO ? RO.ofIncome2 : 'των εσόδων')],
            [(RO ? RO.loan : 'Δάνειο'), fp(parseFloat(ltv) || 0), (RO ? RO.ofTheValueAt(fp(parseFloat(loanRate) || 0)) : `της αξίας, με επιτόκιο ${fp(parseFloat(loanRate) || 0)}`)],
            [(RO ? RO.loanTerm : 'Διάρκεια δανείου'), (RO ? RO.loanYearsN(nLoanYears) : `${nLoanYears} έτη`), (RO ? RO.holdingHorizonYears(holdYears) : `ορίζοντας κατοχής ${holdYears} έτη`)],
            [(RO ? RO.discountRate : 'Επιτόκιο προεξόφλησης'), fp(parseFloat(discountRate) || 0), (RO ? RO.forTheNetPresent : 'για την καθαρή παρούσα αξία')],
          ].map(([l, v, sub]) => (
            <div key={l}>
              <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', margin: 0, fontFamily: SANS }}>{l}</p>
              <p className="po-fig" style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', margin: '2px 0 0', fontFamily: SANS, fontVariantNumeric: 'tabular-nums' }}>{v}</p>
              <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', margin: '1px 0 0', fontFamily: SANS, lineHeight: 1.4 }}>{sub}</p>
            </div>
          ))}
        </div>
      </div>
      <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', margin: '12px 0 0', fontFamily: SANS, lineHeight: 1.55 }}>
        {/* Μένουν τα τρία ποσά που χαρακτηρίζουν τους δείκτες από πάνω.
            Ο ορισμός του IRR και η επιφύλαξη «όχι επενδυτική συμβουλή»
            έφυγαν: η δεύτερη γραφόταν ΤΕΤΑΡΤΗ φορά στην ίδια καρτέλα και
            ζει στην κάρτα των πηγών. */}{RO ? RO.saleAtTheEnd : 'Πώληση στο τέλος του ορίζοντα: καθαρό προϊόν '}{fe(deal.saleProceeds)}{RO ? RO.afterSellingCosts : ', μετά τα κόστη πώλησης '}{fp(nSellCosts)}{RO ? RO.andTheLoanBalance : ' και το υπόλοιπο του δανείου '}{fe(deal.loanBalanceAtExit)}.{' '}
        <InfoHint label={RO ? RO.whatTheIrrMeasures : 'Τι μετρά το IRR'}>
          <span style={{ display: 'block' }}>{RO ? RO.theIrrIncludesThe : 'Το IRR ενσωματώνει τη χρονική αξία του χρήματος και την έξοδο: ένα ευρώ σήμερα δεν είναι ίδιο με ένα ευρώ στο τέλος του ορίζοντα και η πώληση μετρά όσο και τα ενοίκια.'}</span>
        </InfoHint>
      </p>
    </Section>
  );
}

// Ανάλυση ευαισθησίας & αντοχή
export function SensitivitySection({ scenarios, term, breakEvenOcc }: {
  scenarios: SensitivityRow[]; term: 'long' | 'short'; breakEvenOcc: number | null;
}) {
  const RO = useAppEn('returns');
  const G = useGlossary();
  return (
    <Section title={RO ? RO.sensitivityAnalysis : 'Ανάλυση ευαισθησίας'} sub={RO ? RO.howTheInvestmentCopes : 'Επιτόκιο και ανατίμηση'} info={G.sensitivity}>
      {/* ═══ ΠΙΝΑΚΑΣ, ΟΧΙ ΠΛΕΓΜΑ ΑΠΟ divs ══════════════════════════════════
          ΤΙ ΗΤΑΝ. Τρία σενάρια επί τρία μεγέθη, χτισμένα με δύο `display:
          grid` — ένα για την κεφαλίδα, ένα ανά γραμμή — και το ΙΔΙΟ
          `1.6fr 1fr 1fr 1fr` γραμμένο δύο φορές. Δεκαέξι κελιά που
          ΜΟΙΑΖΑΝ πίνακας χωρίς να είναι: ο αναγνώστης οθόνης τα διάβαζε
          ως δεκαέξι ασύνδετα κείμενα, χωρίς «Δυσμενές, Απόδοση ιδίων».
          ΤΩΡΑ. Οι δύο δηλώσεις πλάτους έγιναν ΕΝΑ `<colgroup>` με
          `.tbl-fixed`· το χειρόγραφο `overflowX: auto` με `minWidth: 460`
          έγινε `.po-scroll-x` με `--tbl-min`. Η ίδια πληροφορία ήταν ήδη
          πίνακας στην αναφορά HTML κι στο PDF — μόνο η οθόνη έμενε πίσω.
          Το `.po-fig-card` κρατά την αποκάλυψη του τόνου στην αιώρηση κι
          κάθεται πάνω στο ΙΔΙΟ το κουτί: σε εσωτερικό στοιχείο το
          `overflow: hidden` της `.po-table-box` θα έκοβε το δαχτυλίδι
          εστίασης του πληκτρολογίου. */}
      <div className="po-table-box po-fig-card" tabIndex={0}>
        <div className="po-scroll-x">
          {/* Η ΡΟΗ ΘΕΛΕΙ ΤΗ ΦΑΡΔΙΑ ΣΤΗΛΗ. Ενα αρνητικό ποσό τεσσάρων ψηφίων
              («−3.060,33€») δεν χωρούσε στα 100 εικονοστοιχεία του 21,8%
              και ξεχείλιζε, χάνοντας τη δεξιά στοίχιση με τις διπλανές. */}
          <table className="po-table tbl-fixed" style={{ '--tbl-min': '480px' }}>
            {/* Ο τίτλος γράφεται ήδη από το `Section` ακριβώς από πάνω:
                ορατή ταινία τίτλου εδώ θα τον έλεγε δεύτερη φορά. Η λεζάντα
                μένει για όποιον ακούει τον πίνακα αντί να τον βλέπει. */}
            <caption className="sr-only">{RO ? RO.sensitivityAnalysis : 'Ανάλυση ευαισθησίας'}</caption>
            <colgroup>
              <col style={{ width: '32%' }} />
              <col style={{ width: '20%' }} />
              <col style={{ width: '20%' }} />
              <col style={{ width: '28%' }} />
            </colgroup>
            <thead>
              <tr>
                {[(RO ? RO.scenario : 'Σενάριο'), (RO ? RO.totalReturn : 'Συνολική απόδοση'), (RO ? RO.returnOnEquity2 : 'Απόδοση ιδίων'), (RO ? RO.annualCashFlow : 'Ετήσια ροή')].map((h, i) => (
                  <th key={h} scope="col" className={i === 0 ? undefined : 'num'}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scenarios.map(s => (
                /* Η γραμμή του βασικού σεναρίου κρατά ΤΟ ΙΔΙΟ φόντο που είχε.
                   Η `tr.is-on` θα την έβαφε με τον τόνο της επιλογής, που εδώ
                   λέει ψέματα: κανείς δεν την επέλεξε — είναι το σενάριο των
                   τρεχουσών παραδοχών. */
                /* ΚΑΙ ΣΤΗΝ ΚΕΦΑΛΙΔΑ ΤΗΣ ΓΡΑΜΜΗΣ. Το κελί `th` έχει δικό του φόντο
                   (κολλημένη πρώτη στήλη), οπότε ο τόνος σταματούσε στο «Βασικό»
                   και η γραμμή φαινόταν κομμένη στα δύο. */
                <tr key={s.key} style={{ background: s.key === 'base' ? 'var(--bg-elevated)' : undefined }}>
                  <th scope="row" style={s.key === 'base' ? { background: 'var(--bg-elevated)' } : undefined}>
                    <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)', margin: 0, fontFamily: SANS }}>{RO ? RO.sensLabel[s.key] ?? s.label : s.label}</p>
                    <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', margin: '1px 0 0', fontFamily: SANS }}><Dots>{RO ? sensNoteEn(RO, s.key) ?? s.note : s.note}</Dots></p>
                  </th>
                  {/* Η κεφαλίδα της γραμμής πιάνει δύο γραμμές, το ποσό μία:
                      με στοίχιση στην κορυφή —την προεπιλογή του `.po-table`—
                      το ποσό θα κάθεται δίπλα στο «Δυσμενές» κι όχι στη μέση
                      της γραμμής, όπως το είχε το `alignItems: center`. */}
                  <td className="num" style={{ verticalAlign: 'middle' }}>
                    <span className="po-fig" style={{ fontSize: 'var(--fs-base)', fontWeight: 600, fontFamily: SANS }}>{fpSigned(s.totalReturn)}</span>
                  </td>
                  <td className="num" style={{ verticalAlign: 'middle' }}>
                    <span className="po-fig" data-tone={s.roe >= 0 ? undefined : 'negative'} style={{ fontSize: 'var(--fs-base)', fontWeight: 600, fontFamily: SANS }}>{fpSigned(s.roe)}</span>
                  </td>
                  <td className="num" style={{ verticalAlign: 'middle' }}>
                    <span className="po-fig" data-tone={s.cashFlow >= 0 ? undefined : 'negative'} style={{ fontSize: 'var(--fs-base)', fontWeight: 600, fontFamily: SANS }}>{feSigned(s.cashFlow)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {term === 'short' && breakEvenOcc !== null && (
        <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
          <p style={{ margin: 0, fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: SANS, fontWeight: 600 }}><GlueTail text={`${RO ? RO.breakEvenOccupancy : 'Πληρότητα ισοσκελισμού: '}${isFinite(breakEvenOcc) ? fp(Math.min(100, breakEvenOcc)) : (RO ? RO.notAchievable : 'μη εφικτή')}`}><TermInfo term={RO ? RO.breakEvenOccupancy2 : 'Πληρότητα ισοσκελισμού'} text={G.break_even} /></GlueTail>
          </p>
          <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', fontFamily: SANS, lineHeight: 1.5 }}>
            {isFinite(breakEvenOcc) && breakEvenOcc <= 100
              ? (RO ? RO.aboveThisOccupancyThe : `Πάνω από αυτό το ποσοστό πληρότητας, τα καθαρά έσοδα της βραχυχρόνιας ξεπερνούν τα καθαρά της μακροχρόνιας μίσθωσης (προ φόρου).`)
              : (RO ? RO.withTheCurrentFigures : `Με τα τρέχοντα δεδομένα, η βραχυχρόνια δύσκολα ξεπερνά τη μακροχρόνια: η μακροχρόνια μίσθωση φαίνεται προτιμότερη.`)}
          </p>
        </div>
      )}
    </Section>
  );
}
