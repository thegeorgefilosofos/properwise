'use client';

import AmountInput from '@/app/dashboard/components/AmountInput';
import { useState, useEffect, useRef, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as expenses from '@/lib/data/expenses';
// Οι ρυθμίσεις ανά ενότητα έχουν ένα σπίτι: lib/data/settings.
import * as settings from '@/lib/data/settings';
import { NumberInput, TextInput, DatePicker, CustomSelect } from './UIComponents';
import { T, fe, fd, fn, formGrid, fieldRow, fixedCols, InfoBanner, Card, EmptyState, fp, histInputStyle, ABSENT_SHORT, Bar, Btn, IconBtn } from '@/components/Theme';
import { notifyOk } from '@/components/Toast';
import { saved } from '@/components/dbWrite';
import { useNarrow } from '@/components/useNarrow';
import { HandCoins, BarChart3 } from 'lucide-react';
import { athensToday } from '@/lib/core/time';
import { MONTHS_SHORT } from '@/lib/core/months';


// Τα ελληνικά δεν έχουν Title Case: «Παραδοσιακός Διαχειριστής» είναι αγγλική
// συνήθεια. Το κλειδί «billys» μένει ως έχει — είναι αποθηκευμένη τιμή σε
// ρυθμίσεις χρηστών και μια μετονομασία θα έσβηνε την επιλογή τους.
const MGMT_TYPES = [
  { value: 'traditional', label: 'Παραδοσιακός διαχειριστής' },
  { value: 'office',      label: 'Γραφείο διαχείρισης'       },
  { value: 'billys',      label: 'Ψηφιακή πλατφόρμα'         },
  { value: 'none',        label: 'Χωρίς διαχειριστή'         },
];

// Μόνο η εξήγηση. Το `monthly` ήταν μηδέν και στα τέσσερα, δηλαδή εφεδρική τιμή
// που δεν πρόσθετε ποτέ τίποτα και το `url` έδειχνε σε ιστότοπο τρίτου από
// σύνδεσμο που δεν υπάρχει πια.
const MGMT_INFO: Record<string, string> = {
  traditional: 'Παραδοσιακός διαχειριστής, εθελοντής ή αμειβόμενος ένοικος ή ιδιοκτήτης.',
  office:      'Επαγγελματική εταιρεία διαχείρισης. Η αμοιβή ορίζεται στη σύμβαση με την πολυκατοικία.',
  billys:      'Ψηφιακή πλατφόρμα κοινοχρήστων: online έκδοση, ειδοποιήσεις, πληρωμές.',
  none:        'Αυτοδιαχείριση, χωρίς κόστος, απαιτεί χρόνο από τον ιδιοκτήτη.',
};



// Ανάλυση κοινοχρήστων ανά κατηγορία, λογική κατανομής με χιλιοστά (Billys-style).
// payer: ποιος επιβαρύνεται κατά τον νόμο/έθιμο (ενοικιαστής=λειτουργικά, ιδιοκτήτης=κεφαλαιουχικά).
const COMMON_CATEGORIES: { key: string; label: string; payer: 'tenant' | 'owner' }[] = [
  { key: 'cleaning',    label: 'Καθαρισμός',              payer: 'tenant' },
  { key: 'power',       label: 'Ρεύμα κοινοχρήστων',      payer: 'tenant' },
  { key: 'elevator',    label: 'Ασανσέρ (λειτουργία)',    payer: 'tenant' },
  { key: 'heating',     label: 'Θέρμανση / πετρέλαιο',    payer: 'tenant' },
  { key: 'water',       label: 'Ύδρευση κοινοχρήστων',    payer: 'tenant' },
  { key: 'garden',      label: 'Κηπουρός / πράσινο',      payer: 'tenant' },
  { key: 'manager',     label: 'Αμοιβή διαχειριστή',      payer: 'tenant' },
  { key: 'maintenance', label: 'Συντήρηση / επισκευές',   payer: 'owner'  },
  { key: 'reserve',     label: 'Αποθεματικό κτιρίου',     payer: 'owner'  },
];


// Η γεωμετρία της στήλης του πεδίου, σε ένα σημείο: το πλάτος της στήλης και το
// εσωτερικό περιθώριο του πεδίου. Το δεύτερο το χρειάζεται ΚΑΙ η επικεφαλίδα,
// για να πέφτει πάνω από τα ψηφία και όχι πάνω από το περίγραμμα.
const FIELD_COL = 150, FIELD_COL_NARROW = 104
const FIELD_PAD = 12
// Το οριζόντιο γέμισμα κελιού της `.po-table` (globals.css) και το πλάτος της
// στήλης του μεριδίου. Οι δύο σταθερές στήλες του πίνακα δηλώνονται ως
// «περιεχόμενο συν τα δύο γεμίσματα», ώστε να κρατήσουν ΑΚΡΙΒΩΣ το πλάτος που
// είχαν ως στήλες πλέγματος με κενό 14.
const CELL_PAD  = 14
const SHARE_COL = 110
// Η `.po-table` στοιχίζει κάθε κελί στην ΚΟΡΥΦΗ — σωστό για κείμενο πολλών
// γραμμών, λάθος όπου δίπλα στην ετικέτα κάθεται πεδίο. Μετρημένο: η ετικέτα
// ξεκινά 10 κάτω από την κορυφή του κελιού και τα ψηφία του πεδίου 19, δηλαδή
// σκαλοπάτι εννέα εικονοστοιχείων μέσα στην ίδια γραμμή. Το πλέγμα κεντράριζε
// κατακόρυφα· ο πίνακας το ξαναδηλώνει ανά κελί.
const CELL_MID = { verticalAlign: 'middle' as const }

interface Props { propertyId: string; userId?: string; }

export default function BillsCommon({ propertyId, userId = '' }: Props) {
  const supabase  = createClient();
  const narrow    = useNarrow();
  const pad       = narrow ? 8 : CELL_PAD;
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mgmtType,     setMgmtType]     = useState('traditional');
  const [mgmtCost,     setMgmtCost]     = useState('');
  const [mgmtDueDay,   setMgmtDueDay]   = useState('25');
  const [fundBalance,  setFundBalance]  = useState('');
  const [fundMyPct,    setFundMyPct]    = useState('');
  const [fundMonthly,  setFundMonthly]  = useState('');
  const [fundLastDate, setFundLastDate] = useState('');
  const [extraReason,  setExtraReason]  = useState('');
  const [extraAmount,  setExtraAmount]  = useState('');
  const [extraDate,    setExtraDate]    = useState('');
  const [extras,       setExtras]       = useState<{ reason: string; amount: string; date: string; transferredToExpenses?: boolean }[]>([]);
  const [history,      setHistory]      = useState<string[]>(Array(12).fill(''));
  const [millesimi,    setMillesimi]    = useState('');
  const [catData,      setCatData]      = useState<Record<string, string>>({});
  const [transferring, setTransferring] = useState<number | null>(null);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  // ── ΚΑΘΕ ΑΚΙΝΗΤΟ ΞΕΚΙΝΑ ΑΠΟ ΤΟ ΜΗΔΕΝ ──────────────────────────────────────
  // ΤΟ ΣΦΑΛΜΑ. Κάθε πεδίο γραφόταν μόνο ΑΝ υπήρχε στην απάντηση («if (d.catData)»),
  // και όταν το νέο ακίνητο δεν είχε καθόλου γραμμή δεν γραφόταν τίποτα. Το
  // component δεν επαναπροσαρτάται στην αλλαγή ακινήτου (δεν έχει `key`, σε
  // αντίθεση με το ExpenseLedger δίπλα του), οπότε η οθόνη κρατούσε ΟΛΑ τα
  // δεδομένα του προηγούμενου: χιλιοστά, υπόλοιπο ταμείου, δωδεκάμηνο ιστορικό,
  // κατηγορίες κτιρίου, λίστα εκτάκτων. Και μόλις ο χρήστης άγγιζε ΕΝΑ πεδίο,
  // το `upd()` στέλνει ΟΛΟ το state — δηλαδή τα έγραφε στο νέο ακίνητο.
  //
  // ΤΟ ΑΚΡΙΒΟΤΕΡΟ ΕΠΑΚΟΛΟΥΘΟ ΔΕΝ ΗΤΑΝ ΤΑ ΡΥΘΜΙΣΤΙΚΑ. Μια κληρονομημένη έκτακτη
  // δαπάνη («Αντικατάσταση ασανσέρ 1.800€») εμφανιζόταν με ενεργό το κουμπί
  // μεταφοράς και η `transferToExpenses` γράφει με το ΤΡΕΧΟΝ propertyId: 1.800€
  // καταχωρημένα σε λάθος ακίνητο, άρα λάθος Ε2 και λάθος απόδοση και για τα δύο.
  //
  // Τώρα κάθε πεδίο γράφεται ΠΑΝΤΑ, με την προεπιλογή του όταν λείπει. Καμία
  // τιμή δεν επιβιώνει από ακίνητο σε ακίνητο.
  useEffect(() => {
    if (!propertyId) return;
    let alive = true;
    (async () => {
      const d = await settings.section(supabase, propertyId, 'common', userId);
      if (!alive) return;
      const str = (v: unknown, fallback = '') => (v === undefined || v === null ? fallback : String(v));
      setMgmtType(str(d?.mgmtType, 'traditional'));
      setMgmtCost(str(d?.mgmtCost));
      setMgmtDueDay(str(d?.mgmtDueDay, '25'));
      setFundBalance(str(d?.fundBalance));
      setFundMyPct(str(d?.fundMyPct));
      setFundMonthly(str(d?.fundMonthly));
      setFundLastDate(str(d?.fundLastDate));
      setExtras((d?.extras as typeof extras) ?? []);
      setHistory((d?.history as string[]) ?? Array(12).fill(''));
      setMillesimi(str(d?.millesimi));
      setCatData((d?.catData as Record<string, string>) ?? {});
      // Και τα πεδία της φόρμας νέας έκτακτης: μισογραμμένη εγγραφή του ενός
      // ακινήτου δεν έχει καμία δουλειά να περιμένει στο επόμενο.
      setExtraReason(''); setExtraAmount(''); setExtraDate('');
    })();
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId, userId]);

  // ΟΤΙ ΕΚΚΡΕΜΕΙ ΓΡΑΦΕΤΑΙ, ΔΕΝ ΠΕΤΙΕΤΑΙ (30/12/2026). Η έξοδος έκανε `clearTimeout` και
  // ό,τι γράφτηκε στα τελευταία 800 χιλιοστά χανόταν σιωπηλά. Το ίδιο και η αλλαγή
  // ακινήτου: η εκκρεμότητα ανήκει στο προηγούμενο και κρατά τον προορισμό της.
  const pending = useRef<(() => void) | null>(null);
  const flush = useCallback(() => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    const write = pending.current;
    pending.current = null;
    write?.();
  }, []);
  useEffect(() => flush, [flush, propertyId]);

  const FAILED = 'Οι ρυθμίσεις κοινοχρήστων δεν αποθηκεύτηκαν';
  const put = useCallback((patch: Record<string, unknown>, what = FAILED) =>
    saved(what, settings.put(supabase, propertyId, userId, 'common', patch)),
  [propertyId, userId, supabase]);

  // Η αναμονή των 800 χιλιοστών υπάρχει για ΠΛΗΚΤΡΟΛΟΓΗΣΗ: κάθε χαρακτήρας σε
  // πεδίο ποσού δεν αξίζει ένα αίτημα.
  const save = useCallback((patch: Record<string, unknown>) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    pending.current = () => { void put(patch); };
    saveTimer.current = setTimeout(flush, 800);
  }, [put, flush]);

  // ══ ΚΑΙ Η ΑΝΑΜΟΝΗ ΑΚΥΡΩΝΟΤΑΝ ΑΠΟ ΤΗΝ ΕΞΟΔΟ, ΜΕ ΤΙΜΗΜΑ 1.800€ ══════════════
  // ΤΟ ΣΦΑΛΜΑ, ΒΗΜΑ ΒΗΜΑ. Το «Μεταφορά στις Δαπάνες» καταχωρεί την έκτακτη
  // δαπάνη ΑΜΕΣΩΣ κι μετά σημειώνει `transferredToExpenses: true` — μέσα από
  // την ίδια αναμονή των 800 χιλιοστών. Το effect καθαρισμού από πάνω έκανε
  // `clearTimeout` στην αποπροσάρτηση. Οποιος πατούσε το κουμπί κι άλλαζε
  // αμέσως καρτέλα έχανε ΜΟΝΟ τη σημείωση: η δαπάνη των 1.800€ είχε ήδη γραφτεί.
  //
  // Την επόμενη φορά η έκτακτη εμφανιζόταν αμετάφερτη, με ενεργό κουμπί. Δεύτερο
  // πάτημα, δεύτερη δαπάνη 1.800€ — σε ακίνητο όπου το Ε2 κι η απόδοση βγαίνουν
  // από αυτόν ακριβώς τον πίνακα. Κανένα μήνυμα σφάλματος πουθενά: η γραφή δεν
  // απέτυχε, δεν ΕΓΙΝΕ.
  //
  // Ο ΔΙΑΧΩΡΙΣΜΟΣ ΕΙΝΑΙ Ο ΚΑΝΟΝΑΣ, ΟΧΙ Η ΕΞΑΙΡΕΣΗ. Πληκτρολόγηση περιμένει·
  // διακριτή πράξη —πρόσθεσε, σβήσε, μετέφερε— γράφεται τώρα κι απαντά αν
  // πέτυχε. Η αναμονή που τρέχει ακυρώνεται πρώτη, αλλιώς θα ξαναέγραφε από
  // πάνω παλιότερο στιγμιότυπο.
  const saveNow = useCallback((patch: Record<string, unknown>, what?: string) => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    pending.current = null;
    return put(patch, what);
  }, [put]);

  /** Ολο το state με το μπάλωμα από πάνω: ό,τι ταξιδεύει στη βάση. */
  const snapshot = useCallback((patch: Record<string, unknown>) =>
    ({ mgmtType, mgmtCost, mgmtDueDay, fundBalance, fundMyPct, fundMonthly, fundLastDate, extras, history, millesimi, catData, ...patch }),
  [mgmtType, mgmtCost, mgmtDueDay, fundBalance, fundMyPct, fundMonthly, fundLastDate, extras, history, millesimi, catData]);

  const upd = useCallback((patch: Record<string, unknown>) => { save(snapshot(patch)); }, [save, snapshot]);
  /** Για διακριτές πράξεις: γράφει ΤΩΡΑ κι λέει αν πέτυχε. */
  const updNow = useCallback((patch: Record<string, unknown>, what?: string) => saveNow(snapshot(patch), what), [saveNow, snapshot]);

  const sMgmt    = (v: string) => { setMgmtType(v);    upd({ mgmtType: v    }); };
  const sMgmtC   = (v: string) => { setMgmtCost(v);    upd({ mgmtCost: v    }); };
  const sMgmtD   = (v: string) => { setMgmtDueDay(v);  upd({ mgmtDueDay: v  }); };
  const sFundBal = (v: string) => { setFundBalance(v);  upd({ fundBalance: v  }); };
  const sFundPct = (v: string) => { setFundMyPct(v);    upd({ fundMyPct: v    }); };
  const sFundM   = (v: string) => { setFundMonthly(v);  upd({ fundMonthly: v  }); };
  const sFundD   = (v: string) => { setFundLastDate(v); upd({ fundLastDate: v }); };
  const sHist    = (i: number, v: string) => {
    const n = [...history]; n[i] = v; setHistory(n); upd({ history: n });
  };
  const sMill    = (v: string) => { setMillesimi(v); upd({ millesimi: v }); };
  // ΚΑΝΕΝΑ ΑΡΝΗΤΙΚΟ ΚΟΙΝΟΧΡΗΣΤΟ. Το `min={0}` του HTML εμποδίζει τα βελάκια,
  // όχι την πληκτρολόγηση: το «-50» γραφόταν κανονικά, αποθηκευόταν και έβγαζε
  // αρνητικό μερίδιο σε πίνακα δαπανών. Το κτίριο δεν σου δίνει χρήματα.
  const sCat     = (key: string, v: string) => {
    const clean = v.replace(/-/g, '');
    const n = { ...catData, [key]: clean }; setCatData(n); upd({ catData: n });
  };

  const addExtra = () => {
    if (!extraReason || !extraAmount) return;
    const n = [...extras, { reason: extraReason, amount: extraAmount, date: extraDate, transferredToExpenses: false }];
    setExtras(n); void updNow({ extras: n });
    setExtraReason(''); setExtraAmount(''); setExtraDate('');
  };
  const delExtra = (i: number) => {
    const n = extras.filter((_, j) => j !== i); setExtras(n); void updNow({ extras: n });
  };
  const transferToExpenses = async (i: number) => {
    const e = extras[i];
    if (!e || e.transferredToExpenses || transferring === i) return;
    setTransferring(i);
    // Το try/catch που ήταν εδώ δεν έπιανε ποτέ τίποτα: το Supabase επιστρέφει
    // σφάλμα, δεν το πετά. Η δαπάνη μπορούσε να μη γραφτεί και η έκτακτη να
    // σημειωθεί «μεταφέρθηκε» — χαμένη και από τις δύο πλευρές.
    const ok = await saved('Η έκτακτη δαπάνη δεν καταχωρήθηκε', expenses.insert(supabase, [expenses.row(
      { propertyId, userId: String(userId) },
      {
        amount: parseFloat(e.amount),
        description: `Κοινόχρηστα, ${e.reason}`,
        date: e.date || athensToday(),
        category: 'Κοινόχρηστα',
      },
    )]));
    setTransferring(null);
    if (!ok) return;
    // Η ΣΗΜΕΙΩΣΗ ΕΙΝΑΙ Ο ΦΥΛΑΚΑΣ ΤΗΣ ΔΙΠΛΗΣ ΕΓΓΡΑΦΗΣ, ΑΡΑ ΠΕΡΙΜΕΝΕΤΑΙ. Η δαπάνη
    // έχει ήδη μπει· αν το σημάδι δεν γραφτεί, το κουμπί ξαναζωντανεύει στην
    // επόμενη φόρτωση κι η ίδια δαπάνη μπαίνει δεύτερη φορά.
    //
    // ΤΟ ΜΗΝΥΜΑ ΕΙΝΑΙ ΔΙΚΟ ΤΟΥ, ΓΙΑΤΙ ΤΟ ΓΕΝΙΚΟ ΘΑ ΕΛΕΓΕ ΛΑΘΟΣ ΠΡΑΓΜΑ. «Οι
    // ρυθμίσεις κοινοχρήστων δεν αποθηκεύτηκαν» αφήνει τον χρήστη να νομίζει ότι
    // χάθηκε κι η δαπάνη — κι να ξαναπατήσει, που είναι ακριβώς το σφάλμα.
    const n = extras.map((ex, j) => j === i ? { ...ex, transferredToExpenses: true } : ex);
    setExtras(n);
    if (!await updNow({ extras: n },
      'Η δαπάνη ΚΑΤΑΧΩΡΗΘΗΚΕ, αλλά δεν σημειώθηκε ως μεταφερμένη. Μην την ξαναμεταφέρεις')) return;
    // Ο τόνος (θετικό/αρνητικό) δηλώνεται πια ρητά. Πριν, η επιτυχία ξεχώριζε από
    // την αποτυχία με `transferMsg.startsWith('Σφάλμα')` — αν άλλαζε η διατύπωση
    // του μηνύματος, η αποτυχία εμφανιζόταν ουδέτερη και διαβαζόταν ως επιτυχία.
    notifyOk(`«${e.reason}», ${fe(parseFloat(e.amount))} προστέθηκε στις Δαπάνες`);
  };

  const mgmtInfo    = MGMT_INFO[mgmtType];
  const mgmtMonthly = parseFloat(mgmtCost) || 0;
  const monthlyAvg  = history.filter(v => v).length > 0
    ? history.reduce((s, v) => s + (parseFloat(v) || 0), 0) / history.filter(v => v).length : 0;
  const totalCommon  = mgmtMonthly + (parseFloat(fundMonthly) || 0) + monthlyAvg;
  const maxH         = Math.max(...history.map(v => parseFloat(v) || 0), 1);
  const currentMonth = new Date().getMonth();
  const myFundShare  = fundBalance && fundMyPct ? parseFloat(fundBalance) * (parseFloat(fundMyPct) / 100) : 0;
  const totalExtras  = extras.reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
  const fundMonths   = fundMonthly && myFundShare > 0 ? Math.floor(myFundShare / (parseFloat(fundMonthly) || 1)) : 0;

  // Ανάλυση κοινοχρήστων ανά κατηγορία, κατανομή με χιλιοστά (Billys logic)
  const millRatio    = (parseFloat(millesimi) || 0) / 1000;          // μερίδιο ιδιοκτησίας
  const catRows      = COMMON_CATEGORIES.map(c => {
    const building = parseFloat(catData[c.key]) || 0;                // μηνιαίο σύνολο κτιρίου
    const myShare  = building * millRatio;                            // το μερίδιό μου
    return { ...c, building, myShare };
  });
  const catBuildingTotal = catRows.reduce((s, r) => s + r.building, 0);
  const myCatTotal       = catRows.reduce((s, r) => s + r.myShare, 0);
  const tenantBurden     = catRows.filter(r => r.payer === 'tenant').reduce((s, r) => s + r.myShare, 0);
  const ownerBurden      = catRows.filter(r => r.payer === 'owner').reduce((s, r) => s + r.myShare, 0);
  const hasCatData       = catBuildingTotal > 0;

  const secHdr = (label: string) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
      <span style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-secondary)', fontFamily: T.font.sans }}>{label}</span>
    </div>
  );

  return (
    <div style={{ fontFamily: T.font.sans, color: 'var(--text-primary)' }}>
      <style>{`
        .mgmt-card { transition: background-color 0.15s, border-color 0.15s, color 0.15s, box-shadow 0.15s, transform 0.15s, opacity 0.15s; }
        .mgmt-card:hover { border-color: var(--border-default) !important; background: var(--bg-surface) !important; }
        .mgmt-card.active:hover { border-color: var(--accent) !important; background: var(--accent-soft) !important; }
        .hist-bar { transition: opacity 0.15s; }
        .hist-bar:hover { opacity: 0.85; }
      `}</style>

      {/* ═══ ΤΡΙΑ ΜΗΔΕΝΙΚΑ ΠΡΙΝ Ο ΧΡΗΣΤΗΣ ΓΡΑΨΕΙ ΤΙΠΟΤΑ ═══════════════════════
          Η σειρά άνοιγε την οθόνη με «Δωρεάν · 0,00€ · 0,00€», δηλαδή τρεις
          μεγάλες κάρτες που δεν μετρούσαν τίποτα: τα νούμερα παράγονται από τα
          πεδία ΠΙΟ ΚΑΤΩ, που είναι ακόμη άδεια. Ένα «0,00€» σε θέση μετρικής
          δεν διαβάζεται «δεν ξέρω ακόμη»· διαβάζεται «μηδέν» και είναι το ίδιο
          σφάλμα με τα μηδενικά του πίνακα κατηγοριών.

          Εμφανίζεται μόλις υπάρχει έστω ένα μετρημένο νούμερο και κάθε κάρτα
          δείχνει μόνο τη δική της γνωστή τιμή. */}
      {(mgmtMonthly > 0 || parseFloat(fundMonthly) > 0 || monthlyAvg > 0) && (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: 10, marginBottom: 16 }}>
        {[
          { label: 'Διαχείριση τον μήνα',  value: mgmtMonthly > 0 ? fe(mgmtMonthly) : 'Χωρίς κόστος' },
          { label: 'Ταμείο τον μήνα',      value: parseFloat(fundMonthly) > 0 ? fe(parseFloat(fundMonthly)) : ABSENT_SHORT },
          { label: 'Μέσος όρος κοινοχρήστων',  value: monthlyAvg > 0 ? fe(monthlyAvg) : ABSENT_SHORT },
        ].map((k, i) => (
          <div key={i} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.card, padding: '16px 18px' }}>
            <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', marginBottom: 10, fontFamily: T.font.sans }}>{k.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{k.value}</div>
          </div>
        ))}
      </div>
      )}

      {/* ── Οδηγός ευθύνης: ποιος πληρώνει τι (ελληνικό πλαίσιο) ──────────── */}
      <InfoBanner tone="neutral">
        <strong>Ποιος πληρώνει τι:</strong> τα <strong>λειτουργικά κοινόχρηστα</strong> (καθαρισμός, ρεύμα/λάμπες κλιμακοστασίου, ασανσέρ, κηπουρός, αμοιβή διαχειριστή) βαρύνουν τον <strong>ενοικιαστή</strong>. Οι <strong>έκτακτες/κεφαλαιουχικές δαπάνες</strong> (επισκευή στέγης/ασανσέρ, μονώσεις, αντικαταστάσεις) και το <strong>αποθεματικό</strong> βαρύνουν τον <strong>ιδιοκτήτη</strong>. Οι έκτακτες εισφορές παρακάτω μεταφέρονται αυτόματα στις Δαπάνες σου.
      </InfoBanner>

      {/* ── Ανάλυση Κοινοχρήστων ανά Κατηγορία (χιλιοστά, Billys logic) ──── */}
      <Card pad="lg">
        {secHdr('Ανάλυση κοινοχρήστων ανά κατηγορία')}

        <div style={{ ...formGrid(), marginBottom: 16 }}>
          <NumberInput label="Χιλιοστά ακινήτου (‰)" value={millesimi} onChange={sMill} suffix="‰" max={1000}/>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
            <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', marginBottom: 6, fontFamily: T.font.sans }}>Μερίδιο ακινήτου</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--accent)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{fp((millRatio * 100))}</div>
          </div>
        </div>

        <div style={{ background: 'var(--bg-elevated)', borderRadius: T.radius.inner, padding: '10px 14px', marginBottom: 16, border: '1px solid var(--border-subtle)', borderLeft: '3px solid var(--accent)' }}>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', lineHeight: 1.6, fontFamily: T.font.sans }}>
            Καταχώρησε το <strong>μηνιαίο σύνολο του κτιρίου</strong> για κάθε κατηγορία. Το μερίδιο του ακινήτου υπολογίζεται αυτόματα με βάση τα <strong>χιλιοστά</strong> του, όπως στην κατανομή κοινοχρήστων της πολυκατοικίας.
          </div>
        </div>

        {/* ═══ Η ΣΤΗΛΗ «ΒΑΡΥΝΕΙ» ΕΛΕΓΕ ΤΟ ΙΔΙΟ ΕΝΝΙΑ ΦΟΡΕΣ ══════════════════
            Κάθε γραμμή κουβαλούσε ένα σήμα «Ενοικιαστής» ή «Ιδιοκτήτης»: επτά
            πανομοιότυπα μπλε σήματα στη σειρά και δύο γκρίζα από κάτω. Οι
            γραμμές ήταν ήδη ταξινομημένες ακριβώς έτσι, οπότε το σήμα δεν
            πρόσθετε πληροφορία — πρόσθετε θόρυβο, μια στήλη πλάτους και ένα
            χρώμα που τραβούσε το μάτι εννιά φορές χωρίς λόγο.

            Η ίδια πληροφορία λέγεται τώρα ΔΥΟ φορές, ως επικεφαλίδα της ομάδας
            της, εκεί που τη διαβάζει κανείς μία φορά και την ξέρει για όλες τις
            γραμμές από κάτω. */}
        {(['tenant', 'owner'] as const).map(payer => {
          const rows = catRows.filter(r => r.payer === payer);
          if (!rows.length) return null;
          /* ═══ ΠΙΝΑΚΑΣ, ΟΧΙ ΠΛΕΓΜΑ ΑΠΟ divs ══════════════════════════════════
             ΤΙ ΗΤΑΝ. Εννέα γραμμές επί τρεις στήλες σε `display: grid`, με το
             ΙΔΙΟ `gridTemplateColumns` γραμμένο δύο φορές — μία στη σειρά της
             κεφαλίδας και μία στη σειρά δεδομένων: δύο σημεία που έπρεπε να
             συμφωνούν στο χέρι για να μη στραβώσουν οι στήλες.

             ΤΙ ΚΕΡΔΙΖΕΙ ΚΑΙ ΔΕΝ ΦΑΙΝΕΤΑΙ. Είκοσι επτά κελιά χωρίς γραμμές και
             στήλες: ο αναγνώστης οθόνης τα διάβαζε ως ασύνδετα κείμενα, ποτέ ως
             «Καθαρισμός, Μερίδιό μου». Με `th scope` κάθε κελί ανακοινώνεται με
             τους δύο τίτλους του και η `.po-table` δίνει τα γεμίσματα, τις τρίχες
             διαχωρισμού και το κουτί που πριν ήταν γραμμένα στο χέρι. */
          return (
        <div key={payer} className="po-table-box" style={{ marginTop: payer === 'owner' ? 20 : 0 }}>
          {/* ΤΟ ΕΛΑΧΙΣΤΟ ΠΛΑΤΟΣ ΒΓΑΙΝΕΙ ΑΠΟ ΤΙΣ ΣΤΗΛΕΣ, ΟΧΙ ΑΠΟ ΕΚΤΙΜΗΣΗ: 178 το
              πεδίο μαζί με τα γεμίσματα του κελιού, 138 το μερίδιο, 174 όσο θέλει
              η επικεφαλίδα «Βαρύνουν τον ενοικιαστή» σε δύο γραμμές. Κάτω από τα
              490 ο πίνακας κυλά αντί να στριμωχτεί.
              ΣΤΟ ΤΗΛΕΦΩΝΟ ΔΥΟ ΣΤΗΛΕΣ (30/12/2026): το μερίδιο γράφεται κάτω από την
              κατηγορία. Με τρεις, είτε κοβόταν το πεδίο είτε έσπαγαν οι λέξεις. */}
          <div className="po-scroll-x">
            <table className="po-table tbl-fixed" style={{ '--tbl-fs': 'var(--fs-sm)', '--tbl-min': narrow ? '0px' : '490px' }}>
              {/* Τα πλάτη του `gridTemplateColumns` ζουν πια εδώ. Το `tbl-fixed`
                  είναι απαραίτητο: χωρίς αυτό το `<colgroup>` είναι πρόταση και
                  το πλάτος το αποφασίζει το μακρύτερο λεκτικό της στήλης. */}
              <colgroup>
                <col />
                <col style={{ width: (narrow ? FIELD_COL_NARROW : FIELD_COL) + pad * 2 }} />
                {!narrow && <col style={{ width: SHARE_COL + CELL_PAD * 2 }} />}
              </colgroup>
              <thead>
                <tr>
                  <th scope="col" style={{ color: 'var(--text-secondary)', paddingInline: pad }}>{payer === 'tenant' ? 'Βαρύνουν τον ενοικιαστή' : 'Βαρύνουν εσένα'}</th>
                  {/* ═══ Η ΕΠΙΚΕΦΑΛΙΔΑ ΣΤΟΙΧΙΖΟΤΑΝ ΣΤΟ ΠΕΡΙΓΡΑΜΜΑ, Η ΤΙΜΗ ΣΤΟ ΜΕΛΑΝΙ
                      Τα ψηφία του πεδίου κάθονται 26 μέσα από την άκρη της στήλης:
                      14 το γέμισμα του κελιού και 12 του ίδιου του πεδίου. Με σκέτο
                      δεξιό στοίχισμα η ετικέτα πέφτει στα 14, δηλαδή πάνω από το
                      πλαίσιο κι όχι πάνω από τον αριθμό που τιτλοφορεί. Με άδεια
                      πεδία —η πρώτη εικόνα του χρήστη— διαβάζεται ως στραβή στοίχιση. */}
                  <th scope="col" className="num" style={{ paddingLeft: pad, paddingRight: pad + FIELD_PAD }}>Σύνολο κτιρίου</th>
                  {!narrow && <th scope="col" className="num">Μερίδιο ακινήτου</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.key}>
                    <th scope="row" style={{ ...CELL_MID, paddingInline: pad, color: 'var(--text-primary)', fontWeight: 500 }}>{r.label}{narrow && r.myShare > 0 && <span style={{ display: 'block', marginTop: 2, fontSize: 'var(--fs-xs)', fontWeight: 400, color: 'var(--text-tertiary)' }}>μερίδιο {fe(r.myShare)}</span>}</th>
                    {/* ΤΟ ΣΚΟΥΡΟ «ΧΑΠΙ» ΕΓΙΝΕ ΠΕΔΙΟ. Ήταν `background: bg-base` με ακτίνα
                        σήματος: μέσα σε σκούρο θέμα διαβαζόταν ως τρύπα, όχι ως κουτί
                        που δέχεται γράψιμο και δεν έμοιαζε με κανένα άλλο πεδίο της
                        εφαρμογής. Ίδια επιφάνεια, ίδιο περίγραμμα, ίδια ακτίνα, ίδιο
                        δαχτυλίδι εστίασης με τα υπόλοιπα. */}
                    <td style={{ ...CELL_MID, paddingInline: pad }}>
                      {/* ΤΟ `aria-label` ΜΕΝΕΙ. Το `th scope="row"` ονοματίζει το ΚΕΛΙ,
                          όχι το πεδίο μέσα του: σε λειτουργία φόρμας ο αναγνώστης οθόνης
                          ακούει σκέτο «πεδίο αριθμού». Και το «σε ευρώ» δεν γράφεται
                          πουθενά αλλού — αυτό το πεδίο δεν κουβαλά κατάληξη «€». */}
                      <AmountInput
                        aria-label={`${r.label}, μηνιαίο σύνολο κτιρίου σε ευρώ`}
                        value={catData[r.key] ?? ''} onValue={v => sCat(r.key, v)}
                        className="po-field"
                        style={{ width: '100%', boxSizing: 'border-box', background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: T.radius.inner, padding: `8px ${FIELD_PAD}px`, fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', textAlign: 'right', outline: 'none' }}/>
                    </td>
                    {!narrow && <td className="num" style={{ ...CELL_MID, fontWeight: 600, color: r.myShare > 0 ? 'var(--text-primary)' : 'var(--text-tertiary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{r.myShare > 0 ? fe(r.myShare) : ''}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
          );
        })}

        {hasCatData && millRatio > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: 10, marginTop: 16 }}>
            {[
              { label: 'Σύνολο ακινήτου / μήνα',   value: fe(myCatTotal),   color: 'var(--text-primary)' },
              { label: 'Βαρύνει ενοικιαστή',     value: fe(tenantBurden), color: 'var(--accent)'       },
              { label: 'Βαρύνει ιδιοκτήτη',      value: fe(ownerBurden),  color: 'var(--text-primary)' },
            ].map((k, i) => (
              <div key={i} style={{ background: 'var(--bg-elevated)', borderRadius: T.radius.inner, padding: '12px 16px', border: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', marginBottom: 8, fontFamily: T.font.sans }}>{k.label}</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: k.color, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{k.value}</div>
              </div>
            ))}
          </div>
        )}

        {hasCatData && millRatio === 0 && (
          <div style={{ textAlign: 'center', padding: '14px 0 4px', fontSize: 'var(--fs-xs)', color: 'var(--warning)', fontFamily: T.font.sans }}>
            Συμπλήρωσε τα χιλιοστά σου παραπάνω για να υπολογιστεί το μερίδιό σου.
          </div>
        )}
      </Card>

      {/* ── Διαχείριση κτιρίου ───────────────────────────────────────────── */}
      <Card pad="lg">
        {secHdr('Διαχείριση κτιρίου')}

        {/* FIX: 3 cols so DatePicker has enough room, was 4 cols causing overflow */}
        <div {...fieldRow(180, 14, { marginBottom: 14 })}>
          <CustomSelect label="Τύπος διαχείρισης" labelInfo={mgmtInfo} value={mgmtType} onChange={sMgmt} options={MGMT_TYPES}/>
          <NumberInput  label="Μηνιαίο κόστος" value={mgmtCost}   onChange={sMgmtC} suffix="€"/>
          <NumberInput  label="Ημέρα χρέωσης"       value={mgmtDueDay} onChange={sMgmtD} suffix="η"/>
        </div>

        {/* ═══ ΤΡΙΑ ΤΜΗΜΑΤΑ ΕΦΥΓΑΝ ΑΠΟ ΕΔΩ ═══════════════════════════════════

            ΕΝΑΣ ΚΑΤΑΛΟΓΟΣ ΕΞΙ ΞΕΝΩΝ ΠΛΑΤΦΟΡΜΩΝ, με τιμές, περιγραφές και έξι
            συνδέσμους «Επίσκεψη» που έβγαζαν τον χρήστη έξω από την εφαρμογή.
            Δεν είναι δουλειά μιας εφαρμογής διαχείρισης ακινήτων να διαφημίζει
            έξι ανταγωνιστές μέσα στην οθόνη των κοινοχρήστων, ούτε να συντηρεί
            τιμοκαταλόγους τρίτων που σαπίζουν σιωπηλά. Και οι «τιμές» τους δεν
            ήταν καν τιμές: «Οικονομικό», «~86€/έτος», «Δωρεάν – 29€/μήνα»,
            τυπωμένες σε γραμματοσειρά πίνακα σαν να ήταν ποσά.

            ΤΕΣΣΕΡΙΣ ΚΑΡΤΕΣ «ΣΥΓΚΡΙΣΗ ΕΠΙΛΟΓΩΝ» που ρωτούσαν ΑΚΡΙΒΩΣ ό,τι ο
            επιλογέας «Τύπος διαχείρισης» δύο γραμμές πιο πάνω, με τις ίδιες
            τέσσερις επιλογές. Δύο χειριστήρια για μία απόφαση, το ένα κάτω από
            το άλλο.

            ΕΝΑ ΠΛΑΙΣΙΟ ΠΕΡΙΓΡΑΦΗΣ που εξηγούσε την επιλεγμένη επιλογή. Η
            εξήγηση δεν χάθηκε: ζει πίσω από την κουκκίδα του επιλογέα, εκεί
            όπου ζουν όλες οι εξηγήσεις της εφαρμογής. */}

      </Card>

      {/* ── Ταμείο κτιρίου ───────────────────────────────────────────────── */}
      <Card pad="lg">
        {secHdr('Ταμείο κτιρίου')}

        {/* Τα τέσσερα στοιχεία του ταμείου είναι ΕΝΑ πράγμα: υπόλοιπο, μερίδιο,
            εισφορά, πότε ενημερώθηκε. Ήταν σπασμένα σε δύο σειρές των δύο, με
            μισή κάρτα άδεια δεξιά — όχι επιλογή, αλλά ό,τι απέμενε από ένα
            πλέγμα με σταθερό μέγιστο στήλης. Μία σειρά, ίσα μοιρασμένη. */}
        <div {...fieldRow(180, 14, { marginBottom: 14 })}>
          <NumberInput label="Υπόλοιπο ταμείου"    value={fundBalance}  onChange={sFundBal} suffix="€"/>
          <NumberInput label="Μερίδιο ακινήτου"     value={fundMyPct}    onChange={sFundPct} suffix="%" max={100}/>
          <NumberInput label="Μηνιαία εισφορά"     value={fundMonthly}  onChange={sFundM}   suffix="€"/>
          <DatePicker  label="Τελευταία ενημέρωση" value={fundLastDate} onChange={sFundD}/>
        </div>

        {myFundShare > 0 && (
          <div style={{ background: 'var(--bg-elevated)', borderRadius: T.radius.inner, padding: '14px 18px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' as const }}>
              {[
                { label: 'Μερίδιο ακινήτου', value: fe(myFundShare),                              color: 'var(--text-primary)' },
                { label: 'Απόθεμα (μήνες)', value: fundMonths === 1 ? '1 μήνας' : `${fn(fundMonths)} μήνες`,                         color: fundMonths >= 6 ? 'var(--positive)' : 'var(--warning)' },
                { label: 'Εισφορά / έτος',  value: fe((parseFloat(fundMonthly) || 0) * 12),       color: 'var(--text-primary)' },
              ].map((k, i) => (
                <div key={i}>
                  <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', marginBottom: 4, fontFamily: T.font.sans }}>{k.label}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: k.color, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{k.value}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* ── Έκτακτες Εισφορές ────────────────────────────────────────────── */}
      <Card pad="lg">
        {secHdr('Έκτακτες εισφορές')}
        <div style={{ background: 'var(--bg-elevated)', borderRadius: T.radius.inner, padding: 16, marginBottom: 14, border: '1px solid var(--border-subtle)' }}>
          {/* Η ενέργεια είναι η τέταρτη στήλη της σειράς, όχι κουμπί κρεμασμένο
              από κάτω δεξιά. Και δεν φαίνεται πατήσιμη χωρίς αιτία και ποσό. */}
{/* ΤΟ «ΠΑΡΑΔΕΙΓΜΑ: » ΔΕΝ ΧΩΡΑΕΙ ΣΕ ΤΕΤΡΑΠΛΗ ΣΕΙΡΑ ΚΑΙ ΠΑΙΡΝΕΙ ΤΗ ΘΕΣΗ ΤΟΥ
              ΙΔΙΟΥ ΤΟΥ ΠΑΡΑΔΕΙΓΜΑΤΟΣ. Μετρημένο σε τηλέφωνο 375: το κουτί αφήνει
              132 εικονοστοιχεία και η λέξη «Παράδειγμα: » πιάνει 105, δηλαδή 79%.
              Ο χρήστης έβλεπε «Παράδειγμα: ταρά», που δεν είναι παράδειγμα. Η
              ετικέτα λέει ήδη τι ζητείται, οπότε μένει μόνο η απάντηση. Οπου το
              πεδίο είναι αρκετά πλατύ, το πρόθεμα μένει όπως ήταν.

              Και το πλήθος στηλών από το fixedCols, όχι από το πόσες χωράνε: με
              τέσσερα στοιχεία και ρευστό ελάχιστο, κάποιο πλάτος βγάζει πάντα
              3+1. Ο κανόνας των διαιρετών δίνει 4 ή 2+2, ποτέ ορφανό. */}
          <div {...fixedCols(4, 14)}>
            <TextInput   label="Αιτία"      value={extraReason} onChange={setExtraReason} placeholder="ταράτσα"/>
            <NumberInput label="Ποσό"       value={extraAmount} onChange={setExtraAmount} suffix="€"/>
            <DatePicker  label="Ημερομηνία" value={extraDate}   onChange={setExtraDate}/>
            <Btn variant="primary" field disabled={!extraReason.trim() || !extraAmount} onClick={addExtra}>
              Προσθήκη
            </Btn>
          </div>
        </div>

        {extras.length === 0 && (
          <EmptyState
            icon={<HandCoins size={20} />}
            title="Καμία έκτακτη εισφορά ακόμη"
            hint="Κατέγραψε έκτακτες χρεώσεις κοινοχρήστων (π.χ. ανακαίνιση, ασανσέρ) για σωστό ετήσιο σύνολο."
          />
        )}

        {extras.map((e, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 0', borderBottom: '1px solid var(--border-subtle)', opacity: e.transferredToExpenses ? 0.5 : 1 }}>
            <div>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.sans }}>{e.reason}</span>
              {e.date && <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginLeft: 12, fontFamily: T.font.sans }}>{fd(e.date)}</span>}
              {e.transferredToExpenses && (
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginLeft: 12, background: 'var(--bg-elevated)', padding: '2px 8px', borderRadius: T.radius.pill, fontFamily: T.font.sans }}>
                  Στις Δαπάνες ✓
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{fe(parseFloat(e.amount))}</span>
              {!e.transferredToExpenses && (
                <Btn variant="secondary" onClick={() => transferToExpenses(i)} disabled={transferring === i}>
                  {transferring === i ? 'Μεταφορά…' : 'Μεταφορά στις Δαπάνες'}
                </Btn>
              )}
              {/* Το «✕» δεν είχε λεκτικό, μόνο σχήμα: το `label` είναι ό,τι ακούει
                  ο αναγνώστης οθόνης και λέει ΠΟΙΑ εισφορά φεύγει. */}
              <IconBtn label={`Διαγραφή έκτακτης εισφοράς: ${e.reason}`} onClick={() => delExtra(i)}><span style={{ fontSize: 12 }}>✕</span></IconBtn>
            </div>
          </div>
        ))}

        {totalExtras > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12 }}>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-secondary)', fontFamily: T.font.sans }}>Σύνολο έκτακτων εισφορών</span>
            <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{fe(totalExtras)}</span>
          </div>
        )}
      </Card>

      {/* ── Ιστορικό Κοινοχρήστων ────────────────────────────────────────── */}
      <Card pad="lg">
        {secHdr('Ιστορικό κοινοχρήστων ανά μήνα')}

        {/* ΤΟ ΑΔΕΙΟ ΓΡΑΦΗΜΑ ΔΕΝ ΕΙΝΑΙ ΓΡΑΦΗΜΑ, ΕΙΝΑΙ ΔΩΔΕΚΑ ΓΡΑΜΜΕΣ. Ο άδειος μήνας
            παίρνει στήλη δύο εικονοστοιχείων ώστε να υπάρχει η θέση του· με ΟΛΟΥΣ
            τους μήνες άδειους αυτό γινόταν μια σειρά από παύλες κάτω από το κενό
            μήνυμα, δηλαδή η οθόνη έλεγε δύο φορές «δεν υπάρχει τίποτα» και τη
            δεύτερη φορά έμοιαζε χαλασμένη. Ή το μήνυμα ή το γράφημα. */}
        {history.every(v => !v) ? (
          <EmptyState
            icon={<BarChart3 size={20} />}
            title="Κανένα μηνιαίο ποσό ακόμη"
            hint="Καταχώρησε μηνιαία ποσά κοινοχρήστων παρακάτω για να δεις την εξέλιξη του έτους."
          />
        ) : (
        /* Ραβδόγραμμα, με τονισμό στο πέρασμα του δείκτη. ΙΔΙΑ ΚΛΑΣΗ ΜΕ ΤΑ ΠΕΔΙΑ
           ΑΠΟ ΚΑΤΩ: ήταν δύο πλέγματα `auto-fit`, που έδιναν άλλοτε οκτώ στήλες
           και άλλοτε έξι, δηλαδή το έτος έσπαγε 8+4 σε μια οθόνη και 6+6 σε μια
           άλλη. Το `.po-year` σπάει μόνο σε διαιρέτες του δώδεκα. */
        <div className="po-year" style={{ position: 'relative', alignItems: 'flex-end', height: 64, marginBottom: 0, padding: '4px 0 0' }}>
          {monthlyAvg > 0 && (
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: `${(monthlyAvg / maxH) * 54}px`, borderTop: '1px dashed color-mix(in srgb, var(--accent) 40%, transparent)', pointerEvents: 'none' }}>
              <span style={{ position: 'absolute', right: 0, top: -11, fontSize: 'var(--fs-xs)', color: 'var(--accent)', background: 'var(--bg-surface)', padding: '0 4px', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', borderRadius: 3 }}>
                μέσος όρος {fe(monthlyAvg)}
              </span>
            </div>
          )}
          {MONTHS_SHORT.map((m, i) => {
            const val    = parseFloat(history[i]) || 0;
            const pct    = val / maxH;
            const isCur  = i === currentMonth;
            const isHov  = hoveredMonth === i;
            const isHigh = monthlyAvg > 0 && val > monthlyAvg * 1.2;
            const barBg  = isCur ? 'var(--accent)' : isHigh ? 'var(--negative)' : isHov ? 'color-mix(in srgb, var(--accent) 70%, transparent)' : 'color-mix(in srgb, var(--accent) 45%, transparent)';
            return (
              <div key={i}
                className="hist-bar"
                style={{ flex: 1, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 1, cursor: 'pointer' }}
                onMouseEnter={() => setHoveredMonth(i)}
                onMouseLeave={() => setHoveredMonth(null)}>
                <div style={{ fontSize: 'var(--fs-xs)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', height: 14, display: 'flex', alignItems: 'flex-end', color: isHigh ? 'var(--negative)' : isCur ? 'var(--accent)' : isHov ? 'var(--text-secondary)' : 'var(--text-tertiary)' }}>
                  {val > 0 ? Math.round(val) : ''}
                </div>
                <div style={{ width: '100%', height: `${Math.max(pct * 48, 2)}px`, background: barBg, borderRadius: '3px 3px 0 0', transition: 'background 0.15s' }}/>
              </div>
            );
          })}
        </div>
        )}

        {/* ΟΙ ΜΗΝΕΣ ΓΡΑΦΟΝΤΑΝ ΔΥΟ ΦΟΡΕΣ, Η ΜΙΑ ΚΑΤΩ ΑΠΟ ΤΗΝ ΑΛΛΗ. Μία σειρά
            ετικετών κάτω από τις στήλες του γραφήματος και αμέσως από κάτω
            δεύτερη ίδια σειρά πάνω από τα δώδεκα πεδία. Είκοσι τέσσερα
            «Ιαν Φεβ Μαρ…» σε τριάντα εικονοστοιχεία ύψους.

            Έμεινε η μία, αυτή που ανήκει στα πεδία: εκεί η ετικέτα ΕΙΝΑΙ
            συνδεδεμένη με το κουτί της, οπότε κάνει και τη δουλειά της για τον
            αναγνώστη οθόνης. Οι στήλες του γραφήματος πατάνε ακριβώς από πάνω,
            στην ίδια θέση, άρα διαβάζονται από την ίδια ετικέτα. */}


        {/* Πλέγμα πεδίων, με ύφος περάσματος δείκτη και εστίασης */}
        <div className="po-year">
          {MONTHS_SHORT.map((m, i) => (
            <div key={i}>
              {/* Η ΕΤΙΚΕΤΑ ΠΕΡΙΤΥΛΙΓΕΙ ΤΟ ΠΕΔΙΟ, ΔΕΝ ΚΑΘΕΤΑΙ ΑΠΛΩΣ ΑΠΟ ΠΑΝΩ.
                  Χωρίς σύνδεση, ο αναγνώστης οθόνης έλεγε δώδεκα φορές «πεδίο
                  αριθμού, €» χωρίς να πει ποιον μήνα. Και τα 8 εικονοστοιχεία
                  ήταν αδιάβαστα σε κινητό — 10 είναι το ελάχιστο που έχει νόημα
                  για ετικέτα δίπλα σε ποσό. */}
              <label style={{ fontSize: 'var(--fs-xs)', color: i === currentMonth ? 'var(--accent)' : hoveredMonth === i ? 'var(--text-secondary)' : 'var(--text-tertiary)', display: 'block', marginBottom: 4, textAlign: 'center', fontFamily: T.font.sans, fontWeight: i === currentMonth ? 700 : 400, transition: 'color 0.15s' }}>
                <span style={{ display: 'block', marginBottom: 4 }}>{m}</span>
              <AmountInput
                aria-label={`${m}, ποσό σε ευρώ`}
                value={history[i]}
                onValue={v => sHist(i, v)}
                placeholder="€"
                onMouseEnter={() => setHoveredMonth(i)}
                onMouseLeave={() => setHoveredMonth(null)}
                onFocus={() => setHoveredMonth(i)}
                onBlur={() => setHoveredMonth(null)}
                style={histInputStyle(i === currentMonth, hoveredMonth === i)}
              />
              </label>
            </div>
          ))}
        </div>

        {monthlyAvg > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: 10, marginTop: 14 }}>
            {[
              { label: 'Μέσο μηνιαίο',      value: fe(monthlyAvg),                                         color: 'var(--text-primary)' },
              { label: 'Ακριβότερος μήνας',  value: fe(Math.max(...history.map(v => parseFloat(v) || 0))), color: 'var(--text-primary)' },
              { label: 'Ετήσιο εκτιμώμενο', value: fe(monthlyAvg * 12),                                    color: 'var(--text-primary)' },
            ].map((k, i) => (
              <div key={i} style={{ background: 'var(--bg-elevated)', borderRadius: T.radius.inner, padding: '10px 14px', border: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-tertiary)', marginBottom: 6, fontFamily: T.font.sans }}>{k.label}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: k.color, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{k.value}</div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ── Σύνοψη Κοινοχρήστων ──────────────────────────────────────────── */}
      {totalCommon > 0 && (
        <Card pad="lg">
          {secHdr('Σύνοψη κοινοχρήστων')}
          {[
            { label: 'Διαχείριση',         amount: mgmtMonthly,                  skip: !mgmtMonthly },
            { label: 'Εισφορά ταμείου',    amount: parseFloat(fundMonthly) || 0, skip: !(parseFloat(fundMonthly) || 0) },
            { label: 'Μέσος όρος κοινοχρήστων',  amount: monthlyAvg,                   skip: !monthlyAvg  },
          ].filter(r => !r.skip && r.amount > 0).map((r, i) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans }}>{r.label}</span>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{fe(r.amount)} / μήνα</span>
                  <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginLeft: 12, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums' }}>{fe(r.amount * 12)} / έτος</span>
                </div>
              </div>
              <Bar pct={totalCommon > 0 ? (r.amount / totalCommon) * 100 : 0} height={4} track="var(--bg-overlay)" label={`Μερίδιο, ${r.label}`} />
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderTop: '2px solid var(--border-subtle)', marginTop: 8 }}>
            <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, fontFamily: T.font.sans }}>Σύνολο κοινοχρήστων</span>
            <div style={{ textAlign: 'right' as const }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{fe(totalCommon)} / μήνα</div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', marginTop: 4 }}>{fe(totalCommon * 12)} / έτος</div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}