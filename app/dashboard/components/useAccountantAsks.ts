'use client'
// Τα ανοιχτά αιτήματα του λογιστή για την αρχική οθόνη, στη φράση του πελάτη.
import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { openRequests, type OpenRequest } from '@/lib/data/accountant'
import { FIRMS_CHANGED } from '@/lib/data/accountantLink'
import { askForClient, type AskEn } from '@/lib/accountant/askClient'

export function useAccountantAsks(en?: AskEn): string[] {
  const [rows, setRows] = useState<OpenRequest[]>([])
  useEffect(() => {
    let live = true
    const read = () => { void openRequests(createClient()).then(r => { if (live) setRows(r) }) }
    read()
    window.addEventListener(FIRMS_CHANGED, read)
    return () => { live = false; window.removeEventListener(FIRMS_CHANGED, read) }
  }, [])
  return useMemo(() => rows.map(r => askForClient(r, en)), [rows, en])
}
