'use client';

// ═══════════════════════════════════════════════════════════════════════════
// «ΑΠΟ ΤΗΝ ΑΓΓΕΛΙΑ ΣΤΟ ΜΙΣΘΩΤΗΡΙΟ», Η ΛΙΣΤΑ ΣΤΗΝ ΟΘΟΝΗ
// ─────────────────────────────────────────────────────────────────────────
// Ποια βήματα, ποια κλειστά, πότε φεύγει: lib/rent/leasePath.ts, με δοκιμές. Εδώ
// μόνο η απόδοση και η ανάγνωση των δύο πραγμάτων που δεν έχει η οθόνη από πάνω:
// τα έγγραφα του ακινήτου και η καταγραφή της δήλωσης.
//
// ΕΝΑ ΕΠΟΜΕΝΟ ΒΗΜΑ. Το πρώτο ανοιχτό έχει κουμπί με περίγραμμα· τα υπόλοιπα
// ανοιχτά ήσυχο κουμπί, όσα περιμένουν ενοικιαστή κανένα. Γεμάτο κουμπί εδώ δεν
// υπάρχει: το έχει ήδη το «Νέος ενοικιαστής» της ίδιας οθόνης.
//
// ΤΙΠΟΤΑ ΩΣΠΟΥ ΝΑ ΔΙΑΒΑΣΤΕΙ. Μισή λίστα με ανοιχτό «Μισθωτήριο» που κλείνει μετά
// από μισό δευτερόλεπτο διαβάζεται ως λάθος. Και αν η ανάγνωση αποτύχει, η λίστα
// δεν βγαίνει: δεν ζητάμε χαρτί που ίσως υπάρχει.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { Btn } from '@/components/Theme';
import { createClient } from '@/lib/supabase/client';
import { grDate } from '@/lib/core/format';
import { athensToday } from '@/lib/core/time';
import * as documents from '@/lib/data/documents';
import { useAppEn } from '@/lib/i18n/appEn';
import {
  hasLeaseDoc, leasePath, nextLeaseStep, LEASE_PATH_WORDS,
  type LeaseDocRow, type LeasePathKey,
} from '@/lib/rent/leasePath';
import { declaredForLease, declRecordOf, type DeclRecord } from './leaseFlow';

export interface LeasePathTenant {
  id: string; full_name: string; lease_start: string | null;
  deposit_amount: number | null; deposit_paid_on: string | null; aade_lease_decl_ref: string | null;
}

export default function LeasePath({ propertyId, userId, propType, peaExpiry, tenant, rentPaid, version, vacant = false, onStep }: {
  propertyId: string;
  userId: string;
  propType: string | null | undefined;
  peaExpiry: string | null | undefined;
  tenant: LeasePathTenant | null;
  rentPaid: boolean;
  /** Αλλάζει όταν η οθόνη ξαναδιάβασε: μαζί της ξαναδιαβάζονται έγγραφα και δήλωση. */
  version?: unknown;
  /** Κενό ακίνητο: το μισθωτήριο περιμένει να δηλωθεί πρώτα ότι νοικιάζεται. */
  vacant?: boolean;
  onStep: (key: LeasePathKey) => void;
}) {
  const W = useAppEn('tenants')?.path ?? LEASE_PATH_WORDS;
  const [read, setRead] = useState<{ docs: LeaseDocRow[]; decl: DeclRecord | null } | null>(null);
  const tenantId = tenant?.id ?? null;

  useEffect(() => {
    let live = true;
    const db = createClient();
    // Χωρίς ενοικιαστή δεν υπάρχει ούτε έγγραφο ούτε δήλωση να ψάξουμε.
    const load = tenantId
      ? Promise.all([
          documents.leaseDocsWithError(db, propertyId, userId),
          db.from('activity_log').select('created_at,metadata')
            .eq('user_id', userId).eq('action', 'lease_declaration_submitted').eq('entity_id', propertyId)
            .order('created_at', { ascending: false }).limit(1),
        ]).then(([docs, d]) => (docs.error || d.error ? null : { docs: docs.rows, decl: declRecordOf(d.data?.[0]) }))
      : Promise.resolve({ docs: [], decl: null });
    load.then(r => { if (live) setRead(r); }, () => { if (live) setRead(null); });
    return () => { live = false; };
  }, [propertyId, userId, tenantId, version]);

  const steps = useMemo(() => read && leasePath({
    today: athensToday(),
    property: { prop_type: propType, pea_expiry: peaExpiry },
    tenant,
    hasLeaseDoc: !!tenant && hasLeaseDoc(read.docs, tenant),
    declared: !!tenant && (!!tenant.aade_lease_decl_ref || declaredForLease(read.decl, { tenantId: tenant.id, leaseStart: tenant.lease_start })),
    rentPaid,
  }), [read, propType, peaExpiry, tenant, rentPaid]);
  if (!steps) return null;

  const next = nextLeaseStep(steps);
  return (
    <section className="lease-path" aria-labelledby="lease-path-title">
      <header className="lease-path-head">
        <h2 id="lease-path-title">{W.title}</h2>
        <span>{W.progress(steps.filter(s => s.done).length, steps.length)}</span>
      </header>
      <ol>
        {steps.map(s => {
          const w = vacant && s.key === 'lease' ? W.vacantLease : W.steps[s.key];
          const now = s.key === next;
          return (
            <li key={s.key} className="lease-path-row" data-state={s.done ? 'done' : now ? 'now' : 'todo'}>
              <span className="lease-path-tick" aria-hidden="true">{s.done && <Check size={12} strokeWidth={3} />}</span>
              <div className="lease-path-text">
                <strong>{w.title}</strong>
                <span>{vacant && s.key === 'lease' ? W.vacantLease.note : W.note(s, s.date ? grDate(s.date) : '')}</span>
              </div>
              {!s.done && !s.blocked && (
                <div className="lease-path-cta" data-ghost={now ? undefined : ''}>
                  <Btn variant={now ? 'secondary' : 'ghost'} onClick={() => onStep(s.key)}>{w.cta}</Btn>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <a className="lease-path-guide" href={W.guide.href} target="_blank" rel="noopener">{W.guide.label}</a>
    </section>
  );
}
