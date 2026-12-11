'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΠΡΟΣΚΛΗΣΗ ΠΕΛΑΤΩΝ, ΟΛΩΝ ΜΑΖΙ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΥΠΗΡΧΕ. Ο πελάτης έστελνε σύνδεσμο και ο λογιστής τον επικολλούσε, ένας
// ένας. Με ογδόντα πελάτες αυτό ήταν ογδόντα τηλέφωνα.
//
// ΤΙ ΚΑΝΕΙ. Ο λογιστής επικολλά τη λίστα του (ή ανεβάζει το CSV που βγάζει το
// λογιστικό του πρόγραμμα). Η βάση στέλνει σε κάθε διεύθυνση ένα μήνυμα και
// απαντά με μία κατάσταση ανά γραμμή: στάλθηκε, διπλή, άκυρη, ήδη πελάτης,
// όριο. Ο πελάτης αποφασίζει ο ίδιος, στη Λογιστική του· ο λογιστής δεν βλέπει
// τίποτα δικό του πριν πει «ναι».
//
// ΜΟΝΟ Ο ΕΠΑΓΓΕΛΜΑΤΙΑΣ ΣΤΕΛΝΕΙ (20261021120000). Μήνυμα από το δικό μας domain
// που ζητά πρόσβαση σε ΑΦΜ και μισθωτήρια είναι ακριβώς ό,τι θέλει όποιος
// ψαρεύει. Η βάση ανοίγει την αποστολή στο πακέτο του επαγγελματία και με
// επιβεβαιωμένη διεύθυνση αποστολέα· εδώ λέγεται ο λόγος όταν αρνηθεί.
//
// ΚΛΕΙΣΤΟ ΑΠΟ ΠΡΟΕΠΙΛΟΓΗ. Η λίστα των πελατών είναι η δουλειά της ημέρας· η
// πρόσκληση γίνεται μία φορά τον χρόνο. Μένει μία γραμμή με ένα κουμπί ώσπου
// να τη χρειαστεί.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { T, Card, Btn, LinkBtn, fd } from '@/components/Theme';
import { Textarea } from '@/app/dashboard/components/UIComponents';
import { notifyError } from '@/components/Toast';
import { PLANS } from '@/lib/billing/plans';
import { PROFESSIONAL_MIN_PLAN } from '@/lib/billing/entitlements';
// Τα λόγια για τη δοκιμή και τα όριά της ζουν στο lib/legal/billingWords.ts, με
// τους αριθμούς της βάσης· φτάνουν εδώ από τον διακομιστή (/api/billing/words).
import { useBillingWords } from '@/app/dashboard/components/useBillingWords';
import {
  parseEmailList, uniqueCount, inviteClients, myInvitesSent, withdrawInvite,
  myAllowance, allowanceLine, invitesLeft, type InviteAllowance,
  INVITE_STATUS_LABEL, type InviteResult, type SentInvite,
} from '@/lib/data/accountantInvites';
import { useAppEn } from '@/lib/i18n/appEn';

/** Πόσες από τις προηγούμενες προσκλήσεις φαίνονται πριν το «και Ν ακόμη». */
const HISTORY_ROWS = 12;

/** Το μήνυμα της άρνησης, ανά λόγο. Το πακέτο από τη μηχανή, όχι γραμμένο εδώ. */
const REFUSAL = {
  // Χωρίς απάντηση του διακομιστή: μόνο το πακέτο, καμία δήλωση για τη δοκιμή.
  plan: `Η πρόσκληση με email ανοίγει στο πακέτο «${PLANS[PROFESSIONAL_MIN_PLAN].name}» και πάνω.`,
  unverified: 'Χρειάζεται πρώτα επιβεβαίωση της διεύθυνσης: αυτή βλέπει ο πελάτης ως αποστολέα.',
  error: 'Οι προσκλήσεις δεν στάλθηκαν. Νέα προσπάθεια σε λίγο.',
} as const;

const small: React.CSSProperties = { fontSize: 12, color: 'var(--text-tertiary)', margin: 0, fontFamily: T.font.sans, lineHeight: 1.5 };

export default function BulkInvite({ db, label }: { db: SupabaseClient; label: React.CSSProperties }) {
  const [open, setOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<InviteResult[] | null>(null);
  const [history, setHistory] = useState<SentInvite[] | null>(null);
  const words = useBillingWords();
  const A = useAppEn('accountant');
  // ΟΙ ΛΕΞΕΙΣ ΤΟΥ ΠΑΚΕΤΟΥ ΚΑΙ ΤΗΣ ΔΟΚΙΜΗΣ ΜΕΝΟΥΝ ΣΤΗ ΜΙΑ ΠΗΓΗ ΤΟΥΣ
  // (lib/legal/billingWords.ts), που είναι ελληνική: στα αγγλικά εμφανίζονται
  // όπως είναι, σημειωμένες `lang="el"` και με μια αγγλική γραμμή που το λέει.
  const el = A ? 'el' : undefined;
  // Από τη φάση 14 το billingWords έχει και αγγλικά δίδυμα (`?lang=en`): ό,τι έρχεται από εκεί δεν σημειώνεται ελληνικό.
  const elWords = A && !words?.screens ? 'el' : undefined;
  const planRefusal = words?.invitePlanRefusal ?? REFUSAL.plan;

  const emails = parseEmailList(text);
  const count = uniqueCount(emails);

  const loadHistory = useCallback(async () => {
    const r = await myInvitesSent(db);
    if (r.failed) { notifyError(A ? A.historyFailed : 'Οι προηγούμενες προσκλήσεις δεν διαβάστηκαν'); return; }
    setHistory(r.rows);
  }, [db, A]);

  // ΤΑ ΟΡΙΑ ΚΑΙ ΤΟ ΥΠΟΛΟΙΠΟ ΑΠΟ ΤΗ ΒΑΣΗ (20261021120000). Στη δοκιμή η αποστολή
  // ανοίγει με μικρότερα όρια (έγκριση George 21/10/2026)· η οθόνη τα λέει πριν
  // πατηθεί το κουμπί, όχι μετά από ένα «όριο» στη μέση της λίστας.
  const [allowance, setAllowance] = useState<InviteAllowance | null>(null);
  const loadAllowance = useCallback(async () => { setAllowance(await myAllowance(db)); }, [db]);

  const openPanel = () => { setOpen(true); void loadHistory(); void loadAllowance(); };

  const send = async () => {
    if (!emails.length) return;
    setBusy(true);
    const r = await inviteClients(db, emails);
    setBusy(false);
    if (r.failed) { notifyError(r.refusal === 'plan' ? planRefusal : A ? (r.refusal === 'unverified' ? A.verifyFirst : A.invitesNotSent) : REFUSAL[r.refusal ?? 'error']); return; }
    setResults(r.rows);
    // Ό,τι στάλθηκε φεύγει από το πεδίο· ό,τι δεν στάλθηκε μένει, για διόρθωση.
    const keep = r.rows.filter(x => x.status === 'invalid' || x.status === 'rate_limited' || x.status === 'over_limit').map(x => x.email);
    setText(keep.join('\n'));
    void loadHistory();
    void loadAllowance();
  };

  const withdraw = async (id: string) => {
    if (await withdrawInvite(db, id)) void loadHistory();
    else notifyError(A ? A.inviteNotWithdrawn : 'Η πρόσκληση δεν αποσύρθηκε');
  };

  const readFile = (f: File | undefined) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setText(t => [t.trim(), String(r.result || '')].filter(Boolean).join('\n'));
    r.readAsText(f);
  };

  const sentCount = results?.filter(x => x.status === 'sent').length ?? 0;
  const waiting = history?.filter(h => h.status === 'sent') ?? [];

  return (
    <Card gap={false} className="po-noprint">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <p style={label}>{A ? A.inviteClients : 'Πρόσκληση πελατών'}</p>
          {A && <p style={{ ...small, marginTop: 6 }}>{A.inviteIntro} {A.planGreek}</p>}
          <p style={{ ...small, marginTop: 6 }} lang={elWords}>
            {A ? (words?.inviteAccess ?? `Για πακέτο «${PLANS[PROFESSIONAL_MIN_PLAN].name}» και πάνω.`) : `Ένα μήνυμα σε όλους μαζί, με αποστολέα τη διεύθυνση του λογαριασμού. Ο καθένας αποφασίζει ο ίδιος· τίποτα δικό του δεν φαίνεται πριν πει «ναι». ${words?.inviteAccess ?? `Για πακέτο «${PLANS[PROFESSIONAL_MIN_PLAN].name}» και πάνω.`}`}
          </p>
        </div>
        {!open && <Btn variant="secondary" onClick={openPanel}>{A ? A.inviteByEmail : 'Πρόσκληση με email'}</Btn>}
      </div>

      {open && (
        <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
          <Textarea
            label={A ? A.emails : 'Διευθύνσεις email, μία ανά γραμμή'}
            value={text}
            onChange={v => { setText(v); setResults(null); }}
            placeholder={A ? 'client@example.gr\nG. Papadopoulos <gp@example.gr>' : 'pelatis@example.gr\nΓ. Παπαδόπουλος <gp@example.gr>'}
            rows={4}
          />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            {/* ΚΟΥΜΠΙ, ΟΧΙ ΕΤΙΚΕΤΑ (02.11.2026). Η ετικέτα τύλιγε κρυφό πεδίο
                αρχείου (`display: none`): ο χρήστης πληκτρολογίου δεν το έβρισκε
                ποτέ με Tab. Το κουμπί ανοίγει το ίδιο πεδίο. */}
            <span>
              <LinkBtn onClick={() => fileRef.current?.click()}>{A ? A.fromCsv : 'Από αρχείο CSV'}</LinkBtn>
              <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" hidden tabIndex={-1} aria-hidden="true" aria-label={A ? A.csvAria : 'Αρχείο με τους πελάτες'}
                onChange={e => { readFile(e.target.files?.[0]); e.target.value = ''; }} />
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Btn variant="ghost" onClick={() => { setOpen(false); setResults(null); }}>{A ? A.close : 'Κλείσιμο'}</Btn>
              <Btn variant="primary" onClick={() => void send()} disabled={busy || count === 0 || (allowance != null && invitesLeft(allowance) === 0)}>
                {A ? (busy ? A.sending : A.sendTo(count)) : busy ? 'Αποστολή…' : count === 0 ? 'Αποστολή' : count === 1 ? 'Αποστολή σε 1' : `Αποστολή σε ${count}`}
              </Btn>
            </div>
          </div>
          {allowance?.mode && (
            <p style={{ ...small, color: invitesLeft(allowance) === 0 ? 'var(--text-secondary)' : small.color }} lang={el}>{allowanceLine(allowance)}</p>
          )}
          {allowance && !allowance.mode && <p style={small} lang={elWords}>{planRefusal}</p>}
          <p style={small}>{A ? A.resend : 'Η ίδια διεύθυνση ξαναπαίρνει μήνυμα μετά από 7 ημέρες· όποιος απάντησε «όχι» δεν ξαναπαίρνει.'}</p>

          {results && (
            <div style={{ paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
              <p style={label}>{A ? A.sentOf(sentCount, results.length) : <>{sentCount === 1 ? 'Στάλθηκε 1' : `Στάλθηκαν ${sentCount}`} από {results.length}</>}</p>
              <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 0 }}>
                {results.map((r, i) => (
                  <li key={`${r.email}-${i}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderTop: i ? '1px solid var(--border-subtle)' : 'none', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)', fontFamily: T.font.sans, overflowWrap: 'anywhere' }}>{r.email}</span>
                    <span style={{ fontSize: 12, fontFamily: T.font.sans, color: r.status === 'sent' ? 'var(--text-secondary)' : 'var(--text-tertiary)', fontWeight: r.status === 'sent' ? 600 : 400 }}>
                      {A ? A.inviteStatus[r.status] : INVITE_STATUS_LABEL[r.status]}{r.status === 'already_invited' && r.sentAt ? ` (${fd(r.sentAt)})` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {history && history.length > 0 && (
            <div style={{ paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
              <p style={label}>{A ? A.waiting(waiting.length, history.length) : <>{waiting.length === 1 ? '1 περιμένει απάντηση' : `${waiting.length} περιμένουν απάντηση`} · {history.length} συνολικά</>}</p>
              <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 0 }}>
                {history.slice(0, HISTORY_ROWS).map(h => (
                  <li key={h.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '6px 0', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                      {h.email}
                      <span style={{ color: 'var(--text-tertiary)' }}>
                        {h.status === 'sent' ? (A ? A.sentOnLine(fd(h.sentAt)) : ` · στάλθηκε ${fd(h.sentAt)}`) : ` · ${A ? A.inviteStatus[h.status] : INVITE_STATUS_LABEL[h.status]} ${fd(h.answeredAt ?? h.sentAt)}`}
                      </span>
                    </span>
                    {h.status === 'sent' && <Btn variant="ghost" onClick={() => void withdraw(h.id)}>{A ? A.takeBack : 'Απόσυρση'}</Btn>}
                  </li>
                ))}
              </ul>
              {history.length > HISTORY_ROWS && (
                <p style={{ ...small, marginTop: 6 }}>{A ? A.andMore(history.length - HISTORY_ROWS) : history.length - HISTORY_ROWS === 1 ? 'Και 1 ακόμη.' : `Και ${history.length - HISTORY_ROWS} ακόμη.`}</p>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
