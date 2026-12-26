// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΠΑΝΤΗΣΗ ΩΣ ΣΕΛΙΔΑ: ΠΑΡΑΓΡΑΦΟΙ, ΛΙΣΤΕΣ, ΕΝΤΟΝΑ, ΜΙΚΡΟΙ ΠΙΝΑΚΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Το μοντέλο γράφει markdown. Εδώ γίνεται δομή (μπλοκ και κομμάτια κειμένου),
// ποτέ HTML: η οθόνη τη ζωγραφίζει με στοιχεία React, οπότε τίποτα από την
// απάντηση δεν μπαίνει ως σήμανση στη σελίδα. Μόνο όσα χρειάζεται μια σύντομη
// επαγγελματική απάντηση· ό,τι άλλο μένει απλό κείμενο.
// ═══════════════════════════════════════════════════════════════════════════

export type AnswerBlock =
  | { t: 'p'; text: string }
  | { t: 'h'; text: string }
  | { t: 'ul'; items: string[] }
  /** `start` μόνο όταν η λίστα δεν αρχίζει από το 1. */
  | { t: 'ol'; items: string[]; start?: number }
  /** `align` ανά στήλη (ποσά δεξιά)· `total` ανά γραμμή (η γραμμή του συνόλου). */
  | { t: 'table'; head: string[]; rows: string[][]; align: ('left' | 'right')[]; total: boolean[] }

const UL = /^\s*[-*•]\s+(.*)$/
const OL = /^\s*(\d+)[.)]\s+(.*)$/
// Οριζόντια γραμμή («---»): στη συνομιλία δεν ζωγραφίζεται, χωρίζει μόνο.
const HR = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/
// Συνέχεια σημείου λίστας: γραμμή με εσοχή αμέσως μετά από σημείο.
const CONT = /^\s{2,}\S/
const H = /^\s*#{1,4}\s+(.*)$/
const SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/
const bare = (c: string) => c.replace(/\*\*/g, '').trim()
/** Ποσό, ποσοστό, ημερομηνία ή σκέτος αριθμός: στοιχίζεται δεξιά και δεν σπάει. */
export const isAmount = (cell: string): boolean => /^[−\-+]?\s?[\d][\d.,/\s]*\s?(€|%)?$/.test(bare(cell))
const cells = (line: string) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim())

/** Το κείμενο της απάντησης σε μπλοκ. */
export function parseAnswer(text: string): AnswerBlock[] {
  const lines = (text || '').replace(/\r\n?/g, '\n').split('\n')
  const out: AnswerBlock[] = []
  let para: string[] = []
  const flush = () => { if (para.length) out.push({ t: 'p', text: para.join('\n') }); para = [] }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim()) { flush(); continue }
    // Πίνακας: γραμμή με «|» και αμέσως μετά το διαχωριστικό «|---|».
    if (line.includes('|') && i + 1 < lines.length && SEP.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      flush()
      const head = cells(line)
      const seps = cells(lines[i + 1])
      const rows: string[][] = []
      i += 2
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(cells(lines[i++]))
      i--
      // Στοίχιση: ό,τι δήλωσε το μοντέλο («--:»), αλλιώς δεξιά όταν όλα τα
      // μη κενά κελιά της στήλης είναι ποσά.
      const align = head.map((_, c) => {
        const sep = seps[c] ?? ''
        if (/-:$/.test(sep)) return 'right' as const
        if (/^:-/.test(sep)) return 'left' as const
        const col = rows.map(r => r[c] ?? '').filter(x => bare(x))
        return col.length && col.every(isAmount) ? 'right' as const : 'left' as const
      })
      const total = rows.map(r => /^(σύνολο|συνολο|total)(?!\p{L})/iu.test(bare(r[0] ?? '')))
      out.push({ t: 'table', head, rows, align, total })
      continue
    }
    if (HR.test(line)) { flush(); continue }
    // Η εσοχή μετά από σημείο λίστας είναι συνέχεια του σημείου, όχι νέα παράγραφος.
    const prev = out[out.length - 1]
    if (!para.length && prev && (prev.t === 'ul' || prev.t === 'ol') && CONT.test(line) && !UL.test(line) && !OL.test(line)) {
      prev.items[prev.items.length - 1] += ` ${line.trim()}`
      continue
    }
    const h = H.exec(line)
    if (h) { flush(); out.push({ t: 'h', text: h[1].trim() }); continue }
    const ul = UL.exec(line), ol = ul ? null : OL.exec(line)
    if (ul || ol) {
      flush()
      const t: 'ul' | 'ol' = ul ? 'ul' : 'ol'
      const last = out[out.length - 1]
      const item = (ul ? ul[1] : ol![2]).trim()
      const start = ol ? Number(ol[1]) : 1
      if (last && (last.t === 'ul' || last.t === 'ol') && last.t === t) last.items.push(item)
      else out.push(t === 'ul' ? { t: 'ul', items: [item] } : { t: 'ol', items: [item], ...(start > 1 ? { start } : {}) })
      continue
    }
    // Συνέχεια λίστας χωρίς κενή γραμμή κλείνει τη λίστα· νέα παράγραφος.
    para.push(line.trim())
  }
  flush()
  return out
}

/** Ένα κομμάτι γραμμής: απλό κείμενο, έντονο ή πλάγιο. */
export type InlinePart = string | { b: string } | { i: string }

// Έντονα: `**…**` ή `__…__`. Πλάγια: `*…*` με γράμμα ακριβώς μέσα στα αστεράκια,
// ώστε το «2 * 3» και το «*» μιας υποσημείωσης να μένουν κείμενο.
const INLINE = /\*\*(.+?)\*\*|__(.+?)__|(?<![\p{L}\d*])\*(?=\S)([^*\n]+?)(?<=\S)\*(?![\p{L}\d*])/gu

/** Τα κομμάτια μιας γραμμής: απλό κείμενο, έντονο (`**…**`) ή πλάγιο (`*…*`). */
export function inlineParts(text: string): InlinePart[] {
  const out: InlinePart[] = []
  const re = new RegExp(INLINE.source, INLINE.flags)
  let at = 0
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > at) out.push(text.slice(at, m.index))
    out.push(m[3] !== undefined ? { i: m[3] } : { b: m[1] ?? m[2] })
    at = m.index + m[0].length
  }
  if (at < text.length || !out.length) out.push(text.slice(at))
  return out
}

/** Το καθαρό κείμενο για αντιγραφή: χωρίς σύμβολα markdown. */
export function plainAnswer(text: string): string {
  return parseAnswer(text).map(b => {
    const flat = (s: string) => inlineParts(s).map(p => (typeof p === 'string' ? p : 'b' in p ? p.b : p.i)).join('')
    if (b.t === 'p' || b.t === 'h') return flat(b.text)
    if (b.t === 'ul') return b.items.map(x => `• ${flat(x)}`).join('\n')
    if (b.t === 'ol') return b.items.map((x, k) => `${(b.start ?? 1) + k}. ${flat(x)}`).join('\n')
    return [b.head, ...b.rows].map(r => r.map(flat).join('\t')).join('\n')
  }).join('\n')
}
