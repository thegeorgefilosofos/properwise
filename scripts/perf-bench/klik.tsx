// ═══════════════════════════════════════════════════════════════════════════
// Ο ΠΑΓΚΟΣ ΤΩΝ ΚΛΙΚ: Ο ΠΡΑΓΜΑΤΙΚΟΣ ΠΙΝΑΚΑΣ, ΟΧΙ ΣΚΗΝΗ ΤΟΥ
// ─────────────────────────────────────────────────────────────────────────
// Ο πάγκος κινητού (mobile.tsx) αποδίδει μία καρτέλα τη φορά, με σκίτσο της
// μπάρας. Για να μετρηθεί πόσα πατήματα θέλει μια δουλειά από την αρχική
// χρειάζεται ΟΛΟΚΛΗΡΟΣ ο πίνακας: μπάρα, επιλογέας ακινήτου, πλαϊνό μενού,
// κάτω πλοήγηση, παράθυρα. Εδώ αποδίδεται το ίδιο το app/dashboard/page.tsx,
// με τον διπλό της βάσης (e2e-money/fakeClient.ts) και τα δεδομένα του
// πάγκου (data.ts, δύο ακίνητα). Το μετρά το scripts/e2e-tria-klik.mjs.
// ═══════════════════════════════════════════════════════════════════════════
import { createRoot } from 'react-dom/client';
import Dashboard from '@/app/dashboard/page';
// Ο ΠΑΡΟΧΟΣ ΘΕΜΑΤΟΣ ΟΠΩΣ ΣΤΟ app/layout.tsx: χωρίς αυτόν ο πίνακας νόμιζε πάντα
// φωτεινό θέμα και η εντολή «Αλλαγή θέματος» του ⌘K έγραφε το αντίθετο στο σκούρο.
import { ThemeProvider } from '@/app/ThemeProvider';
import Typesetter from '@/components/Typesetter';
import { ConfirmHost } from '@/components/ConfirmDialog';
import { theFake } from '../e2e-money/fakeClient';
import { portfolio } from './data';
import type { Responder } from '../e2e-money/fakeDb';
import { DPA_VERSION } from '@/lib/legal/dpa';

const bench = portfolio(2);
// ΝΕΟΣ ΛΟΓΑΡΙΑΣΜΟΣ (`?empty=1`): κανένα ακίνητο, άρα ανοίγει η πρώτη είσοδος
// από το Ε9 (E9Onboard.tsx). Μετρά τη δουλειά «first» του e2e-tria-klik.
if (new URLSearchParams(location.search).get('empty') === '1') bench.rows.user_properties = [];
// ΔΙΚΑ ΤΟΥ, ΟΠΩΣ ΣΤΗ ΒΑΣΗ. Χωρίς `user_id` ο πίνακας τα έβλεπε σαν ακίνητα άλλου (ownProperties κενό).
bench.rows.user_properties = bench.rows.user_properties.map(p => ({ ...(p as object), user_id: 'u1' }));

// ── Ο ΚΥΡΙΟΣ ΠΕΛΑΤΗΣ (`?seg=owner` / `?seg=str`) ─────────────────────────────
// Ο πάγκος ξεκινά ως γραφείο (Επαγγελματίας, δύο ακίνητα, δάνεια). Ο ιδιοκτήτης
// ΕΝΟΣ σπιτιού, ιδιώτης με «Ιδιοκτήτης με Νόα», βλέπει άλλον πίνακα: εδώ μένει
// μόνο το δικό του ακίνητο (μακροχρόνια: Ακίνητο 2, βραχυχρόνια: Ακίνητο 1),
// χωρίς δάνεια και χωρίς πελάτες γραφείου. Συνθετικά, όπως όλος ο πάγκος.
const SEG = new URLSearchParams(location.search).get('seg');
if (SEG === 'owner' || SEG === 'str') {
  const keep = SEG === 'owner' ? 'p1' : 'p0';
  const r = bench.rows as Record<string, unknown[]>;
  for (const [table, rows] of Object.entries(r)) {
    if (!Array.isArray(rows)) continue;
    r[table] = rows.filter(row => {
      const o = row as Record<string, unknown>;
      if (table === 'user_properties') return o.id === keep;
      return o.property_id === undefined || o.property_id === keep;
    });
  }
  r.loans = [];
  r.clients = [];
  // Το ΑΦΜ του ιδιοκτήτη (το θέλει το πακέτο του λογιστή) πάει στο ακίνητο που μένει.
  r.property_settings = [{ id: 'ps0', property_id: keep, user_id: 'u1', owner_name: 'Ιδιοκτήτης Δοκιμών', owner_afm: '099123456' }];
  r.user_properties = r.user_properties.map(p => ({ ...(p as object), client_id: null }));
  r.billing_profiles = [{ user_id: 'u1', plan: 'solo', subscription_status: 'active', profile_type: 'individual', legal_form: 'individual', full_name: 'Ιδιοκτήτης Δοκιμών' }];
}

// ── myDATA (lib/data/mydata.ts) ──────────────────────────────────────────────
// Χωρίς άδεια ως την πρώτη «Σύνδεση»· μετά συνδεδεμένος με φυλαγμένο κλειδί.
// Ο έλεγχος σύνδεσης και η άντληση απαντούν «εντάξει», με δύο παραστατικά.
let mydataLive = false;
const MYDATA_DOCS = [
  { id: 'md1', mark: 400001, counterpart_afm: '090000045', counterpart_name: 'Πάροχος Δοκιμής', doc_type: '1.1', issue_date: '2026-11-10', title: 'Τιμολόγιο', net_cents: 6790, vat_cents: 1630, gross_cents: 8420, is_credit: false, tier: 'review', category: 'electricity', review_reasons: [], needs_attention: false, fetched_at: '2026-11-24T08:00:00Z' },
  { id: 'md2', mark: 400002, counterpart_afm: '090000046', counterpart_name: 'Υδρευση Δοκιμής', doc_type: '1.1', issue_date: '2026-11-02', title: 'Τιμολόγιο', net_cents: 2800, vat_cents: 370, gross_cents: 3170, is_credit: false, tier: 'review', category: 'water', review_reasons: [], needs_attention: false, fetched_at: '2026-11-24T08:00:00Z' },
];
(window as unknown as { __rpc: (fn: string) => { data: unknown; error: null } | undefined }).__rpc = (fn) => {
  if (fn === 'mydata_my_consent') return { data: mydataLive ? { accountantId: 'u1', accountantName: '', status: 'ok', lastSyncAt: '2026-11-24T08:00:00Z', lastNew: 2, error: null, nextRetryAt: null, self: true } : null, error: null };
  if (fn === 'mydata_key_status') return { data: mydataLive ? { stored: true, saved_at: '2026-11-24T08:00:00Z' } : { stored: false }, error: null };
  if (fn === 'mydata_self_connect') { mydataLive = true; return { data: { ok: true }, error: null }; }
  if (fn === 'my_accountants') return { data: [], error: null };
  // Ο κωδικός PIN της πύλης ενοικιαστή (InviteTenant.tsx): γράφεται «εντάξει».
  if (fn === 'set_portal_pin') return { data: true, error: null };
  return undefined;
};
theFake.db.functions.invoke = (async (_fn: string, opts?: { body?: { action?: string } }) =>
  ({ data: opts?.body?.action === 'self' ? { ok: true, added: MYDATA_DOCS.length } : { ok: true }, error: null })) as unknown as typeof theFake.db.functions.invoke;

// Μόνο τα `eq`: αρκούν για να πάρει κάθε ακίνητο τα δικά του.
const applyEq = (rows: unknown[], filters: Array<[string, string, unknown]>) => {
  let out = rows;
  for (const [m, col, val] of filters) {
    if (m !== 'eq') continue;
    out = out.filter(r => {
      const v = (r as Record<string, unknown>)[col];
      return v === undefined || String(v) === String(val);
    });
  }
  return out;
};

let seq = 0;
const respond: Responder = (call) => {
  // ΤΟ ΝΕΟ ΑΚΙΝΗΤΟ ΜΕΝΕΙ ΣΤΗ «ΒΑΣΗ». Αλλιώς η λίστα μετά την αποθήκευση δεν το
  // έχει και δεν μετριέται ποιο ακίνητο ανοίγει (δουλειά «add» στο e2e-tria-klik).
  if (call.table === 'user_properties' && call.op === 'insert') {
    const row = { id: `new${++seq}`, created_at: new Date().toISOString(), ...(call.payload as object) };
    (bench.rows.user_properties as unknown[]).push(row);
    return { data: call.single ? row : [row], error: null };
  }
  // Ο ΠΡΩΤΟΣ ΕΝΟΙΚΙΑΣΤΗΣ (δουλειά «first-tenant»): η γραμμή γυρίζει ολόκληρη, όπως από τη βάση,
  // γιατί από αυτήν βγαίνουν οι δόσεις· και οι δόσεις μένουν, ώστε να φαίνονται στην καρτέλα του.
  if (call.table === 'tenants' && call.op === 'insert') {
    const row = { id: `tenant${++seq}`, created_at: new Date().toISOString(), ...(call.payload as object) };
    bench.rows.tenants = [...(bench.rows.tenants ?? []), row] as never;
    return { data: call.single ? row : [row], error: null };
  }
  if (call.table === 'rent_payments' && call.op === 'upsert' && Array.isArray(call.payload) && new URLSearchParams(location.search).get('empty') === '1') {
    bench.rows.rent_payments = [...(bench.rows.rent_payments ?? []), ...call.payload.map((r: object) => ({ id: `rent${++seq}`, ...r }))] as never;
    return { data: null, error: null };
  }
  // Ο ΣΥΝΔΕΣΜΟΣ ΤΗΣ ΠΥΛΗΣ ΕΝΟΙΚΙΑΣΤΗ: η βάση δίνει πίσω το κουπόνι (lib/data/portal.ts, `create`).
  if (call.table === 'portal_links' && call.op === 'insert') {
    const row = { token: `benchportal${++seq}`, tenant_id: (call.payload as { tenant_id?: string | null })?.tenant_id ?? null };
    return { data: call.single ? row : [row], error: null };
  }
  // Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ ΚΡΑΤΑ ΘΕΣΗ ΓΙΑ ΤΗΝ ΑΝΑΙΡΕΣΗ (myaade_imports) ΠΡΙΝ ΓΡΑΨΕΙ:
  // χωρίς ταυτότητα πίσω, η καταχώρηση σταματά πριν από το πρώτο ακίνητο.
  if (call.op === 'insert' && call.single) return { data: { id: `${call.table}-${++seq}` }, error: null };
  // Η ΕΞΟΦΛΗΣΗ ΛΕΕΙ ΠΟΣΕΣ ΓΡΑΜΜΕΣ ΑΛΛΑΞΕ (`markPaidIfOpen`, lib/data/rent.ts): χωρίς γραμμή πίσω
  // η δουλειά «bank» έβγαζε «Δεν καταχωρήθηκε», δηλαδή μετρούσε σφάλμα του διπλού.
  if (call.op === 'update' && call.table === 'rent_payments') {
    const id = call.filters.find(f => f[0] === 'eq' && f[1] === 'id')?.[2];
    return { data: call.single ? { id } : [{ id }], error: null };
  }
  // Ό,τι γράφεται στο ακίνητο ξαναδιαβάζεται: ο ΕΝΦΙΑ της πρώτης εισόδου φαίνεται στην αρχική.
  if (call.op === 'update' && call.table === 'user_properties') {
    for (const row of applyEq(bench.rows.user_properties ?? [], call.filters)) Object.assign(row as object, call.payload);
  }
  if (call.op !== 'select') return { data: null, error: null };
  if (call.table === 'mydata_docs') return { data: mydataLive ? MYDATA_DOCS : [], error: null };
  const rows = bench.rows[call.table];
  if (!rows) return { data: call.single ? null : [], error: null };
  const kept = applyEq(rows, call.filters);
  return { data: call.single ? (kept[0] ?? null) : kept, error: null };
};
window.__respond = respond;

// Η ΣΥΜΒΑΣΗ ΕΠΕΞΕΡΓΑΣΙΑΣ ΕΙΝΑΙ ΗΔΗ ΑΠΟΔΕΚΤΗ, ΟΤΑΝ ΤΟ ΖΗΤΑ Η ΔΟΥΛΕΙΑ (`?dpa=accepted`).
// Η δουλειά «bank» μετρά τον ιδιοκτήτη που ανεβάζει την κίνηση, όχι την πρώτη
// αποδοχή της σύμβασης: η κίνηση γράφει τον πληρωτή, στοιχείο τρίτου, άρα
// περνά από το `ensureDpa` (lib/rent/settleFromBank.ts). Ο χρήστης του πάγκου
// την έχει αποδεχτεί στην τρέχουσα έκδοση· οι άλλες δουλειές μένουν χωρίς.
if (new URLSearchParams(location.search).get('dpa') === 'accepted') {
  theFake.db.auth.getUser = async () => ({ data: { user: { id: 'u1', email: 'dokimi@example.com', user_metadata: { dpa_version: DPA_VERSION } } }, error: null });
}

// ΤΑ ΑΡΧΕΙΑ ΤΟΥ ΦΑΚΕΛΟΥ ΚΑΤΕΒΑΙΝΟΥΝ. Ο διπλός δίνει `blob:<διαδρομή>`, που ο
// περιηγητής αρνείται να φέρει· το πακέτο του λογιστή τα κατεβάζει όλα πριν
// σταλεί και έμενε για πάντα στο «Αποστέλλεται». Εδώ δείχνουν σε διαδρομή του
// πάγκου, που την απαντά το e2e-tria-klik.mjs.
const bucket = theFake.db.storage.from;
theFake.db.storage.from = (() => {
  const b = bucket();
  const url = (path: string) => `${location.origin}/bench-files/${encodeURIComponent(path)}`;
  return {
    ...b,
    createSignedUrl: async (path: string) => ({ data: { signedUrl: url(path) }, error: null }),
    createSignedUrls: async (paths: string[]) => ({ data: paths.map(path => ({ path, signedUrl: url(path), error: null })), error: null }),
  };
}) as typeof bucket;

const host = document.createElement('div');
document.body.appendChild(host);
createRoot(host).render(<ThemeProvider><Typesetter /><Dashboard /><ConfirmHost /></ThemeProvider>);
