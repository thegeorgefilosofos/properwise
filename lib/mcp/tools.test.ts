// npx tsx lib/mcp/tools.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΒΟΗΘΟΣ AI ΛΕΕΙ ΤΟΝ ΑΡΙΘΜΟ ΤΗΣ ΣΕΛΙΔΑΣ
// ─────────────────────────────────────────────────────────────────────────
// Για κάθε περίπτωση: (α) το εργαλείο MCP βγάζει το ποσό που βγάζει ο δημόσιος
// υπολογιστής με τα ίδια στοιχεία· (β) ο σύνδεσμος που δίνει, διαβασμένος ΟΠΩΣ
// τον διαβάζει η σελίδα (`readTool` στο SPEC της), ξαναβγάζει το ίδιο ποσό.
// Και κάθε αποτέλεσμα φέρει τη γραμμή «όχι φορολογική συμβουλή» και `?from=assistant`.
// ═══════════════════════════════════════════════════════════════════════════
import { readTool } from '@/lib/tools/permalink';
import { SPEC as ENFIA_SPEC } from '@/lib/tools/enfiaSpec';
import { SPEC as RENT_SPEC } from '@/app/ypologismos-forou-enoikion/spec';
import { enfiaInputs, enfiaPublicEstimate } from '@/lib/tools/enfiaCarry';
import { enfiaLedger } from '@/lib/tools/enfiaLedger';
import { enfiaInstalments } from '@/lib/tools/enfiaSchedule';
import { rentTaxFigures, RENT_FIRST_YEAR } from '@/lib/tools/rentTax';
import { incomeYearFor } from '@/lib/core/declarationYear';
import { parseAmount } from '@/lib/core/greek';
import { roundHalfUp } from '@/lib/core/money';
import { deadlinesOfMonth } from '@/lib/seo/prothesmies';
import { LISTED_GUIDES } from '@/app/odigos/guides';
import { ASSISTANT_DISCLAIMER } from '@/lib/legal/assistantDisclaimer';
import { regulated } from '@/lib/legal/validity';
import { SPEC as SHORT_SPEC } from '@/app/vraxyxronia-i-makroxronia/spec';
import { compareShortVsLong, shortVsLongInput } from '@/lib/tools/shortVsLong';
import { SPEC as LOAN_SPEC } from '@/app/ypologismos-stegastikou-daneiou/spec';
import { SPEC as POWER_SPEC } from '@/app/sygkrisi-timologion-revmatos/spec';
import { SPEC as YIELD_SPEC } from '@/app/kathari-apodosi/spec';
import { SPEC as RENO_SPEC } from '@/app/ypologismos-ekptosis-anakainisis/spec';
import { mortgageInputs, mortgagePlan, borrowingCapacity, RATE_SHOCK } from '@/lib/tools/stegastiko';
import { comparePower, powerInput } from '@/lib/tools/revma';
import { propertyYield, yieldInput } from '@/lib/tools/apodosi';
import { renoFromFields } from '@/lib/tools/reno';
import { TARIFFS_VERIFIED } from '@/lib/energy/catalogue';
import { spitiMou3Line, SPITI_MOU_3_INTEREST } from '@/lib/loans/recommend';
import { SPITI_MOU_3_KYA, SPITI_MOU_3_TERMS, SPITI_MOU_3_OPENING } from '@/lib/loans/spitiMou3';
import {
  enfiaEstimate, rentTaxEstimate, shortTermEstimate, taxDeadlines, findGuide, deadlineMonthOk, rentYears,
  spitiMou3Status, electricityTariffCompare, mortgageEstimate, renovationTaxCredit, rentalYieldEstimate,
  type EnfiaArgs, type ShortArgs, type MortgageArgs, type PowerArgs, type YieldArgs, type RenoArgs,
} from './tools';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };
const TODAY = '2026-12-21';
const params = (url: string) => new URL(url).searchParams;
const fromAssistant = (url: string) => params(url).get('from') === 'assistant' && url.startsWith('https://');
// Η πηγή και η ημερομηνία ελέγχου βγαίνουν από το μητρώο ισχύος (lib/legal/validity.ts):
// η παλαιότερη ανθρώπινη ημερομηνία των εγγραφών της ομάδας, η επίσημη σελίδα της πρώτης.
const asOfOf = (ids: string[]) => ids.some(id => regulated(id).checkedAt === null) ? null
  : ids.map(id => regulated(id).checkedAt as string).sort()[0];
const sourceOk = (s: { name: string; url?: string }, id: string) => !!s.name && s.url === regulated(id).source;

// ── 1. ΕΝΦΙΑ ─────────────────────────────────────────────────────────────
const ENFIA_CASES: EnfiaArgs[] = [
  { sqm: 85, zone_price: 1400, floor: 'second', age: 'y26_plus' },                       // οι προεπιλογές της σελίδας
  { sqm: 120, zone_price: 2600, floor: 'fifth_plus', age: 'y0_4', ownership_pct: 50 },
  { sqm: 300, zone_price: 3000, floor: 'ground', age: 'y10_14', ownership_pct: 50 },     // πρόσθετος φόρος, μετρημένη περίπτωση της σελίδας
  { sqm: 64.5, zone_price: 950.25, floor: 'basement', age: 'pre1930', aux_sqm: 12.5 },
  { sqm: 90, zone_price: 2000, floor: 'third', age: 'y10_14', taxable_value: 155000 },   // αξία από το εκκαθαριστικό
  { sqm: 400, zone_price: 5200, floor: 'third', age: 'y5_9' },                           // προσαύξηση
];
for (const a of ENFIA_CASES) {
  const out = enfiaEstimate(a, TODAY);
  const tag = JSON.stringify(a);
  if (!('annual_eur' in out)) { ok(`ΕΝΦΙΑ ${tag}: αποτέλεσμα`, false); continue; }
  // Η σελίδα με τις ίδιες τιμές στα πεδία της.
  const page = enfiaPublicEstimate(enfiaInputs({
    tm: String(a.sqm).replace('.', ','), zoni: String(a.zone_price).replace('.', ','), orofos: a.floor, palaiotita: a.age,
    pososto: String(a.ownership_pct ?? 100), voith: a.aux_sqm ? String(a.aux_sqm).replace('.', ',') : '', axia: a.taxable_value ? String(a.taxable_value) : '',
  })!)!;
  ok(`ΕΝΦΙΑ ${tag}: ίδιο ετήσιο με τη σελίδα (${out.annual_eur} = ${page.annual})`, out.annual_eur === page.annual);
  const l = enfiaLedger(page);
  ok(`ΕΝΦΙΑ ${tag}: ίδια ανάλυση`, out.breakdown_eur.main_tax === l.basic && out.breakdown_eur.reduction === l.reduction);
  // Ο σύνδεσμος, όπως τον διαβάζει η σελίδα.
  const viaLink = enfiaPublicEstimate(enfiaInputs(readTool(ENFIA_SPEC, params(out.url)))!)!;
  ok(`ΕΝΦΙΑ ${tag}: ο σύνδεσμος ξαναβγάζει το ίδιο ποσό`, viaLink.annual === out.annual_eur);
  ok(`ΕΝΦΙΑ ${tag}: σύνδεσμος στον υπολογιστή με from=assistant`, fromAssistant(out.url) && new URL(out.url).pathname === '/ypologismos-enfia');
  ok(`ΕΝΦΙΑ ${tag}: νομική βάση`, out.legal_basis.includes('ν. 5219/2025'));
  const plan = enfiaInstalments(page.annual, Number(TODAY.slice(0, 4)));
  ok(`ΕΝΦΙΑ ${tag}: δόσεις του ίδιου προγράμματος, με την επόμενη από σήμερα`, out.instalments?.count === plan.length
    && out.instalments.next_due === (plan.find(p => p.date >= TODAY)?.date ?? null));
  ok(`ΕΝΦΙΑ ${tag}: πηγή και ημερομηνία από το μητρώο ισχύος`, out.as_of === asOfOf(['enfia-coefficients', 'enfia-thresholds']) && sourceOk(out.source, 'enfia-coefficients'));
  ok(`ΕΝΦΙΑ ${tag}: η γραμμή «όχι συμβουλή»`, out.disclaimer === ASSISTANT_DISCLAIMER);
}

// ── 2. ΦΟΡΟΣ ΕΝΟΙΚΙΩΝ ────────────────────────────────────────────────────
const RENT_CASES: { monthly_rent: number; months?: number; year?: number; via_bank?: boolean }[] = [
  { monthly_rent: 600 },
  { monthly_rent: 650.5, months: 10 },
  { monthly_rent: 1700, year: 2025 },
  { monthly_rent: 4000, year: 2026, via_bank: false },
  { monthly_rent: 2500, months: 7, year: 2026 },
];
const amount = (s: string) => Math.max(0, parseAmount(s) ?? 0);
for (const a of RENT_CASES) {
  const out = rentTaxEstimate(a, TODAY);
  const tag = JSON.stringify(a);
  if (!('tax_eur' in out)) { ok(`ενοίκια ${tag}: αποτέλεσμα`, false); continue; }
  const year = incomeYearFor(a.year ? String(a.year) : '', TODAY, RENT_FIRST_YEAR);
  const page = rentTaxFigures(a.monthly_rent, a.months ?? 12, year, a.via_bank !== false);
  ok(`ενοίκια ${tag}: ίδιος φόρος με τη σελίδα (${out.tax_eur})`, out.tax_eur === roundHalfUp(page.tax, 2) && out.income_year === year);
  ok(`ενοίκια ${tag}: ίδια καθαρά`, out.net_after_tax_eur === roundHalfUp(page.net, 2));
  const v = readTool(RENT_SPEC, params(out.url));
  const viaLink = rentTaxFigures(amount(v.enoikio), amount(v.mines), incomeYearFor(v.etos, TODAY, RENT_FIRST_YEAR), v.trapeza !== '0');
  ok(`ενοίκια ${tag}: ο σύνδεσμος ξαναβγάζει τον ίδιο φόρο`, roundHalfUp(viaLink.tax, 2) === out.tax_eur);
  ok(`ενοίκια ${tag}: σύνδεσμος με from=assistant`, fromAssistant(out.url) && new URL(out.url).pathname === '/ypologismos-forou-enoikion');
  ok(`ενοίκια ${tag}: νομική βάση, ημερομηνία, «όχι συμβουλή»`, out.legal_basis.includes('ΚΦΕ') && !!out.as_of && out.disclaimer === ASSISTANT_DISCLAIMER);
  ok(`ενοίκια ${tag}: πηγή και ημερομηνία από το μητρώο ισχύος`, out.as_of === asOfOf(['rental-brackets', 'presumptive-deduction']) && sourceOk(out.source, 'rental-brackets'));
}
ok('ενοίκια: χρονιά εκτός επιλογέα λέγεται, δεν αλλάζει σιωπηλά', 'error' in rentTaxEstimate({ monthly_rent: 600, year: 2019 }, TODAY));
ok('ενοίκια: οι χρονιές της σελίδας', rentYears(TODAY).length > 0 && rentYears(TODAY).every(y => y >= RENT_FIRST_YEAR));

// ── 2β. ΒΡΑΧΥΧΡΟΝΙΑ ─────────────────────────────────────────────────────
const SHORT_CASES: ShortArgs[] = [
  { nightly_price: 80, occupancy_pct: 60, sqm: 75, monthly_rent: 700 },                         // οι προεπιλογές της σελίδας
  { nightly_price: 120, occupancy_pct: 45, sqm: 95, property_type: 'house', season: 'high' },     // χωρίς μακροχρόνια
  { nightly_price: 65.5, occupancy_pct: 72.5, sqm: 40, monthly_rent: 520, platform_fee_pct: 3, cleaning_per_night: 8.5, fixed_per_month: 60 },
  { nightly_price: 300, occupancy_pct: 100, sqm: 160, property_type: 'house', monthly_rent: 2500, platform_fee_pct: 18 },
];
for (const a of SHORT_CASES) {
  const out = shortTermEstimate(a, TODAY);
  const tag = JSON.stringify(a);
  // Η σελίδα με τα ίδια πεδία: ό,τι δεν δίνεται παίρνει την προεπιλογή της φόρμας.
  const f = (n: number | undefined, d: string) => n === undefined ? d : String(n).replace('.', ',');
  const page = compareShortVsLong(shortVsLongInput({
    enoikio: f(a.monthly_rent, SHORT_SPEC.enoikio), timi: f(a.nightly_price, ''), plirotita: f(a.occupancy_pct, ''), tm: f(a.sqm, ''),
    typos: a.property_type === 'house' ? 'house' : 'flat', promitheia: f(a.platform_fee_pct, SHORT_SPEC.promitheia),
    kostos: f(a.cleaning_per_night, SHORT_SPEC.kostos), pagia: f(a.fixed_per_month, SHORT_SPEC.pagia), sezon: a.season ?? SHORT_SPEC.sezon,
  }));
  ok(`βραχυχρόνια ${tag}: ίδια καθαρά με τη σελίδα (${out.short_term.net_eur})`, out.short_term.net_eur === roundHalfUp(page.short.net, 2));
  ok(`βραχυχρόνια ${tag}: ίδιος φόρος και τέλος`, out.short_term.tax_eur === roundHalfUp(page.short.tax, 2) && out.short_term.climate_levy_eur === roundHalfUp(page.short.levy, 2));
  const v = readTool(SHORT_SPEC, params(out.url));
  const viaLink = compareShortVsLong(shortVsLongInput(v));
  ok(`βραχυχρόνια ${tag}: ο σύνδεσμος ξαναβγάζει τα ίδια καθαρά`, roundHalfUp(viaLink.short.net, 2) === out.short_term.net_eur);
  ok(`βραχυχρόνια ${tag}: σύνδεσμος με from=assistant`, fromAssistant(out.url) && new URL(out.url).pathname === '/vraxyxronia-i-makroxronia');
  if (a.monthly_rent !== undefined) {
    ok(`βραχυχρόνια ${tag}: ίδια σύγκριση και κατώφλι`, out.long_term?.net_eur === roundHalfUp(page.long.net, 2) && out.break_even_nights === page.breakEvenNights);
  } else {
    ok(`βραχυχρόνια ${tag}: χωρίς μακροχρόνιο ενοίκιο, καμία σύγκριση`, out.long_term === undefined && out.break_even_nights === undefined);
  }
  ok(`βραχυχρόνια ${tag}: μητρώο ΑΜΑ από το μητρώο ισχύος`, out.registry.official_url === regulated('str-registry').source);
  ok(`βραχυχρόνια ${tag}: οι επόμενες δηλώσεις, από σήμερα`, out.next_filings.length > 0 && out.next_filings.every(d => d.date >= TODAY && d.official_url.startsWith('https://')));
  ok(`βραχυχρόνια ${tag}: πηγή, ημερομηνία, «όχι συμβουλή»`, out.as_of === asOfOf(['climate-levy', 'rental-brackets', 'str-registry'])
    && sourceOk(out.source, 'climate-levy') && out.legal_basis.includes('ν. 5162/2024') && out.disclaimer === ASSISTANT_DISCLAIMER);
}

// ── 3. ΠΡΟΘΕΣΜΙΕΣ ────────────────────────────────────────────────────────
const jan = taxDeadlines('2027-01', TODAY);
ok('προθεσμίες μήνα: ό,τι δείχνει η σελίδα του μήνα', jan.deadlines.length === deadlinesOfMonth('2027-01').length && jan.deadlines.length > 0);
ok('προθεσμίες μήνα: σύνδεσμος στη σελίδα του μήνα', new URL(jan.url).pathname === '/prothesmies/2027-01' && fromAssistant(jan.url));
// Ο βοηθός δέχεται μήνες από πέρσι ως του χρόνου, αλλά σελίδα έχουν μόνο οι
// δώδεκα πριν και οι έντεκα μετά τον τρέχοντα (hasMonthPage). Για μήνα χωρίς
// σελίδα ο σύνδεσμος πηγαίνει στον κόμβο, όχι σε 404 (έλεγχος SEO 22/12/2026).
for (const m of ['2025-01', '2025-11', '2027-12']) {
  const r = taxDeadlines(m, TODAY);
  ok(`προθεσμίες ${m}: χωρίς σελίδα μήνα, σύνδεσμος στον κόμβο`, deadlineMonthOk(m, TODAY) && new URL(r.url).pathname === '/prothesmies' && r.deadlines.length > 0);
}
ok('προθεσμίες 2025-12: ο πρώτος μήνας με σελίδα κρατά τη δική του', new URL(taxDeadlines('2025-12', TODAY).url).pathname === '/prothesmies/2025-12');
ok('προθεσμίες: επίσημη πηγή σε κάθε γραμμή', jan.deadlines.every(d => d.official_url.startsWith('https://')));
const next = taxDeadlines(undefined, TODAY);
ok('χωρίς μήνα: οι επόμενες, από σήμερα', next.deadlines.length > 0 && next.deadlines.every(d => d.date >= TODAY));
ok('προθεσμίες: «όχι συμβουλή»', jan.disclaimer === ASSISTANT_DISCLAIMER && next.disclaimer === ASSISTANT_DISCLAIMER);
ok('μήνας: δεκτός από πέρσι ως του χρόνου', deadlineMonthOk('2025-01', TODAY) && deadlineMonthOk('2027-12', TODAY));
ok('μήνας: όχι έξω από αυτά ή λάθος μορφή', !deadlineMonthOk('2030-01', TODAY) && !deadlineMonthOk('2026-13', TODAY) && !deadlineMonthOk('abc', TODAY));

// ── 4. ΟΔΗΓΟΙ ────────────────────────────────────────────────────────────
const enfiaGuides = findGuide('πώς υπολογίζεται ο ΕΝΦΙΑ');
ok('οδηγοί: έως τρεις', enfiaGuides.guides.length > 0 && enfiaGuides.guides.length <= 3);
ok('οδηγοί: ο πρώτος για ΕΝΦΙΑ', /ΕΝΦΙΑ/.test(enfiaGuides.guides[0]?.title ?? ''));
ok('οδηγοί: και με λατινικά («enfia»)', /ΕΝΦΙΑ/.test(findGuide('enfia').guides[0]?.title ?? ''));
const air = findGuide('airbnb tax', 'en');
ok('οδηγοί: αγγλική σελίδα όπου υπάρχει', air.guides[0]?.url.includes('/en/guides/') === true);
ok('οδηγοί: μόνο οδηγοί του καταλόγου', findGuide('ενοίκια φόρος').guides.every(g => LISTED_GUIDES.some(x => new URL(g.url).pathname === x.href)));
ok('οδηγοί: σύνδεσμοι με from=assistant', [...enfiaGuides.guides.map(g => g.url), enfiaGuides.all_guides].every(fromAssistant));
ok('οδηγοί: τίποτα για άσχετο ερώτημα', findGuide('qqqqzzzz').guides.length === 0);
ok('οδηγοί: περίληψη μίας γραμμής', enfiaGuides.guides.every(g => g.summary.length <= 201 && !g.summary.includes('\n')));
ok('οδηγοί: «όχι συμβουλή»', enfiaGuides.disclaimer === ASSISTANT_DISCLAIMER);

// ── 6. ΣΠΙΤΙ ΜΟΥ ΙΙΙ ─────────────────────────────────────────────────────
// 22/12/2026: η ΚΥΑ 214590 ΕΞ 2026 (ΦΕΚ Β΄ 7749/21.12.2026) δημοσιεύτηκε. Το
// εργαλείο έλεγε ακόμη `kya_published:false` με «ανακοινωμένα» όρια. Τώρα δίνει
// την ΚΥΑ και τους όρους της, ο καθένας με το άρθρο του, από τη μία σταθερά.
{
  const out = spitiMou3Status(TODAY);
  const K = SPITI_MOU_3_TERMS;
  ok('Σπίτι μου ΙΙΙ: η πρόταση κατάστασης της σελίδας', out.status === spitiMou3Line());
  ok('Σπίτι μου ΙΙΙ: η ΚΥΑ δημοσιεύτηκε, ρητά και μηχανικά', out.official_terms.kya_published === true && !('status' in out.official_terms && (out.official_terms as { status?: string }).status === 'awaiting_kya'));
  ok('Σπίτι μου ΙΙΙ: αριθμός, ΦΕΚ, ημερομηνία και διεύθυνση της ΚΥΑ', out.kya.number === SPITI_MOU_3_KYA.number && out.kya.fek === SPITI_MOU_3_KYA.fek
    && out.kya.date === SPITI_MOU_3_KYA.publishedOn && out.kya.url === SPITI_MOU_3_KYA.url && out.kya.sha256 === SPITI_MOU_3_KYA.sha256);
  const tm = out.official_terms;
  ok('Σπίτι μου ΙΙΙ: όρια από τη σταθερά, με άρθρο', tm.max_loan_eur.value === K.maxAmount.value && tm.max_loan_eur.ref === K.maxAmount.ref
    && tm.max_property_value_eur.value === K.maxPropertyValue.value && tm.max_ltv_pct.value === K.maxLtvPct.value
    && tm.age.min === K.ageMin.value && tm.age.max === K.ageMax.value && tm.max_sqm.value === K.maxSqm.value
    && tm.built_by.value === K.builtBy.value && tm.income.single_eur === K.incomeSingle.value
    && tm.income.couple_base_eur === K.incomeMarriedBase.value && tm.income.couple_per_child_eur === K.incomeMarriedPerChild.value
    && tm.income.single_parent_base_eur === K.incomeSingleParentBase.value && tm.income.min_eur === K.incomeMin.value);
  ok('Σπίτι μου ΙΙΙ: κάθε όρος με παραπομπή σε άρθρο', Object.values(tm).filter(v => typeof v === 'object' && v && 'ref' in v).every(v => /^άρθρο \d+/.test((v as { ref: string }).ref)));
  ok('Σπίτι μου ΙΙΙ: οι γραμμές των όρων', Array.isArray(out.official_terms.lines) && out.official_terms.lines.every(l => /^άρθρο \d+/.test(l.ref)));
  ok('Σπίτι μου ΙΙΙ: οι αιτήσεις δεν έχουν ανοίξει, με την ημερομηνία ελέγχου', out.applications.open === false
    && out.applications.opens_on === null && out.applications.last_checked === SPITI_MOU_3_OPENING.checkedAt
    && out.applications.deadline === K.applicationDeadline.value && out.applications.contract_deadline === K.contractDeadline.value);
  ok('Σπίτι μου ΙΙΙ: καμία «ανακοίνωση, όχι ΦΕΚ» πια', !('announced' in out) && !/όχι ακόμη ΦΕΚ|Αναμένεται ΚΥΑ/.test(JSON.stringify(out)));
  ok('Σπίτι μου ΙΙΙ: το επιτόκιο της τράπεζας λέγεται όρος της τράπεζας', /bank/i.test(out.official_terms.bank_rate_note));
  ok('Σπίτι μου ΙΙΙ: οι τράπεζες της εκδήλωσης ενδιαφέροντος', out.banks.length === SPITI_MOU_3_INTEREST.banks.length && out.banks.every(b => b.url.startsWith('https://')));
  ok('Σπίτι μου ΙΙΙ: πηγή η ΚΥΑ, λήξη από το μητρώο ισχύος', out.source.url === SPITI_MOU_3_KYA.url && out.valid_to === regulated('spiti-mou-3').validTo);
  ok('Σπίτι μου ΙΙΙ: σύνδεσμος στον οδηγό με from=assistant', fromAssistant(out.url) && new URL(out.url).pathname === '/odigos/spiti-mou-3-ti-allazei');
  ok('Σπίτι μου ΙΙΙ: «όχι συμβουλή»', out.disclaimer === ASSISTANT_DISCLAIMER);
}

// ── 7. ΡΕΥΜΑ ─────────────────────────────────────────────────────────────
const POWER_CASES: PowerArgs[] = [
  { kwh: 300 },                                                       // οι προεπιλογές της σελίδας
  { kwh: 4200, period: 'year', night_pct: 30, e_bill: false, kind: 'blue' },
  { kwh: 180.5, kind: 'green' },
  { kwh: 650, kind: 'fixed_monthly' },
];
for (const a of POWER_CASES) {
  const out = electricityTariffCompare(a, TODAY);
  const tag = JSON.stringify(a);
  const v = readTool(POWER_SPEC, params(out.url));
  const page = comparePower(powerInput(v), new Date(`${TODAY}T12:00:00`));
  ok(`ρεύμα ${tag}: ίδια κατάταξη με τη σελίδα`, out.ranked === page.recommend && out.tariffs.length === Math.min(5, page.rows.length)
    && out.tariffs.every((t, i) => t.tariff === page.rows[i].t.name && t.provider === page.rows[i].t.providerLabel
      && t.monthly_eur === page.rows[i].monthly && t.rank === page.rows[i].rank));
  ok(`ρεύμα ${tag}: το φθηνότερο της σελίδας`, (out.cheapest?.tariff ?? null) === (page.cheapest?.t.name ?? null));
  ok(`ρεύμα ${tag}: κατανάλωση μήνα`, out.kwh_monthly === roundHalfUp(page.kwhMonthly, 2));
  ok(`ρεύμα ${tag}: τιμές με ημερομηνία ελέγχου`, out.as_of === TARIFFS_VERIFIED && !!out.source.url && out.legal_basis.includes('ΡΑΑΕΥ'));
  ok(`ρεύμα ${tag}: σύνδεσμος με from=assistant`, fromAssistant(out.url) && new URL(out.url).pathname === '/sygkrisi-timologion-revmatos' && out.disclaimer === ASSISTANT_DISCLAIMER);
}

// ── 8. ΣΤΕΓΑΣΤΙΚΟ ────────────────────────────────────────────────────────
const LOAN_CASES: MortgageArgs[] = [
  { loan_amount: 150000, years: 25, rate_type: 'fixed', rate_pct: 3.4, monthly_income: 2000 },
  { loan_amount: 220000, years: 30, rate_type: 'floating', euribor_pct: 2.1, spread_pct: 1.9, monthly_income: 3100, existing_monthly_debt: 250, first_home: false },
  { loan_amount: 90000.5, years: 45, rate_type: 'fixed', rate_pct: 4.25 },         // διάρκεια πάνω από το ταβάνι
];
for (const a of LOAN_CASES) {
  const out = mortgageEstimate(a);
  const tag = JSON.stringify(a);
  if (!('monthly_payment_eur' in out)) { ok(`δάνειο ${tag}: αποτέλεσμα`, false); continue; }
  const i = mortgageInputs(readTool(LOAN_SPEC, params(out.url)));
  const plan = mortgagePlan(i.loan, i.rate as number, i.years);
  ok(`δάνειο ${tag}: ίδια δόση με τη σελίδα (${out.monthly_payment_eur})`, out.monthly_payment_eur === roundHalfUp(plan.monthly, 2) && out.years === i.years);
  ok(`δάνειο ${tag}: ίδιοι τόκοι`, out.total_interest_eur === roundHalfUp(plan.totalInterest, 2));
  if (a.rate_type === 'floating') ok(`δάνειο ${tag}: +1 μονάδα όπως η σελίδα`, out.if_rate_up_1pt_monthly_eur === roundHalfUp(mortgagePlan(i.loan, (i.rate as number) + RATE_SHOCK, i.years).monthly, 2));
  if (a.monthly_income !== undefined) {
    const cap = borrowingCapacity({ incomeMonthly: i.income, firstTimeBuyer: i.firstTime, existingMonthlyDebt: i.debts, desiredAmount: i.loan, ratePct: i.rate as number, years: i.years });
    ok(`δάνειο ${tag}: ίδια δανειοληπτική ικανότητα`, out.affordability?.max_loan_eur === roundHalfUp(cap.maxLoan, 2) && out.affordability?.max_monthly_eur === roundHalfUp(cap.maxMonthly, 2));
  } else ok(`δάνειο ${tag}: χωρίς εισόδημα, καμία ικανότητα`, out.affordability === undefined);
  ok(`δάνειο ${tag}: σύνδεσμος, βάση, «όχι συμβουλή»`, fromAssistant(out.url) && new URL(out.url).pathname === '/ypologismos-stegastikou-daneiou'
    && out.legal_basis.includes('Τράπεζα της Ελλάδος') && out.disclaimer === ASSISTANT_DISCLAIMER);
}
ok('δάνειο: σταθερό χωρίς επιτόκιο = σφάλμα, όχι μαντεψιά', 'error' in mortgageEstimate({ loan_amount: 100000, years: 20, rate_type: 'fixed' }));
ok('δάνειο: κυμαινόμενο χωρίς περιθώριο = σφάλμα', 'error' in mortgageEstimate({ loan_amount: 100000, years: 20, rate_type: 'floating', euribor_pct: 2 }));

// ── 9. ΑΝΑΚΑΙΝΙΣΗ ────────────────────────────────────────────────────────
const RENO_CASES: RenoArgs[] = [
  { services_eur: 9000, materials_eur: 5000 },                       // οι προεπιλογές της σελίδας
  { services_eur: 30000, materials_eur: 20000 },                     // πάνω από το ταβάνι
  { services_eur: 12000, materials_eur: 3000, yearly_income_tax_eur: [800, 1200, 0, 3000] },
];
for (const a of RENO_CASES) {
  const out = renovationTaxCredit(a);
  const tag = JSON.stringify(a);
  const page = renoFromFields(readTool(RENO_SPEC, params(out.url)));
  ok(`ανακαίνιση ${tag}: ίδια μείωση με τη σελίδα (${out.total_reduction_eur})`, out.total_reduction_eur === page.r.total && out.per_year_eur === page.r.perYear
    && out.materials_counted_eur === page.r.materialsCounted);
  ok(`ανακαίνιση ${tag}: ίδια ανά έτος`, a.yearly_income_tax_eur ? out.applied_eur === page.r.applied && JSON.stringify(out.by_year_eur) === JSON.stringify(page.r.byYear) : out.applied_eur === undefined);
  ok(`ανακαίνιση ${tag}: πηγή και ημερομηνία από το μητρώο ισχύος`, out.as_of === regulated('renovation-39b').checkedAt && out.source.url === regulated('renovation-39b').source && out.legal_basis.includes('39Β'));
  ok(`ανακαίνιση ${tag}: σύνδεσμος με from=assistant`, fromAssistant(out.url) && new URL(out.url).pathname === '/ypologismos-ekptosis-anakainisis' && out.disclaimer === ASSISTANT_DISCLAIMER);
}

// ── 10. ΚΑΘΑΡΗ ΑΠΟΔΟΣΗ ───────────────────────────────────────────────────
const YIELD_CASES: YieldArgs[] = [
  { property_value: 200000, monthly_rent: 700 },                     // οι προεπιλογές της σελίδας
  { property_value: 135000, monthly_rent: 620, months: 11, enfia_eur: 210, expenses_eur: 900, other_rental_income_eur: 9000 },
  { property_value: 480000, monthly_rent: 1850.5, expenses_eur: 2400 },
];
for (const a of YIELD_CASES) {
  const out = rentalYieldEstimate(a, TODAY);
  const tag = JSON.stringify(a);
  const year = Number(TODAY.slice(0, 4));
  const page = propertyYield(yieldInput(readTool(YIELD_SPEC, params(out.url)), year));
  ok(`απόδοση ${tag}: ίδια καθαρά με τη σελίδα (${out.net_eur})`, out.net_eur === roundHalfUp(page.net, 2) && out.tax_eur === roundHalfUp(page.tax, 2));
  ok(`απόδοση ${tag}: ίδια απόδοση`, out.net_yield_pct === (page.netYield === null ? null : roundHalfUp(page.netYield * 100, 2))
    && out.gross_yield_pct === (page.grossYield === null ? null : roundHalfUp(page.grossYield * 100, 2)));
  ok(`απόδοση ${tag}: πηγή και ημερομηνία`, out.as_of === asOfOf(['rental-brackets', 'presumptive-deduction', 'enfia-coefficients']) && out.tax_year === year);
  ok(`απόδοση ${tag}: σύνδεσμος με from=assistant`, fromAssistant(out.url) && new URL(out.url).pathname === '/kathari-apodosi' && out.disclaimer === ASSISTANT_DISCLAIMER);
}

// ── 11. Η ΓΡΑΜΜΗ ΚΑΙ Ο,ΤΙ ΔΕΝ ΛΕΓΕΤΑΙ ─────────────────────────────────────
ok('η γραμμή λέει «όχι φορολογική συμβουλή» και «λογιστή»', /όχι φορολογική συμβουλή/.test(ASSISTANT_DISCLAIMER) && /λογιστή/.test(ASSISTANT_DISCLAIMER) && /not tax advice/.test(ASSISTANT_DISCLAIMER));
ok('η γραμμή χωρίς κόμμα πριν από «και»', !/,\s*(και|κι)(?!\p{L})/u.test(ASSISTANT_DISCLAIMER));

if (fail) { console.error(`✗ mcp/tools: ${fail} απέτυχαν από ${pass + fail}`); process.exit(1); }
console.log(`✓ mcp/tools: ${pass} έλεγχοι πέρασαν`);
