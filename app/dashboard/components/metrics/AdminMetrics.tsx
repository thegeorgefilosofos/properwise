'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΜΕΤΡΗΣΕΙΣ, ΜΕΣΑ ΣΤΗΝ ΕΦΑΡΜΟΓΗ, ΜΟΝΟ ΓΙΑ ΤΟΝ ΔΙΑΧΕΙΡΙΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// ΑΠΟΦΑΣΗ ΙΔΙΟΚΤΗΤΗ, 21/12/2026: «πρώτα η μέτρηση». Οι αριθμοί υπήρχαν στη
// βάση και διαβάζονταν μόνο από το `npm run metrics:report`, με το κλειδί της
// υπηρεσίας, σε υπολογιστή. Τώρα τους βλέπει ο διαχειριστής από τις Ρυθμίσεις.
//
// ΚΑΜΙΑ ΝΕΑ ΔΙΑΔΡΟΜΗ ΔΙΑΚΟΜΙΣΤΗ. Η οθόνη ρωτά απευθείας τη `metrics_admin`
// (20261221120000) με τη συνεδρία του χρήστη. Η πόρτα είναι στη βάση: όποιος
// δεν είναι στο app_admins με δεύτερο βήμα παίρνει άρνηση, ό,τι κι αν δείχνει
// ο περιηγητής. Ο κώδικας κατεβαίνει μόνο όταν ανοίξει η ενότητα (TabSettings
// → AdminMetricsGate → εδώ), οπότε δεν βαραίνει κανέναν άλλο.
//
// ΜΟΝΟ ΠΛΗΘΗ. Οι γραμμές και τα ποσοστά βγαίνουν από το lib/metrics/admin.ts·
// εδώ μόνο τα δείχνουμε. Κανένα χρώμα για «καλό» ή «κακό»: ο αριθμός και η
// λέξη δίπλα του.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useState, type ReactNode } from 'react';
import { useLoad } from '@/app/hooks/useLoad';
import { createClient } from '@/lib/supabase/client';
import { Section, ChartFrame } from '@/components/Paper';
import { Btn, Disclosure, Skeleton } from '@/components/Theme';
import { T } from '@/components/tokens';
import { fn, grDate } from '@/lib/core/format';
import { downloadCsv } from '@/lib/core/download';
import { SIGNUP_SOURCES } from '@/lib/analytics/signupFunnel';
import { SIGNUP_ENTRIES } from '@/lib/analytics/signupEntry';
import { SIGNUP_PAGES } from '@/lib/analytics/signupPage';
import { parseAccountantChannel, accountantChannelLines, accountantChannelCsv, type AccountantChannel } from '@/lib/metrics/accountantChannel';
import { stepRate } from '@/lib/metrics/funnel';
import {
  parseAdminMetrics, stepTotals, signupFunnelLines, breakdownLines, recentSum, adminMetricsCsv,
  planLabel, weekShort, ofTotal, valueFunnelLines, activeWeeks, SOURCE_LABEL, ENTRY_LABEL, PAGE_LABEL, type AdminMetrics as Metrics, type BreakdownLine,
} from '@/lib/metrics/admin';
import { StatTile } from '../charts/StatTile';
import { Line } from '../charts/Line';

const WEEKS = 12;

type State = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; m: Metrics; channel: AccountantChannel | null };

/** Το κανάλι των λογιστών μετρά τις τελευταίες 30 ημέρες (20261222170100). */
const CHANNEL_DAYS = 30;

export default function AdminMetrics() {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const load = useCallback(async (turn: { isLatest: () => boolean }) => {
    const db = createClient();
    // ΤΟ ΚΑΝΑΛΙ ΜΕ ΔΙΚΗ ΤΟΥ ΚΛΗΣΗ: αν λείπει (π.χ. πριν από τη μετανάστευση),
    // οι υπόλοιπες μετρήσεις φαίνονται κανονικά και η ενότητα το λέει.
    const [{ data, error }, ch] = await Promise.all([
      db.rpc('metrics_admin', { p_weeks: WEEKS }),
      db.rpc('metrics_accountant_channel', { p_days: CHANNEL_DAYS }),
    ]);
    if (!turn.isLatest()) return;
    const m = error ? null : parseAdminMetrics(data);
    if (error) console.info('[metrics_admin] δεν φορτώθηκε:', error.message);
    if (ch.error) console.info('[metrics_accountant_channel] δεν φορτώθηκε:', ch.error.message);
    setState(m ? { kind: 'ready', m, channel: ch.error ? null : parseAccountantChannel(ch.data) } : { kind: 'error' });
  }, []);
  const reload = useLoad(load);

  if (state.kind === 'loading') return <Skeleton rows={6} h={18} label="Φόρτωση μετρήσεων" />;
  if (state.kind === 'error') {
    return (
      <div className="mx-root">
        <div className="mx-lead">Οι μετρήσεις δεν φορτώθηκαν. Χρειάζεται σύνδεση διαχειριστή με δεύτερο βήμα.</div>
        <div><Btn variant="secondary" onClick={() => { setState({ kind: 'loading' }); void reload({ immediate: true }); }}>Ξανά</Btn></div>
        <style>{MX_CSS}</style>
      </div>
    );
  }
  return <MetricsBody m={state.m} channel={state.channel} />;
}

function MetricsBody({ m, channel }: { m: Metrics; channel: AccountantChannel | null }) {
  const s = m.snapshot;
  const oldestFirst = [...m.weekly].reverse();
  const signups4 = recentSum(m.weekly, 4, w => w.signups);
  const totals = stepTotals(m);
  const reached = totals.google + totals.sent;
  const funnel = signupFunnelLines(totals);
  const main = funnel.slice(0, 4), side = funnel.slice(4);
  const sources = breakdownLines(m.signup.bySource, SIGNUP_SOURCES, SOURCE_LABEL);
  const entries = breakdownLines(m.signup.byEntry, SIGNUP_ENTRIES, ENTRY_LABEL);
  const pages = breakdownLines(m.signup.byPage, SIGNUP_PAGES, PAGE_LABEL);
  const value = valueFunnelLines(m.valueFunnel);
  const checkout = activeWeeks(m.billing.weekly, ['checkout_started', 'trial_started', 'subscription_started']);
  const referrals = activeWeeks(m.referral.weekly, ['invited', 'activated', 'paid']);

  // Το κανάλι των λογιστών μπαίνει στο ίδιο αρχείο, ως τελευταία ενότητα.
  const exportCsv = () => downloadCsv(adminMetricsCsv(m) + (channel ? `\r\n${accountantChannelCsv(channel)}` : ''), `metriseis-${m.generatedOn || 'properwise'}.csv`);

  return (
    <div className="mx-root">
      <div className="mx-top">
        <div className="mx-lead">{fn(m.weeks)} εβδομάδες ως {m.generatedOn ? `τις ${grDate(m.generatedOn)}` : 'σήμερα'}. Χωρίς τους λογαριασμούς των διαχειριστών.</div>
        <Btn variant="secondary" onClick={exportCsv}>Εξαγωγή CSV</Btn>
      </div>

      <div className="mx-tiles" role="group" aria-label="Σήμερα">
        <StatTile label="Χρήστες" value={fn(s?.users ?? 0)} />
        <StatTile label="Με ακίνητο" value={fn(s?.activated ?? 0)} note={s?.users ? `${stepRate(s.activated, s.users)} των χρηστών` : undefined} />
        <StatTile label="Ενεργοί 7 ημερών" value={fn(s?.active_7d ?? 0)} note={`${fn(s?.active_30d ?? 0)} σε 30 ημέρες`} />
        <StatTile label="Πληρώνουν τώρα" value={fn(s?.paying_now ?? 0)} />
        <StatTile label="Εγγραφές 4 εβδομάδων" value={fn(signups4)} />
        <StatTile label="Από τη σελίδα στην εγγραφή" value={stepRate(reached, Math.max(1, totals.view))}
          note={`${ofTotal(reached, totals.view)} ανοίγματα`} />
      </div>

      <Section label="Εγγραφές ανά εβδομάδα" hint="Τελείες: όσοι από αυτούς πρόσθεσαν ακίνητο. Η τρέχουσα εβδομάδα με παύλες.">
        <ChartFrame
          summary={`Εγγραφές ανά εβδομάδα: ${oldestFirst.map(w => `${weekShort(w.week_start)} ${fn(w.signups)}`).join(', ')}.`}
          data={oldestFirst.map(w => [`Από ${weekShort(w.week_start)}`, `${fn(w.signups)} εγγραφές, ${fn(w.activated)} με ακίνητο`] as const)}>
          <Line chart="metrics" label="Εγγραφές ανά εβδομάδα" name="Εγγραφές" compareName="Με ακίνητο"
            points={oldestFirst.map(w => ({ key: w.week_start, tick: weekShort(w.week_start), name: `Εβδομάδα από ${weekShort(w.week_start)}`, value: w.signups, compare: w.activated }))}
            format={n => fn(n)} tick={n => fn(n)} partialFrom={oldestFirst.length - 1}
            empty="Χρειάζονται δύο εβδομάδες για γραμμή." />
        </ChartFrame>
      </Section>

      <Section label="Σελίδα εγγραφής" hint="Ανώνυμα πλήθη ανά βήμα. Κάτω από κάθε βήμα, από πού μετρά το ποσοστό του.">
        <MxTable label="Τα βήματα της σελίδας εγγραφής" head={['Βήμα', 'Πλήθος', 'Ποσοστό']}
          rows={main.map(l => [<Step key="s" label={l.label} of={l.of} />, fn(l.n), l.rate])} />
        <Disclosure summary="Από εφαρμογή ή με σφάλμα">
          <MxTable label="Οι άλλοι δρόμοι της σελίδας εγγραφής" head={['Βήμα', 'Πλήθος', 'Ποσοστό']}
            rows={side.map(l => [<Step key="s" label={l.label} of={l.of} />, fn(l.n), l.rate])} />
        </Disclosure>
      </Section>

      <Section label="Από πού ήρθαν" hint="«Έφτασαν»: συνέχισαν με Google ή πήραν email επιβεβαίωσης. Το ποσοστό μετρά από τα ανοίγματα.">
        <Breakdown label="Πηγή" lines={sources} />
      </Section>

      <Section label="Από ποια σελίδα" hint="Ο σύνδεσμος εγγραφής που πάτησαν.">
        <Breakdown label="Σελίδα" lines={entries} />
      </Section>

      <Section label="Ποιο κοινό τους έφερε" hint="Η πρώτη σελίδα της επίσκεψης, ως ομάδα. Σελίδες με μυστικό στη διεύθυνση μετρούν «Άλλη».">
        <Breakdown label="Πρώτη σελίδα" lines={pages} />
      </Section>

      <Section label="Κανάλι λογιστών" hint={`Τελευταίες ${CHANNEL_DAYS}\u00A0ημέρες. «Με πρόσκληση»: ιδιοκτήτες που δέχτηκαν πρόσκληση λογιστή.`}>
        {channel ? (
          <MxTable label="Κανάλι λογιστών" head={['Μέτρο', 'Πλήθος', 'Ποσοστό']}
            rows={accountantChannelLines(channel).map(l => [<Step key="s" label={l.label} of={l.of} />, l.value, l.rate])} />
        ) : <div className="mx-note">Το κανάλι των λογιστών δεν φορτώθηκε.</div>}
      </Section>

      <Section label="Χωνί της αξίας" hint="Λογαριασμοί που γράφτηκαν στο διάστημα και πόσοι έφτασαν σε κάθε σκαλί.">
        <MxTable label="Χωνί της αξίας" head={['Σκαλί', 'Πλήθος', 'Ποσοστό']}
          rows={value.map(v => [v.label, fn(v.n), v.rate])} />
      </Section>

      <Section label="Πακέτα" hint="Ταμείο: άνοιξαν τη σελίδα πληρωμής. Δοκιμή και συνδρομή: όπως τις γράφει ο έμπορος.">
        <MxTable label="Λογαριασμοί ανά πακέτο" head={['Πακέτο', 'Λογαριασμοί']}
          rows={[...m.billing.byPlan.map(p => [planLabel(p.plan), fn(p.n)]),
            ['Πληρώνουν', fn(m.billing.paid)], ['Σε δοκιμή', fn(m.billing.onTrial)],
            ['Δωρεάν μήνες', fn(m.billing.comp)], ['Δοκιμαστές', fn(m.billing.testers)]]} />
        {checkout.length > 0 ? (
          <MxTable label="Ταμείο ανά εβδομάδα" head={['Εβδομάδα', 'Ταμείο', 'Δοκιμή', 'Συνδρομή']}
            rows={checkout.map(r => [r.label, ...r.values.map(v => fn(v))])} />
        ) : <div className="mx-note">Κανείς δεν άνοιξε ακόμη το ταμείο μέσα στο διάστημα.</div>}
      </Section>

      <Section label="Προσκλήσεις" hint="Ανά εβδομάδα εγγραφής του φίλου.">
        {referrals.length > 0 ? (
          <MxTable label="Προσκλήσεις ανά εβδομάδα" head={['Εβδομάδα', 'Γράφτηκαν', 'Με ακίνητο', 'Πληρώνουν']}
            rows={referrals.map(r => [r.label, ...r.values.map(v => fn(v))])} />
        ) : <div className="mx-note">Καμία εγγραφή με πρόσκληση μέσα στο διάστημα.</div>}
      </Section>

      <style>{MX_CSS}</style>
    </div>
  );
}

/** Το βήμα με μία γραμμή από κάτω: από ποιο βήμα μετρά το ποσοστό του. */
function Step({ label, of }: { label: string; of: string }) {
  return <>{label}{of && <span className="mx-of">ποσοστό {of}</span>}</>;
}

function Breakdown({ label, lines }: { label: string; lines: readonly BreakdownLine[] }) {
  if (lines.length === 0) return <div className="mx-note">Κανένα άνοιγμα της σελίδας εγγραφής μέσα στο διάστημα.</div>;
  return (
    <MxTable label={label} head={[label, 'Ανοίγματα', 'Έφτασαν', 'Ποσοστό']}
      rows={lines.map(l => [l.label, fn(l.view), fn(l.google + l.sent), l.reached])} />
  );
}

/** Πίνακας με γραμμές-χάρακες: ετικέτα αριστερά, αριθμοί δεξιά σε ίσες στήλες. */
function MxTable({ label, head, rows }: { label: string; head: readonly string[]; rows: readonly (readonly ReactNode[])[] }) {
  return (
    <div className="mx-scroll" role="region" aria-label={label} tabIndex={0}>
      <table className="ds-data mx-table">
        <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const MX_CSS = `
  .mx-root { display: grid; gap: var(--ds-s3); min-width: 0; }
  .mx-top { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: var(--ds-s2); }
  .mx-lead { flex: 1 1 16em; font-family: ${T.font.sans}; font-size: var(--ds-fs-meta); color: var(--text-secondary); text-wrap: pretty; }
  .mx-note { font-family: ${T.font.sans}; font-size: var(--ds-fs-meta); color: var(--text-tertiary); text-wrap: pretty; }
  .mx-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; column-gap: var(--ds-s3); border-top: var(--ds-hair); padding-top: var(--ds-s2); }
  @media (min-width: 600px) { .mx-tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  .mx-scroll { max-width: 100%; overflow-x: auto; }
  .mx-scroll + .mx-scroll, .mx-scroll + .mx-note { margin-top: var(--ds-s2); }
  .mx-table thead th { color: var(--text-tertiary); border-top: 0; }
  .mx-table thead th:not(:first-child) { text-align: right; padding-left: var(--ds-s1); }
  .mx-table th, .mx-table td { vertical-align: baseline; }
  .mx-table td { padding-left: var(--ds-s1); white-space: nowrap; }
  .mx-table tbody th { color: var(--text-primary); }
  .mx-of { display: block; font-size: var(--fs-xs); color: var(--text-tertiary); }
`;
