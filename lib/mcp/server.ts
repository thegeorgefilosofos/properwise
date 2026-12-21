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
import { enfiaEstimate, rentTaxEstimate, shortTermEstimate, taxDeadlines, findGuide, deadlineMonthOk } from './tools';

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
    instructions: 'Greek property tax figures from PROPERWISE (properwise.gr): ENFIA, rental income tax, short-term rentals, owner deadlines and guides. '
      + 'Numbers come from the same code as the public calculators. Each result has a link that reproduces it on properwise.gr and a one-line disclaimer.',
  });
  const ageHint = enfiaAgeChoicesEn(Number(today.slice(0, 4))).map(a => `${a.key} = ${a.label}`).join('; ');
  const floorHint = FLOORS.map(k => `${k} = ${ENFIA_FLOOR_EN[k as keyof typeof ENFIA_FLOOR_EN]}`).join('; ');

  server.registerTool('enfia_estimate', {
    title: 'ENFIA property tax estimate',
    description: 'Estimate the annual ENFIA (Greek property tax) for one building, with the engine of the public calculator on properwise.gr. '
      + 'Returns the total, breakdown, instalments, legal basis, as_of date and a link that reproduces the result.',
    inputSchema: z.object({
      sqm: z.number().positive().max(100_000).describe('Main floor area in square metres.'),
      zone_price: z.number().positive().max(100_000).describe('Zone price (τιμή ζώνης) in EUR per square metre, from the contract, form E9 or the AADE zone map.'),
      floor: z.enum(FLOORS).describe(`Floor: ${floorHint}.`),
      age: z.enum(AGES).describe(`Building age band: ${ageHint}.`),
      ownership_pct: z.number().min(1).max(100).optional().describe('Ownership share in percent. Default 100.'),
      aux_sqm: z.number().min(0).max(10_000).optional().describe('Storage or parking spaces in square metres. Default 0.'),
    }),
    annotations: READ_ONLY,
  }, async a => result(enfiaEstimate(a, today)));

  server.registerTool('rental_tax_estimate', {
    title: 'Greek rental income tax estimate',
    description: 'Estimate Greek income tax on residential rent for one income year, with the presumptive deduction, using the engine of the public calculator on properwise.gr. '
      + 'Returns tax, net income, rates, legal basis, as_of date and a link that reproduces the result.',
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
    description: 'Estimate the yearly net income and tax of a Greek short-term rental (Airbnb, Booking) and compare it with a long-term lease, '
      + 'using the engine of the public calculator on properwise.gr. Includes the climate resilience fee, the registry (ΑΜΑ) basics and the next filings.',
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

  server.registerTool('tax_deadlines', {
    title: 'Greek property tax deadlines',
    description: 'Official deadlines for Greek property owners (ENFIA instalments, E9, income tax return, short-term rental filings) with links to the official source. '
      + 'Without a month, returns the next deadlines from today.',
    inputSchema: z.object({
      month: z.string().regex(/^\d{4}-\d{2}$/).optional().describe('Month as YYYY-MM, from last year to next year.'),
    }),
    annotations: READ_ONLY,
  }, async ({ month }) => result(month && !deadlineMonthOk(month, today)
    ? { error: 'Month must be YYYY-MM between last year and next year.' }
    : taxDeadlines(month, today)));

  server.registerTool('find_guide', {
    title: 'Find a PROPERWISE guide',
    description: 'Search the properwise.gr guides on Greek property tax, rent, ENFIA, short-term rentals and home buying. Returns up to 3 guides with a one-line summary and URL.',
    inputSchema: z.object({
      query: z.string().trim().min(2).max(200).describe('What the user wants to know, in Greek or English.'),
      lang: z.enum(['el', 'en']).optional().describe('Language of the returned pages where an English page exists. Default el.'),
    }),
    annotations: READ_ONLY,
  }, async ({ query, lang }) => result(findGuide(query, lang)));

  return server;
}
