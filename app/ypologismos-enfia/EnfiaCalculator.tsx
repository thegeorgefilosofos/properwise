'use client';
import { OBJECTIVE_VALUES } from '@/lib/tax/aade';
// ═══════════════════════════════════════════════════════════════════════════
// ΔΩΡΕΑΝ ΥΠΟΛΟΓΙΣΤΗΣ ΕΝΦΙΑ — ο διαδραστικός πυρήνας
// ─────────────────────────────────────────────────────────────────────────
// Ίδια αρχή με τον υπολογιστή φόρου ενοικίων: η λογική υπάρχει ήδη δοκιμασμένη
// στο lib/billing/enfia.ts, με νομική παραπομπή ανά συντελεστή. Εδώ απλώς
// γίνεται προσβάσιμη χωρίς εγγραφή.
//
// ΤΙ ΖΗΤΑΜΕ ΚΑΙ ΓΙΑΤΙ ΤΟΣΟ ΛΙΓΑ
// Ο πλήρης ΕΝΦΙΑ θέλει δεκάδες πεδία. Ο επισκέπτης όμως δεν έχει λόγο να μας
// αφιερώσει δέκα λεπτά πριν μας ξέρει και τα τέσσερα πεδία εδώ καλύπτουν τη
// συντριπτική πλειονότητα των διαμερισμάτων: τετραγωνικά, τιμή ζώνης, όροφος,
// παλαιότητα. Το ποσοστό ιδιοκτησίας μπαίνει μόνο όταν δεν είναι 100%.
//
// Η ΤΙΜΗ ΖΩΝΗΣ ΕΙΝΑΙ ΤΟ ΜΟΝΟ ΔΥΣΚΟΛΟ. Δεν τη θυμάται κανείς απ' έξω, οπότε
// λέμε ΠΟΥ τη βρίσκει αντί να την απαιτήσουμε σιωπηλά.
//
// ΤΙ ΔΕΝ ΜΑΝΤΕΥΟΥΜΕ: η συνολική αξία της ακίνητης περιουσίας καθορίζει και τη
// μείωση και την προσαύξηση. Την υπολογίζουμε από το ΙΔΙΟ ακίνητο όταν ο
// χρήστης δεν πει άλλο — και το γράφουμε καθαρά, γιατί όποιος έχει και δεύτερο
// ακίνητο θα δει διαφορετικό ποσό στο εκκαθαριστικό.
// ═══════════════════════════════════════════════════════════════════════════
import { useMemo, useId, useRef, useState, type ReactNode } from 'react';
import { T } from '@/components/tokens';
import { feWhole } from '@/lib/core/format';
import { parseAmount } from '@/lib/core/greek';
import { enfiaFloorCoef, enfiaAgeCoef, enfiaAgeChoices, ENFIA_ZONE_TAX, ENFIA_FLOOR_COEF, ENFIA_AGE_BANDS, ENFIA_AUX_COEF, ENFIA_FACADE_COEF, ENFIA_DEFAULT_FACADES, ENFIA_PRE_YEAR, ENFIA_EXTRA_TAX_FREE, ENFIA_SURCHARGE_THRESHOLD } from '@/lib/billing/enfia';
import { ENFIA_FLOOR_LABEL, ENFIA_FLOOR_SHORT } from '@/lib/billing/enfiaFloors';
import { enfiaInstalments, ENFIA_INSTALMENTS, ENFIA_MIN_INSTALMENT, ENFIA_NOT_DUE_UP_TO } from '@/lib/tools/enfiaSchedule';
import { greekPropertyTaxObligations } from '@/lib/tax/greekTaxCalendar';
import { smallSettlementRelief } from '@/lib/tools/enfiaRelief';
import { enfiaLedger, enfiaWealthBracketLimit } from '@/lib/tools/enfiaLedger';
import { useToolState, ToolActions, ToolPaper, ToolPaperFoot } from '@/app/ToolShare';
import { EstimateNote, ToolClampNote } from '@/app/ToolNotes';
import { ToolNumField, ToolFields, ToolHero, ToolLedger } from '@/app/ToolParts';
import { ToolSelect } from '@/app/ToolSelect';
import { ResultDock } from './ResultDock';

import LiveResult from '@/components/LiveResult';
const amount = (s: string): number => Math.max(0, parseAmount(s) ?? 0);

import { SPEC } from './spec';
import { useToolDict, useToolEn, type ToolEn, NO_EN } from '@/lib/i18n/toolEn';
import { localHref } from '@/lib/i18n/paths';
import { fmtFor, grDate } from '@/lib/core/format';
import { enfiaInputs, enfiaPublicEstimate, enfiaSignupHref } from '@/lib/tools/enfiaCarry';
import { ToolCtaHref } from '@/app/ToolCtaLink';
import dynamic from 'next/dynamic';
import { withToolSource } from '@/lib/tools/toolCarry';
// Κατεβαίνει όταν ανοίξει η ερώτηση, όχι με τη σελίδα (perf:budget, 28/12/2026).
const ZoneFinder = dynamic(() => import('@/components/ZoneFinder').then(m => m.ZoneFinder), { ssr: false });
const PATH = '/ypologismos-enfia';
type EnfiaEn = NonNullable<ToolEn['enfia']>;

// Οι ετικέτες αντλούνται από τα ΚΛΕΙΔΙΑ του lib, ώστε αν προστεθεί συντελεστής
// να μη μείνει η οθόνη πίσω σιωπηλά.
// Οι ετικέτες ζουν στο lib/billing/enfiaFloors.ts, κοινές με τον πίνακα ελέγχου.
const FLOORS: { key: keyof typeof ENFIA_FLOOR_COEF; label: string }[] =
  (Object.keys(ENFIA_FLOOR_COEF) as (keyof typeof ENFIA_FLOOR_COEF)[]).map(key => ({ key, label: ENFIA_FLOOR_LABEL[key] }));
// Τα κλιμάκια παλαιότητας ΔΕΝ ξαναγράφονται εδώ: έρχονται από το enfia.ts, μαζί
// με τις ετικέτες τους. Πριν, οι δύο οθόνες είχαν διαφορετικά λεκτικά για το
// ίδιο κλειδί — και καμία δεν είχε το κλιμάκιο 15-19 ετών.
//
// ΚΑΙ ΜΕ ΤΑ ΕΤΗ ΤΩΝ ΠΑΛΙΩΝ ΚΤΙΡΙΩΝ ΓΡΑΜΜΕΝΑ ΣΤΗΝ ΕΠΙΛΟΓΗ (13.10.2026). Ο νόμος
// δίνει 0,8 σε όσα ανεγέρθηκαν πριν από το 1930 και 0,60 σε όσα έχουν πάνω από
// 100 χρόνια (άρθρο 11 ν. 5219/2025, πηγή στο lib/billing/enfia.ts). Η επιλογή
// λέει ποια έτη πιάνει κάθε κανόνας για τη χρονιά της σελίδας, ώστε ο
// ιδιοκτήτης κτιρίου του 1925 να μη χρειάζεται να κάνει αφαίρεση για να βρει
// ότι το δικό του είναι το «Άνω των 100 ετών» και όχι το «26 έτη και άνω».
const ageLabel = (choices: { key: string; label: string }[], key: string): string =>
  choices.find(a => a.key === key)?.label ?? ENFIA_AGE_BANDS.find(a => a.key === key)?.label ?? key;

export function EnfiaCalculator({ year, today, cta }: {
  year: number; today: string;
  /** Η πρόσκληση του τέλους, αποδομένη στη σελίδα: βλ. `ToolCta` στο app/PublicChrome.tsx. */
  cta: ReactNode;
}) {
  // ── Η ΙΔΙΑ ΟΘΟΝΗ ΣΤΑ ΑΓΓΛΙΚΑ (/en/enfia-calculator) ──────────────────────
  // Ιδιος υπολογισμός· αλλάζουν οι λέξεις (lib/i18n/en/tools/enfia.ts) και η
  // γραφή των αριθμών (`fmtFor`). Στα ελληνικά οι μορφοποιητές είναι οι ίδιοι.
  // Τα αγγλικά έρχονται από τον πάροχο του /en (lib/i18n/toolEn.ts)· εδώ δεν
  // εισάγεται κανένα αγγλικό λεξικό, ώστε να μην κατεβαίνει στα ελληνικά.
  const { en: X, locale } = useToolDict('enfia'), en = X !== undefined, E = (X?.E ?? NO_EN) as EnfiaEn['E'], path = localHref(locale, PATH);
  const { fe, fn, fpRate, feRate, feSigned, feWhole } = fmtFor(locale);
  const feAuto = fe;
  const [v, set] = useToolState(SPEC, path);
  const sqm = v.tm, zonePrice = v.zoni, floor = v.orofos, age = v.palaiotita, ownership = v.pososto, auxSqm = v.voith;
  const [zoneSeen, setZoneSeen] = useState(false);
  const zoneRef = useRef<HTMLDetailsElement>(null), formRef = useRef<HTMLDivElement>(null), resultRef = useRef<HTMLDivElement>(null);
  const ids = { sqm: useId(), zone: useId(), floor: useId(), age: useId(), own: useId(), aux: useId(), stated: useId() };

  // Ο ΚΑΝΟΝΑΣ ΤΟΥ ΠΟΣΟΣΤΟΥ ΓΡΑΦΕΤΑΙ ΜΙΑ ΦΟΡΑ: τον διαβάζουν ο υπολογισμός, το
  // χαρτί και η σημείωση που λέει ότι η τιμή του πεδίου δεν πέρασε ως έχει.
  const own = Math.min(100, Math.max(1, amount(ownership) || 100));
  const smallRelief = X ? X.smallRelief(year) : smallSettlementRelief(year, true);
  const ages = useMemo(() => (X ? X.ageChoices(year) : enfiaAgeChoices(year)), [year, X]);
  const floorLabel = (k: string) => (X ? X.floor : ENFIA_FLOOR_LABEL)[k as keyof typeof ENFIA_FLOOR_LABEL];

  // ΤΑ ΠΕΔΙΑ ΔΙΑΒΑΖΟΝΤΑΙ ΣΤΟ lib/tools/enfiaCarry.ts (`enfiaInputs`), κοινά με τη
  // συνέχεια της εγγραφής: το πρώτο ακίνητο στον πίνακα παίρνει τις ίδιες
  // εισόδους και τον ΙΔΙΟ ΕΝΦΙΑ με αυτόν που βλέπει εδώ ο επισκέπτης. Οι
  // σημειώσεις από κάτω εξηγούν τι κάνει εκείνη η ανάγνωση και γιατί.
  const r = useMemo(() => {
    const i = enfiaInputs(v);
    if (!i) return null;
    // Η ΑΞΙΑ ΕΙΝΑΙ ΤΟΥ ΑΡΘΡΟΥ 6 ν. 5219/2025 (27/12/2026, `taxableValueArt6` στο
    // lib/billing/enfia.ts, με την πηγή και τη μέτρηση). Ήταν τ.μ. × τιμή ζώνης και
    // έβαζε το σπίτι σε λάθος κλιμάκιο μείωσης. Όποιος έχει το εκκαθαριστικό γράφει
    // την αξία του στα «Περισσότερα στοιχεία» και υπερισχύει εκείνη.
    // ══ ΤΟ ΠΟΣΟΣΤΟ ΙΔΙΟΚΤΗΣΙΑΣ ΕΦΑΡΜΟΖΟΤΑΝ ΔΥΟ ΦΟΡΕΣ ═══════════════════════════
    // Οι δύο τιμές που ζητά η μηχανή ΔΕΝ είναι η ίδια αξία:
    //
    //   `totalValue`     η συνολική περιουσία ΤΟΥ ΦΟΡΟΛΟΓΟΥΜΕΝΟΥ, άρα ΜΕΡΙΔΙΟ
    //   `propertyValue`  η αντικειμενική αξία ΤΟΥ ΑΚΙΝΗΤΟΥ, άρα ΟΛΟΚΛΗΡΗ
    //
    // Εδώ περνούσαν κι οι δύο ίσες με το μερίδιο. Η `enfiaExtraPropertyTax` της
    // Ενότητας Γ κόβει η ίδια στο ποσοστό —το γράφει στην υπογραφή της— οπότε το
    // 50% εφαρμοζόταν δεύτερη φορά — κι μαζί έπεφτε κι το κατώφλι των 400.000€
    // κάτω από το οποίο ο πρόσθετος φόρος δεν υπάρχει καθόλου.
    //
    // ΜΕΤΡΗΜΕΝΟ: 300 τ.μ. σε ζώνη 3.000€/τ.μ. με 50% ιδιοκτησία έβγαζε 731,75€
    // αντί για 1.681,75€. Λάθος 950,00€, ΠΑΝΤΑ προς τα κάτω. Σε δημόσια σελίδα
    // χωρίς εγγραφή αυτό δεν είναι σφάλμα αριθμού, είναι υπόσχεση: κάποιος
    // βάζει στην άκρη 732€ κι το εκκαθαριστικό του ζητά 1.682€.
    //
    // Η ΙΔΙΑ ΕΦΑΡΜΟΓΗ ΤΟ ΕΚΑΝΕ ΗΔΗ ΣΩΣΤΑ ΔΙΠΛΑ: `lib/billing/enfia.ts` γράφει
    // `totalValue: value * pct / 100, propertyValue: value`. Ο δημόσιος
    // υπολογιστής ήταν ο μόνος που διαφωνούσε με τη μηχανή του προϊόντος.
    //
    // Με ιδιοκτησία 100% τα δύο μονοπάτια είναι ταυτόσημα: καμία αλλαγή για τη
    // συντριπτική πλειοψηφία όσων ανοίγουν τη σελίδα.
    //
    // ΟΙ ΒΟΗΘΗΤΙΚΟΙ ΧΩΡΟΙ ΜΕΤΡΟΥΝ ΚΑΙ ΣΤΗΝ ΑΞΙΑ, με το 20% του εμβαδού τους (άρθρο 6
    // παρ. 8.1.6)· ο φόρος τους μένει χωριστή γραμμή, συντελεστής 0,10 χωρίς όροφο.
    const res = enfiaPublicEstimate(i);
    return res ? { ...res, value: i.value, valueFrom: i.valueFrom, share: i.share, own: i.own, zone: i.zone, aux: i.aux } : null;
  }, [v]);

  // Ο ΚΥΡΙΟΣ ΦΟΡΟΣ, Η ΜΕΙΩΣΗ ΚΑΙ ΤΟ ΕΤΗΣΙΟ ΑΘΡΟΙΖΟΥΝ ΣΤΟ ΛΕΠΤΟ (lib/tools/enfiaLedger.ts).
  const ledger = r ? enfiaLedger(r) : null;
  const bracket = r ? enfiaWealthBracketLimit(r.share) : null;
  // Πόσες δόσεις και πόσο η πρώτη, από τον ίδιο πίνακα που τυπώνεται από κάτω.
  const instalmentRows = r ? enfiaInstalments(r.annual, year) : [];
  const instalmentCount = instalmentRows.length;
  // Φόρος έως 1€ δεν είναι απαιτητός: το ετήσιο γράφεται, δίπλα «για πληρωμή 0,00€».
  const notDue = !!r && r.annual > 0 && !instalmentCount;
  const firstInstalment = instalmentRows[0]?.amount ?? 0;
  // Η ΕΠΟΜΕΝΗ ΔΟΣΗ ΣΤΗ ΘΕΣΗ ΤΟΥ «ΑΝΑ ΜΗΝΑ» (κριτική σχεδίασης, 10/12/2026): ο
  // επισκέπτης ρωτά πόσο και ως πότε· από τον ίδιο πίνακα δόσεων.
  const nextRow = instalmentRows.find(x => x.date >= today) ?? null;

  return (
    <div style={{ fontFamily: T.font.sans }}>
      {/* ΠΕΝΤΕ ΠΕΔΙΑ, ΜΙΑ ΣΕΙΡΑ — ΚΑΙ ΤΟ ΓΙΑΤΙ ΔΕΝ ΗΤΑΝ ΕΤΣΙ, ΜΕΤΡΗΜΕΝΟ.
          Πρώτα ήταν ρητές δύο στήλες (2+2+1: το ποσοστό μόνο του με τρύπα δίπλα
          του). Μετά έγινε σειρά πεδίων με flex-grow, ώστε το τελευταίο να
          απλώνεται αντί να αφήνει τρύπα. Και όντως δεν άφηνε — αλλά έμενε ΜΟΝΟ
          ΤΟΥ σε δεύτερη σειρά, πέρα πέρα, κάτω από τέσσερα κανονικά πεδία.

          ΤΟ ΝΟΥΜΕΡΟ: στα 1440 το δοχείο μετρά 1044 και η βάση του flex είναι
          200 ανά πεδίο· πέντε πεδία με τέσσερα κενά των 14 ζητούν 1056. Δώδεκα
          εικονοστοιχεία λιγότερα από όσα χρειάζονται, δηλαδή η δεύτερη σειρά
          γεννιόταν από δώδεκα εικονοστοιχεία.

          ΤΟ ΠΛΕΓΜΑ ΔΕΝ ΡΩΤΑΕΙ ΑΝ ΧΩΡΑΝΕ, ΤΙΣ ΜΟΙΡΑΖΕΙ. Πέντε στήλες `1fr`
          δίνουν πέντε ίσα πεδία σε ΚΑΘΕ πλάτος, χωρίς κατώφλι να περαστεί: στα
          1044 βγαίνουν 199 το καθένα. Πιο κάτω τα σπασίματα του `fixed-cols`
          κάνουν τη δουλειά τους — 3+2 στην ταμπλέτα, μία στήλη στο τηλέφωνο.

          Η ΣΤΟΙΧΙΣΗ ΕΙΝΑΙ ΣΤΟ ΚΑΤΩ ΑΚΡΟ ΚΑΙ ΕΧΕΙ ΛΟΓΟ. Στη στενή ζώνη
          821–845 το πεδίο πέφτει στα 137 και η ετικέτα «Ποσοστό ιδιοκτησίας»
          τυλίγεται σε δεύτερη γραμμή. Με στοίχιση στην ΑΡΧΗ, αυτό κατέβαζε το
          κουτί του κατά μία γραμμή και τα πέντε κουτιά κάθονταν σε δύο
          στάθμες· με στοίχιση στο ΚΑΤΩ άκρο η ετικέτα μεγαλώνει προς τα πάνω
          και τα κουτιά μένουν σε μία. Καμία στήλη εδώ δεν κουβαλά σημείωση από
          κάτω, οπότε το κάτω άκρο είναι όντως το κουτί. */}
      {/* ΚΑΙ ΣΤΗΝ ΤΑΜΠΛΕΤΑ ΧΩΡΙΣ ΤΡΥΠΑ. Το 3+2 άφηνε κενό κελί κάτω από τον
          όροφο στα 820. Έξι λωρίδες κάνουν τα πέντε 3+2 ΖΥΓΙΣΜΕΝΑ (δύο λωρίδες
          το καθένα από πάνω, τρεις από κάτω). Στο τηλέφωνο τα δύο ποσά μένουν
          δίπλα δίπλα και οι επιλογείς με το ποσοστό παίρνουν όλο το πλάτος,
          γιατί στη μισή στήλη το «26 έτη και άνω» κοβόταν (`.fc-5-even` στο
          globals.css). Κάτω από τα 340 όλα γίνονται μία στήλη. */}
      {/* ΣΤΟ ΚΟΙΝΟ ΠΛΕΓΜΑ ΤΩΝ ΤΕΣΣΑΡΩΝ (`ToolFields`). Ηταν έξι λωρίδες με
          κλάση μόνο γι' αυτόν (`fc-5-even`): στα 768 τα τρία πάνω έπιαναν δύο
          λωρίδες και τα δύο κάτω τρεις, οπότε καμία κάθετη δεν συνέχιζε από
          σειρά σε σειρά. Τώρα τέσσερα πεδία σε μία σειρά και το ποσοστό στην
          επόμενη, στην ίδια στήλη με τα τετραγωνικά· στην ταμπλέτα δύο και δύο.
          Η βοήθεια ζει κάτω από το πεδίο που εξηγεί. */}
      {/* ΤΟ ΑΠΟΤΕΛΕΣΜΑ ΜΕΝΕΙ ΣΤΟ ΜΑΤΙ ΟΣΟ ΣΥΜΠΛΗΡΩΝΕΤΑΙ Η ΦΟΡΜΑ (16/12/2026).
          Από τα 1024 η φόρμα πιάνει την αριστερή στήλη και η κάρτα τη δεξιά,
          καρφωμένη κάτω από την κεφαλίδα: κάθε αλλαγή φαίνεται αμέσως δίπλα στο
          πεδίο που την έκανε. Πιο στενά η κάρτα μένει κάτω από τη φόρμα και ένα
          ταμπλό στη βάση της οθόνης δείχνει το ετήσιο (`ResultDock`). */}
      <div className="enfia-split">
      <div className="enfia-form" ref={formRef}>
      <ToolFields>
        <ToolNumField id={ids.sqm} label={en ? E.sqm : 'Τετραγωνικά'} value={sqm} onChange={x => set('tm', x)}
          unit={en ? E.sqmUnit : 'τ.μ.'} unitPad={44}/>
        <ToolNumField id={ids.zone} label={en ? E.zone : 'Τιμή ζώνης'} value={zonePrice} onChange={x => set('zoni', x)}
          unit={en ? E.zoneUnit : '€/τ.μ.'} unitPad={52}
          hint={en ? <>{E.zoneHint[0]}<a href={OBJECTIVE_VALUES} target="_blank" rel="noopener noreferrer"
              style={{ color: 'var(--accent)' }}>{E.zoneHint[1]}</a>{E.zoneHint[2]}</> : <>Στο συμβόλαιο, στο Ε9 ή στον{' '}
            <a href={OBJECTIVE_VALUES} target="_blank" rel="noopener noreferrer"
              style={{ color: 'var(--accent)' }}>χάρτη αντικειμενικών αξιών</a>.</>}/>
        <ToolSelect label={en ? E.floor : 'Όροφος'} value={floor} onChange={x => set('orofos', x)}
          options={FLOORS.map(f => ({ value: f.key, label: floorLabel(f.key) }))}/>
        <ToolSelect label={en ? E.age : 'Παλαιότητα'} value={age} onChange={x => set('palaiotita', x)}
          options={ages.map(a => ({ value: a.key, label: a.label }))}
          hint={en ? E.ageHint : `Τα έτη μετρούν από τη νεότερη οικοδομική άδεια (χωρίς άδεια, από την κατασκευή)· το «πριν από το ${ENFIA_PRE_YEAR}» κρίνεται από το έτος ανέγερσης.`}/>
        <ToolNumField id={ids.own} label={en ? E.share : 'Ποσοστό ιδιοκτησίας'} value={ownership} onChange={x => set('pososto', x)}
          unit="%" mode="numeric" hint={en ? E.shareHint : 'Αν το ακίνητο είναι συνιδιόκτητο.'}/>
        <ToolNumField id={ids.aux} label={en ? E.aux : 'Βοηθητικοί χώροι'} value={auxSqm} onChange={x => set('voith', x)}
          unit={en ? E.sqmUnit : 'τ.μ.'} unitPad={44} hint={en ? E.auxHint : 'Αποθήκη ή θέση στάθμευσης. Προαιρετικό.'}/>
      </ToolFields>

      {/* Η ΤΙΜΗ ΖΩΝΗΣ ΧΩΡΙΣ ΑΛΛΗ ΙΣΤΟΣΕΛΙΔΑ (28/12/2026). Ο κατάλογος είναι στα ελληνικά,
          όπως τον γράφει το ΦΕΚ· στα αγγλικά μένει ο σύνδεσμος του χάρτη. */}
      {!en && (
        <details className="enfia-not" ref={zoneRef} onToggle={e => { if (e.currentTarget.open) setZoneSeen(true); }}>
          <summary>Δεν ξέρεις την τιμή ζώνης;</summary>
          <div style={{ paddingTop: 10 }}>
            {zoneSeen && <ZoneFinder action={eur => (
              <button type="button" onClick={() => { set('zoni', String(eur)); if (zoneRef.current) zoneRef.current.open = false; formRef.current?.scrollIntoView({ block: 'center' }); }}>Χρήση στον υπολογισμό</button>
            )}/>}
          </div>
        </details>
      )}

      {/* Η ΑΞΙΑ ΤΟΥ ΕΚΚΑΘΑΡΙΣΤΙΚΟΥ, ΓΙΑ ΟΠΟΙΟΝ ΤΟ ΕΧΕΙ (27/12/2026). Κλειστό: οι έξι
          ερωτήσεις από πάνω αρκούν για εκτίμηση. Ανοιχτό όταν έχει ήδη τιμή, ώστε
          ένας σύνδεσμος με αξία να μην την κρύβει. */}
      <details className="enfia-not" open={v.axia !== '' && v.axia !== '0' ? true : undefined}>
        <summary>{en ? E.more : 'Έχεις το εκκαθαριστικό;'}</summary>
        <div style={{ paddingTop: 10 }}>
          <ToolNumField id={ids.stated} label={en ? E.stated : 'Αξία ακινήτου'} value={v.axia === '0' ? '' : v.axia} onChange={x => set('axia', x)}
            unit="€" hint={en ? E.statedHint : 'Γράψε την αξία που δίνει το εκκαθαριστικό για ολόκληρο το ακίνητο. Χωρίς αυτήν την υπολογίζουμε από τα στοιχεία που έδωσες.'}/>
        </div>
      </details>

      <ToolClampNote notes={[
        own !== amount(ownership) && (en ? E.clamp(fpRate(own)) : `Το ποσοστό ιδιοκτησίας είναι από 1% έως 100%· υπολογίστηκε με ${fpRate(own)}.`),
      ]}/>
      </div>

      <div className="enfia-aside">
      {/* ── Η κεφαλίδα του χαρτιού, πάνω από το αποτέλεσμα ─────────────── */}
      {r && <ToolPaper title={en ? E.paper(year) : `Εκτίμηση ΕΝΦΙΑ ${year}`} on={today} inputs={[
        // Τετραγωνικά, όχι ποσό: «85», όχι «85,00». Δεκαδικά μόνο όταν υπάρχουν.
        { k: en ? E.sqm : 'Τετραγωνικά', v: `${fn(amount(sqm), Number.isInteger(amount(sqm)) ? 0 : 2)}${en ? ' ' + E.sqmUnit : ' τ.μ.'}` },
        { k: en ? E.zone : 'Τιμή ζώνης', v: `${feAuto(amount(zonePrice))}/${en ? E.sqmUnit : 'τ.μ.'}` },
        // «Όροφος 2ος», όχι «Όροφος 2ος όροφος» (#398): δίπλα στο κλειδί η σύντομη
        // ετικέτα, από το ίδιο αρχείο με τις ετικέτες του μενού.
        { k: en ? E.floor : 'Όροφος', v: (X ? X.floorShort : ENFIA_FLOOR_SHORT)[floor as keyof typeof ENFIA_FLOOR_SHORT] ?? floor },
        { k: en ? E.age : 'Παλαιότητα', v: ageLabel(ages, age) },
        { k: en ? E.share : 'Ποσοστό ιδιοκτησίας', v: fpRate(own) },
        ...(r.aux > 0 ? [{ k: en ? E.aux : 'Βοηθητικοί χώροι', v: `${fn(r.aux, Number.isInteger(r.aux) ? 0 : 2)}${en ? ' ' + E.sqmUnit : ' τ.μ.'}` }] : []),
      ]}/>}

      {/* ── Το αποτέλεσμα ──────────────────────────────────────────────── */}
      <div ref={resultRef} className="po-tool-result enfia-res" style={{
        padding: 'clamp(18px, 4vw, 26px)', borderRadius: T.radius.card,
        background: 'var(--surface-raised)', border: '1px solid var(--border-raised)',
        boxShadow: 'var(--well-inset)',
      }}>
        {!r || !ledger ? (
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
            {en ? E.empty : 'Η εκτίμηση εμφανίζεται με τα τετραγωνικά και την τιμή ζώνης.'}
          </p>
        ) : (
          <>
            {/* ΤΟ ΚΟΚΚΙΝΟ ΕΦΥΓΕ. Ο ΕΝΦΙΑ τυπωνόταν σε `--negative`, δηλαδή στο
                χρώμα που η εφαρμογή κρατά για σφάλμα. Ο φόρος δεν είναι σφάλμα
                ούτε κίνδυνος· είναι υποχρέωση που μετρήθηκε. Ο αδελφός
                υπολογιστής ενοικίων το είχε ήδη διορθώσει, αυτός όχι.

                ΔΥΟ ΝΟΥΜΕΡΑ, ΟΧΙ ΤΡΙΑ. Η αντικειμενική αξία ανέβαινε τρίτη στη
                σειρά των μεγάλων, ενώ είναι ΕΝΔΙΑΜΕΣΟ μέγεθος που βγαίνει από
                όσα μόλις πληκτρολόγησε ο χρήστης· κατεβαίνει στην ανάλυση, όπου
                ανήκει. Μένουν το ετήσιο και ο μήνας: αυτό που χρωστάς και αυτό
                που πρέπει να βρίσκεις κάθε μήνα. */}
            {/* ΤΟ ΕΤΗΣΙΟ ΟΔΗΓΕΙ, Ο ΜΗΝΑΣ ΤΟ ΠΛΑΙΣΙΩΝΕΙ. Ακέραια ευρώ στην κορυφή·
                τα λεπτά τα κρατούν η ανάλυση και ο πίνακας των δόσεων. */}
            {/* «ΑΝΑ ΜΗΝΑ» ΜΟΝΟ ΜΕ ΔΩΔΕΚΑ ΔΟΣΕΙΣ (20.10.2026). Καμία δόση κάτω από
                10€: για μικρό ποσό οι δόσεις λιγοστεύουν (lib/tools/enfiaSchedule.ts)
                και το «ανά μήνα» θα έγραφε δόση που δεν υπάρχει. */}
            <ToolHero primary={{ label: en ? E.annual : 'ΕΝΦΙΑ ετησίως', value: fe(r.annual) }}
              secondary={instalmentCount > 1 && nextRow
                ? [{ label: en ? E.nextDue(fmtFor('en').date(nextRow.date)) : `Επόμενη δόση, έως ${grDate(nextRow.date)}`, value: fe(nextRow.amount) }]
                : notDue ? [{ label: en ? E.notDue(feWhole(ENFIA_NOT_DUE_UP_TO)) : `Για πληρωμή, έως ${feWhole(ENFIA_NOT_DUE_UP_TO)} δεν ζητείται`, value: fe(0) }] : []}/>
              <LiveResult say={notDue ? (en ? E.sayNotDue(fe(r.annual)) : `ΕΝΦΙΑ ${fe(r.annual)} τον χρόνο, χωρίς πληρωμή.`) : en ? (instalmentCount === ENFIA_INSTALMENTS ? E.sayMonthly(feAuto(r.annual), feAuto(r.annual / ENFIA_INSTALMENTS))
                : instalmentCount > 1 ? E.sayInstalments(feAuto(r.annual), instalmentCount, feAuto(firstInstalment)) : E.sayOnce(feAuto(r.annual)))
                : instalmentCount === ENFIA_INSTALMENTS
                ? `ΕΝΦΙΑ ${feAuto(r.annual)} τον χρόνο, ${feAuto(r.annual / ENFIA_INSTALMENTS)} τον μήνα.`
                : instalmentCount > 1
                  ? `ΕΝΦΙΑ ${feAuto(r.annual)} τον χρόνο, σε ${instalmentCount} δόσεις των ${feAuto(firstInstalment)}.`
                  : `ΕΝΦΙΑ ${feAuto(r.annual)} τον χρόνο, εφάπαξ.`} />

            <div style={{ height: 1, background: 'var(--border-subtle)', margin: '20px 0 16px' }}/>

            {/* Η ΑΝΑΛΥΣΗ ΔΕΙΧΝΕΙ ΤΩΡΑ ΑΠΟ ΠΟΥ ΒΓΗΚΕ Ο ΑΡΙΘΜΟΣ. Έδειχνε μόνο τον
                κύριο φόρο και τη μείωση: τρία νούμερα σε πλέγμα δύο στηλών, με
                ορφανό κελί και κανένα ίχνος των τριών συντελεστών που κάνουν
                όλη τη δουλειά. Ο αδελφός υπολογιστής ενοικίων τυπώνει ολόκληρη
                την κλίμακα ακριβώς γι' αυτόν τον λόγο: ο ιδιοκτήτης που βλέπει
                από πού βγαίνει το ποσό μπορεί να το ελέγξει.

                Το «Σύνολο πριν τη μείωση» δοκιμάστηκε και αφαιρέθηκε: χωρίς
                πρόσθετο φόρο και χωρίς προσαύξηση ισούται με τον κύριο φόρο,
                δηλαδή τύπωνε το ΙΔΙΟ νούμερο δύο σειρές πιο κάτω.

                Η ΔΟΣΗ ΕΔΕΙΧΝΕ 16,00€ ΔΙΠΛΑ ΣΕ 180,28€ ΕΤΗΣΙΩΣ. Το `installment`
                του lib είναι `ceil(ετήσιο/12)`, δηλαδή στρογγυλεμένο προς τα πάνω
                σε ακέραια ευρώ και υπάρχει για την πρόβλεψη ταμείου μέσα στην
                εφαρμογή. Εδώ όμως στεκόταν δίπλα στο ετήσιο και δώδεκα φορές το
                16 κάνει 192: ο επισκέπτης διάβαζε δύο νούμερα που δεν βγαίνουν
                μεταξύ τους. Σε σελίδα που ρωτά «πόσο θα πληρώσεις», η διαίρεση
                γίνεται ακριβής. */}
            {/* ΜΙΑ ΣΤΗΛΗ, ΜΕ ΤΗ ΣΕΙΡΑ ΤΟΥ ΥΠΟΛΟΓΙΣΜΟΥ ΚΑΙ ΚΛΕΙΝΕΙ ΜΕ ΤΟ ΕΤΗΣΙΟ.
                Σε πλέγμα δύο στηλών η αλυσίδα διαβαζόταν ζιγκ-ζαγκ και καμία
                γραμμή δεν έλεγε «άρα». Πρώτα όσα μπαίνουν στον τύπο, με το
                γκρι των παραμέτρων· μετά τα ποσά, που αθροίζουν στο λεπτό
                (lib/tools/enfiaLedger.ts).

                Η ΑΞΙΑ ΠΟΥ ΓΡΑΦΕΤΑΙ ΕΙΝΑΙ ΤΟΥ ΑΚΙΝΗΤΟΥ, ΟΧΙ ΤΟΥ ΜΕΡΙΔΙΟΥ: ο
                πρόσθετος φόρος για αξία πάνω από 400.000€ κρίνεται πάνω σε
                αυτήν. Το μερίδιο μπαίνει δική του σειρά όταν υπάρχει, γιατί
                αυτό κρίνει τη μείωση και την προσαύξηση.

                ΑΚΕΡΑΙΑ ΕΥΡΩ ΓΙΑ ΤΗΝ ΑΞΙΑ. Είναι εκτίμηση από τετραγωνικά επί τιμή
                ζώνης· τα λεπτά της θα υπόσχονταν ακρίβεια που δεν έχει. Λεπτά
                κρατούν μόνο τα ποσά του φόρου. */}
            <ToolLedger rows={[
              { k: r.valueFrom === 'statement' ? (en ? E.valueStated : 'Φορολογητέα αξία, από το εκκαθαριστικό') : (en ? E.value : 'Φορολογητέα αξία (εκτίμηση)'), v: feAuto(r.value) },
              r.own < 100 && { k: en ? E.yourShare(fpRate(r.own)) : `Μερίδιο ιδιοκτησίας (${fpRate(r.own)})`, v: feAuto(r.share) },
              { k: en ? E.zoneTax : 'Βασικός φόρος ζώνης', v: `${feRate(ENFIA_ZONE_TAX[r.zone] ?? 0)}/${en ? E.sqmUnit : 'τ.μ.'}`, kind: 'param' },
              { k: en ? E.floorCoef : 'Συντελεστής ορόφου', v: fn(enfiaFloorCoef(floor), 2), kind: 'param' },
              { k: en ? E.ageCoef : 'Συντελεστής παλαιότητας', v: fn(enfiaAgeCoef(age), 2), kind: 'param' },
              { k: en ? E.facadeCoef : 'Συντελεστής πρόσοψης (μία)', v: fn(ENFIA_FACADE_COEF[ENFIA_DEFAULT_FACADES], 2), kind: 'param' },
              { k: en ? E.basic : 'Κύριος φόρος κτίσματος', v: feAuto(ledger.basic) },
              r.aux > 0 && { k: en ? E.auxRow(fn(ENFIA_AUX_COEF, 2)) : `Βοηθητικοί χώροι (συντελεστής ${fn(ENFIA_AUX_COEF, 2)}, χωρίς συντελεστή ορόφου)`, v: feAuto(ledger.auxiliary) },
              ledger.extra > 0 && { k: en ? E.extra(feWhole(ENFIA_EXTRA_TAX_FREE)) : `Πρόσθετος φόρος (αξία πάνω από ${feWhole(ENFIA_EXTRA_TAX_FREE)})`, v: feAuto(ledger.extra) },
              ledger.supplementary > 0 && { k: en ? E.surcharge(feWhole(ENFIA_SURCHARGE_THRESHOLD)) : `Προσαύξηση (περιουσία πάνω από ${feWhole(ENFIA_SURCHARGE_THRESHOLD)})`, v: feAuto(ledger.supplementary) },
              r.reductionPct > 0 && {
                k: en ? E.reduction(fpRate(r.reductionPct), bracket ? feWhole(bracket) : null) : `Αυτόματη μείωση ${fpRate(r.reductionPct)}${bracket ? ` (περιουσία έως ${feWhole(bracket)})` : ''}`,
                v: feSigned(-ledger.reduction),
              },
              // Χωρίς γραμμή συνόλου: είναι ο ίδιος αριθμός με την κορυφή της κάρτας.
            ]}/>
          </>
        )}
      </div>

      {/* Η ΜΙΑ ΕΠΙΦΥΛΑΞΗ, ΔΙΠΛΑ ΣΤΟ ΑΠΟΤΕΛΕΣΜΑ (10/12/2026). */}
      {r && <p className="enfia-note"><EstimateNote en={en} /></p>}
      {/* Οι δύο έξοδοι στην ΙΔΙΑ θέση και στους τέσσερις: αμέσως μετά την κάρτα. */}
      <ToolActions path={path} spec={SPEC} values={v}/>
      </div>
      </div>

      {r && <ResultDock form={formRef} result={resultRef} label={en ? E.annual : 'ΕΝΦΙΑ ετησίως'}
        value={fe(r.annual)} go={en ? E.dock : 'Ανάλυση'}/>}

      {r && <Instalments annual={r.annual} year={year} today={today} en={en}/>}

      {/* ΤΟ «ΞΕΚΙΝΑ» ΚΟΥΒΑΛΑ ΤΗΝ ΕΚΤΙΜΗΣΗ. Ηταν σκέτο «/signup»: ο επισκέπτης
          έγραφε πέντε πεδία, έφτιαχνε λογαριασμό και ο οδηγός τα ρωτούσε από
          την αρχή. Τώρα ο σύνδεσμος γράφει τα πεδία όπως είναι στη διεύθυνση
          (lib/tools/enfiaCarry.ts) και το πρώτο ακίνητο ανοίγει με αυτά.
          ΚΑΙ ΚΑΘΕΤΑΙ ΚΑΤΩ ΑΠΟ ΤΙΣ ΔΟΣΕΙΣ (21/12/2026). Ήταν το τελευταίο στοιχείο,
          900 εικονοστοιχεία κάτω από τον αριθμό στα 390, πίσω από το «Τι δεν
          περιλαμβάνει». Η υπενθύμιση πριν από κάθε δόση έχει νόημα ακριβώς
          κάτω από τον πίνακα των δόσεων (app/ypologismos-enfia/nextStep.test.ts). */}
      <ToolCtaHref.Provider value={localHref(locale, withToolSource(enfiaSignupHref(v), PATH))}>{cta}</ToolCtaHref.Provider>

      {/* ── Τι ΔΕΝ περιλαμβάνει, ως λίστα που ανοίγει (κριτική σχεδίασης,
          10/12/2026). Ήταν παράγραφος οκτώ γραμμών με την επιφύλαξη στο τέλος· η
          επιφύλαξη ζει πλέον μία φορά, δίπλα στο αποτέλεσμα. */}
      <details className="enfia-not">
        <summary>{en ? E.notIncludedLead : 'Τι δεν περιλαμβάνει η εκτίμηση'}</summary>
        {en ? <p className="po-prose" style={{ margin: '8px 0 0', fontSize: 'var(--fs-base)', color: 'var(--text-secondary)' }}>{E.notIncluded(smallRelief)}</p> : (
          <ul className="enfia-not-list">
            <li><strong>Ένα κτίσμα.</strong> Η συνολική ακίνητη περιουσία θεωρείται ίση με αυτό· με άλλα ακίνητα, οικόπεδα ή αποθήκες αλλάζουν η μείωση και η προσαύξηση.</li>
            <li>Οι νόμιμες εκπτώσεις και απαλλαγές με κριτήρια (χαμηλό εισόδημα, τρίτεκνοι, αναπηρία).</li>
            <li>Η έκπτωση για ασφαλισμένη κατοικία{smallRelief && <>, {smallRelief}</>}.</li>
            <li>Ειδικά χαρακτηριστικά: δεύτερη πρόσοψη, εμπορικός δρόμος, οικόπεδο που περισσεύει. Η αξία υπολογίζεται με μία πρόσοψη σε δρόμο κατοικιών και της μονοκατοικίας ως ισόγειου.</li>
            <li>Το δικαίωμα σε έκπτωση ή απαλλαγή το επιβεβαιώνει ο λογιστής.</li>
          </ul>
        )}
      </details>

      <ToolPaperFoot path={path} spec={SPEC} values={v}/>

    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΔΟΣΕΙΣ, ΜΕ ΗΜΕΡΟΜΗΝΙΑ Η ΚΑΘΕΜΙΑ
// ─────────────────────────────────────────────────────────────────────────
// Η σελίδα απαντούσε «πόσο» και σταματούσε. Ο ιδιοκτήτης όμως δεν πληρώνει ένα
// ποσό, πληρώνει δώδεκα — και η επόμενη ερώτησή του, μία ανάσα μετά το νούμερο,
// είναι «πότε». Χωρίς ημερομηνίες, το «ανά μήνα» είναι διαίρεση διά δώδεκα και
// τίποτα άλλο: δεν μπαίνει σε προϋπολογισμό, δεν μπαίνει σε ημερολόγιο.
//
// ΤΙ ΕΙΝΑΙ ΒΕΒΑΙΟ ΚΑΙ ΤΙ ΤΥΠΙΚΟ, ΓΡΑΜΜΕΝΟ ΧΩΡΙΣ ΩΡΑΙΟΠΟΙΗΣΗ. Ο ΚΑΝΟΝΑΣ (δώδεκα
// μηνιαίες δόσεις, τελευταία εργάσιμη κάθε μήνα, από τον Μάρτιο ως τον
// Φεβρουάριο) είναι σταθερός τα τελευταία χρόνια· οι ΑΚΡΙΒΕΙΣ ημερομηνίες
// ανακοινώνονται κάθε χρόνο με απόφαση. Ο πίνακας το λέει από κάτω, με τα ίδια
// λόγια που το λέει και το φορολογικό ημερολόγιο μέσα στην εφαρμογή.
// ═══════════════════════════════════════════════════════════════════════════
// ── ΤΟΝ ΣΕΠΤΕΜΒΡΙΟ ΟΙ ΕΞΙ ΠΡΩΤΕΣ ΕΧΟΥΝ ΛΗΞΕΙ ──────────────────────────────
// Ο πίνακας έδειχνε τις δώδεκα ίδιες, ψηλότερος από την κάρτα του αποτελέσματος
// και τις συχνές ερωτήσεις μαζί, χωρίς να λέει ποιες πέρασαν. Ο επισκέπτης
// ρωτά «πότε πληρώνω την επόμενη», οπότε ανοίγει στις τρεις επόμενες και οι
// υπόλοιπες είναι ένα πάτημα μακριά. Οι ληγμένες γράφονται «έληξε» και όχι μόνο
// με χρώμα. Σε χαρτί τυπώνονται και οι δώδεκα.
function Instalments({ annual, year, today, en = false }: { annual: number; year: number; today: string; en?: boolean }) {
  const E = (useToolEn()?.enfia?.E ?? NO_EN) as EnfiaEn['E'], F = fmtFor(en ? 'en' : 'el');
  const rows = enfiaInstalments(annual, year);
  if (!rows.length) return null;

  const n = rows.length;
  // Οι ημερομηνίες είναι του νόμου όταν έχει εκδοθεί το εκκαθαριστικό της χρονιάς
  // (η 1η δόση του ημερολογίου είναι `statutory`)· αλλιώς ο πίνακας τις προβάλλει.
  const confirmed = greekPropertyTaxObligations(year, 'owner')
    .find(o => o.kind === 'enfia-first')?.confidence === 'statutory';
  const next = rows.findIndex(r => r.date >= today);

  return (
    // ΚΛΕΙΣΤΟΣ ΕΞ ΟΡΙΣΜΟΥ (κριτική σχεδίασης, 10/12/2026): η επόμενη δόση
    // γράφεται ήδη στην κάρτα του αποτελέσματος· ο πίνακας ανοίγει όποτε
    // χρειαστεί, με τη μορφή της ανάλυσης (`.enfia-doseis`, globals.css).
    <details className="enfia-doseis" style={{ marginTop: T.sp.xl }}>
      <summary>{en ? E.caption(n, year) : `${n === 1 ? 'Η δόση' : `Οι ${n} δόσεις`} του ${year}`}</summary>
      <div className="po-table-box">
       <div className="po-scroll-x" style={{ overflowX: 'auto' }}>
        <table className="po-table po-tool-table" style={{ '--tbl-min': '280px' }}>
          <caption className="sr-only">{en ? E.caption(n, year) : `${n === 1 ? 'Η δόση' : `Οι ${n} δόσεις`} του ${year}`}</caption>
          <thead>
            <tr>
              <th scope="col">{en ? E.colNo : 'Δόση'}</th>
              <th scope="col">{en ? E.colDue : 'Λήξη'}</th>
              <th scope="col" className="num">{en ? E.colAmount : 'Ποσό'}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const past = row.date < today, isNext = i === next;
              const ink = past ? 'var(--text-tertiary)' : 'var(--text-primary)';
              return (
                <tr key={row.no} className={isNext ? 'is-on' : undefined}>
                  <td style={{ fontVariantNumeric: 'tabular-nums', width: '1%', whiteSpace: 'nowrap', color: ink }}>{row.no}</td>
                  {/* Η ημερομηνία σε ψηφία σταθερού πλάτους, ώστε οι μέρες να
                      στοιχίζονται κάθετα. Η «επόμενη» είναι σήμα δίπλα της, όχι
                      δεύτερη σειρά που ψήλωνε μόνο εκείνη τη γραμμή. */}
                  <td style={{ whiteSpace: 'nowrap', color: ink, fontVariantNumeric: 'tabular-nums' }}>
                    {en ? F.date(row.date) : row.label}
                    {isNext && <span className="po-tool-tag">{en ? E.next : 'επόμενη'}</span>}
                    {past && <span style={{ marginLeft: 6, fontSize: 12, color: 'var(--text-tertiary)' }}>{en ? E.past : 'έληξε'}</span>}
                  </td>
                  <td className="num" style={{ color: ink, fontWeight: past ? 400 : 600 }}>{F.fe(row.amount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
       </div>
      </div>
      {/* ΤΕΣΣΕΡΙΣ ΠΡΟΤΑΣΕΙΣ ΠΕΡΑ ΠΕΡΑ, ΜΕ ΤΟΝ ΑΕΡΑ ΤΟΥΣ. Μετρημένο στα 1.024, στα
          1.280 και στα 1.440: 134 χαρακτήρες ανά γραμμή. Το κείμενο δεν στενεύει,
          όπως πουθενά στην εφαρμογή — δοκιμάστηκε ταβάνι πλάτους και άφηνε τη
          μισή κάρτα λευκή. Παίρνει το 1,7 της `.po-prose`, που το γράφει μία
          φορά για κάθε τέτοια παράγραφο του προϊόντος. */}
      {en ? <p className="po-prose" style={{ margin: '10px 0 0', fontSize: 'var(--fs-base)', color: 'var(--text-tertiary)' }}>
        {E.schedule(ENFIA_INSTALMENTS, F.feWhole(ENFIA_MIN_INSTALMENT), year, confirmed)}
      </p> : <p className="po-prose" style={{ margin: '10px 0 0', fontSize: 'var(--fs-base)', color: 'var(--text-tertiary)' }}>
        Ο ΕΝΦΙΑ πληρώνεται εφάπαξ ή σε έως {ENFIA_INSTALMENTS} μηνιαίες δόσεις, με την τελευταία
        το αργότερο τον Φεβρουάριο του επόμενου έτους, όπως ορίζει ο νόμος. Κάθε δόση πρέπει να είναι
        τουλάχιστον {feWhole(ENFIA_MIN_INSTALMENT)}, οπότε για μικρό ποσό οι δόσεις λιγοστεύουν.
        Τις ακριβείς ημερομηνίες τις γράφει το εκκαθαριστικό·{' '}
        {confirmed
          ? `για το ${year} είναι αυτές του πίνακα, η τελευταία εργάσιμη κάθε μήνα.`
          : `για το ${year} δεν έχουν ανακοινωθεί και ο πίνακας δείχνει την τελευταία εργάσιμη κάθε μήνα, όπως τα τελευταία έτη.`}
        {' '}Η τελευταία δόση παίρνει τη διαφορά της στρογγυλοποίησης, ώστε οι δόσεις να
        δίνουν ακριβώς το ετήσιο.
      </p>}
    </details>
  );
}
