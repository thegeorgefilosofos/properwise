// ═══════════════════════════════════════════════════════════════════════════
// Η ΣΥΝΔΕΣΗ ΜΕ ΤΗΝ ΤΡΑΠΕΖΑ: ΚΑΤΑΣΤΑΣΗ, ΕΝΑΡΞΗ, ΕΠΙΣΤΡΟΦΗ, ΕΛΕΓΧΟΣ, ΔΙΑΚΟΠΗ
// ─────────────────────────────────────────────────────────────────────────
// ΜΙΑ ΔΙΑΔΡΟΜΗ ΓΙΑ ΟΛΑ: κάθε νέα διαδρομή API ανεβαίνει ως χωριστή συνάρτηση
// (docs/perf/server.json).
//
//   GET                  μία απάντηση για τρία ερωτήματα: προσφέρεται, ποιες
//                        συνδέσεις υπάρχουν, πόσες χρεώνονται.
//   GET ?state&code      ο χρήστης γύρισε από την τράπεζα. Εδώ και όχι στη σελίδα:
//                        ένα `code` στη διεύθυνση της εφαρμογής θα το έπαιρνε για
//                        δικό της κωδικό εισόδου η βιβλιοθήκη της συνεδρίας.
//   POST op=banks        οι τράπεζες για επιλογή
//   POST op=start        ξεκινά σύνδεση, γυρίζει τη διεύθυνση της τράπεζας
//   POST op=sync         διαβάζει τώρα και εξοφλεί ό,τι ταιριάζει με βεβαιότητα
//   POST op=stop         διακόπτει και στην πλευρά της τράπεζας
//
// ΤΟ «ΓΙΑΤΙ ΟΧΙ» ΤΑΞΙΔΕΥΕΙ ΜΟΝΟ ΠΡΟΣ ΤΑ ΜΕΣΑ. Οταν λείπει ρύθμιση, ο λόγος
// γράφεται στα αρχεία καταγραφής του διακομιστή, ονομαστικά. Στον χρήστη πάει
// σκέτο `available: false`: ονόματα μεταβλητών δεν εκτίθενται σε κανέναν.
//
// ΤΟ `state` ΕΙΝΑΙ Η ΓΡΑΜΜΗ ΤΗΣ ΣΥΝΔΕΣΗΣ και διαβάζεται με την ταυτότητα του
// χρήστη (RLS): κωδικός που γύρισε για άλλον δεν ολοκληρώνει τίποτα.
// ═══════════════════════════════════════════════════════════════════════════
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient, serviceClientError } from '@/lib/supabase/service';
import { requireSecondStep } from '@/lib/auth/secondStep';
import { sameOrigin, ORIGIN_DENIED } from '@/lib/api/origin';
import { siteUrl } from '@/lib/core/site';
import { aisConfigError, getAisProvider } from '@/lib/banking/provider';
import { autoSettle, eligible, WAIT } from '@/lib/banking/auto';
import { SYNC_ON_DECLARE_MS } from '@/lib/banking/rentSync';
import * as connections from '@/lib/data/bankConnections';
import * as bankStore from '@/lib/data/rentBank';
import { reportRoute, codeOf } from '@/lib/observability/route';

export const dynamic = 'force-dynamic';
/** Η τράπεζα απαντά αργά· το όριο του παρόχου είναι 20 δευτερόλεπτα ανά κλήση. */
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const back = (result: 'ok' | 'no' | 'account') => NextResponse.redirect(siteUrl(`/dashboard?tab=tenant&bank=${result}`), 303);
const NOT_NOW = 'Η τράπεζα δεν απάντησε. Νέα προσπάθεια σε λίγο.';

async function who() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { denied: NextResponse.json({ error: 'Απαιτείται σύνδεση.' }, { status: 401 }) };
  // Η μισή συνεδρία (συσκευή δηλωμένη, εξαψήφιος όχι) δεν περνά:
  // lib/auth/secondStep.ts.
  const denied = await requireSecondStep(supabase, user);
  return denied ? { denied } : { supabase, user };
}

export async function GET(request: Request) {
  const w = await who();
  const q = new URL(request.url).searchParams, state = (q.get('state') ?? '').toLowerCase();
  if (w.denied) return state ? back('no') : w.denied;
  const { supabase, user } = w;
  const offered = eligible(user.id, process.env);

  if (state) {
    const code = q.get('code') ?? '';
    if (!offered || !UUID.test(state) || serviceClientError(process.env)) return back('no');
    const mine = await connections.ofUser(supabase, user.id);
    if (!mine.connections.some(c => c.id === state)) return back('no');
    // «Ακύρωση» στην τράπεζα: γυρίζει `error` αντί για `code`. Τίποτα δεν χάλασε.
    if (!code) return back('no');
    try {
      const payee = await bankStore.payee(supabase, user.id);
      const f = await getAisProvider(process.env).finishConnection(code, payee.data?.iban ?? null);
      const service = createServiceClient();
      const { error } = await connections.saveRef(service, user.id, state, f.externalRef);
      if (error) throw Object.assign(new Error('ref'), { code: error });
      const on = await connections.patch(supabase, user.id, state, { status: 'active', consent_expires_at: f.consentExpiresAt, last_error: null });
      if (on.error) throw on.error;
      await autoSettle(service, user.id, 0, process.env, WAIT.owner);
      return back('ok');
    } catch (e) {
      // Ενέκρινε άλλον λογαριασμό από αυτόν που μπαίνει το ενοίκιο: δεν χάλασε τίποτα.
      if (codeOf(e) === 'RENT_ACCOUNT_MISSING') return back('account');
      void reportRoute('api/banking', 'connection not finished', { status: 502, code: codeOf(e) });
      return back('no');
    }
  }

  const reason = aisConfigError(process.env);
  if (reason) console.info('[banking] η σύνδεση τράπεζας δεν προσφέρεται:', reason);
  const { connections: cs, error } = await connections.ofUser(supabase, user.id);
  if (error) {
    void reportRoute('api/banking', 'connections not read', { status: 502, code: codeOf(error) });
    return NextResponse.json({ error: 'Οι τραπεζικές συνδέσεις δεν διαβάστηκαν.' }, { status: 502 });
  }
  return NextResponse.json({
    available: offered,
    connections: cs,
    // Οσες θέλουν ενέργεια, με τη σειρά που πρέπει να τη λάβουν.
    attention: connections.needingAttention(cs).map(c => c.id),
    billable: connections.billableCount(cs),
  });
}

export async function POST(request: Request) {
  if (!sameOrigin(request.headers)) return NextResponse.json({ error: ORIGIN_DENIED }, { status: 403 });
  const w = await who();
  if (w.denied) return w.denied;
  const { supabase, user } = w;
  if (!eligible(user.id, process.env) || serviceClientError(process.env)) return NextResponse.json({ error: 'Η σύνδεση με την τράπεζα δεν είναι διαθέσιμη.' }, { status: 404 });
  const b = (await request.json().catch(() => null) ?? {}) as { op?: unknown; bank?: unknown; id?: unknown };
  const provider = getAisProvider(process.env);
  try {
    if (b.op === 'banks') return NextResponse.json({ banks: (await provider.institutions('GR')).map(x => ({ id: x.id, name: x.name })) });
    if (b.op === 'sync') {
      const r = await autoSettle(createServiceClient(), user.id, SYNC_ON_DECLARE_MS, process.env, WAIT.owner);
      if (r.error) void reportRoute('api/banking', 'rent sync', { status: 502, code: r.error });
      return NextResponse.json({ settled: r.settled.length, skipped: r.skipped, failed: !!r.error });
    }
    if (b.op === 'start') {
      const bank = typeof b.bank === 'string' && /^GR\/.{1,120}$/.test(b.bank) ? b.bank : '';
      if (!bank) return NextResponse.json({ error: 'Διάλεξε τράπεζα.' }, { status: 400 });
      const c = await connections.begin(supabase, user.id, { provider: provider.id, institutionId: bank, institutionName: bank.slice(3) });
      if (!c.id) throw Object.assign(new Error('begin'), { code: 'begin' });
      const s = await provider.startConnection({ institutionId: bank, redirectUrl: siteUrl('/api/banking'), reference: c.id });
      return NextResponse.json({ url: s.authUrl });
    }
    if (b.op === 'stop') {
      const id = typeof b.id === 'string' && UUID.test(b.id) ? b.id : '';
      const mine = await connections.ofUser(supabase, user.id);
      if (!mine.connections.some(c => c.id === id)) return NextResponse.json({ error: 'Η σύνδεση δεν βρέθηκε.' }, { status: 404 });
      const { ref } = await connections.refOf(createServiceClient(), user.id, id);
      // Πρώτα η δική μας πλευρά: ακόμη κι αν ο πάροχος δεν απαντήσει, εμείς δεν ξαναδιαβάζουμε.
      const { error } = await connections.patch(supabase, user.id, id, { status: 'revoked' });
      if (error) throw error;
      if (ref) await provider.close(ref).catch(e => { void reportRoute('api/banking', 'session not closed', { status: 502, code: codeOf(e) }); });
      return NextResponse.json({ ok: true });
    }
  } catch (e) {
    void reportRoute('api/banking', 'bank call failed', { status: 502, code: codeOf(e) });
    return NextResponse.json({ error: NOT_NOW }, { status: 502 });
  }
  return NextResponse.json({ error: 'bad request' }, { status: 400 });
}
