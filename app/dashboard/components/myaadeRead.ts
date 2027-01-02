// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΔΙΑΒΑΣΜΑ ΤΟΥ Ε9 Ή ΤΗΣ ΠΡΑΞΗΣ, ΜΙΑ ΦΟΡΑ ΓΙΑ ΔΥΟ ΟΘΟΝΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Από το αρχείο στο `MyAadeImport`, ή στον λόγο που δεν διαβάστηκε. Το καλούν
// το παράθυρο της εισαγωγής (MyaadeImport.tsx) και η πρώτη είσοδος του νέου
// χρήστη (E9Onboard.tsx), ώστε οι δύο να διαβάζουν και να αρνούνται με τον
// ίδιο τρόπο:
//   · PDF: το κείμενο βγαίνει ΣΤΗ ΣΥΣΚΕΥΗ (lib/myaade/readPdf.ts) και το
//     διαβάζουν οι αναλυτές κανόνων (lib/myaade/parse.ts), χωρίς AI.
//   · ΦΩΤΟΓΡΑΦΙΑ: AI στον διακομιστή (scanDoc.ts: scanPhotoList), με αυστηρό
//     έλεγχο της απάντησης (lib/myaade/photo.ts). Η εικόνα δεν αποθηκεύεται.
// ΜΙΑ ΠΡΟΤΑΣΗ ΣΤΗΝ ΟΘΟΝΗ, Η ΕΞΗΓΗΣΗ ΣΤΟ ⓘ (`info`).
// ═══════════════════════════════════════════════════════════════════════════
import { MAX_SCAN_MB, scanPhotoList, scanPaper } from './scanDoc';
import { isPhotoFile } from '@/lib/myaade/accept';
import { athensParts } from '@/lib/core/time';
import { parseMyaadeLines, INCOME_TAX_REASON, WRONG_DOC_TITLE, WANT_DOC } from '@/lib/myaade/parse';
import { parsePhotoReply, PHOTO_ASK } from '@/lib/myaade/photo';
import { parsePaperReply, PAPER_ASK, type PaperProperty } from '@/lib/myaade/paper';
import { readPdfText, PdfReadError } from '@/lib/myaade/readPdf';
import type { MyAadeImport } from '@/lib/myaade/types';

// Κάθε αποτυχία: τίτλος μιας γραμμής στην οθόνη, η εξήγηση πίσω από το ⓘ.
// Ο ΚΩΔΙΚΟΣ (`code`) λέει το είδος χωρίς λέξεις: με αυτόν η αγγλική εφαρμογή
// γράφει τη δική της πρόταση (lib/i18n/en/app/myaade.ts, `fail`).
export type FailureCode = 'too_big' | 'not_pdf' | 'encrypted' | 'no_text' | 'wrong_doc' | 'quota' | 'format' | 'big_photo'
  | 'unreadable' | 'unavailable' | 'no_properties' | 'e9_unread' | 'act_unread' | 'pdf_unread';
export type Failure = { title: string; hint: string; info?: string; code?: FailureCode };
const PDF_FAILURE: Record<'encrypted' | 'no_text' | 'not_pdf', Failure> = {
  not_pdf: { code: 'not_pdf', title: 'Δεν είναι PDF', hint: WANT_DOC },
  encrypted: { code: 'encrypted', title: 'Το PDF είναι κλειδωμένο', hint: 'Κατέβασέ το ξανά από το myAADE, χωρίς κωδικό.' },
  no_text: { code: 'no_text', title: 'Το PDF είναι σάρωση', hint: 'Ανέβασε το PDF όπως το αποθηκεύεις από το myAADE ή μια φωτογραφία της σελίδας.' },
};
/** Η άρνηση εγγράφου: ίδιος τίτλος για PDF και φωτογραφία, ο λόγος πίσω από το ⓘ. */
export const wrongDoc = (reason: string): Failure => ({ code: 'wrong_doc', title: WRONG_DOC_TITLE, hint: WANT_DOC, info: reason });
/** Γιατί δεν διαβάστηκε η φωτογραφία, με το κείμενο του διακομιστή όπου υπάρχει (όριο σαρώσεων). */
function photoFailure(error: string | undefined, text: string | undefined): Failure {
  if (error === 'quota') return { code: 'quota', title: 'Έφτασες το όριο σαρώσεων', hint: text || 'Ανέβασε το PDF: διαβάζεται στη συσκευή.' };
  if (error === 'format') return { code: 'format', title: 'Δεν διαβάζεται αυτό το αρχείο', hint: text || WANT_DOC };
  if (error === 'big') return { code: 'big_photo', title: 'Πολύ μεγάλη φωτογραφία', hint: 'Τράβηξέ την ξανά ή ανέβασε το PDF.' };
  if (error === 'unreadable') return { code: 'unreadable', title: 'Η φωτογραφία δεν διαβάστηκε', hint: 'Τράβηξέ την ξανά, ίσια και με καλό φως, ή ανέβασε το PDF.' };
  return { code: 'unavailable', title: 'Η ανάγνωση δεν είναι διαθέσιμη τώρα', hint: 'Δοκίμασε ξανά σε λίγο ή ανέβασε το PDF.' };
}

/** Πού βρίσκεται η ανάγνωση: φωτογραφία, άνοιγμα PDF, σελίδα, αναγνώριση. */
export type ReadStage =
  | { stage: 'photo' }
  | { stage: 'open' }
  | { stage: 'page'; page: number; pages: number }
  | { stage: 'parse' };

export type ReadOutcome = { ok: true; doc: MyAadeImport } | { ok: false; failure: Failure };

/** Διαβάζει το αρχείο ως Ε9 ή πράξη ΕΝΦΙΑ. Δεν γράφει τίποτα πουθενά. */
export async function readMyaadeFile(f: File, onStage: (s: ReadStage) => void): Promise<ReadOutcome> {
  if (f.size > MAX_SCAN_MB * 1024 * 1024) return { ok: false, failure: { code: 'too_big', title: 'Πολύ μεγάλο αρχείο', hint: `Δεχόμαστε έως ${MAX_SCAN_MB} MB.`, info: 'Το Ε9 και η πράξη του myAADE είναι λίγες σελίδες.' } };
  if (isPhotoFile(f)) {
    onStage({ stage: 'photo' });
    const res = await scanPhotoList(f, 'myaade_photo', PHOTO_ASK);
    if (res.error || res.reply === undefined) return { ok: false, failure: photoFailure(res.error, res.errorText) };
    const parsed = parsePhotoReply(res.reply, athensParts().year);
    if (parsed.status === 'unrecognized') return { ok: false, failure: parsed.kind === 'unknown' ? wrongDoc(parsed.reason) : { code: 'no_properties', title: 'Δεν βρήκαμε ακίνητα', hint: parsed.reason } };
    return { ok: true, doc: parsed.doc };
  }
  onStage({ stage: 'open' });
  try {
    const res = await readPdfText(f, (page, pages) => onStage({ stage: 'page', page, pages }));
    if (res.failure) return { ok: false, failure: PDF_FAILURE[res.failure] };
    onStage({ stage: 'parse' });
    const parsed = parseMyaadeLines(res.lines);
    if (parsed.status === 'unrecognized') {
      return { ok: false, failure: parsed.kind === 'unknown' ? wrongDoc(parsed.reason)
        : { code: parsed.kind === 'e9' ? 'e9_unread' : 'act_unread', title: parsed.kind === 'e9' ? 'Το Ε9 δεν διαβάστηκε' : 'Η πράξη δεν διαβάστηκε', hint: 'Κατέβασέ το ξανά από το myAADE ή ανέβασε μια φωτογραφία του.', info: parsed.reason } };
    }
    return { ok: true, doc: parsed.doc };
  } catch (e) {
    // Μόνο το είδος της αποτυχίας: τίποτα από το περιεχόμενο δεν καταγράφεται.
    return { ok: false, failure: { code: 'pdf_unread', title: 'Το PDF δεν διαβάστηκε', hint: 'Κατέβασέ το ξανά από το myAADE και ξαναδοκίμασε.', info: e instanceof PdfReadError ? e.message : undefined } };
  }
}

export type PaperOutcome = ReadOutcome | { ok: true; paper: PaperProperty };
/** Ό,τι κι αν έφταιξε, ο δρόμος της διεύθυνσης είναι ανοιχτός από κάτω. */
const paperFailure = (f: Failure): Failure => ({ ...f, hint: 'Δοκίμασε άλλο αρχείο ή γράψε τη διεύθυνση.' });

/**
 * ΤΟ ΠΡΩΤΟ ΑΚΙΝΗΤΟ ΑΠΟ ΟΠΟΙΟ ΧΑΡΤΙ ΥΠΑΡΧΕΙ (01/01/2027): λογαριασμός ρεύματος,
 * μισθωτήριο, Ε9 ή πράξη ΕΝΦΙΑ.
 *
 * ΤΟ PDF ΤΟΥ myAADE ΔΕΝ ΦΕΥΓΕΙ ΑΠΟ ΤΗ ΣΥΣΚΕΥΗ, όπως γράφει η Πολιτική Απορρήτου.
 * Κάθε PDF διαβάζεται πρώτα εδώ. Στη σάρωση με AI πάει μόνο όταν το κείμενό του
 * δεν είναι έγγραφο της ΑΑΔΕ. PDF χωρίς κείμενο μπορεί να είναι σαρωμένο Ε9: δεν στέλνεται.
 */
export async function readPropertyPaper(f: File, onStage: (s: ReadStage) => void): Promise<PaperOutcome> {
  if (!isPhotoFile(f)) {
    const local = await readMyaadeFile(f, onStage);
    if (local.ok) return local;
    if (local.failure.code !== 'wrong_doc' || local.failure.info === INCOME_TAX_REASON) return local;
  }
  if (f.size > MAX_SCAN_MB * 1024 * 1024) return { ok: false, failure: paperFailure({ code: 'too_big', title: 'Πολύ μεγάλο αρχείο', hint: '' }) };
  onStage({ stage: 'photo' });
  const res = await scanPaper(f, PAPER_ASK);
  // Στο όριο των σαρώσεων το κείμενο του διακομιστή λέει ποιο όριο ήταν: μένει.
  if (res.error === 'quota') return { ok: false, failure: photoFailure(res.error, res.errorText) };
  if (res.error || res.reply === undefined) return { ok: false, failure: paperFailure(photoFailure(res.error, res.errorText)) };
  const r = parsePaperReply(res.reply, athensParts().year);
  if (r.status === 'paper') return { ok: true, paper: r.paper };
  if (r.status === 'doc') return { ok: true, doc: r.doc };
  return { ok: false, failure: paperFailure({ code: 'no_properties', title: 'Δεν βρήκαμε το ακίνητο', hint: '', info: r.reason }) };
}
