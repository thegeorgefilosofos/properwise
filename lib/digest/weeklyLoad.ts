// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΔΕΔΟΜΕΝΑ ΤΗΣ ΕΒΔΟΜΑΔΙΑΙΑΣ ΣΥΝΟΨΗΣ, ΜΕ ΤΙΣ ΣΥΝΑΡΤΗΣΕΙΣ ΤΩΝ ΟΘΟΝΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Ο ΙΔΙΟΣ ΑΡΙΘΜΟΣ ΜΕ ΤΗΝ ΑΡΧΙΚΗ. Ο μετρητής βγαίνει όπως στο «Η χρονιά σου»
// (app/dashboard/components/HomeYearReady.tsx): χρονιά `declarationYear`,
// `readyDossierProps`, `readyDocsOf`, `readyPropertiesOf`, `yearReady`, με
// δαπάνες της χρονιάς και myDATA όπως στο useYearReady. Το email δεν
// επιτρέπεται να λέει «3 βήματα» όταν η οθόνη λέει «4».
//
// Δύο σημεία όπου ο διακομιστής δεν έχει το πλαίσιο της οθόνης, γραμμένα ρητά:
//   · «Έχει δάνειο» της αφετηρίας του φακέλου: η αρχική κοιτά το ανοιχτό
//     ακίνητο, εδώ κάθε δάνειο του λογαριασμού. Μετρά μόνο όταν ο χρήστης δεν
//     έχει ανοίξει ποτέ τον φάκελο της χρονιάς.
//   · Ο τύπος προφίλ περνά από το ενεργό πακέτο (`effectivePlan`), όπως στο
//     useDashboard. Μετρά μόνο για εταιρεία χωρίς φάκελο.
//   · Η ανταμοιβή του λογιστικού γραφείου (απόφαση ιδιοκτήτη 22/12/2026): ο
//     πίνακας τη διαβάζει με τη `my_firm_reward`, που θέλει `auth.uid()`. Η
//     σύνοψη τρέχει με τον ρόλο υπηρεσίας, οπότε ρωτά τη `firm_reward_for`
//     (20261222100000, μόνο ρόλος υπηρεσίας) για τον συγκεκριμένο χρήστη.
//
// ΑΠΟΤΥΧΙΑ ΑΝΑΓΝΩΣΗΣ = ΚΑΜΙΑ ΣΥΝΟΨΗ ΓΙ' ΑΥΤΟΝ, ΑΥΤΗ ΤΗΝ ΕΒΔΟΜΑΔΑ. Μια σύνοψη
// χωρίς προθεσμίες επειδή το ημερολόγιο δεν διαβάστηκε λέει ψέματα με
// βεβαιότητα. Το myDATA είναι η εξαίρεση, όπως και στην οθόνη: σφάλμα εκεί
// σημαίνει «δεν μετρά», όχι «δεν συνδέθηκε».
// ═══════════════════════════════════════════════════════════════════════════
import type { SupabaseClient } from '@supabase/supabase-js';
import * as properties from '@/lib/data/properties';
import * as rentStore from '@/lib/data/rent';
import * as stayStore from '@/lib/data/stays';
import * as loanStore from '@/lib/data/loans';
import * as expenseStore from '@/lib/data/expenses';
import * as billing from '@/lib/data/billing';
import * as calendar from '@/lib/data/calendar';
import * as inbound from '@/lib/data/inbound';
import { firmRewardFor } from '@/lib/data/firms';
import { declarationYear } from '@/lib/core/declarationYear';
import { athensDatePlus } from '@/lib/core/time';
import { yearReady, throughMonthFor } from '@/lib/accounting/yearReady';
import {
  readyDossierProps, readyDocsOf, readyPropertiesOf, dossierSeedForm, defaultBusinessMode,
  type ReadyPropRow, type ReadyRentRow, type ReadyStayRow, type ReadyDossier,
} from '@/lib/accounting/yearReadyInputs';
import { defaultBookkeeping, effectiveBookkeeping, LEGAL_FORMS, type LegalForm, type BookKeeping } from '@/lib/accounting/dossier';
import { rentDueThisMonth, type TapPeriod } from '@/lib/home/rentTap';
import { reminderOccurrences, type Recurrable } from '@/lib/calendar/recurrence';
import { deadlineItems, type DeadlineEvent } from '@/lib/calendar/deadlines';
import { PLAN_COLUMNS, planFieldsFromRow, type PlanProfileRow } from '@/lib/billing/planRefresh';
import { effectivePlan, planAtLeast, PROFESSIONAL_MIN_PLAN } from '@/lib/billing/entitlements';
import type { PlanId } from '@/lib/billing/plans';
import { MYDATA_ON } from '@/lib/mydata/flag';
import { WEEKLY_HORIZON_DAYS } from './weeklyPref';
import type { WeeklyInput, WeeklyRent } from './weekly';
import { digestUsersOf, type DigestUser, type RawUser, type RunDeps } from './weeklyRun';

type Db = SupabaseClient;

/** Πόσα εισερχόμενα μετράμε· ο αριθμός λέγεται αυτούσιος ως εκεί. */
const INBOX_LIMIT = 100;

type PropRow = ReadyPropRow & { id: string; name: string | null };
type RentRow = ReadyRentRow & TapPeriod;

/** Ο φάκελος της χρονιάς όπως τον φορτώνει το useAccountantDossier, ή η αφετηρία του. */
async function dossierOf(db: Db, userId: string, year: number, seed: ReadyDossier['profile']): Promise<ReadyDossier | null> {
  const { data, error } = await db.from('accountant_dossier')
    .select('have_ids,legal_form,bookkeeping,has_renovation,has_loan,ownership_changed')
    .eq('user_id', userId).eq('year', year).maybeSingle();
  if (error) return null;
  if (!data) return { profile: seed, have: [] };
  const row = data as Record<string, unknown>;
  const form = (row.legal_form as LegalForm) || 'individual';
  return {
    profile: {
      form, books: effectiveBookkeeping(form, (row.bookkeeping as BookKeeping) || 'none'),
      hasRenovation: !!row.has_renovation, hasLoan: !!row.has_loan, ownershipChanged: !!row.ownership_changed,
    },
    have: Array.isArray(row.have_ids) ? (row.have_ids as string[]) : [],
  };
}

/**
 * Το ενεργό πακέτο του λογαριασμού για τη σύνοψη, με τα ίδια στοιχεία που
 * δίνει ο πίνακας στο `effectivePlan`: συνεργάτης και ανταμοιβή του γραφείου
 * μαζί. Καθαρή συνάρτηση.
 */
export function weeklyPlanOf(prof: PlanProfileRow | null | undefined, partner: boolean, firmReward: boolean, u: DigestUser): PlanId {
  const f = planFieldsFromRow(prof);
  return effectivePlan({
    plan: f.plan, partner, firmReward,
    compPlan: f.compPlan, compUntil: f.compUntil, trialUsedAt: f.trialUsedAt, holdPlan: f.holdPlan, holdUntil: f.holdUntil,
    bonusProperties: f.bonusProperties, bonusUntil: f.bonusUntil, createdAt: u.createdAt ?? null, trialSource: u.trialSource,
  });
}

/** Οι γραμμές μιας σύνοψης για έναν λογαριασμό· `null` όταν κάτι δεν διαβάστηκε. */
export async function loadWeeklyInput(db: Db, u: DigestUser, today: string, appUrl: string): Promise<WeeklyInput | null> {
  const uid = u.id;
  const year = declarationYear(today);
  const until = athensDatePlus(WEEKLY_HORIZON_DAYS, new Date(`${today}T12:00:00Z`));

  const [propsR, rentAll, rentOpen, staysR, loansR, profR, partnerR, expR, eventsR, inboxR, firmReward] = await Promise.all([
    properties.listWithError<PropRow>(db, uid, { columns: 'id,name,status_detail,rental_mode,atak,ama' }),
    rentStore.ofUserWithError<ReadyRentRow>(db, uid, 'property_id,period_year,period_month,paid'),
    rentStore.ofUserWithError<RentRow>(db, uid, 'id,property_id,tenant_id,amount,due_date,paid,period_year,period_month', { unpaid: true }),
    stayStore.ofUserWithError<ReadyStayRow>(db, uid, `property_id,${stayStore.DECLARABLE_COLUMNS}`),
    loanStore.ofUserWithError(db, uid, 'id'),
    billing.profileOutcome<PlanProfileRow & { profile_type?: string | null; legal_form?: string | null }>(db, uid, `${PLAN_COLUMNS}, profile_type, legal_form`),
    db.from('referral_partners').select('user_id').eq('user_id', uid).maybeSingle(),
    expenseStore.ledgerOfUserWithError<{ category: string | null; date: string }>(db, uid, `${year}-01-01`, 'category,date'),
    calendar.ofUserWithSeries<DeadlineEvent & Recurrable>(db, uid, today, until,
      'id,property_id,title,event_date,amount,notes,status,source,recurring,recurring_interval,recurrence_until,recurrence_count,recurrence_exdates'),
    inbound.pending(db, uid, INBOX_LIMIT),
    firmRewardFor(db, uid),
  ]);
  if (propsR.error || rentAll.error || rentOpen.error || staysR.error || loansR.error || profR.error || expR.error || eventsR.error || inboxR.error) return null;

  // ── Ο μετρητής, όπως στην αρχική ─────────────────────────────────────────
  const prof = profR.data;
  const rawForm = String(prof?.legal_form ?? '');
  const legalForm: LegalForm = LEGAL_FORMS.includes(rawForm as LegalForm) ? rawForm as LegalForm : 'individual';
  const storedType = prof?.profile_type === 'professional' ? 'professional' : 'individual';
  const plan = weeklyPlanOf(prof, !partnerR.error && !!partnerR.data, firmReward, u);
  const profileType = planAtLeast(plan, PROFESSIONAL_MIN_PLAN) ? storedType : 'individual';
  const form = dossierSeedForm(defaultBusinessMode(profileType === 'professional', legalForm), legalForm);
  const dossier = await dossierOf(db, uid, year, {
    form, books: defaultBookkeeping(form), hasRenovation: false, hasLoan: loansR.views.length > 0, ownershipChanged: false,
  });
  if (!dossier) return null;

  let mydata: boolean | undefined;
  if (MYDATA_ON) {
    const { data, error } = await db.from('mydata_consents').select('status').eq('client_id', uid).is('revoked_at', null).maybeSingle();
    mydata = error ? undefined : !!data && (data as { status?: string }).status !== 'forbidden';
  }

  const props = readyDossierProps(propsR.rows, rentAll.rows, staysR.rows, year);
  const ready = yearReady({
    year, throughMonth: throughMonthFor(year, today),
    properties: readyPropertiesOf(props, rentAll.rows, year),
    expenses: expR.rows.filter(e => String(e.date || '').slice(0, 4) === String(year)),
    mydata, docs: readyDocsOf(dossier, props),
  });

  // ── Το ενοίκιο του μήνα, ανά ακίνητο, όπως η δόση της αρχικής ────────────
  const rent: WeeklyRent[] = [];
  for (const p of propsR.rows) {
    const tap = rentDueThisMonth(rentOpen.rows.filter(r => r.property_id === p.id), today);
    if (tap) rent.push({ propertyId: p.id, propertyName: (p.name || '').trim() || (u.lang === 'en' ? 'Property' : 'Ακίνητο'), tap });
  }

  // ── Οι προθεσμίες του ημερολογίου, με τις σειρές του ─────────────────────
  const occ = reminderOccurrences(eventsR.rows, today, until);
  const deadlines = deadlineItems({
    properties: propsR.rows.map(p => ({ id: p.id, name: p.name })), events: occ.upcoming,
    tasks: [], bills: [], rent: [], from: today, to: until, lang: u.lang,
  });

  return { appUrl, lang: u.lang, today, year: { year, ready }, rent, deadlines, inbox: inboxR.rows.length };
}

/**
 * Οσοι άναψαν τη σύνοψη, από όλες τις σελίδες της ταυτοποίησης. Μια σελίδα
 * που αποτυγχάνει είναι σφάλμα, όχι «τέλος»: αλλιώς μισός κατάλογος θα
 * έμοιαζε ολόκληρος.
 */
export async function digestUsers(db: Db): Promise<{ rows: DigestUser[]; error: { message: string } | null }> {
  const raw: RawUser[] = [];
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return { rows: [], error: { message: error.message } };
    const got = data?.users ?? [];
    raw.push(...got.map(x => ({ id: x.id, email: x.email, email_confirmed_at: x.email_confirmed_at, created_at: x.created_at, user_metadata: x.user_metadata })));
    if (got.length < 1000) break;
  }
  return { rows: digestUsersOf(raw), error: null };
}

/** Οι πραγματικές εξαρτήσεις της εκτέλεσης, πάνω στον πελάτη υπηρεσίας. */
export function weeklyDeps(db: Db, appUrl: string): RunDeps {
  return {
    users: () => digestUsers(db),
    load: (u, today) => loadWeeklyInput(db, u, today, appUrl),
    enqueue: async (row) => {
      const { error } = await db.rpc('enqueue_email', {
        p_copy_id: row.copyId, p_to_email: row.email, p_to_name: row.name, p_params: row.params,
        p_category: row.category, p_dedup_key: row.dedupKey,
      });
      return { error: error ? { message: error.message } : null };
    },
  };
}
