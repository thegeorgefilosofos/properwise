'use client';

// ═══════════════════════════════════════════════════════════════════════════
// «ΜΠΗΚΕ ΤΟ ΕΝΟΙΚΙΟ» — ΑΠΟ ΤΗΝ ΚΑΡΤΑ ΠΟΥ ΤΟ ΛΕΕΙ, ΟΧΙ ΤΡΕΙΣ ΟΘΟΝΕΣ ΠΙΟ ΠΕΡΑ.
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΙΣΧΥΕ. Η κορυφή της Επισκόπησης έλεγε «Μου χρωστάνε 700,00€ · 1
// εκκρεμότητα, η παλαιότερη 12 ημέρες πίσω». Ο ιδιοκτήτης που μόλις είδε το
// έμβασμα στο κινητό του άνοιγε τον Ενοικιαστή, μετά τον φάκελο της μίσθωσης,
// έψαχνε τη δόση μέσα στη λίστα, πατούσε «Επιβεβαίωση είσπραξης» και μετά
// «Καταχώρηση». Τέσσερα πατήματα και μια αναζήτηση, για μια γραμμή που η κάρτα
// ΕΙΧΕ ΗΔΗ βρει και μετρήσει — και η μόνη ενέργεια που πρόσφερε ήταν να τον
// στείλει να την ξαναβρεί.
//
// ΤΟ ΠΑΡΑΘΥΡΟ ΑΝΟΙΓΕΙ ΑΠΟΦΑΣΙΣΜΕΝΟ. Η αρχαιότερη ληξιπρόθεσμη δόση είναι ήδη
// επιλεγμένη, η ημερομηνία είναι σήμερα και ο τρόπος έρχεται από τη μίσθωση.
// Στη συνηθισμένη περίπτωση μένουν δύο πατήματα: άνοιγμα και καταχώρηση.
//
// ΚΑΙ ΟΤΑΝ ΗΡΘΑΝ ΟΛΕΣ ΜΑΖΙ, ΓΡΑΦΟΝΤΑΙ ΟΛΕΣ ΜΑΖΙ. Ο μισθωτής που καθυστέρησε
// δύο μήνες δεν πληρώνει δύο φορές: κάνει ΜΙΑ κατάθεση. Το «Ολες» τις επιλέγει
// με ένα πάτημα και το κουμπί λέει τι θα γράψει — «Καταχώρηση 3 δόσεων ·
// 1.350,00€» — γιατί το άθροισμα είναι αυτό που θα εμφανιστεί στα βιβλία.
//
// Η ΠΡΟΕΠΙΛΟΓΗ ΟΜΩΣ ΔΕΝ ΕΓΙΝΕ «ΟΛΕΣ» ΚΑΙ ΕΙΝΑΙ Η ΠΙΟ ΣΗΜΑΝΤΙΚΗ ΑΠΟΦΑΣΗ ΕΔΩ.
// Θα έκανε το συνηθισμένο πάτημα να γράφει ως εισπραγμένα ενοίκια που ΔΕΝ
// ήρθαν· ο ιδιοκτήτης θα σταματούσε να τα ζητά και θα το ανακάλυπτε μήνες μετά.
//
// ── ΤΡΙΑ ΠΡΑΓΜΑΤΑ ΠΟΥ ΔΕΝ ΣΥΝΤΟΜΕΥΟΥΝ ────────────────────────────────────
//
// Ο ΤΡΟΠΟΣ ΕΙΣΠΡΑΞΗΣ ΡΩΤΙΕΤΑΙ, ΓΙΑΤΙ ΘΑ ΑΛΛΑΞΕΙ ΤΟΝ ΦΟΡΟ. Από 1.7.2027
// (ν. 5222/2025) η τεκμαρτή έκπτωση 5% θα προϋποθέτει είσπραξη με τραπεζικό ή
// ηλεκτρονικό μέσο. Μια σιωπηλή προεπιλογή «Τραπεζική κατάθεση» θα ήταν η
// ΚΕΡΔΟΦΟΡΑ εκδοχή: μικρότερος φόρος, χωρίς να το ξέρει ο ιδιοκτήτης. Εδώ η
// προεπιλογή έρχεται από αυτό που ο ίδιος δήλωσε στη μίσθωση, φαίνεται και
// αλλάζει με ένα πάτημα.
//
// Η ΗΜΕΡΟΜΗΝΙΑ ΕΙΣΠΡΑΞΗΣ ΓΡΑΦΕΤΑΙ, ΓΙΑΤΙ ΓΕΝΝΑ ΤΙΣ ΗΜΕΡΕΣ ΚΑΘΥΣΤΕΡΗΣΗΣ. Ο
// υπολογισμός ζει στο στρώμα δεδομένων (lib/data/rent.ts), μία φορά και ο
// αριθμός μπαίνει σε βεβαίωση και σε αναφορά προς λογιστή.
//
// ΤΟ ΠΟΣΟ ΔΕΝ ΕΠΕΞΕΡΓΑΖΕΤΑΙ ΕΔΩ. Αυτή η διαδρομή είναι για την κανονική
// περίπτωση: ήρθε το αναμενόμενο ενοίκιο. Μερική πληρωμή ή διαφορετικό ποσό
// είναι αλλαγή της ίδιας της δόσης και γίνεται εκεί όπου ζει — στον
// Ενοικιαστή. Το υποσέλιδο το λέει, ώστε να μην καταχωρηθεί λάθος ποσό επειδή
// ήταν πιο εύκολο.
// ═══════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { track, PRODUCT_EVENTS } from '@/lib/analytics/events';
import type { SupabaseClient } from '@supabase/supabase-js';
import { T, TT, Modal, Btn, InfoBanner, fieldRow, fe, fd } from '@/components/Theme';
import { CustomSelect, DatePicker, NumberInput } from './UIComponents';
import { partialRent } from '@/lib/rent/partial';
import { PAY_METHODS, type PayMethod } from './TabTenantTypes';
import { recordRentPaid } from './rentPaid';
import { leaseMethod } from '@/lib/home/rentTap';
import { saved } from '@/components/dbWrite';
import { notifyOk, notifyError } from '@/components/Toast';
import type { CashLine } from '@/lib/home/cash';
import { pickedLines, recordLabel, receiptNote, receiptTotal } from '@/lib/home/rentReceipt';
import { hy } from '@/components/Hyphen';
import { FIRST_MONTH_BANK_RECEIPT, FIRST_YEAR_BANK_RECEIPT } from '@/lib/billing/greekTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { fpRate, grDateOf } from '@/lib/core/format';
import { useAppEn } from '@/lib/i18n/appEn';
import { useLocale } from '@/lib/i18n/useLocale';

/** Οι γραμμές που μπορούν να εισπραχθούν από εδώ: όσες ξέρουν τη δόση τους. */
export function receivableLines(lines: readonly CashLine[]): CashLine[] {
  return lines.filter(l => l.rent !== null);
}

export default function RentReceived({
  onClose, lines, supabase, propertyId, tenantId, leaseViaBank, today, onSaved,
}: {
  onClose: () => void;
  /** Οι ληξιπρόθεσμες γραμμές ενοικίου, ήδη σε σειρά πίεσης (αρχαιότερη πρώτη). */
  lines: CashLine[];
  supabase: SupabaseClient;
  /** Το ακίνητο της οθόνης. `null` όταν οι δόσεις έρχονται από πολλά και το λέει η καθεμιά. */
  propertyId: string | null;
  /** Η τρέχουσα μίσθωση· κλείνει και την υπενθύμιση του ημερολογίου. */
  tenantId: string | null;
  /** `tenants.e_payment`: τι συμφωνήθηκε. Δίνει την προεπιλογή, όχι την απάντηση. */
  leaseViaBank: boolean;
  /** Σήμερα σε ελληνική ώρα. Ίδιο ημερολόγιο με τον μετρητή της κάρτας. */
  today: string;
  onSaved: () => void;
}) {
  const openLines = receivableLines(lines);
  // ΤΟ ΣΥΝΟΛΟ ΕΙΝΑΙ ΑΔΕΙΟ ΚΑΙ ΣΗΜΑΙΝΕΙ «Η ΑΡΧΑΙΟΤΕΡΗ». Η επιλογή δεν γεννιέται
  // σε useEffect: όσο δεν έχει αγγίξει τίποτα ο χρήστης, ισχύει η αρχαιότερη —
  // και αν αυτή εισπραχθεί, η επόμενη παίρνει τη θέση της μόνη της. Ενα
  // useEffect εδώ θα κρατούσε επιλεγμένη μια δόση που δεν υπάρχει.
  const [touched, setTouched] = useState<Set<string> | null>(null);
  const [paidDate, setPaidDate] = useState(today);
  const [method, setMethod] = useState<PayMethod>(leaseMethod(leaseViaBank));
  const [busy, setBusy] = useState(false);
  // ΜΕΡΙΚΗ ΣΤΗ ΘΕΣΗ ΤΗΣ: το ποσό αλλάζει εδώ, χωρίς παράκαμψη στους Ενοικιαστές.
  const [partialOn, setPartialOn] = useState(false);
  const [partialAmt, setPartialAmt] = useState('');
  // Τα αγγλικά του παραθύρου, ή `null` στα ελληνικά. Στα αγγλικά το παράθυρο
  // περιμένει το λεξικό του (λίγα χιλιοστά) αντί να δείξει ένα καρέ ελληνικά.
  const E = useAppEn('tenants');
  const W = E?.received;
  const X = useAppEn('errors');
  /** Γραφή στη βάση με το σφάλμα στη γλώσσα της οθόνης. */
  const sv = (el: string, k: string, q: Parameters<typeof saved>[1]) => saved(el, q, X && E ? (e: unknown) => X.failed(E.err[k] ?? el, e) : undefined);
  const waitEn = useLocale() === 'en' && !W;

  const ids = new Set(openLines.map(l => l.rent?.id ?? ''));
  const chosen = touched
    ? new Set([...touched].filter(id => ids.has(id)))
    : new Set(openLines[0]?.rent?.id ? [openLines[0].rent.id] : []);

  // Χωρίς εισπράξιμη γραμμή δεν υπάρχει παράθυρο. Ο καλών δεν το προσαρτά ποτέ
  // άδειο· ο φρουρός είναι εδώ ώστε ο τύπος να το εγγυάται και όχι η σύμβαση.
  if (!openLines[0]?.rent || waitEn) return null;

  const selected = pickedLines(
    openLines.map(l => ({ id: l.rent?.id ?? '', amount: l.amount, line: l })), chosen,
  ).map(x => x.line);
  const allOn = chosen.size === openLines.length && openLines.length > 1;

  const toggle = (id: string) => setTouched(prev => {
    const next = new Set(prev ?? chosen);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  // Μερική μόνο σε μία δόση: με πολλές, το ποσό δεν λέει σε ποια ανήκει.
  const partialFor = partialOn && selected.length === 1 ? selected[0] : null;
  const partial = partialFor ? partialRent(partialFor.amount, partialAmt) : null;
  const partialBad = !!partialFor && !!partialAmt.trim() && !partial?.ok;

  const record = async () => {
    if (!selected.length) return;
    if (partialFor && !partial?.ok) { notifyError(W ? W.partialBad : 'Ποσό μικρότερο από τη δόση.'); return; }
    setBusy(true);
    // ΜΙΑ ΑΠΟΤΥΧΙΑ ΔΕΝ ΑΚΥΡΩΝΕΙ ΤΙΣ ΥΠΟΛΟΙΠΕΣ ΚΑΙ ΔΕΝ ΚΡΥΒΕΤΑΙ. Ο βρόχος
    // προχωρά ως το τέλος και ο απολογισμός λέει πόσες μπήκαν: μια πρόωρη έξοδος
    // θα άφηνε τον ιδιοκτήτη να νομίζει ότι δεν μπήκε καμία, ενώ οι μισές μπήκαν.
    let done = 0;
    for (const l of selected) {
      const ref = l.rent;
      if (!ref) continue;
      // Η ΓΡΑΜΜΗ ΕΧΕΙ ΤΟΝ ΛΟΓΟ ΓΙΑ ΤΟ ΠΟΥ ΑΝΗΚΕΙ. Οταν έρχεται από ΕΝΑ ακίνητο,
      // δεν κουβαλά τίποτα και ισχύουν τα δεδομένα της οθόνης· από το
      // Χαρτοφυλάκιο, κάθε δόση ξέρει το δικό της ακίνητο και τη δική της μίσθωση.
      // Η είσπραξη και η υπενθύμιση του ημερολογίου γράφονται μαζί, από το ίδιο
      // σημείο με το «Πληρώθηκε» της αρχικής (rentPaid.ts).
      const ok = await sv('Η είσπραξη δεν καταχωρήθηκε','receiptNotRecorded',
        recordRentPaid(supabase, {
          id: ref.id, due: l.due, year: ref.year, month: ref.month,
          propertyId: ref.propertyId ?? propertyId, tenantId: ref.tenantId ?? tenantId,
        }, paidDate, method, partial?.ok && l === partialFor ? { amount: partial.amount, notes: partial.note } : undefined));
      if (!ok) continue;
      done++;
    }
    setBusy(false);
    const note = W ? W.note(done, selected.length) : receiptNote(done, selected.length);
    if (done === 0) { notifyError(note); return; }
    onClose();
    // Πρώτο ενοίκιο καταχωρημένο: το προϊόν έπαψε να είναι άδειο βιβλίο.
    // Μετριέται το ΠΛΗΘΟΣ των δόσεων, ποτέ τα ποσά τους.
    if (done > 0) void track(supabase, PRODUCT_EVENTS.rent_recorded, { count: done });
    onSaved();
    if (done === selected.length) notifyOk(note); else notifyError(note);
  };

  /**
   * ΤΟ ΚΟΙΝΟ ΚΟΜΜΑΤΙ ΛΕΓΕΤΑΙ ΜΙΑ ΦΟΡΑ, ΠΑΝΩ ΑΠΟ ΤΗ ΛΙΣΤΑ.
   *
   * ΜΕΤΡΗΜΕΝΟ ΣΕ Galaxy A, 360×800, με έξι ανοιχτές δόσεις από το Χαρτοφυλάκιο:
   * κάθε γραμμή έγραφε «Ακίνητο 1 · Ενοίκιο Ιανουαρίου 2026». Το «Ενοίκιο
   * Ιανουαρίου 2026» δεν χωρούσε στην ίδια σειρά με το όνομα, οπότε κάθε γραμμή
   * έπιανε δύο σειρές και το παράθυρο έδειχνε τεσσερισήμισι δόσεις αντί για έξι.
   * Και οι έξι έλεγαν ΤΟ ΙΔΙΟ πράγμα: ο μήνας είναι ένας.
   *
   * Ο ΚΑΝΟΝΑΣ ΕΙΝΑΙ ΑΥΣΤΗΡΟΣ, ΓΙΑΤΙ ΤΟ ΛΑΘΟΣ ΘΑ ΗΤΑΝ ΣΟΒΑΡΟ. Κόβεται μόνο
   * ΟΛΟΚΛΗΡΟ τελευταίο κομμάτι, χωρισμένο με «·», μόνο όταν το έχουν ΟΛΕΣ οι
   * γραμμές ίδιο. Δύο δόσεις διαφορετικού μήνα κρατούν τον μήνα τους: μια οθόνη
   * είσπραξης που κρύβει ποιον μήνα εισπράττεις είναι χειρότερη από μια οθόνη
   * που το γράφει έξι φορές.
   */
  const SEP = ' · ';
  /** Η γραμμή στη γλώσσα της οθόνης: στα αγγλικά ο μήνας βγαίνει από τη δόση, όχι από το ελληνικό κείμενο. */
  const textOf = (l: CashLine) => {
    if (!W) return l.label;
    const parts = l.label.split(SEP);
    const tail = W.line(l.rent?.year, l.rent?.month);
    return parts.length > 1 ? [...parts.slice(0, -1), tail].join(SEP) : tail;
  };
  const commonTail = (() => {
    if (openLines.length < 2) return '';
    const parts = openLines.map(l => textOf(l).split(SEP));
    const first = parts[0];
    if (first.length < 2) return '';
    let n = 0;
    while (n < first.length - 1 && parts.every(p => p.length > n + 1 && p[p.length - 1 - n] === first[first.length - 1 - n])) n++;
    return n ? first.slice(first.length - n).join(SEP) : '';
  })();
  const rowLabel = (l: CashLine) =>
    commonTail && textOf(l).endsWith(SEP + commonTail)
      ? textOf(l).slice(0, -(SEP.length + commonTail.length))
      : textOf(l);

  const lateNote = (l: CashLine) =>
    l.daysLeft != null && l.daysLeft < 0
      ? (W ? W.late(Math.abs(l.daysLeft)) : `${Math.abs(l.daysLeft)} ${Math.abs(l.daysLeft) === 1 ? 'ημέρα' : 'ημέρες'} πίσω`)
      : '';

  return (
    <Modal open onClose={() => { if (!busy) onClose(); }} size="sm"
      title={W ? W.title(openLines.length) : openLines.length === 1 ? 'Είσπραξη ενοικίου' : 'Είσπραξη ενοικίων'}
      footer={<>
        <Btn variant="ghost" onClick={busy ? undefined : onClose}>{W ? W.cancel : 'Ακύρωση'}</Btn>
        <Btn variant="primary" className="rr-cta" onClick={record} disabled={busy || !selected.length}>
          {busy ? (W ? W.recording : 'Καταχώρηση…') : W
            ? W.recordLabel(selected.length, fe(partial?.ok ? partial.amount : receiptTotal(selected.map(l => ({ id: l.rent?.id ?? '', amount: l.amount })))))
            : recordLabel(selected.map(l => ({ id: l.rent?.id ?? '', amount: partial?.ok && l === partialFor ? partial.amount : l.amount })))}
        </Btn>
      </>}>

      {/* ΜΙΑ ΔΟΣΗ: ΤΙΠΟΤΑ ΝΑ ΔΙΑΛΕΞΕΙ. Η λίστα με ένα στοιχείο ζητά επιλογή που
          δεν υπάρχει· εδώ γίνεται δήλωση του τι πρόκειται να καταχωρηθεί. */}
      {openLines.length === 1 ? (
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: T.sp.md, flexWrap: 'wrap' }}>
          <div>
            <div style={{ ...TT.body, fontWeight: 700 }}>{textOf(openLines[0])}</div>
            <div style={{ ...TT.caption, marginTop: 2 }}>
              {[openLines[0].due ? (W ? W.due(fd(openLines[0].due)) : `Προθεσμία ${fd(openLines[0].due)}`) : '', lateNote(openLines[0])].filter(Boolean).join(' · ')}
            </div>
          </div>
          <div style={{ ...TT.kpi }}>{fe(openLines[0].amount)}</div>
        </div>
      ) : (
        <>
        {/* «ΟΛΑ ΗΡΘΑΝ, ΟΠΩΣ ΚΑΘΕ ΜΗΝΑ» — ΕΝΑ ΠΑΤΗΜΑ. Ο μισθωτής που καθυστέρησε
            δύο μήνες κάνει ΜΙΑ κατάθεση και ως τώρα η οθόνη ζητούσε άνοιγμα,
            καταχώρηση, ξανά άνοιγμα, ξανά καταχώρηση. Η προεπιλογή όμως ΔΕΝ
            άλλαξε: «όλες» σημαίνει «πληρώθηκα» και μια σιωπηλή προεπιλογή θα
            έγραφε ως εισπραγμένα ενοίκια που δεν ήρθαν. */}
        {/* ΣΤΟ ΣΤΕΝΟ ΤΟ ΚΟΥΜΠΙ ΚΑΤΕΒΑΙΝΕΙ (21/10/2026). Στα 320 το «Επιλογή όλων (6)»
            άφηνε στον μήνα 90 εικονοστοιχεία και το «ΕΝΟΙΚΙΟ ΙΑΝΟΥΑΡΙΟΥ 2026»
            έβγαινε μία λέξη ανά γραμμή. Οταν δεν χωρούν δίπλα δίπλα, το κουμπί
            πάει στη δική του σειρά. */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: T.sp.md }}>
          {/* Ο μήνας που εισπράττεται, μία φορά. Οταν οι δόσεις είναι από
              διαφορετικούς μήνες δεν υπάρχει κοινό κομμάτι και η θέση μένει
              κενή· τότε ο μήνας ζει μέσα σε κάθε γραμμή, όπου ανήκει. */}
          <span style={{ ...TT.label, minWidth: 0 }}>{commonTail}</span>
          {/* Ενέργεια επιλογής, όχι φίλτρο: το σκέτο «Όλες» δίπλα στον μήνα
              διαβαζόταν ως «δείξε όλες». */}
          <Btn variant="ghost" className="rr-nowrap" onClick={() => setTouched(allOn ? new Set() : new Set(openLines.map(l => l.rent?.id ?? '')))}>
            {W ? (allOn ? W.clearAll : W.selectAll(openLines.length)) : allOn ? 'Αποεπιλογή όλων' : `Επιλογή όλων (${openLines.length})`}
          </Btn>
        </div>
        <div role="group" aria-label={W ? W.group : 'Δόσεις προς είσπραξη'} style={{ display: 'flex', flexDirection: 'column', gap: T.sp.sm }}>
          {openLines.map(l => {
            const on = chosen.has(l.rent?.id ?? '');
            return (
              <button key={l.rent?.id} type="button" role="checkbox" aria-checked={on}
                onClick={() => toggle(l.rent?.id ?? '')}
                style={{
                  display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: T.sp.md,
                  minHeight: T.h.lg, padding: '10px 14px', textAlign: 'left',
                  borderRadius: T.radius.inner, cursor: 'pointer',
                  background: on ? 'var(--accent-soft)' : 'transparent',
                  border: `1px solid ${on ? 'var(--accent)' : 'var(--border-subtle)'}`,
                  fontFamily: T.font.sans,
                }}>
                <span style={{ minWidth: 0 }}>
                  <span style={{ ...TT.body, fontWeight: on ? 700 : 400, display: 'block' }}>{rowLabel(l)}</span>
                  <span style={{ ...TT.caption, display: 'block', marginTop: 2 }}>{lateNote(l)}</span>
                </span>
                <span style={{ fontFamily: T.font.num, fontSize: 'var(--fs-base)', fontWeight: 700,
                               fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)',
                               whiteSpace: 'nowrap' }}>{fe(l.amount)}</span>
              </button>
            );
          })}
        </div>
        </>
      )}

      {/* ΤΑ ΔΥΟ ΠΕΔΙΑ ΜΟΙΡΑΖΟΝΤΑΙ ΤΟ ΠΛΑΤΟΣ, δεν κόβονται σε σταθερή στήλη. Με
          `formGrid` το πεδίο έμενε στα 210 εικονοστοιχεία και άφηνε τη μισή
          γραμμή κενή σε κινητό — μετρήθηκε σε Pixel 7. */}
      {/* ΣΤΑ 200 ΚΑΙ ΟΧΙ ΣΤΑ 160. Στο παράθυρο των 440 τα δύο πεδία χωρούσαν
          δίπλα δίπλα και ο τρόπος έγραφε «Τραπεζική κατά…». Με βάση 200 δεν
          χωρούν και στοιβάζονται, το καθένα σε όλο το πλάτος.

          ΚΑΙ ΣΤΟ ΤΗΛΕΦΩΝΟ ΤΑ ΚΟΥΜΠΙΑ ΣΕ ΔΙΚΗ ΤΟΥΣ ΣΕΙΡΑ ΤΟ ΚΑΘΕΝΑ. Στο μισό
          πλάτος το «Καταχώρηση · 400,00€» έσπαγε σε δύο γραμμές.

          09/11/2026: Ο ΚΑΝΟΝΑΣ ΗΤΑΝ ΝΕΚΡΟΣ. Η `.act-row` έγινε flex στις 29/10
          (globals.css) και το `grid-template-columns` δεν έπιανε πια: στα 360
          τα δύο κουμπιά έμεναν δίπλα δίπλα στα 135 εικονοστοιχεία και το
          «Καταχώρηση · 400,00€» (με nowrap) έβγαινε έξω από το κουμπί του,
          κολλητά στις άκρες· το «Καταχώρηση 6 δόσεων · 3.150,00€» ούτε στα 390.
          Τώρα κάθε κουμπί παίρνει όλη τη σειρά με `flex-basis`. */}
      {/* ── ΜΕΡΙΚΗ ΠΛΗΡΩΜΗ, ΕΔΩ ─────────────────────────────────────────────
          Το «Μερική» ανοίγει το ποσό της δόσης για αλλαγή. Το υπόλοιπο γράφεται
          στη σημείωση της δόσης (lib/rent/partial.ts). Με πολλές δόσεις
          επιλεγμένες δεν προσφέρεται: το ποσό δεν θα ήξερε σε ποια ανήκει. */}
      <div style={{ display: 'grid', gap: T.sp.sm }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, ...TT.body, cursor: selected.length === 1 ? 'pointer' : 'default', color: selected.length === 1 ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
          <input type="checkbox" checked={partialOn && selected.length === 1} disabled={selected.length !== 1}
            onChange={ev => { const v = ev.target.checked; setPartialOn(v); if (v && selected[0] && !partialAmt) setPartialAmt(String(selected[0].amount).replace('.', ',')); }}
            style={{ width: 18, height: 18, accentColor: 'var(--accent)' }} />
          {W ? W.partial : 'Μερική'}
        </label>
        {selected.length > 1 && partialOn && <span style={{ ...TT.caption }}>{W ? W.partialOne : 'Η μερική πληρωμή αφορά μία δόση τη φορά.'}</span>}
        {partialFor && (
          <>
            <NumberInput label={W ? W.partialAmount : 'Ποσό που εισπράχθηκε'} value={partialAmt} onChange={setPartialAmt} suffix="€" min={0} />
            {partial?.ok && <span style={{ ...TT.caption }}>{W ? W.partialLeft(fe(partial.remaining)) : `Υπόλοιπο ${fe(partial.remaining)}: μένει γραμμένο στη δόση.`}</span>}
            {partialBad && <span role="alert" style={{ ...TT.caption, color: 'var(--negative)' }}>{W ? W.partialBad : 'Ποσό μικρότερο από τη δόση.'}</span>}
          </>
        )}
      </div>
      <style>{`@media (max-width: 480px) { .act-row:has(.rr-cta) > * { flex: 1 1 100%; } } .rr-cta, .rr-nowrap { white-space: nowrap; }`}</style>
      <div {...fieldRow(200)}>
        <DatePicker label={W ? W.date : 'Ημερομηνία είσπραξης'} placeholder={E ? E.choose : undefined} value={paidDate} onChange={setPaidDate} />
        <CustomSelect label={W ? W.method : 'Τρόπος είσπραξης'} value={method} onChange={v => setMethod(v as PayMethod)}
          options={PAY_METHODS.map((m, i) => ({ value: m, label: E ? (E.payMethods[i] ?? m) : m }))} />
      </div>

      {/* ΛΕΓΕΤΑΙ ΜΟΝΟ ΟΤΑΝ ΑΛΛΑΖΕΙ ΚΑΤΙ. Η αντίστροφη πρόταση («με τραπεζική
          κατάθεση διατηρείται η έκπτωση») θα εμφανιζόταν σε κάθε άνοιγμα και θα
          έπαυε να διαβάζεται — μαζί με αυτήν εδώ. */}
      {/* ΤΡΕΙΣ ΓΡΑΜΜΕΣ ΜΕ ΡΙΓΜΕΝΗ ΔΕΞΙΑ ΑΚΡΗ. Το παράθυρο είναι `sm`, δηλαδή 440
          εικονοστοιχεία· μετά το γέμισμα του παραθύρου, το γέμισμα του πλαισίου
          και την κουκκίδα, στο κείμενο μένουν 344. Οι 153 χαρακτήρες πιάνουν
          τρεις γραμμές εκεί μέσα. Το `po-just` κλείνει τη δεξιά άκρη — μπαίνει
          στο κείμενο μέσω του `className` του InfoBanner, όχι στο πλαίσιο — και
          το `hy()` δίνει τα σημεία τομής ώστε η στοίχιση να κλείνει τα κενά
          αντί να τα τεντώνει. */}
      {method === 'Μετρητά' && (
        <InfoBanner tone="warning" className="po-just">
          {W ? W.cashWarning(grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT), fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)) : hy(<>{`Από ${grDateOf(FIRST_YEAR_BANK_RECEIPT, FIRST_MONTH_BANK_RECEIPT)} (ν. 5222/2025) η τεκμαρτή έκπτωση ${fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100)} θα προϋποθέτει είσπραξη μέσω τραπεζικού ή ηλεκτρονικού μέσου· με μετρητά θα χάνεται. Για εισπράξεις έως τότε η έκπτωση ισχύει κανονικά.`}</>)}
        </InfoBanner>
      )}
    </Modal>
  );
}
