// npx tsx lib/data/portalShare.test.ts
// ═══════════════════════════════════════════════════════════════════════════
// Ο,ΤΙ ΑΝΟΙΓΕΙ Ο ΙΔΙΟΚΤΗΤΗΣ ΠΡΟΣ ΤΗΝ ΠΥΛΗ, ΤΟ ΑΝΟΙΓΕΙ ΡΗΤΑ (20261211160000)
// ─────────────────────────────────────────────────────────────────────────
// Τρεις εγγραφές της πλευράς του ιδιοκτήτη: ο τρόπος επικοινωνίας, η
// κοινοποίηση εγγράφου και τα μηνύματα. Καθεμία γράφει ΜΟΝΟ τις στήλες της
// δεμένη σε ακίνητο και χρήστη. Αρνείται επίσης τοπικά ό,τι η βάση θα αρνιόταν
// (ανοιχτή επικοινωνία χωρίς τιμή, κενό μήνυμα). Ψεύτικος πελάτης: καταγράφει
// τι γράφτηκε και με ποια φίλτρα.
// ═══════════════════════════════════════════════════════════════════════════
import { saveContact } from './portal';
import { setShared, SHARE_COLUMNS } from './documents';
import { send, remove, ofTenant, MESSAGE_MAX } from './portalMessages';
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { if (c) pass++; else { fail++; console.error('✗ ' + n); } };

type Call = { table: string; op: string; payload?: unknown; filters: [string, unknown][]; columns?: string };
function fakeDb() {
  const calls: Call[] = [];
  const db = {
    from(table: string) {
      const mk = (op: string, payload?: unknown, columns?: string) => {
        const call: Call = { table, op, payload, filters: [], columns };
        calls.push(call);
        const chain: Record<string, unknown> = {
          eq(c: string, v: unknown) { call.filters.push([c, v]); return chain; },
          order() { return chain; },
          limit() { return chain; },
          select() { return chain; },
          then(res: (v: { data: unknown; error: null }) => unknown) { return Promise.resolve({ data: [], error: null }).then(res); },
        };
        return chain;
      };
      return {
        update: (p: unknown) => mk('update', p),
        insert: (p: unknown) => mk('insert', p),
        delete: () => mk('delete'),
        select: (c: string) => mk('select', undefined, c),
      };
    },
  };
  return { db: db as never, calls };
}
const has = (c: Call, col: string, v: unknown) => c.filters.some(([k, x]) => k === col && x === v);

void (async () => {
  // ── 1. ΤΡΟΠΟΣ ΕΠΙΚΟΙΝΩΝΙΑΣ ─────────────────────────────────────────────
  {
    const { db, calls } = fakeDb();
    const r = await saveContact(db, 'P1', 'U1', { shown: true, kind: 'phone', value: '  6912345678 ' });
    ok('ανοιχτό με τιμή: γράφεται', r.error === null && calls.length === 1);
    ok('μόνο οι τρεις στήλες της επικοινωνίας', JSON.stringify(calls[0].payload) === JSON.stringify({ contact_shown: true, contact_kind: 'phone', contact_value: '6912345678' }));
    ok('δεμένο σε ακίνητο και χρήστη', calls[0].table === 'portal_links' && has(calls[0], 'property_id', 'P1') && has(calls[0], 'user_id', 'U1'));
  }
  {
    const { db, calls } = fakeDb();
    const r = await saveContact(db, 'P1', 'U1', { shown: true, kind: 'email', value: '   ' });
    ok('ανοιχτό χωρίς τιμή: άρνηση χωρίς κλήση', r.error !== null && calls.length === 0);
  }
  {
    const { db, calls } = fakeDb();
    await saveContact(db, 'P1', 'U1', { shown: false, kind: 'email', value: 'a@b.gr' });
    ok('κλειστό: η τιμή μένει για την επόμενη φορά, η πύλη δεν τη δείχνει', JSON.stringify(calls[0].payload) === JSON.stringify({ contact_shown: false, contact_kind: 'email', contact_value: 'a@b.gr' }));
  }
  {
    const { db, calls } = fakeDb();
    const r = await saveContact(db, 'P1', 'U1', { shown: true, kind: 'phone', value: 'x'.repeat(121) });
    ok('πάνω από 120 χαρακτήρες: άρνηση χωρίς κλήση', r.error !== null && calls.length === 0);
  }

  // Ο,ΤΙ ΔΕΝ ΓΙΝΕΤΑΙ ΣΥΝΔΕΣΜΟΣ ΣΤΗΝ ΠΥΛΗ ΔΕΝ ΓΡΑΦΕΤΑΙ. Η πύλη δείχνει μόνο τιμή
  // που περνά το contactHref· χωρίς τον ίδιο έλεγχο εδώ, ο ιδιοκτήτης θα άνοιγε
  // επικοινωνία που ο ενοικιαστής δεν βλέπει ποτέ.
  {
    const { db, calls } = fakeDb();
    const r = await saveContact(db, 'P1', 'U1', { shown: true, kind: 'phone', value: 'καλέστε με' });
    ok('τηλέφωνο χωρίς ψηφία: άρνηση χωρίς κλήση', r.error !== null && calls.length === 0 && /τηλέφωνο/i.test(r.error?.message ?? ''));
    const e = await saveContact(db, 'P1', 'U1', { shown: false, kind: 'email', value: 'όχι-email' });
    ok('email χωρίς @ με κλειστή επιλογή: άρνηση χωρίς κλήση', e.error !== null && calls.length === 0 && /email|ταχυδρομείο/i.test(e.error?.message ?? ''));
    const good = await saveContact(db, 'P1', 'U1', { shown: true, kind: 'email', value: 'owner@example.com' });
    ok('έγκυρο email: γράφεται', good.error === null && calls.length === 1);
  }

  // ── 2. ΚΟΙΝΟΠΟΙΗΣΗ ΕΓΓΡΑΦΟΥ ────────────────────────────────────────────
  {
    const { db, calls } = fakeDb();
    await setShared(db, 'D1', 'P1', 'U1', 'T1');
    ok('κοινοποίηση: γράφει μόνο τον ενοικιαστή', JSON.stringify(calls[0].payload) === JSON.stringify({ shared_tenant_id: 'T1' }));
    ok('κοινοποίηση: δεμένη σε έγγραφο, ακίνητο και χρήστη',
      calls[0].table === 'property_documents' && has(calls[0], 'id', 'D1') && has(calls[0], 'property_id', 'P1') && has(calls[0], 'user_id', 'U1'));
    const b = fakeDb();
    await setShared(b.db, 'D1', 'P1', 'U1', null);
    ok('ανάκληση κοινοποίησης: null', JSON.stringify(b.calls[0].payload) === JSON.stringify({ shared_tenant_id: null }));
    ok('οι στήλες της λίστας κοινοποίησης χωρίς διαδρομή αρχείου', !SHARE_COLUMNS.includes('file_path') && SHARE_COLUMNS.includes('shared_tenant_id'));
  }

  // ── 3. ΜΗΝΥΜΑΤΑ ────────────────────────────────────────────────────────
  {
    const { db, calls } = fakeDb();
    const r = await send(db, { propertyId: 'P1', tenantId: 'T1', kind: 'notice', body: '  Διακοπή νερού  ' });
    ok('αποστολή: γράφεται', r.error === null && calls[0]?.op === 'insert' && calls[0].table === 'portal_messages');
    ok('αποστολή: κομμένα κενά, ακίνητο και ενοικιαστής', JSON.stringify(calls[0].payload) === JSON.stringify({ property_id: 'P1', tenant_id: 'T1', kind: 'notice', body: 'Διακοπή νερού' }));
  }
  {
    const { db, calls } = fakeDb();
    const r = await send(db, { propertyId: 'P1', tenantId: 'T1', kind: 'message', body: '   ' });
    ok('κενό μήνυμα: άρνηση χωρίς κλήση', r.error !== null && calls.length === 0);
    const long = await send(db, { propertyId: 'P1', tenantId: 'T1', kind: 'message', body: 'α'.repeat(MESSAGE_MAX + 1) });
    ok('πάνω από το όριο της βάσης: άρνηση χωρίς κλήση', long.error !== null && calls.length === 0 && MESSAGE_MAX === 2000);
  }
  {
    const { db, calls } = fakeDb();
    await remove(db, 'M1', 'U1');
    ok('διαγραφή: μόνο δικό του', calls[0].op === 'delete' && has(calls[0], 'id', 'M1') && has(calls[0], 'user_id', 'U1'));
    await ofTenant(db, 'P1', 'T1', 'U1');
    ok('λίστα: ακίνητο, ενοικιαστής και χρήστης', calls[1].op === 'select' && has(calls[1], 'property_id', 'P1') && has(calls[1], 'tenant_id', 'T1') && has(calls[1], 'user_id', 'U1'));
  }

  // ── 4. ΤΑ ΕΡΓΑΛΕΙΑ ΜΟΝΟ ΓΙΑ ΔΕΜΕΝΟ ΣΥΝΔΕΣΜΟ (αξιολόγηση #755, F5) ─────────
  // Η πύλη δεν δείχνει μηνύματα ή έγγραφα σε αδέσμευτο σύνδεσμο. Αν τα
  // εργαλεία εμφανίζονταν με τον τρέχοντα ενοικιαστή, το «φαίνεται στην πύλη»
  // θα ήταν ψέμα. Πρώτα δέσιμο (η κάρτα το ζητά ήδη), μετά εργαλεία.
  {
    const ui = readFileSync('app/dashboard/components/PortalShare.tsx', 'utf8');
    const block = ui.match(/\{!staleLink[^\n]*\n\s*<PortalOwnerTools[\s\S]*?\/>/)?.[0] ?? '';
    ok('τα εργαλεία της πύλης εμφανίζονται', block.length > 0);
    ok('μόνο με δεμένο σύνδεσμο', /\{!staleLink && linkTenant && \(/.test(block));
    ok('χωρίς εναλλακτικό τρέχοντα ενοικιαστή', !/tenant\?\.id/.test(block) && /tenantId=\{linkTenant\}/.test(block));
  }

  console.log(`portalShare: ${pass} ✓, ${fail} ✗`);
  if (fail) process.exit(1);
})();
