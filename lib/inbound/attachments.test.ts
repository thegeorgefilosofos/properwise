// npx tsx lib/inbound/attachments.test.ts
//
// Συνημμένο PDF σε λογαριασμό με email: ζητιέται όπως το σώμα, με το δικό μας
// κλειδί, ως 5 MB. Ε9 ή πράξη ΕΝΦΙΑ γίνεται στοιχείο των Εισερχομένων που
// ανοίγει τη μαζική εισαγωγή· οτιδήποτε άλλο περνά στον αναγνώστη λογαριασμών.
import PDFDocument from 'pdfkit';
import {
  MAX_PDF_BYTES, isPdf, pdfCandidates, fetchAttachment, readPdfAttachments, attachmentUrl,
  MYAADE_INBOX_CATEGORY, myaadeKindOf, ATTACHMENT_NOTE,
} from './attachments';
import { API_ROOT } from './fetchBody';
import type { AttachmentMeta } from './event';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

const meta = (o: Partial<AttachmentMeta> = {}): AttachmentMeta =>
  ({ id: 'att_1', filename: 'bill.pdf', contentType: 'application/pdf', size: null, ...o });

function pdf(lines: string[]): Promise<Uint8Array> {
  return new Promise(resolve => {
    const doc = new PDFDocument({ compress: true });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(new Uint8Array(Buffer.concat(chunks))));
    doc.font('node_modules/pdfmake/fonts/Roboto/Roboto-Regular.ttf');
    for (const l of lines) doc.text(l);
    doc.end();
  });
}

type Answer = { status?: number; json?: unknown; bytes?: Uint8Array; length?: string; throws?: boolean };
function stub(answers: Record<string, Answer>) {
  const seen: { url: string; auth?: string }[] = [];
  const fetcher = (async (url: string, init?: { headers?: Record<string, string> }) => {
    seen.push({ url: String(url), auth: init?.headers?.Authorization });
    const a = answers[String(url)];
    if (!a || a.throws) throw new Error('δίκτυο');
    const status = a.status ?? 200;
    return {
      ok: status < 400, status,
      headers: { get: (h: string) => (h.toLowerCase() === 'content-length' ? a.length ?? (a.bytes ? String(a.bytes.length) : null) : null) },
      json: async () => a.json,
      arrayBuffer: async () => (a.bytes ?? new Uint8Array()).buffer,
    };
  }) as unknown as typeof fetch;
  return { fetcher, seen };
}

void (async () => {
  ok(MAX_PDF_BYTES === 5 * 1024 * 1024, 'το όριο είναι 5 MB');
  ok(isPdf(meta()), 'application/pdf είναι PDF');
  ok(isPdf(meta({ contentType: 'application/octet-stream', filename: 'ΛΟΓΑΡΙΑΣΜΟΣ.PDF' })), 'κατάληξη .pdf με γενικό τύπο είναι PDF');
  ok(!isPdf(meta({ contentType: 'image/png', filename: 'logo.png' })), 'εικόνα δεν είναι PDF');
  ok(pdfCandidates([meta(), meta({ id: 'big', size: MAX_PDF_BYTES + 1 }), meta({ id: 'png', contentType: 'image/png', filename: 'a.png' })]).map(a => a.id).join() === 'att_1',
    'μόνο PDF κάτω από το όριο');
  ok(pdfCandidates([1, 2, 3, 4, 5].map(i => meta({ id: `a${i}` }))).length === 3, 'ως τρία συνημμένα ανά μήνυμα');

  const ID = 'em_1';
  const url = attachmentUrl(ID, 'att_1');
  ok(url === `${API_ROOT}/emails/receiving/em_1/attachments/att_1`, 'η διεύθυνση του συνημμένου στον πάροχο');

  const bill = await pdf(['ΔΕΗ Λογαριασμός', 'Αριθμός παροχής: 1 23456789-01 7', 'Πληρωτέο ποσό 87,45€', 'Ημερομηνία λήξης 20/11/2026']);
  {
    const { fetcher, seen } = stub({ [url]: { json: { download_url: 'https://files.example.com/a.pdf', size: bill.length } }, 'https://files.example.com/a.pdf': { bytes: bill } });
    const r = await fetchAttachment(ID, meta(), 'KEY', fetcher);
    ok(r.ok && r.bytes.length === bill.length, 'το PDF ήρθε');
    ok(seen[0].auth === 'Bearer KEY', 'η πρώτη κλήση με το δικό μας κλειδί');
    ok(seen[1]?.auth === undefined, 'ΤΟ ΚΛΕΙΔΙ ΔΕΝ ΠΑΕΙ ΣΤΗ ΔΙΕΥΘΥΝΣΗ ΛΗΨΗΣ');
  }
  {
    const r = await fetchAttachment(ID, meta(), '', stub({}).fetcher);
    ok(!r.ok && r.reason === 'χωρίς κλειδί παρόχου', 'χωρίς κλειδί δεν ζητιέται');
  }
  {
    const { fetcher, seen } = stub({ [url]: { json: { download_url: 'https://files.example.com/a.pdf', size: MAX_PDF_BYTES + 1 } } });
    const r = await fetchAttachment(ID, meta(), 'KEY', fetcher);
    ok(!r.ok && seen.length === 1, 'πάνω από 5 MB κατά τον πάροχο: δεν κατεβαίνει');
  }
  {
    const { fetcher } = stub({ [url]: { json: { download_url: 'https://files.example.com/a.pdf' } }, 'https://files.example.com/a.pdf': { bytes: bill, length: String(MAX_PDF_BYTES + 10) } });
    ok(!(await fetchAttachment(ID, meta(), 'KEY', fetcher)).ok, 'πάνω από 5 MB κατά την κεφαλίδα: δεν διαβάζεται');
  }
  {
    const { fetcher } = stub({ [url]: { json: { download_url: 'http://files.example.com/a.pdf' } } });
    ok(!(await fetchAttachment(ID, meta(), 'KEY', fetcher)).ok, 'διεύθυνση λήψης χωρίς https: όχι');
  }
  {
    const { fetcher } = stub({ [url]: { status: 404 } });
    const r = await fetchAttachment(ID, meta(), 'KEY', fetcher);
    ok(!r.ok && r.reason === 'ο πάροχος απάντησε 404', 'σφάλμα του παρόχου με τον κωδικό του');
  }
  {
    const r = await fetchAttachment(ID, meta(), 'KEY', stub({}).fetcher);
    ok(!r.ok && r.reason === 'ο πάροχος δεν απάντησε', 'δίκτυο που πέφτει: χωρίς λεπτομέρειες');
  }

  // ── Ανάγνωση ─────────────────────────────────────────────────────────────
  {
    const r = readPdfAttachments([bill]);
    ok(r.myaade === null, 'λογαριασμός: όχι έγγραφο myAADE');
    ok(r.text.includes('87,45') && r.text.includes('Πληρωτέο'), 'το κείμενο του λογαριασμού περνά στον αναγνώστη');
    ok(r.read === 1, 'ένα PDF διαβάστηκε');
  }
  {
    const e9 = await pdf(['ΒΕΒΑΙΩΣΗ ΔΗΛΩΘΕΙΣΑΣ ΠΕΡΙΟΥΣΙΑΚΗΣ ΚΑΤΑΣΤΑΣΗΣ', 'Ε9 2026', 'Στοιχεία ακινήτων']);
    const r = readPdfAttachments([bill, e9]);
    ok(r.myaade === 'e9', 'Ε9: αναγνωρίζεται');
    ok(r.text === '', 'Ε9: κανένα κείμενο στον αναγνώστη λογαριασμών');
  }
  {
    const act = await pdf(['ΠΡΑΞΗ ΔΙΟΙΚΗΤΙΚΟΥ ΠΡΟΣΔΙΟΡΙΣΜΟΥ ΦΟΡΟΥ', 'ΕΝΦΙΑ 2026']);
    ok(readPdfAttachments([act]).myaade === 'enfia_act', 'πράξη ΕΝΦΙΑ: αναγνωρίζεται');
  }
  {
    const r = readPdfAttachments([new TextEncoder().encode('όχι pdf')]);
    ok(r.myaade === null && r.text === '' && r.read === 0, 'σκουπίδι: τίποτα, χωρίς σφάλμα');
  }

  // ── Το στοιχείο των Εισερχομένων ─────────────────────────────────────────
  ok(myaadeKindOf(MYAADE_INBOX_CATEGORY.e9) === 'e9', 'η κατηγορία του Ε9 διαβάζεται πίσω');
  ok(myaadeKindOf(MYAADE_INBOX_CATEGORY.enfia_act) === 'enfia_act', 'η κατηγορία της πράξης διαβάζεται πίσω');
  ok(myaadeKindOf('Ρεύμα') === null && myaadeKindOf(null) === null, 'κάθε άλλη κατηγορία: τίποτα');
  ok(ATTACHMENT_NOTE === 'Το μήνυμα έχει συνημμένο· το ποσό να ελεγχθεί με τον λογαριασμό.', 'χωρίς αποθηκευμένη προέλευση, το κείμενο δεν ισχυρίζεται ότι το ποσό ήρθε από το PDF');

  console.log(`\ninbound/attachments.ts — ${p} passed, ${f} failed`);
  if (f > 0) process.exit(1);
  console.log('όλα πέρασαν');
})();
