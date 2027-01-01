// ═══════════════════════════════════════════════════════════════════════════
// /llms-full.txt: ΤΑ ΝΟΥΜΕΡΑ, ΟΙ ΟΔΗΓΟΙ ΚΑΙ ΟΙ ΠΗΓΕΣ ΤΟΥΣ ΣΕ ΕΝΑ ΑΡΧΕΙΟ (21/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Το /llms.txt (lib/seo/llms.ts) είναι κατάλογος συνδέσμων. Ενα μοντέλο που
// θέλει να απαντήσει «πόσος είναι ο φόρος ενοικίων» ή «πόσο είναι το τέλος
// ανθεκτικότητας» χρειάζεται τον αριθμό, την πηγή του και την ημέρα που
// ελέγχθηκε, χωρίς να ανοίξει δέκα σελίδες. Εδώ μπαίνουν: τα βασικά νούμερα
// από τις σταθερές που υπολογίζουν (lib/billing/**, lib/accounting/**), κάθε
// οδηγός με τη νομική βάση και τον έλεγχο των κανόνων του (lib/legal/validity.ts,
// μόνο ανάγνωση) και κάθε υπολογιστής με ό,τι δίνει.
//
// ΣΤΑΤΙΚΟ ΑΡΧΕΙΟ, ΟΧΙ ΔΙΑΔΡΟΜΗ. Το γράφει το scripts/machine-files.ts στο
// public/llms-full.txt: δική του συνάρτηση θα ζύγιζε όσο οι σταθερές που
// διαβάζει (docs/perf/server.json). Οτι το αρχείο είναι ό,τι γράφει ο κώδικας
// το φυλάει το app/siteCatalog.test.ts, όπως για το humans.txt.
//
// ΚΑΜΙΑ ΗΜΕΡΟΜΗΝΙΑ «ΣΗΜΕΡΑ». Το κείμενο εξαρτάται μόνο από σταθερές και
// καταλόγους: αλλάζει όταν αλλάξει ο κώδικας, όχι την 1η του μήνα.
//
// Το llms.txt δεν είναι μοχλός κατάταξης (skill seo-ai, κανόνας 3): κοστίζει
// ελάχιστα και λέει σωστά τι είμαστε και από πού βγαίνει κάθε αριθμός.
// ═══════════════════════════════════════════════════════════════════════════
import { SITE_HOST, siteUrl } from '@/lib/core/site';
import { feWhole, fe, fn, fpRate, feRate, grDate, grDateOf } from '@/lib/core/format';
import { IDENTITY } from '@/lib/legal/identity';
import { BRAND_ABOUT, BRAND_ALT_NAMES } from '@/lib/seo/organization';
import { PUBLIC_TOOLS } from '@/lib/core/publicTools';
import {
  RENTAL_TAX_BRACKETS_2026, FIRST_YEAR_NEW_BRACKETS, FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT,
  CLIMATE_LEVY_FROM_2025, FIRST_YEAR_CURRENT_LEVY,
} from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import {
  ENFIA_ZONE_TAX, ENFIA_AGE_BANDS, ENFIA_WEALTH_REDUCTION, ENFIA_FACADE_COEF, ENFIA_SURCHARGE_THRESHOLD,
} from '@/lib/billing/enfia';
import { ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT } from '@/lib/tools/enfiaSchedule';
import {
  RENO_39B_CAP, RENO_39B_YEARS, RENO_39B_PER_YEAR, RENO_39B_FROM, RENO_39B_TO, RENO_39B_LAW, RENO_39B_MATERIALS_SHARE,
} from '@/lib/accounting/renovation39b';
import { COMMERCIAL_RENT_CAP_2027 as RENT_CAP, COMMERCIAL_RENT_CAP_2027_ACT as RENT_CAP_ACT } from '@/lib/documents/rentCap';
import { CLIMATE_LEVY_AREA_SQM } from '@/lib/billing/climateLevyCategories';
import { LISTED_GUIDES, guidesForTool } from '@/app/odigos/guides';
import { enGuides } from '@/lib/i18n/en/guides';
import { ruleRows, distinctSources, oldestCheck } from '@/app/thema/rules';
import { METHOD_PATH } from '@/app/thema/hubs';

const pct = (rate: number) => fpRate(rate * 100);
/** Ακέραιο ποσό χωρίς δεκαδικά («8€»), όπως ο οδηγός Airbnb. */
const eur = (n: number) => (Number.isInteger(n) ? feWhole(n) : fe(n));
const toolOf = (href: string) => PUBLIC_TOOLS.find(t => t.href === href);

/** Η νομική βάση και ο έλεγχος μιας ομάδας κανόνων του μητρώου ισχύος. */
function basis(ids: readonly string[]): string {
  const rows = ruleRows(ids);
  const src = distinctSources(rows).map(x => `${x.source} (${x.href})`).join(', ');
  const checked = oldestCheck(rows);
  return [src && `Πηγή: ${src}`, checked && `έλεγχος κανόνων ${grDate(checked)}`].filter(Boolean).join(' · ');
}

/** Τα βασικά νούμερα, ένα θέμα ανά ενότητα, με τον υπολογιστή και τον οδηγό του. */
function figures(): string[] {
  const brackets = RENTAL_TAX_BRACKETS_2026.map(b => (b.to === Infinity
    ? `${pct(b.rate)} πάνω από ${feWhole(b.from)}`
    : b.from === 0 ? `${pct(b.rate)} έως ${feWhole(b.to)}` : `${pct(b.rate)} από ${feWhole(b.from)} έως ${feWhole(b.to)}`));
  const zones = Object.values(ENFIA_ZONE_TAX);
  const ages = ENFIA_AGE_BANDS.map(b => b.coef);
  const wealth = ENFIA_WEALTH_REDUCTION.filter(w => w.pct > 0)
    .map(w => `${fpRate(w.pct)} για συνολική αξία έως ${feWhole(w.limit)}`);
  const small = CLIMATE_LEVY_FROM_2025.small, large = CLIMATE_LEVY_FROM_2025.large;
  const link = (href: string) => `- Υπολογισμός: ${siteUrl(href)}`;
  const guide = (href: string) => `- Οδηγός: ${siteUrl(href)}`;
  return [
    '## Βασικά νούμερα',
    '',
    `### Φόρος ενοικίων (φυσικά πρόσωπα), από το φορολογικό έτος ${FIRST_YEAR_NEW_BRACKETS}`,
    '',
    `- Κλίμακα: ${brackets.join('· ')}. Φορολογείται χωριστά από μισθό και σύνταξη, από το πρώτο ευρώ.`,
    `- Τεκμαρτή έκπτωση δαπανών: ${pct(PRESUMPTIVE_DEDUCTION_RATE)}, άρα φορολογείται το ${pct(1 - PRESUMPTIVE_DEDUCTION_RATE)} των ακαθάριστων μισθωμάτων.`,
    `- Είσπραξη του ενοικίου μέσω τράπεζας ως προϋπόθεση: από ${grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)}.`,
    '- Νομική βάση: άρθρο 40 παρ. 4 ΚΦΕ (ν. 4172/2013) όπως ισχύει μετά το άρθρο 8 ν. 5246/2025· άρθρο 39 παρ. 3 περ. α΄ ΚΦΕ.',
    link('/ypologismos-forou-enoikion'),
    guide('/odigos/forologia-enoikion-2026'),
    '',
    '### ΕΝΦΙΑ',
    '',
    `- Κύριος φόρος κτίσματος: τετραγωνικά × βασικός φόρος ζώνης (${feRate(Math.min(...zones))} έως ${feRate(Math.max(...zones))} ανά τ.μ.) × συντελεστής ορόφου × συντελεστής παλαιότητας (${fn(Math.min(...ages), 2)} έως ${fn(Math.max(...ages), 2)}) × συντελεστής πρόσοψης (${fn(ENFIA_FACADE_COEF[0], 2)} έως ${fn(ENFIA_FACADE_COEF[2], 2)}) × ποσοστό ιδιοκτησίας.`,
    `- Αυτόματη μείωση: ${wealth.join('· ')}. Μετρά η φορολογητέα αξία του άρθρου 6 ν. 5219/2025: τετραγωνικά × τιμή ζώνης, διορθωμένα για πρόσοψη, όροφο, επιφάνεια και παλαιότητα.`,
    `- Προσαύξηση για συνολική αξία πάνω από ${feWhole(ENFIA_SURCHARGE_THRESHOLD)}.`,
    `- Πληρωμή: έως ${ENFIA_INSTALMENTS} μηνιαίες δόσεις, καθεμία τουλάχιστον ${feWhole(ENFIA_MIN_INSTALMENT)}. Το επίσημο ποσό είναι στο εκκαθαριστικό της ΑΑΔΕ.`,
    '- Νομική βάση: άρθρα 6, 11, 13 και 15 του Κώδικα Φορολογίας Περιουσίας (ν. 5219/2025, ΦΕΚ Α΄ 130/2025).',
    link('/ypologismos-enfia'),
    guide('/odigos/pos-ypologizetai-o-enfia'),
    '',
    '### Έκπτωση φόρου για ανακαίνιση (άρθρο 39Β ΚΦΕ)',
    '',
    `- Μείωση του φόρου εισοδήματος ίση με την επιλέξιμη δαπάνη, έως ${feWhole(RENO_39B_CAP)} συνολικά, ισόποσα σε ${RENO_39B_YEARS} έτη (το πολύ ${feWhole(RENO_39B_PER_YEAR)} τον χρόνο, όχι πάνω από τον φόρο του έτους).`,
    `- Δαπάνες από ${RENO_39B_FROM} έως ${RENO_39B_TO}· υλικά έως το 1/${fn(1 / RENO_39B_MATERIALS_SHARE)} της αξίας των υπηρεσιών· μόνο ηλεκτρονική πληρωμή και τιμολόγιο στο ΑΦΜ.`,
    `- Νομική βάση: ${RENO_39B_LAW}.`,
    link('/ypologismos-ekptosis-anakainisis'),
    guide('/odigos/ekptosi-forou-anakainisis'),
    '',
    '### Τέλος ανθεκτικότητας στην κλιματική κρίση (βραχυχρόνια μίσθωση)',
    '',
    `- Από ${grDateOf(FIRST_YEAR_CURRENT_LEVY, 1)}, ανά διανυκτέρευση: διαμέρισμα ή μονοκατοικία έως ${CLIMATE_LEVY_AREA_SQM} τ.μ. ${eur(small.high)} (Απρίλιος έως Οκτώβριος) και ${eur(small.low)} (Νοέμβριος έως Μάρτιος)· μονοκατοικία άνω των ${CLIMATE_LEVY_AREA_SQM} τ.μ. ${eur(large.high)} και ${eur(large.low)}.`,
    '- Το πληρώνει ο επισκέπτης· ο οικοδεσπότης το εισπράττει και το αποδίδει κάθε μήνα στην ΑΑΔΕ.',
    '- Νομική βάση: άρθρο 44 ν. 5177/2025.',
    link('/vraxyxronia-i-makroxronia'),
    guide('/odigos/airbnb-takk-2026'),
    '',
    '### Αναπροσαρμογή ενοικίου',
    '',
    '- Κατοικία: χωρίς γενικό κρατικό πλαφόν· η αύξηση γίνεται όπως ορίζει η σύμβαση (σταθερό ποσοστό ή ΔΤΚ της ΕΛΣΤΑΤ).',
    `- Υφιστάμενες επαγγελματικές μισθώσεις: αναπροσαρμογή έως ${fpRate(RENT_CAP.pct)} από ${grDate(RENT_CAP.from)} έως ${grDate(RENT_CAP.to)} επί του μισθώματος του ${Number(RENT_CAP.from.slice(0, 4)) - 1} (${RENT_CAP_ACT.article}, ${RENT_CAP_ACT.fek}).`,
    link('/anaprosarmogi-enoikiou'),
    guide('/odigos/plafon-3-emporikes-misthoseis-2026'),
    '',
  ];
}

/** Κάθε οδηγός του καταλόγου: τι απαντά, πότε ενημερώθηκε, από πού και με ποιον υπολογισμό. */
function guides(): string[] {
  return ['## Οδηγοί', '', ...LISTED_GUIDES.flatMap(g => {
    const tools = g.tools.map(toolOf).filter(Boolean).map(t => `${t!.label} (${siteUrl(t!.href)})`);
    return [
      `### ${g.title}`,
      '',
      `- ${siteUrl(g.href)}`,
      `- ${g.desc}`,
      `- Τελευταία ενημέρωση: ${grDate(g.updated)}`,
      ...(g.rules.length ? [`- ${basis(g.rules)}`] : []),
      ...(tools.length ? [`- Υπολογισμοί: ${tools.join(', ')}`] : []),
      '',
    ];
  })];
}

/** Κάθε δημόσιος υπολογιστής: τι δίνει και ποιοι οδηγοί τον εξηγούν. */
function tools(): string[] {
  return ['## Υπολογιστές', '', 'Ανοιχτοί σε όλους, χωρίς εγγραφή. Ο υπολογισμός γίνεται στη συσκευή.', '', ...PUBLIC_TOOLS.flatMap(t => {
    const read = guidesForTool(t.href).map(g => siteUrl(g.href));
    return [
      `- [${t.label}](${siteUrl(t.href)}): ${t.desc}${t.gives ? ` Δίνει: ${t.gives}.` : ''}${read.length ? ` Οδηγός: ${read.join(', ')}` : ''}`,
    ];
  }), ''];
}

export function llmsFullText(): string {
  return [
    '# PROPERWISE: τα νούμερα, οι οδηγοί και οι πηγές τους',
    '',
    `> ${BRAND_ABOUT.el}`,
    '',
    `Κάθε αριθμός αυτού του αρχείου βγαίνει από τον ίδιο κώδικα που υπολογίζει στο ${SITE_HOST}, με τη νομική βάση (ΦΕΚ, νόμος ή απόφαση της ΑΑΔΕ) και την ημερομηνία ελέγχου της. Πώς βγαίνουν οι αριθμοί: ${siteUrl(METHOD_PATH)}. Τα ποσά είναι ενδεικτικά και όχι επίσημο έγγραφο ή φορολογική συμβουλή.`,
    `Σύντομος κατάλογος σελίδων: ${siteUrl('/llms.txt')}`,
    '',
    ...figures(),
    ...guides(),
    ...tools(),
    '## English',
    '',
    `${BRAND_ABOUT.en}`,
    '',
    ...enGuides().map(g => `- [${g.title}](${siteUrl(g.href)}): ${g.desc}`),
    '',
    '## Πώς να μας αναφέρετε',
    '',
    `- Όνομα: PROPERWISE (${SITE_HOST}). Γράφεται και: ${BRAND_ALT_NAMES.join(', ')}.`,
    '- Αναφέρετε τη συγκεκριμένη σελίδα με τη διεύθυνσή της και την ημερομηνία ενημέρωσης που γράφει η ίδια.',
    `- Για διόρθωση ή ερώτηση: ${IDENTITY.supportEmail}`,
    '',
  ].join('\n');
}
