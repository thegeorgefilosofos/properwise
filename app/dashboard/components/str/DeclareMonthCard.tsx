'use client';
// ═══════════════════════════════════════════════════════════════════════════
// «ΔΗΛΩΣΕΙΣ ΤΟΥ ΜΗΝΑ» ΣΤΗΝ ΑΡΧΙΚΗ ΤΟΥ ΒΡΑΧΥΧΡΟΝΙΟΥ ΑΚΙΝΗΤΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Οι διαμονές που θέλουν Δήλωση Βραχυχρόνιας Διαμονής, με την προθεσμία τους,
// και το τέλος ανθεκτικότητας του προηγούμενου μήνα. Η λίστα βγαίνει από το
// lib/stays/declareMonth.ts· κανένα ποσό ή ημερομηνία δεν γράφεται εδώ.
//
// Δύο ενέργειες: «Εισαγωγή CSV Airbnb» (Airbnb ή Booking.com, ανοίγει κατευθείαν
// το παράθυρο αρχείων) και «Σήμανση ως υποβληθείσες» (σημειώνει δηλωμένες όσες
// φαίνονται). Τα ονόματα ακολουθούν το docs/org/fonitiko-yfos.md (10/12/2026). Το
// «Άνοιγμα myAADE» πάει στην πύλη της δήλωσης (lib/tax/aade.ts).
//
// ΟΧΙ ΚΥΡΙΟ ΚΟΥΜΠΙ: το μόνο κύριο της αρχικής είναι το βήμα του «Η χρονιά σου».
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useMemo, useRef, useState } from 'react';
import { Upload, Check, ExternalLink } from 'lucide-react';
import { T, TT, Btn, fe, fd } from '@/components/Theme';
import { notifyError } from '@/components/Toast';
import { createClient } from '@/lib/supabase/client';
import { useLoad } from '@/app/hooks/useLoad';
import * as stayStore from '@/lib/data/stays';
import { markDeclared } from '@/lib/data/strImport';
import { declareMonth, type DeclStay } from '@/lib/stays/declareMonth';
import { declareCardShows } from '@/lib/home/onePlace';
import { isHouseType } from '@/lib/tax/shortTermTax';
import { AADE_DESTINATIONS } from '@/lib/tax/aade';
import { athensToday } from '@/lib/core/time';
import { monthGen } from '@/lib/core/months';
import dynamic from 'next/dynamic';
import { useAppEn } from '@/lib/i18n/appEn';
import type { Property } from '../shell/model';

// Το παράθυρο της εισαγωγής κατεβαίνει όταν διαλεχτεί αρχείο, όχι με την αρχική.
const StayCsvImport = dynamic(() => import('./StayCsvImport'), { ssr: false });

const SHOWN = 4;
const dm = (iso: string) => fd(iso).slice(0, 5);

export default function DeclareMonthCard({ prop, properties, userId, shownAbove = [], onImported }: { prop: Property; properties: Property[]; userId: string; shownAbove?: readonly string[]; /** Μετά την εισαγωγή: η Επισκόπηση ξαναδιαβάζει έσοδα και φόρο. */ onImported?: () => void }) {
  const supabase = createClient();
  const E = useAppEn('overview')?.declare;
  const pickRef = useRef<HTMLInputElement>(null);
  const [stays, setStays] = useState<DeclStay[] | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await stayStore.ofPropertyWithError<DeclStay>(supabase, prop.id, 'id,check_in,check_out,declared_at', userId);
    setStays(r.error ? null : r.rows);
  }, [supabase, prop.id, userId]);
  const reload = useLoad(load);

  const today = athensToday();
  const m = useMemo(() => declareMonth(stays ?? [], today, { sqm: prop.sqm, isHouse: isHouseType(prop.prop_type) }), [stays, today, prop.sqm, prop.prop_type]);
  const ids = m.groups.flatMap(g => g.stays.map(s => s.id));
  // Οσα έγραψαν ήδη το «Σήμερα» ή η ατζέντα δεν ξαναγράφονται εδώ (lib/home/onePlace.ts).
  const above = shownAbove.join('|');
  const show = useMemo(() => declareCardShows(m, new Set(above ? above.split('|') : [])), [m, above]);
  const late = show.late ? m.groups.filter(g => g.overdue) : [];
  const blocks = [
    ...(late.length ? [{ key: 'late', overdue: true, deadline: late[late.length - 1].deadline, stays: late.flatMap(g => g.stays).reverse() }] : []),
    ...m.groups.filter(g => !g.overdue && show.groups.includes(g.deadline)).map(g => ({ key: g.deadline, ...g })),
  ];
  const portal = AADE_DESTINATIONS['str-declaration'];

  const declared = async () => {
    if (busy || !ids.length) return;
    setBusy(true);
    const { error } = await markDeclared(supabase, ids, new Date().toISOString());
    setBusy(false);
    if (error) { notifyError(E ? E.notMarked : 'Η σήμανση δεν αποθηκεύτηκε. Δοκίμασε ξανά.'); return; }
    void reload({ immediate: true });
  };

  return (
    // Ληγμένη δήλωση: ο τόνος σε λεπτή ράβδο αριστερά, όπως η ειδοποίηση ΑΜΑ
    // (σχέδιο 5), όχι σε βαμμένη κάρτα.
    <section className="card str-declare" aria-labelledby="str-declare-title"
      style={{ display: 'grid', gap: T.sp.md, boxShadow: late.length ? 'inset 3px 0 0 var(--negative)' : undefined }}>
      <h2 id="str-declare-title" style={{ ...TT.h2, margin: 0 }}>{E ? E.title : 'Δηλώσεις του μήνα'}</h2>

      {stays == null ? null : m.count === 0 && !m.levy ? (
        <p style={{ ...TT.bodySm, margin: 0, color: 'var(--text-tertiary)' }}>{E ? E.none : 'Καμία διαμονή δεν περιμένει δήλωση.'}</p>
      ) : (
        <>
          {/* ΟΙ ΛΗΓΜΕΝΕΣ ΣΕ ΜΙΑ ΟΜΑΔΑ. Με μια χρονιά αδήλωτη η κάρτα έπιανε δέκα
              ομάδες και τρεις οθόνες· η πιο πρόσφατη προθεσμία λέει αρκετά. */}
          {blocks.map(b => (
            <div key={b.key} style={{ display: 'grid', gap: T.sp.xs }}>
              <div style={{ ...TT.bodySm, fontWeight: 600, color: b.overdue ? 'var(--negative)' : 'var(--text-primary)' }}>
                {E ? E.stay(b.overdue, fd(b.deadline)) : <>Δήλωση διαμονής{'\u00a0·\u00a0'}{b.overdue ? 'έληξε' : 'έως'} {fd(b.deadline)}</>}
              </div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '2px 16px', ...TT.bodySm, fontVariantNumeric: 'tabular-nums' }}>
                {b.stays.slice(0, SHOWN).map(s => (
                  <li key={s.id}>{dm(s.check_in!)} – {dm(s.check_out!)}</li>
                ))}
                {b.stays.length > SHOWN && <li style={{ color: 'var(--text-tertiary)' }}>{E ? E.more(b.stays.length - SHOWN) : `και ${b.stays.length - SHOWN} ακόμη`}</li>}
              </ul>
            </div>
          ))}
          {m.levy && show.levy && (
            // Ως 480 πλάτος: στον υπολογιστή το ποσό έφευγε στην άλλη άκρη της
            // κάρτας, μακριά από την ετικέτα του (όπως η ανάλυση των Τιμών, #706).
            <div className="str-levy" style={{ ...TT.bodySm, display: 'flex', justifyContent: 'space-between', gap: T.sp.md, flexWrap: 'wrap', fontVariantNumeric: 'tabular-nums', maxWidth: 480, paddingTop: T.sp.sm, borderTop: '1px solid var(--border-subtle)' }}>
              <span>{E ? E.levy(m.levy.month0, m.levy.nights) : <>Τέλος ανθεκτικότητας {monthGen(m.levy.month0)}{'\u00a0·\u00a0'}{m.levy.nights} {m.levy.nights === 1 ? 'νύχτα' : 'νύχτες'}</>}</span>
              <span><strong>{fe(m.levy.amount)}</strong>{'\u00a0·\u00a0'}{E ? E.until(fd(m.levy.deadline)) : `έως ${fd(m.levy.deadline)}`}</span>
            </div>
          )}
        </>
      )}

      <input ref={pickRef} type="file" accept=".csv,text/csv" hidden aria-label={E ? E.fileLabel : 'Αρχείο κρατήσεων από Airbnb ή Booking.com'}
        onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setFile(f); }} />
      {/* ΕΝΑ ΚΟΥΜΠΙ ΚΑΙ ΜΙΑ ΓΡΑΜΜΗ ΚΕΙΜΕΝΟΥ (αξιολόγηση PR 746): η εισαγωγή είναι η
          ενέργεια· η σήμανση και η πύλη ακολουθούν από κάτω, στην ίδια αριστερή άκρη. */}
      <div style={{ display: 'grid', gap: T.sp.sm, justifyItems: 'start' }}>
        {/* `act-row`: στο τηλέφωνο η ενέργεια πιάνει όλο το πλάτος της κάρτας
            (νοικοκύρεμα, 21/12/2026)· οι δύο λέξεις από κάτω μένουν ήσυχες. */}
        <div className="act-row"><Btn onClick={() => pickRef.current?.click()}><Upload size={14} aria-hidden="true" />{E ? E.importCsv : 'Εισαγωγή CSV Airbnb'}</Btn></div>
        {(ids.length > 0 || m.levy) && (
          <div className="str-declare-links" style={{ display: 'flex', gap: T.sp.md, flexWrap: 'wrap' }}>
            {ids.length > 0 && <Btn variant="ghost" onClick={declared} disabled={busy}><Check size={14} aria-hidden="true" />{E ? E.mark : 'Σήμανση ως υποβληθείσες'}</Btn>}
            <Btn variant="ghost" href={portal.url} newTab><ExternalLink size={14} aria-hidden="true" />{E ? E.openPortal(portal.portal) : `Άνοιγμα ${portal.portal}`}</Btn>
          </div>
        )}
      </div>

      {file && (
        <StayCsvImport file={file} properties={properties} userId={userId} supabase={supabase} defaultPropertyId={prop.id}
          onClose={() => setFile(null)} onSaved={() => { setFile(null); void reload({ immediate: true }); onImported?.(); }} />
      )}
    </section>
  );
}
