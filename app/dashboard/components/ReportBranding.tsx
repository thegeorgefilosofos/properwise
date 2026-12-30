'use client';

import { Dots } from '@/components/DotRow';
import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, TT, Btn, InfoBanner, Card, SecHdr, fixedCols, RuntimeImg, Skeleton } from '@/components/Theme';
import { TextInput, Toggle } from './UIComponents';
import { PLANS, type PlanId } from '@/lib/billing/plans';
import { planAtLeast, FEATURE_MIN_PLAN } from '@/lib/billing/entitlements';
import { sanitizeAccent, sanitizeLogo, DEFAULT_ACCENT } from '@/lib/reportBranding';
import { INK, INK_MUTED, PAPER } from '@/lib/print/ink';
import { failed } from '@/lib/core/dbError';
import { displayPhone } from '@/lib/core/greek';
import { BRAND_MARK_DATA_URL } from '@/lib/brand/mark';
import { useAppEn } from '@/lib/i18n/appEn';
import { looksLikePhone } from '@/lib/core/phone';
import { FIELD_SAY } from './contacts/model';
import { emailProblem, normalizeEmail, EMAIL_MSG } from '@/lib/auth/emailCheck';

const MAX_LOGO_BYTES = 500_000;

export default function ReportBranding({ userId, plan, onUpgrade }: { userId: string; plan: PlanId; onUpgrade: () => void }) {
  const AC = useAppEn('account');
  const ER = useAppEn('errors');
  // Το μήνυμα φτάνει στο εφέ της φόρτωσης από ref: το λεξικό δεν ξανατρέχει την ανάγνωση.
  const en = useRef({ AC, ER });
  useEffect(() => { en.current = { AC, ER } });
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [enabled, setEnabled] = useState(true);
  const [companyName, setCompanyName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [accent, setAccent] = useState(DEFAULT_ACCENT);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [emailLeft, setEmailLeft] = useState(false);
  const [phoneLeft, setPhoneLeft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  // ΑΝ Η ΑΝΑΓΝΩΣΗ ΑΠΕΤΥΧΕ, Η ΦΟΡΜΑ ΔΕΝ ΕΧΕΙ ΔΙΚΑΙΩΜΑ ΝΑ ΓΡΑΨΕΙ. Τα πεδία μένουν
  // στις αρχικές τους τιμές — κενή επωνυμία, χωρίς λογότυπο — που ΔΕΝ είναι οι
  // αποθηκευμένες· είναι απλώς άδεια. Ενα «Αποθήκευση» πάνω σε αυτά σβήνει το
  // λογότυπο και τα στοιχεία της επιχείρησης με upsert, χωρίς να το ζητήσει
  // κανείς. Οσο δεν ξέρουμε τι υπάρχει, δεν το αντικαθιστούμε.
  const [loadError, setLoadError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      // ΤΟ ΠΑΚΕΤΟ ΔΙΑΒΑΖΟΤΑΝ ΞΑΝΑ ΚΑΙ ΑΛΛΙΩΣ. Η οθόνη ρωτούσε μόνη της το
      // `billing_profiles.plan` — το ΒΑΣΙΚΟ πακέτο, χωρίς τη δοκιμή, χωρίς τους
      // δωρεάν μήνες της πρόσκλησης, χωρίς την ιδιότητα του συνεργάτη. Δηλαδή
      // ο δοκιμαστής, ο προσκεκλημένος και ο συνεργάτης έβλεπαν κλειδωμένη μια
      // δυνατότητα που είχαν, ενώ κάθε άλλη οθόνη τους την έδινε. Το ενεργό
      // πακέτο υπολογίζεται ΜΙΑ φορά, στη σελίδα και κατεβαίνει ως ιδιότητα.
      const { data: rb, error: rbErr } = await supabase.from('report_branding').select('*').eq('user_id', userId).maybeSingle();
      if (rbErr) {
        const { AC: A, ER: E } = en.current;
        setLoadError((A && E ? E.failed(A.theBrandingCouldnT, rbErr) : failed('Η επωνυμία δεν διαβάστηκε', rbErr)));
        setLoading(false);
        return;
      }
      if (rb) {
        setEnabled(rb.enabled !== false);
        setCompanyName((rb.company_name as string) || '');
        setLogoUrl(sanitizeLogo(rb.logo_url as string));
        setAccent(sanitizeAccent(rb.accent_color as string));
        setPhone((rb.phone as string) || '');
        setEmail((rb.email as string) || '');
      }
      setLoading(false);
    })();
  }, [userId, supabase]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setError((AC ? AC.theFileIsnT : 'Το αρχείο δεν είναι εικόνα PNG, JPG ή WebP.')); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 320;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) { setError((AC ? AC.theImageCouldnT : 'Η εικόνα δεν επεξεργάστηκε. Δοκίμασε άλλο αρχείο.')); return; }
        ctx.drawImage(img, 0, 0, w, h);
        const out = canvas.toDataURL('image/png');
        if (out.length > MAX_LOGO_BYTES) { setError((AC ? AC.theFileIsToo : 'Το αρχείο είναι πολύ μεγάλο. Διάλεξε εικόνα έως 500 KB.')); return; }
        setLogoUrl(out);
      };
      img.onerror = () => setError((AC ? AC.theFileIsnT : 'Το αρχείο δεν είναι εικόνα PNG, JPG ή WebP.'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Η διεύθυνση τυπώνεται σε επίσημο PDF: λάθος εδώ σημαίνει έγγραφο στο οποίο κανείς
  // δεν μπορεί να απαντήσει. Κενό επιτρέπεται, το πεδίο είναι προαιρετικό.
  const badEmail = email.trim() ? emailProblem(email) : null;
  const badPhone = !!phone.trim() && !looksLikePhone(phone);

  const save = async () => {
    if (badEmail || badPhone) { setEmailLeft(true); setPhoneLeft(true); return; }
    setSaving(true); setError('');
    const { error: err } = await supabase.from('report_branding').upsert({
      user_id: userId, enabled, company_name: companyName.trim() || null,
      logo_url: logoUrl || null, accent_color: sanitizeAccent(accent),
      phone: phone.trim() || null, email: normalizeEmail(email) || null, updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    setSaving(false);
    if (err) { setError((AC && ER ? ER.failed(AC.theBrandingWasnT, err) : failed('Η επωνυμία δεν αποθηκεύτηκε', err))); return; }
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  if (loading) return <Skeleton rows={4} h={44} r={T.radius.inner} style={{ padding: T.sp.lg }} label={AC ? AC.loading : undefined} />;

  // ΤΟ «ΔΙΑΦΟΡΕΤΙΚΟ ΑΠΟ agency» ΕΚΛΕΙΝΕ ΕΞΩ ΤΟΝ ΑΚΡΙΒΟΤΕΡΟ ΣΥΝΔΡΟΜΗΤΗ.
  // Ο κάτοχος του «Επαγγελματίας+» πληρώνει 79,90€ τον μήνα για ένα πακέτο που
  // ΠΕΡΙΛΑΜΒΑΝΕΙ ό,τι έχει ο «Επαγγελματίας» — και έβλεπε κλειδωμένη οθόνη που
  // του πρότεινε να αναβαθμίσει σε ΦΘΗΝΟΤΕΡΟ πακέτο. Η ισότητα είναι λάθος
  // εργαλείο για κλίμακα: η ερώτηση είναι «φτάνει το επίπεδό του;» και την
  // απαντά το planAtLeast, όπως σε κάθε άλλο κλείδωμα της εφαρμογής.
  const minPlan = FEATURE_MIN_PLAN.report_branding;
  if (!planAtLeast(plan, minPlan)) {
    return (
      <Card>
        <SecHdr label={AC ? AC.brandingOnReports : 'Επωνυμία στις αναφορές'} />
        <InfoBanner tone="info">{AC ? AC.availableFromThe : 'Διαθέσιμο από το πακέτο «'}{AC ? AC.planName(minPlan) : PLANS[minPlan].name}{AC ? AC.planWithTheUpgrade : '». Με την αναβάθμιση, κάθε εκτυπώσιμο PDF φέρει το λογότυπο, τα στοιχεία και τα χρώματα της επιχείρησης.'}</InfoBanner>
        <div style={{ marginTop: 14 }}><Btn variant="primary" onClick={onUpgrade}>{AC ? AC.seeThePlans : 'Δες τα πακέτα'}</Btn></div>
      </Card>
    );
  }

  const previewName = companyName.trim() || (AC ? AC.yourBusinessName : 'Η επωνυμία σου');
  const contact = [badPhone ? '' : displayPhone(phone), badEmail ? '' : email.trim()].filter(Boolean).join(' · ');

  // ═══════════════════════════════════════════════════════════════════════
  // ΤΕΣΣΕΡΙΣ ΚΑΡΤΕΣ ΓΙΑ ΜΙΑ ΡΥΘΜΙΣΗ
  // ───────────────────────────────────────────────────────────────────────
  // Η οθόνη απαντά σε ΕΝΑ ερώτημα: «πώς δείχνουν οι αναφορές μου». Το έσπαγε
  // σε τέσσερα κουτιά με τέσσερα περιγράμματα, τέσσερις σκιές και τέσσερις
  // κεφαλίδες — «Επωνυμία», «Λογότυπο», «Χρώμα», «Προεπισκόπηση» — δηλαδή
  // τέσσερα σύνορα εκεί που δεν υπάρχει κανένα. Το κάθε κουτί έλεγε ένα πεδίο.
  //
  // Ενα κουτί, τέσσερις σειρές, λεπτές γραμμές αντί για περιγράμματα. Η
  // ιεραρχία λέγεται με το ΔΙΑΣΤΗΜΑ και το βάρος, όχι με σχήματα.
  //
  // Η ΠΡΟΕΠΙΣΚΟΠΗΣΗ ΔΕΝ ΕΙΝΑΙ ΕΝΟΤΗΤΑ, ΕΙΝΑΙ Η ΑΠΑΝΤΗΣΗ. Είχε δική της κάρτα
  // και δικό της όνομα, σαν να ήταν ακόμη μία ρύθμιση. Κάθεται τώρα δίπλα στα
  // χειριστήρια σε πλατιά οθόνη, ώστε η αλλαγή και το αποτέλεσμα να είναι στο
  // ίδιο βλέμμα και από κάτω σε στενή.
  //
  // ΚΑΙ ΤΟ ΚΟΥΜΠΙ ΑΝΑΣΑΙΝΕΙ. Ηταν κολλημένο στο κάτω περίγραμμα της τελευταίας
  // κάρτας — δηλαδή διαβαζόταν ως μέρος της, ενώ αποθηκεύει ΟΛΗ την οθόνη.
  // ═══════════════════════════════════════════════════════════════════════
  const line: React.CSSProperties = { height: 1, background: 'var(--border-subtle)', margin: '18px 0' };
  const rowLabel: React.CSSProperties = { ...TT.label, fontSize: 'var(--fs-xs)', marginBottom: 10 };

  return (
    <div>
      <Card pad="lg">
        <SecHdr label={AC ? AC.brandingOnReports : 'Επωνυμία στις αναφορές'}
          sub={AC ? AC.whateverYouSetHere : 'Ό,τι ορίζεις εδώ μπαίνει στην κεφαλίδα κάθε PDF που στέλνεις'} />

        <Toggle on={enabled} onChange={setEnabled} label={AC ? AC.showMyBrandingOn : 'Εμφάνιση της επωνυμίας στις αναφορές'} />

        <div style={line} />

        {/* ΤΡΙΑ ΠΕΔΙΑ, ΜΙΑ ΣΕΙΡΑ. Το `formGrid` κόβει κάθε στήλη σε σταθερό
            μέγιστο και γεμίζει με `auto-fill`: τα τρία έβγαιναν δύο πάνω και
            ένα κάτω, με τη μισή σειρά άδεια δεξιά της. Είναι τα στοιχεία
            επικοινωνίας ΕΝΟΣ γραφείου, δηλαδή ένα πράγμα: μπαίνουν μαζί και
            μοιράζονται ίσα το πλάτος. Σε στενή οθόνη πέφτουν και τα τρία σε
            μία στήλη, ποτέ σε δύο και ένα. */}
        <div {...fixedCols(3, 14, 'start', '', 1)}>
          <TextInput label={AC ? AC.businessOrOfficeName : 'Επωνυμία ή όνομα γραφείου'} value={companyName} onChange={setCompanyName} placeholder={AC ? AC.realEstateOffice : 'Γραφείο ακινήτων'} />
          <div onBlur={() => setPhoneLeft(true)}>
            <TextInput label={AC ? AC.contactPhone : 'Τηλέφωνο επικοινωνίας'} value={phone} onChange={setPhone} placeholder="210 0000000" />
            {phoneLeft && badPhone && <p role="alert" style={{ ...TT.caption, margin: '6px 0 0', color: 'var(--negative)' }}>{AC ? AC.contactPhoneInvalid : FIELD_SAY.badPhone}</p>}
          </div>
          <div onBlur={() => setEmailLeft(true)}>
            <TextInput label={AC ? AC.contactEmail : 'Ηλεκτρονικό ταχυδρομείο επικοινωνίας'} value={email} onChange={setEmail} placeholder="info@example.gr" />
            {emailLeft && badEmail && <p role="alert" style={{ ...TT.caption, margin: '6px 0 0', color: 'var(--negative)' }}>{AC ? AC.contactEmailInvalid : EMAIL_MSG[badEmail]}</p>}
          </div>
        </div>

        <div style={line} />

        {/* Λογότυπο και χρώμα είναι ΤΟ ΙΔΙΟ ΠΡΑΓΜΑ — η οπτική ταυτότητα — και
            κάθονται στην ίδια σειρά. Ηταν δύο κάρτες, η μία κάτω από την άλλη. */}
        <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div style={{ minWidth: 220 }}>
            <div style={rowLabel}>{AC ? AC.logo : 'Λογότυπο'}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              {logoUrl && <RuntimeImg src={logoUrl} alt={AC ? AC.businessLogo : 'Λογότυπο επιχείρησης'} style={{ height: 40, width: 'auto', maxWidth: 160, objectFit: 'contain', background: 'var(--bg-base)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, padding: 4 }} />}
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} style={{ display: 'none' }} />
              <Btn variant="secondary" size="lg" onClick={() => fileRef.current?.click()}>{logoUrl ? (AC ? AC.change2 : 'Αλλαγή') : (AC ? AC.uploadALogo : 'Ανέβασε λογότυπο')}</Btn>
              {logoUrl && <Btn variant="ghost" onClick={() => setLogoUrl('')}>{AC ? AC.remove2 : 'Αφαίρεση'}</Btn>}
            </div>
            {/* Ηταν τρεις προτάσεις σε δική της παράγραφο. Οι περιορισμοί του
                αρχείου είναι υποσημείωση, όχι οδηγία. */}
            <div style={{ ...TT.caption, marginTop: 8 }}><Dots>{AC ? AC.pngJpgOrWebp : 'PNG, JPG ή WebP · έως 500 KB · μειώνεται αυτόματα'}</Dots></div>
          </div>

          <div>
            <div style={rowLabel}>{AC ? AC.color : 'Χρώμα'}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="color" value={sanitizeAccent(accent)} onChange={e => setAccent(e.target.value)}
                aria-label={AC ? AC.brandColor : 'Χρώμα επωνυμίας'}
                /* Το δείγμα χρώματος ήταν 44 δίπλα σε πεδίο 40: δύο εικονοστοιχεία
                   ψηλότερο και ορατά μεγαλύτερο στην ίδια σειρά, ενώ η διπλανή στήλη
                   («Λογότυπο») είχε το κουμπί της δύο πιο πάνω. Το `T.h.lg` δίνει 40
                   στο ποντίκι και 44 στο δάχτυλο, από τον καθολικό κανόνα. */
                style={{ width: T.h.lg, height: T.h.lg, border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, background: 'transparent', cursor: 'pointer', padding: 4, flexShrink: 0, boxSizing: 'border-box' }} />
              <div style={{ width: 132 }}>
                {/* ΤΟ ΠΕΔΙΟ ΕΙΧΕ ΚΕΝΗ ΕΤΙΚΕΤΑ ΚΑΙ ΚΑΝΕΝΑ ΟΝΟΜΑ. Δίπλα του ο επιλογέας
                    χρώματος έχει `aria-label` και αυτό δεν είχε τίποτα: ο αναγνώστης
                    οθόνης ανακοίνωνε «πεδίο κειμένου» χωρίς να λέει ποιου πράγματος.
                    Η ετικέτα μένει κενή επίτηδες (το λέει ο τίτλος από πάνω), οπότε
                    το όνομα δίνεται με `ariaLabel` — που το `TextInput` δέχεται ήδη. */}
                <TextInput label="" ariaLabel={AC ? AC.brandColorCode : 'Κωδικός χρώματος επωνυμίας'} value={accent} onChange={v => setAccent(v)} placeholder={DEFAULT_ACCENT} />
              </div>
            </div>
          </div>
        </div>

        <div style={line} />

        <div style={rowLabel}>{AC ? AC.thisIsHowIt : 'Έτσι θα φαίνεται'}</div>
        <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 10, overflow: 'hidden', background: PAPER }}>
          <div style={{ height: 4, background: sanitizeAccent(accent) }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 18px', borderBottom: `2px solid ${sanitizeAccent(accent)}` }}>
            {logoUrl
              ? <RuntimeImg src={logoUrl} alt={AC ? AC.businessLogo : 'Λογότυπο επιχείρησης'} style={{ height: 34, width: 'auto', maxWidth: 150, objectFit: 'contain' }} />
              /* Η ΠΡΟΕΠΙΣΚΟΠΗΣΗ ΔΕΙΧΝΕΙ ΟΤΙ ΘΑ ΤΥΠΩΘΕΙ. Εδώ έμπαινε το αρχικό
                 γράμμα της επωνυμίας σε έγχρωμο τετράγωνο, ενώ το PDF τύπωνε
                 σταθερά «P»: η προεπισκόπηση έλεγε άλλα από το αρχείο. Και τα
                 δύο δείχνουν πλέον το ΙΔΙΟ σήμα, από την ίδια πηγή. */
              : <RuntimeImg src={BRAND_MARK_DATA_URL} alt={AC ? AC.properwiseMark : 'Σήμα PROPERWISE'} style={{ height: 34, width: 34, objectFit: 'contain' }} />}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: INK, fontFamily: T.font.sans }}>{previewName}</div>
              <div lang={AC ? 'el' : undefined} style={{ fontSize: 'var(--fs-xs)', color: INK_MUTED, fontFamily: T.font.sans }}>Αναφορά ακινήτου</div>
              {contact && <div style={{ fontSize: 'var(--fs-xs)', color: INK_MUTED, fontFamily: T.font.sans, marginTop: 2 }}>{contact}</div>}
            </div>
          </div>
        </div>

        {/* ── ΤΟ ΣΦΑΛΜΑ ΚΑΙ ΤΟ ΚΟΥΜΠΙ ΜΕΣΑ ΣΤΗΝ ΚΑΡΤΑ ΤΟΥΣ ────────────────────
            Ηταν έξω από την Card, δηλαδή ένα κουμπί που αιωρούνταν ανάμεσα σε
            δύο ενότητες: από πάνω το τέλος της μιας κάρτας, από κάτω η κεφαλίδα
            της επόμενης και το κουμπί κολλητά πάνω της. Καμία άλλη ενότητα των
            Ρυθμίσεων δεν κάνει κάτι τέτοιο — οι ενέργειες κάθε ενότητας ζουν
            ΜΕΣΑ στην κάρτα της και η κάρτα κρατά τον ρυθμό των αποστάσεων. */}
        {loadError && <div style={{ marginTop: 16 }}><InfoBanner tone="negative">{loadError}{AC ? AC.refreshThePageUntil2 : ' Ανανέωσε τη σελίδα· ώσπου να διαβαστεί, η αποθήκευση μένει κλειστή ώστε να μη γραφτούν κενά πάνω στα στοιχεία.'}</InfoBanner></div>}
        {error && <div style={{ marginTop: 16 }}><InfoBanner tone="warning">{error}</InfoBanner></div>}
        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
          <Btn variant="primary" onClick={save} disabled={saving || !!loadError}>{saving ? (AC ? AC.saving3 : 'Αποθήκευση…') : saved ? (AC ? AC.saved2 : 'Αποθηκεύτηκε') : (AC ? AC.saveBranding : 'Αποθήκευση επωνυμίας')}</Btn>
        </div>
      </Card>
    </div>
  );
}
