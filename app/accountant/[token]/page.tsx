'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΠΥΛΗ ΛΟΓΙΣΤΗ: Η ΚΑΤΑΣΤΑΣΗ ΜΙΑΣ ΧΡΗΣΗΣ, ΜΕ ΑΡΧΕΙΟ
// ─────────────────────────────────────────────────────────────────────────
// Read-only, χωρίς λογαριασμό. Διαβάζει μέσω `get_accountant_data` την εικόνα
// εσόδων και δαπανών ανά ακίνητο για μία χρήση.
//
// ΤΡΙΑ ΠΡΑΓΜΑΤΑ ΑΛΛΑΞΑΝ ΕΔΩ ΚΑΙ ΤΑ ΤΡΙΑ ΕΙΝΑΙ ΟΥΣΙΑ:
//
// 1. Η ΟΘΟΝΗ ΔΕΝ ΚΑΤΕΒΑΖΕ ΤΙΠΟΤΑ. Ο λογιστής διάβαζε νούμερα και τα
//    ξαναπληκτρολογούσε στο πρόγραμμά του. Τώρα φεύγει .xlsx με ζωντανά
//    αριθμητικά κελιά: γραμμή ανά ακίνητο (εκεί πάει το Ε2), αναλυτικές
//    δαπάνες, αναλυτικές διαμονές και τι λείπει. Ο υπολογισμός είναι ο ΙΔΙΟΣ
//    με της οθόνης — ζει στο app/accountant/statement.ts — ώστε να μην υπάρξει
//    ποτέ οθόνη που λέει άλλο ποσό από το αρχείο που κατεβαίνει από αυτήν.
//
// 2. Η ΟΘΟΝΗ ΕΛΕΓΕ ΤΟ ΑΝΤΙΘΕΤΟ ΑΠΟ ΟΣΑ ΕΝΝΟΟΥΣΕ. «Κανένα ακίνητο χωρίς
//    καταχωρημένη είσπραξη: Διαμέρισμα Παγκράτι, Στούντιο Κουκάκι» — δηλαδή
//    «όλα εντάξει», ακολουθούμενο από τη λίστα αυτών που δεν είναι. Οι
//    προτάσεις παράγονται πλέον σε ένα σημείο και δοκιμάζονται.
//
// 3. Ο ΦΟΡΟΣ ΚΑΤΕΒΗΚΕ ΑΠΟ ΤΗΝ ΚΟΡΥΦΗ. Ηταν σε ίδια οπτική τάξη με τα
//    πραγματικά ποσά, με έντονη γραφή, δίπλα σε δύο μετρημένα μεγέθη. Είναι
//    το μόνο νούμερο της σελίδας που μπορεί να ΜΗΝ ισχύει: από τη χρήση 2027
//    η τεκμαρτή έκπτωση προϋποθέτει τραπεζική είσπραξη, που ο σύνδεσμος
//    βλέπει μόνο ως πλήθη εισπράξεων και πρόθεση μίσθωσης. Μένει, γιατί
//    είναι χρήσιμη διασταύρωση, αλλά κάτω από τη γραμμή και με το όνομά του:
//    ενδεικτικός. Τον φόρο τον βγάζει ο λογιστής, όχι εμείς.
// ═══════════════════════════════════════════════════════════════════════════

import { Dots } from '@/components/DotRow';
import { STR_BUSINESS_LABELS } from '@/lib/facts/strBusiness';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { T, TT, feAuto, fn, Card, Btn, Skeleton } from '@/components/Theme';
import { propertyRows, expensesByCategory, taxisAmount } from '../portalView';
import { fpRate } from '@/lib/core/format';
// Η ΠΥΛΗ ΤΟΥ ΛΟΓΙΣΤΗ ΕΙΝΑΙ ΔΙΚΗ ΤΗΣ ΔΙΑΔΡΟΜΗ ΚΑΙ ΚΟΥΒΑΛΟΥΣΕ ΚΙ ΕΚΕΙΝΗ ΤΑ
// 2,5 MB: ο λογιστής ανοίγει έναν σύνδεσμο, κοιτάζει και συνήθως δεν κατεβάζει
// τίποτα. Η πρόσοψη φορτώνει τη βιβλιοθήκη με το πάτημα.
import { downloadXlsx } from '@/app/dashboard/components/sheets';
import { PortalBar, PortalTitle, portalWrap, portalYears } from '../Chrome';
import { declarationYear } from '@/lib/core/declarationYear';
import { linkLoad, LINK_SAY, isRateLimited, rateLimitScope } from '@/lib/portal/linkLoad';
import { PORTAL_LOG_NOTICE } from '@/lib/data/accountantLink';
import { clientData } from '@/lib/data/accountant';
import { athensToday } from '@/lib/core/time';
import { hardNavigate } from '@/lib/core/navigate';
import { keepPendingClient } from '@/lib/accountant/pendingClient';
import { FIRM_SIGNUP_PATH } from '@/lib/auth/accountKind';
import {
  propertyLines, statementTotals, statementGaps, statementSheets, indicativeTax, taxNote,
  type PortalData,
} from '../statement';

// ΔΥΟ ΠΟΡΤΕΣ ΣΤΗΝ ΙΔΙΑ ΣΕΛΙΔΑ. Ο σύνδεσμος του ιδιοκτήτη (32 δεκαεξαδικά, χωρίς
// παύλες) ανοίγει για όποιον τον κρατά. Ο πελάτης από τη λίστα του λογιστή
// ανοίγει με το αναγνωριστικό του ιδιοκτήτη (uuid, με παύλες) και η βάση κρίνει
// ΤΟ ΠΡΟΣΩΠΟ σε κάθε κλήση (`firm_client_data`, 20261104150000): το token δεν
// φτάνει ποτέ στον περιηγητή του μέλους. Ιδια σελίδα, όχι νέα διαδρομή: κάθε
// διαδρομή είναι νέα συνάρτηση διακομιστή (scripts/server-weight.mjs).
const OWNER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const dateEl = (d: Date) => d.toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric' });

export default function AccountantPortal() {
  const params = useParams();
  const token = String(params?.token || '');
  const ownerId = OWNER_ID.test(token) ? token : null;
  const supabase = useMemo(() => createClient(), []);

  // Ο λογιστής δουλεύει σχεδόν πάντα την προηγούμενη χρήση.
  //
  // ΑΛΛΑ ΟΤΑΝ ΕΡΧΕΤΑΙ ΑΠΟ ΤΗ ΛΙΣΤΑ ΤΟΥ, ΕΧΕΙ ΗΔΗ ΔΙΑΛΕΞΕΙ. Αλλαζε χρήση στους
  // πελάτες του, άνοιγε έναν και ξανάρχιζε από την προεπιλογή: διάβαζε ποσά
  // άλλης χρονιάς από αυτήν που μόλις κοίταζε, με τον τίτλο να το λέει σε μια
  // γραμμή που δεν είχε λόγο να ξαναδιαβάσει.
  const search = useSearchParams();
  const [year, setYear] = useState(() => {
    const asked = parseInt(search?.get('year') ?? '', 10);
    // Η ίδια προεπιλογή με τον χώρο του λογιστή και τον φάκελο του ιδιοκτήτη.
    return portalYears().includes(asked) ? asked : declarationYear(athensToday());
  });
  // Η ΑΠΑΝΤΗΣΗ ΚΡΑΤΑΕΙ ΤΗ ΧΡΗΣΗ ΤΗΣ. Χωρίς αυτό χρειαζόταν ένα `setState('loading')`
  // μέσα στο effect — δηλαδή δεύτερη απόδοση σε κάθε αλλαγή έτους — και υπήρχε
  // στιγμή όπου η οθόνη έδειχνε τα ποσά της ΠΡΟΗΓΟΥΜΕΝΗΣ χρήσης κάτω από τον
  // τίτλο της νέας. Σε έγγραφο που διαβάζει λογιστής, αυτό δεν είναι τρεμόπαιγμα.
  // Η ΑΠΑΝΤΗΣΗ ΚΡΑΤΑΕΙ ΚΑΙ ΤΗΝ ΠΡΟΣΠΑΘΕΙΑ ΤΗΣ: το «Δοκίμασε ξανά» αυξάνει το
  // `tries` και η παλιά αποτυχία παύει να είναι φρέσκια, οπότε η οθόνη δείχνει
  // «Φόρτωση…» ως την επόμενη απάντηση αντί να μένει στο ίδιο μήνυμα.
  const [tries, setTries] = useState(0);
  const [result, setResult] = useState<{ year: number; tries: number; data: PortalData | null; failed: boolean; secondStep?: boolean; limited?: 'link' | 'bad' } | null>(null);

  // ΤΟ ΑΝΟΙΓΜΑ ΓΡΑΦΕΤΑΙ ΣΤΟ ΙΣΤΟΡΙΚΟ, ΜΙΑ ΦΟΡΑ ΑΝΑ ΕΠΙΣΚΕΨΗ. Ο υπεύθυνος του
  // γραφείου και ο ιδιοκτήτης βλέπουν ποιος άνοιξε ποιον φάκελο και πότε· και
  // από νέα καρτέλα, που η λίστα δεν έπιανε.
  useEffect(() => {
    // Το ιστορικό δεν σταματά την ανάγνωση: η άδεια κρίνεται ξανά στην `firm_client_data`.
    // Το αίτημα φεύγει μόνο με `.then`: το σκέτο `void` δεν το έστελνε ποτέ.
    if (ownerId) void supabase.rpc('firm_open_client', { p_owner: ownerId }).then(() => {});
  }, [supabase, ownerId]);

  useEffect(() => {
    let alive = true;
    if (ownerId) {
      clientData<PortalData>(supabase, ownerId, year).then(r => {
        if (!alive) return;
        setResult({ year, tries, data: r.data, failed: r.failed, secondStep: r.secondStep });
      });
      return () => { alive = false; };
    }
    supabase.rpc('get_accountant_data', { p_token: token, p_year: year }).then(res => {
      if (!alive) return;
      // ΤΟ ΣΦΑΛΜΑ ΔΕΝ ΕΙΝΑΙ «ΑΚΥΡΟΣ ΣΥΝΔΕΣΜΟΣ». Και τα δύο κατέληγαν στην ίδια
      // κάρτα: μια στιγμή χωρίς δίκτυο ή μια βάση που δεν απάντησε έλεγε στον
      // λογιστή ότι ο σύνδεσμος ανακλήθηκε. Εκείνος τηλεφωνούσε στον ιδιοκτήτη,
      // ο ιδιοκτήτης περιέστρεφε τον σύνδεσμο και ο παλιός πέθαινε στ' αλήθεια.
      // ΤΟ ΟΡΙΟ ΡΥΘΜΟΥ ΔΕΝ ΕΙΝΑΙ ΔΕΔΟΜΕΝΑ (20261211100000). Η βάση απαντά
      // `{ rate_limited: true }` όταν ο σύνδεσμος άνοιξε πολλές φορές σε λίγο
      // χρόνο· διαβασμένο ως κατάσταση θα έδειχνε χρήση χωρίς ακίνητα.
      // Δύο όρια: του ενεργού συνδέσμου (`link`) και το κοινό των άκυρων
      // (`bad`), όπου η βάση δεν ξέρει αν ο σύνδεσμος ισχύει.
      if (!res.error && isRateLimited(res.data)) {
        setResult({ year, tries, data: null, failed: false, limited: rateLimitScope(res.data) ?? 'bad' });
        return;
      }
      const got = linkLoad(res);
      setResult({ year, tries, data: got === 'ok' ? (res.data as PortalData) : null, failed: got === 'offline' });
    });
    return () => { alive = false; };
  }, [supabase, token, ownerId, year, tries]);

  // ── ΠΟΥ ΓΥΡΝΑΕΙ Ο ΑΝΘΡΩΠΟΣ ΑΠΟ ΕΔΩ ──────────────────────────────────────
  // Η οθόνη δεν είχε ΚΑΜΙΑ έξοδο. Ο λογιστής που ερχόταν από τη λίστα των
  // πελατών του έμενε εδώ, με μόνο δρόμο το βελάκι του περιηγητή· ο ιδιοκτήτης
  // που άνοιγε τον δικό του σύνδεσμο για να δει τι θα δει ο λογιστής, το ίδιο.
  // Δύο διαφορετικοί άνθρωποι, δύο διαφορετικά «πίσω».
  const [back, setBack] = useState<{ href: string; label: string } | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: u, error: authFailed } = await supabase.auth.getUser();
      if (!alive) return;
      // ΑΓΝΩΣΤΟΣ ΕΠΙΣΚΕΠΤΗΣ ΔΕΝ ΕΧΕΙ ΠΟΥ ΝΑ ΓΥΡΙΣΕΙ ΚΑΙ ΔΕΝ ΤΟΥ ΤΟ ΛΕΜΕ. Ο
      // λογιστής που άνοιξε τον σύνδεσμο χωρίς λογαριασμό είναι η συνηθισμένη
      // περίπτωση: μια έξοδος προς οθόνη σύνδεσης θα ήταν πόρτα, όχι έξοδος.
      if (authFailed || !u.user) { setBack(undefined); return; }
      // Από τη λίστα του λογιστή: εκεί γυρίζει.
      if (ownerId) { setBack({ href: '/accountant/workspace', label: 'Πελάτες' }); return; }
      // Ο ΙΔΙΟΚΤΗΤΗΣ ΠΡΟΕΠΙΣΚΟΠΕΙ ΤΟΝ ΔΙΚΟ ΤΟΥ ΣΥΝΔΕΣΜΟ. Η RLS του πίνακα τον
      // αφήνει να διαβάσει μόνο τη δική του γραμμή, οπότε η σύγκριση αρκεί.
      const { data: mine, error } = await supabase
        .from('accountant_links').select('token').eq('user_id', u.user.id).maybeSingle();
      if (!alive) return;
      // ΑΝ Η ΑΝΑΓΝΩΣΗ ΔΕΝ ΑΠΑΝΤΗΣΕ, Η ΕΞΟΔΟΣ ΜΕΝΕΙ Η ΓΕΝΙΚΗ. Το κενό εδώ θα
      // σήμαινε «δεν είσαι ο ιδιοκτήτης» με βεβαιότητα που δεν έχουμε· ο χώρος
      // των πελατών είναι σωστός προορισμός και για τους δύο ανθρώπους.
      const isOwner = !error && (mine as { token?: string } | null)?.token === token;
      setBack(isOwner
        ? { href: '/dashboard?tab=accounting', label: 'Λογιστική' }
        : { href: '/accountant/workspace', label: 'Πελάτες' });
    })();
    return () => { alive = false; };
  }, [supabase, token, ownerId]);

  const fresh = result && result.year === year && result.tries === tries ? result : null;
  const state: 'loading' | 'ok' | 'notfound' | 'failed' | 'secondStep' | 'limited' =
    !fresh ? 'loading' : fresh.secondStep ? 'secondStep' : fresh.limited ? 'limited' : fresh.failed ? 'failed' : fresh.data ? 'ok' : 'notfound';
  const data = fresh?.data ?? null;

  const props = useMemo(() => data?.properties || [], [data]);
  const lines = useMemo(() => propertyLines(props, year), [props, year]);
  const totals = useMemo(() => statementTotals(lines), [lines]);
  const gaps = useMemo(() => statementGaps(lines), [lines]);

  // Η ΕΚΠΤΩΣΗ ΤΟΥ ΑΡΘΡΟΥ 39 §3 ΚΦΕ ΑΚΟΛΟΥΘΕΙ ΤΟΝ ΤΡΟΠΟ ΕΙΣΠΡΑΞΗΣ. Εδώ ήταν
  // `presumptiveDeductionRate(true)`, δηλαδή 5% πάντα. Από τη χρήση 2027 η
  // προϋπόθεση της τραπεζικής είσπραξης (ν. 5222/2025) κρίνεται ανά ακίνητο με
  // τον κανόνα της Λογιστικής· όπου ο σύνδεσμος δεν τη βλέπει, η έκπτωση δεν
  // εφαρμόζεται και η σημείωση το λέει (`indicativeTax`, ../statement.ts).
  // ══ Ο ΦΟΡΟΣ ΕΙΝΑΙ ΠΡΟΣΩΠΙΚΟΣ, ΑΡΑ ΠΑΝΩ ΣΤΟ ΜΕΡΙΔΙΟ ═══════════════════════
  // Εδώ έγραφε `totals.income`, δηλαδή το εισόδημα ΟΛΟΚΛΗΡΟΥ του ακινήτου. Το
  // αρχείο .xlsx που κατεβαίνει από ΤΗΝ ΙΔΙΑ σελίδα κόβει τα ποσά στο ποσοστό
  // συνιδιοκτησίας, σε δικές του στήλες «Αναλογία», με σημείωση που το εξηγεί:
  // ο συνιδιοκτήτης στο 50% διάβαζε 12.000€ στην οθόνη κι 6.000€ στο αρχείο.
  // Κι επειδή η κλίμακα είναι προοδευτική, ο φόρος δεν έβγαινε απλώς αναλογικά
  // μεγαλύτερος αλλά με ΜΕΓΑΛΥΤΕΡΟ ΣΥΝΤΕΛΕΣΤΗ. Μετρημένο στην κλίμακα 2026:
  //
  //   έσοδα 12.000€, μερίδιο 50%   → 1.710,00€ αντί για   855,00€
  //   έσοδα 24.000€, μερίδιο 33,33% → 4.500,00€ αντί για 1.139,89€
  //   έσοδα 30.000€, μερίδιο 25%   → 6.375,00€ αντί για 1.068,75€
  //
  // Τρία αδέλφια σε κληρονομημένο διαμέρισμα έβλεπαν 3.360€ φόρου παραπάνω.
  //
  // Η οθόνη μάλιστα τύπωνε ήδη «συνιδιοκτησία 50%» δίπλα στο νούμερο του 100%.
  const est = useMemo(() => indicativeTax(lines, year), [lines, year]);
  const estTax = est.tax;

  const owner = data?.owner || 'Ιδιοκτήτης';
  const issued = dateEl(new Date());
  const rows = useMemo(() => propertyRows(lines), [lines]);
  // ΜΙΑ ΜΟΝΙΜΗ ΠΕΡΙΟΧΗ ΑΝΑΚΟΙΝΩΣΗΣ, αόρατη: αλλάζει μόνο το κείμενό της, οπότε ο
  // αναγνώστης οθόνης την ακούει κάθε φορά (μια περιοχή που γεννιέται μαζί με το
  // μήνυμα συχνά δεν ανακοινώνεται).
  const [said, setSaid] = useState('');
  // Ο ΙΔΙΟΣ ΤΙΤΛΟΣ ΔΕΥΤΕΡΗ ΦΟΡΑ ΔΕΝ ΑΝΑΚΟΙΝΩΝΕΤΑΙ: η περιοχή αδειάζει πρώτα και
  // γράφεται στο επόμενο καρέ, ώστε κάθε αντιγραφή να ακουστεί.
  const announce = (msg: string) => { setSaid(''); setTimeout(() => setSaid(msg), 60); };

  const download = () => {
    downloadXlsx(`Κατάσταση χρήσης ${year} ${owner}`,
      statementSheets({ owner, year, issued, lines }));
  };

  // ── ΟΙ ΣΤΗΛΕΣ ΤΟΥ ΠΙΝΑΚΑ ──────────────────────────────────────────────────
  // Η ΑΝΑΛΟΓΙΑ ΜΟΝΟ ΟΤΑΝ ΥΠΑΡΧΕΙ ΣΥΝΙΔΙΟΚΤΗΣΙΑ, τα βραχυχρόνια μόνο όταν
  // υπάρχουν: μια στήλη μηδενικών είναι θόρυβος που μοιάζει με αποτέλεσμα.
  const hasShort = rows.some(r => r.shortGross > 0);
  const hasRent = rows.some(r => r.rent > 0);

  return (
    <div className="po-floor" style={{ background: 'var(--bg-base)', minHeight: '100vh', color: 'var(--text-primary)', fontFamily: T.font.sans, paddingBottom: 48 }}>
      <PortalStyles />
      <p className="sr-only" role="status" aria-live="polite">{said}</p>
      {/* Το έγγραφο τυπώνεται. Η μπάρα, ο επιλογέας και το κουμπί λήψης δεν
          έχουν νόημα σε χαρτί (κοινή κλάση «po-noprint» του globals.css). */}
      <div className="po-noprint">
        {/* Η ΧΡΟΝΙΑ ΜΕΝΕΙ ΚΑΙ ΣΤΗΝ ΑΠΟΤΥΧΙΑ: μπορεί να έφταιγε η χρήση που ζητήθηκε. */}
        <PortalBar year={state === 'ok' || state === 'failed' ? year : undefined} onYear={setYear} back={back} home={back?.href === '/dashboard?tab=accounting' ? back.href : undefined} />
      </div>

      <div style={portalWrap}>
        {state === 'loading' && (
          <Skeleton rows={4} h={44} r={T.radius.inner} style={{ padding: `${T.sp.section}px 0` }} />
        )}

        {/* ΔΥΟ ΑΣΤΟΧΙΕΣ, ΔΥΟ ΜΗΝΥΜΑΤΑ (lib/portal/linkLoad.ts): «δεν βρέθηκε»
            σημαίνει ότι ο σύνδεσμος τελείωσε, «δεν απάντησε» ότι δεν ξέρουμε. */}
        {state === 'failed' && (
          <Card style={{ marginTop: 32, textAlign: 'center' }}>
            <div style={{ ...TT.h2, marginBottom: 6 }}>{LINK_SAY.offlineTitle}</div>
            <div style={{ ...TT.body, color: 'var(--text-tertiary)', maxWidth: 720, margin: '0 auto 16px', textWrap: 'balance' }}>
              {LINK_SAY.offlineBody}
            </div>
            <Btn variant="primary" onClick={() => setTries(t => t + 1)}>{LINK_SAY.retry}</Btn>
          </Card>
        )}

        {state === 'limited' && (
          <Card style={{ marginTop: 32, textAlign: 'center' }}>
            <div style={{ ...TT.h2, marginBottom: 6 }}>{fresh?.limited === 'link' ? LINK_SAY.limitedTitle : LINK_SAY.limitedBadTitle}</div>
            {/* Χωρίς κουμπί επανάληψης: το όριο λύνεται μόνο του σε λίγα λεπτά
                και ένα κουμπί θα καλούσε σε περισσότερες κλήσεις μέσα στο ίδιο παράθυρο. */}
            <div style={{ ...TT.body, color: 'var(--text-tertiary)', maxWidth: 720, margin: '0 auto', textWrap: 'balance' }}>
              {fresh?.limited === 'link' ? LINK_SAY.limitedBody : LINK_SAY.limitedBadBody}
            </div>
          </Card>
        )}

        {state === 'notfound' && (
          <Card style={{ marginTop: 32, textAlign: 'center' }}>
            <div style={{ ...TT.h2, marginBottom: 6 }}>{ownerId ? 'Ο φάκελος δεν είναι πια ανοιχτός' : LINK_SAY.notFoundTitle}</div>
            <div style={{ ...TT.body, color: 'var(--text-tertiary)', maxWidth: 720, margin: '0 auto', textWrap: 'balance' }}>
              {/* Η ΑΝΑΚΛΗΣΗ ΚΟΒΕΙ ΑΜΕΣΩΣ ΚΑΙ ΤΟ ΛΕΜΕ ΕΤΣΙ. Δεν υπάρχει «ως τη λήξη». */}
              {ownerId
                ? 'Ο ιδιοκτήτης ανακάλεσε την πρόσβαση ή ο λογαριασμός δεν είναι πια μέλος του γραφείου που τον βλέπει.'
                : 'Έχει ανακληθεί ή έχει λήξει. Ένας ενημερωμένος σύνδεσμος βγαίνει από τη Λογιστική του ιδιοκτήτη.'}
            </div>
          </Card>
        )}

        {state === 'secondStep' && (
          <Card style={{ marginTop: 32, textAlign: 'center' }}>
            <div style={{ ...TT.h2, marginBottom: 6 }}>Λείπει η επαλήθευση δύο βημάτων</div>
            <div style={{ ...TT.body, color: 'var(--text-tertiary)', maxWidth: 720, margin: '0 auto 16px', textWrap: 'balance' }}>
              Οι φάκελοι των πελατών ανοίγουν μόνο σε μέλη γραφείου με εφαρμογή επαλήθευσης. Ρυθμίζεται μία φορά.
            </div>
            <Btn variant="primary" href="/accountant/workspace">Ενεργοποίηση</Btn>
          </Card>
        )}

        {state === 'ok' && data && (
          <>
            <PortalTitle
              over="Κατάσταση χρήσης"
              title={owner}
              /* ΚΑΘΕ ΣΤΟΙΧΕΙΟ ΜΕΝΕΙ ΟΛΟΚΛΗΡΟ ΣΤΗ ΓΡΑΜΜΗ ΤΟΥ, ΑΛΛΑ Η ΓΡΑΜΜΗ ΣΠΑΕΙ
                 ΑΝΑΜΕΣΑ ΤΟΥΣ (11/12/2026). Το κενό μετά το «·» ήταν ΜΕΣΑ στο
                 κομμάτι με `nowrap`, οπότε η γραμμή δεν είχε πού να σπάσει και
                 στα 390 ξεχείλιζε 153 εικ. δεξιά. Τώρα το κενό μένει έξω. */
              meta={<Dots>{[
                `Χρήση 01/01/${year} έως 31/12/${year}`,
                props.length === 1 ? '1\u00A0ακίνητο' : `${props.length}\u00A0ακίνητα`,
                `Έκδοση ${issued}`,
              ].join(' · ')}</Dots>}
              right={props.length > 0 ? (
                /* ΤΟ ΑΡΧΕΙΟ ΕΙΝΑΙ ΤΟ ΠΑΡΑΔΟΤΕΟ, ΑΡΑ ΚΑΘΕΤΑΙ ΣΤΗΝ ΤΑΥΤΟΤΗΤΑ ΤΟΥ ΕΓΓΡΑΦΟΥ. */
                <span className="po-noprint">
                  <Btn variant="primary" onClick={download}>Λήψη κατάστασης (.xlsx)</Btn>
                </span>
              ) : undefined}
            />

            {/* ── ΤΑ ΣΥΝΟΛΑ ΣΕ ΜΙΑ ΣΕΙΡΑ ──────────────────────────────────────
                Ενα πλέγμα, ίδιες ακμές: ετικέτα πάνω, ποσό από κάτω, στοιχισμένο.
                Οταν υπάρχει συνιδιοκτησία, η αναλογία του ιδιοκτήτη δίπλα. */}
            {props.length > 0 && totals.hasEntries && (
              <section className="acp-kpis" aria-label={`Σύνολα χρήσης ${year}`}>
                <Kpi label="Έσοδα" value={totals.income} />
                <Kpi label="Δαπάνες" value={totals.expenses} />
                {totals.hasShare && <Kpi label="Έσοδα αναλογίας" value={totals.incomeShare} />}
                {totals.hasShare && <Kpi label="Δαπάνες αναλογίας" value={totals.expensesShare} />}
              </section>
            )}

            {/* ── ΤΙ ΛΕΙΠΕΙ, ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΑΝΑΛΥΣΗ ──────────────────────────── */}
            {gaps.length > 0 && (
              <Card>
                <h2 style={label}>Τι λείπει από τη χρήση</h2>
                <ul className="acp-gaps">
                  {gaps.map(g => <li key={g.key} className={g.blocking ? 'acp-block' : undefined}>{g.text}</li>)}
                </ul>
                <p style={{ ...meta, margin: `${T.sp.sm}px 0 0` }}>Σημαίνει ότι δεν καταχωρήθηκε, όχι ότι δεν υπάρχει.</p>
              </Card>
            )}

            {props.length > 0 && !totals.hasEntries && (
              /* ΚΑΜΙΑ ΚΑΤΑΧΩΡΗΣΗ ΣΗΜΑΙΝΕΙ ΚΑΜΙΑ ΚΑΤΑΧΩΡΗΣΗ: όχι τρία μηδενικά. */
              <Card>
                <p style={{ ...TT.body, color: 'var(--text-secondary)', margin: 0 }}>
                  Καμία καταχώρηση εσόδου ή δαπάνης για τη χρήση {year}. Άλλη χρήση επιλέγεται από την μπάρα.
                </p>
              </Card>
            )}

            {/* ── ΑΝΑ ΑΚΙΝΗΤΟ, ΟΠΩΣ ΣΤΟ Ε2 ──────────────────────────────────────
                Ενας πίνακας αντί για μία κάρτα ανά ακίνητο: ονομασία αριστερά,
                ποσά δεξιά σε στήλες ίδιου πλάτους, σύνολο με γραμμή από πάνω.
                ΚΑΘΕ ΠΟΣΟ ΑΝΤΙΓΡΑΦΕΤΑΙ ΜΕ ΕΝΑ ΠΑΤΗΜΑ, στη μορφή που δέχεται το
                πεδίο του TAXISnet (`taxisAmount`): χωρίς τελεία χιλιάδων. */}
            {props.length > 0 && totals.hasEntries && (
              <Card>
                <div className="acp-head">
                  <h2 style={{ ...label, textAlign: 'left' }}>Ανά ακίνητο</h2>
                  <span style={meta}>Πάτημα σε ποσό: αντιγραφή για το TAXISnet</span>
                </div>
                <div className="acp-scroll">
                  <table className="acp-tbl">
                    <thead>
                      <tr>
                        <th scope="col">Ακίνητο</th>
                        {hasRent && <th scope="col">Ενοίκια Ε2</th>}
                        {hasShort && <th scope="col">Βραχυχρόνια</th>}
                        <th scope="col">Δαπάνες</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => {
                        const x = lines[i];
                        const ident = [
                          x.p.atak ? `ΑΤΑΚ ${x.p.atak}` : 'Χωρίς ΑΤΑΚ',
                          Number(x.p.sqm) > 0 ? `${fn(Number(x.p.sqm), Number.isInteger(Number(x.p.sqm)) ? 0 : 2)}\u00A0τ.μ.` : null,
                          r.share !== null ? `συνιδιοκτησία ${fpRate(r.share)}` : null,
                        ].filter(Boolean).join(' · ');
                        return (
                          <tr key={`${i}-${r.name}`}>
                            <th scope="row">
                              <span className="acp-name">{r.name}</span>
                              <span className={r.missingAtak ? 'acp-sub acp-warn' : 'acp-sub'}><Dots>{ident}</Dots></span>
                              {x.p.address && <span className="acp-sub">{x.p.address}</span>}
                            </th>
                            {hasRent && (
                              <td data-l="Ενοίκια Ε2" className={r.rent > 0 ? undefined : 'acp-empty'}>
                                {r.rent > 0 ? <Amount v={r.rent} what={`ενοίκια ${r.name}`} announce={announce} /> : null}
                                {r.rent > 0 && <span className="acp-sub">{x.rentMonths > 0 ? `${x.rentMonths} ${x.rentMonths === 1 ? 'μήνας' : 'μήνες'}` : ''}{r.unpaid ? `${x.rentMonths > 0 ? ' · ' : ''}ανείσπρακτα ${feAuto(r.unpaid)}` : ''}</span>}
                              </td>
                            )}
                            {hasShort && (
                              <td data-l="Βραχυχρόνια" className={r.shortGross > 0 ? undefined : 'acp-empty'}>{r.shortGross > 0 ? <Amount v={r.shortGross} what={`βραχυχρόνια ${r.name}`} announce={announce} /> : null}</td>
                            )}
                            <td data-l="Δαπάνες" className={r.expenses > 0 ? undefined : 'acp-empty'}>{r.expenses > 0 ? <Amount v={r.expenses} what={`δαπάνες ${r.name}`} announce={announce} /> : null}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    {rows.length > 1 && (
                      <tfoot>
                        <tr>
                          <th scope="row">Σύνολο</th>
                          {hasRent && <td data-l="Ενοίκια Ε2">{feAuto(rows.reduce((s, r) => s + r.rent, 0))}</td>}
                          {hasShort && <td data-l="Βραχυχρόνια">{feAuto(rows.reduce((s, r) => s + r.shortGross, 0))}</td>}
                          <td data-l="Δαπάνες">{feAuto(totals.expenses)}</td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
                {/* ΤΟ ΔΕΔΟΥΛΕΥΜΕΝΟ ΔΕΝ ΕΙΝΑΙ ΕΙΣΠΡΑΞΗ. Η διαμονή χωρίς βάση ποσού
                    μπαίνει όπως καταχωρήθηκε: λέγεται μία φορά, κάτω από τον πίνακα. */}
                <p style={{ ...meta, margin: `${T.sp.md}px 0 0` }}>
                  Ενοίκια της χρήσης όπως στο Ε2, δηλαδή όσα οφείλονται ανεξάρτητα από την είσπραξη. Βραχυχρόνια με το δηλωτέο ακαθάριστο, χωρίς το τέλος ανθεκτικότητας.
                  {totals.staysUnresolved > 0 ? ` ${totals.staysUnresolved === 1 ? 'Μία διαμονή δεν δηλώνει' : `${totals.staysUnresolved} διαμονές δεν δηλώνουν`} αν το ποσό είναι ακαθάριστο ή καθαρή είσπραξη και μπαίνει όπως καταχωρήθηκε.` : ''}
                </p>
              </Card>
            )}

            {/* ── ΔΑΠΑΝΕΣ ΑΝΑ ΚΑΤΗΓΟΡΙΑ ──────────────────────────────────────── */}
            {lines.some(l => l.expenses > 0) && (
              <Card>
                <h2 style={label}>Δαπάνες ανά κατηγορία</h2>
                <div className="acp-cats">
                  {lines.filter(l => l.expenses > 0).map((l, i) => (
                    <section key={`${i}-${l.p.name}`}>
                      <h3 className="acp-cat-h">{l.p.name}</h3>
                      <dl className="acp-rows">
                        {expensesByCategory(l.p.expenses || []).map(([cat, amt]) => (
                          <div key={cat}><dt>{cat}</dt><dd>{feAuto(amt)}</dd></div>
                        ))}
                      </dl>
                    </section>
                  ))}
                </div>
              </Card>
            )}

            {/* ── ΑΚΙΝΗΤΑ ΧΩΡΙΣ ΚΙΝΗΣΗ: λέγονται, δεν τυπώνονται μηδενικά ───── */}
            {totals.hasEntries && lines.some(l => l.income === 0 && l.expenses === 0) && (
              <p style={{ ...meta, margin: `0 0 ${T.sp.lg}px` }}>
                {`Χωρίς κίνηση στη χρήση ${year}: ${lines.filter(l => l.income === 0 && l.expenses === 0).map(l => l.p.name + (l.p.rent_monthly ? ` (σήμερα ${feAuto(l.p.rent_monthly)} τον μήνα)` : '')).join(', ')}.`}
              </p>
            )}

            {/* ── Ο ΕΝΔΕΙΚΤΙΚΟΣ ΦΟΡΟΣ, ΚΑΤΩ ΑΠΟ ΤΗ ΓΡΑΜΜΗ ΚΑΙ ΜΕ ΤΟ ΟΝΟΜΑ ΤΟΥ ────
                Δεν είναι μετρημένο μέγεθος· μένει ως διασταύρωση, σε ήσυχη τάξη. */}
            {props.length > 0 && totals.hasEntries && (
              <Card>
                <div className="acp-tax">
                  <h2 style={{ ...label, color: 'var(--text-secondary)' }}>Ενδεικτικός φόρος εισοδήματος</h2>
                  <span className="acp-tax-v">{est.strBusiness && !(estTax > 0) ? STR_BUSINESS_LABELS.omitted : feAuto(estTax)}</span>
                </div>
                {(() => {
                  const note = taxNote(est, year, totals.hasShare);
                  return (
                    <div style={{ ...meta, margin: `${T.sp.sm}px 0 0` }}>
                      <p style={{ margin: 0 }}>{note.text}</p>
                      {/* Η πηγή σε κομμάτια με τελεία που δεν μένει ποτέ στην άκρη
                          γραμμής (.acp-dots, ίδια τεχνική με την πύλη ενοικιαστή). */}
                      <div className="acp-dots"><span>{note.source.map(x => <span key={x}>{x}</span>)}</span></div>
                    </div>
                  );
                })()}
              </Card>
            )}

            {props.length === 0 && (
              <Card>
                <p style={{ ...TT.h2, margin: '0 0 4px' }}>Κανένα ακίνητο για τη χρήση {year}</p>
                <p style={{ ...TT.body, color: 'var(--text-secondary)', margin: 0 }}>Άλλη χρήση επιλέγεται από την μπάρα.</p>
              </Card>
            )}

            {/* ΤΙ ΔΕΝ ΠΕΡΝΑΕΙ ΑΠΟ ΕΔΩ, ΛΕΓΕΤΑΙ ΜΙΑ ΦΟΡΑ ΚΑΙ ΚΑΘΑΡΑ. */}
            {props.length > 0 && (
              <p style={{ ...meta, margin: `${T.sp.lg}px 0 0` }}>
                Ο σύνδεσμος μεταφέρει ποσά και στοιχεία ακινήτων, καμία ταυτότητα τρίτου: ούτε ενοικιαστή, ούτε επισκέπτη, ούτε προμηθευτή.
                Το ΑΦΜ του ενοικιαστή, που ζητά το Ε2, το έχει ο ιδιοκτήτης.
              </p>
            )}

            {/* Ο ΛΟΓΙΣΤΗΣ ΜΕ ΠΟΛΛΟΥΣ ΠΕΛΑΤΕΣ ΤΟ ΜΑΘΑΙΝΕΙ ΕΔΩ, τη στιγμή που κρατά τον
                έναν σύνδεσμο. Οχι σε όποιον ήρθε ήδη από τη λίστα του. Ο φάκελος
                δεν κατεβαίνει από εδώ: έχει ενοικιαστές, ΑΦΜ και παραστατικά και
                τον κατεβάζει μόνο συνδεδεμένο μέλος γραφείου. */}
            {!ownerId && (
              <div className="po-noprint acp-more">
                <p style={{ ...TT.body, color: 'var(--text-secondary)', margin: 0 }}>
                  Με λογαριασμό γραφείου όλοι οι πελάτες φαίνονται σε μία λίστα, με ό,τι λείπει από τον καθένα. Εκεί κατεβαίνει και ο φάκελος που στέλνουν.
                </p>
                {/* Χωρίς σύνδεση, κατευθείαν στην εγγραφή του γραφείου: το κουμπί
                    έβγαζε σε οθόνη που είχε μόνο «Σύνδεση». Ο πελάτης αυτός
                    περιμένει έτοιμος στον χώρο (lib/accountant/pendingClient.ts). */}
                {back
                  ? <Btn variant="secondary" href="/accountant/workspace">Οι πελάτες</Btn>
                  : <Btn variant="secondary" onClick={() => { keepPendingClient(token); hardNavigate(FIRM_SIGNUP_PATH); }}>Λογαριασμός γραφείου</Btn>}
              </div>
            )}

            {/* Ο ΕΠΙΣΚΕΠΤΗΣ ΤΟ ΜΑΘΑΙΝΕΙ (20261211100000). Το άνοιγμα του συνδέσμου
                γράφεται στο ιστορικό του ιδιοκτήτη· μόνο στον σύνδεσμο, όχι στο
                μέλος γραφείου, που γράφεται στο firm_access_log. */}
            {!ownerId && (
              <p style={{ ...meta, textAlign: 'center', margin: `${T.sp.xl}px 0 0` }}>{PORTAL_LOG_NOTICE}</p>
            )}
            <p style={{ ...meta, textAlign: 'center', margin: `${ownerId ? T.sp.xl : T.sp.xs}px 0 0` }}>
              <Dots><a href="/logistes" className="tap-link" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)' }}>Με το PROPERWISE</a> · μόνο για ανάγνωση · <a href="/privacy" className="tap-link" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)' }}>Απόρρητο</a></Dots>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

const meta: React.CSSProperties = { ...TT.bodySm, color: 'var(--text-tertiary)' };
const label: React.CSSProperties = { ...TT.label, color: 'var(--text-primary)', margin: 0 };

/** Ενα σύνολο της σειράς: ετικέτα πάνω, ποσό από κάτω. */
function Kpi({ label: l, value }: { label: string; value: number }) {
  return (
    <div className="acp-kpi">
      <span className="acp-kpi-l">{l}</span>
      <span className="acp-kpi-v">{feAuto(value)}</span>
    </div>
  );
}

/**
 * ΤΟ ΠΟΣΟ ΕΙΝΑΙ ΚΟΥΜΠΙ ΑΝΤΙΓΡΑΦΗΣ. Ο λογιστής ξαναπληκτρολογούσε κάθε ποσό στο
 * TAXISnet. Το πάτημα αντιγράφει τη μορφή του πεδίου (`taxisAmount`) και η
 * επιβεβαίωση γράφεται ΣΤΗ ΘΕΣΗ του κουμπιού, όχι σε αιωρούμενη ειδοποίηση που
 * θα σκέπαζε τον πίνακα.
 */
/** Η μία λέξη της επιβεβαίωσης, για το κουμπί και για την ανακοίνωση. */
const COPIED = 'Αντιγράφηκε';

function Amount({ v, what, announce }: { v: number; what: string; announce: (msg: string) => void }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(taxisAmount(v));
      setDone(true); announce(`${COPIED} ${taxisAmount(v)}: ${what}`);
      setTimeout(() => setDone(false), 1600);
    } catch { /* χωρίς πρόχειρο: το ποσό μένει ορατό */ }
  };
  return (
    <button type="button" className="acp-amt" onClick={() => void copy()} aria-label={`Αντιγραφή ${taxisAmount(v)}: ${what}`}>
      <span className={done ? 'acp-gone' : undefined}>{feAuto(v)}</span>
      {done && <span className="acp-copied" aria-hidden="true">{COPIED}</span>}
    </button>
  );
}

/**
 * ΤΟ ΦΥΛΛΟ ΤΗΣ ΟΘΟΝΗΣ. Μόνο tokens της εφαρμογής (app/globals.css) και η κλίμακα
 * του TT: καμία νέα απόχρωση, κανένα νέο μέγεθος.
 */
function PortalStyles() {
  return (
    <style>{`
.acp-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); margin: 0 0 ${T.sp.lg}px; border-radius: ${T.radius.card}px; overflow: hidden;
  border: 1px solid var(--border-subtle); background: var(--bg-surface); }
${/* Οι τρίχες ανάμεσα στα κελιά από δεξί και κάτω περίγραμμα, κρυμμένο στην άκρη: χωρίς κενό 1 εικ. */''}
.acp-kpi { display: grid; text-align: center; gap: ${T.sp.xs}px; padding: ${T.sp.md}px ${T.sp.lg}px; margin: 0 -1px -1px 0; border-right: 1px solid var(--border-subtle); border-bottom: 1px solid var(--border-subtle); min-width: 0; }
.acp-kpi-l { font-size: var(--fs-note); color: var(--text-tertiary); }
.acp-kpi-v { font-family: ${T.font.num}; font-size: 22px; font-weight: 700; line-height: 1.1; letter-spacing: -0.01em; font-variant-numeric: tabular-nums; color: var(--text-primary); white-space: nowrap; }
.acp-gaps { list-style: none; margin: ${T.sp.sm}px 0 0; padding: 0; }
.acp-gaps li { display: flex; gap: ${T.sp.sm}px; align-items: baseline; padding: 6px 0; font-size: var(--fs-base); line-height: 1.5; color: var(--text-secondary); }
.acp-gaps li::before { content: ''; flex: none; width: 6px; height: 6px; border-radius: 2px; transform: translateY(-2px); background: var(--border-default); }
.acp-gaps li.acp-block { color: var(--text-primary); font-weight: 600; }
.acp-gaps li.acp-block::before { background: var(--text-primary); }
.acp-head { display: flex; align-items: baseline; justify-content: space-between; gap: ${T.sp.xs}px ${T.sp.lg}px; flex-wrap: wrap; }
.acp-head > * { text-align: left; text-align-last: left; }
.acp-scroll { margin-top: ${T.sp.sm}px; }
.acp-tbl { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.acp-tbl thead th { padding: 0 0 ${T.sp.sm}px ${T.sp.md}px; font-size: var(--fs-note); font-weight: 600; color: var(--text-tertiary); text-align: right; border-bottom: 1px solid var(--border-subtle); white-space: nowrap; }
.acp-tbl thead th:first-child { padding-left: 0; text-align: left; }
.acp-tbl tbody th, .acp-tbl tfoot th { padding: ${T.sp.md}px ${T.sp.md}px ${T.sp.md}px 0; text-align: left; font-weight: 400; vertical-align: top; }
.acp-tbl td { padding: ${T.sp.md}px 0 ${T.sp.md}px ${T.sp.md}px; text-align: right; vertical-align: top; width: 1%; white-space: nowrap; }
.acp-tbl tbody tr + tr > * { border-top: 1px solid var(--border-subtle); }
.acp-tbl tfoot > tr > * { border-top: 1px solid var(--text-primary); font-family: ${T.font.num}; font-size: var(--fs-md); font-weight: 700; color: var(--text-primary); }
.acp-tbl tfoot th { font-family: ${T.font.sans}; }
.acp-name { display: block; font-size: var(--fs-md); font-weight: 600; color: var(--text-primary); }
.acp-sub { display: block; margin-top: 2px; font-size: var(--fs-note); line-height: 1.45; color: var(--text-tertiary); }
.acp-tbl td .acp-sub { white-space: nowrap; }
.acp-warn { color: var(--warning-on-container); font-weight: 600; }
.acp-amt { position: relative; display: inline-flex; align-items: center; justify-content: flex-end; margin: 0 -8px; padding: 0 8px; border: 0; border-radius: ${T.radius.inner}px;
  background: transparent; cursor: copy; font-family: ${T.font.num}; font-size: var(--fs-md); font-weight: 600; font-variant-numeric: tabular-nums; color: var(--text-primary); }
@media (hover: hover) { .acp-amt:hover { background: var(--bg-hover); } }
.acp-amt:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.acp-gone { visibility: hidden; }
.acp-copied { position: absolute; inset: 0; display: flex; align-items: center; justify-content: flex-end; padding: 0 8px; font-family: ${T.font.sans}; font-size: var(--fs-note); font-weight: 600; color: var(--positive); }
${/* ΣΤΟ ΤΗΛΕΦΩΝΟ Ο ΠΙΝΑΚΑΣ ΓΙΝΕΤΑΙ ΚΑΡΤΕΣ: κάθε ακίνητο μία ομάδα, ετικέτα
   αριστερά και ποσό δεξιά. Καμία οριζόντια κύλιση, κανένα κομμένο ποσό. */''}
@media (max-width: 640px) {
  .acp-amt { min-height: 44px; margin: -${T.sp.xs}px -8px; }
  /* ΙΣΑ ΔΙΑΣΤΗΜΑΤΑ ΣΤΙΣ ΣΕΙΡΕΣ ΤΟΥ ΑΚΙΝΗΤΟΥ (αισθητική 95, 21/12/2026). Το ποσό
     είναι κουμπί αντιγραφής 44 ψηλό μέσα σε σειρά κειμένου 20: κάθε σειρά με
     ποσό έπιανε 52 και η υποσημείωση από κάτω καθόταν μόνη της, με 24 αέρα
     πάνω και κάτω. Το αρνητικό περιθώριο τρώει το γέμισμα της σειράς: ο
     στόχος μένει 44, οι σειρές απέχουν 44 χωρίς να επικαλύπτονται και η
     υποσημείωση ανεβαίνει κάτω από το ποσό της (−8). */
  .acp-tbl, .acp-tbl tbody, .acp-tbl tfoot, .acp-tbl tr { display: block; }
  .acp-tbl thead, .acp-tbl .acp-empty { display: none; }
  .acp-tbl tbody tr + tr > * { border-top: 0; }
  .acp-tbl tbody tr { padding: ${T.sp.md}px 0; }
  .acp-tbl tbody tr + tr { border-top: 1px solid var(--border-subtle); }
  .acp-tbl tbody th, .acp-tbl tfoot th { display: block; padding: 0 0 ${T.sp.xs}px; }
  .acp-tbl td { display: flex; align-items: baseline; justify-content: space-between; gap: ${T.sp.md}px; width: auto; padding: ${T.sp.xs}px 0; white-space: normal; flex-wrap: wrap; }
  .acp-tbl td::before { content: attr(data-l); font-size: var(--fs-note); color: var(--text-tertiary); }
  .acp-tbl td .acp-sub { flex-basis: 100%; text-align: right; margin-top: -${T.sp.sm}px; white-space: normal; }
  .acp-tbl tfoot tr { border-top: 1px solid var(--text-primary); padding-top: ${T.sp.sm}px; }
  .acp-tbl tfoot > tr > * { border-top: 0; }
}
.acp-cats { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: ${T.sp.lg}px; margin-top: ${T.sp.sm}px; }
.acp-cat-h { margin: 0 0 ${T.sp.xs}px; font-size: var(--fs-base); font-weight: 600; color: var(--text-secondary); }
.acp-rows { margin: 0; }
.acp-rows > div { display: flex; align-items: baseline; justify-content: space-between; gap: ${T.sp.md}px; padding: 6px 0; border-top: 1px solid var(--border-subtle); }
.acp-rows dt { margin: 0; font-size: var(--fs-base); color: var(--text-secondary); min-width: 0; }
.acp-rows dd { margin: 0; font-family: ${T.font.num}; font-size: var(--fs-base); font-weight: 600; font-variant-numeric: tabular-nums; color: var(--text-primary); white-space: nowrap; }
.acp-tax { display: flex; align-items: baseline; justify-content: space-between; gap: ${T.sp.md}px; flex-wrap: wrap; }
.acp-tax-v { font-family: ${T.font.num}; font-size: var(--fs-md); font-weight: 600; font-variant-numeric: tabular-nums; color: var(--text-secondary); white-space: nowrap; }
.acp-dots { overflow: hidden; }
.acp-dots > span { display: flex; flex-wrap: wrap; column-gap: 1.1em; }
.acp-dots > span > span { position: relative; }
.acp-dots > span > span::before { content: '·'; content: '·' / ''; position: absolute; right: 100%; width: 1.1em; text-align: center; }
.acp-more { display: flex; align-items: center; justify-content: space-between; gap: ${T.sp.lg}px; flex-wrap: wrap; margin-top: ${T.sp.xl}px; padding: ${T.sp.lg}px; border-radius: ${T.radius.card}px; box-shadow: inset 0 0 0 1px var(--border-subtle); }
.acp-more > p { flex: 1 1 320px; }
`}</style>
  );
}
