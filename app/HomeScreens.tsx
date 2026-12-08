import type { ReactNode } from 'react';
import { ASSISTANT_NAME } from '@/lib/assistant/identity';
import { ACCOUNTANT_LINK_DAYS } from '@/lib/data/accountantLink';
import { ATAK_DIGITS } from '@/lib/property/atak';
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
// Η ΣΚΗΝΗ ΤΟΥ HERO (v5, 07/12/2026): ΤΟ Ε9 ΓΙΝΕΤΑΙ ΑΚΙΝΗΤΟ, ΕΝΦΙΑ ΚΑΙ ΠΡΟΘΕΣΜΙΑ
// ─────────────────────────────────────────────────────────────────────────
// Ένα αντικείμενο: μια βάση με λεπτή ακμή και σκιά επαφής, πάνω της το χαρτί
// Ε9 και δίπλα του μια τακτοποιημένη στήλη με τις τρεις κάρτες της εφαρμογής
// (ακίνητο, ΕΝΦΙΑ, επόμενη προθεσμία), σε τρία ίσα βήματα βάθους. Στην είσοδο
// οι κάρτες βγαίνουν από το χαρτί πάνω σε έναν άξονα και κάθονται στη στήλη.
// Σε ηρεμία δεν σκεπάζουν τίποτα. Είναι η μία στιγμή που έχει μόνο αυτό το προϊόν.
//
// Όλα CSS 3D (`perspective`, `preserve-3d`), χωρίς βιβλιοθήκη και χωρίς εικόνα.
// Το HomeDepth γράφει δείκτη και κύλιση (`--hm-px`, `--hm-py`, `--hm-sy`): η
// σκηνή γέρνει με τον δείκτη και οι κάρτες ανεβαίνουν λίγο ακόμη όσο κυλάς.
// Σε ηρεμία οι κάρτες είναι ήδη στη θέση τους και πλήρως ορατές. Η είσοδος
// κινεί μόνο το βάθος, ποτέ τη διαφάνεια.
//
// Τα ποσά και οι ημερομηνίες βγαίνουν από τις ίδιες συναρτήσεις με την
// εφαρμογή: `DEMO_PROPERTY`, `demoEnfia`, `taxObligationsHorizon`.
// ═══════════════════════════════════════════════════════════════════════════
export function HeroScene({ label }: { label: string }) {
  const year = Number(athensToday().slice(0, 4));
  const enfia = demoEnfia(year).result.annual;
  const [next] = nextDeadlines(1);
  const rows: [string, string][] = [
    ['ΑΤΑΚ', '•'.repeat(ATAK_DIGITS)],
    ['Τ.Κ.', DEMO_PROPERTY.postalCode],
    ['Επιφάνεια', `${fn(DEMO_PROPERTY.sqm)}\u00a0τ.μ.`],
    ['Έτος κατασκευής', String(DEMO_PROPERTY.yearBuilt)],
    ['Όροφος', `${DEMO_PROPERTY.floor}ος`],
  ];
  return (
    <figure className="hm-scene" aria-label={label} data-depth="">
      <div className="hm-scene-in" aria-hidden="true" data-nohy="">
        <div className="hm-desk" />
        <div className="hm-e9">
          <div className="hm-e9-top"><span>myAADE</span><span>Ε9</span></div>
          <div className="hm-e9-t">Δήλωση στοιχείων ακινήτων</div>
          <div className="hm-e9-s">Πίνακας 1 · {year}</div>
          <div className="hm-e9-rows">
            {rows.map(([k, v]) => (
              <div key={k} className="hm-e9-row"><span>{k}</span><b>{v}</b></div>
            ))}
          </div>
          <div className="hm-e9-lines"><i /><i /><i /><i /></div>
          <div className="hm-e9-scan" />
        </div>
        <div className="hm-col">
        <div className="hm-lift hm-lift-1">
          <div className="hm-lift-k"><Ico d={I.home} size={14} />Ακίνητο</div>
          <div className="hm-prop-name">{DEMO_PROPERTY.name}</div>
          <div className="hm-muted">{DEMO_PROPERTY.address}</div>
          <div className="hm-chips">
            <span className="hm-chip">{fn(DEMO_PROPERTY.sqm)}{' '}τ.μ.</span>
            <span className="hm-chip">{DEMO_PROPERTY.floor}ος όροφος</span>
            <span className="hm-chip">{DEMO_PROPERTY.yearBuilt}</span>
          </div>
        </div>
        <div className="hm-lift hm-lift-2">
          <div className="hm-lift-k">ΕΝΦΙΑ {year}</div>
          <div className="hm-lift-n" data-roll="">{fe(enfia)}</div>
        </div>
        {next && (
          <div className="hm-lift hm-lift-3">
            <div className="hm-lift-k"><Ico d={I.cal} size={14} />Επόμενη προθεσμία</div>
            <div className="hm-lift-d">{next.o.title}</div>
            <div className="hm-muted">{grDate(next.o.date)} · {inDays(next.days)}</div>
          </div>
        )}
        </div>
      </div>
    </figure>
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
  const late = rents.find(r => !r.paidDate.startsWith(String(s.year)));
  return (
    <>
      <AppBar title="Ενοίκια" sub={`${DEMO_PROPERTY.name} · ${s.year}`} />
      <div className="hm-sc-body">
        <div className="hm-card hm-hero-num">
          <div className="hm-muted">Εισπράχθηκαν μέσα στο {s.year}</div>
          <div className="hm-big" data-roll="">{fe(s.collected)}</div>
          {late && <div className="hm-muted">Ο {MONTHS_NOM[late.month - 1]} μπήκε στο {s.year + 1} και μετρά εκεί</div>}
        </div>
        <div className="hm-card">
          {rents.map((r, i) => (
            <div key={r.month} className={i ? 'hm-row hm-row-line' : 'hm-row'}>
              <span className="hm-grow">{MONTHS_NOM[r.month - 1]}<br /><small className="hm-muted">Μπήκε {grDate(r.paidDate)}</small></span>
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
      <AppBar title="Φάκελος λογιστή" sub={`Χρήση ${s.year}`} />
      <div className="hm-sc-body">
        <div className="hm-card hm-card-ok">
          <div className="hm-row"><span className="hm-grow">Δεν λείπει τίποτα</span></div>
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
