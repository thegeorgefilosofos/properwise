'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΜΕΤΡΗΤΗΣ: ΠΟΣΟ ΑΠΟ ΤΟ ΟΛΟ
// ─────────────────────────────────────────────────────────────────────────
// Ο γραμμικός μετρητής της εφαρμογής είναι το `Bar` του components/Theme.tsx
// (μία αυλακιά, ένα ή πολλά γεμίσματα, ρόλος `meter`). Εδώ ζει η κυκλική του
// μορφή, για τη μικρή θέση δίπλα σε έναν τίτλο: «η χρονιά σου, 7 από 9».
//
// ΧΩΡΙΣ ΜΠΛΕ (21/12/2026). Το τόξο ήταν στο --accent, δηλαδή στο χρώμα του
// κουμπιού: διαβαζόταν ως κάτι που πατιέται. Τώρα μελάνι στην πρόοδο και
// πράσινο μόνο όταν η χρονιά είναι έτοιμη, με το σημάδι ✓ δίπλα στο χρώμα.
// Η αυλακιά είναι η γραμμή-χάρακας.
// ═══════════════════════════════════════════════════════════════════════════

export function Ring({ ratio, ready, size = 40 }: { ratio: number; ready: boolean; size?: number }) {
  const S = size, STROKE = size >= 32 ? 4 : 2.5
  const R = (S - STROKE) / 2, C = 2 * Math.PI * R
  const r = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0))
  return (
    <svg data-chart="ring" width={S} height={S} viewBox={`0 0 ${S} ${S}`} aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx={S / 2} cy={S / 2} r={R} fill="none" stroke="var(--hairline)" strokeWidth={STROKE} />
      <circle cx={S / 2} cy={S / 2} r={R} fill="none" stroke={ready ? 'var(--positive)' : 'var(--text-primary)'} strokeWidth={STROKE}
        strokeLinecap="round" strokeDasharray={`${C * r} ${C}`} transform={`rotate(-90 ${S / 2} ${S / 2})`}
        style={{ transition: 'stroke-dasharray 0.4s ease' }} />
      {ready && <path d="M14 20.5l4 4 8-8.5" transform={size === 40 ? undefined : `scale(${size / 40})`} fill="none" stroke="var(--positive)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  )
}
