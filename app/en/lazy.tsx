'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΒΑΡΙΑ COMPONENTS ΠΕΛΑΤΗ ΤΟΥ ΔΙΑΝΟΜΕΑ, ΚΑΘΕΝΑ ΣΤΟ ΔΙΚΟ ΤΟΥ ΚΟΜΜΑΤΙ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΜΕΤΡΗΘΗΚΕ (22/12/2026, Lighthouse κινητού στην παραγωγή, τρεις λήψεις).
// Ολο το /en, οι ελληνικοί οδηγοί, οι κόμβοι, ο χάρτης, το «Τι νέο» και η
// έρευνα είναι μία διαδρομή, το app/en/[[...slug]]/page.tsx (μία συνάρτηση
// στον διακομιστή, για το όριο του docs/perf/server.json). Ο Turbopack δένει
// ΟΛΑ τα components πελάτη μιας διαδρομής στα ίδια κομμάτια: κάθε στοιχείο
// πελάτη του διανομέα ζητούσε τα ίδια 17 αρχεία, 1,04 MB ακατέργαστα. Ο οδηγός
// για τον ΕΝΦΙΑ κατέβαζε την εγγραφή, τη σύνδεση, τον κατάλογο των τιμολογίων
// ρεύματος και δέκα υπολογιστές που δεν δείχνει: 425 KB JavaScript στο καλώδιο
// απέναντι σε 188 KB της αρχικής, LCP 2,9 έως 3,8 s (όριο Google 2,5 s).
//
// Η `import()` μέσα στον διανομέα ΔΕΝ το λύνει: δοκιμάστηκε, ο κατάλογος
// πελάτη της διαδρομής βγήκε ίδιος (19 αρχεία, 1,04 MB). Το λύνει το όριο από
// την πλευρά του πελάτη: το `dynamic()` εδώ κάνει κάθε βαρύ component δικό του
// ασύγχρονο κομμάτι, που φορτώνεται μόνο στη σελίδα που το δείχνει. Η απόδοση
// στον διακομιστή μένει ίδια (το HTML έχει το περιεχόμενο) και ο Next βάζει
// στο HTML την προφόρτωση του κομματιού.
//
// ΝΕΟ ΒΑΡΥ COMPONENT ΠΕΛΑΤΗ ΣΕ ΣΕΛΙΔΑ ΤΟΥ ΔΙΑΝΟΜΕΑ: μπαίνει εδώ και η σελίδα το
// εισάγει από εδώ. Το app/en/lazy.test.ts κρατά τη λίστα.
// ═══════════════════════════════════════════════════════════════════════════
import dynamic from 'next/dynamic';

// Είσοδος, εγγραφή, επαναφορά: ο πελάτης του Supabase και οι φόρμες.
export const LoginScreen = dynamic(() => import('../login/page'));
export const SignupScreen = dynamic(() => import('../signup/page'));
export const ResetScreen = dynamic(() => import('../reset-password/page'));

// Η σύγκριση ρεύματος και ο κατάλογος των τιμολογίων (lib/energy/catalogue.ts).
export const PowerCompare = dynamic(() => import('../sygkrisi-timologion-revmatos/PowerCompare').then(m => m.PowerCompare));
export const PowerEn = dynamic(() => import('./electricity-tariffs/en'));

// Οι υπολογιστές και τα αγγλικά τους που ζυγίζουν.
export const EnfiaCalculator = dynamic(() => import('../ypologismos-enfia/EnfiaCalculator').then(m => m.EnfiaCalculator));
export const E2Calculator = dynamic(() => import('../symplirosi-e2/E2Calculator').then(m => m.E2Calculator));
export const E2En = dynamic(() => import('./form-e2-guide/en'));
export const AdjustCalculator = dynamic(() => import('../anaprosarmogi-enoikiou/AdjustCalculator').then(m => m.AdjustCalculator));
export const ShortVsLongCalculator = dynamic(() => import('../vraxyxronia-i-makroxronia/ShortVsLongCalculator').then(m => m.ShortVsLongCalculator));
export const MortgageCalculator = dynamic(() => import('../ypologismos-stegastikou-daneiou/MortgageCalculator').then(m => m.MortgageCalculator));
export const RentTaxCalculator = dynamic(() => import('../ypologismos-forou-enoikion/RentTaxCalculator').then(m => m.RentTaxCalculator));
export const ApodosiCalculator = dynamic(() => import('../kathari-apodosi/ApodosiCalculator').then(m => m.ApodosiCalculator));
export const RenoCalculator = dynamic(() => import('../ypologismos-ekptosis-anakainisis/RenoCalculator').then(m => m.RenoCalculator));
export const PurchaseCostsCalculator = dynamic(() => import('../exoda-agoras-akinitou/PurchaseCostsCalculator').then(m => m.PurchaseCostsCalculator));

// Ο πίνακας των πακέτων και οι τιμές ανά ακίνητο (/en/pricing).
export const PlanMatrix = dynamic(() => import('@/components/PlanMatrix').then(m => m.PlanMatrix));
export const PropertyPricing = dynamic(() => import('@/components/PropertyPricing'));

// Η έρευνα ιδιοκτητών και η φόρμα υπαναχώρησης.
export const Survey = dynamic(() => import('../erevna/Survey').then(m => m.Survey));
export const WithdrawalForm = dynamic(() => import('../ypanaxorisi/WithdrawalForm'));
