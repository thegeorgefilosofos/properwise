'use client'
// ΕΙΝΑΙ MODULE ΠΕΛΑΤΗ ΚΑΙ ΤΩΡΑ ΤΟ ΛΕΕΙ. Εξάγει ΜΟΝΟ hooks: τρέχει
// αποκλειστικά σε component πελάτη και όλοι οι καταναλωτές του δηλώνουν ήδη
// 'use client'. Χωρίς τη δήλωση, ο `check-server-imports` το έβλεπε ως Server
// Component που διαβάζει τιμή από module πελάτη (το `useLoad`) — εύρημα
// σωστό στη μορφή του, γιατί ένα module χωρίς τη δήλωση ΜΠΟΡΕΙ να αποδοθεί
// στον διακομιστή, όπου η τιμή θα ερχόταν undefined.
// app/dashboard/components/useAppPreferences.ts
// Single source of truth για τις προτιμήσεις & δυνατότητες της εφαρμογής.
// Αποθηκεύονται στα μεταδεδομένα του λογαριασμού (user_metadata.app_prefs).

import { useState, useCallback, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
// Οι ρυθμίσεις ανά ενότητα έχουν ένα σπίτι: lib/data/settings.
import * as settings from '@/lib/data/settings';
import { useLoad } from '@/app/hooks/useLoad';

// ═══════════════════════════════════════════════════════════════════════════
// ΕΞΙ ΑΠΟ ΤΙΣ ΟΚΤΩ ΠΡΟΤΙΜΗΣΕΙΣ ΔΕΝ ΕΚΑΝΑΝ ΤΙΠΟΤΑ.
// ─────────────────────────────────────────────────────────────────────────
// Μετρημένο: `deadlineAlerts`, `autoSuggestCategory`, `compactView`,
// `showSmartTips`, `rememberAcrossProperties` είχαν ΜΗΔΕΝ αναγνώστες σε όλο το
// app — και μηδέν διακόπτες στις Ρυθμίσεις. Δηλαδή ούτε ρυθμίζονταν ούτε
// ίσχυαν: ήταν κλειδιά που ταξίδευαν σε JSON, τύπο και προεπιλογές και
// διαβάζονταν ως «κανόνες της εφαρμογής» χωρίς να είναι.
//
// Η ΕΚΤΗ ΗΤΑΝ ΧΕΙΡΟΤΕΡΗ. Το `liveNotifications` έκρυβε ΟΛΟΚΛΗΡΗ την ατζέντα
// («τι χρειάζεται τώρα» — την κύρια λίστα της Επισκόπησης) πίσω από συνθήκη
// που κανένας διακόπτης δεν μπορούσε να αλλάξει. Μια σημαία μόνιμα `true`
// είναι νεκρή διακλάδωση με ρίσκο: αρκεί μια αποτυχία φόρτωσης προτιμήσεων για
// να εξαφανιστεί το κύριο περιεχόμενο της αρχικής οθόνης.
//
// Μένουν οι δύο που ΙΣΧΥΟΥΝ: ο ορίζοντας της ατζέντας (ρυθμίζεται και
// διαβάζεται) και η επιβεβαίωση πριν τη διαγραφή (δύο πραγματικοί αναγνώστες
// στο Αρχείο). Τα παλιά κλειδιά μένουν αβλαβή μέσα σε ήδη αποθηκευμένα JSON:
// κανείς δεν τα διαβάζει πια, οπότε δεν χρειάζεται μετανάστευση.
// ═══════════════════════════════════════════════════════════════════════════
export interface AppPreferences {
  /**
   * Πόσο μακριά μπροστά δείχνει η αρχική οθόνη, σε ημέρες.
   *
   * Η λίστα «Τι χρειάζεται τώρα» γέμιζε με δόσεις ΕΝΦΙΑ του επόμενου
   * καλοκαιριού (222 ημέρες) και έσπρωχνε κάτω το εκπρόθεσμο. Το όριο δεν
   * μπορεί όμως να είναι ίδιο για όλους: άλλο ρυθμό έχει ο ιδιοκτήτης ενός
   * διαμερίσματος και άλλο το γραφείο με δεκαπέντε. Ρυθμίζεται.
   * Το ΕΚΠΡΟΘΕΣΜΟ δεν κρύβεται ποτέ, με καμία τιμή.
   */
  agendaHorizonDays: 30 | 60 | 90 | 180 | 365;
  /** Επιβεβαίωση πριν τη διαγραφή αρχείου (Αρχείο ακινήτου). */
  confirmBeforeDelete: boolean;
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  agendaHorizonDays: 90,
  confirmBeforeDelete: true,
};

export const APP_PREFERENCES_SECTION = 'app_preferences';

// ═══ ΟΙ ΠΡΟΤΙΜΗΣΕΙΣ ΕΙΝΑΙ ΤΟΥ ΛΟΓΑΡΙΑΣΜΟΥ, ΟΧΙ ΤΟΥ ΑΚΙΝΗΤΟΥ (10/12/2026) ══════
// Ζούσαν στο `bills_settings` ανά ακίνητο. Ο ιδιοκτήτης με τρία ακίνητα
// άλλαζε τον ορίζοντα της ατζέντας στο πρώτο και στο δεύτερο έβλεπε πάλι 90
// ημέρες· ο λογαριασμός χωρίς ακίνητο δεν μπορούσε να τις ρυθμίσει καθόλου.
// Τώρα ζουν στα μεταδεδομένα του χρήστη (`user_metadata.app_prefs`), χωρίς νέο
// πίνακα και χωρίς μετανάστευση.
//
// Η ΠΑΛΙΑ ΤΙΜΗ ΔΕΝ ΧΑΝΕΤΑΙ. Στην πρώτη ανάγνωση χωρίς προτιμήσεις λογαριασμού
// διαβάζεται η ενότητα του ακινήτου που είναι ανοιχτό και γράφεται στον
// λογαριασμό· από εκεί και πέρα διαβάζεται μόνο ο λογαριασμός. Η γραμμή του
// ακινήτου μένει όπως ήταν και δεν τη διαβάζει κανείς άλλος.
export const ACCOUNT_PREFS_KEY = 'app_prefs';

type Client = ReturnType<typeof createClient>;
type Listener = (p: AppPreferences) => void;

/** Μία ανάγνωση ανά φόρτωση της σελίδας· η αποθήκευση την ενημερώνει. */
let cached: AppPreferences | null = null;
let inflight: Promise<AppPreferences> | null = null;
// ΜΕΤΡΗΤΗΣ ΕΚΔΟΣΗΣ. Ανεβαίνει με κάθε αποθήκευση και κάθε αποσύνδεση: μια
// ανάγνωση που ξεκίνησε πριν δεν γράφει ούτε την κρυφή μνήμη ούτε τον
// λογαριασμό (appPrefsRace.test.ts).
let version = 0;
let watching = false;
const listeners = new Set<Listener>();
// Η ΤΕΛΕΥΤΑΙΑ ΤΙΜΗ ΠΟΥ ΞΕΡΟΥΜΕ ΟΤΙ ΕΙΝΑΙ ΣΤΟΝ ΛΟΓΑΡΙΑΣΜΟ: εκεί γυρίζουν κρυφή
// μνήμη και ακροατές όταν μια εγγραφή αποτύχει (αξιολόγηση #746, 11/12/2026).
let persisted: AppPreferences | null = null;
// ΜΙΑ ΕΓΓΡΑΦΗ ΤΗ ΦΟΡΑ. Αποθηκεύσεις και μεταφορά από το ακίνητο περνούν από την
// ίδια ουρά: η σειρά άφιξης στον λογαριασμό είναι η σειρά της ουράς, οπότε μια
// παλιότερη εγγραφή δεν προσπερνά ποτέ νεότερη στο δίκτυο.
let chain: Promise<unknown> = Promise.resolve();
const enqueue = <T>(job: () => Promise<T>): Promise<T> => {
  const run = chain.then(job, job);
  chain = run.catch(() => undefined);
  return run;
};
const notify = (p: AppPreferences) => listeners.forEach(l => l(p));

/** Ακροατής των αλλαγών· επιστρέφει την αποσύνδεσή του. */
export function onAccountPrefs(l: Listener): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

const clean = (raw: unknown): Partial<AppPreferences> => {
  if (!raw || typeof raw !== 'object') return {};
  const r = raw as Record<string, unknown>;
  const out: Partial<AppPreferences> = {};
  if ([30, 60, 90, 180, 365].includes(Number(r.agendaHorizonDays))) out.agendaHorizonDays = Number(r.agendaHorizonDays) as AppPreferences['agendaHorizonDays'];
  if (typeof r.confirmBeforeDelete === 'boolean') out.confirmBeforeDelete = r.confirmBeforeDelete;
  return out;
};

/** Αδειάζει την κρυφή μνήμη (αποσύνδεση, αλλαγή λογαριασμού). */
export function resetAccountPrefs(): void { cached = null; persisted = null; inflight = null; version++; }

/** Οι προτιμήσεις του λογαριασμού, με την τιμή του ακινήτου ως εφεδρεία μία φορά. */
export async function readAccountPrefs(supabase: Client, propertyId: string | null, userId?: string): Promise<AppPreferences> {
  if (!watching) {
    watching = true;
    try { supabase.auth.onAuthStateChange(e => { if (e === 'SIGNED_OUT') resetAccountPrefs(); }); } catch { /* χωρίς συνδρομή, μένει η ρητή επαναφορά */ }
  }
  if (cached) return cached;
  if (inflight) return inflight;
  const started = version;
  const run = (async () => {
    const { data, error } = await supabase.auth.getUser();
    // Χωρίς λογαριασμό δεν γράφεται τίποτα και δεν κρατιέται τίποτα: οι
    // προεπιλογές ισχύουν ως την επόμενη ανάγνωση, που ξαναρωτά.
    if (error) throw error;
    const meta = data.user?.user_metadata?.[ACCOUNT_PREFS_KEY];
    if (meta && typeof meta === 'object') return { ...DEFAULT_PREFERENCES, ...clean(meta) };
    // Πρώτη φορά: η τιμή του ακινήτου γίνεται τιμή του λογαριασμού. Η εγγραφή
    // μπαίνει στην ουρά και ξαναρωτά την έκδοση όταν έρθει η σειρά της: αν στο
    // μεταξύ αποθηκεύτηκε κάτι, εκείνο κερδίζει και η μεταφορά δεν γράφεται.
    const old = propertyId ? await settings.section<Partial<AppPreferences>>(supabase, propertyId, APP_PREFERENCES_SECTION, userId) : null;
    const next = { ...DEFAULT_PREFERENCES, ...clean(old) };
    if (old && data.user) {
      await enqueue(async () => {
        if (version !== started) return;
        const { error: e } = await supabase.auth.updateUser({ data: { [ACCOUNT_PREFS_KEY]: next } });
        if (!e && version === started) persisted = next;
      });
    }
    return next;
  })();
  inflight = run;
  try {
    const got = await run;
    // Νεότερη αποθήκευση ή αποσύνδεση στο μεταξύ: κερδίζει εκείνη.
    if (version !== started) return cached ?? got;
    cached = got;
    persisted ??= got;
    return got;
  } catch { return cached ?? DEFAULT_PREFERENCES; }
  finally { if (inflight === run) inflight = null; }
}

/** Γράφει τις προτιμήσεις στον λογαριασμό και ενημερώνει όσους τις διαβάζουν. */
export async function saveAccountPrefs(supabase: Client, next: AppPreferences): Promise<boolean> {
  const mine = ++version;
  cached = next;
  notify(next);
  const wrote = await enqueue(async () => {
    // Νεότερη αποθήκευση περιμένει πίσω: γράφει εκείνη την πλήρη τιμή της.
    if (version !== mine) return true;
    try {
      const { error } = await supabase.auth.updateUser({ data: { [ACCOUNT_PREFS_KEY]: next } });
      if (error) return false;
      persisted = next;
      return true;
    } catch { return false; }
  });
  // ΑΠΟΤΥΧΙΑ: πίσω στην τελευταία γραμμένη τιμή, εκτός αν νεότερη αποθήκευση
  // έχει ήδη πάρει τη θέση της (η δική της έκβαση αποφασίζει).
  if (!wrote && version === mine) {
    const back = persisted ?? DEFAULT_PREFERENCES;
    cached = back;
    notify(back);
  }
  return wrote;
}

export function useAppPreferences(propertyId: string | null): { prefs: AppPreferences; loading: boolean } {
  const supabase = createClient();
  const [prefs, setPrefs] = useState<AppPreferences>(cached ?? DEFAULT_PREFERENCES);
  // Ο ΔΕΙΚΤΗΣ ΦΟΡΤΩΣΗΣ ΕΙΝΑΙ ΕΡΩΤΗΣΗ, ΟΧΙ ΞΕΧΩΡΙΣΤΗ ΚΑΤΑΣΤΑΣΗ: «διάβασα ήδη;».
  const [loaded, setLoaded] = useState(cached != null);

  const load = useCallback(async () => {
    const p = await readAccountPrefs(supabase, propertyId);
    setPrefs(p);
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  useLoad(load);
  useEffect(() => onAccountPrefs(p => setPrefs(p)), []);

  return { prefs, loading: !loaded };
}
