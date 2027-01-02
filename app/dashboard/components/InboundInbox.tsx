'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΕΙΣΕΡΧΟΜΕΝΑ: ΑΠΟ ΤΟ ΠΡΟΩΘΗΜΕΝΟ EMAIL ΣΤΗ ΔΑΠΑΝΗ, ΜΕ ΕΝΑ ΠΑΤΗΜΑ
// ─────────────────────────────────────────────────────────────────────────
// ΟΤΑΝ ΔΕΝ ΥΠΑΡΧΕΙ ΤΙΠΟΤΑ, ΔΕΝ ΥΠΑΡΧΕΙ ΤΙΠΟΤΑ. Καμία κάρτα «δεν έχεις
// εισερχόμενα», κανένα άδειο πλαίσιο. Η οθόνη των Δαπανών είναι για τις
// δαπάνες· αυτό εδώ εμφανίζεται μόνο όταν έχει κάτι να πει.
//
// ΤΟ ΠΟΣΟ ΠΟΥ ΔΕΝ ΔΙΑΒΑΣΤΗΚΕ ΖΗΤΙΕΤΑΙ, ΔΕΝ ΜΑΝΤΕΥΕΤΑΙ. Οταν το κείμενο του
// λογαριασμού δεν έλεγε καθαρά ποιο είναι το ποσό, το πεδίο είναι κενό και το
// κουμπί κλειστό μέχρι να γραφτεί. Ενα προσυμπληρωμένο μηδέν ή ένα «περίπου»
// θα ήταν λάθος αριθμός σε φορολογικά βιβλία, γραμμένος με βεβαιότητα.
//
// ΛΕΕΙ ΣΕ ΠΟΙΟ ΑΚΙΝΗΤΟ ΠΑΕΙ ΚΑΙ ΑΦΗΝΕΙ ΝΑ ΑΛΛΑΞΕΙ. Το μήνυμα ήρθε στον
// ΛΟΓΑΡΙΑΣΜΟ, όχι σε ακίνητο: η ουρά φέρνει τα εκκρεμή ΟΛΩΝ των ακινήτων. Η
// καταχώρηση γραφόταν πάντα στο ακίνητο που ήταν ανοιχτό, χωρίς επιλογή: ο
// λογαριασμός ρεύματος του δεύτερου ακινήτου, ανοιγμένος από το πρώτο, έπεφτε
// στο λάθος ακίνητο και στη λάθος φορολογική εικόνα. Με περισσότερα από ένα
// ακίνητα, κάθε γραμμή λέει πού πάει και η φόρμα έχει επιλογή «Ακίνητο».
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as inbound from '@/lib/data/inbound';
import { T, TT, Card, SecHdr, Btn, fe, fieldRow } from '@/components/Theme';
import { NumberInput, DatePicker, CustomSelect } from './UIComponents';
import { expenseTitle } from '@/lib/inbound/parse';
import { CATEGORIES, BY_SLUG, resolveCategory } from '@/lib/expenses/taxonomy';
import { groupForCategory } from '@/lib/expenses/groups';
import { hintAction, hintFor, type Hint } from '@/lib/expenses/hints';
import * as hintStore from '@/lib/data/categoryHints';
import { notify, notifyError } from '@/components/Toast';
import { athensToday } from '@/lib/core/time';
import { Paperclip } from 'lucide-react';
import { bulkReady, bulkLabel, billMonth } from '@/lib/inbound/bulk';
import { myaadeKindOf, ATTACHMENT_NOTE } from '@/lib/inbound/attachments';
import { openMyaadeImport } from './myaadeOpen';

interface Props {
  propertyId: string;
  userId: string;
  /** Το όνομα του ακινήτου όπου θα γραφτεί η δαπάνη. */
  propertyName?: string;
  /** Όλα τα ακίνητα του χρήστη, για την επιλογή «Ακίνητο». */
  properties?: { id: string; name: string }[];
  /** Ειδοποιεί το καθολικό ότι μπήκε γραμμή, ώστε να ξαναδιαβάσει. */
  onFiled?: () => void;
  /** Πόσα περιμένουν: το «N νέα» της γραμμής «Εισερχόμενα» (TabFinances). */
  onCount?: (n: number) => void;
  /** Γ1: πόσα μπήκαν μόνα τους, ώστε η γραμμή «Εισερχόμενα» να μένει ορατή για την «Αναίρεση». */
  onAuto?: (n: number) => void;
}

/** Η γραμμή όπως τη διορθώνει ο άνθρωπος πριν την καταχωρήσει. */
interface Draft { amount: string; date: string; slug: string; propertyId: string }

/** Πόση ώρα μένει ανοιχτή η αναίρεση, ίδια με τον Προϋπολογισμό. */
const UNDO_MS = 6000;

/** «10/09» για φέτος, «10/09/25» για παλιότερα: ίδιο ιδίωμα με το καθολικό. */
const dayMonth = (iso: string): string => {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return y === athensToday().slice(0, 4) ? `${d}/${m}` : `${d}/${m}/${y.slice(2)}`;
};

export default function InboundInbox({ propertyId, userId, propertyName, properties = [], onFiled, onCount, onAuto }: Props) {
  const supabase = createClient();
  const [rows, setRows] = useState<inbound.MessageRow[]>([]);
  // Γ1: όσα μπήκαν μόνα τους (επαληθευμένος πάροχος, ένα είδος), με «Αναίρεση».
  const [auto, setAuto] = useState<inbound.AutoRow[]>([]);
  const [showAuto, setShowAuto] = useState<boolean | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [hints, setHints] = useState<Hint[]>([]);
  // ═══ ΜΙΑ ΑΝΟΙΧΤΗ ΤΗ ΦΟΡΑ. ΤΟ ΓΙΑΤΙ ΕΙΝΑΙ ΜΕΤΡΗΜΕΝΟ ══════════════════════
  // Η ουρά αποδιδόταν με `rows.map` και ΚΑΘΕ εισερχόμενο έβγαινε ως πλήρης
  // φόρμα: κατηγορία, ποσό, ημερομηνία, δύο κουμπιά. Χωρίς όριο.
  //
  // ΤΙ ΚΟΣΤΙΖΕ, ΣΤΑ 375 ΜΕ ΕΞΙ ΕΚΚΡΕΜΗ ΜΗΝΥΜΑΤΑ:
  //
  //     το πρώτο ποσό του ΧΡΗΣΤΗ εμφανιζόταν στα   3.897 px
  //     χειριστήρια που περνούσε πριν από αυτό         35
  //
  // Είναι σχεδόν πέντε οθόνες τηλεφώνου. Καμία άλλη καρτέλα δεν πλησιάζει: η
  // δεύτερη χειρότερη είναι στα 1.798 και η διάμεσος κάτω από 500. Σε καρτέλα
  // που λέγεται «Δαπάνες», ο ιδιοκτήτης ταξινομούσε το ταχυδρομείο του πριν
  // δει έστω ένα ευρώ από τα δικά του.
  //
  // ΚΑΙ ΔΕΝ ΕΙΧΕ ΤΑΒΑΝΙ. Είκοσι εκκρεμείς λογαριασμοί σημαίνουν εκατό
  // χειριστήρια στη σειρά. Το κόστος μεγαλώνει με ό,τι ΔΕΝ έχει προλάβει ο
  // χρήστης, δηλαδή χτυπά χειρότερα όποιον έχει μείνει πίσω.
  //
  // ΤΙΠΟΤΑ ΔΕΝ ΚΡΥΒΕΤΑΙ ΚΑΙ ΤΙΠΟΤΑ ΔΕΝ ΦΕΥΓΕΙ. Ολα τα μηνύματα μένουν στη
  // λίστα και με τη σειρά τους· τα κλειστά γίνονται μία γραμμή που ανοίγει με
  // ένα πάτημα. Το προσχέδιο κάθε γραμμής ζει ήδη στο `drafts` με κλειδί το
  // id, οπότε ό,τι έχει πληκτρολογηθεί δεν χάνεται όταν κλείσει.
  const [anoixto, setAnoixto] = useState<string | null>(null);

  // Η ΑΝΑΓΝΩΣΗ ΕΙΝΑΙ ΣΥΝΔΡΟΜΗ ΣΕ ΕΞΩΤΕΡΙΚΟ ΣΥΣΤΗΜΑ, ΟΧΙ ΥΠΟΛΟΓΙΣΜΟΣ: η
  // κατάσταση γράφεται μέσα στην απάντηση και ο διακόπτης `live` σταματά τη
  // γραφή αν η οθόνη έφυγε πριν απαντήσει η βάση.
  // Η ΑΝΑΙΡΕΣΗ ΞΑΝΑΔΙΑΒΑΖΕΙ ΤΗΝ ΟΥΡΑ ΑΠΟ ΤΗ ΒΑΣΗ. Το προσχέδιο όποιας γραμμής
  // υπάρχει ήδη μένει όπως το άφησε ο άνθρωπος· μόνο οι νέες παίρνουν αρχικό.
  const [reloadNonce, setReloadNonce] = useState(0);
  useEffect(() => {
    let live = true;
    inbound.pending(supabase, userId).then(({ rows: found }) => {
      if (!live) return;
      setRows(found);
      setDrafts(prev => Object.fromEntries(found.map(r => [r.id, prev[r.id] ?? {
        amount: r.amount === null ? '' : String(r.amount),
        date: r.due_date || r.issue_date || athensToday(),
        slug: resolveCategory(r.category) || '',
        propertyId,
      }])));
    });
    inbound.autoFiled(supabase, userId).then(({ rows: found }) => { if (live) setAuto(found); });
    // ΟΙ ΚΑΝΟΝΕΣ ΤΟΥ ΙΔΙΟΚΤΗΤΗ ΔΙΑΒΑΖΟΝΤΑΙ ΓΙΑ ΔΥΟ ΛΟΓΟΥΣ: για να ξέρει η οθόνη
    // ΓΙΑΤΙ μια κατηγορία ήρθε έτσι και για να μη γραφτεί ξανά κανόνας που
    // υπάρχει ήδη. Η αποτυχία δεν έχει μήνυμα: τα εισερχόμενα δουλεύουν και
    // χωρίς αυτούς, όπως δούλευαν πάντα.
    hintStore.forUser(supabase, userId).then(({ rows: found }) => {
      if (live) setHints(hintStore.asHints(found));
    });
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, reloadNonce]);

  useEffect(() => { onCount?.(rows.length); }, [rows.length, onCount]);
  useEffect(() => { onAuto?.(auto.length); }, [auto.length, onAuto]);

  if (!rows.length && !auto.length) return null;

  const patch = (id: string, part: Partial<Draft>) =>
    setDrafts(d => ({ ...d, [id]: { ...d[id], ...part } }));

  /** Μία καταχώρηση, χωρίς μηνύματα: τα λέει όποιος την καλεί. */
  const fileOne = async (r: inbound.MessageRow): Promise<inbound.FileResult | null> => {
    const draft = drafts[r.id];
    const amount = parseFloat((draft?.amount || '').replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0 || !draft?.date) return null;
    // Η ΚΑΤΗΓΟΡΙΑ ΤΗΣ ΟΘΟΝΗΣ ΕΙΝΑΙ Η ΚΑΤΗΓΟΡΙΑ ΠΟΥ ΓΡΑΦΕΤΑΙ. Πριν, ό,τι κι αν
    // έδειχνε η γραμμή, καταχωρούνταν η πρόταση της βάσης.
    const cat = draft.slug ? BY_SLUG[draft.slug] : null;
    const label = cat ? cat.label : (r.category || 'Άλλο');
    const res = await inbound.fileAsExpense(supabase, r.id, {
      propertyId: draft.propertyId || propertyId, userId,
      description: expenseTitle(r.vendor, r.subject || '', label),
      amount,
      date: draft.date,
      category: label,
      expenseGroup: cat ? groupForCategory(cat) : (r.expense_group || undefined),
      vendor: r.vendor,
    });
    // Η ΔΙΟΡΘΩΣΗ ΜΑΘΑΙΝΕΤΑΙ ΜΟΝΟ ΟΤΑΝ ΕΓΙΝΕ. Οποιος δέχτηκε την πρόταση δεν
    // δίδαξε τίποτα και δεν πρέπει να γραφτεί κανόνας στο όνομά του.
    if (cat && draft.slug !== (resolveCategory(r.category) || '')) {
      const action = hintAction(r.vendor, r.subject || '', cat.label);
      if (action && 'forget' in action) await hintStore.forget(supabase, userId, action.key);
      else if (action) await hintStore.learn(supabase, userId, action.key, action.category);
    }
    return res;
  };

  const file = async (r: inbound.MessageRow) => {
    setBusy(r.id);
    const res = await fileOne(r);
    setBusy(null);
    if (!res) return;
    if (!res.expenseId) { notifyError('Η δαπάνη δεν καταχωρήθηκε. Δοκίμασε ξανά.'); return; }
    // Η ΔΑΠΑΝΗ ΥΠΑΡΧΕΙ ΚΑΙ ΤΟ ΛΕΜΕ, ακόμη κι όταν το σημάδι δεν γράφτηκε. Η
    // εναλλακτική —«κάτι πήγε στραβά»— θα έκανε τον ιδιοκτήτη να την ξαναγράψει.
    if (res.orphaned) notifyError('Η δαπάνη καταχωρήθηκε. Αν ξαναφανεί το μήνυμα, μην το καταχωρήσεις πάλι.');
    setRows(list => list.filter(x => x.id !== r.id));
    onFiled?.();
  };

  // ═══ «ΚΑΤΑΧΩΡΗΣΗ ΟΛΩΝ», ΜΕ ΑΝΑΙΡΕΣΗ (αξιολόγηση σχεδίασης 3) ═══════════════
  // Μία μία, με τη σειρά της ουράς, ώστε μια αποτυχία στη μέση να αφήνει ό,τι
  // γράφτηκε γραμμένο και ό,τι δεν γράφτηκε στη λίστα. Η αναίρεση γυρίζει
  // ακριβώς όσες καταχωρήθηκαν τώρα, όχι παλαιότερες.
  const ready = bulkReady(rows, drafts);
  const fileAll = async () => {
    setBusy('all');
    const done: { messageId: string; expenseId: string }[] = [];
    let failedCount = 0;
    for (const r of ready) {
      const res = await fileOne(r);
      if (res?.expenseId) done.push({ messageId: r.id, expenseId: res.expenseId });
      else failedCount++;
    }
    setBusy(null);
    const ids = new Set(done.map(d => d.messageId));
    setRows(list => list.filter(x => !ids.has(x.id)));
    if (done.length) onFiled?.();
    if (failedCount) notifyError(failedCount === 1 ? 'Ένας λογαριασμός δεν καταχωρήθηκε. Έμεινε στη λίστα.' : `${failedCount} λογαριασμοί δεν καταχωρήθηκαν. Έμειναν στη λίστα.`);
    if (!done.length) return;
    notify(done.length === 1 ? 'Καταχωρήθηκε ένας λογαριασμός' : `Καταχωρήθηκαν ${done.length} λογαριασμοί`, {
      duration: UNDO_MS,
      action: {
        label: 'Αναίρεση',
        onClick: () => {
          void Promise.all(done.map(d => inbound.unfile(supabase, d.messageId, d.expenseId))).then(results => {
            if (results.some(x => x.error)) notifyError('Δεν αναιρέθηκαν όλες οι καταχωρήσεις.');
            setReloadNonce(n => n + 1);
            onFiled?.();
          });
        },
      },
    });
  };
  const allLabel = bulkLabel(ready.length);

  // «Αναίρεση» αυτόματης καταχώρησης: η δαπάνη σβήνει, το μήνυμα ξαναγίνεται «για έλεγχο».
  const undoAuto = async (r: inbound.AutoRow) => {
    if (!r.expense_id) return;
    setBusy(r.id);
    const { error } = await inbound.unfile(supabase, r.id, r.expense_id, true);
    setBusy(null);
    if (error) { notifyError('Η αναίρεση δεν έγινε. Δοκίμασε ξανά.'); return; }
    setAuto(list => list.filter(x => x.id !== r.id));
    setAnoixto(r.id);
    setReloadNonce(n => n + 1);
    onFiled?.();
  };
  const autoOpen = showAuto ?? !rows.length;

  const drop = async (id: string) => {
    setBusy(id);
    const { error } = await inbound.dismiss(supabase, id);
    setBusy(null);
    if (error) { notifyError('Το εισερχόμενο δεν απορρίφθηκε. Δοκίμασε ξανά.'); return; }
    setRows(list => list.filter(x => x.id !== id));
    notify('Αφαιρέθηκε από τα εισερχόμενα', {
      duration: UNDO_MS,
      action: {
        label: 'Αναίρεση',
        onClick: () => {
          inbound.restore(supabase, id).then(({ error: e }) => {
            if (e) notifyError('Το εισερχόμενο δεν επανήλθε. Δοκίμασε ξανά.');
            else setReloadNonce(n => n + 1);
          });
        },
      },
    });
  };

  // Πολλά ακίνητα: κάθε γραμμή λέει πού πάει. Ένα: το λέει η κεφαλίδα.
  const many = properties.length > 1;
  const nameOf = (id: string): string =>
    properties.find(p => p.id === id)?.name || (id === propertyId ? propertyName || '' : '');

  // Αν το ανοιχτό καταχωρήθηκε ή απορρίφθηκε, ανοίγει το επόμενο της ουράς.
  // ΤΙΠΟΤΑ ΔΕΝ ΑΝΟΙΓΕΙ ΜΟΝΟ ΤΟΥ (αξιολόγηση «πιο απλό», 29/11/2026). Η πρώτη
  // εγγραφή ήταν ανοιχτή φόρμα με τέσσερα πεδία και δεύτερο κύριο κουμπί στην
  // ίδια οθόνη με τη «Νέα δαπάνη». Τώρα όλες είναι γραμμές· ανοίγει όποια πατηθεί.
  const anoixtoId = rows.some(x => x.id === anoixto) ? anoixto : null;

  return (
    <Card style={{ marginBottom: T.sp.lg }}>
      {/* Στο τηλέφωνο το θέμα κρύβεται στην κλειστή γραμμή: αποστολέας,
          ημερομηνία και ποσό ξεχωρίζουν πέντε ίδια θέματα, το θέμα όχι. */}
      <style>{`@media (max-width: 480px) { .inbound-row > .inbound-what { display: none; } .inbound-row > .inbound-prop { flex: 1 1 0; } }`}</style>
      {/* ΧΩΡΙΣ ΥΠΟΤΙΤΛΟ (αξιολόγηση σχεδίασης 3). «Η καταχώρηση γράφεται στο
          ακίνητο …» ήταν πρόταση πριν από το πρώτο πεδίο για κάτι που η σελίδα
          ήδη λέει. Με πολλά ακίνητα το λέει η γραμμή και το πεδίο «Ακίνητο». */}
      <SecHdr label="Από email"
        right={allLabel ? <Btn variant="secondary" onClick={() => { void fileAll(); }} disabled={busy !== null}>{busy === 'all' ? 'Καταχώρηση…' : allLabel}</Btn> : undefined} />
      <div style={{ display: 'grid', gap: 10 }}>
        {rows.map(r => {
          const draft = drafts[r.id] || { amount: '', date: '', slug: '', propertyId };
          const amount = parseFloat((draft.amount || '').replace(',', '.'));
          const ready = Number.isFinite(amount) && amount > 0 && !!draft.date;
          const known = r.amount !== null;
          const learned = hintFor(hints, r.vendor) === r.category;
          const stamp = r.due_date || r.issue_date;
          const month = billMonth(r.subject);
          // Η ΕΤΙΚΕΤΑ ΚΟΥΒΑΛΑΕΙ ΤΗΝ ΠΡΟΕΛΕΥΣΗ. «Ημερομηνία λήξης» και
          // «Ημερομηνία έκδοσης» δεν είναι το ίδιο πράγμα για τα βιβλία και
          // πριν η διάκριση ζούσε σε ξεχωριστή γραμμή κειμένου.
          const dateLabel = r.due_date ? 'Ημερομηνία λήξης'
            : r.issue_date ? 'Ημερομηνία έκδοσης'
            : 'Ημερομηνία';
          // ΤΙ ΔΙΑΒΑΣΤΗΚΕ, ΟΤΑΝ Ο ΑΝΘΡΩΠΟΣ ΤΟ ΑΛΛΑΞΕ. Χωρίς αυτό, η διόρθωση
          // σβήνει το μόνο ίχνος του τι έλεγε το μήνυμα.
          const readAmount = r.amount === null ? null : Number(r.amount);
          const amountChanged = readAmount != null && Number.isFinite(amount)
            && Math.abs(amount - readAmount) > 0.005;

          // ── Ε9 Ή ΠΡΑΞΗ ΕΝΦΙΑ ΑΠΟ ΣΥΝΗΜΜΕΝΟ: ΔΕΝ ΕΙΝΑΙ ΔΑΠΑΝΗ ────────────────
          // Το PDF δεν κρατήθηκε (lib/inbound/attachments.ts)· η γραμμή ανοίγει
          // τη μαζική εισαγωγή, όπου το αρχείο ανεβαίνει από το αρχικό email.
          const mk = myaadeKindOf(r.category);
          if (mk) return (
            <div key={r.id} style={{ display: 'grid', gap: 10, padding: '12px 14px', minWidth: 0, borderRadius: T.radius.card, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
              <span style={{ ...TT.body, fontWeight: 600, color: 'var(--text-primary)' }}>{mk === 'e9' ? 'Ε9 από email' : 'Πράξη ΕΝΦΙΑ από email'}</span>
              <span style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>
                {r.subject || 'Χωρίς θέμα'} · Το συνημμένο PDF περνά από τη μαζική εισαγωγή, με το αρχείο του αρχικού email.
              </span>
              <div className="act-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Btn variant="primary" onClick={() => openMyaadeImport()}>Μαζική εισαγωγή</Btn>
                <Btn variant="secondary" onClick={() => drop(r.id)} disabled={busy === r.id}>Απόρριψη</Btn>
              </div>
            </div>
          );

          // ── ΚΛΕΙΣΤΟ: ΜΙΑ ΓΡΑΜΜΗ ΠΟΥ ΛΕΕΙ ΤΑ ΤΡΙΑ ΠΟΥ ΧΡΕΙΑΖΟΝΤΑΙ ──────────
          // Ποιος το έστειλε, τι λέει το θέμα, τι ποσό διαβάστηκε. Ο ιδιοκτήτης
          // βλέπει ΟΛΗ την ουρά με μια ματιά και ανοίγει όποιο θέλει, με τη
          // σειρά που θέλει. Ενα `<button>` και όχι `div`, ώστε να ανακοινώνεται
          // ως κουμπί και να πατιέται με πληκτρολόγιο.
          if (r.id !== anoixtoId) return (
            <button key={r.id} type="button" className="inbound-row" onClick={() => setAnoixto(r.id)}
              aria-expanded={false}
              aria-label={`Άνοιγμα: ${r.vendor || r.from_address || 'άγνωστος αποστολέας'}${known ? `, ${fe(readAmount!)}` : ''}`}>
              {/* Το `textWrap: undefined` κρατά ζωντανό το `white-space: nowrap`
                  της κλάσης: το `text-wrap` του `TT.*` είναι συντομογραφία και
                  ξαναγράφει το `text-wrap-mode`, οπότε ενσωματωμένο νικούσε την
                  κλάση και η γραμμή τύλιγε σε τέσσερις σειρές στα 320. */}
              <span className="inbound-who po-elide" style={{ ...TT.body, textWrap: undefined, fontWeight: 600, color: 'var(--text-primary)' }}>
                {r.vendor || r.from_address || 'Άγνωστος αποστολέας'}
              </span>
              {/* Το θέμα παίρνει ό,τι περισσεύει και αποσιωπάται· δεν σπρώχνει
                  ποτέ το ποσό έξω από τη γραμμή. Το πώς ζει στην `.inbound-row`
                  του globals.css, μαζί με την αιώρηση και την εστίαση. */}
              <span className="inbound-what po-elide" style={{ ...TT.bodySm, textWrap: undefined, color: 'var(--text-secondary)' }}>
                {r.subject || 'Χωρίς θέμα'}
              </span>
              {many && (
                <span className="inbound-prop po-elide" style={{ ...TT.bodySm, textWrap: undefined, color: 'var(--text-tertiary)', flex: '0 1 auto', minWidth: 0, maxWidth: '30%' }}>
                  {nameOf(draft.propertyId)}
                </span>
              )}
              {/* ΠΕΝΤΕ ΙΔΙΑ ΘΕΜΑΤΑ ΞΕΧΩΡΙΖΟΥΝ ΑΠΟ ΤΗΝ ΗΜΕΡΟΜΗΝΙΑ. Πέντε «ΔΕΗ
                  Λογαριασμός ρεύματος…» διέφεραν μόνο στο ποσό. */}
              {/* ΚΑΙ ΤΟ ΙΔΙΟ ΤΟ 10/09 ΣΕ ΠΕΝΤΕ ΓΡΑΜΜΕΣ (αξιολόγηση σχεδίασης 3): ο μήνας
                  του λογαριασμού («Ιαν 2026») όπου το θέμα τον λέει, αλλιώς η ημέρα. */}
              {(month || stamp) && (
                <span style={{ ...TT.bodySm, textWrap: undefined, color: 'var(--text-tertiary)', whiteSpace: 'nowrap', flex: '0 0 auto', marginLeft: 'auto', fontVariantNumeric: 'tabular-nums' }}>
                  {month || dayMonth(stamp!)}
                </span>
              )}
              {/* Το ποσό που ΔΕΝ διαβάστηκε το λέει με λέξεις, όχι με παύλα: η
                  παύλα διαβάζεται ως μηδέν. */}
              <span className="inbound-sum" style={{ ...TT.bodySm, textWrap: undefined, fontWeight: 600,
                color: known ? 'var(--text-primary)' : 'var(--text-tertiary)', marginLeft: month || stamp ? undefined : 'auto' }}>
                {known ? fe(readAmount!) : 'χωρίς ποσό'}
              </span>
            </button>
          );

          return (
            /* ΤΟ `minWidth: 0` ΔΕΝ ΕΙΝΑΙ ΔΙΑΚΟΣΜΗΤΙΚΟ. Η γραμμή είναι στοιχείο
               πλέγματος και τα στοιχεία πλέγματος ξεκινούν με `min-width: auto`,
               δηλαδή αρνούνται να γίνουν στενότερα από το ελάχιστο περιεχόμενό
               τους. ΜΕΤΡΗΜΕΝΟ ΣΕ 320 (One UI με μεγάλη γραμματοσειρά): η κάρτα
               δίνει 266 και η γραμμή έπαιρνε 304, δηλαδή έβγαινε 38 έξω από τη
               δεξιά της άκρη, με το «€» του ποσού πάνω από το περίγραμμα. Με το
               μηδέν, η γραμμή δέχεται το πλάτος που της δίνεται και τα πεδία
               μέσα της στριμώχνονται κανονικά, όπως κάνουν σε κάθε άλλη οθόνη. */
            <div key={r.id} style={{
              display: 'grid', gap: 10, padding: '12px 14px', minWidth: 0,
              borderRadius: T.radius.card, background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline', flexWrap: 'wrap' }}>
                <span style={{ ...TT.body, fontWeight: 600, color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  {r.vendor || r.from_address || 'Άγνωστος αποστολέας'}
                  {/* ΤΟ ΣΥΝΗΜΜΕΝΟ ΕΙΝΑΙ ΣΥΝΔΕΤΗΡΑΣ, ΟΧΙ ΠΡΟΤΑΣΗ (αξιολόγηση σχεδίασης 3).
                      Δεν αποθηκεύεται (μόνο το πλήθος του), οπότε δεν ανοίγει: το
                      πού βρίσκεται το λέει η ετικέτα του. */}
                  {r.attachments > 0 && (
                    <span role="img" aria-label={r.attachments === 1 ? 'Ένα συνημμένο στο αρχικό μήνυμα' : `${r.attachments} συνημμένα στο αρχικό μήνυμα`}
                      title={r.attachments === 1 ? 'Ένα συνημμένο στο αρχικό μήνυμα' : `${r.attachments} συνημμένα στο αρχικό μήνυμα`}
                      style={{ display: 'inline-flex', color: 'var(--text-tertiary)' }}>
                      <Paperclip size={14} aria-hidden="true" />
                    </span>
                  )}
                </span>
              </div>

              <div style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>
                {r.subject || 'Χωρίς θέμα'}
              </div>

              {/* Η ΚΑΤΗΓΟΡΙΑ ΕΦΥΓΕ ΑΠΟ ΕΔΩ ΚΑΙ ΕΓΙΝΕ ΕΠΙΛΟΓΗ. Γραμμένη ως κείμενο,
                  ήταν πρόταση που για να διορθωθεί ήθελε καταχώρηση, άνοιγμα του
                  καθολικού και δεύτερη φόρμα. Τώρα διορθώνεται εκεί που
                  φαίνεται και η διόρθωση κρατιέται για την επόμενη φορά. */}
              {/* Η ΗΜΕΡΟΜΗΝΙΑ ΕΦΥΓΕ ΑΠΟ ΕΔΩ ΚΑΙ ΜΠΗΚΕ ΣΤΗΝ ΕΤΙΚΕΤΑ ΤΟΥ ΠΕΔΙΟΥ.
                  Γραμμένη και στις δύο θέσεις, το ίδιο νούμερο λεγόταν δύο
                  φορές· η ετικέτα λέει ΤΙ διάβασε το μήνυμα («λήξης» ή
                  «έκδοσης») και το πεδίο ΤΙ θα γραφτεί. */}
              {!stamp && (
                <div style={{ ...TT.bodySm, color: 'var(--text-tertiary)' }}>Χωρίς ημερομηνία στο μήνυμα</div>
              )}

              <div {...fieldRow(180)}>
                {many && (
                  <CustomSelect label="Ακίνητο" value={draft.propertyId} onChange={v => patch(r.id, { propertyId: v })}
                    options={properties.map(p => ({ value: p.id, label: p.name }))} />
                )}
                <div style={{ minWidth: 0 }}>
                  <span style={{ ...TT.bodySm, display: 'block', marginBottom: 6, color: 'var(--text-secondary)' }}>Κατηγορία</span>
                  <CustomSelect ariaLabel="Κατηγορία δαπάνης" value={draft.slug} onChange={v => patch(r.id, { slug: v })}
                    placeholder="Χωρίς κατηγορία"
                    options={CATEGORIES.map(c => ({ value: c.slug, label: c.label }))} />
                </div>
                {/* ══════════════════════════════════════════════════════════
                    ΤΟ ΔΙΑΒΑΣΜΕΝΟ ΠΟΣΟ ΔΕΝ ΕΙΝΑΙ ΟΡΙΣΤΙΚΟ

                    Οταν ο αναγνώστης έβγαζε ποσό, το πεδίο ΔΕΝ αποδιδόταν
                    καθόλου: το νούμερο τυπωνόταν ως κείμενο στην κεφαλίδα και
                    δεν υπήρχε τρόπος να διορθωθεί. Ο ιδιοκτήτης που έβλεπε
                    λάθος ποσό είχε ΜΟΝΟ μία έξοδο, το «Δεν είναι δαπάνη» και
                    μετά χειροκίνητη καταχώρηση από την αρχή.

                    Και το λάθος ποσό είναι υπαρκτό, όχι θεωρητικό: το ίδιο
                    αρχείο του αναγνώστη κρατά τέσσερα σχήματα λογαριασμού που
                    έβγαζαν ημερομηνία, χιλιάδες ή αριθμό λογαριασμού στη θέση
                    του ποσού. Ο,τι διαβάζει μηχανή, ο άνθρωπος το διορθώνει.
                    ══════════════════════════════════════════════════════════ */}
                <NumberInput label="Ποσό" value={draft.amount} suffix="€"
                  onChange={v => patch(r.id, { amount: v })} placeholder="" />
                <DatePicker label={dateLabel} value={draft.date} onChange={v => patch(r.id, { date: v })} />
              </div>

              {/* ΤΟ ΓΙΑΤΙ, ΟΤΑΝ Η ΚΑΤΗΓΟΡΙΑ ΔΕΝ ΒΓΗΚΕ ΑΠΟ ΤΟ ΚΕΙΜΕΝΟ. Μια
                  κατηγορία που εμφανίζεται χωρίς εξήγηση είναι μαντεψιά· αυτή
                  εδώ την έγραψε ο ίδιος ο ιδιοκτήτης και το λέμε μία φορά. */}
              {learned && draft.slug === (resolveCategory(r.category) || '') && (
                <div style={{ ...TT.bodySm, color: 'var(--text-tertiary)' }}>
                  Η κατηγορία ήρθε από προηγούμενη διόρθωση για αυτόν τον πάροχο.
                </div>
              )}

              {!known && (
                <div style={{ ...TT.bodySm, color: 'var(--text-tertiary)' }}>
                  Το ποσό δεν διαβάστηκε από το μήνυμα. Συμπληρώνεται από τον λογαριασμό στο αρχικό email.
                </div>
              )}

              {/* Το PDF διαβάζεται μαζί με το σώμα· η προέλευση του ποσού δεν κρατιέται. */}
              {known && r.attachments > 0 && (
                <div style={{ ...TT.bodySm, color: 'var(--text-tertiary)' }}>{ATTACHMENT_NOTE}</div>
              )}

              {amountChanged && (
                <div style={{ ...TT.bodySm, color: 'var(--text-tertiary)' }}>
                  Από το μήνυμα διαβάστηκε {fe(readAmount!)}. Καταχωρείται ό,τι γράφει το πεδίο.
                </div>
              )}

              {/* Δύο ενέργειες, ίδιο πλάτος σε τηλέφωνο: ο κανόνας ζει στην
                  `.act-row` του globals.css. Χωρίς αυτόν, το «Καταχώρηση» και
                  το «Δεν είναι δαπάνη» έπεφταν σε δύο σειρές διαφορετικού
                  πλάτους μέσα στην ίδια κάρτα. */}
              <div className="act-row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {/* Δευτερεύον: το κύριο της οθόνης είναι η «Νέα δαπάνη». */}
                <Btn variant="secondary" onClick={() => file(r)} disabled={!ready || busy === r.id}>
                  {busy === r.id ? 'Καταχώρηση…' : 'Καταχώρηση'}
                </Btn>
                <Btn variant="secondary" onClick={() => drop(r.id)} disabled={busy === r.id}>Δεν είναι δαπάνη</Btn>
              </div>
            </div>
          );
        })}
      </div>
      {auto.length > 0 && (
        <div style={{ marginTop: rows.length ? T.sp.md : 0 }}>
          <Btn variant="ghost" onClick={() => setShowAuto(!autoOpen)} expanded={autoOpen} controls="in-auto-list">
            {autoOpen ? 'Κρύψε όσα καταχωρήθηκαν αυτόματα' : `Καταχωρήθηκαν αυτόματα · ${auto.length.toLocaleString('el-GR')}`}
          </Btn>
          {autoOpen && (
            <ul id="in-auto-list" style={{ listStyle: 'none', margin: `${T.sp.sm}px 0 0`, padding: 0, display: 'grid', gap: 8 }}>
              {auto.map(r => (
                <li key={r.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '10px 14px', borderRadius: T.radius.card, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                  <span style={{ ...TT.bodySm, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                    <span style={{ fontWeight: 600 }}>{r.vendor || r.from_address || 'Άγνωστος αποστολέας'}</span>
                    {r.amount !== null ? ` · ${fe(Number(r.amount))}` : ''}
                    {r.due_date || r.issue_date ? ` · ${dayMonth((r.due_date || r.issue_date)!)}` : ''}
                    {r.category ? ` · ${r.category}` : ''}
                  </span>
                  <Btn variant="ghost" onClick={() => void undoAuto(r)} disabled={busy === r.id}>Αναίρεση</Btn>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}
