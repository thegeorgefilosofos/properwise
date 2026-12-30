// ═══════════════════════════════════════════════════════════════════════════
// ΚΑΘΕ ΓΡΑΜΜΗ ΜΕ ΤΗ ΒΑΣΗ ΚΑΙ ΤΗΝ ΠΗΓΗ ΤΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Η ανάλυση των εξόδων γράφει κάτω από κάθε ποσό από τι βγήκε και ποιο κείμενο
// το ορίζει, με σύνδεσμο στο ΦΕΚ. Ζει εδώ, χωρίς hooks, ώστε την ίδια ανάλυση
// να αποδίδουν και ο υπολογιστής και το λυμένο παράδειγμα της σελίδας.
//
// ΚΑΝΕΝΑ ΠΟΣΟΣΤΟ ΓΡΑΜΜΕΝΟ ΜΕ ΤΟ ΧΕΡΙ. Ο,τι γράφεται βγαίνει από τις σταθερές
// του lib/accounting/transfer.ts, τις ίδιες που υπολογίζουν (guard-tax-literals).
// ═══════════════════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';
import { fe, feWhole, fn, fpRate, grDate } from '@/lib/core/format';
import {
  TRANSFER_TAX_MAIN_RATE, MUNICIPAL_SURCHARGE_RATE, NEW_BUILD_VAT_RATE, SERVICES_VAT_RATE, NON_EU_BUYER_TRANSFER_TAX,
  CADASTRE_RATE, CADASTRE_BOOK_RATE, CADASTRE_FIXED, CADASTRE_FEK, NOTARY_FEE_BANDS, NOTARY_FEE_FIXED, NOTARY_FEK,
} from '@/lib/accounting/transfer';
import { regulated } from '@/lib/legal/validity';
import type { PurchaseLine, PurchaseResult, SourceKey } from '@/lib/tools/exodaAgoras';
import type { LedgerRow } from '../ToolParts';
import { LAW_5219_PDF, LAW_5144_PDF } from '../odigos/fek';

const SRC = { color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 2 } as const;

export const MAIN_PCT = fpRate(TRANSFER_TAX_MAIN_RATE * 100);
export const MUNICIPAL_PCT = fpRate(MUNICIPAL_SURCHARGE_RATE * 100);
export const VAT_PCT = fpRate(NEW_BUILD_VAT_RATE * 100);
export const SERVICES_VAT_PCT = fpRate(SERVICES_VAT_RATE * 100);
export const NON_EU_PCT = fpRate(NON_EU_BUYER_TRANSFER_TAX.mainRate * 100);
export const NON_EU_FROM = grDate(NON_EU_BUYER_TRANSFER_TAX.from);

/** Η πηγή του 15%, από το μητρώο ισχύος. */
export const NON_EU_SOURCE = regulated('transfer-tax').source;
const permille = (n: number) => `${fn(n * 1000)}‰`;
export const CADASTRE_PM = permille(CADASTRE_RATE);
export const CADASTRE_BOOK_PM = permille(CADASTRE_RATE + CADASTRE_BOOK_RATE);
export const NOTARY_TOP_PCT = fpRate(NOTARY_FEE_BANDS[0].rate * 100);
/** Το Κτηματολόγιο, για τα τέλη του: η αρχική σελίδα, όπως και στον οδηγό δανείου (LoanGuide). */
export const CADASTRE_HOME = 'https://www.ktimatologio.gr';

/** Η επίσημη πηγή κάθε είδους γραμμής, σε λέξεις και σύνδεσμο. */
export const SOURCES: Record<Exclude<SourceKey, 'user'>, { text: string; href: string }> = {
  transferTax: { text: 'ν. 5219/2025, άρθρα 25 και 27', href: LAW_5219_PDF },
  nonEuTransferTax: { text: 'ν.\u00a05355/2026, άρθρο\u00a016 (ΦΕΚ Α΄\u00a0188/2026)', href: NON_EU_SOURCE },
  newBuildVat: { text: 'Κώδικας ΦΠΑ, άρθρα 24 και 26', href: LAW_5144_PDF },
  servicesVat: { text: 'Κώδικας ΦΠΑ, άρθρο 26', href: LAW_5144_PDF },
  cadastre: { text: 'ΚΥΑ 2/2026, άρθρο 3 (ΦΕΚ Β΄\u00a064/13.01.2026)', href: CADASTRE_FEK },
  notaryScale: { text: 'ΚΥΑ 111376/2011 (ΦΕΚ Β΄\u00a013/2012), όπως την άλλαξε η ΚΥΑ 72386/2015 (ΦΕΚ Β΄\u00a02170/2015)', href: NOTARY_FEK },
};

const LABEL: Record<PurchaseLine['key'], string> = {
  transferTax: 'Φόρος μεταβίβασης',
  vat: `ΦΠΑ νεόδμητου ${VAT_PCT}`,
  cadastre: 'Τέλη Κτηματολογίου',
  agent: 'Μεσιτική αμοιβή',
  notary: 'Συμβολαιογράφος',
  lawyer: 'Δικηγόρος',
  other: 'Λοιπά έξοδα',
};

/** Τα ονόματα όσων δεν συμπληρώθηκαν, για την πρόταση «δεν περιλαμβάνονται». */
const MISSING_NAME: Record<PurchaseResult['missing'][number], string> = {
  agent: 'η μεσιτική αμοιβή', lawyer: 'η αμοιβή του δικηγόρου',
};

/** «α, β και γ», χωρίς κόμμα πριν από το «και». */
export function listGr(items: readonly string[]): string {
  return items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} και ${items[items.length - 1]}`;
}

/** Η πρόταση για όσα έμειναν μηδέν, ή `null` όταν συμπληρώθηκαν όλα. */
export function missingSentence(r: PurchaseResult): string | null {
  if (!r.missing.length) return null;
  const names = listGr(r.missing.map(m => MISSING_NAME[m]));
  const verb = r.missing.length === 1 ? 'Δεν περιλαμβάνεται' : 'Δεν περιλαμβάνονται';
  return `${verb} ${names}: τα ποσά των προσφορών μπαίνουν στο σύνολο μόλις συμπληρωθούν.`;
}

function Source({ k }: { k: SourceKey }) {
  if (k === 'user') return <>Όπως το έγραψες.</>;
  const s = SOURCES[k];
  return <>Πηγή: <a href={s.href} target="_blank" rel="noopener noreferrer" className="lp-link" style={SRC}>{s.text}</a>.</>;
}

/** Από τι βγήκε το ποσό της γραμμής, με τους αριθμούς της. */
function basis(l: PurchaseLine, r: PurchaseResult, agentPct: number): ReactNode {
  switch (l.key) {
    case 'transferTax':
      if (r.nonEuRate) return <>
        {NON_EU_PCT} επί {fe(r.taxBase)}, της μεγαλύτερης από τίμημα και αντικειμενική, συν {MUNICIPAL_PCT} του
        φόρου υπέρ των Δήμων: αγοραστής φορολογικός κάτοικος εκτός ΕΕ/ΕΟΧ, οριστικό συμβόλαιο από {NON_EU_FROM}.
        Ο φόρος υπέρ των Δήμων επιβάλλεται σε κάθε φόρο μεταβίβασης του άρθρου 27 (παρ. 5).{' '}
      </>;
      return <>
        {MAIN_PCT} επί {fe(r.taxBase)}, της μεγαλύτερης από τίμημα και αντικειμενική
        {r.exemption > 0 ? <>, μετά την απαλλαγή πρώτης κατοικίας έως {feWhole(r.exemption)} (άρθρο 41)</> : null},
        {' '}συν {MUNICIPAL_PCT} του φόρου υπέρ των Δήμων.{' '}
      </>;
    case 'vat':
      return <>{VAT_PCT} επί του τιμήματος {fe(r.price)}, αντί για φόρο μεταβίβασης.{' '}</>;
    case 'cadastre':
      if (l.source === 'user') return null;
      return <>{r.cadastreOperates ? CADASTRE_BOOK_PM : CADASTRE_PM} επί {fe(r.taxBase)} και {fe(CADASTRE_FIXED)} πάγια, σε περιοχή όπου {r.cadastreOperates ? 'λειτουργεί Κτηματολόγιο' : 'λειτουργεί ακόμη υποθηκοφυλακείο'}.{' '}</>;
    case 'agent':
      return <>{fpRate(agentPct)} του τιμήματος, {fe(l.net ?? 0)}, συν ΦΠΑ {SERVICES_VAT_PCT}. Το ποσοστό είναι συμφωνία με τον μεσίτη.{' '}</>;
    case 'notary':
      if (l.source === 'notaryScale') return <>
        {fe(l.net ?? 0)} χωρίς ΦΠΑ: {fe(NOTARY_FEE_FIXED)} πάγια και ποσοστό που μικραίνει όσο ανεβαίνει η αξία, {NOTARY_TOP_PCT} για τις
        πρώτες {feWhole(NOTARY_FEE_BANDS[0].upTo)}. Συν ΦΠΑ {SERVICES_VAT_PCT}. Τα επιπλέον φύλλα και τα αντίγραφα χρεώνονται χωριστά: ζήτησε προσφορά.{' '}
      </>;
      return <>{fe(l.net ?? 0)} χωρίς ΦΠΑ, όπως στην προσφορά, συν ΦΠΑ {SERVICES_VAT_PCT}.{' '}</>;
    case 'lawyer':
      return <>{fe(l.net ?? 0)} χωρίς ΦΠΑ, όπως στην προσφορά, συν ΦΠΑ {SERVICES_VAT_PCT}.{' '}</>;
    case 'other':
      return null;
  }
}

/** Οι γραμμές της ανάλυσης, με το σύνολο στο τέλος. */
export function ledgerRows(r: PurchaseResult, agentPct: number): LedgerRow[] {
  return [
    ...r.lines.map(l => ({
      k: LABEL[l.key], v: fe(l.amount),
      sub: <>{basis(l, r, agentPct)}<Source k={l.source}/></>,
    })),
    { k: 'Σύνολο εξόδων αγοράς', v: fe(r.total), kind: 'total' as const },
  ];
}
