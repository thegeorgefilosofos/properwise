import { resolveStaged } from '@/lib/assistant/stagedResolve';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireSecondStep } from '@/lib/auth/secondStep';
import { sameOrigin, ORIGIN_DENIED } from '@/lib/api/origin';
import {
  PLAN_RANK_ORDER,
  dailyExhaustedMessage, monthlyExhaustedMessage, poolExhaustedMessage,
  scanPoolExhaustedMessage, assistantLockedMessage,
} from '@/lib/billing/aiLimits';
import { ASSISTANT_NAME } from '@/lib/assistant/identity';
import { billingWords } from '@/lib/legal/billingWords';
import { scansExhaustedMessage, REQUEST_RATE_WORDS } from '@/lib/legal/limitWords';
import type Anthropic from '@anthropic-ai/sdk';
import { messagesClient } from '@/lib/assistant/anthropicHttp';
import { UPSTREAM_TIMEOUT_MS, CREDIT_FAILURE } from '@/lib/assistant/upstream';
import { sdkFailure } from '@/lib/assistant/sdkFailure';
import { runNoa, runnerFor } from '@/lib/assistant/noaLoop';
import type { ToolCtx } from '@/lib/assistant/tools';
import { toolPropertiesBlock } from '@/lib/assistant/toolContext';
import { freshnessBlock } from '@/lib/assistant/freshness';
import { siteKnowledge } from '@/lib/assistant/siteKnowledge';
import * as properties from '@/lib/data/properties';
import { athensToday } from '@/lib/core/time';
import { meterKind, fileHash, newRequestId, takeUnit, refundUnit, takeRequestSlot } from '@/lib/billing/aiUnits';
import { AI_PURPOSES, purposeOf } from '@/lib/assistant/purposes';
import { systemForPurpose } from '@/lib/assistant/purposePrompts';
import { alertOutOfCredit } from '@/lib/assistant/creditAlert';
import { SCAN_SHAPE } from '@/lib/assistant/scanShape';
import { noaSystemBlocks } from '@/app/dashboard/components/assistantPersona';
import { NOA_ENGLISH, wantsEnglish } from '@/lib/assistant/noaLanguage';
import { reportRoute } from '@/lib/observability/route';
import { confirmPOST } from './confirm';

// ── ΤΟ ΦΡΑΓΜΑ ΡΥΘΜΟΥ ΖΕΙ ΣΤΗ ΒΑΣΗ (20261208120000) ─────────────────────────
// Ως 10.12.2026 το όριο ανά λεπτό και ανά ημέρα μετριόταν σε δύο `Map` εδώ.
// Σε serverless κάθε στιγμιότυπο έχει δική του μνήμη: με Ν στιγμιότυπα το
// όριο ήταν Ν φορές μεγαλύτερο και μηδενιζόταν σε κάθε κρύα εκκίνηση. Τώρα
// κάθε αίτημα κρατά θέση στην `take_ai_request_slot` (lib/billing/aiUnits.ts
// `takeRequestSlot`), ατομικά και κοινά για όλα τα στιγμιότυπα. Τα όρια
// (`req_minute`, `req_day`) τα ξέρει μόνο η βάση· ο TS καθρέφτης είναι τα
// MAX_PER_MINUTE και REQUESTS_PER_DAY (ανά πακέτο) του lib/billing/aiLimits.ts.

/**
 * Οι κεφαλίδες υπολοίπου, γραμμένες σε ΕΝΑ σημείο.
 *
 * Ονόματα με πρόθεμα `x-ai-`: δεν είναι πρότυπο, είναι δικές μας και το
 * πρόθεμα το λέει. Τιμές ακέραιες, ώστε ο πελάτης να μη χρειάζεται μορφοποίηση
 * για να αποφασίσει τι θα δείξει.
 */
function quotaHeaders(q: { month: number; monthLimit: number; day: number; dayLimit: number } | null): Record<string, string> {
  if (!q) return {};
  return {
    'x-ai-month': String(q.month),
    'x-ai-month-limit': String(q.monthLimit),
    'x-ai-day': String(q.day),
    'x-ai-day-limit': String(q.dayLimit),
  };
}

// ── Όρια εισόδου (κόστος/DoS) ────────────────────────────────────────────────
// Το input δεν έχει max_tokens· ένας συνδεδεμένος χρήστης θα μπορούσε να στείλει
// τεράστια payloads (πολλές εικόνες / 100σέλιδο PDF) και να φουσκώσει τον λογαριασμό
// του ANTHROPIC_API_KEY. Βάζουμε σκληρό όριο μεγέθους σώματος και πλήθους μηνυμάτων,
// και ΔΕΝ προωθούμε αυθαίρετα πεδία, μόνο μια λίστα επιτρεπτών.
const MAX_BODY_BYTES = 12 * 1024 * 1024; // ~12MB: αρκετό για φωτογραφία/PDF λογαριασμού
const MAX_MESSAGES   = 40;

/** Το σώμα του πελάτη, όσο το διαβάζει η διαδρομή. Κάθε πεδίο εκτός από τα
 *  μηνύματα μένει `unknown` και κρίνεται εκεί που χρησιμοποιείται. */
interface ClientBody {
  messages: unknown[];
  persona?: unknown;
  personal?: unknown;
  model?: unknown;
  max_tokens?: unknown;
  /** Ο σκοπός της κλήσης, από την κλειστή λίστα του lib/assistant/purposes.ts. */
  purpose?: unknown;
  /** `'en'` όταν η εφαρμογή είναι στα αγγλικά: η Νόα απαντά στα αγγλικά (lib/assistant/noaLanguage.ts). */
  lang?: unknown;
  /** Το ακίνητο της οθόνης, για τα εργαλεία της Νόας. Γίνεται δεκτό μόνο αν είναι του χρήστη. */
  propertyId?: unknown;
}

/** Αντικείμενο με τουλάχιστον ένα μήνυμα. Οτιδήποτε άλλο είναι 400. */
function hasMessages(v: unknown): v is ClientBody {
  if (typeof v !== 'object' || v === null) return false;
  const messages = (v as { messages?: unknown }).messages;
  return Array.isArray(messages) && messages.length > 0;
}

// ── ΠΟΣΟ ΖΕΙ ΑΥΤΗ Η ΣΥΝΑΡΤΗΣΗ ────────────────────────────────────────────────
// Η διαδρομή ΔΕΝ δήλωνε όριο, οπότε ίσχυε η προεπιλογή της πλατφόρμας — ένα
// νούμερο που δεν φαίνεται πουθενά στον κώδικα και αλλάζει με το πακέτο
// φιλοξενίας. Δηλωμένο εδώ, το περιθώριο γίνεται μετρήσιμο: το UPSTREAM_TIMEOUT_MS
// κόβει τον πάροχο στα σαράντα πέντε δευτερόλεπτα και μένουν δεκαπέντε για την
// επιστροφή της χρέωσης και για την απάντηση σφάλματος. Το τεστ
// lib/assistant/upstream.test.ts κρατά τη σχέση των δύο νούμερων.
//
// ΠΡΟΣΟΧΗ ΣΤΟ ΠΑΚΕΤΟ ΦΙΛΟΞΕΝΙΑΣ: τα εξήντα δευτερόλεπτα πρέπει να τα επιτρέπει
// το πλάνο του Vercel. Αν δεν τα επιτρέπει, ΚΑΤΕΒΑΙΝΟΥΝ ΚΑΙ ΤΑ ΔΥΟ ΝΟΥΜΕΡΑ μαζί
// (εδώ και στο UPSTREAM_TIMEOUT_MS), ώστε το περιθώριο να μείνει.
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  // Η «Επιβεβαίωση» της Νόας (/api/noa/confirm, rewrite στο next.config.ts):
  // δικά της φράγματα (προέλευση, συνεδρία, δεύτερο βήμα), καμία χρέωση.
  if (req.nextUrl?.searchParams.get('noa') === 'confirm') return confirmPOST(req);
  // ── ΑΠΟ ΠΟΥ ΗΡΘΕ ────────────────────────────────────────────
  // ΑΥΤΗ Η ΔΙΑΔΡΟΜΗ ΞΟΔΕΥΕΙ ΧΡΗΜΑΤΑ ΣΕ ΚΑΘΕ ΚΛΗΣΗ. Το φράγμα κόστους μετρά
  // ανά χρήστη (`take_ai_unit`), οπότε χωρίς έλεγχο προέλευσης μια ξένη
  // σελίδα άδειαζε το μηνιαίο υπόλοιπο κάθε συνδεδεμένου επισκέπτη της με το
  // cookie του — και ο λογαριασμός του παρόχου AI τον πληρώνει ο ιδιοκτήτης.
  if (!sameOrigin(req.headers)) {
    return NextResponse.json({ error: ORIGIN_DENIED }, { status: 403 });
  }

  // ── Auth check ──────────────────────────────────────────────
  // Έλεγχος πραγματικής συνεδρίας Supabase (μέσω cookies), δουλεύει και σε dev
  // και σε production, χωρίς να χρειάζεται ο client να στέλνει header.
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Απαιτείται σύνδεση.' }, { status: 401 });
  }
  // Η μισή συνεδρία (συσκευή δηλωμένη, εξαψήφιος όχι) δεν περνά:
  // lib/auth/secondStep.ts.
  const denied = await requireSecondStep(supabase, user);
  if (denied) return denied;

  // ── Φράγμα ρυθμού ανά χρήστη, ΣΤΗ ΒΑΣΗ ────────────────────────
  // Πριν από την ανάγνωση του σώματος, όπως το παλιό φράγμα της μνήμης: μετρά
  // προσπάθειες και τις άκυρες. Βάση που δεν απαντά: κλειστά (503).
  const slot = await takeRequestSlot(user.id);
  if (slot == null) {
    void reportRoute('api/anthropic', 'rate limit unavailable', { status: 503, code: 'slot' });
    return NextResponse.json(
      { error: `Η ${ASSISTANT_NAME} δεν απαντά αυτή τη στιγμή. Δοκίμασε ξανά σε λίγο.` },
      { status: 503 },
    );
  }
  if (slot.allowed !== true) {
    return NextResponse.json(
      { error: slot.reason === 'day' ? REQUEST_RATE_WORDS.day(PLAN_RANK_ORDER[slot.rank ?? 0]) : REQUEST_RATE_WORDS.minute, reason: slot.reason },
      { status: 429 },
    );
  }

  // ── ΤΟ ΣΩΜΑ ΔΙΑΒΑΖΕΤΑΙ ΠΡΙΝ ΑΠΟ ΤΟΝ ΜΕΤΡΗΤΗ ─────────────────
  // Ο μετρητής είναι πλέον δύο (Νόα και σάρωση) και το ποιος από τους δύο
  // χρεώνεται το λέει το σώμα. Μέγεθος και μηνύματα κρίνονται εδώ, πριν από
  // κάθε χρέωση, οπότε ένα άκυρο αίτημα δεν χρειάζεται επιστροφή μονάδας.
  //
  // Διαβάζουμε πρώτα ως κείμενο για να επιβάλουμε σκληρό όριο μεγέθους (το
  // Content-Length μπορεί να λείπει/να είναι πλαστό, μετράμε τα πραγματικά bytes).
  let parsed: unknown;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Το αρχείο είναι πολύ μεγάλο. Δοκίμασε μικρότερη φωτογραφία ή PDF.' },
        { status: 413 }
      );
    }
    parsed = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Το αίτημα δεν διαβάστηκε.' }, { status: 400 });
  }
  // Ασφάλεια: δεν προωθούμε ΟΛΟ το body του client (θα ήταν γενικός proxy
  // Claude με χρέωση δική μας). Μηνύματα πρέπει να υπάρχουν.
  if (!hasMessages(parsed)) {
    return NextResponse.json({ error: 'Λείπουν μηνύματα.' }, { status: 400 });
  }
  const body = parsed;
  // ── ΤΟ SYSTEM ΤΟ ΔΙΑΛΕΓΕΙ Ο ΔΙΑΚΟΜΙΣΤΗΣ, ΑΠΟ ΚΛΕΙΣΤΗ ΛΙΣΤΑ ─────
  // Ως 10.12.2026 ο πελάτης έστελνε δικό του `system` και η διαδρομή το
  // προωθούσε: κάθε συνδεδεμένος χρήστης είχε γενικό μοντέλο με το κλειδί μας.
  // Τώρα ο πελάτης λέει μόνο ΓΙΑ ΤΙ καλεί (`purpose`, lib/assistant/purposes.ts)
  // και το system το βάζει ο διακομιστής (lib/assistant/purposePrompts.ts). Το
  // `system` του σώματος δεν διαβάζεται ποτέ. Αγνωστος σκοπός: 400 πριν από
  // κάθε χρέωση. Το `persona: 'noa'` μένει ως συνώνυμο του `purpose: 'noa'`
  // για τις καρτέλες της Νόας που άνοιξαν πριν από την αλλαγή.
  const purpose = body.persona === 'noa' && body.purpose === undefined ? 'noa' : purposeOf(body.purpose);
  if (!purpose) {
    return NextResponse.json({ error: 'Το αίτημα δεν διαβάστηκε.' }, { status: 400 });
  }
  // ── ΤΟ ΜΕΓΑΛΟ PDF ΕΡΧΕΤΑΙ ΑΠΟ ΤΟΝ ΧΩΡΟ ΑΡΧΕΙΩΝ ΤΟΥ ΧΡΗΣΤΗ ─────
  // lib/assistant/stagedFile.ts: μόνο `<uid>/scan-tmp/<uuid>.pdf` του ίδιου
  // χρήστη, με τη δική του συνεδρία (RLS). Κρίνεται πριν από τον μετρητή, ώστε
  // η χρέωση και το αποτύπωμα να βλέπουν το πραγματικό αρχείο.
  if (!(await resolveStaged(body, user.id, supabase.storage))) {
    return NextResponse.json({ error: 'Το αρχείο δεν διαβάστηκε. Ανέβασέ το ξανά.' }, { status: 400 });
  }
  // ── Η ΓΝΩΣΗ ΤΗΣ ΝΟΑΣ ΤΗ ΒΑΖΕΙ Ο ΔΙΑΚΟΜΙΣΤΗΣ ─────────────────────
  // Με `persona: 'noa'` ο πελάτης στέλνει μόνο το προσωπικό κείμενο και το
  // πρώτο μπλοκ φτιάχνεται εδώ. Κρίνεται ΠΡΙΝ από τον μετρητή και ΠΡΙΝ από το
  // κόψιμο στα MAX_MESSAGES, ώστε το θέμα να βγαίνει όπως το έβγαζε ο πελάτης.
  // Σώμα Νόας με αρχείο ή χωρίς προσωπικό κείμενο απορρίπτεται χωρίς χρέωση:
  // χωρίς `system` από τον πελάτη θα περνούσε για σάρωση (scanShape.ts) και
  // θα έπαιρνε τη γνώση στον μετρητή που στα πληρωμένα δεν έχει όριο.
  const noa = purpose === 'noa';
  // Οι οδηγοί και η εταιρεία κολλάνε στο πρώτο μπλοκ, μέσα στην ίδια cache
  // (lib/assistant/siteKnowledge.ts: μόνο στον διακομιστή, δεν βαραίνει τον περιηγητή).
  const noaBase = (noa ? noaSystemBlocks(body.messages, body.personal) : null)
    ?.map((b, i) => (i === 0 ? { ...b, text: b.text + siteKnowledge() } : b)) ?? null;
  // ΣΤΑ ΑΓΓΛΙΚΑ, ΕΝΑ ΤΡΙΤΟ ΜΠΛΟΚ ΣΤΟ ΤΕΛΟΣ: τα δύο πρώτα (και η cache τους) μένουν ίδια.
  const noaBlocks = noaBase && wantsEnglish(body.lang) ? [...noaBase, { type: 'text' as const, text: NOA_ENGLISH }] : noaBase;
  if (noa && !noaBlocks) {
    return NextResponse.json({ error: 'Το αίτημα δεν διαβάστηκε.' }, { status: 400 });
  }
  // Το system κάθε άλλου σκοπού, από τον διακομιστή.
  const purposeSystem = noa ? null : systemForPurpose(purpose as Exclude<typeof purpose, 'noa'>);
  // ── ΠΟΙΟΣ ΜΕΤΡΗΤΗΣ: ΤΟ ΚΡΙΝΕΙ Ο ΔΙΑΚΟΜΙΣΤΗΣ ─────────────────────
  // Απόφαση CEO 05.10.2026 (lib/billing/aiUnits.ts `meterKind`): σάρωση μόνο
  // όταν υπάρχει πραγματικό αρχείο στο σχήμα της σάρωσης. Από 10.12.2026 ο
  // σκοπός λέει ποιος μετρητής ΠΡΕΠΕΙ να είναι: σκοπός σάρωσης χωρίς το σχήμα
  // της σάρωσης δεν γίνεται συνομιλία με το prompt της σάρωσης, απορρίπτεται
  // χωρίς χρέωση. Το `kind` του πελάτη δεν διαβάζεται.
  const scanShaped = !noa && meterKind({ messages: body.messages, system: purposeSystem }) === 'scan';
  if (AI_PURPOSES[purpose].meter === 'scan' && !scanShaped) {
    return NextResponse.json({ error: 'Το αίτημα δεν διαβάστηκε.' }, { status: 400 });
  }
  const scan = AI_PURPOSES[purpose].meter === 'scan' && scanShaped;

  // ── Η ΜΟΝΑΔΑ ΧΡΕΩΝΕΤΑΙ ΠΡΙΝ ΤΟΝ ΠΑΡΟΧΟ, ΑΠΟ ΤΗ ΒΑΣΗ ──────────
  // Το φράγμα ρυθμού από πάνω μετρά προσπάθειες. Το φράγμα κόστους
  // είναι η `take_ai_unit` / `take_scan_unit` (20261005150000): όρια ΜΟΝΟ από
  // τη βάση (πακέτο, δοκιμή, δοκιμαστής, δεξαμενή), ατομικά· η άρνηση δεν
  // γράφει τίποτα. Καλούνται με τον ρόλο υπηρεσίας και το `user.id` της
  // συνεδρίας· κανένα όριο και κανένας μετρητής δεν έρχεται από τον πελάτη.
  //
  // Η σάρωση έχει δικό της μετρητή: πέντε τον μήνα στο δωρεάν «Ιδιοκτήτης»,
  // μηνιαίο ταβάνι SCAN_LIMITS στα πληρωμένα (20261208120000), ταβάνι TRIAL_SCANS_PER_MONTH με χρέωση
  // στην κοινή δεξαμενή στη δοκιμή, στους δωρεάν μήνες και στους Συνεργάτες.
  // Το ίδιο αρχείο μέσα σε λίγα λεπτά μετρά μία φορά· ο κανόνας ζει στη βάση.
  /** Πόσες ερωτήσεις έχει κάνει και πόσες δικαιούται. Μπαίνει σε κεφαλίδες. */
  let quota: { month: number; monthLimit: number; day: number; dayLimit: number } | null = null;
  const requestId = newRequestId();
  const u = await takeUnit(scan ? 'scan' : 'ai', user.id, requestId, scan ? fileHash(body) : null);
  // Ένας μετρητής κόστους που ανοίγει όταν χαλάσει δεν είναι μετρητής.
  if (u == null) {
    void reportRoute('api/anthropic', 'metering unavailable', { status: 503, code: scan ? 'scan' : 'ai' });
    return NextResponse.json(
      { error: scan
          ? 'Η σάρωση δεν είναι διαθέσιμη αυτή τη στιγμή. Δοκίμασε ξανά σε λίγο.'
          : `Η ${ASSISTANT_NAME} δεν απαντά αυτή τη στιγμή. Δοκίμασε ξανά σε λίγο.` },
      { status: 503 },
    );
  }
  if (scan && u.allowed !== true) {
    // ΤΟ ΟΡΙΟ ΤΟ ΛΕΕΙ Η ΒΑΣΗ. Η δοκιμή, οι δωρεάν μήνες και οι Συνεργάτες έχουν
    // δικό τους ταβάνι (TRIAL_SCANS_PER_MONTH)· το «5 σαρώσεις» του δωρεάν θα
    // ήταν λάθος νούμερο.
    const canBuy = billingWords().live;
    const error = u.reason === 'scan_month'
      ? scansExhaustedMessage(PLAN_RANK_ORDER[u.rank ?? 0], canBuy, typeof u.month_limit === 'number' ? u.month_limit : undefined)
      : u.reason === 'pool'
        ? scanPoolExhaustedMessage(canBuy)
        : 'Πολλές σαρώσεις μαζί. Δοκίμασε ξανά σε ένα λεπτό.';
    return NextResponse.json({ error, reason: u.reason }, { status: 429 });
  }
  if (!scan) {
    // ΤΑ ΝΟΥΜΕΡΑ ΤΟΥ ΥΠΟΛΟΙΠΟΥ ΤΑ ΕΠΙΣΤΡΕΦΕΙ Η ΒΑΣΗ. Ταξιδεύουν ως κεφαλίδες
    // και όχι μέσα στο σώμα, γιατί το σώμα είναι αυτούσια η απάντηση του
    // παρόχου και δεν επιτρέπεται να του προσθέσουμε πεδία που δεν του ανήκουν.
    if (u.allowed === true && typeof u.month === 'number' && typeof u.month_limit === 'number') {
      quota = { month: u.month, monthLimit: u.month_limit, day: u.day ?? 0, dayLimit: u.day_limit ?? 0 };
    }
    // ΤΟ ΠΑΚΕΤΟ ΧΩΡΙΣ ΝΟΑ. Από 14.12.2026 κανένα πακέτο δεν έχει μηδέν (ο δωρεάν
    // «Ιδιοκτήτης» έχει FREE_QUESTIONS_PER_MONTH, 20261214110000). Αν μπει ποτέ
    // πακέτο με μηδέν, η βάση αρνείται πριν γράψει οτιδήποτε και εδώ λέμε πού υπάρχει.
    if (u.allowed !== true && u.reason === 'plan') {
      return NextResponse.json(
        { error: assistantLockedMessage(billingWords().live), reason: 'plan', plan: 'free' },
        { status: 403 },
      );
    }
    if (u.allowed !== true) {
      // Το μήνυμα λέει το ΠΡΑΓΜΑΤΙΚΟ νούμερο του πλάνου του χρήστη. Ένα γενικό
      // «έφτασες το όριο» αφήνει τον χρήστη να μαντεύει πόσο είναι το όριο και
      // πότε επιστρέφει.
      const plan = PLAN_RANK_ORDER[u.rank ?? 0] ?? 'free';
      const canBuy = billingWords().live;
      const error =
        u.reason === 'pool'   ? poolExhaustedMessage(canBuy)
        : u.reason === 'month' ? monthlyExhaustedMessage(plan, canBuy)
        : u.reason === 'day'   ? dailyExhaustedMessage(plan, canBuy)
        : 'Πολλές ερωτήσεις μαζί. Δοκίμασε ξανά σε ένα λεπτό.';
      return NextResponse.json({ error, reason: u.reason, plan }, { status: 429 });
    }
  }

  // ── Η ΜΟΝΑΔΑ ΕΧΕΙ ΗΔΗ ΧΡΕΩΘΕΙ ────────────────────────────────
  // Από εδώ και κάτω, κάθε έξοδος που ΔΕΝ είναι απάντηση του μοντέλου οφείλει
  // να τη γυρίσει πίσω: αλλιώς ο συνδρομητής πληρώνει ερώτηση που δεν πήρε,
  // ενώ η οθόνη τον καλεί να ξαναδοκιμάσει — δηλαδή να χάσει άλλη μία.
  //
  // ΜΙΑ ΦΟΡΑ ΚΑΙ ΜΟΝΟ ΜΙΑ. Η επιστροφή γίνεται με το κλειδί του αιτήματος και
  // η βάση τη δέχεται μία φορά (`refund_ai_unit`). Η σημαία εδώ γλιτώνει τη
  // δεύτερη κλήση· η εγγύηση είναι στη βάση. Μια επανάχρηση αρχείου δεν
  // χρεώθηκε, οπότε η βάση δεν επιστρέφει τίποτα· η σάρωση που απέτυχε δεν
  // δίνει πια επαναχρήσεις και η επόμενη προσπάθεια χρεώνεται κανονικά.
  //
  // ΔΕΝ ΠΕΤΑΕΙ. Καλείται πάντα μέσα σε χειρισμό σφάλματος· μια εξαίρεση εδώ θα
  // σκέπαζε την αρχική αιτία και ο χρήστης θα διάβαζε λάθος εξήγηση.
  let refunded = false;
  const giveBack = async (pool: boolean) => {
    if (refunded) return;
    refunded = true;
    if (!(await refundUnit(user.id, requestId, pool))) return;
    // ΚΑΙ ΟΙ ΚΕΦΑΛΙΔΕΣ ΛΕΝΕ ΤΟ ΥΠΟΛΟΙΠΟ ΜΕΤΑ ΤΗΝ ΕΠΙΣΤΡΟΦΗ. Ο πελάτης διαβάζει
    // τις x-ai-* ΚΑΙ στις αποτυχημένες απαντήσεις (PropertyAssistant.readQuota).
    if (quota) quota = { ...quota, month: Math.max(quota.month - 1, 0), day: Math.max(quota.day - 1, 0) };
  };

  // ── Anthropic API call ───────────────────────────────────────
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    void reportRoute('api/anthropic', 'api key missing', { status: 500 });
    await giveBack(true);
    return NextResponse.json(
      { error: 'Η υπηρεσία δεν είναι διαθέσιμη αυτή τη στιγμή.' },
      { status: 500, headers: quotaHeaders(quota) }
    );
  }

  try {

    // Ασφάλεια: κλείδωμα μοντέλου + max_tokens. Το 'claude-sonnet-4-6' ΗΤΑΝ ΑΚΥΡΟ
    // (κάθε κλήση απέτυχε). Σωστό ID: claude-sonnet-5 (ικανό για vision/PDF).
    const ALLOWED = new Set(['claude-sonnet-5', 'claude-haiku-4-5-20251001']);

    // Δεν προωθούμε ΟΛΟ το body του client (θα ήταν γενικός proxy Claude με χρέωση
    // δική μας). Δεχόμαστε μόνο μια λίστα επιτρεπτών πεδίων και ελέγχουμε τα μηνύματα.
    // ΚΟΒΟΥΜΕ, ΔΕΝ ΑΠΟΡΡΙΠΤΟΥΜΕ. Πριν, στο 40ό μήνυμα (≈20ή ερώτηση) ο χρήστης
    // έπαιρνε 413 «Πολύ μεγάλη συνομιλία» και η συνεδρία ΣΠΑΓΕ: κάθε επόμενη
    // ερώτηση απέτυχε, χωρίς τρόπο ανάκαμψης πέρα από ανανέωση σελίδας. Ο σκοπός
    // του ορίου είναι να φράξει το κόστος, όχι να τιμωρήσει όποιον μιλά πολύ.
    //
    // Κρατάμε τα ΤΕΛΕΥΤΑΙΑ μηνύματα (η πρόσφατη συνομιλία είναι που μετράει) και
    // φροντίζουμε να ξεκινά από 'user': το Anthropic API απορρίπτει ιστορικό που
    // αρχίζει με 'assistant'.
    if (body.messages.length > MAX_MESSAGES) {
      let trimmed = body.messages.slice(-MAX_MESSAGES);
      while (trimmed.length && (trimmed[0] as { role?: unknown } | null | undefined)?.role !== 'user') trimmed = trimmed.slice(1);
      body.messages = trimmed.length ? trimmed : body.messages.slice(-1);
    }
    const safeBody: Record<string, unknown> = {
      model:      typeof body.model === 'string' && ALLOWED.has(body.model) ? body.model : 'claude-sonnet-5', // ποτέ opus
      // Το ταβάνι είναι του σκοπού (όσο ζητούσε ήδη η κάθε οθόνη) και ποτέ
      // πάνω από της σάρωσης για σάρωση.
      max_tokens: Math.min(Number(body.max_tokens) || 1000, AI_PURPOSES[purpose].maxTokens, scan ? SCAN_SHAPE.maxTokens : 2000),
      messages:   body.messages,
    };
    // ── PROMPT CACHING: η μεγαλύτερη μείωση κόστους που υπάρχει εδώ ──────────
    // Το system prompt είναι 72.598 χαρακτήρες (~33.000 tokens) και προσαρτάται
    // αυτούσιο σε ΚΑΘΕ μήνυμα. Το caching είναι αντιστοίχιση ΠΡΟΘΕΜΑΤΟΣ και
    // κοστίζει write 1,25× · read 0,10×.
    //
    // Η Νόα έχει ΔΥΟ μπλοκ (assistantPersona.noaSystemBlocks): πρώτα το
    // σταθερό (γνώση, κανόνες, πλάνα — ίδιο για κάθε χρήστη, το 97,5% του
    // κειμένου, το φτιάχνει πλέον ο διακομιστής) και μετά το προσωπικό, που
    // το στέλνει ο πελάτης. Έτσι η cache είναι ΚΟΙΝΗ για όλους τους χρήστες του
    // ίδιου κλειδιού. Το κόστος πέφτει από ~0,130 $ σε ~0,052 $ ανά ερώτηση,
    // χωρίς να αλλάξει λέξη στο prompt. Κάθε άλλος σκοπός έχει ΕΝΑ μπλοκ, το
    // system του σκοπού από τον διακομιστή (lib/assistant/purposePrompts.ts).
    //
    // Το TTL των 5 λεπτών ανανεώνεται ΔΩΡΕΑΝ σε κάθε hit, άρα η κίνηση κρατά
    // την cache ζεστή χωρίς δεύτερη χρέωση write. Γι' αυτό δεν χρησιμοποιούμε
    // το 1ωρο TTL, που κοστίζει 2× αντί 1,25×.
    //
    // ΤΟ `cache_control` ΤΟ ΒΑΖΕΙ Ο SERVER, ΠΟΤΕ Ο CLIENT: κάθε breakpoint είναι
    // χρεώσιμη εγγραφή, οπότε αν το εμπιστευόμασταν στον client, ένας χρήστης θα
    // μπορούσε να ζητήσει τέσσερα breakpoints σε κάθε αίτημα και να πολλαπλασιάσει
    // τον λογαριασμό. Το καθαρίζουμε και το βάζουμε μόνοι μας, στο πρώτο μπλοκ.
    safeBody.system = noa
      ? noaBlocks
      : [{ type: 'text', text: purposeSystem, cache_control: { type: 'ephemeral' } }];
    // ΣΚΟΠΙΜΑ ΔΕΝ ΠΡΟΩΘΕΙΤΑΙ το `temperature`. Το Claude Sonnet 5 απορρίπτει με 400
    // κάθε μη-προεπιλεγμένη τιμή σε temperature/top_p/top_k. Κανένας από τους
    // caller δεν το στέλνει σήμερα, οπότε η γραμμή ήταν νάρκη: θα έσπαγε αθόρυβα
    // την πρώτη φορά που κάποιος θα το πρόσθετε, με σφάλμα που δεν παραπέμπει
    // πουθενά. Αν χρειαστεί ποτέ έλεγχος δημιουργικότητας, γίνεται στο prompt.

    // ── ΤΑ ΑΚΙΝΗΤΑ ΓΙΑ ΤΑ ΕΡΓΑΛΕΙΑ ΤΗΣ ΝΟΑΣ ─────────────────────────────────
    // Τα εργαλεία (lib/assistant/tools.ts) ζητούν `property_id`. Το μοντέλο τα
    // μαθαίνει από ένα μπλοκ ΜΕΤΑ το προσωπικό, ώστε η cache της γνώσης και των
    // εργαλείων να μένει ίδια. Το τρέχον ακίνητο του σώματος γίνεται δεκτό μόνο
    // αν είναι του χρήστη: η ανάγνωση γίνεται με τη δική του συνεδρία (RLS).
    let toolCtx: ToolCtx | null = null;
    if (noa) {
      // Ανάγνωση που αποτυγχάνει δεν σταματά την ερώτηση: η Νόα απαντά χωρίς λίστα.
      const mine = await properties.listWithError<{ id: string; name: string }>(supabase, user.id, { columns: 'id,name' })
        .catch(() => ({ rows: [] as { id: string; name: string }[], error: true }));
      const own = mine.error ? [] : mine.rows;
      const current = typeof body.propertyId === 'string' && own.some(p => p.id === body.propertyId) ? body.propertyId : null;
      toolCtx = { db: supabase, userId: user.id, propertyId: current, today: athensToday() };
      // Και το μπλοκ της ημέρας: προθεσμίες, προγράμματα, ισχύς κανόνων και οι
      // κανόνες της απάντησης (lib/assistant/freshness.ts).
      (safeBody.system as { type: 'text'; text: string }[]).push({ type: 'text', text: toolPropertiesBlock(own, current) }, { type: 'text', text: freshnessBlock(toolCtx.today) });
    }

    // ── ΧΡΟΝΙΚΟ ΟΡΙΟ ───────────────────────────────────────────────────────
    // Χωρίς αυτό, ένα κολλημένο αίτημα κρατούσε τη συνάρτηση ως το ταβάνι της
    // πλατφόρμας: πληρωμένος χρόνος εκτέλεσης για απάντηση που δεν έρχεται
    // ποτέ και — χειρότερα — μονάδα χρεωμένη που δεν επιστρέφεται ποτέ, γιατί
    // ο κώδικας της επιστροφής δεν προλαβαίνει καν να τρέξει. ΕΝΑ όριο για
    // όλους τους γύρους της Νόας μαζί· το ίδιο για τις αναγνώσεις των εργαλείων·
    // καμία επανάληψη, γιατί μια δεύτερη προσπάθεια θα έτρωγε το περιθώριο. Ο
    // πελάτης είναι ένα fetch (lib/assistant/anthropicHttp.ts), όχι το SDK:
    // ~0,49 MB λιγότερα στη συνάρτηση (scripts/server-weight.mjs).
    const anthropic = messagesClient(apiKey);
    const signal = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
    try {
      if (toolCtx) {
        // ── Η ΝΟΑ: ΕΡΓΑΛΕΙΑ, ΤΟ ΠΟΛΥ ΤΡΕΙΣ ΓΥΡΟΙ, ΜΙΑ ΜΟΝΑΔΑ ─────────────────
        const r = await runNoa(anthropic, {
          model: safeBody.model as string, max_tokens: safeBody.max_tokens as number,
          system: safeBody.system as Anthropic.TextBlockParam[], messages: safeBody.messages as Anthropic.MessageParam[],
        }, runnerFor(toolCtx), signal);
        // ΣΥΜΒΑΤΟ ΜΕ ΤΟΝ ΠΑΛΙΟ ΠΕΛΑΤΗ: το `content` κρατά ΕΝΑ μπλοκ κειμένου, όπως
        // το διαβάζει κάθε καρτέλα που άνοιξε πριν από την αλλαγή. Τα νέα πεδία
        // (`text`, `sources`, `calc`, `proposal`) είναι πρόσθετα.
        return NextResponse.json({
          id: r.message.id, type: 'message', role: 'assistant', model: r.message.model,
          stop_reason: r.message.stop_reason, usage: r.message.usage,
          content: [{ type: 'text', text: r.text }],
          text: r.text, sources: r.sources, calc: r.calc, proposal: r.proposal,
        }, { headers: quotaHeaders(quota) });
      }
      const message = await anthropic.messages.create(
        safeBody as unknown as Anthropic.MessageCreateParamsNonStreaming, { signal });
      return NextResponse.json(message, { headers: quotaHeaders(quota) });
    } catch (err) {
      // ΤΟ ΧΡΟΝΙΚΟ ΟΡΙΟ ΞΕΧΩΡΙΖΕΙ ΑΠΟ ΤΗΝ ΠΤΩΣΗ ΔΙΚΤΥΟΥ (lib/assistant/sdkFailure.ts).
      // Η διαφορά κρίνει ΜΟΝΟ τη δεξαμενή: στο χρονικό όριο ο πάροχος πιθανότατα
      // παρήγαγε ήδη tokens που θα χρεωθούν. Ό,τι δεν είναι του παρόχου είναι
      // δικό μας και πέφτει στο γενικό catch από κάτω.
      const s = sdkFailure(err);
      if (!s) throw err;
      const f = s.failure;
      // Η ΩΜΗ ΑΙΤΙΑ ΠΑΕΙ ΣΤΑ ΑΡΧΕΙΑ ΚΑΤΑΓΡΑΦΗΣ, ΟΧΙ ΣΤΗΝ ΟΘΟΝΗ. Το μήνυμα του
      // παρόχου είναι αγγλικά με ορολογία API και ΤΕΣΣΕΡΙΣ οθόνες το έδειχναν
      // αυτούσιο: TabTenantMoney:670, TabClients:548, LoanDocScan:213 και
      // ClientCompose:118.
      if (s.kind === 'upstream') console.error('Anthropic API error:', s.status, (s.providerMessage ?? '').slice(0, 300));
      else console.error('Anthropic call:', s.kind);
      // ΟΧΙ 429 ΚΑΙ 529: όριο ρυθμού και υπερφόρτωση είναι λειτουργικά, όχι
      // σφάλματα. Το τέλος του υπολοίπου στέλνει ήδη email. Ταξιδεύει μόνο ο
      // τύπος του σφάλματος του παρόχου, ποτέ το μήνυμα ή το σώμα.
      if (s.status !== 429 && s.status !== 529) {
        void reportRoute('api/anthropic', s.kind === 'upstream' ? `upstream ${s.status}` : `upstream ${s.kind}`, { status: f.status, code: s.code });
      }
      await giveBack(f.pool);
      // Το τέλος του υπολοίπου δεν διορθώνεται από τον πελάτη: το μαθαίνει
      // αμέσως ο ιδιοκτήτης (lib/assistant/creditAlert.ts).
      if (f === CREDIT_FAILURE) await alertOutOfCredit(process.env.RESEND_API_KEY);
      return NextResponse.json({ error: f.message }, { status: f.status, headers: quotaHeaders(quota) });
    }
  } catch (err) {
    // ΕΔΩ ΦΤΑΝΕΙ ΜΟΝΟ ΔΙΚΟ ΜΑΣ ΣΦΑΛΜΑ: χαλασμένο JSON στο σώμα του αιτήματος ή
    // απρόβλεπτη εξαίρεση. Ο πάροχος δεν παρήγαγε τίποτα, οπότε γυρίζει και η
    // μονάδα της δεξαμενής.
    console.error('Route error:', err);
    // Μόνο τύπος και πλαίσια στοίβας: το μήνυμα μπορεί να κουβαλά κείμενο του χρήστη.
    void reportRoute('api/anthropic', 'unhandled', { status: 500, cause: err });
    await giveBack(true);
    return NextResponse.json(
      { error: `${ASSISTANT_NAME}: το αίτημα δεν ολοκληρώθηκε. Δοκίμασε ξανά σε λίγο.` },
      { status: 500, headers: quotaHeaders(quota) }
    );
  }
}

// Μόνο POST· κάθε άλλη μέθοδος απαντά 405.
export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}