'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Ο ΕΝΟΙΚΙΑΣΤΗΣ ΜΕ ΤΡΙΑ ΣΤΟΙΧΕΙΑ: ΟΝΟΜΑ, ΕΝΑΡΞΗ, ΗΜΕΡΑ ΠΛΗΡΩΜΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Οσα χρειάζονται για να βγουν δόσεις, υπενθύμιση λήξης και η προθεσμία της δήλωσης μίσθωσης. Το
// είδος ζητείται μόνο όταν ο τύπος του ακινήτου δεν το λέει ήδη (γραφείο, κατάστημα). Τα υπόλοιπα
// (ΑΦΜ, εγγύηση, συμβόλαιο) μένουν στην πλήρη φόρμα της καρτέλας «Ενοικιαστές». Τη γραφή τη
// μοιράζονται ο οδηγός νέου ακινήτου (AddPropertyWizard) και το παράθυρο του πρώτου ενοικιαστή
// (NewTenantQuick): ίδια γραμμή, ίδιο ημερολόγιο, ίδιες δόσεις.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState, type ReactNode } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ChipToggle, fe, Segmented, TT } from '@/components/Theme';
import { notifyError } from '@/components/Toast';
import * as tenantStore from '@/lib/data/tenants';
import { ensureDpa } from '@/lib/legal/dpa';
import { athensToday } from '@/lib/core/time';
import { grDate } from '@/lib/core/format';
import { TENANT_FIELDS } from '@/lib/property/fields';
import { startChoices, tenantPreview } from '@/lib/onboarding/tenantPreview';
import { CIVIL_LEASE } from '@/lib/guides/leaseCivil';
import { useAppEn } from '@/lib/i18n/appEn';
import type { WizardEn } from '@/lib/i18n/en/app/wizard';
import { DatePicker } from './UIComponents';
import { blank, tenantDefaults, tenantFormProblem, tenantRow, formDueDay } from './TabTenantTypes';
import { calcEnd, leaseTermOf, LEASE_CATEGORY_LABELS, type LeaseCategory } from './TabTenantHelpers';
import { afterTenantSaved, applyRentSteps, markPastPaid } from './tenantSaved';
import type { RentStep } from '@/lib/tenant/leaseDraft';
import { Field, groupLabelStyle, inputStyle, numInputStyle, labelStyle, onBlur, onFocus } from './wizardFields';

export const TENANT_NEEDS_DPA = 'Για τα στοιχεία του ενοικιαστή χρειάζεται αποδοχή της σύμβασης επεξεργασίας.';
const TENANT_PROBLEM = {
  full_name: 'Γράψε το ονοματεπώνυμο του ενοικιαστή.',
  lease_category: 'Διάλεξε είδος μίσθωσης: κατοικία ή επαγγελματική.',
  rent_iban: 'Έλεγξε τον IBAN.',
  afm: 'Το ΑΦΜ του ενοικιαστή δεν είναι σωστό. Έλεγξε τα 9 ψηφία.',
  lease_end: 'Η λήξη δεν μπορεί να είναι πριν από την έναρξη.',
} as const;
const tenantLabelOf = (id: string) => TENANT_FIELDS.find(f => f.id === id)?.label ?? id;

export interface TenantDraft { tenantName: string; leaseStart: string; leaseEnd: string; leaseCategory: LeaseCategory | ''; dueDay: string }
export type TenantForm = ReturnType<typeof blank>;

export function useTenantFields({ propType, rent, start, onTyped, rentField, extraFields, more }: {
  propType: string | null | undefined; rent: number | null; start?: Partial<TenantDraft>;
  /** Σε κάθε αλλαγή: ο γονιός καθαρίζει το σφάλμα του. */
  onTyped: () => void;
  /** Το πεδίο του ενοικίου, όταν το παράθυρο δεν το έχει ήδη αλλού. */
  rentField?: ReactNode;
  /** Τα πεδία που ανοίγουν μετά την ανάγνωση μισθωτηρίου, κάτω από τις ημερομηνίες. */
  extraFields?: ReactNode;
  /** Οι τιμές τους (ΑΦΜ, εγγύηση, ημέρα πληρωμής) και οι σημειώσεις: γράφονται μαζί. */
  more?: Partial<TenantForm>;
}) {
  const W = useAppEn('wizard');
  const [tenantName, setTenantName] = useState(start?.tenantName ?? '');
  const daysId = useId();
  const [leaseStart, setLeaseStart] = useState(start?.leaseStart ?? '');
  const [leaseEnd, setLeaseEnd] = useState(start?.leaseEnd ?? '');
  /** Η ημέρα του μήνα που πληρώνεται το ενοίκιο· 1 έως 28, όπως στην πλήρη φόρμα. */
  const [dueDay, setDueDay] = useState(start?.dueDay || '1');
  const [leaseCategory, setLeaseCategory] = useState<LeaseCategory | ''>(start?.leaseCategory ?? '');
  /** Η λήξη γράφτηκε από την πρόταση, όχι από τον χρήστη: αλλάζει μαζί με την έναρξη. */
  const [endSuggested, setEndSuggested] = useState(false);
  /** «Έχουν πληρωθεί τα ενοίκια έως σήμερα;», μόνο σε μίσθωση που ήδη τρέχει. */
  const [pastPaid, setPastPaid] = useState<boolean | null>(null);
  const titleId = useId(), catId = useId(), paidId = useId();

  const known = tenantDefaults({ propType, status: 'rent_long' }).lease_category;
  const category = leaseCategory || known || '';
  const typed = !!(tenantName.trim() || leaseStart || leaseEnd || leaseCategory);
  const preview = tenantPreview({ start: leaseStart, end: leaseEnd, rent, today: athensToday(), dueDay: formDueDay({ rent_due_day: dueDay }) });

  // Η φόρμα της καρτέλας «Ενοικιαστές» (`blank`) με ό,τι ξέρει ήδη το ακίνητο και τα στοιχεία από
  // εδώ. Η διάρκεια βγάζει ακριβώς τη λήξη που γράφτηκε (`leaseTermOf`).
  const form = (): TenantForm => ({
    ...blank(), ...tenantDefaults({ propType, status: 'rent_long', targetRent: rent }),
    full_name: tenantName, lease_category: category, lease_start: leaseStart, lease_end: leaseEnd, ...leaseTermOf(leaseStart, leaseEnd), rent_due_day: dueDay || '1', ...more,
  });
  const problem = (): string => {
    const p = tenantFormProblem(form());
    return p ? (W ? W.tenant.problem : TENANT_PROBLEM)[p.field as keyof typeof TENANT_PROBLEM]
      : leaseStart && leaseEnd && leaseEnd < leaseStart ? (W ? W.tenant.endBeforeStart : 'Η λήξη δεν μπορεί να είναι πριν από την έναρξη.')
      : preview.past && pastPaid === null ? (W ? W.tenant.needsPaid : 'Πες μας αν έχουν πληρωθεί τα ενοίκια έως σήμερα.')
      : '';
  };
  /** Πού φταίει, για την κύλιση του οδηγού: η ερώτηση των πληρωμών ή το πρώτο κενό του ενοικιαστή. */
  const problemAt = () => {
    const at = tenantFormProblem(form())?.field;
    return at === 'full_name' ? 'tenant.name' : at === 'lease_category' ? 'tenant.category' : at || (leaseStart && leaseEnd && leaseEnd < leaseStart) ? 'tenant.dates' : 'tenant.paid';
  };
  // Η ΛΗΞΗ ΠΡΟΤΕΙΝΕΤΑΙ ΜΟΝΟ ΣΕ ΚΑΤΟΙΚΙΑ και όσο δεν την έγραψε ο χρήστης: η ελάχιστη διάρκεια
  // του νόμου (lib/guides/leaseCivil.ts). Μίσθωση που την έχει περάσει μένει χωρίς πρόταση.
  const suggestEnd = (from: string, cat: string) => {
    if (leaseEnd && !endSuggested) return;
    const end = from && cat === 'residential' ? calcEnd(from, '36months', 0) : '';
    const ok = !!end && end > athensToday();
    setLeaseEnd(ok ? end : ''); setEndSuggested(ok);
  };

  /** Από το μισθωτήριο στη φόρμα: γράφεται μόνο ό,τι διαβάστηκε· τα υπόλοιπα μένουν. */
  const fill = (d: Partial<TenantDraft>) => {
    if (d.tenantName) setTenantName(d.tenantName);
    if (d.leaseStart) setLeaseStart(d.leaseStart);
    if (d.leaseEnd) { setLeaseEnd(d.leaseEnd); setEndSuggested(false); }
    else if (d.leaseStart) suggestEnd(d.leaseStart, category);
    if (d.dueDay) setDueDay(d.dueDay);
    onTyped();
  };

  const paidQ = W ? W.tenant.paidQ : 'Έχουν πληρωθεί τα ενοίκια έως σήμερα;';
  const catLabel = W ? W.tenant.category : tenantLabelOf('tenant.lease_category');
  const fields = (
    <>
      <div className="wiz-tenant-grid">
        <div data-field="tenant.name" style={{ gridColumn: '1 / -1' }}>
          <Field label={W ? W.tenant.name : 'Ονοματεπώνυμο ενοικιαστή'}>
            <input style={inputStyle} value={tenantName} onChange={e => { setTenantName(e.target.value); onTyped(); }} autoComplete="off" onFocus={onFocus} onBlur={onBlur} />
          </Field>
        </div>
        {rentField && <div style={{ gridColumn: '1 / -1' }}>{rentField}</div>}
        {!known && (
          <div role="group" aria-labelledby={catId} data-field="tenant.category" style={{ gridColumn: '1 / -1' }}>
            <div id={catId} style={labelStyle}>{catLabel}</div>
            <Segmented fill label={catLabel} value={leaseCategory}
              onChange={v => { setLeaseCategory(v); suggestEnd(leaseStart, v); onTyped(); }}
              options={(['residential', 'commercial'] as const).map(c => ({ value: c, label: W ? W.tenant.categories[c] : LEASE_CATEGORY_LABELS[c] }))} />
          </div>
        )}
        <Field label={W ? W.tenant.start : tenantLabelOf('tenant.lease_start')}><DatePicker value={leaseStart} onChange={v => { setLeaseStart(v); suggestEnd(v, category); onTyped(); }} /></Field>
        <Field label={W ? W.tenant.read.dueDay : 'Ημέρα πληρωμής'}>
          <input style={numInputStyle} type="number" min={1} max={28} inputMode="numeric" value={dueDay} onChange={e => { setDueDay(e.target.value); onTyped(); }}
            onFocus={onFocus} onBlur={e => { setDueDay(String(formDueDay({ rent_due_day: dueDay }))); onBlur(e); }} />
        </Field>
        {/* Ο ΜΗΝΑΣ ΑΡΧΙΖΕΙ ΣΥΝΗΘΩΣ ΤΗΝ 1η: ένα πάτημα αντί για ημερολόγιο και ημέρα. Σβήνουν μόλις γραφτεί. */}
        {!leaseStart && (
          <div role="group" aria-labelledby={daysId} className="wiz-tenant-days">
            <span id={daysId}>{W ? W.tenant.commonStart : 'Συνηθισμένη έναρξη'}</span>
            {startChoices(athensToday()).map(d => (
              <ChipToggle key={d} on={false} size="lg" onClick={() => { setLeaseStart(d); suggestEnd(d, category); onTyped(); }}>{grDate(d)}</ChipToggle>
            ))}
          </div>
        )}
        {/* Η λήξη έρχεται μετά την έναρξη, με την πρόταση του νόμου: ως τότε η φόρμα ζητά τρία στοιχεία. */}
        {(leaseStart || leaseEnd) && <div data-field="tenant.dates" style={{ gridColumn: '1 / -1' }}><Field label={W ? W.tenant.end : tenantLabelOf('tenant.lease_end')}><DatePicker value={leaseEnd} onChange={v => { setLeaseEnd(v); setEndSuggested(false); onTyped(); }} /></Field></div>}
        {endSuggested && <p className="wiz-tenant-note">{W ? W.tenant.minYears(CIVIL_LEASE.residentialMinYears) : `Λήξη στα ${CIVIL_LEASE.residentialMinYears}\u00a0έτη, το ελάχιστο για κατοικία.`}</p>}
        {extraFields}
      </div>
      {preview.past && typed && (
        <div role="group" aria-labelledby={paidId} data-field="tenant.paid" className="wiz-tenant-ask">
          <div id={paidId} style={{ ...TT.bodySm, fontWeight: 600, color: 'var(--text-primary)' }}>{paidQ}</div>
          <Segmented fill label={paidQ} value={pastPaid === null ? '' : pastPaid ? 'yes' : 'no'}
            onChange={v => { setPastPaid(v === 'yes'); onTyped(); }} options={[{ value: 'yes', label: W ? W.tenant.paidYes : 'Ναι, όλα' }, { value: 'no', label: W ? W.tenant.paidNo : 'Όχι όλα' }]} />
          {pastPaid === false && <p className="wiz-tenant-note">{W ? W.tenant.paidNoHint : 'Μετά την αποθήκευση σημειώνεις ποια έχουν πληρωθεί.'}</p>}
        </div>
      )}
      {preview.next && rent !== null && tenantName.trim() && (
        <div className="wiz-tenant-next" aria-live="polite">
          <span>{W ? W.tenant.next : 'Επόμενο ενοίκιο'}</span>
          <strong>{fe(rent)}</strong>
          <span>{grDate(preview.next)}</span>
        </div>
      )}
    </>
  );
  /** Μέσα στον οδηγό: δική του επιφάνεια με τίτλο, κάτω από το μίσθωμα. */
  const block = (
    <section className="wiz-tenant" aria-labelledby={titleId}>
      <div className="wiz-tenant-head">
        <h3 id={titleId} style={groupLabelStyle}>{W ? W.tenant.title : 'Ποιος το νοικιάζει;'}</h3>
        <p style={{ ...TT.caption, margin: 0 }}>{W ? W.tenant.intro : 'Συμπληρώνεται και αργότερα.'}</p>
      </div>
      {fields}
    </section>
  );
  const draft: TenantDraft = { tenantName, leaseStart, leaseEnd, leaseCategory, dueDay };
  return { draft, typed, pastPaid, form, problem, problemAt, fields, block, leaseStart, fill };
}

/**
 * Γράφει τον ενοικιαστή από τον δρόμο της καρτέλας του: ίδια γραμμή (`tenantRow`), ίδιο ημερολόγιο
 * και ίδιες δόσεις (`afterTenantSaved`). Επιστρέφει το id ή το σφάλμα της εγγραφής· ό,τι έμεινε
 * πίσω μετά την εγγραφή λέγεται εδώ και δεν την ακυρώνει. Η αποδοχή της σύμβασης επιβεβαιώνεται
 * ακριβώς πριν από την εγγραφή (lib/legal/dpa.ts): όποιος τη ζήτησε ήδη δεν ξαναβλέπει παράθυρο.
 */
export async function writeTenant(db: SupabaseClient, o: { propertyId: string; userId: string; form: TenantForm; pastPaid: boolean; W: WizardEn | null; /** Ενοίκιο που αλλάζει μέσα στη μίσθωση (lib/tenant/leaseDraft.ts). */ steps?: RentStep[] }):
  Promise<{ id: string | null; needsDpa?: boolean; error?: { message?: string } }> {
  const { propertyId, userId, form, W } = o;
  if (!(await ensureDpa(db))) return { id: null, needsDpa: true };
  const { data: row, error } = await tenantStore.addReturning(db, propertyId, userId, tenantRow(form, { propertyId, userId }, null));
  const id = (row as { id?: string } | null)?.id ?? null;
  if (error || !id) return { id: null, error: error ?? undefined };
  const instErr = await afterTenantSaved(db, row, propertyId, userId, formDueDay(form));
  if (instErr) notifyError(W ? W.tenant.noInstalments(instErr) : `Ο ενοικιαστής αποθηκεύτηκε, αλλά οι δόσεις ενοικίου δεν δημιουργήθηκαν. ${instErr}`);
  // Πρώτα τα ποσά, μετά το «πληρώθηκε»: η δόση του πρώτου έτους με το ποσό του πρώτου έτους.
  else if (o.steps?.length && !(await applyRentSteps(db, id, o.steps, athensToday()))) notifyError(W ? W.tenant.stepsFailed : 'Ο ενοικιαστής αποθηκεύτηκε, αλλά οι αλλαγές του ενοικίου δεν γράφτηκαν. Έλεγξε τα ποσά στην καρτέλα του.');
  // Οι περασμένες δόσεις μίσθωσης που ήδη τρέχει: πληρωμένες στη λήξη τους μόνο αν το είπε ο χρήστης.
  else if (o.pastPaid && (await markPastPaid(db, id, athensToday())) === null) notifyError(W ? W.tenant.notMarked : 'Ο ενοικιαστής αποθηκεύτηκε, αλλά οι περασμένες πληρωμές δεν σημειώθηκαν.');
  return { id };
}
