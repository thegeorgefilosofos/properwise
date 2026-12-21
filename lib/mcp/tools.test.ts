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
import { enfiaEstimate, rentTaxEstimate, shortTermEstimate, taxDeadlines, findGuide, deadlineMonthOk, rentYears, type EnfiaArgs, type ShortArgs } from './tools';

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
  { sqm: 400, zone_price: 5200, floor: 'third', age: 'y5_9' },                           // προσαύξηση
];
for (const a of ENFIA_CASES) {
  const out = enfiaEstimate(a, TODAY);
  const tag = JSON.stringify(a);
  if (!('annual_eur' in out)) { ok(`ΕΝΦΙΑ ${tag}: αποτέλεσμα`, false); continue; }
  // Η σελίδα με τις ίδιες τιμές στα πεδία της.
  const page = enfiaPublicEstimate(enfiaInputs({
    tm: String(a.sqm).replace('.', ','), zoni: String(a.zone_price).replace('.', ','), orofos: a.floor, palaiotita: a.age,
    pososto: String(a.ownership_pct ?? 100), voith: a.aux_sqm ? String(a.aux_sqm).replace('.', ',') : '',
  })!)!;
  ok(`ΕΝΦΙΑ ${tag}: ίδιο ετήσιο με τη σελίδα (${out.annual_eur} = ${page.annual})`, out.annual_eur === page.annual);
  const l = enfiaLedger(page);
  ok(`ΕΝΦΙΑ ${tag}: ίδια ανάλυση`, out.breakdown_eur.main_tax === l.basic && out.breakdown_eur.reduction === l.reduction);
  // Ο σύνδεσμος, όπως τον διαβάζει η σελίδα.
  const viaLink = enfiaPublicEstimate(enfiaInputs(readTool(ENFIA_SPEC, params(out.url)))!)!;
  ok(`ΕΝΦΙΑ ${tag}: ο σύνδεσμος ξαναβγάζει το ίδιο ποσό`, viaLink.annual === out.annual_eur);
  ok(`ΕΝΦΙΑ ${tag}: σύνδεσμος στον υπολογιστή με from=assistant`, fromAssistant(out.url) && new URL(out.url).pathname === '/ypologismos-enfia');
  ok(`ΕΝΦΙΑ ${tag}: νομική βάση και ημερομηνία`, out.legal_basis.includes('ν. 4223/2013') && /^\d{4}-\d{2}-\d{2}$/.test(String(out.as_of)));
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

// ── 5. Η ΓΡΑΜΜΗ ΚΑΙ Ο,ΤΙ ΔΕΝ ΛΕΓΕΤΑΙ ─────────────────────────────────────
ok('η γραμμή λέει «όχι φορολογική συμβουλή» και «λογιστή»', /όχι φορολογική συμβουλή/.test(ASSISTANT_DISCLAIMER) && /λογιστή/.test(ASSISTANT_DISCLAIMER) && /not tax advice/.test(ASSISTANT_DISCLAIMER));
ok('η γραμμή χωρίς κόμμα πριν από «και»', !/,\s*(και|κι)(?!\p{L})/u.test(ASSISTANT_DISCLAIMER));

if (fail) { console.error(`✗ mcp/tools: ${fail} απέτυχαν από ${pass + fail}`); process.exit(1); }
console.log(`✓ mcp/tools: ${pass} έλεγχοι πέρασαν`);
