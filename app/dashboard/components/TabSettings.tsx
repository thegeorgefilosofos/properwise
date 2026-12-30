'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Λογαριασμός — μία καθαρή σελίδα με κύλιση (προφίλ, συνδρομή, προτιμήσεις,
// ειδοποιήσεις, δεδομένα & απόρρητο). Στυλ fintech: κάρτες, SecHdr, tokens.
// ═══════════════════════════════════════════════════════════════════════════

import { sendToAccountant, ACCOUNTANT_SEND_LABEL } from './accountantSend'
import dynamic from 'next/dynamic';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { leaveDevice } from '@/lib/localPrivacy';
import { createClient } from '@/lib/supabase/client';
import { hardNavigate } from '@/lib/core/navigate';
import { deletedLanding } from '@/lib/auth/confirmLanding';
import { shouldStop, leftoverText, type DeleteReport } from './deletionReport';
import * as properties from '@/lib/data/properties';
// Το προφίλ χρέωσης έχει ένα σπίτι: lib/data/billing.
import * as billing from '@/lib/data/billing';
import { nameDaysLeft, nameLockedError, NAME_LOCKED_TEXT } from './nameLock';
import NotificationSettings from './NotificationSettings';
import { CustomSelect, Toggle } from './UIComponents';
import { T, TT, Btn, LinkBtn, Disclosure, fd, fdLong, fn, settingsField, ABSENT } from '@/components/Theme';
import { Paper, PaperHead, Section } from '@/components/Paper';
import { SetList, SetRow, SaveNote, useAutosave } from './SettingsKit';
import { AppPreferences, DEFAULT_PREFERENCES, readAccountPrefs, saveAccountPrefs } from './useAppPreferences';
import { downloadTableXlsx } from './exportCsv';
import Billing from './Billing';
import ReportBranding from './ReportBranding';
import { ThemeToggle } from './ThemeToggle';
import SettingsRoadmap from './SettingsRoadmap';
import WriteToUs from './WriteToUs';
import PlanComparison from './PlanComparison';
import SecuritySettings from './SecuritySettings';
import InboundAddress from './InboundAddress';
import CalendarFeedRow from './CalendarFeedRow';
import ActivityLog from './ActivityLog';
import OrgTeam from './OrgTeam';
import { exportAllData, FILES_NOT_IN_EXPORT } from '@/lib/dataExport';
import { ACCOUNTANT_SEES } from '@/lib/accountant/whatTheySee';
import * as accountantLink from '@/lib/data/accountantLink';
import { confirmDialog } from '@/components/confirmBus';
import { PLANS, normalizePlan, type PlanId, type BillingCycle } from '@/lib/billing/plans';
import { hasVerifiedFactor } from '@/lib/auth/mfa';

import { PLAN_COLUMNS, planFieldsFromRow, type PlanProfileRow } from '@/lib/billing/planRefresh';
import { effectivePlan, activeComp, planAtLeast, propertyLimit, trialState, isOpenEnded } from '@/lib/billing/entitlements';
import { athensToday } from '@/lib/core/time';
import { notifyError } from '@/components/Toast';
import { SAY, failed } from '@/lib/core/dbError';
import { useLoad } from '@/app/hooks/useLoad';
import { Users, Bell, Palette, Accessibility, ShieldCheck, History, Database, Mail, UserRound, BadgeCheck, MessageSquare, ChevronDown, Link2, ChartColumn } from 'lucide-react';
import { AccessibilitySettings } from './AccessibilitySettings';
import { useBillingWords, fillWords } from './useBillingWords';
import { useAppEn } from '@/lib/i18n/appEn';
import LanguageSetting from './LanguageSetting';
import { MYDATA_ON } from '@/lib/mydata/flag';
import * as mydata from '@/lib/data/mydata';
import { overviewMydata } from '@/lib/mydata/overview';
import MsgLanguageSetting from './MsgLanguageSetting';
import type { SettingsEn } from '@/lib/i18n/en/app/settings';

// Φαίνεται μόνο σε όποιον έχει δώσει πρόσβαση σε γραφείο· φορτώνεται στον περιηγητή.
const AccountantChoice = dynamic(() => import('./FirmAccess').then(m => m.AccountantChoice), { ssr: false });
// Η άδεια myDATA προς τον λογιστή (σημαία ως την απόφαση πακέτου): μόνο με τη σημαία ανοιχτή.
// Μόνο για διαχειριστή: η ενότητα «Μετρήσεις» (metrics/AdminMetricsGate.tsx).
const AdminMetricsGate = dynamic(() => import('./metrics/AdminMetricsGate'), { ssr: false });
const MydataConsent = MYDATA_ON ? dynamic(() => import('./MydataConsent'), { ssr: false }) : null;

type ProfileType = 'individual' | 'professional';

// Ρυθμίσεις ακινήτου: κρατούνται μόνο για την εξαγωγή CSV (η επεξεργασία γίνεται
// πλέον στον οδηγό ακινήτου).
type S = Record<string, unknown>;

/**
 * ΤΙ ΕΙΝΑΙ ΡΥΘΜΙΣΗ ΚΑΙ ΤΙ ΕΙΝΑΙ ΥΔΡΑΥΛΙΚΑ ΤΗΣ ΒΑΣΗΣ.
 *
 * Ο πίνακας έχει και `id`, `user_id`, `property_id`: κλειδιά που δεν λένε
 * τίποτα σε κανέναν έξω από τη βάση και δεν έχουν λόγο να ταξιδεύουν σε φύλλο
 * που ανοίγει άνθρωπος. Η σειρά εδώ είναι η σειρά που θα τα έγραφε κάποιος σε
 * χαρτί: ποιος είναι ο ιδιοκτήτης, ποιοι οι πάροχοι, ποιος διαχειρίζεται, τι
 * ασφάλεια υπάρχει.
 */
const SETTINGS_FIELDS: readonly (readonly [string, string])[] = [
  ['owner_name', 'Όνομα ιδιοκτήτη'],
  ['owner_afm', 'ΑΦΜ ιδιοκτήτη'],
  ['owner_phone', 'Τηλέφωνο ιδιοκτήτη'],
  ['owner_email', 'Ηλεκτρονικό ταχυδρομείο ιδιοκτήτη'],
  ['electricity_provider', 'Πάροχος ρεύματος'],
  ['water_provider', 'Πάροχος νερού'],
  ['internet_provider', 'Πάροχος internet'],
  ['internet_plan', 'Πρόγραμμα internet'],
  ['kwh_price', 'Τιμή κιλοβατώρας'],
  ['property_manager', 'Διαχειριστής'],
  ['property_manager_phone', 'Τηλέφωνο διαχειριστή'],
  ['insurance_company', 'Ασφαλιστική εταιρεία'],
  ['insurance_policy', 'Αριθμός συμβολαίου'],
  ['insurance_expiry', 'Λήξη ασφάλειας'],
  ['notes', 'Σημειώσεις'],
];

// ── Κοινά δομικά κομμάτια της σελίδας ─────────────────────────────────────
// Οι γραμμές ρύθμισης (τίτλος, εξήγηση, διακόπτης, «ετικέτα … τιμή») ζουν στο
// SettingsKit — εδώ γράφονταν ξεχωριστά, με άλλα περιθώρια από τις υπόλοιπες
// έξι ενότητες της ίδιας σελίδας.
const divider = { borderTop: '1px solid var(--border-subtle)', paddingTop: 16, marginTop: 16 } as const;

/**
 * Ενότητα ρυθμίσεων: μία γραμμή της λίστας, το κοινό `Disclosure` (αξιολόγηση
 * «πιο απλό», 29/11/2026). Ηταν δική της υλοποίηση, με υπότιτλο κάτω από
 * κάθε τίτλο («Γλώσσα, θέμα και προθεσμίες»): επτά υπότιτλοι για επτά
 * τίτλους που λένε ήδη τι περιέχουν. Το περιεχόμενο στήνεται μόνο ανοιχτό
 * (`lazy`): η ομάδα, το ιστορικό και η ασφάλεια ρωτούν τη βάση μόνο όταν
 * τα ζητήσεις.
 */
/** «Συνδέσεις → myDATA»: με σύνδεση η γραμμή της Επισκόπησης και «Άνοιγμα», αλλιώς «Σύνδεση». */
function MydataSettingsRow({ onOpen }: { onOpen: () => void }) {
  const supabase = useMemo(() => createClient(), []);
  const [consent, setConsent] = useState<mydata.MyConsent | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void mydata.myConsent(supabase).then(r => { if (alive) setConsent(r.error ? undefined : r.data); });
    return () => { alive = false; };
  }, [supabase]);
  const view = consent === undefined ? null : overviewMydata(consent);
  return (
    <SetRow title="myDATA" desc={view?.kind === 'line' ? view.text : undefined}
      control={view && <Btn variant="secondary" onClick={onOpen}>{view.kind === 'card' ? 'Σύνδεση' : 'Άνοιγμα'}</Btn>} />
  );
}

function SettingsSection({ label, en, icon, children }: { label: string; en?: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Disclosure lazy className="set-item"
      summary={<><span className="set-item-ico" aria-hidden="true">{icon}</span><span className="set-item-title">{en ?? label}</span></>}>
      {children}
    </Disclosure>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ΠΡΟΣΒΑΣΗ ΛΟΓΙΣΤΗ: ΕΔΩ ΕΛΕΓΧΕΤΑΙ, ΔΕΝ ΔΙΝΕΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΥΠΗΡΧΕ. Το ΙΔΙΟ κουμπί «δημιουργία συνδέσμου» με τη Λογιστική, γραμμένο
// δεύτερη φορά και ήδη αποκλίνον: το upsert εδώ δεν έγραφε `expires_at` και η
// προεπιλογή της βάσης ισχύει ΜΟΝΟ σε insert. Δηλαδή μετά τις 180 ημέρες αυτό
// το κουμπί έλεγε «Αντιγράφηκε» και παρέδιδε ληγμένο σύνδεσμο· ο ιδιοκτήτης τον
// έστελνε, ο λογιστής έβλεπε «δεν είναι έγκυρος» και κανείς δεν ήξερε γιατί.
//
// ΤΙ ΚΑΝΕΙ ΤΩΡΑ ΚΑΙ ΓΙΑΤΙ ΑΥΤΟ. Η ΠΑΡΑΧΩΡΗΣΗ ζει στη Λογιστική, μέσα στη ροή
// όπου ετοιμάζεις τη χρήση και θέλεις να τη στείλεις. Οι Ρυθμίσεις απαντούν
// άλλη ερώτηση, τη μόνη που φέρνει κάποιον στα «Δεδομένα και απόρρητο»: ποιος
// βλέπει τα δεδομένα μου αυτή τη στιγμή και πώς του το κόβω. Ενα κουμπί ανά
// ερώτηση, καμία διπλή υλοποίηση.
//
// ΚΑΙ ΤΟ ΣΒΗΣΙΜΟ ΔΕΝ ΥΠΗΡΧΕ ΠΟΥΘΕΝΑ. Η «Ανάκληση» της Λογιστικής ΠΕΡΙΣΤΡΕΦΕΙ το
// κλειδί: σκοτώνει τον παλιό σύνδεσμο και γεννά αμέσως καινούριο, ζωντανό.
// Σωστό όταν αλλάζεις λογιστή· δεν είναι ανάκληση όταν θέλεις απλώς να πάψει
// να βλέπει κανείς. Μέχρι σήμερα η πύλη δεν έκλεινε ποτέ, μόνο άλλαζε κλειδαριά.
// ═══════════════════════════════════════════════════════════════════════════
export function AccountantAccess({ userId, embedded }: { userId: string; embedded?: boolean }) {
  const O = useAppEn('overview');
  const L = useAppEn('settings')?.accountant;
  const supabase = createClient();
  const [link, setLink] = useState<accountantLink.AccountantLink | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rotated, setRotated] = useState('');
  // Τα ανοίγματα του συνδέσμου (20261211100000). null: δεν ήρθε απάντηση, οπότε
  // η οθόνη δεν λέει τίποτα αντί να βεβαιώσει «κανένα άνοιγμα».
  const [seen, setSeen] = useState<accountantLink.LinkOpen[] | null>(null);
  useEffect(() => {
    accountantLink.current(supabase, userId).then(l => { setLink(l); setLoaded(true); });
    accountantLink.opens(supabase, userId).then(setSeen);
    accountantLink.rotation(supabase, userId).then(r => setRotated(r ? (L ? L.rotated(fd(r.at), L.why[r.reason] ?? r.reason) : accountantLink.rotatedSentence(r)) : ''));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Η ΑΝΑΚΛΗΣΗ ΤΟΥ ΣΥΝΔΕΣΜΟΥ ΚΟΒΕΙ ΚΑΙ ΤΑ ΓΡΑΦΕΙΑ. Γινόταν με ένα πάτημα,
  // χωρίς ερώτηση· η οθόνη έλεγε ακόμη «Σε βλέπουν: …» από κάτω. Τώρα
  // ρωτά, λέει ονομαστικά τι κόβεται και η ενότητα των γραφείων ξαναδιαβάζει.
  const cut = async () => {
    const firms = await import('@/lib/data/firms').then(m => m.ownerFirms(supabase));
    const names = firms.ok ? [...new Set(firms.data.filter(f => f.firmId).map(f => f.firmName ?? f.name))] : [];
    const list = names.length <= 1 ? names[0] : `${names.slice(0, -1).join(', ')} και ${names[names.length - 1]}`;
    if (!await confirmDialog(L ? { title: L.revokeTitle, message: L.revokeMsg(names), confirmLabel: L.revoke, tone: 'negative' } : {
      title: 'Ανάκληση πρόσβασης λογιστή',
      message: 'Ο σύνδεσμος του λογιστή σταματά να ανοίγει.'
        + (names.length ? ` Κόβεται και η πρόσβαση ${names.length === 1 ? 'του γραφείου' : 'των γραφείων'} ${list}: κανένα μέλος δεν βλέπει πια τα στοιχεία του λογαριασμού.` : '')
        + ' Ό,τι έχει ήδη καταχωρηθεί μένει στον λογαριασμό.',
      confirmLabel: 'Ανάκληση πρόσβασης', tone: 'negative',
    })) return;
    setBusy(true);
    const ok = await accountantLink.revoke(supabase, userId);
    setBusy(false);
    if (ok) { setLink(l => (l ? { ...l, live: false } : l)); window.dispatchEvent(new Event(accountantLink.FIRMS_CHANGED)); }
    else notifyError(L ? L.notRevoked : 'Η πρόσβαση δεν ανακλήθηκε');
  };

  // Η κατάσταση λέγεται με πρόταση, όχι με χρώμα: το πράσινο και το κόκκινο δεν
  // φέρουν νόημα σε αυτό το προϊόν και μια λέξη διαβάζεται και χωρίς αυτά.
  const state = !loaded ? ''
    : L ? (link?.live ? L.live(link.expiresAt ? fd(link.expiresAt) : null) : link ? L.lapsed : L.never)
    : link?.live ? `Ενεργή ${accountantLink.expiryLabel(link)}.`.replace(' .', '.')
    : link ? 'Καμία ενεργή πρόσβαση. Ο παλιός σύνδεσμος δεν απαντά.'
    : 'Καμία πρόσβαση δεν έχει δοθεί.';

  const desc = L ? L.desc : ACCOUNTANT_SEES;
  const body = (
    <>
      {state && (
        <div style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>
          {state}
        </div>
      )}
      {/* ΔΡΟΜΟΣ, ΟΧΙ ΟΔΗΓΙΑ (17/11/2026). Η γραμμή έλεγε «ο σύνδεσμος βγαίνει από
          τη Λογιστική» και ο χρήστης έψαχνε μόνος του πού. */}
      {loaded && !link?.live && (
        <div style={{ marginTop: T.sp.md }}>
          <Btn variant="secondary" onClick={sendToAccountant}>{O ? O.accountantSend : ACCOUNTANT_SEND_LABEL}</Btn>
        </div>
      )}
      {rotated && link?.live && (
        <div role="status" style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 6 }}>{rotated}</div>
      )}
      {/* ΠΟΤΕ ΑΝΟΙΞΕ (20261211100000). Ο ιδιοκτήτης βλέπει αν ο σύνδεσμος που
          έστειλε ανοίγει ακόμη και πότε, χωρίς διεύθυνση IP. Μόνο για τον
          ζωντανό σύνδεσμο: τα ανοίγματα είναι του τωρινού token (token_since). */}
      {link?.live && seen && (
        <AccountantOpens seen={seen} say={L?.opens} />
      )}
      {/* Η ΑΝΑΚΛΗΣΗ ΚΑΤΩ ΑΠΟ ΤΗΝ ΚΑΤΑΣΤΑΣΗ, ΟΧΙ ΔΙΠΛΑ ΣΤΗΝ ΠΕΡΙΓΡΑΦΗ (08/11/2026).
          Ως `control` το κουμπί των 170 εικονοστοιχείων άφηνε στα 390 μια στήλη
          δεκαπέντε γραμμάτων για την περιγραφή, που έσπαγε σε επτά σειρές. Ιδια
          θέση με την «Ανάκληση του γραφείου» από κάτω. */}
      {link?.live && (
        // Η σύνοψη των ανοιγμάτων από πάνω έχει ήδη τη σειρά των 44 με το κενό της.
        <div style={{ marginTop: seen ? T.sp.xs : T.sp.md }}>
          <Btn variant="secondary" onClick={cut} disabled={busy}>{busy ? (L ? L.revoking : 'Ανάκληση…') : (L ? L.revoke : 'Ανάκληση πρόσβασης')}</Btn>
        </div>
      )}
    </>
  );
  // Μέσα στην ερώτηση «βλέπει ή και καταχωρεί» ο τίτλος είναι της κάρτας· εδώ
  // μένει μόνο τι κάνει ο σύνδεσμος, πάνω από την κατάστασή του.
  if (embedded) return (
    <div>
      <div style={{ ...TT.bodySm, color: 'var(--text-tertiary)', marginBottom: T.sp.sm }}>{desc}</div>
      {body}
    </div>
  );
  return <SetRow title={L ? L.title : 'Πρόσβαση λογιστή'} desc={desc}>{body}</SetRow>;
}

// ── Τα ανοίγματα του συνδέσμου λογιστή ──────────────────────────────────────
// Το τελευταίο σε μία γραμμή, τα προηγούμενα κλειστά από κάτω: η ερώτηση που
// φέρνει εδώ είναι «άνοιξε;» και απαντιέται χωρίς άνοιγμα λίστας.
function AccountantOpens({ seen, say }: { seen: accountantLink.LinkOpen[]; say?: SettingsEn['accountant']['opens'] }) {
  const S = say ?? accountantLink.OPENS_SAY;
  const last = seen[0];
  // ΜΙΑ ΣΕΙΡΑ ΣΤΗΝ ΚΑΡΤΑ, ΤΑ ΥΠΟΛΟΙΠΑ ΚΛΕΙΣΤΑ (e2e:noa, 11/12/2026). Με γραμμή,
  // Disclosure και σημείωση η κάρτα ψήλωνε τρεις σειρές και το κείμενο του
  // γραφείου από κάτω γλιστρούσε κάτω από το κουμπί της Νόας στα 360.
  // ΦΑΙΝΕΤΑΙ ΟΤΙ ΑΝΟΙΓΕΙ: το globals.css κρύβει τον δείκτη κάθε <summary>,
  // οπότε η σύνοψη έχει δικό της βέλος που γυρίζει (`.po-opens`) και το «όλα».
  // Η εστίαση πληκτρολογίου είναι το κοινό `:focus-visible`.
  return (
    <details className="po-opens" style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>
      <summary style={{ ...TT.bodySm, cursor: 'pointer', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: T.sp.xs, width: 'fit-content' }}>
        <span>{S.last}: {last ? accountantLink.openWhen(last) : S.none}</span>
        <span style={{ color: 'var(--accent)' }}>· {S.all}</span>
        <ChevronDown size={16} aria-hidden="true" className="po-opens-chev" />
      </summary>
      {seen.length > 0 && (
        <ul aria-label={S.recent} className="po-opens-list" style={{ paddingLeft: T.sp.lg, display: 'grid', gap: T.sp.xs }}>
          {seen.map(o => <li key={o.at}>{accountantLink.openLine(o, S)}</li>)}
        </ul>
      )}
      <div style={{ color: 'var(--text-tertiary)', marginTop: T.sp.xs }}>{S.note}</div>
    </details>
  );
}

// ── Συγκατάθεση δεδομένων κοινότητας (opt-in), bare row ───────────────────
// Ήταν opt-out με προεπιλογή «ναι»: ο χρήστης συνεισέφερε χωρίς να το επιλέξει
// και, στην πράξη, χωρίς να το δει. Τώρα ξεκινά ΚΛΕΙΣΤΟ και η απόφαση
// καταγράφεται με χρονοσήμανση — το άρθρο 7§1 GDPR ζητά να μπορούμε να
// ΑΠΟΔΕΙΞΟΥΜΕ τη συγκατάθεση και μια προεπιλογή δεν αποδεικνύει τίποτα.
function MarketDataSharing({ userId }: { userId: string }) {
  const supabase = createClient();
  const M = useAppEn('settings')?.market;
  const [on, setOn] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    billing.profileOutcome<{ share_market_data: boolean | null }>(supabase, userId, 'share_market_data')
      .then(({ data, error }) => {
        // Σφάλμα ανάγνωσης ⇒ μένουμε στο ΚΛΕΙΣΤΟ. Fail-closed: ένα πρόβλημα
        // δικτύου δεν επιτρέπεται να δείξει τον διακόπτη ανοιχτό και να
        // παραπλανήσει τον χρήστη ότι συμμετέχει ή ότι δεν συμμετέχει.
        if (!error && data) setOn(data.share_market_data === true);
        setLoaded(true);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  const toggle = async (v: boolean) => {
    setOn(v);
    // Η ΧΡΟΝΟΣΗΜΑΝΣΗ ΜΕΝΕΙ ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΔΙΑΚΟΣΜΗΤΙΚΗ: το άρθρο 7§1 GDPR ζητά
    // να μπορούμε να ΑΠΟΔΕΙΞΟΥΜΕ πότε δόθηκε η συγκατάθεση. Απλώς δεν την
    // ανακοινώνει πια η οθόνη — ο διακόπτης λέει ήδη πού βρίσκεται.
    const { error } = await billing.save(supabase, userId,
      { share_market_data: v, share_market_data_decided_at: new Date().toISOString() });
    if (error) setOn(!v);   // επαναφορά αν η αποθήκευση απέτυχε
  };
  return (
    <SetRow title={M ? M.title : 'Συνεισφορά στα δεδομένα κοινότητας'}
      control={loaded ? <Toggle on={on} onChange={toggle} ariaLabel={M ? M.title : 'Συνεισφορά στα δεδομένα κοινότητας'} /> : null}
      desc={M ? M.desc : <>
        Τα ακίνητα του λογαριασμού συμμετέχουν <strong>ανώνυμα και συγκεντρωτικά</strong> στα δεδομένα αγοράς ανά περιοχή
        (διάμεση απόδοση και τιμή), ώστε κάθε ιδιοκτήτης να συγκρίνει ρεαλιστικά. Δεν κοινοποιείται ποτέ
        μεμονωμένο ακίνητο, διεύθυνση ή προσωπικό στοιχείο· εμφανίζονται μόνο περιοχές με τουλάχιστον πέντε
        ακίνητα. Κλειστό εξ ορισμού.
      </>} />
  );
}

// ── Οριστική διαγραφή λογαριασμού (μη αναστρέψιμη), bare block ─────────────
/**
 * Η ΟΘΟΝΗ ΕΒΓΑΖΕ ΣΥΜΠΕΡΑΣΜΑ ΓΙΑ ΚΑΤΙ ΠΟΥ ΔΕΝ ΓΙΝΟΤΑΝ ΠΟΤΕ. Οσο η βάση
 * προσπαθούσε να σβήσει αρχεία με τρόπο που η Supabase απαγορεύει, το «χωρίς
 * σφάλμα» εδώ σήμαινε μόνο «η βάση δεν παραπονέθηκε»: τα μισθωτήρια και οι
 * ταυτότητες έμεναν στους τέσσερις ιδιωτικούς κάδους, όλα, κάθε φορά.
 *
 * Τα αρχεία φεύγουν πλέον ΠΡΙΝ από τη βάση, μέσα από την /api/account/delete
 * και με τη συνεδρία του ίδιου του ανθρώπου. Οσα δεν προλάβουν μπαίνουν σε
 * ουρά. Ο χρήστης σταματά μόνο για αυτά τα δύο, όχι για το μηδέν.
 */
/** Ό,τι λέει το `leftoverText`, στα αγγλικά: οι ίδιοι κλάδοι, ο ίδιος αριθμός. */
function leftoverEn(D: SettingsEn['remove'], r: DeleteReport): string {
  if (r.ok === false) return `${D.leftoverBase} ${D.leftoverUnconfirmed}`;
  const n = r.files_queued;
  if (n === null || n === undefined) return `${D.leftoverBase} ${D.leftoverUncounted}`;
  return `${D.leftoverBase} ${D.leftoverFiles(D.file(fn(n), n === 1))}`;
}

function DeleteAccount() {
  const supabase = createClient();
  const D = useAppEn('settings')?.remove;
  const X = useAppEn('errors');
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leftover, setLeftover] = useState<string | null>(null);
  // Εχει ο χρήστης δεύτερο παράγοντα; Ο ίδιος έλεγχος με τις Ρυθμίσεις
  // ασφαλείας (listFactors) και τον κοινό κανόνα hasVerifiedFactor. Οταν ναι,
  // η διαγραφή θα ζητήσει το δεύτερο βήμα —route ΚΑΙ βάση— οπότε το προειδοποιεί
  // εδώ. Οταν όχι, δεν μπαίνει τίποτα στην οθόνη.
  const [has2fa, setHas2fa] = useState(false);
  useEffect(() => {
    let alive = true;
    supabase.auth.mfa.listFactors()
      .then(({ data }) => { if (alive) setHas2fa(hasVerifiedFactor(data?.all)); })
      .catch(() => { /* αγνόησε: η απουσία ένδειξης δεν κλειδώνει τίποτα */ });
    return () => { alive = false; };
  }, [supabase]);
  // Στα αγγλικά η λέξη είναι «DELETE»· στα ελληνικά μένει «ΔΙΑΓΡΑΦΗ».
  const word = D ? D.word : 'ΔΙΑΓΡΑΦΗ';
  const ready = confirmText.trim().toUpperCase() === word;

  const signOut = async () => {
    await supabase.auth.signOut();
    // Ο διακομιστής έσβησε τα πάντα· ο περιηγητής δεν μένει η τελευταία θέση
    // όπου επιβιώνουν προσωπικά δεδομένα τρίτων.
    leaveDevice();
    hardNavigate(deletedLanding(!!D));
  };

  /**
   * Η ΔΙΑΓΡΑΦΗ ΠΕΡΝΑΕΙ ΑΠΟ ΤΟΝ ΔΙΑΚΟΜΙΣΤΗ ΚΑΙ ΟΧΙ ΓΙΑ ΤΥΠΙΚΟΤΗΤΑ.
   *
   * Πριν, η οθόνη καλούσε κατευθείαν τη `delete_my_account`. Ο λογαριασμός
   * έφευγε, το προφίλ χρέωσης με το αναγνωριστικό της συνδρομής έφευγε μαζί
   * του και η ΚΑΡΤΑ ΣΥΝΕΧΙΖΕ ΝΑ ΧΡΕΩΝΕΤΑΙ — χωρίς λογαριασμό απέναντι και
   * χωρίς κουμπί για να σταματήσει. Η ακύρωση στον έμπορο θέλει το κλειδί
   * API, δηλαδή διακομιστή· η διαδρομή κάνει πρώτα εκείνη και μετά αυτό.
   */
  const del = async () => {
    if (!ready || busy) return;
    setBusy(true); setError(null);
    let payload: unknown = null;
    try {
      const res = await fetch('/api/account/delete', { method: 'POST' });
      payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = (payload as { error?: string } | null)?.error;
        setError(X ? X.say.accountNotDeleted : typeof msg === 'string' && msg ? msg : SAY.accountNotDeleted);
        setBusy(false); return;
      }
    } catch {
      setError(D ? D.offline : 'Ο λογαριασμός δεν διαγράφηκε. Χρειάζεται σύνδεση στο διαδίκτυο και νέα προσπάθεια.');
      setBusy(false); return;
    }
    const report = (payload ?? {}) as DeleteReport;
    // Ο λογαριασμός έχει ήδη φύγει, οπότε η αποσύνδεση γίνεται ούτως ή άλλως:
    // εδώ κρίνεται μόνο αν ο χρήστης θα δει πρώτα τι δεν σβήστηκε.
    if (shouldStop(report)) { setLeftover(D ? leftoverEn(D, report) : leftoverText(report, fn)); setBusy(false); return; }
    await signOut();
  };

  return (
    <SetRow title={D ? D.title : 'Διαγραφή λογαριασμού'}
      desc={D ? D.desc(D.files) : `Διαγράφει οριστικά τον λογαριασμό και όλα τα δεδομένα του: ακίνητα, ενοικιαστές, πελάτες, δαπάνες, λογαριασμούς, έγγραφα και αρχεία. Η ενέργεια δεν αναιρείται. Για αντίγραφο, πρώτα η εξαγωγή δεδομένων παραπάνω. ${FILES_NOT_IN_EXPORT}`}>
      {has2fa && !leftover && (
        // Μόνο για όποιον έχει δεύτερο παράγοντα: η διαγραφή θα τον ζητήσει,
        // οπότε ας μην τον ξαφνιάσει τη στιγμή της οριστικής πράξης.
        <div style={{ background: 'var(--info-soft)', border: '1px solid var(--info-border)', borderRadius: T.radius.inner, padding: '10px 12px', marginBottom: 12, fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.5 }}>
          {D ? D.mfa : 'Η διαγραφή θα ζητήσει τον κωδικό της εφαρμογής επαλήθευσης.'}
        </div>
      )}
      {leftover ? (
        // Ο λογαριασμός έφυγε, κάτι όμως έμεινε πίσω. Η αποσύνδεση περιμένει
        // τον χρήστη, ώστε το μήνυμα να μην περάσει με μια ανακατεύθυνση.
        <div style={{ background: 'var(--warning-soft)', border: '1px solid var(--warning-border)', borderRadius: T.radius.inner, padding: 16 }}>
          <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.sans, marginBottom: 12 }}>
            {leftover}
          </div>
          <Btn variant="secondary" onClick={signOut}>
            {D ? D.signOut : 'Αποσύνδεση'}
          </Btn>
        </div>
      ) : !open ? (
        // Ουδέτερο ως προεπιλογή, ώστε να μη «σπρώχνει» τον χρήστη προς την
        // έξοδο. Δεν είναι η οριστική πράξη — απλώς ανοίγει την επιβεβαίωση —
        // οπότε μένει δευτερεύον. Οι τέσσερις χειριστές που έβαφαν κόκκινο σε
        // hover/focus έφυγαν: η `.po-btn` ξέρει και `:focus-visible` και αφή.
        <Btn variant="secondary" onClick={() => setOpen(true)}>
          {D ? D.start : 'Διαγραφή λογαριασμού'}
        </Btn>
      ) : (
        <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: T.radius.inner, padding: 16 }}>
          <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.sans, marginBottom: 10 }}>
            {D ? D.confirm(D.word) : <>Επιβεβαίωση με τη λέξη <strong>ΔΙΑΓΡΑΦΗ</strong> στο πεδίο και μετά την οριστική διαγραφή.</>}
          </div>
          <input aria-label={D ? D.confirmAria : 'Επιβεβαίωση διαγραφής'} value={confirmText} onChange={e => setConfirmText(e.target.value)} placeholder={word} autoFocus className="po-field"
            style={{ ...settingsField, maxWidth: 260, marginBottom: 12 }} />
          {error && <div style={{ fontSize: 12, color: 'var(--negative)', fontFamily: T.font.sans, marginBottom: 10 }}>{error}</div>}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {/* Ουδέτερο ως προεπιλογή· κόκκινο μόνο στο hover/focus, όταν είναι ενεργό (γραμμένο ΔΙΑΓΡΑΦΗ). */}
            <button onClick={del} disabled={!ready || busy}
              onMouseEnter={e => { if (ready && !busy) { e.currentTarget.style.background = 'var(--negative)'; e.currentTarget.style.borderColor = 'var(--negative)'; e.currentTarget.style.color = 'var(--text-inverse)'; } }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.color = ready && !busy ? 'var(--text-primary)' : 'var(--text-tertiary)'; }}
              onFocus={e => { if (ready && !busy) { e.currentTarget.style.background = 'var(--negative)'; e.currentTarget.style.borderColor = 'var(--negative)'; e.currentTarget.style.color = 'var(--text-inverse)'; } }}
              onBlur={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.color = ready && !busy ? 'var(--text-primary)' : 'var(--text-tertiary)'; }}
              style={{ appearance: 'none', cursor: ready && !busy ? 'pointer' : 'not-allowed', padding: '9px 18px', borderRadius: T.radius.btn, border: '1px solid var(--border-default)', background: 'transparent', color: ready && !busy ? 'var(--text-primary)' : 'var(--text-tertiary)', fontFamily: T.font.sans, fontSize: 12, fontWeight: 700, transition: 'background 0.15s, color 0.15s, border-color 0.15s' }}>
              {busy ? (D ? D.deleting : 'Διαγραφή…') : (D ? D.final : 'Οριστική διαγραφή')}
            </button>
            <Btn variant="secondary" onClick={() => { setOpen(false); setConfirmText(''); setError(null); }} disabled={busy}>
              {D ? D.cancel : 'Ακύρωση'}
            </Btn>
          </div>
        </div>
      )}
    </SetRow>
  );
}


/**
 * Στοιχείο ταυτότητας που αλλάζει: κλειστό δείχνει την τιμή, ανοιχτό γίνεται πεδίο.
 *
 * ΗΤΑΝ ΓΡΑΜΜΕΝΟ ΔΥΟ ΦΟΡΕΣ ΚΑΙ ΤΟ «ΣΧΕΔΟΝ ΙΔΙΟ» ΦΑΙΝΟΤΑΝ. Η μία γραμμή έλεγε
 * για την κενή τιμή «—» και η άλλη «Δεν έχει οριστεί»· η μία κρατούσε το
 * μήνυμα σε πράσινο και η άλλη μόνο σε κόκκινο· η μία είχε ετικέτα «Νέο email»
 * στην επεξεργασία και η άλλη «Όνομα ή επωνυμία». Τέσσερις μικρές αποκλίσεις σε
 * δύο διαδοχικές γραμμές της ίδιας κάρτας. Τώρα μία φορά, με τα ίδια λόγια.
 */
function IdentityRow({ label, value, empty, type = 'text', placeholder, locked = false, hint, icon, onSave }: {
  label: string; value: string; empty: string; icon: React.ReactNode;
  type?: 'text' | 'email'; placeholder: string;
  locked?: boolean; hint?: string;
  onSave: (v: string) => Promise<{ ok: boolean; text: string } | null>;
}) {
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const P = useAppEn('settings')?.profile;

  const commit = async () => {
    const v = draft.trim();
    if (!v || v === value) { setEdit(false); return; }
    setBusy(true); setMsg(null);
    const res = await onSave(v);
    setBusy(false); setMsg(res);
    if (!res || res.ok) setEdit(false);
  };

  return (
    <div>
      {!edit ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: T.sp.lg }}>
          {/* Το εικονίδιο της γραμμής, όπως στις ενότητες από κάτω (.set-item-ico). */}
          <span className="set-item-ico" aria-hidden="true">{icon}</span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ ...TT.bodySm }}>{label}</div>
            <div style={{ ...TT.body, fontWeight: 600, color: value ? 'var(--text-primary)' : 'var(--text-tertiary)', marginTop: 2, overflowWrap: 'anywhere' }}>{value || empty}</div>
          </div>
          {/* Τόνος `quiet`: στην ηρεμία ήταν γκρι και όχι τονισμένο — μια σειρά
              ρύθμισης δεν θέλει μπλε στην άκρη της. */}
          <LinkBtn tone="quiet" onClick={() => { setDraft(value); setMsg(null); setEdit(true); }} disabled={locked}>
            {P ? P.change : 'Αλλαγή'}
          </LinkBtn>
        </div>
      ) : (
        <div>
          <div style={{ ...TT.bodySm, marginBottom: 6 }}>{label}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input type={type} autoFocus value={draft} onChange={e => setDraft(e.target.value)} className="po-field"
              aria-label={label} placeholder={placeholder} style={{ ...settingsField, flex: 1, minWidth: 200 }} />
            <Btn variant="primary" onClick={commit} disabled={busy}>{busy ? (P ? P.saving : 'Αποθήκευση…') : (P ? P.save : 'Αποθήκευση')}</Btn>
            <Btn variant="secondary" onClick={() => setEdit(false)} disabled={busy}>{P ? P.cancel : 'Ακύρωση'}</Btn>
          </div>
        </div>
      )}
      {msg && <div style={{ ...TT.bodySm, marginTop: 8, color: msg.ok ? 'var(--text-secondary)' : 'var(--negative)' }}>{msg.text}</div>}
      {/* Η εσοχή ακολουθεί το πλάτος του εικονιδίου (--set-ico-w), ώστε η υπόδειξη να
          ξεκινά στην ίδια άκρη με την τιμή, με ή χωρίς πλακίδιο. */}
      {hint && <div style={{ ...TT.caption, marginTop: 6, paddingLeft: edit ? 0 : `calc(var(--set-ico-w, 32px) + ${T.sp.lg}px)` }}>{hint}</div>}
    </div>
  );
}

// ── Προφίλ: email (επεξεργάσιμο) + όνομα (μία αλλαγή ανά μήνα) ─────────────
//
// ΤΟ ΑΦΜ ΕΦΥΓΕ ΑΠΟ ΕΔΩ. Εμφανιζόταν ως τρίτη γραμμή, μόνο για ανάγνωση, ενώ
// γράφεται και διορθώνεται στα «Στοιχεία τιμολόγησης». Ο χρήστης που ήθελε να
// το αλλάξει το έβλεπε εδώ και δεν είχε πού να το πατήσει· χειρότερα, αν άλλαζε
// τύπο παραστατικού σε «Απόδειξη», το πεδίο εξαφανιζόταν από την τιμολόγηση και
// έμενε ορατό μόνο εδώ, οριστικά αμετάβλητο. Το στοιχείο ζει σε ένα σημείο:
// εκεί που το γράφεις.
function ProfileCard({ userId, email, signupName }: {
  userId: string; email: string;
  /** Το όνομα της εγγραφής (user_metadata). Φαίνεται ώσπου να γραφτεί όνομα στο προφίλ, όπως στην πλαϊνή μπάρα. */
  signupName: string;
}) {
  const supabase = createClient();
  const P = useAppEn('settings')?.profile;
  const X = useAppEn('errors');
  const [name, setName] = useState('');
  const [changedAt, setChangedAt] = useState<string | null>(null);

  useEffect(() => {
    billing.profile<{ full_name: string | null; full_name_changed_at: string | null }>(
      supabase, userId, 'full_name, full_name_changed_at')
      .then(data => { if (data) { setName(data.full_name || ''); setChangedAt(data.full_name_changed_at || null); } });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Το ρολόι διαβάζεται ΜΙΑ φορά, στην προσάρτηση — όχι σε κάθε απόδοση.
  const [nowMs] = useState(() => Date.now());
  const daysLeft = nameDaysLeft(changedAt, nowMs);
  const nameLocked = daysLeft > 0;

  const saveEmail = async (v: string) => {
    const { error } = await supabase.auth.updateUser({ email: v });
    return error
      ? { ok: false, text: X ? X.say.changeFailed : SAY.changeFailed }
      : { ok: true, text: P ? P.emailSent : 'Στάλθηκε σύνδεσμος επιβεβαίωσης στη νέα διεύθυνση.' };
  };
  const saveName = async (v: string) => {
    // ΤΗ ΣΦΡΑΓΙΔΑ ΤΗ ΓΡΑΦΕΙ Η ΒΑΣΗ (20261110131000, lock_full_name_change). Ως
    // τις 10/11/2026 τη γραφε αυτή η οθόνη, οπότε ο κανόνας «μία φορά τον μήνα»
    // παρακαμπτόταν με απευθείας κλήση. Τώρα η βάση αρνείται με `full_name_locked`.
    const { error } = await billing.save(supabase, userId, { full_name: v });
    if (error) return { ok: false, text: nameLockedError(error) ? (P ? P.nameLocked : NAME_LOCKED_TEXT) : X && P ? X.failed(P.nameFailed, error) : failed('Το όνομα δεν αποθηκεύτηκε', error) };
    setName(v); if (name.trim()) setChangedAt(new Date().toISOString());
    return null;
  };

  return (
    <Section label={P ? P.title : 'Προφίλ'}>
      <SetList>
        <IdentityRow label={P ? P.email : 'Ηλεκτρονικό ταχυδρομείο'} value={email} empty={P ? P.notSet : ABSENT}
          type="email" placeholder={P ? P.emailPh : 'ονομα@email.com'} icon={<Mail size={16} />} onSave={saveEmail} />
        <IdentityRow label={P ? P.name : 'Όνομα ή επωνυμία'} value={name || signupName} empty={P ? P.notSet : ABSENT}
          placeholder={P ? P.namePh : 'Ονοματεπώνυμο'} locked={nameLocked} icon={<UserRound size={16} />} onSave={saveName}
          hint={P ? (nameLocked ? P.nameAgain(daysLeft) : P.nameLocked) : nameLocked
            ? `Το όνομα αλλάζει μία φορά τον μήνα. Ξανά σε ${daysLeft} ${daysLeft === 1 ? 'ημέρα' : 'ημέρες'}.`
            : NAME_LOCKED_TEXT} />
      </SetList>
    </Section>
  );
}

// ═══════════════════════════════════════════════════════════════════════════

// ΔΥΟ ΤΥΠΟΙ ΚΑΙ ΕΙΝΑΙ ΔΙΑΦΟΡΕΤΙΚΑ ΠΡΑΓΜΑΤΑ. Το `profileType` είναι αυτό που
// ΑΝΟΙΓΕΙ (ο επαγγελματικός τρόπος ανοίγει μόνο με το πακέτο του)· το
// `declaredType` είναι αυτό που ΕΠΕΛΕΞΕ ο χρήστης. Ο επιλογέας δούλευε με το
// πρώτο: δηλωμένος «Επαγγελματίας» χωρίς το πακέτο έβλεπε επιλεγμένο τον
// «Ιδιώτη» και το πάτημά του δεν αποθήκευε τίποτα, γιατί «ήταν ήδη εκεί».
export default function TabSettings({ propertyId, userId, profileType = 'individual', declaredType, onProfileChange, releaseFrom, onPlanChanged, planVersion = 0, onMydata, openPlans = false, onPlansShown }: {
  /** `null`: λογαριασμός χωρίς ακίνητο. Οι ενότητες που θέλουν ακίνητο δεν αποδίδονται. */
  propertyId: string | null; userId: string; profileType?: ProfileType; declaredType?: ProfileType; onProfileChange?: (v: ProfileType) => void; releaseFrom?: PlanId;
  /** Το πακέτο άλλαξε από εδώ (δοκιμαστής, αλλαγή πακέτου): ο πίνακας ξαναδιαβάζει το δικό του. */
  onPlanChanged?: () => void;
  /** Ανεβαίνει κάθε φορά που ο πίνακας ξαναδιάβασε το πακέτο: οι Ρυθμίσεις ξαναδιαβάζουν το δικό τους. */
  planVersion?: number;
  /** Ανοίγει τη σύνδεση myDATA («Μόνος μου») στις Δαπάνες. Χωρίς αυτό η γραμμή «Συνδέσεις» δεν φαίνεται. */
  onMydata?: () => void;
  /** Ηρθε από το «Δες τα πακέτα»: τα πακέτα ανοιχτά και μπροστά του. */
  openPlans?: boolean; onPlansShown?: () => void;
}) {
  const chosenType: ProfileType = declaredType ?? profileType;
  // Το αγγλικό λεξικό του Λογαριασμού, ή `null` στα ελληνικά (lib/i18n/appEn.tsx).
  const E = useAppEn('settings');
  const supabase = createClient();

  // Ταυτότητα λογαριασμού & χρέωσης
  const [accountEmail, setAccountEmail] = useState('');
  const [signupName, setSignupName] = useState('');
  // Ημερομηνία δημιουργίας λογαριασμού: βάση για τη δωρεάν δοκιμή 30 ημερών.
  const [accountCreatedAt, setAccountCreatedAt] = useState<string | null>(null);
  // Η πηγή της δοκιμής (`app_metadata.trial`): η έρευνα ιδιοκτητών δίνει μεγαλύτερη.
  const [trialSource, setTrialSource] = useState<unknown>(null);
  const [plan, setPlan] = useState('free');
  // Ο κύκλος της ζωντανής συνδρομής: τα «Πακέτα» ανοίγουν σε αυτόν (planRefresh.ts).
  const [paidCycle, setPaidCycle] = useState<BillingCycle | null>(null);
  const [partner, setPartner] = useState(false);
  const [compPlan, setCompPlan] = useState<string | null>(null);
  const [compUntil, setCompUntil] = useState<string | null>(null);
  /** Η σφραγίδα της δοκιμής: μόλις μπει, η τοπική δοκιμή δεν ισχύει πια. */
  const [trialUsedAt, setTrialUsedAt] = useState<string | null>(null);
  const [holdPlan, setHoldPlan] = useState<string | null>(null);
  // Οι θέσεις από συστάσεις μπαίνουν στο όριο, όπως ακριβώς στη βάση.
  const [bonusProps, setBonusProps] = useState<number | null>(null);
  const [bonusUntil, setBonusUntil] = useState<string | null>(null);
  const [holdUntil, setHoldUntil] = useState<string | null>(null);
  const [propertyCount, setPropertyCount] = useState<number | null>(null);
  const [inOrg, setInOrg] = useState(false);

  // Ρυθμίσεις ακινήτου (μόνο για την εξαγωγή τους σε φύλλο)
  const [s, setS] = useState<S>({});
  /** Η ανάγνωση των ρυθμίσεων απέτυχε: το `s` είναι άδειο επειδή ΔΕΝ ΞΕΡΟΥΜΕ, όχι επειδή δεν υπάρχει. */
  const [sUnread, setSUnread] = useState(false);

  // Προτιμήσεις εφαρμογής: κρατούνται ΟΛΕΣ, γράφεται πίσω το πλήρες αντικείμενο.
  const [prefs, setPrefs] = useState<AppPreferences>(DEFAULT_PREFERENCES);

  // Ενιαία «Διαχείριση συνδρομής»: σύγκριση πλάνων + στοιχεία τιμολόγησης, σε μία
  // αποκάλυψη (κλειστή ως προεπιλογή, ώστε να μη μοιάζει με λίστα).
  const [showManage, setShowManage] = useState(openPlans);
  const manageRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!openPlans) return;
    const t = setTimeout(() => { manageRef.current?.scrollIntoView({ block: 'start' }); onPlansShown?.(); }, 120);
    return () => clearTimeout(t);
  }, [openPlans, onPlansShown]);
  // Δεύτερος στόχος κύλισης, μέσα στην ίδια αποκάλυψη: η χρέωση. Χωρίς αυτόν,
  // κάθε CTA κατέληγε στην ΚΟΡΥΦΗ της ενότητας και το κουμπί που πατιέται από
  // τη μέση της σύγκρισης έστελνε τον χρήστη πίσω σε ό,τι μόλις διάβαζε.
  const billingRef = useRef<HTMLDivElement | null>(null);
  /** Το πακέτο που διάλεξε ο χρήστης στη σύγκριση, για να το αγοράσει από κάτω. */
  const [wantPlan, setWantPlan] = useState<PlanId | null>(null);
  const [wantCycle, setWantCycle] = useState<'monthly' | 'annual' | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [sheetNote, setSheetNote] = useState('');
  const [exportErr, setExportErr] = useState('');
  const [exportOk, setExportOk] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setAccountEmail(data.user?.email || '');
      setSignupName(String(data.user?.user_metadata?.full_name ?? '').trim());
      setAccountCreatedAt(data.user?.created_at ?? null);
      setTrialSource(data.user?.app_metadata?.trial ?? null);
    });
  }, [supabase.auth]);

  // ── ΤΟ ΠΑΚΕΤΟ ΞΑΝΑΔΙΑΒΑΖΕΤΑΙ, ΔΕΝ ΜΑΝΤΕΥΕΤΑΙ ────────────────────────────
  // Διαβαζόταν μία φορά στο άνοιγμα της καρτέλας. Μετά από αλλαγή πακέτου ή
  // επιστροφή από το ταμείο η σύγκριση και το όριο έδειχναν το παλιό ως την
  // επόμενη ανανέωση. Οι στήλες και η ανάγνωσή τους ζουν στο
  // lib/billing/planRefresh.ts: εδώ έλειπαν οι θέσεις από προσκλήσεις.
  const loadPlan = useCallback(() => {
    billing.profile<PlanProfileRow>(supabase, userId, PLAN_COLUMNS)
      .then(data => {
        if (!data) return;
        const f = planFieldsFromRow(data);
        setPlan(f.plan); setCompPlan(f.compPlan); setCompUntil(f.compUntil); setTrialUsedAt(f.trialUsedAt);
        setHoldPlan(f.holdPlan); setHoldUntil(f.holdUntil); setBonusProps(f.bonusProperties); setBonusUntil(f.bonusUntil);
        setPaidCycle(f.paidCycle);
      });
  }, [supabase, userId]);
  useEffect(() => { loadPlan(); }, [loadPlan, planVersion]);
  /** Η κάρτα χρέωσης άλλαξε το πακέτο: ο πίνακας ξαναδιαβάζει και ανεβάζει το `planVersion`. */
  const planChanged = useCallback(() => {
    if (onPlanChanged) onPlanChanged(); else loadPlan();
  }, [onPlanChanged, loadPlan]);

  useEffect(() => {
    supabase.from('referral_partners').select('user_id').eq('user_id', userId).maybeSingle()
      .then(({ data }) => setPartner(!!data));
    properties.count(supabase, userId).then(setPropertyCount);
    supabase.from('organization_members').select('id').eq('user_id', userId).eq('status', 'active').limit(1)
      .then(({ data }) => setInOrg((data?.length ?? 0) > 0));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // ── ΤΟ ΑΔΕΙΟ ΚΑΙ ΤΟ ΑΔΙΑΒΑΣΤΟ ΔΕΝ ΕΙΝΑΙ ΤΟ ΙΔΙΟ ─────────────────────────
  // Η ανάγνωση έγραφε `const { data }` κι πετούσε το σφάλμα. Το `s` έμενε `{}`
  // — ακριβώς ό,τι σημαίνει «αυτό το ακίνητο δεν έχει ρυθμίσεις ακόμη». Το
  // `s` όμως το διαβάζει ΜΟΝΟ η εξαγωγή, που σε άδειο λέει στον χρήστη «δεν
  // υπάρχει καμία καταχωρημένη ρύθμιση σε αυτό το ακίνητο»: μια ΒΕΒΑΙΩΣΗ για
  // κάτι που δεν ελέγχθηκε ποτέ. Ο ιδιοκτήτης που έχει συμπληρώσει ΑΦΜ,
  // παρόχους κι διαχειριστή διαβάζει ότι δεν έχει τίποτα· το πιστεύει.
  //
  // Το σχόλιο τριάντα γραμμές πιο κάτω περιγράφει ΤΟ ΙΔΙΟ σφάλμα σε
  // προηγούμενη μορφή του: «δεν μπορεί να ξεχωρίσει αν δεν έχει δεδομένα ή αν
  // η εξαγωγή χάλασε». Διορθώθηκε τότε η εξαγωγή· η ανάγνωση από πάνω της
  // έμεινε να λέει το ίδιο ψέμα.
  async function loadSettings() {
    if (!propertyId) return;
    const { data, error } = await supabase.from('property_settings').select('*').eq('property_id', propertyId).maybeSingle();
    setSUnread(!!error);
    if (data) setS(data);
  }
  // Οι προτιμήσεις είναι του λογαριασμού (useAppPreferences.ts): η τιμή του
  // ακινήτου διαβάζεται μία φορά ως εφεδρεία και γράφεται στον λογαριασμό.
  async function loadPrefs() {
    setPrefs(await readAccountPrefs(supabase, propertyId, userId));
  }

  // Δύο φορτώσεις του ίδιου ακινήτου, δηλωμένες ως μία.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const boot = useCallback(() => Promise.all([loadSettings(), loadPrefs()]), [propertyId]);
  useLoad(boot);

  const savePrefs = useCallback((next: AppPreferences) => saveAccountPrefs(supabase, next),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  []);
  const { state: prefsState, schedule: schedulePrefs } = useAutosave(savePrefs);

  function updatePrefs(partial: Partial<AppPreferences>) {
    setPrefs(prev => {
      const next = { ...prev, ...partial };
      schedulePrefs(next);
      return next;
    });
  }

  // Έξυπνη αλλαγή τύπου προφίλ (persist όπως πριν· η ειδοποίηση εμφανίζεται από το derived state)
  const setProfile = async (v: ProfileType) => {
    if (v === chosenType) return;
    // Ο τρόπος χρήσης είναι ΔΗΛΩΣΗ ΠΡΟΘΕΣΗΣ, όχι δικαίωμα — και γι' αυτό περνά
    // πάντα. Κανένα πακέτο δεν εξαρτάται πια από αυτόν: αγοράζονται όλα από
    // κάθε λογαριασμό και ο webhook ευθυγραμμίζει τον τρόπο με την αγορά.
    //
    // Οι επαγγελματικές δυνατότητες εξακολουθούν να ανοίγουν ΜΟΝΟ με το πλάνο:
    // το effProfileType στο page.tsx παραμένει «individual» όσο λείπει. Αλλάζει
    // μόνο ποιο πακέτο σου προτείνεται πρώτο.
    const prev = chosenType;
    onProfileChange?.(v);
    const { error } = await billing.save(supabase, userId, { profile_type: v });
    if (error) { onProfileChange?.(prev); return; } // επαναφορά αν απέτυχε
    // Δηλώθηκε επαγγελματίας χωρίς το πλάνο: δείχνουμε αμέσως τι λείπει.
    if (v === 'professional' && !planAtLeast(effPlan, 'agency')) openComparison();
  };

  // Ένα σημείο εισόδου: όλα τα CTA (διαχείριση, σύγκριση, «Δες τα πλάνα») ανοίγουν
  // την ίδια ενοποιημένη ενότητα.
  const openManage = () => {
    setShowManage(true);
    setTimeout(() => manageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  const openComparison = openManage;

  // ═══ ΤΟ ΚΟΥΜΠΙ ΤΗΣ ΣΥΓΚΡΙΣΗΣ ΠΗΓΑΙΝΕΙ ΠΛΕΟΝ ΚΑΠΟΥ ═══════════════════════
  //
  // Το κύριο κουμπί κάθε ανώτερης στήλης καλούσε `openManage`, ενώ ο μόνος
  // τρόπος να το δει κανείς είναι να είναι ΗΔΗ ανοιχτή η ενότητα (η σύγκριση
  // αποδίδεται μέσα στο `showManage`). Δηλαδή έθετε σε true κάτι που ήταν true
  // και κυλούσε στην κορυφή της ίδιας ενότητας: μία ενέργεια που ακύρωνε την
  // ανάγνωση αντί να την προχωρήσει.
  //
  // Το επόμενο βήμα είναι η χρέωση από κάτω: στοιχεία τιμολόγησης και το ταμείο
  // του εμπόρου. Εκεί οδηγεί και το πακέτο ταξιδεύει μαζί.
  const openBilling = (want?: PlanId, cycle?: 'monthly' | 'annual') => {
    setShowManage(true);
    if (cycle) setWantCycle(cycle);
    // ΠΟΙΟ ΠΑΚΕΤΟ ΤΑΞΙΔΕΥΕΙ ΜΑΖΙ ΜΕ ΤΗΝ ΚΥΛΙΣΗ. Χωρίς αυτό, η κάρτα χρέωσης
    // διάλεγε μόνη της — και η «λογική» προεπιλογή ήταν το ακριβότερο πακέτο
    // που επιτρέπει το προφίλ. Ο χρήστης πατούσε «Ιδιοκτήτης» και έβλεπε τιμή
    // «Ιδιοκτήτης+».
    if (want) setWantPlan(want);
    setTimeout(() => billingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  // ── ΜΙΑ ΕΠΙΛΟΓΗ, ΚΑΤΕΥΘΕΙΑΝ ΣΤΗΝ ΠΛΗΡΩΜΗ (28.09.2026) ─────────────────────
  // Χωρίς πληρωμένο πακέτο, το κουμπί της σύγκρισης ανοίγει αμέσως το ταμείο
  // με το πακέτο και τον κύκλο που διάλεξε ο χρήστης. Πριν, τον έστελνε στην
  // κάρτα χρέωσης να ξαναδιαλέξει και να πατήσει δεύτερο κουμπί.
  // Με συνδρομή που τρέχει, η αλλαγή περνά από την κάρτα χρέωσης: εκεί
  // γράφεται τι θα γίνει με τα χρήματα πριν πατηθεί το κουμπί.
  // Αν το ταμείο δεν ανοίξει για οποιονδήποτε λόγο, η κάρτα χρέωσης λέει γιατί.
  const choosePlan = async (want: PlanId, cycle: 'monthly' | 'annual') => {
    if (normalizePlan(plan) !== 'free' || choosing) { openBilling(want, cycle); return; }
    setChoosing(true);
    try {
      const res = await fetch(`/api/billing/checkout?plan=${want}&cycle=${cycle}`);
      const body = await res.json().catch(() => ({})) as { url?: string | null };
      if (body.url) { window.location.href = body.url; return; }
    } catch { /* η κάρτα χρέωσης από κάτω λέει τι συμβαίνει */ }
    setChoosing(false);
    openBilling(want, cycle);
  };

  const ent = { plan, profileType, partner, compPlan, compUntil, trialUsedAt, holdPlan, holdUntil, bonusProperties: bonusProps, bonusUntil, createdAt: accountCreatedAt, trialSource };
  const effPlan = effectivePlan(ent);
  const comp = activeComp(ent);
  // Η δωρεάν δοκιμή μετράει μόνο όσο δεν έχει ήδη πληρωμένο πλάνο (αλλιώς δεν
  // «ανυψώνει» τίποτα και δεν έχει νόημα να την ανακοινώνουμε).
  const trial = trialState(ent);
  const trialShowing = trial.active && normalizePlan(plan) === 'free' && !comp && !partner;
  const billingWords = useBillingWords();
  // Στα αγγλικά οι γραμμές δοκιμής και δωρεάν μηνών από το billingWords (φάση 14).
  const AW = E ? billingWords?.screens?.account ?? null : null;
  const propLimit = propertyLimit(ent);
  const propLimitLabel = propLimit === Infinity ? 'απεριόριστα' : String(propLimit);
  const atLimit = propLimit !== Infinity && (propertyCount ?? 0) >= propLimit;
  const nearLimit = propLimit !== Infinity && !atLimit && propLimit > 1 && (propertyCount ?? 0) >= propLimit - 1;
  const planMeta = PLANS[effPlan];
  const proEligible = planAtLeast(effPlan, 'agency');

  // ── Η ΕΞΑΓΩΓΗ ΡΥΘΜΙΣΕΩΝ ΗΤΑΝ ΧΩΜΑΤΕΡΗ ΤΗΣ ΒΑΣΗΣ ────────────────────────
  // Εγραφε `Object.entries` της γραμμής, δηλαδή έστελνε στον χρήστη ελληνικού
  // προϊόντος ένα φύλλο με στήλη «Πεδίο» γεμάτη `owner_afm`, `internet_plan`,
  // `user_id`, `created_at`. Και όταν το ακίνητο δεν είχε ακόμη γραμμή
  // ρυθμίσεων, κατέβαινε φύλλο με ΜΟΝΟ τις επικεφαλίδες: ο χρήστης πατά
  // «Εξαγωγή», ανοίγει το αρχείο και βρίσκει δύο άδειες στήλες. Δεν μπορεί να
  // ξεχωρίσει αν δεν έχει δεδομένα ή αν η εξαγωγή χάλασε.
  //
  // Τώρα φεύγουν μόνο τα πεδία που σημαίνουν κάτι για άνθρωπο, με ελληνικό
  // όνομα και στη σειρά που τα σκέφτεται· τα κλειδιά της βάσης δεν είναι
  // ρύθμιση. Και όταν δεν υπάρχει τίποτα, δεν κατεβαίνει αρχείο: το λέει.
  const exportSettingsSheet = () => {
    const rows = SETTINGS_FIELDS
      .map(([key, label]) => [label, String((s as Record<string, unknown>)[key] ?? '').trim()])
      .filter(([, value]) => value !== '');
    if (rows.length === 0) {
      setSheetNote(E ? (sUnread ? E.data.sheetFailed : E.data.sheetEmpty) : sUnread
        ? 'Δεν διαβάστηκαν οι ρυθμίσεις του ακινήτου, οπότε δεν ξέρουμε τι υπάρχει. Χρειάζεται ανανέωση της σελίδας.'
        : 'Δεν υπάρχει καμία καταχωρημένη ρύθμιση σε αυτό το ακίνητο.');
      return;
    }
    setSheetNote('');
    downloadTableXlsx(`Ρυθμίσεις ακινήτου ${athensToday()}`, {
      title: 'Ρυθμίσεις ακινήτου', headers: ['Ρύθμιση', 'Τιμή'], rows,
    });
  };

  const exportAll = async () => {
    if (exporting) return;
    setExporting(true); setExportErr(''); setExportOk('');
    const res = await exportAllData();
    setExporting(false);
    if (!res.ok) { setExportErr(E ? E.data.exportFailed : 'Η εξαγωγή δεν ολοκληρώθηκε. Δοκίμασε ξανά.'); return; }
    // ΤΙ ΚΑΤΕΒΗΚΕ, ΜΕ ΑΡΙΘΜΟΥΣ. Ένα αρχείο που εμφανίζεται στις λήψεις χωρίς
    // καμία ένδειξη δεν επιβεβαιώνει τίποτα — και σε αίτημα φορητότητας
    // δεδομένων ο χρήστης έχει κάθε λόγο να θέλει να ξέρει ότι πήρε τα πάντα.
    setExportOk(E ? E.data.exported(fn(res.rows ?? 0), fn(res.tables ?? 0)) : `Κατέβηκαν ${fn(res.rows ?? 0)} εγγραφές από ${fn(res.tables ?? 0)} πίνακες.`);
  };

  // Ο ΤΡΟΠΟΣ ΧΡΗΣΗΣ ΔΕΝ ΛΕΓΕΤΑΙ ΟΠΩΣ ΤΟ ΠΑΚΕΤΟ. Η κάρτα «Επαγγελματίας»
  // στεκόταν κάτω από το «Πακέτο Επαγγελματίας» της ίδιας ενότητας και ο
  // χρήστης δεν ήξερε ποιο από τα δύο διαλέγει. Οι κάρτες λένε για ποιον είναι.
  // Ο υπότιτλος κάθε κάρτας («Λίγα ακίνητα») έφυγε («πιο απλό»): ο τίτλος το λέει.
  const PROFILE_OPTS: { v: ProfileType; title: string }[] = [
    { v: 'individual', title: E ? E.plan.individual : 'Για ιδιόκτητα ακίνητα' },
    { v: 'professional', title: E ? E.plan.professional : 'Για πελάτες ή χαρτοφυλάκιο' },
  ];

  return (
    <Paper measure="form">

      {/* Ο ΥΠΟΤΙΤΛΟΣ ΑΠΑΡΙΘΜΟΥΣΕ ΤΙΣ ΕΝΟΤΗΤΕΣ ΠΟΥ ΕΠΟΝΤΑΙ. «Προφίλ, συνδρομή,
          ειδοποιήσεις, ασφάλεια και τα δεδομένα σου» — και από κάτω, με τη
          σειρά: Προφίλ, Συνδρομή, Ειδοποιήσεις, Ασφάλεια, Δεδομένα. Ο ίδιος
          κατάλογος δύο φορές, σε απόσταση σαράντα εικονοστοιχείων. Ο υπότιτλος
          λέει τώρα τι ΕΙΝΑΙ η σελίδα· τι περιέχει το λένε οι κεφαλίδες της. */}
      <PaperHead title={E ? E.title : 'Λογαριασμός'} />

      {/* ── 1. ΠΡΟΦΙΛ ─────────────────────────────────────────────────── */}
      <ProfileCard userId={userId} email={accountEmail} signupName={signupName} />

      {/* ── 2. ΣΥΝΔΡΟΜΗ (hero) ────────────────────────────────────────── */}
      <Section label={E ? E.plan.label : 'Πακέτο'}>
        {/* ΤΡΕΙΣ ΛΕΞΕΙΣ ΓΙΑ ΔΥΟ ΠΡΑΓΜΑΤΑ, ΣΤΗΝ ΙΔΙΑ ΚΑΡΤΑ. Το μετάλλιο έγραφε
            «ΙΔΙΟΤΗΤΑ · Επαγγελματίας» — που είναι ο ΤΡΟΠΟΣ ΧΡΗΣΗΣ, όχι το πακέτο
            — ακριβώς δίπλα στο «Πακέτο Επαγγελματίας», που είναι το πακέτο. Δύο
            διαφορετικά πράγματα με το ίδιο όνομα, σε απόσταση διακοσίων
            εικονοστοιχείων και ο ίδιος τρόπος χρήσης ξαναρωτιέται με κάρτες
            επιλογής τετρακόσια πιο κάτω. Χειρότερα, όποιος είχε πακέτο
            «Επαγγελματίας» με προφίλ «Ιδιώτη» διάβαζε «ΙΔΙΟΤΗΤΑ Ιδιώτης» πάνω από
            το «Πακέτο Επαγγελματίας» και δεν καταλάβαινε ποιο ισχύει.
            Και το μετάλλιο έφυγε κι αυτό: το πακέτο γράφεται με το όνομά του
            τρεις γραμμές πιο κάτω, οπότε το σήμα ήταν τέταρτη επανάληψη. */}
        {/* ═══ Η ΣΥΝΔΡΟΜΗ ΜΙΑ ΓΡΑΜΜΗ (αξιολόγηση σχεδίασης 3) ═══════════════════
            Η κάρτα έδειχνε όλη τη σκάλα των πακέτων με τα όρια ακινήτων και
            μπάρα χρήσης, ενώ η σελίδα της Συνδρομής δείχνει ξανά τα πακέτα. Στο
            Stripe οι ρυθμίσεις λένε «Plan: Pro · Manage». Εδώ: το πακέτο, πόσα
            ακίνητα από πόσα και η διαχείριση ένα πάτημα δεξιά. Το όριο που
            πλησιάζει μένει ορατό, γιατί αλλάζει τι κάνεις. */}
        <div className="set-plan-line" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div className="set-plan" style={{ minWidth: 0 }}>
            <span className="set-item-ico" aria-hidden="true"><BadgeCheck size={16} /></span>
            <span style={{ minWidth: 0 }}>
              <span className="set-plan-name">{E ? E.plan.name(effPlan) : planMeta.name}</span>
              {propertyCount != null && (
                <span className="set-plan-tag" style={{ fontVariantNumeric: 'tabular-nums', color: atLimit ? 'var(--warning-on-container)' : undefined }}>
                  {E ? <>{E.plan.count(propertyCount, propLimit === Infinity ? E.plan.unlimited : String(propLimit), propLimit === 1)}{atLimit ? E.plan.atLimit : nearLimit ? E.plan.nearLimit : ''}</> : <>{propertyCount} από {propLimitLabel} {propLimit === 1 ? 'ακίνητο' : 'ακίνητα'}{atLimit ? ' · στο όριο' : nearLimit ? ' · ένα ακόμη και φτάνεις το όριο' : ''}</>}
                </span>
              )}
            </span>
          </div>
          {/* ΔΕΥΤΕΡΕΥΟΝ: οι Ρυθμίσεις δεν έχουν μία κύρια κίνηση. */}
          <Btn variant="secondary" onClick={() => showManage ? setShowManage(false) : openManage()}>
            {showManage ? (E ? E.plan.close : 'Κλείσιμο') : (E ? E.plan.manage : 'Διαχείριση')}
          </Btn>
        </div>

        {/* ── Η ΤΟΠΙΚΗ ΔΟΚΙΜΗ, ΔΗΛΑΔΗ ΑΥΤΗ ΧΩΡΙΣ ΚΑΡΤΑ ──────────────────────
            ΤΟ ΠΛΑΙΣΙΟ ΔΕΝ ΕΜΦΑΝΙΖΕΤΑΙ ΠΟΤΕ ΣΕ ΟΠΟΙΟΝ ΕΧΕΙ ΔΩΣΕΙ ΚΑΡΤΑ και
            αυτό είναι που κάνει τη διατύπωση αληθινή. Το `trialState` σβήνει
            μόλις ο webhook σφραγίσει το `trial_used_at`, δηλαδή μόλις ο
            έμπορος δώσει τη δική του δοκιμή· από εκεί και πέρα μιλά η κάρτα
            της συνδρομής, που ξέρει την ημερομηνία της πρώτης χρέωσης.

            Ο λόγος γράφεται ΜΕΣΑ στην πρόταση («δεν έχεις δηλώσει μέσο
            πληρωμής»): έτσι, αν κάποτε σπάσει η σύζευξη, το κείμενο θα φαίνεται
            ψεύτικο αντί να είναι σιωπηλά ψεύτικο. */}
        {trialShowing && (
          <div style={{ marginTop: 14, display: 'flex', alignItems: 'flex-start', gap: 10, background: 'var(--accent-dim)', border: '1px solid var(--accent-border)', borderRadius: T.radius.inner, padding: '12px 14px' }}>
            <span className="acc-live-dot accent" style={{ width: 6, height: 6, background: 'var(--accent)', flexShrink: 0, marginTop: 6 }} />
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.55 }} lang={E && !AW ? 'el' : undefined} title={E && !AW ? E.plan.greekNote : undefined}>
              {AW && E ? fillWords(AW.trying, { plan: E.plan.name(effPlan), days: trial.daysLeft === 1 ? AW.oneMoreDay : fillWords(AW.moreDays, { n: trial.daysLeft }) }) : <>Δοκιμάζεις το <strong style={{ color: 'var(--text-primary)' }}>{PLANS[effPlan].name}</strong> για {trial.daysLeft === 1 ? 'ακόμη μία ημέρα' : `ακόμη ${trial.daysLeft} ημέρες`}, χωρίς χρέωση.</>}
              {/* ΤΙ ΓΙΝΕΤΑΙ ΣΤΗ ΛΗΞΗ ΤΟ ΛΕΝΕ ΟΙ ΟΡΟΙ, ΟΧΙ ΑΥΤΗ Η ΟΘΟΝΗ. Εγραφε με
                  το χέρι «τα δεδομένα σου ανέπαφα», ενώ με ενεργή χρέωση οι Οροι
                  λένε διαγραφή μετά την περίοδο χάριτος. Η πρόταση έρχεται από το
                  billingWords, όπως και στους Ορους· χωρίς απάντηση δεν λέγεται. */}
              {billingWords?.afterTrialShort ? <>{' '}{billingWords.afterTrialShort}</> : null}
            </div>
          </div>
        )}

        {/* Ενεργή δωρεάν πρόσβαση (κερδισμένοι μήνες) */}
        {comp && (
          <div style={{ marginTop: 14, display: 'flex', alignItems: 'flex-start', gap: 10, background: 'var(--positive-soft)', border: '1px solid var(--positive-border)', borderRadius: T.radius.inner, padding: '12px 14px' }}>
            <span className="acc-live-dot" style={{ width: 6, height: 6, background: 'var(--positive)', flexShrink: 0, marginTop: 6 }} />
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.55 }} lang={E && !AW ? 'el' : undefined} title={E && !AW ? E.plan.greekNote : undefined}>
              {/* «ΕΩΣ ΤΙΣ 1 ΙΑΝΟΥΑΡΙΟΥ 2100». Δύο λάθη σε μία φράση. Το «τις»
                  θέλει πληθυντικό ημερομηνιών, όχι «1 Ιανουαρίου». Και το 2100
                  δεν είναι ημερομηνία: είναι η τιμή που γράφει ο κώδικας όταν η
                  πρόσβαση δεν λήγει ποτέ. Ο χρήστης διάβαζε ένα αστείο εκεί που
                  περίμενε όρο. Ό,τι απέχει πάνω από δέκα χρόνια λέγεται με
                  λέξεις, γιατί αυτό ακριβώς σημαίνει. */}
              {/* ΚΑΙ ΧΩΡΙΣ «ΧΩΡΙΣ ΗΜΕΡΟΜΗΝΙΑ ΛΗΞΗΣ». Υπόσχεση αόριστης διάρκειας
                  δίπλα σε πακέτο δεν γράφεται· όταν δεν υπάρχει ημερομηνία, η
                  πρόταση απλώς δεν λέει ημερομηνία. */}
              {AW && E ? fillWords(AW.comp, { plan: E.plan.name(comp.plan), until: isOpenEnded(comp.until) ? '' : fillWords(AW.compUntil, { date: fd(comp.until) }) }) : <>Το «<strong style={{ color: 'var(--text-primary)' }}>{PLANS[comp.plan].name}</strong>» ισχύει χωρίς χρέωση
              {isOpenEnded(comp.until) ? null : <> έως και {fdLong(comp.until)}</>}, από το Πρόγραμμα πρόσκλησης.</>}
            </div>
          </div>
        )}

        {/* Τρόπος χρήσης: Ιδιώτης / Επαγγελματίας. ΜΕΣΑ ΣΤΗ «ΔΙΑΧΕΙΡΙΣΗ»
            («πιο απλό», 29/11/2026): δύο μεγάλες κάρτες επιλογής για κάτι που
            αλλάζει μία φορά στη ζωή του λογαριασμού δεν μένουν πάντα ανοιχτές. */}
        {showManage && <div style={divider}>
          {/* «Αλλάζει όποτε θέλεις» έφυγε (αξιολόγηση σχεδίασης 3): δύο κάρτες
              επιλογής το λένε μόνες τους. */}
          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.sans, marginBottom: partner ? 4 : 14 }}>{E ? E.plan.usage : 'Τρόπος χρήσης'}</div>
          {partner && (
            <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans, marginBottom: 14, lineHeight: 1.5 }}>{E ? E.plan.partner : 'Είσαι ενεργός συνεργάτης PROPERWISE.'}</div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 12 }}>
            {PROFILE_OPTS.map(o => {
              const on = chosenType === o.v;
              // ΧΩΡΙΣ ΛΟΥΚΕΤΟ. Η κάρτα διαλέγεται πάντα· αν λείπει το πακέτο, λέμε
              // ήσυχα ποιο το ανοίγει και ανοίγει η σύγκριση — δεν απαγορεύουμε.
              const needsPlan = o.v === 'professional' && !proEligible;
              return (
                <button key={o.v} onClick={() => setProfile(o.v)} className="acc-choice"
                  // ΤΕΣΣΕΡΑ ΣΗΜΑΔΙΑ ΕΠΙΛΟΓΗΣ ΑΡΚΟΥΝ (20.10.2026): χρώμα περιγράμματος,
                  // φόντο, τίτλος στον τόνο και το γεμάτο κυκλάκι. Ηταν και πέμπτο,
                  // λάμψη 3px, με περίγραμμα 1,5px που στις οθόνες 1x θολώνει
                  // ανάμεσα σε δύο γραμμές· και γέμισμα 16/15 που δεν ήταν ίσο.
                  style={{ textAlign: 'left', cursor: 'pointer', borderRadius: T.radius.card, padding: T.sp.lg, border: `1px solid ${on ? 'var(--accent)' : 'var(--border-default)'}`, background: on ? 'var(--accent-soft)' : 'var(--bg-surface)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: on ? 'var(--accent)' : 'var(--text-primary)', fontFamily: T.font.sans }}>{o.title}</span>
                    <span style={{ width: 20, height: 20, borderRadius: T.radius.pill, flexShrink: 0, border: `2px solid ${on ? 'var(--accent)' : 'var(--border-default)'}`, background: on ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {on && <svg aria-hidden="true" width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="var(--accent-text)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>}
                    </span>
                  </div>
                  {needsPlan && (
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, marginTop: 8 }}>{E ? E.plan.opensWith(E.plan.name('agency')) : <>Ανοίγει με το πακέτο «{PLANS.agency.name}».</>}</div>
                  )}
                </button>
              );
            })}
          </div>
        </div>}

        {/* ═══ Η ΠΡΟΩΡΗ ΠΡΟΣΒΑΣΗ ΕΦΥΓΕ ΑΠΟ ΕΔΩ ══════════════════════════════
            Δύο σειρές κειμένου για εφαρμογή κινητού που δεν έχει βγει και δεν
            έχει ημερομηνία, μέσα στην κάρτα που ο συνδρομητής ανοίγει για να
            αλλάξει πακέτο. Είναι όρος του πακέτου, όχι νέα: ζει στη σειρά
            «Πρόωρη πρόσβαση» του πίνακα δυνατοτήτων και στους Ορους Χρήσης,
            δηλαδή εκεί που τη διαβάζει όποιος τη ζητά. */}

      </Section>

      {/* Επωνυμία αναφορών (Επαγγελματίας): δική της ενότητα, χωρίς Card-in-Card. */}
      {profileType === 'professional' && (
        <ReportBranding userId={userId} plan={effPlan} onUpgrade={openComparison} />
      )}

      {/* Ενοποιημένη «Διαχείριση συνδρομής»: πρώτα η σύγκριση πλάνων (τι κερδίζεις),
          έπειτα τα στοιχεία τιμολόγησης και η χρέωση (νηφάλια). Μία αποκάλυψη. */}
      {showManage && (
        <div ref={manageRef} style={{ scrollMarginTop: 16 }}>
          <PlanComparison profileType={chosenType} currentPlan={effPlan} paidPlan={normalizePlan(plan)} paidCycle={paidCycle} propertyCount={propertyCount} onUpgrade={choosePlan} />
          <div ref={billingRef} style={{ scrollMarginTop: 16 }}><Billing userId={userId} wantPlan={wantPlan} wantCycle={wantCycle} onPlanChanged={planChanged} refreshKey={planVersion} propertyCount={propertyCount} /></div>
        </div>
      )}

      {/* ═══ Η ΣΕΙΡΑ ΤΩΝ ΕΝΟΤΗΤΩΝ ΑΛΛΑΞΕ ΚΑΙ ΕΙΝΑΙ ΑΠΟΦΑΣΗ ══════════════════
          «Η γνώμη σου» και «Τι έρχεται» κάθονταν ΑΝΑΜΕΣΑ στις ειδοποιήσεις και
          στην εμφάνιση: δύο μεγάλες, μόνιμα ανοιχτές κάρτες που έκοβαν στη μέση
          τη στήλη των έξι ελαχιστοποιημένων ρυθμίσεων. Όποιος κατέβαινε για την
          «Ασφάλεια» περνούσε πρώτα από ένα ερωτηματολόγιο και μια εφαρμογή
          κινητού που δεν έχει βγει ακόμη.
          Πρώτα ό,τι ρυθμίζεται, μετά ό,τι έρχεται και ό,τι μας λες. */}

      {/* Οι ενότητες ρυθμίσεων είναι ΜΙΑ λίστα γραμμών κάτω από έναν κανόνα, όχι
          κάρτα με γέμισμα μηδέν (σύστημα «Χαρτί», 11/12/2026). */}
      <Section label={E ? E.settingsLabel : 'Ρυθμίσεις'} className="set-group">
      {/* ── ΟΡΓΑΝΙΣΜΟΣ & ΟΜΑΔΑ (Επαγγελματίας ή μέλος ομάδας) ───────────── */}
      {(profileType === 'professional' || inOrg) && (
        <SettingsSection label="Οργανισμός και ομάδα" en={E?.sections.org[0]} icon={<Users size={16} />}>
          <OrgTeam userId={userId} />
        </SettingsSection>
      )}

      {onMydata && (
        <SettingsSection label="Συνδέσεις" icon={<Link2 size={16} />}>
          <SetList>
            <MydataSettingsRow onOpen={onMydata} />
          </SetList>
        </SettingsSection>
      )}

      <SettingsSection label="Ειδοποιήσεις" en={E?.sections.notifications[0]} icon={<Bell size={16} />}>
        <NotificationSettings userId={userId} />
      </SettingsSection>

      <SettingsSection label="Εμφάνιση και γλώσσα" en={E?.sections.appearance[0]} icon={<Palette size={16} />}>
        <SetList>
          {/* Η ΓΛΩΣΣΑ ΗΤΑΝ ΣΤΟΝ ΤΙΤΛΟ ΤΗΣ ΕΝΟΤΗΤΑΣ ΚΑΙ ΠΟΥΘΕΝΑ ΑΛΛΟΥ. Τώρα είναι η
              πρώτη της γραμμή (LanguageSetting.tsx). */}
          <LanguageSetting />
          {/* Η γλώσσα των email και των ειδοποιήσεων, χωριστά από της εφαρμογής
              (MsgLanguageSetting.tsx, user_metadata.msg_locale). */}
          <MsgLanguageSetting />
          <SetRow title={E ? E.theme.title : 'Θέμα'} desc={E ? E.theme.desc : 'Σκοτεινό ή φωτεινό στην εφαρμογή. Το site, η σύνδεση και το ταμείο μένουν σκοτεινά.'} control={<ThemeToggle />} />
          {/* Η ΡΥΘΜΙΣΗ «ΔΕΚΑΔΙΚΑ ΣΤΑ ΠΟΣΑ» ΕΦΥΓΕ ΚΑΙ ΔΕΝ ΕΛΕΙΨΕ ΣΕ ΚΑΝΕΝΑΝ.
              Δεν τη διάβαζε ΟΥΤΕ ΕΝΑ σημείο της εφαρμογής: ο χρήστης άλλαζε την
              επιλογή, η οθόνη έδειχνε ότι αποθηκεύτηκε και δεν συνέβαινε τίποτα.
              Ένας διακόπτης που δεν κάνει τίποτα είναι χειρότερος από απόντα —
              διδάσκει ότι οι ρυθμίσεις δεν μετράνε.
              Τα ποσά γράφονται πάντα με δύο δεκαδικά, γιατί αλλιώς η υποδιαστολή
              κάθεται σε άλλη θέση σε κάθε γραμμή και η στήλη σπάει. */}
          <SetRow title={E ? E.horizon.title : 'Ορίζοντας προθεσμιών'} desc={E ? E.horizon.desc : 'Πόσο μπροστά κοιτά η λίστα «Εκκρεμότητες» της Επισκόπησης. Ό,τι είναι μακρύτερα ζει στο Ημερολόγιο· οι ληξιπρόθεσμες εμφανίζονται πάντα.'}
            control={<div style={{ width: 264 }}>
              <CustomSelect ariaLabel={E ? E.horizon.title : 'Ορίζοντας προθεσμιών'} value={String(prefs.agendaHorizonDays)}
                onChange={v => updatePrefs({ agendaHorizonDays: Number(v) as AppPreferences['agendaHorizonDays'] })}
                options={[
                  { value: '30',  label: 'Επόμενος μήνας (30 ημέρες)' },
                  { value: '60',  label: 'Δύο μήνες (60 ημέρες)' },
                  { value: '90',  label: 'Τρίμηνο (90 ημέρες)' },
                  { value: '180', label: 'Εξάμηνο (180 ημέρες)' },
                  { value: '365', label: 'Ολόκληρο έτος (365 ημέρες)' },
                ].map(o => (E ? { value: o.value, label: E.horizon.days(E.horizon.options[o.value], Number(o.value)) } : o))} />
            </div>} />
          {/* Η ΚΙΝΗΣΗ ΚΑΙ ΤΟ ΜΕΓΕΘΟΣ ΚΕΙΜΕΝΟΥ ΠΗΓΑΝ ΣΤΗΝ «ΠΡΟΣΒΑΣΙΜΟΤΗΤΑ» από κάτω,
              μαζί με την υψηλή αντίθεση και την ανάγνωση ποσών. Οποιος τα
              ψάχνει, ψάχνει αυτή τη λέξη. */}
          {/* ── ΤΟ «ΑΠΛΟΠΟΙΗΜΕΝΟ ΜΕΝΟΥ» ΕΦΥΓΕ ΑΠΟ ΕΔΩ ────────────────────────
              Η ίδια προτίμηση ρυθμιζόταν σε δύο σημεία, με δύο ονόματα και
              ΑΝΤΙΣΤΡΟΦΗ πολικότητα: στην πλαϊνή μπάρα ως «Όλες οι καρτέλες» /
              «Λιγότερες καρτέλες» κι εδώ ως διακόπτης που είναι ΑΝΟΙΧΤΟΣ όταν
              το `navShowAll` είναι ψευδές. Ο χρήστης που πατούσε «Όλες οι
              καρτέλες» στη μπάρα και ερχόταν εδώ, έβρισκε έναν διακόπτη που
              είχε κλείσει μόνος του.
              Μένει η μπάρα: εκεί γίνεται η ενέργεια και εκεί φαίνεται αμέσως
              το αποτέλεσμά της. Μια ρύθμιση που τη βλέπεις να συμβαίνει δεν
              χρειάζεται δεύτερο διακόπτη σε άλλη οθόνη. */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 18 }}>
            {/* Η «Γλώσσα: Ελληνικά» έφυγε από εδώ: η γλώσσα έχει πλέον δική της γραμμή, πρώτη στην ενότητα. */}
            <span style={{ ...TT.caption }}>{E ? E.currency : 'Νόμισμα: ευρώ (€)'}</span>
            <SaveNote state={prefsState} />
          </div>
        </SetList>
      </SettingsSection>

      <SettingsSection label="Προσβασιμότητα" en={E?.sections.a11y[0]} icon={<Accessibility size={16} />}>
        <AccessibilitySettings />
      </SettingsSection>

      <SettingsSection label="Ασφάλεια" en={E?.sections.security[0]} icon={<ShieldCheck size={16} />}>
        <SecuritySettings />
      </SettingsSection>

      <SettingsSection label="Δραστηριότητα" en={E?.sections.activity[0]} icon={<History size={16} />}>
        <ActivityLog />
      </SettingsSection>

      <SettingsSection label="Δεδομένα και απόρρητο" en={E?.sections.data[0]} icon={<Database size={16} />}>
        <SetList>
          {/* Η ΕΙΣΑΓΩΓΗ ΠΡΩΤΗ. Ολα τα υπόλοιπα εδώ βγάζουν δεδομένα προς τα έξω
              ή τα κλείνουν· αυτό είναι το μόνο που τα φέρνει μέσα και είναι το
              πρώτο που θα ψάξει όποιος διάβασε γι' αυτό. */}
          <InboundAddress userId={userId} />
          {/* Η ίδια ιδέα προς την άλλη κατεύθυνση: το email φέρνει δεδομένα
              ΜΕΣΑ, το ημερολόγιο βγάζει τις προθεσμίες ΕΞΩ, εκεί που ο
              ιδιοκτήτης κοιτάζει ήδη κάθε μέρα. */}
          <CalendarFeedRow userId={userId} />
          <SetRow title={E ? E.data.exportAll : 'Εξαγωγή όλων των δεδομένων'} desc={E ? E.data.exportAllDesc(E.remove.files) : `Όλες οι εγγραφές του λογαριασμού σε ένα αρχείο JSON, για μεταφορά σε άλλη υπηρεσία. ${FILES_NOT_IN_EXPORT}`}
            control={<Btn variant="secondary" onClick={exportAll} disabled={exporting}>{exporting ? (E ? E.data.exporting : 'Εξαγωγή…') : (E ? E.data.exportAllBtn : 'Εξαγωγή όλων')}</Btn>}>
            {exportErr && <div style={{ ...TT.bodySm, color: 'var(--negative)' }}>{exportErr}</div>}
            {exportOk && <div style={{ ...TT.bodySm }}>{exportOk}</div>}
          </SetRow>
          {propertyId && <SetRow title={E ? E.data.sheet : 'Εξαγωγή ρυθμίσεων ακινήτου'} desc={E ? E.data.sheetDesc : 'Ιδιοκτήτης, πάροχοι, διαχειριστής και ασφάλεια, σε Excel.'}
            control={<Btn variant="secondary" onClick={exportSettingsSheet}>{E ? E.data.sheetBtn : 'Εξαγωγή Excel'}</Btn>}>
            {sheetNote && <div style={{ ...TT.bodySm }}>{sheetNote}</div>}
          </SetRow>}
          {/* Η ΕΡΩΤΗΣΗ «ΒΛΕΠΕΙ Ή ΚΑΙ ΚΑΤΑΧΩΡΕΙ» ΖΕΙ ΜΕ ΤΑ ΓΡΑΦΕΙΑ (FirmAccess.tsx): ο σύνδεσμος
              είναι η μία απάντηση, το γραφείο με το επίπεδό του η άλλη (εύρημα 19). */}
          <AccountantChoice see={<AccountantAccess userId={userId} embedded />} />
          {MydataConsent && <MydataConsent userId={userId} />}
          <MarketDataSharing userId={userId} />
          {/* Η εμπιστοσύνη δεν είναι μόνο για τη σελίδα πωλήσεων: ο υπάρχων χρήστης
              πρέπει να βρίσκει με ένα κλικ πού ζουν τα δεδομένα του και ποιοι είμαστε. */}
          <SetRow title={E ? E.data.where : 'Πού φυλάσσονται τα δεδομένα'}
            desc={E ? E.data.whereDesc : 'Ποιοι είμαστε, σε ποια χώρα βρίσκονται τα δεδομένα, ποιος μπορεί να τα δει και τι δεν κάνουμε ποτέ μ’ αυτά.'}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <a href={E ? '/en/trust' : '/trust'} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}><Btn variant="secondary">{E ? E.data.who : 'Ποιοι είμαστε'}</Btn></a>
              <a href={E ? '/en/privacy' : '/privacy'} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}><Btn variant="ghost">{E ? E.data.privacy : 'Πολιτική απορρήτου'}</Btn></a>
              <a href={E ? '/en/terms' : '/terms'} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}><Btn variant="ghost">{E ? E.data.terms : 'Όροι χρήσης'}</Btn></a>
            </div>
          </SetRow>
          <DeleteAccount />
        </SetList>
      </SettingsSection>

      {/* ── ΓΡΑΨΕ ΜΑΣ, ΩΣ ΓΡΑΜΜΗ ΤΗΣ ΛΙΣΤΑΣ (Μ17· «πιο απλό», 29/11/2026) ──
          Μία φόρμα με «Πρόβλημα / Ιδέα» (WriteToUs.tsx). Ηταν πάντα ανοιχτή κάτω
          από τη λίστα και η «Αποστολή» της ήταν το μόνο γεμάτο κουμπί της
          σελίδας. Τώρα ανοίγει όταν τη ζητήσεις. Το «Τι έρχεται» δεν είναι
          ρύθμιση: ζει μέσα στη «Γράψε μας», κάτω από τη φόρμα, κλειστό. */}
      <SettingsSection label="Γράψε μας" en={E?.writeUs.title} icon={<MessageSquare size={16} />}>
        <WriteToUs plan={releaseFrom} en={E?.writeUs} />
        <div style={{ marginTop: T.sp.lg }}>
          <Disclosure lazy summary={E ? E.sections.roadmap[0] : 'Τι έρχεται'}>
            <SettingsRoadmap userId={userId} releaseFrom={releaseFrom} bare />
          </Disclosure>
        </div>
      </SettingsSection>

      <AdminMetricsGate render={(label, body) => <SettingsSection label={label} icon={<ChartColumn size={16} />}>{body}</SettingsSection>} />

      </Section>

    </Paper>
  );
}
