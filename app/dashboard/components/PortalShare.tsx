'use client';

// ═══════════════════════════════════════════════════════════════════════════
// PortalShare, πλευρά ιδιοκτήτη για την Πύλη ενοικιαστή. Δημιουργεί/κοινοποιεί
// τον σύνδεσμο και εμφανίζει τα εισερχόμενα αιτήματα βλάβης (cross-tab).
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useState, useCallback, useMemo, type CSSProperties } from 'react';
import { Inbox } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import * as expenses from '@/lib/data/expenses';
import * as calendar from '@/lib/data/calendar'
import * as tenantStore from '@/lib/data/tenants';
import * as portalStore from '@/lib/data/portal';
import { T, fd, fe, EmptyState, Skeleton, pressable, Btn, InfoBanner } from '@/components/Theme';
import { notify, notifyOk, notifyError } from '@/components/Toast';
import { athensToday } from '@/lib/core/time';
import { parseAmount } from '@/lib/core/greek';
import { saved } from '@/components/dbWrite';
import { failed } from '@/lib/core/dbError';
import { photosKey, signMaintenancePhotos, PHOTOS_MISSING_SAY, PHOTOS_REVOKED_SAY } from '@/lib/maintenance/photos';
import { useLoad } from '@/app/hooks/useLoad';
import { Toggle } from './UIComponents';
import { confirmDialog } from '@/components/confirmBus';
import PortalOwnerTools from './PortalOwnerTools';
import { RENT_WORDS } from './rentWords';

interface Req { id: string; title: string; description: string | null; contact: string | null; status: string; created_at: string; photos?: string[] | null; }

// Ο σύνδεσμος της πύλης ανήκει σε ΑΝΘΡΩΠΟ, όχι σε θέση.
//
// Όσο το portal_links κρατούσε μόνο property_id, η get_portal_data έβρισκε τον
// ενοικιαστή ως «ο πιο πρόσφατος του ακινήτου». Όταν άλλαζε ενοικιαστής, το
// παλιό token συνέχιζε να δουλεύει και άρχιζε να δείχνει τα στοιχεία του νέου:
// ονοματεπώνυμο, μίσθωμα, εγγύηση, IBAN, απλήρωτα. Ο παλιός δεν χρειαζόταν να
// κάνει τίποτα — αρκούσε να ξανανοίξει έναν σύνδεσμο που είχε ήδη.
//
// Εδώ κλείνει η πλευρά της εφαρμογής: κάθε νέος σύνδεσμος γεννιέται δεμένος
// στον σημερινό ενοικιαστή και όταν αλλάξει ενοικιαστής ο ιδιοκτήτης το βλέπει
// και εκδίδει νέο. Το ίδιο σχήμα με τη βάση (uuid χωρίς παύλες).
const newToken = () => crypto.randomUUID().replace(/-/g, '');

// Το σήμα των εκκρεμών αιτημάτων: κουτί 20×20 που γίνεται χάπι όταν μπει διψήφιος
// αριθμός. Η γωνία είναι το κουπόνι `pill` της κλίμακας — σε ύψος 20 το πρόγραμμα
// περιήγησης το περιορίζει σε τέλειο κύκλο, δηλαδή ίδια εικόνα με το χειροκίνητο 10
// που υπήρχε, χωρίς όμως νούμερο γραμμένο στο χέρι.
const pendingBadge: CSSProperties = {
  minWidth: 20, height: 20, borderRadius: T.radius.pill,
  fontSize: 'var(--fs-xs)', fontWeight: 700, fontFamily: T.font.sans,
  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 6px',
};

export default function PortalShare({ propertyId, userId }: { propertyId: string; userId: string }) {
  const supabase = createClient();
  const [token, setToken] = useState<string | null>(null);
  const [reqs, setReqs] = useState<Req[]>([]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [payLink, setPayLink] = useState('');       // σύνδεσμος πληρωμής ιδιοκτήτη
  const [pinSet, setPinSet] = useState(false);       // αν έχει οριστεί PIN πύλης
  const [pinInput, setPinInput] = useState('');
  // ΤΟ PIN ΕΙΝΑΙ ΑΝΟΙΧΤΟ ΑΠΟ ΠΡΟΕΠΙΛΟΓΗ (απόφαση ιδιοκτήτη 10/11/2026). Ο
  // ιδιοκτήτης μπορεί να το κλείσει πριν από την ενεργοποίηση. Το `freshPin`
  // είναι το καθαρό PIN που μόλις γράφτηκε: φαίνεται μία φορά, μόνο σε αυτή τη
  // συνεδρία, για να το αντιγράψει. Στη βάση υπάρχει μόνο το hash του.
  const [withPin, setWithPin] = useState(true);
  const [freshPin, setFreshPin] = useState<string | null>(null);
  const [pinCopy, setPinCopy] = useState<'idle' | 'done' | 'failed'>('idle');
  const [cfgOpen, setCfgOpen] = useState(false);     // πτυσσόμενες ρυθμίσεις πύλης
  const [synced, setSynced] = useState<Set<string>>(new Set());   // αιτήματα που πήγαν στο Ημερολόγιο (τρέχουσα συνεδρία)
  const [costFor, setCostFor] = useState<string | null>(null);    // ποιο αίτημα καταχωρεί δαπάνη
  const [cost, setCost] = useState('');
  // Όσο τρέχουν τα δύο ερωτήματα, το token είναι null και τα reqs κενά: η κάρτα
  // έδειχνε τη ΛΑΘΟΣ κατάσταση («ενεργοποίησε πύλη», «κανένα αίτημα») και μετά
  // αναβόσβηνε στη σωστή. Ο σκελετός κρατά τη θέση μέχρι να μάθουμε την αλήθεια.
  const [loading, setLoading] = useState(true);
  const [linkTenant, setLinkTenant] = useState<string | null>(null);              // σε ποιον ενοικιαστή είναι δεμένος ο σύνδεσμος
  const [tenant, setTenant] = useState<{ id: string; full_name: string | null } | null>(null);  // ποιος μένει τώρα
  // Το maintenance-photos είναι ΙΔΙΩΤΙΚΟ bucket: το αποθηκευμένο είναι
  // διαδρομή, όχι διεύθυνση. Η κάρτα την έβαζε ωμή στο <img src> και ο
  // περιηγητής τη διάβαζε ως σχετικό URL πάνω στο /dashboard: 404 και
  // σπασμένη εικόνα σε κάθε αίτημα με φωτογραφίες. Ιδια υπογραφή με το
  // MaintenanceView, από το ίδιο σημείο.
  const [signedPhotos, setSignedPhotos] = useState<Record<string, string[]>>({});
  // Φωτογραφίες που η κλήση γύρισε χωρίς υπογραφή: ανέβηκαν με σύνδεσμο που
  // ανακλήθηκε. Ουδέτερη σημείωση αντί για σπασμένη εικόνα ή σιωπή.
  const [unsignedPhotos, setUnsignedPhotos] = useState<Record<string, number>>({});
  /** Από τις μη υπογεγραμμένες, όσες είναι σε φάκελο παλιού κουπονιού. */
  const [revokedPhotos, setRevokedPhotos] = useState<Record<string, number>>({});
  // Μόλις έγινε ανάκληση: ο νέος σύνδεσμος δεν έχει φύγει ακόμη για κανέναν.
  // Μένει μια γραμμή με αποστολή ενός πατήματος ώσπου να σταλεί.
  const [justRevoked, setJustRevoked] = useState(false);
  // Ιδιος λόγος με την καρτέλα φροντίδας: κενός χάρτης σημαίνει και «καμία
  // φωτογραφία» και «δεν φόρτωσαν». Το δεύτερο λέγεται.
  const [photoErr, setPhotoErr] = useState('');
  // Το ίδιο κενό με τις φωτογραφίες, ένα επίπεδο πιο πάνω: η άδεια λίστα
  // αιτημάτων σημαίνει και «κανένα αίτημα» και «δεν διαβάστηκαν».
  const [reqsErr, setReqsErr] = useState('');
  // Και το ίδιο για τον ίδιο τον σύνδεσμο: άδεια γραμμή σημαίνει και «δεν έχει
  // ενεργοποιηθεί πύλη» και «δεν ξέρουμε αν έχει».
  const [linkErr, setLinkErr] = useState('');
  /** Πότε λήγει ο σύνδεσμος. `null` σε παλιές γραμμές χωρίς λήξη. */
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  /** Ο τρόπος επικοινωνίας της πύλης (20261211160000): εξ ορισμού κλειστός. */
  const [contact, setContact] = useState<{ shown: boolean; kind: portalStore.ContactKind; value: string }>({ shown: false, kind: 'phone', value: '' });

  const load = useCallback(async () => {
    // «ΔΕΝ ΕΧΕΙΣ ΠΥΛΗ» ΕΝΩ ΕΧΕΙ. Το `error` πεταγόταν κι η άδεια γραμμή έβγαζε
    // την κάρτα ενεργοποίησης: ο ιδιοκτήτης διάβαζε ότι ο ενοικιαστής δεν έχει
    // πρόσβαση, ενώ ο σύνδεσμος ζούσε κι άνοιγε σε όποιον τον είχε — και το
    // κουμπί «Ενεργοποίηση πύλης» ήταν το μόνο που του προσφερόταν. Σε αποτυχία
    // δεν λέγεται πια τίποτα για την πύλη ούτε προσφέρεται ενεργοποίηση.
    const { row, error: linkError } = await portalStore.link(supabase, propertyId, userId);
    setLinkErr(linkError ? failed('Η πύλη ενοικιαστή δεν διαβάστηκε', linkError) : '');
    setToken(row?.token || null);
    setPayLink(row?.payment_link || '');
    setPinSet(!!row?.pin_hash);
    setLinkTenant(row?.tenant_id || null);
    setContact({ shown: !!row?.contact_shown, kind: row?.contact_kind === 'email' ? 'email' : 'phone', value: row?.contact_value || '' });
    // ══ Η ΛΗΞΗ ΚΥΛΑΕΙ ΟΣΟ Η ΜΙΣΘΩΣΗ ΕΙΝΑΙ ΖΩΝΤΑΝΗ ═══════════════════════════
    // Ο σύνδεσμος γεννιέται με 365 ημέρες ζωής κι καμία διαδρομή δεν τον
    // ανανέωνε. Η ελληνική μίσθωση κατοικίας είναι τριετής κατ' ελάχιστο: στον
    // δωδέκατο μήνα ο μισθωτής πατούσε ό,τι είχε στο κινητό του κι έβλεπε κενή
    // σελίδα, χωρίς τίποτα να το πει στον ιδιοκτήτη. Το άνοιγμα ΑΥΤΗΣ της
    // οθόνης είναι η απόδειξη ότι η μίσθωση τον απασχολεί ακόμη, οπότε γεμίζει
    // ξανά το παράθυρο. Λογαριασμός που δεν τον άγγιξε κανείς για έναν χρόνο
    // αφήνει τον σύνδεσμο να πεθάνει — που ήταν εξαρχής ο λόγος της λήξης.
    let until = row?.expires_at ?? null;
    if (row?.token && portalStore.needsRenewal(until, new Date())) {
      const now = new Date();
      const { error: renewErr } = await portalStore.renew(supabase, propertyId, userId, now);
      // Σιωπηλή αποτυχία εδώ ΔΕΝ κρύβεται: η ημερομηνία από κάτω μένει η παλιά
      // κι ο ιδιοκτήτης βλέπει ότι πλησιάζει, αντί να του υποσχεθούμε ανανέωση
      // που δεν έγινε.
      if (!renewErr) until = new Date(now.getTime() + portalStore.LIFETIME_DAYS * 86_400_000).toISOString();
    }
    setExpiresAt(until);
    // «Ο τρέχων μισθωτής» έρχεται από το στρώμα, που τον ορίζει μία φορά για
    // όλη την εφαρμογή: όποιος δεν έχει φύγει, με τη νεότερη μίσθωση πρώτη. Εδώ
    // έλεγε «ο πιο πρόσφατα δημιουργημένος», που είναι άλλος άνθρωπος όταν ο
    // ιδιοκτήτης διορθώσει παλιά καταχώρηση.
    const t = await tenantStore.current<{ id: string; full_name: string }>(supabase, propertyId, tenantStore.NAME_COLUMNS, userId);
    setTenant(t || null);
    // ΤΟΝ ΜΕΤΡΗΤΗ ΤΟΝ ΔΙΑΒΑΖΕΙ Ο ΙΔΙΟΚΤΗΤΗΣ ΩΣ ΒΕΒΑΙΩΣΗ. Το `error` πεταγόταν:
    // σε αποτυχία ανάγνωσης έσβηνε ο αριθμός δίπλα στον τίτλο, η κάρτα έγραφε
    // «Αιτήματα (0 εκκρεμή)» κι από κάτω «Κανένα αίτημα ακόμη» — ό,τι ακριβώς
    // δείχνει κι όταν πράγματι δεν έχει στείλει τίποτα ο ενοικιαστής. Μια
    // βλάβη που τρέχει έμενε έτσι αδιάβαστη. Τώρα λέγεται η τρίτη κατάσταση:
    // δεν ξέρουμε, χωρίς αριθμό και χωρίς βεβαίωση.
    const { data: r, error: reqsError } = await supabase.from('maintenance_requests').select('*').eq('property_id', propertyId).eq('user_id', userId).order('created_at', { ascending: false });
    setReqsErr(reqsError ? failed('Τα αιτήματα βλάβης δεν διαβάστηκαν', reqsError) : '');
    setReqs(reqsError ? [] : ((r as Req[]) || []));
    setLoading(false);
  }, [propertyId, userId, supabase]);

  const saveLink = async () => {
    const v = payLink.trim();
    if (v && !portalStore.normalPayLink(v)) { notifyError(RENT_WORDS.badPayLink); return; }
    setBusy(true);
    const ok = await saved('Ο σύνδεσμος πληρωμής δεν αποθηκεύτηκε',
      portalStore.savePaymentLink(supabase, propertyId, userId, v));
    setBusy(false);
    if (ok) notifyOk('Ο σύνδεσμος πληρωμής αποθηκεύτηκε');
  };
  // Η ΚΛΕΙΔΑΡΙΑ ΠΟΥ ΕΛΕΓΕ «ΚΛΕΙΔΩΣΑ» ΧΩΡΙΣ ΝΑ ΤΟ ΞΕΡΕΙ.
  //
  // Η set_portal_pin επιστρέφει boolean: ψευδές όταν το UPDATE δεν άγγιξε καμία
  // γραμμή — ξένο ή ανύπαρκτο token, ληγμένη συνεδρία. Οι δύο χειριστές πέταγαν
  // και το `data` και το `error` και έλεγαν ΠΑΝΤΑ «Ο κωδικός πύλης ορίστηκε».
  // Ο ιδιοκτήτης έφευγε πιστεύοντας ότι κλείδωσε την πύλη του ενοικιαστή, με
  // pin_hash ακόμη null: ο σύνδεσμος άνοιγε σε όποιον τον είχε. Δίπλα, η
  // saveLink έκανε ήδη το σωστό με τη `saved`. Ιδια σύμβαση και εδώ.
  const writePin = async (pin: string): Promise<boolean> => {
    if (!token) return false;
    const what = pin ? 'Ο κωδικός πύλης δεν ορίστηκε' : 'Ο κωδικός πύλης δεν καταργήθηκε';
    setBusy(true);
    const r = await portalStore.writePin(supabase, token, pin);
    setBusy(false);
    return pinOutcome(r, what);
  };
  // `none`: η κλήση πέτυχε αλλά δεν βρέθηκε δική σου γραμμή με αυτό το token.
  // `mfa`: λείπει η επαλήθευση δύο βημάτων και το μήνυμα λέει πού ανοίγει.
  const pinOutcome = (r: { result: portalStore.PinWrite; error: unknown }, what: string): boolean => {
    if (r.result === 'ok') return true;
    if (r.result === 'mfa') notifyError(portalStore.MFA_PIN_SAY);
    else notifyError(failed(what, r.error ?? undefined));
    return false;
  };
  const savePin = async () => {
    const pin = pinInput.trim();
    if (!await writePin(pin)) return;
    setPinSet(!!pin); setPinInput(''); setFreshPin(null);
    notifyOk(pin ? 'Ο κωδικός πύλης ορίστηκε' : 'Ο κωδικός πύλης καταργήθηκε');
  };
  const clearPin = async () => {
    if (!await writePin('')) return;
    setPinSet(false); setPinInput(''); setFreshPin(null); notifyOk('Ο κωδικός πύλης καταργήθηκε');
  };
  // Τυχαίο PIN: γράφεται hash στη βάση και το καθαρό φαίνεται μία φορά.
  const addRandomPin = async (forToken = token): Promise<boolean> => {
    if (!forToken) return false;
    const pin = portalStore.newPin();
    const what = 'Ο κωδικός πύλης δεν ορίστηκε';
    setBusy(true);
    const r = await portalStore.writePin(supabase, forToken, pin);
    setBusy(false);
    if (!pinOutcome(r, what)) return false;
    setPinSet(true); setFreshPin(pin); setPinCopy('idle');
    return true;
  };
  // Η ΑΝΤΙΓΡΑΦΗ ΛΕΕΙ ΤΗΝ ΑΛΗΘΕΙΑ. Το «Αντιγράφηκε» φαίνεται μόνο όταν το
  // πρόχειρο το δέχτηκε. Χωρίς πρόχειρο (μη ασφαλές πλαίσιο, άρνηση άδειας) η
  // οθόνη λέει να σημειωθεί και το PIN μένει ορατό και επιλέξιμο ως κείμενο.
  const copyPin = async () => {
    if (!freshPin) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard');
      await navigator.clipboard.writeText(freshPin);
      setPinCopy('done'); setTimeout(() => setPinCopy('idle'), 2000);
    } catch { setPinCopy('failed'); }
  };

  useLoad(load);

  const photoSig = useMemo(() => photosKey(reqs), [reqs]);
  useEffect(() => {
    let alive = true;
    signMaintenancePhotos(supabase, reqs, token).then(r => { if (alive) { setSignedPhotos(r.map); setUnsignedPhotos(r.unsigned); setRevokedPhotos(r.revoked); setPhotoErr(r.error); } });
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoSig, token]);

  const enable = async () => {
    setBusy(true);
    // Το tenant_id μπαίνει ΤΩΡΑ, στη γέννηση του συνδέσμου. Αν το ακίνητο δεν
    // έχει ακόμη ενοικιαστή μένει null — δεν υπάρχει κάτι να διαρρεύσει — και ο
    // ιδιοκτήτης θα δει το κουμπί δεσίματος μόλις καταχωρήσει τον πρώτο.
    const { data, error } = await portalStore.create(supabase, propertyId, userId, tenant?.id ?? null);
    setBusy(false);
    if (error || !data) { if (error) notifyError(failed('Η ρύθμιση της πύλης δεν αποθηκεύτηκε', error)); return; }
    setToken(data.token); setLinkTenant(data.tenant_id || null);
    // Αν το PIN δεν γραφτεί, ο σύνδεσμος υπάρχει χωρίς PIN: το σφάλμα έχει ήδη
    // φανεί και από κάτω μένει η σύσταση «Πρόσθεσε PIN» με ένα κουμπί.
    if (withPin) await addRandomPin(data.token);
  };

  // Δέσιμο σε ενοικιαστή που δεν είχε δεθεί ποτέ. Ο σύνδεσμος ήδη έδειχνε αυτόν
  // (fallback «ο πιο πρόσφατος»), οπότε κανείς δεν χάνει και δεν κερδίζει
  // πρόσβαση — το token μένει ίδιο και ο ενοικιαστής δεν χρειάζεται νέο.
  const bind = async () => {
    if (!tenant) return;
    setBusy(true);
    const { error } = await portalStore.bindTenant(supabase, propertyId, userId, tenant.id);
    setBusy(false);
    if (error) { notifyError(failed('Η ρύθμιση της πύλης δεν αποθηκεύτηκε', error)); return; }
    setLinkTenant(tenant.id);
    notifyOk('Ο σύνδεσμος δέθηκε στον τρέχοντα ενοικιαστή');
  };

  // Αλλαγή ενοικιαστή: ΔΕΝ αρκεί να αλλάξει το tenant_id — ο προηγούμενος έχει
  // ήδη το token στο κινητό του. Γυρίζει και το token, οπότε ο παλιός σύνδεσμος
  // πεθαίνει την ίδια στιγμή και ο νέος ενοικιαστής παίρνει δικό του.
  const reissue = async () => {
    if (!tenant) return;
    setBusy(true);
    const t = newToken();
    const { error } = await portalStore.reissue(supabase, propertyId, userId, tenant.id, t);
    setBusy(false);
    if (error) { notifyError(failed('Η ρύθμιση της πύλης δεν αποθηκεύτηκε', error)); return; }
    setToken(t); setLinkTenant(tenant.id); setCopied(false);
    // ΝΕΟΣ ΕΝΟΙΚΙΑΣΤΗΣ, ΝΕΟ PIN. Ο προηγούμενος ήξερε το παλιό. Ο σύνδεσμός του
    // πέθανε ήδη με το νέο token, όμως ο νέος ενοικιαστής χρειάζεται κωδικό
    // που να τον έχει ο ιδιοκτήτης στο χέρι, όχι έναν που ίσως έχει ξεχάσει.
    if (pinSet) {
      if (await addRandomPin(t)) notifyOk('Νέος σύνδεσμος και νέος κωδικός PIN. Ο παλιός σύνδεσμος έπαψε να ισχύει· στείλε τα νέα στον ενοικιαστή.');
      return;
    }
    notifyOk('Νέος σύνδεσμος. Ο παλιός έπαψε να ισχύει· στείλε τον νέο στον ενοικιαστή.');
  };

  // ΑΝΑΚΛΗΣΗ ΧΩΡΙΣ ΑΛΛΑΓΗ ΕΝΟΙΚΙΑΣΤΗ. Ο σύνδεσμος ταξιδεύει σε μηνύματα·
  // όταν διαρρεύσει, ο παλιός πρέπει να σταματήσει να ανοίγει αμέσως. Νέο
  // κουπόνι, ίδιος ενοικιαστής, ίδιος κωδικός PIN (lib/data/portal.ts, rotate).
  const revoke = async () => {
    if (!token) return;
    if (!await confirmDialog({
      title: 'Ανάκληση συνδέσμου;',
      message: portalStore.REVOKE_CONFIRM_SAY,
      confirmLabel: 'Ανάκληση', tone: 'negative',
    })) return;
    setBusy(true);
    const t = newToken();
    const { error } = await portalStore.rotate(supabase, propertyId, userId, t);
    setBusy(false);
    if (error) { notifyError(failed('Ο σύνδεσμος δεν ανακλήθηκε', error)); return; }
    setToken(t); setCopied(false); setJustRevoked(true);
    notifyOk('Ο παλιός σύνδεσμος ανακλήθηκε. Ο νέος είναι έτοιμος για αποστολή.');
  };

  // Δεμένος σε ΑΛΛΟΝ από αυτόν που μένει τώρα: ο παλιός σύνδεσμος δείχνει σε
  // άνθρωπο που έφυγε. Χωρίς τρέχοντα ενοικιαστή δεν υπάρχει κρίση να γίνει.
  const staleLink = !!token && !!tenant && !!linkTenant && linkTenant !== tenant.id;
  const unboundLink = !!token && !!tenant && !linkTenant;

  // Η ΔΙΕΥΘΥΝΣΗ ΕΡΧΕΤΑΙ ΑΠΟ ΤΟ ΠΕΡΙΒΑΛΛΟΝ, ΟΧΙ ΑΠΟ ΤΟΝ ΠΕΡΙΗΓΗΤΗ. Αυτός ο
  // σύνδεσμος φεύγει σε άλλον άνθρωπο: γραμμένος από το `location.origin`, ο
  // ιδιοκτήτης που δούλευε σε διεύθυνση προεπισκόπησης θα έστελνε στον μισθωτή
  // του διεύθυνση που αύριο δεν απαντά.
  const url = portalStore.portalUrl(token);
  // Η ΔΙΑΤΥΠΩΣΗ ΑΚΟΛΟΥΘΕΙ ΤΟ ΥΠΟΛΟΙΠΟ, ΟΧΙ ΤΟ ΑΝΤΙΣΤΡΟΦΟ. Μια ημερομηνία μόνη
  // της («λήγει 12/09/2027») δεν λέει αν είναι κοντά· ένας αριθμός ημερών μόνος
  // του δεν λέει πότε. Λέγονται κι τα δύο, με το υπόλοιπο πρώτο.
  const expiryNote = useMemo(() => {
    if (!token) return '';
    const d = portalStore.daysLeft(expiresAt, new Date());
    if (d === null) return '';
    const on = fd(expiresAt as string);
    // ΤΟ ΛΗΓΜΕΝΟ ΦΤΑΝΕΙ ΕΔΩ ΜΟΝΟ ΑΝ Η ΑΝΑΝΕΩΣΗ ΑΠΕΤΥΧΕ. Η φόρτωση αυτής της
    // οθόνης ανανεώνει ήδη κάθε σύνδεσμο κάτω από το κατώφλι, ληγμένο ή όχι —
    // οπότε αρνητικό υπόλοιπο σημαίνει ότι η γραφή δεν πέρασε, όχι ότι δεν
    // δοκιμάστηκε. Λέγεται αυτό ακριβώς, αντί για οδηγία που δεν βοηθά.
    if (d < 0) return `Ο σύνδεσμος έληξε στις ${on} κι η ανανέωση δεν αποθηκεύτηκε. Ξαναδοκίμασε σε λίγο.`;
    return `Ισχύει άλλες ${d} ${d === 1 ? 'ημέρα' : 'ημέρες'}, ως τις ${on}. Ανανεώνεται μόνος του όσο ανοίγεις αυτή την οθόνη.`;
  }, [token, expiresAt]);
  const copy = () => { if (url) { navigator.clipboard?.writeText(url); setCopied(true); setJustRevoked(false); setTimeout(() => setCopied(false), 2000); } };
  // ΑΠΟΣΤΟΛΗ ΜΕ ΕΝΑ ΠΑΤΗΜΑ. Στο κινητό ανοίγει το φύλλο κοινοποίησης· όπου δεν
  // υπάρχει, αντιγράφει. Ακύρωση από τον χρήστη δεν είναι σφάλμα.
  const share = async () => {
    if (!url) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try { await navigator.share({ title: 'Πύλη ενοικιαστή', url }); setJustRevoked(false); return; }
      catch (e) { if (e instanceof Error && e.name === 'AbortError') return; }
    }
    copy();
  };
  const setStatus = async (id: string, status: string) => {
    if (await saved('Η κατάσταση του αιτήματος δεν άλλαξε',
      supabase.from('maintenance_requests').update({ status }).eq('id', id))) load();
  };

  // Cross-tab: αίτημα βλάβης → Ημερολόγιο (προγραμματισμός επισκευής)
  const toCalendar = async (r: Req) => {
    const today = athensToday();
    const { error } = await calendar.insert(supabase, [calendar.row({ propertyId, userId }, 'portal', {
      title: `Επισκευή: ${r.title}`, category: 'maintenance',
      event_date: today, priority: 'high',
      notes: r.description ? `Αίτημα ενοικιαστή, ${r.description}` : 'Αίτημα ενοικιαστή',
    })]);
    if (error) { notifyError('Το αίτημα δεν μπήκε στο Ημερολόγιο'); return; }
    setSynced(prev => new Set(prev).add(r.id));
    if (r.status === 'new') setStatus(r.id, 'in_progress');
    notifyOk(`«${r.title}» μπήκε στο Ημερολόγιο με σημερινή ημερομηνία. Την αλλάζεις από το Ημερολόγιο.`);
  };

  // Cross-tab: ολοκληρωμένο αίτημα ως Δαπάνη (κόστος επισκευής)
  const toExpense = async (r: Req) => {
    const amt = parseAmount(cost);
    if (!amt || amt <= 0) { notify('Γράψε ποσό μεγαλύτερο από μηδέν.', { tone: 'warning' }); return; }
    const { error } = await expenses.insert(supabase, [expenses.row({ propertyId, userId }, {
      description: `Επισκευή: ${r.title}`, amount: amt,
      category: 'Συντήρηση & Επισκευές',
      date: athensToday(), paid: true,
      notes: r.description ? `Από αίτημα ενοικιαστή, ${r.description}` : 'Από αίτημα ενοικιαστή',
    })]);
    if (error) { notifyError('Η δαπάνη δεν καταχωρήθηκε'); return; }
    setCostFor(null); setCost('');
    notifyOk(`Η δαπάνη ${fe(amt)} καταχωρήθηκε στις Δαπάνες.`);
  };

  const pending = reqs.filter(r => r.status !== 'done');
  const STATUS_META: Record<string, { label: string; tone: string }> = {
    new:         { label: 'Νέο',          tone: 'neutral' },
    in_progress: { label: 'Σε εξέλιξη',   tone: 'accent' },
    done:        { label: 'Ολοκληρώθηκε', tone: 'positive' },
  };

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="po-disclosure" {...pressable(() => setOpen(o => !o))}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-secondary)' }}>Πύλη ενοικιαστή</div>
            <div className="po-subline" style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)' }}>Κοινοποίηση συνδέσμου και αιτήματα βλάβης</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {/* ΤΟ ΣΗΜΑ ΓΡΑΦΕΤΑΙ ΜΙΑ ΦΟΡΑ. Οι δύο εκδοχές —αριθμός εκκρεμών, ή «!»
              όταν δεν ξέρουμε— διαφέρουν σε ΔΥΟ πράγματα, το χρώμα κι το
              περιεχόμενο· οι υπόλοιπες δώδεκα ιδιότητες είναι ίδιες. Γραμμένες
              δύο φορές, η δεύτερη έφερε μαζί της κι δεύτερη ωμή γωνία. */}
          {(reqsErr || pending.length > 0) && (
            <span
              title={reqsErr ? 'Τα αιτήματα δεν διαβάστηκαν' : undefined}
              style={{ ...pendingBadge, background: reqsErr ? 'var(--warning)' : 'var(--accent)', color: reqsErr ? 'var(--on-tone)' : 'var(--accent-text)' }}>
              {reqsErr ? '!' : pending.length}
            </span>
          )}
          <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}><path d="m6 9 6 6 6-6"/></svg>
        </div>
      </div>

      {open && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Skeleton h={T.h.md} r={10} />
              {[0, 1].map(i => <Skeleton key={i} h={56} r={10} />)}
            </div>
          ) : linkErr ? (
            <InfoBanner tone="negative">{linkErr} Ανανέωσε τη σελίδα· ώσπου να διαβαστεί, δεν ξέρουμε αν η πύλη είναι ήδη ενεργή· η ενεργοποίηση μένει κλειστή ώστε να μη χαθεί ο σύνδεσμος που ίσως έχει ήδη ο ενοικιαστής.</InfoBanner>
          ) : !token ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.5, flex: 1, minWidth: 200 }}>Ενεργοποίησε έναν ασφαλή σύνδεσμο για τον ενοικιαστή: βλέπει ενοίκιο και στοιχεία μίσθωσης και στέλνει αιτήματα βλάβης.</div>
              <Btn variant="secondary" onClick={enable} disabled={busy}>{busy ? 'Ενεργοποίηση…' : 'Ενεργοποίηση πύλης'}</Btn>
              <div style={{ flexBasis: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <Toggle on={withPin} onChange={setWithPin} label="Με κωδικό PIN" />
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5 }}>
                  {withPin
                    ? 'Η πύλη ανοίγει μόνο με τον κωδικό, που θα τον δεις μία φορά για να τον δώσεις στον ενοικιαστή.'
                    : 'Χωρίς κωδικό, όποιος έχει τον σύνδεσμο βλέπει το IBAN πληρωμής και τα στοιχεία της μίσθωσης.'}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Ο σύνδεσμος δείχνει σε άνθρωπο που έφυγε. Ο ιδιοκτήτης δεν είχε
                  ως τώρα κανέναν τρόπο να το δει — και ο παλιός ενοικιαστής
                  έβλεπε τα στοιχεία του νέου. Μία πρόταση, ένα κουμπί. */}
              {staleLink && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', background: 'var(--warning-soft)', border: '1px solid var(--warning-border)', borderRadius: 10, padding: '10px 12px', marginBottom: 12 }}>
                  <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--warning-on-container)', lineHeight: 1.5, flex: 1, minWidth: 200 }}>
                    Ο σύνδεσμος ανήκει στον προηγούμενο ενοικιαστή. Έκδωσε νέον για <strong>{tenant?.full_name || 'τον σημερινό ενοικιαστή'}</strong>· ο παλιός παύει αμέσως να ισχύει.
                  </div>
                  {/* Μένει χειροποίητο: το γέμισμα είναι var(--warning) και το Btn έχει μόνο accent, οπότε η προειδοποιητική σήμανση θα χανόταν. */}
                  <button onClick={reissue} disabled={busy} style={{ height: T.h.sm, padding: '0 14px', borderRadius: T.radius.pill, border: 'none', background: 'var(--warning)', color: 'var(--on-tone)', fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', fontWeight: 700, cursor: busy ? 'default' : 'pointer', whiteSpace: 'nowrap' }}>{busy ? 'Έκδοση…' : 'Έκδοση νέου συνδέσμου'}</button>
                </div>
              )}
              {unboundLink && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: '10px 12px', marginBottom: 12 }}>
                  <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.5, flex: 1, minWidth: 200 }}>
                    Ο σύνδεσμος δεν είναι δεμένος σε ενοικιαστή, οπότε θα ακολουθεί όποιον μένει κάθε φορά. Δέσ&apos; τον στον <strong>{tenant?.full_name || 'σημερινό ενοικιαστή'}</strong>· ο ίδιος σύνδεσμος συνεχίζει να δουλεύει.
                  </div>
                  <Btn variant="secondary" onClick={bind} disabled={busy}>{busy ? 'Δέσιμο…' : 'Δέσιμο στον ενοικιαστή'}</Btn>
                </div>
              )}
              {justRevoked && (
                <div role="status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, padding: '10px 12px', marginBottom: 12 }}>
                  <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.5, flex: 1, minWidth: 200 }}>
                    Ο νέος σύνδεσμος δεν έχει σταλεί ακόμη στον ενοικιαστή.
                  </div>
                  <Btn variant="primary" onClick={() => { void share(); }}>{copied ? 'Αντιγράφηκε' : 'Αποστολή νέου συνδέσμου'}</Btn>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14, flexWrap: 'wrap' }}>
                <input aria-label="Σύνδεσμος πύλης" readOnly value={url} onFocus={e => e.currentTarget.select()} style={{ flex: 1, minWidth: 200, background: 'var(--bg-base)', border: '1px solid var(--border-default)', borderRadius: T.radius.xs, padding: '9px 12px', fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.mono, outline: 'none' }} />
                <Btn variant="secondary" onClick={copy}>{copied ? 'Αντιγράφηκε' : 'Αντιγραφή'}</Btn>
                <Btn variant="secondary" href={url} newTab>Άνοιγμα</Btn>
                <Btn variant="ghost" onClick={() => { void revoke(); }} disabled={busy}>Ανάκληση</Btn>
              </div>
              {/* Ο,ΤΙ ΛΗΓΕΙ ΣΙΩΠΗΛΑ ΕΙΝΑΙ ΠΑΓΙΔΑ, ΑΚΟΜΗ ΚΙ ΟΤΑΝ ΑΝΑΝΕΩΝΕΤΑΙ
                  ΜΟΝΟ ΤΟΥ. Ο ιδιοκτήτης έχει δικαίωμα να ξέρει τι έχει δώσει
                  στον μισθωτή του κι για πόσο· η γραμμή μπαίνει κάτω από τον
                  σύνδεσμο, όπου κοιτάει τη στιγμή που τον στέλνει. */}
              {expiryNote && (
                <p style={{ margin: '-8px 0 14px', fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>
                  {expiryNote}
                </p>
              )}

              {/* ΤΟ PIN ΦΑΙΝΕΤΑΙ ΜΙΑ ΦΟΡΑ. Στη βάση ζει μόνο το hash, οπότε αν χαθεί
                  ο ιδιοκτήτης ορίζει νέο από τις ρυθμίσεις. */}
              {freshPin && (
                <div role="status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: T.radius.inner, padding: '10px 12px', marginBottom: 14 }}>
                  <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.5, flex: 1, minWidth: 200 }}>
                    Κωδικός PIN: <strong style={{ fontFamily: T.font.num, fontSize: 'var(--fs-base)', color: 'var(--text-primary)', letterSpacing: '0.08em', userSelect: 'all' }}>{freshPin}</strong>
                    {pinCopy === 'failed' && <><br /><span role="alert" style={{ color: 'var(--warning-on-container)' }}>Δεν αντιγράφηκε, σημείωσέ το.</span></>}
                    <br />Δώσ&apos; τον στον ενοικιαστή μαζί με τον σύνδεσμο. Δεν θα τον ξαναδείς εδώ· αν χαθεί, όρισε νέο στις ρυθμίσεις.
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Btn variant="secondary" onClick={() => { void copyPin(); }}>{pinCopy === 'done' ? 'Αντιγράφηκε' : 'Αντιγραφή'}</Btn>
                    <Btn variant="secondary" onClick={() => setFreshPin(null)}>Το κράτησα</Btn>
                  </div>
                </div>
              )}
              {!pinSet && !freshPin && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, padding: '10px 12px', marginBottom: 14 }}>
                  <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.5, flex: 1, minWidth: 200 }}>
                    Η πύλη ανοίγει χωρίς κωδικό: όποιος έχει τον σύνδεσμο βλέπει το IBAN πληρωμής και τα στοιχεία της μίσθωσης.
                  </div>
                  <Btn variant="secondary" onClick={() => { void addRandomPin(); }} disabled={busy}>Πρόσθεσε PIN</Btn>
                </div>
              )}

              {/* Ρυθμίσεις πύλης: κωδικός προστασίας + σύνδεσμος πληρωμής */}
              <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 10, padding: '10px 12px', marginBottom: 14 }}>
                <div className="po-disclosure" style={{ gap: 10 }} {...pressable(() => setCfgOpen(o => !o))}>
                  <div style={{ fontFamily: T.font.sans, fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>Ρυθμίσεις πύλης</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 'var(--fs-xs)', fontFamily: T.font.sans, color: pinSet ? 'var(--positive)' : 'var(--text-tertiary)' }}>{pinSet ? 'Κωδικός ενεργός' : 'Χωρίς κωδικό'}</span>
                    <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: cfgOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}><path d="m6 9 6 6 6-6"/></svg>
                  </div>
                </div>
                {cfgOpen && (
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div>
                      <div style={{ fontSize: 'var(--fs-base)', lineHeight: 1.3, fontFamily: T.font.sans, fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 6 }}>Σύνδεσμος πληρωμής (προαιρετικό)</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, marginBottom: 8, lineHeight: 1.5 }}>Επικόλλησε τον σύνδεσμο του παρόχου (Stripe, Viva, PayPal, Revolut). Ο ενοικιαστής βλέπει κουμπί «Πληρωμή τώρα» και πληρώνει εκεί, όχι εδώ.</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <input aria-label="Σύνδεσμος πληρωμής" value={payLink} onChange={e => setPayLink(e.target.value)} placeholder="https://..." style={{ flex: 1, minWidth: 180, background: 'var(--bg-base)', border: '1px solid var(--border-default)', borderRadius: T.radius.xs, padding: '9px 12px', fontSize: 12, color: 'var(--text-primary)', fontFamily: T.font.mono, outline: 'none' }} />
                        <Btn variant="secondary" onClick={saveLink} disabled={busy}>Αποθήκευση</Btn>
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 'var(--fs-base)', lineHeight: 1.3, fontFamily: T.font.sans, fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 6 }}>Κωδικός προστασίας</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, marginBottom: 8, lineHeight: 1.5 }}>Χωρίς αυτόν δεν ανοίγει η πύλη. Δώσ&apos; τον μόνο στον ενοικιαστή.</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <input aria-label="Κωδικός PIN" value={pinInput} onChange={e => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 8))} inputMode="numeric" placeholder={pinSet ? 'Νέος κωδικός' : '4 έως 8 ψηφία'} style={{ flex: 1, minWidth: 140, background: 'var(--bg-base)', border: '1px solid var(--border-default)', borderRadius: T.radius.xs, padding: '9px 12px', fontSize: 12, color: 'var(--text-primary)', fontFamily: T.font.num, outline: 'none' }} />
                        <Btn variant="primary" onClick={savePin} disabled={busy || pinInput.length < 4}>{pinSet ? 'Αλλαγή' : 'Ορισμός'}</Btn>
                        {pinSet && <Btn variant="secondary" onClick={clearPin} disabled={busy}>Κατάργηση</Btn>}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Φάση 2: μήνυμα, κοινοποίηση εγγράφων, επικοινωνία. Για τον ενοικιαστή
                  του συνδέσμου· με σύνδεσμο προηγούμενου ενοικιαστή, πρώτα νέος σύνδεσμος.
                  Αδέσμευτος σύνδεσμος δεν δείχνει μηνύματα ή έγγραφα (20261211160000),
                  οπότε πρώτα δέσιμο, από την ειδοποίηση πιο πάνω. */}
              {!staleLink && linkTenant && (
                <PortalOwnerTools key={`${token}-${linkTenant}`} propertyId={propertyId} userId={userId}
                  tenantId={linkTenant} contact={contact} />
              )}

              <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', marginBottom: 8 }}>Αιτήματα{reqsErr ? '' : ` (${pending.length} εκκρεμή)`}</div>
              {/* ΜΙΑ ΦΟΡΑ ΠΑΝΩ ΑΠΟ ΤΗ ΛΙΣΤΑ, ΟΧΙ ΜΙΑ ΑΝΑ ΑΙΤΗΜΑ: η υπογραφή γίνεται
                  με ΜΙΑ κλήση για όλες τις φωτογραφίες όλων των αιτημάτων, οπότε η
                  αποτυχία είναι επίσης μία. */}
              {photoErr && <InfoBanner tone="negative">{photoErr} Τα αιτήματα φαίνονται κανονικά· λείπουν μόνο οι εικόνες τους.</InfoBanner>}
              {reqsErr ? (
                <InfoBanner tone="negative">{reqsErr} Ανανέωσε τη σελίδα· ώσπου να διαβαστούν, δεν ξέρουμε αν σε περιμένει αίτημα βλάβης.</InfoBanner>
              ) : reqs.length === 0 ? (
                <EmptyState icon={<Inbox size={20} />} title="Κανένα αίτημα ακόμη" hint="Τα αιτήματα βλάβης από την πύλη του ενοικιαστή εμφανίζονται εδώ." />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {reqs.slice(0, 8).map(r => {
                    const st = STATUS_META[r.status] || STATUS_META.new;
                    const done = r.status === 'done';
                    return (
                      <div key={r.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: '10px 12px' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)', textDecoration: done ? 'line-through' : 'none', opacity: done ? 0.6 : 1 }}>{r.title}</span>
                            <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: `var(--${st.tone})`, background: `var(--${st.tone}-soft)`, border: `1px solid var(--${st.tone}-border)`, borderRadius: T.radius.badge, padding: '3px 9px', fontFamily: T.font.sans }}>{st.label}</span>
                          </div>
                          {r.description && <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 4, lineHeight: 1.5 }}>{r.description}</div>}
                          {(signedPhotos[r.id]?.length ?? 0) > 0 && (
                            <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                              {signedPhotos[r.id].slice(0, 4).map((url, pi) => (
                                <a key={pi} href={url} target="_blank" rel="noopener noreferrer" style={{ display: 'block', width: 44, height: 44, borderRadius: T.radius.xs, overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={url} alt="Φωτογραφία βλάβης" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                                </a>
                              ))}
                            </div>
                          )}
                          {(unsignedPhotos[r.id] ?? 0) > 0 && (
                            <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 6, lineHeight: 1.5 }}>{(revokedPhotos[r.id] ?? 0) > 0 ? PHOTOS_REVOKED_SAY : PHOTOS_MISSING_SAY}</div>
                          )}
                          <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 4 }}>{fd(r.created_at)}{r.contact ? ` · ${r.contact}` : ''}</div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
                          {r.status === 'new' && <Btn variant="secondary" onClick={() => setStatus(r.id, 'in_progress')}>Έναρξη</Btn>}
                          {r.status === 'in_progress' && <Btn variant="secondary" onClick={() => setStatus(r.id, 'done')}>Ολοκλήρωση</Btn>}
                          {!done && <Btn variant="secondary" onClick={() => toCalendar(r)} disabled={synced.has(r.id)}>{synced.has(r.id) ? 'Στο Ημερολόγιο' : 'Ημερολόγιο'}</Btn>}
                          {done && costFor !== r.id && <Btn variant="secondary" onClick={() => { setCostFor(r.id); setCost(''); }}>Ως δαπάνη</Btn>}
                          {done && costFor === r.id && (
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                              <input aria-label="Ποσό δαπάνης σε ευρώ" autoFocus value={cost} onChange={e => setCost(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') toExpense(r); if (e.key === 'Escape') setCostFor(null); }} placeholder="€" inputMode="decimal" style={{ width: 56, height: T.h.sm, background: 'var(--bg-base)', border: '1px solid var(--border-default)', borderRadius: T.radius.xs, padding: '0 8px', fontSize: 'var(--fs-xs)', color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', outline: 'none', textAlign: 'right' }} />
                              <Btn variant="primary" onClick={() => toExpense(r)}>Καταχώρηση</Btn>
                            </div>
                          )}
                          {done && <Btn variant="secondary" onClick={() => setStatus(r.id, 'new')}>Επαναφορά</Btn>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
