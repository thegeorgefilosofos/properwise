'use client';

// ═══════════════════════════════════════════════════════════════════════════
// «ΠΛΗΡΩΝΕΙΣ ΠΑΡΑΠΑΝΩ» — ΕΙΔΟΠΟΙΗΣΗ, ΟΧΙ ΚΑΡΤΕΛΑ.
//
// Η σύγκριση παρόχων και ασφαλειών ήταν δύο ολόκληρες καρτέλες. Κανείς δεν
// ανοίγει την εφαρμογή για να συγκρίνει τιμολόγια· ο ιδιοκτήτης θέλει να του
// ΠΟΥΝ ότι πληρώνει παραπάνω και μετά να δει τη σύγκριση αν θέλει. Οι καρτέλες
// δεν σβήστηκαν: μπήκαν πίσω από το «Περισσότερα» και μπροστά έμεινε αυτή η μία
// γραμμή.
//
// ΠΟΤΕ ΔΕΝ ΕΜΦΑΝΙΖΕΤΑΙ: όταν δεν υπάρχουν δεδομένα να στηρίξουν διαφορά. Οι δύο
// συναρτήσεις που τη ζωντανεύουν (electricitySwitchFinding, insuranceSwitchFinding)
// επιστρέφουν `null` χωρίς πραγματική κατανάλωση ή χωρίς γνωστό ασφάλιστρο και
// τότε αυτό το component δεν αποδίδει τίποτα. Καμία «ενδεικτική» ειδοποίηση.
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as billStore from '@/lib/data/bills';
// Οι ρυθμίσεις ανά ενότητα έχουν ένα σπίτι: lib/data/settings.
import * as settings from '@/lib/data/settings';
import { T, feAuto, Btn, IconBtn } from '@/components/Theme';
import { electricitySwitchFinding, type SwitchFinding } from './BillsElectricity';
import { insuranceSwitchFinding, type InsuranceSwitchFinding } from './insurance/catalog';
import { useAppEn } from '@/lib/i18n/appEn';

type Section = 'electricity' | 'insurance';

interface Row extends Omit<SwitchFinding, 'basis'> { section: Section; title: string; basis?: SwitchFinding['basis'] | InsuranceSwitchFinding['basis'] }

export default function ExpenseSwitchAlert({ propertyId, userId, onOpen }: {
  propertyId: string;
  userId: string;
  onOpen?: (section: Section) => void;
}) {
  const supabase = createClient();
  const C = useAppEn('contracts')?.switch;
  const [rows, setRows] = useState<Row[]>([]);
  const [dismissed, setDismissed] = useState<Set<Section>>(new Set());

  useEffect(() => {
    if (!propertyId) return;
    let alive = true;
    (async () => {
      try {
        const [setts, kwhRows] = await Promise.all([
          settings.sections(supabase, propertyId, ['electricity', 'insurance'], userId),
          billStore.kwhHistory<{ kwh: number | null }>(supabase, propertyId, 'kwh'),
        ]);
        if (!alive) return;

        const bySection = (name: settings.Section) => setts[name];
        const billsKwh = (kwhRows ?? [])
          .map((b: { kwh?: number | null }) => Number(b.kwh))
          .filter((n: number) => Number.isFinite(n) && n > 0);

        const next: Row[] = [];
        const elec = electricitySwitchFinding(bySection('electricity'), billsKwh);
        if (elec) next.push({ ...elec, section: 'electricity', title: 'Ρεύμα' });
        const ins = insuranceSwitchFinding(bySection('insurance'));
        if (ins) next.push({ ...ins, section: 'insurance', title: 'Ασφάλεια' });
        setRows(next);
      } catch { /* σιωπηλά: μια ειδοποίηση που δεν ήρθε δεν χαλάει καμία οθόνη */ }
    })();
    return () => { alive = false; };
  }, [propertyId, userId, supabase]);

  const visible = rows.filter(r => !dismissed.has(r.section));
  if (visible.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
      {visible.map(r => (
        <div key={r.section} style={{
          display: 'flex', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap',
          background: 'var(--surface-raised)', border: '1px solid var(--border-raised)',
          borderRadius: T.radius.card, padding: '12px 16px',
          boxShadow: 'var(--highlight-inset), var(--elev-1)',
        }}>
          <span aria-hidden style={{ width: 6, height: 6, borderRadius: T.radius.pill, background: 'var(--accent)', flexShrink: 0, marginTop: 8 }} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.sans, lineHeight: 1.5 }}>
              {C ? <>{C.title[r.section]}{C.youPay}</> : <>{r.title}: πληρώνεις{' '}</>}
              <strong style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{feAuto(r.current)}</strong>
              {C ? C.perMonthWith(r.bestLabel) : <>{' '}τον μήνα. Με {r.bestLabel}{' '}</>}
              <strong style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{feAuto(r.best)}</strong>
              {C ? C.saving : '· διαφορά '}
              <strong style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{feAuto(r.savingsMonthly)}</strong>
              {C ? C.aMonth : ' τον μήνα, '}
              <span style={{ color: 'var(--text-secondary)' }}>{C ? C.aYear(r.savingsMonthly * 12) : `${feAuto(r.savingsMonthly * 12)} τον χρόνο.`}</span>
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, marginTop: 4 }}>
              {C ? C.basedOn : 'Βάσει: '}{C && r.basis
                ? (r.basis.kind === 'electricity' ? C.electricity(r.basis.kwh, r.basis.from) : C.insurance(r.basis.sqm, r.basis.priceSource, r.basis.priceDate))
                : r.basedOn}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
            {onOpen && (
              <Btn variant="secondary" onClick={() => onOpen(r.section)}>{C ? C.compare : 'Δες τη σύγκριση'}</Btn>
            )}
            {/* Στρογγυλό επειδή ήταν ήδη πίλλα: η απόκρυψη κάθεται στην άκρη μιας ειδοποίησης, όχι σε γραμμή εργαλείων. */}
            <IconBtn label={C ? C.hide : 'Απόκρυψη'} title={C ? C.hide : 'Απόκρυψη'} round
              onClick={() => setDismissed(d => new Set(d).add(r.section))}>
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </IconBtn>
          </div>
        </div>
      ))}
    </div>
  );
}
