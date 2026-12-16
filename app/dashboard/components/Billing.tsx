'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΣΥΝΔΡΟΜΗ ΚΑΙ ΣΤΟΙΧΕΙΑ ΤΙΜΟΛΟΓΗΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΠΟΙΟΣ ΠΟΥΛΑΕΙ, ΔΕΝ ΓΡΑΦΕΤΑΙ ΕΔΩ. Ο έμπορος είναι merchant of record: πουλά
// τη συνδρομή στο δικό του όνομα, εκδίδει το παραστατικό και αποδίδει τον ΦΠΑ
// (lib/billing/invoicing.ts). Εμείς παρέχουμε την Υπηρεσία. Η πρόταση έρχεται
// από τον διακομιστή (`billingWords().chargingToday`), ίδια με εκείνη των
// Ορων και της Πολιτικής απορρήτου, ώστε να μην αποκλίνει από το ταμείο.
//
// ΤΙ ΚΑΝΕΙ Η ΟΘΟΝΗ ΚΑΙ ΤΙ ΔΕΝ ΚΑΝΕΙ. Κρατά τα στοιχεία τιμολόγησης, δείχνει
// την κατάσταση της συνδρομής όπως την ξέρει ο πάροχος και ανοίγει δύο πόρτες
// του: το ταμείο για όποιον δεν έχει συνδρομή και τη διαχείριση συνδρομής για
// όποιον έχει. ΔΕΝ αγγίζει ποτέ το πακέτο: το `plan` γράφεται μόνο από τον
// webhook, με ρόλο υπηρεσίας, αφού η πληρωμή έχει γίνει.
//
// ΚΑΙ ΔΕΝ ΥΠΟΣΧΕΤΑΙ ΚΟΥΜΠΙ ΠΟΥ ΔΕΝ ΥΠΑΡΧΕΙ. Οσο δεν έχει ρυθμιστεί ο πάροχος,
// η κάρτα το λέει καθαρά αντί να δείχνει απενεργοποιημένο κουμπί.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useState, type ReactNode } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as properties from '@/lib/data/properties';
// Το προφίλ χρέωσης έχει ένα σπίτι: lib/data/billing.
import * as billing from '@/lib/data/billing';
import { nameDaysLeft, nameLockedError, NAME_LOCK_DAYS, NAME_LOCKED_TEXT } from './nameLock';
import { TextInput, CustomSelect, FIELD_LABEL_ROW } from './UIComponents';
import { T, TT, Btn, LinkBtn, InfoBanner, Card, SecHdr, Chip, Segmented, fixedCols, fe, fd, Skeleton } from '@/components/Theme';
import { PLANS, PLAN_ORDER, SOLD_PAID_PLANS, normalizePlan, annualPerMonth, type PlanId, type BillingCycle } from '@/lib/billing/plans';
// Η ΦΑΣΗ ΤΗΣ ΣΥΝΔΡΟΜΗΣ ΔΕΝ ΚΡΙΝΕΤΑΙ ΕΔΩ. Οι καταστάσεις τις ονομάζει ο
// έμπορος και τις γράφει ο webhook· η οθόνη τις διαβάζει από την ίδια πηγή.
import { subPhase, cardState, pastDueUntil } from '@/lib/billing/subscription';
import { useBillingWords, fillWords } from './useBillingWords';
import { ALLOWED_PLANS, planFromParam, cycleFromParam, type ProfileType } from '@/lib/billing/entitlements';
import { SegmentControl } from './UIComponents';
import { notifyError, notifyOk } from '@/components/Toast';
import { ALL_COUNTRIES, isEuCountry, isReverseCharge } from '@/lib/billing/invoiceProfile';
import { determineVat, vatTreatmentLabel } from '@/lib/billing/invoicing';
import { isReferralCode } from '@/lib/referral/referral';
import { doorErrorMessage, testerErrorMessage, serverReason, type ErrorBody } from '@/lib/billing/billingErrors';
import { WITHDRAWAL_DAYS, WITHDRAWAL_LABEL, WITHDRAWAL_PATH } from '@/lib/legal/withdrawalLabels';
import { useAppEn } from '@/lib/i18n/appEn';

interface BillingData {
  doc_type: string; full_name: string; company_name: string; afm: string; doy: string;
  profession: string; address: string; city: string; postal_code: string; country: string;
  vat_number: string; phone: string; plan: string; billing_cycle: string;
  /** Ο τύπος προφίλ κρίνει ΠΟΙΟ πακέτο αγοράζεται. */
  profile_type: string;
  /** Ο,τι ξέρει ο πάροχος για τη συνδρομή. Διαβάζεται, δεν γράφεται από εδώ. */
  subscription_status: string; mor_renews_at: string; mor_ends_at: string;
  /** Η πρώτη αποτυχημένη χρέωση· πότε και γιατί έκλεισε η πρόσβαση (webhook). */
  mor_past_due_at: string; mor_revoked_at: string; mor_revoked_reason: string;
  /** Η συνδρομή στον έμπορο. Η ΥΠΑΡΞΗ της κρίνει αν υπάρχει πύλη διαχείρισης. */
  mor_subscription_id: string;
  /** Ο λογαριασμός δοκιμαστή. Οσο υπάρχει, δεν υπάρχει τίποτα να αγοραστεί. */
  tester_since: string;
  /** Υποβάθμιση που περιμένει την ανανέωση: τι κρατιέται και ως πότε. */
  hold_plan: string; hold_until: string;
}
/** Πεδία που δεν ζητούνται πια: σε κάθε αποθήκευση γράφονται κενά. */
const RETIRED_FIELDS = { doy: null, profession: null, address: null, city: null, postal_code: null } as const;

const INIT: BillingData = {
  doc_type: 'receipt', full_name: '', company_name: '', afm: '', doy: '', profession: '',
  address: '', city: '', postal_code: '', country: 'GR', vat_number: '', phone: '', plan: 'free', billing_cycle: 'monthly',
  profile_type: 'individual', subscription_status: '', mor_renews_at: '', mor_ends_at: '',
  mor_past_due_at: '', mor_revoked_at: '', mor_revoked_reason: '',
  mor_subscription_id: '', tester_since: '', hold_plan: '', hold_until: '',
};

/**
 * Η ΣΥΝΔΡΟΜΗ ΚΑΙ Η ΥΠΑΝΑΧΩΡΗΣΗ ΣΤΑ ΑΓΓΛΙΚΑ ΜΙΛΟΥΝ ΜΟΝΟ ΜΕ ΤΙΣ ΛΕΞΕΙΣ ΤΟΥ
 * lib/legal/billingWords.ts (φάση 14), που φτάνουν από το /api/billing/words.
 * Ωσπου να φτάσουν, ή αν δεν φτάσουν, η κάρτα μένει ελληνική και το λέει: καμία
 * φράση χρέωσης δεν γράφεται στην οθόνη. Στα ελληνικά δεν προσθέτει τίποτα.
 */
function InGreek({ note, children }: { note?: string; children: ReactNode }) {
  if (!note) return <>{children}</>;
  return (
    <div>
      <p lang="en" style={{ ...TT.caption, margin: `0 0 ${T.sp.sm}px` }}>{note}</p>
      <div lang="el">{children}</div>
    </div>
  );
}

export default function Billing({ userId, wantPlan = null, wantCycle = null, onPlanChanged, refreshKey = 0 }: {
  userId: string;
  /**
   * Το πακέτο άλλαξε στον διακομιστή (δοκιμαστής, αλλαγή πακέτου). Ο γονέας
   * ξαναδιαβάζει το δικό του αντίγραφο: χωρίς αυτό, η κάρτα έδειχνε το νέο
   * πακέτο και οι καρτέλες, η σύγκριση και το όριο ακινήτων το παλιό ως την
   * επόμενη ανανέωση (έλεγχος 12.11.2026, εύρημα 5).
   */
  onPlanChanged?: () => void;
  /** Αλλάζει όταν ο γονέας ξέρει ότι το προφίλ άλλαξε (π.χ. επιστροφή από το ταμείο). */
  refreshKey?: number;
  /** Το πακέτο που διάλεξε ο χρήστης στη σύγκριση από πάνω. */
  wantPlan?: PlanId | null;
  /** Ο κύκλος που είχε η σύγκριση τη στιγμή της επιλογής. */
  wantCycle?: BillingCycle | null;
}) {
  const BL = useAppEn('billing');
  // Στα αγγλικά οι λέξεις της χρέωσης έρχονται από το billingWords (/api/billing/words?lang=en).
  const words = useBillingWords();
  const WD = BL ? words?.screens?.withdrawal ?? null : null;
  const supabase = createClient();
  const [d, setD] = useState<BillingData>(INIT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  /** false, ή το κείμενο του σφάλματος (το κλείδωμα ονόματος έχει δικό του). */
  const [saveErr, setSaveErr] = useState<string | false>(false);
  const [prefilled, setPrefilled] = useState(false);
  // ΤΟ ΟΝΟΜΑ ΚΛΕΙΔΩΝΕΙ ΚΑΙ ΕΔΩ (nameLock.ts). Ως τις 10/11/2026 αυτή η φόρμα το
  // άλλαζε ελεύθερα, παρότι ο Λογαριασμός και η σελίδα trust λένε «μία φορά τον μήνα».
  const [nameLockDays, setNameLockDays] = useState(0);
  /** Το όνομα όπως είναι αποθηκευμένο: αλλαγή του από μη κενό ξεκινά το κλείδωμα. */
  const [savedName, setSavedName] = useState('');
  // Ζωντανή χρέωση; Το λέει ο ίδιος έλεγχος που δείχνει το κουμπί του ταμείου.
  const [billingLive, setBillingLive] = useState<boolean | null>(null);
  const set = (k: keyof BillingData, v: string) => setD(p => ({ ...p, [k]: v }));
  // Η κάρτα ξαναδιαβάζει το προφίλ όταν κάτι το άλλαξε στον διακομιστή — η
  // αλλαγή πακέτου δοκιμαστή γράφεται με ρόλο υπηρεσίας, οπότε η οθόνη δεν
  // μπορεί να τη μαντέψει.
  const [reloads, setReloads] = useState(0);
  const reload = () => { setReloads(n => n + 1); onPlanChanged?.(); };

  // ── Η ΕΠΙΛΟΓΗ ΤΗΣ ΕΓΓΡΑΦΗΣ ΕΠΙΖΕΙ ΤΗΣ ΕΓΚΑΤΑΛΕΙΨΗΣ ΤΟΥ ΤΑΜΕΙΟΥ ────────
  // Πακέτο και κύκλος διαλέγονται στον τιμοκατάλογο και γράφονται στο προφίλ
  // με την εγγραφή. Οποιος όμως έκλεισε το ταμείο για να το ξανασκεφτεί
  // έβρισκε εδώ το ΦΘΗΝΟΤΕΡΟ πακέτο, μηνιαίο: η κάρτα δεν θυμόταν τίποτα και
  // η επιλογή του έπρεπε να ξαναγίνει από την αρχή. Δείχνεται μόνο όσο δεν
  // υπάρχει συνδρομή — ό,τι πληρώνεται ήδη είναι ισχυρότερο από μια επιθυμία.
  const [wishPlan, setWishPlan] = useState<PlanId | null>(null);
  const [wishCycle, setWishCycle] = useState<BillingCycle>('annual');

  useEffect(() => {
    (async () => {
      const [data, { data: u }] = await Promise.all([
        billing.profile<Partial<BillingData>>(supabase, userId, '*'),
        supabase.auth.getUser(),
      ]);
      const meta = (u.user?.user_metadata as Record<string, string> | undefined) || {};
      setWishPlan(planFromParam(meta.chosen_plan));
      setWishCycle(cycleFromParam(meta.chosen_cycle));
      const base: BillingData = { ...INIT, ...(data || {}) };
      const changedAt = (data as { full_name_changed_at?: string | null } | null)?.full_name_changed_at;
      setNameLockDays(nameDaysLeft(changedAt, Date.now()));
      setSavedName(String(data?.full_name || '').trim());

      // Έξυπνη προσυμπλήρωση: αντλούμε ό,τι ήδη ξέρουμε από το ακίνητο και τις
      // ρυθμίσεις του, ώστε ο χρήστης να μη βρίσκει άδεια φόρμα (αλλιώς δεν τη
      // συμπληρώνει ποτέ). Γεμίζουμε ΜΟΝΟ τα κενά· δεν πατάμε ό,τι υπάρχει ήδη.
      let did = false;
      const fill = (k: keyof BillingData, v?: string | null) => {
        if (!String(base[k] || '').trim() && v && String(v).trim()) { base[k] = String(v).trim(); did = true; }
      };
      try {
        const prop = (await properties.list<{ id: string }>(
          supabase, userId, { columns: 'id', orderBy: 'created_at' }))[0] || null;
        let ps: { owner_name?: string; owner_afm?: string; owner_phone?: string } | null = null;
        if (prop?.id) {
          const { data: s } = await supabase
            .from('property_settings').select('owner_name, owner_afm, owner_phone')
            .eq('property_id', prop.id).maybeSingle();
          ps = s;
        }
        fill('full_name', meta.full_name || ps?.owner_name);
        fill('afm', ps?.owner_afm);
        fill('phone', ps?.owner_phone);
      } catch { /* σιωπηλά: η προσυμπλήρωση είναι bonus, δεν μπλοκάρει */ }
      fill('full_name', meta.full_name);

      setD(base);
      setPrefilled(did);
      setLoading(false);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, reloads, refreshKey]);

  const save = async () => {
    setSaving(true); setSaved(false); setSaveErr(false);
    // Το πλάνο και ο κύκλος χρέωσης ορίζονται ΜΟΝΟ από τη χρέωση, όχι από τον
    // πελάτη· το στρώμα τα αφαιρεί από κάθε εγγραφή, για όλες τις οθόνες.
    //
    // ΤΑ ΠΕΔΙΑ ΠΟΥ ΕΦΥΓΑΝ ΑΠΟ ΤΗ ΦΟΡΜΑ ΔΕΝ ΞΑΝΑΓΡΑΦΟΝΤΑΙ ΚΡΥΦΑ. Η φόρμα στέλνει
    // ολόκληρο το προφίλ που διάβασε· χωρίς αυτή τη γραμμή, ΔΟΥ, δραστηριότητα
    // και διεύθυνση που ο χρήστης δεν βλέπει πια θα ξαναγράφονταν σε κάθε
    // αποθήκευση. Τώρα σβήνουν την επόμενη φορά που αποθηκεύει (ελαχιστοποίηση,
    // άρθρο 5§1 στοιχείο γ΄ GDPR). Οι στήλες μένουν· κανείς άλλος δεν τις διαβάζει.
    const { error } = await billing.save(supabase, userId, { ...d, ...RETIRED_FIELDS } as billing.BillingPatch);
    setSaving(false);
    if (!error) {
      setSaved(true); setTimeout(() => setSaved(false), 2500);
      // Ίδιος κανόνας με τη βάση (lock_full_name_change): αλλαγή από μη κενό κλειδώνει.
      const now = String(d.full_name || '').trim();
      if (savedName && now !== savedName) setNameLockDays(NAME_LOCK_DAYS);
      setSavedName(now);
    }
    else setSaveErr(nameLockedError(error) ? NAME_LOCKED_TEXT : (BL ? BL.notSavedTryAgain : 'Δεν αποθηκεύτηκε. Δοκίμασε ξανά.'));
  };

  if (loading) return <Skeleton rows={4} h={44} r={T.radius.inner} style={{ padding: T.sp.lg }} label={BL ? BL.loading : undefined} />;
  const isInvoice = d.doc_type === 'invoice';
  const country = (d.country || 'GR').toUpperCase();
  const isGr = country === 'GR';
  const reverseCharge = isReverseCharge(d);
  const vatLabel = isEuCountry(country) ? 'VAT (VIES)' : (BL ? BL.taxRegistry : 'Φορολογικό μητρώο');
  const vatSummary = BL ? BL.vat(determineVat(d)) : vatTreatmentLabel(determineVat(d));

  return (
    <div>
      {/* ═══ Η ΣΥΝΔΡΟΜΗ ΠΡΩΤΗ, ΓΙΑΤΙ ΓΙ' ΑΥΤΗΝ ΑΝΟΙΓΕΙ ΚΑΝΕΙΣ ΤΗΝ ΟΘΟΝΗ ════════
          ΗΤΑΝ ΔΕΥΤΕΡΗ, ΚΑΤΩ ΑΠΟ ΜΙΑ ΦΟΡΜΑ ΕΝΤΕΚΑ ΠΕΔΙΩΝ. Μετρημένο στα 375: τα
          «Στοιχεία τιμολόγησης» έπιαναν 760 εικονοστοιχεία και η «Συνδρομή»
          ξεκινούσε στα 790 — δηλαδή το πρώτο ευρώ της οθόνης φαινόταν στα 1.029,
          μιάμιση οθόνη κάτω. Η καρτέλα λέγεται «Συνδρομή» στο μενού και ο λόγος
          που την ανοίγει κανείς είναι ένας: τι πληρώνω και τι αλλάζει αν αλλάξω
          πακέτο. Η φόρμα τιμολόγησης συμπληρώνεται ΜΙΑ φορά στη ζωή του
          λογαριασμού· δεν δικαιούται να στέκεται μπροστά σε κάθε επίσκεψη.

          ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΠΡΟΑΠΑΙΤΟΥΜΕΝΟ. Το ταμείο δεν ζει σε αυτή τη σελίδα: ο
          διακομιστής βγάζει σύνδεσμο μιας χρήσης προς τον έμπορο, που ζητά ο
          ίδιος ό,τι του λείπει. Η σειρά δεν ήταν ροή — ήταν συνήθεια. */}
      <InGreek note={words?.screens ? undefined : BL?.billingGreek}><Subscription d={d} wantPlan={wantPlan} wantCycle={wantCycle} wishPlan={wishPlan} wishCycle={wishCycle} onChanged={reload} onLive={setBillingLive} /></InGreek>

      {/* ═══ Η ΥΠΑΝΑΧΩΡΗΣΗ ΕΙΝΑΙ ΠΑΝΤΑ ΕΔΩ, ΟΧΙ ΜΟΝΟ ΟΣΟ ΤΡΕΧΕΙ ΣΥΝΔΡΟΜΗ ═══════════
          Το άρθ. 11α της Οδηγίας 2011/83/ΕΕ (Οδηγία (ΕΕ) 2023/2673· άρθ. 3ζα
          ν. 2251/1994) θέλει λειτουργία με την ένδειξη «Υπαναχώρηση από τη
          σύμβαση εδώ», εμφανή σε όλη την προθεσμία. Ζούσε μόνο ως email στους
          Όρους. Ο σύνδεσμος οδηγεί στη σελίδα της λειτουργίας, που ανοίγει και
          χωρίς σύνδεση και εδώ έρχεται συμπληρωμένη (lib/legal/withdrawal.ts).
          Χωρίς όρο εμφάνισης: η οθόνη δεν ξέρει την ημερομηνία αγοράς και ένα
          κουμπί που χάνεται τη λάθος μέρα είναι χειρότερο από ένα που μένει. */}
      <InGreek note={words?.screens ? undefined : BL?.withdrawalGreek}>
      <Card>
        <SecHdr label={WD ? WD.title : 'Υπαναχώρηση'} />
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.55, marginTop: -6, marginBottom: 12 }}>
          {WD ? fillWords(WD.text, { days: WITHDRAWAL_DAYS }) : <>Ως καταναλωτής υπαναχωρείς από τη σύμβαση μέσα σε {WITHDRAWAL_DAYS} ημέρες από τη σύναψή της, χωρίς αιτιολογία. Βλέπεις τη δήλωση πριν την επιβεβαιώσεις και λαμβάνεις αποδεικτικό στο email σου.</>}
        </div>
        <Btn variant="secondary" href={BL ? '/en/withdrawal' : WITHDRAWAL_PATH}>{WD ? WD.label : WITHDRAWAL_LABEL}</Btn>
      </Card>
      </InGreek>

      {/* ΧΩΡΙΣ ΤΑΜΕΙΟ, ΧΩΡΙΣ ΦΟΡΜΑ. Η οθόνη ζητούσε ΑΦΜ, ΔΟΥ, διεύθυνση και
          τηλέφωνο «για να μη σου ζητηθεί τίποτα στην ενεργοποίηση», ενώ το
          ταμείο δεν τα διαβάζει και το παραστατικό το εκδίδει ο έμπορος.
          Δεδομένα που μαζεύονται χωρίς χρήση παραβιάζουν την ελαχιστοποίηση
          του άρθρου 5§1 στοιχείο γ΄ GDPR. Η φόρμα εμφανίζεται μόνο με ζωντανή
          χρέωση.

          ΚΑΙ ΜΕ ΖΩΝΤΑΝΗ ΧΡΕΩΣΗ ΤΟ ΤΑΜΕΙΟ ΔΕΝ ΤΗ ΔΙΑΒΑΖΕΙ. Στον έμπορο φεύγει
          μόνο το email (lib/billing/merchant/creem.ts) και τα στοιχεία του
          παραστατικού τα δίνει ο πελάτης στο ταμείο του. Η κάρτα έλεγε «για
          σωστό τιμολόγιο, συμπλήρωσε ακόμη…» και ζητούσε ΔΟΥ, δραστηριότητα,
          διεύθυνση, πόλη και κώδικα, που δεν διαβάζει κανείς. Μένουν τα πεδία
          που χρησιμοποιούνται: τύπος, χώρα και VAT για το καθεστώς ΦΠΑ από
          κάτω και όνομα, επωνυμία, ΑΦΜ και τηλέφωνο για την προσυμπλήρωση των
          στοιχείων ιδιοκτήτη σε νέο ακίνητο (AddPropertyWizard). Οι στήλες
          μένουν στη βάση· απλώς δεν ζητούνται. */}
      {billingLive === true && <Card>
        <SecHdr label={BL ? BL.invoiceDetails : 'Στοιχεία τιμολόγησης'} />
        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5, marginTop: -6, marginBottom: 14 }}>{BL ? BL.youGiveTheDetails : 'Τα στοιχεία του παραστατικού τα δίνεις στο ταμείο, όταν πληρώνεις. Εδώ κρατάμε μόνο όσα δείχνουν το καθεστώς ΦΠΑ και συμπληρώνουν τα στοιχεία ιδιοκτήτη σε νέο ακίνητο.'}{prefilled ? (BL ? BL.preFilledFromYour : ' Προσυμπληρωμένα από το ακίνητο.') : ''}
        </div>
        {/* ΤΕΣΣΕΡΙΣ ΣΤΗΛΕΣ, ΓΡΑΜΜΕΝΕΣ ΩΣ ΑΠΟΦΑΣΗ. Το `formGrid` κόβει κάθε στήλη
            σε σταθερό μέγιστο, οπότε στην κάρτα των ρυθμίσεων έβγαζε δύο πεδία
            ανά σειρά και μισή κάρτα άδεια δεξιά: έντεκα πεδία σε έξι σειρές.
            Με τέσσερις στήλες και χωρίς τα πεδία που δεν διαβάζει κανείς, ο
            ιδιώτης γεμίζει μία σειρά (τύπος, χώρα, όνομα, τηλέφωνο) και η
            επιχείρηση δύο, μαζί με την αποθήκευση.

            Κανένα πεδίο δεν μένει μόνο του σε μισή σειρά: το τέσσερα σπάει σε
            δύο και μετά σε ένα, ποτέ σε τρία.

            Η στοίχιση είναι στην ΚΟΡΥΦΗ: μια ετικέτα δύο γραμμών δεν σπρώχνει
            το διπλανό πεδίο πιο κάτω από τα υπόλοιπα της σειράς. */}
        <div {...fixedCols(4, 14, 'start', 'fc-roomy')}>
          <CustomSelect label={BL ? BL.documentType : 'Τύπος παραστατικού'} value={d.doc_type} onChange={v => set('doc_type', v)}
            options={[{ value: 'receipt', label: (BL ? BL.receiptIndividual : 'Απόδειξη (ιδιώτης)') }, { value: 'invoice', label: (BL ? BL.invoiceBusiness : 'Τιμολόγιο (επιχείρηση)') }]} />
          <CustomSelect label={BL ? BL.country2 : 'Χώρα'} value={country} onChange={v => set('country', v)}
            options={ALL_COUNTRIES.map(c => ({ value: c.code, label: BL ? BL.country(c.code, c.name) : c.name }))} />
          <TextInput label={BL ? BL.fullName : 'Ονοματεπώνυμο'} value={d.full_name} onChange={v => set('full_name', v)} placeholder={BL ? BL.firstAndLastName : 'Όνομα και επώνυμο'}
            disabled={nameLockDays > 0}
            labelInfo={nameLockDays > 0 ? (BL ? BL.theNameCanChange(nameLockDays, nameLockDays === 1 ? 'day' : 'days') : `${NAME_LOCKED_TEXT} Ξανά σε ${nameLockDays} ${nameLockDays === 1 ? 'ημέρα' : 'ημέρες'}.`) : undefined} />
          {isInvoice && <TextInput label={BL ? BL.companyName : 'Επωνυμία εταιρείας'} value={d.company_name} onChange={v => set('company_name', v)} placeholder={BL ? BL.exampleLtd : 'Παράδειγμα Ε.Ε.'} />}
          {/* Φορολογικό αναγνωριστικό: ΑΦΜ για Ελλάδα, κοινοτικό VAT (VIES) για ΕΕ, μητρώο για εκτός ΕΕ */}
          {isInvoice && isGr && <TextInput label={BL ? BL.taxNumberAfm : 'ΑΦΜ'} value={d.afm} onChange={v => set('afm', v)} placeholder="123456789" />}
          {isInvoice && !isGr && <TextInput label={vatLabel} value={d.vat_number} onChange={v => set('vat_number', v)} placeholder={isEuCountry(country) ? `${country}XXXXXXXXX` : (BL ? BL.registryNumber : 'Αριθμός μητρώου')} />}
          <TextInput label={BL ? BL.phone : 'Τηλέφωνο'} value={d.phone} onChange={v => set('phone', v)} placeholder="69XXXXXXXX" />
          {/* ═══ Η ΑΠΟΘΗΚΕΥΣΗ ΕΙΝΑΙ ΤΟ ΤΕΛΕΥΤΑΙΟ ΚΟΥΤΙ ΤΗΣ ΦΟΡΜΑΣ ═══════════════════
              Καθόταν σε δική της σειρά από κάτω, δηλαδή μια ολόκληρη γραμμή για
              ένα κουμπί, ενώ η σειρά ακριβώς από πάνω τελείωνε με άδειο κελί.
              Το κουμπί είναι το τέλος της φόρμας και το άδειο κελί είναι το
              τέλος της σειράς: μπαίνουν μαζί.

              ΚΑΙ ΠΑΙΡΝΕΙ ΤΟ ΜΕΓΕΘΟΣ ΤΟΥ ΠΕΔΙΟΥ, ΟΧΙ ΤΟΥ ΛΕΚΤΙΚΟΥ ΤΟΥ. Μετρημένο
              στο κελί δίπλα στο «Τηλέφωνο»: 152 × 36 δίπλα σε πεδίο 296 × 40,
              δηλαδή μισό κουτί σε λάθος ύψος. Με `field` γίνεται ακριβώς 296 × 40
              και στέκεται στη σειρά σαν πεδίο.

              Το κενό από πάνω είναι η ΕΤΙΚΕΤΑ που δεν έχει: χωρίς αυτό το κουμπί
              θα ξεκινούσε ψηλότερα από τα πεδία της σειράς του.

              Η ΑΠΑΝΤΗΣΗ ΤΗΣ ΑΠΟΘΗΚΕΥΣΗΣ ΜΠΗΚΕ ΜΕΣΑ ΣΤΟ ΚΟΥΜΠΙ. Ηταν δεύτερη
              λέξη δίπλα του, που σε τέσσερις στήλες τύλιγε σε τρίτη σειρά: η
              επιβεβαίωση χαλούσε τη διάταξη που επιβεβαίωνε. */}
          <div style={{ paddingTop: FIELD_LABEL_ROW }}>
            <Btn variant="primary" field onClick={save} disabled={saving}>
              {saving ? (BL ? BL.saving : 'Αποθήκευση…') : saved ? (BL ? BL.saved : 'Αποθηκεύτηκε') : (BL ? BL.saveDetails : 'Αποθήκευση στοιχείων')}
            </Btn>
          </div>
        </div>

        {saveErr && (
          <div style={{ fontSize: 12, color: 'var(--negative)', fontFamily: T.font.sans, lineHeight: 1.55, marginTop: 10 }}>
            {saveErr}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 12, fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.55 }}>
          <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>{BL ? BL.vatStatus : 'Καθεστώς ΦΠΑ'}</span>
          <span>{vatSummary}{reverseCharge ? (BL ? BL.aValidEuVat : '. Χρειάζεται έγκυρος κοινοτικός VAT (VIES).') : ''}</span>
        </div>
      </Card>}
    </div>
  );
}

/**
 * Οταν ο διακομιστής δεν απάντησε καθόλου. Δεν λέει τίποτα για το αν η χρέωση
 * είναι ενεργή: αυτό το ξέρει μόνο ο διακομιστής και λέγεται με τις λέξεις
 * των Ορων. Λέει μόνο τι ισχύει στην οθόνη και ότι τίποτα δεν άλλαξε.
 */
/**
 * ΓΙΑΤΙ ΕΙΝΑΙ ΚΛΕΙΣΤΟ ΤΟ ΤΑΜΕΙΟ, ΜΟΝΟ ΓΙΑ ΔΙΑΧΕΙΡΙΣΤΗ (έλεγχος ετοιμότητας
 * πληρωμών 12/11/2026, «Λείπει (κώδικας)» 5).
 *
 * Δεν υπάρχει χωριστή οθόνη διαχείρισης· η κάρτα της συνδρομής είναι το σημείο
 * όπου ο ιδιοκτήτης βλέπει την κατάσταση του ταμείου. Εμφανίζεται όποτε η
 * διάγνωση βρίσκει κάτι, ανοιχτό ή κλειστό το ταμείο. Η διαδρομή κρίνει μόνη
 * της ποιος είναι διαχειριστής (app_admins και δεύτερο βήμα) και σε όλους τους
 * άλλους απαντά 403: τότε εδώ δεν εμφανίζεται τίποτα. Καμία τιμή μεταβλητής
 * δεν φτάνει ως εδώ, μόνο ονόματα και ζεύγη πακέτου.
 */
function CheckoutDiagnostic() {
  const [problems, setProblems] = useState<string[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/billing/diagnostic')
      .then(r => (r.ok ? r.json() as Promise<{ problems?: string[] }> : null))
      .then(b => { if (alive && b && Array.isArray(b.problems)) setProblems(b.problems); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!problems || problems.length === 0) return null;
  return (
    <div style={{ marginTop: T.sp.sm }}>
      <InfoBanner tone="warning">
        <strong>Διάγνωση ταμείου, μόνο για διαχειριστή.</strong>
        <ul style={{ margin: `${T.sp.xs}px 0 0`, paddingLeft: T.sp.lg }}>
          {problems.map(p => <li key={p}>{p}</li>)}
        </ul>
      </InfoBanner>
    </div>
  );
}


// ─── Η ΣΥΝΔΡΟΜΗ ─────────────────────────────────────────────────────────────
//
// ΜΙΑ ΚΑΡΤΑ, ΜΙΑ ΠΡΑΞΗ ΤΗ ΦΟΡΑ. Οποιος δεν έχει συνδρομή βλέπει το ταμείο·
// όποιος έχει, βλέπει τη διαχείρισή της. ΠΟΤΕ ΚΑΙ ΤΑ ΔΥΟ: ένα ταμείο πάνω σε
// ενεργή συνδρομή δεν την αλλάζει, φτιάχνει ΔΕΥΤΕΡΗ και ο πελάτης πληρώνει
// δύο φορές το ίδιο πράγμα.
//
// Το ταμείο εμφανίζεται μόνο όταν ο πάροχος είναι ρυθμισμένος — αυτό το ξέρει
// ο διακομιστής, όχι η οθόνη, γιατί το κλειδί ζει σε μεταβλητή περιβάλλοντος.
function Subscription({ d, wantPlan = null, wantCycle = null, wishPlan = null, wishCycle = 'monthly', onChanged, onLive }: {
  d: BillingData;
  wantPlan?: PlanId | null;
  wantCycle?: BillingCycle | null;
  /** Ο,τι διάλεξε στην εγγραφή, όσο δεν έχει συνδρομή. */
  wishPlan?: PlanId | null;
  wishCycle?: BillingCycle;
  onChanged: () => void;
  onLive?: (live: boolean) => void;
}) {
  /**
   * Υπάρχει πύλη διαχείρισης;
   *
   * ΚΡΙΝΕΤΑΙ ΑΠΟ ΔΕΔΟΜΕΝΟ ΠΟΥ ΕΧΟΥΜΕ ΗΔΗ, ΟΧΙ ΑΠΟ ΕΡΩΤΗΣΗ. Μια προκαταρκτική
   * κλήση θα ρωτούσε τον έμπορο σε ΚΑΘΕ φόρτωση της οθόνης, ακόμη και για
   * όποιον δεν πατήσει ποτέ το κουμπί. Η συνδρομή γράφεται από τον webhook· αν
   * υπάρχει, υπάρχει και πύλη.
   */
  const hasCustomer = !!(d.mor_subscription_id || '').trim();
  // Ο κύκλος του επιλογέα: πρώτα εκείνος που ΠΛΗΡΩΝΕΤΑΙ ήδη και μόνο όταν δεν
  // υπάρχει συνδρομή, εκείνος που διάλεξε στην εγγραφή. Χωρίς τη δεύτερη
  // γραμμή, όποιος πάτησε «ετήσια» στον τιμοκατάλογο έβρισκε εδώ «μηνιαία»,
  // γιατί αυτή είναι η προεπιλογή της στήλης πριν γραφτεί καμία συνδρομή.
  const [cycle, setCycle] = useState<BillingCycle>(
    hasCustomer ? (d.billing_cycle === 'annual' ? 'annual' : 'monthly') : wishCycle);
  const [busy, setBusy] = useState(false);

  const type: ProfileType = d.profile_type === 'professional' ? 'professional' : 'individual';
  const current = normalizePlan(d.plan);
  // ── ΠΟΙΟ ΠΑΚΕΤΟ ΔΕΙΧΝΕΙ Η ΚΑΡΤΑ ───────────────────────────────────────
  // Πρώτα ό,τι διάλεξε ο ΙΔΙΟΣ στη σύγκριση από πάνω. Μετά ό,τι ήδη πληρώνει,
  // δηλαδή η ανανέωσή του. Και μόνο αν δεν υπάρχει τίποτα από τα δύο, το
  // ΦΘΗΝΟΤΕΡΟ πακέτο που επιτρέπει το προφίλ του.
  //
  // ΟΧΙ ΤΟ ΑΚΡΙΒΟΤΕΡΟ. Η πρώτη γραφή έδειχνε το ανώτατο επιτρεπτό: ένας ιδιώτης
  // χωρίς συνδρομή έβλεπε «Ιδιοκτήτης+ · 9,90€» ενώ η είσοδος είναι
  // «Ιδιοκτήτης με Νόα · 4,99€» (ο «Ιδιοκτήτης» χωρίς Νόα είναι δωρεάν). Μια προεπιλογή που τυχαίνει να είναι η κερδοφόρα δεν
  // είναι προεπιλογή, είναι πώληση με το ζόρι.
  const entry = ALLOWED_PLANS[type].find(p => SOLD_PAID_PLANS.includes(p)) ?? ALLOWED_PLANS[type][0];
  // Η επιθυμία της εγγραφής μπαίνει όπως ήρθε: από 28.09.2026 κάθε πακέτο
  // αγοράζεται από κάθε λογαριασμό (το ταμείο δεν απαντά πια 403).
  const wished = wishPlan && PLANS[wishPlan].priceMonthly > 0 ? wishPlan : null;
  // ΟΛΑ ΤΑ ΠΛΗΡΩΜΕΝΑ ΠΑΚΕΤΑ, ΟΧΙ ΜΟΝΟ ΤΟΥ ΤΡΟΠΟΥ ΧΡΗΣΗΣ. Με τα τρία του
  // ιδιώτη ή τα δύο του επαγγελματία, ο λογαριασμός που ο τρόπος του δεν
  // ταίριαζε με ό,τι έβλεπε στην οθόνη δεν έβρισκε εδώ το πακέτο που ήθελε.
  const choices = PLAN_ORDER.filter(id => SOLD_PAID_PLANS.includes(id));
  // Η ΕΠΙΛΟΓΗ ΤΟΥ ΧΡΗΣΤΗ ΜΕΣΑ ΣΤΗΝ ΙΔΙΑ ΚΑΡΤΑ. Ο συνδρομητής έβλεπε τον
  // διακόπτη κύκλου να αλλάζει την τιμή και κανένα κουμπί να την εφαρμόζει:
  // ένα χειριστήριο που δεν κάνει τίποτα. Και το πακέτο δεν άλλαζε καθόλου
  // από εδώ — έπρεπε να κατέβει στη σύγκριση, να διαλέξει και να ανέβει πάλι.
  const [pick, setPick] = useState<PlanId | null>(null);
  // Η ΕΠΙΛΟΓΗ ΤΗΣ ΣΥΓΚΡΙΣΗΣ ΝΙΚΑ ΤΗΝ ΠΑΛΙΑ ΕΠΙΛΟΓΗ ΤΗΣ ΚΑΡΤΑΣ. Χωρίς αυτό, ένα
  // πακέτο που είχε πατηθεί εδώ νωρίτερα έμενε επιλεγμένο και η «Αλλαγή» της
  // σύγκρισης κατέληγε σε άλλο πακέτο από αυτό που διάλεξε ο χρήστης. Ο κύκλος
  // ταξιδεύει μαζί: η σύγκριση ανοίγει στην ετήσια, η κάρτα στη μηνιαία.
  // Ρυθμίζεται κατά την απόδοση, όπως προτείνει το React για τιμή που
  // εξαρτάται από ιδιότητα — όχι σε effect που θα ζωγράφιζε πρώτα την παλιά.
  const [seenWant, setSeenWant] = useState<string>('');
  const wantKey = `${wantPlan ?? ''}:${wantCycle ?? ''}`;
  if (wantKey !== seenWant) {
    setSeenWant(wantKey);
    if (wantPlan) setPick(wantPlan);
    if (wantCycle) setCycle(wantCycle);
  }
  const target: PlanId = pick ?? wantPlan ?? (current !== 'free' ? current : (wished ?? entry));
  const plan = PLANS[target];
  const price = cycle === 'annual' ? annualPerMonth(target) : plan.priceMonthly;

  const status = (d.subscription_status || '').trim();
  const phase = subPhase(status);
  const endsAt = (d.mor_ends_at || '').trim();
  const renewsAt = (d.mor_renews_at || '').trim();
  // Ο κανόνας ζει στο lib/billing/subscription.ts, όπου τον φτάνει δοκιμή.
  const pastDueSince = (d.mor_past_due_at || '').trim() || null;
  const revokedAt = (d.mor_revoked_at || '').trim() || null;
  const { tone, running } = cardState({ status, endsAt, pastDueSince, revokedAt }, new Date().toISOString());
  // ΤΑ ΛΟΓΙΑ ΤΗΣ ΑΠΟΤΥΧΗΜΕΝΗΣ ΠΛΗΡΩΜΗΣ ΚΑΙ ΤΗΣ ΕΠΙΣΤΡΟΦΗΣ ΕΡΧΟΝΤΑΙ ΑΠΟ ΤΟΝ
  // ΔΙΑΚΟΜΙΣΤΗ (lib/legal/billingWords.ts, SUBSCRIPTION_NOTICES). Χωρίς
  // απάντηση δεν λέγεται τίποτα: καμία οθόνη δεν μαντεύει στη θέση του.
  const billingW = useBillingWords();
  const notices = billingW?.subscriptionNotices ?? null;
  // ΣΤΑ ΑΓΓΛΙΚΑ: οι φράσεις της κάρτας από το billingWords, τα ονόματα πακέτων από το PLAN_COPY_EN.
  const BLs = useAppEn('billing');
  const S = BLs ? billingW?.screens?.subscription ?? null : null;
  // ΠΟΤΕ ΚΑΙ ΠΟΣΟ ΧΡΕΩΝΕΣΑΙ: από το billingWords και στις δύο γλώσσες
  // (SUBSCRIPTION_CHARGE_WORDS στα ελληνικά). Χωρίς απάντηση δεν λέγεται τίποτα.
  const W = S ?? (BLs ? null : billingW?.chargeWords ?? null);
  const nm = (id: PlanId) => (BLs ? BLs.planName(id) : PLANS[id].name);
  const langQ = S ? '&lang=en' : '';
  const graceUntil = pastDueUntil(pastDueSince);
  const withDate = (text: string, iso: string | null) => text.replace('{date}', iso ? fd(iso) : '');

  // ── ΤΟ ΚΟΥΜΠΙ ΡΩΤΑΕΙ ΠΡΙΝ ΕΜΦΑΝΙΣΤΕΙ ────────────────────────────────────
  // Οι σύνδεσμοι αγοράς ζουν σε μεταβλητή περιβάλλοντος, δηλαδή ο περιηγητής
  // ΔΕΝ μπορεί να ξέρει αν υπάρχει ταμείο. Χωρίς αυτή την ερώτηση, το κουμπί
  // εμφανιζόταν πάντα και απαντούσε «δοκίμασε ξανά σε λίγο» — μήνυμα που
  // υπόσχεται ότι το πρόβλημα είναι προσωρινό ενώ δεν είναι.
  //
  // `null` = δεν ξέρουμε ακόμη. Ούτε κουμπί ούτε άρνηση: τα δύο ψέματα είναι
  // συμμετρικά και η απάντηση έρχεται σε ένα αίτημα.
  //
  // ΚΑΙ Η ΦΡΑΣΗ ΕΡΧΕΤΑΙ ΜΑΖΙ. Η οθόνη δεν κρίνει μόνη της τι ισχύει: παίρνει
  // την ίδια διατύπωση που διαβάζουν οι Οροι και η Πολιτική απορρήτου.
  const [live, setLive] = useState<boolean | null>(null);
  const [note, setNote] = useState('');
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/billing/checkout?plan=${target}&cycle=${cycle}&probe=1${typeof document !== 'undefined' && document.documentElement.lang === 'en' ? '&lang=en' : ''}`);
        const body = await res.json() as { available?: boolean; note?: string; error?: string };
        // ΧΩΡΙΣ ΦΡΑΣΗ ΔΕΝ ΜΕΝΕΙ ΑΔΕΙΟ ΠΛΑΙΣΙΟ. Οι απαντήσεις 401/403/409
        // φέρνουν `error` αντί για `note` και το μπάνερ από κάτω έβγαινε κουτί
        // με μια τελεία. Πρώτα η φράση των Ορων, μετά ο λόγος του διακομιστή.
        if (alive) { setLive(!!body.available); setNote(body.note || body.error || ''); onLive?.(!!body.available); }
      } catch { if (alive) { setLive(false); setNote(''); onLive?.(false); } }
    })();
    return () => { alive = false; };
  // Το `onLive` είναι σταθερός setter του γονέα· δεν ξαναρωτά το ταμείο.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, cycle]);

  // ΤΟ ΣΦΑΛΜΑ ΛΕΓΕΤΑΙ. Ενα κουμπί που δεν κάνει τίποτα όταν πατηθεί είναι
  // χειρότερο από κουμπί που λείπει: ο χρήστης το ξαναπατά και θεωρεί ότι
  // χρεώθηκε δύο φορές. Και οι δύο πόρτες του παρόχου ανοίγουν με τον ίδιο
  // τρόπο — σύνδεσμος μιας χρήσης από τον διακομιστή — οπότε και η μία μόνο
  // διαδικασία, με το όνομα της πόρτας μέσα στο μήνυμα.
  const open = async (url: string, what: string) => {
    setBusy(true);
    try {
      const res = await fetch(url);
      const body = await res.json().catch(() => ({})) as { url?: string | null } & ErrorBody;
      // Ο ΛΟΓΟΣ ΤΟΥ ΔΙΑΚΟΜΙΣΤΗ ΠΡΩΤΑ. Το 409 («υπάρχει ήδη ενεργή συνδρομή») και
      // το 403 του δεύτερου βήματος λένε τι να κάνει ο χρήστης· το γενικό
      // «δοκίμασε ξανά» τον έβαζε να ξαναπατά για την ίδια άρνηση.
      if (!body.url) {
        // Στα αγγλικά ο λόγος του διακομιστή περνά μόνο αν είναι αγγλικός· αλλιώς η φράση του billingWords.
        if (S) notifyError(res.status >= 400 && serverReason(body) && !/[\u0370-\u03ff]/.test(serverReason(body)) ? serverReason(body) : fillWords(S.doorLater, { what }));
        else notifyError(doorErrorMessage(res.status, body, what));
        setBusy(false); return;
      }
      window.location.href = body.url;
    } catch {
      notifyError(S ? fillWords(S.doorFailed, { what }) : `${what} δεν άνοιξε. Έλεγξε τη σύνδεση και δοκίμασε ξανά.`);
      setBusy(false);
    }
  };
  const go = () => open(`/api/billing/checkout?plan=${target}&cycle=${cycle}${langQ}`, S ? S.checkout : 'Το ταμείο');
  const manage = () => open('/api/billing/portal', S ? S.portal : 'Η διαχείριση συνδρομής');

  // ── Ο ΔΟΚΙΜΑΣΤΗΣ ΔΕΝ ΕΧΕΙ ΣΥΝΔΡΟΜΗ ────────────────────────────────────
  // Δεν πληρώνει, δεν έχει πελάτη στον έμπορο, δεν υπάρχει πύλη διαχείρισης.
  // Ολα τα κουμπιά της κάρτας αφορούν κάτι που δεν τον αφορά — και ένα κουμπί
  // «Πληρωμή με κάρτα» σε άνθρωπο που του υποσχεθήκαμε δωρεάν χρήση είναι το
  // χειρότερο μήνυμα που μπορεί να δει.
  const isTester = !!(d.tester_since || '').trim();

  // ── Η ΥΠΟΒΑΘΜΙΣΗ ΠΟΥ ΠΕΡΙΜΕΝΕΙ ────────────────────────────────────────
  // Ο,τι κρατιέται ως την ανανέωση. Το `plan` δείχνει ήδη το ΝΕΟ πακέτο (ο
  // webhook το έγραψε τη στιγμή της αλλαγής): χωρίς αυτή τη γραμμή, ο πελάτης
  // θα διάβαζε ότι έχει ήδη κατέβει ενώ κρατά ακόμη ό,τι πλήρωσε.
  const heldPlan = normalizePlan(d.hold_plan);
  const heldUntil = (d.hold_until || '').trim();
  const holding = heldPlan !== 'free' && !!heldUntil && current !== 'free';

  /** Ο κύκλος που πληρώνεται τώρα, για να ξέρουμε αν η επιλογή τον αλλάζει. */
  const paidCycle: BillingCycle = d.billing_cycle === 'annual' ? 'annual' : 'monthly';
  /** Διαφέρει η επιλογή από ό,τι τρέχει; Μόνο τότε υπάρχει κάτι να πατηθεί. */
  const moves = running && (target !== current || cycle !== paidCycle);
  const goingDown = moves && PLAN_ORDER.indexOf(target) < PLAN_ORDER.indexOf(current);
  /** Τιμή και κύκλος μόνο όταν οδηγούν σε κάτι: συνδρομή που τρέχει ή ανοιχτό ταμείο. */
  const showPrice = running || hasCustomer || live === true;

  // ── Ο ΚΩΔΙΚΟΣ ΔΟΚΙΜΑΣΤΗ ──────────────────────────────────────────────
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');

  /**
   * Η εξαργύρωση.
   *
   * ΤΟ ΙΔΙΟ ΜΗΝΥΜΑ ΓΙΑ ΚΑΘΕ ΑΠΟΤΥΧΙΑ, όπως και στον διακομιστή: η διαφορά
   * ανάμεσα σε «λάθος κωδικός» και «δεν υπάρχει πρόγραμμα» θα άξιζε τον κόπο
   * να δοκιμάσει κανείς δεύτερο.
   */
  const redeem = async () => {
    // Ο ΚΩΔΙΚΟΣ ΠΡΟΣΚΛΗΣΗΣ ΔΕΝ ΕΙΝΑΙ ΚΩΔΙΚΟΣ ΔΟΚΙΜΑΣΤΗ. Η οθόνη των Προσκλήσεων
    // δείχνει «Κωδικός POxxxxxxx» και ο φίλος που τον πληκτρολογούσε εδώ
    // έπαιρνε «δεν αναγνωρίζεται», καίγοντας μία από τις πέντε προσπάθειες
    // του εικοσιτετραώρου. Η μορφή του είναι γνωστή, οπότε απαντιέται εδώ,
    // χωρίς κλήση και χωρίς να μετρήσει στο όριο.
    if (isReferralCode(code.trim().toUpperCase())) {
      notifyError(S ? S.inviteCode : 'Αυτός είναι κωδικός πρόσκλησης. Ισχύει μόνο μέσα από τον σύνδεσμο εγγραφής.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/billing/tester', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      if (!res.ok) {
        // Το όριο προσπαθειών και η βλάβη δεν είναι «λάθος κωδικός»
        // (lib/billing/billingErrors.ts).
        const body = await res.json().catch(() => ({})) as ErrorBody;
        if (S) notifyError(testerErrorMessage(res.status, body, S.testerSay)); else notifyError(testerErrorMessage(res.status, body)); setBusy(false); return;
      }
      notifyOk(S ? S.redeemed : 'Ο κωδικός εξαργυρώθηκε');
      setCode(''); setCodeOpen(false);
      onChanged();
    } catch {
      notifyError(S ? S.redeemOffline : 'Η εξαργύρωση δεν ολοκληρώθηκε. Έλεγξε τη σύνδεση.');
    }
    setBusy(false);
  };

  /**
   * Η αλλαγή πακέτου. Ενα κουμπί, τρεις καταλήξεις και ο διακομιστής ξέρει
   * ποια ισχύει: ο δοκιμαστής γράφεται επιτόπου, ο συνδρομητής που ανεβαίνει
   * χρεώνεται τη διαφορά, ο συνδρομητής που κατεβαίνει κρατά ως την ανανέωση.
   *
   * ΤΟ ΜΗΝΥΜΑ ΛΕΕΙ ΤΙ ΕΓΙΝΕ ΠΡΑΓΜΑΤΙΚΑ, όχι τι ζητήθηκε: ένα «το πακέτο έγινε
   * Ιδιοκτήτης» μετά από υποβάθμιση θα ήταν ψέμα ως την ανανέωση.
   */
  const switchPlan = async (id: PlanId) => {
    setBusy(true);
    try {
      const res = await fetch('/api/billing/plan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: id, cycle }),
      });
      const body = await res.json().catch(() => ({})) as {
        kind?: string; holdPlan?: string | null; holdUntil?: string | null; error?: string;
      };
      if (!res.ok) {
        notifyError(S ? S.planFailed : typeof body.error === 'string' && body.error ? body.error : 'Το πακέτο δεν άλλαξε. Δοκίμασε ξανά.');
        setBusy(false); return;
      }
      if (body.kind === 'downgrade' && body.holdPlan && body.holdUntil) {
        notifyOk(S ? fillWords(S.planKept, { plan: nm(normalizePlan(body.holdPlan)), date: fd(body.holdUntil) }) : `Κρατάς το «${PLANS[normalizePlan(body.holdPlan)].name}» ως τις ${fd(body.holdUntil)}`);
      } else {
        notifyOk(S ? fillWords(S.planNow, { plan: nm(id) }) : `Το πακέτο έγινε «${PLANS[id].name}»`);
      }
      setPick(null);
      onChanged();
    } catch {
      notifyError(S ? S.planOffline : 'Το πακέτο δεν άλλαξε. Έλεγξε τη σύνδεση.');
    }
    setBusy(false);
  };

  if (isTester) return (
    <Card>
      <SecHdr label={S ? S.title : 'Συνδρομή'} />
      <InfoBanner tone="info">{S ? S.tester : 'Λογαριασμός δοκιμαστή. Όλα τα πακέτα είναι ανοιχτά χωρίς χρέωση και αλλάζεις πακέτο όποτε θέλεις.'}</InfoBanner>
      {/* ΟΛΑ ΤΑ ΠΑΚΕΤΑ, ΧΩΡΙΣ ΦΡΑΓΜΟ ΤΥΠΟΥ ΠΡΟΦΙΛ. Ο δοκιμαστής δεν αγοράζει:
          δοκιμάζει. Το να του κλείσουμε τα μισά θα ακύρωνε τον λόγο που του
          δώσαμε τον κωδικό. */}
      {/* ΕΠΙΛΟΓΗ, ΟΧΙ ΣΕΙΡΑ ΚΟΥΜΠΙΩΝ (αξιολόγηση σχεδίασης 3). Το τρέχον πακέτο
          ήταν γεμάτο κουμπί ανάμεσα σε περιγραμμένα: η κατάσταση έμοιαζε με
          κύρια ενέργεια. Ιδιο σχήμα με κάθε άλλο επιλογέα της εφαρμογής. */}
      <div style={{ marginTop: 16 }}>
        <Segmented stack label={S ? S.plan : 'Πακέτο'} value={current} onChange={id => { if (!busy && id !== current) void switchPlan(id); }}
          options={PLAN_ORDER.filter(id => SOLD_PAID_PLANS.includes(id)).map(id => ({ value: id, label: S ? nm(id) : PLANS[id].name, disabled: busy }))} />
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.55, marginTop: 14 }}>
        {S ? fillWords(S.testerSince, { date: fd(d.tester_since) }) : <>Η ιδιότητα δόθηκε στις {fd(d.tester_since)}. Όταν τελειώσει η δοκιμή θα σου το πούμε πριν αλλάξει οτιδήποτε.</>}
      </div>
    </Card>
  );

  return (
    <Card>
      {/* Η ΚΑΤΑΣΤΑΣΗ ΔΕΝ ΕΙΝΑΙ ΕΙΔΟΠΟΙΗΣΗ (αξιολόγηση σχεδίασης 3). Το «Ενεργή
          συνδρομή» ήταν πλαίσιο πλήρους πλάτους, ίδιο με το μήνυμα αποτυχημένης
          πληρωμής από κάτω: δύο πλαίσια ίδιου ύφους με εντελώς άλλο βάρος. Τώρα
          είναι σήμα δίπλα στον τίτλο και η ανανέωση γραμμή από κάτω του. Τα
          πλαίσια μένουν για ό,τι ζητά προσοχή. */}
      <SecHdr label={S ? S.title : 'Συνδρομή'}
        sub={(tone === 'trial' || tone === 'active') && renewsAt ? (S ? fillWords(S.renews, { date: fd(renewsAt) }) : `Ανανέωση στις ${fd(renewsAt)}`) : undefined}
        right={tone === 'trial' || tone === 'active'
          ? <Chip tone={tone === 'active' ? 'positive' : 'info'}>{tone === 'trial' ? (S ? S.inTrial : 'Σε δοκιμή') : (S ? S.active : 'Ενεργή')}</Chip>
          : undefined} />
      {/* Η ΑΚΥΡΩΣΗ ΕΙΝΑΙ ΔΕΔΟΜΕΝΟ, ΟΧΙ ΚΑΤΑΣΤΑΣΗ. Οσο τρέχει η πληρωμένη περίοδος
          η συνδρομή μένει ενεργή στον πάροχο· εκείνο που αλλάζει είναι ότι
          υπάρχει ημερομηνία λήξης αντί για ημερομηνία ανανέωσης. */}
      {tone === 'cancelled-running' ? (
        <InfoBanner tone="warning">{S ? fillWords(S.cancelledRunning, { date: fd(endsAt), plan: nm('free') }) : <>Η συνδρομή έχει ακυρωθεί και ισχύει ως τις <strong>{fd(endsAt)}</strong>. Μετά την ημερομηνία αυτή ο λογαριασμός συνεχίζει στο δωρεάν πακέτο «{PLANS.free.name}».</>}</InfoBanner>
      ) : tone === 'cancelled-over' ? (
        <InfoBanner tone="warning">{S ? fillWords(S.cancelledOver, { date: fd(endsAt), plan: nm('free') }) : <>Η συνδρομή έληξε στις <strong>{fd(endsAt)}</strong>. Ο λογαριασμός συνεχίζει στο δωρεάν πακέτο «{PLANS.free.name}»· διάλεξε πακέτο για να ξαναπάρεις ό,τι είχες.</>}</InfoBanner>
      ) : tone === 'retrying' && notices && graceUntil ? (
        <InfoBanner tone="warning">{withDate(notices.pastDue, graceUntil)}</InfoBanner>
      ) : tone === 'retrying-over' && notices ? (
        <InfoBanner tone="warning">{withDate(notices.pastDueOver, graceUntil)}</InfoBanner>
      ) : tone === 'revoked' && notices ? (
        <InfoBanner tone="warning">{withDate(d.mor_revoked_reason === 'dispute' ? notices.dispute : notices.refund, revokedAt)}</InfoBanner>
      ) : null}

      {/* ── Η ΥΠΟΒΑΘΜΙΣΗ ΠΟΥ ΠΕΡΙΜΕΝΕΙ, ΓΡΑΜΜΕΝΗ ────────────────────────────
          Ο έμπορος έχει ήδη αλλάξει την παραλλαγή, οπότε το `plan` δείχνει το
          ΝΕΟ πακέτο. Χωρίς αυτή τη γραμμή ο πελάτης θα διάβαζε ότι έχει ήδη
          κατέβει, ενώ κρατά ως την ανανέωση ό,τι πλήρωσε — και θα ρωτούσε
          γιατί «δεν εφαρμόστηκε» κάτι που εφαρμόστηκε σωστά. */}
      {holding && (
        <InfoBanner tone="info">
          {S ? fillWords(S.holding, { to: nm(target), from: nm(heldPlan), date: fd(heldUntil) }) : <>Ζήτησες αλλαγή σε <strong>{plan.name}</strong>. Κρατάς το <strong>{PLANS[heldPlan].name}</strong> ως τις <strong>{fd(heldUntil)}</strong>, γιατί το έχεις ήδη πληρώσει.</>}
        </InfoBanner>
      )}

      {/* ── ΤΟ ΠΑΚΕΤΟ ΑΛΛΑΖΕΙ ΑΠΟ ΕΔΩ ─────────────────────────────────────
          Ο συνδρομητής δεν είχε κανέναν τρόπο να αλλάξει πακέτο μέσα σε αυτή
          την κάρτα: έβλεπε την τιμή του δικού του και ένα κουμπί «Διαχείριση
          συνδρομής» που ανοίγει την πύλη του εμπόρου — όπου η αλλαγή πακέτου
          δεν υπάρχει καν. Οι επιλογές είναι όλα τα πληρωμένα πακέτα, όσα
          δέχεται και το ταμείο. */}
      {/* ΚΟΥΜΠΙΑ ΜΟΝΟ ΟΤΑΝ ΟΔΗΓΟΥΝ ΣΕ ΑΛΛΑΓΗ. Χωρίς ζωντανό ταμείο το κουμπί
          εφαρμογής δεν εμφανίζεται, οπότε τα «κουμπιά πακέτου» άλλαζαν μόνο την
          τιμή από κάτω. Τότε η επιλογή είναι ό,τι πράγματι κάνει: διακόπτης
          που δείχνει την τιμή κάθε πακέτου. */}
      {/* ΕΝΑΣ ΕΠΙΛΟΓΕΑΣ ΓΙΑ ΤΗΝ ΙΔΙΑ ΑΠΟΦΑΣΗ (αξιολόγηση σχεδίασης 3). Τα πακέτα
          ήταν κουμπιά (με ζωντανό ταμείο, γεμάτο το επιλεγμένο) ή πλακίδια
          (χωρίς) και ο κύκλος από κάτω τρίτο σχήμα. Τώρα και τα δύο είναι το
          ενιαίο `Segmented`. Τα τέσσερα ονόματα δεν χωρούν δίπλα δίπλα στο
          τηλέφωνο, οπότε μπαίνουν ένα ανά γραμμή με την τιμή του κύκλου δεξιά,
          όπως η λίστα πακέτων του Linear. Οι τιμές έρχονται από το `PLANS`. */}
      {running && (
        // Ιδιο πλάτος με τον κύκλο από κάτω (`.bill-cycle`): μία δεξιά άκρη για
        // τα δύο χειριστήρια της ίδιας απόφασης και στο τηλέφωνο όλο το πλάτος.
        <div className="bill-cycle" style={{ marginBottom: 8 }}>
          <Segmented stack label={S ? S.plan : 'Πακέτο'} value={target} onChange={setPick}
            options={choices.map(id => ({
              value: id, disabled: busy,
              label: <><span>{S ? nm(id) : PLANS[id].name}</span><span className="po-seg-aside">{fe(cycle === 'annual' ? annualPerMonth(id) : PLANS[id].priceMonthly)}</span></>,
            }))} />
        </div>
      )}

      {/* Ο ΔΙΑΚΟΠΤΗΣ ΠΑΝΩ ΑΠΟ ΤΗΝ ΤΙΜΗ: πρώτα η αιτία, μετά το αποτέλεσμα. Δίπλα
          στον μεγάλο αριθμό διαβαζόταν ως διακόσμηση και δεν φαινόταν ότι είναι
          αυτός που τον αλλάζει. */}
      {/* Το πλάτος δένεται: ο διακόπτης απλώνεται στο 100% του γονέα και δύο
          επιλογές έπιαναν ολόκληρη την κάρτα, βαραίνοντας περισσότερο από την
          τιμή που ρυθμίζουν.
          ΣΤΟ ΤΗΛΕΦΩΝΟ ΟΙ ΑΚΡΕΣ ΣΤΟΙΧΙΖΟΝΤΑΙ (07.10.2026). Στα 390 τα πακέτα
          αναδιπλώνονταν ως τη δεξιά άκρη της κάρτας και ο διακόπτης σταματούσε
          στα 260 του, περίπου 30 εικονοστοιχεία πιο μέσα: δύο χειριστήρια
          της ίδιας απόφασης με διαφορετική δεξιά άκρη. Κάτω από 560 κάθε σειρά
          πακέτων γεμίζει το πλάτος και ο διακόπτης το ίδιο (`.bill-plans`,
          `.bill-cycle` στο globals.css). */}
      {/* ΧΩΡΙΣ ΤΑΜΕΙΟ ΚΑΙ ΧΩΡΙΣ ΣΥΝΔΡΟΜΗ, ΚΑΝΕΝΑΣ ΔΕΥΤΕΡΟΣ ΤΙΜΟΚΑΤΑΛΟΓΟΣ (16/12/2026).
          Η σύγκριση από πάνω δείχνει ήδη τιμές και κύκλο. Εδώ ξαναέβγαινε
          διακόπτης και τιμή που δεν οδηγούσαν πουθενά, αφού δεν υπάρχει
          κουμπί πληρωμής: μένει μόνο η πρόταση των Ορων από κάτω. */}
      {showPrice && <>
      <div className="bill-cycle">
        <SegmentControl value={cycle} onChange={v => setCycle(v as BillingCycle)} ariaLabel={S ? S.cycle : 'Κύκλος χρέωσης'}
          options={[{ value: 'monthly', label: S ? S.monthly : 'Μηνιαία' }, { value: 'annual', label: S ? S.annual : 'Ετήσια' }]} />
      </div>

      {/* Η ΤΙΜΗ ΛΕΕΙ ΤΗ ΜΟΝΑΔΑ ΤΗΣ. Το ετήσιο δείχνεται ανά μήνα, όπως και στη
          σύγκριση πακέτων, ώστε τα δύο νούμερα να συγκρίνονται μεταξύ τους. */}
      <div style={{ marginTop: 16 }}>
        {/* Το όνομα του πακέτου μόνο όταν δεν το λέει ο επιλογέας από πάνω: ήταν
            τρίτη φορά στην ίδια κάρτα (αξιολόγηση σχεδίασης 3). */}
        {!running && <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>{S ? nm(target) : plan.name}</div>}
        {/* ΚΑΙ Η ΤΙΜΗ ΜΙΑ ΦΟΡΑ (αξιολόγηση σχεδίασης 3). Με τον επιλογέα από πάνω
            η τιμή κάθε πακέτου γράφεται ήδη στη γραμμή του· εδώ μένει η μονάδα. */}
        {!running && <div style={{ fontFamily: T.font.num, fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em', lineHeight: 1.1, marginTop: 4 }}>{fe(price)}</div>}
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans, marginTop: 2 }}>
          {/* ΜΕ ΦΠΑ ΜΟΝΟ ΟΠΟΥ ΙΣΧΥΕΙ. Οι τιμές του τιμοκαταλόγου είναι για
              καταναλωτή στην Ελλάδα, με ΦΠΑ (σελίδα «Πακέτα»)· για άλλη χώρα ο
              ΦΠΑ κρίνεται αλλιώς και το ποσό το λέει το ταμείο. */}
          {running ? (S ? S.perMonth : 'Ανά μήνα') : (S ? S.aMonth : 'τον μήνα')}{determineVat(d).treatment === 'domestic' ? (S ? S.withVat : ', με ΦΠΑ') : ''}{cycle === 'annual' ? (S ? fillWords(S.billedAnnually, { price: fe(plan.priceAnnual) }) : `, με ετήσια χρέωση ${fe(plan.priceAnnual)}`) : ''}
        </div>
      </div>
      </>}

      {/* ΤΟ ΤΑΜΕΙΟ ΜΟΝΟ ΟΤΑΝ ΔΕΝ ΤΡΕΧΕΙ ΣΥΝΔΡΟΜΗ. Η αλλαγή πακέτου σε ενεργή
          συνδρομή γίνεται από την πύλη, που την τροποποιεί· το ταμείο θα
          έφτιαχνε δεύτερη συνδρομή δίπλα στην πρώτη. */}
      {(live === true && !running) || hasCustomer ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: T.sp.lg }}>
          {live === true && !running && W && (
            <Btn variant="primary" onClick={go} disabled={busy}>{busy ? (S ? S.opening : 'Ανοίγει…') : W.payByCard}</Btn>
          )}
          {/* ΕΜΦΑΝΙΖΕΤΑΙ ΜΟΝΟ ΟΤΑΝ Η ΕΠΙΛΟΓΗ ΔΙΑΦΕΡΕΙ. Ενα μόνιμο «Αλλαγή
              πακέτου» που δεν αλλάζει τίποτα όταν πατηθεί είναι χειρότερο από
              κουμπί που λείπει. */}
          {moves && live === true && (
            <Btn variant="primary" onClick={() => switchPlan(target)} disabled={busy}>
              {busy ? (S ? S.changing : 'Αλλαγή…')
                : target === current
                  ? (S ? S.toCycle[cycle] : `Αλλαγή σε ${cycle === 'annual' ? 'ετήσια' : 'μηνιαία'} χρέωση`)
                  : (S ? fillWords(S.toPlan, { plan: nm(target) }) : `Αλλαγή σε ${plan.name}`)}
            </Btn>
          )}
          {/* ΟΙ ΤΡΕΙΣ ΥΠΟΣΧΕΣΕΙΣ ΤΩΝ ΟΡΩΝ ΕΧΟΥΝ ΚΟΥΜΠΙ: ακύρωση, παραστατικά,
              αλλαγή κάρτας. Χωρίς αυτό, οι Οροι δέσμευαν σε κάτι που δεν
              υπήρχε πουθενά στην εφαρμογή. */}
          {hasCustomer && (
            // ΔΕΥΤΕΡΕΥΟΝ ΠΑΝΤΑ (αξιολόγηση σχεδίασης 3). Με τρέχουσα συνδρομή ήταν
            // γεμάτο δίπλα στο γεμάτο «Αλλαγή σε…»: δύο κύρια στην ίδια σειρά. Η
            // πύλη του εμπόρου είναι διαχείριση, όχι η κίνηση της οθόνης.
            <Btn variant="secondary" onClick={manage} disabled={busy}>
              {busy ? (S ? S.opening : 'Ανοίγει…') : (S ? S.manage : 'Διαχείριση συνδρομής')}
            </Btn>
          )}
        </div>
      ) : null}
      {/* ΤΙ ΘΑ ΓΙΝΕΙ ΜΕ ΤΑ ΧΡΗΜΑΤΑ, ΠΡΙΝ ΠΑΤΗΘΕΙ ΤΟ ΚΟΥΜΠΙ ──────────────────
          Οι τρεις καταλήξεις είναι εντελώς διαφορετικές και καμία δεν είναι
          προφανής: αναβάθμιση χρεώνει σήμερα, υποβάθμιση δεν επιστρέφει και
          μέσα στη δοκιμή δεν κινείται τίποτα. Οποιος πατά χωρίς να το ξέρει,
          το μαθαίνει από την κίνηση της κάρτας του. */}
      {moves && live === true && W && (
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.55, marginTop: 12 }}>
          {phase === 'trial'
            ? fillWords(W.trialChange, { when: renewsAt ? fillWords(W.trialChangeOn, { date: fd(renewsAt) }) : W.trialChangeEnd })
            : goingDown
              ? fillWords(W.downgrade, { plan: nm(current), until: renewsAt ? fillWords(W.downgradeUntil, { date: fd(renewsAt) }) : W.downgradeRenewal })
              : W.upgrade}
        </div>
      )}

      {/* ΟΤΑΝ ΔΕΝ ΥΠΑΡΧΕΙ ΤΑΜΕΙΟ, ΤΟ ΛΕΜΕ. Απενεργοποιημένο κουμπί θα ήταν
          υπόσχεση που δεν τηρείται με το πάτημα· η πρόταση λέει το ίδιο πράγμα
          με τους Ορους και την Πολιτική απορρήτου, από την ίδια πηγή. */}
      {live === false && (note || W) && (
        <div style={{ marginTop: T.sp.lg }}>
          <InfoBanner tone="info">{note || W?.unreachable}</InfoBanner>
        </div>
      )}
      {/* ΚΑΙ ΜΕ ΑΝΟΙΧΤΟ ΤΑΜΕΙΟ, αν λείπει κάτι (έλεγχος του PR 558, M3). */}
      {live !== null && <CheckoutDiagnostic />}

      {/* ΠΟΙΟΣ ΧΡΕΩΝΕΙ, ΓΡΑΜΜΕΝΟ ΠΡΙΝ ΤΗ ΧΡΕΩΣΗ. Στην κίνηση της κάρτας φαίνεται
          το όνομα του παρόχου· ένας πελάτης που δεν το περίμενε το καταγγέλλει
          ως απάτη. Η ΔΙΑΤΥΠΩΣΗ ΕΡΧΕΤΑΙ ΑΠΟ ΤΟΝ ΔΙΑΚΟΜΙΣΤΗ, ίδια με των Ορων:
          η προηγούμενη, γραμμένη εδώ με το χέρι, έλεγε ότι ο πάροχος αποδίδει
          τον ΦΠΑ — και δεν τον αποδίδει αυτός. */}
      {live === true && note && (
        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.55, marginTop: 14 }}>
          {note}{S ? ` ${S.stopAnytime}` : ' Σταματάς όποτε θέλεις και η συνδρομή τρέχει ως το τέλος της περιόδου που έχεις πληρώσει.'}
        </div>
      )}

      {/* ── Ο ΚΩΔΙΚΟΣ ΔΟΚΙΜΑΣΤΗ ──────────────────────────────────────────
          ΚΛΕΙΣΤΟΣ ΩΣΠΟΥ ΝΑ ΖΗΤΗΘΕΙ. Ενα ορθάνοιχτο πεδίο «κωδικός» δίπλα στην
          τιμή λέει σε κάθε επισκέπτη ότι κάπου υπάρχει έκπτωση που δεν του
          δόθηκε και τον στέλνει να τη ψάξει αντί να πληρώσει. Οποιος έχει
          κωδικό ξέρει ότι τον έχει. */}
      <div style={{ marginTop: T.sp.lg, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
        {!codeOpen ? (
          /* `quiet` γιατί ο σύνδεσμος ήταν ήδη σβησμένος: το accent θα τον έκανε
             πιο δυνατό από την τιμή δίπλα του. */
          <LinkBtn tone="quiet" onClick={() => setCodeOpen(true)}>{S ? S.testerCode : 'Έχω κωδικό δοκιμαστή'}</LinkBtn>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {/* ΤΟ `placeholder` ΔΕΝ ΟΝΟΜΑΖΕΙ: σβήνεται με τον πρώτο χαρακτήρα και
                το πεδίο ξαναμένει ανώνυμο για τον αναγνώστη οθόνης. */}
            <input value={code} onChange={e => setCode(e.target.value)} placeholder={S ? S.code : 'Κωδικός'}
              aria-label={S ? S.testerCodeAria : 'Κωδικός δοκιμαστή'}
              autoComplete="off" spellCheck={false} onKeyDown={e => { if (e.key === 'Enter') redeem(); }}
              style={{ height: T.h.md, padding: '0 12px', borderRadius: T.radius.inner, border: '1px solid var(--border-default)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: 14, fontFamily: T.font.sans, outline: 'none', minWidth: 180 }} />
            <Btn variant="secondary" onClick={redeem} disabled={busy || !code.trim()}>{S ? S.redeem : 'Εξαργύρωση'}</Btn>
          </div>
        )}
      </div>
    </Card>
  );
}
