'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΗΣΥΧΟ «N ΝΕΑ» ΤΗΣ ΑΡΧΙΚΗΣ
// ─────────────────────────────────────────────────────────────────────────
// «Πιο απλό, 3» (30/11/2026): όσα έρχονται μόνα τους δεν διακόπτουν. Ενα
// σήμα δίπλα στο «⋯», μόνο όταν υπάρχει κάτι, που ανοίγει λίστα. Ο κανόνας
// για το τι είναι νέο ζει στο lib/home/news.ts.
//
// ΑΠΟ ΠΟΥ: μηνύματα στο γραμματοκιβώτιο (Δαπάνες), παραστατικά από το myDATA
// όταν η σημαία είναι ανοιχτή (Δαπάνες), νέα γεγονότα της έρευνας για τον
// νόμο (Λογιστική) και η νέα έκδοση της εφαρμογής (UpdateWatcher, που ως τις
// 30/11 έβγαζε μήνυμα που δεν έφευγε). Ξαναρωτά όταν η εφαρμογή ξαναβγαίνει
// μπροστά και κάθε πέντε λεπτά όσο είναι ανοιχτή· ποτέ δεν πετάγεται.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ActionMenu } from '@/components/ActionMenu'
import * as inbound from '@/lib/data/inbound'
import { pendingDocs } from '@/lib/data/mydata'
import { MYDATA_ON } from '@/lib/mydata/flag'
import { liveUpdates } from '@/lib/accounting/updates2026'
import { unseenNews, markSeen, newsLabel, pushedNews, onNews, type NewsItem } from '@/lib/home/news'

const POLL_MS = 5 * 60_000
const KIND_WORD: Record<NewsItem['kind'], string> = {
  email: 'Μήνυμα', mydata: 'myDATA', research: 'Νόμος', update: 'Εφαρμογή',
}

const seenKey = (userId: string) => `pw:news-seen:${userId}`
/**
 * Η μνήμη του περιηγητή: λίστα κλειδιών, `null` την πρώτη φορά, `undefined`
 * όταν δεν διαβάζεται (ιδιωτικό παράθυρο, μπλοκαρισμένα δεδομένα, χαλασμένο
 * κείμενο). Στο `undefined` κρατιέται η μνήμη της συνεδρίας, όχι το «τίποτα».
 */
function readSeen(userId: string): string[] | null | undefined {
  try {
    const raw = window.localStorage.getItem(seenKey(userId))
    if (raw == null) return null
    const v = JSON.parse(raw)
    return Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string') : undefined
  } catch { return undefined }
}
function writeSeen(userId: string, keys: string[]) {
  try { window.localStorage.setItem(seenKey(userId), JSON.stringify(keys)) } catch { /* ιδιωτικό παράθυρο: ξαναμετρά την επόμενη φορά */ }
}

let pushedSnap: NewsItem[] = []
const pushedNow = () => { const n = pushedNews(); if (n.length !== pushedSnap.length) pushedSnap = n; return pushedSnap }
const noPushed: NewsItem[] = []

export default function NewsChip({ userId, onNavigate }: { userId: string; onNavigate: (tab: string) => void }) {
  const supabase = useMemo(() => createClient(), [])
  const pushed = useSyncExternalStore(onNews, pushedNow, () => noPushed)
  const [found, setFound] = useState<NewsItem[]>([])
  const [shown, setShown] = useState<NewsItem[] | null>(null)
  const [seen, setSeen] = useState<string[] | null>(null)

  const load = useCallback(async () => {
    const [mail, docs] = await Promise.all([
      inbound.pending(supabase, userId, 20),
      MYDATA_ON ? pendingDocs(supabase, userId, 20) : Promise.resolve({ rows: [], error: null }),
    ])
    const items: NewsItem[] = []
    // Ανάγνωση που απέτυχε δεν γεννά ούτε «νέα» ούτε «τίποτα»: απλώς δεν μετρά.
    if (!mail.error) for (const m of mail.rows) items.push({ key: `email:${m.id}`, kind: 'email', label: m.vendor || m.subject || m.from_address || 'Μήνυμα', tab: 'finances' })
    if (!docs.error) for (const d of docs.rows) items.push({ key: `mydata:${d.id}`, kind: 'mydata', label: d.counterpart_name || d.title || 'Παραστατικό', tab: 'finances' })
    // Μόνο όσα ισχύουν ακόμη: ένα πρόγραμμα που έκλεισε δεν είναι «νέο».
    for (const u of liveUpdates()) items.push({ key: `research:${u.id}`, kind: 'research', label: u.title, tab: 'accounting' })
    const stored = readSeen(userId)
    setSeen(prev => {
      if (stored === undefined) return prev ?? unseenNews(items, null).seen
      if (stored === null) { const first = unseenNews(items, null).seen; writeSeen(userId, first); return first }
      return stored
    })
    setFound(items)
  }, [supabase, userId])

  useEffect(() => {
    // Η πρώτη ανάγνωση σε μικροκαθυστέρηση, όχι μέσα στο σώμα του effect.
    const first = window.setTimeout(() => { void load() }, 0)
    const onVis = () => { if (!document.hidden) void load() }
    document.addEventListener('visibilitychange', onVis)
    const timer = window.setInterval(() => { if (!document.hidden) void load() }, POLL_MS)
    return () => { window.clearTimeout(first); document.removeEventListener('visibilitychange', onVis); window.clearInterval(timer) }
  }, [load])

  const fresh = useMemo(() => (seen === null ? [] : unseenNews([...pushed, ...found], seen).fresh), [pushed, found, seen])
  // Οσο η λίστα είναι ανοιχτή, δείχνει ό,τι ήταν νέο τη στιγμή που άνοιξε.
  const list = shown ?? fresh
  if (!list.length) return null

  const onOpenChange = (open: boolean) => {
    if (open) {
      setShown(fresh)
      const next = markSeen(seen ?? [], fresh)
      writeSeen(userId, next)
      setSeen(next)
    } else setShown(null)
  }

  return (
    <ActionMenu chip label={newsLabel(list.length)} title={newsLabel(list.length)} align="right" onOpenChange={onOpenChange}
      items={list.map(i => ({
        key: i.key, label: i.label, description: KIND_WORD[i.kind],
        onClick: () => { if (i.run) i.run(); else if (i.tab) onNavigate(i.tab) },
      }))} />
  )
}
