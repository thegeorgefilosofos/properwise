// ═══════════════════════════════════════════════════════════════════════════
// Η ΑΠΑΝΤΗΣΗ ΣΤΗΝ ΕΡΕΥΝΑ ΙΔΙΟΚΤΗΤΩΝ (η δουλειά πίσω από την ενέργεια διακομιστή)
// ─────────────────────────────────────────────────────────────────────────
// Η ενέργεια app/erevna/actions.ts καλεί αυτό το αρχείο. Ηταν η διαδρομή
// `/api/erevna` (route.ts): μία συνάρτηση παραπάνω σε κάθε ανάπτυξη,
// 1,9 MB (1,3 MB runtime του next και 0,5 MB κώδικας) και το σύνολο ανέβαινε
// 188,6 → 190,6 MB πάνω από το όριο των 189,9 (docs/perf/server.json). Η
// ενέργεια τρέχει πλέον μέσα στη συνάρτηση που ήδη αποδίδει τη σελίδα (ο
// διανομέας του /en, όπως το /xartis και το /methodologia): καμία νέα συνάρτηση.
//
// Δημόσια, χωρίς σύνδεση: η έρευνα απευθύνεται και σε όποιον δεν έχει
// λογαριασμό. Γι' αυτό η φύλαξη είναι στο αίτημα, όχι στον χρήστη:
//   · μόνο από τη δική μας προέλευση (το next ελέγχει Origin/Host και το
//     `sameOrigin` ξανά εδώ, όπως σε κάθε διαδρομή που γράφει)·
//   · όριο ανά διεύθυνση στη μνήμη και συνολικό ταβάνι στη βάση·
//   · έλεγχος κάθε πεδίου πριν από τη βάση (lib/erevna/answers.ts)·
//   · ο πίνακας ανοίγει μόνο στον ρόλο υπηρεσίας, μέσω της `survey_submit`.
// Η σειρά και οι αποφάσεις ζουν στο lib/erevna/submit.ts, με δοκιμή.
// Καμία διεύθυνση, κανένα email, κανένα κείμενο στα αρχεία καταγραφής.
// ═══════════════════════════════════════════════════════════════════════════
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
import type { SubmitBody } from '@/lib/erevna/submit';

const ROUTE = 'erevna/submit';

// Πέντε απαντήσεις ανά διεύθυνση σε δέκα λεπτά: ένα νοικοκυριό με δύο
// ιδιοκτήτες χωρά, ένα σενάριο που πατά επανάληψη όχι.
const limiter = createLimiter({ limit: 5, windowMs: 10 * 60_000, maxKeys: 5_000 });

/** Το app/erevna/actions.ts δίνει τις κεφαλίδες του αιτήματος· εδώ ζει ό,τι αγγίζει τη βάση (φύλακας service-role: μόνο lib/). */
export async function serveErevna(h: Headers, body: unknown): Promise<SubmitBody> {
  if (!sameOrigin(h)) return { ok: false, error: ORIGIN_DENIED };

  const missing = serviceClientError(process.env);
  if (missing) {
    console.info('[erevna]', SERVICE_CLIENT_LOG, missing);
    void reportRoute(ROUTE, 'not configured', { status: 503 });
    return { ok: false, error: 'Η έρευνα δεν δέχεται απαντήσεις αυτή τη στιγμή.' };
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
  }, { key: clientKey(h), body });

  if (out.status >= 500) void reportRoute(ROUTE, 'submit failed', { status: out.status });
  return out.body;
}
