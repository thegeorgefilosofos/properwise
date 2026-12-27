'use client';
// ΤΑ ΒΑΡΙΑ COMPONENTS ΠΕΛΑΤΗ ΤΟΥ ΔΕΥΤΕΡΟΥ ΔΙΑΝΟΜΕΑ (app/ana/[[...slug]]/page.tsx): φόρμες
// λογαριασμού, έρευνα, υπαναχώρηση. ΧΩΡΙΣΤΑ ΑΠΟ ΤΟ app/en/lazy.tsx (27/12/2026): στο ίδιο
// αρχείο η συνάρτηση των αγγλικών σελίδων κουβαλούσε και αυτές, μαζί με τον πελάτη της βάσης
// (scripts/server-weight.mjs). Ο λόγος του `dynamic()`: app/en/lazy.tsx.
import dynamic from 'next/dynamic';

// Είσοδος, εγγραφή, επαναφορά: ο πελάτης του Supabase και οι φόρμες.
export const LoginScreen = dynamic(() => import('../login/page'));
export const SignupScreen = dynamic(() => import('../signup/page'));
export const ResetScreen = dynamic(() => import('../reset-password/page'));

// Η έρευνα ιδιοκτητών και η φόρμα υπαναχώρησης.
export const Survey = dynamic(() => import('../erevna/Survey').then(m => m.Survey));
export const WithdrawalForm = dynamic(() => import('../ypanaxorisi/WithdrawalForm'));
