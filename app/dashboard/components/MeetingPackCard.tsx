'use client';
// ═══════════════════════════════════════════════════════════════════════════
// Ο ΦΑΚΕΛΟΣ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ, ΕΝΑΣ ΑΝΑ ΑΦΜ
// ─────────────────────────────────────────────────────────────────────────
// Το κουμπί που ο ιδιοκτήτης πατά πριν από τη συνάντηση με τον λογιστή του.
// Ενας φάκελος ανά υπόχρεο: σύνοψη σε PDF, Ε2, σύγκριση με το προσυμπληρωμένο,
// ανά ακίνητο, βραχυχρόνια, τι λείπει και τα παραστατικά ανά ακίνητο.
//
// ΔΥΟ ΚΙΝΗΣΕΙΣ, ΟΧΙ ΜΙΑ. «Κατέβασε» για να τον έχει ο ίδιος ή να τον στείλει
// όπως θέλει. «Αποστολή στον λογιστή» για να τον βρει ο συνδεδεμένος λογιστής στη λίστα του.
//
// ΜΕΣΑ ΣΤΗΝ ΚΑΡΤΑ «ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ», ΟΧΙ ΔΙΠΛΑ ΤΗΣ (αξιολόγηση 2, Υ5). Ηταν
// δεύτερη κάρτα αμέσως κάτω από την πρώτη, με τις ίδιες δύο ενέργειες σε λίγο
// άλλες λέξεις: τέσσερα κουμπιά για δύο πράξεις. Με `bare` αποδίδονται μόνο οι
// γραμμές ανά ΑΦΜ και η κάρτα του φακέλου (AccountantDossier) τις φιλοξενεί. Ο λογιστής δεν φτιάχνει ποτέ φάκελο από τα δεδομένα του
// ιδιοκτήτη· βλέπει ΜΟΝΟ ό,τι του έστειλε ο ίδιος, όσο ισχύει η σύνδεση.
// ═══════════════════════════════════════════════════════════════════════════
import { EditDetailsLink } from './EditDetailsLink';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, fd } from '@/components/Theme';
import { notify, notifyError } from '@/components/Toast';
import { downloadFile } from '@/lib/core/download';
import { fmtBytes } from '@/lib/core/bytes';
import { packStatuses, sharePack, ownerAfms, type PackStatus } from '@/lib/data/e2Prefilled';
import type { DossierContext } from '@/lib/accounting/dossier';
import type { CompletenessProperty, YearData } from '@/lib/facts/completeness';
import { useAppEn } from '@/lib/i18n/appEn';
import { ACCOUNTANT_SEND_LABEL } from './accountantSend';

const card: React.CSSProperties = { background: 'var(--surface-raised)', borderRadius: T.radius.card, padding: T.sp.lg, boxShadow: 'var(--elev-1)' };
/** Τι έχει μέσα το πακέτο: η ίδια φράση στην κάρτα και στο ⓘ της Λογιστικής. */
export const PACK_CONTENTS = 'Ένα πακέτο ανά ΑΦΜ: σύνοψη σε μία σελίδα, το Ε2, η σύγκριση με το προσυμπληρωμένο της ΑΑΔΕ, τα ποσά και τα παραστατικά ανά ακίνητο, η βραχυχρόνια, τι λείπει και το αρχείο της χρονιάς στη μορφή του λογιστή.';
const eyebrow: React.CSSProperties = { fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', fontFamily: T.font.sans, margin: 0 };

export default function MeetingPackCard({ userId, year, ownerName, dossier, onEditProperty, bare = false, onOwners, quiet = false }: {
  /** Χρονιά χωρίς κίνηση: η κύρια ενέργεια της οθόνης είναι αλλού, το κατέβασμα δευτερεύει. */
  quiet?: boolean;
  userId: string;
  /** Μόνο οι γραμμές ανά ΑΦΜ, χωρίς δική τους κάρτα και τίτλο. */
  bare?: boolean;
  /** Πόσα ΑΦΜ βρέθηκαν (`null` όταν η ανάγνωση απέτυχε): η κάρτα δείχνει τότε το βιβλίο εργασίας. */
  onOwners?: (n: number | null) => void;
  /** Ανοίγει τον οδηγό του ακινήτου στο ΑΦΜ του ιδιοκτήτη (EditDetailsLink). */
  onEditProperty?: (propertyId: string) => void;
  year: number;
  ownerName: string | null;
  dossier: Omit<DossierContext, 'statuses' | 'properties'> & { have: readonly string[]; properties: readonly CompletenessProperty[]; data?: YearData };
}) {
  const supabase = useMemo(() => createClient(), []);
  // Τα αγγλικά της κάρτας, ή `null` στα ελληνικά. Το πακέτο μένει ελληνικό.
  const E = useAppEn('accounting')?.pack;
  const [status, setStatus] = useState<PackStatus[]>([]);
  // Οι υπόχρεοι: null όσο φορτώνουν ή όταν η ανάγνωση απέτυχε. Ποτέ «κανένα ΑΦΜ»
  // από αποτυχία, γιατί η οθόνη θα έστελνε τον χρήστη να ορίσει ό,τι έχει ήδη.
  const [owners, setOwners] = useState<{ afm: string; properties: number }[] | null>(null);
  const [ownersFailed, setOwnersFailed] = useState(false);
  // Ειδοποίηση προς την κάρτα, όχι εξάρτηση της ανάγνωσης: ζει σε ref.
  const onOwnersRef = useRef(onOwners);
  useEffect(() => { onOwnersRef.current = onOwners; });
  const [busy, setBusy] = useState<{ afm: string; kind: 'download' | 'share' } | null>(null);

  useEffect(() => {
    let alive = true;
    void packStatuses(supabase, userId, year).then(r => { if (alive && !r.failed) setStatus(r.rows); });
    void ownerAfms(supabase, userId).then(r => { if (!alive) return; setOwners(r); setOwnersFailed(r === null); onOwnersRef.current?.(r === null ? null : r.length); });
    return () => { alive = false; };
  }, [supabase, userId, year]);

  const build = async (afm: string) => {
    const { buildMeetingPack } = await import('./meetingPackExport');
    return buildMeetingPack(supabase, { userId, year, ownerAfm: afm, ownerName, dossier });
  };

  const download = async (afm: string) => {
    if (busy) return;
    setBusy({ afm, kind: 'download' });
    try {
      const pack = await build(afm);
      if (!pack) { notifyError(E ? E.noProperties : 'Δεν βρέθηκαν ακίνητα για αυτό το ΑΦΜ.'); return; }
      downloadFile(new Blob([pack.zip], { type: 'application/zip' }), pack.fileName, 'application/zip');
      notify(E ? E.downloaded(year, pack.entries) : `Το πακέτο του ${year} κατέβηκε · ${pack.entries} αρχεία`);
    } catch (e) {
      console.error('[MeetingPackCard] λήψη:', e);
      notifyError(E ? E.notPrepared : 'Το πακέτο δεν ετοιμάστηκε. Δοκίμασε ξανά.');
    } finally { setBusy(null); }
  };

  const share = async (afm: string) => {
    if (busy) return;
    setBusy({ afm, kind: 'share' });
    try {
      const pack = await build(afm);
      if (!pack) { notifyError(E ? E.noProperties : 'Δεν βρέθηκαν ακίνητα για αυτό το ΑΦΜ.'); return; }
      const res = await sharePack(supabase, userId, year, afm, pack.zip, pack.status);
      if (!res.ok) { notifyError(E ? E.shareFailed : 'Το πακέτο δεν στάλθηκε. Δοκίμασε ξανά.'); return; }
      setStatus(s => [...s.filter(x => x.ownerAfm !== afm), {
        ownerAfm: afm, aadeDifferences: pack.status.aadeDifferences, aadeCheckedAt: res.sharedAt,
        missingCount: pack.status.missingCount, missingTop: pack.status.missingTop,
        filePath: `${userId}/accountant-pack/${year}/${afm}.zip`, sizeBytes: pack.zip.length, sharedAt: res.sharedAt,
      }]);
      notify(E ? E.sentOk : 'Το πακέτο στάλθηκε. Ο λογιστής το βρίσκει στη λίστα του.');
    } catch (e) {
      console.error('[MeetingPackCard] αποστολή:', e);
      notifyError(E ? E.shareFailed : 'Το πακέτο δεν στάλθηκε. Δοκίμασε ξανά.');
    } finally { setBusy(null); }
  };

  return (
    // ΡΥΘΜΟΣ ΤΗΣ ΚΛΙΜΑΚΑΣ (24/12/2026): 24 από ό,τι προηγείται (μπάρα, κουμπί
    // επόμενου βήματος), 16 πάνω και κάτω σε κάθε ΑΦΜ. Ηταν 14 και 12· η
    // σημείωση «Το πακέτο βγαίνει ανά ΑΦΜ…» κολλούσε στα κουμπιά από κάτω.
    <div className={bare ? 'mp-bare' : undefined} style={bare ? { marginTop: 24 } : card}>
      {!bare && <>
        <p style={eyebrow}>{E ? E.eyebrow(year) : <>Πακέτο για τον λογιστή · {year}</>}</p>
        <p style={{ ...TT.bodySm, margin: '8px 0 0' }}>{E ? E.contents : PACK_CONTENTS}</p>
      </>}
      {ownersFailed ? (
        <p role="alert" style={{ ...TT.caption, color: 'var(--negative)', margin: '12px 0 0' }}>{E ? E.ownersFailed : 'Τα ΑΦΜ των ακινήτων δεν διαβάστηκαν. Άνοιξε ξανά τη Λογιστική σε λίγο.'}</p>
      ) : owners === null ? null : owners.length === 0 ? (
        <p className="mp-note" style={{ ...TT.caption, lineHeight: 1.5, margin: bare ? 0 : '12px 0 0', textWrap: 'pretty' }}>
          {E ? E.noOwners : 'Το πακέτο βγαίνει ανά ΑΦΜ υπόχρεου. Όρισε το ΑΦΜ του ιδιοκτήτη στην '}<EditDetailsLink properties={dossier.properties} onEdit={onEditProperty} />.
        </p>
      ) : (
        <div style={{ marginTop: bare ? 0 : 6 }}>
          {owners.map(o => {
            const st = status.find(s => s.ownerAfm === o.afm);
            const running = busy?.afm === o.afm;
            return (
              <div key={o.afm} className="mp-owner" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '16px 0', borderTop: '1px solid var(--border-subtle)' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ ...TT.body, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{E ? E.afm(o.afm) : <>ΑΦΜ {o.afm}</>}</div>
                  <div style={{ ...TT.caption, marginTop: 4 }}>
                    {E ? E.properties(o.properties) : o.properties === 1 ? '1 ακίνητο' : `${o.properties} ακίνητα`}
                    {st?.sharedAt ? (E ? E.sent(fd(st.sharedAt), st.sizeBytes ? fmtBytes(st.sizeBytes) : null) : ` · στάλθηκε στον λογιστή ${fd(st.sharedAt)}${st.sizeBytes ? `, ${fmtBytes(st.sizeBytes)}` : ''}`) : E ? E.notSent : ' · δεν έχει σταλεί'}
                    {st && st.missingCount > 0 ? (E ? E.missing(st.missingCount) : ` · λείπουν ${st.missingCount}`) : ''}
                  </div>
                </div>
                <div className="mp-actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Btn variant={quiet ? 'secondary' : 'primary'} onClick={() => void download(o.afm)} disabled={!!busy}>
                    <Download size={14} />{running && busy?.kind === 'download' ? (E ? E.preparing : 'Ετοιμάζεται') : E ? E.download : 'Κατέβασε πακέτο'}
                  </Btn>
                  <Btn variant="secondary" onClick={() => void share(o.afm)} disabled={!!busy}>
                    <Send size={14} />{running && busy?.kind === 'share' ? (E ? E.sending : 'Αποστέλλεται') : st?.sharedAt ? (E ? E.sendAgain : 'Νέα αποστολή') : E ? E.send : ACCOUNTANT_SEND_LABEL}
                  </Btn>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
