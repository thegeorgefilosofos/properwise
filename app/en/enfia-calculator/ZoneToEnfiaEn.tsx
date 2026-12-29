'use client';
// Κλειστή ενότητα: ο κατάλογος και τα ονόματα των δήμων κατεβαίνουν στο πρώτο άνοιγμα.
import dynamic from 'next/dynamic';
import { useState } from 'react';

const ZoneSearchEn = dynamic(() => import('./ZoneSearchEn'), { ssr: false });

export function ZoneToEnfiaEn({ label }: { label: string }) {
  const [seen, setSeen] = useState(false);
  return (
    <details className="enfia-not" onToggle={e => { if (e.currentTarget.open) setSeen(true); }}>
      <summary>{label}</summary>
      <div style={{ paddingTop: 10 }}>{seen && <ZoneSearchEn/>}</div>
    </details>
  );
}
