'use client'
import type { LoanDoc } from './TabLoanData'
import { T, Bar } from '@/components/Theme'
import { useRemembered } from '@/components/useRememberedFlag'
import { toggleIn } from '@/lib/core/toggleSet'
import { useAppEn } from '@/lib/i18n/appEn'

/** Τα έγγραφα των τύπων δανείου (TabLoanData) είναι ελληνικά δεδομένα: στα αγγλικά σημειώνονται `lang="el"`. */
const GREEK = /[\u0370-\u03ff\u1f00-\u1fff]/

// Επαγγελματική, ελεγχόμενη λίστα δικαιολογητικών: τικάρεις ό,τι έχεις μαζέψει,
// βλέπεις πρόοδο και η κατάσταση διατηρείται (ανά ακίνητο/τύπο δανείου).
// Σταθερή αναφορά για το «τίποτα τικαρισμένο».
const NONE: Set<number> = new Set()

export default function DocChecklist({ docs, storageKey, title, compact = false }: {
  docs: LoanDoc[]; storageKey?: string; title?: string; compact?: boolean
}) {
  const LN = useAppEn('loan');
  // Η ΛΙΣΤΑ ΘΥΜΑΤΑΙ ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ, ΟΧΙ ΣΤΗ REACT. Ηταν άδειο σύνολο που ένα
  // effect γέμιζε μετά την πρώτη απόδοση: ο χρήστης που είχε τικάρει εννιά
  // δικαιολογητικά έβλεπε για ένα καρέ όλα άτικαρα και την πρόοδο στο μηδέν.
  const [done, setDone] = useRemembered<Set<number>>(
    'docchk:' + (storageKey || ''),
    raw => { try { return storageKey && raw ? new Set<number>(JSON.parse(raw) as number[]) : NONE } catch { return NONE } },
    v => JSON.stringify([...v]),
    NONE,
  )
  const toggle = (i: number) => {
    const n = toggleIn(done, i)
    if (storageKey) setDone(n)
  }
  const total = docs.length
  const count = [...done].filter(i => i < total).length
  const pct = total ? Math.round((count / total) * 100) : 0
  const complete = total > 0 && count === total
  const font = T.font.sans
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: compact ? 10 : 12 }}>
        <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-secondary)', fontFamily: font }}>{title ?? (LN ? LN.documentsYouWillNeed : 'Δικαιολογητικά που θα χρειαστείς')}</p>
        <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: complete ? 'var(--accent)' : 'var(--text-tertiary)', fontFamily: font, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{count}/{total} {LN ? LN.ready : ' έτοιμα'}</span>
      </div>
      <Bar pct={pct} height={4} track="var(--bg-surface)" label={LN ? LN.readyDocuments : 'Έτοιμα δικαιολογητικά'} style={{ marginBottom: compact ? 10 : 12 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 6 : 7 }}>
        {docs.map((d, i) => {
          const on = done.has(i)
          return (
            <button key={i} onClick={() => toggle(i)} aria-pressed={on} style={{
              display: 'flex', alignItems: 'center', gap: compact ? 10 : 12, width: '100%', textAlign: 'left', cursor: 'pointer',
              padding: compact ? '8px 12px' : '12px 12px', borderRadius: 10, transition: 'background 0.15s, border-color 0.15s',
              background: on ? 'var(--accent-dim)' : 'var(--bg-surface)', border: `1px solid ${on ? 'var(--border-accent)' : 'var(--border-subtle)'}`,
            }}>
              <span style={{
                width: compact ? 18 : 20, height: compact ? 18 : 20, flexShrink: 0, borderRadius: T.radius.xs, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                background: on ? 'var(--accent)' : 'transparent', border: `1.5px solid ${on ? 'var(--accent)' : 'var(--border-default)'}`, transition: 'background 0.15s, border-color 0.15s',
              }}>
                {on && <svg aria-hidden="true" width={compact ? 11 : 12} height={compact ? 11 : 12} viewBox="0 0 24 24" fill="none" stroke="var(--accent-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span lang={LN && GREEK.test(d.name) ? 'el' : undefined} style={{ fontSize: compact ? 12 : 13, fontWeight: 500, fontFamily: font, color: on ? 'var(--text-tertiary)' : 'var(--text-primary)', textDecoration: on ? 'line-through' : 'none' }}>{d.name}</span>
                {d.where && <span lang={LN && GREEK.test(d.where) ? 'el' : undefined} style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: font, marginTop: 2 }}>{LN ? LN.from2 : 'Από: '}{d.where}</span>}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
