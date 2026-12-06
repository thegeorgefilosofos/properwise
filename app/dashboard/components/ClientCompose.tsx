'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ClientCompose — μαζική & στοχευμένη επικοινωνία με πελάτες μέσω email.
// Επιλογή παραληπτών (φίλτρα CRM: όλοι με email / VIP / βαθμ. 4+ / αναζήτηση +
// ανά-πελάτη επιλογή), θέμα, κείμενο, «Σύνταξη με AI» και αποστολή τώρα με
// ζωντανό αποτέλεσμα ανά παραλήπτη. Στέλνει μέσω της edge function
// send-client-email (τρέχει με το JWT του χρήστη· RLS· κλειδί Resend server-side).
//
// Σχεδίαση: ίδιο design system με τα υπόλοιπα (Theme tokens, near-monochrome,
// premium overlay + sticky header/footer). Καμία εξάρτηση από MCP.
// ═══════════════════════════════════════════════════════════════════════════
import { useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { T, TT, Btn, Badge, Modal } from '@/components/Theme';
import { failed } from '@/lib/core/dbError';
import { toggleIn } from '@/lib/core/toggleSet';
import { Dictation } from '@/components/dictation/MicButton';
import { useAppEn } from '@/lib/i18n/appEn';

// Ελάχιστο σχήμα πελάτη που χρειάζεται η σύνθεση (το Client του TabClients το ικανοποιεί).
export interface ComposeClient {
  id: string; full_name: string; email: string | null;
  rating?: number | null; vip?: boolean | null; do_not_rent?: boolean | null;
}

interface Result { email: string; name: string | null; status: string; error?: string | null }

const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

// ΤΟ HTML ΤΟ ΓΡΑΦΕΙ Ο ΔΙΑΚΟΜΙΣΤΗΣ. Εδώ ζούσε το `wrapEmailHtml`, που έφτιαχνε
// το μήνυμα στον περιηγητή· η send-client-email όμως έστελνε όποιο HTML της
// ερχόταν, δηλαδή και ό,τι έγραφε κάποιος με ένα `fetch`. Φεύγει πλέον μόνο το
// κείμενο (`bodyText`) και το κέλυφος, οι παράγραφοι και το υποσέλιδο με τον
// αποστολέα γράφονται στο supabase/functions/_shared/emailTemplates.ts. Τα
// {{name}} / {{email}} μένουν ανέπαφα για την εξατομίκευση της συνάρτησης.

const initials = (name: string) =>
  (name.trim().split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join('') || '?').toUpperCase();

export default function ClientCompose({ open, onClose, clients, supabase }: {
  open: boolean; onClose: () => void; clients: ComposeClient[]; supabase: SupabaseClient;
}) {
  const G = useAppEn('guests');
  const X = useAppEn('errors');
  // Επιλέξιμοι = όσοι έχουν έγκυρο email. Οι υπόλοιποι δεν εμφανίζονται.
  const emailable = useMemo(
    () => clients.filter(c => c.email && isEmail(String(c.email).trim())),
    [clients]
  );

  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const [aiBrief, setAiBrief] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const [results, setResults] = useState<Result[] | null>(null);
  /** Η ανά-παραλήπτη ανάλυση δεν διαβάστηκε. Η αποστολή δεν επηρεάζεται· η ΕΙΚΟΝΑ της ναι. */
  const [detailUnread, setDetailUnread] = useState(false);
  const [summary, setSummary] = useState<{ sent: number; failed: number } | null>(null);

  // Αρχικοποίηση: όλοι οι non-blacklist επιλεγμένοι, μία φορά κατά το άνοιγμα.
  const [primed, setPrimed] = useState(false);
  if (open && !primed) {
    setSelected(new Set(emailable.filter(c => !c.do_not_rent).map(c => c.id)));
    setPrimed(true);
  }
  if (!open && primed) setPrimed(false);

  const visible = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return emailable;
    return emailable.filter(c => c.full_name.toLowerCase().includes(t) || String(c.email).toLowerCase().includes(t));
  }, [emailable, q]);

  const selCount = selected.size;
  const toggle = (id: string) => setSelected(s => { return toggleIn(s, id); });
  const setMany = (ids: string[]) => setSelected(new Set(ids));

  if (!open) return null;

  const reset = () => { setResults(null); setSummary(null); setErr(''); setDetailUnread(false); };

  const generateAI = async () => {
    if (!aiBrief.trim()) return;
    setAiBusy(true); setAiErr('');
    try {
      const res = await fetch('/api/anthropic', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          max_tokens: 900,
          system: 'Είσαι βοηθός σύνταξης επαγγελματικών email στα ελληνικά για διαχειριστή/ιδιοκτήτη ακινήτων που χρησιμοποιεί το PROPERWISE. Γράψε ευγενικό, καθαρό, σύντομο και επαγγελματικό email προς πελάτες. Χρησιμοποίησε το {{name}} για την προσφώνηση (π.χ. «Αγαπητέ/ή {{name}},»). Μη βάζεις υπογραφή με ψεύτικα στοιχεία. Επίστρεψε ΑΥΣΤΗΡΑ ένα JSON αντικείμενο {"subject": "...", "body": "..."} χωρίς markdown ή σχόλια.',
          messages: [{ role: 'user', content: `Σύνταξε email με βάση: ${aiBrief.trim()}` }],
        }),
      });
      const data = await res.json();
      // Το κείμενο του διακομιστή είναι δικό μας και ελληνικό· ό,τι άλλο πετάξει
      // (δίκτυο, JSON) περνά από την `failed`, όχι ωμό στην οθόνη.
      if (!res.ok) { setAiErr(typeof data?.error === 'string' && data.error ? data.error : (G && X ? X.failed(G.composingDidnTFinish) : failed('Η σύνταξη δεν ολοκληρώθηκε'))); return; }
      const raw = ((data.content || []) as { type: string; text?: string }[]).find(c => c.type === 'text')?.text?.replace(/```json?|```/g, '').trim() || '{}';
      const p = JSON.parse(raw);
      if (p.subject) setSubject(String(p.subject));
      if (p.body) setBody(String(p.body));
      setAiOpen(false);
    } catch (e) {
      setAiErr(e instanceof SyntaxError ? (G ? G.theReplyWasnT : 'Η απάντηση δεν ήταν έγκυρη. Δοκίμασε ξανά.') : (G && X ? X.failed(G.composingDidnTFinish, e) : failed('Η σύνταξη δεν ολοκληρώθηκε', e)));
    } finally { setAiBusy(false); }
  };

  const send = async () => {
    setErr('');
    const recips = emailable.filter(c => selected.has(c.id)).map(c => ({ email: String(c.email), name: c.full_name, clientId: c.id }));
    if (!subject.trim()) { setErr((G ? G.fillInASubject : 'Συμπλήρωσε θέμα.')); return; }
    if (!recips.length) { setErr((G ? G.pickAtLeastOne : 'Διάλεξε τουλάχιστον έναν παραλήπτη.')); return; }
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-client-email', {
        body: { subject: subject.trim(), bodyText: body, kind: 'broadcast', recipients: recips },
      });
      if (error) {
        let detail = '';
        // Το σφάλμα μιας συνάρτησης Supabase κουβαλά το σώμα της απάντησης στο
        // `context`. Δεν είναι στον δημόσιο τύπο, γι' αυτό δηλώνεται εδώ ρητά.
        try { const d = await (error as { context?: { json?: () => Promise<{ detail?: string; error?: string }> } }).context?.json?.(); detail = d?.detail || d?.error || ''; } catch { /* ignore */ }
        // ΟΧΙ ΟΝΟΜΑΤΑ FUNCTIONS ΚΑΙ ΜΕΤΑΒΛΗΤΩΝ ΠΕΡΙΒΑΛΛΟΝΤΟΣ ΣΤΗΝ ΟΘΟΝΗ.
        // Το παλιό μήνυμα ζητούσε από τον ιδιοκτήτη ακινήτου να ελέγξει αν
        // «έχει γίνει deploy η function send-client-email» και αν «υπάρχει το
        // RESEND_API_KEY» — δύο πράγματα που ούτε μπορεί ούτε πρέπει να δει.
        // Και ονομάτιζε δημόσια ένα μυστικό της υποδομής.
        throw new Error(detail || (G ? G.theMessageWasnT : 'Η αποστολή δεν έγινε. Δοκίμασε ξανά σε λίγο και αν επιμείνει γράψε μας.'));
      }
      const campaignId = data?.campaignId as string | undefined;
      setSummary({ sent: Number(data?.sent) || 0, failed: Number(data?.failed) || 0 });
      // Ζωντανό αποτέλεσμα ανά παραλήπτη από τον πίνακα email_recipients.
      if (campaignId) {
        // ΤΟ ΑΔΕΙΟ ΚΟΥΤΙ ΕΙΝΑΙ ΑΚΡΙΒΩΣ Η ΖΗΜΙΑ ΠΟΥ ΠΕΡΙΓΡΑΦΕΙ ΤΟ ΣΧΟΛΙΟ ΠΙΟ
        // ΚΑΤΩ. Η αποστολή έχει ήδη γίνει κι το άθροισμα («3 απέτυχαν») έρχεται
        // από την απάντηση της συνάρτησης, όχι από εδώ. Αυτή η ανάγνωση λέει
        // ΠΟΙΟΙ — κι όταν αποτύγχανε, το `rows || []` ζωγράφιζε ένα άδειο
        // πλαίσιο κάτω από μια κεφαλίδα που μιλά για αποτυχίες. Ο ιδιοκτήτης
        // που έστειλε σε σαράντα πελάτες μάθαινε ότι τρεις δεν παραδόθηκαν κι
        // δεν είχε κανέναν τρόπο να δει ποιοι.
        const { data: rows, error: rowsErr } = await supabase.from('email_recipients')
          .select('email,name,status,error').eq('campaign_id', campaignId).order('email');
        setDetailUnread(!!rowsErr);
        setResults((rows || []) as Result[]);
      } else {
        setResults(recips.map(r => ({ email: r.email, name: r.name, status: 'sent' })));
      }
    } catch (e) {
      setErr((G && X ? X.failed(G.sendingDidnTFinish, e) : failed('Η αποστολή δεν ολοκληρώθηκε', e)));
    } finally { setSending(false); }
  };

  // ── Στυλ ───────────────────────────────────────────────────────────────────
  const field: React.CSSProperties = {
    width: '100%', padding: '10px 14px', borderRadius: T.radius.inner,
    border: '1px solid var(--border-default)', background: 'var(--bg-surface)',
    color: 'var(--text-primary)', fontSize: 14, fontFamily: T.font.sans, outline: 'none', boxSizing: 'border-box',
  };

  // ── ΤΟ ΠΑΡΑΘΥΡΟ ΕΓΙΝΕ <Modal> ────────────────────────────────────────────
  // Τέταρτο αντίγραφο του ίδιου χειρόγραφου κελύφους (scrim, radius 18,
  // κεφαλίδα με «×», υποσέλιδο δύο στηλών) — και το τέταρτο χωρίς Escape, χωρίς
  // εστίαση μέσα ή επιστροφή μετά, χωρίς κλείδωμα κύλισης του φόντου. Εδώ η
  // κύλιση μετρούσε ιδιαίτερα: η λίστα παραληπτών κυλά μέσα σε δικό της κουτί
  // 208px, οπότε μόλις έφτανε στο τέλος της συνέχιζε να κυλά η σελίδα από πίσω.
  // Το «×» είχε padding 4 (στόχος ~21×30) και το maxHeight ήταν '92vh'.
  //
  // Το υποσέλιδο κρατά και τις δύο καταστάσεις: πριν την αποστολή «Ακύρωση» +
  // «Αποστολή (ν)»· μετά (`results`) «Νέο μήνυμα» + «Κλείσιμο».
  //
  // ── ΟΣΟ ΣΤΕΛΝΕΙ, ΤΟ ΠΑΡΑΘΥΡΟ ΔΕΝ ΚΛΕΙΝΕΙ ────────────────────────────────
  // Η μετατροπή ΠΡΟΣΘΕΤΕΙ έξοδο που δεν υπήρχε: το χειρόγραφο κέλυφος δεν
  // άκουγε πλήκτρα, άρα το Escape δεν έκανε τίποτα. Εδώ κοστίζει περισσότερο
  // απ' οπουδήποτε αλλού: τα email ΕΧΟΥΝ ΗΔΗ ΦΥΓΕΙ και το μόνο σημείο σε όλη
  // την εφαρμογή που δείχνει ποιος παραλήπτης απέτυχε είναι αυτή εδώ η λίστα
  // αποτελεσμάτων. Ένα Escape πριν γυρίσει η αποστολή σβήνει το
  // `results` πριν καν γραφτεί — η μαζική αποστολή έγινε και κανείς δεν μαθαίνει
  // ποτέ ποια μηνύματα δεν παραδόθηκαν. Ίδια φρουρά με το Modal του PortfolioTab.
  const closeIfIdle = () => { if (sending) return; onClose(); };

  const footerInfo = results
    ? (G ? G.yourGuestsRepliesWill : 'Οι απαντήσεις των πελατών θα έρθουν στο email σου.')
    : <>{G ? G.recipientsN(selCount) : <>{selCount} παραλήπτ{selCount === 1 ? 'ης' : 'ες'}</>}{G ? G.repliesComeToYour : ' · οι απαντήσεις έρχονται στο email σου'}</>;

  const footer = results ? (
    <>
      <Btn variant="secondary" onClick={() => { reset(); setSubject(''); setBody(''); }}>{G ? G.newMessage : 'Νέο μήνυμα'}</Btn>
      <Btn variant="primary" onClick={onClose}>{G ? G.close : 'Κλείσιμο'}</Btn>
    </>
  ) : (
    <>
      <Btn variant="secondary" onClick={onClose} disabled={sending}>{G ? G.cancel2 : 'Ακύρωση'}</Btn>
      <Btn variant="primary" onClick={send} disabled={sending || !subject.trim() || selCount === 0}>{sending ? (G ? G.sending : 'Αποστολή…') : (G ? G.send(selCount ? ` (${selCount})` : '') : `Αποστολή${selCount ? ` (${selCount})` : ''}`)}</Btn>
    </>
  );

  return (
    <Modal open={open} onClose={closeIfIdle} size="lg"
      ariaLabel={G ? G.composeMessage : 'Σύνταξη μηνύματος'}
      title={G ? G.composeEmail : 'Σύνταξη email'}
      subtitle={G ? G.groupTargetedMessagesTo : 'Μαζική, στοχευμένη επικοινωνία με τους πελάτες σου'}
      icon={<svg aria-hidden="true" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>}
      footer={footer} footerInfo={footerInfo}>
      <>
          {results ? (
            // ── Αποτέλεσμα αποστολής ────────────────────────────────────────
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ width: 34, height: 34, borderRadius: T.radius.pill, background: (summary?.failed ? 'var(--warning-soft)' : 'var(--positive-soft)'), border: `1px solid ${summary?.failed ? 'var(--warning-border)' : 'var(--positive-border)'}`, color: summary?.failed ? 'var(--warning)' : 'var(--positive)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>✓</div>
                <div>
                  <div style={{ ...TT.h2 }}>{G ? G.sent : 'Στάλθηκε'}</div>
                  <div style={{ ...TT.bodySm }}>{summary?.sent || 0}{G ? G.sent2 : ' στάλθηκαν'}{summary?.failed ? (G ? G.failed(summary.failed) : ` · ${summary.failed} απέτυχαν`) : ''}</div>
                </div>
              </div>
              <div style={{ border: '1px solid var(--border-subtle)', borderRadius: T.radius.popup, overflow: 'hidden' }}>
                {detailUnread && (
                  <div style={{ padding: '11px 14px', fontSize: 'var(--fs-xs)', color: 'var(--warning)', lineHeight: 1.55 }}>{G ? G.thePerRecipientList : 'Η αναλυτική λίστα ανά παραλήπτη δεν διαβάστηκε. Τα μηνύματα στάλθηκαν κανονικά· αυτό που λείπει είναι μόνο η εικόνα του ποιος τα έλαβε. Άνοιξε ξανά το ιστορικό σε λίγο.'}</div>
                )}
                {(results || []).map((r, i) => (
                  <div key={r.email + i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', borderTop: i ? '1px solid var(--border-subtle)' : 'none' }}>
                    <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)' }}>{r.name || r.email}</span>
                      {r.name && <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginLeft: 8 }}>{r.email}</span>}
                    </span>
                    <Badge tone={r.status === 'sent' ? 'positive' : r.status === 'failed' ? 'negative' : 'neutral'}>
                      {r.status === 'sent' ? (G ? G.sent : 'Στάλθηκε') : r.status === 'failed' ? (G ? G.failed2 : 'Απέτυχε') : (G ? G.pending : 'Εκκρεμεί')}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Παραλήπτες */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10, flexWrap: 'wrap' }}>
                  <div style={{ ...TT.label }}>{G ? G.recipients : 'Παραλήπτες'}</div>
                  <div style={{ ...TT.bodySm }}><b style={{ color: 'var(--text-primary)' }}>{selCount}</b>{G ? G.selectedOf : ' επιλεγμένοι από '}{emailable.length}{G ? G.withAnEmail : ' με email'}</div>
                </div>
                {emailable.length === 0 ? (
                  <div style={{ ...TT.bodySm, padding: '14px 0' }}>{G ? G.noneOfYourGuests : 'Κανένας πελάτης δεν έχει καταχωρημένο email. Πρόσθεσε emails στις καρτέλες πελατών για να στείλεις μαζικά.'}</div>
                ) : (
                  <>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                      {/* Δευτερεύοντα και όχι πλακίδια: δεν κρατούν κατάσταση, είναι
                          ενέργειες μαζικής επιλογής που τις καλείς και τελειώνουν. */}
                      <Btn variant="secondary" onClick={() => setMany(emailable.filter(c => !c.do_not_rent).map(c => c.id))}>{G ? G.all : 'Όλοι'}</Btn>

                      <Btn variant="secondary" onClick={() => setMany([])}>{G ? G.clear : 'Καθαρισμός'}</Btn>
                    </div>
                    <input value={q} onChange={e => setQ(e.target.value)} placeholder={G ? G.nameOrEmail : 'Όνομα ή email'} aria-label={G ? G.searchGuests2 : 'Αναζήτηση πελατών'} style={{ ...field, marginBottom: 8 }} />
                    <div style={{ maxHeight: 208, overflowY: 'auto', border: '1px solid var(--border-subtle)', borderRadius: T.radius.popup }}>
                      {visible.map((c, i) => {
                        const on = selected.has(c.id);
                        return (
                          <button key={c.id} onClick={() => toggle(c.id)} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', padding: '9px 12px', border: 'none', borderTop: i ? '1px solid var(--border-subtle)' : 'none', background: on ? 'var(--accent-soft)' : 'transparent', cursor: 'pointer', fontFamily: T.font.sans }}>
                            <span style={{ width: 18, height: 18, borderRadius: T.radius.xs, flexShrink: 0, border: `1.5px solid ${on ? 'var(--accent)' : 'var(--border-default)'}`, background: on ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {on && <svg aria-hidden="true" width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="var(--accent-text)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>}
                            </span>
                            <span style={{ width: 26, height: 26, borderRadius: T.radius.chip, flexShrink: 0, background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', color: 'var(--accent)', fontWeight: 700, fontSize: 'var(--fs-xs)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{initials(c.full_name)}</span>
                            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                              <span style={{ display: 'block', fontSize: 'var(--fs-base)', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.full_name}</span>
                              <span style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.email}</span>
                            </span>

                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* Μήνυμα */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
                  <div style={{ ...TT.label }}>{G ? G.message : 'Μήνυμα'}</div>
                  <Btn variant="ghost" onClick={() => setAiOpen(o => !o)}>
                    <svg aria-hidden="true" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v3m0 12v3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M3 12h3m12 0h3M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1"/></svg>{G ? G.composeWithAi : 'Σύνταξη με AI'}</Btn>
                </div>

                {aiOpen && (
                  <div style={{ border: '1px solid var(--accent-border)', background: 'var(--accent-soft)', borderRadius: T.radius.popup, padding: 14, marginBottom: 12 }}>
                    <div style={{ ...TT.bodySm, marginBottom: 8 }}>{G ? G.tellMeBrieflyWhat : 'Πες μου με λίγα λόγια τι θέλεις να πεις· θα το γράψω επαγγελματικά.'}</div>
                    <Dictation multiline value={aiBrief} onChange={setAiBrief} style={{ marginBottom: 10 }}>
                      <textarea aria-label={G ? G.whatTheMessageShould : 'Τι θέλεις να λέει το μήνυμα'} value={aiBrief} onChange={e => setAiBrief(e.target.value)} rows={2}
                        placeholder={G ? G.thankYouAfterThe : 'Ευχαριστήριο μετά τη διαμονή + κάλεσμα για κράτηση με 10% έκπτωση την επόμενη φορά'}
                        style={{ ...field, resize: 'vertical' }} />
                    </Dictation>
                    {aiErr && <div style={{ fontSize: 12, color: 'var(--negative)', marginBottom: 8 }}>{aiErr}</div>}
                    <Btn variant="primary" onClick={generateAI} disabled={aiBusy || !aiBrief.trim()}>{aiBusy ? (G ? G.composing : 'Σύνταξη…') : (G ? G.composeText : 'Σύνταξη κειμένου')}</Btn>
                  </div>
                )}

                <input aria-label={G ? G.messageSubject : 'Θέμα μηνύματος'} value={subject} onChange={e => setSubject(e.target.value)} placeholder={G ? G.subject : 'Θέμα'} style={{ ...field, marginBottom: 10 }} />
                <Dictation multiline value={body} onChange={setBody}>
                  <textarea aria-label={G ? G.messageText : 'Κείμενο μηνύματος'} value={body} onChange={e => setBody(e.target.value)} rows={8}
                    placeholder={G ? G.writeYourMessageHere : 'Γράψε το μήνυμά σου εδώ…'} style={{ ...field, resize: 'vertical', lineHeight: 1.6 }} />
                </Dictation>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>{G ? G.personalisation : 'Προσωποποίηση:'}</span>
                  <code style={{ fontSize: 'var(--fs-xs)', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.xs, padding: '2px 6px', fontFamily: T.font.mono, color: 'var(--text-secondary)' }}>{'{{name}}'}</code>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>{G ? G.becomesEachRecipientS : 'γίνεται το όνομα κάθε παραλήπτη'}</span>
                </div>
              </div>

              {err && <div style={{ fontSize: 'var(--fs-base)', color: 'var(--negative)', background: 'var(--negative-soft)', border: '1px solid var(--negative-border)', borderRadius: 10, padding: '10px 14px' }}>{err}</div>}
            </>
          )}
      </>
    </Modal>
  );
}
