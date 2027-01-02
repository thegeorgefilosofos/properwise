'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΣΗΜΕΡΑ»: Η ΚΟΡΥΦΗ ΤΗΣ ΕΠΙΣΚΟΠΗΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// Το καθαρό του μήνα σε μία γραμμή και ως τρεις ενέργειες ενός πατήματος. Η
// επιλογή είναι στο lib/home/today.ts· εδώ μόνο η απόδοση.
//
// ΚΑΘΕ ΓΡΑΜΜΗ ΕΙΝΑΙ ΕΝΑ ΠΑΤΗΜΑ. Οσες κλείνουν από εδώ («Πληρώθηκε», «Έγινε»)
// έχουν το κουμπί τους δεξιά· το υπόλοιπο της γραμμής ανοίγει το σημείο όπου
// γίνεται η δουλειά (παράθυρο είσπραξης, καρτέλα, Ημερολόγιο), με βέλος όπου
// δεν υπάρχει κουμπί. Κανένα μπλε: το μόνο κύριο κουμπί της οθόνης είναι το
// επόμενο βήμα του «Η χρονιά σου».
//
// ΧΩΡΙΣ ΚΕΝΗ ΚΑΡΤΑ. Οταν δεν εκκρεμεί τίποτα, μία ήρεμη γραμμή. Οταν δεν
// διαβάστηκαν όλα, ούτε αυτή: το «όλα εντάξει» θα ήταν εικασία.
// ═══════════════════════════════════════════════════════════════════════════
import { useId, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { T, fe } from '@/components/Theme';
import { NET_LABELS } from '@/lib/facts/labels';
import { dueTextStart } from '@/lib/facts/deadlines';
import { grDate } from '@/lib/core/format';
import { overdueTag, ENFIA_IMPORT_TAB, type AgendaItem } from '@/lib/home/agenda';
import { doneLabel } from '@/lib/home/markDone';
import type { TodayAction } from '@/lib/home/today';
import { useAppEn } from '@/lib/i18n/appEn';
import { openMyaadeImport } from './myaadeOpen';

const Chev = () => (
  <svg aria-hidden="true" className="today-chev" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);

export default function TodayPanel({ net, month, actions, incomplete = false, onNavigate, onRentPaid, onRentDetails, onRentLate, onDone, title }: {
  /** Άλλος τίτλος από το «Σήμερα»: στον απλό χώρο η μία γραμμή λέγεται «Επόμενο βήμα». */
  title?: string;
  /** Το καθαρό του μήνα (lib/home/today.ts, `monthNet`), ή `null` όταν δεν λέγεται. */
  net: number | null;
  /** Ο τρέχων μήνας, 1–12, για την ετικέτα του καθαρού. */
  month: number;
  actions: readonly TodayAction[];
  /** Δεν διαβάστηκαν όλες οι πηγές: χωρίς ενέργειες δεν λέμε «όλα εντάξει». */
  incomplete?: boolean;
  onNavigate: (tab: string) => void;
  /** «Πληρώθηκε» στη δόση του μήνα (rentPaid.ts, με αναίρεση). */
  onRentPaid: () => void;
  /** Η δόση του μήνα σε άλλη ημερομηνία ή με άλλον τρόπο: το παράθυρο είσπραξης. */
  onRentDetails: () => void;
  /** Οι ληξιπρόθεσμες δόσεις: το ίδιο παράθυρο, με όλες. */
  onRentLate: () => void;
  /** «Πληρώθηκε» ή «Έγινε» σε γραμμή της ατζέντας (markDone, με αναίρεση). */
  onDone: (it: AgendaItem) => void;
}) {
  const E = useAppEn('overview');
  const D = E?.today;
  // Ο ΤΙΤΛΟΣ ΟΝΟΜΑΖΕΙ ΤΗΝ ΕΝΟΤΗΤΑ ΜΕ ΔΙΚΟ ΤΟΥ ID: στον απλό χώρο η οθόνη έχει δύο
  // τέτοιες ενότητες («Επόμενο βήμα» και, μέσα στην πλήρη εικόνα, «Σήμερα»).
  const headId = useId();
  const fmt = E ? E.f.fe : fe;
  const signed = (v: number) => (v < 0 ? `−${fmt(-v)}` : fmt(v));
  if (!actions.length && net == null && incomplete) return null;

  // ═══ ΤΡΕΙΣ ΘΕΣΕΙΣ ΣΕ ΚΑΘΕ ΓΡΑΜΜΗ: «τι · πότε», ποσό, πράξη ════════════════
  // ΕΓΡΑΦΕ «ΕΝΦΙΑ, 10η δόσηΣε 7 ημέρες·χωρίς ποσό✓Πληρώθηκε» ΣΤΗΝ ΠΑΡΑΓΩΓΗ
  // (24/12/2026). Οι γραμμές χτίζονταν σε βοηθητική συνάρτηση και το φύλλο ήταν
  // `<style jsx>`: το styled-jsx δίνει την κλάση εμβέλειας μόνο στα στοιχεία που
  // γράφονται μέσα στο ίδιο το `return`, οπότε κανένας κανόνας της γραμμής δεν
  // έπιανε και τα κομμάτια κάθονταν κολλητά. Ο πάγκος δεν το έβλεπε, γιατί εκεί
  // το φύλλο ισχύει για όλη τη σελίδα. Τώρα το φύλλο είναι καθολικό, με
  // πρόθεμα `today-` (μοναδικό στην εφαρμογή).
  //
  // ΚΑΙ ΧΩΡΙΣ «·». Η τελεία ανάμεσα σε «πότε» και «ποσό» έπεφτε στην άκρη της
  // γραμμής όταν τύλιγε. Το ποσό έχει πια τη δική του στήλη, δεξιά, όπως στις
  // γραμμές των Εκκρεμοτήτων: τίτλος και «πότε» αριστερά, ποσό, μετά η πράξη.
  // Το «πότε» με κεφαλαίο, όπως οι επικεφαλίδες της ατζέντας («Σε 6 ημέρες»).
  // Το εκπρόθεσμο λέγεται ΜΙΑ φορά, με την ετικέτα της ατζέντας («Έληξε
  // 20/11/2026», .agenda-late-tag): χωρίς γραμμή στο περιθώριο, χωρίς δεύτερο κόκκινο.
  const lateTag = (due: string | null, days: number | null) => (
    <span className="agenda-late-tag">{due
      ? (D ? D.overdueSince(E!.f.date(due)) : overdueTag({ due, daysLeft: -1 }))
      : days != null ? (D ? D.dueStart(days) : dueTextStart(days)) : (D ? D.now : 'Τώρα')}</span>
  );
  const upcoming = (days: number) => (D ? D.dueStart(days) : dueTextStart(days));
  /** Το «πότε» και ό,τι το συνοδεύει, με κενό και όχι με τελεία. */
  const when = (parts: ReactNode[]) => (
    <span className="today-m">{parts.filter(Boolean).map((p, i) => <span key={i} className="today-mi">{p}</span>)}</span>
  );
  /** Το ποσό στη δική του στήλη· ποτέ σπασμένο. `note` σε σβησμένο τόνο. */
  const amt = (value: number | null, note?: string | null) => (
    <span className="today-amt">
      {value != null && <span className="today-amt-v">{fmt(value)}</span>}
      {note && <span className="today-amt-n">{note}</span>}
    </span>
  );
  /** Το όνομα του κουμπιού για τον αναγνώστη: η πράξη, η γραμμή και το ποσό της. */
  const doName = (word: string, title: string, amount: number | null) => `${word}: ${title}${amount != null ? `, ${fmt(amount)}` : ''}`;
  const doBtn = (word: string, label: string, onClick: () => void, check = true) => (
    <button type="button" className="today-do" aria-label={label} onClick={onClick}>
      {check && <Check size={14} aria-hidden="true" />}<span>{word}</span>
    </button>
  );

  const row = (a: TodayAction) => {
    if (a.kind === 'rent-tap') {
      const t = a.tap;
      const title = E ? E.cash.tap.label(t.month - 1) : t.label;
      const late = a.daysLeft != null && a.daysLeft < 0;
      const word = E ? E.cash.tap.paid : 'Πληρώθηκε';
      return (
        <li key={a.key} className="today-row">
          <button type="button" className="today-cover" aria-label={title} onClick={onRentDetails} />
          <span className="today-t">{title}</span>
          <span className="today-sub">{when([t.declared ? (D ? D.declared : 'Δηλωμένη πληρωμή') : a.daysLeft == null ? null : late ? lateTag(t.due, a.daysLeft) : upcoming(a.daysLeft)])}
          {amt(t.amount)}</span>
          {doBtn(word, doName(word, title, t.amount), onRentPaid)}
        </li>
      );
    }
    if (a.kind === 'rent-late') {
      const title = D ? D.lateRent(a.count) : a.count === 1 ? 'Ανείσπρακτο ενοίκιο' : 'Ανείσπρακτα ενοίκια';
      const many = a.count > 1 ? (D ? D.instalments(a.count) : `${a.count}\u00a0δόσεις`) : null;
      return (
        <li key={a.key} className="today-row">
          <button type="button" className="today-cover" aria-label={title} onClick={onRentLate} />
          <span className="today-t">{title}</span>
          <span className="today-sub">{when([lateTag(a.since, -a.daysLate), many])}
          {amt(a.total)}</span>
          {/* ΚΟΥΜΠΙ ΚΑΙ ΕΔΩ, ΟΧΙ ΒΕΛΟΣ: οι γραμμές του ενοικίου τελειώνουν όλες στο
              ίδιο σχήμα και πλάτος· τα ποσά στέκονται το ένα κάτω από το άλλο. */}
          {doBtn(D ? D.collect : 'Είσπραξη', `${D ? D.collect : 'Είσπραξη'}: ${title}, ${fmt(a.total)}`, onRentLate, false)}
        </li>
      );
    }
    const it = a.item;
    const title = E && it.key === 'stays:declare-overdue' ? E.agenda.declareOverdue(Number(/\d+/.exec(it.title)?.[0] ?? 1)) : it.title;
    const late = it.daysLeft == null ? !!it.pastDue : it.daysLeft < 0;
    const missing = it.action?.tab === ENFIA_IMPORT_TAB && !it.amount;
    const done = a.ahead ? null : doneLabel(it.key);
    const doneWord = done && D ? (done === 'Πληρώθηκε' ? D.paid : D.done) : done;
    const go = () => (it.action?.tab === ENFIA_IMPORT_TAB ? openMyaadeImport() : onNavigate(it.action?.tab ?? 'calendar'));
    return (
      <li key={a.key} className="today-row">
        <button type="button" className="today-cover" aria-label={title} onClick={go} />
        <span className="today-t">{title}</span>
        <span className="today-sub">{when([late || it.daysLeft == null ? lateTag(it.due, it.daysLeft) : upcoming(it.daysLeft), a.ahead && it.due ? (E ? E.f.date(it.due) : grDate(it.due)) : null])}
        {/* Στη θέση του ποσού, σύντομα: η γραμμή ανοίγει το εκκαθαριστικό. */}
        {amt(it.amount ? it.amount.value : null,
          it.amount?.estimate ? (D ? D.estimate : 'εκτίμηση') : missing ? (D ? D.missingAmount : 'χωρίς ποσό') : null)}</span>
        {done && doneWord
          ? doBtn(doneWord, doName(doneWord, title, it.amount?.value ?? null), () => onDone(it))
          : <Chev />}
      </li>
    );
  };

  return (
    <section className="today" aria-labelledby={headId}>
      <div className="today-head">
        <h2 id={headId} className="today-h">{title ?? (D ? D.title : 'Σήμερα')}</h2>
        {net != null && (
          <p className="today-net">
            <span className="today-net-l">{D ? D.net(month) : NET_LABELS.el.month(month)}</span>
            <span className="today-net-v">{signed(net)}</span>
          </p>
        )}
      </div>
      {actions.length > 0
        ? <ul className="today-list">{actions.map(row)}</ul>
        : !incomplete && <p className="today-calm">{D ? D.calm : 'Όλα εντάξει για σήμερα.'}</p>}

      {/* ΚΑΘΟΛΙΚΟ ΦΥΛΛΟ, ΟΧΙ `<style jsx>`: δες το σχόλιο πάνω από τη `row`. */}
      <style>{`
        .today { position: relative; }
        .today-head {
          display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between;
          gap: var(--ds-xs) var(--ds-s2); padding-bottom: var(--ds-s1);
        }
        .today-h {
          margin: 0; font-family: ${T.font.sans}; font-size: var(--ds-fs-head); font-weight: 600;
          line-height: 1.4; color: var(--text-primary);
        }
        .today-net {
          margin: 0; display: inline-flex; align-items: baseline; gap: var(--ds-s1); min-width: 0;
          font-family: ${T.font.sans}; font-variant-numeric: tabular-nums;
        }
        .today-net-l { font-size: var(--ds-fs-meta); color: var(--text-secondary); }
        .today-net-v {
          font-family: ${T.font.num}; font-size: var(--ds-fs-head); font-weight: 600;
          color: var(--text-primary); white-space: nowrap; letter-spacing: -0.01em;
        }
        .today-list { list-style: none; margin: 0; padding: 0; }
        /* ΤΙΤΛΟΣ ΚΑΙ «ΠΟΤΕ» ΑΡΙΣΤΕΡΑ, ΤΟ ΠΟΣΟ ΣΕ ΔΙΚΗ ΤΟΥ ΣΤΗΛΗ, Η ΠΡΑΞΗ ΤΕΛΕΥΤΑΙΑ.
           Ιδια λογική με τις γραμμές των Εκκρεμοτήτων. Γέμισμα 12 πάνω και κάτω,
           16 ανάμεσα στις στήλες, 4 ανάμεσα σε τίτλο και «πότε».
           ΣΤΑΘΕΡΕΣ ΣΤΗΛΕΣ ΔΕΞΙΑ (24/12/2026): ποσό 112, πράξη 128. Κάθε γραμμή
           είναι δικό της πλέγμα· με «auto» οι στήλες άλλαζαν πλάτος από γραμμή
           σε γραμμή και τα ποσά δεν στέκονταν το ένα κάτω από το άλλο. Τα
           κουμπιά γεμίζουν τη στήλη τους, ίσα μεταξύ τους· το βέλος στέκεται
           στη δεξιά ακμή της. Γραμμή χωρίς ποσό κρατά το κελί, κενό. */
        .today-row {
          position: relative; display: grid;
          grid-template-columns: minmax(0, 1fr) 112px 128px;
          grid-template-areas: "t amt act" "m amt act";
          align-items: center; column-gap: var(--ds-s2); row-gap: var(--ds-xs);
          padding: 12px 0; border-top: var(--ds-hair);
        }
        .today-t {
          grid-area: t; min-width: 0;
          font-family: ${T.font.sans}; font-size: var(--ds-fs-body); font-weight: 600;
          line-height: 1.4; color: var(--text-primary); text-wrap: pretty;
        }
        .today-m {
          grid-area: m; display: flex; flex-wrap: wrap; align-items: center; gap: var(--ds-s1);
          min-width: 0; font-family: ${T.font.sans}; font-size: var(--ds-fs-meta); line-height: 1.4;
          color: var(--text-secondary); font-variant-numeric: tabular-nums;
        }
        .today-m:empty { display: none; }
        /* Το «πότε» και το ποσό μαζί: στην οθόνη υπολογιστή είναι δύο κελιά του
           πλέγματος (display: contents), στο τηλέφωνο μία σειρά κάτω από τον τίτλο. */
        .today-sub { display: contents; }
        .today-mi { white-space: nowrap; }
        .today-amt {
          grid-area: amt; justify-self: end; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;
          font-family: ${T.font.sans}; line-height: 1.4; text-align: right; white-space: nowrap;
        }
        .today-amt:empty { visibility: hidden; }
        .today-amt-v {
          font-family: ${T.font.num}; font-size: var(--ds-fs-body); font-weight: 600;
          color: var(--text-primary); font-variant-numeric: tabular-nums; letter-spacing: -0.01em;
        }
        .today-amt-n { font-size: var(--ds-fs-meta); color: var(--text-tertiary); }
        .today-cover {
          position: absolute; inset: 0; z-index: 1; width: 100%; padding: 0;
          border: 0; background: transparent; cursor: pointer;
        }
        .today-cover:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
        @media (hover: hover) {
          .today-row:hover .today-chev { color: var(--text-primary); }
          .today-row:has(.today-cover:hover) .today-t { text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; }
        }
        .today-do {
          grid-area: act; justify-self: stretch; position: relative; z-index: 2; flex-shrink: 0;
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          height: 32px; padding: 0 12px; border-radius: var(--ds-r-object);
          border: 1px solid var(--border-default); background: transparent;
          color: var(--text-primary); font-family: ${T.font.sans};
          font-size: var(--ds-fs-meta); font-weight: 600; line-height: 1; white-space: nowrap; cursor: pointer;
          transition: border-color .16s ${T.ease.standard}, background-color .16s ${T.ease.standard};
        }
        /* Στόχος αφής 44 χωρίς χοντρό κουμπί: η ζώνη απλώνεται πάνω και κάτω. */
        .today-do::after { content: ''; position: absolute; left: 0; right: 0; top: -6px; bottom: -6px; }
        @media (hover: hover) { .today-do:hover { border-color: var(--text-primary); background: var(--bg-hover); } }
        .today-do:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
        .today .today-chev { grid-area: act; justify-self: end; color: var(--text-tertiary); flex: none; }
        /* ΣΤΗΝ ΟΘΟΝΗ ΥΠΟΛΟΓΙΣΤΗ ΜΙΑ ΣΕΙΡΑ, ΤΕΣΣΕΡΙΣ ΣΤΗΛΕΣ (24/12/2026): τίτλος,
           «πότε», ποσό, πράξη. Το «πότε» ξεκινά στο 45% της γραμμής και γεμίζει
           τη ζώνη που έμενε άδεια ανάμεσα στον τίτλο και στο ποσό. Η κεφαλίδα
           μοιράζεται τις ίδιες στήλες: το καθαρό του μήνα τελειώνει στην ακμή
           της στήλης των ποσών, πάνω από αυτά. */
        @media (min-width: 1024px) {
          .today-head {
            display: grid; grid-template-columns: minmax(0, 9fr) minmax(0, 6fr) 112px 128px;
            column-gap: var(--ds-s2); align-items: baseline;
          }
          .today-h { grid-column: 1 / 3; grid-row: 1; }
          .today-net { grid-column: 2 / 4; grid-row: 1; justify-self: end; }
          .today-row {
            grid-template-columns: minmax(0, 9fr) minmax(0, 6fr) 112px 128px;
            grid-template-areas: "t m amt act";
          }
        }
        /* ΣΤΟ ΤΗΛΕΦΩΝΟ ΔΥΟ ΣΤΗΛΕΣ: τίτλος και ποσό στην πρώτη σειρά, «πότε» και
           πράξη στη δεύτερη. Τα ποσά και τα κουμπιά στέκονται δεξιά, το ένα κάτω
           από το άλλο, όπως σε πίνακα· κουμπιά ίδιου πλάτους (128). */
        @media (max-width: 559px) {
          .today-row { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "t amt" "m act"; align-items: center; }
          .today-amt { align-self: baseline; }
          .today-do { min-width: 128px; justify-self: end; }
        }
        .today-calm {
          margin: 0; padding-top: 12px; border-top: var(--ds-hair);
          font-family: ${T.font.sans}; font-size: var(--ds-fs-body); line-height: 1.4; color: var(--text-secondary);
        }
      `}</style>
    </section>
  );
}
