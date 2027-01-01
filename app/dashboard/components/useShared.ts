'use client';

// «ΚΟΙΝΟΠΟΙΗΣΗ» ΑΠΟ ΤΟ ΚΙΝΗΤΟ (app/manifest.ts, lib/share/inbox.ts). Το αρχείο δίνεται
// ΜΙΑ φορά, αφού φορτώσουν τα ακίνητα· πού πάει το αποφασίζει η σελίδα.
import { useEffect, useRef } from 'react';
import { takeShared } from '@/lib/share/inbox';
import { notify } from '@/components/Toast';
import { LAUNCH } from './shell/nav';

export function useShared(ready: boolean, missing: string | undefined, onFile: (f: File) => void): void {
  const pending = useRef(LAUNCH.share);
  const give = useRef(onFile);
  useEffect(() => { give.current = onFile; });
  useEffect(() => {
    if (!ready || !pending.current) return;
    pending.current = false;
    void takeShared().then(f => {
      if (f) give.current(f);
      else notify(missing ?? 'Το αρχείο δεν ήρθε. Ανέβασέ το από εδώ.', { tone: 'warning' });
    });
  }, [ready, missing]);
}
