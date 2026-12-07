// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΠΟΣΤΟΛΗ ΜΙΑΣ ΑΠΑΝΤΗΣΗΣ ΤΗΣ ΕΡΕΥΝΑΣ, ΧΩΡΙΣ ΔΙΚΤΥΟ
// ─────────────────────────────────────────────────────────────────────────
// Η ενέργεια app/erevna/actions.ts δίνει μόνο τις εξαρτήσεις (βάση, email, όριο). Η σειρά
// ζει εδώ ώστε να ελέγχεται:
//   1. όριο ανά διεύθυνση (στη μνήμη)·
//   2. κρυφό πεδίο για ρομπότ: γεμάτο σημαίνει «καμία εγγραφή», με απάντηση
//      που δεν μαθαίνει τίποτα στο ρομπότ·
//   3. έλεγχος των απαντήσεων (lib/erevna/answers.ts)·
//   4. νέος κωδικός· στη βάση μόνο το hash, με το συνολικό ταβάνι της·
//   5. email μόνο αν το έγραψε, μία φορά (κλειδί επανάληψης από τη γραμμή).
//      ΤΟ EMAIL ΔΕΝ ΑΠΟΘΗΚΕΥΕΤΑΙ: φτάνει μόνο στην αποστολή. Στη βάση θα ήταν
//      διεύθυνση χωρίς λογαριασμό, που δεν φεύγει με καμία διαγραφή
//      (ο έλεγχος της 20260818100000 το απαγορεύει, σωστά).
// Ο κωδικός γυρίζει ΜΟΝΟ στον ίδιο τον επισκέπτη, μέσα στον σύνδεσμο.
// ═══════════════════════════════════════════════════════════════════════════
import { checkSurveyAnswers } from './answers';
import type { Limiter } from './limiter';

type RpcResult = { data: unknown; error: { message?: string } | null };

export interface SubmitDeps {
  limiter: Limiter;
  mint: () => { code: string; hash: string };
  rpc: (fn: 'survey_submit', args: Record<string, unknown>) => Promise<RpcResult>;
  mail: (to: string, link: string, key: string) => Promise<{ ok: boolean }>;
  link: (code: string) => string;
}

export type SubmitBody =
  | { ok: true; link: string | null; mailed: boolean }
  | { ok: false; error: string };

export interface SubmitResult { status: number; body: SubmitBody }

const TRY_LATER = 'Πολλές απαντήσεις σε λίγο χρόνο. Δοκίμασε ξανά σε ένα λεπτό.';

export async function submitSurvey(deps: SubmitDeps, req: { key: string; body: unknown }): Promise<SubmitResult> {
  if (!deps.limiter.take(req.key)) return { status: 429, body: { ok: false, error: TRY_LATER } };

  const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  if (typeof raw.hp === 'string' && raw.hp.trim()) return { status: 200, body: { ok: true, link: null, mailed: false } };

  const checked = checkSurveyAnswers(raw);
  if (!checked.ok) return { status: 400, body: { ok: false, error: checked.error } };
  const a = checked.value;

  const { code, hash } = deps.mint();
  const { data, error } = await deps.rpc('survey_submit', {
    p_segment: a.segment, p_profile: a.profile, p_last_task: a.lastTask, p_friction: a.friction,
    p_story: a.story, p_tools: a.tools, p_hours: a.hours, p_spend: a.spend, p_wtp: a.wtp,
    p_code_hash: hash,
  });
  if (error || !data) {
    if (error?.message?.includes('rate_limited')) return { status: 429, body: { ok: false, error: TRY_LATER } };
    return { status: 503, body: { ok: false, error: 'Οι απαντήσεις δεν αποθηκεύτηκαν. Δοκίμασε ξανά σε λίγο.' } };
  }

  const link = deps.link(code);
  const mailed = a.email ? (await deps.mail(a.email, link, `erevna/${String(data)}`)).ok : false;
  return { status: 200, body: { ok: true, link, mailed } };
}
