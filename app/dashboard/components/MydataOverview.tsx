'use client';
// myDATA στην Επισκόπηση: κάρτα «Σύνδεση με την ΑΑΔΕ» ως τη δική σύνδεση, μετά
// μία ήσυχη γραμμή. Η λογική ζει στο lib/mydata/overview.ts.
import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Section, SourceLine } from '@/components/Paper';
import { T, Btn } from '@/components/Theme';
import * as mydata from '@/lib/data/mydata';
import { overviewMydata, overviewLead, OVERVIEW_TITLE, OVERVIEW_CTA } from '@/lib/mydata/overview';

export default function MydataOverview({ onConnect }: { onConnect: () => void }) {
  const supabase = useMemo(() => createClient(), []);
  const [consent, setConsent] = useState<mydata.MyConsent | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    void mydata.myConsent(supabase).then(r => { if (alive) setConsent(r.error ? undefined : r.data); });
    return () => { alive = false; };
  }, [supabase]);

  // Αγνωστη κατάσταση (φόρτωση ή σφάλμα): τίποτα, ώστε να μη φανεί κάρτα σε συνδεδεμένο.
  if (consent === undefined) return null;
  const view = overviewMydata(consent);
  if (view.kind === 'none') return null;
  // Ιδιο κενό από κάτω με τις διπλανές ενότητες της Επισκόπησης (T.sp.xl). Από
  // τα 1025 το κείμενο σταματά πριν από το κουμπί της Νόας (--ds-fab-clear).
  return (
    <div style={{ marginBottom: T.sp.xl, paddingRight: 'var(--ds-fab-clear)' }}>
      {view.kind === 'line' ? <SourceLine>{view.text}</SourceLine> : (
        // Το κουμπί αριστερά, κάτω από τη γραμμή: δεξιά το σκεπάζει η Νόα στην κύλιση.
        <Section label={OVERVIEW_TITLE} hint={overviewLead()}>
          <div className="ds-actions"><Btn variant="primary" className="ds-cta" onClick={onConnect}>{OVERVIEW_CTA}</Btn></div>
        </Section>
      )}
    </div>
  );
}
