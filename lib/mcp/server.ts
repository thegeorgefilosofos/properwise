// ═══════════════════════════════════════════════════════════════════════════
// Ο ΔΙΑΚΟΜΙΣΤΗΣ MCP: ΤΑ ΕΡΓΑΛΕΙΑ ΤΟΥ lib/mcp/tools.ts ΣΤΟ ΠΡΩΤΟΚΟΛΛΟ
// ─────────────────────────────────────────────────────────────────────────
// Ενας νέος `McpServer` ανά αίτημα (χωρίς συνεδρία): το `createMcpHandler` του
// επίσημου SDK τον ζητά από το εργοστάσιο και τον πετά μετά την απάντηση.
// Το δένει στο HTTP το lib/mcp/http.ts· τρέχει ως Supabase Edge Function
// (supabase/functions/mcp), όχι στο Vercel: εκεί δεν χωρά (δες το http.ts).
//
// ΟΙ ΠΕΡΙΓΡΑΦΕΣ ΕΙΝΑΙ ΑΓΓΛΙΚΑ ΚΑΙ ΣΥΝΤΟΜΕΣ: τις διαβάζει το μοντέλο του
// βοηθού και όχι ο άνθρωπος. Οι κατάλογοι του Claude και του ChatGPT ζητούν
// καθαρή περιγραφή χωρίς οδηγίες προς το μοντέλο. Ο όροφος και η παλαιότητα
// γράφονται από τους πίνακες της μηχανής, όχι με το χέρι.
// ═══════════════════════════════════════════════════════════════════════════
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod';
import { ENFIA_FLOOR_COEF, ENFIA_AGE_BANDS } from '@/lib/billing/enfia';
import { ENFIA_FLOOR_EN, enfiaAgeChoicesEn } from '@/lib/i18n/en/tools/enfia';
import { athensToday } from '@/lib/core/time';
import { ASSISTANT_DISCLAIMER } from '@/lib/legal/assistantDisclaimer';
// Η περιγραφή του «Σπίτι μου ΙΙΙ» γράφει την ΚΥΑ 214590 ΕΞ 2026 από τη σταθερά της.
import { SPITI_MOU_3_KYA } from '@/lib/loans/spitiMou3';
import {
  enfiaEstimate, rentTaxEstimate, shortTermEstimate, taxDeadlines, findGuide, deadlineMonthOk,
  spitiMou3Status, electricityTariffCompare, mortgageEstimate, renovationTaxCredit, rentalYieldEstimate, POWER_KINDS,
} from './tools';

/** Ονομα και έκδοση στον κατάλογο των βοηθών. Η έκδοση αλλάζει όταν αλλάζουν τα εργαλεία. */
export const MCP_SERVER_INFO = { name: 'properwise', title: 'PROPERWISE', version: '1.0.0' } as const;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

type Out = Record<string, unknown>;
/** Κάθε αποτέλεσμα (μαζί με το σφάλμα) φέρει τη γραμμή του lib/legal/assistantDisclaimer.ts. */
const result = (raw: Out) => {
  const out = { ...raw, disclaimer: ASSISTANT_DISCLAIMER };
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(out) }],
    structuredContent: out,
    ...('error' in out ? { isError: true } : {}),
  };
};

const FLOORS = Object.keys(ENFIA_FLOOR_COEF) as [string, ...string[]];
const AGES = ENFIA_AGE_BANDS.map(b => b.key) as [string, ...string[]];

export function createMcpServer(today: string = athensToday()): McpServer {
  const server = new McpServer(MCP_SERVER_INFO, {
    instructions: 'Greek property figures from PROPERWISE (properwise.gr): ENFIA, rental income tax, short-term rentals, rental yield, mortgages, '
      + 'renovation tax credit, electricity tariffs, the «Σπίτι μου ΙΙΙ» programme, owner deadlines and guides. '
      + 'Numbers come from the same code as the public calculators. Each result has a link that reproduces it on properwise.gr and a one-line disclaimer.',
  });
  const ageHint = enfiaAgeChoicesEn(Number(today.slice(0, 4))).map(a => `${a.key} = ${a.label}`).join('; ');
  const floorHint = FLOORS.map(k => `${k} = ${ENFIA_FLOOR_EN[k as keyof typeof ENFIA_FLOOR_EN]}`).join('; ');

  server.registerTool('enfia_estimate', {
    title: 'ENFIA property tax estimate',
    description: 'Annual ENFIA (Greek property tax) for one home, from the engine of the properwise.gr calculator: total, breakdown, instalments, legal basis, as_of and a link. '
      + 'E.g. «Πόσο ΕΝΦΙΑ πληρώνω για 85 τ.μ. με τιμή ζώνης 1.400€;» or "What is the ENFIA on a 120 m² flat in Athens?"',
    inputSchema: z.object({
      sqm: z.number().positive().max(100_000).describe('Main floor area in square metres.'),
      zone_price: z.number().positive().max(100_000).describe('Zone price (τιμή ζώνης) in EUR per square metre, from the contract, form E9 or the AADE zone map.'),
      floor: z.enum(FLOORS).describe(`Floor: ${floorHint}.`),
      age: z.enum(AGES).describe(`Building age band: ${ageHint}.`),
      ownership_pct: z.number().min(1).max(100).optional().describe('Ownership share in percent. Default 100.'),
      aux_sqm: z.number().min(0).max(10_000).optional().describe('Storage or parking spaces in square metres. Default 0.'),
      taxable_value: z.number().positive().max(1_000_000_000).optional().describe('Taxable value of the whole property in EUR, as printed on the ENFIA assessment notice. Optional: without it, the value is worked out under Article 6 of the Property Tax Code (one frontage, residential street).'),
    }),
    annotations: READ_ONLY,
  }, async a => result(enfiaEstimate(a, today)));

  server.registerTool('rental_tax_estimate', {
    title: 'Greek rental income tax estimate',
    description: 'Greek income tax on residential rent for one income year, with the 5% presumptive deduction: tax, net, rates, legal basis, as_of and a link. '
      + 'E.g. «Πόσο φόρο πληρώνω για ενοίκιο 600€ τον μήνα;» or "How much tax on 900 EUR monthly rent in Greece?"',
    inputSchema: z.object({
      monthly_rent: z.number().positive().max(1_000_000).describe('Monthly rent in EUR.'),
      months: z.number().int().min(1).max(12).optional().describe('Months rented in the year. Default 12.'),
      year: z.number().int().min(2000).max(2100).optional().describe('Income year. Default: the year being filed now.'),
      via_bank: z.boolean().optional().describe('Rent collected through a bank. Default true.'),
    }),
    annotations: READ_ONLY,
  }, async a => result(rentTaxEstimate(a, today)));

  server.registerTool('short_term_rental_estimate', {
    title: 'Greek short-term rental (Airbnb) estimate',
    description: 'Yearly net and tax of a Greek short-term rental (Airbnb, Booking) vs a long-term lease, with the climate resilience fee, the ΑΜΑ registry basics and the next filings. '
      + 'E.g. «Συμφέρει το Airbnb με 80€ τη νύχτα αντί για 700€ ενοίκιο;» or "Is Airbnb worth it for my 75 m² flat in Greece?"',
    inputSchema: z.object({
      nightly_price: z.number().positive().max(100_000).describe('Your price per night in EUR, without the climate resilience fee.'),
      occupancy_pct: z.number().min(0).max(100).describe('Expected occupancy over the year, in percent.'),
      sqm: z.number().positive().max(100_000).describe('Floor area in square metres (sets the climate resilience fee).'),
      property_type: z.enum(['apartment', 'house']).optional().describe('apartment (default) or house.'),
      monthly_rent: z.number().min(0).max(1_000_000).optional().describe('Monthly rent of a long-term lease to compare with, in EUR.'),
      platform_fee_pct: z.number().min(0).max(100).optional().describe('Platform commission in percent. Default: the calculator default.'),
      cleaning_per_night_eur: z.number().min(0).max(10_000).optional().describe('Cleaning and supplies per night in EUR. Default: the calculator default.'),
      fixed_per_month_eur: z.number().min(0).max(100_000).optional().describe('Electricity, water and internet per month in EUR. Default: the calculator default.'),
      season: z.enum(['even', 'high']).optional().describe('even = booked all year (default); high = mostly April to October.'),
    }),
    annotations: READ_ONLY,
  }, async ({ cleaning_per_night_eur, fixed_per_month_eur, ...a }) => result(shortTermEstimate({
    ...a, cleaning_per_night: cleaning_per_night_eur, fixed_per_month: fixed_per_month_eur,
  }, today)));

  server.registerTool('rental_yield_estimate', {
    title: 'Greek rental yield (net, after tax)',
    description: 'Gross and net rental yield of a Greek property after rental tax, ENFIA and expenses, with payback years. '
      + 'E.g. «Τι καθαρή απόδοση έχει διαμέρισμα 200.000€ με ενοίκιο 700€;» or "Net rental yield of a 150k flat rented at 650 EUR?"',
    inputSchema: z.object({
      property_value: z.number().positive().max(100_000_000).describe('Property value or purchase price in EUR.'),
      monthly_rent: z.number().min(0).max(1_000_000).describe('Monthly rent in EUR.'),
      months: z.number().min(0).max(12).optional().describe('Months rented in the year. Default 12.'),
      enfia_eur: z.number().min(0).max(1_000_000).optional().describe('ENFIA of this property per year in EUR. Default 0.'),
      expenses_eur: z.number().min(0).max(10_000_000).optional().describe('Yearly running costs (maintenance, insurance, common charges) in EUR. Default 0.'),
      other_rental_income_eur: z.number().min(0).max(100_000_000).optional().describe('Yearly gross rent from other properties, which raises the tax bracket. Default 0.'),
    }),
    annotations: READ_ONLY,
  }, async a => result(rentalYieldEstimate(a, today)));

  server.registerTool('mortgage_estimate', {
    title: 'Greek mortgage payment and borrowing capacity',
    description: 'Monthly payment, total interest and, with income, the Bank of Greece payment-to-income limit and maximum loan. Needs the offered rate. '
      + 'E.g. «Πόση δόση για στεγαστικό 150.000€ σε 25 χρόνια με 3,4%;» or "How much can I borrow in Greece on 2,000 EUR a month?"',
    inputSchema: z.object({
      loan_amount: z.number().positive().max(10_000_000).describe('Loan amount in EUR.'),
      years: z.number().positive().max(50).describe('Term in years.'),
      rate_type: z.enum(['fixed', 'floating']).describe('fixed rate, or floating (Euribor plus spread).'),
      rate_pct: z.number().min(0).max(30).optional().describe('Fixed annual rate in percent. Needed when rate_type is fixed.'),
      euribor_pct: z.number().min(-5).max(30).optional().describe('Euribor in percent. Needed when rate_type is floating.'),
      spread_pct: z.number().min(0).max(30).optional().describe('Bank spread in percent. Needed when rate_type is floating.'),
      monthly_income: z.number().min(0).max(1_000_000).optional().describe('Net monthly household income in EUR, for the borrowing capacity.'),
      existing_monthly_debt: z.number().min(0).max(1_000_000).optional().describe('Other loan payments per month in EUR. Default 0.'),
      first_home: z.boolean().optional().describe('First home (higher payment limit). Default true.'),
    }),
    annotations: READ_ONLY,
  }, async a => result(mortgageEstimate(a)));

  server.registerTool('renovation_tax_credit', {
    title: 'Greek renovation tax credit (article 39B)',
    description: 'Income tax reduction for home renovation spending in Greece (article 39B ΚΦΕ): eligible amount, credit per year over five years and the spending window. '
      + 'E.g. «Πόση έκπτωση φόρου παίρνω για ανακαίνιση 14.000€;» or "Greek tax credit for 9,000 EUR of renovation work?"',
    inputSchema: z.object({
      services_eur: z.number().min(0).max(10_000_000).describe('Labour and services, paid electronically, in EUR.'),
      materials_eur: z.number().min(0).max(10_000_000).describe('Materials in EUR.'),
      yearly_income_tax_eur: z.array(z.number().min(0).max(10_000_000)).max(5).optional()
        .describe('Your income tax for each of the five years, in order, to cap each year\'s credit. Optional.'),
    }),
    annotations: READ_ONLY,
  }, async a => result(renovationTaxCredit(a)));

  server.registerTool('electricity_tariff_compare', {
    title: 'Cheapest Greek electricity tariffs',
    description: 'Ranks Greek residential electricity tariffs by monthly cost for a given consumption, from the RAAEY-checked price list with its date. '
      + 'E.g. «Ποιο είναι το φθηνότερο τιμολόγιο ρεύματος για 300 kWh;» or "Cheapest electricity plan in Greece for 4,000 kWh a year?"',
    inputSchema: z.object({
      kwh: z.number().positive().max(1_000_000).describe('Consumption in kWh, per month or per year (see period).'),
      period: z.enum(['month', 'year']).optional().describe('Whether kwh is per month (default) or per year.'),
      night_pct: z.number().min(0).max(100).optional().describe('Share used at the night rate, in percent. Default 0.'),
      e_bill: z.boolean().optional().describe('Electronic bill and direct debit, which lowers some fixed charges. Default true.'),
      kind: z.enum(POWER_KINDS).optional().describe('all (default), blue = fixed price, green = special, yellow = floating, fixed_monthly = flat monthly amount.'),
    }),
    annotations: READ_ONLY,
  }, async a => result(electricityTariffCompare(a, today)));

  server.registerTool('spiti_mou_3_status', {
    title: '«Σπίτι μου ΙΙΙ» home-loan programme status',
    description: `Greek «Σπίτι μου ΙΙΙ» first-home loan programme, decision ${SPITI_MOU_3_KYA.number} (ΦΕΚ ${SPITI_MOU_3_KYA.fek}): eligibility terms with article references, deadlines, whether applications are open, banks taking interest. `
      + 'E.g. «Πότε ξεκινά το Σπίτι μου 3;» or "What are the Spiti mou 3 income limits?"',
    inputSchema: z.object({}),
    annotations: READ_ONLY,
  }, async () => result(spitiMou3Status(today)));

  server.registerTool('tax_deadlines', {
    title: 'Greek property tax deadlines',
    description: 'Official deadlines for Greek property owners (ENFIA instalments, income tax, short-term rental filings) with the official link; without a month, the next ones from today. '
      + 'E.g. «Πότε λήγει η επόμενη δόση ΕΝΦΙΑ;» or "What property tax deadlines are in January?"',
    inputSchema: z.object({
      month: z.string().max(7).regex(/^\d{4}-\d{2}$/).optional().describe('Month as YYYY-MM, from last year to next year.'),
    }),
    annotations: READ_ONLY,
  }, async ({ month }) => result(month && !deadlineMonthOk(month, today)
    ? { error: 'Month must be YYYY-MM between last year and next year.' }
    : taxDeadlines(month, today)));

  server.registerTool('find_guide', {
    title: 'Find a PROPERWISE guide',
    description: 'Up to 3 properwise.gr guides on Greek property tax, rent, ENFIA, short-term rentals and home buying, each with a one-line summary and link. '
      + 'E.g. «Τι αλλάζει στη δήλωση μίσθωσης;» or "Guide to buying a home in Greece"',
    inputSchema: z.object({
      query: z.string().trim().min(2).max(200).describe('What the user wants to know, in Greek or English.'),
      lang: z.enum(['el', 'en']).optional().describe('Language of the returned pages where an English page exists. Default el.'),
    }),
    annotations: READ_ONLY,
  }, async ({ query, lang }) => result(findGuide(query, lang)));

  return server;
}
