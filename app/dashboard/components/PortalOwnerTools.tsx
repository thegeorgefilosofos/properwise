'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Ο,ΤΙ ΑΝΟΙΓΕΙ Ο ΙΔΙΟΚΤΗΤΗΣ ΠΡΟΣ ΤΗΝ ΠΥΛΗ (φάση 2, 20261211160000)
// ─────────────────────────────────────────────────────────────────────────
// Τρία πράγματα, μέσα στην κάρτα «Πύλη ενοικιαστή», για τον ενοικιαστή στον
// οποίο είναι δεμένος ο σύνδεσμος:
//   · μήνυμα ή ανακοίνωση· ο ενοικιαστής μόνο διαβάζει
//   · «Κοινοποίηση στον ενοικιαστή» ανά έγγραφο· εξ ορισμού όχι
//   · τρόπος επικοινωνίας που φαίνεται στην πύλη· εξ ορισμού κλειστός
// Οι καταστάσεις των αιτημάτων βλάβης αλλάζουν από τη λίστα αιτημάτων της ίδιας
// κάρτας· τις ημερομηνίες τις γράφει η βάση.
// ═══════════════════════════════════════════════════════════════════════════

import { useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as portalStore from '@/lib/data/portal';
import * as documents from '@/lib/data/documents';
import * as messages from '@/lib/data/portalMessages';
import { T, fd, Btn, Badge, InfoBanner, Segmented } from '@/components/Theme';
import { notifyOk, notifyError } from '@/components/Toast';
import { saved } from '@/components/dbWrite';
import { failed } from '@/lib/core/dbError';
import { confirmDialog } from '@/components/confirmBus';
import { useLoad } from '@/app/hooks/useLoad';
import { Toggle, TextInput, Textarea } from './UIComponents';

interface DocRow { id: string; title: string | null; file_name: string | null; category: string | null; kind: string; doc_date: string | null; created_at: string; shared_tenant_id: string | null }

const block = { border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, padding: '12px 14px', marginBottom: 14 } as const;
const head = { fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-secondary)', margin: '0 0 4px' } as const;
const note = { fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', lineHeight: 1.5, margin: '0 0 10px' } as const;
const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderTop: '1px solid var(--border-subtle)' } as const;

export default function PortalOwnerTools({ propertyId, userId, tenantId, contact }: {
  propertyId: string; userId: string; tenantId: string;
  contact: { shown: boolean; kind: portalStore.ContactKind; value: string };
}) {
  const supabase = createClient();
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [docsErr, setDocsErr] = useState('');
  const [sent, setSent] = useState<messages.MessageRow[]>([]);
  const [msgErr, setMsgErr] = useState('');
  const [body, setBody] = useState('');
  const [notice, setNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(contact.shown);
  const [kind, setKind] = useState<portalStore.ContactKind>(contact.kind);
  const [value, setValue] = useState(contact.value);

  const load = useCallback(async () => {
    const [d, m] = await Promise.all([
      documents.forSharing<DocRow>(supabase, propertyId, userId),
      messages.ofTenant(supabase, propertyId, tenantId, userId),
    ]);
    setDocs(d.rows);
    setDocsErr(d.error ? failed('Τα έγγραφα δεν διαβάστηκαν', d.error) : '');
    setSent(m.rows);
    setMsgErr(m.error ? failed('Τα μηνύματα δεν διαβάστηκαν', m.error) : '');
  }, [supabase, propertyId, tenantId, userId]);
  useLoad(load);

  const sendMessage = async () => {
    setBusy(true);
    const r = await messages.send(supabase, { propertyId, tenantId, kind: notice ? 'notice' : 'message', body });
    setBusy(false);
    if (r.error) { notifyError(failed('Το μήνυμα δεν στάλθηκε', r.error)); return; }
    setBody(''); setNotice(false);
    notifyOk('Το μήνυμα φαίνεται στην πύλη του ενοικιαστή.');
    void load();
  };
  const removeMessage = async (id: string) => {
    if (!await confirmDialog({ title: 'Διαγραφή μηνύματος;', message: 'Το μήνυμα φεύγει και από την πύλη του ενοικιαστή.', confirmLabel: 'Διαγραφή', tone: 'negative' })) return;
    if (await saved('Το μήνυμα δεν διαγράφηκε', messages.remove(supabase, id, userId))) void load();
  };
  const share = async (d: DocRow, on: boolean) => {
    if (await saved('Η κοινοποίηση δεν αποθηκεύτηκε', documents.setShared(supabase, d.id, propertyId, userId, on ? tenantId : null))) {
      setDocs(prev => prev.map(x => x.id === d.id ? { ...x, shared_tenant_id: on ? tenantId : null } : x));
    }
  };
  const saveContact = async (next: { shown: boolean; kind: portalStore.ContactKind; value: string }) => {
    setBusy(true);
    const r = await portalStore.saveContact(supabase, propertyId, userId, next);
    setBusy(false);
    if (r.error) { notifyError(failed('Η επικοινωνία δεν αποθηκεύτηκε', r.error)); return false; }
    notifyOk(next.shown ? 'Ο τρόπος επικοινωνίας φαίνεται στην πύλη.' : 'Ο τρόπος επικοινωνίας δεν φαίνεται στην πύλη.');
    return true;
  };

  return (
    <>
      {/* ═══ ΜΗΝΥΜΑ ═════════════════════════════════════════════════════ */}
      <section style={block} aria-labelledby="po-msg">
        <h3 id="po-msg" style={head}>Μήνυμα στον ενοικιαστή</h3>
        <p style={note}>Φαίνεται στην πύλη, μόνο για ανάγνωση.</p>
        <Textarea label="Κείμενο" value={body} onChange={setBody} rows={3} placeholder="Διακοπή νερού την Τρίτη 10:00 έως 14:00" />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 10 }}>
          <Toggle on={notice} onChange={setNotice} label="Ανακοίνωση" />
          <Btn variant="secondary" onClick={() => { void sendMessage(); }} disabled={busy || !body.trim()}>Αποστολή</Btn>
        </div>
        {msgErr && <div style={{ marginTop: 10 }}><InfoBanner tone="negative">{msgErr}</InfoBanner></div>}
        {sent.length > 0 && (
          <div style={{ marginTop: 12 }}>
            {sent.map(m => (
              <div key={m.id} style={{ ...row, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)' }}>
                    {m.kind === 'notice' && <Badge tone="accent">Ανακοίνωση</Badge>}
                    <span>{fd(m.created_at)}</span>
                  </div>
                  <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-base)', color: 'var(--text-primary)', marginTop: 4, lineHeight: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.body}</div>
                </div>
                <Btn variant="ghost" onClick={() => { void removeMessage(m.id); }}>Διαγραφή</Btn>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ═══ ΕΓΓΡΑΦΑ ════════════════════════════════════════════════════ */}
      <section style={block} aria-labelledby="po-docs">
        <h3 id="po-docs" style={head}>Έγγραφα στην πύλη</h3>
        <p style={note}>Κανένα έγγραφο δεν φαίνεται χωρίς κοινοποίηση. Ο επόμενος ενοικιαστής δεν βλέπει όσα κοινοποιήθηκαν σε αυτόν.</p>
        {docsErr ? <InfoBanner tone="negative">{docsErr}</InfoBanner>
          : docs.length === 0 ? <p style={{ ...note, margin: 0 }}>Κανένα έγγραφο ακόμη στο Αρχείο του ακινήτου.</p>
          : docs.map(d => {
            const name = (d.title || d.file_name || 'Έγγραφο').trim();
            return (
              <div key={d.id} style={row}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>{name}</div>
                  <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)' }}>{[d.category, fd(d.doc_date || d.created_at)].filter(Boolean).join(' · ')}</div>
                </div>
                <Toggle on={d.shared_tenant_id === tenantId} onChange={on => { void share(d, on); }} ariaLabel={`Κοινοποίηση στον ενοικιαστή: ${name}`} />
              </div>
            );
          })}
      </section>

      {/* ═══ ΕΠΙΚΟΙΝΩΝΙΑ ════════════════════════════════════════════════ */}
      <section style={block} aria-labelledby="po-contact">
        <h3 id="po-contact" style={head}>Επικοινωνία στην πύλη</h3>
        <p style={note}>Τίποτα από το προφίλ δεν φαίνεται στον ενοικιαστή. Μόνο ό,τι γραφτεί εδώ, όσο ο διακόπτης είναι ανοιχτός.</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Segmented label="Τρόπος επικοινωνίας" value={kind} onChange={setKind} options={[{ value: 'phone', label: 'Τηλέφωνο' }, { value: 'email', label: 'Ηλεκτρονικό ταχυδρομείο' }]} />
          <TextInput label={kind === 'phone' ? 'Τηλέφωνο' : 'Ηλεκτρονικό ταχυδρομείο'} value={value} onChange={setValue}
            type={kind === 'phone' ? 'tel' : 'email'} inputMode={kind === 'phone' ? 'tel' : 'email'} autoComplete="off" />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <Toggle on={shown} label="Εμφάνιση στην πύλη"
              onChange={on => { void saveContact({ shown: on, kind, value }).then(ok => { if (ok) setShown(on); }); }} />
            <Btn variant="secondary" onClick={() => { void saveContact({ shown, kind, value }); }} disabled={busy}>Αποθήκευση</Btn>
          </div>
        </div>
      </section>
    </>
  );
}
