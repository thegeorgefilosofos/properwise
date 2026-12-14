'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΓΛΩΣΣΑΡΙΟ ΤΗΣ ΑΠΟΔΟΣΗΣ ΣΤΗ ΓΛΩΣΣΑ ΤΗΣ ΟΘΟΝΗΣ (φάση 12)
// ─────────────────────────────────────────────────────────────────────────
// Στα αγγλικά οι όροι χωρίς αριθμούς νόμου έχουν αγγλικό ορισμό (λεξικό
// «returns»). Όσοι κουβαλούν συντελεστές, ποσά ή προθεσμίες από τον νόμο μένουν
// ελληνικοί και το `TermInfo` τους σημειώνει `lang="el"`. Στα ελληνικά, το ίδιο
// GLOSSARY όπως πριν.
// ═══════════════════════════════════════════════════════════════════════════
import { useMemo } from 'react';
import { useAppEn } from '@/lib/i18n/appEn';
import { GLOSSARY } from '@/lib/market/glossary';

export function useGlossary(): Record<string, string> {
  const RO = useAppEn('returns');
  return useMemo(() => (RO ? { ...GLOSSARY, ...RO.glossary } : GLOSSARY), [RO]);
}
