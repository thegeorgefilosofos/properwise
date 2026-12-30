'use client';

// ═══════════════════════════════════════════════════════════════════════════
// Δυναμική τιμολόγηση: διαφανείς προτάσεις τιμής/νύχτα για βραχυχρόνια μίσθωση,
// εντοπισμός κενών ημερών προς πλήρωση (με ενέργειες), ρυθμίσεις ανά ακίνητο.
// Επικοινωνεί με το υπόλοιπο app σε πραγματικό χρόνο: ενημερώνεται από τις
// διαμονές/iCal και ενημερώνει (ρυθμίσεις + υπενθυμίσεις ημερολογίου).
//
// ΤΙ ΕΦΥΓΕ ΑΠΟ ΑΥΤΗ ΤΗΝ ΟΘΟΝΗ ΚΑΙ ΓΙΑΤΙ
//
// 1. «Εκτιμώμενο επιπλέον κέρδος» (KPI + κάρτα). Ήταν ταυτολογία: το app έλεγε
//    «ανέβασε τις τιμές 12% και θα βγάλεις 12% περισσότερα, με την ίδια
//    πληρότητα» και ήταν μαθηματικά αδύνατο να βγει αρνητικό. Πρόβλεψη εσόδων
//    χωρίς ελαστικότητα ζήτησης δεν είναι πρόβλεψη. Μένει το εύρος τιμής.
// 2. «Προβολή εσόδων». Ίδια ρίζα: πολλαπλασιασμός των προτάσεών μας με
//    πληρότητα που εν μέρει επινοήσαμε.
// 3. Η αυτόματη βάση από τ.μ./ενοίκιο (`suggestBaseFallback`). 60 τ.μ. στη
//    Λάρισα έβγαζαν 96€/νύχτα. Χωρίς ιστορικό δεν προτείνουμε βάση: μένει το
//    EmptyState και η βαθμονόμηση από πραγματικές αγγελίες ανταγωνιστών.
// 4. Το τρίτο έτος (nowYear+2) — 1.096 υπολογισμένες ημέρες για τιμές που
//    κανείς δεν ορίζει δύο χρόνια μπροστά.
// 5. Η λέξη «ζήτηση» από το InfoBanner: δεδομένο ζήτησης δεν υπάρχει πουθενά.
//    Ό,τι μετράμε λέγεται πλέον με το όνομά του, με ΠΗΓΗ ανά πολλαπλασιαστή.
//
// ΤΙ ΠΡΟΣΤΕΘΗΚΕ. (α) Η γραμμή του ΑΜΑ στην κορυφή, ποτέ πίσω από paywall.
// (β) Κάτω από κάθε τιμή, η ανάλυση που κανείς δεν επινοεί: τιμή στον επισκέπτη,
// τέλος ανθεκτικότητας (δεν είναι έσοδό σου), προμήθεια (δαπάνη, όχι μείωση
// εσόδου) και το δηλωτέο ακαθάριστο που μένει.
// ═══════════════════════════════════════════════════════════════════════════
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as properties from '@/lib/data/properties';
import * as stayStore from '@/lib/data/stays';
import * as billStore from '@/lib/data/bills';
import * as expenses from '@/lib/data/expenses'
import * as calendar from '@/lib/data/calendar'
import { AadePill } from '@/components/AadeLink';
import { InfoHint } from './InfoHint';
import { Disclosure, T, PageTitle, KPIGrid, InfoBanner, Btn, Segmented, SecHdr, EmptyState, Skeleton, SkeletonKPIs, LinkBtn, fe, feWhole, fd, fp, fn, pressable, formGrid, fieldRow, Bar, ABSENT_SHORT } from '@/components/Theme';
import { navLabel } from '@/lib/nav/labels';
import { isTabPurchasable } from '@/lib/billing/entitlements';
import { shortTermYearSummary, isHouseType } from '@/lib/tax/shortTermTax';
import { isIndividualTaxpayer, businessFormOf } from '@/lib/accounting/taxProfile';
import { incomeStatement } from '@/lib/accounting/statement';
import { usePropertyRentTax } from './usePropertyRentTax';
import { PRESUMPTIVE_DEDUCTION_RATE } from '@/lib/billing/presumptive';
import { fpRate } from '@/lib/core/format';
import type { LegalForm } from '@/lib/accounting/dossier';
import { shortTermCashflow } from '@/lib/tax/shortTermCashflow';
import { ledgerYearTotal, type LedgerBill, type LedgerExpense } from '@/lib/expenses/ledger';
import { notify, notifyOk, notifyError } from '@/components/Toast';
import { saved } from '@/components/dbWrite';
import { Tag } from 'lucide-react';
import { ActionMenu } from '@/components/ActionMenu';
import { NumberInput, WEEKDAYS_SHORT } from './UIComponents';
import { exportPricingWorkbook } from './sheets';
import {
  recommendPrices, summarize, suggestBase, suggestGuardrails, bookedDatesFromStays,
  realizedAdr, findGaps, boundsConflict, BOUNDS_CONFLICT, estimateSeasonalOccupancy, MIN_NIGHTS_FOR_OCCUPANCY, SEASON_PHRASE, SEASON_GENITIVE,
  type DayPrice, type PricingStay, type Gap, type Season,
  FIXED_HOLIDAYS, HOLIDAY_SEASON, HOLIDAY_EASTER, type PriceFactor,
} from '@/lib/pricing/dynamicPricing';
import { MUNICIPAL_ACCOM_TAX_RATE } from '@/lib/billing/greekTax';
import { STR_BUSINESS_LABELS } from '@/lib/facts/strBusiness';
import type { RentalEn } from '@/lib/i18n/en/app/rental';
import { guestPriceBreakdown } from '@/lib/tax/shortTermTax';
import { platformFeeRate, type StayAmountLike } from '@/lib/clients/stayAmounts';
import { athensToday } from '@/lib/core/time';
import { MONTHS_NOM } from '@/lib/core/months';
import { failed } from '@/lib/core/dbError';
import { useAppEn } from '@/lib/i18n/appEn';

interface Props {
  propertyId: string; userId: string; propertyName?: string; propertySqm?: number;
  /** ΤΟ ΤΕΛΟΣ ΠΑΡΕΠΙΔΗΜΟΥΝΤΩΝ ΡΩΤΑΕΙ ΑΝ ΕΙΣΑΙ ΦΥΣΙΚΟ ΠΡΟΣΩΠΟ. Δες `isIndividualTaxpayer`. */
  profileType?: 'individual' | 'professional';
  legalForm?: LegalForm;
  /** ΔΕΝ ΧΡΗΣΙΜΟΠΟΙΕΙΤΑΙ ΠΙΑ. Το `page.tsx` το περνά ακόμη· έμεινε στον τύπο για
   *  να μη σπάσει η κλήση. Τροφοδοτούσε το `suggestBaseFallback`, που πρότεινε
   *  τιμή/νύχτα από `(ενοίκιο/30) × 2,2` χωρίς τοποθεσία. Δες dynamicPricing.ts. */
  propertyRent?: number;
  /** Μετάβαση σε άλλη καρτέλα, για το «Δες ποιες» των αδήλωτων διαμονών. */
  onNavigate?: (tab: string) => void;
}

type PriceStay = PricingStay & StayAmountLike;


// ═══════════════════════════════════════════════════════════════════════════
// ΠΟΣΟ ΦΑΡΔΙΑ ΠΡΕΠΕΙ ΝΑ ΕΙΝΑΙ Η ΚΑΡΤΑ ΤΟΥ ΜΗΝΑ ΓΙΑ ΝΑ ΜΗΝ ΚΟΠΕΙ Η ΚΥΡΙΑΚΗ
// ─────────────────────────────────────────────────────────────────────────
// ΤΟ ΣΦΑΛΜΑ, ΦΩΤΟΓΡΑΦΗΜΕΝΟ ΣΕ XIAOMI PAD 6 ΚΑΘΕΤΑ (800 CSS). Δύο κάρτες μηνών
// δίπλα-δίπλα και η ΤΕΛΕΥΤΑΙΑ ΣΤΗΛΗ ΚΑΘΕ ΚΑΡΤΑΣ κομμένη στη μέση: η Κυριακή
// φαινόταν μισή, με το ποσό της κομμένο.
//
// ΓΙΑΤΙ ΚΑΙ ΔΕΝ ΕΙΝΑΙ Η ΓΡΑΜΜΑΤΟΣΕΙΡΑ. Κάθε κελί είναι `<button>` μέσα στο
// `.app-content`, άρα παίρνει το δάπεδο αφής των 44 εικονοστοιχείων. Είναι
// ΣΚΛΗΡΟ όριο: καμία μονάδα `fr` δεν το σπάει, γιατί το `min-width` του
// στοιχείου δεν είναι διαπραγματεύσιμο από το πλέγμα. Επτά κελιά των 44 συν
// έξι κενά των 4 κάνουν 332· με το γέμισμα των 16 εκατέρωθεν, η κάρτα
// χρειάζεται 364 για να τα χωρέσει.
//
// Ο παλιός αριθμός ήταν 280. Κάτω από τα 364 η κάρτα δεχόταν να στενέψει, το
// πλέγμα έβγαινε έξω από το κουτί της και το `overflow` το έκοβε.
//
// ΤΟ ΟΡΙΟ ΕΙΝΑΙ ΤΩΡΑ Ο ΤΥΠΟΣ, ΟΧΙ ΝΟΥΜΕΡΟ ΑΠΟ ΤΟ ΧΕΡΙ: όποιος αλλάξει γέμισμα,
// κενό ή δάπεδο αφής, αλλάζει και το όριο μαζί. Οταν δεν χωρούν δύο κάρτες,
// πέφτει η μία κάτω από την άλλη και τα κελιά γίνονται διπλάσια — καλύτερο
// ημερολόγιο, όχι χειρότερο.
const CAL_CELL_MIN = 44   // το δάπεδο αφής του κελιού, από το globals.css
const CAL_GAP = 4         // το κενό ανάμεσα στα κελιά
const CAL_PAD = 16        // το γέμισμα της κάρτας, ανά πλευρά
const CAL_MONTH_MIN = 7 * CAL_CELL_MIN + 6 * CAL_GAP + 2 * CAL_PAD
// ═══ ΚΑΙ ΣΤΟ ΣΤΕΝΟ ΤΗΛΕΦΩΝΟ ΤΟ ΟΡΙΟ ΥΠΟΧΩΡΕΙ (έλεγχος στοίχισης, 11/12/2026) ═══
// Στα 360 η στήλη της καρτέλας είναι 336 και η κάρτα του μήνα ζητούσε 364:
// έβγαινε 16 εικονοστοιχεία έξω από την οθόνη και η Κυριακή κοβόταν. Το
// δάπεδο γράφεται πια `min(100%, 364px)` και κάτω από τα 380 η κάρτα κρατά
// γέμισμα 6 και κενό 2 ανάμεσα στα κελιά, ώστε τα περιγράμματα να μην
// ακουμπούν: 7 × 44 + 6 × 2 + 2 × 6 + 2 (περίγραμμα) = 334, μέσα στα 336.
const CAL_PAD_NARROW = 6
const CAL_GAP_NARROW = 2
const CAL_NARROW_MAX = 380
const todayIso = () => athensToday();
// Η βάση του φόρου και η τεκμαρτή έκπτωση, από τη σταθερά που τις υπολογίζει.
const DEDUCTION_PCT = fpRate(PRESUMPTIVE_DEDUCTION_RATE * 100);
const TAX_BASE_PCT = fpRate((1 - PRESUMPTIVE_DEDUCTION_RATE) * 100);
/** Το ⓘ του ημερολογίου τιμών: ήταν πλαίσιο πάνω από τους δείκτες και υπότιτλος
 *  κάτω από τον τίτλο, δύο προτάσεις για το ίδιο (αξιολόγηση σχεδίασης 3). */
const PRICE_CAL_NOTE = 'Προτάσεις που δεν αλλάζουν τα κανάλια. Όσο πιο έντονο το χρώμα, τόσο υψηλότερη η τιμή. Πάτησε μια ημέρα για να δεις από πού βγαίνει.';
// Η αργία στα αγγλικά: το όνομα μένει η ελληνική τιμή της μηχανής, εδώ μόνο φαίνεται αγγλικά.
function holidayEn(R: RentalEn, name: string): string {
  const day = Object.keys(FIXED_HOLIDAYS).find(k => FIXED_HOLIDAYS[k] === name);
  if (day) return R.holidays[day] ?? name;
  return name === HOLIDAY_SEASON ? R.holidaySeason : name === HOLIDAY_EASTER ? R.easter : name;
}
/** Η ετικέτα ενός παράγοντα τιμής στα αγγλικά, από το σταθερό του κλειδί. */
function factorEn(R: RentalEn, f: PriceFactor): string {
  if (f.key === 'holiday') return holidayEn(R, f.label);
  if (f.key === 'season' && f.season) return R.factorSeason(R.seasonLabel[f.season]);
  return R.factor[f.key] ?? f.label;
}
const settingsKey = (v: { base: number; min: number; max: number; wknd: number; minStay: number }) => [v.base, v.min, v.max, v.wknd, v.minStay].join('|');
const addDaysIso = (d: string, n: number) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

// ΓΙΑΤΙ ΕΞΩ ΑΠΟ ΤΟ COMPONENT. Γραμμένο μέσα στο σώμα του TabPricing, το
// MoneySteps ξαναγεννιόταν ως ΝΕΟΣ τύπος σε κάθε απόδοση: ο React έβλεπε άλλο
// component και ξεστήνει ό,τι υπάρχει από κάτω αντί να το ενημερώσει. Το
// eslint το έπιασε ως σφάλμα («Cannot create components during render»).
// ── ΜΙΑ ΣΤΗΛΗ ΓΙΑ ΚΑΘΕ ΑΦΑΙΡΕΣΗ ΧΡΗΜΑΤΩΝ ΤΗΣ ΟΘΟΝΗΣ ───────────────────────
// Μία υποδιαστολή, μία στήλη. Το αποτέλεσμα κάθεται κάτω από γραμμή, με
// μεγαλύτερο και εντονότερο ψηφίο.
//
// ΚΑΙ ΜΙΑ ΚΑΘΕΤΗ ΑΡΧΗ ΓΙΑ ΟΛΕΣ ΤΙΣ ΛΕΞΕΙΣ. Οι εκροές είχαν εσοχή 14, ώστε να
// διαβάζονται ως αφαιρέσεις: το αποτέλεσμα ήταν τέσσερις ετικέτες σε δύο
// διαφορετικά αριστερά άκρα, δηλαδή μια στήλη που τρεμοπαίζει. Η αφαίρεση
// λέγεται ήδη δύο φορές χωρίς εσοχή: με το πρόσημο «−» μπροστά από το ποσό και
// με το βάρος του κάθε συνόλου, που κάθεται πάνω σε γραμμή. Η εσοχή δεν
// πρόσθετε πληροφορία· αφαιρούσε στοίχιση.
//
// ΔΥΟ ΚΛΙΜΑΚΕΣ, ΕΝΑ ΙΔΙΩΜΑ. Η χρονιά είναι η επικεφαλής πράξη της καρτέλας και
// παίρνει το μεγάλο ψηφίο· η νύχτα είναι υποσημείωση μέσα σε κάρτα και παίρνει
// το μικρό. Ό,τι αλλάζει είναι το μέγεθος, όχι ο τρόπος: ίδια στοίχιση, ίδια
// εσοχή, ίδιο πρόσημο, ίδια γραμμή αποτελέσματος. Κανένα ψηφίο κάτω από 11.
type MoneyStep = { key: string; label: string; amount: number; kind: 'in' | 'out' | 'total'; note?: string; negative?: boolean };
const MoneySteps = ({ steps, scale = 'lead' }: { steps: MoneyStep[]; scale?: 'lead' | 'note' }) => {
  const lead = scale === 'lead';
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {steps.map(step => {
        // ═══ Η ΣΚΑΛΑ ΤΗΣ ΑΝΑΛΥΣΗΣ ΜΙΛΑΕΙ ΤΗ ΓΛΩΣΣΑ ΤΩΝ TOKEN ══════════════════
        // Εδώ ζούσαν ΤΡΙΑ από τα τέσσερα μεγέθη που δεν ανήκαν σε καμία κλίμακα:
        // 11,5 · 12,5 · 19. Κανείς δεν σχεδιάζει στα 11,5 δίπλα στο 11 και στο
        // 12 — είναι το αποτέλεσμα του «λίγο μικρότερο από αυτό», τρεις φορές.
        //
        // Και δεν γίνονται απλώς ακέραιοι: γίνονται ΤΑ ΙΔΙΑ token που ορίζουν
        // το κείμενο παντού αλλού. Κερδίζουν έτσι και κάτι που δεν είχαν —
        // στην αφή το --fs-xs είναι 12 αντί για 11 και το --fs-base 14 αντί
        // για 13, οπότε η ανάλυση τιμής μεγαλώνει μόνη της στο τηλέφωνο.
        // Ο μόνος αριθμός που μένει είναι τα 20 του τελικού ποσού: είναι το
        // νούμερο-ήρωας της κάρτας και δεν ακολουθεί την κλίμακα του σώματος.
        const isTotal = step.kind === 'total';
        const isOut = step.kind === 'out';
        return (
          <div key={step.key} title={step.note}
            style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16,
              padding: isTotal ? (lead ? '14px 0 2px' : '7px 0 1px') : (lead ? '9px 0' : '4px 0'),
              borderTop: isTotal ? '1px solid var(--border-default)' : 'none',
              marginTop: isTotal ? (lead ? 6 : 4) : 0 }}>
            <span style={{ fontFamily: T.font.sans, fontSize: lead ? (isTotal ? 'var(--fs-md)' : 'var(--fs-base)') : 'var(--fs-xs)',
              fontWeight: isTotal ? 700 : 400,
              color: isTotal ? 'var(--text-primary)' : 'var(--text-secondary)',
              minWidth: 0 }}>{step.label}</span>
            <span style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums',
              fontSize: lead ? (isTotal ? 20 : 'var(--fs-base)') : (isTotal ? 'var(--fs-base)' : 'var(--fs-xs)'),
              fontWeight: isTotal ? 700 : 500,
              color: isTotal ? 'var(--text-primary)' : 'var(--text-secondary)',
              whiteSpace: 'nowrap', flexShrink: 0 }}>
              {isOut || step.negative ? '\u2212' : ''}{fe(step.amount)}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default function TabPricing({ propertyId, userId, propertyName, propertySqm, profileType = 'individual', legalForm = 'individual', onNavigate }: Props) {
  const R = useAppEn('rental');
  const SH = useAppEn('shell');
  const X = useAppEn('errors');
  const showHoliday = (name: string) => (R ? holidayEn(R, name) : name);
  const seasonPhrase = (s: Season) => (R ? R.seasonPhrase[s] : SEASON_PHRASE[s]);
  // Φτάνει ποτέ τους «Επισκέπτες»; Ο ιδιώτης όχι, με κανένα πακέτο του, οπότε
  // ούτε παραπομπή ούτε κουμπί προς τα εκεί.
  const guestsReachable = isTabPurchasable(profileType, 'clients');
  const supabase = createClient();
  const [stays, setStays] = useState<PriceStay[]>([]);
  const [isHouse, setIsHouse] = useState(false);
  const [loading, setLoading] = useState(true);
  const [base, setBase] = useState(0);
  const [min, setMin] = useState(0);
  const [max, setMax] = useState(0);
  const [wknd, setWknd] = useState(18);      // premium Σαββατοκύριακου (%)
  const [minStay, setMinStay] = useState(1);
  const nowYear = new Date().getFullYear();
  const [pyear, setPyear] = useState(nowYear); // έτος τιμολόγησης
  const [showPast, setShowPast] = useState(false); // εμφάνιση περασμένων μηνών
  const [sel, setSel] = useState<DayPrice | null>(null);
  const [touched, setTouched] = useState(false);
  /** Η ανάγνωση των αποθηκευμένων τιμών απέτυχε: δεν ξέρουμε τι υπάρχει, άρα δεν γράφουμε. */
  const [unread, setUnread] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [gapTitles, setGapTitles] = useState<Set<string>>(new Set()); // κενά ήδη στο Ημερολόγιο
  const compsKey = `pos-pricing-comps-${propertyId}`;
  const [opex, setOpex] = useState(0);
  const [propCount, setPropCount] = useState(1);
  // Τα ενοίκια των ΑΛΛΩΝ ακινήτων, όπως τα διαβάζει η Απόδοση· `null` όσο η
  // ανάγνωση δεν πέτυχε (τότε δεν ξέρουμε αν ο φόρος ενοποιείται).
  const [comps, setComps] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(compsKey) || '[]'); } catch { return []; } });
  const [compsOpen, setCompsOpen] = useState(false);
  // `null` = ο άνθρωπος δεν το άγγιξε ακόμη: ανοιχτό μόνο όσο δεν υπάρχει τιμή.
  const [settingsOpen, setSettingsOpen] = useState<boolean | null>(null);
  // Κλειστές μόλις φορτώσει αποθηκευμένη τιμή, ανοιχτές χωρίς τιμή. Το πρώτο
  // ψηφίο σε πεδίο τις κρατά ανοιχτές (`mark`), ώστε να μην κλείσουν στο γράψιμο.
  const settingsShown = settingsOpen ?? (!loading && base <= 0);

  // ── Φόρτωση διαμονών + αποθηκευμένων ρυθμίσεων ─────────────────────────────
  const loadStays = useCallback(async () => {
    // Το `declared_at` και το `channel` χρειάζονται για τη φορολογική σύνοψη:
    // πόσες διαμονές δεν έχουν Δήλωση Βραχυχρόνιας και ανά ποιο κανάλι.
    const data = await stayStore.ofProperty<PriceStay>(supabase, propertyId, stayStore.ACCOUNTING_COLUMNS, userId);
    setStays(data);
  }, [userId, propertyId, supabase]);

  // Ο τύπος του ακινήτου κρίνει το κλιμάκιο του τέλους ανθεκτικότητας: το
  // υψηλότερο (15/4€) ισχύει ΜΟΝΟ για μονοκατοικίες άνω των 80 τ.μ., όχι για
  // κάθε ακίνητο άνω των 80 τ.μ. Χωρίς αυτό, η ανάλυση τιμής θα ήταν λάθος.
  const loadPropType = useCallback(async () => {
    const data = await properties.one<{ prop_type: string }>(supabase, propertyId, 'prop_type', userId);
    setIsHouse(isHouseType(data?.prop_type));
  }, [propertyId, supabase, userId]);

  // ═══ ΟΤΑΝ Η ΑΝΑΓΝΩΣΗ ΑΠΟΤΥΓΧΑΝΕΙ, Η ΑΠΟΘΗΚΕΥΣΗ ΣΒΗΝΕΙ ΤΙΜΕΣ ══════════════
  // Η ανάγνωση πετούσε το σφάλμα κι το `touched` έμενε ψευδές — που μοιάζει
  // ασφαλές, επειδή η αυτόματη αποθήκευση δεν τρέχει χωρίς αυτό. Δεν είναι:
  //
  //   · Το `mark()` (γρ. 464) ανάβει το `touched` με ΤΟ ΠΡΩΤΟ πάτημα σε
  //     οποιοδήποτε χειριστήριο. Το `upsert` γράφει κι τα ΠΕΝΤΕ πεδία από τη
  //     μνήμη, που μετά από αποτυχημένη ανάγνωση κρατά προεπιλογές. Ο χρήστης
  //     αλλάζει την ελάχιστη διαμονή κι χάνει βάση, κατώτατη, ανώτατη κι
  //     προσαύξηση Σαββατοκύριακου — τιμές που είχε δουλέψει.
  //   · Το ίδιο ψευδές `touched` αφήνει την αυτόματη πρόταση να γράψει από
  //     πάνω τους, που είναι ακριβώς ό,τι απαγορεύει το σχόλιο δίπλα του.
  //
  // Οσο δεν ξέρουμε τι υπάρχει, ΔΕΝ ΓΡΑΦΟΥΜΕ. Ιδια απόφαση με την επωνυμία
  // αναφορών: η άρνηση είναι φθηνή, το σβήσιμο δεν ξεγίνεται.
  const settingsRef = useRef({ base, min, max, wknd, minStay, touched, unread });
  useEffect(() => { settingsRef.current = { base, min, max, wknd, minStay, touched, unread }; });
  /** Οι τιμές όπως τις ξέρει η βάση· `null` πριν από την πρώτη ανάγνωση. */
  const savedKey = useRef<string | null>(null);
  useEffect(() => { savedKey.current = null; }, [userId, propertyId]);
  const loadSettings = useCallback(async () => {
    const { data, error } = await supabase.from('pricing_settings').select('*').eq('user_id', userId).eq('property_id', propertyId).maybeSingle();
    setUnread(!!error);
    if (error) return;
    // Η ανάγνωση δεν πατάει ό,τι πληκτρολογείται: η ζωντανή ενημέρωση γύριζε τα
    // πεδία στην προηγούμενη τιμή ανάμεσα στο ψηφίο και στην αποθήκευσή του.
    const cur = settingsRef.current;
    if (savedKey.current !== null && cur.touched && settingsKey(cur) !== savedKey.current) return;
    savedKey.current = data ? settingsKey({
      base: Number(data.base ?? cur.base), min: Number(data.min_price ?? cur.min), max: Number(data.max_price ?? cur.max),
      wknd: data.weekend_premium != null ? Math.round(Number(data.weekend_premium) * 100) : cur.wknd, minStay: Number(data.min_stay ?? cur.minStay),
    }) : '';
    if (data) {
      if (data.base != null) setBase(Number(data.base));
      if (data.min_price != null) setMin(Number(data.min_price));
      if (data.max_price != null) setMax(Number(data.max_price));
      if (data.weekend_premium != null) setWknd(Math.round(Number(data.weekend_premium) * 100));
      if (data.min_stay != null) setMinStay(Number(data.min_stay));
      setTouched(true); // υπάρχουν αποθηκευμένες τιμές, μην τις παρακάμψεις με auto
    }
  }, [userId, propertyId, supabase]);

  // ═══ ΤΑ ΔΥΟ ΝΟΥΜΕΡΑ ΠΟΥ ΕΛΕΙΠΑΝ ΓΙΑ ΝΑ ΚΛΕΙΣΕΙ Η ΑΛΥΣΙΔΑ ═══════════════════
  // Οι λειτουργικές δαπάνες της χρονιάς και πόσα ακίνητα έχει ο φορολογούμενος
  // (κρίνει την εξαίρεση του τέλους παρεπιδημούντων: ισχύει έως δύο ακίνητα).
  const loadCashflowInputs = useCallback(async () => {
    const [exp, bil, count] = await Promise.all([
      expenses.ledger(supabase, propertyId, { userId }),
      billStore.ofProperty(supabase, propertyId, billStore.LEDGER_COLUMNS, userId),
      properties.shortTermCountFor(supabase, userId, propertyId, profileType),
    ]);
    // ΚΑΘΕ ΕΥΡΩ ΜΙΑ ΦΟΡΑ. Ο πληρωμένος λογαριασμός και η δαπάνη του είναι το ΙΔΙΟ
    // γεγονός: αθροίζοντας και τα δύο, τα λειτουργικά έξοδα θα έβγαιναν διπλά και
    // το «μένει σε εσένα» θα έδειχνε λιγότερα απ' όσα πραγματικά μένουν. Η
    // συγχώνευση γίνεται από τον κοινό πυρήνα, τον ίδιο που χρησιμοποιούν οι
    // Δαπάνες και ο Προϋπολογισμός — αλλιώς δύο οθόνες μετράνε αλλιώς το ίδιο.
    setOpex(ledgerYearTotal(bil as LedgerBill[], (exp || []) as LedgerExpense[], nowYear));
    setPropCount(Math.max(1, count || 1));
  }, [propertyId, userId, nowYear, supabase, profileType]);

  // Ποια κενά έχουν ήδη υπενθύμιση στο Ημερολόγιο (για toggle προσθήκη/αφαίρεση).
  const loadGapEvents = useCallback(async () => {
    setGapTitles(new Set(await calendar.titles(supabase, propertyId, { source: 'pricing_gap' })));
  }, [propertyId, supabase]);

  useEffect(() => {
    (async () => { setLoading(true); await Promise.all([loadStays(), loadSettings(), loadGapEvents(), loadPropType(), loadCashflowInputs()]); setLoading(false); })();
  }, [loadStays, loadSettings, loadGapEvents, loadPropType, loadCashflowInputs]);

  // ── Realtime: διαμονές, iCal, ρυθμίσεις → ζωντανή ενημέρωση ────────────────
  useEffect(() => {
    const ch = supabase.channel('pricing-' + propertyId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'client_stays', filter: `user_id=eq.${userId}` }, () => loadStays())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ical_feeds', filter: `user_id=eq.${userId}` }, () => loadStays())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pricing_settings', filter: `user_id=eq.${userId}` }, () => loadSettings())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [userId, propertyId, loadStays, loadSettings, supabase]);

  // Τιμές ανταγωνισμού: τοπική αποθήκευση (βοήθημα βαθμονόμησης, ανά ακίνητο).
  useEffect(() => { try { localStorage.setItem(compsKey, JSON.stringify(comps)); } catch { /* ignore */ } }, [comps, compsKey]);

  // Αρχική πρόταση βάσης ΜΟΝΟ από πραγματικό ιστορικό (πραγματοποιημένη ADR).
  // Χωρίς ιστορικό δεν προτείνουμε τίποτα: εμφανίζεται το EmptyState και η
  // βαθμονόμηση από αγγελίες ανταγωνιστών, όπου τα νούμερα τα βάζει ο χρήστης.
  // ΚΑΤΑ ΤΗΝ ΑΠΟΔΟΣΗ, ΟΧΙ ΣΕ EFFECT: η πρόταση εμφανίζεται ΜΑΖΙ με το ιστορικό
  // από το οποίο βγήκε, όχι ένα καρέ αργότερα. Σε οθόνη τιμολόγησης, το
  // ενδιάμεσο καρέ δείχνει μηδενική βάση κάτω από γεμάτο ημερολόγιο.
  //
  // ΤΟ `loadedSettings` ΕΦΥΓΕ: έλεγε ΑΚΡΙΒΩΣ ό,τι και το `touched`, που
  // γράφεται στην ίδια στιγμή, δύο γραμμές πιο κάτω από αυτό. Δύο σημαίες για
  // μία συνθήκη σημαίνει ότι κάποια μέρα θα διαφωνήσουν.
  const [staysSeen, setStaysSeen] = useState<typeof stays | null>(null);
  if (!touched && stays !== staysSeen) {
    setStaysSeen(stays);
    const b = suggestBase(stays);
    if (b > 0) { setBase(b); const g = suggestGuardrails(b); setMin(g.min); setMax(g.max); }
  }

  // ── Αποθήκευση ρυθμίσεων (debounced) ──────────────────────────────────────
  // Ο έλεγχος ζει ΕΔΩ, μαζί με το γράψιμο και όχι στον καλούντα: έτσι δεν
  // υπάρχει διαδρομή που να αποθηκεύει χωρίς να ρωτά αν αποθηκεύτηκε.
  const persist = useCallback((v: { base: number; min: number; max: number; wknd: number; minStay: number }) =>
    saved('Η τιμολόγηση δεν αποθηκεύτηκε', supabase.from('pricing_settings').upsert({
      user_id: userId, property_id: propertyId, base: v.base, min_price: v.min || null, max_price: v.max || null,
      weekend_premium: v.wknd / 100, min_stay: v.minStay, updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,property_id' }), R && X ? (e: unknown) => X.failed(R.pricingWasnTSaved, e) : undefined), [userId, propertyId, supabase, R, X]);
  // Ανώτατο κάτω από το κατώτατο δεν αποθηκεύεται: το μήνυμα είναι κάτω από τα πεδία.
  const badBounds = boundsConflict(min, max);
  useEffect(() => {
    if (unread || !touched || base <= 0 || badBounds) return;
    const t = setTimeout(async () => {
      // «Αποθηκεύτηκε» χωρίς έλεγχο είναι το χειρότερο μήνυμα που υπάρχει.
      if (!await persist({ base, min, max, wknd, minStay })) return;
      savedKey.current = settingsKey({ base, min, max, wknd, minStay });
      // Το μήνυμα λέει ΤΙ ΙΣΧΥΕΙ, όχι τι θα κερδίσεις: η πρόβλεψη εσόδων έφυγε
      // επειδή ήταν ταυτολογία και μαζί της κάθε υπόσχεση ποσού.
      const range = `${fe(min || base)}–${fe(max || base)}`;
      setSaveNote((R ? R.savedNote(fe(base), range, fpRate(wknd), minStay) : `Αποθηκεύτηκε. Βάση ${fe(base)}, εύρος ${range}, Σαββατοκύριακο +${fpRate(wknd)}, ελάχιστη διαμονή ${minStay} ${minStay === 1 ? 'νύχτα' : 'νύχτες'}.`));
    }, 700);
    return () => clearTimeout(t);
  }, [base, min, max, wknd, minStay, touched, unread, badBounds, persist, R]);
  // Το μήνυμα σβήνει διακριτικά μετά από λίγο — μένει «ζωντανό», όχι μόνιμο.
  useEffect(() => { if (!saveNote) return; const t = setTimeout(() => setSaveNote(null), 5200); return () => clearTimeout(t); }, [saveNote]);
  // Flush κατά την έξοδο: η τελευταία αλλαγή δεν χάνεται αν φύγεις μέσα στα 700ms.
  useEffect(() => () => {
    const v = settingsRef.current;
    if (!v.unread && v.touched && v.base > 0 && !boundsConflict(v.min, v.max)) persist(v);
  }, [persist]);

  const bookedDates = useMemo(() => bookedDatesFromStays(stays), [stays]);
  const adr = useMemo(() => realizedAdr(stays), [stays]);

  // Όλο το έτος (Ιαν–Δεκ) για το ημερολόγιο. Οι υπολογισμοί (έσοδα/πληρότητα/
  // κενά) γίνονται μόνο στις ΜΕΛΛΟΝΤΙΚΕΣ ημέρες· οι περασμένοι μήνες μπορούν να
  // εμφανιστούν στο ημερολόγιο αλλά μένουν κρυμμένοι από προεπιλογή.
  const yearDays = useMemo(() => {
    const from = `${pyear}-01-01`;
    const days = Math.max(1, Math.round((new Date(`${pyear}-12-31`).getTime() - new Date(from).getTime()) / 86400000) + 1);
    return { from, days };
  }, [pyear]);
  const yearRows = useMemo(() => base > 0
    ? recommendPrices(yearDays.from, yearDays.days, { base, min: min || undefined, max: max || undefined, stays, bookedDates, today: todayIso(), weekendPremium: wknd / 100 })
    : [], [base, min, max, yearDays, stays, bookedDates, wknd]);
  // Μελλοντικές ημέρες (για KPIs/προβολή/κενά): από σήμερα και μετά για το τρέχον
  // έτος, όλες για μελλοντικά έτη.
  const rows = useMemo(() => pyear === nowYear ? yearRows.filter(r => r.date >= todayIso()) : yearRows, [yearRows, pyear, nowYear]);

  const sum = useMemo(() => summarize(rows), [rows]);
  // Πληρότητα ΜΟΝΟ μετρημένη, ανά εποχή, με κατώφλι 24 πραγματικών νυχτών.
  // Κάτω από αυτό δεν εμφανίζεται κανένας αριθμός: το «δεν ξέρουμε ακόμη» είναι
  // η αλήθεια και είναι χρησιμότερο από ένα prior με ετικέτα «από το ιστορικό σου».
  const occ = useMemo(() => estimateSeasonalOccupancy(stays), [stays]);
  // Ποσοστό προμήθειας από τα ΔΙΚΑ ΤΟΥ δεδομένα· null όταν δεν έχει καταγράψει.
  const feeRate = useMemo(() => platformFeeRate(stays), [stays]);
  const gaps = useMemo(() => findGaps(rows, todayIso(), { min, max }), [rows, min, max]);

  // Οι εποχές που εμφανίζονται στο επιλεγμένο έτος, για τη μετρημένη πληρότητα.
  const seasonsShown = useMemo(() => {
    const s = new Set<Season>(); rows.forEach(r => s.add(r.season)); return [...s];
  }, [rows]);
  // ═══ ΤΟ ΠΟΣΟΣΤΟ ΚΑΙ Ο ΥΠΟΤΙΤΛΟΣ ΜΕΤΡΟΥΝ ΤΟ ΙΔΙΟ ΠΡΑΓΜΑ ═══════════════════
  // ΗΤΑΝ: ποσοστό = ο ΜΕΣΟΣ ΟΡΟΣ των ποσοστών κάθε εποχής (χωρίς βάρη) και
  // υπότιτλος = οι νύχτες όλου του ιστορικού στις εποχές του πίνακα «από τις»
  // νύχτες ΤΟΥ ΤΡΕΧΟΝΤΟΣ ΕΤΟΥΣ. Στην οθόνη «21%» πάνω από «32 από τις 71
  // νύχτες», που ο αναγνώστης διαιρεί και βγάζει 45%. Τρία διαφορετικά μεγέθη
  // σε ένα πλακίδιο.
  //
  // ΤΩΡΑ: ΚΛΕΙΣΜΕΝΕΣ ΝΥΧΤΕΣ ΔΙΑ ΔΙΑΘΕΣΙΜΕΣ ΝΥΧΤΕΣ, στις εποχές του πίνακα που
  // έχουν αρκετό ιστορικό. «Διαθέσιμες» είναι οι ημέρες των μηνών που είχαν
  // έστω μία κράτηση, ο ίδιος παρονομαστής με τον οποίο μετρά κάθε εποχή το
  // `estimateSeasonalOccupancy`· εδώ απλώς αθροίζονται αντί να βγαίνει μέσος
  // όρος ποσοστών. Ο υπότιτλος λέει τους δύο αριθμούς και η διαίρεσή τους
  // ΕΙΝΑΙ το ποσοστό. Η εποχή που έπιασε το ταβάνι του 100% μετρά τις νύχτες
  // της ως διαθέσιμες, όπως το ταβάνι την έχει ήδη μετρήσει.
  const occMeasure = useMemo(() => {
    let booked = 0, open = 0;
    const seasons: Season[] = [];
    for (const s of seasonsShown) {
      const rate = occ.occ[s];
      if (rate == null || !(rate > 0)) continue;
      const n = occ.nights[s];
      booked += n;
      open += rate >= 1 ? n : Math.round(n / rate);
      seasons.push(s);
    }
    return open > 0 ? { booked, open, seasons } : null;
  }, [seasonsShown, occ]);
  const measuredOcc = occMeasure ? Math.round((occMeasure.booked / occMeasure.open) * 100) : null;
  const occNights = useMemo(() => seasonsShown.reduce((a, s) => a + occ.nights[s], 0), [seasonsShown, occ]);

  // ═══ Η ΑΠΑΝΤΗΣΗ ΣΤΟ «ΠΟΣΑ ΜΕΝΟΥΝ ΣΕ ΕΜΕΝΑ» ═══════════════════════════════
  // Ήταν σκορπισμένη σε τρεις οθόνες: η δυναμική τιμή εδώ, τα έσοδα και οι
  // διανυκτερεύσεις στην Επισκόπηση, ο φόρος με τα τέλη στη Λογιστική. Ο
  // ιδιοκτήτης έπρεπε να επισκεφθεί και τις τρεις και να κάνει την αφαίρεση
  // μόνος του — δηλαδή να κάνει ό,τι υποτίθεται ότι κάνει η εφαρμογή.
  const taxSummary = useMemo(
    // ΗΤΑΝ ΚΑΡΦΩΜΕΝΟ «ναι, φυσικό πρόσωπο». Το νομικό πρόσωπο έβλεπε μηδέν
    // δημοτικό τέλος εδώ, δίπλα στο σωστό ποσό της Λογιστικής.
    () => shortTermYearSummary(stays, nowYear, { sqm: propertySqm ?? null, isHouse, propertyCount: propCount, individual: isIndividualTaxpayer(profileType, legalForm) }),
    [stays, nowYear, propertySqm, isHouse, propCount, profileType, legalForm],
  );

  const kpis = useMemo(() => [
    { label: (R ? R.averagePricePerNight : 'Μέση τιμή ανά νύχτα'), value: base > 0 ? fe(sum.avg) : fe(0), sub: (R ? R.availableDays : 'Διαθέσιμες ημέρες') },
    { label: (R ? R.lowestSuggestion : 'Κατώτατη πρόταση'), value: base > 0 ? fe(sum.min) : fe(0), sub: (R ? R.cheapestDay : 'Χαμηλότερη ημέρα') },
    { label: (R ? R.highestSuggestion : 'Υψηλότερη πρόταση'), value: base > 0 ? fe(sum.max) : fe(0), sub: (R ? R.mostExpensiveDay : 'Ακριβότερη ημέρα') },
    {
      // ΠΟΙΑΣ ΠΕΡΙΟΔΟΥ (02.11.2026). «Πληρότητα από το ιστορικό» με 21% δίπλα
      // στο 19,50% της Επισκόπησης έμοιαζε με το ίδιο μέγεθος. Είναι η πληρότητα
      // των εποχών που απομένουν στον πίνακα, από όλο το ιστορικό: το λέει.
      label: occMeasure && occMeasure.seasons.length === 1
        ? (R ? R.occSeason(occMeasure.seasons[0]) : `Πληρότητα ${SEASON_GENITIVE[occMeasure.seasons[0]]}`)
        : (R ? R.occupancyOfTheSeasons : 'Πληρότητα εποχών πίνακα'),
      // Χωρίς μέτρηση η τιμή είναι «Εκκρεμεί», όχι «0%»: το μηδέν είναι μέτρηση.
      value: measuredOcc != null ? fpRate(measuredOcc) : (R ? R.pending : ABSENT_SHORT),
      // Ο υπότιτλος είναι η ΔΙΑΙΡΕΣΗ που δίνει το ποσοστό, όχι άλλο μέγεθος.
      // Οι νύχτες είναι όλου του ιστορικού, όχι μόνο του έτους: γι' αυτό δεν
      // γράφεται έτος, που θα τις διάβαζε ως νύχτες του τρέχοντος έτους.
      sub: occMeasure
        ? (R ? R.bookedOfNightsIn(fn(occMeasure.booked), fn(occMeasure.open)) : `${fn(occMeasure.booked)} από ${fn(occMeasure.open)} νύχτες`)
        : (R ? R.atLeastNightsPer(MIN_NIGHTS_FOR_OCCUPANCY) : `Χρειάζονται τουλάχιστον ${MIN_NIGHTS_FOR_OCCUPANCY} νύχτες ανά εποχή`),
    },
  ], [sum, base, measuredOcc, occMeasure, R]);

  // ΟΙ ΑΛΛΕΣ ΠΗΓΕΣ ΤΟΥ ΦΟΡΟΥ, ΟΠΩΣ ΣΤΗΝ ΕΠΙΣΚΟΠΗΣΗ ΚΑΙ ΣΤΙΣ ΑΠΟΔΟΣΕΙΣ (02.11.2026).
  // Τα άλλα ακίνητα μετρούσαν εδώ το `rent_config` × 12, ακόμη και τα
  // βραχυχρόνια, χωρίς συνιδιοκτησία και χωρίς φορολογούμενο: στον πάγκο
  // 1.588,44€ εδώ, 1.758,04€ στις Αποδόσεις, για το ίδιο ακίνητο και έτος.
  // Τώρα ο φόρος βγαίνει από την `propertyRentTax` (lib/facts/rentTax.ts).
  const rentTax = usePropertyRentTax(propertyId, userId, profileType, isIndividualTaxpayer(profileType, legalForm));

  // ═══ Ο ΦΟΡΟΣ ΕΙΣΟΔΗΜΑΤΟΣ ΑΠΟ ΤΗΝ ΙΔΙΑ ΠΗΓΗ ΜΕ ΤΗΝ ΑΠΟΔΟΣΗ ═══════════════
  // Το `taxSummary.incomeTax` φορολογεί ΜΟΝΟ αυτό το ακίνητο με την κλίμακα
  // ενοικίων. Ο ιδιοκτήτης με κι άλλα ενοίκια όμως φορολογείται στο ΣΥΝΟΛΟ τους
  // (Ε1) και η εταιρεία με 22% στα κέρδη: εδώ έβλεπε 15% ενώ η Απόδοση και η
  // Λογιστική του έλεγαν 25%. Ίδιοι κανόνες με το TabRentROI. Όταν τα άλλα
  // ενοίκια δεν είναι γνωστά, ο φόρος μένει ανά ακίνητο και το λέει η ετικέτα.
  const tax = useMemo(() => {
    const gross = taxSummary.grossRevenue;
    if (profileType === 'professional') {
      const form = businessFormOf(legalForm);
      const costs = taxSummary.platformFees + opex + taxSummary.municipalTax + taxSummary.levyShortfall;
      const stB = incomeStatement({ regime: 'business', businessForm: form, grossIncome: gross, itemizedExpenses: costs, companyDistribution: form === 'company' ? 1 : undefined });
      return {
        amount: stB.incomeTax + (stB.dividendTax || 0), label: (R ? R.incomeTax : 'Φόρος εισοδήματος'),
        note: form === 'company'
          ? (R ? R.onTheCompanyS : 'Στα καθαρά κέρδη της εταιρείας, μετά τα έξοδα, συν φόρος μερίσματος στη διανομή, όπως στην Απόδοση.')
          : (R ? R.businessIncomeScaleOn : 'Κλίμακα επιχειρηματικής δραστηριότητας στα καθαρά κέρδη, μετά τα έξοδα, όπως στην Απόδοση.'),
        onGross: false,
      };
    }
    // ΤΡΙΑ Ή ΠΕΡΙΣΣΟΤΕΡΑ ΒΡΑΧΥΧΡΟΝΙΑ: το εισόδημα είναι επιχειρηματικό (άρθρο 39Α
    // ΚΦΕ) και η κλίμακα ενοικίων δεν ισχύει. Κανένα ποσό εδώ, εξήγηση από κάτω.
    if (taxSummary.businessIncome) {
      return { amount: 0, onGross: false, note: undefined as string | undefined, label: '' };
    }
    // Όσο φορτώνει ή αν απέτυχε η ανάγνωση των άλλων ακινήτων: ο φόρος μόνο
    // αυτού, με ετικέτα που το λέει.
    if (rentTax == null) {
      return { amount: taxSummary.incomeTax, onGross: true, note: undefined as string | undefined, label: (R ? R.incomeTaxIfIt(nowYear) : `Φόρος εισοδήματος ${nowYear} (αν ήταν το μόνο ακίνητο)`) };
    }
    return {
      amount: rentTax.tax, label: (R ? R.incomeTax2(nowYear) : `Φόρος εισοδήματος ${nowYear}`), onGross: true,
      note: rentTax.consolidated.count > 1
        ? (R ? R.thisPropertySShare : 'Το μερίδιο αυτού του ακινήτου στον φόρο όλων των ενοικίων, όπως στο Ε1, στην Επισκόπηση και στην Απόδοση.')
        : undefined,
    };
  }, [taxSummary, opex, profileType, legalForm, rentTax, nowYear, R]);
  const cashflow = useMemo(
    () => shortTermCashflow({
      grossRevenue: taxSummary.grossRevenue,
      platformFees: taxSummary.platformFees,
      operatingExpenses: opex,
      municipalTax: taxSummary.municipalTax,
      levyShortfall: taxSummary.levyShortfall,
      incomeTax: tax.amount,
    }),
    [taxSummary, opex, tax.amount],
  );

  const priceRange = useMemo(() => {
    const avail = rows.filter(r => !r.booked).map(r => r.price);
    return { lo: avail.length ? Math.min(...avail) : 0, hi: avail.length ? Math.max(...avail) : 1 };
  }, [rows]);
  // Κανονικοποίηση 0..1. Επιστρέφει και την «οπτική» ένταση με πιο απότομη
  // καμπύλη ώστε οι μέρες αιχμής να ξεχωρίζουν έντονα από τις χαμηλές.
  const norm = (p: number) => { const { lo, hi } = priceRange; return hi <= lo ? 0.5 : Math.max(0, Math.min(1, (p - lo) / (hi - lo))); };
  // ═══ ΔΥΟ ΚΩΔΙΚΟΠΟΙΗΣΕΙΣ ΓΙΑ ΤΗΝ ΙΔΙΑ ΤΙΜΗ ═══════════════════════════════
  // Κάθε κελί είχε ΚΑΙ γέμισμα ΚΑΙ αριθμό: το γέμισμα έφτανε το 98% του accent,
  // δηλαδή σχεδόν συμπαγές γαλάζιο και από πάνω του καθόταν το ποσό. Τρία
  // πλέγματα επί σαράντα δύο κελιά έβγαζαν έναν τοίχο μπλε όπου δεν ξεχώριζε
  // ούτε η ακριβή μέρα ούτε η φθηνή — και τα δύο ήταν χρωματιστά.
  //
  // Ο αριθμός είναι το περιεχόμενο· το γέμισμα είναι υπόδειξη. Κρατά το ένα
  // έκτο της έντασης: αρκετό για να σαρώσεις με το μάτι πού ανεβαίνει, πολύ
  // λίγο για να ανταγωνιστεί ό,τι γράφει από πάνω του.
  const fillOpacity = (t: number) => 0.03 + Math.pow(t, 1.25) * 0.14;

  // Ομαδοποίηση όλου του έτους ανά μήνα (για το ημερολόγιο).
  const months = useMemo(() => {
    const m = new Map<string, DayPrice[]>();
    yearRows.forEach(r => { const k = r.date.slice(0, 7); const a = m.get(k) || []; a.push(r); m.set(k, a); });
    return [...m.entries()];
  }, [yearRows]);
  const todayMonth = todayIso().slice(0, 7);
  // ── ΤΟ `todayMonth` ΕΛΕΙΠΕ ΚΑΙ ΑΠΟ ΤΙΣ ΔΥΟ ΛΙΣΤΕΣ ────────────────────────
  // Η συνάρτηση κλείνει μέσα της τρεις τιμές και οι εξαρτήσεις ανέφεραν δύο.
  // Καρτέλα ανοιχτή τη νύχτα της αλλαγής μήνα κρατούσε τον περασμένο μήνα ως
  // «τρέχοντα»: ο Ιανουάριος έμενε ορατός μέσα στον Φεβρουάριο, με τιμές που
  // ο οικοδεσπότης δεν μπορεί πια να αλλάξει. Ως `useCallback` η εξάρτηση
  // γίνεται ΜΙΑ και ο μεταγλωττιστής δεν μπορεί να την ξεχάσει.
  const isPastMonth = useCallback((key: string) => pyear === nowYear && key < todayMonth, [pyear, nowYear, todayMonth]);
  const pastCount = useMemo(() => months.filter(([k]) => isPastMonth(k)).length, [months, isPastMonth]);
  const visibleMonths = useMemo(() => months.filter(([k]) => showPast || !isPastMonth(k)), [months, showPast, isPastMonth]);

  // ═══ ΕΚΑΤΟΝ ΕΙΚΟΣΙ ΔΥΟ ΣΤΑΣΕΙΣ TAB ΓΙΑ ΝΑ ΠΕΡΑΣΕΙΣ ΤΟ ΗΜΕΡΟΛΟΓΙΟ ═══════════
  // ΜΕΤΡΗΜΕΝΟ ΣΤΑ 1280: η καρτέλα έχει 148 στάσεις πληκτρολογίου συνολικά και
  // οι 122 είναι κελιά ημέρας. Είναι το ίδιο ελάττωμα με το ημερολόγιο
  // γεγονότων, τέσσερις φορές μεγαλύτερο — εδώ φαίνονται τέσσερις μήνες μαζί.
  //
  // Ιδια λύση, γιατί είναι το ίδιο πρόβλημα: μία στάση ανά μήνα · μέσα του
  // κινείσαι με βελάκια. Η μετακίνηση ΔΕΝ σταματά στο τέλος του μήνα: δεξιά
  // από τις 31 Ιανουαρίου βρίσκεται η 1η Φεβρουαρίου, γιατί ο επόμενος μήνας
  // είναι ήδη στην οθόνη — η αναζήτηση γίνεται σε ΟΛΟ το ημερολόγιο, όχι μέσα
  // στο πλαίσιο ενός μήνα.
  const [focusDate, setFocusDate] = useState('');
  const dayShift = (from: string, days: number) => {
    const d = new Date(from + 'T00:00:00');
    d.setDate(d.getDate() + days);
    const p2 = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  };
  // Το κελί βρίσκεται από το DOM μέσα σε χειριστή πλήκτρου, ποτέ στο render:
  // ένα μητρώο από ref γεμισμένο μέσα στο δέντρο απόδοσης είναι πρόσβαση σε ref
  // την ώρα του render, που ο κανόνας `react-hooks/refs` κόβει — σωστά.
  const focusDay = (next: string) => {
    const el = document.querySelector<HTMLElement>(`[data-price-date="${next}"]`);
    if (!el) return;
    setFocusDate(next);
    el.focus();
  };
  const dayKeys = (e: React.KeyboardEvent, date: string) => {
    const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    if (step != null) { e.preventDefault(); focusDay(dayShift(date, step)); return; }
    // Δευτέρα πρώτη, όπως το πλέγμα: 0 η Δευτέρα, 6 η Κυριακή.
    const wd = (new Date(date + 'T00:00:00').getDay() + 6) % 7;
    if (e.key === 'Home') { e.preventDefault(); focusDay(dayShift(date, -wd)); }
    else if (e.key === 'End') { e.preventDefault(); focusDay(dayShift(date, 6 - wd)); }
  };

  // Σταθερός τίτλος ανά κενό, για ταύτιση της εγγραφής στο Ημερολόγιο.
  const gapTitle = (g: Gap) => `Γέμισε κενές μέρες ${fd(g.start)} - ${fd(g.end)}`;

  // Ενέργεια toggle: προσθήκη υπενθύμισης στο Ημερολόγιο ή αφαίρεσή της αν υπάρχει.
  const toggleGap = async (g: Gap) => {
    const title = gapTitle(g);
    if (gapTitles.has(title)) {
      const { error } = await calendar.clearSource(supabase, { propertyId, userId }, { source: 'pricing_gap', title });
      if (error) { notifyError((R && X ? X.failed(R.theReminderWasnT, error) : failed('Η υπενθύμιση δεν αφαιρέθηκε από το ημερολόγιο', error))); return; }
      setGapTitles(prev => { const n = new Set(prev); n.delete(title); return n; });
      notify((R ? R.removedFromTheCalendar : 'Αφαιρέθηκε από το Ημερολόγιο'));
      return;
    }
    const rd = (() => { const wanted = addDaysIso(g.start, -5); return wanted < todayIso() ? todayIso() : wanted; })();
    const { error } = await calendar.insert(supabase, [calendar.row({ propertyId, userId }, 'pricing_gap', {
      title, category: 'reminder', event_date: rd, priority: g.soon ? 'high' : 'medium',
      notes: `${g.nights} κενές νύχτες. Προτεινόμενη τιμή πλήρωσης ${fe(g.fillPrice)}/νύχτα${minStay > 1 ? `, ελάχιστη διαμονή ${minStay} νύχτες` : ''}.`,
    })]);
    if (error) { notifyError((R && X ? X.failed(R.theReminderWasnT2, error) : failed('Η υπενθύμιση δεν μπήκε στο ημερολόγιο', error))); return; }
    setGapTitles(prev => new Set(prev).add(title));
    notifyOk((R ? R.addedToTheCalendar : 'Προστέθηκε στο Ημερολόγιο'));
  };
  // Ενέργεια: αντιγραφή κειμένου προσφοράς last minute.
  // Το «αντιγράφηκε» ΜΕΤΑ την αντιγραφή: το `writeText` είναι υπόσχεση και ο
  // φυλλομετρητής μπορεί να την αρνηθεί (χωρίς άδεια, χωρίς εστίαση, http).
  // Το κείμενο γράφει την ημέρα αναχώρησης: «30/12 – 31/12 (2 νύχτες)» διαβάζεται ως μία.
  const gapOut = (g: Gap) => addDaysIso(g.end, 1);
  const copyOffer = async (g: Gap) => {
    const txt = (R ? R.offerText(fd(g.start), fd(gapOut(g)), g.nights, fe(g.fillPrice), minStay) : `Τελευταία διαθεσιμότητα ${fd(g.start)} – ${fd(gapOut(g))} (${g.nights} ${g.nights === 1 ? 'νύχτα' : 'νύχτες'}) σε ειδική τιμή ${fe(g.fillPrice)} ανά νύχτα${minStay > 1 ? `, ελάχιστη διαμονή ${minStay} νύχτες` : ''}. Κλείσε τώρα, οι ημερομηνίες είναι περιορισμένες.`);
    try { await navigator.clipboard.writeText(txt); }
    catch { notifyError((R ? R.theTextWasnT : 'Το κείμενο δεν αντιγράφηκε. Ο φυλλομετρητής δεν έδωσε πρόσβαση στο πρόχειρο.')); return; }
    notifyOk((R ? R.offerTextCopied : 'Το κείμενο προσφοράς αντιγράφηκε'));
  };

  // Εξαγωγή επαγγελματικού .xlsx (Σύνοψη + Ημερήσιες τιμές + Ανά μήνα).
  const exportXlsx = () => {
    exportPricingWorkbook({
      propName: propertyName || 'Ακίνητο',
      year: pyear,
      settings: { base, min, max, weekendPremiumPct: wknd, minStay },
      summary: sum,
      occupancy: occMeasure && measuredOcc != null ? { pct: measuredOcc, nights: occMeasure.booked } : null,
      realizedAdr: adr,
      rows: rows.map(r => ({ date: r.date, dow: r.dow, season: r.season, isWeekend: r.isWeekend, holidayName: r.holidayName, price: r.price, booked: r.booked })),
    });
  };

  // Οποιος γράφει σε πεδίο κρατά τις ρυθμίσεις ανοιχτές, ακόμη κι όταν η τιμή πάψει να είναι μηδέν.
  const mark = (fn: (v: number) => void) => (v: number) => { setTouched(true); setSettingsOpen(o => o ?? true); fn(v); };


  // ── Η γραμμή που κανείς δεν επινοεί ────────────────────────────────────────
  // Ο οικοδεσπότης βλέπει «85€/νύχτα» και νομίζει ότι εισπράττει 85 και δηλώνει
  // 85. Κανένα από τα δύο. Το τέλος ανθεκτικότητας ΔΕΝ είναι έσοδό του (το κρατά
  // για το κράτος) και η προμήθεια είναι ΔΑΠΑΝΗ που δεν μειώνει το δηλωτέο έσοδο.
  // Τίποτα εδώ δεν είναι επινοημένο: το τέλος από τους συντελεστές της ΑΑΔΕ, η
  // προμήθεια ΜΟΝΟ από το πραγματικό ιστορικό του — αλλιώς λέμε ότι δεν την ξέρουμε.
  // ── ΠΟΤΕ ΑΛΛΑΖΕΙ ΤΟ ΤΕΛΟΣ ΜΕΣΑ ΣΕ ΕΝΑ ΔΙΑΣΤΗΜΑ ────────────────────────────
  // Το ΤΑΚΚ έχει δύο συντελεστές, με σύνορο την 1η Απριλίου και την 1η
  // Νοεμβρίου. Η γραμμή του κενού υπολόγιζε το τέλος ΜΟΝΟ από την ημερομηνία
  // έναρξης και το τύπωνε σαν να ισχύει για όλο το διάστημα: ένα κενό «24 Σεπ
  // έως 31 Δεκ» έγραφε 8,00€ για ενενήντα εννέα νύχτες, ενώ οι εξήντα ένα από
  // αυτές πληρώνουν 2,00€. Το «μένει σε εσένα» της γραμμής ήταν αντίστοιχα
  // λάθος προς τα κάτω. Οταν το διάστημα περνά το σύνορο, το λέμε και δίνουμε
  // την ημερομηνία — δεν διαλέγουμε σιωπηλά τη μία από τις δύο τιμές.
  const levyChange = (start: string, end?: string) => {
    if (!end) return null;
    const y0 = Number(start.slice(0, 4)), m0 = Number(start.slice(5, 7)) - 1;
    const y1 = Number(end.slice(0, 4)), m1 = Number(end.slice(5, 7)) - 1;
    const high = (m: number) => m >= 3 && m <= 9;
    const from = high(m0);
    for (let y = y0, m = m0; y < y1 || (y === y1 && m <= m1); m === 11 ? (m = 0, y++) : m++) {
      if (high(m) !== from) return { date: `${String(y)}-${String(m + 1).padStart(2, '0')}-01`, toHigh: !from };
    }
    return null;
  };

  /* ── Η ΑΦΑΙΡΕΣΗ ΤΗΣ ΝΥΧΤΑΣ, ΜΕ ΤΟ ΙΔΙΟ ΙΔΙΩΜΑ ΤΗΣ ΧΡΟΝΙΑΣ ────────────────
     ΔΥΟ ΙΔΙΩΜΑΤΑ ΓΙΑ ΤΗΝ ΙΔΙΑ ΠΡΑΞΗ, ΣΤΗΝ ΙΔΙΑ ΟΘΟΝΗ. Λίγο πιο κάτω, η κάρτα
     «Τι μένει σε εσένα» γράφει την ίδια ακριβώς αφαίρεση σε στήλη: ετικέτα
     αριστερά, ποσό δεξιά, οι εκροές με εσοχή και πρόσημο, το αποτέλεσμα κάτω
     από γραμμή. Εδώ η ίδια πράξη ήταν τρεχούμενη πρόταση με πέντε ποσά χωρισμένα
     με τελείες. Το ίδιο πράγμα, δύο φορές σχεδιασμένο.

     ΚΑΙ ΤΟ ΠΡΩΤΟ ΑΠΟ ΤΑ ΠΕΝΤΕ ΠΟΣΑ ΛΕΓΟΤΑΝ ΗΔΗ ΑΠΟ ΠΑΝΩ. Η «Τιμή στον επισκέπτη»
     είναι ΑΥΤΟΥΣΙΑ η τιμή που δίνει ο καλών: στην κάρτα του κενού γράφεται τρεις
     γραμμές πιο πάνω ως «πρόταση πλήρωσης» και στη λεπτομέρεια ημέρας ως
     «Προτεινόμενη τιμή», με έντονα και σε χρώμα τόνου. Μετρημένο στον πάγκο:
     «120,00€» δύο φορές στην ίδια κάρτα.

     Μένει η αφαίρεση και μόνο: τι φεύγει και τι απομένει, δύο φορές. */
  /* ΚΑΙ ΣΤΗΝ ΚΑΡΤΑ ΤΟΥ ΚΕΝΟΥ Η ΤΙΜΗ ΑΝΟΙΓΕΙ ΤΗ ΣΤΗΛΗ (έλεγχος στοίχισης, 11/12/2026).
     Η προτεινόμενη τιμή καθόταν στο τέλος της πρότασης με τις νύχτες και την
     εποχή, όπου η αναδίπλωση την άφηνε όπου έπεφτε: στα 390 τελείωνε 21
     εικονοστοιχεία πριν από τα ποσά της στήλης από κάτω της. Τώρα είναι η
     πρώτη γραμμή της ίδιας στήλης και η πρόταση λέει μόνο νύχτες και εποχή.
     Στη λεπτομέρεια ημέρας η τιμή γράφεται ήδη από πάνω, οπότε εκεί δεν μπαίνει. */
  const priceLine = (date: string, price: number, end?: string) => {
    const b = guestPriceBreakdown(date, price, { sqm: propertySqm ?? null, isHouse, platformFeeRate: feeRate });
    const change = levyChange(date, end);
    const after = change ? guestPriceBreakdown(change.date, price, { sqm: propertySqm ?? null, isHouse, platformFeeRate: feeRate }) : null;
    const steps: MoneyStep[] = [
      { key: 'levy', label: (R ? R.climateResilienceLevy : 'Τέλος ανθεκτικότητας'), amount: b.climateLevy, kind: 'out' },
      { key: 'gross', label: (R ? R.declarableGross : 'Δηλωτέο ακαθάριστο'), amount: b.declarableGross, kind: 'total' },
    ];
    if (b.platformFee != null) steps.push({ key: 'fee', label: (R ? R.platformCommission : 'Προμήθεια πλατφόρμας'), amount: b.platformFee, kind: 'out' });
    if (b.payout != null) steps.push({ key: 'payout', label: (R ? R.leftForYou : 'Μένει σε εσένα'), amount: b.payout, kind: 'total' });
    return (
      // ΩΣ 420 ΠΛΑΤΟΣ (σχέδιο 5): στα 1.280 η ετικέτα και το ποσό απείχαν 1.400
      // εικονοστοιχεία και το μάτι έχανε τη γραμμή. Η πράξη διαβάζεται σαν απόδειξη.
      <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', maxWidth: 420 }}>
        <MoneySteps steps={steps} scale="note" />
        {change && after && (
          <div style={{ marginTop: 6, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', lineHeight: 1.6, fontFamily: T.font.sans }}>
            {R ? R.from : 'Από '}{fd(change.date)}{R ? R.theLevyBecomes : ' το τέλος γίνεται '}<strong style={{ fontFamily: T.font.num }}>{fe(after.climateLevy)}</strong>
            {after.payout != null && <>{R ? R.andYouKeep : ' και μένουν '}<strong style={{ fontFamily: T.font.num }}>{fe(after.payout)}</strong></>}.
          </div>
        )}
      </div>
    );
  };

  // ── Η ΑΝΑΤΟΜΙΑ ΤΗΣ ΤΙΜΗΣ ΕΞΗΓΕΙΤΑΙ ΜΙΑ ΦΟΡΑ ─────────────────────────────
  // Η ίδια εξήγηση καθόταν ΜΕΣΑ σε κάθε γραμμή κενού. Με οκτώ κενά, ο χρήστης
  // διάβαζε οκτώ φορές τις ίδιες δύο προτάσεις — και στην ένατη, στη λεπτομέρεια
  // ημέρας, άλλη μία. Δεν είναι πληροφορία που αλλάζει ανά γραμμή: το ότι το
  // τέλος ανήκει στο κράτος και ότι η προμήθεια είναι δαπάνη ισχύει για όλη την
  // καρτέλα. Λέγεται μία φορά, εκεί που πρωτοεμφανίζεται η ανάλυση.
  // ΠΙΣΩ ΑΠΟ ⓘ (αξιολόγηση σχεδίασης 3): ήταν υποσημείωση κάτω από τα κενά.
  const priceAnatomy = (R ? R.theClimateResilienceLevy : 'Το τέλος ανθεκτικότητας εισπράττεται για το κράτος και δεν είναι έσοδό σου. ')
    + (feeRate != null && feeRate > 0
      ? (R ? R.theCommissionFromYour(fp(feeRate * 100)) : `Η προμήθεια (${fp(feeRate * 100)}, από τις δικές σου καταγεγραμμένες διαμονές) είναι δαπάνη και δεν μειώνει το δηλωτέο έσοδο.`)
      : (R ? R.noRecordedStayShows : 'Η προμήθεια της πλατφόρμας δεν φαίνεται σε καμία καταγεγραμμένη διαμονή, οπότε δεν μπαίνει στον υπολογισμό.'));
  // Η βάση του φόρου της χρονιάς, πίσω από το ⓘ του «Τι μένει σε εσένα». Ηταν
  // υποσημείωση κάτω από τη στήλη, με τα ποσοστά από τον κώδικα όπως και τώρα.
  // Ο φόρος λείπει από τη στήλη όταν το εισόδημα είναι επιχειρηματικό· το γιατί γράφεται ορατό.
  const taxLeftOut = taxSummary.businessIncome && profileType !== 'professional';
  const SB = R ? R.strBusiness : STR_BUSINESS_LABELS;
  const strBusinessNote = SB.why({ company: !isIndividualTaxpayer(profileType, legalForm) });
  const taxBasisNote = taxLeftOut ? strBusinessNote : (tax.onGross
    ? (R ? R.taxIsCalculatedOn(TAX_BASE_PCT, DEDUCTION_PCT) : `Ο φόρος υπολογίζεται στο ${TAX_BASE_PCT} των ακαθάριστων (τεκμαρτή έκπτωση ${DEDUCTION_PCT}) με την κλίμακα ενοικίων, όχι στο υπόλοιπο μετά τα έξοδα.`)
    : (R ? R.taxIsCalculatedOn2 : 'Ο φόρος υπολογίζεται στα καθαρά κέρδη, μετά τα έξοδα.'))
    + (R ? R.enfiaAndLoanInstalments(SH ? SH.nav.accounting : navLabel('accounting')) : ` Δεν περιλαμβάνονται ο ΕΝΦΙΑ και οι δόσεις δανείου: τα αφαιρεί η Κατάσταση αποτελεσμάτων στη ${navLabel('accounting')}.`);

  return (
    <div style={{ fontFamily: T.font.sans, color: 'var(--text-primary)' }}>
      {/* ═══ Η ΓΡΑΜΜΗ ΤΟΥ ΑΜΑ ΑΠΟΔΙΔΟΤΑΝ ΔΥΟ ΦΟΡΕΣ ΚΑΙ ΕΡΙΧΝΕ ΤΗΝ ΚΑΡΤΕΛΑ ═══
          Στεκόταν εδώ ΚΑΙ στην καρτέλα «Πελάτης» που φιλοξενεί αυτή την οθόνη.
          Δεν ήταν μόνο διπλοτυπία: και τα δύο αντίγραφα άνοιγαν κανάλι realtime
          με το ΙΔΙΟ όνομα, `ama-strip-<χρήστης><ακίνητο>`. Ο πελάτης της Supabase
          επιστρέφει το ΥΠΑΡΧΟΝ κανάλι για ίδιο όνομα, οπότε το δεύτερο αντίγραφο
          καλούσε `.on()` πάνω σε κανάλι που είχε ήδη κάνει `subscribe()` — και
          αυτό πετά εξαίρεση. Ολόκληρη η καρτέλα έδειχνε «Αυτή η ενότητα δεν
          φόρτωσε». Το ίδιο πράγμα σε δύο σημεία δεν ήταν αισθητικό πρόβλημα εδώ:
          ήταν το σφάλμα. */}

      {/* ΤΟ ΟΝΟΜΑ ΤΗΣ ΚΑΡΤΕΛΑΣ, ΟΧΙ ΤΟ CHIP ΑΠΟ ΠΑΝΩ (απόφαση ιδιοκτήτη, 23/11/2026).
          Ο τίτλος «Βραχυχρόνια μίσθωση» ήταν ίδιος με το chip κατάστασης της
          μπάρας. Η καρτέλα λέγεται «Τιμές», από την ίδια πηγή με το μενού. */}
      <PageTitle title={SH ? SH.nav.pricing : navLabel('pricing')} titleHint={R ? R.suggestedPricePerNight : 'Προτεινόμενη τιμή ανά νύχτα από τα δικά σου δεδομένα και την ελληνική εποχικότητα. Οι τιμές είναι προτάσεις, τις εφαρμόζεις εσύ στα κανάλια.'}
        right={rows.length > 0 ? (
          // ΤΟ ΔΕΥΤΕΡΕΥΟΝ ΔΕΝ ΕΙΝΑΙ ΤΟ ΠΡΩΤΟ ΧΕΙΡΙΣΤΗΡΙΟ ΤΗΣ ΣΕΛΙΔΑΣ (αξιολόγηση
          // σχεδίασης 3). Η «Εξαγωγή Excel» καθόταν κάτω από τον τίτλο πριν από
          // κάθε πεδίο τιμής. Μένει ένα πάτημα μακριά, στο «⋯».
          <ActionMenu iconOnly label={R ? R.more : 'Περισσότερα'} items={[{ key: 'xlsx', label: (R ? R.exportToExcelIn : 'Εξαγωγή σε Excel'), onClick: exportXlsx }]} />
        ) : undefined} />

      {/* ═══ ΟΙ ΡΥΘΜΙΣΕΙΣ ΤΙΜΗΣ ΔΙΠΛΩΜΕΝΕΣ, Η ΑΠΑΝΤΗΣΗ ΠΡΩΤΗ (αξιολόγηση σχεδίασης 3) ═══
          Πέντε πεδία, επιλογή έτους, βαθμονόμηση, πλαίσιο, δείκτες και ανάλυση
          καθαρού κάθονταν πάνω από τις «Κενές νύχτες», που είναι ο λόγος που
          ανοίγει κανείς την καρτέλα: στα 390 η πρώτη κενή περίοδος έβγαινε μετά
          από τρεις οθόνες. Τώρα οι ρυθμίσεις είναι μία γραμμή με τη βασική τιμή
          και τα όρια, κλειστή όταν υπάρχει αποθηκευμένη τιμή. Χωρίς τιμή είναι
          ανοιχτή, γιατί τότε τα πεδία ΕΙΝΑΙ η πρώτη κίνηση. */}
      <div className="card" style={{ marginBottom: T.sp.lg }}>
        <div className="po-disclosure" {...pressable(() => setSettingsOpen(!settingsShown))} aria-expanded={settingsShown}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-secondary)' }}>{R ? R.priceSettings : 'Ρυθμίσεις τιμών'}</div>
            {!settingsShown && base > 0 && (
              <div className="po-subline" style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontVariantNumeric: 'tabular-nums' }}>
                {fe(base)}{R ? R.perNight : ' ανά νύχτα · '}{fe(min)}{R ? R.to : ' έως '}{fe(max)}
              </div>
            )}
          </div>
          <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, transform: settingsShown ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}><path d="m6 9 6 6 6-6" /></svg>
        </div>
        {settingsShown && (
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
          <div {...fieldRow(150, 14, { margin: '18px 0 6px' })}>
            <NumberInput label={R ? R.basePricePerNight : 'Βασική τιμή ανά νύχτα'} value={base ? String(base) : ''} onChange={v => mark(setBase)(Number(v) || 0)} suffix="€" />
            <NumberInput label={R ? R.minimum : 'Κατώτατο όριο'} value={min ? String(min) : ''} onChange={v => mark(setMin)(Number(v) || 0)} suffix="€" />
            <NumberInput label={R ? R.maximum : 'Ανώτατο όριο'} value={max ? String(max) : ''} onChange={v => mark(setMax)(Number(v) || 0)} suffix="€" />
            {/* Το 18 δεν το έγραψε ο χρήστης: είναι η αφετηρία της μηχανής και το
                πεδίο το παρουσίαζε σαν δική του καταχώρηση. Λέγεται ρητά. */}
            <NumberInput label={R ? R.weekendPremium : 'Προσαύξηση σαββατοκύριακου'} labelInfo={R ? R.howMuchMoreFriday : 'Πόσο ακριβότερη είναι η Παρασκευή και το Σάββατο από τις καθημερινές. Ξεκινά από την αφετηρία της εφαρμογής· άλλαξέ την και οι προτάσεις προσαρμόζονται.'} value={String(wknd)} onChange={v => mark(setWknd)(Number(v) || 0)} suffix="%" />
            {/* «1 ΝΥΧΤΕΣ» ΔΕΝ ΕΙΝΑΙ ΕΛΛΗΝΙΚΑ. Η μονάδα ήταν καρφωμένη στον πληθυντικό
                και η προεπιλογή του πεδίου είναι ένα, δηλαδή η πιο συχνή τιμή του
                έγραφε λάθος. Η μονάδα ακολουθεί τον αριθμό, όπως κάθε άλλη
                μονάδα της εφαρμογής. */}
            <NumberInput label={R ? R.minimumStay : 'Ελάχιστη διαμονή'} value={String(minStay)} onChange={v => mark(setMinStay)(Math.max(1, Number(v) || 1))} suffix={minStay === 1 ? (R ? R.night : 'νύχτα') : (R ? R.nights : 'νύχτες')} />
          </div>
          {badBounds && <p role="alert" style={{ fontSize: 'var(--fs-note)', color: 'var(--negative)', margin: '0 0 6px' }}>{R ? R.maxBelowMin : BOUNDS_CONFLICT}</p>}
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', marginBottom: 16, minHeight: 16 }}>
            {adr > 0 && <>{R ? R.averageActualPriceAdr : 'Μέση πραγματική τιμή (ADR): '}<strong style={{ color: 'var(--text-secondary)', fontFamily: T.font.num }}>{fe(adr)}</strong>{R ? R.nightFrom : '/νύχτα από '}{stays.length}{R ? R.stays : ' διαμονές. '}</>}
            {saveNote && <span style={{ color: 'var(--text-secondary)' }}>{saveNote}</span>}
          </div>
          {/* Βαθμονόμηση βάσης από τον ανταγωνισμό (προαιρετικό, τοπικό) */}
          {(() => {
            const compNums = comps.map(c => parseFloat(c)).filter(n => !isNaN(n) && n > 0).sort((a, b) => a - b);
            const median = compNums.length ? (compNums.length % 2 ? compNums[(compNums.length - 1) / 2] : Math.round((compNums[compNums.length / 2 - 1] + compNums[compNums.length / 2]) / 2)) : 0;
            const compBase = median ? Math.max(5, Math.round((median * 0.9) / 5) * 5) : 0;
            const setComp = (i: number, v: string) => setComps(prev => { const n = [...prev]; n[i] = v; return n; });
            return (
              <div style={{ marginTop: 8 }}>
                <div className="po-disclosure" {...pressable(() => setCompsOpen(o => !o))}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 600, lineHeight: 1.3, color: 'var(--text-secondary)' }}>{R ? R.calibrateFromCompetitors : 'Βαθμονόμηση από τον ανταγωνισμό'}</div>
                    <div className="po-subline" style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)' }}>{R ? R.enterTheNightlyPrices : 'Βάλε τις τιμές ανά νύχτα παρόμοιων ακινήτων της περιοχής για να δεις μια προτεινόμενη βάση.'}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    {median > 0 && <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--accent)', fontFamily: T.font.num }}>{R ? R.median : 'διάμεση '}{fe(median)}</span>}
                    <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: compsOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}><path d="m6 9 6 6 6-6" /></svg>
                  </div>
                </div>
                {compsOpen && (
                  <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
                    <div style={{ ...formGrid(130, 190), gap: 10, marginBottom: 12 }}>
                      {[0, 1, 2, 3].map(i => (
                        <NumberInput key={i} label={(R ? R.competitor(i + 1) : `Ανταγωνιστής ${i + 1}`)} value={comps[i] || ''} onChange={v => setComp(i, v)} suffix="€" placeholder="" />
                      ))}
                    </div>
                    {compBase > 0 ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.inner, padding: '12px 14px' }}>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: T.font.sans }}>
                          {R ? R.suggestedBase : 'Προτεινόμενη βάση '}<strong style={{ color: 'var(--text-primary)', fontFamily: T.font.num }}>{fe(compBase)}</strong>{R ? R.night2 : '/νύχτα'}<span style={{ color: 'var(--text-tertiary)' }}>{R ? R.aLittleBelowThe : ' (διάμεση − 10%, αφού η βάση αφορά καθημερινή εκτός αιχμής· η εποχή/ΣΚ προστίθενται από πάνω)'}</span>
                        </div>
                        <Btn variant="secondary" onClick={() => { mark(setBase)(compBase); const g = suggestGuardrails(compBase); mark(setMin)(g.min); mark(setMax)(g.max); }}>{R ? R.useThisBase : 'Χρησιμοποίησε αυτή τη βάση'}</Btn>
                      </div>
                    ) : (
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans }}>{R ? R.addCompetitorPricesFor : 'Πρόσθεσε 1 έως 4 τιμές ανταγωνιστών (π.χ. από Airbnb/Booking για παρόμοια ακίνητα) για να δεις προτεινόμενη βάση. Αποθηκεύεται τοπικά στη συσκευή.'}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
          </div>
        )}
      </div>
      {/* Η άρνηση λέγεται ΠΑΝΤΑ ακόμη και με κλειστές ρυθμίσεις: σιωπηλή αποθήκευση που
          δεν γίνεται είναι χειρότερη από αποτυχία που φαίνεται. */}
      {unread && <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--warning)', marginBottom: 16 }}>{R ? R.theSavedPricesCouldn : 'Οι αποθηκευμένες τιμές δεν διαβάστηκαν, οπότε η αυτόματη αποθήκευση είναι κλειστή για να μη σβηστούν. Ανανέωσε τη σελίδα.'}</div>}

      {loading ? (
        // Σκελετός αντί για «Φόρτωση…»: το σχήμα του αποτελέσματος είναι γνωστό
        // (μετρικές + πίνακας ημερήσιων τιμών), άρα η σελίδα δεν αναπηδά όταν έρθουν τα δεδομένα.
        <><SkeletonKPIs n={4} /><Skeleton h={260} r={14} /></>
      ) : base <= 0 ? (
        <EmptyState
          icon={<Tag size={20} />}
          title={R ? R.noBasePriceYet : 'Καμία βασική τιμή ακόμη'}
          /* Η υπόδειξη έστελνε σε «εισαγωγή iCal». Το χειριστήριο λέγεται
             «Σύνδεση ημερολογίου» και ζει στους Επισκέπτες — και το «Όρισε τιμή
             ανά νύχτα» δεν έλεγε ΠΟΥ, ενώ το πεδίο είναι δύο εκατοστά πιο πάνω. */
          /* Οι «Επισκέπτες» προτείνονται μόνο σε όποιον τους φτάνει. Στον
             ιδιώτη ήταν λουκέτο που δεν ανοίγει με κανένα πακέτο του. */
          hint={guestsReachable
            ? (R ? R.fillInBasePrice(SH ? SH.nav.clients : navLabel('clients')) : `Συμπλήρωσε τη «Βασική τιμή ανά νύχτα» πιο πάνω. Εναλλακτικά καταχώρησε διαμονές στους ${navLabel('clients')}, χειροκίνητα ή με τη «Σύνδεση ημερολογίου» και η τιμή θα υπολογιστεί από το ιστορικό.`)
            : (R ? R.fillInBasePrice2 : 'Συμπλήρωσε τη «Βασική τιμή ανά νύχτα» πιο πάνω. Από αυτή βγαίνουν οι τιμές κάθε ημέρας.')}
        />
      ) : (
        <>
          {/* Κενές νύχτες για κράτηση. «Πλήρωση» δίπλα στο «Δηλωτέο ακαθάριστο»
              διαβαζόταν ως «πληρωμή». */}
          {gaps.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <SecHdr label={R ? R.emptyNightsToBook : 'Κενές νύχτες για κράτηση'} info={<InfoHint label={R ? R.whatSLeftOf : 'Τι μένει από την τιμή'}>{priceAnatomy}</InfoHint>} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {gaps.slice(0, 8).map((g, i) => (
                  // ΕΠΙΠΕΔΗ ΚΑΡΤΑ, ΗΣΥΧΑ ΚΟΥΜΠΙΑ (σχέδιο 5). Οκτώ κάρτες με ανταύγεια,
                  // σκιά, δύο πλαισιωμένα κουμπιά και δύο σήματα-πιλούλες η καθεμία:
                  // δεκαέξι κουμπιά με περίγραμμα σε μία λίστα. Η τιμή και ό,τι μένει
                  // είναι το περιεχόμενο· οι ενέργειες ακολουθούν χωρίς κουτί.
                  <div key={i} className="po-fig-card" tabIndex={0} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: T.radius.card, padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span style={{ whiteSpace: 'nowrap' }}>{fd(g.start)}{'\u2013'}{fd(gapOut(g))}</span>
                          {g.hard && <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--text-tertiary)' }}>{R ? R.hardGap : 'δύσκολο κενό'}</span>}
                          {g.soon && <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 500, color: 'var(--text-tertiary)' }}>{R ? R.soon : 'άμεσα'}</span>}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4 }}>{g.nights} {g.nights === 1 ? (R ? R.night : 'νύχτα') : (R ? R.nights : 'νύχτες')} · {seasonPhrase(g.season)}</div>
                      </div>
                      {/* ΤΑ ΔΥΟ ΚΟΥΜΠΙΑ ΤΥΛΙΓΟΝΤΑΙ ΜΕΤΑΞΥ ΤΟΥΣ. Με `flexShrink: 0`
                          και χωρίς άδεια αναδίπλωσης, το ζευγάρι ήταν ένα
                          αδιαίρετο κομμάτι 317 εικονοστοιχείων: μετρημένο σε
                          Galaxy A, 360×800, η κάρτα δίνει 306 και το «Υπενθύμιση»
                          έβγαινε έντεκα έξω από τη δεξιά της άκρη. Ο γονέας
                          τυλίγει ήδη, αλλά έριχνε ολόκληρο το ζευγάρι σε δική
                          του σειρά, όπου πάλι δεν χωρούσε. */}
                      {/* ΣΥΝΔΕΣΜΟΙ ΣΤΗΝ ΑΡΙΣΤΕΡΗ ΑΚΡΗ (αισθητική 95, 21/12/2026). Ως
                          ghost κουμπιά τα δύο λεκτικά αιωρούνταν 18 μέσα από την
                          άκρη της κάρτας, χωρίς ένδειξη ότι πατιούνται. */}
                      <div style={{ display: 'flex', columnGap: 14, rowGap: 0, flexWrap: 'wrap' }}>
                        <LinkBtn onClick={() => { void copyOffer(g) }}>{R ? R.copyOffer : 'Αντιγραφή προσφοράς'}</LinkBtn>
                        <LinkBtn onClick={() => toggleGap(g)}>{gapTitles.has(gapTitle(g)) ? (R ? R.addedToTheCalendar : 'Προστέθηκε στο Ημερολόγιο') : (R ? R.reminder : 'Υπενθύμιση')}</LinkBtn>
                      </div>
                    </div>
                    {/* Και εδώ, όχι μόνο στη λεπτομέρεια ημέρας: η τιμή προσφοράς
                        είναι ακριβώς η στιγμή που ο χρήστης υπολογίζει «τι βγάζω». */}
                    {/* ΜΙΑ ΓΡΑΜΜΗ, Η ΠΡΑΞΗ ΑΠΟ ΚΑΤΩ (29/12/2026): πέντε γραμμές ανά κενό έσπρωχναν
                        το ημερολόγιο τιμών δύο οθόνες κάτω. Φαίνεται η τιμή· η πράξη ανοίγει. */}
                    <Disclosure lazy className="po-disc-flat" summary={R ? `${R.suggestedPrice3}${R.night2}` : 'Προτεινόμενη τιμή/νύχτα'} meta={fe(g.fillPrice)} style={{ marginTop: 8 }}>
                      {priceLine(g.start, g.fillPrice, g.end)}
                    </Disclosure>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Ημερολόγιο-heatmap */}
          <div style={{ marginTop: 24 }}>
            {/* «Σκούρη» ίσχυε μόνο στο φωτεινό θέμα· στο σκοτεινό η ακριβότερη
                ημέρα είναι η πιο φωτεινή. Η ένταση ισχύει και στα δύο. */}
            <SecHdr label={R ? R.priceCalendar : 'Ημερολόγιο τιμών'} info={<InfoHint label={R ? R.howToReadIt : 'Πώς διαβάζεται'}>{R ? R.calNote : PRICE_CAL_NOTE}</InfoHint>}
              right={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'stretch' }}>
                {pastCount > 0 && <Btn variant="secondary" size="lg" onClick={() => setShowPast(v => !v)}>{showPast ? (R ? R.hidePreviousMonths : 'Κρύψε προηγούμενους μήνες') : (R ? R.showPreviousMonths(pastCount) : `Δείξε προηγούμενους μήνες (${pastCount})`)}</Btn>}
                <Segmented label={R ? R.year : 'Έτος'} value={String(pyear)} onChange={v => setPyear(Number(v))}
                        options={[nowYear, nowYear + 1].map(y => ({ value: String(y), label: String(y) }))} />
              </div>} />
            {/* Το γέμισμα και το κενό ζουν στην κλάση, ώστε η στενή οθόνη να τα αλλάζει.
                Το globals.css γράφει ήδη γέμισμα 10 με `!important` ως τα 560 (για
                τα κελιά της αφής)· στη στενότερη οθόνη το 6 πρέπει να το ξεπεράσει,
                γι' αυτό και εδώ `!important`, με μεγαλύτερη εξειδίκευση. */}
            <style>{`
              .cal-month { padding: ${CAL_PAD}px; }
              .cal-month-grid { gap: ${CAL_GAP}px; }
              @media (max-width: ${CAL_NARROW_MAX}px) {
                div.cal-month { padding: ${CAL_PAD_NARROW}px !important; }
                .cal-month-grid { gap: ${CAL_GAP_NARROW}px; }
              }
            `}</style>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
              {visibleMonths.map(([key, days]) => {
                const [yy, mm] = key.split('-').map(Number);
                const firstDow = new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay();
                const lead = (firstDow + 6) % 7;
                const byDay = new Map(days.map(d => [Number(d.date.slice(8, 10)), d]));
                // Η ΜΙΑ ΣΤΑΣΗ ΤΟΥ ΜΗΝΑ. Προτεραιότητα στην ημέρα που κρατά ήδη την
                // εστίαση, μετά στην επιλεγμένη· αλλιώς η πρώτη του μήνα. Ο έλεγχος
                // προθέματος κόβει τιμές από άλλον μήνα, ώστε κάθε κάρτα να έχει
                // ΠΑΝΤΑ ακριβώς ένα εστιάσιμο κελί.
                const monthKey = `${yy}-${String(mm).padStart(2, '0')}`;
                const rovingDate = [focusDate, sel?.date].find(k => k?.startsWith(monthKey)) ?? days[0]?.date ?? '';
                const daysInMonth = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
                return (
                  <div key={key} className="cal-month" style={{ flex: `1 1 ${CAL_MONTH_MIN}px`, minWidth: `min(100%, ${CAL_MONTH_MIN}px)`, background: 'var(--surface-raised)', border: '1px solid var(--border-raised)', borderRadius: T.radius.card, boxShadow: 'var(--highlight-inset), var(--elev-1)' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>{R ? R.months[mm - 1] : MONTHS_NOM[mm - 1]} {yy}</div>
                    {/* ═══ ΕΦΤΑ ΙΣΕΣ ΣΤΗΛΕΣ ΚΑΙ ΤΟ `1fr` ΔΕΝ ΤΟ ΕΓΓΥΑΤΑΙ ══════════
                        Το `1fr` σημαίνει `minmax(auto, 1fr)` και το `auto` ως
                        ΕΛΑΧΙΣΤΟ είναι το min-content του κελιού. Το κελί κρατά
                        ποσό τεσσάρων χαρακτήρων («155€»), που δεν σπάει πουθενά:
                        μόλις το ποσό ζητήσει παραπάνω από το μερίδιό του, οι
                        εφτά στήλες φουσκώνουν και το πλέγμα βγαίνει ΕΞΩ από την
                        κάρτα του. Με `overflow: hidden` στο κελί, η τελευταία
                        στήλη —η Κυριακή— κόβεται στη μέση.

                        ΜΕΤΡΗΜΕΝΟ ΣΤΟΝ ΠΑΓΚΟ ΣΤΑ 800: πλέγμα 332 μέσα σε κάρτα
                        334. Δύο εικονοστοιχεία περιθώριο, με τα κελιά ΗΔΗ
                        καρφωμένα στο ελάχιστό τους (44 το καθένα). Αρκεί η
                        κλίμακα κειμένου του περιηγητή να ανέβει ένα σκαλί —
                        ρύθμιση που υπάρχει σε κάθε Android και δεν την ελέγχουμε
                        — για να γίνει το περιθώριο αρνητικό. Ο χρήστης το
                        φωτογράφισε σε Xiaomi Pad 6.

                        Το ίδιο σφάλμα είναι ήδη γραμμένο και διορθωμένο στο
                        `TabCalendar.tsx`, με το ίδιο σχόλιο. Εδώ είχε μείνει. */}
                    <div role="grid" className="cal-month-grid" aria-label={`${R ? R.months[mm - 1] : MONTHS_NOM[mm - 1]} ${yy}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
                      {(R ? R.days : WEEKDAYS_SHORT).map(w => <div key={w} role="columnheader" style={{ textAlign: 'center', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--text-tertiary)', paddingBottom: 4 }}>{w}</div>)}
                      {Array.from({ length: lead }).map((_, i) => <div key={'b' + i} role="gridcell" />)}
                      {Array.from({ length: daysInMonth }).map((_, i) => {
                        const dayNum = i + 1;
                        const d = byDay.get(dayNum);
                        if (!d) return <div key={dayNum} style={{ aspectRatio: '1', borderRadius: T.radius.chip, background: 'var(--bg-base)', opacity: 0.4 }} />;
                        const past = pyear === nowYear && d.date < todayIso();
                        const t = past ? 0 : norm(d.price);
                        const top = !past && t > 0.82 && !d.booked;     // κορυφαία αιχμή: έξτρα έμφαση
                        return (
                          <button key={dayNum} onClick={() => setSel(d)} role="gridcell"
                            data-price-date={d.date}
                            tabIndex={d.date === rovingDate ? 0 : -1}
                            onKeyDown={e => dayKeys(e, d.date)}
                            title={[d.holidayName && showHoliday(d.holidayName), d.booked ? (R ? R.alreadyBooked : 'Ήδη κλεισμένη') : (R ? R.suggestedPrice2(fe(d.price)) : `Προτεινόμενη τιμή ${fe(d.price)}`)].filter(Boolean).join(' · ')}
                            aria-label={(R ? R.dayAria(fd(d.date), d.booked, fe(d.price), d.holidayName ? showHoliday(d.holidayName) : '') : `${fd(d.date)}: ${d.booked ? 'ήδη κλεισμένη' : `προτεινόμενη τιμή ${fe(d.price)}`}${d.holidayName ? `, ${d.holidayName}` : ''}`)}
                            /* ΤΟ `aria-pressed` ΔΕΝ ΥΠΑΡΧΕΙ ΣΕ ΚΕΛΙ ΠΛΕΓΜΑΤΟΣ. Ηταν σωστό όσο
                               το κελί ήταν κουμπί-διακόπτης· μέσα σε `grid` η επιλογή
                               λέγεται `aria-selected` και είναι αυτή που ανακοινώνει ο
                               αναγνώστης μαζί με τη θέση «γραμμή 3, στήλη 5». */
                            aria-selected={sel?.date === d.date} className="cal-day" style={{
                            position: 'relative', aspectRatio: '1', borderRadius: T.radius.chip, cursor: 'pointer', overflow: 'hidden',
                            border: sel?.date === d.date ? '2px solid var(--accent)' : top ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
                            background: d.booked ? 'var(--bg-base)' : 'var(--surface-raised)', padding: 0,
                            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: T.sp.xs,
                            opacity: past ? 0.4 : 1,
                          }}>
                            {/* Το κελί δεν μεγαλώνει πια στην αιχμή: ένα κελί που
                                αλλάζει μέγεθος σπάει το πλέγμα γύρω του και το
                                μάτι το διαβάζει ως σφάλμα. Η αιχμή ξεχωρίζει από
                                το περίγραμμα και το βάρος του αριθμού. */}
                            {!d.booked && !past && <span style={{ position: 'absolute', inset: 0, background: 'var(--accent)', opacity: fillOpacity(t) }} />}
                            {/* ══ Η ΛΕΞΗ ΔΕΝ ΧΩΡΑΕΙ ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΘΕΜΑ ΓΡΑΜΜΑΤΟΣΕΙΡΑΣ ══
                                Το κελί είναι ΤΕΤΡΑΓΩΝΟ (aspectRatio: 1) σε πλέγμα
                                εφτά στηλών: με δύο μήνες δίπλα-δίπλα βγαίνει ~33
                                εικονοστοιχεία πλάτος. Η λέξη «πιασμένη» στα 9px
                                θέλει ~37. Με `overflow: hidden` το αποτέλεσμα ήταν
                                «πιασμέν» και «ιασμένι» — κομμένο ΚΑΙ ΑΠΟ ΤΙΣ ΔΥΟ
                                μεριές, γιατί είναι κεντραρισμένο. Μικρότερα
                                γράμματα δεν το λύνουν· το μετακινούν στην επόμενη
                                στενή οθόνη.
                                Η διαγώνιος διαβάζεται σε κάθε πλάτος, δεν έχει
                                γλώσσα και είναι το σήμα που χρησιμοποιεί κάθε
                                ημερολόγιο κρατήσεων. Το υπόμνημα από κάτω τη λέει
                                με λέξεις μία φορά, αντί για τριάντα.

                                ΥΦΗ ΚΑΙ ΟΧΙ ΜΙΑ ΔΙΑΓΩΝΙΟΣ: μία γραμμή γωνία προς
                                γωνία περνά ΑΚΡΙΒΩΣ πάνω από τον αριθμό της ημέρας
                                και τον κάνει δυσανάγνωστο (δοκιμάστηκε και στα δύο
                                θέματα). Η επαναλαμβανόμενη ράβδωση κάθεται πίσω
                                από τον αριθμό χωρίς να τον κόβει και έχει ένα
                                ακόμη πλεονέκτημα: οι διαδοχικές κλεισμένες νύχτες
                                σχηματίζουν ΕΝΙΑΙΑ ζώνη, δηλαδή η κράτηση φαίνεται
                                ως κράτηση αντί για επτά ξεχωριστά τετράγωνα. */}
                            {d.booked && <span aria-hidden style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(45deg, transparent 0 4px, var(--border-default) 4px 5px)', opacity: 0.75 }} />}
                            <span style={{ position: 'relative', fontSize: 'var(--fs-xs)', fontWeight: 600, color: d.booked ? 'var(--text-tertiary)' : 'var(--text-tertiary)' }}>{dayNum}</span>
                            {/* Κλεισμένη ημέρα: δεν έχει προτεινόμενη τιμή και η
                                παύλα που έμπαινε στη θέση της διαβαζόταν ως
                                «λείπει τιμή» αντί για «είναι πιασμένη». */}
                            {/* ══ ΤΟ ΠΟΣΟ ΓΡΑΦΕΙ ΤΗ ΜΟΝΑΔΑ ΤΟΥ, ΜΕ ΤΟ ΙΔΙΟ ΜΕΓΕΘΟΣ ══
                                ΠΡΩΤΗ ΓΡΑΦΗ ΕΙΧΕ ΣΥΜΒΟΛΟ ΚΑΙ ΤΟ ΕΒΓΑΛΕ, ΓΙΑ ΛΑΘΟΣ
                                ΛΟΓΟ. Το «€» έμπαινε ΜΙΚΡΟΤΕΡΟ από τον αριθμό ώστε
                                να χωρέσει — 9, 8 ή σε στενή οθόνη 7
                                εικονοστοιχεία, όπου παύει να είναι σύμβολο και
                                γίνεται μουτζούρα. Η διόρθωση ήταν να φύγει το
                                σύμβολο· η σωστή διόρθωση ήταν να φύγουν τα ΛΕΠΤΑ.

                                ΤΩΡΑ: `feWhole` δίνει «205€» αντί για «205,00€».
                                ΜΕΤΡΗΜΕΝΟ ΣΕ ΠΕΝΤΕ ΠΛΑΤΗ (320, 375, 768, 1.280,
                                1.440): το στενότερο κελί βγαίνει 39,3 και το
                                «120€» πιάνει 30,6 — μηδέν κομμένα ποσά, με 8,7
                                να περισσεύουν. Η τιμή τεσσάρων ψηφίων θα ήθελε
                                46 και δεν θα χωρούσε· γι' αυτό το κελί έγινε
                                θήκη container και το ποσό αποσύρεται μόνο του
                                κάτω από το κατώφλι, αντί να κοπεί.

                                Το σύμβολο είναι ΙΔΙΟ μέγεθος με τον αριθμό, όπως
                                παντού στο προϊόν — κολλητά πάνω του. Δεν
                                μικραίνει κανένα γράμμα κάτω από το δάπεδο των 11. */}
                            {/* Η ΠΕΡΑΣΜΕΝΗ ΗΜΕΡΑ ΔΕΝ ΕΧΕΙ ΠΡΟΤΑΣΗ. Έγραφε 140€ τον
                                Σεπτέμβριο που πέρασε, δίπλα σε «Υψηλότερη πρόταση
                                120,00€»: τιμή που δεν προτείνεται πια σε κανέναν. */}
                            {!d.booked && !past && (
                              <span className="cal-day-amt" style={{ position: 'relative', fontSize: 'var(--fs-xs)', fontWeight: top ? 700 : 600, fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                                {feWhole(d.price)}
                              </span>
                            )}
                            {d.isHoliday && !d.booked && <span style={{ position: 'absolute', top: 3, right: 3, width: 4, height: 4, borderRadius: T.radius.pill, background: 'var(--text-secondary)' }} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: '4px 16px', flexWrap: 'wrap', justifyContent: 'center', marginTop: 14, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 44, height: 10, borderRadius: 3, background: 'linear-gradient(90deg, color-mix(in srgb, var(--accent) 12%, transparent), var(--accent))' }} />{R ? R.pricePerNightLow : 'χαμηλή έως υψηλή τιμή'}</span>
              {/* «υψηλή ζήτηση» έφυγε: το σημάδι δηλώνει ΑΡΓΙΑ, που είναι
                  ημερολογιακό γεγονός. Δεδομένο ζήτησης δεν έχουμε. */}
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 4, height: 4, borderRadius: T.radius.pill, background: 'var(--accent)' }} />{R ? R.holiday : 'αργία'}</span>
              {/* ΤΟ ΥΠΟΜΝΗΜΑ ΞΑΝΑΠΟΚΤΑ ΤΗΝ ΤΡΙΤΗ ΓΡΑΜΜΗ ΤΟΥ, ΤΩΡΑ ΜΕ ΛΟΓΟ.
                  Είχε αφαιρεθεί σωστά, όταν εξηγούσε μια παύλα που δεν υπήρχε
                  πουθενά. Στη συνέχεια η κλεισμένη ημέρα έγραφε τη λέξη
                  «πιασμένη» μέσα στο κελί — και εκείνη δεν χωρούσε: 48
                  εικονοστοιχεία κείμενο σε κελί 32. Πλέον υπάρχει σήμα που ΟΝΤΩΣ
                  φαίνεται και το δείγμα δίπλα στη λέξη είναι ΤΟ ΙΔΙΟ που βλέπει
                  κανείς μέσα στο κελί. */}
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 14, borderRadius: T.radius.xs, border: '1px solid var(--border-subtle)', backgroundImage: 'repeating-linear-gradient(45deg, transparent 0 4px, var(--border-default) 4px 5px)' }} />
                {R ? R.booked : 'κλεισμένη'}</span>
            </div>
          </div>

          {/* Λεπτομέρεια επιλεγμένης ημέρας */}
          {sel && (
            <div className="po-fig-card" tabIndex={0} style={{ marginTop: 20, background: 'var(--bg-base)', boxShadow: 'var(--well-inset)', borderRadius: T.radius.card, padding: T.sp.lg }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>{fd(sel.date)}{sel.holidayName ? ` · ${showHoliday(sel.holidayName)}` : ''}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>{seasonPhrase(sel.season).charAt(0).toUpperCase() + seasonPhrase(sel.season).slice(1)}{sel.isWeekend ? (R ? R.weekend : ' · Σαββατοκύριακο') : ''}{sel.booked ? (R ? R.alreadyBooked2 : ' · Ήδη κλεισμένη') : ''}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="po-fig" data-tone="accent" style={{ fontSize: 22, fontWeight: 700, fontFamily: T.font.num }}>{fe(sel.price)}</div>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)' }}>{R ? R.perNight2 : 'ανά νύχτα'}</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)' }}>
                  <span>{R ? R.base : 'Βάση'}</span><span className="po-fig" style={{ fontFamily: T.font.num }}>{fe(sel.base)}</span>
                </div>
                {/* Κάθε πολλαπλασιαστής με ΤΗΝ ΠΗΓΗ ΤΟΥ: ο χρήστης βλέπει ποιο
                    νούμερο είναι μέτρηση, ποιο ημερολόγιο και ποιο παραδοχή μας. */}
                {sel.factors.map((f, i) => {
                  const pct = Math.round((f.mult - 1) * 100);
                  return (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
                      <span style={{ minWidth: 0 }}>
                        {R ? factorEn(R, f) : f.label}
                        <span className="po-subline" style={{ display: 'block', fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', lineHeight: 1.5 }}>{R ? R.from2 : 'από: '}{R ? R.factorSource[f.key] : f.source}</span>
                      </span>
                      <span className="po-fig" data-tone={pct > 0 ? 'positive' : pct < 0 ? 'negative' : undefined} style={{ fontFamily: T.font.num, flexShrink: 0 }}>{pct > 0 ? '+' : ''}{pct}%</span>
                    </div>
                  );
                })}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-base)', fontWeight: 700, borderTop: '1px solid var(--border-subtle)', paddingTop: 8, marginTop: 2 }}>
                  <span>{R ? R.suggestedPrice3 : 'Προτεινόμενη τιμή'}</span><span className="po-fig" data-tone="accent" style={{ fontFamily: T.font.num }}>{fe(sel.price)}</span>
                </div>
              </div>
              {priceLine(sel.date, sel.price)}
              {gaps.length === 0 && <div style={{ marginTop: 10, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', lineHeight: 1.65, fontFamily: T.font.sans }}>{priceAnatomy}</div>}
            </div>
          )}

          {/* ΟΙ ΔΕΙΚΤΕΣ ΚΑΙ ΤΟ ΚΑΘΑΡΟ ΜΕΤΑ ΤΗΝ ΑΠΑΝΤΗΣΗ (αξιολόγηση σχεδίασης 3). Πρώτα
              τι κάνεις τώρα (κενές νύχτες, τιμή της ημέρας), μετά πώς πάει η χρονιά. */}
          <div style={{ marginTop: 24 }}>
          <KPIGrid items={kpis} />

          {/* ═══════════════════════════════════════════════════════════════════
              ΑΠΟ ΤΑ ΕΚΑΤΟ ΕΥΡΩ ΤΟΥ ΕΠΙΣΚΕΠΤΗ, ΠΟΣΑ ΜΕΝΟΥΝ ΣΕ ΕΜΕΝΑ
              ─────────────────────────────────────────────────────────────────
              Η δυναμική τιμή από πάνω λέει τι να ζητήσεις. Αυτό εδώ λέει τι σου
              μένει αφού ζητηθεί — και ήταν το μόνο που έλειπε, γιατί ζούσε
              μοιρασμένο σε δύο άλλες οθόνες: τα έσοδα στην Επισκόπηση, ο φόρος
              με τα τέλη στη Λογιστική. Ο ιδιοκτήτης έκανε την αφαίρεση στο μυαλό
              του, ανάμεσα σε τρεις καρτέλες.

              ΔΕΝ ΕΙΝΑΙ ΤΟ ΙΔΙΟ ΜΕ ΤΗ ΛΟΓΙΣΤΙΚΗ. Εκεί το «καθαρό» απαντά σε
              φορολογικό ερώτημα και αφαιρεί μόνο φόρο και τέλη. Εδώ απαντά σε
              ταμειακό και αφαιρεί ΚΑΙ τα έξοδα. Δύο σωστά νούμερα, δύο
              διαφορετικές ερωτήσεις, δύο διαφορετικές λέξεις. */}
          {taxSummary.stayCount > 0 && (
            <div className="card" style={{ marginTop: 20 }}>
              <SecHdr label={(R ? R.whatSLeftFor(nowYear) : `Τι μένει σε εσένα, ${nowYear}`)}
                info={<InfoHint label={R ? R.howTheTaxIs : 'Πώς βγαίνει ο φόρος'}>{taxBasisNote}</InfoHint>}
                sub={(R ? R.nightsIn(fn(taxSummary.totalNights), taxSummary.stayCount, fn(taxSummary.stayCount)) : `Από ${fn(taxSummary.totalNights)} διανυκτερεύσεις σε ${taxSummary.stayCount === 1 ? 'μία διαμονή' : `${fn(taxSummary.stayCount)} διαμονές`}`)}
                // Το ποσοστό είχε μόνο tooltip· στο κινητό ήταν ένας γυμνός αριθμός.
                right={cashflow.keptPct != null
                  ? <span title={R ? R.shareOfTheGross : 'Ποσοστό των ακαθαρίστων που καταλήγει σε εσένα'} style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                      {R ? R.youKeep : 'μένει το '}<span style={{ fontFamily: T.font.num, fontVariantNumeric: 'tabular-nums', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text-primary)' }}>{fp(cashflow.keptPct)}</span>
                    </span>
                  : undefined} />

              {/* ΑΠΑΡΑΙΤΗΤΟ ΣΤΟΝ ΦΑΚΕΛΟ, ΥΠΟΣΗΜΕΙΩΣΗ ΕΔΩ. Οι διαμονές χωρίς Δήλωση
                  Βραχυχρόνιας Διαμονής λέγονταν στο τέλος μιας φορολογικής
                  σημείωσης με ψιλά γράμματα, ενώ ο φάκελος του λογιστή τις
                  σημειώνει ως απαραίτητες. Είναι εκκρεμότητα με ενέργεια, άρα
                  στέκεται πάνω από τα ποσά. */}
              {taxSummary.undeclaredCount > 0 && (
                <div style={{ marginTop: 14 }}>
                  <InfoBanner tone="warning">
                    {taxSummary.undeclaredCount === 1 ? (R ? R.oneStayDoesnT : 'Μία διαμονή δεν έχει') : (R ? R.staysDonTHave(fn(taxSummary.undeclaredCount)) : `${fn(taxSummary.undeclaredCount)} διαμονές δεν έχουν`)}{R ? R.aShortTermStay : ' Δήλωση Βραχυχρόνιας Διαμονής. Υποβάλλεται μία ανά διαμονή στο myAADE'}{guestsReachable ? <>{R ? R.in : '· στους '}{SH ? SH.nav.clients : navLabel('clients')}{R ? R.theyAreMarked : ' φαίνονται σημειωμένες.'}</> : '.'}
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                      {onNavigate && guestsReachable && <Btn variant="secondary" onClick={() => onNavigate('clients')}>{R ? R.seeWhich : 'Δες ποιες'}</Btn>}
                      <AadePill action="str-declaration" label={R ? R.openInMyaade : 'Άνοιξε στο myAADE'} />
                    </span>
                  </InfoBanner>
                </div>
              )}

              {/* Για τον έλεγχο «ίδιος αριθμός σε κάθε οθόνη»: ο φόρος και τα
                  ακαθάριστα του έτους, όπως γράφονται στη στήλη από κάτω. */}
              {rentTax != null && profileType !== 'professional' && !taxLeftOut && <span hidden data-fact="tax-year" data-fact-value={fe(tax.amount)} />}
              <span hidden data-fact="income-year" data-fact-value={fe(taxSummary.grossRevenue)} />
              <MoneySteps scale="lead" steps={cashflow.steps.map(st => ({
                ...st,
                ...(R ? { label: R.steps[st.key]?.label ?? st.label, note: R.steps[st.key] ? R.stepNote(st.key, cashflow.net < 0, fpRate(MUNICIPAL_ACCOM_TAX_RATE * 100)) : st.note } : null),
                // Η βάση της χρονιάς στην ετικέτα: όλες οι διαμονές του έτους μαζί με τις
                // κλεισμένες που δεν έχουν έρθει ακόμη. Ο ίδιος ορισμός με το «Έσοδα
                // έτους» της Επισκόπησης και τον φόρο (lib/facts/income, κανόνας 3).
                ...(st.key === 'gross' ? { label: (R ? R.grossWithBookedReservations(nowYear) : `Ακαθάριστα ${nowYear}, με τις κλεισμένες κρατήσεις`) } : null),
                ...(st.key === 'tax' ? { label: tax.label, note: tax.note ?? (R ? R.calculatedOnOfThe(TAX_BASE_PCT, DEDUCTION_PCT) : `Υπολογίζεται στο ${TAX_BASE_PCT} των ακαθάριστων (τεκμαρτή έκπτωση ${DEDUCTION_PCT}), όχι στο υπόλοιπο μετά τα έξοδα.`) } : null),
                ...(st.key === 'net' && taxLeftOut ? { label: SB.left } : null),
                negative: st.kind === 'total' && cashflow.net < 0,
              }))} />

              {/* Η αναλογία με μια ματιά: πόσο από τη μπάρα μένει δικό σου. */}
              {cashflow.keptPct != null && cashflow.net > 0 && (
                <Bar pct={cashflow.keptPct} track="var(--bg-overlay)" label={R ? R.shareLeftForYou : 'Μερίδιο που σου μένει'} style={{ marginTop: 14 }} />
              )}

              {taxLeftOut && <p style={{ margin: '14px 0 0', fontSize: 'var(--fs-note)', color: 'var(--text-secondary)', fontFamily: T.font.sans, lineHeight: 1.6 }}>{strBusinessNote}</p>}

              {/* Η ΕΚΤΙΜΗΣΗ ΜΕΝΕΙ ΟΡΑΤΗ. Η βάση του φόρου και τι δεν περιλαμβάνεται
                  ζουν στο ⓘ της κεφαλίδας (αξιολόγηση σχεδίασης 3)· ότι τα
                  ακαθάριστα είναι εκτίμηση αλλάζει τι κάνεις, οπότε λέγεται εδώ. */}
              {taxSummary.unresolvedCount > 0 && (
                <div style={{ marginTop: 14, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontFamily: T.font.sans, lineHeight: 1.65 }}>
                  {taxSummary.unresolvedCount === 1 ? (R ? R.oneStay : 'Μία διαμονή') : (R ? R.stays2(fn(taxSummary.unresolvedCount)) : `${fn(taxSummary.unresolvedCount)} διαμονές`)}{R ? R.withoutAnAmountBreakdown : ' χωρίς ανάλυση ποσού σε ακαθάριστο, προμήθεια και τέλος: τα ακαθάριστα είναι εκτίμηση ώσπου να συμπληρώσεις την ανάλυση.'}</div>
              )}
            </div>
          )}

          {/* Η μετρημένη πληρότητα, με την απόδειξή της. Καμία προβολή εσόδων:
              πολλαπλασιάζοντας τις δικές μας προτάσεις με τη δική μας εκτίμηση
              πληρότητας, θα παρήγαμε «κέρδος» που δεν μπορεί να βγει αρνητικό. */}
          {measuredOcc == null && occNights > 0 && (
            <div style={{ marginTop: 14, fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.6 }}>
              {R ? R.youHave : 'Έχεις '}{fn(occNights)}{R ? R.recordedNightsAtThis : ' καταγεγραμμένες νύχτες σε αυτό το ακίνητο. Η πληρότητα εμφανίζεται όταν συγκεντρωθούν '}{MIN_NIGHTS_FOR_OCCUPANCY}{R ? R.actualNightsInA : '+ πραγματικές νύχτες σε μια εποχή. Κάτω από αυτό ο αριθμός θα ήταν εικασία με ετικέτα μέτρησης.'}</div>
          )}

          </div>
        </>
      )}

    </div>
  );
}
