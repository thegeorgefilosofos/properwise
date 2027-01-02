'use client';

// ═══════════════════════════════════════════════════════════════════════════
// ΑΞΙΟΠΟΙΗΣΗ — η οθόνη που απαντά σε ΜΙΑ ερώτηση: «τι κάνω τώρα με αυτό το
// ακίνητο;». Τέσσερις μορφές, μία για κάθε κατάσταση όπου η απάντηση δεν είναι
// προφανής: κενό, αμφισβητούμενο, προς πώληση, ανακαίνιση. Στη μακροχρόνια και
// τη βραχυχρόνια μίσθωση δεν υπάρχει σχέδιο να φτιαχτεί — υπάρχει ενοίκιο να
// εισπραχθεί — και στην ιδιοχρησία δεν υπάρχει καν ερώτηση. Ποια κατάσταση
// δείχνει η καρτέλα το ορίζει το lib/property/visibility, όχι αυτό το αρχείο.
//
// ══ ΤΙ ΑΛΛΑΞΕ ΤΕΛΕΙΩΣ ΚΑΙ ΓΙΑΤΙ ═══════════════════════════════════════════
//
// Η προηγούμενη μορφή έλεγε τα σωστά πράγματα με πάρα πολλά λόγια. Κάθε γραμμή
// άνοιγε και έβγαζε μια παράγραφο, από κάτω δύο σειρές «ΠΟΤΕ» και «ΑΝ
// ΠΑΡΑΛΕΙΦΘΕΙ»· κάθε επιλογή κουβαλούσε δική της παράγραφο συν τρεις
// ετικέτες αξόνων. Μετρημένο στην πώληση: πέντε επιλογές επί τρεις άξονες
// σημαίνει ΔΕΚΑΠΕΝΤΕ φορές τυπωμένες οι λέξεις «ΚΟΠΟΣ», «ΡΙΣΚΟ», «ΧΡΟΝΟΣ» —
// για να πουν τρία πράγματα. Και από πάνω τους μια πρόταση που ΠΕΡΙΕΓΡΑΦΕ τη
// διάταξη («ίδιοι άξονες σε κάθε γραμμή: τι πιάνει, τι κόπο θέλει…») αντί να
// είναι η διάταξη. Το αποτέλεσμα διαβαζόταν σαν φυλλάδιο, όχι σαν εργαλείο.
//
// Η νέα φιλοσοφία είναι δύο κανόνες και τίποτε άλλο:
//
//   1. ΜΙΑ ΓΡΑΜΜΗ ΑΝΑ ΠΡΑΓΜΑ. Βήμα, επιλογή, πρόγραμμα, κανόνας, εκκρεμότητα:
//      μία σειρά, ίδιο ύψος, ίδιες στήλες, ίδια αφετηρία κειμένου. Καμία
//      παράγραφος δεν ζει στην επιφάνεια. Ο χρήστης σαρώνει κάθετα και βλέπει
//      ΤΙ υπάρχει· δεν διαβάζει για να το ανακαλύψει.
//
//   2. Η ΕΞΗΓΗΣΗ ΖΕΙ ΣΕ ΚΥΚΛΑΚΙ. Ό,τι ήταν παράγραφος («τι σημαίνει», «πότε»,
//      «αν παραλειφθεί», «ταιριάζει αν», «τι πληρώνεις») μπαίνει πίσω από ένα
//      ⓘ δίπλα στον τίτλο της γραμμής του. Τίποτα δεν κόπηκε και τίποτα δεν
//      αραιώθηκε: το κείμενο είναι το ίδιο, με τις ίδιες ετικέτες· ζει
//      ΠΑΝΤΑ στο δέντρο προσβασιμότητας — το `InfoHint` το γράφει σε κρυφό
//      κόμβο με `aria-describedby`, ανοιχτό ή κλειστό.
//
// ΔΥΟ ΧΕΙΡΟΝΟΜΙΕΣ, ΔΥΟ ΝΟΗΜΑΤΑ, ΚΑΜΙΑ ΕΠΙΚΑΛΥΨΗ:
//   ⓘ  εξηγεί ΜΙΑ ΓΡΑΜΜΗ. Δεν μετακινεί τίποτα, δεν αλλάζει το ύψος της οθόνης.
//   ›  ανοίγει ΜΙΑ ΛΙΣΤΑ (ομάδα βημάτων, φάκελος αναφοράς). Τίποτε άλλο.
// Πριν, το ίδιο βελάκι έκανε και τα δύο σε δύο επίπεδα ένθεσης: το βελάκι της
// ομάδας και το βελάκι του βήματος κάθονταν στην ίδια στήλη, δεκαοκτώ
// εικονοστοιχεία απόσταση, με διαφορετική συνέπεια το καθένα.
//
// Η ΣΥΓΚΡΙΣΗ ΕΙΝΑΙ ΠΙΝΑΚΑΣ, ΓΙΑΤΙ ΠΙΝΑΚΑΣ ΕΙΝΑΙ. Οι τρεις άξονες γίνονται τρεις
// στήλες με ΜΙΑ κεφαλίδα: δεκαπέντε ετικέτες έγιναν τρεις και οι τιμές
// στοιχίζονται κάθετα, δηλαδή η σύγκριση γίνεται με το μάτι αντί με τη μνήμη.
// Σε στενή οθόνη ο πίνακας δεν στέκει, οπότε οι τρεις τιμές πέφτουν σε μία
// σειρά και παίρνουν πίσω το ουσιαστικό τους («Λίγος κόπος», «Μέτριο ρίσκο»):
// το ίδιο κείμενο, μία φορά ορατό ανά πλάτος, ποτέ δύο.
//
// ΤΟ ΧΡΩΜΑ ΛΕΕΙ ΕΝΑ ΠΡΑΓΜΑ: «ΕΔΩ ΠΑΤΑΣ». Το μπλε εμφανίζεται μόνο στο κουτάκι
// που τσεκάρεις, όπως ακριβώς και στις Εργασίες. Καμία πράσινη επιβράβευση,
// κανένα πορτοκαλί σήμα: η πρόοδος είναι μέτρηση, όχι καλά νέα. Και η θέση σου
// στη σειρά δεν γράφεται με λέξεις («ΤΟ ΕΠΟΜΕΝΟ» από πάνω, γεμάτος κρίκος
// δίπλα, αυτόματο άνοιγμα από κάτω: τρία σήματα για ένα γεγονός) αλλά με ΕΝΑ
// σήμα, τυπογραφικό: το επόμενο βήμα είναι το μόνο σε πλήρες βάρος και πλήρη
// αντίθεση, τα υπόλοιπα ήσυχα, τα τελειωμένα διαγραμμένα.
//
// ΤΙ ΚΡΑΤΑΕΙ ΑΥΤΟ ΤΟ ΑΡΧΕΙΟ ΚΑΙ ΤΙ ΟΧΙ
// Καμία γνώση. Όλο το περιεχόμενο και όλη η λογική ζουν στο `lib/property/plan`
// με tests. Εδώ μένει η παρουσίαση και η μνήμη του χρήστη (τι έχει τσεκάρει, τι
// είδος εκκρεμότητας δήλωσε, τι δεδομένα έβαλε) — τοπικά, ανά χρήστη και ανά
// ακίνητο, χωρίς να απαιτείται νέος πίνακας στη βάση.
// ═══════════════════════════════════════════════════════════════════════════

import { Dots } from '@/components/DotRow';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronRight, Pencil } from 'lucide-react';
import { T, TT, Btn, Card, SecHdr, PageTitle, Disclosure, fixedCols, feAuto, pageShell, Bar } from '@/components/Theme';
import { hy } from '@/components/Hyphen';
import { InfoHint, HintedText } from './InfoHint';
import { SegmentControl, NumberInput, CustomSelect, fieldLabelStyle } from './UIComponents';
import { createClient } from '@/lib/supabase/client';
import LeasePath from './LeasePath';
import * as checklist from '@/lib/data/checklist';
import * as planData from '@/lib/data/plan';
import * as billStore from '@/lib/data/bills';
import * as expenseStore from '@/lib/data/expenses';
import { mergeLedger } from '@/lib/expenses/ledger';
import { contractOverview } from '@/lib/contracts/overview';
import { enfiaYear } from '@/lib/facts';
import { athensToday } from '@/lib/core/time';
import { useEnfiaSettings, useEnfiaInstalmentCounts } from './useEnfia';
import { readCosts, EMPTY_PLAN, type PlanState } from '@/lib/data/plan';
import { saved } from '@/components/dbWrite';
import { notify, notifyOk } from '@/components/Toast';
import { feSigned, fpRate, grDate } from '@/lib/core/format';
import { navLabel } from '@/lib/nav/labels';
import { hyphenate } from '@/lib/core/hyphenate';
import type { PropertyStatus } from '@/lib/property/status';
import {
  planFor, groupSteps, vacancyCost, vacancyMonth, knownVacancyCosts, vacancyInputs, renovationLoan, saleEstimate,
  ACTOR_LABEL, EFFORT_LABEL, RISK_LABEL, FUNDING_KIND_LABEL, DISPUTE_KINDS, PLAN_DISCLAIMER, fundingNow,
  type Step, type Option, type DisputeKind, type VacancyCostInput,
} from '@/lib/property/plan';
import { useAppEn } from '@/lib/i18n/appEn';
import StatusGuideCard from './StatusGuideCard';

// Το ελάχιστο σχήμα ακινήτου που χρειάζεται η οθόνη. Μπαίνει ως παράμετρος τύπου
// ώστε να δέχεται και αντικείμενα με ΠΕΡΙΣΣΟΤΕΡΑ πεδία (η γραμμή της βάσης έχει
// δεκάδες) χωρίς μετατροπή στον καλούντα και χωρίς να αλλάζει το συμβόλαιο.
interface PlanProperty {
  id: string;
  name: string;
  address?: string | null;
  sqm?: number | null;
  value?: number | null;
  year_built?: number | null;
  postal_code?: string | null;
  prop_type?: string | null;
  // Για τον ΕΝΦΙΑ και το ασφάλιστρο του κενού: τα ίδια πεδία με την Επισκόπηση.
  enfia?: number | null;
  obj_value?: number | string | null;
  floor?: string | number | null;
  ownership?: number | string | null;
  insurance_amount?: number | null;
  /** Ο στόχος ενοικίου: το ενοίκιο που χάνεται κάθε κενό μήνα. */
  target_rent?: number | null;
  /** Η λήξη του ΠΕΑ, για τη λίστα «Από την αγγελία στο μισθωτήριο». */
  pea_expiry?: string | null;
}

// Υποθέσεις ΜΟΝΟ για το μέγεθος της δόσης επισκευαστικού, δηλωμένες ρητά στην
// οθόνη δίπλα στον αριθμό. Δεν είναι προσφορά τράπεζας ούτε τρέχον επιτόκιο.
const ASSUMED_RATE_PCT = 6;
const ASSUMED_YEARS = 7;

// ── Μικρά δομικά στοιχεία της οθόνης ──────────────────────────────────────

/**
 * Μια ενότητα: κάρτα με επικεφαλίδα, όπως σε κάθε άλλη καρτέλα της εφαρμογής.
 *
 * Ο ΥΠΟΤΙΤΛΟΣ ΕΓΙΝΕ ΚΥΚΛΑΚΙ. Κάθε ενότητα είχε από κάτω μια πρόταση που τη
 * διάβαζες μία φορά στη ζωή σου και μετά την προσπερνούσες για πάντα, κρατώντας
 * μια σειρά σε κάθε επίσκεψη. Ως `info` λέει τα ίδια ακριβώς λόγια και κρατά
 * δεκατέσσερα εικονοστοιχεία δίπλα στον τίτλο.
 */
function Panel({ label, info, right, children }: {
  label: string; info?: ReactNode; right?: ReactNode; children: ReactNode;
}) {
  return (
    <Card pad="lg" gap={false} style={{ marginBottom: T.sp.lg }}>
      <SecHdr label={label} info={info} right={right} />
      {children}
    </Card>
  );
}

const ROW_BLEED: CSSProperties = { margin: '0 -12px', padding: '0 12px' };

// Οι τρεις άξονες κρατούν το βάρος και το χρώμα που είχαν ως `.plan-axis`, τώρα
// που τα κελιά τους είναι `<td>`: το `.po-table td` γράφει --text-secondary σε
// κανονικό βάρος, δηλαδή θα έσβηνε τις τιμές δίπλα σε ονόματα επιλογών του ίδιου
// ακριβώς τόνου. Ιδιο κείμενο, ίδια έμφαση — άλλη μόνο η δομή.
const AXIS_CELL: CSSProperties = { color: 'var(--text-primary)', fontWeight: 600 };

/**
 * Το περιεχόμενο ενός κυκλακιού: μία πρόταση· από κάτω ό,τι έχει ετικέτα.
 *
 * ΟΛΑ ΣΕ `span` ΚΑΙ ΔΕΝ ΕΙΝΑΙ ΛΕΠΤΟΜΕΡΕΙΑ. Το ίδιο δέντρο γράφεται δύο φορές:
 * μία στο popover και μία στον κρυφό κόμβο που δείχνει το `aria-describedby`.
 * Ο κρυφός κόμβος είναι `span`, οπότε ένα `<p>` ή ένα `<div>` μέσα του είναι
 * άκυρο HTML — ροή μπλοκ μέσα σε ενσωματωμένο στοιχείο. Το `display: block`
 * δίνει το ίδιο οπτικό αποτέλεσμα χωρίς να παραβεί τη γραμματική.
 */
/*
 * ═══ ΤΟ `hy()` ΔΕΝ ΒΛΕΠΕΙ ΠΟΤΕ ΜΕΣΑ ΣΕ COMPONENT ΚΑΙ ΓΙ' ΑΥΤΟ ΣΥΛΛΑΒΙΖΕΙ ΕΔΩ
 *
 * ΤΟ ΣΦΑΛΜΑ, ΦΩΤΟΓΡΑΦΗΜΕΝΟ ΑΠΟ ΤΟΝ ΙΔΙΟΚΤΗΤΗ. Η επεξήγηση πίσω από κάθε ⓘ
 * έβγαινε με ποτάμια λευκού μέσα στην παράγραφο: «Υψηλότερο   ποσό   ανά
 * διανυκτέρευση». Το κουτί είναι `po-just`, δηλαδή πλήρης στοίχιση — και η
 * πλήρης στοίχιση ΧΩΡΙΣ συλλαβισμό δεν σπάει λέξη για να κλείσει τη γραμμή,
 * τεντώνει τα κενά.
 *
 * ΜΕΤΡΗΜΕΝΟ ΣΤΟΝ ΠΑΓΚΟ, ΣΤΑ 750, ΜΕ ΤΗΝ ΕΠΕΞΗΓΗΣΗ ΑΝΟΙΧΤΗ:
 *
 *     μαλακά ενωτικά στο κείμενο          0
 *     πλάτος κενού, διάμεσο             7,2 px
 *     πλάτος κενού, p90                11,9 px
 *     πλάτος κενού, μέγιστο            25,9 px
 *
 * Το φυσικό κενό της Inter σε αυτό το μέγεθος είναι περίπου 4,2. Δηλαδή το
 * χειρότερο κενό ήταν ΕΞΙ ΦΟΡΕΣ το κανονικό.
 *
 * ΓΙΑΤΙ ΤΟ `hy()` ΔΕΝ ΤΟ ΕΠΙΑΣΕ, ΕΝΩ ΤΟ ΚΑΛΕΙ ΤΟ InfoHint. Το `hy()` διασχίζει
 * `children`. Το σώμα της επεξήγησης δεν είναι children: είναι το στοιχείο
 * `<Tip lead={…} rows={[…]} />`, όπου το κείμενο ζει σε PROPS. Το `hy()` βλέπει
 * στοιχείο χωρίς `children`, το επιστρέφει αυτούσιο και προχωρά. Και δεν θα
 * μπορούσε να κάνει αλλιώς: τρέχει ΠΡΙΝ την απόδοση, οπότε δεν υπάρχει ακόμη
 * κείμενο να συλλαβίσει.
 *
 * Ο ΣΥΛΛΑΒΙΣΜΟΣ ΑΝΗΚΕΙ ΕΚΕΙ ΠΟΥ ΓΕΝΝΙΕΤΑΙ ΤΟ ΚΕΙΜΕΝΟ. Οποιο component αποδίδει
 * δικό του λεκτικό μέσα σε στοιχισμένο κουτί, το συλλαβίζει το ίδιο. Δεν
 * αλλάζει τίποτα άλλο: το `hyphenate` βάζει ΜΟΝΟ αόρατα U+00AD και ο
 * περιηγητής σπάει μόνο εκεί που δεν χωράει.
 *
 * Οι ετικέτες (`k`) ΔΕΝ συλλαβίζονται: είναι κεφαλαία δύο ως τριών λέξεων σε
 * δική τους γραμμή, δεν στοιχίζονται πλήρως και δεν έχουν κενά να κλείσουν.
 */
function Tip({ lead, rows }: { lead?: string; rows?: readonly (readonly [string, string | undefined])[] }) {
  return (
    <>
      {lead && <span style={{ display: 'block' }}>{hyphenate(lead)}</span>}
      {(rows ?? []).filter(([, v]) => v).map(([k, v]) => (
        <span key={k} style={{ display: 'block', marginTop: 8 }}>
          <span style={{ ...TT.label, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', display: 'block', marginBottom: 2 }}>{k}</span>
          {hyphenate(v as string)}
        </span>
      ))}
    </>
  );
}

/**
 * Η στήλη της ιδιότητας: ποιος το κάνει, τι είδους χρήμα είναι.
 *
 * ΤΟ ΠΛΑΤΟΣ ΤΗΣ ΒΓΑΙΝΕΙ ΑΠΟ ΤΗ ΜΑΚΡΥΤΕΡΗ ΛΕΞΗ, ΟΧΙ ΑΠΟ ΤΟ ΜΑΤΙ. Το
 * «ΣΥΜΒΟΛΑΙΟΓΡΑΦΟΣ» είναι μία λέξη: δεν σπάει πουθενά, οπότε σε στενότερη στήλη
 * δεν αναδιπλώνεται — ξεχειλίζει και κολλάει πάνω στον γείτονά της. Μετρημένο
 * στην πώληση, 900 εικονοστοιχεία: με στήλη 116 η λέξη ακουμπούσε το βελάκι
 * χωρίς κενό. Το πλάτος ζει στο φύλλο στυλ μαζί με το ερώτημα μέσων που το
 * καταργεί σε κινητό.
 */
/*
 * ΤΟ `textWrap: undefined` ΔΕΝ ΕΙΝΑΙ ΚΑΘΑΡΙΟΤΗΤΑ — ΕΙΝΑΙ Η ΜΟΝΗ ΓΡΑΦΗ ΠΟΥ ΔΟΥΛΕΥΕΙ.
 *
 * Το `TT.label` κουβαλά `textWrap: 'balance'`. Και το `text-wrap` ΕΙΝΑΙ
 * συντομογραφία: γράφει `text-wrap-mode` ΚΑΙ `text-wrap-style`. Το
 * `white-space: nowrap` της κλάσης γράφει το ΙΔΙΟ `text-wrap-mode`. Ενσωματωμένο
 * στυλ νικά πάντα κλάση, άρα το `balance` γύριζε το mode πίσω σε `wrap` και το
 * `nowrap` της `.plan-tag` ΔΕΝ ΙΣΧΥΣΕ ΠΟΤΕ, σε κανένα πλάτος.
 *
 * ΜΕΤΡΗΜΕΝΟ, ΣΕ ΚΑΘΕ ΣΚΗΝΗ ΚΑΙ ΣΕ ΤΡΙΑ ΠΛΑΤΗ: 30 ετικέτες με
 * `white-space: normal` ενώ το φύλλο στυλ ζητούσε `nowrap` — στα 320, στα 640
 * και στα 1.280. Ενας κανόνας γραμμένος, σχολιασμένος και νεκρός.
 *
 * Το `undefined` σβήνει την ιδιότητα από το ενσωματωμένο στυλ (ο React δεν
 * εκπέμπει undefined), οπότε αποφασίζει η κλάση — που είναι και το σημείο όπου
 * το ερώτημα μέσων αλλάζει γνώμη κάτω από τα 560. Ιδιο ιδίωμα με το
 * `lineHeight: undefined` στο τέλος αυτού του αρχείου.
 */
const Tag = ({ children }: { children: ReactNode }) => (
  <span className="plan-tag" style={{ ...TT.label, textWrap: undefined, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', lineHeight: 1.3 }}>
    {children}
  </span>
);

/** Το βελάκι της αποκάλυψης. Ένα σχήμα, ένα νόημα: «εδώ ανοίγει λίστα». */
const Caret = ({ open }: { open: boolean }) => (
  <ChevronRight aria-hidden size={15} style={{
    flexShrink: 0, color: 'var(--text-tertiary)',
    transform: open ? 'rotate(90deg)' : 'none',
    transition: `transform .18s ${T.ease.standard}`,
  }} />
);

/**
 * Ο τίτλος μιας γραμμής, με τα τρία βάρη που έχει η οθόνη.
 *
 * `next` είναι το βήμα που ακολουθεί, `done` ό,τι τελείωσε, `plain` όλα τα
 * άλλα. Δεν υπάρχει τέταρτο. Τα ίδια τρία ισχύουν και εκεί που δεν υπάρχει
 * σειρά (επιλογές, προγράμματα, κανόνες): εκεί όλα είναι `plain` και η οθόνη
 * μένει επίπεδη, γιατί όντως είναι.
 */
// Ο τίτλος σειράς κρατά ΚΑΙ την επεξήγησή του: το κυκλάκι γράφεται μέσα στο
// ίδιο κείμενο, ώστε να μη μένει ποτέ μόνο του σε δική του γραμμή. Το γιατί
// είναι γραμμένο πάνω από το `HintedText`.
/**
 * ΤΟ ΠΡΟΘΕΜΑ ΕΙΝΑΙ ΤΟ ΚΛΕΙΔΙ ΤΗΣ ΜΗ ΔΙΠΛΟΕΓΓΡΑΦΗΣ.
 *
 * Καθε βήμα που περνά στις Εργασίες κρατά `plan:<id βήματος>` στο `template_id`.
 * Με ένα ερώτημα προθέματος η οθόνη ξέρει ποια βήματα έχουν ήδη περάσει, οπότε
 * δεύτερο πάτημα δεν φτιάχνει δεύτερη εργασία — ίδιο ιδίωμα με τον Ενοικιαστή.
 */
const TASK_PREFIX = 'plan:';

const RowTitle = ({ state, text, hint }: {
  state: 'next' | 'done' | 'plain';
  text: string;
  hint?: { label: string; body: ReactNode };
}) => {
  const style: React.CSSProperties = {
    fontFamily: T.font.sans, fontSize: 14, lineHeight: 1.35,
    fontWeight: state === 'next' ? 700 : 500,
    color: state === 'done' ? 'var(--text-tertiary)' : state === 'next' ? 'var(--text-primary)' : 'var(--text-secondary)',
    textDecoration: state === 'done' ? 'line-through' : 'none',
  };
  return hint
    ? <HintedText text={text} label={hint.label} style={style}>{hint.body}</HintedText>
    : <span style={style}>{text}</span>;
};

/**
 * ΤΟ ΙΔΙΟ ΧΕΙΡΙΣΤΗΡΙΟ ΜΕ ΤΙΣ ΕΡΓΑΣΙΕΣ, ΓΙΑΤΙ ΕΙΝΑΙ Η ΙΔΙΑ ΠΡΑΞΗ.
 *
 * Ήταν ΠΡΑΣΙΝΟ (`--positive`), ενώ το αντίστοιχο κουμπί των Εργασιών είναι ΜΠΛΕ:
 * δύο χρώματα για «το τσέκαρα», σε δύο οθόνες της ίδιας εφαρμογής. Και το
 * πράσινο έλεγε κάτι που δεν ισχύει — η μπάρα προόδου δίπλα του γεμίζει με το
 * χρώμα του κειμένου, γιατί η πρόοδος είναι μέτρηση, όχι καλά νέα.
 *
 * ΤΟ ΠΕΡΙΓΡΑΜΜΑ ΔΕΙΧΝΕΙ ΠΟΥ ΒΡΙΣΚΕΣΑΙ. Όλα τα άτσεκα κουτάκια είχαν το ίδιο
 * έντονο περίγραμμα, οπότε η ράγα ήταν δώδεκα ισοδύναμοι κρίκοι. Τώρα ο κρίκος
 * του επόμενου βήματος είναι ο μόνος με πλήρες περίγραμμα: η θέση σου στη
 * διαδρομή φαίνεται από ένα μέτρο απόσταση, χωρίς λέξη και χωρίς χρώμα.
 */
const Check = ({ on, next }: { on: boolean; next?: boolean }) => (
  <span aria-hidden style={{
    width: 20, height: 20, borderRadius: T.radius.pill, flexShrink: 0, boxSizing: 'border-box',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: on ? 'var(--accent)' : 'var(--surface-raised)',
    border: `2px solid ${on ? 'var(--accent)' : next ? 'var(--border-default)' : 'var(--border-subtle)'}`,
  }}>
    {on && (
      <svg aria-hidden="true" width={10} height={10} viewBox="0 0 12 12"><polyline points="2,6 5,9 10,3" fill="none" stroke="var(--text-inverse)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    )}
  </span>
);

/** Ήσυχο κουμπί κειμένου, για δεύτερες ενέργειες μέσα σε επικεφαλίδα. */
const quietBtn: CSSProperties = {
  appearance: 'none', background: 'none', border: 'none', padding: 0, cursor: 'pointer',
  fontFamily: T.font.sans, fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)',
};

/**
 * Πεδίο ποσού: ετικέτα, κουτί και το ευρώ ΜΕΣΑ στο κουτί, δεξιά.
 *
 * Το σύμβολο δεν είναι διακόσμηση — είναι η μονάδα. Χωρίς αυτό, τέσσερα γυμνά
 * κουτιά δίπλα δίπλα («ΕΝΦΙΑ», «Κοινόχρηστα», «Πάγια», «Ασφάλιστρο») δεν λένε αν
 * περιμένουν ευρώ, μήνες ή ποσοστό. Το ίδιο σχήμα χρησιμοποιούν ήδη οι
 * Λογαριασμοί και το Καθολικό Δαπανών.
 *
 * ΚΑΙ Η ΕΤΙΚΕΤΑ ΕΧΕΙ ΣΤΑΘΕΡΟ ΥΨΟΣ ΔΥΟ ΣΕΙΡΩΝ, ΓΙΑΤΙ ΑΛΛΙΩΣ ΤΑ ΚΟΥΤΙΑ ΔΕΝ
 * ΕΥΘΥΓΡΑΜΜΙΖΟΝΤΑΙ. Μετρημένο στα 900: το «ΠΑΓΙΑ ΡΕΥΜΑ/ΝΕΡΟ (ΜΗΝΑΣ)» έπιανε
 * δύο σειρές και τα άλλα τρία μία, οπότε το τρίτο κουτί κάθισε δεκαπέντε
 * εικονοστοιχεία χαμηλότερα από τα γειτονικά του — τέσσερα πεδία της ίδιας
 * σειράς σε δύο διαφορετικά ύψη. Τα 33 είναι δύο σειρές: το ύψος γραμμής της
 * ετικέτας μετρήθηκε στον περιηγητή, 16,5 εικονοστοιχεία. Γραμμένο πρώτα ως 26
 * («11 επί 1,2 επί 2»), δηλαδή με αριθμητική αντί για μέτρηση, δεν έφτανε: το
 * τρίτο κουτί έμενε επτά εικονοστοιχεία χαμηλότερα από τα άλλα τρία.
 */
function MoneyField({ label, hint, value, onChange }: {
  label: string; hint?: string; value: number | null | undefined; onChange: (v: number | undefined) => void;
}) {
  // ΤΟ ΙΔΙΟ ΠΕΔΙΟ ΠΟΣΟΥ ΜΕ ΚΑΘΕ ΑΛΛΗ ΟΘΟΝΗ. Ηταν εγγενές αριθμητικό πεδίο με
  // ένα «€» ζωγραφισμένο από πάνω: τελεία αντί για κόμμα («84.5»), βελάκια
  // αύξησης στον υπολογιστή, άλλο ύψος και άλλη θέση συμβόλου από τα ποσά των
  // Λογαριασμών και του Καθολικού. Το `NumberInput` έχει το «€» στη θήκη του,
  // ελληνική υποδιαστολή και ποσό σε πλήρη μορφή όταν δεν γράφεις.
  // `optional`: το άδειασμα σημαίνει «δεν ξέρω», όχι μηδέν.
  const id = useId();
  return (
    <div>
      {/* Η ΕΤΙΚΕΤΑ ΤΩΝ ΠΕΔΙΩΝ ΤΗΣ ΕΦΑΡΜΟΓΗΣ, ΟΧΙ ΚΕΦΑΛΑΙΑ ΕΝΟΤΗΤΑΣ, σε σταθερό
          ύψος δύο σειρών ώστε τα κουτιά της σειράς να στοιχίζονται. */}
      <label htmlFor={id} style={{ ...fieldLabelStyle, minHeight: 33 }}>{label}</label>
      <NumberInput id={id} value={value == null ? '' : String(value)} suffix="€" optional
        onChange={v => onChange(v === '' ? undefined : Number(v))} />
      {hint && <span style={{ ...TT.caption, color: 'var(--text-tertiary)', display: 'block', marginTop: 4 }}>{hint}</span>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Η ΜΝΗΜΗ ΤΟΥ ΣΧΕΔΙΟΥ ΕΦΥΓΕ ΑΠΟ ΤΗ ΣΥΣΚΕΥΗ
// ─────────────────────────────────────────────────────────────────────────
// ΗΤΑΝ ΟΛΗ ΣΤΟ `localStorage`: ο ιδιοκτήτης που τσέκαρε οκτώ βήματα στο κινητό
// τα έβρισκε ΑΤΣΕΚΑΡΙΣΤΑ στον υπολογιστή· και τα έχανε ολότελα με ένα καθάρισμα
// ιστορικού ή με αλλαγή συσκευής. Το σχέδιο ζει τώρα στη βάση, μία γραμμή ανά
// ΑΚΙΝΗΤΟ — το γιατί όχι ανά χρήστη είναι γραμμένο στη μετανάστευση.
//
// ── ΚΑΙ ΟΤΙ ΥΠΑΡΧΕΙ ΗΔΗ ΣΤΗ ΣΥΣΚΕΥΗ ΔΕΝ ΠΕΤΙΕΤΑΙ ─────────────────────────
// Οποιος έχει ήδη τσεκάρει βήματα θα άνοιγε την καρτέλα και θα τα έβρισκε όλα
// άδεια: η αλλαγή θα φαινόταν ως ΑΠΩΛΕΙΑ, όχι ως βελτίωση. Στο πρώτο άνοιγμα,
// αν η βάση δεν έχει γραμμή, ό,τι βρεθεί τοπικά ανεβαίνει μία φορά. Διαβάζονται
// ΟΛΕΣ οι καταστάσεις, όχι μόνο η τρέχουσα: το ακίνητο μπορεί να έχει περάσει
// από κενό σε ανακαίνιση και τα παλιά τσεκαρίσματα μετράνε αν γυρίσει πίσω.
//
// Οι παλιές τιμές μένουν στη συσκευή, δεν σβήνονται: αν η μία εγγραφή αποτύχει,
// η δεύτερη προσπάθεια θα τις ξαναβρεί. Το κόστος τους είναι μερικά κιλοβάιτ.
// ═══════════════════════════════════════════════════════════════════════════

function readLocal<V>(key: string, fallback: V, valid: (v: unknown) => boolean): V {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return valid(parsed) ? (parsed as V) : fallback;
  } catch {
    return fallback;
  }
}

const isStringArray = (v: unknown): boolean => Array.isArray(v) && v.every(x => typeof x === 'string');
const isObject = (v: unknown): boolean => !!v && typeof v === 'object' && !Array.isArray(v);
const isKind = (v: unknown): boolean => DISPUTE_KINDS.some(k => k.key === v);

/**
 * Ο,τι κρατά ακόμη η συσκευή για αυτό το ακίνητο, ή `null` αν δεν κρατά τίποτα.
 *
 * Τα κλειδιά των βημάτων είναι `<βάση>-done-<κατάσταση>` και δεν ξέρουμε ποιες
 * καταστάσεις έχει δει το ακίνητο: σαρώνονται όσα κλειδιά αρχίζουν με το
 * πρόθεμα, αντί να μαντευτεί ο κατάλογος των καταστάσεων.
 */
function importLocal(base: string): PlanState | null {
  if (typeof window === 'undefined') return null;
  const done: Record<string, string[]> = {};
  const prefix = `${base}-done-`;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      const ids = readLocal<string[]>(key, [], isStringArray);
      if (ids.length) done[key.slice(prefix.length)] = ids;
    }
  } catch { /* ιδιωτική περιήγηση: δεν υπάρχει τίποτα να μεταφερθεί */ }
  const kind = readLocal<string>(`${base}-kind`, 'unknown', isKind);
  const costs = readCosts(readLocal<unknown>(`${base}-cost`, {}, isObject));
  const empty = Object.keys(done).length === 0 && kind === 'unknown' && Object.keys(costs).length === 0;
  return empty ? null : { done, disputeKind: kind === 'unknown' ? null : kind, vacancyCosts: costs, useAgent: true };
}

// ── ΤΟ ΝΟΥΜΕΡΟ ΤΟΥ ΚΕΝΟΥ ─────────────────────────────────────────────────
// ΞΕΚΙΝΑ ΑΠΟ Ο,ΤΙ ΗΔΗ ΞΕΡΕΙ Η ΕΦΑΡΜΟΓΗ (Υ9, αξιολόγηση 23/11/2026). Η οθόνη
// άνοιγε με τέσσερα άδεια πεδία και ζητούσε ΕΝΦΙΑ, κοινόχρηστα και ασφάλιστρο
// που η Επισκόπηση έδειχνε δύο κλικ πριν. Τώρα οι γνωστές τιμές έρχονται από
// τις ίδιες πηγές (`enfiaYear`, τα Συμβόλαια, η ασφάλεια κατοικίας) και η
// πρώτη εικόνα είναι το ποσό. Αποθηκεύεται μόνο ό,τι αλλάξει ο χρήστης
// (lib/property/plan.ts, `vacancyInputs`).
//
// ΤΑ ΠΕΔΙΑ ΔΕΝ ΜΑΖΕΥΟΝΤΑΙ ΚΑΤΩ ΑΠΟ ΤΑ ΔΑΧΤΥΛΑ ΤΟΥ ΧΡΗΣΤΗ. Το αν η φόρμα είναι
// ανοιχτή κρίνεται ΜΙΑ φορά, μόλις έρθουν και τα δικά του και τα γνωστά:
// όποιος βρίσκει ποσό βλέπει το ποσό, όποιος δεν βρίσκει γράφει χωρίς να
// του κλείσει η φόρμα με το πρώτο ψηφίο.
const KNOWN_HINT: Partial<Record<keyof VacancyCostInput, string>> = {
  enfiaYear: 'Ίδιος με την Επισκόπηση',
  commonMonthly: 'Από τα Συμβόλαια',
  insuranceYear: 'Από την ασφάλεια κατοικίας',
};

function VacancyPanel<P extends PlanProperty>({ propertyId, userId, property, own, loaded, setCost }: {
  propertyId: string;
  userId: string;
  property: P;
  own: VacancyCostInput;
  loaded: boolean;
  setCost: (field: keyof VacancyCostInput, v: number | undefined) => void;
}) {
  const PL = useAppEn('plan');
  const [enfiaSettings, , enfiaLoading] = useEnfiaSettings(propertyId, userId);
  const enfiaCounts = useEnfiaInstalmentCounts(propertyId, userId);
  const year = Number(athensToday().slice(0, 4));
  const enfiaAnnual = enfiaLoading ? null : enfiaYear(enfiaSettings, year, {
    stored: property.enfia ?? null, value: property.value ?? null,
    objValue: property.obj_value == null ? null : Number(property.obj_value),
    sqm: property.sqm ?? null, yearBuilt: property.year_built ?? null, floor: property.floor ?? null,
    propType: property.prop_type ?? null, ownershipPct: property.ownership == null ? null : Number(property.ownership),
    postalCode: property.postal_code ?? null, instalmentCounts: enfiaCounts,
  }).annual;

  // Τα κοινόχρηστα του μήνα, από την ίδια μηχανή με τα Συμβόλαια. Αν η ανάγνωση
  // αποτύχει, το πεδίο απλώς μένει για τον χρήστη: τίποτα δεν μαντεύεται.
  const [common, setCommon] = useState<{ key: string; monthly: number | null } | null>(null);
  useEffect(() => {
    let alive = true;
    const db = createClient();
    void Promise.all([
      billStore.ofProperty(db, propertyId, billStore.LEDGER_COLUMNS, userId),
      expenseStore.ledger(db, propertyId),
    ]).then(([bills, rows]) => {
      const { entries } = mergeLedger(bills as never[], rows as never[]);
      const card = contractOverview(entries, new Date()).find(c => c.kind === 'common');
      if (alive) setCommon({ key: propertyId, monthly: card?.monthly ?? null });
    }).catch(() => { if (alive) setCommon({ key: propertyId, monthly: null }); });
    return () => { alive = false };
  }, [propertyId, userId]);
  const commonReady = common?.key === propertyId;

  const known = knownVacancyCosts({
    enfiaAnnual, insuranceMonthly: property.insurance_amount ?? null,
    commonMonthly: commonReady ? common.monthly : null,
  });
  const { values, fromKnown } = vacancyInputs(own, known);
  // ΚΥΜΑ 1: ο κενός μήνας κοστίζει και το ενοίκιο που δεν μπαίνει, όχι μόνο τα πάγια.
  const fixed = vacancyCost(values);
  const drain = vacancyMonth(fixed, property.target_rent ?? null);
  const ready = loaded && !enfiaLoading && commonReady;

  const [openState, setOpenState] = useState<boolean | null>(null);
  if (openState === null && ready) setOpenState(fixed.monthly === 0);
  const open = openState === true;
  const hint = (k: keyof VacancyCostInput, fallback: string) => (fromKnown.includes(k) ? (PL ? PL.knownHint[k] : KNOWN_HINT[k]) ?? fallback : fallback);

  return (
    <Panel label={PL ? PL.costOfAnEmpty : 'Κόστος κενού μήνα'}
      info={<InfoHint label={PL ? PL.whatCountsAndWhat : 'Τι μετράει και τι όχι'}>{PL ? PL.rentPlusFixed : 'Το ενοίκιο που δεν μπαίνει, από τον στόχο ενοικίου του ακινήτου, μαζί με όσα φεύγουν από τον λογαριασμό κάθε μήνα.'}{ready && drain.monthly > 0 && <> {drain.parts.map(p => `${PL ? PL.vacancyPart(p.label) : p.label} ${feAuto(p.monthly)}`).join(' · ')}.</>}
      </InfoHint>}
      right={ready && drain.monthly > 0
        /* ΜΟΛΥΒΙ ΔΙΠΛΑ ΣΤΟΝ ΑΡΙΘΜΟ («πιο απλό», 29/11/2026), όχι «Αλλαγή δεδομένων»
           ως πρώτο πατήσιμο της οθόνης. Μένει χειροποίητο: το IconBtn δεν δέχεται
           aria-expanded και η αποκάλυψη θα έπαυε να ανακοινώνεται. */
        ? <button type="button" style={{ ...quietBtn, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 44, minHeight: 44 }}
            onClick={() => setOpenState(!open)} aria-expanded={open} aria-label={PL ? PL.changeTheFigures : 'Αλλαγή δεδομένων'} title={PL ? PL.changeTheFigures : 'Αλλαγή δεδομένων'}>
            <Pencil size={16} aria-hidden="true" />
          </button>
        : undefined}>
      {open && (
        /* ΡΗΤΕΣ ΤΕΣΣΕΡΙΣ ΣΤΗΛΕΣ, ΟΧΙ auto-fit: ίδια διάταξη σε κάθε zoom (`fixedCols`).
           Στοίχιση στην κορυφή, γιατί κάθε πεδίο κουβαλά υπόδειξη από κάτω. */
        <div {...fixedCols(4, 20, 'start')}>
          <MoneyField label={PL ? PL.enfiaYear : 'ΕΝΦΙΑ (έτος)'} hint={hint('enfiaYear', (PL ? PL.fromTheAssessmentNotice : 'Από το εκκαθαριστικό'))} value={values.enfiaYear} onChange={v => setCost('enfiaYear', v)} />
          <MoneyField label={PL ? PL.buildingFeesMonth : 'Κοινόχρηστα (μήνας)'} hint={hint('commonMonthly', (PL ? PL.whatYouPayWhile : 'Ό,τι πληρώνεις κλειστό'))} value={values.commonMonthly} onChange={v => setCost('commonMonthly', v)} />
          <MoneyField label={PL ? PL.electricityWaterStandingCharges : 'Πάγια ρεύμα/νερό (μήνας)'} hint={PL ? PL.withoutConsumption : 'Χωρίς κατανάλωση'} value={values.utilitiesMonthly} onChange={v => setCost('utilitiesMonthly', v)} />
          <MoneyField label={PL ? PL.insurancePremiumYear : 'Ασφάλιστρο (έτος)'} hint={hint('insuranceYear', (PL ? PL.ifThereIsOne : 'Αν υπάρχει'))} value={values.insuranceYear} onChange={v => setCost('insuranceYear', v)} />
        </div>
      )}
      {ready && drain.monthly > 0 && (
        <div style={{ marginTop: open ? T.sp.xl : 0, paddingTop: open ? T.sp.lg : 0, borderTop: open ? '1px solid var(--border-subtle)' : 'none' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ ...TT.kpi }}>{feAuto(drain.monthly)}</span>
            <span style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>{PL ? PL.aMonth : 'τον μήνα · '}{feAuto(drain.yearly)}{PL ? PL.aYear : ' τον χρόνο'}</span>
          </div>
          {drain.line && <p style={{ ...TT.bodySm, margin: `${T.sp.xs}px 0 0`, color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>{PL ? PL.lostRentPlusFixed(feAuto(drain.rent), feAuto(fixed.monthly)) : drain.line}</p>}
        </div>
      )}
    </Panel>
  );
}

// ── Η καρτέλα ─────────────────────────────────────────────────────────────

/**
 * Το `key` δεν είναι διακοσμητικό: όταν αλλάξει χρήστης, ακίνητο ή κατάσταση,
 * ο πίνακας ξεκινά από την αρχή και ξαναδιαβάζει τη σωστή μνήμη, αντί να
 * κρατήσει τα τσεκαρισμένα του προηγούμενου ακινήτου.
 */
export default function TabPlan<P extends PlanProperty>(props: {
  propertyId: string;
  userId: string;
  status: PropertyStatus;
  property: P;
  /** Ανοίγει τα στοιχεία του ακινήτου· λείπει όταν ο χρήστης μόνο διαβάζει. */
  onEdit?: (focus: 'basics' | null) => void;
}) {
  return <PlanScreen key={`${props.userId}:${props.propertyId}:${props.status}`} {...props} />;
}

function PlanScreen<P extends PlanProperty>({ propertyId, userId, status, property, onEdit }: {
  propertyId: string;
  userId: string;
  status: PropertyStatus;
  property: P;
  onEdit?: (focus: 'basics' | null) => void;
}) {
  const PL = useAppEn('plan');
  const SH = useAppEn('shell');
  const ER = useAppEn('errors');
  // Τα αγγλικά μηνύματα φτάνουν στα εφέ και στις ενέργειες από ref: το λεξικό
  // φορτώνει μία φορά και δεν πρέπει να ξανατρέξει ούτε ανάγνωση ούτε εγγραφή.
  const en = useRef({ PL, SH, ER });
  useEffect(() => { en.current = { PL, SH, ER } });
  const failIn = useCallback((msg: (P: NonNullable<typeof PL>) => string) => {
    const { PL: P, ER: E } = en.current;
    return P && E ? (e: unknown) => E.failed(msg(P), e) : undefined;
  }, []);
  const base = `pos-plan-${userId}-${propertyId}`;

  // Η οθόνη ανοίγει άδεια και γεμίζει μόλις απαντήσει η βάση. Δεν αντιγράφει
  // τοπικές τιμές ως «προσωρινή αλήθεια»: θα έδειχνε βήματα τσεκαρισμένα και
  // μετά από ένα δευτερόλεπτο θα τα ξετσέκαρε μπροστά στα μάτια του χρήστη.
  const [done, setDone] = useState<string[]>([]);
  const [kind, setKind] = useState<DisputeKind>('unknown');
  const [costs, setCosts] = useState<VacancyCostInput>({});
  const [loanAmount, setLoanAmount] = useState<number | null>(null);
  // ΤΟ «ΚΑΘΑΡΟ ΕΣΟΔΟ» ΧΡΕΩΝΕ ΠΑΝΤΑ ΜΕΣΙΤΗ, ΧΩΡΙΣ ΝΑ ΤΟ ΛΕΕΙ. Η `saleEstimate`
  // δέχεται `useAgent` με προεπιλογή «ναι» και καλούνταν χωρίς όρισμα. Στην
  // ίδια οθόνη ο χρήστης καλείται να διαλέξει ΑΚΡΙΒΩΣ ΑΥΤΟ: «Με μεσίτη» ή «Μόνος
  // σου». Του δείχναμε το καθαρό ποσό της μίας επιλογής και το παρουσιάζαμε ως
  // το καθαρό ποσό της πώλησης. Τώρα το νούμερο ακολουθεί την επιλογή.
  const [useAgent, setUseAgent] = useState(true);

  // ΤΟ ΣΧΕΔΙΟ ΟΛΟΚΛΗΡΟ, ΣΕ ΑΝΑΦΟΡΑ. Η οθόνη δείχνει ΜΙΑ κατάσταση ακινήτου, η
  // γραμμή όμως κρατά όλες: χωρίς αυτό, μια αποθήκευση από την «ανακαίνιση» θα
  // έσβηνε ό,τι είχε τσεκαριστεί όσο ήταν «κενό».
  const whole = useRef<PlanState>(EMPTY_PLAN);
  const [loaded, setLoaded] = useState(false);

  // ── ΤΙ ΕΙΝΑΙ ΑΝΟΙΧΤΟ ─────────────────────────────────────────────────────
  // ΔΥΟ ΚΑΤΑΣΤΑΣΕΙΣ, ΟΧΙ ΕΞΙ. Ήταν `openStep`, `shutGroups`, `openFund`,
  // `openOption`, `refOpen`, `openRef`: έξι μεταβλητές για να θυμούνται ποια
  // παράγραφος είναι ανοιχτή σε πέντε λίστες. Οι παράγραφοι έφυγαν από την
  // επιφάνεια και μαζί τους οι τέσσερις καταστάσεις. Μένουν οι δύο ΛΙΣΤΕΣ που
  // όντως ανοίγουν και κλείνουν: οι ομάδες της σειράς και ο φάκελος αναφοράς.
  const [shutGroups, setShutGroups] = useState<Record<string, boolean>>({});
  const [refOpen, setRefOpen] = useState(false);

  // ══ ΠΟΙΑ ΒΗΜΑΤΑ ΕΧΟΥΝ ΗΔΗ ΓΙΝΕΙ ΕΡΓΑΣΙΕΣ ═════════════════════════════════
  // Διαβάζεται ΜΙΑ φορά, από τη βάση, με πρόθεμα `plan:`. Χωρίς αυτό το κουμπί
  // θα έλεγε «Πρόσθεσε στις Εργασίες» και μετά από ανανέωση σελίδας θα το ξανάλεγε
  // για εργασία που υπάρχει ήδη — δηλαδή θα υποσχόταν κάτι που δεν θα έκανε.
  const [pushedIds, setPushedIds] = useState<string[]>([]);
  // Για ποιο ακίνητο διαβάστηκε ΕΠΙΤΥΧΩΣ τι υπάρχει ήδη στις Εκκρεμότητες. Ως
  // τότε το μαζικό κουμπί δεν φαίνεται: χωρίς αυτή τη γνώση θα έγραφε δεύτερη
  // φορά όσα μπήκαν σε προηγούμενη επίσκεψη.
  const [pushedFor, setPushedFor] = useState<string | null>(null);
  const [pushing, setPushing] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      const { rows, error } = await checklist.templateIdsWithError(createClient(), propertyId, userId, TASK_PREFIX);
      if (!alive || error) return;
      setPushedIds(rows.map(r => r.template_id).filter((t): t is string => !!t).map(t => t.slice(TASK_PREFIX.length)));
      setPushedFor(propertyId);
    })().catch(() => { /* η ανάγνωση δεν πρέπει να μπλοκάρει την οθόνη */ });
    return () => { alive = false };
  }, [propertyId, userId]);

  // ══ ΤΟ ΒΗΜΑ ΓΙΝΕΤΑΙ ΕΡΓΑΣΙΑ, ΜΕ ΟΛΑ ΤΑ ΣΥΜΦΡΑΖΟΜΕΝΑ ΤΟΥ ══════════════════
  // Η σημείωση κουβαλά ό,τι ξέρει το βήμα και δεν χωρά στον τίτλο: τι σημαίνει,
  // πότε γίνεται, τι κοστίζει αν παραλειφθεί. Χωρίς αυτά, στις Εργασίες θα
  // έφτανε μια προστακτική χωρίς συμφραζόμενα.
  // ═══ ΕΝΑ ΚΟΥΜΠΙ ΓΙΑ ΟΛΗ ΤΗ ΣΕΙΡΑ («πιο απλό», 29/11/2026) ════════════════
  // Ηταν «Πρόσθεσε στις Εκκρεμότητες» κάτω από το επόμενο βήμα, ένα ένα. Τώρα
  // «Βάλ' τα στις Εκκρεμότητες (N)» πάνω από τη σειρά: όσα βήματα δεν έγιναν
  // και δεν είναι ήδη εκεί, μαζί, χωρίς προθεσμία (καμία δεν επινοείται). Ο
  // διπλός έλεγχος με `template_id` μένει: δεύτερο πάτημα δεν διπλασιάζει. Η
  // αναίρεση τα βγάζει ξανά, όσα μπήκαν τώρα και μόνο αυτά.
  const pushAll = useCallback(async (steps: readonly Step[]) => {
    if (!steps.length) return;
    setPushing(true);
    try {
      const db = createClient();
      const ok = await saved('Οι εργασίες δεν δημιουργήθηκαν', checklist.addMany(db, steps.map(step => ({
        property_id: propertyId, user_id: userId, status: 'pending', completed: false,
        template_id: `${TASK_PREFIX}${step.id}`, category: 'legal', priority: 'normal',
        recurring: 'none', due_date: null,
        note: [step.detail, step.when && `Πότε: ${step.when}`, step.cost && `Αν παραλειφθεί: ${step.cost}`].filter(Boolean).join('\n'),
        estimated_cost: 0, actual_cost: 0, sort_order: 0, description: step.title,
      }))), failIn(P => P.theTasksWerenT));
      if (!ok) return;
      const ids = steps.map(s => s.id);
      setPushedIds(prev => [...prev, ...ids.filter(id => !prev.includes(id))]);
      const { PL: P, SH: S } = en.current;
      notifyOk((P ? P.addedToWithNo(steps.length, S ? S.nav.checklist : navLabel('checklist')) : `Μπήκαν ${steps.length} στις ${navLabel('checklist')}, χωρίς προθεσμία`), { action: { label: (P ? P.undo : 'Αναίρεση'), onClick: () => {
        void (async () => {
          // Βγαίνουν από τη λίστα μόνο όσα σβήστηκαν πράγματι.
          const gone: string[] = [];
          for (const id of ids) if (await saved('Η εργασία δεν αφαιρέθηκε', checklist.removeByTemplate(db, propertyId, userId, `${TASK_PREFIX}${id}`), failIn(P => P.theTaskWasnT))) gone.push(id);
          setPushedIds(prev => prev.filter(x => !gone.includes(x)));
        })();
      } } });
    } finally {
      setPushing(false);
    }
  }, [propertyId, userId, failIn]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const db = createClient();
      const { plan: fromDb, error } = await planData.read(db, propertyId);
      // ΑΠΟΤΥΧΗΜΕΝΗ ΑΝΑΓΝΩΣΗ ΣΗΜΑΙΝΕΙ ΣΙΩΠΗ, ΟΧΙ ΑΔΕΙΟ ΣΧΕΔΙΟ. Το `loaded`
      // μένει ψευδές, οπότε καμία αποθήκευση δεν ξεκινά: αλλιώς η οθόνη θα
      // έγραφε το άδειο ΠΑΝΩ στη γραμμή που υπάρχει και ο χρήστης θα έχανε ό,τι
      // είχε τσεκάρει, χωρίς να το πατήσει ποτέ.
      if (error) { const P = en.current.PL; if (alive) notify((P ? P.thePlanDidnT : 'Το σχέδιο δεν φορτώθηκε. Δοκίμασε ανανέωση.')); return }
      let st = fromDb;
      const blank = Object.keys(st.done).length === 0 && !st.disputeKind
        && Object.keys(st.vacancyCosts).length === 0;
      if (blank) {
        const local = importLocal(base);
        if (local) {
          st = local;
          // Δεν φωνάζει και δεν μπλοκάρει: αν αποτύχει, η επόμενη επίσκεψη
          // ξαναβρίσκει τα τοπικά και ξαναπροσπαθεί.
          void planData.save(db, propertyId, userId, st);
        }
      }
      if (!alive) return;
      whole.current = st;
      setDone(st.done[status] ?? []);
      setKind((st.disputeKind ?? 'unknown') as DisputeKind);
      setCosts(st.vacancyCosts as VacancyCostInput);
      setUseAgent(st.useAgent);
      setLoaded(true);
    })().catch(() => { if (alive) setLoaded(true) });
    return () => { alive = false };
  }, [propertyId, userId, status, base]);

  // ══ Η ΑΠΟΘΗΚΕΥΣΗ: ΜΙΑ ΕΓΓΡΑΦΗ, ΜΕ ΑΝΑΣΑ ══════════════════════════════════
  // ΓΙΑΤΙ ΚΑΘΥΣΤΕΡΗΣΗ. Τα τέσσερα πεδία των παγίων γράφονται ψηφίο ψηφίο: χωρίς
  // ανάσα, ένα «1.250» είναι πέντε εγγραφές στη βάση για μία τιμή. Τα 700
  // χιλιοστά είναι πάνω από τον ρυθμό πληκτρολόγησης και κάτω από τον χρόνο που
  // χρειάζεται ο χρήστης για να φύγει από την οθόνη.
  //
  // ΚΑΙ ΓΡΑΦΕΤΑΙ ΟΛΟΚΛΗΡΟ ΤΟ ΣΧΕΔΙΟ, ΟΧΙ Η ΑΛΛΑΓΗ. Η γραμμή είναι ένα έγγραφο:
  // «διάβασε, άλλαξε, γράψε» σε τρία γρήγορα τσεκαρίσματα θα έχανε τα δύο.
  useEffect(() => {
    if (!loaded) return;
    // ΚΑΤΑΣΤΑΣΗ ΧΩΡΙΣ ΤΣΕΚΑΡΙΣΜΕΝΟ ΒΗΜΑ ΔΕΝ ΓΡΑΦΕΤΑΙ ΚΑΘΟΛΟΥ. Με άδειο πίνακα,
    // ένα ακίνητο που απλώς άνοιξε την καρτέλα θα διέφερε από τη γραμμή του και
    // θα προκαλούσε εγγραφή σε κάθε επίσκεψη. Ιδιος κανόνας με το `readDone`,
    // που ήδη πετά τις άδειες λίστες: το έγγραφο λέει μόνο ό,τι έγινε.
    const nextDone = { ...whole.current.done };
    if (done.length) nextDone[status] = done; else delete nextDone[status];
    const next: PlanState = {
      done: nextDone,
      disputeKind: kind === 'unknown' ? null : kind,
      vacancyCosts: costs as Record<string, number>,
      useAgent,
    };
    // ΚΑΙ ΚΑΜΙΑ ΕΓΓΡΑΦΗ ΧΩΡΙΣ ΑΛΛΑΓΗ. Μόλις φορτώσει η γραμμή, το `loaded`
    // αλλάζει και το εφέ τρέχει μία φορά με ό,τι μόλις διάβασε: χωρίς αυτή τη
    // σύγκριση, κάθε άνοιγμα της καρτέλας θα έγραφε πίσω τα ίδια δεδομένα και
    // το `updated_at` θα σήμαινε «κάποιος την άνοιξε», όχι «κάτι άλλαξε».
    if (JSON.stringify(next) === JSON.stringify(whole.current)) return;
    whole.current = next;
    const t = setTimeout(() => {
      void saved('Το σχέδιο δεν αποθηκεύτηκε', planData.save(createClient(), propertyId, userId, next), failIn(P => P.thePlanWasnT));
    }, 700);
    return () => clearTimeout(t);
  }, [loaded, done, kind, costs, useAgent, status, propertyId, userId, failIn]);

  const toggle = useCallback((id: string) => {
    setDone(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }, []);

  const pickKind = useCallback((k: DisputeKind) => { setKind(k); }, []);

  const setCost = useCallback((field: keyof VacancyCostInput, v: number | undefined) => {
    setCosts(prev => ({ ...prev, [field]: v }));
  }, []);

  // ΤΙ ΙΣΧΥΕΙ ΓΙΑ ΣΕΝΑ: ο ΕΝΦΙΑ από την ίδια μηχανή και τα ίδια στοιχεία με το
  // κόστος του κενού μήνα (VacancyPanel). Οσο φορτώνουν οι ρυθμίσεις, χωρίς ποσό.
  const [guideEnfiaSettings, , guideEnfiaLoading] = useEnfiaSettings(propertyId, userId);
  const guideEnfiaCounts = useEnfiaInstalmentCounts(propertyId, userId);
  const guideEnfia = useMemo(() => (guideEnfiaLoading ? null : {
    settings: guideEnfiaSettings,
    facts: {
      stored: property.enfia ?? null, value: property.value ?? null,
      objValue: property.obj_value == null ? null : Number(property.obj_value),
      sqm: property.sqm ?? null, yearBuilt: property.year_built ?? null, floor: property.floor ?? null,
      propType: property.prop_type ?? null, ownershipPct: property.ownership == null ? null : Number(property.ownership),
      postalCode: property.postal_code ?? null, instalmentCounts: guideEnfiaCounts,
    },
  }), [guideEnfiaLoading, guideEnfiaSettings, guideEnfiaCounts, property.enfia, property.value, property.obj_value, property.sqm,
    property.year_built, property.floor, property.prop_type, property.ownership, property.postal_code]);

  const planGr = useMemo(() => planFor({
    status, done, disputeKind: kind,
    sqm: property.sqm ?? null,
    value: property.value ?? null,
    yearBuilt: property.year_built ?? null,
  }), [status, done, kind, property.sqm, property.value, property.year_built]);
  // ΣΤΑ ΑΓΓΛΙΚΑ ΤΟ ΙΔΙΟ ΣΧΕΔΙΟ ΜΕ ΑΓΓΛΙΚΕΣ ΛΕΞΕΙΣ (lib/i18n/en/app/plan.ts).
  // Οι εργασίες που μπαίνουν στις Εκκρεμότητες γράφονται στη βάση, οπότε
  // παίρνουν πάντα το ελληνικό κείμενο, όπως κάθε αποθηκευμένη εγγραφή.
  const plan = useMemo(() => (planGr && PL ? PL.translate(planGr) : planGr), [planGr, PL]);

  const sale = useMemo(() => saleEstimate(property.value ?? 0, { useAgent }), [property.value, useAgent]);
  // Ενδεικτική δόση επισκευαστικού: το τοκοχρεολύσιο έρχεται από το lib/loans και
  // το επιτόκιο δηλώνεται ρητά ως υπόθεση, ακριβώς κάτω από τον αριθμό.
  const loan = useMemo(() => renovationLoan(loanAmount ?? 0, ASSUMED_RATE_PCT, ASSUMED_YEARS), [loanAmount]);

  // Καρτέλα που δεν αφορά αυτή την κατάσταση δεν πρέπει να είναι ορατή (το κρίνει
  // το lib/property/visibility). Αν παρ' όλα αυτά αποδοθεί, δεν σκάει και δεν
  // επινοεί περιεχόμενο.
  if (!plan) return null;

  const checked = new Set(done);
  const isDispute = plan.status === 'disputed';
  const groups = groupSteps(plan.steps);
  // Όσα βήματα δεν έγιναν και δεν μπήκαν ακόμη στις Εκκρεμότητες.
  const toPush = (planGr ?? plan).steps.filter(s => !checked.has(s.id) && !pushedIds.includes(s.id));

  /**
   * Ένα βήμα πάνω στη ράγα.
   *
   * Η ράγα είναι δύο κομμάτια γραμμής μέσα στην πρώτη στήλη: ένα κοντό από πάνω
   * (μόνο αν υπάρχει προηγούμενο βήμα) και ένα που τεντώνεται ως το κάτω άκρο
   * της γραμμής (μόνο αν υπάρχει επόμενο). Έτσι δεν προεξέχει στο πρώτο και στο
   * τελευταίο βήμα.
   *
   * ΤΟ ΚΟΥΜΠΙ ΕΙΝΑΙ 44 ΕΠΙ 44, ΤΟ ΣΗΜΑΔΙ 20 ΕΠΙ 20. Ο κρίκος είναι ο μόνος
   * στόχος αφής της γραμμής και ήταν όσο και το σχήμα του, δηλαδή στο μισό του
   * ορίου. Το πλάτος βγαίνει έξω από τη στήλη με αρνητικό περιθώριο, ώστε η ράγα
   * να μείνει ακριβώς εκεί που ήταν και η γραμμή να μη μετακινηθεί ούτε κατά ένα.
   */
  const stepRow = (s: Step, first: boolean, last: boolean) => {
    const on = checked.has(s.id);
    const isNext = plan.next?.id === s.id;
    const rail: CSSProperties = { width: 1, background: 'var(--border-subtle)' };
    return (
      <div key={s.id} style={{ display: 'grid', gridTemplateColumns: '20px minmax(0, 1fr)', gap: 14, alignItems: 'stretch' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ ...rail, flex: '0 0 14px', opacity: first ? 0 : 1 }} />
          {/* ΤΟ ΚΟΥΜΠΙ ΕΙΝΑΙ 44 ΚΑΙ ΚΑΤΑΛΑΜΒΑΝΕΙ 20. Το αρνητικό περιθώριο των
              12 βγάζει τη ζώνη αφής έξω από τη ροή και προς τις τέσσερις
              πλευρές: η στήλη μένει 20 φαρδιά, οι δύο ράγες ακουμπούν ακριβώς
              στα άκρα του κρίκου και η γραμμή δεν μετακινείται ούτε κατά ένα.
              Χωρίς αυτό, γύρω από κάθε κρίκο έμενε κενό δώδεκα εικονοστοιχείων
              και η συνεχής ράγα διαβαζόταν ως διακεκομμένη. */}
          {/* Μένει χειροποίητο: το IconBtn δεν παίρνει ούτε aria-pressed ούτε το αρνητικό περιθώριο των 12 που κρατά τη ράγα συνεχή. */}
          <button type="button" onClick={() => toggle(s.id)} aria-pressed={on}
            aria-label={on ? (PL ? PL.undo2(s.title) : `Αναίρεση: ${s.title}`) : (PL ? PL.done(s.title) : `Ολοκληρώθηκε: ${s.title}`)}
            style={{
              background: 'none', border: 'none', padding: 0, cursor: 'pointer', lineHeight: 0,
              width: 44, height: 44, margin: -12, flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
            <Check on={on} next={isNext} />
          </button>
          <div style={{ ...rail, flex: 1, opacity: last ? 0 : 1 }} />
        </div>
        {/* ΜΙΑ ΣΤΗΛΗ, ΟΧΙ ΔΕΥΤΕΡΗ ΣΕΙΡΑ ΠΛΕΓΜΑΤΟΣ. Το κουμπί της πράξης μπήκε
            πρώτα ως ξεχωριστό κελί με `gridColumn: 2`: αυτό ανοίγει ΔΕΥΤΕΡΗ
            σειρά, η στήλη της ράγας μένει άδεια εκεί και η συνεχής γραμμή
            σπάει ακριβώς στο βήμα που κοιτάζει ο χρήστης — φωτογραφημένο στα
            375. Το κελί είναι ένα· ό,τι ανήκει στο βήμα ζει μέσα του. */}
        <div>
        <div className="plan-row plan-row-step">
          <span style={{ minWidth: 0 }}>
            {/* ΤΟ ΒΑΡΟΣ ΓΥΡΙΣΕ ΕΔΩ, ΓΙΑΤΙ ΕΔΩ ΕΙΝΑΙ ΤΟ ΒΗΜΑ. Είχε φύγει όσο μια
                κάρτα από πάνω ξανάγραφε τον ίδιο τίτλο· η κάρτα έφυγε και το
                τυπογραφικό βάρος ξαναγίνεται το μόνο σήμα του επόμενου. */}
            <RowTitle state={on ? 'done' : isNext ? 'next' : 'plain'} text={s.title}
              hint={{ label: (PL ? PL.whatItMeans(s.title) : `Τι σημαίνει: ${s.title}`), body: <Tip lead={s.detail} rows={[[(PL ? PL.when : 'Πότε'), s.when], [(PL ? PL.ifSkipped : 'Αν παραλειφθεί'), s.cost]]} /> }} />
            {/* Στο τηλέφωνο ο ρόλος γίνεται υπότιτλος του βήματος (globals.css,
                `.plan-tag-sub`), σε πεζά, ώστε να μη διαβάζεται ως επικεφαλίδα. */}
            {/* Ο ΡΟΛΟΣ ΛΕΓΕΤΑΙ ΜΟΝΟ ΟΤΑΝ ΔΕΝ ΕΙΣΑΙ ΕΣΥ («πιο απλό», 29/11/2026):
                «Εσύ» κάτω από κάθε δεύτερο βήμα ήταν η πιο συχνή λέξη της οθόνης. */}
            {s.who !== 'you' && <span className="plan-tag-sub" style={{ ...TT.caption, color: 'var(--text-tertiary)' }}>{PL ? PL.actor[s.who] : ACTOR_LABEL[s.who]}</span>}
          </span>
          {s.who !== 'you' ? <Tag>{PL ? PL.actor[s.who] : ACTOR_LABEL[s.who]}</Tag> : <span />}
        </div>
        </div>
      </div>
    );
  };

  return (
    <div style={pageShell('form')}>
      {/* ── Η ΚΕΦΑΛΙΔΑ ────────────────────────────────────────────────────
          ΗΤΑΝ ΔΥΟ ΚΕΦΑΛΙΔΕΣ ΚΑΙ Η ΚΑΤΑΣΤΑΣΗ ΓΡΑΦΟΤΑΝ ΔΥΟ ΦΟΡΕΣ. Η σελίδα
          τύπωνε από πάνω «ΑΞΙΟΠΟΙΗΣΗ ΑΚΙΝΗΤΟΥ / Κενό· πώς θα μισθωθεί ή θα
          αξιοποιηθεί» και αμέσως μετά η καρτέλα τύπωνε «ΚΕΝΟ · Όνομα» και τον
          δικό της τίτλο: τέσσερα μπλοκ επικεφαλίδας στη σειρά, με τη λέξη
          «Κενό» δύο φορές μέσα σε εξήντα εικονοστοιχεία. Μία κεφαλίδα, από το
          κοινό PageTitle που χρησιμοποιούν οι άλλες έντεκα καρτέλες.

          ΚΑΙ Η ΚΑΤΑΣΤΑΣΗ ΕΦΥΓΕ ΑΠΟ ΤΟ ΥΠΕΡΤΙΤΛΟ (feedback χρήστη, 23/11/2026).
          «Αξιοποίηση · Προς πώληση» έγραφε ξανά ό,τι λέει το σήμα κατάστασης
          στην πάνω μπάρα, δίπλα στο όνομα του ακινήτου. Μένει το όνομα της
          καρτέλας, όπως σε κάθε άλλη. */}
      {/* ΕΝΑΣ ΤΙΤΛΟΣ («πιο απλό», 29/11/2026). Ηταν υπέρτιτλος «Αξιοποίηση»,
          τίτλος-πρόταση και εισαγωγική παράγραφος: τρία μπλοκ πριν από το πρώτο
          νούμερο. Ο αριθμός του κενού, από κάτω, λέει ό,τι έλεγε η πρόταση. */}
      <PageTitle title={SH ? SH.nav.plan : navLabel('plan')} />

      {/* ── ΤΙ ΕΙΔΟΥΣ ΕΚΚΡΕΜΟΤΗΤΑ: αλλάζει ΟΛΗ τη σειρά, άρα ρωτιέται πρώτο ──
          Ο υπότιτλος ήταν η εξήγηση του ΕΠΙΛΕΓΜΕΝΟΥ είδους, τυπωμένη κάτω από
          τον τίτλο της ενότητας: δηλαδή μια πρόταση που άλλαζε ανάλογα με το
          ποια πιλούλα είναι πατημένη, δεκαπέντε εικονοστοιχεία μακριά της. Πάει
          στο κυκλάκι της, όπου διαβάζεται δίπλα στο πράγμα που περιγράφει. */}
      {isDispute && (
        <Panel label={PL ? PL.whatKindOfDispute : 'Τι είδους εκκρεμότητα είναι'}
          info={<InfoHint label={PL ? PL.whatEachKindMeans : 'Τι σημαίνει κάθε είδος'}>
            <Tip rows={DISPUTE_KINDS.map(k => (PL ? PL.disputeKinds[k.key] : [k.label, k.hint] as const))} />
          </InfoHint>}>
          {/* ΕΞΙ ΠΙΛΟΥΛΕΣ ΣΤΟΙΒΑΓΜΕΝΕΣ ΕΓΙΝΑΝ ΕΝΑΣ ΕΠΙΛΟΓΕΑΣ (14/11/2026). Μία
              απάντηση από έξι, με λεκτικά τεσσάρων και πέντε λέξεων: στο κινητό
              έπιαναν έξι σειρές άνισου πλάτους και η κάρτα 650 εικονοστοιχεία.
              Ο κανόνας της εφαρμογής: μία επιλογή από τέσσερις ή περισσότερες
              είναι επιλογέας (scripts/guard-choice-chips.mjs). Ίδιες τιμές, ίδια
              προεπιλογή, ίδιο `pickKind`· τι σημαίνει το καθένα το λέει το ⓘ. */}
          <div className="choice-select">
            <CustomSelect ariaLabel={PL ? PL.whatKindOfDispute : 'Τι είδους εκκρεμότητα είναι'} value={kind}
              onChange={v => pickKind(v as DisputeKind)}
              options={DISPUTE_KINDS.map(k => ({ value: k.key, label: PL ? PL.disputeKinds[k.key][0] : k.label }))} />
          </div>
        </Panel>
      )}

      {/* ── ΤΙ ΙΣΧΥΕΙ ΓΙΑ ΣΕΝΑ: μετά το είδος της εκκρεμότητας, γιατί εξαρτάται από αυτό ── */}
      <StatusGuideCard status={status} disputeKind={kind} enfia={guideEnfia}
        sqm={property.sqm ?? null} propType={property.prop_type ?? null} />

      {/* ── ΤΟ ΝΟΥΜΕΡΟ ΤΟΥ ΚΕΝΟΥ: χωρίς αυτό, οι επιλογές μοιάζουν ίδιες ───
          ΤΑ ΤΕΣΣΕΡΑ ΠΕΔΙΑ ΜΕΝΟΥΝ ΑΝΟΙΧΤΑ ΟΣΟ ΔΕΝ ΕΧΟΥΝ ΑΠΑΝΤΗΣΗ. Μόλις υπάρχει
          νούμερο, η φόρμα δεν έχει τι άλλο να πει: μαζεύεται και μένει το
          αποτέλεσμα, που είναι και ο λόγος που ζητήθηκαν. */}
      {plan.status === 'vacant' && (
        <VacancyPanel propertyId={propertyId} userId={userId} property={property} own={costs} loaded={loaded} setCost={setCost} />
      )}
      {plan.status === 'vacant' && onEdit && (
        <LeasePath propertyId={propertyId} userId={userId} propType={property.prop_type} peaExpiry={property.pea_expiry} vacant
          tenant={null} rentPaid={false} onStep={k => onEdit(k === 'pea' ? 'basics' : null)} />
      )}

      {/* ── Η ΣΕΙΡΑ ──────────────────────────────────────────────────────
          Ο ΥΠΟΤΙΤΛΟΣ ΕΦΥΓΕ ΟΛΟΚΛΗΡΟΣ ΚΑΙ ΔΕΝ ΠΗΓΕ ΟΥΤΕ ΣΕ ΚΥΚΛΑΚΙ. Έγραφε
          «από πάνω προς κάτω· ό,τι είναι πιο πάνω εμποδίζει ό,τι είναι πιο
          κάτω», δηλαδή περιέγραφε με λόγια τη ράγα που περνά μπροστά από τα
          μάτια του χρήστη και ενώνει τα δώδεκα κουτάκια. Η ράγα το λέει
          καλύτερα, χωρίς λέξη. Ένα κυκλάκι που επαναλαμβάνει ό,τι δείχνει το
          σχήμα δεν είναι διακριτικότητα, είναι η ίδια επανάληψη πιο μικρή. */}
      <Panel
        label={PL ? PL.theOrder : 'Η σειρά'}
        right={
          /* Η ΠΡΟΟΔΟΣ ΖΕΙ ΣΤΗΝ ΕΠΙΚΕΦΑΛΙΔΑ ΤΟΥ ΠΡΑΓΜΑΤΟΣ ΠΟΥ ΜΕΤΡΑΕΙ. Ήταν δικό
             της μπλοκ κάτω από την εισαγωγή, με δικό του περιθώριο: μια γραμμή
             τριών εικονοστοιχείων που κόστιζε εξήντα κατακόρυφα και μετρούσε
             βήματα που εμφανίζονταν εκατόν πενήντα εικονοστοιχεία πιο κάτω.
             Στο μηδέν η μπάρα δεν σχεδιάζεται: άδειο αυλάκι δίπλα σε ένα «0 από
             12» δεν δείχνει πρόοδο, δείχνει ότι δεν υπάρχει.

             ΚΑΙ ΤΟ «ΟΛΟΚΛΗΡΩΜΕΝΑ» ΕΦΥΓΕ. Δίπλα σε μπάρα προόδου, το «0 από 12»
             δεν χρειάζεται ουσιαστικό για να διαβαστεί. */
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            {plan.progress.done > 0 && (
              <Bar pct={plan.progress.pct} height={3} tone="var(--text-primary)" label={PL ? PL.planProgress : 'Πρόοδος σχεδίου'} style={{ width: 88 }} />
            )}
            <span style={{ ...TT.caption, color: 'var(--text-tertiary)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
              {plan.progress.done}{PL ? PL.of : ' από '}{plan.progress.total}
            </span>
          </div>
        }>
        {pushedFor === propertyId && toPush.length > 0 && (
          // `act-row`: στο τηλέφωνο σε όλο το πλάτος της κάρτας (νοικοκύρεμα, 21/12/2026).
          <div className="act-row" style={{ marginBottom: T.sp.md }}>
            <Btn onClick={() => pushAll(toPush)} disabled={pushing}>{(PL ? PL.addThemTo(SH ? SH.nav.checklist : navLabel('checklist'), toPush.length) : `Βάλ’ τα στις ${navLabel('checklist')} (${toPush.length})`)}</Btn>
          </div>
        )}
        {groups.map((g, gi) => {
          const doneHere = g.items.filter(s => checked.has(s.id)).length;
          const finished = doneHere === g.items.length;
          const shut = g.group ? shutGroups[g.group] ?? finished : false;
          return (
            <div key={g.group ?? `g${gi}`} style={{ marginTop: g.group && gi > 0 ? T.sp.lg : 0 }}>
              {g.group && (
                /* Η ομάδα κουβαλά και τη μέτρησή της: τέσσερα βήματα «πριν
                   ξεκινήσεις» με τα δύο τσεκαρισμένα είναι διαφορετική εικόνα
                   από τέσσερα άθικτα, χωρίς να μετρήσει κανείς κουτάκια. */
                <button type="button" className="acc-toggle" aria-expanded={!shut} aria-label={g.group}
                  onClick={() => setShutGroups(prev => ({ ...prev, [g.group as string]: !shut }))}
                  style={{
                    ...ROW_BLEED, display: 'flex', alignItems: 'center', gap: 10, width: 'calc(100% + 24px)',
                    minHeight: 44, textAlign: 'left', cursor: 'pointer', background: 'none',
                    border: 'none', opacity: finished ? 0.5 : 1, transition: 'opacity .15s',
                  }}>
                  <span style={{ ...TT.label, fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', flex: 1, minWidth: 0 }}>{g.group}</span>
                  <span style={{ ...TT.caption, color: 'var(--text-tertiary)', fontVariantNumeric: 'tabular-nums' }}>
                    {doneHere}{PL ? PL.of : ' από '}{g.items.length}
                  </span>
                  <Caret open={!shut} />
                </button>
              )}
              {!shut && g.items.map((s, i) => stepRow(s, i === 0, i === g.items.length - 1))}
            </div>
          );
        })}
        {!plan.next && (
          <div style={{ marginTop: T.sp.lg, paddingTop: T.sp.lg, borderTop: '1px solid var(--border-subtle)' }}>
            <div style={{ ...TT.h2 }}>{PL ? PL.nothingIsLeftOpen : 'Δεν μένει κάτι ανοιχτό.'}</div>
            <div style={{ ...TT.bodySm, color: 'var(--text-secondary)', marginTop: 6 }}>{PL ? PL.youHaveBeenThrough : 'Πέρασες όλη τη σειρά. Αν άλλαξε κάτι στο ακίνητο, άλλαξε και την κατάστασή του: αυτή η καρτέλα υπάρχει για όσο διαρκεί η μεταβατική περίοδος, όχι για πάντα.'}</div>
          </div>
        )}
      </Panel>

      {/* ── Η ΣΥΓΚΡΙΣΗ, ΩΣ ΠΡΑΓΜΑΤΙΚΟΣ ΠΙΝΑΚΑΣ ──────────────────────────────
          ΗΤΑΝ ΠΛΕΓΜΑ ΑΠΟ span. Τέσσερις στήλες επί έξι επιλογές είναι είκοσι
          τέσσερα κελιά που ΜΟΙΑΖΑΝ πίνακας χωρίς να είναι: η κεφαλίδα ήταν
          `aria-hidden` και κάθε κελί κουβαλούσε κρυφό αντίγραφο της λέξης του
          άξονα («Λίγος κόπος») για να ακούγεται σωστά — δεκαοκτώ αντίγραφα για
          τρεις λέξεις. Δηλαδή, γραμμένη στο χέρι, η δουλειά ενός `<th scope>`.

          Τώρα το λέει η δομή: `<th scope="col">` για τον άξονα του πίνακα και
          `<th scope="row">` για την επιλογή. Τα κρυφά αντίγραφα έφυγαν επειδή
          έλεγαν ό,τι λέει πια το `scope` — ούτε λέξη παραπάνω. */}
      {/* ΚΛΕΙΣΤΕΣ, ΜΙΑ ΓΡΑΜΜΗ («πιο απλό», 29/11/2026): έξι επιλογές με τρεις
          άξονες η καθεμιά ήταν η μισή οθόνη πριν καν διαλέξεις. Ανοίγουν όταν
          τις ζητήσεις· τι σημαίνει η καθεμιά το λέει το ⓘ της. */}
      {plan.options.length > 0 && (
        <Card pad="lg" gap={false} style={{ marginBottom: T.sp.lg }}>
        <Disclosure heading={2} lazy summary={plan.optionsTitle} meta={plan.options.length}>
          {/* ΤΟ ΠΛΑΙΣΙΟ ΤΟ ΔΙΝΕΙ ΗΔΗ Η ΚΑΡΤΑ ΤΗΣ ΕΝΟΤΗΤΑΣ: δεύτερο `.po-table-box`
              θα έβαζε περίγραμμα μέσα σε περίγραμμα. Το ελάχιστο πλάτος είναι
              άθροισμα, όχι εκτίμηση: οι 92 + 92 + 172 του παλιού πλέγματος κάνουν
              356 κειμένου, το γέμισμα των 28 επί τέσσερις στήλες άλλα 112 — και η
              στήλη του ονόματος θέλει 232 για να χωρά σε δύο γραμμές το
              «Παραχώρηση σε δικό σου άνθρωπο». Σύνολο 700. */}
          <div className="po-scroll-x plan-opt-table">
            <table className="po-table tbl-fixed" style={{ ['--tbl-min' as string]: '700px' }}>
              {/* Ονομα για τον αναγνώστη οθόνης, χωρίς ταινία τίτλου: την ίδια
                  λέξη τη γράφει ήδη η επικεφαλίδα της ενότητας από πάνω. */}
              <caption className="sr-only">{plan.optionsTitle}</caption>
              <colgroup>
                <col />
                <col style={{ width: '120px' }} />
                <col style={{ width: '120px' }} />
                <col style={{ width: '200px' }} />
              </colgroup>
              <thead>
                <tr>
                  {/* Το κενό κελί της γωνίας: υπάρχει για τη δομή, δεν λέει τίποτα. */}
                  <th scope="col"><span className="sr-only">{PL ? PL.option : 'Επιλογή'}</span></th>
                  <th scope="col">{PL ? PL.effort2 : 'Κόπος'}</th>
                  <th scope="col">{PL ? PL.risk2 : 'Ρίσκο'}</th>
                  <th scope="col">{PL ? PL.time : 'Χρόνος'}</th>
                </tr>
              </thead>
              <tbody>
                {plan.options.map((o: Option) => (
                  <tr key={o.id}>
                    <th scope="row">
                      <RowTitle state="plain" text={o.title}
                        hint={{ label: (PL ? PL.whatItMeans2(o.title) : `Τι σημαίνει: ${o.title}`), body: <Tip lead={o.payoff} rows={[[(PL ? PL.suitsYouIf : 'Ταιριάζει αν'), o.fits], [(PL ? PL.whatYouPay : 'Τι πληρώνεις'), o.cost]]} /> }} />
                    </th>
                    <td style={AXIS_CELL}>{PL ? PL.effort[o.effort] : EFFORT_LABEL[o.effort]}</td>
                    <td style={AXIS_CELL}>{PL ? PL.risk[o.risk] : RISK_LABEL[o.risk]}</td>
                    <td style={AXIS_CELL}>{o.speed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* ΣΤΟ ΤΗΛΕΦΩΝΟ Ο ΠΙΝΑΚΑΣ ΓΙΝΕΤΑΙ ΛΙΣΤΑ. Τα 700 του πίνακα μέσα σε
              κάρτα ~330 άφηναν ορατό μόνο τον «Κόπο»· το «Ρίσκο» και ο «Χρόνος»
              έμεναν εκτός οθόνης, χωρίς τίποτα να λέει ότι η γραμμή κυλά. Κάτω
              από τα 560 κάθε επιλογή είναι ο τίτλος της και μία γραμμή με τους
              τρεις άξονες. Ποιο από τα δύο φαίνεται το ορίζει το globals.css. */}
          <ul className="plan-opt-list">
            {plan.options.map((o: Option, i) => (
              <li key={o.id} style={{ padding: '10px 0', borderTop: i === 0 ? 'none' : '1px solid var(--border-subtle)' }}>
                <RowTitle state="plain" text={o.title}
                  hint={{ label: (PL ? PL.whatItMeans3(o.title) : `Τι σημαίνει: ${o.title}`), body: <Tip lead={o.payoff} rows={[[(PL ? PL.suitsYouIf : 'Ταιριάζει αν'), o.fits], [(PL ? PL.whatYouPay : 'Τι πληρώνεις'), o.cost]]} /> }} />
                <div style={{ ...TT.caption, marginTop: 4 }}><Dots>{PL ? PL.effort3 : 'Κόπος: '}{PL ? PL.effort[o.effort] : EFFORT_LABEL[o.effort]}{PL ? PL.risk3 : ' · Ρίσκο: '}{PL ? PL.risk[o.risk] : RISK_LABEL[o.risk]}{PL ? PL.time2 : ' · Χρόνος: '}{o.speed}</Dots>
                </div>
              </li>
            ))}
          </ul>
        </Disclosure>
        </Card>
      )}

      {/* ── ΚΑΘΑΡΑ ΕΣΟΔΑ ΠΩΛΗΣΗΣ (όταν υπάρχει καταχωρημένη αξία) ────────── */}
      {plan.status === 'for_sale' && sale && (
        /* «ΚΑΘΑΡΑ ΕΣΟΔΑ ΠΩΛΗΣΗΣ» ΚΑΙ ΡΗΤΑ ΕΝΔΕΙΚΤΙΚΑ (feedback χρήστη, 23/11/2026).
           Το «Τι μένει καθαρό» δεν έλεγε καθαρό ΑΠΟ ΤΙ. Ο όρος του χρήστη το λέει·
           το «ενδεικτικά» μένει πάνω στο σύνολο, γιατί είναι εκτίμηση και δεν
           πρέπει να διαβάζεται ως βέβαιο ποσό. Ίδια ποσά, ίδιος υπολογισμός. */
        <Panel label={PL ? PL.netProceedsOfThe : 'Καθαρά έσοδα πώλησης'}
          info={<InfoHint label={PL ? PL.whatItIsBased : 'Πάνω σε τι υπολογίζεται'}>
            <Tip lead={(PL ? PL.anEstimateBasedOn(feAuto(sale.price)) : `Ενδεικτικά, με βάση την αξία που έχεις καταχωρήσει (${feAuto(sale.price)}).`)} />
          </InfoHint>}
          right={
            /* ΔΥΟ ΧΩΡΙΣΤΑ ΧΑΠΑΚΙΑ ΓΙΑ ΕΝΑ «Η ΤΟ ΕΝΑ Η ΤΟ ΑΛΛΟ». Η εφαρμογή έχει
               ήδη χειριστήριο γι' αυτό, το `SegmentControl`· και το χρησιμοποιεί
               σε δεκατέσσερις οθόνες: μία ράγα, το επιλεγμένο ανασηκωμένο μέσα
               της. Εδώ ήταν δύο ξεχωριστά κουμπιά με δικό τους περίγραμμα, που
               διαβάζονται ως δύο ενέργειες αντί για μία επιλογή. */
            /* ΚΑΙ ΔΕΝ ΣΥΡΡΙΚΝΩΝΕΤΑΙ. Μέσα στο δεξί κελί της κεφαλίδας το
               «Με μεσίτη» έσπαγε σε δύο σειρές ακόμη και στα 1.440, δίπλα σε
               «Μόνος σου» μίας: δύο επιλογές σε δύο ύψη. */
            <div style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
              <SegmentControl ariaLabel={PL ? PL.howYouSell : 'Πώς πουλάς'} value={useAgent ? 'agent' : 'owner'}
                onChange={v => setUseAgent(v === 'agent')}
                options={[{ value: 'agent', label: (PL ? PL.withAnAgent : 'Με μεσίτη') }, { value: 'owner', label: (PL ? PL.onYourOwn : 'Μόνος σου') }]} />
            </div>
          }>
          {sale.lines.map(gr => { const [label, note] = PL ? PL.saleLine(gr.label, gr.note) : [gr.label, gr.note]; return { ...gr, label, note } }).map((l, i) => (
            <div key={l.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderTop: i === 0 ? 'none' : '1px solid var(--border-subtle)' }}>
              {/* Η ΒΑΣΗ ΤΟΥ ΠΟΣΟΥ ΚΑΤΩ ΑΠΟ ΤΟ ΟΝΟΜΑ. Η σημείωση κάθε γραμμής
                  («Ενδεικτικά 2% + ΦΠΑ.», «Υποχρεωτικό στην πώληση.») υπήρχε στο
                  lib/accounting/transfer και πετιόταν στον δρόμο: «ΠΕΑ −150,00€»
                  χωρίς να λέει από πού βγαίνει. */}
              <span style={{ minWidth: 0 }}>
                <span style={{ ...TT.bodySm, color: 'var(--text-secondary)', display: 'block' }}>{l.label}</span>
                {l.note && <span style={{ ...TT.caption, color: 'var(--text-tertiary)', display: 'block', marginTop: 2 }}>{l.note}</span>}
              </span>
              {/* Το λογιστικό μείον γραφόταν με το χέρι, δίπλα σε `feAuto`, ενώ το
                  `feSigned` υπάρχει στο `lib/core/format` ακριβώς γι’ αυτό, με δικό
                  του test — και δεν το καλούσε ΚΑΝΕΝΑ σημείο της εφαρμογής. Μια
                  συνάρτηση που κανείς δεν χρησιμοποιεί δεν φυλάει τίποτα. */}
              <span style={{ ...TT.figure, fontSize: 'var(--fs-base)', color: 'var(--text-primary)' }}>{feSigned(-l.amount)}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, padding: '14px 0 0', borderTop: '1px solid var(--border-default)', marginTop: 4 }}>
            <span style={{ fontFamily: T.font.sans, fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--text-primary)' }}>{PL ? PL.netProceedsOfThe2 : 'Καθαρά έσοδα πώλησης, ενδεικτικά'}</span>
            <span style={{ ...TT.kpi, fontSize: 20 }}>{feAuto(sale.net)}</span>
          </div>
          {/* Η ΕΠΙΦΥΛΑΞΗ ΣΤΕΚΕΤΑΙ ΚΑΤΩ ΑΠΟ ΤΟ ΣΥΝΟΛΟ, ΟΧΙ ΠΙΣΩ ΑΠΟ ΤΟ ⓘ. Το
              `sale.note` είναι γραμμένο για να «εμφανίζεται πάντα»· κρυμμένο σε
              υπόδειξη, το ποσό διαβαζόταν ως καθαρό χωρίς φόρο υπεραξίας. */}
          <p style={{ ...TT.caption, margin: '8px 0 0', lineHeight: 1.55 }}>{PL ? PL.saleNote : sale.note}{PL ? PL.settleTheFinalAmount : ' Το τελικό ποσό με τον λογιστή ή τον συμβολαιογράφο.'}</p>
        </Panel>
      )}

      {/* ── ΠΟΙΟΣ ΜΠΟΡΕΙ ΝΑ ΠΛΗΡΩΣΕΙ ΤΙ (ανακαίνιση) ─────────────────────
          ΠΕΝΤΕ ΠΡΟΓΡΑΜΜΑΤΑ ΜΕ ΤΙΣ ΕΠΙΦΥΛΑΞΕΙΣ ΤΟΥΣ ΑΝΟΙΧΤΕΣ ΗΤΑΝ ΤΕΤΡΑΚΟΣΙΕΣ
          ΛΕΞΕΙΣ. Κλειστά, οι πέντε γραμμές απαντούν στο μόνο που ρωτάει κάποιος
          που μόλις έμαθε ότι υπάρχουν: ποια είναι, τι είδους χρήμα είναι και πού
          διαβάζονται οι όροι τους. */}
      {plan.funding.length > 0 && (
        <Panel label={PL ? PL.whoCanPayFor : 'Ποιος μπορεί να πληρώσει τι'}
          info={<InfoHint label={PL ? PL.whenARateIs : 'Πότε γράφεται ποσοστό'}>{PL ? PL.aRateIsShown : 'Ποσοστό γράφεται μόνο για τον κύκλο που έχει ΦΕΚ. Για τα υπόλοιπα προγράμματα οι όροι αλλάζουν σε κάθε κύκλο, γι’ αυτό τους διαβάζεις στην επίσημη σελίδα.'}</InfoHint>}>
          {/* ΟΤΙ ΕΚΛΕΙΣΕ ΠΑΕΙ ΤΕΛΕΥΤΑΙΟ ΚΑΙ ΤΟ ΛΕΕΙ (06/12/2026). Το «Ανακαινίζω 2026»
              έγραφε «Επιδότηση» δίπλα σε «Επίσημη σελίδα» δύο μήνες αφότου έκλεισε η
              βεβαίωση· τώρα η ετικέτα του λέει πότε έκλεισε. */}
          {fundingNow(plan.funding, athensToday()).map(({ f, closed, label }, i) => (
            <div key={f.id} className="plan-row plan-row-fund" style={{ borderTop: i === 0 ? 'none' : '1px solid var(--border-subtle)' }}>
              <span style={{ minWidth: 0 }}>
                <RowTitle state="plain" text={f.title}
                  hint={{ label: (PL ? PL.whatItMeans4(f.title) : `Τι σημαίνει: ${f.title}`), body: <Tip lead={f.what} rows={[[(PL ? PL.confirm : 'Επιβεβαίωσε'), f.confirm]]} /> }} />
              </span>
              <Tag>{closed && f.closedOn ? (PL ? PL.fundingClosed(grDate(f.closedOn)) : label) : PL ? PL.fundingKind[f.kind] : FUNDING_KIND_LABEL[f.kind]}</Tag>
              {/* ΔΥΟ ΜΠΛΕ ΣΤΗΝ ΙΔΙΑ ΟΘΟΝΗ ΚΑΙ ΤΟ ΕΝΑ ΕΙΧΕ ΔΗΛΩΣΕΙ ΑΠΟΚΛΕΙΣΤΙΚΟΤΗΤΑ.
                  Το σχόλιο στην κορυφή αυτού του αρχείου γράφει: «το μπλε εμφανίζεται
                  ΜΟΝΟ στην κύρια ενέργεια, ώστε το μάτι να ξέρει πάντα πού να πάει».
                  Και τέσσερις γραμμές πιο κάτω, ο σύνδεσμος του προγράμματος ήταν
                  `var(--info)` — άλλο μπλε, ίδια ένταση, σε ενότητα που δεν είναι
                  ενέργεια. Εδώ γίνεται αυτό που είναι: ήσυχος σύνδεσμος κειμένου. */}
              {f.href
                ? <a href={f.href} target="_blank" rel="noopener noreferrer" className="tap-link"
                    style={{
                      fontFamily: T.font.sans, fontSize: 12, fontWeight: 600,
                      color: 'var(--text-secondary)', whiteSpace: 'nowrap',
                      // Υπογράμμιση του ΚΕΙΜΕΝΟΥ, όχι κάτω ακμή του κουτιού: το
                      // κουτί είναι στόχος αφής 44 και η ακμή του έπεφτε 13
                      // εικονοστοιχεία κάτω από τη λέξη, πάνω στον διαχωριστή της
                      // επόμενης σειράς, σαν δεύτερη γραμμή (29/10/2026).
                      textDecoration: 'underline', textDecorationColor: 'var(--border-default)',
                      textUnderlineOffset: 3,
                    }}>{PL ? PL.officialPage : 'Επίσημη σελίδα'}</a>
                : <span />}
            </div>
          ))}

          {/* ── Ο ΥΠΟΛΟΓΙΣΜΟΣ ΤΗΣ ΔΟΣΗΣ ───────────────────────────────────
              Μία σειρά με δύο πλευρές: αριστερά τι δίνεις, δεξιά τι
              βγαίνει. Το τοκοχρεολύσιο δεν ξαναγράφεται εδώ — έρχεται από το
              lib/loans, που είναι η πηγή αλήθειας για κάθε δόση. Και οι
              παραδοχές του δεν είναι πια λεζάντα τριών σειρών από κάτω: είναι
              κυκλάκι δίπλα στον αριθμό που τις χρησιμοποιεί. */}
          <div style={{
            marginTop: T.sp.sm, paddingTop: 16, borderTop: '1px solid var(--hairline)',
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 20, flexWrap: 'wrap' }}>
              <div style={{ width: 180 }}>
                <MoneyField label={PL ? PL.renovationAmount : 'Ποσό ανακαίνισης'} value={loanAmount} onChange={v => setLoanAmount(v ?? null)} />
              </div>
              {loan && (
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', paddingBottom: 2 }}>
                  <span style={{ ...TT.kpi, fontSize: 20 }}>{feAuto(loan.monthly)}</span>
                  <span style={{ ...TT.bodySm, color: 'var(--text-secondary)' }}>{PL ? PL.aMonthFor : 'τον μήνα για '}{ASSUMED_YEARS}{PL ? PL.yearsTotalInterest : ' έτη · συνολικοί τόκοι '}{feAuto(loan.interest)}
                    <InfoHint label={PL ? PL.whatTheInstallmentIs : 'Πάνω σε τι υπολογίζεται η δόση'}>{PL ? PL.anIndicativeHomeImprovement : 'Ενδεικτική δόση επισκευαστικού με υποθετικό επιτόκιο '}{fpRate(ASSUMED_RATE_PCT)}{PL ? PL.over : ' σε '}{ASSUMED_YEARS}{PL ? PL.yearsTodaySRates : ' έτη. Τα σημερινά επιτόκια και τα έξοδα συγκρίνονται στην καρτέλα «'}{SH ? SH.nav.loan : navLabel('loan')}{PL ? '”.' : '».'}
                    </InfoHint>
                  </span>
                </div>
              )}
            </div>
          </div>
        </Panel>
      )}

      {/* ═══ ΑΝΑΦΟΡΑ ══════════════════════════════════════════════════════
          ΗΤΑΝ ΔΥΟ ΑΚΟΜΗ ΕΝΟΤΗΤΕΣ ΜΕ ΤΟ ΙΔΙΟ ΑΚΡΙΒΩΣ ΥΦΟΣ, ΑΝΟΙΧΤΕΣ, ΣΤΟ ΤΕΛΟΣ.
          «Οι κανόνες» και «Προς επιβεβαίωση»: ίδια ετικέτα, ίδια λεπτή γραμμή,
          ίδιες σειρές κειμένου με τις τρεις από πάνω. Όταν όλα μοιάζουν εξίσου
          σημαντικά, τίποτα δεν είναι — και ο χρήστης κάνει το μόνο λογικό: κυλά
          μέχρι κάτω χωρίς να διαβάσει. Καμία από τις δύο δεν ζητά ενέργεια:
          είναι υλικό αναφοράς, μία γραμμή που ανοίγει.

          ΚΑΙ ΜΕΣΑ ΤΟΥΣ ΔΕΝ ΥΠΑΡΧΕΙ ΠΙΑ ΔΕΥΤΕΡΟ ΕΠΙΠΕΔΟ ΑΝΟΙΓΜΑΤΟΣ. Ήταν
          ακορντεόν μέσα σε ακορντεόν: άνοιγες τη «Αναφορά» και έβρισκες επτά
          γραμμές που άνοιγαν κι αυτές, με το ίδιο βελάκι, στην ίδια στήλη. Τώρα
          το βελάκι ανοίγει τη λίστα και το κυκλάκι εξηγεί τη γραμμή. */}
      {/* ΤΟ ΚΟΙΝΟ `Disclosure` («πιο απλό», 29/11/2026): ο υπότιτλος της
          γραμμής («Κανόνες που κοστίζουν χρήματα…») το λέει η πρώτη υποκεφαλίδα
          μόλις ανοίξει. */}
      <Card pad="lg" gap={false} style={{ marginBottom: T.sp.lg }}>
        <Disclosure heading={2} summary={PL ? PL.reference : 'Αναφορά'} open={refOpen} onToggle={setRefOpen}>
        {refOpen && (
          /* ΔΥΟ ΣΤΗΛΕΣ ΔΕΝ ΖΥΓΙΖΟΝΤΑΙ ΠΟΤΕ, ΓΙΑΤΙ ΤΟ ΠΕΡΙΕΧΟΜΕΝΟ ΤΟΥΣ ΔΕΝ ΕΙΝΑΙ
             ΙΣΟ. Τέσσερις κανόνες με παραγράφους αριστερά, τρία ερωτήματα με από
             δύο απαντήσεις δεξιά: η μία στήλη τελείωνε τριακόσια εικονοστοιχεία
             πριν την άλλη και καμία από τις δύο δεν έφτανε στην άκρη της κάρτας.
             Το πλέγμα δεν διορθώνεται με ρυθμίσεις — αφαιρείται. */
          <div className="budget-rise ls-group">
            {/* ΜΙΑ ΣΕΙΡΑ ΛΙΣΤΑΣ, ΕΝΑ ΜΕΤΡΟ (14/11/2026). Οι σειρές είχαν μόνο
                ελάχιστο ύψος 48 και καθόλου γέμισμα: η σειρά μιας γραμμής καθόταν
                στη μέση των 48, η σειρά δύο και τριών γραμμών ακουμπούσε τις
                διαχωριστικές πάνω και κάτω. Ο ιδιοκτήτης το φωτογράφισε στο
                «Προς επιβεβαίωση». Τώρα `.ls-head` και `.ls-row` (globals.css,
                «ΣΕΙΡΕΣ ΛΙΣΤΑΣ»): ίδιο γέμισμα σε κάθε σειρά, διαχωριστική μόνο
                ΑΝΑΜΕΣΑ, ίδια απόσταση κάθε υποκεφαλίδας από τη γραμμή της. */}
            <div className="ls-head">{PL ? PL.theRulesThatCost : 'Οι κανόνες που κοστίζουν χρήματα'}</div>
            {/* ΟΙ ΓΡΑΜΜΕΣ ΤΗΣ ΑΝΑΦΟΡΑΣ ΕΠΛΕΑΝ ΧΩΡΙΣ ΤΙΠΟΤΑ ΝΑ ΤΙΣ ΧΩΡΙΖΕΙ. Επτά
                τίτλοι ο ένας κάτω από τον άλλον, με μόνο το κενό ανάμεσά τους:
                στον ίδιο πίνακα, δύο ενότητες πιο πάνω, οι σειρές της σύγκρισης
                έχουν λεπτή γραμμή. Ιδιο υλικό, δύο ρυθμοί. Η γραμμή μπαίνει
                ΑΝΑΜΕΣΑ και ποτέ πριν από την πρώτη: εκεί υπάρχει ήδη η γραμμή
                της υποενότητας. */}
            {plan.rules.map(r => (
              <div key={r.id} className="ls-row">
                <span style={{ minWidth: 0 }}>
                  <RowTitle state="plain" text={r.title} hint={{ label: (PL ? PL.theRule(r.title) : `Ο κανόνας: ${r.title}`), body: r.body }} />
                </span>
              </div>
            ))}

            {/* ΤΟ ΠΟΡΤΟΚΑΛΙ ΣΗΜΑ ΜΕ ΤΟ «3» ΕΦΥΓΕ. Ένα γυμνό «3» δεν λέει καν
                τρία τι και ήταν γραμμένο στο χρώμα που η εφαρμογή κρατά για
                εκκρεμότητες — σε ενότητα που ρητά δεν ζητά καμία ενέργεια. */}
            <div className="ls-head">{PL ? PL.toConfirm : 'Προς επιβεβαίωση'}</div>
            {plan.verify.map(v => (
              <div key={v.id} className="ls-row">
                {/* ΔΕΝ ΕΙΝΑΙ ΤΙΤΛΟΣ, ΕΙΝΑΙ ΕΡΩΤΗΜΑ και γι᾽ αυτό δεν φοράει το
                    βάρος του τίτλου κανόνα από πάνω: μια ερώτηση δύο σειρών σε
                    14/600 διαβάζεται σαν κραυγή. */}
                <span style={{ minWidth: 0 }}>
                  <HintedText text={v.what} label={(PL ? PL.whereToCheck(v.what) : `Πού ελέγχεται: ${v.what}`)}
                    style={{ ...TT.body, color: 'var(--text-secondary)' }}>
                    <Tip rows={[[(PL ? PL.where : 'Πού'), v.where], [(PL ? PL.whyItChanges : 'Γιατί αλλάζει'), v.why]]} />
                  </HintedText>
                </span>
              </div>
            ))}
          </div>
        )}
        </Disclosure>
      </Card>

      {/* Η ΓΡΑΜΜΗ ΕΔΩ ΦΤΑΝΕΙ 101 ΧΑΡΑΚΤΗΡΕΣ, ΣΕ ΥΨΟΣ ΓΡΑΜΜΗΣ ΛΕΖΑΝΤΑΣ. Μετρημένο
          σε πέντε πλάτη, από τα 768 ως τα 1.440: δύο προτάσεις πέρα πέρα, σε
          ύψος φτιαγμένο για λεζάντα τριών λέξεων. Το κείμενο δεν στενεύει —
          παίρνει τον αέρα του από την `.po-prose`, όπως κάθε άλλη παράγραφος
          πλήρους πλάτους. */}
      {/* Το `lineHeight: undefined` ΣΒΗΝΕΙ την ιδιότητα από το ενσωματωμένο στυλ,
          ώστε να ισχύσει η κλάση. Χωρίς αυτό το 1,45 του `TT.caption` έρχεται
          μέσα από το spread και το ενσωματωμένο κερδίζει ΠΑΝΤΑ την κλάση: ο
          σαρωτής το έπιασε σε τέσσερις σκηνές στα 768 και στα 810. */}
      <p className="po-prose po-just" style={{ ...TT.caption, lineHeight: undefined, color: 'var(--text-tertiary)', margin: 0, padding: '0 2px' }}>
        {PL ? PL.disclaimer : hy(<>{PLAN_DISCLAIMER}</>)}
      </p>
    </div>
  );
}
