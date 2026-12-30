import type { ObligationsEn } from '@/lib/i18n/en/app/overview';
import { fe } from '@/lib/core/format';
import { LEASE_DEADLINE, leaseDeadlineSource, leaseDeclDue, legacyTerminationSource, terminationDue } from '@/lib/calendar/leaseDeadlines';
import {
  taxEventSource, taxObligationNotes,
  TAX_EVENT_CATEGORY, type PropertyTaxProfile, type TaxObligation,
} from '@/lib/tax/greekTaxCalendar';
import { athensToday } from '@/lib/core/time';
import { nextTaxObligations, daysFrom, isClosedStatus, DEADLINE_LOOKBACK_DAYS } from '@/lib/facts/deadlines';
import type { Who } from '@/lib/accounting/dossier';
import type { StatusRow } from '@/lib/property/status';
import { declaredForLease } from './leaseFlow';

// ═══════════════════════════════════════════════════════════════════════════
// obligations.ts, οι υποχρεώσεις του ιδιοκτήτη στην Επισκόπηση.
//
// ΤΙ ΑΛΛΑΞΕ ΚΑΙ ΓΙΑΤΙ
// Εδώ ζούσαν ΔΕΥΤΕΡΑ αντίγραφα των θεσμικών προθεσμιών: «ΕΝΦΙΑ 31 Μαΐου» και
// «Ε1 30 Ιουνίου». Το Ημερολόγιο έλεγε «τέλος Μαρτίου» και «15 Ιουλίου». Ο ίδιος
// χρήστης, δύο οθόνες, δύο ημερομηνίες για τον ίδιο φόρο — και δύο εγγραφές στο
// ημερολόγιο αν πάταγε και τα δύο κουμπιά. Τα αντίγραφα ΣΒΗΣΤΗΚΑΝ: οι θεσμικές
// προθεσμίες έρχονται πλέον από το `lib/tax/greekTaxCalendar.ts`, με το ίδιο
// κλειδί γεγονότος (`tax:<id>`) που γράφει και το Ημερολόγιο.
//
// ΤΙ ΜΕΝΕΙ ΔΙΚΟ ΤΟΥ ΑΡΧΕΙΟΥ — και είναι το πολύτιμο κομμάτι
// Οι ημερομηνίες που ΔΕΝ τις ξέρει το κράτος εκ των προτέρων, γιατί βγαίνουν από
// τα δικά του δεδομένα: η προθεσμία της Δήλωσης Μίσθωσης από την ημερομηνία
// υπογραφής, η λήξη της ασφάλισης, η λήξη του μισθωτηρίου, οι συντηρήσεις.
//
// ΠΟΙΟΣ ΓΡΑΦΕΙ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ (πεδίο `source`)
// Κάθε υποχρέωση φέρει το κλειδί ταυτότητάς της στο `calendar_events.source`.
// Όπου το κλειδί είναι `null`, το γεγονός το γράφει η καρτέλα που ΚΑΤΕΧΕΙ το
// δεδομένο (Ασφάλιση, Ενοικιαστής, Απογραφή) — εδώ μόνο εμφανίζεται. Έτσι το ίδιο
// γεγονός δεν μπαίνει δύο φορές με δύο κλειδιά.
// ═══════════════════════════════════════════════════════════════════════════

export type OblCategory = 'tax' | 'financial' | 'contract' | 'tenant' | 'reminder' | 'maintenance';
export type OblTone = 'negative' | 'warning' | 'info' | 'positive';

export interface Obligation {
  id: string;
  /**
   * Το κλειδί ταυτότητας στο `calendar_events.source`, ή `null` όταν το γεγονός
   * το γράφει άλλη καρτέλα (και θα ήταν διπλότυπο αν το γράφαμε κι εμείς).
   */
  source: string | null;
  title: string;
  date: string;        // ISO (YYYY-MM-DD)
  daysUntil: number;
  tone: OblTone;
  category: OblCategory;
  note: string;
  priority: 'low' | 'medium' | 'high';
  /** Ποιος το κάνει. Ίδιο λεξιλόγιο με τον φάκελο του λογιστή (WHO_LABEL). */
  who: Who;
  /** Μόνο στις θεσμικές: πόσο σίγουρη είναι η ημερομηνία. */
  confidence?: TaxObligation['confidence'];
  /** Μόνο στις θεσμικές: η επίσημη πηγή για επιβεβαίωση. */
  officialUrl?: string;
}

/** Το ακίνητο όπως το βλέπει αυτή η μηχανή. Κληρονομεί το `StatusRow` ώστε το
 *  φορολογικό προφίλ να βγαίνει από την ΜΙΑ κατάσταση του ακινήτου
 *  (`taxProfileOf`), χωρίς δεύτερη ερμηνεία του `rental_mode`. */
export interface OblProp extends StatusRow {
  insurance_expiry?: string | null;
  insurance_company?: string | null;
  enfia?: number | null;
  pea_class?: string | null;
}
export interface OblTenant {
  /** Χρειάζεται για το κλειδί που ΗΔΗ χρησιμοποιεί ο συγχρονισμός της μίσθωσης. */
  id?: string | null;
  lease_start?: string | null;
  lease_end?: string | null;
  monthly_rent?: number | null;
  /** Πότε έφυγε ο μισθωτής. Πριν από τη λήξη σημαίνει λύση που δηλώνεται. */
  move_out_date?: string | null;
}
export interface OblMaint {
  task: string;
  item_name?: string | null;
  next_due: string;
  est_cost?: number | null;
}

// ΗΜΕΡΕΣ ΣΤΗΝ ΕΛΛΑΔΑ, ΟΧΙ ΩΡΕΣ ΤΟΥ ΠΕΡΙΗΓΗΤΗ. Εδώ ζούσαν δύο αναγνώσεις
// ημερομηνίας στην ίδια συνάρτηση: οι θεσμικές ως τοπικά μεσάνυχτα, η ασφάλιση,
// η μίσθωση και οι συντηρήσεις ως μεσάνυχτα UTC και η απόσταση με `ceil` πάνω
// σε ώρες. Ασφάλιση που έληγε σήμερα, ιδωμένη στη 01:00, έγραφε «αύριο». Τώρα
// το σήμερα είναι το `athensToday` και οι ημέρες ημερολογιακές (lib/facts/deadlines).
const dayOf = (v: string | null | undefined): string => {
  const s = String(v ?? '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
};

function tone(days: number): OblTone {
  if (days < 0) return 'negative';
  if (days <= 30) return 'warning';
  if (days <= 90) return 'info';
  return 'positive';
}

/** Πόσο πίσω κοιτάμε: ο ίδιος αριθμός με τη Νόα (lib/facts/deadlines). */
const LOOKBACK_DAYS = DEADLINE_LOOKBACK_DAYS;

/**
 * Σήματα «έγινε ήδη», για υποχρεώσεις που ΚΛΕΙΝΟΥΝ.
 *
 * ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Η «Δήλωση Πληροφοριακών Στοιχείων Μίσθωσης» εμφανιζόταν για
 * ενενήντα μέρες γύρω από την προθεσμία, ΑΣΧΕΤΑ με το αν υποβλήθηκε — και
 * υποβάλλεται μία φορά. Ο ιδιοκτήτης που την είχε ήδη καταγράψει, με αριθμό
 * δήλωσης, έβλεπε την ίδια «υψηλής προτεραιότητας» εκκρεμότητα κάθε πρωί. Μια
 * λίστα που δεν αδειάζει παύει να διαβάζεται και τότε χάνεται και η επόμενη
 * που είναι αληθινή.
 */
export interface OblDone {
  /**
   * Πότε καταγράφηκε η υποβολή της δήλωσης μίσθωσης (ISO), ή `null`.
   * Πηγή: το `activity_log`, action `lease_declaration_submitted`.
   */
  leaseDeclaredAt?: string | null;
  /** Για ποιον ενοικιαστή και ποια έναρξη γράφτηκε (metadata της ίδιας γραμμής). */
  leaseDeclTenantId?: string | null;
  leaseDeclLeaseStart?: string | null;
  /**
   * Οι θεσμικές προθεσμίες (`tax:<id>`) που έκλεισαν στο Ημερολόγιο ή στις
   * Εκκρεμότητες (`closedTaxRefs`). Η δόση που σημείωσες πληρωμένη εκεί δεν
   * ξαναεμφανίζεται εδώ· στη θέση της έρχεται η επόμενη.
   */
  closedTaxRefs?: ReadonlySet<string>;
  /**
   * Η ημερομηνία της δήλωσης νέας μίσθωσης που έκλεισε στο ημερολόγιο, ανά πηγή
   * (`closedLeaseDecls`). Με ημερομηνία, γιατί ο ίδιος μισθωτής που ανανεώνει
   * θέλει νέα δήλωση: το κλείσιμο της προηγούμενης δεν την κλείνει.
   */
  closedLeaseDecls?: ReadonlyMap<string, string>;
}

/** Οι δηλώσεις νέας μίσθωσης που έκλεισαν στο ημερολόγιο: πηγή και ημερομηνία. */
export function closedLeaseDecls(
  rows: readonly { source?: string | null; status?: string | null; event_date?: string | null }[],
): Map<string, string> {
  const out = new Map<string, string>();
  for (const r of rows) {
    const src = String(r.source ?? ''), d = dayOf(r.event_date);
    if (d && src.endsWith(':lease_decl') && isClosedStatus(r.status) && d > (out.get(src) ?? '')) out.set(src, d);
  }
  return out;
}

export function computeObligations(
  prop: OblProp,
  tenant: OblTenant | null,
  maint: OblMaint[] = [],
  now = new Date(),
  profile: PropertyTaxProfile = 'owner',
  done: OblDone = {},
  /** Οι μισθωτές που έφυγαν από το ακίνητο. Ο τρέχων δεν έχει ημερομηνία αποχώρησης. */
  leavers: readonly OblTenant[] = [],
  /**
   * Το αγγλικό λεξικό (lib/i18n/en/app/overview.ts), ΜΟΝΟ για ό,τι διαβάζεται στην
   * οθόνη. Ο,τι γράφεται στο ημερολόγιο ή φεύγει σε αρχείο το υπολογίζει η κλήση
   * χωρίς αυτό: τα αποθηκευμένα γεγονότα μένουν ελληνικά.
   */
  W?: ObligationsEn,
): Obligation[] {
  const out: Obligation[] = [];
  const todayISO = athensToday(now);
  const push = (o: Omit<Obligation, 'daysUntil' | 'tone'>) => {
    const du = daysFrom(todayISO, o.date);
    if (du == null) return;
    out.push({ ...o, daysUntil: du, tone: tone(du) });
  };

  // ── ΘΕΣΜΙΚΕΣ: ΜΙΑ ΠΗΓΗ, ΤΟ greekTaxCalendar ──────────────────────────────
  // Ποια προθεσμία κάθε είδους φαίνεται (η επόμενη ανοιχτή, περασμένη μόνο όταν
  // δεν έχει επόμενη, οι ενδιάμεσες δόσεις ΕΝΦΙΑ ποτέ περασμένες, οι κλειστές
  // ποτέ) το αποφασίζει το `nextTaxObligations`, το ίδιο που διαβάζει η Νόα.
  for (const t of nextTaxObligations(todayISO, profile, done.closedTaxRefs, LOOKBACK_DAYS)) {
    // Το μόνο που προσθέτουμε στο κείμενο είναι ΔΙΚΟ ΤΟΥ δεδομένο: ο ΕΝΦΙΑ που
    // έχει καταχωρήσει ο ίδιος. Καμία εκτίμηση, κανένα δικό μας νούμερο.
    const own = (t.kind.startsWith('enfia') && prop.enfia)
      ? ` Ο ΕΝΦΙΑ που έχεις καταχωρήσει: ${fe(prop.enfia)} τον χρόνο.`
      : '';
    push({
      id: t.id, source: taxEventSource(t.id), title: W ? W.taxTitle(t) : t.title, date: t.date,
      category: 'tax', note: W ? (t.kind.startsWith('enfia') && prop.enfia ? W.enfiaOwn(Number(prop.enfia)) : '') : taxObligationNotes(t) + own,
      priority: t.confidence === 'statutory' ? 'high' : 'medium',
      who: t.who, confidence: t.confidence, officialUrl: t.official_url,
    });
  }

  // ── CROSS-TAB: Ασφάλιση (από Ρυθμίσεις) ───────────────────────────────
  // `source: null` — το γεγονός το γράφει η καρτέλα Ασφάλισης, από το ίδιο πεδίο
  // `insurance_expiry`. Δεύτερη εγγραφή εδώ θα ήταν διπλότυπο, όχι πληροφορία.
  if (dayOf(prop.insurance_expiry)) {
    const d = dayOf(prop.insurance_expiry);
    push({
      id: 'insurance', source: null, date: d, category: 'contract', priority: 'medium', who: 'owner',
      title: `Λήξη ασφάλισης${prop.insurance_company ? `, ${prop.insurance_company}` : ''}`,
      note: 'Ανανέωσε το ασφαλιστήριο πριν τη λήξη για να μη μείνει ακάλυπτο το ακίνητο.',
      ...W?.insurance(prop.insurance_company ?? null),
    });
  }

  // ── CROSS-TAB: Μίσθωση (από Ενοικιαστή) ───────────────────────────────
  // Το κλειδί είναι ΤΟ ΙΔΙΟ που χρησιμοποιεί ο συγχρονισμός της μίσθωσης
  // (`tenant:<id>:lease_end`, TabTenantHelpers). Ίδια ημερομηνία, ένα γεγονός.
  if (dayOf(tenant?.lease_end)) {
    const d = dayOf(tenant?.lease_end);
    push({
      id: 'lease_end', source: tenant?.id ? `tenant:${tenant.id}:lease_end` : null,
      date: d, category: 'contract', priority: 'high', who: 'owner',
      title: 'Λήξη σύμβασης μίσθωσης',
      note: 'Ξεκίνα συζήτηση ανανέωσης ή αναπροσαρμογής ενοικίου περίπου δύο μήνες πριν.',
      ...W?.leaseEnd,
    });
  }
  // Δήλωση μίσθωσης στην ΑΑΔΕ — Η ΔΙΚΗ ΜΑΣ ημερομηνία, από τη δική του υπογραφή.
  //
  // ΚΑΙ ΣΒΗΝΕΙ ΟΤΑΝ ΓΙΝΕΙ. Η σύγκριση είναι με το `lease_start` και όχι με το
  // «υπάρχει καταγραφή»: κάθε ΝΕΑ μίσθωση θέλει ΝΕΑ δήλωση, οπότε καταγραφή
  // παλαιότερη από την έναρξη αφορά τον προηγούμενο μισθωτή και δεν κλείνει
  // τίποτα. Ημερομηνία που δεν διαβάζεται δεν κλείνει επίσης τίποτα.
  // Ο κανόνας ζει στο leaseFlow.ts, κοινός με τη Δήλωση μίσθωσης.
  // Με το αναγνωριστικό του ενοικιαστή, ώστε δήλωση που υποβλήθηκε στην
  // υπογραφή (πριν την έναρξη) να κλείνει την υπενθύμιση κι εδώ.
  const declaredForThisLease = declaredForLease(
    done.leaseDeclaredAt ? { at: done.leaseDeclaredAt, tenantId: done.leaseDeclTenantId, leaseStart: done.leaseDeclLeaseStart } : null,
    { tenantId: tenant?.id, leaseStart: tenant?.lease_start });
  const declSource = tenant?.id ? leaseDeadlineSource(tenant.id, 'lease_decl') : 'obligations:lease_decl';
  const closedInCalendar = (done.closedLeaseDecls?.get(declSource) ?? '') >= (dayOf(tenant?.lease_start) || '9');
  if (tenant && !declaredForThisLease && !closedInCalendar) {
    const deadline = leaseDeclDue(tenant);
    if (deadline) {
      // ΜΙΑ πηγή αλήθειας με τη μηχανή της δήλωσης (lib/tax/leaseDeclaration):
      // τέλος του ΕΠΟΜΕΝΟΥ μήνα από την έναρξη — όχι «ίδια μέρα επόμενου μήνα»,
      // που έδειχνε προθεσμία έως και δύο εβδομάδες νωρίτερα από την πραγματική.
      const du = daysFrom(todayISO, deadline) ?? 0;
      // Δείξ' το μόνο αν είναι πρόσφατη έναρξη ή επικείμενη προθεσμία.
      if (du >= -30 && du <= 60) push({
        id: 'lease_decl', source: declSource, date: deadline,
        category: 'contract', priority: 'high', who: 'owner',
        ...LEASE_DEADLINE.lease_decl,
        ...W?.leaseDecl,
      });
    }
  }

  // ── ΛΥΣΗ ΜΙΣΘΩΣΗΣ ΠΡΙΝ ΤΗ ΛΗΞΗ ─────────────────────────────────────────
  // ΤΟ ΚΕΝΟ. Η πρόωρη λύση δηλώνεται στην ΑΑΔΕ όπως η έναρξη, ως το τέλος του
  // επόμενου μήνα από τη μεταβολή (το λέει και η Φροντίδα μισθωτή). Καμία
  // υπενθύμιση δεν το ζητούσε: ο μισθωτής έφευγε, η μίσθωση έμενε ενεργή στο
  // myAADE ως τη συμβατική λήξη και το Ε2 της επόμενης χρονιάς έβγαινε με
  // μισθώματα που κανείς δεν πλήρωσε.
  //
  // Ο ΤΡΕΧΩΝ ΜΙΣΘΩΤΗΣ ΔΕΝ ΕΧΕΙ ΑΠΟΧΩΡΗΣΗ (lib/data/tenants.ts, `hasLeft`), οπότε
  // ο καλών περνά όσους έφυγαν χωριστά. Η προθεσμία βγαίνει από την ίδια
  // `declarationDeadline` με τη δήλωση έναρξης.
  const seenLeaver = new Set<string>();
  for (const t of [tenant, ...leavers]) {
    const deadline = t ? terminationDue(t) : null;
    if (!t || !deadline) continue;
    const key = t.id || `${dayOf(t.move_out_date)}:${dayOf(t.lease_end)}`;
    if (seenLeaver.has(key)) continue;
    seenLeaver.add(key);
    // Κλειστή στο ημερολόγιο ή με το «Έγινε»: δεν ξαναζητείται.
    const source = t.id ? leaseDeadlineSource(t.id, 'lease_termination') : 'obligations:lease_termination';
    if (done.closedTaxRefs?.has(source) || (t.id && done.closedTaxRefs?.has(legacyTerminationSource(t.id)))) continue;
    const du = daysFrom(todayISO, deadline) ?? 0;
    if (du < -30 || du > 60) continue;
    push({
      id: t.id ? `lease_termination:${t.id}` : 'lease_termination',
      source, date: deadline, category: 'contract', priority: 'high', who: 'owner',
      ...LEASE_DEADLINE.lease_termination,
      ...W?.leaseTermination,
    });
  }

  // ── CROSS-TAB: Συντήρηση εξοπλισμού (από Απογραφή) ────────────────────
  // Μόνο ό,τι είναι σε καθυστέρηση ή επίκειται (≤60 ημ.) — για να μη γεμίζει το
  // panel. `source: null`: η Απογραφή γράφει η ίδια τις συντηρήσεις στο ημερολόγιο.
  maint.forEach((m, idx) => {
    const d = dayOf(m.next_due);
    if (!d) return;
    const du = daysFrom(todayISO, d) ?? 0;
    if (du > 60) return;
    push({
      id: `maint_${idx}`, source: null, date: d, category: 'maintenance', who: 'owner',
      title: `Συντήρηση, ${m.task}${m.item_name ? `, ${m.item_name}` : ''}`,
      note: m.est_cost ? `Προγραμματισμένη εργασία συντήρησης εξοπλισμού. Εκτιμώμενο κόστος ${fe(m.est_cost)}.` : 'Προγραμματισμένη εργασία συντήρησης εξοπλισμού.',
      priority: du < 0 ? 'high' : 'medium',
      ...W?.maintenance(m.task, m.item_name ?? null, m.est_cost ?? null),
    });
  });

  return out.filter(o => o.daysUntil >= -LOOKBACK_DAYS).sort((a, b) => a.date.localeCompare(b.date));
}

// Χαρτογράφηση σε κατηγορία calendar_events (για εγγραφή cross-tab στο Ημερολόγιο).
// Οι φορολογικές προθεσμίες έχουν ΔΙΚΗ ΤΟΥΣ κατηγορία — δεν είναι «συμβόλαια» και
// δεν κρύβονται μέσα στα «οικονομικά», ώστε το φίλτρο του ημερολογίου να μπορεί να
// τις απομονώσει.
export const oblToCalendarCategory = (c: OblCategory): string =>
  c === 'tax' ? TAX_EVENT_CATEGORY
    : c === 'financial' ? 'financial'
    : c === 'tenant' ? 'tenant'
    : c === 'contract' ? 'contract'
    : c === 'maintenance' ? 'maintenance'
    : 'reminder';

/** Οι υποχρεώσεις που γράφει ΑΥΤΗ η οθόνη στο ημερολόγιο (οι υπόλοιπες ανήκουν
 *  στην καρτέλα που κατέχει το δεδομένο). Μία λίστα, ώστε το κουμπί, ο έλεγχος
 *  «προστέθηκε;» και η αφαίρεση να μιλούν για τα ΙΔΙΑ γεγονότα. */
// ΓΙΑΤΙ Η ΕΠΙΣΤΡΟΦΗ ΕΙΝΑΙ ΣΤΕΝΕΜΕΝΗ ΚΑΙ ΟΧΙ ΣΚΕΤΟ `Obligation[]`
// Το type predicate του filter στενεύει σωστά, αλλά μια δηλωμένη επιστροφή
// `Obligation[]` το ΣΒΗΝΕΙ: ο καλών ξαναέβλεπε `source: string | null` και το
// `.map(o => o.source)` έδινε πίνακα με πιθανά null — ακριβώς εκεί που το
// χρησιμοποιούμε ως κλειδί ταυτότητας στο ερώτημα του ημερολογίου.
export const calendarWritable = (
  obls: readonly Obligation[],
): (Obligation & { source: string })[] =>
  obls.filter((o): o is Obligation & { source: string } => !!o.source);
