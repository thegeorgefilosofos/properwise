// Βλ. app/signup/layout.tsx για τον λόγο: η σελίδα σύνδεσης είναι component
// πελάτη και δεν μπορεί να εξάγει μεταδεδομένα η ίδια.
//
// Η ΣΥΝΔΕΣΗ ΔΕΝ ΕΥΡΕΤΗΡΙΑΖΕΤΑΙ. Είναι στον χάρτη με προτεραιότητα 0,5 επειδή
// υπάρχει, όχι επειδή θέλουμε να τη βρίσκει κανείς από αναζήτηση: όποιος
// ψάχνει «PROPERWISE» πρέπει να φτάνει στην αρχική, όχι σε φόρμα εισόδου.
import { perRequest } from '@/lib/security/perRequest';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { siteUrl } from '@/lib/core/site';
import { publicMetadata } from '../publicMetadata';
import AuthFrame from '../AuthFrame';

// Δικό της og:url, όπως η εγγραφή: αλλιώς ένας σύνδεσμος σύνδεσης που
// κοινοποιείται δείχνει και ανοίγει την αρχική.
export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Σύνδεση · PROPERWISE',
    description: 'Σύνδεση στον λογαριασμό PROPERWISE με email ή με Google, για ακίνητα, φόρους και προθεσμίες.',
    url: siteUrl('/login'),
  }),
  robots: { index: false, follow: true },
};

// ═══ ΤΟ ΠΛΑΙΣΙΟ ΑΠΟΔΙΔΕΤΑΙ ΕΔΩ, ΣΤΟΝ ΔΙΑΚΟΜΙΣΤΗ ═══════════════════════════
// Η σελίδα είναι `'use client'` και κρατά μόνο το <main>. Κεφαλίδα, χαρτί
// σχεδίου και γραμμή εμπιστοσύνης είναι στο app/AuthFrame.tsx, κοινά με την
// εγγραφή και την επαναφορά, στις δύο γλώσσες.
export default async function LoginLayout({ children }: { children: ReactNode }) {
  // Απόδοση ανά αίτημα, για το nonce της CSP (lib/security/perRequest.ts).
  await perRequest();
  return <AuthFrame locale="el">{children}</AuthFrame>;
}
