import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { METHOD_PATH } from '@/app/thema/hubs';
import { ASSISTANT_NAME } from '@/lib/assistant/identity';
import { ACCOUNTANT_LINK_DAYS } from '@/lib/data/accountantLink';
import { DEMO_PROPERTY, demoEnfia, demoRents, demoSummary } from '@/lib/demo/sample';
import { MONTHS_NOM } from '@/lib/core/months';
import { taxObligationsHorizon, type TaxObligation } from '@/lib/tax/greekTaxCalendar';
import { athensToday, daysUntil } from '@/lib/core/time';
import { fe, fn, grDate } from '@/lib/core/format';
import { PLANS } from '@/lib/billing/plans';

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
// ποσά του λογιστή από το `demoSummary` (lib/accounting/statement.ts). Η σελίδα αποδίδεται ανά αίτημα,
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
const I = {
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4',
  home: 'M3 11l9-7 9 7M5 10v10h14V10',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  chat: 'M21 12a8 8 0 0 1-8 8H8l-5 3 1.4-4.2A8 8 0 1 1 21 12',
  check: 'M20 6 9 17l-5-5',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  inbox: 'M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  sync: 'M20 11a8 8 0 0 0-14.6-4.5M4 13a8 8 0 0 0 14.6 4.5M5 3v4h4M19 21v-4h-4',
  wrench: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z',
  card: 'M3 6h18v12H3zM3 10h18M7 15h4',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-5-5.9',
  lock: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3',
};

/** Το τηλέφωνο: πλαίσιο, νησίδα και οθόνη. Χωρίς δελτία γύρω του (v4): μιλά η οθόνη. */
export function Phone({ label, children, size = 'lg' }: {
  label: string; children: ReactNode; size?: 'lg' | 'md';
}) {
  return (
    <figure className={`hm-phone-wrap hm-phone-${size}`} aria-label={label} data-depth="">
      <div className="hm-phone-bob">
        <div className="hm-phone">
          <div className="hm-phone-body" aria-hidden="true">
            <div className="hm-screen" data-nohy="">
              <div className="hm-status"><span>9:41</span><span className="hm-status-r"><i /><i /><i /><b /></span></div>
              <div className="hm-island" />
              {children}
            </div>
          </div>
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

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ HERO: Η ΠΟΛΥΚΑΤΟΙΚΙΑ ΚΑΙ ΤΡΙΑ ΣΤΟΙΧΕΙΑ ΤΟΥ ΑΚΙΝΗΤΟΥ ΣΟΥ (v7, 08/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Μια κατάλευκη μακέτα αθηναϊκής πολυκατοικίας, χωρίς σημάδια πάνω της. Γύρω
// της, σε ελεύθερο χώρο, τρεις κάρτες: το ακίνητο, ο ΕΝΦΙΑ του και η επόμενη
// προθεσμία. Χωρίς γραμμές και χωρίς δείκτες προς το κτίριο.
//
// Η μακέτα είναι εικόνα που αποδόθηκε εκτός σύνδεσης (scripts/render-hero-model.mjs)
// και δεν έχει ούτε αριθμό ούτε λέξη. Τα ποσά και οι ημερομηνίες από τις
// συναρτήσεις της εφαρμογής, τη στιγμή της απόδοσης.
// ═══════════════════════════════════════════════════════════════════════════

/** Τα στοιχεία των καρτών, από τον κώδικα, μία φορά για το hero και τα βήματα. */
function cardData() {
  const year = Number(athensToday().slice(0, 4));
  const [next] = nextDeadlines(1);
  return { year, enfia: demoEnfia(year).result.annual, next };
}

/**
 * Οι θέσεις των καρτών ως κλάσματα της εικόνας (υπολογιστής). Οι κάρτες έχουν
 * το πλάτος του περιεχομένου τους και κάθονται σε ελεύθερο χώρο, σε τρίγωνο:
 * ο ΕΝΦΙΑ πάνω αριστερά και το ακίνητο πάνω δεξιά, με τις πάνω ακμές τους
 * στην ίδια γραμμή, λίγο πάνω από την εικόνα, στον ουρανό πάνω από τις
 * ταράτσες. Η προθεσμία κάτω δεξιά, πάνω από το έδαφος. Ακίνητο και προθεσμία
 * έχουν την ίδια δεξιά ακμή (r: απόσταση από τη δεξιά άκρη).
 */
const SLOTS: Record<'enfia' | 'prop' | 'due', { x?: number; r?: number; y: number }> = {
  enfia: { x: .015, y: -.07 },
  prop: { r: .015, y: -.07 },
  due: { r: .015, y: .8 },
};

export function HeroSurvey({ label }: { label: string }) {
  const { year, enfia, next } = cardData();
  const cards: [keyof typeof SLOTS, ReactNode][] = [
    ['prop', (<>
      <div className="hm-fact-k">Παράδειγμα ακινήτου</div>
      <div className="hm-fact-t">{DEMO_PROPERTY.name}</div>
      <div className="hm-fact-m">{fn(DEMO_PROPERTY.sqm)}{' '}τ.μ. · {DEMO_PROPERTY.floor}ος όροφος · κτίριο του {DEMO_PROPERTY.yearBuilt}</div>
    </>)],
    ['enfia', (<>
      <div className="hm-fact-k">ΕΝΦΙΑ {year}</div>
      <div className="hm-fact-n">{fe(enfia)}</div>
      <Link href={METHOD_PATH} className="hm-fact-m hm-fact-link">Υπολογίζεται από το Ε9 σου</Link>
    </>)],
    ...(next ? [['due', (<>
      <div className="hm-fact-k">Προθεσμία</div>
      <div className="hm-fact-n">{grDate(next.o.date)}</div>
      <div className="hm-fact-m">{next.o.title} · {inDays(next.days)}</div>
    </>)] as [keyof typeof SLOTS, ReactNode]] : []),
  ];
  return (
    <figure className="hm-survey" aria-label={label} data-depth="">
      <div className="hm-sv-tilt">
        <div className="hm-sv-board" data-layer="0" aria-hidden="true"><div className="hm-sv-img" /></div>
        <div className="hm-sv-cards" data-layer="2">
          {cards.map(([id, body], i) => {
            const c = SLOTS[id];
            // Δεξιά οι κάρτες σταματούν στην ακμή του πλέγματος της σελίδας, όχι
            // στην άκρη της εικόνας που ξεχειλώνει (--hm-bleed).
            const st = (c.r === undefined ? { left: `${c.x! * 100}%`, top: `${c.y * 100}%` } : { right: `calc(${c.r * 100}% + var(--hm-bleed))`, top: `${c.y * 100}%` }) as CSSProperties;
            // Η κάρτα του ΕΝΦΙΑ έχει σύνδεσμο προς τη μεθοδολογία, άρα δεν κρύβεται
            // από τον αναγνώστη οθόνης· οι άλλες δύο είναι εικονογράφηση.
            return <div key={id} className={`hm-fact hm-fact-${i}`} style={st} aria-hidden={id === 'enfia' ? undefined : true}>{body}</div>;
          })}
        </div>
      </div>
    </figure>
  );
}

/**
 * ΤΑ ΤΡΙΑ ΒΗΜΑΤΑ ΜΕ ΤΗΝ ΙΔΙΑ ΦΩΤΟΓΡΑΦΙΣΗ. Ίδιο γραφείο, ίδιο φως, ίδια μακέτα
 * με το hero (λήψεις «e9» και «model»). Βήμα 1: το Ε9 πάνω στη βάση. Βήμα 2:
 * η πολυκατοικία, κατάλευκη. Βήμα 3: ο ΕΝΦΙΑ και η προθεσμία, με τις κάρτες
 * του hero. Τα ποσά από τον κώδικα.
 */
export function StepVignette({ step }: { step: number }) {
  if (step === 0) return <div className="hm-vig" aria-hidden="true"><div className="hm-vig-img hm-vig-e9" /></div>;
  const { year, enfia, next } = cardData();
  return (
    <div className="hm-vig" aria-hidden="true">
      <div className="hm-vig-img hm-vig-model" />
      {step === 2 && (<>
        <div className="hm-fact hm-fact-sm hm-vig-a"><div className="hm-fact-k">ΕΝΦΙΑ {year}</div><div className="hm-fact-n">{fe(enfia)}</div></div>
        {next && <div className="hm-fact hm-fact-sm hm-vig-b"><div className="hm-fact-k">Προθεσμία</div><div className="hm-fact-n">{grDate(next.o.date)}</div></div>}
      </>)}
    </div>
  );
}
/** Η υπενθύμιση: η επόμενη προθεσμία ως ειδοποίηση, με «Πλήρωσα» (lib/reminders/payLink.ts). */
export function ReminderScreen() {
  const today = athensToday();
  const list = nextDeadlines(2);
  const [first] = list;
  const day = new Intl.DateTimeFormat('el-GR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Athens' }).format(new Date(today + 'T12:00:00Z'));
  return (
    <div className="hm-lock">
      <div className="hm-lock-day">{day}</div>
      <div className="hm-lock-time">9:41</div>
      {first && (
        <div className="hm-notif">
          <div className="hm-notif-h"><span className="hm-notif-app"><Ico d={I.bell} size={12} /></span>PROPERWISE<span className="hm-grow" /><span className="hm-muted">{inDays(first.days)}</span></div>
          <div className="hm-notif-t">{first.o.title}</div>
          <div className="hm-notif-b">Λήγει {grDate(first.o.date)}. {DEMO_PROPERTY.name}.</div>
          <div className="hm-notif-acts"><span className="hm-act hm-act-on">Πλήρωσα</span><span className="hm-act">Άνοιγμα</span></div>
        </div>
      )}
      <div className="hm-lock-list">
        {list.slice(1).map(({ o, days }) => (
          <div key={o.id} className="hm-notif hm-notif-quiet">
            <div className="hm-notif-t">{o.title}</div>
            <div className="hm-notif-b">{grDate(o.date)} · {inDays(days)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Τα ενοίκια: οι τελευταίοι μήνες της κλεισμένης χρήσης, με την ημέρα που μπήκε το καθένα. */
export function RentScreen() {
  const s = demoSummary(athensToday());
  const rents = demoRents(s.year).slice(-3).reverse();
  return (
    <>
      <AppBar title="Ενοίκια" sub={`${DEMO_PROPERTY.name} · ${s.year}`} />
      <div className="hm-sc-body">
        <div className="hm-card hm-hero-num">
          <div className="hm-muted">Εισπράχθηκαν μέσα στο {s.year}</div>
          <div className="hm-big">{fe(s.collected)}</div>
        </div>
        <div className="hm-card">
          {rents.map((r, i) => (
            <div key={r.month} className={i ? 'hm-row hm-row-line' : 'hm-row'}>
              <span className="hm-grow">{MONTHS_NOM[r.month - 1]}<br /><small className="hm-muted">Εισπράχθηκε {grDate(r.paidDate)}</small></span>
              <b>{fe(r.amount)}</b>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/** Ο φάκελος που ανοίγει ο λογιστής: η κλεισμένη χρήση του παραδείγματος. */
export function AccountantScreen() {
  const s = demoSummary(athensToday());
  return (
    <>
      <AppBar title="Φάκελος λογιστή" sub={`Εισοδήματα του ${s.year}`} />
      <div className="hm-sc-body">
        <div className="hm-card">
          <div className="hm-row"><span className="hm-grow hm-muted">Ενοίκια που εισπράχθηκαν</span><b>{fe(s.collected)}</b></div>
          <div className="hm-row hm-row-line"><span className="hm-grow hm-muted">Δαπάνες</span><b>{fe(s.expenses)}</b></div>
          <div className="hm-row hm-row-line"><span className="hm-grow hm-muted">Ενδεικτικός φόρος</span><b>{fe(s.statement.incomeTax)}</b></div>
          <div className="hm-row hm-row-line"><span className="hm-grow hm-muted">Ε2 ανά ακίνητο</span><b>.xlsx</b></div>
        </div>
        <div className="hm-btn"><Ico d={I.link} size={15} />Αντιγραφή συνδέσμου</div>
        <div className="hm-note">Ισχύει {ACCOUNTANT_LINK_DAYS} ημέρες · μπορείς να τον ανακαλέσεις</div>
      </div>
    </>
  );
}

/** Η πύλη του ενοικιαστή: ποιο σπίτι, πόσα και πώς πληρώνει, αίτημα βλάβης (lib/portal/view.ts). */
export function TenantScreen() {
  const today = athensToday();
  const month = new Intl.DateTimeFormat('el-GR', { month: 'long', timeZone: 'Europe/Athens' }).format(new Date(today + 'T12:00:00Z'));
  return (
    <>
      <AppBar title={DEMO_PROPERTY.name} sub={DEMO_PROPERTY.address} />
      <div className="hm-sc-body">
        <div className="hm-card hm-hero-num">
          <div className="hm-muted">Ενοίκιο {month}</div>
          <div className="hm-big">{fe(DEMO_PROPERTY.monthlyRent)}</div>
          <div className="hm-btn"><Ico d={I.card} size={15} />Πληρωμή τώρα</div>
          <div className="hm-act" style={{ marginTop: 8 }}>Δήλωσα την πληρωμή</div>
        </div>
        <div className="hm-card">
          <div className="hm-row"><span className="hm-doc"><Ico d={I.wrench} size={13} /></span><span className="hm-grow">Αίτημα βλάβης</span><Ico d={I.arrow} size={14} /></div>
          <div className="hm-row hm-row-line"><span className="hm-doc"><Ico d={I.doc} size={13} /></span><span className="hm-grow">Στοιχεία μίσθωσης</span><Ico d={I.arrow} size={14} /></div>
        </div>
        <div className="hm-note"><Ico d={I.lock} size={14} />Χωρίς λογαριασμό, μόνο με τον σύνδεσμο</div>
      </div>
    </>
  );
}

/** Ο διαχειριστής: τι ανοίγει το πακέτο του, όπως το γράφει το PLANS. */
export function ManagerScreen() {
  const plan = PLANS.agency;
  return (
    <>
      <AppBar title="Χαρτοφυλάκιο" sub={`Πακέτο «${plan.name}»`} />
      <div className="hm-sc-body">
        <div className="hm-card hm-brand">
          <div className="hm-brand-logo">Το λογότυπό σου</div>
          <div className="hm-muted">Αναφορά προς τον πελάτη</div>
        </div>
        <div className="hm-card">
          {plan.features.slice(0, 4).map((t, i) => (
            <div key={t} className={i ? 'hm-row hm-row-line' : 'hm-row'}>
              <span className="hm-grow">{t}</span>
            </div>
          ))}
        </div>
      </div>
      <Tabs on={0} />
    </>
  );
}
