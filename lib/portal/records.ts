// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΣΤΟΙΧΕΙΑ ΤΗΣ ΠΥΛΗΣ, ΦΑΣΗ 2: ΤΙ ΕΓΙΝΕ, ΟΧΙ ΜΟΝΟ ΤΙ ΧΡΩΣΤΙΕΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// Η `get_portal_data` δίνει από το 20261211160000 έξι νέα κλειδιά: `paid`
// (εξοφλημένες δόσεις), `requests` (κατάσταση βλάβης), `documents`
// (κοινοποιημένα έγγραφα), `deposit`, `messages` και `contact`. Εδώ
// διαβάζονται αμυντικά: μια σελίδα που φτάνει πριν από τη μετανάστευση παίρνει
// κενές λίστες, όχι σφάλμα. Λάθος τύποι πετιούνται, δεν μαντεύονται.
//
// ΚΑΝΕΝΑΣ ΑΡΙΘΜΟΣ ΓΡΑΜΜΕΝΟΣ ΣΤΟ ΧΕΡΙ. Ποσά, ημερομηνίες και η παρακράτηση της
// εγγύησης βγαίνουν από τα δεδομένα και τους μορφοποιητές του lib/core. Η
// απόδειξη είναι PDF που φτιάχνεται στον περιηγητή από τα ίδια δεδομένα που
// βλέπει ο ενοικιαστής στην οθόνη (lib/pdf/pdfReport.ts): δεν αποθηκεύεται
// πουθενά και δεν έχει διεύθυνση.
// ═══════════════════════════════════════════════════════════════════════════
import { PAY_METHODS, payMethodIn } from '@/lib/rent/payMethods';
import { fe, grDate } from '@/lib/core/format';
import { roundHalfUp } from '@/lib/core/money';
import { MONTHS_NOM } from '@/lib/core/months';
import type { PdfReportModel, PdfRow } from '@/lib/pdf/pdfReport';

export interface PaidItem { year: number; month: number; amount: number; paid_on: string | null; method: string | null }
export type RequestStatus = 'new' | 'in_progress' | 'done';
export interface RequestItem { title: string; status: RequestStatus; created_at: string | null; in_progress_at: string | null; resolved_at: string | null }
export interface SharedDoc { id: string; name: string; category: string | null; date: string | null; mime: string | null }
export interface DepositInfo { amount: number | null; returned: boolean; return_date: string | null; return_amount: number | null }
export interface PortalMessage { kind: 'message' | 'notice'; body: string; created_at: string | null }
export interface PortalContact { kind: 'phone' | 'email'; value: string }

export interface PortalRecords {
  paid: PaidItem[];
  requests: RequestItem[];
  documents: SharedDoc[];
  deposit: DepositInfo | null;
  messages: PortalMessage[];
  contact: PortalContact | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : null);
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.map(obj).filter((x): x is Record<string, unknown> => x !== null) : []);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);
const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

/** Το γενικό όνομα ενός εγγράφου χωρίς τίτλο. Το αγγλικό έρχεται από τη σελίδα. */
export const UNNAMED_DOC = 'Έγγραφο';

/** Ό,τι έστειλε η βάση, χωρίς τίποτα που δεν στέκει. */
export function readRecords(raw: unknown): PortalRecords {
  const r = obj(raw) ?? {};
  const paid: PaidItem[] = list(r.paid).flatMap(p => {
    const year = num(p.year), month = num(p.month), amount = num(p.amount);
    if (year == null || month == null || amount == null || month < 1 || month > 12 || amount < 0) return [];
    return [{ year, month, amount, paid_on: str(p.paid_on), method: str(p.method) }];
  });
  const requests: RequestItem[] = list(r.requests).flatMap(q => {
    const title = str(q.title);
    if (!title) return [];
    const status: RequestStatus = q.status === 'in_progress' || q.status === 'done' ? q.status : 'new';
    return [{ title, status, created_at: str(q.created_at), in_progress_at: str(q.in_progress_at), resolved_at: str(q.resolved_at) }];
  });
  const documents: SharedDoc[] = list(r.documents).flatMap(d => {
    const id = typeof d.id === 'string' && UUID.test(d.id) ? d.id : null;
    if (!id) return [];
    return [{ id, name: str(d.name) ?? UNNAMED_DOC, category: str(d.category), date: str(d.date), mime: str(d.mime) }];
  });
  const dep = obj(r.deposit);
  const deposit: DepositInfo | null = dep ? {
    amount: num(dep.amount), returned: dep.returned === true,
    return_date: str(dep.return_date), return_amount: num(dep.return_amount),
  } : null;
  const messages: PortalMessage[] = list(r.messages).flatMap(m => {
    const body = str(m.body);
    if (!body) return [];
    return [{ kind: m.kind === 'notice' ? 'notice' as const : 'message' as const, body, created_at: str(m.created_at) }];
  });
  const c = obj(r.contact);
  const cv = c ? str(c.value) : null;
  const contact: PortalContact | null = c && cv && (c.kind === 'phone' || c.kind === 'email') ? { kind: c.kind, value: cv } : null;
  return { paid, requests, documents, deposit, messages, contact };
}

export interface RequestStep { key: 'received' | 'in_progress' | 'done'; at: string | null; reached: boolean }

/**
 * Τα τρία βήματα μιας βλάβης. Ολοκληρωμένη βλάβη έχει περάσει και από την
 * επισκευή, ακόμη κι αν ο ιδιοκτήτης πήγε κατευθείαν στο «Ολοκληρώθηκε»: τότε
 * το βήμα γράφεται χωρίς ημερομηνία, γιατί δεν την ξέρουμε.
 */
export function requestSteps(r: RequestItem): RequestStep[] {
  const started = r.status === 'in_progress' || r.status === 'done';
  return [
    { key: 'received', at: r.created_at, reached: true },
    { key: 'in_progress', at: started ? r.in_progress_at : null, reached: started },
    { key: 'done', at: r.status === 'done' ? r.resolved_at : null, reached: r.status === 'done' },
  ];
}

export interface DepositView {
  state: 'held' | 'returned';
  amount: number | null;
  returnAmount: number | null;
  returnDate: string | null;
  /** Ό,τι κρατήθηκε· μόνο όταν είναι γνωστά και τα δύο ποσά και διαφέρουν. */
  withheld: number | null;
}

/** Η εγγύηση όπως τη δείχνει η πύλη. Τίποτα όταν δεν υπάρχει τίποτα να πει. */
export function depositView(d: DepositInfo | null): DepositView | null {
  if (!d) return null;
  if (!d.returned && (d.amount == null || d.amount <= 0)) return null;
  const withheld = d.returned && d.amount != null && d.return_amount != null && d.return_amount < d.amount
    ? roundHalfUp(d.amount - d.return_amount, 2) : null;
  return {
    state: d.returned ? 'returned' : 'held',
    amount: d.amount != null && d.amount > 0 ? d.amount : null,
    returnAmount: d.returned ? d.return_amount : null,
    returnDate: d.returned ? d.return_date : null,
    withheld,
  };
}

const EMAIL = /^[^\s@:/<>"]+@[^\s@:/<>"]+\.[^\s@:/<>"]{2,}$/;

/** Σύνδεσμος για τον τρόπο επικοινωνίας, μόνο όταν η τιμή στέκει. */
export function contactHref(c: PortalContact | null): string | null {
  if (!c) return null;
  if (c.kind === 'email') return EMAIL.test(c.value) ? `mailto:${c.value}` : null;
  const digits = c.value.replace(/[\s().-]/g, '');
  return /^\+?\d{5,15}$/.test(digits) ? `tel:${digits}` : null;
}

/** Οι λέξεις των νέων ενοτήτων. Τα αγγλικά: `PORTAL_RECORDS_EN`, ίδια κλειδιά. */
export const PORTAL_RECORDS_EL = {
  paidTitle: 'Πληρωμές',
  paidEmpty: 'Δεν υπάρχουν ακόμη εξοφλημένες δόσεις.',
  receipt: 'Απόδειξη',
  receiptFailed: 'Η απόδειξη δεν δημιουργήθηκε. Νέα προσπάθεια σε λίγο.',
  requestsTitle: 'Αιτήματα',
  stepReceived: 'Παραλαβή',
  stepInProgress: 'Σε εξέλιξη',
  stepDone: 'Ολοκλήρωση',
  statusNew: 'Νέο',
  statusInProgress: 'Σε εξέλιξη',
  statusDone: 'Ολοκληρώθηκε',
  docsTitle: 'Έγγραφα',
  docOpen: 'Λήψη',
  docFailed: 'Το έγγραφο δεν άνοιξε. Νέα προσπάθεια σε λίγο.',
  docGone: 'Το έγγραφο δεν είναι πια κοινοποιημένο.',
  docLimit: 'Πολλές λήψεις μέσα σε μία ώρα. Νέα προσπάθεια αργότερα.',
  docUnnamed: 'Έγγραφο',
  messagesTitle: 'Από τον ιδιοκτήτη',
  notice: 'Ανακοίνωση',
  depositStatus: 'Κατάσταση εγγύησης',
  depositHeld: 'Σε κατοχή',
  depositReturned: 'Επεστράφη',
  depositReturn: 'Επιστροφή',
  depositWithheld: 'Παρακράτηση',
  contact: 'Επικοινωνία',
  contactPhone: 'Τηλέφωνο',
  contactEmail: 'Ηλεκτρονικό ταχυδρομείο',
};

// ── Η ΑΠΟΔΕΙΞΗ ─────────────────────────────────────────────────────────────

/** Οι λέξεις της απόδειξης. Τα αγγλικά ζουν στο lib/i18n/en/recipients.ts. */
export interface ReceiptWords {
  docType: string;
  title: string;
  statement: string;
  /** Μέρος της δόσης: πόσα μένουν ή, με `null`, ότι η δόση έκλεισε μαζί με τις άλλες πληρωμές. */
  partStatement: (rest: string | null) => string;
  period: string;
  amount: string;
  paidOn: string;
  method: string;
  tenant: string;
  landlord: string;
  issued: string;
  page: string;
  /** Οι τρόποι πληρωμής σε άλλη γλώσσα· στα ελληνικά όπως γράφτηκαν. */
  methods: readonly string[];
  property: string;
  disclaimer: string;
  months: readonly string[];
}

export const RECEIPT_EL: ReceiptWords = {
  docType: 'Απόδειξη πληρωμής ενοικίου',
  title: 'Απόδειξη πληρωμής ενοικίου',
  statement: 'Η δόση καταχωρήθηκε από τον ιδιοκτήτη ως εξοφλημένη.',
  partStatement: rest => rest ? `Πληρωμή έναντι της δόσης. Μένουν ${rest}.` : 'Πληρωμή έναντι της δόσης. Μαζί με τις υπόλοιπες, η δόση έχει εξοφληθεί.',
  period: 'Περίοδος',
  amount: 'Ποσό',
  paidOn: 'Ημερομηνία πληρωμής',
  method: 'Τρόπος',
  tenant: 'Μισθωτής',
  landlord: 'Εκμισθωτής',
  issued: 'Ημερομηνία έκδοσης',
  page: 'Σελίδα',
  methods: PAY_METHODS,
  property: 'Ακίνητο',
  disclaimer: 'Η απόδειξη βγαίνει από τις καταχωρήσεις του ιδιοκτήτη στο PROPERWISE. Δεν είναι φορολογικό παραστατικό.',
  months: MONTHS_NOM,
};

export interface ReceiptContext { propertyName: string; address: string | null; tenantName: string | null; landlord?: string | null; issuedAt: string; /** Όταν ο μήνας πληρώθηκε σε κομμάτια: πόσα μένουν. */ rest?: number | null }

/** Μέρος της δόσης ή ολόκληρη; `null` για ολόκληρη, αλλιώς όσα του ίδιου μήνα μένουν απλήρωτα. */
export function restOf(p: PaidItem, paid: readonly PaidItem[], due: readonly { year: number; month: number; amount: number }[]): number | null {
  const same = (x: { year: number; month: number }) => x.year === p.year && x.month === p.month;
  const open = due.filter(same);
  return open.length || paid.filter(same).length > 1 ? roundHalfUp(open.reduce((t, x) => t + (Number(x.amount) || 0), 0), 2) : null;
}

const periodOf = (p: PaidItem, w: ReceiptWords) => `${w.months[p.month - 1] ?? ''} ${p.year}`.trim();

/** Το έγγραφο της απόδειξης. Κάθε αριθμός από τη δόση και τον μορφοποιητή. */
export function receiptModel(p: PaidItem, ctx: ReceiptContext, w: ReceiptWords): PdfReportModel {
  const rows: PdfRow[] = [
    { label: w.period, value: periodOf(p, w) },
    { label: w.amount, value: fe(p.amount), kind: 'result' },
  ];
  if (p.paid_on) rows.push({ label: w.paidOn, value: grDate(p.paid_on) });
  if (p.method) rows.push({ label: w.method, value: payMethodIn(p.method, w.methods) });
  if (ctx.landlord) rows.push({ label: w.landlord, value: ctx.landlord });
  if (ctx.tenantName) rows.push({ label: w.tenant, value: ctx.tenantName });
  rows.push({ label: w.property, value: [...new Set([ctx.propertyName, ctx.address].filter(Boolean))].join(' · ') });
  return {
    issuer: ctx.landlord ?? '',
    docType: w.docType,
    title: `${w.title} · ${periodOf(p, w)}`,
    subtitle: ctx.propertyName,
    // Εκτός μητρώου επαλήθευσης: ο ενοικιαστής δεν εκδίδει έγγραφα στο όνομα
    // του ιδιοκτήτη. Χωρίς αριθμό εγγράφου και χωρίς QR.
    meta: { id: '', issuedAt: ctx.issuedAt, verifyUrl: '', asOfLabel: w.issued, pageLabel: w.page },
    sections: [{ type: 'note', text: ctx.rest == null ? w.statement : w.partStatement(ctx.rest > 0 ? fe(ctx.rest) : null) }, { type: 'rows', rows }],
    disclaimer: w.disclaimer,
  };
}

/** Όνομα αρχείου χωρίς χαρακτήρες που σπάνε διαδρομή. */
export function receiptFileName(p: PaidItem, propertyName: string): string {
  const place = propertyName.replace(/[\\/:*?"<>|\s]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 60);
  return `Apodeixi_${p.year}-${String(p.month).padStart(2, '0')}${place ? `_${place}` : ''}`;
}
