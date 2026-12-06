import type { ReactNode } from 'react';
import { ASSISTANT_NAME } from '@/lib/assistant/identity';
import { ACCOUNTANT_LINK_DAYS } from '@/lib/data/accountantLink';
import { ATAK_DIGITS } from '@/lib/property/atak';
import { DEMO_PROPERTY, demoEnfia, demoExpenses, demoSummary, demoYear } from '@/lib/demo/sample';
import { taxObligationsHorizon, type TaxObligation } from '@/lib/tax/greekTaxCalendar';
import { athensToday, daysUntil } from '@/lib/core/time';
import { fe, fn, grDate } from '@/lib/core/format';

// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΟΘΟΝΕΣ ΤΗΣ ΑΡΧΙΚΗΣ, ΣΕ ΤΗΛΕΦΩΝΟ ΜΕ ΒΑΘΟΣ (06/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Καμία εικόνα: κάθε οθόνη είναι HTML με τα tokens της εφαρμογής, οπότε
// αλλάζει θέμα μαζί με τη σελίδα και δεν προσθέτει ούτε ένα byte εικόνας στο
// βάρος της αρχικής (docs/perf/budget.json).
//
// ΚΑΝΕΝΑ ΨΗΦΙΟ ΦΟΡΟΥ ΓΡΑΜΜΕΝΟ ΕΔΩ. Το ακίνητο είναι το `DEMO_PROPERTY` του
// lib/demo/sample.ts, το ίδιο φανταστικό διαμέρισμα με την προεπισκόπηση της
// εφαρμογής. Ο ΕΝΦΙΑ βγαίνει από το `demoEnfia` (lib/billing/enfia.ts), οι
// προθεσμίες από το `taxObligationsHorizon` (lib/tax/greekTaxCalendar.ts), τα
// ποσά του λογιστή από το `demoSummary` (lib/accounting/statement.ts) και τα
// παραστατικά του myDATA από το `demoExpenses`. Η σελίδα αποδίδεται ανά αίτημα,
// άρα η χρονιά και οι ημέρες ως την προθεσμία είναι πάντα του σήμερα.
//
// Οι οθόνες είναι εικονογράφηση: `aria-hidden` στο περιεχόμενο και μία
// περιγραφή στο `figure`, ώστε ο αναγνώστης οθόνης να μη διαβάζει δεκαπέντε
// ψεύτικα κουμπιά.
// ═══════════════════════════════════════════════════════════════════════════

/** Οι επόμενες προθεσμίες μακροχρόνιας μίσθωσης, από σήμερα, με τις ημέρες ως εκεί. */
export function nextDeadlines(n: number): { o: TaxObligation; days: number }[] {
  const today = athensToday();
  return taxObligationsHorizon(today, 'long_term')
    .filter(o => o.date >= today)
    .slice(0, n)
    .map(o => ({ o, days: daysUntil(o.date) ?? 0 }));
}

const inDays = (d: number) => (d === 0 ? 'σήμερα' : d === 1 ? 'αύριο' : `σε ${d} ημέρες`);

const Ico = ({ d, size = 16 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.split('M').filter(Boolean).map((p, i) => <path key={i} d={'M' + p} />)}
  </svg>
);
export const I = {
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4',
  home: 'M3 11l9-7 9 7M5 10v10h14V10',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  chat: 'M21 12a8 8 0 0 1-8 8H8l-5 3 1.4-4.2A8 8 0 1 1 21 12',
  check: 'M20 6 9 17l-5-5',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  inbox: 'M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  lock: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3',
};
export const Icon = Ico;

/** Το τηλέφωνο: πλαίσιο, νησίδα, οθόνη και τα πλωτά δελτία δίπλα του σε βάθος. */
export function Phone({ label, children, floats, size = 'lg' }: {
  label: string; children: ReactNode; floats?: ReactNode; size?: 'lg' | 'md';
}) {
  return (
    <figure className={`hm-phone-wrap hm-phone-${size}`} aria-label={label} data-depth="">
      <div className="hm-phone-bob">
        <div className="hm-phone">
          <div className="hm-phone-edge" aria-hidden="true" />
          <div className="hm-phone-body" aria-hidden="true">
            <div className="hm-screen" data-nohy="">
              <div className="hm-island" />
              {children}
            </div>
            <div className="hm-glare" />
          </div>
          {floats && <div className="hm-floats" aria-hidden="true" data-nohy="">{floats}</div>}
        </div>
      </div>
      <div className="hm-floor" aria-hidden="true" />
    </figure>
  );
}

const Tabs = ({ on }: { on: 0 | 1 | 2 | 3 }) => (
  <div className="hm-tabs">
    {([['Αρχική', I.home], ['Έγγραφα', I.doc], ['Ημερολόγιο', I.cal], [ASSISTANT_NAME, I.chat]] as const).map(([t, d], i) => (
      <span key={t} className={i === on ? 'hm-tab hm-tab-on' : 'hm-tab'}><Ico d={d} size={17} />{t}</span>
    ))}
  </div>
);

const AppBar = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="hm-appbar">
    <div className="hm-appbar-t">{title}</div>
    {sub && <div className="hm-appbar-s">{sub}</div>}
  </div>
);

/** Η οθόνη του hero: το ακίνητο που στήθηκε από το Ε9, ο ΕΝΦΙΑ του και η επόμενη προθεσμία. */
export function HeroScreen() {
  const year = Number(athensToday().slice(0, 4));
  const enfia = demoEnfia(year).result.annual;
  const [next] = nextDeadlines(1);
  return (
    <>
      <AppBar title="Τα ακίνητά μου" />
      <div className="hm-sc-body">
        <div className="hm-banner">
          <span className="hm-banner-ico"><Ico d={I.doc} /></span>
          <span><b>Ε9 από το myAADE</b><br />1 ακίνητο έτοιμο για καταχώρηση</span>
        </div>
        <div className="hm-card">
          <div className="hm-prop-name">{DEMO_PROPERTY.name}</div>
          <div className="hm-muted">{DEMO_PROPERTY.address}</div>
          <div className="hm-chips">
            <span className="hm-chip">{fn(DEMO_PROPERTY.sqm)} τ.μ.</span>
            <span className="hm-chip">{DEMO_PROPERTY.floor}ος όροφος</span>
            <span className="hm-chip">Έτος {DEMO_PROPERTY.yearBuilt}</span>
          </div>
          <div className="hm-row hm-row-line"><span>ΕΝΦΙΑ {year}</span><b>{fe(enfia)}</b></div>
          {next && <div className="hm-row"><span>Επόμενη προθεσμία</span><b>{grDate(next.o.date)}</b></div>}
        </div>
        <div className="hm-label">Φάκελος</div>
        <div className="hm-card">
          {['Μισθωτήριο', 'Ε9 από το myAADE', 'Πράξη ΕΝΦΙΑ'].map((t, i) => (
            <div key={t} className={i ? 'hm-row hm-row-line' : 'hm-row'}>
              <span className="hm-doc"><Ico d={I.doc} size={13} /></span><span className="hm-grow">{t}</span>
            </div>
          ))}
        </div>
      </div>
      <Tabs on={0} />
    </>
  );
}

/** Τα πλωτά δελτία του hero: Ε9, προθεσμία, λογιστής. */
export function HeroFloats() {
  const [next] = nextDeadlines(1);
  return (
    <>
      <div className="hm-float hm-float-a">
        <span className="hm-float-ico hm-tone-accent"><Ico d={I.doc} /></span>
        <span><b>Ε9</b><small>ΑΤΑΚ, τ.μ., έτος, όροφος</small></span>
      </div>
      {next && (
        <div className="hm-float hm-float-b">
          <span className="hm-float-ico hm-tone-warn"><Ico d={I.bell} /></span>
          <span><b>{next.o.title}</b><small>{grDate(next.o.date)} · {inDays(next.days)}</small></span>
        </div>
      )}
      <div className="hm-float hm-float-c">
        <span className="hm-float-ico hm-tone-pos"><Ico d={I.link} /></span>
        <span><b>Στον λογιστή</b><small>σύνδεσμος {ACCOUNTANT_LINK_DAYS} ημερών</small></span>
      </div>
    </>
  );
}

/** Ε9 → ακίνητο: τα πεδία που διαβάστηκαν, πριν από την καταχώρηση. */
export function E9Screen() {
  const rows: [string, string][] = [
    ['ΑΤΑΚ', `${ATAK_DIGITS} ψηφία`],
    ['Τ.Κ.', DEMO_PROPERTY.postalCode],
    ['Επιφάνεια', `${fn(DEMO_PROPERTY.sqm)} τ.μ.`],
    ['Έτος κατασκευής', String(DEMO_PROPERTY.yearBuilt)],
    ['Όροφος', `${DEMO_PROPERTY.floor}ος`],
  ];
  return (
    <>
      <AppBar title="Εισαγωγή από Ε9" sub="Βεβαίωση περιουσιακής κατάστασης" />
      <div className="hm-sc-body">
        <div className="hm-card">
          <div className="hm-prop-name">{DEMO_PROPERTY.name}</div>
          <div className="hm-muted">{DEMO_PROPERTY.address}</div>
          {rows.map(([k, v]) => (
            <div key={k} className="hm-row hm-row-line">
              <span className="hm-tick"><Ico d={I.check} size={13} /></span>
              <span className="hm-grow hm-muted">{k}</span><b>{v}</b>
            </div>
          ))}
        </div>
        <div className="hm-note"><Ico d={I.lock} size={14} />Το PDF διαβάστηκε στη συσκευή σου</div>
        <div className="hm-btn">Καταχώρηση</div>
      </div>
    </>
  );
}

/** ΕΝΦΙΑ και προθεσμίες: το ποσό από τη μηχανή, οι ημερομηνίες από το ημερολόγιο. */
export function TaxScreen() {
  const year = Number(athensToday().slice(0, 4));
  const e = demoEnfia(year);
  const list = nextDeadlines(3);
  return (
    <>
      <AppBar title="Φόροι" sub={DEMO_PROPERTY.name} />
      <div className="hm-sc-body">
        <div className="hm-card hm-hero-num">
          <div className="hm-muted">ΕΝΦΙΑ {year}</div>
          <div className="hm-big">{fe(e.result.annual)}</div>
          <div className="hm-chips">
            <span className="hm-chip">{fn(DEMO_PROPERTY.sqm)} τ.μ.</span>
            {e.result.reductionPct > 0 && <span className="hm-chip">Μείωση {e.result.reductionPct}%</span>}
          </div>
        </div>
        <div className="hm-label">Προθεσμίες</div>
        <div className="hm-card">
          {list.map(({ o, days }, i) => (
            <div key={o.id} className={i ? 'hm-row hm-row-line' : 'hm-row'}>
              <span className={o.kind.startsWith('enfia') ? 'hm-dot hm-dot-accent' : 'hm-dot hm-dot-warn'} />
              <span className="hm-grow">{o.title}<br /><small className="hm-muted">{grDate(o.date)} · {inDays(days)}</small></span>
            </div>
          ))}
        </div>
      </div>
      <Tabs on={2} />
    </>
  );
}

/** Ο φάκελος που ανοίγει ο λογιστής: η κλεισμένη χρήση του παραδείγματος. */
export function AccountantScreen() {
  const s = demoSummary(athensToday());
  return (
    <>
      <AppBar title="Φάκελος λογιστή" sub={`Χρήση ${s.year}`} />
      <div className="hm-sc-body">
        <div className="hm-card hm-card-ok">
          <div className="hm-row"><span className="hm-tick"><Ico d={I.check} size={13} /></span><span className="hm-grow">Δεν λείπει τίποτα</span></div>
        </div>
        <div className="hm-card">
          <div className="hm-row"><span className="hm-grow hm-muted">Ενοίκια που εισπράχθηκαν</span><b>{fe(s.collected)}</b></div>
          <div className="hm-row hm-row-line"><span className="hm-grow hm-muted">Δαπάνες</span><b>{fe(s.expenses)}</b></div>
          <div className="hm-row hm-row-line"><span className="hm-grow hm-muted">Ενδεικτικός φόρος</span><b>{fe(s.statement.incomeTax)}</b></div>
          <div className="hm-row hm-row-line"><span className="hm-grow hm-muted">Ε2 ανά ακίνητο</span><b>.xlsx</b></div>
        </div>
        <div className="hm-btn"><Ico d={I.link} size={15} />Αντιγραφή συνδέσμου</div>
        <div className="hm-note">Ισχύει {ACCOUNTANT_LINK_DAYS} ημέρες · ανακαλείται όποτε θέλεις</div>
      </div>
    </>
  );
}

/** myDATA: τα εισερχόμενα παραστατικά, όπως θα φτάνουν. Η σύνδεση δεν έχει ανοίξει. */
export function MyDataScreen() {
  const items = demoExpenses(demoYear(athensToday())).slice(0, 3);
  return (
    <>
      <AppBar title="Εισερχόμενα" sub="Από το myDATA" />
      <div className="hm-sc-body">
        {items.map(x => (
          <div key={x.date + x.description} className="hm-card">
            <div className="hm-row"><span className="hm-grow"><b className="hm-wrap">{x.description}</b></span></div>
            <div className="hm-row"><span className="hm-grow hm-muted">{grDate(x.date)}</span><b>{fe(x.amount)}</b></div>
            <div className="hm-acts"><span className="hm-act hm-act-on">Στο ακίνητο</span><span className="hm-act">Δεν αφορά</span></div>
          </div>
        ))}
      </div>
      <Tabs on={1} />
    </>
  );
}

/** Ένα πλωτό δελτίο δίπλα στο τηλέφωνο κάθε ενότητας, με τη σειρά του HOME_FEATURES. */
export function FeatureFloat({ i }: { i: number }) {
  const year = Number(athensToday().slice(0, 4));
  const chips: [string, string, string, string][] = [
    ['hm-tone-accent', I.lock, 'Στη συσκευή σου', 'το PDF δεν ανεβαίνει'],
    ['hm-tone-warn', I.bell, 'Ειδοποίηση', 'πριν από κάθε προθεσμία'],
    ['hm-tone-pos', I.check, 'Ε2 ανά ακίνητο', `χρήση ${demoYear(athensToday())}`],
    ['hm-tone-warn', I.inbox, 'myDATA', `παραστατικά ${year}`],
  ];
  const c = chips[i];
  if (!c) return null;
  return (
    <div className={`hm-float hm-float-plate hm-float-plate-${i % 2 ? 'l' : 'r'}`}>
      <span className={`hm-float-ico ${c[0]}`}><Ico d={c[1]} /></span>
      <span><b>{c[2]}</b><small>{c[3]}</small></span>
    </div>
  );
}
