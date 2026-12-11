'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΖΗΤΗΣΕ ΤΟ»: ΕΝΑ ΠΑΡΑΘΥΡΟ, ΟΧΙ ΔΥΟ ΠΑΤΗΜΑΤΑ ΣΤΗΝ ΙΔΙΑ ΓΡΑΜΜΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΗΤΑΝ. Το πρώτο πάτημα άνοιγε πεδίο κάτω από τη γραμμή, το δεύτερο (ίδιο
// κουμπί, άλλο λεκτικό) έστελνε. Ο λογιστής δεν έβλεπε τι ακριβώς θα διάβαζε ο
// πελάτης ούτε μπορούσε να του το στείλει εκεί που απαντά, στο τηλέφωνό του.
//
// ΤΙ ΚΑΝΕΙ ΤΩΡΑ. Δείχνει τι ζητιέται, δέχεται σημείωση και ρωτά «Αποστολή με».
// Το αίτημα γράφεται ΠΑΝΤΑ στην εφαρμογή (ο ιδιοκτήτης το βλέπει στη Λογιστική
// του, το ιστορικό μένει). Αν διαλέχτηκε email, WhatsApp, Viber ή SMS, μετά την
// καταγραφή το παράθυρο δίνει σύνδεσμο που ανοίγει την εφαρμογή με έτοιμο
// κείμενο. ΣΥΝΔΕΣΜΟ ΠΟΥ ΠΑΤΑ Ο ΑΝΘΡΩΠΟΣ, όχι αυτόματο άνοιγμα: μετά από
// αναμονή δικτύου ο περιηγητής μπλοκάρει κάθε παράθυρο που δεν άνοιξε από κλικ.
//
// ΤΑ ΚΑΝΑΛΙΑ ΒΓΑΙΝΟΥΝ ΑΠΟ ΤΑ ΣΤΟΙΧΕΙΑ (lib/accountant/ask.ts): χωρίς email ή
// ελληνικό κινητό του πελάτη μένει μόνο η εφαρμογή. Ονόματα σε κείμενο και
// ουδέτερα εικονίδια· κανένα σήμα τρίτου.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, useMemo, useState } from 'react';
import { AppWindow, Mail, MessageCircle, MessageSquare, MessageSquareText, Check } from 'lucide-react';
import { T, TT, Btn, Modal, ChipToggle, fd } from '@/components/Theme';
import { Textarea } from '@/app/dashboard/components/UIComponents';
import {
  askChannels, askHref, askText, askSentText, ASK_CHANNEL_LABEL,
  type AskChannel, type AskContact, type AskItem,
} from '@/lib/accountant/ask';
import { useAppEn } from '@/lib/i18n/appEn';

const ICON: Record<AskChannel, typeof Mail> = {
  app: AppWindow, email: Mail, whatsapp: MessageCircle, viber: MessageSquare, sms: MessageSquareText,
};

const note: React.CSSProperties = { ...TT.bodySm, color: 'var(--text-tertiary)', margin: 0 };
const label: React.CSSProperties = { ...TT.label, color: 'var(--text-tertiary)', margin: 0 };

export interface AskTarget {
  ownerId: string;
  ownerName: string;
  /** Όσα ζητιούνται. Ένα από τη γραμμή του, περισσότερα από το «Ζήτησε όλα». */
  items: AskItem[];
  contact?: AskContact | null;
  /** Στα αγγλικά: η φράση κάθε στοιχείου για την οθόνη. Το αίτημα φεύγει με το ελληνικό `item`. */
  labels?: Record<string, string>;
}

export default function RequestSheet({ target, year, from, onClose, onSend }: {
  target: AskTarget;
  year: number;
  /** Η υπογραφή του μηνύματος: το όνομα του γραφείου, αν υπάρχει. */
  from?: string | null;
  onClose: () => void;
  /** Γράφει ένα αίτημα ανά στοιχείο στην εφαρμογή. `true` όταν η βάση τα δέχτηκε όλα. */
  onSend: (note: string | undefined, items: AskItem[]) => Promise<boolean>;
}) {
  const channels = useMemo(() => askChannels(target.contact), [target.contact]);
  const [ch, setCh] = useState<AskChannel>('app');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Μετά την καταγραφή, για εξωτερικό κανάλι: ο σύνδεσμος που ανοίγει την εφαρμογή του.
  const [sent, setSent] = useState<{ ch: AskChannel; href: string | null; at: Date } | null>(null);
  const hintId = useId();
  const A = useAppEn('accountant');
  // Στα αγγλικά η οθόνη δείχνει τη φράση της, το αίτημα φεύγει ελληνικό.
  const shown = (i: AskItem) => (A ? target.labels?.[i.key] ?? i.item : i.item);
  // ΤΟ «ΖΗΤΗΣΕ ΟΛΑ» ΞΕΚΙΝΑ ΜΕ ΟΛΑ ΕΠΙΛΕΓΜΕΝΑ (Μ18): ένα κουμπί στην κάρτα και
  // εδώ ο λογιστής βγάζει όποιο δεν θέλει να ζητήσει τώρα. Ένα μήνυμα, όχι τρία.
  const many = target.items.length > 1;
  const [picked, setPicked] = useState<string[]>(() => target.items.map(i => i.key));
  const chosen = target.items.filter(i => picked.includes(i.key));

  const message = askText({ items: chosen, year, note: text, from });
  const external = ch !== 'app';

  const send = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    if (!chosen.length) return;
    const ok = await onSend(text.trim() || undefined, chosen);
    setBusy(false);
    if (!ok) { setError(A ? A.askNotSent : 'Το αίτημα δεν στάλθηκε. Έλεγξε τη σύνδεση και δοκίμασε ξανά.'); return; }
    setSent({ ch, href: askHref(ch, target.contact, message), at: new Date() });
  };

  const openLabel = A && sent ? A.openChannel(sent.ch) : sent?.ch === 'email' ? 'Άνοιγμα του email' : sent?.ch === 'sms' ? 'Άνοιγμα του SMS' : sent ? `Άνοιγμα του ${ASK_CHANNEL_LABEL[sent.ch]}` : '';

  return (
    <Modal open onClose={onClose} size="sm" title={many ? (A ? A.askAllTitle : 'Αίτημα για όλα') : (A ? A.askItTitle : 'Αίτημα')} subtitle={A ? A.askSubtitle(target.ownerName, year) : `${target.ownerName} · Χρήση ${year}`}
      footer={sent ? (
        <>
          <Btn variant={sent.href ? 'ghost' : 'primary'} onClick={onClose}>{A ? A.close : 'Κλείσιμο'}</Btn>
          {sent.href && (
            <Btn variant="primary" href={sent.href} newTab={sent.ch === 'whatsapp'} onClick={() => { setTimeout(onClose, 0); }}>{openLabel}</Btn>
          )}
        </>
      ) : (
        <>
          <Btn variant="ghost" onClick={onClose} disabled={busy}>{A ? A.cancel : 'Ακύρωση'}</Btn>
          <Btn variant="primary" onClick={() => void send()} disabled={busy || !chosen.length} describedBy={external ? hintId : undefined}>
            {A ? (busy ? A.sending : external ? A.sendWith(ch) : A.send) : busy ? 'Αποστολή…' : ch === 'email' ? 'Αποστολή με email' : external ? `Αποστολή με ${ASK_CHANNEL_LABEL[ch]}` : 'Αποστολή'}
          </Btn>
        </>
      )}>
      {sent ? (
        <div role="status" style={{ display: 'flex', gap: T.sp.md, alignItems: 'flex-start' }}>
          <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: T.h.sm, height: T.h.sm, borderRadius: T.radius.pill, background: 'var(--positive-dim)', color: 'var(--positive)', flexShrink: 0 }}>
            <Check size={16} />
          </span>
          <div style={{ minWidth: 0 }}>
            <p style={{ ...TT.body, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{A ? A.sentAt(fd(sent.at)) : `Στάλθηκε στην εφαρμογή στις ${fd(sent.at)}`}</p>
            <p style={{ ...note, marginTop: T.sp.xs }}>
              {A ? (sent.href ? A.sentExternal(sent.ch) : chosen.length === 1 ? A.sentOne : A.sentMany) : sent.href
                ? askSentText(sent.ch).replace('Στάλθηκε στην εφαρμογή. ', '')
                : chosen.length === 1 ? `Ο πελάτης το βλέπει στη Λογιστική του: «${chosen[0].item}».` : 'Ο πελάτης τα βλέπει στη Λογιστική του.'}
            </p>
          </div>
        </div>
      ) : (
        <>
          {many ? (
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ ...label, padding: 0 }}>{A ? A.whatYouAsk : 'Τι ζητείται'}</legend>
              <div style={{ display: 'grid', gap: T.sp.sm, marginTop: T.sp.sm }}>
                {target.items.map(i => (
                  <ChipToggle key={i.key} on={picked.includes(i.key)} size="lg" grow
                    onClick={() => setPicked(p => p.includes(i.key) ? p.filter(k => k !== i.key) : [...p, i.key])}>
                    {shown(i)}
                  </ChipToggle>
                ))}
              </div>
            </fieldset>
          ) : (
          <div>
            <p style={label}>{A ? A.whatYouAsk : 'Τι ζητείται'}</p>
            <p style={{ ...TT.body, fontWeight: 600, color: 'var(--text-primary)', margin: `${T.sp.xs}px 0 0` }}>{target.items[0] && shown(target.items[0])}</p>
          </div>
          )}

          <Textarea dictation label={A ? A.note : 'Σημείωση, προαιρετικά'} value={text} onChange={setText} rows={2} autoGrow
            placeholder={A ? A.notePh : 'Π.χ. του Οκτωβρίου, με τις αποδείξεις'} />

          {/* ΜΟΝΟ ΜΕ ΔΕΥΤΕΡΟ ΚΑΝΑΛΙ ΥΠΑΡΧΕΙ ΕΠΙΛΟΓΗ. Σήμερα το γραφείο δεν βλέπει
              email ή κινητό του πελάτη (lib/data/accountant.ts), οπότε το αίτημα
              φεύγει στην εφαρμογή και η ομάδα «Αποστολή με» με ένα πλακίδιο θα ήταν
              επιλογή χωρίς επιλογές. */}
          {channels.length === 1 ? (
            <p style={note}>{A ? A.inAppNote : 'Ο πελάτης το βλέπει στη Λογιστική του, μαζί με τη σημείωση.'}</p>
          ) : (
          <div role="group" aria-labelledby={`${hintId}-l`}>
            <p id={`${hintId}-l`} style={label}>{A ? A.sendWithLabel : 'Αποστολή με'}</p>
            {/* ΚΑΘΕ ΣΕΙΡΑ ΓΕΜΙΖΕΙ ΤΟ ΠΛΑΤΟΣ: πέντε πλακίδια με πλάτος λεκτικού άφηναν
                τη δεύτερη γραμμή με δύο κοντά κουτιά και κενό δεξιά. Κάθε πλακίδιο
                ξεκινά από το λεκτικό του και μεγαλώνει ώσπου να κλείσει η σειρά. */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: T.sp.sm, marginTop: T.sp.sm }}>
              {channels.map(c => {
                const Icon = ICON[c];
                return (
                  <div key={c} style={{ display: 'flex', flex: '1 1 auto' }}>
                    <ChipToggle on={ch === c} onClick={() => setCh(c)} size="lg" grow>
                      <Icon size={16} aria-hidden="true" />{A ? A.channel[c] : ASK_CHANNEL_LABEL[c]}
                    </ChipToggle>
                  </div>
                );
              })}
            </div>
            <p id={hintId} style={{ ...note, marginTop: T.sp.sm }}>
              {A ? (ch === 'viber' ? A.viberHint : external ? A.externalHint(ch) : A.inAppHint) : ch === 'viber'
                ? 'Καταγράφεται στην εφαρμογή και ανοίγει το Viber με το μήνυμα έτοιμο: διάλεξε την επαφή στο Viber.'
                : external
                  ? `Καταγράφεται στην εφαρμογή και ανοίγει ${ch === 'email' ? 'το email' : ch === 'sms' ? 'το SMS' : 'το WhatsApp'} με το μήνυμα έτοιμο.`
                  : 'Ο πελάτης το βλέπει στη Λογιστική του.'}
            </p>
          </div>
          )}

          {external && (
            <div>
              <p style={label}>{A ? A.message : 'Το μήνυμα'}</p>
              <p style={{ ...TT.bodySm, color: 'var(--text-secondary)', margin: `${T.sp.sm}px 0 0`, padding: `${T.sp.md}px ${T.sp.lg}px`, background: 'var(--bg-elevated)', borderRadius: T.radius.chip, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }} lang={A ? 'el' : undefined}>
                {message.body}
              </p>
              {A && <p style={{ ...note, marginTop: T.sp.xs }}>{A.messageGreek}</p>}
            </div>
          )}

          {error && <p role="alert" style={{ ...note, color: 'var(--negative)' }}>{error}</p>}
        </>
      )}
    </Modal>
  );
}
