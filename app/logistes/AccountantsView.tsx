// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΕΛΙΔΑ ΤΩΝ ΛΟΓΙΣΤΩΝ, ΜΙΑ ΦΟΡΑ ΓΙΑ ΔΥΟ ΓΛΩΣΣΕΣ
// ─────────────────────────────────────────────────────────────────────────
// Το /logistes και το /en/for-accountants αποδίδουν ΑΥΤΟ το component: ίδιες
// ενότητες, ίδια σειρά, ίδιο παράδειγμα. Αλλάζουν μόνο οι λέξεις (`AccountantsCopy`),
// που χτίζει κάθε σελίδα από τις πηγές της: διάρκεια συνδέσμου, πακέτα, λόγια
// χρέωσης, ονόματα αρχείων του φακέλου.
//
// Η ΣΕΙΡΑ. Hero με το παράθυρο της πύλης, τι παίρνει ο λογιστής, το γραφείο
// (μαζική πρόσκληση, ανταμοιβή, myDATA, 22/12/2026), πώς δουλεύει
// η πρόσβαση με τις τέσσερις εγγυήσεις, ο φάκελος, τι έχει γίνει πριν φτάσει,
// τι κοστίζει, το κλείσιμο και οι συχνές ερωτήσεις.
//
// ΤΟ ΠΑΡΑΔΕΙΓΜΑ ΔΕΝ ΕΧΕΙ ΑΡΙΘΜΟ ΓΡΑΜΜΕΝΟ ΜΕ ΤΟ ΧΕΡΙ ΣΤΗ ΣΕΛΙΔΑ. Οι εισροές ζουν
// στο ./sample.ts· στήλες, σύνολα και ετοιμότητα βγαίνουν από τον κώδικα της
// πύλης (app/accountant/statement.ts, portalView.ts, lib/data/accountant.ts).
//
// Server component· κανένα κομμάτι πελάτη εκτός από την κεφαλίδα.
// ═══════════════════════════════════════════════════════════════════════════
import type { ReactNode } from 'react';
import Link from 'next/link';
import { fe } from '@/lib/core/format';
import { FaqPlus } from '../FaqPlus';
import { MailLink } from '../legal-shell';
import { AccountantsStyles } from './AccountantsStyles';
import type { sampleStatement, sampleClient } from './sample';
import { InviteHero, InviteStyles, type InviteCopy } from '../logistis/InviteView';
import { QrMark } from '@/components/QrMark';

type Row = { t: string; d: string };
export interface AccountantsCopy {
  kicker: string; h1: string; lede: string;
  cta: [string, string]; folderLink: string; trust: readonly string[];
  /** Μία γραμμή κάτω από την εμπιστοσύνη (στα αγγλικά: η γλώσσα της εφαρμογής). */
  note?: string;
  win: {
    label: string; portal: string; client: string; year: string; meta: string;
    cols: [string, string, string]; total: string;
    sub: (r: ReturnType<typeof sampleStatement>['rows'][number]) => string;
    gaps: string; gapText: (key: string, item: string) => string; more: (n: number) => string;
    ready: string; source: string;
  };
  /** Ο δεύτερος σύνδεσμος του hero· χωρίς αυτόν, ο φάκελος. */
  heroLink?: [string, string];
  /**
   * Ο σύνδεσμος για πελάτες (23/12/2026): η κάρτα του χώρου του λογιστή και η
   * σελίδα που ανοίγει ο πελάτης, δίπλα δίπλα. Μόνο στα ελληνικά: ο σύνδεσμος,
   * το μήνυμα και η σελίδα του πελάτη είναι ελληνικά.
   */
  link?: {
    id: string; over: string; h: string; p: string; rows: Row[];
    win: {
      label: string; bar: [string, string]; title: string; linkLabel: string; urlBase: string; code: string;
      channels: string[]; preview: string; qrText: string; qrAlt: string; qrNote: string; qrDownload: string;
      message: string; messageText: string; firmLine: string; source: string;
    };
    phone: { label: string; copy: InviteCopy; source: string };
  };
  gets: { over: string; h: string; items: (Row & { i: string })[] };
  /** Για το γραφείο: μαζική πρόσκληση, ανταμοιβή, myDATA, με το στιγμιότυπο της οθόνης. */
  firm: {
    id: string; over: string; h: string; p: string; rows: Row[];
    win: {
      label: string; bar: [string, string]; title: string; emails: string; lines: readonly string[];
      csv: string; send: string; sent: string; results: { email: string; status: string; ok: boolean }[];
      reward: { title: string; count: string; rule: string; pct: number }; source: string;
    };
  };
  access: { over: string; h: string; p: string; steps: Row[]; guards: (Row & { i: string })[] };
  folder: { id: string; over: string; h: string; p: string[]; card: string; tree: { name: string; what: string; sub?: boolean }[]; fine: string };
  saved: { over: string; h: string; rows: Row[] };
  price: { over: string; h: string; lines: ReactNode[]; partner: { h: string; rows: Row[]; fine: string; terms: [string, string] } };
  final: { h: string; p: string; second: [string, string]; mail: [string, string] };
  faq: { over: string; title: string; list: { q: string; a: string }[] };
  fine: string;
}

const arrow = <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export function AccountantsView({ c, sample, client, supportEmail, hyphen }: {
  c: AccountantsCopy;
  sample: ReturnType<typeof sampleStatement>;
  client: typeof sampleClient;
  supportEmail: string;
  /** Το ελληνικό κείμενο συλλαβίζεται· το αγγλικό μένει όπως γράφτηκε. */
  hyphen: (x: ReactNode) => ReactNode;
}) {
  const gaps = [...client.gaps].sort((a, b) => Number(b.blocking) - Number(a.blocking));
  const shown = gaps.slice(0, 3);
  return (
    <>
      <AccountantsStyles />
      {c.link && <InviteStyles />}
      <main id="main">{hyphen(<>
        {/* ── HERO ─────────────────────────────────────────────────────────── */}
        <section className="ac-hero">
          <div className="ac-wrap ac-hero-in">
            <div>
              <p className="ac-over">{c.kicker}</p>
              <h1 className="ac-h1">{c.h1}</h1>
              <p className="ac-lede">{c.lede}</p>
              <div className="ac-ctas">
                <a href={c.cta[1]} className="ac-cta">{c.cta[0]}{arrow}</a>
                <a href={c.heroLink ? c.heroLink[1] : `#${c.folder.id}`} className="ac-link">{c.heroLink ? c.heroLink[0] : c.folderLink}{arrow}</a>
              </div>
              <p className="ac-trust">{c.trust.map((t, i) => <span key={t}>{t}{i < c.trust.length - 1 ? ' ' : ''}</span>)}</p>
              {c.note && <p className="ac-trust" style={{ marginTop: 4 }}>{c.note}</p>}
            </div>

            {/* ΤΟ ΠΑΡΑΘΥΡΟ ΤΗΣ ΠΥΛΗΣ: ο πελάτης του παραδείγματος, όπως θα τον
                έβλεπε ο λογιστής. Πίνακας, όχι εικόνα: διαβάζεται και από
                αναγνώστη οθόνης. */}
            <figure className="ac-win" aria-label={c.win.label}>
              <div className="ac-wbar"><span>{c.win.portal}</span><span aria-hidden="true">/</span><b>{c.win.client}</b></div>
              <div className="ac-wbody">
                <div className="ac-client">
                  <p className="ac-client-name">{c.win.client}</p>
                  <span className="ac-chip">{c.win.ready}</span>
                </div>
                <p className="ac-meta">{c.win.meta}</p>
                <table className="ac-tbl">
                  <colgroup><col /><col className="ac-num" /><col className="ac-num" /></colgroup>
                  <thead><tr>{c.win.cols.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
                  <tbody>
                    {sample.rows.map(r => (
                      <tr key={r.name}>
                        <td>{r.name}<small>{c.win.sub(r)}</small></td>
                        <td>{fe(r.income)}</td>
                        <td>{fe(r.expenses)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr><td>{c.win.total}</td><td>{fe(sample.totals.income)}</td><td>{fe(sample.totals.expenses)}</td></tr></tfoot>
                </table>
                <p className="ac-card-h" style={{ marginTop: 20 }}>{c.win.gaps}</p>
                <ul className="ac-gaps">
                  {shown.map(g => <li key={g.key} className={g.blocking ? 'ac-block' : undefined}>{c.win.gapText(g.key, g.item)}</li>)}
                  {gaps.length > shown.length && <li>{c.win.more(gaps.length - shown.length)}</li>}
                </ul>
                <p className="ac-src">{c.win.source}</p>
              </div>
            </figure>
          </div>
        </section>

        {/* ── Ο ΣΥΝΔΕΣΜΟΣ ΓΙΑ ΠΕΛΑΤΕΣ: ΤΙ ΒΛΕΠΕΙ Ο ΛΟΓΙΣΤΗΣ, ΤΙ ΒΛΕΠΕΙ Ο ΠΕΛΑΤΗΣ ──
            Δύο παράθυρα από τα πραγματικά κομμάτια: αριστερά η κάρτα του χώρου
            του λογιστή με τις λέξεις της οθόνης (clientLinkWords.ts), το
            πραγματικό QR και το πραγματικό μήνυμα· δεξιά η σελίδα του πελάτη
            (`InviteHero` της /logistis/<κωδικός>) με γραφείο του παραδείγματος.
            Κανένα πλήθος εγγραφών: το παράδειγμα δεν μετρά τίποτα. */}
        {c.link && (
          <section id={c.link.id} className="ac-sec">
            <div className="ac-wrap">
              <div className="ac-head">
                <p className="ac-over">{c.link.over}</p>
                <h2 className="ac-h2">{c.link.h}</h2>
                <p className="ac-p">{c.link.p}</p>
              </div>
              <div className="ac-two ac-link-two">
                <figure className="ac-win" aria-label={c.link.win.label}>
                  <div className="ac-wbar"><span>{c.link.win.bar[0]}</span><span aria-hidden="true">/</span><b>{c.link.win.bar[1]}</b></div>
                  <div className="ac-wbody">
                    <p className="ac-card-h">{c.link.win.title}</p>
                    {/* Ίδια διάταξη με την κάρτα (ClientLink.tsx): σύνδεσμος με τον κωδικό
                        σε δικό του κομμάτι, τέσσερις ίσες κινήσεις, προεπισκόπηση, QR. */}
                    <p className="ac-inv-label">{c.link.win.linkLabel}</p>
                    <p className="ac-cl-url"><span>{c.link.win.urlBase}</span><span className="ac-cl-code">{c.link.win.code}</span></p>
                    <div className="ac-cl-acts">{c.link.win.channels.map(x => <span key={x} className="ac-cl-btn">{x}</span>)}</div>
                    <span className="ac-cl-preview">{c.link.win.preview}{arrow}</span>
                    <div className="ac-cl-qr">
                      <QrMark text={c.link.win.qrText} size={88} label={c.link.win.qrAlt} />
                      <div className="ac-cl-qr-side"><span>{c.link.win.qrNote}</span><span className="ac-cl-btn">{c.link.win.qrDownload}</span></div>
                    </div>
                    <p className="ac-card-h ac-inv-sent">{c.link.win.message}</p>
                    <p className="ac-cl-msg" lang="el">{c.link.win.messageText}</p>
                    <p className="ac-src">{c.link.win.firmLine}</p>
                    <p className="ac-src">{c.link.win.source}</p>
                  </div>
                </figure>
                <figure className="ac-win ac-phone" aria-label={c.link.phone.label}>
                  <div className="ac-wbar"><span>{c.link.phone.label}</span></div>
                  <div className="ac-wbody ac-phone-body">
                    <InviteHero c={c.link.phone.copy} demo />
                    <p className="ac-src">{c.link.phone.source}</p>
                  </div>
                </figure>
              </div>
              {c.link.rows.length > 0 && (
                <dl className="ac-rows ac-rows3 ac-link-rows">
                  {c.link.rows.map(x => <div key={x.t}><dt>{x.t}</dt><dd>{x.d}</dd></div>)}
                </dl>
              )}
            </div>
          </section>
        )}

        {/* ── ΤΙ ΠΑΙΡΝΕΙ Ο ΛΟΓΙΣΤΗΣ ──────────────────────────────────────── */}
        <section className="ac-sec">
          <div className="ac-wrap">
            <div className="ac-head">
              <p className="ac-over">{c.gets.over}</p>
              <h2 className="ac-h2">{c.gets.h}</h2>
            </div>
            <ul className="ac-grid">
              {c.gets.items.map(x => <li key={x.t}><Icon d={x.i} /><h3>{x.t}</h3><p>{x.d}</p></li>)}
            </ul>
          </div>
        </section>

        {/* ── ΓΙΑ ΤΟ ΓΡΑΦΕΙΟ: ΟΛΟΙ ΟΙ ΠΕΛΑΤΕΣ ΜΕ ΜΙΑ ΠΡΟΣΚΛΗΣΗ ─────────────────
            Το στιγμιότυπο είναι HTML από τις λέξεις της οθόνης (./invitePreview.ts),
            όχι εικόνα: διαβάζεται, μεταφράζεται και δεν παλιώνει. Κανένα μπλε: το
            μπλε μένει στο κύριο κουμπί της σελίδας. */}
        <section id={c.firm.id} className="ac-sec">
          <div className="ac-wrap ac-two ac-mid">
            <div>
              <p className="ac-over">{c.firm.over}</p>
              <h2 className="ac-h2">{c.firm.h}</h2>
              <p className="ac-p">{c.firm.p}</p>
              <dl className="ac-rows ac-rows1">
                {c.firm.rows.map(x => <div key={x.t}><dt>{x.t}</dt><dd>{x.d}</dd></div>)}
              </dl>
            </div>
            <figure className="ac-win" aria-label={c.firm.win.label}>
              <div className="ac-wbar"><span>{c.firm.win.bar[0]}</span><span aria-hidden="true">/</span><b>{c.firm.win.bar[1]}</b></div>
              <div className="ac-wbody">
                <p className="ac-card-h">{c.firm.win.title}</p>
                <p className="ac-inv-label">{c.firm.win.emails}</p>
                <div className="ac-inv-box">{c.firm.win.lines.map(l => <span key={l}>{l}</span>)}</div>
                <div className="ac-inv-act">
                  <span className="ac-inv-csv">{c.firm.win.csv}</span>
                  <span className="ac-inv-btn">{c.firm.win.send}</span>
                </div>
                <p className="ac-card-h ac-inv-sent">{c.firm.win.sent}</p>
                <ul className="ac-inv-res">
                  {c.firm.win.results.map(r => <li key={r.email}><span>{r.email}</span><span className={r.ok ? 'ac-inv-ok' : undefined}>{r.status}</span></li>)}
                </ul>
                <div className="ac-inv-reward">
                  <p className="ac-card-h">{c.firm.win.reward.title}</p>
                  <p className="ac-inv-count">{c.firm.win.reward.count}</p>
                  <div className="ac-inv-bar" aria-hidden="true"><span style={{ width: `${c.firm.win.reward.pct}%` }} /></div>
                  <p className="ac-inv-togo">{c.firm.win.reward.rule}</p>
                </div>
                <p className="ac-src">{c.firm.win.source}</p>
              </div>
            </figure>
          </div>
        </section>

        {/* ── Η ΠΡΟΣΒΑΣΗ: ΤΡΙΑ ΒΗΜΑΤΑ ΚΑΙ ΤΕΣΣΕΡΙΣ ΕΓΓΥΗΣΕΙΣ ──────────────── */}
        <section className="ac-sec">
          <div className="ac-wrap">
            <div className="ac-head">
              <p className="ac-over">{c.access.over}</p>
              <h2 className="ac-h2">{c.access.h}</h2>
              <p className="ac-p">{c.access.p}</p>
            </div>
            <ol className="ac-steps">
              {c.access.steps.map((x, i) => (
                <li key={x.t}><span className="ac-step-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><h3>{x.t}</h3><p>{x.d}</p></li>
              ))}
            </ol>
            <ul className="ac-grid ac-four">
              {c.access.guards.map(x => <li key={x.t}><Icon d={x.i} /><h3>{x.t}</h3><p>{x.d}</p></li>)}
            </ul>
          </div>
        </section>

        {/* ── Ο ΦΑΚΕΛΟΣ ──────────────────────────────────────────────────── */}
        <section id={c.folder.id} className="ac-sec">
          <div className="ac-wrap ac-two">
            <div>
              <p className="ac-over">{c.folder.over}</p>
              <h2 className="ac-h2">{c.folder.h}</h2>
              {c.folder.p.map(t => <p key={t} className="ac-p">{t}</p>)}
            </div>
            <div className="ac-card">
              <p className="ac-card-h">{c.folder.card}</p>
              {/* ΤΑ ΟΝΟΜΑΤΑ ΕΙΝΑΙ ΤΟΥ ZIP (PACK_FILES): η προεπισκόπηση δεν
                  υπόσχεται αρχείο που δεν υπάρχει. */}
              <ul className="ac-tree" aria-label={c.folder.card}>
                {c.folder.tree.map(f => (
                  <li key={f.name} className={f.sub ? 'ac-sub' : undefined}><code lang="el">{f.name}</code><span>{f.what}</span></li>
                ))}
              </ul>
              <p className="ac-fine">{c.folder.fine}</p>
            </div>
          </div>
        </section>

        {/* ── ΤΙ ΕΧΕΙ ΓΙΝΕΙ ΠΡΙΝ ΦΤΑΣΕΙ ΣΤΟΝ ΛΟΓΙΣΤΗ ────────────────────── */}
        <section className="ac-sec">
          <div className="ac-wrap">
            <div className="ac-head">
              <p className="ac-over">{c.saved.over}</p>
              <h2 className="ac-h2">{c.saved.h}</h2>
            </div>
            <dl className="ac-rows">
              {c.saved.rows.map(x => <div key={x.t}><dt>{x.t}</dt><dd>{x.d}</dd></div>)}
            </dl>
          </div>
        </section>

        {/* ── ΤΙ ΚΟΣΤΙΖΕΙ: μόνο από το PLANS και το lib/legal/billingWords.ts ──
            Η τιμή πάνω, σε μία στήλη ανάγνωσης· το πρόγραμμα συνεργατών από κάτω
            σε όλο το πλάτος, με τις τρεις βαθμίδες δίπλα δίπλα. Δίπλα στις δύο
            σύντομες παραγράφους η ψηλή κάρτα άφηνε κενό (αξιολόγηση του PR 751). */}
        <section className="ac-sec">
          <div className="ac-wrap">
            <div className="ac-split">
              <div>
                <p className="ac-over">{c.price.over}</p>
                <h2 className="ac-h2">{c.price.h}</h2>
              </div>
              <div>{c.price.lines.map((l, i) => <p key={i} className="ac-p">{l}</p>)}</div>
            </div>
            <div className="ac-card">
              <p className="ac-card-h">{c.price.partner.h}</p>
              <dl className="ac-rows ac-rows3">
                {c.price.partner.rows.map(x => <div key={x.t}><dt>{x.t}</dt><dd>{x.d}</dd></div>)}
              </dl>
              <p className="ac-fine">{c.price.partner.fine}</p>
              <Link href={c.price.partner.terms[1]} className="ac-link">{c.price.partner.terms[0]}{arrow}</Link>
            </div>
          </div>
        </section>

        {/* ── ΤΟ ΚΛΕΙΣΙΜΟ ────────────────────────────────────────────────── */}
        <section className="ac-sec">
          <div className="ac-wrap">
            {/* ΚΕΙΜΕΝΟ ΑΡΙΣΤΕΡΑ, ΚΟΥΜΠΙΑ ΔΕΞΙΑ: η κάρτα γέμιζε μόνο το αριστερό μισό. */}
            <div className="ac-final">
              <div>
                <h2 className="ac-h2">{c.final.h}</h2>
                <p className="ac-p">{c.final.p}</p>
              </div>
              <div className="ac-ctas">
                <a href={c.cta[1]} className="ac-cta">{c.cta[0]}{arrow}</a>
                {/* Πλήρης πλοήγηση: ο χώρος του λογιστή γράφει δικό του `<html lang>`. */}
                <a href={c.final.second[1]} className="ac-cta2">{c.final.second[0]}</a>
              </div>
              <p className="ac-fine ac-final-mail">{c.final.mail[0]}<MailLink to={supportEmail} />{c.final.mail[1]}</p>
            </div>
          </div>
        </section>
      </>)}

        {/* ── ΣΥΧΝΕΣ ΕΡΩΤΗΣΕΙΣ ──────────────────────────────────────────────── */}
        <section className="ac-faq">
          <div className="ac-wrap">
            <div className="ac-head">
              <p className="ac-over">{c.faq.over}</p>
              <h2 className="ac-h2">{c.faq.title}</h2>
            </div>
            <div style={{ maxWidth: 820, borderBottom: '1px solid var(--border-subtle)' }}>
              {c.faq.list.map(f => (
                <details key={f.q} className="lp-faq">
                  <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '17px 0', fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                    {f.q}
                    <FaqPlus style={{ color: 'var(--accent)' }} />
                  </summary>
                  <p style={{ margin: '0 0 18px', fontSize: 15, lineHeight: 1.65, color: 'var(--text-secondary)', textWrap: 'pretty' }}>{hyphen(f.a)}</p>
                </details>
              ))}
            </div>
            <p className="ac-fine" style={{ marginTop: 32 }}>{hyphen(c.fine)}</p>
          </div>
        </section>
      </main>
    </>
  );
}
