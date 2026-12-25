'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Νόα — ορατή ΠΑΝΤΟΥ στην εφαρμογή.
// ─────────────────────────────────────────────────────────────────────────
// Πλωτό κουμπί σε κάθε καρτέλα → πάνελ συνομιλίας. Απαντά σε ΟΤΙΔΗΠΟΤΕ (χαλαρά
// ή σύνθετα ακινήτων), δίνει γνώμη, παραπέμπει στον σωστό επαγγελματία και
// καθοδηγεί μέσα στην εφαρμογή, πάντα με τα δεδομένα του χρήστη μπροστά της.
//
// ΤΟ ΟΝΟΜΑ ΔΕΝ ΕΙΝΑΙ ΡΥΘΜΙΣΗ. Μέχρι σήμερα ο χρήστης διάλεγε όνομα και φύλο:
// το αποτέλεσμα ήταν ότι το προϊόν δεν είχε πρόσωπο και κάθε οθόνη το έλεγε
// αλλιώς. Τώρα υπάρχει μία ταυτότητα, από το lib/assistant/identity.ts και οι
// ρυθμίσεις αφορούν μόνο ΣΥΜΠΕΡΙΦΟΡΑ (προσφώνηση, μνήμη, σύγκριση).
//
// ΤΟ ΥΦΟΣ: ήρεμη ιεραρχία, καθαρή τυπογραφία, βάθος από φωτεινότητα και όχι
// από χρώμα ή βαριές σκιές. Καμία διακόσμηση που δεν κουβαλάει πληροφορία.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useRef, useEffect, useCallback, useLayoutEffect, useSyncExternalStore } from 'react';
import { useOverlayShell, CloseButton } from '@/components/ThemeCore';
import { usePhoneNav } from '@/components/usePhoneNav';
import { NoaVoice } from './assistant/NoaVoice';
import { cssRect, cssViewW, cssViewH, toCssPx } from '@/lib/core/cssZoom';
import { NoaOrb, NoaStateLabel } from './NoaOrb';
import { NoaAnswerText } from './assistant/NoaAnswer';
import { plainAnswer } from './assistant/noaMarkdown';
import { recordGuide } from '@/lib/assistant/citations';
import { NoaSourceChips, NoaCalcTable, NoaSourceSheet, type NoaSource } from './assistant/NoaSources';
import { NoaProposalCard } from './assistant/NoaProposal';
import { CONFIRM_WORDS } from '@/lib/assistant/confirmWords';
import { T, TT, Modal, Btn, IconBtn, fe, fd, ABOVE_ASSISTANT_Z } from '@/components/Theme';
import Feedback from './Feedback';
import {
  savePrefs,
  loadHistory, clearHistory,
  removeMemory, clearMemories, actionReachable, actionAllowed, historyId,
} from './assistantPersona';
import {
  ASSISTANT_NAME, ASSISTANT_ACC, tagline, askCta, askPlaceholder, openAria, aiDisclosureLines, openersLabel,
  settingsTitle, noKeyNotice, voiceText, orbStateLabel, orbStateAnnouncement, sourceSheetSubtitle,
} from '@/lib/assistant/identity';
import { aiLimitsFor } from '@/lib/billing/aiLimits';
import { PLANS } from '@/lib/billing/plans';

import { suggestedOpeners, greeting as buildGreeting } from '@/lib/assistant/openers';
import { NoaSnow, NOA_SNOW_CSS } from './assistant/NoaSnow';
import { hy } from '@/components/Hyphen';
import { remainingLine, assistantLockedMessage } from '@/lib/billing/aiLimits';
import {
  type Props, type Action,
  eur, navLabel, reachLabel, NO_MEMORIES, FAB_H,
  clampToView,
} from './assistant/model'
import { AssistantSettings } from './assistant/AssistantSettings'
import { useAppEn } from '@/lib/i18n/appEn'
import { useAssistant, useNoaOrbState } from './assistant/useAssistant'
import { useAssistantActions } from './assistant/useAssistantActions'
import { useAssistantChat } from './assistant/useAssistantChat'

// Το όριο του φύλλου όλης της οθόνης. Εξωτερική πηγή, άρα `useSyncExternalStore`
// και όχι κατάσταση που διορθώνεται σε effect.
// 768, ΟΣΟ ΚΑΙ ΤΗΣ ΚΑΤΩ ΠΛΟΗΓΗΣΗΣ (κριτική σχεδίασης, 10/12/2026): σε όποιο
// πλάτος η εφαρμογή έχει τη διάταξη του κινητού, η Νόα ανοίγει σε όλη την οθόνη
// και ποτέ ως πλωτή κάρτα πάνω από τον πίνακα.
const PHONE_MQ = '(max-width: 768px)';
const subscribePhone = (cb: () => void) => {
  const m = window.matchMedia(PHONE_MQ);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};
const readPhone = () => window.matchMedia(PHONE_MQ).matches;
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function PropertyAssistant({ propertyId, userId, propContext, allProperties = [], onNavigate, onScan, onAddProperty, canNavigate, planBrief, assistantLocked = false }: Props) {
  const phoneNav = usePhoneNav();
  const {
    supabase, open, setOpen, fabPos, setFabPos, dragging, setDragging, scrolled, prefs, setPrefs,
    reconcile, setReconcile, editing, setEditing, msgs, setMsgs, input, setInput, busy, setBusy,
    consumedActions, setConsumedActions, feedbackOpen, setFeedbackOpen, answeredRef, nudgedRef,
    imgRef, err, setErr, limitMsg, setLimitMsg, errDetail, setErrDetail, quota, setQuota, ctxStr,
    setCtxStr, insightsStr, marketStr, clientsStr, setClientsStr, pricingStr, openerCtx, techStr,
    setMemories, memories, scrollRef, listeningRef, clientsLite, contactsLite, openBills, openRent,
    pendingDoc, setPendingDoc, askRef, allPropsContext, loadContext, noaFacts,
  } = useAssistant({ propertyId, userId, propContext, allProperties, onNavigate, onScan, onAddProperty, canNavigate, planBrief, assistantLocked })
  const {
    runAction, findContact, buildReachLink, commitPendingDoc,
  } = useAssistantActions({
    onScan, onNavigate, onAddProperty, setFeedbackOpen, setOpen, clientsLite, contactsLite, setMsgs, pendingDoc,
    busy, setBusy, propertyId, userId, setReconcile, setPendingDoc, setCtxStr, loadContext,
    supabase, openBills, openRent, setClientsStr, prefs,
  })
  const {
    listening, speaking, handsFree, setHandsFree, supportsSTT, supportsTTS, stopSpeaking, micMessage, preloadMic,
    pendingConfirm, settlePending,
    stopListening, startListening, ask, askImage, confirmProposal, cancelProposal, undoAt,
  } = useAssistantChat({
    listeningRef, setInput, setOpen, setQuota, busy, setErr, setErrDetail, setLimitMsg,
    assistantLocked, setMsgs, msgs, setBusy, supabase, prefs, ctxStr, allPropsContext, insightsStr,
    marketStr, clientsStr, techStr, clientsLite, contactsLite, pricingStr, memories, planBrief,
    canNavigate, setMemories, userId, runAction, answeredRef, nudgedRef, setPendingDoc, askRef, setConsumedActions,
    propertyId, setCtxStr, loadContext,
  })
  // Η ΣΦΑΙΡΑ ΔΙΑΒΑΖΕΙ ΤΗΝ ΠΡΑΓΜΑΤΙΚΗ ΚΑΤΑΣΤΑΣΗ: φωνή, ερώτηση σε εξέλιξη,
  // απάντηση που ήρθε ή εκφωνείται (useNoaOrbState).
  const orb = useNoaOrbState({ listening, busy, speaking, msgs })
  // Η εγγραφή που άνοιξε ο χρήστης από μια ετικέτα πηγής (NoaSources.tsx).
  const [sheet, setSheet] = useState<NoaSource | null>(null)
  // Η ΜΗΧΑΝΗ ΤΗΣ ΦΩΝΗΣ ΚΑΤΕΒΑΙΝΕΙ ΜΟΛΙΣ ΑΝΟΙΞΕΙ ΤΟ ΠΑΝΕΛ, όχι στο πρώτο πάτημα:
  // έτσι το μικρόφωνο ανοίγει μέσα στην ίδια χειρονομία του χρήστη, που κάποιοι
  // περιηγητές (Safari στο iPhone) τη θέλουν για να δώσουν μικρόφωνο.
  useEffect(() => { if (open) preloadMic(); }, [open, preloadMic])
  // Πριν από το πρώτο ακίνητο το ιστορικό είναι του χρήστη (assistantPersona.ts).
  const histId = historyId(propertyId, userId);

  // Ο χαιρετισμός λέει ΤΙ ΒΛΕΠΕΙ, όχι τι είναι. Το «ρώτησέ με οτιδήποτε» δεν λέει
  // τίποτα· το «βλέπω τα ενοίκια και τις δαπάνες του Χ» λέει τα πάντα και είναι
  // ο λόγος που ο χρήστης θα ρωτήσει κάτι δικό του αντί για κάτι γενικό.
  // Το περίβλημα της Νόας στα αγγλικά, ή `null` στα ελληνικά. Οι απαντήσεις
  // της μένουν ελληνικές και ο χαιρετισμός το λέει (φάση 7).
  const E = useAppEn('noa');
  // Το υπόλοιπο ερωτήσεων στα αγγλικά: ίδιοι κανόνες με το `remainingLine`.
  const quotaLineEn = (q: Parameters<typeof remainingLine>[0]): string => {
    if (!E || !q) return '';
    const monthLeft = q.monthLimit > 0 ? q.monthLimit - q.month : Infinity;
    const dayLeft = q.dayLimit > 0 ? q.dayLimit - q.day : Infinity;
    if (!Number.isFinite(monthLeft) && !Number.isFinite(dayLeft)) return '';
    if (monthLeft <= 0) return E.monthUsed;
    if (dayLeft <= 0) return E.dayUsed;
    return dayLeft <= monthLeft ? E.remaining(dayLeft, q.dayLimit, true) : E.remaining(monthLeft, q.monthLimit, false);
  };
  const greeting = E ? E.greeting(openerCtx) : buildGreeting(ASSISTANT_NAME, openerCtx, prefs.formal);
  // Όλα τα σταθερά κείμενα βγαίνουν από την ταυτότητα — κανένα δεν γράφεται εδώ.
  const cta = E ? E.askCta : askCta(prefs.formal);
  // Η ίδια προσφώνηση με την υπόλοιπη συνομιλία: ενικός, εκτός αν ο χρήστης
  // διάλεξε πληθυντικό ευγενείας.
  const dragHint = E ? E.dragHint : prefs.formal ? 'Σύρετε για να το μετακινήσετε' : 'Σύρε για να το μετακινήσεις';
  const placeholder = E ? E.placeholder : askPlaceholder(prefs.formal);
  const orbLabel = E ? E.orb.label[orb.state] : orbStateLabel(orb.state);
  const orbAnnounce = E ? E.orb.announce[orb.state] : orbStateAnnouncement(orb.state);
  const name = E ? E.name : ASSISTANT_NAME;
  // Η ΑΝΤΙΓΡΑΦΗ ΜΙΑΣ ΑΠΑΝΤΗΣΗΣ: καθαρό κείμενο, χωρίς σύμβολα markdown.
  const [copied, setCopied] = useState<number | null>(null);
  const copyAnswer = (i: number, text: string) => {
    void navigator.clipboard?.writeText(plainAnswer(text)).then(() => {
      setCopied(i);
      window.setTimeout(() => setCopied(c => (c === i ? null : c)), 1600);
    }, () => { /* ο περιηγητής δεν έδωσε πρόσβαση: το κουμπί μένει ως έχει */ });
  };

  // ── Μετακίνηση του κουμπιού (σύρσιμο) ώστε να μην εμποδίζει το περιεχόμενο ──
  // Το κουμπί δεν είναι πια κύκλος σταθερών 60px: είναι πλήκτρο με το όνομα και
  // στενεύει σε σήμα στο κινητό. Άρα ΜΕΤΡΑΜΕ το μέγεθός του αντί να το μαντεύουμε
  // — αλλιώς η μισή πρόσκληση θα κατέληγε έξω από την οθόνη μετά από σύρσιμο.
  const fabRef = useRef<HTMLButtonElement | null>(null);
  // ΤΟ ΠΑΝΕΛ ΠΑΙΡΝΕΙ ΤΗΝ ΕΣΤΙΑΣΗ ΚΑΙ ΤΗΝ ΕΠΙΣΤΡΕΦΕΙ. Με Ctrl+J ή με το πλωτό
  // κουμπί η εστίαση έμενε στη σελίδα από κάτω και ο χρήστης πληκτρολογίου
  // περνούσε όλη την Επισκόπηση με Tab για να φτάσει στο πεδίο. Σε αφή πάμε στο
  // πάνελ, όχι στο πεδίο: αλλιώς κάθε άνοιγμα θα σήκωνε το πληκτρολόγιο.
  // ═══ ΣΤΟ ΤΗΛΕΦΩΝΟ Η ΝΟΑ ΠΑΙΡΝΕΙ ΟΛΗ ΤΗΝ ΟΘΟΝΗ (10/12/2026) ═════════════════
  // Ο ιδιοκτήτης: «όταν πατάς Ρώτα τη Νόα να ανοίγει φουλ screen η μπάλα όπως
  // στο ChatGPT». Ως 768 το πάνελ γίνεται φύλλο όλης της οθόνης που ανεβαίνει
  // από κάτω· πάνω από αυτό μένει το πλευρικό πάνελ, που δουλεύει ήδη καλά.
  // Το φύλλο είναι παράθυρο με όλους τους κανόνες του κελύφους (εστίαση,
  // Escape, κλείδωμα κύλισης)· το πλευρικό πάνελ δεν είναι και δεν γίνεται.
  // ═══ ΚΑΙ ΣΤΗΝ ΕΠΙΦΑΝΕΙΑ ΕΡΓΑΣΙΑΣ, ΟΛΗ Η ΟΘΟΝΗ (16/12/2026) ══════════════
  // Ο ιδιοκτήτης: «να ανοίγει full screen, minimal όπως το ChatGPT ή το
  // Claude». Σε κάθε πλάτος η Νόα είναι πια παράθυρο όλης της οθόνης· πάνω από
  // το τηλέφωνο με στήλη ανάγνωσης ως 760 στο κέντρο (πλάγιο κενό στο CSS).
  // Το πλευρικό πάνελ έφυγε: η συζήτηση με πηγές θέλει χώρο ανάγνωσης.
  const isPhone = useSyncExternalStore(subscribePhone, readPhone, () => false);
  const full = open;
  const empty = msgs.length === 0;
  // Το στοιχείο του πάνελ το κρατά το κέλυφος (ένα στοιχείο, μία αναφορά):
  // το χρειάζονται η παγίδα εστίασης του φύλλου και η δική μας εστίαση. Το
  // κλείσιμο ορίζεται πιο κάτω, γιατί θέλει το ίδιο το στοιχείο.
  const closeRef = useRef<() => void>(() => {});
  const requestClose = useCallback(() => closeRef.current(), []);
  const { panelRef } = useOverlayShell(full, requestClose);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open) {
      const fine = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;
      (fine && inputRef.current && !inputRef.current.disabled ? inputRef.current : panelRef.current)?.focus({ preventScroll: true });
    } else if (wasOpenRef.current) fabRef.current?.focus({ preventScroll: true });
    wasOpenRef.current = open;
  }, [open, panelRef]);

  // ΤΟ ΚΛΕΙΣΙΜΟ ΚΑΤΕΒΑΙΝΕΙ, ΔΕΝ ΕΞΑΦΑΝΙΖΕΤΑΙ: το φύλλο φεύγει προς τα κάτω από
  // όπου βρίσκεται (και από τη μέση ενός συρσίματος) και μετά κλείνει. Με
  // μειωμένη κίνηση κλείνει αμέσως.
  const closingRef = useRef(false);
  const closePanel = useCallback(() => {
    const el = panelRef.current;
    if (!el || !el.classList.contains('pa-full') || reducedMotion() || typeof el.animate !== 'function') { setOpen(false); return; }
    if (closingRef.current) return;
    closingRef.current = true;
    const from = getComputedStyle(el).transform;
    el.style.transition = 'none';
    // Στο τηλέφωνο το φύλλο κατεβαίνει· στην επιφάνεια εργασίας σβήνει ήσυχα.
    const a = isPhone
      ? el.animate([{ transform: from === 'none' ? 'translateY(0)' : from }, { transform: 'translateY(100%)' }],
        { duration: 260, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
      : el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8px) scale(.99)' }],
        { duration: 160, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    a.onfinish = () => { closingRef.current = false; setOpen(false); };
  }, [setOpen, panelRef, isPhone]);
  useEffect(() => { closeRef.current = closePanel; }, [closePanel]);

  // ── ΣΥΡΣΙΜΟ ΠΡΟΣ ΤΑ ΚΑΤΩ ΓΙΑ ΚΛΕΙΣΙΜΟ ─────────────────────────────────
  // Από την κεφαλίδα (`touch-action:none` στο CSS): μακρύ ή γρήγορο σύρσιμο
  // κλείνει, κοντό γυρίζει πίσω με ελατήριο. Μόνο transform.
  const swipe = useRef<{ id: number; y: number; t: number; dy: number } | null>(null);
  const onHeadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!full || !isPhone || (e.target as HTMLElement).closest('button')) return;
    swipe.current = { id: e.pointerId, y: e.clientY, t: e.timeStamp, dy: 0 };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ο περιηγητής δεν το υποστηρίζει */ }
  };
  const onHeadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipe.current, el = panelRef.current;
    if (!s || s.id !== e.pointerId || !el) return;
    s.dy = Math.max(0, toCssPx(e.clientY - s.y));
    el.style.transition = 'none';
    el.style.transform = `translateY(${s.dy}px)`;
  };
  const onHeadUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipe.current, el = panelRef.current;
    if (!s || s.id !== e.pointerId) return;
    swipe.current = null;
    const v = s.dy / Math.max(1, e.timeStamp - s.t);
    if (e.type === 'pointerup' && (s.dy > 110 || (s.dy > 24 && v > 0.5))) { closePanel(); return; }
    if (el) { el.style.transition = 'transform .34s cubic-bezier(.32,.72,0,1)'; el.style.transform = ''; }
  };

  // ── Η ΣΦΑΙΡΑ ΜΑΖΕΥΕΤΑΙ ΣΤΗΝ ΚΕΦΑΛΙΔΑ ─────────────────────────────────────
  // Στο άδειο φύλλο η σφαίρα είναι μεγάλη, στη μέση του πάνω μισού. Με την
  // πρώτη ερώτηση η σφαίρα της κεφαλίδας ξεκινά από τη θέση και το μέγεθος της
  // μεγάλης και μαζεύεται στη δική της (FLIP, μόνο transform). Η θέση της
  // μεγάλης γράφεται σε κάθε απόδοση όσο φαίνεται, γιατί τη μετακινεί και το
  // πληκτρολόγιο.
  const heroRef = useRef<HTMLSpanElement | null>(null);
  const headOrbRef = useRef<HTMLSpanElement | null>(null);
  const heroAt = useRef<{ x: number; y: number; s: number } | null>(null);
  const wasEmpty = useRef(empty);
  useLayoutEffect(() => {
    if (!full || !empty || !heroRef.current || !panelRef.current) return;
    // ΣΧΕΤΙΚΑ ΜΕ ΤΟ ΦΥΛΛΟ: η τελευταία απόδοση πριν από την ερώτηση συμβαίνει
    // συχνά ενώ το φύλλο ακόμη ανεβαίνει, οπότε η θέση στην οθόνη είναι λάθος
    // κατά όσο απέχει το φύλλο από τη θέση του. Η θέση μέσα στο φύλλο δεν είναι.
    const h = heroRef.current.getBoundingClientRect(), p = panelRef.current.getBoundingClientRect();
    heroAt.current = { x: h.left - p.left + h.width / 2, y: h.top - p.top + h.height / 2, s: h.width };
  });
  useLayoutEffect(() => {
    const was = wasEmpty.current;
    wasEmpty.current = empty;
    const el = headOrbRef.current, panel = panelRef.current, from = heroAt.current;
    if (!full || !was || empty || !el || !panel || !from || reducedMotion() || typeof el.animate !== 'function') return;
    const r = el.getBoundingClientRect(), p = panel.getBoundingClientRect();
    if (!r.width) return;
    const dx = from.x - (r.left - p.left + r.width / 2), dy = from.y - (r.top - p.top + r.height / 2);
    el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${from.s / r.width})` }, { transform: 'none' }],
      { duration: 560, easing: 'cubic-bezier(.32,.72,0,1)' });
  }, [empty, full, panelRef]);

  // ═══ Η ΦΩΝΗ ΠΑΙΡΝΕΙ ΟΛΗ ΤΗΝ ΟΘΟΝΗ, ΣΕ ΚΑΘΕ ΠΛΑΤΟΣ ═══════════════════════
  // Ενα κουμπί φωνής, στη γραμμή γραφής (τα ακουστικά της κεφαλίδας και το
  // μικρόφωνο έκαναν πλέον το ίδιο και έγιναν ένα). Ανοίγει τη φωνητική
  // οθόνη σε λειτουργία ελεύθερων χεριών· «σίγαση» σημαίνει ότι η Νόα δεν
  // ξανανοίγει το μικρόφωνο μετά την απάντηση.
  const [voiceOpen, setVoiceOpen] = useState(false);
  // Αν το πάνελ κλείσει από αλλού (μια ενέργεια που πηγαίνει σε καρτέλα), η
  // φωνητική οθόνη δεν ξαναεμφανίζεται στο επόμενο άνοιγμα: διόρθωση κατά την
  // απόδοση, όπως το λέει η τεκμηρίωση της React, όχι effect.
  if (!open && voiceOpen) setVoiceOpen(false);
  const openVoice = () => {
    setOpen(true); setVoiceOpen(true); setHandsFree(true);
    if (supportsSTT) startListening();
  };
  const voiceStop = useRef<() => void>(() => {});
  useEffect(() => { voiceStop.current = () => { stopListening(); stopSpeaking(); }; });
  const endVoice = useCallback(() => {
    setVoiceOpen(false); setHandsFree(false); voiceStop.current();
  }, [setHandsFree]);
  const toggleVoiceMic = () => {
    if (handsFree) { setHandsFree(false); stopListening(); return; }
    setHandsFree(true);
    if (!busy && !speaking) startListening();
  };

  // ═══ ΤΟ ΚΟΥΜΠΙ ΠΟΥ ΚΑΘΟΤΑΝ ΠΑΝΩ ΣΤΟ «ΑΠΟΘΗΚΕΥΣΗ» ════════════════════════
  // Το `.app-content` κρατά κάτω περιθώριο για το πλωτό κουμπί, οπότε στη σελίδα
  // δεν εμποδίζει. Σε παράθυρο όμως, που είναι `fixed` και ζωγραφίζεται από πάνω,
  // το περιθώριο δεν ισχύει: το κουμπί κάθεται ακριβώς πάνω στη δεξιά κάτω γωνία,
  // δηλαδή πάνω στο «Αποθήκευση» κάθε φόρμας της εφαρμογής.
  //
  // Το σήμα δεν το επινοούμε: κάθε παράθυρο δηλώνει `aria-modal="true"` — και
  // όσα δεν το δήλωναν, τώρα το δηλώνουν. Όσο υπάρχει ένα ανοιχτό, ο βοηθός
  // αποσύρεται. Μόλις κλείσει, επιστρέφει.
  const [overlayOpen, setOverlayOpen] = useState(false);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const check = () => setOverlayOpen(!!document.querySelector('[aria-modal="true"]'));
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-modal'] });
    return () => mo.disconnect();
  }, []);
  const fabBox = () => {
    // Σε εικονοστοιχεία της ρίζας, όπως γράφεται το `left/top` (lib/core/cssZoom).
    const r = cssRect(fabRef.current);
    return { w: r?.width || FAB_H, h: r?.height || FAB_H };
  };
  // ═══ ΤΟ ΠΛΩΤΟ ΚΟΥΜΠΙ ΕΜΕΝΕ ΟΠΟΥ ΤΟ ΑΦΗΝΕ ΤΟ ΔΑΧΤΥΛΟ ═══════════════════════
  // ΤΙ ΦΩΤΟΓΡΑΦΗΘΗΚΕ, ΣΕ ΤΑΜΠΛΕΤΑ: το «Ν» ψηλά δεξιά, στην ΙΔΙΑ θέση σε δέκα
  // διαφορετικές οθόνες, καθισμένο πάνω σε «Τράπεζα Πειραιώς 2,40%», πάνω στο
  // κουμπί «Δόση στις Δαπάνες», πάνω στη λεζάντα του γραφήματος απόσβεσης.
  //
  // ΓΙΑΤΙ. Η θέση θυμάται ένα σύρσιμο και δεν επιστρέφει πουθενά. Ομως χώρο
  // κρατά ΜΟΝΟ η κάτω άκρη: το `.app-content` έχει `padding-bottom` που
  // καθαρίζει το κουμπί. Κάθε άλλη θέση κάθεται πάνω σε στήλη περιεχομένου —
  // δεν είναι θέμα του πού το άφησε ο χρήστης, είναι ότι δεν υπάρχει άλλη
  // ασφαλής θέση να το αφήσει.
  //
  // ΤΟ ΚΟΥΜΠΩΜΑ ΒΓΗΚΕ (03/11/2026). Ο ιδιοκτήτης ζήτησε ξανά ελεύθερη θέση:
  // το κουμπί μένει όπου το αφήνεις, μέσα στην οθόνη. Η ιστορία από κάτω
  // μένει για να ξέρει ο επόμενος τι αντάλλαξε.
  // ΠΑΛΙΑ: Η ΔΙΟΡΘΩΣΗ ΕΙΝΑΙ ΤΟ ΚΟΥΜΠΩΜΑ, ΟΧΙ Η ΑΦΑΙΡΕΣΗ ΤΟΥ ΣΥΡΣΙΜΑΤΟΣ. Το σύρσιμο
  // υπάρχει για έναν πραγματικό λόγο: «το κουμπί μου κρύβει κάτι εδώ κάτω, θέλω
  // να το πάω αλλού». Κρατιέται ΟΛΟ, αλλά ο προορισμός είναι πάντα μία από τις
  // δύο ΚΑΤΩ γωνίες — οι μόνες δύο θέσεις που η διάταξη έχει κρατήσει άδειες.
  // Ιδιο ιδίωμα με κάθε καλοφτιαγμένο πλωτό κουμπί.
  // ═══ ΤΟ ΚΟΥΜΠΙ ΠΟΥ ΔΕΝ ΣΕΡΝΟΤΑΝ ΜΕ ΤΟ ΔΑΧΤΥΛΟ ══════════════════════════
  // Με ποντίκι το σύρσιμο δούλευε. Με δάχτυλο όχι· ο λόγος δεν ήταν ο
  // κώδικας εδώ: ο περιηγητής κρίνει μόνος του, στην πρώτη κίνηση, αν η
  // χειρονομία ανήκει στη σελίδα (κύλιση) ή στο στοιχείο. Οσο το κουμπί δεν
  // δήλωνε `touch-action:none`, την έπαιρνε η σελίδα: έστελνε `pointercancel`
  // και ΣΤΑΜΑΤΟΥΣΕ να στέλνει `pointermove`.
  //
  // ΜΕΤΡΗΜΕΝΟ, ΟΧΙ ΕΙΚΑΣΙΑ (scripts/e2e-touch.mjs, αληθινά αγγίγματα CDP):
  // σύρσιμο 220px μετακινούσε το κουμπί 18px και μετά κολλούσε. Και επειδή
  // κανείς δεν άκουγε το `pointercancel`, η κατάσταση «σέρνεται» έμενε ανοιχτή
  // για πάντα: το επόμενο δάχτυλο ΟΠΟΥΔΗΠΟΤΕ στην οθόνη τραβούσε το κουμπί
  // μαζί του, 403px σε τηλέφωνο και 1051px σε ταμπλέτα.
  //
  // Τρία πράγματα το κλείνουν: το `touch-action:none` στο ίδιο το κουμπί, η
  // σύλληψη του δείκτη (`setPointerCapture`) ώστε οι κινήσεις να έρχονται εδώ
  // ακόμη κι όταν το δάχτυλο βγει εκτός· τρίτο, ακροατής στο `pointercancel`.
  const fabDrag = useRef<{ id: number; sx: number; sy: number; ox: number; oy: number; slop: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);
  useEffect(() => {
    // Φόρτωσε την αποθηκευμένη θέση, ΑΛΛΑ μόνο αν χωράει ολόκληρο το κουμπί μέσα
    // στην τρέχουσα οθόνη. Αλλιώς (άλλο μέγεθος παραθύρου/οθόνη, χαλασμένη τιμή)
    // αγνόησέ την ώστε το πλωτό να επιστρέψει στη σταθερή κάτω-δεξιά θέση.
    //
    // ΜΕΤΑ ΤΟ ΠΡΩΤΟ ΚΑΡΕ, ΓΙΑΤΙ ΕΙΝΑΙ ΜΕΤΡΗΣΗ. Το «χωράει;» απαντιέται από τις
    // διαστάσεις του παραθύρου και του ίδιου του κουμπιού, δηλαδή από το DOM.
    // Γραμμένο σύγχρονα μέσα στο effect ήταν γραφή κατάστασης πριν καν
    // ζωγραφιστεί το κουμπί που μετριέται.
    const frame = requestAnimationFrame(() => {
    try {
      const s = localStorage.getItem('pa_fab_pos');
      if (!s) return;
      const p = JSON.parse(s) as { x: number; y: number };
      const m = 8;
      const { w, h } = fabBox();
      const inView = typeof window !== 'undefined'
        && Number.isFinite(p?.x) && Number.isFinite(p?.y)
        && p.x >= m && p.y >= m
        && p.x <= cssViewW() - w - m
        && p.y <= cssViewH() - h - m;
      // Η αποθηκευμένη θέση εφαρμόζεται όπως είναι: ο χρήστης τη διάλεξε.
      if (inView) setFabPos(p);
      else localStorage.removeItem('pa_fab_pos');
    } catch { /* ignore */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [setFabPos]);
  useEffect(() => {
    if (!fabPos || dragging) return;
    try { localStorage.setItem('pa_fab_pos', JSON.stringify(fabPos)); } catch { /* ignore */ }
  }, [fabPos, dragging]);
  // Η ΠΕΡΙΣΤΡΟΦΗ ΤΟΥ ΤΑΜΠΛΕΤ ΑΛΛΑΖΕΙ ΚΑΙ ΤΙΣ ΔΥΟ ΔΙΑΣΤΑΣΕΙΣ. Μια γωνία της
  // κατακόρυφης οθόνης δεν είναι γωνία της οριζόντιας: χωρίς αυτό, το κουμπί
  // βρίσκεται στη μέση της σελίδας μόλις γυρίσει η συσκευή.
  useEffect(() => {
    if (!fabPos) return;
    const onResize = () => setFabPos(prev => {
      if (!prev) return prev;
      const { w, h } = fabBox();
      return clampToView(prev.x, prev.y, w, h);
    });
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [fabPos, setFabPos]);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = fabDrag.current; if (!d || e.pointerId !== d.id) return;
      // Η απόσταση του δείκτη είναι σε εικονοστοιχεία οθόνης· το κατώφλι μένει
      // εκεί (το δάχτυλο τρέμει σε οθόνη), η μετατόπιση γράφεται στη ρίζα.
      const sdx = e.clientX - d.sx, sdy = e.clientY - d.sy;
      if (!d.moved && Math.hypot(sdx, sdy) < d.slop) return;
      const dx = toCssPx(sdx), dy = toCssPx(sdy);
      d.moved = true; if (!dragging) setDragging(true);
      if (e.cancelable) e.preventDefault();
      const { w, h } = fabBox();
      setFabPos(clampToView(d.ox + dx, d.oy + dy, w, h));
    };
    // ΤΟ ΤΕΛΟΣ ΕΙΝΑΙ ΤΟ ΙΔΙΟ ΕΙΤΕ ΣΗΚΩΘΗΚΕ ΤΟ ΔΑΧΤΥΛΟ ΕΙΤΕ ΤΟ ΠΗΡΕ ΤΟ ΣΥΣΤΗΜΑ.
    // Το `pointercancel` έρχεται σε εισερχόμενη κλήση, σε δεύτερο δάχτυλο, σε
    // αλλαγή εφαρμογής. Χωρίς αυτό, η κατάσταση «σέρνεται» δεν έκλεινε ποτέ.
    const end = (e: PointerEvent) => {
      const d = fabDrag.current;
      if (d && e.pointerId !== d.id) return;
      fabDrag.current = null;
      // Το πάτημα που γεννά ένα σύρσιμο με ΠΟΝΤΙΚΙ έρχεται αμέσως μετά το
      // `pointerup`: ο δείκτης του λέει «ήταν σύρσιμο, μην ανοίξεις». Με ΑΦΗ ο
      // περιηγητής δεν το στέλνει καν, οπότε ο δείκτης μένει σηκωμένος — και
      // τον κατεβάζει η ΕΠΟΜΕΝΗ χειρονομία, στο `pointerdown` της. Ετσι κανένα
      // αυθαίρετο χρονικό όριο δεν κρίνει πότε «τελείωσε» το σύρσιμο: ένα
      // άγγιγμα αμέσως μετά ανοίγει κανονικά τον βοηθό.
      if (d?.moved) {
        justDragged.current = true;
        // Το κουμπί μένει όπου το άφησε ο χρήστης (03/11/2026): το σύρσιμο
        // υπάρχει για να το πάει εκεί που δεν του κρύβει τίποτα.
      }
      setDragging(false);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
  }, [dragging, setDragging, setFabPos]);
  const startFabDrag = (e: React.PointerEvent) => {
    if (e.button && e.button !== 0) return;
    justDragged.current = false;
    const el = e.currentTarget as HTMLElement;
    const r = cssRect(el);
    // Η ΣΥΛΛΗΨΗ ΤΟΥ ΔΕΙΚΤΗ. Χωρίς αυτήν, ένα γρήγορο σύρσιμο που προσπερνά το
    // κουμπί χάνει τις κινήσεις του σε όποιο στοιχείο βρεθεί από κάτω.
    try { el.setPointerCapture(e.pointerId); } catch { /* ο περιηγητής δεν το υποστηρίζει */ }
    // ΤΟ ΔΑΧΤΥΛΟ ΤΡΕΜΕΙ, ΤΟ ΠΟΝΤΙΚΙ ΟΧΙ. Με το ίδιο κατώφλι, ένα λίγο άτσαλο
    // άγγιγμα μετρούσε ως σύρσιμο και ο βοηθός δεν άνοιγε.
    const slop = e.pointerType === 'mouse' ? 5 : 11;
    fabDrag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, slop, moved: false };
  };
  const fabToggle = (next: boolean) => () => { if (!justDragged.current) setOpen(next); };
  const fabFixed: React.CSSProperties = fabPos ? { left: fabPos.x, top: fabPos.y, right: 'auto', bottom: 'auto' } : {};
  // Η ΕΤΙΚΕΤΑ ΚΑΘΕ ΕΝΕΡΓΕΙΑΣ, ΜΙΑ ΦΟΡΑ: τη διαβάζουν το κουμπί του μηνύματος
  // και η επιβεβαίωση της φωνητικής οθόνης, ώστε να λένε το ίδιο πράγμα.
  const actionLabel = (a: Action): string => a.type === 'reach'
    ? (E ? E.reach[a.channel](a.name) : reachLabel(a.channel, a.name))
    : E ? (a.type === 'add-property' ? E.actions.addProperty : a.type === 'scan' ? E.actions.scan : a.type === 'book' ? E.actions.book(fd(a.date)) : a.type === 'client' ? E.actions.client(a.name) : a.type === 'expense' ? E.actions.expense(eur(a.amount)) : a.type === 'checkin' ? E.actions.checkin(a.who) : a.type === 'contact' ? E.actions.contact(a.name) : a.type === 'paid' ? E.actions.paid(a.description) : a.type === 'task' ? E.actions.task : a.type === 'inventory' ? E.actions.inventory(a.name) : a.type === 'commit-doc' ? (a.allowDuplicate ? E.actions.commitAnyway : E.actions.commit(a.label)) : a.type === 'feedback' ? E.actions.feedback : E.actions.go(navLabel(a.tab)))
      : a.type === 'add-property' ? 'Προσθήκη ακινήτου'
      : a.type === 'scan' ? 'Σάρωση εγγράφου'
      : a.type === 'book' ? `Κλείσε ραντεβού: ${fd(a.date)}`
      : a.type === 'client' ? `Καταχώρησε: ${a.name}`
      : a.type === 'expense' ? `Κατέγραψε δαπάνη: ${eur(a.amount)}`
      : a.type === 'checkin' ? `Σύνδεσμος άφιξης: ${a.who}`
      : a.type === 'contact' ? `Πρόσθεσε επαφή: ${a.name}`
      : a.type === 'paid' ? `Σήμανση πληρωμένο: ${a.description}`
      : a.type === 'task' ? `Νέα εκκρεμότητα`
      : a.type === 'inventory' ? `Κατέγραψε: ${a.name}`
      : a.type === 'commit-doc' ? (a.allowDuplicate ? 'Καταχώρηση ούτως ή άλλως' : `Καταχώρησε: ${a.label}`)
      : a.type === 'feedback' ? 'Αξιολόγηση'
      : `Πήγαινε: ${navLabel(a.tab)}`;

  // Το κείμενο του σφάλματος, μία φορά: το διαβάζουν το πάνελ και η φωνητική
  // οθόνη, όπου χωρίς αυτό μια αποτυχία έμοιαζε με «Σε αναμονή».
  const errText = !err ? '' : err === 'key'
    ? (E ? E.noKey : noKeyNotice(prefs.formal))
    : err === 'limit'
      ? (E ? (quotaLineEn(quota) || E.limitReached) : limitMsg || remainingLine(quota, prefs.formal) || (prefs.formal ? 'Φτάσατε το όριο ερωτήσεων.' : 'Έφτασες το όριο ερωτήσεων.'))
      : err === 'plan'
        // ΤΟ ΠΑΚΕΤΟ ΔΕΝ ΕΙΝΑΙ ΒΛΑΒΗ. Ο διακομιστής λέει σε ποιο πακέτο
        // υπάρχει η Νόα (assistantLockedMessage)· η οθόνη το μεταφέρει
        // και δείχνει πού αλλάζει, αντί για «δοκίμασε ξανά σε λίγο».
        ? (E ? E.locked(false, aiLimitsFor('owner').perMonth) : limitMsg || assistantLockedMessage())
        : (E ? E.failed : errDetail || (prefs.formal ? 'Δεν μπόρεσα να απαντήσω τώρα. Δοκιμάστε ξανά σε λίγο.' : 'Δεν μπόρεσα να απαντήσω τώρα. Δοκίμασε ξανά σε λίγο.'));
  // Η ΜΙΑ ΓΡΑΜΜΗ ΚΑΤΩ ΑΠΟ ΤΗ ΣΦΑΙΡΑ: το μήνυμα του μικροφώνου αν κάτι
  // χάλασε, ό,τι ακούγεται όσο μιλά ο χρήστης, η αρχή της απάντησης όσο
  // απαντά η Νόα, αλλιώς η λέξη της κατάστασης.
  const lastAnswer = [...msgs].reverse().find(m => m.role === 'assistant')?.text;
  const voiceAlert = !listening && (!!micMessage || (!!errText && !busy));
  const voiceCaption = micMessage && !listening ? micMessage
    : errText && !listening && !busy ? errText
    : pendingConfirm && !listening ? (E ? E.voice.confirmNeeded : voiceText().confirmNeeded)
    : listening ? (input.trim() || orbLabel)
    : !handsFree && !busy && !speaking ? (E ? E.voice.muted : voiceText().muted)
    : orb.state === 'responding' && lastAnswer ? lastAnswer.replace(/\*\*/g, '')
    : orbLabel;

  return (
    <>
      {/* Το κουμπί που τη φέρνει μπροστά, σε κάθε καρτέλα.
          Ονομαστικό, όχι διακοσμητικό: λέει ΠΟΙΑ είναι και ΤΙ κάνεις μαζί της,
          γιατί ένα ανώνυμο πλωτό κουκκί δεν το πατά κανείς δεύτερη φορά. */}
      {/* ΣΤΟ ΤΗΛΕΦΩΝΟ ΚΑΝΕΝΑ ΠΛΩΤΟ ΚΟΥΜΠΙ (απόφαση ιδιοκτήτη 11/12/2026): η Νόα
          ανοίγει από το «Μενού» της κάτω μπάρας και από το ⌘K. */}
      {!open && !overlayOpen && !phoneNav && (
        <div className="pa-fab-wrap" style={fabFixed} data-scrolled={scrolled ? '1' : undefined}>
          <button ref={fabRef} className="pa-fab" onPointerDown={startFabDrag} onClick={fabToggle(true)}
            aria-label={E ? E.openAria : openAria()} title={dragHint}
            style={{ cursor: dragging ? 'grabbing' : 'pointer' }}>
            <span className="pa-mark" aria-hidden><NoaOrb size={28} state={orb.state} pulse={orb.pulse} /></span>
            <span className="pa-fab-cta">{cta}</span>
            {(listening || speaking) && <span className="pa-fab-live" style={{ background: listening ? 'var(--negative)' : 'var(--accent)' }} />}
          </button>
        </div>
      )}
      {open && (
        <div ref={panelRef} tabIndex={-1} className={full ? 'pa-panel pa-full' : 'pa-panel'} role="dialog" aria-modal={full ? 'true' : 'false'} aria-label={E ? E.chatWith : `Συνομιλία με ${ASSISTANT_ACC}`} >
          {/* Τα ποσά που λέει η Νόα, κρυφά, για τον έλεγχο ίδιου αριθμού (e2e:samenum:dash). */}
          {Object.entries(noaFacts).map(([k, v]) => <span key={k} hidden data-fact={k} data-fact-value={v} />)}
          {/* ΚΕΦΑΛΙΔΑ ΑΠΟ ΓΥΑΛΙ (σχέδιο NP1, 10/12/2026). Η σφαίρα δείχνει τη
              ζωντανή κατάσταση και την ανακοινώνει στον αναγνώστη οθόνης· με
              μειωμένη κίνηση μένει ακίνητη και τη λέει με εικονίδιο και λέξη. */}
          <div className="pa-head" onPointerDown={onHeadDown} onPointerMove={onHeadMove} onPointerUp={onHeadUp} onPointerCancel={onHeadUp}>
            {isPhone && <span className="pa-grip" aria-hidden="true" />}
            {/* Η ΣΦΑΙΡΑ ΜΕΝΕΙ (απόφαση ιδιοκτήτη 16/12/2026: «θέλω την προηγούμενη
                σφαίρα»). Στην κενή συνομιλία η σφαίρα είναι η μεγάλη του σώματος·
                εδώ μένει αόρατη (όχι κρυμμένη: ανακοινώνει ακόμη την κατάσταση). */}
            <span ref={headOrbRef} className="pa-head-orb" data-away={empty ? '' : undefined}>
              <NoaOrb size={32} state={orb.state} pulse={orb.pulse} announce={orbAnnounce} />
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="pa-head-name">{name}</div>
              <div className="pa-head-line">
                <span className="po-subline" style={{ minWidth: 0 }}>{E ? E.tagline : tagline(prefs.formal)}</span>
                {orb.state !== 'idle' && <NoaStateLabel state={orb.state} text={orbLabel} />}
              </div>
            </div>
            <IconBtn onClick={() => setEditing(e => !e)} title={E ? E.settingsTitle : settingsTitle()} label={E ? E.settingsTitle : settingsTitle()}
              tone={editing ? 'accent' : undefined}>
              <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
            </IconBtn>
            {/* Το κλείσιμο δεξιά, όπως σε κάθε παράθυρο όλης της οθόνης. */}
            <CloseButton onClose={closePanel} label={E ? E.close : 'Κλείσιμο'} />
          </div>
          {/* Η ΛΩΡΙΔΑ «ΑΚΟΥΩ / ΣΤΑΜΑΤΑ» ΕΦΥΓΕ: η φωνή ζει πλέον στη φωνητική
              οθόνη, που έχει δικά της κουμπιά σίγασης και τέλους. */}
          {/* Ρυθμίσεις συμπεριφοράς — όχι ταυτότητας */}
          {editing ? (
            <AssistantSettings
              draft={prefs}
              hasMemory={msgs.length > 0 || loadHistory(histId).length > 0}
              facts={memories}
              onForgetFact={(id) => setMemories(removeMemory(userId, id))}
              onForgetAllFacts={() => { clearMemories(userId); setMemories(NO_MEMORIES); }}
              onCancel={() => setEditing(false)}
              onClearMemory={() => { clearHistory(histId); setMsgs([]); }}
              onSave={(next) => {
                // Αν έκλεισε τη μνήμη, σβήσε ό,τι έχει αποθηκευτεί (σεβασμός στην επιλογή).
                if (prefs.memory && !next.memory) { clearHistory(histId); clearMemories(userId); setMemories(NO_MEMORIES); }
                setPrefs(next); savePrefs(next); setEditing(false);
              }}
            />
          ) : (
            <>
              {/* Σώμα */}
              {/* ΖΩΝΤΑΝΗ ΠΕΡΙΟΧΗ. Χωρίς αυτήν, όποιος ακούει την οθόνη έστελνε
                  ερώτηση και δεν άκουγε ποτέ την απάντηση. Το `log` διαβάζει
                  μόνο ό,τι ΠΡΟΣΤΙΘΕΤΑΙ: κάθε νέο μήνυμα και την ένδειξη ότι
                  η Νόα γράφει, όχι ξανά ολόκληρη τη συνομιλία. */}
              <div ref={scrollRef} className="pa-log" role="log" aria-live="polite" aria-relevant="additions" aria-label={E ? E.chatWith : `Συνομιλία με ${ASSISTANT_ACC}`}>
                {/* Η ΠΡΩΤΗ ΟΘΟΝΗ. Ο χαιρετισμός ΔΕΝ είναι συννεφάκι συνομιλίας: είναι
                    δήλωση για το τι βλέπει αυτή τη στιγμή στο ακίνητο, άρα διαβάζεται
                    σαν κείμενο και όχι σαν μήνυμα. Από κάτω, τρεις ερωτήσεις-εκκίνησης
                    ως ετικέτες που πατιούνται (σχέδιο NP1). */}
                {msgs.length === 0 && (
                  <div className="pa-empty" style={{ display: 'flex', flexDirection: 'column', gap: T.sp.lg }}>
                    {/* ΤΟ ΔΩΡΕΑΝ ΠΑΚΕΤΟ ΤΟ ΜΑΘΑΙΝΕΙ ΠΡΙΝ ΡΩΤΗΣΕΙ. Ο χρήστης του «Ιδιοκτήτη»
                        βλέπει τι είναι η Νόα, πόσο κοστίζει και πού ενεργοποιείται,
                        αντί να το ανακαλύψει γράφοντας μια ερώτηση που δεν θα απαντηθεί. */}
                    {assistantLocked && (
                      <div style={{ padding: '14px 16px', borderRadius: T.radius.inner, background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ ...TT.label, fontSize: 'var(--fs-xs)', color: 'var(--accent)' }}>{E ? E.planTitle : `Πακέτο «${PLANS.owner.name}»`}</div>
                        {/* Η ΤΙΜΗ ΣΕ ΔΙΚΗ ΤΗΣ ΓΡΑΜΜΗ. Μέσα στην πρόταση, «4,99€» και «30» είναι
                            λέξεις που δεν κόβονται και σε πάνελ 300 εικονοστοιχείων η στοίχιση
                            άνοιγε τρύπες γύρω τους. */}
                        <p style={{ ...TT.body, fontSize: 14, lineHeight: 1.55, margin: 0 }}>{E ? E.planBody : hy(`Η ${ASSISTANT_NAME} απαντά με τα νούμερα του λογαριασμού, διαβάζει λογαριασμούς και θυμίζει προθεσμίες.`)}</p>
                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>{E ? E.planPrice(fe(PLANS.owner.priceMonthly), aiLimitsFor('owner').perMonth) : `από ${fe(PLANS.owner.priceMonthly)} τον μήνα · ${aiLimitsFor('owner').perMonth} ερωτήσεις`}</div>
                        <div><Btn variant="primary" onClick={() => onNavigate('settings')}>{E ? E.seePlan : 'Δες το πακέτο'}</Btn></div>
                      </div>
                    )}
                    {/* Η ΠΡΩΤΗ ΟΘΟΝΗ (σχέδιο N1/NP1): η σφαίρα στα 160, ο χαιρετισμός
                        από κάτω και τρεις έτοιμες ερωτήσεις ως ετικέτες. */}
                    {/* Η ΚΕΝΗ ΣΥΝΟΜΙΛΙΑ: η σφαίρα, ο χαιρετισμός και οι ερωτήσεις από
                        τα δεδομένα του χρήστη. */}
                    <div className="pa-hello">
                      {/* Η ΜΕΓΑΛΗ ΣΦΑΙΡΑ ΑΚΟΥΕΙ (16/12/2026): με ένα πάτημα ανοίγει η
                          φωνή στα ελληνικά. Η κατάσταση (αναμονή, σκέψη, απάντηση)
                          έρχεται από την πραγματική συνομιλία (useNoaOrbState). */}
                      {/* Η ΣΚΗΝΗ ΤΗΣ ΣΦΑΙΡΑΣ: το εορταστικό χιόνι πέφτει πίσω της και
                          σταματά στην κάτω ακμή της (assistant/NoaSnow.tsx). */}
                      <span className="pa-orb-stage" style={{ '--noa-orb': `${isPhone ? 160 : 200}px` } as React.CSSProperties}>
                      <NoaSnow />
                      {(supportsSTT || supportsTTS)
                        ? <button type="button" ref={heroRef as unknown as React.Ref<HTMLButtonElement>} className="pa-hero-orb" onClick={openVoice} disabled={busy}
                            aria-label={E ? E.voice.start : voiceText().start} title={E ? E.voice.start : voiceText().start}>
                            <NoaOrb size={isPhone ? 160 : 200} state={orb.state} pulse={orb.pulse} />
                          </button>
                        : <span ref={heroRef} className="pa-hero-orb"><NoaOrb size={isPhone ? 160 : 200} state={orb.state} pulse={orb.pulse} /></span>}
                      </span>
                      <p className="pa-hello-text">{hy(greeting)}</p>
                    </div>
                    <div role="group" aria-label={E ? E.openersLabel : openersLabel()} className="pa-chips">
                      {(E ? E.openers(openerCtx) : suggestedOpeners(openerCtx)).slice(0, 3).map(s => (
                        <button key={s} type="button" className="pa-chip" onClick={() => ask(s)}>{s}</button>
                      ))}
                    </div>
                  </div>
                )}
                {msgs.map((m, i) => (
                  <div key={i} className="pa-msg" data-role={m.role}>
                    {/* ΦΟΥΣΚΑ ΓΙΑ ΤΗΝ ΕΡΩΤΗΣΗ, ΚΕΙΜΕΝΟ ΓΙΑ ΤΗΝ ΑΠΑΝΤΗΣΗ (σχέδιο NP1). Η
                        απάντηση διαβάζεται σαν σελίδα, με τη σφαίρα και το όνομα
                        στην αρχή κάθε σειράς απαντήσεων. */}
                    {m.role === 'user'
                      ? <div className="pa-bubble">{m.text}</div>
                      : <div className="pa-answer">
                          <NoaAnswerText text={m.text} />
                          {m.calc?.length ? <NoaCalcTable rows={m.calc} /> : null}
                          {m.sources?.length ? <NoaSourceChips sources={m.sources} onOpen={setSheet} label={E ? 'Sources' : 'Πηγές'} /> : null}
                          {m.proposal ? <NoaProposalCard p={m.proposal} en={!!E} onConfirm={() => void confirmProposal(i)} onCancel={() => cancelProposal(i)} /> : null}
                          {m.draft ? <pre className="pa-draft">{m.draft}</pre> : null}
                          {m.undo ? <div><Btn variant="secondary" onClick={() => void undoAt(i)}>{E ? 'Undo' : CONFIRM_WORDS.undo}</Btn></div> : null}
                          <div className="pa-answer-tools">
                            <button type="button" className="pa-tool" onClick={() => copyAnswer(i, m.text)}
                              aria-label={copied === i ? (E ? 'Copied' : 'Αντιγράφηκε') : (E ? 'Copy answer' : 'Αντιγραφή απάντησης')}
                              title={E ? 'Copy' : 'Αντιγραφή'}>
                              {copied === i
                                ? <svg aria-hidden="true" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                : <svg aria-hidden="true" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></svg>}
                            </button>
                          </div>
                        </div>}
                    {/* Καμία υπόσχεση που δεν μπορεί να τηρηθεί: αν η καρτέλα όπου
                        προσγειώνεται η ενέργεια δεν είναι προσβάσιμη για αυτό το
                        ακίνητο ή αυτό το πακέτο, το κουμπί δεν γράφεται καθόλου —
                        αντί να γκριζάρει, ή χειρότερα, να γράψει τα δεδομένα σε
                        οθόνη που ο χρήστης δεν πρόκειται να δει. */}
                    {m.action && actionAllowed(m.action, propertyId) && actionReachable(m.action, canNavigate) && (m.action.type === 'reach' ? (() => {
                      // Κουμπί/σύνδεσμος επικοινωνίας: ανοίγει το μέσο ΜΟΝΟ με το άγγιγμα
                      // του χρήστη (ποτέ αυτόματα). Για tel:/mailto: ρεαλιστικό <a>, για
                      // WhatsApp/Viber άνοιγμα σε νέα καρτέλα.
                      const ract = m.action;
                      const c = findContact(ract.name);
                      const link = c ? buildReachLink(c, ract.channel, ract.text) : null;
                      if (!link?.url) return null;
                      // Ενα στοιχείο αντί για δύο: το `href` του Btn δίνει το <a> που ήθελε το tel:/mailto:
                      // και το `newTab` κάνει ό,τι έκανε το window.open για WhatsApp/Viber.
                      const sameTab = ract.channel === 'call' || ract.channel === 'email';
                      return (
                        <Btn variant="secondary" href={link.url} newTab={!sameTab}>
                          {E ? E.reach[ract.channel](ract.name) : reachLabel(ract.channel, ract.name)}
                          <svg aria-hidden="true" width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                        </Btn>
                      );
                    })() : (() => {
                      const used = consumedActions.has(i);
                      return (
                      <Btn variant="secondary" disabled={used} onClick={() => { if (used) return; if (pendingConfirm?.index === i) { settlePending(true); return; } setConsumedActions(s => new Set(s).add(i)); runAction(m.action); }}>
                        {actionLabel(m.action)}
                        <svg aria-hidden="true" width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      </Btn>
                      ); })()
                    )}
                  </div>
                ))}
                {/* ── Η ΑΠΑΝΤΗΣΗ ΣΤΗΝ ΕΡΩΤΗΣΗ ΣΥΜΦΩΝΙΑΣ ─────────────────────────
                    Μία στήλη επιλογών με τον λόγο κάθε μιας από κάτω και το
                    «Κανέναν από αυτούς» τελευταίο. Δεν χρωματίζεται καμία: η μηχανή έχει
                    ήδη πει ότι ΔΕΝ είναι σίγουρη και ένα τονισμένο κουμπί θα
                    ήταν ακριβώς η εικασία που απέφυγε. */}
                {/* Μόνο η ερώτηση του χαρτιού που περιμένει: μετά από νέα φωτογραφία
                    οι επιλογές της παλιάς θα απαντούσαν για το καινούργιο. */}
                {reconcile && !busy && pendingDoc?.ask === reconcile && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 2 }}>
                    {reconcile.options.map(o => (
                      <button key={o.id} type="button" onClick={() => commitPendingDoc(o.id)}
                        style={{ textAlign: 'left', padding: '10px 13px', borderRadius: T.radius.inner, border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontFamily: T.font.sans, fontSize: 'var(--fs-base)', cursor: 'pointer', minHeight: T.h.md }}>
                        <span style={{ fontWeight: 600 }}>{o.label}</span>
                        {o.reasons.length > 0 && <span style={{ display: 'block', marginTop: 4, color: 'var(--text-tertiary)', fontSize: 12 }}>{o.reasons.join(' · ')}</span>}
                      </button>
                    ))}
                    <button type="button" onClick={() => commitPendingDoc(null)}
                      style={{ textAlign: 'left', padding: '10px 13px', borderRadius: T.radius.inner, border: '1px solid var(--border-subtle)', background: 'transparent', color: 'var(--text-secondary)', fontFamily: T.font.sans, fontSize: 'var(--fs-base)', cursor: 'pointer', minHeight: T.h.md }}>
                      <span style={{ fontWeight: 600 }}>{reconcile.none.label}</span>
                      <span style={{ display: 'block', marginTop: 4, color: 'var(--text-tertiary)', fontSize: 12 }}>{reconcile.none.hint}</span>
                    </button>
                  </div>
                )}
                {/* Η ΣΦΑΙΡΑ ΣΚΕΦΤΕΤΑΙ ΣΤΗ ΘΕΣΗ ΤΗΣ ΑΠΑΝΤΗΣΗΣ. Την κατάσταση την
                    ανακοινώνει η σφαίρα της κεφαλίδας, μία φορά. */}
                {/* Η ΣΦΑΙΡΑ ΣΚΕΦΤΕΤΑΙ ΣΤΗ ΘΕΣΗ ΤΗΣ ΑΠΑΝΤΗΣΗΣ: ίδια σφαίρα, στην
                    κατάσταση «σκέφτεται». Την ανακοινώνει η σφαίρα της κεφαλίδας. */}
                {busy && <div className="pa-thinking" aria-hidden="true"><NoaOrb size={40} state="thinking" />{orbLabel}</div>}
                {/* Το κουτί του σφάλματος μετρά 332 εικονοστοιχεία: πάνελ 390,
                    μείον 32 το γέμισμα του σώματος, μείον 26 το δικό του. Το μήνυμα
                    του κλειδιού είναι 126 χαρακτήρες στα 12 — τρεις γραμμές με
                    ριγμένη δεξιά άκρη. Πάει πέρα πέρα με συλλαβισμό· τα μηνύματα
                    μιας γραμμής από κάτω δεν επηρεάζονται, αφού η τελευταία γραμμή
                    δεν τεντώνεται ποτέ. */}
                {err && (
                  <div className="po-just" style={{ background: err === 'key' ? 'var(--bg-elevated)' : 'var(--warning-soft)', border: `1px solid ${err === 'key' ? 'var(--border-subtle)' : 'var(--warning-border)'}`, borderRadius: T.radius.inner, padding: '10px 13px', fontFamily: T.font.sans, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {hy(errText)}
                    {err === 'plan' && (
                      <div style={{ marginTop: 8 }}><Btn variant="secondary" onClick={() => onNavigate('settings')}>{E ? E.planInSettings : prefs.formal ? 'Δείτε το πακέτο στις Ρυθμίσεις' : 'Δες το πακέτο στις Ρυθμίσεις'}</Btn></div>
                    )}
                  </div>
                )}
              </div>

              {/* ΤΟ ΣΦΑΛΜΑ ΤΟΥ ΜΙΚΡΟΦΩΝΟΥ, ΑΚΡΙΒΩΣ ΠΑΝΩ ΑΠΟ ΤΟ ΜΙΚΡΟΦΩΝΟ. Ζούσε στην
                  κορυφή του πάνελ, ενώ το βλέμμα του χρήστη είναι κάτω, στο πεδίο
                  και στο μικρόφωνο που μόλις πάτησε. Λέει και τι κάνει τώρα (π.χ.
                  πώς επιτρέπει το μικρόφωνο) και διαβάζεται ως ειδοποίηση. */}
              {micMessage && !listening && (
                <p role="alert" className="po-dictate-note" style={{ margin: 0, padding: '8px 14px 0', borderTop: '1px solid var(--border-subtle)' }}>{micMessage}</p>
              )}
              {/* Είσοδος */}
              <div className="pa-compose">
                <input ref={imgRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) askImage(f); e.currentTarget.value = ''; }} />
                <button onClick={() => {
                  if (busy) return;
                  // Χωρίς ακίνητο η φωτογραφία δεν έχει πού να πάει: ίδια ροή με το
                  // [[scan]], πρώτα ο οδηγός και η σάρωση πάνω στο νέο ακίνητο.
                  if (!propertyId) runAction({ type: 'scan' }); else imgRef.current?.click();
                }} disabled={busy} aria-label={E ? E.photoLabel : 'Φωτογραφία απόδειξης, λογαριασμού ή αντικειμένου'} title={E ? (propertyId ? E.photoTitle(navLabel('inventory')) : E.photoNoProperty) : propertyId ? `Φωτογράφισε απόδειξη ή λογαριασμό (καταχωρείται στις Δαπάνες) ή αντικείμενο (μπαίνει στα «${navLabel('inventory')}»)` : 'Φωτογράφισε ένα έγγραφο: πρώτα προσθέτεις το ακίνητο και μετά διαβάζεται'} className="pa-in-btn">
                  <svg aria-hidden="true" width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" /><circle cx="12" cy="13" r="3.2" /></svg>
                </button>
                {/* ΕΝΑ ΚΟΥΜΠΙ ΦΩΝΗΣ. Ηταν δύο: τα ακουστικά της κεφαλίδας
                    (λειτουργία φωνής) και το μικρόφωνο εδώ (υπαγόρευση). Και τα
                    δύο ανοίγουν πλέον τη φωνητική οθόνη, οπότε μένει αυτό, στη
                    θέση που το ψάχνει το μάτι: δίπλα στο πεδίο. */}
                {(supportsSTT || supportsTTS) && (
                  <button onClick={openVoice} disabled={busy} className="pa-in-btn" aria-label={E ? E.voice.start : voiceText().start} title={E ? E.voice.start : voiceText().start}>
                    <svg aria-hidden="true" width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v4" /></svg>
                  </button>
                )}
                <input value={input} ref={inputRef} aria-label={E ? E.question : `Ερώτηση προς ${ASSISTANT_ACC}`} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ask(input); }} placeholder={listening ? (E ? E.listening : 'Ακούω') : placeholder} disabled={busy}
                  className="pa-input" />
                <button onClick={() => ask(input)} disabled={busy || !input.trim()} aria-label={E ? E.send : 'Αποστολή'}
                  className="pa-in-btn pa-send" data-ready={input.trim() && !busy ? '' : undefined}>
                  <svg aria-hidden="true" width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" /></svg>
                </button>
              </div>
              {/* ΤΟ ΥΠΟΛΟΙΠΟ, ΚΑΤΩ ΑΠΟ ΤΟ ΠΛΑΙΣΙΟ ΓΡΑΦΗΣ ΚΑΙ ΧΩΡΙΣ ΧΡΩΜΑ.
                  Δεν είναι προειδοποίηση και δεν γίνεται κόκκινο όσο μικραίνει:
                  είναι μέτρηση, όπως η μπάρα προόδου της Αξιοποίησης. Ο χρήστης
                  που θέλει να ξέρει, κοιτάζει· ο χρήστης που δεν θέλει, δεν το
                  προσέχει. Εμφανίζεται μόνο αφού απαντήσει η βάση: πριν από την
                  πρώτη ερώτηση το υπόλοιπο θα ήταν μαντεψιά. */}
              {/* ΜΙΑ ΠΡΟΤΑΣΗ ΑΝΑ ΓΡΑΜΜΗ. Ως ενιαίο κείμενο έσπαγε σε τρεις
                  κεντραρισμένες γραμμές στη μέση της φράσης. */}
              {/* ΜΙΑ ΗΣΥΧΗ ΓΡΑΜΜΗ (16/12/2026): η γνωστοποίηση και, όταν υπάρχει, το υπόλοιπο. */}
              <p className="pa-disclose">
                {aiDisclosureLines(prefs.formal).map((l, i) => (E ? E.disclosure[i] : l)).join(' ')}
                {(E ? quotaLineEn(quota) : remainingLine(quota, prefs.formal)) ? <span className="pa-quota">{E ? quotaLineEn(quota) : remainingLine(quota, prefs.formal)}</span> : null}
              </p>
            </>
          )}
          {sheet && (
            <NoaSourceSheet source={sheet} subtitle={E ? E.sourceSheetSub : sourceSheetSubtitle()} closeLabel={E ? E.close : 'Κλείσιμο'}
              onClose={() => setSheet(null)} onOpenRecord={(tab) => { setSheet(null); onNavigate(tab); }}
              guide={recordGuide(sheet.id) ? { href: recordGuide(sheet.id)!, label: E ? 'How it is calculated' : 'Πώς υπολογίζεται' } : null} />
          )}
        </div>
      )}

      {open && voiceOpen && (
        <NoaVoice state={orb.state} pulse={orb.pulse} announce={orbAnnounce} muted={!handsFree} caption={voiceCaption} alert={voiceAlert}
          text={E ? E.voice : voiceText()} onToggleMic={toggleVoiceMic} onEnd={endVoice}
          confirm={pendingConfirm ? { label: actionLabel(pendingConfirm.action), onConfirm: () => settlePending(true), onCancel: () => settlePending(false) } : undefined} />
      )}

      {/* ── ΤΟ ΠΑΡΑΘΥΡΟ ΑΞΙΟΛΟΓΗΣΗΣ ΕΓΙΝΕ <Modal> ─────────────────────────────
          Ήταν 11 γραμμές χειρόγραφου κελύφους που μιλούσαν δικό τους λεξιλόγιο:
          scrim `rgba(12,20,34,0.5)` αντί για το ένα T.scrim, radius γραμμένο ως
          σκέτο 18 αντί για T.radius.modal, σκιά `0 20px 60px rgba(0,0,0,0.32)`
          αντί για το --elev-3 του θέματος. Και του έλειπαν και τα τέσσερα που
          δίνει το κοινό παράθυρο: Escape, εστίαση μέσα και επιστροφή μετά,
          κλείδωμα κύλισης του φόντου, κουμπί «×». Ούτε όνομα είχε — role="dialog"
          χωρίς aria-label, δηλαδή σκέτος «διάλογος» για τον αναγνώστη οθόνης.

          ΤΟ ΠΕΡΙΤΥΛΙΓΜΑ ΜΕ z-index ΔΕΝ ΕΙΝΑΙ ΔΙΑΚΟΣΜΗΣΗ. Το <Modal> έχει σταθερό
          z-index 1000, ενώ το πάνελ της Νόας ζει στο 1200 και το πλωτό κουμπί
          στο 1201 (βλ. .pa-panel/.pa-fab πιο κάτω). Χωρίς δικό του πλαίσιο
          στοίβαξης, το παράθυρο θα άνοιγε ΠΙΣΩ από το πάνελ που το κάλεσε. Το
          1400 είναι ακριβώς η τιμή που είχε το χειρόγραφο overlay, ώστε η σειρά
          των επιπέδων να μείνει η ίδια (ίδιο μοτίβο με το ConfirmDialog).

          Ο τίτλος ΔΕΝ επαναλαμβάνει την κεφαλίδα του Feedback («Κάνε το Property
          OS καλύτερο»): κρατά το όνομα με το οποίο το ζητά ήδη η μηνιαία
          παρότρυνση. Για τον ίδιο λόγο δεν μπαίνει εικονίδιο — το Feedback έχει
          ήδη το δικό του δύο γραμμές πιο κάτω. Ούτε footer: τα κουμπιά
          («Αποστολή», «Άλλη φορά», «Κλείσιμο») τα δίνει το ίδιο το Feedback. */}
      {feedbackOpen && (
        <div style={{ position: 'relative', zIndex: ABOVE_ASSISTANT_Z }}>
          <Modal open onClose={() => setFeedbackOpen(false)} title={E ? E.feedbackTitle : 'Γνώμη για την εφαρμογή'} size="sm">
            <Feedback target="assistant" embedded onDone={() => setFeedbackOpen(false)} />
          </Modal>
        </div>
      )}

      <style>{`
        /* Το βάθος βγαίνει από φωτεινότητα και λεπτό περίγραμμα, όχι από έγχρωμο
           φωτοστέφανο. Οι σκιές είναι τα tokens του θέματος (--elev-*), ίδια με
           κάθε άλλη επιφάνεια που «πλέει» πάνω από το περιεχόμενο. */
        @keyframes pa-pulse{0%,100%{opacity:1}50%{opacity:.35}}
        .pa-fab-wrap{position:fixed;right:var(--fab-side);bottom:var(--fab-bottom);z-index:1200;display:flex;align-items:center}
        /* ΗΣΥΧΟ ΩΣ ΤΗ ΣΤΙΓΜΗ ΠΟΥ ΤΟ ΘΕΛΕΙΣ. Ήταν κορεσμένο γαλάζιο πλήκτρο με
           λευκό δίσκο, δηλαδή το πιο δυνατό στοιχείο κάθε οθόνης — πιο δυνατό
           από τα ποσά, τις προθεσμίες και το κύριο κουμπί της σελίδας. Ένας
           βοηθός δεν φωνάζει πάνω από αυτό που βοηθά. Τώρα είναι επιφάνεια της
           εφαρμογής με διακριτικό περίγραμμα· γεμίζει με το χρώμα του σήματος
           μόλις πλησιάσει ο κέρσορας ή πάρει εστίαση. */
        /* ΤΟ touch-action:none ΕΙΝΑΙ Ο ΛΟΓΟΣ ΠΟΥ ΣΕΡΝΕΤΑΙ ΜΕ ΤΟ ΔΑΧΤΥΛΟ.
           Καμία γραμμή JavaScript δεν μπορεί να το αντικαταστήσει: ο περιηγητής
           αποφασίζει ΠΡΙΝ στείλει την πρώτη κίνηση αν η χειρονομία ανήκει στη
           σελίδα ή στο στοιχείο· η μόνη δήλωση που διαβάζει τότε είναι αυτή.
           Χωρίς την ίδια δήλωση, σύρσιμο 220px μετακινούσε το κουμπί 18px
           (μετρημένο σε αληθινά αγγίγματα: scripts/e2e-touch.mjs).
           Το user-select και το -webkit-touch-callout κόβουν την επιλογή
           κειμένου και το μενού της παρατεταμένης πίεσης πάνω στην πρόσκληση. */
        .pa-fab{position:fixed;right:var(--fab-side);bottom:var(--fab-bottom);height:var(--fab-h);padding:0 20px 0 8px;border-radius:100px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;border:1px solid var(--border-default);background:var(--bg-surface);color:var(--text-primary);cursor:pointer;display:flex;align-items:center;gap:10px;box-shadow:var(--highlight-inset),var(--elev-1);z-index:1201;transition:background .18s ${T.ease.standard},border-color .18s ${T.ease.standard},color .18s ${T.ease.standard},box-shadow .2s ${T.ease.standard},transform .14s cubic-bezier(.2,0,0,1)}
        .pa-fab-wrap .pa-fab{position:relative;right:auto;bottom:auto}
        .pa-fab:hover,.pa-fab:focus-visible{border-color:var(--accent-border);box-shadow:var(--highlight-inset),var(--elev-3);transform:translateY(-1px)}
        .pa-fab:active{transform:translateY(0)}
        .pa-fab:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
        /* Το σήμα: το αρχικό μέσα σε φωτεινό δίσκο. Καμία εικονογραφία, κανένα
           «σπινθήρισμα» — το όνομα είναι το σήμα.

           ΟΙ ΠΕΝΤΕ ΙΔΙΟΤΗΤΕΣ ΓΡΑΜΜΑΤΟΣΕΙΡΑΣ ΕΦΥΓΑΝ ΜΑΖΙ ΜΕ ΤΟ ΓΡΑΜΜΑ. Εδώ
           γράφονταν font-family, font-weight, font-size, line-height και
           letter-spacing για ένα «Ν» της Inter. Το σήμα είναι πλέον σχήμα
           (AssistantMark), οπότε καμία από τις πέντε δεν επηρεάζει τίποτα:
           μένουν μόνο ο δίσκος και το χρώμα, που το σχήμα κληρονομεί με
           currentColor. */
        .pa-mark{width:36px;height:36px;flex-shrink:0;border-radius:50%;display:flex;align-items:center;justify-content:center}
        .pa-fab-cta{font-family:'Inter',sans-serif;font-size:14px;font-weight:600;letter-spacing:-.01em;white-space:nowrap}
        .pa-fab-close{padding:0;width:var(--fab-h);justify-content:center;background:var(--bg-surface);color:var(--text-secondary);border-color:var(--border-default)}
        .pa-fab-live{position:absolute;top:8px;left:34px;width:9px;height:9px;border-radius:50%;animation:pa-pulse 1.4s infinite}
        /* Ο ΑΝΙΧΝΕΥΤΗΣ ΤΗΣ ΘΕΣΗΣ ΑΝΑΠΑΥΣΗΣ. Δεν φαίνεται, δεν πιάνει άγγιγμα και
           δεν ζει πάνω από ένα καρέ: μπαίνει, μετριέται, φεύγει. Υπάρχει γιατί
           το calc() και το env() ΔΕΝ διαβάζονται από το getComputedStyle ως
           αριθμός — μόνο η γεωμετρία ενός αληθινού στοιχείου τα λύνει. */
        .pa-fab-home{position:fixed;right:var(--fab-side);bottom:var(--fab-bottom);width:0;height:var(--fab-h);visibility:hidden;pointer-events:none}
        /* ΔΕΝ ΕΙΝΑΙ ΠΑΡΑΘΥΡΟ ΚΑΙ ΔΕΝ ΓΙΝΕΤΑΙ Modal. Δεν έχει scrim, δεν
           μπλοκάρει την εφαρμογή και δεν κεντράρεται: αγκυρώνεται στο πλωτό
           κουμπί (και το ακολουθεί όταν ο χρήστης το σύρει αλλού — panelFixed),
           ώστε να μπορείς να ρωτήσεις τη Νόα ΚΟΙΤΑΖΟΝΤΑΣ την οθόνη για την
           οποία ρωτάς. Ένα κεντραρισμένο παράθυρο με σκοτεινό φόντο θα έκρυβε
           ακριβώς τα νούμερα που συζητάτε. Ευθυγραμμίζεται μόνο η ακτίνα με το
           token (ήταν καρφωμένο 18px, δηλαδή η ίδια τιμή γραμμένη δεύτερη φορά). */
        .pa-panel{position:fixed;right:24px;bottom:92px;width:390px;max-width:calc(calc(100vw / var(--zoom, 1)) - 32px);height:min(600px,calc(calc(100vh / var(--zoom, 1)) - 130px));background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:${T.radius.modal}px;box-shadow:var(--highlight-inset),var(--elev-3);z-index:1200;display:flex;flex-direction:column;overflow:hidden}
        .pa-panel:focus{outline:none}
        /* ── ΤΟ ΠΑΝΕΛ ΤΟΥ ΣΧΕΔΙΟΥ NP1 (10/12/2026) ─────────────────────────
           Γυάλινη κεφαλίδα με τη σφαίρα, μπλε φούσκα μόνο για την ερώτηση,
           απάντηση ως κείμενο σελίδας. Το μπλε μένει στην ερώτηση, στην
           αποστολή και σε μικρές πινελιές· καμία λάμψη πάνω σε περιεχόμενο. */
        .pa-head{position:relative;z-index:1;display:flex;align-items:center;gap:12px;padding:12px 14px 12px 16px;border-bottom:1px solid var(--border-subtle);background:color-mix(in srgb,var(--bg-surface) 74%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);box-shadow:var(--highlight-inset)}
        .pa-head-name{font-family:'Inter',sans-serif;font-size:var(--fs-md);font-weight:600;letter-spacing:-.01em;color:var(--text-primary);line-height:1.3}
        .pa-head-line{display:flex;align-items:center;gap:6px;min-width:0;font-size:var(--fs-sm);color:var(--text-secondary);line-height:1.4}
        .pa-hello{display:flex;flex-direction:column;align-items:center;gap:20px;padding:24px 0 4px}
        .pa-hello-text{margin:0;max-width:34ch;text-align:center;text-wrap:balance;font-family:'Inter',sans-serif;font-size:var(--fs-md);line-height:1.6;color:var(--text-secondary)}
        /* Ο ΧΑΙΡΕΤΙΣΜΟΣ ΣΕ ΔΥΟ ΓΡΑΜΜΕΣ ΣΤΗΝ ΟΘΟΝΗ ΥΠΟΛΟΓΙΣΤΗ (24/12/2026). Με 34ch, η
           μακρύτερη πρόταση («Μόλις καταχωρήσεις τα πρώτα στοιχεία…», 138
           χαρακτήρες) έπεφτε σε τέσσερις στενές γραμμές μέσα σε στήλη 760. Με
           62ch χωρά σε δύο και το balance τις ζυγίζει σε ίσο μήκος, περίπου όσο η
           σειρά των ερωτήσεων από κάτω. Στο τηλέφωνο, όλο το πλάτος της στήλης:
           το balance μοιράζει τις γραμμές χωρίς ορφανές λέξεις. */
        .pa-full .pa-hello-text{max-width:min(100%,62ch)}
        .pa-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
        /* Ερώτηση που τυλίγει σε στενή οθόνη: κεντραρισμένη και ζυγισμένη, όπως ο χαιρετισμός από πάνω. */
        .pa-chip{min-height:36px;max-width:100%;padding:8px 14px;border-radius:999px;border:1px solid var(--border-default);background:var(--bg-surface);color:var(--text-primary);font-family:'Inter',sans-serif;font-size:var(--fs-sm);font-weight:500;line-height:1.35;text-align:center;text-wrap:balance;cursor:pointer;box-shadow:var(--highlight-inset);transition:background .15s,border-color .15s}
        .pa-chip:hover{background:var(--bg-hover);border-color:var(--border-strong)}
        .pa-chip:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
        .pa-bubble{max-width:86%;padding:10px 14px;border-radius:18px 18px 6px 18px;background:var(--accent);color:var(--accent-text);font-family:'Inter',sans-serif;font-size:var(--fs-md);line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
        .pa-answer{display:flex;flex-direction:column;gap:8px;width:100%}
        .pa-src-row{display:flex;flex-wrap:wrap;gap:6px}
        .pa-src{display:inline-flex;align-items:center;gap:5px;min-height:24px;padding:2px 8px;border-radius:6px;border:1px solid var(--accent-border);background:var(--accent-soft);color:var(--accent);font-family:'Inter',sans-serif;font-size:var(--fs-sm);font-weight:600;line-height:1.3}
        .pa-src[data-kind="law"]{border-color:var(--border-default);background:var(--bg-elevated);color:var(--text-secondary)}
        button.pa-src{cursor:pointer}
        button.pa-src:hover{background:color-mix(in srgb,var(--accent) 16%,transparent)}
        .pa-prop{display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid var(--border-subtle);border-radius:12px;background:var(--bg-elevated)}
        .pa-prop[data-state=cancelled]{opacity:.6}
        .pa-prop-title{font-weight:700;color:var(--text-primary)}
        .pa-prop-row{display:flex;gap:8px;flex-wrap:wrap}
        .pa-draft{white-space:pre-wrap;margin:0;padding:12px;border:1px solid var(--border-subtle);border-radius:12px;font:inherit;font-size:var(--fs-sm);color:var(--text-primary)}
        .pa-calc{width:100%;border-collapse:separate;border-spacing:0;border:1px solid var(--border-subtle);border-radius:12px;overflow:hidden;font-family:'Inter',sans-serif;font-size:var(--fs-md);font-variant-numeric:tabular-nums}
        .pa-calc th,.pa-calc td{padding:9px 12px;border-top:1px solid var(--border-subtle)}
        .pa-calc tr:first-child th,.pa-calc tr:first-child td{border-top:none}
        .pa-calc th{text-align:left;font-weight:400;color:var(--text-secondary)}
        .pa-calc td{text-align:right;font-weight:600;color:var(--text-primary)}
        .pa-calc tr[data-total] th,.pa-calc tr[data-total] td{background:var(--bg-elevated);font-weight:700;color:var(--text-primary)}
        .pa-sheet-scrim{position:absolute;inset:0;z-index:2;background:var(--scrim)}
        .pa-sheet{position:absolute;left:8px;right:8px;bottom:8px;z-index:3;display:flex;flex-direction:column;gap:12px;padding:8px 16px 16px;border-radius:20px;background:var(--bg-surface);border:1px solid var(--border-subtle);box-shadow:var(--highlight-inset),var(--elev-3);animation:pa-sheet-in .22s cubic-bezier(.2,.8,.2,1)}
        .pa-sheet:focus{outline:none}
        .pa-sheet-grip{align-self:center;width:36px;height:4px;border-radius:2px;background:var(--border-strong)}
        .pa-sheet-head{display:flex;align-items:center;gap:12px}
        .pa-sheet-ico{width:40px;height:40px;flex:none;border-radius:10px;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent)}
        .pa-sheet-ico svg{width:18px;height:18px}
        .pa-sheet-title{font-family:'Inter',sans-serif;font-size:var(--fs-md);font-weight:600;color:var(--text-primary)}
        .pa-sheet-sub{font-family:'Inter',sans-serif;font-size:var(--fs-sm);color:var(--text-secondary)}
        .pa-sheet-x{width:36px;height:36px;flex:none;border:none;border-radius:50%;background:transparent;color:var(--text-secondary);display:grid;place-items:center;cursor:pointer}
        .pa-sheet-x:hover{background:var(--bg-hover)}
        .pa-sheet-grid{display:grid;grid-template-columns:1fr 1fr;margin:0;border:1px solid var(--border-subtle);border-radius:12px;overflow:hidden}
        .pa-sheet-grid>div{padding:10px 12px;border-top:1px solid var(--border-subtle)}
        .pa-sheet-grid>div:nth-child(-n+2){border-top:none}
        .pa-sheet-grid>div:nth-child(even){border-left:1px solid var(--border-subtle)}
        .pa-sheet-grid dt{font-size:var(--fs-sm);color:var(--text-secondary)}
        .pa-sheet-grid dd{margin:2px 0 0;font-size:var(--fs-md);font-weight:600;color:var(--text-primary);font-variant-numeric:tabular-nums}
        .pa-sheet-note{margin:0;font-family:'Inter',sans-serif;font-size:var(--fs-sm);color:var(--text-secondary)}
        .pa-sheet-open{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;border-radius:999px;border:1px solid var(--border-default);background:var(--bg-surface);color:var(--text-primary);font-family:'Inter',sans-serif;font-size:var(--fs-md);font-weight:600;cursor:pointer}
        .pa-sheet-open:hover{background:var(--bg-hover)}
        @keyframes pa-sheet-in{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}
        /* ΤΟ ΟΡΙΟ ΕΙΝΑΙ 768, ΟΣΟ ΚΑΙ ΤΗΣ ΚΑΤΩ ΠΛΟΗΓΗΣΗΣ.
           Ήταν 600 ενώ η κάτω πλοήγηση εμφανίζεται στα 768: στο ενδιάμεσο —
           iPad mini όρθιο, Galaxy Fold ανοιχτό, τα περισσότερα tablet Android —
           το κουμπί έμενε στα 24 από κάτω με z-index 1201 πάνω από το 900 της
           πλοήγησης και κάθιζε ακριβώς πάνω στα δύο δεξιά της στοιχεία.
           Δύο διαφορετικά όρια για το ίδιο γεγονός είναι πάντα σφάλμα. */
        @media (max-width:768px){
          /* Το ίδιο όριο ασφαλείας με την .app-content: η πλοήγηση από κάτω
             είναι ψηλότερη κατά τη μπάρα αφής του iPhone, οπότε το κουμπί
             καθόταν 34 εικονοστοιχεία χαμηλότερα απ' όσο νόμιζε — πάνω της.
             Οι δύο τιμές ζουν πλέον στα --fab-bottom και --fab-side του
             globals.css: τις ήθελε ΚΑΙ η JavaScript του κουμπώματος και δύο
             αντίγραφα θα απέκλιναν — απέκλιναν ήδη μία φορά. */
          /* ΤΟ ΠΑΝΕΛ ΚΑΘΕΤΑΙ ΠΑΝΩ ΑΠΟ ΤΟ ΚΟΥΜΠΙ, ΟΧΙ ΑΠΟ ΚΑΤΩ ΤΟΥ. Με σταθερό
             bottom:78px το κουμπί κλεισίματος (που κάθεται στο --fab-bottom,
             πάνω από την πλοήγηση) σκέπαζε την τελευταία γραμμή του πάνελ:
             τη γνωστοποίηση ότι η Νόα είναι τεχνητή νοημοσύνη. */
          .pa-panel{right:8px;left:8px;bottom:calc(var(--fab-bottom) + var(--fab-h) + 10px);width:auto;max-width:none;height:min(560px,calc(calc(100dvh / var(--zoom, 1)) - var(--fab-bottom) - var(--fab-h) - 34px))}
        }
        /* Η πρόσκληση μαζεύεται στο σήμα: μόλις κυλήσει η σελίδα και εξαρχής
           κάτω από τα 1.280, όπου το περιεχόμενο φτάνει ως την άκρη. Ο λόγος και
           η μέτρηση είναι γραμμένα πάνω από την κατάσταση scrolled πιο πάνω. */
        .pa-fab-wrap[data-scrolled] .pa-fab{padding:0 8px;gap:0}
        .pa-fab-wrap[data-scrolled] .pa-fab-cta{display:none}
        @media (max-width:1279px){
          .pa-fab{padding:0 8px;gap:0}
          .pa-fab-cta{display:none}
        }
        /* Στο τηλέφωνο το κουμπί είναι κύκλος 48 (--fab-h) με το σήμα στο
           κέντρο: με γέμισμα 8 έβγαινε 54×48, ωοειδές. Μετά τον κανόνα των
           1.279, που αλλιώς θα ξανάδινε το γέμισμα. */
        @media (max-width:768px){
          .pa-fab,.pa-fab-wrap[data-scrolled] .pa-fab{width:var(--fab-h);padding:0;justify-content:center}
          .pa-fab-live{left:32px;top:6px}
        }
        /* Τα στρογγυλά κουμπιά της γραμμής γραφής (φωτογραφία, φωνή, αποστολή):
           κλάση αντί για ενσωματωμένο style, ώστε να έχουν εστίαση πληκτρολογίου. */
        .pa-in-btn{width:42px;height:42px;flex-shrink:0;border-radius:999px;border:none;background:var(--bg-elevated);color:var(--text-secondary);cursor:pointer;display:flex;align-items:center;justify-content:center}
        .pa-in-btn:disabled{cursor:default}
        .pa-in-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
        .pa-send{color:var(--text-tertiary)}
        .pa-send[data-ready]{background:var(--accent);color:var(--accent-text)}
        /* ── ΤΟ ΦΥΛΛΟ ΟΛΗΣ ΤΗΣ ΟΘΟΝΗΣ ΣΤΟ ΤΗΛΕΦΩΝΟ (10/12/2026) ─────────────
           Μετά τον κανόνα των 768, ώστε να τον νικά. Ανεβαίνει από κάτω με
           καμπύλη ελατηρίου χωρίς υπέρβαση (δεν ανοίγει κενό στο κάτω άκρο).
           Το φόντο είναι πολύ απαλό φως από τον τόνο, πίσω από τη σφαίρα·
           καμία δέσμη λάμψης. Τα περιθώρια ασφαλείας του iPhone μπαίνουν στο
           ίδιο το φύλλο, άρα η γραμμή γραφής κάθεται πάνω από τη μπάρα αφής. */
        .pa-panel.pa-full{inset:0;width:auto;height:auto;max-width:none;border:none;border-radius:0;z-index:1300;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);background:var(--bg-surface);box-shadow:none;animation:pa-full-in .52s cubic-bezier(.32,.72,0,1)}
        /* Μία γραμμή για το «Από τα δεδομένα του λογαριασμού» στα 390 με
           στόχους αφής 44 (κριτική σχεδίασης): χωρίς την κουκκίδα και με
           πυκνότερα κενά η γραμμή κερδίζει 24 εικονοστοιχεία. */
        .pa-full .pa-head{touch-action:none;padding-top:20px;gap:8px}
        .pa-grip{position:absolute;top:7px;left:50%;width:36px;height:4px;margin-left:-18px;border-radius:2px;background:var(--border-strong)}
        .pa-full .pa-empty{flex:1 0 auto}
        .pa-full .pa-hello{flex:1;justify-content:center;gap:24px;padding:0 0 4vh}
        .pa-full .pa-msg{animation:pa-msg-in .36s ease-out backwards}
        @keyframes pa-full-in{from{transform:translateY(100%)}to{transform:none}}
        @keyframes pa-msg-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        /* ══ Η ΝΟΑ ΣΕ ΟΛΗ ΤΗΝ ΟΘΟΝΗ, MINIMAL (16/12/2026) ══════════════════════
           Όπως ένα καλό εργαλείο συνομιλίας: επίπεδη επιφάνεια, στήλη ανάγνωσης
           ως 760 στο κέντρο, ουδέτερη φούσκα ερώτησης, απάντηση ως κείμενο
           σελίδας, πεδίο γραφής καρφωμένο κάτω. Το μπλε μένει μόνο στην
           αποστολή. Το πλάγιο κενό max(16px, (100% − 760) / 2) κεντράρει τη στήλη· τα ποσοστά του padding μετριούνται στο πλάτος του πάνελ. */
        .pa-panel.pa-full{background:var(--bg-surface)}
        .pa-full .pa-head{gap:10px;padding:12px max(16px,calc((100% - 760px) / 2));background:var(--bg-surface);-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none}
        .pa-head-orb{display:inline-flex;flex:none}
        .pa-head-orb[data-away]{opacity:0}
        .pa-hero-orb{display:inline-flex;padding:0;border:none;background:none;border-radius:50%;cursor:default;transition:transform .25s cubic-bezier(.2,.8,.2,1)}
        button.pa-hero-orb{cursor:pointer}
        button.pa-hero-orb:hover{transform:scale(1.03)}
        button.pa-hero-orb:active{transform:scale(.97)}
        button.pa-hero-orb:focus-visible{outline:2px solid var(--accent);outline-offset:6px}
        button.pa-hero-orb:disabled{cursor:default;transform:none}
        .pa-head-line{color:var(--text-tertiary)}
        .pa-log{flex:1;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:22px;padding:20px 16px}
        .pa-full .pa-log{padding:24px max(16px,calc((100% - 760px) / 2)) 16px}
        .pa-full .pa-hello{flex:0 0 auto;gap:14px;padding:0 0 4px}
        .pa-hello-text{color:var(--text-primary);font-size:var(--fs-md);font-weight:600;letter-spacing:-.01em}
        .pa-full .pa-empty{justify-content:center}
        .pa-full .pa-chips{max-width:560px;margin:0 auto}
        .pa-msg{display:flex;flex-direction:column;gap:6px;align-items:flex-start;min-width:0}
        .pa-msg[data-role="user"]{align-items:flex-end}
        .pa-bubble{max-width:min(86%,560px);border-radius:18px;background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border-subtle)}
        .pa-answer{gap:10px;min-width:0}
        /* ── Η ΑΠΑΝΤΗΣΗ ΩΣ ΣΕΛΙΔΑ (16/12/2026) ─────────────────────────────
           Κενά της κλίμακας: 12 ανάμεσα σε παράγραφο, λίστα και πίνακα, 4 ανάμεσα
           στα σημεία. Παράγραφοι χωρίς ορφανές λέξεις, επικεφαλίδες ζυγισμένες.
           Πίνακας: κεφαλίδα κανονικά γράμματα 600 σε σβησμένο τόνο, ίδιο γέμισμα
           με τα κελιά, ποσά δεξιά με ισόπλατα ψηφία και χωρίς σπάσιμο, γραμμή
           συνόλου έντονη· πλατύς πίνακας κυλά μέσα στο δικό του κουτί. */
        .pa-answer-text{display:flex;flex-direction:column;gap:12px;min-width:0;font-family:'Inter',sans-serif;font-size:var(--fs-md);line-height:1.6;color:var(--text-primary);overflow-wrap:break-word}
        .pa-answer-text p{margin:0;white-space:pre-wrap;text-wrap:pretty}
        .pa-answer-text .pa-md-h{font-size:var(--fs-md);font-weight:600;line-height:1.4;text-wrap:balance;margin-top:4px}
        .pa-answer-text ul,.pa-answer-text ol{margin:0;padding-left:1.25em;display:flex;flex-direction:column;gap:4px}
        .pa-answer-text li{padding-left:2px;text-wrap:pretty}
        .pa-answer-text li::marker{color:var(--text-tertiary)}
        .pa-answer-text strong{font-weight:600;font-variant-numeric:tabular-nums}
        .pa-md-table{max-width:100%;overflow-x:auto;border:1px solid var(--border-subtle);border-radius:12px;-webkit-overflow-scrolling:touch}
        .pa-md-table table{width:100%;border-collapse:collapse;font-size:var(--fs-sm);line-height:1.4}
        .pa-md-table th,.pa-md-table td{height:40px;padding:8px 12px;text-align:left;vertical-align:middle;border-top:1px solid var(--border-subtle);font-weight:400}
        .pa-md-table thead th{border-top:none;font-weight:600;color:var(--text-secondary);background:var(--bg-elevated);text-transform:none;letter-spacing:0;white-space:nowrap}
        .pa-md-table tbody th{color:var(--text-primary)}
        .pa-md-table [data-align="right"]{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
        .pa-md-table tr[data-total] th,.pa-md-table tr[data-total] td{font-weight:600;background:var(--bg-elevated)}
        .pa-answer-tools{display:flex;gap:2px;margin-left:-8px}
        .pa-tool{width:32px;height:32px;display:grid;place-items:center;border:none;border-radius:8px;background:transparent;color:var(--text-tertiary);cursor:pointer}
        .pa-tool:hover{background:var(--bg-hover);color:var(--text-primary)}
        .pa-tool:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
        .pa-thinking{display:flex;align-items:center;gap:10px;font-family:'Inter',sans-serif;font-size:var(--fs-sm);color:var(--text-tertiary)}
        /* Οι πηγές: μικρές αριθμημένες ετικέτες, ουδέτερες, σε μία σειρά που αναδιπλώνεται. */
        .pa-src-row{list-style:none;margin:0;padding:0;max-width:100%;align-items:center;gap:6px}
        .pa-src-row li{display:flex;max-width:100%;min-width:0}
        .pa-src,.pa-src[data-kind="law"]{max-width:100%;min-width:0;gap:6px;min-height:28px;padding:3px 10px 3px 4px;border-radius:999px;border:1px solid var(--border-default);background:var(--bg-surface);color:var(--text-secondary);font-weight:500;text-decoration:none}
        a.pa-src,button.pa-src{cursor:pointer}
        a.pa-src:hover,button.pa-src:hover{background:var(--bg-hover);color:var(--text-primary)}
        .pa-src:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
        .pa-src-n{display:grid;place-items:center;flex:none;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:var(--bg-elevated);color:var(--text-primary);font-size:11px;font-weight:600;font-variant-numeric:tabular-nums}
        .pa-src-t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
        .pa-sheet-ico{background:var(--bg-elevated);color:var(--text-primary)}
        .pa-sheet-guide{align-self:center;font-family:'Inter',sans-serif;font-size:var(--fs-sm);color:var(--text-secondary);text-decoration:underline;text-underline-offset:3px}
        .pa-full .pa-sheet{left:max(16px,calc((100% - 760px) / 2));right:max(16px,calc((100% - 760px) / 2))}
        /* Το πεδίο γραφής: καρφωμένο κάτω, ήσυχα κουμπιά, μπλε μόνο η αποστολή. */
        .pa-compose{display:flex;align-items:center;gap:6px;padding:10px 14px}
        .pa-full .pa-compose{padding:8px max(16px,calc((100% - 760px) / 2)) 4px}
        .pa-input{flex:1;min-width:0;height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--border-control);background:var(--bg-base);color:var(--text-primary);font-family:'Inter',sans-serif;font-size:var(--fs-base);outline:none;transition:border-color .15s}
        .pa-input:focus,.pa-input:focus-visible{outline:none;border-color:var(--text-tertiary)}
        .pa-compose .pa-in-btn:not(.pa-send){width:36px;height:36px;background:transparent;color:var(--text-tertiary)}
        .pa-compose .pa-in-btn:not(.pa-send):hover{background:var(--bg-hover);color:var(--text-primary)}
        .pa-disclose{margin:2px 16px 8px;font-family:'Inter',sans-serif;font-size:11px;line-height:1.45;color:var(--text-tertiary);text-align:center;text-wrap:balance}
        .pa-full .pa-disclose{margin:2px max(16px,calc((100% - 760px) / 2)) 8px}
        .pa-quota{display:block}
        /* Στα 320 ο υπότιτλος έσπαγε σε δύο γραμμές: εκεί μένει μόνο το όνομα. */
        @media (max-width:359px){.pa-full .pa-head-line{display:none}}
        /* Στην επιφάνεια εργασίας το παράθυρο ανοίγει ήσυχα από το κουμπί κάτω δεξιά. */
        @media (min-width:769px){
          .pa-panel.pa-full{transform-origin:calc(100% - 60px) calc(100% - 40px);animation:pa-full-fade .24s cubic-bezier(.2,.8,.2,1)}
          .pa-full .pa-head{touch-action:auto;padding-top:12px}
        }
        @keyframes pa-full-fade{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:none}}
        /* ── Η ΦΩΝΗΤΙΚΗ ΟΘΟΝΗ, ΣΕ ΚΑΘΕ ΠΛΑΤΟΣ (assistant/NoaVoice.tsx) ──────── */
        .pa-voice{position:fixed;inset:0;z-index:1300;display:flex;flex-direction:column;align-items:center;padding:calc(24px + env(safe-area-inset-top)) 16px calc(32px + env(safe-area-inset-bottom));background:radial-gradient(90% 60% at 50% 42%,color-mix(in srgb,var(--accent) 8%,var(--bg-base)) 0%,var(--bg-base) 70%);animation:pa-fade-in .28s ease-out}
        .pa-voice:focus{outline:none}
        .pa-voice-stage{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px;width:100%;min-width:0}
        .pa-voice-orb{display:inline-flex;animation:pa-voice-orb-in .6s cubic-bezier(.32,.72,0,1)}
        .pa-voice-caption{margin:0;max-width:min(100%,560px);min-height:1.5em;max-height:min(40vh,12lh);overflow-y:auto;overscroll-behavior:contain;white-space:pre-line;text-wrap:pretty;overflow-wrap:break-word;font-family:'Inter',sans-serif;font-size:var(--fs-md);line-height:1.5;color:var(--text-secondary);text-align:center}
        .pa-voice-caption[data-muted]{color:var(--text-tertiary)}
        .pa-voice-caption[data-alert]{white-space:normal;text-wrap:balance;color:var(--text-primary);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
        .pa-voice-bar{display:flex;gap:40px}
        .pa-voice-confirm{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;max-width:min(100%,560px)}
        .pa-voice-confirm-what{margin:0;font-family:'Inter',sans-serif;font-size:var(--fs-base);line-height:1.5;color:var(--text-primary);text-align:center;overflow-wrap:anywhere}
        .pa-voice-confirm-row{display:flex;gap:12px;width:100%;justify-content:center}
        .pa-voice-choice{flex:1 1 0;max-width:200px;min-height:48px;padding:0 16px;border-radius:999px;border:1px solid var(--border-default);background:var(--bg-surface);color:var(--text-primary);font-family:'Inter',sans-serif;font-size:var(--fs-base);font-weight:600;cursor:pointer}
        .pa-voice-choice:hover{background:var(--bg-hover)}
        .pa-voice-choice[data-primary],.pa-voice-choice[data-primary]:hover{background:var(--accent);color:var(--accent-text);border-color:transparent}
        .pa-voice-choice:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
        .pa-voice-btn{width:64px;height:64px;border-radius:50%;border:1px solid var(--border-default);background:var(--bg-surface);color:var(--text-primary);display:grid;place-items:center;cursor:pointer;box-shadow:var(--highlight-inset),var(--elev-1);transition:background .15s,transform .12s}
        .pa-voice-btn:hover{background:var(--bg-hover)}
        .pa-voice-btn:active{transform:scale(.96)}
        .pa-voice-btn:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
        .pa-voice-btn[aria-pressed="true"]{background:var(--text-primary);color:var(--bg-surface);border-color:transparent}
        .pa-voice-end,.pa-voice-end:hover{background:var(--negative);color:var(--on-tone);border-color:transparent}
        @keyframes pa-fade-in{from{opacity:0}to{opacity:1}}
        @keyframes pa-voice-orb-in{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
        ${NOA_SNOW_CSS}
        @media (prefers-reduced-motion:reduce){
          .pa-fab,.pa-fab:hover{transition:none;transform:none}
          .pa-panel.pa-full,.pa-full .pa-msg,.pa-voice,.pa-voice-orb{animation:none}
          .pa-hero-orb,button.pa-hero-orb:hover,button.pa-hero-orb:active{transition:none;transform:none}
          .pa-voice-btn{transition:none}
          .pa-fab-wrap{transition:none}
          .pa-fab-live{animation:none}
          .pa-sheet{animation:none}
        }
      `}</style>
    </>
  );
}
