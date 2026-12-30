'use client';

// Κάθε πίνακας που κυλά πλάγια (`.po-scroll-x`) δείχνει ότι κυλά και παίρνει
// εστίαση από το πληκτρολόγιο: η λογική και το γιατί στο lib/ui/scrollCue.ts.
// Φορτώνεται μετά την πρώτη απόδοση, όπως το JustifyPolish, ώστε να μη βαραίνει
// το αρχικό πακέτο καμίας σελίδας.
import { useEffect } from 'react';

export default function ScrollCue() {
  useEffect(() => {
    let stop: (() => void) | null = null;
    let dead = false;
    import('@/lib/ui/scrollCue').then(m => { if (!dead) stop = m.start(); });
    return () => { dead = true; stop?.(); };
  }, []);
  return null;
}
