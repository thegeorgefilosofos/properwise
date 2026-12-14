'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΤΗΛΕΦΩΝΟ ΜΕ ΚΑΤΩ ΜΠΑΡΑ, ΩΣ ΤΑ 768
// ─────────────────────────────────────────────────────────────────────────
// Απόφαση ιδιοκτήτη 11/12/2026: στο τηλέφωνο η Νόα δεν αιωρείται. Ζει στο
// «Μενού» της κάτω μπάρας και στο ⌘K. Το όριο είναι το ίδιο με εκείνο που
// δείχνει την κάτω μπάρα στο globals.css. Ίδιο σχήμα με το `useNarrow`.
// ═══════════════════════════════════════════════════════════════════════════
import { useSyncExternalStore } from 'react';

const QUERY = '(max-width: 768px)';

let mql: MediaQueryList | null = null;
const query = (): MediaQueryList | null => {
  if (typeof window === 'undefined' || !window.matchMedia) return null;
  if (!mql) mql = window.matchMedia(QUERY);
  return mql;
};

const subscribe = (onChange: () => void): (() => void) => {
  const mq = query();
  if (!mq) return () => {};
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
};

const getSnapshot = () => query()?.matches ?? false;
const getServerSnapshot = () => false;

export function usePhoneNav(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
