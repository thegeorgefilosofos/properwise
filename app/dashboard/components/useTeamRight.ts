'use client'
// Τι επιτρέπεται στον συνδεδεμένο στο ανοιχτό ακίνητο, για κουμπιά που αλλιώς θα κατέληγαν
// σε άρνηση. Η πηγή είναι ο φύλακας (lib/supabase/teamGuard.ts): μία απάντηση για κουμπί και βάση.
import { useSyncExternalStore } from 'react'
import { onTeamScope, teamRight, type TeamRight } from '@/lib/supabase/teamGuard'

export const useTeamRight = (): TeamRight => useSyncExternalStore(onTeamScope, () => teamRight(), () => 'own')
