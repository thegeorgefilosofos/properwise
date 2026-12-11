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

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { bracketsLabelForYear } from '@/lib/billing/greekTax';
import { asOfLine } from '@/lib/facts/prices';
import { taxLimitAsOf } from '@/lib/facts/taxLimits';
import { PRESUMPTIVE_RULE } from '@/lib/billing/consolidate';
import { T, TT, feAuto, fn, Card, Btn, Skeleton } from '@/components/Theme';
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
import {
  propertyLines, statementTotals, statementGaps, statementSheets, indicativeTax, deductionNote,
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
    if (ownerId) void supabase.rpc('firm_open_client', { p_owner: ownerId });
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
      if (ownerId) { setBack({ href: '/accountant/workspace', label: 'Οι πελάτες σου' }); return; }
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
        ? { href: '/dashboard?tab=accounting', label: 'Η Λογιστική σου' }
        : { href: '/accountant/workspace', label: 'Οι πελάτες σου' });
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

  const download = () => {
    downloadXlsx(`Κατάσταση χρήσης ${year} ${owner}`,
      statementSheets({ owner, year, issued, lines }));
  };

  // ── Κοινά σχήματα της σελίδας ────────────────────────────────────────────
  const meta: React.CSSProperties = { fontSize: 11, color: 'var(--text-tertiary)', lineHeight: 1.7, fontFamily: T.font.sans };
  const over: React.CSSProperties = { fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', margin: 0, fontFamily: T.font.sans };

  const row = (k: string, v: string, strong?: boolean) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, padding: '9px 0', borderBottom: '1px solid var(--border-subtle)' }}>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: T.font.sans }}>{k}</span>
      <span style={{ fontSize: 14, fontWeight: strong ? 700 : 600, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{v}</span>
    </div>
  );

  return (
    <div className="po-floor" style={{ background: 'var(--bg-base)', minHeight: '100vh', color: 'var(--text-primary)', fontFamily: T.font.sans, paddingBottom: 48 }}>
      {/* Το έγγραφο τυπώνεται. Η μπάρα, ο επιλογέας και το κουμπί λήψης δεν
          έχουν νόημα σε χαρτί· τα υπόλοιπα μένουν ακριβώς όπως στην οθόνη.
          Η κλάση είναι η ΚΟΙΝΗ «po-noprint» του globals.css, που ξέρει ήδη και
          τα χρώματα του χαρτιού: εδώ ζούσε δεύτερος, μικρότερος κανόνας που
          έκρυβε μεν αλλά άφηνε το σκούρο θέμα να τυπωθεί σε ολόκληρη σελίδα. */}
      <div className="po-noprint">
        {/* Η ΧΡΟΝΙΑ ΜΕΝΕΙ ΚΑΙ ΣΤΗΝ ΑΠΟΤΥΧΙΑ. Μπορεί να έφταιγε η χρήση που
            ζητήθηκε· ο λογιστής αλλάζει χρονιά ή ξαναδοκιμάζει χωρίς να χάσει
            τη μπάρα. Στο «δεν βρέθηκε» δεν έχει νόημα: ο σύνδεσμος δεν υπάρχει. */}
        <PortalBar year={state === 'ok' || state === 'failed' ? year : undefined} onYear={setYear} back={back} home={back?.href === '/dashboard?tab=accounting' ? back.href : undefined} />
      </div>

      <div style={portalWrap}>
        {state === 'loading' && (
          <Skeleton rows={4} h={44} r={T.radius.inner} style={{ padding: `${T.sp.section}px 0` }} />
        )}

        {/* ΔΥΟ ΑΣΤΟΧΙΕΣ, ΔΥΟ ΜΗΝΥΜΑΤΑ. «Δεν βρέθηκε» σημαίνει ότι ο σύνδεσμος
            όντως τελείωσε. «Δεν απάντησε» σημαίνει ότι δεν ξέρουμε τίποτα για
            τον σύνδεσμο (lib/portal/linkLoad.ts) και η σωστή κίνηση είναι μια
            νέα προσπάθεια, όχι ένα τηλεφώνημα που θα σκοτώσει έναν σύνδεσμο
            που ζούσε. Το κουμπί την κάνει χωρίς ανανέωση όλης της σελίδας. */}
        {state === 'failed' && (
          <Card style={{ marginTop: 32, textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{LINK_SAY.offlineTitle}</div>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.7, maxWidth: 460, margin: '0 auto 16px' }}>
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
            <div style={{ ...TT.body, color: 'var(--text-tertiary)', maxWidth: 460, margin: '0 auto' }}>
              {fresh?.limited === 'link' ? LINK_SAY.limitedBody : LINK_SAY.limitedBadBody}
            </div>
          </Card>
        )}

        {state === 'notfound' && (
          <Card style={{ marginTop: 32, textAlign: 'center' }}>
            <div style={{ ...TT.h2, marginBottom: 6 }}>{ownerId ? 'Ο φάκελος δεν είναι πια ανοιχτός για σένα' : LINK_SAY.notFoundTitle}</div>
            <div style={{ ...TT.body, color: 'var(--text-tertiary)', maxWidth: 460, margin: '0 auto' }}>
              {/* Η ΑΝΑΚΛΗΣΗ ΚΟΒΕΙ ΑΜΕΣΩΣ ΚΑΙ ΤΟ ΛΕΜΕ ΕΤΣΙ. Δεν υπάρχει «ως τη λήξη». */}
              {ownerId
                ? 'Ο ιδιοκτήτης ανακάλεσε την πρόσβαση ή δεν είσαι πια μέλος του γραφείου που τον βλέπει.'
                : 'Έχει ανακληθεί ή έχει λήξει. Ένας ενημερωμένος σύνδεσμος βγαίνει από τη Λογιστική του ιδιοκτήτη.'}
            </div>
          </Card>
        )}

        {state === 'secondStep' && (
          <Card style={{ marginTop: 32, textAlign: 'center' }}>
            <div style={{ ...TT.h2, marginBottom: 6 }}>Λείπει η επαλήθευση δύο βημάτων</div>
            <div style={{ ...TT.body, color: 'var(--text-tertiary)', maxWidth: 460, margin: '0 auto 16px' }}>
              Οι φάκελοι των πελατών ανοίγουν μόνο σε μέλη γραφείου με εφαρμογή επαλήθευσης. Τη ρυθμίζεις μία φορά.
            </div>
            <Btn variant="primary" href="/accountant/workspace">Ενεργοποίηση</Btn>
          </Card>
        )}

        {state === 'ok' && data && (
          <>
            <PortalTitle
              over="Οικονομική εικόνα ακινήτων"
              title={owner}
              /* ΚΑΘΕ ΣΤΟΙΧΕΙΟ ΜΕΝΕΙ ΟΛΟΚΛΗΡΟ ΣΤΗ ΓΡΑΜΜΗ ΤΟΥ. Ως μία συμβολοσειρά
                 έσπαγε όπου τύχαινε και στο κινητό η δεύτερη γραμμή ξεκινούσε με
                 «·». Το διαχωριστικό κολλά στο τέλος του προηγούμενου. */
              meta={[
                `Χρήση 01/01/${year} έως 31/12/${year}`,
                props.length === 1 ? '1 ακίνητο' : `${props.length} ακίνητα`,
                `Ημερομηνία έκδοσης ${issued}`,
              ].map((part, i, all) => (
                <span key={part} style={{ whiteSpace: 'nowrap' }}>{part}{i < all.length - 1 ? '\u00A0· ' : ''}</span>
              ))}
              right={props.length > 0 ? (
                /* ΤΟ ΑΡΧΕΙΟ ΕΙΝΑΙ ΤΟ ΠΑΡΑΔΟΤΕΟ, ΑΡΑ ΚΑΘΕΤΑΙ ΣΤΗΝ ΤΑΥΤΟΤΗΤΑ ΤΟΥ
                   ΕΓΓΡΑΦΟΥ. Δίπλα στο ποιος και για πότε, όχι στο τέλος της
                   σελίδας όπου θα το έβρισκε μόνο όποιος κύλησε ως κάτω. */
                <span className="po-noprint">
                  <Btn variant="primary" onClick={download}>Κατέβασε κατάσταση</Btn>
                </span>
              ) : undefined}
            />

            {/* ΤΙ ΛΕΙΠΕΙ, ΠΡΙΝ ΑΠΟ ΚΑΘΕ ΑΡΙΘΜΟ. Είναι η πρώτη ερώτηση του
                λογιστή και μέχρι πρόσφατα την απαντούσε μόνος του κατεβαίνοντας
                τις κάρτες. Οσα εμποδίζουν το κλείσιμο γράφονται πρώτα. */}
            {gaps.length > 0 && (
              <Card>
                <p style={over}>Τι λείπει από αυτή τη χρήση</p>
                <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0 0', display: 'grid', gap: 1 }}>
                  {gaps.map(g => (
                    <li key={g.key} style={{
                      fontSize: 13, padding: '9px 0', borderTop: '1px solid var(--border-subtle)', lineHeight: 1.55,
                      color: g.blocking ? 'var(--text-primary)' : 'var(--text-secondary)',
                      fontWeight: g.blocking ? 600 : 400,
                    }}>{g.text}</li>
                  ))}
                </ul>
                <p style={{ ...meta, margin: '12px 0 0' }}>
                  Σημαίνει ότι δεν καταχωρήθηκε, όχι ότι δεν υπάρχει.
                </p>
              </Card>
            )}

            {props.length > 0 && (
            <Card>
              <p style={over}>Σύνοψη χρήσης {year}</p>
              {totals.hasEntries ? (
                <div style={{ marginTop: 10 }}>
                  {row('Έσοδα από ενοίκια και βραχυχρόνια', feAuto(totals.income))}
                  {/* ΟΤΑΝ ΥΠΑΡΧΕΙ ΣΥΝΙΔΙΟΚΤΗΣΙΑ ΛΕΓΟΝΤΑΙ ΚΑΙ ΤΑ ΔΥΟ, ΟΠΩΣ ΣΤΟ
                      ΑΡΧΕΙΟ. Η γραμμή του Ε2 θέλει το ποσό ΤΟΥ ΑΚΙΝΗΤΟΥ· η
                      δήλωση εισοδήματος θέλει το μερίδιο. Ο λογιστής χρειάζεται
                      κι τα δύο — είναι δουλειά της οθόνης να μην τον βάλει να
                      πολλαπλασιάσει μόνος του. */}
                  {totals.hasShare && row('Αναλογία εσόδων του ιδιοκτήτη', feAuto(totals.incomeShare))}
                  {row('Καταγεγραμμένες δαπάνες', feAuto(totals.expenses))}
                  {totals.hasShare && row('Αναλογία δαπανών του ιδιοκτήτη', feAuto(totals.expensesShare))}
                  {/* Ο ΕΝΔΕΙΚΤΙΚΟΣ ΦΟΡΟΣ ΔΕΝ ΕΙΝΑΙ ΜΕΤΡΗΜΕΝΟ ΜΕΓΕΘΟΣ, ΑΡΑ ΔΕΝ
                      ΚΑΘΕΤΑΙ ΣΤΗΝ ΙΔΙΑ ΤΑΞΗ ΜΕ ΤΑ ΔΥΟ ΑΠΟ ΠΑΝΩ. */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, paddingTop: 12 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>Ενδεικτικός φόρος εισοδήματος</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{feAuto(estTax)}</span>
                  </div>
                  <p style={{ ...meta, margin: '10px 0 0' }}>
                    Ενοίκια της χρήσης όπως στο Ε2, δηλαδή όσα οφείλονται ανεξάρτητα από την είσπραξη, όχι συμβατικό μίσθωμα επί δώδεκα. {bracketsLabelForYear(year)}. {deductionNote(est, year)} {totals.hasShare ? 'Υπολογίζεται στην αναλογία του ιδιοκτήτη, όχι στο σύνολο του ακινήτου. ' : ''}{est.bankMatters ? '' : PRESUMPTIVE_RULE}
                    {' '}{asOfLine(taxLimitAsOf('rent'))}.
                  </p>
                </div>
              ) : (
                /* ΚΑΜΙΑ ΚΑΤΑΧΩΡΗΣΗ ΣΗΜΑΙΝΕΙ ΚΑΜΙΑ ΚΑΤΑΧΩΡΗΣΗ. Τρία μηδενικά και
                   ένας «φόρος 0,00€» είναι υπολογισμός πάνω στο τίποτα, με το
                   κύρος του αριθμού. */
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '10px 0 0', lineHeight: 1.7 }}>
                  Καμία καταχώρηση εσόδου ή δαπάνης για τη χρήση {year}.
                  Αν περίμενες κινήσεις, άλλαξε χρονιά από πάνω.
                </p>
              )}
            </Card>
            )}

            {lines.map((x, i) => {
              const quiet = x.income === 0 && x.expenses === 0;
              const byCategory = Object.entries((x.p.expenses || []).reduce<Record<string, number>>((m, e) => {
                const k = e.category || 'Χωρίς κατηγορία';
                m[k] = (m[k] || 0) + (e.amount || 0); return m;
              }, {})).sort((a, b) => b[1] - a[1]);
              // Η ΤΑΥΤΟΤΗΤΑ ΤΗΣ ΓΡΑΜΜΗΣ ΤΟΥ ΕΝΤΥΠΟΥ, ΣΕ ΜΙΑ ΣΕΙΡΑ. Το ποσοστό
              // γράφεται μόνο όταν ΔΕΝ είναι ολόκληρο: το «100%» δίπλα σε κάθε
              // ακίνητο είναι θόρυβος, το «50%» είναι μισή δήλωση.
              const ident = [
                x.p.address,
                x.p.atak ? `ΑΤΑΚ ${x.p.atak}` : null,
                Number(x.p.sqm) > 0 ? `${fn(Number(x.p.sqm), Number.isInteger(Number(x.p.sqm)) ? 0 : 2)} τ.μ.` : null,
                Number(x.p.ownership) > 0 && Number(x.p.ownership) < 100 ? `συνιδιοκτησία ${fpRate(Number(x.p.ownership))}` : null,
              ].filter(Boolean).join(' · ');

              return (
                <Card key={`${i}-${x.p.name}`}>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{x.p.name}</div>
                  {ident && (
                    <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4, fontFamily: T.font.sans }}>{ident}</div>
                  )}

                  {quiet ? (
                    /* ΤΟ ΜΗΔΕΝ ΛΕΓΕΤΑΙ, ΔΕΝ ΤΥΠΩΝΕΤΑΙ. Μια σειρά «Δαπάνες έτους
                       0,00€» μοιάζει με αποτέλεσμα υπολογισμού· εδώ δεν έγινε
                       κανένας υπολογισμός, γιατί δεν υπήρξε καμία καταχώρηση. */
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '12px 0 0', lineHeight: 1.7 }}>
                      Καμία κίνηση στη χρήση {year}.
                      {x.p.rent_monthly ? ` Σήμερα νοικιάζεται ${feAuto(x.p.rent_monthly)} τον μήνα.` : ''}
                    </p>
                  ) : (
                    <div style={{ marginTop: 12 }}>
                      {x.rentAnnual > 0 && row(`Ενοίκια ${year}${x.rentMonths > 0 ? ` · ${x.rentMonths} ${x.rentMonths === 1 ? 'μήνας' : 'μήνες'}` : ''}`, feAuto(x.rentAnnual))}
                      {/* ΤΟ ΔΕΔΟΥΛΕΥΜΕΝΟ ΔΕΝ ΕΙΝΑΙ ΕΙΣΠΡΑΞΗ. Το ποσό από πάνω είναι η
                          βάση του Ε2· εδώ λέγεται πόσο από αυτό μπήκε στ' αλήθεια. */}
                      {x.rentAnnual > 0 && x.rentCollected !== null && row(
                        x.rentCollected < x.rentAnnual
                          ? `Εισπράχθηκαν · ανείσπρακτα ${feAuto(x.rentAnnual - x.rentCollected)}`
                          : 'Εισπράχθηκαν όλα',
                        feAuto(x.rentCollected))}
                      {x.income === 0 && x.p.rent_monthly ? (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '9px 0', borderBottom: '1px solid var(--border-subtle)', lineHeight: 1.6 }}>
                          Σήμερα νοικιάζεται {feAuto(x.p.rent_monthly)} τον μήνα, χωρίς καταχωρημένη είσπραξη στη χρήση {year}.
                        </div>
                      ) : null}
                      {x.shortGross > 0 && row('Βραχυχρόνια, δηλωτέο ακαθάριστο', feAuto(x.shortGross))}
                      {x.staysUnresolved > 0 && (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '9px 0', borderBottom: '1px solid var(--border-subtle)', lineHeight: 1.6 }}>
                          {x.staysUnresolved === 1
                            ? 'Μία διαμονή δεν δηλώνει αν το ποσό της είναι ακαθάριστο ή καθαρή είσπραξη. Μπαίνει όπως καταχωρήθηκε.'
                            : `${x.staysUnresolved} διαμονές δεν δηλώνουν αν το ποσό τους είναι ακαθάριστο ή καθαρή είσπραξη. Μπαίνουν όπως καταχωρήθηκαν.`}
                        </div>
                      )}
                      {x.expenses > 0 && row('Δαπάνες χρήσης', feAuto(x.expenses))}
                      {byCategory.length > 0 && (
                        <div style={{ marginTop: 12 }}>
                          <div style={{ ...over, marginBottom: 8 }}>Δαπάνες ανά κατηγορία</div>
                          {byCategory.map(([cat, amt]) => (
                            <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '4px 0', fontSize: 12 }}>
                              <span style={{ color: 'var(--text-secondary)' }}>{cat}</span>
                              <span style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)' }}>{feAuto(amt)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}

            {props.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13, padding: '26px 20px', lineHeight: 1.7 }}>
                <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Κανένα ακίνητο για τη χρήση {year}</div>
                Άλλαξε χρονιά από πάνω.
              </div>
            )}

            {/* ΤΙ ΔΕΝ ΠΕΡΝΑΕΙ ΑΠΟ ΕΔΩ, ΛΕΓΕΤΑΙ ΜΙΑ ΦΟΡΑ ΚΑΙ ΚΑΘΑΡΑ. Ο ιδιοκτήτης
                διαβάζει «ο λογιστής δεν βλέπει πελατολόγιο ούτε στοιχεία τρίτων»
                τη στιγμή που βγάζει τον σύνδεσμο· ο λογιστής πρέπει να ξέρει την
                ίδια συμφωνία από την άλλη πλευρά, για να μη νομίζει ότι κάτι
                χάθηκε. */}
            {props.length > 0 && (
              <p style={{ ...meta, margin: '18px 0 0' }}>
                Ο σύνδεσμος μεταφέρει ποσά και στοιχεία ακινήτων, καμία ταυτότητα τρίτου: ούτε μισθωτή, ούτε επισκέπτη, ούτε προμηθευτή.
                Το ΑΦΜ του μισθωτή, που ζητά το Ε2, το έχει ο ιδιοκτήτης.
              </p>
            )}

            {/* Ο ΛΟΓΙΣΤΗΣ ΜΕ ΠΟΛΛΟΥΣ ΠΕΛΑΤΕΣ ΤΟ ΜΑΘΑΙΝΕΙ ΕΔΩ, ΟΧΙ ΑΠΟ ΔΙΑΦΗΜΙΣΗ:
                τη στιγμή που κρατά τον έναν σύνδεσμο και σκέφτεται τους άλλους
                εβδομήντα εννιά. Και μαθαίνει ΚΑΙ ότι θέλει λογαριασμό, γιατί
                αλλιώς το κλικ τον βγάζει σε τοίχο σύνδεσης χωρίς εξήγηση. */}
            <div className="po-noprint" style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)', marginTop: T.sp.xxl, lineHeight: 1.8 }}>
              Έχεις κι άλλους πελάτες με PROPERWISE;{' '}
              <Link href="/accountant/workspace" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Δες τους όλους μαζί</Link>, με ό,τι λείπει από τον καθένα.
              {/* Ο ΦΑΚΕΛΟΣ ΔΕΝ ΚΑΤΕΒΑΙΝΕΙ ΑΠΟ ΕΔΩ ΚΑΙ ΕΧΕΙ ΛΟΓΟ. Ο σύνδεσμος ανοίγει
                  χωρίς λογαριασμό και ο φάκελος έχει μισθωτές, ΑΦΜ και παραστατικά.
                  Τον κατεβάζει μόνο συνδεδεμένος λογιστής, όσο ισχύει η σύνδεση. */}
              <div style={{ ...meta, marginTop: 4 }}>Χρειάζεται δικός σου λογαριασμός, μία φορά. Εκεί κατεβάζεις και τον φάκελο που σου στέλνει ο πελάτης, με τη σύγκριση του Ε2 με την ΑΑΔΕ.</div>
            </div>

            {/* Ο ΕΠΙΣΚΕΠΤΗΣ ΤΟ ΜΑΘΑΙΝΕΙ (20261211100000). Το άνοιγμα του συνδέσμου
                γράφεται στο ιστορικό του ιδιοκτήτη· μόνο στον σύνδεσμο, όχι στο
                μέλος γραφείου, που γράφεται στο firm_access_log. */}
            {!ownerId && (
              <div style={{ ...meta, textAlign: 'center', marginTop: 16 }}>{PORTAL_LOG_NOTICE}</div>
            )}
            <div style={{ ...meta, textAlign: 'center', marginTop: ownerId ? 16 : 4 }}>
              Με το PROPERWISE · μόνο για ανάγνωση · <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)' }}>Απόρρητο</a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
