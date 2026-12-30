'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΣΥΓΚΡΙΣΗ ΤΙΜΟΛΟΓΙΩΝ ΡΕΥΜΑΤΟΣ: ο διαδραστικός πυρήνας
// ─────────────────────────────────────────────────────────────────────────
// Η ΟΘΟΝΗ ΔΕΝ ΚΑΝΕΙ ΑΡΙΘΜΗΤΙΚΗ. Το κόστος, η σειρά και η πύλη παλαιότητας
// βγαίνουν από το lib/tools/revma.ts, που καλεί τον ίδιο κατάλογο και τον ίδιο
// τύπο με την καρτέλα «Ρεύμα» του πίνακα ελέγχου. Εδώ μόνο λέγονται.
//
// Η ΗΜΕΡΑ ΚΡΙΝΕΤΑΙ ΚΑΙ ΣΤΗ ΣΥΣΚΕΥΗ. Ο διακομιστής δίνει τη δική του μέρα για
// την πρώτη απόδοση (`serverToday`). Μια απόδοση που κρατήθηκε σε μνήμη
// (στατική σελίδα, CDN, παλιά καρτέλα) κουβαλά όμως τη μέρα που φτιάχτηκε και θα
// πάγωνε μαζί της την απόφαση «κατατάσσω ή όχι». Ο περιηγητής την ξανακρίνει
// με τη σημερινή, χωρίς σφάλμα ενυδάτωσης (`useSyncExternalStore`): αν ο
// κατάλογος έχει παλιώσει στο μεταξύ, η σειρά και το «φθηνότερο» φεύγουν μόλις
// φορτώσει η σελίδα.
// ═══════════════════════════════════════════════════════════════════════════
import { bindRefs } from '@/lib/core/hyphenate';
import { Fragment, useId, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { T, fdLong } from '@/components/tokens';
import { Btn } from '@/components/Theme';
import { feRate as feRateEl, fn as fnEl, fmtFor } from '@/lib/core/format';
import { parseAmount } from '@/lib/core/greek';
import { amountNote, percentNote } from '@/lib/tools/inputCheck';
import { ToolClampNote } from '@/app/ToolNotes';
import { athensToday } from '@/lib/core/time';
import { comparePower, powerInput, staleCatalogueNote, POWER_COLOURS, UNRANKED_WHY, type PowerRow } from '@/lib/tools/revma';
import { PROVIDERS, TARIFFS_VERIFIED, CATALOGUE_MONTH_GEN, BADGE_MEANING, PRICES_SOURCE, PRICES_UPDATED_LINE, priceMonthNote, conditionNote } from '@/lib/energy/catalogue';
import { ETMEAR, ELECTRICITY_VAT_PCT } from '@/lib/energy/tariff';
import { fixedChargeText } from '@/lib/energy/fixedCharge';
import { RAAEY_COMPARE, RAAEY_NAME } from '@/lib/energy/freshness';
import { useToolState, ToolActions, ToolPaper, ToolPaperFoot } from '@/app/ToolShare';
import { ToolNumField, ToolFields, ToolHero, ToolSeg } from '@/app/ToolParts';
import { ToolSelect } from '@/app/ToolSelect';
import LiveResult from '@/components/LiveResult';
import { useToolDict, type ToolEn, NO_EN } from '@/lib/i18n/toolEn';
import { localHref } from '@/lib/i18n/paths';
import { SPEC } from './spec';

type PowerEn = NonNullable<ToolEn['power']>['E'];


const PATH = '/sygkrisi-timologion-revmatos';

/** Πόσα τιμολόγια φαίνονται πριν ζητηθούν τα υπόλοιπα, όπως στον πίνακα ελέγχου. */
const VISIBLE = 12;

const amount = (s: string): number => Math.max(0, parseAmount(s) ?? 0);
const noSubscribe = () => () => {};

/** Τα μικρά γεγονότα κάτω από το όνομα: τιμή, μήνας της τιμής, πάγιο, δέσμευση. */
export function facts(t: PowerRow['t'], ebill: boolean): string[] {
  const out: string[] = [];
  if (t.type === 'fixed_monthly') {
    out.push(t.flat_annual_kwh ? `Πακέτο ${fnEl(t.flat_annual_kwh)} κιλοβατώρες τον χρόνο` : 'Χωρίς δημοσιευμένο όριο κιλοβατωρών');
  } else {
    // Στα αναδρομικά ο αριθμός του καταλόγου είναι η ΒΑΣΙΚΗ τιμή, όχι η τελική.
    out.push(t.kwh_day == null ? (t.priceUnsupported ? 'Κλιμακωτό σε περισσότερες από δύο κλίμακες' : 'Χωρίς γνωστή τιμή')
      : t.priceStatus !== 'retro' ? `${feRateEl(t.kwh_day)} ανά κιλοβατώρα${t.kwh_tier2 != null && t.tier2_threshold != null ? (t.tier2_scope === 'all' ? `, ${feRateEl(t.kwh_tier2)} για όλες πάνω από ${fnEl(t.tier2_threshold)} kWh` : `, ${feRateEl(t.kwh_tier2)} από την ${fnEl(t.tier2_threshold + 1)}η`) : ''}`
      : t.kwh_day > 0 ? `${feRateEl(t.kwh_day)} βασική τιμή, κλείνει αναδρομικά`
      : 'Η τιμή του μήνα ανακοινώνεται τον επόμενο');
    if (t.kwh_night) out.push(`Νυχτερινή ${feRateEl(t.kwh_night)}`);
    // ΤΟ ΠΑΓΙΟ ΓΡΑΦΟΤΑΝ ΜΟΝΟ ΜΕ ΤΗΝ ΚΑΤΩ ΚΛΙΜΑΚΑ (12/10/2026). Όπου το πάγιο
    // ανεβαίνει πάνω από ένα όριο κιλοβατωρών, το ποσό του μήνα (`monthlyCost`)
    // το χρεώνει· η σελίδα έγραφε μόνο το κάτω. Η πρόταση βγαίνει από το
    // lib/energy/fixedCharge.ts, που λέει και ποια τιμολόγια είναι, την ίδια με
    // της καρτέλας «Ρεύμα».
    out.push(t.no_fixed ? 'Χωρίς πάγιο' : `Πάγιο ${fixedChargeText(t, ebill)}`);
  }
  // Κάθε τιμή λέει τον μήνα της: τα «πράσινα» αλλάζουν την πρώτη κάθε μήνα.
  out.push(priceMonthNote(t));
  const cond = conditionNote(t);
  if (cond) out.push(cond);
  out.push(t.contract_months ? `Δέσμευση ${t.contract_months} μήνες` : 'Χωρίς δέσμευση');
  return out;
}

export function PowerCompare({ serverToday, cta }: {
  serverToday: string;
  /** Η πρόσκληση του τέλους, αποδομένη στη σελίδα: βλ. `ToolCta` στο app/PublicChrome.tsx. */
  cta: ReactNode;
}) {
  // Τα αγγλικά από τον πάροχο του /en (lib/i18n/toolEn.ts)· εδώ δεν εισάγεται
  // κανένα αγγλικό λεξικό, ώστε να μην κατεβαίνει στα ελληνικά.
  const { en: X, locale } = useToolDict('power'), en = X !== undefined, E = (X?.E ?? NO_EN) as PowerEn, path = localHref(locale, PATH);
  const { fe, feRate, fn, fpRate, date } = fmtFor(locale);
  const [v, set] = useToolState(SPEC, path);
  const ids = { kwh: useId(), night: useId() };
  const [all, setAll] = useState(false);

  // Η μέρα του διακομιστή στην πρώτη απόδοση, η σημερινή μόλις φορτώσει η σελίδα.
  const today = useSyncExternalStore(noSubscribe, athensToday, () => serverToday);

  // Η ανάγνωση των πεδίων ζει στο lib/tools/revma.ts, κοινή με τον διακομιστή MCP.
  const input = useMemo(() => powerInput(v), [v]);
  const { period, colour, ebill, nightPct: nightIn } = input;
  /** Οι τιμές είναι προηγούμενου μήνα: το λέει η γραμμή πάνω από τη σειρά (27/12/2026). */
  const oldMonth = today.slice(0, 7) > TARIFFS_VERIFIED.slice(0, 7);
  const r = useMemo(() => comparePower(input, new Date(`${today}T12:00:00`)), [input, today]);

  const hasUsage = r.kwhMonthly > 0;
  const kwhLine = en ? E.kwhLine(fn(r.kwhMonthly), period === 'year' ? fn(amount(v.kwh)) : undefined) : period === 'year'
    ? `${fn(r.kwhMonthly)} κιλοβατώρες τον μήνα (${fn(amount(v.kwh))} τον χρόνο)`
    : `${fn(r.kwhMonthly)} κιλοβατώρες τον μήνα`;
  const priced = r.rows.filter(x => x.monthly !== null).map(x => x.monthly as number);
  const low = priced.length ? Math.min(...priced) : 0;
  const high = priced.length ? Math.max(...priced) : 0;
  const shown = all ? r.rows : r.rows.slice(0, VISIBLE);
  const best = r.cheapest;
  const colourLabel = en ? E.colour(colour) : POWER_COLOURS.find(c => c.value === colour)?.label ?? '';
  // Η πρόταση του ληγμένου καταλόγου, με τις ημερομηνίες του (lib/tools/revma.ts).
  const stale = en ? E.stale(r.rankUntil) : staleCatalogueNote();
  const providerName = (x: PowerRow) => (en ? E.provider(PROVIDERS.find(p => p.label === x.t.providerLabel)?.value ?? '', x.t.providerLabel) : x.t.providerLabel);

  return (
    <div style={{ fontFamily: T.font.sans }}>
      {/* ── ΤΑ ΠΕΝΤΕ ΠΟΥ ΧΡΕΙΑΖΕΤΑΙ Η ΣΥΓΚΡΙΣΗ ──────────────────────────────
          Κατανάλωση, περίοδος, νυχτερινή, ηλεκτρονικός λογαριασμός, χρώμα.
          Πρώτη σειρά η κατανάλωση, που αλλάζει το αποτέλεσμα· δεύτερη οι
          επιλογές, που το περιορίζουν. */}
      <ToolFields>
        <ToolNumField id={ids.kwh} label={en ? (period === 'year' ? E.usageYear : E.usageMonth) : period === 'year' ? 'Κατανάλωση τον χρόνο' : 'Κατανάλωση τον μήνα'}
          value={v.kwh} onChange={x => set('kwh', x)} unit="kWh" unitPad={52}
          hint={en ? E.usageHint : 'Από τον λογαριασμό ρεύματος, στις κιλοβατώρες της περιόδου.'}/>
        <ToolSeg label={en ? E.per : 'Ο αριθμός αφορά'} value={period === 'year' ? 'xronos' : 'mina'}
          onChange={x => set('periodos', x)}
          options={[{ value: 'mina', label: en ? E.perMonth : 'Τον μήνα' }, { value: 'xronos', label: en ? E.perYear : 'Τον χρόνο' }]}
          hint={period === 'year' ? (en ? E.perYearHint : 'Μοιράζεται ισόποσα στους δώδεκα μήνες.') : undefined}/>
        <ToolNumField id={ids.night} label={en ? E.night : 'Νυχτερινή κατανάλωση'} value={v.nychta}
          onChange={x => set('nychta', x)} unit="%" hint={en ? E.nightHint : 'Μόνο με νυχτερινό μετρητή. Αλλιώς 0.'}/>
        <ToolSeg label={en ? E.ebill : 'Ηλεκτρονικός λογαριασμός'} value={ebill ? 'nai' : 'oxi'}
          onChange={x => set('ebill', x)}
          options={[{ value: 'nai', label: en ? E.yes : 'Ναι' }, { value: 'oxi', label: en ? E.no : 'Όχι' }]}
          hint={en ? E.ebillHint : 'Σε κάποια τιμολόγια, μαζί με πάγια εντολή, το πάγιο μειώνεται.'}/>
        <ToolSelect label={en ? E.kind : 'Είδος τιμολογίου'} value={colour} onChange={x => set('xroma', x)}
          options={en ? E.colours : POWER_COLOURS} span={2}/>
      </ToolFields>
      {/* Κατανάλωση που δεν διαβάζεται ή νυχτερινή πάνω από 100%: λέγεται (10/12/2026). */}
      <ToolClampNote notes={[
        amountNote(en ? E.usageMonth : 'Κατανάλωση', v.kwh, en),
        percentNote(en ? E.night : 'Νυχτερινή κατανάλωση', v.nychta, 0, 100, en),
      ]}/>

      <ToolPaper title={en ? E.paper : 'Σύγκριση τιμολογίων ρεύματος'} on={today} inputs={en ? [
        { k: E.pUsage, v: kwhLine },
        { k: E.pNight, v: fpRate(Math.min(100, nightIn)) },
        { k: E.pEbill, v: ebill ? E.yes : E.no },
        { k: E.pKind, v: colourLabel },
        { k: E.pChecked, v: date(TARIFFS_VERIFIED) },
      ] : [
        { k: 'Κατανάλωση', v: kwhLine },
        { k: 'Νυχτερινή', v: fpRate(Math.min(100, nightIn)) },
        { k: 'Ηλεκτρονικός λογαριασμός', v: ebill ? 'Ναι' : 'Όχι' },
        { k: 'Είδος', v: colourLabel },
        { k: 'Έλεγχος τιμών', v: fdLong(TARIFFS_VERIFIED) },
      ]}/>

      <div className="po-tool-result" style={{
        marginTop: 20, padding: 'clamp(18px, 4vw, 26px)', borderRadius: T.radius.card,
        background: 'var(--surface-raised)', border: '1px solid var(--border-raised)',
        boxShadow: 'var(--well-inset)',
      }}>
        {/* ΜΙΑ ΗΜΕΡΟΜΗΝΙΑ ΠΑΝΩ ΑΠΟ ΚΑΘΕ ΑΡΙΘΜΟ. Χωρίς αυτήν, μια τιμή που ήταν
            σωστή τον Αύγουστο διαβάζεται ως σωστή και τον Δεκέμβριο. */}
        {en ? <p style={{ margin: '0 0 16px', fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
          <strong style={{ color: 'var(--text-primary)' }}>{E.updated}</strong>. {E.source}{E.catalogue(r.fresh.canRank)}
          {r.recommend && E.rankUntil(date(r.rankUntil))}{oldMonth && E.newMonth}
        </p> : <p style={{ margin: '0 0 16px', fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
          <strong style={{ color: 'var(--text-primary)' }}>{PRICES_UPDATED_LINE}</strong>. Πηγή: {PRICES_SOURCE}.
          Τιμές {CATALOGUE_MONTH_GEN}, εκτός όπου γράφεται άλλος μήνας{r.fresh.canRank ? '· μόνο αυτές μπαίνουν στη σειρά.' : '.'}
          {r.recommend && <> Η σειρά ισχύει έως τις {fdLong(r.rankUntil)}· μετά, αν δεν ενημερωθούν οι τιμές, ο πίνακας μένει ενδεικτικός.</>}
          {oldMonth && ' Τα πράσινα αλλάζουν κάθε 1η του μήνα: οι νέες τιμές μπαίνουν τις πρώτες ημέρες του.'}
        </p>}

        {!hasUsage ? (
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
            {en ? E.empty : 'Το κόστος κάθε τιμολογίου υπολογίζεται με την κατανάλωση.'}
          </p>
        ) : r.recommend && !(best && best.monthly !== null) ? (
          <>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              {en ? E.noneRanked(kwhLine) : <>Σε αυτό το είδος κανένα τιμολόγιο δεν μπαίνει σε σειρά για {kwhLine}. Ο λόγος
              γράφεται κάτω από το καθένα.</>}
            </p>
            <LiveResult say={en ? E.sayNone : 'Κανένα τιμολόγιο αυτού του είδους δεν μπαίνει σε σειρά.'}/>
          </>
        ) : best && best.monthly !== null ? (
          <>
            {/* ΤΟ «ΦΘΗΝΟΤΕΡΟ» ΛΕΕΙ ΜΟΝΟ ΟΣΑ ΔΕΙΧΝΟΥΝ ΤΑ ΝΟΥΜΕΡΑ: για αυτή την
                κατανάλωση, σε αυτό το είδος, με αυτές τις τιμές. Ούτε «καλύτερο»
                ούτε «προτείνουμε». */}
            <ToolHero primary={{ label: en ? E.cheapest : 'Φθηνότερο τον μήνα', value: fe(best.monthly) }}
              secondary={[{ label: en ? E.perYearShort : 'Τον χρόνο', value: fe(best.annual ?? 0) }]}/>
            <p style={{ margin: '12px 0 0', fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
              <strong style={{ color: 'var(--text-primary)' }}>{providerName(best)} {best.t.name}</strong>
              {en ? <>{E.forUsage(kwhLine)}{E.meaning(best.t.badge)}.</> : <>{' '}για {kwhLine}. {BADGE_MEANING[best.t.badge] ?? ''}.</>}
            </p>
            <LiveResult say={en ? E.sayBest(fe(best.monthly), `${providerName(best)} ${best.t.name}`, fe(best.annual ?? 0)) : `Φθηνότερο τον μήνα ${fe(best.monthly)}, με ${best.t.providerLabel} ${best.t.name}. Τον χρόνο ${fe(best.annual ?? 0)}.`}/>
          </>
        ) : (
          <>
            {/* ΠΑΛΙΟΣ ΚΑΤΑΛΟΓΟΣ: ΚΑΜΙΑ ΣΕΙΡΑ, ΚΑΝΕΝΑ ΟΝΟΜΑ. Το εύρος των ποσών μένει,
                γιατί λέει την τάξη μεγέθους χωρίς να διαλέγει τιμολόγιο. */}
            <div role="note" style={{
              padding: 'clamp(14px,2.6vw,18px)', borderRadius: T.radius.inner,
              background: 'color-mix(in srgb, var(--warning) 6%, transparent)',
              border: '1px solid color-mix(in srgb, var(--warning) 30%, transparent)',
            }}>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: 'var(--text-primary)', textWrap: 'pretty' }}>
                <strong>{stale.lead}</strong>{' '}
                {stale.body} {en ? E.staleLink[0] : <>Τις τρέχουσες τιμές τις δημοσιεύει η{' '}</>}
                <a href={RAAEY_COMPARE} target="_blank" rel="noopener noreferrer" title={en ? undefined : RAAEY_NAME}
                  className="lp-link" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>
                  {en ? E.staleLink[1] : 'ΡΑΑΕΥ στο επίσημο εργαλείο σύγκρισης'}
                </a>{en ? E.staleLink[2] : '.'}
              </p>
            </div>
            {priced.length > 0 && (
              <p style={{ margin: '14px 0 0', fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
                {en ? <>{E.range(fe(low), fe(high), kwhLine)[0]}<strong style={{ fontFamily: T.font.num, color: 'var(--text-primary)' }}>{fe(low)}</strong>{E.range(fe(low), fe(high), kwhLine)[2]}<strong style={{ fontFamily: T.font.num, color: 'var(--text-primary)' }}>{fe(high)}</strong>{E.range(fe(low), fe(high), kwhLine)[4]}</> : <>
                Ενδεικτικά, από <strong style={{ fontFamily: T.font.num, color: 'var(--text-primary)' }}>{fe(low)}</strong> έως{' '}
                <strong style={{ fontFamily: T.font.num, color: 'var(--text-primary)' }}>{fe(high)}</strong> τον μήνα για {kwhLine}.</>}
              </p>
            )}
            <LiveResult say={en ? E.sayRange(stale.lead, priced.length > 0 ? fe(low) : undefined, priced.length > 0 ? fe(high) : undefined) : priced.length > 0
              ? `${stale.lead} Ενδεικτικά, χωρίς κατάταξη: από ${fe(low)} έως ${fe(high)} τον μήνα.`
              : `${stale.lead} Ενδεικτικά, χωρίς κατάταξη.`}/>
          </>
        )}

        {hasUsage && (
          <>
            <div style={{ height: 1, background: 'var(--border-subtle)', margin: '20px 0 8px' }}/>
            <p style={{ margin: '0 0 4px', fontSize: 13, color: 'var(--text-tertiary)' }}>
              {en ? E.count(r.rows.length, kwhLine, r.recommend) : <>{r.rows.length} τιμολόγια για {kwhLine}
              {r.recommend ? ', με σειρά από το φθηνότερο.' : ', αλφαβητικά κατά πάροχο.'}</>}
            </p>
            {/* ΜΙΑ ΓΡΑΜΜΗ ΑΝΑ ΤΙΜΟΛΟΓΙΟ, ΤΟ ΠΟΣΟ ΔΕΞΙΑ. Ιδια διάταξη με την
                κατάταξη του πίνακα ελέγχου (`.tariff-row`): στο κινητό οι δύο
                στήλες στοιβάζονται και καμία πληροφορία δεν κρύβεται πίσω από
                οριζόντια κύλιση. */}
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {shown.map((x, i) => (
                <li key={x.t.id} className="tariff-row" style={{
                  borderTop: i === 0 ? 'none' : '1px solid var(--border-subtle)',
                  background: x.rank === 1 ? 'var(--bg-elevated)' : 'transparent',
                  borderRadius: x.rank === 1 ? T.radius.inner : 0,
                }}>
                  <span style={{ fontSize: 12, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums',
                    color: 'var(--text-tertiary)', minWidth: 18, textAlign: 'right' }}>
                    {x.rank ?? ''}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {providerName(x)}
                      <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>{' '}{x.t.name}</span>
                    </div>
                    {/* ΚΑΜΙΑ ΤΕΛΕΙΑ ΣΤΗΝ ΑΚΡΗ ΓΡΑΜΜΗΣ (16/12/2026, `.po-dots`): κάθε
                        στοιχείο ολόκληρο, η τελεία του στο κενό αριστερά του. Ηταν
                        ένα κείμενο με « · » και στα 320 έως 1024 η τελεία έπεφτε
                        στην αρχή ή στο τέλος της γραμμής. */}
                    <div className="po-dots" style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4, lineHeight: 1.5 }}>
                      <span>
                        <span title={en ? E.meaning(x.t.badge) : BADGE_MEANING[x.t.badge]} style={{ color: 'var(--text-secondary)', fontWeight: 700, letterSpacing: '0.05em' }}>{en ? E.badge(x.t.badge) : x.t.badge}</span>
                        {(en ? E.facts(x.t, ebill) : facts(x.t, ebill)).map(part => <span key={part}>{en ? part : bindRefs(part)}</span>)}
                      </span>
                    </div>
                    {x.unranked && (
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.5 }}>
                        {en ? E.unranked(x.unranked) : UNRANKED_WHY[x.unranked]}.
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 15, fontWeight: x.rank === 1 ? 700 : 600, fontFamily: T.font.num,
                      fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)', lineHeight: 1.2 }}>
                      {x.monthly !== null ? fe(x.monthly) : (en ? E.noAmount : 'Χωρίς ποσό')}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4, fontFamily: T.font.num,
                      fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {x.annual !== null ? (en ? E.perYearOf(fe(x.annual)) : `${fe(x.annual)} τον χρόνο`) : (en ? E.outOfRank : 'Εκτός σειράς')}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {/* ΟΙ ΣΕΛΙΔΕΣ ΤΩΝ ΠΑΡΟΧΩΝ ΣΕ ΜΙΑ ΠΡΟΤΑΣΗ, ΟΧΙ ΣΕ ΚΑΘΕ ΓΡΑΜΜΗ. Ενας
                σύνδεσμος ανά γραμμή ήταν στόχος αφής 20 εικονοστοιχείων μέσα σε
                πυκνή λίστα (scripts/e2e-mobile.mjs): το δάχτυλο έπεφτε στον
                γείτονα. Μέσα σε πρόταση ο σύνδεσμος είναι κείμενο που διαβάζεται
                και η οδηγία «επιβεβαίωσε στον πάροχο» έχει από πού.

                ΚΑΙ ΣΤΗΝ ΑΦΗ, 44 ΑΝΤΙ ΓΙΑ 16 (έλεγχος 27/10/2026). Μέσα στην πρόταση
                κάθε όνομα παρόχου ήταν στόχος 16 εικονοστοιχείων ύψος (ΔΕΗ 27×16)
                σε γραμμές των 22: έντεκα σύνδεσμοι στη σειρά. Με `po-tap` κάθε
                όνομα παίρνει τα 44 του δαπέδου αφής μόνο σε `pointer: coarse`
                (globals.css), όπως το `.po-secured`· η γραμμή ψηλώνει, οπότε οι
                στόχοι δεν επικαλύπτονται. Στο ποντίκι η πρόταση μένει ίδια. */}
            <p style={{ margin: '14px 0 0', fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
              {en ? E.confirm : <>Πριν από την υπογραφή, η τιμή επιβεβαιώνεται στη σελίδα του παρόχου:{' '}</>}
              {PROVIDERS.map((pr, i) => (
                <Fragment key={pr.value}>
                  {i > 0 && ', '}
                  <a href={pr.url} target="_blank" rel="noopener noreferrer" className="lp-link po-tap"
                    title={en ? E.providerTitle(E.provider(pr.value, pr.label)) : `Οι τιμές του παρόχου ${pr.label}, στη σελίδα του`}
                    style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>{en ? E.provider(pr.value, pr.label) : pr.label}</a>
                </Fragment>
              ))}.
            </p>
            {r.rows.length > VISIBLE && (
              <div className="po-noprint" style={{ marginTop: 12 }}>
                <Btn field onClick={() => setAll(s => !s)} expanded={all}>
                  {en ? (all ? E.showFirst(VISIBLE) : E.showRest(r.rows.length - VISIBLE))
                    : (all ? `Δείξε μόνο τα πρώτα ${VISIBLE}` : `Δείξε και τα υπόλοιπα ${r.rows.length - VISIBLE} τιμολόγια`)}
                </Btn>
              </div>
            )}
          </>
        )}
      </div>

      <ToolActions path={path} spec={SPEC} values={v}/>

      {/* ── ΤΙ ΜΕΤΡΑΕΙ ΤΟ ΠΟΣΟ ΚΑΙ ΤΙ ΟΧΙ ─────────────────────────────────────
          Γράφει ΑΚΡΙΒΩΣ ό,τι κάνει ο τύπος του lib/energy/tariff.ts: προμήθεια,
          ΕΤΜΕΑΡ, ΦΠΑ 6%. Οτιδήποτε άλλο θα ήταν υπόσχεση που ο υπολογισμός δεν
          τηρεί. */}
      <div className="po-tool-note" style={{
        marginTop: T.sp.xl, padding: 'clamp(14px,2.6vw,18px)', borderRadius: T.radius.inner,
        background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
      }}>
        {en ? <p style={{ margin: 0, fontSize: 'var(--fs-base)', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>{E.scopeLead}</strong>{' '}
          {E.scope(feRate(ETMEAR), fpRate(ELECTRICITY_VAT_PCT))}<strong>{E.scopeStrong}</strong>{E.scopeEnd}
        </p> : <p style={{ margin: 0, fontSize: 'var(--fs-base)', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>Τι περιλαμβάνει και τι όχι.</strong>{' '}
          Το ποσό είναι η χρέωση του προμηθευτή (πάγιο και ενέργεια) μαζί με το ΕΤΜΕΑΡ
          ({feRate(ETMEAR)} ανά κιλοβατώρα), με ΦΠΑ {fpRate(ELECTRICITY_VAT_PCT)} και στα δύο. Στα πακέτα σταθερού ποσού
          μετρά το ποσό του πακέτου με ΦΠΑ {fpRate(ELECTRICITY_VAT_PCT)} και η χρέωση υπέρβασης όπου είναι καταγεγραμμένη.
          Δεν περιλαμβάνει χρεώσεις δικτύου (ΔΕΔΔΗΕ, ΑΔΜΗΕ), ΥΚΩ, ΕΦΚ, δημοτικά τέλη ούτε τέλος
          ΕΡΤ: είναι ίδια σε κάθε πάροχο, οπότε δεν αλλάζουν τη σειρά, αλλά ο
          λογαριασμός θα βγει μεγαλύτερος. Οι τιμές ανά κιλοβατώρα και τα πάγια στις γραμμές
          είναι χωρίς ΦΠΑ. Όπου υπάρχει έκπτωση συνέπειας, μετρά η τιμή με την έκπτωση· οι
          προωθητικές τιμές δεν μετρούν. Δεν συγκρίνονται τα δυναμικά τιμολόγια, τα φοιτητικά
          και όσα εκκαθαρίζονται δύο φορές τον χρόνο. Είναι <strong>εκτίμηση</strong> της τάξης
          μεγέθους· πριν από την υπογραφή, η τιμή επιβεβαιώνεται στη σελίδα του παρόχου.
        </p>}
      </div>

      <ToolPaperFoot path={path} spec={SPEC} values={v}/>

      {cta}
    </div>
  );
}
