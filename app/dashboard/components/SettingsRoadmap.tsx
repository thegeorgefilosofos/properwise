'use client';

// ═══════════════════════════════════════════════════════════════════════════
// SettingsRoadmap, «Τι έρχεται». Αντικαθιστά το παλιό block «Ενσωματώσεις»:
// αντί να απαριθμεί τι ήδη δουλεύει, λέει τι ετοιμάζεται, χωρίς ημερομηνίες και
// χωρίς ψεύτικα «σύνδεσε». Πρώτη θέση έχει η εφαρμογή κινητού, που σήμερα
// εγκαθίσταται ήδη στην αρχική οθόνη. Μπαίνει μέσα σε υπάρχουσα Card, οπότε
// ξεκινά με διαχωριστικό.
// ═══════════════════════════════════════════════════════════════════════════

import BrandMark from '@/components/BrandMark'
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
// Το προφίλ χρέωσης έχει ένα σπίτι: lib/data/billing.
import * as billing from '@/lib/data/billing';
import { hasEarlyAccess, FIRST_IN_LINE } from '@/lib/billing/rollout';
import { PLANS, PLAN_ORDER, type PlanId } from '@/lib/billing/plans';

/** Τα υπόλοιπα πακέτα προτεραιότητας, μετά το πρώτο της σειράς. */
const EARLY_REST = PLAN_ORDER.filter(p => hasEarlyAccess(p) && p !== FIRST_IN_LINE).map(p => `το «${PLANS[p].name}»`).join(' και ');
import { T, Btn, Chip, fixedCols } from '@/components/Theme';
import { hy } from '@/components/Hyphen';
import { canPrompt, runPrompt, onHomeScreen, INSTALL_EVENT } from '@/lib/pwa/install';
import { notify, notifyError } from '@/components/Toast';
import { BANK_LINK_TITLE, BANK_LINK_TAGLINE } from '@/lib/bank/link';
import { Landmark } from 'lucide-react';
import { useAppEn } from '@/lib/i18n/appEn';

type ChipTone = 'accent' | 'neutral';

interface RoadItem { name: string; line: string; detail: string; chip: string; tone: ChipTone }

// ΤΙ ΑΦΑΙΡΕΘΗΚΕ ΚΑΙ ΓΙΑΤΙ
//
// «Πληρωμές εντός εφαρμογής», με chip «Σε ανάπτυξη»: η στρατηγική το αποκλείει
// ρητά («Δεν επεξεργαζόμαστε πληρωμές. Ρυθμιστικό βάρος δυσανάλογο με το
// όφελος», docs/STRATEGY.md §5). Ένα roadmap που υπόσχεται κάτι που δεν θα γίνει
// δεν είναι roadmap, είναι διαφήμιση — και μάλιστα ήταν το ΠΡΩΤΟ που έβλεπε ο
// χρήστης, με το εντονότερο chip.
//
// «Ζωντανά δεδομένα αγοράς από επίσημες πηγές»: τα ίδια δεδομένα περιγράφονται
// διακόσιες γραμμές πιο κάτω, στην ίδια σελίδα, ως ΑΝΩΝΥΜΗ ΣΥΝΕΙΣΦΟΡΑ ΧΡΗΣΤΩΝ με
// ελάχιστο πέντε ακίνητα (TabSettings → MarketDataSharing). Δύο ασυμβίβαστες
// ιστορίες για το ίδιο πράγμα· έμεινε η αληθινή.
//
// «Δεδομένα αγοράς από την κοινότητα», με chip «Σχεδιάζεται»: λειτουργεί ήδη.
// Ο διακόπτης συμμετοχής ζει στα «Δεδομένα και απόρρητο» (TabSettings →
// MarketDataSharing) και οι Αποδόσεις δείχνουν τα συγκεντρωτικά της περιοχής
// (`community_market_stats`). Ενα «έρχεται» για κάτι που υπάρχει λέει στον
// χρήστη ότι δεν το έχει.
//
// «Channel manager δύο κατευθύνσεων», με chip «Σύντομα» και ονόματα τρίτων
// πλατφορμών: οι λειτουργίες βραχυχρόνιας μίσθωσης είναι δεύτερο κύμα, χωρίς
// νέες υποσχέσεις. Ένα «Σύντομα» χωρίς πλάνο πίσω του είναι δέσμευση που
// κανείς δεν ανέλαβε.
const ITEMS: RoadItem[] = [
  {
    // Όνομα και υπότιτλος από lib/bank/link.ts, ίδια με το πλακίδιο των Δαπανών.
    // Καμία υπόσχεση αυτόματης αντιστοίχισης: κάθε κίνηση την επιβεβαιώνεις εσύ.
    name: BANK_LINK_TITLE,
    line: `${BANK_LINK_TAGLINE}.`,
    detail: 'Συνδέεις τον λογαριασμό σου από τη σελίδα της τράπεζάς σου, μόνο για ανάγνωση. Κάθε κίνηση εμφανίζεται έτοιμη και την καταχωρείς εσύ με ένα πάτημα.',
    chip: 'Σύντομα διαθέσιμο', tone: 'neutral',
  },
];

// `releaseFrom`: το ενεργό πακέτο (effectivePlan) για τη σειρά διάθεσης.
export default function SettingsRoadmap({ userId, releaseFrom = 'free', bare }: {
  userId: string; releaseFrom?: PlanId;
  /** Χωρίς τη δική του επικεφαλίδα: ζει σε γραμμή των Ρυθμίσεων, που τη γράφει ήδη. */
  bare?: boolean;
}) {
  const AC = useAppEn('account');
  const mobileEarly = hasEarlyAccess(releaseFrom);
  const supabase = createClient();
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  // Η πρόσκληση του περιηγητή, αν υπάρχει: τότε οι οδηγίες γίνονται κουμπί.
  const [installable, setInstallable] = useState(false);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    // `onHomeScreen` και όχι `isInstalled`: μετά το «Εγκατάσταση» ο χρήστης μένει
    // στην καρτέλα του περιηγητή, που δεν γίνεται ποτέ «standalone». Η κάρτα
    // γύριζε στις οδηγίες χειροκίνητης εγκατάστασης για κάτι που μόλις έγινε.
    const sync = () => { setInstallable(canPrompt()); setInstalled(onHomeScreen()); };
    sync();
    window.addEventListener(INSTALL_EVENT, sync);
    return () => window.removeEventListener(INSTALL_EVENT, sync);
  }, []);

  // Στο mount: αν ο χρήστης έχει ήδη δηλώσει ενδιαφέρον, δείξε κατευθείαν το
  // επιβεβαιωμένο state. Σφάλματα σιωπηλά (χωρίς alert).
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await billing.profile<{ wants_mobile?: boolean }>(supabase, userId, 'wants_mobile');
        const wants = data?.wants_mobile;
        if (alive && wants) setConfirmed(true);
      } catch {
        /* σιωπηλά */
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const joinList = async () => {
    if (busy || confirmed) return;
    setBusy(true);
    try {
      // Καταγράφεται στη λίστα αναμονής με το email του, για πραγματικό ενημερωτικό
      // email στην κυκλοφορία της εφαρμογής (η RPC κρατά και το wants_mobile).
      const { error } = await supabase.rpc('join_mobile_waitlist');
      if (!error) setConfirmed(true);
    } catch {
      /* σιωπηλά */
    } finally {
      setBusy(false);
    }
  };

  // Έξοδος από τη λίστα (αν μετάνιωσε)· μπορεί να ξαναμπεί όποτε θέλει.
  const leave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc('leave_mobile_waitlist');
      if (error) throw error;
      setConfirmed(false);
      notify((AC ? AC.youLeftTheList : 'Βγήκες από τη λίστα. Μπορείς να ξαναμπείς όποτε θέλεις.'));
    } catch {
      // Εδώ όχι σιωπηλά: ο χρήστης ζήτησε ρητά κάτι και πρέπει να ξέρει ότι
      // είναι ακόμη στη λίστα.
      notifyError((AC ? AC.youDidnTLeave : 'Δεν βγήκες από τη λίστα. Δοκίμασε ξανά.'));
    } finally {
      setBusy(false);
    }
  };

  const toggle = (i: number) => setOpen(p => ({ ...p, [i]: !p[i] }));

  return (
    <div>
      {/* Επικεφαλίδα ενότητας */}
      {!bare && <div className="acc-section" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-secondary)', fontFamily: T.font.sans }}>{AC ? AC.whatSComing : 'Τι έρχεται'}</span>
        </div>
        {/* ΕΙΚΟΣΙ ΔΥΟ ΛΕΞΕΙΣ ΓΙΑ ΝΑ ΠΟΥΝ «ΧΩΡΙΣ ΗΜΕΡΟΜΗΝΙΕΣ». Η πρώτη πρόταση
            έλεγε ξανά την επικεφαλίδα «Τι έρχεται»· η δεύτερη περιέγραφε την
            πολιτική της λίστας, που ο χρήστης τη βλέπει ούτως ή άλλως: κανένα
            από τα τρία στοιχεία δεν έχει ημερομηνία. Μένει η μία λέξη που δεν
            φαίνεται από μόνη της. */}
        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5, marginTop: 4 }}>{AC ? AC.noDates : 'Χωρίς ημερομηνίες.'}</div>
      </div>}

      {/* HERO, η εφαρμογή κινητού */}
      <div
        className="acc-section"
        style={{
          position: 'relative', overflow: 'hidden',
          background: 'var(--surface-hero)', border: '1px solid var(--border-raised)',
          borderRadius: T.radius.card, boxShadow: 'var(--highlight-inset), var(--elev-2)',
          padding: T.sp.lg, marginBottom: 16, animationDelay: '60ms',
        }}
      >
        {/* Εδώ ζούσε ένα περίγραμμα κινητού στο 10%, κομμένο στην πάνω δεξιά
            γωνία της κάρτας. Δεν έλεγε τίποτα και διαβαζόταν ως σφάλμα
            εμφάνισης, ένα αδέσποτο πλαίσιο πάνω από τον τίτλο. */}

        <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
          {/* App-icon tile με το «P» mark. Στο τηλέφωνο κρύβεται (globals.css,
              .rm-app-ico): κρατούσε στήλη 60 εικονοστοιχείων σε όλο το ύψος της
              κάρτας και η οδηγία εγκατάστασης στρίμωχνε σε οκτώ σειρές. */}
          <div
            aria-hidden
            className="rm-app-ico"
            style={{
              width: 46, height: 46, borderRadius: T.radius.popup, flexShrink: 0,
              background: 'var(--accent)', color: 'var(--on-tone)',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: 'var(--highlight-inset), var(--elev-1)',
            }}
          >
            <BrandMark size={26} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {/* Περιγραφή, όχι όνομα προϊόντος: το «PROPERWISE Mobile» δίπλα
                  σε «iOS» και «Android» διαβαζόταν ως εφαρμογή στα καταστήματα. */}
              <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.sans, letterSpacing: '-0.01em' }}>{AC ? AC.mobileApp : 'Εφαρμογή κινητού'}</span>
              <Chip tone="accent">
                <span className="acc-live-dot accent" aria-hidden style={{ width: 6, height: 6, background: 'var(--accent)', display: 'inline-block' }} />{AC ? AC.inDevelopment : 'Σε ανάπτυξη'}</Chip>
            </div>

            <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5, margin: '8px 0 0' }}>{AC ? AC.youPhotographADocument : 'Φωτογραφίζεις ένα παραστατικό και καταχωρείται μόνο του, όπου κι αν βρίσκεσαι.'}{/* ΛΕΜΕ ΜΟΝΟ ΤΗ ΣΕΙΡΑ ΑΝΟΙΓΜΑΤΟΣ (τα κύματα της βάσης, lib/billing/rollout.ts),
                  όχι μηχανισμό: η εφαρμογή δεν υπάρχει ακόμη. Ημερομηνία δεν υπάρχει, άρα
                  δεν γράφεται. */}
              {(AC ? AC.itWillOpenFirst(AC.planName(FIRST_IN_LINE), AC.earlyRest) : ` Θα ανοίξει πρώτα για το «${PLANS[FIRST_IN_LINE].name}», μετά για ${EARLY_REST} και τους Συνεργάτες και αργότερα για όλους.`)}
              {mobileEarly && (AC ? AC.isInThePriority(AC.planName(releaseFrom)) : ` Το «${PLANS[releaseFrom].name}» είναι μέσα στην προτεραιότητα.`)}
            </p>

            {/* Μέχρι να βγει η αυτόνομη εφαρμογή, το PROPERWISE εγκαθίσταται ήδη
                στην αρχική οθόνη. Το λέμε εδώ, δίπλα στην αναμονή, αντί να
                αφήνουμε τον χρήστη να περιμένει κάτι που έχει ήδη σε άλλη μορφή. */}
            {installed ? (
              <div style={{ marginTop: 10, padding: '10px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.55 }}>
                <strong style={{ color: 'var(--text-primary)' }}>{AC ? AC.youAlreadyHaveIt : 'Το έχεις ήδη στην αρχική σου οθόνη.'}</strong>{' '}{AC ? AC.deviceNotificationsAreTurned : 'Οι ειδοποιήσεις συσκευής ανάβουν από τον «Λογαριασμό», ενότητα «Ειδοποιήσεις».'}</div>
            ) : (
              <div style={{ marginTop: 10, padding: '10px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.55, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <strong style={{ color: 'var(--text-primary)' }}>{AC ? AC.installItOnYour : 'Εγκατέστησέ το από τώρα στην αρχική σου οθόνη.'}</strong>{' '}{AC ? AC.itOpensWithIts : 'Ανοίγει με δικό του εικονίδιο, χωρίς μπάρα διεύθυνσης· δέχεται και ειδοποιήσεις.'}{!installable && <>
                    {' '}{AC ? AC.in : 'Σε '}<strong style={{ color: 'var(--text-primary)' }}>Android</strong>{AC ? AC.menuInstallAppIn : ': μενού «⋮» · «Εγκατάσταση εφαρμογής». Σε '}<strong style={{ color: 'var(--text-primary)' }}>iPhone</strong>{AC ? AC.shareAddToHome : ': «Κοινή χρήση» · «Προσθήκη στην οθόνη Αφετηρίας».'}</>}
                </div>
                {installable && <Btn variant="primary" onClick={() => { void runPrompt(); }}>{AC ? AC.install : 'Εγκατάσταση'}</Btn>}
              </div>
            )}

            {/* Τα σήματα «iOS» και «Android» έφυγαν: δίπλα σε όνομα προϊόντος
                διαβάζονταν ως εφαρμογές στα καταστήματα, που δεν υπάρχουν. Οι
                δύο πλατφόρμες λέγονται ήδη πιο πάνω, εκεί που ισχύουν σήμερα. */}

            {/* ── Η ΚΑΤΑΣΤΑΣΗ ΔΕΝ ΕΙΝΑΙ ΚΟΥΜΠΙ ─────────────────────────────────
                Το πράσινο «Θα σε ειδοποιήσουμε» ήταν κουμπί-διακόπτης: ένα
                πάτημα, για να το ξαναδεί ή κατά λάθος, έβγαζε τον χρήστη από
                τη λίστα χωρίς να του το πει. Η οδηγία ζούσε μόνο σε `title`
                (στην αφή δεν φαίνεται) και ο στόχος ήταν 33 εικονοστοιχεία.
                Τώρα η κατάσταση είναι σήμα και η έξοδος δικό της κουμπί, με
                όνομα που λέει τι κάνει και μήνυμα όταν γίνει. */}
            <div style={{ marginTop: 14 }}>
              {confirmed ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    role="status"
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 8,
                      padding: '9px 18px', borderRadius: T.radius.btn,
                      fontSize: 12, fontWeight: 700, fontFamily: T.font.sans,
                      background: 'var(--positive-soft)', border: '1px solid var(--positive-border)', color: 'var(--positive)',
                    }}
                  >
                    <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>{AC ? AC.weLlLetYou : 'Θα σε ειδοποιήσουμε'}</span>
                  <Btn variant="ghost" onClick={leave} disabled={busy}>
                    {busy ? (AC ? AC.leaving : 'Έξοδος…') : (AC ? AC.leaveTheList : 'Βγες από τη λίστα')}
                  </Btn>
                </div>
              ) : (
                <Btn variant="primary" onClick={joinList} disabled={busy}>
                  {busy ? (AC ? AC.signingUp : 'Ειδοποίηση…') : (AC ? AC.notifyMeWhenIt : 'Ειδοποίησέ με μόλις βγει')}
                </Btn>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ΤΡΙΑ ΣΕ ΔΥΟ ΣΤΗΛΕΣ ΑΦΗΝΟΥΝ ΤΟ ΤΡΙΤΟ ΜΟΝΟ ΤΟΥ. Το `auto-fit` δίνει όσες
          στήλες ΧΩΡΑΝΕ, όχι όσες βγαίνουν σε γεμάτες σειρές: μετρημένο στα 412
          και στα 430, «2+1» με το τρίτο σε μισό πλάτος και τρύπα δίπλα του. Η
          `fixedCols` κρατά τον κανόνα του έργου: ο μεγαλύτερος διαιρέτης που
          χωράει. Με δύο στοιχεία, δύο ή ένα· με ένα, μία στήλη και όχι μισή
          κάρτα με τρύπα δίπλα της. */}
      <div {...fixedCols(Math.min(ITEMS.length, 2), 10, 'start')}>
        {ITEMS.map((gr, i) => { const it = AC ? { ...gr, ...AC.items[i] } : gr;
          const isOpen = !!open[i];
          return (
            <button
              key={it.name}
              type="button"
              className="acc-section acc-choice rm-item"
              aria-expanded={isOpen}
              onClick={() => toggle(i)}
              style={{
                display: 'flex', flexDirection: 'column',
                width: '100%', textAlign: 'left', cursor: 'pointer',
                background: 'var(--bg-surface)',
                borderRadius: T.radius.inner, padding: '12px 14px', fontFamily: T.font.sans,
                animationDelay: `${120 + i * 55}ms`,
              }}
            >
              {/* Chip πρώτο, ενιαία θέση σε όλα τα κελιά (ιεραρχία/τυποποίηση).
                  Εικονίδιο δίπλα του, ουδέτερο: η λειτουργία δεν υπάρχει ακόμη.
                  Χωρίς ελάχιστο ύψος: με ένα μόνο κελί σε όλο το
                  πλάτος, τα 168 άφηναν μισή κάρτα κενή στον υπολογιστή. */}
              <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="rm-item-ico" aria-hidden="true"><Landmark size={14} /></span>
                <Chip tone={it.tone}>{it.chip}</Chip>
              </div>

              <span style={{
                fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3,
                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              }}>{it.name}</span>

              {/* ΑΡΙΣΤΕΡΗ ΣΤΟΙΧΙΣΗ, ΟΧΙ ΠΛΗΡΗΣ. Η πλήρης στοίχιση σε κάρτες των
                  ~250 εικονοστοιχείων άφηνε κενά τριπλάσια του κανονικού
                  («Ανώνυμα,   συγκεντρωτικά   στοιχεία»), ακόμη και με
                  συλλαβισμό: σε τόσο στενή στήλη οι λέξεις ανά γραμμή είναι λίγες. */}
              <div style={{
                fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5, marginTop: 6,
                ...(isOpen ? {} : { display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }),
              }}>{hy(it.line)}</div>

              {isOpen && (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.55, marginTop: 8, paddingTop: 8, borderTop: '1px dashed var(--border-subtle)' }}>
                  {hy(it.detail)}
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 'auto', paddingTop: 10, color: 'var(--text-tertiary)' }}>
                <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, letterSpacing: '0.02em' }}>
                  {isOpen ? (AC ? AC.less : 'Λιγότερα') : (AC ? AC.more : 'Περισσότερα')}
                </span>
                <svg aria-hidden="true" focusable="false" width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ transition: 'transform 0.18s cubic-bezier(0.2,0,0,1)', transform: isOpen ? 'rotate(180deg)' : 'none' }}>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
