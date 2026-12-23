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
import { Fragment, useId, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { T, fe } from '@/components/Theme';
import { NET_LABELS } from '@/lib/facts/labels';
import { dueTextStart } from '@/lib/facts/deadlines';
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

  // ═══ ΜΙΑ ΥΠΟΓΡΑΜΜΗ ΓΙΑ ΚΑΘΕ ΓΡΑΜΜΗ: «πότε · ποσό · ό,τι άλλο» ═══════════════
  // Το «πότε» με κεφαλαίο, όπως οι επικεφαλίδες της ατζέντας («Σε 6 ημέρες»).
  // Το εκπρόθεσμο λέγεται ΜΙΑ φορά, με την ετικέτα της ατζέντας («Έληξε
  // 20/11/2026», .agenda-late-tag): χωρίς γραμμή στο περιθώριο, χωρίς δεύτερο κόκκινο.
  const lateTag = (due: string | null, days: number | null) => (
    <span className="agenda-late-tag">{due
      ? (D ? D.overdueSince(E!.f.date(due)) : overdueTag({ due, daysLeft: -1 }))
      : days != null ? (D ? D.dueStart(days) : dueTextStart(days)) : (D ? D.now : 'Τώρα')}</span>
  );
  const upcoming = (days: number) => (D ? D.dueStart(days) : dueTextStart(days));
  const meta = (parts: ReactNode[]) => (
    <span className="today-m">{parts.filter(Boolean).map((p, i) => <Fragment key={i}>{i > 0 && <span aria-hidden="true">·</span>}{p}</Fragment>)}</span>
  );
  /** Το όνομα του κουμπιού για τον αναγνώστη: η πράξη, η γραμμή και το ποσό της. */
  const doName = (word: string, title: string, amount: number | null) => `${word}: ${title}${amount != null ? `, ${fmt(amount)}` : ''}`;

  const row = (a: TodayAction) => {
    if (a.kind === 'rent-tap') {
      const t = a.tap;
      const title = E ? E.cash.tap.label(t.month - 1) : t.label;
      const late = a.daysLeft != null && a.daysLeft < 0;
      const word = E ? E.cash.tap.paid : 'Πληρώθηκε';
      return (
        <li key={a.key} className="today-row">
          <button type="button" className="today-cover" aria-label={title} onClick={onRentDetails} />
          <span className="today-body">
            <span className="today-t">{title}</span>
            {meta([a.daysLeft == null ? null : late ? lateTag(t.due, a.daysLeft) : upcoming(a.daysLeft), fmt(t.amount)])}
          </span>
          <button type="button" className="today-do" aria-label={doName(word, title, t.amount)} onClick={onRentPaid}>
            <Check size={14} aria-hidden="true" />{word}
          </button>
        </li>
      );
    }
    if (a.kind === 'rent-late') {
      const title = D ? D.lateRent(a.count) : a.count === 1 ? 'Ανείσπρακτο ενοίκιο' : 'Ανείσπρακτα ενοίκια';
      const many = a.count > 1 ? (D ? D.instalments(a.count) : `${a.count}\u00a0δόσεις`) : null;
      return (
        <li key={a.key} className="today-row">
          <button type="button" className="today-cover" aria-label={title} onClick={onRentLate} />
          <span className="today-body">
            <span className="today-t">{title}</span>
            {meta([lateTag(a.since, -a.daysLate), fmt(a.total), many])}
          </span>
          <Chev />
        </li>
      );
    }
    const it = a.item;
    const title = E && it.key === 'stays:declare-overdue' ? E.agenda.declareOverdue(Number(/\d+/.exec(it.title)?.[0] ?? 1)) : it.title;
    const late = it.daysLeft == null ? !!it.pastDue : it.daysLeft < 0;
    const missing = it.action?.tab === ENFIA_IMPORT_TAB && !it.amount;
    const done = doneLabel(it.key);
    const doneWord = done && D ? (done === 'Πληρώθηκε' ? D.paid : D.done) : done;
    const go = () => (it.action?.tab === ENFIA_IMPORT_TAB ? openMyaadeImport() : onNavigate(it.action?.tab ?? 'calendar'));
    return (
      <li key={a.key} className="today-row">
        <button type="button" className="today-cover" aria-label={title} onClick={go} />
        <span className="today-body">
          <span className="today-t">{title}</span>
          {meta([
            late || it.daysLeft == null ? lateTag(it.due, it.daysLeft) : upcoming(it.daysLeft),
            it.amount ? `${fmt(it.amount.value)}${it.amount.estimate ? ` ${D ? D.estimate : 'εκτίμηση'}` : ''}` : null,
            // Στη θέση του ποσού, σύντομα: η γραμμή ανοίγει το εκκαθαριστικό.
            missing ? (D ? D.missingAmount : 'χωρίς ποσό') : null,
          ])}
        </span>
        {done && doneWord ? (
          <button type="button" className="today-do" aria-label={doName(doneWord, title, it.amount?.value ?? null)} onClick={() => onDone(it)}>
            <Check size={14} aria-hidden="true" />{doneWord}
          </button>
        ) : <Chev />}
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

      <style jsx>{`
        .today { position: relative; }
        .today-head {
          display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between;
          gap: var(--ds-xs) var(--ds-s2); padding-bottom: var(--ds-xs);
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
        .today-row {
          position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto;
          align-items: center; gap: var(--ds-s2); padding: 10px 0;
          border-top: var(--ds-hair);
        }
        .today-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .today-t {
          font-family: ${T.font.sans}; font-size: var(--ds-fs-body); font-weight: 600;
          line-height: 1.4; color: var(--text-primary);
        }
        .today-m {
          display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
          font-family: ${T.font.sans}; font-size: var(--ds-fs-meta); line-height: 1.4;
          color: var(--text-secondary); font-variant-numeric: tabular-nums;
        }
        .today-cover {
          position: absolute; inset: 0; z-index: 1; width: 100%; padding: 0;
          border: 0; background: transparent; cursor: pointer;
        }
        .today-cover:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
        @media (hover: hover) {
          .today-row:hover :global(.today-chev) { color: var(--text-primary); }
          .today-row:has(.today-cover:hover) .today-t { text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; }
        }
        .today-do {
          position: relative; z-index: 2; flex-shrink: 0;
          display: inline-flex; align-items: center; gap: 6px;
          height: 32px; padding: 0 12px; border-radius: var(--ds-r-object);
          border: 1px solid var(--border-default); background: transparent;
          color: var(--text-primary); font-family: ${T.font.sans};
          font-size: var(--ds-fs-meta); font-weight: 600; white-space: nowrap; cursor: pointer;
          transition: border-color .16s ${T.ease.standard}, background-color .16s ${T.ease.standard};
        }
        /* Στόχος αφής 44 χωρίς χοντρό κουμπί: η ζώνη απλώνεται πάνω και κάτω. */
        .today-do::after { content: ''; position: absolute; left: 0; right: 0; top: -6px; bottom: -6px; }
        @media (hover: hover) { .today-do:hover { border-color: var(--text-primary); background: var(--bg-hover); } }
        .today-do:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
        .today :global(.today-chev) { color: var(--text-tertiary); flex: none; }
        .today-calm {
          margin: 0; padding-top: 12px; border-top: var(--ds-hair);
          font-family: ${T.font.sans}; font-size: var(--ds-fs-body); line-height: 1.4; color: var(--text-secondary);
        }
      `}</style>
    </section>
  );
}
