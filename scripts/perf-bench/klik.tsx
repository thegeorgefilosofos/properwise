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
import Typesetter from '@/components/Typesetter';
import { ConfirmHost } from '@/components/ConfirmDialog';
import { theFake } from '../e2e-money/fakeClient';
import { portfolio } from './data';
import type { Responder } from '../e2e-money/fakeDb';

const bench = portfolio(2);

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
  if (call.op !== 'select') return { data: null, error: null };
  const rows = bench.rows[call.table];
  if (!rows) return { data: call.single ? null : [], error: null };
  const kept = applyEq(rows, call.filters);
  return { data: call.single ? (kept[0] ?? null) : kept, error: null };
};
window.__respond = respond;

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
createRoot(host).render(<><Typesetter /><Dashboard /><ConfirmHost /></>);
