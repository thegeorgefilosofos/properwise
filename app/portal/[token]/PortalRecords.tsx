'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΠΥΛΗ, ΦΑΣΗ 2: ΠΛΗΡΩΜΕΣ, ΒΛΑΒΕΣ, ΕΓΓΡΑΦΑ, ΕΓΓΥΗΣΗ, ΜΗΝΥΜΑΤΑ, ΕΠΙΚΟΙΝΩΝΙΑ
// ─────────────────────────────────────────────────────────────────────────
// Ό,τι ήρθε από τη `get_portal_data` (20261211160000), διαβασμένο από το
// lib/portal/records.ts. Ίδιο φύλλο με τη σελίδα (`tp-*` στο page.tsx): ίδιες
// κάρτες, ετικέτα αριστερά και τιμή δεξιά με ψηφία ίσου πλάτους, ίδιο ύψος σε
// κάθε κουμπί γραμμής (IconBtn md).
//
// Ο ΕΝΟΙΚΙΑΣΤΗΣ ΜΟΝΟ ΔΙΑΒΑΖΕΙ. Μηνύματα, κατάσταση βλάβης και εγγύηση τα
// γράφει ο ιδιοκτήτης. Η μόνη κίνηση εδώ είναι η λήψη: η απόδειξη φτιάχνεται
// στον περιηγητή από τα ίδια δεδομένα, το έγγραφο ανοίγει από διεύθυνση που
// υπογράφει ο διακομιστής για 60 δευτερόλεπτα (lib/portal/fileGrant.ts).
// Ουδέτερη φωνή, χωρίς «σου» (docs/org/fonitiko-yfos.md).
// ═══════════════════════════════════════════════════════════════════════════

import { payMethodIn } from '@/lib/rent/payMethods';
import { useState, type ReactNode } from 'react';
import { Download, FileText } from 'lucide-react';
import { IconBtn, Badge, InfoBanner } from '@/components/Theme';
import {
  requestSteps, depositView, contactHref, receiptModel, receiptFileName, restOf, RECEIPT_EL, UNNAMED_DOC, PORTAL_RECORDS_EL,
  type PaidItem, type RequestItem, type SharedDoc, type DepositInfo, type PortalMessage, type PortalContact, type ReceiptWords,
} from '@/lib/portal/records';
import type { PORTAL_RECORDS_EN } from '@/lib/i18n/en/recipients';

type Words = typeof PORTAL_RECORDS_EL;

interface Common {
  en?: typeof PORTAL_RECORDS_EN;
  /** Η θέση στη μία στήλη του κινητού (`order`, όπως οι κάρτες του page.tsx). */
  order?: number;
  money: (n: number | null) => string;
  /** Ημερομηνία σε μικρή μορφή (02/11/2026), για γραμμές και βήματα. */
  short: (d: string | null) => string;
  monthOf: (m: number, y: number) => string;
}

const words = (en?: typeof PORTAL_RECORDS_EN): Words => (en ?? PORTAL_RECORDS_EL);

// ═══ ΠΛΗΡΩΜΕΣ ═════════════════════════════════════════════════════════════
// Μήνας αριστερά, ποσό δεξιά στη στήλη των ψηφίων, απόδειξη στο τέλος της
// γραμμής. Από κάτω η ημερομηνία και ο τρόπος, όπως τα κατέγραψε ο ιδιοκτήτης.
export function PaidHistory({ paid, due, receiptCtx, receiptWords, en, money, short, monthOf, order }: Common & {
  paid: PaidItem[];
  /** Οι απλήρωτες δόσεις: από εκεί φαίνεται ότι η απόδειξη είναι έναντι. */
  due: readonly { year: number; month: number; amount: number }[];
  receiptCtx: { propertyName: string; address: string | null; tenantName: string | null; landlord?: string | null };
  receiptWords?: ReceiptWords;
}) {
  const W = words(en);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const download = async (p: PaidItem, key: string) => {
    setBusy(key); setErr('');
    try {
      // Το pdfmake φορτώνεται μόνο τώρα, όχι με τη σελίδα.
      const { generateReportPdf } = await import('@/lib/pdf/pdfReport');
      const model = receiptModel(p, { ...receiptCtx, rest: restOf(p, paid, due), issuedAt: new Date().toISOString() }, receiptWords ?? RECEIPT_EL);
      await generateReportPdf(model, receiptFileName(p, receiptCtx.propertyName));
    } catch {
      setErr(W.receiptFailed);
    } finally {
      setBusy(null);
    }
  };
  return (
    <section data-section="history" className="tp-card" aria-labelledby="portal-paid" style={{ order }}>
      <h2 id="portal-paid" className="tp-cap">{W.paidTitle}</h2>
      {paid.length === 0 ? (
        <div className="tp-note">{W.paidEmpty}</div>
      ) : (
        <ul className="tp-list">
          {paid.map((p, i) => {
            const key = `${p.year}-${p.month}-${i}`;
            const period = monthOf(p.month, p.year);
            return (
              <li key={key} className="tp-item">
                <div className="tp-item-main">
                  <span className="tp-item-title">{period}</span>
                  {(p.paid_on || p.method) && (
                    <span className="tp-item-meta">{[p.paid_on ? short(p.paid_on) : '', p.method ? payMethodIn(p.method, receiptWords?.methods) : ''].filter(Boolean).join(' · ')}</span>
                  )}
                </div>
                <span className="tp-item-amount tp-num">{money(p.amount)}</span>
                <IconBtn size="md" label={`${W.receipt}: ${period}`} onClick={() => { void download(p, key); }} disabled={busy === key}>
                  <Download size={18} aria-hidden="true" />
                </IconBtn>
              </li>
            );
          })}
        </ul>
      )}
      {err && <div role="alert" style={{ marginTop: 12 }}><InfoBanner tone="negative">{err}</InfoBanner></div>}
    </section>
  );
}

// ═══ ΑΙΤΗΜΑΤΑ ═════════════════════════════════════════════════════════════
// Τίτλος και κατάσταση στην ίδια γραμμή· από κάτω τρία ίσα βήματα με την
// ημερομηνία του καθενός. Το βήμα που δεν έφτασε μένει αχνό, χωρίς ημερομηνία.
export function RequestStatus({ requests, en, short, order }: Pick<Common, 'en' | 'short' | 'order'> & { requests: RequestItem[] }) {
  const W = words(en);
  if (requests.length === 0) return null;
  const label = { received: W.stepReceived, in_progress: W.stepInProgress, done: W.stepDone } as const;
  const chip = (s: RequestItem['status']) => s === 'done' ? <Badge tone="positive">{W.statusDone}</Badge>
    : s === 'in_progress' ? <Badge tone="warning">{W.statusInProgress}</Badge>
    : <Badge tone="neutral">{W.statusNew}</Badge>;
  return (
    <section data-section="requests" className="tp-card" aria-labelledby="portal-requests" style={{ order }}>
      <h2 id="portal-requests" className="tp-cap">{W.requestsTitle}</h2>
      <ul className="tp-list">
        {requests.map((r, i) => (
          <li key={`${r.created_at ?? ''}-${i}`} className="tp-req">
            <div className="tp-req-head">
              <span className="tp-item-title">{r.title}</span>
              {chip(r.status)}
            </div>
            <ol className="tp-steps">
              {requestSteps(r).map(s => (
                <li key={s.key} className={s.reached ? 'tp-step is-on' : 'tp-step'}>
                  <span className="tp-step-label">{label[s.key]}</span>
                  <span className="tp-step-date tp-num">{s.reached && s.at ? short(s.at) : ' '}</span>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ═══ ΕΓΓΡΑΦΑ ══════════════════════════════════════════════════════════════
// Μόνο όσα ο ιδιοκτήτης κοινοποίησε σε αυτόν τον ενοικιαστή. Η λήψη ρωτά ξανά
// τη βάση με κουπόνι και κωδικό: ένα έγγραφο που ξεκοινοποιήθηκε στο μεταξύ
// δεν ανοίγει, ακόμη κι αν φαίνεται στη σελίδα που έμεινε ανοιχτή.
export function SharedDocs({ documents, token, pin, en, short, order }: Pick<Common, 'en' | 'short' | 'order'> & {
  documents: SharedDoc[]; token: string; pin: string | null;
}) {
  const W = words(en);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  if (documents.length === 0) return null;
  const open = async (doc: string) => {
    setBusy(doc); setErr('');
    try {
      const res = await fetch('/api/portal/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'file', token, pin, doc }),
        cache: 'no-store',
      });
      const body = await res.json().catch(() => ({})) as { url?: string; reason?: string };
      if (res.ok && body.url) { window.location.assign(body.url); return; }
      setErr(body.reason === 'notfound' ? W.docGone : body.reason === 'rate_limited' ? W.docLimit : W.docFailed);
    } catch {
      setErr(W.docFailed);
    } finally {
      setBusy(null);
    }
  };
  return (
    <section data-section="documents" className="tp-card" aria-labelledby="portal-docs" style={{ order }}>
      <h2 id="portal-docs" className="tp-cap">{W.docsTitle}</h2>
      <ul className="tp-list">
        {documents.map(d => {
          const name = d.name === UNNAMED_DOC ? W.docUnnamed : d.name;
          return (
            <li key={d.id} className="tp-item">
              <FileText size={18} aria-hidden="true" className="tp-item-icon" />
              <div className="tp-item-main">
                <span className="tp-item-title">{name}</span>
                {(d.category || d.date) && <span className="tp-item-meta">{[d.category ?? '', d.date ? short(d.date) : ''].filter(Boolean).join(' · ')}</span>}
              </div>
              <IconBtn size="md" label={`${W.docOpen}: ${name}`} onClick={() => { void open(d.id); }} disabled={busy === d.id}>
                <Download size={18} aria-hidden="true" />
              </IconBtn>
            </li>
          );
        })}
      </ul>
      {err && <div role="alert" style={{ marginTop: 12 }}><InfoBanner tone="negative">{err}</InfoBanner></div>}
    </section>
  );
}

// ═══ ΜΗΝΥΜΑΤΑ ═════════════════════════════════════════════════════════════
export function OwnerMessages({ messages, en, short, order }: Pick<Common, 'en' | 'short' | 'order'> & { messages: PortalMessage[] }) {
  const W = words(en);
  if (messages.length === 0) return null;
  return (
    <section data-section="messages" className="tp-card" aria-labelledby="portal-messages" style={{ order }}>
      <h2 id="portal-messages" className="tp-cap">{W.messagesTitle}</h2>
      <ul className="tp-list">
        {messages.map((m, i) => (
          <li key={`${m.created_at ?? ''}-${i}`} className="tp-msg">
            <div className="tp-msg-head">
              {m.kind === 'notice' ? <Badge tone="neutral">{W.notice}</Badge> : <span />}
              {m.created_at && <span className="tp-item-meta tp-num">{short(m.created_at)}</span>}
            </div>
            <p className="tp-msg-body">{m.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ═══ ΕΓΓΥΗΣΗ ΚΑΙ ΕΠΙΚΟΙΝΩΝΙΑ: ΓΡΑΜΜΕΣ ΤΗΣ ΚΑΡΤΑΣ ΤΗΣ ΜΙΣΘΩΣΗΣ ════════════
// Το ποσό της εγγύησης το γράφει ήδη η κάρτα μία φορά. Εδώ μόνο η κατάσταση
// και, όταν επιστράφηκε, πόσα, πότε και πόσα κρατήθηκαν.
export function leaseExtraRows({ deposit, contact, en, money, short }: Pick<Common, 'en' | 'money' | 'short'> & {
  deposit: DepositInfo | null; contact: PortalContact | null;
}): { key: string; k: string; v: ReactNode }[] {
  const W = words(en);
  const out: { key: string; k: string; v: ReactNode }[] = [];
  const d = depositView(deposit);
  if (d) {
    out.push({ key: 'dep-state', k: W.depositStatus, v: d.state === 'returned' ? W.depositReturned : W.depositHeld });
    if (d.state === 'returned' && (d.returnAmount != null || d.returnDate)) {
      out.push({ key: 'dep-back', k: W.depositReturn, v: [d.returnAmount != null ? money(d.returnAmount) : '', d.returnDate ? short(d.returnDate) : ''].filter(Boolean).join(' · ') });
    }
    if (d.withheld != null) out.push({ key: 'dep-kept', k: W.depositWithheld, v: money(d.withheld) });
  }
  const href = contactHref(contact);
  if (contact && href) {
    out.push({ key: 'contact', k: contact.kind === 'phone' ? W.contactPhone : W.contactEmail, v: <a href={href} className="tp-link">{contact.value}</a> });
  }
  return out;
}
