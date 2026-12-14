// ═══════════════════════════════════════════════════════════════════════════
// ΣΥΝΗΜΜΕΝΟ PDF ΣΕ ΛΟΓΑΡΙΑΣΜΟ ΜΕ EMAIL
// ─────────────────────────────────────────────────────────────────────────
// Πολλοί πάροχοι στέλνουν σώμα «ο λογαριασμός σας επισυνάπτεται» και το ποσό
// μόνο στο PDF. Το συνημμένο ζητιέται ΟΠΩΣ ΤΟ ΣΩΜΑ (lib/inbound/fetchBody.ts):
// από τον πάροχο, με το δικό μας κλειδί, ποτέ από το σώμα του webhook.
//
// ΤΙ ΚΡΑΤΙΕΤΑΙ: ΤΙΠΟΤΑ ΠΑΡΑΠΑΝΩ. Τα bytes ζουν στη μνήμη όσο διαβάζεται το
// κείμενο· δεν γράφονται σε αποθήκη ή βάση. Στη βάση μπαίνει ό,τι έμπαινε και
// πριν (ποσό, ημερομηνία, κατηγορία) και το πλήθος των συνημμένων.
//
// ΟΡΙΑ: ως 5 MB και ως τρία PDF ανά μήνυμα. Ενας λογαριασμός είναι λίγες
// δεκάδες KB· ό,τι είναι πολύ μεγαλύτερο δεν είναι λογαριασμός ακινήτου.
//
// Ε9 Ή ΠΡΑΞΗ ΕΝΦΙΑ ΔΕΝ ΕΙΝΑΙ ΔΑΠΑΝΗ. Γίνεται στοιχείο των Εισερχομένων που
// ανοίγει τη μαζική εισαγωγή του myAADE· εκεί ο ιδιοκτήτης ξαναδίνει το αρχείο
// και η εισαγωγή κάνει τους δικούς της ελέγχους.
// ═══════════════════════════════════════════════════════════════════════════
import { extractPdfText } from '@/lib/pdf/pdfText';
import { detectDocKind } from '@/lib/myaade/detect';
import { API_ROOT } from './fetchBody';
import type { AttachmentMeta } from './event';

/** Το ανώτατο μέγεθος συνημμένου που κατεβαίνει. */
export const MAX_PDF_BYTES = 5 * 1024 * 1024;
/** Πόσα PDF ανά μήνυμα διαβάζονται. */
export const MAX_PDFS = 3;

/** Η κατηγορία με την οποία γράφεται στα Εισερχόμενα ένα έγγραφο myAADE. */
export const MYAADE_INBOX_CATEGORY = {
  e9: 'Ε9 (myAADE)',
  enfia_act: 'Πράξη ΕΝΦΙΑ (myAADE)',
} as const;
export type MyaadeInboxKind = keyof typeof MYAADE_INBOX_CATEGORY;

/** Το είδος myAADE μιας γραμμής των Εισερχομένων, από την κατηγορία της. */
export function myaadeKindOf(category: string | null | undefined): MyaadeInboxKind | null {
  for (const k of Object.keys(MYAADE_INBOX_CATEGORY) as MyaadeInboxKind[]) {
    if (MYAADE_INBOX_CATEGORY[k] === category) return k;
  }
  return null;
}

/**
 * Η ΣΗΜΕΙΩΣΗ ΤΟΥ ΣΥΝΗΜΜΕΝΟΥ, ΧΩΡΙΣ ΙΣΧΥΡΙΣΜΟ ΠΡΟΕΛΕΥΣΗΣ (αξιολόγηση #748). Δεν
 * κρατιέται στη βάση από πού ήρθε το ποσό (σώμα ή PDF)· μια φράση «διαβάστηκε
 * από το PDF» θα ήταν μαντεψιά. Η προέλευση θέλει στήλη, δηλαδή μετανάστευση.
 */
export const ATTACHMENT_NOTE = 'Το μήνυμα έχει συνημμένο· το ποσό να ελεγχθεί με τον λογαριασμό.';

export const isPdf = (a: AttachmentMeta): boolean =>
  a.contentType === 'application/pdf' || /\.pdf$/i.test(a.filename);

/** Τα PDF που αξίζει να ζητηθούν: με γνωστό μέγεθος κάτω από το όριο ή άγνωστο. */
export const pdfCandidates = (files: readonly AttachmentMeta[]): AttachmentMeta[] =>
  files.filter(a => isPdf(a) && (a.size === null || a.size <= MAX_PDF_BYTES)).slice(0, MAX_PDFS);

/** Η διεύθυνση ενός συνημμένου στον πάροχο. */
export const attachmentUrl = (emailId: string, attachmentId: string): string =>
  `${API_ROOT}/emails/receiving/${encodeURIComponent(emailId)}/attachments/${encodeURIComponent(attachmentId)}`;

export type AttachmentResult = { ok: true; bytes: Uint8Array } | { ok: false; reason: string };

/**
 * Τα bytes ενός συνημμένου. Πρώτα τα μεταδεδομένα από τον πάροχο με το κλειδί
 * μας, μετά η λήψη από τη διεύθυνση που δίνει εκείνος, ΧΩΡΙΣ το κλειδί: η
 * διεύθυνση λήψης είναι υπογεγραμμένη και άλλος οικοδεσπότης.
 */
export async function fetchAttachment(
  emailId: string, att: AttachmentMeta, apiKey: string | undefined, fetcher: typeof fetch = fetch,
): Promise<AttachmentResult> {
  const key = (apiKey || '').trim();
  if (!key) return { ok: false, reason: 'χωρίς κλειδί παρόχου' };
  let res: Response;
  try {
    res = await fetcher(attachmentUrl(emailId, att.id), { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' } });
  } catch { return { ok: false, reason: 'ο πάροχος δεν απάντησε' }; }
  if (!res.ok) return { ok: false, reason: `ο πάροχος απάντησε ${res.status}` };
  let data: Record<string, unknown>;
  try { const j = await res.json(); data = j && typeof j === 'object' ? j as Record<string, unknown> : {}; } catch { return { ok: false, reason: 'η απάντηση δεν ήταν JSON' }; }
  if (typeof data.size === 'number' && data.size > MAX_PDF_BYTES) return { ok: false, reason: 'πάνω από το όριο' };
  const href = typeof data.download_url === 'string' ? data.download_url : '';
  if (!/^https:\/\//i.test(href)) return { ok: false, reason: 'χωρίς διεύθυνση λήψης' };
  let file: Response;
  try { file = await fetcher(href); } catch { return { ok: false, reason: 'η λήψη δεν απάντησε' }; }
  if (!file.ok) return { ok: false, reason: `η λήψη απάντησε ${file.status}` };
  const declared = Number(file.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_PDF_BYTES) return { ok: false, reason: 'πάνω από το όριο' };
  let bytes: Uint8Array;
  try { bytes = new Uint8Array(await file.arrayBuffer()); } catch { return { ok: false, reason: 'η λήψη διακόπηκε' }; }
  if (bytes.length > MAX_PDF_BYTES) return { ok: false, reason: 'πάνω από το όριο' };
  return { ok: true, bytes };
}

export interface PdfReading {
  /** Ε9 ή πράξη ΕΝΦΙΑ ανάμεσα στα συνημμένα, αλλιώς null. */
  myaade: MyaadeInboxKind | null;
  /** Το κείμενο των PDF για τον αναγνώστη λογαριασμών· κενό όταν βρέθηκε έγγραφο myAADE. */
  text: string;
  /** Πόσα PDF έδωσαν κείμενο. */
  read: number;
}

/** Το κείμενο και το είδος των PDF. Σκουπίδι ή κρυπτογραφημένο δεν ρίχνει τίποτα. */
export function readPdfAttachments(files: readonly Uint8Array[]): PdfReading {
  const texts: string[] = [];
  for (const bytes of files) {
    let lines: string[];
    try {
      const r = extractPdfText(bytes);
      if (r.failure) continue;
      lines = r.lines;
    } catch { continue; }
    const kind = detectDocKind(lines);
    if (kind === 'e9' || kind === 'enfia_act') return { myaade: kind, text: '', read: texts.length + 1 };
    texts.push(lines.join('\n'));
  }
  return { myaade: null, text: texts.join('\n\n'), read: texts.length };
}
