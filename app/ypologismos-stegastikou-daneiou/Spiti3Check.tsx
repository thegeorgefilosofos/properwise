'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΔΙΚΑΙΟΥΜΑΙ ΤΟ ΣΠΙΤΙ ΜΟΥ ΙΙΙ;»: Ο ΔΗΜΟΣΙΟΣ ΕΛΕΓΧΟΣ ΚΡΙΤΗΡΙΩΝ (22/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΧΩΡΙΣ ΔΙΚΗ ΤΟΥ ΝΟΜΙΚΗ ΛΟΓΙΚΗ. Τα πεδία γίνονται είσοδος της `spitiMou3Check`
// (lib/loans/spitiMou3.ts, ΚΥΑ 214590 ΕΞ 2026) και η κάρτα γράφει ό,τι εκείνη
// επιστρέφει, με το άρθρο κάτω από κάθε κριτήριο. Εδώ ζει μόνο η μετάφραση
// των πεδίων (`spiti3Input`) και η όψη.
//
// ΕΛΑΦΡΥ ΕΠΙΤΗΔΕΣ. Ο διακομιστής έχει ~170 KB περιθώριο ως το όριο του
// docs/perf/server.json: μόνο τα κοινά κομμάτια των υπολογιστών (ToolParts,
// LiveResult) και το spitiMou3.ts, χωρίς κατάσταση στη διεύθυνση και χωρίς
// λεξικό αγγλικών. Τα αγγλικά φτάνουν ως `words` από τον πάροχο της σελίδας /en
// (app/en/mortgage-calculator/spiti3.tsx), οπότε η ελληνική σελίδα δεν τα κατεβάζει.
//
// ΤΟ ΕΙΣΟΔΗΜΑ ΕΙΝΑΙ ΤΟ ΦΟΡΟΛΟΓΗΤΕΟ ΤΗΣ ΔΗΛΩΣΗΣ. Η ΚΥΑ μετρά το ετήσιο
// φορολογητέο του τελευταίου φορολογικού έτους, οικογενειακό για ζευγάρι
// (άρθρο 3 παρ. 3 περ. α΄). Ο μηνιαίος μισθός επί δώδεκα δεν είναι αυτό· η
// βοήθεια του πεδίου το λέει.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useMemo, useState, type ReactNode } from 'react';
import { T } from '@/components/tokens';
import { Btn } from '@/components/ThemeCore';
import { ToolFields, ToolNumField, ToolSeg, ToolHint, TOOL_LABEL, TOOL_FIELD } from '@/app/ToolParts';
import LiveResult from '@/components/LiveResult';
import { ShareLinkButton } from '@/app/ToolShare';
import { SPITI3_SHARE_URL, SPITI3_LABEL } from '@/app/spiti-mou-3/path';
import { SPEC as LOAN_SPEC } from './spec';
import { toolQuery } from '@/lib/tools/permalink';
import { parseAmount } from '@/lib/core/greek';
import { feWhole, fn, fpRate } from '@/lib/core/format';
import {
  SPITI_MOU_3_TERMS as K, spitiMou3Check, spitiMou3MaxLoan, spitiMou3SuitableHomeSqm, spitiMou3IncomeLimit,
  type Household, type SpitiMou3Input, type SpitiMou3CheckRow, type CheckState,
} from '@/lib/loans/spitiMou3';

export type YesNo = '' | 'nai' | 'oxi';
export type Spiti3Fields = {
  age: string; household: Household; partnerAge: string; children: string; income: string;
  /** Μέσος όρος τριετίας· το πεδίο φαίνεται μόνο όταν το εισόδημα ξεπερνά το όριο. */
  incomeAvg3: string;
  value: string; sqm: string; built: string; owns: YesNo;
  /** Του ίδιου· του παιδιού είναι χωριστό, γιατί αλλάζει άλλο κριτήριο. */
  disability: YesNo; childDisability: YesNo;
};
export const EMPTY_FIELDS: Spiti3Fields = {
  age: '', household: 'single', partnerAge: '', children: '', income: '', incomeAvg3: '',
  value: '', sqm: '', built: '', owns: '', disability: 'oxi', childDisability: 'oxi',
};

const num = (s: string): number | undefined => {
  const n = parseAmount(s);
  return n === null || n < 0 ? undefined : n;
};

/** Τα πεδία της φόρμας ως είσοδος της `spitiMou3Check`. Ό,τι λείπει μένει άγνωστο. */
export function spiti3Input(f: Spiti3Fields): SpitiMou3Input {
  const children = num(f.children) ?? 0;
  const disability67 = f.disability === 'nai';
  const married = f.household === 'married';
  // «Ναι» στην ερώτηση «κατοικία πάνω από το όριο»: ένα τ.μ. πάνω από το όριο
  // του νοικοκυριού, άρα κατάλληλη. «Όχι»: καμία που να μετρά.
  const lim = spitiMou3SuitableHomeSqm({ married, children, disability67 });
  return {
    age: num(f.age), partnerAge: married ? num(f.partnerAge) : undefined,
    household: f.household, children, income: num(f.income), incomeAvg3: num(f.incomeAvg3),
    propertyValue: num(f.value), sqm: num(f.sqm), builtYear: num(f.built),
    ownedHomeSqm: f.owns === 'nai' ? lim + 1 : f.owns === 'oxi' ? 0 : undefined,
    disability67, childDisability67: children > 0 && f.childDisability === 'nai',
    disabled: disability67, firstHome: true,
  };
}

/** Ο έλεγχος σε λέξεις. Μόνο λέξεις: τα όρια και η κρίση είναι του spitiMou3.ts. */
const WORDS_EL = {
  state: { pass: 'Καλύπτεται', fail: 'Δεν καλύπτεται', unknown: 'Θέλει επιβεβαίωση' } as Record<CheckState, string>,
  privacy: 'Χωρίς εγγραφή. Ό,τι γράφεις μένει στη συσκευή σου και δεν αποθηκεύεται πουθενά.',
  yes: 'Ναι', no: 'Όχι',
  you: 'Εσύ και το νοικοκυριό', household: 'Οικογενειακή κατάσταση',
  single: 'Άγαμος', married: 'Ζευγάρι', singleParent: 'Μονογονέας',
  householdHint: 'Ζευγάρι είναι και το σύμφωνο συμβίωσης. Διαζευγμένος χωρίς παιδιά μετρά ως άγαμος.',
  age: 'Ηλικία έως 31/12', ageHint: 'Όσα χρόνια κλείνεις μέσα στο έτος της αίτησης.', yearsUnit: 'έτη', yearsPad: 40,
  partner: 'Ηλικία του άλλου', partnerHint: 'Για ζευγάρι αρκεί ο ένας στο όριο.',
  children: 'Παιδιά', childrenHint: 'Τα εξαρτώμενα τέκνα.',
  income: 'Φορολογητέο εισόδημα',
  incomeHint: 'Το ετήσιο φορολογητέο του τελευταίου έτους, από το εκκαθαριστικό της δήλωσης· οικογενειακό για ζευγάρι. Όχι ο μηνιαίος μισθός επί δώδεκα.',
  avg: 'Μέσος όρος τριών ετών',
  avgHint: (limit: number) => `Το τελευταίο έτος ξεπερνά τα ${feWhole(limit)}. Πρόσθεσε το φορολογητέο των τριών τελευταίων ετών και διαίρεσε διά τρία: αν βγαίνει έως το όριο, το κριτήριο καλύπτεται.`,
  disability: `Έχεις αναπηρία ${fpRate(K.disabilityPct.value)} και άνω;`,
  disabilityHint: 'Αλλάζει το όριο της παλαιότητας και της κατοικίας που έχεις ήδη.',
  childDisability: `Παιδί με αναπηρία ${fpRate(K.disabilityPct.value)} και άνω;`,
  childDisabilityHint: 'Αλλάζει μόνο το όριο της παλαιότητας του κτιρίου.',
  property: 'Το ακίνητο', value: 'Αξία ακινήτου', valueHint: 'Όπως στο συμβόλαιο.',
  sqm: 'Κύριοι χώροι', sqmHint: 'Χωρίς αποθήκη και πάρκινγκ.', sqmUnit: 'τ.μ.',
  built: 'Έτος κατασκευής', builtHint: 'Με οικοδομική άδεια, δύο χρόνια μετά την έκδοσή της.',
  owns: (limit: number) => `Έχεις ήδη κατοικία πάνω από ${fn(limit)}\u00a0τ.μ.;`,
  ownsHint: `Κύριοι χώροι όλων των κατοικιών σου. Το όριο είναι ${fn(K.suitableHomeBaseSqm.value)}\u00a0τ.μ., συν ${fn(K.suitableHomeSpouseSqm.value)} για σύζυγο, `
    + `${fn(K.suitableHomeFirstChildrenSqm.value)} για καθένα από τα δύο πρώτα παιδιά και ${fn(K.suitableHomeNextChildSqm.value)} από το τρίτο.`,
  result: 'Τα κριτήρια της ΚΥΑ με τα στοιχεία σου',
  failed: (n: number) => n === 1 ? 'Δεν καλύπτεται ένα κριτήριο της ΚΥΑ.' : `Δεν καλύπτονται ${fn(n)} κριτήρια της ΚΥΑ.`,
  open: (n: number) => `${n === 1 ? 'Ένα κριτήριο θέλει' : `${fn(n)} κριτήρια θέλουν`} ακόμη στοιχεία.`,
  all: 'Καλύπτονται όλα τα κριτήρια της ΚΥΑ.',
  eur: (n: number) => feWhole(n),
  loanUpTo: 'Δάνειο έως', forValue: `για αυτή την αξία (${K.maxAmount.ref}).`,
  bankDecides: 'Η κρίση είναι της τράπεζας.',
  notOpen: 'Οι αιτήσεις δεν έχουν ανοίξει ακόμη· την τελική κρίση την κάνει η τράπεζα.',
  payment: (n: number) => `Η δόση για ${feWhole(n)}`, loanPath: '/ypologismos-stegastikou-daneiou',
  /** `null`: χωρίς κουμπί κοινοποίησης. Το `ShareLinkButton` γράφει μόνο ελληνικά. */
  shareUrl: SPITI3_SHARE_URL as string | null, shareTitle: SPITI3_LABEL as string,
  /** Η γραμμή του κριτηρίου· στα ελληνικά όπως τη γράφει η `spitiMou3Check`. */
  row: (c: SpitiMou3CheckRow, _i: SpitiMou3Input): Pick<SpitiMou3CheckRow, 'label' | 'detail' | 'ref' | 'note'> => c,
  subsidy: `Με αυτή την οικογενειακή κατάσταση η ΚΥΑ προβλέπει επιδότηση ${fn(K.rateSubsidyShare.value * 100)}% των τόκων του μέρους της τράπεζας (${K.rateSubsidyShare.ref}).`,
};
export type Spiti3Words = typeof WORDS_EL;

const STATE_COLOR: Record<CheckState, string> = { pass: 'var(--positive)', fail: 'var(--negative)', unknown: 'var(--text-tertiary)' };

function Mark({ state }: { state: CheckState }) {
  const c = STATE_COLOR[state];
  return (
    <span aria-hidden="true" style={{ width: 20, height: 20, flexShrink: 0, marginTop: 2, borderRadius: T.radius.pill,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      background: state === 'unknown' ? 'transparent' : `color-mix(in srgb, ${c} 14%, transparent)`,
      border: state === 'unknown' ? '1px dashed var(--border-default)' : 'none' }}>
      {state === 'pass'
        ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.4"><polyline points="20 6 9 17 4 12" /></svg>
        : state === 'fail'
        ? <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.4"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
        : <span style={{ width: 4, height: 4, borderRadius: T.radius.pill, background: c }} />}
    </span>
  );
}

/**
 * Η δόση για το ανώτατο δάνειο της ΚΥΑ: ο υπολογιστής με το ποσό συμπληρωμένο.
 * Χωρίς αξία ακινήτου δεν υπάρχει ποσό να δείξει.
 */
export function spiti3LoanHref(maxLoan: number, path = WORDS_EL.loanPath): string | null {
  if (!(maxLoan > 0)) return null;
  return `${path}${toolQuery(LOAN_SPEC, { ...LOAN_SPEC, poso: String(Math.round(maxLoan)) })}`;
}

export function Spiti3Check({ today, cta, words: w = WORDS_EL }: {
  today: string;
  /** Οι λέξεις σε άλλη γλώσσα· χωρίς αυτές, ελληνικά. */
  words?: Spiti3Words;
  /**
   * Η μία μπλε δράση της σελίδας, κάτω από το αποτέλεσμα. Μόνο όπου η σελίδα
   * δεν έχει ήδη άλλη (στον υπολογιστή δόσης την έχει η φόρμα του δανείου).
   */
  cta?: ReactNode;
}) {
  const [f, setF] = useState<Spiti3Fields>(EMPTY_FIELDS);
  const set = <Key extends keyof Spiti3Fields>(k: Key) => (v: Spiti3Fields[Key]) => setF(x => ({ ...x, [k]: v }));
  const ids = { age: useId(), partner: useId(), children: useId(), income: useId(), avg: useId(), value: useId(), sqm: useId(), built: useId(), builtHint: useId() };

  const YES_NO = [{ value: 'oxi' as const, label: w.no }, { value: 'nai' as const, label: w.yes }];
  const input = useMemo(() => spiti3Input(f), [f]);
  const r = useMemo(() => spitiMou3Check(input, today), [input, today]);
  // Το ποσό και η διάρκεια είναι του υπολογιστή από πάνω· εδώ γράφεται μόνο το
  // ανώτατο δάνειο για την αξία που δόθηκε.
  const rows = r.checks.filter(c => c.id !== 'amount' && c.id !== 'years').map(c => ({ id: c.id, state: c.state, ...w.row(c, input) }));
  const failed = rows.filter(c => c.state === 'fail');
  const open = rows.filter(c => c.state === 'unknown');
  const verdict: CheckState = failed.length ? 'fail' : open.length ? 'unknown' : 'pass';
  const maxLoan = input.propertyValue ? spitiMou3MaxLoan(input.propertyValue) : 0;
  const loanHref = spiti3LoanHref(maxLoan, w.loanPath);
  const children = input.children ?? 0;
  const incomeLim = spitiMou3IncomeLimit(f.household, children);
  const overIncome = (input.income ?? 0) > incomeLim;
  const homeLim = spitiMou3SuitableHomeSqm({ married: f.household === 'married', children, disability67: input.disability67 });

  const headline = verdict === 'fail' ? w.failed(failed.length) : verdict === 'unknown' ? w.open(open.length) : w.all;
  const say = verdict === 'fail' ? `${headline} ${failed.map(c => c.label).join('. ')}.` : headline;

  return (
    <div style={{ fontFamily: T.font.sans }}>
      {/* Η ΥΠΟΣΧΕΣΗ ΠΡΙΝ ΑΠΟ ΤΗΝ ΠΡΩΤΗ ΕΡΩΤΗΣΗ (23/12/2026). Ο επισκέπτης έρχεται
          από ανάρτηση και η πρώτη οθόνη ζητά ηλικία και εισόδημα: λέμε πρώτα
          ότι δεν θέλει λογαριασμό και ότι τίποτα δεν φεύγει από τη συσκευή. */}
      <p style={{ margin: '0 0 16px', fontSize: 'var(--fs-base)', lineHeight: 1.55, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
        {w.privacy}
      </p>
      <fieldset className="po-tool-controls" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <legend style={{ padding: 0, margin: '0 0 12px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          {w.you}
        </legend>
        <ToolFields>
          <ToolSeg label={w.household} value={f.household} onChange={set('household')} options={[
            { value: 'single', label: w.single }, { value: 'married', label: w.married }, { value: 'single_parent', label: w.singleParent },
          ]} hint={w.householdHint} />
          <ToolNumField id={ids.age} label={w.age} value={f.age} onChange={set('age')} mode="numeric" unit={w.yearsUnit} unitPad={w.yearsPad}
            hint={w.ageHint} />
          {f.household === 'married' && (
            <ToolNumField id={ids.partner} label={w.partner} value={f.partnerAge} onChange={set('partnerAge')} mode="numeric" unit={w.yearsUnit} unitPad={w.yearsPad}
              hint={w.partnerHint} />
          )}
          <ToolNumField id={ids.children} label={w.children} value={f.children} onChange={set('children')} mode="numeric"
            hint={w.childrenHint} />
          <ToolNumField id={ids.income} label={w.income} value={f.income} onChange={set('income')} unit="€" span={2}
            hint={w.incomeHint} />
          {overIncome && (
            <ToolNumField id={ids.avg} label={w.avg} value={f.incomeAvg3} onChange={set('incomeAvg3')} unit="€" span={2}
              hint={w.avgHint(incomeLim)} />
          )}
          <ToolSeg label={w.disability} value={f.disability} onChange={set('disability')} options={YES_NO}
            hint={w.disabilityHint} />
          {children > 0 && (
            <ToolSeg label={w.childDisability} value={f.childDisability} onChange={set('childDisability')} options={YES_NO}
              hint={w.childDisabilityHint} />
          )}
        </ToolFields>
      </fieldset>

      <fieldset className="po-tool-controls" style={{ border: 0, padding: 0, margin: `${T.sp.xl}px 0 0`, minWidth: 0 }}>
        <legend style={{ padding: 0, margin: '0 0 12px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          {w.property}
        </legend>
        <ToolFields>
          <ToolNumField id={ids.value} label={w.value} value={f.value} onChange={set('value')} unit="€"
            hint={w.valueHint} />
          <ToolNumField id={ids.sqm} label={w.sqm} value={f.sqm} onChange={set('sqm')} mode="numeric" unit={w.sqmUnit} unitPad={44}
            hint={w.sqmHint} />
          <div>
            <label htmlFor={ids.built} style={TOOL_LABEL}>{w.built}</label>
            <input id={ids.built} inputMode="numeric" maxLength={4} value={f.built} onChange={e => set('built')(e.target.value.replace(/\D/g, ''))}
              aria-describedby={ids.builtHint} style={{ ...TOOL_FIELD, paddingRight: 14 }} />
            <ToolHint id={ids.builtHint}>{w.builtHint}</ToolHint>
          </div>
          <ToolSeg label={w.owns(homeLim)} value={f.owns} onChange={set('owns')} options={YES_NO} hint={w.ownsHint} />
        </ToolFields>
      </fieldset>

      <section aria-label={w.result} className="po-tool-result" style={{
        marginTop: 20, padding: 'clamp(18px, 4vw, 26px)', borderRadius: T.radius.card,
        background: 'var(--surface-raised)', border: '1px solid var(--border-raised)', boxShadow: 'var(--well-inset)',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <Mark state={verdict} />
          <p style={{ margin: 0, fontSize: 'clamp(17px,2vw,20px)', fontWeight: 600, lineHeight: 1.35, letterSpacing: '-0.015em',
            color: 'var(--text-primary)', textWrap: 'pretty' }}>{headline}</p>
        </div>
        <LiveResult say={say} />
        <p style={{ margin: '10px 0 0 32px', fontSize: 'var(--fs-base)', lineHeight: 1.6, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
          {maxLoan > 0 ? <>{w.loanUpTo} <strong style={{ color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>{w.eur(maxLoan)}</strong> {w.forValue} </> : null}
          {r.acceptsApplications ? w.bankDecides : w.notOpen}
        </p>

        {/* ΤΟ ΕΠΟΜΕΝΟ ΒΗΜΑ (23/12/2026). Η κάρτα τελείωνε στη λίστα των κριτηρίων
            και κανένα κουμπί. Δύο δρόμοι, ουδέτεροι, αμέσως κάτω από την απάντηση
            και πριν από τη λίστα, ώστε να φαίνονται μαζί με αυτήν στο κινητό: η
            δόση για το δάνειο που βγήκε και ο σύνδεσμος της σελίδας για όποιον
            άλλον ενδιαφέρεται, χωρίς τα στοιχεία του επισκέπτη. Η μπλε δράση, αν
            υπάρχει, είναι της σελίδας (`cta`). */}
        {/* Μία ομάδα ίσων πλατών (`sp3-actions`, globals.css): στοιβαγμένες στο
            κινητό, δίπλα δίπλα όπου χωρούν, χωρίς αναδίπλωση μέσα στο κουμπί. */}
        <div className="po-noprint sp3-actions" style={{ margin: '14px 0 0 32px' }}>
          {loanHref && verdict !== 'fail' && (
            <Btn href={loanHref}>{w.payment(maxLoan)}</Btn>
          )}
          {w.shareUrl && <ShareLinkButton url={w.shareUrl} title={w.shareTitle} />}
        </div>

        <ul style={{ listStyle: 'none', margin: '18px 0 0', padding: 0, borderTop: '1px solid var(--border-subtle)' }}>
          {rows.map(c => (
            <li key={c.id} style={{ display: 'flex', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <Mark state={c.state} />
              <div style={{ flex: 1, minWidth: 0 }}>
                {/* Η κατάσταση πάντα στη δική της γραμμή κάτω από τον τίτλο: δίπλα του
                    έπεφτε άλλοτε στην ίδια γραμμή κι άλλοτε στην επόμενη. */}
                <span style={{ display: 'block', fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.45, textWrap: 'pretty' }}>{c.label}</span>
                <span style={{ display: 'block', marginTop: 2, fontSize: 12, fontWeight: 600, lineHeight: 1.5, color: STATE_COLOR[c.state] }}>{w.state[c.state]}</span>
                <div style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--text-tertiary)', fontVariantNumeric: 'tabular-nums' }}>
                  {c.state === 'unknown' ? c.ref : `${c.detail} · ${c.ref}`}
                </div>
                {c.note && <div style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5, color: 'var(--text-secondary)', textWrap: 'pretty' }}>{c.note}</div>}
              </div>
            </li>
          ))}
        </ul>
        {r.rateSubsidy && (
          <p style={{ margin: '14px 0 0', fontSize: 'var(--fs-base)', lineHeight: 1.6, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
            {w.subsidy}
          </p>
        )}
      </section>

      {cta}
    </div>
  );
}
