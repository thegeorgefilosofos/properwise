'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΜΟΝΙΜΗ ΓΡΑΜΜΗ ΤΟΥ ΑΜΑ — ίδια στην κορυφή των «Πελάτες» και «Τιμολόγηση».
//
// ΓΙΑΤΙ ΥΠΑΡΧΕΙ. Το app ήξερε ότι κάνεις Airbnb (`readStatus` → `rent_short`)
// και ΔΕΝ σου ζητούσε ποτέ τον ΑΜΑ: ζούσε ως ελεύθερο κείμενο σε κλειστό
// accordion άλλης καρτέλας, πίσω από τρίτο ανεξάρτητο διακόπτη. Το 2025
// στάλθηκαν 12.145 καταχωρήσεις για απενεργοποίηση επειδή ο ΑΜΑ έλειπε ή ήταν
// άκυρος — κυρίως επειδή δεν αναγραφόταν στην αγγελία.
//
// ΤΡΕΙΣ ΚΑΤΑΣΤΑΣΕΙΣ, ΟΧΙ ΔΥΟ. Η εγγραφή στο μητρώο δεν αρκεί: (α) δεν δηλώθηκε,
// (β) δηλώθηκε αλλά δεν επιβεβαιώθηκε ότι ΑΝΑΓΡΑΦΕΤΑΙ στην αγγελία, (γ) εντάξει
// — και τότε η γραμμή είναι σβηστή, ουδέτερη, δεν διεκδικεί προσοχή.
//
// ΔΕΝ ΕΙΝΑΙ ΠΙΣΩ ΑΠΟ PAYWALL, ΜΕ ΚΑΤΑΣΚΕΥΗ. Δεν δέχεται plan/entitlement, δεν
// τα διαβάζει, δεν έχει FeatureLock. «Ποτέ δεν χρεώνουμε για να δει κάποιος ότι
// έχει πρόβλημα» (docs/STRATEGY.md §3).
//
// ΔΕΝ ΕΙΝΑΙ ΔΙΑΓΝΩΣΗ ΜΟΝΟ, ΕΙΝΑΙ ΚΑΙ ΔΙΟΡΘΩΣΗ. Ο ΑΜΑ γράφεται από εδώ, στο
// `user_properties.ama` — μία στήλη του ακινήτου, όχι κείμενο σε ρυθμίσεις.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as properties from '@/lib/data/properties';
import { T, Btn, LinkBtn, InfoBanner, fd, fn } from '@/components/Theme';
import { saved } from '@/components/dbWrite';
import { TextInput } from './UIComponents';
import { amaState, amaSummary, cleanAma, isValidAmaFormat, amaLengthLooksUnusual, AMA_COPY, AMA_DEACTIVATED, type AmaRow } from '@/lib/property/ama';
import { randomSuffix } from '@/lib/core/uploadPath';
import { failed } from '@/lib/core/dbError';
import { useLoad } from '@/app/hooks/useLoad';
import { useAppEn } from '@/lib/i18n/appEn';

interface AmaProperty extends AmaRow { id: string; name: string }

export default function AmaStrip({ userId, propertyId }: { userId: string; propertyId?: string }) {
  const R = useAppEn('rental');
  const X = useAppEn('errors');
  const onFail = (msg?: string) => (msg && X ? (e: unknown) => X.failed(msg, e) : undefined);
  const supabase = createClient();
  const [props, setProps] = useState<AmaProperty[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  // ═══ Η ΤΡΙΤΗ ΚΑΤΑΣΤΑΣΗ: «ΔΕΝ ΞΕΡΟΥΜΕ» ═══════════════════════════════════
  // Το `error` της ανάγνωσης πεταγόταν. Με αποτυχία το `data` ερχόταν `null`,
  // ο κατάλογος έμενε άδειος, το `shortTermCount` έβγαινε 0 · η γραμμή
  // ΕΞΑΦΑΝΙΖΟΤΑΝ ΟΛΟΚΛΗΡΗ: ο χρήστης έβλεπε οθόνη χωρίς καμία προειδοποίηση,
  // δηλαδή ακριβώς ό,τι βλέπει όποιος είναι εντάξει. Εδώ αυτό δεν είναι
  // ανακρίβεια: είναι ο έλεγχος για τον οποίο στάλθηκαν 12.145 καταχωρήσεις
  // για απενεργοποίηση. Τώρα η αποτυχία λέγεται ρητά, χωρίς να ισχυριστεί
  // ούτε ότι λείπει ΑΜΑ ούτε ότι όλα είναι εντάξει.
  const [readErr, setReadErr] = useState('');

  const load = useCallback(async () => {
    let q = properties.query<AmaProperty>(supabase, userId, 'id,name,status_detail,rental_mode,ama,ama_listed_confirmed_at');
    if (propertyId) q = q.eq('id', propertyId);
    const { data, error } = await q.order('created_at');
    // Σε αποτυχία ΔΕΝ σβήνουμε ό,τι έχει ήδη διαβαστεί: μια στιγμιαία αστοχία
    // μετά από αποθήκευση δεν πρέπει να εξαφανίζει τη γραμμή του ΑΜΑ.
    if (error) { setReadErr((R && X ? X.failed(R.yourPropertiesCouldnT, error) : failed('Τα ακίνητά σου δεν διαβάστηκαν', error))); setLoaded(true); return; }
    setReadErr('');
    setProps((data || []) as AmaProperty[]);
    setLoaded(true);
  }, [userId, propertyId, supabase, R, X]);

  useLoad(load);

  // Ζωντανή ενημέρωση: αν αλλάξει η κατάσταση του ακινήτου σε βραχυχρόνια από
  // άλλη οθόνη, η γραμμή εμφανίζεται μόνη της. Δεν περιμένει refresh.
  // Το όνομα του καναλιού είναι ΜΟΝΑΔΙΚΟ ανά προσάρτηση. Με σταθερό όνομα, δύο
  // αντίγραφα του ίδιου component στην ίδια σελίδα —ή ένα που ξαναπροσαρτάται
  // πριν προλάβει να καθαρίσει το προηγούμενο— πέφτουν πάνω στο ίδιο κανάλι και
  // το `.on()` μετά το `subscribe()` πετά εξαίρεση που ρίχνει όλη την καρτέλα.
  // Η διπλοτυπία διορθώθηκε στο σημείο της· αυτό εδώ κάνει το λάθος αδύνατο.
  useEffect(() => {
    // Το μοναδικό επίθεμα παράγεται ΜΕΣΑ στο effect. Στο σώμα του component θα
    // ήταν ακάθαρτη κλήση κατά την απόδοση — και ο ίδιος ο έλεγχος lint το πιάνει.
    const unique = randomSuffix(8);
    const ch = supabase.channel(`ama-strip-${userId}${propertyId || ''}-${unique}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_properties', filter: `user_id=eq.${userId}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [userId, propertyId, load, supabase]);

  const sum = useMemo(() => amaSummary(props), [props]);

  const saveAma = async (p: AmaProperty, value: string) => {
    const v = cleanAma(value);
    if (!isValidAmaFormat(v)) return;
    setBusy(true);
    // Νέος ΑΜΑ ⇒ η προηγούμενη επιβεβαίωση αγγελίας ΔΕΝ ισχύει πια.
    const ok = await saved('Ο αριθμός μητρώου δεν αποθηκεύτηκε', properties.update(supabase, p.id,
      { ama: v, ama_listed_confirmed_at: v === (p.ama || '') ? p.ama_listed_confirmed_at : null }, userId), onFail(R?.theRegistryNumberWasn));
    setBusy(false);
    if (!ok) return;
    setEditing(null); setDraft('');
    load();
  };

  const confirmListed = async (p: AmaProperty, on: boolean) => {
    setBusy(true);
    await saved('Η επιβεβαίωση αγγελίας δεν αποθηκεύτηκε', properties.update(supabase, p.id,
      { ama_listed_confirmed_at: on ? new Date().toISOString() : null }, userId), onFail(R?.theListingConfirmationWasn));
    setBusy(false);
    load();
  };

  if (!loaded) return null;

  // Όταν η ανάγνωση απέτυχε, το μήνυμα μπαίνει ΠΑΝΩ από τη γραμμή · μένει κι
  // όταν δεν έχουμε καμία γραμμή, γιατί τότε είναι το μόνο αληθινό που ξέρουμε.
  const notice = readErr ? (
    <InfoBanner tone="negative">
      {readErr}{R ? R.untilTheyAreRead : ' Ώσπου να διαβαστούν, ο έλεγχος του ΑΜΑ δεν έγινε: δεν ξέρουμε αν λείπει από κάποιο ακίνητο ούτε αν αναγράφεται στην αγγελία.'}</InfoBanner>
  ) : null;

  // Κανένα ακίνητο βραχυχρόνιας ⇒ καμία γραμμή. Δεν ενοχλούμε όποιον δεν αφορά.
  if (sum.shortTermCount === 0) return notice;

  const rows = [...sum.missing, ...sum.unconfirmed, ...sum.ok];
  const worst = sum.worst as Exclude<typeof sum.worst, 'not_required'>;
  const allOk = worst === 'ok';
  const tone = AMA_COPY[worst].tone;

  const lbl: React.CSSProperties = {
    fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3,
    color: 'var(--text-tertiary)', fontFamily: T.font.sans,
  };

  return (
    <>
    {notice}
    <div style={{
      // (γ) «εντάξει» = σβηστό: ουδέτερη επιφάνεια, κανένα χρώμα συναγερμού.
      // ΕΝΑ ΠΛΑΙΣΙΟ, ΟΧΙ ΤΡΙΑ (σχέδιο 5). Ηταν βαμμένο κόκκινο φόντο με κόκκινο
      // περίγραμμα και κουκκίδα· μέσα του λευκό κουτί ανά ακίνητο. Ο τόνος
      // μένει στον τίτλο και σε μια λεπτή ράβδο αριστερά· η επιφάνεια είναι
      // η κοινή και η γραμμή του ακινήτου δεν έχει δικό της κουτί.
      background: 'var(--bg-surface)',
      border: '1px solid var(--border-subtle)',
      boxShadow: allOk ? undefined : `inset 3px 0 0 var(--${tone})`,
      borderRadius: T.radius.inner, padding: '16px 16px 16px 20px', marginBottom: 16,
      fontFamily: T.font.sans,
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: allOk ? 'var(--text-secondary)' : `var(--${tone})` }}>
            {R ? R.amaCopy[worst].title : AMA_COPY[worst].title}
          </div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.6, marginTop: 4 }}>
            {R ? (worst === 'missing' ? R.amaMissing(AMA_DEACTIVATED.year, fn(AMA_DEACTIVATED.count)) : R.amaCopy[worst].body) : AMA_COPY[worst].body}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: rows.length ? 12 : 0 }}>
            {rows.map(p => {
              const st = amaState(p);
              const isEditing = editing === p.id;
              return (
                <div key={p.id} style={{
                  display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
                  borderTop: '1px solid var(--border-subtle)', paddingTop: 12,
                }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', minWidth: 0, flex: '1 1 140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.name}
                  </span>

                  {isEditing ? (
                    <>
                      <div style={{ flex: '1 1 190px', minWidth: 150 }}>
                        <TextInput ariaLabel={(R ? R.propertyRegistryNumberAma(p.name) : `Αριθμός Μητρώου Ακινήτου: ${p.name}`)} value={draft} onChange={v => setDraft(cleanAma(v))} placeholder={R ? R.propertyRegistryNumberAma2 : 'Αριθμός Μητρώου Ακινήτου'} />
                      </div>
                      <Btn variant="primary" onClick={() => saveAma(p, draft)} disabled={busy || !isValidAmaFormat(draft)}>{R ? R.save : 'Αποθήκευση'}</Btn>
                      <Btn variant="ghost" onClick={() => { setEditing(null); setDraft(''); }}>{R ? R.cancel : 'Ακύρωση'}</Btn>
                    </>
                  ) : st === 'missing' ? (
                    <Btn variant="primary" onClick={() => { setEditing(p.id); setDraft(cleanAma(p.ama || '')); }}>{R ? R.enterTheAma : 'Καταχώρησε τον ΑΜΑ'}</Btn>
                  ) : (
                    <>
                      <span style={{ fontSize: 12, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', color: 'var(--text-secondary)' }}>{R ? R.ama : 'ΑΜΑ '}{p.ama}</span>
                      <LinkBtn onClick={() => { setEditing(p.id); setDraft(cleanAma(p.ama || '')); }}>{R ? R.change : 'Αλλαγή'}</LinkBtn>
                      {/* Η επιβεβαίωση είναι ρητή πράξη με ημερομηνία, όχι σιωπηλή
                          παραδοχή: όποιος αλλάξει αγγελία πρέπει να την ξανακάνει. */}
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)' }}>
                        <input type="checkbox" checked={st === 'ok'} disabled={busy}
                          onChange={e => confirmListed(p, e.target.checked)}
                          style={{ width: 15, height: 15, accentColor: 'var(--accent)', cursor: 'pointer' }} />
                        {R ? R.shownInTheListing : 'Αναγράφεται στην αγγελία'}{st === 'ok' && p.ama_listed_confirmed_at && (
                          <span style={{ ...lbl, color: 'var(--text-tertiary)' }}>{R ? R.confirmed : 'επιβεβαιώθηκε '}{fd(p.ama_listed_confirmed_at)}</span>
                        )}
                      </label>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {editing && amaLengthLooksUnusual(draft) && (
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--warning)', marginTop: 8 }}>
              {R ? R.theNumberHas : 'Ο αριθμός έχει '}{draft.length}{R ? R.digitsWhichIsUnusual : ' ψηφία, που είναι ασυνήθιστο. Έλεγξέ τον στο myAADE πριν τον αποθηκεύσεις.'}</div>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
