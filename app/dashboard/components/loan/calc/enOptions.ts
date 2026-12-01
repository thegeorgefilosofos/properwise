'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΕΠΙΛΟΓΕΣ ΤΟΥ ΥΠΟΛΟΓΙΣΤΗ ΣΤΑ ΑΓΓΛΙΚΑ (φάση 10)
// ─────────────────────────────────────────────────────────────────────────
// Οι λίστες του model.ts μένουν όπως είναι (τιμές και ελληνικές ετικέτες). Εδώ
// μόνο αλλάζουν ετικέτα και περιγραφή στα αγγλικά, με το ίδιο κλειδί (`value`).
// Οι αριθμοί (επιτόκια, όρια, ποσοστά) βγαίνουν από τα ίδια δεδομένα, όχι από
// κείμενο. Στα ελληνικά επιστρέφονται οι ίδιες λίστες, αναλλοίωτες.
// ═══════════════════════════════════════════════════════════════════════════
import { useMemo } from 'react';
import { useAppEn } from '@/lib/i18n/appEn';
import { fp, feWhole } from '@/lib/core/format';
import { firstHomeExemption } from '@/lib/accounting/transfer';
import { MONTH_MEAN } from '@/lib/market/ecb';
import { LOAN_TYPES, BORROWER_PROFILES, type LoanType, type BorrowerType } from '../../TabLoanData';
import {
  PROP_TYPE_OPTIONS, AREA_OPTIONS, RATE_TYPE_OPTIONS, FIXED_PERIOD_OPTIONS, MARITAL_OPTIONS,
  CHILDREN_OPTIONS, LOAN_TYPE_OPTIONS, BORROWER_OPTIONS,
} from './model';
import type { LoanEn } from '@/lib/i18n/en/app/loan';
import { FALLBACK_AS_OF, type LiveMarketRates, type RateNote } from '@/app/hooks/useMarketData';
import type { MarketKey } from '@/lib/market/ecb';

type Opt = { value: string; label: string; description?: string };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Οι λίστες στα αγγλικά. Καθαρή συνάρτηση, για τη δοκιμή. */
export function loanOptionsEn(L: LoanEn) {
  const pair = (list: readonly Opt[], map: Record<string, readonly [string, string]>) =>
    list.map(o => (map[o.value] ? { ...o, label: map[o.value][0], description: map[o.value][1] } : o));
  return {
    propTypes: pair(PROP_TYPE_OPTIONS, L.propTypes),
    areas: pair(AREA_OPTIONS, L.areas),
    rateTypes: RATE_TYPE_OPTIONS.map(o => ({ ...o, label: L.rateTypes[o.value], description: L.rateTypeDesc[o.value] })),
    fixedPeriods: FIXED_PERIOD_OPTIONS.map(o => ({ ...o, label: L.periodYears(o.value), description: L.periodDesc[o.value] ?? '' })),
    marital: MARITAL_OPTIONS.map(o => ({ ...o, label: L.marital[o.value], description: L.maritalLimit(feWhole(firstHomeExemption({ married: o.value === 'married' }))) })),
    children: CHILDREN_OPTIONS.map(o => ({ ...o, label: L.children(Number(o.value)) })),
    loanTypes: LOAN_TYPE_OPTIONS.map(o => {
      const t = LOAN_TYPES[o.value as LoanType];
      return { ...o, label: L.loanTypes[o.value] ?? o.label, description: L.loanTypeDesc(fp(t.rate_from), fp(t.rate_to), fp(t.typical_ltv)) };
    }),
    borrowers: BORROWER_OPTIONS.map(o => {
      const b = L.borrowers[o.value];
      const ratio = fp(BORROWER_PROFILES[o.value as BorrowerType].income_ratio * 100);
      return b ? { ...o, label: b[0], description: b[1].replace('{0}', ratio) } : o;
    }),
  };
}

/** Οι λίστες της γλώσσας της οθόνης. */
export function useLoanOptions() {
  const L = useAppEn('loan');
  return useMemo(() => (L ? loanOptionsEn(L) : {
    propTypes: PROP_TYPE_OPTIONS, areas: AREA_OPTIONS, rateTypes: RATE_TYPE_OPTIONS, fixedPeriods: FIXED_PERIOD_OPTIONS,
    marital: MARITAL_OPTIONS, children: CHILDREN_OPTIONS, loanTypes: LOAN_TYPE_OPTIONS, borrowers: BORROWER_OPTIONS,
  }), [L]);
}

/** «average of September 2026» για μέσο όρο μήνα, αλλιώς η ημερομηνία της τιμής. */
export function euriborPeriodEn(L: LoanEn, asOf: string, basis: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(asOf || '');
  if (!m) return asOf || '';
  return basis === MONTH_MEAN ? L.monthMean(MONTHS[Number(m[2]) - 1], m[1]) : `${m[3]}/${m[2]}/${m[1]}`;
}

/** Η λεζάντα δίπλα σε κάθε τιμή της λωρίδας (rateNote), στα αγγλικά: οι ίδιοι τρεις κλάδοι. */
export function rateNoteEn(L: LoanEn, market: LiveMarketRates, key: MarketKey): RateNote | null {
  if (market.isLoading) return null;
  if (!market.live) return { text: L.fallbackNote(euriborPeriodEn(L, FALLBACK_AS_OF.slice(0, 10), MONTH_MEAN)), title: L.fallbackTitle, dotted: true };
  const p = market.provenance[key];
  if (!p) return null;
  const stale = market.stale.includes(key);
  return { text: euriborPeriodEn(L, p.asOf, p.basis), title: `${L.source} ${p.source}${stale ? L.notRefreshed : ''}`, dotted: stale };
}
