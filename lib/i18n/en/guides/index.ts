// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΟΔΗΓΟΙ ΣΤΑ ΑΓΓΛΙΚΑ: ΚΑΤΑΛΟΓΟΣ
// ─────────────────────────────────────────────────────────────────────────
// Ενας οδηγός ανά ελληνικό οδηγό που έχει αγγλική σελίδα (lib/i18n/paths.ts).
// Οι ημερομηνίες δημοσίευσης και ενημέρωσης είναι του ελληνικού οδηγού
// (app/odigos/guides.ts): η αγγλική απόδοση ακολουθεί το ίδιο περιεχόμενο.
// ═══════════════════════════════════════════════════════════════════════════
import type { TopicId } from '@/lib/core/topics';
import { enPathFor } from '@/lib/i18n/paths';

export interface EnGuide { el: string; title: string; desc: string; topic: TopicId }

const GUIDES_EN: readonly EnGuide[] = [
  {
    el: '/odigos/forologia-enoikion-2026', topic: 'enoikia',
    title: 'Greek rental income tax in 2026',
    desc: 'The new brackets, the standard deduction and the rule on collecting rent through a bank, with worked examples.',
  },
  {
    el: '/odigos/pos-ypologizetai-o-enfia', topic: 'enfia',
    title: 'How ENFIA is calculated',
    desc: 'Greece’s annual property tax, step by step: zone price, floor area, floor, age, reductions and surcharge.',
  },
  {
    el: '/odigos/kathari-apodosi-akinitou', topic: 'agora',
    title: 'Net rental yield on a Greek property',
    desc: 'From gross to net: income tax, ENFIA and running costs, and why the gap is larger than it looks.',
  },
  {
    el: '/odigos/enfia-2026-pliromi-doseis-pistopoiitiko', topic: 'enfia',
    title: 'ENFIA 2026: payment, installments and the certificate',
    desc: 'When each installment is due, where to pay on myAADE and how to get an ENFIA certificate for a sale.',
  },
  {
    el: '/odigos/oristikopoiisi-enfia', topic: 'enfia',
    title: 'Finalizing the ENFIA certificate: who does it and when',
    desc: 'The notary does it when the deed is signed. What the owner does before that, how long the certificate is valid and what happens if you owe ENFIA.',
  },
  {
    el: '/odigos/airbnb-takk-2026', topic: 'enoikia',
    title: 'Airbnb tax in Greece in 2027',
    desc: 'The climate crisis resilience fee per night in summer and winter, how to file it on myAADE and how the income is taxed.',
  },
  {
    el: '/odigos/vraxyxronia-ama-prodiagrafes-2026', topic: 'enoikia',
    title: 'Short-term rentals in Greece: the AMA registry and requirements',
    desc: 'The freeze on new registrations in central Athens and Thessaloniki, why the AMA doesn’t transfer, safety requirements and fines.',
  },
  {
    el: '/odigos/forologikes-prothesmies-idioktiton', topic: 'enfia',
    title: 'Greek property tax calendar for owners',
    desc: 'When ENFIA is paid, when form E9 is needed, when the income tax return is due and what short-term rentals file every month.',
  },
  {
    el: '/odigos/ekptosi-forou-anakainisis', topic: 'enfia',
    title: 'Greek renovation tax credit',
    desc: 'How the Article 39B credit cuts income tax, the conditions on payment and invoices, and how it differs from Anakainizo 2026.',
  },
  {
    el: '/odigos/enoikio-meso-trapezas', topic: 'enoikia',
    title: 'Rent through a bank in Greece',
    desc: 'Why rent collected in cash loses the standard deduction, from when, what counts as a bank payment and what it costs in euros.',
  },
  {
    el: '/odigos/plafon-3-emporikes-misthoseis-2026', topic: 'enoikia',
    title: 'The cap on commercial rent increases in 2026',
    desc: 'Which existing commercial leases the cap covers, which landlords are exempt and how much the rent changes, with an example.',
  },
  {
    el: '/odigos/spiti-mou-3-ti-allazei', topic: 'agora',
    title: 'Spiti mou III: Greece’s state-backed home loans',
    desc: 'The terms of Spiti mou III from the decision in the Government Gazette, article by article, next to what Spiti mou I and II offered.',
  },
  {
    el: '/odigos/foros-metavivasis-agorastes-ektos-ee-2027', topic: 'agora',
    title: 'Greece’s higher transfer tax for buyers resident outside the EU/EEA',
    desc: 'Who pays the higher rate on a home bought by a tax resident outside the EU/EEA, from when, the Article 42 exception and worked examples.',
  },
  {
    el: '/odigos/akinito-stin-ellada-apo-to-exoteriko', topic: 'enfia',
    title: 'Owning property in Greece from abroad: taxes for non-residents',
    desc: 'Tax number, ENFIA, rental income tax and deadlines for owners outside Greece, with the source of each rule.',
  },
  {
    el: '/odigos/dilosi-misthosis-taxisnet', topic: 'enoikia',
    title: 'Declaring a lease in Greece on myAADE',
    desc: 'Who files the lease declaration, by when, what it asks for, how the tenant accepts it and how to report a change or the end of a lease.',
  },
  {
    el: '/odigos/e9-dilosi-stoixeion-akiniton', topic: 'enfia',
    title: 'Form E9: Greece’s property register for tax',
    desc: 'What form E9 is, when to file it after a purchase or an inheritance, and how it leads to ENFIA.',
  },
  {
    el: '/odigos/diorthosi-e9', topic: 'enfia',
    title: 'Correcting form E9: wrong floor area and past years',
    desc: 'How to correct a mistake in form E9, what a wrong floor area does to ENFIA and which past years can be corrected without penalties.',
  },
  {
    el: '/odigos/klironomia-akinitou', topic: 'agora',
    title: 'Inheriting property in Greece: tax, acceptance and deadlines',
    desc: 'Inheritance tax by family relationship, the first-home exemption, accepting or renouncing, liability for debts and every deadline.',
  },
  {
    el: '/odigos/goniki-paroxi-akinitou', topic: 'agora',
    title: 'Gifting property to your children in Greece',
    desc: 'The tax on a parental gift or donation of property, the exempt amount, the first-home exemption and the steps up to the deed.',
  },
  {
    el: '/odigos/timi-zonis-antikeimeniki-axia', topic: 'enfia',
    title: 'Zone price and objective value in Greece',
    desc: 'What the zone price is, how it leads to a property’s objective value, where to find it and how to challenge it.',
  },
  {
    el: '/odigos/apodeixi-enoikiou', topic: 'enoikia',
    title: 'Rent receipts in Greece, with a template',
    desc: 'When a tenant can ask for a rent receipt, what it states, what applies when rent is paid through a bank and a template to copy.',
  },
  {
    el: '/odigos/o-enoikiastis-den-plironei', topic: 'enoikia',
    title: 'Your tenant in Greece is not paying: step by step',
    desc: 'Notice, eviction order and enforcement in order, with the earliest dates, the cost and how unpaid rent is kept out of your tax.',
  },
  {
    el: '/odigos/eggyisi-enoikiou', topic: 'enoikia',
    title: 'Rental deposit in Greece: amount and return',
    desc: 'What a landlord can ask for and keep, when the deposit is returned and what to do if it isn’t, with templates and a calculator.',
  },
  {
    el: '/odigos/koinoxrista-polykatoikias', topic: 'enoikia',
    title: 'Building charges in Greece: who pays what',
    desc: 'Who pays for cleaning, heating, the elevator and the reserve fund, how the shares work and what an empty apartment owes.',
  },
  {
    el: '/odigos/epistrofi-enoikiou', topic: 'enoikia',
    title: 'Greece’s annual rent rebate for tenants',
    desc: 'Who gets the yearly rent rebate, how much it is, when it is paid and what the lease declaration has to do with it.',
  },
  {
    el: '/odigos/protokollo-paradosis-paralavis-misthiou', topic: 'enoikia',
    title: 'Handover report for a rental in Greece, with a template',
    desc: 'What a handover report records when the keys change hands, why both sides sign it and a template to copy.',
  },
  {
    el: '/odigos/poios-plironei-episkevi', topic: 'enoikia',
    title: 'Something broke in your rental in Greece: who pays?',
    desc: 'Water heater, plumbing, damp or a broken window: who pays for each, what to do if the owner does not reply and messages to copy.',
  },
  {
    el: '/odigos/apo-tin-aggelia-sto-misthotirio', topic: 'enoikia',
    title: 'From listing to lease in Greece: the steps in order',
    desc: 'Energy certificate, listing, lease, deposit, lease declaration and first rent, in order, with a checklist to copy.',
  },
  {
    el: '/odigos/telos-topikis-anaptyxis', topic: 'enfia',
    title: 'Greece’s Local Development Charge from 2027',
    desc: 'Which municipal charges it replaces on the electricity bill, how it is worked out and who pays it.',
  },
];

/** Οι οδηγοί με αγγλική σελίδα, με τη διαδρομή της. */
export const enGuides = () => GUIDES_EN.flatMap(g => {
  const href = enPathFor(g.el);
  return href ? [{ ...g, href }] : [];
});

export const GUIDES_HUB_EN = {
  title: 'Greek property guides: rental tax, ENFIA and deadlines',
  h1: 'Guides for property owners in Greece',
  // Έλεγε τρία θέματα ενώ οι αγγλικοί οδηγοί είναι πια έντεκα (έλεγχος SEO 14/12/2026).
  description: 'Plain-English guides for owners in Greece: rental income tax, ENFIA, short-term lets, leases, inheritance, home loans and deadlines, with examples.',
  lede: 'What Greek law says about rent, property tax and yield, in plain English, with every figure from the same code our calculators use.',
  eyebrow: 'Guides',
  more: 'More guides are available in Greek.',
  allInGreek: 'Every guide is also available in Greek.',
  greekHub: 'All guides (Greek)',
};

export const GUIDE_SHELL_EN = {
  eyebrow: 'Guide',
  updated: 'Last updated',
  sources: 'Sources',
  toc: 'In this guide',
  sourcesTitle: 'Legal basis and sources',
  basis: 'Legal basis',
  method: 'How we calculate',
  faqOver: 'FAQ',
  calcOver: 'Calculate',
  calcNote: 'On the device, with no sign-up required.',
  related: 'More guides',
  disclaimer: 'This guide, like every linked calculator, is indicative. It is not an official AADE assessment, tax advice or a substitute for an accountant.',
  translated: 'Adapted in English from our Greek guide.',
  readGreek: 'Read the Greek version',
  glance: 'At a glance',
  glanceFoot: 'Sources and dates at the end of the guide.',
  quick: 'Short answer',
  topic: 'All guides and calculators on this topic',
};
