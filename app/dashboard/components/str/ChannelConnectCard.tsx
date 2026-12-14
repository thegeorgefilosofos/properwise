'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΣΥΝΔΕΣΗ AIRBNB / BOOKING» ΣΤΗΝ ΕΠΙΣΚΟΠΗΣΗ ΚΑΙ ΣΤΟ ΗΜΕΡΟΛΟΓΙΟ ΤΟΥ ΒΡΑΧΥΧΡΟΝΙΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Αξιολόγηση πάνελ, εύρημα 5: η «Σύνδεση ημερολογίου» ήταν τέταρτη στάση σε μενού
// κάτω από Περισσότερα › Επισκέπτες › ⋯. Ο οικοδεσπότης την έψαχνε στο Ημερολόγιο
// και στην Επισκόπηση και δεν τη βρήκε.
//
// Η κάρτα φαίνεται ΜΟΝΟ όσο το ακίνητο δεν έχει αποθηκευμένο σύνδεσμο. Με ροή
// συνδεδεμένη, ή όταν η ανάγνωση των ροών αποτύχει, δεν αποδίδεται: μια κάρτα
// «σύνδεσε» πάνω από ήδη συνδεδεμένο κανάλι θα έλεγε ψέματα.
//
// ΤΟ ΠΑΚΕΤΟ ΤΟ ΚΡΙΝΕΙ Ο ΓΟΝΕΑΣ (app/dashboard/page.tsx), όπως κάθε άλλη κλειδωμένη
// ενέργεια: `locked` δείχνει το λουκέτο του `FeatureBtn` με τη διαδρομή
// αναβάθμισης. Σε όποιον δεν μπορεί να αγοράσει τη δυνατότητα δεν αποδίδεται καν.
//
// ΟΧΙ ΚΥΡΙΟ ΚΟΥΜΠΙ: το μόνο κύριο της Επισκόπησης είναι το βήμα του «Η χρονιά
// σου» και του Ημερολογίου το «Νέο».
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { T, TT } from '@/components/Theme';
import { createClient } from '@/lib/supabase/client';
import { useAppEn } from '@/lib/i18n/appEn';
import { FeatureBtn } from '../FeatureLock';

export default function ChannelConnectCard({ propertyId, userId, locked, onConnect, onUpgrade }: {
  propertyId: string;
  userId: string;
  /** Το πακέτο δεν έχει ακόμη τη δυνατότητα: το κουμπί ανοίγει την αναβάθμιση. */
  locked: boolean;
  onConnect: () => void;
  onUpgrade: () => void;
}) {
  const G = useAppEn('guests');
  // null: δεν ξέρουμε ακόμη. Ως τότε η κάρτα δεν αποδίδεται.
  const [hasFeed, setHasFeed] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    void createClient().from('ical_feeds').select('id').eq('user_id', userId).eq('property_id', propertyId).limit(1)
      .then(({ data, error }) => { if (alive) setHasFeed(error ? null : (data ?? []).length > 0); });
    return () => { alive = false; };
  }, [userId, propertyId]);

  if (hasFeed !== false) return null;
  return (
    <section className="card str-connect" aria-labelledby="str-connect-title" style={{ display: 'grid', gap: T.sp.md, justifyItems: 'start' }}>
      <div style={{ display: 'grid', gap: T.sp.xs }}>
        <h2 id="str-connect-title" style={{ ...TT.h2, margin: 0 }}>{G ? G.connectAirbnbBooking : 'Σύνδεση Airbnb / Booking'}</h2>
        <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-secondary)' }}>{G ? G.connectCardBody : 'Οι κρατήσεις σου έρχονται μόνες τους στο ημερολόγιο και μένουν ενημερωμένες.'}</p>
      </div>
      <FeatureBtn locked={locked} onUpgrade={onUpgrade} onClick={onConnect}>{G ? G.connect : 'Σύνδεση'}</FeatureBtn>
    </section>
  );
}
