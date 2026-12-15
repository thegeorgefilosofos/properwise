// Ο πάγκος της σύνδεσης για το καμάρι v3: η πραγματική σελίδα app/login/page.tsx μέσα στο app/AuthFrame.tsx
// (το layout της), χωρίς Next και χωρίς Supabase. Η φόρμα δεν στέλνει τίποτα: η ταινία πληκτρολογεί πλασματικό
// email και κωδικό, πατά «Σύνδεση» και περνά στον πίνακα (πάγκος klik). Κανένας λογαριασμός, κανένα διαπιστευτήριο.
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '@/app/ThemeProvider';
import AuthFrame from '@/app/AuthFrame';
import Login from '@/app/login/page';

const host = document.createElement('div');
document.body.appendChild(host);
createRoot(host).render(<ThemeProvider><AuthFrame locale="el"><Login /></AuthFrame></ThemeProvider>);
