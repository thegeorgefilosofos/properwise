'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΤΙΜΕΣ ΤΟΥ ΦΑΚΕΛΟΥ ΣΤΑ ΑΓΓΛΙΚΑ, ΧΩΡΙΣ ΝΑ ΑΛΛΑΞΕΙ Η ΤΙΜΗ (φάση 10)
// ─────────────────────────────────────────────────────────────────────────
// Είδος, ράφι, φάκελος και προέλευση είναι ελληνικές λέξεις ΠΟΥ ΦΙΛΤΡΑΡΟΥΝ
// και γίνονται ονόματα αρχείων: μένουν ως έχουν. Εδώ μόνο ΦΑΙΝΟΝΤΑΙ αγγλικά,
// από τις λίστες του λεξικού (lib/i18n/en/app/archive.ts), στην ίδια σειρά με
// τις ελληνικές. Στα ελληνικά η συνάρτηση επιστρέφει την ίδια τιμή.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useMemo } from 'react';
import { useAppEn } from '@/lib/i18n/appEn';
import { KINDS } from '@/lib/archive/naming';
import { ARCHIVE_FOLDERS } from '@/lib/archive/folders';
import { NO_PROVIDER, NO_YEAR, PHOTOS } from '@/lib/archive/tree';
import { ARCHIVE_CATEGORIES, FOLDERS, type Choice } from '@/lib/billing/documents';
import { PHOTO_CATEGORIES } from '@/lib/billing/scanPrompt';
import { navLabel } from '@/lib/nav/labels';
import type { ArchiveEn } from '@/lib/i18n/en/app/archive';

/** Ο πίνακας «ελληνική τιμή → αγγλική ονομασία». Καθαρή συνάρτηση, για τη δοκιμή. */
export function archiveShowMap(AR: ArchiveEn): Map<string, string> {
  const m = new Map<string, string>();
  FOLDERS.forEach(f => m.set(f.label, AR.folders[f.key]));
  ARCHIVE_FOLDERS.forEach(f => m.set(f.label, AR.archiveFolders[f.key]));
  KINDS.forEach((k, i) => m.set(k, AR.kinds[i]));
  PHOTO_CATEGORIES.forEach((k, i) => m.set(k, AR.photoCats[i]));
  ARCHIVE_CATEGORIES.forEach((k, i) => m.set(k, AR.categories[i]));
  m.set(NO_PROVIDER, AR.noProvider);
  m.set(NO_YEAR, AR.noYear);
  m.set(PHOTOS, AR.photos);
  for (const id of Object.keys(AR.origin)) m.set(navLabel(id), AR.origin[id]);
  return m;
}

/** `show(τιμή)`: η αγγλική ονομασία στα αγγλικά, η ίδια τιμή στα ελληνικά. */
export function useArchiveShow(): (v: string) => string {
  const AR = useAppEn('archive');
  const m = useMemo(() => (AR ? archiveShowMap(AR) : null), [AR]);
  return useCallback((v: string) => m?.get(v) ?? v, [m]);
}

/** Οι επιλογές ραφιού (archiveOptions) με αγγλική ετικέτα και επικεφαλίδα· η τιμή μένει. */
export function useArchiveChoices(): (opts: Choice[]) => Choice[] {
  const AR = useAppEn('archive');
  const show = useArchiveShow();
  return useMemo(() => (opts: Choice[]) => (AR
    ? opts.map(o => ({ ...o, label: show(o.value) === o.value ? show(o.label) : show(o.value), ...(o.header ? { header: show(o.header) } : {}) }))
    : opts), [AR, show]);
}
