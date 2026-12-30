// ═══════════════════════════════════════════════════════════════════════════
// ΔΙΕΥΘΥΝΣΗ ΑΝΕΒΑΣΜΑΤΟΣ ΓΙΑ ΜΙΑ ΦΩΤΟΓΡΑΦΙΑ ΤΗΣ ΠΥΛΗΣ ΕΝΟΙΚΙΑΣΤΗ
// ─────────────────────────────────────────────────────────────────────────
// Ο ενοικιαστής δεν έχει λογαριασμό: η ταυτότητά του είναι το κουπόνι του
// συνδέσμου και, όταν ο ιδιοκτήτης το όρισε, ο κωδικός. Τα δύο τα κρίνει η
// βάση (`portal_upload_slot`), που μετρά τον λάθος κωδικό στο ίδιο κλείδωμα με
// την είσοδο και κόβει στις είκοσι φωτογραφίες την ώρα. Μόνο μετά ο ρόλος
// υπηρεσίας υπογράφει διεύθυνση για ΜΙΑ διαδρομή μέσα στον φάκελο του
// κουπονιού. Η λογική και ο λόγος της ζουν στο lib/portal/uploadSlot.ts.
//
// Ο ΑΝΩΝΥΜΟΣ ΔΕΝ ΓΡΑΦΕΙ ΠΙΑ ΑΠΕΥΘΕΙΑΣ ΣΤΟ BUCKET: η πολιτική εισαγωγής έφυγε
// στο 20261003110000. Αυτή η διαδρομή είναι ο μόνος δρόμος.
//
// ΚΑΙ Η ΛΗΨΗ ΕΝΟΣ ΚΟΙΝΟΠΟΙΗΜΕΝΟΥ ΕΓΓΡΑΦΟΥ (`op: 'file'`, 20261211160000). Ίδια
// σειρά: προέλευση, σώμα, κλειδί υπηρεσίας, άδεια από τη βάση
// (`portal_document_path`) και μόνο τότε υπογραφή 60 δευτερολέπτων
// (lib/portal/fileGrant.ts). Στην ίδια διαδρομή γιατί κάθε νέα διαδρομή API
// ανεβαίνει ως χωριστή συνάρτηση (docs/perf/server.json).
//
// ΚΑΙ Η ΕΙΔΟΠΟΙΗΣΗ ΤΟΥ ΙΔΙΟΚΤΗΤΗ ΓΙΑ ΤΗ ΔΗΛΩΣΗ ΠΛΗΡΩΜΗΣ (`op: 'declared'`,
// lib/push/declared.ts). Η απάντηση είναι πάντα ίδια: ο ενοικιαστής δεν μαθαίνει
// αν ο ιδιοκτήτης έχει συσκευή με ειδοποιήσεις.
// ═══════════════════════════════════════════════════════════════════════════

import { NextResponse } from 'next/server';
import { sameOrigin, ORIGIN_DENIED } from '@/lib/api/origin';
import { createServiceClient, serviceClientError, SERVICE_CLIENT_LOG } from '@/lib/supabase/service';
import { grantPortalUpload, readUploadAsk, type SlotClient } from '@/lib/portal/uploadSlot';
import { grantPortalFile, isFileAsk, readFileAsk, type FileClient } from '@/lib/portal/fileGrant';
import { autoSettle, WAIT } from '@/lib/banking/auto';
import { SYNC_ON_DECLARE_MS } from '@/lib/banking/rentSync';
import { isDeclaredAsk, isRequestAsk, notifyDeclared, notifyRequest, ownerOfDeclared, readDeclaredAsk } from '@/lib/push/declared';
import { sendPush, vapidKeys } from '@/lib/push/send';
import { msgLocale } from '@/lib/i18n/locale';
import { reportRoute } from '@/lib/observability/route';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Καμία αποθήκευση και κανένα ευρετήριο: η απάντηση κουβαλά διεύθυνση αρχείου.
const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

export async function POST(request: Request) {
  // Τη φωνάζει μόνο η σελίδα της πύλης, από τον ίδιο ιστότοπο.
  if (!sameOrigin(request.headers)) {
    return NextResponse.json({ error: ORIGIN_DENIED }, { status: 403, headers: NO_STORE });
  }

  const body: unknown = await request.json().catch(() => null);
  const declared = isDeclaredAsk(body) ? readDeclaredAsk(body) : null;
  if (declared && 'error' in declared) return NextResponse.json({ error: declared.error }, { status: 400, headers: NO_STORE });
  const fault = isRequestAsk(body) ? body.token : null;
  const wantsFile = isFileAsk(body);
  const fileAsk = wantsFile ? readFileAsk(body) : null;
  if (fileAsk && 'error' in fileAsk) return NextResponse.json({ error: fileAsk.error }, { status: 400, headers: NO_STORE });
  const ask = wantsFile || declared || fault ? null : readUploadAsk(body);
  if (ask && 'error' in ask) return NextResponse.json({ error: ask.error }, { status: 400, headers: NO_STORE });

  const missing = serviceClientError(process.env);
  if (missing) {
    console.info('[portal/upload-url]', SERVICE_CLIENT_LOG, missing);
    void reportRoute('api/portal/upload-url', 'service client missing', { status: 503 });
    return NextResponse.json({ error: 'Η αποστολή φωτογραφιών δεν είναι διαθέσιμη αυτή τη στιγμή.' }, { status: 503, headers: NO_STORE });
  }
  const db = createServiceClient();
  const deps = (keys: Parameters<typeof sendPush>[2]) => ({
    now: Date.now(),
    langOf: (id: string) => db.auth.admin.getUserById(id).then(u => (u.error ? 'el' as const : msgLocale(u.data.user?.user_metadata)), () => 'el' as const),
    send: (sub: Parameters<typeof sendPush>[0], msg: Parameters<typeof sendPush>[1]) => sendPush(sub, msg, keys),
  });
  if (fault) {
    const keys = vapidKeys(process.env);
    if (!('missing' in keys)) {
      const r = await notifyRequest(db, fault, deps(keys));
      if (r.error) void reportRoute('api/portal/upload-url', 'request push not sent', { status: 502, code: r.error });
    }
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }
  if (declared) {
    // Με συνδεδεμένη τράπεζα, πρώτα εκείνη: το IRIS μπαίνει σε δευτερόλεπτα και η
    // δόση κλείνει μόνη της. Τότε η δήλωση δεν έχει πια τι να ειδοποιήσει.
    const owner = await ownerOfDeclared(db, declared);
    if (owner) {
      const bank = await autoSettle(db, owner, SYNC_ON_DECLARE_MS, process.env, WAIT.declare);
      if (bank.error) void reportRoute('api/portal/upload-url', 'rent sync', { status: 502, code: bank.error });
    }
    const keys = vapidKeys(process.env);
    if (!('missing' in keys)) {
      const r = await notifyDeclared(db, declared, deps(keys));
      if (r.error) void reportRoute('api/portal/upload-url', 'declared push not sent', { status: 502, code: r.error });
    }
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }
  const service: SlotClient & FileClient = db;

  if (fileAsk) {
    const fileReply = await grantPortalFile(service, fileAsk);
    if (fileReply.status >= 500) void reportRoute('api/portal/upload-url', 'file not granted', { status: fileReply.status });
    return NextResponse.json(fileReply.body, { status: fileReply.status, headers: NO_STORE });
  }
  if (!ask) return NextResponse.json({ error: 'bad request' }, { status: 400, headers: NO_STORE });
  const reply = await grantPortalUpload(service, ask, Date.now(), crypto.randomUUID().slice(0, 8));
  // Ούτε το κουπόνι ούτε ο κωδικός της πύλης ταξιδεύουν: μόνο ο κωδικός HTTP.
  if (reply.status >= 500) void reportRoute('api/portal/upload-url', 'upload slot not granted', { status: reply.status });
  return NextResponse.json(reply.body, { status: reply.status, headers: NO_STORE });
}
