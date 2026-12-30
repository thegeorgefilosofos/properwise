// ═══════════════════════════════════════════════════════════════════════════
// Ο ΣΧΕΔΙΑΣΜΟΣ ΣΤΑ ΑΓΓΛΙΚΑ (app/dashboard/components/TabPlan.tsx)
// ─────────────────────────────────────────────────────────────────────────
// Το περιεχόμενο του σχεδίου (βήματα, επιλογές, κανόνες, χρηματοδότηση, ό,τι
// θέλει επιβεβαίωση) ζει στο lib/property/plan.ts. Εδώ η ίδια γνώση στα
// αγγλικά, με το ίδιο id: το `translate` αντικαθιστά μόνο το κείμενο και
// κρατά σειρά, ρόλο, ομάδα και πρόοδο. Ό,τι λείπει από εδώ μένει ελληνικό και
// το plan.test.ts δεν το αφήνει να λείψει.
//
// ΚΑΝΕΝΑ ΝΟΥΜΕΡΟ ΓΡΑΜΜΕΝΟ ΜΕ ΤΟ ΧΕΡΙ. Ποσοστά, όρια, ημερομηνίες και αποφάσεις
// έρχονται από τις ίδιες σταθερές με τα ελληνικά (lib/accounting/**,
// lib/loans/recommend). Οπου το ελληνικό κείμενο γράφει αριθμό χωρίς σταθερά
// από πίσω, το αγγλικό τον παραλείπει και στέλνει στην πηγή.
// ═══════════════════════════════════════════════════════════════════════════

import { LEASE_RETURN } from '@/lib/guides/leaseReturn';
import {
  RENO_GROUPS, vacancyCost,
  type Plan, type Step, type Option, type Rule, type Funding, type Verify,
  type Actor, type Level, type FundingKind, type DisputeKind, type PlanStatus, type VacancyCostInput,
} from '@/lib/property/plan';
import { SPITI_MOU, spitiMouOpen } from '@/lib/loans/recommend';
import { athensToday } from '@/lib/core/time';
import { RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_PER_YEAR, RENO_39B_FROM, RENO_39B_TO } from '@/lib/accounting/renovation39b';
import { RENO_KYA_NOTE_EN } from '@/lib/i18n/en/tools/reno';
import {
  ANAK_KYA, ANAK_PCT_I, ANAK_PCT_II, ANAK_PCT_I_MAX, ANAK_PCT_II_MAX, ANAK_PER_SQM, ANAK_CAP, ANAK_MAX_SQM,
  ANAK_MAX_SQM_LARGE_FAMILY, ANAK_PERMIT_BY, ANAK_ENERGY_CLASS, ANAK_YEARS, ANAK_ELIGIBILITY_OPEN_TO, ANAK_ELIGIBILITY_CLOSED_TO, ANAK_FUNDING_CLOSED_FROM, ANAK_FUNDING_CLOSED_TO,
} from '@/lib/accounting/anakainisi2026';
import { AGENT_RATE_DEFAULT, SERVICES_VAT_RATE, transferCosts } from '@/lib/accounting/transfer';
import { kyaWithGazetteEn, greekLetterEn } from '@/lib/i18n/en/guides/cite';
import { APP_FMT as f } from '@/lib/i18n/en/app/format';
import type { GuideId, GuideItem, GuideText, GuideVars } from '@/lib/property/statusGuide';

type StepEn = Pick<Step, 'title' | 'detail'> & Partial<Pick<Step, 'when' | 'cost'>>;
type OptionEn = Pick<Option, 'title' | 'payoff' | 'speed' | 'fits' | 'cost'>;
type RuleEn = Pick<Rule, 'title' | 'body'>;
type FundingEn = Pick<Funding, 'title' | 'what' | 'confirm'>;
type VerifyEn = Pick<Verify, 'what' | 'where' | 'why'>;

const STEPS: Record<string, StepEn> = {
  // ── Κενό ──
  'vacant-cost': {
    title: 'Work out what each passing month costs',
    detail: 'ENFIA divided by twelve, building fees, the standing charges for electricity and water, insurance. It is the money that goes out while nothing comes in.',
    when: 'Before anything else',
    cost: 'Without this figure, every option below looks the same. They are not.',
  },
  'vacant-condition': {
    title: 'See what state it is really in',
    detail: 'Go with a notepad: damp and water marks, the fuse box, heating, bathroom, kitchen, windows and doors. Photograph everything.',
    cost: 'A promise to a prospective tenant that you can’t keep costs you the tenant.',
  },
  'vacant-choose': {
    title: 'Choose a path and set a date',
    detail: 'From the comparison below. “Leave it as it is” counts too, as long as it has a review date and is not just putting it off.',
  },
  'vacant-declare': {
    title: 'Declare the vacancy correctly, with the exact months',
    detail: 'A vacant property is still declared on form E2, marked “vacant”, with the months it earned nothing. It isn’t left out because it earned nothing. The months go into the file for your accountant, who files the return.',
    cost: 'Wrong months mean tax on rent that never existed.',
  },
  'vacant-proof': {
    title: 'Keep proof that it was empty',
    detail: 'Electricity bills with zero or minimal use, or a disconnection certificate. They are asked for in audits, years later.',
  },
  // ── Αμφισβητούμενο: ο μισθωτής δεν πληρώνει ──
  'dis-rent-file': {
    title: 'Build the file before you pick up the phone',
    detail: 'The lease, the lease declaration, bank statements showing what was paid, which months are missing and since when, every message.',
    when: 'First',
    cost: 'A lawyer charges for their time. Every hour spent looking for these, you pay for.',
  },
  'dis-rent-demand': {
    title: 'Send a written demand',
    detail: `Served by a court bailiff. The application for an eviction order is filed at the earliest ${LEASE_RETURN.arrearsNoticeDays} days after service (Article 637 of the Code of Civil Procedure).`,
    when: 'Before any court action',
    cost: 'It costs a fraction of a lawsuit and very often settles the matter without court.',
  },
  'dis-rent-legal': {
    title: 'An order issued or a lawsuit served before the tax return',
    detail: 'A payment or eviction order must have been issued; a lawsuit must have been served. An application on its own isn’t enough. Which route fits is for the lawyer to judge.',
    when: 'By the tax return deadline for the year the unpaid rent belongs to',
    cost: 'If it happens afterwards, the unpaid rent is taxed as if you had received it. You pay tax on money you never got.',
  },
  'dis-rent-declare': {
    title: 'Declare the unpaid rent in its own column',
    detail: 'Form E2 has a separate column for unpaid rent. It isn’t entered together with the rent received, and you need the court documents in hand.',
    when: 'After the previous step, never before',
    cost: 'If it is collected later, it is taxed in the year it reaches your pocket. It isn’t lost, it moves.',
  },
  'dis-rent-end': {
    title: 'Decide: eviction or settlement',
    detail: 'Ask the lawyer for an estimate of time and cost for both. A settlement collected this year is often worth more than a judgment enforced in two years.',
  },
  // ── Κληρονομιά ──
  'dis-inh-freeze': {
    title: 'Don’t touch anything yet',
    detail: 'Don’t collect rent, don’t sell anything, don’t pay the property’s debts out of your own pocket before you speak to a lawyer.',
    when: 'Right away',
    cost: 'Acts that show you behaving as the owner can count as tacit acceptance. If the estate has debts, the door to renouncing it closes.',
  },
  'dis-inh-deadline': {
    title: 'Ask today how much time you have',
    detail: 'The deadline to renounce runs from when you learned of the death and that you are an heir, not from the funeral, and it is short.',
    when: 'Before anything else',
    cost: 'Once it passes, it doesn’t come back: the estate counts as accepted, together with its debts.',
  },
  'dis-inh-docs': {
    title: 'Gather the inheritance papers',
    detail: 'Death certificate, certificate of next of kin, the will if there is one, title deeds, the deceased’s form E9, an encumbrance certificate.',
  },
  'dis-inh-tax': {
    title: 'Inheritance tax return',
    detail: 'It has its own deadline, separate from acceptance. The tax-free amount and the rates depend on how closely you are related.',
    cost: 'A late return brings surcharges on an amount you weren’t expecting anyway.',
  },
  'dis-inh-accept': {
    title: 'Acceptance of the inheritance and registration',
    detail: 'A notarial deed and registration with the Land Registry (Ktimatologio) or the Mortgage Registry.',
    cost: 'Until it is done, the property can’t be sold, mortgaged or put to proper use. It is yours in words, not on paper.',
  },
  'dis-inh-e9': {
    title: 'Move it onto your own form E9',
    detail: 'The change is declared in your property register, with the ATAK and your share.',
    cost: 'A wrong or late E9 means the wrong ENFIA for every year that follows, not just this one.',
  },
  // ── Συνιδιοκτησία ──
  'dis-co-shares': {
    title: 'Write down who owns what, from the deeds',
    detail: 'Shares from the contracts and form E9, not from memory and not from what is said around the table.',
    when: 'First',
  },
  'dis-co-agreement': {
    title: 'Agree in writing who manages it',
    detail: 'Who collects and into which account, how expenses are split, who decides on repairs, what happens if someone doesn’t pay their share.',
    cost: 'Most co-ownerships fall apart over what was left unclear.',
  },
  'dis-co-declare': {
    title: 'Each owner declares only their own share',
    detail: 'On form E2 each co-owner declares their own share, even if one collects for everyone. The flow of money has to show in the accounts.',
  },
  'dis-co-buyout': {
    title: 'Consider a buyout or a joint sale',
    detail: 'One buys out the others, or you sell together and split the proceeds. Both are usually cheaper and faster than going to court.',
  },
  'dis-co-court': {
    title: 'If you don’t agree: a formal notice first, court after',
    detail: 'A court-ordered end to the co-ownership is the last tool, not the first.',
    cost: 'A court partition is slow and expensive, and the property usually fetches less than in a joint sale on the open market. Everyone loses, not just the one who disagrees.',
  },
  // ── Ορια ──
  'dis-bnd-papers': {
    title: 'Get the boundaries on paper',
    detail: 'Title deeds, the topographic survey, the Land Registry extract. See what is registered, not what you remember or were told.',
    when: 'First',
  },
  'dis-bnd-survey': {
    title: 'Go on site with an engineer or surveyor',
    detail: 'Measurements, dated photos, a note of what is on the ground today.',
    cost: 'Things on the ground change. What wasn’t recorded can’t be proved later.',
  },
  'dis-bnd-notice': {
    title: 'Send a formal notice and stop the clock',
    detail: 'A written objection with proof of service.',
    cost: 'Tolerance isn’t politeness, it is time that counts in favor of whoever holds the land. Silence costs rights.',
  },
  'dis-bnd-cadastre': {
    title: 'Check whether the Land Registry entry has an error',
    detail: 'Corrections have their own procedure and their own deadlines, separate from the dispute with the neighbor.',
  },
  'dis-bnd-court': {
    title: 'Court only if needed',
    detail: 'Ask for a written estimate of cost and time before anything is filed. In small boundary disputes, going to court often costs more than what is at stake.',
  },
  // ── Οφειλή ──
  'dis-debt-encumbrance': {
    title: 'Find out exactly what is registered against the property',
    detail: 'An encumbrance certificate from the Land Registry or the Mortgage Registry: who, how much, since when, under which entry.',
    when: 'First',
  },
  'dis-debt-statement': {
    title: 'Ask in writing for a detailed statement of the debt',
    detail: 'If the debt has passed to a servicing company, you have the right to be told the amount, how it is made up and the authority of whoever is claiming it.',
  },
  'dis-debt-deadlines': {
    title: 'No document stays on the table',
    detail: 'Anything served on you is photographed and goes to the lawyer the same day, with the date of service.',
    when: 'All the time, from today',
    cost: 'In enforcement, deadlines are counted in days and are strict. One missed deadline can cost you the property.',
  },
  'dis-debt-settle': {
    title: 'Consider a settlement before it reaches auction',
    detail: 'There is an official out-of-court mechanism for settling debts to the State, social security funds and banks, and a special protection framework for vulnerable debtors with a primary residence.',
  },
  'dis-debt-sign': {
    title: 'Don’t sign a settlement without a lawyer',
    detail: 'A settlement is also an acknowledgment of debt. What you sign counts, and it sometimes restarts time limits that had already run.',
  },
  'dis-debt-47a': {
    title: 'To sell, you no longer have to pay off the whole debt first',
    detail: 'Article 47A of the Tax Procedure Code now allows a seizure to be lifted so the transfer can go ahead, with the notary withholding part of the price and paying it to AADE. You apply online on myAADE, under “My requests”, to the office collecting the debt.',
    when: 'Before you agree a price with a buyer',
    cost: 'The lifting decision is issued with conditions and is valid only for a limited time. If the contract isn’t signed within it, the process starts again.',
  },
  // ── Δεν ξέρω ──
  'dis-unk-write': {
    title: 'Write down in a few lines exactly what is happening',
    detail: 'Who claims what, since when, and what document exists. If you can’t write it down, you can’t hand it to anyone.',
    when: 'First',
  },
  'dis-unk-collect': {
    title: 'Gather every paper that has a date',
    detail: 'Title deeds, form E9, the Land Registry sheet, letters, formal notices, messages, proofs of receipt.',
    cost: 'In any dispute, what decides is when something happened, not what each person remembers.',
  },
  'dis-unk-lawyer': {
    title: 'A short meeting with a lawyer, to find out what it is',
    detail: 'The first meeting costs little and gives the problem a name. With the name, you know the deadlines too.',
    cost: 'The months that pass without a name cost more than the meeting.',
  },
  'dis-unk-hold': {
    title: 'Until then, don’t sign or declare anything related',
    detail: 'No agreement, no waiver, no tax return concerning this property, without asking first.',
  },
  // ── Κάθε εκκρεμότητα ──
  'dis-fees': {
    title: 'Keep the lawyer’s and bailiff’s invoices',
    detail: 'Ask for an invoice to your tax number (AFM), not a receipt, and pay by bank.',
    cost: 'It is a documented expense. Without an invoice in your name, it counts for nothing.',
  },
  'dis-close': {
    title: 'When it is resolved, change the property’s status',
    detail: '“Disputed” isn’t a permanent status. Once it is closed, the property goes back to its normal life and the tools that suit it appear again.',
  },
  // ── Πώληση ──
  'sale-title': {
    title: 'Make sure the title is clean and in your name',
    detail: 'The contract, its registration or the Land Registry sheet, an encumbrance certificate, and agreement with form E9. If it came from an inheritance, acceptance must be complete and registered.',
    when: 'Before anything else',
    cost: 'It is where most sales get stuck, and the slowest thing to fix.',
  },
  'sale-engineer': {
    title: 'Engineer’s certificate, and legalization if needed',
    detail: 'Without a certificate that there is no unauthorized construction or change of use, no contract is signed. If there is one, it is legalized before the property goes on the market.',
    when: 'Before the first listing',
    cost: 'Legalization takes time and fees. If it is discovered with a buyer ready, it becomes leverage on the price.',
  },
  'sale-pea': {
    title: 'Get an energy performance certificate (PEA)',
    detail: 'Required for the transfer and for a lawful listing. Cheap and quick compared with everything else.',
  },
  'sale-price': {
    title: 'Set the price from real sales',
    detail: 'Listings show what people ask, not what they get. Ask for comparable properties that actually sold, in the same area, over the last year.',
    cost: 'An overpriced listing burns the first two months, which are also the strongest. After that, every cut reads as weakness.',
  },
  'sale-prep': {
    title: 'Do the minimum that pays off',
    detail: 'Clearing out, cleaning, light, small repairs, proper photos.',
    cost: 'A big renovation before a sale rarely comes back in full in the price. Empty and clean returns many times its cost.',
  },
  'sale-basis': {
    title: 'Find the acquisition cost and separate the improvements',
    detail: 'The purchase contract or the inheritance tax return, and the invoices for the work that added value.',
    cost: 'Improvement costs add to the acquisition cost and reduce any taxable capital gain. Maintenance costs don’t. Sort the invoices now, not when you are asked for them.',
  },
  'sale-certs': {
    title: 'Gather the certificates for the contract',
    detail: 'ENFIA certificate, tax clearance, a certificate of no unpaid building fees, and social security clearance where required.',
    when: 'Before you book the signing',
    cost: 'Each one has its own issuing time and its own validity. Gathered at the last minute, they postpone the contract.',
  },
  'sale-after': {
    title: 'After signing: form E9 and disconnections',
    detail: 'Declare the transfer on form E9, and close or transfer electricity, water, building fees and insurance.',
    cost: 'A property left on your E9 keeps charging you ENFIA for a property you no longer own.',
  },
  // ── Ανακαίνιση ──
  'reno-survey': {
    title: 'See what is hidden, with someone who knows',
    detail: 'A visit from an engineer or an experienced tradesperson before you decide what to do. They check damp, electrics, pipes and structure.',
    when: 'Before any contractor’s quote',
    cost: 'It costs little and changes the order of everything. Without it, the budget is written blind.',
  },
  'reno-budget': {
    title: 'Write a budget with a margin',
    detail: 'Cost per job and an explicit margin for the surprises found when the walls are opened.',
    cost: 'In old properties, surprises aren’t the exception, they are the rule. A budget without a margin stops halfway, and half a renovation costs as much as a whole one.',
  },
  'reno-funding': {
    title: 'Check grants before you start',
    detail: 'If you are thinking of a state program, first see whether a round is open and what it requires.',
    when: 'Before the first contractor',
    cost: 'Programs usually don’t cover costs incurred before you are accepted, and a “before” energy certificate can’t be issued after the fact.',
  },
  'reno-permit': {
    title: 'A permit or an engineer’s certificate where needed',
    detail: 'Changes to the facade, load-bearing elements, use or networks aren’t always “minor works”.',
    cost: 'Work without the permit it needs becomes unauthorized construction, and unauthorized construction blocks a sale years later.',
  },
  'reno-water': {
    title: 'Stop the water',
    detail: 'Roof and insulation, gutters, leaking windows, rising damp, marks on the walls.',
    when: 'Before any other work',
    cost: 'A new floor under a leaking roof is paid for twice.',
  },
  'reno-electric': {
    title: 'Electrics and safety',
    detail: 'A fuse box with a residual-current device and earthing, the state of the wiring, enough circuits for today’s appliances. Ask for a signed declaration from a licensed electrician.',
    cost: 'It is needed both for connection to the grid and for insurance. It is the one place where saving money can cost lives.',
  },
  'reno-plumbing': {
    title: 'Plumbing and drainage',
    detail: 'Old pipes, leaks, drainage, hot water. Done before walls and floors are closed.',
    cost: 'A leak after the tiling means the tiles will be broken.',
  },
  'reno-heating': {
    title: 'Heating that works',
    detail: 'A boiler, a heat pump or air conditioning with heating; anything reliable will do.',
    cost: 'Without heating the property rents for less, stays empty in winter and gets damp. The cost comes back within a few seasons.',
  },
  'reno-kitchen-bath': {
    title: 'Kitchen and bathroom',
    detail: 'The two rooms that decide whether it rents and at what price. Working and clean count for more than expensive.',
  },
  'reno-energy': {
    title: 'Energy upgrade',
    detail: 'Windows, insulation, the heating and cooling system. It raises the energy class, cuts the bills and opens the door to grants and to loans at a lower rate.',
    when: 'Before the cosmetic work, because it opens walls and window frames',
  },
  'reno-cosmetic': {
    title: 'Paint, floors, lighting',
    detail: 'The cheapest part, with the biggest visible difference.',
    when: 'At the end, always',
    cost: 'If it goes first, the other work ruins it and it is done again.',
  },
  'reno-furnish': {
    title: 'Furniture, only if needed',
    detail: 'It makes sense for short-term rental or a furnished lease. In an ordinary long-term lease, furniture is mostly liability and wear.',
  },
};

/**
 * Η ΠΡΟΣΑΡΜΟΓΗ ΣΤΟ ΕΤΟΣ ΚΑΤΑΣΚΕΥΗΣ (personalize του lib/property/plan). Το όριο
 * ετών το αποφασίζει μόνο εκείνο: εδώ φτάνει το έτος όταν το ελληνικό κείμενο
 * το έγραψε ήδη και μπαίνει η ίδια πρόταση στα αγγλικά.
 */
const BY_YEAR: Record<string, { field: 'detail' | 'cost'; text: (year: string) => string }> = {
  'reno-electric': { field: 'detail', text: y => `In a property from ${y}, the wiring usually has neither earthing nor a residual-current device.` },
  'reno-energy': { field: 'detail', text: y => `In a building from ${y}, insulation is usually minimal or none; that is where the biggest gain lies.` },
  'sale-engineer': { field: 'cost', text: y => `In a property from ${y}, there is a real chance of some undeclared change; check it before, not after.` },
};

const OPTIONS: Record<string, OptionEn> = {
  long_lease: {
    title: 'Long-term lease',
    payoff: 'A steady monthly amount, lower per month than short-term rental but with no dead periods and no work every week.',
    speed: 'One to three months',
    fits: 'If you want to forget about the property for years and can’t stand surprises.',
    cost: 'You are committed for years. If the tenant stops paying, getting the property back takes months and a lawyer. Rent is collected by bank; cash costs you in tax.',
  },
  short_lease: {
    title: 'Short-term rental',
    payoff: 'A higher amount per night, nothing out of season. Occupancy decides the net, not the price of one night.',
    speed: 'After furnishing and registration',
    fits: 'If the property is in an area with real demand and you have the time, or someone, for cleaning, keys and messages.',
    cost: 'Without a registry number (AMA) no booking is allowed. It needs furniture and fixed costs all year, and the rules on where it is allowed and which fees are due keep changing.',
  },
  renovate_then_let: {
    title: 'Renovate, then let',
    payoff: 'Higher rent and fewer breakdowns afterwards. The gain is measured in how many years the spending takes to come back, not in how nice it looks.',
    speed: 'Months before the first euro',
    fits: 'If it doesn’t rent as it is, or rents well below its area.',
    cost: 'Real money up front, and the budget is almost always exceeded. State grants exist only in an open round, on terms that change every time.',
  },
  family_use: {
    title: 'Let someone close to you use it',
    payoff: 'No cash. It saves a rent within the family and keeps the home lived in, heated and looked after.',
    speed: 'Right away',
    fits: 'If someone close to you needs it now and you don’t want to trade it.',
    cost: 'Letting a relative live there without rent is declared and isn’t always exempt from tax: it depends on the relationship and the type of home. Ask before, not after.',
  },
  sell: {
    title: 'Sale',
    payoff: 'A lump sum, minus agent’s fees, certificates and whatever tax applies in the year of the transfer.',
    speed: 'Three to twelve months',
    fits: 'If you don’t want it, don’t need it, and the money has better work to do elsewhere.',
    cost: 'It can’t be undone. And the paperwork (engineer’s certificate, PEA, legalizations) takes time before it even reaches the market.',
  },
  keep_vacant: {
    title: 'Leave it as it is',
    payoff: 'Nothing. That is a valid answer too, as long as you know what you pay for it.',
    speed: 'No change',
    fits: 'If you are selling in a few months, if you need it in summer, or if you don’t have the time right now. Putting it off is a legitimate choice when it is deliberate.',
    cost: 'ENFIA runs, building fees run, and a closed home deteriorates faster than a lived-in one: damp, drains that dry out, pipes. On top of that, the property counts toward the living-standard presumptions depending on how it is declared.',
  },
  with_agent: {
    title: 'With an agent',
    payoff: 'Access to buyers who wouldn’t find you, filtering of the time-wasters, and negotiation by someone who isn’t emotionally involved.',
    speed: 'Faster than on your own',
    fits: 'If you don’t have time for viewings and calls, or you don’t know the area.',
    cost: 'A fee as a percentage of the price, plus VAT. Sign a written mandate with an explicit duration and an explicit fee; never open-ended exclusivity.',
  },
  by_owner: {
    title: 'On your own',
    payoff: 'You save the agent’s fee, which on a high price is no small amount.',
    speed: 'Unpredictable',
    fits: 'If you already have someone interested, or you have the time and the patience for the process.',
    cost: 'Calls, viewings where nobody turns up, strangers in the house and negotiating with no one in between. Lost time and a bad negotiation often cost more than the commission.',
  },
  sell_with_tenant: {
    title: 'Sell with the tenant in place',
    payoff: 'You sell income, not an impression. An investor buyer sees a return from day one and doesn’t miss the “feel of a home”.',
    speed: 'Usually slower',
    fits: 'If there is a steady tenant who pays and you aren’t in a hurry.',
    cost: 'It rules out everyone who wants to live there themselves, which is most of the market. The lease binds the buyer, and that shows in the price.',
  },
  sell_after_light_fix: {
    title: 'A light refresh first',
    payoff: 'Paint, lighting, cleaning, small repairs. The cheapest part of a renovation, with the biggest effect on the photos and the first impression.',
    speed: 'A few weeks',
    fits: 'If the property works but looks neglected.',
    cost: 'A real cost up front, with no guarantee. And the temptation to grow it into a full renovation, which doesn’t come back.',
  },
  rent_instead: {
    title: 'Don’t sell now, rent it out',
    payoff: 'Income from the first month and time to see where the market goes, instead of selling under pressure.',
    speed: 'One to three months',
    fits: 'If you don’t urgently need the money and the offers you get are low.',
    cost: 'The capital stays tied up, the property wears with use, and a property with a tenant is harder to sell later.',
  },
};

const RULES: Record<string, RuleEn> = {
  'vacant-visible': {
    title: 'Vacant isn’t invisible',
    body: 'The property is declared on form E2 even when it earned nothing, marked “vacant”, with the months. Leaving it out isn’t a saving, it is a wrong return.',
  },
  'vacant-power': {
    title: 'Think before you cut the electricity',
    body: 'Disconnecting helps as proof of vacancy and stops the standing charges, but after a long disconnection, reconnecting needs a signed declaration from a licensed electrician. If you plan to use the property soon, it costs more than it saves.',
  },
  'vacant-insurance': {
    title: 'The insurance policy knows it is closed',
    body: 'Many policies have a clause for properties left unoccupied beyond a certain period. Read the clause now, not after the damage.',
  },
  'dis-rule-lawyer': {
    title: 'This screen isn’t a lawyer',
    body: 'It tells you what to ask and in what order, so you aren’t charged to find out. It doesn’t say what applies in your case, because that depends on documents only a lawyer will see.',
  },
  'dis-rule-dates': {
    title: 'The date is the proof',
    body: 'Keep proofs of receipt, reports of service and reference numbers, not just the text. In disputes, “when” can be proved; “what we said” can’t.',
  },
  'dis-rule-tax': {
    title: 'Tax deadlines don’t wait for the courts',
    body: 'The case can take years. The return is filed every year. Coordinate the two with your accountant in good time, because the return isn’t postponed because a case is pending.',
  },
  'sale-rule-47a': {
    title: 'A seizure no longer means it can’t be sold',
    body: 'If the tax administration has seized the property, Article 47A of the Tax Procedure Code allows the seizure to be lifted so the sale can go ahead without paying off the whole debt first: the notary withholds part of the price and pays it to AADE. You apply online from “My requests” on myAADE, and the lifting decision is valid only for a limited time. Watch the price: it can’t be lower than the value set at the seizure, or the objective value if that is higher.',
  },
  'sale-rule-deposit': {
    title: 'A deposit isn’t just words',
    body: 'Whatever is agreed as earnest money or a deposit is put in writing, with an explicit clause on what happens if either side withdraws. A verbal agreement on property transfers nothing and binds no one.',
  },
  'sale-rule-notary': {
    title: 'The notary is the check, not the finish',
    body: 'Give them the file early. The check they make is the same one the buyer’s lawyer will make; better to find the problem on your side, with time to spare.',
  },
  'sale-rule-net': {
    title: 'The price isn’t the amount you will get',
    body: 'From the price come the agent’s fees with VAT, certificates, technical certificates, any legalization and whatever tax applies in the year of the transfer. Work out the net before you decide whether it pays.',
  },
  'reno-rule-cash': {
    title: 'Cash isn’t deductible',
    body: 'Any renovation cost you want to count for tax or a grant is paid electronically (card, transfer or instant payment) and comes with an invoice to your tax number (AFM). Paying cash means no deduction, however correct the invoice.',
  },
  'reno-rule-classify': {
    title: 'Improvement and maintenance aren’t the same',
    body: 'An improvement adds value and increases the acquisition cost; it counts on the day you sell. Maintenance is an expense of the year. Keep the invoices in two folders from day one, because later they can’t be told apart.',
  },
  'reno-rule-order': {
    title: 'Don’t start before approval',
    body: 'If you are aiming for a subsidized program, costs before acceptance are usually not eligible. One invoice with the wrong date can cancel the whole application.',
  },
  'reno-rule-quotes': {
    title: 'Written quote, written schedule',
    body: 'From every contractor: a detailed quote per job, what it includes, what it doesn’t and when it finishes. Verbal agreements get expensive at the end, when you can’t stop.',
  },
};

const pct = (n: number) => f.fpRate(n);

/** Το «Ανακαινίζω 2026» από τις σταθερές του lib/accounting/anakainisi2026, όπως και τα ελληνικά. */
const ANAK_KYA_EN = kyaWithGazetteEn(ANAK_KYA);
const ANAK_OBLIGATION_EN = `The renovated home, closed or owner-occupied, stays a primary residence for at least ${f.fn(ANAK_YEARS)} years after completion, with no short-term rental, subletting or handing over of use`;

const FUNDING = (): Record<string, FundingEn> => ({
  exoikonomo: {
    title: '“Exoikonomo” · state grant for energy upgrades',
    what: 'It subsidizes part of the cost of windows, insulation, heating and cooling systems, hot water and self-sufficiency. It requires an energy inspection and a certificate before and after, with a set improvement in class.',
    confirm: 'The active round, the subsidy rate, the income criteria, the maximum eligible budget and the deadlines are set separately in each call and have changed in every round. Don’t budget a rate you heard.',
  },
  anakainizo: {
    title: '“Anakainizo 2026” · grant for renovating old homes',
    what: `A grant of ${pct(ANAK_PCT_I)} (income category I) or ${pct(ANAK_PCT_II)} (category II), with increases up to ${pct(ANAK_PCT_I_MAX)} and ${pct(ANAK_PCT_II_MAX)}, up to ${f.feWhole(ANAK_PER_SQM)} per m² of main space and up to ${f.feWhole(ANAK_CAP)} per home, including VAT. It covers homes with main spaces up to ${f.fn(ANAK_MAX_SQM)} m² (${f.fn(ANAK_MAX_SQM_LARGE_FAMILY)} m² for large families who will live there), a building permit up to ${ANAK_PERMIT_BY} and energy class ${greekLetterEn(ANAK_ENERGY_CLASS)} or lower: closed homes that will be lived in by the owner or let long-term as a primary residence, and homes the applicant already lives in as a primary residence; ${ANAK_KYA_EN}.`,
    confirm: `The eligibility certificate closed on ${ANAK_ELIGIBILITY_OPEN_TO} for owner-occupied homes and on ${ANAK_ELIGIBILITY_CLOSED_TO} for closed ones. Funding applications for closed homes: ${ANAK_FUNDING_CLOSED_FROM} to ${ANAK_FUNDING_CLOSED_TO}, on anakainisi.tee.gov.gr. Only those who already have a certificate apply for funding; the certificate isn’t approval and eligibility is checked again. If you don’t have a certificate, don’t plan the renovation around the grant before a new round is announced.`,
  },
  'tax-credit': {
    title: 'Tax credit for upgrade costs',
    what: `Spending on energy, functional and aesthetic upgrades reduces your income tax by the same amount, up to ${f.feWhole(RENO_39B_CAP)} in total, in equal parts over ${f.fn(RENO_39B_YEARS)} years (at most ${f.feWhole(RENO_39B_PER_YEAR)} a year). It needs electronic payment and invoices to your tax number (AFM) (Article 39B of the Income Tax Code).`,
    confirm: `It applies to costs from ${RENO_39B_FROM} to ${RENO_39B_TO}. ${RENO_KYA_NOTE_EN} Confirm with your accountant that your cost falls within the window and that your yearly tax is enough to absorb up to ${f.feWhole(RENO_39B_PER_YEAR)}.`,
  },
  'repair-loan': {
    title: 'Home improvement loan',
    what: 'A loan specifically for repair or renovation: smaller amounts and shorter terms than a purchase mortgage, with or without a mortgage pre-notation depending on the amount. Many banks give a lower rate when the renovation is an energy one.',
    confirm: 'Rates, processing fees and limits vary by bank and by month. In the Loan tab you compare the installment and the total cost before you go to the branch.',
  },
  'not-spiti-mou': {
    title: '“Spiti mou II” · not a renovation program',
    what: spitiMouOpen(athensToday())
      ? `It is for BUYING a first home, for applicants aged ${f.fn(SPITI_MOU.ageMin)}–${f.fn(SPITI_MOU.ageMax)}, with an interest-free part of the loan. It doesn’t fund renovating a property you already own.`
      : `It was for BUYING a first home, for applicants aged ${f.fn(SPITI_MOU.ageMin)}–${f.fn(SPITI_MOU.ageMax)}, and no longer accepts new applications. It didn’t fund renovating a property you already own.`,
    confirm: 'It is here so you don’t lose time: if someone suggested it for the renovation, it doesn’t apply. If buying concerns you, the rounds, deadlines and income limits are checked on the program’s official portal.',
  },
});

const VERIFY: Record<string, VerifyEn> = {
  'v-vacant-exemption': {
    what: 'Whether the incentive that exempts from tax the rent of homes that were closed and are let long-term applies, and for how long.',
    where: 'AADE or your accountant, for the current tax year.',
    why: 'The length of the exemption, the size limits and the lease start dates are set by law and have changed. It is too large an amount to rely on hearsay.',
  },
  'v-vacant-anakainizo': {
    what: 'Whether you have an eligibility certificate for “Anakainizo 2026”, or whether a new round has been announced.',
    where: 'stegasi.gov.gr, on the page of the “Home Renovation” program.',
    why: `The subsidy rate, the maximum amount, the size and income limits and the use commitments are set in each call separately. The 2026 round: ${ANAK_KYA_EN}. ${ANAK_OBLIGATION_EN}.`,
  },
  'v-vacant-free-use': {
    what: 'When letting a relative use it without rent doesn’t create deemed income for you.',
    where: 'Your accountant, with forms E2 and E9 in front of you.',
    why: 'It depends on how closely you are related and on the type and size of the home. It isn’t the same for everyone, and a wrong assumption shows up in the assessment.',
  },
  'v-vacant-presumption': {
    what: 'How this particular property counts toward the living-standard presumptions while it stays vacant.',
    where: 'Your accountant, with forms E1 and E9 in front of you.',
    why: 'It differs depending on whether it is a primary or secondary residence, whether it is declared vacant and whether it is connected to electricity.',
  },
  'v-dis-limitation': {
    what: 'Which deadlines are running right now in your case and from when they count.',
    where: 'A lawyer, at the first meeting, with the documents in front of you.',
    why: 'Limitation and objection deadlines differ by type of dispute, each one counts from a different event, and once they pass they don’t come back.',
  },
  'v-dis-unpaid-action': {
    what: 'Exactly which legal actions are enough for unpaid rent not to be taxed, and which aren’t.',
    where: 'A lawyer and an accountant together, before the deadline for filing the return.',
    why: 'The list of accepted actions and the supporting documents are set by law and have been amended. A simple written demand doesn’t always carry the same weight as a court action.',
  },
  'v-dis-renounce': {
    what: 'How much time is left to renounce, and from which date it counts.',
    where: 'A lawyer, with the date of death and the details of residence in front of you.',
    why: 'The deadline is short, counts from knowledge and not from the death, and differs when the deceased or the heir lived abroad. A wrong calculation can’t be fixed.',
  },
  'v-dis-inh-tax': {
    what: 'The tax-free amount and the inheritance tax rates for your degree of relationship, and the deadline for the return.',
    where: 'Your accountant or AADE.',
    why: 'The brackets and tax-free amounts are adjusted, and the deadline differs if someone lives abroad.',
  },
  'v-dis-cadastre-fix': {
    what: 'Whether the Land Registry entry has become final, and which correction procedure is still open.',
    where: 'The Land Registry office and a lawyer.',
    why: 'The deadlines for correcting first entries differ by area and have been extended many times. Once the entry is final, the legal position changes completely.',
  },
  'v-dis-debt-47a': {
    what: 'Exactly how much is withheld from the price in your case, and whether you meet the criteria. The decision sets a MINIMUM withholding, as a share of the current balance of the seizure, not a fixed amount. Also: the price can’t be lower than the value set at the seizure, or the objective value if that is higher.',
    where: 'The responsible collection office, with an application from “My requests” on myAADE. The framework: Article 47A of the Tax Procedure Code and the AADE decision that implements it.',
    why: 'The final amount depends on criteria of tax compliance and of how collectable the remaining debt is, in other words on your own details. The minimum is the floor, not the answer.',
  },
  'v-dis-debt-frame': {
    what: 'Which settlement or protection framework applies today in your case, with which criteria and until when.',
    where: 'A lawyer and the official debt-settlement platform.',
    why: 'Protection programs and the criteria for a vulnerable debtor have start and end dates and change often. What you read last year may no longer apply.',
  },
  'v-sale-cgt': {
    what: 'Whether capital gains tax on property transfers is active or suspended for the year of your transfer.',
    where: 'AADE, or the notary and your accountant, with the target transfer date.',
    why: 'The tax is in the law and is under a suspension that is renewed from time to time. The answer changes by year and shouldn’t be taken for granted either way, neither that it applies nor that it doesn’t.',
  },
  'v-sale-objective': {
    what: 'The property’s objective value today.',
    where: 'In AADE’s property value calculator, or with the notary.',
    why: 'Transfer tax is calculated on the higher of the price and the objective value, and zone prices are adjusted.',
  },
  'v-sale-fees': {
    what: 'Which taxes and fees fall on which side, at what rate, and what exemptions exist.',
    where: 'The notary, before the price is final.',
    why: 'Rates, Land Registry fees and exemption limits are adjusted by decisions that aren’t announced to owners.',
  },
  'v-reno-permit': {
    what: 'Which of your jobs need no permit, which need a small-scale approval and which need a building permit.',
    where: 'An engineer, with the list of jobs in front of you.',
    why: 'The distinction depends on exactly what will be done, on the building’s age and on the area, and some areas need extra approvals.',
  },
};

const GROUPS: Record<keyof typeof RENO_GROUPS, string> = {
  before: 'Before you start',
  blocking: 'First: what keeps the home standing',
  value: 'Then: what decides the rent',
  cosmetic: 'Last: the looks',
};
const groupEn = (g: string | undefined): string | undefined => {
  if (!g) return g;
  const k = (Object.keys(RENO_GROUPS) as (keyof typeof RENO_GROUPS)[]).find(x => RENO_GROUPS[x] === g);
  return k ? GROUPS[k] : g;
};

const STATUS: Record<PlanStatus, { label: string; headline: string; lede: string; optionsTitle: string }> = {
  vacant: {
    label: 'Vacant',
    headline: 'Every empty month has a cost. Measure it first.',
    lede: 'Before you choose a path, put a figure on what waiting costs you each month.',
    optionsTitle: 'Ways to use it',
  },
  disputed: {
    label: 'Disputed',
    headline: 'In disputes, the order costs more than the lawyer.',
    lede: 'Two steps taken in the wrong order can cost you tax on money you never received.',
    optionsTitle: '',
  },
  for_sale: {
    label: 'For sale',
    headline: 'A sale is decided on paper. Get it ready before the listing.',
    lede: 'The property sells when the file is ready; otherwise you find a buyer and lose them while you run around the offices.',
    optionsTitle: 'How you sell it',
  },
  renovation: {
    label: 'Renovation',
    headline: 'First whatever stops it being used. Paint comes last.',
    lede: 'Any work done over an unsolved problem gets done again.',
    optionsTitle: '',
  },
};

/** Το σχέδιο στα αγγλικά: ίδια σειρά, ίδια ids, ίδια πρόοδος· μόνο οι λέξεις. */
function translate(p: Plan): Plan {
  const step = (s: Step): Step => {
    const en = STEPS[s.id];
    if (!en) return s;
    const out: Step = { ...s, ...en, when: s.when ? en.when ?? s.when : undefined, cost: s.cost ? en.cost ?? s.cost : undefined, group: groupEn(s.group) };
    const y = BY_YEAR[s.id];
    const year = y ? /(\d{4})/.exec(s[y.field] ?? '')?.[1] : undefined;
    if (y && year) out[y.field] = `${out[y.field] ?? ''} ${y.text(year)}`.trim();
    return out;
  };
  const funding = FUNDING();
  const steps = p.steps.map(step);
  const s = STATUS[p.status];
  return {
    ...p,
    label: s.label, headline: s.headline, lede: s.lede, optionsTitle: s.optionsTitle,
    steps,
    next: p.next ? steps.find(x => x.id === p.next?.id) ?? p.next : null,
    options: p.options.map(o => ({ ...o, ...(OPTIONS[o.id] ?? {}) })),
    rules: p.rules.map(r => ({ ...r, ...(RULES[r.id] ?? {}) })),
    funding: p.funding.map(x => ({ ...x, ...(funding[x.id] ?? {}) })),
    verify: p.verify.map(v => ({ ...v, ...(VERIFY[v.id] ?? {}) })),
  };
}

/** Η σειρά των μερών όπως τη γράφει το vacancyCost· κάθε μέρος με μονάδα, ώστε να μη φιλτραριστεί κανένα. */
const PART_ORDER = vacancyCost({ enfiaYear: 1, commonMonthly: 1, utilitiesMonthly: 1, insuranceYear: 1 }).parts.map(p => p.label);
const VACANCY_PARTS = ['ENFIA', 'Building fees', 'Electricity and water standing charges', 'Insurance'];
/** Ετικέτα → κλειδί, από τις ίδιες γραμμές που φτιάχνει το saleEstimate. */
const SALE_KEY = new Map(transferCosts({ side: 'sell', price: 1, useAgent: true }).lines.map(l => [l.label, l.key] as const));
const SALE_LINES: Record<string, readonly [string, string]> = {
  agent: ['Agent’s fee', `Approx. ${f.fn(AGENT_RATE_DEFAULT * 100)}% of the price, plus ${f.fn(SERVICES_VAT_RATE * 100)}% VAT.`],
  pea: ['Energy performance certificate (PEA)', 'Required for a sale. An indicative price.'],
  buildingId: ['Building ID / engineer’s certificates', 'An indicative engineer’s fee.'],
};

// ── «Τι ισχύει για σένα» (lib/property/statusGuide.ts), ίδια δεδομένα ──────
const GUIDE_BASIS: Record<string, string> = {
  declared: 'From the amount you entered.',
  lastYear: 'From last year’s assessment notice.',
  estimate: 'An estimate from the property’s details.',
};
const GUIDE_TEXT: Record<GuideId, (v: GuideVars) => GuideText> = {
  enfia: v => ({
    title: v.amount != null ? `ENFIA ${v.year}: ${f.fe(Number(v.amount))}` : 'ENFIA is still due',
    next: v.amount != null ? 'Pay the installments as they fall due.' : 'Enter the amount from the assessment notice on the property.',
    detail: `The tax falls on ownership, not on use: it runs even when the property earns nothing. ${GUIDE_BASIS[String(v.basis)] ?? ''}`.trim(),
  }),
  'e2-vacant': v => ({
    title: 'On form E2 it is marked vacant',
    next: `Give your accountant the first ${v.digits} digits of the electricity supply number.`,
    detail: 'A vacant property is still declared. The supply number is entered even if the power is cut off.',
  }),
  'vacant-exemption': v => ({
    title: `Rent tax-free for ${v.months} months`,
    next: `A long-term lease of ${v.minYears} years, signed by ${f.date(String(v.until))}.`,
    detail: [
      v.fits === true ? `Its ${v.sqm} m² is within the ${v.maxSqm} m² limit.`
        : v.fits === false ? `Above ${v.maxSqm} m² it applies only if the tenant has at least ${v.children} dependent children.`
        : `Limit ${v.maxSqm} m², plus ${v.childSqm} m² for each of the tenant’s children after the ${greekOrdinalEn(Number(v.childrenBefore))}.`,
      `The property must have been declared vacant for the previous ${v.vacantYears} years, or let only short-term the year before.`,
    ].join(' '),
  }),
  'enfia-insurance': v => ({
    title: `An insured home: ${v.upTo ? 'up to ' : ''}${f.fpRate(Number(v.pct))} less ENFIA`,
    next: 'Apply on myPROPERTY. It is done every year.',
    detail: 'It needs cover for earthquake, fire and flood. Also read the policy’s clause on a home left unoccupied.',
  }),
  'uncollected-rent': v => ({
    title: 'Unpaid rent: untaxed only with court action',
    next: `An order issued or a lawsuit served by ${f.date(String(v.by))}.`,
    detail: `Unpaid rent isn’t taxed if, by the tax return deadline, a payment or eviction order or a court judgment has been issued, or a lawsuit has been filed and served (Article 39(4) of the Income Tax Code). Copies are submitted before the return. Check with your accountant. On form E2 it goes in its own column.${v.announced ? ' The date is the expected one from the tax calendar.' : ''}`,
  }),
  evidence: () => ({
    title: 'The evidence in the Folder',
    next: 'Upload the lease, the lease declaration and the bank statements.',
    detail: 'Your lawyer and accountant will ask for proof of the lease and of the amount. Keep every demand with the date it was received.',
  }),
  'debt-instalments': v => ({
    title: `Debts to AADE and e-EFKA: up to ${v.count} installments`,
    next: `Apply by ${f.date(String(v.applyBy))}.`,
    detail: 'It covers debts to the State, not to a bank or a servicer.',
  }),
  'reno-39b': v => ({
    title: `A tax reduction of up to ${f.feWhole(Number(v.cap))} for the renovation`,
    next: 'Pay electronically, with receipts in your own tax number.',
    detail: `Spread evenly over ${v.years} years, up to ${f.feWhole(Number(v.perYear))} a year, for spending from ${v.from} to ${v.to}.`,
  }),
  'capital-gains': v => ({
    title: `No capital gains tax until ${f.date(String(v.until))}`,
    next: `With a contract by then you don’t pay ${f.fpRate(Number(v.rate))} on the gain.`,
    detail: 'The suspension is extended by law each time. For a later transfer, ask your accountant before agreeing a price.',
  }),
};
const greekOrdinalEn = (n: number): string => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);
const GUIDE_LAW_EN: Record<GuideId, string> = {
  enfia: 'ENFIA, Property Tax Code (Law 5219/2025)',
  'e2-vacant': 'Instructions 2 and 8 of form E2 (F-01.002, 2026 edition)',
  'vacant-exemption': 'Income Tax Code art. 72 para. 91, Law 5355/2026 art. 13 para. 2 (Gazette A 188/2026)',
  'enfia-insurance': 'AADE decision A.1005/2026',
  'uncollected-rent': 'Income Tax Code art. 39 para. 4 (Law 4172/2013), added by Law 4346/2015 art. 11',
  evidence: 'Lease information declaration (AADE)',
  'debt-instalments': 'Law 5354/2026 art. 35 (Gazette A 184/2026)',
  'reno-39b': 'Income Tax Code art. 39B (Law 4172/2013), as replaced by Law 5073/2023. Extension: Law 5355/2026 art. 18 (Gazette A 188/2026)',
  'capital-gains': 'Income Tax Code art. 72 para. 33, Law 5355/2026 art. 13 para. 1 (Gazette A 188/2026)',
};
/** Το ίδιο σημείο στα αγγλικά: ίδια δεδομένα, ίδια πηγή, άλλες λέξεις. */
const guideItem = (it: GuideItem): GuideItem => ({
  ...it, ...GUIDE_TEXT[it.id](it.vars), source: { ...it.source, law: GUIDE_LAW_EN[it.id] },
});

export const PLAN_EN = {
  translate,
  guideItem,
  guideIds: Object.keys(GUIDE_TEXT) as GuideId[],
  whatAppliesToYou: 'What applies to you',
  source: 'Source',
  checked: (date: string) => `Checked ${date}`,
  readByTool: (date: string) => `Source read ${date}`,
  toBeConfirmed: 'To be confirmed',
  whyAndSource: (title: string) => `Why and source: ${title}`,
  /** Για τον έλεγχο πληρότητας (plan.test.ts): κάθε id του σχεδίου έχει αγγλικό κείμενο. */
  ids: { steps: Object.keys(STEPS), options: Object.keys(OPTIONS), rules: Object.keys(RULES), funding: Object.keys(FUNDING()), verify: Object.keys(VERIFY) },
  actor: {
    you: 'You', app: 'We prepare it', lawyer: 'Lawyer', engineer: 'Engineer', accountant: 'Accountant',
    notary: 'Notary', agent: 'Estate agent', technician: 'Tradesperson',
  } as Record<Actor, string>,
  effort: { low: 'Little', mid: 'Moderate', high: 'A lot' } as Record<Level, string>,
  risk: { low: 'Low', mid: 'Medium', high: 'High' } as Record<Level, string>,
  fundingKind: { grant: 'Grant', loan: 'Loan', tax: 'Tax credit' } as Record<FundingKind, string>,
  fundingClosed: (date: string) => `Closed ${date}`,
  disputeKinds: {
    unpaid_rent: ['The tenant isn’t paying', 'Rent owed, late payments, refusal to leave'],
    inheritance: ['An inheritance that hasn’t been settled', 'Acceptance, renunciation, a will, inheritance tax'],
    co_ownership: ['Co-owners who don’t agree', 'Shares, who collects, who decides'],
    boundary: ['Boundaries or encroachment', 'A neighbor, the survey, an error in the Land Registry'],
    debt: ['A charge, a debt or an auction', 'Mortgage, seizure, a debt servicing company'],
    unknown: ['I don’t know yet exactly what it is', 'Start here if you can’t name it'],
  } as Record<DisputeKind, readonly [string, string]>,
  /** Από πού ήρθε ένα ποσό που ήξερε ήδη η εφαρμογή (KNOWN_HINT). */
  knownHint: { enfiaYear: 'Same as the Overview', commonMonthly: 'From Contracts', insuranceYear: 'From the home insurance' } as Partial<Record<keyof VacancyCostInput, string>>,
  disclaimer: 'This plan shows what to ask and in what order, so you aren’t charged to find out. It doesn’t replace a lawyer, accountant, notary or engineer, and it doesn’t decide your own case.',
  /** Ενα μέρος του κόστους του κενού (vacancyCost), από τη θέση του στη σειρά του. */
  vacancyPart: (label: string) => VACANCY_PARTS[PART_ORDER.indexOf(label)] ?? label,
  /** Μια γραμμή της πώλησης (transferCosts, side 'sell'), από το κλειδί της. */
  saleLine: (label: string, note: string | undefined): readonly [string, string | undefined] => SALE_LINES[SALE_KEY.get(label) ?? ''] ?? [label, note],
  saleNote: 'An estimate, without capital gains tax. The tax is in the law and is under a suspension that is renewed, so confirm whether it applies for the year of your transfer.',
  // ── TabPlan.tsx ──
  costOfAnEmpty: 'Cost of an empty month',
  whatCountsAndWhat: 'What counts and what doesn’t',
  onlyWhatLeavesYour: 'Only what leaves your account. Rent you don’t collect is another matter.',
  rentPlusFixed: 'The rent that doesn’t come in, from the property’s target rent, plus what leaves the account each month.',
  lostRentPlusFixed: (rent: string, fixed: string) => `Lost rent ${rent} + fixed costs ${fixed}`,
  changeTheFigures: 'Change the figures',
  enfiaYear: 'ENFIA (year)',
  fromTheAssessmentNotice: 'From the assessment notice',
  buildingFeesMonth: 'Building fees (month)',
  whatYouPayWhile: 'What you pay while it is closed',
  electricityWaterStandingCharges: 'Electricity/water standing charges (month)',
  withoutConsumption: 'Without consumption',
  insurancePremiumYear: 'Insurance premium (year)',
  ifThereIsOne: 'If there is one',
  aMonth: ' a month · ',
  aYear: ' a year',
  theTasksWerenT: 'The tasks weren’t created',
  addedToWithNo: (p0: string | number, p1: string | number) => `Added ${p0} to ${p1}, with no deadline`,
  undo: 'Undo',
  theTaskWasnT: 'The task wasn’t removed',
  thePlanDidnT: 'The plan didn’t load. Try refreshing.',
  thePlanWasnT: 'The plan wasn’t saved',
  undo2: (p0: string | number) => `Undo: ${p0}`,
  done: (p0: string | number) => `Done: ${p0}`,
  whatItMeans: (p0: string | number) => `What it means: ${p0}`,
  when: 'When',
  ifSkipped: 'If skipped',
  whatKindOfDispute: 'What kind of dispute it is',
  whatEachKindMeans: 'What each kind means',
  theOrder: 'The order',
  planProgress: 'Plan progress',
  of: ' of ',
  addThemTo: (p0: string | number, p1: string | number) => `Add them to ${p0} (${p1})`,
  nothingIsLeftOpen: 'Nothing is left open.',
  youHaveBeenThrough: 'You have been through the whole order. If something changed at the property, change its status too: this tab is there for the transition, not for good.',
  option: 'Option',
  effort2: 'Effort',
  risk2: 'Risk',
  time: 'Time',
  whatItMeans2: (p0: string | number) => `What it means: ${p0}`,
  suitsYouIf: 'Suits you if',
  whatYouPay: 'What you pay',
  whatItMeans3: (p0: string | number) => `What it means: ${p0}`,
  effort3: 'Effort: ',
  risk3: ' · Risk: ',
  time2: ' · Time: ',
  netProceedsOfThe: 'Net proceeds of the sale',
  whatItIsBased: 'What it is based on',
  anEstimateBasedOn: (p0: string | number) => `An estimate, based on the value you have entered (${p0}).`,
  howYouSell: 'How you sell',
  withAnAgent: 'With an agent',
  onYourOwn: 'On your own',
  netProceedsOfThe2: 'Net proceeds of the sale, estimated',
  settleTheFinalAmount: ' Settle the final amount with your accountant or notary.',
  whoCanPayFor: 'Who can pay for what',
  whenARateIs: 'When a rate is shown',
  aRateIsShown: 'A rate is shown only for the round that has a Government Gazette publication. For the other programs the terms change in every round, so you read them on the official page.',
  whatItMeans4: (p0: string | number) => `What it means: ${p0}`,
  confirm: 'Confirm',
  officialPage: 'Official page',
  renovationAmount: 'Renovation amount',
  aMonthFor: 'a month for ',
  yearsTotalInterest: ' years · total interest ',
  whatTheInstallmentIs: 'What the installment is based on',
  anIndicativeHomeImprovement: 'An indicative home improvement loan installment at an assumed rate of ',
  over: ' over ',
  yearsTodaySRates: ' years. Today’s rates and fees are compared in the “',
  reference: 'Reference',
  theRulesThatCost: 'The rules that cost money',
  theRule: (p0: string | number) => `The rule: ${p0}`,
  toConfirm: 'To confirm',
  whereToCheck: (p0: string | number) => `Where to check: ${p0}`,
  where: 'Where',
  whyItChanges: 'Why it changes',
};

export type PlanEn = typeof PLAN_EN;
