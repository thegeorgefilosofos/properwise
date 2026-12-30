'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΟ CSV ΤΟΥ AIRBNB Ή ΤΟΥ BOOKING.COM, ΣΕ ΜΙΑ ΟΘΟΝΗ
// ─────────────────────────────────────────────────────────────────────────
// Ανοίγει με το αρχείο ήδη επιλεγμένο (το κουμπί της αρχικής ανοίγει κατευθείαν
// το παράθυρο αρχείων). Δείχνει τι βρέθηκε, ταιριάζει κάθε καταχώρηση σε ακίνητο
// και περιμένει ένα «Καταχώρηση». Τρία πατήματα από την αρχική: κουμπί,
// αρχείο, Καταχώρηση. Ένα ακόμη μόνο την πρώτη φορά, αν η καταχώρηση δεν
// ταιριάζει μόνη της· η απάντηση μένει (stay_listing_links).
//
// Το αρχείο διαβάζεται εδώ, στον περιηγητή (lib/stays/platformCsv.ts). Ονόματα
// επισκεπτών δεν διαβάζονται, δεν δείχνονται και δεν αποθηκεύονται.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { T, TT, Btn, Modal, InfoBanner, fe, fd } from '@/components/Theme';
import { notify, notifyError } from '@/components/Toast';
import { CustomSelect } from '../UIComponents';
import { useLoad } from '@/app/hooks/useLoad';
import { parsePlatformCsv, summarizeStays, decodeCsv, type PlatformCsvResult } from '@/lib/stays/platformCsv';
import { matchListings } from '@/lib/stays/listingMatch';
import { planImport } from '@/lib/stays/importPlan';
import * as stayStore from '@/lib/data/stays';
import { listingLinks, saveListingLinks, applyImport } from '@/lib/data/strImport';
import { isShortTerm } from '@/lib/property/status';
import type { Property } from '../shell/model';
import { useAppEn } from '@/lib/i18n/appEn';

const CHANNEL: Record<'airbnb' | 'booking', string> = { airbnb: 'Airbnb', booking: 'Booking.com' };
const SHOWN = 5;

const ERRORS: Record<NonNullable<PlatformCsvResult['error']>, string> = {
  empty: 'Το αρχείο είναι άδειο.',
  'unknown-format': 'Δεν το αναγνωρίσαμε. Κατέβασε από το Airbnb τα Κέρδη σε CSV (ή από το Booking.com τις Πληρωμές) και ανέβασέ το όπως είναι.',
  'no-stays': 'Το αρχείο δεν έχει κρατήσεις με ημερομηνίες.',
  reservations: 'Αυτό είναι το αρχείο Κρατήσεων και δεν έχει την προμήθεια. Κατέβασε από το Airbnb τα Κέρδη σε CSV.',
  currency: 'Τα ποσά του αρχείου δεν είναι σε ευρώ. Κατέβασε το αρχείο σε ευρώ και ανέβασέ το ξανά.',
};

type Existing = { id: string; property_id: string | null; check_in: string | null; check_out: string | null; notes: string | null };

export default function StayCsvImport({ file, properties, userId, supabase, defaultPropertyId, onClose, onSaved }: {
  file: File;
  properties: Property[];
  userId: string;
  supabase: SupabaseClient;
  /** Το ακίνητο από όπου ανοίχτηκε: πρώτο στη λίστα επιλογής. */
  defaultPropertyId?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const E = useAppEn('overview')?.stayCsv;
  const [parsed, setParsed] = useState<PlatformCsvResult | null>(null);
  const [remembered, setRemembered] = useState<Record<string, string>>({});
  const [existing, setExisting] = useState<Existing[]>([]);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    // Οχι `file.text()`: εκείνο διαβάζει μόνο UTF-8, ενώ το αρχείο που ξανασώθηκε
    // από το Excel έρχεται σε Windows-1253 και τα ελληνικά γίνονταν «�».
    const text = decodeCsv(new Uint8Array(await file.arrayBuffer()));
    const [links, ex] = await Promise.all([
      listingLinks(supabase, userId),
      stayStore.ofUserWithError<Existing>(supabase, userId, 'id,property_id,check_in,check_out,notes'),
    ]);
    setRemembered(links);
    setExisting(ex.rows);
    setParsed(parsePlatformCsv(text));
  }, [file, supabase, userId]);
  useLoad(load);

  const channel = parsed?.format ?? 'airbnb';
  const listings = useMemo(() => [...new Set((parsed?.stays ?? []).map(s => s.listing))], [parsed]);
  const props = useMemo(() => properties.map(p => ({ id: p.id, name: p.name, shortTerm: isShortTerm(p) })), [properties]);
  const auto = useMemo(() => matchListings(channel, listings, props, remembered), [channel, listings, props, remembered]);
  const assignments = useMemo(() => Object.fromEntries(listings.map(l => [l, chosen[l] || auto[l]?.propertyId || null])), [listings, chosen, auto]);
  const asking = listings.filter(l => !auto[l]?.propertyId);
  const ready = listings.length > 0 && listings.every(l => !!assignments[l]);
  const sum = useMemo(() => summarizeStays(parsed?.stays ?? []), [parsed]);
  const options = useMemo(() => {
    const sorted = [...properties].sort((a, b) => Number(isShortTerm(b)) - Number(isShortTerm(a)) || Number(b.id === defaultPropertyId) - Number(a.id === defaultPropertyId));
    return sorted.map(p => ({ value: p.id, label: p.name }));
  }, [properties, defaultPropertyId]);

  const save = async () => {
    if (!parsed?.format || !ready || busy) return;
    setBusy(true);
    const plan = planImport(parsed.stays, assignments, existing);
    const res = await applyImport(supabase, userId, parsed.format, plan);
    if (res.error) {
      setBusy(false);
      notifyError(E ? E.failed : 'Οι διαμονές δεν καταχωρήθηκαν. Δοκίμασε ξανά.');
      return;
    }
    // Η απάντηση μένει για την επόμενη φορά. Αν ο πίνακας λείπει ακόμη, η
    // εισαγωγή έγινε κανονικά· απλώς θα ξαναρωτήσουμε.
    await saveListingLinks(supabase, userId, parsed.format, Object.fromEntries(
      listings.filter(l => auto[l]?.how !== 'remembered' && assignments[l]).map(l => [l, assignments[l]!])));
    notify(E ? E.saved(res.inserted + res.updated) : `Καταχωρήθηκε: ${res.inserted + res.updated} ${res.inserted + res.updated === 1 ? 'διαμονή' : 'διαμονές'}`, { tone: 'positive' });
    setBusy(false);
    onSaved();
  };

  const title = E ? E.title(parsed?.format ? CHANNEL[parsed.format] : null) : parsed?.format ? `Εισαγωγή από ${CHANNEL[parsed.format]}` : 'Εισαγωγή κρατήσεων';
  const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: T.sp.md, fontVariantNumeric: 'tabular-nums' };

  return (
    <Modal open onClose={onClose} title={title} subtitle={E ? E.subtitle : 'Το αρχείο διαβάζεται στη συσκευή. Ονόματα επισκεπτών δεν κρατάμε.'}
      footer={(
        <div style={{ display: 'flex', gap: T.sp.sm, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Btn variant="ghost" onClick={onClose}>{parsed?.error ? (E ? E.close : 'Κλείσιμο') : (E ? E.cancel : 'Ακύρωση')}</Btn>
          {!parsed?.error && <Btn variant="primary" onClick={save} disabled={!ready || busy}>{busy ? (E ? E.saving : 'Καταχωρώ…') : (E ? E.save : 'Καταχώρηση')}</Btn>}
        </div>
      )}>
      {!parsed ? (
        <p style={{ ...TT.bodySm, margin: 0 }}>{E ? E.reading : 'Διαβάζω το αρχείο…'}</p>
      ) : parsed.error ? (
        <InfoBanner tone="warning">{E ? E.errors[parsed.error] : ERRORS[parsed.error]}</InfoBanner>
      ) : (
        <>
          {asking.map(l => (
            <CustomSelect key={l} label={E ? E.which(l) : `Ποιο ακίνητο είναι το «${l || 'χωρίς όνομα'}»;`} value={chosen[l] || ''}
              onChange={v => setChosen(c => ({ ...c, [l]: v }))} options={options} placeholder={E ? E.pick : 'Διάλεξε ακίνητο'} />
          ))}
          <dl style={{ display: 'grid', gap: T.sp.sm, margin: 0 }}>
            <div style={row}><dt>{E ? E.stays : 'Διαμονές'}</dt><dd style={{ margin: 0 }}>{E ? E.count(sum.count, sum.nights) : `${sum.count} · ${sum.nights} ${sum.nights === 1 ? 'νύχτα' : 'νύχτες'}`}</dd></div>
            <div style={row}><dt>{E ? E.gross : 'Ακαθάριστα'}</dt><dd style={{ margin: 0, fontWeight: 600 }}>{fe(sum.gross)}</dd></div>
            <div style={row}><dt>{E ? E.fee(CHANNEL[channel]) : `Προμήθεια ${CHANNEL[channel]}`}</dt><dd style={{ margin: 0 }}>{fe(sum.fee)}</dd></div>
            {sum.taxesWithheld > 0 && <div style={row}><dt>{E ? E.withheld : 'Φόροι που κράτησε η πλατφόρμα'}</dt><dd style={{ margin: 0 }}>{fe(sum.taxesWithheld)}</dd></div>}
            {/* ΕΝΑΣ ΑΡΙΘΜΟΣ ΜΕ ΒΑΡΟΣ: το ακαθάριστο, που πάει στο Ε2. Το καθαρό είναι
                ό,τι μπήκε στον λογαριασμό, μετά από γραμμή. */}
            <div style={{ ...row, borderTop: '1px solid var(--border-subtle)', paddingTop: T.sp.sm }}><dt>{E ? E.net : 'Καθαρά'}</dt><dd style={{ margin: 0 }}>{fe(sum.net)}</dd></div>
          </dl>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: T.sp.xs, ...TT.bodySm }}>
            {parsed.stays.slice(0, SHOWN).map(s => (
              <li key={s.code} style={row}>
                <span>{fd(s.checkIn)} – {fd(s.checkOut)}{listings.length > 1 ? ` · ${s.listing}` : ''}</span>
                <span>{fe(s.gross)}</span>
              </li>
            ))}
            {parsed.stays.length > SHOWN && <li style={{ color: 'var(--text-tertiary)' }}>{E ? E.more(parsed.stays.length - SHOWN) : `και ${parsed.stays.length - SHOWN} ακόμη`}</li>}
          </ul>
          {parsed.skipped > 0 && (
            <p style={{ ...TT.caption, margin: 0 }}>
              {E ? E.skipped(parsed.skipped) : <>{parsed.skipped === 1 ? 'Μία κράτηση χωρίς ποσό ή ημερομηνίες δεν περνά' : `${parsed.skipped} κρατήσεις χωρίς ποσό ή ημερομηνίες δεν περνούν`}, π.χ. ακυρωμένη με πλήρη επιστροφή.</>}
            </p>
          )}
          {parsed.coHostPayouts > 0 && (
            <p style={{ ...TT.caption, margin: 0 }}>
              {E ? E.coHost(parsed.coHostPayouts) : <>{parsed.coHostPayouts === 1 ? 'Μία πληρωμή συνδιαχειριστή δεν μετράει στο εισόδημα' : `${parsed.coHostPayouts} πληρωμές συνδιαχειριστή δεν μετράνε στο εισόδημα`}.</>}
            </p>
          )}
        </>
      )}
    </Modal>
  );
}
