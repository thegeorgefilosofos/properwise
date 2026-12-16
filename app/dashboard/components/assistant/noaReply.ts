// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΠΡΟΣΘΕΤΑ ΠΕΔΙΑ ΤΗΣ ΑΠΑΝΤΗΣΗΣ: ΠΗΓΕΣ, ΥΠΟΛΟΓΙΣΜΟΣ, ΠΡΟΤΑΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Το /api/anthropic κρατά το παλιό σχήμα (`content` με ένα μπλοκ κειμένου) και
// προσθέτει `sources`, `calc` και `proposal`. Εδώ διαβάζονται με προσοχή: ό,τι
// δεν έχει το σωστό σχήμα πετιέται, ώστε μια παλιά ή χαλασμένη απάντηση να
// δίνει απλώς κείμενο, όπως πριν.
// ═══════════════════════════════════════════════════════════════════════════
import type { NoaSource, NoaCalcRow } from './NoaSources'
import type { NoaProposalView } from './NoaProposal'
import type { Msg } from './model'
import { safeHref } from '@/lib/assistant/citations'

export interface ReplyExtras { sources?: NoaSource[]; calc?: NoaCalcRow[]; proposal?: NoaProposalView }

const isStr = (v: unknown): v is string => typeof v === 'string'
const isPair = (v: unknown): v is { label: string; value: string } =>
  !!v && typeof v === 'object' && isStr((v as { label?: unknown }).label) && isStr((v as { value?: unknown }).value)

function source(v: unknown): NoaSource | null {
  if (!v || typeof v !== 'object') return null
  const s = v as Record<string, unknown>
  if (!isStr(s.id) || !isStr(s.label) || (s.kind !== 'record' && s.kind !== 'law')) return null
  const open = s.open as { tab?: unknown; label?: unknown } | undefined
  return {
    id: s.id, kind: s.kind, label: s.label,
    ...(isStr(s.title) ? { title: s.title } : {}),
    ...(Array.isArray(s.fields) ? { fields: s.fields.filter(isPair) } : {}),
    ...(isStr(s.note) ? { note: s.note } : {}),
    ...(open && isStr(open.tab) && isStr(open.label) ? { open: { tab: open.tab, label: open.label } } : {}),
    // Ο σύνδεσμος της επίσημης πηγής: μόνο https, ποτέ ό,τι άλλο.
    ...(safeHref(s.href)?.startsWith('https://') ? { href: s.href as string } : {}),
  }
}

/** Τα πρόσθετα πεδία μιας απάντησης· `null` όταν δεν υπάρχει κανένα. */
export function readReply(data: unknown): ReplyExtras | null {
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>
  const sources = Array.isArray(d.sources) ? d.sources.map(source).filter((s): s is NoaSource => !!s) : []
  const calc = Array.isArray(d.calc)
    ? d.calc.filter(isPair).map(r => ({ label: r.label, value: r.value, ...((r as { total?: unknown }).total === true ? { total: true } : {}) }))
    : []
  const p = d.proposal as Record<string, unknown> | null | undefined
  const proposal: NoaProposalView | undefined = p && isStr(p.token) && isStr(p.summary)
    ? { token: p.token, summary: p.summary, fields: Array.isArray(p.fields) ? p.fields.filter(isPair) : [], state: 'open' }
    : undefined
  if (!sources.length && !calc.length && !proposal) return null
  return { ...(sources.length ? { sources } : {}), ...(calc.length ? { calc } : {}), ...(proposal ? { proposal } : {}) }
}

/** Κολλά τα πρόσθετα στην τελευταία απάντηση της Νόας. */
export function attachExtras(msgs: Msg[], x: ReplyExtras): Msg[] {
  for (let i = msgs.length - 1; i >= 0; i--) {
    if (msgs[i].role !== 'assistant') continue
    const out = msgs.slice()
    out[i] = { ...msgs[i], ...x }
    return out
  }
  return msgs
}

/** Αλλάζει την κατάσταση της κάρτας του μηνύματος `i`. */
export function withProposalState(msgs: Msg[], i: number, state: NoaProposalView['state']): Msg[] {
  const m = msgs[i]
  if (!m?.proposal) return msgs
  const out = msgs.slice()
  out[i] = { ...m, proposal: { ...m.proposal, state } }
  return out
}
