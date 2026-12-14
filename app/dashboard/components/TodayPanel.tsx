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
import { Check } from 'lucide-react';
import { T, fe } from '@/components/Theme';
import { NET_LABELS } from '@/lib/facts/labels';
import { dueText, dueTextStart } from '@/lib/facts/deadlines';
import { overdueTag, ENFIA_IMPORT_TAB, ENFIA_IMPORT_LABEL, type AgendaItem } from '@/lib/home/agenda';
import { doneLabel } from '@/lib/home/markDone';
import type { TodayAction } from '@/lib/home/today';
import { useAppEn } from '@/lib/i18n/appEn';
import { openMyaadeImport } from './myaadeOpen';

const Chev = () => (
  <svg aria-hidden="true" className="today-chev" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);

export default function TodayPanel({ net, actions, incomplete = false, onNavigate, onRentPaid, onRentDetails, onRentLate, onDone }: {
  /** Το καθαρό του μήνα (lib/home/today.ts, `monthNet`), ή `null` όταν δεν λέγεται. */
  net: number | null;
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
  const fmt = E ? E.f.fe : fe;
  const signed = (v: number) => (v < 0 ? `−${fmt(-v)}` : fmt(v));
  if (!actions.length && net == null && incomplete) return null;

  const row = (a: TodayAction) => {
    if (a.kind === 'rent-tap') {
      const t = a.tap;
      const title = E ? E.cash.tap.label(t.month - 1) : t.label;
      const late = a.daysLeft != null && a.daysLeft < 0;
      const when = a.daysLeft == null ? null : D ? D.due(a.daysLeft) : dueText(a.daysLeft);
      return (
        <li key={a.key} className={`today-row${late ? ' is-late' : ''}`}>
          <button type="button" className="today-cover" aria-label={title} onClick={onRentDetails} />
          <span className="today-body">
            <span className="today-t">{title}</span>
            <span className="today-m">{fmt(t.amount)}{when && <> · <span className={late ? 'today-late' : undefined}>{when}</span></>}</span>
          </span>
          {/* Χωρίς δικό του όνομα για τον αναγνώστη: η γραμμή λέει ποια δόση. Το
              ίδιο «Πληρώθηκε» με το Ταμείο, όπου ζούσε ως τώρα (RentTap). */}
          <button type="button" className="today-do" onClick={onRentPaid}>
            <Check size={14} aria-hidden="true" />{E ? E.cash.tap.paid : 'Πληρώθηκε'}
          </button>
        </li>
      );
    }
    if (a.kind === 'rent-late') {
      const title = D ? D.lateRent(a.count) : a.count === 1 ? 'Ανείσπρακτο ενοίκιο' : 'Ανείσπρακτα ενοίκια';
      const many = a.count > 1 ? (D ? D.instalments(a.count) : `${a.count}\u00a0δόσεις`) : null;
      return (
        <li key={a.key} className="today-row is-late">
          <button type="button" className="today-cover" aria-label={title} onClick={onRentLate} />
          <span className="today-body">
            <span className="today-t">{title}</span>
            <span className="today-m">{fmt(a.total)}{many && ` · ${many}`} · <span className="today-late">{D ? D.due(-a.daysLate) : dueText(-a.daysLate)}</span></span>
          </span>
          <Chev />
        </li>
      );
    }
    const it = a.item;
    const title = E && it.key === 'stays:declare-overdue' ? E.agenda.declareOverdue(Number(/\d+/.exec(it.title)?.[0] ?? 1)) : it.title;
    const late = it.daysLeft == null ? !!it.pastDue : it.daysLeft < 0;
    const when = it.daysLeft == null
      ? (D ? D.now : 'Τώρα')
      : it.daysLeft < 0 && it.due
        ? (D ? D.overdueSince(E!.f.date(it.due)) : overdueTag(it))
        : (D ? D.dueStart(it.daysLeft) : dueTextStart(it.daysLeft));
    const missing = it.action?.tab === ENFIA_IMPORT_TAB && !it.amount;
    const done = doneLabel(it.key);
    const doneWord = done && D ? (done === 'Πληρώθηκε' ? D.paid : D.done) : done;
    const go = () => (it.action?.tab === ENFIA_IMPORT_TAB ? openMyaadeImport() : onNavigate(it.action?.tab ?? 'calendar'));
    return (
      <li key={a.key} className={`today-row${late ? ' is-late' : ''}`}>
        <button type="button" className="today-cover" aria-label={title} onClick={go} />
        <span className="today-body">
          <span className="today-t">{title}</span>
          <span className="today-m">
            <span className={late ? 'today-late' : undefined}>{when}</span>
            {it.amount && <> · {fmt(it.amount.value)}{it.amount.estimate && ` ${D ? D.estimate : 'εκτίμηση'}`}</>}
            {missing && ` · ${D ? D.missingAmount : ENFIA_IMPORT_LABEL.charAt(0).toLowerCase() + ENFIA_IMPORT_LABEL.slice(1)}`}
          </span>
        </span>
        {done ? (
          <button type="button" className="today-do" aria-label={`${doneWord}: ${title}`} onClick={() => onDone(it)}>
            <Check size={14} aria-hidden="true" />{doneWord}
          </button>
        ) : <Chev />}
      </li>
    );
  };

  return (
    <section className="today" aria-labelledby="today-h">
      <div className="today-head">
        <h2 id="today-h" className="today-h">{D ? D.title : 'Σήμερα'}</h2>
        {net != null && (
          <p className="today-net">
            <span className="today-net-l">{D ? D.net : NET_LABELS.el.month}</span>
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
        /* ΕΝΑ ΣΗΜΑΔΙ ΕΚΠΡΟΘΕΣΜΟΥ, ΟΠΩΣ ΣΤΗΝ ΑΤΖΕΝΤΑ: γραμμή στο περιθώριο, όχι φόντο. */
        .today-row.is-late::before {
          content: ''; position: absolute; top: 0; bottom: 0;
          left: calc(var(--ds-s1) * -1); width: calc(var(--ds-xs) - var(--ds-rule-w)); background: var(--negative);
        }
        .today-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .today-t {
          font-family: ${T.font.sans}; font-size: var(--ds-fs-body); font-weight: 600;
          line-height: 1.4; color: var(--text-primary);
        }
        .today-m {
          font-family: ${T.font.sans}; font-size: var(--ds-fs-meta); line-height: 1.4;
          color: var(--text-secondary); font-variant-numeric: tabular-nums;
        }
        .today-late { color: var(--negative); }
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
          height: 32px; padding: 0 12px; border-radius: var(--ds-r-pill);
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
