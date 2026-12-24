// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ QR ΩΣ ΕΙΚΟΝΑ SVG, ΣΕ ΔΙΑΚΟΜΙΣΤΗ ΚΑΙ ΣΕ ΠΕΡΙΗΓΗΤΗ (23/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Δεν είναι γράφημα: είναι το ίδιο σύμβολο με το `drawQrToCanvas`, από το ίδιο
// lib/qr.ts (`qrSvg`), χωρίς canvas και χωρίς εξωτερική υπηρεσία. Το διαβάζουν
// η κάρτα «Ο σύνδεσμός σου για πελάτες» στον χώρο του λογιστή και το
// στιγμιότυπό της στο /logistes. Σκούρο μελάνι σε λευκό χαρτί σε ΚΑΘΕ θέμα
// (`--brand-ink` σε `--qr-paper`): ένα ανεστραμμένο QR δεν το διαβάζουν όλες οι
// κάμερες. Χωρίς `'use client'`: αποδίδεται και στον διακομιστή.
// ═══════════════════════════════════════════════════════════════════════════
import { qrSvg } from '@/lib/qr';
import { T } from './tokens';

export function QrMark({ text, size, label, className }: { text: string; size: number; label: string; className?: string }) {
  const q = qrSvg(text);
  if (!q) return null;
  const box = `0 0 ${q.size} ${q.size}`;
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={box} shapeRendering="crispEdges" className={className}
      style={{ display: 'block', flex: 'none', borderRadius: T.radius.inner }}>
      <rect width="100%" height="100%" fill="var(--qr-paper)" />
      <path d={q.d} fill="var(--brand-ink)" />
    </svg>
  );
}
