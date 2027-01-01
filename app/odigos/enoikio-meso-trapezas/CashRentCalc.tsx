'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΣΤΟ ΧΕΡΙ Ή ΣΤΗΝ ΤΡΑΠΕΖΑ;»: ΤΙ ΧΑΝΟΥΝ ΚΑΙ ΟΙ ΔΥΟ, ΜΕ ΤΟ ΔΙΚΟ ΣΟΥ ΕΝΟΙΚΙΟ
// ─────────────────────────────────────────────────────────────────────────
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ (01/01/2027, αίτημα ιδιοκτήτη). Ο οδηγός έλεγε το κόστος για 700€.
// Όποιος έρχεται από το βίντεο θέλει το δικό του ποσό. Ο υπολογιστής φόρου ενοικίων
// δείχνει μόνο την πλευρά του ιδιοκτήτη.
//
// Τα ποσά: lib/tools/cashRent.ts. Τίποτα δεν στέλνεται πουθενά. Ο αγγλικός οδηγός
// δείχνει το ίδιο (`lang="en"`), με το `WORDS.en`, χωρίς αγγλικό λεξικό στα ελληνικά.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useState } from 'react';
import { T } from '@/components/tokens';
import LiveResult from '@/components/LiveResult';
import { ToolFields, ToolHero, ToolLedger, ToolNumField, ToolSeg } from '@/app/ToolParts';
import { ToolClampNote } from '@/app/ToolNotes';
import { amountNote } from '@/lib/tools/inputCheck';
import { cashRentLoss } from '@/lib/tools/cashRent';
import { parseAmount } from '@/lib/core/greek';
import { fmtFor } from '@/lib/core/format';

const WORDS = {
  el: {
    title: 'Στο χέρι ή στην τράπεζα;',
    rent: 'Μηνιαίο ενοίκιο', pay: 'Πληρωμή ενοικίου', cash: 'Στο χέρι', bank: 'Στην τράπεζα',
    rebate: 'Ο ενοικιαστής δικαιούται επιστροφή ενοικίου', yes: 'Ναι', no: 'Όχι',
    lost: 'Χάνονται τον χρόνο', saved: 'Γλιτώνουν μαζί',
    tenant: 'Ο ενοικιαστής', tenantSub: 'Η επιστροφή ενοικίου', owner: 'Ο ιδιοκτήτης', ownerSub: 'Ο παραπάνω φόρος',
    tenantSaves: 'Γλιτώνει ο ενοικιαστής', ownerSaves: 'Γλιτώνει ο ιδιοκτήτης',
    note: 'Για έναν ολόκληρο χρόνο με τον νέο κανόνα. Ο ιδιοκτήτης έχει μόνο αυτό το εισόδημα από ακίνητα και ο ενοικιαστής δεν έχει παιδιά.',
  },
  en: {
    title: 'In cash or by bank?',
    rent: 'Monthly rent', pay: 'How the rent is paid', cash: 'In cash', bank: 'By bank',
    rebate: 'The tenant is entitled to the rent rebate', yes: 'Yes', no: 'No',
    lost: 'Lost per year', saved: 'Saved together',
    tenant: 'The tenant', tenantSub: 'The rent rebate', owner: 'The landlord', ownerSub: 'The extra tax',
    tenantSaves: 'The tenant saves', ownerSaves: 'The landlord saves',
    note: 'For a full year under the new rule. The landlord has no other rental income and the tenant has no children.',
  },
} as const;

export function CashRentCalc({ lang = 'el', start = '700' }: { lang?: 'el' | 'en'; start?: string }) {
  const W = WORDS[lang], { fe } = fmtFor(lang);
  const [rent, setRent] = useState(start);
  const [pay, setPay] = useState<'cash' | 'bank'>('cash');
  const [rebate, setRebate] = useState<'1' | '0'>('1');
  const rentId = useId(), titleId = useId();
  const loss = cashRentLoss({ monthly: Math.max(0, parseAmount(rent) ?? 0), rebate: rebate === '1' });
  const inCash = pay === 'cash', lost = inCash ? loss.total : 0;

  return (
    <section id="ypologismos" aria-labelledby={titleId} className="gd-calc">
      <h2 id={titleId} className="gd-calc-h">{W.title}</h2>
      <ToolFields>
        <ToolNumField id={rentId} label={W.rent} value={rent} onChange={setRent} unit="€" span={2}/>
        <ToolSeg label={W.pay} value={pay} onChange={setPay}
          options={[{ value: 'cash', label: W.cash }, { value: 'bank', label: W.bank }]}/>
        <ToolSeg label={W.rebate} value={rebate} onChange={setRebate}
          options={[{ value: '1', label: W.yes }, { value: '0', label: W.no }]}/>
      </ToolFields>
      <ToolClampNote notes={[amountNote(W.rent, rent, lang === 'en')]}/>
      <div className="po-tool-result" style={{ marginTop: 20, padding: 'clamp(18px, 4vw, 26px)', borderRadius: T.radius.card,
        background: 'var(--surface-raised)', border: '1px solid var(--border-raised)', boxShadow: 'var(--well-inset)' }}>
        <ToolHero primary={{ label: W.lost, value: fe(lost) }}
          secondary={inCash ? [] : [{ label: W.saved, value: fe(loss.total) }]}/>
        <LiveResult say={`${W.lost}: ${fe(lost)}. ${inCash ? '' : `${W.saved}: ${fe(loss.total)}. ${W.tenantSaves}: ${fe(loss.tenant)}. ${W.ownerSaves}: ${fe(loss.owner)}.`}`}/>
        <div style={{ height: 1, background: 'var(--border-subtle)', margin: '20px 0 16px' }}/>
        <ToolLedger rows={[
          { k: inCash ? W.tenant : W.tenantSaves, v: fe(loss.tenant), sub: W.tenantSub },
          { k: inCash ? W.owner : W.ownerSaves, v: fe(loss.owner), sub: W.ownerSub },
        ]}/>
      </div>
      <p className="gd-calc-note">{W.note}</p>
    </section>
  );
}
