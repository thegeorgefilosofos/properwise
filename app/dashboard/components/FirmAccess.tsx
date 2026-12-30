'use client';
// ═══════════════════════════════════════════════════════════════════════════
// ΤΑ ΓΡΑΦΕΙΑ ΠΟΥ ΒΛΕΠΟΥΝ ΤΟΝ ΙΔΙΟΚΤΗΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο ιδιοκτήτης βλέπει, για κάθε γραφείο: από πότε έχει πρόσβαση, ποια μέλη
// του τον βλέπουν πράγματι, πότε άνοιξαν τελευταία τον φάκελό του και τι
// επιτρέπεται να γράψουν. Το επίπεδο αλλάζει με το dropdown της εφαρμογής·
// η ανάκληση ζητά επιβεβαίωση.
//
// ΑΛΗΘΙΝΗ ΠΕΡΙΓΡΑΦΗ, ΟΧΙ ΔΙΑΒΕΒΑΙΩΣΗ. Κάθε επίπεδο λέει τι κάνει το γραφείο με
// μία πρόταση (LEVEL_HINT). Τίποτε περισσότερο δεν υπόσχεται.
//
// Η ΣΥΝΟΨΗ ΤΗΣ ΗΜΕΡΑΣ: μία πρόταση ανά γραφείο, όχι μία ειδοποίηση ανά
// εγγραφή, για σήμερα και χθες, με «Δες» και «Αναίρεση όλων» ανά μέρα.
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createClient } from '@/lib/supabase/client';
import { logActivity } from '@/lib/activity';
import { T, TT, Btn, Modal, LinkBtn, Segmented, fd } from '@/components/Theme';
import { CustomSelect } from './UIComponents';
import { SetRow } from './SettingsKit';
import { notify, notifyError } from '@/components/Toast';
import { confirmDialog } from '@/components/confirmBus';
import { athensToday, athensTime } from '@/lib/core/time';
import { ensureDpa } from '@/lib/legal/dpa';
import { FIRMS_CHANGED } from '@/lib/data/accountantLink';
import {
  ownerFirms, setLevel, revokeFirm, firmDay, undoFirmDay, undoDaysFrom, inAthensDay, daySentence, reasonText, logLine,
  LEVELS, LEVEL_LABEL, LEVEL_HINT, ROLE_LABEL, KIND_LABEL,
  type OwnerFirm, type AccessLevel, type FirmDay, type LogEntry, type UndoDay,
} from '@/lib/data/firms';
import { useAppEn } from '@/lib/i18n/appEn';
import { sendToAccountant, ACCOUNTANT_SEND_LABEL } from './accountantSend';

/**
 * `embedded`: μέσα στην ερώτηση «βλέπει ή και καταχωρεί» των Ρυθμίσεων
 * (AccountantAccessChoice). Εκεί, χωρίς γραφείο, η απάντηση «και να καταχωρεί»
 * λέει πώς αποκτά πρόσβαση το γραφείο αντί να μένει κενή.
 */
export function FirmAccess({ embedded }: { embedded?: boolean } = {}) {
  const SA = useAppEn('settings')?.accountant;
  const O = useAppEn('overview');
  const AC = useAppEn('account');
  const supabase = useMemo(() => createClient(), []);
  const [firms, setFirms] = useState<OwnerFirm[] | null>(null);
  // «ΔΕΝ ΔΙΑΒΑΣΤΗΚΕ» ΔΕΝ ΕΙΝΑΙ «ΚΑΝΕΝΑ ΓΡΑΦΕΙΟ». Η αποτυχία έκρυβε όλη την
  // ενότητα μαζί με την «Ανάκληση του γραφείου»: ο ιδιοκτήτης δεν είχε πού
  // να κόψει την πρόσβαση τη στιγμή που ίσως το ήθελε.
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const r = await ownerFirms(supabase);
    setFailed(!r.ok);
    setFirms(r.ok ? r.data.filter(f => f.firmId) : []);
  }, [supabase]);

  useEffect(() => {
    let alive = true;
    ownerFirms(supabase).then(r => { if (!alive) return; setFailed(!r.ok); setFirms(r.ok ? r.data.filter(f => f.firmId) : []); });
    // Η ανάκληση του συνδέσμου λογιστή (TabSettings) κόβει και τα γραφεία.
    const again = () => { void load(); };
    window.addEventListener(FIRMS_CHANGED, again);
    return () => { alive = false; window.removeEventListener(FIRMS_CHANGED, again); };
  }, [supabase, load]);

  const change = async (f: OwnerFirm, level: AccessLevel) => {
    // ΧΩΡΙΣ ΤΗ ΣΥΜΒΑΣΗ Η ΒΑΣΗ ΑΡΝΕΙΤΑΙ ΚΑΘΕ ΚΑΤΑΧΩΡΗΣΗ ΤΟΥ ΓΡΑΦΕΙΟΥ (`firm_record:dpa`).
    // Τη ζητά εδώ, από αυτόν που μπορεί να τη δεχτεί· με «Όχι τώρα» το επίπεδο μένει.
    if (level !== 'read' && !(await ensureDpa(supabase))) {
      notifyError(AC ? AC.levelNeedsDpa : 'Το επίπεδο δεν άλλαξε: χρειάζεται αποδοχή της σύμβασης επεξεργασίας.');
      return;
    }
    const r = await setLevel(supabase, f.firmId as string, level);
    if (!r.ok) { notifyError(AC ? AC.firmReason(r.reason) : reasonText(r.reason)); return; }
    void logActivity(supabase, 'accountant_level', 'accountant', f.firmId as string, { name: f.firmName, level });
    notify(`${f.firmName}: ${AC ? AC.levels[level][0] : LEVEL_LABEL[level]}.`);
    await load();
  };

  const revoke = async (f: OwnerFirm) => {
    if (!await confirmDialog({
      title: (AC ? AC.revokeAccess(f.firmName ?? '') : `Ανάκληση πρόσβασης: ${f.firmName}`),
      message: (AC ? AC.fromThisMomentNo : 'Από αυτή τη στιγμή κανένα μέλος του γραφείου δεν βλέπει τα στοιχεία. Ο σύνδεσμος ανανεώνεται, ώστε κανένα αντίγραφο του παλιού να μην ανοίγει. Ό,τι έχει ήδη καταχωρήσει το γραφείο μένει στον λογαριασμό.'),
      confirmLabel: (AC ? AC.revokeTheFirm : 'Ανάκληση του γραφείου'), tone: 'negative',
    })) return;
    const r = await revokeFirm(supabase, f.firmId as string);
    if (!r.ok) { notifyError(AC ? AC.firmReason(r.reason) : reasonText(r.reason)); return; }
    void logActivity(supabase, 'accountant_revoked', 'accountant', f.firmId as string, { name: f.firmName });
    notify((AC ? AC.accessRevoked : 'Η πρόσβαση ανακλήθηκε.'));
    // Και η υπόλοιπη οθόνη (AccountantChoice) και αυτή η λίστα ξαναδιαβάζουν.
    window.dispatchEvent(new Event(FIRMS_CHANGED));
  };

  if (failed) {
    return (
      <SetRow title={AC ? AC.accountingFirms : 'Λογιστικά γραφεία'} desc={AC ? AC.theFirmsThatSee : 'Τα γραφεία με πρόσβαση στον λογαριασμό δεν διαβάστηκαν. Η πρόσβασή τους δεν άλλαξε.'}>
        <div style={{ marginTop: T.sp.md }}>
          <Btn variant="secondary" onClick={() => void load()}>{AC ? AC.tryAgain : 'Δοκίμασε ξανά'}</Btn>
        </div>
      </SetRow>
    );
  }
  if (!firms) return null;
  if (firms.length === 0) return embedded ? (
    <div style={{ display: 'grid', gap: T.sp.md, justifyItems: 'start' }}>
      <span style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>{SA ? SA.choice.keepEmpty : 'Για να καταχωρεί, ο λογιστής χρειάζεται λογαριασμό γραφείου. Στείλε του τον σύνδεσμο ή αποδέξου το αίτημά του. Μετά διαλέγεις εδώ τι επιτρέπεται να καταχωρεί.'}</span>
      <Btn variant="secondary" onClick={sendToAccountant}>{O ? O.accountantSend : ACCOUNTANT_SEND_LABEL}</Btn>
    </div>
  ) : null;

  return (
    <>
      {firms.map(f => (
        <SetRow key={f.firmId} title={f.firmName ?? f.name}
          desc={
            <>
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                {(AC ? AC.since(f.firmKind ? AC.firmKind[f.firmKind] : 'Accountant', fd(f.linkedAt)) : `${f.firmKind ? KIND_LABEL[f.firmKind] : 'Λογιστής'} · από ${fd(f.linkedAt)}`)}
                {f.lastOpenedAt ? (AC ? AC.openedYourFileOn(fd(f.lastOpenedAt)) : ` · άνοιξε τον φάκελο στις ${fd(f.lastOpenedAt)}`) : ''}
              </span>
              {f.members.length > 0 && (
                <span style={{ display: 'block', marginTop: 2 }}>
                  {(AC ? AC.whoSeesYou(f.members.map(m => `${m.name} (${AC.firmRole[m.role]})`).join(', ')) : `Μέλη με πρόσβαση: ${f.members.map(m => `${m.name} (${ROLE_LABEL[m.role]})`).join(', ')}`)}
                </span>
              )}
            </>
          }>
          {/* ΤΟ ΕΠΙΠΕΔΟ ΚΑΤΕΒΑΙΝΕΙ ΚΑΤΩ ΑΠΟ ΤΗΝ ΠΕΡΙΓΡΑΦΗ, ΟΧΙ ΔΙΠΛΑ ΤΗΣ. Ενα
              dropdown 264 px δεξιά άφηνε στα 390 μια στήλη λίγων γραμμάτων για
              το όνομα του γραφείου και τα μέλη του (SettingsKit: φόρμα από κάτω). */}
          <div style={{ display: 'grid', gap: T.sp.sm }}>
            <div style={{ maxWidth: 320 }}>
              <CustomSelect ariaLabel={(AC ? AC.whatIsAllowedTo(f.firmName ?? '') : `Τι επιτρέπεται στο ${f.firmName}`)} value={f.accessLevel}
                onChange={v => void change(f, v as AccessLevel)}
                options={LEVELS.map(l => ({ value: l, label: AC ? AC.levels[l][0] : LEVEL_LABEL[l] }))} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: T.sp.lg, flexWrap: 'wrap' }}>
              <span style={{ ...TT.bodySm, color: 'var(--text-secondary)', flex: '1 1 260px' }}>{AC ? AC.levels[f.accessLevel][1] : LEVEL_HINT[f.accessLevel]}</span>
              <LinkBtn tone="danger" onClick={() => void revoke(f)}>{AC ? AC.revokeTheFirm : 'Ανάκληση του γραφείου'}</LinkBtn>
            </div>
          </div>
        </SetRow>
      ))}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ΜΙΑ ΕΡΩΤΗΣΗ ΠΡΩΤΑ: ΝΑ ΒΛΕΠΕΙ Ή ΚΑΙ ΝΑ ΚΑΤΑΧΩΡΕΙ (αξιολόγηση περσόνων, εύρημα 19)
// ─────────────────────────────────────────────────────────────────────────
// Οι Ρυθμίσεις έδειχναν μαζί τον σύνδεσμο ανάγνωσης («Ενεργή έως …») και το
// γραφείο με «Τήρηση για λογαριασμό μου», με δύο ανακλήσεις. Ο ιδιοκτήτης δεν
// ήξερε ποια από τις δύο χρειάζεται. Τώρα η κάρτα ρωτά και δείχνει μόνο το ένα:
// τον σύνδεσμο (`see`, το AccountantAccess των Ρυθμίσεων) για όποιον θέλει ο
// λογιστής να βλέπει, το γραφείο με το επίπεδό του για όποιον θέλει και να
// καταχωρεί. Γραφείο που ΗΔΗ έχει πρόσβαση φαίνεται και στις δύο απαντήσεις, με
// επίπεδο και ανάκληση. Η αρχική απάντηση βγαίνει από τα δεδομένα: με γραφείο
// που καταχωρεί ή ανεβάζει, «Και να καταχωρεί».
// ═══════════════════════════════════════════════════════════════════════════
type AccountantMode = 'see' | 'keep';
export function AccountantChoice({ see }: { see: ReactNode }) {
  const L = useAppEn('settings')?.accountant;
  const supabase = useMemo(() => createClient(), []);
  // null: δεν ξέρουμε ακόμη αν υπάρχει γραφείο, οπότε δεν δείχνεται καμία από
  // τις δύο απαντήσεις (η μία δεν αναβοσβήνει στην άλλη).
  const [firms, setFirms] = useState<string[] | null>(null);
  const [mode, setMode] = useState<AccountantMode | null>(null);
  useEffect(() => {
    let alive = true;
    const read = () => { void ownerFirms(supabase).then(r => {
      if (!alive) return;
      const linked = r.ok ? r.data.filter(f => f.firmId) : [];
      setFirms([...new Set(linked.map(f => f.firmName ?? f.name))]);
      // Η απάντηση του χρήστη δεν αλλάζει όταν ξαναδιαβαστούν τα γραφεία.
      setMode(m => m ?? (linked.some(f => f.accessLevel !== 'read') ? 'keep' : 'see'));
    }); };
    read();
    window.addEventListener(FIRMS_CHANGED, read);
    return () => { alive = false; window.removeEventListener(FIRMS_CHANGED, read); };
  }, [supabase]);

  const question = L ? L.choice.question : 'Θέλεις ο λογιστής να βλέπει ή και να καταχωρεί;';
  const keepWord = L ? L.choice.keep : 'Και να καταχωρεί';
  const list = (n: string[]) => (n.length <= 1 ? n[0] : `${n.slice(0, -1).join(', ')} και ${n[n.length - 1]}`);
  return (
    <SetRow title={L ? L.title : 'Πρόσβαση λογιστή'} desc={question}>
      {mode && firms && (
        <div style={{ display: 'grid', gap: T.sp.lg }}>
          <Segmented<AccountantMode> label={question} fill value={mode} onChange={setMode}
            options={[{ value: 'see', label: L ? L.choice.see : 'Να βλέπει' }, { value: 'keep', label: keepWord }]} />
          {mode === 'see' ? (
            <div style={{ display: 'grid', gap: T.sp.lg }}>
              {see}
              {/* Η ΑΝΑΚΛΗΣΗ ΤΟΥ ΓΡΑΦΕΙΟΥ ΔΕΝ ΚΡΥΒΕΤΑΙ ΠΙΣΩ ΑΠΟ ΤΗΝ ΑΛΛΗ ΑΠΑΝΤΗΣΗ
                  (αξιολόγηση του PR 776). Γραφείο με λογαριασμό έχει πρόσβαση και χωρίς
                  τον σύνδεσμο: όποιος θέλει μόνο ανάγνωση πρέπει να μπορεί να του
                  κόψει την πρόσβαση εδώ, χωρίς να διαλέξει «δώσε περισσότερα». */}
              {firms.length > 0 && (
                <div style={{ display: 'grid', gap: T.sp.sm }}>
                  <div style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>
                    {L ? L.choice.firmsHead(firms) : `Πρόσβαση με λογαριασμό γραφείου: ${list(firms)}.`}
                  </div>
                  <FirmAccess embedded />
                </div>
              )}
            </div>
          ) : (
            <FirmAccess embedded />
          )}
        </div>
      )}
    </SetRow>
  );
}

/**
 * Από πότε ψάχνουμε στο ημερολόγιο: τρεις μέρες πίσω καλύπτουν πάντα την αρχή
 * του «χθες» στην ώρα Αθήνας (ως 48 ώρες πριν, συν τη θερινή ώρα). Το φίλτρο
 * της μέρας γίνεται μετά, με `inAthensDay`.
 */
const sinceThreeDays = () => new Date(Date.now() - 3 * 86_400_000).toISOString();

interface DayGroup extends UndoDay { firms: FirmDay[] }

/**
 * ΣΗΜΕΡΑ ΚΑΙ ΧΘΕΣ, ΟΠΩΣ ΤΑ ΥΠΟΣΧΕΤΑΙ Η ΠΟΛΙΤΙΚΗ. Η Πολιτική απορρήτου (#grafeia)
 * λέει ότι ο ιδιοκτήτης βλέπει τη σύνοψη κάθε ημέρας και αναιρεί μέσα σε
 * `FIRM_UNDO_DAYS` ημέρες. Η οθόνη έδειχνε μόνο το σήμερα: ό,τι καταχώρησε το
 * γραφείο στις 23:50 χανόταν από την οθόνη δέκα λεπτά μετά, ενώ η αναίρεσή του
 * ήταν ακόμη δυνατή. Κάθε μέρα έχει τις δικές της γραμμές και τη δική της
 * «Αναίρεση όλων»· η βάση ελέγχει ξανά ότι η μέρα είναι μέσα στο παράθυρο.
 */
export function FirmDaySummary() {
  const AC = useAppEn('account');
  const supabase = useMemo(() => createClient(), []);
  const today = athensToday();
  const [groups, setGroups] = useState<DayGroup[]>([]);
  const [seeing, setSeeing] = useState<{ firm: FirmDay; when: UndoDay; rows: LogEntry[] } | null>(null);
  const [busy, setBusy] = useState('');

  const fetchAll = useCallback(async (): Promise<DayGroup[]> => {
    const days = undoDaysFrom(today);
    const read = await Promise.all(days.map(d => firmDay(supabase, d.day)));
    return days.map((d, i) => ({ ...d, firms: read[i].ok ? read[i].data : [] }));
  }, [supabase, today]);

  const load = useCallback(async () => { setGroups(await fetchAll()); }, [fetchAll]);

  useEffect(() => {
    let alive = true;
    fetchAll().then(g => { if (alive) setGroups(g); });
    return () => { alive = false; };
  }, [fetchAll]);

  // Η μέρα με λέξη στα αγγλικά, από τη θέση της στη σειρά του undoDaysFrom.
  const dayEn = (w: UndoDay): readonly [string, string] =>
    (AC ? AC.days[undoDaysFrom(today).findIndex(x => x.day === w.day)] : undefined) ?? [w.word, w.lower];

  const see = async (d: FirmDay, when: UndoDay) => {
    // ΟΛΑ ΟΣΑ ΘΑ ΑΓΓΙΞΕΙ Η «ΑΝΑΙΡΕΣΗ ΟΛΩΝ»: νέες, αλλαγές, αφαιρέσεις,
    // πληρωμές. Το ημερολόγιο κρατά ποια πεδία άλλαξαν, όχι τις τιμές τους
    // (20261104150000)· τις τιμές τις βλέπει ο ιδιοκτήτης στις καρτέλες του.
    const { data, error } = await supabase.from('firm_record_log')
      .select('id,kind,action,label,fields,member_name,at').eq('firm_id', d.firmId).is('undone_at', null)
      .in('action', ['insert', 'update', 'delete', 'mark_paid']).gte('at', sinceThreeDays()).order('at', { ascending: false });
    // «Δεν διαβάστηκε» δεν είναι «δεν καταχώρησε τίποτα».
    if (error) { notifyError((AC ? AC.theEntriesCouldnT : 'Οι καταχωρήσεις δεν διαβάστηκαν. Δοκίμασε ξανά.')); return; }
    const rows = ((data ?? []) as LogEntry[]).filter(r => inAthensDay(r.at, when.day));
    setSeeing({ firm: d, when, rows });
  };

  const undo = async (d: FirmDay, when: UndoDay) => {
    const adj = when.lower === 'σήμερα' ? 'σημερινές' : when.lower === 'χθες' ? 'χθεσινές' : `της ${fd(when.day)}`;
    if (!await confirmDialog({
      title: (AC ? AC.undoAll(dayEn(when)[1], fd(when.day)) : `Αναίρεση όλων: ${when.lower}, ${fd(when.day)}`),
      message: (AC ? AC.everythingTheFirmEntered(dayEn(when)[1], d.firmName) : `Ό,τι καταχώρησε ${when.lower} το γραφείο ${d.firmName} φεύγει και οι πληρωμές που σημείωσε ξανανοίγουν. Οι υπόλοιπες αλλαγές μένουν.`),
      confirmLabel: (AC ? AC.undoAll2 : 'Αναίρεση όλων'), tone: 'negative',
    })) return;
    const key = `${d.firmId}:${when.day}`;
    setBusy(key);
    const r = await undoFirmDay(supabase, d.firmId, when.day);
    setBusy('');
    if (!r.ok) { notifyError(AC ? AC.firmReason(r.reason) : reasonText(r.reason)); return; }
    setSeeing(null);
    notify((AC ? AC.theFirmSEntries(dayEn(when)[1]) : `Οι ${adj} καταχωρήσεις του γραφείου αναιρέθηκαν.`));
    await load();
  };

  const shown = groups.filter(g => g.firms.length > 0);
  if (shown.length === 0) return null;

  return (
    /* Η γραμμή από πάνω μόνο όταν κάτι προηγείται (`.firm-day`, globals.css):
       πρώτη μέσα σε κάρτα άφηνε κενό 30 και μια γραμμή πάνω από το τίποτα. */
    <div className="firm-day" style={{ display: 'grid', gap: T.sp.lg }}>
      {shown.map(g => (
        <section key={g.day} aria-label={`${dayEn(g)[0]}, ${fd(g.day)}`} style={{ display: 'grid', gap: T.sp.md }}>
          <h3 style={{ ...TT.label, margin: 0, fontVariantNumeric: 'tabular-nums' }}>
            {dayEn(g)[0]}<span style={{ fontWeight: 400, color: 'var(--text-tertiary)' }}>{` · ${fd(g.day)}`}</span>
          </h3>
          {g.firms.map(d => (
            <div key={d.firmId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: T.sp.md, flexWrap: 'wrap' }}>
              <span style={{ ...TT.body, color: 'var(--text-primary)', flex: '1 1 260px', fontVariantNumeric: 'tabular-nums' }}>
                {AC ? AC.daySentence(d, dayEn(g)[1]) : daySentence(d, g.lower)}
                {/* ΑΡΘΡΟ 14 ΓΚΠΔ: ο μισθωτής ενημερώνεται από τον ιδιοκτήτη, όποιος κι αν τον καταχώρησε (Πολιτική #grafeia). */}
                {(d.counts.tenant ?? 0) > 0 && (
                  <span style={{ ...TT.bodySm, color: 'var(--text-secondary)', display: 'block', marginTop: T.sp.xs }}>{AC ? AC.theFirmAddedA : 'Το γραφείο πρόσθεσε μισθωτή. Ενημέρωσε τον μισθωτή για την επεξεργασία των στοιχείων του.'}</span>
                )}
              </span>
              <div className="act-row" style={{ display: 'flex', gap: T.sp.sm }}>
                <Btn variant="secondary" onClick={() => void see(d, g)}>{AC ? AC.view : 'Δες'}</Btn>
                <Btn variant="secondary" className="po-btn-keep" onClick={() => void undo(d, g)} disabled={busy === `${d.firmId}:${g.day}`}>{AC ? AC.undoAll2 : 'Αναίρεση όλων'}</Btn>
              </div>
            </div>
          ))}
        </section>
      ))}
      <Modal open={!!seeing} onClose={() => setSeeing(null)} title={seeing?.firm.firmName ?? ''}
        subtitle={seeing ? (AC ? AC.daySubtitle(dayEn(seeing.when)[0], fd(seeing.when.day), seeing.rows.length === 1 ? 'one change' : `${seeing.rows.length} changes`) : `${seeing.when.word}, ${fd(seeing.when.day)} · ${seeing.rows.length === 1 ? '1 κίνηση' : `${seeing.rows.length} κινήσεις`}`) : ''} size="sm"
        footer={seeing ? (
          <>
            <Btn variant="secondary" className="po-btn-keep" onClick={() => void undo(seeing.firm, seeing.when)} disabled={busy === `${seeing.firm.firmId}:${seeing.when.day}`}>{AC ? AC.undoAll2 : 'Αναίρεση όλων'}</Btn>
            <Btn variant="primary" onClick={() => setSeeing(null)}>{AC ? AC.ok : 'Εντάξει'}</Btn>
          </>
        ) : undefined}>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {(seeing?.rows ?? []).map((r, i) => (
            <li key={r.id} style={{ padding: `${T.sp.sm}px 0`, borderTop: i === 0 ? 'none' : '1px solid var(--border-subtle)' }}>
              <span style={{ ...TT.bodySm, color: 'var(--text-primary)', display: 'block', overflowWrap: 'anywhere' }}>{AC ? AC.logLine(r) : logLine(r)}</span>
              <span style={{ ...TT.bodySm, color: 'var(--text-tertiary)', display: 'block', fontVariantNumeric: 'tabular-nums' }}>
                {(AC ? AC.k3(r.member_name || 'Firm member', athensTime(new Date(r.at))) : `${r.member_name || 'Μέλος του γραφείου'} · ${athensTime(new Date(r.at))}`)}
              </span>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
