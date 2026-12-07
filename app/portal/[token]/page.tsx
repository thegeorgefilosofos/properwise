'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Tenant Portal, δημόσια σελίδα ενοικιαστή (χωρίς login). Διαβάζει δεδομένα
// μέσω ασφαλούς RPC (get_portal_data) και δέχεται αίτημα βλάβης. Theme-aware,
// responsive. Καμία πρόσβαση σε δεδομένα ιδιοκτήτη πέραν των απαραίτητων.
//
// Ο ΚΩΔΙΚΟΣ ΙΣΧΥΕΙ ΚΑΙ ΓΙΑ ΤΙΣ ΕΓΓΡΑΦΕΣ. Οταν ο σύνδεσμος έχει κωδικό, η
// δήλωση πληρωμής, το αίτημα και κάθε φωτογραφία τον ξαναστέλνουν και η βάση
// τον ξαναελέγχει (20261003110000). Κρατιέται μόνο στη μνήμη της σελίδας, όσο
// είναι ανοιχτή: ούτε σε αποθήκευση του περιηγητή ούτε στη διεύθυνση.
// ═══════════════════════════════════════════════════════════════════════════

import BrandMark from '@/components/BrandMark';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { T, Btn, Badge, InfoBanner, Disclosure, feAuto, feOr, fdLong, ABSENT_DATE } from '@/components/Theme';
import { MONTHS_NOM } from '@/lib/core/months';
import { fmtFor } from '@/lib/core/format';
import { callPortalWrite, portalWriteMessage, portalWriteOutcome, PORTAL_SAY, type RpcCall } from '@/lib/portal/writes';
import { linkLoad, LINK_SAY } from '@/lib/portal/linkLoad';
import { useToolDict } from '@/lib/i18n/toolEn';
import LangSwitcher from '@/app/LangSwitcher';
import { payLink, groupIban, hasDue as owes } from '@/lib/portal/view';
import { rentRf } from '@/lib/rent/reference';
import PayRent from './PayRent';
import { athensToday } from '@/lib/core/time';

interface DueItem { id: string; year: number; month: number; amount: number; due_date: string | null; declared: boolean }

interface PortalData {
  property: { name: string; address: string | null; type: string | null };
  tenant: { name: string | null; rent: number | null; lease_start: string | null; lease_end: string | null; deposit: number | null; rent_iban: string | null };
  due: DueItem[];
  total_due: number;
  payment_link: string | null;
  /** Ο λογαριασμός είσπραξης (20261207110000): ο IBAN του ενοικιαστή ή του ιδιοκτήτη και ο δικαιούχος. */
  payee?: { iban: string | null; beneficiary: string | null } | null;
}

const eur = (n: number | null) => (n == null ? feOr(null) : feAuto(n));
const gdate = (d: string | null) => (d ? fdLong(d) : ABSENT_DATE);
const monthLabel = (month: number, year: number) => `${MONTHS_NOM[month - 1] ?? ''} ${year}`.trim();

export default function TenantPortal() {
  const params = useParams();
  const token = String(params?.token || '');
  const supabase = createClient();
  // ΤΑ ΑΓΓΛΙΚΑ ΑΠΟ ΤΟΝ ΠΑΡΟΧΟ, ΑΝ ΤΟΝ ΕΒΑΛΕ ΤΟ LAYOUT (app/RecipientCopy.tsx).
  // Χωρίς πάροχο, ελληνικά, με τα ίδια ακριβώς λόγια.
  const R = useToolDict('recipient').en;
  const E = R?.portal;
  const L = R?.link;
  const fx = fmtFor('en');
  const money = E ? (n: number | null) => (n == null ? E.noAmount : fx.fe(n)) : eur;
  const day = E ? (d: string | null) => (d ? fx.date(d) : E.noDate) : gdate;
  const monthOf = E ? (m: number, y: number) => `${E.months[m - 1] ?? ''} ${y}`.trim() : monthLabel;
  const writeMsg = (o: Exclude<ReturnType<typeof portalWriteOutcome>, 'ok'>, refused: string, refusedEn: string, limit: string, limitEn: string) =>
    !E ? portalWriteMessage(o, refused, limit)
      : o === 'pin' ? E.writePin : o === 'locked' ? E.writeLocked : o === 'rate_limited' ? limitEn : refusedEn;

  const [data, setData] = useState<PortalData | null>(null);
  // ═══ Η ΑΠΟΤΥΧΙΑ ΔΙΚΤΥΟΥ ΔΕΝ ΕΙΝΑΙ ΑΚΥΡΟΣ ΣΥΝΔΕΣΜΟΣ ══════════════════════════
  // ΤΙ ΕΛΕΓΕ Η ΟΘΟΝΗ. Καθε αποτυχία, από λάθος κουπόνι ως πεσμένο δίκτυο,
  // κατέληγε στο ίδιο «Ο σύνδεσμος δεν είναι έγκυρος. Ζήτησε ενημερωμένο».
  // Ο ενοικιαστής σε ασανσέρ ή σε τούνελ διαβάζει ότι ο ιδιοκτήτης του έστειλε
  // χαλασμένο σύνδεσμο. Παίρνει τηλέφωνο, ο ιδιοκτήτης ακυρώνει και εκδίδει
  // νέο, ο παλιός σταματά να δουλεύει· το πρόβλημα ΗΤΑΝ το σήμα.
  //
  // Τρεις καταστάσεις, τρία διαφορετικά πράγματα: άκυρο κουπόνι, κλειδωμένο με
  // PIN, «δεν φτάσαμε ως τον διακομιστή». Μόνο η πρώτη ζητά νέο σύνδεσμο.
  const [state, setState] = useState<'loading' | 'ok' | 'notfound' | 'locked' | 'offline'>('loading');

  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [pinChecking, setPinChecking] = useState(false);
  /** Ο κωδικός που δέχτηκε η βάση· null όταν ο σύνδεσμος δεν έχει κωδικό. */
  const [okPin, setOkPin] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [contact, setContact] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  /** Πόσες φωτογραφίες δεν έφτασαν. Μηδέν σημαίνει ότι έφτασαν όλες. */
  const [lostPhotos, setLostPhotos] = useState(0);
  /** Κάποια φωτογραφία έμεινε έξω από το ταβάνι της ώρας, όχι από το σήμα. */
  const [photoLimitHit, setPhotoLimitHit] = useState(false);
  const [err, setErr] = useState('');

  const [declareBusyId, setDeclareBusyId] = useState<string | null>(null);
  const [declareErr, setDeclareErr] = useState('');
  const [copied, setCopied] = useState(false);
  /** Ποια δόση πληρώνεται στο «Πλήρωσε ενοίκιο». Χωρίς επιλογή: η παλαιότερη που δεν δηλώθηκε. */
  const [payId, setPayId] = useState<string | null>(null);

  const MAX_PHOTOS = 5;
  const MAX_BYTES = 8 * 1024 * 1024;
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [photoNote, setPhotoNote] = useState('');

  // Εφαρμόζει τα δεδομένα με αμυντικά defaults για τυχόν ελλείποντα πεδία.
  const applyData = (raw: unknown) => {
    const r = (raw ?? {}) as Partial<PortalData>;
    setData({
      ...(r as PortalData),
      property: r.property ?? { name: '', address: null, type: null },
      tenant: r.tenant ?? { name: null, rent: null, lease_start: null, lease_end: null, deposit: null, rent_iban: null },
      due: Array.isArray(r.due) ? r.due : [],
      total_due: typeof r.total_due === 'number' ? r.total_due : 0,
      payment_link: typeof r.payment_link === 'string' ? r.payment_link : null,
      payee: r.payee && typeof r.payee === 'object' ? r.payee : null,
    });
  };

  const [tries, setTries] = useState(0);

  useEffect(() => {
    (async () => {
      setState('loading');
      const metaRes = await supabase.rpc('portal_meta', { p_token: token });
      // ΤΟ ΣΦΑΛΜΑ ΧΩΡΙΖΕΤΑΙ ΑΠΟ ΤΗΝ ΑΠΑΝΤΗΣΗ. Σφάλμα σημαίνει «δεν ρωτήθηκε»·
      // απάντηση χωρίς `found` σημαίνει «ρωτήθηκε και δεν υπάρχει».
      const first = linkLoad(metaRes, m => !!(m as { found?: boolean } | null)?.found);
      if (first !== 'ok') { setState(first); return; }
      if ((metaRes.data as { pin_required?: boolean }).pin_required) { setState('locked'); return; }
      const res = await supabase.rpc('get_portal_data', { p_token: token });
      // Αμυντικά: null ή { locked } χωρίς PIN σημαίνει μη έγκυρη κατάσταση.
      const next = linkLoad(res, d => !!d && !(d as { locked?: boolean }).locked);
      if (next !== 'ok') { setState(next); return; }
      applyData(res.data);
      setState('ok');
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, tries]);

  const submitPin = async () => {
    if (pinChecking || !pin.trim()) return;
    setPinErr(''); setPinChecking(true);
    const { data: d, error } = await supabase.rpc('get_portal_data', { p_token: token, p_pin: pin });
    setPinChecking(false);
    if (error) { setPinErr(L ? L.noServer : 'Δεν φτάσαμε ως τον διακομιστή. Έλεγξε τη σύνδεσή σου και δοκίμασε ξανά.'); return; }
    if (!d || (d as { locked?: boolean }).locked) {
      const rl = (d as { rate_limited?: boolean } | null)?.rate_limited;
      setPinErr(E ? (rl ? E.pinRateLimited : E.pinWrong) : rl ? 'Πολλές αποτυχημένες προσπάθειες. Δοκίμασε ξανά σε λίγα λεπτά.' : 'Ο κωδικός δεν ταιριάζει. Έλεγξέ τον και δοκίμασε ξανά.');
      return;
    }
    applyData(d);
    setOkPin(pin);
    setState('ok');
  };

  const rpc: RpcCall = (fn, args) => supabase.rpc(fn, args);

  const declarePayment = async (id: string) => {
    setDeclareErr(''); setDeclareBusyId(id);
    const res = await callPortalWrite(rpc, 'declare_rent_payment', { p_token: token, p_payment_id: id, p_note: '' }, okPin);
    setDeclareBusyId(null);
    const outcome = portalWriteOutcome(res);
    if (outcome !== 'ok') {
      setDeclareErr(writeMsg(outcome, 'Δεν ήταν δυνατή η δήλωση. Δοκίμασε ξανά.', E?.declareFailed ?? '', PORTAL_SAY.declareLimit, E?.declareLimit ?? ''));
      return;
    }
    // Οπτιμιστική ενημέρωση, μαρκάρουμε ΜΟΝΟ ως δηλωμένο (όχι εξοφλημένο).
    setData(prev => prev ? { ...prev, due: prev.due.map(it => it.id === id ? { ...it, declared: true } : it) } : prev);
  };

  const copyIban = async (iban: string) => {
    try {
      await navigator.clipboard.writeText(iban);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* αγνόησε, ο χρήστης μπορεί να αντιγράψει χειροκίνητα */ }
  };

  const onPickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []);
    e.target.value = '';
    let note = '';
    setPhotos(prev => {
      const next = [...prev];
      for (const f of list) {
        if (next.length >= MAX_PHOTOS) { note = E ? E.maxPhotos.replace('{n}', String(MAX_PHOTOS)) : `Μπορείς να προσθέσεις έως ${MAX_PHOTOS} φωτογραφίες.`; break; }
        if (!f.type.startsWith('image/')) { note = E ? E.imagesOnly : 'Επιτρέπονται μόνο εικόνες.'; continue; }
        if (f.size > MAX_BYTES) { note = E ? E.tooLarge : 'Κάποιες εικόνες ξεπερνούν τα 8 MB και παραλείφθηκαν.'; continue; }
        // προεπισκόπηση-blob: δεν κατεβάζει τίποτα, δείχνει την εικόνα που
        // διάλεξε ο ενοικιαστής πριν την ανεβάσει. Η διεύθυνση ανακαλείται
        // όταν αφαιρεθεί η φωτογραφία ή φύγει η οθόνη.
        next.push({ file: f, url: URL.createObjectURL(f) });
      }
      return next;
    });
    setPhotoNote(note);
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== index);
    });
    setPhotoNote('');
  };

  /**
   * Μία φωτογραφία: άδεια από τον διακομιστή, μετά ανέβασμα στη διεύθυνση που
   * υπέγραψε. Το `stop` σημαίνει ότι ο κωδικός δεν περνά: κάθε επόμενη
   * προσπάθεια θα μετρούσε ως αποτυχία στο κλείδωμα, άρα σταματάμε αμέσως.
   */
  const uploadPhoto = async (f: File): Promise<{ path: string } | { stop: 'pin' | 'locked' } | { lost: 'limit' | 'net' }> => {
    let res: Response;
    try {
      res = await fetch('/api/portal/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, pin: okPin, name: f.name, type: f.type, size: f.size }),
      });
    } catch { return { lost: 'net' }; }
    const body = await res.json().catch(() => ({})) as { path?: string; uploadToken?: string; reason?: string };
    if (body.reason === 'pin' || body.reason === 'locked') return { stop: body.reason };
    if (body.reason === 'rate_limited') return { lost: 'limit' };
    if (!res.ok || !body.path || !body.uploadToken) return { lost: 'net' };
    const up = await supabase.storage.from('maintenance-photos').uploadToSignedUrl(body.path, body.uploadToken, f, { contentType: f.type });
    return up.error ? { lost: 'net' } : { path: body.path };
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setSending(true);
    // ═════════════════════════════════════════════════════════════════════
    // Η ΦΩΤΟΓΡΑΦΙΑ ΠΟΥ ΔΕΝ ΑΝΕΒΑΙΝΕΙ ΔΕΝ ΠΕΤΙΕΤΑΙ ΣΙΩΠΗΛΑ
    // ─────────────────────────────────────────────────────────────────────
    // ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΚΛΕΙΝΕΙ. Ηταν `if (upErr) continue`: ο ενοικιαστής
    // φωτογράφιζε τη διαρροή, πατούσε αποστολή, έβλεπε «Το αίτημα στάλθηκε»
    // και ο ιδιοκτήτης έπαιρνε αίτημα με λιγότερες φωτογραφίες ή με καμία.
    // Κανείς από τους δύο δεν το μάθαινε ποτέ.
    //
    // ΣΕ ΑΥΤΗ ΤΗΝ ΟΘΟΝΗ Η ΦΩΤΟΓΡΑΦΙΑ ΕΙΝΑΙ ΤΟ ΤΕΚΜΗΡΙΟ. Απ' αυτήν κρίνεται
    // ποιος πληρώνει τη ζημιά και τι επιστρέφεται από την εγγύηση. Και το
    // κοινό αίτιο της αποτυχίας είναι το πιο προβλέψιμο που υπάρχει: κακό
    // σήμα σε κινητό, μέσα σε ένα διαμέρισμα.
    //
    // ΔΥΟ ΠΡΟΣΠΑΘΕΙΕΣ, ΜΕΤΑ ΑΛΗΘΕΙΑ. Το αίτημα ΦΕΥΓΕΙ ούτως ή άλλως, γιατί
    // αυτό είναι το σημαντικό· αλλά η επιβεβαίωση λέει πόσες φωτογραφίες
    // δεν έφτασαν, ώστε ο ενοικιαστής να ξέρει ότι πρέπει να ξαναστείλει.
    //
    // Η ΔΙΑΔΡΟΜΗ ΤΗ ΔΙΑΛΕΓΕΙ Ο ΔΙΑΚΟΜΙΣΤΗΣ. Η σελίδα δεν γράφει πια μόνη της
    // στο bucket: ζητά άδεια ανά φωτογραφία από το /api/portal/upload-url
    // (κουπόνι, κωδικός, είκοσι την ώρα) και ανεβάζει στη διεύθυνση που της
    // υπογράφεται. Η δεύτερη προσπάθεια παίρνει ΝΕΑ άδεια και άρα νέα
    // διαδρομή: αν η πρώτη πρόλαβε να γράψει μερικώς, η ίδια θα έσκαγε ως
    // «υπάρχει ήδη».
    const urls: string[] = [];
    let lost = 0;
    let limitHit = false;
    for (const { file } of photos) {
      let r = await uploadPhoto(file);
      if ('lost' in r && r.lost === 'net') r = await uploadPhoto(file);
      if ('stop' in r) {
        setSending(false);
        setErr(writeMsg(r.stop, '', '', '', ''));
        return;
      }
      if ('lost' in r) { lost++; if (r.lost === 'limit') limitHit = true; continue; }
      // Το bucket είναι ιδιωτικό: αποθηκεύουμε το PATH, όχι public URL. Ο
      // ιδιοκτήτης το υπογράφει (signed URL) όταν το βλέπει.
      urls.push(r.path);
    }
    const res = await callPortalWrite(rpc, 'submit_maintenance_request', {
      p_token: token, p_title: title.trim(), p_description: desc.trim(), p_contact: contact.trim(), p_photos: urls,
    }, okPin);
    setSending(false);
    const outcome = portalWriteOutcome(res);
    if (outcome !== 'ok') {
      setErr(writeMsg(outcome, 'Δεν ήταν δυνατή η αποστολή. Δοκίμασε ξανά.', E?.requestFailed ?? '', PORTAL_SAY.requestLimit, E?.requestLimit ?? ''));
      return;
    }
    photos.forEach(p => URL.revokeObjectURL(p.url));
    setPhotos([]); setPhotoNote('');
    setLostPhotos(lost);
    setPhotoLimitHit(limitHit);
    setSent(true); setTitle(''); setDesc(''); setContact('');
  };

  // ΔΕΥΤΕΡΟ ΑΙΤΗΜΑ ΧΩΡΙΣ ΝΕΑ ΦΟΡΤΩΣΗ. Η επιβεβαίωση έμενε για πάντα και η
  // μόνη έξοδος ήταν η ανανέωση της σελίδας, που σε σύνδεσμο με κωδικό
  // σημαίνει να τον ξαναγράψει. Και το μήνυμα για χαμένες φωτογραφίες λέει
  // «στείλε δεύτερο αίτημα»: τώρα υπάρχει κουμπί που το κάνει.
  const newRequest = () => { setSent(false); setLostPhotos(0); setPhotoLimitHit(false); setErr(''); };

  const wrap: React.CSSProperties = { maxWidth: 560, margin: '0 auto', padding: '0 clamp(16px,5vw,24px)' };
  const card: React.CSSProperties = { background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.card, padding: 'clamp(18px,4vw,24px)', marginBottom: 16 };
  const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'var(--bg-base)', border: '1px solid var(--border-control)', borderRadius: T.radius.xs, padding: '10px 16px', color: 'var(--text-primary)', fontSize: 14, fontFamily: 'inherit' };
  const label: React.CSSProperties = { fontSize: 'var(--fs-base)', lineHeight: 1.3, color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 8 };
  // ═══ Η ΓΡΑΜΜΗ ΤΗΣ ΜΙΣΘΩΣΗΣ ═══════════════════════════════════════════════════
  // ΤΟ MONO ΕΦΥΓΕ. Η στήλη τιμών γραφόταν σε γραμματοσειρά σταθερού πλάτους,
  // σωστή για ποσά και λάθος για λέξεις: το «Χωρίς ημερομηνία» έβγαινε με τα
  // γράμματα αραιωμένα σαν κωδικός. Το `T.font.num` είναι η ίδια Inter της
  // σελίδας με ΨΗΦΙΑ ίσου πλάτους — τα ποσά στοιχίζονται κάθετα, οι λέξεις
  // διαβάζονται σαν λέξεις.
  const row = (k: string, v: string, last = false) => (
    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, padding: '12px 0', borderBottom: last ? 'none' : '1px solid var(--border-subtle)' }}>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{k}</span>
      <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{v}</span>
    </div>
  );
  /**
   * Η ΓΡΑΜΜΗ ΠΟΥ ΔΕΝ ΕΧΕΙ ΤΙΜΗ ΔΕΝ ΓΡΑΦΕΤΑΙ.
   *
   * Ο ενοικιαστής διάβαζε «Μηνιαίο ενοίκιο 0,00€» και «Έναρξη μίσθωσης: Χωρίς
   * ημερομηνία» επειδή ο ιδιοκτήτης δεν τα είχε συμπληρώσει. Δεν είναι κενό
   * πεδίο για εκείνον: είναι ΔΗΛΩΣΗ ότι το ενοίκιό του είναι μηδέν. Η πύλη
   * είναι το πρόσωπο του ιδιοκτήτη προς τον ενοικιαστή του και ένα μηδενικό
   * ενοίκιο εκεί κοστίζει περισσότερο από μια γραμμή που λείπει.
   */
  const fact = (k: string, v: number | string | null, fmt: (x: never) => string): [string, string] | null =>
    v == null || v === '' || v === 0 ? null : [k, fmt(v as never)];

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
          <h1 style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em', margin: 0 }}>{E ? E.title : 'Πύλη ενοικιαστή'}</h1>
          {/* Η ΓΛΩΣΣΑ ΑΛΛΑΖΕΙ ΣΤΗΝ ΙΔΙΑ ΔΙΕΥΘΥΝΣΗ: ο σύνδεσμος είναι το κλειδί. */}
          <LangSwitcher place="bar" here={E ? 'en' : 'el'} />
        </div>
      </header>

      <div style={wrap}>
        {state === 'loading' && <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: 60 }}>{L ? L.loading : 'Φόρτωση…'}</div>}

        {state === 'notfound' && (
          <div style={{ ...card, textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>{L ? L.notFoundTitle : LINK_SAY.notFoundTitle}</div>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.6 }}>{E ? E.askOwner : 'Ζήτησε από τον ιδιοκτήτη έναν ενημερωμένο σύνδεσμο πύλης.'}</div>
          </div>
        )}

        {/* Το ίδιο κουτί, άλλα λόγια: εδώ η βάση δεν απάντησε, οπότε για τον
            σύνδεσμο δεν ξέρουμε τίποτα και δεν βεβαιώνουμε τίποτα
            (lib/portal/linkLoad.ts). Το κουμπί ξαναρωτά ΤΟΝ ΙΔΙΟ σύνδεσμο,
            χωρίς να χρειάζεται ο ενοικιαστής να ψάξει το email από την αρχή. */}
        {state === 'offline' && (
          <div style={{ ...card, textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>{L ? L.offlineTitle : LINK_SAY.offlineTitle}</div>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.6, marginBottom: 16 }}>
              {L ? L.offlineBody : LINK_SAY.offlineBody}
            </div>
            {/* Το κοινό κουμπί, όχι ζωγραφισμένο στο χέρι: ίδια όψη, ίδιες
                καταστάσεις αιώρησης και εστίασης, ίδιο ύψος αφής με όλη την
                εφαρμογή. */}
            <Btn variant="primary" onClick={() => setTries(t => t + 1)}>{L ? L.retry : LINK_SAY.retry}</Btn>
          </div>
        )}

        {state === 'locked' && (
          <div style={{ ...card, textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{E ? E.pinTitle : 'Απαιτείται κωδικός'}</div>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.6, marginBottom: T.sp.lg }}>{E ? E.pinBody : 'Ζήτησε τον κωδικό από τον ιδιοκτήτη.'}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 280, margin: '0 auto' }}>
              <input
                type="password"
                inputMode="numeric"
                maxLength={12}
                autoFocus
                value={pin}
                onChange={e => { setPin(e.target.value); if (pinErr) setPinErr(''); }}
                onKeyDown={e => { if (e.key === 'Enter') submitPin(); }}
                placeholder={E ? E.pinPlaceholder : 'Κωδικός'}
                // ΤΟ PLACEHOLDER ΔΕΝ ΕΙΝΑΙ ΟΝΟΜΑ. Εξαφανίζεται μόλις γραφτεί ο
                // πρώτος χαρακτήρας, οπότε ο αναγνώστης οθόνης ανακοινώνει «πεδίο
                // κειμένου» σε κάθε διόρθωση. Το πεδίο έχει και ορατό τίτλο από
                // πάνω («Απαιτείται κωδικός»), αλλά τίποτα δεν τα συνδέει.
                aria-label={E ? E.pinLabel : 'Κωδικός πύλης'}
                // Το αραίωμα είναι για τα ψηφία· στο placeholder έβγαζε «Κ ω δ ι κ ό ς».
                style={{ ...field, textAlign: 'center', letterSpacing: pin ? '0.3em' : undefined }}
              />
              {pinErr && <div role="alert"><InfoBanner tone="negative">{pinErr}</InfoBanner></div>}
              {/* size="lg" γιατί είναι δημόσια σελίδα κινητού: το ύψος πεδίου φτάνει τα 44 στο δάχτυλο. */}
              <Btn variant="primary" size="lg" onClick={submitPin} disabled={pinChecking || !pin.trim()}>{pinChecking ? (E ? E.pinChecking : 'Έλεγχος…') : (E ? E.pinEnter : 'Είσοδος')}</Btn>
            </div>
          </div>
        )}

        {state === 'ok' && data && (
          <>
            {/* ═══ ΠΟΙΟ ΣΠΙΤΙ, ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΠΟΣΟ ═══════════════════════════════════
                Το όνομα του ακινήτου ζούσε στην τρίτη κάρτα, κάτω από την οφειλή
                και τον IBAN. Ο ενοικιαστής που ανοίγει έναν σύνδεσμο από μήνυμα
                έβλεπε «1.300,00€» χωρίς να ξέρει ακόμη για ποιο σπίτι. Τώρα είναι
                ο τίτλος της σελίδας, χωρίς κάρτα: ταυτότητα, όχι ενότητα. */}
            <section data-section="place" style={{ margin: '0 0 20px' }}>
              <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.25, margin: 0 }}>{data.property.name || (E ? E.property : 'Ακίνητο')}</h2>
              {(data.property.type || data.property.address) && (
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.5 }}>{[data.property.type, data.property.address].filter(Boolean).join(' · ')}</div>
              )}
            </section>

            {/* ═══ ΠΟΣΑ ΚΑΙ ΠΩΣ, ΣΕ ΜΙΑ ΚΑΡΤΑ ═══════════════════════════════════════
                Ηταν δύο κάρτες και η σειρά ήταν ανάποδη: πρώτα «Δήλωσα την
                πληρωμή» για κάθε μήνα, ΜΕΤΑ, σε άλλη κάρτα, «Πληρωμή τώρα» και ο
                IBAN. Τώρα: το ποσό, ο τρόπος πληρωμής και οι μήνες με τη δήλωση
                από κάτω, δηλαδή η σειρά με την οποία γίνονται.

                Ο τρόπος πληρωμής μένει και όταν δεν οφείλεται τίποτα: ο
                ενοικιαστής που θέλει να στήσει πάγια εντολή βρίσκει τον IBAN
                ακριβώς όταν είναι εντάξει.

                Το «Συνολικό εκκρεμές ποσό προς εξόφληση» κάτω από το ποσό έφυγε:
                η ετικέτα «Οφειλή» από πάνω λέει ήδη το ίδιο. */}
            {(() => {
              const due = owes(data);
              const link = payLink(data.payment_link);
              // Ο IBAN της πύλης: του ενοικιαστή αν τον έγραψε ο ιδιοκτήτης, αλλιώς ο
              // λογαριασμός είσπραξης του ιδιοκτήτη (rent_payee). Πριν από τη
              // μετανάστευση το `payee` δεν υπάρχει και μένει ο παλιός δρόμος.
              const iban = data.payee?.iban || data.tenant.rent_iban;
              const beneficiary = data.payee?.beneficiary || null;
              const payItem = due ? (data.due.find(d => d.id === payId) ?? data.due.find(d => !d.declared) ?? data.due[0]) : null;
              // ═══ Η ΚΑΤΑΣΤΑΣΗ, ΜΕ ΤΑ ΧΡΩΜΑΤΑ ΤΗΣ ΕΦΑΡΜΟΓΗΣ ════════════════════════
              // Καθυστερεί (κόκκινο): πέρασε η προθεσμία και δεν δηλώθηκε. Δηλώθηκε
              // (accent): περιμένει τον ιδιοκτήτη. Εκκρεμεί (πορτοκαλί): μέσα στην
              // προθεσμία. Πληρωμένο (πράσινο): τίποτα ανοιχτό.
              const today = athensToday();
              const stateOf = (d: DueItem) => d.declared ? 'declared' : d.due_date && d.due_date < today ? 'late' : 'due';
              const chip = (st: 'declared' | 'late' | 'due') => st === 'late'
                ? <Badge tone="negative">{E ? E.statusLate : 'Καθυστερεί'}</Badge>
                : st === 'declared' ? <Badge tone="accent">{E ? E.statusDeclared : 'Δηλώθηκε'}</Badge>
                : <Badge tone="warning">{E ? E.statusDue : 'Εκκρεμεί'}</Badge>;
              const overall = due ? (data.due.some(d => stateOf(d) === 'late') ? 'late' : data.due.every(d => d.declared) ? 'declared' : 'due') : null;
              const firstDue = data.due.map(d => d.due_date).filter(Boolean).sort()[0] ?? null;
              const pay = (link || iban) ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, ...(due ? { marginBottom: 20 } : { borderTop: '1px solid var(--border-subtle)', marginTop: 14, paddingTop: 16 }) }}>
                  {!due && <div style={{ ...label, marginBottom: 0 }}>{E ? E.payMethod : 'Τρόπος πληρωμής'}</div>}
                  {link && (
                    <div>
                      {/* ΤΟ ΚΟΙΝΟ ΚΥΡΙΟ ΚΟΥΜΠΙ («πιο απλό», 29/11/2026), όχι χειροποίητο
                          `<a>` σε χάπι accent: η μία κύρια κίνηση της πύλης. */}
                      <Btn variant="primary" field href={link} newTab>
                        {E ? E.payNow : 'Πληρωμή τώρα'}
                      </Btn>
                      <div style={{ fontSize: 12, color: 'var(--text-tertiary)', textAlign: 'center', marginTop: 8, lineHeight: 1.5 }}>{E ? E.payNowNote : 'Η πληρωμή γίνεται στον πάροχο του ιδιοκτήτη.'}</div>
                    </div>
                  )}
                  {/* ═══ «ΠΛΗΡΩΣΕ ΕΝΟΙΚΙΟ» ═══════════════════════════════════════
                      Οταν κάτι οφείλεται: QR τράπεζας με ποσό και αναφορά RF της
                      δόσης και τα τέσσερα στοιχεία με αντιγραφή. Χωρίς οφειλή
                      μένει ο IBAN σκέτος, για πάγια εντολή. */}
                  {iban && payItem && (
                    <PayRent iban={iban} beneficiary={beneficiary} amount={payItem.amount} amountText={money(payItem.amount)}
                      rf={rentRf(payItem.id, payItem.year, payItem.month)} period={monthOf(payItem.month, payItem.year)} primary={!link}
                      w={E ? { title: E.payRent, qrHint: E.qrHint, qrAlt: E.qrAlt, beneficiary: E.beneficiary, iban: 'IBAN', amount: E.amount,
                        reference: E.reference, referenceNote: E.referenceNote, copy: E.copy, copied: E.copied, iris: E.iris,
                        copyAll: E.copyAll, copiedAll: E.copiedAll, share: E.share, howTitle: E.howTitle, howSteps: E.howSteps } : undefined} />
                  )}
                  {iban && !payItem && (
                    <div>
                      <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 8, lineHeight: 1.5 }}>{E ? E.ibanNote : 'Τραπεζικό έμβασμα στον IBAN και μετά πάτησε «Πλήρωσα».'}</div>
                      {/* Σε τετράδες, όπως στο βιβλιάριο: στα 390 σπάει σε κενό, όχι
                          στη μέση του αριθμού. Η αντιγραφή παίρνει την αρχική τιμή. */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere', flex: '1 1 200px' }}>{groupIban(iban)}</span>
                        <Btn variant="secondary" onClick={() => copyIban(iban)}>{copied ? (E ? E.copied : 'Αντιγράφηκε') : (E ? E.copy : 'Αντιγραφή')}</Btn>
                      </div>
                    </div>
                  )}
                </div>
              ) : null;
              return (
                <section data-section="money" style={card}>
                  {/* ═══ ΤΟ ΜΗΔΕΝ ΣΕ ΜΙΑ ΓΡΑΜΜΗ ══════════════════════════════════
                      Οταν δεν οφείλεται τίποτα, μία γραμμή: ετικέτα αριστερά,
                      τιμή δεξιά. Το πράσινο το κρατάμε για όσα ΣΗΜΑΙΝΟΥΝ κάτι. */}
                  {!due ? (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{E ? E.due : 'Οφειλή'}</span>
                      <Badge tone="positive">{E ? E.statusPaid : 'Πληρωμένο'}</Badge>
                    </div>
                  ) : (
                    <div style={{ marginBottom: 24 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                        <span style={{ ...label, marginBottom: 0 }}>{E ? E.due : 'Οφειλή'}</span>
                        {overall && chip(overall)}
                      </div>
                      <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)' }}>{money(data.total_due)}</div>
                      {firstDue && <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>{E ? E.dueBy : 'Λήξη'}: {day(firstDue)}</div>}
                    </div>
                  )}

                  {pay}

                  {due && (
                    <>
                      <div style={{ display: 'flex', flexDirection: 'column', borderTop: '1px solid var(--border-subtle)' }}>
                        {data.due.map((item, i) => (
                          <div key={item.id} style={{ padding: '14px 0 0', ...(i < data.due.length - 1 ? { paddingBottom: 14, borderBottom: '1px solid var(--border-subtle)' } : {}) }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{monthOf(item.month, item.year)} {chip(stateOf(item))}</span>
                              <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{money(item.amount)}</span>
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{E ? E.dueBy : 'Λήξη'}: {day(item.due_date)}</div>
                            <div style={{ marginTop: 10 }}>
                              {item.declared ? (
                                <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{E ? E.declared : 'Περιμένει τον ιδιοκτήτη.'}</div>
                              ) : (
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                  <Btn variant="secondary" onClick={() => declarePayment(item.id)} disabled={declareBusyId === item.id}>{declareBusyId === item.id ? (L ? L.sending : 'Αποστολή…') : (E ? E.declare : 'Πλήρωσα')}</Btn>
                                  {iban && data.due.length > 1 && payItem?.id !== item.id && (
                                    <Btn variant="ghost" onClick={() => setPayId(item.id)}>{E ? E.payThis : 'Πλήρωσε αυτόν'}</Btn>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      {declareErr && <div role="alert" style={{ marginTop: 12 }}><InfoBanner tone="negative">{declareErr}</InfoBanner></div>}
                    </>
                  )}
                </section>
              );
            })()}

            <section data-section="request" style={card}>
              {/* Ο ΤΙΤΛΟΣ ΔΕΝ ΕΧΕΙ ΚΑΘΕΤΟ ΚΑΙ Ο ΥΠΟΤΙΤΛΟΣ ΔΕΝ ΕΧΕΙ ΟΡΟΛΟΓΙΑ. Το
                  «Αίτημα βλάβης / επικοινωνία» ζητά από τον ενοικιαστή να
                  διαλέξει κατηγορία πριν γράψει· το «πάνελ διαχείρισης» είναι
                  λέξη του ιδιοκτήτη, όχι δική του. Επικεφαλίδα, ώστε η πλοήγηση
                  ανά επικεφαλίδα να προσγειώνεται εδώ. */}
              {/* ΚΛΕΙΣΤΗ ΦΟΡΜΑ, ΜΙΑ ΓΡΑΜΜΗ («πιο απλό», 29/11/2026). Ηταν πάντα
                  ανοιχτή, με τέσσερα πεδία και δεύτερο γεμάτο κουμπί κάτω από
                  το «Πληρωμή τώρα». Ανοίγει όταν τη ζητήσεις· «Βλάβη, ερώτηση…»
                  το λένε τα πεδία της. */}
              <Disclosure heading={2} summary={E ? E.requestTitle : 'Στείλε αίτημα στον ιδιοκτήτη'} defaultOpen={sent}>
              {sent ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
                  <div role="status" style={{ alignSelf: 'stretch' }}><InfoBanner tone="positive">
                    <strong style={{ color: 'var(--text-primary)' }}>{E ? E.sent : 'Το αίτημα στάλθηκε. Ευχαριστούμε!'}</strong>
                    {/* Η ΕΠΙΒΕΒΑΙΩΣΗ ΛΕΕΙ ΚΑΙ ΤΙ ΔΕΝ ΕΓΙΝΕ. Ενα «στάλθηκε» που
                        κρύβει τις φωτογραφίες που χάθηκαν είναι χειρότερο από
                        σφάλμα: ο ενοικιαστής φεύγει ήσυχος. */}
                    {lostPhotos > 0 && (
                      <div style={{ marginTop: 8, fontWeight: 500, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {E ? (photoLimitHit
                          ? `${(lostPhotos === 1 ? E.photosLostOne : E.photosLostMany).replace('{n}', String(lostPhotos))} ${E.photoLimit}`
                          : `${(lostPhotos === 1 ? E.photosLostNetOne : E.photosLostNetMany).replace('{n}', String(lostPhotos))} ${E.photosResend}`)
                        : photoLimitHit
                          ? `${lostPhotos === 1 ? 'Μία φωτογραφία δεν ανέβηκε' : `${lostPhotos} φωτογραφίες δεν ανέβηκαν`}. ${PORTAL_SAY.photoLimit}`
                          : <>
                              {lostPhotos === 1
                                ? 'Μία φωτογραφία δεν ανέβηκε, μάλλον λόγω σύνδεσης.'
                                : `${lostPhotos} φωτογραφίες δεν ανέβηκαν, μάλλον λόγω σύνδεσης.`}{' '}
                              Στείλε δεύτερο αίτημα με τις φωτογραφίες όταν έχεις καλύτερο σήμα.
                            </>}
                      </div>
                    )}
                  </InfoBanner></div>
                  <Btn variant="secondary" onClick={newRequest}>{E ? E.newRequest : 'Νέο αίτημα'}</Btn>
                </div>
              ) : (
                <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div><label htmlFor="portal-title" style={label}>{E ? E.subject : 'Θέμα'}</label><input id="portal-title" required value={title} onChange={e => setTitle(e.target.value)} placeholder={E ? E.subjectPlaceholder : 'Διαρροή στο μπάνιο'} style={field} /></div>
                  <div><label htmlFor="portal-desc" style={label}>{E ? E.description : 'Περιγραφή'}</label><textarea id="portal-desc" value={desc} onChange={e => setDesc(e.target.value)} placeholder={E ? E.descriptionPlaceholder : 'Περίγραψε το πρόβλημα…'} rows={4} style={{ ...field, resize: 'vertical' }} /></div>
                  {/* Πληκτρολόγιο τηλεφώνου και αυτόματη συμπλήρωση: στο κινητό ο
                      αριθμός μπαίνει με ένα πάτημα αντί για εναλλαγή πληκτρολογίου. */}
                  <div><label htmlFor="portal-contact" style={label}>{E ? E.phone : 'Τηλέφωνο επικοινωνίας (προαιρετικό)'}</label><input id="portal-contact" type="tel" inputMode="tel" autoComplete="tel" value={contact} onChange={e => setContact(e.target.value)} placeholder="69XXXXXXXX" style={field} /></div>

                  <div>
                    <label style={label}>{E ? E.photos : 'Φωτογραφίες (προαιρετικό)'}</label>
                    <label className="po-file-pick" style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, boxSizing: 'border-box', background: 'var(--bg-base)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', fontSize: 13, fontWeight: 600, borderRadius: T.radius.chip, padding: '9px 14px', cursor: photos.length >= MAX_PHOTOS ? 'not-allowed' : 'pointer', opacity: photos.length >= MAX_PHOTOS ? 0.6 : 1, fontFamily: 'inherit' }}>
                      {E ? E.addPhotos : 'Προσθήκη φωτογραφιών'}
                      <input type="file" accept="image/*" multiple aria-label={E ? E.photosLabel : 'Φωτογραφίες του προβλήματος'} disabled={photos.length >= MAX_PHOTOS} onChange={onPickFiles} className="sr-only" />
                    </label>
                    {photos.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
                        {photos.map((p, i) => (
                          <div key={p.url} style={{ position: 'relative', width: 72, height: 72, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border-default)' }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.url} alt={E ? E.photoPreview : 'Προεπισκόπηση φωτογραφίας'} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                            {/* Μένει χειροποίητο: κύκλος 20×20 απόλυτα τοποθετημένος πάνω σε μικρογραφία 72×72.
                                Το IconBtn έχει κουτί T.h.sm που στο δάχτυλο γίνεται 44, δηλαδή θα σκέπαζε τη φωτογραφία. */}
                            <button
                              type="button"
                              aria-label={E ? E.removePhoto : 'Αφαίρεση φωτογραφίας'}
                              onClick={() => removePhoto(i)}
                              style={{ position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: T.radius.pill, border: 'none', background: 'var(--bg-base)', color: 'var(--text-primary)', fontSize: 13, lineHeight: 1, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'inherit', boxShadow: 'var(--elev-1)' }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {photoNote && <div role="status" style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8, lineHeight: 1.5 }}>{photoNote}</div>}
                  </div>

                  {err && <div role="alert"><InfoBanner tone="negative">{err}</InfoBanner></div>}
                  {/* Δευτερεύον: η κύρια κίνηση της πύλης είναι η πληρωμή. */}
                  <Btn variant="secondary" size="lg" type="submit" disabled={sending || !title.trim()}>{sending ? (L ? L.sending : 'Αποστολή…') : (E ? E.send : 'Στείλε αίτημα')}</Btn>
                </form>
              )}
              </Disclosure>
            </section>

            {/* ═══ Η ΜΙΣΘΩΣΗ, ΓΙΑ ΑΝΑΦΟΡΑ ══════════════════════════════════════════
                Τελευταία, γιατί δεν ζητά καμία κίνηση. Οι γραμμές χωρίς τιμή δεν
                γράφονται: ο ενοικιαστής διάβαζε «Μηνιαίο ενοίκιο 0,00€» και δύο
                φορές «Χωρίς ημερομηνία». Οταν δεν ξέρουμε τίποτα, το λέει μία
                γραμμή αντί για τέσσερις που μοιάζουν με απάντηση. */}
            {(() => {
              const rows = [
                fact(E ? E.rent : 'Μηνιαίο ενοίκιο', data.tenant.rent, money),
                fact(E ? E.leaseStart : 'Έναρξη μίσθωσης', data.tenant.lease_start, day),
                fact(E ? E.leaseEnd : 'Λήξη μίσθωσης', data.tenant.lease_end, day),
                fact(E ? E.deposit : 'Εγγύηση', data.tenant.deposit, money),
              ].filter((r): r is [string, string] => r !== null);
              return (
                <section data-section="lease" style={{ ...card, paddingTop: rows.length > 0 ? 8 : undefined, paddingBottom: rows.length > 0 ? 8 : undefined }}>
                  {rows.length > 0 ? rows.map(([k, v], i) => row(k, v, i === rows.length - 1)) : (
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      {E ? E.noLease : 'Τα στοιχεία της μίσθωσης δεν έχουν συμπληρωθεί ακόμη.'}
                    </div>
                  )}
                </section>
              );
            })()}
            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-tertiary)', marginTop: 8 }}>{L ? L.poweredBy : 'Με το PROPERWISE'} · <a href={L ? '/en/privacy' : '/privacy'} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}>{L ? L.privacy : 'Απόρρητο'}</a></div>
          </>
        )}
      </div>
    </div>
  );
}
