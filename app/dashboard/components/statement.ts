// ═══════════════════════════════════════════════════════════════════════════
// printPropertyStatement — επαγγελματική εκτυπώσιμη «Αναφορά ακινήτου» (A4 PDF).
//
// ΑΣΠΡΟΜΑΥΡΟ, λιτό, σαν επίσημο λογιστικό έγγραφο. ΜΟΝΑΔΙΚΟ σημείο χρώματος: το
// σήμα P (λογότυπο brand). Χρήματα με δύο δεκαδικά και «€», αρνητικά με σφιχτό
// «−», ποσοστά «18,00%». Ολοκληρωμένη: ταυτότητα, απόδοση, απολογισμός,
// φορολογική εικόνα, ανάλυση δαπανών. XSS-ασφαλές (rEsc).
//
// ΤΥΠΟΓΡΑΦΙΑ, ΚΕΝΑ ΚΑΙ ΣΤΟΙΧΙΣΗ ΕΡΧΟΝΤΑΙ ΑΠΟ ΤΟ `reportPdf.ts`, όπου ζουν και
// για τα άλλα επτά έγγραφα. Το αρχείο αυτό είχε δικό του αντίγραφο του φύλλου
// στυλ και δικό του αντίγραφο της επικεφαλίδας και των μορφοποιητών — και είχαν
// αποκλίνει. Εδώ μένει μόνο ό,τι είναι πραγματικά ΑΥΤΗΣ της αναφοράς: ο πίνακας
// ταυτότητας του ακινήτου.
// ═══════════════════════════════════════════════════════════════════════════
import { type ReportBranding } from '@/lib/reportBranding';
import { incomeStatement, PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/accounting/statement';
import { rentalBracketsForYear } from '@/lib/billing/greekTax';
import { STR_BUSINESS_LABELS } from '@/lib/facts/strBusiness';
import { ABSENT, fpRate } from '@/lib/core/format';
import { INK, INK_MUTED, PAPER_ALT } from '@/lib/print/ink';
import {
  reportHead, reportHeader, reportSection, reportRow, reportKpi, reportDisclaimer,
  openReport, rEsc, rEur, rSigned, rPct, rDate,
} from './reportPdf';

export interface StatementCtx {
  propName: string;
  address?: string;
  postalCode?: string | null;
  propType: string;
  status?: string;
  year: number;
  propValue?: number;
  objValue?: number | null;
  enfia?: number | null;
  sqm?: number | null;
  bedrooms?: number | string | null;
  floor?: number | string | null;
  yearBuilt?: number | string | null;
  energyClass?: string | null;
  atak?: string | null;
  ownership?: number | null;
  coOwners?: string[] | null;
  shortTerm?: boolean;
  monthlyRent: number;
  /** Το ενοίκιο βγήκε από τον στόχο, όχι από ενοικιαστή: τυπώνεται ως εκτίμηση. */
  rentIsEstimate?: boolean;
  annualRent: number;
  grossYield: number;
  netYield: number;
  expensesYTD: number;
  categories: [string, number][];
  /**
   * Ο φόρος όπως τον δείχνει η οθόνη: το μερίδιο του ακινήτου στον φόρο του
   * φορολογούμενου (lib/accounting/taxpayerIncome.ts). Χωρίς αυτό, ο φόρος του
   * ακινήτου σαν να ήταν μόνο του.
   */
  taxShare?: { tax: number; ofPortfolio: boolean; /** Επιχειρηματικό εισόδημα βραχυχρόνιας: ο φόρος δεν υπολογίζεται και η αναφορά γράφει το γιατί. */ strBusinessNote?: string };
  branding?: ReportBranding | null;
}

const s = (v: unknown) => (v == null || v === '' ? '' : String(v));

// Ο πίνακας ταυτότητας του ακινήτου — δύο ζεύγη «ετικέτα / τιμή» ανά γραμμή.
// Δεν τον έχει κανένα άλλο έγγραφο, οπότε μένει εδώ και όχι στο κοινό φύλλο.
const IDENTITY_CSS = `
  .idt{table-layout:fixed}
  .idt td{padding:7px 14px 7px 0;font-size:12px;border-bottom:1px solid ${PAPER_ALT};vertical-align:top}
  .idt .k{color:${INK_MUTED};font-size:12px;width:20%;padding-right:12px}
  .idt .v{color:${INK};font-weight:600;width:30%}
  .idt .vlast{padding-right:0}
`;

export function printPropertyStatement(c: StatementCtx): void {
  // Η ΑΝΑΦΟΡΑ ΕΙΧΕ ΕΤΟΣ ΣΤΟΝ ΤΙΤΛΟ ΚΑΙ ΚΛΙΜΑΚΑ ΑΛΛΗΣ ΧΡΟΝΙΑΣ. Δύο σειρές πιο
  // κάτω τυπώνεται «Φόρος εισοδήματος (κλίμακα {c.year})», ενώ ο υπολογισμός
  // έπαιρνε πάντα την προεπιλογή — τη νέα κλίμακα. Μια αναφορά του 2025, δηλαδή
  // αυτή που εκτυπώνεται τώρα για τη δήλωση, έβγαζε 700€ λιγότερο φόρο σε
  // 20.000€ ενοίκια και το έλεγε «κλίμακα 2025». Η κλίμακα ακολουθεί το έτος.
  const st = incomeStatement({
    regime: 'individual_longterm', grossIncome: c.annualRent,
    brackets: rentalBracketsForYear(c.year),
  });
  // ΙΔΙΟΣ ΦΟΡΟΣ ΜΕ ΤΗΝ ΟΘΟΝΗ (02.10.2026). Το PDF υπολόγιζε τον φόρο σαν να ήταν
  // το ακίνητο το μόνο του φορολογούμενου, ενώ το πλακίδιο της Επισκόπησης δείχνει
  // το μερίδιό του στον συνολικό φόρο: με δύο ακίνητα, δύο διαφορετικοί αριθμοί.
  const tax = c.taxShare ? c.taxShare.tax : st.incomeTax;
  const strNote = c.taxShare?.strBusinessNote;
  const net = c.annualRent - c.expensesYTD - tax;
  const preTax = c.annualRent - c.expensesYTD;
  // Η ΚΑΘΑΡΗ ΑΠΟΔΟΣΗ ΒΓΑΙΝΕΙ ΑΠΟ ΤΑ ΠΟΣΑ ΠΟΥ ΤΥΠΩΝΟΝΤΑΙ ΔΙΠΛΑ ΤΗΣ. Ερχόταν έτοιμη από
  // την οθόνη, με άλλη βάση δαπανών (προβολή χρονιάς) από τις «Συνολικές δαπάνες»
  // της ίδιας σελίδας: 12.000€ έσοδα, 2.200€ δαπάνες, αξία 200.000€ έγραφε 4,50%
  // δίπλα σε καθαρό 9.800€, δηλαδή 4,90%.
  const netYield = c.propValue && c.propValue > 0 ? (preTax / c.propValue) * 100 : c.netYield;
  const effRate = c.annualRent > 0 ? (tax / c.annualRent) * 100 : 0;
  const own = c.ownership != null && c.ownership > 0 && c.ownership <= 100 ? c.ownership : null;
  const totalCat = c.categories.reduce((sum, [, v]) => sum + v, 0);
  const cats = [...c.categories].sort((a, b) => b[1] - a[1]);
  const leaseType = c.shortTerm ? 'Βραχυχρόνια (Airbnb / Booking)' : 'Μακροχρόνια';
  const rentLabel = c.shortTerm ? 'Μηνιαίο έσοδο (εκτίμηση)' : c.rentIsEstimate ? 'Μηνιαίο ενοίκιο (στόχος, εκτίμηση)' : 'Μηνιαίο ενοίκιο';

  const addr = [s(c.address), c.postalCode ? `Τ.Κ. ${s(c.postalCode)}` : ''].filter(Boolean).join(' · ');
  const info: [string, string][] = ([
    ['Διεύθυνση', addr], ['Τύπος', s(c.propType)], ['Εμβαδόν', c.sqm ? `${s(c.sqm)} τ.μ.` : ''],
    ['Υπνοδωμάτια', s(c.bedrooms)], ['Όροφος', s(c.floor)], ['Έτος κατασκευής', s(c.yearBuilt)],
    ['Ενεργειακή κλάση', s(c.energyClass)], ['ΑΤΑΚ', s(c.atak)], ['Κατάσταση', s(c.status)],
    ['Είδος μίσθωσης', leaseType], ['Ποσοστό ιδιοκτησίας', own != null ? rPct(own) : ''],
    ['Αντικειμενική αξία', c.objValue ? rEur(c.objValue) : ''],
  ] as [string, string][]).filter(([, v]) => v !== '');

  const infoRows = (() => {
    let out = '';
    for (let i = 0; i < info.length; i += 2) {
      const a = info[i], b = info[i + 1];
      out += `<tr><td class="k">${rEsc(a[0])}</td><td class="v">${rEsc(a[1])}</td>`
        + `<td class="k">${b ? rEsc(b[0]) : ''}</td><td class="v vlast">${b ? rEsc(b[1]) : ''}</td></tr>`;
    }
    return out;
  })();

  const coOwnersLine = own != null && own < 100 && c.coOwners && c.coOwners.filter(Boolean).length
    ? `<div class="note"><span class="muted">Συνιδιοκτήτες:</span> ${rEsc(c.coOwners.filter(Boolean).join(', '))}</div>` : '';

  const catRows = cats.length
    ? cats.map(([name, amt]) => `<tr><td>${rEsc(name)}</td><td class="n">${rEsc(rEur(amt))}</td><td class="np">${rEsc(rPct(totalCat > 0 ? (amt / totalCat) * 100 : 0))}</td></tr>`).join('')
      + `<tr class="result"><td>Σύνολο δαπανών</td><td class="n">${rEsc(rEur(totalCat))}</td><td class="np">${rEsc(totalCat > 0 ? rPct(100) : '')}</td></tr>`
    : `<tr><td colspan="3" class="empty">Δεν έχουν καταχωρηθεί δαπάνες για το ${rEsc(String(c.year))}.</td></tr>`;

  const subtitle = [c.propType, c.sqm ? `${c.sqm} τ.μ.` : '', leaseType, c.status].filter(Boolean).map(x => rEsc(String(x))).join(' · ');
  const ownerShare = own != null && own < 100
    ? `<div class="note"><span class="muted">Αναλογία ιδιοκτήτη (${rEsc(rPct(own))}):</span> έσοδα <strong class="tnum">${rEsc(rEur(c.annualRent * own / 100))}</strong> · ${strNote ? 'καθαρό πριν από τον φόρο εισοδήματος' : 'καθαρό αποτέλεσμα'} <strong class="tnum">${rEsc(rSigned(net * own / 100))}</strong></div>` : '';
  const disclaimer = `Η παρούσα αναφορά έχει ενημερωτικό χαρακτήρα και δεν αποτελεί επίσημο φορολογικό ή λογιστικό έγγραφο. ${strNote ? '' : `Ο εκτιμώμενος φόρος υπολογίζεται με την προοδευτική κλίμακα ενοικίων ${c.year} και την τεκμαρτή έκπτωση δαπανών ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)} (μακροχρόνια μίσθωση φυσικού προσώπου)${c.shortTerm ? ', ενώ στη βραχυχρόνια προστίθενται κατά περίπτωση τέλος ανθεκτικότητας κλιματικής κρίσης και τέλος παρεπιδημούντων' : ''}. `}Πριν από κάθε υποβολή, επιβεβαίωσε τα ποσά με τον λογιστή ή την ΑΑΔΕ.`;

  const html = reportHead(`Αναφορά ακινήτου · ${c.propName}`, IDENTITY_CSS)
    + `<body><div class="page">`
    + reportHeader(c.branding, 'Αναφορά ακινήτου', {
        rightValue: rDate(), rightNote: `Περίοδος αναφοράς: ${c.year}`,
      })
    + `
  <h1>${rEsc(c.propName)}</h1>
  ${subtitle ? `<div class="sub">${subtitle}</div>` : ''}

  ${reportSection('Στοιχεία ακινήτου')}
  <table class="idt"><colgroup><col style="width:17%"><col style="width:33%"><col style="width:17%"><col style="width:33%"></colgroup>${infoRows}</table>
  ${coOwnersLine}

  ${reportSection('Σύνοψη απόδοσης')}
  <div class="kpis">
    ${reportKpi(rentLabel, rEur(c.monthlyRent))}
    ${reportKpi('Μεικτή απόδοση', rPct(c.grossYield))}
    ${reportKpi('Καθαρή απόδοση προ φόρου', rPct(netYield))}
    ${reportKpi('Αξία ακινήτου', c.propValue ? rEur(c.propValue) : ABSENT)}
  </div>

  ${reportSection(`Ετήσιος απολογισμός ${c.year}`)}
  <table><tbody>
    ${reportRow(c.rentIsEstimate ? 'Ακαθάριστα έσοδα (ενοίκια, εκτίμηση)' : 'Ακαθάριστα έσοδα (ενοίκια)', rEur(c.annualRent))}
    ${reportRow('Συνολικές δαπάνες', `−${rEur(c.expensesYTD)}`)}
    ${strNote
      ? (tax > 0 ? reportRow(STR_BUSINESS_LABELS.longTax, `−${rEur(tax)}`) : '') + reportRow(STR_BUSINESS_LABELS.net, rSigned(net), 'result')
      : reportRow('Καθαρό αποτέλεσμα προ φόρου', rSigned(preTax), 'sub') + reportRow('Φόρος εισοδήματος', `−${rEur(tax)}`) + reportRow('Καθαρό αποτέλεσμα', rSigned(net), 'result')}
  </tbody></table>
  ${ownerShare}

  ${reportSection(`Φορολογική εικόνα ${c.year}`)}
  ${strNote ? `<div class="note">${rEsc(strNote)}</div>` : `<table><tbody>
    ${reportRow('Ακαθάριστο εισόδημα ενοικίων', rEur(st.grossIncome))}
    ${reportRow(`Τεκμαρτή έκπτωση δαπανών (${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)})`, `−${rEur(st.presumptiveDeduction)}`)}
    ${reportRow('Φορολογητέο εισόδημα', rEur(st.taxableIncome), 'sub')}
    ${reportRow(c.taxShare?.ofPortfolio ? `Φόρος εισοδήματος, μερίδιο ακινήτου (κλίμακα ${c.year})` : `Φόρος εισοδήματος (κλίμακα ${c.year})`, rEur(tax))}
    ${reportRow('Πραγματικός συντελεστής φόρου', rPct(effRate))}
  </tbody></table>`}

  ${reportSection(`Ανάλυση δαπανών ${c.year}`)}
  <table>
    <thead><tr><th>Κατηγορία</th><th class="n">Ποσό</th><th class="np">Ποσοστό</th></tr></thead>
    <tbody>${catRows}</tbody>
  </table>

  ${reportDisclaimer(disclaimer, c.branding)}
</div></body></html>`;

  openReport(html);
}
