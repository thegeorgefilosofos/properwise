'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΥΝΟΜΙΛΙΑ ΜΕ ΤΗ ΝΟΑ: ΦΩΝΗ, ΕΡΩΤΗΣΗ, ΦΩΤΟΓΡΑΦΙΑ
// ─────────────────────────────────────────────────────────────────────────
// Υπαγόρευση και ανάγνωση φωναχτά, το όριο ερωτήσεων, η ερώτηση προς το
// μοντέλο και η ανάγνωση εικόνας. Παίρνουν την κατάσταση και τις ενέργειες
// από τα προηγούμενα hooks.
// ═══════════════════════════════════════════════════════════════════════════
import type { AssistantCore } from './useAssistant'
import type { AssistantActions } from './useAssistantActions'
import { SAY } from '@/lib/core/dbError'
import { useState, useRef, useEffect, useContext } from 'react'
import { LocaleOverrideContext } from '@/lib/i18n/useLocale'
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events'
import { useDictation } from '@/components/dictation/useDictation'
import { pickGreekVoice } from '@/lib/core/speak'
import { fe } from '@/components/Theme'
import { NAV_MAP, buildPersonalPrompt, parseAction, cleanForSpeech, addMemory } from '../assistantPersona'
import { assistantLockedMessage } from '@/lib/billing/aiLimits'
import { classifyChatError } from '@/lib/assistant/chatError'
import { modelFor } from '@/lib/assistant/model'
import { numberMatchLine } from '@/lib/assistant/roster'
import { scanFile, scanContentPart, MAX_SCAN_MB } from '../scanDoc'
import { DOC_TYPE_LABELS } from '@/lib/billing/documents'
import { parseAmount } from '@/lib/core/greek'
import { athensToday, athensNowLabel } from '@/lib/core/time'
import { type Props, type PendingConfirm, eur, navLabel, runsWithoutTap } from './model'
import { confirmOnScreen } from '@/lib/assistant/identity'
import { readReply, attachExtras, withProposalState } from './noaReply'
import { CONFIRM_WORDS } from '@/lib/assistant/confirmWords'
import { noaLines } from '@/lib/assistant/noaAddress'

export function useAssistantChat({
  listeningRef, setInput, setOpen, setQuota, busy, setErr, setErrDetail, setLimitMsg,
  assistantLocked, setMsgs, msgs, setBusy, supabase, prefs, ctxStr, allPropsContext, insightsStr,
  marketStr, clientsStr, techStr, clientsLite, contactsLite, pricingStr, memories, planBrief,
  canNavigate, setMemories, userId, runAction, answeredRef, nudgedRef, setPendingDoc, askRef,
  propertyId, setConsumedActions, setCtxStr, loadContext,
}: Pick<Props & AssistantCore & AssistantActions,
  'listeningRef' | 'setInput' | 'setOpen' | 'setQuota' | 'busy' | 'setErr' | 'setErrDetail' |
  'setLimitMsg' | 'assistantLocked' | 'setMsgs' | 'msgs' | 'setBusy' | 'supabase' | 'prefs' |
  'ctxStr' | 'allPropsContext' | 'insightsStr' | 'marketStr' | 'clientsStr' | 'techStr' |
  'clientsLite' | 'contactsLite' | 'pricingStr' | 'memories' | 'planBrief' | 'canNavigate' |
  'setMemories' | 'userId' | 'runAction' | 'answeredRef' | 'nudgedRef' | 'setPendingDoc' |
  'askRef' | 'propertyId' | 'setConsumedActions' | 'setCtxStr' | 'loadContext'
>) {
  // Η εφαρμογή στα αγγλικά: η Νόα απαντά στα αγγλικά (lib/assistant/noaLanguage.ts). Στα ελληνικά το σώμα μένει ίδιο.
  const appEn = useContext(LocaleOverrideContext) === 'en'

  // ── Φωνή: ομιλία στα ελληνικά (hands-free) ─────────────────────────────────
  // Η ΥΠΑΓΟΡΕΥΣΗ ΕΙΝΑΙ Η ΙΔΙΑ ΜΕ ΤΩΝ ΠΕΔΙΩΝ (components/dictation/useDictation).
  // Η Νόα ζητά μόνο να σταματά στην πρώτη παύση (`continuous: false`), γιατί
  // εκεί είναι η σειρά της να απαντήσει. Μηνύματα σφάλματος, στίξη με λέξεις
  // και άρνηση μικροφώνου έρχονται από το κοινό hook.
  const [speaking, setSpeaking] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const handsFreeRef = useRef(false);
  const supportsTTS = typeof window !== 'undefined' && 'speechSynthesis' in window;
  useEffect(() => { handsFreeRef.current = handsFree; }, [handsFree]);
  /** Η επόμενη ακρόαση, από τον χειριστή του τέλους (που ορίζεται πριν από αυτήν). */
  const relistenRef = useRef<() => void>(() => {});

  // ── Η ΕΓΓΡΑΦΗ ΠΟΥ ΠΕΡΙΜΕΝΕΙ ΠΑΤΗΜΑ ───────────────────────────────────────
  // Στη φωνή η ενέργεια που γράφει δεν τρέχει μόνη της: περιμένει εδώ ώσπου ο
  // χρήστης να πατήσει «Επιβεβαίωση» ή «Ακύρωση». Η κατάσταση ζωγραφίζει τα
  // κουμπιά· το ref είναι αυτό που διαβάζει ο χειριστής, ώστε ένα πάτημα να
  // μη βλέπει παλιά τιμή.
  const [pendingConfirm, setPendingConfirmState] = useState<PendingConfirm | null>(null);
  const pendingRef = useRef<PendingConfirm | null>(null);
  const setPending = (p: PendingConfirm | null) => { pendingRef.current = p; setPendingConfirmState(p); };

  const dictation = useDictation({
    continuous: false,
    formal: !!prefs.formal,
    onText: text => setInput(text),
    onEnd: (final, error) => {
      if (error === 'denied' || error === 'no-mic' || error === 'unsupported') { setHandsFree(false); handsFreeRef.current = false; }
      const t = final.trim();
      if (t) { setInput(''); ask(t, true); return; }
      // Hands-free: αν δεν πιάστηκε ομιλία (παύση/θόρυβος), ξανάνοιξε το μικρόφωνο
      // ώστε ο κύκλος να μη «σπάει». Δεν ξεκινά όσο εκφωνείται απάντηση ή ήδη ακούει.
      if (handsFreeRef.current && !pendingRef.current && (!error || error === 'no-speech')) setTimeout(() => {
        if (handsFreeRef.current && !pendingRef.current && !listeningRef.current && !(supportsTTS && window.speechSynthesis.speaking)) relistenRef.current();
      }, 500);
    },
  });
  const listening = dictation.listening;
  useEffect(() => { listeningRef.current = listening; }, [listening, listeningRef]);
  const supportsSTT = dictation.supported;
  // Σε hands-free το «δεν άκουσα» δεν είναι σφάλμα: ο κύκλος απλώς ξανανοίγει.
  const micMessage = handsFree && dictation.error === 'no-speech' ? '' : dictation.message;

  useEffect(() => {
    if (!supportsTTS) return;
    const load = () => { voicesRef.current = window.speechSynthesis.getVoices(); };
    load(); window.speechSynthesis.onvoiceschanged = load;
    return () => { try { window.speechSynthesis.onvoiceschanged = null; window.speechSynthesis.cancel(); } catch { /* ignore */ } };
  }, [supportsTTS]);

  const speak = (text: string, after?: () => void) => {
    const spoken = cleanForSpeech(text);
    if (!supportsTTS || !spoken) { after?.(); return; }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(spoken);
      // Στα αγγλικά η απάντηση είναι αγγλική: τη διαβάζει η αγγλική φωνή της συσκευής.
      if (appEn) u.lang = 'en-GB';
      else { const v = pickGreekVoice(voicesRef.current); if (v) u.voice = v; u.lang = 'el-GR'; }
      u.rate = 1.0; u.pitch = 1.0;
      u.onstart = () => setSpeaking(true);
      u.onend = () => { setSpeaking(false); after?.(); };
      u.onerror = () => { setSpeaking(false); after?.(); };
      window.speechSynthesis.speak(u);
    } catch { after?.(); }
  };
  const stopSpeaking = () => { try { window.speechSynthesis?.cancel(); } catch { /* ignore */ } setSpeaking(false); };

  const stopListening = () => { dictation.stop(); };
  const startListening = () => {
    if (!supportsSTT) return;
    stopSpeaking();
    setInput('');
    void dictation.start();
  };
  useEffect(() => { relistenRef.current = startListening; });
  const toggleMic = () => { if (listening) stopListening(); else { setOpen(true); startListening(); } };

  /**
   * Διαβάζει το υπόλοιπο από τις κεφαλίδες της απάντησης.
   *
   * Καλείται και στις ΔΥΟ διαδρομές που ξοδεύουν ερώτηση, τη συνομιλία και τη
   * σάρωση φωτογραφίας: αλλιώς ο μετρητής θα έδειχνε λιγότερα από όσα όντως
   * ξόδεψε ο χρήστης, που είναι χειρότερο από το να μην υπάρχει.
   *
   * Αν οι κεφαλίδες λείπουν —παλιά έκδοση της βάσης— δεν αγγίζει τίποτα: η
   * γραμμή απλώς δεν εμφανίζεται.
   */
  const readQuota = (res: Response) => {
    // ΚΑΙ ΤΑ ΔΥΟ ΟΡΙΑ, ΟΧΙ ΜΟΝΟ ΤΟΥ ΜΗΝΑ. Μέσα σε ένα απόγευμα δεσμεύει σχεδόν
    // πάντα το ημερήσιο: ο συνδρομητής «Ιδιοκτήτης» σταματούσε στην 8η ερώτηση
    // ενώ η γραμμή μπροστά του έγραφε ότι του απομένουν 15 του μήνα.
    const n = (h: string) => Number(res.headers.get(h));
    const q = { month: n('x-ai-month'), monthLimit: n('x-ai-month-limit'), day: n('x-ai-day'), dayLimit: n('x-ai-day-limit') };
    if (Object.values(q).every(Number.isFinite) && q.monthLimit > 0) setQuota(q);
  };

  const ask = async (question: string, viaVoice = false) => {
    const q = question.trim();
    if (!q || busy) return;
    setErr(''); setErrDetail(''); setLimitMsg(''); setInput('');
    // Νέα ερώτηση: η επιβεβαίωση που περίμενε δεν ισχύει πια στη φωνητική
    // οθόνη. Το κουμπί της μένει στο μήνυμά της, για όποιον θέλει να το πατήσει.
    setPending(null);
    if (assistantLocked) {
      // Η ΟΥΔΕΤΕΡΗ ΔΙΑΤΥΠΩΣΗ, ΟΧΙ ΤΗΣ ΑΓΟΡΑΣ. Το `billingWords` τραβά μαζί του
      // τον έμπορο (node:crypto) και δεν ανήκει σε bundle του περιηγητή· το
      // «υπάρχει στο πακέτο…» ισχύει είτε η χρέωση είναι ανοιχτή είτε όχι.
      setMsgs([...msgs, { role: 'user', text: q },
        { role: 'assistant', text: assistantLockedMessage(false), action: { type: 'go', tab: 'settings' } }]);
      return;
    }
    const history = [...msgs, { role: 'user' as const, text: q }];
    setMsgs(history); setBusy(true);
    // Το σκαλί της εμπιστοσύνης: ο χρήστης έδωσε ερώτηση στο προϊόν. Μετριέται
    // ο ΤΡΟΠΟΣ, όχι η ερώτηση: το κείμενο δεν φεύγει ποτέ από εδώ.
    void track(supabase, PRODUCT_EVENTS.assistant_asked, { source: viaVoice ? 'voice' : 'typed' });
    try {
      const { data: { session } } = await supabase.auth.getSession();
      // ΜΟΝΟ ΤΟ ΠΡΟΣΩΠΙΚΟ ΚΕΙΜΕΝΟ ΦΕΥΓΕΙ ΑΠΟ ΕΔΩ. Τη γνώση (το πρώτο, κοινό μπλοκ)
      // τη φτιάχνει ο διακομιστής από τα ίδια μηνύματα (`noaSystemBlocks`), οπότε
      // δεν ταξιδεύουν πια ~145 KB από το κινητό σε κάθε ερώτηση.
      const personal = buildPersonalPrompt(prefs, ctxStr || 'Τα δεδομένα φορτώνονται.', allPropsContext, {
        insights: insightsStr || undefined,
        market: marketStr || undefined,
        clients: clientsStr || undefined,
        contactsPro: techStr || undefined,
        // Ο αριθμός της ερώτησης λύνεται εδώ: φεύγει μόνο το όνομα που ταιριάζει.
        numberMatch: numberMatchLine(q, clientsLite, contactsLite) || undefined,
        pricing: pricingStr || undefined,
        memories: prefs.memory ? memories.map(m => m.text) : undefined,
        // ΤΟ ΠΑΚΕΤΟ ΜΑΖΙ ΜΕ ΤΑ ΟΡΙΑ ΤΟΥ. Σκέτο το όνομα δεν έφτανε: στη δοκιμή
        // το όνομα είναι «Ιδιοκτήτης+» και η Νόα έλεγε τις ερωτήσεις ΕΚΕΙΝΟΥ
        // του πακέτου ενώ ο μετρητής έδινε το δοκιμαστικό. Το `planBrief`
        // φτιάχνεται από το `planBriefing`, που ξέρει και τα δύο.
        plan: planBrief,
        // ΤΙ ΔΕΝ ΒΛΕΠΕΙ, ΑΠΟ ΤΗΝ ΙΔΙΑ ΠΗΓΗ ΠΟΥ ΤΟ ΑΠΟΦΑΣΙΖΕΙ Η ΜΠΑΡΑ. Το κουμπί
        // της ενέργειας κρύβεται ήδη αν η καρτέλα είναι κλειστή, αλλά αυτό είναι
        // φράχτης στο τέλος: η γραμμή ΠΡΙΝ έχει ήδη γραφτεί στη βάση και ο
        // χρήστης έχει ήδη διαβάσει «τον καταχώρησα». Ο βοηθός πρέπει να μην το
        // προτείνει καθόλου και το ξέρει μόνο αν του το πούμε.
        lockedTabs: canNavigate
          ? NAV_MAP.filter(n => !canNavigate(n.id)).map(n => `«${navLabel(n.id)}»`).join(', ') || undefined
          : undefined,
        // ΩΡΑ ΕΛΛΑΔΑΣ, ΟΧΙ ΤΗΣ ΣΥΣΚΕΥΗΣ. Το toLocaleDateString χωρίς timeZone
        // ακολουθεί το ρολόι του browser: ο ιδιοκτήτης που ταξιδεύει θα έπαιρνε
        // λάθος μέρα και μαζί λάθος απάντηση σε κάθε «προλαβαίνω;».
        //
        // Δίνουμε ΚΑΙ την ώρα: χωρίς αυτήν ο βοηθός δεν μπορεί να ξεχωρίσει το
        // «σήμερα το πρωί» από το «απόψε», ούτε να πει αν προλαβαίνεις να
        // πληρώσεις κάτι που λήγει σήμερα. Και το ISO δίπλα, ώστε να μη χρειάζεται
        // να μεταφράσει ελληνικό μήνα σε αριθμό όταν υπολογίζει προθεσμίες.
        today: `${athensNowLabel()} (ISO: ${athensToday()}, ώρα Ελλάδας)`,
      });
      const res = await fetch('/api/anthropic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        // ΗΤΑΝ 900, ΜΕ ΤΟ ΤΑΒΑΝΙ ΤΟΥ ΔΙΑΚΟΜΙΣΤΗ ΣΤΑ 2000. Μια ανάλυση δανείου ή ένας
        // πίνακας τιμών ανά μήνα κοβόταν στη μέση και ο χρήστης διάβαζε μισό
        // συλλογισμό χωρίς να ξέρει ότι λείπει κάτι.
        // ΤΟ ΜΟΝΤΕΛΟ ΔΙΑΛΕΓΕΤΑΙ ΑΠΟ ΤΗΝ ΕΡΩΤΗΣΗ, ΟΧΙ ΑΠΟ ΣΥΝΗΘΕΙΑ. Κάθε ερώτηση
        // πήγαινε στο ακριβό μοντέλο, από το «καλημέρα» ως τον υπολογισμό ΣΕΠΠΕ,
        // και επειδή το πακέτο ερωτήσεων κάθε συνδρομής βγαίνει από διαίρεση,
        // αυτό σήμαινε λιγότερες ερωτήσεις για τον συνδρομητή (βλ. lib/assistant/model.ts).
        // ΤΟ ΑΚΙΝΗΤΟ ΤΗΣ ΟΘΟΝΗΣ ΓΙΑ ΤΑ ΕΡΓΑΛΕΙΑ ΤΗΣ ΝΟΑΣ: ο διακομιστής το δέχεται μόνο αν είναι του χρήστη.
        body: JSON.stringify({ purpose: 'noa', personal, model: modelFor(q), max_tokens: 1800, messages: history.map(m => ({ role: m.role, content: m.text })), ...(appEn ? { lang: 'en' } : {}), ...(propertyId ? { propertyId } : {}) }),
      });
      readQuota(res);
      const data = await res.json();
      if (!res.ok) {
        // Η ΕΠΙΛΟΓΗ ΖΕΙ ΣΤΟ lib/assistant/chatError.ts. Το 403 του πακέτου
        // («η Νόα δεν περιλαμβάνεται») έπεφτε εδώ στη «βλάβη» και ο χρήστης
        // διάβαζε «δοκίμασε ξανά σε λίγο» για κάτι που δεν αλλάζει με αναμονή.
        const e = classifyChatError(res.status, data);
        if (e.kind === 'limit' || e.kind === 'plan') setLimitMsg(e.message);
        else setErrDetail(e.message);
        setErr(e.kind);
        // Η ΕΡΩΤΗΣΗ ΓΥΡΝΑ ΣΤΟ ΠΕΔΙΟ. Το συννεφάκι φεύγει, οι λέξεις του χρήστη όχι.
        setMsgs(m => m.slice(0, -1)); setInput(q);
        return;
      }
      const raw: string = data?.content?.find((c: { type: string }) => c.type === 'text')?.text || 'Δεν έχω απάντηση αυτή τη στιγμή.';
      // Χωρίς ακίνητο το parseAction δεν βγάζει ενέργεια που γράφει.
      const { clean, action, remember } = parseAction(raw, propertyId);
      // Μόνιμη μνήμη: κράτησε το γεγονός που ζητήθηκε (μόνο αν το επιτρέπει η ρύθμιση).
      if (remember && prefs.memory) setMemories(addMemory(userId, remember));
      // Η «επικοινωνία με επαφή» δεν εμφανίζεται ως κουμπί στο πρώτο μήνυμα· την
      // «εκτελούμε» αμέσως (ανάλυση επαφής) ώστε να προκύψει είτε κουμπί-σύνδεσμος
      // που ανοίγει το μέσο με ένα άγγιγμα, είτε ερώτηση/εναλλακτική αν λείπει κάτι.
      const isReach = action?.type === 'reach';
      const voice = viaVoice || handsFreeRef.current;
      // ΚΑΜΙΑ ΕΓΓΡΑΦΗ ΧΩΡΙΣ ΠΑΤΗΜΑ, ΣΕ ΚΑΜΙΑ ΛΕΙΤΟΥΡΓΙΑ. Στη φωνή η ενέργεια
      // εκτελούνταν μόλις τελείωνε η εκφώνηση και το κουμπί της κρυβόταν: μια
      // λάθος ακουσμένη φράση έγραφε δαπάνη ή σήμαινε ενοίκιο πληρωμένο χωρίς
      // κανείς να το πατήσει (έλεγχος 10/12/2026). Αυτόματα τρέχουν μόνο όσα
      // δεν γράφουν (`runsWithoutTap`: go, scan, reach)· όλα τα άλλα κρατούν το
      // κουμπί τους και, στη φωνή, περιμένουν «Επιβεβαίωση» στην οθόνη.
      const needsTap = !!action && !runsWithoutTap(action);
      // Η πλοήγηση στη φωνή τρέχει μόνη της: χωρίς κουμπί, για να μη γίνει δύο φορές.
      const hideButton = isReach || (voice && !needsTap);
      const index = history.length;
      setMsgs(m => [...m, { role: 'assistant', text: clean, action: hideButton ? undefined : action }]);
      // ΠΗΓΕΣ, ΥΠΟΛΟΓΙΣΜΟΣ ΚΑΙ ΚΑΡΤΑ ΕΠΙΒΕΒΑΙΩΣΗΣ από τα εργαλεία (noaReply.ts).
      // Η κάρτα δεν εκτελείται ποτέ αυτόματα, ούτε στη φωνή: θέλει πάτημα.
      const extras = readReply(data);
      if (extras) setMsgs(m => attachExtras(m, extras));
      if (isReach && runsWithoutTap(action)) runAction(action, true);
      if (voice && needsTap && action) setPending({ action, index });
      // Μετά τις ~12 πρώτες απαντήσεις, πρότεινε (μία φορά) αξιολόγηση του PROPERWISE.
      answeredRef.current += 1;
      if (answeredRef.current >= 12 && !nudgedRef.current && !action) {
        nudgedRef.current = true;
        setMsgs(m => [...m, {
          role: 'assistant',
          text: prefs.formal
            ? 'Θέλετε να μου πείτε τι σας άρεσε και τι σας δυσκόλεψε; Κάθε σχόλιο το διαβάζει άνθρωπος.'
            : 'Θέλεις να μου πεις τι σου άρεσε και τι σε δυσκόλεψε; Κάθε σχόλιο το διαβάζει άνθρωπος.',
          action: { type: 'feedback' },
        }]);
      }
      // Φωνητική απάντηση + εκτέλεση ενέργειας / συνέχιση συνομιλίας.
      if (voice) {
        // Η ΜΙΑ ΓΡΑΜΜΗ ΚΑΙ ΜΕΤΑ ΣΙΩΠΗ. Η απάντηση και, αν η ενέργεια γράφει,
        // «Χρειάζεται επιβεβαίωση στην οθόνη.». Το μικρόφωνο δεν ξανανοίγει ώσπου
        // να πατηθεί «Επιβεβαίωση» ή «Ακύρωση» (settlePending).
        const line = confirmOnScreen(appEn);
        speak(needsTap ? `${clean}\n${line}` : clean, () => {
          if (!isReach && runsWithoutTap(action)) runAction(action, true);
          if (needsTap) return;
          // Ο ΕΛΕΓΧΟΣ ΓΙΝΕΤΑΙ ΟΤΑΝ ΧΤΥΠΑ Ο ΧΡΟΝΟΜΕΤΡΗΤΗΣ, ΟΧΙ ΟΤΑΝ ΟΠΛΙΖΕΤΑΙ. Η
          // «σίγαση» της φωνητικής οθόνης μέσα σε αυτά τα 350 ms ξανάνοιγε το
          // μικρόφωνο (μετρημένο στον πάγκο, 10/12/2026).
          if (handsFreeRef.current) setTimeout(() => { if (handsFreeRef.current) startListening(); }, 350);
        });
      }
    } catch { setErrDetail(''); setErr('service'); setMsgs(m => m.slice(0, -1)); setInput(q); }
    finally { setBusy(false); }
  };

  // ── ΤΟ ΠΑΡΑΣΤΑΤΙΚΟ ΠΕΡΝΑΕΙ ΑΠΟ ΤΗ ΜΙΑ ΜΗΧΑΝΗ, ΟΧΙ ΑΠΟ ΔΕΥΤΕΡΗ ──────────────
  //
  // ΤΙ ΓΙΝΟΤΑΝ. Ο βοηθός είχε δικό του διάβασμα απόδειξης: ένα ελαφρύ prompt που
  // έβγαζε περιγραφή, ποσό και ημερομηνία και μετά έγραφε ΜΙΑ γραμμή στις
  // δαπάνες. Η εφαρμογή όμως έχει ήδη ολόκληρη μηχανή γι' αυτό (scanDoc) και
  // κάνει τρία πράγματα που ο βοηθός δεν έκανε κανένα:
  //   · ΣΥΜΦΩΝΙΑ: αν η απόδειξη εξοφλεί εκκρεμή λογαριασμό, τον σημαίνει
  //     πληρωμένο αντί να φτιάξει δεύτερη εγγραφή για το ίδιο ευρώ.
  //   · ΔΙΠΛΟΕΓΓΡΑΦΗ: αν η ίδια δαπάνη υπάρχει ήδη, δεν την ξαναγράφει.
  //   · ΑΡΧΕΙΟ: ανεβάζει το πρωτότυπο, ώστε το χαρτί να υπάρχει στον έλεγχο.
  // Ο ιδιοκτήτης που φωτογράφιζε τον λογαριασμό ΔΕΗ αφού τον είχε ήδη
  // καταχωρήσει, τον μετρούσε δύο φορές — και το διπλό ποσό ταξίδευε στη
  // Λογιστική και στην πρόβλεψη φόρου.
  //
  // Η ΦΩΤΟΓΡΑΦΙΑ ΑΝΤΙΚΕΙΜΕΝΟΥ ΜΕΝΕΙ ΕΔΩ. Το scanFile κρίνει ντετερμινιστικά: αν
  // δεν βρει ΚΑΝΕΝΑ στοιχείο παραστατικού, δεν είναι χαρτί. Τότε — και μόνο
  // τότε — τρέχει η αναγνώριση συσκευής, που η μηχανή του Αρχείου δεν κάνει.
  const askImage = async (file: File) => {
    // Χωρίς ακίνητο η φωτογραφία δεν έχει πού να καταχωρηθεί, ούτε αξίζει να
    // ξοδέψει σάρωση: το κουμπί ανοίγει την προσθήκη ακινήτου (PropertyAssistant).
    if (!propertyId || !file.type.startsWith('image/') || busy) return;
    // Το όριο της σάρωσης, όχι ένα δεύτερο γραμμένο με το χέρι (ήταν 10 MB, η σάρωση κόβει στο MAX_SCAN_MB).
    if (file.size > MAX_SCAN_MB * 1024 * 1024) { setMsgs(m => [...m, { role: 'assistant', text: `Η φωτογραφία είναι πάνω από ${MAX_SCAN_MB} MB. Δοκίμασε μικρότερη.` }]); return; }
    setErr('');
    setMsgs(m => [...m, { role: 'user', text: 'Φωτογραφία για ανάγνωση' }]);
    setBusy(true);

    // ── 1) Είναι παραστατικό; Το απαντά η ίδια σάρωση με το Αρχείο ──────────
    try {
      const scan = await scanFile(file);
      if (scan.kind === 'document' && scan.doc) {
        setPendingDoc({ doc: scan.doc, file });
        const d = scan.doc;
        const bits = [d.provider, d.amount != null ? eur(d.amount) : null, d.period || d.issue_date].filter(Boolean).join(' · ');
        setMsgs(m => [...m, { role: 'assistant',
          text: `Διάβασα ${DOC_TYPE_LABELS[d.doc_type] || 'παραστατικό'}${bits ? `: ${bits}` : ''}. Να το καταχωρήσω; Θα ελέγξω πρώτα αν εξοφλεί κάτι που ήδη περιμένει και θα κρατήσω το πρωτότυπο στο Αρχείο.`,
          action: { type: 'commit-doc', label: d.title || d.provider || 'παραστατικό' } }]);
        setBusy(false); return;
      }
      // Το όριο των σαρώσεων δεν λύνεται με δεύτερη κλήση: λέγεται και σταματά εδώ.
      if (scan.error === 'quota') {
        setMsgs(m => [...m, { role: 'assistant', text: scan.errorText || SAY.scanQuotaSpent }]);
        setBusy(false); return;
      }
      // Ούτε η αναγνώριση αντικειμένου διαβάζει HEIC: λέγεται τι να γίνει, χωρίς δεύτερη κλήση.
      if (scan.error === 'format') {
        setMsgs(m => [...m, { role: 'assistant', text: scan.errorText || 'Αυτός ο τύπος αρχείου δεν διαβάζεται.' }]);
        setBusy(false); return;
      }
    } catch { /* πέφτουμε στην αναγνώριση αντικειμένου παρακάτω */ }

    // ── 2) Δεν είναι χαρτί: τι αντικείμενο δείχνει; ────────────────────────
    try {
      const part = await scanContentPart(file);
      if (!part) { setBusy(false); return; }
      const { data: { session } } = await supabase.auth.getSession();
      const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 30000);
      const res = await fetch('/api/anthropic', {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        // ΣΑΡΩΣΗ, ΟΧΙ ΕΡΩΤΗΣΗ: η ίδια φωτογραφία με το βήμα 1, άρα ο διακομιστής
        // τη μετρά μία φορά (route.tsx, scanKey) και δεν τρώει ερώτηση της Νόας.
        body: JSON.stringify({ purpose: 'assistant_item', model: 'claude-sonnet-5', max_tokens: 500,
          messages: [{ role: 'user', content: [part, { type: 'text', text: 'Διάβασε το αντικείμενο/συσκευή από τη φωτογραφία.' }] }] }),
      });
      clearTimeout(timer);
      readQuota(res);
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.error) { setMsgs(m => [...m, { role: 'assistant', text: res.status === 429 && typeof data?.error === 'string' ? data.error : noaLines(prefs.formal).photoUnreadable }]); setBusy(false); return; }
      const txt: string = data?.content?.find((c: { type: string }) => c.type === 'text')?.text || '{}';
      let d: Record<string, string> = {};
      try { d = JSON.parse(txt.replace(/```json?|```/g, '').trim()); } catch { /* ignore */ }

      const CATS = ['Έπιπλα', 'Ηλεκτρικές Συσκευές', 'Ηλεκτρονικά', 'Υδραυλικά', 'Θέρμανση & Ψύξη', 'Φωτιστικά', 'Διακόσμηση', 'Λοιπά'];
      const name = (d.name || [d.brand, d.model].filter(Boolean).join(' ') || '').slice(0, 120);
      if (!name) { setMsgs(m => [...m, { role: 'assistant', text: noaLines(prefs.formal).photoUnclear }]); setBusy(false); return; }
      // ΕΝΑΣ ΑΝΑΛΥΤΗΣ ΠΟΣΩΝ. Το μοντέλο γράφει συχνά «449,99» ή «1.299,00» παρά την
      // οδηγία· το παλιό replace(/[^\d.]/) τα έκανε 44.999€ και 1€ στην απογραφή.
      const val = Math.round(parseAmount(String(d.price ?? '')) ?? 0);
      const category = d.category && CATS.includes(d.category) ? d.category : undefined;
      // Τα κλειδιά μένουν όπως στη βάση· στον χρήστη δείχνουμε πεζά (sentence case).
      const categoryLabel = category && ({ 'Ηλεκτρικές Συσκευές': 'Ηλεκτρικές συσκευές', 'Θέρμανση & Ψύξη': 'Θέρμανση και ψύξη' } as Record<string, string>)[category] || category;
      const action = { type: 'inventory' as const, name, category, value: val > 0 ? val : undefined, brand: d.brand || undefined, model: d.model || undefined };
      const bits = [d.brand, d.model && `μοντέλο ${d.model}`, val > 0 && `~${fe(val)}`, categoryLabel].filter(Boolean).join(' · ');
      setMsgs(m => [...m, { role: 'assistant', text: `Διάβασα: ${name}${bits ? ` (${bits})` : ''}. Να το καταγράψω στα «${navLabel('inventory')}»;`, action }]);
    } catch { setMsgs(m => [...m, { role: 'assistant', text: 'Δεν μπόρεσα να διαβάσω τη φωτογραφία τώρα. Δοκίμασε ξανά.' }]); }
    finally { setBusy(false); }
  };

  /**
   * Η απάντηση στην επιβεβαίωση της φωνής. Καλείται ΜΟΝΟ από πάτημα: τα
   * κουμπιά «Επιβεβαίωση» και «Ακύρωση» της φωνητικής οθόνης (NoaVoice) και
   * το κουμπί της ενέργειας στο μήνυμα (PropertyAssistant). Η «Ακύρωση» δεν
   * γράφει τίποτα. Μετά, στα ελεύθερα χέρια, το μικρόφωνο ξανανοίγει.
   */
  const settlePending = (confirmed: boolean) => {
    const p = pendingRef.current;
    if (!p) return;
    setPending(null);
    if (confirmed) {
      setConsumedActions(s => new Set(s).add(p.index));
      // ΠΑΤΗΜΑ: «Επιβεβαίωση» στη φωνητική οθόνη ή το κουμπί του μηνύματος.
      runAction(p.action, true);
    }
    if (handsFreeRef.current) setTimeout(() => { if (handsFreeRef.current && !pendingRef.current) startListening(); }, 350);
  };

  // ── Η ΚΑΡΤΑ ΕΠΙΒΕΒΑΙΩΣΗΣ ─────────────────────────────────────────────────
  // «Επιβεβαίωση» στέλνει την υπογεγραμμένη πρόταση στο /api/noa/confirm, που
  // την ξαναελέγχει και την εκτελεί. «Ακύρωση» δεν στέλνει τίποτα. Η απάντηση
  // φέρνει την αναίρεση, που μένει ως κουμπί κάτω από το μήνυμα.
  const postConfirm = async (payload: { token: string } | { undo: string }) => {
    const res = await fetch('/api/noa/confirm', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null) as { ok?: boolean; message?: string; error?: string; undo?: string | null; draft?: string | null } | null;
    return { ok: res.ok && !!data?.ok, data, status: res.status };
  };
  const confirmProposal = async (i: number) => {
    const p = msgs[i]?.proposal;
    if (!p || p.state !== 'open') return;
    setMsgs(m => withProposalState(m, i, 'busy'));
    // Η ΚΑΡΤΑ ΔΕΝ ΞΑΝΑΝΟΙΓΕΙ ΠΟΤΕ. Μετά από σφάλμα δικτύου δεν ξέρουμε αν η
    // εγγραφή έγινε· ένα δεύτερο πάτημα θα την έγραφε δεύτερη φορά. Η επιβεβαίωση
    // είναι πλέον ίδια όσες φορές κι αν σταλεί (ίδιο id, ίδια κατάσταση), οπότε
    // η ΙΔΙΑ υπογεγραμμένη πρόταση ξαναστέλνεται μία φορά για να μάθουμε τι έγινε.
    let res: Awaited<ReturnType<typeof postConfirm>> | null = null;
    for (let attempt = 0; attempt < 2 && !res; attempt++) {
      try { res = await postConfirm({ token: p.token }); } catch { /* ξανά, με την ίδια πρόταση */ }
    }
    // Κανένα σώμα, ή 504 της πλατφόρμας (η συνάρτηση μπορεί να έγραψε πριν κοπεί):
    // δεν ξέρουμε αν έγινε. «unknown», όχι «failed».
    if (!res || res.status === 504 || res.data == null) {
      setMsgs(m => [...withProposalState(m, i, 'unknown'), { role: 'assistant', text: CONFIRM_WORDS.unknown }]);
      return;
    }
    const { ok, data, status } = res;
    // 410 = έληξε, 409 = η εγγραφή άλλαξε: στη μορφή της προσφώνησης του χρήστη.
    const addressed = ok ? null : status === 410 ? noaLines(prefs.formal).expired : status === 409 ? noaLines(prefs.formal).changed : null;
    setMsgs(m => [...withProposalState(m, i, ok ? 'done' : 'failed'), {
      role: 'assistant', text: addressed || (ok ? data?.message : data?.error) || CONFIRM_WORDS.failed,
      ...(ok && data?.undo ? { undo: data.undo } : {}), ...(ok && data?.draft ? { draft: data.draft } : {}),
    }]);
    if (ok) { setCtxStr(''); void loadContext(); }
  };
  const cancelProposal = (i: number) => {
    setMsgs(m => [...withProposalState(m, i, 'cancelled'), { role: 'assistant', text: CONFIRM_WORDS.cancelled }]);
  };
  const undoAt = async (i: number) => {
    const token = msgs[i]?.undo;
    if (!token) return;
    setMsgs(m => m.map((x, j) => (j === i ? { ...x, undo: undefined } : x)));
    try {
      const { ok, data, status } = await postConfirm({ undo: token });
      // 409 = η εγγραφή άλλαξε: στη μορφή της προσφώνησης, όπως στην επιβεβαίωση.
      const addressed = !ok && status === 409 ? noaLines(prefs.formal).changed : null;
      setMsgs(m => [...m, { role: 'assistant', text: addressed || (ok ? data?.message : data?.error) || CONFIRM_WORDS.failed }]);
      if (ok) { setCtxStr(''); void loadContext(); }
    } catch {
      setMsgs(m => [...m, { role: 'assistant', text: CONFIRM_WORDS.failed }]);
    }
  };

  // Η τρέχουσα εκδοχή του `ask` για τον ακροατή του `pos:ask`.
  useEffect(() => { askRef.current = ask; });

  return {
    listening, speaking, handsFree, setHandsFree, supportsSTT, supportsTTS, stopSpeaking, micMessage, preloadMic: dictation.preload,
    stopListening, startListening, toggleMic, ask, askImage, pendingConfirm, settlePending, confirmProposal, cancelProposal, undoAt,
  }
}

export type AssistantChat = ReturnType<typeof useAssistantChat>
