'use client';
// myDATA στην Επισκόπηση: κάρτα «Σύνδεση με την ΑΑΔΕ» ως τη δική σύνδεση, μετά
// μία ήσυχη γραμμή. Η λογική ζει στο lib/mydata/overview.ts.
import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Section, SourceLine } from '@/components/Paper';
import { Btn } from '@/components/Theme';
import * as mydata from '@/lib/data/mydata';
import { overviewMydata, overviewLead, OVERVIEW_TITLE, OVERVIEW_CTA } from '@/lib/mydata/overview';

export default function MydataOverview({ onConnect, ask }: {
  onConnect: () => void;
  /** Να προταθεί η σύνδεση. Στον ιδιώτη όχι (01/01/2027): μπορεί να μην έχει myDATA. */
  ask: boolean;
}) {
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
  if (view.kind === 'none' || (view.kind === 'card' && !ask)) return null;
  // Το κενό ανάμεσα στις ενότητες το δίνει το `.ds-flow` της Επισκόπησης.
  return (
    // ΟΛΟ ΤΟ ΠΛΑΤΟΣ ΤΗΣ ΣΤΗΛΗΣ (αξιολόγηση #746): η Νόα κάθεται πλέον σε δική της
    // ζώνη κάτω από τη στήλη, οπότε η εσοχή --ds-fab-clear έκοβε τον κανόνα στο
    // 1193 ενώ οι υπόλοιπες ενότητες φτάνουν στο 1388. Το κουμπί δευτερεύον: στην
    // Επισκόπηση η μία γεμάτη μπλε ενέργεια είναι η σάρωση.
    <div>
      {view.kind === 'line' ? <SourceLine>{view.text}</SourceLine> : (
        <Section className="ov-mydata" label={OVERVIEW_TITLE} hint={overviewLead()}>
          <div className="ds-actions"><Btn variant="secondary" onClick={onConnect}>{OVERVIEW_CTA}</Btn></div>
        </Section>
      )}
    </div>
  );
}
