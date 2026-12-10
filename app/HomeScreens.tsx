import type { ReactNode } from 'react';
import Link from 'next/link';
import BrandMark from '@/components/BrandMark';
import { DEMO_PROPERTY, demoEnfia, demoRents, demoSummary } from '@/lib/demo/sample';
import { taxObligationsHorizon, type TaxObligation } from '@/lib/tax/greekTaxCalendar';
import { athensToday, daysUntil } from '@/lib/core/time';
import { fe, fpRate, grDate } from '@/lib/core/format';
import { localHref } from '@/lib/i18n/paths';
import { AADE_DESTINATIONS, destinationForKind } from '@/lib/tax/aade';
import { AXO_BODY, AXO_VIEWBOX } from './HomeAxoSvg';
import type { HomeCopy } from './homeCopy';

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΣΧΕΔΙΟ, ΤΟ ΠΑΝΕΛ ΚΑΙ ΤΟ ΤΗΛΕΦΩΝΟ ΤΗΣ ΑΡΧΙΚΗΣ (αρχική C, 10/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// Καμία εικόνα: το σχέδιο είναι SVG χωρίς χρώμα (app/HomeAxoSvg.ts) και το
// πάνελ HTML με τα tokens της εφαρμογής, οπότε αλλάζουν θέμα μαζί με τη σελίδα.
//
// ΚΑΝΕΝΑ ΨΗΦΙΟ ΦΟΡΟΥ ΓΡΑΜΜΕΝΟ ΕΔΩ. Το ακίνητο είναι το `DEMO_PROPERTY` του
// lib/demo/sample.ts. Ο ΕΝΦΙΑ και η ανάλυσή του βγαίνουν από το `demoEnfia`
// (lib/billing/enfia.ts), οι προθεσμίες από το `taxObligationsHorizon`
// (lib/tax/greekTaxCalendar.ts), τα ενοίκια και οι εισπράξεις από το
// `demoRents` και το `demoSummary`. Η σελίδα αποδίδεται ανά αίτημα, άρα η
// χρονιά και οι ημέρες ως την προθεσμία είναι πάντα του σήμερα.
//
// Οι λέξεις έρχονται από το `HomeCopy` (app/homeCopy.ts): ίδιο σχήμα στα
// ελληνικά και στα αγγλικά.
// ═══════════════════════════════════════════════════════════════════════════

/** Οι επόμενες προθεσμίες μακροχρόνιας μίσθωσης, από σήμερα, με τις ημέρες ως εκεί. */
export function nextDeadlines(n: number): { o: TaxObligation; days: number }[] {
  const today = athensToday();
  return taxObligationsHorizon(today, 'long_term')
    .filter(o => o.date >= today)
    .slice(0, n)
    .map(o => ({ o, days: daysUntil(o.date) ?? 0 }));
}

const Ico = ({ d, size = 16 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.split('M').filter(Boolean).map((p, i) => <path key={i} d={'M' + p} />)}
  </svg>
);
const I = {
  file: 'M7 3h7l5 5v13H7zM14 3v5h5',
  scale: 'M12 3v18M7 21h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  building: 'M5 21V4h10v17M15 9h4v12M8 8h2M8 12h2M8 16h2M3 21h18',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  euro: 'M18 7a6 6 0 1 0 0 10M4 10h10M4 14h10',
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M21 21l-4.3-4.3',
  chev: 'M9 6l6 6-6 6',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
};

/** Τα στοιχεία του hero και του πάνελ, από τον κώδικα, μία φορά ανά αίτημα. */
export function homeFigures() {
  const year = Number(athensToday().slice(0, 4));
  const enfia = demoEnfia(year).result;
  const deadlines = nextDeadlines(6);
  const summary = demoSummary(athensToday());
  const rents = demoRents(summary.year);
  return { year, enfia, deadlines, summary, rents };
}
export type HomeFigures = ReturnType<typeof homeFigures>;

/** Οι ετικέτες πηγής της προθεσμίας: πόσο βέβαιη είναι η ημερομηνία
 *  (CONFIDENCE_LABEL) και η πύλη της επίσημης πηγής της (AADE_DESTINATIONS). */
const DeadlineChips = ({ c, o }: { c: HomeCopy; o: TaxObligation }) => (
  <span className="hc-chips">
    <span className="hc-chip"><Ico d={I.scale} size={12} />{c.chips.confidence(o)}</span>
    <span className="hc-chip"><Ico d={I.link} size={12} />{AADE_DESTINATIONS[destinationForKind(o.kind)].portal}</span>
  </span>
);

/** Οι δύο ετικέτες πηγής του ΕΝΦΙΑ: τα δικά σου στοιχεία και ο νόμος. */
export const SourceChips = ({ c }: { c: HomeCopy }) => (
  <span className="hc-chips">
    <span className="hc-chip hc-chip-e9"><Ico d={I.file} size={12} />{c.chips.e9}</span>
    <span className="hc-chip"><Ico d={I.scale} size={12} />{c.chips.law}</span>
  </span>
);

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΦΥΛΛΟ ΣΧΕΔΙΟΥ: ΤΟ ΑΞΟΝΟΜΕΤΡΙΚΟ ΚΑΙ ΤΟ ΥΠΟΜΝΗΜΑ ΤΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Το υπόμνημα κάθεται κάτω από το σχέδιο, όπως το υπόμνημα ενός φύλλου
// αρχιτέκτονα: το ακίνητο, ο ΕΝΦΙΑ με τις πηγές του και η επόμενη προθεσμία.
// Καμία γραμμή προς το κτίριο, καμία κάρτα που αιωρείται.
// ═══════════════════════════════════════════════════════════════════════════
export function HeroSheet({ c, f }: { c: HomeCopy; f: HomeFigures }) {
  const [next] = f.deadlines;
  return (
    <figure className="hc-sheet" aria-label={c.drawing.figure}>
      <p className="hc-label" aria-hidden="true"><b>{c.drawing.kind}</b><span className="hc-label-sep">·</span><span>{c.drawing.place}</span></p>
      <div className="hc-draw" aria-hidden="true">
        <svg className="hc-axo" viewBox={AXO_VIEWBOX} preserveAspectRatio="xMidYMid meet" focusable="false" dangerouslySetInnerHTML={{ __html: AXO_BODY }} />
      </div>
      <figcaption className="hc-legend">
        <div className="hc-legend-hd"><b>{c.property.name}</b><span className="hc-long">{c.property.facts}</span><span className="hc-short">{c.property.factsShort}</span></div>
        <div className="hc-legend-c">
          <div className="hc-cap">{c.enfia(f.year)}</div>
          <div className="hc-n">{fe(f.enfia.annual)}</div>
          <SourceChips c={c} />
        </div>
        {next && (
          <div className="hc-legend-c">
            <div className="hc-cap">{c.next}</div>
            <div className="hc-n">{grDate(next.o.date)}</div>
            {/* Μία γραμμή· όπου δεν χωρά, σπάει ΜΟΝΟ μετά την τελεία. */}
            <div className="hc-m"><span className="hc-nw">{c.deadlineTitle(next.o)} ·</span>{' '}<span className="hc-nw">{c.inDays(next.days)}</span></div>
          </div>
        )}
      </figcaption>
    </figure>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ ΠΑΝΕΛ ΤΗΣ ΕΦΑΡΜΟΓΗΣ (από την κατεύθυνση B)
// ─────────────────────────────────────────────────────────────────────────
// Η οθόνη του ακινήτου: ο ΕΝΦΙΑ με την πηγή και την ανάλυσή του, η επόμενη
// προθεσμία και οι δύο μετά από αυτήν, το ενοίκιο με μια μπάρα ανά μήνα. Ο
// Δεκέμβριος έχει άλλο, ουδέτερο χρώμα: εισπράχθηκε τον Ιανουάριο, άρα ανήκει
// στην επόμενη χρήση (lib/demo/sample.ts, demoRents). Κάθε ποσό έχει ετικέτα
// πηγής, όπως ο ΕΝΦΙΑ: η προθεσμία τη βεβαιότητα και την πύλη της, το ενοίκιο
// τη δήλωση μίσθωσης. Εικονογράφηση: `aria-hidden`
// στο περιεχόμενο και μία περιγραφή στο `figure`, εκτός από τον σύνδεσμο
// «Πώς υπολογίζεται», που οδηγεί στη μεθοδολογία.
// ═══════════════════════════════════════════════════════════════════════════
export function AppPanel({ c, f, howHref }: { c: HomeCopy; f: HomeFigures; howHref: string }) {
  const p = c.panel;
  const [next] = f.deadlines;
  // Οι δύο μετά την επόμενη, σε άλλη ημέρα: δύο προθεσμίες της ίδιας ημέρας δεν είναι «μετά».
  const later = next ? f.deadlines.filter(d => d.o.date > next.o.date).slice(0, 2) : [];
  const dec = f.rents[11];
  return (
    <figure className="hc-win" aria-label={p.figure}>
      <div className="hc-wbar" aria-hidden="true">
        <span className="hc-wmark"><BrandMark size={18} /></span>
        <span className="hc-crumb">{p.crumb}<Ico d={I.chev} size={12} /><b>{c.property.name}</b></span>
        <span className="hc-grow" />
        <span className="hc-search"><Ico d={I.search} size={14} />{p.search}<kbd>⌘K</kbd></span>
      </div>
      <div className="hc-wbody">
        <div className="hc-wside" aria-hidden="true">
          {([I.grid, I.building, I.cal, I.euro, I.doc] as const).map((d, i) => (
            <div key={p.nav[i]} className={i === 1 ? 'hc-it hc-on' : 'hc-it'}><Ico d={d} size={16} />{p.nav[i]}</div>
          ))}
          <div className="hc-sec">{p.props}</div>
          {[c.property.name, ...p.others].map((n, i) => <div key={n} className={i === 0 ? 'hc-pr hc-on' : 'hc-pr'}><i />{n}</div>)}
        </div>
        <div className="hc-wmain">
          <div className="hc-phead" aria-hidden="true">
            <span className="hc-thumb"><Ico d={I.building} size={22} /></span>
            <div className="hc-ptitle"><b>{c.property.name}</b><span><span className="hc-long">{c.property.facts}</span><span className="hc-short">{c.property.factsShort}</span></span></div>
            <span className="hc-grow" />
            <span className="hc-tabs">{p.tabs.map((t, i) => <span key={t} className={i === 0 ? 'hc-on' : undefined}>{t}</span>)}</span>
          </div>
          <div className="hc-kgrid">
            <div className="hc-k">
              <div className="hc-cap hc-cap-row"><span aria-hidden="true">{c.enfia(f.year)}</span><Link href={howHref} className="hc-how">{p.how}</Link></div>
              <div aria-hidden="true">
                <div className="hc-kn">{fe(f.enfia.annual)}</div>
                <SourceChips c={c} />
                <div className="hc-lines">
                  <div><span>{p.basic}</span><b>{fe(f.enfia.basic)}</b></div>
                  <div><span>{p.reduction(fpRate(f.enfia.reductionPct))}</span><b>−{fe(f.enfia.reductionAmount)}</b></div>
                  <div><span>{p.annual}</span><b>{fe(f.enfia.annual)}</b></div>
                </div>
              </div>
            </div>
            {next && (
              <div className="hc-k" aria-hidden="true">
                <div className="hc-cap">{c.next}</div>
                <div className="hc-kn">{grDate(next.o.date)}</div>
                <DeadlineChips c={c} o={next.o} />
                <div className="hc-ks">{c.deadlineTitle(next.o)}</div>
                <span className="hc-due"><i />{c.inDays(next.days)}</span>
                <div className="hc-dl">
                  {later.map(({ o }) => <div key={o.id}><span>{grDate(o.date)}</span><span>{c.deadlineTitle(o)}</span></div>)}
                </div>
              </div>
            )}
            <div className="hc-k" aria-hidden="true">
              <div className="hc-cap">{p.rent}</div>
              <div className="hc-kn">{fe(DEMO_PROPERTY.monthlyRent)}<small>{p.perMonth}</small></div>
              {/* Η πηγή του ενοικίου: η δήλωση μίσθωσης (lib/tax/aade.ts, AADE_DESTINATIONS.lease). */}
              <span className="hc-chips"><span className="hc-chip hc-chip-e9"><Ico d={I.file} size={12} />{c.chips.lease}</span></span>
              <div className="hc-ks">{p.collected(f.summary.year)} · {fe(f.summary.collected)}</div>
              <div className="hc-bars">
                {f.rents.map(r => (
                  <span key={r.month} className={r.paidDate.startsWith(String(f.summary.year)) ? undefined : 'hc-out'}>
                    <i style={{ height: `${Math.round(30 * r.amount / DEMO_PROPERTY.monthlyRent)}px` }} />{p.months[r.month - 1]}
                  </span>
                ))}
              </div>
              {dec && <div className="hc-legendk"><i />{p.decIn(grDate(dec.paidDate))}</div>}
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}

/** Το τηλέφωνο: πλαίσιο, νησίδα και οθόνη. */
export function Phone({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="hm-phone-wrap hm-phone-md" aria-label={label}>
      <div className="hm-phone">
        <div className="hm-phone-body" aria-hidden="true">
          <div className="hm-screen" data-nohy="">
            <div className="hm-status"><span>9:41</span><span className="hm-status-r"><i /><i /><i /><b /></span></div>
            <div className="hm-island" />
            {children}
          </div>
        </div>
      </div>
    </figure>
  );
}

/** Ο φάκελος που ανοίγει ο λογιστής: η κλεισμένη χρήση του παραδείγματος. */
export function AccountantScreen({ c }: { c: HomeCopy }) {
  const s = demoSummary(athensToday());
  const a = c.accountant;
  return (
    <>
      <div className="hm-appbar">
        <div className="hm-appbar-t">{a.title}</div>
        <div className="hm-appbar-s">{a.sub(s.year)}</div>
      </div>
      <div className="hm-sc-body">
        <div className="hm-card">
          <div className="hm-row"><span className="hm-grow hm-muted">{a.collected}</span><b>{fe(s.collected)}</b></div>
          <div className="hm-row hm-row-line"><span className="hm-grow hm-muted">{a.expenses}</span><b>{fe(s.expenses)}</b></div>
          <div className="hm-row hm-row-line"><span className="hm-grow hm-muted">{a.tax}</span><b>{fe(s.statement.incomeTax)}</b></div>
          <div className="hm-row hm-row-line"><span className="hm-grow hm-muted">{a.e2}</span><b>.xlsx</b></div>
        </div>
        <div className="hm-btn"><Ico d={I.link} size={15} />{a.copy}</div>
        <div className="hm-note">{a.valid}</div>
      </div>
    </>
  );
}

/** Ο σύνδεσμος της μεθοδολογίας στη γλώσσα της σελίδας. */
export const methodHref = (c: HomeCopy) => (c.locale === 'en' ? c.proof.link[0] : localHref('el', c.proof.link[0]));
