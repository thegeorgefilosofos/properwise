'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Η ΕΝΗΜΕΡΩΣΗ ΓΙΑ ΤΟΥΣ ΟΡΟΥΣ, ΜΙΑ ΦΟΡΑ ΑΝΑ ΕΚΔΟΣΗ
// ─────────────────────────────────────────────────────────────────────────
// Μία γραμμή, χωρίς πλαίσιο, με «Εντάξει» (29/11/2026), κάτω από την κεφαλίδα της Επισκόπησης.
// Το κλείσιμο γράφεται στα στοιχεία του λογαριασμού (`policy_notice_seen`),
// ώστε να μη ζητηθεί ξανά σε άλλη συσκευή και να μένει ίχνος ότι η ενημέρωση
// δόθηκε. Το τοπικό αντίγραφο κρατά το πλαίσιο κλειστό αν η εγγραφή αργήσει.
// Ποιος τη βλέπει το κρίνει το lib/legal/policyNotice.ts.
//
// ΣΤΗΝ ΕΚΔΟΣΗ ΤΩΝ ΛΟΓΙΣΤΙΚΩΝ ΓΡΑΦΕΙΩΝ (ΑΠ-11) ο ιδιοκτήτης με λογαριασμό από
// πριν βλέπει πρώτα τη δική του γραμμή· οι δύο προτάσεις και ο σύνδεσμος
// ανοίγουν με το «Τι άλλαξε». Ίδιος μηχανισμός, δικό της ίχνος
// (`firm_notice_seen`)· το «Εντάξει» κλείνει μόνο αυτή και, αν εκκρεμεί,
// εμφανίζεται μετά η γενική γραμμή της τρέχουσας έκδοσης.
// ═══════════════════════════════════════════════════════════════════════════

import { Dots } from '@/components/DotRow';
import { sendToAccountant, ACCOUNTANT_SEND_LABEL } from './accountantSend'
import { useAppEn } from '@/lib/i18n/appEn'
import { localHref } from '@/lib/i18n/paths'
import { useEffect, useState, type ReactNode } from 'react';
import { createClient } from '@/lib/supabase/client';
import { T, LinkBtn, Btn } from '@/components/Theme';
import { POLICY_VERSION } from '@/lib/legal/identity';
import {
  POLICY_NOTICE_LEDE, POLICY_NOTICE_KEY, policyNoticeDue, policyNoticeCopy, type PolicyMeta, type PolicyNoticeCopy,
  FIRM_NOTICE_TITLE, FIRM_NOTICE_BODY, FIRM_NOTICE_HREF, FIRM_NOTICE_KEY, FIRM_NOTICE_VERSION, firmNoticeDue, type NoticeUser,
} from '@/lib/legal/policyNotice';

export default function PolicyNotice() {
  // Στα αγγλικά όταν η εφαρμογή είναι στα αγγλικά (overview.ts). Η περίληψη των
  // αλλαγών μένει ελληνική και το λέει· οι σύνδεσμοι πάνε στα αγγλικά κείμενα (Μ16, 23/11/2026).
  const O = useAppEn('overview');
  const P = O?.policyNotice;
  const supabase = createClient();
  const [show, setShow] = useState(false);
  const [firm, setFirm] = useState(false);
  const [line, setLine] = useState(false);
  const [open, setOpen] = useState(false);
  // Τι λέει η γραμμή: εξαρτάται από το τι έχει ήδη δει ο χρήστης (lib/legal/policyNotice.ts).
  const [copy, setCopy] = useState<PolicyNoticeCopy | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        let local: string | null = null;
        let localFirm: string | null = null;
        try { local = localStorage.getItem(POLICY_NOTICE_KEY); localFirm = localStorage.getItem(FIRM_NOTICE_KEY); } catch { /* ιδιωτικό παράθυρο */ }
        if (local === POLICY_VERSION && localFirm === FIRM_NOTICE_VERSION) return;
        // Χωρίς απάντηση για τον λογαριασμό δεν κρίνεται τίποτα: το πλαίσιο
        // μένει κλειστό και ξαναρωτά στην επόμενη φόρτωση.
        const { data, error } = await supabase.auth.getUser();
        if (error || !alive) return;
        const card = firmNoticeDue(data.user as NoticeUser | null, localFirm);
        const meta = data.user?.user_metadata as PolicyMeta | undefined;
        const due = policyNoticeDue(meta, local);
        setFirm(card); setLine(due); setCopy(policyNoticeCopy(meta, local));
        if (card || due) setShow(true);
      } catch { /* σιωπηλά: χωρίς λογαριασμό δεν υπάρχει ενημέρωση */ }
    })();
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!show || !copy) return null;

  const dismiss = () => {
    try { localStorage.setItem(POLICY_NOTICE_KEY, POLICY_VERSION); } catch { /* noop */ }
    setShow(false);
    void supabase.auth.updateUser({ data: { policy_notice_seen: POLICY_VERSION, policy_notice_seen_at: new Date().toISOString() } })
      .catch(() => { /* το τοπικό αντίγραφο αρκεί ως την επόμενη φορά */ });
  };

  // Η κάρτα κλείνει μόνο τον εαυτό της· η γενική γραμμή, αν εκκρεμεί, ακολουθεί.
  const dismissFirm = () => {
    try { localStorage.setItem(FIRM_NOTICE_KEY, FIRM_NOTICE_VERSION); } catch { /* noop */ }
    setFirm(false); setOpen(false);
    if (!line) setShow(false);
    void supabase.auth.updateUser({ data: { firm_notice_seen: FIRM_NOTICE_VERSION, firm_notice_seen_at: new Date().toISOString() } })
      .catch(() => { /* το τοπικό αντίγραφο αρκεί ως την επόμενη φορά */ });
  };

  // ═══ ΜΙΑ ΗΣΥΧΗ ΓΡΑΜΜΗ ΜΕ «ΕΝΤΑΞΕΙ» (απόφαση ιδιοκτήτη 29/11/2026, «Πιο απλό, 3») ═══
  // Ηταν πλαίσιο με «×» για τους Όρους και κάρτα με τρία κουμπιά για τα
  // γραφεία. Τώρα και τα δύο είναι μία γραμμή κειμένου χωρίς πλαίσιο: τι
  // άλλαξε, «Τι άλλαξε» για όποιον θέλει να διαβάσει και «Εντάξει». Αλλάζει
  // μόνο η εικόνα. Το ίχνος μένει ίδιο: το «Εντάξει» γράφει στον λογαριασμό
  // την έκδοση και την ώρα (`policy_notice_seen`, `firm_notice_seen` με
  // `_at`), όπως έγραφε το «×». Κανένα κείμενο των Όρων δεν αλλάζει εδώ.
  const quietLine = (title: string, aria: string, onOk: () => void, more: ReactNode) => (
    // ΧΩΡΙΣ ΚΟΥΚΚΙΔΑ, ΣΤΟ ΜΕΓΕΘΟΣ ΣΗΜΕΙΩΣΗΣ (σχέδιο 9): λεπτή γραμμή στην κορυφή
    // της αρχικής, όχι τρίτο είδος ειδοποίησης στη μέση της ροής.
    // ΠΛΩΤΗ ΚΑΡΤΑ, ΟΧΙ ΓΡΑΜΜΗ ΠΑΝΩ ΑΠΟ ΤΟΝ ΑΡΙΘΜΟ (κριτική σχεδίασης, 10/12/2026).
    // Η ενημέρωση καθόταν στην κορυφή της Επισκόπησης, πριν από το καθαρό της
    // χρονιάς. Τώρα κάθεται πάνω από το κουμπί της Νόας και μένει ώσπου να
    // πατηθεί το «Εντάξει»: είναι ενημέρωση για τους Όρους και δεν σβήνει μόνη.
    <section aria-label={aria} className="policy-toast">
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.5, margin: 0 }}>
          <Dots><strong style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{title}</strong>{' '}
          {/* `po-tap-inline`: μέσα σε πρόταση, άρα τα 44 της αφής από ψευδοστοιχείο
              και όχι από δάπεδο ύψους που θα άνοιγε τη γραμμή (app/globals.css). */}
          <LinkBtn className="po-tap-inline" tone="quiet" onClick={() => setOpen(o => !o)}>{open ? (P ? P.hide : 'Απόκρυψη') : (P ? P.open : 'Τι άλλαξε')}</LinkBtn>
          {' · '}
          <LinkBtn className="po-tap-inline" onClick={onOk}>{P ? P.ok : 'Εντάξει'}</LinkBtn></Dots>
        </p>
        {open && more}
      </div>
    </section>
  );

  if (firm) return quietLine(P ? P.firmTitle : FIRM_NOTICE_TITLE, P ? P.firmTitle : FIRM_NOTICE_TITLE, dismissFirm, (
    <div style={{ margin: `${T.sp.sm}px 0 0`, maxWidth: '72ch' }}>
      <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.6, margin: 0 }}>
        {P ? P.firmBody : FIRM_NOTICE_BODY}{' '}
        <a href={P ? localHref('en', FIRM_NOTICE_HREF) : FIRM_NOTICE_HREF} target="_blank" rel="noreferrer" style={{ color: 'var(--text-primary)', textDecorationLine: 'underline', textUnderlineOffset: 3, textDecorationThickness: 1 }}>{P ? P.whatChanged : 'Δες τι άλλαξε'}</a>
      </p>
      {/* Η ενέργεια μένει, δευτερεύουσα: οδηγεί εκεί όπου δίνεται η πρόσβαση (17/11/2026). */}
      <div style={{ marginTop: T.sp.sm }}>
        <Btn variant="ghost" onClick={() => { dismissFirm(); sendToAccountant(); }}>{O ? O.accountantSend : ACCOUNTANT_SEND_LABEL}</Btn>
      </div>
    </div>
  ));

  return quietLine(P ? P.short : copy.short, P ? P.aria : 'Τι άλλαξε στους όρους χρήσης', dismiss, (
    <p style={{ fontSize: 'var(--fs-note)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.6, margin: `${T.sp.sm}px 0 0`, maxWidth: '78ch' }}>
      {P && <span lang="en" style={{ display: 'block', marginBottom: 4 }}>{P.greekNote}</span>}
      <span lang="el">{copy.headline} {POLICY_NOTICE_LEDE} {copy.summary}</span>{' '}
      <a href={P ? localHref('en', copy.href) : copy.href} target="_blank" rel="noreferrer" style={{ color: 'var(--text-primary)', textDecorationLine: 'underline', textUnderlineOffset: 3, textDecorationThickness: 1 }}>{P ? (copy.href === '/terms' ? P.termsLink : P.privacyLink) : copy.hrefLabel}</a>
    </p>
  ));
}
