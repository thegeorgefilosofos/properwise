'use client';

// ═══════════════════════════════════════════════════════════════════════════
// useBillingWords — η κατάσταση της χρέωσης, στις λέξεις των Ορων
// ─────────────────────────────────────────────────────────────────────────
// Οι λέξεις γράφονται μία φορά στο lib/legal/billingWords.ts και διαβάζονται
// στον διακομιστή (app/api/billing/words). Εδώ μόνο φτάνουν στην οθόνη.
//
// ΜΙΑ ΕΡΩΤΗΣΗ ΑΝΑ ΦΟΡΤΩΣΗ ΣΕΛΙΔΑΣ. Η απάντηση αλλάζει μόνο με νέα διάταξη
// του διακομιστή, οπότε κρατιέται στη μνήμη της σελίδας· μια αποτυχία δεν
// κρατιέται, ώστε η επόμενη οθόνη να ξαναρωτήσει.
//
// `null` σημαίνει «δεν ξέρουμε». Καμία οθόνη δεν μαντεύει στη θέση του
// διακομιστή: χωρίς απάντηση, δεν λέγεται τίποτα για τη χρέωση.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import type { BILLING_SCREENS_EN, NEXT_PROPERTY_WORDS, SUBSCRIPTION_CHARGE_WORDS, FIRM_REWARD_PROGRESS } from '@/lib/legal/billingWords';

export interface ClientBillingWords {
  live: boolean;
  afterTrialShort: string;
  partnerTarget: string | null;
  /** Η έκπτωση του φίλου στην πρόσκληση· `null` όσο το ταμείο είναι κλειστό. */
  friend?: { short: string | null };
  /** Πακέτο και όρια δοκιμής της πρόσκλησης πελατών (BulkInvite). */
  inviteAccess?: string;
  /** Η άρνηση `plan_required` της ίδιας πρόσκλησης. */
  invitePlanRefusal?: string;
  /** Η πρόοδος του λογιστικού γραφείου προς την ανταμοιβή (FirmReward). */
  firmReward?: { [K in keyof typeof FIRM_REWARD_PROGRESS]: string };
  /**
   * Η φράση της τιμής στο έτοιμο μήνυμα του λογιστή προς τον πελάτη
   * (ClientLink, `OWNER_INVITE_FREE`). Ελληνική και στις δύο γλώσσες: το
   * μήνυμα το διαβάζει ο πελάτης. `null` όταν το δωρεάν πακέτο αποκτήσει τιμή.
   */
  ownerInviteFree?: string | null;
  /**
   * Η κάρτα της συνδρομής σε αποτυχημένη πληρωμή και μετά από επιστροφή ή
   * αμφισβήτηση. Το `{date}` το συμπληρώνει η οθόνη.
   */
  subscriptionNotices?: { pastDue: string; pastDueOver: string; refund: string; dispute: string };
  /** Από ποιο πακέτο ανοίγει η Προστασία ιδιοκτήτη. */
  prostasiaAccess?: string;
  mydataAccess?: string;
  /** «Δοκιμή · {n} ημέρες»: η γραμμή της λίστας «Από πού ξεκινάς». */
  trialLine?: { one: string; many: string };
  /** Οι οθόνες της χρέωσης στα αγγλικά (μόνο με `?lang=en`). */
  screens?: typeof BILLING_SCREENS_EN;
  /** Η κάρτα της συνδρομής στα ελληνικά: πότε και πόσο χρεώνεσαι, το κουμπί της κάρτας. */
  chargeWords?: typeof SUBSCRIPTION_CHARGE_WORDS;
  /** Η γραμμή της κάρτας πακέτου: με ανοιχτό ταμείο και χρέωση ανά ακίνητο, πότε
   *  χρεώνονται τα επιπλέον (PER_PROPERTY_CHARGE)· χωρίς ταμείο, η ειδοποίηση του
   *  NOT_LIVE· αλλιώς `null`. */
  chargeNote?: string | null;
  /** Το δεύτερο ακίνητο σε ένα βήμα (UpgradeModal). */
  nextProperty?: Record<keyof typeof NEXT_PROPERTY_WORDS, string>;
}

/** Γεμίζει τα `{…}` μιας φράσης του billingWords με τιμές από τον κώδικα. */
export const fillWords = (s: string, v: Record<string, string | number>): string =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));

let pending: Promise<ClientBillingWords | null> | null = null;

/** Οι λέξεις εκτός απόδοσης, για μήνυμα που γράφεται τη στιγμή μιας ενέργειας. */
export function loadBillingWords(): Promise<ClientBillingWords | null> {
  if (!pending) {
    // Η εφαρμογή στα αγγλικά ζητά τα αγγλικά δίδυμα εκεί που υπάρχουν (lib/legal/billingWords.ts).
    const en = typeof document !== 'undefined' && document.documentElement.lang === 'en'
    pending = fetch(en ? '/api/billing/words?lang=en' : '/api/billing/words')
      .then(r => (r.ok ? (r.json() as Promise<ClientBillingWords>) : null))
      .catch(() => null)
      .then(w => {
        if (!w || typeof w.live !== 'boolean') { pending = null; return null; }
        return w;
      });
  }
  return pending;
}

export function useBillingWords(): ClientBillingWords | null {
  const [words, setWords] = useState<ClientBillingWords | null>(null);
  useEffect(() => {
    let alive = true;
    loadBillingWords().then(w => { if (alive) setWords(w); });
    return () => { alive = false; };
  }, []);
  return words;
}
