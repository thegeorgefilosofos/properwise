// ═══════════════════════════════════════════════════════════════════════════
// /api/noa/confirm: Η ΕΝΕΡΓΕΙΑ ΤΗΣ ΝΟΑΣ ΓΙΝΕΤΑΙ ΜΟΝΟ ΜΕ ΠΑΤΗΜΑ ΑΝΘΡΩΠΟΥ
// ─────────────────────────────────────────────────────────────────────────
// ΧΩΡΙΣ ΔΙΚΗ ΤΟΥ ΣΥΝΑΡΤΗΣΗ (10/12/2026). Η διεύθυνση /api/noa/confirm γίνεται
// rewrite στο /api/anthropic?noa=confirm (next.config.ts) και το route.tsx
// καλεί αυτό εδώ πριν από οτιδήποτε άλλο. Μια νέα συνάρτηση ζύγιζε 1,95 MB ανά
// ανάπτυξη και περνούσε το όριο του scripts/server-weight.mjs.
//
// Σώμα `{ token }` για «Επιβεβαίωση», `{ undo }` για «Αναίρεση». Ίδια φράγματα
// με το /api/anthropic: ίδια προέλευση, πραγματική συνεδρία, δεύτερο βήμα. Η
// εγγραφή γίνεται με τον πελάτη της συνεδρίας (RLS), ποτέ με ρόλο υπηρεσίας.
// Ο έλεγχος και η εκτέλεση ζουν στο lib/assistant/confirm.ts.
// ═══════════════════════════════════════════════════════════════════════════
import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireSecondStep } from '@/lib/auth/secondStep';
import { sameOrigin, ORIGIN_DENIED } from '@/lib/api/origin';
import { confirmProposal, undoAction } from '@/lib/assistant/confirm';
import { reportRoute } from '@/lib/observability/route';

const MAX_BODY = 16 * 1024;

export async function confirmPOST(req: NextRequest) {
  if (!sameOrigin(req.headers)) return NextResponse.json({ error: ORIGIN_DENIED }, { status: 403 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Απαιτείται σύνδεση.' }, { status: 401 });
  const denied = await requireSecondStep(supabase, user);
  if (denied) return denied;

  let body: { token?: unknown; undo?: unknown };
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return NextResponse.json({ error: 'Το αίτημα δεν διαβάστηκε.' }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Το αίτημα δεν διαβάστηκε.' }, { status: 400 });
  }
  const isUndo = body?.undo !== undefined;
  const r = isUndo ? await undoAction(supabase, user.id, body.undo) : await confirmProposal(supabase, user.id, body?.token);
  // ΚΑΤΑΓΡΑΦΗ: τι ενέργεια και πώς τελείωσε. Χωρίς id, ποσά ή κείμενο του χρήστη.
  console.info('noa.confirm', JSON.stringify({ undo: isUndo, ok: r.ok, status: r.status, why: r.why ?? null }));
  if (r.why === 'db' || r.why === 'no-secret') void reportRoute('api/noa/confirm', r.why, { status: r.status });
  return NextResponse.json(
    r.ok ? { ok: true, message: r.message, undo: r.undo ?? null, draft: r.draft ?? null, tab: r.tab ?? null } : { ok: false, error: r.message },
    { status: r.status },
  );
}
