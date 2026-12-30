'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΑΝΑΠΡΟΣΑΡΜΟΓΗ ΕΝΟΙΚΙΟΥ: ο διαδραστικός πυρήνας
// ─────────────────────────────────────────────────────────────────────────
// ΤΡΕΙΣ ΕΡΩΤΗΣΕΙΣ ΜΕ ΤΗ ΣΕΙΡΑ ΠΟΥ ΤΙΣ ΚΑΝΕΙ Ο ΙΔΙΟΚΤΗΤΗΣ. Πόσο θα γίνει το
// ενοίκιο στην επόμενη αναπροσαρμογή, πόσο σε μερικά χρόνια και τι φόρο θα
// πληρώσει με το νέο ποσό. Η τρίτη απαντιέται από τον υπολογιστή φόρου
// ενοικίων, με το νέο μίσθωμα ήδη γραμμένο στον σύνδεσμο.
//
// Ο ΔΤΚ ΔΕΝ ΓΡΑΦΕΤΑΙ ΑΠΟ ΤΟ ΧΕΡΙ ΜΑΣ. Για μήνα που η ΕΛΣΤΑΤ έχει ανακοινώσει,
// η γραμμή παίρνει τον δείκτη από το lib/market/cpi.ts με τον μήνα του. Για
// μήνα χωρίς ανακοίνωση, το ποσοστό είναι του χρήστη: το πεδίο ξεκινά από τον
// πιο πρόσφατο δημοσιευμένο δείκτη και η βοήθεια λέει ότι είναι υπόθεση.
//
// ΚΑΝΕΝΑΣ ΚΑΝΟΝΑΣ ΣΤΗΝ ΟΘΟΝΗ. Το πλαφόν, το 75% και οι στρογγυλοποιήσεις ζουν
// στο lib (lib/tools/anaprosarmogi.ts, που καλεί τον υπολογισμό της ειδοποίησης
// αναπροσαρμογής της εφαρμογής). Η οθόνη μόνο τα δείχνει.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { T } from '@/components/tokens';
import { Btn } from '@/components/Theme';
import { fn as fnEl, fmtFor } from '@/lib/core/format';
import { FIRST_YEAR_NEW_BRACKETS } from '@/lib/billing/greekTax';
import { COMMERCIAL_STAMP_DUTY } from '@/lib/billing/commercialLease';
import { commercialRentCapNear, rentCapLawNom } from '@/lib/documents/rentCap';
import { offeredIncomeYears } from '@/lib/core/declarationYear';
import { parseAmount } from '@/lib/core/greek';
import { monthYearNum } from '@/lib/core/months';
import { RENT_INDEX, RENT_INDEX_LATEST, indexMonthLabel, indexMonthAcc } from '@/lib/market/cpi';
import { adjustPlan, officialIndex, clampYears, YEARS_MAX, type AdjustRow } from '@/lib/tools/anaprosarmogi';
import { parseRate } from '@/lib/tools/stegastiko';
import { toolQuery } from '@/lib/tools/permalink';
import { useToolState, ToolActions, ToolPaper, ToolPaperFoot } from '@/app/ToolShare';
import { ToolClampNote } from '@/app/ToolNotes';
import { ToolNumField, ToolFields, ToolSeg, ToolHero, ToolLedger, ToolStats } from '@/app/ToolParts';
import { ToolSelect } from '@/app/ToolSelect';
import { SPEC as RENT_SPEC } from '@/app/ypologismos-forou-enoikion/spec';
import LiveResult from '@/components/LiveResult';
import { useToolDict, type ToolEn, NO_EN } from '@/lib/i18n/toolEn';
import { localHref } from '@/lib/i18n/paths';
import { ToolCtaHref } from '@/app/ToolCtaLink';
import { toolRentHref } from '@/lib/tools/toolCarry';

/**
 * Τα πεδία όπως ταξιδεύουν στη διεύθυνση. Ο μήνας και ο ΔΤΚ ξεκινούν κενοί:
 * τους συμπληρώνει η σημερινή ημερομηνία και ο τελευταίος δείκτης (`fill`),
 * οπότε ένας κοινοποιημένος σύνδεσμος κουβαλά πάντα τις τιμές με τις οποίες
 * βγήκε το αποτέλεσμα.
 */
const SPEC = {
  enoikio: '800', misthosi: 'katoikia', yfistameni: 'nai', vasi: 'pososto', pososto: '3',
  dtk: '', meros: 'olo', apo: '', eti: '3',
} as const;
const PATH = '/anaprosarmogi-enoikiou';
const RENT_TAX = '/ypologismos-forou-enoikion';
const PLAFON_GUIDE = '/odigos/plafon-3-emporikes-misthoseis-2026';

const FIRST_MONTH = Object.keys(RENT_INDEX).sort()[0];
const LINK = { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 } as const;

/** Πόσα έτη φαίνονται πριν ανοίξει ο πίνακας. */
const YEARS_SHOWN = 5;

const amount = (s: string): number => Math.max(0, parseAmount(s) ?? 0);

type RaiseEn = NonNullable<ToolEn['raise']>['E'];

/** Οι μήνες του επιλογέα: από τον πρώτο δείκτη του πίνακα ως τον Δεκέμβριο του επόμενου έτους. */
function monthOptions(today: string, label: (ym: string) => string = indexMonthLabel): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  const last = `${Number(today.slice(0, 4)) + 1}-12`;
  let [y, m] = FIRST_MONTH.split('-').map(Number);
  for (;;) {
    const ym = `${y}-${String(m).padStart(2, '0')}`;
    if (ym > last) break;
    out.push({ value: ym, label: label(ym) });
    if (++m > 12) { m = 1; y++; }
  }
  return out;
}

/** Ομάδα πεδίων με τίτλο, όπως στους άλλους υπολογιστές. */
function Group({ title, children, first }: { title: string; children: ReactNode; first?: boolean }) {
  return (
    <fieldset className="po-tool-controls" style={{ border: 0, padding: 0, margin: first ? 0 : `${T.sp.xl}px 0 0`, minWidth: 0 }}>
      <legend style={{ padding: 0, margin: '0 0 12px', fontSize: 14, fontWeight: 600,
        color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>{title}</legend>
      {children}
    </fieldset>
  );
}

/** Η κάρτα του αποτελέσματος, ίδια γεωμετρία με τους άλλους υπολογιστές. */
function ResultCard({ children }: { children: ReactNode }) {
  return (
    <div className="po-tool-result" style={{
      marginTop: 20, padding: 'clamp(18px, 4vw, 26px)', borderRadius: T.radius.card,
      background: 'var(--surface-raised)', border: '1px solid var(--border-raised)',
      boxShadow: 'var(--well-inset)',
    }}>{children}</div>
  );
}

const NOTE = { margin: '12px 0 0', fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)', textWrap: 'pretty' } as const;

/** Η σημείωση κάτω από το ποσοστό μιας γραμμής του πίνακα. */
function rowFlag(r: AdjustRow, E?: RaiseEn): string | null {
  if (r.capped) return E ? E.flagCap(Number(r.ym.slice(0, 4))) : `όριο ${r.ym.slice(0, 4)}`;
  if (r.index && !r.index.official) return E ? E.flagAssumed : 'υπόθεση';
  if (r.index) return E ? E.flagElstat : 'ΕΛΣΤΑΤ';
  return null;
}

export function AdjustCalculator({ today, cta }: {
  today: string;
  /** Η πρόσκληση του τέλους, αποδομένη στη σελίδα (`ToolCta`). */
  cta: ReactNode;
}) {
  // Τα αγγλικά από τον πάροχο του /en (lib/i18n/toolEn.ts)· εδώ δεν εισάγεται
  // κανένα αγγλικό λεξικό, ώστε να μην κατεβαίνει στα ελληνικά.
  const { en: X, locale } = useToolDict('raise'), en = X !== undefined, E = (X?.E ?? NO_EN) as RaiseEn;
  const { fe, fn, fpRate, date: grDate } = fmtFor(locale);
  const monthLabel = en ? E.month : indexMonthLabel;
  const months = useMemo(() => monthOptions(today, monthLabel), [today, monthLabel]);
  const thisMonth = today.slice(0, 7);
  const [v, set] = useToolState(SPEC, localHref(locale, PATH), x => ({
    ...x,
    apo: months.some(o => o.value === x.apo) ? x.apo : (months.some(o => o.value === thisMonth) ? thisMonth : months[months.length - 1].value),
    dtk: x.dtk || fnEl(RENT_INDEX[RENT_INDEX_LATEST], 1),
  }));
  const ids = { enoikio: useId(), pososto: useId(), dtk: useId(), eti: useId() };
  const [allYears, setAllYears] = useState(false);

  // Η περίοδος του ορίου για τον μήνα της πρώτης αναπροσαρμογής: με αυτήν
  // μιλούν η ερώτηση της υπογραφής, η σημείωση και οι πηγές της (2026 ή 2027).
  const CAP = commercialRentCapNear(`${v.apo || thisMonth}-01`);
  const CAP_YEAR = Number(CAP.from.slice(0, 4));
  const commercial = v.misthosi === 'epaggelmatiki';
  const cpi = v.vasi === 'dtk';
  const share75 = v.meros === '75';
  const rent = amount(v.enoikio);
  const yearsTyped = amount(v.eti);
  const years = clampYears(yearsTyped);
  const typedPct = parseRate(cpi ? v.dtk : v.pososto);
  const startIndex = officialIndex(v.apo);

  const plan = useMemo(() => adjustPlan({
    rent, lease: commercial ? 'commercial' : 'residential', basis: cpi ? 'cpi' : 'percent',
    pct: typedPct ?? 0, share75, startYm: v.apo, years, existingLease: v.yfistameni !== 'oxi',
  }), [rent, commercial, cpi, typedPct, share75, v.apo, years, v.yfistameni]);

  const first = plan.rows[0];
  const ready = rent > 0 && !!first && (typedPct !== null || (cpi && plan.rows.every(r => r.index?.official)));
  const startLabel = monthLabel(v.apo);

  // ΤΟ ΝΕΟ ΜΙΣΘΩΜΑ ΣΤΟΝ ΥΠΟΛΟΓΙΣΤΗ ΦΟΡΟΥ. Δώδεκα μήνες με το νέο ποσό· η χρονιά
  // μπαίνει μόνο αν είναι μία από όσες προσφέρει εκείνος σήμερα, αλλιώς
  // ανοίγει στη δική του.
  const taxYear = Number(v.apo.slice(0, 4));
  const taxHref = first ? localHref(locale, RENT_TAX) + toolQuery(RENT_SPEC, {
    ...RENT_SPEC, enoikio: fnEl(first.to, 2), mines: '12',
    etos: offeredIncomeYears(today, FIRST_YEAR_NEW_BRACKETS - 1).includes(taxYear) ? String(taxYear) : '',
  }) : localHref(locale, RENT_TAX);

  const clauseRows = (r: AdjustRow) => [
    { k: en ? E.rowCurrent : 'Τρέχον μίσθωμα', v: fe(r.from) },
    r.index && { k: r.index.official
        ? (en ? E.rowCpi(monthLabel(r.ym)) : `ΔΤΚ ${indexMonthLabel(r.ym)} (ΕΛΣΤΑΤ)`)
        : (en ? E.rowCpiAssumed : 'ΔΤΚ (υπόθεση, χωρίς ανακοίνωση ακόμη)'), v: fpRate(r.index.pct), kind: 'param' as const },
    r.index && share75 && { k: en ? E.row75 : '75% της μεταβολής, στο δέκατο', v: fpRate(r.clausePct), kind: 'param' as const },
    !r.index && { k: en ? E.rowClause : 'Όρος της σύμβασης', v: fpRate(r.clausePct), kind: 'param' as const },
    r.capped && r.capPct !== null && { k: en ? E.rowCap(Number(r.ym.slice(0, 4))) : `Όριο ${r.ym.slice(0, 4)}, επαγγελματική μίσθωση`, v: fpRate(r.capPct), kind: 'param' as const },
    { k: en ? E.rowIncrease : 'Αύξηση τον μήνα', v: fe(r.increase) },
    { k: en ? E.rowNew(grDate(`${r.ym}-01`)) : `Νέο μίσθωμα από ${grDate(`${r.ym}-01`)}`, v: fe(r.to), kind: 'total' as const },
  ];

  return (
    <div style={{ fontFamily: T.font.sans }}>
      {/* ── Η ΜΙΣΘΩΣΗ ───────────────────────────────────────────────────── */}
      <Group title={en ? E.lease : 'Η μίσθωση'} first>
        <ToolFields>
          <ToolNumField id={ids.enoikio} label={en ? E.rent : 'Τρέχον μίσθωμα'} value={v.enoikio}
            onChange={x => set('enoikio', x)} unit="€"
            hint={en ? E.rentHint : 'Το σημερινό μηνιαίο μίσθωμα.'}/>
          <ToolSeg label={en ? E.type : 'Τύπος μίσθωσης'} value={v.misthosi} onChange={x => set('misthosi', x)}
            options={[{ value: 'katoikia', label: en ? E.residential : 'Κατοικία' }, { value: 'epaggelmatiki', label: en ? E.commercial : 'Επαγγελματική' }]}
            hint={commercial
              ? (en ? E.typeHintCommercial(fpRate(CAP.pct), CAP_YEAR) : `Το όριο ${fpRate(CAP.pct)} του ${CAP_YEAR} ισχύει μόνο σε υφιστάμενες επαγγελματικές μισθώσεις.`)
              : (en ? E.typeHintResidential : 'Η κατοικία δεν έχει κρατικό όριο αναπροσαρμογής: εφαρμόζεται ο όρος της σύμβασης.')}/>
          {commercial && (
            <ToolSeg label={en ? E.signedBefore(grDate(CAP.from)) : `Υπογράφηκε πριν από ${grDate(CAP.from)};`} value={v.yfistameni} onChange={x => set('yfistameni', x)}
              options={[{ value: 'nai', label: en ? E.yes : 'Ναι' }, { value: 'oxi', label: en ? E.no : 'Όχι' }]}
              hint={en ? E.signedHint(CAP_YEAR) : `Σε μίσθωση που υπογράφηκε μέσα στο ${CAP_YEAR} το μίσθωμα διαμορφώνεται ελεύθερα.`}/>
          )}
        </ToolFields>
      </Group>

      {/* ── Ο ΟΡΟΣ ΑΝΑΠΡΟΣΑΡΜΟΓΗΣ ───────────────────────────────────────── */}
      <Group title={en ? E.clause : 'Ο όρος αναπροσαρμογής'}>
        <ToolFields>
          <ToolSeg label={en ? E.basis : 'Τι ορίζει η σύμβαση'} value={v.vasi} onChange={x => set('vasi', x)}
            options={[{ value: 'pososto', label: en ? E.fixed : 'Σταθερό ποσοστό' }, { value: 'dtk', label: en ? E.cpi : 'ΔΤΚ ΕΛΣΤΑΤ' }]}/>
          {cpi ? (
            <ToolSeg label={en ? E.share : 'Ποιο μέρος της μεταβολής'} value={v.meros} onChange={x => set('meros', x)}
              options={[{ value: 'olo', label: en ? E.whole : 'Ολόκληρη η μεταβολή' }, { value: '75', label: en ? E.share75 : '75% της μεταβολής' }]}
              hint={en ? E.shareHint : 'Η ΕΛΣΤΑΤ δημοσιεύει και τα δύο κάθε μήνα. Ισχύει ό,τι γράφει η σύμβαση.'}/>
          ) : (
            <ToolNumField id={ids.pososto} label={en ? E.rate : 'Ποσοστό ανά έτος'} value={v.pososto}
              onChange={x => set('pososto', x)} unit="%" span={2}
              hint={en ? E.rateHint : 'Όπως το γράφει ο όρος της σύμβασης.'}/>
          )}
        </ToolFields>
        <div style={{ marginTop: T.sp.lg }}>
          <ToolFields>
            <ToolSelect label={en ? E.monthField : 'Μήνας αναπροσαρμογής'} value={v.apo} onChange={x => set('apo', x)} options={months}
              hint={en ? E.monthHint : 'Ο μήνας από τον οποίο ισχύει το νέο μίσθωμα. Τα επόμενα έτη, τον ίδιο μήνα.'}/>
            <ToolNumField id={ids.eti} label={en ? E.years : 'Έτη'} value={v.eti} onChange={x => set('eti', x)}
              mode="numeric" unit={en ? E.yearsUnit : (yearsTyped === 1 ? 'έτος' : 'έτη')} unitPad={48}/>
            {cpi && (
              <ToolNumField id={ids.dtk} label={en ? E.cpiAssumed : 'Υπόθεση ΔΤΚ, όπου λείπει δείκτης'} value={v.dtk}
                onChange={x => set('dtk', x)} unit="%" span={2}
                hint={en ? <>
                  {startIndex !== null ? E.cpiHintKnown(startLabel, fpRate(startIndex)) : E.cpiHintUnknown(startLabel)}
                  {E.cpiHintRest(monthLabel(RENT_INDEX_LATEST), fpRate(RENT_INDEX[RENT_INDEX_LATEST]))}
                </> : <>
                  {startIndex !== null
                    ? `Για τον ${indexMonthAcc(v.apo)} η ΕΛΣΤΑΤ ανακοίνωσε ${fpRate(startIndex)} και εφαρμόζεται αυτό. `
                    : `Για τον ${indexMonthAcc(v.apo)} η ΕΛΣΤΑΤ δεν έχει ανακοινώσει ακόμη δείκτη. `}
                  {`Για όποιο έτος δεν έχει ανακοινωθεί, ο υπολογισμός παίρνει αυτό το ποσοστό ως υπόθεση. Τελευταίος δημοσιευμένος: ${indexMonthLabel(RENT_INDEX_LATEST)}, ${fpRate(RENT_INDEX[RENT_INDEX_LATEST])}.`}
                </>}/>
            )}
          </ToolFields>
        </div>
        <ToolClampNote notes={[
          yearsTyped > YEARS_MAX && (en ? E.clampYears(YEARS_MAX) : `Μέχρι ${YEARS_MAX} έτη· υπολογίστηκε με ${YEARS_MAX}.`),
        ]}/>
      </Group>

      <ToolPaper title={en ? E.paper : 'Αναπροσαρμογή ενοικίου'} on={today} inputs={en ? [
        { k: E.rent, v: fe(rent) },
        { k: E.paperLease, v: commercial ? (v.yfistameni === 'oxi' ? E.paperCommercialNew(CAP_YEAR) : E.commercial) : E.residential },
        { k: E.paperClause, v: cpi ? `${E.cpi}${share75 ? E.paperShare75 : ''}` : (typedPct === null ? E.paperNoRate : E.paperPerYear(fpRate(typedPct))) },
        { k: E.paperFrom, v: startLabel },
        { k: E.years, v: fn(years) },
      ] : [
        { k: 'Τρέχον μίσθωμα', v: fe(rent) },
        { k: 'Μίσθωση', v: commercial ? `Επαγγελματική${v.yfistameni === 'oxi' ? `, νέα του ${CAP_YEAR}` : ''}` : 'Κατοικία' },
        { k: 'Όρος', v: cpi ? `ΔΤΚ ΕΛΣΤΑΤ${share75 ? ', 75%' : ''}` : (typedPct === null ? 'δεν δόθηκε' : `${fpRate(typedPct)} τον χρόνο`) },
        { k: 'Από', v: startLabel },
        { k: 'Έτη', v: fn(years) },
      ]}/>

      {/* ── ΤΟ ΝΕΟ ΜΙΣΘΩΜΑ ───────────────────────────────────────────────── */}
      <ResultCard>
        {!ready || !first ? (
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
            {rent <= 0 ? (en ? E.emptyRent : 'Το νέο μίσθωμα υπολογίζεται από το τρέχον μηνιαίο.')
              : (en ? E.emptyRate : 'Το νέο μίσθωμα υπολογίζεται με το ποσοστό της αναπροσαρμογής.')}
          </p>
        ) : (
          <>
            <ToolHero primary={{ label: en ? E.newRent : 'Νέο μίσθωμα', value: fe(first.to) }}
              secondary={[
                { label: en ? E.increase : 'Αύξηση τον μήνα', value: fe(first.increase) },
                // Το plan.final είναι το ΜΗΝΙΑΙΟ μίσθωμα του τελευταίου έτους, όχι
                // σύνολο: το «Σε 3 έτη» διαβαζόταν και ως άθροισμα (04/11/2026).
                plan.rows.length > 1
                  ? { label: en ? E.inYears(fn(plan.rows.length)) : `Μίσθωμα ${fn(plan.rows.length)}ου έτους`, value: fe(plan.final) }
                  : { label: en ? E.pct : 'Ποσοστό', value: fpRate(first.appliedPct) },
              ]}/>
            <LiveResult say={en ? E.say(fe(first.to), fe(first.increase)) : `Νέο μίσθωμα ${fe(first.to)}, αύξηση ${fe(first.increase)} τον μήνα.`}/>

            {first.capped && (
              <p style={NOTE}>
                {en ? E.capped(fe(first.uncapped), grDate(CAP.from), grDate(CAP.to), fpRate(CAP.pct), fe(first.to), CAP.law) : `Ο όρος δίνει ${fe(first.uncapped)}. Από ${grDate(CAP.from)} έως ${grDate(CAP.to)} η αναπροσαρμογή υφιστάμενης επαγγελματικής μίσθωσης δεν ξεπερνά το ${fpRate(CAP.pct)} (${rentCapLawNom(CAP)}), οπότε το μίσθωμα περιορίζεται στα ${fe(first.to)}. `}
                {!en && <Link href={PLAFON_GUIDE} className="lp-link" style={LINK}>Ποιους αφορά το όριο</Link>}
              </p>
            )}

            <div style={{ height: 1, background: 'var(--border-subtle)', margin: '20px 0 16px' }}/>

            <ToolLedger rows={clauseRows(first)}/>
            <ToolStats items={[
              { k: en ? E.annual : 'Ετήσιο μίσθωμα', v: fe(first.to * 12) },
              { k: en ? E.extra : 'Επιπλέον τον χρόνο', v: fe(first.increase * 12) },
              ...(commercial
                ? [{ k: en ? E.duty(fpRate(COMMERCIAL_STAMP_DUTY * 100)) : `Ψηφιακό τέλος ${fpRate(COMMERCIAL_STAMP_DUTY * 100)} τον μήνα`, v: fe(first.to * COMMERCIAL_STAMP_DUTY) }]
                : []),
            ]}/>
          </>
        )}
      </ResultCard>

      <ToolActions path={localHref(locale, PATH)} spec={SPEC} values={v}/>

      {/* ΤΟ «ΞΕΚΙΝΑ» ΚΟΥΒΑΛΑ ΤΟ ΕΝΟΙΚΙΟ ΚΑΙ ΤΗΝ ΠΗΓΗ (lib/tools/toolCarry.ts): το πρώτο
          ακίνητο ανοίγει με το μίσθωμα γραμμένο. Με το παράδειγμα της σελίδας, μόνο η πηγή. */}
      <ToolCtaHref.Provider value={localHref(locale, toolRentHref(PATH, v.enoikio, SPEC.enoikio))}>{cta}</ToolCtaHref.Provider>

      {/* ── Ο ΦΟΡΟΣ ΜΕ ΤΟ ΝΕΟ ΜΙΣΘΩΜΑ ───────────────────────────────────── */}
      {ready && first && (
        <p className="po-noprint" style={{ ...NOTE, marginTop: T.sp.lg }}>
          {en ? E.taxLead(fe(first.to), fe(first.to * 12)) : `Με ${fe(first.to)} τον μήνα το ενοίκιο φτάνει τα ${fe(first.to * 12)} τον χρόνο. `}
          <Link href={taxHref} className="lp-link po-tap" style={LINK}>{en ? E.taxLink : 'Ο φόρος με το νέο μίσθωμα'}</Link>
        </p>
      )}

      {/* ── Ο ΠΙΝΑΚΑΣ ΑΝΑ ΕΤΟΣ ──────────────────────────────────────────────
          Κάθε γραμμή ξεκινά από το μίσθωμα της προηγούμενης. Η σημείωση κάτω
          από το ποσοστό λέει από πού ήρθε: ΕΛΣΤΑΤ, υπόθεση ή όριο. */}
      {ready && plan.rows.length > 0 && (
        <div style={{ marginTop: T.sp.xxl }}>
          <div className="po-table-box">
           <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
            {/* Η ΗΜΕΡΟΜΗΝΙΑ ΣΕ ΜΙΑ ΓΡΑΜΜΗ (28/10/2026). Με ελάχιστο πλάτος 300 η
                στήλη «Από» έδινε 68 εικονοστοιχεία και το «01/10/2026» έσπαγε
                στη μέση. Με 340 χωρά, χωρίς να στενέψει το «Ποσοστό». Από τις
                23/12/2026 ο πίνακας γεμίζει τη στήλη ως τα 290 (app/globals.css,
                «ΠΟΙΟΤΗΤΑ ΟΔΗΓΩΝ», 2) χωρίς κύλιση: η ημέρα είναι πάντα η 1η, άρα
                «12/2026» (`monthYearNum`) αντί για «01/12/2026»· το ετήσιο παίρνει
                29% για τα «10.184,64€» και η κεφαλίδα «Πο­σο­στό» σπάει με μαλακά
                ενωτικά. Κανένα ποσό δεν σπάει. */}
            <table className="po-table po-tool-table tbl-fixed" style={{ '--tbl-min': '340px' }}>
              <caption>{en ? E.table : 'Το μίσθωμα ανά έτος'}</caption>
              <colgroup>
                <col style={{ width: '24%' }} />
                <col style={{ width: '21%' }} />
                <col style={{ width: '26%' }} />
                <col style={{ width: '29%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">{en ? E.from : 'Από'}</th>
                  <th scope="col" className="num">{en ? E.rateCol : 'Πο\u00adσο\u00adστό'}</th>
                  <th scope="col" className="num">{en ? E.monthly : 'Μηνιαίο'}</th>
                  <th scope="col" className="num">{en ? E.yearly : 'Ετήσιο'}</th>
                </tr>
              </thead>
              <tbody>
                {plan.rows.map((r, i) => {
                  const flag = rowFlag(r, en ? E : undefined);
                  return (
                    <tr key={r.ym} className={allYears || i < YEARS_SHOWN ? undefined : 'po-row-more'}>
                      <th scope="row" style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 400, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{monthYearNum(r.ym)}</th>
                      <td className="num">
                        {fpRate(r.appliedPct)}
                        {flag && <span style={{ display: 'block', fontSize: 12, color: 'var(--text-tertiary)' }}>{flag}</span>}
                      </td>
                      <td className="num">{fe(r.to)}</td>
                      <td className="num">{fe(r.to * 12)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
           </div>
          </div>
          {plan.rows.length > YEARS_SHOWN && (
            <div className="po-noprint" style={{ marginTop: 10 }}>
              <Btn onClick={() => setAllYears(a => !a)} expanded={allYears}>
                {en ? (allYears ? E.firstYears(YEARS_SHOWN) : E.allYears(plan.rows.length))
                  : (allYears ? `Μόνο τα πρώτα ${YEARS_SHOWN} έτη` : `Όλα τα ${plan.rows.length} έτη`)}
              </Btn>
            </div>
          )}
          {plan.assumed && (
            <p style={{ ...NOTE, fontSize: 13, color: 'var(--text-tertiary)' }}>
              {en ? E.assumedNote(fpRate(typedPct ?? 0), share75) : `«Υπόθεση»: η ΕΛΣΤΑΤ δεν έχει ανακοινώσει ακόμη τον δείκτη αυτού του μήνα. Η γραμμή υπολογίστηκε με ${fpRate(typedPct ?? 0)}${share75 ? ', στο 75%' : ''}. Το πραγματικό ποσό θα βγει με τον δείκτη που θα ανακοινωθεί.`}
            </p>
          )}
        </div>
      )}

      {/* ── Τι ΔΕΝ περιλαμβάνει ───────────────────────────────────────── */}
      <div className="po-tool-note" style={{
        marginTop: T.sp.xl, padding: 'clamp(14px,2.6vw,18px)', borderRadius: T.radius.inner,
        background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
      }}>
        {en ? (
          <p style={{ margin: 0, fontSize: 'var(--fs-base)', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>{E.scopeLead}</strong>{' '}
            {E.scope(CAP_YEAR)}<strong>{E.scopeStrong}</strong>{E.scopeEnd}
          </p>
        ) : (
        <p style={{ margin: 0, fontSize: 'var(--fs-base)', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>Τι περιλαμβάνει και τι όχι.</strong>{' '}
          Μία αναπροσαρμογή τον χρόνο, τον ίδιο μήνα, πάνω στο μίσθωμα που άφησε η προηγούμενη και
          στρογγυλή στο λεπτό. Δεν ξέρει αν ο εκμισθωτής ανήκει σε όσους εξαιρούνται από το όριο του{' '}
          {CAP_YEAR} ούτε ελέγχει τη διατύπωση του όρου. Είναι <strong>ενημερωτικό</strong>, όχι νομική συμβουλή.
        </p>
        )}
      </div>

      <ToolPaperFoot path={localHref(locale, PATH)} spec={SPEC} values={v}/>

    </div>
  );
}
