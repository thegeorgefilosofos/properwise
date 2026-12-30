// ═══════════════════════════════════════════════════════════════════════════
// ΕΓΓΡΑΦΗ ΣΕ ΑΚΙΝΗΤΟ ΑΛΛΟΥ: Η ΑΡΝΗΣΗ ΛΕΓΕΤΑΙ, ΔΕΝ ΧΑΝΕΤΑΙ
// ─────────────────────────────────────────────────────────────────────────
// Η βάση κρατά ήδη την πόρτα: ο συνεργάτης αλλάζει μόνο ό,τι του επιτρέπει η RLS. Το
// κάνει όμως ΣΙΩΠΗΛΑ: μια αλλαγή που η πολιτική δεν αφήνει πιάνει μηδέν γραμμές χωρίς
// σφάλμα και η οθόνη έγραφε «Αποθηκεύτηκε». Επίσης δέχεται νέα γραμμή στο ακίνητο του
// ιδιοκτήτη με το `user_id` του ΜΕΛΟΥΣ, που ο ιδιοκτήτης δεν θα έβλεπε ποτέ.
//
// Ο φύλακας στέκεται στο ένα σημείο από όπου περνά κάθε αίτημα του περιηγητή (δίπλα στο
// writeSignal.ts) και απαντά 42501 με όνομα. Δεν δίνει δικαίωμα: μόνο αρνείται νωρίτερα.
// ═══════════════════════════════════════════════════════════════════════════

type Fetch = typeof fetch;
export type TeamRefusal = 'team_read_only' | 'team_no_insert' | 'team_owner_only';

/** Όσα αλλάζει ο συνεργάτης με επεξεργασία: οι πίνακες με πολιτική `org_editor_owner_ids`. */
export const EDITOR_TABLES: ReadonlySet<string> = new Set([
  'user_properties', 'bills', 'checklist_items', 'client_stays', 'clients', 'contacts', 'expenses', 'inventory_items',
  'inventory_maintenance', 'loans', 'maintenance_tasks', 'property_documents', 'property_settings', 'tenants',
]);
/** Τα υπόλοιπα δεδομένα ακινήτου: τα γράφει μόνο ο ιδιοκτήτης. */
const OWNER_TABLES: ReadonlySet<string> = new Set([
  'airbnb_bookings', 'bank_transactions', 'bills_history', 'bills_settings', 'book_closings', 'calendar_events',
  'checkin_links', 'client_documents', 'client_notes', 'guest_checkins', 'ical_feeds', 'inventory', 'inventory_handovers',
  'inventory_repairs', 'maintenance_requests', 'portal_links', 'portal_messages', 'pricing_settings', 'property_data',
  'rent_comparables', 'rent_config', 'rent_payments', 'stay_listing_links', 'tenant_comm_log', 'tenant_damages',
]);

export interface TeamScope {
  me: string;
  /** Τα ακίνητα άλλων που βλέπω: ακίνητο → έχω επεξεργασία; */
  foreign: ReadonlyMap<string, boolean>;
  /** Το ανοιχτό ακίνητο, για αλλαγές που δίνουν μόνο το `id` της γραμμής. `null` όταν είναι δικό μου. */
  active: { canEdit: boolean } | null;
}

let scope: TeamScope | null = null;
/** Το ορίζει ο πίνακας (useDashboard) μόλις αλλάξει το ακίνητο ή η ομάδα. */
export function setTeamScope(next: TeamScope | null): void { scope = next; }

const eqOf = (q: URLSearchParams, key: string): string | null => {
  const v = q.get(key);
  return v?.startsWith('eq.') ? v.slice(3) : null;
};

/** Ο λόγος που δεν στέλνεται το αίτημα ή `null` όταν περνά. */
export function teamRefusal(s: TeamScope | null, method: string, href: string, body: unknown): TeamRefusal | null {
  if (!s || s.foreign.size === 0) return null;
  const m = /\/rest\/v1\/([a-z_0-9]+)(?:\?(.*))?$/.exec(href);
  const table = m?.[1] ?? '';
  if (!EDITOR_TABLES.has(table) && !OWNER_TABLES.has(table)) return null;
  const verb = method.toUpperCase();
  if (verb === 'POST') {
    let rows: unknown;
    try { rows = typeof body === 'string' ? JSON.parse(body) : null; } catch { return null; }
    const list = (Array.isArray(rows) ? rows : [rows]) as ({ property_id?: unknown } | null)[];
    return list.some(r => typeof r?.property_id === 'string' && s.foreign.has(r.property_id)) ? 'team_no_insert' : null;
  }
  if (verb !== 'PATCH' && verb !== 'DELETE') return null;
  const q = new URLSearchParams(m?.[2] ?? '');
  const pid = eqOf(q, table === 'user_properties' ? 'id' : 'property_id');
  let canEdit: boolean;
  if (pid) {
    const known = s.foreign.get(pid);
    if (known === undefined) return null;
    canEdit = known;
  } else {
    if (!s.active || eqOf(q, 'user_id') === s.me) return null;
    canEdit = s.active.canEdit;
  }
  if (!canEdit) return 'team_read_only';
  return EDITOR_TABLES.has(table) ? null : 'team_owner_only';
}

/** Τυλίγει ένα fetch ώστε η άρνηση να γυρίζει ως απάντηση PostgREST με κωδικό. */
export function withTeamGuard(base: Fetch, current: () => TeamScope | null = () => scope): Fetch {
  return (input, init) => {
    const href = typeof input === 'string' ? input : input instanceof URL ? input.href : '';
    const why = href ? teamRefusal(current(), init?.method ?? 'GET', href, init?.body) : null;
    if (!why) return base(input, init);
    return Promise.resolve(new Response(JSON.stringify({ code: '42501', message: why, details: null, hint: null }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }));
  };
}
