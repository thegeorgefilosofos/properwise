'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Guest pre-check-in, δημόσια φόρμα (χωρίς login). Ο επισκέπτης συμπληρώνει τα
// στοιχεία διαμονής του πριν την άφιξη. Διαβάζει/γράφει ΜΟΝΟ μέσω ασφαλών RPC
// με token (get_checkin_context / submit_checkin). Theme-aware, responsive.
// ═══════════════════════════════════════════════════════════════════════════

import { checkinProblem, CHECKIN_PROBLEM } from '@/lib/portal/checkinForm';
import { athensToday } from '@/lib/core/time';
import BrandMark from '@/components/BrandMark';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { T, Btn, tileGrid } from '@/components/Theme';
import { hy } from '@/components/Hyphen';
import { linkLoad, LINK_SAY } from '@/lib/portal/linkLoad';
import { checkinOutcome, CHECKIN_SAY } from '@/lib/portal/checkinRefusal';
import { useToolDict } from '@/lib/i18n/toolEn';
import LangSwitcher from '@/app/LangSwitcher';

interface CheckinContext { property: { name: string; address: string | null } }

export default function GuestCheckin() {
  const params = useParams();
  const token = String(params?.token || '');
  const supabase = createClient();
  // Τα αγγλικά από τον πάροχο του layout (app/RecipientCopy.tsx)· χωρίς αυτόν, ελληνικά.
  const R = useToolDict('recipient').en;
  const E = R?.checkin;
  const L = R?.link;

  const [ctx, setCtx] = useState<CheckinContext | null>(null);
  // Ιδιος διαχωρισμός με την πύλη μισθωτή: άκυρο κουπόνι και πεσμένο δίκτυο
  // είναι ΔΥΟ πράγματα· μόνο το πρώτο δικαιολογεί «ζήτησε νέο σύνδεσμο».
  const [state, setState] = useState<'loading' | 'ok' | 'notfound' | 'offline'>('loading');
  const [tries, setTries] = useState(0);

  const [fullName, setFullName] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [nationality, setNationality] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [arrival, setArrival] = useState('');
  const [guests, setGuests] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      setState('loading');
      const res = await supabase.rpc('get_checkin_context', { p_token: token });
      const next = linkLoad(res);
      if (next === 'ok') setCtx(res.data as CheckinContext);
      setState(next);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, tries]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    const bad = checkinProblem({ idNumber, nationality, birthDate, arrival, guests }, athensToday());
    if (bad) { setErr(E ? E.problem[bad] : CHECKIN_PROBLEM[bad]); return; }
    setSending(true);
    // Το `false` δεν λέει γιατί. Ονοματεπώνυμο και συγκατάθεση τα κρατά η φόρμα·
    // μένουν ο σύνδεσμος και το όριο ρυθμού, που τα ξεχωρίζει μια δεύτερη
    // ανάγνωση του συνδέσμου (lib/portal/checkinRefusal.ts). Το «Αποστολή…»
    // σβήνει μόνο όταν απαντήσουν και οι δύο κλήσεις.
    const out = await checkinOutcome(
      () => supabase.rpc('submit_checkin', {
        p_token: token, p_full_name: fullName.trim(), p_id_number: idNumber.trim(),
        p_nationality: nationality.trim(), p_birth_date: birthDate || '', p_phone: phone.trim(),
        p_email: email.trim(), p_arrival_date: arrival || '', p_guests: parseInt(guests, 10) || null,
        // ΚΑΝΟΝΕΣ ΠΟΥ ΔΕΝ ΔΕΙΧΝΟΝΤΑΙ ΠΟΥΘΕΝΑ ΔΕΝ ΓΙΝΟΝΤΑΙ ΑΠΟΔΕΚΤΟΙ. Η φόρμα ζητούσε
        // «Αποδέχομαι τους κανόνες του καταλύματος», ενώ ο οικοδεσπότης δεν έχει
        // πού να γράψει κανόνες και ο επισκέπτης δεν έβλεπε κανέναν. Το κουτί
        // έφυγε· η παράμετρος μένει, γιατί ανήκει στην υπογραφή της submit_checkin.
        p_accepts: false, p_privacy_consent: privacyConsent,
      }),
      () => supabase.rpc('get_checkin_context', { p_token: token }),
    );
    setSending(false);
    if (out === 'sent') { setSent(true); return; }
    if (out === 'gone') { setState('notfound'); return; }
    // Το σφάλμα δικτύου λέει «ξαναδοκίμασε». Η άρνηση της βάσης έλεγε «κοίτα τα
    // στοιχεία» και στο όριο ρυθμού, όπου τα στοιχεία ήταν σωστά.
    setErr(out === 'invalid' ? (E ? E.invalid : CHECKIN_SAY.invalid) : out === 'network'
      ? (L ? L.noServer : 'Δεν φτάσαμε ως τον διακομιστή. Έλεγξε τη σύνδεση και δοκίμασε ξανά.')
      : out === 'limited' ? (E ? E.limited : CHECKIN_SAY.limited) : (E ? E.unknown : CHECKIN_SAY.unknown));
  };

  const wrap: React.CSSProperties = { maxWidth: 560, margin: '0 auto', padding: '0 clamp(16px,5vw,24px)' };
  const card: React.CSSProperties = { background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.card, padding: 'clamp(18px,4vw,24px)', marginBottom: 16 };
  const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'var(--bg-base)', border: '1px solid var(--border-control)', borderRadius: T.radius.xs, padding: '10px 16px', height: T.h.lg, color: 'var(--text-primary)', fontSize: 14, outline: 'none', fontFamily: 'inherit' };
  const label: React.CSSProperties = { fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500, display: 'block', marginBottom: 6, letterSpacing: '0.5px' };

  return (
    <div style={{ background: 'var(--bg-base)', minHeight: '100vh', color: 'var(--text-primary)', fontFamily: T.font.sans, paddingBottom: 40 }}>
      <header style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-surface)', marginBottom: 24 }}>
        <div style={{ ...wrap, height: 60, display: 'flex', alignItems: 'center', gap: 10 }}>
          <BrandMark />
          {/* ΤΙΤΛΟΣ ΣΕΛΙΔΑΣ, ΟΧΙ ΔΙΑΚΟΣΜΗΤΙΚΟ ΚΕΙΜΕΝΟ. Ηταν `span`, οπότε η
              σελίδα δεν είχε ΚΑΜΙΑ επικεφαλίδα: ο αναγνώστης οθόνης την
              ανακοίνωνε χωρίς όνομα και η πλοήγηση ανά επικεφαλίδα δεν είχε
              πού να προσγειωθεί. Δημόσια σελίδα που ανοίγει από σύνδεσμο σε
              μήνυμα, συχνά από άνθρωπο που δεν ξέρει τι είναι το PROPERWISE.
              Τα γνωρίσματα είναι αυτούσια αυτά του `span`, συν `margin:0` που
              ακυρώνει το προεπιλεγμένο περιθώριο του `h1`: η εμφάνιση δεν
              αλλάζει ούτε κατά ένα εικονοστοιχείο. */}
          <h1 style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em', margin: 0 }}>{E ? E.title : 'Στοιχεία διαμονής'}</h1>
          <LangSwitcher place="bar" here={E ? 'en' : 'el'} />
        </div>
      </header>

      <div style={wrap}>
        {state === 'loading' && <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: 60 }}>{L ? L.loading : 'Φόρτωση…'}</div>}

        {state === 'notfound' && (
          <div style={{ ...card, textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em', marginBottom: 6 }}>{L ? L.notFoundTitle : LINK_SAY.notFoundTitle}</div>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.6 }}>{E ? E.askHost : 'Ζήτησε από τον οικοδεσπότη έναν ενημερωμένο σύνδεσμο.'}</div>
          </div>
        )}

        {/* Η βάση δεν απάντησε: για τον σύνδεσμο δεν ξέρουμε τίποτα, άρα
            δεν βεβαιώνουμε τίποτα (lib/portal/linkLoad.ts). */}
        {state === 'offline' && (
          <div style={{ ...card, textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em', marginBottom: 6 }}>{L ? L.offlineTitle : LINK_SAY.offlineTitle}</div>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.6, marginBottom: 16 }}>
              {L ? L.offlineBody : LINK_SAY.offlineBody}
            </div>
            {/* Το κοινό κουμπί, όχι ζωγραφισμένο στο χέρι: ίδια όψη, ίδιες
                καταστάσεις αιώρησης και εστίασης, ίδιο ύψος αφής με όλη την
                εφαρμογή. */}
            <Btn variant="primary" onClick={() => setTries(t => t + 1)}>{L ? L.retry : LINK_SAY.retry}</Btn>
          </div>
        )}

        {state === 'ok' && ctx && (
          <>
            <div style={card}>
              <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.01em', marginBottom: 2 }}>{ctx.property.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>{ctx.property.address || (E ? E.welcome : 'Καλωσόρισες! Συμπλήρωσε τα στοιχεία για γρήγορη άφιξη.')}</div>
            </div>

            {sent ? (
              <div style={{ ...card, textAlign: 'center' }}>
                <div style={{ background: 'var(--positive-soft)', border: '1px solid var(--positive-border)', borderRadius: 10, padding: '16px', color: 'var(--positive)', fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em' }}>✓ {E ? E.sentTitle : 'Ευχαριστούμε! Τα στοιχεία στάλθηκαν στον οικοδεσπότη.'}</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 12, lineHeight: 1.6 }}>{E ? E.sentSub : 'Καλό ταξίδι και καλή διαμονή.'}</div>
              </div>
            ) : (
              <div style={card}>
                <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em', marginBottom: 4 }}>{E ? E.formTitle : 'Τα στοιχεία σου'}</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 16, lineHeight: 1.5, textWrap: 'balance' }}>{E ? E.formSub : 'Χρειάζονται για τη νόμιμη δήλωση διαμονής. Μένουν ιδιωτικά, τα βλέπει μόνο ο οικοδεσπότης.'}</div>
                <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* ΣΤΑΘΕΡΑ id, ΟΧΙ useId: η σελίδα είναι ΕΝΑ στιγμιότυπο ανά
                      σύνδεσμο, οπότε δεν υπάρχει δεύτερη φόρμα να συγκρουστεί.
                      Οι οκτώ ετικέτες ήταν αδελφοί των πεδίων χωρίς htmlFor:
                      ο αναγνώστης οθόνης άκουγε οκτώ φορές «επεξεργασία
                      κειμένου», σε φόρμα που ζητά διαβατήριο και γέννηση. */}
                  {/* ΕΝΑ ΠΛΕΓΜΑ ΓΙΑ ΟΛΑ ΤΑ ΠΕΔΙΑ. Το ονοματεπώνυμο ήταν έξω από αυτό, σε
                      όλο το πλάτος (352 στα 390) και τα υπόλοιπα κόβονταν στα 270:
                      δύο πλάτη στην ίδια στήλη. Τώρα στήλες ίσες· όνομα και email σε όλη τη σειρά, γιατί η ετικέτα του
                      email δεν χωρά σε μισή στήλη και τύλιγε. */}
                  <div style={{ ...tileGrid(200, 14), alignItems: 'end' }}>
                    <div style={{ gridColumn: '1 / -1' }}><label htmlFor="ci-name" style={label}>{E ? E.fullName : 'Ονοματεπώνυμο *'}</label><input id="ci-name" required autoComplete="name" value={fullName} onChange={e => setFullName(e.target.value)} placeholder={E ? E.fullNamePlaceholder : 'Όπως στην ταυτότητα/διαβατήριο'} style={field} /></div>
                    <div><label htmlFor="ci-id" style={label}>{E ? E.idNumber : 'Αριθμός ταυτότητας / διαβατηρίου *'}</label><input id="ci-id" required maxLength={40} value={idNumber} onChange={e => setIdNumber(e.target.value)} style={field} /></div>
                    <div><label htmlFor="ci-nat" style={label}>{E ? E.nationality : 'Εθνικότητα *'}</label><input id="ci-nat" required maxLength={60} value={nationality} onChange={e => setNationality(e.target.value)} placeholder={E ? E.nationalityPlaceholder : 'Ελληνική'} style={field} /></div>
                    <div><label htmlFor="ci-birth" style={label}>{E ? E.birthDate : 'Ημερομηνία γέννησης'}</label><input id="ci-birth" type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} style={field} /></div>
                    <div><label htmlFor="ci-arrival" style={label}>{E ? E.arrival : 'Ημερομηνία άφιξης'}</label><input id="ci-arrival" type="date" value={arrival} onChange={e => setArrival(e.target.value)} style={field} /></div>
                    <div><label htmlFor="ci-phone" style={label}>{E ? E.phone : 'Τηλέφωνο (προαιρετικό)'}</label><input id="ci-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+30…" style={field} /></div>
                    <div><label htmlFor="ci-guests" style={label}>{E ? E.guests : 'Αριθμός ατόμων'}</label><input id="ci-guests" inputMode="numeric" value={guests} onChange={e => setGuests(e.target.value.replace(/[^\d]/g, '').slice(0, 2))} placeholder="2" style={field} /></div>
                    <div style={{ gridColumn: '1 / -1' }}><label htmlFor="ci-email" style={label}>{E ? E.email : 'Ηλεκτρονικό ταχυδρομείο (προαιρετικό)'}</label><input id="ci-email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} style={field} /></div>
                  </div>
                  {/* GDPR: ΔΥΟ ΒΑΣΕΙΣ, ΟΠΩΣ ΤΙΣ ΓΡΑΦΕΙ ΚΑΙ Η ΠΟΛΙΤΙΚΗ ΑΠΟΡΡΗΤΟΥ. Ολα
                      ζητούνταν «με συγκατάθεση», ενώ τα στοιχεία της δήλωσης
                      διαμονής τα απαιτεί ο νόμος: εκεί η βάση είναι η έννομη
                      υποχρέωση του οικοδεσπότη (άρθρο 6§1γ) και μια συγκατάθεση
                      που δεν μπορείς να αρνηθείς δεν είναι ελεύθερη. Συγκατάθεση
                      ζητείται μόνο για τα προαιρετικά, τηλέφωνο και email. Το
                      κουτί μένει υποχρεωτικό, γιατί καταγράφει με χρονοσήμανση
                      ότι ο επισκέπτης ενημερώθηκε (submit_checkin). */}
                  <div style={{ background: 'var(--bg-base)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: '12px 14px' }}>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                      <input type="checkbox" checked={privacyConsent} onChange={e => setPrivacyConsent(e.target.checked)} className="po-lead-ico" style={{ width: 18, height: 18, accentColor: 'var(--accent)' }} />
                      {/* ΝΟΜΙΚΟ ΚΕΙΜΕΝΟ ΜΕ ΚΛΕΙΣΤΗ ΔΕΞΙΑ ΑΚΡΗ. Το κουτί των 560 μείον το γέμισμα
                          της κάρτας, του πλαισίου και το κουτάκι επιλογής αφήνει 406 στο κείμενο:
                          177 χαρακτήρες στα 12, δηλαδή τρεις γραμμές. Ριγμένη άκρη σε συγκατάθεση
                          που διαβάζει ξένος άνθρωπος από κινητό μοιάζει με σημείωση αντί για όρο.
                          Το po-just δεν πάει ποτέ μόνο του: χωρίς συλλαβισμό η στοίχιση τεντώνει
                          τα κενά αντί να σπάσει λέξη. */}
                      <span className="po-just" style={{ textWrap: 'pretty' }}>
                        {E ? <>{E.consentBefore}<a href="/en/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'underline' }}>{E.consentLink}</a>{E.consentAfter}</> : hy(<>Τα στοιχεία ταυτότητας τα ζητά ο οικοδεσπότης επειδή τα απαιτεί ο νόμος για τη δήλωση διαμονής. Αν έδωσα τηλέφωνο ή email, συναινώ να τα χρησιμοποιήσει μόνο για την επικοινωνία της κράτησης. Έλαβα γνώση της{' '}
                        <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'underline' }}>Πολιτικής απορρήτου</a>.</>)}
                      </span>
                    </label>
                  </div>

                  {err && <div style={{ background: 'var(--negative-soft)', border: '1px solid var(--negative-border)', borderRadius: 10, padding: '10px 16px', fontSize: 13, color: 'var(--negative)' }}>{err}</div>}
                  {/* `field` γιατί η φόρμα είναι μία στήλη: το κουμπί παίρνει το πλάτος
                      και το ύψος των πεδίων από πάνω του, όπως είχε. */}
                  <Btn variant="primary" type="submit" field disabled={sending || !fullName.trim() || !privacyConsent}>
                    {sending ? (L ? L.sending : 'Αποστολή…') : (E ? E.send : 'Αποστολή στοιχείων')}
                  </Btn>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', textAlign: 'center', lineHeight: 1.5 }}>
                    {E ? E.footnote : 'Τα στοιχεία σου διαβιβάζονται κρυπτογραφημένα και τα βλέπει μόνο ο οικοδεσπότης. Μπορείς να ζητήσεις διαγραφή τους όποτε θέλεις.'}
                  </div>
                </form>
              </div>
            )}
            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-tertiary)', marginTop: 8 }}>{L ? L.poweredBy : 'Με το PROPERWISE'}</div>
          </>
        )}
      </div>
    </div>
  );
}
