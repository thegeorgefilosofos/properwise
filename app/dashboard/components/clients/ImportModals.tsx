'use client'
// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΔΥΟ ΕΙΣΑΓΩΓΕΣ ΔΙΑΜΟΝΩΝ: ΑΠΟ EMAIL ΚΡΑΤΗΣΗΣ ΚΑΙ ΑΠΟ ΗΜΕΡΟΛΟΓΙΟ iCal
// ═══════════════════════════════════════════════════════════════════════════
import { T, TT, Btn, Modal, fe, LinkBtn, fd, Disclosure } from '@/components/Theme'
import { NumberInput, TextInput, CustomSelect, DatePicker, Textarea, Toggle } from '../UIComponents'
import { channelOptions } from './model'
import type { ClientsProps, ClientsState } from './useClients'
import { icalToStayDrafts } from '@/lib/clients/ical'
import { statTile } from './Bits'
import { PLATFORM_FEE_NOTE } from '@/lib/billing/consolidate'
import { useAppEn } from '@/lib/i18n/appEn'

export function EmailStayModal({
  emailOpen, setEmailOpen, emailDraft, parseEmail, emailBusy, emailText, setEmailDraft,
  saveEmailStay, setEmailText, emailErr, fGrid,
}: Pick<ClientsProps & ClientsState,
  'emailOpen' | 'setEmailOpen' | 'emailDraft' | 'parseEmail' | 'emailBusy' | 'emailText' |
  'setEmailDraft' | 'saveEmailStay' | 'setEmailText' | 'emailErr'
> & { fGrid: React.CSSProperties }) {
  const G = useAppEn('guests');
  return (
    <Modal open={emailOpen} onClose={() => setEmailOpen(false)} size="md"
      title={G ? G.importFromEmail2 : 'Εισαγωγή από email'} ariaLabel={G ? G.importABookingFrom : 'Εισαγωγή κράτησης από μήνυμα'}
      subtitle={G ? G.pasteTheBookingEmail2 : 'Επικόλλησε το email κράτησης (Airbnb/Booking) και το AI βρίσκει όνομα, ημερομηνίες και ποσό'}
      footer={!emailDraft ? (
        <>
          <Btn variant="ghost" onClick={() => setEmailOpen(false)}>{G ? G.cancel3 : 'Ακύρωση'}</Btn>
          <Btn variant="primary" onClick={parseEmail} disabled={emailBusy || emailText.trim().length < 20}>{emailBusy ? (G ? G.analysing : 'Ανάλυση…') : (G ? G.analyse : 'Ανάλυση')}</Btn>
        </>
      ) : (
        <>
          <Btn variant="ghost" onClick={() => setEmailDraft(null)}>{G ? G.back : 'Πίσω'}</Btn>
          <Btn variant="primary" onClick={saveEmailStay} disabled={emailBusy || !emailDraft.name.trim()}>{emailBusy ? (G ? G.saving2 : 'Αποθήκευση…') : (G ? G.saveStay : 'Αποθήκευση διαμονής')}</Btn>
        </>
      )}>
    {!emailDraft ? (
      <>
        <Textarea label={G ? G.emailText : 'Κείμενο email'} value={emailText} onChange={setEmailText} rows={8} placeholder={G ? G.pasteTheBookingEmail3 : 'Επικόλλησε εδώ το περιεχόμενο του email κράτησης…'} />
        {emailErr && <div style={{ background: 'var(--negative-soft)', border: '1px solid var(--negative-border)', borderRadius: T.radius.inner, padding: '10px 14px', fontSize: 'var(--fs-base)', color: 'var(--negative)' }}>{emailErr}</div>}
      </>
    ) : (
      <>
        <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{G ? G.checkAndCorrectIf : 'Έλεγξε και διόρθωσε αν χρειάζεται, μετά αποθήκευσε. Θα δημιουργηθεί ο επισκέπτης (αν δεν υπάρχει) και η διαμονή.'}</div>
        <div style={fGrid}>
          <div style={{ gridColumn: '1 / -1' }}><TextInput label={G ? G.guestName : 'Όνομα επισκέπτη'} value={emailDraft.name} onChange={v => setEmailDraft(d => d && { ...d, name: v })} /></div>
          <DatePicker label={G ? G.arrival3 : 'Άφιξη'} value={emailDraft.check_in} onChange={v => setEmailDraft(d => d && { ...d, check_in: v })} />
          <DatePicker label={G ? G.departure2 : 'Αναχώρηση'} value={emailDraft.check_out} onChange={v => setEmailDraft(d => d && { ...d, check_out: v })} />
          {/* Το ένα, διφορούμενο «Ποσό (payout)» έγινε τρία ξεχωριστά.
              Εκεί γεννιόταν η αντίφαση: ό,τι μπαινε εδώ ως payout
              διαβαζόταν αλλού ως ακαθάριστο και φορολογούνταν. */}
          <NumberInput label={G ? G.guestPaid4 : 'Πλήρωσε ο επισκέπτης'} labelInfo={G ? G.theTotalTheGuest : 'Το σύνολο που πλήρωσε ο επισκέπτης, πριν την προμήθεια.'} value={emailDraft.gross} onChange={v => setEmailDraft(d => d && { ...d, gross: v })} suffix="€" />
          <NumberInput label={G ? G.climateResilienceLevy2 : 'Τέλος ανθεκτικότητας'} labelInfo={G ? G.itIsnTYour : 'Δεν είναι έσοδό σου· αφαιρείται από το δηλωτέο ακαθάριστο.'} value={emailDraft.levy} onChange={v => setEmailDraft(d => d && { ...d, levy: v })} suffix="€" />
          <NumberInput label={G ? G.platformCommission2 : 'Προμήθεια πλατφόρμας'} labelInfo={PLATFORM_FEE_NOTE} value={emailDraft.fee} onChange={v => setEmailDraft(d => d && { ...d, fee: v })} suffix="€" />
          <CustomSelect label={G ? G.channel2 : 'Κανάλι'} value={emailDraft.channel} onChange={v => setEmailDraft(d => d && { ...d, channel: v })} options={channelOptions} />
        </div>
        {(parseFloat(emailDraft.gross) || 0) > 0 && (
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{G ? G.declarableGross6 : 'Δηλωτέο ακαθάριστο: '}<strong style={{ fontFamily: T.font.num, color: 'var(--text-primary)' }}>{fe(Math.max(0, (parseFloat(emailDraft.gross) || 0) - (parseFloat(emailDraft.levy) || 0)))}</strong>
          </div>
        )}
      </>
    )}
    </Modal>
  )
}

// ═══ ΠΟΥ ΒΡΙΣΚΕΙΣ ΤΟΝ ΣΥΝΔΕΣΜΟ, ΣΕ ΤΡΙΑ ΒΗΜΑΤΑ (αξιολόγηση πάνελ, ευρήματα 6 και 7) ═══
// Το παράθυρο έγραφε «Σύνδεσμος iCal», «Χειροκίνητη επικόλληση» και «Περιεχόμενο
// .ics» χωρίς να λέει πού βρίσκεται ο σύνδεσμος. Τα βήματα ακολουθούν το κανάλι
// που διαλέχτηκε. ΧΩΡΙΣ ΟΝΟΜΑΤΑ ΜΕΝΟΥ: οι σελίδες βοήθειας του Airbnb και του
// Booking.com δεν ήταν προσβάσιμες για επαλήθευση (14/12/2026) και μια ετικέτα
// που αλλάζει στην πλατφόρμα θα έστελνε τον οικοδεσπότη να ψάχνει κάτι που δεν
// υπάρχει. Όταν επαληθευτούν, γράφονται εδώ.
function channelSteps(channel: 'airbnb' | 'booking' | 'other', G: ReturnType<typeof useAppEn<'guests'>>): string[] {
  const open = channel === 'airbnb'
    ? (G ? G.stepOpenAirbnb : 'Άνοιξε το Airbnb και πήγαινε στο ημερολόγιο του καταλύματος.')
    : channel === 'booking'
      ? (G ? G.stepOpenBooking : 'Άνοιξε το Extranet του Booking.com και πήγαινε στο ημερολόγιο του καταλύματος.')
      : (G ? G.stepOpenOther : 'Άνοιξε το ημερολόγιο του καταλύματος στην πλατφόρμα σου.');
  return [
    open,
    G ? G.stepCopyLink : 'Στις ρυθμίσεις του ημερολογίου βρες τη σύνδεση με άλλο ημερολόγιο. Αντίγραψε τον σύνδεσμο εξαγωγής, που τελειώνει σε .ics.',
    G ? G.stepPasteHere : 'Επικόλλησέ τον εδώ κάτω και πάτησε «Σύνδεση».',
  ];
}

export function IcalImportModal({
  icalOpen, setIcalOpen, icalEvents, importIcal, icalBusy, icalPropertyId, setIcalPropertyId, props,
  icalChannel, setIcalChannel, icalUrl, setIcalUrl, fetchIcalFromUrl, saveIcalFeed,
  icalFeedsFailed, loadIcalFeeds, icalFeeds, syncIcalNow, delIcalFeed, icalText, setIcalText,
  parseIcalInput, icalIncludeBlocked, setIcalIncludeBlocked, icalMsg,
}: Pick<ClientsProps & ClientsState,
  'icalOpen' | 'setIcalOpen' | 'icalEvents' | 'importIcal' | 'icalBusy' | 'icalPropertyId' |
  'setIcalPropertyId' | 'props' | 'icalChannel' | 'setIcalChannel' | 'icalUrl' | 'setIcalUrl' |
  'fetchIcalFromUrl' | 'saveIcalFeed' | 'icalFeedsFailed' | 'loadIcalFeeds' | 'icalFeeds' |
  'syncIcalNow' | 'delIcalFeed' | 'icalText' | 'setIcalText' | 'parseIcalInput' |
  'icalIncludeBlocked' | 'setIcalIncludeBlocked' | 'icalMsg'
> & { secHead?: (t: string, top?: number) => React.ReactNode }) {
  const G = useAppEn('guests');
  const steps = channelSteps(icalChannel, G);
  return (
    <Modal open={icalOpen} onClose={() => setIcalOpen(false)} size="lg"
      title={G ? G.connectAirbnbBooking : 'Σύνδεση Airbnb / Booking'} subtitle={G ? G.bookingsArriveOnTheirOwn : 'Οι κρατήσεις μπαίνουν μόνες τους στο ημερολόγιο.'}
      icon={<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>}
      footer={icalEvents ? (
        <>
          <Btn variant="ghost" onClick={() => setIcalOpen(false)}>{G ? G.close2 : 'Κλείσιμο'}</Btn>
          <Btn variant="primary" onClick={importIcal} disabled={icalBusy || !icalPropertyId}>{icalBusy ? (G ? G.importing : 'Εισαγωγή…') : (G ? G.importBookings : 'Εισαγωγή κρατήσεων')}</Btn>
        </>
      ) : undefined}>
    {/* ΕΝΑ ΠΛΑΤΟΣ ΓΙΑ ΟΛΑ ΤΑ ΠΕΔΙΑ (εύρημα 7). Τα δύο μενού ζούσαν σε `formGrid`
        με ταβάνι 297 ανά στήλη και σταματούσαν στα 322, ενώ ο σύνδεσμος από κάτω
        έπιανε όλο το πλάτος, 365. Τώρα όλα είναι στήλη: ίδια αριστερή και δεξιά
        άκρη σε κινητό και σε υπολογιστή. */}
    <div className="ical-fields" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <CustomSelect label={G ? G.property2 : 'Ακίνητο'} value={icalPropertyId} onChange={setIcalPropertyId} options={props.map(p => ({ value: p.id, label: p.name }))} placeholder={G ? G.pickAProperty : 'Επίλεξε ακίνητο'} />
      <CustomSelect label={G ? G.channel2 : 'Κανάλι'} value={icalChannel} onChange={v => setIcalChannel(v as 'airbnb' | 'booking' | 'other')} options={[{ value: 'airbnb', label: 'Airbnb' }, { value: 'booking', label: 'Booking' }, { value: 'other', label: (G ? G.other2 : 'Άλλο') }]} />

      {/* Τα τρία βήματα, με αριθμό σε ουδέτερο κύκλο: το μόνο μπλε του
          παραθύρου είναι το κύριο κουμπί. */}
      <ol aria-label={G ? G.whereToFindTheLink : 'Πού βρίσκεις τον σύνδεσμο'} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: T.sp.sm }}>
        {steps.map((t, i) => (
          <li key={i} style={{ ...TT.bodySm, display: 'flex', gap: T.sp.sm, alignItems: 'flex-start', color: 'var(--text-secondary)' }}>
            <span aria-hidden="true" style={{ flexShrink: 0, width: 22, height: 22, borderRadius: T.radius.pill, border: '1px solid var(--border-default)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>{i + 1}</span>
            <span>{t}</span>
          </li>
        ))}
      </ol>

      <TextInput label={G ? G.calendarLink : 'Σύνδεσμος ημερολογίου'} value={icalUrl} onChange={setIcalUrl} placeholder="https://…" />
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <Btn variant="primary" onClick={saveIcalFeed} disabled={icalBusy || !icalUrl.trim() || !icalPropertyId}>{G ? G.connect : 'Σύνδεση'}</Btn>
        <Btn variant="ghost" onClick={fetchIcalFromUrl} disabled={icalBusy || !icalUrl.trim()}>{icalBusy ? (G ? G.fetching : 'Ανάκτηση…') : (G ? G.previewFirst : 'Δες πρώτα τις κρατήσεις')}</Btn>
      </div>
      {/* Το ένα που πρέπει να ξέρεις ΠΡΙΝ: τι δεν θα έρθει. */}
      <div style={{ ...TT.bodySm, color: 'var(--text-tertiary)' }}>{G ? G.onlyDatesArrive : 'Έρχονται μόνο οι ημερομηνίες, χωρίς όνομα επισκέπτη ή ποσό.'}</div>

      {/* ΤΟ ΚΕΝΟ ΕΔΩ ΔΙΑΒΑΖΟΤΑΝ «ΔΕΝ ΕΧΕΙΣ ΑΥΤΟΜΑΤΟ ΣΥΓΧΡΟΝΙΣΜΟ». Οταν οι
          ροές δεν διαβάζονταν, το κουτί απλώς δεν εμφανιζόταν: ο οικοδεσπότης
          δεν έβλεπε ούτε ότι μια ροή είχε σταματήσει με σφάλμα ούτε ότι ο
          σύνδεσμος υπάρχει ήδη, οπότε τον αποθήκευε ξανά γράφοντας από πάνω
          κανάλι κι επιλογή μπλοκαρισμάτων. Η άγνοια λέγεται πλέον ρητά. */}
      {icalPropertyId && icalFeedsFailed && (
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{G ? G.theSavedLinksCouldn : 'Οι αποθηκευμένοι σύνδεσμοι δεν διαβάστηκαν. Δεν ξέρουμε αν υπάρχει ήδη σύνδεσμος για αυτό το ακίνητο ούτε αν πέτυχε ο τελευταίος συγχρονισμός.'}{' '}
          <LinkBtn onClick={() => { void loadIcalFeeds(); }}>{G ? G.tryAgain2 : 'Δοκίμασε ξανά'}</LinkBtn>
        </div>
      )}
      {/* Αποθηκευμένοι σύνδεσμοι (ανά επιλεγμένο ακίνητο) */}
      {icalPropertyId && icalFeeds.filter(f => f.property_id === icalPropertyId).length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {icalFeeds.filter(f => f.property_id === icalPropertyId).map(f => (
            <div key={f.id} style={{ background: 'var(--surface-raised)', border: '1px solid var(--border-raised)', borderRadius: T.radius.card, padding: 12, boxShadow: 'var(--highlight-inset), var(--elev-1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                  <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text-primary)' }}>{f.channel === 'airbnb' ? 'Airbnb' : f.channel === 'booking' ? 'Booking' : (G ? G.other2 : 'Άλλο')}</div>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.url}</div>
                  <div style={{ fontSize: 'var(--fs-xs)', color: f.last_status?.startsWith('error') ? 'var(--negative)' : 'var(--text-secondary)', marginTop: 4 }}>
                    {f.last_synced_at ? (G ? G.lastSync(fd(f.last_synced_at), f.last_status ? ` · ${f.last_status}` : '') : `Τελευταίος συγχρονισμός: ${fd(f.last_synced_at)}${f.last_status ? ` · ${f.last_status}` : ''}`) : (G ? G.notSyncedYet : 'Δεν έχει συγχρονιστεί ακόμη')}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center', fontSize: 12 }}>
                  <Btn onClick={() => syncIcalNow(f.property_id)} disabled={icalBusy}>{G ? G.syncNow : 'Συγχρονισμός τώρα'}</Btn>
                  <LinkBtn tone="quiet" onClick={() => delIcalFeed(f)}>{G ? G.remove2 : 'Αφαίρεση'}</LinkBtn>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {icalMsg && <div style={{ fontSize: 12, color: icalMsg.error ? 'var(--negative)' : 'var(--text-secondary)', lineHeight: 1.5 }}>{icalMsg.text}</div>}
      {icalEvents && <Toggle on={icalIncludeBlocked} onChange={setIcalIncludeBlocked} label={G ? G.alsoBlockedDates : 'Και τα μπλοκαρίσματα ημερομηνιών'} />}
      {/* Η ΠΡΟΕΠΙΣΚΟΠΗΣΗ ΕΞΩ ΑΠΟ ΤΟ «ΓΙΑ ΠΡΟΧΩΡΗΜΕΝΟΥΣ». Τη γεμίζει και το «Δες
          πρώτα τις κρατήσεις»· μέσα σε κλειστή ενότητα δεν θα φαινόταν.
          Υπολογίζεται ΜΟΝΟ με ανοιχτό το παράθυρο: το `icalEvents` δεν
          καθαρίζεται στο κλείσιμο, οπότε χωρίς τον έλεγχο `icalOpen` το
          `icalToStayDrafts` ξανάτρεχε σε κάθε απόδοση της καρτέλας. */}
      {icalOpen && icalEvents && (() => {
        // Η ΠΡΟΕΠΙΣΚΟΠΗΣΗ ΔΕΙΧΝΕΙ ΟΣΑ ΘΑ ΜΠΟΥΝ, ΟΧΙ ΟΣΑ ΔΙΑΒΑΣΤΗΚΑΝ. Οι
        // ακυρωμένες μετριούνται χωριστά και φαίνονται: ο ιδιοκτήτης που
        // βλέπει «τρεις κρατήσεις» στο Airbnb και «δύο» εδώ πρέπει να
        // καταλάβει γιατί, αλλιώς νομίζει ότι χάθηκε μία.
        const oles = icalToStayDrafts(icalEvents, { propertyId: icalPropertyId || 'x', channel: icalChannel });
        const akyromenes = oles.filter(d => d.cancelled);
        const drafts = oles.filter(d => !d.cancelled);
        const bookings = drafts.filter(d => !d.blocked);
        const blocks = drafts.filter(d => d.blocked);
        const toImport = icalIncludeBlocked ? drafts : bookings;
        const nights = toImport.reduce((s, d) => s + d.nights, 0);
        return (
          <div style={{ background: 'var(--bg-base)', boxShadow: 'var(--well-inset)', borderRadius: T.radius.inner, padding: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 120px), 1fr))', gap: 10, marginBottom: 12 }}>
              {statTile((G ? G.bookings : 'Κρατήσεις'), String(bookings.length))}
              {statTile((G ? G.blockedDates : 'Μπλοκαρίσματα'), String(blocks.length))}
              {statTile((G ? G.nightsToImport : 'Νύχτες προς εισαγωγή'), String(nights))}
              {akyromenes.length > 0 && statTile((G ? G.cancelled : 'Ακυρωμένες'), String(akyromenes.length))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
              {toImport.slice(0, 40).map((d, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12, color: 'var(--text-secondary)', padding: '6px 10px', background: 'var(--surface-raised)', border: '1px solid var(--border-raised)', borderRadius: T.radius.chip }}>
                  <span>{fd(d.check_in)}{G ? G.to : ' έως '}{fd(d.check_out)}</span>
                  <span style={{ color: 'var(--text-tertiary)' }}>{d.nights} {d.nights === 1 ? (G ? G.night : 'νύχτα') : (G ? G.nights5 : 'νύχτες')}{d.blocked ? (G ? G.blocked : ' · μπλοκάρισμα') : ''}</span>
                </div>
              ))}
              {toImport.length > 40 && <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', textAlign: 'center', padding: 4 }}>{G ? G.andMore(toImport.length - 40) : <>και άλλες {toImport.length - 40}…</>}</div>}
            </div>
          </div>
        );
      })()}

      {/* Η ΕΠΙΚΟΛΛΗΣΗ ΤΟΥ ΑΡΧΕΙΟΥ ΠΑΕΙ ΣΤΟ «ΓΙΑ ΠΡΟΧΩΡΗΜΕΝΟΥΣ» (εύρημα 6). Χρειάζεται
          μόνο όταν η πλατφόρμα δεν δίνει σύνδεσμο ή ο σύνδεσμος δεν ανακτάται. */}
      <Disclosure summary={G ? G.forAdvancedUsers : 'Για προχωρημένους'}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: T.sp.sm }}>
          <Textarea label={G ? G.pasteTheCalendarFile : 'Επικόλληση αρχείου ημερολογίου (.ics)'} value={icalText} onChange={setIcalText} rows={5} />
          <div><Btn variant="secondary" onClick={parseIcalInput} disabled={icalBusy}>{G ? G.readTheFile : 'Ανάγνωση αρχείου'}</Btn></div>
        </div>
      </Disclosure>
    </div>
    </Modal>
  )
}
