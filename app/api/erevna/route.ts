// ═══════════════════════════════════════════════════════════════════════════
// /api/erevna: Η ΑΠΑΝΤΗΣΗ ΣΤΗΝ ΕΡΕΥΝΑ ΙΔΙΟΚΤΗΤΩΝ
// ─────────────────────────────────────────────────────────────────────────
// Δημόσια, χωρίς σύνδεση: η έρευνα απευθύνεται και σε όποιον δεν έχει
// λογαριασμό. Γι' αυτό η φύλαξη είναι στο αίτημα, όχι στον χρήστη:
//   · μόνο από τη δική μας προέλευση και μόνο JSON, χωρίς κρυφή μνήμη·
//   · όριο ανά διεύθυνση στη μνήμη και συνολικό ταβάνι στη βάση·
//   · έλεγχος κάθε πεδίου πριν από τη βάση (lib/erevna/answers.ts)·
//   · ο πίνακας ανοίγει μόνο στον ρόλο υπηρεσίας, μέσω της `survey_submit`.
// Η σειρά και οι αποφάσεις ζουν στο lib/erevna/submit.ts, με δοκιμή.
// Καμία διεύθυνση, κανένα email, κανένα κείμενο στα αρχεία καταγραφής.
// ═══════════════════════════════════════════════════════════════════════════
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { sameOrigin, ORIGIN_DENIED } from '@/lib/api/origin';
import { createServiceClient, serviceClientError, SERVICE_CLIENT_LOG } from '@/lib/supabase/service';
import { siteUrl } from '@/lib/core/site';
import { KEY_ENV } from '@/lib/inbound/fetchBody';
import { reportRoute } from '@/lib/observability/route';
import { SURVEY_CODE_PARAM } from '@/lib/erevna/code';
import { mintSurveyCode } from '@/lib/erevna/mint';
import { createLimiter, clientKey } from '@/lib/erevna/limiter';
import { sendSurveyMail } from '@/lib/erevna/mail';
import { submitSurvey } from '@/lib/erevna/submit';

export const dynamic = 'force-dynamic';

const ROUTE = 'api/erevna';
const NO_STORE = { 'Cache-Control': 'no-store' };

// Πέντε απαντήσεις ανά διεύθυνση σε δέκα λεπτά: ένα νοικοκυριό με δύο
// ιδιοκτήτες χωρά, ένα σενάριο που πατά επανάληψη όχι.
const limiter = createLimiter({ limit: 5, windowMs: 10 * 60_000, maxKeys: 5_000 });

export async function POST(request: NextRequest) {
  if (!sameOrigin(request.headers)) return NextResponse.json({ ok: false, error: ORIGIN_DENIED }, { status: 403, headers: NO_STORE });
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return NextResponse.json({ ok: false, error: 'Μη αποδεκτή μορφή.' }, { status: 415, headers: NO_STORE });
  }
  let body: unknown = null;
  try { body = await request.json(); } catch { body = null; }

  const missing = serviceClientError(process.env);
  if (missing) {
    console.info('[erevna]', SERVICE_CLIENT_LOG, missing);
    void reportRoute(ROUTE, 'not configured', { status: 503 });
    return NextResponse.json({ ok: false, error: 'Η έρευνα δεν δέχεται απαντήσεις αυτή τη στιγμή.' }, { status: 503, headers: NO_STORE });
  }
  const db = createServiceClient();

  const out = await submitSurvey({
    limiter,
    mint: mintSurveyCode,
    rpc: async (fn, args) => {
      const { data, error } = await db.rpc(fn, args);
      return { data, error };
    },
    mail: (to, link, key) => sendSurveyMail({ to, link, key, apiKey: process.env[KEY_ENV] }),
    link: code => siteUrl(`/signup?${SURVEY_CODE_PARAM}=${code}`),
  }, { key: clientKey(request.headers), body });

  if (out.status >= 500) void reportRoute(ROUTE, 'submit failed', { status: out.status });
  return NextResponse.json(out.body, { status: out.status, headers: NO_STORE });
}
