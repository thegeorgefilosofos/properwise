'use client'
// ═══════════════════════════════════════════════════════════════════════════
// Η ΚΑΡΤΕΛΑ ΜΙΑΣ ΕΚΚΡΕΜΟΤΗΤΑΣ
// ═══════════════════════════════════════════════════════════════════════════
import { useState } from 'react'
import { T, Modal, Btn, ChipToggle, LinkBtn, fe, fieldRow } from '@/components/Theme'
import { hy } from '@/components/Hyphen'
import { WHO_LABEL } from '@/lib/accounting/dossier'
import { DatePicker, CustomSelect } from '../UIComponents'
import { FL, Inp, Sel, SubTaskEditor, CommentsEditor, iStyle } from './Bits'
import { mkEmpty, fmtDate } from './calc'
import { CATEGORIES, PRIORITIES, STATUSES, RECURRING_OPTIONS, ITEM_TAGS, type ChecklistItem, type Contact, type Priority, type Recurring, type Status } from './model'
import { Dictation } from '@/components/dictation/MicButton'
import { useAppEn } from '@/lib/i18n/appEn'
import { useChecklistLabels } from './useChecklistLabels'

// ─── ItemModal ────────────────────────────────────────────────────────────────
export function ItemModal({ item, contacts, onSave, onClose, onScan, onTemplates }: {
  item?: ChecklistItem; contacts: Contact[]
  onSave: (data: ReturnType<typeof mkEmpty>) => void; onClose: () => void
  /** «Φωτογράφισε το τιμολόγιο» — ο ΜΟΝΟΣ δρόμος για πραγματικό κόστος. */
  onScan?: () => void
  /** Τα πρότυπα, ως άλλος δρόμος για ΝΕΑ εκκρεμότητα (Μ9): ζούσαν σε δικό τους κουμπί στην κεφαλίδα. */
  onTemplates?: () => void
}) {
  const K = useAppEn('checklist');
  const L = useChecklistLabels();
  const [form, setForm] = useState<ReturnType<typeof mkEmpty>>(item ? {
    description: item.description, category: item.category, note: item.note || '',
    priority: item.priority, due_date: item.due_date || '',
    recurring: item.recurring, assigned_contact_id: item.assigned_contact_id || '',
    assigned_contact_name: item.assigned_contact_name || '',
    estimated_cost: String(item.estimated_cost || ''), status: item.status,
    subtasks: item._subtasks || [], tags: item._tags || [],
    comments: item._comments || [], depends_on: item.depends_on || '',
  } : mkEmpty())
  // Ένα καθαρό form — χωρίς tabs, χωρίς επαναλήψεις (Google λογική).
  //
  // ΤΟ ΤΙΤΛΟ-ΣΩΜΑ-ΕΝΕΡΓΕΙΕΣ ΤΟ ΔΙΝΕΙ ΤΟ <Modal>. Το χειρόγραφο κέλυφος έγραφε
  // ΔΙΚΟ του radius (24 αντί για T.radius.modal=18) και ΔΙΚΟ του μέγεθος τίτλου
  // (20 αντί για TT.h2=16): δύο τιμές που έκαναν αυτό το παράθυρο να μοιάζει
  // μεγαλύτερο από κάθε άλλο της εφαρμογής, δίπλα-δίπλα στην ίδια οθόνη με το
  // παράθυρο επιβεβαίωσης. Escape, επιστροφή εστίασης και κλείδωμα κύλισης
  // φόντου ΔΕΝ υπήρχαν καθόλου — τώρα έρχονται μαζί με το primitive.
  const canSave = !!form.description.trim()
  return (
    <Modal open onClose={onClose} size="md"
      title={item ? (K ? K.editToDo : 'Επεξεργασία εκκρεμότητας') : (K ? K.newToDo2 : 'Νέα εκκρεμότητα')}
      footer={<>
        <Btn variant="secondary" onClick={onClose}>{K ? K.cancel : 'Ακύρωση'}</Btn>
        <Btn variant="primary" disabled={!canSave} onClick={() => { if (canSave) onSave(form) }}>{item ? (K ? K.save : 'Αποθήκευση') : (K ? K.addToDo : 'Προσθήκη εκκρεμότητας')}</Btn>
      </>}>
      <div>{!item && onTemplates
        ? <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}><FL>{K ? K.description : 'Περιγραφή *'}</FL><LinkBtn onClick={onTemplates}>{K ? K.fromTemplate : 'Από πρότυπο'}</LinkBtn></div>
        : <FL>{K ? K.description : 'Περιγραφή *'}</FL>}<Dictation value={form.description} onChange={v => setForm(f => ({ ...f, description: v }))}><Inp ariaLabel={K ? K.description2 : 'Περιγραφή'} value={form.description} onChange={v => setForm(f => ({ ...f, description: v }))} placeholder={K ? K.boilerService : 'Συντήρηση καλοριφέρ'} /></Dictation></div>
      {/* ═══ ΔΥΟ ΣΕΙΡΕΣ ΤΩΝ ΤΡΙΩΝ, ΟΧΙ ΤΕΣΣΕΡΙΣ ΤΩΝ ΔΥΟ ══════════════════════
          Τα επτά πεδία κάθονταν σε τέσσερα ξεχωριστά πλέγματα των δύο, οπότε η
          φόρμα έβγαινε 2-2-2-1: τέσσερις σειρές, με την τελευταία μισή άδεια
          και το πλάτος της κάρτας αχρησιμοποίητο δεξιά σε κάθε μία.

          Και ο χωρισμός δεν σήμαινε τίποτα: η «Κατάσταση» κάθισε με το κόστος
          επειδή έτσι έτυχε να προστεθεί, όχι επειδή έχουν σχέση.

          Τώρα οι σειρές λένε κάτι. Η πρώτη είναι ΤΙ ΕΙΝΑΙ η εργασία:
          κατηγορία, προτεραιότητα, κατάσταση. Η δεύτερη είναι ΠΟΤΕ ΚΑΙ ΠΟΣΟ:
          προθεσμία, επανάληψη, εκτίμηση κόστους. Η ανάθεση μένει μόνη της σε
          όλο το πλάτος, γιατί δείχνει ονόματα ανθρώπων και είναι το μόνο πεδίο
          που μια στήλη των 170 θα του έκοβε το όνομα.

          Το `fieldRow` μοιράζει ΙΣΑ σε όλο το πλάτος, σε αντίθεση με το
          `formGrid` που κόβει κάθε στήλη σε σταθερό μέγιστο και αφήνει το
          υπόλοιπο κενό. Σε στενή οθόνη τυλίγει μόνο του. */}
      <div {...fieldRow(170, 12)}>
        <div><FL>{K ? K.category : 'Κατηγορία'}</FL><Sel ariaLabel={K ? K.category : 'Κατηγορία'} value={form.category} onChange={v => setForm(f => ({ ...f, category: v }))} options={CATEGORIES.map(c => ({ value: c.id, label: L.cat(c) }))} /></div>
        <div><FL>{K ? K.priority2 : 'Προτεραιότητα'}</FL><Sel ariaLabel={K ? K.priority2 : 'Προτεραιότητα'} value={form.priority} onChange={v => setForm(f => ({ ...f, priority: v as Priority }))} options={PRIORITIES.map(p => ({ value: p.value, label: L.pri(p) }))} /></div>
        <div><FL>{K ? K.status2 : 'Κατάσταση'}</FL><Sel ariaLabel={K ? K.status2 : 'Κατάσταση'} value={form.status} onChange={v => setForm(f => ({ ...f, status: v as Status }))} options={STATUSES.map(st => ({ value: st.value, label: L.status(st) }))} /></div>
      </div>
      <div {...fieldRow(170, 12)}>
        <div><FL>{K ? K.deadline : 'Προθεσμία'}</FL><DatePicker value={form.due_date} onChange={v => setForm(f => ({ ...f, due_date: v }))} /></div>
        <div><FL>{K ? K.repeat : 'Επανάληψη'}</FL><Sel ariaLabel={K ? K.repeat : 'Επανάληψη'} value={form.recurring} onChange={v => setForm(f => ({ ...f, recurring: v as Recurring }))} options={K ? RECURRING_OPTIONS.map(r => ({ ...r, label: L.recur(r) })) : RECURRING_OPTIONS} /></div>
        <div><FL>{K ? K.yourOwnCostEstimate : 'Δική σου εκτίμηση κόστους (€)'}</FL><Inp ariaLabel={K ? K.yourOwnCostEstimate2 : 'Δική σου εκτίμηση κόστους σε ευρώ'} value={form.estimated_cost} onChange={v => setForm(f => ({ ...f, estimated_cost: v }))} placeholder={K ? K.optional : 'προαιρετικό'} type="number" min={0} /></div>
      </div>
      <div>
        <div><FL>{K ? K.assignToAContact : 'Ανάθεση σε επαφή'}</FL>
          <CustomSelect ariaLabel={K ? K.assignToAContact : 'Ανάθεση σε επαφή'} value={form.assigned_contact_id}
            onChange={v => { const c = contacts.find(x => x.id === v); setForm(f => ({ ...f, assigned_contact_id: v, assigned_contact_name: c?.full_name || '' })) }}
            placeholder={K ? K.notAssigned : 'Χωρίς ανάθεση'}
            options={[{ value: '', label: (K ? K.notAssigned : 'Χωρίς ανάθεση') }, ...contacts.map(c => ({ value: c.id, label: c.full_name }))]} />
      </div>
      </div>
      <div>
        <FL>{K ? K.tags : 'Ετικέτες'}</FL>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {/* chip και όχι seg: η σειρά των ετικετών δεν έχει δική της ράγα με περίγραμμα */}
          {ITEM_TAGS.map(t => (
            <ChipToggle key={t} on={form.tags.includes(t)} title={t === 'DIY' ? (K ? K.doItYourselfA : 'Do It Yourself, εργασία που κάνεις μόνος σου') : undefined}
              onClick={() => setForm(f => ({ ...f, tags: f.tags.includes(t) ? f.tags.filter(x => x !== t) : [...f.tags, t] }))}>
              {L.tag(t)}
            </ChipToggle>
          ))}
        </div>
      </div>
      {/* ΤΟ ΠΡΑΓΜΑΤΙΚΟ ΚΟΣΤΟΣ ΔΕΝ ΠΛΗΚΤΡΟΛΟΓΕΙΤΑΙ. Εδώ φαίνεται τι λέει το χαρτί,
          ή το κουμπί που το φέρνει. Χωρίς παραστατικό δεν υπάρχει νούμερο. */}
      <div style={{ padding: '12px 14px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner }}>
        <FL>{K ? K.actualCost : 'Πραγματικό κόστος'}</FL>
        {item?._receipt ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{fe(item._receipt.amount)}</span>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans }}>
              {item._receipt.provider ? `${item._receipt.provider} · ` : ''}{fmtDate(item._receipt.date)} · {item._receipt.name}
            </span>
            {onScan && <span style={{ marginLeft: 'auto', display: 'inline-flex' }}><Btn onClick={onScan}>{K ? K.changeIt : 'Άλλαξέ το'}</Btn></span>}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
            {/* ΤΟ ΚΕΙΜΕΝΟ ΠΑΙΡΝΕΙ ΟΛΟ ΤΟ ΠΛΑΤΟΣ, ΤΟ ΚΟΥΜΠΙ ΑΠΟ ΚΑΤΩ. Ηταν δίπλα στο
                κουμπί, σε στήλη ~342 στα 12: τρεις γραμμές όπου η πλήρης στοίχιση
                έκοβε λέξεις στη μέση («Φωτο-γράφισέ») για να κλείσει δεξιά.
                Φωτογραφημένο από τον ιδιοκτήτη, 25.09.2026. Σε όλο το πλάτος του
                πλαισίου (~560) η ίδια πρόταση βγαίνει σε δύο γραμμές στα 13 και
                η στοίχιση κλείνει χωρίς να σπάει τίποτα. */}
            <p className="po-just" style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: T.font.sans, margin: 0, lineHeight: 1.55 }}>
              {hy(<>{K ? K.itComesOnlyFrom : 'Μπαίνει μόνο από το τιμολόγιο ή την απόδειξη. Φωτογράφισέ το και καταχωρείται το ποσό, το αρχείο και η δαπάνη μαζί.'}</>)}
            </p>
            {onScan && <Btn variant="primary" onClick={onScan}>{K ? K.photographTheInvoice : 'Φωτογράφισε το τιμολόγιο'}</Btn>}
          </div>
        )}
      </div>
      {/* ΟΙ ΔΥΟ EDITORS ΠΟΥ ΟΡΙΖΟΝΤΑΝ ΚΑΙ ΔΕΝ ΑΠΟΔΙΔΟΝΤΑΝ ΠΟΥΘΕΝΑ. Τα βήματα
          μετρούνταν στον Πίνακα («2/5 υπο-εργασίες») χωρίς κανέναν τρόπο να
          δημιουργηθούν και τα σχόλια δεν γράφονταν ποτέ. */}
      {/* «Βήματα (0/0)» δεν έλεγε τίποτα: ο μετρητής μπαίνει όταν υπάρχει τι να μετρήσει. */}
      <div><FL>{K ? K.steps : 'Βήματα'}{form.subtasks.length > 0 && ` (${form.subtasks.filter(st => st.done).length}/${form.subtasks.length})`}</FL>
        <SubTaskEditor subtasks={form.subtasks} onChange={sub => setForm(f => ({ ...f, subtasks: sub }))} />
      </div>
      <div><FL>{K ? K.note : 'Σημείωση'}</FL>
        <Dictation multiline value={form.note} onChange={v => setForm(f => ({ ...f, note: v }))}>
          <textarea value={form.note} aria-label={K ? K.note : 'Σημείωση'} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} placeholder={K ? K.moreInformation : 'Επιπλέον πληροφορίες…'} rows={3} style={{ ...iStyle, height: 'auto', padding: '10px 14px', resize: 'vertical', lineHeight: 1.5 }} onFocus={e => (e.target.style.borderColor = 'var(--accent)')} onBlur={e => (e.target.style.borderColor = 'var(--border-default)')} />
        </Dictation>
      </div>
      <div><FL>{K ? K.history : 'Ιστορικό ('}{form.comments.length})</FL>
        <CommentsEditor comments={form.comments} onChange={c => setForm(f => ({ ...f, comments: c }))} />
      </div>
      {/* Η ΕΠΙΣΗΜΗ ΠΗΓΗ ΤΗΣ ΥΠΟΧΡΕΩΣΗΣ, όταν δεν την έγραψε ο χρήστης. */}
      {item?._src && (
        <div style={{ padding: '10px 12px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner }}>
          <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.5, margin: 0 }}>
            {item._who ? <strong style={{ color: 'var(--text-primary)' }}>{WHO_LABEL[item._who]}. </strong> : null}
            <a href={item._src} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>{K ? K.officialSource : 'Επίσημη πηγή'}</a>
          </p>
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: T.radius.inner }}>
        <svg aria-hidden="true" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="var(--text-primary)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
        {/* ΚΑΜΙΑ ΥΠΟΣΧΕΣΗ «ΕΚΚΡΕΜΗΣ ΔΑΠΑΝΗ». Η εκτίμηση δεν γράφεται πλέον στα
            Δαπάνες: ο προϋπολογισμός και το σύνολο που πάει στο Ε2 δεν δέχονται
            νούμερο χωρίς παραστατικό. */}
        <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.5, margin: 0 }}>{form.due_date ? <>{K ? K.withADeadlineIt : 'Με προθεσμία μπαίνει στο '}<strong style={{ color: 'var(--text-primary)' }}>{K ? K.calendar : 'ημερολόγιο'}</strong>{K ? K.withAnEmailReminder : ' με υπενθύμιση email. Η εκτίμηση μένει εδώ, '}<strong style={{ color: 'var(--text-primary)' }}>{K ? K.doesnTBecomeAn : 'δεν γίνεται δαπάνη'}</strong>{K ? K.beforeThereSA : ' πριν υπάρξει παραστατικό.'}</> : (K ? K.setADeadlineFor : 'Βάλε προθεσμία για αυτόματη υπενθύμιση στο ημερολόγιο.')}</p>
      </div>
    </Modal>
  )
}
